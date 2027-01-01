"""1.39.0 — Công trình của làng (vil_core.py, village.js, village_art.js).

A. danh mục: 12 công trình / 2 cảnh / 3 cỡ, khớp village_art.js, life_core.py, lang_core.py (6 tiếng);
B. mức ôn: nghỉ lâu, ôn ít, ôn rất nhiều; một ngày tối đa 1 công;
C. cộng công: mở vườn bao nhiêu lần, mở muộn mấy ngày cũng ra một kết quả (600 lịch ôn ngẫu nhiên, đối chứng tính tay);
D. chọn: luôn có đủ nhỏ / vừa / lớn khi còn, đổi giữa chừng không mất công / xu, để dành tối đa 3 ngày, chạy hết 12 công trình;
E. xu + sổ ghi một lần: thiếu xu, Anki đang đồng bộ, ghi lỗi ở từng lần ghi → không bao giờ mất xu mà không có công trình;
F. dữ liệu hỏng / của bản sau: 3.000 biến dạng không ném lỗi, công trình lạ giữ nguyên; đọc lỗi thì từ chối ghi;
G. đồng bộ: khoá của làng nằm trong bản chụp + được trả lại; máy còn bản cũ (mã thật) mở rồi lưu → sổ của làng còn nguyên;
H. StackChan: 12 việc mới chỉ làm được khi công trình đã xong; Tin làng;
I. giao diện trong Chromium (test_139.js);
K. hợp đồng dữ liệu: chỉ thêm khoá kotoba_batake_village, config.json y nguyên 1.38.0.
Chạy: python3 tests/core/test_139.py ADDON"""
import collections
import datetime as dt
import io
import json
import os
import random
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ADDON = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "kotoba_batake"))
REF = "a800d12"                       # 1.38.0
sys.path.insert(0, ADDON)
sys.path.append(os.path.join(HERE, "..", "stubs"))
sys.path.append(HERE)
results: list[bool] = []


def ok(cond: object, msg: str) -> None:
    results.append(bool(cond))
    print(("  ✓ " if cond else "  ✗ ") + msg)


def src(rel: str) -> str:
    with open(os.path.join(ADDON, rel), encoding="utf-8") as f:
        return f.read()


import event_core  # noqa: E402
import garden_core as core  # noqa: E402
import lang_core  # noqa: E402
import life_core as life  # noqa: E402
import sync_core  # noqa: E402
import vil_core as V  # noqa: E402

backup = core.backup if hasattr(core, "backup") else __import__("backup_core")


class Col:
    """collection tối giản: get_config / set_config như Anki (trả bản sao); `fail` = lần ghi thứ mấy thì hỏng."""

    def __init__(self, c: dict | None = None) -> None:
        self.c: dict = json.loads(json.dumps(c)) if c else {}
        self.fail = 0
        self.n = 0

    def get_config(self, k, default=None):
        return json.loads(json.dumps(self.c[k])) if k in self.c else default

    def set_config(self, k, v, **_kw):
        self.n += 1
        if self.fail and self.n == self.fail:
            raise RuntimeError("đĩa đầy")
        self.c[k] = json.loads(json.dumps(v))

    def remove_config(self, k):
        self.c.pop(k, None)


tmp = tempfile.mkdtemp(prefix="kb139_")
_n = [0]


def pair(coins=100000, c=None):
    _n[0] += 1
    col = Col(c)
    st = core.GardenState(os.path.join(tmp, "st%d.json" % _n[0]), lambda: col)
    vs = V.VilStore(os.path.join(tmp, "v%d.json" % _n[0]), lambda: col)
    if c is None:
        d = st.load(); d["coins"] = coins; st.save(d)
    return col, st, vs


def err(fn):
    try:
        fn()
    except Exception as e:
        return type(e).__name__ + ": " + str(e)
    return ""


D0 = dt.date(2027, 1, 1)
iso = lambda n: (D0 + dt.timedelta(days=n)).isoformat()          # noqa: E731
ALL = list(V.BUILDINGS)

