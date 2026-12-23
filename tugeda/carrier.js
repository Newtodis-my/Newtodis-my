// The Tugeda carrier as real geometry: seat panel, sleeping hood, waist lip,
// padded straps, belt, buckles and a sleeping baby. Prints are drawn in model
// units, so they stay sharp at any size.
import * as THREE from './vendor/three.module.min.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { PI, sin, cos, hypot, atan2, max, min, abs, sign } = Math;

/* ---------- shape ---------- */

// The surface every panel follows: it wraps the baby and fills out at the seat.
const bend = (x, y) => {
  const d = 0.3 + 0.34 * Math.exp(-(((y + 0.3) / 0.75) ** 2));
  return d * (1 - (x / 1.12) ** 2);
};

const mirror = (right) => [...right, ...right.filter((p) => p[0] > 0.001).map(([x, y]) => [-x, y]).reverse()];

const OUTLINE = {
  seat: mirror([[0, 1.12], [0.7, 1.12], [0.8, 0.5], [0.98, 0.0], [0.97, -0.4], [0.8, -0.95], [0.5, -1.2], [0, -1.26]]),
  lip: mirror([[0, -0.75], [0.82, -0.75], [0.86, -1.1], [0.66, -1.5], [0.34, -1.72], [0, -1.78]]),
  hood: mirror([[0, 1.62], [0.4, 1.6], [0.66, 1.5], [0.72, 1.3], [0.98, -0.02], [0.9, -0.1], [0, -0.14]]),
  owl: mirror([[0, 1.42], [0.36, 1.46], [0.8, 1.78], [0.9, 1.74], [0.82, 1.2], [0.99, 0.4], [0.94, -0.02], [0, -0.14]]),
  bat: mirror([[0, 1.62], [0.42, 1.52], [0.6, 1.4], [0.79, 1.95], [0.84, 1.9], [0.86, 1.0], [0.93, 0.0], [0.86, -0.1], [0, -0.14]]),
};

// Rounds the corners (Chaikin), then samples the outline by angle around its centre.
function contour(points, n = 144) {
  let p = points;
  for (let k = 0; k < 3; k++) {
    p = p.flatMap((a, i) => {
      const b = p[(i + 1) % p.length];
      return [[a[0] * 0.8 + b[0] * 0.2, a[1] * 0.8 + b[1] * 0.2], [a[0] * 0.2 + b[0] * 0.8, a[1] * 0.2 + b[1] * 0.8]];
    });
  }
  const ys = p.map((q) => q[1]);
  const cy = (max(...ys) + min(...ys)) / 2;
  const ring = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * PI * 2, dx = cos(t), dy = sin(t);
    let best = 0;
    for (let k = 0; k < p.length; k++) {
      const [ax, ay] = p[k], [bx, by] = p[(k + 1) % p.length];
      const ex = bx - ax, ey = by - ay, det = ex * dy - ey * dx;
      if (abs(det) < 1e-9) continue;
      const r = (ex * (ay - cy) - ey * ax) / det, s = (dx * (ay - cy) - dy * ax) / det;
      if (s >= -1e-6 && s <= 1 + 1e-6 && r > best) best = r;
    }
    ring.push([dx * best, cy + dy * best]);
  }
  return { ring, cy };
}

