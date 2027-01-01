// 1.39.0: giao diện Công trình của làng trong Chromium (web/*.js của add-on, dữ liệu giả).
// A. hình: 12 công trình × ngày / đêm × tuyết × trang hoàng × 4 mùa — vẽ được, không bị cắt ở mép ô, đang xây thấy dần từ dưới lên;
// B. cảnh: quét mọi giờ / thời tiết / cỡ màn / hiệu ứng × 0, nửa, đủ công trình — không ném lỗi, không NaN, không vẽ ra ngoài;
// C. bấm: trúng đúng công trình ở giữa từng hình, StackChan có chỗ đứng trong cảnh;
// D. bảng: chọn / đổi / thiếu xu / trang hoàng gửi đúng lệnh, bấm đúp chỉ gửi một lần, một Esc một lớp, chữ 6 thứ tiếng;
// E. khánh thành: chỉ nổ khi đang ở đúng cảnh, không đè lên bảng khác, báo Python một lần.
// Chạy: node test_139.js ADDON
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ADDON = path.resolve(process.argv[2]);
const results = []; const ok = (c, m) => { results.push(!!c); console.log((c ? '✓ ' : '✗ ') + m); };
const FILES = ['diag', 'prefs', 'fix', 'icons', 'sky', 'season', 'fx', 'music', 'games', 'fields', 'season_art', 'rare_art', 'nha_art', 'pets', 'guests', 'finds_art', 'finds', 'life', 'village_art', 'village', 'joy', 'glang', 'home'];
const { execFileSync } = require('child_process');
const PY = `import sys, json, datetime
sys.path.insert(0, sys.argv[1])
import vil_core as V, lang_core as L, life_core as F
D = datetime.date(2027, 1, 1)
def book(done, up, cur, pts):
    s = V.empty(); s["from"] = D.isoformat()
    for i, b in enumerate(done): s["b"][b] = {"s": "2026-10-01", "x": 1, "c": 0, "d": "2026-12-%02d" % (i + 1), "u": "2026-12-20" if b in up else ""}
    if cur: s["b"][cur] = {"s": "2026-12-20", "x": 1, "c": pts, "d": "", "u": ""}; s["cur"] = cur; s["m"] = 30
    return V.view(s, D, {D.isoformat(): 12})
A = list(V.BUILDINGS)
print(json.dumps({"new": book([], [], "", 0), "mid": book(["hashi", "panya", "buranko"], ["panya"], "tokei", 500), "full": book(A, A, "", 0), "free": book(["hashi", "panya"], [], "", 0), "lang": L.bundle(), "defs": F.view_defs() if hasattr(F, "view_defs") else {k: dict(v, hours=[list(h) for h in v["hours"]], need=list(v.get("need", ()))) for k, v in F.ACTS.items()}}, ensure_ascii=False))`;
const DATA = JSON.parse(execFileSync('python3', ['-c', PY, ADDON], { maxBuffer: 1 << 26 }).toString());
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1300, height: 900 } }), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.setContent('<html><body><div id="kb-app"><canvas id="kb-yard"></canvas><div id="kb-scene-bar"></div><div id="kb-panel" hidden></div></div></body></html>');
  await pg.addStyleTag({ content: fs.readFileSync(path.join(ADDON, 'web', 'garden.css'), 'utf8') });
  for (const f of FILES) {
    let src = fs.readFileSync(path.join(ADDON, 'web', f + '.js'), 'utf8');
    if (f === 'home') { src = src.replace('_lib: () => ({ SPR,', '_lib: () => ({ drawOutdoor, outdoorList, spotsFor, setH: (h) => { H = h; }, SPR,'); }
    await pg.addScriptTag({ content: src });
  }
  await pg.evaluate((D) => {
    window.D = D; window.sent = []; window.toasts = []; window.main = 'village';
    window.data = { vil: D.new, lang: D.lang, life: { defs: D.defs, can: {}, today: '2027-01-01' }, stats: { counts: [1, 2, 3, 40, 5] }, guests: { list: ['neko', 'tanuki', 'kitsune', 'shika', 'tsuru'].map((id) => ({ id, met: true })) },
      wallet: { coins: 9000, home: { house: 7, style: 'classic', rooms: [], yard: [], room: [] }, more: {} }, catalog: { items: [], themes: [], rooms: [] } };
    GardenHome._lib().setH({ data: () => window.data, send: () => {} });
    GardenHome.mainScene = () => window.main;
    GardenVillage.init({ data: () => window.data, send: (c) => window.sent.push(c), toast: (t, f) => window.toasts.push([t, f]) });
  }, DATA);

  console.log('— hình');
  const art = await pg.evaluate(() => {
    const A = GardenVilArt, out = { n: 0, empty: [], cut: [], grow: [] };
    const px = (cv) => cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    A.ids.forEach((id) => {
      const p = A.POS[id];
      for (const night of [0, 1]) for (const snow of [0, 1]) for (const deco of [0, 1]) for (const season of ['spring', 'summer', 'autumn', 'winter']) {
        const cv = A.sprite(id, { night, snow, deco, ice: snow, open: night && !snow, season }), d = px(cv); out.n++;
        let c = 0; for (let i = 3; i < d.length; i += 4) { if (d[i]) { c++; } } if (c < p.w * p.h * 0.2) { out.empty.push(id + c); }
        if (cv.width !== p.w + 2 || cv.height !== p.h + 2) { out.cut.push(id + ' cỡ'); }
      }
      // đang xây: số điểm của công trình tăng dần theo tiến độ
      let last = -1;
      for (const k of [0, 0.25, 0.5, 0.75, 1]) {
        const cv = document.createElement('canvas'); cv.width = p.w + 20; cv.height = p.h + 30; const c = cv.getContext('2d');
        A.site(c, 1, 10, 15, id, k, 0, { hour: 10, season: 'summer' }); const d = px(cv); let n = 0; for (let i = 3; i < d.length; i += 4) { if (d[i]) { n++; } }
        if (n < last) { out.grow.push(id + k); } last = n;
      }
    });
    return out;
  });
  ok(art.n === 384 && !art.empty.length && !art.cut.length, `${art.n} hình tĩnh (12 công trình × đêm × tuyết × trang hoàng × 4 mùa) ${art.empty.concat(art.cut).join(' ')}`);
  ok(!art.grow.length, 'đang xây: càng nhiều công càng thấy nhiều công trình ' + art.grow.join(' '));

  console.log('— cảnh');
  const sweep = await pg.evaluate(() => {
    const L = GardenHome._lib(), out = { n: 0, bad: [], err: [] };
    const cv = document.createElement('canvas'), real = cv.getContext('2d'); let where = '';
    const ctx = new Proxy(real, { get: (t, k) => { const v = t[k]; if (typeof v !== 'function') { return v; } return (...a) => { if (k === 'fillRect' || k === 'drawImage') { if (a.some((q) => typeof q === 'number' && !Number.isFinite(q))) { if (out.bad.length < 5) { out.bad.push(where + ' ' + k); } } } return v.apply(t, a); }; }, set: (t, k, v) => { if (k === 'fillStyle' && (v === undefined || String(v).indexOf('NaN') >= 0) && out.bad.length < 5) { out.bad.push(where + ' màu ' + v); } t[k] = v; return true; } });
    const ui = GardenUI_get = {}; window.GardenUI = { get: (k) => (k === 'yard' ? window._yard || 'full' : 'on'), glob: () => 'normal' };
    for (const key of ['new', 'mid', 'full']) { window.data.vil = window.D[key];
      for (const sc of ['village', 'hill']) for (const h of [0, 4.5, 6, 10, 15, 18.2, 20, 23.5]) for (const w of ['sunny', 'rain', 'snow', 'storm']) for (const wide of [0, 1]) for (const yard of ['full', 'still']) {
        where = [key, sc, h, w, wide, yard].join('/'); window._yard = yard;
        GardenSky.set('mode', 'fixed'); GardenSky.set('fixedHour', h); GardenSky.set('weather', w);
        const S = 1, ox = wide ? 190 : 0; cv.width = 256 + ox * 2; cv.height = 76 + (wide ? 30 : 0);
        try { L.drawOutdoor(ctx, S, ox, wide ? 30 : 0, 1.7e12 + h * 977, sc, { bgFrom: -ox, bgTo: 256 + ox, padTop: wide ? 30 : 0 }); out.n++; } catch (e) { if (out.err.length < 5) { out.err.push(where + ': ' + e.message); } }
      } }
    window._yard = 'full'; return out;
  });
  ok(sweep.n === 768 && !sweep.err.length, `${sweep.n} khung hình (giờ × thời tiết × màn hẹp / rộng × động / đứng yên × 0, nửa, đủ công trình) ${sweep.err.join(' | ')}`);
  ok(!sweep.bad.length, 'không toạ độ / màu hỏng ' + sweep.bad.join(' | '));

  console.log('— bấm + chỗ đứng');
  const hits = await pg.evaluate(() => {
    const A = GardenVilArt, out = []; window.data.vil = window.D.full;
    ['village', 'hill'].forEach((sc) => A.SCENE[sc].forEach((id) => { const p = A.POS[id]; if (GardenVillage.at(sc, p.x + p.w / 2, p.b - p.h / 2) !== id) { out.push(id + '→' + GardenVillage.at(sc, p.x + p.w / 2, p.b - p.h / 2)); } }));
    const sp = ['village', 'hill'].map((sc) => GardenHome._lib().spotsFor(sc, '*').length), none = (window.data.vil = window.D.new, GardenHome._lib().spotsFor('village', '*').length);
    return { out, sp, none, sky: GardenVillage.at('village', 100, 3), list: GardenHome._lib().outdoorList() };
  });
  ok(!hits.out.length && hits.sky === null, 'bấm giữa hình nào trúng công trình đó; bấm lên trời thì không ' + hits.out.join(' '));
  ok(hits.sp[0] === 6 && hits.sp[1] === 6 && hits.none === 0, 'chỗ cho StackChan: chỉ ở công trình đã xong');
  ok(hits.list.join() === 'yard,house,village', 'người mới: ◂ ▸ có thêm Làng, chưa có Đồi — ' + hits.list.join());

  ok(await pg.evaluate(() => ['hashi', 'fune', 'buranko', 'ki'].every((id) => { const p = GardenVilArt.POS[id], e = GardenVillage.lifeAt({ lx: 1, y: 40, base: 40 }, 'v_' + id, 5000); return e.base > p.b; }) && GardenVillage.lifeAt({ lx: 1, y: 40, base: 40 }, 'v_panya', 5000).base === 40), 'StackChan trên cầu / cầu gỗ / xích đu / nhà cây được vẽ trước công trình (không bị che)');
  console.log('— bảng');
  const P = (s) => pg.evaluate(s);
  await P('data.vil = D.new; sent.length = 0; GardenVillage.open(); 1');
  ok(await P('sent[0] === "vil:get" && document.querySelectorAll(".kb-vil-opt").length === 3 && document.querySelectorAll(".kb-vil-cell").length === 12 && !document.querySelector(".kb-vil-cur")'), 'lần đầu: 3 lựa chọn + sổ 12 ô');
  await P('window.asks = []; window.GardenUI.ask = (o) => { asks.push(o); o.then(); }; window.GardenUI.asking = () => false; 1');
  const first = await P('(() => { const c = document.querySelector(".kb-vil-opt"), b = c.querySelector(".kb-vil-go"); b.click(); b.click(); return { id: c.dataset.id, sent: sent.slice(1), ask: asks[0].price, t: asks[0].title }; })()');
  ok(first.sent.length === 1 && first.sent[0] === `vil:start:${first.id}:1500` && first.ask === 1500, `bấm đúp Khởi công: hỏi giá rồi gửi đúng một lệnh (${first.sent.join()})`);
  await P('GardenVillage.result({ ok: false, act: "start", msg: "Giá vừa đổi, xem lại rồi bấm lần nữa nhé.", vil: D.new }); 1');
  ok(await P('document.getElementById("kb-vil-note").textContent.includes("Giá vừa đổi") && document.getElementById("kb-vil-note").classList.contains("is-bad")'), 'Python từ chối → hiện lý do ngay trong bảng');
  await P('GardenVillage.result({ ok: true, act: "start", id: "tokei", paid: 8000, wallet: Object.assign({}, data.wallet, { coins: 1000 }), vil: D.mid, life: { can: { village: ["v_hashi"] } } }); 1');
  ok(await P('data.wallet.coins === 1000 && !!data.life.defs.neru && !!document.querySelector(".kb-vil-cur") && !document.querySelector(".kb-vil-opt") && document.querySelector(".kb-vil-bar").getAttribute("aria-valuenow") === "36"'), 'khởi công xong: ví mới, thanh tiến độ 5 / 14 công, lựa chọn gập lại, danh mục việc StackChan còn nguyên');
  await P('document.getElementById("kb-vil-more").click(); 1');
  ok(await P('[...document.querySelectorAll(".kb-vil-opt .kb-vil-go")].every((b) => b.disabled) && document.querySelectorAll(".kb-vil-short").length === 3'), 'còn 1.000 xu: cả ba nút khoá + ghi thiếu bao nhiêu');
  await P('data.wallet.coins = 90000; GardenVillage.render(); document.querySelector(".kb-vil-cell[data-id=hashi]").click(); sent.length = 0; GardenVillage.result({ ok: true, act: "get" }); document.querySelector(".kb-vil-up").click(); 1');
  ok(await P('sent.join() === "vil:up:hashi:3000"'), 'Trang hoàng gửi đúng lệnh + giá');
  await P('GardenVillage.close(); main = "village"; GardenVillage.sync(); 1');
  ok(await P('(() => { const c = document.getElementById("kb-vil-chip"); main = "village"; GardenVillage.sync(); const a = !c.hidden && c.textContent.includes("Tháp đồng hồ 36%"); main = "yard"; GardenVillage.sync(); return a && c.hidden; })()'), 'chip tiến độ chỉ hiện khi đang ở Làng');
  ok(await P('(() => { main = "village"; GardenVillage.open(); GardenVillage.hit("hashi", { clientX: 400, clientY: 300 }); const k = () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true, bubbles: true })); const c = document.getElementById("kb-vil-card"); const a = !c.hidden && GardenVillage.isOpen(); k(); const b = c.hidden && GardenVillage.isOpen(); k(); return a && b && !GardenVillage.isOpen(); })()'), 'một Esc một lớp: thẻ trước, bảng sau');
  ok(await P('(() => { data.vil = D.full; GardenVillage.hit("tosho", { clientX: 1290, clientY: 5 }); const c = document.getElementById("kb-vil-card"), r = c.getBoundingClientRect(); const t = c.textContent; GardenVillage.closeCard(); return t.includes("45 cuốn") && r.left >= 0 && r.right <= 1300 && r.top >= 0 && r.bottom <= 900; })()'), 'thẻ Thư viện: số từ đã thuộc, nằm gọn trong cửa sổ');
  const lang = await pg.evaluate(() => { GardenLang.setData({ gl: window.D.lang }); const r = {}; ['ja', 'en', 'zh', 'ko', 'de', 'fr', 'vi'].forEach((l) => { r[l] = Object.keys(window.D.lang.vil).filter((id) => { const d = window.D.full.defs[id], it = GardenLang.item('vil', id, d.ja, d.kana, l); return l === 'vi' ? it === null : it && it.t; }).length; }); return r; });
  ok(Object.values(lang).every((n) => n === 12), 'tên 12 công trình theo Ngôn ngữ trong vườn: ' + JSON.stringify(lang));
  for (const w of [1300, 700, 420]) { await pg.setViewportSize({ width: w, height: 800 }); await P('data.vil = D.mid; GardenVillage.open(); document.getElementById("kb-vil-more").click(); 1'); ok(await P('(() => { const p = document.getElementById("kb-vil-pop"), r = p.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && p.scrollWidth <= p.clientWidth + 1; })()'), `cửa sổ rộng ${w}: bảng vừa khung, không cuộn ngang`); await P('GardenVillage.close(); 1'); }

  console.log('— khánh thành');
  await P('data.vil = Object.assign({}, D.full, { show: ["fusha"] }); sent.length = 0; toasts.length = 0; main = "yard"; GardenVillage._tick(); GardenVillage._tick(); 1');
  ok(await P('toasts.length === 1 && typeof toasts[0][1] === "function" && !sent.length && !GardenVillage._fest()'), 'đang ở Sân vườn: nhắc một lần, có nút ra xem, chưa tính là đã xem');
  await P('main = "hill"; document.getElementById("kb-panel").hidden = false; GardenVillage._tick(); 1');
  ok(await P('!sent.length'), 'đang mở bảng ôn: chờ');
  await P('document.getElementById("kb-panel").hidden = true; GardenVillage._tick(); GardenVillage._tick(); 1');
  ok(await P('sent.join() === "vil:seen:fusha" && GardenVillage._fest().id === "fusha"'), 'ra tới Đồi: khánh thành, báo Python đúng một lần');
  ok(!errs.length, 'không lỗi trong trang ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(`${results.filter(Boolean).length}/${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.log('✗ ' + e.stack); process.exit(1); });
