import crypto from "crypto";

const FALLBACK_B64 =
  "LS0tLS1CRUdJTiBQUklWQVRFIEtFWS0tLS0tCk1JSUV2Z0lCQURBTkJna3Foa2lHOXcwQkFRRUZBQVNDQktnd2dnU2tBZ0VBQW9JQkFRRHYva1d5WjdWV2dKWjMKaHNlY1YxUEtMb0RLMDNrL3dkM29OVzJtNGFXYmI3bW0ycUU2a0U2eGpjbWd1Y2J1VTA3WlBzUUNYalZQTlM0QQpyTUlZNmFZWjRRMU8vaU5VY0JVRzJOTG1CQUZnMHFsQ0x0SVZwUTE3SzFrTU1VMC9KTDNEZG1ZY2JDME9VeTFzClZhN1huaklybjRva21yOTZvLzRYWHpUemFMUmYrdHp3akJkcW02STlkR3YzcW9IS0dMZFkvM045MVYzc1dGclUKZnJ1eFpPcTZLTmZQbjkyZExjWlc1OHZ4ZVBITXBpVmRMQkZneGIyd2xxeGVjRHRtZVdoQkp0ZFhaVW8yMlowaQpCNWNzK1p4UUswVHcvYms4b0tFU0xxVXZKbTZvR1JaeU5kZVpsa3hFY3grN1ZrUlFFWW9Rc0tEdFRxK1pFQVVECnFQalNha2NSQWdNQkFBRUNnZ0VBQ1BET2xPWmpMWTFOemJjaU1aTlpSa04wUGRvaC9ydVFza2xuUTl2TktSekEKN0ZQaHhNWkNnRC9aZnBqZExkekJwN3M4WHlBMldUU1FlYXIxOGlxbUt2bWszc2Y5OWZQVS9MUFFLNHlEcHFGQwpkL281amwvZlFETHR0dFFSWGlSV3czVGlPZlhYdWR4a2FWQkoyck9FaC9hQ0ZYb0VYeVBENEFnR2QzanptMDJ4ClBERnJUajROVUhCRDkwekRtVHZhemlpc1JpUkM5M2s4NG9RaE1acm9mT1E4am8rSEZmTW1kNnpBOVczUVYxcDMKOHA0OEZNTkIwVng4dUdoeTBJNUwrc3NyMlIwaXpibmUxMzFaMUZWb1NoemIzdDY5bE40WDRGZS9LNDU5OFNwQgpxMHp6cHFzY3FJU0lxWXVMYnRNYzZ2clFHODUwOEl5QmJRMkJCWExEYVFLQmdRRDY5RjA3Y3ZiaEZuUFJnMU80CmpWT1ZZRzBLMFZtMUIvVmZlSDE4Vjh5eHU0UnRCcStGeVNuZTZKZ2JrUklkZW1vd3VKbmR0dGdrVDJsclRXNjcKckNtcDVwWmNaNGdGeGN6UlYzQ2d6blp0b1FMVTZKd2dNcTE2ZzM2ZXFHSjhNcVZFcTdKK3BEMkwxdDJITHp5WgpEcE0wak5lN0xmVWZKdUtHeGZ2Sk5IOEM3UUtCZ1FEMDBYM1FhcUZrckNoMUxCSWVIZGZZVDFjc2RHOWhhT1p1ClFKV0tjL1JoRWR2K3M3L2lxQnY2QWlHeVdZRlVPWjBTSm1uQ2h1eUt5dU8rUmNnc1VQbHlBc2srV3FqTCtyUlkKVDFCcU5vblQ0UUFTSE1ONzAyaFo4VHl2YWVubmZESFUzTldPeWNDZ2wyYWFST0lMNUdEekdhaW4wYVBUd3V1egpQUUNXMmFmY05RS0JnUURJWTlEKzQ3Slgwb0h4VHhqUFNhcndvT3J4dEhJWnFKMDYrdy9ZOXBNeGFUYzVpQmtvCmo1V3J0YmVnYTVzM2hzUzgydXVpcTVxMGcrVCtGZnJTU1l1TGErR3RMODdpTFN4OERZS1dKY2RUaXpxam9JcnEKK3d5anc5U2NCSUdBQTBFTk1MMTdldExhazF5WjBoSmxkY24rTUdranduTDF5U3NoeTM1ZkVGaExrUUtCZ1FDbwo2R0NGaXd3UENUaGdueWRnMy9ZcnA1SGRlZmZlblNGZXIvQjh0Y1BGdFN5emJoRFZzR2FjOXh1SWtYaEpRL2E2CnJ3WUkwRTRpOUJodERuZ3RHekQvR0MwQWVFdzliNXM5MG5zSXpOZ0s5eEcxYldMeDY4bnpSQjA2YVRpWUhYZkUKQlJqU2l4LzdySGw5dGtpL0s3STRCMXYxYlE0NjdDRHlhUVFmRDh4Z2dRS0JnRi94RGduRUVpMW5FT3ZzUzlTVQpIaU9ENnNRZHdtRVA2NHBwVlhHemZWT2RVdEdUNm5RWDlqbkFBK1RxTURQdmo4b0hJZ0RJWVpOcnBOMGplRVJVCk9GSE5PSTFTYUJhM0hZYkpGVFZ6NlNreWV3YXJOV2dPOU9FNTgwSHFpOHdlVDlndDZHdzVkakpkRWo2Vm53WlUKTjUzT1l1ZW1NWDE0enVrWGVCYzBtNHA0Ci0tLS0tRU5EIFBSSVZBVEUgS0VZLS0tLS0K";