// A closed, padded panel. Front and back share their edge, so there is no seam.
function panel(points, { offset = 0, thick = 0.1, rings = 12 }) {
  const { ring, cy } = contour(points), n = ring.length;
  const base = [], uv = [], index = [];
  const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]);
  const box = { x0: min(...xs), x1: max(...xs), y0: min(...ys), y1: max(...ys) };
  const add = (x, y, dz) => {
    base.push(x, y, dz);
    uv.push((x - box.x0) / (box.x1 - box.x0), (y - box.y0) / (box.y1 - box.y0));
    return base.length / 3 - 1;
  };
  const side = (s, edge) => {
    const centre = add(0, cy, offset + s * thick), rows = [];
    for (let r = 1; r <= rings; r++) {
      if (r === rings && edge) { rows.push(edge); break; }
      const k = 1 - (1 - r / rings) ** 1.7; // finer near the edge, where it curves
      rows.push(ring.map(([x, y]) => add(x * k, cy + (y - cy) * k, offset + s * thick * (1 - k ** 7) ** 0.5)));
    }
    const tri = (a, b, c) => (s > 0 ? index.push(a, b, c) : index.push(a, c, b));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(centre, rows[0][i], rows[0][j]);
      for (let r = 1; r < rows.length; r++) {
        tri(rows[r - 1][i], rows[r][i], rows[r][j]);
        tri(rows[r - 1][i], rows[r][j], rows[r - 1][j]);
      }
    }
    return rows[rings - 1];
  };
  const edge = side(1);
  const split = index.length;
  side(-1, edge);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(base), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.addGroup(0, split, 0);
  g.addGroup(split, index.length - split, 1);
  g.userData = { base: Float32Array.from(base), box, ring };
  return g;
}

// Bound edge: a thin tube that runs round the panel.
function piping(ring, offset, r = 0.028) {
  const curve = new THREE.CatmullRomCurve3(ring.filter((_, i) => i % 2 === 0).map(([x, y]) => V(x, y, offset)), true, 'centripetal');
  const g = new THREE.TubeGeometry(curve, 200, r, 7, true);
  g.userData = { base: Float32Array.from(g.attributes.position.array) };
  return g;
}

// Lays a flat panel on the bend. fold 0 = up over the head, 1 = folded down.
const HINGE = 0.0;
function drape(g, fold = 0) {
  const { base } = g.userData, p = g.attributes.position.array;
  const phi = fold * PI * 0.985, c = cos(phi), s = sin(phi);
  for (let i = 0; i < p.length; i += 3) {
    const x = base[i], y = base[i + 1], dz = base[i + 2];
    p[i] = x;
    if (!fold || y < HINGE) { p[i + 1] = y; p[i + 2] = bend(x, y) + dz; continue; }
    const d = y - HINGE, y2 = HINGE - d * 0.82;
    p[i + 1] = HINGE + d * c * (1 - 0.18 * fold) + dz * s * 0.2;
    p[i + 2] = bend(x, y) * (1 - fold) + (bend(x, max(y2, -0.9)) + (0.38 - 0.13 * d) * min(1, d * 5 + 0.4)) * fold + (dz - 0.15) * c + 0.15 * (1 - fold) + d * s * 0.8;
  }
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
}

// Sweeps a soft rectangular section along a curve, keeping its flat side steady.
function sweep(points, { width, thick, axis, steps = 44, taper = 0 }) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal'), m = 14;
  const pos = [], uv = [], index = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, c = curve.getPointAt(t), T = curve.getTangentAt(t);
    const S = axis.clone().addScaledVector(T, -axis.dot(T)).normalize(), N = T.clone().cross(S);
    const e = min(1, min(t, 1 - t) / 0.06), cap = taper ? (1 - (1 - e) ** 2) ** 0.5 * (1 - taper) + taper : 1;
    for (let k = 0; k <= m; k++) {
      const a = (k / m) * PI * 2, ca = cos(a), sa = sin(a);
      const u = sign(ca) * abs(ca) ** 0.55 * width * 0.5 * (0.35 + 0.65 * cap), v = sign(sa) * abs(sa) ** 0.75 * thick * 0.5 * cap;
      pos.push(c.x + S.x * u + N.x * v, c.y + S.y * u + N.y * v, c.z + S.z * u + N.z * v);
      uv.push(k / m, t * curve.getLength() * 1.4);
    }
  }
  const w = m + 1;
  for (let i = 0; i < steps; i++) for (let k = 0; k < m; k++) {
    const a = i * w + k;
    index.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
  }
  for (const row of [0, steps]) {
    const c = pos.length / 3, q = curve.getPointAt(row / steps);
    pos.push(q.x, q.y, q.z); uv.push(0.5, 0);
    for (let k = 0; k < m; k++) row ? index.push(c, row * w + k + 1, row * w + k) : index.push(c, k, k + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function buckleGeometry(w = 0.3, h = 0.2, d = 0.07) {
  const r = 0.05, s = new THREE.Shape();
  const x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r);
  s.quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -d / 2);
}

