/* Sol Spanish offline support + daily reminders. The app works without internet; videos, podcasts and natural voice clips need it. */
const CACHE = "sol-v7";
const SHELL = ["spanish-app.html", "spanish-content.js", "sol-library.js", "sol-app.js", "sol-manifest.webmanifest", "sol-icon-192.png", "sol-icon-512.png", "sol-icon-180.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const own = url.origin === location.origin;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!own && !fonts) return;
  /* audio goes straight to the network: Safari needs real range responses for media */
  if (e.request.headers.has("range") || /\.mp3$/.test(url.pathname)) return;
  /* always-fresh data files: network first, cache as a fallback */
  if (own && /(sol-podcasts|index)\.json$/.test(url.pathname)) {
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cl = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cl)); } return r; }).catch(() => caches.match(e.request).then(h => h || Response.error())));
    return;
  }
  /* everything else: serve from cache straight away, refresh it in the background */
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: own});
    const net = fetch(e.request).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(e.request, r.clone()); return r; }).catch(() => hit || Response.error());
    return hit || net;
  }));
});

/* daily reminder pushed by the GitHub Actions job */
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {body: e.data && e.data.text()}; }
  e.waitUntil(self.registration.showNotification(d.title || "¿Practicamos? ☀️", {
    body: d.body || "Five minutes of Spanish keeps your streak alive.",
    icon: "sol-icon-192.png", badge: "sol-icon-192.png", tag: "sol-daily", renotify: true,
    data: {url: d.url || "./spanish-app.html"}
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || "./spanish-app.html", self.location).href;
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(list => {
    for (const c of list) if (c.url.split("#")[0].includes("spanish-app.html") && "focus" in c) return c.focus();
    return self.clients.openWindow(target);
  }));
});
