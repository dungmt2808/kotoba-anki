// Ảnh 1.38.0: nhà hai tầng — 4 kiểu nhà, ngày / tối, cỡ Vừa (từng tầng) / Lớn (cả hai), xây dở, tab Xây nhà, nhà ngoài sân, ảnh chụp.
// Chạy: KB_SCRIPTS=shots_138.js run_ui.sh ADDON SHOTS
const fs = require('fs'), path = require('path'); const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_shots_138'; fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
async function py(code) { const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code }); const j = await r.json(); if (j.err) throw new Error(j.err); return j.r; }
const KB = 'import sys\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\ncore = kb.core\nfrom aqt import mw\n';
(async () => {
  console.log(await py(KB + `kb.save_config(show_tooltips=False, sound=False, music=False, season_event=False)
d = st.load(); d["coins"] = 300000; st.save(d)
for _ in range(7):
    try: st.build()
    except Exception: break
st.open_rooms()
for r in core.UP_ROOMS: st.open_upper(r["id"])
for s in ("minka", "teahouse", "castle"):
    try: st.buy_style(s)
    except Exception as e: print(e)
try: st.use_style("classic")
except Exception as e: print(e)
bad = []
def put(scene, items):
    for iid, x, y in items:
        try:
            st.buy(iid)
        except Exception as e: bad.append((iid, str(e)))
        try: st.place(scene, iid, x, y)
        except Exception as e: bad.append((iid, scene, x, y, str(e)))
put("kitchen", [("shokkidana", 0, 0), ("remvai", 4, 0), ("reizouko", 0, 1), ("nagashi", 1, 1), ("lonuong", 4, 1), ("tubanh", 7, 1), ("shokutaku", 3, 3), ("yasaikago", 8, 3)])
put("room", [("kecay", 0, 0), ("clock", 3, 0), ("bando", 7, 0), ("losuoi", 4, 1), ("maytinh", 7, 1), ("rug", 4, 2), ("kotatsu", 4, 3), ("plant", 9, 3)])
put("bedroom", [("hoshizora", 0, 0), ("beddo", 0, 1), ("nightlamp", 2, 1), ("tansu", 4, 1), ("kyodai", 6, 1), ("dakimakura", 7, 3)])
put("parlor", [("ukiyoe", 3, 0), ("byobu", 0, 1), ("koto", 3, 1), ("tetsubin", 6, 1), ("ikebana", 8, 1), ("irori", 3, 3), ("andon", 8, 3)])
put("library", [("kakejiku", 1, 0), ("painting", 7, 0), ("tusach", 0, 1), ("shelf", 2, 1), ("desk", 4, 1), ("aquarium", 7, 1), ("gheluoi", 3, 3), ("lamp", 9, 3)])
put("attic", [("furin", 1, 0), ("kinhthien", 4, 1), ("futon", 5, 3), ("thubong", 2, 2), ("caymeo", 0, 1), ("daruma", 8, 1)])
kb.open_garden(); result = repr(bad)`)); await sleep(3000);
  let page = null;
  for (let k = 0; k < 40 && !page; k++) { for (const i of (await pages(CDP)).filter((x) => !['top toolbar', 'bottom toolbar', 'main webview'].includes(x.title))) { const p = await Page.open(i.webSocketDebuggerUrl); if (await p.eval('typeof GardenHome !== "undefined"').catch(() => false)) { page = p; break; } p.close(); } await sleep(300); }
  const js = (e) => page.eval('(() => { ' + e + ' })()');
  const shot = async (n) => { const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(r.data, 'base64')); console.log(n); };
  const size = (w, h) => page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const canvas = async (n) => { const u = await js('return document.getElementById("kb-yard").toDataURL("image/png");'); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(u.split(',')[1], 'base64')); console.log(n); };
  await size(1440, 960);
  await js('GardenSky.set("mode", "fixed"); GardenSky.set("fixedHour", 10); GardenSky.set("weather", "sunny"); ["kb-toast", "kb-say"].forEach((i) => { const t = document.getElementById(i); if (t) t.hidden = true; }); GardenPrefs.set("kb-main-scene", "house"); return 1;'); await sleep(900);
  await shot('vua_tang1'); await js('GardenHome.cycleMain(1); return 1;'); await sleep(300); await canvas('vua_truot'); await sleep(700); await shot('vua_tang2');
  await js('window._g = GardenUI.glob; GardenUI.glob = (k) => (k === "scene" ? "large" : window._g(k)); return 1;'); await sleep(900); await shot('lon_ngay');
  for (const s of ['minka', 'teahouse', 'castle', 'classic']) { await js(`Garden._data().wallet.home.style = "${s}"; return 1;`); await sleep(500); await canvas('lon_' + s); }
  await js('GardenSky.set("fixedHour", 22); return 1;'); await sleep(800); await canvas('lon_toi');
  await js('GardenSky.set("fixedHour", 15); GardenSky.set("weather", "snow"); return 1;'); await sleep(800); await canvas('lon_tuyet');
  await js('GardenSky.set("weather", "sunny"); GardenSky.set("fixedHour", 10); Garden._data().wallet.home.rooms = ["kitchen", "bedroom", "library"]; return 1;'); await sleep(600); await canvas('lon_xay_do');
  await js('Garden._data().wallet.home.rooms = ["kitchen", "bedroom", "parlor", "library", "attic"]; GardenPrefs.set("kb-main-scene", "yard"); return 1;'); await sleep(600);
  for (const [s, h] of [['classic', 10], ['minka', 10], ['teahouse', 10], ['castle', 21], ['classic', 21], ['minka', 21], ['teahouse', 21]]) { await js(`Garden._data().wallet.home.style = "${s}"; GardenSky.set("fixedHour", ${h}); return 1;`); await sleep(500); await canvas('san_' + s + '_' + h); }
  await js('Garden._data().wallet.home.style = "classic"; GardenSky.set("fixedHour", 10); GardenUI.glob = window._g; GardenHome.open("attic"); return 1;'); await sleep(900);
  await js('document.querySelector(".kb-h-tab[data-tab=build]").click(); return 1;'); await sleep(700); await shot('bang_nha'); await js('const l = document.getElementById("kb-h-list"), c = l.querySelector("[data-up]"); l.scrollTop = c.offsetTop - l.offsetTop - 60; return 1;'); await sleep(400); await shot('bang_tang2');
  await size(1024, 700); await sleep(900); await shot('bang_1024'); await size(1440, 960);
  await js('document.getElementById("kb-h-exit").click(); GardenPrefs.set("kb-main-scene", "house"); return 1;');
  for (const [w, h] of [[1920, 1040], [1600, 950], [1280, 900], [1024, 700]]) for (const big of ['normal', 'large']) {
    await js('GardenUI.glob = (k) => (k === "scene" ? "' + big + '" : window._g(k)); GardenHome.showMain("room"); return 1;'); await size(w, h); await sleep(700); await shot('co_' + w + '_' + big);
  }
  await size(1440, 960);
  const ph = await js('const o = {}; [["l", "house"], ["wall", "house"], ["s", "attic"]].forEach(([s, sc]) => { o[s + "_" + sc] = GardenHome._photoCanvas(s, sc).toDataURL("image/png"); }); return JSON.stringify(o);').catch((e) => { console.log('ảnh chụp: ' + e); return '{}'; });
  Object.entries(JSON.parse(ph)).forEach(([k, u]) => { fs.writeFileSync(path.join(SHOTS, 'anh_' + k + '.png'), Buffer.from(u.split(',')[1], 'base64')); });
  console.log('KẾT QUẢ: xong'); process.exit(0);
})().catch((e) => { console.log('LỖI: ' + (e.stack || e)); process.exit(1); });
