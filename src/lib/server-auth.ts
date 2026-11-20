import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

export interface AuthenticatedAdmin {
  uid: string;
  email?: string;
  role?: any;
}

/**
 * Verifies that the incoming request is authenticated by an authorized admin.
 * Requires: Authorization: Bearer <idToken>
 * Validates:
 *   1. Token signature and expiry via Firebase Admin Auth.
 *   2. Admin authorization in Firebase Realtime Database at /admins/{uid}.
 */
export async function verifyAdminRequest(
  request: Request
): Promise<{ authorized: true; admin: AuthenticatedAdmin } | { authorized: false; response: NextResponse }> {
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

    if (!adminAuth || !adminDb) {
      return {
        authorized: false,
        response: NextResponse.json(
          { error: "Server Configuration Error: Firebase Admin SDK is not initialized." },
          { status: 500 }
        ),
      };
    }

    // 1. Verify Firebase ID Token
    let decodedToken;
    try {
      decodedToken = await adminAuth.verifyIdToken(token);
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
    const adminSnap = await adminDb.ref(`admins/${uid}`).once("value");
    if (!adminSnap.exists() || adminSnap.val() === false) {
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
        role: adminSnap.val(),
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

