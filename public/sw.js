// DIU Sync Resilient PWA Service Worker (v2)
// - Never caches HTML pages for online navigations (prevents stale chunk white-screen on cold PWA launch)
// - Instantly retries failed/5xx/402 requests to hit backup Vercel origin via Cloudflare Worker
// - Falls back to /~offline only when truly offline / both origins unreachable

const OFFLINE_CACHE = "diusync-offline-only-v2";
const LEGACY_CACHE_PREFIXES = [
  "diusync-safe-fallback",
  "offlineCache",
  "next-static",
  "pages",
  "start-url",
];

self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(OFFLINE_CACHE).then(function (cache) {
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
            if (isLegacy && name !== OFFLINE_CACHE) {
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
        // Always bypass browser HTTP cache for HTML navigations so chunks never mismatch
        var netReq =
          event.request.mode === "navigate"
            ? new Request(event.request.url, {
                cache: "no-store",
                credentials: event.request.credentials,
              })
            : event.request;
        res = await fetch(netReq);
      } catch (e) {
        res = null;
      }

      // Instant backup retry if primary origin errored or returned 5xx/402
      if (isBadUpstream(res)) {
        try {
          var retryReq =
            event.request.mode === "navigate"
              ? new Request(event.request.url, {
                  cache: "no-store",
                  credentials: event.request.credentials,
                })
              : new Request(event.request, { cache: "no-store" });
          var retryRes = await fetch(retryReq);
          if (retryRes && !isBadUpstream(retryRes)) {
            res = retryRes;
          }
        } catch (e2) {}
      }

      if (res && res.ok) {
        return res;
      }

      // Only if both network attempts failed, serve /~offline for navigations
      if (event.request.mode === "navigate") {
        try {
          var offlinePage = await caches.match("/~offline");
          if (offlinePage) return offlinePage;
        } catch (e3) {}
      }

      if (res) return res;
      return new Response("Offline or temporarily unavailable.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    })()
  );
});
