// 1.38: web/pets.js + web/life.js trong node — nhà có tầng 2 (toạ độ ảo x + 1000).
//   thú: 3 giờ giả lập × 6 cách xây — không lúc nào đứng trong tường / gian chưa xây, chỉ đổi tầng bằng cách mờ đi ở mép trước,
//        có ghé tầng 2, không kẹt; gian biến mất giữa chừng (đổi hồ sơ) thì về gian còn lại
//   StackChan: đổi tầng thì hiện ra ở gian đích, cùng tầng thì đi bộ; nhãn "ở tầng 2"; "Gọi về đây" giữ nguyên gian lúc gọi
// Chạy: node test_138.js ADDON
const fs = require('fs'), path = require('path'); const ADDON = process.argv[2];
const { execFileSync } = require('child_process');
let pass = 0, total = 0; const ok = (c, m) => { total++; if (c) pass++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };
global.window = global; const els = {};
const chip = { hidden: false, title: '', lab: { textContent: '' }, querySelector() { return this.lab; }, classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, style: {}, offsetWidth: 50, getBoundingClientRect: () => ({ left: 0, top: 0, right: 10, bottom: 10 }) };
global.document = { hidden: false, getElementById: (id) => els[id] || null, addEventListener() {}, createElement: () => ({ getContext: () => ctx, style: {} }), documentElement: { clientWidth: 1200 } };
const ctx = { fillRect() {}, save() {}, restore() {}, beginPath() {}, rect() {}, clip() {}, canvas: { width: 4000 }, globalAlpha: 1 };
let NOW = Date.UTC(2027, 0, 1, 3, 0, 0), seed = 7;
Date.now = () => NOW; Math.random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const sky = { hour: 10, rain: 0, snow: 0, light: 1 }; global.GardenSky = { state: () => sky };
global.GardenUI = { get: () => 'full' };
let view = 1, split = true;
global.GardenHome = { mainScene: () => 'house', shows: (r) => !split || (['parlor', 'library', 'attic'].includes(r) ? 2 : 1) === view };
for (const [f, n] of [['pets', 'GardenPets'], ['life', 'GardenLife']]) { eval(fs.readFileSync(path.join(ADDON, 'web', f + '.js'), 'utf8').replace('var ' + n, 'global.' + n)); }

console.log('   — thú nuôi');
const SEG = { kitchen: [10, 134], room: [158, 298], bedroom: [322, 446], parlor: [1010, 1134], library: [1158, 1298], attic: [1322, 1446] };
const ids = ['shiba', 'neko', 'kame', 'usagi', 'ahiru'].filter((i) => GardenPets.sprite(i));
const petData = (rooms) => ({ wallet: { home: { house: 7, rooms }, more_view: { pets: ids.map((id) => ({ id, state: 'ok', tier: 1, scene: 'room' })) } } });
function place(data, now) { return GardenPets.place(data, 'house', now, sky, null); }
const n0 = place(petData(['kitchen', 'bedroom']), NOW).length;
ok(n0 > 0, 'có ' + n0 + ' thú trong nhà');
const B = ['kitchen', 'bedroom'];
const inSeg = (rooms, x) => ['room'].concat(rooms).some((k) => x >= SEG[k][0] - 2.5 && x <= SEG[k][1] + 2.5);
// khe cửa giữa hai gian liền nhau đều mở
const door = (rooms, x) => [['kitchen', 'room'], ['room', 'bedroom'], ['parlor', 'library'], ['library', 'attic']].some(([a, b]) => (a === 'room' || rooms.includes(a)) && (b === 'room' || rooms.includes(b)) && x >= SEG[a][1] && x <= SEG[b][0]);
for (const ups of [[], ['attic'], ['parlor', 'attic'], ['library'], ['parlor', 'library'], ['parlor', 'library', 'attic']]) {
  const rooms = B.concat(ups), d = petData(rooms); let wall = [], jump = [], up = 0, steps = 0, still = 0, prev = {};
  for (let t = 0; t < 3 * 3600 * 10; t++) {
    NOW += 100; sky.hour = t % 72000 < 36000 ? 10 : 23;
    for (const e of place(d, NOW)) {
      const a = e.a, p = prev[e.p.id]; steps++;
      if (!Number.isFinite(a.x + a.y) || a.y < 40 || a.y > 90 || !(inSeg(rooms, a.x) || door(rooms, a.x))) { wall.push([e.p.id, a.x.toFixed(1), a.y.toFixed(1)].join('/')); }
      if (a.x >= 1000) { up++; }
      if (p && Math.abs(a.x - p.x) > 20 && !(a.stairs && a.stairs.up)) { jump.push([e.p.id, p.x.toFixed(0), a.x.toFixed(0)].join('→')); }
      if (a.stairs && NOW - a.stairs.t > 1200) { still++; }
      prev[e.p.id] = { x: a.x, y: a.y };
    }
  }
  const share = up / steps;
  ok(!wall.length && !jump.length && !still && (ups.length ? share > 0.03 : share === 0), (ups.join(' + ') || 'chưa có tầng 2') + ': ' + steps + ' bước, ' + Math.round(share * 100) + '% thời gian ở tầng 2, không xuyên tường' + (wall.length ? ' TƯỜNG ' + wall.slice(0, 3) : '') + (jump.length ? ' NHẢY ' + jump.slice(0, 3) : '') + (still ? ' KẸT ' + still : ''));
}
let lost = 0; const all = petData(B.concat(['parlor', 'library', 'attic'])), few = petData(B);
for (let k = 0; k < 400; k++) { for (let i = 0; i < 40; i++) { NOW += 100; place(all, NOW); } NOW += 100; for (const e of place(few, NOW)) { if (!(inSeg(B, e.a.x) || door(B, e.a.x))) lost++; } }
ok(!lost, 'đổi hồ sơ chưa có tầng 2 (400 lần): thú về ngay phần nhà đang có');

