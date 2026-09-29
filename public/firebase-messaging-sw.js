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

self.addEventListener('notificationclick', function(event) {
  console.log('[firebase-messaging-sw.js] Notification click received.', event.action);
  event.notification.close();

  // Clear App Badge if supported
  if ('clearAppBadge' in navigator && typeof navigator.clearAppBadge === 'function') {
    navigator.clearAppBadge().catch(console.error);
  }

  // Handle 'close' action
  if (event.action === 'close') {
    return;
  }

  // Extract link from FCM payload
  let urlToOpen = 'https://www.diusync.com';
  if (event.notification.data && event.notification.data.FCM_MSG) {
    const fcmMsg = event.notification.data.FCM_MSG;
    if (fcmMsg.webpush && fcmMsg.webpush.fcmOptions && fcmMsg.webpush.fcmOptions.link) {
      urlToOpen = fcmMsg.webpush.fcmOptions.link;
    } else if (fcmMsg.notification && fcmMsg.notification.click_action) {
      urlToOpen = fcmMsg.notification.click_action;
    }
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Check if there is already a window/tab open with the target URL
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      // If not, open a new window
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

self.addEventListener('notificationclose', function(event) {
  console.log('[firebase-messaging-sw.js] Notification closed.');
  if ('clearAppBadge' in navigator && typeof navigator.clearAppBadge === 'function') {
    navigator.clearAppBadge().catch(console.error);
  }
});
