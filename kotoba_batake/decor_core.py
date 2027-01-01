"""ことば畑 1.30 — tường & sàn của các gian trong nhà (thuần Python, không import anki / aqt → test offline được).

Người dùng (13/11): "có xưởng xây vùng được rồi nhưng không thể thiết kế bên trong ngôi nhà … có thể mở rộng thêm mua sàn,
mua giấy dán tường không". Từ 1.25 nền ba gian đi theo kiểu nhà; nay mỗi gian (phòng chính / Bếp / Phòng ngủ; 1.38: + ba gian
tầng 2) chọn riêng được giấy dán tường và sàn:
  - mặc định "Theo kiểu nhà" (như 1.25, miễn phí, đổi kiểu nhà là đổi theo);
  - mẫu có sẵn: mua một lần, dùng cho gian nào cũng được, đổi qua lại miễn phí;
  - mẫu tự vẽ ở Xưởng: một ô 16×16 lặp lại kín tường / sàn (giá như món chế tác nhỏ, vẽ lại 50 xu, đổi tên miễn phí);
  - (1.30.1) nền theo kiểu nhà của gian khác (Sàn Bếp cho phòng chính…): miễn phí, id w_h… / f_h… (HOUSE).
Xà trên cùng, nẹp chân tường, cột ngăn gian, cửa sổ phòng chính vẫn theo kiểu nhà để ba gian liền nhau.

Lưu ở khoá "decor" ngay tầng trên cùng của MORE_KEY (như "myseeds" của 1.22): bản 1.14 – 1.28 ở máy khác giữ hộ khoá lạ ở
tầng này (keep_foreign_more) nên không xoá. Điểm ảnh mẫu tự vẽ ở PX_KEY, id t1, t2… (bản cũ đọc / ghi PX_KEY cả khối).
  {"own": [id mẫu đã mua], "use": {gian: {"wall": id, "floor": id}}, "mine": {"items": {t<n>: {name, kind}}, "next": n}}
Id mẫu của bản mới hơn (đúng dạng id mà bản này chưa biết) được giữ nguyên trong "own" / "use"; JS không biết thì vẽ theo
kiểu nhà."""
from __future__ import annotations

import re
from typing import Any

try:   # chạy trong Anki (gói add-on)
    from . import more_core as more
except ImportError:   # nạp riêng (test): garden_core gán decor.more = more ngay sau khi nạp file này
    more = None  # type: ignore[assignment]

DECOR_KEY = "decor"
DECOR2_KEY = "decor2"            # 1.38: phần mà bản 1.30 – 1.37 không hiểu (xem split)
ROOMS_1 = ("room", "kitchen", "bedroom")
ROOMS = ROOMS_1 + ("parlor", "library", "attic")
ROOM_NAMES = {"room": "Phòng chính", "kitchen": "Bếp", "bedroom": "Phòng ngủ", "parlor": "Phòng khách",
              "library": "Phòng sách", "attic": "Gác mái"}
SLOTS = ("wall", "floor")
SLOT_NAMES = {"wall": "Giấy dán tường", "floor": "Sàn"}
ID_RE = re.compile(r"^[wf]_[a-z0-9]{1,20}$")
TILE_RE = re.compile(r"^t[1-9]\d{0,3}$")
TILE_W = 16
TILE_MAX = 12
TILE_PRICE = 250
TILE_EDIT = 50
NAME_MAX = 24
OWN_MAX = 200

