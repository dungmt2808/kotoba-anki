"""1.36.7 — góp ý người chơi 01/01/2027: chép chính tả tiếng Nhật nhận cả kanji lẫn hiragana; báo mới về nhanh hơn.

1. Chấm câu chép (ja_core.grade qua paper_core.grade_ja): bảng ca cụ thể — trộn kanji / kana, viết một phần cụm kanji, số
   (30 / ３０ / 三十 / さんじゅう), câu gốc viết kana mà gõ kanji (下さい, 出来ました; từ deck / báo / bộ gõ), câu không có furigana.
2. Ngẫu nhiên có đối chứng: 60 câu × mỗi cụm chọn bừa kanji hay kana → luôn ĐÚNG; sai một chữ kana → luôn CHƯA ĐÚNG;
   thiếu / thừa một cụm → CHƯA ĐÚNG. Câu nào bản 1.36.6 chấm đúng thì bản mới vẫn đúng.
3. Xu / sổ: answer_issue_dictation + answer_daily trả "loose" / "khac", vẫn một lần thưởng; dữ liệu bộ gõ bẩn không ném lỗi.
4. Dữ liệu dài / bẩn: dưới 1 giây.
5. Gemini chậm: thời gian chờ theo nhóm model, 2 model quá giờ → Flash-Lite lên trước, lần viết sau nhớ model chậm.
6. Giọng đọc: make_audio dùng lại giọng đã có trong kho (không gọi Gemini lần hai), gọi on_dict sau từng câu chép.
7. Nối dây (soát mã): viết báo không làm giọng đọc trong cùng việc; không thêm khoá collection / mục config.

Chạy: python test_1367.py ADDON
"""
from __future__ import annotations

import json
import os
import random
import re
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ADDON = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "kotoba_batake"))
sys.path[:0] = [ADDON, os.path.join(ROOT, "tests", "stubs")]
import ai_core as ai  # noqa: E402
import ja_core as ja  # noqa: E402
import paper_core as paper  # noqa: E402

N = BAD = 0


def ok(cond, msg, quiet=False):
    global N, BAD
    N += 1
    if not cond:
        BAD += 1
    if not cond or not quiet:
        print(("  ✓ " if cond else "  ✗ ") + msg)


def g(markup, typed, extra=(), kana=True, words=()):
    return paper.grade_ja(markup, list(extra), [typed], kana, words)


