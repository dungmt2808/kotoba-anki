// 1.36.7 — góp ý người dùng 30/11: "học lâu, RAM càng ngày càng tăng thì phải". Đo bộ nhớ của Anki thật trong PHIÊN HỌC DÀI
// (mặc định 120 phút giờ thật), như người dùng: bấm phím Space lật thẻ, 1–4 chấm, thẻ có ảnh JPEG lớn + [sound:], nhạc nền / âm
// thanh / hiệu ứng bật như cài đặt mặc định. Mỗi KB_RAM_EVERY giây ghi một dòng JSON (OUT/ram_<chế độ>.jsonl):
//   - PSS / phần riêng (USS) / RSS của từng tiến trình: Anki (Python + Qt), QtWebEngineProcess renderer / gpu / utility / zygote
//     (đọc /proc/<pid>/smaps_rollup — tổng PSS = bộ nhớ thật cả cây tiến trình, không đếm hai lần phần dùng chung) + Pss_Anon /
//     Private_Dirty (bộ nhớ cấp phát thật — không nhảy khi một Anki KHÁC trên cùng máy thoát, xem memOf);
//   - trang vườn: bộ nhớ JS (Runtime.getHeapUsage, không ép dọn rác), số phần tử DOM, canvas, phần tử của khung thẻ;
//   - Python: số đối tượng gc, số GardenDialog / AnkiWebView / QWebEnginePage còn sống, số QObject con của mw.
//   Mỗi KB_RAM_GC giây thêm một lần ép dọn rác JS (HeapProfiler.collectGarbage) rồi đo "sau dọn rác".
// Không bật Runtime.enable / Debugger (máy người dùng không có DevTools nối vào: bộ nhớ đệm console của DevTools không tính).
// Chế độ (KB_RAM_MODE):
//   garden    — học ở bảng ôn của vườn (Tưới ngay), phím Space / 1–4 gửi vào trang vườn
//   anki      — đối chứng: học ở màn ôn của Anki, vườn chưa từng mở
//   anki_bg   — học ở màn ôn của Anki, cửa sổ vườn để mở phía sau (mỗi lượt chấm vườn dựng lại — _did_answer)
//   idle      — vườn để mở, không học (rò theo thời gian: vòng vẽ, nhạc, hẹn giờ)
//   openclose — mở / đóng cửa sổ vườn liên tục (KB_RAM_OC lần), xen học vài thẻ ở màn ôn của Anki
//   pure      — như anki nhưng KHÔNG cài ことば畑 (chạy bằng run_ram_pure.sh): bộ nhớ của riêng Anki
// Biến khác: KB_RAM_MIN (phút, mặc định 120), KB_RAM_PACE (ms mỗi thẻ, mặc định 2500), KB_RAM_EVERY (60), KB_RAM_GC (900),
//   KB_RAM_LE=1 (giả ngày 12/12: sự kiện Giáng sinh đầy đồ, đèn sân), KB_RAM_IMG (số ảnh khác nhau, 80), KB_RAM_NOTES (4000),
//   KB_RAM_REAL=0 (tắt StackChan sinh hoạt + màn chào như kịch bản cũ; mặc định bật như máy người dùng), KB_RAM_MUSIC=0 / KB_RAM_FX=0
//   (tắt nhạc nền / hiệu ứng), KB_RAM_DETACH=1 (chế độ idle: không giữ kết nối DevTools giữa hai lần đo).
// Chạy: KB_TIMEOUT=8000 run_versions.sh <add-on> OUT "26.9.4" "e2e_ram.js"; vẽ / tóm tắt: ram_phan_tich.py OUT/26.9.4/ram_*.jsonl
const fs = require('fs');
const path = require('path');
const { pages, sleep } = require('./cdp');
const OUT = process.argv[2] || '/tmp/kb_ram';
fs.mkdirSync(OUT, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
const MODE = process.env.KB_RAM_MODE || 'garden';
const MIN = Number(process.env.KB_RAM_MIN || 120);
const PACE = Number(process.env.KB_RAM_PACE || 2500);
const EVERY = Number(process.env.KB_RAM_EVERY || 60) * 1000;
const GC_EVERY = Number(process.env.KB_RAM_GC || 900) * 1000;
const LE = process.env.KB_RAM_LE === '1';
const N_IMG = Number(process.env.KB_RAM_IMG || 80), N_NOTES = Number(process.env.KB_RAM_NOTES || 4000);
const N_OC = Number(process.env.KB_RAM_OC || 150);
const TAG = process.env.KB_RAM_TAG || MODE + (LE ? '_le' : '');
const LOG = path.join(OUT, 'ram_' + TAG + '.jsonl');
fs.writeFileSync(LOG, '');

async function py(code) {
  const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code });
  const j = await r.json(); if (j.err) throw new Error(j.err); return j.r;
}
const KB = `import sys, os, json, time, datetime, gc
kb = sys.modules.get("kotoba_batake")
`;
// CDP tối giản: KHÔNG Runtime.enable / Page.enable (không giữ log console, không giữ script)
class Lite {
  constructor(ws) { this.ws = ws; this.id = 0; this.wait = new Map();
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data);
      if (m.id && this.wait.has(m.id)) { const [ok, bad] = this.wait.get(m.id); this.wait.delete(m.id); m.error ? bad(new Error(JSON.stringify(m.error))) : ok(m.result); } };
    ws.onclose = () => { this.closed = true; for (const [, [, bad]] of this.wait) bad(new Error('ws đóng')); this.wait.clear(); }; }
  static async open(url) { const ws = new WebSocket(url); await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; }); return new Lite(ws); }
  send(method, params = {}) { if (this.closed) return Promise.reject(new Error('ws đóng')); const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((ok, bad) => { this.wait.set(id, [ok, bad]); setTimeout(() => { if (this.wait.has(id)) { this.wait.delete(id); bad(new Error('timeout ' + method)); } }, 30000); }); }
  async eval(expr) { const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text); return r.result.value; }
  async key(key, code, keyCode) { for (const type of ['keyDown', 'keyUp']) await this.send('Input.dispatchKeyEvent', { type, key, code: code || key, windowsVirtualKeyCode: keyCode || 0, text: type === 'keyDown' && key.length === 1 ? key : undefined }); }
  async click(sel) { const box = await this.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; })()`);
    if (!box) throw new Error('không thấy ' + sel);
    for (const type of ['mousePressed', 'mouseReleased']) await this.send('Input.dispatchMouseEvent', { type, x: box[0], y: box[1], button: 'left', clickCount: 1 }); }
  close() { try { this.ws.close(); } catch (e) { } }
}
async function gardenPage(tries = 40) {
  const anki = new Set(['top toolbar', 'bottom toolbar', 'main webview']);
  for (let k = 0; k < tries; k++) {
    for (const info of (await pages(CDP)).filter(i => !anki.has(i.title))) {
      let p; try { p = await Lite.open(info.webSocketDebuggerUrl); } catch (e) { continue; }
      const yes = await Promise.race([p.eval('typeof Garden !== "undefined" && !!Garden._data && !!Garden._data()').catch(() => false), sleep(3000).then(() => false)]);
      if (yes) return p;
      p.close();
    }
    await sleep(500);
  }
  return null;
}
async function mainPage() {
  for (const info of await pages(CDP)) if (info.title === 'main webview') return Lite.open(info.webSocketDebuggerUrl);
  return null;
}

// ---- bộ nhớ tiến trình (/proc) ----
function procs(root) {
  const kids = {};
  for (const d of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(d)) continue;
    try { const s = fs.readFileSync('/proc/' + d + '/stat', 'utf8'); const pp = Number(s.slice(s.lastIndexOf(')') + 2).split(' ')[1]); (kids[pp] = kids[pp] || []).push(Number(d)); } catch (e) { }
  }
  const out = []; const st = [root];
  while (st.length) { const p = st.pop(); out.push(p); for (const c of kids[p] || []) st.push(c); }
  return out;
}
function memOf(pid) {
  try {
    const t = fs.readFileSync('/proc/' + pid + '/smaps_rollup', 'utf8');
    const g = (k) => { const m = t.match(new RegExp('^' + k + ':\\s+(\\d+) kB', 'm')); return m ? Number(m[1]) / 1024 : 0; };
    const cmd = fs.readFileSync('/proc/' + pid + '/cmdline', 'utf8').split('\0');
    const ty = (cmd.find((x) => x.startsWith('--type=')) || '').slice(7) || (cmd[0].includes('QtWebEngineProcess') ? 'qtwe' : 'anki');
    const sub = (cmd.find((x) => x.startsWith('--utility-sub-type=')) || '').slice(19);
    // uss = Private_Clean + Private_Dirty: Private_Clean gồm cả trang thư viện (libQt6WebEngineCore…) chỉ còn tiến trình này dùng — một
    // Anki khác trên cùng máy thoát là nhảy +70 MB dù không cấp phát gì. anon (Pss_Anon) / dirty (Private_Dirty) = bộ nhớ thật sự cấp phát
    return { pid, type: ty + (sub ? ':' + sub.split('.').pop() : ''), rss: g('Rss'), pss: g('Pss'), uss: g('Private_Clean') + g('Private_Dirty'),
      anon: g('Pss_Anon'), dirty: g('Private_Dirty') };
  } catch (e) { return null; }
}
let ROOT = 0, BROWSER = null;
// loại tiến trình theo Chromium (SystemInfo.getProcessInfo của DevTools cấp trình duyệt): renderer được fork từ zygote nên
// dòng lệnh vẫn ghi --type=zygote
async function ptypes() {
  try {
    if (!BROWSER || BROWSER.closed) { const v = await (await fetch(`http://127.0.0.1:${CDP}/json/version`)).json(); BROWSER = await Lite.open(v.webSocketDebuggerUrl); }
    const r = await BROWSER.send('SystemInfo.getProcessInfo');
    const m = {}; for (const x of r.processInfo) m[x.id] = { type: x.type === 'browser' ? 'anki' : x.type.replace(/^.*\.mojom\./, ''), cpu: x.cpuTime }; return m;
  } catch (e) { return {}; }
}
async function memAll() {
  const ty = await ptypes();
  const list = procs(ROOT).map(memOf).filter(Boolean);
  for (const m of list) { if (ty[m.pid]) { m.type = ty[m.pid].type; m.cpu = ty[m.pid].cpu; } }
  const by = {};
  for (const m of list) { const k = m.type; by[k] = by[k] || { n: 0, pss: 0, uss: 0, rss: 0, anon: 0, dirty: 0 }; by[k].n++; for (const f of ['pss', 'uss', 'rss', 'anon', 'dirty']) by[k][f] += m[f]; }
  for (const k in by) for (const f of ['pss', 'uss', 'rss', 'anon', 'dirty']) by[k][f] = +by[k][f].toFixed(1);
  const tot = list.reduce((a, m) => a + m.pss, 0), anonTot = list.reduce((a, m) => a + m.anon, 0);
  const rend = list.filter((m) => m.type === 'renderer').sort((a, b) => b.pss - a.pss);
  return { totalPss: +tot.toFixed(1), totalAnon: +anonTot.toFixed(1), by, top: rend[0] ? { pid: rend[0].pid, pss: +rend[0].pss.toFixed(1), uss: +rend[0].uss.toFixed(1), cpu: rend[0].cpu } : null,
    procs: list.map((m) => [m.pid, m.type, +m.pss.toFixed(1), +m.uss.toFixed(1)]) };
}