print("== A. danh mục")
ok(len(ALL) == 12 and {s: sum(b["scene"] == s for b in V.BUILDINGS.values()) for s in V.SCENES} == {"village": 6, "hill": 6}, "12 công trình, mỗi cảnh 6")
ok(all(sum(b["size"] == z for b in V.BUILDINGS.values()) == 4 for z in "sml"), "mỗi cỡ 4 công trình")
ok(all(re.fullmatch(r"[぀-ヿー]+", b["kana"]) and b["ja"] and b["name"] and b["use"] for b in V.BUILDINGS.values()) and len({b["ja"] for b in V.BUILDINGS.values()}) == 12, "tên Việt, tên Nhật, cách đọc kana, công dụng; không trùng")
art, vjs = src("web/village_art.js"), src("web/village.js")
pos = {m[0]: tuple(map(int, m[1:])) for m in re.findall(r"(\w+): \{ x: (\d+), b: (\d+), w: (\d+), h: (\d+) \}", art)}
ok(set(pos) == set(ALL), "village_art.js có hình + chỗ đứng cho đủ 12")
sc_js = {s: set(re.findall(r'"(\w+)"', re.search(s + r": \[([^\]]*)\]", art).group(1))) for s in V.SCENES}
ok(all(sc_js[s] == {k for k, b in V.BUILDINGS.items() if b["scene"] == s} for s in V.SCENES), "cảnh của từng công trình khớp Python")
ok(all(x >= 0 and x + w <= 256 and b <= 76 and b - h >= 0 for x, b, w, h in pos.values()), "mọi công trình nằm trong cảnh 256 × 76")
vac = {k: a for k, a in life.ACTS.items() if k.startswith("v_")}
ok({a["need"][0][4:] for a in vac.values()} == set(ALL) and len(vac) == 12 and len(life.ACTS) == 96, "12 việc mới của StackChan, mỗi công trình một việc (tổng %d)" % len(life.ACTS))
ok(all(a["where"] == V.BUILDINGS[a["need"][0][4:]]["scene"] for a in vac.values()), "việc nằm đúng cảnh của công trình")
ok(all(set(t) == set(ALL) for t in (lang_core.VIL, lang_core.EU["de"]["vil"], lang_core.EU["fr"]["vil"])) and set(lang_core.bundle()["vil"]) == set(ALL), "tên công trình đủ Anh / Trung / Hàn / Đức / Pháp")
ok(all(k in lang_core.ACTS and k in lang_core.EU["de"]["acts"] and k in lang_core.EU["fr"]["acts"] for k in vac), "12 việc mới đủ các tiếng")

print("== B. mức ôn")
day = D0
ok(V.level_of({}, day) == V.LEVEL_MIN == 20, "chưa ôn gì: 20 lượt = 1 công")
ok(V.level_of({iso(-k): 110 for k in range(1, 31)}, day) == 88, "thường ngày 110 lượt → 88 lượt = 1 công")
ok(V.level_of({iso(-k): 9 for k in range(1, 31)}, day) == 20, "ôn rất ít: vẫn 20 lượt")
ok(V.LEVEL_MIN <= V.level_of({iso(-k): 9999 for k in range(1, 31)}, day) <= V.LEVEL_MAX, "ôn rất nhiều: không quá mức trần %d" % V.LEVEL_MAX)
ok(V.day_points(88, 88) == 100 and V.day_points(5000, 88) == 100 and V.day_points(44, 88) == 50 and V.day_points(1, 88) == 1 and V.day_points(0, 88) == 0, "một ngày tối đa 1 công; ôn 1 thẻ cũng nhích")

