"""1.39.1 — kiểm tra lại mã 1.36.7 → 1.39.0 (01/01/2027), các tình huống bộ test trước chưa có.

A. công trình: khởi công lúc đồng hồ máy chạy nhanh rồi chỉnh lại thì vẫn có công (1.39.0: đứng ở 0); 600 người ôn đều 60 ngày mà đồng hồ
   lâu lâu sai: không ai bị kẹt;
B. công trình: 800 người chơi ngẫu nhiên (ôn / nghỉ / ôn điện thoại về muộn / đổi công trình / trang hoàng) — không mất công đã góp, một ngày
   tối đa 1 công, không có công ở ngày không ôn, không trả xu hai lần, lưu rồi đọc lại y nguyên;
C. ví + sổ làng + tầng 2: 120 ví × 70 lệnh bừa, chèn lỗi ghi ngẫu nhiên — xu khớp sổ tính riêng từng xu, hỏng thì không đổi gì;
D. chép chính tả: 3.000 câu gõ trộn kanji / kana đều nhận, 3.000 câu sai một kana đều bắt được; chia cách đọc lệch ở câu dài không treo;
E. giao diện trong Chromium (test_1391.js);
F. hợp đồng dữ liệu: không thêm khoá collection, config.json y nguyên 1.39.0.
Chạy: python3 tests/core/test_1391.py ADDON"""
import datetime as dt
import hashlib
import io
import contextlib
import json
import os
import random
import re
import subprocess
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ADDON = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "kotoba_batake"))
sys.path.insert(0, ADDON)
sys.path.append(os.path.join(HERE, "..", "stubs"))
results: list[bool] = []


def ok(cond: object, msg: str) -> None:
    results.append(bool(cond))
    print(("  ✓ " if cond else "  ✗ ") + msg)


import garden_core as core  # noqa: E402
import ja_core as J  # noqa: E402
import vil_core as V  # noqa: E402

backup = V.backup
DAY = dt.timedelta(days=1)
D0 = dt.date(2027, 1, 1)
iso = dt.date.isoformat


def again(st: dict) -> dict:
    return V.clean(json.loads(json.dumps(st)))


print("== A. đồng hồ máy sai")
for ahead in (1, 30, 365):
    counts = {iso(D0 - i * DAY): 50 for i in range(1, 31)}
    st = V.empty()
    V.start(st, "hashi", D0 + ahead * DAY, counts)
    for k in range(6):
        counts[iso(D0 + k * DAY)] = 60
        st = again(st)
        V.accrue(st, D0 + k * DAY, counts)
    ok(st["b"]["hashi"]["d"] == iso(D0 + 5 * DAY), f"khởi công lúc đồng hồ nhanh {ahead} ngày, chỉnh lại rồi ôn đủ 6 ngày → xây xong")
stuck = []
for seed in range(600):
    R = random.Random(seed + 9000)
    counts = {iso(D0 - i * DAY): 40 for i in range(1, 31)}
    st, real = V.empty(), D0
    V.start(st, R.choice(V.options(st)), real, counts)
    for _ in range(60):
        real += DAY
        counts[iso(real)] = 60
        V.accrue(st, real, counts)
        if R.random() < .1:
            V.accrue(st, real + DAY * R.choice([-400, -40, -1, 1, 30, 400, 3000]), counts)
        if not st["cur"] and V.options(st):
            V.start(st, R.choice(V.options(st)), real + DAY * R.choice([0, 0, 0, 2, 40, 900]), counts)
        st = again(st)
    if len(V.done_ids(st)) < 4:
        stuck.append((seed, len(V.done_ids(st)), st["cur"], st["from"]))
ok(not stuck, f"600 người ôn đều 60 ngày, đồng hồ lâu lâu sai: {len(stuck)} người bị kẹt {stuck[:2]}")

