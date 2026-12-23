// One canvas behind the whole page. Elements in the layout say where a carrier
// belongs; this file moves the carriers between those places as you scroll.
import { THREE, PRINTS, buildCarrier, studio } from './carrier.js';

const { min, max, sin, abs, PI, exp } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const glide = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const PX = 100;     // pixels in one world unit
const TALL = 3.75;  // carrier height in model units
const N = PRINTS.length;

// How the carrier stands at each step of the story.
const BEATS = [
  { ry: -0.62, rx: 0.1, hood: 0 },
  { ry: -1.0, rx: 0.16, explode: 1, zoom: 0.68 },
  { ry: 0.5, rx: 0.02, zoom: 1.04, focus: -0.15 },
  { ry: 1.15, rx: 0.06, cinch: 1 },
  { ry: -1.05, rx: 0.5, hood: 1, open: 1, zoom: 0.92, focus: 0.1, dx: -0.1 },
  { ry: -1.3, rx: 0.12, hood: 1, open: 1, zoom: 1.12, focus: 0.4, dx: -0.2 },
  { ry: 0, rx: -0.04, hood: 0, zoom: 1.12, focus: -0.35 },
].map((b) => ({ ry: 0, rx: 0, hood: 0, explode: 0, cinch: 0, open: 0, zoom: 1, focus: 0, dx: 0, ...b }));

const PARTS = { hood: [0.7, 1.35, 1.75], seat: [0.75, -0.75, 0.85], lip: [0.35, -1.9, 0.6], straps: [0.85, 1.85, -1.7], belt: [0.5, -1.45, -2.0] };