print("== C. cộng công")
rnd = random.Random(139)
bad = []
for case in range(600):
    bid = rnd.choice(ALL)
    days = 60
    counts = {iso(k): rnd.choice((0, 0, rnd.randint(1, 30), rnd.randint(20, 300))) for k in range(-30, days)}
    st = V.empty()
    today_counts = lambda k: {d: n for d, n in counts.items() if d <= iso(k)}          # noqa: E731
    st["b"][bid] = {"s": iso(0), "x": 0, "c": 0, "d": "", "u": ""}; st["cur"] = bid; st["from"] = iso(0); st["m"] = lv = rnd.randint(20, 120)
    # đối chứng: cộng từng ngày tới khi đủ
    tot, want = 0, ""
    for k in range(days):
        tot += V.day_points(counts[iso(k)], lv)
        if tot >= V.need(bid):
            want = iso(k); break
    once = json.loads(json.dumps(st))
    k = 0
    while k < days and not st["b"][bid]["d"]:      # mở vườn thất thường: có ngày mấy lần, có khi cách 1–20 ngày, giữa ngày mới ôn một phần
        part = today_counts(k); part[iso(k)] = part.get(iso(k), 0) // rnd.choice((1, 1, 2, 3))
        V.accrue(st, D0 + dt.timedelta(days=k), part)
        if rnd.random() < 0.5:
            V.accrue(st, D0 + dt.timedelta(days=k), today_counts(k))
        st = V.clean(json.loads(json.dumps(st)))
        k += rnd.choice((1, 1, 1, 2, 5, 20))
    if not st["b"][bid]["d"]:
        V.accrue(st, D0 + dt.timedelta(days=days - 1), today_counts(days - 1))
    if st["b"][bid]["d"] != want or (not want and V.points(st, bid) != min(tot, V.need(bid))):
        bad.append((case, bid, want, st["b"][bid]["d"], tot, V.points(st, bid)))
ok(not bad, "600 lịch ôn: ngày xong + công góp giống tính tay, mở vườn lúc nào cũng vậy %s" % bad[:2])
st = V.empty(); st["b"]["tokei"] = {"s": iso(0), "x": 0, "c": 0, "d": "", "u": ""}; st.update(cur="tokei", m=50); st["from"] = iso(0)
c = {iso(k): 50 for k in range(3)}
V.accrue(st, D0 + dt.timedelta(days=2), c); p1 = V.points(st, "tokei")
V.accrue(st, D0 + dt.timedelta(days=34), c); V.accrue(st, D0 + dt.timedelta(days=200), c)
ok(p1 == 300 and V.points(st, "tokei") == 300 and st["cur"] == "tokei" and not st["log"], "nghỉ 200 ngày: công trình đứng chờ, không mất công; sổ từng ngày đã gộp lại")
V.accrue(st, D0 + dt.timedelta(days=200), dict(c, **{iso(0): 9999}))
ok(V.points(st, "tokei") == 300, "ngày đã gộp không bị cộng lần nữa")
V.accrue(st, D0 + dt.timedelta(days=201), {iso(201): 0}); a = V.points(st, "tokei"); V.accrue(st, D0 + dt.timedelta(days=201), {iso(201): 30}); V.accrue(st, D0 + dt.timedelta(days=201), {iso(201): 10})
ok(a == 300 and V.points(st, "tokei") == 360, "hoàn tác lượt ôn (30 → 10 lượt) không lấy lại công đã góp")

print("== D. chọn công trình")
counts = {iso(k): 60 for k in range(-30, 400)}
st = V.empty(); seen_opts, trail, k, bad = [], [], 0, []
while len(V.done_ids(st)) < 12 and k < 400:
    today = D0 + dt.timedelta(days=k); cc = {d: n for d, n in counts.items() if d <= iso(k)}
    V.accrue(st, today, cc)
    if not st["cur"] and len(V.done_ids(st)) < 12:
        o = V.options(st); seen_opts.append(tuple(o)); left = 12 - len(V.done_ids(st))
        if len(o) != min(3, left) or len(set(o)) != len(o) or any(st["b"].get(x, {}).get("d") for x in o):
            bad.append((k, o))
        b = o[len(trail) % len(o)]; V.start(st, b, today, cc); trail.append((b, k))
    st = V.clean(json.loads(json.dumps(st))); k += 1
