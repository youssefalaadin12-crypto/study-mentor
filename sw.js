// Study mentor phone app (11 Dec 2026). Only for the online copy (GitHub Pages).
// Everything is fetched from the network first, so the newest list and page always win when there is signal.
// The saved copy is used only when the phone is offline. GitHub API calls (taps -> events.json) are never cached.
const VERSION = "mentor-v1";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;   // api.github.com etc. go straight to the network
  if (url.pathname.endsWith("/events.json")) return;
  e.respondWith(networkFirst(req));
});
async function networkFirst(req){
  const key = new URL(req.url); key.search = "";                       // data.json?t=123 -> one saved copy
  const cache = await caches.open(VERSION);
  try {
    const r = await fetch(req);
    if (r.ok) cache.put(key.href, r.clone());
    return r;
  } catch (err) {
    const hit = (await cache.match(key.href)) || (req.mode === "navigate" ? (await cache.match("index.html")) || (await cache.match("./")) : null);
    if (!hit) throw err;
    const h = new Headers(hit.headers); h.set("X-From-Cache", "1");    // the page shows "Offline · list from HH:MM"
    return new Response(await hit.blob(), {status: hit.status, statusText: hit.statusText, headers: h});
  }
}
