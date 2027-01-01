"""1.36.7: chấm câu chép chính tả tiếng Nhật — gõ kanji, hiragana hay trộn hai kiểu đều được.

Góp ý người chơi (01/01/2027): "dictation tiếng nhật nhận cả kanji và hiragana". Trước 1.36.7 câu gõ phải khớp NGUYÊN câu
theo một trong hai kiểu (đủ kanji như câu gốc, hoặc toàn kana): きのうの夜 (gốc 昨日の夜) bị chấm sai, cả ３０ cỡ đầy và
下さい (gốc ください). Nay so từng chỗ một:

- mỗi từ có furigana: viết kanji hay kana đều được, từng cụm kanji trong từ cũng vậy (引っこした, 友だち);
- số: 30 = ３０ = 三十 = さんじゅう;
- câu gốc viết kana mà gõ kanji: nhận khi biết cách đọc — từ bộ gõ (trang gửi kèm cặp [chữ, kana đã gõ]), từ vựng của deck /
  báo, hoặc bảng chữ hay gặp ở dưới;
- câu không có furigana (câu ví dụ trong deck): máy không biết cách đọc chữ Hán → gõ kana ở chỗ đó vẫn nhận, nhưng báo lại
  để người học tự so ("loose").

Cách làm: câu gốc thành một "đường kana" (từng chữ kana là một ô) + các cạnh tắt (cụm kanji đi từ ô a tới ô b); câu gõ đúng
khi đi hết được đường. Không dùng mạng, không dùng từ điển ngoài. File này không import aqt / anki.
"""

from __future__ import annotations

import re
import unicodedata
from typing import Any, Iterable

KANJI_CH = r"\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3005\u3006\u3007"
KANJI_RE = re.compile("[" + KANJI_CH + "]")
HIRA_RE = re.compile(r"^[\u3041-\u3096\u309d\u309e\u30fc]+$")
# giống paper_core.PUNCT_RE (chép lại để file này không phụ thuộc ngược) + gạch ngang, dấu ngoặc khác
PUNCT_RE = re.compile(r"[\s\u3000。、．，！？!?.,「」『』（）()…・〜～\"'“”‘’【】\[\]《》〈〉―—–◆♪]")
RUN_RE = re.compile("[0-9" + KANJI_CH + "]+")       # cụm kanji (có thể kèm số: 30名)
NUM_CH = "一二三四五六七八九十百千万〇"
MAX_LEN = 400
INF = 10 ** 6


def norm(s: Any) -> str:
    """Bỏ dấu câu, cỡ đầy → cỡ thường (３０ → 30, ｶﾅ → カナ), katakana → hiragana, ヶ / ヵ → か."""
    t = unicodedata.normalize("NFKC", PUNCT_RE.sub("", s if isinstance(s, str) else ""))
    t = PUNCT_RE.sub("", t)
    out = "".join(chr(ord(c) - 0x60) if "\u30a1" <= c <= "\u30f6" else c for c in t)
    return out.replace("\u3095", "か").replace("\u3096", "か").lower()[:MAX_LEN]


# ---------------------------------------------------------------------------
# Số
# ---------------------------------------------------------------------------

