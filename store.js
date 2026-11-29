// 資料層：同一組介面，兩種實作
//  - demo：讀 data/*.json，改動只存在記憶體（還沒接雲端時用來看畫面）
//  - live：Supabase（資料庫＋即時同步＋照片空間＋匿名登入＋通關碼）
(function () {
  const cfg = window.TRIP_CONFIG || {};
  const live = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  const LS_NICK = "bkkNick", LS_CACHE = "bkkCache", LS_MEMBER = "bkkMember";
  const TABLES = ["stops", "hotels", "photos", "members", "checklist", "checks"];
  const lsGet = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch (e) {} };

  const state = { stops: [], hotels: {}, photos: [], members: {}, checklist: [], checks: [], offline: false, savedAt: 0 };
  let onChange = () => {};
  const emit = () => onChange(state);
  const save = () => { const { offline, ...rest } = state; lsSet(LS_CACHE, JSON.stringify(rest)) };

  // 照片：前端先縮圖，一張大圖（最長邊 2048）＋一張小圖（480）
  async function resize(file, max, q) {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      return await new Promise(r => c.toBlob(b => r(b || file), "image/jpeg", q));
    } catch (e) { return file }
  }

  // 舊平台搬過來的店面照（32 碼 ID）直接放在網站的 img/ 資料夾
  const legacy = v => /^[0-9a-f]{32}$/.test(String(v || ""));
  function imgUrl(s, small) {
    if (!s || !s.img) return "";
    if (legacy(s.img)) return (small ? "img/stores-sm/" : "img/stores/") + s.img + ".jpg";
    return small && s.img_sm ? s.img_sm : s.img;
  }

  /* ---------------- demo ---------------- */
  const demo = {
    mode: "demo",
    me: { nick: lsGet(LS_NICK) || "", member: !!lsGet(LS_NICK), uid: "demo" },
    async start(cb) {
      onChange = cb;
      const [s, h] = await Promise.all([
        fetch("data/stops.json").then(r => r.json()),
        fetch("data/hotels.json").then(r => r.json())
      ]);
      state.stops = s; state.hotels = Object.fromEntries(h.map(x => [x.id, x]));
      emit();
    },
    async join(code, nick) { if (!code.trim()) return false; lsSet(LS_NICK, nick); this.me.nick = nick; this.me.member = true; return true },
    leave() { lsSet(LS_NICK, null); this.me.member = false },
    async updateStop(id, patch) { const s = state.stops.find(x => x.id === id); if (s) Object.assign(s, patch); emit() },
    async addStop(body) { state.stops.push({ id: "n" + Date.now(), ...body }); emit() },
    async deleteStop(id) { state.stops = state.stops.filter(x => x.id !== id); emit() },
    async saveHotel(id, body) { state.hotels[id] = { ...(state.hotels[id] || {}), ...body, id }; emit() },
    async uploadImage(file) {
      const [b, s] = await Promise.all([resize(file, 2048, .85), resize(file, 480, .8)]);
      return { url: URL.createObjectURL(b), sm: URL.createObjectURL(s), path: "" };
    },
    async addPhoto(day, up) { state.photos.unshift({ id: "p" + Date.now(), day, url: up.url, url_sm: up.sm, by_uid: "demo", by_name: this.me.nick, at: new Date().toISOString() }); emit() },
    async deletePhoto(p) { state.photos = state.photos.filter(x => x.id !== p.id); emit() },
    async toggleCheck(id, on) { state.checks = state.checks.filter(c => !(c.item_id === id && c.uid === "demo")); if (on) state.checks.push({ item_id: id, uid: "demo" }); emit() },
    async addItem(list, text) { state.checklist.push({ id: "c" + Date.now(), list, text, o: 999 }); emit() },
    async deleteItem(id) { state.checklist = state.checklist.filter(x => x.id !== id); emit() },
    imgUrl
  };

  /* ---------------- live (Supabase) ---------------- */
  let sb = null;
  const STOP_COLS = ["day", "o", "t", "name", "q", "p", "must", "g", "lat", "lng", "img", "img_sm"];
  const pick = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => keys.includes(k)));
  const chk = ({ error, data }) => { if (error) throw error; return data };

  const liveStore = {
    mode: "live",
    me: { nick: lsGet(LS_NICK) || "", member: false, uid: null },
    async start(cb) {
      onChange = cb;
      sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true } });
      // 先拿上次存在手機裡的資料，馬上畫出來（沒網路也能看）
      try { const c = JSON.parse(lsGet(LS_CACHE) || "null"); if (c && c.stops) { Object.assign(state, c, { offline: !navigator.onLine }); emit() } } catch (e) {}
      try { const { data: { session } } = await sb.auth.getSession(); if (session) { this.me.uid = session.user.id; this.me.member = lsGet(LS_MEMBER) === session.user.id } } catch (e) {}
      await this.refresh();
      if (this.me.uid) this.checkMember().then(emit).catch(() => {});
      const timers = {};
      sb.channel("trip")
        .on("postgres_changes", { event: "*", schema: "public" }, p => {
          clearTimeout(timers[p.table]);
          timers[p.table] = setTimeout(async () => { try { await this.load(p.table); save() } catch (e) {} emit() }, 150);
        })
        .subscribe();
      // 手機從背景回來、或網路恢復時補抓一次
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") this.refresh() });
      window.addEventListener("online", () => this.refresh());
      window.addEventListener("offline", () => { state.offline = true; emit() });
    },
    async refresh() {
      try {
        await Promise.all(TABLES.map(t => this.load(t)));
        state.offline = false; state.savedAt = Date.now(); save();
      } catch (e) { state.offline = true }
      emit();
    },
    async load(t) {
      if (t === "stops") state.stops = chk(await sb.from("stops").select("*"));
      else if (t === "hotels") state.hotels = Object.fromEntries(chk(await sb.from("hotels").select("*")).map(x => [x.id, x]));
      else if (t === "photos") state.photos = chk(await sb.from("photos").select("*").order("at", { ascending: false }));
      else if (t === "members") state.members = Object.fromEntries(chk(await sb.from("members").select("uid,nick")).map(x => [x.uid, x.nick]));
      else if (t === "checklist") state.checklist = chk(await sb.from("checklist").select("*").order("o"));
      else if (t === "checks") state.checks = chk(await sb.from("checks").select("item_id,uid"));
    },
    async checkMember() {
      const { data } = await sb.from("members").select("nick").eq("uid", this.me.uid).maybeSingle();
      this.me.member = !!data; lsSet(LS_MEMBER, data ? this.me.uid : null); if (data) { this.me.nick = data.nick; lsSet(LS_NICK, data.nick) }
    },
    async join(code, nick) {
      let { data: { session } } = await sb.auth.getSession();
      if (!session) { const r = await sb.auth.signInAnonymously(); if (r.error) throw r.error; session = r.data.session }
      this.me.uid = session.user.id;
      const ok = chk(await sb.rpc("join_trip", { p_code: code.trim(), p_nick: nick.trim() }));
      if (ok) { this.me.member = true; this.me.nick = nick.trim(); lsSet(LS_NICK, this.me.nick); lsSet(LS_MEMBER, this.me.uid); await this.load("members") }
      return !!ok;
    },
    leave() { this.me.member = false },
    async updateStop(id, patch) { chk(await sb.from("stops").update(pick(patch, STOP_COLS)).eq("id", id)) },
    async addStop(body) { chk(await sb.from("stops").insert(pick(body, STOP_COLS))) },
    async deleteStop(id) { chk(await sb.from("stops").delete().eq("id", id)) },
    async saveHotel(id, body) { chk(await sb.from("hotels").upsert({ id, ...pick(body, ["name", "q", "lat", "lng", "maps_link", "nights"]) })) },
    async uploadImage(file) {
      const [b, s] = await Promise.all([resize(file, 2048, .85), resize(file, 480, .8)]);
      const base = `${this.me.uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const bucket = sb.storage.from("trip");
      chk(await bucket.upload(base + ".jpg", b, { contentType: "image/jpeg", cacheControl: "31536000" }));
      chk(await bucket.upload(base + "-sm.jpg", s, { contentType: "image/jpeg", cacheControl: "31536000" }));
      return { url: bucket.getPublicUrl(base + ".jpg").data.publicUrl, sm: bucket.getPublicUrl(base + "-sm.jpg").data.publicUrl, path: base };
    },
    async addPhoto(day, up) { chk(await sb.from("photos").insert({ day, url: up.url, url_sm: up.sm, path: up.path, by_uid: this.me.uid, by_name: this.me.nick })) },
    async deletePhoto(p) {
      chk(await sb.from("photos").delete().eq("id", p.id));
      if (p.path) await sb.storage.from("trip").remove([p.path + ".jpg", p.path + "-sm.jpg"]);
    },
    async toggleCheck(id, on) {
      // 先在畫面上打勾，再寫進雲端
      state.checks = state.checks.filter(c => !(c.item_id === id && c.uid === this.me.uid));
      if (on) state.checks.push({ item_id: id, uid: this.me.uid });
      emit();
      if (on) chk(await sb.from("checks").upsert({ item_id: id, uid: this.me.uid }));
      else chk(await sb.from("checks").delete().eq("item_id", id).eq("uid", this.me.uid));
    },
    async addItem(list, text) {
      const o = Math.max(0, ...state.checklist.filter(x => x.list === list).map(x => x.o || 0)) + 10;
      chk(await sb.from("checklist").insert({ list, text: text.trim().slice(0, 80), o }));
    },
    async deleteItem(id) { chk(await sb.from("checklist").delete().eq("id", id)) },
    imgUrl
  };

  window.Store = live ? liveStore : demo;
})();
