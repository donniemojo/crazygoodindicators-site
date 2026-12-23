// Crazy Good Journal service worker: keeps the app shell available, always prefers the network.
// Journal data (Supabase) and CDN scripts are never cached here.
const CACHE = "cg-journal-v1";
const SHELL = ["/journal.html", "/assets/style.css", "/assets/journal.css", "/assets/journal.js",
               "/assets/journal-options.js", "/assets/journal-config.js", "/assets/img/app-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(url.pathname, copy)); }
      return res;
    }).catch(() => caches.match(url.pathname).then((r) => r || caches.match("/journal.html")))
  );
});