ok(len(V.done_ids(st)) == 12 and not bad, "mỗi ngày ôn đủ: xong cả 12 công trình sau %d ngày, lần nào cũng đủ lựa chọn" % k)
ok(len(set(seen_opts)) == len(seen_opts), "lựa chọn đổi sau mỗi công trình (%d bộ khác nhau)" % len(set(seen_opts)))
ok([V.BUILDINGS[b]["size"] for b in V.options(V.empty())] == ["s", "m", "l"], "lần đầu: một nhỏ, một vừa, một lớn")
st["show"] = []
ok(V.options(st) == [] and not V.news_line(st, D0 + dt.timedelta(days=k), counts), "xong hết: không còn gì để chọn, không nhắc nữa")
st = V.empty(); cc = {iso(k): 20 for k in range(0, 9)}
V.start(st, "hashi", D0, cc)
ok("đang xây" in err(lambda: V.start(st, "hashi", D0, cc)).lower() and "Không có" in err(lambda: V.start(st, "xyz", D0, cc)), "khởi công lần hai / id lạ bị từ chối")
nxt = next(b for b in ALL if b not in V.options(st) and b != "hashi")
ok("chưa tới lượt" in err(lambda: V.start(st, nxt, D0, cc)), "công trình chưa tới lượt chọn thì không khởi công được")
ok("Xây xong rồi mới" in err(lambda: V.upgrade(st, "hashi", D0)), "chưa xong thì chưa trang hoàng được")
V.accrue(st, D0 + dt.timedelta(days=2), {d: n for d, n in cc.items() if d <= iso(2)})
half = V.points(st, "hashi"); other = V.options(st)[0]; p = V.start(st, other, D0 + dt.timedelta(days=2), cc)
ok(half == 300 and V.points(st, "hashi") == 300 and p == V.spec(other)["xu"] and "hashi" in V.options(st) and V.start_price(st, "hashi") == 0, "đổi giữa chừng: cái cũ giữ 3 công, xây tiếp không trả xu lần nữa")
ok(V.points(st, other) == 0, "hôm đổi: công đã tính cho cái cũ không tính lại cho cái mới")
V.start(st, "hashi", D0 + dt.timedelta(days=3), cc)
V.accrue(st, D0 + dt.timedelta(days=8), cc); fin = st["b"]["hashi"]["d"]
ok(fin == iso(5) and st["show"] == ["hashi"] and st["cur"] == "", "quay lại xây tiếp: xong đúng ngày (ngày công thứ 6)")
ok(V.banked(st, D0 + dt.timedelta(days=8), cc) == 300, "xong mà chưa chọn cái mới: để dành")
cc2 = {iso(k): 20 for k in range(0, 30)}
ok(V.banked(st, D0 + dt.timedelta(days=29), cc2) == 300, "để dành không quá 3 ngày")
b2 = V.options(st)[-1]; V.start(st, b2, D0 + dt.timedelta(days=29), cc2)
ok(V.points(st, b2) == 300, "công để dành vào ngay công trình mới")

