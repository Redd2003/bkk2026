(function () {
"use strict";
const S = window.Store;
const DAYS = [
 { k: "d21", hs: "", he: "bkk", d: "12/21", w: "一", t: "抵達曼谷", n: "高雄 18:00 飛，20:35 到廊曼機場（DMK），約 22:00 出機場。6 人叫 2 台 Grab，或叫一台 6 人座大車。" },
 { k: "d22", hs: "bkk", he: "bkk", d: "12/22", w: "二", t: "水門・暹羅・AETHER・朱拉夜市", n: "最晚 12:30～13:00 到水門就好，早上兩間起得來再去。" },
 { k: "d23", hs: "bkk", he: "bkk", d: "12/23", w: "三", t: "嵩越路（松瓦路）・咖哩飯・鄭王廟・火山排骨", n: "最晚 12:00 到龍蓮寺站。晚上結束約 23:00，隔天要退房，先收行李。" },
 { k: "d24", hs: "bkk", he: "pty", d: "12/24", w: "四", t: "退房・吃逛・前往芭達雅", n: "包車已安排，行李整天放車上。退房時間請先確認。17:30 出發去芭達雅。" },
 { k: "d25", hs: "pty", he: "pty", d: "12/25", w: "五", t: "格蘭島快艇・週末夜市", n: "10:30 左右出發。包快艇前講好回程時間、上下船海灘、是否含來回。" },
 { k: "d26", hs: "pty", he: "", d: "12/26", w: "六", t: "恰圖恰・Sky Bar・Asiatique・廊曼返台", n: "最晚 10:30 退房出發。男生穿長褲＋包鞋（Sky Bar 規定）。大麻相關的東西退房前用完或丟掉，行李口袋都檢查，任何東西都不能帶上飛機。" }
];
const HNAME = { bkk: "曼谷住宿", pty: "芭達雅住宿" };

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = v => typeof v === "number" && isFinite(v);
const hasLL = p => p && num(p.lat) && num(p.lng);
const parseC = v => { const c = String(v || "").match(/-?\d+(?:\.\d+)?/g); if (c && c.length >= 2) { const a = +c[0], b = +c[1]; if (Math.abs(a) <= 90 && Math.abs(b) <= 180) return [a, b] } return null };
const mapUrl = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
const navUrl = q => "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(q);
const svUrl = s => hasLL(s) ? "https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=" + s.lat + "," + s.lng : "";
const placeStr = p => hasLL(p) ? p.lat.toFixed(5) + "," + p.lng.toFixed(5) : (p.q || p.name || "");

const ICON = {
 pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0112 2.5a7 7 0 017 7C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 nav: '<path d="M3 11l18-8-8 18-2-8z"/>',
 eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
 chev: '<path d="M6 9l6 6 6-6"/>',
 grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
 route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.5 3.5 0 000-7H9a3.5 3.5 0 010-7h7"/>',
 walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="M9.5 21l2-6.5 2.5 2.5v4M8 11.5l2.5-3.5 3.5 1 2 3 2.5 1M10.5 8l-1 6"/>',
 bed: '<path d="M3 18V6M3 14h18v4M21 14v-3a3 3 0 00-3-3h-7v6"/><circle cx="7" cy="10.5" r="1.8"/>'
};
const ic = (n, cls = "i") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

// 沒有店面照時，依類型顯示線條圖示
const CATS = [["hotel", /飯店|hotel|住宿|退房|入住/i], ["plane", /機場|airport/i], ["train", /MRT|BTS|站/], ["boat", /碼頭|pier|快艇/i], ["island", /島|koh/i], ["temple", /廟|wat |wat$/i], ["bar", /bar|aether|頂樓/i], ["market", /夜市|市集|市場|market|big c|bazaar/i], ["fun", /kart|flyers|鞦韆|賽車/i], ["cafe", /caf[eé]|咖啡|house|green/i], ["food", /飯|麵|火鍋|排骨|打拋|早午餐|晚餐|宵夜|jeh|joe|phed|kuay|fran|kraz|curry|捲餅|wanjai/i]];
const CICO = { hotel: '<path d="M14 40V18h20v22M10 40h28M19 24h3v3h-3zM26 24h3v3h-3zM19 31h3v3h-3zM26 31h3v3h-3z"/>', plane: '<path d="M8 28l14-4 8-14 4 1-4 12 10 2 2 4-12 1-8 10-4-1 3-9-12 1z"/>', train: '<path d="M15 12h18v20H15zM15 24h18M19 36l-3 4M29 36l3 4M19 29h1M28 29h1"/>', boat: '<path d="M8 30h32l-6 8H14zM24 10v20M24 12l10 14H24"/>', island: '<path d="M6 38c8-6 28-6 36 0M24 36V18M24 18c-6-4-12-2-14 2M24 18c6-4 12-2 14 2M24 18c-2-5-6-7-10-6"/>', temple: '<path d="M24 6l3 8h-6zM14 22l10-8 10 8M12 40h24M16 22v18M32 22v18M22 30h4v10h-4z"/>', bar: '<path d="M12 12h24L24 26zM24 26v12M16 40h16"/>', market: '<path d="M8 18l4-8h24l4 8zM8 18c0 3 4 4 6 2 2 2 6 2 8 0 2 2 6 2 8 0 2 2 6 1 6-2M12 22v18h24V22M20 40v-9h8v9"/>', fun: '<path d="M10 32a8 8 0 1016 0 8 8 0 10-16 0M30 32a5 5 0 1010 0 5 5 0 10-10 0M14 24h16l6 6"/>', cafe: '<path d="M12 20h20v10a8 8 0 01-8 8h-4a8 8 0 01-8-8zM32 22h3a4 4 0 010 8h-3M18 12c0 2 2 2 2 4M24 10c0 2 2 2 2 4"/>', food: '<path d="M10 26h28a14 14 0 01-28 0zM8 26h32M30 8l-8 16M36 10l-10 14"/>', shop: '<path d="M10 18h28l-2 22H12zM18 18v-4a6 6 0 0112 0v4"/>' };
const catOf = s => { const t = (s.name || "") + " " + (s.q || ""); for (const [c, r] of CATS) if (r.test(t)) return c; return "shop" };
const thumb = s => { const u = S.imgUrl(s, true); return `<span class="th">${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : `<svg viewBox="0 0 48 48" aria-hidden="true">${CICO[catOf(s)]}</svg>`}</span>` };

let data = { stops: [], hotels: {}, photos: [], members: {} };
let cur = "all", editing = false, open = new Set(), drag = null, pending = false, loaded = false;

/* ---------- 初始日期：網址 #d22 → 上次看的 → 旅行中就是今天 → 總覽 ---------- */
(function initDay() {
 const ok = k => k === "all" || DAYS.some(d => d.k === k);
 const h = location.hash.slice(1);
 if (ok(h)) { cur = h; return }
 const t = new Date(), md = (t.getMonth() + 1) + "/" + t.getDate();
 const td = t.getFullYear() === 2026 && DAYS.find(d => d.d === md);
 if (td) { cur = td.k; return }
 try { const s = localStorage.getItem("bkkDay"); if (ok(s)) cur = s } catch (e) {}
})();
const todayKey = (() => { const t = new Date(); if (t.getFullYear() !== 2026) return ""; const md = (t.getMonth() + 1) + "/" + t.getDate(); return (DAYS.find(d => d.d === md) || {}).k || "" })();

/* ---------- 資料整理 ---------- */
const dayStops = k => data.stops.filter(s => s.day === k).sort((a, b) => (a.o ?? 0) - (b.o ?? 0));
function items(k) {
 const out = [];
 for (const s of dayStops(k)) {
  const g = String(s.g || "").trim(), last = out[out.length - 1];
  if (g && last && last.g === g) last.m.push(s); else out.push({ g, m: [s] });
 }
 return out.map((it, i) => {
  const c = it.m.map(s => hasLL(s) ? s : hotelLL(s)).filter(Boolean);
  return { ...it, n: i + 1, must: it.m.some(s => s.must), lat: c.length ? c.reduce((a, s) => a + s.lat, 0) / c.length : null, lng: c.length ? c.reduce((a, s) => a + s.lng, 0) / c.length : null };
 });
}
const H = k => (k && data.hotels[k]) || null;
// 「入住／退房／回飯店」這類點沒填座標時，跟著住宿設定的位置走
function hotelLL(s) {
 for (const k of ["bkk", "pty"]) { const h = H(k); if (h && hasLL(h) && s.q && h.q && s.q.trim() === h.q.trim()) return { lat: h.lat, lng: h.lng } }
 return null;
}
// 泰國以外的點（例如高雄機場）不畫在當天地圖上，免得地圖被拉到很遠
const inTH = p => p.lat > 5 && p.lat < 21 && p.lng > 97 && p.lng < 106;

/* ---------- 日期列 ---------- */
function renderDays() {
 $("days").innerHTML = `<button class="day all" role="tab" type="button" data-k="all" aria-selected="${cur === "all"}"><b>總覽</b><span>7 天</span></button>` +
  DAYS.map(d => `<button class="day${d.k === todayKey ? " today" : ""}" role="tab" type="button" data-k="${d.k}" aria-selected="${d.k === cur}" aria-label="${d.d} 週${d.w}"><b>${d.d.split("/")[1]}</b><span>週${d.w}</span></button>`).join("");
}

/* ---------- 總覽 ---------- */
function renderOverview() {
 $("ovList").innerHTML = DAYS.map(d => {
  const its = items(d.k);
  const short = s => String(s).replace(/[（(][^）)]*[）)]/g, "").trim();
  const names = its.map(it => `<span class="${it.must ? "m" : ""}">${esc(short(it.g || it.m[0].name))}${it.g && it.m.length > 1 ? ` ×${it.m.length}` : ""}</span>`).join('<span class="sep">→</span>');
  const stay = d.he ? `住 ${esc(HNAME[d.he])}` : "深夜返台";
  return `<li><button class="ovc" type="button" data-go="${d.k}"><span class="ovd"><b>${d.d.split("/")[1]}</b><span>週${d.w}</span></span><span><h3>${esc(d.t)}</h3><p class="ovs">${names || "還沒有行程點"}</p><p class="ovh">${its.length} 站・${stay}${hiCount(d.k) ? `<span class="ovw">${hiCount(d.k)} 件必看</span>` : ""}</p></span></button></li>`;
 }).join("");
 renderPool();
 const stays = [["bkk", "12/21–12/24"], ["pty", "12/24–12/26"]];
 $("stayBox").innerHTML = `<h3>住宿</h3>` + stays.map(([k, n]) => {
  const h = H(k) || {}; const link = h.maps_link || h.mapsLink || (h.q ? mapUrl(h.q) : "");
  return `<div class="stayi"><span><b>${esc(h.name || HNAME[k])}</b><small>${HNAME[k]}・${n}</small></span><span class="stayb">${k === "bkk" ? `<button class="btn ghost small" type="button" data-near="bkk">${ic("walk")}附近</button>` : ""}${link ? `<a class="btn ghost small" href="${esc(link)}" target="_blank" rel="noopener">${ic("pin")}地圖</a>` : ""}</span></div>`;
 }).join("") + `<button class="btn ghost small edonly" type="button" data-hotel>${ic("bed")}住宿設定</button>`;
}

/* ---------- 單日 ---------- */
function timeCell(s) {
 const tm = String(s.t || ""), m = /^\d{1,2}:\d{2}/.exec(tm);
 let inner, word = false;
 if (m) { const rest = tm.slice(m[0].length).trim(); inner = esc(m[0]) + (rest ? `<small>${esc(rest)}</small>` : "") }
 else { inner = esc(tm); word = true }
 if (editing) return `<button class="tm${word ? " word" : ""}" type="button" data-tm="${esc(s.id)}" aria-label="修改時間">${inner || "<small>設時間</small>"}</button>`;
 return `<div class="tm${word ? " word" : ""}">${inner}</div>`;
}
function actsFor(s) {
 const q = s.q || s.name || "", sv = svUrl(s), bk = H("bkk");
 const atBkk = hasLL(s) && hasLL(bk) && Math.abs(s.lat - bk.lat) < 0.0007 && Math.abs(s.lng - bk.lng) < 0.0007;
 return `${atBkk ? `<button class="btn ghost wide" type="button" data-near="bkk">${ic("walk")}住宿附近有什麼（走路可到）</button>` : ""}${q ? `<a class="btn" href="${esc(mapUrl(q))}" target="_blank" rel="noopener">${ic("pin")}地圖</a><a class="btn ghost" href="${esc(navUrl(q))}" target="_blank" rel="noopener">${ic("nav")}導航</a>` : ""}${sv ? `<a class="btn ghost" href="${esc(sv)}" target="_blank" rel="noopener">${ic("eye")}街景</a>` : ""}${editing ? `<button class="btn ghost" type="button" data-ed="${esc(s.id)}">${ic("edit")}編輯</button>` : ""}`;
}
function renderStops() {
 if (drag) { pending = true; return }
 const d = DAYS.find(x => x.k === cur); if (!d) return;
 $("dMeta").textContent = `12 月 ${d.d.split("/")[1]} 日・週${d.w}`;
 $("dTitle").textContent = d.t;
 $("dNote").textContent = d.n;
 renderWx(d); renderMemo(d);
 const its = items(cur);
 $("route").innerHTML = its.map(it => {
  const s = it.m[0], key = it.m.map(x => x.id).join(","), isOpen = open.has(key);
  const grp = it.g && it.m.length > 1;
  const title = grp ? esc(it.g) : esc(s.name);
  const sub = grp ? `${it.m.length} 個地點・都在附近` : String(s.p || "").split("\n")[0];
  const body = grp
   ? `<ul class="sub-l">${it.m.map(x => { const q = x.q || x.name; return `<li>${thumb(x)}<div><b>${x.must ? "" : '<span class="tag">可選</span>'}${esc(x.name)}</b>${x.p ? `<p>${esc(x.p)}</p>` : ""}<div class="sl-a"><a href="${esc(mapUrl(q))}" target="_blank" rel="noopener">地圖</a><a href="${esc(navUrl(q))}" target="_blank" rel="noopener">導航</a>${editing ? `<button type="button" data-ed="${esc(x.id)}">編輯</button>` : ""}</div></div></li>` }).join("")}</ul>`
   : `${S.imgUrl(s) ? `<div class="big"><img src="${esc(S.imgUrl(s))}" alt="${esc(s.name)} 店面" loading="lazy" data-big></div>` : ""}${s.p ? `<p>${esc(s.p)}</p>` : ""}<div class="acts">${actsFor(s)}</div>`;
  return `<li class="st${it.must ? "" : " opt"}${isOpen ? " open" : ""}" data-ids="${esc(key)}" data-n="${it.n}">${timeCell(s)}<span class="dot">${it.n}</span><div class="card">
   <div class="ch" role="button" tabindex="0" aria-expanded="${isOpen}" data-tog="${esc(key)}">${thumb(s)}<span class="ct"><h3>${it.must ? "" : '<span class="tag">可選</span>'}${title}</h3>${sub ? `<p class="cs">${esc(sub)}</p>` : ""}</span>${editing ? `<button class="grip" type="button" data-grip aria-label="按住拖動調整順序">${ic("grip", "i")}</button>` : ic("chev", "chev")}</div>
   <div class="cb"${isOpen ? "" : " hidden"}>${body}</div></div></li>`;
 }).join("");
 $("status").textContent = loaded && !its.length ? "這天還沒有行程點。" : "";
 drawMap(its, d);
}

/* ---------- 地圖（Leaflet） ---------- */
let map = null, layers = {}, mk = null, base = "plain", pinByN = {};
const dark = () => matchMedia("(prefers-color-scheme: dark)").matches;
function tiles() {
 const E = "https://server.arcgisonline.com/ArcGIS/rest/services/";
 return {
  plain: L.tileLayer(E + "World_Street_Map/MapServer/tile/{z}/{y}/{x}", { attribution: "&copy; Esri", maxZoom: 19 }),
  sat: L.layerGroup([
   L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { attribution: "Imagery &copy; Esri", maxZoom: 19 }),
   L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19 })
  ])
 };
}
function ensureMap() {
 if (map || !window.L) return;
 map = L.map("map", { zoomControl: false, attributionControl: true, tap: true, scrollWheelZoom: false }).setView([13.75, 100.53], 12);
 L.control.zoom({ position: "bottomright" }).addTo(map);
 layers = tiles(); layers[base].addTo(map);
 mk = L.layerGroup().addTo(map);
}
const pinIcon = (txt, cls) => L.divIcon({ className: "", html: `<div class="pin ${cls}">${txt}</div>`, iconSize: [28, 28], iconAnchor: [14, 14] });
function drawMap(its, d) {
 ensureMap(); if (!map) return;
 mk.clearLayers(); pinByN = {};
 const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#b9542a";
 const hotelC = getComputedStyle(document.documentElement).getPropertyValue("--hotel").trim() || "#3c4a8a";
 const hs = H(d.hs), he = H(d.he);
 const pts = its.filter(it => hasLL(it) && inTH(it));
 const abroad = its.filter(it => hasLL(it) && !inTH(it)).length;
 const bounds = [];
 const hp = [];
 if (hasLL(hs)) hp.push([hs, "s"]); if (hasLL(he) && he !== hs) hp.push([he, "e"]);
 // 某一站就在飯店（例如「入住」）時，不另外畫 H，免得把那一站的號碼蓋住
 const near = (a, b) => Math.abs(a.lat - b.lat) < 0.0007 && Math.abs(a.lng - b.lng) < 0.0007;
 for (const [h] of hp) { if (pts.some(p => near(p, h))) continue; L.marker([h.lat, h.lng], { icon: pinIcon("H", "h"), title: h.name }).bindTooltip(h.name).addTo(mk); bounds.push([h.lat, h.lng]) }
 // 路線：飯店 → 各站 → 飯店（直線示意）
 if (pts.length) {
  if (hasLL(hs)) L.polyline([[hs.lat, hs.lng], [pts[0].lat, pts[0].lng]], { color: hotelC, weight: 2, dashArray: "4 6", opacity: .8 }).addTo(mk);
  for (let i = 1; i < pts.length; i++) L.polyline([[pts[i - 1].lat, pts[i - 1].lng], [pts[i].lat, pts[i].lng]], { color: accent, weight: 3, opacity: .85, dashArray: pts[i].must ? null : "6 6" }).addTo(mk);
  const endH = hasLL(he) ? he : null;
  if (endH) L.polyline([[pts[pts.length - 1].lat, pts[pts.length - 1].lng], [endH.lat, endH.lng]], { color: hotelC, weight: 2, dashArray: "4 6", opacity: .8 }).addTo(mk);
 }
 for (const it of pts) {
  const m = L.marker([it.lat, it.lng], { icon: pinIcon(it.n, it.must ? "" : "opt"), title: it.g || it.m[0].name, riseOnHover: true }).addTo(mk);
  m.bindTooltip(esc(it.g || it.m[0].name), { direction: "top", offset: [0, -12] });
  m.on("click", () => focusStop(it.n, true));
  pinByN[it.n] = m; bounds.push([it.lat, it.lng]);
 }
 setTimeout(() => {
  map.invalidateSize();
  if (bounds.length > 1) map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
  else if (bounds.length === 1) map.setView(bounds[0], 15);
  else map.setView(d.k >= "d24" && d.k <= "d25" ? [12.92, 100.87] : [13.75, 100.53], 11);
 }, 0);
 const miss = its.length - pts.length - abroad;
 const hmiss = [d.hs, d.he].filter((k, i, a) => k && a.indexOf(k) === i && !hasLL(H(k))).length;
 $("mapCap").textContent = [miss ? `${miss} 站還沒有位置` : "", hmiss ? "飯店還沒設位置" : "", !miss && !hmiss ? "數字＝順序・H＝飯店" : ""].filter(Boolean).join("・");
 renderRouteLinks(its, d);
}
function renderRouteLinks(its, d) {
 const list = [], hs = H(d.hs), he = H(d.he);
 if (hs && placeStr(hs)) list.push(placeStr(hs));
 for (const it of its) { const v = placeStr(hasLL(it) ? it : it.m[0]); if (v) list.push(v) }
 if (he && placeStr(he)) list.push(placeStr(he));
 const urls = [];
 for (let i = 0; i < list.length - 1; i += 10) { const ch = list.slice(i, i + 11); if (ch.length < 2) break; const mid = ch.slice(1, -1); urls.push("https://www.google.com/maps/dir/?api=1&origin=" + encodeURIComponent(ch[0]) + "&destination=" + encodeURIComponent(ch[ch.length - 1]) + (mid.length ? "&waypoints=" + encodeURIComponent(mid.join("|")) : "")) }
 $("routeLinks").innerHTML = urls.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${ic("route")}Google 路線${urls.length > 1 ? " " + (i + 1) : ""}</a>`).join("") + (editing ? `<button type="button" data-hotel>${ic("bed")}住宿</button>` : "");
}
function setBase(b) {
 if (!map || b === base) return;
 map.removeLayer(layers[base]); base = b; layers[base].addTo(map);
 document.querySelectorAll("[data-layer]").forEach(x => x.setAttribute("aria-pressed", x.dataset.layer === b));
}
document.querySelector(".seg").addEventListener("click", e => { const b = e.target.closest("[data-layer]"); if (b) setBase(b.dataset.layer) });
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => { if (!map) return; map.removeLayer(layers[base]); layers = tiles(); layers[base].addTo(map) });
$("mapFull").addEventListener("click", () => {
 const c = document.querySelector(".mapcard"), on = c.classList.toggle("full");
 $("mapFull").setAttribute("aria-label", on ? "縮小地圖" : "放大地圖");
 document.body.style.overflow = on ? "hidden" : "";
 setTimeout(() => map && map.invalidateSize(), 50);
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && document.querySelector(".mapcard.full")) $("mapFull").click() });

function focusStop(n, fromMap) {
 const li = document.querySelector(`#route > li[data-n="${n}"]`); if (!li) return;
 if (fromMap && document.querySelector(".mapcard.full")) $("mapFull").click();
 const key = li.dataset.ids;
 if (fromMap && !open.has(key)) { open.add(key); renderStops() }
 const el = document.querySelector(`#route > li[data-n="${n}"]`);
 el.scrollIntoView({ block: "center", behavior: "smooth" });
 el.classList.add("hl"); setTimeout(() => el.classList.remove("hl"), 1400);
}
function highlightPin(n) {
 Object.values(pinByN).forEach(m => m.getElement()?.firstElementChild?.classList.remove("on"));
 const m = pinByN[n]; if (!m) return;
 m.getElement()?.firstElementChild?.classList.add("on");
 if (!map.getBounds().pad(-0.1).contains(m.getLatLng())) map.panTo(m.getLatLng());
}

