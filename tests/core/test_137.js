// 1.37.0 — bộ máy "bé trên khung thẻ" (web/be.js + web/be_acts.js) + đồng hồ Giờ học, chạy bằng node với canvas giả.
//   1. mọi động tác × 6 bề ngang × 12 tháng: vẽ từ đầu đến cuối, không lỗi, không màu lạ / toạ độ hỏng; bé không ra khỏi canvas;
//   2. chọn việc theo mùa: 12 tháng × 400 lượt — việc theo mùa chỉ đúng tháng của nó, không lặp ngay việc vừa làm;
//   3. đổi bề ngang / thêm đồ xếp giữa chừng, chấm thẻ dồn dập, Đứng yên: không lỗi;
//   4. đồng hồ: 25 phút → nghỉ 5 phút → chờ → giờ học 2; tạm dừng; không động tay 3 phút thì chờ; Nghỉ luôn không tính giờ học;
//      sang ngày; 300 dữ liệu lưu hỏng; đồ xếp ba giờ nghỉ đầu không lặp ở cả 12 tháng.
// Chạy: node test_137.js ADDON
const fs = require('fs'), path = require('path'), vm = require('vm');
const ADDON = path.resolve(process.argv[2]); const results = [];
const ok = (c, m) => { results.push(!!c); console.log((c ? '  ✓ ' : '  ✗ ') + m); };
const bad = []; let drawn = 0, width = 0;
const COLOR = /^(#[0-9a-fA-F]{3,8}|rgba?\([\d.,\s]+\))$/;
const ctx = () => { const c = { fillStyle: '#000000', globalAlpha: 1, save() {}, restore() {}, clearRect() {}, translate() {}, rotate() {}, scale() {}, drawImage() {}, setTransform() {}, beginPath() {}, rect() {}, clip() {} };
  c.fillRect = (x, y, w, h) => { drawn++; if (![x, y, w, h].every(Number.isFinite) || !COLOR.test(c.fillStyle)) { bad.push([c.fillStyle, x, y, w, h].join(' ')); } }; return c; };
const canvas = () => { const c = ctx(); return { width: 0, height: 0, getContext: () => c, style: {}, hidden: false }; };
const store = {}; let NOW = Date.UTC(2027, 0, 5, 3, 0, 0);
class FakeDate extends Date { constructor(...a) { if (a.length) { super(...a); } else { super(NOW); } } static now() { return NOW; } }
const sb = { console, Math, JSON, Date: FakeDate, document: { getElementById: () => null, hidden: false, createElement: () => canvas(), addEventListener() {} }, window: { addEventListener() {} }, GardenPrefs: { get: (k) => store[k], set: (k, v) => { store[k] = v; } } };
vm.createContext(sb);
for (const f of ['be.js', 'be_acts.js']) { vm.runInContext(fs.readFileSync(path.join(ADDON, 'web', f), 'utf8'), sb, { filename: f }); }
const B = vm.runInContext('GardenBe', sb);
const THEMES = { 1: ['tet'], 2: ['tet'], 3: ['hanami'], 4: ['hanami'], 6: ['tsuyu'], 10: ['halloween'] };
const envOf = (m, h) => ({ month: m, hour: h === undefined ? 10 : h, day: 12, themes: THEMES[m] || [], rain: m === 6 ? 1 : 0, snow: m === 1 ? 1 : 0 });

console.log('== 1. mọi động tác');
{ const names = Object.keys(B.make(canvas(), { seed: 3, auto: false }).ACT).filter((k) => k !== 'xay');      // "xay" chỉ chạy khi có món đang xếp (mục 3)
   let runs = 0; const errs = [], out = new Set();
  const known = B.make(canvas(), {}).ACT;
  for (const w of [46, 60, 90, 152, 260, 400]) for (let i = 0; i < names.length; i++) {
    const m = 1 + (i + w) % 12, nd = known[names[i]].need || [12, 12]; if (nd[0] + nd[1] > w) { continue; }      // chỗ hẹp: bé không chọn việc đó
    const be = B.make(canvas(), { seed: 5 + i, auto: false, env: () => envOf(m, (i * 5) % 24) }); be.size(w);
    try { be.begin(names[i]); for (let t = 0; t < Math.min(be.ACT[names[i]].dur || 5, 20) + 0.5; t += 0.09) { be.tick(0.09); be.draw(); const s = be.state(); if (!(s.x >= -2 && s.x <= w + 2)) out.add(names[i] + '@' + w + ':' + Math.round(s.x)); } runs++; } catch (e) { errs.push(names[i] + '@' + w + ': ' + e.message); } }
  ok(names.length >= 50 && !errs.length, names.length + ' động tác × 6 bề ngang: ' + runs + ' lượt, không lỗi ' + errs.slice(0, 3).join(' | '));
  ok(drawn > 1e5 && !bad.length, drawn + ' lần vẽ: màu + toạ độ đều hợp lệ ' + [...new Set(bad)].slice(0, 3).join(' | '));
  ok(!out.size, 'bé không ra khỏi khoảng trống của nó ' + [...out].slice(0, 12).join(' ')); }

console.log('== 2. chọn việc theo mùa');
{ const ONLY = { laudai: [6, 7, 8], thong: [12], bingo: [9, 10, 11], dao: [3, 4, 5], mai: [1, 2], cam: [6], mambanh: [9, 10] }; const wrong = [], rep = []; let least = 99;
  for (let m = 1; m <= 12; m++) { const be = B.make(canvas(), { seed: 11 * m, auto: false, env: () => envOf(m, 10) }); be.size(260); const seen = new Set(); let prev = null;
    for (let i = 0; i < 400; i++) { const k = be.choose(); if (k === undefined || k === null) { continue; } be.begin(k); seen.add(k); if (ONLY[k] && ONLY[k].indexOf(m) < 0) wrong.push(m + ':' + k); if (k === prev && !be.ACT[k].base) rep.push(k); prev = k; }
    least = Math.min(least, seen.size); }
  ok(!wrong.length, 'việc theo mùa chỉ đúng tháng của nó ' + [...new Set(wrong)].slice(0, 5).join(' '));
  ok(least >= 12, 'tháng ít nhất cũng có ' + least + ' động tác khác nhau'); ok(!rep.length, 'không làm lại ngay việc vừa xong ' + [...new Set(rep)].slice(0, 4).join(' ')); }

console.log('== 3. bấm dồn, đổi cỡ giữa chừng');
{ let s = 99; const r = (n) => { s = (s * 16807) % 2147483647; return s % n; }; let err = ''; bad.length = 0;
  const be = B.make(canvas(), { seed: 21, env: () => envOf(1 + r(12), r(24)) }); be.size(200);
  try { for (let i = 0; i < 20000; i++) { const k = r(60); if (k === 0) be.size(46 + r(360)); else if (k < 5) be.grade(1 + r(4)); else if (k === 5) be.pet(); else if (k === 6) be.cheer(); else if (k === 7) be.still(r(2) === 1);
      else if (k === 8) be.flag(r(3) ? r(100) / 100 : -1); else if (k === 9) be.pin([...Array(r(4))].map(() => be.K.thing(Object.keys(be.K.BUILD)[r(10)], 0, r(6)))); be.tick(0.08); be.draw(); } } catch (e) { err = e.stack.slice(0, 300); }
  ok(!err && !bad.length, '20.000 khung hình với lệnh bừa: không lỗi ' + err + bad.slice(0, 2)); }

console.log('== 4. đồng hồ giờ học');
{ const P = () => B._pomo(), run = (sec, touch) => { for (let i = 0; i < sec; i++) { NOW += 1000; if (touch !== false && i % 60 === 0) B.touch(); B._step(1); } };
  B._begin(25); ok(P().ph === 'hoc' && P().left === 1500, 'bắt đầu 25 phút'); run(600); ok(Math.round(P().left) === 900, '10 phút học → còn 15');
  P().pause = true; run(300); ok(Math.round(P().left) === 900, 'tạm dừng 5 phút: đứng yên'); P().pause = false; B.touch();
  run(600, false); const l = P().left; ok(l >= 715 && l <= 725, 'bỏ đi 10 phút: chỉ trừ 3 phút đầu rồi chờ (' + l + ' giây)'); B.touch();
  run(Math.ceil(l)); ok(P().ph === 'nghi' && P().n === 1, 'hết giờ → nghỉ, xong 1 giờ học'); run(299); ok(P().ph === 'nghi', 'nghỉ đủ 5 phút'); run(2); ok(P().ph === 'doi', 'nghỉ xong → chờ người học');
  run(900, false); ok(P().ph === 'doi', 'chờ bao lâu cũng không tự chạy'); B.rate(3); ok(P().ph === 'hoc' && P().n === 1, 'chấm thẻ → giờ học thứ 2');
  run(60); const keep = Math.round(P().left); P(); B._step(0); store['kb-pomo'] = JSON.stringify(Object.assign(JSON.parse(store['kb-pomo']), { left: keep })); B._load(); ok(P().ph === 'hoc' && Math.round(P().left) === keep && P().n === 1, 'tắt rồi mở lại: còn nguyên ' + keep + ' giây');
  NOW += 86400e3; B.touch(); B._load(); ok(P().ph === 'off' && P().n === 0, 'mở lại hôm sau: bắt đầu lại từ đầu'); B._stop();
  let s = 7, err = ''; const r = (n) => { s = (s * 16807) % 2147483647; return s % n; }, V = [null, 1e99, -5, NaN, '', 'x', [], {}, true, '<img>', 25, 'hoc', 'nghi', 'doi', ['sach', 'zz'], [[]]];
  try { for (let i = 0; i < 300; i++) { const d = { d: P().d }; for (const k of ['set', 'ph', 'left', 'until', 'pause', 'n', 'b']) d[k] = V[r(V.length)]; store['kb-pomo'] = r(9) ? JSON.stringify(d) : '{hỏng'; B._load(); const p = P(); B._step(1);
      if ([15, 25, 45].indexOf(p.set) < 0 || !(p.left <= 2700 && p.left >= 0) || !(p.n >= 0 && p.n <= 99) || p.b.length > 3 || ['off', 'hoc', 'nghi', 'doi'].indexOf(P().ph) < 0) err = JSON.stringify(p); } } catch (e) { err = e.message; }
  ok(!err, '300 dữ liệu lưu hỏng: lọc sạch ' + err);
  const K = B.make(canvas(), {}).K, lap = []; for (let m = 1; m <= 12; m++) { const h = []; for (let i = 0; i < 3; i++) h.push(K.buildKind(envOf(m), h)); if (new Set(h).size < 3 || h.some((k) => !K.BUILD[k])) lap.push(m + ':' + h); } ok(!lap.length, 'ba giờ nghỉ đầu xếp ba món khác nhau ở cả 12 tháng ' + lap); }
const n = results.filter(Boolean).length; console.log('KẾT QUẢ: ' + n + '/' + results.length + (n === results.length ? ' — TẤT CẢ OK' : '')); process.exit(n === results.length ? 0 : 1);
