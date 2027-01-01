"""1.38.0 — tầng 2 của nhà: Phòng khách / Phòng sách / Gác mái, xây từng gian.

A. danh mục: ba gian, giá, lưới; số đo trong home.js / pets.js / life.js khớp Python;
B. xây: cần mở rộng nhà trước, đủ xu, không tính tiền hai lần, gian nào trước cũng được, id lạ;
C. bày đồ: bìa lưới, ô cửa sổ / cửa trời không treo được, mọi món trong nhà đặt được, tường / sàn riêng, Trang trí thử, tủ lịch Giáng sinh;
D. máy còn bản 1.37.0 / 1.31.3 (mã thật) mở ví có tầng 2, mua + đổi tường + lưu → lên lại 1.38: gian, đồ, tường tầng 2 còn nguyên;
E. dữ liệu hỏng / của bản sau: 400 biến dạng — không ném lỗi, lưu rồi đọc lại ổn định, gian lạ không mất;
F. 3 việc mới của StackChan đúng gian, đủ 5 tiếng;
G. pets.js + life.js trong node (test_138.js): thú không đi xuyên tường / vào gian chưa xây, StackChan đúng tầng;
H. hợp đồng dữ liệu: không thêm khoá collection, config.json y nguyên 1.37.0.
Chạy: ~/.venv-anki/bin/python tests/core/test_138.py ADDON   (không có gói anki vẫn chạy được)"""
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
REF = "10869cc"                       # 1.37.0
sys.path.insert(0, ADDON)
STUBS = os.path.join(HERE, "..", "stubs")
sys.path.append(STUBS)
sys.path.append(HERE)
results: list[bool] = []


def ok(cond: object, msg: str) -> None:
    results.append(bool(cond))
    print(("  ✓ " if cond else "  ✗ ") + msg)


def src(rel: str) -> str:
    with open(os.path.join(ADDON, rel), encoding="utf-8") as f:
        return f.read()


import garden_core as core  # noqa: E402
import lang_core  # noqa: E402
import life_core as life  # noqa: E402

decor = core.decor


class Col:
    """collection tối giản: get_config / set_config như Anki (trả bản sao)."""

    def __init__(self, c: dict | None = None) -> None:
        self.c: dict = json.loads(json.dumps(c)) if c else {}

    def get_config(self, k, default=None):
        return json.loads(json.dumps(self.c[k])) if k in self.c else default

    def set_config(self, k, v, **_kw):
        self.c[k] = json.loads(json.dumps(v))

    def remove_config(self, k):
        self.c.pop(k, None)


tmp = tempfile.mkdtemp(prefix="kb138_")
_n = [0]


def state(col):
    _n[0] += 1
    return core.GardenState(os.path.join(tmp, "st%d.json" % _n[0]), lambda: col)


def house(coins=90000, rooms=True):
    col = Col()
    st = state(col)
    d = st.load(); d["coins"] = coins; st.save(d)
    for _ in range(12):
        try:
            st.build()
        except core.HomeError:
            break
    if rooms:
        st.open_rooms()
    return col, st


def err(fn):
    try:
        fn()
    except core.HomeError as e:
        return str(e)
    return ""


