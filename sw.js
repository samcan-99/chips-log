// Change the version number when you upload a new index.html
var CACHE = 'pita-v2';
var FILES = ['./', 'index.html', 'manifest.json', 'icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// App files: internet first, saved copy if offline or slow. Sheet traffic is untouched.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  var live = fetch(req).then(function (res) {
    if (res.ok) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
    }
    return res;
  });
  var slow = new Promise(function (resolve, reject) { setTimeout(reject, 3000); });
  e.respondWith(Promise.race([live, slow]).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || live; });
  }));
});
