/* ことば畑 1.39 — hình 12 công trình của làng (vẽ bằng mã, không dùng file ảnh).
   Mỗi công trình: một hình tĩnh (canvas nhỏ 1 điểm = 1 điểm ảnh nghệ thuật, tự viền mực, giữ sẵn theo ngày / đêm, tuyết, mùa,
   trang hoàng) + phần động vẽ đè mỗi khung hình (kim đồng hồ, cánh quạt, nước, khói…). Vị trí: x = mép trái, b = chân (y). */
"use strict";
var GardenVilArt = (function () {
  const K = "#1b1b2f";
  const C = {
    wood: "#a0603a", wood2: "#6b3b1f", wood3: "#c98a52", plank: "#e2a46a", stone: "#b9b4a8", stone2: "#8f897d", stone3: "#d8d3c6",
    wall: "#f6ead0", wall2: "#dfcda6", red: "#e0563f", red2: "#b23a26", red3: "#f28a70", blue: "#4f6fae", blue2: "#35508a", blue3: "#7f9bd0",
    brick: "#c4694a", brick2: "#9c4a31", glass: "#bfe6ff", glass2: "#8fc4ea", lit: "#ffd97a", lit2: "#ffb347", leaf: "#3ccb5e", leaf2: "#2e8b3a",
    leaf3: "#8be07a", gold: "#ffd23f", gold2: "#d99a1f", water: "#5cb8f0", water2: "#a9dcff", white: "#ffffff", ink: K, pink: "#ff7fa0", violet: "#c77dff"
  };
  const SCENE = { village: ["tokei", "panya", "tosho", "hashi", "fune", "funsui"], hill: ["fusha", "ki", "tenmon", "onshitsu", "buranko", "ido"] };
  // chỗ đứng trong cảnh 256 × 76 (đất từ y = 28)
  const POS = {
    hashi: { x: 70, b: 53, w: 38, h: 17 }, fune: { x: 8, b: 66, w: 58, h: 32 }, tokei: { x: 114, b: 48, w: 26, h: 47 },
    panya: { x: 146, b: 48, w: 44, h: 36 }, tosho: { x: 196, b: 50, w: 56, h: 41 }, funsui: { x: 132, b: 71, w: 36, h: 21 },
    fusha: { x: 6, b: 51, w: 38, h: 46 }, ki: { x: 104, b: 51, w: 46, h: 49 }, tenmon: { x: 206, b: 50, w: 44, h: 41 },
    onshitsu: { x: 156, b: 54, w: 46, h: 28 }, buranko: { x: 50, b: 68, w: 36, h: 27 }, ido: { x: 92, b: 71, w: 24, h: 25 }
  };

  // ---------------------------------------------------------------- lưới điểm ảnh
  function grid(w, h) {
    const a = new Array(w * h).fill(null);
    const g = {
      w: w, h: h, a: a,
      D: (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) { a[y * w + x] = c; } },
      at: (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? a[y * w + x] : null),
      R: (x, y, ww, hh, c) => { for (let j = y; j < y + hh; j++) { for (let i = x; i < x + ww; i++) { g.D(i, j, c); } } },
      E: (cx, cy, rx, ry, c) => { for (let j = Math.floor(cy - ry); j <= cy + ry; j++) { for (let i = Math.floor(cx - rx); i <= cx + rx; i++) { const u = (i - cx) / (rx + 0.25), v = (j - cy) / (ry + 0.25); if (u * u + v * v <= 1) { g.D(i, j, c); } } } },
      L: (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) { g.D(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, c); } },
      // mái: hình thang từ hàng y0 (rộng w0) tới y1 (rộng w1), vân ngói
      roof: (cx, y0, y1, w0, w1, c1, c2) => {
        for (let y = y0; y <= y1; y++) {
          const t = (y - y0) / Math.max(1, y1 - y0), ww = Math.round(w0 + (w1 - w0) * t), x = Math.round(cx - ww / 2);
          for (let i = 0; i < ww; i++) { g.D(x + i, y, (y - y0) % 3 === 2 || ((i + ((y - y0) % 6 < 3 ? 0 : 2)) % 4 === 0 && (y - y0) % 3 === 1) ? c2 : c1); }
        }
      }
    };
    return g;
  }
  function edge(g) {                   // viền mực quanh mọi mảng màu
    const out = g.a.slice();
    for (let y = 0; y < g.h; y++) {
      for (let x = 0; x < g.w; x++) {
        if (g.a[y * g.w + x]) { continue; }
        if (g.at(x - 1, y) || g.at(x + 1, y) || g.at(x, y - 1) || g.at(x, y + 1)) { out[y * g.w + x] = K; }
      }
    }
    g.a = out;
    return g;
  }
  function snow(g, skip) {             // tuyết đọng: 1–2 điểm trên cùng của mỗi cột
    for (let x = 0; x < g.w; x++) {
      for (let y = 0; y < g.h; y++) {
        const c = g.a[y * g.w + x];
        if (!c) { continue; }
        if (!(skip && skip(x, y))) {
          const d = 2 + ((x * 7) % 3 === 0 ? 1 : 0);
          for (let j = 0; j < d; j++) { if (g.at(x, y + j) && g.at(x, y + j + 1)) { g.a[(y + j) * g.w + x] = j ? "#dfeaf5" : "#ffffff"; } }
        }
        break;
      }
    }
  }
  const win = (g, x, y, w, h, e) => {  // cửa sổ: sáng đèn ban đêm
    g.R(x - 1, y - 1, w + 2, h + 2, e.frame || C.wood2);
    g.R(x, y, w, h, e.night ? C.lit : C.glass);
    if (e.night) { g.R(x, y + h - 1, w, 1, C.lit2); } else { g.D(x, y, C.white); g.R(x, y + h - 1, w, 1, C.glass2); }
    if (w >= 4) { g.R(x + Math.floor(w / 2), y, 1, h, e.frame || C.wood2); }
  };
  const door = (g, x, y, w, h, c) => { g.R(x - 1, y - 1, w + 2, h + 1, C.wood2); g.R(x, y, w, h, c || C.wood); g.R(x, y, 1, h, C.wood3); g.D(x + w - 2, y + Math.floor(h / 2), C.gold); };
  const pot = (g, x, y, c) => { g.R(x, y, 3, 2, "#d9704a"); g.D(x, y - 1, C.leaf2); g.D(x + 2, y - 1, C.leaf2); g.D(x + 1, y - 1, C.leaf); g.D(x, y - 2, c); g.D(x + 2, y - 2, c); g.D(x + 1, y - 3, c); };
  const bushes = (g, x0, x1, y, cols) => { for (let x = x0, i = 0; x <= x1 - 2; x += 4, i++) { g.R(x, y - 1, 4, 2, i % 2 ? C.leaf : C.leaf2); g.D(x + 1, y - 2, cols[i % cols.length]); g.D(x + 3, y - 1, cols[(i + 1) % cols.length]); } };
  const SEASON_LEAF = {              // tán nhà trên cây theo mùa
    spring: ["#ffb3cc", "#ff8fb3", "#ffe0ea"], summer: ["#3ccb5e", "#2e8b3a", "#8be07a"], autumn: ["#f0893a", "#c8501f", "#ffc24d"], winter: ["#57a866", "#3a7f4c", "#86c98f"]
  };

  // ---------------------------------------------------------------- hình tĩnh: f(g, e) — e: {night, deco, season, snow}
  const DRAW = {
    hashi: (g, e) => {
      const W = 38, top = (x) => 12 - Math.round(7 * Math.sin(Math.PI * (x + 0.5) / W));
      for (let x = 1; x < W - 1; x++) {
        const t = top(x);
        for (let y = t; y < 16; y++) {
          const dx = (x - 18.5) / 9.5, dy = (16 - y) / 8.2;
          if (dx * dx + dy * dy < 1 && y > t + 2) { continue; }
          g.D(x, y, y === t ? C.stone3 : ((x + (y % 4 < 2 ? 0 : 3)) % 6 === 0 || y % 4 === 1) && y > t + 1 ? C.stone2 : C.stone);
        }
        if (x % 7 === 2 || x === W - 3) { g.R(x, t - 3, 2, 3, C.stone3); } else { g.D(x, t - 3, C.stone); }
      }
      if (e.deco) {
        [[1, 0], [33, 0]].forEach(([x]) => { g.R(x + 1, 6, 2, 6, C.stone); g.R(x, 2, 4, 1, C.stone2); g.R(x, 3, 4, 3, C.stone3); g.R(x + 1, 3, 2, 3, e.night ? C.lit : "#fff2b3"); g.R(x - 0, 6, 4, 1, C.stone2); });
      }
    },
    tokei: (g, e) => {
      g.roof(13, 1, 9, 2, 19, C.red, C.red2);
      g.R(5, 10, 16, 2, C.wood2);
      g.R(6, 12, 14, 7, C.wall2); g.R(8, 13, 10, 6, e.night ? "#6b4a2a" : "#5a4a66");            // gác chuông
      g.R(12, 13, 2, 1, C.wood2); g.R(11, 14, 4, 3, C.gold); g.R(10, 17, 6, 1, C.gold2); g.D(12, 18, C.gold2);
      g.R(5, 19, 16, 1, C.wood2);
      g.R(5, 20, 16, 23, C.wall); for (let y = 22; y < 43; y += 5) { g.R(5, y, 3, 2, C.stone3); g.R(18, y + 2, 3, 2, C.stone3); }
      g.R(5, 20, 1, 23, C.wall2); g.R(20, 20, 1, 23, C.wall2);
      g.E(12.5, 26, 6, 6, C.wood2); g.E(12.5, 26, 5, 5, e.night ? "#fff3c4" : C.white);
      [[12, 22], [13, 22], [12, 30], [13, 30], [8, 26], [17, 26]].forEach(([x, y]) => g.D(x, y, C.stone2));
      g.R(3, 43, 20, 3, C.stone); for (let x = 5; x < 22; x += 5) { g.D(x, 44, C.stone2); } g.R(3, 43, 20, 1, C.stone3);
      door(g, 10, 36, 6, 7);
      if (e.deco) {
        [5, 18].forEach((x, i) => { g.R(x, 33, 3, 6, i ? C.blue : C.red); g.R(x, 33, 3, 1, C.gold); g.D(x + 1, 36, C.white); g.D(x + 1, 39, i ? C.blue : C.red); });
        pot(g, 1, 43, C.pink); pot(g, 22, 43, C.gold); g.R(12, 0, 1, 2, C.gold);
      }
    },
    panya: (g, e) => {
      g.R(33, 1, 5, 9, C.brick2); g.R(32, 1, 7, 2, C.stone2);
      g.roof(22, 4, 13, 26, 43, C.wood, C.wood2);
      g.R(3, 14, 38, 21, C.wall); for (let y = 29; y < 35; y++) { for (let x = 3; x < 41; x++) { g.D(x, y, (y % 2 && (x + (y % 4 < 2 ? 0 : 2)) % 4 === 0) || y % 2 === 0 && y % 4 === 2 && x % 9 === 0 ? C.brick2 : C.brick); } }
      g.R(3, 14, 38, 1, C.wall2);
      for (let x = 5, i = 0; x < 27; x += 3, i++) { g.R(x, 16, 3, 4, i % 2 ? C.white : C.red); g.D(x + 1, 20, i % 2 ? C.white : C.red); }
      g.R(5, 15, 24, 1, C.red2); g.R(26, 16, 3, 4, C.white);
      g.R(6, 21, 22, 8, C.wood2); g.R(7, 21, 20, 7, e.night ? C.lit : "#fff6dc");           // tủ kính bánh
      g.R(7, 25, 20, 1, C.wood);
      [[8, 23], [13, 23], [18, 23], [23, 23]].forEach(([x, y], i) => { g.R(x, y, 3, 2, i % 2 ? "#e0a050" : "#c97a35"); g.D(x + 1, y - 1, "#f0c070"); });
      [[9, 27], [15, 27], [21, 27]].forEach(([x, y]) => { g.R(x, y - 1, 4, 2, "#d98f45"); g.D(x + 1, y - 1, "#f6d28a"); });
      door(g, 32, 22, 6, 13, "#b5713f"); g.R(33, 23, 4, 4, e.night ? C.lit : C.glass);
      g.R(31, 15, 8, 5, C.wood3); g.R(32, 16, 6, 3, "#c97a35"); g.D(33, 16, "#f6d28a"); g.D(35, 16, "#f6d28a"); g.D(37, 17, "#f6d28a");      // biển hiệu ổ bánh
      if (e.deco) {
        pot(g, 4, 33, C.pink); pot(g, 28, 33, C.violet);
        for (let x = 1; x < 43; x += 1) { const y = 13 + Math.round(1.4 * Math.sin(Math.PI * ((x - 1) % 14) / 14)); g.D(x, y, K); if (x % 7 === 4) { g.R(x, y + 1, 2, 2, e.night ? C.lit : [C.gold, C.pink, C.water][x % 3]); } }
      }
    },
    tosho: (g, e) => {
      g.roof(28, 1, 9, 6, 52, C.blue, C.blue2);                                              // mái tam giác
      for (let y = 4; y <= 8; y++) { const hw = (y - 2) * 2.6; g.R(Math.round(28 - hw), y, Math.round(hw * 2), 1, C.wall); }
      g.E(27.5, 6.4, 2, 2, C.blue2); g.E(27.5, 6.4, 1, 1, e.night ? C.lit : C.glass);
      g.R(2, 10, 52, 3, C.wall); g.R(2, 12, 52, 1, C.wall2);
      for (let y = 13; y < 37; y++) { for (let x = 4; x < 52; x++) { g.D(x, y, y % 3 === 0 ? C.brick2 : (x + (y % 6 < 3 ? 0 : 3)) % 6 === 0 ? C.brick2 : C.brick); } }
      [7, 15, 37, 45].forEach((x) => {                                                          // cửa sổ cao có kệ sách bên trong
        g.R(x - 1, 16, 6, 17, C.wall); g.R(x, 17, 4, 15, e.night ? C.lit : C.glass); g.D(x, 17, C.brick); g.D(x + 3, 17, C.brick);
        for (let k = 0; k < 3; k++) { const y = 20 + k * 4; [C.red, C.blue, C.leaf2, C.gold2].forEach((c, i) => { g.R(x + i, y, 1, 3, [C.red, C.blue, C.leaf2, C.gold2, C.violet][(i + k * 2 + x) % 5]); }); g.R(x, y + 3, 4, 1, C.wood2); }
        g.R(x - 1, 33, 6, 1, C.stone3);
      });
      g.R(22, 13, 12, 24, C.wall); [22, 32].forEach((x) => { g.R(x, 14, 2, 23, C.white); g.R(x + 1, 14, 1, 23, C.stone3); });
      g.E(27.5, 21, 3, 3, C.wood2); g.R(24, 21, 8, 16, C.wood2); g.E(27.5, 21, 2, 2, e.night ? C.lit : C.glass); g.R(25, 23, 6, 14, C.wood); g.R(28, 23, 1, 14, C.wood2); g.D(27, 30, C.gold); g.D(29, 30, C.gold);
      g.R(0 + 3, 37, 50, 1, C.stone3); g.R(19, 38, 18, 1, C.stone3); g.R(17, 39, 22, 1, C.stone);
      if (e.deco) {
        [[20, 0], [35, 0]].forEach(([x]) => { g.R(x, 29, 1, 9, C.ink); g.R(x - 1, 26, 3, 3, e.night ? C.lit : "#fff2b3"); g.R(x - 1, 25, 3, 1, C.ink); });
        bushes(g, 4, 17, 37, [C.pink, C.white, C.gold]); bushes(g, 38, 52, 37, [C.violet, C.pink, C.white]);
        [[4, 14], [4, 17], [5, 15], [50, 14], [51, 16], [51, 19], [4, 20]].forEach(([x, y]) => g.R(x, y, 1, 3, C.leaf2));
      }
    },
    funsui: (g, e) => {
      g.E(17.5, 16, 16, 4, C.stone); g.E(17.5, 15, 16, 3.4, C.stone3); g.E(17.5, 15, 13.5, 2.4, e.ice ? "#dff1ff" : C.water);
      g.R(16, 7, 4, 8, C.stone); g.R(16, 7, 1, 8, C.stone3);
      g.E(17.5, 8, 7, 1.6, C.stone); g.E(17.5, 7, 7, 1.2, C.stone3); g.E(17.5, 7, 5, 0.7, e.ice ? "#dff1ff" : C.water);
      g.R(17, 3, 2, 4, C.stone2); g.R(16, 3, 4, 1, C.stone3);
      if (e.deco) { [3, 8, 13, 19, 24, 29].forEach((x, i) => { g.R(x, 18 + (i === 0 || i === 5 ? -1 : 0), 4, 2, i % 2 ? C.leaf : C.leaf2); g.D(x + 1, 17 + (i === 0 || i === 5 ? -1 : 0), [C.pink, C.gold, C.white][i % 3]); g.D(x + 3, 18, [C.violet, C.red, C.gold][i % 3]); }); }
    },
    fune: (g, e) => {
      g.R(1, 24, 34, 3, C.plank); for (let x = 3; x < 34; x += 5) { g.R(x, 24, 1, 3, C.wood); } g.R(1, 26, 34, 1, C.wood);      // cầu gỗ
      [2, 12, 22].forEach((x) => g.R(x, 21, 2, 10, C.wood2));
      g.R(34, 26, 22, 4, C.stone); g.R(34, 26, 22, 1, C.stone3); for (let x = 37; x < 56; x += 6) { g.D(x, 28, C.stone2); }
      g.roof(45, 3, 11, 12, 24, C.blue, C.blue2);                                                  // nhà thuyền
      g.R(35, 12, 20, 14, C.wood3); for (let y = 14; y < 26; y += 3) { g.R(35, y, 20, 1, C.wood); }
      door(g, 38, 17, 5, 9, C.wood); win(g, 47, 16, 5, 4, e);
      g.R(33, 17, 1, 9, C.wood2); g.R(31, 15, 3, 1, C.wood2); g.R(30, 16, 3, 4, e.night ? C.lit : C.red); g.D(31, 20, C.gold);
      if (e.deco) {
        [2, 12, 22].forEach((x) => g.R(x, 13, 2, 9, C.wood2));
        for (let x = 2; x < 33; x++) { const y = 14 + Math.round(1.5 * Math.sin(Math.PI * ((x - 2) % 10) / 10)); g.D(x, y, "#d9c9a0"); if (x % 5 === 4) { g.R(x, y + 1, 2, 2, [C.red, C.gold, C.water, C.leaf][Math.floor(x / 5) % 4]); } }
        pot(g, 44, 24, C.pink); pot(g, 51, 24, C.gold); g.R(44, 1, 1, 3, C.wood2); g.R(45, 0, 4, 3, C.white); g.D(46, 1, C.red);
      }
    },
    buranko: (g, e) => {
      g.R(4, 2, 28, 2, C.wood);  g.R(4, 2, 28, 1, C.wood3);
      [[4, 1], [30, 34]].forEach(([a, b]) => { g.L(a + 1, 3, b, 25, C.wood2); g.L(a + 2, 3, b + 1, 25, C.wood); });
      g.L(5, 3, 9, 25, C.wood2); g.L(6, 3, 10, 25, C.wood); g.L(30, 3, 26, 25, C.wood2); g.L(31, 3, 27, 25, C.wood);
      if (e.deco) {
        for (let x = 4, i = 0; x < 32; x += 4, i++) { g.R(x, 4, 3, 1, [C.red, C.gold, C.water, C.pink][i % 4]); g.D(x + 1, 5, [C.red, C.gold, C.water, C.pink][i % 4]); }
        bushes(g, 0, 7, 26, [C.pink, C.white]); bushes(g, 28, 36, 26, [C.gold, C.violet]);
      }
    },
    ido: (g, e) => {
      g.roof(12, 1, 7, 8, 23, C.red, C.red2);
      g.R(4, 8, 2, 10, C.wood2); g.R(18, 8, 2, 10, C.wood2); g.R(4, 10, 16, 1, C.wood); g.R(10, 9, 4, 3, C.wood3);
      g.E(11.5, 17, 8.5, 2.2, C.stone3); g.E(11.5, 17, 6, 1.2, "#2b3550"); g.R(3, 18, 18, 5, C.stone);
      for (let x = 3; x < 21; x++) { for (let y = 18; y < 23; y++) { if (y === 20 || (x + (y > 20 ? 2 : 0)) % 5 === 0) { g.D(x, y, C.stone2); } } } g.R(3, 18, 18, 1, C.stone3);
      if (e.deco) { bushes(g, 0, 7, 23, ["#8fa8ff", C.violet]); bushes(g, 17, 24, 23, [C.pink, "#8fa8ff"]); g.R(20, 9, 2, 1, C.ink); g.R(20, 10, 3, 3, e.night ? C.lit : "#fff2b3"); }
    },
    ki: (g, e) => {
      const L = SEASON_LEAF[e.season] || SEASON_LEAF.summer;
      g.R(19, 28, 9, 20, C.wood); g.R(19, 28, 2, 20, C.wood3); g.R(26, 28, 2, 20, C.wood2); g.R(16, 46, 15, 2, C.wood); g.D(23, 36, C.wood2); g.D(22, 41, C.wood2);
      g.L(20, 30, 10, 20, C.wood2); g.L(27, 30, 37, 18, C.wood2);
      [[12, 14, 10, 8], [33, 13, 11, 8], [23, 8, 13, 7], [7, 20, 6, 5], [39, 20, 6, 5]].forEach(([x, y, rx, ry]) => g.E(x, y, rx, ry, L[1]));
      [[11, 12, 8, 6], [33, 11, 9, 6], [23, 6, 11, 5], [7, 19, 4, 3], [39, 18, 4, 4]].forEach(([x, y, rx, ry]) => g.E(x, y, rx, ry, L[0]));
      for (let i = 0; i < 34; i++) { const x = 3 + (i * 17) % 40, y = 3 + (i * 11) % 20; if (g.at(x, y) === L[0]) { g.D(x, y, L[2]); g.D(x + 1, y, L[2]); } }
      g.R(9, 30, 28, 2, C.plank); g.R(9, 31, 28, 1, C.wood);                                          // sàn + nhà
      g.R(13, 19, 20, 11, C.wood3); for (let y = 21; y < 30; y += 3) { g.R(13, y, 20, 1, C.wood); }
      g.roof(23, 12, 18, 10, 26, C.red, C.red2); win(g, 16, 22, 4, 4, e); door(g, 25, 21, 5, 9);
      [12, 15].forEach((x) => g.R(x, 32, 1, 16, C.wood2)); for (let y = 34; y < 47; y += 3) { g.R(12, y, 4, 1, C.plank); }      // thang
      if (e.deco) {
        for (let x = 9; x < 37; x++) { const y = 32 + Math.round(2 * Math.sin(Math.PI * ((x - 9) % 14) / 14)); g.D(x, y + 1, K); if (x % 4 === 1) { g.R(x, y + 2, 2, 2, e.night ? C.lit : [C.gold, C.pink, C.water][x % 3]); } }
        g.R(33, 20, 1, 10, C.wood2); g.R(34, 20, 5, 3, C.red); g.D(36, 21, C.gold); bushes(g, 28, 40, 47, [C.pink, C.gold, C.white]);
      }
    },
    fusha: (g, e) => {
      for (let y = 14; y < 43; y++) { const hw = 7 + (y - 14) * 0.2; for (let x = Math.round(19 - hw); x < Math.round(19 + hw); x++) { g.D(x, y, x < 19 - hw + 2 ? C.white : x > 19 + hw - 4 ? C.wall2 : C.wall); } }
      [18, 25, 32].forEach((y) => { g.R(13 + (y % 2), y, 3, 1, C.stone3); g.R(21, y + 3, 3, 1, C.stone3); });
      g.roof(19, 6, 13, 5, 18, C.red, C.red2);
      win(g, 17, 24, 4, 4, e); door(g, 16, 34, 6, 9);
      g.R(4, 42, 30, 3, C.stone); g.R(4, 42, 30, 1, C.stone3); for (let x = 7; x < 33; x += 6) { g.D(x, 43, C.stone2); }
      if (e.deco) { for (let x = 0, i = 0; x < 37; x += 3, i++) { if (x > 13 && x < 23) { continue; } g.R(x + 1, 42, 1, 3, C.leaf2); g.R(x, 40, 3, 2, [C.red, C.gold, C.pink, C.white][i % 4]); g.D(x + 1, 39, [C.red, C.gold, C.pink, C.white][i % 4]); } }
    },
    onshitsu: (g, e) => {
      const gl = e.night ? "#ffe9a8" : "#d3f0ff", gl2 = e.night ? "#ffd37a" : "#a9dcf5";
      for (let x = 1; x < 45; x++) { const t = (x - 22.5) / 22.5, y0 = Math.round(14 - 12 * Math.sqrt(Math.max(0, 1 - t * t))); g.R(x, y0, 1, 26 - y0, (x + 2) % 9 < 2 ? gl2 : gl); g.D(x, y0, C.white); g.D(x, y0 + 1, C.white); }
      [[4, 18, C.pink], [9, 15, C.leaf3], [14, 19, C.gold], [29, 17, C.violet], [34, 15, C.red], [39, 19, C.white]].forEach(([x, y, c], i) => {      // cây bên trong
        g.R(x + 1, y + 2, 1, 23 - y, C.leaf2); g.R(x - 1, y + 2, 5, 2, C.leaf); g.R(x - 1, y + 5, 2, 1, C.leaf2); g.R(x + 2, y + 6, 2, 1, C.leaf);
        g.R(x, y - 1, 3, 3, c); g.D(x + 1, y, i % 2 ? C.gold2 : C.white);
      });
      [9, 18, 27, 36].forEach((x) => { const t = (x - 22.5) / 22.5, y0 = Math.round(14 - 12 * Math.sqrt(1 - t * t)); g.R(x, y0, 1, 26 - y0, C.white); });
      g.R(1, 14, 44, 1, C.white); g.R(1, 24, 44, 2, C.brick); g.R(1, 24, 44, 1, C.brick2);
      g.R(18, 12, 10, 14, C.white); g.R(19, 13, 8, 13, gl2); g.R(22, 13, 1, 13, C.white); g.R(19, 18, 8, 1, C.white); g.D(21, 20, C.gold2); g.D(24, 20, C.gold2);
      if (e.deco) { pot(g, 13, 24, C.red); pot(g, 30, 24, C.violet); pot(g, 2, 24, C.gold); pot(g, 41, 24, C.pink); g.R(22, 0, 1, 2, C.gold2); g.R(20, 0, 5, 1, C.gold); }
    },
    tenmon: (g, e) => {
      g.E(21.5, 17, 16, 15, C.blue3); g.E(19.5, 15, 13, 12, "#a8bce6"); g.R(4, 18, 36, 14, null);
      for (let y = 18; y < 33; y++) { for (let x = 4; x < 40; x++) { g.a[y * g.w + x] = null; } }
      if (e.open) { g.R(19, 1, 7, 17, "#141b3a"); g.L(21, 14, 27, 3, C.stone3); g.L(22, 14, 28, 3, C.white); g.L(23, 14, 29, 3, C.stone2); }
      else { g.R(21, 2, 1, 16, C.blue); g.R(24, 2, 1, 16, C.blue); }
      g.R(4, 18, 36, 3, C.gold2); g.R(4, 18, 36, 1, C.gold);
      g.R(6, 21, 32, 17, C.white); g.R(33, 21, 5, 17, C.stone3); g.R(6, 21, 2, 17, "#e9eef8");
      [10, 29].forEach((x) => win(g, x, 25, 4, 6, Object.assign({}, e, { frame: C.blue2 })));
      g.R(18, 26, 8, 12, C.blue2); g.R(19, 27, 6, 11, C.blue); g.D(23, 33, C.gold); g.R(21, 23, 2, 2, C.gold);
      g.R(3, 38, 38, 2, C.stone); g.R(3, 38, 38, 1, C.stone3);
      if (e.deco) {
        [[8, 23], [14, 34], [28, 22], [35, 33], [15, 23]].forEach(([x, y]) => { g.D(x, y, C.gold); });
        [1, 41].forEach((x) => { g.R(x, 31, 1, 8, C.ink); g.R(x - 1, 28, 3, 3, e.night ? C.lit : "#fff2b3"); }); bushes(g, 4, 16, 38, [C.water2, C.violet]); bushes(g, 28, 40, 38, [C.gold, C.water2]);
      }
    }
  };

  // ---------------------------------------------------------------- giữ sẵn
  const cache = {}; let cacheN = 0;
  function sprite(id, e) {
    const key = id + "|" + (e.night ? 1 : 0) + (e.deco ? 1 : 0) + (e.snow ? 1 : 0) + (e.ice ? 1 : 0) + (e.open ? 1 : 0) + "|" + (id === "ki" ? e.season : "");
    if (cache[key]) { return cache[key]; }
    if (cacheN > 120) { Object.keys(cache).forEach((k) => delete cache[k]); cacheN = 0; }
    const p = POS[id], g = grid(p.w + 2, p.h + 2), inner = grid(p.w, p.h);
    DRAW[id](inner, e);
    for (let y = 0; y < p.h; y++) { for (let x = 0; x < p.w; x++) { g.a[(y + 1) * g.w + x + 1] = inner.a[y * p.w + x]; } }
    if (e.snow) { snow(g, id === "onshitsu" ? (x) => x > 18 && x < 28 : id === "fune" ? (x, y) => y > 20 : id === "funsui" ? (x, y) => y > 12 : null); }
    edge(g);
    const cv = document.createElement("canvas"); cv.width = g.w; cv.height = g.h;
    const c = cv.getContext("2d");
    for (let y = 0; y < g.h; y++) { for (let x = 0; x < g.w; x++) { const q = g.a[y * g.w + x]; if (q) { c.fillStyle = q; c.fillRect(x, y, 1, 1); } } }
    cacheN++;
    return (cache[key] = cv);
  }
  function put(ctx, cv, x, y, S, sy, sh) {          // sy, sh: chỉ vẽ một dải ngang của hình
    const s0 = sy || 0, h = sh === undefined ? cv.height : sh;
    if (h <= 0) { return; }
    const was = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cv, 0, s0, cv.width, h, Math.round(x * S), Math.round((y + s0) * S), Math.round(cv.width * S), Math.round(h * S));
    ctx.imageSmoothingEnabled = was;
  }
  const bx = (ctx, x, y, w, h, c, S) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x * S), Math.round(y * S), Math.max(1, Math.round(w * S)), Math.max(1, Math.round(h * S))); };
  const line = (ctx, x0, y0, x1, y1, c, S, w) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) { bx(ctx, Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), w || 1, w || 1, c, S); } };

  // ---------------------------------------------------------------- phần động: (x, y) = góc trên trái của hình
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const ANIM = {
    tokei: (ctx, S, x, y, now, e) => {
      const cx = x + 13, cy = y + 26, hr = e.hour, m = (hr - Math.floor(hr)) * 60;
      const hand = (a, len, c) => { for (let k = 1; k <= len; k++) { bx(ctx, Math.round(cx - 0.5 + Math.sin(a) * k), Math.round(cy - Math.cos(a) * k), 1, 1, c, S); } };
      hand(((hr % 12) / 12) * Math.PI * 2, 2, K); hand(m / 60 * Math.PI * 2, 4, C.red2); bx(ctx, cx - 1, cy, 1, 1, K, S);
      const r = e.ring ? (now - e.ring) / 1000 : 9;             // vừa gõ chuông: sóng âm toả ra
      if (r < 2.4) { for (let k = 0; k < 3; k++) { const q = r - k * 0.45; if (q > 0 && q < 1) { ctx.globalAlpha = 1 - q; [-1, 1].forEach((d) => { bx(ctx, cx + d * (8 + q * 10), y + 14 - q * 2, 1, 4 + q * 3, C.gold, S); }); ctx.globalAlpha = 1; } } }
    },
    panya: (ctx, S, x, y, now, e) => {
      if (!(e.hour >= 5 && e.hour < 21)) { return; }
      for (let k = 0; k < 4; k++) { const q = ((now / 3600) + k / 4) % 1, sz = 2 + Math.round(q * 3); ctx.globalAlpha = 0.5 * (1 - q); bx(ctx, x + 35 + Math.sin(q * 6 + k) * 2 + (e.windy ? q * 8 : q * 2), y - q * 13, sz, sz, "#f4f4f8", S); }
      ctx.globalAlpha = 1;
    },
    tosho: (ctx, S, x, y, now, e) => {
      const q = (now / 9000) % 1;                                // thỉnh thoảng một trang giấy bay ra từ cửa
      if (e.still || q > 0.35) { return; }
      const t = q / 0.35; bx(ctx, x + 29 + t * 16, y + 24 - Math.sin(t * Math.PI) * 9, 2, 2, C.white, S); bx(ctx, x + 29 + t * 16, y + 25 - Math.sin(t * Math.PI) * 9, 2, 1, C.stone3, S);
    },
    funsui: (ctx, S, x, y, now, e) => {
      const cx = x + 18.5;
      if (e.ice) { [[cx - 5, 9], [cx + 4, 9], [cx, 4], [cx - 8, 9], [cx + 7, 9]].forEach(([a, b], i) => bx(ctx, a, y + b, 1, 2 + (i % 2) * 2, "#dff1ff", S)); return; }
      const up = e.ring && now - e.ring < 4000 ? 9 : 3, t = now / 160;
      for (let k = 0; k < 16; k++) {
        const q = (t / 9 + k / 16) % 1, d = k % 2 ? 1 : -1, far = k % 4 < 2 ? 5 : 10;
        const px = cx - 0.5 + d * q * far, h0 = far === 5 ? 3 : 7;
        const py = y + h0 + 1 - Math.sin(q * Math.PI * 0.8) * up + q * q * (far === 5 ? 5 : 8);
        bx(ctx, px, py, 1, 1, k % 3 ? C.water2 : C.white, S);
      }
      for (let k = 0; k < 4; k++) { const q = (t / 20 + k / 4) % 1; bx(ctx, cx - 12 + ((k * 7 + Math.floor(t / 6)) % 24), y + 15 + (k % 2), 2, 1, q > 0.5 ? C.water2 : C.white, S); }
      if (e.deco && e.night) { [6, 13, 23, 30].forEach((q, i) => bx(ctx, x + q, y + 15, 2, 1, [C.pink, C.gold, C.violet, C.leaf3][(i + Math.floor(now / 900)) % 4], S)); }
    },
    buranko: (ctx, S, x, y, now, e) => {
      [[12, 0], [24, 1.3]].forEach(([sx, ph], i) => {
        const rider = e.rider && i === 0, amp = rider ? 0.62 : e.ring && now - e.ring < 5000 ? 0.5 : e.windy ? 0.3 : 0.08;
        const a = e.still ? 0 : Math.sin(now / (rider ? 620 : 800) + ph) * amp, L = 15, ex = x + 1 + sx + Math.sin(a) * L, ey = y + 4 + Math.cos(a) * L;
        line(ctx, x + sx - 1, y + 4, ex - 2, ey, "#d9c9a0", S); line(ctx, x + sx + 3, y + 4, ex + 2, ey, "#d9c9a0", S);
        bx(ctx, ex - 3, ey, 7, 2, K, S); bx(ctx, ex - 2, ey, 5, 1, i ? C.blue3 : C.red, S);
        if (rider) { e.rider.x = ex; e.rider.y = ey; }
      });
    },
    ido: (ctx, S, x, y, now, e) => {
      const d = e.still ? 2 : 2 + Math.round(1 + Math.sin(now / 1400)); bx(ctx, x + 12, y + 12, 1, d, "#d9c9a0", S); bx(ctx, x + 10, y + 12 + d, 5, 4, K, S); bx(ctx, x + 11, y + 12 + d, 3, 3, C.wood3, S); bx(ctx, x + 11, y + 12 + d, 3, 1, C.water, S);
    },
    ki: (ctx, S, x, y, now, e) => {
      if (e.still) { return; }
      const L = SEASON_LEAF[e.season] || SEASON_LEAF.summer;
      if (e.season === "summer") { return; }
      for (let k = 0; k < 4; k++) { const q = ((now / 7000) + k / 4) % 1; ctx.globalAlpha = q > 0.85 ? (1 - q) / 0.15 : 1; bx(ctx, x + 6 + hash(k * 3.1) * 34 + Math.sin(q * 9 + k) * 4, y + 20 + q * 28, 2, 1, e.season === "winter" ? C.white : L[k % 3], S); } ctx.globalAlpha = 1;
    },
    fusha: (ctx, S, x, y, now, e) => {
      const cx = x + 20, cy = y + 13, a0 = e.still ? 0.5 : now / (e.windy ? 900 : 2200);
      for (let k = 0; k < 4; k++) {
        const a = a0 + k * Math.PI / 2, ux = Math.sin(a), uy = -Math.cos(a), px = -uy, py = ux;
        for (let d = 6; d <= 19; d += 0.5) { for (let j = 4; j >= 0.5; j -= 0.5) { bx(ctx, Math.round(cx + ux * d + px * j), Math.round(cy + uy * d + py * j), 1, 1, d >= 18.5 || j >= 4 || d <= 6.5 ? C.stone2 : Math.floor(d) % 4 === 0 ? C.stone3 : C.white, S); } }
        for (let d = 2; d <= 19; d += 0.5) { bx(ctx, Math.round(cx + ux * d), Math.round(cy + uy * d), 1, 1, C.wood2, S); }
      }
      bx(ctx, cx - 1, cy - 1, 3, 3, K, S); bx(ctx, cx, cy, 1, 1, C.gold, S);
    },
    onshitsu: (ctx, S, x, y, now, e) => {
      if (e.still) { return; }
      const t = now / 1000;                                       // bướm trong nhà kính
      [[0, C.gold], [2.4, C.pink]].forEach(([p, c]) => { const bxx = x + 23 + Math.sin(t * 0.7 + p) * 15, byy = y + 12 + Math.sin(t * 1.9 + p) * 4; const w = Math.floor(now / 140) % 2; bx(ctx, bxx - w, byy, 1, 1, c, S); bx(ctx, bxx + w, byy, 1, 1, c, S); });
    },
    tenmon: (ctx, S, x, y, now, e) => {
      if (!e.open || e.still) { return; }
      const q = (now % 11000) / 900;                              // sao băng
      if (q < 1) { for (let k = 0; k < 5; k++) { ctx.globalAlpha = (1 - q) * (1 - k / 5); bx(ctx, x - 20 - q * 34 + k * 2, y - 2 + q * 12 - k, 2, 1, C.white, S); } ctx.globalAlpha = 1; }
      if (e.deco && Math.floor(now / 700) % 2) { bx(ctx, x + 28, y + 3, 1, 1, C.gold, S); }
    },
    fune: (ctx, S, x, y, now, e) => {
      if (e.night || !e.deco) { return; }
      const w = Math.floor(now / 260) % 2; bx(ctx, x + 50, y + 1 + w, 1, 2, C.red, S);
    }
  };
  // đèn ban đêm (toạ độ trong hình)
  const LIGHTS = { tokei: [[13, 26, 9]], panya: [[17, 25, 13], [35, 25, 7]], tosho: [[9, 25, 8], [17, 25, 8], [39, 25, 8], [47, 25, 8]], fune: [[32, 19, 9], [49, 18, 7]], ki: [[18, 24, 8]],
    onshitsu: [[12, 18, 12], [34, 18, 12]], fusha: [[19, 26, 6]], tenmon: [[12, 28, 6], [31, 28, 6]] };
  const DECO_LIGHTS = { hashi: [[3, 4, 7], [35, 4, 7]], ido: [[22, 12, 8]], tosho: [[20, 27, 7], [35, 27, 7]], tenmon: [[1, 29, 7], [41, 29, 7]], panya: [[6, 15, 5], [20, 15, 5], [34, 15, 5]], ki: [[13, 36, 6], [25, 36, 6], [33, 36, 6]], funsui: [[18, 15, 10]], buranko: [], tokei: [[13, 15, 7]], fusha: [[8, 40, 6], [30, 40, 6]], fune: [[10, 21, 6], [20, 21, 6]], onshitsu: [[23, 2, 6]] };

  function seasonOf(month) { return month >= 3 && month <= 5 ? "spring" : month >= 6 && month <= 8 ? "summer" : month >= 9 && month <= 11 ? "autumn" : "winter"; }

  function building(ctx, S, x, y, id, now, e) {          // (x, y) góc trên trái (chưa kể viền)
    put(ctx, sprite(id, e), x - 1, y - 1, S);
    if (ANIM[id]) { ANIM[id](ctx, S, x, y, now, e); }
  }
  // đang xây: phần đã xong từ dưới lên + giàn giáo tre + đống vật liệu, biển gỗ
  function site(ctx, S, x, y, id, k, now, e) {
    const p = POS[id], cv = sprite(id, Object.assign({}, e, { deco: false })), H = p.h + 2, show = Math.round(H * Math.max(0, Math.min(1, k)));
    bx(ctx, x - 1, y + p.h - 2, p.w + 2, 3, "#b98a56", S); bx(ctx, x + 1, y + p.h - 1, p.w - 2, 1, "#8a5f38", S);
    if (show > 0) { put(ctx, cv, x - 1, y - 1, S, H - show, show); }
    const top = Math.max(0, H - show - 7), y0 = y - 1 + top, h = H - top;
    const pole = "#caa25a", pole2 = "#8a6a30", n = Math.max(2, Math.round(p.w / 13));
    for (let i = 0; i <= n; i++) { const px = Math.round(x - 2 + (p.w + 2) * i / n); bx(ctx, px, y0, 1, h, pole, S); bx(ctx, px + 1, y0, 1, h, pole2, S); }
    for (let j = y + p.h - 8; j > y0; j -= 9) { bx(ctx, x - 3, j, p.w + 6, 1, pole, S); bx(ctx, x - 3, j + 1, p.w + 6, 1, pole2, S); }
    if (k < 0.02) { line(ctx, x + 1, y0 + 1, x + p.w - 2, y + p.h - 2, pole2, S); }
    const mx = x + p.w - 6, my = y + p.h;                          // gỗ + đá
    bx(ctx, mx - 1, my - 1, 10, 4, K, S); bx(ctx, mx, my, 8, 1, C.wood3, S); bx(ctx, mx, my + 1, 8, 1, C.wood, S); bx(ctx, mx + 2, my - 2, 5, 2, K, S); bx(ctx, mx + 3, my - 1, 3, 1, C.wood3, S);
  }
  function bar(ctx, S, cx, y, k) {                    // thanh tiến độ nhỏ trên công trường
    const w = 24; cx = Math.round(cx); y = Math.round(y);
    bx(ctx, cx - w / 2 - 1, y - 1, w + 2, 5, K, S); bx(ctx, cx - w / 2, y, w, 3, "#fff8e6", S); bx(ctx, cx - w / 2, y, Math.max(1, Math.round(w * Math.min(1, k))), 3, "#3ccb5e", S);
  }
  function plot(ctx, S, x, y, id) {                   // chưa xây: mảnh đất trống có cọc + biển
    const p = POS[id], b = y + p.h;
    for (let i = 0; i < p.w; i += 1) { if (i % 4 < 2) { bx(ctx, x + i, b - 9, 1, 1, "#a98d5c", S); bx(ctx, x + i, b - 1, 1, 1, "#a98d5c", S); } }
    [[0, -11], [p.w - 1, -11], [0, -3], [p.w - 1, -3]].forEach(([a, c]) => { bx(ctx, x + a - 1, b + c - 1, 3, 5, K, S); bx(ctx, x + a, b + c, 1, 3, C.wood3, S); });
  }
  function preview(ctx, id, S, x, y, e, now) { building(ctx, S, x, y, id, now || 0, Object.assign({ hour: 10.17, still: true, season: "summer" }, e || {})); }

  return { POS: POS, SCENE: SCENE, LIGHTS: LIGHTS, DECO_LIGHTS: DECO_LIGHTS, C: C, building: building, site: site, plot: plot, bar: bar, preview: preview, seasonOf: seasonOf, sprite: sprite,
    ids: Object.keys(POS), bx: bx, line: line };
})();
if (typeof window !== "undefined") { window.GardenVilArt = GardenVilArt; }
