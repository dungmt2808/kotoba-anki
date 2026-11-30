"""1.36.7 — người dùng 30/11: "học lâu, RAM càng ngày càng tăng thì phải" (docs/kiem_thu/1.36.7/BAO_CAO.md). Phần chạy nhanh,
không cần Anki (Anki thật: tests/anki/e2e_1367.js, tests/anki/e2e_ram.js):

A. `_release_closed` (hàm thật lấy từ __init__.py, chạy với Qt / mw giả): cửa sổ vườn đã đóng được xoá hẳn (deleteLater, bỏ danh
   sách cây); đang lưu lượt chấm / hoàn tác (`_busy`) hoặc đang xuất PDF (trang con của cửa sổ) → đợi từng giây rồi mới xoá; quá
   RELEASE_WAIT lần vẫn bận → để yên (không xoá cửa sổ mà việc nền còn cần); còn hộp thoại con đang mở → đợi; cửa sổ đã xoá /
   đang dùng lại → không làm gì; lỗi →
   ghi nhật ký, không ném ra;
B. soát mã: closeEvent dọn một lần (`_closed`), chỉ bỏ `_dialog` khi đúng là cửa sổ này, gọi `_release_closed` sau cùng; các chỗ gọi
   lại muộn (sửa điều ước bằng Gemini, Esc) không đụng cửa sổ đã xoá;
C. hợp đồng dữ liệu = 1.36.6 (17c3b89): không thêm / đổi khoá collection, config.json y nguyên, chỉ đổi __init__.py / manifest /
   README.
Trên mã 1.36.6: A / B đỏ (không có `_release_closed`).
Chạy: python test_1367.py THƯ_MỤC_ADD_ON
"""
import ast
import json
import os
import re
import subprocess
import sys

ADDON = os.path.abspath(sys.argv[1])
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
REF = "17c3b89"          # 1.36.6 (đã phát hành)
FAIL = []
PASS = [0]


def ok(cond, msg):
    print(("  ✓ " if cond else "  ✗ ") + msg)
    if cond:
        PASS[0] += 1
    else:
        FAIL.append(msg)


init = open(os.path.join(ADDON, "__init__.py"), encoding="utf-8").read()
tree = ast.parse(init)

# =========================================================================================================
print("== A. _release_closed (hàm thật, Qt / mw giả)")
fn_src = None
for node in tree.body:
    if isinstance(node, ast.FunctionDef) and node.name == "_release_closed":
        fn_src = ast.get_source_segment(init, node)
ok(fn_src is not None, "có hàm _release_closed")
wait_m = re.search(r"^RELEASE_WAIT = (\d+)", init, re.M)
ok(wait_m is not None and 30 <= int(wait_m.group(1)) <= 600, "RELEASE_WAIT trong khoảng 30–600 lần (%s)" % (wait_m and wait_m.group(1)))


class Shot:
    def __init__(self):
        self.calls = []

    def single_shot(self, ms, fn, requires_collection=True):
        self.calls.append((ms, fn, requires_collection))


class FakeMw:
    def __init__(self):
        self.progress = Shot()


class Obj:
    def __init__(self, parent=None):
        self._parent = parent
        self.dead = False
        self.deleted_later = 0

    def parent(self):
        return self._parent

    def deleteLater(self):
        self.deleted_later += 1


class Win(Obj):
    """cửa sổ con (hộp báo lỗi, chọn file…)"""
    def __init__(self, parent, window=True, visible=True):
        super().__init__(parent)
        self.window, self.visible = window, visible

    def isWindow(self):
        return self.window

    def isVisible(self):
        return self.visible


class Dlg(Obj):
    def __init__(self):
        super().__init__()
        self._busy = False
        self._plants = [{"nid": i} for i in range(400)]
        self._card = object()
        self._shown_card = object()
        self.kids = [Win(self, window=False)]          # trình duyệt nhúng (không phải cửa sổ riêng)

    def findChildren(self, cls):
        return list(self.kids)


# `from aqt.qt import QWidget` trong hàm: module giả
import types  # noqa: E402
_aqt = types.ModuleType("aqt")
_aqt_qt = types.ModuleType("aqt.qt")
_aqt_qt.QWidget = object
_aqt.qt = _aqt_qt
sys.modules.setdefault("aqt", _aqt)
sys.modules.setdefault("aqt.qt", _aqt_qt)


def make_env():
    warns = []
    env = {
        "Any": object, "mw": FakeMw(), "_dialog": None, "_pdf_jobs": [], "RELEASE_WAIT": int(wait_m.group(1)) if wait_m else 120,
        "_qt_deleted": lambda o: bool(getattr(o, "dead", False)),
        "_warn": lambda where, err: warns.append((where, repr(err))),
    }
    if fn_src:
        exec(compile(fn_src, "__init__.py:_release_closed", "exec"), env)
    return env, warns


