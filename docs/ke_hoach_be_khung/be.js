/* Bản mẫu (01/01/2027, chưa vào add-on): bé StackChan ngồi trên mép khung thẻ lúc ôn / giờ học pomodoro.
   Vẽ bằng ô vuông như sinh hoạt của StackChan (life.js), tay chân cử động từng khung nên không dùng hình vẽ sẵn.
   Be.make(canvas, opts) → {play(tên), grade(1–4), pomo(…), tick(giây), draw()} — mọi thứ tính theo tick(dt) để quay được từng khung hình. */
var Be = (function () {
  "use strict";
  const P = { k: "#1b1b2f", s: "#e8e8f0", S: "#b8b8c8", n: "#111122", w: "#ffffff", p: "#ff7fa0", a: "#8a8fa8", d: "#3d8bff", l: "#8fd3ff", y: "#ffd23f", o: "#ff9f1c",
    r: "#ff4f6d", R: "#c21f3a", g: "#3ccb5e", G: "#2e8b3a", b: "#a0603a", B: "#6b3b1f", t: "#e2a46a", c: "#fff2b3", m: "#9aa0b5", i: "#dbe9f7", I: "#7f97b8" };
  const CAT_PAL = {"k": "#1b1b2f", "g": "#3ccb5e", "G": "#2e8b3a", "f": "#b8e05a", "b": "#8a4a22", "B": "#5a3010", "y": "#ffd23f", "Y": "#e9a800", "o": "#ff9f1c", "O": "#d9620a", "p": "#ff7fa0", "P": "#ffc4d6", "r": "#ff4f6d", "w": "#ffffff", "c": "#fff2b3", "t": "#e2a46a", "s": "#d4d4e0"};
  const CAT = { walk0: ["................", "...........k.k..", "k.........ktktk.", "tk.......ktttttk", "ktk...kkkktttttk", "ktkkkktttktktktk", ".ktttBtBtBtttttk", "..ktttttttttptk.", "..ktttttttttkk..", "..ktttttttttk...", "...ktkttttkk....", "....ktkkkktk....", ".....k....k....."],
      walk1: ["................", "...........k.k..", "k.........ktktk.", "tk.......ktttttk", "ktk...kkkktttttk", "ktkkkktttktktktk", ".ktttBtBtBtttttk", "..ktttttttttptk.", "..ktttttttttkk..", "..ktttttttttk...", "..ktkktttktk....", "..ktk.kkk.ktk...", "...k.......k...."],
      sit: [".......k....k...", "......ktkkkktk..", ".......kttttk...", ".......kttttk...", "......ktkttktk..", ".....kkttttttk..", "....ktttttptk...", "...ktBtttttk....", ".k.ktttBttk.....", "ktkktBttttk.....", ".ktkttttttk.....", ".ktkttttttk.....", "..ktkttctck....."],
      sleep: ["................", "................", "................", "................", "..........k.....", ".........ktk.k..", ".....kkkkkkkktk.", "...kkBtBtBttttk.", "..kttttttttttttk", ".ktttttttttBtBtk", ".kttttttttttttk.", ".ktttttttttttk..", "..kktttttttkk..."] };
  const EY = 27, BELOW = 6;                        // mép khung ở hàng 27; 6 hàng dưới mép cho chân đung đưa
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (u) => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
  const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  function make(cv, opts) {
    opts = opts || {};
    const ctx = cv.getContext("2d");
    let W = 0, seed = opts.seed || 7, T = 0;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const a = { x: 30, dir: 1, act: null, t: 0, data: null, react: null, rt: 0 };
    let parts = [], men = [], snowing = 0, snow = [], last = "", auto = opts.auto !== false, pomo = null, want = [];

    function size(w) { W = Math.max(60, Math.round(w)); cv.width = W; cv.height = EY + BELOW; snow = new Array(W).fill(0); a.x = clamp(a.x, 12, W - 12); men = men.filter((m) => m.x < W - 6); }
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
          px(cx + x, cy + y, 1, 1, d > r - 0.7 ? edge : (y > r * 0.35 ? low : fill));
        }
      }
    }
    // ---- bé ----
    // o: face, lx (−1…1 mắt nhìn ngang), ly, hx / hy (đầu lệch), la / ra ([dx, dy] bàn tay so với vai), legs, ph (pha chân), sq (nhún)
    function bot(cx, base, o) {
      cx = Math.round(cx); base = Math.round(base);
      const sit = o.legs === "dangle", stand = !sit && o.legs !== "none";
      const bodyB = base - (stand ? 2 : 0), sq = o.sq ? 1 : 0, bt = bodyB - 4 + sq;
      const hx = cx - 7 + Math.round(o.hx || 0), hy = bt - 10 + Math.round(o.hy || 0) + (o.ly < 0 && !o.hy ? -1 : 0);
      // chân
      if (stand) {
        const ph = o.legs === "walk" ? Math.floor(o.ph || 0) % 4 : -1;
        const foot = (x, up) => { px(x, base - 2 - up, 4, 2, "k"); px(x + 1, base - 2 - up, 2, 1, "S"); };
        if (ph < 0) { foot(cx - 4, 0); foot(cx, 0); }
        else { foot(cx - 4 + [1, 0, -1, 0][ph] * (o.dir || 1), ph === 1 ? 1 : 0); foot(cx + [-1, 0, 1, 0][ph] * (o.dir || 1), ph === 3 ? 1 : 0); }
      }
      // tay sau lưng trước, thân, đầu, tay trước
      const arm = (sx, v) => { const hx2 = sx + v[0], hy2 = bt + 1 + v[1]; line(sx, bt + 1, hx2, hy2, "a"); px(hx2, hy2, 1, 1, "k"); return [hx2, hy2]; };
      px(cx - 4, bt, 8, 4 - sq, "k"); px(cx - 3, bt, 6, 2, "s"); px(cx - 3, bt + 2, 6, 1 - sq || 1, "S");
      if (sit) {
        const sw = (p) => Math.round(Math.sin(p) * 1.3);
        const k1 = sw(o.ph || 0), k2 = sw((o.ph || 0) + 2.2);
        [[cx - 3, k1], [cx + 1, k2]].forEach(([x, k]) => { px(x, base, 2, 1, "k"); px(x + Math.sign(k) * (Math.abs(k) > 0 ? 1 : 0), base + 1, 2, 1, "k"); px(x + k, base + 2, 3, 1, "k"); px(x + k, base + 3, 3, 1, "S"); });
      }
      const L = arm(cx - 5, o.la || [0, 2]), R = arm(cx + 4, o.ra || [0, 2]);
      // đầu hộp 14 × 10
      px(hx + 1, hy, 12, 10, "k"); px(hx, hy + 1, 14, 8, "k"); px(hx + 1, hy + 1, 12, 7, "s"); px(hx + 1, hy + 8, 12, 1, "S"); px(hx + 2, hy + 2, 10, 6, "n");
      face(hx + 2, hy + 2, o);
      // khăn quàng (mùa đông)
      if (o.scarf !== false) { px(cx - 4, bt - (o.hy > 0 ? 0 : 0), 8, 1, "r"); px(cx + 2, bt + 1, 2, 2, "r"); px(cx + 2, bt + 3, 2, 1, "R"); }
      return { L: L, R: R, hx: hx, hy: hy, bt: bt };
    }
    function face(x, y, o) {
      const f = o.face || "idle", lx = Math.round(o.lx || 0), ly = Math.max(0, Math.round(o.ly || 0));
      const dot = (i, j, w, h, c) => px(x + i, y + j, w, h, c || "w");
      if (f === "blink") { dot(2, 2, 2, 1); dot(6, 2, 2, 1); dot(4, 4, 2, 1); }
      else if (f === "sleep") { dot(1, 2, 3, 1); dot(6, 2, 3, 1); dot(4, 4, 2, 1); }
      else if (f === "happy") { [[1, 2], [2, 1], [3, 2], [6, 2], [7, 1], [8, 2]].forEach(([i, j]) => dot(i, j, 1, 1)); dot(4, 4, 2, 1); dot(0, 3, 1, 1, "p"); dot(9, 3, 1, 1, "p"); }
      else if (f === "grin") { [[1, 2], [2, 1], [3, 2], [6, 2], [7, 1], [8, 2]].forEach(([i, j]) => dot(i, j, 1, 1)); dot(3, 3, 4, 2, "r"); dot(3, 3, 4, 1); }
      else if (f === "o") { dot(2 + lx, 1 + ly, 2, 2); dot(6 + lx, 1 + ly, 2, 2); dot(4 + lx, 4, 2, 2); }
      else if (f === "push") { [[1, 1], [2, 2], [1, 3], [8, 1], [7, 2], [8, 3]].forEach(([i, j]) => dot(i, j, 1, 1)); dot(4, 4, 2, 1); }
      else if (f === "fight") { dot(1, 1, 1, 1); dot(2, 2, 2, 2); dot(8, 1, 1, 1); dot(6, 2, 2, 2); dot(4, 4, 2, 1); }
      else { dot(2 + lx, 1 + ly, 2, 2); dot(6 + lx, 1 + ly, 2, 2); dot(4 + Math.sign(lx), 4, 2, 1); }
    }
    // ---- hạt nhỏ ----
    function puff(kind, x, y, n) {
      for (let i = 0; i < n; i++) {
        const s = { k: kind, x: x + (rnd() - 0.5) * 8, y: y, vx: (rnd() - 0.5) * 16, vy: -8 - rnd() * 14, life: 0.9 + rnd() * 0.5, t: 0 };
        if (kind === "heart") { s.vx *= 0.3; s.vy = -7 - rnd() * 4; s.life = 1.3; }
        if (kind === "z") { s.vx = 3; s.vy = -5; s.life = 1.8; s.x = x; }
        if (kind === "sweat") { s.vx = -6 * a.dir; s.vy = -6; }
        if (kind === "star" || kind === "conf") { const d = i % 2 ? 1 : -1; s.x = x + d * (8 + rnd() * 3); s.vx = d * (6 + rnd() * 14); s.y = y + rnd() * 5; }
        if (kind === "snow") { s.vx *= 0.7; s.vy = -6 - rnd() * 6; s.life = 0.5; }
        parts.push(s);
      }
    }
    function drawPart(s) {
      const x = Math.round(s.x), y = Math.round(s.y);
      if (s.k === "heart") { px(x - 1, y, 1, 1, "r"); px(x + 1, y, 1, 1, "r"); px(x - 1, y + 1, 3, 1, "r"); px(x, y + 2, 1, 1, "r"); }
      else if (s.k === "z") { const b = s.t > 0.7 ? 1 : 0; px(x, y, 3 + b, 1, "I"); line(x + 2 + b, y + 1, x, y + 2 + b, "I"); px(x, y + 3 + b, 3 + b, 1, "I"); }
      else if (s.k === "star") { const c = s.t % 0.3 < 0.15 ? "y" : "o"; px(x, y - 1, 1, 3, c); px(x - 1, y, 3, 1, c); }
      else if (s.k === "sweat") { px(x, y, 1, 2, "d"); }
      else if (s.k === "snow") { px(x, y, 1, 1, "w"); px(x, y + 1, 1, 1, "i"); }
      else if (s.k === "conf") { px(x, y, 1, 1 + (s.t * 9 | 0) % 2, ["r", "y", "g", "d", "p"][Math.floor(Math.abs(s.vx * 7)) % 5]); }
    }
    // ---- người tuyết ----
    function snowman(m, now) {
      const b = m.pop > 0 ? Math.round(Math.sin(m.pop * 9) * 1.2) : 0, x = Math.round(m.x), p = m.p, base = EY;
      disc(x, base - m.r1 + 0.2, m.r1, "w", "I", "i");
      if (p < 1) { return; }
      const hy = Math.round(base - m.r1 * 2 - m.r2 + 2) - b;
      if (p >= 4) { line(x - m.r1, base - m.r1 - 1, x - m.r1 - 4, base - m.r1 - 4 - b, "B"); line(x + m.r1, base - m.r1 - 1, x + m.r1 + 4, base - m.r1 - 4 - b, "B"); }
      disc(x, hy, m.r2, "w", "I", "i");
      if (p >= 2) { const wink = (now + m.x) % 3.4 < 0.15; px(x - 2, hy - 1, 1, wink ? 1 : 2, "k"); px(x + 1, hy - 1, 1, wink ? 1 : 2, "k"); }
      if (p >= 3) { px(x, hy + 1, 3, 1, "o"); }
      if (p >= 4) { px(x, base - m.r1 - 1, 1, 1, "k"); px(x, base - m.r1 + 2, 1, 1, "k"); }
      if (p >= 5) { px(x - 3, hy + 3, 7, 1, "G"); px(x + 2, hy + 4, 2, 3, "g"); px(x - 3, hy - 4, 7, 1, "d"); px(x - 2, hy - 7, 5, 3, "d"); px(x - 2, hy - 5, 5, 1, "l"); }
    }
    function dropSnow(x, v) { for (let i = 0; i < W; i++) { if (Math.abs(i - x) <= 2) { snow[i] = Math.min(snow[i], v); } } }

    // ---- các việc: at(t, d) → {x, lift, dir, o (dáng), front(vẽ trước bé), back(vẽ sau bé)}; dur giây ----
    const sitO = (t, more) => Object.assign({ legs: "dangle", ph: t * 3.4, face: (t % 3.1) < 0.14 ? "blink" : "idle", la: [-1, 2], ra: [1, 2], hy: 0 }, more || {});
    const walkO = (t, dir, more) => Object.assign({ legs: "walk", ph: t * 8, dir: dir, lx: dir, la: [Math.round(Math.sin(t * 12)), 2], ra: [-Math.round(Math.sin(t * 12)), 2], hy: Math.floor(t * 8) % 2 ? 0 : -1 + 1, face: "idle" }, more || {});
    const ACT = {
      ngoi: { ten: "Ngồi đung đưa chân", dur: 7, at: (t, d) => {
        const look = t < 2 ? 0 : t < 3.4 ? -1 : t < 5 ? 1 : 0;
        return { x: d.x, o: sitO(t, { lx: look, hx: look * 0.6, face: t > 5.2 && t < 6.4 ? "happy" : (t % 3.1) < 0.14 ? "blink" : "idle" }) }; } },
      di: { ten: "Đi dọc mép", init: (d) => { const far = a.x < W / 2; d.to = clamp(far ? a.x + 34 + rnd() * W * 0.3 : a.x - 34 - rnd() * W * 0.3, 14, W - 14); d.dur = Math.abs(d.to - d.x) / 17 + 0.5; },
        at: (t, d) => { const u = span(t, 0.2, d.dur - 0.3), dir = d.to > d.x ? 1 : -1, x = d.x + (d.to - d.x) * u; return { x: x, dir: dir, o: u > 0 && u < 1 ? walkO(t, dir) : { legs: "stand", lx: dir } }; } },
      lo: { ten: "Trốn rồi ló đầu", dur: 6.4, at: (t, d) => {
        // nhảy xuống sau khung → hai bàn tay bám mép → ló mắt → trèo lên
        const jump = span(t, 0.2, 0.9), y = t < 0.2 ? 0 : t < 0.9 ? -Math.sin(jump * 3.1) * 5 + jump * jump * 22 : 0;
        if (t < 0.9) { return { x: d.x, lift: -y, clip: true, o: { legs: "stand", face: t < 0.5 ? "happy" : "o", la: [-2, -1], ra: [2, -1] } }; }
        const nx = d.x + d.side * 20;
        const up = t < 1.9 ? 0 : t < 2.5 ? ease(span(t, 1.9, 2.5)) * 6 : t < 3.4 ? 6 : t < 3.6 ? 6 - span(t, 3.4, 3.6) * 6 : t < 4.1 ? 0 : t < 4.4 ? span(t, 4.1, 4.4) * 9 : t < 5.1 ? 9 : 9 + ease(span(t, 5.1, 5.6)) * 7;
        const look = t > 2.5 && t < 3.0 ? -1 : t >= 3.0 && t < 3.4 ? 1 : 0;
        return { x: nx, lift: up - 16, clip: t < 5.55, hands: t > 1.4 && t < 5.2, o: { legs: "stand", face: t > 4.4 ? "grin" : "idle", lx: look, la: [-1, t > 5.5 ? -2 : 1], ra: [1, t > 5.5 ? -2 : 1] } }; },
        init: (d) => { d.side = a.x > W / 2 ? -1 : 1; } },
      ngu: { ten: "Ngủ gật", dur: 9, at: (t, d) => {
        const deep = t < 1.2 ? 0 : t < 7 ? 1 : 0, nod = deep ? Math.floor((t % 2.4) / 0.8) : 0;
        if (deep && Math.floor(t * 1.1) !== d.z) { d.z = Math.floor(t * 1.1); puff("z", d.x + 7, EY - 15, 1); }
        if (t > 7 && !d.wake) { d.wake = 1; puff("star", d.x, EY - 17, 2); }
        if (t < 1.2) { return { x: d.x, o: sitO(t * 0.5, { face: t > 0.6 ? "blink" : "idle", hy: t > 0.6 ? 1 : 0 }) }; }
        if (t < 7) { return { x: d.x, o: sitO(0, { face: "sleep", hy: nod > 0 ? 1 : 0, hx: nod, ph: 0, la: [0, 2], ra: [0, 2] }), bubble: 1 + Math.abs(Math.sin(t * 1.6)) * 2 }; }
        return { x: d.x, lift: t < 7.25 ? 3 : 0, o: sitO(t, { face: t < 7.9 ? "o" : "happy", la: t < 7.6 ? [-3, -2] : [-1, 2], ra: t < 7.6 ? [3, -2] : t < 8.6 ? [1, -3] : [1, 2] }) }; } },
      doc: { ten: "Đọc sách", dur: 8, at: (t, d) => {
        const flip = t % 2.2, turn = flip < 0.25;
        return { x: d.x, o: sitO(t * 0.6, { face: t > 6.4 ? "happy" : (t % 3) < 0.13 ? "blink" : "idle", ly: 1, lx: Math.floor(t * 1.4) % 3 - 1, la: [1, 2], ra: [-1, turn ? 0 : 2] }),
          front: () => { const y = EY - 4, x = Math.round(d.x); px(x - 5, y, 10, 4, "R"); px(x - 4, y, 4, 3, "w"); px(x, y, 4, 3, "w"); px(x - 3, y + 1, 2, 1, "m"); px(x + 1, y + 1, 2, 1, "m"); if (turn) { px(x - 1 + (flip < 0.12 ? 1 : -1), y - 2, 1, 4, "w"); } } }; } },
      tra: { ten: "Uống trà", dur: 6.5, at: (t, d) => {
        const sip = t % 3 > 1.2 && t % 3 < 2.2;
        return { x: d.x, o: sitO(t * 0.7, { face: sip ? "sleep" : t % 3 >= 2.2 ? "happy" : "idle", hy: sip ? -1 : 0, ra: sip ? [1, -3] : [2, 1] }),
          hand: (h) => { const c = h[0] + (sip ? -2 : -1); px(c, h[1] - 3, 5, 4, "B"); px(c + 1, h[1] - 2, 3, 2, "b"); px(c + 1, h[1] - 3, 3, 1, "g"); px(c + 1, h[1] + 1, 3, 1, "B"); if (!sip) { const k = Math.floor(t * 4) % 3; px(h[0] + 1 + (k % 2), h[1] - 5 - k, 1, 1, "I"); } } }; } },
      meo: { ten: "Mèo ghé chơi", dur: 10, init: (d) => { d.from = d.x > W / 2 ? 1 : -1; },
        at: (t, d) => {
          const edge = d.from > 0 ? W + 12 : -12, stop = d.x + d.from * 17, go = span(t, 0, 2.6), back = span(t, 7.4, 10);
          const cx = t < 7.4 ? edge + (stop - edge) * go : stop + (edge - stop) * back;
          const pose = t < 2.6 || t > 7.4 ? "walk" + (Math.floor(t * 6) % 2) : t > 4 && t < 7 ? "sit" : "sit";
          if (t > 3.4 && t < 6.8 && Math.floor(t * 1.5) !== d.h) { d.h = Math.floor(t * 1.5); puff("heart", cx, EY - 14, 1); }
          const pet = t > 3.2 && t < 6.9, hand = pet ? [d.from * 4, Math.floor(t * 4) % 2 ? 0 : -1] : t >= 7.4 ? [d.from * 2, Math.floor(t * 5) % 2 ? -4 : -3] : [d.from, 2];
          const o = sitO(t, { lx: d.from, hx: d.from * 0.6, face: pet || t > 7.4 ? "happy" : "idle" });
          o[d.from > 0 ? "ra" : "la"] = hand;
          const faceLeft = t < 7.4 ? d.from > 0 : d.from < 0;
          return { x: d.x, o: o, back: () => sprite(CAT[pose], cx, EY, faceLeft, CAT_PAL) }; } },
      tuyet: { ten: "Đắp người tuyết", dur: 18.5, init: (d) => { const room = 46; d.x0 = clamp(a.x - 20, 14, W - room - 18); d.man = { x: d.x0 + 40, r1: 2, r2: 1.5, p: 0, pop: 0, live: 1 }; d.m = 0; if (men.length > 2) { men.shift(); } while (men.some((m) => Math.abs(m.x - d.man.x) < 22)) { const i = men.findIndex((m) => Math.abs(m.x - d.man.x) < 22); men.splice(i, 1); } },
        at: (t, d) => {
          const X = d.man.x, M = d.man, hit = (k, fn) => { if (d.m < k) { d.m = k; fn(); } };
          const ball = (bx, r, roll) => { const y = EY - r; disc(bx, y, r, "w", "I", "i"); const q = roll * 1.6; if (r > 1.8) { px(bx + Math.cos(q) * r * 0.45, y + Math.sin(q) * r * 0.45, 1, 1, "I"); px(bx - Math.cos(q) * r * 0.45, y - Math.sin(q) * r * 0.45, 1, 1, "I"); } };
          snowing = t < 15 ? 1 : 0;
          if (t < 1.1) { const u = span(t, 0, 1.1); const x = d.x + (d.x0 - d.x) * u, far = Math.abs(d.x0 - d.x) > 2, dir = d.x0 >= d.x ? 1 : -1; return { x: x, dir: dir, o: far ? walkO(t * 1.5, dir) : { legs: "stand", face: "o", ly: -1 } }; }
          if (t < 2.4) { return { x: d.x0, o: { legs: "stand", face: "o", ly: -1, hy: 0, la: [-2, 1], ra: [3, -2 + Math.round(Math.sin(t * 7))] } }; }
          if (t < 3.3) { const r = 1 + span(t, 2.4, 3.3); return { x: d.x0, o: { legs: "stand", sq: 1, hy: 1, face: "idle", ly: 1, lx: 1, ra: [3, 2], la: [1, 2] }, front: () => ball(d.x0 + 9, r, t * 3) }; }
          if (t < 6.9) {                                  // lăn quả to
            const u = span(t, 3.3, 6.9), r = 2 + u * 3.4, bx = d.x0 + 9 + (X - d.x0 - 9) * u; dropSnow(bx - 2, 0); M.r1 = r;
            if (Math.floor(t * 5) !== d.pf) { d.pf = Math.floor(t * 5); puff("snow", bx - r, EY - 1, 1); }
            return { x: bx - r - 7, o: walkO(t * 0.9, 1, { face: u > 0.45 ? "push" : "idle", la: [4, 1], ra: [3, 1], hx: 1 }), front: () => ball(bx, r, (bx - d.x0) / r) };
          }
          const S1 = X - M.r1 - 7;
          if (t < 7.9) { hit(1, () => puff("sweat", S1 - 4, EY - 14, 2)); return { x: S1, o: { legs: "stand", face: "sleep", ra: [0, -4 + Math.round(Math.sin(t * 9))], la: [-1, 2] }, back: () => ball(X, M.r1, 3) }; }
          if (t < 8.9) { const u = span(t, 7.9, 8.9); return { x: S1 - 20 * u, dir: -1, o: walkO(t, -1), back: () => ball(X, M.r1, 3) }; }
          if (t < 11) {                                   // quả nhỏ
            const u = span(t, 8.9, 11), r = 1.5 + u * 2, x = S1 - 20 + 16 * u; dropSnow(x + 9, 0); M.r2 = r;
            return { x: x, o: walkO(t * 0.9, 1, { face: "idle", la: [4, 1], ra: [3, 2], hx: 1 }), back: () => ball(X, M.r1, 3), front: () => { ball(x + 7 + r, r, x / r); } };
          }
          if (t < 12.6) {                                 // nâng qua đầu, nhảy đặt lên
            const up = ease(span(t, 11, 11.6)), hop = span(t, 11.9, 12.5), x = S1 - 4 + 2 * ease(span(t, 11.6, 11.9)), L = Math.sin(hop * 3.14) * 7;
            const hx = x + 10 * (1 - up), hy = EY - M.r2 - up * 16 - L, tx = X, ty = EY - M.r1 * 2 - M.r2 + 2, go = ease(span(t, 12.15, 12.5));
            return { x: x, lift: L, o: { legs: "stand", sq: t < 11.3 || (t > 11.7 && t < 11.9) ? 1 : 0, face: "push", la: up > 0.4 ? [0, -5] : [4, 1], ra: up > 0.4 ? [0, -5] : [3, 1] },
              back: () => ball(X, M.r1, 3), front: () => { const bx = hx + (tx - hx) * go, by = hy + (ty - hy) * go - Math.sin(go * 3.14) * 3; disc(bx, by, M.r2, "w", "I", "i"); } };
          }
          hit(2, () => { M.p = 1; M.pop = 0.5; men.push(M); puff("snow", X, EY - 12, 5); });
          if (t < 13.3) { return { x: S1, o: { legs: "stand", face: "happy", lx: 1, la: [-1, 2], ra: [1, 2] } }; }
          if (t < 14.1) { if (t > 13.7) { hit(3, () => { M.p = 2; M.pop = 0.25; }); } return { x: S1 + 1, lift: 2, o: { legs: "stand", lx: 1, ly: -1, ra: [4, t > 13.6 && t < 13.9 ? -4 : -2] } }; }
          if (t < 15) { if (t > 14.6) { hit(4, () => { M.p = 3; M.pop = 0.25; }); } return { x: S1 + 1, lift: 2, o: { legs: "stand", lx: 1, ly: -1, face: "idle", ra: [4, t > 14.5 && t < 14.8 ? -4 : -2] }, hand: t < 14.6 ? (h) => px(h[0], h[1], 3, 1, "o") : null }; }
          if (t < 16.4) { if (t > 15.4) { hit(5, () => { M.p = 4; M.pop = 0.3; }); } const j = span(t, 15.7, 16.2); if (t > 16) { hit(6, () => { M.p = 5; M.pop = 0.5; puff("star", X, EY - 20, 3); }); }
            return { x: S1, lift: Math.sin(j * 3.14) * 7, o: { legs: "stand", lx: 1, ly: -1, face: j > 0 && j < 1 ? "push" : "idle", la: [1, -3], ra: [3, j > 0 ? -5 : -2] }, hand: t < 16 && t > 15.5 ? (h) => { px(h[0] - 1, h[1] - 3, 5, 3, "d"); px(h[0] - 2, h[1], 7, 1, "d"); } : null }; }
          hit(7, () => puff("heart", X - 6, EY - 17, 3));
          const j = Math.abs(Math.sin((t - 16.4) * 5.2)) * 4 * (t < 17.9 ? 1 : 0); if (j > 3.6) { M.pop = Math.max(M.pop, 0.2); }
          return { x: S1 - 3, lift: j, o: { legs: "stand", face: "grin", lx: 1, la: [-2, -3], ra: [2, -3] } };
        }, end: (d) => { snowing = 0; } }
    };
    // phản ứng khi chấm thẻ: chỉ đổi dáng (≤ 1 giây), việc đang làm đứng chờ rồi làm tiếp
    const REACT = {
      1: [{ dur: 1.15, at: (t) => ({ lift: t > 0.45 && t < 0.7 ? 1 : 0, o: { face: t < 0.3 ? "o" : "fight", la: t < 0.3 ? [-2, -1] : [-2, -2], ra: t < 0.3 ? [2, -1] : [2, Math.floor(t * 9) % 2 ? -4 : -2] } }) }],
      2: [{ dur: 0.95, at: (t) => ({ o: { face: t < 0.5 ? "idle" : "happy", ly: t < 0.5 ? -1 : 0, hy: t > 0.5 && Math.floor(t * 9) % 2 ? 1 : 0, ra: t < 0.5 ? [-1, -2] : [1, 2] } }) }],
      3: [{ dur: 0.85, fx: "star", at: (t) => ({ lift: Math.sin(span(t, 0.08, 0.6) * 3.14) * 6, o: { sq: t < 0.08 || t > 0.62 ? 1 : 0, face: "happy", la: [-2, -3], ra: [2, -3] } }) },
          { dur: 0.95, at: (t) => { const k = Math.floor(t * 9) % 2; return { o: { face: "happy", la: [k ? 4 : 1, 0], ra: [k ? -3 : 0, 0] } }; } },
          { dur: 0.9, fx: "heart", at: (t) => ({ o: { face: "grin", hx: Math.round(Math.sin(t * 14)), la: [-2, -1 - Math.floor(t * 8) % 2 * 2], ra: [2, -3 + Math.floor(t * 8) % 2 * 2] } }) }],
      4: [{ dur: 1, fx: "conf", spin: true, at: (t) => ({ lift: Math.sin(span(t, 0.05, 0.8) * 3.14) * 9, rot: span(t, 0.1, 0.75), o: { face: "grin", la: [-2, -2], ra: [2, -2] } }) }]
    };
    let rn = 0;
    function sprite(rows, cx, base, flip, pal) {
      const w = rows[0].length;
      rows.forEach((r, j) => { for (let i = 0; i < w; i++) { const c = r[i]; if (c !== ".") { ctx.fillStyle = pal[c] || "#000"; ctx.fillRect(Math.round(cx - w / 2) + (flip ? w - 1 - i : i), base - rows.length + j, 1, 1); } } });
    }
    function start(name) {
      const A = ACT[name]; if (a.act && ACT[a.act].end) { ACT[a.act].end(a.data); }
      a.act = name; a.t = 0; a.data = { x: a.x }; if (A.init) { A.init(a.data); }
      last = name; if (opts.onact) { opts.onact(name, A.ten); }
    }
    function next() {
      if (want.length) { start(want.shift()); return; }
      if (!auto) { start("ngoi"); return; }
      if (last !== "ngoi" && last !== "di") { start("ngoi"); return; }
      const bag = last === "di" ? ["ngoi", "doc", "tra", "ngu", "meo", "lo", "tuyet"] : ["di", "di", "doc", "tra", "ngu", "meo", "lo", "tuyet"];
      start(bag[Math.floor(rnd() * bag.length)]);
    }
    function tick(dt) {
      T += dt;
      if (a.react) { a.rt += dt; if (a.rt >= a.react.dur) { a.react = null; } }
      else { a.t += dt; if (!flow && (!a.act || a.t >= (a.data.dur || ACT[a.act].dur))) { next(); } }
      men.forEach((m) => { m.pop = Math.max(0, m.pop - dt); });
      if (snowing && rnd() < dt * W * 0.16) { parts.push({ k: "flake", x: rnd() * W, y: -2, vx: 0, vy: 9 + rnd() * 6, life: 9, t: rnd() * 6 }); }
      parts = parts.filter((s) => {
        s.t += dt; s.life -= dt; s.y += s.vy * dt;
        if (s.k === "flake") { s.x += Math.sin(s.t * 2) * 5 * dt; if (s.y >= EY - 1) { const i = clamp(Math.round(s.x), 0, W - 1); snow[i] = Math.min(2, snow[i] + 0.5); return false; } return true; }
        s.x += s.vx * dt; if (s.k !== "heart" && s.k !== "z") { s.vy += 42 * dt; }
        return s.life > 0 && s.y < EY;
      });
      if (!snowing) { for (let i = 0; i < W; i++) { if (snow[i] > 0) { snow[i] = Math.max(0, snow[i] - dt * 0.05); } } }
      if (flow) { runFlow(dt); }
    }
    function draw() {
      ctx.clearRect(0, 0, W, EY + BELOW);
      if (!a.act) { next(); }
      const f = ACT[a.act].at(a.t, a.data);
      a.x = f.x; if (f.dir) { a.dir = f.dir; }
      for (let i = 0; i < W; i++) { const h = snow[i] >= 1.5 ? 2 : snow[i] >= 0.5 ? 1 : 0; if (h) { px(i, EY - h, 1, h, "w"); if (i % 3 === 0) { px(i, EY - 1, 1, 1, "i"); } } }
      parts.forEach((s) => { if (s.k === "flake") { px(s.x, s.y, 1, 1, "w"); } });
      if (pomo) { drawPomo(); }
      men.forEach((m) => snowman(m, T));
      if (f.back) { f.back(); }
      let o = Object.assign({ dir: a.dir }, f.o), lift = f.lift || 0, rot = 0;
      if (a.react) {
        const r = a.react.at(a.rt); lift = Math.max(0, lift) + (r.lift || 0); rot = r.rot || 0; o = Object.assign({}, o, r.o);
        if (o.legs === "dangle" && lift > 1) { o.legs = "stand"; } if (o.legs === "walk") { o.legs = "stand"; }
      }
      ctx.save();
      if (f.clip) { ctx.beginPath(); ctx.rect(0, 0, W, EY); ctx.clip(); }
      if (rot > 0 && rot < 1) { const c = [Math.round(f.x), Math.round(EY - lift - 8)]; ctx.translate(c[0], c[1]); ctx.rotate(Math.round(rot * 4) / 4 * 2 * Math.PI * a.dir); ctx.translate(-c[0], -c[1]); }
      const h = bot(f.x, EY - lift, o);
      if (f.hand && !a.react) { f.hand(h.R); }
      if (f.bubble && !a.react) { disc(h.hx + 12, h.hy + 7, f.bubble, "#cfeaff", "l", "#cfeaff"); }
      ctx.restore();
      if (f.hands) { px(f.x - 6, EY - 1, 2, 2, "k"); px(f.x + 4, EY - 1, 2, 2, "k"); }
      if (f.front) { f.front(); }
      parts.forEach((s) => { if (s.k !== "flake") { drawPart(s); } });
    }
    function drawPomo() {
      const x1 = W - 8; for (let x = 8; x < x1; x += 4) { px(x, EY - 1, 2, 1, x < a.x - 6 ? "g" : "m"); }
      px(x1, EY - 15, 1, 15, "B"); const k = Math.floor(T * 4) % 2; px(x1 - 8, EY - 15 + k, 4, 5, "r"); px(x1 - 4, EY - 15, 4, 5, "r"); px(x1 - 6, EY - 13 + k, 2, 1, "w");
    }
    // giờ học: bé đi dần từ trái sang lá cờ (u 0…1), giữa chừng dừng lại làm việc khác; giờ nghỉ: đắp người tuyết
    ACT.hoc = { ten: "Đi tới lá cờ", at: (t, d) => { const dir = d.to < d.x ? -1 : 1, x = d.x + (d.to - d.x) * span(t, 0, d.dur); return { x: x, dir: dir, o: walkO(t, dir, { face: t % 4 > 3 ? "happy" : "idle" }) }; } };
    ACT.co = { ten: "Tới cờ rồi", dur: 2.6, at: (t, d) => { if (!d.f) { d.f = 1; puff("conf", d.x, EY - 16, 14); } return { x: d.x, lift: Math.abs(Math.sin(t * 6)) * 5, o: { legs: "stand", face: "grin", la: [-2, -3], ra: [2, -3] } }; } };
    // giờ học rút gọn cho bản mẫu: [việc, giây, loại, phút đầu, phút cuối] — thật thì 25 phút + 5 phút
    const PLAN = [["step", 3.4, "hoc", 25, 21, 0.22], ["doc", 3.6, "hoc", 21, 17], ["step", 3.2, "hoc", 17, 13, 0.46], ["tra", 3.1, "hoc", 13, 9.5],
      ["step", 3.2, "hoc", 9.5, 6, 0.72], ["ngoi", 2.4, "hoc", 6, 3], ["step", 3.2, "hoc", 3, 0, 1], ["co", 2.4, "co", 0, 0], ["tuyet", 18.4, "nghi", 5, 0], ["back", 3.4, "hoc", 25, 25]];
    let flow = null, ft = 0;
    function begin() {
      const q = flow[0]; ft = 0;
      if (q[0] === "step" || q[0] === "back") { a.react = null; snowing = 0; a.act = "hoc"; a.t = 0; a.data = { x: a.x, to: q[0] === "back" ? 14 : 14 + (W - 40) * q[5], dur: q[1] }; if (opts.onact) { opts.onact("hoc", ACT.hoc.ten); } }
      else { start(q[0]); }
    }
    function runFlow(dt) {
      if (a.react) { return; }
      ft += dt; if (ft >= flow[0][1]) { flow.push(flow.shift()); begin(); }
      const q = flow[0]; if (opts.onclock) { opts.onclock(q[2], q[3] + (q[4] - q[3]) * clamp(ft / q[1], 0, 1)); }
    }
    return {
      size: size, tick: tick, draw: draw, EY: EY, H: EY + BELOW, list: () => Object.keys(ACT).filter((k) => k !== "hoc" && k !== "co").map((k) => [k, ACT[k].ten]),
      play: (n) => { want = []; a.react = null; start(n); }, then: (n) => want.push(n),
      grade: (n) => { const set = REACT[n]; a.react = set[rn++ % set.length]; a.rt = 0; if (a.react.fx) { puff(a.react.fx, a.x, EY - 15, a.react.fx === "conf" ? 10 : 4); } men.forEach((m) => { if (n > 2) { m.pop = 0.5; } }); },
      pomo: (on) => { pomo = on ? { t: 0 } : null; if (on) { men = []; a.x = 14; flow = PLAN.slice(); ft = 0; begin(); } else { flow = null; } },
      at: (x) => { a.x = x; }, auto: (v) => { auto = v; }, hit: (x, y) => Math.abs(x - a.x) < 9 && y > EY - 20, state: () => ({ x: a.x, act: a.act, t: a.t, men: men.length, W: W })
    };
  }
  return { make: make };
})();