print("== 1. Bảng ca cụ thể")
M = "[昨日|きのう]の[夜|よる]、[村|むら]で[小|ちい]さな{発表会|はっぴょうかい|発表会}がありました。"
R = "{30名|さんじゅうめい|〜名}の[人|ひと]が[来|き]ました。"
D = "昨日、友達と映画を見ました。"                 # câu ví dụ của deck, không có furigana
CASES = [
    # (câu gốc, gõ, đúng?, loose?, khac?, từ đã biết, kana_ok)
    (M, "昨日の夜、村で小さな発表会がありました。", 1, 0, 0, (), True),
    (M, "きのうのよるむらでちいさなはっぴょうかいがありました", 1, 0, 0, (), True),
    (M, "きのうの夜、村で小さな発表会がありました", 1, 0, 0, (), True),
    (M, "昨日のよる、村でちいさな発表かいがありました", 1, 0, 0, (), True),
    (M, "昨日の夜、村で小さな発表会が有りました", 1, 0, 1, (), True),
    (M, "きのおの夜、村で小さな発表会がありました", 0, 0, 0, (), True),
    (M, "昨日の夜、村に小さな発表会がありました", 0, 0, 0, (), True),
    (M, "昨日の夜、村で小さな発表会がありませんでした", 0, 0, 0, (), True),
    (M, "昨日の朝、村で小さな発表会がありました", 0, 0, 0, (), True),
    (R, "30名の人が来ました", 1, 0, 0, (), True),
    (R, "３０名の人がきました", 1, 0, 0, (), True),
    (R, "三十名のひとが来ました", 1, 0, 0, (), True),
    (R, "さんじゅう名の人が来ました", 1, 0, 0, (), True),
    (R, "30めいのひとがきました", 1, 0, 0, (), True),
    (R, "13名の人が来ました", 0, 0, 0, (), True),
    (R, "さんじゅうの人が来ました", 0, 0, 0, (), True),
    ("3[時|じ]に{1本|いっぽん|〜本}", "三時に一本", 1, 0, 0, (), True),
    ("3[時|じ]に1[本|ぽん]", "さんじにいっぽん", 1, 0, 0, (), True),
    ("[一|いっ]ヶ[月|げつ]", "1か月", 1, 0, 0, (), True),
    ("[水|みず]をください。", "水を下さい", 1, 0, 1, (), True),
    ("ケーキができました。", "ケーキが出来ました", 1, 0, 1, (), True),
    ("いっしょに[行|い]きましょう", "一緒に行きましょう", 1, 0, 1, (), True),
    ("コーヒーを[飲|の]みます", "ｺｰﾋｰをのみます", 1, 0, 0, (), True),
    ("コーヒーを[飲|の]みます", "珈琲を飲みます", 0, 0, 0, (), True),
    ("コーヒーを[飲|の]みます", "珈琲を飲みます", 1, 0, 1, (("珈琲", "こーひー"),), True),
    ("かさをわすれました", "傘を忘れました", 1, 0, 1, (), True),
    ("とびらがひらく", "扉が開く", 1, 0, 1, (("扉", "とびら"),), True),
    ("[橋|はし]を[渡|わた]る", "箸を渡る", 0, 0, 0, (), True),
    ("[橋|はし]を[渡|わた]る", "箸を渡る", 1, 0, 1, (("箸", "はし"),), True),
    ("{友達|ともだち|友達}と{引っ越し|ひっこし|引っ越す}した", "友だちと引っこしした", 1, 0, 0, (), True),
    ("{今年|ことし|今年}は[本当|ほんとう]に", "今年はほんとうに", 1, 0, 0, (), True),
    # trợ từ vẫn chặt: nghe "wa / e / o" mà viết sai chữ là lỗi cần học
    ("[私|わたし]は[学校|がっこう]へ[行|い]く", "私わ学校へ行く", 0, 0, 0, (), True),
    ("[本|ほん]を[読|よ]む", "本お読む", 0, 0, 0, (), True),
    # câu không có furigana
    (D, "昨日友達と映画を見ました", 1, 0, 0, (), False),
    (D, "きのう、ともだちとえいがをみました", 1, 1, 0, (), False),
    (D, "きのう、友だちと映画を見ました", 1, 0, 0, (), False),      # 昨日 / 達 có trong bảng chữ hay gặp → chắc chắn
    (D, "昨日、友達とえいがを見ました", 1, 0, 0, (("映画", "えいが"),), False),
    (D, "昨日、友達を映画を見ました", 0, 0, 0, (), False),
    (D, "昨日、友達と映画を見ます", 0, 0, 0, (), False),
    (D, "友達と映画を見ました", 0, 0, 0, (), False),
    (D, "昨日、友達と写真を見ました", 0, 0, 0, (), False),
]
for mk, typed, want, loose, khac, words, kana in CASES:
    r = g(mk, typed, kana=kana, words=words)
    ok((r["ok"], r["loose"], r["khac"]) == (bool(want), bool(loose), bool(khac)),
       "%s ← %s%s" % ("đúng " if want else "sai  ", typed, "" if r["ok"] == bool(want) else "   (máy chấm %s)" % r))
ok(not g(M, "")["ok"] and not g(M, "。、！")["ok"] and not g("", "あ")["ok"], "ô trống / chỉ dấu câu / câu gốc rỗng → chưa đúng")
ok(g("[私|わたし]は[学生|がくせい]です", "わたくしは学生です", ["わたくしは学生です"])["ok"], "them_dap_an (cách viết khác của báo) vẫn nhận")
ok(not g("[私|わたし]は[学生|がくせい]です", "あたしは先生です", ["僕は学生です"])["ok"], "them_dap_an không mở rộng thành đoán bừa")

