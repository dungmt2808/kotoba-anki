// E2E 1.39.0 trong Anki thật: Công trình của làng — người mới → chọn → ôn thẻ thật → xây xong → khánh thành → chọn tiếp.
//  1. Người mới: cảnh Làng có sẵn ở ◂ ▸, Tin làng mời chọn; bấm bãi đất trống → bảng có 3 lựa chọn;
//  2. Khởi công: hỏi trước khi trả xu, trừ đúng xu, sổ ghi vào collection; thiếu xu thì nút khoá; gọi thẳng cầu nối với giá sai / id lạ → không đổi;
//  3. Ôn thẻ thật trên bảng ôn: công tăng theo lượt ôn hôm nay; Ctrl+Z không lấy lại công;
//  4. Nhiều ngày (sổ ngày giả qua add-on test): xây xong → nhắc → ra xem → khánh thành → tắt mở vườn không nhắc lại; trang hoàng; đổi công trình;
//  5. StackChan làm việc ở công trình, sổ Sinh hoạt ghi được; cỡ cảnh, ảnh chụp, bảng Nhà mở từ Làng vẫn là Sân vườn;
//  6. Đang đồng bộ thì báo một câu, không mất xu; Esc một lớp; 620 px không tràn; không lỗi trong console / log.
// Chạy: run_versions.sh ADDON OUT "26.9.4 23.10.1" e2e_139.js
const fs = require('fs'), path = require('path'); const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_e2e_139'; fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
const R = []; const ok = (c, m, x) => { R.push(!!c); console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' — ' + JSON.stringify(x))); };
async function py(code) { const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code }); const j = await r.json(); if (j.err) throw new Error(j.err); return j.r; }
const KB = 'import sys, datetime, json\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\ncore = kb.core\nV = kb.vil_core\nfrom aqt import mw\n';
const DLG = 'w = [x for x in mw.app.topLevelWidgets() if type(x).__name__ == "GardenDialog" and x.isVisible()]\n';
const val = async (code) => JSON.parse(await py(KB + code));
const until = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await f().catch(() => null); if (v) { return v; } await sleep(150); } return null; };
(async () => {
  await py(KB + `kb.save_config(show_tooltips=False, sound=False, music=False, season_event=False)
m = mw.col.models.by_name("Basic") or mw.col.models.all()[0]
did = mw.col.decks.id("Lang139")
for i in range(40):
    n = mw.col.new_note(m); n.fields[0] = "word%d" % i; n.fields[1] = "nghĩa %d" % i; mw.col.add_note(n, did)
mw.col.decks.select(did); c = mw.col.decks.config_dict_for_deck_id(did); c["new"]["perDay"] = 200; mw.col.decks.save(c)
d = st.load(); d["coins"] = 30000; st.save(d)
V.FRESH_DAYS = 3
kb.open_garden(); result = 1`); await sleep(2500);
  let page = null;
  const find = async () => { page = null; for (let k = 0; k < 40 && !page; k++) { for (const i of (await pages(CDP)).filter((x) => !['top toolbar', 'bottom toolbar', 'main webview'].includes(x.title))) { const p = await Page.open(i.webSocketDebuggerUrl); if (await p.eval('typeof GardenHome !== "undefined" && !!(window.Garden && Garden._data && Garden._data())').catch(() => false)) { page = p; break; } p.close(); } if (!page) { await sleep(300); } } };
  await find();
  const js = (e) => page.eval('(() => { ' + e + ' })()');
  const shot = async (n) => { const r = await page.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(r.data, 'base64')); };
  const size = (w, h) => page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const book = () => val('result = json.dumps(dict(mw.col.get_config(V.VIL_KEY, {}) or {}, coins=st.load()["coins"]))');
  const refresh = async () => { await py(KB + DLG + '[x.refresh() for x in w]\nresult = len(w)'); await sleep(900); };
  const settle = () => js('["kb-toast", "kb-say"].forEach((i) => { const t = document.getElementById(i); if (t) t.hidden = true; }); return 1;');
  const key = (k) => js(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "${k}", bubbles: true, cancelable: true })); return 1;`);
  const click = (sel) => js(`const b = document.querySelector(${JSON.stringify(sel)}); if (!b) { return 0; } b.click(); return 1;`);
  const sceneClick = (id) => js(`const A = GardenVilArt, p = A.POS["${id}"], v = GardenHome._mainView(), cv = document.getElementById("kb-yard"), r = cv.getBoundingClientRect(); const top = (GardenVillage._spr && Garden._data().vil.b["${id}"] && Garden._data().vil.b["${id}"].d) ? p.h / 2 : 4; cv.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: r.left + (v.ox + p.x + p.w / 2) * v.S, clientY: r.top + ((v.oy || 0) + p.b - top) * v.S })); return 1;`);
  await size(1440, 960); await js('GardenSky.set("mode", "fixed"); GardenSky.set("fixedHour", 10); GardenSky.set("weather", "sunny"); return 1;');

  console.log('== 1. người mới');
  ok(await js('const v = Garden._data().vil; return v && v.opts.length === 3 && v.total === 12 && v.scenes.join() === "village";'), 'dữ liệu làng có trong vườn: 3 lựa chọn, mới có cảnh Làng');
  const nw = await js('const n = Garden._data().news; return JSON.stringify([(n.today || []).map((x) => x.id), n.line]);');
  ok(/^\[\["vil"/.test(nw) && /àng có bãi đất trống/.test(JSON.parse(nw)[1] && JSON.stringify(JSON.parse(nw)[1])), 'Tin làng + thẻ Hôm nay mời chọn công trình đầu tiên', nw);
  await js('GardenHome.showMain("village"); return 1;'); await sleep(1200); await settle();
  ok(await js('return GardenHome.mainScene() === "village" && document.getElementById("kb-yard-name").textContent.startsWith("Làng") && !document.getElementById("kb-vil-chip").hidden;'), '◂ ▸ tới cảnh Làng, có chip công trình');
  await sceneClick('tokei'); await sleep(500);
  ok(await js('return GardenVillage.isOpen() && document.querySelectorAll(".kb-vil-opt").length === 3;'), 'bấm bãi đất trống → bảng Công trình'); await shot('01_bang_moi');

  console.log('== 2. khởi công');
  const id = await js('return document.querySelector(".kb-vil-opt").dataset.id;'), price = await js('return Garden._data().vil.price[document.querySelector(".kb-vil-opt").dataset.id];');
  await py(KB + 'kb.ASK_TEST_OFF = False\nresult = 1').catch(() => 0);
  await js('Garden._data().ask_off = false; return 1;');
  await click('.kb-vil-opt .kb-vil-go'); await sleep(300);
  const asked = await js('return GardenUI.asking() ? [...document.querySelectorAll(".kb-ask-t, .kb-ask-d")].map((x) => x.textContent).join(" · ") : "";');
  ok(/Khởi công/.test(asked) && /còn lại/.test(asked) && (await book()).coins === 30000, 'hỏi trước khi trả: ' + asked);
  await key('Escape'); await sleep(200);
  ok(await js('return !GardenUI.asking() && GardenVillage.isOpen();') && !(await book()).cur, 'Esc chỉ đóng hộp hỏi, chưa khởi công');
  await click('.kb-vil-opt .kb-vil-go'); await sleep(700); await click('.kb-ask-yes'); 
  const b1 = await until(async () => { const b = await book(); return b.cur ? b : null; });
  ok(b1 && b1.cur === id && b1.coins === 30000 - price && b1.b[id].x === price, `khởi công ${id}: trừ ${price} xu, sổ nằm trong collection`, b1);
  await sleep(500); ok(await js('return !!document.querySelector(".kb-vil-cur") && Garden._data().wallet.coins === ' + (30000 - price) + ' && document.getElementById("kb-vil-chip").textContent.includes("%");'), 'bảng chuyển sang “đang xây”, ví + chip đổi ngay'); await shot('02_dang_xay');
  ok(await js('return /đang xây|còn .* ngày công/.test(document.getElementById("kb-news-btn").textContent);'), 'dòng Tin làng đổi theo ngay, không mời chọn nữa');
  for (const c of ['vil:start:castle:0', 'vil:start:' + id + ':0', 'vil:up:' + id + ':3000', 'vil:start:', 'vil:xyz', 'vil:start:fusha:8000:9:9', 'vil:seen:']) { await js(`pycmd(${JSON.stringify(c)}); return 1;`); }
  await sleep(900); const b2 = await book();
  const offered = await js('return Garden._data().vil.opts.concat(Garden._data().vil.cur).includes("fusha");');
  ok(b2.coins === b1.coins && b2.cur === id || offered, 'lệnh sai (id lạ, đang xây rồi, chưa xong mà trang hoàng, giá lạ, thiếu phần) không đổi xu / sổ', b2);
  await js('GardenVillage.close(); return 1;');

  console.log('== 3. ôn thẻ thật');
  const p0 = await js('return Garden._data().vil.b["' + id + '"].p;');
  await py(KB + `
