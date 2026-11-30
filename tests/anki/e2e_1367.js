// 1.36.7 — góp ý người dùng 30/11: "học lâu, RAM càng ngày càng tăng thì phải". Phiên học dài một mạch không rò (e2e_ram.js:
// 2 giờ, mọi chế độ chững lại sau ~30 phút); rò thật ở chỗ LẶP LẠI một thao tác mở / đóng. Kịch bản này lặp từng thao tác nhiều lần
// trong Anki thật và đo bộ nhớ thật của tiến trình (PSS ở /proc — gồm cả phần ngoài bộ nhớ JS: khung vẽ, ảnh, trình duyệt nhúng):
//   A. Tưới ngay → 2 thẻ → Dừng ×40          B. bảng Nhà / Trò chơi / Báo / Lịch hoa / Nhiệm vụ / ⚙ mở – đóng ×20 mỗi bảng
//   (A, B đo từ sau vòng đầu: lần mở đầu tiên mỗi bảng dựng DOM của nó một lần — không phải rò)
//   C. ◂ ▸ đổi cảnh ×60                       D. đổi cỡ cửa sổ ×30
//   E. mở / đóng cửa sổ vườn ×40: 1.36.6 mỗi lần để lại cả cửa sổ cũ (+~2,9 MB, không bao giờ trả lại) — 1.36.7 xoá hẳn
//   F. đóng vườn đúng lúc lượt chấm đang lưu / đang hoàn tác: lượt chấm vẫn lưu, xu đúng, cửa sổ chỉ xoá sau khi lưu xong;
//      lượt chấm lỗi lúc vườn đã đóng → hộp báo lỗi của cửa sổ chính, cửa sổ vườn vẫn xoá
//   G. Esc đóng vườn → cửa sổ xoá, mở lại học tiếp được; không lỗi JS / nhật ký lỗi / traceback
// Mỗi khối: bộ nhớ JS sau dọn rác, phần tử DOM, bộ nghe sự kiện, PSS của trang vườn + tiến trình Anki trước / sau.
// Chạy: run_versions.sh <add-on> OUT "26.9.4" "e2e_1367.js" (KB_TIMEOUT=2400). Trên gói 1.36.6: khối E / F / G đỏ.
const fs = require('fs');
const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_shots_1367';
fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
async function py(code) {
  const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code });
  const j = await r.json(); if (j.err) throw new Error(j.err); return j.r;
}
const KB = `import sys, os, json, time, gc
kb = sys.modules["kotoba_batake"]
`;
let page = null, pass = 0, total = 0;
const errorsSeen = [];
function ok(c, m) { total++; if (c) pass++; console.log((c ? '  ✓ ' : '  ✗ ') + m); }
const js = (expr) => page.eval('(() => { ' + expr + ' })()');
async function gardenPage() {
  const anki = new Set(['top toolbar', 'bottom toolbar', 'main webview']);
  for (let k = 0; k < 40; k++) {
    for (const info of (await pages(CDP)).filter(i => !anki.has(i.title))) {
      let p; try { p = await Page.open(info.webSocketDebuggerUrl); } catch (e) { continue; }
      const yes = await Promise.race([p.eval('typeof Garden !== "undefined" && !!Garden._data && !!Garden._data()').catch(() => false), sleep(3000).then(() => false)]);
      if (yes) return p;
      p.close();
    }
    await sleep(400);
  }
  return null;
}
async function waitFor(expr, ms = 8000) {
  const t = Date.now();
  while (Date.now() - t < ms) { try { if (await page.eval(expr)) return true; } catch (e) { } await sleep(100); }
  return false;
}
// ---- bộ nhớ tiến trình ----
let ROOT = 0;
function pssOf(pid) {
  try { const t = fs.readFileSync('/proc/' + pid + '/smaps_rollup', 'utf8'); const m = t.match(/^Pss:\s+(\d+) kB/m); return m ? Number(m[1]) / 1024 : 0; } catch (e) { return 0; }
}
async function renderers() {
  const v = await (await fetch(`http://127.0.0.1:${CDP}/json/version`)).json();
  const ws = new WebSocket(v.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  const res = await new Promise((r) => { ws.onmessage = (e) => r(JSON.parse(e.data)); ws.send(JSON.stringify({ id: 1, method: 'SystemInfo.getProcessInfo' })); });
  ws.close();
  return (res.result ? res.result.processInfo : []).filter((x) => x.type === 'renderer').map((x) => x.id);
}
async function mem() {
  const rs = await renderers();
  const r = rs.map((p) => [p, pssOf(p)]).sort((a, b) => b[1] - a[1]);
  return { anki: +pssOf(ROOT).toFixed(1), garden: r[0] ? +r[0][1].toFixed(1) : 0, rsum: +r.reduce((a, x) => a + x[1], 0).toFixed(1) };
}
async function listeners(expr) {
  const r = await page.send('Runtime.evaluate', { expression: expr });
  const l = await page.send('DOMDebugger.getEventListeners', { objectId: r.result.objectId, depth: 0 });
  return l.listeners.length;
}
async function snap(label) {
  await sleep(1500);
  for (let i = 0; i < 3; i++) { await page.send('HeapProfiler.collectGarbage'); await sleep(300); }
  await sleep(2500);       // trình duyệt trả khung vẽ / ảnh đã bỏ
  const h = await page.send('Runtime.getHeapUsage');
  const s = { heap: +(h.usedSize / 1048576).toFixed(2), dom: await js('return document.getElementsByTagName("*").length;'),
    lw: await listeners('window'), ld: await listeners('document'), ...(await mem()) };
  console.log('  [' + label + '] ' + JSON.stringify(s));
  return s;
}
function grow(a, b, label, heapMB = 3, gardenMB = 40) {
  ok(b.heap - a.heap < heapMB, label + ': bộ nhớ JS sau dọn rác ' + a.heap + ' → ' + b.heap + ' MB');
  ok(b.dom <= a.dom * 1.05 + 15, label + ': phần tử DOM ' + a.dom + ' → ' + b.dom);
  ok(b.lw <= a.lw + 1 && b.ld <= a.ld + 1, label + ': bộ nghe window ' + a.lw + ' → ' + b.lw + ', document ' + a.ld + ' → ' + b.ld);
  ok(b.garden - a.garden < gardenMB, label + ': trang vườn (PSS) ' + a.garden + ' → ' + b.garden + ' MB');
}
const alive = KB + `try:
    from aqt.qt import sip
except ImportError:
    sip = None
ds = [o for o in gc.get_objects() if type(o).__name__ == "GardenDialog"]
result = {"py": len(ds), "live": sum(1 for o in ds if not (sip and sip.isdeleted(o))), "cur": kb._dialog is not None}
del ds`;
async function openG() {
  await py(KB + 'kb.open_garden()\nd = kb._dialog\nd.resize(1366, 860)\nresult = 1');
  if (page) { try { page.close(); } catch (e) { } }
  page = await gardenPage();
  if (!page) throw new Error('không thấy trang vườn');
  page.ws.addEventListener('message', (ev) => { try { const m = JSON.parse(ev.data); if (m.method === 'Runtime.exceptionThrown') errorsSeen.push(JSON.stringify(m.params.exceptionDetails).slice(0, 300)); } catch (e) { } });
  await page.send('HeapProfiler.enable');
}
async function revCount() { return py(KB + 'result = mw.col.db.scalar("select count() from revlog")'); }
async function answerVia(ease) {      // phím như người dùng: Space lật, số chấm
  await page.key(' ', 'Space', 32); await sleep(450);
  await page.key(String(ease), 'Digit' + ease, 48 + ease); await sleep(700);
}

(async () => {
  ROOT = await py(KB + 'result = os.getpid()');
  const did = await py(KB + `col = mw.col
did = col.decks.id("Lặp lại")
m = col.models.by_name("Basic")
from anki.collection import AddNoteRequest
ns = []
for i in range(400):
    n = col.new_note(m); n["Front"] = "lặp %d 言葉" % i; n["Back"] = "nghĩa %d" % i; ns.append(n)
col.add_notes([AddNoteRequest(note=n, deck_id=did) for n in ns])
conf = col.decks.config_dict_for_deck_id(did); conf["new"]["perDay"] = 9999; col.decks.update_config(conf)
col.decks.select(did)
kb.save_config(open_maximized=False, show_tooltips=False, sound=True, music=True, effects=True)
d = kb.STATE.load(); d["coins"] = 2000; kb.STATE.save(d)
result = did`);
  await openG();
  await py(KB + `kb._dialog._dispatch("deck:${did}")\nresult = 1`); await sleep(1500);
  await page.shot(SHOTS + '/1367_00.png');
  const s0 = await snap('đầu');

  console.log('== A. Tưới ngay → 2 thẻ → Dừng ×40');
  const rv0 = await revCount();
  let sA0 = null;
  for (let i = 0; i < 41; i++) {
    if (i === 1) sA0 = await snap('A sau vòng đầu');
    await page.key('r', 'KeyR', 82);
    await waitFor('!document.getElementById("kb-panel").hidden && !!Garden._data()', 5000);
    await sleep(500);
    await answerVia(3); await answerVia(1 + (i % 4));
    await page.key('Escape', 'Escape', 27);
    await waitFor('document.getElementById("kb-panel").hidden', 4000);
    await sleep(300);
  }
  const rvA = await revCount();
  ok(rvA - rv0 >= 78, 'A: ' + (rvA - rv0) + ' lượt chấm vào revlog (≥ 78 / 82)');
  const sA = await snap('sau A');
  grow(sA0, sA, 'A (40 vòng sau vòng đầu)');

  console.log('== B. mở / đóng bảng ×20 mỗi bảng');
  const panels = [['n', 'KeyN', 78, 'GardenHome.isOpen()'], ['t', 'KeyT', 84, 'GardenGames.isOpen()'], ['b', 'KeyB', 66, 'GardenPaper.isOpen()'],
    ['l', 'KeyL', 76, 'GardenCal.isOpen()'], ['q', 'KeyQ', 81, '!document.getElementById("kb-quest-pop").hidden']];
  const opened = {};
  let sB0 = null;
  for (let i = 0; i < 21; i++) {
    if (i === 1) sB0 = await snap('B sau vòng đầu (bảng dựng lần đầu)');      // bảng dựng DOM lần đầu mở → đo từ vòng 2
    for (const [k, code, kc, test] of panels) {
      await page.key(k, code, kc);
      const o = await waitFor(test, 3000); opened[k] = (opened[k] || 0) + (o ? 1 : 0);
      await sleep(250);
      await page.key('Escape', 'Escape', 27);
      await waitFor('!(' + test + ')', 3000);
      await sleep(200);
    }
    await page.click('#kb-sound').catch(() => { }); await sleep(300);
    await page.key('Escape', 'Escape', 27); await sleep(300);
  }
  ok(Object.values(opened).every((n) => n === 21), 'B: mỗi bảng mở đủ 21 lần ' + JSON.stringify(opened));
  ok(await py(KB + 'result = kb._dialog is not None and kb._dialog.isVisible()'), 'B: Esc chỉ đóng bảng, cửa sổ vườn còn mở');
  const sB = await snap('sau B');
  grow(sB0, sB, 'B (20 vòng sau vòng đầu)');

  console.log('== C. ◂ ▸ đổi cảnh ×60');
  for (let i = 0; i < 60; i++) { await page.key('ArrowRight', 'ArrowRight', 39); await sleep(450); }
  const sC = await snap('sau C');
  grow(sB, sC, 'C');

  console.log('== D. đổi cỡ cửa sổ ×30');
  const sizes = [[1024, 640], [1920, 1080], [1366, 860]];
  for (let i = 0; i < 30; i++) { const [w, h] = sizes[i % 3]; await py(KB + `kb._dialog.resize(${w}, ${h})\nresult = 1`); await sleep(600); }
  const sD = await snap('sau D');
  grow(sC, sD, 'D', 3, 60);
  await page.shot(SHOTS + '/1367_01_sau_D.png');
  ok(errorsSeen.length === 0, 'A–D: không lỗi JS' + (errorsSeen.length ? ': ' + errorsSeen.slice(0, 2).join(' | ') : ''));

  console.log('== E. mở / đóng cửa sổ vườn ×40');
  const e0 = await mem();
  page.close(); page = null;
  for (let i = 0; i < 40; i++) {
    await py(KB + 'kb.open_garden()\nkb._dialog.resize(1366, 860)\nresult = 1'); await sleep(3500);
    await py(KB + 'd = kb._dialog\nif d: d.close()\nresult = 1'); await sleep(900);
  }
  await sleep(4000);
  const a1 = await py(alive);
  ok(a1.live === 0 && !a1.cur, 'E: không còn cửa sổ vườn nào sống sau 40 lần đóng (còn ' + a1.live + ', vỏ Python chờ dọn rác ' + a1.py + ')');
  await py(KB + 'gc.collect()\nresult = 1'); await sleep(3000);
  const e1 = await mem();
  ok(e1.anki - e0.anki < 30, 'E: tiến trình Anki (PSS) ' + e0.anki + ' → ' + e1.anki + ' MB sau 40 lần mở / đóng (1.36.6: ~+115 MB)');
  // vỏ Python của cửa sổ đóng sau cùng: Anki giữ vỏ trình duyệt nhúng 5 giây sau khi dọn trang (web.cleanup → single_shot 5000) — đợi
  await sleep(3000); await py(KB + 'gc.collect()\nresult = 1');
  const a2 = await py(alive);
  ok(a2.py === 0, 'E: sau dọn rác không còn vỏ Python của cửa sổ vườn (' + a2.py + ')');

  console.log('== F. đóng vườn đúng lúc lượt chấm đang lưu / đang hoàn tác');
  await openG();
  await py(KB + `kb._dialog._dispatch("deck:${did}")\nkb._dialog._dispatch("rv:start")\nresult = 1`); await sleep(1500);
  const f = await py(KB + `import builtins
d = kb._dialog
rv0 = mw.col.db.scalar("select count() from revlog"); c0 = kb.STATE.load()["coins"]
d._dispatch("rv:show:"); d._dispatch("rv:ans:3")
busy = d._busy
d.close()
builtins._kb_f = (d, rv0, c0)
result = {"busy": busy, "deleted": kb._qt_deleted(d) if hasattr(kb, "_qt_deleted") else None}`);
  ok(f.busy === true, 'F: lúc đóng lượt chấm còn đang lưu (busy)');
  ok(f.deleted !== true, 'F: chưa xoá cửa sổ khi lượt chấm chưa lưu xong');
  await sleep(3500);
  const f2 = await py(KB + `import builtins
try:
    from aqt.qt import sip
except ImportError:
    sip = None
d, rv0, c0 = builtins._kb_f
result = {"rv": mw.col.db.scalar("select count() from revlog") - rv0, "coins": kb.STATE.load()["coins"] - c0, "busy": d._busy,
          "deleted": bool(sip and sip.isdeleted(d))}
del builtins._kb_f`);
  ok(f2.rv === 1 && f2.coins > 0 && !f2.busy, 'F: lượt chấm vẫn lưu (revlog +' + f2.rv + ', xu +' + f2.coins + ')');
  ok(f2.deleted === true, 'F: lưu xong thì cửa sổ được xoá');
  // đang hoàn tác
  await openG();
  await py(KB + `kb._dialog._dispatch("deck:${did}")\nkb._dialog._dispatch("rv:start")\nresult = 1`); await sleep(1500);
  await answerVia(3); await sleep(800);
  const u = await py(KB + `import builtins
d = kb._dialog
rv0 = mw.col.db.scalar("select count() from revlog")
can = d._undo_target() is not None
d._dispatch("rv:undo")
busy = d._busy
d.close()
builtins._kb_u = (d, rv0)
result = {"can": can, "busy": busy}`);
  await sleep(3500);
  const u2 = await py(KB + `import builtins
try:
    from aqt.qt import sip
except ImportError:
    sip = None
d, rv0 = builtins._kb_u
result = {"rv": mw.col.db.scalar("select count() from revlog") - rv0, "deleted": bool(sip and sip.isdeleted(d)), "busy": d._busy}
del builtins._kb_u`);
  ok(u.can && u.busy, 'F: đóng lúc đang hoàn tác (có lượt để hoàn tác, đang chạy)');
  ok(u2.rv === -1 && !u2.busy && u2.deleted, 'F: hoàn tác vẫn xong (revlog ' + u2.rv + '), rồi cửa sổ được xoá');

  // lượt chấm LỖI đúng lúc vườn vừa đóng → hộp báo lỗi lấy cửa sổ chính làm cha (không phải cửa sổ vườn sắp xoá), cửa sổ vẫn xoá
  await openG();
  await py(KB + `kb._dialog._dispatch("deck:${did}")\nkb._dialog._dispatch("rv:start")\nresult = 1`); await sleep(1500);
  const fe = await py(KB + `import builtins
from aqt.operations import CollectionOp
_orig = kb.answer_card
def _bad(parent, answer):
    def op(col):
        raise Exception("lỗi giả lúc lưu")
    return CollectionOp(parent=parent, op=op)
kb.answer_card = _bad
d = kb._dialog
rv0 = mw.col.db.scalar("select count() from revlog")
d._dispatch("rv:show:"); d._dispatch("rv:ans:3")
d.close()
kb.answer_card = _orig
builtins._kb_fe = (d, rv0)
result = 1`);
  let box = null;
  for (let i = 0; i < 30 && !box; i++) {
    await sleep(200);
    box = await py(KB + `from aqt.qt import QApplication
w = QApplication.activeModalWidget()
result = None if w is None else {"parent": type(w.parent()).__name__ if w.parent() is not None else None, "text": w.text() if hasattr(w, "text") else ""}
if w is not None:
    w.accept()`);
  }
  await sleep(2500);
  const fe2 = await py(KB + `import builtins
try:
    from aqt.qt import sip
except ImportError:
    sip = None
d, rv0 = builtins._kb_fe
result = {"deleted": bool(sip and sip.isdeleted(d)), "rv": mw.col.db.scalar("select count() from revlog") - rv0}
del builtins._kb_fe`);
  ok(box && box.parent !== 'GardenDialog' && /không lưu được/.test(box.text) && !/Bấm chấm lại/.test(box.text),
    'F: lượt chấm lỗi lúc vườn đã đóng → hộp báo lỗi của cửa sổ chính, không bảo "bấm chấm lại" (' + JSON.stringify(box) + ')');
  ok(fe2.deleted && fe2.rv === 0, 'F: sau hộp báo lỗi cửa sổ vườn được xoá, không ghi revlog (' + JSON.stringify(fe2) + ')');

  console.log('== G. Esc đóng vườn → mở lại học tiếp');
  await openG();
  await sleep(800);
  // Esc đóng cả cửa sổ ngay sau "phím xuống" → trang bị xoá, lệnh "phím lên" của DevTools không còn ai trả lời (không phải lỗi)
  await Promise.race([page.key('Escape', 'Escape', 27).catch(() => { }), sleep(3000)]); await sleep(2000);
  const g1 = await py(alive);
  ok(!g1.cur && g1.live === 0, 'G: Esc đóng cửa sổ vườn, cửa sổ đã xoá (sống ' + g1.live + ')');
  await openG();
  await py(KB + `kb._dialog._dispatch("deck:${did}")\nresult = 1`); await sleep(800);
  const r0 = await revCount();
  await page.key('r', 'KeyR', 82); await waitFor('!document.getElementById("kb-panel").hidden', 5000); await sleep(600);
  await answerVia(3); await answerVia(3);
  ok(await revCount() - r0 === 2, 'G: mở lại vườn, Tưới ngay chấm được 2 thẻ');
  await page.shot(SHOTS + '/1367_02_mo_lai.png');

  const elog = await py(KB + 'p = os.path.join(kb.ADDON_DIR, "user_files", "errors.json")\nresult = json.load(open(p)) if os.path.exists(p) else []');
  ok(!(elog || []).length, 'nhật ký lỗi trống' + ((elog || []).length ? ': ' + JSON.stringify(elog[0]).slice(0, 300) : ''));
  ok(errorsSeen.length === 0, 'không lỗi JS' + (errorsSeen.length ? ': ' + errorsSeen.slice(0, 2).join(' | ') : ''));
  const logp = process.env.KB_ANKI_LOG;
  if (logp && fs.existsSync(logp)) {
    const tb = fs.readFileSync(logp, 'utf8').split('\n').filter((l) => /Traceback|RuntimeError|wrapped C\/C\+\+ object/.test(l));
    ok(tb.length === 0, 'log Anki không có traceback' + (tb.length ? ': ' + tb.slice(0, 2).join(' | ') : ''));
  }
  console.log(`\nKẾT QUẢ: ${pass}/${total}`);
  process.exit(pass === total ? 0 : 1);
})().catch((e) => { console.error('LỖI KỊCH BẢN:', e.stack || e.message); process.exit(2); });
