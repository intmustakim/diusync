// DIU Sync Resilient PWA Service Worker
// 1. Cleans up legacy broken offlineCache / next-static caches on activation
// 2. Always prefers fresh network responses (no stale HTML white-screen)
// 3. Instantly retries failed/5xx/402 requests to hit backup origin, with safe offline fallback

const SAFE_CACHE = "diusync-safe-fallback-v1";
const LEGACY_CACHE_PREFIXES = ["offlineCache", "next-static", "pages", "start-url"];

self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(SAFE_CACHE).then(function (cache) {
      return cache.add("/~offline").catch(function () {});
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (names) {
        return Promise.all(
          names.map(function (name) {
            const isLegacy = LEGACY_CACHE_PREFIXES.some(function (p) {
              return name === p || name.indexOf(p) === 0;
            });
            if (isLegacy && name !== SAFE_CACHE) {
              return caches.delete(name);
            }
            return Promise.resolve(false);
          })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

function shouldBypass(url, request) {
  if (request.method !== "GET") return true;
  if (url.origin !== self.location.origin) return true;
  var p = url.pathname;
  if (
    p === "/sw.js" ||
    p === "/firebase-messaging-sw.js" ||
    p.startsWith("/api/admin") ||
    p.startsWith("/api/upload") ||
    p.startsWith("/api/notes") ||
    p.startsWith("/api/users") ||
    p.startsWith("/main/system")
  ) {
    return true;
  }
  return false;
}

function isBadUpstream(res) {
  return !res || res.status >= 500 || res.status === 402 || res.status === 429;
}

self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);
  if (shouldBypass(url, event.request)) return;

  event.respondWith(
    (async function () {
      var res = null;
      try {
        res = await fetch(event.request);
      } catch (e) {
        res = null;
      }

      // Instant backup retry if primary origin errored or returned 5xx/402
      if (isBadUpstream(res)) {
        try {
          var retryReq =
            event.request.mode === "navigate"
              ? new Request(event.request.url, { cache: "no-store", credentials: event.request.credentials })
              : new Request(event.request, { cache: "no-store" });
          var retryRes = await fetch(retryReq);
          if (retryRes && !isBadUpstream(retryRes)) {
            res = retryRes;
          }
        } catch (e2) {}
      }

      if (res && res.ok) {
        // Save a copy of navigations in safe fallback cache for full outage/offline only
        if (event.request.mode === "navigate") {
          try {
            var clone = res.clone();
            event.waitUntil(
              caches.open(SAFE_CACHE).then(function (cache) {
                return cache.put(event.request, clone);
              })
            );
          } catch (e3) {}
        }
        return res;
      }

      // Full outage / offline fallback
      try {
        var cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === "navigate") {
          var offlinePage = await caches.match("/~offline");
          if (offlinePage) return offlinePage;
        }
      } catch (e4) {}

      if (res) return res;
      return new Response("Offline or temporarily unavailable.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    })()
  );
});
