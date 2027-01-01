// 1.36.7 — góp ý người chơi 01/01/2027: báo về ngay khi viết xong (giọng đọc làm sau), chép chính tả nhận kanji lẫn kana.
// Gemini giả (không gọi mạng): viết một số 2,5 giây, đọc một câu 2,5 giây.
//   A. "Viết số hôm nay" (báo Nhật, báo Anh xếp sau): thông báo "Báo mới" tới TRƯỚC câu đọc đầu tiên; chữ của cả hai báo viết
//      xong rồi mới làm giọng đọc; mỗi câu chỉ nhờ Gemini đọc đúng một lần dù mở số báo giữa chừng
//   B. Lúc làm giọng đọc: tab Nguồn báo ghi "✓ Số …" + nút Đọc + dòng "Giọng đọc", lựa chọn khoá với câu "đang làm giọng đọc";
//      nút Báo không ghi "đang viết"
//   C. Số báo đang mở: câu chép có giọng thì hiện ô gõ ngay, câu chưa có ghi "đang tạo giọng đọc…"; đang gõ dở (kể cả đang ghép
//      chữ trong bộ gõ) mà câu sau có giọng → chữ, con trỏ, bản dịch đang mở còn nguyên
//   D. Chấm: trộn kanji / kana đúng; 下さい cho ください nhờ cặp bộ gõ gửi kèm; sai thì vẫn sai; xu cộng một lần
//   E. Chép chính tả hằng ngày: câu deck không furigana gõ toàn kana → đúng + nhắc tự so; giọng câu khác về thì chữ đang gõ còn
//   F. Đổi hồ sơ / sang ngày: việc giọng đọc nối tiếp bị bỏ; lần viết kế nhớ model Gemini chậm
// Chạy: KB_SCRIPTS=e2e_1367.js run_ui.sh ADDON SHOTS (cần ANKI_PY)
const fs = require('fs');
const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_shots_1367';
fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
async function py(code) {
  const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code });
  const j = await r.json(); if (j.err) throw new Error(j.err); return j.r;
}
const KB = 'import sys, os, time, json, datetime, shutil\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\nfrom aqt import mw\n';
let page, pass = 0, total = 0;
const js = (expr) => page.eval('(() => { ' + expr + ' })()');
function ok(c, m) { total++; if (c) pass++; console.log((c ? '  ✓ ' : '  ✗ ') + m); }
async function waitFor(expr, ms = 10000) {
  const t = Date.now();
  while (Date.now() - t < ms) { try { const v = await js(expr); if (v) return v; } catch (e) { } await sleep(80); }
  return false;
}
async function waitPy(code, ms = 20000) {
  const t = Date.now();
  while (Date.now() - t < ms) { try { const v = await py(KB + code); if (v) return v; } catch (e) { } await sleep(150); }
  return false;
}
async function gardenPage() {
  const anki = new Set(['top toolbar', 'bottom toolbar', 'main webview']);
  for (let k = 0; k < 40; k++) {
    for (const info of (await pages(CDP)).filter(i => !anki.has(i.title))) {
      const p = await Page.open(info.webSocketDebuggerUrl);
      const yes = await Promise.race([p.eval('typeof Garden !== "undefined" && typeof GardenPaper !== "undefined"').catch(() => false), sleep(3000).then(() => false)]);
      if (yes) return p;
      p.close();
    }
    await sleep(500);
  }
  return null;
}
const ev = () => py(KB + 'result = kb._e2e');
const rowState = (sel) => js(`return [...document.querySelectorAll(${JSON.stringify(sel || '.kb-p-ct')})].map((r) => { const i = r.querySelector(".kb-p-in"); return { id: r.getAttribute("data-ct"), inp: !!i, v: i ? i.value : null,
  f: i === document.activeElement, wait: !!r.querySelector(".is-wait"), fb: (r.querySelector(".kb-p-fb") || {}).textContent || "", ans: (r.querySelector(".kb-p-ans") || {}).textContent || "", hint: (r.querySelector(".kb-p-ct-hint") || {}).textContent || "" }; });`);
