// 1.39.1 trong Anki thật: danh sách của Nhà & Cửa hàng giữ nguyên chỗ đang cuộn khi vườn cập nhật dữ liệu (StackChan có sinh hoạt mới,
// khách ghé, tự lưu…). Trước đây hai lần cập nhật rơi vào cùng một khung hình thì danh sách nhảy về đầu — nút sắp bấm chạy mất.
//   1. từng tab: cuộn xuống, cập nhật 1 / 2 / 3 lần trong một khung hình → đứng yên; đổi tab thì về đầu
//      + cuộn ngay sau khi danh sách vừa dựng lại (chưa kịp vẽ) → không bị kéo ngược về chỗ cũ
//   2. StackChan có sinh hoạt mới thật (life:seen) lúc đang cuộn ở tab Xây nhà → đứng yên, nút "Xây" bấm được ngay
//   3. lăn chuột trong lúc cập nhật dồn dập: vẫn cuộn được, không bị kéo ngược
// Chạy: KB_SCRIPTS=e2e_cuon.js run_ui.sh ADDON SHOTS (cần ANKI_PY)
const fs = require('fs'); const { pages, Page, sleep } = require('./cdp');
const SHOTS = process.argv[2] || '/tmp/kb_shots_cuon'; fs.mkdirSync(SHOTS, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
async function py(code) { const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: code }); const j = await r.json(); if (j.err) throw new Error(j.err); return j.r; }
const KB = 'import sys, json\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\ncore = kb.core\n';
let page, pass = 0, total = 0; const ok = (c, m, x) => { total++; if (c) pass++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (c || x === undefined ? '' : ' — ' + JSON.stringify(x))); };
const js = (e) => page.eval('(() => { ' + e + ' })()');
const top = () => js('return Math.round(document.getElementById("kb-h-list").scrollTop);');
const frames = () => js('return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(1), 60))));');
(async () => {
  await py(KB + `d = st.load(); d["coins"] = 99999; st.save(d)
for _ in range(9):
    try: st.build()
    except Exception: break
try: st.open_rooms()
except core.HomeError: pass
kb.ASK_TEST_OFF = False
kb.open_garden(); result = 1`);
  await sleep(1500);
  for (let k = 0; k < 60 && !page; k++) { for (const i of (await pages(CDP)).filter((x) => !['top toolbar', 'bottom toolbar', 'main webview'].includes(x.title))) { const p = await Page.open(i.webSocketDebuggerUrl); if (await Promise.race([p.eval('typeof GardenHome !== "undefined" && !!Garden._data()').catch(() => false), sleep(1500).then(() => false)])) { page = p; break; } p.close(); } await sleep(200); }
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(1500);

  console.log('== 1. cập nhật dữ liệu lúc đang cuộn');
  for (const tab of ['build', 'yard', 'room', 'zone', 'seed']) {
    await js(`GardenHome.open("yard"); GardenHome.setTab(${JSON.stringify(tab)}); return 1;`); await frames();
    const at0 = await js('const l = document.getElementById("kb-h-list"); l.scrollTop = 220; return Math.round(l.scrollTop);'), got = [];
    for (const n of [1, 2, 3]) { await js(`for (let i = 0; i < ${n}; i++) { GardenHome.dataChanged(); } return 1;`); await frames(); got.push(await top()); await js(`document.getElementById("kb-h-list").scrollTop = ${at0}; return 1;`); }
    ok(at0 > 30 && got.every((v) => Math.abs(v - at0) <= 2), `tab ${tab}: cuộn tới ${at0}, cập nhật 1 / 2 / 3 lần liền → ${got.join(' / ')}`);
  }
  await js('GardenHome.setTab("build"); return 1;'); await frames(); ok((await top()) === 0, 'đổi tab: về đầu danh sách');
  await js('GardenHome.dataChanged(); document.getElementById("kb-h-list").scrollTop = 220; return 1;'); await frames(); ok(Math.abs((await top()) - 220) <= 2, 'cuộn ngay sau khi vườn cập nhật: đứng ở chỗ vừa cuộn tới', await top());
  await js('document.getElementById("kb-h-list").scrollTop = 200; GardenHome.dataChanged(); GardenHome.setTab("yard"); GardenHome.dataChanged(); return 1;'); await frames(); ok((await top()) === 0, 'cập nhật + đổi tab trong cùng một khung hình: về đầu, không mang chỗ cuộn của tab cũ', await top());

  console.log('== 2. StackChan có sinh hoạt mới');
  const acts = await py(KB + `kb.LIFE_TEST_OFF = False
L = kb.life_core; home, scenes, pets = kb._life_ctx(st.load())
result = [[a, s] for a, s in {a: s for s, ids in L.doable(home, scenes, kb.cal_today(), pets).items() for a in ids if a not in kb.LIFE.seen()}.items()][:12]`);
  await js('GardenHome.setTab("build"); return 1;'); await frames();
  const find = 'const b = document.querySelector("[data-up=attic] button");';
  await js(find + 'b.scrollIntoView({ block: "center" }); return 1;'); await frames(); const s0 = await top(), jump = [];
  for (const [a, sc] of acts) { await js(`pycmd("life:seen:${a}:${sc}"); return 1;`); await sleep(160); jump.push(await top()); }
  const n = await py(KB + 'result = len(kb.LIFE.seen())');
  ok(acts.length >= 5 && n >= acts.length && s0 > 30 && jump.every((v) => Math.abs(v - s0) <= 2), `${acts.length} sinh hoạt mới ghi vào sổ: danh sách đứng ở ${s0}`, { jump, n, acts: acts.length });
  const p = await js(find + 'const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b];');
  await js('GardenHome.dataChanged(); GardenHome.dataChanged(); return 1;'); await frames();
  for (const type of ['mousePressed', 'mouseReleased']) { await page.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 }); } await sleep(300);
  ok(p[2] && await js('const a = document.getElementById("kb-ask"); return !!a && !a.hidden && /Gác mái/.test(a.innerText);'), 'bấm "Xây" ngay sau khi vườn cập nhật: trúng nút, hộp hỏi hiện'); await sleep(500); await js('const n = document.querySelector("#kb-ask .kb-ask-no"); if (n) { n.click(); } return 1;'); await sleep(200);

  console.log('== 3. lăn chuột khi cập nhật dồn dập');
  await js('GardenHome.setTab("yard"); return 1;'); await frames(); const box = await js('const r = document.getElementById("kb-h-list").getBoundingClientRect(); document.getElementById("kb-h-list").scrollIntoView({ block: "center" }); const q = document.getElementById("kb-h-list").getBoundingClientRect(); return [q.left + 300, q.top + q.height / 2];'), seq = [];
  await js('window._t = setInterval(() => { GardenHome.dataChanged(); GardenHome.dataChanged(); }, 700); return 1;');
  for (let i = 0; i < 8; i++) { await page.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: box[0], y: box[1], deltaX: 0, deltaY: 60 }); await sleep(400); seq.push(await top()); }
  await js('clearInterval(window._t); return 1;');
  ok(seq[7] > 200 && seq.every((v, i) => !i || v >= seq[i - 1] - 2), 'cuộn đều xuống, không lần nào bị kéo ngược: ' + seq.join(' '));
  ok(!page.errors.length, 'không lỗi JavaScript', page.errors.slice(0, 2));
  console.log(`KẾT QUẢ: ${pass}/${total}` + (pass === total ? ' — TẤT CẢ OK' : '')); process.exit(pass === total ? 0 : 1);
})().catch((e) => { console.log('LỖI: ' + e.stack); process.exit(1); });
