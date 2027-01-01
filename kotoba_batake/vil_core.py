"""ことば畑 1.39 — Công trình của làng (thuần Python, không import anki / aqt).

Người dùng (01/01/2027): "mới 2 tháng mà tớ coi như đã mở gần hết mọi thứ rồi", "addon càng ngày càng chán dần" → đề xuất
**công trình của làng**, người dùng chọn: "công trình của làng nhé". Mỗi đợt khoảng 2 tuần, chọn **một trong ba** công trình;
mỗi ngày ôn là công trình cao thêm một chút; xong thì đứng mãi ở cảnh **Làng**, StackChan + khách đã quen tới dùng.

Luật:
- **Ngày công** tính theo mức ôn của chính người đó: 1 công = 80% mức thường ngày (trung vị lượt ôn của các ngày có ôn trong 30
  ngày trước lúc khởi công, ít nhất 20 lượt), chốt lúc khởi công. Ôn ít hơn thì được một phần; **một ngày tối đa 1 công** —
  ôn cố thêm không nhanh hơn (không ép ôn trước hạn, không đụng lịch FSRS). Lượt ôn trên điện thoại cũng tính (đọc revlog).
- Xu chỉ trả một lần lúc khởi công (vật liệu), giao diện hỏi trước. Không hạn chót, không phạt, không mất gì khi nghỉ; đổi công trình
  giữa chừng thì cái cũ tạm dừng, giữ nguyên công + xu đã trả.
- Ba lựa chọn: một nhỏ, một vừa, một lớn (khi còn), đổi theo số công trình đã xong; cái chưa chọn sẽ quay lại. Không may rủi.
- Xây xong mà chưa chọn cái mới: tối đa 3 ngày gần nhất vẫn tính cho công trình kế tiếp.
- Xong rồi có thể **Trang hoàng** (đèn, hoa, cờ — chỉ để ngắm) bằng xu.

Dữ liệu ở khoá collection `kotoba_batake_village` (đồng bộ AnkiWeb; bản ≤ 1.38 không đọc khoá này nên không xoá):
  {"v": 1, "cur": id | "", "m": số lượt của 1 công, "from": ngày bắt đầu tính, "f": ngày đã gộp sổ,
   "b": {id: {"s": ngày khởi công, "x": xu đã trả, "c": công đã gộp (phần trăm), "d": ngày xong, "u": ngày trang hoàng}},
   "log": {ngày: {id: công (phần trăm)}}, "show": [id vừa xong, chưa xem khánh thành]}
Khoá / công trình lạ của bản sau giữ nguyên khi ghi. Sao lưu `user_files/…/village.json` (chỉ đọc khi không có collection)."""
from __future__ import annotations

import datetime as _dt
import json
import re
from typing import Any, Callable

try:
    from . import backup_core as backup
except ImportError:  # chạy test: thư mục add-on nằm trong sys.path
    import backup_core as backup  # type: ignore[no-redef]

VIL_KEY = "kotoba_batake_village"
FRESH_DAYS = 3                              # Làng vừa có: câu mời đứng đầu Tin làng mấy ngày
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ID_RE = re.compile(r"^[a-z][a-z0-9_]{1,23}$")
FULL = 100                 # 1 ngày công = 100 phần trăm
LEVEL_MIN, LEVEL_MAX = 20, 5000
LEVEL_K = 0.8              # 1 công = 80% mức thường ngày
LEVEL_DAYS = 30
BACK_DAYS = 35             # đọc lại revlog tối đa chừng này ngày (ôn trên điện thoại đồng bộ về muộn)
KEEP_DAYS = 45             # sổ từng ngày giữ chừng này, cũ hơn thì gộp vào "c"
BANK_DAYS = 3
SCENES = ("village", "hill")
SCENE_NAMES = {"village": "Làng", "hill": "Đồi trên làng"}

# cỡ: số ngày công, xu vật liệu, xu trang hoàng
SIZES: dict[str, dict[str, Any]] = {
    "s": {"name": "Nhỏ", "cong": 6, "xu": 1500, "up": 3000},
    "m": {"name": "Vừa", "cong": 10, "xu": 4000, "up": 8000},
    "l": {"name": "Lớn", "cong": 14, "xu": 8000, "up": 15000},
}

