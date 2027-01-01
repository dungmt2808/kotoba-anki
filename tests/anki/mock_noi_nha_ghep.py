"""Ghép ảnh phác "nới nhà" từ ảnh chụp canvas thật (mock_noi_nha.js). Chạy: python3 mock_noi_nha_ghep.py THƯ_MỤC_ẢNH ĐÍCH"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
im = lambda n: Image.open(os.path.join(SRC, n + ".png")).convert("RGB")
def font(sz, bold=False):
    for p in ("/usr/share/fonts/truetype/noto/NotoSans-%s.ttf" % ("Bold" if bold else "Regular"), "/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if bold else "")):
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()
INK, KEM = (59, 42, 32), (255, 246, 226)
def frame(img, title, note, name):
    pad, top = 24, 96; W, H = img.width + pad * 2, img.height + top + pad
    o = Image.new("RGB", (W, H), KEM); d = ImageDraw.Draw(o)
    d.text((pad, 18), title, font=font(28, True), fill=INK); d.text((pad, 56), note, font=font(19), fill=(110, 86, 66))
    o.paste(img, (pad, top)); d.rectangle([pad - 4, top - 4, pad + img.width + 3, top + img.height + 3], outline=INK, width=4)
    o.save(os.path.join(OUT, name + ".png")); print(name, o.size)
t1, t2, deep = im("t1_vua"), im("t2_vua"), im("sau_lon")
HX0, HX1, Y0 = 214, 1186, 52                        # nhà trên ảnh cỡ Vừa (×2): mái 0–52, ba gian 52–228
# A. tầng 2: mái đầy đủ (ảnh sâu) + tầng trên + tầng dưới; hai bên là vườn kéo cao
H = 108 + 176 * 2; a = Image.new("RGB", (1400, H)); px = t1.load()
top, mid = px[5, 2], px[5, 100]
for y in range(H - 130):
    k = y / (H - 130); a.paste(tuple(round(top[i] + (mid[i] - top[i]) * (int(k * 9) / 8 if k < .89 else 1)) for i in range(3)), (0, y, 1400, y + 1))
a.paste(t1.crop((0, 228 - 130, 1400, 228)), (0, H - 130))
a.paste(deep.crop((HX0, 12, HX1, 108)), (HX0, 12))
mask = Image.new("L", (HX1 - HX0, 96), 0); dp = deep.crop((HX0, 12, HX1, 108)).load(); mp = mask.load()
for y in range(96):                                  # bỏ trời quanh mái
    xs = [x for x in range(HX1 - HX0) if sum(dp[x, y]) < 200 or dp[x, y][0] > 150 and dp[x, y][2] < 120]
    if xs:
        for x in range(min(xs), max(xs) + 1): mp[x, y] = 255
b = Image.new("RGB", (1400, H))
for y in range(108):
    k = y / (H - 130); b.paste(tuple(round(top[i] + (mid[i] - top[i]) * int(k * 9) / 8) for i in range(3)), (0, y, 1400, y + 1))
a.paste(b.crop((HX0, 0, HX1, 108)), (HX0, 0)); a.paste(deep.crop((HX0, 12, HX1, 108)), (HX0, 12), mask)
a.paste(t2.crop((236, Y0, 1166, 228)), (236, 108)); a.paste(t1.crop((236, Y0, 1166, 228)), (236, 108 + 176))
frame(a, "A. Xây thêm tầng 2 — ba gian mới", "Chỗ đặt đồ gấp đôi (sàn 84 → 168 ô, tường cũng gấp đôi), tường / sàn riêng. Cỡ cảnh Lớn thấy cả hai tầng, cỡ Vừa bấm ◂ ▸.", "A_tang_2")
frame(deep, "B. Phòng sâu hơn — thêm ba hàng sàn", "Sàn 84 → 168 ô, tường giữ nguyên. Dải cảnh Trong nhà phải cao thêm khoảng 1/5 ở cỡ Vừa, nên ruộng bên dưới hụt đi.", "B_phong_sau")
# C. đồ nhỏ đặt trên mặt bàn / nóc tủ (×3)
C = {"k": "#1b1b2f", "w": "#ffffff", "g": "#3ccb5e", "G": "#2e8b3a", "p": "#ff7fa0", "r": "#ff4f6d", "y": "#ffd23f", "b": "#a0603a", "B": "#6b3b1f", "l": "#8fd3ff", "d": "#3d8bff", "t": "#e2a46a", "o": "#ff9f1c", "s": "#d4d4e0", "v": "#c77dff"}
MINI = {"cay": [".kgGgk.", "kgGgGgk", ".kgggk.", "..kGk..", ".krrrk.", ".krrrk.", "..kkk.."], "tach": ["......", "kkkkk.", "kwwwkk", "kwwwkk", ".kkkk."], "sach": ["..kkkkkk", ".krrrrrk", ".kkkkkkk", "kdddddk.", "kkkkkkk.", "kyyyyyyk", "kkkkkkkk"],
  "hoa": [".kpkpk.", "kpypypk", ".kpGpk.", "..kGk..", ".klllk.", ".klwlk.", "..kkk.."], "den": ["..kkkk..", ".kyyyyk.", "kyywwyyk", "kkkkkkkk", "...kk...", "..kbbk..", ".kkkkkk."], "anh": ["kkkkkkk", "kbbbbbk", "kblllbk", "kblgGbk", "kbgGGbk", "kbbbbbk", "kkkkkkk"],
  "banh": ["..krk...", ".kwwwwk.", "kpppppk.", "kyyyyyk.", "kkkkkkkk"], "gau": ["kk..kk", "ktkktk", "kttttk", "ktkktk", "kttttk", ".kkkk."], "chuong": [".kyk.", "kyyyk", "kyyyk", "kkkkk"]}
c = im("t1_lon"); dr = ImageDraw.Draw(c)
def mini(n, x, y):                                   # (x, y): góc dưới trái trên ảnh
    r = MINI[n]
    for j, row in enumerate(r):
        for i, ch in enumerate(row):
            if ch != ".": dr.rectangle([x + i * 3, y - (len(r) - j) * 3, x + i * 3 + 2, y - (len(r) - j) * 3 + 2], fill=C[ch])
for n, x, y in [("cay", 24, 156), ("sach", 366, 204), ("anh", 412, 204), ("hoa", 1148, 218), ("gau", 1172, 217), ("anh", 200, 804 - 470), ("tach", 874, 226), ("banh", 170, 334), ("tach", 226, 334), ("hoa", 712, 326)]:
    mini(n, x, y)
frame(c, "C. Đặt đồ nhỏ lên bàn, nóc tủ, kệ", "Mỗi mặt bàn / nóc tủ thêm 1–2 chỗ cho đồ nhỏ (chậu cây, tách trà, khung ảnh…). Không rộng thêm nhưng phòng trông đầy và riêng hơn.", "C_do_nho")
frame(t1, "Hiện tại", "Ba gian, mỗi gian ba hàng sàn — thêm vài món của 1.37 là gần kín.", "0_hien_tai")