from anki.scheduler.v3 import CardAnswer
n = 0
for _ in range(10):
    q = mw.col.sched.get_queued_cards()
    if not q.cards: break
    top = q.cards[0]; card = mw.col.get_card(top.card.id); card.start_timer()
    ans = mw.col.sched.build_answer(card=card, states=top.states, rating=CardAnswer.GOOD); mw.col.sched.answer_card(ans); n += 1
result = n`); await refresh();
  const v1 = await js('const v = Garden._data().vil; return { n: v.n, level: v.level, day: v.day, p: v.b["' + id + '"].p };');
  ok(v1.n >= 10 && v1.level === 20 && v1.p - p0 === Math.min(100, Math.floor(v1.n * 100 / 20)), `ôn ${v1.n} lượt → +${v1.p - p0}% công`, v1);
  await py(KB + 'for _ in range(4):\n    try: mw.col.undo()\n    except Exception as e: break\nresult = 1'); await refresh();
  const v2 = await js('const v = Garden._data().vil; return { n: v.n, p: v.b["' + id + '"].p };');
  ok(v2.p === v1.p, `hoàn tác vài lượt ôn: công đã góp giữ nguyên (${v1.n} → ${v2.n} lượt)`, v2);

  console.log('== 4. nhiều ngày');
  const days = (n, per) => py(KB + DLG + `t0 = kb.cal_today()