const PYSTAT = KB + `from aqt.qt import QObject
try:
    from aqt.qt import QWebEnginePage
except Exception:
    QWebEnginePage = None
import aqt.webview as W
objs = gc.get_objects()
cnt = {}
for o in objs:
    t = type(o).__name__
    if t in ("GardenDialog", "AnkiWebView", "AnkiWebPage", "QWebEnginePage", "Card", "Note", "dict", "list", "str", "tuple", "function"):
        cnt[t] = cnt.get(t, 0) + 1
d = kb._dialog if kb else None
kids = mw.findChildren(QObject)
result = {"gc": len(objs), "cnt": cnt, "mwkids": len(kids), "qtimer": sum(1 for o in kids if type(o).__name__ == "QTimer"),
          "rv": mw.col.db.scalar("select count() from revlog"), "ledger": len(kb._ledger) if kb else None,
          "undo": len(d._undo_stack) if d else None, "zzlog": len(LOG),
          "errs": (lambda p: len(json.load(open(p))) if os.path.exists(p) else 0)(os.path.join(kb.ADDON_DIR, "user_files", "errors.json")) if kb else 0}
del kids
del objs`;

const PAGESTAT = `(() => { const c = document.getElementById("kb-card"); let fd = null, fi = null;
  try { const d = c && c.contentDocument; if (d) { fd = d.getElementsByTagName("*").length; fi = d.images.length; } } catch (e) { }
  return { dom: document.getElementsByTagName("*").length, canvas: document.getElementsByTagName("canvas").length, frameDom: fd, frameImg: fi,
    img: document.images.length, w: innerWidth, h: innerHeight }; })()`;