# Công trình (thứ tự = thứ tự đề xuất trong từng cỡ)
BUILDINGS: dict[str, dict[str, Any]] = {
    "hashi": {"size": "s", "scene": "village", "name": "Cầu đá", "ja": "石橋", "kana": "いしばし",
              "use": "StackChan đi qua đi lại trên cầu"},
    "tokei": {"size": "l", "scene": "village", "name": "Tháp đồng hồ", "ja": "時計台", "kana": "とけいだい",
              "use": "Kim chạy theo giờ trong vườn, bấm để nghe chuông"},
    "panya": {"size": "m", "scene": "village", "name": "Tiệm bánh mì", "ja": "パン屋", "kana": "パンや",
              "use": "Ban ngày ống khói toả khói, StackChan ra mua bánh"},
    "funsui": {"size": "s", "scene": "village", "name": "Đài phun nước", "ja": "噴水", "kana": "ふんすい",
               "use": "Bấm để nước phun cao, mùa đông thì đóng băng"},
    "tosho": {"size": "l", "scene": "village", "name": "Thư viện", "ja": "図書館", "kana": "としょかん",
              "use": "Mỗi từ bạn đã thuộc là một cuốn sách"},
    "fune": {"size": "m", "scene": "village", "name": "Bến thuyền", "ja": "船着き場", "kana": "ふなつきば",
             "use": "Thuyền nhỏ trôi trên hồ, StackChan ra đợi thuyền"},
    "buranko": {"size": "s", "scene": "hill", "name": "Xích đu", "ja": "ブランコ", "kana": "ブランコ",
                "use": "StackChan ra chơi xích đu buổi chiều"},
    "onshitsu": {"size": "m", "scene": "hill", "name": "Nhà kính", "ja": "温室", "kana": "おんしつ",
                 "use": "Hoa nở quanh năm, cả khi ngoài trời có tuyết"},
    "fusha": {"size": "l", "scene": "hill", "name": "Cối xay gió", "ja": "風車", "kana": "ふうしゃ",
              "use": "Cánh quay suốt ngày, trời mưa gió thì quay nhanh hơn"},
    "ido": {"size": "s", "scene": "hill", "name": "Giếng nước", "ja": "井戸", "kana": "いど",
            "use": "StackChan ra múc nước buổi sáng"},
    "ki": {"size": "m", "scene": "hill", "name": "Nhà trên cây", "ja": "ツリーハウス", "kana": "ツリーハウス",
           "use": "Cây đổi màu theo mùa, tối có đèn trong nhà"},
    "tenmon": {"size": "l", "scene": "hill", "name": "Đài thiên văn", "ja": "天文台", "kana": "てんもんだい",
               "use": "Trời quang buổi tối thì mái mở ra, có sao băng"},
}
ORDER = tuple(BUILDINGS)
TOTAL = len(ORDER)


class VilError(Exception):
    """Việc không làm được (câu cho người dùng)."""


def _date(s: Any) -> _dt.date | None:
    if isinstance(s, str) and DATE_RE.match(s):
        try:
            return _dt.date.fromisoformat(s)
        except ValueError:
            return None
    return None


def _int(v: Any, lo: int, hi: int, dflt: int = 0) -> int:
    if isinstance(v, bool) or not isinstance(v, (int, float)) or v != v:
        return dflt
    return int(max(lo, min(hi, v)))


def spec(bid: str) -> dict[str, Any]:
    return SIZES[BUILDINGS[bid]["size"]]


def need(bid: str) -> int:
    return int(spec(bid)["cong"]) * FULL


# ---------------------------------------------------------------------------
# Sổ
# ---------------------------------------------------------------------------

def empty() -> dict[str, Any]:
    return {"cur": "", "m": 0, "from": "", "f": "", "b": {}, "log": {}, "show": []}


