// Tugeda concept: hero carousel and the flip rail.
// The page reads fine without this file; it only adds motion and state.

const hero = document.querySelector('.hero');
const slides = [...document.querySelectorAll('.slide')];
const POS = ['on', 'next', 'out', 'prev'];

const fields = {
  tag: document.querySelector('[data-field="tag"]'),
  line: document.querySelector('[data-field="line"]'),
  name: document.querySelector('[data-field="name"]'),
  colour: document.querySelector('[data-field="colour"]'),
  range: document.querySelector('[data-field="range"]'),
};

let active = 0;

function show(index) {
  active = (index + slides.length) % slides.length;
  slides.forEach((slide, k) => {
    const pos = POS[(k - active + slides.length) % slides.length];
    slide.dataset.pos = pos;
    slide.setAttribute('aria-hidden', String(pos !== 'on'));
  });
  hero.dataset.active = String(active);
  const data = slides[active].dataset;
  for (const key of Object.keys(fields)) fields[key].textContent = data[key];
}

document.querySelector('[data-go="prev"]').addEventListener('click', () => show(active - 1));
document.querySelector('[data-go="next"]').addEventListener('click', () => show(active + 1));

const carousel = document.querySelector('.carousel');
carousel.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') { e.preventDefault(); show(active - 1); }
  if (e.key === 'ArrowRight') { e.preventDefault(); show(active + 1); }
});

// Swipe on the stage (touch or pen); vertical scrolling is left to the browser.
const stage = document.querySelector('.stage');
let startX = null;
stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') startX = e.clientX; });
stage.addEventListener('pointerup', (e) => {
  if (startX === null) return;
  const dx = e.clientX - startX;
  startX = null;
  if (Math.abs(dx) > 40) show(active + (dx < 0 ? 1 : -1));
});
stage.addEventListener('pointercancel', () => { startX = null; });

show(0);

// Rail: each carrier turns around on tap, click, Enter or Space.
for (const button of document.querySelectorAll('.flip')) {
  button.addEventListener('click', () => {
    const turned = button.getAttribute('aria-pressed') === 'true';
    button.setAttribute('aria-pressed', String(!turned));
  });
}