/* ---------- print drawing ---------- */

const INK = '#17171c';
const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const star = (x, y, r, k = 0.42, rot = 0) => Array.from({ length: 10 }, (_, i) => {
  const a = PI / 2 + rot + (i * PI) / 5, q = i % 2 ? r * k : r;
  return [x + cos(a) * q, y + sin(a) * q];
});
const both = (fn) => { fn(1); fn(-1); };
function random(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// Appliqué: a patch with a soft raised edge and a stitched border.
function patch(c, path, fill, thread = 'rgb(255 255 255 / .55)') {
  c.save(); path(); c.shadowColor = 'rgb(0 0 0 / .4)'; c.shadowBlur = 10; c.shadowOffsetY = 3; c.fillStyle = fill; c.fill(); c.restore();
  if (!thread) return;
  c.save(); path(); c.clip(); path(); c.lineWidth = 0.062; c.strokeStyle = 'rgb(0 0 0 / .1)'; c.stroke();
  c.restore();
  c.save(); path(); c.setLineDash([0.036, 0.022]); c.lineWidth = 0.011; c.strokeStyle = thread; c.stroke(); c.restore();
}
const oval = (c, x, y, rx, ry, rot = 0) => () => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, PI * 2); };
const shape = (c, pts) => () => poly(c, pts);
function glitter(c, path, seed) {
  patch(c, path, '#d9dbe2', null);
  const r = random(seed);
  c.save(); path(); c.clip();
  for (let i = 0; i < 2600; i++) { c.fillStyle = `rgb(${r() > 0.5 ? '255 255 255' : '120 124 140'} / ${r() * 0.6})`; c.fillRect(r() * 2 - 1, r() * 2 - 0.2, 0.012, 0.012); }
  c.restore();
}

