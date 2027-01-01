/* ことば畑 – 1.37: bé StackChan nhỏ trên mép khung thẻ của bảng ôn + đồng hồ Giờ học (pomodoro).
   Người dùng 01/01/2027: "muốn làm giống 1 bé giống claude á, ở khung màn hình ví dụ lúc đang pomodoro hoặc đang học thẻ" +
   "bé đó có nhiều chuyển động hay lắm … với cái xây người tuyết trên khung chat", duyệt bản mẫu docs/ke_hoach_be_khung/ rồi dặn
   "thêm nhiều động tác nữa nhé, động tác liên quan đến mùa nè".
   - make(canvas, opts): bộ máy vẽ — mọi chuyển động tính theo tick(giây) nên tua từng khung được (test, quay GIF). Động tác ở
     be_acts.js: {ten, dur, need: [chừa trái, chừa phải], when(env), at(t, d) → {x, lift, o (dáng), back, front, hand…}}.
   - Bé đứng ở khoảng trống sẵn có giữa tên cây và số thẻ: khung thẻ không đổi cỡ, canvas không nhận chuột (bấm bé bắt ở bảng).
   - Mặc đúng đồ đang mặc của StackChan (GardenLife.dress); mùa đông mà cổ trống thì quàng khăn đỏ.
   - ⚙ → Giao diện → "Bé trên khung thẻ" Hiện / Ẩn; cảnh Đứng yên / Mờ (kiểu Dịu mắt) hoặc máy bật giảm chuyển động: bé ngồi
     yên, chỉ chớp mắt; Phóng to: ẩn.
   - Giờ học: đồng hồ chỉ chạy khi bảng ôn đang mở; hết giờ không chặn thẻ nào, không thưởng / trừ xu. Trạng thái nhớ ở prefs
     "kb-pomo" (riêng máy này, không đồng bộ). */