let page = null, mainP = null, t0 = Date.now(), cards = 0, stalls = 0, lastGc = 0, rec = 0, OC_N = 0;
async function sample(label, forceGc) {
  const row = { t: Math.round((Date.now() - t0) / 1000), label, cards, oc: OC_N };
  row.mem = await memAll();
  try { row.py = await py(PYSTAT); } catch (e) { row.pyErr = String(e.message).slice(0, 200); }
  if (page && !page.closed) {
    try {
      if (forceGc) {
        await page.send('HeapProfiler.collectGarbage'); await sleep(300); await page.send('HeapProfiler.collectGarbage'); await sleep(300);
        row.gc = true;
      }
      const h = await page.send('Runtime.getHeapUsage');
      row.heap = { used: +(h.usedSize / 1048576).toFixed(2), total: +(h.totalSize / 1048576).toFixed(2) };
      row.page = await page.eval(PAGESTAT);
    } catch (e) { row.pageErr = String(e.message).slice(0, 200); }
  }
  fs.appendFileSync(LOG, JSON.stringify(row) + '\n');
  const b = row.mem.by, r = b.renderer || {}, a = b.anki || {}, tp = row.mem.top || {};
  console.log(`  [${label} ${row.t}s, ${cards} thẻ] tổng PSS ${row.mem.totalPss} MB · anki ${a.pss}/${a.uss} · renderer×${r.n} ${r.pss} (lớn nhất ${tp.pss}/${tp.uss})`
    + (row.heap ? ` · heap ${row.heap.used}/${row.heap.total}` : '') + (row.page ? ` · dom ${row.page.dom} frame ${row.page.frameDom}` : '')
    + (row.py ? ` · py gc ${row.py.gc} dlg ${row.py.cnt.GardenDialog || 0} wv ${row.py.cnt.AnkiWebView || 0} kids ${row.py.mwkids} err ${row.py.errs}` : ''));
  return row;
}