def clean(raw: Any) -> dict[str, Any]:
    """Sổ đã làm sạch — chỉ công trình bản này biết (phần lạ giữ ở `payload`). Dữ liệu sai kiểu bỏ từng mục, không bỏ cả sổ."""
    out = empty()
    if not isinstance(raw, dict):
        return out
    b = raw.get("b") if isinstance(raw.get("b"), dict) else {}
    for bid in ORDER:
        e = b.get(bid)
        if not isinstance(e, dict) or not _date(e.get("s")):
            continue
        done = e["d"] if _date(e.get("d")) else ""
        out["b"][bid] = {"s": e["s"], "x": _int(e.get("x"), 0, 10 ** 7), "c": _int(e.get("c"), 0, need(bid)), "d": done,
                         "u": e["u"] if done and _date(e.get("u")) else ""}
    log = raw.get("log") if isinstance(raw.get("log"), dict) else {}
    for ds in sorted(k for k in log if _date(k)):
        row = log[ds]
        if not isinstance(row, dict):
            continue
        keep = {bid: _int(row.get(bid), 0, FULL) for bid in row if bid in out["b"]}
        keep = {k: v for k, v in keep.items() if v > 0}
        if keep:
            out["log"][ds] = keep
    cur = raw.get("cur")
    if isinstance(cur, str) and cur in out["b"] and not out["b"][cur]["d"]:
        out["cur"] = cur
    out["m"] = _int(raw.get("m"), LEVEL_MIN, LEVEL_MAX, 0) if raw.get("m") else 0
    out["from"] = raw["from"] if _date(raw.get("from")) else ""
    out["f"] = raw["f"] if _date(raw.get("f")) else ""
    show = raw.get("show") if isinstance(raw.get("show"), list) else []
    out["show"] = [x for x in dict.fromkeys(s for s in show if isinstance(s, str)) if x in out["b"] and out["b"][x]["d"]]
    return out


def points(st: dict[str, Any], bid: str) -> int:
    """Công đã góp cho một công trình (phần trăm)."""
    e = st["b"].get(bid)
    if not e:
        return 0
    if e["d"]:
        return need(bid)
    return min(need(bid), e["c"] + sum(row.get(bid, 0) for row in st["log"].values()))


def done_ids(st: dict[str, Any]) -> list[str]:
    """Công trình đã xong, theo ngày xong."""
    return sorted((b for b in ORDER if st["b"].get(b, {}).get("d")), key=lambda b: (st["b"][b]["d"], ORDER.index(b)))


# ---------------------------------------------------------------------------
# Mức ôn + ngày công
# ---------------------------------------------------------------------------

def usual(counts: dict[str, int], today: _dt.date) -> int:
    """Mức thường ngày: trung vị lượt ôn của các ngày có ôn trong 30 ngày trước hôm nay (0 = chưa có ngày nào)."""
    days = []
    for i in range(1, LEVEL_DAYS + 1):
        n = _int(counts.get((today - _dt.timedelta(days=i)).isoformat()), 0, 10 ** 6)
        if n > 0:
            days.append(n)
    if not days:
        return 0
    days.sort()
    k = len(days) // 2
    return days[k] if len(days) % 2 else (days[k - 1] + days[k]) // 2


def level_of(counts: dict[str, int], today: _dt.date) -> int:
    """Số lượt ôn = 1 ngày công."""
    return max(LEVEL_MIN, min(LEVEL_MAX, int(round(usual(counts, today) * LEVEL_K))))


