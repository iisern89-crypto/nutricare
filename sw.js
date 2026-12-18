const CACHE_NAME = "nutricare-offline-v23";
const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./foto-agent.html",
  "./css/styles.css?v=23",
  "./js/data.js?v=23",
  "./js/app.js?v=23",
  "./js/phoenix-study.js?v=23",
  "./js/phoenix-auth.js?v=23",
  "./js/phoenix-sync.js?v=23",
  "./manifest.json",
  "./manifest-agent.json",
  "./favicon.ico",
  "./favicon.png",
  "./phoenix-touch-180.png",
  "./phoenix-icon-192.png",
  "./phoenix-icon-512.png",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png"
];

// Instal·lació: descarrega sempre la versió més recent (sense caché HTTP antiga) i la guarda offline
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        ASSETS_TO_CACHE.map((url) =>
          fetch(new Request(url, { cache: "no-cache" }))
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      );
    })
  );
});

// Activació: neteja versions antigues de la memòria cau
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

// Intercepció de peticions:
// - Si hi ha internet ràpid, actualitza la memòria cau amb l'última versió i la retorna.
// - Si no hi ha cobertura / Mode Avió (o triga més de 2.5s), carrega a l'instant des de la memòria interna del mòbil.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  // Mai interceptar ni guardar en memòria cau peticions externes (Firebase/Firestore/Auth/Gemini)
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(
    new Promise((resolve) => {
      let settled = false;

      // Temporitzador de seguretat per a cobertura hospitalària feble (2.5 segons)
      const timeoutId = setTimeout(() => {
        if (settled) return;
        caches.match(event.request, { ignoreSearch: true }).then((cached) => {
          if (cached && !settled) {
            settled = true;
            resolve(cached);
          }
        });
      }, 2500);

      fetch(event.request, { cache: "no-cache" })
        .then((networkResponse) => {
          clearTimeout(timeoutId);
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          if (!settled) {
            settled = true;
            resolve(networkResponse);
          }
        })
        .catch(() => {
          clearTimeout(timeoutId);
          if (settled) return;
          caches
            .match(event.request, { ignoreSearch: true })
            .then((cached) => {
              settled = true;
              if (cached) {
                resolve(cached);
              } else {
                resolve(caches.match("./index.html"));
              }
            });
        });
    })
  );
});
