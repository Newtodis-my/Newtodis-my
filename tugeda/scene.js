// 3D carrier for the hero. Tugeda's own product photos, cut out, become the
// front of a padded panel; a height map puffs it up and a normal map shades it.
import * as THREE from './vendor/three.module.min.js';

const PRINTS = [
  { key: 'bat',      back: '#212028', strap: '#1b1b1f' },
  { key: 'avengers', back: '#292936', strap: '#1b1b1f' },
  { key: 'marvel',   back: '#3f4549', strap: '#26292c' },
  { key: 'star',     back: '#9c2f57', strap: '#2a1520' },
];

export function createCarrier(stage, { reducedMotion = false } = {}) {
  const canvas = stage.querySelector('canvas');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null; // no WebGL: the photo fallback stays
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.15, 7.2);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a70, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(2.5, 3, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff1d6, 1.4);
  rim.position.set(-3, 1.5, -3);
  scene.add(rim);

  // ---- carrier ----
  const SIZE = 3.0;           // plane covers the 512px texture; the carrier fills ~94% of its height
  const PUFF = 0.42;          // pillow depth per side
  const panelGeo = new THREE.PlaneGeometry(SIZE, SIZE, 180, 180);

  const loader = new THREE.TextureLoader();
  const load = (url, srgb) => new Promise((res, rej) => loader.load(url, (t) => {
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    res(t);
  }, undefined, rej));

  const frontMat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, alphaTest: 0.5, displacementScale: PUFF });
  const backMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, alphaTest: 0.04, displacementScale: PUFF });
  frontMat.normalScale.set(1.2, 1.2);
  backMat.normalScale.set(1.2, 1.2);

  const front = new THREE.Mesh(panelGeo, frontMat);
  const back = new THREE.Mesh(panelGeo, backMat);
  back.scale.z = -1;          // mirror so the back puffs out behind, silhouettes line up

  const strapMat = new THREE.MeshStandardMaterial({ color: 0x1b1b1f, roughness: 0.7 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.35, metalness: 0.2 });

  const straps = new THREE.Group();
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.55, 1.42, -0.05),
      new THREE.Vector3(side * 0.62, 1.62, -0.45),
      new THREE.Vector3(side * 0.72, 1.25, -0.95),
      new THREE.Vector3(side * 0.82, 0.35, -1.05),
      new THREE.Vector3(side * 0.9, -0.45, -0.85),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.085, 10, false), strapMat);
    straps.add(tube);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.08), buckleMat);
    buckle.position.copy(curve.getPoint(0.82));
    buckle.lookAt(curve.getPoint(0.9).add(new THREE.Vector3(side, 0, 0)));
    straps.add(buckle);
  }
  // waist belt wraps around the back
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.1, 12, 64, Math.PI), strapMat);
  belt.rotation.set(Math.PI / 2, 0, 0);
  belt.scale.set(1, 0.72, 1.6);
  belt.position.set(0, -0.95, -0.05);
  straps.add(belt);
  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.1), buckleMat);
  beltBuckle.position.set(0, -0.95, -0.76);
  straps.add(beltBuckle);

  straps.scale.setScalar(SIZE / 3.4);
  const carrier = new THREE.Group();
  carrier.add(front, back, straps);
  carrier.position.y = 0.05;

  // soft contact shadow
  const sh = document.createElement('canvas');
  sh.width = sh.height = 128;
  const g = sh.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(20,20,20,.45)');
  grad.addColorStop(1, 'rgba(20,20,20,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.75;

  const pivot = new THREE.Group();
  pivot.add(carrier);
  scene.add(pivot, shadow);

  // ---- textures ----
  const cache = new Map();
  function texturesFor(i) {
    if (!cache.has(i)) {
      const k = PRINTS[i].key;
      cache.set(i, Promise.all([
        load(`img/${k}-cut.webp`, true),
        load(`img/${k}-height.webp`, false),
        load(`img/${k}-normal.webp`, false),
      ]));
    }
    return cache.get(i);
  }

  async function apply(i) {
    const [map, height, normal] = await texturesFor(i);
    frontMat.map = map;
    frontMat.displacementMap = height;
    frontMat.normalMap = normal;
    backMat.color.set(PRINTS[i].back);
    backMat.alphaMap = height;
    backMat.displacementMap = height;
    backMat.normalMap = normal;
    strapMat.color.set(PRINTS[i].strap);
    frontMat.needsUpdate = backMat.needsUpdate = true;
  }

  // ---- sizing ----
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fitH = 4.6 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.position.z = Math.max(fitH, fitH / Math.min(camera.aspect, 1) * 0.8);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // ---- interaction ----
  let dragY = 0, dragX = 0, vel = 0, dragging = false, lastX = 0, lastY = 0;
  let spin = 0, spinTarget = 0, pending = null, current = 0;
  let scrollTurn = 0;

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY; vel = 0;
    canvas.setPointerCapture(e.pointerId);
    stage.dataset.touched = '';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = (e.clientX - lastX) * 0.012;
    dragY += dx; vel = dx;
    dragX = THREE.MathUtils.clamp(dragX + (e.clientY - lastY) * 0.004, -0.35, 0.35);
    lastX = e.clientX; lastY = e.clientY;
  });
  const end = () => { dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  // keyboard: the canvas is focusable for arrow-key spinning
  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { dragY -= 0.4; e.preventDefault(); }
    if (e.key === 'ArrowRight') { dragY += 0.4; e.preventDefault(); }
  });

  const hero = stage.closest('.hero');
  function onScroll() {
    const r = hero.getBoundingClientRect();
    scrollTurn = THREE.MathUtils.clamp(-r.top / Math.max(r.height, 1), 0, 1) * Math.PI * 1.2;
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  // ---- render loop (paused offscreen) ----
  let visible = true, raf = 0;
  const clock = new THREE.Clock();
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf) { clock.getDelta(); raf = requestAnimationFrame(tick); }
  }).observe(stage);

  function tick() {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    if (!dragging) { dragY += vel; vel *= 0.92; dragX *= 0.94; }

    // swap spin: one full turn, textures change when the panel is edge-on
    if (spinTarget > spin) {
      spin = Math.min(spinTarget, spin + dt * 7.5);
      if (pending !== null && spin >= spinTarget - Math.PI * 1.5) { apply(pending); pending = null; }
    }

    const idle = reducedMotion ? 0 : Math.sin(t * 0.7) * 0.45;
    const bob = reducedMotion ? 0 : Math.sin(t * 1.4) * 0.05;
    pivot.rotation.y += ((idle + dragY + spin + scrollTurn) - pivot.rotation.y) * 0.12;
    pivot.rotation.x += ((dragX + (reducedMotion ? 0 : Math.sin(t * 0.5) * 0.05)) - pivot.rotation.x) * 0.12;
    carrier.position.y = 0.05 + bob;
    shadow.scale.setScalar(1 - bob * 1.5);

    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && visible && !raf) { clock.getDelta(); raf = requestAnimationFrame(tick); }
  });

  // ---- public ----
  const ready = apply(0).then(() => {
    resize();
    stage.dataset.state = 'ready';
    raf = requestAnimationFrame(tick);
    PRINTS.forEach((_, i) => i && texturesFor(i)); // warm the rest
  });

  return {
    ready,
    show(i) {
      if (i === current) return;
      current = i;
      if (reducedMotion) { apply(i); return; }
      pending = i;
      spinTarget = spin + Math.PI * 2;
    },
  };
}
