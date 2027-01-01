// Ảnh phác động (01/01/2027, chưa làm): bé StackChan trên mép khung thẻ của bảng ôn THẬT (Anki 26.9.4, add-on không đổi) — người dùng:
// "làm giống 1 bé giống claude á, ở khung màn hình ví dụ lúc đang pomodoro hoặc đang học thẻ" + "cái xây người tuyết trên khung chat".
// Chạy mã bé (docs/ke_hoach_be_khung/be.js) trong trang vườn, tua từng khung hình rồi chụp → khung PNG, ghép GIF bằng ffmpeg.
// Chạy: KB_SCRIPTS=mock_be_khung.js run_ui.sh ADDON docs/ke_hoach_be_khung
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { pages, Page, sleep } = require('./cdp');
const OUT = process.argv[2] || '/tmp/kb_be';
fs.mkdirSync(OUT, { recursive: true });
const CDP = Number(process.env.KB_CDP_PORT || 9333), CTRL = Number(process.env.KB_CTRL_PORT || 9444);
async function py(code) {
  const r = await fetch('http://127.0.0.1:' + CTRL, { method: 'POST', body: 'import sys\nkb = sys.modules["kotoba_batake"]\nst = kb.STATE\n' + code });
  const j = await r.json(); if (j.err) throw new Error(j.err); return j.r;
}
(async () => {
  await py(`kb.save_config(show_tooltips=False, sound=False, music=False, season_event=False, ui={"greet": "off", "trans": "off"})
mw.col.decks.select(mw.col.decks.id_for_name("A::Có câu ví dụ + audio"))
kb.open_garden(); kb._dialog.showNormal(); kb._dialog.resize(1100, 700); result = 1`);
  await sleep(2500);
  let page = null;
  for (let k = 0; k < 30 && !page; k++) {
    for (const i of (await pages(CDP)).filter((x) => !['top toolbar', 'bottom toolbar', 'main webview'].includes(x.title))) {
      const p = await Page.open(i.webSocketDebuggerUrl);
      if (await Promise.race([p.eval('typeof Garden !== "undefined"').catch(() => false), sleep(2000)])) { page = p; break; } p.close();
    }
    await sleep(300);
  }
  const js = (s) => page.eval('(() => { ' + s + ' })()');
  await js('document.getElementById("kb-review").click(); return 1;'); await sleep(1800);
  await js('const b = document.getElementById("kb-show"); if (b && !b.hidden) b.click(); return 1;'); await sleep(900);
  await page.eval(fs.readFileSync(path.join(__dirname, '../../docs/ke_hoach_be_khung/be.js'), 'utf8') + '; window.Be = Be; 1');
  const box = await js(`const P = document.getElementById("kb-panel"), f = P.querySelector("iframe"), c = f.getBoundingClientRect(), r = P.getBoundingClientRect();
    const S = 3, cv = document.createElement("canvas"), nums = [...P.querySelectorAll("*")].filter((e) => /^(kb-counts|kb-rv-counts)/.test(e.id || e.className || ""))[0];
    const x0 = c.left + 230, x1 = nums ? nums.getBoundingClientRect().left - 12 : c.right - 380;
    document.body.appendChild(cv); cv.style.cssText = "position:fixed;z-index:50;pointer-events:none;image-rendering:pixelated";
    window.__be = Be.make(cv, { seed: 11, auto: false }); __be.size(Math.floor((x1 - x0) / S)); __be.at(26);
    cv.style.left = x0 + "px"; cv.style.top = (c.top - 3 - __be.EY * S) + "px"; cv.style.width = cv.width * S + "px"; cv.style.height = cv.height * S + "px";
    return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(Math.min(r.height, innerHeight - r.top)), c: [c.left, c.top, c.width], x0: x0, x1: x1 };`);
  console.log(JSON.stringify(box));
  const clip = { x: box.x, y: box.y, width: box.w, height: Math.min(box.h, 330), scale: 1 };
  async function film(name, secs, setup, at) {
    const dir = path.join(OUT, '_' + name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
    await js(setup + '; return 1;');
    const fps = 12, n = Math.round(secs * fps);
    for (let i = 0; i < n; i++) {
      if (at && at[i]) { await js(at[i] + '; return 1;'); }
      await js(`__be.tick(${1 / fps}); __be.draw(); return 1;`);
      const r = await page.send('Page.captureScreenshot', { format: 'png', clip: clip });
      fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.png'), Buffer.from(r.data, 'base64'));
    }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, '%04d.png'), '-vf', 'split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none', path.join(OUT, name + '.gif')]);
    fs.rmSync(dir, { recursive: true, force: true }); console.log(name, n + ' khung', fs.statSync(path.join(OUT, name + '.gif')).size);
  }
  await film('be_01_nguoi_tuyet', 19, '__be.at(40); __be.play("tuyet")');
  await film('be_02_cham_the', 9, '__be.play("ngoi")', { 12: '__be.grade(3)', 34: '__be.grade(1)', 60: '__be.grade(4)', 84: '__be.grade(2)' });
  await film('be_03_lat_vat', 32, '__be.at(60); __be.play("lo"); __be.then("doc"); __be.then("ngu"); __be.then("meo")');
  console.log('KẾT QUẢ: xong'); process.exit(0);
})().catch((e) => { console.log('LỖI: ' + (e.stack || e)); process.exit(1); });