UP = core.UP_IDS
print("== A. danh mục")
ok(UP == ("parlor", "library", "attic") and [r["price"] for r in core.UP_ROOMS] == [3000, 4000, 5000], "ba gian: 3.000 / 4.000 / 5.000 xu")
ok(all(core.ROOM_GRID[r][0] == (10 if r == "library" else 9) for r in UP) and core.ROOM_GRID["attic"][1] == (3, 4, 5), "lưới 9 / 10 / 9 cột")
sub = {"kitchen": "parlor", "room": "library", "bedroom": "attic"}
ok(all(core.ROOM_GRID[a][0] == core.ROOM_GRID[b][0] for a, b in sub.items()), "gian trên rộng bằng gian ngay dưới nó")
cells = [sum(core.ROOM_GRID[r][0] * 3 for r in g) for g in (("room", "kitchen", "bedroom"), ("room", "kitchen", "bedroom") + UP)]
ok(cells == [84, 168], "sàn %d → %d ô" % tuple(cells))
home, pets, lifejs, nha = src("web/home.js"), src("web/pets.js"), src("web/life.js"), src("web/nha_art.js")
X = json.loads(re.sub(r"(\w+):", r'"\1":', re.search(r"const HOUSE3 = .*?X: (\{[^}]*\})", home).group(1)))
LX = json.loads(re.sub(r"(\w+):", r'"\1":', re.search(r"const HOUSE_X = (\{[^}]*\})", lifejs).group(1)))
SEG = json.loads(re.sub(r"(\w+):", r'"\1":', re.search(r"const HSEG = (\{[^}]*\})", pets).group(1)))
W = {r: core.ROOM_GRID[r][0] * 16 for r in core.ROOM_GRID}
ok(all(LX[r] == X[r] + (1000 if r in UP else 0) for r in core.ROOM_GRID), "life.js và home.js cùng toạ độ")
ok(all(LX[r] < SEG[r][0] < SEG[r][1] < LX[r] + W[r] for r in core.ROOM_GRID), "sàn cho thú nằm gọn trong từng gian")
ok(all(s in nha.split("const UPPER")[1] for s in ("parlor:", "library:", "attic:", "classic", "minka", "teahouse", "castle")), "có nền riêng cho 3 gian × 4 kiểu nhà")
ok(all("%s: \"%s\"" % (r["id"], r["name"]) in home and "%s: \"%s\"" % (r["id"], r["name"]) in lifejs for r in core.UP_ROOMS), "tên gian giống nhau ở mọi nơi")

print("== B. xây")
col, st = house(rooms=False)
ok("Mở rộng nhà" in err(lambda: st.open_upper("attic")) and not st.load()["home"]["rooms"], "chưa mở rộng nhà: không xây được, không mất xu")
st.open_rooms(); c0 = st.load()["coins"]
ok(err(lambda: st.open_upper("cellar")) and err(lambda: st.open_upper("")) and err(lambda: st.open_upper("kitchen")) and st.load()["coins"] == c0, "id lạ / gian tầng 1: từ chối, không mất xu")
st.open_upper("attic"); h = st.load()
ok(c0 - h["coins"] == 5000 and h["home"]["rooms"] == ["kitchen", "bedroom", "attic"], "xây Gác mái trước: đúng 5.000 xu")
ok("đã xây" in err(lambda: st.open_upper("attic")) and st.load()["coins"] == h["coins"], "bấm lại: không trừ lần hai")
st.open_upper("parlor"); st.open_upper("library"); h = st.load()
ok(c0 - h["coins"] == 12000 and h["home"]["rooms"] == ["kitchen", "bedroom", "parlor", "library", "attic"], "đủ ba gian: 12.000 xu, thứ tự cố định")
ok(state(col).load()["home"]["rooms"] == h["home"]["rooms"], "đọc lại từ collection: còn nguyên")
_, poor = house(); d = poor.load(); d["coins"] = 2999; poor.save(d)
ok(err(lambda: poor.open_upper("parlor")) and poor.load()["coins"] == 2999 and poor.load()["home"]["rooms"] == ["kitchen", "bedroom"], "thiếu 1 xu: không xây, xu còn nguyên")
ok("kitchen" in state(Col({**col.c})).load()["home"]["rooms"], "có tầng 2 thì tầng 1 luôn mở")

print("== C. bày đồ")
ok(err(lambda: (poor.buy("lamp"), poor.place("attic", "lamp", 1, 1))) != "", "gian chưa xây: không đặt được")
inside = [i for i, v in core.CATALOG.items() if v["scene"] == "room"]
fail, done = [], 0
for i, iid in enumerate(inside):
    room = UP[i % 3]
    if not st.load()["home"]["owned"].get(iid):          # kể cả món quà / món mùa: cho thẳng vào kho
        d = st.load(); d["home"]["owned"][iid] = 1; st.save(d)
    cols = core.ROOM_GRID[room][0]
    rows = (0,) if core.CATALOG[iid]["place"] == "wall" else (1, 2, 3)
    spot = next(((x, y) for y in rows for x in range(cols) if not err(lambda: st.place(room, iid, x, y))), None)
    if spot is None:
        fail.append(iid); continue
    done += 1
    items = st.load()["home"][room]
    if len(items) >= 6:
        for k in range(len(items) - 1, -1, -1):
            st.take(room, k)
