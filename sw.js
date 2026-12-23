// Crazy Good Journal service worker: keeps the app shell available, always prefers the network.
// Journal data (Supabase) and CDN scripts are never cached here.
const CACHE = "cg-journal-v2";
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

// Push notifications from the journal (fills, options, hedges).
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: "Crazy Good Journal", body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "Crazy Good Journal", {
    body: d.body || "", tag: d.tag, renotify: !!d.tag, icon: "/assets/img/app-192.png", badge: "/assets/img/app-192.png",
    data: { url: d.url || "/journal.html" }
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/journal.html";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) if ("focus" in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
