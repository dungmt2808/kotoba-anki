// Ảnh 1.39.0: Công trình của làng — hai cảnh (trống / đang xây / xong, ngày / tối / tuyết), bảng chọn, thẻ công trình, khánh thành, cỡ cửa sổ.
// Chạy: KB_SCRIPTS=shots_139.js run_ui.sh ADDON SHOTS
const fs = require('fs'), path = require('path'); const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_shots_139'; fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
async function py(code) { const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code }); const j = await r.json(); if (j.err) throw new Error(j.err); return j.r; }
const KB = 'import sys\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\ncore = kb.core\nV = kb.vil_core\nfrom aqt import mw\n';
const book = (done, up, cur, part) => KB + `
import datetime
s = V.empty(); day = kb._vil_ctx()[0]
for i, b in enumerate(${JSON.stringify(done)}):
    d = (day - datetime.timedelta(days=9 * (len(${JSON.stringify(done)}) - i))).isoformat()
    s["b"][b] = {"s": d, "d": d, "u": d if b in ${JSON.stringify(up)} else "", "x": V.spec(b)["xu"]}
cur = ${JSON.stringify(cur)}
if cur:
    s["b"][cur] = {"s": day.isoformat(), "d": "", "u": "", "x": V.spec(cur)["xu"]}; s["cur"] = cur
    for k in range(1, ${part} + 1): s["log"][(day - datetime.timedelta(days=k)).isoformat()] = {cur: 100}
s["from"] = day.isoformat()
kb.VIL.save(s)
kb._open.refresh() if getattr(kb, "_open", None) else None
result = repr(kb.VIL.load())`;
(async () => {
  await py(KB + 'kb.save_config(show_tooltips=False, sound=False, music=False, season_event=False)\nd = st.load(); d["coins"] = 48000; st.save(d)\nkb.open_garden(); result = 1'); await sleep(3000);
  let page = null;
  for (let k = 0; k < 40 && !page; k++) { for (const i of (await pages(CDP)).filter((x) => !['top toolbar', 'bottom toolbar', 'main webview'].includes(x.title))) { const p = await Page.open(i.webSocketDebuggerUrl); if (await p.eval('typeof GardenHome !== "undefined"').catch(() => false)) { page = p; break; } p.close(); } await sleep(300); }
  const js = (e) => page.eval('(() => { ' + e + ' })()');
  const shot = async (n) => { const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(r.data, 'base64')); console.log(n); };
  const canvas = async (n) => { const u = await js('return document.getElementById("kb-yard").toDataURL("image/png");'); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(u.split(',')[1], 'base64')); console.log(n); };
  const size = (w, h) => page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const put = async (d, u, c, p) => { await py(book(d, u, c, p)); await py('import sys\nkb = sys.modules["kotoba_batake"]\nw = [x for x in __import__("aqt").mw.app.topLevelWidgets() if type(x).__name__ == "GardenDialog" and x.isVisible()]\n[x.refresh() for x in w]\nresult = len(w)'); await sleep(1200); };
  const sky = (h, w) => js(`GardenSky.set("mode", "fixed"); GardenSky.set("fixedHour", ${h}); GardenSky.set("weather", "${w || 'sunny'}"); ["kb-toast", "kb-say"].forEach((i) => { const t = document.getElementById(i); if (t) t.hidden = true; }); return 1;`);
  await size(1440, 960); await sky(10); await js('GardenPrefs.set("kb-main-scene", "village"); return 1;'); await sleep(900);
  await shot('01_moi'); await js('GardenVillage.open(); return 1;'); await sleep(500); await shot('02_bang_moi'); await js('GardenVillage.close(); return 1;');
  await put(['hashi', 'funsui', 'buranko'], ['funsui'], 'panya', 4); await sleep(500); await shot('03_dang_xay');
  await js('GardenVillage.open(); return 1;'); await sleep(400); await shot('04_bang_dang_xay'); await js('document.getElementById("kb-vil-more").click(); return 1;'); await sleep(300); await shot('05_bang_doi'); await js('GardenVillage.close(); return 1;');
  const V = ['hashi', 'funsui', 'fune', 'panya', 'tokei', 'tosho'], H = ['buranko', 'ido', 'onshitsu', 'ki', 'fusha', 'tenmon'];
  await put(V.concat(H), V.concat(H), '', 0); await js('Garden._data().vil.show = []; return 1;');
  for (const sc of ['village', 'hill']) { await js(`GardenPrefs.set("kb-main-scene", "${sc}"); return 1;`); for (const [h, w] of [[10, 'sunny'], [17.7, 'sunny'], [21, 'sunny'], [14, 'snow'], [13, 'rain']]) { await sky(h, w); await sleep(900); await canvas(`06_${sc}_${h}_${w}`); } }
  await sky(10); await sleep(500); await js('window._g = GardenUI.glob; GardenUI.glob = (k) => (k === "scene" ? "large" : window._g(k)); return 1;'); await sleep(900); await shot('07_lon');
  await js('GardenUI.glob = window._g; GardenVillage.hit("tokei", { clientX: 700, clientY: 200 }); return 1;'); await sleep(300); await shot('08_the'); await js('GardenVillage.closeCard(); GardenVillage.open(); return 1;'); await sleep(400); await shot('09_bang_du'); await js('GardenVillage.close(); return 1;');
  for (const [w, h] of [[1920, 1040], [1024, 700], [620, 700]]) { await size(w, h); await sleep(800); await js('GardenVillage.open(); return 1;'); await sleep(300); await shot('10_co_' + w); await js('GardenVillage.close(); return 1;'); }
  process.exit(0);
})().catch((e) => { console.error('HỎNG', e); process.exit(1); });
