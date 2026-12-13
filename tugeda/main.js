// Tugeda concept: hero print picker (drives the 3D carrier) and the flip rail.
import { createCarrier } from './scene.js';

const PRINTS = [
  { name: 'Bat', line: 'Dark knight, light nap.', img: 'img/bat.webp' },
  { name: 'Avengers', line: 'Assemble the whole family.', img: 'img/avengers.webp' },
  { name: 'Marvel Comics', line: 'Full-colour comic print, front to back.', img: 'img/marvel.webp' },
  { name: 'Pink Star', line: 'One bright star, and a sky full of little ones.', img: 'img/star.webp' },
];

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hero = document.querySelector('.hero');
const stage = document.querySelector('.stage');
const fallback = stage.querySelector('.fallback');
const swatches = [...document.querySelectorAll('.swatch')];
const field = (name) => document.querySelector(`[data-field="${name}"]`);

let carrier = null;
try {
  carrier = createCarrier(stage, { reducedMotion });
} catch (err) {
  console.warn('3D view unavailable, showing photos instead.', err);
}

let active = 0;
function show(i) {
  active = (i + PRINTS.length) % PRINTS.length;
  const p = PRINTS[active];
  hero.dataset.active = String(active);
  field('name').textContent = p.name;
  field('line').textContent = p.line;
  field('count').textContent = `${active + 1} / ${PRINTS.length}`;
  swatches.forEach((s, k) => s.setAttribute('aria-pressed', String(k === active)));
  fallback.src = p.img;
  carrier?.show(active);
}

document.querySelector('[data-go="prev"]').addEventListener('click', () => show(active - 1));
document.querySelector('[data-go="next"]').addEventListener('click', () => show(active + 1));
swatches.forEach((s) => s.addEventListener('click', () => show(Number(s.dataset.i))));

// Rail: each carrier turns around on tap, click, Enter or Space.
for (const button of document.querySelectorAll('.flip')) {
  button.addEventListener('click', () => {
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
  });
}