print("== 2. Ngẫu nhiên có đối chứng")
SENT = [M, R, "[今日|きょう]はとても[寒|さむ]いですね。", "[駅|えき]の[前|まえ]に[大|おお]きな{本屋|ほんや|本屋}があります。",
        "[田中|たなか]さんは{毎朝|まいあさ|毎朝}[六時|ろくじ]に[起|お]きます。", "[雨|あめ]が[降|ふ]っているから、[傘|かさ]を[持|も]って[行|い]こう。",
        "[母|はは]に{手紙|てがみ|手紙}を[書|か]いて[送|おく]りました。", "[庭|にわ]に[赤|あか]い[花|はな]が[咲|さ]いています。",
        "[日本語|にほんご]の{勉強|べんきょう|勉強}は[難|むずか]しいけれど[楽|たの]しい。", "[図書館|としょかん]で[本|ほん]を[三冊|さんさつ][借|か]りた。",
        "この[道|みち]を[右|みぎ]に[曲|ま]がると{公園|こうえん|公園}が[見|み]えます。", "[子供|こども]たちは[外|そと]で[遊|あそ]んでいる。",
        "{先週|せんしゅう|先週}の[日曜日|にちようび]に[友達|ともだち]の[家|いえ]へ[行|い]きました。", "[引|ひ]っ[越|こ]した[部屋|へや]は[明|あか]るくて[静|しず]かだ。",
        "[新|あたら]しい[靴|くつ]を[買|か]ったので、[早|はや]く[出|で]かけたい。"]
for f in ("bao_112_n4.json", "bao_113_n4_lite.json"):
    with open(os.path.join(ROOT, "tests", "fixtures", f), encoding="utf-8") as fh:
        raw = json.load(fh)
    SENT += [c["cau"] for c in raw.get("chinh_ta", [])]
    for b in raw.get("bai", []):
        for d in b.get("doan", []):
            SENT += [x + "。" for x in d.split("。") if 8 < len(x) < 90 and x.count("「") == x.count("」")]
SENT = [s for s in dict.fromkeys(SENT) if re.search(r"[\[{]", s)][:60]
HIRA = "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだでどばびぶべぼ"
rnd = random.Random(1367)


def write(markup, pick):
    out = []
    for t in paper.tokenize(markup):
        out.append(t[1] if t[0] == "plain" or pick() else t[2])
    return "".join(out)


n_ok = n_bad = n_cut = 0
miss, wrong, cut = [], [], []
for s in SENT:
    full = ja.norm(paper.kana(s))
    for _ in range(40):
        t = write(s, lambda: rnd.random() < 0.5)
        n_ok += 1
        if not g(s, t)["ok"]:
            miss.append((s, t))
    for _ in range(40):
        t = list(ja.norm(write(s, lambda: rnd.random() < 0.5)))
        spots = [i for i, c in enumerate(t) if c in HIRA]
        if not spots:
            continue
        i = rnd.choice(spots)
        c = rnd.choice([x for x in HIRA if x != t[i]])
        kind = rnd.randrange(3)
        t2 = t[:i] + ([c] if kind == 0 else [c, t[i]] if kind == 1 else []) + t[i + 1:]
        if t2 == t or kind == 2 and (i and t[i - 1] == t[i] or i + 1 < len(t) and t[i + 1] == t[i]):
            continue
        n_bad += 1
        if g(s, "".join(t2))["ok"]:
            wrong.append((paper.surface(s), "".join(t2)))
    toks = paper.tokenize(s)
    furi = [i for i, t in enumerate(toks) if t[0] != "plain"]
    for i in furi:
        t = "".join(x[1] for k, x in enumerate(toks) if k != i)
        n_cut += 1
        if g(s, t)["ok"]:
            cut.append((paper.surface(s), t))
