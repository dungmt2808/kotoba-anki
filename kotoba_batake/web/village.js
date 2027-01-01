/* ことば畑 1.39 — Công trình của làng: hai cảnh ngoài trời "Làng" + "Đồi trên làng", bảng chọn công trình, thẻ từng công trình, khánh thành.
   Dữ liệu: data.vil (vil_core.view). Lệnh gửi Python: vil:get · vil:start:<id>:<giá> · vil:up:<id>:<giá> · vil:seen:<id>.
   home.js gọi bg() (nền), list() (công trình + dân làng theo lớp), spots() (chỗ cho StackChan), at() (bấm trúng gì). */
"use strict";
var GardenVillage = (function () {
  const A = typeof GardenVilArt !== "undefined" ? GardenVilArt : null;
  const $ = (id) => document.getElementById(id);
  const SCENES = ["village", "hill"];
  const H0 = 28, HH = 76, FEST_MS = 7000;
  let H = null;
  let sel = "", more = false, msg = "", bad = false, loopT = 0, newsOnce = "", wait = false;
  const ring = {};                // công trình → lúc vừa bấm (chuông, nước phun, xích đu)
  let fest = null;                // {id, t0}
  let sign = "";                  // đã nhắc "xây xong" cho bộ này trong phiên

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) { e.className = cls; } if (text !== undefined) { e.textContent = text; } return e; }
  function data() { return (H && H.data && H.data()) || null; }
  function vil() { const d = data(); return (d && d.vil) || null; }
  function isVil(s) { return s === "village" || s === "hill"; }
  function scenes() { const v = vil(); return v ? v.scenes || [] : []; }
  function home() { return typeof GardenHome !== "undefined" ? GardenHome : null; }
  function main() { const g = home(); return g && g.mainScene ? g.mainScene() : "yard"; }
  function ui(k) { return typeof GardenUI !== "undefined" && GardenUI.get ? GardenUI.get(k) : "full"; }
  function still() { return ui("yard") !== "full"; }
  function hidden() { return ui("yard") === "hide"; }          // 1.39.1: ⚙ → Cảnh sân: Ẩn
  function sfx(n) { if (typeof GardenFX !== "undefined" && GardenFX.sound) { GardenFX.sound(n); } }
  
  function ddmm(s) { const p = String(s || "").split("-"); return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : ""; }
  function def(id) { const v = vil(); return v && v.defs ? v.defs[id] : null; }
  function rec(id) { const v = vil(); return (v && v.b && v.b[id]) || null; }
  function done(id) { const r = rec(id); return !!(r && r.d); }
  function jn(id) {                // tên theo "Ngôn ngữ trong vườn": {t, r, lang} | null (chỉ tiếng Việt)
    const d = def(id);
    if (!d) { return null; }
    if (typeof GardenLang === "undefined") { return { t: d.ja, r: d.kana !== d.ja ? d.kana : "", lang: "ja" }; }
    return GardenLang.item("vil", id, d.ja, d.kana);
  }

  // ---------------------------------------------------------------------
  // Cảnh
  // ---------------------------------------------------------------------
  function env(id, st, now) {
    const r = rec(id) || {}, h = (st && st.hour) || 12, cold = !!(st && (st.snow || st.cover));
    return { hour: h, night: !!(st && st.light < 0.55), snow: cold, ice: cold, windy: !!(st && (st.rain || st.snow)), still: still(), deco: !!r.u,
      season: A.seasonOf(new Date().getMonth() + 1), open: id === "tenmon" && (h >= 18.5 || h < 5) && !(st && (st.rain || st.snow)), ring: ring[id] || 0,
      rider: null };
  }
  // nền hai cảnh: T = công cụ màu của home.js {tone, snowy, grassC, leafC, fol, hash, md}
  function bg(ctx, S, ox, oy, now, sc, x0, x1, st, T) {
    const B = A.bx, BW = x1 - x0, X = (x) => ox + x, Y = (y) => oy + y, f = T.fol();
    const far = GardenSky.mix(st.hills, st.bottom, 0.45);
    for (let i = Math.floor(x0); i < x1; i++) {
      const a = sc === "hill" ? 15 + Math.round(5 * Math.sin(i / 29 + 1) + 3 * Math.sin(i / 11)) : 10 + Math.round(4 * Math.sin(i / 31 + 2) + 2 * Math.sin(i / 12));
      B(ctx, X(i), Y(H0 - a), 1, a, far, S);
    }
    for (let i = Math.floor(x0); i < x1; i++) {
      const a = 5 + Math.round(3 * Math.sin(i / 19 + (sc === "hill" ? 2 : 0)) + 1.6 * Math.sin(i / 7));
      B(ctx, X(i), Y(H0 - a), 1, a, st.hills, S);
    }
    B(ctx, X(x0), Y(H0), BW, HH - H0, st.ground, S);
    const leaf = T.leafC(T.tone("#3f9a4a", st, 0.3), st, f), leaf2 = T.leafC(T.tone("#2f7a3c", st, 0.3), st, f), trunk = T.tone("#6b3b1f", st, 0.35);
    const gap = sc === "hill" ? 47 : 38;                          // hàng cây xa
    for (let t = Math.floor(x0 / gap) * gap - gap; t < x1 + gap; t += gap) {
      const k = T.md(t / gap, 4), cx = t + 8 + k * 5, h = 9 + k % 3 * 2;
      if (cx > 0 && cx < 256 && sc === "village" && cx > 92 && cx < 112) { continue; }         // chừa cửa suối
      B(ctx, X(cx), Y(H0 - 3), 2, 6, trunk, S);
      for (let j = 0; j < h; j++) { const w = 3 + Math.round(4 * Math.sin(Math.PI * (j + 1) / (h + 1))); B(ctx, X(cx + 1 - w), Y(H0 - 2 - h + j), w * 2, 1, j < 2 && (st.snow || st.cover) ? "#f4f8ff" : (j + k) % 4 === 3 ? leaf2 : leaf, S); }
    }
    for (let i = 3 + Math.floor(x0 / 11) * 11; i < x1; i += 11) { B(ctx, X(i), Y(H0 + 4 + T.md(i * 7, 40)), 1, 1, st.grass, S); }
    const path = T.snowy(T.tone("#dcbf8a", st, 0.4), st, 0.6), path2 = T.snowy(T.tone("#c2a06a", st, 0.4), st, 0.6);
    if (sc === "village") {
      const w1 = T.tone(st.snow || st.cover ? "#bfe0f2" : "#5cb8f0", st, 0.35), w2 = T.tone("#a9dcff", st, 0.4), shore = T.snowy(T.tone("#c9b88a", st, 0.4), st, 0.6);
      for (let y = H0; y < 66; y++) {                             // suối chảy từ đồi xuống hồ
        const q = (y - H0) / 38, cx = 106 - 18 * q - 26 * q * q + Math.sin(y / 5) * 1.5, w = 4 + q * 3;
        B(ctx, X(Math.round(cx - w) - 1), Y(y), Math.round(w * 2) + 2, 1, shore, S); B(ctx, X(Math.round(cx - w)), Y(y), Math.round(w * 2), 1, w1, S);
        if ((y + Math.floor(now / 180)) % 6 === 0) { B(ctx, X(Math.round(cx - 2 + (y % 3))), Y(y), 3, 1, w2, S); }
      }
      for (let y = 58; y < HH; y++) {                             // hồ: kéo hết sang trái
        const e = 20 + Math.round(48 * Math.sqrt(Math.max(0, 1 - Math.pow((70 - y) / 13, 2))));
        B(ctx, X(x0), Y(y), e - x0 + 2, 1, shore, S); if (y > 58) { B(ctx, X(x0), Y(y), e - x0, 1, w1, S); }
      }
      for (let i = Math.floor(x0 / 17) * 17; i < 62; i += 17) { const yy = 61 + T.md(i * 5, 14); B(ctx, X(Math.max(x0, i + Math.round(Math.sin(now / 1300 + i) * 2))), Y(yy), 5, 1, w2, S); }
      for (let y = 54; y < 60; y++) { const a = 110 + Math.round(2 * Math.sin(y)); B(ctx, X(a), Y(y), x1 - a, 1, y === 54 || y === 59 ? path2 : path, S); }
      const stone = T.snowy(T.tone("#d8d3c6", st, 0.4), st, 0.5), stone2 = T.snowy(T.tone("#b9b4a8", st, 0.4), st, 0.5);
      for (let y = 57; y < HH; y++) { const u = (y - 67) / 10, w = Math.round(40 * Math.sqrt(Math.max(0, 1 - u * u))); if (w > 0) { B(ctx, X(150 - w), Y(y), w * 2, 1, stone, S); for (let i = 150 - w + T.md(y * 5, 9); i < 150 + w; i += 9) { B(ctx, X(i), Y(y), 1, 1, stone2, S); } } }
    } else {
      for (let i = Math.floor(x0 / 9) * 9; i < x1; i += 9) { if (i < x0) { continue; } B(ctx, X(i), Y(H0 + 1), 1, 5, T.tone("#f4ead2", st, 0.4), S); B(ctx, X(i), Y(H0 + 2), Math.min(9, x1 - i), 1, T.tone("#e6d9bb", st, 0.4), S); }
      for (let i = Math.floor(x0); i < x1; i++) { const y = 57 + Math.round(2 * Math.sin(i / 24)); B(ctx, X(i), Y(y), 1, 5, path, S); B(ctx, X(i), Y(y), 1, 1, path2, S); B(ctx, X(i), Y(y + 4), 1, 1, path2, S); }
      if (!(st.snow || st.cover)) { for (let i = 5 + Math.floor(x0 / 13) * 13; i < x1; i += 13) { const y = H0 + 9 + T.md(i * 11, 38); if (y < 54 || y > 63) { B(ctx, X(i), Y(y), 1, 1, T.tone(["#ff8fb0", "#ffd23f", "#ffffff", "#c77dff"][T.md(i, 4)], st, 0.4), S); } } }
    }
  }
  // thuyền trên hồ (khi đã có bến thuyền)
  function boat(ctx, S, ox, oy, now, st) {
    if (!done("fune")) { return; }
    const t = still() ? 0.3 : now / 26000, x = -30 + Math.sin(t) * 46, dir = Math.cos(t) >= 0 ? 1 : -1, y = 70 + Math.round(Math.sin(now / 900)) * (still() ? 0 : 1), B = A.bx, K = A.C.ink;
    const px = (dx, w) => ox + (dir > 0 ? x + dx : x - dx - w);
    B(ctx, px(-9, 18), oy + y, 18, 1, K, S); B(ctx, px(-8, 16), oy + y, 16, 2, A.C.wood3, S); B(ctx, px(-8, 16), oy + y + 1, 16, 1, A.C.wood, S); B(ctx, px(-7, 14), oy + y + 2, 14, 1, K, S);
    B(ctx, px(0, 1), oy + y - 13, 1, 13, K, S);
    for (let j = 0; j < 10; j++) { B(ctx, px(2, 1), oy + y - 12 + j, 1, 1, A.C.white, S); B(ctx, px(2, Math.ceil(j * 0.7) + 1), oy + y - 12 + j, Math.ceil(j * 0.7) + 1, 1, j === 5 || j === 6 ? A.C.red : A.C.white, S); }
    B(ctx, px(-9, 18), oy + y + 3, 18, 1, "#a9dcff", S);
  }

  // dân làng: khách đã gặp (Album khách) tới chơi, nhiều dần theo số công trình đã xong
  const WALKERS = ["neko", "tanuki", "kitsune", "shika", "tsuru", "okojo", "kaeru", "suzume", "sagi", "kamome"];
  function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function salt(s) { let h = 7; for (const ch of String(s)) { h = (h * 31 + ch.charCodeAt(0)) % 100003; } return h; }
  function folk(sc) {
    const d = data(), v = vil(), G = typeof GardenGuests !== "undefined" ? GardenGuests : null;
    if (!d || !v || !G || ui("pets") === "off") { return []; }
    const met = ((d.guests && d.guests.list) || []).filter((x) => x.met && WALKERS.indexOf(x.id) >= 0 && G._spr[x.id]).map((x) => x.id);
    const here = v.order.filter((id) => v.defs[id].scene === sc && done(id));
    const n = Math.min(4, met.length, Math.ceil(here.length * 0.7));
    if (!n) { return []; }
    const seed = salt(v.today + sc), out = [], pool = met.slice();
    for (let i = 0; i < n; i++) {
      const id = pool.splice(Math.floor(hash(seed + i * 7.3) * pool.length), 1)[0], p = A.POS[here[Math.floor(hash(seed + i * 3.7) * here.length)]];
      const lo = sc === "village" ? 112 : 12;
      const ax = Math.max(lo, Math.min(244, p.x + p.w / 2 - 22 + hash(seed + i) * 12)), bx = Math.max(lo, Math.min(246, ax + 22 + hash(seed + i * 5) * 26)), y = 60 + Math.floor(hash(seed + i * 11) * 14);
      out.push({ vil: true, folk: id, ax: ax, bx: bx, y: y, base: y, ph: hash(seed + i * 2.3) * 40, slow: 9 + hash(seed + i) * 6 });
    }
    return out;
  }
  function drawFolk(ctx, S, ox, oy, e, now) {
    const G = GardenGuests, f = G._spr[e.folk];
    if (!f) { return; }
    const T = now / 1000 / e.slow + e.ph, q = T % 4, mv = (q > 1 && q < 2) || q > 3, k = q < 1 ? 0 : q < 2 ? q - 1 : q < 3 ? 1 : 4 - q, move = mv && !still();
    const keys = Object.keys(f), w = move && f.walk0 ? (Math.floor(now / 220) % 2 ? "walk1" : "walk0") : f.sit ? "sit" : f.stand ? "stand" : f.walk0 ? "walk0" : keys[0];
    const rows = f[w] || f[keys[0]], x = ox + e.ax + (e.bx - e.ax) * (still() ? 0 : k) - rows[0].length / 2, y = oy + e.y - rows.length, hop = move && !f.walk0 ? Math.abs(Math.sin(now / 160)) * 2 : 0;
    ctx.globalAlpha = 0.2; A.bx(ctx, x + 2, oy + e.y - 1, Math.max(1, rows[0].length - 4), 1, A.C.ink, S); ctx.globalAlpha = 1;
    G.paint(ctx, rows, x, y - hop, S, q > 2, 1);
  }

  // công trình của cảnh theo lớp (chân đứng nhỏ vẽ trước)
  function list(sc) {
    const v = vil();
    if (!v || !A) { return []; }
    return v.order.filter((id) => v.defs[id].scene === sc).map((id) => ({ id: id, base: A.POS[id].b })).sort((a, b) => a.base - b.base);
  }
  function drawOne(ctx, S, ox, oy, id, now, st, lights, life) {
    const p = A.POS[id], x = p.x, y = p.b - p.h, v = vil(), r = rec(id), e = env(id, st, now);
    if (r && r.d) {
      if (id === "buranko" && life === "v_buranko") { e.rider = {}; }
      A.building(ctx, S, ox + x, oy + y, id, now, e);
      if (e.night && lights) {
        (A.LIGHTS[id] || []).concat(e.deco ? A.DECO_LIGHTS[id] || [] : []).forEach((l) => lights.push({ x: x + l[0], y: y + l[1], r: l[2] }));
      }
      return;
    }
    if (r) {
      A.site(ctx, S, ox + x, oy + y, id, r.k, now, e);
      if (v.cur === id) {
        const pc = Math.round((p.h + 2) * r.k);
        A.bar(ctx, S, ox + x + p.w / 2, oy + Math.max(2, p.b - Math.max(12, pc + 9) - 5), r.k);
      }
      return;
    }
    A.plot(ctx, S, ox + x, oy + y, id);
  }
  function under(ctx, S, ox, oy, sc, now, st) { if (sc === "village") { boat(ctx, S, ox, oy, now, st); } }
  // pháo giấy khánh thành + dải băng (lớp trên cùng)
  function over(ctx, S, ox, oy, sc, now, st) {
    if (!fest || now - fest.t0 > FEST_MS || def(fest.id).scene !== sc) { return; }
    const p = A.POS[fest.id], t = (now - fest.t0) / 1000, cx = p.x + p.w / 2, B = A.bx;
    if (still()) { return; }          // 1.39.1: Đứng yên / Mờ chỉ vẽ lại mỗi 30 giây → dải ruy băng nằm lại trên công trình; chỉ báo bằng chữ
    if (t < 1.2) { const k = Math.min(1, t / 0.5), w = (p.w + 8) / 2 * (1 - Math.max(0, (t - 0.7) / 0.5)); [-1, 1].forEach((d) => B(ctx, ox + cx + (d > 0 ? 0 : -w), oy + p.b - 9, w * k, 3, A.C.red, S)); B(ctx, ox + cx - 2, oy + p.b - 11, 5, 6, A.C.gold, S); }
    for (let i = 0; i < 70; i++) {
      const q = t - 0.6 - hash(i * 1.7) * 2.6; if (q < 0 || q > 3) { continue; }
      const a = -Math.PI / 2 + (hash(i * 3.1) - 0.5) * 2.2, sp = 26 + hash(i * 5.9) * 26, x = cx + Math.cos(a) * sp * q * 0.9 + Math.sin(q * 5 + i) * 2, y = p.b - p.h * 0.7 + Math.sin(a) * sp * q + 15 * q * q;
      if (y < 75) { ctx.globalAlpha = q > 2.4 ? (3 - q) / 0.6 : 1; B(ctx, ox + x, oy + y, 1 + (i % 2), 1 + (Math.floor(now / 120 + i) % 2), [A.C.red, A.C.gold, A.C.water, A.C.leaf3, A.C.pink, A.C.violet][i % 6], S); }
    }
    ctx.globalAlpha = 1;
  }
  // StackChan: chỗ của công trình đã xong, như chỗ món đồ (life.js target)
  const ON = { hashi: [19, 6], fune: [10, 25], buranko: [12, 20], ki: [31, 31] };
  function spots(sc, ids) {
    if (!ids || !ids.length || !A) { return []; }
    return list(sc).filter((o) => done(o.id) && (ids === "*" || ids.indexOf("vil_" + o.id) >= 0)).map((o) => {
      const p = A.POS[o.id], top = p.b - p.h, on = ids !== "*" && ON[o.id];
      return { id: "vil_" + o.id, cx: on ? p.x + on[0] : p.x + p.w / 2, top: top, bottom: on ? top + on[1] : p.b, w: p.w, left: p.x, right: p.x + p.w, cell: "" };
    });
  }
  // StackChan đi trên cầu / ngồi xích đu: vị trí theo công trình (gọi mỗi khung hình, sửa chỗ vẽ — không đổi sổ)
  function lifeAt(e, act, now) {
    const on = act.indexOf("v_") === 0 && ON[act.slice(2)] ? A.POS[act.slice(2)] : null;
    if (on) { e.base = on.b + 0.5; }                 // đứng trên cầu / sàn: vẽ sau công trình
    if (still()) { return e; }
    if (act === "v_hashi") {
      const p = A.POS.hashi, t = (now / 11000) % 2, k = t < 1 ? t : 2 - t, x = 3 + k * 32;
      e.lx = p.x + x; e.y = p.b - p.h + 13 - 7 * Math.sin(Math.PI * (x + 0.5) / 38); e.base = p.b + 0.5; e.turn = t < 1 ? 1 : -1;
    } else if (act === "v_buranko") {
      const p = A.POS.buranko, a = Math.sin(now / 620) * 0.42; e.lx = p.x + 13 + Math.sin(a) * 15; e.y = p.b - p.h + 5 + Math.cos(a) * 15; e.base = p.b + 0.5;
    }
    return e;
  }
  function at(sc, ax, ay) {
    if (!vil() || !A) { return null; }
    const l = list(sc).reverse();
    for (const o of l) {
      const p = A.POS[o.id], r = rec(o.id), top = r && r.d ? p.b - p.h : r ? p.b - Math.max(14, p.h * r.k + 8) : p.b - 11;
      if (ax >= p.x - 1 && ax <= p.x + p.w + 1 && ay >= top - 1 && ay <= p.b + 1) { return o.id; }
    }
    return null;
  }
  function tip(id) {
    const d = def(id), r = rec(id);
    if (!d) { return ""; }
    return r && r.d ? d.name + " (bấm để xem)" : r ? d.name + " đang xây: " + r.t + "/" + d.cong + " ngày công" : "Đất trống · bấm để chọn công trình";
  }

  // ---------------------------------------------------------------------
  // Thẻ nhỏ của một công trình đã xong (bấm trên cảnh)
  // ---------------------------------------------------------------------
  const PLAY = { tokei: ["bell", "Gõ chuông"], funsui: ["splash", "Phun nước"], buranko: ["flip", "Đẩy xích đu"] };
  function play(id) { ring[id] = Date.now(); sfx(PLAY[id][0]); }
  function known() { const d = data(), c = d && d.stats && d.stats.counts; return c && c.length ? (c[3] || 0) + (c[4] || 0) : 0; }
  function closeCard() { const c = $("kb-vil-card"); if (c) { c.hidden = true; } }
  function hit(id, ev) {
    const r = rec(id);
    if (!(r && r.d)) { closeCard(); open(); return; }
    if (PLAY[id]) { play(id); } else { sfx("boop"); }
    card(id, ev);
  }
  function card(id, ev) {
    const d = def(id), r = rec(id);
    if (typeof GardenLife !== "undefined" && GardenLife.closeCard) { GardenLife.closeCard(); }
    if (typeof GardenFinds !== "undefined" && GardenFinds.closeCard) { GardenFinds.closeCard(); }
    let c = $("kb-vil-card");
    if (!c) {
      c = el("div", "kb-find-card kb-scene-card kb-vil-card"); c.id = "kb-vil-card"; c.setAttribute("role", "status");
      c.addEventListener("click", (e) => e.stopPropagation());
      ($("kb-app") || document.body).appendChild(c);
    }
    c.textContent = ""; c.setAttribute("data-id", id);
    const top = c.appendChild(el("div", "kb-find-top"));
    const t = el("div", "kb-find-txt"), n = jn(id);
    const a = t.appendChild(el("div", "kb-find-ja", n ? n.t : d.name)); a.setAttribute("lang", n ? n.lang : "vi");
    t.appendChild(el("div", "kb-find-kana", n ? (n.r ? n.r + " · " : "") + d.name : "Công trình của làng"));
    top.appendChild(t);
    const x = top.appendChild(el("button", "kb-pin-x", "✕")); x.type = "button"; x.setAttribute("aria-label", "Đóng"); x.addEventListener("click", closeCard);
    c.appendChild(el("div", "kb-find-line", d.use));
    if (id === "tosho") { c.appendChild(el("div", "kb-find-line", "Trên kệ: " + kbXu(known()) + " cuốn")); }
    c.appendChild(el("div", "kb-find-line kb-vil-when", "Xây xong " + ddmm(r.d)));
    const row = c.appendChild(el("div", "kb-life-btns"));
    if (PLAY[id]) { btn(row, PLAY[id][1], () => play(id)); }
    if (!r.u) { btn(row, "Trang hoàng · " + kbXu(d.up) + " xu", () => { closeCard(); askUp(id); }); }
    btn(row, "Công trình ▸", () => { closeCard(); open(); });
    c.hidden = false;
    const M = 8, cw = c.offsetWidth, ch = c.offsetHeight, px = ev && ev.clientX !== undefined ? ev.clientX : innerWidth / 2, py = ev && ev.clientY !== undefined ? ev.clientY : innerHeight / 3;
    c.style.left = Math.max(M, Math.min(innerWidth - cw - M, px + 12)) + "px";
    c.style.top = Math.max(M, Math.min(innerHeight - ch - M, py - ch - 10)) + "px";
  }
  function btn(row, text, fn, cls) {
    const b = row.appendChild(el("button", "kb-btn kb-btn-small" + (cls ? " " + cls : ""), text)); b.type = "button";
    b.addEventListener("click", (ev) => { ev.stopPropagation(); fn(b); });
    return b;
  }

  // ---------------------------------------------------------------------
  // Bảng "Công trình của làng"
  // ---------------------------------------------------------------------
  function pic(id, scale, mode, k) {             // mode: done / site / dark
    const p = A.POS[id], cv = document.createElement("canvas"), w = p.w + 8, h = p.h + 10;
    cv.width = w * scale; cv.height = h * scale; cv.className = "kb-vil-pic"; cv.setAttribute("aria-hidden", "true");
    const ctx = cv.getContext("2d"), e = { hour: 10.17, still: true, season: A.seasonOf(new Date().getMonth() + 1), deco: !!(rec(id) || {}).u };
    ctx.imageSmoothingEnabled = false;
    if (mode === "site") { A.site(ctx, scale, 4, 5, id, k, 0, e); } else { A.building(ctx, scale, 4, 5, id, 0, e); }
    if (mode === "dark") { ctx.globalCompositeOperation = "source-in"; ctx.fillStyle = "#b9ab94"; ctx.fillRect(0, 0, cv.width, cv.height); }
    return cv;
  }
  function coins() { const d = data(); return (d && d.wallet && d.wallet.coins) || 0; }
  function nameBox(id) {
    const d = def(id), n = jn(id), b = el("div", "kb-vil-name");
    b.appendChild(el("b", "", d.name));
    if (n && n.t) { const j = b.appendChild(el("span", "kb-vil-ja", n.t)); j.setAttribute("lang", n.lang); if (n.r) { b.appendChild(el("span", "kb-vil-kana", n.r)); } }
    return b;
  }
  function build() {
    let pop = $("kb-vil-pop");
    if (pop) { return pop; }
    pop = el("div", "kb-le-pop kb-vil-pop"); pop.id = "kb-vil-pop"; pop.hidden = true;
    pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Công trình của làng");
    const head = pop.appendChild(el("div", "kb-le-head"));
    head.appendChild(el("b", "", "Công trình của làng"));
    head.appendChild(el("span", "kb-le-count", "")).id = "kb-vil-count";
    const x = head.appendChild(el("button", "kb-pin-x", "✕")); x.type = "button"; x.setAttribute("aria-label", "Đóng");
    x.addEventListener("click", (ev) => { ev.stopPropagation(); close(); });
    pop.appendChild(el("div", "kb-vil-body")).id = "kb-vil-body";
    pop.addEventListener("click", (ev) => ev.stopPropagation());
    ($("kb-app") || document.body).appendChild(pop);
    return pop;
  }
  function render() {
    const pop = $("kb-vil-pop"), v = vil();
    if (!pop || pop.hidden) { return; }
    if (!v) { close(); return; }
    $("kb-vil-count").textContent = v.done + "/" + v.total + " đã xong";
    const body = $("kb-vil-body"), keep = pop.scrollTop;
    body.textContent = "";
    const note = body.appendChild(el("div", "kb-le-note" + (bad ? " is-bad" : ""), msg)); note.id = "kb-vil-note"; note.setAttribute("aria-live", "polite");
    if (v.damaged) { note.textContent = "Chưa đọc được sổ của làng. Đóng vườn rồi mở lại nhé."; note.classList.add("is-bad"); return; }
    const cur = v.cur && def(v.cur) ? v.cur : "";
    if (cur) { body.appendChild(curBox(cur)); }
    if (v.opts.length) {
      if (cur) {
        const t = body.appendChild(el("button", "kb-link kb-vil-more", more ? "Ẩn các công trình khác ▴" : "Đổi sang công trình khác ▾")); t.type = "button"; t.id = "kb-vil-more"; t.setAttribute("aria-expanded", more ? "true" : "false");
        t.addEventListener("click", () => { more = !more; render(); });
      } else { body.appendChild(el("div", "kb-vil-h", v.done ? "Chọn công trình kế tiếp" : "Chọn công trình đầu tiên")); }
      if (!cur || more) {
        if (cur) { body.appendChild(el("div", "kb-vil-sub", def(cur).name + " sẽ tạm dừng, công và xu đã góp vẫn giữ nguyên.")); }
        else { body.appendChild(el("div", "kb-vil-sub", rule(v) + (v.bank !== "0" ? " Đang để dành " + v.bank + " công cho công trình này." : ""))); }
        const row = body.appendChild(el("div", "kb-vil-opts"));
        v.opts.forEach((id) => row.appendChild(optCard(id)));
      }
    } else if (!cur) { body.appendChild(el("div", "kb-vil-h", "Làng đã đủ " + v.total + " công trình")); }
    body.appendChild(el("div", "kb-vil-h kb-vil-h2", "Sổ công trình"));
    const g = body.appendChild(el("div", "kb-vil-grid"));
    v.order.forEach((id) => g.appendChild(cell(id)));
    if (sel && def(sel)) { body.appendChild(detail(sel)); }
    pop.scrollTop = keep;
  }
  function rule(v) { return v.level + " lượt ôn = 1 ngày công, mỗi ngày tối đa 1 công. Nghỉ thì công trình đứng chờ, không mất gì."; }
  function curBox(id) {
    const v = vil(), d = def(id), r = rec(id), b = el("div", "kb-vil-cur");
    b.appendChild(el("div", "kb-vil-frame")).appendChild(pic(id, 3, "site", r.k));
    const t = b.appendChild(el("div", "kb-vil-txt"));
    t.appendChild(nameBox(id));
    const bar = t.appendChild(el("div", "kb-vil-bar")); bar.setAttribute("role", "progressbar"); bar.setAttribute("aria-valuemin", "0"); bar.setAttribute("aria-valuemax", "100"); bar.setAttribute("aria-valuenow", String(Math.round(r.k * 100)));
    bar.appendChild(el("i")).style.width = Math.max(1, Math.round(r.k * 100)) + "%";
    t.appendChild(el("div", "kb-vil-line", r.t + " / " + d.cong + " ngày công · còn " + r.left));
    t.appendChild(el("div", "kb-vil-line", v.day >= 100 ? "Hôm nay đã đủ 1 công. Mai lại xây tiếp." : "Hôm nay: " + v.n + "/" + v.level + " lượt ôn"));
    t.appendChild(el("div", "kb-vil-sub", rule(v)));
    const row = t.appendChild(el("div", "kb-life-btns")); btn(row, "Ra xem ▸", () => go(d.scene));
    return b;
  }
  function optCard(id) {
    const v = vil(), d = def(id), r = rec(id), price = (v.price || {})[id] || 0, c = el("div", "kb-vil-opt"); c.setAttribute("data-id", id);
    c.appendChild(el("div", "kb-vil-size", d.sizeName));
    c.appendChild(el("div", "kb-vil-frame")).appendChild(pic(id, 3, "done"));
    c.appendChild(nameBox(id));
    c.appendChild(el("div", "kb-vil-use", d.use));
    c.appendChild(el("div", "kb-vil-line", r ? "Đã góp " + r.t + " / " + d.cong + " ngày công" : d.cong + " ngày công"));
    const short = price > coins();
    const b = btn(c, r ? "Xây tiếp" : "Khởi công · " + kbXu(price) + " xu", () => askStart(id), "kb-vil-go");
    b.disabled = short; if (short) { c.appendChild(el("div", "kb-vil-sub kb-vil-short", "Thiếu " + kbXu(price - coins()) + " xu")); }
    return c;
  }
  function cell(id) {
    const d = def(id), r = rec(id), b = el("button", "kb-vil-cell" + (r && r.d ? " is-done" : r ? " is-site" : "") + (sel === id ? " is-sel" : "")); b.type = "button"; b.setAttribute("data-id", id);
    b.appendChild(pic(id, 1, r && r.d ? "done" : "dark"));
    b.appendChild(el("span", "", d.name));
    b.setAttribute("aria-pressed", sel === id ? "true" : "false");
    b.addEventListener("click", () => { sel = sel === id ? "" : id; render(); });
    return b;
  }
  function detail(id) {
    const v = vil(), d = def(id), r = rec(id), b = el("div", "kb-vil-detail"); b.id = "kb-vil-detail";
    b.appendChild(nameBox(id));
    b.appendChild(el("div", "kb-vil-use", d.use));
    if (r && r.d) {
      b.appendChild(el("div", "kb-vil-line", "Xây xong " + ddmm(r.d) + (r.u ? " · trang hoàng " + ddmm(r.u) : "")));
      const row = b.appendChild(el("div", "kb-life-btns"));
      if (!r.u) { const u = btn(row, "Trang hoàng · " + kbXu(d.up) + " xu", () => askUp(id), "kb-vil-up"); u.disabled = d.up > coins(); u.title = "Thêm đèn, hoa, cờ cho công trình"; if (u.disabled) { b.appendChild(el("div", "kb-vil-sub", "Thiếu " + kbXu(d.up - coins()) + " xu")); } }
      btn(row, "Ra xem ▸", () => go(d.scene));
    } else if (r) { b.appendChild(el("div", "kb-vil-line", (v.cur === id ? "Đang xây: " : "Tạm dừng: ") + r.t + " / " + d.cong + " ngày công")); }
    else { b.appendChild(el("div", "kb-vil-line", d.sizeName + " · " + d.cong + " ngày công · " + kbXu(d.xu) + " xu" + (v.opts.indexOf(id) >= 0 ? "" : " · chưa tới lượt chọn"))); }
    return b;
  }
  function pay(o) { if (o.price > 0 && typeof GardenUI !== "undefined" && GardenUI.ask) { GardenUI.ask(o); } else { o.then(); } }
  function askStart(id) {
    const v = vil(), d = def(id), price = (v.price || {})[id] || 0;
    pay({ title: "Khởi công " + d.name + "?", price: price, yes: "Khởi công", note: d.cong + " ngày công. Trả xu một lần, không có hạn chót.", then: () => send("start:" + id + ":" + price) });
  }
  function askUp(id) { const d = def(id); pay({ title: "Trang hoàng " + d.name + "?", price: d.up, yes: "Trang hoàng", note: "Thêm đèn, hoa, cờ. Chỉ để ngắm.", then: () => send("up:" + id + ":" + d.up) }); }
  function send(c) { if (wait) { return; } wait = true; setTimeout(() => { wait = false; }, 1500); H.send("vil:" + c); }

  function result(res) {                // trả lời của vil:*
    const d = data();
    wait = false;
    if (!d || !res) { return; }
    if (res.wallet) { d.wallet = res.wallet; }
    if (res.vil) { d.vil = res.vil; if (typeof GardenGreet !== "undefined" && GardenGreet.villageNews) { GardenGreet.villageNews(); } }
    if (res.life && d.life) { Object.keys(res.life).forEach((k) => { d.life[k] = res.life[k]; }); if (typeof GardenLife !== "undefined" && GardenLife.rethink) { GardenLife.rethink(); } }
    if (!res.ok) {
      msg = res.msg || ""; bad = !!msg;
      if (msg && !opened() && H.toast) { H.toast(msg); }
    } else if (res.act === "start") {
      const c = def(res.id); msg = c.name + " khởi công rồi!"; bad = false; more = false; sel = ""; sfx("hammer");
      if (d.vil && d.vil.cur !== res.id) { msg = ""; }
    } else if (res.act === "up") { ring[res.id] = Date.now(); msg = def(res.id).name + " đã được trang hoàng."; bad = false; sfx("harvest"); if (!opened() && H.toast) { H.toast("[i:sparkle] " + msg); } }
    const g = home();
    if (g && g.dataChanged) { g.dataChanged(); }
    if (H.changed) { H.changed(); }
    sync(); render();
  }

  // ---------------------------------------------------------------------
  // Mở / đóng, chip ở hàng dưới dải cảnh, khánh thành
  // ---------------------------------------------------------------------
  function opened() { const p = $("kb-vil-pop"); return !!(p && !p.hidden); }
  function open() {
    if (!vil() || !A) { return; }
    const pop = build();
    closeCard(); msg = ""; bad = false; more = false; sel = "";
    if (hidden()) { const v = vil(); v.show.forEach((id) => H.send("vil:seen:" + id)); v.show = []; }      // 1.39.1: sân Ẩn → xem ở bảng là đã xem, khỏi nhắc mãi
    if (pop.hidden) { pop.hidden = false; H.send("vil:get"); }
    render(); pop.scrollTop = 0;
  }
  function close() { const p = $("kb-vil-pop"); if (p) { p.hidden = true; } }
  function go(sc) { close(); closeCard(); const g = home(); if (g) { if (g.isOpen && g.isOpen()) { g.close(); } if (g.showMain) { g.showMain(sc); } } window.scrollTo(0, 0); sync(); }
  function fromNews() { const v = vil(); if (!v) { return; } if (v.show.length && !hidden()) { go(def(v.show[0]).scene); return; } open(); }
  function sync() {
    const bar = $("kb-scene-bar");
    if (!bar) { return; }
    let b = $("kb-vil-chip");
    if (!b) {
      b = el("button", "kb-yard-snap kb-vil-chip"); b.type = "button"; b.id = "kb-vil-chip"; b.hidden = true; b.setAttribute("aria-label", "Công trình của làng");
      b.appendChild(el("i", "kb-pi kb-pi-hammer")).setAttribute("aria-hidden", "true"); b.appendChild(el("span", "kb-vil-chip-t", ""));
      b.addEventListener("mousedown", (ev) => ev.preventDefault());
      b.addEventListener("click", (ev) => { ev.stopPropagation(); if (opened()) { close(); } else { open(); } });
      bar.appendChild(b);
    }
    const v = vil(), on = !!(v && isVil(main()));
    b.hidden = !on;
    if (!on) { closeCard(); return; }
    const r = v.cur ? rec(v.cur) : null, t = r ? def(v.cur).name + " " + Math.round(r.k * 100) + "%" : v.opts.length ? "Chọn công trình" : "Công trình " + v.done + "/" + v.total;
    const s = b.querySelector(".kb-vil-chip-t"); if (s.textContent !== t) { s.textContent = t; }
    b.classList.toggle("is-hot", !r && v.opts.length > 0);
    b.title = r ? r.t + " / " + def(v.cur).cong + " ngày công" : "Công trình của làng";
  }
  function idle() {
    if (document.hidden) { return false; }
    if (typeof GardenGreet !== "undefined" && GardenGreet.isGreeting && GardenGreet.isGreeting()) { return false; }
    if (["kb-panel", "kb-game", "kb-home", "kb-paper", "kb-cal", "kb-ui", "kb-fields", "kb-vil-pop"].some((id) => { const e = $(id); return e && !e.hidden; })) { return false; }
    return !document.querySelector(".kb-tour:not([hidden]), .kb-le-pop:not([hidden])");
  }
  function tick() {
    const v = vil();
    if (!v || !v.show || !v.show.length || !idle()) { return; }
    const id = v.show[0], d = def(id), now = Date.now();
    if (fest && now - fest.t0 < FEST_MS) { return; }
    // 1.39.1: cảnh sân đang Ẩn thì để dành khánh thành (trước đây so nhầm với "off" → nổ lúc không ai thấy rồi ghi là đã xem)
    if (main() === d.scene && !hidden()) {
      fest = { id: id, t0: now }; v.show = v.show.slice(1); sfx("harvest");
      const n = jn(id); if (H.toast) { H.toast("[i:sparkle] " + d.name + (n && n.t ? " · " + n.t : "") + " khánh thành!", null, 5000); }
      H.send("vil:seen:" + id); sync();
    } else if (sign !== v.show.join()) {
      sign = v.show.join(); if (H.toast) { H.toast("[i:hammer] " + d.name + " xây xong rồi! Ra xem ▸", () => (hidden() ? open() : go(d.scene)), 7000); }
    }
  }
  function renderData() { sync(); render(); }
  function onKey(ev) {
    if (ev.key !== "Escape" || ev.defaultPrevented) { return; }
    if (typeof GardenUI !== "undefined" && GardenUI.asking && GardenUI.asking()) { return; }
    const c = $("kb-vil-card");
    if (c && !c.hidden) { ev.stopImmediatePropagation(); ev.preventDefault(); closeCard(); return; }
    if (opened()) { ev.stopImmediatePropagation(); ev.preventDefault(); close(); }
  }
  return {
    init: function (helpers) {
      H = helpers;
      document.addEventListener("keydown", onKey, true);
      document.addEventListener("click", () => { closeCard(); });
      if (typeof GardenLang !== "undefined" && GardenLang.onChange) { GardenLang.onChange(() => { render(); closeCard(); }); }
      if (!loopT) { loopT = setInterval(() => { try { tick(); } catch (e) { /* bỏ qua */ } }, 1000); }
    },
    isVil: isVil, scenes: scenes, names: () => (vil() || {}).names || {}, bg: bg, list: list, drawOne: drawOne, folk: folk, drawFolk: drawFolk, under: under, over: over,
    spots: spots, lifeAt: lifeAt, at: at, tip: tip, hit: hit, closeCard: closeCard, open: open, close: close, isOpen: opened, fromNews: fromNews, go: go, sync: sync, render: renderData, result: result,
    SCENES: SCENES, _fest: () => fest, _tick: tick, _ring: ring, _known: known, _spr: A
  };
})();
if (typeof window !== "undefined") { window.GardenVillage = GardenVillage; }
