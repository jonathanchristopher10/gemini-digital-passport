/*
 * Offline queue for stamps (approach borrowed from the earlier prototype).
 *
 * An NFC tap in a dead corner of the hall fails to load, and the guest walks
 * away thinking they were stamped. So: catch failed navigations to /b/<code>,
 * save the tap in IndexedDB, show an honest "saved" page, and send the queue
 * to /api/visits/sync once the phone is back online.
 *
 * Plain ES5-style JS, served as-is from /public.
 */

var DB_NAME = "stamp-queue";
var STORE = "pending";

function openDb() {
  return new Promise(function (resolve, reject) {
    var req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = function () {
      req.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
    };
    req.onsuccess = function () { resolve(req.result); };
    req.onerror = function () { reject(req.error); };
  });
}

function withStore(mode, fn) {
  return openDb().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE, mode);
      var result = fn(tx.objectStore(STORE));
      tx.oncomplete = function () { resolve(result && result.result); };
      tx.onerror = function () { reject(tx.error); };
    });
  });
}

function enqueue(item) { return withStore("readwrite", function (s) { return s.add(item); }); }
function readAll() { return withStore("readonly", function (s) { return s.getAll(); }); }
function clearIds(ids) {
  return withStore("readwrite", function (s) { ids.forEach(function (id) { s.delete(id); }); });
}

/** Retries are safe: one stamp per booth is enforced by the database. */
function drain() {
  return readAll().then(function (items) {
    if (!items || items.length === 0) return;
    return fetch("/api/visits/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        items: items.slice(0, 20).map(function (i) { return { code: i.code, at: i.at }; }),
      }),
    }).then(function (res) {
      if (res.ok) return clearIds(items.slice(0, 20).map(function (i) { return i.id; }));
    });
  }).catch(function () { /* still offline */ });
}

function savedPage(count) {
  return new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    "<title>Saved offline</title><style>" +
    "*{box-sizing:border-box;margin:0;padding:0}" +
    "body{min-height:100dvh;display:grid;place-items:center;text-align:center;padding:24px;" +
    "background:#fef7e0;color:#1f1f1f;font:16px/1.5 system-ui,-apple-system,sans-serif}" +
    "main{max-width:400px;display:flex;flex-direction:column;gap:14px}" +
    "h1{font-size:1.9rem;line-height:1.15}" +
    "a{display:block;padding:15px;border-radius:99px;background:#1f1f1f;color:#fff;" +
    "font-weight:600;text-decoration:none}" +
    "</style></head><body><main>" +
    '<div style="font-size:52px">📶</div>' +
    "<h1>Saved: no signal here</h1>" +
    "<p>Your stamp is stored on this phone and will be added as soon as you have signal." +
    (count > 1 ? " (" + count + " waiting.)" : "") + "</p>" +
    "<p>Stempel kamu tersimpan di ponsel ini dan akan ditambahkan begitu ada sinyal.</p>" +
    '<a href="/">Open my passport</a>' +
    "</main></body></html>",
    { status: 200, headers: { "content-type": "text/html; charset=utf-8" } }
  );
}

self.addEventListener("install", function () { self.skipWaiting(); });

self.addEventListener("activate", function (e) {
  e.waitUntil(self.clients.claim().then(drain));
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  var match = url.pathname.match(/^\/b\/([0-9a-f]{16})$/);
  if (!match) return;

  // Network first: a stamp must reach the server whenever it can.
  event.respondWith(
    fetch(req).then(function (res) {
      event.waitUntil(drain());
      return res;
    }).catch(function () {
      return enqueue({ code: match[1], at: new Date().toISOString() })
        .then(readAll)
        .then(function (all) { return savedPage(all.length); })
        .catch(function () { return savedPage(1); });
    })
  );
});

self.addEventListener("message", function (event) {
  if (event.data === "drain") event.waitUntil(drain());
});
