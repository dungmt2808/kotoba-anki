// Ảnh 1.37.0: bé trên khung thẻ ở nhiều cỡ cửa sổ, đồ đang mặc, giờ học. Chạy: KB_SCRIPTS=shots_137.js run_ui.sh ADDON SHOTS
const fs = require('fs'), path = require('path'); const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_shots_137'; fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
async function py(code) { const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code }); const j = await r.json(); if (j.err) throw new Error(j.err); return j.r; }
const KB = 'import sys\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\nfrom aqt import mw\n';
(async () => {
  await py(KB + 'kb.open_garden(); result = 1'); await sleep(2500);
  let page = null;
  for (let k = 0; k < 40 && !page; k++) { for (const i of (await pages(CDP)).filter((x) => !['top toolbar', 'bottom toolbar', 'main webview'].includes(x.title))) { const p = await Page.open(i.webSocketDebuggerUrl); if (await p.eval('typeof GardenBe !== "undefined"').catch(() => false)) { page = p; break; } p.close(); } await sleep(300); }
  const js = (e) => page.eval('(() => { ' + e + ' })()');
  const shot = async (n) => { const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(r.data, 'base64')); console.log(n); };
  const size = async (w, h) => { await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(500); };
  await size(1280, 860); await js('document.getElementById("kb-review").click()'); await sleep(2500);
  const hold = (act, t) => js(`const b = GardenBe._be(); b.auto(false); b.at(40); b.begin(${JSON.stringify(act)}); for (let i = 0; i < ${t} * 20; i++) { b.tick(0.05); b.draw(); } return JSON.stringify(b.state()) + document.getElementById("kb-be").style.cssText;`);
  console.log(await hold('doc', 2)); await shot('01_ngoi_1280');
  console.log(await hold('tuyet', 17.2)); await shot('02_tuyet_1280');
  await js('Garden.flip && 1'); await js('document.getElementById("kb-show").click()'); await sleep(900); await hold('dan', 2); await shot('03_mat_sau');
  for (const [w, h] of [[1024, 720], [1100, 760], [1600, 950], [900, 700]]) { await size(w, h); console.log(w, await hold('mochi', 1.9)); await shot('04_' + w); }
  await size(1280, 860);
  await js('document.getElementById("kb-pomo").click()'); await sleep(200); await shot('05_menu');
  await js('document.querySelector(".kb-pomo-item").click()'); await js('GardenBe._pomo().left = 700'); await sleep(900); await hold('bongbong', 7); await sleep(150); await shot('06_gio_hoc');
  await js('GardenBe._pomo().left = 0.05'); await sleep(1500); await shot('07_het_gio');
  await js('GardenBe._pomo().until = Date.now() + 90e3; 1'); await sleep(9000); await shot('08_nghi'); await sleep(14000); await shot('09_nghi');
  await js('GardenBe._pomo().until = Date.now() + 300; 1'); await sleep(1500); await shot('10_nghi_xong');
  console.log(await js('return JSON.stringify(GardenBe._be().state()) + JSON.stringify(GardenBe._pomo())'));
  console.log('KẾT QUẢ: xong'); process.exit(0);
})().catch((e) => { console.log('LỖI: ' + (e.stack || e)); process.exit(1); });