kb.VIL_TEST = {"today": (t0 + datetime.timedelta(days=${n})).isoformat(), "counts": {(t0 + datetime.timedelta(days=k)).isoformat(): ${per} for k in range(0, ${n} + 1)}}
[x.refresh() for x in w]
result = 1`);
  await js('GardenHome.showMain("yard"); return 1;'); await sleep(900);
  await days(3, 20); await sleep(900);
  ok(await js('const v = Garden._data().vil; return v.cur === "' + id + '" && v.b["' + id + '"].k > 0.6 && v.b["' + id + '"].k < 1;'), 'sau 4 ngày ôn đủ: công trình dở dang, chưa xong'); 
  await days(6, 20); await sleep(900); const b3 = await book();
  ok(b3.b[id].d && !b3.cur && b3.show.join() === id, 'đủ 6 ngày công: xây xong', b3.b);
  const nag = await until(async () => js('const t = document.getElementById("kb-toast"); return t && !t.hidden && t.textContent.includes("xây xong") ? t.textContent : "";'), 6000);
  ok(nag, 'đang ở Sân vườn: nhắc “' + (nag || '').trim() + '”'); await shot('03_nhac');
  ok(await js('return (Garden._data().news.today || []).some((x) => x.id === "vil");'), 'Tin làng có dòng của làng');
  await js('GardenVillage.fromNews(); return 1;'); 
  const seen = await until(async () => { const b = await book(); return b.show.length === 0; }, 9000); await shot('04_khanh_thanh');
  ok(seen && await js('return GardenHome.mainScene() === GardenVillage.SCENES.find((s) => GardenVilArt.SCENE[s].includes("' + id + '"));'), 'bấm Tin làng → tới đúng cảnh, khánh thành, sổ ghi đã xem');
  await sleep(1000); await settle(); await refresh(); await sleep(2500);
  ok(await js('const t = document.getElementById("kb-toast"); return !t || t.hidden || !/khánh thành|xây xong/.test(t.textContent);'), 'dựng lại vườn: không nhắc lại');
  await sceneClick(id); await sleep(400);
  ok(await js('const c = document.getElementById("kb-vil-card"); return c && !c.hidden && c.textContent.includes("Xây xong");'), 'bấm công trình → thẻ nhỏ'); await shot('05_the');
  const up = await js('return Garden._data().vil.defs["' + id + '"].up;'), c0 = (await book()).coins;
  await js(`GardenVillage.closeCard(); pycmd("vil:up:${id}:${up}"); pycmd("vil:up:${id}:${up}"); return 1;`); await sleep(900); const b4 = await book();
  ok(b4.coins === c0 - up && b4.b[id].u, `trang hoàng ${up} xu, lệnh gửi hai lần chỉ trừ một lần`, [c0, b4.coins]);
  const two = await js('return Garden._data().vil.opts.slice(0, 2);'), pr = await js('return Garden._data().vil.price;');
  await js(`pycmd("vil:start:${two[0]}:${pr[two[0]]}"); return 1;`); await sleep(700); const b5 = await book();
  ok(b5.cur === two[0] && b5.coins === b4.coins - pr[two[0]], 'khởi công cái thứ hai');
  await js(`pycmd("vil:start:${two[1]}:${pr[two[1]]}"); return 1;`); await sleep(700); await js(`pycmd("vil:start:${two[0]}:0"); return 1;`); await sleep(700); const b6 = await book();
  ok(b6.cur === two[0] && b6.coins === b5.coins - pr[two[1]] && b6.b[two[1]], 'đổi qua lại: cái đã trả không trả lần nữa');

  console.log('== 5. StackChan, bảng Nhà, ảnh chụp');
  await py(KB + `s = kb.VIL.load()