function easeFor(i) { const r = (i * 7919) % 100; return r < 10 ? 1 : r < 18 ? 2 : r < 92 ? 3 : 4; }

async function setup() {
  console.log(`== chuẩn bị: ${N_NOTES} thẻ (${N_IMG} ảnh JPEG 900 × 600 khác nhau, nửa số thẻ có ảnh), chế độ ${MODE}${LE ? ', Giáng sinh 12/12' : ''}`);
  const did = await py(KB + `from aqt.qt import QImage, QBuffer, QByteArray, QIODevice, QPainter, QColor
import random
random.seed(7)
col = mw.col
did = col.decks.id("Học dài")
m = col.models.by_name("Basic")
W, H = 900, 600
names = []
for i in range(${N_IMG}):
    img = QImage(W, H, QImage.Format.Format_RGB888)
    img.fill(QColor(random.randrange(256), random.randrange(256), random.randrange(256)))
    p = QPainter(img)
    for k in range(400):
        p.fillRect(random.randrange(W), random.randrange(H), random.randrange(5, 120), random.randrange(5, 120),
                   QColor(random.randrange(256), random.randrange(256), random.randrange(256)))
    p.end()
    raw = os.urandom(W * 40 * 3)       # một dải nhiễu: ảnh JPEG nặng như ảnh chụp
    strip = QImage(raw, W, 40, W * 3, QImage.Format.Format_RGB888).copy()
    p = QPainter(img); p.drawImage(0, H - 40, strip); p.end()
    ba = QByteArray(); buf = QBuffer(ba); buf.open(QIODevice.OpenModeFlag.WriteOnly); img.save(buf, "JPG", 90); buf.close()
    names.append(col.media.write_data("kb_ram_%d.jpg" % i, bytes(ba.data())))
snd = col.media.write_data("kb_ram_snd.mp3", b"ID3" + bytes(2000))
notes = []
for i in range(${N_NOTES}):
    n = col.new_note(m)
    img = ('<img src="%s"><br>' % names[i % len(names)]) if i % 2 == 0 else ""
    n["Front"] = img + '<div style="font-size:28px">từ học dài %d 言葉%d</div>' % (i, i % 97) + ("[sound:%s]" % snd if i % 5 == 0 else "")
    n["Back"] = "nghĩa %d · ví dụ: câu số %d" % (i, i)
    notes.append(n)
from anki.collection import AddNoteRequest
col.add_notes([AddNoteRequest(note=n, deck_id=did) for n in notes])
conf = col.decks.config_dict_for_deck_id(did); conf["new"]["perDay"] = 9999; conf["rev"]["perDay"] = 9999; col.decks.update_config(conf)
assert col.decks.config_dict_for_deck_id(did)["new"]["perDay"] == 9999
col.decks.select(did)
# cài đặt như người dùng (mặc định của add-on): nhạc, âm thanh, hiệu ứng, chú thích nổi, màn chào / chuyển cảnh mặc định
if kb:
    kb.save_config(sound=True, music=${process.env.KB_RAM_MUSIC === '0' ? 'False' : 'True'}, effects=${process.env.KB_RAM_FX === '0' ? 'False' : 'True'}, show_tooltips=True, open_maximized=False)
    d = kb.STATE.load(); d["coins"] = 3000; kb.STATE.save(d)
result = did`);
  if (LE) {
    await py(KB + `le = kb.le_core
ev = le.simulate(datetime.date(2026, 12, 12))
mw.col.set_config("kotoba_batake_le", {"v": 1, "noel2026": ev})
kb.LE_TEST = {"today": "2026-12-12", "days": [le.door_date(i).isoformat() for i in range(1, 13)], "reviews": 0}
result = 1`);
  }
  return did;
}