print("== B. người chơi ngẫu nhiên")
bad: list = []
for seed in range(800):
    R = random.Random(seed)
    counts, st, today = {}, V.empty(), D0
    for i in range(1, 31):
        if R.random() < .7:
            counts[iso(D0 - i * DAY)] = R.randint(1, 200)
    for step in range(R.randint(20, 90)):
        today += DAY * R.choice([0, 0, 1, 1, 1, 2, 5, 40 if R.random() < .05 else 1])
        if R.random() < .8:
            counts[iso(today)] = counts.get(iso(today), 0) + R.randint(0, 120)
        if R.random() < .15:                       # điện thoại đồng bộ về muộn
            k = iso(today - DAY * R.randint(1, 6))
            counts[k] = counts.get(k, 0) + R.randint(1, 150)
        had, was = {b: V.points(st, b) for b in st["b"]}, set(V.done_ids(st))
        V.accrue(st, today, counts)
        if R.random() < .3 and V.options(st):
            b = R.choice(V.options(st))
            paid = b in st["b"]
            if V.start(st, b, today, counts) and paid:
                bad.append((seed, step, "trả xu hai lần"))
        plain = [b for b in V.done_ids(st) if not st["b"][b]["u"]]
        if plain and R.random() < .1:
            V.upgrade(st, R.choice(plain), today)
        bad += [(seed, step, "mất công", b) for b, p in had.items() if V.points(st, b) < p]
        bad += [(seed, step, "quá 1 công", d) for d, row in st["log"].items() if sum(row.values()) > V.FULL]
        bad += [(seed, step, "công ở ngày không ôn", d) for d, row in st["log"].items() if sum(row.values()) and not counts.get(d)]
        if not was <= set(V.done_ids(st)):
            bad.append((seed, step, "công trình đã xong biến mất"))
        if again(st) != st:
            bad.append((seed, step, "lưu rồi đọc lại khác"))
        V.view(st, today, counts)
        st = again(st)
ok(not bad, f"800 người chơi ngẫu nhiên: {len(bad)} vi phạm {bad[:3]}")

print("== C. lệnh bừa + lỗi ghi")


class Col:
    def __init__(self) -> None:
        self.c: dict = {}
        self.fail = self.n = 0

    def get_config(self, k, default=None):
        return json.loads(json.dumps(self.c[k])) if k in self.c else default

    def set_config(self, k, v, **_kw):
        self.n += 1
        if self.fail and self.n == self.fail:
            raise RuntimeError("disk full")
        self.c[k] = json.loads(json.dumps(v))

    def remove_config(self, k):
        self.c.pop(k, None)


UP = {r["id"]: r["price"] for r in core.UP_ROOMS}
bad, n_ok, n_broken = [], 0, 0
for seed in range(120):
    R = random.Random(seed)
    col, d = Col(), tempfile.mkdtemp(prefix="kb1391")
    state = core.GardenState(os.path.join(d, "g.json"), col_getter=lambda c=col: c)
    book = V.VilStore(os.path.join(d, "v.json"), col_getter=lambda c=col: c)
    w = state.load()
    w["coins"] = money = R.choice([0, 20000, 60000, 150000])
    w["home"]["house"] = R.choice([5, 7, 7, 7])
    state.save(w)
    today = D0
    counts = {iso(D0 - i * DAY): R.randint(5, 80) for i in range(1, 20)}
    for step in range(70):
        before, cost, k, act = json.dumps(col.c, sort_keys=True), 0, R.random(), "ngày"
        col.n, col.fail = 0, R.randint(1, 3) if R.random() < .12 else 0
        armed = col.fail
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                if k < .15:
                    today += DAY * R.randint(1, 4)
                    counts[iso(today)] = R.randint(0, 120)
                elif k < .6:
                    b = R.choice(list(V.BUILDINGS) + ["castle", "", "__class__"])
                    act = ("khởi công " if k < .45 else "trang hoàng ") + b
                    st = book.load()
                    V.accrue(st, today, counts)
                    price = V.start(st, b, today, counts) if k < .45 else V.upgrade(st, b, today)
                    if price:
                        state.pay_with(price, [book.write(st)])
                    else:
                        book.save(st)
                    cost = price
                elif k < .68:
                    act = "mở rộng nhà"
                    state.open_rooms()
                    cost = core.NHA_PRICE
                elif k < .85:
                    r = R.choice(list(UP) + ["cellar", "", "room", "village"])
                    act = "tầng 2 " + r
                    state.open_upper(r)
                    cost = UP[r]
                else:
                    sc = R.choice(["village", "hill", "house", "parlor", "attic"])
                    act = "đặt ở " + sc
                    opened = sc in state.load()["home"]["rooms"]
                    state.place(sc, "desk", R.randint(-1, 11), R.randint(-1, 4))
                    if not opened:
                        bad.append((seed, step, act, "đặt được ở cảnh chưa mở / không cho đặt"))
            n_ok += 1
        except (core.HomeError, V.VilError, backup.StoreFailed) as err:
            n_broken += bool(armed and col.n >= armed)
            if json.dumps(col.c, sort_keys=True) != before:
                bad.append((seed, step, act, "báo lỗi mà dữ liệu đã đổi", str(err)[:50]))
        except Exception as err:          # xây tiếp (0 xu) ghi thẳng bằng VilStore.save: lỗi ghi đi lên nguyên dạng, _on_vil bắt và báo một câu
            n_broken += 1
            if not (armed and str(err) == "disk full") or json.dumps(col.c, sort_keys=True) != before:
                bad.append((seed, step, act, "lỗi lạ", repr(err)[:80]))
        col.fail = 0
        money -= cost
        w = state.load()
        if w["coins"] != money or money < 0:
            bad.append((seed, step, act, "sai xu", money, w["coins"]))
            money = w["coins"]
        rooms = w["home"]["rooms"]
        if any(r in rooms for r in UP) and not all(r in rooms for r in core.SIDE_IDS):
            bad.append((seed, step, act, "tầng 2 khi chưa mở rộng nhà"))
        st = book.load()
        if V.clean(book.payload(st)) != st:
            bad.append((seed, step, act, "sổ làng ghi lại khác"))
