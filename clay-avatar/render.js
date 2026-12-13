// 用法：node render.js            → 輸出完整 MP4 + 封面 PNG
//       node render.js stills 1 3.8 7.5 → 只輸出指定秒數的靜態格（檢查用）
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');

const FPS = 12, DURATION = 10, W = 1008, H = 848, SCALE = 2;
const out = path.join(__dirname, 'output');
const tmp = path.join(out, '_frames');

(async () => {
  const args = process.argv.slice(2);
  fs.mkdirSync(tmp, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE });
  await page.goto('file://' + path.join(__dirname, 'clay-avatar.html') + '?static');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const svg = page.locator('#stage');
  const shot = async (t, f, file) => {
    await page.evaluate(([t, f]) => window.render(t, f), [t, f]);
    await svg.screenshot({ path: file });
  };

  if (args[0] === 'stills') {
    for (const s of args.slice(1)) await shot(+s, 0, path.join(out, `still-${s}s.png`));
  } else {
    const n = FPS * DURATION;
    for (let f = 0; f < n; f++) await shot(f / FPS, f, path.join(tmp, `f${String(f).padStart(4, '0')}.png`));
    // 12fps 逐格動畫 → 輸出 24fps，縮回 1008x848
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'f%04d.png'),
      '-vf', `scale=${W}:${H}:flags=lanczos,fps=24`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-crf', '18', '-preset', 'slow', '-movflags', '+faststart', path.join(out, 'debby-clay-intro.mp4')]);
    // 封面：所有道具都在場的那一格
    await page.setViewportSize({ width: W, height: H });
    await shot(7.6, 3, path.join(tmp, 'poster@2x.png'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(tmp, 'poster@2x.png'),
      '-vf', `scale=${W}:${H}:flags=lanczos`, path.join(out, 'debby-clay-cover.png')]);
    fs.rmSync(tmp, { recursive: true });
  }
  await browser.close();
})();