const ime = (text) => page.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
const commit = (text) => page.send('Input.insertText', { text });
const focusRow = (id) => js(`const i = document.querySelector('.kb-p-ct[data-ct="${id}"] .kb-p-in'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); return 1;`);
const check = (id) => js(`document.querySelector('.kb-p-ct[data-ct="${id}"] .kb-p-check').click(); return 1;`);
const CAU = ['[昨日|きのう]の[夜|よる]、[村|むら]で[小|ちい]さな{発表会|はっぴょうかい|発表会}がありました。', 'お[水|みず]をください。', '{30名|さんじゅうめい|〜名}の[人|ひと]が[来|き]ました。'];

(async () => {
  await py(KB + 'kb.open_garden(); result = 1'); await sleep(2500);
  page = await gardenPage();
  await js('if (typeof GardenTour !== "undefined" && GardenTour.close) GardenTour.close(); const g = document.getElementById("kb-greet"); if (g) g.click(); return 1;');
  await py(KB + 'kb._dialog.showNormal(); kb._dialog.resize(1100, 860); result = 1'); await sleep(700);
  await py(KB + `A = kb.ai
CAU = json.loads(${JSON.stringify(JSON.stringify(CAU))})
kb._e2e = []
T0 = time.time()
def log(kind, what): kb._e2e.append([round(time.time() - T0, 2), kind, what])
def issue(lang, date):
    if lang == "en":
        return {"phien_ban": 1, "ngay": date, "so": 1, "ngon_ngu": "en", "may_viet": "Gemini (gia)", "bai": [{"loai": "tin_lang", "tieu_de": "News", "doan": ["A cool day."]}],
                "cau_hoi": [], "chinh_ta": [{"cau": "It was a cool day.", "them_dap_an": []}], "tu_moi": [], "tu_dung": [], "mau_cau": []}
    return {"phien_ban": 1, "ngay": date, "so": 1, "may_viet": "Gemini (gia)", "bai": [{"loai": "tin_lang", "tieu_de": "[村|むら]の[朝|あさ]", "doan": ["[村|むら]は[静|しず]かです。", "[雪|ゆき]が[降|ふ]りました。"],
             "dich": ["Làng yên tĩnh.", "Tuyết rơi."]}], "cau_hoi": [{"hoi": "[何|なに]が[降|ふ]りましたか。", "chon": ["[雪|ゆき]", "[雨|あめ]"], "dung": 0, "giai_thich": "Tuyết."}],
            "chinh_ta": [{"cau": c, "them_dap_an": []} for c in CAU], "tu_moi": [], "tu_dung": [], "mau_cau": []}
def fake_run(self):
    lang = "en" if self.base == kb.AI_DIR_EN else "ja"
    log("viet", lang); time.sleep(2.5)
    p = A.issue_path(self.base, self.date); os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f: json.dump(issue(lang, self.date), f, ensure_ascii=False)
    log("xong", lang)
    return {"ok": True, "so": 1, "model": "gia"}
def fake_speak(self, model, speech, voice):
    log("doc", speech); time.sleep(2.5); return (b"\\x10\\x20" * 24000 * 2), 24000
def no_net(self, *a, **k):
    log("mang", str(a)[:80]); raise A.AIError("test: không gọi mạng", kind="net")
A.Job.run = fake_run; A.Gemini.speak = fake_speak; A.Gemini._request = no_net
A.Gemini.models = lambda self: [{"name": "models/gemini-3.8-flash-tts", "supportedGenerationMethods": ["generateContent"]}]
kb._ja_tts = False; kb._en_tts = False
kb._xx_tts.update({x: False for x in ("zh", "ko", "de", "fr")})
real = kb._dialog._js
def spy(name, *a):
    if name in ("notice", "paperIssue", "dictShow"): log("js", [name, a[0].get("msg") if name == "notice" else ""])
    return real(name, *a)
kb._dialog._js = spy
date = kb.ai_today()
for b in (kb.AI_DIR, kb.AI_DIR_EN):
    shutil.rmtree(os.path.join(b, "bao", date), ignore_errors=True)
c = dict(mw.addonManager.getConfig(kb.__name__))
c.update(gemini_langs=["ja", "en"], gemini_langs_chosen=True, gemini_wait_start=False, gemini_wait_langs=[], gemini_audio="chinh_ta", gemini_auto=False,
         gemini_story="tat", bao_source="gemini", paper_confirmed={"ja": "gemini", "en": "gemini"}, dict_voice="auto")
mw.addonManager.writeConfig(kb.__name__, c)
d = kb._dialog; d.deck_id = mw.col.decks.id_for_name("B::Có câu ví dụ, không audio"); d.refresh()
result = date`);
  const date = await py(KB + 'result = kb.ai_today()');

  console.log('== A. Chữ về trước, giọng đọc làm sau');
  await js('GardenPaper.close(); GardenPaper.open("src"); return 1;'); await sleep(700);
  await py(KB + 'kb._ai["queue"] = ["en"]; result = kb.ai_start("manual", kb._dialog, "ja")');
  ok(await waitPy(`result = any(e[1] == "xong" and e[2] == "ja" for e in kb._e2e)`, 9000), 'báo Nhật viết xong');
  // mở ngay số báo trong lúc báo Anh đang viết → câu chép nhờ Gemini đọc ở việc riêng
  await sleep(300);
  await js(`GardenPaper.close(); GardenPaper.open("issue"); return 1;`);
  ok(await waitFor('return document.querySelectorAll(".kb-p-ct").length === 3;', 8000), 'mở số báo ngay khi chữ vừa về (giọng đọc chưa có)');
  const r0 = await rowState();
  ok(r0.filter((r) => r.wait).length >= 2, 'câu chưa có giọng ghi "đang tạo giọng đọc…" ' + JSON.stringify(r0.map((r) => [r.inp, r.wait])));

  console.log('== B + C. Đang gõ dở thì giọng câu sau về');
  ok(await waitFor('return !!document.querySelector(\'.kb-p-ct[data-ct="0"] .kb-p-in\');', 9000), 'câu 1 có giọng → ô gõ hiện ngay, không phải chờ cả số');
  await js('const b = document.querySelector(".kb-p-dbtn"); b.click(); const w = document.querySelector(".kb-p-play:not(.kb-p-dbtn)"); return 1;');
  await focusRow('0');
  await ime('きのう'); await ime('昨日'); await commit('昨日');
  await ime('の'); await ime('のよる');                       // đang ghép dở chữ, chưa chốt
  const mid = await js('const i = document.querySelector(\'.kb-p-ct[data-ct="0"] .kb-p-in\'); window.__row0 = i; return i.value;');
  const had = (await rowState()).filter((r) => r.inp).length;
  ok(await waitFor('return !!document.querySelector(\'.kb-p-ct[data-ct="1"] .kb-p-in\');', 12000), 'câu 2 có giọng trong lúc đang ghép chữ ở câu 1');
  const r1 = await rowState();
  const same = await js('return document.querySelector(\'.kb-p-ct[data-ct="0"] .kb-p-in\') === window.__row0 && document.contains(window.__row0);');
  ok(had < 3 && r1[0].v === mid && /昨日のよる/.test(mid) && r1[0].f && same, 'câu 1: chữ đang ghép "' + r1[0].v + '" + con trỏ còn nguyên, ô gõ không bị dựng lại');
  ok(await js('return !!document.querySelector(".kb-p-dich.is-open");'), 'bản dịch đang mở vẫn mở');
  await commit('のよる');
  await ime('むらで'); await commit('、むらで');
  await commit('小さな発表かいが');
  await ime('ありました'); await ime('有りました'); await commit('有りました');
  const typed = (await rowState())[0].v;
  await js('window.__got = []; const o = window.pycmd; window.pycmd = function (m) { window.__got.push(m); return o.apply(this, arguments); }; return 1;');

  console.log('== D. Chấm');
  const coins0 = await py(KB + 'result = st.load()["coins"]');
  await check('0');
  ok(await waitFor('return /Đúng rồi|Chưa đúng/.test(document.querySelector(\'.kb-p-ct[data-ct="0"] .kb-p-fb\').textContent);', 5000), 'chấm câu 1');
  const g1 = (await rowState())[0];
  ok(/^Đúng rồi \+2 xu\. Câu gốc viết là:/.test(g1.fb) && /昨日/.test(g1.ans), 'gõ "' + typed + '" → ' + g1.fb);
  ok((await py(KB + 'result = st.load()["coins"]')) === coins0 + 2, 'cộng đúng 2 xu');
  await focusRow('1');
  await ime('おみずをください'); await ime('お水を下さい'); await commit('お水を下さい');
  const sent0 = await js('return window.__got.length;');
  await check('1');
  await waitFor('return /Đúng rồi|Chưa đúng/.test(document.querySelector(\'.kb-p-ct[data-ct="1"] .kb-p-fb\').textContent);', 5000);
  const g2 = (await rowState())[1];
  const sent = (await js('return window.__got;')).filter((m) => /paper:ct:/.test(m)).pop();
  ok(/^Đúng rồi \+2 xu\. Câu gốc viết là:/.test(g2.fb), 'お水を下さい (gốc お水をください) → ' + g2.fb);
  ok(sent && JSON.stringify(JSON.parse(sent.slice(sent.indexOf('{'))).k) === '[["お水を下さい","おみずをください"]]', 'gửi kèm cặp bộ gõ [chữ, kana đã gõ] ' + (sent || '').slice(0, 160));
  ok(await waitFor('return !!document.querySelector(\'.kb-p-ct[data-ct="2"] .kb-p-in\');', 12000), 'câu 3 có giọng');
  const keep = await rowState();
  ok(keep[0].fb === g1.fb && keep[0].v === typed && keep[1].fb === g2.fb, 'lời chấm + chữ của câu 1, 2 còn nguyên khi câu 3 về');
  await focusRow('2'); await commit('13名の人が来ました'); await check('2');
  await waitFor('return /Đúng rồi|Chưa đúng/.test(document.querySelector(\'.kb-p-ct[data-ct="2"] .kb-p-fb\').textContent);', 5000);
  ok(/^Chưa đúng/.test((await rowState())[2].fb), 'nghe sai số (13 / 30) → vẫn "Chưa đúng"');
  await js('const i = document.querySelector(\'.kb-p-ct[data-ct="2"] .kb-p-in\'); i.value = "３０名のひとがきました"; return 1;'); await check('2');
  ok(await waitFor('return /^Đúng rồi\\./.test(document.querySelector(\'.kb-p-ct[data-ct="2"] .kb-p-fb\').textContent);', 5000), 'chép lại "３０名のひとがきました" (số cỡ đầy, trộn kana) → đúng, không thêm xu');
  await page.shot(SHOTS + '/1367_so_bao.png');

  ok(await waitPy('result = kb._ai["job"] == "giong" or any(e[1] == "doc" and "cool" in e[2] for e in kb._e2e)', 20000), 'sau khi viết xong cả hai báo mới tới việc giọng đọc');
  const busy = await py(KB + 'result = [kb._ai["running"], kb._ai["job"], kb.paper_summary(kb._dialog)["ai_busy"], kb._busy_msg()]');
  if (busy[0]) {
    ok(busy[1] === 'giong' && busy[2] === false && /giọng đọc/.test(busy[3]), 'lúc làm giọng đọc: nút Báo không ghi "đang viết", câu khoá nói "đang làm giọng đọc"');
    await js('GardenPaper.close(); GardenPaper.open("src"); return 1;'); await sleep(500);
    const src = await js('return { rows: [...document.querySelectorAll(".kb-ai-lang .kb-ai-row")].map((r) => r.textContent), hint: (document.querySelector(".kb-ai-busyhint") || {}).textContent || "" };');
    const still = await py(KB + 'result = kb._ai["job"]');
    if (still === 'giong') {
      ok(src.rows.some((t) => /✓ Số 1/.test(t) && /Đọc/.test(t)) && src.rows.some((t) => /^Giọng đọc/.test(t) && /Đang|đang/.test(t)) && /đang làm giọng đọc/.test(src.hint),
        'tab Nguồn báo: "✓ Số 1" + Đọc + dòng Giọng đọc đang làm ' + JSON.stringify(src));
      await page.shot(SHOTS + '/1367_nguon_giong.png');
    }
  }
  ok(await waitPy('result = not kb._ai["running"] and not kb._voice_job["running"] and not kb._ai["giong"]', 40000), 'mọi việc nền xong');
  const e = await ev();
  const at = (f) => e.findIndex(f);
  const notice = at((x) => x[1] === 'js' && x[2][0] === 'notice' && /Báo mới/.test(x[2][1] || ''));
  const firstDoc = at((x) => x[1] === 'doc');
  ok(notice >= 0 && firstDoc >= 0 && notice < firstDoc, 'thông báo "Báo mới" (' + e[notice][0] + 's) tới trước câu đọc đầu tiên (' + e[firstDoc][0] + 's)');
  ok(at((x) => x[1] === 'xong' && x[2] === 'en') >= 0 && !e.some((x) => x[1] === 'mang'), 'báo Anh cũng viết xong, không gọi mạng');
  const docs = e.filter((x) => x[1] === 'doc').map((x) => x[2]);
  ok(docs.length === 4 && new Set(docs).size === 4, 'Gemini đọc đúng 4 câu, mỗi câu một lần ' + JSON.stringify(docs));
  ok(await py(KB + `result = kb.ai.audio_todo(kb.AI_DIR, kb.ai_today(), "chinh_ta") == [] and kb.ai.audio_todo(kb.AI_DIR_EN, kb.ai_today(), "chinh_ta") == []`), 'cả hai số đủ giọng đọc');
  const notes = e.filter((x) => x[1] === 'js' && x[2][0] === 'notice').map((x) => x[2][1]).filter((n) => !/^Tặng/.test(n));
  ok(notes.length === 2 && notes.every((n) => /mới: số/.test(n)), 'chỉ 2 thông báo (mỗi báo một), không báo thêm khi xong giọng đọc ' + JSON.stringify(notes));

  console.log('== E. Chép chính tả hằng ngày');
  await py(KB + 'kb._e2e.clear(); kb._voice_job["tried"].clear(); result = 1');
  await js('GardenPaper.close(); GardenPaper.open("dict"); return 1;');
  ok(await waitFor('return document.querySelectorAll(".kb-p-ct .kb-p-in").length >= 1;', 12000), 'lượt chép có câu nghe được');
  const first = (await rowState()).find((r) => r.inp && !r.fb);
  ok(!!first, 'có câu chưa làm ' + JSON.stringify((await rowState()).map((r) => [r.id, r.inp, r.wait])));
  await focusRow(first.id); await commit('がくせい'); await ime('です');
  const waits = (await rowState()).filter((r) => r.wait).length;
  if (waits) {
    ok(await waitFor('return document.querySelectorAll(".kb-p-ct .is-wait").length < ' + waits + ';', 30000), 'giọng câu khác về trong lúc gõ');
    const now = (await rowState()).find((r) => r.id === first.id);
    ok(now.v === 'がくせいです' && now.f, 'chữ đang gõ + con trỏ còn nguyên ("' + now.v + '")');
  }
  await commit('です');
  await waitFor('return document.querySelectorAll(".kb-p-ct .is-wait").length === 0;', 40000);
  // câu deck không có furigana
  const bare = await py(KB + `d = kb._dialog; s = kb.PAPER.load(); out = None
for sid in s["dict"]["items"]:
    if sid.startswith("n:"):
        i = kb.paper.resolve(sid, kb._library(), kb._note_item, kb._voice(), kb._word_item)
        if i and not i["kana_ok"]: out = [sid, i["markup"]]
if out is None:
    n = mw.col.get_note([int(s0.split(":")[1]) for s0 in s["dict"]["items"] if s0.startswith("n:")][0])
    n["Câu ví dụ"] = "昨日、川辺で鴨を見ました。"; mw.col.update_note(n)
    out = ["n:%d" % n.id, "昨日、川辺で鴨を見ました。"]
result = out`);
  await js('GardenPaper.close(); GardenPaper.open("dict"); return 1;'); await sleep(800);
  ok(await waitFor(`const r = document.querySelector('.kb-p-ct[data-ct="${bare[0]}"]'); return !!r && !!r.querySelector(".kb-p-in");`, 30000), 'câu không furigana nghe được: ' + bare[1]);
  const br = (await rowState()).find((r) => r.id === bare[0]);
  ok(/không có furigana/.test(br.hint) && !/gõ đúng chữ Hán/.test(br.hint), 'gợi ý mới: ' + br.hint);
  if (bare[1].indexOf('川辺') >= 0) {
    await focusRow(bare[0]); await commit('きのう、かわべでかもをみました'); await check(bare[0]);
    await waitFor(`return /Đúng rồi|Chưa đúng/.test(document.querySelector('.kb-p-ct[data-ct="${bare[0]}"] .kb-p-fb').textContent);`, 5000);
    const b1 = (await rowState()).find((r) => r.id === bare[0]);
    ok(/^Đúng rồi.*So lại cách đọc chữ Hán nhé:/.test(b1.fb), 'gõ toàn kana → ' + b1.fb);
  }
  await page.shot(SHOTS + '/1367_chep.png');
  // vẽ lại cả trang (danh sách câu đổi) lúc đang gõ: giữ chữ
  const other = (await rowState()).find((r) => r.inp && r.id !== bare[0]);
  await focusRow(other.id);
  await js(`const i = document.querySelector('.kb-p-ct[data-ct="${other.id}"] .kb-p-in'); i.value = "わたしは"; i.setSelectionRange(2, 2); return 1;`);
  await py(KB + `d = kb._dialog; s = kb.PAPER.load(); lib = kb._library()
v = kb.paper.daily_view(s, lib, kb._note_item, kb._voice(), kb._word_item); v["items"] = [x for x in v["items"] if x["id"] != ${JSON.stringify(bare[0])}]; v["hint"] = []; v["voicing"] = False
d._js("dictShow", v); result = 1`); await sleep(400);
  const kept = (await rowState()).find((r) => r.id === other.id);
  ok(kept.v === 'わたしは' && kept.f && await js('return document.activeElement.selectionStart;') === 2, 'danh sách câu đổi → vẽ lại nhưng giữ chữ "' + kept.v + '" và chỗ con trỏ');

  console.log('== F. Đổi hồ sơ / sang ngày / model chậm');
  const f = await py(KB + `date = kb.ai_today(); own = kb._owner_now(); out = {}
shutil.rmtree(os.path.join(kb.AI_DIR, "bao", date, "audio"), ignore_errors=True)
kb._ai["giong"] = [("ja", date, "ho-so-khac")]; out["khac"] = [kb._ai_audio_next(), list(kb._ai["giong"])]
kb._ai["giong"] = [("ja", "2020-01-01", own)]; out["ngay"] = [kb._ai_audio_next(), list(kb._ai["giong"])]
kb._voice_job["running"] = True; kb._ai["giong"] = [("ja", date, own)]; out["cho"] = [kb._ai_audio_next(), len(kb._ai["giong"])]; kb._voice_job["running"] = False
out["chay"] = kb._ai_audio_next(); out["job"] = kb._ai["job"]
class C: slow = {"gemini-4-hydrogen"}
kb._gemini_slow(C()); out["slow"] = sorted(kb._gemini("x" * 39).slow)
kb._ai["slow"]["gemini-4-hydrogen"] -= kb.ai.SLOW_KEEP + 5; out["quen"] = sorted(kb._gemini("x" * 39).slow); kb._ai["slow"].clear()
result = out`);
  ok(f.khac[0] === false && f.khac[1].length === 0 && f.ngay[0] === false && f.ngay[1].length === 0, 'hồ sơ khác / số của ngày khác → bỏ, không đọc');
  ok(f.cho[0] === false && f.cho[1] === 1 && f.chay === true && f.job === 'giong', 'đang đọc câu chép ở việc khác → chờ; xong → chạy');
  ok(JSON.stringify(f.slow) === '["gemini-4-hydrogen"]' && f.quen.length === 0, 'nhớ model chậm cho lần viết kế, quá 1 giờ thì quên');
  ok(await waitPy('result = not kb._ai["running"]', 30000) && await py(KB + 'result = kb.ai.audio_todo(kb.AI_DIR, kb.ai_today(), "chinh_ta") == []'), 'làm lại giọng đọc từ kho (không gọi Gemini)');
  ok((await ev()).filter((x) => x[1] === 'doc' && /きのうの/.test(x[2])).length === 0, 'câu đã có trong kho không nhờ Gemini đọc lại');
  const errs = (page.errors || []);
  ok(!errs.length, 'không lỗi JS ' + JSON.stringify(errs).slice(0, 200));
  console.log('KẾT QUẢ: ' + pass + '/' + total + (pass === total ? '' : ' — CÓ LỖI'));
  process.exit(pass === total ? 0 : 1);
})().catch((e) => { console.log('LỖI: ' + (e.stack || e)); process.exit(1); });
