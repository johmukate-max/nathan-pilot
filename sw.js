const CACHE = "nathan-pilot-v1";
const FICHIERS = ["./", "index.html", "bible.html", "pages.html", "identite.js?v=10", "bible-ia.js", "securite.js", "sapiora.png", "manifest.json", "IMG-20261217-WA0019.jpg"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all(FICHIERS.map(f => c.add(new Request(f, { cache: "reload" })).catch(() => {})))
  ));
});

self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== location.origin || url.pathname.endsWith(".zip")) return;
  e.respondWith(
    fetch(r).then(rep => {
      if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then(c => c.put(r, copie)); }
      return rep;
    }).catch(async () =>
      (await caches.match(r)) ||
      (await caches.match(r, { ignoreSearch: true })) ||
      Response.error())
  );
});
