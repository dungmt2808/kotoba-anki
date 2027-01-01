// Ảnh 1.37.0: 26 món mới đặt trong nhà / ngoài sân + cửa hàng. Chạy: KB_SCRIPTS=shots_137_do.js run_ui.sh ADDON SHOTS
const fs = require('fs'), path = require('path'); const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_shots_137_do'; fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
async function py(code) { const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code }); const j = await r.json(); if (j.err) throw new Error(j.err); return j.r; }
const KB = 'import sys\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\ncore = kb.core\nfrom aqt import mw\n';
(async () => {
  console.log(await py(KB + `kb.save_config(show_tooltips=False, sound=False, music=False, season_event=False)
d = st.load(); d["coins"] = 300000; st.save(d)
for _ in range(7):
    try: st.build()
    except Exception: break
for z in core.ZONE_IDS:
    try: st.unlock_zone(z)
    except Exception: pass
try: st.open_rooms()
except Exception as e: print(e)
bad = []
for iid in core.DO_ITEMS:
    try: st.buy(iid)
    except Exception as e: bad.append((iid, str(e)))
def put(scene, items):
    for iid, x, y in items:
        try: st.place(scene, iid, x, y)
        except Exception as e: bad.append((iid, scene, x, y, str(e)))
put("room", [("kecay", 0, 0), ("bando", 7, 0), ("tusach", 0, 1), ("losuoi", 4, 1), ("maytinh", 7, 1), ("mayhat", 2, 2), ("caymeo", 9, 2), ("gheluoi", 7, 3)])
put("kitchen", [("remvai", 1, 0), ("lonuong", 1, 1), ("mayphe", 3, 1), ("tubanh", 5, 1)])
put("bedroom", [("chuongsao", 1, 0), ("kinhthien", 1, 1), ("thubong", 4, 2)])
put("yard", [("nhacay", 4, 0), ("coixay", 7, 0), ("giannho", 9, 0), ("leutrai", 12, 0), ("luatrai", 14, 1), ("vong", 4, 2), ("chuongtho", 7, 2), ("xekem", 10, 2), ("xedap", 13, 2)])
put("beach", [("hocat", 6, 1), ("cautruot", 9, 1), ("xekem", 12, 1)])
result = (bad, {s: len(st.load()["home"].get(s) or []) for s in ("room", "kitchen", "bedroom", "yard")}, core.YARD_COLS, core.YARD_ROWS, core.HOUSE_COLS)`));
  await py(KB + 'kb.open_garden(); result = 1'); await sleep(3000);
  let page = null;
  for (let k = 0; k < 40 && !page; k++) { for (const i of (await pages(CDP)).filter((x) => !['top toolbar', 'bottom toolbar', 'main webview'].includes(x.title))) { const p = await Page.open(i.webSocketDebuggerUrl); if (await p.eval('typeof GardenHome !== "undefined"').catch(() => false)) { page = p; break; } p.close(); } await sleep(300); }
  const js = (e) => page.eval('(() => { ' + e + ' })()');
  const shot = async (n) => { const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(r.data, 'base64')); console.log(n); };
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await js('GardenSky.set("mode", "fixed"); GardenSky.set("fixedHour", 10); GardenSky.set("weather", "sunny"); ["kb-toast", "kb-say"].forEach((i) => { const t = document.getElementById(i); if (t) t.hidden = true; }); return 1;');
  for (const s of ['yard', 'house']) for (const h of [10, 22]) {
    await js(`GardenSky.set("fixedHour", ${h}); GardenPrefs.set("kb-main-scene", "${s}"); return 1;`); await py(KB + 'kb._dialog.refresh(); result = 1'); await sleep(1600); await shot(s + '_' + h);
  }
  // StackChan làm việc với món mới (ép từng việc)
  for (const [act, sc, h] of [['hanmokku', 'yard', 13], ['takibi', 'yard', 20], ['usagi', 'yard', 16], ['pan', 'kitchen', 7], ['bouenkyou', 'bedroom', 21], ['ongaku', 'room', 16]]) {
    console.log(act, await js(`GardenSky.set("fixedHour", ${h}); GardenPrefs.set("kb-main-scene", "${sc === 'yard' ? 'yard' : 'house'}"); return JSON.stringify(GardenLife._candidates().filter((c) => c.id === "${act}")) + (GardenLife._force ? "force" : "");`));
    await py(KB + "kb._dialog.refresh(); result = 1"); await js(`GardenLife._force("${act}", "${sc}"); return 1;`); await sleep(1500); await js("GardenLife._snap(); return 1;"); await sleep(1500); await shot('viec_' + act);
  }
  await js("GardenHome.open(); return 1;").catch((e) => console.log(String(e))); await sleep(1200);
  for (const t of ['Trang trí sân', 'Nội thất']) { await js(`const b = [...document.querySelectorAll("#kb-home button, .kb-h-tab")].find((x) => x.textContent.trim() === "${t}"); if (b) { b.click(); } return !!b;`); await sleep(900); await shot('shop_' + (t === 'Nội thất' ? 'nha' : 'san')); }
  console.log('KẾT QUẢ: xong'); process.exit(0);
})().catch((e) => { console.log('LỖI: ' + (e.stack || e)); process.exit(1); });
