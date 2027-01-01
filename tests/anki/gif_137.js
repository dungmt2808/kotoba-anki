// 1.37: GIF "bé trên khung thẻ" theo mùa, vẽ bằng đúng web/be.js + web/be_acts.js của add-on (Chromium, không cần Anki).
//   node tests/anki/gif_137.js ADDON OUT.gif     (cần Playwright + ffmpeg)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const [addon, out] = process.argv.slice(2);
const O = [['Tháng 1', 'quyt', { month: 1 }], ['Tết', 'lan', { month: 2, themes: ['tet'] }], ['Tháng 4', 'hoaroi', { month: 4, themes: ['hanami'] }], ['Mùa mưa', 'mua', { month: 6, rain: 1, themes: ['tsuyu'] }],
  ['Tháng 7', 'dua', { month: 7 }], ['Tháng 8', 'phaohoa', { month: 8, hour: 20 }], ['Trung thu', 'longden', { month: 9, hour: 20, themes: ['tsukimi', 'trungthu'] }], ['Tháng 11', 'la', { month: 11 }], ['Tháng 12', 'thong', { month: 12 }]];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1008, height: 474 } }), D = fs.mkdtempSync(path.join(os.tmpdir(), 'be137_'));
  const worn = '';
  await p.setContent('<style>body{margin:0;background:#fdedc3;font:700 15px "DejaVu Sans Mono",monospace;color:#3a2a22;display:grid;grid-template-columns:repeat(3,1fr);gap:0 12px;padding:6px 12px;width:984px;box-sizing:content-box}div{position:relative;height:154px}b{position:absolute;left:2px;top:4px}i{position:absolute;left:0;right:0;top:127px;height:20px;border:3px solid #3a2a22;border-bottom:0;background:#fff}canvas{position:absolute;left:0;top:46px;z-index:2;image-rendering:pixelated}</style>' + O.map((o) => '<div><b>' + o[0] + '</b><i></i><canvas></canvas></div>').join(''));
  for (const f of ['be.js', 'be_acts.js']) await p.addScriptTag({ path: path.join(addon, 'web', f) });
  await p.evaluate((O) => { window.L = [...document.querySelectorAll('canvas')].map((c, i) => { const be = GardenBe.make(c, { auto: false, seed: 5 + i, env: () => Object.assign({ hour: 10, day: 12, themes: [], rain: 0, snow: 0 }, O[i][2]) }); be.size(106); c.style.width = 318 + 'px'; c.style.height = be.H * 3 + 'px'; be.at(30); be.begin(O[i][1]); return be; }); }, O);
  const N = 168;      // 14 giây × 12 khung
  for (let i = 0; i < N; i++) { await p.evaluate((O) => L.forEach((be, j) => { be.tick(1 / 12); if (be.state().act !== O[j][1]) { be.at(30); be.begin(O[j][1]); } be.draw(); }), O); await p.screenshot({ path: path.join(D, String(i).padStart(4, '0') + '.png') }); }
  await b.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12', '-i', path.join(D, '%04d.png'), '-vf', 'split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none', out]);
  fs.copyFileSync(path.join(D, '0075.png'), out.replace(/\.gif$/, '.png')); fs.rmSync(D, { recursive: true }); console.log(out, fs.statSync(out).size);
})();
