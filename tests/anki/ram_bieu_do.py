"""Vẽ biểu đồ SVG cho báo cáo bộ nhớ (1.36.7) — không cần thư viện ngoài.

  python3 ram_bieu_do.py thoigian OUT.svg "Tiêu đề" "tên=đường/dẫn/ram_x.jsonl" ...    tổng PSS (MB) theo phút
  python3 ram_bieu_do.py dongmo   OUT.svg "Tiêu đề" "tên=đường/dẫn/x.csv" ...           PSS tiến trình Anki theo số lần mở / đóng
     (csv: mỗi dòng "số_lần,MB")
Màu: 3 ô đầu của bảng màu phân loại mặc định (đã kiểm bằng validate_palette của skill dataviz: CVD ΔE 12,6, không phân biệt được
bằng màu thì vẫn có nhãn tên ở cuối mỗi đường + bảng số trong báo cáo). Sáng / tối theo prefers-color-scheme trong SVG.
"""
import json
import sys

W, H = 760, 330
L, R, T, B = 62, 200, 52, 44
LIGHT = ["#257de0", "#f47230", "#00b894"]
DARK = ["#338ced", "#e76624", "#00a888"]


def nice_max(v):
    for step in (50, 100, 200, 250, 500):
        if v / step <= 8:
            return step * (int(v / step) + 1), step
    return v, v / 5


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def chart(title, xlab, series, out):
    xs = [x for _, pts in series for x, _ in pts]
    ys = [y for _, pts in series for _, y in pts]
    xmax = max(xs) or 1
    ymax, ystep = nice_max(max(ys))
    xstep = 15 if xmax > 60 else 10 if xmax > 30 else 5
    px = lambda x: L + (W - L - R) * x / xmax
    py = lambda y: H - B - (H - T - B) * y / ymax
    css = ["svg{font-family:system-ui,-apple-system,'Segoe UI',sans-serif}",
           ".bg{fill:#ffffff}.t1{fill:#191919}.t2{fill:#666666}.grid{stroke:#e6e6e6}.axis{stroke:#bdbdbd}"]
    css += [".s%d{stroke:%s}.f%d{fill:%s}" % (i, c, i, c) for i, c in enumerate(LIGHT)]
    css.append("@media (prefers-color-scheme: dark){.bg{fill:#191919}.t1{fill:#efefef}.t2{fill:#9c9c9c}.grid{stroke:#333333}"
               ".axis{stroke:#555555}" + "".join(".s%d{stroke:%s}.f%d{fill:%s}" % (i, c, i, c) for i, c in enumerate(DARK)) + "}")
    o = ['<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d" role="img" aria-label="%s">' % (W, H, W, H, esc(title)),
         "<style>%s</style>" % "".join(css), '<rect class="bg" width="%d" height="%d" rx="8"/>' % (W, H),
         '<text class="t1" x="%d" y="24" font-size="15" font-weight="600">%s</text>' % (L, esc(title))]
    y = 0
    while y <= ymax:
        o.append('<line class="grid" x1="%d" x2="%d" y1="%.1f" y2="%.1f" stroke-width="1"/>' % (L, W - R, py(y), py(y)))
        o.append('<text class="t2" x="%d" y="%.1f" font-size="11" text-anchor="end">%d</text>' % (L - 8, py(y) + 4, y))
        y += ystep
    x = 0
    while x <= xmax:
        o.append('<text class="t2" x="%.1f" y="%d" font-size="11" text-anchor="middle">%d</text>' % (px(x), H - B + 16, x))
        x += xstep
    o.append('<line class="axis" x1="%d" x2="%d" y1="%.1f" y2="%.1f" stroke-width="1"/>' % (L, W - R, py(0), py(0)))
    o.append('<text class="t2" x="%d" y="%d" font-size="11">%s</text>' % (L, H - 8, esc(xlab)))
    o.append('<text class="t2" x="14" y="%d" font-size="11" transform="rotate(-90 14 %d)" text-anchor="middle">MB (PSS)</text>'
             % ((T + H - B) // 2, (T + H - B) // 2))
    # chú thích trên cùng
    lx = L
    for i, (name, _) in enumerate(series):
        o.append('<line class="s%d" x1="%d" x2="%d" y1="40" y2="40" stroke-width="2" stroke-linecap="round"/>' % (i, lx, lx + 16))
        o.append('<text class="t1" x="%d" y="44" font-size="12">%s</text>' % (lx + 22, esc(name)))
        lx += 34 + 7 * len(name)
    # đường + nhãn cuối (đẩy nhau ra nếu chồng)
    ends = []
    for i, (name, pts) in enumerate(series):
        d = " ".join(("M" if k == 0 else "L") + "%.1f %.1f" % (px(a), py(b)) for k, (a, b) in enumerate(pts))
        o.append('<path class="s%d" d="%s" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' % (i, d))
        ends.append([py(pts[-1][1]), i, name, pts[-1]])
    ends.sort()
    for k in range(1, len(ends)):
        if ends[k][0] - ends[k - 1][0] < 15:
            ends[k][0] = ends[k - 1][0] + 15
    for yy, i, name, (a, b) in ends:
        o.append('<circle class="f%d" cx="%.1f" cy="%.1f" r="4"/>' % (i, px(a), py(b)))
        o.append('<text class="t1" x="%.1f" y="%.1f" font-size="12">%s · %d MB</text>' % (px(a) + 9, yy + 4, esc(name), round(b)))
    o.append("</svg>")
    open(out, "w", encoding="utf-8").write("\n".join(o))


def main():
    kind, out, title = sys.argv[1:4]
    series = []
    for arg in sys.argv[4:]:
        name, path = arg.split("=", 1)
        if kind == "thoigian":
            rows = [json.loads(x) for x in open(path, encoding="utf-8") if x.strip()]
            pts = [(r["t"] / 60, r["mem"]["totalPss"]) for r in rows if r.get("label") != "cuối"]
        else:
            pts = [tuple(float(v) for v in ln.split(",")) for ln in open(path, encoding="utf-8") if ln.strip()]
        series.append((name, pts))
    chart(title, "phút học" if kind == "thoigian" else "số lần mở / đóng cửa sổ vườn", series, out)


if __name__ == "__main__":
    main()