print("== E. xu + sổ ghi một lần")
col, gs, vs = pair(1000)
s0 = vs.load(); price = V.start(s0, "hashi", D0, {}); e = err(lambda: gs.pay_with(price, [vs.write(s0)]))
ok("HomeError" in e and gs.load()["coins"] == 1000 and V.VIL_KEY not in col.c, "thiếu xu: không trừ, không khởi công")
col, gs, vs = pair(10000)
s0 = vs.load(); price = V.start(s0, "hashi", D0, {}); w = gs.pay_with(price, [vs.write(s0)])
ok(w["coins"] == 8500 and gs.load()["coins"] == 8500 and vs.load()["cur"] == "hashi" and vs.load()["b"]["hashi"]["x"] == 1500, "khởi công Cầu đá: trừ 1.500 xu, ghi vào sổ")
base = json.loads(json.dumps(col.c)); lost, runs = [], 0
for nth in range(1, 9):
    c2, g2, v2 = pair(c=base)
    s1 = v2.load(); s1["cur"] = ""; s1["b"]["hashi"]["d"] = iso(0); pr = V.start(s1, "fune", D0, {})
    c2.fail, c2.n = nth, 0
    e = err(lambda: g2.pay_with(pr, [v2.write(s1)])); c2.fail = 0
    coins, cur = g2.load()["coins"], v2.load()["cur"]; runs += 1
    if (coins, cur) not in ((8500, "hashi"), (4500, "fune")) or (not e) != (cur == "fune"):
        lost.append((nth, coins, cur, e))
ok(not lost, "ghi lỗi ở lần thứ 1…%d: hoặc đủ cả hai, hoặc không đổi gì %s" % (runs, lost[:2]))
if hasattr(backup, "hold"):
    print("  (giữ ghi lúc đồng bộ: test_1355 + e2e)")

print("== F. dữ liệu hỏng / của bản sau")
good = vs.payload(vs.load()); good["b"]["tokei"] = {"s": iso(-20), "x": 8000, "c": 200, "d": "", "u": ""}; good["log"] = {iso(-1): {"hashi": 100}, iso(-2): {"hashi": 40, "tokei": 60}}
JUNK = [None, True, -5, 10 ** 30, 1.5, "", "abc", "2027-13-40", [], [[]], {}, {"a": 1}, float("inf")]


def mutate(x, r):
    if isinstance(x, dict) and x and r.random() < 0.8:
        k_ = r.choice(list(x)); y = dict(x)
        if r.random() < 0.2:
            y.pop(k_)
        elif r.random() < 0.3:
            y[r.choice(["zz", "castle", "2026-12-30", ""])] = r.choice(JUNK)
        else:
            y[k_] = mutate(x[k_], r)
        return y
    return r.choice(JUNK)


bad, r = [], random.Random(1)
for case in range(3000):
    raw = good
    for _ in range(r.randint(1, 4)):
        raw = mutate(raw, r)
    try:
        cst = V.clean(raw)
        cst2 = V.clean(json.loads(json.dumps(cst)))
        V.view(cst, D0, {iso(0): 5}); V.accrue(cst, D0, {iso(0): 50}); V.news_line(cst, D0, {}); V.pseudo_home(cst)
        json.dumps(cst2)
        if V.clean(cst2) != cst2:
            bad.append((case, "không ổn định"))
    except Exception as ex:
        bad.append((case, repr(ex)))
ok(not bad, "3.000 biến dạng: không ném lỗi, đọc lại ổn định %s" % bad[:2])
c3, g3, v3 = pair()
c3.c[V.VIL_KEY] = {"v": 2, "cur": "castle", "m": 40, "from": iso(-3), "b": {"castle": {"s": iso(-3), "x": 9, "k": 1}, "hashi": {"s": iso(-9), "d": iso(-4), "x": 1500, "zz": 7}},
                   "log": {iso(-1): {"castle": 80}}, "show": ["castle", "hashi"], "moi": {"a": 1}}
s3 = v3.load(); V.mark_seen(s3, "hashi"); v3.save(s3); raw = c3.c[V.VIL_KEY]
ok(raw["cur"] == "castle" and raw["b"]["castle"]["k"] == 1 and raw["b"]["hashi"]["zz"] == 7 and raw["log"][iso(-1)]["castle"] == 80 and raw["moi"] == {"a": 1} and raw["v"] == 2 and raw["show"] == ["castle"],
   "sổ của bản sau (công trình / trường lạ) lưu lại vẫn còn nguyên")


class BadCol(Col):
    def get_config(self, k, default=None):
        if k == V.VIL_KEY:
            raise RuntimeError("hỏng")
        return super().get_config(k, default)