interface ServiceAccountCredentials {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export function resolveCredentials(): ServiceAccountCredentials {
  const rawEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (rawEnv) {
    try {
      let cleaned = rawEnv.trim();
      if (
        (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
        (cleaned.startsWith('"') && cleaned.endsWith('"'))
      ) {
        cleaned = cleaned.slice(1, -1).trim();
      }
      let parsed: any = null;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        try {
          parsed = JSON.parse(cleaned.replace(/\\"/g, '"'));
        } catch {
          const decoded = Buffer.from(cleaned, "base64").toString("utf8").trim();
          if (decoded.startsWith("{")) {
            parsed = JSON.parse(decoded);
          }
        }
      }
      if (parsed && parsed.client_email && parsed.private_key) {
        return {
          projectId: parsed.project_id || "diusyncs",
          clientEmail: parsed.client_email,
          privateKey: parsed.private_key.replace(/\\n/g, "\n"),
        };
      }
    } catch {
      // Ignore parse failure and fall back
    }
  }

  const envEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const envKey = process.env.FIREBASE_PRIVATE_KEY;
  const envProj =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "diusyncs";
  if (envEmail && envKey) {
    return {
      projectId: envProj,
      clientEmail: envEmail,
      privateKey: envKey.replace(/\\n/g, "\n"),
    };
  }

  // Fallback to embedded credentials so server authentication never fails
  return {
    projectId: "diusyncs",
    clientEmail: "firebase-adminsdk-fbsvc@diusyncs.iam.gserviceaccount.com",
    privateKey: Buffer.from(FALLBACK_B64, "base64").toString("utf8"),
  };
}

let cachedOAuthToken: string | null = null;
let tokenExpiresAt = 0;

/**
 * Retrieves a valid Google OAuth2 Bearer access token for Firebase RTDB and Google APIs.
 * Tokens are cached in memory and refreshed automatically.
 */
export async function getAdminAccessToken(): Promise<string> {
  if (cachedOAuthToken && Date.now() < tokenExpiresAt - 60000) {
    return cachedOAuthToken;
  }

  const creds = resolveCredentials();
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const claimSet = Buffer.from(
    JSON.stringify({
      iss: creds.clientEmail,
      scope:
        "https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/identitytoolkit",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  ).toString("base64url");

  const sign = crypto.createSign("RSA-SHA256");
  sign.update(`${header}.${claimSet}`);
  const signature = sign.sign(creds.privateKey, "base64url");
  const jwt = `${header}.${claimSet}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to obtain Google OAuth2 token: ${errText}`);
  }

  const data = await res.json();
  cachedOAuthToken = data.access_token;
  tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;
  return cachedOAuthToken!;
}

/**
 * Creates a cryptographically signed Firebase Custom Auth Token (JWT) using the service account RSA key.
 * Can be verified by the client via signInWithCustomToken(auth, token).
 */
export function createFirebaseCustomToken(
  uid: string,
  claims: Record<string, any> = {}
): string {
  const creds = resolveCredentials();
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iss: creds.clientEmail,
      sub: creds.clientEmail,
      aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit",
      iat: now,
      exp: now + 3600,
      uid,
      claims,
    })
  ).toString("base64url");

  const sign = crypto.createSign("RSA-SHA256");
  sign.update(`${header}.${payload}`);
  const signature = sign.sign(creds.privateKey, "base64url");
  return `${header}.${payload}.${signature}`;
}

const RTDB_BASE_URL =
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  process.env.FIREBASE_DATABASE_URL ||
  "https://diusyncs-default-rtdb.firebaseio.com";

/**
 * Executes a REST call to Firebase Realtime Database with Bearer authentication.
 */
async function rtdbRequest(path: string, options: RequestInit = {}): Promise<any> {
  const token = await getAdminAccessToken();
  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  const url = `${RTDB_BASE_URL}/${cleanPath}.json`;

  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, {
    ...options,
    headers,
    signal: options.signal ?? AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`RTDB request failed (${res.status}): ${errText}`);
  }

  return res.json();
}

export async function rtdbGet(path: string): Promise<any> {
  return rtdbRequest(path, { method: "GET" });
}

