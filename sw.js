/* Gently Yonder service worker (2026-12-01): pages you open stay readable offline.
   HTML: network first, falling back to the last copy you opened. Styles, scripts, fonts, data: cache first, refreshed in the
   background. No tracking. Push (2026-12-18): shows only the reminders a reader turned on (js/gy-push.js). */
var V = "gy-v1", CORE = ["/", "/index.html", "/style-v2.css", "/travel-changes.html", "/tools/index.html", "/offline.html"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin) return;
  if (r.mode === "navigate" || (r.headers.get("accept") || "").indexOf("text/html") >= 0) {
    e.respondWith(fetch(r).then(function (res) { var c = res.clone(); caches.open(V).then(function (ca) { ca.put(r, c); }); return res; })
      .catch(function () { return caches.match(r).then(function (m) { return m || caches.match("/offline.html"); }); }));
    return;
  }
  e.respondWith(caches.match(r).then(function (m) {
    var net = fetch(r).then(function (res) { if (res.ok) { var c = res.clone(); caches.open(V).then(function (ca) { ca.put(r, c); }); } return res; }).catch(function () { return m; });
    return m || net;
  }));
});
self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || "Gently Yonder", {
    body: d.body || "", tag: d.tag || "gy", icon: "/favicon-192.png", badge: "/favicon-192.png", data: { url: d.url || "/" }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if (list[i].url === url && "focus" in list[i]) return list[i].focus(); }
    return self.clients.openWindow(url);
  }));
});
