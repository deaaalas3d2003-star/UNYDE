/* UNYDE demo service worker: network first, cached copy when offline. Caches only this demo's own files. */
const CACHE = "unyde-demo-v7";
const FILES = ["./", "index.html", "styles.css", "depth.css", "flow.css", "polish.css", "data.js", "data-social.js", "data-campus.js", "data-v5.js", "data-v6.js", "i18n.js", "i18n2.js", "i18n3.js", "i18n4.js", "i18n5.js", "i18n6.js", "i18n7.js", "icons.js", "icons-u.js", "app-core.js", "app-views.js", "app-design.js", "app-flow.js", "app-tools.js", "app-main.js", "icon.svg", "manifest.json"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); return r; }).catch(() => caches.match(e.request).then((m) => m || caches.match("index.html"))));
});
