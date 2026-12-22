/* Học Python: lưu app về máy để mở được khi không có mạng.
   - Phần nặng, ít thay đổi (bộ chạy Python, phông chữ): lấy từ bộ nhớ trước, có rồi thì không tải lại.
   - Phần còn lại (trang, mã, bài học): lấy bản mới từ mạng trước, mất mạng thì dùng bản đã lưu. */
"use strict";

var SHELL = "hocpython-app-v4";
var HEAVY = "hocpython-python-314.0.8-v1";

var SHELL_FILES = [
  "./", "index.html", "manifest.webmanifest", "css/app.css", "data/content.json",
  "js/store.js", "js/editor.js", "js/runner.js", "js/steps.js", "js/platform.js", "js/app.js",
  "js/pyworker.js", "js/harness.py",
  "icons/icon-32.png", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
  "icons/maskable-192.png", "icons/maskable-512.png", "icons/qr.svg"
];

var HEAVY_FILES = [
  "pyodide/pyodide.mjs", "pyodide/pyodide.asm.mjs", "pyodide/pyodide.asm.wasm",
  "pyodide/python_stdlib.zip", "pyodide/pyodide-lock.json",
  "fonts/be-vietnam-pro-latin-400-normal.woff2", "fonts/be-vietnam-pro-latin-500-normal.woff2",
  "fonts/be-vietnam-pro-latin-600-normal.woff2", "fonts/be-vietnam-pro-latin-700-normal.woff2",
  "fonts/be-vietnam-pro-vietnamese-400-normal.woff2", "fonts/be-vietnam-pro-vietnamese-500-normal.woff2",
  "fonts/be-vietnam-pro-vietnamese-600-normal.woff2", "fonts/be-vietnam-pro-vietnamese-700-normal.woff2",
  "fonts/jetbrains-mono-latin-400-normal.woff2", "fonts/jetbrains-mono-latin-700-normal.woff2",
  "fonts/jetbrains-mono-vietnamese-400-normal.woff2", "fonts/jetbrains-mono-vietnamese-700-normal.woff2",
  "fonts/patrick-hand-latin-400-normal.woff2", "fonts/patrick-hand-vietnamese-400-normal.woff2"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    Promise.all([
      caches.open(SHELL).then(function (cache) {
        return cache.addAll(SHELL_FILES.map(function (u) { return new Request(u, { cache: "reload" }); }));
      }),
      caches.open(HEAVY).then(function (cache) {
        return Promise.all(HEAVY_FILES.map(function (u) {
          return cache.match(u).then(function (hit) { return hit || cache.add(u); });
        }));
      })
    ]).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.map(function (n) {
        if (n.indexOf("hocpython-") === 0 && n !== SHELL && n !== HEAVY) return caches.delete(n);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isHeavy(url) {
  return url.pathname.indexOf("/pyodide/") >= 0 || url.pathname.indexOf("/fonts/") >= 0;
}

function cacheFirst(request) {
  return caches.open(HEAVY).then(function (cache) {
    return cache.match(request).then(function (hit) {
      if (hit) return hit;
      return fetch(request).then(function (res) {
        if (res && res.ok) cache.put(request, res.clone());
        return res;
      });
    });
  });
}

function networkFirst(request) {
  return caches.open(SHELL).then(function (cache) {
    function saved() {
      return cache.match(request, { ignoreSearch: true }).then(function (hit) {
        if (hit || request.mode !== "navigate") return hit;
        return cache.match("index.html");
      });
    }
    return new Promise(function (resolve) {
      var settled = false;
      function finish(res) { if (!settled && res) { settled = true; resolve(res); } }
      // Mạng chậm quá 3 giây thì đưa bản đã lưu ra trước.
      var timer = setTimeout(function () { saved().then(finish); }, 3000);
      fetch(request).then(function (res) {
        clearTimeout(timer);
        if (res && res.ok) cache.put(request, res.clone());
        if (res && (res.ok || settled)) return finish(res);
        return saved().then(function (hit) { finish(hit || res); });
      }).catch(function () {
        clearTimeout(timer);
        saved().then(function (hit) { finish(hit || Response.error()); });
      });
    });
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(isHeavy(url) ? cacheFirst(request) : networkFirst(request));
});
