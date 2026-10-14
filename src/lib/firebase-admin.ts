import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { getDatabase } from 'firebase-admin/database';
import { getAuth } from 'firebase-admin/auth';
// Initialize Firebase Admin SDK
if (getApps().length === 0) {
  try {
    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
    
    if (!serviceAccountString) {
      console.warn("FIREBASE_SERVICE_ACCOUNT environment variable is not set. Admin SDK features will fail.");
    } else {
      const serviceAccount = JSON.parse(serviceAccountString);
      
      // Fix private_key newlines (Vercel and local envs often double-escape them)
      if (serviceAccount.private_key) {
        serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
      }
      
      initializeApp({
        credential: cert(serviceAccount),
        databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://diusyncs-default-rtdb.firebaseio.com",
      });
      
      console.log('Firebase Admin SDK initialized successfully');
    }
  } catch (error) {
    console.error('Firebase Admin initialization error:', error);
  }
}

export const adminMessaging = getApps().length > 0 ? getMessaging() : null;
export const adminDb = getApps().length > 0 ? getDatabase() : null;
export const adminAuth = getApps().length > 0 ? getAuth() : null;
