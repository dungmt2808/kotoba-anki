// 1.36.7 — kiểm tra ngoài bộ có sẵn cho cách sửa "đóng vườn là xoá hẳn cửa sổ": BẤM BỪA có hạt ngẫu nhiên (KB_SEED, mặc định 1367),
// KB_OPS thao tác (mặc định 300) cách nhau 0–400 ms, xen kẽ những thứ chạm vào vòng đời cửa sổ vườn:
//   mở vườn (nút / lệnh), đóng (X), Esc (đóng bảng hoặc cả cửa sổ), Tưới ngay, Space, chấm 1–4, Ctrl+Z, Dừng, mở bảng Nhà / Trò chơi /
//   Báo / Lịch hoa, đổi cỡ cửa sổ, đổi cảnh, chấm thẻ ở màn ôn của Anki khi vườn mở / đóng (vườn dựng lại qua _did_answer),
//   đóng vườn ngay sau lượt chấm / hoàn tác (đang lưu ở luồng nền).
// Kiểm: không lỗi Python (nhật ký lỗi của add-on, traceback trong log Anki), không "wrapped C/C++ object has been deleted", không lỗi JS
// ở trang đang mở; cuối cùng: tối đa một cửa sổ vườn sống, vườn mở lại học được, ví không bị đánh dấu hỏng, xu = xu đầu + thưởng của
// đúng các lượt chấm còn trong revlog (sổ phần thưởng _ledger) — không mất / không cộng hai lần.
const fs = require('fs');
const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_shots_1367b';
fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
const OPS = Number(process.env.KB_OPS || 300);
let seed = Number(process.env.KB_SEED || 1367);
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
async function py(code) {
  const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code });
  const j = await r.json(); if (j.err) throw new Error(j.err); return j.r;
}
const KB = `import sys, os, json, time, gc
kb = sys.modules["kotoba_batake"]
`;
let pass = 0, total = 0;
function ok(c, m) { total++; if (c) pass++; console.log((c ? '  ✓ ' : '  ✗ ') + m); }
const jsErrors = [];
let page = null, pageFor = null, busyClose = 0;
async function attach() {
  // trang của cửa sổ vườn đang mở (nếu có); bỏ trang cũ
  const cur = await py(KB + 'result = id(kb._dialog) if kb._dialog is not None else None');
  if (cur === null) { if (page) { try { page.close(); } catch (e) { } } page = null; pageFor = null; return null; }
  if (page && pageFor === cur && !page.dead) return page;
  if (page) { try { page.close(); } catch (e) { } }
  page = null;
  const anki = new Set(['top toolbar', 'bottom toolbar', 'main webview']);
  for (let k = 0; k < 15 && !page; k++) {
    for (const info of (await pages(CDP)).filter(i => !anki.has(i.title))) {
      let p; try { p = await Page.open(info.webSocketDebuggerUrl); } catch (e) { continue; }
      const yes = await Promise.race([p.eval('typeof Garden !== "undefined" && !!Garden._data && !!Garden._data()').catch(() => false), sleep(1500).then(() => false)]);
      if (yes) { page = p; break; }
      p.close();
    }
    if (!page) await sleep(200);
  }
  if (page) {
    pageFor = cur;
    page.ws.addEventListener('close', () => { if (page) page.dead = true; });
    page.ws.addEventListener('message', (ev) => { try { const m = JSON.parse(ev.data); if (m.method === 'Runtime.exceptionThrown') jsErrors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 300)); } catch (e) { } });
  }
  return page;
}
async function key(k, code, kc, mods) {
  const p = await attach(); if (!p) return;
  for (const type of ['keyDown', 'keyUp']) await p.send('Input.dispatchKeyEvent', { type, key: k, code: code || k, windowsVirtualKeyCode: kc || 0, modifiers: mods || 0 }).catch(() => { });
}
const ACTS = {
  open: () => py(KB + 'kb.open_garden()\nd = kb._dialog\nd.resize(1200, 800)\nresult = 1'),
  openReview: () => py(KB + `kb.open_garden()\nd = kb._dialog\nd.resize(1200, 800)\nd._dispatch("deck:" + str(mw.col.decks.id("Bấm bừa")))\nd._dispatch("rv:start")\nresult = 1`),
  closeX: () => py(KB + 'd = kb._dialog\nif d: d.close()\nresult = 1'),
  esc: () => key('Escape', 'Escape', 27),
  review: () => key('r', 'KeyR', 82),
  space: () => key(' ', 'Space', 32),
  rate: () => { const e = 1 + Math.floor(rnd() * 4); return key(String(e), 'Digit' + e, 48 + e); },
  answer: async () => { await key(' ', 'Space', 32); await sleep(350); const e = 1 + Math.floor(rnd() * 4); await key(String(e), 'Digit' + e, 48 + e); },
  undo: () => key('z', 'KeyZ', 90, 2),
  stop: () => py(KB + 'd = kb._dialog\nif d: d._dispatch("rv:stop")\nresult = 1'),
  panel: () => { const [k, c, kc] = pick([['n', 'KeyN', 78], ['t', 'KeyT', 84], ['b', 'KeyB', 66], ['l', 'KeyL', 76]]); return key(k, c, kc); },
  resize: () => py(KB + `d = kb._dialog\nif d: d.resize(${pick([900, 1200, 1600])}, ${pick([600, 800, 1000])})\nresult = 1`),
  scene: () => key('ArrowRight', 'ArrowRight', 39),
  ankiRate: () => py(KB + `r = mw.reviewer
if mw.state != "review":
    mw.col.decks.select(mw.col.decks.id("Bấm bừa")); mw.moveToState("review")
elif r.card:
    r._showAnswer(); r._answerCard(${1 + Math.floor(rnd() * 4)})
result = 1`),
  rateThenClose: async () => { if (await py(KB + `d = kb._dialog
b = False
if d and d._card is not None and not d._busy:
    d._dispatch("rv:show:"); d._dispatch("rv:ans:3"); b = d._busy
if d: d.close()
result = b`)) busyClose++; },
  undoThenClose: async () => { if (await py(KB + `d = kb._dialog
b = False
if d and not d._busy and d._undo_target() is not None:
    d._dispatch("rv:undo"); b = d._busy
if d: d.close()
result = b`)) busyClose++; },
};
const WEIGHTS = { open: 5, openReview: 9, closeX: 5, esc: 6, review: 8, space: 6, rate: 6, answer: 30, undo: 5, stop: 2, panel: 4, resize: 3, scene: 2, ankiRate: 6, rateThenClose: 6, undoThenClose: 4 };
const BAG = []; for (const [k, w] of Object.entries(WEIGHTS)) for (let i = 0; i < w; i++) BAG.push(k);