export const PRINTS = [
  {
    key: 'ladybug', name: 'Ladybug', field: '#8fd4f4', pad: '#1b1b20', lip: '#1b1b20', hood: '#d9202f', seat: '#1b1b20', trim: '#8f111d', sock: '#d9202f',
    drawHood(c) {
      c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 0.055;
      both((s) => { c.beginPath(); c.moveTo(s * 0.2, 0.68); c.quadraticCurveTo(s * 0.24, 0.95, s * 0.42, 1.06); c.stroke(); patch(c, oval(c, s * 0.43, 1.07, 0.066, 0.066), INK, null); });
      patch(c, () => { c.beginPath(); c.moveTo(-0.6, -0.02); c.bezierCurveTo(-0.6, 0.98, 0.6, 0.98, 0.6, -0.02); c.closePath(); }, INK);
      both((s) => { patch(c, oval(c, s * 0.155, 0.45, 0.155, 0.19), '#fff', null); patch(c, oval(c, s * 0.115, 0.42, 0.075, 0.1), INK, null); c.fillStyle = '#fff'; oval(c, s * 0.115 + 0.022, 0.46, 0.025, 0.03)(); c.fill(); });
      c.strokeStyle = '#fff'; c.lineWidth = 0.03; c.beginPath(); c.arc(0, 0.27, 0.15, PI * 1.15, PI * 1.85); c.stroke();
    },
    drawSeat(c) {
      both((s) => {
        patch(c, shape(c, [[s * 1.1, 0.2], [s * 0.1, 0.2], [s * 0.42, -1.0], [s * 0.62, -1.16], [s * 1.1, -0.6]]), '#d9202f');
        patch(c, oval(c, s * 0.62, -0.5, 0.15, 0.2, s * 0.25), INK);
      });
    },
  },
  {
    key: 'star', name: 'Pink Star', field: '#ffdc73', pad: '#e0317f', lip: '#e0317f', hood: '#b61f63', seat: '#14141c', trim: '#7d1243', sock: '#ffdc73',
    drawHood(c) {
      glitter(c, shape(c, star(0, 0.7, 0.56, 0.5)), 3);
      patch(c, shape(c, star(0, 0.7, 0.4, 0.5)), '#b61f63', null);
      glitter(c, shape(c, star(0, 0.7, 0.25, 0.5)), 5);
    },
    drawSeat(c) {
      const r = random(11), hues = ['#ff4f8b', '#ffd23f', '#58d3ff', '#8be05a', '#ff8a3d', '#b48cff', '#ffffff'];
      for (let i = 0; i < 620; i++) { poly(c, star(r() * 2.2 - 1.1, r() * 2.6 - 1.4, 0.018 + r() ** 2 * 0.062, 0.45, r() * 2)); c.fillStyle = hues[(r() * hues.length) | 0]; c.fill(); }
    },
  },
  {
    key: 'owl', name: 'Owl', shape: 'owl', field: '#f4b9d9', pad: '#565a70', lip: 'seat', hood: '#6a6e86', seat: '#e9eaee', trim: '#3f4255', sock: '#f08bb0',
    drawHood(c) {
      both((s) => {
        patch(c, oval(c, s * 0.47, 0.5, 0.41, 0.37), '#f2a0b8');
        patch(c, oval(c, s * 0.42, 0.51, 0.22, 0.22), '#fff', null);
        patch(c, oval(c, s * 0.38, 0.51, 0.14, 0.15), INK, null);
        c.fillStyle = '#fff'; oval(c, s * 0.38 + 0.05, 0.57, 0.035, 0.04)(); c.fill();
      });
      patch(c, shape(c, [[-1.1, 1.9], [-1.1, 0.95], [-0.62, 0.86], [0, 0.18], [0.62, 0.86], [1.1, 0.95], [1.1, 1.9]]), '#6a6e86');
      c.strokeStyle = '#484c61'; c.lineWidth = 0.02;
      for (const k of [0.14, 0.27, 0.4]) { c.beginPath(); c.moveTo(-0.75, 1.02 + k); c.lineTo(0, 0.3 + k * 1.1); c.lineTo(0.75, 1.02 + k); c.stroke(); }
    },
    drawSeat: chevron, drawLip: chevron,
  },
  {
    key: 'bat', name: 'Bat', shape: 'bat', field: '#b9da6c', pad: '#1d1d24', lip: '#1d1d24', hood: '#1d1d24', seat: '#1d1d24', trim: '#34343f', sock: '#f6cb3c',
    drawHood(c) {
      both((s) => patch(c, () => { c.beginPath(); c.moveTo(s * 0.09, 0.86); c.quadraticCurveTo(s * 0.4, 0.98, s * 0.68, 1.2); c.quadraticCurveTo(s * 0.68, 0.84, s * 0.4, 0.8); c.quadraticCurveTo(s * 0.18, 0.78, s * 0.09, 0.86); }, '#f1f1f8'));
      patch(c, shape(c, [[-0.54, 0.74], [0, 0.6], [0.54, 0.74], [0.54, 0.16], [0.36, -0.06], [-0.36, -0.06], [-0.54, 0.16]]), '#f6cb3c', 'rgb(120 80 0 / .6)');
    },
    drawSeat(c) { patch(c, shape(c, [[-1.1, 0.3], [1.1, 0.3], [0.84, -0.62], [0.56, -0.98], [0.34, -0.86], [0, -1.16], [-0.34, -0.86], [-0.56, -0.98], [-0.84, -0.62]]), '#646a85'); },
  },
  {
    key: 'captain', name: 'Captain', field: '#ffcfa3', pad: '#22305e', lip: 'seat', hood: '#22305e', seat: '#f4f1ea', trim: '#c4212f', sock: '#c4212f',
    drawHood(c) { glitter(c, shape(c, star(0, 0.68, 0.58, 0.4)), 7); },
    drawSeat: stripes, drawLip: stripes,
  },
  {
    key: 'denim', name: 'Denim', field: '#cdbcf6', pad: '#35427f', lip: 'seat', hood: '#4553a0', seat: '#3d4a92', trim: '#29336a', sock: '#fff', weave: 'denim',
    drawHood(c) {
      const o = [[-0.48, 1.22], [0.48, 1.22], [0.5, 0.36], [0, 0.04], [-0.5, 0.36]];
      patch(c, shape(c, o), '#2f3a79', '#e2a04a');
      c.save(); c.setLineDash([0.04, 0.024]); c.lineWidth = 0.014; c.strokeStyle = '#e2a04a';
      c.beginPath(); c.moveTo(-0.46, 1.1); c.lineTo(0.46, 1.1); c.stroke();
      c.beginPath(); c.moveTo(-0.47, 0.82); c.bezierCurveTo(-0.1, 0.8, 0.2, 0.62, 0.06, 0.48); c.bezierCurveTo(-0.02, 0.4, -0.12, 0.5, -0.05, 0.6); c.bezierCurveTo(0.05, 0.74, 0.25, 0.82, 0.47, 0.82); c.stroke(); c.restore();
      tape(c, 0.42, 0.92, 0.1, 0.17);
    },
    drawSeat(c) { tape(c, 0.42, -1.4, 0.15, 1.7); }, drawLip(c) { tape(c, 0.42, -1.9, 0.15, 1.7); },
  },
  {
    key: 'camo', name: 'Camo', field: '#ffb95c', pad: '#4b5a36', lip: 'seat', hood: '#1d1d22', seat: '#e3dcc4', trim: '#3a3a42', sock: '#4b5a36',
    drawHood(c) { patch(c, () => { c.beginPath(); c.roundRect(-0.2, -0.06, 0.4, 0.15, 0.02); }, '#c4212f', '#fff'); },
    drawSeat: camo, drawLip: camo,
  },
];

