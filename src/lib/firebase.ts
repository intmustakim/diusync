import { initializeApp, getApps, getApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getDatabase, type Database } from "firebase/database";
import { getStorage, type FirebaseStorage } from "firebase/storage";
import { getMessaging, type Messaging } from "firebase/messaging";

export const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || "AIzaSyDBtVNyiNqWmpUGraWy5ZrrxaUg-byaX74",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || process.env.VITE_FIREBASE_AUTH_DOMAIN || "diu-routinee.firebaseapp.com",
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || process.env.VITE_FIREBASE_DATABASE_URL || "https://diu-routinee-default-rtdb.firebaseio.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || "diu-routinee",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || process.env.VITE_FIREBASE_STORAGE_BUCKET || "diu-routinee.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "296557746564",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || process.env.VITE_FIREBASE_APP_ID || "1:296557746564:web:ff452dd0ab3245c5a325d1",
};

let appInstance: FirebaseApp | undefined;
let authInstance: Auth | undefined;
let dbInstance: Database | undefined;
let storageInstance: FirebaseStorage | undefined;
let messagingInstance: Messaging | undefined;

export function getFirebaseApp(): FirebaseApp {
  if (!appInstance) {
    appInstance = getApps().length ? getApp() : initializeApp(firebaseConfig);
  }
  return appInstance;
}

/**
 * Everything below is created on first use only. Server rendering never
 * touches Firebase, which is what caused hosted pages to fail outright.
 */
function lazy<T extends object>(create: () => T): T {
  let value: T | undefined;
  const resolve = (): T => (value ??= create());
  return new Proxy({} as T, {
    get: (_target, prop, receiver) => Reflect.get(resolve() as object, prop, receiver),
    set: (_target, prop, val) => Reflect.set(resolve() as object, prop, val),
    has: (_target, prop) => Reflect.has(resolve() as object, prop),
    ownKeys: () => Reflect.ownKeys(resolve() as object),
    getOwnPropertyDescriptor: (_target, prop) =>
      Reflect.getOwnPropertyDescriptor(resolve() as object, prop),
    getPrototypeOf: () => Reflect.getPrototypeOf(resolve() as object),
  });
}

export const firebaseApp: FirebaseApp = lazy(() => getFirebaseApp());
export const auth: Auth = lazy(() => (authInstance ??= getAuth(getFirebaseApp())));
export const db: Database = lazy(() => (dbInstance ??= getDatabase(getFirebaseApp())));
export const storage: FirebaseStorage = lazy(
  () => (storageInstance ??= getStorage(getFirebaseApp())),
);
export const messaging: Messaging = lazy(() => {
  if (typeof window !== "undefined") {
    return (messagingInstance ??= getMessaging(getFirebaseApp()));
  }
  return {} as Messaging;
});
