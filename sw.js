// 很小的 service worker：讓手機可以「加到主畫面」並在沒網路時打開上次看過的畫面。
// 網頁本身一律先抓最新版（network-first），所以更新後大家重新打開就是新的。
const C = "bkk-v2";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r })
      .catch(() => caches.match(e.request))
  );
});