function chevron(c) {
  c.strokeStyle = '#5d6177'; c.lineWidth = 0.062; c.lineJoin = 'miter';
  for (let y = -2; y < 1.4; y += 0.145) { c.beginPath(); for (let i = -14; i <= 14; i++) c.lineTo(i * 0.085, y + (i & 1 ? 0.075 : 0)); c.stroke(); }
}
function stripes(c) { c.fillStyle = '#c4212f'; for (const x of [-0.98, -0.42, 0.14, 0.7]) c.fillRect(x, -2, 0.28, 3.6); }
function tape(c, x, y, w, h) { [['#f7f7f7', 0], ['#cf2435', 1], ['#25316c', 2]].forEach(([f, i]) => { c.fillStyle = f; c.fillRect(x + (i * w) / 3, y, w / 3 + 0.002, h); }); }
function camo(c) {
  const r = random(23);
  for (const f of ['#5d7a43', '#33402a', '#7a5638', '#2a211c', '#5d7a43']) for (let i = 0; i < 105; i++) {
    let x = r() * 2.3 - 1.15, y = r() * 3.2 - 1.9; c.fillStyle = f;
    for (let k = 0; k < 5; k++) { c.fillRect(x, y, 0.05 + r() * 0.09, 0.035 + r() * 0.05); x += r() * 0.12 - 0.06; y += r() * 0.09 - 0.045; }
  }
}