def day_points(n: int, level: int) -> int:
    if n <= 0 or level <= 0:
        return 0
    return min(FULL, max(1, n * FULL // level))


def _fold(st: dict[str, Any], today: _dt.date) -> bool:
    """Gộp các ngày cũ vào "c" — sổ từng ngày không lớn dần mãi. Ngày đã gộp không tính lại nữa ("f")."""
    lim = (today - _dt.timedelta(days=KEEP_DAYS)).isoformat()
    old = [d for d in st["log"] if d < lim]
    for d in old:
        for bid, v in st["log"].pop(d).items():
            st["b"][bid]["c"] = min(need(bid), st["b"][bid]["c"] + v)
        st["f"] = max(st["f"], d)
    return bool(old)


def accrue(st: dict[str, Any], today: _dt.date, counts: dict[str, int]) -> tuple[bool, list[str]]:
    """Cộng công của các ngày đã ôn (từ `from` tới hôm nay) cho công trình đang xây. Gọi bao nhiêu lần cũng ra một kết quả.
    Trả (có đổi, [công trình vừa xong])."""
    changed = _fold(st, today)
    bid = st["cur"]
    if not bid:
        return changed, []
    if st["from"] and st["from"] > today.isoformat():
        # 1.39.1: khởi công lúc đồng hồ máy chạy nhanh rồi chỉnh lại → trước đây đứng ở 0 công tới tận ngày đó
        st["from"] = today.isoformat()
        changed = True
    lo = max(_date(st["from"]) or today, today - _dt.timedelta(days=BACK_DAYS))
    if st["f"]:
        lo = max(lo, _date(st["f"]) + _dt.timedelta(days=1))
    d = lo
    while d <= today:
        ds = d.isoformat()
        want = day_points(_int(counts.get(ds), 0, 10 ** 6), st["m"] or LEVEL_MIN)
        row = st["log"].get(ds, {})
        add = min(want - sum(row.values()), need(bid) - points(st, bid))
        if add > 0:
            row[bid] = row.get(bid, 0) + add
            st["log"][ds] = row
            changed = True
        if points(st, bid) >= need(bid):
            st["b"][bid]["d"] = ds
            st["cur"] = ""
            st["from"] = ds
            if bid not in st["show"]:
                st["show"].append(bid)
            return True, [bid]
        d += _dt.timedelta(days=1)
    return changed, []


def last_done(st: dict[str, Any]) -> _dt.date | None:
    ds = [_date(e["d"]) for e in st["b"].values() if e["d"]]
    return max(ds) if ds else None          # type: ignore[type-var]


def banked(st: dict[str, Any], today: _dt.date, counts: dict[str, int]) -> int:
    """Công để dành (phần trăm): đã xong một cái, chưa chọn cái mới → tối đa 3 ngày gần nhất tính cho cái kế tiếp."""
    if st["cur"] or not last_done(st):
        return 0
    lv, total, d = level_of(counts, today), 0, _start_from(st, today)
    while d <= today:
        ds = d.isoformat()
        total += max(0, day_points(_int(counts.get(ds), 0, 10 ** 6), lv) - sum(st["log"].get(ds, {}).values()))
        d += _dt.timedelta(days=1)
    return min(BANK_DAYS * FULL, total)


def _start_from(st: dict[str, Any], today: _dt.date) -> _dt.date:
    ld = last_done(st)
    if st["cur"] or ld is None:
        return today
    return min(today, max(ld, today - _dt.timedelta(days=BANK_DAYS - 1)))


# ---------------------------------------------------------------------------
# Chọn / khởi công / trang hoàng
# ---------------------------------------------------------------------------

def options(st: dict[str, Any]) -> list[str]:
    """Ba công trình để chọn: một nhỏ, một vừa, một lớn (khi còn); cái đang dừng giữa chừng luôn có mặt. Không ngẫu nhiên — đổi
    theo số công trình đã xong."""
    left = [b for b in ORDER if b != st["cur"] and not st["b"].get(b, {}).get("d")]
    n = len(done_ids(st))
    out = [b for b in left if b in st["b"]][:3]                      # đang dừng
    for size in ("s", "m", "l"):
        if len(out) >= 3:
            break
        if any(BUILDINGS[b]["size"] == size for b in out):
            continue
        pool = [b for b in left if BUILDINGS[b]["size"] == size and b not in out]
        if pool:
            out.append(pool[n % len(pool)])
    for b in left:
        if len(out) >= 3:
            break
        if b not in out:
            out.append(b)
    return sorted(out, key=lambda b: ("sml".index(BUILDINGS[b]["size"]), ORDER.index(b)))


def start_price(st: dict[str, Any], bid: str) -> int:
    """Xu phải trả để bắt đầu / xây tiếp (đã trả rồi thì 0)."""
    return 0 if bid in st["b"] else int(spec(bid)["xu"])


def start(st: dict[str, Any], bid: str, today: _dt.date, counts: dict[str, int]) -> int:
    """Khởi công (hoặc xây tiếp cái đang dừng). Trả số xu phải trả — người gọi trừ xu cùng lần ghi. Lượt ôn hôm nay tính luôn."""
    if bid not in BUILDINGS:
        raise VilError("Không có công trình này.")
    e = st["b"].get(bid)
    if e and e["d"]:
        raise VilError("Công trình này đã xây xong.")
    if st["cur"] == bid:
        raise VilError("Đang xây công trình này rồi.")
    if bid not in options(st):
        raise VilError("Công trình này chưa tới lượt chọn.")
    price = start_price(st, bid)
    frm = _start_from(st, today)
    st["m"] = level_of(counts, today)
    st["cur"] = bid
    st["from"] = frm.isoformat()
    if not e:
        st["b"][bid] = {"s": today.isoformat(), "x": price, "c": 0, "d": "", "u": ""}
    accrue(st, today, counts)
    return price


def upgrade(st: dict[str, Any], bid: str, today: _dt.date) -> int:
    """Trang hoàng một công trình đã xong. Trả số xu."""
    e = st["b"].get(bid) if bid in BUILDINGS else None
    if not e or not e["d"]:
        raise VilError("Xây xong rồi mới trang hoàng được.")
    if e["u"]:
        raise VilError("Công trình này đã trang hoàng rồi.")
    e["u"] = today.isoformat()
    return int(spec(bid)["up"])


def mark_seen(st: dict[str, Any], bid: str) -> bool:
    if bid in st["show"]:
        st["show"].remove(bid)
        return True
    return False


# ---------------------------------------------------------------------------
# Cho giao diện
# ---------------------------------------------------------------------------

def open_scenes(st: dict[str, Any]) -> list[str]:
    """Cảnh Làng luôn mở; cảnh Đồi mở khi có công trình đầu tiên ở đó."""
    return [s for s in SCENES if s == "village" or any(BUILDINGS[b]["scene"] == s for b in st["b"])]


def pseudo_home(st: dict[str, Any]) -> dict[str, list[dict[str, Any]]]:
    """{cảnh: [{"id": "vil_<công trình>"}]} công trình đã xong — để sổ Sinh hoạt xét như món đã đặt (life_core `need`)."""
    return {s: [{"id": "vil_" + b} for b in ORDER if BUILDINGS[b]["scene"] == s and st["b"].get(b, {}).get("d")]
            for s in open_scenes(st)}


def cong_text(pts: int) -> str:
    """Số ngày công cho người đọc: 250 → "2,5"."""
    v = pts // 10 / 10
    return ("%d" % v) if v == int(v) else ("%.1f" % v).replace(".", ",")


def fresh(has_any: bool, seen: Any, today: _dt.date) -> tuple[bool, str]:
    """Làng vừa có ở máy này (`seen` = ngày đầu thấy Làng, nhớ ở prefs "kb-vil-new"): câu mời đứng đầu Tin làng FRESH_DAYS ngày.
    Trả (còn mới không, ngày cần nhớ)."""
    if has_any or FRESH_DAYS <= 0:
        return False, str(seen or "")
    d = _date(seen)
    if d is None or d > today:
        return True, today.isoformat()
    return (today - d).days < FRESH_DAYS, d.isoformat()


def news_line(st: dict[str, Any], today: _dt.date, counts: dict[str, int]) -> str:
    """Một dòng cho Tin làng ("" = không có gì đáng nói)."""
    for bid in st["show"]:
        return "%s đã xây xong, mời bạn ra khánh thành" % BUILDINGS[bid]["name"]
    bid = st["cur"]
    if bid:
        left = need(bid) - points(st, bid)
        if left <= FULL:
            return "%s chỉ còn %s ngày công là xong" % (BUILDINGS[bid]["name"], cong_text(max(10, left)))
        return "%s đang xây: %s / %d ngày công" % (BUILDINGS[bid]["name"], cong_text(points(st, bid)), spec(bid)["cong"])
    if len(done_ids(st)) >= TOTAL:
        return ""
    if st["b"]:
        return "Làng đang chờ bạn chọn công trình kế tiếp"
    return "Ngoài làng có bãi đất trống, chọn công trình đầu tiên nhé"


def view(st: dict[str, Any], today: _dt.date, counts: dict[str, int]) -> dict[str, Any]:
    ds = today.isoformat()
    n = _int(counts.get(ds), 0, 10 ** 6)
    defs = {}
    for b in ORDER:
        d, sp = BUILDINGS[b], spec(b)
        defs[b] = {"id": b, "size": d["size"], "sizeName": sp["name"], "scene": d["scene"], "name": d["name"], "ja": d["ja"],
                   "kana": d["kana"], "use": d["use"], "cong": sp["cong"], "xu": sp["xu"], "up": sp["up"]}
    bs = {}
    for b, e in st["b"].items():
        p = points(st, b)
        bs[b] = {"p": p, "k": round(p / need(b), 4), "t": cong_text(p), "left": cong_text(max(0, need(b) - p)), "s": e["s"],
                 "d": e["d"], "u": e["u"], "x": e["x"]}
    lv = st["m"] if st["cur"] and st["m"] else level_of(counts, today)
    return {"scenes": open_scenes(st), "names": dict(SCENE_NAMES), "order": list(ORDER), "defs": defs, "b": bs, "cur": st["cur"], "level": lv,
            "usual": usual(counts, today), "today": ds, "n": n, "day": sum(st["log"].get(ds, {}).values()),
            "opts": options(st), "price": {b: start_price(st, b) for b in options(st)}, "done": len(done_ids(st)), "total": TOTAL,
            "show": list(st["show"]), "bank": cong_text(banked(st, today, counts)), "news": news_line(st, today, counts),
            "damaged": bool(st.get("_damaged"))}


# ---------------------------------------------------------------------------
# Lưu trữ (khoá collection + sao lưu file, như le_core.LeStore)
# ---------------------------------------------------------------------------

class VilStore:
    def __init__(self, path: str, col_getter: Callable[[], Any] | None = None) -> None:
        self.path = path
        self.col_getter = col_getter

    def _col(self) -> Any:
        try:
            return self.col_getter() if self.col_getter else None
        except Exception:
            return None

    def raw(self) -> dict[str, Any]:
        """Đọc lỗi → backup.ReadFailed (không coi là "chưa có" rồi ghi sổ trống đè sổ thật)."""
        col = self._col()
        if col is not None:
            raw = backup.read_config(col, VIL_KEY)
            return dict(raw) if isinstance(raw, dict) else {}
        try:
            with open(self.path, encoding="utf-8") as f:
                raw = json.load(f)
        except (OSError, ValueError):
            raw = None
        return dict(raw) if isinstance(raw, dict) else {}

    def load(self) -> dict[str, Any]:
        try:
            return clean(self.raw())
        except backup.ReadFailed:
            out = empty()
            out["_damaged"] = True
            return out

    def payload(self, st: dict[str, Any]) -> dict[str, Any]:
        if st.get("_damaged"):
            raise backup.ReadFailed(VIL_KEY)
        raw = self.raw()
        out = dict(raw)                        # khoá lạ của bản sau giữ nguyên
        old_b = raw.get("b") if isinstance(raw.get("b"), dict) else {}
        b = {k: v for k, v in old_b.items() if k not in BUILDINGS}
        for bid, e in st["b"].items():
            keep = old_b.get(bid) if isinstance(old_b.get(bid), dict) else {}
            b[bid] = dict(keep, **e)
        old_log = raw.get("log") if isinstance(raw.get("log"), dict) else {}
        log: dict[str, Any] = {}
        for ds, row in old_log.items():        # công của công trình bản này chưa biết
            other = {k: v for k, v in row.items() if k not in BUILDINGS} if isinstance(row, dict) and _date(ds) else {}
            if other:
                log[ds] = other
        for ds, row in st["log"].items():
            log[ds] = dict(log.get(ds, {}), **row)
        out.update({"v": max(1, _int(raw.get("v"), 1, 99, 1)), "m": st["m"], "from": st["from"], "f": st["f"], "b": b, "log": log})
        old_cur = raw.get("cur")
        foreign = isinstance(old_cur, str) and old_cur and old_cur not in BUILDINGS and ID_RE.match(old_cur)
        out["cur"] = st["cur"] or (old_cur if foreign else "")
        old_show = raw.get("show") if isinstance(raw.get("show"), list) else []
        out["show"] = list(st["show"]) + [x for x in old_show if isinstance(x, str) and x not in BUILDINGS]
        return out

    def write(self, st: dict[str, Any]) -> tuple[str, str, dict[str, Any]]:
        """Phần ghi để GardenState.save(extra=…) ghi cùng một lần với ví."""
        return (VIL_KEY, self.path, self.payload(st))

    def save(self, st: dict[str, Any]) -> None:
        raw = self.payload(st)
        col = self._col()
        if col is not None:
            backup.put_config(col, VIL_KEY, raw)
        try:
            backup.write_backup(self.path, backup.backup_payload(raw, col) if col is not None else raw, col)
        except OSError as err:
            if col is None:
                raise
            print(f"[kotoba_batake] village backup file: {err}")
