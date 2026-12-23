// usage: node render.js film.js W H fps from to outdir   (film.js exports default async setup({THREE,m,W,H}) -> draw(t))
const { chromium } = require('playwright'); const fs = require('fs');
const [,, film, W, H, fps, from, to, out] = process.argv; fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +W, height: +H } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.route('**/film.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel=stylesheet href=styles.css><body style="margin:0;overflow:hidden">' }));
  await p.route('**/film.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(film, 'utf8') }));
  await p.route('**/site/*.jpg', r => { const f = 'site/' + r.request().url().split('/').pop(); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort(); });
  await p.goto('http://localhost:8765/film.html');
  await p.evaluate(async ([W, H]) => { const f = await import('/film.js'), m = await import('/carrier.js'); window.draw = await f.default({ m, THREE: m.THREE, W, H }); await document.fonts.ready; }, [+W, +H]);
  const t0 = Date.now();
  for (let i = +from; i < +to; i += +(process.env.STEP||1)) { await p.evaluate(t => window.draw(t), i / +fps); await p.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 95 }); }
  console.log(`${to - from} frames, ${((Date.now() - t0) / (to - from)).toFixed(0)} ms each`); await b.close();
})();
