importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDu7t3R60NaRu8rmTXvDV7uFAoMbvwDbr4",
  authDomain: "diusyncs.firebaseapp.com",
  databaseURL: "https://diusyncs-default-rtdb.firebaseio.com",
  projectId: "diusyncs",
  storageBucket: "diusyncs.firebasestorage.app",
  messagingSenderId: "46879778371",
  appId: "1:46879778371:web:ecd8c518c1e905cffe96f6"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function(payload) {
  console.log('[firebase-messaging-sw.js] Received background message: ', payload);
  
  const title = payload.notification?.title || payload.data?.title || 'DIUSync Update';
  const body = payload.notification?.body || payload.data?.body || payload.data?.description || 'You have a new update.';
  const link = payload.fcmOptions?.link || payload.data?.link || payload.notification?.click_action || 'https://www.diusync.com';

  const notificationOptions = {
    body: body,
    icon: payload.notification?.icon || '/icon-192x192.png',
    badge: '/icon-192x192.png',
    vibrate: [200, 100, 200, 100, 200],
    data: {
      url: link,
      ...payload.data
    }
  };

  return self.registration.showNotification(title, notificationOptions);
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
  if (event.notification.data) {
    if (event.notification.data.url) {
      urlToOpen = event.notification.data.url;
    } else if (event.notification.data.link) {
      urlToOpen = event.notification.data.link;
    } else if (event.notification.data.FCM_MSG) {
      const fcmMsg = event.notification.data.FCM_MSG;
      if (fcmMsg.webpush && fcmMsg.webpush.fcmOptions && fcmMsg.webpush.fcmOptions.link) {
        urlToOpen = fcmMsg.webpush.fcmOptions.link;
      } else if (fcmMsg.notification && fcmMsg.notification.click_action) {
        urlToOpen = fcmMsg.notification.click_action;
      }
    }
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Check if there is already a window/tab open with the target URL
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url && client.url.includes('diusync.com') && 'focus' in client) {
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

// Cache immutable Next.js static chunks, fonts, and brand icons locally to minimize CDN requests
const STATIC_CACHE = 'diusync-static-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('diusync-static-') && k !== STATIC_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return;

  const isImmutable =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/fonts/') ||
    /^\/(icon-\d+x\d+\.png|favicon\.png|diu_official_logo\.png)$/i.test(url.pathname);

  if (!isImmutable) return;

  event.respondWith(
    caches.open(STATIC_CACHE).then((cache) =>
      cache.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.status === 200) {
            cache.put(req, res.clone());
          }
          return res;
        });
      })
    )
  );
});