# Mẫu có sẵn (thứ tự = thứ tự trong cửa hàng). Hình vẽ ở web/nha_art.js (DECO); "ja" chỉ để trang trí trên thẻ.
WALLS: dict[str, dict[str, Any]] = {
    "w_kem": {"name": "Vữa kem", "ja": "しっくい", "price": 150, "desc": "Trơn, sáng, hợp mọi kiểu nhà"},
    "w_soc": {"name": "Sọc bạc hà", "ja": "ストライプ", "price": 250, "desc": "Sọc dọc xanh nhạt"},
    "w_sakura": {"name": "Cánh anh đào", "ja": "桜", "price": 300, "desc": "Cánh hoa rơi trên nền hồng phấn"},
    "w_seigaiha": {"name": "Sóng seigaiha", "ja": "青海波", "price": 350, "desc": "Sóng xếp vảy màu chàm"},
    "w_asanoha": {"name": "Lá gai asanoha", "ja": "麻の葉", "price": 350, "desc": "Hoạ tiết lá gai xanh ngọc"},
    "w_caro": {"name": "Caro vàng mật", "ja": "チェック", "price": 250, "desc": "Ô caro ấm áp"},
    "w_go": {"name": "Ốp gỗ thông", "ja": "板張り", "price": 300, "desc": "Ván gỗ dọc, có mắt gỗ"},
    "w_gach": {"name": "Gạch nung", "ja": "れんが", "price": 300, "desc": "Tường gạch đỏ xếp so le"},
    "w_tre": {"name": "Vách tre", "ja": "竹", "price": 300, "desc": "Thân tre xanh có đốt"},
    "w_may": {"name": "Trời mây", "ja": "空と雲", "price": 350, "desc": "Trời xanh, mây trắng lững lờ"},
    "w_sao": {"name": "Trời sao", "ja": "星空", "price": 400, "desc": "Nền chàm đêm lấm tấm sao"},
    "w_shoji": {"name": "Vách shoji", "ja": "障子", "price": 400, "desc": "Khung gỗ dán giấy trắng"},
}
FLOORS: dict[str, dict[str, Any]] = {
    "f_soi": {"name": "Gỗ sồi sáng", "ja": "フローリング", "price": 250, "desc": "Ván gỗ sáng màu"},
    "f_occho": {"name": "Gỗ óc chó", "ja": "ウォールナット", "price": 300, "desc": "Ván gỗ nâu sẫm"},
    "f_xuongca": {"name": "Gỗ xương cá", "ja": "ヘリンボーン", "price": 400, "desc": "Ván ghép chéo kiểu xương cá"},
    "f_tatami": {"name": "Chiếu tatami mới", "ja": "畳", "price": 300, "desc": "Chiếu cói xanh, viền chàm"},
    "f_caro": {"name": "Gạch ô cờ", "ja": "市松", "price": 250, "desc": "Ô cờ đen trắng"},
    "f_gom": {"name": "Gạch gốm đỏ", "ja": "テラコッタ", "price": 300, "desc": "Gạch terracotta lát vuông"},
    "f_da": {"name": "Đá phiến", "ja": "石畳", "price": 350, "desc": "Đá xám ghép mảnh"},
    "f_tham": {"name": "Thảm len", "ja": "じゅうたん", "price": 350, "desc": "Thảm len hồng đất, mềm chân"},
    "f_co": {"name": "Thảm cỏ", "ja": "芝生", "price": 300, "desc": "Như mang vườn vào nhà"},
}
# 1.30.1: nền "theo kiểu nhà" của từng gian dùng được cho gian khác — miễn phí, không cần mua, vẽ theo kiểu nhà đang dùng.
# Người dùng (14/11): "nhà mặc định, sàn bếp khác sàn phòng khách và phòng ngủ, trong nội thất thì có sàn đó nhưng không thay
# cho bếp được, và sàn bếp cũng không có trong phần nội thất luôn". Sàn phòng chính và Phòng ngủ giống nhau ở cả 4 kiểu nhà
# nên chỉ có một id sàn cho hai gian đó. Hình: web/nha_art.js (HOUSE_DECO) gọi lại hàm vẽ nền của kiểu nhà.
HOUSE: dict[str, dict[str, Any]] = {
    "w_hroom": {"name": "Tường Phòng chính", "slot": "wall", "room": "room"},
    "w_hkitchen": {"name": "Tường Bếp", "slot": "wall", "room": "kitchen"},
    "w_hbedroom": {"name": "Tường Phòng ngủ", "slot": "wall", "room": "bedroom"},
    "f_hroom": {"name": "Sàn Phòng chính", "slot": "floor", "room": "room"},
    "f_hkitchen": {"name": "Sàn Bếp", "slot": "floor", "room": "kitchen"},
}
HOUSE_2: dict[str, dict[str, Any]] = {      # 1.38: nền vốn có của ba gian tầng 2 (bản cũ không biết → lưu ở "decor2")
    "w_hparlor": {"name": "Tường Phòng khách", "slot": "wall", "room": "parlor"},
    "w_hlibrary": {"name": "Tường Phòng sách", "slot": "wall", "room": "library"},
    "w_hattic": {"name": "Tường Gác mái", "slot": "wall", "room": "attic"},
    "f_hparlor": {"name": "Sàn Phòng khách", "slot": "floor", "room": "parlor"},
    "f_hlibrary": {"name": "Sàn Phòng sách", "slot": "floor", "room": "library"},
    "f_hattic": {"name": "Sàn Gác mái", "slot": "floor", "room": "attic"},
}
HOUSE.update(HOUSE_2)
HOUSE_SAME = {("floor", "bedroom"): "f_hroom"}      # nền theo kiểu nhà của gian này = mẫu nhà nào (để khỏi hiện trùng)
# 1.36: quà của tủ lịch Giáng sinh 2026 (le_core, ngăn 8: 3 mẫu tường · ngăn 15: 2 mẫu sàn) — không bán (price 0, "le").
# Bản 1.30 – 1.35 ở máy khác giữ hộ id lạ trong "own" / "use" (đúng dạng id) và vẽ gian đó theo kiểu nhà.
NOEL_TILES: dict[str, dict[str, Any]] = {
    "w_noeltuyet": {"name": "Bông tuyết trên nền thông", "ja": "雪の結晶", "price": 0, "le": True, "slot": "wall",
                    "desc": "Bông tuyết trắng trên nền xanh lá thông"},
    "w_noelkeo": {"name": "Sọc kẹo gậy", "ja": "キャンディケイン", "price": 0, "le": True, "slot": "wall",
                  "desc": "Sọc chéo đỏ trắng như kẹo gậy"},
    "w_noeldo": {"name": "Đỏ mận cây thông nhỏ", "ja": "もみの木", "price": 0, "le": True, "slot": "wall",
                 "desc": "Nền đỏ mận lấm tấm cây thông vàng"},
    "f_noelcaro": {"name": "Thảm caro đỏ", "ja": "タータン", "price": 0, "le": True, "slot": "floor",
                   "desc": "Caro đỏ kẻ xanh lá kiểu tartan"},
    "f_noellen": {"name": "Thảm len tuyết", "ja": "ノルディック", "price": 0, "le": True, "slot": "floor",
                  "desc": "Len trắng dệt hoa tuyết đỏ"},
}
PRESETS: dict[str, dict[str, Any]] = {}
for _k, _v in WALLS.items():
    PRESETS[_k] = dict(_v, slot="wall")
