// Ảnh phác "nới nhà" (người dùng 01/01/2027: "nhà hơi ít diện tích, không trang trí được gì nhiều") — vẽ trên cảnh Trong nhà thật của
// add-on trong Anki, chỉ đổi dữ liệu tạm trong trang (không lưu). A: tầng 2 · B: phòng sâu hơn · C: đồ nhỏ đặt trên bàn / kệ.
// Chạy: KB_SCRIPTS=mock_noi_nha.js run_ui.sh ADDON OUT && python3 mock_noi_nha_ghep.py OUT ../../docs/ke_hoach_noi_nha
const fs = require('fs'), path = require('path'); const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_noi_nha'; fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
async function py(code) { const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code }); const j = await r.json(); if (j.err) throw new Error(j.err); return j.r; }
const KB = 'import sys\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\ncore = kb.core\nfrom aqt import mw\n';
const T1 = { kitchen: [['shokkidana', 0, 0], ['remvai', 4, 0], ['reizouko', 0, 1], ['nagashi', 1, 1], ['lonuong', 4, 1], ['tubanh', 7, 1], ['shokutaku', 3, 3], ['yasaikago', 8, 3], ['mayphe', 1, 3]],
  room: [['kecay', 0, 0], ['clock', 3, 0], ['bando', 7, 0], ['tusach', 0, 1], ['losuoi', 4, 1], ['maytinh', 7, 1], ['rug', 4, 2], ['kotatsu', 4, 3], ['plant', 9, 3], ['mayhat', 1, 3]],
  bedroom: [['hoshizora', 0, 0], ['chuongsao', 7, 0], ['beddo', 0, 1], ['nightlamp', 2, 1], ['tansu', 4, 1], ['kyodai', 6, 1], ['kinhthien', 8, 1], ['thubong', 3, 3], ['dakimakura', 7, 3]] };
const T2 = { kitchen: [['painting', 1, 0], ['kitsunemen', 6, 0], ['koto', 0, 2], ['shamisen', 3, 1], ['byobu', 5, 1], ['tetsubin', 8, 2], ['ikebana', 3, 3], ['binhgom', 7, 3]],
  room: [['kakejiku', 1, 0], ['noiam', 3, 0], ['ukiyoe', 7, 0], ['desk', 1, 1], ['shelf', 3, 1], ['aquarium', 7, 1], ['tukinh', 9, 1], ['gheluoi', 3, 3], ['andon', 6, 3]],
  bedroom: [['furin', 1, 0], ['nonla', 5, 0], ['caymeo', 1, 1], ['cat', 3, 2], ['thubong', 5, 1], ['futon', 6, 3], ['daruma', 8, 1], ['gheluoi', 0, 3]] };
const DEEP = { kitchen: T1.kitchen.concat([['irori', 1, 5], ['binhgom', 4, 6], ['plant', 8, 5], ['suihanki', 6, 5]]),
  room: T1.room.filter((e) => !['rug', 'kotatsu', 'mayhat', 'plant'].includes(e[0])).concat([['rug', 4, 3], ['kotatsu', 4, 4], ['mayhat', 1, 3], ['plant', 9, 3], ['caymeo', 0, 6], ['gheluoi', 8, 5], ['aquarium', 2, 6], ['andon', 7, 6]]),
  bedroom: T1.bedroom.concat([['byobu', 0, 5], ['koto', 4, 5], ['cat', 2, 6], ['ikebana', 8, 5]]) };
(async () => {
  await py(KB + `kb.save_config(show_tooltips=False, sound=False, music=False, season_event=False)
d = st.load(); d["coins"] = 300000; st.save(d)
for _ in range(7):
    try: st.build()
    except Exception: break
st.open_rooms()
kb.open_garden(); result = 1`); await sleep(3000);
  let page = null;
  for (let k = 0; k < 40 && !page; k++) { for (const i of (await pages(CDP)).filter((x) => !['top toolbar', 'bottom toolbar', 'main webview'].includes(x.title))) { const p = await Page.open(i.webSocketDebuggerUrl); if (await p.eval('typeof GardenHome !== "undefined"').catch(() => false)) { page = p; break; } p.close(); } await sleep(300); }
  const js = (e) => page.eval('(() => { ' + e + ' })()');
  const shot = async (n) => { const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(r.data, 'base64')); console.log(n); };
  const canvas = async (n) => { const u = await js('return document.getElementById("kb-yard").toDataURL("image/png");'); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(u.split(',')[1], 'base64')); console.log(n, await js('const c = document.getElementById("kb-yard"); return c.width + "x" + c.height;')); };
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false });
  const put = (o, deco) => js(`const d = Garden._data(), o = ${JSON.stringify(o)}; Object.keys(o).forEach((k) => { d.wallet.home[k] = o[k].filter((e) => d.catalog.items.some((i) => i.id === e[0])).map((e) => ({ id: e[0], x: e[1], y: e[2] })); });
    d.wallet.home.rooms = ["kitchen", "bedroom"]; const m = d.more || d.wallet.more || {}; if (m.decor) { m.decor.use = ${JSON.stringify(deco || {})}; } return Object.keys(m).join() + (m.decor ? "+decor" : "");`);
  await js('GardenSky.set("mode", "fixed"); GardenSky.set("fixedHour", 10); GardenSky.set("weather", "sunny"); ["kb-toast", "kb-say"].forEach((i) => { const t = document.getElementById(i); if (t) t.hidden = true; }); GardenPrefs.set("kb-main-scene", "house"); return 1;'); await sleep(500);
  const D2 = { kitchen: { wall: 'w_shoji', floor: 'f_tatami' }, room: { wall: 'w_go', floor: 'f_occho' }, bedroom: { wall: 'w_may', floor: 'f_tham' } };
  console.log(await put(T1)); await sleep(900); await shot('nay'); await canvas('t1_vua');
  await put(T2, D2); await sleep(900); await canvas('t2_vua');
  await js('GardenUI.globSet ? GardenUI.globSet("scene", "large") : 0; return Object.keys(GardenUI).join();').then(console.log);
  await js('window._g = GardenUI.glob; GardenUI.glob = (k) => (k === "scene" ? "large" : window._g(k)); return 1;'); await sleep(900);
  await put(T1); await sleep(900); await canvas('t1_lon'); await put(T2, D2); await sleep(900); await canvas('t2_lon');
  // B: phòng sâu thêm 3 hàng — đổi chiều cao phòng tạm trong trang
  await js('GardenHome._lib().ROOM.H = 136; if (typeof GardenNhaArt !== "undefined" && GardenNhaArt._clear) { GardenNhaArt._clear(); } return 1;'); await put(DEEP); await sleep(900); await canvas('sau_lon');
  await js('GardenUI.glob = window._g; return 1;'); await sleep(700);
  console.log('KẾT QUẢ: xong'); process.exit(0);
})().catch((e) => { console.log('LỖI: ' + (e.stack || e)); process.exit(1); });
