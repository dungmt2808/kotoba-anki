// E2E 1.39.1 trong Anki thật — các tình huống bộ test 1.37–1.39 chưa có (kiểm tra lại mã nguồn 01/01/2027).
//  1. Ẩn cảnh sân mà công trình vừa xong: không khánh thành "trong bóng tối", không ghi đã xem; hiện sân lại thì mới khánh thành;
//  2. Cảnh sân Đứng yên / Mờ: dải ruy băng khánh thành không nằm lại trên công trình;
//  3. Đồng hồ máy chạy nhanh lúc khởi công rồi chỉnh lại: ôn hôm nay vẫn có công;
//  4. Esc thật: menu Giờ học → bảng ôn → cửa sổ, mỗi lần một lớp; Giờ học đóng ở giây cuối mở lại không thành một giờ mới;
//  5. Lệnh của làng rơi vào lúc đồng bộ: báo một câu, sau đó bấm lại được;
//  6. Đi hết các cảnh (nhà hai tầng, Làng, Đồi) vừa đổi cỡ cửa sổ: tên cảnh khớp, không lỗi trang;
//  7. 300 lệnh bừa vil:* / home:nha:up:* (e2e_fuzz.js chưa gửi): xu còn lại + xu đã trả luôn bằng lúc đầu.
// Chạy: run_versions.sh ADDON OUT "26.9.4 23.10.1" e2e_1391.js
const fs = require('fs'), path = require('path'); const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_e2e_1391'; fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
const R = []; const ok = (c, m, x) => { R.push(!!c); console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' — ' + JSON.stringify(x))); };
async function py(code) { const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code }); const j = await r.json(); if (j.err) throw new Error(j.err); return j.r; }
const KB = 'import sys, datetime, json\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\ncore = kb.core\nV = kb.vil_core\nfrom aqt import mw\n';
const DLG = 'w = [x for x in mw.app.topLevelWidgets() if type(x).__name__ == "GardenDialog" and x.isVisible()]\n';
let page = null, errs = [];
const js = (e) => page.eval('(() => { ' + e + ' })()');
const until = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await f().catch(() => null); if (v) { return v; } await sleep(120); } return null; };
const shot = async (n) => { const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(r.data, 'base64')); };
const size = (w, h) => page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
const esc = async () => { for (const type of ['keyDown', 'keyUp']) { await page.send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 }).catch(() => 0); } };          // Esc đóng cả cửa sổ thì trang không kịp trả lời
const wins = () => py(KB + DLG + 'result = len(w)');
async function open(ui) {
  if (page) { errs = errs.concat(page.errors); page.close(); page = null; }
  await py(KB + DLG + '[x.close() for x in w]\nresult = 1'); await sleep(900);
  await py(KB + `kb.save_config(ui=json.loads(${JSON.stringify(JSON.stringify(Object.assign({ greet: 'off', trans: 'off' }, ui || {})))}))\nkb.open_garden(); result = 1`); await sleep(1500);
  for (let k = 0; k < 50 && !page; k++) { for (const i of (await pages(CDP)).filter((x) => !['top toolbar', 'bottom toolbar', 'main webview'].includes(x.title))) { const p = await Page.open(i.webSocketDebuggerUrl); if (await Promise.race([p.eval('typeof GardenVillage !== "undefined" && !!(window.Garden && Garden._data && Garden._data())').catch(() => false), sleep(2500).then(() => false)])) { page = p; break; } p.close(); } if (!page) { await sleep(250); } }
  await size(1440, 960); await js('GardenSky.set("mode", "fixed"); GardenSky.set("fixedHour", 11); GardenSky.set("weather", "sunny"); return 1;'); await sleep(400);
}
const scene = (s) => py(KB + `kb.save_prefs(json.dumps({"kb-main-scene": "${s}"}))\nresult = 1`);
const show = () => py(KB + 'result = kb.VIL.load()["show"]');
const fin = (ids) => py(KB + `s = V.empty(); t = kb.cal_today().isoformat()
for b in ${JSON.stringify(ids)}: s["b"][b] = {"s": "2026-10-01", "x": 1, "c": 0, "d": t, "u": ""}
s["show"] = ${JSON.stringify(ids)}
kb.VIL.save(s); result = 1`);
(async () => {
  await py(KB + `kb.save_config(show_tooltips=False, sound=False, music=False, season_event=False)
d = st.load(); d["coins"] = 60000; d["home"]["house"] = 7; st.save(d); result = 1`);

  console.log('== 1. cảnh sân đang Ẩn');
  await fin(['hashi']); await scene('village'); await open({ main: { yard: 'hide' } }); await sleep(3500);
  ok(await js('return GardenUI.get("yard") === "hide" && !document.getElementById("kb-yard").offsetParent && GardenHome.mainScene() === "village";'), 'sân đang ẩn, cảnh đang chọn là Làng');
  ok((await show()).join() === 'hashi' && await js('return !GardenVillage._fest();'), 'công trình vừa xong: chưa khánh thành, chưa ghi đã xem', await show());
  const t1 = await js('const t = document.getElementById("kb-toast"); return t && !t.hidden ? t.textContent : "";');
  ok(!/khánh thành!/.test(t1), 'không báo "khánh thành!" khi chưa thấy gì', t1); await shot('01_an');
  await open({}); ok(await until(async () => !(await show()).length, 9000), 'hiện sân lại: khánh thành rồi mới ghi đã xem');
  await fin(['hashi']); await open({ main: { yard: 'hide' } }); await js('GardenVillage.fromNews(); return 1;'); await sleep(900);
  ok(await js('return GardenVillage.isOpen();') && !(await show()).length && await js('const c = document.querySelector(".kb-vil-cell.is-done"); return !!c;'), 'sân Ẩn mà bấm Tin làng: mở bảng có công trình đã xong, tính là đã xem', await show());

  console.log('== 2. cảnh sân Đứng yên / Mờ');
  for (const mode of ['still', 'dim', 'full']) {
    await fin(['hashi']); await scene('village'); await open({ main: { yard: mode } });
    await until(async () => js('return !!GardenVillage._fest();'), 9000); await sleep(700);
    const red = () => js(`const A = GardenVilArt, p = A.POS.hashi, v = GardenHome._mainView(), cv = document.getElementById("kb-yard"), k = cv.width / cv.clientWidth, c = cv.getContext("2d");
      const x = (v.ox + p.x - 4) * v.S * k, y = ((v.oy || 0) + p.b - 12) * v.S * k, w = (p.w + 8) * v.S * k, h = 8 * v.S * k, d = c.getImageData(Math.round(x), Math.round(y), Math.round(w), Math.round(h)).data;
      const m = /^#(..)(..)(..)$/.exec(A.C.red).slice(1).map((q) => parseInt(q, 16)); let n = 0; for (let i = 0; i < d.length; i += 4) { if (Math.abs(d[i] - m[0]) < 6 && Math.abs(d[i + 1] - m[1]) < 6 && Math.abs(d[i + 2] - m[2]) < 6) { n++; } } return n;`);
    const a = await red(); if (mode !== 'full') { await shot('02_' + mode); } await sleep(9000); const b = await red();
    ok(b === 0, `${mode}: 9 giây sau không còn dải ruy băng trên cầu (lúc đầu ${a} điểm đỏ)`, b); if (b) { await shot('02_' + mode + '_sau'); }
  }

  console.log('== 3. đồng hồ nhanh lúc khởi công');
  await py(KB + `t0 = kb.cal_today(); kb.VIL.save(V.empty())
c = {(t0 - datetime.timedelta(days=i)).isoformat(): 30 for i in range(1, 20)}
kb.VIL_TEST = {"today": (t0 + datetime.timedelta(days=30)).isoformat(), "counts": c}
result = 1`);
  await open({}); await js('pycmd("vil:start:hashi:1500"); return 1;'); await sleep(900);
  await py(KB + `t0 = kb.cal_today(); c = dict(kb.VIL_TEST["counts"]); c[t0.isoformat()] = 40
kb.VIL_TEST = {"today": t0.isoformat(), "counts": c}; result = 1`);
  await js('pycmd("vil:get"); return 1;'); await sleep(900);
  const p3 = await js('const v = Garden._data().vil; return [v.cur, v.b.hashi && v.b.hashi.p];');
  ok(p3[0] === 'hashi' && p3[1] === 100, 'chỉnh đồng hồ lại đúng ngày, ôn đủ: có 1 ngày công', p3);
  await py(KB + 'kb.VIL_TEST = None; kb.VIL.save(V.empty()); result = 1');

  console.log('== 4. Esc thật + Giờ học');
  await open({}); await js('document.getElementById("kb-review").click(); return 1;');
  ok(await until(() => js('return !document.getElementById("kb-panel").hidden && !document.getElementById("kb-pomo").hidden;'), 9000), 'mở bảng ôn'); await sleep(900);
  await js('document.getElementById("kb-pomo").click(); return 1;'); await sleep(250);
  ok(await js('return !document.getElementById("kb-pomo-menu").hidden;'), 'mở menu Giờ học'); await esc(); await sleep(700);
  ok(await js('return document.getElementById("kb-pomo-menu").hidden && !document.getElementById("kb-panel").hidden;') && await wins() === 1, 'Esc lần 1: chỉ đóng menu');
  await js('document.getElementById("kb-pomo").click(); return 1;'); await sleep(250); await esc(); await esc(); await sleep(900);
  ok(await js('return document.getElementById("kb-pomo-menu").hidden && document.getElementById("kb-panel").hidden;') && await wins() === 1, 'Esc Esc thật nhanh: đóng menu + bảng ôn, cửa sổ vườn còn mở');
  page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 }).catch(() => 0); await sleep(2000); ok(await wins() === 0, 'Esc ở màn chính sau đó vẫn đóng cửa sổ (không bị nuốt)');
  await open({}); await js('document.getElementById("kb-review").click(); return 1;'); await until(() => js('return !document.getElementById("kb-panel").hidden;')); await sleep(900);
  const l4 = await js('GardenBe._begin(25); GardenBe._pomo().left = 0.3; GardenPrefs.set("kb-pomo", JSON.stringify(Object.assign(JSON.parse(GardenPrefs.get("kb-pomo")), { left: 0 }))); GardenBe._load(); const r = GardenBe._pomo().left; GardenBe._stop(); return r;');
  ok(l4 <= 5, 'đóng vườn ở nửa giây cuối của giờ học: mở lại không thành 25 phút mới', l4);

  console.log('== 5. rơi vào lúc đồng bộ');
  await open({}); await js('GardenHome.showMain("village"); GardenVillage.open(); return 1;'); await sleep(900);
  await py(KB + 'kb._sync_running = True\nresult = 1'); const o5 = await js('return Garden._data().vil.opts[0];'), pr5 = await js('const v = Garden._data().vil; return v.price[v.opts[0]];');
  const btn = `const o = document.querySelector('.kb-vil-opt[data-id="${o5}"] .kb-vil-go'); if (!o || o.disabled) { return 0; } o.click(); return 1;`;
  ok(await js(btn), 'bấm Khởi công lúc Anki đang đồng bộ'); await sleep(500); await js('const y = document.querySelector(".kb-ask-yes"); if (y && GardenUI.asking()) { y.click(); } return 1;'); await sleep(900);
  ok(await py(KB + 'result = kb.VIL.load()["cur"] == "" and st.load()["coins"] == 60000 - 1500'), 'không trừ xu, không khởi công'); ok(await js('const t = document.getElementById("kb-toast"); return !!(t && !t.hidden && /đồng bộ/.test(t.textContent));'), 'có báo một câu');
  await py(KB + 'kb._sync_running = False\nresult = 1'); await sleep(1800);
  ok(await js(btn), 'đồng bộ xong: nút bấm lại được'); await sleep(500); await js('const y = document.querySelector(".kb-ask-yes"); if (y && GardenUI.asking()) { y.click(); } return 1;'); await sleep(900);
  ok(await py(KB + `result = kb.VIL.load()["cur"] == "${o5}" and st.load()["coins"] == 60000 - 1500 - ${pr5}`), 'lần này khởi công thật, trừ đúng xu');

  console.log('== 6. đi hết các cảnh, đổi cỡ cửa sổ liên tục');
  await py(KB + `d = st.load(); d["home"]["rooms"] = ["kitchen", "bedroom"]; st.save(d)
for r in ("parlor", "library", "attic"):
    try: st.open_upper(r)
    except Exception as e: print("upper", e)
s = V.empty(); t = kb.cal_today().isoformat()
for b in V.BUILDINGS: s["b"][b] = {"s": "2026-10-01", "x": 1, "c": 0, "d": t, "u": t}
kb.VIL.save(s); result = st.load()["home"]["rooms"]`);
  await open({}); const nav = await js('return GardenHome._floor().nav;'); const bad = []; const S6 = [[1440, 960], [1024, 700], [1920, 1040], [620, 760], [1366, 768], [2200, 1300]];
  for (let i = 0; i < 48; i++) {
    if (i % 3 === 0) { await size(...S6[(i / 3) % S6.length]); }
    await js(`GardenHome.cycleMain(${i % 11 === 5 ? -1 : 1}); return 1;`); await sleep(i % 4 ? 130 : 700);
    const q = await js('const f = GardenHome._floor(), v = f.view; return { cur: f.cur, main: GardenHome.mainScene(), nav: f.nav, name: document.getElementById("kb-yard-name").textContent, S: v.S, sw: document.documentElement.scrollWidth, iw: innerWidth };');
    if (q.nav.indexOf(q.cur) < 0 || !q.name.endsWith((q.nav.indexOf(q.cur) + 1) + '/' + q.nav.length) || !(q.S >= 1) || q.sw > q.iw + 1) { bad.push(q); }
  }
  ok(nav.includes('village') && nav.includes('hill') && nav.includes('house'), 'có Làng, Đồi, Trong nhà trong ◂ ▸: ' + nav.join(' '));
  ok(!bad.length, '48 lần chuyển cảnh × 6 cỡ cửa sổ: tên cảnh khớp, không tràn ngang', bad.slice(0, 2));

  console.log('== 7. lệnh bừa của Làng + tầng 2');
  await size(1440, 960); await py(KB + `kb.VIL.save(V.empty()); d = st.load(); d["coins"] = 40000; d["home"]["rooms"] = ["kitchen", "bedroom"]; st.save(d); result = 1`); await open({});
  let sd = 1391; const rnd = (n) => { sd = (sd * 16807) % 2147483647; return sd % n; }, pick = (a) => a[rnd(a.length)];
  const IDS = ['hashi', 'tokei', 'panya', 'funsui', 'tosho', 'fune', 'buranko', 'onshitsu', 'fusha', 'ido', 'ki', 'tenmon', 'castle', '', '__proto__', 'ことば', '../..', 'A'.repeat(900)], PR = ['0', '1500', '4000', '8000', '3000', '15000', '-1', '1e9', '', 'NaN', '99999999999999999999'];
  const n0 = await py(KB + 'result = len(kb.ERRORS.entries())'); let low = 40000, odd = [];
  for (let b = 0; b < 12; b++) {
    for (let i = 0; i < 25; i++) { const c = pick([() => 'vil:start:' + pick(IDS) + ':' + pick(PR), () => 'vil:start:' + pick(IDS), () => 'vil:up:' + pick(IDS) + ':' + pick(PR), () => 'vil:seen:' + pick(IDS), () => 'vil:get', () => 'vil:' + pick(['', 'x', ':::', 'start', '{"a":1}']), () => 'home:nha:up:' + pick(['parlor', 'library', 'attic', 'cellar', '', 'room']), () => 'home:nha:up'])(); await js(`pycmd(${JSON.stringify(c)}); return 1;`); }
    await sleep(350);
    const q = await py(KB + DLG + `d = st.load(); s = kb.VIL.load(); up = {r["id"]: r["price"] for r in core.UP_ROOMS}
spent = sum(e["x"] + (V.spec(b)["up"] if e["u"] else 0) for b, e in s["b"].items()) + sum(up.get(r, 0) for r in d["home"]["rooms"])
m = mw.app.activeModalWidget(); result = [d["coins"], spent, len(w), type(m).__name__ if m else "", len(kb.ERRORS.entries()), bool(s.get("_damaged"))]`);
    if (q[0] + q[1] !== 40000 || q[0] < 0 || q[0] > low || q[2] !== 1 || q[3] || q[4] !== n0 || q[5]) { odd.push(q); } low = q[0];
  }
  ok(!odd.length, `300 lệnh bừa: xu còn ${low} + đã trả = 40.000, không lỗi, không hộp thoại`, odd.slice(0, 2));
  errs = errs.concat(page.errors); ok(!errs.length, 'không lỗi JavaScript trong cả buổi', errs.slice(0, 3));
  console.log(`KẾT QUẢ: ${R.filter(Boolean).length}/${R.length}${R.every(Boolean) ? ' — TẤT CẢ OK' : ''}`);
  process.exit(R.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error('HỎNG', e); console.log('KẾT QUẢ: LỖI kịch bản'); process.exit(1); });