ok(not miss, "%d câu × 40 cách trộn kanji / kana: %d lượt đều ĐÚNG %s" % (len(SENT), n_ok, miss[:2]))
ok(not wrong, "sai / thừa / thiếu một chữ kana: %d lượt đều CHƯA ĐÚNG %s" % (n_bad, wrong[:3]))
ok(not cut, "bỏ hẳn một từ: %d lượt đều CHƯA ĐÚNG %s" % (n_cut, cut[:3]))
# 1.36.6: nguyên chữ gốc / toàn kana — vẫn đúng, không gắn lời nhắc nào
old = [(s, t) for s in SENT for t in (paper.surface(s), paper.kana(s)) if g(s, t) != {"ok": True, "loose": False, "khac": False}]
ok(not old, "câu bản 1.36.6 chấm đúng thì vẫn đúng như cũ (%d câu × 2 kiểu) %s" % (len(SENT), old[:2]))
# câu deck không furigana: toàn kana đúng cách đọc → đúng (kèm lời nhắc tự so); sai trợ từ / đuôi câu → chưa đúng
bare = [(paper.surface(s), ja.norm(paper.kana(s))) for s in SENT if not re.search("[0-9]", s)]
b1 = [x for x in bare if not g(x[0], x[1], kana=False)["ok"]]
b2 = [x for x in bare if g(x[0], x[1][:-1] + ("ん" if x[1][-1] != "ん" else "あ"), kana=False)["ok"] and ja.HIRA_RE.match(x[0][-2:-1])]
ok(not b1, "câu không furigana gõ toàn kana: %d câu đều ĐÚNG %s" % (len(bare), b1[:2]))
ok(not b2, "câu không furigana mà sai chữ cuối: đều CHƯA ĐÚNG %s" % b2[:2])

print("== 3. Xu / sổ / dữ liệu bộ gõ")
TMP = tempfile.mkdtemp(prefix="kb1367_")
V = paper.Voice(tts=True)
ISSUE = {"phien_ban": 1, "ngay": "2027-01-01", "so": 7, "bai": [{"loai": "tin_lang", "tieu_de": "[村|むら]", "doan": ["[村|むら]のニュース。"]}],
         "cau_hoi": [], "chinh_ta": [{"cau": M, "them_dap_an": []}, {"cau": "とびらがひらきました。", "them_dap_an": []}],
         "tu_moi": [{"w": "扉", "r": "とびら", "m": "cánh cửa"}], "tu_dung": [], "mau_cau": []}
os.makedirs(os.path.join(TMP, "bao", "2027-01-01"))
with open(ai.issue_path(TMP, "2027-01-01"), "w", encoding="utf-8") as fh:
    json.dump(ISSUE, fh, ensure_ascii=False)
lib = paper.Library(TMP)
st = paper.clean_state({})
r = paper.answer_issue_dictation(lib, st, "2027-01-01", 0, ["きのうの夜村で小さな発表会が有りました"], 100, V, [["有りました", "ありました"]], [])
ok(r["ok"] and r["khac"] and not r["loose"] and r["gained"] > 0, "báo: trộn + 有りました → đúng, có xu, khac=True (%s)" % {k: r.get(k) for k in ("ok", "khac", "loose", "gained")})
r2 = paper.answer_issue_dictation(lib, st, "2027-01-01", 0, ["きのうの夜村で小さな発表会が有りました"], 100, V, None, [])
ok(r2["ok"] and r2["gained"] == 0, "chép lại lần hai: không thêm xu")
r = paper.answer_issue_dictation(lib, st, "2027-01-01", 1, ["扉が開きました"], 100, V, None, [])
ok(r["ok"] and r["khac"], "báo: từ mới của số (扉) cho biết cách đọc — không cần bộ gõ")
DIRTY = [None, 5, "x", {"a": 1}, [1, 2], [["a"]], [["昨日", 5]], [["昨日", "きのう", "x"]], [["", ""]], [["昨" * 500, "き" * 500]],
         [["\0", "\0"]], [["昨日", "kinou"]] * 500, [[["昨日"], ["きのう"]]]]
bad = []
for d in DIRTY:
    try:
        x = paper.answer_issue_dictation(lib, paper.clean_state({}), "2027-01-01", 0, ["昨日の夜村で小さな発表会がありました"], 100, V, d, [])
        if not x["ok"]:
            bad.append(d)
    except Exception as e:  # noqa: BLE001
        bad.append((d, repr(e)))