if fn_src:
    # 1. không bận → xoá ngay, bỏ danh sách cây + thẻ
    env, warns = make_env()
    d = Dlg()
    env["_release_closed"](d)
    ok(d.deleted_later == 1 and not env["mw"].progress.calls, "không bận → deleteLater ngay, không hẹn lại")
    ok(d._plants is None and d._card is None and d._shown_card is None, "bỏ danh sách cây / thẻ (không đợi dọn rác 15 phút)")
    # 2. đang lưu lượt chấm → hẹn lại 1 giây, chưa xoá; xong thì xoá
    env, warns = make_env()
    d = Dlg(); d._busy = True
    env["_release_closed"](d)
    sh = env["mw"].progress.calls
    ok(d.deleted_later == 0 and len(sh) == 1 and sh[0][0] == 1000 and sh[0][2] is False,
       "đang lưu (_busy) → chưa xoá, hẹn lại sau 1 giây (không cần collection)")
    ok(d._plants is not None, "đang lưu → còn nguyên dữ liệu (lượt chấm lưu xong còn dùng)")
    sh[0][1]()          # vẫn bận
    ok(d.deleted_later == 0 and len(sh) == 2, "lần thử 2 vẫn bận → hẹn tiếp")
    d._busy = False
    sh[1][1]()
    ok(d.deleted_later == 1 and len(sh) == 2, "lưu xong → xoá ở lần thử kế tiếp")
    # 3. bận mãi → sau RELEASE_WAIT lần thì thôi, không xoá
    env, warns = make_env()
    d = Dlg(); d._busy = True
    env["_release_closed"](d)
    n = 0
    while env["mw"].progress.calls and n < 10000:
        cb = env["mw"].progress.calls.pop()[1]
        n += 1
        cb()
    ok(d.deleted_later == 0 and n == env["RELEASE_WAIT"], "bận mãi → thử đúng %d lần rồi để yên, không xoá (%d)" % (env["RELEASE_WAIT"], n))
    # 4. đang xuất PDF (trang con của cửa sổ) → đợi; trang của cửa sổ khác / đã xoá → không đợi
    env, warns = make_env()
    d = Dlg()
    page = Obj(parent=d)
    env["_pdf_jobs"].append(page)
    env["_release_closed"](d)
    ok(d.deleted_later == 0 and len(env["mw"].progress.calls) == 1, "đang xuất PDF của cửa sổ này → đợi")
    env["_pdf_jobs"].remove(page)
    env["mw"].progress.calls[0][1]()
    ok(d.deleted_later == 1, "xuất PDF xong → xoá")
    env, warns = make_env()
    d = Dlg()
    env["_pdf_jobs"].extend([Obj(parent=Dlg()), Obj(parent=d)])
    env["_pdf_jobs"][1].dead = True
    env["_release_closed"](d)
    ok(d.deleted_later == 1, "trang PDF của cửa sổ khác / trang đã xoá → không đợi")
    # 4b. hộp thoại con đang mở (báo lỗi lượt chấm, chọn file) → đợi; đóng rồi thì xoá; cửa sổ con đã ẩn → không đợi
    env, warns = make_env()
    d = Dlg()
    box = Win(d)
    d.kids.append(box)
    env["_release_closed"](d)
    ok(d.deleted_later == 0 and len(env["mw"].progress.calls) == 1, "hộp thoại con đang mở (vd. báo lỗi lượt chấm) → đợi, không xoá")
    box.visible = False
    env["mw"].progress.calls[0][1]()
    ok(d.deleted_later == 1, "hộp thoại con đóng → xoá")
    # 5. đã xoá / đang dùng lại → không làm gì
    env, warns = make_env()
    d = Dlg(); d.dead = True
    env["_release_closed"](d)
    ok(d.deleted_later == 0 and not env["mw"].progress.calls, "cửa sổ đã xoá → không làm gì")
    env, warns = make_env()
    d = Dlg(); env["_dialog"] = d
    env["_release_closed"](d)
    ok(d.deleted_later == 0 and d._plants is not None, "đúng là cửa sổ đang dùng (_dialog) → không xoá")
    # 6. lỗi → ghi nhật ký, không ném
    env, warns = make_env()

    class Bad(Dlg):
        def deleteLater(self):
            raise RuntimeError("wrapped C/C++ object has been deleted")
    d = Bad()
    try:
        env["_release_closed"](d)
        raised = False
    except Exception:      # noqa: BLE001
        raised = True
    ok(not raised and warns and warns[0][0] == "giải phóng cửa sổ vườn", "lỗi khi xoá → ghi nhật ký, không ném ra")

# =========================================================================================================
print("== B. soát mã")
ce = init[init.index("    def closeEvent(self, event: Any) -> None:"):]
ce = ce[:ce.index("\n\n\n")]
ok(re.search(r'if getattr\(self, "_closed", False\):[^\n]*\n\s*super\(\)\.closeEvent\(event\)\s*\n\s*return', ce) is not None,
   "closeEvent: đã đóng rồi → không dọn lại (không cleanup trang hai lần)")
