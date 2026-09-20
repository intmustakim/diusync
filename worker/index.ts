// This is a custom service worker that gets bundled by next-pwa
/// <reference lib="webworker" />

declare let self: ServiceWorkerGlobalScope;

import { initializeApp } from "firebase/app";
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw";

// Initialize the Firebase app in the service worker by passing the public config
const firebaseConfig = {
  apiKey: "AIzaSyDBtVNyiNqWmpUGraWy5ZrrxaUg-byaX74",
  authDomain: "diu-routinee.firebaseapp.com",
  databaseURL: "https://diu-routinee-default-rtdb.firebaseio.com",
  projectId: "diu-routinee",
  storageBucket: "diu-routinee.firebasestorage.app",
  messagingSenderId: "296557746564",
  appId: "1:296557746564:web:ff452dd0ab3245c5a325d1"
};

const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

onBackgroundMessage(messaging, (payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  const notificationTitle = payload.notification?.title || 'New Notification';
  const notificationOptions = {
    body: payload.notification?.body,
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    data: payload.data
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