let weaveTile;
function weave() {
  if (weaveTile) return weaveTile;
  const n = 128, k = document.createElement('canvas'); k.width = k.height = n;
  const c = k.getContext('2d'), im = c.createImageData(n, n), r = random(5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const over = ((x >> 2) + (y >> 2)) & 1, v = 122 + (over ? sin(((x & 3) + 0.5) / 4 * PI) : sin(((y & 3) + 0.5) / 4 * PI)) * 70 + r() * 24, i = (y * n + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  c.putImageData(im, 0, 0);
  weaveTile = new THREE.CanvasTexture(k);
  weaveTile.wrapS = weaveTile.wrapT = THREE.RepeatWrapping;
  return weaveTile;
}

function printTexture(geo, base, draw, res, aniso) {
  const { box, ring } = geo.userData, w = box.x1 - box.x0, h = box.y1 - box.y0;
  const k = document.createElement('canvas'); k.width = res; k.height = Math.round((res * h) / w);
  const c = k.getContext('2d');
  c.setTransform(res / w, 0, 0, -res / w, (-box.x0 * res) / w, (box.y1 * res) / w);
  c.fillStyle = base; c.fillRect(box.x0 - 1, box.y0 - 1, w + 2, h + 2);
  draw?.(c);
  // seam: a soft crease and a row of stitches inside the edge
  const cy = (box.y0 + box.y1) / 2, inset = ring.map(([x, y]) => [x * 0.93, cy + (y - cy) * 0.93]);
  poly(c, inset); c.lineWidth = 0.05; c.strokeStyle = 'rgb(0 0 0 / .13)'; c.stroke();
  c.setLineDash([0.04, 0.026]); c.lineWidth = 0.013; c.strokeStyle = 'rgb(255 255 255 / .5)'; c.stroke();
  const t = new THREE.CanvasTexture(k);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

/* ---------- shared geometry ---------- */

let shared;
function geometry() {
  if (shared) return shared;
  const g = { seat: panel(OUTLINE.seat, { thick: 0.09 }), lip: panel(OUTLINE.lip, { offset: -0.12, thick: 0.08 }) };
  for (const k of ['seat', 'lip']) drape(g[k]);
  g.lipPipe = piping(g.lip.userData.ring, -0.12); drape(g.lipPipe);
  g.seatPipe = piping(g.seat.userData.ring, 0); drape(g.seatPipe);
  g.pads = [1, -1].map((s) => sweep([V(s * 0.6, 0.86, 0.02), V(s * 0.74, 1.4, -0.06), V(s * 0.84, 1.68, -0.42), V(s * 0.86, 1.5, -0.92), V(s * 0.88, 0.92, -1.2), V(s * 0.92, 0.35, -1.16)], { width: 0.44, thick: 0.17, axis: V(1, 0, 0), taper: 0.25 }));
  g.webs = [1, -1].map((s) => sweep([V(s * 0.92, 0.42, -1.17), V(s * 0.97, 0.0, -1.02), V(s * 1.06, -0.2, -0.6), V(s * 1.03, -0.22, -0.15), V(s * 0.9, -0.2, 0.14)], { width: 0.14, thick: 0.035, axis: V(0.35, 1, 0) }));
  g.belts = [1, -1].map((s) => sweep([V(s * 0.6, -1.04, 0.2), V(s * 0.98, -1.03, -0.1), V(s * 1.14, -1.02, -0.62), V(s * 0.86, -1.02, -1.16), V(s * 0.34, -1.02, -1.4)], { width: 0.42, thick: 0.13, axis: V(0, 1, 0), taper: 0.3 }));
  g.beltWeb = sweep([V(-0.4, -1.02, -1.39), V(0, -1.02, -1.45), V(0.4, -1.02, -1.39)], { width: 0.15, thick: 0.035, axis: V(0, 1, 0), steps: 16 });
  g.chest = sweep([V(-0.88, 1.05, -1.2), V(0, 1.02, -1.29), V(0.88, 1.05, -1.2)], { width: 0.1, thick: 0.03, axis: V(0, 1, 0), steps: 20 });
  g.buckle = buckleGeometry(); g.clip = buckleGeometry(0.22, 0.2, 0.06);
  // baby
  g.head = new THREE.SphereGeometry(0.43, 40, 30);
  g.hair = new THREE.SphereGeometry(0.447, 40, 20, 0, PI * 2, 0, PI * 0.52);
  g.ball = new THREE.SphereGeometry(1, 22, 16);
  g.lid = new THREE.TorusGeometry(0.07, 0.013, 8, 20, PI);
  g.torso = new THREE.CapsuleGeometry(0.46, 0.75, 8, 24);
  g.legs = [1, -1].map((s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.45, -0.78, 0.12), V(s * 0.84, -0.6, 0.2), V(s * 1.1, -0.56, 0.22), V(s * 1.17, -0.8, 0.2), V(s * 1.12, -1.06, 0.2)], false, 'centripetal'), 36, 0.205, 16));
  g.hook = new THREE.TorusGeometry(0.15, 0.026, 10, 32, PI * 1.45);
  return (shared = g);
}
const hoods = {};
const hoodGeometry = (kind) => (hoods[kind] ??= panel(OUTLINE[kind], { offset: 0.15, thick: 0.075, rings: 11 }));