ok(done == len(inside) and not fail, "%d món trong nhà đều đặt được ở tầng 2%s" % (done, " — trừ " + ",".join(fail) if fail else ""))
for r in UP:
    for k in range(len(st.load()["home"][r]) - 1, -1, -1):
        st.take(r, k)


def free(iid):          # số món còn trong kho
    h_ = st.load()["home"]
    return h_["owned"].get(iid, 0) - sum(e["id"] == iid for s in ("room",) + core.INNER_IDS for e in h_.get(s) or [])


one = "clock"
hit = {r: [x for x in range(core.ROOM_GRID[r][0]) if err(lambda: (st.place(r, one, x, 0), st.take(r, len(st.load()["home"][r]) - 1)))] for r in UP}
ok(hit == {"parlor": [], "library": list(core.ROOM_WINDOW), "attic": [3, 4, 5]}, "ô tường có cửa: đúng cửa sổ Phòng sách + cửa trời Gác mái %s" % hit)
ok(err(lambda: st.place("attic", one, 9, 0)) and err(lambda: st.place("library", one, 10, 0)) and err(lambda: st.place("parlor", one, -1, 0)), "ngoài bìa lưới: từ chối")
st.buy("lamp"); st.place("attic", "lamp", 2, 2); st.move("attic", 0, 5, 3); e = st.load()["home"]["attic"][0]
ok((e["x"], e["y"]) == (5, 3), "di chuyển trong gian")
st.buy("desk") if not free("desk") else None; st.place("library", "desk", 4, 1); st.place("parlor", one, 2, 0)
st.decor_buy("w_go"); st.decor_use("attic", "wall", "w_go"); st.decor_use("parlor", "floor", "f_hkitchen"); st.decor_use("room", "wall", "w_hlibrary")
use = state(col).load()["more"]["decor"]["use"]
ok(use["attic"].get("wall") == "w_go" and use["parlor"].get("floor") == "f_hkitchen" and use["room"].get("wall") == "w_hlibrary" and not use["library"], "tường / sàn riêng từng gian, lưu rồi đọc lại y nguyên")
dec = col.c[core.MORE_KEY]
ok(set(dec["decor"]["use"]) <= set(decor.ROOMS_1) and dec["decor2"]["use"].get("attic") == {"wall": "w_go"}, "phần tầng 2 nằm ở khoá riêng, phần cũ đúng dạng bản 1.37 hiểu")
slot = {"items": [{"id": "lamp", "x": 1, "y": 1}, {"id": "plant", "x": 3, "y": 2}], "at": 1}
store = core.draft.put(core.draft.clean(None), "attic", 0, slot)
plan = core.draft_plan(st.load(), "attic", store["scenes"]["attic"]["slots"][0])
ok(isinstance(plan, dict) and not err(lambda: core.draft_plan(st.load(), "attic", store["scenes"]["attic"]["slots"][0])), "Trang trí thử dùng được ở tầng 2")
cat = core.home_catalog(st.load())
ok([r["id"] for r in cat["upper"]] == list(UP) and cat["grid"]["library"] == {"cols": 10, "window": list(core.ROOM_WINDOW)}, "danh mục gửi trang: có tầng 2 + lưới từng gian")

print("== D. máy còn bản cũ (mã thật)")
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
d = st.load(); d["coins"] += 20000; st.save(d)
st.buy("plant"); n = 0
for y in (3, 2, 1):
    for x in range(10):
        if n: break
        try: st.place("room", "plant", x, y); n = 1
        except Exception: pass
if hasattr(st, "decor_buy"):
    w = next(k for k in core.decor.WALLS if k not in st.load()["more"]["decor"].get("own", []))
    st.decor_buy(w)
    st.decor_use("kitchen", "floor", "f_hroom")
