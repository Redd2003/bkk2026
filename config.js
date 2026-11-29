// 雲端資料庫設定。兩個值都留空＝預覽模式（讀 data/*.json，改動不會存）。
// 填入 Supabase 專案的 Project URL 和 anon public key 後就會變成即時共用。
// anon key 本來就是公開的，可以放在網頁裡；權限由資料庫規則（sql/setup.sql）控管。
window.TRIP_CONFIG = {
  supabaseUrl: "https://lwceivgzfyrcovagzcnb.supabase.co",
  supabaseAnonKey: "sb_publishable_b8wo4lUobqoPna6cby7atA_8ZWKb1I6"
};
