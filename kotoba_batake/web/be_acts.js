/* ことば畑 – 1.37: các động tác của bé trên mép khung thẻ (bộ máy ở be.js).
   Mỗi động tác: {ten, dur (giây), need: [chừa trái, chừa phải] (ô ảnh), when(env) → trọng số (0 = không làm lúc này; thiếu = 1),
   init(d), at(t, d) → {x, dir, lift, rot, o: dáng, back(), front(), hand(R, L, h), clip, hide, bare}}.
   at() chỉ vẽ theo t; việc xảy ra một lần (nổ hạt, để lại đồ) bọc trong once() / every(). env: {month, day, hour, themes (giao diện
   mùa đang đúng lịch hôm nay, không cần đã mở), rain, snow} — mùa theo lịch thật, mưa / tuyết theo trời đang hiện trong vườn.
   Cuối file: đồ xếp 5 bước (BUILD) dùng cho động tác "xây" và cho giờ nghỉ của đồng hồ Giờ học. */
(function () {
  "use strict";
  const CAT_PAL = { k: "#1b1b2f", t: "#e2a46a", B: "#5a3010", p: "#ff7fa0", w: "#ffffff", c: "#fff2b3" };
  const CAT = { walk0: ["................", "...........k.k..", "k.........ktktk.", "tk.......ktttttk", "ktk...kkkktttttk", "ktkkkktttktktktk", ".ktttBtBtBtttttk", "..ktttttttttptk.", "..ktttttttttkk..", "..ktttttttttk...", "...ktkkttttkk....".slice(0, 16), "....ktkkkktk....", ".....k....k....."],
    walk1: ["................", "...........k.k..", "k.........ktktk.", "tk.......ktttttk", "ktk...kkkktttttk", "ktkkkktttktktktk", ".ktttBtBtBtttttk", "..ktttttttttptk.", "..ktttttttttkk..", "..ktttttttttk...", "..ktkktttktk....", "..ktk.kkk.ktk...", "...k.......k...."],
    sit: [".......k....k...", "......ktkkkktk..", ".......kttttk...", ".......kttttk...", "......ktkttktk..", ".....kkttttttk..", "....ktttttptk...", "...ktBtttttk....", ".k.ktttBttk.....", "ktkktBttttk.....", ".ktkttttttk.....", ".ktkttttttk.....", "..ktkttctck....."] };
  const has = (e, id) => (e.themes || []).indexOf(id) >= 0;
  const mon = (e, a, b) => (a <= b ? e.month >= a && e.month <= b : e.month >= a || e.month <= b);
  const night = (e) => e.hour >= 19 || e.hour < 5;
  const S = 3.2;                                    // việc đúng mùa được chọn nhiều hơn việc quanh năm

  GardenBe.pack(function (K) {
    const { px, line, disc, sprite, outline, clamp, ease, span, rnd, puff, add, keep, sitO, walkO, once, every, fall } = K;
    const E = K.EY, W = K.W, sin = Math.sin, fl = Math.floor, cos = Math.cos;
    const beat = (t, n) => fl(t * n) % 2;
    const say = (o, more) => Object.assign({ legs: "stand", face: "idle" }, o, more || {});

    // ---- hình nhỏ dùng chung ----
    const UMB = outline(["......r......", "...rrwrrwr...".slice(0, 13), "..rrrwrrrwrr.", ".rrrwrrrrrwrr", "rrrrwrrrrrwrr", "r.rr.rrr.rr.r"].map((r) => r.slice(0, 13)));
    const umb = (x, y) => { const b = Math.max(UMB.length, Math.round(y) - 6); line(x, y, x, b - 2, "B"); sprite(UMB, x + 0.5, b); };      // bé nhảy / bay: nóc ô không ra khỏi khung hình
    const PUMP = outline(["....GG....", "..oo.ooo..".replace(".", "o"), ".ooOooOoo.", "oooOooOooo", "oooOooOooo", "oooOooOooo", ".ooOooOoo."]);
    const UKE = outline(["..........ttt.tt.", "B.B......ttttttt.", "bbbbbbbbbbbkktttt", "B.B......ttttttt.", "..........ttt.tt."]);
    const PLANE = outline(["ww.......", "wIwww....", ".wIIwwwww", "..wwwwI..", "..wI....."]);
    const ONI = [["...ww...", "..wwww..", "..wwww..", ".wwkkww.", "wwwkkwww", "wwwkkwww"], ["........", "..ww....", "..wwww..", ".wwkkww.", "wwwkkwww", "wwwkkwww"], ["........", "........", "...ww...", "...kkww.", "..wkkwww", "wwwkkwww"], ["........", "........", "........", "....kw..", "...kkww.", "..wkkww."]].map(outline);
    const FISH = outline(["..oo..", ".ooko.", ".oooo.", "ooowwo", "ooowwo", ".oooo.", "..oo..", ".OOOO.", "OO..OO"]), FISH2 = outline(["..oo..", ".ooko.", ".oooo.", "ooowwo", "ooowwo", ".oooo.", "..oo..", "..OOO.", ".OOO.."]);
    const BURR = ["..G.G.G..", ".GfgfgfG.", ".gfbbbfg.", "GfbbtbbfG", ".gfbBbfg.", ".GfgfgfG.", "..G.G.G.."];
    const MUG = (x, y) => { px(x, y, 6, 5, "k"); px(x + 1, y, 4, 1, "f"); px(x + 1, y + 1, 4, 3, "w"); px(x + 1, y + 2, 4, 1, "d"); px(x + 4, y + 1, 1, 3, "i"); };
    const flower = (x, st, c, wob) => {
      px(x - 3, E - 2, 7, 2, "B"); px(x - 2, E - 3, 5, 1, "b");
      if (st < 1) { return; }
      const h = [0, 2, 4, 7, 9][st], w = Math.round(wob || 0);
      line(x, E - 3, x + w, E - 3 - h, "G");
      if (st >= 2) { px(x - 2, E - 5, 2, 1, "g"); px(x + 1, E - 6, 2, 1, "g"); }
      if (st >= 3) { px(x - 2, E - 8, 2, 1, "g"); }
      if (st === 3) { px(x + w - 1, E - 4 - h, 2, 2, c); }
      if (st === 4) { const y = E - 4 - h; px(x + w - 1, y - 2, 3, 5, c); px(x + w - 2, y - 1, 5, 3, c); px(x + w, y, 1, 1, c === "y" ? "B" : "y"); }
    };
    const leafPile = (x, n) => {                    // đống lá: n 0…1
      const h = Math.round(6 * n), w = Math.round(5 + 7 * n);
      for (let j = 0; j < h; j++) { const q = w - Math.round(j * w / (h + 1)); for (let i = -q; i <= q; i++) { px(x + i, E - 1 - j, 1, 1, ["o", "r", "y", "O", "R", "o", "O"][((i + 40) * (i + 47) * 3 + (j + 3) * (j + 11) * 5 + (i + 40) * j) % 7]); } }
    };
    const fire = (x, t, s) => { const k = fl(t * 8) % 3; px(x - 3, E - 2, 7, 2, "B"); px(x - 2, E - 4, 5, 2, "o"); px(x - 1 + (k === 1 ? 1 : 0), E - 6 - (k === 2 ? 1 : 0), 2, 3, s ? "r" : "o"); px(x - 1, E - 4, 3, 1, "y"); px(x, E - 5, 1, 1, "c"); };
    const bat = (x, y, t) => { const u = beat(t, 7); px(x - 1, y, 3, 2, "k"); px(x - 4, y - (u ? 1 : 0), 3, 1, "k"); px(x + 2, y - (u ? 1 : 0), 3, 1, "k"); px(x - 5, y + (u ? -2 : 1), 2, 1, "k"); px(x + 4, y + (u ? -2 : 1), 2, 1, "k"); };
    const butterfly = (x, y, t, c) => { x = Math.round(x); y = Math.round(y); px(x, y - 1, 1, 4, "k"); if (beat(t, 6)) { px(x - 2, y - 2, 2, 3, c); px(x + 1, y - 2, 2, 3, c); px(x - 1, y + 1, 1, 2, "w"); px(x + 1, y + 1, 1, 2, "w"); } else { px(x - 1, y - 2, 1, 4, c); px(x + 1, y - 2, 1, 4, c); } };

    // =====================================================================================================
    // Quanh năm
    // =====================================================================================================
    const A = {};
    A.lo = { ten: "Trốn rồi ló đầu", dur: 6.4, need: [34, 34], init: (d) => { d.side = d.x > W() / 2 ? -1 : 1; }, at: (t, d) => {
      const jump = span(t, 0.2, 0.9), y = t < 0.2 ? 0 : t < 0.9 ? -sin(jump * 3.1) * 5 + jump * jump * 22 : 0;
      if (t < 0.9) { return { x: d.x, lift: -y, clip: true, o: { legs: "stand", face: t < 0.5 ? "happy" : "o", la: [-2, -1], ra: [2, -1] } }; }
      const up = t < 1.9 ? 0 : t < 2.5 ? ease(span(t, 1.9, 2.5)) * 6 : t < 3.4 ? 6 : t < 3.6 ? 6 - span(t, 3.4, 3.6) * 6 : t < 4.1 ? 0 : t < 4.4 ? span(t, 4.1, 4.4) * 9 : t < 5.1 ? 9 : 9 + ease(span(t, 5.1, 5.6)) * 7;
      const look = t > 2.5 && t < 3.0 ? -1 : t >= 3.0 && t < 3.4 ? 1 : 0;
      return { x: d.x + d.side * 20, lift: up - 16, clip: t < 5.55, hands: t > 1.4 && t < 5.2, o: { legs: "stand", face: t > 4.4 ? "grin" : "idle", lx: look, la: [-1, t > 5.5 ? -2 : 1], ra: [1, t > 5.5 ? -2 : 1] } }; } };
    A.ngu = { ten: "Ngủ gật", dur: 9, when: (e) => (e.hour >= 22 || e.hour < 6 ? 2.5 : e.hour >= 13 && e.hour < 15 ? 1.6 : 0.8), at: (t, d) => {
      const deep = t >= 1.2 && t < 7, nod = deep ? fl((t % 2.4) / 0.8) : 0;
      if (deep) { every(d, "z", fl(t * 1.1), () => puff("z", d.x + 7, E - 15, 1)); }
      if (t > 7) { once(d, "w", () => puff("star", d.x, E - 17, 2)); }
      if (t < 1.2) { return { x: d.x, o: sitO(t * 0.5, { face: t > 0.6 ? "blink" : "idle", hy: t > 0.6 ? 1 : 0 }) }; }
      if (t < 7) { return { x: d.x, o: sitO(0, { face: "sleep", hy: nod > 0 ? 1 : 0, hx: nod, ph: 0, la: [0, 2], ra: [0, 2] }), bubble: 1 + Math.abs(sin(t * 1.6)) * 2 }; }
      return { x: d.x, lift: t < 7.25 ? 3 : 0, o: sitO(t, { face: t < 7.9 ? "o" : "happy", la: t < 7.6 ? [-3, -2] : [-1, 2], ra: t < 7.6 ? [3, -2] : t < 8.6 ? [1, -3] : [1, 2] }) }; } };
    A.doc = { ten: "Đọc sách", dur: 8, at: (t, d) => {
      const flip = t % 2.2, turn = flip < 0.25;
      return { x: d.x, o: sitO(t * 0.6, { face: t > 6.4 ? "happy" : (t % 3) < 0.13 ? "blink" : "idle", ly: 1, lx: fl(t * 1.4) % 3 - 1, la: [1, 2], ra: [-1, turn ? 0 : 2] }),
        front: () => { const y = E - 4, x = Math.round(d.x); px(x - 5, y, 10, 4, "R"); px(x - 4, y, 4, 3, "w"); px(x, y, 4, 3, "w"); px(x - 3, y + 1, 2, 1, "m"); px(x + 1, y + 1, 2, 1, "m"); if (turn) { px(x - 1 + (flip < 0.12 ? 1 : -1), y - 2, 1, 4, "w"); } } }; } };
    A.tra = { ten: "Uống trà", dur: 6.5, at: (t, d) => {
      const sip = t % 3 > 1.2 && t % 3 < 2.2;
      if (!sip) { every(d, "s", fl(t * 2), () => puff("steam", d.x + 8, E - 7, 1)); }
      return { x: d.x, o: sitO(t * 0.7, { face: sip ? "sleep" : t % 3 >= 2.2 ? "happy" : "idle", hy: sip ? -1 : 0, ra: sip ? [1, -3] : [2, 1] }), hand: (h) => MUG(h[0] + (sip ? -2 : -1), h[1] - 3) }; } };
    A.meo = { ten: "Mèo ghé chơi", dur: 10, need: [32, 32], init: (d) => { d.from = d.x > W() / 2 ? 1 : -1; }, at: (t, d) => {
      const edge = d.from > 0 ? W() + 12 : -12, stop = d.x + d.from * 17, cx = t < 7.4 ? edge + (stop - edge) * span(t, 0, 2.6) : stop + (edge - stop) * span(t, 7.4, 10);
      const pose = t < 2.6 || t > 7.4 ? "walk" + beat(t, 6) : "sit", pet = t > 3.2 && t < 6.9;
      if (t > 3.4 && t < 6.8) { every(d, "h", fl(t * 1.5), () => puff("heart", cx, E - 14, 1)); }
      const o = sitO(t, { lx: d.from, hx: d.from * 0.6, face: pet || t > 7.4 ? "happy" : "idle" });
      o[d.from > 0 ? "ra" : "la"] = pet ? [d.from * 4, beat(t, 4) ? -1 : 0] : t >= 7.4 ? [d.from * 2, beat(t, 5) ? -4 : -3] : [d.from, 2];
      return { x: d.x, o: o, back: () => sprite(CAT[pose], cx, E, t < 7.4 ? d.from > 0 : d.from < 0, CAT_PAL) }; } };
    A.tuoi = { ten: "Tưới mầm cây", dur: 9.5, need: [12, 28], init: (d) => { d.c = ["r", "p", "y", "v", "w"][fl(rnd() * 5)]; }, at: (t, d) => {
      const gx = Math.round(d.x) + 18, st = t < 2.4 ? 0 : t < 3.6 ? 1 : t < 4.8 ? 2 : t < 6.4 ? 3 : 4, pour = t > 1 && t < 6.2;
      if (pour) { every(d, "r", fl(t * 9), () => add({ k: "drop", x: gx - 3 + rnd() * 6, y: E - 9, vy: 8, life: 0.8 })); }
      if (t > 6.4) { once(d, "no", () => { puff("star", gx, E - 13, 3); keep({ x: gx, gap: 12, kind: "hoa", ttl: 75, draw: (m, T) => flower(gx, 4, d.c, sin(T * 1.7 + gx) + (m.pop > 0 ? sin(m.pop * 20) : 0)) }); }); }
      return { x: d.x, o: say({ face: t > 6.4 ? "grin" : "idle", lx: 1, ly: pour ? 1 : 0, ra: pour ? [4, -3] : t < 1 ? [2, 1] : [2, beat(t, 6) ? -3 : -1], la: t > 6.4 ? [-2, beat(t, 6) ? -3 : -1] : [-1, 2], hy: t > 6.4 && beat(t, 5) ? -1 : 0 }),
        back: () => { if (t <= 6.4) { flower(gx, st, d.c, 0); } },
        hand: t < 6.6 ? (h) => { const q = pour ? 1 : 0; px(h[0], h[1] - 1, 5, 4, "d"); px(h[0], h[1] - 1, 5, 1, "l"); line(h[0] + 5, h[1] + 1 + q, h[0] + 7, h[1] - 1 + q * 2, "d"); px(h[0] + 7, h[1] - 2 + q * 2, 1, 2, "l"); } : null }; } };
    A.bongbong = { ten: "Thổi bong bóng", dur: 10.5, need: [16, 26], at: (t, d) => {
      const big = t > 4.8, r = big ? 2 + ease(span(t, 4.8, 6.2)) * 10 : 0, up = t > 6.2 && t < 8.8 ? ease(span(t, 6.2, 7.2)) * 5 + sin((t - 6.2) * 3) * 1.2 * span(t, 7, 7.4) : 0;
      if (t < 4.6 && t % 1.5 > 0.5) { every(d, "b", fl(t * 4), () => add({ k: "bub", x: d.x + 11, y: E - 9, vx: 4 + rnd() * 6, vy: -4 - rnd() * 4, life: 2.6, r: 1 + fl(rnd() * 3), c: fl(rnd() * 4) })); }
      if (t > 8.8) { once(d, "p", () => { puff("star", d.x, E - 14, 6); puff("sweat", d.x, E - 16, 3); }); }
      const fallen = t > 8.8 ? Math.max(0, 5 - (t - 8.8) * 22) : 0;
      return { x: d.x, lift: big && t < 8.8 ? up : fallen, o: say({ face: t < 4.8 ? (t % 1.5 > 0.5 ? "blow" : "idle") : t < 6.2 ? "o" : t < 8.8 ? "star" : t < 9.3 ? "o" : "grin", lx: t < 4.8 ? 1 : 0, ra: t < 4.8 ? [3, -2] : [3, -1], la: t < 4.8 ? [-1, 2] : [-3, -1] }),
        hand: t < 4.8 ? (h) => { line(h[0], h[1], h[0] + 2, h[1] - 2, "a"); disc(h[0] + 3, h[1] - 4, 1.4, null, "v", null); } : null,
        front: () => { if (big && t < 8.8) { const cy = E - 10 - up; for (let i = 0; i < 40; i++) { const q = i / 40 * 6.283, w = 1 + sin(t * 5 + q * 3) * 0.04; px(d.x + cos(q) * (r + 0.5) * w, cy + sin(q) * r / w, 1, 1, ["l", "v", "P", "l"][(i + fl(t * 6)) % 4]); } px(d.x - r * 0.6, cy - r * 0.6, 2, 1, "w"); px(d.x - r * 0.7, cy - r * 0.45, 1, 2, "w"); } } }; } };
    A.maybay = { ten: "Phi máy bay giấy", dur: 7, need: [34, 40], at: (t, d) => {
      const u = span(t, 1, 5.2), X = d.x;
      // bay ra phải, vòng lên, bay ngược sang trái trên đầu, vòng xuống, về tay
      const q = u * 6.283 * 1, gx = X + 6 + sin(q) * 34 - (1 - cos(q)) * 3, gy = E - 8 - (1 - cos(q)) * 8 + sin(q * 2) * 2;
      const right = cos(q) > 0, fly = t > 1 && t < 5.2;
      const plane = (x, y, f) => sprite(PLANE, x - (f ? 3 : -3), y + 3, !f);
      if (fly) { every(d, "s", fl(t * 5), () => add({ k: "x", c: "#c9d3e6", x: gx, y: gy, life: 0.5, vy: -1 })); }
      const look = fly ? clamp((gx - X) / 14, -1, 1) : 1;
      return { x: X, lift: t > 5.2 && t < 5.6 ? sin(span(t, 5.2, 5.6) * 3.14) * 4 : 0, o: say({ face: fly ? (u > 0.35 && u < 0.7 ? "o" : "happy") : t > 5.2 ? "grin" : "idle", lx: look, ly: fly && gy < 12 ? -1 : 0, ra: t < 0.7 ? [-1, -3] : t < 1.2 ? [4, -2] : t > 4.9 ? [3, -4] : [1, 1], la: fly ? [-2, 0] : [-1, 2] }),
        front: () => { if (fly) { plane(gx, gy, right); } else if (t < 1) { plane(X + (t < 0.7 ? 5 : 10), E - 9, true); } else { plane(X + 11, E - 11, true); } } }; } };
    A.day = { ten: "Nhảy dây", dur: 7.4, need: [16, 16], at: (t, d) => {
      const trip = t > 5.6, q = trip ? 0 : t * 9, c = cos(q), L = trip ? 0 : Math.max(0, -c) * 5;      // c = −1: dây ở dưới chân, c = 1: trên đầu
      if (trip) { once(d, "s", () => puff("star", d.x, E - 17, 3)); }
      const rope = (front) => { if (!trip && (sin(q) > 0) !== front) { return; }
        const hy = E - 5 - L * 0.6, amp = c > 0 ? 17 * c : 5 * c; let py = null;
        for (let i = -11; i <= 11; i++) { const b = Math.pow(Math.max(0, 1 - (i / 11.5) * (i / 11.5)), 0.42), y = trip ? E - 1 - (Math.abs(i) > 8 ? (Math.abs(i) - 8) * 2 : 0) : Math.round(hy - b * amp); px(d.x + i, py === null ? y : Math.min(y, py), 1, py === null ? 1 : Math.max(1, Math.abs(y - py)), "r"); py = y; } };
      return { x: d.x, lift: L, o: say({ face: trip ? (t < 6.2 ? "dizzy" : "grin") : "happy", la: [-5, 1], ra: [5, 1], sq: trip && t < 5.9 ? 1 : 0 }), back: () => rope(false), front: () => rope(true) }; } };
    A.dan = { ten: "Gảy đàn", dur: 8.6, need: [20, 20], at: (t, d) => {
      const str = fl(t * 5) % 2; every(d, "n", fl(t * 1.9), () => puff("note", d.x + 9, E - 15, 1));
      return { x: d.x, o: sitO(t * 1.3, { face: t % 4 < 2.4 ? "happy" : "grin", hx: Math.round(sin(t * 3.4)), la: [0, 2], ra: [0, 2] }), front: () => { const x = Math.round(d.x); sprite(UKE, x - 2, E + 1); px(x - 10 + fl(t * 1.3) % 3, E - 4, 2, 2, "k"); px(x + 2 + str, E - 3 + str, 2, 2, "k"); } }; } };
    A.tap = { ten: "Tập thể dục", dur: 8.4, need: [16, 16], at: (t, d) => {
      const n = fl(t / 2.1), q = t % 2.1, k = beat(t, 3.8);
      const o = [{ la: [-2, k ? -5 : 0], ra: [2, k ? -5 : 0], sq: k ? 0 : 1 }, { la: [k ? 2 : -5, k ? -5 : 1], ra: [k ? 5 : -2, k ? 1 : -5], hx: k ? 2 : -2 }, { la: [-4, 0], ra: [4, 0], sq: k }, { la: [k ? -5 : -1, k ? -2 : 2], ra: [k ? 5 : 1, k ? -2 : 2] }][n] || {};
      return { x: d.x, lift: n === 3 ? (k ? 3 : 0) : 0, o: say(o, { face: q > 1.7 ? "happy" : n === 2 ? "push" : "idle" }) }; } };
    A.ve = { ten: "Vẽ tranh", dur: 11.5, need: [14, 32], init: (d) => { d.pic = fl(rnd() * 3); }, at: (t, d) => {
      const X = Math.round(d.x) + 19, n = fl(span(t, 0.8, 8.4) * 12), done = t > 8.8, k = fl(t * 6) % 3;
      if (done) { once(d, "s", () => puff("star", X, E - 18, 4)); }
      const pic = (x, y) => {                         // tranh 13 × 9 hiện dần theo n
        px(x, y, 13, 9, "w");
        if (d.pic === 0) { if (n > 0) { px(x, y, 13, 6, "#cdeaff"); } if (n > 2) { for (let j = 0; j < 5; j++) { px(x + 6 - j, y + 2 + j, 1 + j * 2, 1, j < 2 ? "w" : "u"); } } if (n > 5) { px(x + 10, y + 1, 2, 2, "r"); } if (n > 7) { px(x, y + 7, 13, 2, "g"); } if (n > 9) { px(x + 2, y + 6, 1, 2, "p"); px(x + 11, y + 6, 1, 2, "p"); } }
        else if (d.pic === 1) { if (n > 0) { px(x, y, 13, 9, "#fff2dc"); } if (n > 2) { px(x + 6, y + 5, 1, 4, "G"); } if (n > 4) { px(x + 5, y + 1, 3, 5, "r"); px(x + 4, y + 2, 5, 3, "r"); } if (n > 6) { px(x + 6, y + 3, 1, 1, "y"); } if (n > 8) { px(x + 4, y + 7, 2, 1, "g"); px(x + 7, y + 6, 2, 1, "g"); } if (n > 10) { px(x + 1, y + 1, 2, 1, "d"); px(x + 10, y + 2, 2, 1, "d"); } }
        else { if (n > 0) { px(x, y, 13, 9, "#d9f3df"); } if (n > 2) { px(x + 3, y + 2, 7, 6, "t"); } if (n > 4) { px(x + 3, y + 1, 2, 1, "t"); px(x + 8, y + 1, 2, 1, "t"); } if (n > 6) { px(x + 4, y + 4, 1, 1, "k"); px(x + 8, y + 4, 1, 1, "k"); } if (n > 8) { px(x + 6, y + 5, 1, 1, "p"); } if (n > 10) { px(x + 1, y + 5, 2, 1, "B"); px(x + 10, y + 5, 2, 1, "B"); } }
      };
      return { x: d.x, o: say({ lx: done ? 0 : 1, face: done ? "grin" : t % 3 > 2.4 ? "happy" : "idle", ra: done ? [3, beat(t, 5) ? -3 : -1] : [4, -3 + k], la: done ? [-3, beat(t, 5) ? -1 : -3] : [-3, 0] }),
        back: () => { line(X - 5, E - 1, X - 2, E - 8, "B"); line(X + 5, E - 1, X + 2, E - 8, "B"); px(X - 8, E - 20, 15, 11, "B"); pic(X - 7, E - 19); px(X - 8, E - 9, 15, 1, "b"); },
        hand: (R, L) => { if (!done) { line(R[0], R[1], R[0] + 2, R[1] - 1, "B"); px(R[0] + 3, R[1] - 2, 1, 2, ["r", "d", "y"][fl(t) % 3]); px(L[0] - 3, L[1], 5, 2, "t"); px(L[0] - 2, L[1], 1, 1, "r"); px(L[0], L[1], 1, 1, "d"); } } }; } };
    A.quet = { ten: "Quét mép khung", dur: 7.5, need: [14, 46], init: (d) => { d.to = Math.min(W() - 24, d.x + 42); }, at: (t, d) => {
      const u = span(t, 0.4, 6), x = d.x + (d.to - d.x) * u, s = sin(t * 9), go = u > 0 && u < 1;
      if (go) { every(d, "b", fl(t * 4), () => puff("dust", x + 13, E - 1, 2)); K.dropSnow(x + 10, 0); }
      return { x: x, dir: 1, o: go ? walkO(t * 0.8, 1, { face: t % 2.6 > 2 ? "happy" : "idle", la: [5, 0], ra: [3, 0] }) : say({ face: t > 6 ? "happy" : "idle", lx: 1, ra: [3, 0], la: t > 6 ? [-1, beat(t, 5) ? -4 : -3] : [4, 1] }),
        front: () => { const h = x + 8, e = go ? Math.round(s * 2) : 0; line(h - 2, E - 13, h + 2 + e, E - 4, "B"); px(h + 1 + e, E - 4, 4, 1, "b"); px(h + e, E - 3, 6, 3, "T"); px(h + 1 + e, E - 1, 1, 1, "b"); px(h + 4 + e, E - 1, 1, 1, "b"); } }; } };
    A.chup = { ten: "Chụp ảnh", dur: 6.2, need: [14, 22], at: (t, d) => {
      const up = t > 0.8 && t < 4.4, fx = [1.9, 3.5].some((q) => t > q && t < q + 0.14);
      return { x: d.x, o: say({ face: up ? "blink" : t >= 4.4 ? "grin" : "idle", lx: 1, ly: t >= 4.4 && t < 5.2 ? 1 : 0, ra: up ? [1, -5] : [2, 0], la: up ? [4, -5] : t >= 4.4 ? [3, 0] : [-1, 2], sq: t > 2.6 && t < 4.2 ? 1 : 0 }),
        front: () => { const y = (up ? E - 13 : E - 7) + (t > 2.6 && t < 4.2 ? 1 : 0), x = Math.round(d.x) + (up ? 1 : 0); px(x - 4, y, 9, 6, "k"); px(x - 3, y + 1, 7, 4, "a"); px(x - 1, y + 1, 4, 4, "k"); px(x, y + 2, 2, 2, "l"); px(x - 3, y - 1, 2, 1, "r"); if (fx) { px(x + 6, y + 1, 3, 1, "w"); px(x + 6, y - 2, 2, 1, "w"); px(x + 6, y + 4, 2, 1, "w"); px(x - 6, y - 2, 2, 1, "w"); px(x, y - 4, 1, 2, "w"); disc(x + 11, y + 2, 2.5, "w", "y", "w"); } } }; } };
    A.tung = { ten: "Tung hứng", dur: 7.6, need: [16, 16], at: (t, d) => {
      const fail = t > 5.6, c = ["r", "y", "d"];
      if (fail) { once(d, "x", () => puff("star", d.x, E - 17, 2)); }
      return { x: d.x, lift: 0, o: say({ face: fail ? (t < 6.3 ? "dizzy" : "grin") : "o", ly: -1, lx: Math.round(sin(t * 5)), la: [-3, fail ? 1 : beat(t, 6) ? -1 : 0], ra: [3, fail ? (t > 6.3 ? -3 : 1) : beat(t, 6) ? 0 : -1], hy: t > 5.6 && t < 5.8 ? 1 : 0 }),
        front: () => c.forEach((q, i) => {
          let x, y;
          if (!fail) { const u = ((t * 0.9 + i / 3) % 1), g = (fl(t * 0.9 + i / 3) % 2) ? 1 : -1; x = d.x + g * (8 - u * 16); y = E - 6 - 4 * u * (1 - u) * 17; }
          else { const w = t - 5.6, b = Math.abs(cos(w * 5 + i)) * Math.max(0, 9 - w * 8); x = d.x + [-12, 9, 14][i] + w * [-3, 3, 5][i]; y = E - 2 - b; }
          px(x - 1, y - 1, 3, 3, q); px(x - 1, y - 1, 1, 1, "w"); }) }; } };
    A.hac = { ten: "Gấp hạc giấy", dur: 9.5, need: [16, 40], init: (d) => { d.c = ["r", "d", "g", "v"][fl(rnd() * 4)]; }, at: (t, d) => {
      const fly = t > 5, u = span(t, 5, 9.2), cx = d.x + 9 + u * 34, cy = E - 6 - ease(u) * 17 + sin(t * 5) * 1.2, k = beat(t, 6);
      const crane = (x, y, w) => { x = Math.round(x); y = Math.round(y); px(x - 2, y, 5, 2, d.c); line(x + 2, y, x + 4, y - 3, d.c); px(x + 5, y - 3, 1, 1, "O"); line(x - 2, y, x - 4, y - 2, d.c); if (w) { line(x, y, x - 2, y - 4, d.c); line(x, y - 1, x + 1, y - 4, "w"); } else { line(x, y + 1, x - 2, y + 3, d.c); px(x - 1, y + 1, 2, 1, "w"); } };
      return { x: d.x, o: sitO(t * 0.5, { face: fly ? (t < 6 ? "o" : "happy") : t > 3.6 ? "happy" : "idle", lx: fly ? 1 : 0, ly: fly ? -1 : 1, la: fly ? [-1, 2] : [2, k ? 1 : 2], ra: fly ? [3, t < 7.5 ? -4 : beat(t, 5) ? -4 : -2] : t > 4 ? [4, 0] : [-2, k ? 2 : 1] }),
        front: () => { const x = Math.round(d.x); if (t < 1.4) { px(x - 4, E - 6, 8, 6, d.c); px(x - 4, E - 6, 8, 1, "w"); } else if (t < 2.8) { for (let j = 0; j < 5; j++) { px(x - 4 + j, E - 1 - j, 8 - j * 2, 1, d.c); } px(x - 1, E - 4, 1, 3, "w"); } else if (t < 4) { for (let j = 0; j < 4; j++) { px(x - j, E - 5 + j, 1 + j * 2, 1, d.c); } px(x - 1, E - 1, 2, 1, "w"); } else { crane(fly ? cx : x + 9, fly ? cy : E - 6, fly ? k : 1); } } }; } };
    A.nhac = { ten: "Nghe nhạc", dur: 8, need: [14, 18], at: (t, d) => {
      const k = beat(t, 3.6); every(d, "n", fl(t * 1.6), () => puff("note", d.x + 9, E - 15, 1));
      return { x: d.x, o: sitO(t * 1.6, { face: t % 3.4 < 2 ? "sleep" : "grin", hy: k, hx: k ? 1 : -1, la: [-2, k ? 0 : 1], ra: [2, k ? 1 : 0] }), hand: (R, L, h) => { px(h.hx - 1, h.hy + 2, 2, 5, "r"); px(h.hx + 13, h.hy + 2, 2, 5, "r"); px(h.hx, h.hy, 1, 2, "k"); px(h.hx + 13, h.hy, 1, 2, "k"); px(h.hx + 1, h.hy - 1, 12, 1, "k"); } }; } };
    A.onigiri = { ten: "Ăn cơm nắm", dur: 7, need: [14, 18], when: (e) => ((e.hour >= 6 && e.hour < 9) || (e.hour >= 11 && e.hour < 13) || (e.hour >= 17 && e.hour < 20) ? 2 : 0.7), at: (t, d) => {
      const q = t % 1.6, n = Math.min(3, fl(t / 1.6)), eat = q > 0.9 && q < 1.3 && t < 5.6;
      if (eat) { every(d, "c", n, () => puff("snow", d.x + 4, E - 7, 2)); }
      return { x: d.x, o: sitO(t * 0.9, { face: eat ? "o" : t > 5.6 ? "grin" : n ? "chew" : "happy", lx: eat ? 1 : 0, la: [-1, 2], ra: t > 5.2 ? [1, 2] : eat ? [1, -3] : [3, 0] }),
        hand: (R) => { if (t <= 5.2) { sprite(ONI[n], R[0] + (eat ? 0 : 2), R[1] + 2); } } }; } };
    A.cau = { ten: "Câu cá", dur: 11, need: [14, 30], at: (t, d) => {
      const bite = t > 5 && t < 6.6, got = t >= 6.6, u = span(t, 6.6, 7.2), tip = [d.x + 20, E - 11 + (bite ? 3 + beat(t, 9) : 0) - (got ? 3 : 0)];
      const fx = tip[0], fy = got ? E + 4 - ease(u) * 14 : E + 4;
      if (got) { once(d, "s", () => { puff("sweat", fx, E - 3, 5); puff("star", fx, E - 12, 3); }); }
      return { x: d.x, o: sitO(t * 0.7, { lx: 1, face: bite ? "o" : got ? "grin" : t > 2.6 && t < 4.6 ? "sleep" : "idle", hy: t > 2.6 && t < 4.6 ? beat(t, 0.9) : 0, ra: [3, bite || got ? -3 : -1], la: got ? [-2, -3] : [4, 0] }),
        hand: (h) => { line(h[0] - 1, h[1] + 1, tip[0], tip[1], "B"); line(tip[0], tip[1], fx, got ? fy - 3 : E + 5, "I"); if (!got) { px(fx - 1, E + 2 + (bite && beat(t, 8) ? 1 : 0), 3, 2, "r"); px(fx - 1, E + 1 + (bite && beat(t, 8) ? 1 : 0), 3, 1, "w"); } else { const w = beat(t, 7); sprite(w ? FISH : FISH2, fx, fy + 9); } } }; } };
    A.sao = { ten: "Ngắm sao", dur: 10, need: [12, 34], when: (e) => (night(e) ? 2.2 : 0), at: (t, d) => {
      const X = Math.round(d.x) + 10, shoot = span(t, 5, 6);
      return { x: d.x, lift: 0, o: say({ face: t < 4.8 ? "blink" : t < 6.4 ? "o" : "star", lx: 1, ly: -1, ra: [2, t < 4.8 ? -3 : t < 6.4 ? -5 : 1], la: [1, t < 6.4 ? -2 : 1] }),
        back: () => { [[18, 4], [26, 9], [31, 3], [22, 13], [14, 2]].forEach(([i, j], n) => { const b = (t * 1.3 + n * 0.37) % 1; px(d.x + i, j, 1, 1, b < 0.6 ? "y" : "c"); if (b < 0.25) { px(d.x + i - 1, j, 3, 1, "y"); px(d.x + i, j - 1, 1, 3, "y"); } });
          if (shoot > 0 && shoot < 1) { const sx = d.x + 34 - shoot * 30, sy = 2 + shoot * 9; for (let i = 0; i < 9; i++) { px(sx + i, sy - i * 0.3, 1, 1, i < 2 ? "w" : i < 5 ? "y" : "h"); } } },
        front: () => { line(X + 2, E - 9, X - 1, E - 1, "B"); line(X + 3, E - 9, X + 6, E - 1, "B"); px(X + 2, E - 10, 2, 9, "b"); line(X - 3, E - 8, X + 8, E - 15, "k"); line(X - 3, E - 9, X + 8, E - 16, "u"); line(X - 3, E - 10, X + 8, E - 17, "d"); px(X + 8, E - 18, 2, 4, "l"); px(X - 4, E - 10, 1, 3, "k"); } }; } };

    // =====================================================================================================
    // Mùa đông · Giáng sinh · năm mới · Tết
    // =====================================================================================================
    const winter = (e) => mon(e, 12, 2) || e.snow > 0.05;
    A.truot = { ten: "Trượt ván tuyết", dur: 6.4, need: [18, 60], when: (e) => (winter(e) ? S : 0), init: (d) => { d.to = Math.min(W() - 16, d.x + 120); d.v = d.to - d.x; }, at: (t, d) => {
      fall(t < 5 ? "flake" : null, 0.1);
      const u = span(t, 0.9, 5), x = d.x + d.v * u, hop = span(t, 2.3, 3.2), L = sin(hop * 3.14) * 9, go = u > 0 && u < 1;
      if (go && !(hop > 0 && hop < 1)) { every(d, "s", fl(t * 12), () => add({ k: "snow", x: x - 8, y: E - 1, vx: -14 - rnd() * 10, vy: -8 - rnd() * 8, life: 0.5 })); }
      if (hop >= 1) { once(d, "l", () => puff("snow", x, E - 1, 6)); }
      return { x: x, dir: 1, lift: L + 1, rot: hop > 0 && hop < 1 ? hop : 0, o: say({ face: go ? (hop > 0 && hop < 1 ? "star" : "grin") : t > 5 ? "happy" : "idle", lx: 1, sq: go && !hop ? 1 : 0, la: go ? [-4, beat(t, 6) ? -1 : -2] : [-1, 2], ra: go ? [4, beat(t, 6) ? -2 : -1] : t > 5 ? [2, -4] : [1, 2] }),
        front: () => { if (hop > 0 && hop < 1) { return; } px(x - 8, E - 1, 16, 1, "d"); px(x - 9, E - 2, 2, 1, "d"); px(x + 7, E - 2, 2, 1, "d"); } }; } };
    const KOT = outline(["..bbbbbbbbbbbbbbbbbbbb..", ".rrrrrrrrrrrrrrrrrrrrrr.", ".rrwrrrrrwrrrrrwrrrrrwr.", "rrwwwrrrwwwrrrwwwrrrwwwr", "rrrwrrrrrwrrrrrwrrrrrwrr", "RRRRRRRRRRRRRRRRRRRRRRRR"]);
    A.quyt = { ten: "Sưởi kotatsu, ăn quýt", dur: 11.5, need: [18, 40], when: (e) => (mon(e, 12, 2) ? S : 0), at: (t, d) => {
      const x = Math.round(d.x), eat = t > 2 && t < 7 && t % 1.3 > 0.8, zz = t > 7.4, cx = x + 24 + (1 - span(t, 4.4, 6.4)) * 40;
      if (zz && t < 10.6) { every(d, "z", fl(t * 1.1), () => puff("z", x + 11, E - 20, 1)); }
      return { x: d.x, bare: null, lift: 7, o: { legs: "none", hx: 3, face: zz ? "sleep" : eat ? "o" : t > 2 ? "chew" : "happy", ph: t * 3, hy: zz ? beat(t, 0.8) : 0, lx: 1, la: [-1, 0], ra: eat ? [3, -2] : [4, 0] },
        back: () => { if (t > 4.4) { sprite(t < 6.4 ? CAT["walk" + beat(t, 6)] : CAT.sit, cx, E, true, CAT_PAL); } },
        front: () => { sprite(KOT, x, E); [[-11, 11], [-8, 11], [-5, 11], [-9, 14], [-6, 14]].slice(0, t > 7 ? 3 : 5).forEach(([i, j]) => { px(x + i, E - j, 3, 3, "o"); px(x + i + 2, E - j + 1, 1, 2, "O"); px(x + i + 1, E - j, 1, 1, "g"); }); if (eat) { px(x + 7, E - 13, 3, 2, "o"); } } }; } };
    A.qua = { ten: "Mở hộp quà", dur: 9.5, need: [14, 30], when: (e) => (has(e, "noel") && e.month === 12 ? S : 0), at: (t, d) => {
      const X = Math.round(d.x) + 19, hop = t < 3.2 ? Math.abs(sin(t * 7)) * (t % 1.2 < 0.6 ? 3 : 0) : 0, open = t > 3.4, L = span(t, 3.4, 4.2), cu = ease(span(t, 3.5, 4));
      if (open) { once(d, "o", () => { puff("conf", X, E - 12, 12); puff("heart", X, E - 16, 2); }); }
      if (t > 6) { every(d, "h", fl(t * 1.2), () => puff("heart", X, E - 18, 1)); }
      return { x: d.x, lift: open && t < 4.2 ? sin(span(t, 3.4, 4.2) * 3.14) * 5 : 0, o: say({ lx: 1, face: open ? (t < 4.4 ? "o" : "grin") : t < 1.6 ? "o" : "idle", ra: open ? (t > 5.4 ? [6, beat(t, 4) ? -2 : -1] : [3, -4]) : t > 2.4 ? [5, 0] : [1, 2], la: open && t < 5.4 ? [-3, -4] : [-1, 2] }),
        back: () => { if (open) { sprite(CAT.sit.slice(0, 8).map((r) => r.slice(3, 15)), X, E - 2 - cu * 6, true, CAT_PAL); }
          const y = E - 9 - hop; px(X - 7, y, 14, 9, "k"); px(X - 6, y + 1, 12, 7, "r"); px(X - 1, y + 1, 2, 7, "y"); if (!open) { px(X - 8, y - 2, 16, 3, "k"); px(X - 7, y - 1, 14, 1, "R"); px(X - 1, y - 1, 2, 1, "y"); px(X - 4, y - 4, 3, 2, "y"); px(X + 1, y - 4, 3, 2, "y"); }
          else if (L < 1) { const ly = y - 4 - sin(L * 3.14) * 9 + L * 8, lx = X + L * 16; px(lx - 7, ly, 14, 2, "R"); px(lx - 1, ly, 2, 2, "y"); } } }; } };
    A.mochi = { ten: "Giã bánh mochi", dur: 10, need: [14, 30], when: (e) => (has(e, "shogatsu") || has(e, "tsukimi") || (e.month === 12 && e.day >= 26) ? S : mon(e, 12, 2) ? 1 : 0), at: (t, d) => {
      const X = Math.round(d.x) + 18, hit = t < 6, q = (t % 1) / 1, dn = q > 0.55 && q < 0.8, pull = ease(span(t, 6.4, 7.6)), eat = t > 8.2;
      if (hit && dn) { every(d, "b", fl(t), () => puff("snow", X, E - 8, 3)); }
      return { x: d.x, lift: hit && q > 0.25 && q < 0.55 ? 2 : 0, o: say({ lx: 1, face: hit ? (dn ? "push" : "idle") : eat ? "chew" : "o", ph: t * 3, ra: hit ? (dn ? [5, -1] : [3, -5]) : eat ? [-1, -2] : [5 - pull * 3, -2 - pull * 3], la: hit ? (dn ? [6, 0] : [8, -2]) : eat ? [2, -2] : [-1, 2] }),
        back: () => { px(X - 6, E - 7, 12, 1, "k"); px(X - 6, E - 6, 12, 5, "b"); px(X - 4, E - 1, 8, 1, "B"); px(X - 6, E - 6, 1, 5, "k"); px(X + 5, E - 6, 1, 5, "k"); px(X - 2, E - 4, 1, 3, "B"); px(X + 2, E - 5, 1, 3, "B"); const sq = hit && dn ? 1 : 0; px(X - 4, E - 8 + sq, 8, 2 - sq, "w"); if (!sq) { px(X - 3, E - 9, 6, 1, "w"); } },
        hand: (R) => { if (hit) { if (dn) { line(R[0], R[1] - 1, X - 1, E - 12, "T"); px(X - 2, E - 13, 4, 5, "h"); px(X - 2, E - 13, 4, 1, "B"); } else { line(R[0], R[1], R[0] - 1, R[1] - 9, "T"); px(R[0] - 5, R[1] - 12, 8, 4, "h"); px(R[0] - 5, R[1] - 12, 1, 4, "B"); px(R[0] + 2, R[1] - 12, 1, 4, "B"); } }
          else if (!eat) { for (let i = 0; i <= 10; i++) { const u = i / 10; px(R[0] + (X - R[0]) * u, R[1] + (E - 8 - R[1]) * u + sin(u * 3.14) * 3, 1, i < 2 || i > 8 ? 2 : 1, "w"); } } else { px(d.x - 2, E - 8, 4, 3, "w"); px(d.x - 2, E - 6, 4, 1, "i"); } } }; } };
    A.dieu = { ten: "Thả diều", dur: 10, need: [14, 48], when: (e) => (has(e, "shogatsu") ? S : mon(e, 3, 9) ? 0.9 : e.month === 1 ? 2 : 0), at: (t, d) => {
      const up = ease(span(t, 0.6, 2.6)), gx = d.x + 14 + up * 24 + sin(t * 1.7) * 4, gy = E - 8 - up * 13 + sin(t * 2.6) * 2, gust = span(t, 5.4, 7.2), L = gust > 0 && gust < 1 ? sin(gust * 3.14) * 6 : 0;
      return { x: d.x + L * 1.2, lift: L, o: say({ lx: 1, ly: -1, face: L > 1 ? "o" : t > 7.2 ? "grin" : "happy", ra: [3, -3 + (beat(t, 3) ? 1 : 0)], la: L > 1 ? [5, -3] : [3, 0] }),
        hand: (R) => { const x = Math.round(gx), y = Math.round(gy); const n = 14; for (let i = 0; i <= n; i++) { const u = i / n; px(R[0] + (x - R[0]) * u, R[1] + (y + 3 - R[1]) * u + sin(u * 3.14) * 3, 1, 1, "I"); }
          for (let j = -4; j <= 4; j++) { const w = 4 - Math.abs(j); px(x - w, y + j, w * 2 + 1, 1, j < 0 ? "r" : "y"); } px(x, y - 4, 1, 9, "k"); px(x - 4, y, 9, 1, "k"); for (let i = 1; i < 6; i++) { if (y + 4 + i < E) { px(x - i * 1.2 + sin(t * 6 + i) * 1.2, y + 4 + i, 1, 1, i % 2 ? "d" : "p"); } } } }; } };
    A.banhchung = { ten: "Canh nồi bánh chưng", dur: 11, need: [14, 42], when: (e) => (has(e, "tet") ? S : 0), at: (t, d) => {
      const X = Math.round(d.x) + 20, open = t > 7, doze = t > 3 && t < 6; every(d, "s", fl(t * 3), () => puff("steam", X + rnd() * 6 - 3, E - 16, 1));
      if (open) { once(d, "s2", () => { puff("steam", X, E - 15, 7); puff("star", X, E - 18, 2); }); }
      return { x: d.x, o: say({ lx: 1, face: open ? (t < 7.8 ? "star" : "grin") : doze ? "sleep" : "idle", hy: doze ? beat(t, 1) : 0, ly: doze ? 0 : 1, ra: open ? [3, beat(t, 4) ? -4 : -2] : doze ? [1, 2] : [4, beat(t, 6) ? -1 : 1], la: open ? [-2, -2] : [-1, 2] }),
        back: () => { fire(X, t, true); px(X - 8, E - 14, 16, 9, "k"); px(X - 7, E - 13, 14, 7, "m"); px(X - 7, E - 13, 2, 7, "i"); px(X - 9, E - 11, 1, 3, "k"); px(X + 8, E - 11, 1, 3, "k"); if (open) { const u = ease(span(t, 7, 7.6)); [-4, 3].forEach((i) => { px(X + i - 2, E - 13 - u * 5, 6, 6, "G"); px(X + i - 2, E - 11 - u * 5, 6, 1, "c"); px(X + i, E - 13 - u * 5, 1, 6, "c"); }); px(X - 7, E - 12, 14, 6, "m"); } },
        hand: (R) => { const v = span(t, 7, 7.5); if (v >= 1) { line(X + 13, E - 1, X + 16, E - 14, "k"); line(X + 14, E - 1, X + 17, E - 14, "S"); line(X + 15, E - 1, X + 18, E - 14, "k"); px(X + 17, E - 8, 2, 2, "k"); } else { const lx = X + v * 14, ly = E - 15 - sin(v * 3.14) * 8; px(lx - 8, ly, 16, 2, "k"); px(lx - 7, ly, 14, 1, "S"); px(lx - 1, ly - 1, 2, 1, "k"); } if (!open && !doze) { px(R[0], R[1] - 3, 5, 5, "T"); px(R[0] + 1, R[1] - 2, 3, 3, "h"); } } }; } };
    const LION = (x, y, open, t) => {               // đầu lân: (x, y) = giữa, đỉnh
      x = Math.round(x); y = Math.round(y); const b = (fl(t * 2.2) % 5 === 0);
      px(x - 9, y + 3, 18, 9, "k"); px(x - 8, y + 2, 16, 10, "r"); px(x - 6, y, 12, 3, "r"); px(x - 7, y + 1, 14, 1, "y"); px(x - 2, y - 2, 4, 3, "y"); px(x - 1, y - 3, 2, 1, "o");
      [-5, 2].forEach((i) => { px(x + i - 1, y + 3, 5, 5, "y"); px(x + i, y + 4, 3, b ? 1 : 3, "w"); if (!b) { px(x + i + 1, y + 5, 1, 2, "k"); } px(x + i - 1, y + 2, 5, 1, "w"); });
      px(x - 1, y + 7, 2, 2, "g"); px(x - 9, y + 5, 2, 4, "w"); px(x + 8, y + 5, 2, 4, "w");
      px(x - 7, y + 10, 14, 1, "w"); if (open) { px(x - 6, y + 11, 12, open, "R"); px(x - 2, y + 11, 4, open, "p"); } px(x - 7, y + 11 + open, 14, 2, "r"); px(x - 7, y + 13 + open, 14, 1, "w"); px(x - 6, y + 11 + open, 12, 1, "y");
    };
    A.lan = { ten: "Múa lân", dur: 9.5, need: [32, 30], when: (e) => (has(e, "tet") ? S * 1.4 : has(e, "tsukimi") ? S : 0), at: (t, d) => {
      const x = d.x + sin(t * 1.4) * 12, h = Math.abs(sin(t * 5.2)), L = t < 8 ? h * 5 : 0, open = t > 6.2 && t < 8 ? 3 : beat(t, 5) ? 2 : 0;
      if (t > 1 && t < 8) { every(d, "c", fl(t * 2.4), () => puff("conf", x, E - 18, 2)); }
      if (t > 6.4) { once(d, "l", () => puff("star", x, E - 16, 5)); }
      const Y = E - 19 - L;
      return { x: x, lift: L, hide: t < 8, o: say({ face: "grin", la: [-2, -3], ra: [2, -3] }),
        back: () => { if (t >= 8) { return; }        // thân vải + chân sau
          for (let i = 0; i < 20; i++) { const yy = E - 11 - L * (1 - i / 20) - sin(i * 0.5 + t * 7) * 1.6 + i * 0.12; px(x - 7 - i, yy, 1, 8, i % 5 === 4 ? "y" : i % 5 === 3 ? "o" : "r"); px(x - 7 - i, yy + 7, 1, 1, "w"); }
          px(x - 27, E - 15 + sin(t * 9) * 2, 3, 4, "y"); [[-3, 0], [2, 1], [-22, 1], [-17, 0]].forEach(([i, k]) => { const u = beat(t, 6) === k ? 1 : 0; px(x + i, E - 4 - (i > -9 ? L : 0) - u, 3, 2 + (i > -9 ? 0 : 0), "y"); px(x + i, E - 2 - (i > -9 ? L : 0) - u, 4, 2, "k"); }); },
        front: () => { if (t < 8) { LION(x, Y, open, t); if (open === 3) { const u = span(t, 6.4, 7.2); const gy = Math.min(E - 5, Y + 13 + u * u * 8 - sin(u * 3.14) * 6); px(x + 2 + u * 12, gy, 3, 5, "R"); px(x + 3 + u * 12, gy + 1, 1, 2, "y"); } } else { px(x + 12, E - 5, 3, 5, "R"); px(x + 13, E - 4, 1, 2, "y"); LION(x - 16, E - 14, 0, t); } } }; } };

    // =====================================================================================================
    // Mùa xuân · hoa anh đào · mùa mưa · Thất Tịch
    // =====================================================================================================
    const spring = (e) => mon(e, 3, 5);
    A.hoaroi = { ten: "Hứng hoa anh đào", dur: 9.5, need: [26, 26], when: (e) => (has(e, "hanami") ? S * 1.5 : spring(e) ? 1.6 : 0), at: (t, d) => {
      fall(t < 7.6 ? "petal" : null, 0.26);
      const x = d.x + sin(t * 1.1) * 16 * span(t, 0, 1), dir = cos(t * 1.1) > 0 ? 1 : -1, go = t < 6.6;
      const n = Math.min(4, fl(t / 1.5));
      return { x: x, dir: dir, o: go ? walkO(t * 0.8, dir, { face: "happy", ly: -1, la: [-3, -2], ra: [3, -2] }) : say({ face: t < 7.6 ? "o" : "grin", hx: t > 7 && t < 7.6 ? (beat(t, 10) ? 1 : -1) : 0, la: [-2, -3], ra: [2, -3] }),
        hand: (R, L, h) => { if (t > 7.5) { once(d, "s", () => { for (let i = 0; i < 9; i++) { add({ k: "x", c: i % 2 ? "#ff7fa0" : "#ffc4d6", x: h.hx + 7, y: h.hy, vx: (rnd() - 0.5) * 40, vy: -10 - rnd() * 14, life: 1 }); } }); return; } for (let i = 0; i < n; i++) { px(h.hx + 3 + i * 2, h.hy - 1 - (i % 2), 2, 1, i % 2 ? "p" : "P"); } } }; } };
    A.dango = { ten: "Ăn dango ba màu", dur: 7.4, need: [14, 18], when: (e) => (has(e, "hanami") || has(e, "tsukimi") ? 2.4 : spring(e) ? 1 : 0), at: (t, d) => {
      const n = Math.min(3, fl(t / 1.9)), q = t % 1.9, eat = q > 1.3 && n < 3;
      return { x: d.x, o: sitO(t, { face: eat ? "o" : n ? (t > 5.8 ? "grin" : "chew") : "happy", ph: t * 3.4, ra: eat ? [1, -3] : [3, -1], la: [-1, 2] }),
        hand: (h) => { if (t > 5.9) { line(h[0], h[1], h[0] + 1, h[1] - 7, "T"); return; } const s = eat ? -1 : 1; line(h[0], h[1], h[0] + s, h[1] - 9, "T"); ["g", "w", "p"].slice(0, 3 - n).forEach((c, i) => { const y = h[1] - 4 - i * 3; px(h[0] + s - 2, y, 4, 3, c); px(h[0] + s - 2, y + 2, 4, 1, c === "w" ? "I" : c === "g" ? "G" : "r"); px(h[0] + s - 2, y, 1, 1, c === "w" ? "i" : "w"); }); } }; } };
    A.buom = { ten: "Bướm đậu lên đầu", dur: 10, need: [20, 26], when: (e) => (mon(e, 3, 8) && !night(e) && e.rain < 0.05 ? (spring(e) ? S * 0.8 : 1.2) : 0), init: (d) => { d.c = ["y", "d", "p", "o"][fl(rnd() * 4)]; }, at: (t, d) => {
      const u = span(t, 0, 3.6), v = span(t, 7.2, 10), on = t >= 3.6 && t < 7.2;
      const bx = on ? d.x + 1 : t < 3.6 ? d.x + 1 + (1 - u) * 40 + sin(t * 4) * 5 * (1 - u) : d.x + 1 - v * 44, by = on ? E - 17 : t < 3.6 ? E - 17 - sin(u * 9) * 5 * (1 - u) + (1 - u) * -3 : E - 17 - v * 9 + sin(t * 5) * 2;
      return { x: d.x, bare: on ? ["head"] : null, o: sitO(on ? 0 : t, { face: on ? (t < 4.4 ? "o" : "happy") : "idle", lx: on ? 0 : clamp((bx - d.x) / 10, -1, 1), ly: -1, hy: 0, la: on ? [-2, 1] : [-1, 2], ra: t < 3.6 ? [2, -1] : on ? [2, 1] : [2, beat(t, 5) ? -4 : -2] }), front: () => butterfly(bx, by + (on ? 0 : 0), on ? t * 0.35 : t, d.c) }; } };
    A.cachep = { ten: "Cưỡi cờ cá chép", dur: 10.5, need: [14, 52], when: (e) => ((e.month === 4 && e.day >= 20) || (e.month === 5 && e.day <= 12) ? S * 1.4 : 0), at: (t, d) => {
      const X = Math.round(d.x) + 13, up = ease(span(t, 0, 1.2)), j = span(t, 2, 2.9), ride = t >= 2.9 && t < 8, k = span(t, 8, 8.8), wv = (i, ph) => sin(t * 6 - i * 0.45 + ph) * (i / 26) * 2.2;
      const carp = (y, c, c2, len, ph) => { for (let i = 0; i < len; i++) { const yy = y + wv(i, ph), tail = i > len - 5, h = tail ? 6 + (i > len - 3 ? 1 : 0) : i < 2 ? 5 : 7; px(X + 1 + i, yy - 1 + (i < 2 ? 1 : 0), 1, h + 2, "k"); px(X + 1 + i, yy + (i < 2 ? 1 : 0), 1, h, tail || i % 5 === 4 ? c2 : c); px(X + 1 + i, yy + h - 2, 1, 1, "w"); if (i === 3 || i === 4) { px(X + 1 + i, yy + 1, 1, 3, "w"); if (i === 4) { px(X + 1 + i, yy + 2, 1, 1, "k"); } } } };
      const ox = X + 19, oy = 10 - wv(18, 1.5), x = j < 1 ? d.x + (ox - d.x) * j : ride ? ox : ox + 14 * k, L = j < 1 ? sin(j * 1.9) / sin(1.9) * oy + sin(j * 3.14) * 4 : ride ? oy : oy * (1 - k * k) + sin(k * 3.14) * 3;
      if (k >= 1) { once(d, "s", () => puff("star", x, E - 12, 3)); }
      return { x: x, lift: L, o: ride ? sitO(t * 2, { face: t > 5 ? "star" : "grin", la: [-3, beat(t, 4) ? -4 : -2], ra: [3, beat(t, 4) ? -2 : -4], hx: Math.round(sin(t * 4)) }) : say({ face: k >= 1 ? "grin" : t < 1.2 ? "push" : "o", lx: 1, ly: t < 2 ? -1 : 0, ra: t < 1.2 ? [4, -2] : j > 0 ? [3, -3] : [1, 1], la: j > 0 ? [-3, -3] : [-1, 1] }),
        back: () => { const h = Math.round(25 * up); px(X, E - h, 1, h, "B"); if (up >= 1) { px(X - 1, E - 27, 3, 2, "y"); carp(3, "u", "l", 12, 0); carp(E - 10, "r", "P", 28, 1.5); } } }; } };
    const rainy = (e) => has(e, "tsuyu") || e.rain > 0.12;
    A.mua = { ten: "Che ô dưới mưa", dur: 11, need: [18, 40], when: (e) => (rainy(e) ? (e.rain > 0.12 ? S * 1.6 : S) : 0), at: (t, d) => {
      fall(t < 10 ? "rain" : null, 0.34);
      const X = d.x, sx = X + 34 - t * 1.6, j = span(t, 6, 6.8), L = sin(j * 3.14) * 5;
      if (j >= 1) { once(d, "s", () => { for (let i = 0; i < 12; i++) { add({ k: "drop", x: X + (rnd() - 0.5) * 10, y: E - 2, vx: (rnd() - 0.5) * 44, vy: -14 - rnd() * 14, life: 0.7 }); } }); }
      return { x: X, lift: L, bare: ["head"], o: say({ lx: t > 2.4 && t < 5.4 ? 1 : 0, ly: t > 2.4 && t < 5.4 ? 1 : 0, face: t > 6 ? "grin" : t > 2.4 && t < 5.4 ? "o" : "happy", ra: [1, -4], la: t > 6 ? [-3, -2] : [-1, 2], sq: t > 5.6 && t < 6 ? 1 : 0 }),
        back: () => { px(X - 9, E - 1, 18, 1, "l"); px(X - 6, E - 1, 5, 1, "w"); const s = Math.round(sx), k = beat(t, 1.6); px(s - 3, E - 2, 8 + k, 2, "h"); px(s - 1, E - 6, 5, 4, "b"); px(s, E - 5, 3, 2, "t"); px(s + 1, E - 5, 1, 1, "b"); px(s - 4, E - 4, 2, 3, "h"); px(s - 5, E - 6, 1, 2, "h"); px(s - 3, E - 6, 1, 2, "h"); },
        hand: (R) => umb(R[0], R[1] - 4) }; } };
    A.obay = { ten: "Ô bay theo gió", dur: 8, need: [16, 62], when: (e) => (rainy(e) ? 2 : mon(e, 3, 11) ? 0.8 : 0), init: (d) => { d.go = Math.min(70, W() - 20 - d.x); }, at: (t, d) => {
      const u = ease(span(t, 1.6, 6.4)), L = sin(span(t, 1.6, 6.4) * 3.14) * 5 + (t > 2.2 && t < 5.8 ? sin(t * 5) * 0.8 : 0), fly = t > 1.6 && t < 6.4, x = d.x + d.go * u;
      if (t > 1 && t < 5.6) { every(d, "g", fl(t * 5), () => add({ k: "wind", c: "#a8bdd6", x: x - 24 - rnd() * 10, y: 4 + rnd() * 18, vx: 60, vy: -1.2, life: 0.6 })); }
      return { x: x, dir: 1, lift: Math.max(0, L), bare: ["head"], o: fly ? sitO(t * 1.6, { face: u < 0.3 ? "o" : "star", ra: [1, -4], la: [-3, -1], hx: -1 }) : say({ face: t > 6.4 ? "grin" : "idle", ra: [1, -4], la: t > 6.4 ? [-3, -3] : [-1, 2] }), hand: (R) => umb(R[0], R[1] - 4) }; } };
    A.tre = { ten: "Treo điều ước lên cành tre", dur: 11, need: [14, 34], when: (e) => (has(e, "tanabata") ? S * 1.5 : 0), at: (t, d) => {
      const X = Math.round(d.x) + 24, n = Math.min(4, fl((t - 0.9) / 1.7) + 1), q = (t - 0.9) % 1.7, hop = t > 0.9 && t < 7.6 ? sin(span(q, 0.5, 1.1) * 3.14) * 7 : 0, C = ["r", "y", "d", "p"], at = [[-5, 7], [-8, 12], [-2, 10], [-11, 7]];
      const shoot = span(t, 8.2, 9.2); if (t > 8.2) { once(d, "s", () => puff("star", X - 6, E - 20, 4)); }
      return { x: d.x, lift: hop, o: say({ lx: 1, ly: -1, face: t > 7.8 ? "star" : hop > 1 ? "push" : "happy", ra: t < 7.6 ? [4, hop > 1 ? -5 : -2] : [-1, -1], la: t < 7.6 ? [-1, 1] : [2, -1] }),
        back: () => { for (let i = 0; i < 24; i++) { const sx = X - Math.pow(i / 24, 2) * 15; px(sx, E - 1 - i, 1, 1, i % 6 === 5 ? "G" : "g"); if (i % 4 === 2) { px(sx - 4, E - 2 - i, 4, 1, "G"); px(sx + 1, E - 3 - i, 4, 1, "G"); px(sx - 5, E - 1 - i, 2, 1, "g"); } }
          for (let i = 0; i < (t > 0.9 ? n : 0); i++) { if (i === n - 1 && t < 7.6 && q < 0.85) { continue; } const [a, b] = at[i]; px(X + a + (beat(t + i * 0.3, 1.6) ? 0 : 0), b, 3, 6, C[i]); px(X + a + 1, b + 1, 1, 4, "w"); px(X + a + 1, b - 1, 1, 1, "I"); }
          if (shoot > 0 && shoot < 1) { for (let i = 0; i < 9; i++) { px(d.x + 20 - shoot * 34 + i, 2 + shoot * 6 - i * 0.3, 1, 1, i < 2 ? "w" : "y"); } } },
        hand: (R) => { if (t > 0.9 && t < 7.6 && q < 0.85) { px(R[0], R[1] - 3, 3, 5, C[n - 1]); px(R[0] + 1, R[1] - 2, 1, 3, "w"); } } }; } };

    // =====================================================================================================
    // Mùa hè · lễ hội
    // =====================================================================================================
    const summer = (e) => mon(e, 6, 8);
    A.dua = { ten: "Đập dưa hấu", dur: 10, need: [14, 40], when: (e) => (summer(e) ? S : 0), at: (t, d) => {
      const X = Math.round(d.x) + 30, spin = t < 1.8, w = span(t, 1.8, 5), x = d.x + (X - 13 - d.x) * ease(w) + (w > 0 && w < 1 ? sin(t * 5) * 3 : 0), up = t > 5 && t < 6, hit = t >= 6, k = span(t, 6, 6.15);
      if (hit) { once(d, "h", () => { puff("melon", X, E - 7, 16); puff("star", X, E - 12, 3); }); }
      const mel = (cx, half) => { if (!half) { disc(cx, E - 5, 5.4, "g", "k", "g"); [-3, 0, 3].forEach((i) => px(cx + i, E - 9 + Math.abs(i) / 3, 1, 8 - Math.abs(i) / 1.5, "j")); } else { for (let j = 0; j < 6; j++) { const q = 6 - j; px(cx - q, E - 6 + j, q * 2, 1, j === 5 ? "g" : "r"); } px(cx - 7, E - 7, 14, 1, "k"); px(cx - 6, E - 6, 1, 1, "g"); px(cx + 5, E - 6, 1, 1, "g"); px(cx - 3, E - 5, 1, 1, "k"); px(cx + 1, E - 4, 1, 1, "k"); px(cx + 3, E - 5, 1, 1, "k"); } };
      const eat = t > 8;
      return { x: x, rot: spin ? 0 : 0, lift: up ? sin(span(t, 5.4, 6) * 1.57) * 4 : hit && t < 6.15 ? 4 * (1 - k) : 0, bare: ["face"], o: hit && t > 7 ? say({ face: eat ? "chew" : "grin", ph: t * 3, lx: 1, ra: eat ? [0, -3] : [2, -3], la: [-2, eat ? 1 : -3] }) : w > 0 && w < 1 ? walkO(t * 0.7, 1, { face: "blind", hx: Math.round(sin(t * 5)), ra: [3, -3], la: [5, -2] }) : say({ face: "blind", hx: spin ? Math.round(sin(t * 9) * 2) : 0, ra: up ? [3, -5] : hit ? [5, -1] : [2, -2], la: up ? [3, -6] : hit ? [7, -1] : [-1, 1] }),
        back: () => { if (!hit) { mel(X, false); } else { mel(X - 5, true); if (t > 6.1) { mel(X + 9, true); } } },
        hand: (R) => { if (eat) { px(R[0] - 2, R[1] - 2, 5, 2, "r"); px(R[0] - 2, R[1], 5, 1, "g"); } else if (t < 7) { const s = hit ? [9, 1] : up ? [-3, -9] : [5, -8]; line(R[0], R[1], R[0] + s[0], R[1] + s[1], "T"); line(R[0], R[1] + 1, R[0] + s[0], R[1] + s[1] + 1, "B"); } } }; } };
    A.daba = { ten: "Ăn đá bào buốt đầu", dur: 9, need: [14, 18], when: (e) => (summer(e) ? S * 0.9 : 0), at: (t, d) => {
      const q = (t % 0.8) / 0.8, eat = t < 4 && q > 0.5, brr = t > 4.2 && t < 7, n = Math.min(4, fl(t));
      if (brr) { every(d, "i", fl(t * 4), () => add({ k: "x", c: "#8fd3ff", x: d.x - 7 + rnd() * 14, y: E - 15, vx: (rnd() - 0.5) * 8, vy: -9, life: 0.6 })); }
      return { x: d.x, o: sitO(t * (brr ? 3 : 1), { face: brr ? "push" : t >= 7 ? "grin" : eat ? "o" : n ? "chew" : "star", ph: t * 4, hx: brr ? (beat(t, 12) ? 1 : 0) : 0, la: brr ? [0, -5] : [3, 1], ra: brr ? [0, -5] : eat ? [-1, -3] : [-1, 0] }),
        front: () => { const x = Math.round(d.x), y = E - 1, h = 6 - n; px(x - 3, y - 2, 6, 3, "l"); px(x - 2, y + 1, 4, 1, "d"); for (let j = 0; j < h; j++) { const w = Math.max(1, 4 - Math.round(j * 0.7)); px(x - w, y - 3 - j, w * 2, 1, j > h - 3 ? "r" : j % 2 ? "P" : "w"); } } }; } };
    A.quat = { ten: "A a a trước quạt máy", dur: 8, need: [14, 30], when: (e) => (summer(e) ? 2.4 : 0), at: (t, d) => {
      const X = Math.round(d.x) + 19, on = t > 1, aa = t > 2 && t < 6.4;
      if (on) { every(d, "w", fl(t * 7), () => add({ k: "wind", c: "#9fc0e6", x: X - 8, y: E - 16 + rnd() * 10, vx: -42, vy: -0.8, life: 0.42 })); }
      if (aa) { every(d, "n", fl(t * 1.8), () => puff("note", d.x - 10, E - 14, 1)); }
      return { x: d.x, o: sitO(t, { lx: 1, face: aa ? "o" : t >= 6.4 ? "happy" : "idle", hx: on ? -1 + (beat(t, 11) ? 1 : 0) : 0, ra: t < 1 ? [5, 1] : [1, 2], la: [-2, 1] }),
        back: () => { px(X - 4, E - 1, 9, 1, "k"); px(X - 3, E - 2, 7, 1, "d"); px(X, E - 7, 1, 5, "a"); disc(X, E - 12, 5.6, "#eef6ff", "d", "#eef6ff"); const q = on ? t * 14 : 0; for (let b = 0; b < 3; b++) { const r = q + b * 2.094; for (let i = 1; i < 5; i++) { px(X + cos(r) * i, E - 12 + sin(r) * i, 1, 1, "l"); px(X + cos(r + 0.4) * i, E - 12 + sin(r + 0.4) * i, 1, 1, "l"); } } px(X, E - 12, 1, 1, "k"); } }; } };
    A.phaohoa = { ten: "Đốt pháo hoa que", dur: 9, need: [14, 26], when: (e) => (summer(e) && (e.hour >= 18 || e.hour < 4) ? S * 1.5 : has(e, "natsumatsuri") || has(e, "shogatsu") || has(e, "tet") ? 1.4 : 0), at: (t, d) => {
      const on = t > 1 && t < 7, r = on ? 2 + sin(span(t, 1, 7) * 3.14) * 5 : 0, drop = span(t, 7, 7.6);
      return { x: d.x, o: say({ sq: 1, lx: 1, ly: on ? 1 : 0, face: t > 7.6 ? "o" : t > 3 ? "star" : on ? "happy" : "idle", ra: [5, -2], la: [-1, 2] }),
        hand: (h) => { const tx = h[0] + 4, ty = h[1] + 1; line(h[0], h[1], tx, ty, "B"); if (on) { px(tx - 1, ty, 3, 2, "o"); px(tx, ty, 1, 1, "y"); for (let i = 0; i < 9; i++) { const q = i * 0.698 + fl(t * 12) * 0.9, L = r * (0.5 + 0.5 * Math.abs(sin(i * 5 + fl(t * 12)))); line(tx + cos(q) * 2, ty + sin(q) * 2, tx + cos(q) * L, ty + sin(q) * L * 0.8, i % 3 ? "y" : "o"); px(tx + cos(q) * (L + 1), ty + sin(q) * (L + 1) * 0.8, 1, 1, "r"); } } else if (drop > 0 && drop < 1) { px(tx, ty + drop * drop * 5, 1, 1, "o"); } } }; } };

    // =====================================================================================================
    // Mùa thu · trăng rằm · Halloween
    // =====================================================================================================
    const autumn = (e) => mon(e, 9, 11);
    A.la = { ten: "Nhảy vào đống lá", dur: 12.5, need: [14, 46], when: (e) => (autumn(e) ? S * 1.3 : 0), at: (t, d) => {
      fall(t < 6 ? "leaf" : null, 0.16);
      const X = Math.round(d.x) + 30, rake = t < 4.6, x0 = d.x + 8 * sin(t * 1.5), run = span(t, 5.2, 5.9), j = span(t, 5.9, 6.7), inn = t >= 6.7 && t < 9.6, out = span(t, 9.6, 10.2);
      if (j >= 1) { once(d, "b", () => puff("fleaf", X, E - 5, 22)); }
      const pile = (n) => leafPile(X, n);
      if (rake) { return { x: x0, dir: cos(t * 1.5) > 0 ? 1 : -1, o: walkO(t * 0.8, 1, { face: t > 3.8 ? "happy" : "idle", ra: [3, 0], la: [5, 0] }), back: () => pile(t / 4.6), front: () => { const h = x0 + 8, e = Math.round(sin(t * 6) * 2); line(h - 2, E - 13, h + 3 + e, E - 3, "B"); px(h + 1 + e, E - 3, 6, 1, "a"); [1, 3, 5].forEach((i) => px(h + i + e, E - 2, 1, 2, "a")); } }; }
      if (t < 5.9) { const x = d.x - 3 + (X - 14 - d.x + 3) * run; return { x: x, dir: 1, o: run > 0 ? walkO(t * 1.7, 1, { face: "grin", la: [-3, -2], ra: [3, -2] }) : say({ face: "grin", lx: 1, sq: 1 }), back: () => pile(1) }; }
      if (t < 6.7) { return { x: X - 14 + 14 * j, lift: sin(j * 3.14) * 9, rot: j * 0.75, o: say({ face: "grin", la: [-4, -2], ra: [4, -2] }), back: () => pile(1) }; }
      if (inn) { const u = t < 7.6 ? 0 : t < 8 ? span(t, 7.6, 8) * 8 : 8, look = t > 8.4 && t < 9 ? -1 : t >= 9 ? 1 : 0; return { x: X, lift: u - 14, clip: true, bare: ["head"], o: say({ face: t < 8.3 ? "o" : "grin", lx: look }), hand: (R, L, h) => { px(h.hx + 5, h.hy - 1, 4, 1, "o"); px(h.hx + 6, h.hy - 2, 2, 1, "r"); px(h.hx + 8, h.hy - 3, 1, 1, "B"); }, front: () => pile(0.9 - (t > 7.6 ? 0.1 * beat(t, 8) * (t < 8 ? 1 : 0) : 0)) }; }
      return { x: X - 15 * ease(out), dir: -1, lift: sin(out * 3.14) * 6, bare: ["head"], o: say({ face: "grin", la: [-2, -3], ra: [2, -3] }), hand: (R, L, h) => { px(h.hx + 5, h.hy - 1, 4, 1, "o"); px(h.hx + 6, h.hy - 2, 2, 1, "r"); }, back: () => pile(0.7) }; } };
    A.khoai = { ten: "Nướng khoai", dur: 10, need: [14, 32], when: (e) => (autumn(e) || e.month === 12 ? S * 0.8 : 0), at: (t, d) => {
      const X = Math.round(d.x) + 20, eat = t > 6.4; every(d, "s", fl(t * 2.4), () => puff("steam", X, E - 9, 1)); if (t < 6.2) { every(d, "k", fl(t * 3), () => add({ k: "spark", x: X + rnd() * 4 - 2, y: E - 7, vx: (rnd() - 0.5) * 8, vy: -14, life: 0.6 })); }
      const q = t % 1.3, bite = eat && q > 0.8;
      return { x: d.x, o: say({ lx: eat ? 0 : 1, ly: eat ? 0 : 1, face: bite ? "o" : eat ? (t > 9 ? "grin" : "chew") : t > 4.8 ? "star" : "idle", ph: t * 3, ra: eat ? (bite ? [-1, -3] : [1, -1]) : [4, 0], la: eat ? [2, -1] : t > 2 && t < 4.6 ? [-2, beat(t, 4) ? 0 : 1] : [-1, 2] }),
        back: () => { leafPile(X, 0.35); fire(X, t, false); },
        hand: (R) => { const k = t > 4.8 ? "B" : "#8a3b62"; if (!eat) { line(R[0], R[1], X - 2, E - 7, "B"); px(X - 4, E - 9, 6, 3, k); } else { px(R[0] - 2, R[1] - 2, 5, 3, "B"); px(R[0] - 2, R[1] - 3, 4, 2, "y"); if (!bite) { every(d, "s3", fl(t * 2), () => puff("steam", R[0], R[1] - 5, 1)); } } } }; } };
    A.hatde = { ten: "Hạt dẻ rơi trúng đầu", dur: 8, need: [16, 20], when: (e) => (mon(e, 9, 11) ? S * 0.9 : 0), at: (t, d) => {
      const f1 = span(t, 0.9, 1.4), f2 = span(t, 4.6, 5.2), hitY = E - 17, nut = (x, y, sh) => { x = Math.round(x); y = Math.round(y); if (sh) { sprite(BURR, x + 0.5, y + 3); } else { px(x - 1, y - 2, 3, 1, "B"); px(x - 2, y - 1, 5, 2, "b"); px(x - 1, y + 1, 3, 1, "t"); } };
      if (f1 >= 1) { once(d, "b", () => puff("star", d.x, hitY, 4)); } if (f2 >= 1) { once(d, "c", () => puff("heart", d.x + 2, hitY, 2)); }
      const dz = t > 1.4 && t < 3, w = t - 1.4;
      return { x: d.x, lift: f2 > 0 && f2 < 1 ? f2 * 3 : 0, o: say({ face: t < 1.4 ? "idle" : dz ? "dizzy" : t < 4.6 ? "o" : f2 >= 1 ? "grin" : "push", hy: t > 1.4 && t < 1.7 ? 1 : 0, hx: dz ? Math.round(sin(t * 8)) : 0, ly: t > 3 && t < 5 ? -1 : 0, lx: t > 3 && t < 3.8 ? -1 : t < 4.6 && t >= 3.8 ? 1 : 0, la: t > 4.4 ? [0, -6] : dz ? [0, -4] : [-1, 2], ra: t > 4.4 ? [0, -6] : [1, 2] }),
        front: () => { if (f1 > 0 && f1 < 1) { nut(d.x + 1, -3 + f1 * f1 * (hitY + 2), true); } else if (dz || t >= 3) { const x = d.x + 1 + Math.min(1.1, w) * 12, y = Math.min(E - 3, hitY - sin(Math.min(1, w / 0.5) * 3.14) * 5 + Math.max(0, w - 0.3) * 22); nut(x, y, true); } if (f2 > 0) { nut(d.x + 1, f2 < 1 ? -3 + f2 * (E - 14) : E - 16, false); } } }; } };
    const RAB = outline(["..w..w..", "..w..w..", "..w..w..", "..wwww..", ".wwkwkw.", ".wwwwww.", "..wppw..".replace("pp", "pw"), ".wwwwww.", "wwwwwww.", "wwwwwww."]);
    A.trang = { ten: "Ngắm trăng", dur: 12, need: [14, 46], when: (e) => (has(e, "tsukimi") ? S * 1.5 : autumn(e) && night(e) ? 1.6 : 0), at: (t, d) => {
      const r = ease(span(t, 0.4, 3.6)), X = d.x + 34, Y = E + 8 - r * 25, R = d.x + 47 - ease(span(t, 4, 6.4)) * 18, hop = t > 4 && t < 6.4 ? Math.abs(sin(t * 7)) * 4 : 0;
      return { x: d.x, o: sitO(t * 0.6, { lx: 1, ly: -1, face: t > 6.6 ? "happy" : t > 2 ? "star" : "idle", ra: t > 7 && t < 9 ? [4, beat(t, 4) ? -2 : 0] : [1, 2], la: [-1, 2] }),
        back: () => { disc(X, Y, 9, "c", "y", "c"); px(X - 3, Y - 2, 3, 2, "h"); px(X + 2, Y + 2, 3, 2, "h"); px(X + 1, Y - 4, 2, 1, "h"); px(X - 20, E + 0, 40, 6, "#00000000");
          const q = Math.round(d.x) + 14; px(q - 4, E - 2, 9, 2, "B"); px(q - 3, E - 3, 7, 1, "b"); [[-3, 0], [0, 0], [3, 0], [-1, 1], [2, 1], [0, 2]].forEach(([i, j]) => { px(q + i - 1, E - 6 - j * 3, 3, 3, "w"); px(q + i - 1, E - 4 - j * 3, 3, 1, "i"); });
          if (t > 4) { sprite(RAB, R, E - hop + 1, true); } } }; } };
    A.longden = { ten: "Rước đèn ông sao", dur: 9, need: [24, 44], when: (e) => (has(e, "tsukimi") ? S * 1.5 : 0), at: (t, d) => {
      const u = (1 - cos(t / 9 * 6.283)) / 2, dir = sin(t / 9 * 6.283) >= 0 ? 1 : -1, x = d.x + u * 26; every(d, "g", fl(t * 2), () => puff("note", x - 6 * dir, E - 17, 1));
      return { x: x, dir: dir, o: walkO(t * 0.8, dir, { face: "grin", ra: dir > 0 ? [3, -2] : [1, 1], la: dir > 0 ? [-1, 1] : [-3, -2], hy: beat(t, 3) ? 0 : -1 }),
        hand: (R, L) => { const h = dir > 0 ? R : L, cx = h[0] + dir * 6, cy = h[1] - 9 + Math.round(sin(t * 5)); line(h[0], h[1], cx - dir * 2, cy - 3, "T"); disc(cx, cy, 6, null, beat(t, 4) ? "c" : "y", null); [[0, -4, 1], [-1, -3, 3], [-1, -2, 3], [-5, -1, 11], [-4, 0, 9], [-3, 1, 7], [-3, 2, 7], [-4, 3, 3], [2, 3, 3], [-4, 4, 1], [4, 4, 1]].forEach(([i, j, w]) => px(cx + i, cy + j, w, 1, "r")); px(cx - 1, cy, 3, 2, "y"); } }; } };
    A.ma = { ten: "Trùm khăn làm ma", dur: 9, need: [18, 30], when: (e) => (has(e, "halloween") ? S * 1.5 : 0), at: (t, d) => {
      const on = t > 1.1 && t < 7.4, boo = t > 3 && t < 3.9, L = boo ? sin(span(t, 3, 3.9) * 3.14) * 8 : on ? (sin(t * 4) + 1) * 1 : 0;
      if (on && t > 3.2) { once(d, "s", () => puff("star", d.x, E - 20, 3)); }
      const x = d.x + (on ? sin(t * 1.6) * 7 : 0);
      return { x: x, hide: on, lift: L, o: say({ face: t >= 7.4 ? "grin" : "happy", la: [-3, t < 1.1 ? -5 : -3], ra: [3, t < 1.1 ? -5 : -3] }),
        back: () => { if (t > 2.4 && t < 7) { for (let i = 0; i < 3; i++) { const u = (t - 2.4 - i * 0.5) / 3; if (u > 0 && u < 1) { bat(d.x - 30 + u * 70, 5 + i * 5 + sin(t * 5 + i) * 2, t + i * 0.1); } } } },
        front: () => { if (!on) { if (t < 1.1) { px(x - 8, E - 20, 16, 3, "w"); px(x - 8, E - 17, 16, 1, "i"); } else { px(x - 16, E - 3, 10, 3, "w"); px(x - 14, E - 4, 6, 1, "w"); px(x - 16, E - 1, 10, 1, "i"); } return; }
          const y = E - 19 - L, X = Math.round(x); px(X - 5, y, 10, 1, "I"); px(X - 7, y + 1, 14, 1, "w"); px(X - 8, y + 2, 16, 15, "w"); px(X + 6, y + 3, 1, 13, "i"); for (let i = -8; i < 8; i += 4) { const k = beat(t + (i + 8) * 0.07, 4); px(X + i, y + 17, 2, 1 + k, "w"); } px(X - 9, y + 3, 1, 14, "I"); px(X + 8, y + 3, 1, 14, "I"); px(X - 7, y, 2, 1, "I"); px(X + 5, y, 2, 1, "I");
          px(X - 4, y + 5, 3, 4, "k"); px(X + 1, y + 5, 3, 4, "k"); px(X - 2, y + 11, 4, boo ? 4 : 2, "k"); px(X - 5, y + 9, 1, 1, "p"); px(X + 4, y + 9, 1, 1, "p"); if (boo) { px(X - 12, y + 6, 4, 3, "w"); px(X + 8, y + 6, 4, 3, "w"); } } }; } };

    // =====================================================================================================
    // Người tuyết 18,5 giây (bản mẫu người dùng duyệt) + đồ xếp 5 bước
    // =====================================================================================================
    const ball2 = (x, y, r) => disc(x, y, r, "w", "I", "i");
    function snowman(m, now) {                       // p: 0 thân · 1 đầu · 2 mắt · 3 mũi · 4 tay + cúc · 5 khăn + mũ
      const b = m.pop > 0 ? Math.round(sin(m.pop * 9) * 1.2) : 0, x = Math.round(m.x), p = m.p, r1 = m.r1 || 5.4, r2 = m.r2 || 3.5;
      if (p < 0) { return; }
      ball2(x, E - r1 + 0.2, r1);
      if (p < 1) { return; }
      const hy = Math.round(E - r1 * 2 - r2 + 2) - b;
      if (p >= 4) { line(x - r1, E - r1 - 1, x - r1 - 4, E - r1 - 4 - b, "B"); line(x + r1, E - r1 - 1, x + r1 + 4, E - r1 - 4 - b, "B"); }
      ball2(x, hy, r2);
      if (p >= 2) { const wink = (now + m.x) % 3.4 < 0.15; px(x - 2, hy - 1, 1, wink ? 1 : 2, "k"); px(x + 1, hy - 1, 1, wink ? 1 : 2, "k"); }
      if (p >= 3) { px(x, hy + 1, 3, 1, "o"); }
      if (p >= 4) { px(x, E - r1 - 1, 1, 1, "k"); px(x, E - r1 + 2, 1, 1, "k"); }
      if (p >= 5) { px(x - 3, hy + 3, 7, 1, "G"); px(x + 2, hy + 4, 2, 3, "g"); px(x - 3, hy - 4, 7, 1, "d"); px(x - 2, hy - 7, 5, 3, "d"); px(x - 2, hy - 5, 5, 1, "l"); }
    }
    A.tuyet = { ten: "Đắp người tuyết", dur: 18.5, need: [14, 66], when: (e) => (winter(e) ? S * 1.5 : 0), init: (d) => { d.x0 = clamp(d.x - 20, 14, W() - 64); d.man = { x: d.x0 + 40, kind: "tuyet", r1: 2, r2: 1.5, p: 0, pop: 0, ttl: 240, draw: snowman }; K.things().slice().forEach((m) => { if (Math.abs(m.x - d.man.x) < 22) { K.drop(m); } }); },
      at: (t, d) => {
        const X = d.man.x, M = d.man;
        const ball = (bx, r, roll) => { const y = E - r; ball2(bx, y, r); const q = roll * 1.6; if (r > 1.8) { px(bx + cos(q) * r * 0.45, y + sin(q) * r * 0.45, 1, 1, "I"); px(bx - cos(q) * r * 0.45, y - sin(q) * r * 0.45, 1, 1, "I"); } };
        fall(t < 15 ? "flake" : null, 0.16);
        if (t < 1.1) { const x = d.x + (d.x0 - d.x) * span(t, 0, 1.1), far = Math.abs(d.x0 - d.x) > 2, dir = d.x0 >= d.x ? 1 : -1; return { x: x, dir: dir, o: far ? walkO(t * 1.5, dir) : { legs: "stand", face: "o", ly: -1 } }; }
        if (t < 2.4) { return { x: d.x0, o: { legs: "stand", face: "o", ly: -1, hy: 0, la: [-2, 1], ra: [3, -2 + Math.round(sin(t * 7))] } }; }
        if (t < 3.3) { const r = 1 + span(t, 2.4, 3.3); return { x: d.x0, o: { legs: "stand", sq: 1, hy: 1, face: "idle", ly: 1, lx: 1, ra: [3, 2], la: [1, 2] }, front: () => ball(d.x0 + 9, r, t * 3) }; }
        if (t < 6.9) {
          const u = span(t, 3.3, 6.9), r = 2 + u * 3.4, bx = d.x0 + 9 + (X - d.x0 - 9) * u; K.dropSnow(bx - 2, 0); M.r1 = r;
          every(d, "pf", fl(t * 5), () => puff("snow", bx - r, E - 1, 1));
          return { x: bx - r - 7, o: walkO(t * 0.9, 1, { face: u > 0.45 ? "push" : "idle", la: [4, 1], ra: [3, 1], hx: 1 }), front: () => ball(bx, r, (bx - d.x0) / r) };
        }
        const S1 = X - M.r1 - 7;
        if (t < 7.9) { once(d, "1", () => puff("sweat", S1 - 4, E - 14, 2)); return { x: S1, o: { legs: "stand", face: "sleep", ra: [0, -4 + Math.round(sin(t * 9))], la: [-1, 2] }, back: () => ball(X, M.r1, 3) }; }
        if (t < 8.9) { return { x: S1 - 20 * span(t, 7.9, 8.9), dir: -1, o: walkO(t, -1), back: () => ball(X, M.r1, 3) }; }
        if (t < 11) { const u = span(t, 8.9, 11), r = 1.5 + u * 2, x = S1 - 20 + 16 * u; K.dropSnow(x + 9, 0); M.r2 = r; return { x: x, o: walkO(t * 0.9, 1, { face: "idle", la: [4, 1], ra: [3, 2], hx: 1 }), back: () => ball(X, M.r1, 3), front: () => ball(x + 7 + r, r, x / r) }; }
        if (t < 12.6) {
          const up = ease(span(t, 11, 11.6)), hop = span(t, 11.9, 12.5), x = S1 - 4 + 2 * ease(span(t, 11.6, 11.9)), L = sin(hop * 3.14) * 4;
          const hx = x + 10 * (1 - up), hy = E - M.r2 - up * 16 - L, ty = E - M.r1 * 2 - M.r2 + 2, go = ease(span(t, 12.15, 12.5));
          return { x: x, lift: L, o: { legs: "stand", sq: t < 11.3 || (t > 11.7 && t < 11.9) ? 1 : 0, face: "push", la: up > 0.4 ? [0, -5] : [4, 1], ra: up > 0.4 ? [0, -5] : [3, 1] }, back: () => ball(X, M.r1, 3), front: () => ball2(hx + (X - hx) * go, hy + (ty - hy) * go - sin(go * 3.14) * 3, M.r2) };
        }
        once(d, "2", () => { M.p = 1; M.pop = 0.5; keep(M); puff("snow", X, E - 12, 5); });
        if (t < 13.3) { return { x: S1, o: { legs: "stand", face: "happy", lx: 1, la: [-1, 2], ra: [1, 2] } }; }
        if (t < 14.1) { if (t > 13.7) { once(d, "3", () => { M.p = 2; M.pop = 0.25; }); } return { x: S1 + 1, lift: 2, o: { legs: "stand", lx: 1, ly: -1, ra: [4, t > 13.6 && t < 13.9 ? -4 : -2] } }; }
        if (t < 15) { if (t > 14.6) { once(d, "4", () => { M.p = 3; M.pop = 0.25; }); } return { x: S1 + 1, lift: 2, o: { legs: "stand", lx: 1, ly: -1, face: "idle", ra: [4, t > 14.5 && t < 14.8 ? -4 : -2] }, hand: t < 14.6 ? (h) => px(h[0], h[1], 3, 1, "o") : null }; }
        if (t < 16.4) { if (t > 15.4) { once(d, "5", () => { M.p = 4; M.pop = 0.3; }); } const j = span(t, 15.7, 16.2); if (t > 16) { once(d, "6", () => { M.p = 5; M.pop = 0.5; puff("star", X, E - 20, 3); }); }
          return { x: S1, lift: sin(j * 3.14) * 7, o: { legs: "stand", lx: 1, ly: -1, face: j > 0 && j < 1 ? "push" : "idle", la: [1, -3], ra: [3, j > 0 ? -5 : -2] }, hand: t < 16 && t > 15.5 ? (h) => { px(h[0] - 1, h[1] - 3, 5, 3, "d"); px(h[0] - 2, h[1], 7, 1, "d"); } : null }; }
        once(d, "7", () => puff("heart", X - 6, E - 17, 3));
        return { x: S1 - 3, lift: Math.abs(sin((t - 16.4) * 5.2)) * 4 * (t < 17.9 ? 1 : 0), o: { legs: "stand", face: "grin", lx: 1, la: [-2, -3], ra: [2, -3] } };
      } };

    // đồ xếp 5 bước: draw(m, now) vẽ tới bước m.p (1…5); held[i](x, y): món đang cầm trên đầu ở bước i (x giữa, y đáy); top[i]: chỗ đặt
    const wob = (m) => (m.pop > 0 ? Math.round(sin(m.pop * 18)) : 0);
    const pot = (x, c, c2) => { px(x - 6, E - 6, 12, 2, "k"); px(x - 5, E - 6, 10, 1, c); px(x - 5, E - 4, 10, 4, "k"); px(x - 4, E - 4, 8, 3, c); px(x - 4, E - 4, 2, 3, c2); };
    const treeOf = (c1, c2, c3, more) => (m, now) => {
      const x = Math.round(m.x), p = m.p, w = wob(m);
      if (p < 1) { return; }
      pot(x, more.pot || "u", more.pot2 || "l");
      if (p >= 2) { line(x, E - 7, x - 1, E - 13, "B"); line(x + 1, E - 7, x, E - 13, "b"); line(x - 1, E - 11, x - 6, E - 15, "B"); line(x, E - 12, x + 6, E - 17, "B"); line(x, E - 13, x, E - 18, "B"); }
      const blob = (cx, cy, r) => { disc(cx + w, cy, r, c1, c2, c3); };
      if (p >= 3) { blob(x - 7, E - 16, 3.4); blob(x + 7, E - 18, 3.4); }
      if (p >= 4) { blob(x, E - 21, 4.4); blob(x - 3, E - 17, 3); blob(x + 4, E - 16, 2.6); }
      if (p >= 5) { more.end(x + w, now); }
    };
    const BUILD = {
      tuyet: { ten: "người tuyết", half: 7, draw: (m, now) => snowman({ x: m.x, p: [-1, 0, 1, 3, 4, 5][m.p], pop: m.pop }, now), top: [6, 15, 13, 9, 21],
        held: [(x, y) => ball2(x, y - 5, 5.4), (x, y) => ball2(x, y - 3, 3.5), (x, y) => { px(x - 2, y - 2, 4, 1, "o"); px(x - 1, y - 3, 1, 1, "k"); px(x + 1, y - 3, 1, 1, "k"); }, (x, y) => { line(x - 5, y - 1, x + 5, y - 3, "B"); px(x + 4, y - 5, 1, 2, "B"); }, (x, y) => { px(x - 3, y - 1, 7, 1, "d"); px(x - 2, y - 4, 5, 3, "d"); px(x - 2, y - 2, 5, 1, "l"); }] },
      cat: { ten: "lâu đài cát", half: 11, draw: (m, now) => {
          const x = Math.round(m.x), p = m.p, w = wob(m), tower = (cx, h, r) => { px(cx - r - 1, E - h, r * 2 + 2, h, "b"); px(cx - r, E - h, r * 2, h, "h"); px(cx - r, E - h, 1, h, "c"); for (let i = -r - 1; i < r + 1; i += 2) { px(cx + i, E - h - 1, 1, 1, "h"); } };
          if (p < 1) { return; }
          px(x - 11, E - 2, 23, 2, "T"); px(x - 9, E - 6, 19, 5, "b"); px(x - 8, E - 5, 17, 4, "h"); for (let i = -8; i < 9; i += 3) { px(x + i, E - 7, 2, 1, "h"); } px(x - 1, E - 4, 3, 4, "B");
          if (p >= 2) { tower(x - 8, 10, 2); px(x - 9, E - 8, 1, 2, "B"); } if (p >= 3) { tower(x + 8, 10, 2); px(x + 7, E - 8, 1, 2, "B"); } if (p >= 4) { tower(x, 14, 3); px(x - 1, E - 12, 2, 3, "B"); px(x - 5, E - 3, 2, 2, "P"); px(x + 4, E - 3, 2, 2, "w"); }
          if (p >= 5) { px(x, E - 22 + w, 1, 7 - w, "B"); const k = fl(now * 4) % 2; px(x + 1, E - 22 + w, 3, 3, "r"); px(x + 4, E - 22 + k + w, 2, 3, "r"); } },
        top: [5, 9, 9, 14, 21], dx: [0, -8, 8, 0, 0],
        held: [0, 1, 2, 3].map(() => (x, y) => { px(x - 3, y - 5, 7, 5, "d"); px(x - 2, y - 5, 5, 1, "l"); px(x - 3, y - 6, 7, 1, "h"); }).concat([(x, y) => { px(x, y - 7, 1, 7, "B"); px(x + 1, y - 7, 4, 3, "r"); }]) },
      thong: { ten: "cây thông", half: 9, draw: (m, now) => {
          const x = Math.round(m.x), p = m.p, w = wob(m); if (p < 1) { return; }
          pot(x, "r", "P"); px(x - 1, E - 8, 2, 3, "B");
          const tier = (y, r) => { for (let j = 0; j < 6; j++) { const q = Math.round(1 + (r - 1) * j / 5); px(x - q - 1, y + j, q * 2 + 2, 1, "j"); px(x - q, y + j, q * 2, 1, j > 3 ? "G" : "g"); } };
          if (p >= 2) { tier(E - 13, 8); } if (p >= 3) { tier(E - 17, 6); tier(E - 21, 4); }
          if (p >= 4) { [[-5, 9, "r"], [3, 10, "y"], [-1, 12, "d"], [-4, 14, "y"], [3, 15, "r"], [0, 18, "p"]].forEach(([i, j, c], n) => { px(x + i, E - j, 2, 2, (now * 1.6 + n * 0.37) % 1 < 0.25 ? "w" : c); }); }
          if (p >= 5) { const y = E - 24 + w; px(x - 1, y, 2, 4, "y"); px(x - 2, y + 1, 4, 2, "y"); if (now % 1.2 < 0.5) { px(x - 4, y + 1, 1, 1, "c"); px(x + 3, y + 1, 1, 1, "c"); } } },
        top: [5, 12, 18, 14, 24], held: [(x, y) => { px(x - 5, y - 5, 10, 1, "k"); px(x - 4, y - 4, 8, 4, "r"); }, (x, y) => { for (let j = 0; j < 6; j++) { px(x - 2 - j, y - 6 + j, 4 + j * 2, 1, "g"); } }, (x, y) => { for (let j = 0; j < 6; j++) { px(x - 1 - j, y - 6 + j, 2 + j * 2, 1, "g"); } }, (x, y) => { px(x - 4, y - 3, 3, 3, "r"); px(x, y - 3, 3, 3, "y"); px(x + 4, y - 3, 3, 3, "d"); }, (x, y) => { px(x - 1, y - 5, 2, 5, "y"); px(x - 3, y - 4, 6, 2, "y"); }] },
      bingo: { ten: "đèn bí ngô", half: 9, draw: (m, now) => {
          const x = Math.round(m.x), p = m.p, w = wob(m); if (p < 1) { return; }
          for (let j = 0; j < 12; j++) { const q = [5, 7, 8, 9, 9, 9, 9, 9, 9, 8, 7, 5][j]; px(x - q - 1, E - 12 + j, q * 2 + 2, 1, "k"); px(x - q, E - 12 + j, q * 2, 1, "o"); [-5, 0, 4].forEach((i) => { if (Math.abs(i) < q) { px(x + i, E - 12 + j, 1, 1, "O"); } }); }
          if (p >= 2) { px(x - 1, E - 15, 2, 3, "G"); px(x + 1, E - 15, 3, 1, "g"); px(x - 4, E - 13, 3, 1, "g"); }
          const c = p >= 5 ? (now * 3 % 1 < 0.7 ? "y" : "c") : "k";
          if (p >= 3) { for (let j = 0; j < 3; j++) { px(x - 6 + (1 - j / 2), E - 9 + j, 2 + j, 1, c); px(x + 2 + (1 - j / 2), E - 9 + j, 2 + j, 1, c); } }
          if (p >= 4) { px(x - 6, E - 5, 12, 1, c); px(x - 5, E - 4, 10, 1, c); px(x - 3, E - 3, 6, 1, c); px(x - 3, E - 5, 2, 1, "o"); px(x + 2, E - 5, 2, 1, "o"); px(x - 1, E - 3, 2, 1, "o"); }
          if (p >= 5) { for (let j = 0; j < 7; j++) { const q = Math.round(4 - j * 0.55); px(x - q, E - 16 - j + w, q * 2, 1, j === 1 ? "y" : "#4b2a86"); } px(x + 1, E - 23 + w, 3, 1, "#4b2a86"); px(x - 7, E - 15 + w, 14, 1, "#4b2a86"); } },
        top: [8, 15, 9, 5, 18], held: [(x, y) => { px(x - 6, y - 8, 12, 8, "k"); px(x - 5, y - 7, 10, 6, "o"); px(x - 1, y - 7, 1, 6, "O"); px(x + 3, y - 7, 1, 6, "O"); }, (x, y) => { px(x - 1, y - 4, 2, 4, "G"); px(x + 1, y - 4, 3, 1, "g"); }, (x, y) => { px(x, y - 3, 1, 3, "B"); px(x, y - 7, 2, 4, "i"); }, (x, y) => { px(x, y - 3, 1, 3, "B"); px(x, y - 7, 2, 4, "i"); }, (x, y) => { px(x - 7, y - 1, 14, 1, "#4b2a86"); for (let j = 0; j < 6; j++) { const q = Math.round(4 - j * 0.6); px(x - q, y - 2 - j, q * 2, 1, j === 1 ? "y" : "#4b2a86"); } }] },
      sach: { ten: "chồng sách", half: 10, top: [4, 7, 10, 13, 19], draw: (m, now) => {      // bốn quyển sách, mèo ngủ trên cùng
          const x = Math.round(m.x), p = m.p, w = wob(m), bk = (i, y, r, c, c2) => { px(x - r - 1 + i, y - 4, r * 2 + 2, 4, "k"); px(x - r + i, y - 3, r * 2, 2, c); px(x + r - 3 + i, y - 3, 3, 2, "w"); px(x - r + 2 + i, y - 3, 1, 2, c2); };
          if (p >= 1) { bk(0, E, 9, "d", "y"); } if (p >= 2) { bk(-1, E - 3, 8, "r", "c"); } if (p >= 3) { bk(1, E - 6, 8, "g", "y"); } if (p >= 4) { bk(0, E - 9, 7, "v", "c"); }
          if (p >= 5) { const y = E - 13 + w, br = fl(now * 1.1) % 2; px(x - 5, y - 4 - br, 9, 4 + br, "k"); px(x - 4, y - 3 - br, 7, 3 + br, "t"); px(x - 8, y - 5, 5, 5, "k"); px(x - 7, y - 4, 3, 4, "t"); px(x - 8, y - 6, 1, 1, "k"); px(x - 4, y - 6, 1, 1, "k"); px(x - 7, y - 2, 1, 1, "k"); px(x - 5, y - 2, 1, 1, "k"); const q = Math.round(sin(now * 2)); px(x + 4, y - 1, 2, 3, "t"); px(x + 5 + q, y + 2, 2, 2, "t"); } },
        held: ["d", "r", "g", "v"].map((c) => (x, y) => { px(x - 7, y - 4, 14, 4, "k"); px(x - 6, y - 3, 12, 2, c); px(x + 3, y - 3, 3, 2, "w"); }).concat([(x, y) => { px(x - 5, y - 5, 10, 5, "k"); px(x - 4, y - 4, 8, 4, "t"); px(x - 5, y - 6, 1, 1, "k"); px(x - 1, y - 6, 1, 1, "k"); px(x - 3, y - 2, 1, 1, "k"); px(x - 1, y - 2, 1, 1, "k"); }]) },
      banh: { ten: "bánh kem", half: 10, top: [6, 11, 13, 16, 20], draw: (m, now) => {             // hai tầng bánh, dâu, nến
          const x = Math.round(m.x), p = m.p, w = wob(m); if (p < 1) { return; }
          px(x - 11, E - 1, 22, 1, "S"); px(x - 9, E - 2, 18, 1, "s"); px(x - 9, E - 8, 18, 6, "k"); px(x - 8, E - 7, 16, 5, "h"); px(x - 8, E - 5, 16, 1, "w");
          if (p >= 2) { px(x - 6, E - 13, 12, 6, "k"); px(x - 5, E - 12, 10, 5, "h"); px(x - 5, E - 10, 10, 1, "w"); }
          if (p >= 3) { px(x - 5, E - 13, 10, 3, "P"); px(x - 4, E - 10, 2, 1, "P"); px(x + 1, E - 10, 2, 2, "P"); px(x - 8, E - 8, 3, 3, "P"); px(x + 5, E - 8, 3, 3, "P"); px(x - 7, E - 5, 1, 1, "P"); px(x + 6, E - 5, 1, 1, "P"); }
          if (p >= 4) { [[-8, 10], [6, 10], [-4, 15], [2, 15]].forEach(([i, j]) => { px(x + i, E - j, 2, 2, "r"); px(x + i, E - j - 1, 1, 1, "g"); }); }
          if (p >= 5) { px(x - 1, E - 19 + w, 2, 6 - w, "l"); px(x - 1, E - 17 + w, 2, 1, "w"); px(x - 1, E - 22 + w, 2, 3, "o"); px(x - (fl(now * 6) % 2), E - 23 + w, 1, 2, "y"); } },
        held: [(x, y) => { px(x - 8, y - 6, 16, 6, "k"); px(x - 7, y - 5, 14, 4, "h"); px(x - 7, y - 3, 14, 1, "w"); }, (x, y) => { px(x - 6, y - 6, 12, 6, "k"); px(x - 5, y - 5, 10, 4, "h"); px(x - 5, y - 3, 10, 1, "w"); }, (x, y) => { px(x - 2, y - 2, 4, 2, "w"); px(x - 3, y - 6, 6, 4, "P"); px(x - 1, y - 7, 2, 1, "w"); }, (x, y) => { [-5, -1, 3].forEach((i) => { px(x + i, y - 3, 3, 3, "r"); px(x + i + 1, y - 4, 1, 1, "g"); }); }, (x, y) => { px(x - 1, y - 7, 2, 7, "l"); px(x - 1, y - 9, 2, 2, "o"); }] },
      vien: { ten: "mâm bánh trăng", half: 10, top: [7, 11, 14, 17, 20], draw: (m, now) => {       // đêm trăng thu: kệ gỗ, bánh xếp tháp, cỏ lau
          const x = Math.round(m.x), p = m.p, w = wob(m), b = (i, j) => { px(x + i - 2, E - j - 3, 4, 4, "k"); px(x + i - 1, E - j - 3, 3, 3, "w"); px(x + i + 1, E - j - 1, 1, 1, "s"); }; if (p < 1) { return; }
          px(x - 6, E - 5, 12, 5, "b"); px(x - 1, E - 4, 3, 2, "B"); px(x - 10, E - 7, 20, 2, "t"); px(x - 10, E - 8, 1, 1, "b"); px(x + 9, E - 8, 1, 1, "b");
          if (p >= 2) { [-6, -2, 2, 6].forEach((i) => b(i, 8)); } if (p >= 3) { [-4, 0, 4].forEach((i) => b(i, 11)); } if (p >= 4) { [-2, 2].forEach((i) => b(i, 14)); b(0, 17 - w); }
          if (p >= 5) { const q = sin(now * 1.4); [[10, 22, 2], [12, 18, 3]].forEach(([i, h, d]) => { line(x + i, E, x + i + d * q * 0.6, E - h + w, "g"); px(x + i + d * q * 0.6 - 1, E - h - 2 + w, 3, 5, "c"); }); } },
        held: [(x, y) => { px(x - 8, y - 3, 16, 1, "t"); px(x - 5, y - 2, 10, 2, "b"); }, 1, 1, 1, (x, y) => { line(x, y, x + 2, y - 6, "g"); px(x + 1, y - 8, 3, 4, "c"); }].map((f) => (f === 1 ? (x, y) => { [-4, 0, 4].forEach((i) => { px(x + i - 2, y - 4, 4, 4, "k"); px(x + i - 1, y - 4, 3, 3, "w"); }); } : f)) },
      dao: { ten: "chậu anh đào", half: 10, top: [5, 13, 18, 21, 22],
        draw: treeOf("P", "p", "P", { end: (x, now) => { [[-7, 17], [6, 19], [0, 22], [3, 16], [-3, 19]].forEach(([i, j]) => px(x + i, E - j, 1, 1, "w")); px(x + 8, E - 14, 1, 2, "B"); px(x + 7, E - 12, 3, 4, "r"); px(x + 7, E - 11, 3, 2, now % 1.6 < 0.8 ? "y" : "o"); const u = (now * 0.35) % 1; px(x - 9 + sin(now * 3) * 2, E - 13 + u * 11, 2, 1, "p"); } }) },
      mai: { ten: "chậu mai vàng", half: 10, top: [5, 13, 18, 21, 22],
        draw: (m, now) => {                          // cành trơ, hoa năm cánh vàng bám dọc cành, vài lá non
          const x = Math.round(m.x), p = m.p, w = wob(m); if (p < 1) { return; }
          pot(x, "r", "o");
          if (p >= 2) { line(x, E - 7, x - 2, E - 12, "B"); line(x + 1, E - 7, x - 1, E - 12, "b"); line(x - 2, E - 12, x + 2, E - 18, "B"); line(x + 2, E - 18, x + 1, E - 23, "B"); line(x - 2, E - 11, x - 8, E - 15, "B"); line(x - 8, E - 15, x - 9, E - 19, "B"); line(x, E - 14, x + 7, E - 17, "B"); line(x + 7, E - 17, x + 9, E - 21, "B"); line(x + 2, E - 19, x - 4, E - 22, "B"); }
          const fl5 = (i, j, big) => { const X = x + i + w, Y = E - j; px(X - 1, Y, 3, 1, "y"); px(X, Y - 1, 1, 3, "y"); if (big) { px(X - 1, Y - 1, 3, 3, "y"); px(X - 1, Y - 1, 1, 1, "c"); } px(X, Y, 1, 1, "o"); };
          if (p >= 3) { [[-8, 16], [7, 18], [1, 22], [-4, 13], [4, 15]].forEach(([i, j]) => fl5(i, j, true)); }
          if (p >= 4) { [[-9, 20], [9, 22], [-4, 22], [3, 19], [-6, 15], [9, 17], [0, 17]].forEach(([i, j], n) => fl5(i, j, n % 2)); [[-10, 17], [5, 20], [-1, 20], [10, 19]].forEach(([i, j]) => { px(x + i, E - j, 2, 1, "g"); }); }
          if (p >= 5) { [[-7, 12], [7, 13], [0, 13]].forEach(([i, j], n) => { const q = Math.round(sin(now * 2 + n)); px(x + i, E - j, 1, 1, "I"); px(x + i - 1 + q, E - j + 1, 3, 4, "R"); px(x + i + q, E - j + 2, 1, 2, "y"); }); } } },
      cam: { ten: "chậu cẩm tú cầu", half: 10, top: [5, 13, 18, 21, 22],
        draw: treeOf("l", "d", "v", { pot: "t", pot2: "c", end: (x, now) => { [[-8, 17], [-5, 15], [6, 20], [9, 17], [1, 23], [-2, 20], [3, 16]].forEach(([i, j], n) => px(x + i, E - j, 1, 1, n % 2 ? "w" : "P")); const fx = x - 12, fy = E - 4 - (now % 2.6 < 0.2 ? 2 : 0); px(fx, fy, 7, 4, "g"); px(fx, fy - 2, 2, 2, "g"); px(fx + 5, fy - 2, 2, 2, "g"); if (now % 3 > 0.15) { px(fx + 1, fy - 1, 1, 1, "k"); px(fx + 5, fy - 1, 1, 1, "k"); } px(fx + 2, fy + 2, 3, 1, "G"); } }) }
    };
    const clod = (c, c2) => [(x, y) => { px(x - 5, y - 5, 10, 1, "k"); px(x - 4, y - 4, 8, 4, c2); }, (x, y) => { line(x, y, x, y - 7, "B"); line(x, y - 4, x - 4, y - 7, "B"); line(x, y - 5, x + 4, y - 8, "B"); }, (x, y) => disc(x, y - 3, 3, c, c, c), (x, y) => { disc(x - 3, y - 3, 3, c, c, c); disc(x + 3, y - 4, 3, c, c, c); }, (x, y) => { px(x - 1, y - 5, 3, 5, "r"); px(x, y - 4, 1, 2, "y"); }];
    BUILD.dao.held = clod("p", "u"); BUILD.mai.held = clod("y", "r"); BUILD.cam.held = clod("d", "t");
    BUILD.dao.held[4] = (x, y) => { px(x - 2, y - 6, 5, 6, "r"); px(x - 2, y - 4, 5, 2, "y"); px(x - 1, y - 7, 3, 1, "k"); };
    BUILD.cam.held[4] = (x, y) => { px(x - 3, y - 4, 7, 4, "g"); px(x - 3, y - 6, 2, 2, "g"); px(x + 2, y - 6, 2, 2, "g"); px(x - 2, y - 5, 1, 1, "k"); px(x + 2, y - 5, 1, 1, "k"); px(x - 1, y - 2, 3, 1, "G"); };
    // mùa nào xếp đồ nấy (theo lịch thật)
    // giờ học đầu trong ngày xếp món của mùa, mấy giờ sau đổi món cho khỏi lặp (have: các món vừa xếp)
    const KINDS_OF = (e) => (has(e, "tet") ? ["mai", "banh", "sach"] : e.month === 12 ? ["thong", "tuyet", "banh"] : mon(e, 1, 2) ? ["tuyet", "sach", "banh"] : mon(e, 3, 5) ? ["dao", "banh", "sach"]
      : has(e, "tsuyu") ? ["cam", "sach", "banh"] : mon(e, 6, 8) ? ["cat", "banh", "cam"] : mon(e, 9, 9) ? ["vien", "sach", "banh"] : ["bingo", "vien", "sach"]);
    const buildKind = (e, have) => { const l = KINDS_OF(e), h = have || [], last = h[h.length - 1]; return l.find((k) => h.indexOf(k) < 0) || l[(l.indexOf(last) + 1) % l.length]; };
    K.BUILD = BUILD; K.buildKind = buildKind;
    K.thing = (kind, x, p) => ({ x: x, kind: kind, p: p || 0, pop: 0, gap: 22, draw: BUILD[kind].draw });

    // một bước: bé nâng món lên đầu, chạy tới, nhảy đặt (STEP giây)
    const STEP = 2.5;
    function stepAt(t, M, i, S0, own) {
      const B = BUILD[M.kind], X = M.x + ((B.dx || [])[i] || 0), S1 = M.x - B.half - 8, up = ease(span(t, 0.25, 0.6)), go = span(t, 0.7, 1.25), hop = span(t, 1.3, 1.95), fly = ease(span(t, 1.55, 1.85)), back = span(t, 2.05, STEP);
      const x = back > 0 ? S1 + (S0 - S1) * back : S0 + (S1 - S0) * go, L = sin(hop * 3.14) * 4;
      if (t > 1.85 && M.p < i + 1) { M.p = i + 1; M.pop = 0.5; if (own) { keep(M); } puff(M.kind === "cat" ? "sand" : M.kind === "tuyet" ? "snow" : "star", X, E - Math.max(4, B.top[i] - 2), 4); }
      const hx = x + 9 * (1 - up), hy = E - 1 - up * 16 - L, ty = E - B.top[i] + 3;
      return { x: x, dir: back > 0 ? -1 : 1, lift: L, hold: true, bare: t < 1.85 && up > 0.4 ? ["head"] : null, o: back > 0 ? walkO(t * 1.3, -1, { face: "happy" }) : go > 0 && go < 1 ? walkO(t * 1.2, 1, { face: "push", la: [0, -5], ra: [0, -5] }) : say({ lx: 1, face: t > 1.85 ? "grin" : "idle", sq: t < 0.3 || (t > 1.2 && t < 1.32) ? 1 : 0, la: t > 1.85 ? [-2, -3] : up > 0.4 ? [0, -5] : [4, 1], ra: t > 1.85 ? [2, -3] : up > 0.4 ? [0, -5] : [3, 1] }),
        front: t < 1.85 ? () => B.held[i](Math.round(hx + (X - hx) * fly), Math.round(hy + (ty - hy) * fly - sin(fly * 3.14) * 3)) : null };
    }
    const buildAct = (kind, ten, when) => ({ ten: ten, dur: STEP * 5 + 2.4, need: [14, 46], when: when, init: (d) => { d.man = K.thing(kind, Math.round(d.x) + BUILD[kind].half + 22, 0); d.man.ttl = 240; K.things().slice().forEach((m) => { if (Math.abs(m.x - d.man.x) < 22) { K.drop(m); } }); },
      at: (t, d) => { const i = fl(t / STEP); if (i < 5) { return stepAt(t - i * STEP, d.man, i, d.x, true); } once(d, "e", () => { puff("conf", d.man.x, E - 20, 8); puff("heart", d.x, E - 17, 2); }); return { x: d.x, lift: Math.abs(sin((t - STEP * 5) * 5.2)) * 4, o: say({ face: "grin", lx: 1, la: [-2, -3], ra: [2, -3] }) }; } });
    A.laudai = buildAct("cat", "Xây lâu đài cát", (e) => (summer(e) ? S * 1.5 : 0));
    A.thong = buildAct("thong", "Trang trí cây thông", (e) => (e.month === 12 && e.day <= 26 ? S * 1.5 : 0));
    A.bingo = buildAct("bingo", "Khắc đèn bí ngô", (e) => (has(e, "halloween") ? S * 1.5 : e.month === 9 || e.month === 11 ? 1 : 0));
    A.dao = buildAct("dao", "Trồng chậu anh đào", (e) => (has(e, "hanami") ? S * 1.2 : spring(e) ? 1.6 : 0));
    A.mai = buildAct("mai", "Trưng chậu mai vàng", (e) => (has(e, "tet") ? S * 1.4 : 0));
    A.chongsach = buildAct("sach", "Xếp chồng sách", () => 1.2);
    A.lambanh = buildAct("banh", "Làm bánh kem", () => 1);
    A.mambanh = buildAct("vien", "Bày mâm bánh trăng", (e) => (mon(e, 9, 10) ? S : 0));
    A.cam = buildAct("cam", "Trồng cẩm tú cầu", (e) => (has(e, "tsuyu") ? S : 0));
    // một bước của giờ nghỉ: đi tới chỗ xếp rồi đặt một phần (begin("xay", {man, i}))
    A.xay = { ten: "Xếp từng phần", base: 1, init: (d) => { d.S0 = d.man.x - BUILD[d.man.kind].half - 24; if (d.S0 < 9) { d.S0 = 9; } d.w = Math.abs(d.S0 - d.x) / 30; d.dur = d.w + STEP; },
      at: (t, d) => { if (t < d.w) { const dir = d.S0 > d.x ? 1 : -1; return { x: d.x + (d.S0 - d.x) * (t / d.w), dir: dir, o: walkO(t * 1.3, dir) }; } return stepAt(Math.min(STEP, t - d.w), d.man, d.i, d.S0); } };
    return A;
  });
})();