d = st.load()
json.dump(col.c, open(sys.argv[2], "w", encoding="utf-8"))
print(json.dumps({"n": n, "rooms": d["home"].get("rooms"), "coins": d["coins"]}))
'''
import ma_cu  # noqa: E402

runner = os.path.join(tmp, "chay_cu.py")
with open(runner, "w", encoding="utf-8") as f:
    f.write(RUN)


def snap(s):
    d_ = s.load()
    return {"rooms": d_["home"]["rooms"], "at": {r: sorted((e["id"], e["x"], e["y"]) for e in d_["home"].get(r) or []) for r in UP}, "use": {r: d_["more"]["decor"]["use"][r] for r in UP}}


before = snap(st)
olds = [(REF, "1.37.0")] + [(f[:-7], f[:-7]) for f in sorted(os.listdir(os.path.join(HERE, "..", "fixtures", "ban_cu"))) if f.endswith(".tar.gz")]
ran = 0
for commit, ten in olds:
    try:
        blob = ma_cu.archive(ROOT, commit)
    except OSError:
        print("  (bỏ qua %s: không có mã)" % ten); continue
    od = os.path.join(tmp, "cu_" + commit)
    with tarfile.open(fileobj=io.BytesIO(blob)) as t:
        t.extractall(od)
    code = open(os.path.join(od, "kotoba_batake", "garden_core.py"), encoding="utf-8").read()
    if "def keep_foreign_nha" not in code:          # bản trước 1.24 chưa có "gian" nào — không thuộc phần đã phát hành
        continue
    p = os.path.join(tmp, commit + ".json")
    with open(p, "w", encoding="utf-8") as f:
        json.dump(col.c, f)
    r = subprocess.run([sys.executable, runner, os.path.join(od, "kotoba_batake"), p, STUBS], capture_output=True, text=True)
    if r.returncode:
        ok(False, ten + ": mã cũ lỗi " + r.stderr[-300:]); continue
    info = json.loads(r.stdout.strip().splitlines()[-1])
    with open(p, encoding="utf-8") as f:
        c2 = Col(json.load(f))
    after = state(c2); a = snap(after)
    if "DECOR_KEY" not in code:
        a["use"] = before["use"] if all(not v or v == before["use"][k] for k, v in a["use"].items()) else a["use"]
    ok(a == before and info["n"] == 1 and any(e["id"] == "plant" for e in after.load()["home"]["room"]), "%s mua / đặt / đổi sàn rồi lưu → lên lại: tầng 2 còn nguyên, món mới mua cũng còn%s" % (ten, "" if a == before else " " + json.dumps(a, ensure_ascii=False)[:300]))
    if commit == REF:
        ok(after.load()["more"]["decor"]["use"]["kitchen"].get("floor") == "f_hroom", "… sàn Bếp đổi ở 1.37 cũng còn")
        # ở máy cũ đổi lại tường phòng chính (trên 1.38 đang dùng mẫu của Phòng sách) → lên lại theo mẫu vừa chọn ở máy cũ
        c3 = Col(c2.c); m = c3.c[core.MORE_KEY]; m["decor"]["use"].setdefault("room", {})["wall"] = "w_go"
        ok(state(c3).load()["more"]["decor"]["use"]["room"].get("wall") == "w_go", "… tường phòng chính chọn ở máy cũ thắng mẫu cũ hơn của 1.38")
    ran += 1
ok(ran >= 1, "đã chạy với %d bản cũ" % ran)

print("== E. dữ liệu hỏng")
rng = random.Random(1380)
junk = [None, 0, -1, 1.5, True, "", "attic", "x" * 300, [], {}, [None], {"a": 1}, ["attic", "attic", 5], {"attic": "x"}, {"use": []}, {"use": {"attic": 3}}, {"use": {"attic": {"wall": ["w_go"]}}}]
base = json.dumps(col.c)
bad = []


def walk(o, path=()):
    out = [path]
    if isinstance(o, dict):
        for k in o:
            out += walk(o[k], path + (k,))
    elif isinstance(o, list):
        for i in range(len(o)):
            out += walk(o[i], path + (i,))
    return out


paths = [q for k in (core.NHA_KEY, core.MORE_KEY) for q in walk(json.loads(base)[k], (k,)) if q]
for i in range(400):
    c = json.loads(base)
    q = rng.choice(paths); o = c
    for k in q[:-1]:
        o = o[k]
    o[q[-1]] = json.loads(json.dumps(rng.choice(junk)))
    cc = Col(c)
    try:
        s1 = state(cc); d1 = s1.load()
        if d1.get("damaged") or getattr(s1, "_damaged", False):
            continue
        rooms = d1["home"]["rooms"]
        assert rooms == [r for r in core.INNER_IDS if r in rooms], "thứ tự gian"
        assert all(isinstance(e, dict) and 0 <= e["x"] < core.ROOM_GRID[r][0] and 0 <= e["y"] < 4 for r in core.INNER_IDS for e in d1["home"].get(r) or []), "đồ ngoài lưới"
        s1.save(d1); a1 = snap(s1); a2 = snap(state(Col(cc.c)))
        assert a1 == a2, "lưu rồi đọc lại khác"
        json.dumps(core.home_catalog(d1))
    except Exception as ex:  # noqa: BLE001
        bad.append((q, repr(ex)[:120]))
ok(not bad, "400 biến dạng: không lỗi, lưu rồi đọc lại ổn định" + (" — " + str(bad[:3]) if bad else ""))
c = json.loads(base); c[core.NHA_KEY]["rooms"].append("cellar"); c[core.NHA_KEY]["places"]["cellar"] = [{"id": "lamp", "x": 0, "y": 1}]
c[core.MORE_KEY]["decor2"]["use"]["cellar"] = {"wall": "w_go"}; c[core.MORE_KEY]["decor2"]["z"] = 5
cc = Col(c); s1 = state(cc); d = s1.load(); d["coins"] += 1; s1.save(d); s1.decor_use("attic", "wall", "")
ok("cellar" in cc.c[core.NHA_KEY]["rooms"] and cc.c[core.NHA_KEY]["places"].get("cellar") and cc.c[core.MORE_KEY]["decor2"]["use"].get("cellar") == {"wall": "w_go"} and cc.c[core.MORE_KEY]["decor2"].get("z") == 5,
   "gian của bản sau này (gian thứ bảy): giữ hộ khi bản này lưu")
ok("attic" not in cc.c[core.MORE_KEY]["decor2"]["use"], "bỏ mẫu của Gác mái: về theo kiểu nhà thật")
col0, st0 = house(); st0.decor_buy("w_go"); st0.decor_use("kitchen", "wall", "w_go")
ok("decor2" not in col0.c[core.MORE_KEY] and not set(col0.c[core.NHA_KEY].get("rooms")) & set(UP), "chưa xây tầng 2: dữ liệu lưu y như 1.37")

print("== F. việc mới của StackChan")
new = {"gorogoro": "parlor", "honerabi": "library", "tenmado": "attic"}
ok(all(life.ACTS[k].get("rooms") == (r,) or list(life.ACTS[k].get("rooms")) == [r] for k, r in new.items()) and len([k for k in life.ACTS if not k.startswith("v_")]) == 84, "3 việc, mỗi gian một việc, tổng %d" % len(life.ACTS))
ok(all(lang_core.item(lang_core.ACTS, k, g)[0] for k in new for g in ("en", "zh", "ko", "de", "fr")), "đủ chữ ở 5 thứ tiếng")

print("== G. thú + StackChan (node)")
r = subprocess.run(["node", os.path.join(HERE, "test_138.js"), ADDON], capture_output=True, text=True)
for line in r.stdout.splitlines():
    print(line)
ok(r.returncode == 0, "test_138.js đạt" + ("" if r.returncode == 0 else " " + r.stderr[-400:]))

print("== H. hợp đồng dữ liệu")
if subprocess.run(["git", "-C", ROOT, "cat-file", "-e", REF], capture_output=True).returncode == 0:
    KEY = re.compile(r'"(kotoba_batake_[a-z_]+)"')
    now_keys = set().union(*(set(KEY.findall(src(f))) for f in os.listdir(ADDON) if f.endswith(".py")))
    old_keys = set()
    od = os.path.join(tmp, "cu_" + REF, "kotoba_batake")
    for f in os.listdir(od):
        if f.endswith(".py"):
            old_keys |= set(KEY.findall(open(os.path.join(od, f), encoding="utf-8").read()))
    now_keys -= {"kotoba_batake_village"}     # 1.39: công trình của làng — khoá mới, test_139.py soát
    ok(now_keys == old_keys, "không thêm / bớt khoá collection %s" % sorted(now_keys ^ old_keys))
    ok(src("config.json") == open(os.path.join(od, "config.json"), encoding="utf-8").read(), "config.json y nguyên 1.37.0")
shutil.rmtree(tmp, ignore_errors=True)
print("KẾT QUẢ: %d/%d" % (sum(results), len(results)) + (" — TẤT CẢ OK" if all(results) else ""))
sys.exit(0 if all(results) else 1)