/* ---------- carrier ---------- */

export function buildCarrier(print, { res = 1024, aniso = 4 } = {}) {
  const g = geometry(), root = new THREE.Group(), made = [];
  const bump = weave();
  const cloth = (o, repeat = 9) => {
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.86, sheen: 0.55, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff').multiplyScalar(0.22), bumpScale: 1.1, ...o });
    m.bumpMap = bump.clone(); m.bumpMap.repeat.set(repeat, repeat);
    return m;
  };
  const mesh = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const group = () => { const q = new THREE.Group(); root.add(q); return q; };
  const texture = (geo, base, draw) => { const t = printTexture(geo, base, draw, res, aniso); made.push(t); return t; };

  const plastic = new THREE.MeshPhysicalMaterial({ color: '#18181c', roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.4 });
  const web = cloth({ color: '#202026' }, 3), trim = cloth({ color: print.trim }, 4), pad = cloth({ color: print.pad }, 2.2), lining = cloth({ color: '#2b2b33' });

  const seat = group();
  mesh(g.seat, [cloth({ map: texture(g.seat, print.seat, print.drawSeat) }), lining], seat);
  mesh(g.seatPipe, trim, seat);

  const lip = group();
  mesh(g.lip, [cloth({ map: texture(g.lip, print.lip === 'seat' ? print.seat : print.lip, print.drawLip) }), lining], lip);
  mesh(g.lipPipe, trim, lip);

  // Each carrier folds its own hood, so it needs its own copy.
  const hood = group(), source = hoodGeometry(print.shape ?? 'hood');
  const hoodGeo = source.clone(); hoodGeo.userData = source.userData;
  const pipe = piping(source.userData.ring, 0.15);
  mesh(hoodGeo, [cloth({ map: texture(source, print.hood, print.drawHood) }), lining], hood);
  mesh(pipe, trim, hood);

  const straps = group();
  g.pads.forEach((q) => mesh(q, pad, straps));
  g.webs.forEach((q) => mesh(q, web, straps));
  mesh(g.chest, web, straps);
  mesh(g.clip, plastic, straps).position.set(0, 1.02, -1.3);
  for (const s of [1, -1]) {
    const b = mesh(g.clip, plastic, straps);
    b.position.set(s * 1.06, -0.21, -0.42); b.rotation.set(0, PI / 2, s * 0.05);
  }

  const belt = group();
  g.belts.forEach((q) => mesh(q, pad, belt));
  mesh(g.beltWeb, web, belt);
  mesh(g.buckle, plastic, belt).position.set(0, -1.02, -1.47);

  const baby = group();
  const skin = new THREE.MeshPhysicalMaterial({ color: '#f3c9a2', roughness: 0.62, sheen: 0.4, sheenColor: new THREE.Color('#ffb59a').multiplyScalar(0.4) });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b1c18', roughness: 0.8 });
  const suit = cloth({ color: '#fff3df' }, 5), sock = cloth({ color: print.sock }, 3);
  const cheek = new THREE.MeshStandardMaterial({ color: '#f09a86', roughness: 0.9 });
  mesh(g.torso, suit, baby).position.set(0, -0.05, -0.16);
  g.legs.forEach((q) => mesh(q, suit, baby));
  for (const s of [1, -1]) { const f = mesh(g.ball, sock, baby); f.scale.set(0.2, 0.17, 0.27); f.position.set(s * 1.13, -1.14, 0.28); f.rotation.y = s * 0.3; }
  const head = new THREE.Group(); baby.add(head);
  mesh(g.head, skin, head);
  const hair = mesh(g.hair, dark, head); hair.rotation.set(-0.62, 0, 0);
  for (const s of [1, -1]) {
    const e = mesh(g.lid, dark, head); e.position.set(s * 0.16, 0.0, 0.397); e.rotation.set(0, s * 0.38, PI); e.castShadow = false;
    const k = mesh(g.ball, cheek, head); k.scale.set(0.068, 0.045, 0.02); k.position.set(s * 0.235, -0.115, 0.348); k.rotation.y = s * 0.6; k.castShadow = false;
    const ear = mesh(g.ball, skin, head); ear.scale.set(0.05, 0.09, 0.07); ear.position.set(s * 0.43, -0.03, 0);
  }
  const nose = mesh(g.ball, skin, head); nose.scale.set(0.05, 0.042, 0.045); nose.position.set(0, -0.07, 0.425);
  const mouth = mesh(g.lid, cheek, head); mouth.scale.setScalar(0.5); mouth.position.set(0, -0.19, 0.383); mouth.rotation.set(0.35, 0, PI);
  head.position.set(0, 1.2, -0.2);
  head.rotation.set(0.12, PI * 0.36, 0.1); // cheek on the wearer's chest, face clear to one side

  const hook = group();
  const steel = new THREE.MeshStandardMaterial({ color: '#c9ccd4', roughness: 0.25, metalness: 0.9 });
  const ring = mesh(g.hook, steel, hook); ring.position.set(0, 2.2, -0.42); ring.rotation.set(0, PI / 2, -0.6);
  const stem = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.34, 10), steel, hook); stem.position.set(0, 1.9, -0.42);
  const bar = mesh(new THREE.CapsuleGeometry(0.035, 1.72, 6, 12), steel, hook); bar.rotation.z = PI / 2; bar.position.set(0, 1.73, -0.42);

  let fold = -1;
  const api = {
    root, print,
    pose({ hood: h = 0, explode: e = 0, cinch = 0, open: o = 0, baby: b = 1, hook: k = 0 }) {
      if (abs(h - fold) > 0.002) { drape(hoodGeo, h); drape(pipe, h); fold = h; }
      hood.position.set(0, 0.34 * e, 1.15 * e);
      seat.position.z = 0.42 * e;
      lip.position.set(0, -0.42 * e, 0.42 * e);
      straps.position.set(0, 0.2 * e + 0.08 * o, -0.85 * e - 0.6 * o);
      straps.scale.set(1 + 0.12 * cinch, 1 + 0.05 * cinch, 1 + 0.32 * cinch);
      belt.position.set(0, -0.34 * e, -0.6 * e);
      belt.scale.set(1 + 0.14 * cinch, 1, 1 + 0.22 * cinch);
      baby.visible = b > 0.01; baby.scale.setScalar(max(b, 0.01));
      baby.position.z = -0.1 * e;
      hook.visible = k > 0.5;
    },
    dispose() { made.forEach((t) => t.dispose()); },
  };
  api.pose({});
  return api;
}

/* ---------- light ---------- */

export function studio(renderer, scene) {
  const env = new THREE.Scene();
  env.background = new THREE.Color('#8b8b90');
  const soft = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  soft(7, 5, -5, 5, 5, 7); soft(3, 8, 7, 1, 1, 4); soft(9, 2.5, 0, 6, -5, 5); soft(10, 10, 0, -7, 0, 0.7);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.035).texture;
  scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight('#fff6ea', 2.1);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffffff', 1.1); rim.position.set(6, 5, -8); scene.add(rim);
  return key;
}

export { THREE };
