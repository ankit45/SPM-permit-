/* Smart Work Permit – SPM Maintenance · service worker (Build v14)
   Network-first for the same-origin app shell, cache as offline fallback.
   Non-GET requests and every external origin (Firebase, Google Fonts) are left
   entirely to the browser, so Firestore's own offline persistence stays in charge. */
const CACHE = "spm-ptw-v14";
const SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                 // never touch writes
  let u;
  try { u = new URL(req.url); } catch (err) { return; }
  if (u.origin !== self.location.origin) return;    // Firebase, fonts, CDNs: untouched
  if (u.pathname.indexOf("/sw.js") >= 0) return;

  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok && res.type !== "opaque") {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy).catch(() => {}));
        }
        return res;
      })
      .catch(() => caches.match(req).then(m => m || caches.match("./index.html")))
  );
});