ok(not bad and n_ok > 1500 and n_broken > 30, f"120 ví × 70 lệnh: {n_ok} lệnh chạy, {n_broken} lần ghi hỏng giữa chừng, {len(bad)} vi phạm {bad[:3]}")

print("== D. chép chính tả tiếng Nhật")
WORDS = [("昨日", "きのう"), ("今日", "きょう"), ("友達", "ともだち"), ("引っ越した", "ひっこした"), ("食べました", "たべました"), ("学校", "がっこう"),
         ("三十分", "さんじゅっぷん"), ("駅前", "えきまえ"), ("雨", "あめ"), ("降り出した", "ふりだした"), ("静かな", "しずかな"), ("図書館", "としょかん"),
         ("読んで", "よんで"), ("発表会", "はっぴょうかい"), ("待ち合わせ", "まちあわせ"), ("買い物", "かいもの"), ("思い出す", "おもいだす")]
PARTS = ["は", "が", "を", "に", "で", "と", "から", "まで", "も", "、", "ね", "。", "パン", "コーヒー", "です", "ました"]
miss, leak = [], []
for seed in range(3000):
    R = random.Random(seed)
    toks = [t for _ in range(R.randint(2, 7)) for t in (R.choice(WORDS), (R.choice(PARTS), ""))]
    line = J.Line(True)
    for s, r in toks:
        line.token(s, r) if r else line.plain(s)
    typed = J.norm("".join(R.choice([s, r]) if r else s for s, r in toks))
    if line.cost(typed, J.lexicon([typed], [])) != 0:
        miss.append(typed)
    kana = J.norm("".join(r or s for s, r in toks))
    i, other = R.randrange(len(kana)), R.choice("あかさたなはまやらわんつきしも")
    wrong = kana[:i] + R.choice(["", other, kana[i] + other]) + kana[i + 1:]
    if wrong != kana and line.cost(wrong, J.lexicon([wrong], [])) < J.INF:
        leak.append(wrong)
ok(not miss, f"3.000 câu gõ trộn kanji / kana: {len(miss)} câu bị chấm sai {miss[:2]}")
ok(not leak, f"3.000 câu sai một kana: {len(leak)} câu lọt {leak[:2]}")
code = "import sys; sys.path.insert(0, %r); import ja_core as J; print(len(J.align('山の' * 20 + 'た', 'の' * 60 + 'だ')), len(J.align('引っ越した', 'ひっこした')))" % ADDON
t0 = time.time()
try:
    out = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, timeout=10).stdout.split()
except subprocess.TimeoutExpired:
    out = ["treo > 10 giây"]
ok(out == ["0", "1"], f"câu 41 chữ, cách đọc không khớp: trả lời sau {time.time() - t0:.1f} giây, không treo {out}")

print("== E. giao diện (Chromium)")
if subprocess.run(["node", "-e", "require('playwright')"], capture_output=True).returncode == 0:
    js = subprocess.run(["node", os.path.join(HERE, "test_1391.js"), ADDON], capture_output=True, text=True)
    print(js.stdout.rstrip())
    ok(js.returncode == 0, "test_1391.js")
else:
    print("  (không có playwright: bỏ qua)")

print("== F. hợp đồng dữ liệu")
with open(os.path.join(ADDON, "config.json"), "rb") as f:
    ok(hashlib.sha256(f.read().replace(b"\r\n", b"\n")).hexdigest() == "ff3f03423cd84918b3ff16f838fe268c30d2d0cf7329a4b3c4363bc8c5670700", "config.json y nguyên 1.39.0")
keys = set()
for name in sorted(os.listdir(ADDON)):
    if name.endswith(".py"):
        with open(os.path.join(ADDON, name), encoding="utf-8") as f:
            keys |= set(re.findall(r'"(kotoba_batake_[a-z_]+)"', f.read()))
ok(hashlib.sha256(" ".join(sorted(keys)).encode()).hexdigest() == "1bb679b367292dbd54c9a75284f3fd2e6882238179af55489178ecc4a8d78cbc", f"{len(keys)} khoá collection / tên trong mã y nguyên 1.39.0")
n = sum(results)
print(f"KẾT QUẢ: {n}/{len(results)}" + (" — TẤT CẢ OK" if n == len(results) else ""))
sys.exit(0 if n == len(results) else 1)
