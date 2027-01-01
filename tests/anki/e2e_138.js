// 1.38.0 trong Anki thật: tầng 2 của nhà.
//   1. tab Xây nhà → Tầng 2: chưa mở rộng nhà thì khoá; bấm chuột thật: hỏi trước khi trả xu, bấm đúp không trả hai lần, xây xong vào đúng gian
//   2. bày đồ + tường / sàn từng gian bằng lệnh của trang; Trang trí thử; đóng / mở vườn còn nguyên
//   3. màn chính cỡ Vừa: ◂ ▸ có chặng "Tầng 2", máy quay trượt, ⚙ Chuyển cảnh Tắt thì nhảy ngay; cỡ Lớn thấy cả hai tầng
//   4. bấm trúng thú ở tầng 2 (chuột thật) → đúng con; StackChan ở tầng 2: nhãn, "Đến xem ▸", "Gọi về đây"
//   5. ảnh chụp cao gấp đôi; cảnh tối / mưa / tuyết / 4 kiểu nhà × 6 cách xây × 8 cỡ cửa sổ không lỗi, không tràn; thời gian vẽ
//   6. nhà ngoài sân đổi theo gian đã xây
// Chạy: KB_SCRIPTS=e2e_138.js run_ui.sh ADDON SHOTS (cần ANKI_PY)
const fs = require('fs'), path = require('path'); const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_shots_e2e138'; fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
async function py(code) { const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code }); const j = await r.json(); if (j.err) throw new Error(j.err); return j.r; }
const KB = 'import sys, json\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\ncore = kb.core\nd = kb._dialog\nfrom aqt import mw\n';
let page, pass = 0, total = 0;
const js = (e) => page.eval('(() => { ' + e + ' })()');
const ok = (c, m) => { total++; if (c) pass++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };
const waitFor = async (e, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { try { const v = await js(e); if (v) return v; } catch (x) { } await sleep(100); } return false; };
const shot = async (n) => { const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(r.data, 'base64')); };
const size = async (w, h) => { await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(450); };
const click = async (x, y, n = 1) => { for (let k = 1; k <= n; k++) for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: k }); };
const clickEl = async (sel, n) => { const p = await js(`const e = ${sel}; if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`); if (!p) return false; await sleep(120); const q = await js(`const r = ${sel}.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`); await click(q[0], q[1], n); return true; };
async function open() {
  await py(KB + 'kb.open_garden(); result = 1'); await sleep(1500); page = null;
  for (let k = 0; k < 60 && !page; k++) { for (const i of (await pages(CDP)).filter((x) => !['top toolbar', 'bottom toolbar', 'main webview'].includes(x.title))) { const p = await Page.open(i.webSocketDebuggerUrl); if (await Promise.race([p.eval('typeof GardenHome !== "undefined" && !!Garden._data()').catch(() => false), sleep(1500).then(() => false)])) { page = p; break; } p.close(); } await sleep(250); }
  await js('window._errs = []; window.addEventListener("error", (e) => window._errs.push(e.message)); return 1;'); await sleep(600);
}
const coins = () => py(KB + 'result = st.load()["coins"]');
const home = () => py(KB + 'h = st.load()["home"]\nresult = {"rooms": h["rooms"], "parlor": h.get("parlor"), "library": h.get("library"), "attic": h.get("attic")}');
const fl = () => js('const f = GardenHome._floor(); return { floor: f.floor, split: f.split, cam: f.cam, nav: f.nav.filter((x) => x !== "village" && x !== "hill"), cur: f.cur, S: f.view && f.view.S };');
const label = () => js('return document.querySelector("#kb-yard-nav").innerText.replace(/\\s+/g, " ").trim();');
const send = (c) => py(KB + `d._dispatch(${JSON.stringify(c)})\nresult = 1`);
const buildTab = async () => { await js('GardenHome.open("room"); document.querySelector(".kb-h-tab[data-tab=build]").click(); return 1;'); await sleep(350); };
const UPB = (id) => `document.querySelector('[data-up="${id}"] button')`;

