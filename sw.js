/* Routines service worker.
   Its job is small: keep the app installable and give the page a real
   notification channel, so registration.showNotification() puts a message in
   the phone's notification tray instead of an in-page banner. */
var CACHE = 'routines-v1';
var SHELL = ['./', './index.html', './manifest.json'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL);
  }).catch(function () { /* first load offline: nothing to precache */ }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) {
      return k === CACHE ? null : caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

// Network first for the page itself so a new version shows up; cache keeps it
// working with no connection.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put('./index.html', copy); }).catch(function () {});
      return res;
    }).catch(function () {
      return caches.match('./index.html');
    }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (hit) {
    return hit || fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); }).catch(function () {});
      return res;
    });
  }));
});

// Optional path: the page may also ask the worker to post the notification.
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type !== 'notify') return;
  e.waitUntil(self.registration.showNotification(d.title || 'يومي', {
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