async function openGarden(did) {
  // KB_RAM_REAL=1 (mặc định): như máy người dùng — StackChan sinh hoạt + màn chào bật (add-on test zz_kbtest tắt cho kịch bản cũ)
  if (process.env.KB_RAM_REAL !== '0') { await py(KB + 'kb.LIFE_TEST_OFF = False\nkb.GREET_TEST_OFF = False\nresult = 1'); }
  await py(KB + 'kb.open_garden(); result = 1');
  const p = await gardenPage();
  if (!p) throw new Error('không thấy trang vườn');
  await py(KB + `kb._dialog.resize(1366, 860); kb._dialog._dispatch("deck:${did}"); result = 1`);
  await sleep(2500);
  return p;
}
async function startGardenReview() {
  await page.eval('(() => { const g = document.getElementById("kb-greet"); if (g && !g.hidden) { g.click(); } return 1; })()').catch(() => { });
  await py(KB + 'kb._dialog._dispatch("rv:start")\nresult = 1');
  await sleep(1200);
}
async function revCount() { return py(KB + 'result = mw.col.db.scalar("select count() from revlog")'); }

async function loopGarden(endAt) {
  await startGardenReview();
  let last = await revCount(), i = 0;
  while (Date.now() < endAt) {
    await sleep(PACE * 0.55);
    await page.key(' ', 'Space', 32);
    await sleep(PACE * 0.45);
    const e = easeFor(i++);
    await page.key(String(e), 'Digit' + e, 48 + e);
    cards++;
    if (i % 10 === 0) {
      await sleep(400);
      const now = await revCount();
      if (now <= last) {            // không chấm được (bảng ôn đóng / hết thẻ / phím không vào) → mở lại bảng ôn
        stalls++;
        console.log('  ! 10 lượt không vào revlog (' + now + ') — mở lại bảng ôn');
        await py(KB + 'd = kb._dialog\nif d: d._dispatch("rv:stop")\nresult = 1').catch(() => { });
        await sleep(800);
        await startGardenReview();
      }
      cards = cards - 10 + Math.max(0, Math.min(10, now - last));
      last = now;
    }
    if (Date.now() - rec >= EVERY) { rec = Date.now(); const gcNow = Date.now() - lastGc >= GC_EVERY; if (gcNow) lastGc = Date.now(); await sample('học', gcNow); }
  }
}
async function loopAnki(endAt) {
  await py(KB + 'mw.col.decks.select(mw.col.decks.id("Học dài")); mw.moveToState("review"); result = 1');
  await sleep(2000);
  let i = 0;
  while (Date.now() < endAt) {
    await sleep(PACE * 0.55);
    await py(KB + 'r = mw.reviewer\nif mw.state == "review" and r.card and r.state == "question": r._showAnswer()\nresult = 1');
    await sleep(PACE * 0.45);
    const e = easeFor(i++);
    const okk = await py(KB + `r = mw.reviewer
ok = False
if mw.state == "review" and r.card and r.state == "answer":
    r._answerCard(${e}); ok = True
elif mw.state != "review":
    mw.col.decks.select(mw.col.decks.id("Học dài")); mw.moveToState("review")
result = ok`);
    if (okk) cards++; else stalls++;
    if (Date.now() - rec >= EVERY) { rec = Date.now(); const gcNow = Date.now() - lastGc >= GC_EVERY; if (gcNow) lastGc = Date.now(); await sample('học', gcNow); }
  }
}