(async () => {
  await py(KB + `kb.save_config(show_tooltips=False, sound=False, music=False, season_event=False)
kb.ASK_TEST_OFF = False
kb.LIFE_TEST_OFF = False
data = st.load(); data["coins"] = 60000; st.save(data)
for _ in range(9):
    try: st.build()
    except Exception: break
result = 1`);
  await open(); await size(1280, 900);

  console.log('== 1. xây');
  await buildTab();
  ok(await js(`return document.querySelectorAll("[data-up]").length === 3 && [...document.querySelectorAll("[data-up] button")].every((b) => b.disabled) && /Mở rộng nhà trước/.test(document.getElementById("kb-h-list").innerText);`), 'chưa mở rộng nhà: 3 thẻ hiện giá, nút khoá, có câu nhắc');
  await send('home:nha:up:attic'); ok(!(await home()).rooms.length, 'gửi lệnh thẳng cũng không xây được');
  await send('home:nha:open'); await sleep(700); await buildTab(); const c0 = await coins();
  await clickEl(UPB('attic'), 2); await sleep(500);
  ok(await js('const a = document.getElementById("kb-ask"); return !!a && !a.hidden && /Gác mái/.test(a.innerText) && /5\\.000/.test(a.innerText);') && (await coins()) === c0, 'bấm đúp "Xây": chỉ mở hộp hỏi, chưa trả xu'); await shot('01_hoi');
  await js('document.querySelector("#kb-ask .kb-ask-no").click(); return 1;'); await sleep(300); ok((await coins()) === c0 && !(await home()).rooms.includes('attic'), 'Huỷ: không mất xu');
  await clickEl(UPB('attic')); await sleep(450); await clickEl('document.querySelector("#kb-ask .kb-ask-btns button:last-child")', 2);
  ok(await waitFor('return (Garden._data().wallet.home.rooms || []).includes("attic");') && (await coins()) === c0 - 5000, 'bấm đúp "Xây" trong hộp: xây một lần, trừ đúng 5.000 xu'); await sleep(500);
  ok(await js('return document.querySelector(".kb-h-scene.is-on").textContent === "Gác mái" && /Đang ở Gác mái/.test(document.querySelector("[data-up=attic]").innerText);'), 'xây xong vào luôn Gác mái'); await shot('02_gac_mai');
  await send('home:nha:up:attic'); ok((await coins()) === c0 - 5000, 'gửi lại lệnh: không trừ xu');
  await send('home:nha:up:parlor'); await send('home:nha:up:library'); await sleep(600);
  ok((await coins()) === c0 - 12000 && (await home()).rooms.join() === 'kitchen,bedroom,parlor,library,attic', 'đủ ba gian: 12.000 xu');

  console.log('== 2. bày đồ');
  const put = await py(KB + `data = st.load(); data["coins"] = 90000; st.save(data)
for iid in ("kinhthien", "futon", "irori", "andon", "tusach", "desk", "painting", "clock", "daruma"): d._dispatch("home:buy:" + iid)
for c in ("attic:kinhthien:4:1", "attic:futon:5:3", "attic:clock:1:0", "parlor:irori:3:3", "parlor:andon:8:3", "library:tusach:0:1", "library:desk:5:1", "library:painting:7:0", "attic:daruma:4:0", "library:daruma:10:2"): d._dispatch("home:place:" + c)
d._dispatch("home:move:attic:1:2:3")
d._dispatch("home:decor:buy:w_go"); d._dispatch("home:decor:use:attic:wall:w_go"); d._dispatch("home:decor:use:parlor:floor:f_hkitchen")
result = 1`); await sleep(800);
  const h1 = await home(); const at = (r) => h1[r].map((e) => e.id + '@' + e.x + ',' + e.y).sort().join(' ');
  ok(put === 1 && at('attic') === 'clock@1,0 futon@2,3 kinhthien@4,1' && at('parlor') === 'andon@8,3 irori@3,3' && at('library') === 'desk@5,1 painting@7,0 tusach@0,1', 'đặt / chuyển đồ ở ba gian; ngoài lưới và trước cửa trời bị từ chối');
  ok(await js('const u = Garden._data().wallet.more_view || {}, t = JSON.stringify(Garden._data().wallet); return /"attic":\\{"wall":"w_go"/.test(t) && /"parlor":\\{"floor":"f_hkitchen"/.test(t);'), 'giấy dán tường Gác mái, sàn Phòng khách: trang nhận đúng');
  await js('GardenHome.open("attic"); return 1;'); await sleep(500);
  const t0 = await js('document.getElementById("kb-h-try").click(); return 1;').catch(() => 0); await sleep(700);
  ok(t0 === 1 && await js('return document.getElementById("kb-h-try").getAttribute("aria-pressed") === "true" && document.querySelector(".kb-h-scene.is-on").textContent === "Gác mái";'), 'Trang trí thử mở được ở Gác mái'); await js('document.getElementById("kb-h-try").click(); return 1;'); await sleep(400);
  await py(KB + 'd.close(); result = 1'); await sleep(1400); await open(); await size(1280, 900);
  const h2 = await home(); ok(JSON.stringify(h2) === JSON.stringify(h1) && await js('return Garden._data().wallet.home.attic.length === 3;'), 'đóng / mở cửa sổ vườn: còn nguyên');

  console.log('== 3. màn chính');
  await js('GardenSky.set("mode", "fixed"); GardenSky.set("fixedHour", 10); GardenSky.set("weather", "sunny"); GardenPrefs.set("kb-main-scene", "house"); return 1;'); await sleep(700);
  let f = await fl(); ok(f.split && f.nav.join() === 'yard,house,house2' && /Trong nhà · 2\/[34]/.test(await label()), 'cỡ Vừa: ◂ ▸ có 3 chặng — ' + (await label()));
  await clickEl('document.querySelector("#kb-yard-nav button:last-of-type")');
  const cams = []; for (let k = 0; k < 14; k++) { cams.push((await fl()).cam); await sleep(50); }
  f = await fl(); ok(f.cur === 'house2' && /Tầng 2 · 3\/[34]/.test(await label()) && cams.some((c) => c > 0.02 && c < 0.98) && cams.every((c, i) => !i || c >= cams[i - 1]) && f.cam === 1, 'bấm ▸: trượt lên tầng 2 (' + cams.map((c) => c.toFixed(2)).join(' ') + ')'); await shot('03_tang2');
  await js('GardenHome.cycleMain(1); return 1;'); await sleep(900); if ((await fl()).cur === 'village') { await js('GardenHome.cycleMain(1); return 1;'); await sleep(900); }
  ok((await fl()).cur === 'yard', '▸ nữa: ra sân (1.39: qua Làng)'); await js('GardenHome.cycleMain(-1); if (GardenHome.mainScene() === "village") { GardenHome.cycleMain(-1); } return 1;'); await sleep(900); f = await fl(); ok(f.cur === 'house2' && f.cam === 1, '◂ từ sân: vào thẳng tầng 2');
  await js('GardenUI.setGlob("trans", "off"); GardenHome.cycleMain(-1); return 1;'); await sleep(60); f = await fl(); ok(f.cur === 'house' && f.cam === 0, '⚙ Chuyển cảnh Tắt: nhảy ngay'); await js('GardenUI.setGlob("trans", "on"); return 1;');
  await js('GardenUI.setGlob("scene", "large"); return 1;'); await size(1440, 980); await sleep(600); f = await fl();
  ok(!f.split && f.nav.join() === 'yard,house' && f.S >= 2 && await js('const v = GardenHome._floor().view; return v.oy >= 88;'), 'cỡ Lớn: thấy cả hai tầng (×' + f.S + '), ◂ ▸ về 2 chặng'); await shot('04_lon');
  await size(1280, 900);

  console.log('== 4. thú, StackChan');
  await py(KB + `data = st.load(); data["coins"] = 90000; st.save(data)
for p in ("shiba", "neko"): d._dispatch("home:pet:buy:" + p)
for p in ("shiba", "neko"): d._dispatch("home:pet:move:" + p + ":room")
d.refresh()
result = 1`); await sleep(900); const npet = await js('return ((Garden._data().wallet.more_view || {}).pets || []).length;');
  await js('GardenUI.setGlob("scene", "normal"); GardenHome.showMain("attic"); return 1;'); await sleep(900); f = await fl(); ok(f.cur === 'house2', 'showMain("attic"): mở đúng tầng 2');
  const hit = await waitFor('const w = GardenPets.where("house").find((p) => p.x >= 1000); return w ? 1 : 0;', 1500);
  let got = 0, tries = 0;
  for (let k = 0; k < 400 && !got; k++) {
    // đưa đồng hồ thú chạy nhanh tới khi có con lên tầng 2
    await js('const d = Garden._data(); for (let i = 0; i < 600; i++) { window._pt = (window._pt || Date.now()) + 200; GardenPets.place(d, "house", window._pt, GardenSky.state(), null); } return 1;');
    const p = await js('const w = GardenPets.where("house").find((p) => p.x >= 1000); if (!w) return null; const v = GardenHome._floor().view, r = document.getElementById("kb-yard").getBoundingClientRect(); return { id: w.id, x: r.left + (v.ox + w.x - 1000) * v.S, y: r.top + (v.oy - 88 + w.y - 5) * v.S, out: [w.x, w.y] };');
    if (!p) continue;
    // 1.39.1: thú đang đi sau thẻ "Hôm nay" thì cú bấm trúng thẻ (mở Lịch hoa) → đợi nó đi ra, đừng tính là trượt
    if (!(await js(`const e = document.elementFromPoint(${p.x}, ${p.y}); return !!e && e.id === "kb-yard";`))) { await js('window._pt = (window._pt || Date.now()) + 20000; return 1;'); continue; }
    tries++; await js('window._pt = undefined; return 1;'); await click(p.x, p.y); await sleep(250);
    const card = await js('const c = document.getElementById("kb-scene-card"); return c && !c.hidden ? c.innerText : "";'); const nm = { shiba: /Shiba/i, neko: /Mèo/i }[p.id]; if (nm && nm.test(card)) got = p.id + ' — ' + card.split('\n')[0]; if (tries > 25) break;
  }
  ok(npet >= 2 && got, 'bấm trúng thú ở tầng 2: ' + got + (hit ? '' : '')); await shot('05_thu');
  await js('GardenLife._force("tenmado", "attic"); return 1;'); await sleep(1200); await js('for (let i = 0; i < 6; i++) GardenLife._snap(); return 1;'); await sleep(700);
  const a = await js('return GardenLife._actor();'); ok(a && a.loc === 'attic' && a.x >= 1312, 'StackChan ngắm sao ở Gác mái (' + JSON.stringify(a && [a.loc, Math.round(a.x), Math.round(a.y)]) + ')');
  const chipT = () => js('GardenLife.sync(); return document.querySelector("#kb-life-chip .kb-life-chip-t").textContent;');
  const u1 = await chipT(); await js('GardenHome.showMain("room"); return 1;'); await sleep(800); const u2 = await chipT(); ok(u1 === 'Ngắm sao trên gác' && u2 === 'ở tầng 2', 'nhãn: ở tầng 2 → "' + u1 + '", đang xem tầng 1 → "' + u2 + '"');
  await js('document.getElementById("kb-life-chip").click(); return 1;'); await sleep(300); const b0 = await js('return [...document.querySelectorAll("#kb-life-card button")].map((b) => b.textContent);');
  await js('[...document.querySelectorAll("#kb-life-card button")].find((b) => /Đến xem/.test(b.textContent)).click(); return 1;'); await sleep(900); ok((await fl()).cur === 'house2', '"Đến xem ▸" mở tầng 2 (' + b0.join(' · ') + ')');
  await sleep(2200); ok(await js('return GardenLife._actor().seen >= 1.5;') && await py(KB + 'result = "tenmado" in json.dumps(mw.col.get_config("kotoba_batake_life", {}))'), 'thấy trên tầng 2: ghi vào Sổ sinh hoạt'); await shot('06_stackchan');
  await js('GardenLife._force(null); GardenHome.showMain("room"); GardenLife.call("house"); return 1;'); await sleep(600); const inv = await js('return GardenLife._invite().rooms.join();'); ok(inv === 'room,kitchen,bedroom' || inv.split(',').every((r) => ['room', 'kitchen', 'bedroom'].includes(r)), '"Gọi về đây" khi xem tầng 1: gọi về tầng 1 (' + inv + ')');

  console.log('== 5. ảnh chụp, mọi kiểu');
  const ph = await js('const o = {}; for (const s of ["s", "l", "wall"]) { const c = GardenHome._photoCanvas(s, "house"); o[s] = [c.width, c.height]; } const a = GardenHome._photoCanvas("l", "attic"); o.a = [a.width, a.height]; return o;');
  ok(ph.l[1] > ph.l[0] * 0.38 && ph.wall[0] > 1000, 'ảnh cả nhà gồm hai tầng ' + JSON.stringify(ph));
  const bad = []; let worst = 0;
  for (const [w, hh] of [[1920, 1040], [1600, 950], [1440, 900], [1366, 768], [1280, 720], [1024, 700], [900, 700], [720, 560]]) {
    await size(w, hh);
    for (const big of ['normal', 'large']) {
      await js(`GardenUI.setGlob("scene", "${big}"); return 1;`);
      for (const ups of [[], ['attic'], ['parlor', 'library', 'attic']]) {
        const r = await js(`const hm = Garden._data().wallet.home; hm.rooms = ["kitchen", "bedroom"].concat(${JSON.stringify(ups)}); hm.style = ["classic", "minka", "teahouse", "castle"][Math.floor(Math.random() * 4)];
          const out = []; for (const sc of ["room"].concat(${JSON.stringify(ups)})) { GardenHome.showMain(sc); const t = performance.now(); GardenHome.drawMain ? GardenHome.drawMain() : 0; out.push(performance.now() - t); }
          const f = GardenHome._floor(), v = f.view; return { ms: Math.max(...out), nav: f.nav.filter((x) => x !== "village" && x !== "hill").length, split: f.split, S: v.S, ox: v.ox, sw: document.documentElement.scrollWidth, iw: innerWidth };`);
        worst = Math.max(worst, r.ms || 0);
        if (r.sw > r.iw) bad.push(`${w} ${big} tràn ${r.sw}`);
        if (r.S * 456 > w) bad.push(`${w} ${big} nhà rộng hơn cửa sổ`);
        if (ups.length && !r.split && r.S < 2) bad.push(`${w} ${big} cả hai tầng mà quá nhỏ`);
        if (!ups.length && r.nav !== 2) bad.push(`${w} ${big} nav ${r.nav}`);
      }
    }
    await js('const hm = Garden._data().wallet.home; hm.rooms = ["kitchen", "bedroom", "parlor", "library", "attic"]; GardenHome.open("library"); return 1;'); await sleep(300);
    const g = await js('const t = document.querySelector("#kb-home .kb-game-top"), b = document.getElementById("kb-home").getBoundingClientRect(), s = document.querySelector(".kb-h-scenes"); return { top: t.offsetHeight, over: document.documentElement.scrollWidth - innerWidth, rows: Math.round(s.offsetHeight / s.firstElementChild.offsetHeight), list: document.getElementById("kb-h-list").clientHeight };');
    if (g.over > 0 || g.rows > 2 || g.list < 100) bad.push(w + ' bảng Nhà ' + JSON.stringify(g)); if (w === 1024) await shot('07_bang_1024');
    await js('document.getElementById("kb-h-exit").click(); return 1;'); await sleep(200);
  }
  ok(!bad.length, '8 cỡ cửa sổ × Vừa / Lớn × 3 cách xây + bảng Nhà: vừa khung' + (bad.length ? ' — ' + bad.slice(0, 6).join('; ') : ''));
  await size(1440, 980); await js('GardenUI.setGlob("scene", "large"); GardenHome.showMain("room"); return 1;'); await sleep(500);
  const ms = {};
  for (const [hr, wt] of [[10, 'sunny'], [18, 'rain'], [22, 'sunny'], [22, 'snow'], [14, 'storm']]) for (const s of ['classic', 'minka', 'teahouse', 'castle']) { await js(`GardenSky.set("fixedHour", ${hr}); GardenSky.set("weather", "${wt}"); Garden._data().wallet.home.style = "${s}"; return 1;`); await sleep(160); }
  const perf = await js('const c = document.createElement("canvas"); c.width = 1400; c.height = 420; const x = c.getContext("2d"), t = performance.now(); for (let i = 0; i < 40; i++) { GardenHome._photoCanvas("s", "house"); } return (performance.now() - t) / 40;');
  ok(perf < 40, 'vẽ cả hai tầng: ' + perf.toFixed(1) + ' ms / lần'); void ms; void worst;

  console.log('== 6. nhà ngoài sân');
  await js('GardenSky.set("fixedHour", 12); GardenSky.set("weather", "sunny"); GardenHome.showMain("yard"); return 1;'); await sleep(400);
  const grab = (ups, s) => js(`const hm = Garden._data().wallet.home; hm.rooms = ["kitchen", "bedroom"].concat(${JSON.stringify(ups)}); hm.style = "${s}"; const c = GardenHome._photoCanvas("s", "yard"); return c.toDataURL();`);
  const diff = []; for (const s of ['classic', 'minka', 'teahouse']) { const im = []; for (const u of [[], ['parlor'], ['parlor', 'library'], ['parlor', 'library', 'attic']]) im.push(await grab(u, s)); if (new Set(im).size !== 4) diff.push(s); }
  ok(!diff.length, 'mái nhà thêm một cửa sổ cho mỗi gian đã xây (3 kiểu nhà)' + (diff.length ? ' — ' + diff : ''));
  const er = await js('return window._errs.join("|");'); ok(er === '', 'không lỗi JS' + (er ? ': ' + er : ''));
  console.log(`KẾT QUẢ: ${pass}/${total}`); process.exit(pass === total ? 0 : 1);
})().catch((e) => { console.log('LỖI: ' + (e.stack || e)); process.exit(1); });
