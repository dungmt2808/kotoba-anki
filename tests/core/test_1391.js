// 1.39.1: khánh thành khi cảnh sân Ẩn / Đứng yên / Mờ (village.js) + Giờ học đóng ở giây cuối (be.js), trong Chromium.
// Chạy: node test_1391.js ADDON
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright'); const { execFileSync } = require('child_process');
const ADDON = path.resolve(process.argv[2]); const results = []; const ok = (c, m, x) => { results.push(!!c); console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' — ' + JSON.stringify(x))); };
const PY = `import sys, json, datetime
sys.path.insert(0, sys.argv[1])
import vil_core as V
D = datetime.date(2027, 1, 1); s = V.empty()
for b in V.BUILDINGS: s["b"][b] = {"s": "2026-10-01", "x": 1, "c": 0, "d": "2026-12-01", "u": ""}
print(json.dumps(V.view(s, D, {}), ensure_ascii=False))`;
const VIEW = JSON.parse(execFileSync('python3', ['-c', PY, ADDON]).toString());
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1300, height: 900 } }), errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.setContent('<html><body><div id="kb-app"><canvas id="kb-yard"></canvas><div id="kb-scene-bar"></div><div id="kb-panel" hidden></div><button id="kb-pomo"><b></b><span></span></button></div></body></html>');
  for (const f of ['village_art', 'village', 'be', 'be_acts']) { await pg.addScriptTag({ content: fs.readFileSync(path.join(ADDON, 'web', f + '.js'), 'utf8') }); }
  await pg.evaluate((v) => {
    window.V0 = v; window.sent = []; window.toasts = []; window.yard = 'full'; window.main = 'village'; window.gone = []; window.data = { vil: v };
    window.GardenUI = { get: (k) => (k === 'yard' ? window.yard : 'on'), asking: () => false }; window.GardenHome = { mainScene: () => window.main, showMain: (s) => window.gone.push(s), isOpen: () => false };
    GardenVillage.init({ data: () => window.data, send: (c) => window.sent.push(c), toast: (t, f) => window.toasts.push([t, f]) });
    window.reset = (y, show) => { window.yard = y; window.sent = []; window.toasts = []; window.gone = []; GardenVillage.close(); window.data.vil = Object.assign({}, window.V0, { show: show }); };
    // số điểm đỏ của dải ruy băng khi vẽ lớp trên cùng của cảnh ở thời điểm `ms` sau khi bắt đầu khánh thành
    window.red = (ms) => { const c = document.createElement('canvas'); c.width = 768; c.height = 228; const x = c.getContext('2d'), f = GardenVillage._fest(); GardenVillage.over(x, 3, 0, 0, 'village', f.t0 + ms, { hour: 11, light: 1 }); const d = x.getImageData(0, 0, 768, 228).data; let n = 0; for (let i = 3; i < d.length; i += 4) { if (d[i]) { n++; } } return n; };
  }, VIEW);
  const P = (e) => pg.evaluate(e);
  await P('reset("hide", ["hashi"]); GardenVillage._tick(); GardenVillage._tick(); GardenVillage._tick(); 1');
  ok(await P('!GardenVillage._fest() && !sent.length && data.vil.show.join() === "hashi"'), 'sân Ẩn: không khánh thành, không ghi đã xem');
  ok(await P('toasts.length === 1 && /xây xong rồi/.test(toasts[0][0])'), 'sân Ẩn: nhắc đúng một lần', await P('toasts.map((t) => t[0])'));
  await P('toasts[0][1](); 1'); ok(await P('GardenVillage.isOpen() && !gone.length && sent.includes("vil:seen:hashi") && !data.vil.show.length'), 'bấm lời nhắc: mở bảng Công trình (cảnh đang ẩn thì đưa tới cũng không thấy gì), tính là đã xem', await P('sent'));
  await P('reset("hide", ["fusha", "ido"]); GardenVillage.fromNews(); 1'); ok(await P('GardenVillage.isOpen() && ["fusha", "ido"].every((i) => sent.filter((c) => c === "vil:seen:" + i).length === 1)'), 'bấm Tin làng với hai công trình chờ: mỗi cái ghi một lần', await P('sent'));
  for (const y of ['still', 'dim', 'full']) {
    await P(`reset("${y}", ["hashi"]); GardenVillage._fest() && (GardenVillage._fest().t0 = 0); GardenVillage._tick(); 1`);
    const r = await P('({ seen: sent.join(), t: toasts.map((t) => t[0]).join(), a: red(600), b: red(2500) })');
    ok(r.seen === 'vil:seen:hashi' && /khánh thành/.test(r.t), `${y}: thấy được cảnh thì khánh thành + ghi đã xem`, r);
    ok(y === 'full' ? r.a > 50 && r.b > 0 : r.a === 0 && r.b === 0, y === 'full' ? 'full: có dải ruy băng rồi pháo giấy (đối chứng)' : `${y}: không vẽ gì sẽ nằm lại khi cảnh chỉ vẽ lại mỗi 30 giây`, r);
  }
  const left = await P(`(() => { const st = {}; window.GardenPrefs = { get: (k) => st[k], set: (k, v) => { st[k] = v; } }; GardenBe._begin(25); const base = JSON.parse(st['kb-pomo']);
    return [0, 1, 700, 1500, 99999, -5, null, "x", undefined].map((l) => { st['kb-pomo'] = JSON.stringify(Object.assign({}, base, { left: l })); GardenBe._load(); return GardenBe._pomo().left; }); })()`);
  ok(JSON.stringify(left) === JSON.stringify([1, 1, 700, 1500, 1500, 1500, 1500, 1500, 1500]), 'Giờ học: còn 0 giây mở lại là hết giờ; số hỏng thì về đủ giờ', left);
  ok(!errs.length, 'không lỗi trong trang', errs.slice(0, 3)); await b.close();
  console.log(`${results.filter(Boolean).length}/${results.length}`); process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('✗ ' + e.stack); process.exit(1); });