_D = ("", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう")
_KD = "〇一二三四五六七八九"


def _small(n: int) -> str:
    """1–9999 → kana."""
    th, h, t, o = n // 1000, n // 100 % 10, n // 10 % 10, n % 10
    out = ""
    if th:
        out += {1: "せん", 3: "さんぜん", 8: "はっせん"}.get(th, _D[th] + "せん")
    if h:
        out += {1: "ひゃく", 3: "さんびゃく", 6: "ろっぴゃく", 8: "はっぴゃく"}.get(h, _D[h] + "ひゃく")
    if t:
        out += ("" if t == 1 else _D[t]) + "じゅう"
    return out + _D[o]


def _kan(n: int) -> str:
    """1–9999 → 三百二十."""
    out = ""
    for unit, k in ((1000, "千"), (100, "百"), (10, "十")):
        d = n // unit % 10
        if d:
            out += ("" if d == 1 else _KD[d]) + k
    return out + (_KD[n % 10] if n % 10 else "")


def number_kana(digits: str) -> list[str]:
    """Các cách đọc của một số viết bằng chữ số (kể cả âm ngắt trước lượng từ: いっ, ろっ, はっ, じゅっ, ひゃっ)."""
    if not digits.isdigit() or len(digits) > 8:
        return []
    n = int(digits)
    if n == 0:
        return ["ぜろ", "れい"]
    man, low = n // 10000, n % 10000
    base = ((_small(man) + "まん") if man else "") + (_small(low) if low else "")
    out = [base]
    for tail, alts in (("よん", ("し", "よ")), ("なな", ("しち",)), ("きゅう", ("く",)), ("いち", ("いっ",)), ("ろく", ("ろっ",)),
                       ("はち", ("はっ",)), ("じゅう", ("じゅっ", "じっ")), ("ひゃく", ("ひゃっ",))):
        if base.endswith(tail):
            out += [base[:-len(tail)] + a for a in alts]
    return out


def number_kanji(digits: str) -> list[str]:
    """30 → 三十; 2026 → 二千二十六, 二〇二六."""
    if not digits.isdigit() or len(digits) > 8:
        return []
    n = int(digits)
    out = ["".join(_KD[int(c)] for c in digits)]
    if n:
        man, low = n // 10000, n % 10000
        out.append(((_kan(man) + "万") if man else "") + (_kan(low) if low else ""))
    return list(dict.fromkeys(out))


def _from_kanji(s: str) -> str | None:
    """三十 → 30 (chỉ số ≤ 99.999.999 viết chuẩn); không phải số → None."""
    if all(c in _KD for c in s):
        return "".join(str(_KD.index(c)) for c in s)
    total = part = 0
    cur: int | None = None
    for c in s:
        if c in _KD:
            if cur is not None:
                return None
            cur = _KD.index(c)
        elif c in "十百千":
            part += (1 if cur is None else cur) * {"十": 10, "百": 100, "千": 1000}[c]
            cur = None
        else:      # 万
            total += (part + (cur or 0) or 1) * 10000
            part, cur = 0, None
    return str(total + part + (cur or 0))


def run_labels(run: str) -> list[str]:
    """Mọi cách viết của một cụm kanji / số: 30名 ↔ 三十名, 一人 ↔ 1人."""
    out = [run]
    m = re.search(r"[0-9]+", run)
    if m:
        out += [run[:m.start()] + k + run[m.end():] for k in number_kanji(m.group())]
    else:
        m = re.match("[" + NUM_CH + "]+", run)
        d = _from_kanji(m.group()) if m else None
        if m and d:
            out.append(d + run[m.end():])
    return list(dict.fromkeys(out))


def _units(run: str) -> list[str]:
    """Cụm → từng đơn vị (một kanji, hoặc cả một số)."""
    return re.findall(r"[0-9]+|[^0-9]", run)


def _cap(units: Iterable[str]) -> int:
    """Số kana dài nhất mà các đơn vị này có thể đọc thành (khi chỉ viết kana một phần của cụm)."""
    return sum(14 if u[0].isdigit() else 3 for u in units)


# ---------------------------------------------------------------------------
# Tách cách đọc theo cụm kanji
# ---------------------------------------------------------------------------


def align(surf: str, read: str, limit: int = 12) -> list[list[tuple[str, int, int]]]:
    """Các cách chia cách đọc cho từng cụm kanji: align("引っ越した", "ひっこした") → [[("引", 0, 1), ("越", 2, 3)]]."""
    segs: list[tuple[bool, str]] = []
    pos = 0
    for m in RUN_RE.finditer(surf):
        if m.start() > pos:
            segs.append((False, surf[pos:m.start()]))
        segs.append((True, m.group()))
        pos = m.end()
    if pos < len(surf):
        segs.append((False, surf[pos:]))
    out: list[list[tuple[str, int, int]]] = []
    dead: set[tuple[int, int]] = set()          # 1.39.1: chỗ đã thử mà không đi tới cuối — không thử lại (câu dài, cách đọc lệch)

    def go(k: int, p: int, acc: list[tuple[str, int, int]]) -> None:
        if len(out) >= limit or (k, p) in dead:
            return
        had = len(out)
        if k == len(segs):
            if p == len(read):
                out.append(acc)
            return
        is_run, s = segs[k]
        if not is_run:
            if read.startswith(s, p):
                go(k + 1, p + len(s), acc)
        else:
            for e in range(p + 1, len(read) + 1):
                go(k + 1, e, acc + [(s, p, e)])
        if len(out) == had:
            dead.add((k, p))
    if segs and read:
        go(0, 0, [])
    return out


# ---------------------------------------------------------------------------
# Từ vựng phụ: chữ → cách đọc (câu gốc viết kana, người học gõ kanji)
# ---------------------------------------------------------------------------

# Chữ bộ gõ hay tự đổi trong khi báo / sách viết kana, và chữ sơ cấp hay gặp. Cụm kanji, không kèm okurigana.
_COMMON = """
下 くだ した さ|出来 でき|出 で だ|居 い|有 あ|在 あ|無 な|良 よ い|好 す|行 い ゆ おこな|来 き く こ|見 み|聞 き|言 い ゆ|思 おも
分 わ わか|判 わか|解 わか|知 し|食 た|飲 の|買 か|書 か|読 よ|話 はな はなし|会 あ|合 あ|待 ま|持 も|使 つか|作 つく|入 い はい
帰 かえ|歩 ある|走 はし|立 た|座 すわ|寝 ね|起 お|始 はじ|初 はじ はつ|終 お|教 おし|習 なら|覚 おぼ|忘 わす|遊 あそ|働 はたら
休 やす|住 す|着 き つ|付 つ|就 つ|点 つ|掛 か|上 うえ あ のぼ|取 と|撮 と|置 お|開 あ ひら|空 そら あ す|閉 し と|貰 もら
頂 いただ|戴 いただ|呉 く|遣 や|為 ため|成 な|鳴 な|欲 ほ|嬉 うれ|美味 おい|不味 まず|可愛 かわい|綺麗 きれい|奇麗 きれい
凄 すご|素敵 すてき|大好 だいす|多分 たぶん|沢山 たくさん|一杯 いっぱい|全然 ぜんぜん|全部 ぜんぶ|一番 いちばん|一緒 いっしょ
色々 いろいろ|色 いろ|時々 ときどき|時 とき|事 こと ごと|物 もの|者 もの|所 ところ|処 ところ|筈 はず|訳 わけ|様 よう さま
頃 ころ ごろ|位 くらい ぐらい|程 ほど|方 ほう かた|丈 だけ|迄 まで|等 など ら|何 なに なん|何処 どこ|何時 いつ なんじ|何故 なぜ
何方 どちら どなた|此処 ここ|其処 そこ|彼処 あそこ|此 こ|其 そ|彼 かれ|彼女 かのじょ|誰 だれ|私 わたし わたくし|僕 ぼく|俺 おれ
貴方 あなた|貴女 あなた|皆 みんな みな|達 たち だち|友達 ともだち|子供 こども|子 こ|大人 おとな|人 ひと|男 おとこ|女 おんな
一人 ひとり|二人 ふたり|今 いま|今日 きょう|明日 あした あす|昨日 きのう|毎日 まいにち|今朝 けさ|今年 ことし|去年 きょねん
後 あと のち うし|前 まえ|中 なか じゅう|外 そと|間 あいだ|横 よこ|隣 となり|傍 そば|側 そば がわ|近 ちか|遠 とお|早 はや|速 はや
遅 おそ|高 たか|安 やす|大 おお|小 ちい|新 あたら|古 ふる|長 なが|短 みじか|暑 あつ|熱 あつ|厚 あつ|寒 さむ|冷 つめ ひ|暖 あたた
温 あたた ぬる|涼 すず|面白 おもしろ|楽 たの らく|忙 いそが|難 むずか|優 やさ|易 やさ|元気 げんき|静 しず|賑 にぎ|大切 たいせつ
大丈夫 だいじょうぶ|本当 ほんとう|勿論 もちろん|例 たと|直 す なお|未 ま|又 また|然 しか|丁度 ちょうど|一寸 ちょっと|矢張 やは やっぱ
成程 なるほど|段々 だんだん|度 たび|毎 ごと|御 お ご|茶 ちゃ|飯 はん|御飯 ごはん|弁当 べんとう|菓子 かし|林檎 りんご|苺 いちご
葡萄 ぶどう|蜜柑 みかん|桜 さくら|花 はな|木 き|草 くさ|葉 は|種 たね|犬 いぬ|猫 ねこ|鳥 とり|魚 さかな|水 みず|雨 あめ|雪 ゆき
風 かぜ|山 やま|川 かわ|海 うみ|村 むら|町 まち|街 まち|道 みち|家 いえ うち|部屋 へや|窓 まど|椅子 いす|机 つくえ|鞄 かばん
眼鏡 めがね|傘 かさ|靴 くつ|服 ふく|手紙 てがみ|写真 しゃしん|電話 でんわ|仕事 しごと|学校 がっこう|先生 せんせい|学生 がくせい
客 きゃく|店 みせ|名前 なまえ|声 こえ|音 おと|歌 うた|絵 え|字 じ|夢 ゆめ|心 こころ|気 き|目 め|手 て|足 あし|頭 あたま|顔 かお
体 からだ|朝 あさ|昼 ひる|夜 よる|晩 ばん|春 はる|夏 なつ|秋 あき|冬 ふゆ|笑 わら|泣 な|怒 おこ|驚 おどろ|困 こま|疲 つか
頑張 がんば|手伝 てつだ|助 たす|探 さが|捜 さが|見付 みつ|届 とど|送 おく|貸 か|借 か|返 かえ|渡 わた|払 はら|売 う|変 か へん
替 か|代 か|消 け き|降 ふ お|乗 の|止 と や|泊 と|曲 ま|死 し|生 い う|願 ねが|有難 ありがと ありがた|御免 ごめん|済 す|宜 よろ
挨拶 あいさつ|真 ま|白 しろ|黒 くろ|赤 あか|青 あお|黄色 きいろ|緑 みどり|丸 まる|共 とも|通 とお|依 よ|因 よ|続 つづ|考 かんが
答 こた|調 しら|並 なら|似 に|違 ちが|要 い|痛 いた|若 わか|多 おお|少 すく すこ|強 つよ|弱 よわ|重 おも|軽 かる|明 あか|暗 くら
甘 あま|辛 から|悪 わる|悲 かな|寂 さび|怖 こわ|恥 は|眠 ねむ|急 いそ|動 うご|運 はこ|押 お|引 ひ|切 き|着物 きもの|歌 うた|咲 さ
"""


def _table() -> dict[str, tuple[str, ...]]:
    out: dict[str, tuple[str, ...]] = {}
    for part in _COMMON.replace("\n", "|").split("|"):
        bits = part.split()
        if len(bits) >= 2:
            out[bits[0]] = tuple(dict.fromkeys(out.get(bits[0], ()) + tuple(bits[1:])))
    return out


COMMON = _table()


def lexicon(typed: Iterable[str], words: Iterable[Any] = ()) -> dict[str, set[str]]:
    """Chữ (đã chuẩn hoá) → các cách đọc, chỉ gồm chữ thật sự có trong câu gõ.

    words: cặp (chữ, cách đọc) từ deck / báo / bộ gõ. Cả từ là một mục; từ nào chia được một cách duy nhất thì thêm từng
    cụm kanji (行く|いく → 行|い) để nhận cả dạng chia (行きました)."""
    texts = [t for t in typed if t]
    chars = {c for t in texts for c in t if KANJI_RE.match(c)}
    lex: dict[str, set[str]] = {}
    if not chars:
        return lex

    def add(w: str, r: str) -> None:
        if w != r and any(w in t for t in texts):
            lex.setdefault(w, set()).add(r)
    for w, rs in COMMON.items():
        if w[0] in chars:
            for r in rs:
                add(w, r)
    for row in words:
        try:
            w, r = norm(row[0]), norm(row[1])
        except (TypeError, IndexError, KeyError):
            continue
        if not w or not HIRA_RE.match(r) or not any(c in chars for c in w):
            continue
        add(w, r)
        ways = align(w, r, 2)
        if len(ways) == 1:
            for run, a, b in ways[0]:
                if KANJI_RE.search(run):
                    add(run, r[a:b])
    return lex


# ---------------------------------------------------------------------------
# Đường kana của câu gốc
# ---------------------------------------------------------------------------


class Line:
    """Câu gốc: `cells` = từng ô ("k", chữ kana / ký tự thường) · ("n", số) · ("x", một kanji không biết cách đọc);
    `edges[a]` = [(b, chữ)] đi tắt từ ô a tới ô b bằng cách viết khác; `stop[i]` = ô ngay sau cụm kanji chứa ô "x" thứ i."""

    def __init__(self, wild: bool) -> None:
        self.cells: list[tuple[str, str]] = []
        self.edges: dict[int, list[tuple[int, str]]] = {}
        self.stop: dict[int, int] = {}
        self.wild = wild            # cho gõ kana ở chỗ chữ Hán không biết cách đọc
        self.kanji: set[str] = set()

    def edge(self, a: int, b: int, label: str) -> None:
        if label:
            self.edges.setdefault(a, []).append((b, label))

    def plain(self, raw: str) -> None:
        for piece in PUNCT_RE.split(raw or ""):      # tách ở dấu câu trước: 昨日、友達 là hai cụm
            s = norm(piece)
            pos = 0
            for m in RUN_RE.finditer(s):
                self.cells += [("k", c) for c in s[pos:m.start()]]
                self._blind(m.group())
                pos = m.end()
            self.cells += [("k", c) for c in s[pos:]]

    def _blind(self, run: str) -> None:
        """Cụm kanji / số không có furigana: mỗi kanji (hoặc cả một số) là một ô."""
        base = len(self.cells)
        self.kanji.update(c for c in run if KANJI_RE.match(c))
        for u in _units(run):
            self.cells.append(("n" if u[0].isdigit() else "x", u))
        for i in range(base, len(self.cells)):
            self.stop[i] = len(self.cells)
        for lb in run_labels(run)[1:]:
            self.edge(base, len(self.cells), lb)

    def token(self, surf: str, read: str) -> None:
        s, r = norm(surf), norm(read)
        if not r or r == s or not RUN_RE.search(s) or not HIRA_RE.match(r):
            self.plain(surf)
            return
        self.kanji.update(c for c in s if KANJI_RE.match(c))
        base = len(self.cells)
        self.cells += [("k", c) for c in r]
        for lb in run_labels(s) if RUN_RE.fullmatch(s) else [s]:
            self.edge(base, base + len(r), lb)
        for way in align(s, r):
            for run, a, b in way:
                self._run(base + a, base + b, run)

    def _run(self, a: int, b: int, run: str) -> None:
        for lb in run_labels(run):
            self.edge(a, b, lb)
        u, size = _units(run), b - a
        for i in range(1, len(u)):       # viết kanji một phần: 友だち (友達), 発表かい (発表会)
            left, right = u[:i], u[i:]
            for x in range(len(left), size - len(right) + 1):
                if x <= _cap(left) and size - x <= _cap(right):
                    self.edge(a, a + x, "".join(left))
                    self.edge(a + x, b, "".join(right))

    def cost(self, typed: str, lex: dict[str, set[str]]) -> int:
        """Đi hết được câu: 0 = khớp chắc chắn, n > 0 = có n chữ Hán chỉ gõ kana mà máy không biết cách đọc; INF = sai.

        Đi tới từ đầu câu, chỉ giữ các ô tới được (câu sai dừng sớm): at[p][i] = số chỗ không chắc ít nhất khi đã khớp p
        chữ gõ với i ô đầu."""
        n, m = len(typed), len(self.cells)
        if not n or not m:
            return INF
        kana = "".join(c if k == "k" else "\0" for k, c in self.cells)
        at: list[dict[int, int]] = [{} for _ in range(n + 1)]
        at[0][0] = 0
        by_first: dict[str, list[tuple[str, set[str]]]] = {}
        for w, rs in lex.items():
            by_first.setdefault(w[0], []).append((w, rs))

        def reach(p: int, i: int, c: int) -> None:
            if c < at[p].get(i, INF):
                at[p][i] = c
        for p in range(n):
            if not at[p]:
                continue
            words = [(w, rs) for w, rs in by_first.get(typed[p], []) if typed.startswith(w, p)]
            for i, c in at[p].items():
                if i >= m:
                    continue
                kind, val = self.cells[i]
                if kind == "k":
                    if typed[p] == val:
                        reach(p + 1, i + 1, c)
                else:
                    for lb in run_labels(val):
                        if typed.startswith(lb, p):
                            reach(p + len(lb), i + 1, c)
                    if kind == "n":
                        for r in number_kana(val):
                            if typed.startswith(r, p):
                                reach(p + len(r), i + 1, c)
                    else:
                        self._unknown(typed, p, i, c, lex, reach)
                for b, lb in self.edges.get(i, ()):
                    if typed.startswith(lb, p):
                        reach(p + len(lb), b, c)
                for w, rs in words:
                    for r in rs:
                        if kana.startswith(r, i):
                            reach(p + len(w), i + len(r), c)
        return at[n].get(m, INF)

    def _unknown(self, typed: str, p: int, i: int, c: int, lex: dict[str, set[str]], reach: Any) -> None:
        """Ô i là kanji không có furigana: kana gõ ở đó khớp cách đọc đã biết (của chữ này hoặc cả cụm 昨日) thì chắc chắn
        đúng; không biết thì vẫn nhận — mỗi chữ 1 tới 5 kana (志 = こころざし) — và tính là chỗ phải tự so."""
        part = ""
        for j in range(i + 1, min(self.stop[i], i + 8) + 1):
            part += self.cells[j - 1][1]
            for r in lex.get(part, ()):
                if typed.startswith(r, p):
                    reach(p + len(r), j, c)
        if self.wild:
            for e in range(p + 1, min(len(typed), p + 5) + 1):
                if not ("\u3041" <= typed[e - 1] <= "\u3096" or typed[e - 1] == "ー"):
                    break
                reach(e, i + 1, c + 1)


def readings_known(tokens: Iterable[tuple[str, ...]], words: Iterable[Any]) -> dict[str, set[str]]:
    """Cách đọc đã biết (deck / báo) của các cụm kanji KHÔNG có furigana trong câu gốc."""
    runs = {m.group() for t in tokens if t[0] == "plain" for piece in PUNCT_RE.split(t[1])
            for m in RUN_RE.finditer(norm(piece)) if KANJI_RE.search(m.group())}
    return lexicon(runs, words) if runs else {}


def grade(tokens: list[tuple[str, ...]], extra: Iterable[str], variants: Iterable[str],
          words: Iterable[Any] = ()) -> dict[str, bool]:
    """tokens: paper_core.tokenize(câu gốc). extra: cách viết khác (chữ trơn). variants: câu người học gõ (+ bản romaji đổi
    sang kana). words: cặp (chữ, cách đọc) của deck / báo / bộ gõ.

    Trả {"ok", "loose": có chữ Hán không furigana được gõ bằng kana nên máy không soát được cách đọc,
         "khac": gõ chữ Hán không có trong câu gốc (箸 / 橋, 下さい / ください) — nghe đúng, cách viết khác}."""
    typed = [t for t in dict.fromkeys(norm(v) for v in variants if isinstance(v, str)) if t]
    bad = {"ok": False, "loose": False, "khac": False}
    if not typed:
        return bad
    words = list(words)
    line = Line(True)
    for t in tokens:
        if t[0] == "plain":
            line.plain(t[1])
        else:
            line.token(t[1], t[2])
    lines = [line]
    for x in extra:
        ln = Line(False)                # cách viết khác: không đoán cách đọc (nếu không câu nào cũng "đúng")
        ln.plain(x)
        lines.append(ln)
    lex = lexicon(typed, words)
    for k, rs in readings_known(tokens, words).items():
        lex.setdefault(k, set()).update(rs)
    found: tuple[int, int, str] | None = None
    for k, t in enumerate(typed):
        for ln in lines:
            c = ln.cost(t, lex)
            if c < INF and (found is None or (c, k) < found[:2]):
                found = (c, k, t)
    if found is None:
        return bad
    known = set().union(*(ln.kanji for ln in lines)) | set(NUM_CH)
    return {"ok": True, "loose": found[0] > 0,
            "khac": any(KANJI_RE.match(c) and c not in known for c in found[2])}