bc = BadCol({V.VIL_KEY: {"b": {"hashi": {"s": iso(0)}}}}); vb = V.VilStore(os.path.join(tmp, "hong.json"), lambda: bc)
sb = vb.load()
ok(sb.get("_damaged") and err(lambda: vb.save(sb)) and bc.c[V.VIL_KEY] == {"b": {"hashi": {"s": iso(0)}}} and V.view(sb, D0, {})["damaged"], "đọc lỗi: không ghi sổ trống đè lên")

print("== G. đồng bộ + máy còn bản cũ")
snap = sync_core.snapshot(Col(base)) if hasattr(Col(), "db") else {k: v for k, v in base.items() if k.startswith(sync_core.PREFIX)}
ok(V.VIL_KEY in snap and V.VIL_KEY.startswith(sync_core.PREFIX), "sổ của làng đi cùng bản chụp trước đồng bộ")
RUN = '''import json, sys
sys.path.insert(0, sys.argv[1]); sys.path.append(sys.argv[3])
import garden_core as core
class Col:
    def __init__(s, c): s.c = c
    def get_config(s, k, default=None): return json.loads(json.dumps(s.c[k])) if k in s.c else default
    def set_config(s, k, v, **kw): s.c[k] = json.loads(json.dumps(v))
    def remove_config(s, k): s.c.pop(k, None)
col = Col(json.load(open(sys.argv[2], encoding="utf-8")))
st = core.GardenState(sys.argv[2] + ".st", lambda: col)
d = st.load(); d["coins"] += 500; st.save(d)
for i in core.CATALOG:
    try: st.buy(i); break
    except core.HomeError: pass
else: raise SystemExit("không mua được món nào")
json.dump(col.c, open(sys.argv[2], "w", encoding="utf-8"))
'''
import ma_cu  # noqa: E402

runner = os.path.join(tmp, "chay_cu.py")
with open(runner, "w", encoding="utf-8") as f:
    f.write(RUN)
olds = [REF] + [f[:-7] for f in sorted(os.listdir(os.path.join(HERE, "..", "fixtures", "ban_cu"))) if f.endswith(".tar.gz")]
ran, bad = 0, []
for commit in olds:
    try:
        blob = ma_cu.archive(ROOT, commit)
    except OSError:
        continue
    od = os.path.join(tmp, "cu_" + commit)
    with tarfile.open(fileobj=io.BytesIO(blob)) as t:
        t.extractall(od)
    fn = os.path.join(tmp, "col_%s.json" % commit)
    with open(fn, "w", encoding="utf-8") as f:
        json.dump(base, f)
    q = subprocess.run([sys.executable, runner, os.path.join(od, "kotoba_batake"), fn, os.path.join(HERE, "..", "stubs")], capture_output=True, text=True)
    if q.returncode:
        bad.append((commit, q.stderr[-200:])); continue
    back = json.load(open(fn, encoding="utf-8")); ran += 1
    c5, g5, v5 = pair(c=back)
    if back[V.VIL_KEY] != base[V.VIL_KEY] or v5.load()["cur"] != "hashi" or g5.load()["coins"] < 8000:
        bad.append((commit, "sổ làng đổi"))
ok(ran >= 1 and not bad, "%d bản cũ mở, mua đồ, lưu → sổ của làng còn nguyên %s" % (ran, bad[:2]))

