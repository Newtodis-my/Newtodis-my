import { PRINTS } from './prints.js';

const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = PRINTS.length;
let active = 0, stage = null;

/* ---------- one choice, shown everywhere ---------- */
function choose(i, opts) {
  i = (i + N) % N;
  stage?.select(i, opts);
  active = i;
  const p = PRINTS[i], next = PRINTS[(i + 1) % N];
  root.style.setProperty('--field', p.field);
  $('meta[name=theme-color]').content = p.field;
  $$('[data-name]').forEach((e) => { e.textContent = p.name; });
  $('#next-name').textContent = next.name;
  $$('.slot').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $$('.dots button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $$('.poster').forEach((e) => { e.src = `img/${p.key}.webp`; });
  $(`#print-${p.key}`).checked = true;
  write();
}
$('#prev').onclick = () => choose(active - 1);
$('#next').onclick = $('#peek').onclick = () => choose(active + 1);
$$('.dots button').forEach((b, i) => { b.onclick = () => choose(i); });
$('#top').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') choose(active + 1);
  if (e.key === 'ArrowLeft') choose(active - 1);
});

/* ---------- rail ---------- */
$$('.slot').forEach((b, i) => {
  b.onclick = () => { choose(i, { swap: false }); stage?.turn(i); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' }); };
  b.onpointerenter = (e) => { if (e.pointerType === 'mouse') stage?.turn(i); };
  b.onpointerleave = () => stage?.turn(-1);
  b.onfocus = () => stage?.turn(i);
  b.onblur = () => stage?.turn(-1);
});

/* ---------- order ---------- */
const form = $('#ask'), weight = $('#weight'), age = $('#age');
function write() {
  const p = PRINTS[active], kg = parseFloat(weight.value.replace(',', '.'));
  const baby = [age.value, kg > 0 && `${kg} kg`].filter(Boolean).join(', ');
  const text = `Hi Tugeda! Saya berminat dengan carrier ${p.name}.${baby ? ` Anak saya ${baby}.` : ''} Boleh saya tahu harga, stok dan model yang sesuai?`;
  $('#message').textContent = text;
  $('#send').href = `https://wa.me/601132294935?text=${encodeURIComponent(text)}`;
  $('#fit').textContent = !(kg > 0) ? 'The Ideal is listed for 3.5 to 18 kg.'
    : kg < 3.5 ? 'Under 3.5 kg, please ask your doctor before using any carrier.'
    : kg > 18 ? 'That is above the 18 kg the Ideal is listed for. Ask Tugeda what they suggest.'
    : 'That is within the 3.5 to 18 kg the Ideal is listed for.';
}
form.addEventListener('input', (e) => (e.target.name === 'print' ? choose(PRINTS.findIndex((p) => p.key === e.target.value)) : write()));
form.addEventListener('submit', (e) => e.preventDefault());

/* ---------- page ---------- */
const menu = $('#menu');
$$('a', menu).forEach((a) => a.addEventListener('click', () => { menu.open = false; }));
addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
addEventListener('keydown', (e) => { if (e.key === 'Escape') menu.open = false; });

// story text settles in and out around the middle of the screen
const beats = $$('.beat > div'), intro = $$('.copy > *');
if (!still) {
  const fade = () => {
    const h = innerHeight;
    // the opening text clears out before it slides under the menu
    for (const e of intro) e.style.opacity = Math.max(0, Math.min(1, (e.getBoundingClientRect().top - 10) / 70));
    for (const b of beats) {
      const r = b.getBoundingClientRect();
      if (r.bottom < -h || r.top > h * 2) continue;
      const low = innerWidth <= 860 ? 0.5 : 0.12;
      b.style.opacity = Math.max(0, Math.min(1, (r.top - h * (low - 0.12)) / (h * 0.12)));
    }
  };
  addEventListener('scroll', fade, { passive: true });
  addEventListener('resize', fade);
}

choose(0);

try {
  const { createStage } = await import('./stage.js');
  stage = createStage($('#gl'), { still, onReady: () => root.classList.add('gl') });
  if (active) stage.select(active, { swap: false });
} catch (err) {
  console.warn('3D is unavailable here, so the page shows pictures instead.', err);
}
