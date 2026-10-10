// @ts-nocheck
// This is a custom service worker that gets bundled by next-pwa
/// <reference lib="webworker" />

declare let self: ServiceWorkerGlobalScope;

// PWA lifecycle events can be handled here if needed
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

