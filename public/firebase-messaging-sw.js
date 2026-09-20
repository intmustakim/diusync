importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDBtVNyiNqWmpUGraWy5ZrrxaUg-byaX74",
  authDomain: "diu-routinee.firebaseapp.com",
  databaseURL: "https://diu-routinee-default-rtdb.firebaseio.com",
  projectId: "diu-routinee",
  storageBucket: "diu-routinee.firebasestorage.app",
  messagingSenderId: "296557746564",
  appId: "1:296557746564:web:ff452dd0ab3245c5a325d1"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function(payload) {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  // Do not call self.registration.showNotification here if the payload contains
  // a 'notification' object, because Firebase Web SDK automatically displays it.
});
