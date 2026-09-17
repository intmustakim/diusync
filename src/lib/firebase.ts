import { initializeApp, getApps, getApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getDatabase, type Database } from "firebase/database";
import { getStorage, type FirebaseStorage } from "firebase/storage";

/**
 * Firebase configuration. Values can be overridden with Vite env variables
 * (see .env.example) so the same code can be deployed to another project.
 * Blank/placeholder env values are ignored so an empty variable on a hosting
 * provider can never break sign-in with "invalid-api-key".
 */
const env = import.meta.env as Record<string, string | undefined>;

const pick = (key: string, fallback: string): string => {
  const value = env[key];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : fallback;
};

export const firebaseConfig: FirebaseOptions = {
  apiKey: pick("VITE_FIREBASE_API_KEY", "AIzaSyDBtVNyiNqWmpUGraWy5ZrrxaUg-byaX74"),
  authDomain: pick("VITE_FIREBASE_AUTH_DOMAIN", "diu-routinee.firebaseapp.com"),
  databaseURL: pick(
    "VITE_FIREBASE_DATABASE_URL",
    "https://diu-routinee-default-rtdb.firebaseio.com",
  ),
  projectId: pick("VITE_FIREBASE_PROJECT_ID", "diu-routinee"),
  storageBucket: pick("VITE_FIREBASE_STORAGE_BUCKET", "diu-routinee.firebasestorage.app"),
  messagingSenderId: pick("VITE_FIREBASE_MESSAGING_SENDER_ID", "296557746564"),
  appId: pick("VITE_FIREBASE_APP_ID", "1:296557746564:web:ff452dd0ab3245c5a325d1"),
};

let appInstance: FirebaseApp | undefined;
let authInstance: Auth | undefined;
let dbInstance: Database | undefined;
let storageInstance: FirebaseStorage | undefined;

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