console.log('   — StackChan');
const defs = JSON.parse(execFileSync('python3', ['-c', 'import sys, json\nsys.path.insert(0, sys.argv[1])\nimport life_core as L\nprint(json.dumps(L.defs_view()))', ADDON], { encoding: 'utf8' }));
const homeActs = Object.keys(defs).filter((k) => defs[k].where === 'home'), can = {};
for (const r of ['room', 'kitchen', 'bedroom', 'parlor', 'library', 'attic']) { can[r] = homeActs.filter((k) => !(defs[k].need || []).length && (!defs[k].rooms || !defs[k].rooms.length || defs[k].rooms.includes(r))); }
ok(can.attic.includes('tenmado') && !can.room.includes('tenmado') && can.parlor.includes('gorogoro') && can.library.includes('honerabi'), 'việc riêng của gian chỉ làm được ở đúng gian đó');
const data = { life: { defs, can, today: '2027-01-01' }, wallet: { home: { house: 7, rooms: B.concat(['parlor', 'library', 'attic']) }, wear: { on: {} } }, catalog: { room_unlock: 5 } };
const L = GardenLife; L.init({ data: () => data, send() {} }); els['kb-life-chip'] = chip;
const spots = () => []; const opts = { spots, seen: false }; sky.hour = 10;
const run = (ms, sc) => { const r = []; for (let t = 0; t < ms; t += 100) { NOW += 100; L.place(sc || 'house', NOW, sky, opts); const a = L._actor(); if (a) r.push(a); } return r; };
L._force('gorogoro', 'parlor'); let tr = run(9000); let a = L._actor();
ok(a.loc === 'parlor' && a.x >= 1000 && a.x < 1146 && a.phase === 'do', 'Nằm lăn trên chiếu: ở Phòng khách tầng 2 (' + Math.round(a.x) + ')');
L._force('honerabi', 'library'); tr = run(14000); a = L._actor();
ok(a.loc === 'library' && tr.every((q, i) => !i || Math.abs(q.x - tr[i - 1].x) < 12), 'sang Phòng sách cùng tầng: đi bộ');
L._force('souji', 'room'); tr = run(9000); a = L._actor();
ok(a.loc === 'room' && a.x < 312 && a.x > 140 && !tr.some((q) => q.x > 460 && q.x < 1000), 'xuống tầng 1: hiện ra ở phòng đó, không đi xuyên khoảng giữa hai tầng');
L._force('tenmado', 'attic'); run(9000); a = L._actor();
ok(a.loc === 'attic' && Math.abs(a.x - 1312 - 72) < 30, 'Ngắm trời ở Gác mái: đứng dưới cửa trời (' + Math.round(a.x - 1312) + ', ' + Math.round(a.y) + ')');
view = 1; L.sync(); const t1 = chip.lab.textContent; view = 2; L.sync(); const t2 = chip.lab.textContent; split = false; view = 1; L.sync(); const t3 = chip.lab.textContent; split = true;
ok(t1 === 'ở tầng 2' && t2 === t3 && t2 === defs.tenmado.name, 'nhãn: xem tầng 1 → "' + t1 + '", xem tầng 2 / thấy cả hai tầng → "' + t2 + '"');
L._force(null); view = 2; L.call('house'); const r1 = []; for (let i = 0; i < 20; i++) { view = 1 + i % 2; run(2000); r1.push(L._current().scene); }
ok(r1.every((s) => ['parlor', 'library', 'attic'].includes(s)) && new Set(r1).size === 1, '"Gọi về đây" ở tầng 2 rồi đổi tầng qua lại: StackChan vẫn ở gian cũ (' + [...new Set(r1)] + ')');
console.log(`   ${pass}/${total}`); process.exit(pass === total ? 0 : 1);
