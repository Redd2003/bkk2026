// 讓網站可以「加到主畫面」，而且沒網路時也打得開。
// - 網頁、程式、資料：先抓最新版，3.5 秒抓不到就用手機裡存的
// - 店家照片、地圖底圖、外部程式庫：存過就直接用（省流量、離線可看）
// 行程資料本身由 store.js 另外存在手機裡。
const V = "bkk-v3";
const CORE = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png"];
const TILE_MAX = 1500;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("bkk-") && k !== V && k !== "bkk-tiles" && k !== "bkk-media").map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const isTile = u => u.hostname === "server.arcgisonline.com";
const isLib = u => /^(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);
const isImg = u => (u.origin === location.origin && u.pathname.includes("/img/")) || (u.hostname.endsWith(".supabase.co") && u.pathname.includes("/storage/v1/object/public/"));

async function cacheFirst(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === "opaque") c.put(req, r.clone()).then(() => name === "bkk-tiles" && trim(c));
  return r;
}
async function trim(c) {
  const ks = await c.keys();
  for (let i = 0; i < ks.length - TILE_MAX; i++) await c.delete(ks[i]);
}
async function networkFirst(req) {
  const c = await caches.open(V);
  const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r });
  const slow = new Promise(res => setTimeout(res, 3500));
  try {
    const r = await Promise.race([net, slow]);
    if (r) return r;
  } catch (e) {}
  const hit = (await c.match(req)) || (await c.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? await c.match("index.html") : null);
  return hit || net;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (isTile(u)) e.respondWith(cacheFirst(req, "bkk-tiles"));
  else if (isLib(u) || isImg(u)) e.respondWith(cacheFirst(req, "bkk-media"));
  else if (u.origin === location.origin) e.respondWith(networkFirst(req));
});