for _k, _v in FLOORS.items():
    PRESETS[_k] = dict(_v, slot="floor")
for _k, _v in NOEL_TILES.items():
    PRESETS[_k] = dict(_v)
for _k in list(PRESETS) + list(HOUSE):
    assert ID_RE.match(_k) and _k[0] == (PRESETS.get(_k) or HOUSE.get(_k))["slot"][0], _k
assert not set(PRESETS) & set(HOUSE)


def house_id(room: str, slot: str) -> str:
    """Id mẫu nhà ứng với nền theo kiểu nhà của gian này."""
    return HOUSE_SAME.get((slot, room)) or ("w_h" if slot == "wall" else "f_h") + room


class DecorError(ValueError):
    """Lỗi có câu tiếng Việt hiện cho người dùng."""


def _clean_text(raw: Any, limit: int, default: str) -> str:
    if more is not None:
        return more.clean_text(raw, limit, default)
    text = re.sub(r"[\x00-\x1f<>]", "", str(raw or "")).strip()
    return text[:limit] or default


def empty() -> dict[str, Any]:
    return {"own": [], "use": {r: {} for r in ROOMS}, "mine": {"items": {}, "next": 1}}


def slot_of(did: Any) -> str | None:
    """Chỗ dùng của một id mẫu có sẵn (kể cả id của bản mới hơn): w_… → wall, f_… → floor."""
    if isinstance(did, str) and ID_RE.match(did):
        return "wall" if did[0] == "w" else "floor"
    return None