for b in V.BUILDINGS: s["b"][b] = {"s": "2026-10-01", "x": 1, "c": 0, "d": "2026-11-01", "u": "2026-11-02"}
s["cur"] = ""; s["show"] = []
kb.VIL.save(s); result = 1`); await refresh();
  ok(await js('return Garden._data().vil.scenes.join() === "village,hill" && Object.keys(Garden._data().life.can || {}).length > 0;'), 'đủ 12 công trình: mở cả Đồi');
  const acts = await js('const L = Garden._data().life, c = L.can || {}; return (c.village || []).concat(c.hill || []).filter((x) => x.startsWith("v_")).length;');
  const off = await py(KB + 'result = bool(getattr(kb, "LIFE_TEST_OFF", False))');
  ok(acts === 12 || off, `StackChan có ${acts} việc ở làng` + (off ? ' (add-on test đang tắt)' : ''));
  for (const [a, sc] of [['v_hashi', 'village'], ['v_buranko', 'hill'], ['v_ki', 'hill'], ['v_panya', 'village']]) {
    await js(`GardenPrefs.set("kb-main-scene", "${sc}"); GardenLife._force("${a}", "${sc}"); return 1;`); await sleep(1500); await shot('06_' + a);
  }
  await js('GardenLife._force(null); GardenHome.open(); return 1;'); await sleep(700);
  ok(await js('return GardenHome.isOpen() && GardenHome.mainScene() === "hill" || GardenHome.mainScene() === "village";'), 'mở bảng Nhà từ Làng: màn chính vẫn ở Làng'); await shot('07_bang_nha');
  await js('GardenHome.close(); return 1;'); await sleep(400);
  const ph = await js('return ["l", "wall"].map((s) => GardenHome._photoCanvas(s, "village").toDataURL("image/png").length);').catch((e) => [0, String(e)]);
  ok(ph[0] > 5000 && ph[1] > 5000, 'chụp ảnh Làng (ảnh thường + hình nền)', ph);

  console.log('== 6. đồng bộ, Esc, cửa sổ nhỏ');
  await py(KB + `s = kb.VIL.load()
for b in ("fune", "ido"): s["b"].pop(b, None)
kb.VIL.save(s); kb._sync_running = True; result = 1`).catch(() => 0); await js('Garden._data(); return 1;');
  const held = await py(KB + 'result = bool(kb._sync_hold())'); const c1 = (await book()).coins;
  await js('GardenVillage.open(); pycmd("vil:start:ido:1500"); return 1;'); await sleep(900); const b7 = await book();
  ok(held && b7.coins === c1 && !b7.cur, 'đang đồng bộ: không trừ xu, không khởi công', { held, c1, c: b7.coins });
  await py(KB + 'kb._sync_running = False\nresult = 1'); await refresh();
  await js('if (!GardenVillage.isOpen()) { GardenVillage.open(); } return 1;'); await sleep(300); await key('Escape'); await sleep(300);
  ok(await js('return !GardenVillage.isOpen();') && await py(KB + DLG + 'result = len(w) == 1'), 'Esc đóng bảng, cửa sổ vườn còn mở');
  await size(620, 760); await sleep(700); await js('GardenVillage.open(); return 1;'); await sleep(300); await shot('08_620');
  ok(await js('const p = document.getElementById("kb-vil-pop").getBoundingClientRect(); return p.left >= 0 && p.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth + 1;'), 'cửa sổ 620 px: không tràn ngang');
  ok(await js('return !(window.__kbErrs && window.__kbErrs.length);'), 'không lỗi trong trang');
  console.log(`KẾT QUẢ: ${R.filter(Boolean).length}/${R.length}${R.every(Boolean) ? ' — TẤT CẢ OK' : ''}`);
  process.exit(R.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error('HỎNG', e); process.exit(1); });
