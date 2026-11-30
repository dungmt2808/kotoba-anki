"""Tóm tắt file đo của e2e_ram.js (1.36.7): mỗi file ram_<chế độ>.jsonl → bảng bộ nhớ theo thời gian + độ dốc (MB / giờ) từ phút
KB_TU (mặc định 30, bỏ phần ảnh / trang còn đang nạp lần đầu) tới cuối, cho tổng PSS cả cây tiến trình, tiến trình Anki (Python + Qt +
trình duyệt chính), các renderer, trang lớn nhất. USS gồm cả trang thư viện "riêng sạch" — nhảy +70 MB khi một Anki KHÁC trên cùng máy
thoát (thư viện Qt WebEngine thôi dùng chung); cột Pss_Anon (có từ 30/11 tối) không bị lệch kiểu đó.
Chạy: python3 ram_phan_tich.py OUT/…/ram_garden.jsonl OUT/…/ram_anki.jsonl … [--md]   (--md: in bảng Markdown cho báo cáo)
"""
import json
import os
import sys

FROM_MIN = float(os.environ.get("KB_TU", "30"))


def slope(pts):
    """Hồi quy tuyến tính (giây, MB) → MB / giờ."""
    if len(pts) < 3:
        return None
    n = len(pts)
    mx = sum(p[0] for p in pts) / n
    my = sum(p[1] for p in pts) / n
    den = sum((p[0] - mx) ** 2 for p in pts)
    if not den:
        return None
    return sum((p[0] - mx) * (p[1] - my) for p in pts) / den * 3600


def series(rows, f):
    out = []
    for r in rows:
        try:
            v = f(r)
        except (KeyError, TypeError):
            v = None
        if v is not None:
            out.append((r["t"], float(v)))
    return out


def main(paths, md):
    head = ["chế độ", "phút", "thẻ", "tổng PSS đầu → 30′ → cuối (MB)", "dốc từ 30′ (MB/giờ)", "Anki đầu → cuối", "dốc Anki",
            "Anki riêng (USS) 30′ → cuối", "Anki ẩn danh (Pss_Anon) 30′ → cuối", "trang lớn nhất 30′ → cuối", "JS sau dọn rác"]
    lines = []
    for p in paths:
        rows = [json.loads(x) for x in open(p, encoding="utf-8") if x.strip()]
        if not rows:
            continue
        name = os.path.basename(p)[4:-6]
        late = [r for r in rows if r["t"] >= FROM_MIN * 60 and r.get("label") != "cuối"]
        tot = series(rows, lambda r: r["mem"]["totalPss"])
        anki = series(rows, lambda r: r["mem"]["by"]["anki"]["pss"])
        rend = series(rows, lambda r: r["mem"]["by"]["renderer"]["pss"])
        at30 = min(rows, key=lambda r: abs(r["t"] - FROM_MIN * 60))
        s_tot = slope(series(late, lambda r: r["mem"]["totalPss"]))
        s_anki = slope(series(late, lambda r: r["mem"]["by"]["anki"]["pss"]))
        gcs = [r["heap"]["used"] for r in rows if r.get("gc") and r.get("heap")]
        fmt = lambda v: "—" if v is None else ("%+.1f" % v)
        last = rows[-1]
        uss = lambda r: r["mem"]["by"]["anki"]["uss"]
        top = lambda r: (r["mem"].get("top") or {}).get("pss")
        lines.append([name, "%d" % round(last["t"] / 60), str(last["cards"]),
                      "%.0f → %.0f → %.0f" % (tot[0][1], at30["mem"]["totalPss"], tot[-1][1]), fmt(s_tot),
                      "%.0f → %.0f" % (anki[0][1], anki[-1][1]) if anki else "—", fmt(s_anki),
                      "%.0f → %.0f" % (uss(at30), uss(last)),
                      ("%.0f → %.0f" % (at30["mem"]["by"]["anki"]["anon"], last["mem"]["by"]["anki"]["anon"])
                       if "anon" in at30["mem"]["by"]["anki"] and "anon" in last["mem"]["by"]["anki"] else "—"),
                      "%.0f → %.0f" % (top(at30), top(last)) if top(at30) and top(last) else "—",
                      (" → ".join("%.1f" % g for g in gcs[:1] + gcs[-1:])) if gcs else "—"])
    if md:
        print("| " + " | ".join(head) + " |")
        print("|" + "---|" * len(head))
        for ln in lines:
            print("| " + " | ".join(ln) + " |")
    else:
        w = [max(len(h), *(len(ln[i]) for ln in lines)) for i, h in enumerate(head)] if lines else []
        print("  ".join(h.ljust(w[i]) for i, h in enumerate(head)))
        for ln in lines:
            print("  ".join(x.ljust(w[i]) for i, x in enumerate(ln)))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    main(args, "--md" in sys.argv)