ok(not bad, "cặp bộ gõ bẩn (%d kiểu): không ném lỗi, không đổi kết quả %s" % (len(DIRTY), bad[:2]))
x = paper.answer_issue_dictation(lib, paper.clean_state({}), "2027-01-01", 0, ["ろ"], 100, V, [["ろ", "きのうのよるむらでちいさなはっぴょうかいがありました"]], [])
ok(not x["ok"], "cặp bộ gõ chỉ tính cho chữ Hán (không dùng để khai bừa một chữ kana = cả câu)")
note = {"markup": D, "extra": [], "kana_ok": False, "meaning": "", "how": "media", "data": "a.mp3", "slow": False, "pending": False, "lang": "ja"}
st = paper.clean_state({})
st["dict"].update(day=100, items=["n:1"])
keep = paper.resolve
paper.resolve = lambda *a, **k: dict(note)
try:
    res = paper.answer_daily(st, 100, "n:1", ["きのう友達とえいがをみました"], None, lambda i: None, V, None, None, [])
finally:
    paper.resolve = keep
ok(res is not None and res["ok"] and res["loose"] and res["gained"] > 0, "lượt chép hằng ngày: câu deck không furigana gõ kana → đúng, có xu, nhắc tự so (%s)" % (res and {k: res.get(k) for k in ("ok", "loose", "gained")}))

print("== 4. Câu dài / dữ liệu lớn")
big = "".join("[昨日|きのう]の[夜|よる]、[村|むら]で" for _ in range(20))
words = [("語%d" % i, "ご") for i in range(20000)] + [("昨日", "きのう"), ("夜", "よる")] * 500
t0 = time.time()
r = g(big, "昨日のよる村で" * 20, words=words)
dt = time.time() - t0
ok(r["ok"] and dt < 1, "câu 140 chữ + 21.000 từ trong deck: %.2f giây" % dt)
t0 = time.time()
paper.grade_ja(big, [big] * 6, ["昨日のよる村で" * 19 + "x" + "の" * k for k in range(20)], True, words[:3000])
dt2 = time.time() - t0
ok(dt2 < 2, "20 bản romaji × 7 đáp án đều sai: %.2f giây" % dt2)
t0 = time.time()
paper.grade_ja("漢" * 300, [], ["あ" * 400], False)
ok(time.time() - t0 < 2, "300 chữ Hán liền không furigana: %.2f giây" % (time.time() - t0))

print("== 5. Gemini chậm")
names = ["gemini-4-hydrogen", "gemini-flash-latest", "gemini-3.8-flash", "gemini-3.7-flash", "gemini-flash-lite-latest", "gemini-3.5-flash-lite"]
ok(ai.slow_last(names, set()) == names, "không model nào chậm → thứ tự như cũ")
ok(ai.slow_last(names, {names[0]}) == names[1:] + names[:1], "một model chậm → thử nó sau cùng (như 1.31.5)")
ok(ai.slow_last(names, set(names[:2])) == ["gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.7-flash"] + names[:2],
   "hai model quá giờ → Flash-Lite lên trước các bản Flash còn lại")
ok(ai.slow_last(names, {"khac-1", "khac-2"}) == names, "model chậm không có trong danh sách của vai → không đổi thứ tự")
ok(ai.text_timeout("gemini-4-hydrogen") == 120 and ai.text_timeout("gemini-3.8-flash") == 180 and ai.text_timeout("gemini-2.5-pro") == ai.TEXT_TIMEOUT,
   "thời gian chờ: Hydrogen 120, Flash 180, khác %d giây" % ai.TEXT_TIMEOUT)


class Slow(ai.Gemini):
    """Google nghẽn: mọi model trừ Flash-Lite đều quá giờ."""

    def __init__(self, *a, **k):
        super().__init__(*a, **k)
        self.seen = []

    def models(self):
        return [{"name": "models/" + n, "supportedGenerationMethods": ["generateContent"]} for n in names]

    def _request(self, method, path, body=None, timeout=ai.TEXT_TIMEOUT, model=""):
        self.seen.append((model, timeout))
        if "lite" not in model:
            self.slow.add(model)
            raise ai.AIError("chậm", "busy", slow=True)
        return {"candidates": [{"content": {"parts": [{"text": '{"ok": true}'}]}, "finishReason": "STOP"}], "modelVersion": model}


def job(client):
    return ai.Job(client, TMP, "2027-01-02", {"lang": "ja", "trinh_do": "N4"}, {})


