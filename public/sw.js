const CACHE_NAME = "italy-card-game-v1";
const ASSETS_TO_CACHE = [
  "/",
  "/index.html",
  "/manifest.json",
  "/src/main.tsx",
  "/src/App.tsx",
  "/src/index.css",
];

// Install Event
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[Service Worker] Caching all shell assets");
      return cache.addAll(ASSETS_TO_CACHE).catch(err => {
        console.warn("Soft warning during asset pre-cache: ", err);
      });
    })
  );
  self.skipWaiting();
});

// Activate Event
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log("[Service Worker] Removing old cache", key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Event (Network-First Fallback-to-Cache Strategy)
self.addEventListener("fetch", (e) => {
  // Only cache GET requests (exclude socket communication / post methods)
  if (e.request.method !== "GET" || e.request.url.includes("/socket.io/") || e.request.url.includes("hot-update")) {
    return;
  }
  
  e.respondWith(
    fetch(e.request)
      .then((response) => {
        // Clone the response because it's a stream and can only be consumed once
        const resClone = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(e.request, resClone);
        });
        return response;
      })
      .catch(() => {
        return caches.match(e.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // Default fallbacks for major index assets
          if (e.request.mode === "navigate") {
            return caches.match("/");
          }
        });
      })
  );
});
