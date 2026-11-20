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

  return null;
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