print("== H. StackChan + Tin làng")
sv = V.empty(); sv["b"]["buranko"] = {"s": iso(-9), "x": 0, "c": 0, "d": iso(-2), "u": ""}; sv["b"]["panya"] = {"s": iso(-2), "x": 0, "c": 300, "d": "", "u": ""}
ph = V.pseudo_home(sv)
ok(ph == {"village": [], "hill": [{"id": "vil_buranko"}]} or ph.get("hill") == [{"id": "vil_buranko"}], "chỉ công trình đã xong mới tính")
ok(V.open_scenes(sv) == ["village", "hill"] and V.open_scenes(V.empty()) == ["village"], "Đồi trên làng mở khi có công trình đầu tiên ở đó")
ok("hill" in life.open_scenes(dict(ph, house=0), 5), "StackChan tới được cảnh có công trình")
import event_core as EV
def _tin(top, **kw):
    c = {"today": D0, "paper": {"enabled": True, "unread": 1}, "pets": [{"name": "Mít", "state": "away"}], "vil": {"text": "Làng", "low": False, "top": top}}
    return [x["id"] for x in EV.news(dict(c, **kw))["today"]]
ok(_tin(True)[0] == "vil" and _tin(False).index("vil") > _tin(False).index("pet_away") and "vil" not in _tin(False, vil=None),
   "Tin làng: vừa xây xong / mới có Làng thì lên đầu, còn lại nhường tin báo, thú nuôi")
d_ = lambda k: (D0 - dt.timedelta(days=k)).isoformat()
ok([V.fresh(False, x, D0) for x in (None, d_(0), d_(2), d_(3), d_(400), "hỏng", d_(-5))]
   == [(True, d_(0)), (True, d_(0)), (True, d_(2)), (False, d_(3)), (False, d_(400)), (True, d_(0)), (True, d_(0))]
   and V.fresh(True, None, D0)[0] is False, "câu mời đầu tiên chỉ đứng đầu 3 ngày, đã khởi công thì thôi")
nl = V.news_line(V.empty(), D0, {}); nl2 = V.news_line(dict(sv, cur="panya"), D0, {})
ok(nl and nl2 and "Tiệm bánh mì" in nl2, "Tin làng: “%s” / “%s”" % (nl, nl2))

print("== I. giao diện (Chromium)")
if subprocess.run(["node", "-e", "require('playwright')"], capture_output=True).returncode:
    print("  (bỏ qua: máy không có Playwright)")
else:
    js = subprocess.run(["node", os.path.join(HERE, "test_139.js"), ADDON], capture_output=True, text=True)
    print("\n".join("  " + x for x in (js.stdout or js.stderr[-600:]).strip().splitlines()))
    ok(js.returncode == 0, "test_139.js")

import journal_core as JC
def _nam(y, st):
    days = {(dt.date(2027, 1, 1) - dt.timedelta(days=k)).isoformat(): collections.defaultdict(int, n=5, reviews=5) for k in range(1, 4)}
    return JC.year_view(y, dt.date(2027, 1, 1), days, {}, 20, None, st, (), set(days))["sum"]["best"]
ok((_nam(2027, 3), _nam(2026, 3), _nam(2026, 9)) == (3, 3, 3), "Lịch năm ngày 1/1: kỷ lục năm nay không nhỏ hơn chuỗi đang có; năm cũ vẫn tính riêng")
print("== K. hợp đồng dữ liệu")
od = os.path.join(tmp, "cu_" + REF, "kotoba_batake")
if os.path.isdir(od):
    KEY = re.compile(r'"(kotoba_batake_[a-z_]+)"')
    keys = lambda d: set().union(*(set(KEY.findall(open(os.path.join(d, f), encoding="utf-8").read())) for f in os.listdir(d) if f.endswith(".py")))          # noqa: E731
    ok(keys(ADDON) - keys(od) == {"kotoba_batake_village"} and not keys(od) - keys(ADDON), "chỉ thêm khoá kotoba_batake_village")
    ok(src("config.json") == open(os.path.join(od, "config.json"), encoding="utf-8").read(), "config.json y nguyên 1.38.0")
ok("set_config(" not in src("vil_core.py"), "vil_core không gọi thẳng col.set_config")
shutil.rmtree(tmp, ignore_errors=True)
print("KẾT QUẢ: %d/%d" % (sum(results), len(results)) + (" — TẤT CẢ OK" if all(results) else ""))
sys.exit(0 if all(results) else 1)
