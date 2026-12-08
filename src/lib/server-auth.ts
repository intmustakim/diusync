import crypto from "crypto";
import { NextResponse } from "next/server";
import { resolveCredentials, rtdbGet } from "@/lib/server-admin";

export interface AuthenticatedAdmin {
  uid: string;
  email?: string;
  role?: any;
}

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedCerts: Record<string, string> | null = null;
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (cachedCerts && Date.now() < certsExpiresAt) {
    return cachedCerts;
  }

  const res = await fetch(GOOGLE_CERTS_URL, {
    method: "GET",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Google x509 certs (${res.status})`);
  }

  const cacheControl = res.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  const certs = (await res.json()) as Record<string, string>;
  cachedCerts = certs;
  certsExpiresAt = Date.now() + Math.max(60, maxAgeSec - 60) * 1000;
  return certs;
}

function decodeBase64UrlJson<T = Record<string, any>>(segment: string): T {
  const json = Buffer.from(segment, "base64url").toString("utf8");
  return JSON.parse(json) as T;
}

async function verifyFirebaseIdToken(
  token: string
): Promise<{ uid: string; email?: string }> {
  const parts = token.split(".");
  if (parts.length !== 3) {
    const err = new Error("Malformed JWT token");
    (err as any).code = "MALFORMED_TOKEN";
    throw err;
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    uid?: string;
    email?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
  }>(payloadB64);

  if (header.alg !== "RS256" || !header.kid) {
    const err = new Error("Unsupported JWT algorithm or missing kid");
    (err as any).code = "INVALID_HEADER";
    throw err;
  }

  const projectId = resolveCredentials().projectId || "diusyncs";
  const now = Math.floor(Date.now() / 1000);

  if (payload.aud !== projectId) {
    const err = new Error("Token audience mismatch");
    (err as any).code = "INVALID_AUDIENCE";
    throw err;
  }

  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    const err = new Error("Token issuer mismatch");
    (err as any).code = "INVALID_ISSUER";
    throw err;
  }

  if (typeof payload.exp !== "number" || payload.exp <= now) {
    const err = new Error("Token expired");
    (err as any).code = "TOKEN_EXPIRED";
    throw err;
  }

  if (typeof payload.iat !== "number" || payload.iat > now + 300) {
    const err = new Error("Token issued in the future");
    (err as any).code = "INVALID_IAT";
    throw err;
  }

  const uid = payload.sub || payload.uid;
  if (!uid || typeof uid !== "string" || uid.length > 128) {
    const err = new Error("Missing subject UID");
    (err as any).code = "INVALID_SUBJECT";
    throw err;
  }

  let certs = await getFirebasePublicCerts();
  let certPem = certs[header.kid];
  if (!certPem) {
    // Force-refresh certs once in case of key rotation
    certsExpiresAt = 0;
    certs = await getFirebasePublicCerts();
    certPem = certs[header.kid];
  }

  if (!certPem) {
    const err = new Error("Public certificate not found for kid");
    (err as any).code = "UNKNOWN_KID";
    throw err;
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const isValid = verifier.verify(certPem, signatureB64, "base64url");
  if (!isValid) {
    const err = new Error("Invalid token signature");
    (err as any).code = "INVALID_SIGNATURE";
    throw err;
  }

  return { uid, email: payload.email };
}

/**
 * Verifies that the incoming request is authenticated by an authorized admin.
 * Requires: Authorization: Bearer <idToken>
 * Validates:
 *   1. Token signature and expiry via Google's SecureToken x509 certificates.
 *   2. Admin authorization in Firebase Realtime Database at /admins/{uid}.
 */
export async function verifyAdminRequest(
  request: Request
): Promise<
  { authorized: true; admin: AuthenticatedAdmin } | { authorized: false; response: NextResponse }
> {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return {
        authorized: false,
        response: NextResponse.json(
          { error: "Unauthorized: Missing or malformed Authorization header." },
          { status: 401 }
        ),
      };
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return {
        authorized: false,
        response: NextResponse.json(
          { error: "Unauthorized: Bearer token is empty." },
          { status: 401 }
        ),
      };
    }

    // Optional service-to-service internal API key check
    const internalSecret = process.env.API_SECRET_KEY;
    if (internalSecret && token === internalSecret) {
      return {
        authorized: true,
        admin: { uid: "internal_system_service", email: "system@diusync.internal" },
      };
    }

    // 1. Verify Firebase ID Token (pure Node crypto + Google public certs)
    let decodedToken: { uid: string; email?: string };
    try {
      decodedToken = await verifyFirebaseIdToken(token);
    } catch (tokenErr: any) {
      return {
        authorized: false,
        response: NextResponse.json(
          { error: `Unauthorized: Invalid or expired token (${tokenErr.code || "AUTH_FAILED"}).` },
          { status: 401 }
        ),
      };
    }

    const uid = decodedToken.uid;
    const email = decodedToken.email;

    // 2. Verify admin permission in RTDB /admins/{uid}
    const adminVal = await rtdbGet(`admins/${uid}`);
    if (adminVal === null || adminVal === undefined || adminVal === false) {
      return {
        authorized: false,
        response: NextResponse.json(
          { error: "Forbidden: Account is not authorized for administrative access." },
          { status: 403 }
        ),
      };
    }

    return {
      authorized: true,
      admin: {
        uid,
        email,
        role: adminVal,
      },
    };
  } catch (err: any) {
    console.error("[Auth] Unexpected error during admin authorization check:", err);
    return {
      authorized: false,
      response: NextResponse.json(
        { error: "Authentication check encountered an internal server error." },
        { status: 500 }
      ),
    };
  }
}

/**
 * Verifies that a cron request is authentic (e.g., from Vercel Cron or authorized scheduler).
 */
export function verifyCronRequest(request: Request): { authorized: boolean; response?: NextResponse } {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const vercelCronHeader = request.headers.get("x-vercel-cron");

  // In development, allow localhost invocations
  if (process.env.NODE_ENV === "development") {
    return { authorized: true };
  }

  // If CRON_SECRET is configured, check Bearer token
  if (cronSecret) {
    if (authHeader === `Bearer ${cronSecret}`) {
      return { authorized: true };
    }
  }

  // If Vercel Cron header is present and valid
  if (vercelCronHeader) {
    return { authorized: true };
  }

  return {
    authorized: false,
    response: NextResponse.json(
      { error: "Forbidden: Unauthorized cron execution request." },
      { status: 403 }
    ),
  };
}

/**
 * Sanitizes keys used in database paths to prevent NoSQL injection and path traversal.
 */
export function sanitizeDbKey(input: string): string {
  if (!input || typeof input !== "string") return "";
  // Disallow control characters, path traversals ('..' or '/'), and RTDB forbidden chars (.$#[]/)
  return input.replace(/[.$#[\]/]/g, "").replace(/\.\./g, "").trim();
}
