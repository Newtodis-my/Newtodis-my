// records the real site at phone size, 60 fps, on a controlled clock
const { chromium } = require('playwright'); const fs = require('fs'); fs.mkdirSync('site', { recursive: true }); const from = +process.argv[2], to = +process.argv[3];
const ease = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; };
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.6, hasTouch: true });
  p.on('pageerror', e => console.log('ERR', e.message));
  const cdp = await p.context().newCDPSession(p); await cdp.send('Animation.enable');
  await p.clock.install(); await p.goto('http://localhost:8765/'); 
  for (let i = 0; i < 26; i++) await p.clock.fastForward(100);
  await p.waitForSelector('html.gl'); await p.waitForTimeout(900);
  await p.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.03 });
  const [rack, send] = await p.evaluate(() => [document.querySelector('#rack').offsetTop + 60, document.querySelector('#send').getBoundingClientRect().bottom + scrollY - innerHeight + 90]);
  const t0 = Date.now();
  for (let f = 0; f < Math.min(to, 108); f++) {
    const t = f / 30;
    if (f === 9 || f === 30) await p.evaluate(() => document.querySelector('#next').click());
    if (f === 75) await p.evaluate(() => { const w = document.querySelector('#weight'), a = document.querySelector('#age'); w.value = '7,2'; a.selectedIndex = 3; w.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.evaluate(y => scrollTo(0, y), ease(1.65, 2.35, t) * rack + ease(2.55, 3.1, t) * (send - rack));
    await p.clock.fastForward(29);
    if (f < from) continue;
    await p.screenshot({ path: `site/${String(f).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 90 });
  }
  console.log('site ms/frame', ((Date.now() - t0) / (to - from)).toFixed(0)); await b.close();
})();
