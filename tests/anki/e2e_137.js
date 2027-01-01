// 1.37.0 trong Anki thật: bé trên khung thẻ, giờ học (pomodoro) và 26 món mới ở cửa hàng.
//   1. bé đứng đúng mép khung, không đè tên cây / số thẻ / thẻ ở 9 cỡ cửa sổ, trước và sau khi lật; hẹp quá thì ẩn
//   2. chấm thẻ → bé phản ứng, không đổi lượt ôn; bấm trúng bé → vui; bấm chỗ trống không sao
//   3. Hiện / Ẩn, Phóng to, Dịu mắt, Tập trung, Trắng giấy; mặc đồ thì bé mặc theo
//   4. giờ học: menu, Esc một lớp, phím 1–4 vẫn chấm thẻ, trôi / tạm dừng / chờ bạn, hết giờ → nghỉ → xếp đồ 5 phần → chấm thẻ thì vào giờ mới
//   5. đóng vườn mở lại giữa giờ: còn nguyên; sang ngày: đếm lại; xu + revlog không đổi vì đồng hồ
//   6. mua + đặt đủ 26 món bằng lệnh của trang, nhãn "Mới", việc mới của StackChan, lưu rồi đọc lại còn nguyên
// Chạy: KB_SCRIPTS=e2e_137.js run_ui.sh ADDON SHOTS (cần ANKI_PY)
const fs = require('fs'), path = require('path'); const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_shots_e2e137'; fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
async function py(code) { const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code }); const j = await r.json(); if (j.err) throw new Error(j.err); return j.r; }
const KB = 'import sys, json\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\ncore = kb.core\nd = kb._dialog\nfrom aqt import mw\n';
let page, pass = 0, total = 0;
const js = (e) => page.eval('(() => { ' + e + ' })()');
const ok = (c, m) => { total++; if (c) pass++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };
const waitFor = async (e, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { try { const v = await js(e); if (v) return v; } catch (x) { } await sleep(120); } return false; };
const shot = async (n) => { const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(r.data, 'base64')); };
const size = async (w, h) => { await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(420); };
const key = async (k, code, vk) => { for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', Object.assign({ type, key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }, type === 'keyDown' && k.length === 1 ? { text: k } : {})); };
const click = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
async function open() {
  await py(KB + 'kb.open_garden(); result = 1'); await sleep(1500); page = null;
  for (let k = 0; k < 60 && !page; k++) { for (const i of (await pages(CDP)).filter((x) => !['top toolbar', 'bottom toolbar', 'main webview'].includes(x.title))) { const p = await Page.open(i.webSocketDebuggerUrl); if (await Promise.race([p.eval('typeof GardenBe !== "undefined" && !!GardenBe.sync').catch(() => false), sleep(2500).then(() => false)])) { page = p; break; } p.close(); } await sleep(250); }
  await js('window._errs = []; window.addEventListener("error", (e) => window._errs.push(e.message)); return 1;'); await sleep(700);
}
const review = async () => { await js('if (document.getElementById("kb-panel").hidden) { document.getElementById("kb-review").click(); } return 1;'); return waitFor('return !document.getElementById("kb-panel").hidden && !document.getElementById("kb-show").hidden;', 12000); };
const GEO = `const g = (i) => document.getElementById(i), R = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom }; };
  const cv = g("kb-be"), c = cv ? R(cv) : null, rg = document.createRange(); rg.selectNodeContents(g("kb-pot-info")); const info = rg.getBoundingClientRect(), cnt = R(g("kb-counts")), box = R(g("kb-card-wrap").hidden ? g("kb-done") : g("kb-card-wrap"));
  const S = cv && cv.width ? parseFloat(cv.style.width) / parseInt(cv.style.width) : 1;
  return { hid: !cv || cv.hidden, c, info: { x: info.left, r: info.right }, cnt, box, scale: cv ? parseFloat(cv.style.height) / 33 : 0, pan: R(g("kb-panel")), st: cv && !cv.hidden ? GardenBe._be().state() : null, sw: document.documentElement.scrollWidth, iw: window.innerWidth };`;
const coins = () => py(KB + 'result = [st.load()["coins"], mw.col.db.scalar("select count() from revlog")]');
const pomo = () => js('return JSON.parse(JSON.stringify(GardenBe._pomo()));');
const rate = async (e) => { await js('const s = document.getElementById("kb-show"); if (!s.hidden) { s.click(); } return 1;'); await waitFor('return !document.getElementById("kb-ratings").hidden;'); const n = await py(KB + 'result = mw.col.db.scalar("select count() from revlog")'); await key(String(e), 'Digit' + e, 48 + e); for (let k = 0; k < 60; k++) { if (await py(KB + 'result = mw.col.db.scalar("select count() from revlog")') > n) { break; } await sleep(100); } await waitFor('return !document.getElementById("kb-show").hidden || !document.getElementById("kb-done").hidden;'); await sleep(200); };

(async () => {
  await py(KB + 'kb.save_config(show_tooltips=False, sound=False, music=False, season_event=False, daily_goal=5)\nresult = 1');
  await open(); await size(1280, 860);
  await py(KB + 'did = mw.col.decks.id_for_name("D::Chỉ từ, không gì cả")\nd._dispatch("deck:%d" % did)\nresult = did'); await sleep(900);

  console.log('== 1. chỗ đứng');
  ok(await review(), 'mở bảng ôn, có thẻ thật'); await sleep(500);
  let bad = [], hid = [];
  for (const side of ['trước', 'sau']) {
    if (side === 'sau') { await js('document.getElementById("kb-show").click(); return 1;'); await waitFor('return !document.getElementById("kb-ratings").hidden;'); }
    for (const [w, h] of [[1920, 1040], [1600, 950], [1440, 900], [1366, 768], [1280, 860], [1180, 800], [1024, 720], [900, 700], [760, 640]]) {
      await size(w, h); const q = await js(GEO);
      if (q.hid) { hid.push(w); if (w >= 900) bad.push(w + side + ' ẩn'); continue; }
      const feet = q.c.y + 27 * q.scale;
      if (Math.abs(feet - q.box.y) > 1.5) bad.push(`${w}${side}: chân lệch ${(feet - q.box.y).toFixed(1)}`);
      if (q.c.x < q.info.r - 1) bad.push(`${w}${side}: đè tên cây`);
      if (q.c.r > q.cnt.x + 1) bad.push(`${w}${side}: đè số thẻ`);
      if (q.sw > q.iw) bad.push(w + ': tràn ngang');
    }
  }
  ok(!bad.length, 'bé đứng đúng mép khung, không đè chữ / số ở 9 cỡ cửa sổ × 2 mặt thẻ' + (bad.length ? ' — ' + bad.join('; ') : '') + (hid.length ? ' (hẹp thì ẩn: ' + [...new Set(hid)].join() + ')' : ''));
  await size(1280, 860);
  ok((await js('return getComputedStyle(document.getElementById("kb-be")).pointerEvents;')) === 'none', 'hình bé không chặn chuột (thẻ bấm / bôi đen như cũ)');

  console.log('== 2. phản ứng');
  const c0 = await coins(); const acts = [];
  for (const e of [3, 1, 4, 2]) { await rate(e); acts.push((await js('return GardenBe._be().state();')).react || (await js('return GardenBe._be().state().act;'))); }
  const c1 = await coins(); ok(c1[1] === c0[1] + 4, 'chấm 4 thẻ bằng phím: đúng 4 lượt'); console.log('   ', JSON.stringify(acts));
  await js('const b = GardenBe._be(); b.auto(false); b.begin("doc"); return 1;'); await waitFor('return !GardenBe._be().state().react;');
  const q = await js(GEO), st0 = q.st; await click(q.c.x + st0.x * q.scale, q.box.y - 8 * q.scale); await sleep(250);
  const st1 = await js('return GardenBe._be().state();'); ok(!st0.react && st1.react && (await js('return window._errs.length;')) === 0, 'bấm trúng bé: có phản ứng, không lỗi (' + st0.act + ' → ' + st1.act + ')');
  ok(!(await js('return document.getElementById("kb-panel").hidden;')), 'bấm bé không đóng / đổi gì trong bảng ôn'); await js('GardenBe._be().auto(true); return 1;');

  console.log('== 3. cài đặt');
  const vis = () => js('const c = document.getElementById("kb-be"); return !!c && !c.hidden && c.offsetParent !== null;');
  await js('GardenUI.setGlob("be", "off"); return 1;'); await sleep(300); ok(!(await vis()) && !(await js('return document.getElementById("kb-panel").classList.contains("kb-be-on");')), 'Ẩn bé: hình biến mất, hàng trên như cũ');
  await js('GardenUI.setGlob("be", "on"); return 1;'); await sleep(300); ok(await vis(), 'Hiện lại');
  ok((await py(KB + 'result = (kb.get_config() if hasattr(kb, "get_config") else mw.addonManager.getConfig("kotoba_batake")).get("ui", {}).get("be")')) === 'on', 'lưu vào cấu hình từng máy');
  await js('GardenUI.toggleZoom(); return 1;'); await sleep(500); const z1 = await vis(); await js('GardenUI.toggleZoom(); return 1;'); await sleep(500); ok(!z1 && await vis(), 'Phóng to: bé ẩn, thu nhỏ thì hiện lại');
  const sig = () => js('const b = GardenBe._be(); b.still(true); b.draw(); const u = document.getElementById("kb-be").toDataURL(); b.still(false); return u;');
  const s0 = await sig();
  const w = await py(KB + `data = st.load(); data["coins"] += 50000; st.save(data)
out = []
for wid in list(core.WEAR)[:12]:
    try: st.buy_wear(wid); st.put_on(wid); out.append(wid)
    except Exception as e: out.append(str(e))
d.refresh()
result = [out, st.load().get("wear")]`); await sleep(1200);
  ok(Object.keys((w[1] || {}).on || {}).length > 0 && (await sig()) !== s0 && await js('return Object.keys(GardenLife.worn()).length > 0;'), 'mặc đồ cho StackChan: bé trên khung mặc theo (' + JSON.stringify((w[1] || {}).on) + ')');
  // kiểu giao diện khác: Dịu mắt (đứng yên), Trắng giấy
  const moving = async () => { const a = await js('return document.getElementById("kb-be").toDataURL();'); for (let k = 0; k < 25; k++) { await sleep(100); if ((await js('return document.getElementById("kb-be").toDataURL();')) !== a) return true; } return false; };
  const yard = (v) => js(`const c = JSON.parse(JSON.stringify(Garden._data().ui || {})); c.review = Object.assign({}, c.review || {}, { yard: "${v}" }); GardenUI.saved(c); return 1;`);
  await yard('dim'); await sleep(300); const calmed = !(await moving()) && await vis(); await yard('full'); await sleep(300); ok(calmed && await moving(), 'cảnh khi ôn Dịu mắt: bé vẫn đứng đó nhưng không động đậy; Đầy đủ: cử động lại');
  await js('const c = JSON.parse(JSON.stringify(Garden._data().ui || {})); c.theme = "paper"; GardenUI.saved(c); return 1;'); await sleep(400); await shot('01_trang_giay'); ok(await vis(), 'giao diện Trắng giấy: bé vẫn đúng chỗ'); await js('const c = JSON.parse(JSON.stringify(Garden._data().ui || {})); c.theme = "garden"; GardenUI.saved(c); return 1;'); await sleep(300);
  await shot('01_be');

  console.log('== 4. giờ học');
  const chip = () => js('return document.getElementById("kb-pomo").innerText.replace(/\\s+/g, " ").trim();');
  ok(/Giờ học/.test(await chip()) && (await pomo()).ph === 'off', 'chưa bật: "' + (await chip()) + '"');
  await js('document.getElementById("kb-pomo").click(); return 1;'); await sleep(150);
  ok(await js('return !document.getElementById("kb-pomo-menu").hidden && document.querySelectorAll(".kb-pomo-item").length === 3;'), 'bấm nút: menu 3 độ dài'); await shot('02_menu');
  const m = await js('const r = document.getElementById("kb-pomo-menu").getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, innerWidth, innerHeight];'); ok(m[0] >= 0 && m[1] >= 0 && m[2] <= m[4] && m[3] <= m[5], 'menu nằm trong cửa sổ');
  await key('Escape', 'Escape', 27); await sleep(500);
  ok(await js('return document.getElementById("kb-pomo-menu").hidden && !document.getElementById("kb-panel").hidden;') && await py(KB + 'result = bool(d and d.isVisible())'), 'Esc: chỉ đóng menu, bảng ôn + cửa sổ vườn còn nguyên');
  const c2 = await coins();
  await js('document.getElementById("kb-pomo").click(); document.querySelector(".kb-pomo-item").click(); return 1;'); await sleep(1300);
  let p = await pomo(); ok(p.ph === 'hoc' && p.set === 25 && p.left < 1500 && p.left > 1490 && /24:5\d/.test(await chip()), 'Học 25 phút: đồng hồ chạy (' + (await chip()) + ')');
  await js('GardenBe._idle(200000); return 1;'); const l0 = (await pomo()).left; await sleep(1200); ok(Math.abs((await pomo()).left - l0) < 0.05 && /Chờ bạn/.test(await chip()), '> 3 phút không động tay: dừng, ghi "Chờ bạn"');
  await js('GardenBe.touch(); return 1;'); await sleep(900); ok((await pomo()).left < l0 - 0.5, 'động tay lại: chạy tiếp');
  await js('document.getElementById("kb-pomo").click(); return 1;'); await sleep(100); await js('document.querySelectorAll(".kb-pomo-item")[0].click(); return 1;'); const l1 = (await pomo()).left; await sleep(900); ok((await pomo()).pause && Math.abs((await pomo()).left - l1) < 0.05 && /Tạm dừng/.test(await chip()), 'Tạm dừng');
  await rate(3); ok((await coins())[1] === c2[1] + 1, 'đang tạm dừng vẫn chấm thẻ bình thường');
  await js('document.getElementById("kb-pomo").click(); return 1;'); await sleep(100); await js('document.querySelectorAll(".kb-pomo-item")[1].click(); return 1;'); await sleep(200); p = await pomo(); ok(p.ph === 'nghi' && p.n === 0, 'Nghỉ luôn giữa giờ: vào giờ nghỉ, không tính là xong một giờ học');
  await js('document.getElementById("kb-pomo").click(); return 1;'); await sleep(100); await js('document.querySelectorAll(".kb-pomo-item")[0].click(); return 1;'); p = await pomo(); ok(p.ph === 'hoc' && p.left > 1495, 'Học tiếp luôn: giờ học mới đủ 25 phút');
  await js('GardenBe._pomo().left = 0.05; return 1;'); await sleep(700); p = await pomo(); ok(p.ph === 'nghi' && p.n === 1 && /Nghỉ/.test(await chip()), 'hết giờ: sang nghỉ, xong 1 giờ học'); await shot('03_nghi');
  await js('GardenBe._pomo().until = Date.now() + 300e3 * 0.1; return 1;'); await sleep(200);
  for (let k = 0; k < 60 && (await js('const t = GardenBe._be().things().filter((x) => x.k !== "co"); return Math.max(0, ...GardenBe._be().pin().map((x) => x.p || 0));').catch(() => 0)) < 2; k++) await sleep(300);
  await shot('04_xep'); await js('GardenBe._pomo().until = Date.now() + 200; return 1;'); await sleep(900);
  p = await pomo(); ok(p.ph === 'doi' && p.b.length === 2 && p.b[0] !== p.b[1] && /Nghỉ xong/.test(await chip()), 'nghỉ xong: chờ bạn, đồ bé xếp ở lại bên cạnh (' + p.b.join() + ')'); await shot('05_xong');
  await rate(3); p = await pomo(); ok(p.ph === 'hoc' && p.n === 1, 'chấm thẻ tiếp: vào giờ học thứ 2');

  console.log('== 5. đóng mở, sang ngày');
  await js('GardenBe._pomo().left = 777; return 1;'); await js('document.getElementById("kb-stop").click(); return 1;').catch(() => 0); await sleep(500);
  ok(await js('return document.getElementById("kb-panel").hidden;'), 'đóng bảng ôn'); const l2 = (await pomo()).left; await sleep(1200); ok(Math.abs((await pomo()).left - l2) < 0.01, 'bảng ôn đóng: giờ học đứng yên');
  await py(KB + 'd.close(); result = 1'); await sleep(1500); await open(); p = await pomo(); ok(p.ph === 'hoc' && Math.abs(p.left - l2) <= 2 && p.n === 1 && p.b.length === 2, 'đóng cửa sổ vườn rồi mở lại: còn nguyên (' + Math.round(p.left) + ' giây)');
  await review(); await sleep(400); await js('const q = GardenBe._pomo(); q.d = "2026-12-30"; GardenBe._step(0.1, Date.now() + 61e3); return 1;'); p = await pomo(); ok(p.n === 0 && p.ph === 'hoc' && p.b.length === 0, 'sang ngày giữa giờ học: giờ học chạy tiếp, số giờ học hôm nay đếm lại từ 0');
  await js('GardenPrefs.set("kb-pomo", "{hỏng"); GardenBe._load(); return 1;'); ok((await pomo()).ph === 'off', 'dữ liệu đồng hồ hỏng: về chưa bật, không lỗi'); await js('GardenPrefs.set("kb-pomo", JSON.stringify({ d: GardenBe._pomo().d, set: 99, ph: "x", left: -5, until: 1e99, n: 1e9, b: ["<img>", 5] })); GardenBe._load(); return 1;'); p = await pomo(); ok(p.set === 25 && p.ph === 'off' && p.n === 99 && !p.b.length, 'dữ liệu lạ: lọc hết');
  ok((await js('return window._errs.join("|");')) === '', 'không lỗi JS');
  await js('document.getElementById("kb-stop").click(); return 1;').catch(() => 0);

  console.log('== 6. 26 món mới');
  const r = await py(KB + `bad = []
data = st.load(); data["coins"] = 100000; st.save(data)
for _ in range(9):
    try: st.build()
    except Exception: break
try: st.open_rooms()
except Exception as e: bad.append(str(e))
c0 = st.load()["coins"]
for iid in core.DO_ITEMS: d._dispatch("home:buy:" + iid)
got = st.load()["home"]["owned"]
pos = {"room": [0, 1], "yard": [core.HOUSE_COLS, 0], "wall": 0}
SC = [("room", 10), ("kitchen", 9), ("bedroom", 9)]
def try_place(iid, v):
    if v["scene"] == "yard":
        spots = [("yard", x, y) for y in range(core.YARD_ROWS) for x in range(core.HOUSE_COLS, core.YARD_COLS)]
    else:
        spots = [(s, x, y) for s, c in SC for y in ((0,) if v["place"] == "wall" else (1, 2, 3)) for x in range(c)]
    for s, x, y in spots:
        try:
            st.place(s, iid, x, y); return True
        except Exception: pass
    return False
for iid, v in core.DO_ITEMS.items():
    if not try_place(iid, v): bad.append(iid)
st2 = core.GardenState() if False else st
home = st.load()["home"]
placed = sorted(e["id"] for s in ("yard", "room", "kitchen", "bedroom") for e in home.get(s) or [] if e["id"] in core.DO_ITEMS)
result = [bad, c0 - st.load()["coins"], sum(v["price"] for v in core.DO_ITEMS.values()), len(placed), sorted(core.DO_ITEMS) == sorted(k for k in got if k in core.DO_ITEMS)]`);
  ok(!r[0].length && r[3] === 26 && r[4], 'mua bằng lệnh của trang + đặt đủ 26 món' + (r[0].length ? ' — không được: ' + r[0].join() : '')); ok(r[1] === r[2], 'trừ đúng ' + r[2] + ' xu');
  await py(KB + 'd.refresh(); result = 1'); await sleep(1200);
  ok(await js('const c = Garden._data().catalog.items.filter((i) => i.new).map((i) => i.id); const L = GardenHome._lib(); return c.length === 26 && c.every((i) => Array.isArray(L.SPR[i]) && L.SPR[i].length > 5);'), '26 món có nhãn "Mới" và có hình');
  await js('GardenPrefs.set("kb-main-scene", "house"); return 1;'); await py(KB + 'd.refresh(); result = 1'); await sleep(1200);
  const can = await js('const c = Garden._data().life.can; return [].concat(...Object.values(c));'); const want = ['pasokon', 'ongaku', 'chizu', 'neko', 'pan', 'koohii', 'keeki', 'bouenkyou', 'takibi', 'hanmokku', 'usagi', 'suberidai', 'tento'];
  ok(want.every((w) => can.includes(w)), 'StackChan có ' + want.length + ' việc mới với đồ vừa đặt' + (want.every((w) => can.includes(w)) ? '' : ' — thiếu ' + want.filter((w) => !can.includes(w))));
  for (const a of want) { const sc = await js(`const c = Garden._data().life.can; return Object.keys(c).find((k) => c[k].includes("${a}"));`); await js(`GardenPrefs.set("kb-main-scene", "${sc === 'yard' ? 'yard' : 'house'}"); GardenLife._force("${a}", "${sc}"); return 1;`); await sleep(420); await js('GardenLife._snap(); return 1;'); await sleep(250); }
  await js('GardenLife._force(null); GardenHome.open(); return 1;'); await sleep(900); await shot('06_cua_hang');
  ok((await js('return window._errs.join("|");')) === '', 'vẽ 26 món + 13 việc: không lỗi JS'); await key('Escape', 'Escape', 27);
  console.log(`KẾT QUẢ: ${pass}/${total}`); process.exit(pass === total ? 0 : 1);
})().catch((e) => { console.log('LỖI: ' + (e.stack || e)); console.log(`KẾT QUẢ: ${pass}/${total} (dừng vì lỗi)`); process.exit(1); });