ok("self._closed = True" in ce and ce.index("self._closed = True") < ce.index("self.web.cleanup()"), "đánh dấu _closed trước khi dọn")
ok(re.search(r"if _dialog is self:\s*\n\s*_dialog = None", ce) is not None, "chỉ bỏ _dialog khi đúng là cửa sổ này")
ok(ce.rstrip().endswith("_release_closed(self)           # 1.36.7: giải phóng hẳn cửa sổ (trước đây còn nằm trong bộ nhớ tới khi tắt Anki)")
   or ce.rstrip().splitlines()[-1].strip().startswith("_release_closed(self)"), "gọi _release_closed sau cùng (sau super().closeEvent)")
ok(ce.index("self._day_timer.stop()") < ce.index("_release_closed(self)"), "vẫn dừng đồng hồ 60 giây (1.36.5)")
fx = init[init.index("    def _le_fix_done("):]
fx = fx[:fx.index("\n    def ")]
ok("if self.isVisible():" not in fx and "_dialog is self and not _qt_deleted(self) and self.isVisible()" in fx,
   "sửa điều ước xong lúc cửa sổ đã đóng → không gọi vào cửa sổ đã xoá")
esc = init[init.index("    def _on_esc(self) -> None:"):]
esc = esc[:esc.index("\n    def ")]
ok("if not used and not _qt_deleted(self):" in esc, "Esc: trang trả lời sau khi cửa sổ đã xoá → không gọi close()")
an = init[init.index("    def _answer(self, ease: int) -> None:"):]
an = an[:an.index("\n    def ")]
ok("parent=self if _dialog is self else mw)" in an, "lượt chấm lỗi lúc vườn đã đóng → hộp báo lỗi lấy cửa sổ chính làm cha")
ok(re.search(r"^try:\n    from aqt\.qt import sip\nexcept ImportError:", init, re.M) is not None, "sip lấy từ aqt.qt (mọi bản Anki hỗ trợ)")
# mọi `def done/after/failed` của thao tác nền trong GardenDialog: trước khi gọi vào cửa sổ phải xét _dialog is self (hoặc chỉ đặt cờ)
cls = init[init.index("class GardenDialog("):init.index("_dialog: GardenDialog | None = None")]
for name, body in re.findall(r"\n        def (after|done|failed)\((?:[^)]*)\) -> None:\n(.*?)(?=\n        def |\n        [A-Za-z_(]|\n    def )", cls, re.S):
    first = [ln.strip() for ln in body.splitlines() if "self." in ln and "self._busy" not in ln and "self._undo_stack" not in ln]
    guard = "_dialog is not self" in body or "_dialog is self" in body or "_qt_deleted(self)" in body or not first
    ok(guard, "thao tác nền `%s` xét _dialog trước khi gọi vào cửa sổ" % name)

# =========================================================================================================
print("== C. hợp đồng dữ liệu = 1.36.6 (%s)" % REF)
KEY_RE = re.compile(r"\"(kotoba_batake_[a-z0-9_]+)\"")
cur_keys = set()
for fn in os.listdir(ADDON):
    if fn.endswith(".py"):
        cur_keys |= set(KEY_RE.findall(open(os.path.join(ADDON, fn), encoding="utf-8").read()))
try:
    names = subprocess.run(["git", "-C", ROOT, "ls-tree", "-r", "--name-only", REF, "kotoba_batake/"], capture_output=True,
                           text=True, check=True).stdout.split()
except Exception as err:      # noqa: BLE001
    names = []
    print("  (không có lịch sử git: %s)" % type(err).__name__)
if names:
    old_keys, changed = set(), []
    for fn in names:
        rel = fn[len("kotoba_batake/"):]
        old = subprocess.run(["git", "-C", ROOT, "show", REF + ":" + fn], capture_output=True).stdout
        if rel.endswith(".py"):
            old_keys |= set(KEY_RE.findall(old.decode("utf-8")))
        p = os.path.join(ADDON, rel)
        if not os.path.exists(p):
            changed.append(rel + " (mất)")
        elif open(p, "rb").read() != old:
            changed.append(rel)
    ok(cur_keys == old_keys, "khoá collection trong mã = 1.36.6: %s" % sorted(cur_keys ^ old_keys))
    old_cfg = json.loads(subprocess.run(["git", "-C", ROOT, "show", REF + ":kotoba_batake/config.json"], capture_output=True,
                                        text=True, check=True).stdout)
    ok(json.load(open(os.path.join(ADDON, "config.json"), encoding="utf-8")) == old_cfg, "config.json y nguyên 1.36.6")
    allowed = {"__init__.py", "manifest.json", "README.md"}
    ok(set(changed) <= allowed, "chỉ đổi: %s (ngoài danh sách: %s)" % (sorted(changed), sorted(set(changed) - allowed)))
man = json.load(open(os.path.join(ADDON, "manifest.json"), encoding="utf-8"))
ok(tuple(int(x) for x in man.get("human_version", "0").split(".")) >= (1, 36, 7), "manifest: ≥ 1.36.7 (" + man.get("human_version", "") + ")")

print("\nKẾT QUẢ: %d/%d%s" % (PASS[0], PASS[0] + len(FAIL), " — TẤT CẢ OK" if not FAIL else ""))
sys.exit(1 if FAIL else 0)
