// 資料層：同一組介面，兩種實作
//  - demo：讀 data/*.json，改動只存在記憶體（還沒接雲端時用來看畫面）
//  - live：Supabase（資料庫＋即時同步＋照片空間＋匿名登入＋通關碼）
(function () {
  const cfg = window.TRIP_CONFIG || {};
  const live = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  const LS_NICK = "bkkNick";
  const lsGet = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch (e) {} };

  const state = { stops: [], hotels: {}, photos: [], members: {} };
  let onChange = () => {};
  const emit = () => onChange(state);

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
      const { data: { session } } = await sb.auth.getSession();
      if (session) { this.me.uid = session.user.id; await this.checkMember() }
      await Promise.all(["stops", "hotels", "photos", "members"].map(t => this.load(t)));
      emit();
      const timers = {};
      sb.channel("trip")
        .on("postgres_changes", { event: "*", schema: "public" }, p => {
          clearTimeout(timers[p.table]);
          timers[p.table] = setTimeout(async () => { await this.load(p.table); emit() }, 150);
        })
        .subscribe();
      // 手機從背景回來時補抓一次，避免漏掉
      document.addEventListener("visibilitychange", async () => {
        if (document.visibilityState === "visible") { await Promise.all(["stops", "hotels", "photos", "members"].map(t => this.load(t))); emit() }
      });
    },
    async load(t) {
      if (t === "stops") state.stops = chk(await sb.from("stops").select("*"));
      else if (t === "hotels") state.hotels = Object.fromEntries(chk(await sb.from("hotels").select("*")).map(x => [x.id, x]));
      else if (t === "photos") state.photos = chk(await sb.from("photos").select("*").order("at", { ascending: false }));
      else if (t === "members") state.members = Object.fromEntries(chk(await sb.from("members").select("uid,nick")).map(x => [x.uid, x.nick]));
    },
    async checkMember() {
      const { data } = await sb.from("members").select("nick").eq("uid", this.me.uid).maybeSingle();
      this.me.member = !!data; if (data) { this.me.nick = data.nick; lsSet(LS_NICK, data.nick) }
    },
    async join(code, nick) {
      let { data: { session } } = await sb.auth.getSession();
      if (!session) { const r = await sb.auth.signInAnonymously(); if (r.error) throw r.error; session = r.data.session }
      this.me.uid = session.user.id;
      const ok = chk(await sb.rpc("join_trip", { p_code: code.trim(), p_nick: nick.trim() }));
      if (ok) { this.me.member = true; this.me.nick = nick.trim(); lsSet(LS_NICK, this.me.nick); await this.load("members") }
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
    imgUrl
  };

  window.Store = live ? liveStore : demo;
})();
