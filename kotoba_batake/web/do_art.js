/* ことば畑 – 1.37: hình 26 món trang trí mới bán ở cửa hàng (người dùng 01/01/2027: "vẽ thêm nhiều vật phẩm nữa nhé").
   Nhà (15): tủ sách lớn, cây mèo, bàn máy tính, máy hát, kệ cây, lò sưởi, rèm vải chàm, bản đồ, ghế lười · lò nướng, máy pha cà phê,
   tủ bánh · kính thiên văn, đống thú bông, chuông trăng sao. Sân (11): lều, lửa trại, xe đạp, cầu trượt, nhà cây, võng, xe kem,
   giàn nho, chuồng thỏ, cối xay gió, hố cát.
   install(L): home.js gọi sau khi dựng sprite của mình (như finds_art.js) → SPR, GLOW (sáng ban đêm), EXTRA (phần vẽ động theo
   thời gian), pal() / frameOf() (rèm, võng đung đưa). Hình dựng bằng hình cơ bản rồi tự viền. Không dùng emoji. */
var GardenDoArt = (function () {
  "use strict";
  const PAL = { N: "#4b5263", T: "#d9b26a", L: "#3f74c9", M: "#c97b4a", O: "#c96a10", W: "#d6e6f5", Y: "#fff6a8" };
  function make(w, h) {
    const g = []; for (let j = 0; j < h; j++) { g.push(new Array(w).fill(".")); }
    const q = {
      w: w, h: h, g: g,
      r: (x, y, a, b, c) => { for (let j = y; j < y + b; j++) { for (let i = x; i < x + a; i++) { if (g[j] && i >= 0 && i < w) { g[j][i] = c; } } } return q; },
      d: (c, ...at) => { for (let i = 0; i < at.length; i += 2) { const x = at[i], y = at[i + 1]; if (g[y] && x >= 0 && x < w) { g[y][x] = c; } } return q; },
      l: (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) { q.d(c, Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n)); } return q; },
      o: (cx, cy, rx, ry, c) => { for (let j = 0; j < h; j++) { for (let i = 0; i < w; i++) { const a = (i - cx) / rx, b = (j - cy) / ry; if (a * a + b * b <= 1.02) { g[j][i] = c; } } } return q; },
      s: (x, y, list) => { list.forEach((t, j) => { for (let i = 0; i < t.length; i++) { if (t[i] !== ".") { q.d(t[i], x + i, y + j); } } }); return q; }
    };
    return q;
  }
  function ol(q) {                                 // viền mực, nới 1 ô mỗi bên
    const W = q.w + 2, e = new Array(W).fill("."), g = [e].concat(q.g.map((r) => ["."].concat(r, ["."])), [e]);
    return g.map((r, j) => r.map((c, i) => (c !== "." ? c : ((g[j - 1] || e)[i] !== "." || (g[j + 1] || e)[i] !== "." || (r[i - 1] || ".") !== "." || (r[i + 1] || ".") !== ".") ? "k" : ".")).join(""));
  }
  const MEOW = ["k.....k", "ktkkktk", "ktttttk", "kktktkk", "kttpttk", ".kkkkk."];
  const ITEMS = {};

  // =====================================================================================================
  // Trong nhà — phòng chính
  // =====================================================================================================
  // Tủ sách lớn: ba ngăn đầy sách, mèo ngủ trên nóc (đuôi + hơi thở vẽ động)
  ITEMS.tusach = (function () {
    const q = make(28, 30), C = ["r", "d", "y", "g", "p", "o", "v", "L", "R", "a"];
    q.r(0, 7, 28, 22, "B").r(1, 8, 26, 20, "b");
    [[8, 5], [15, 5], [22, 5]].forEach(([y, h], k) => {
      q.r(2, y, 24, h + 1, "n");
      let x = 2, n = k * 3; while (x < 25) { const w = (n * 7 + k) % 3 === 0 ? 2 : 1, hh = h - ((n * 5 + k) % 3 === 0 ? 1 : 0); if ((n + k) % 9 !== 7) { q.r(x, y + 1 + h - hh, w, hh, C[(n * 3 + k) % 10]); if (w === 2) { q.d("c", x, y + 3); } } x += w + (n % 4 === 3 ? 1 : 0); n++; }
      q.r(1, y + h + 1, 26, 1, "t");
    });
    q.r(19, 17, 5, 4, "n").r(20, 18, 3, 3, "l").d("w", 20, 18).r(20, 21, 3, 0, "b");                 // quả cầu nhỏ giữa ngăn
    q.r(0, 28, 3, 2, "B").r(25, 28, 3, 2, "B");
    q.o(9, 6, 6, 3, "t").r(3, 7, 13, 1, "B").o(4.5, 4.5, 3, 2.6, "t").d("t", 2, 1, 2, 2, 7, 1, 7, 2, 3, 2, 6, 2).d("k", 3, 5, 4, 5, 6, 5).d("O", 9, 3, 11, 3, 13, 4);   // mèo cuộn tròn
    return ol(q);
  })();
  // Cây mèo: trụ quấn thừng, hai tầng, hốc tròn; mèo thò đầu ra khỏi hốc (vẽ động)
  ITEMS.caymeo = ol(make(14, 29).r(0, 27, 14, 2, "B").r(0, 26, 14, 1, "t").r(5, 2, 4, 25, "T").r(5, 4, 4, 1, "O").r(5, 7, 4, 1, "O").r(5, 10, 4, 1, "O").r(5, 13, 4, 1, "O")
    .r(1, 0, 12, 2, "p").r(1, 1, 12, 1, "P").r(7, 9, 7, 2, "p").r(7, 10, 7, 1, "P").r(0, 15, 13, 11, "c").r(0, 15, 13, 2, "p").r(0, 24, 13, 2, "h").o(6, 20.5, 3.6, 3.6, "n").l(12, 11, 12, 13, "s").r(11, 14, 3, 2, "r"));
  // Bàn máy tính: màn hình chạy chữ (vẽ động), đèn bàn, thùng máy, cốc bút
  ITEMS.maytinh = ol(make(28, 24).r(0, 13, 28, 2, "t").r(0, 15, 28, 1, "B").r(1, 16, 2, 8, "B").r(25, 16, 2, 8, "B").r(18, 16, 6, 7, "N").r(19, 17, 4, 1, "m").d("g", 22, 19).r(18, 23, 6, 1, "k")
    .r(8, 1, 13, 9, "n").r(9, 2, 11, 7, "U").r(13, 10, 3, 2, "N").r(11, 12, 7, 1, "N").r(3, 12, 4, 1, "n").l(4, 11, 3, 6, "S").l(3, 6, 6, 3, "S").r(5, 2, 4, 1, "r").r(4, 3, 4, 1, "r").r(23, 10, 3, 3, "a").d("o", 23, 9).d("r", 24, 8, 24, 9).d("d", 25, 9).r(6, 16, 8, 2, "b").d("i", 10, 17));
  // Máy hát đĩa loa kèn: đĩa quay, nốt nhạc bay (vẽ động)
  ITEMS.mayhat = ol(make(15, 21).o(9.5, 4.5, 5, 4.6, "i").o(9.5, 4.5, 3.4, 3, "y").o(9.5, 4.5, 1.6, 1.4, "B").l(6, 8, 3, 11, "i").l(5, 8, 2, 11, "O").r(2, 11, 2, 3, "i").r(0, 14, 15, 6, "b").r(0, 14, 15, 1, "t").r(0, 19, 15, 1, "B").r(1, 12, 11, 2, "n").d("i", 7, 17, 12, 17).r(6, 16, 3, 2, "i").r(0, 20, 2, 1, "B").r(13, 20, 2, 1, "B"));
  // Kệ cây treo tường: hai tầng chậu, dây lá rủ
  ITEMS.kecay = (function () {
    const q = make(28, 20);
    q.r(0, 7, 28, 2, "t").r(0, 8, 28, 1, "b").r(3, 16, 22, 2, "t").r(3, 17, 22, 1, "b").r(4, 9, 1, 7, "S").r(23, 9, 1, 7, "S");
    q.r(2, 4, 5, 3, "M").o(4, 2, 2.6, 2.2, "g").d("f", 3, 1, 5, 2);                                   // bụi tròn
    q.r(11, 4, 4, 3, "w").d("s", 14, 5, 14, 6).l(13, 3, 13, 0, "G").d("g", 12, 2, 14, 1, 11, 1, 15, 2).d("g", 12, 0);   // cây thẳng
    q.r(20, 4, 5, 3, "a").o(22, 3, 1.6, 2.4, "j").d("p", 22, 0).d("w", 21, 2, 23, 3, 22, 4);          // xương rồng hoa
    q.r(6, 13, 5, 3, "L").l(6, 13, 4, 15, "g").l(4, 15, 4, 19, "g").d("G", 3, 16, 5, 18, 3, 19).l(10, 13, 12, 14, "g").l(12, 14, 12, 15, "g").d("G", 8, 12, 9, 11, 7, 11);
    q.r(16, 13, 5, 3, "p").l(18, 12, 18, 10, "G").d("y", 17, 10, 19, 10, 18, 9, 18, 11).d("o", 18, 10).l(20, 13, 22, 14, "g").l(22, 14, 22, 19, "g").d("G", 21, 16, 23, 17, 21, 19);
    return ol(q);
  })();
  // Lò sưởi gạch: lửa bập bùng (vẽ động), đồng hồ + ảnh trên bệ
  ITEMS.losuoi = (function () {
    const q = make(30, 28);
    q.r(0, 6, 30, 2, "t").r(0, 8, 30, 1, "B").r(2, 9, 26, 19, "M");
    for (let j = 9; j < 28; j += 3) { q.r(2, j + 2, 26, 1, "O"); for (let i = 4 + (j % 2) * 3; i < 28; i += 6) { q.r(i, j, 1, 2, "O"); } }
    q.r(7, 13, 16, 15, "N").r(8, 14, 14, 14, "n").r(9, 13, 12, 1, "n").r(9, 25, 12, 2, "B").r(10, 24, 10, 1, "b").r(0, 27, 30, 1, "s");
    q.r(3, 1, 5, 5, "b").r(4, 2, 3, 3, "l").d("g", 4, 4, 5, 4, 6, 4).o(15, 3, 2.6, 2.6, "y").o(15, 3, 1.6, 1.6, "w").d("k", 15, 2, 15, 3, 16, 3).r(23, 3, 3, 3, "w").d("R", 24, 0, 24, 1, 24, 2, 23, 1, 25, 1);
    return ol(q);
  })();
  // Rèm noren chàm: bốn tà có chữ ゆ cách điệu; hai khung đung đưa
  function noren(sw) {
    const q = make(28, 18); q.r(0, 0, 28, 2, "t").r(0, 1, 28, 1, "b");
    [0, 1, 2, 3].forEach((k) => { const x = 1 + k * 7 - (k > 1 ? 1 : 0) + (k > 1 ? 1 : 0); for (let j = 2; j < 17; j++) { const s = Math.round(sw * (j - 2) / 12 * (k % 2 ? 1 : 0.6)); q.r(x + s, j, 6, 1, j === 16 ? "U" : "u"); q.d("L", x + s, j); } });
    const c = Math.round(sw * 0.4); q.o(13.5 + c, 8.5, 5, 5, "w").o(13.5 + c, 8.5, 3.4, 3.4, "u").r(13 + c, 5, 2, 8, "w").r(10 + c, 8, 8, 1, "w"); q.r(13 + c, 3, 1, 14, "U");
    return ol(q);
  }
  ITEMS.remvai = noren(0);
  // Bản đồ thế giới: máy bay giấy bay từ Việt Nam sang Nhật (vẽ động)
  ITEMS.bando = ol(make(30, 19).r(0, 0, 30, 19, "b").r(0, 0, 30, 1, "t").r(1, 1, 28, 17, "l").r(1, 1, 28, 1, "W")
    .s(2, 3, ["..gg.gg......gggggggg...", ".ggggg...g.gggggggggggg.", ".ggggg..gggggggggggggg..", "..ggg...gg.gggggggggg...", "...g.....gggggfgggggg.g.", "...gg...ggggg.ffgggg.g..", "....gg..gggggg.f.gg.g...", "....ggg..ggggg..f.g.....", ".....ggg..ggg....ff.....", ".....gg...ggg.....fgg...", ".....gg...gg......gggg..", ".....g....g......ggggg..", ".....g............ggg..."]).d("r", 19, 11).d("r", 24, 7).d("w", 3, 16, 4, 16, 5, 16));
  // Ghế lười
  ITEMS.gheluoi = ol(make(16, 13).o(8, 8, 7.8, 4.8, "a").o(6, 4.5, 4.6, 4.2, "a").r(0, 11, 16, 2, "A").o(5.5, 4, 2.6, 2, "W").o(10, 7, 3.6, 1.6, "A").d("A", 2, 8, 3, 9, 13, 10).r(7, 1, 2, 1, "y"));

  // ---- Bếp ----
  ITEMS.lonuong = ol(make(15, 20).r(0, 2, 15, 17, "s").r(0, 2, 15, 1, "w").r(13, 3, 2, 16, "m").r(1, 4, 12, 2, "N").d("r", 2, 4).d("y", 5, 4).r(8, 4, 4, 1, "g").r(1, 7, 12, 9, "N").r(2, 8, 10, 7, "B").r(2, 12, 10, 1, "S").r(1, 17, 12, 1, "m").r(0, 19, 2, 1, "N").r(13, 19, 2, 1, "N")
    .r(3, 0, 8, 2, "t").r(4, 0, 6, 1, "h").d("O", 5, 1, 7, 1, 9, 1));
  ITEMS.mayphe = ol(make(14, 17).r(0, 0, 14, 5, "r").r(0, 0, 14, 1, "p").r(0, 4, 14, 1, "R").r(1, 5, 3, 9, "N").r(0, 14, 14, 3, "R").r(0, 14, 14, 1, "r").r(7, 5, 4, 1, "N").d("N", 8, 6, 9, 6).r(6, 10, 5, 4, "w").r(7, 10, 3, 1, "B").d("s", 10, 12, 10, 13).r(11, 11, 2, 1, "w").d("w", 12, 12).d("c", 3, 2).d("g", 11, 2).r(5, 2, 4, 1, "N"));
  ITEMS.tubanh = ol(make(28, 24).r(0, 0, 28, 2, "w").r(0, 2, 28, 14, "W").r(0, 2, 1, 14, "w").r(0, 8, 28, 1, "s").r(0, 15, 28, 1, "s").r(0, 16, 28, 7, "p").r(0, 16, 28, 1, "P").r(0, 23, 28, 1, "R").d("w", 2, 3, 3, 4, 2, 4, 25, 11, 26, 10)
    .r(3, 5, 6, 3, "c").r(3, 4, 6, 1, "w").d("r", 4, 3, 7, 3).r(3, 6, 6, 1, "p")
    .o(13.5, 6, 2.6, 2.2, "p").d("W", 13, 6, 14, 6).d("y", 12, 5, 15, 5).d("l", 14, 4)
    .r(19, 5, 6, 3, "B").r(19, 4, 6, 1, "b").d("r", 21, 3).d("w", 23, 4, 20, 4)
    .r(3, 12, 3, 3, "f").r(3, 11, 3, 1, "g").r(8, 12, 3, 3, "h").r(8, 11, 3, 1, "w").d("r", 9, 10).r(13, 12, 3, 3, "l").r(13, 11, 3, 1, "w").o(20, 13, 3.4, 2, "h").d("O", 18, 12, 20, 12, 22, 12)
    .r(8, 18, 12, 3, "w").d("r", 10, 19, 12, 19, 13, 19, 15, 19, 17, 19));
  // ---- Phòng ngủ ----
  ITEMS.kinhthien = ol(make(18, 25).l(8, 11, 2, 24, "b").l(9, 11, 3, 24, "B").l(9, 11, 15, 24, "b").l(8, 11, 14, 24, "B").r(8, 11, 2, 13, "B").r(7, 10, 4, 3, "N")
    .l(1, 14, 15, 3, "u").l(1, 13, 15, 2, "d").l(1, 12, 15, 1, "d").l(2, 14, 15, 4, "U").r(14, 0, 4, 5, "i").r(16, 1, 2, 3, "l").r(0, 12, 2, 3, "i").d("y", 6, 9, 7, 8));
  ITEMS.thubong = ol(make(16, 17).o(4, 12, 4, 4, "t").d("t", 1, 8, 7, 8, 1, 7, 7, 7).d("k", 3, 11, 6, 11).d("B", 4, 13, 5, 13).o(12, 12.5, 3.6, 3.6, "g").r(9, 8, 2, 2, "g").r(13, 8, 2, 2, "g").d("k", 10, 9, 14, 9).r(11, 13, 3, 1, "G")
    .o(8, 6, 3.4, 3, "w").r(6, 0, 2, 4, "w").r(9, 0, 2, 4, "w").d("P", 6, 1, 6, 2, 10, 1, 10, 2).d("k", 7, 6, 9, 6).d("p", 8, 7).r(6, 9, 5, 1, "r").r(0, 16, 16, 1, "P"));
  // chuông treo trăng sao: trăng, hai sao, mây dưới thanh gỗ; ba khung đung đưa
  function mobile(a, b, c) {
    const q = make(17, 21), star = (x, y, k) => q.r(x, y - 1, 1, 3, k).r(x - 1, y, 3, 1, k);
    q.r(8, 0, 1, 2, "B").r(1, 2, 15, 1, "t").r(1, 3, 15, 1, "b").l(3, 4, 3 + a, 9, "S").l(8, 4, 8 + b, 10, "S").l(14, 4, 14 + c, 7, "S");
    star(3 + a, 11, "y"); star(14 + c, 9, "p"); q.r(14 + c, 11, 1, 3, "S"); q.r(12 + c, 14, 5, 2, "W").r(13 + c, 13, 3, 1, "W").r(12 + c, 15, 5, 1, "l");
    q.o(8 + b, 15, 4, 4.4, "y").o(9.8 + b, 14, 3, 3.4, "."); q.d("w", 5 + b, 14);
    return ol(q);
  }
  ITEMS.chuongsao = mobile(0, 0, 0);

  // =====================================================================================================
  // Ngoài sân
  // =====================================================================================================
  ITEMS.leutrai = (function () {
    const q = make(30, 21);
    for (let j = 0; j < 20; j++) { const a = Math.round(14 - j * 0.68), b = Math.round(15 + j * 0.74); q.r(a, j, b - a + 1, 1, "y"); q.r(a, j, Math.max(1, Math.round((b - a) * 0.3)), 1, "o"); if (j % 5 === 4) { q.d("Y", b - 2, j); } }
    for (let j = 7; j < 20; j++) { const r = Math.round((j - 6) * 0.42); q.r(17 - r, j, r * 2 + 1, 1, "n"); }
    q.l(17, 7, 12, 19, "c").l(17, 7, 22, 19, "c").r(14, 0, 2, 1, "B").r(1, 20, 29, 1, "O").d("r", 20, 3, 21, 3, 20, 4, 21, 4);
    return ol(q);
  })();
  ITEMS.luatrai = ol(make(16, 8).r(1, 5, 14, 2, "S").d("s", 2, 5, 6, 5, 10, 5, 13, 5).d("m", 4, 6, 8, 6, 12, 6).l(2, 4, 12, 1, "b").l(13, 4, 3, 1, "B").l(3, 5, 13, 2, "B").r(6, 2, 4, 3, "N"));
  ITEMS.xedap = (function () {
    const q = make(29, 20);
    const wheel = (x) => { for (let a = 0; a < 40; a++) { const t = a / 40 * 6.283; q.d("N", Math.round(x + Math.cos(t) * 5), Math.round(14 + Math.sin(t) * 5)); } q.l(x - 4, 14, x + 4, 14, "s").l(x, 10, x, 18, "s").d("i", x, 14); };
    wheel(5); wheel(22);
    q.l(5, 14, 9, 7, "r").l(9, 7, 19, 7, "r").l(9, 7, 13, 14, "r").l(13, 14, 19, 8, "r").l(5, 14, 13, 14, "r").l(19, 5, 22, 14, "r").r(7, 5, 5, 2, "B").l(18, 4, 21, 3, "N").d("i", 13, 14).r(21, 4, 8, 5, "T").r(21, 6, 8, 1, "O").d("p", 21, 2, 23, 1, 27, 2).d("y", 22, 2, 25, 1, 28, 1).d("w", 24, 2, 26, 2).d("g", 22, 3, 24, 3, 26, 3, 28, 3).r(13, 15, 1, 4, "N").d("N", 12, 19, 14, 19);
    return ol(q);
  })();
  ITEMS.cautruot = ol(make(31, 26).l(2, 8, 2, 25, "d").l(3, 8, 3, 25, "u").l(8, 8, 8, 25, "d").r(3, 12, 5, 1, "y").r(3, 16, 5, 1, "y").r(3, 20, 5, 1, "y").r(3, 24, 5, 1, "y").r(1, 7, 10, 2, "r")
    .l(10, 7, 26, 23, "y").l(10, 8, 26, 24, "y").l(10, 9, 25, 24, "o").l(11, 7, 27, 23, "Y").r(26, 23, 5, 2, "y").r(26, 24, 5, 1, "o").l(18, 17, 18, 25, "u").l(2, 7, 2, 2, "d").l(9, 7, 9, 2, "d").r(0, 1, 12, 2, "r").r(1, 0, 10, 1, "p").d("w", 3, 1, 6, 1, 9, 1));
  ITEMS.nhacay = (function () {
    const q = make(31, 44);
    q.r(13, 24, 5, 20, "b").r(13, 24, 1, 20, "B").r(17, 24, 1, 20, "B").d("B", 15, 30, 15, 36).l(13, 43, 10, 43, "B").l(17, 43, 20, 43, "B").l(14, 30, 8, 25, "b").l(16, 30, 23, 25, "b");
    q.o(15, 8, 13, 7, "G").o(8, 11, 7.4, 6, "g").o(22, 11, 7.6, 6, "g").o(15, 6, 9, 5.4, "g").o(12, 4, 4, 2, "f").d("f", 5, 9, 6, 8, 23, 8, 24, 9, 20, 5);
    q.r(6, 13, 18, 12, "t").r(6, 24, 18, 1, "B"); for (let i = 8; i < 24; i += 3) { q.r(i, 13, 1, 11, "h"); }
    for (let j = 0; j < 5; j++) { q.r(10 - j * 2 - 1, 9 + j, 12 + j * 4, 1, j % 2 ? "R" : "r"); }
    q.r(8, 16, 5, 5, "B").r(9, 17, 3, 3, "l").d("w", 9, 17).r(16, 16, 5, 8, "B").r(17, 17, 3, 7, "O").d("y", 19, 20).r(4, 25, 23, 1, "B").r(4, 24, 23, 1, "b");
    for (let j = 26; j < 43; j++) { q.d("T", 22, j, 26, j); if (j % 3 === 0) { q.r(23, j, 3, 1, "t"); } }
    return ol(q);
  })();
  function hammock(sw) {
    const q = make(31, 20);
    q.r(1, 0, 2, 20, "b").r(28, 0, 2, 20, "b").r(0, 19, 4, 1, "B").r(27, 19, 4, 1, "B").d("t", 1, 2, 28, 2).l(3, 3, 7, 7, "T").l(27, 3, 23, 7, "T");
    for (let i = 6; i < 25; i++) { const u = (i - 15) / 9.5, y = Math.round(13 + sw - u * u * 6); q.r(i, y, 1, 3, ["r", "w", "r", "y"][Math.floor(i / 2) % 4]); q.d("R", i, y + 3); }
    q.r(7, 6 + sw, 4, 3, "l").d("w", 7, 6 + sw);
    return ol(q);
  }
  ITEMS.vong = hammock(0);
  ITEMS.xekem = (function () {
    const q = make(30, 31);
    for (let j = 0; j < 6; j++) { const r = [4, 8, 11, 13, 14, 14][j]; for (let i = -r; i <= r; i++) { q.d(Math.floor((i + 21) / 4) % 2 ? "p" : "w", 15 + i, j); } }
    for (let i = 1; i < 30; i += 4) { q.r(i, 6, 3, 1, i % 8 === 1 ? "w" : "p"); }
    q.r(15, 6, 1, 10, "m").r(2, 15, 26, 2, "w").r(2, 17, 26, 8, "l").r(2, 23, 26, 2, "d").r(2, 17, 26, 1, "W");
    q.d("T", 6, 20, 7, 20, 8, 20, 6, 21, 7, 21, 8, 21, 7, 22, 7, 23).d("p", 6, 19, 7, 19, 8, 19, 7, 18).d("T", 14, 21, 15, 21, 16, 21, 15, 22, 15, 23).d("c", 14, 20, 15, 20, 16, 20, 14, 19, 15, 19, 16, 19, 15, 18).d("T", 22, 20, 23, 20, 24, 20, 23, 21, 23, 22).d("f", 22, 19, 23, 19, 24, 19, 23, 18);
    q.o(7, 27, 3.4, 3.4, "N").o(7, 27, 2, 2, "s").o(23, 27, 3.4, 3.4, "N").o(23, 27, 2, 2, "s").r(3, 12, 3, 3, "r").r(3, 11, 3, 1, "s").r(8, 12, 3, 3, "y").r(8, 11, 3, 1, "s").r(22, 11, 4, 4, "W").d("p", 23, 13).d("f", 24, 12).d("c", 23, 12);
    return ol(q);
  })();
  ITEMS.giannho = (function () {
    const q = make(31, 30);
    q.r(2, 5, 2, 25, "b").r(27, 5, 2, 25, "b").r(14, 5, 2, 9, "b").d("t", 2, 8, 27, 8).r(0, 3, 31, 2, "t").r(0, 4, 31, 1, "B");
    for (let i = 1; i < 31; i += 5) { q.r(i, 1, 2, 2, "b"); }
    [[3, 3], [8, 2], [13, 3], [18, 2], [23, 3], [28, 2], [5, 5], [11, 5], [20, 5], [26, 5]].forEach(([x, y], n) => { q.o(x, y, 2.8, 2, n % 2 ? "g" : "G"); q.d("f", x - 1, y - 1); });
    const nho = (x, y, a, b) => { q.r(x, y, 4, 2, a).r(x, y + 2, 4, 1, b).r(x + 1, y + 3, 2, 2, a).d(b, x + 1, y + 5); q.d("P", x, y); };
    nho(5, 8, "v", "z"); nho(10, 8, "v", "z"); nho(18, 8, "f", "g"); nho(23, 8, "v", "z");
    q.l(3, 9, 3, 20, "g").d("G", 2, 12, 4, 15, 2, 18).l(28, 9, 28, 16, "g").d("G", 29, 11, 27, 14);
    q.r(9, 22, 13, 2, "t").r(9, 23, 13, 1, "b").r(10, 24, 2, 6, "B").r(19, 24, 2, 6, "B").r(14, 20, 3, 2, "W").d("v", 15, 20);
    return ol(q);
  })();
  ITEMS.chuongtho = ol(make(30, 22).r(0, 6, 14, 15, "t").r(0, 6, 1, 15, "b").r(3, 6, 1, 15, "h").r(7, 6, 1, 15, "h").r(11, 6, 1, 15, "h").o(7, 15, 3.6, 4, "n").r(4, 15, 7, 6, "n")
    .l(0, 6, 7, 0, "r").l(14, 6, 7, 0, "r").r(6, 1, 3, 1, "r").r(5, 2, 5, 1, "r").r(4, 3, 7, 1, "R").r(2, 4, 11, 1, "r").r(0, 5, 15, 2, "R").r(6, 8, 3, 2, "w").d("p", 7, 8)
    .r(14, 15, 16, 2, "w").r(14, 16, 16, 1, "s").r(16, 13, 2, 8, "w").r(22, 13, 2, 8, "w").r(28, 13, 2, 8, "w").r(0, 20, 30, 2, "g").d("G", 15, 20, 20, 21, 25, 20, 27, 21));
  ITEMS.coixay = (function () {
    const q = make(17, 34);
    for (let j = 8; j < 33; j++) { const r = 4 + Math.floor((j - 8) / 7); q.r(8 - r, j, r * 2 + 1, 1, (j % 6 === 5) ? "s" : "w"); q.r(8 + r - 1, j, 2, 1, "s"); }
    q.r(3, 5, 11, 1, "r").r(4, 4, 9, 1, "r").r(5, 3, 7, 1, "r").r(6, 2, 5, 1, "R").r(7, 1, 3, 1, "R").r(3, 6, 11, 2, "R").r(6, 14, 4, 4, "B").r(7, 15, 2, 2, "l").r(5, 26, 6, 7, "B").r(6, 27, 4, 6, "b").d("y", 9, 30).r(0, 33, 17, 1, "G").d("r", 1, 32, 14, 32).d("y", 3, 32, 16, 32);
    return ol(q);
  })();
  ITEMS.hocat = ol(make(31, 16).r(0, 9, 31, 7, "b").r(0, 9, 31, 1, "t").r(0, 15, 31, 1, "B").r(2, 10, 27, 4, "h").r(2, 10, 27, 1, "c")
    .r(5, 5, 9, 6, "T").r(4, 3, 3, 8, "T").r(12, 3, 3, 8, "T").r(8, 2, 3, 4, "T").d("h", 4, 2, 6, 2, 12, 2, 14, 2, 8, 1, 10, 1).r(9, 8, 2, 3, "B").d("B", 5, 5, 13, 5).r(9, 0, 1, 1, "B")
    .r(20, 6, 5, 5, "r").r(20, 6, 5, 1, "p").d("s", 20, 5, 21, 4, 22, 4, 23, 4, 24, 5).l(27, 11, 29, 6, "d").r(26, 11, 2, 2, "y").d("o", 17, 12, 18, 12, 17, 11));

  const IDS = Object.keys(ITEMS);
  function install(L) {
    const { SPR, GLOW, EXTRA, P, box } = L;
    Object.keys(PAL).forEach((k) => { if (!P[k]) { P[k] = PAL[k]; } });
    IDS.forEach((id) => { SPR[id] = ITEMS[id]; });
    const ALT = L.ALT || {};
    ALT.remvai = { gio: noren(2) };
    ALT.vong = { du: hammock(1) };
    ALT.chuongsao = { trai: mobile(-1, 0, 1), phai: mobile(1, -1, 0) };
    GLOW.losuoi = [20, 16]; GLOW.leutrai = [13, 16]; GLOW.luatrai = [0, 15]; GLOW.maytinh = [7, 14]; GLOW.nhacay = [19, 14]; GLOW.chuongsao = [9, 12]; GLOW.tubanh = [9, 14];
    if (!EXTRA) { return api(ALT); }
    const sin = Math.sin, fl = Math.floor, C = (k) => P[k] || k;
    const b = (ctx, S, x, y, w, h, c) => box(ctx, Math.round(x), Math.round(y), w, h, C(c), S);
    const rise = (ctx, S, x, y, now, seed, n, up, every, col) => { for (let k = 0; k < n; k++) { const ph = (now / every + k / n + seed * 0.17) % 1; ctx.globalAlpha = 0.55 * (1 - ph); b(ctx, S, x + sin(ph * 6 + k) * 1.2, y - ph * up, 2, 1, col || "#ffffff"); } ctx.globalAlpha = 1; };
    const notes = (ctx, S, x, y, now, seed) => { for (let k = 0; k < 2; k++) { const ph = (now / 2600 + k / 2 + seed * 0.13) % 1, X = x + ph * 5 + sin(ph * 7) * 1.5, Y = y - ph * 12; ctx.globalAlpha = ph < 0.8 ? 1 : (1 - ph) * 5; b(ctx, S, X + 1, Y, 1, 4, "k"); b(ctx, S, X, Y + 3, 2, 1, "k"); b(ctx, S, X + 2, Y, 1, 2, k ? "r" : "d"); } ctx.globalAlpha = 1; };
    const flame = (ctx, S, x, y, now, w, seed) => { for (let i = 0; i < w; i++) { const u = 1 - Math.abs(i - (w - 1) / 2) / (w / 2), h = Math.max(1, Math.round(u * 7 + sin(now / 110 + i * 2 + seed) * 1.6 + sin(now / 70 + i) * 0.8)); b(ctx, S, x + i, y - h, 1, h, "r"); if (h > 2) { b(ctx, S, x + i, y - h + 2, 1, h - 2, "o"); } if (h > 4) { b(ctx, S, x + i, y - h + 4, 1, h - 4, "y"); } } };
    EXTRA.tusach = (ctx, S, X, Y, e, now) => {                 // mèo ngủ: lưng phập phồng, đuôi buông xuống ve vẩy
      const br = fl(now / 900 + e.x) % 2; if (br) { b(ctx, S, X + 8, Y + 3, 6, 1, "t"); b(ctx, S, X + 8, Y + 2, 6, 1, "k"); }
      const t = Math.round(sin(now / 700 + e.x)); b(ctx, S, X + 15, Y + 7, 2, 2, "t"); b(ctx, S, X + 16, Y + 9, 2, 3, "t"); b(ctx, S, X + 16 + t, Y + 12, 2, 2, "O");
    };
    EXTRA.caymeo = (ctx, S, X, Y, e, now) => {                 // mèo thò đầu khỏi hốc rồi thụt vào; quả bóng treo lắc
      const ph = (now / 1000 + e.x * 3) % 9, up = ph < 5 ? Math.min(1, ph * 2) : Math.max(0, 1 - (ph - 5) * 2), y = Y + 23 - Math.round(up * 4);
      if (up > 0.05) { MEOW.forEach((r, j) => { for (let i = 0; i < 7; i++) { if (r[i] !== "." && y + j < Y + 25 && !(fl(ph * 2) === 5 && j === 3 && r[i] === "k" && i > 1 && i < 5)) { b(ctx, S, X + 4 + i, y + j, 1, 1, r[i]); } } }); }
      const s = Math.round(sin(now / 600 + e.x)); b(ctx, S, X + 13 + s, Y + 16, 2, 2, "y");
    };
    EXTRA.maytinh = (ctx, S, X, Y, e, now) => {                // chữ chạy trên màn hình, đèn thùng máy chớp
      const s = fl(now / 450); for (let j = 0; j < 4; j++) { const n = (s + j) * 7 + e.x, w = 3 + (n * 5 % 6); b(ctx, S, X + 11, Y + 4 + j * 2 - (j === 3 ? 0 : 0), w, 1, ["g", "y", "l", "p", "w"][n % 5]); }
      if (s % 2) { b(ctx, S, X + 23, Y + 20, 1, 1, "g"); }
    };
    EXTRA.mayhat = (ctx, S, X, Y, e, now) => { const k = fl(now / 160) % 4; b(ctx, S, X + 3 + k * 2, Y + 13, 2, 1, "S"); notes(ctx, S, X + 13, Y + 2, now, e.x); };
    EXTRA.losuoi = (ctx, S, X, Y, e, now) => { flame(ctx, S, X + 11, Y + 25, now, 10, e.x); const k = fl(now / 1000) % 60; b(ctx, S, X + 16, Y + 4, 1, 1, k % 2 ? "k" : "R"); };
    EXTRA.bando = (ctx, S, X, Y, e, now) => {                  // máy bay giấy: Việt Nam → Nhật, kéo theo vệt chấm
      const u = ((now / 4200 + e.x * 0.2) % 1.35), v = Math.min(1, u); for (let k = 0; k < 5; k++) { const q = k / 5; if (q < v) { b(ctx, S, X + 20 + q * 5, Y + 12 - q * 4 - sin(q * 3.14) * 3, 1, 1, "w"); } }
      if (u < 1) { const x = X + 20 + v * 5, y = Y + 12 - v * 4 - sin(v * 3.14) * 3; b(ctx, S, x - 1, y, 3, 1, "k"); b(ctx, S, x, y - 1, 1, 1, "k"); b(ctx, S, x, y, 2, 1, "w"); }
    };
    EXTRA.lonuong = (ctx, S, X, Y, e, now) => {                // bánh nở dần trong lò, đèn lò ấm lên
      const ph = (now / 1000 + e.x * 2) % 12, h = Math.min(4, 1 + fl(ph / 2)); ctx.globalAlpha = 0.35 + 0.15 * sin(now / 500); b(ctx, S, X + 3, Y + 9, 10, 7, "o"); ctx.globalAlpha = 1;
      b(ctx, S, X + 4, Y + 13 - h, 3, h, ph > 6 ? "t" : "h"); b(ctx, S, X + 9, Y + 13 - h, 3, h, ph > 6 ? "t" : "h"); b(ctx, S, X + 3, Y + 13, 10, 1, "S"); if (ph > 9) { rise(ctx, S, X + 7, Y - 1, now, e.x, 2, 7, 1100); }
    };
    EXTRA.mayphe = (ctx, S, X, Y, e, now) => { const ph = (now / 1000 + e.x) % 6; if (ph < 3.4) { if (fl(now / 120) % 3) { b(ctx, S, X + 9, Y + 8, 1, 3, "B"); } } rise(ctx, S, X + 8, Y + 9, now, e.x, 2, 6, 1400); if (ph < 3.4) { b(ctx, S, X + 12, Y + 3, 1, 1, "y"); } };
    EXTRA.tubanh = (ctx, S, X, Y, e, now) => { const k = (now / 1400 + e.x) % 4; if (k < 1) { ctx.globalAlpha = 0.5; for (let j = 0; j < 12; j++) { b(ctx, S, X + 2 + k * 30 - j * 0.5, Y + 3 + j, 2, 1, "w"); } ctx.globalAlpha = 1; } };
    EXTRA.kinhthien = (ctx, S, X, Y, e, now, tod) => { if (tod === "day") { return; } const k = (now / 900 + e.x) % 3; if (k < 1.4) { const q = k < 0.7 ? 1 : 0; b(ctx, S, X + 20, Y - 2, 1, 1, "y"); if (q) { b(ctx, S, X + 19, Y - 2, 3, 1, "y"); b(ctx, S, X + 20, Y - 3, 1, 3, "y"); } } };
    EXTRA.leutrai = (ctx, S, X, Y, e, now, tod) => { if (tod === "day") { return; } ctx.globalAlpha = 0.55 + 0.12 * sin(now / 300); for (let j = 8; j < 20; j++) { const r = Math.round((j - 6) * 0.42) - 1; if (r > 0) { b(ctx, S, X + 18 - r, Y + 1 + j, r * 2 + 1, 1, "#ffd27a"); } } ctx.globalAlpha = 1; b(ctx, S, X + 16, Y + 16, 4, 4, "n"); b(ctx, S, X + 17, Y + 14, 2, 2, "n"); };
    EXTRA.luatrai = (ctx, S, X, Y, e, now) => { flame(ctx, S, X + 4, Y + 4, now, 10, e.x); for (let k = 0; k < 3; k++) { const ph = (now / 1500 + k / 3 + e.x * 0.3) % 1; if (ph < 0.8) { b(ctx, S, X + 8 + sin(ph * 9 + k * 2) * 4, Y - 3 - ph * 14, 1, 1, k % 2 ? "y" : "o"); } } };
    EXTRA.nhacay = (ctx, S, X, Y, e, now, tod) => { if (tod !== "day") { b(ctx, S, X + 10, Y + 18, 3, 3, fl(now / 700 + e.x) % 6 ? "y" : "h"); } const ph = (now / 1000 + e.x * 2) % 8; if (ph < 3) { const s = Math.round(sin(now / 200)); b(ctx, S, X + 23 + s, Y + 6, 3, 2, "d"); b(ctx, S, X + 22 + s, Y + 5, 2, 2, "d"); b(ctx, S, X + 21 + s, Y + 6, 1, 1, "o"); } };
    EXTRA.chuongtho = (ctx, S, X, Y, e, now) => {              // thỏ nhảy từ chuồng ra sân rồi vào lại
      const ph = (now / 1000 + e.x * 2.3) % 14, u = ph < 5 ? ph / 5 : ph < 8 ? 1 : ph < 13 ? 1 - (ph - 8) / 5 : 0, mv = (ph < 5 || (ph > 8 && ph < 13)), hop = mv ? Math.round(Math.abs(sin(ph * 6)) * 3) : 0, x = X + 5 + u * 17, y = Y + 15 - hop, L = ph > 8;
      if (u < 0.05) { b(ctx, S, X + 6, Y + 16, 1, 1, "w"); b(ctx, S, X + 9, Y + 16, 1, 1, "w"); return; }
      b(ctx, S, x - 1, y + 1, 8, 5, "k"); b(ctx, S, x, y + 2, 6, 3, "w"); const hx = L ? x - 1 : x + 3; b(ctx, S, hx - 1, y - 1, 5, 5, "k"); b(ctx, S, hx, y, 3, 3, "w"); b(ctx, S, hx - 1, y - 4, 2, 4, "k"); b(ctx, S, hx + 2, y - 4, 2, 4, "k"); b(ctx, S, hx, y - 3, 1, 4, "w"); b(ctx, S, hx + 2, y - 3, 1, 4, "w"); b(ctx, S, L ? hx : hx + 2, y + 1, 1, 1, "k"); b(ctx, S, L ? x + 6 : x - 1, y + 2, 1, 2, "w");
    };
    EXTRA.coixay = (ctx, S, X, Y, e, now) => {                 // bốn cánh vải quay
      const cx = X + 9, cy = Y + 8, a0 = now / 1500 + e.x; for (let k = 0; k < 4; k++) { const a = a0 + k * Math.PI / 2, dx = Math.cos(a), dy = sin(a); for (let i = 2; i < 13; i++) { const x = cx + dx * i, y = cy + dy * i; if (i > 3) { for (let j = 1; j < 4; j++) { b(ctx, S, x - dy * j, y + dx * j, 1, 1, j === 3 || i === 12 || i === 4 ? "k" : i % 3 === 0 ? "s" : "c"); } } b(ctx, S, x, y, 1, 1, "B"); } } b(ctx, S, cx - 1, cy - 1, 3, 3, "k"); b(ctx, S, cx, cy, 1, 1, "y");
    };
    EXTRA.hocat = (ctx, S, X, Y, e, now) => { const k = fl(now / 350) % 2; b(ctx, S, X + 10, Y - 4, 1, 6, "B"); b(ctx, S, X + 11, Y - 4, 3, 2, "r"); b(ctx, S, X + 14, Y - 4 + k, 1, 2, "r"); };
    EXTRA.xekem = (ctx, S, X, Y, e, now) => { const k = (now / 600 + e.x) % 5; if (k < 1) { b(ctx, S, X + 8, Y + 19, 1, 1, "w"); } else if (k > 2 && k < 3) { b(ctx, S, X + 16, Y + 19, 1, 1, "w"); } };
    return api(ALT);
  }
  function api(ALT) {
    return { ids: IDS, pal: () => null,
      frameOf: (e, now) => {
        if (e.id === "remvai") { return Math.floor(now / 900 + e.x) % 3 === 0 ? ALT.remvai.gio : null; }
        if (e.id === "vong") { return Math.floor(now / 1100 + e.x) % 2 ? ALT.vong.du : null; }
        if (e.id === "chuongsao") { const k = Math.floor(now / 800 + e.x) % 4; return k === 1 ? ALT.chuongsao.trai : k === 3 ? ALT.chuongsao.phai : null; }
        return null;
      } };
  }
  return { install: install, ids: IDS, pal: PAL, _items: ITEMS };
})();
