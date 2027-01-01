"""1.37.0 — bé trên khung thẻ, giờ học, 26 món mới, 14 việc mới của StackChan.

A. danh mục DO_ITEMS: đủ trường, giá, không trùng id / tên, nằm ở tầng NHA_KEY, có hình + phần vẽ động hợp lệ trong web/do_art.js;
B. mua / đặt / cất / lưu / đọc lại từng món; bản 1.36.7 (mã thật, `git show`) mở ví đó, mua thêm, lưu → lên lại 1.37 món mới còn nguyên;
   1.36.7 mở ví có món mới: không lỗi, đồ cũ còn nguyên; bản thử (Trang trí thử) nhận món mới;
C. nhãn "Mới" chỉ ở 26 món; việc mới: món cần có thật, đúng trong nhà / ngoài sân, đủ 5 tiếng, không trùng tên;
D. cài đặt ui.be: mặc định on, giá trị lạ → on, kiểu Tập trung tắt, cấu hình cũ đã tắt niềm vui khi ôn thì tắt theo;
E. web/be.js + be_acts.js chạy bằng node (canvas giả): mọi động tác vẽ từ đầu đến cuối ở nhiều bề ngang × mùa không lỗi, không vẽ màu
   lạ; chọn việc theo mùa; đồ xếp giờ nghỉ không lặp; đồng hồ giờ học: chạy, tạm dừng, hết giờ, nghỉ, sang ngày, dữ liệu hỏng;
F. hợp đồng dữ liệu = 1.36.7 : không thêm khoá collection, config.json y nguyên.
Chạy: ~/.venv-anki/bin/python tests/core/test_137.py ADDON   (không có gói anki vẫn chạy được)"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
ADDON = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "kotoba_batake"))
REF = "70fa990"
sys.path.insert(0, ADDON)
STUBS = os.path.join(HERE, "..", "stubs")             # không có gói anki thì dùng tên lớp giả (như test_130)
sys.path.append(STUBS)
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
import more_core as more  # noqa: E402


class Col:
    """collection tối giản: get_config / set_config như Anki (trả bản sao)."""

    def __init__(self) -> None:
        self.c: dict = {}

    def get_config(self, k, default=None):
        return json.loads(json.dumps(self.c[k])) if k in self.c else default

    def set_config(self, k, v, **_kw):
        self.c[k] = json.loads(json.dumps(v))

    def remove_config(self, k):
        self.c.pop(k, None)


DO = core.DO_ITEMS
print("== A. danh mục + hình")
ok(len(DO) == 26 and sum(v["scene"] == "room" for v in DO.values()) == 15 and sum(v["scene"] == "yard" for v in DO.values()) == 11, "26 món: 15 trong nhà, 11 ngoài sân")
ok({v.get("group", "") for v in DO.values() if v["scene"] == "room"} == {"", "kitchen", "bedroom"}, "có đồ cho cả ba gian")
ok(set(DO) <= core.TIER3_ITEMS and set(DO) <= set(core.CATALOG), "lưu ở tầng NHA_KEY")
ok(all(set(v) <= {"name", "price", "scene", "w", "place", "group", "desc"} and v["desc"] and 100 <= v["price"] <= 1000 and v["w"] in (1, 2) for v in DO.values()),
   "đủ trường, giá 160–980 xu (tổng %d xu)" % sum(v["price"] for v in DO.values()))
ok(all((v["place"] == "ground") == (v["scene"] == "yard") for v in DO.values()), "chỗ đặt hợp với cảnh")
names = [v["name"] for k, v in core.CATALOG.items() if k not in DO]
ok(len({v["name"] for v in DO.values()}) == 26 and not {v["name"] for v in DO.values()} & set(names), "tên 26 món không trùng nhau, không trùng %d món cũ" % len(names))
ok(not any(ord(ch) > 0x2fff or 0x2600 <= ord(ch) <= 0x27bf for v in DO.values() for ch in v["name"] + v["desc"]), "không emoji trong tên / mô tả")
js_art = r"""
const fs = require("fs"); eval(fs.readFileSync(process.argv[1] + "/web/do_art.js", "utf8").replace("var GardenDoArt", "global.GardenDoArt"));
const home = fs.readFileSync(process.argv[1] + "/web/home.js", "utf8"), m = home.match(/const P = \{([\s\S]*?)\};/);
const P = eval("({" + m[1] + "})"); let n = 0; const bad = [];
const SPR = {}, GLOW = {}, EXTRA = {}, ALT = {}, box = (c, x, y, w, h, col) => { n++; if (!/^#[0-9a-fA-F]{6}$/.test(String(col)) || ![x, y, w, h].every(Number.isFinite) || w < 0 || h < 0) { bad.push([col, x, y, w, h].join()); } };
const api = GardenDoArt.install({ SPR, GLOW, EXTRA, ALT, P, box }); const out = {};
GardenDoArt.ids.forEach((id) => { const r = SPR[id]; out[id] = { w: r[0].length, h: r.length, rect: r.every((q) => q.length === r[0].length), la: [...new Set(r.join(""))].filter((c) => c !== "." && !P[c]).join("") };
  for (const tod of ["day", "evening", "night"]) { for (let t = 0; t < 30000; t += 370) { if (EXTRA[id]) { EXTRA[id]({ globalAlpha: 1 }, 2, 10, 20, { id, x: t % 7, y: 1 }, t, tod, "yard"); } const f = api.frameOf({ id, x: t % 7 }, t); if (f && (f.length !== r.length || f[0].length !== r[0].length)) { bad.push(id + " khung khác cỡ"); } } } });
console.log(JSON.stringify({ out, n, bad: bad.slice(0, 5), glow: Object.keys(GLOW), extra: Object.keys(EXTRA) }));
"""
art = json.loads(subprocess.run(["node", "-e", js_art, ADDON], capture_output=True, text=True, check=True).stdout)
ok(set(art["out"]) == set(DO), "món nào cũng có hình trong do_art.js, không thừa")
ok(all(v["rect"] and not v["la"] for v in art["out"].values()), "hình là lưới vuông vức, màu đều có trong bảng màu")
bad = [k for k, v in art["out"].items() if v["w"] > DO[k]["w"] * 16 + 4 or v["h"] > (48 if DO[k]["scene"] == "yard" else 34)]
ok(not bad, "bề ngang vừa số ô, chiều cao vừa phòng / sân" + (" — " + ",".join(bad) if bad else ""))
ok(art["n"] > 3000 and not art["bad"], "phần vẽ động: %d lần vẽ ở 3 buổi × 30 giây, không toạ độ / màu hỏng %s" % (art["n"], art["bad"]))
ok(set(art["glow"]) | set(art["extra"]) <= set(DO), "đèn / chuyển động chỉ gắn vào món có thật")

print("== B. mua, đặt, lưu, đọc lại; máy còn bản cũ")
tmp = tempfile.mkdtemp(prefix="kb137_")


def state(mod, col, name):
    st = mod.GardenState(os.path.join(tmp, name + ".json"), lambda: col)
    return st


def fresh(mod, col, name):
    st = state(mod, col, name)
    d = st.load(); d["coins"] = 60000; st.save(d)
    for _ in range(12):
        try:
            st.build()
        except Exception:  # noqa: BLE001 - xây xong
            break
    st.open_rooms()
    return st


col = Col()
st = fresh(core, col, "moi")
st.buy("bench"); st.place("yard", "bench", core.HOUSE_COLS, 2); st.buy("plant"); st.place("room", "plant", 9, 3)
c0 = st.load()["coins"]
fail = []
for iid, v in DO.items():
    st.buy(iid)
ok(c0 - st.load()["coins"] == sum(v["price"] for v in DO.values()), "mua 26 món: trừ đúng tổng giá")
rooms = [("room", core.ROOM_COLS), ("kitchen", core.SIDE_COLS), ("bedroom", core.SIDE_COLS)]
for iid, v in DO.items():
    spots = [("yard", x, y) for y in range(core.YARD_ROWS) for x in range(core.HOUSE_COLS, core.YARD_COLS)] if v["scene"] == "yard" else \
        [(s, x, y) for s, c in rooms for y in ((0,) if v["place"] == "wall" else (1, 2, 3)) for x in range(c)]
    for s, x, y in spots:
        try:
            st.place(s, iid, x, y)
            break
        except core.HomeError:
            continue
    else:
        fail.append(iid)
ok(not fail, "đặt đủ 26 món" + (" — không được: " + ",".join(fail) if fail else ""))


def snap(s):
    h = s.load()["home"]
    return {"own": {k: v for k, v in h["owned"].items() if v}, "at": sorted((sc, e["id"], e["x"], e["y"]) for sc in core.ALL_SCENES + core.SIDE_IDS for e in h.get(sc) or [])}


a = snap(st)
ok(sum(1 for e in a["at"] if e[1] in DO) == 26 and snap(state(core, col, "moi2")) == a, "đọc lại từ collection: còn nguyên")
ok(not (set(json.dumps(col.c.get("kotoba_batake_state"))) and any('"%s"' % k in json.dumps(col.c["kotoba_batake_state"]) for k in DO)), "ví mà bản rất cũ đọc không lẫn id món mới")
old_ok = subprocess.run(["git", "-C", ROOT, "cat-file", "-e", REF], capture_output=True).returncode == 0
if old_ok:
    od = os.path.join(tmp, "cu")
    os.makedirs(od)
    tar = subprocess.run(["git", "-C", ROOT, "archive", REF, "kotoba_batake"], capture_output=True, check=True).stdout
    subprocess.run(["tar", "-x", "-C", od], input=tar, check=True)
    runner = os.path.join(tmp, "chay_cu.py")
    with open(runner, "w", encoding="utf-8") as f:
        f.write('''import json, sys
sys.path.insert(0, sys.argv[1])
sys.path.append(sys.argv[3])
import garden_core as core
class Col:
    def __init__(s, c): s.c = c
    def get_config(s, k, default=None): return json.loads(json.dumps(s.c[k])) if k in s.c else default
    def set_config(s, k, v, **kw): s.c[k] = json.loads(json.dumps(v))
    def remove_config(s, k): s.c.pop(k, None)
col = Col(json.load(open(sys.argv[2], encoding="utf-8")))
st = core.GardenState(sys.argv[2] + ".st", lambda: col)
d = st.load(); lech = [k for k in d["home"]["owned"] if k not in core.CATALOG]
st.buy("lamp"); st.buy("tea"); st.place("room", "tea", 0, 3) if not any(e["x"] == 0 and e["y"] == 3 for e in st.load()["home"]["room"]) else None
d = st.load(); d["coins"] += 7; st.save(d)
json.dump(col.c, open(sys.argv[2], "w", encoding="utf-8"))
print(json.dumps({"lech": lech, "n": len(core.CATALOG), "ghe": [e["id"] for e in d["home"]["yard"]]}))
''')
    p = os.path.join(tmp, "col.json")
    with open(p, "w", encoding="utf-8") as f:
        json.dump(col.c, f)
    r = subprocess.run([sys.executable, runner, os.path.join(od, "kotoba_batake"), p, STUBS], capture_output=True, text=True)
    info = json.loads(r.stdout.strip().splitlines()[-1]) if r.returncode == 0 else {}
    ok(r.returncode == 0 and "bench" in info.get("ghe", []), "1.36.7 mở ví có 26 món mới: không lỗi, đồ cũ còn nguyên" + ("" if r.returncode == 0 else r.stderr[-300:]))
    with open(p, encoding="utf-8") as f:
        col2 = Col(); col2.c = json.load(f)
    b = snap(state(core, col2, "len"))
    ok(all(b["own"].get(k) == 1 for k in DO), "1.36.7 mua thêm + lưu rồi lên lại 1.37: 26 món còn đủ")
    ok([e for e in b["at"] if e[1] in DO] == [e for e in a["at"] if e[1] in DO], "chỗ đặt của 26 món còn nguyên")
    ok(b["own"].get("lamp") == 1 and b["own"].get("tea") == 1, "món mua ở 1.36.7 cũng còn")
else:
    print("  (bỏ qua vòng bản cũ: không có commit %s)" % REF)
before = st.load()["coins"]
idx = next(i for i, e in enumerate(st.load()["home"]["yard"]) if e["id"] == "leutrai")
st.take("yard", idx)
ok(st.load()["home"]["owned"]["leutrai"] == 1 and st.load()["coins"] == before, "cất vào kho: còn món, không mất xu")

print("== C. cửa hàng + việc mới")
cat = core.home_catalog(st.load())
ok({i["id"] for i in cat["items"] if i.get("new")} == set(DO), 'nhãn "Mới" đúng 26 món')
new_acts = ["pasokon", "ongaku", "chizu", "neko", "pan", "koohii", "keeki", "bouenkyou", "takibi", "hanmokku", "usagi", "suberidai", "aisu", "tento"]
ok(all(k in life.ACTS for k in new_acts) and len(life.ACTS) >= 81, "14 việc mới, tổng %d việc" % len(life.ACTS))
ok(all(life.ACTS[k]["need"][0] in DO and (DO[life.ACTS[k]["need"][0]]["scene"] == "room") == (life.ACTS[k]["where"] == "home") for k in new_acts), "việc cần món mới, đúng trong nhà / ngoài sân")
ok(all(lang_core.item(lang_core.ACTS, k, g)[0] for k in new_acts for g in ("en", "zh", "ko", "de", "fr")), "việc mới đủ chữ ở 5 thứ tiếng")
used = {i for a_ in life.ACTS.values() for i in a_.get("need", ())}
ok({"tusach", "gheluoi", "losuoi"} <= used, "tủ sách / ghế lười cho Đọc sách, lò sưởi cho Sưởi lửa")

print("== D. cài đặt ui.be")
u = more.clean_ui({})
ok(u.get("be") == "on", "mặc định: hiện")
ok(more.clean_ui({"be": "off"})["be"] == "off" and more.clean_ui({"be": "<b>"})["be"] == "on" and more.clean_ui({"be": 5})["be"] == "on", "giá trị lạ → mặc định")
ok(more.clean_ui({"review": {"joy": "off"}})["be"] == "off" and more.clean_ui({"review": {"joy": "off"}, "be": "on"})["be"] == "on", "máy đã tắt niềm vui khi ôn: bé ẩn sẵn, bật lại được")
ok(more.clean_ui(json.loads(json.dumps(u))) == u, "lưu rồi đọc lại y nguyên")

print("== E. bộ máy động tác + đồng hồ (node)")
r = subprocess.run(["node", os.path.join(HERE, "test_137.js"), ADDON], capture_output=True, text=True)
for line in r.stdout.splitlines():
    print(line)
ok(r.returncode == 0, "test_137.js đạt" + ("" if r.returncode == 0 else " " + r.stderr[-400:]))

print("== F. hợp đồng dữ liệu")
if old_ok:
    KEY = re.compile(r'"(kotoba_batake_[a-z_]+)"')
    files = [f for f in os.listdir(ADDON) if f.endswith(".py")]
    now_keys = set().union(*(set(KEY.findall(src(f))) for f in files))
    old_keys = set()
    for f in subprocess.run(["git", "-C", ROOT, "ls-tree", "--name-only", REF, "kotoba_batake/"], capture_output=True, text=True, check=True).stdout.split():
        if f.endswith(".py"):
            old_keys |= set(KEY.findall(subprocess.run(["git", "-C", ROOT, "show", REF + ":" + f], capture_output=True, text=True, check=True).stdout))
    now_keys -= {"kotoba_batake_village"}     # 1.39: công trình của làng — khoá mới, test_139.py soát
    ok(now_keys == old_keys, "không thêm / bớt khoá collection %s" % sorted(now_keys ^ old_keys))
    ok(src("config.json") == subprocess.run(["git", "-C", ROOT, "show", REF + ":kotoba_batake/config.json"], capture_output=True, text=True, check=True).stdout, "config.json y nguyên 1.36.7")
ok(src("__init__.py").index("be.js") < src("__init__.py").index("be_acts.js") and "do_art.js" in src("__init__.py"), "trang nạp be.js, be_acts.js, do_art.js")
shutil.rmtree(tmp, ignore_errors=True)
print("KẾT QUẢ: %d/%d" % (sum(results), len(results)) + (" — TẤT CẢ OK" if all(results) else ""))
sys.exit(0 if all(results) else 1)
