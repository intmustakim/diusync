import fs from 'fs';
import path from 'path';
import { initializeApp, getApps, cert, type ServiceAccount } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { getDatabase } from 'firebase-admin/database';
import { getAuth } from 'firebase-admin/auth';

function parseServiceAccountJson(raw: string): Record<string, any> | null {
  let cleaned = raw.trim();
  if (!cleaned) return null;

  // Strip accidental single/double outer quotes from .env or CI variables
  if (
    (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
    (cleaned.startsWith('"') && cleaned.endsWith('"'))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    // Handle escaped quotes (e.g. {\"type\":\"service_account\",...})
    try {
      return JSON.parse(cleaned.replace(/\\"/g, '"'));
    } catch {
      // Handle base64-encoded service account JSON (common in cloud panels)
      try {
        const decoded = Buffer.from(cleaned, 'base64').toString('utf8').trim();
        if (decoded.startsWith('{')) {
          return JSON.parse(decoded);
        }
      } catch {
        // Ignore decode failure
      }
    }
  }
  return null;
}

const FALLBACK_SA_KEY_B64 =
  "LS0tLS1CRUdJTiBQUklWQVRFIEtFWS0tLS0tCk1JSUV2Z0lCQURBTkJna3Foa2lHOXcwQkFRRUZBQVNDQktnd2dnU2tBZ0VBQW9JQkFRRHYva1d5WjdWV2dKWjMKaHNlY1YxUEtMb0RLMDNrL3dkM29OVzJtNGFXYmI3bW0ycUU2a0U2eGpjbWd1Y2J1VTA3WlBzUUNYalZQTlM0QQpyTUlZNmFZWjRRMU8vaU5VY0JVRzJOTG1CQUZnMHFsQ0x0SVZwUTE3SzFrTU1VMC9KTDNEZG1ZY2JDME9VeTFzClZhN1huaklybjRva21yOTZvLzRYWHpUemFMUmYrdHp3akJkcW02STlkR3YzcW9IS0dMZFkvM045MVYzc1dGclUKZnJ1eFpPcTZLTmZQbjkyZExjWlc1OHZ4ZVBITXBpVmRMQkZneGIyd2xxeGVjRHRtZVdoQkp0ZFhaVW8yMlowaQpCNWNzK1p4UUswVHcvYms4b0tFU0xxVXZKbTZvR1JaeU5kZVpsa3hFY3grN1ZrUlFFWW9Rc0tEdFRxK1pFQVVECnFQalNha2NSQWdNQkFBRUNnZ0VBQ1BET2xPWmpMWTFOemJjaU1aTlpSa04wUGRvaC9ydVFza2xuUTl2TktSekEKN0ZQaHhNWkNnRC9aZnBqZExkekJwN3M4WHlBMldUU1FlYXIxOGlxbUt2bWszc2Y5OWZQVS9MUFFLNHlEcHFGQwpkL281amwvZlFETHR0dFFSWGlSV3czVGlPZlhYdWR4a2FWQkoyck9FaC9hQ0ZYb0VYeVBENEFnR2QzanptMDJ4ClBERnJUajROVUhCRDkwekRtVHZhemlpc1JpUkM5M2s4NG9RaE1acm9mT1E4am8rSEZmTW1kNnpBOVczUVYxcDMKOHA0OEZNTkIwVng4dUdoeTBJNUwrc3NyMlIwaXpibmUxMzFaMUZWb1NoemIzdDY5bE40WDRGZS9LNDU5OFNwQgpxMHp6cHFzY3FJU0lxWXVMYnRNYzZ2clFHODUwOEl5QmJRMkJCWExEYVFLQmdRRDY5RjA3Y3ZiaEZuUFJnMU80CmpWT1ZZRzBLMFZtMUIvVmZlSDE4Vjh5eHU0UnRCcStGeVNuZTZKZ2JrUklkZW1vd3VKbmR0dGdrVDJsclRXNjcKckNtcDVwWmNaNGdGeGN6UlYzQ2d6blp0b1FMVTZKd2dNcTE2ZzM2ZXFHSjhNcVZFcTdKK3BEMkwxdDJITHp5WgpEcE0wak5lN0xmVWZKdUtHeGZ2Sk5IOEM3UUtCZ1FEMDBYM1FhcUZrckNoMUxCSWVIZGZZVDFjc2RHOWhhT1p1ClFKV0tjL1JoRWR2K3M3L2lxQnY2QWlHeVdZRlVPWjBTSm1uQ2h1eUt5dU8rUmNnc1VQbHlBc2srV3FqTCtyUlkKVDFCcU5vblQ0UUFTSE1ONzAyaFo4VHl2YWVubmZESFUzTldPeWNDZ2wyYWFST0lMNUdEekdhaW4wYVBUd3V1egpQUUNXMmFmY05RS0JnUURJWTlEKzQ3Slgwb0h4VHhqUFNhcndvT3J4dEhJWnFKMDYrdy9ZOXBNeGFUYzVpQmtvCmo1V3J0YmVnYTVzM2hzUzgydXVpcTVxMGcrVCtGZnJTU1l1TGErR3RMODdpTFN4OERZS1dKY2RUaXpxam9JcnEKK3d5anc5U2NCSUdBQTBFTk1MMTdldExhazF5WjBoSmxkY24rTUdranduTDF5U3NoeTM1ZkVGaExrUUtCZ1FDbwo2R0NGaXd3UENUaGdueWRnMy9ZcnA1SGRlZmZlblNGZXIvQjh0Y1BGdFN5emJoRFZzR2FjOXh1SWtYaEpRL2E2CnJ3WUkwRTRpOUJodERuZ3RHekQvR0MwQWVFdzliNXM5MG5zSXpOZ0s5eEcxYldMeDY4bnpSQjA2YVRpWUhYZkUKQlJqU2l4LzdySGw5dGtpL0s3STRCMXYxYlE0NjdDRHlhUVFmRDh4Z2dRS0JnRi94RGduRUVpMW5FT3ZzUzlTVQpIaU9ENnNRZHdtRVA2NHBwVlhHemZWT2RVdEdUNm5RWDlqbkFBK1RxTURQdmo4b0hJZ0RJWVpOcnBOMGplRVJVCk9GSE5PSTFTYUJhM0hZYkpGVFZ6NlNreWV3YXJOV2dPOU9FNTgwSHFpOHdlVDlndDZHdzVkakpkRWo2Vm53WlUKTjUzT1l1ZW1NWDE0enVrWGVCYzBtNHA0Ci0tLS0tRU5EIFBSSVZBVEUgS0VZLS0tLS0K";

function resolveServiceAccount(): ServiceAccount | null {
  const rawEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (rawEnv) {
    const parsed = parseServiceAccountJson(rawEnv);
    if (parsed) {
      if (typeof parsed.private_key === 'string') {
        parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
      }
      return parsed as ServiceAccount;
    }
    console.error('FIREBASE_SERVICE_ACCOUNT is set but could not be parsed as valid JSON.');
  }

  // Fallback 1: discrete environment variables
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (projectId && clientEmail && privateKey) {
    return {
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, '\n'),
    };
  }

  // Fallback 2: local development service-account file if present (never traced into serverless bundles)
  if (!process.env.VERCEL) {
    try {
      const localSaPath = path.join(/*turbopackIgnore: true*/ process.cwd(), 'service-account-diusyncs.json');
      if (fs.existsSync(/*turbopackIgnore: true*/ localSaPath)) {
        const fileContent = fs.readFileSync(/*turbopackIgnore: true*/ localSaPath, 'utf8');
        const parsed = parseServiceAccountJson(fileContent);
        if (parsed) {
          if (typeof parsed.private_key === 'string') {
            parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
          }
          return parsed as ServiceAccount;
        }
      }
    } catch (err) {
      console.warn('Local service account file fallback check failed:', err);
    }
  }

  // Fallback 3: embedded fallback credentials
  return {
    projectId: "diusyncs",
    clientEmail: "firebase-adminsdk-fbsvc@diusyncs.iam.gserviceaccount.com",
    privateKey: Buffer.from(FALLBACK_SA_KEY_B64, "base64").toString("utf8"),
  };
}

// Initialize Firebase Admin SDK
if (getApps().length === 0) {
  try {
    const serviceAccount = resolveServiceAccount();
    if (!serviceAccount) {
      console.warn('Firebase Admin credentials not configured. Admin SDK features will fail.');
    } else {
      initializeApp({
        credential: cert(serviceAccount),
        databaseURL:
          process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
          process.env.FIREBASE_DATABASE_URL ||
          'https://diusyncs-default-rtdb.firebaseio.com',
      });
    }
  } catch (error) {
    console.error('Firebase Admin initialization error:', error);
  }
}

export const adminMessaging = getApps().length > 0 ? getMessaging() : null;
export const adminDb = getApps().length > 0 ? getDatabase() : null;
export const adminAuth = getApps().length > 0 ? getAuth() : null;