/* ---------- 照片牆 ---------- */
function renderPhotos() {
 const list = data.photos.filter(p => p.day === cur);
 $("grid").innerHTML = list.map(p => {
  const who = p.by_name || data.members[p.by_uid] || "", mine = editing && p.by_uid && p.by_uid === S.me.uid;
  return `<figure><img loading="lazy" src="${esc(p.url_sm || p.url)}" data-full="${esc(p.url)}" alt="${esc(who ? who + " 的照片" : "旅行照片")}" data-big><figcaption><span>${esc(who)}</span>${mine ? `<button type="button" data-del="${esc(p.id)}">刪除</button>` : ""}</figcaption></figure>`;
 }).join("");
 $("phCount").textContent = list.length ? list.length + " 張" : "";
 $("phEmpty").hidden = list.length > 0;
}


/* ---------- 天氣列＋當天小抄 ---------- */
let notes = null, memoOpen = false;
const wxData = {};
fetch("data/daynotes.json?v=13").then(r => r.json()).then(j => { notes = j; render() }).catch(() => {});
const NIC = {
 rule: '<path d="M9 4h6v3H9z"/><path d="M15 5h3v16H6V5h3"/><path d="M9 13l2 2 4-4"/>',
 safe: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
 open: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 move: '<path d="M5 16V11l2-5h10l2 5v5z"/><path d="M5 11h14"/><circle cx="8" cy="16" r="1.6"/><circle cx="16" cy="16" r="1.6"/>',
 event: '<path d="M12 3l2.2 5.6L20 9l-4.5 3.8L17 19l-5-3.2L7 19l1.5-6.2L4 9l5.8-.4z"/>',
 weather: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 book: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4"/>',
 air: '<path d="M3 8h11a3 3 0 10-3-3"/><path d="M3 12h16a3 3 0 11-3 3"/><path d="M3 16h7"/>'
};
const nic = c => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${NIC[c] || NIC.rule}</svg>`;
const LV = { hi: "必看", mid: "記得", info: "知道一下" };
const dayNotes = k => (notes && notes.days && notes.days[k]) || null;
const hiCount = k => ((dayNotes(k) || {}).items || []).filter(x => x.lv === "hi").length;

function wxCode(c) {
 if (c == null) return ["weather", ""];
 if (c <= 1) return ["weather", "晴"]; if (c <= 3) return ["weather", c === 3 ? "陰" : "多雲"];
 if (c <= 48) return ["air", "霧"]; if (c >= 95) return ["weather", "雷雨"]; return ["weather", "雨"];
}
const pmLv = v => v == null ? "" : v <= 25 ? "good" : v <= 37.5 ? "ok" : v <= 75 ? "bad" : "worse";
const PMT = { good: "良好", ok: "普通", bad: "偏高", worse: "很差" };
async function loadWx(city) {
 if (wxData[city]) return wxData[city];
 const c = notes.climate[city], key = "wx-" + city;
 try { const j = JSON.parse(sessionStorage.getItem(key) || "null"); if (j && Date.now() - j.at < 3600e3) return (wxData[city] = j) } catch (e) {}
 const q = `latitude=${c.lat}&longitude=${c.lng}&timezone=Asia%2FBangkok`;
 const out = { at: Date.now(), daily: null, pm: {} };
 try { out.daily = (await (await fetch(`https://api.open-meteo.com/v1/forecast?${q}&forecast_days=16&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max`)).json()).daily || null } catch (e) {}
 try {
  const h = (await (await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&forecast_days=7&hourly=pm2_5`)).json()).hourly;
  const acc = {}; (h.time || []).forEach((t, i) => { const v = h.pm2_5[i]; if (v == null) return; const d = t.slice(0, 10); (acc[d] = acc[d] || []).push(v) });
  for (const d in acc) out.pm[d] = Math.round(acc[d].reduce((a, b) => a + b, 0) / acc[d].length);
 } catch (e) {}
 try { sessionStorage.setItem(key, JSON.stringify(out)) } catch (e) {}
 return (wxData[city] = out);
}
function renderWx(d) {
 const el = $("wx"), dn = dayNotes(d.k);
 if (!dn || !notes.climate) { el.innerHTML = ""; return }
 const c = notes.climate[dn.city], date = "2026-12-" + d.d.split("/")[1].padStart(2, "0");
 const draw = w => {
  if (cur !== d.k) return;
  const i = w && w.daily ? (w.daily.time || []).indexOf(date) : -1, live = i >= 0;
  const hi = live ? Math.round(w.daily.temperature_2m_max[i]) : c.hi, lo = live ? Math.round(w.daily.temperature_2m_min[i]) : c.lo;
  const pm = live && w.pm[date] != null ? w.pm[date] : (live ? null : c.pm);
  const [wi, wt] = live ? wxCode(w.daily.weather_code[i]) : ["weather", ""];
  const rain = live ? `降雨機率 ${w.daily.precipitation_probability_max[i] ?? "–"}%` : `下雨天數 ${c.rainDays}%`;
  const uv = live && w.daily.uv_index_max[i] != null ? `<span class="wxc">紫外線 ${Math.round(w.daily.uv_index_max[i])}</span>` : "";
  const pl = pmLv(pm);
  el.innerHTML = `<span class="wxt">${nic(wi)}<b>${hi}°</b><small>/ ${lo}°</small>${wt ? `<em>${wt}</em>` : ""}</span>` +
   `<span class="wxc">${rain}</span>${uv}` +
   (pm != null ? `<span class="wxc pm ${pl}">PM2.5 ${pm}・${PMT[pl]}</span>` : "") +
   `<span class="wxs">${esc(c.name)}・${live ? "即時預報" : "歷年平均"}</span>`;
 };
 draw(wxData[dn.city] || null);
 loadWx(dn.city).then(draw);
}
function renderMemo(d) {
 const fab = $("memoFab"), dn = d && dayNotes(d.k);
 if (!dn || !dn.items.length) { fab.hidden = true; return }
 const its = dn.items, n = its.filter(x => x.lv === "hi").length;
 fab.hidden = false;
 fab.innerHTML = `<span class="fab-n">${n || its.length}</span><span class="fab-t">${n ? "必看" : "小事"}</span>`;
 fab.setAttribute("aria-label", `當天注意事項：${n} 件必看，共 ${its.length} 件`);
 const li = x => `<li class="mi ${x.lv}"><span class="mic">${nic(x.cat)}</span><div><p class="mit"><span class="mil">${LV[x.lv]}</span>${esc(x.t)}</p><p class="mdt">${esc(x.d)}</p>${x.src && x.src.length ? `<p class="mis">來源：${x.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join("、")}</p>` : ""}</div></li>`;
 $("msD").textContent = `12/${d.d.split("/")[1]}（${d.w}）・${n} 件必看・共 ${its.length} 件`;
 $("msB").innerHTML = `<ul>${its.map(li).join("")}</ul><p class="memo-f">資料查於 ${esc(notes.updated.replace(/-/g, "/"))}。寫「沒查證」「說法不一」的，出發前再看一次。</p>`;
}
$("memoFab").addEventListener("click", () => { $("msB").scrollTop = 0; $("memoSheet").showModal() });
$("memoSheet").addEventListener("click", e => { if (e.target === e.currentTarget) e.currentTarget.close() });

/* ---------- 離線提示 ---------- */
function renderOffline() {
 const b = $("offBar");
 if (!data.offline) { b.hidden = true; return }
 const t = data.savedAt ? new Date(data.savedAt) : null;
 b.hidden = false;
 b.textContent = `沒有網路，顯示的是${t ? ` ${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")} ` : "上次"}存下的資料。改不了東西，連上網路會自動更新。`;
}

/* ---------- 工具：清單／匯率／給司機看 ---------- */
let tool = "check";
const PLACES = [
 { k: "bkk", tag: "曼谷住宿・12/21–12/24", name: "508 Lodge Bangkok Poolvilla Resort", th: "ซอยพัฒนาการ 14 แขวงสวนหลวง เขตสวนหลวง กรุงเทพมหานคร 10250", en: "1 Phatthanakan 14 Alley, Suan Luang, Bangkok 10250", q: "508 Lodge Bangkok Poolvilla Resort" },
 { k: "pty", tag: "芭達雅住宿・12/24–12/26", name: "Samsara Hotel Pattaya", th: "576, 15 หมู่ที่ 10 ถนนพัทยาสาย 3 ตำบลหนองปรือ อำเภอบางละมุง ชลบุรี 20150", en: "576, 15 Moo 10, Pattaya 3rd Rd, Nong Prue, Bang Lamung, Chon Buri 20150", q: "Samsara Hotel Pattaya" },
 { k: "dmk", tag: "回程・12/26 晚上", name: "ท่าอากาศยานดอนเมือง", sub: "อาคาร 1 ผู้โดยสารระหว่างประเทศ (ขาออก)", en: "Don Mueang International Airport — Terminal 1, International Departures", q: "Don Mueang International Airport Terminal 1" }
];
/* 泰文朗讀（用手機內建的語音） */
const SPK = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12"/></svg>';
const spk = th => `<button class="spk" type="button" data-say="${esc(th)}" aria-label="用泰文念出來">${SPK}</button>`;
function thVoice() { try { return speechSynthesis.getVoices().find(v => /^th/i.test(v.lang)) || null } catch (e) { return null } }
if ("speechSynthesis" in window) { try { speechSynthesis.getVoices(); speechSynthesis.addEventListener("voiceschanged", () => {}) } catch (e) {} }
function sayTh(text, btn) {
 if (!("speechSynthesis" in window)) { alert("這支手機的瀏覽器不能朗讀，直接把畫面給司機看就好。"); return }
 const v = thVoice();
 if (!v && speechSynthesis.getVoices().length) alert("這支手機沒有泰文語音，念出來可能不準。iPhone：設定 → 輔助使用 → 朗讀內容 → 聲音 → 泰文；Android：設定 → 文字轉語音 → 安裝泰文。");
 const u = new SpeechSynthesisUtterance(text);
 u.lang = "th-TH"; if (v) u.voice = v; u.rate = 0.85;
 if (btn) { btn.classList.add("on"); u.onend = u.onerror = () => btn.classList.remove("on") }
 speechSynthesis.cancel(); speechSynthesis.speak(u);
}
const PHRASES = [["請載我到這裡", "ช่วยไปส่งที่นี่หน่อย"], ["請跳表", "เปิดมิเตอร์ด้วย"], ["多少錢？", "เท่าไหร่"], ["停這裡就好", "จอดตรงนี้"]];

function openTools(t) { if (t) tool = t; renderTool(); const d = $("toolSheet"); if (!d.open) openDlg(d); $("toolBody").scrollTop = 0 }
function renderTool() {
 document.querySelectorAll("[data-tool]").forEach(b => b.setAttribute("aria-selected", b.dataset.tool === tool));
 const el = $("toolBody");
 if (tool === "check") el.innerHTML = checkHTML();
 else if (tool === "fx") { el.innerHTML = fxHTML(); fxLoad() }
 else el.innerHTML = driverHTML();
}

/* 清單：項目大家共用，打勾只存在自己手機 */
const myChecks = (() => { try { return new Set(JSON.parse(localStorage.getItem("bkkChecks") || "[]")) } catch (e) { return new Set() } })();
const saveChecks = () => { try { localStorage.setItem("bkkChecks", JSON.stringify([...myChecks])) } catch (e) {} };
function checkHTML() {
 const items = data.checklist || [];
 const canEdit = editing && S.me.member;
 const sec = (list, title) => {
  const its = items.filter(x => x.list === list).sort((a, b) => (a.o || 0) - (b.o || 0));
  return `<section class="cks"><h4>${title}<span>${its.filter(x => myChecks.has(x.id)).length}/${its.length}</span></h4><ul>${its.map(x => {
   const on = myChecks.has(x.id);
   return `<li class="ck${on ? " on" : ""}"><button class="ckb" type="button" data-ck="${esc(x.id)}" aria-pressed="${on}" aria-label="${esc(x.text)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button><span class="ckt">${esc(x.text)}</span>${canEdit ? `<button class="ckdel" type="button" data-ckdel="${esc(x.id)}" aria-label="刪除這項"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>` : ""}</li>`;
  }).join("")}</ul>${canEdit ? `<form class="ckadd" data-list="${list}"><input maxlength="80" placeholder="新增一項（大家都會看到）…" aria-label="新增到${title}"><button class="btn small" type="submit">加入</button></form>` : ""}</section>`;
 };
 return `<p class="ckme">打勾只記在你自己的手機，不用登入。</p>` + sec("todo", "出發前要做") + sec("pack", "行李");
}
$("toolBody").addEventListener("click", async e => {
 const ck = e.target.closest("[data-ck]");
 if (ck) {
  const id = ck.dataset.ck;
  myChecks.has(id) ? myChecks.delete(id) : myChecks.add(id); saveChecks();
  const y = $("toolBody").scrollTop; $("toolBody").innerHTML = checkHTML(); $("toolBody").scrollTop = y;
  return;
 }
 const sp = e.target.closest("[data-say]");
 if (sp) { sayTh(sp.dataset.say, sp); return }
 const del = e.target.closest("[data-ckdel]");
 if (del) { if (confirm("刪除這一項？大家的清單都會不見這項。")) try { await S.deleteItem(del.dataset.ckdel) } catch (err) { alert("刪除失敗，請再試一次。") } return }
 const fq = e.target.closest("[data-fxq]");
 if (fq) { $("fxThb").value = fq.dataset.fxq; fxCalc("thb"); return }
 const pl = e.target.closest("[data-place]");
 if (pl) showDriver(pl.dataset.place);
});
$("toolBody").addEventListener("submit", async e => {
 const f = e.target.closest(".ckadd"); if (!f) return;
 e.preventDefault();
 const inp = f.querySelector("input"), v = inp.value.trim(); if (!v) return;
 try { await S.addItem(f.dataset.list, v); inp.value = "" } catch (err) { alert("沒存到，請再試一次。") }
});

/* 匯率 */
let fxRate = null, fxAt = "";
function fxHTML() {
 return `<div class="fx">
  <label class="fxr"><span>泰銖 THB</span><input id="fxThb" inputmode="decimal" placeholder="0" autocomplete="off"></label>
  <div class="fxeq" aria-hidden="true">≈</div>
  <label class="fxr"><span>台幣 TWD</span><input id="fxTwd" inputmode="decimal" placeholder="0" autocomplete="off"></label>
  <div class="fxq">${[20, 100, 300, 500, 1000, 2000].map(n => `<button type="button" data-fxq="${n}">฿${n.toLocaleString()}</button>`).join("")}</div>
  <p class="fxmeta" id="fxMeta">讀取匯率中…</p>
 </div>`;
}
async function fxLoad() {
 try { const c = JSON.parse(localStorage.getItem("bkkFx") || "null"); if (c) { fxRate = c.r; fxAt = c.at } } catch (e) {}
 fxShow();
 const fresh = fxAt && Date.now() - new Date(fxAt).getTime() < 6 * 3600e3;
 if (fresh) return;
 try {
  const j = await (await fetch("https://open.er-api.com/v6/latest/THB")).json();
  if (j && j.rates && j.rates.TWD) { fxRate = j.rates.TWD; fxAt = new Date().toISOString(); try { localStorage.setItem("bkkFx", JSON.stringify({ r: fxRate, at: fxAt })) } catch (e) {} }
 } catch (e) {}
 fxShow();
}
function fxShow() {
 const m = $("fxMeta"); if (!m) return;
 if (!fxRate) { m.textContent = "需要網路才能拿到匯率，連上網路後再打開一次。"; return }
 const t = new Date(fxAt);
 m.innerHTML = `1 泰銖 ≈ <b>${fxRate.toFixed(3)}</b> 台幣・100 泰銖 ≈ ${Math.round(fxRate * 100)} 台幣<br><small>${t.getMonth() + 1}/${t.getDate()} 取得，來源 ExchangeRate-API，實際換匯會比這個差一點。</small>`;
 fxCalc("thb");
}
function fxCalc(from) {
 const a = $("fxThb"), b = $("fxTwd"); if (!a || !fxRate) return;
 const n = v => parseFloat(String(v).replace(/,/g, ""));
 if (from === "thb") { const v = n(a.value); b.value = isFinite(v) ? Math.round(v * fxRate).toLocaleString() : "" }
 else { const v = n(b.value); a.value = isFinite(v) ? Math.round(v / fxRate).toLocaleString() : "" }
}
$("toolBody").addEventListener("input", e => { if (e.target.id === "fxThb") fxCalc("thb"); else if (e.target.id === "fxTwd") fxCalc("twd") });

/* 給司機看 */
function driverHTML() {
 return `<p class="dvhint">點一下，手機橫著或直接拿給司機看。Grab 叫車時也可以複製地址貼上。</p><ul class="dvl">${PLACES.map(p => `<li><button type="button" class="dvc" data-place="${p.k}"><span class="dvtag">${esc(p.tag)}</span><b>${esc(p.name)}</b><span class="dvth" lang="th">${esc(p.th || p.sub)}</span></button></li>`).join("")}</ul>
 <h4 class="dvph">常用一句話<small>點喇叭，手機會用泰文念出來</small></h4><ul class="phr">${PHRASES.map(([zh, th]) => `<li><span>${zh}</span><b lang="th">${th}</b>${spk(th)}</li>`).join("")}</ul>`;
}
function showDriver(k) {
 const p = PLACES.find(x => x.k === k); if (!p) return;
 const h = H(k) || {}, link = h.maps_link || mapUrl(p.q);
 $("drvBody").innerHTML = `<p class="dv-say" lang="th">ช่วยไปส่งที่นี่หน่อย<small>請載我到這裡</small></p>
  <h2 class="dv-name"${p.th ? "" : ' lang="th"'}>${esc(p.name)}</h2>
  ${p.th ? `<p class="dv-th" lang="th">${esc(p.th)}</p>` : `<p class="dv-th" lang="th">${esc(p.sub)}</p>`}
  <p class="dv-en">${esc(p.en)}</p>
  <button class="btn dv-say-btn" type="button" data-say="${esc("ช่วยไปส่งที่ " + (p.th ? p.th : p.name + " " + p.sub))}">${SPK}念給司機聽</button>
  <div class="dv-acts"><a class="btn" href="${esc(link)}" target="_blank" rel="noopener">${ic("pin")}Google 地圖</a><button class="btn ghost" type="button" data-copy="${esc(p.en)}">複製地址</button></div>`;
 openDlg($("drvDlg"));
}
$("drvBody").addEventListener("click", async e => {
 const sp = e.target.closest("[data-say]"); if (sp) { sayTh(sp.dataset.say, sp); return }
 const c = e.target.closest("[data-copy]"); if (!c) return;
 try { await navigator.clipboard.writeText(c.dataset.copy); c.textContent = "已複製" } catch (err) { c.textContent = "請長按地址複製" }
});
$("toolBtn").addEventListener("click", () => openTools());
document.querySelectorAll("[data-tool]").forEach(b => b.addEventListener("click", () => { tool = b.dataset.tool; renderTool() }));
$("toolSheet").addEventListener("click", e => { if (e.target === e.currentTarget) e.currentTarget.close() });
$("drvDlg").addEventListener("click", e => { if (e.target === e.currentTarget) e.currentTarget.close() });


/* ---------- 住宿附近（走路可到） ---------- */
let near = null;
const NCAT = { conv: ["便利商店・超市", "rule"], food: ["吃的", "open"], cafe: ["咖啡・甜點", "event"], shop: ["逛逛・生活", "book"], other: ["藥局・ATM・按摩", "safe"] };
async function openNear() {
 openDlg($("nearSheet"));
 if (!near) { $("nsB").innerHTML = `<p class="memo-f">讀取中…</p>`; try { near = await (await fetch("data/nearby.json?v=1")).json() } catch (e) { $("nsB").innerHTML = `<p class="memo-f">讀不到資料，連上網路再試一次。</p>`; return } }
 const h = H("bkk") || {};
 $("nsD").textContent = `${h.name || "曼谷住宿"}・走路 15 分鐘內`;
 const row = x => `<li class="nr"><span class="nr-m">${x.min}<small>分</small></span><span class="nr-t"><b>${esc(x.n)}</b>${x.note ? `<small>${esc(x.note)}</small>` : ""}</span><a class="nr-a" href="${esc(navUrl(x.q || (x.lat + "," + x.lng)))}" target="_blank" rel="noopener" aria-label="走去 ${esc(x.n)}">${ic("nav")}</a></li>`;
 $("nsB").innerHTML = (near.tips ? `<p class="nr-tip">${esc(near.tips)}</p>` : "") + Object.entries(NCAT).map(([k, [t, icn]]) => {
  const xs = near.items.filter(x => x.c === k); if (!xs.length) return "";
  return `<section class="nrs"><h4>${nic(icn)}${t}<span>${xs.length}</span></h4><ul>${xs.map(row).join("")}</ul></section>`;
 }).join("") + `<p class="memo-f">${esc(near.src)}</p>`;
}
document.addEventListener("click", e => { if (e.target.closest("[data-near]")) openNear() });
$("nearSheet").addEventListener("click", e => { if (e.target === e.currentTarget) e.currentTarget.close() });


/* ---------- 口袋名單：夜店酒吧（不排進哪一天，到時再選） ---------- */
function renderPool() {
 const xs = data.stops.filter(s => s.day === "pool").sort((a, b) => (a.o ?? 0) - (b.o ?? 0));
 const el = $("poolBox");
 if (!xs.length) { el.innerHTML = ""; return }
 el.innerHTML = `<h3>口袋名單・夜店酒吧<small>還沒排進哪一天，到時看心情</small></h3>` + xs.map(s => {
  const q = s.q || s.name;
  return `<article class="poc">${thumb(s)}<div class="poc-b"><b>${esc(s.name)}</b>${s.t ? `<span class="poc-t">${esc(s.t)}</span>` : ""}${s.p ? `<p>${esc(s.p)}</p>` : ""}<div class="acts"><a class="btn" href="${esc(mapUrl(q))}" target="_blank" rel="noopener">${ic("pin")}地圖</a><a class="btn ghost" href="${esc(navUrl(hasLL(s) ? s.lat + "," + s.lng : q))}" target="_blank" rel="noopener">${ic("nav")}導航</a>${editing ? `<button class="btn ghost" type="button" data-ed="${esc(s.id)}">${ic("edit")}編輯</button>` : ""}</div></div></article>`;
 }).join("");
}
$("poolBox").addEventListener("click", e => { const ed = e.target.closest("[data-ed]"); if (ed) openEd(data.stops.find(s => s.id === ed.dataset.ed)) });

/* ---------- 整頁 ---------- */
function render() {
 renderDays();
 document.body.classList.toggle("editing", editing);
 $("editBtn").setAttribute("aria-pressed", editing);
 $("editLbl").textContent = editing ? "完成" : "編輯";
 $("demoBar").hidden = S.mode !== "demo";
 renderOffline();
 if ($("toolSheet").open && tool === "check") { const y = $("toolBody").scrollTop; $("toolBody").innerHTML = checkHTML(); $("toolBody").scrollTop = y }
 const all = cur === "all";
 $("overview").hidden = !all; $("dayView").hidden = all;
 document.body.classList.toggle("ov", all);
 if (all) { const d = Math.ceil((new Date(2026, 11, 21) - new Date()) / 864e5); $("pstCount").textContent = d > 0 ? `倒數 ${d} 天` : d > -7 ? `第 ${1 - d} 天` : "" }
 if (all) $("memoFab").hidden = true;
 if (all) renderOverview(); else { renderStops(); renderPhotos() }
}
function pick(k) {
 if (k === cur) return;
 cur = k; open.clear();
 try { localStorage.setItem("bkkDay", k); history.replaceState(null, "", "#" + k) } catch (e) {}
 render(); scrollTo({ top: 0 });
 document.querySelector(`.day[data-k="${k}"]`)?.scrollIntoView({ inline: "nearest", block: "nearest" });
}
$("days").addEventListener("click", e => { const b = e.target.closest(".day"); if (b) pick(b.dataset.k) });
window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (h !== cur && (h === "all" || DAYS.some(d => d.k === h))) pick(h) });
$("ovList").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) pick(b.dataset.go) });

// 手機左右滑動換天
const order = ["all", ...DAYS.map(d => d.k)];
let tx = null;
$("main").addEventListener("touchstart", e => { tx = e.touches.length === 1 && !e.target.closest(".map,[data-grip],input,textarea,.leaflet-container") ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null }, { passive: true });
$("main").addEventListener("touchend", e => {
 if (!tx || drag) return; const t = e.changedTouches[0], dx = t.clientX - tx.x, dy = t.clientY - tx.y; tx = null;
 if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) { const i = order.indexOf(cur), j = dx < 0 ? i + 1 : i - 1; if (j >= 0 && j < order.length) pick(order[j]) }
}, { passive: true });

/* ---------- 編輯模式 ---------- */
const openDlg = d => { try { d.showModal() } catch (e) { d.setAttribute("open", "") } };
document.querySelectorAll("dialog [data-close]").forEach(b => b.addEventListener("click", () => b.closest("dialog").close()));
$("editBtn").addEventListener("click", () => {
 if (editing) { editing = false; render(); return }
 if (!S.me.member) { openJoin(true); return }
 editing = true; render();
});
let joinEdit = false;
function openJoin(edit) { joinEdit = !!edit; $("jNick").value = S.me.nick || ""; $("jErr").textContent = ""; openDlg($("joinDlg")) }
$("joinForm").addEventListener("submit", async e => {
 e.preventDefault(); $("jErr").textContent = "";
 const code = $("jCode").value, nick = $("jNick").value.trim(); if (!nick) return;
 try {
  const ok = await S.join(code, nick);
  if (!ok) { $("jErr").textContent = "通關碼不對，再試一次。"; return }
  $("joinDlg").close(); if (joinEdit) editing = true; render();
 } catch (err) { console.error(err); $("jErr").textContent = "連線失敗，請稍後再試。" }
});
function fail(err) { console.error(err); $("status").textContent = "存檔失敗，請確認網路後再試。" }

// 點卡片展開／收合
const route = $("route");
function toggle(key) {
 const li = [...route.children].find(x => x.dataset.ids === key); if (!li) return;
 const on = !open.has(key); on ? open.add(key) : open.delete(key);
 li.classList.toggle("open", on);
 li.querySelector(".cb").hidden = !on;
 li.querySelector(".ch").setAttribute("aria-expanded", on);
 if (on) highlightPin(+li.dataset.n);
}
route.addEventListener("click", e => {
 if (e.target.closest("[data-grip]")) return;
 const ed = e.target.closest("[data-ed]"); if (ed) { openEd(data.stops.find(s => s.id === ed.dataset.ed)); return }
 const big = e.target.closest("img[data-big]"); if (big) { showLb(big.src); return }
 const tm = e.target.closest("[data-tm]"); if (tm) { editTime(tm); return }
 const tg = e.target.closest("[data-tog]"); if (tg && !e.target.closest("a,button:not(.ch)")) toggle(tg.dataset.tog);
});
route.addEventListener("keydown", e => { const tg = e.target.closest("[data-tog]"); if (tg && e.target === tg && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggle(tg.dataset.tog) } });

function editTime(tm) {
 if (tm.querySelector("input")) return;
 const st = data.stops.find(s => s.id === tm.dataset.tm); if (!st) return;
 const inp = document.createElement("input"); inp.className = "tin"; inp.value = st.t || ""; inp.maxLength = 20; inp.setAttribute("aria-label", "時間");
 tm.replaceChildren(inp); inp.focus(); inp.select();
 let done = false;
 const save = async keep => { if (done) return; done = true; const v = inp.value.trim(); if (keep && v !== (st.t || "")) { try { await S.updateStop(st.id, { t: v }) } catch (err) { fail(err) } } renderStops() };
 inp.addEventListener("keydown", k => { if (k.key === "Enter") { k.preventDefault(); save(true) } if (k.key === "Escape") save(false) });
 inp.addEventListener("blur", () => save(true));
 inp.addEventListener("click", k => k.stopPropagation());
}

// 拖動排序（按住 ⋮⋮）；拖到上方日期＝移到那天最後
route.addEventListener("pointerdown", e => {
 const g = e.target.closest("[data-grip]"); if (!g || !editing) return;
 e.preventDefault();
 const li = g.closest("li");
 drag = { ids: li.dataset.ids.split(","), li, day: null };
 li.classList.add("drag"); document.body.classList.add("dragging");
 try { g.setPointerCapture(e.pointerId) } catch (x) {}
});
route.addEventListener("pointermove", e => {
 if (!drag) return; e.preventDefault();
 if (e.clientY < 90) scrollBy(0, -14); else if (e.clientY > innerHeight - 70) scrollBy(0, 14);
 const el = document.elementFromPoint(e.clientX, e.clientY);
 document.querySelectorAll(".day.drop").forEach(d => d.classList.remove("drop"));
 const dt = el && el.closest(".day");
 if (dt && dt.dataset.k !== cur && dt.dataset.k !== "all") { dt.classList.add("drop"); drag.day = dt.dataset.k; return }
 drag.day = null;
 const over = el && el.closest("#route > li");
 if (over && over !== drag.li) { const r = over.getBoundingClientRect(); route.insertBefore(drag.li, e.clientY < r.top + r.height / 2 ? over : over.nextSibling) }
});
async function endDrag() {
 if (!drag) return;
 const d = drag; drag = null;
 d.li.classList.remove("drag"); document.body.classList.remove("dragging");
 document.querySelectorAll(".day.drop").forEach(x => x.classList.remove("drop"));
 try {
  if (d.day) {
   let mx = Math.max(0, ...data.stops.filter(s => s.day === d.day).map(s => s.o ?? 0));
   for (const id of d.ids) { mx += 10; await S.updateStop(id, { day: d.day, o: mx }) }
   $("status").textContent = "已移到 " + DAYS.find(x => x.k === d.day).d + " 的最後面。";
  } else {
   const ids = [...route.children].flatMap(li => li.dataset.ids.split(","));
   for (const [i, id] of ids.entries()) { const st = data.stops.find(s => s.id === id), o = (i + 1) * 10; if (st && st.o !== o) await S.updateStop(id, { o }) }
  }
 } catch (err) { fail(err) }
 pending = false; renderStops();
}
route.addEventListener("pointerup", endDrag);
route.addEventListener("pointercancel", endDrag);

/* ---------- 編輯行程點 ---------- */
let editingStop = null, pickMap = null, pickMk = null, newImg = null, clearImg = false;
function setPick(ll, pan) {
 if (!pickMap) return;
 if (!ll) { if (pickMk) { pickMap.removeLayer(pickMk); pickMk = null } return }
 if (!pickMk) pickMk = L.marker(ll, { icon: pinIcon("•", "") }).addTo(pickMap); else pickMk.setLatLng(ll);
 if (pan) pickMap.setView(ll, Math.max(pickMap.getZoom(), 15));
}
function openEd(s) {
 editingStop = s || null; newImg = null; clearImg = false;
 $("edT").textContent = s ? "編輯行程點" : "新增行程點";
 $("fT").value = s?.t || ""; $("fN").value = s?.name || ""; $("fQ").value = s?.q || ""; $("fP").value = s?.p || ""; $("fG").value = s?.g || "";
 $("fC").value = hasLL(s) ? s.lat + ", " + s.lng : ""; $("fM").checked = s ? !!s.must : true;
 $("fDel").hidden = !s; $("fDel").dataset.sure = ""; $("fDel").textContent = "刪除";
 const u = s && S.imgUrl(s, true); $("fImgPrev").hidden = !u; if (u) $("fImgPrev").src = u;
 openDlg($("ed"));
 if (!window.L) return;
 if (!pickMap) {
  pickMap = L.map("pickMap", { zoomControl: true, attributionControl: false });
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19 }).addTo(pickMap);
  pickMap.on("click", e => { const { lat, lng } = e.latlng; $("fC").value = lat.toFixed(6) + ", " + lng.toFixed(6); setPick([lat, lng]) });
 }
 setTimeout(() => {
  pickMap.invalidateSize();
  const ll = hasLL(s) ? [s.lat, s.lng] : null;
  const ref = items(cur).filter(hasLL);
  pickMap.setView(ll || (ref.length ? [ref[0].lat, ref[0].lng] : [13.75, 100.53]), ll ? 16 : 13);
  setPick(ll);
 }, 30);
}
$("fC").addEventListener("change", () => { const c = parseC($("fC").value); setPick(c, true) });
$("fCclr").addEventListener("click", () => { $("fC").value = ""; setPick(null) });
$("fImg").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; newImg = f; clearImg = false; $("fImgPrev").src = URL.createObjectURL(f); $("fImgPrev").hidden = false });
$("fImgClr").addEventListener("click", () => { newImg = null; clearImg = true; $("fImgPrev").hidden = true });
$("addStop").addEventListener("click", () => openEd(null));
$("fDel").addEventListener("click", async () => {
 if (!editingStop) return;
 if ($("fDel").dataset.sure !== "1") { $("fDel").dataset.sure = "1"; $("fDel").textContent = "再按一次確認刪除"; return }
 try { await S.deleteStop(editingStop.id); $("ed").close() } catch (err) { fail(err) }
});
$("edForm").addEventListener("submit", async e => {
 e.preventDefault();
 const body = { day: editingStop ? editingStop.day : cur, t: $("fT").value.trim(), name: $("fN").value.trim(), q: $("fQ").value.trim(), p: $("fP").value.trim(), g: $("fG").value.trim(), must: $("fM").checked, lat: null, lng: null };
 if (!body.name) return;
 const c = parseC($("fC").value); if (c) { body.lat = c[0]; body.lng = c[1] }
 const btn = e.submitter || $("edForm").querySelector("[type=submit]"); btn.disabled = true;
 try {
  if (newImg) { $("status").textContent = "照片上傳中…"; const up = await S.uploadImage(newImg); body.img = up.url; body.img_sm = up.sm }
  else if (clearImg) { body.img = null; body.img_sm = null }
  if (editingStop) await S.updateStop(editingStop.id, body);
  else { body.o = Math.max(0, ...data.stops.filter(s => s.day === cur).map(s => s.o ?? 0)) + 10; await S.addStop(body) }
  $("status").textContent = ""; $("ed").close();
 } catch (err) { fail(err) } finally { btn.disabled = false }
});

/* ---------- 住宿 ---------- */
document.addEventListener("click", e => {
 if (!e.target.closest("[data-hotel]")) return;
 const b = H("bkk") || {}, p = H("pty") || {}, fc = h => hasLL(h) ? h.lat + ", " + h.lng : "";
 $("hbN").value = b.name || ""; $("hbQ").value = b.q || ""; $("hbC").value = fc(b);
 $("hpN").value = p.name || ""; $("hpQ").value = p.q || ""; $("hpC").value = fc(p);
 openDlg($("hd"));
});
$("hdForm").addEventListener("submit", async e => {
 e.preventDefault();
 const mk2 = (n, q, c) => { const v = parseC($(c).value); return { name: $(n).value.trim(), q: $(q).value.trim(), lat: v ? v[0] : null, lng: v ? v[1] : null } };
 try { await S.saveHotel("bkk", mk2("hbN", "hbQ", "hbC")); await S.saveHotel("pty", mk2("hpN", "hpQ", "hpC")); $("hd").close() } catch (err) { fail(err) }
});

/* ---------- 照片上傳／刪除 ---------- */
$("upInput").addEventListener("change", async e => {
 const files = [...e.target.files]; e.target.value = ""; if (!files.length) return;
 let ok = 0;
 for (const [i, f] of files.entries()) {
  $("upStatus").textContent = `上傳中 ${i + 1} / ${files.length}…`;
  try { const up = await S.uploadImage(f); await S.addPhoto(cur, up); ok++ } catch (err) { console.error(err); $("upStatus").textContent = "有照片上傳失敗，請稍後再試。" }
 }
 if (ok) $("upStatus").textContent = `已上傳 ${ok} 張。`;
});
$("grid").addEventListener("click", async e => {
 const del = e.target.closest("[data-del]");
 if (del) {
  if (del.dataset.sure !== "1") { del.dataset.sure = "1"; del.textContent = "確定？"; return }
  const p = data.photos.find(x => x.id === del.dataset.del); if (p) { try { await S.deletePhoto(p) } catch (err) { fail(err) } }
  return;
 }
 const im = e.target.closest("img[data-big]"); if (im) showLb(im.dataset.full || im.src);
});

/* ---------- 燈箱 ---------- */
function showLb(src) { $("lbImg").src = src; $("lb").hidden = false }
$("lb").addEventListener("click", () => { $("lb").hidden = true; $("lbImg").removeAttribute("src") });
document.addEventListener("keydown", e => { if (e.key === "Escape") $("lb").hidden = true });

/* ---------- 啟動 ---------- */
render();
S.start(st => {
 data = st; loaded = true;
 if (editing && !S.me.member) editing = false;
 render();
}).catch(err => { console.error(err); $("status").textContent = "暫時連不上資料，請稍後重新打開。" });

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