var GardenBe = (function () {
  "use strict";
  const P = { k: "#1b1b2f", s: "#e8e8f0", S: "#b8b8c8", n: "#111122", w: "#ffffff", p: "#ff7fa0", a: "#8a8fa8", d: "#3d8bff", l: "#8fd3ff",
    y: "#ffd23f", o: "#ff9f1c", r: "#ff4f6d", R: "#c21f3a", g: "#3ccb5e", G: "#2e8b3a", b: "#a0603a", B: "#6b3b1f", t: "#e2a46a", c: "#fff2b3",
    m: "#9aa0b5", i: "#dbe9f7", I: "#7f97b8", P: "#ffc4d6", v: "#c77dff", T: "#d9b26a", j: "#1f5f2a", f: "#b8e05a", e: "#ffe3c2", O: "#d9620a",
    u: "#2f5fb0", h: "#f5b971" };
  const EY = 27, BELOW = 6;                        // mép khung ở hàng 27; 6 hàng dưới mép cho chân đung đưa
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (u) => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
  const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const packs = [];                                // các bộ động tác (be_acts.js)

  function outline(rows) {                         // thêm viền mực quanh hình
    const w = rows[0].length + 2, e = ".".repeat(w), g = [e].concat(rows.map((r) => "." + r + "."), [e]);
    return g.map((r, j) => r.split("").map((c, i) => c !== "." ? c : ((g[j - 1] || e)[i] !== "." || (g[j + 1] || e)[i] !== "." || (r[i - 1] || ".") !== "." || (r[i + 1] || ".") !== ".") ? "k" : ".").join(""));
  }

  function make(cv, opts) {
    opts = opts || {};
    const ctx = cv.getContext("2d");
    let W = 0, seed = opts.seed || 7, T = 0;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const a = { x: 30, dir: 1, act: null, t: 0, data: null, react: null, rt: 0 };
    let parts = [], things = [], specks = [], fall = null, snow = [], recent = [], want = [], auto = opts.auto !== false, still = false, flag = -1;
    const env = () => (opts.env && opts.env()) || { month: 1, hour: 10, themes: [], rain: 0, snow: 0 };
    const cold = () => { const m = env().month; return m === 12 || m <= 2; };

    // đồ bé xếp ở các giờ nghỉ hôm nay đứng yên bên phải (tối đa 3, còn chừa ≥ 60 ô cho bé chạy nhảy); room() = phần của bé
    let pins = [];
    const PIN = 25, pinMax = () => clamp(Math.floor((W - 60) / PIN), 0, 3), shown = () => pins.slice(-pinMax() || pins.length), room = () => W - PIN * Math.min(pins.length, pinMax());
    function place() { shown().forEach((m, i) => { m.x = W - 13 - PIN * i; }); }
    function size(w) {
      w = Math.max(46, Math.round(w));
      if (w === W) { return; }
      W = w; cv.width = W; cv.height = EY + BELOW; snow = new Array(W).fill(0); specks = []; parts = [];
      place(); things = things.filter((m) => m.x < room() - 6); fit();
    }
    // bề ngang vừa đổi (nút mới hiện trên bảng ôn, đổi cỡ cửa sổ, thêm đồ xếp): việc đang làm còn đủ chỗ thì làm tiếp
    function fit() {
      const n = a.act && ACT[a.act].need || [12, 12], x = a.data ? a.data.x : a.x;
      if (a.act && a.act !== "xay" && (x + n[1] > room() || a.x > room() - 8 || (a.data.to !== undefined && a.data.to > room() - 10))) { a.x = clamp(a.x, 12, room() - 12); begin(still ? "yen" : "ngoi"); }
    }
    // ---- bút ----
    const px = (x, y, w, h, c) => { ctx.fillStyle = P[c] || c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    function line(x0, y0, x1, y1, c) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for (let i = 0; i <= n; i++) { px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 1, 1, c); }
    }
    function disc(cx, cy, r, fill, edge, low) {
      for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) {
        for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) {
          const d = Math.hypot(x, y);
          if (d > r + 0.3) { continue; }
          const c = d > r - 0.7 ? edge : (y > r * 0.35 ? low : fill);
          if (c) { px(cx + x, cy + y, 1, 1, c); }
        }
      }
    }
    // hình theo lưới chữ: (cx, base) = giữa đáy
    function sprite(rows, cx, base, flip, pal) {
      const w = rows[0].length, x0 = Math.round(cx - w / 2), y0 = Math.round(base) - rows.length;
      for (let j = 0; j < rows.length; j++) {
        const r = rows[j];
        for (let i = 0; i < w; i++) { const c = r[i]; if (c !== ".") { ctx.fillStyle = (pal && pal[c]) || P[c] || "#000"; ctx.fillRect(x0 + (flip ? w - 1 - i : i), y0 + j, 1, 1); } }
      }
    }
    // ---- bé ----
    // o: face, lx (−1…1 mắt nhìn ngang), ly, hx / hy (đầu lệch), la / ra ([dx, dy] bàn tay so với vai), legs, ph (pha chân), sq (nhún)
    function bot(cx, base, o, bare) {
      cx = Math.round(cx); base = Math.round(base);
      const sh = (opts.shell && opts.shell()) || null, s1 = sh ? sh[0] : "s", s2 = sh ? sh[1] : "S";
      const sit = o.legs === "dangle", stand = !sit && o.legs !== "none";
      const bodyB = base - (stand ? 2 : 0), sq = o.sq ? 1 : 0, bt = bodyB - 4 + sq;
      const hx = cx - 7 + Math.round(o.hx || 0), hy = bt - 10 + Math.round(o.hy || 0) + (o.ly < 0 && !o.hy ? -1 : 0);
      if (stand) {
        const ph = o.legs === "walk" ? Math.floor(o.ph || 0) % 4 : -1;
        const foot = (x, up) => { px(x, base - 2 - up, 4, 2, "k"); px(x + 1, base - 2 - up, 2, 1, s2); };
        if (ph < 0) { foot(cx - 4, 0); foot(cx, 0); }
        else { foot(cx - 4 + [1, 0, -1, 0][ph] * (o.dir || 1), ph === 1 ? 1 : 0); foot(cx + [-1, 0, 1, 0][ph] * (o.dir || 1), ph === 3 ? 1 : 0); }
      }
      const arm = (sx, v) => { const x2 = sx + v[0], y2 = bt + 1 + v[1]; line(sx, bt + 1, x2, y2, "a"); px(x2, y2, 1, 1, "k"); return [x2, y2]; };
      px(cx - 4, bt, 8, 4 - sq, "k"); px(cx - 3, bt, 6, 2, s1); px(cx - 3, bt + 2, 6, 1, s2);
      if (sit) {
        const sw = (p) => Math.round(Math.sin(p) * 1.3), k1 = sw(o.ph || 0), k2 = sw((o.ph || 0) + 2.2);
        [[cx - 3, k1], [cx + 1, k2]].forEach(([x, k]) => { px(x, base, 2, 1, "k"); px(x + Math.sign(k), base + 1, 2, 1, "k"); px(x + k, base + 2, 3, 1, "k"); px(x + k, base + 3, 3, 1, s2); });
      }
      const L = arm(cx - 5, o.la || [0, 2]), R = arm(cx + 4, o.ra || [0, 2]);
      px(hx + 1, hy, 12, 10, "k"); px(hx, hy + 1, 14, 8, "k"); px(hx + 1, hy + 1, 12, 7, s1); px(hx + 1, hy + 8, 12, 1, s2); px(hx + 2, hy + 2, 10, 6, "n");
      face(hx + 2, hy + 2, o);
      const on = (opts.worn && opts.worn()) || {};
      if (!on.neck && cold()) { px(cx - 4, bt, 8, 1, "r"); px(cx + 2, bt + 1, 2, 2, "r"); px(cx + 2, bt + 3, 2, 1, "R"); }
      if (opts.dress && bare !== true) { opts.dress(ctx, hx, hy, bare || null); }
      return { L: L, R: R, hx: hx, hy: hy, bt: bt };
    }
    function face(x, y, o) {
      const f = o.face || "idle", lx = Math.round(o.lx || 0), ly = Math.max(0, Math.round(o.ly || 0));
      const dot = (i, j, w, h, c) => px(x + i, y + j, w, h, c || "w");
      const arcs = () => [[1, 2], [2, 1], [3, 2], [6, 2], [7, 1], [8, 2]].forEach(([i, j]) => dot(i, j, 1, 1));
      if (f === "blink") { dot(2, 2, 2, 1); dot(6, 2, 2, 1); dot(4, 4, 2, 1); }
      else if (f === "sleep") { dot(1, 2, 3, 1); dot(6, 2, 3, 1); dot(4, 4, 2, 1); }
      else if (f === "happy") { arcs(); dot(4, 4, 2, 1); dot(0, 3, 1, 1, "p"); dot(9, 3, 1, 1, "p"); }
      else if (f === "grin") { arcs(); dot(3, 3, 4, 2, "r"); dot(3, 3, 4, 1); }
      else if (f === "o") { dot(2 + lx, 1 + ly, 2, 2); dot(6 + lx, 1 + ly, 2, 2); dot(4 + lx, 4, 2, 2); }
      else if (f === "push") { [[1, 1], [2, 2], [1, 3], [8, 1], [7, 2], [8, 3]].forEach(([i, j]) => dot(i, j, 1, 1)); dot(4, 4, 2, 1); }
      else if (f === "fight") { dot(1, 1, 1, 1); dot(2, 2, 2, 2); dot(8, 1, 1, 1); dot(6, 2, 2, 2); dot(4, 4, 2, 1); }
      else if (f === "chew") { arcs(); if (Math.floor((o.ph || 0) * 2) % 2) { dot(4, 4, 2, 1); } else { dot(4, 3, 2, 2); } dot(0, 3, 1, 1, "p"); dot(9, 3, 1, 1, "p"); }
      else if (f === "star") { [2, 7].forEach((i) => { dot(i, 0, 1, 3, "y"); dot(i - 1, 1, 3, 1, "y"); }); dot(4, 4, 2, 1); }
      else if (f === "dizzy") { [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3], [6, 1], [8, 1], [7, 2], [6, 3], [8, 3]].forEach(([i, j]) => dot(i, j, 1, 1)); dot(4, 5, 2, 1); }
      else if (f === "blind") { dot(0, 1, 10, 2, "r"); dot(4, 4, 2, 1); }
      else if (f === "blow") { dot(2 + lx, 1 + ly, 2, 2); dot(6 + lx, 1 + ly, 2, 2); dot(5, 4, 1, 1); }
      else { dot(2 + lx, 1 + ly, 2, 2); dot(6 + lx, 1 + ly, 2, 2); dot(4 + Math.sign(lx), 4, 2, 1); }
    }
    // ---- hạt nhỏ ----
    const FLOAT = { wind: 1, heart: 1, z: 1, bub: 1, note: 1, steam: 1, petal: 1, leaf: 1, flake: 1, rain: 1, glow: 1 };
    function add(s) { if (parts.length < 160) { parts.push(Object.assign({ t: 0, vx: 0, vy: 0, life: 1 }, s)); } }
    function puff(kind, x, y, n) {
      for (let i = 0; i < n; i++) {
        const s = { k: kind, x: x + (rnd() - 0.5) * 8, y: y, vx: (rnd() - 0.5) * 16, vy: -8 - rnd() * 14, life: 0.9 + rnd() * 0.5, c: Math.floor(rnd() * 5) };
        if (kind === "heart") { s.vx *= 0.3; s.vy = -7 - rnd() * 4; s.life = 1.3; }
        else if (kind === "z") { s.vx = 3; s.vy = -5; s.life = 1.8; s.x = x; }
        else if (kind === "sweat") { s.vx = -6 * a.dir; s.vy = -6; }
        else if (kind === "star" || kind === "conf") { const d = i % 2 ? 1 : -1; s.x = x + d * (8 + rnd() * 3); s.vx = d * (6 + rnd() * 14); s.y = y + rnd() * 5; }
        else if (kind === "snow" || kind === "dust" || kind === "sand") { s.vx *= 0.7; s.vy = -6 - rnd() * 6; s.life = 0.5; }
        else if (kind === "note") { s.vx = (rnd() - 0.3) * 8; s.vy = -7 - rnd() * 3; s.life = 1.5; }
        else if (kind === "steam") { s.vx = (rnd() - 0.5) * 3; s.vy = -6 - rnd() * 3; s.life = 1.1; s.x = x + (rnd() - 0.5) * 4; }
        else if (kind === "fleaf") { s.vx = (rnd() - 0.5) * 46; s.vy = -22 - rnd() * 22; s.life = 1.6; }
        else if (kind === "melon") { s.vx = (rnd() - 0.5) * 40; s.vy = -12 - rnd() * 16; s.life = 1; }
        add(s);
      }
    }
    const CONF = ["r", "y", "g", "d", "p"], LEAF = ["o", "r", "y", "O", "R"];
    function drawPart(s) {
      const x = Math.round(s.x), y = Math.round(s.y), c = s.c || 0;
      switch (s.k) {
        case "heart": px(x - 1, y, 1, 1, "r"); px(x + 1, y, 1, 1, "r"); px(x - 1, y + 1, 3, 1, "r"); px(x, y + 2, 1, 1, "r"); break;
        case "z": { const b = s.t > 0.7 ? 1 : 0; px(x, y, 3 + b, 1, "I"); line(x + 2 + b, y + 1, x, y + 2 + b, "I"); px(x, y + 3 + b, 3 + b, 1, "I"); break; }
        case "star": { const q = s.t % 0.3 < 0.15 ? "y" : "o"; px(x, y - 1, 1, 3, q); px(x - 1, y, 3, 1, q); break; }
        case "sweat": case "drop": px(x, y, 1, 2, "d"); break;
        case "rain": px(x, y, 1, 3, "I"); break;
        case "snow": px(x, y, 1, 1, "w"); px(x, y + 1, 1, 1, "I"); break;
        case "flake": px(x, y, 1, 1, "w"); break;
        case "dust": px(x, y, 1, 1, "t"); break;
        case "sand": px(x, y, 1, 1, c % 2 ? "T" : "h"); break;
        case "conf": px(x, y, 1, 1 + (s.t * 9 | 0) % 2, CONF[c % 5]); break;
        case "petal": px(x, y, 2, 1, c % 2 ? "p" : "P"); if ((s.t * 4 | 0) % 2) { px(x, y + 1, 1, 1, "P"); } break;
        case "leaf": case "fleaf": { const q = LEAF[c % 5]; if ((s.t * 5 | 0) % 2) { px(x, y, 2, 1, q); px(x + 1, y + 1, 1, 1, q); } else { px(x, y, 1, 2, q); px(x + 1, y, 1, 1, q); } break; }
        case "note": px(x + 1, y, 1, 4, "k"); px(x, y + 3, 2, 1, "k"); px(x + 2, y, 1, 2, c % 2 ? "r" : "d"); break;
        case "steam": ctx.globalAlpha = clamp(s.life, 0, 0.7); px(x, y, 1 + (s.t > 0.4 ? 1 : 0), 1, "m"); ctx.globalAlpha = 1; break;
        case "bub": disc(x, y, s.r || 1.5, null, c % 2 ? "l" : "v", null); px(x - 1, y - 1, 1, 1, "w"); break;
        case "spark": px(x, y, 1, 1, ["y", "o", "c", "r"][(s.t * 20 | 0) % 4]); break;
        case "melon": px(x, y, 1, 1, c % 3 ? "r" : "k"); break;
        case "wind": px(x, y, 5, 1, s.c); break;
        case "glow": if ((s.t * 3 | 0) % 2) { px(x, y, 1, 1, "f"); px(x, y + 1, 1, 1, "y"); } break;
        default: px(x, y, 1, 1, s.c || "k");
      }
    }
    function dropSnow(x, v) { for (let i = 0; i < W; i++) { if (Math.abs(i - x) <= 2) { snow[i] = Math.min(snow[i], v); } } }

    // ---- đồ bé làm ra và để lại trên mép (người tuyết, lâu đài cát, hoa…): {x, kind, p, pop, ttl, draw} ----
    function keep(m) {
      things = things.filter((q) => q === m || Math.abs(q.x - m.x) >= (m.gap || 20));
      if (things.indexOf(m) < 0) { things.push(m); }
      while (things.length > 4) { things.shift(); }
      return m;
    }
    function drop(m) { things = things.filter((q) => q !== m); }

    // ---- dáng hay dùng ----
    const sitO = (t, more) => Object.assign({ legs: "dangle", ph: t * 3.4, face: (t % 3.1) < 0.14 ? "blink" : "idle", la: [-1, 2], ra: [1, 2], hy: 0 }, more || {});
    const walkO = (t, dir, more) => Object.assign({ legs: "walk", ph: t * 8, dir: dir, lx: dir, la: [Math.round(Math.sin(t * 12)), 2], ra: [-Math.round(Math.sin(t * 12)), 2], face: "idle" }, more || {});
    const K = { P: P, EY: EY, px: px, line: line, disc: disc, sprite: sprite, outline: outline, clamp: clamp, ease: ease, span: span, rnd: rnd, puff: puff, add: add, keep: keep, drop: drop,
      sitO: sitO, walkO: walkO, dropSnow: dropSnow, W: () => room(), x: () => a.x, now: () => T, env: env, things: () => things, kind: () => "",
      once: (d, k, fn) => { if (!d["_" + k]) { d["_" + k] = 1; fn(); } },
      every: (d, k, n, fn) => { if (d["~" + k] !== n) { d["~" + k] = n; fn(n); } },
      fall: (kind, rate) => { fall = kind ? { k: kind, r: rate || 0.16 } : null; } };
    const ACT = {
      ngoi: { ten: "Ngồi đung đưa chân", dur: 7, base: 1, at: (t, d) => {
        const look = t < 2 ? 0 : t < 3.4 ? -1 : t < 5 ? 1 : 0;
        return { x: d.x, o: sitO(t, { lx: look, hx: look * 0.6, face: t > 5.2 && t < 6.4 ? "happy" : (t % 3.1) < 0.14 ? "blink" : "idle" }) }; } },
      di: { ten: "Đi dọc mép", base: 1, init: (d) => {
          if (d.to === undefined) { const R = room(), far = a.x > R / 2; d.to = clamp(far ? a.x - 34 - rnd() * R * 0.3 : a.x + 34 + rnd() * R * 0.3, 14, R - 14); }
          d.dur = Math.abs(d.to - d.x) / 17 + 0.5; },
        at: (t, d) => { const u = span(t, 0.2, d.dur - 0.3), dir = d.to > d.x ? 1 : -1, x = d.x + (d.to - d.x) * u; return { x: x, dir: dir, o: u > 0 && u < 1 ? walkO(t, dir) : { legs: "stand", lx: dir } }; } },
      yen: { ten: "Ngồi yên", dur: 1e9, base: 1, at: (t, d) => ({ x: d.x, o: sitO(0, { face: (t % 4.2) < 0.16 ? "blink" : "idle" }) }) },
      co: { ten: "Tới cờ rồi", dur: 2.8, base: 1, at: (t, d) => { K.once(d, "f", () => puff("conf", d.x, EY - 16, 14)); return { x: d.x, lift: Math.abs(Math.sin(t * 6)) * 5 * (t < 2.6 ? 1 : 0), o: { legs: "stand", face: "grin", la: [-2, -3], ra: [2, -3] } }; } }
    };
    packs.forEach((fn) => Object.assign(ACT, fn(K)));

    // ---- phản ứng khi chấm thẻ: chỉ đổi dáng (≤ 1,2 giây), việc đang làm đứng chờ rồi làm tiếp ----
    const REACT = {
      1: [{ dur: 1.15, at: (t) => ({ lift: t > 0.45 && t < 0.7 ? 1 : 0, o: { face: t < 0.3 ? "o" : "fight", la: t < 0.3 ? [-2, -1] : [-2, -2], ra: t < 0.3 ? [2, -1] : [2, Math.floor(t * 9) % 2 ? -4 : -2] } }) },
          { dur: 1, at: (t) => { const k = Math.floor(t * 8) % 2; return { lift: k, o: { face: "fight", la: [-2, k ? -3 : -1], ra: [2, k ? -3 : -1] } }; } }],
      2: [{ dur: 0.95, at: (t) => ({ o: { face: t < 0.5 ? "idle" : "happy", ly: t < 0.5 ? -1 : 0, hy: t > 0.5 && Math.floor(t * 9) % 2 ? 1 : 0, ra: t < 0.5 ? [-1, -2] : [1, 2] } }) },
          { dur: 0.9, at: (t) => ({ o: { face: "idle", hx: t < 0.45 ? -1 : 1, lx: t < 0.45 ? -1 : 1, la: [-1, 1], ra: [0, -1] } }) }],
      3: [{ dur: 0.85, fx: "star", at: (t) => ({ lift: Math.sin(span(t, 0.08, 0.6) * 3.14) * 6, o: { sq: t < 0.08 || t > 0.62 ? 1 : 0, face: "happy", la: [-2, -3], ra: [2, -3] } }) },
          { dur: 0.95, at: (t) => { const k = Math.floor(t * 9) % 2; return { o: { face: "happy", la: [k ? 4 : 1, 0], ra: [k ? -3 : 0, 0] } }; } },
          { dur: 0.9, fx: "heart", at: (t) => ({ o: { face: "grin", hx: Math.round(Math.sin(t * 14)), la: [-2, -1 - Math.floor(t * 8) % 2 * 2], ra: [2, -3 + Math.floor(t * 8) % 2 * 2] } }) },
          { dur: 0.9, fx: "note", at: (t) => { const k = Math.floor(t * 7) % 2; return { o: { face: "happy", hx: k ? 1 : -1, la: k ? [-3, -2] : [-1, 1], ra: k ? [1, 1] : [3, -2] } }; } }],
      4: [{ dur: 1, fx: "conf", at: (t) => ({ lift: Math.sin(span(t, 0.05, 0.8) * 3.14) * 9, rot: span(t, 0.1, 0.75), o: { face: "grin", la: [-2, -2], ra: [2, -2] } }) },
          { dur: 1.05, fx: "star", at: (t) => ({ lift: Math.abs(Math.sin(t * 6.2)) * 6, o: { face: "star", la: [-3, -3], ra: [3, -3] } }) }]
    };
    let rn = 0;
    function begin(name, more) {
      const A = ACT[name]; if (!A) { return; }
      if (a.act && ACT[a.act].end && a.data) { ACT[a.act].end(a.data); }
      fall = null;
      a.act = name; a.t = 0; a.data = Object.assign({ x: a.x }, more || {}); if (A.init) { A.init(a.data); }
      if (!A.base) { recent.push(name); while (recent.length > 9) { recent.shift(); } }
      if (opts.onact) { opts.onact(name, A.ten); }
    }
    // việc cần chỗ trống hai bên (need) mà bé đứng sát mép → đi tới chỗ đủ rộng trước
    function start(name) {
      const A = ACT[name]; if (!A) { return; }
      const n = A.need || [12, 12], lo = n[0], hi = room() - n[1];
      if (hi < lo) { begin("ngoi"); return; }
      if (a.x < lo - 1 || a.x > hi + 1) { want.unshift(name); begin("di", { to: clamp(a.x, lo, hi) }); return; }
      begin(name);
    }
    const fits = (k) => { const n = ACT[k].need || [12, 12]; return n[0] + n[1] <= room(); };
    function choose(only) {
      const e = env(), bag = [];
      let sum = 0;
      Object.keys(ACT).forEach((k) => {
        const A = ACT[k];
        if (A.base || !fits(k) || recent.indexOf(k) >= 0 || (only && !only(A, k))) { return; }
        const w = A.when ? A.when(e) : 1;
        if (w > 0) { bag.push([k, w]); sum += w; }
      });
      if (!bag.length) { return "ngoi"; }
      let q = rnd() * sum;
      for (let i = 0; i < bag.length; i++) { q -= bag[i][1]; if (q <= 0) { return bag[i][0]; } }
      return bag[bag.length - 1][0];
    }
    function next() {
      if (still) { begin("yen"); return; }
      if (want.length) { start(want.shift()); return; }
      if (opts.plan) { const p = opts.plan(api); if (p === true) { return; } if (p) { start(p); return; } }
      if (!auto) { begin("ngoi"); return; }
      if (a.act !== "ngoi" && a.act !== "di") { begin("ngoi"); return; }
      if (a.act === "ngoi" && rnd() < 0.25) { begin("di"); return; }
      start(choose());
    }
    function tick(dt) {
      T += dt;
      if (a.react) { a.rt += dt; if (a.rt >= a.react.dur) { a.react = null; } }
      else { a.t += dt; if (!a.act || a.t >= (a.data.dur || ACT[a.act].dur)) { next(); } }
      pins.forEach((m) => { m.pop = Math.max(0, (m.pop || 0) - dt); });
      things.forEach((m) => { m.pop = Math.max(0, (m.pop || 0) - dt); if (m.ttl !== undefined) { m.ttl -= dt; } });
      things = things.filter((m) => m.ttl === undefined || m.ttl > 0);
      if (fall && rnd() < dt * W * fall.r) {
        add({ k: fall.k, x: rnd() * (W + 20) - 10, y: -3, vy: fall.k === "rain" ? 62 + rnd() * 20 : fall.k === "flake" ? 9 + rnd() * 6 : 7 + rnd() * 5, vx: fall.k === "rain" ? -8 : 0, life: 9, t: rnd() * 6, c: Math.floor(rnd() * 5) });
      }
      parts = parts.filter((s) => {
        s.t += dt; s.life -= dt; s.y += s.vy * dt;
        if (s.k === "flake" || s.k === "petal" || s.k === "leaf") {
          s.x += Math.sin(s.t * 2) * (s.k === "flake" ? 5 : 11) * dt;
          if (s.y >= EY - 1) {
            const i = clamp(Math.round(s.x), 0, W - 1);
            if (s.k === "flake") { snow[i] = Math.min(2, snow[i] + 0.5); }
            else if (specks.length < 46) { specks.push({ x: i, c: s.k === "petal" ? (s.c % 2 ? "p" : "P") : LEAF[s.c % 5], ttl: 9 + rnd() * 8 }); }
            return false;
          }
          return true;
        }
        s.x += s.vx * dt;
        if (s.k === "bub") { s.x += Math.sin(s.t * 3 + s.c) * 3 * dt; }
        if (s.k === "rain" && s.y >= EY - 2) { if (rnd() < 0.3) { add({ k: "drop", x: s.x, y: EY - 2, vx: (rnd() - 0.5) * 14, vy: -9, life: 0.25 }); } return false; }
        if (!FLOAT[s.k]) { s.vy += 42 * dt; }
        return s.life > 0 && s.y < EY;
      });
      if (!fall || fall.k !== "flake") { for (let i = 0; i < W; i++) { if (snow[i] > 0) { snow[i] = Math.max(0, snow[i] - dt * 0.05); } } }
      specks = specks.filter((s) => { s.ttl -= dt; return s.ttl > 0; });
    }
    function draw() {
      ctx.clearRect(0, 0, W, EY + BELOW);
      if (!a.act) { next(); }
      const f = ACT[a.act].at(a.t, a.data);
      a.x = f.x; if (f.dir) { a.dir = f.dir; }
      for (let i = 0; i < W; i++) { const h = snow[i] >= 1.5 ? 2 : snow[i] >= 0.5 ? 1 : 0; if (h) { px(i, EY - h, 1, h, "w"); if (i % 3 === 0) { px(i, EY - 1, 1, 1, "i"); } } }
      specks.forEach((s) => px(s.x, EY - 1, 2, 1, s.c));
      parts.forEach((s) => { if (s.k === "flake" || s.k === "petal" || s.k === "leaf" || s.k === "rain") { drawPart(s); } });
      if (flag >= 0) { drawFlag(); }
      if (pinMax()) { shown().forEach((m) => m.draw(m, T)); }
      things.forEach((m) => m.draw(m, T));
      if (f.back) { f.back(); }
      let o = Object.assign({ dir: a.dir }, f.o), lift = f.lift || 0, rot = f.rot || 0;
      if (a.react) {
        const r = a.react.at(a.rt); lift = Math.max(0, lift) + (r.lift || 0); rot = r.rot || 0; o = Object.assign({}, o, r.o);
        if (o.legs === "dangle" && lift > 1) { o.legs = "stand"; } if (o.legs === "walk") { o.legs = "stand"; }
      }
      ctx.save();
      if (f.clip) { ctx.beginPath(); ctx.rect(0, 0, W, EY); ctx.clip(); }
      const q = Math.round((((rot % 1) + 1) % 1) * 4) % 4;      // xoay theo phần tư vòng cho nét ô vuông không nhoè
      if (q) { const c = [Math.round(f.x), Math.round(EY - lift - 8)]; ctx.translate(c[0], c[1]); ctx.rotate(q / 2 * Math.PI * a.dir); ctx.translate(-c[0], -c[1]); }
      const h = f.hide && !a.react ? null : bot(f.x, EY - lift, o, f.bare);
      if (h && f.hand && (!a.react || f.hold)) { f.hand(h.R, h.L, h); }
      if (h && f.bubble && !a.react) { disc(h.hx + 12, h.hy + 7, f.bubble, "#cfeaff", "l", "#cfeaff"); }
      ctx.restore();
      if (f.hands) { px(f.x - 6, EY - 1, 2, 2, "k"); px(f.x + 4, EY - 1, 2, 2, "k"); }
      if (f.front) { f.front(); }
      parts.forEach((s) => { if (s.k !== "flake" && s.k !== "petal" && s.k !== "leaf" && s.k !== "rain") { drawPart(s); } });
    }
    // giờ học: đường chấm tới lá cờ, phần đã qua xanh
    function drawFlag() {
      const R = room(), x1 = R - 8, at = 14 + (R - 40) * flag;
      for (let x = 8; x < x1; x += 4) { px(x, EY - 1, 2, 1, x < at - 4 ? "g" : "m"); }
      px(x1, EY - 15, 1, 15, "B"); const k = still ? 0 : Math.floor(T * 4) % 2; px(x1 - 8, EY - 15 + k, 4, 5, "r"); px(x1 - 4, EY - 15, 4, 5, "r"); px(x1 - 6, EY - 13 + k, 2, 1, "w");
    }
    const api = {
      size: size, tick: tick, draw: draw, EY: EY, H: EY + BELOW, K: K, ACT: ACT,
      list: () => Object.keys(ACT).filter((k) => !ACT[k].base || k === "ngoi" || k === "di").map((k) => [k, ACT[k].ten]),
      play: (n) => { want = []; a.react = null; start(n); }, then: (n) => want.push(n), start: start, begin: begin, choose: choose,
      grade: (n) => {
        const set = REACT[n]; if (!set) { return; }
        if (still) { a.react = { dur: 0.9, at: () => ({ o: { face: n === 1 ? "fight" : "happy" } }) }; a.rt = 0; return; }
        a.react = set[rn++ % set.length]; a.rt = 0;
        if (a.react.fx) { puff(a.react.fx, a.x, EY - 15, a.react.fx === "conf" ? 10 : a.react.fx === "note" ? 2 : 4); }
        if (n > 2) { things.concat(pins).forEach((m) => { m.pop = 0.5; }); }
      },
      pet: () => { a.react = REACT[3][2]; a.rt = 0; puff("heart", a.x, EY - 15, 3); },
      cheer: () => { if (still) { return; } want = []; begin("co"); },
      flag: (u) => { flag = u; }, still: (v) => { if (v !== still) { still = v; if (v) { parts = []; fall = null; begin("yen"); } else { begin("ngoi"); } } },
      goal: () => 14 + (room() - 40) * Math.max(0, flag), room: room, pinMax: pinMax,
      pin: (list) => { pins = list.slice(); place(); things = things.filter((m) => m.x < room() - 14); fit(); },
      things: () => things, keep: keep, clear: () => { things = []; },
      at: (x) => { a.x = x; }, auto: (v) => { auto = v; }, hit: (x, y) => Math.abs(x - a.x) < 9 && y > EY - 20 && y < EY + 5,
      state: () => ({ x: a.x, act: a.act, t: a.t, react: !!a.react, things: things.map((m) => m.kind || "?"), pins: pins.map((m) => m.kind + m.p), W: W, room: room(), parts: parts.length, still: still, flag: flag })
    };
    return api;
  }

  // =======================================================================================================
  // Trên bảng ôn: đặt canvas vào khoảng trống trên khung thẻ, nối với lượt chấm, và đồng hồ Giờ học
  // =======================================================================================================
  const $ = (id) => document.getElementById(id);
  const FPS = 12, IDLE = 180, REST = { 15: 3, 25: 5, 45: 10 }, KEY = "kb-pomo";
  let H = null, be = null, cv = null, timer = 0, last = 0, textW = 150, S = 3, lastTouch = 0;
  const ui = () => (typeof GardenUI !== "undefined" ? GardenUI : null);
  const open = () => { const p = $("kb-panel"); return !!p && !p.hidden; };
  const reduced = () => !!(typeof GardenFX !== "undefined" && GardenFX.lib && GardenFX.lib.reduced);
  const shownOn = () => !ui() || (ui().glob("be") !== "off" && !ui().zoomOn());
  const calm = () => { const u = ui(), y = u ? u.get("yard", "review") : "full"; return reduced() || y === "still" || y === "dim"; };
  const sound = (n) => { try { if (typeof GardenFX !== "undefined" && GardenFX.sound) { GardenFX.sound(n); } } catch (e) { /* bỏ qua */ } };
  const note = (t) => { if (H && H.note) { H.note(t); } };
  function envNow() {
    const d = new Date(), c = H && H.data() && H.data().catalog, s = typeof GardenSky !== "undefined" ? GardenSky.state() : null;
    return { month: d.getMonth() + 1, day: d.getDate(), hour: s ? s.hour : d.getHours(), themes: ((c && c.themes) || []).filter((t) => t.now).map((t) => t.id), rain: s ? s.rain : 0, snow: s ? s.snow : 0 };
  }
  // ---- chỗ đứng: giữa tên cây và số thẻ. Nút trên bảng hiện / ẩn theo từng thẻ nên đo lại, làm tròn 8 ô cho đỡ xê dịch ----
  function layout() {
    if (!cv) { return; }
    const top = $("kb-panel").querySelector(".kb-panel-top"), side = top.querySelector(".kb-pot-side"), cnt = $("kb-counts"), info = $("kb-pot-info"), box = $("kb-card-wrap").hidden ? $("kb-done") : $("kb-card-wrap");
    const on = shownOn() && !box.hidden;
    if (on) { const r = document.createRange(); r.selectNodeContents(info); textW = Math.max(textW, Math.min(230, Math.ceil(r.getBoundingClientRect().width))); }
    const x0 = side.offsetLeft + textW + 8, free = cnt.offsetLeft - 10 - x0;
    S = free >= 240 ? 3 : 2;                     // hẹp thì vẽ cỡ 2 cho bé còn chỗ chạy nhảy
    const w = Math.floor(free / S / 8) * 8, show = on && w >= 46;
    cv.hidden = !show;
    $("kb-panel").classList.toggle("kb-be-on", show);
    side.style.setProperty("--kb-be-text", textW + "px");
    if (!show) { return; }
    be.size(w);
    cv.style.left = x0 + "px"; cv.style.top = (box.offsetTop - EY * S) + "px"; cv.style.width = w * S + "px"; cv.style.height = (EY + BELOW) * S + "px";
  }
  function plan(b) {                               // giờ học: cứ vài việc lại đi tiếp tới chỗ tiến độ; giờ nghỉ: xếp từng phần
    const K = b.K;
    if (pomo.ph === "nghi" && work) {
      const i = work.p, total = REST[pomo.set] * 60, past = total - Math.max(0, (pomo.until - Date.now()) / 1000);
      if (i < 5 && past >= i * total * 0.17) { b.begin("xay", { man: work, i: i }); return true; }
      return null;
    }
    if (pomo.ph === "hoc" && Math.abs(K.x() - b.goal()) > 12) { b.begin("di", { to: b.goal() }); return true; }
    return null;
  }
  function make1() {
    cv = document.createElement("canvas");
    cv.id = "kb-be"; cv.className = "kb-be"; cv.hidden = true; cv.setAttribute("aria-hidden", "true");
    $("kb-panel").appendChild(cv);
    const L = typeof GardenLife !== "undefined" && GardenLife.dress ? GardenLife : null;
    be = make(cv, { seed: 1 + (Date.now() % 2147483000), env: envNow, plan: plan, worn: () => (L ? L.worn() : {}), shell: () => (L ? L.shell() : null), dress: (c, x, y, skip) => { if (L) { L.dress(c, x, y, skip); } } });
    be.size(64); be.at(24);
    const bar = $("kb-panel").querySelector(".kb-panel-top"), at = (e) => { const r = cv.getBoundingClientRect(); return !cv.hidden && be.hit((e.clientX - r.left) / S, (e.clientY - r.top) / S); };
    const pan = $("kb-panel");                  // cả bảng: giữa hàng trên và khung thẻ còn khe trống, bé đứng ở đó
    pan.addEventListener("click", (e) => { if (!(e.target.closest && e.target.closest("button")) && at(e)) { be.pet(); sound("boop"); } });
    pan.addEventListener("mousemove", (e) => { const h = at(e), st = h && be.ACT[be.state().act]; const c = h ? "pointer" : "", n = st ? st.ten : ""; if (pan.style.cursor !== c) { pan.style.cursor = c; } if (pan.title !== n) { pan.title = n; } });
    if (typeof ResizeObserver !== "undefined") { const ro = new ResizeObserver(layout); ro.observe(bar); ro.observe($("kb-counts")); ro.observe($("kb-pot-info")); [].forEach.call(bar.querySelectorAll("button"), (b) => ro.observe(b)); }
    window.addEventListener("kb-ui-change", sync); window.addEventListener("kb-relayout", layout); window.addEventListener("resize", layout);
    pins();
  }
  function sync() {
    if (!H) { return; }
    if (!open()) { if (timer) { clearInterval(timer); timer = 0; save(); } menu(false); return; }
    if (!be) { make1(); }
    be.still(calm()); layout();
    if (!timer) { last = Date.now(); lastTouch = last; timer = setInterval(frame, 1000 / FPS); }
    chip();
  }
  function frame() {
    const now = Date.now(), dt = Math.min(2, Math.max(0, (now - last) / 1000)); last = now;
    if (!open()) { sync(); return; }
    step(dt, now);
    if (!cv.hidden && !document.hidden) { be.flag(pomo.ph === "hoc" ? 1 - pomo.left / (pomo.set * 60) : -1); be.tick(Math.min(0.25, dt)); be.draw(); }
  }

  // ---- Giờ học. ph: off · hoc (đang học) · nghi (đang nghỉ) · doi (nghỉ xong, chờ chấm thẻ tiếp) ----
  // Giờ học chỉ trôi khi bảng ôn đang mở, trang đang hiện và ≤ 3 phút trước còn động tay; giờ nghỉ trôi theo đồng hồ thật.
  const dayKey = () => { const d = new Date(Date.now() - 4 * 3600e3); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  const fresh = (set) => ({ d: dayKey(), set: REST[set] ? +set : 25, ph: "off", left: 0, until: 0, pause: false, n: 0, b: [] });
  let pomo = fresh(25), work = null, savedAt = 0, chipText = "";
  const KINDS = ["tuyet", "cat", "thong", "bingo", "dao", "mai", "cam", "sach", "banh", "vien"];
  function load() {
    let v = null;
    try { v = JSON.parse((typeof GardenPrefs !== "undefined" && GardenPrefs.get(KEY)) || "null"); } catch (e) { v = null; }
    pomo = fresh(v && v.set);
    if (!v || typeof v !== "object" || v.d !== pomo.d) { return; }
    pomo.n = Math.max(0, Math.min(99, Math.floor(+v.n) || 0));
    pomo.b = Array.isArray(v.b) ? v.b.filter((k) => KINDS.indexOf(k) >= 0).slice(-3) : [];
    if (["hoc", "nghi", "doi"].indexOf(v.ph) < 0) { return; }
    pomo.ph = v.ph; pomo.pause = v.pause === true;
    pomo.left = Math.max(1, Math.min(pomo.set * 60, typeof v.left === "number" && v.left >= 0 ? v.left : pomo.set * 60));      // 1.39.1: 0 = đóng vườn ở giây cuối, không phải "chưa có"
    pomo.until = Math.min(Date.now() + REST[pomo.set] * 60e3, +v.until || 0);
  }
  function save() {
    savedAt = Date.now();
    if (typeof GardenPrefs !== "undefined") { GardenPrefs.set(KEY, JSON.stringify({ d: pomo.d, set: pomo.set, ph: pomo.ph, left: Math.round(pomo.left), until: Math.round(pomo.until), pause: pomo.pause, n: pomo.n, b: pomo.b })); }
  }
  function pins() {
    if (!be) { return; }
    work = null;
    const list = pomo.b.map((k) => be.K.thing(k, 0, 5));
    if (pomo.ph === "nghi") {                      // phần đã xếp tính theo giờ nghỉ đã trôi (mở lại vườn giữa giờ nghỉ)
      const total = REST[pomo.set] * 60, past = total - Math.max(0, (pomo.until - Date.now()) / 1000);
      work = be.K.thing(pomo.k || be.K.buildKind(envNow(), pomo.b), 0, Math.min(5, Math.floor(past / (total * 0.17)))); pomo.k = work.kind; list.push(work);
    }
    be.pin(list.slice(-3));
  }
  function newDay() { if (pomo.d !== dayKey()) { const s = pomo.set; if (pomo.ph === "off" || pomo.ph === "doi") { pomo = fresh(s); } else { pomo.d = dayKey(); pomo.n = 0; pomo.b = []; } pins(); save(); } }
  function begin(set) { newDay(); if (REST[set]) { pomo.set = +set; } pomo.ph = "hoc"; pomo.left = pomo.set * 60; pomo.pause = false; lastTouch = Date.now(); pins(); save(); chip(); }
  function rest(now, early) {                        // early: bấm "Nghỉ luôn" giữa giờ — nghỉ như thường, không tính là xong một giờ học
    if (!early) { pomo.n = Math.min(99, pomo.n + 1); }
    pomo.ph = "nghi"; pomo.until = now + REST[pomo.set] * 60e3; pomo.k = null; pins(); save();
    if (be) { be.cheer(); }
    sound("done"); note((early ? "" : "Xong giờ học. ") + "Nghỉ " + REST[pomo.set] + " phút nhé."); chip();
  }
  function restDone(quiet) {
    if (pomo.k) { pomo.b = pomo.b.concat([pomo.k]).slice(-3); }
    pomo.k = null; pomo.ph = "doi"; pins(); save();
    if (!quiet) { if (be) { be.cheer(); } sound("done"); note("Nghỉ xong rồi, học tiếp nhé."); }
    chip();
  }
  function stop() { pomo.ph = "off"; pomo.pause = false; pomo.k = null; pins(); save(); chip(); }
  const idle = (now) => now - lastTouch > IDLE * 1000;
  function step(dt, now) {
    if (pomo.ph === "hoc" && !pomo.pause && !document.hidden && !idle(now)) { pomo.left -= dt; if (pomo.left <= 0) { pomo.left = 0; rest(now); } }
    else if (pomo.ph === "nghi" && now >= pomo.until) { restDone(false); }
    if (pomo.ph === "nghi" && work && (be.still(calm()), cv.hidden || calm())) { const total = REST[pomo.set] * 60; work.p = Math.min(5, Math.floor((total - (pomo.until - now) / 1000) / (total * 0.17))); }
    if (pomo.ph !== "off" && now - savedAt > 60e3) { newDay(); save(); }
    chip();
  }
  const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  function chip() {
    const b = $("kb-pomo"); if (!b) { return; }
    const now = Date.now(), ph = pomo.ph, wait = ph === "hoc" && (pomo.pause || idle(now));
    const t = ph === "off" ? "Giờ học" : ph === "hoc" ? mmss(pomo.left) : ph === "nghi" ? mmss((pomo.until - now) / 1000) : "Nghỉ xong";
    const s = ph === "off" ? (pomo.n ? "Hôm nay " + pomo.n : pomo.set + " phút") : ph === "hoc" ? (pomo.pause ? "Tạm dừng" : wait ? "Chờ bạn" : "Giờ học " + (pomo.n + 1)) : ph === "nghi" ? "Nghỉ" : "Học tiếp";
    if (t + "|" + s === chipText) { return; }
    chipText = t + "|" + s;
    b.querySelector("b").textContent = t; b.querySelector("span").textContent = s;
    b.setAttribute("data-ph", wait ? "cho" : ph);
  }
  function menu(want) {
    const m = $("kb-pomo-menu"), b = $("kb-pomo"); if (!m || !b) { return; }
    want = want === undefined ? m.hidden : want;
    if (want === !m.hidden) { return; }
    m.hidden = !want; b.setAttribute("aria-expanded", want ? "true" : "false");
    if (!want) { return; }
    m.textContent = "";
    const add = (text, sub, fn) => { const q = document.createElement("button"); q.type = "button"; q.className = "kb-btn kb-btn-small kb-pomo-item"; q.appendChild(document.createElement("b")).textContent = text; if (sub) { q.appendChild(document.createElement("span")).textContent = sub; } q.addEventListener("mousedown", (e) => e.preventDefault()); q.addEventListener("click", (e) => { e.stopPropagation(); menu(false); fn(); }); m.appendChild(q); };
    const say = (t) => { const p = document.createElement("div"); p.className = "kb-pomo-say"; p.textContent = t; m.appendChild(p); };
    if (pomo.ph === "off") {
      [25, 15, 45].forEach((s) => add("Học " + s + " phút", "nghỉ " + REST[s] + " phút", () => begin(s)));
    } else {
      if (pomo.ph === "hoc") { add(pomo.pause ? "Chạy tiếp" : "Tạm dừng", "", () => { pomo.pause = !pomo.pause; lastTouch = Date.now(); save(); chip(); }); add("Nghỉ luôn", "", () => rest(Date.now(), true)); }
      if (pomo.ph === "nghi") { add("Học tiếp luôn", "", () => { restDone(true); begin(pomo.set); }); }
      if (pomo.ph === "doi") { add("Vào giờ học", "", () => begin(pomo.set)); }
      add("Tắt đồng hồ", "", stop);
    }
    say((pomo.n ? "Hôm nay xong " + pomo.n + " giờ học. " : "") + "Đồng hồ không chặn thẻ nào, không tính xu.");
  }
  function touch() { lastTouch = Date.now(); }
  function init(helpers) {
    H = helpers; load();
    const b = $("kb-pomo"); if (!b) { return; }
    b.addEventListener("mousedown", (e) => e.preventDefault());
    b.addEventListener("click", (e) => { e.stopPropagation(); touch(); menu(); });
    document.addEventListener("click", (e) => { const m = $("kb-pomo-menu"); if (m && !m.hidden && !m.contains(e.target)) { menu(false); } });
    document.addEventListener("keydown", (e) => {
      touch();
      if (e.key !== "Escape") { return; }
      const m = $("kb-pomo-menu");
      if (m && !m.hidden) { e.preventDefault(); e.stopImmediatePropagation(); window.__kbEscUsed = true; menu(false); }      // một Esc một lớp (1.35.5)
    }, true);
    ["mousemove", "wheel"].forEach((n) => document.addEventListener(n, touch, { passive: true }));
    window.addEventListener("pagehide", () => { if (pomo.ph !== "off") { save(); } });
    chip();
  }

  return { make: make, pack: (fn) => { packs.push(fn); }, EY: EY,
    init: init, sync: sync, touch: touch, closeMenu: () => menu(false),
    rate: (ease) => { touch(); if (pomo.ph === "doi") { begin(pomo.set); } if (be && !cv.hidden) { be.grade(ease); } },
    done: () => { sync(); if (be && !cv.hidden) { be.cheer(); } },
    // cho test
    _be: () => be, _pomo: () => pomo, _step: (dt, now) => step(dt, now === undefined ? Date.now() : now), _layout: layout, _begin: begin, _stop: stop, _load: load, _idle: (ms) => { lastTouch = Date.now() - ms; } };
})();
