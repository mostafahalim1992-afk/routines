/* Routines service worker.
   Two small jobs: keep the page working with no connection, and give it a real
   notification channel, so registration.showNotification() puts a reminder in
   the phone's tray instead of a banner inside the page. */
var CACHE = 'routines-shell-v2';
var SHELL = ['./', './index.html', './app.js', './styles.css', './manifest.json',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL);
  }).catch(function () { /* nothing to precache yet */ }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) {
      return k === CACHE ? null : caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

// Only our own files go through the cache. Weather, prayer times and Firebase
// talk to their own servers and are left alone.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(function (res) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
    return res;
  }).catch(function () {
    return caches.match(req).then(function (hit) {
      if (hit) return hit;
      return caches.match('./index.html');
    });
  }));
});

// Optional path: the page may also ask the worker to post the notification.
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type !== 'notify') return;
  e.waitUntil(self.registration.showNotification(d.title || 'Routines', {
    body: d.body || '',
    tag: d.tag || 'routines',
    lang: 'ar',
    dir: 'rtl',
    data: { url: d.url || './' }
  }));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if ('focus' in list[i]) return list[i].focus();
    }
    if (self.clients.openWindow) return self.clients.openWindow(url);
  }));
});