c = Slow("x" * 39, sleep=lambda s: None)
out = job(c)._gen("s", "p", {}, 0.5)
ok(out == {"ok": True} and [m for m, _t in c.seen] == ["gemini-4-hydrogen", "gemini-flash-latest", "gemini-flash-lite-latest"],
   "nghẽn: Hydrogen → Flash → Flash-Lite (chờ tối đa %d giây; 1.36.6: %d) %s" % (sum(t for _m, t in c.seen[:2]), 4 * ai.TEXT_TIMEOUT,
                                                                                 [m for m, _t in c.seen]))
c2 = Slow("x" * 39, sleep=lambda s: None)
c2.slow.update(c.slow)
job(c2)._gen("s", "p", {}, 0.5)
ok([m for m, _t in c2.seen] == ["gemini-flash-lite-latest"], "báo viết kế tiếp nhớ model chậm → gọi thẳng Flash-Lite")

print("== 6. Giọng đọc dùng lại, báo từng câu")
pcm = (b"\x10\x20" * 24000)


class Voice(ai.Gemini):
    said = []

    def models(self):
        return [{"name": "models/gemini-3.8-flash-tts", "supportedGenerationMethods": ["generateContent"]}]

    def speak(self, model, speech, voice):
        Voice.said.append(speech)
        return pcm * 2, 24000


speech = ai.dictation_speech(TMP, "2027-01-01")
ok(len(speech) == 2 and "きのう" in speech[0], "dictation_speech: chữ sẽ đọc của 2 câu chép")
ok(ai.dictation_speech(TMP, "2026-01-01") == [], "số không có → rỗng")
ai.make_voices(Voice("x" * 39), TMP, speech[:1], "Kore")
Voice.said.clear()
ev = []
res = ai.make_audio(Voice("x" * 39), TMP, "2027-01-01", "chinh_ta", "Kore", "", None,
                    lambda s: ai.cached_voice(TMP, s, "Kore"), lambda: ev.append(len(paper.Library(TMP).audio("2027-01-01")["chinh_ta"])))
ok(Voice.said == speech[1:], "câu 1 đã có giọng trong kho → chỉ gọi Gemini cho câu 2")
ok(len(ev) == 2, "on_dict gọi sau từng câu chép (%s)" % ev)
ok(res["left"] == 0 and not res["error"] and ai.audio_todo(TMP, "2027-01-01", "chinh_ta") == [], "đủ giọng đọc, không còn thiếu")
ok(all(a and a.get("thuong") for a in paper.Library(TMP).audio("2027-01-01")["chinh_ta"]), "số báo nghe được cả 2 câu")

print("== 7. Nối dây")


def src(*p):
    with open(os.path.join(ADDON, *p), encoding="utf-8") as f:
        return f.read()


init, pj = src("__init__.py"), src("web", "paper.js")
start = init[init.index("def ai_start(reason"):init.index("def ai_start_all(")]
ok(start.index("return res            # 1.36.7") < start.index("ai.make_audio("), "ai_start: viết xong trả về ngay, không làm giọng đọc trong cùng việc")
done = init[init.index("def _ai_done("):init.index("# 1.20: 花暦")]
ok(done.rstrip().split("_ai_audio_next()")[-1].count("def ") == 0 and "_ai_audio_next()" in done, "_ai_done: cuối cùng mới nối việc giọng đọc (sau báo kế tiếp)")
ok("s not in coming" in init and '_ai["cau"] if _ai["running"]' in init, "voice_start: bỏ câu mà việc giọng đọc của báo đang làm")
ok("1–2 phút" not in pj and "gõ đúng chữ Hán" not in pj, "không còn câu \"1–2 phút\" / \"gõ đúng chữ Hán\"")
ok("ja_core.py" in os.listdir(ADDON) and not re.search(r"^\s*(import|from) (aqt|anki)", src("ja_core.py"), re.M), "ja_core không cần Anki")
cfg = json.loads(src("config.json"))
ok(len(cfg) == len(json.loads(src("config.json"))) and not [k for k in cfg if "1367" in k or k in ("ime", "giong_sau")], "không thêm mục config")

print("KẾT QUẢ: %d/%d" % (N - BAD, N) + ("" if not BAD else " — %d LỖI" % BAD))
sys.exit(1 if BAD else 0)
