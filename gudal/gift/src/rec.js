const { chromium } = require('playwright'); const fs = require('fs');
const mode = process.argv[2] || 'preview';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + __dirname + '/letter.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1000); await p.evaluate(() => { for (const b of document.querySelectorAll('.bub')) b.style.left = Math.round((1080 - b.offsetWidth) / 2) + 'px'; });
  if (mode === 'preview') {
    const ts = [2.8, 6.5, 8.8, 13, 17.5, 23.5];
    for (const t of ts) { await p.evaluate(t => seek(t), t); await p.screenshot({ path: `pv_${t}.png`, scale: 'css' }); }
  } else {
    fs.mkdirSync('frames', { recursive: true }); const fps = 30, N = Math.round(26 * fps);
    for (let i = +(process.argv[3] || 0); i < N; i++) { await p.evaluate(t => seek(t), i / fps); await p.screenshot({ path: `frames/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 }); }
  }
  console.log('errors:', errs.join('\n') || '없음'); await b.close();
})();