def split(dec: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    """1.38: (phần "decor" mà bản 1.30 – 1.37 hiểu nguyên vẹn, phần "decor2"). Bản cũ chỉ đọc / ghi ba gian đầu và bỏ id nền
    nhà nó không biết, nhưng giữ hộ nguyên khoá lạ "decor2" → tường / sàn của tầng 2 không mất khi lưu ở máy còn bản cũ.
    Không có gì riêng của 1.38 thì "decor2" trống (không ghi khoá)."""
    one, two = dict(dec, use={r: {} for r in ROOMS_1}), {}
    for room, slots in (dec.get("use") or {}).items():
        for slot, did in slots.items():
            if room in ROOMS_1 and did not in HOUSE_2:
                one["use"][room][slot] = did
            else:
                two.setdefault(room, {})[slot] = did
    return one, ({"use": two} if two else {})


def keep_foreign(two: Any, prev: Any) -> dict[str, Any]:
    """Giữ phần "decor2" của bản mới hơn (gian lạ, khoá lạ) khi bản này ghi lại; gian đã biết thì theo bản này."""
    out = dict(two) if isinstance(two, dict) else {}
    if isinstance(prev, dict):
        use = prev.get("use") if isinstance(prev.get("use"), dict) else {}
        far = {r: v for r, v in use.items() if isinstance(r, str) and r not in ROOMS and isinstance(v, dict) and v}
        if far:
            out["use"] = dict(out.get("use") or {}, **far)
        for k, v in prev.items():
            if isinstance(k, str) and k != "use" and k not in out:
                out[k] = v
    return out


def clean(raw: Any, raw2: Any = None) -> dict[str, Any]:
    out = empty()
    if not isinstance(raw, dict):
        raw = {}
    own = raw.get("own") if isinstance(raw.get("own"), list) else []
    for did in own:
        if slot_of(did) and did not in out["own"] and len(out["own"]) < OWN_MAX:
            out["own"].append(did)
    mine = raw.get("mine") if isinstance(raw.get("mine"), dict) else {}
    items = mine.get("items") if isinstance(mine.get("items"), dict) else {}
    for tid, meta in items.items():
        if (isinstance(tid, str) and TILE_RE.match(tid) and isinstance(meta, dict) and meta.get("kind") in SLOTS
                and len(out["mine"]["items"]) < TILE_MAX):
            out["mine"]["items"][tid] = {"name": _clean_text(meta.get("name"), NAME_MAX, "Mẫu của tớ"), "kind": meta["kind"]}
    nxt = mine.get("next")
    biggest = max([int(t[1:]) for t in out["mine"]["items"]] or [0])
    out["mine"]["next"] = max(nxt if isinstance(nxt, int) and not isinstance(nxt, bool) and nxt > 0 else 1, biggest + 1)
    use = raw.get("use") if isinstance(raw.get("use"), dict) else {}
    use2 = raw2.get("use") if isinstance(raw2, dict) and isinstance(raw2.get("use"), dict) else {}
    for room in ROOMS:
        cur = use.get(room) if isinstance(use.get(room), dict) else {}
        cur2 = use2.get(room) if isinstance(use2.get(room), dict) else {}
        for slot in SLOTS:
            # gian cũ: mẫu chọn ở "decor" (kể cả vừa chọn bằng bản cũ) thắng nền nhà mới còn nằm ở "decor2"
            for did in (cur.get(slot), cur2.get(slot)):
                if usable(out, did, slot):
                    out["use"][room][slot] = did
                    break
    return out


def usable(dec: dict[str, Any], did: Any, slot: str) -> bool:
    """Mẫu này đang có và đúng chỗ (tường / sàn)?"""
    if not isinstance(did, str):
        return False
    if did in HOUSE:
        return HOUSE[did]["slot"] == slot
    if TILE_RE.match(did):
        meta = dec["mine"]["items"].get(did)
        return bool(meta) and meta["kind"] == slot
    return did in dec["own"] and slot_of(did) == slot


def buy(dec: dict[str, Any], did: Any) -> int:
    """Mua một mẫu có sẵn → giá phải trả."""
    if did in HOUSE:
        raise DecorError("Mẫu này có sẵn, không cần mua.")
    if did not in PRESETS:
        raise DecorError("Không có mẫu này.")
    if did in dec["own"]:
        raise DecorError("Mẫu này đã có rồi.")
    if did in NOEL_TILES:
        raise DecorError("Mẫu này là quà của Lịch chờ Giáng sinh, không bán.")
    dec["own"].append(did)
    return int(PRESETS[did]["price"])


def use(dec: dict[str, Any], room: Any, slot: Any, did: Any, rooms_open: list[str] | tuple[str, ...]) -> None:
    """Dùng một mẫu cho một gian ("" / None = về Theo kiểu nhà)."""
    if room not in ROOMS or slot not in SLOTS:
        raise DecorError("Không có gian này.")
    if room != "room" and room not in rooms_open:
        raise DecorError(("Mở rộng nhà" if room in ROOMS_1 else "Xây tầng 2") + " (tab Xây nhà) rồi mới trang trí " + ROOM_NAMES[room] + " được.")
    if did in (None, "", "none") or did == house_id(room, slot):      # nền nhà của chính gian này = Theo kiểu nhà
        dec["use"][room].pop(slot, None)
        return
    if not usable(dec, did, slot):
        wrong = (did in PRESETS and PRESETS[did]["slot"] != slot) or (did in HOUSE and HOUSE[did]["slot"] != slot) or (
            isinstance(did, str) and did in dec["mine"]["items"] and dec["mine"]["items"][did]["kind"] != slot)
        if wrong:
            raise DecorError("Mẫu này dành cho " + ("sàn" if slot == "wall" else "tường") + ".")
        raise DecorError("Chưa có mẫu này." if (did in PRESETS or (isinstance(did, str) and TILE_RE.match(did)))
                         else "Không có mẫu này.")
    if did not in PRESETS and did not in HOUSE and not TILE_RE.match(did):
        raise DecorError("Mẫu này của bản mới hơn, cập nhật để dùng nhé.")
    dec["use"][room][slot] = did


def tile_code(code: Any, palette: dict[str, str]) -> str | None:
    """Mã điểm ảnh một ô 16×16 → mã gọn; None nếu hỏng / trống."""
    flat = more.px_decode_wh(code, TILE_W, TILE_W, palette) if more is not None else None
    if flat is None or not flat.strip("."):
        return None
    return more.px_encode(flat)


def tile_save(dec: dict[str, Any], payload: Any, px_store: dict[str, str], palette: dict[str, str]) -> tuple[int, str, str]:
    """Tạo mẫu tự vẽ (TILE_PRICE) hoặc sửa (TILE_EDIT nếu đổi hình, đổi tên miễn phí). Trả (xu, id, mã lưu vào PX_KEY)."""
    if not isinstance(payload, dict):
        raise DecorError("Dữ liệu mẫu không hợp lệ.")
    kind = payload.get("kind")
    if kind not in SLOTS:
        raise DecorError("Chọn mẫu cho tường hay cho sàn đã nhé.")
    if more is None or more.px_decode_wh(payload.get("px"), TILE_W, TILE_W, palette) is None:
        raise DecorError("Hình vẽ bị lỗi, thử vẽ lại nhé.")
    code = tile_code(payload.get("px"), palette)
    if code is None:
        raise DecorError("Hình còn trống, vẽ gì đó đã nhé!")
    name = _clean_text(payload.get("name"), NAME_MAX, "Mẫu của tớ")
    items = dec["mine"]["items"]
    tid = payload.get("id")
    if tid:
        meta = items.get(tid) if isinstance(tid, str) else None
        if meta is None:
            raise DecorError("Không tìm thấy mẫu này.")
        if meta["kind"] != kind:
            raise DecorError("Không đổi được mẫu tường thành mẫu sàn (và ngược lại).")
        cost = TILE_EDIT if tile_code(px_store.get(tid), palette) != code else 0
    else:
        if len(items) >= TILE_MAX:
            raise DecorError(f"Đã có {TILE_MAX} mẫu tự vẽ, xoá bớt mẫu cũ đã nhé.")
        n = max(1, int(dec["mine"].get("next") or 1))
        while f"t{n}" in items:
            n += 1
        if n > 9999:
            raise DecorError("Hết chỗ tạo mẫu mới.")
        tid = f"t{n}"
        dec["mine"]["next"] = n + 1
        cost = TILE_PRICE
    items[tid] = {"name": name, "kind": kind}
    return cost, tid, code


def tile_delete(dec: dict[str, Any], tid: Any) -> None:
    """Xoá mẫu tự vẽ; gian đang dùng mẫu đó về Theo kiểu nhà."""
    if tid not in dec["mine"]["items"]:
        raise DecorError("Không tìm thấy mẫu này.")
    del dec["mine"]["items"][tid]
    for room in ROOMS:
        for slot in SLOTS:
            if dec["use"][room].get(slot) == tid:
                dec["use"][room].pop(slot, None)


def catalog_view() -> dict[str, Any]:
    return {"walls": [dict(v, id=k) for k, v in WALLS.items()], "floors": [dict(v, id=k) for k, v in FLOORS.items()],
            "noel": [dict(v, id=k) for k, v in NOEL_TILES.items()],         # 1.36: chỉ hiện khi đã có (quà tủ lịch)
            "house": [dict(v, id=k) for k, v in HOUSE.items()],
            "house_same": {slot + ":" + room: did for (slot, room), did in HOUSE_SAME.items()},
            "rooms": [{"id": r, "name": ROOM_NAMES[r]} for r in ROOMS],
            "tile": {"price": TILE_PRICE, "edit": TILE_EDIT, "max": TILE_MAX, "w": TILE_W}}


def tiles_view(dec: dict[str, Any], px_store: dict[str, str] | None, palette: dict[str, str]) -> list[dict[str, Any]]:
    """Mẫu tự vẽ cho giao diện: [{id, name, kind, px}] (px "" nếu điểm ảnh hỏng / chưa đồng bộ tới máy này)."""
    out = []
    for tid, meta in dec["mine"]["items"].items():
        out.append({"id": tid, "name": meta["name"], "kind": meta["kind"],
                    "px": tile_code((px_store or {}).get(tid), palette) or ""})
    return out
