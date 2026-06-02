// public/sw.js
// ─── Service Worker (Sprint 9) ────────────────────────────────────────────────
// Strategie:
//   - App Shell (HTML, JS, CSS): Cache First — schneller Start, offline fähig
//   - API-Calls zu Supabase: Network First mit Offline-Fallback
//   - PDF/Bilder: Stale-While-Revalidate
//
// Registration in main.jsx:
//   if ('serviceWorker' in navigator) {
//     navigator.serviceWorker.register('/sw.js');
//   }

const CACHE_NAME   = "invoice-app-v1";
const OFFLINE_PAGE = "/offline.html";

// App Shell — wird beim Install gecacht
const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

// ─── Install ──────────────────────────────────────────────────────────────────
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// ─── Activate ─────────────────────────────────────────────────────────────────
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// ─── Fetch Strategy ───────────────────────────────────────────────────────────
self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);

  // Supabase API → Network First
  if (url.hostname.includes("supabase.co") || url.hostname.includes("clerk.")) {
    event.respondWith(networkFirst(request));
    return;
  }

  // CDN (jsPDF, fonts) → Stale-While-Revalidate
  if (url.hostname.includes("cdnjs") || url.hostname.includes("fonts.")) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  // App Shell → Cache First
  if (request.method === "GET") {
    event.respondWith(cacheFirst(request));
    return;
  }
});

// ─── Strategies ───────────────────────────────────────────────────────────────
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    // Offline: Für Navigation → Offline-Seite
    if (request.mode === "navigate") {
      return caches.match(OFFLINE_PAGE) || new Response(offlineFallback(), { headers: { "Content-Type": "text/html" } });
    }
    return new Response("Offline", { status: 503 });
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok && request.method === "GET") {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    return cached || new Response(JSON.stringify({ error: "Offline" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);
  const fetchPromise = fetch(request).then(response => {
    if (response.ok) {
      caches.open(CACHE_NAME).then(c => c.put(request, response.clone()));
    }
    return response;
  }).catch(() => null);
  return cached || await fetchPromise;
}

// ─── Push Notifications (Zahlungserinnerungen — Sprint 9b) ───────────────────
self.addEventListener("push", event => {
  if (!event.data) return;
  const data = event.data.json();
  event.waitUntil(
    self.registration.showNotification(data.title || "Invoice App", {
      body:    data.body    || "",
      icon:    "/icons/icon-192.png",
      badge:   "/icons/icon-72.png",
      tag:     data.tag     || "invoice-reminder",
      data:    data.url     || "/",
      actions: [
        { action: "open",    title: "Öffnen" },
        { action: "dismiss", title: "Schließen" },
      ],
    })
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  if (event.action === "dismiss") return;
  const url = event.notification.data || "/";
  event.waitUntil(
    clients.matchAll({ type: "window" }).then(clientList => {
      for (const client of clientList) {
        if (client.url === url && "focus" in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});

// ─── Offline Fallback HTML ────────────────────────────────────────────────────
function offlineFallback() {
  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Rechnungs-App — Offline</title>
  <style>
    body { font-family: -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #F7F7F5; color: #1A1A18; text-align: center; padding: 20px; }
    .icon { font-size: 48px; margin-bottom: 16px; }
    h1 { font-size: 20px; font-weight: 600; margin: 0 0 8px; }
    p { color: #78786E; font-size: 14px; line-height: 1.5; max-width: 300px; }
    button { margin-top: 16px; padding: 10px 20px; background: #1D4ED8; color: #fff; border: none; border-radius: 8px; font-size: 14px; cursor: pointer; }
  </style>
</head>
<body>
  <div>
    <div class="icon">📋</div>
    <h1>Keine Verbindung</h1>
    <p>Du bist gerade offline. Deine gespeicherten Rechnungen sind noch verfügbar.</p>
    <button onclick="location.reload()">Erneut versuchen</button>
  </div>
</body>
</html>`;
}