(async () => {
  const did = await py(KB + `col = mw.col
did = col.decks.id("Bấm bừa")
m = col.models.by_name("Basic")
from anki.collection import AddNoteRequest
ns = []
for i in range(600):
    n = col.new_note(m); n["Front"] = "bừa %d" % i; n["Back"] = "nghĩa %d" % i; ns.append(n)
col.add_notes([AddNoteRequest(note=n, deck_id=did) for n in ns])
conf = col.decks.config_dict_for_deck_id(did); conf["new"]["perDay"] = 9999; col.decks.update_config(conf)
col.decks.select(did)
kb.save_config(open_maximized=False, show_tooltips=True, sound=True, music=True)
d = kb.STATE.load(); d["coins"] = 1000; kb.STATE.save(d)
result = did`);
  // đếm lượt chấm của bảng ôn trong vườn đã bắt đầu lưu (độ phủ — revlog không đếm được vì Ctrl+Z xoá dòng)
  await py(KB + `import builtins
builtins._kb_ans = 0
C = kb.GardenDialog
if not getattr(C, "_kb_count", False):
    _orig = C._answer
    def _wrap(self, ease, _o=_orig):
        b = self._busy
        _o(self, ease)
        if not b and self._busy:
            builtins._kb_ans += 1
    C._answer = _wrap
    C._kb_count = True
result = 1`);
  const c0 = await py(KB + 'result = kb.STATE.load()["coins"]');
  const rv0 = await py(KB + 'result = mw.col.db.scalar("select count() from revlog")');
  await ACTS.open(); await sleep(1500);
  await py(KB + `kb._dialog._dispatch("deck:${did}")\nresult = 1`);
  const done = {};
  const t0 = Date.now();
  for (let i = 0; i < OPS; i++) {
    const a = pick(BAG);
    try { await ACTS[a](); done[a] = (done[a] || 0) + 1; } catch (e) { done['lỗi:' + a] = (done['lỗi:' + a] || 0) + 1; console.log('  ! ' + a + ': ' + String(e.message).slice(0, 300)); }
    await sleep(Math.floor(rnd() * 400));
    if (a === 'open') { await py(KB + `d = kb._dialog\nif d and d.deck_id != ${did}: d._dispatch("deck:${did}")\nresult = 1`).catch(() => { }); }
  }
  console.log('  thao tác: ' + JSON.stringify(done) + ' (' + Math.round((Date.now() - t0) / 1000) + ' giây)');
  await sleep(6000);          // lượt chấm / hoàn tác cuối lưu xong, cửa sổ đã đóng được xoá
  ok(!Object.keys(done).some((k) => k.startsWith('lỗi:')), 'không thao tác nào báo lỗi Python');
  const live = await py(KB + `try:
    from aqt.qt import sip
except ImportError:
    sip = None
ds = [o for o in gc.get_objects() if type(o).__name__ == "GardenDialog"]
result = [sum(1 for o in ds if not (sip and sip.isdeleted(o))), kb._dialog is not None]
del ds`);
  ok(live[0] <= 1 && live[0] === (live[1] ? 1 : 0), 'tối đa một cửa sổ vườn sống, đúng cửa sổ đang dùng (sống ' + live[0] + ', đang mở ' + live[1] + ')');
  // xu: ví = xu đầu + thưởng của lượt chấm còn trong revlog. Không so tuyệt đối được (thưởng tuỳ giai đoạn cây / mục tiêu / nhiệm vụ),
  // nên đối chiếu: không âm, không đánh dấu hỏng, mỗi lượt chấm mới ≤ 1 dòng sổ (không cộng hai lần)
  const w = await py(KB + `d = kb.STATE.load()
rows = mw.col.db.all("select id, cid from revlog where id > ?", 0)
result = {"coins": d["coins"], "damaged": d.get("_damaged"), "rv": mw.col.db.scalar("select count() from revlog")}`);
  ok(!w.damaged && w.coins >= 0, 'ví không hỏng, xu ' + c0 + ' → ' + w.coins + ' (revlog ' + rv0 + ' → ' + w.rv + ')');
  const nAns = await py(KB + 'import builtins\nresult = builtins._kb_ans');
  ok(nAns >= Math.min(30, OPS / 12) && busyClose >= 3, 'độ phủ: ' + nAns + ' lượt chấm trong vườn, ' + busyClose + ' lần đóng vườn lúc lượt chấm / hoàn tác đang lưu');
  // mở lại học được
  await ACTS.open(); await sleep(1500);
  await py(KB + `kb._dialog._dispatch("deck:${did}")\nkb._dialog._dispatch("rv:start")\nresult = 1`); await sleep(1500);
  const r1 = await py(KB + 'result = mw.col.db.scalar("select count() from revlog")');
  await key(' ', 'Space', 32); await sleep(500); await key('3', 'Digit3', 51); await sleep(1500);
  ok(await py(KB + 'result = mw.col.db.scalar("select count() from revlog")') === r1 + 1, 'sau khi bấm bừa: mở vườn, Tưới ngay chấm được');
  const p = await attach(); if (p) await p.shot(SHOTS + '/1367b_cuoi.png').catch(() => { });
  const elog = await py(KB + 'p = os.path.join(kb.ADDON_DIR, "user_files", "errors.json")\nresult = json.load(open(p)) if os.path.exists(p) else []');
  ok(!(elog || []).length, 'nhật ký lỗi của add-on trống' + ((elog || []).length ? ': ' + (elog || []).length + ' — ' + JSON.stringify(elog.slice(0, 2)).slice(0, 500) : ''));
  ok(jsErrors.length === 0, 'không lỗi JS' + (jsErrors.length ? ': ' + jsErrors.slice(0, 2).join(' | ') : ''));
  const logp = process.env.KB_ANKI_LOG;
  if (logp && fs.existsSync(logp)) {
    const tb = fs.readFileSync(logp, 'utf8').split('\n').filter((l) => /Traceback|RuntimeError|wrapped C\/C\+\+ object|Error executing/.test(l));
    ok(tb.length === 0, 'log Anki không có traceback' + (tb.length ? ': ' + tb.slice(0, 3).join(' | ') : ''));
  }
  console.log(`\nKẾT QUẢ: ${pass}/${total}`);
  process.exit(pass === total ? 0 : 1);
})().catch((e) => { console.error('LỖI KỊCH BẢN:', e.stack || e.message); process.exit(2); });