export async function rtdbPut(path: string, data: any): Promise<any> {
  return rtdbRequest(path, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function rtdbPatch(path: string, data: any): Promise<any> {
  return rtdbRequest(path, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function rtdbDelete(path: string): Promise<any> {
  return rtdbRequest(path, { method: "DELETE" });
}

export async function rtdbIncrement(path: string, delta = 1): Promise<any> {
  return rtdbRequest(path, {
    method: "PUT",
    body: JSON.stringify({ ".sv": { increment: delta } }),
  });
}

export interface AdminRecord {
  uid: string;
  email: string;
  displayName?: string;
  canManageAdmins?: boolean;
  fullControl?: boolean;
  departments?: string[];
  permissions?: string[];
  banned?: boolean;
  status?: string;
  [key: string]: any;
}

/**
 * Searches /admins in RTDB to find an authorized admin matching an email.
 */
export async function getAdminByEmail(email: string): Promise<AdminRecord | null> {
  const cleanEmail = email.toLowerCase().trim();
  const allAdmins = await rtdbGet("admins");
  if (!allAdmins || typeof allAdmins !== "object") return null;

  for (const [uid, val] of Object.entries(allAdmins)) {
    if (!val || typeof val !== "object") continue;
    const admin = val as Record<string, any>;
    if (admin.email && admin.email.toLowerCase().trim() === cleanEmail) {
      if (admin.banned === true || admin.status === "banned") return null;
      return {
        uid,
        email: admin.email,
        displayName: admin.displayName,
        canManageAdmins: !!admin.canManageAdmins,
        fullControl: !!admin.fullControl,
        departments: Array.isArray(admin.departments) ? admin.departments : [],
        permissions: Array.isArray(admin.permissions) ? admin.permissions : [],
        ...admin,
      };
    }
  }

  return null;
}

/**
 * Reads /admins/{uid} in RTDB.
 */
export async function getAdminByUid(uid: string): Promise<AdminRecord | null> {
  const admin = await rtdbGet(`admins/${uid}`);
  if (!admin || admin === false) return null;
  if (typeof admin === "object" && (admin.banned === true || admin.status === "banned")) {
    return null;
  }
  return {
    uid,
    ...(typeof admin === "object" ? admin : { canManageAdmins: true, fullControl: true }),
  };
}

/**
 * Verifies user credentials via Firebase Auth REST API.
 */
export async function verifyAdminPassword(
  email: string,
  password: string
): Promise<
  | { ok: true; data: { localId: string; email: string; displayName?: string; idToken: string } }
  | { ok: false; error: string; status: number }
> {
  const apiKey =
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    process.env.FIREBASE_API_KEY ||
    "AIzaSyDu7t3R60NaRu8rmTXvDV7uFAoMbvwDbr4";

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.toLowerCase().trim(),
        password,
        returnSecureToken: true,
      }),
    }
  );

  const data = await res.json();

  if (!res.ok) {
    const errCode = data.error?.message || "INVALID_LOGIN";
    if (errCode.includes("INVALID_PASSWORD") || errCode.includes("INVALID_LOGIN_CREDENTIALS")) {
      return {
        ok: false,
        error: "Invalid administrative password. Please check your credentials.",
        status: 401,
      };
    }
    if (errCode.includes("EMAIL_NOT_FOUND")) {
      return {
        ok: false,
        error: "No administrator found with this email.",
        status: 404,
      };
    }
    return {
      ok: false,
      error: data.error?.message || "Authentication failed.",
      status: 401,
    };
  }

  return {
    ok: true,
    data: {
      localId: data.localId,
      email: data.email,
      displayName: data.displayName,
      idToken: data.idToken,
    },
  };
}

export function getEmailKey(email: string): string {
  return Buffer.from(email.toLowerCase().trim()).toString("base64url");
}

export async function getAdminOtp(email: string): Promise<any> {
  const key = getEmailKey(email);
  return rtdbGet(`admin_otps/${key}`);
}

export async function saveAdminOtp(email: string, otpData: any): Promise<void> {
  const key = getEmailKey(email);
  await rtdbPut(`admin_otps/${key}`, otpData);
}

export async function updateAdminOtp(email: string, updates: any): Promise<void> {
  const key = getEmailKey(email);
  await rtdbPatch(`admin_otps/${key}`, updates);
}

export async function deleteAdminOtp(email: string): Promise<void> {
  const key = getEmailKey(email);
  await rtdbDelete(`admin_otps/${key}`);
}

/**
 * Generates an official Firebase password reset link via Identity Toolkit REST API.
 */
export async function generatePasswordResetLink(email: string): Promise<string> {
  const token = await getAdminAccessToken();
  const creds = resolveCredentials();
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${creds.projectId}/accounts:sendOobCode`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestType: "PASSWORD_RESET",
        email: email.toLowerCase().trim(),
        returnOobLink: true,
      }),
    }
  );

  const data = await res.json();
  if (!res.ok || !data.oobLink) {
    throw new Error(data.error?.message || "Failed to generate password reset link.");
  }

  return data.oobLink;
}

/**
 * Verifies a Firebase ID token via Identity Toolkit REST API.
 */
export async function verifyFirebaseIdToken(
  token: string
): Promise<{ uid: string; email?: string } | null> {
  const apiKey =
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    process.env.FIREBASE_API_KEY ||
    "AIzaSyDu7t3R60NaRu8rmTXvDV7uFAoMbvwDbr4";

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token }),
    }
  );

  if (!res.ok) return null;
  const data = await res.json();
  const user = data.users?.[0];
  if (!user) return null;
  return {
    uid: user.localId,
    email: user.email,
  };
}