(async () => {
  ROOT = await py(KB + 'result = os.getpid()');
  const did = await setup();
  const endAt = () => t0 + MIN * 60000;
  if (MODE === 'garden' || MODE === 'idle' || MODE === 'anki_bg') {
    page = await openGarden(did);
    if (MODE === 'anki_bg') { await py(KB + 'mw.activateWindow(); mw.raise_(); result = 1'); }
  }
  t0 = Date.now(); rec = Date.now(); lastGc = Date.now();
  await sample('đầu', true);
  if (MODE === 'garden') await loopGarden(endAt());
  else if (MODE === 'anki' || MODE === 'anki_bg' || MODE === 'pure') await loopAnki(endAt());
  else if (MODE === 'idle') {
    // KB_RAM_DETACH=1: không giữ kết nối DevTools với trang giữa hai lần đo (như máy người dùng: không có DevTools nối vào)
    const detach = process.env.KB_RAM_DETACH === '1';
    if (detach && page) { page.close(); page = null; }
    while (Date.now() < endAt()) {
      await sleep(5000);
      if (Date.now() - rec >= EVERY) {
        rec = Date.now(); const g = Date.now() - lastGc >= GC_EVERY; if (g) lastGc = Date.now();
        if (detach) { page = await gardenPage(5); }
        await sample('yên', g);
        if (detach && page) { page.close(); page = null; }
      }
    }
  }
  else if (MODE === 'openclose') {
    await py(KB + 'mw.col.decks.select(mw.col.decks.id("Học dài")); mw.moveToState("review"); result = 1');
    for (let k = 0; k < N_OC && Date.now() < endAt(); k++) {
      await py(KB + 'kb.open_garden(); result = 1');
      await sleep(3500);
      await py(KB + 'd = kb._dialog\nif d: d.close()\nresult = 1');
      await sleep(1500);
      for (let j = 0; j < 3; j++) {
        await py(KB + 'r = mw.reviewer\nif mw.state == "review" and r.card:\n    r._showAnswer(); r._answerCard(3)\nresult = 1').catch(() => { });
        cards++;
        await sleep(300);
      }
      if (k % 5 === 4) { OC_N = k + 1; await sample('đóng/mở ' + (k + 1), false); }
    }
  }
  // cuối: dừng học, đợi 60 giây cho bộ nhớ lắng, đo sau dọn rác
  if (MODE === 'garden') { await py(KB + 'd = kb._dialog\nif d: d._dispatch("rv:stop")\nresult = 1').catch(() => { }); }
  await sleep(60000);
  if (MODE === 'openclose' && !page) { await py(KB + 'gc.collect(); result = 1'); }
  const last = await sample('cuối', true);
  console.log(`\nXONG ${MODE}: ${cards} thẻ, ${stalls} lần kẹt, ${Math.round((Date.now() - t0) / 60000)} phút → ${LOG}`);
  console.log('KẾT QUẢ: ' + (last.py && last.py.errs === 0 ? '1/1' : '0/1'));
  if (page) page.close();
  process.exit(0);
})().catch((e) => { console.error('LỖI KỊCH BẢN:', e.stack || e.message); process.exit(2); });