export function createStage(canvas, { still, onReady }) {
  const small = matchMedia('(max-width: 860px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(18, 1, 1, 200), light = studio(renderer, scene);
  const aniso = min(8, renderer.capabilities.getMaxAnisotropy());
  let ratio = min(devicePixelRatio, small ? 2 : 1.75), W = 0, H = 0;

  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.position.z = H / PX / (2 * Math.tan((camera.fov * PI) / 360));
    camera.far = camera.position.z + 40; camera.updateProjectionMatrix();
    const s = light.shadow.camera, r = max(W, H) / PX * 0.62;
    Object.assign(s, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 60 }); s.updateProjectionMatrix();
    light.position.set(-7, 13, 17);
  }

  const $ = (q) => document.querySelector(q);
  const el = { hero: $('#top'), hs: $('#top .stage'), peek: $('#peek'), story: $('#story'), ss: $('#story .stage'), rack: $('#rack'), order: $('#order'), os: $('#order .stage'), beats: [...document.querySelectorAll('.beat')], slots: [...document.querySelectorAll('.slot')], labels: [...document.querySelectorAll('[data-part]')] };

  const cast = PRINTS.map(() => null);
  let active = 0, turned = -1, yaw = 0, spin = 0, held = false, px = 0, py = 0;

  function ensure(i) {
    if (cast[i]) return cast[i];
    const c = buildCarrier(PRINTS[i], { res: small ? 768 : 1024, aniso });
    scene.add(c.root);
    return (cast[i] = { c, from: null, to: null, k: 1, ry: 0.4, rx: 0, swing: 0, sv: 0, lastX: null, turn: 0 });
  }

  // ---- places: centre x and y in pixels, height in pixels, and a pose ----
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: min(r.height, r.width * 1.22) }; };
  const between = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : Object.fromEntries(Object.keys(a).map((k) => [k, typeof a[k] === 'number' ? mix(a[k], b[k] ?? a[k], t) : b[k]])));
  const rest = { ry: 0, rx: 0, hood: 0, explode: 0, cinch: 0, open: 0, zoom: 1, focus: 0, roll: 0, hook: 0 };
  let time = 0;

  const heroPose = () => ({ ...box(el.hs), ...rest, ry: -0.36 + yaw + px * 0.3 + (still ? 0 : sin(time * 0.6) * 0.1), rx: 0.05 + py * 0.12 });

  function storyPose() {
    const mid = H * 0.5;
    let s = 0;
    const at = el.beats.map((b) => { const r = b.getBoundingClientRect(); return r.top + r.height / 2; });
    if (mid >= at.at(-1)) s = at.length - 1;
    else if (mid > at[0]) { const i = at.findIndex((v) => v > mid) - 1; s = i + smooth(0.22, 0.78, (mid - at[i]) / (at[i + 1] - at[i])); }
    const i = min(Math.floor(s), at.length - 2), p = between(BEATS[i], BEATS[i + 1], s - i);
    const b = box(el.ss), r = el.ss.getBoundingClientRect(), stuck = parseFloat(getComputedStyle(el.ss).top) || 0;
    if (r.top > stuck) b.y -= r.top - stuck; // already where it will be held, so the hand-over is one move
    if (W <= 860) { p.zoom = min(p.zoom, 1); p.focus *= 0.3; }
    const breathe = still ? 0 : sin(time * 0.6) * 0.05;
    b.x += p.dx * r.width * (W > 860 ? 1 : 0.6);
    return { ...rest, ...b, ...p, ry: p.ry + breathe + px * 0.12 + yaw, cinch: p.cinch * (still ? 0.6 : 0.5 + 0.5 * sin(time * 1.6)) };
  }

  function slotPose(i, c) {
    const r = el.slots[i].getBoundingClientRect();
    const h = r.height / 4.25 * TALL;
    return { ...rest, x: r.left + r.width / 2, y: r.top + r.height * 0.5, h, ry: mix(1.12, -0.12, c.turn), hook: 1, roll: c.swing };
  }

  const orderPose = () => ({ ...rest, ...box(el.os), ry: -0.3 + px * 0.3 + yaw + (still ? 0 : sin(time * 0.6) * 0.12), rx: 0.04 });

  const PLACES = {
    main(i, c) {
      const st = el.story.getBoundingClientRect(), rk = el.rack.getBoundingClientRect(), od = el.order.getBoundingClientRect();
      if (od.top < H * 1.05) return orderPose();
      const toStory = smooth(0, 1, 1 - st.top / H);
      let p = toStory <= 0 ? heroPose() : toStory >= 1 ? storyPose() : between(heroPose(), storyPose(), toStory);
      const toRack = smooth(0.12, 1, 1 - (rk.top - H * 0.1) / H);
      return toRack > 0 ? between(p, slotPose(i, c), toRack) : p;
    },
    next: () => ({ ...rest, ...box(el.peek), ry: 0.5 + (still ? 0 : sin(time * 0.8) * 0.12), roll: -0.24 }),
    away: () => { const b = box(el.hs); return { ...rest, x: b.x - b.h * 0.95, y: b.y - b.h * 1.25, h: b.h * 0.5, ry: -2.4, roll: 0.55 }; },
    soon: () => { const b = box(el.peek); return { ...rest, x: b.x + b.h * 1.3, y: b.y + b.h * 1.3, h: b.h * 0.6, ry: 1.6, roll: -0.7 }; },
    slot: slotPose,
  };

  const role = (i) => ['main', 'next'][(i - active + N) % N] ?? null;

  function select(i, { swap = true } = {}) {
    if (i === active) return;
    const before = cast.map((_, k) => role(k));
    active = i; yaw = spin = 0;
    ensure(active); ensure((active + 1) % N);
    const moving = swap && !still && el.hero.getBoundingClientRect().bottom > 0;
    cast.forEach((c, k) => {
      if (!c) return;
      const a = before[k], b = role(k);
      if (a === b) return;
      c.from = a ?? (b === 'next' ? 'soon' : 'away');
      c.to = b ?? (a === 'next' ? 'soon' : 'away');
      c.k = moving ? 0 : 1;
    });
  }

  // ---- drag to turn ----
  for (const s of [el.hs, el.ss, el.os]) {
    let x = 0;
    s.addEventListener('pointerdown', (e) => { held = true; x = e.clientX; s.setPointerCapture(e.pointerId); document.documentElement.classList.add('turned'); });
    s.addEventListener('pointermove', (e) => { if (!held) return; const d = (e.clientX - x) * 0.011; yaw += d; spin = d; x = e.clientX; });
    for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => { held = false; });
  }
  let tx = 0, ty = 0;
  if (!still && matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  const probe = new THREE.Vector3();
  function placeLabels(c, amount) {
    const show = smooth(0.7, 1, amount);
    for (const l of el.labels) {
      l.style.opacity = show;
      if (!show) continue;
      probe.set(...PARTS[l.dataset.part]); c.c.root.localToWorld(probe).project(camera);
      const w = l.offsetWidth / 2 + 12;
      l.style.transform = `translate(${clamp((probe.x * 0.5 + 0.5) * W, w, W - w)}px, ${(0.5 - probe.y * 0.5) * H}px) translate(-50%, -50%)`;
    }
  }

  // ---- frame ----
  let last = 0, slow = 0, drawn = true;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = min((now - last) / 1000, 0.1); last = now;
    if (document.hidden || !W) return;
    time += dt;
    const ease = (rate) => (still ? 1 : 1 - exp(-rate * dt));
    px += (tx - px) * ease(4); py += (ty - py) * ease(4);
    if (!held) { yaw += spin; spin *= exp(-4 * dt); yaw -= yaw * ease(0.7); }

    const rack = el.rack.getBoundingClientRect(), hero = el.hero.getBoundingClientRect();
    const rackOn = rack.top < H && rack.bottom > 0, heroOn = hero.bottom > 0;
    let any = false, parts = 0;
    cast.forEach((c, i) => {
      if (!c) return;
      const mine = i === active;
      if (c.k < 1) c.k = min(1, c.k + dt / 0.95);
      c.turn += ((i === turned || (mine && turned < 0) ? 1 : 0) - c.turn) * ease(7);
      let p = null;
      if (heroOn && c.k < 1) p = between(PLACES[c.from](i, c), PLACES[c.to](i, c), glide(c.k));
      else if (mine) p = PLACES.main(i, c);
      else if (heroOn && role(i) === 'next') p = PLACES.next();
      else if (rackOn) p = slotPose(i, c);
      const s = p && (p.h * p.zoom) / TALL / PX;
      const on = !!p && s > 0.02 && p.y > -p.h * p.zoom && p.y < H + p.h * p.zoom && p.x > -p.h && p.x < W + p.h;
      c.c.root.visible = on;
      if (!on) { c.lastX = null; return; }
      any = true;
      // carriers on the rail swing when the rail moves
      if (rackOn && !still) {
        if (c.lastX !== null) c.sv += clamp((p.x - c.lastX) * 0.012, -0.12, 0.12);
        c.sv += (-c.swing * 38 - c.sv * 3.2) * dt; c.swing = clamp(c.swing + c.sv * dt, -0.4, 0.4);
      }
      c.lastX = p.x;
      const r = c.c.root;
      r.scale.setScalar(s);
      r.rotation.set(p.rx, p.ry, p.roll);
      r.position.set((p.x - W / 2) / PX, (H / 2 - p.y) / PX - p.focus * s, 0);
      c.c.pose(p);
      if (mine) { parts = p.explode; r.updateMatrixWorld(); placeLabels(c, parts); }
    });
    if (any || drawn) renderer.render(scene, camera);
    drawn = any;

    // step down quietly on slow machines
    if (any && dt < 0.1) slow = dt > 0.03 ? slow + 1 : max(0, slow - 1);
    if (slow > 45) {
      slow = 0;
      if (ratio > 1) { ratio = max(1, ratio - 0.5); resize(); } else renderer.shadowMap.autoUpdate = false;
    }
  }

  new ResizeObserver(resize).observe(canvas);
  resize();
  ensure(0);
  ensure(1);
  requestAnimationFrame((t) => { last = t; frame(t); onReady(); });
  // the rest of the rail is made in spare moments
  const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 120));
  const more = () => { const i = cast.indexOf(null); if (i >= 0) { ensure(i); idle(more, { timeout: 400 }); } };
  setTimeout(more, 500);

  return { select, turn: (i) => { turned = i; } };
}
