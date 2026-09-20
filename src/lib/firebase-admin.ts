import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  try {
    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
    
    if (!serviceAccountString) {
      console.warn("FIREBASE_SERVICE_ACCOUNT environment variable is not set. Admin SDK features will fail.");
    } else {
      const serviceAccount = JSON.parse(serviceAccountString);
      
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      
      console.log('Firebase Admin SDK initialized successfully');
    }
  } catch (error) {
    console.error('Firebase Admin initialization error:', error);
  }
}

export const adminMessaging = admin.apps.length ? admin.messaging() : null;
