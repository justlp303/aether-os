const CACHE_NAME = "aether-os-shell-v11";
const SHELL_FILES = [
  "/",
  "/index.html",
  "/style.css",
  "/app-overhaul.css",
  "/freedom-update.css",
  "/os-update-1.css",
  "/mobile.css",
  "/os-update-1.js",
  "/aether-pets.js",
  "/aether-music.js",
  "/aether-radio.js",
  "/client-api.js",
  "/script.js",
  "/apps-extra.js",
  "/community.js",
  "/freedom-update.js",
  "/freedom-finale.js",
  "/boot.js",
  "/boot.css",
  "/aether-icon.svg",
  "/aether-favicon-128.png",
  "/user-dock-1024.png",
  "/bot-message-square-dock-1024.png",
  "/folder-dock.svg",
  "/mail-dock.svg",
  "/video-dock.svg",
  "/globe-dock-1024.png",
  "/file-text-dock-1024.png",
  "/calculator-dock.svg",
  "/calendar-dock-1024.png",
  "/notebook-pen-dock-1024.png",
  "/settings-dock-1024.png",
  "/info-circle-dock-1024.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_FILES))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith("aether-os-") && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  // Never cache API requests, authentication, uploads, or other live user data.
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put("/", response.clone()));
          return response;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match("/")) || Response.error())
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      const fresh = fetch(request).then(response => {
        if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
        return response;
      }).catch(() => cached);
      return cached || fresh;
    })
  );
});