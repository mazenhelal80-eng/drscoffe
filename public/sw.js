// ==============================================================================
// Doctor's Coffee — Production Service Worker (v3: PWA + Web Push)
// Safe static caching + graceful offline fallback + Web Push notification handling.
// NEVER caches /admin, /api, /checkout, /cart, /register, /notifications, or non-GET.
// ==============================================================================

const STATIC_CACHE = "drs-coffee-static-v3";
const IMAGE_CACHE = "drs-coffee-images-v3";
const ALLOWED_CACHES = [STATIC_CACHE, IMAGE_CACHE];

const PRECACHE_URLS = [
  "/offline.html",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/brand/logo-light.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !ALLOWED_CACHES.includes(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function isExcludedPath(pathname) {
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/cart") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/notifications")
  );
}

/**
 * Strictly validates notification target URL to prevent open redirects.
 * Only same-origin relative paths starting with "/" (never "//", "/admin", "/api", or protocols).
 */
function sanitizeNotificationTargetUrl(raw) {
  if (typeof raw !== "string") return "/";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 200) return "/";
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) return "/";
  if (/[\r\n\t\0]/.test(trimmed) || /^[a-z]+:/i.test(trimmed)) return "/";
  if (trimmed.startsWith("/admin") || trimmed.startsWith("/api")) return "/";
  return trimmed;
}

function sendSignedNotificationTrack(trackToken, eventType) {
  if (!trackToken || (eventType !== "clicked" && eventType !== "closed")) {
    return Promise.resolve();
  }
  return fetch("/api/push/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trackToken, event: eventType }),
    keepalive: true,
  }).catch(() => undefined);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Never intercept non-GET requests (orders, admin CRUD, uploads, auth)
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Only handle same-origin requests
  if (url.origin !== self.location.origin) return;

  // Never intercept dev-server bundles on localhost (unhashed Turbopack chunks cause hydration mismatches)
  const isLocalhost =
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1" ||
    url.hostname === "::1";
  if (isLocalhost && url.pathname.startsWith("/_next/")) return;

  // Never cache private admin pages, APIs, live pricing, cart, or checkout
  if (isExcludedPath(url.pathname)) return;

  // 1. Navigation requests: Network-first with graceful offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedOffline = await caches.match("/offline.html");
        return (
          cachedOffline ||
          new Response("لا يوجد اتصال بالإنترنت حالياً.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          })
        );
      })
    );
    return;
  }

  // 2. Hashed Next.js static bundles, fonts, and brand icons: Cache-first
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/brand/")
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response && response.ok && response.type === "basic") {
              const copy = response.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  // 3. Public storefront product images: Stale-While-Revalidate
  if (url.pathname.startsWith("/images/")) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === "basic") {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkPromise;
      })
    );
  }
});

// ==============================================================================
// Web Push Notification Handlers (Phase 2)
// ==============================================================================

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    const fallbackText = event.data ? event.data.text() : "";
    payload = { title: "Doctor's Coffee", body: fallbackText };
  }

  const title =
    typeof payload.title === "string" && payload.title.trim()
      ? payload.title.trim()
      : "Doctor's Coffee";
  const body =
    typeof payload.body === "string" && payload.body.trim()
      ? payload.body.trim()
      : "لديك تحديث جديد من Doctor's Coffee.";
  const targetUrl = sanitizeNotificationTargetUrl(payload.targetUrl);

  const options = {
    body,
    icon: typeof payload.icon === "string" && payload.icon.startsWith("/") ? payload.icon : "/icons/icon-192x192.png",
    badge: typeof payload.badge === "string" && payload.badge.startsWith("/") ? payload.badge : "/icons/icon-192x192.png",
    dir: "rtl",
    lang: "ar",
    tag: typeof payload.notificationId === "string" ? `drs-notif-${payload.notificationId}` : "drs-coffee-notif",
    data: {
      targetUrl,
      notificationId: typeof payload.notificationId === "string" ? payload.notificationId : null,
      trackToken: typeof payload.trackToken === "string" ? payload.trackToken : null,
    },
  };

  if (typeof payload.image === "string" && payload.image.startsWith("/")) {
    options.image = payload.image;
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = sanitizeNotificationTargetUrl(data.targetUrl);
  const fullTargetUrl = new URL(targetUrl, self.location.origin).href;

  event.waitUntil(
    Promise.all([
      sendSignedNotificationTrack(data.trackToken, "clicked"),
      self.clients
        .matchAll({ type: "window", includeUncontrolled: true })
        .then(async (clientList) => {
          for (const client of clientList) {
            if (client.url.startsWith(self.location.origin) && "focus" in client) {
              if ("navigate" in client && client.url !== fullTargetUrl) {
                try {
                  await client.navigate(fullTargetUrl);
                } catch {
                  // Ignore navigation error if tab blocks navigate
                }
              }
              return client.focus();
            }
          }
          if (self.clients.openWindow) {
            return self.clients.openWindow(fullTargetUrl);
          }
          return undefined;
        }),
    ])
  );
});

self.addEventListener("notificationclose", (event) => {
  const data = event.notification.data || {};
  event.waitUntil(sendSignedNotificationTrack(data.trackToken, "closed"));
});
