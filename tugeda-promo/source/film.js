// Tugeda promo. Everything is a function of time, so any frame can be drawn on its own.
export default async ({ m, THREE, W, H }) => {
  const { sin, cos, min, max, PI, exp, abs } = Math;
  const cl = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const seg = (a, b, t) => cl((t - a) / (b - a));
  const io = (a, b, t) => { t = seg(a, b, t); return t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2; };
  const out = (a, b, t) => 1 - (1 - seg(a, b, t)) ** 4;
  const pop = (a, b, t) => { t = seg(a, b, t); return t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; };
  const P = m.PRINTS, by = (k) => P.findIndex((p) => p.key === k), INK = '#17130f', CREAM = '#fff8ea';

  const css = document.createElement('style'); css.textContent = `
    body { background: ${INK}; color: ${INK}; } .L { position: absolute; inset: 0; overflow: hidden; }
    .sec { position: absolute; left: 0; width: 100%; height: ${H + 2}px; } canvas { position: absolute; left: 0; top: 0; }
    .T { position: absolute; left: 0; width: 100%; text-align: center; font: 400 170px/.95 'Bagel Fat One'; letter-spacing: -.02em; white-space: nowrap; }
    .T s { display: inline-block; text-decoration: none; overflow: hidden; padding: .1em .02em .22em; margin: -.1em -.02em -.22em; } .T i { display: inline-block; font-style: normal; }
    .pill { position: absolute; left: 0; top: 0; padding: 12px 28px; border-radius: 99px; background: ${INK}; color: #fff; font: 700 34px/1.2 Figtree; white-space: nowrap; }
    .badge { position: absolute; left: 50%; top: 92px; translate: -50% 0; display: flex; align-items: center; gap: 14px; padding: 8px 34px 8px 14px; border-radius: 99px; background: #fff; font: 700 32px/1 Figtree; }
    .badge img { width: 76px; height: 76px; }
    .phone { position: absolute; left: ${W / 2 - 316}px; top: 520px; width: 632px; height: 1346px; border-radius: 92px; background: #0c0b0a; padding: 20px; box-shadow: 0 60px 90px rgb(40 60 0 / .35), inset 0 0 0 3px #4a4540; }
    .phone div { width: 100%; height: 100%; border-radius: 72px; overflow: hidden; } .phone img { width: 100%; display: block; }`;
  document.head.append(css);
  const el = (p, cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; p.append(e); return e; };

  // ---- layers ----
  const bg = el(document.body, 'L'), back = el(document.body, 'L');
  const gl = document.createElement('canvas'); document.body.append(gl);
  const front = el(document.body, 'L');
  const secs = [P[by('star')].field, P[by('owl')].field, P[by('bat')].field, INK].map((c, i) => { const s = el(bg, 'sec'); s.style.background = c; return s; });

  // ---- melting dots ----
  const gc = document.createElement('canvas'); gc.width = W; gc.height = H; bg.prepend(gc);
  const g = gc.getContext('webgl', { preserveDrawingBuffer: true }), pr = g.createProgram();
  for (const [t, s] of [[g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [g.FRAGMENT_SHADER, `precision highp float;
    uniform vec2 R,O;uniform vec3 A,B,E;uniform float k,cell;
    void main(){vec2 p=gl_FragCoord.xy-O;float a=-.62;mat2 M=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 q=M*p/cell,c=floor(q);float f=0.;
      for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 n=c+vec2(float(i),float(j))+.5;float far=length(n*cell)/length(R*.62);
        float r=smoothstep(0.,1.,clamp(k*1.4-far*.35,0.,1.))*.86;vec2 d=q-n;f+=r*r*r/(dot(d,d)+.02);}
      float w=.05+fwidth0(f);gl_FragColor=vec4(1.);}`.replace('float w=.05+fwidth0(f);gl_FragColor=vec4(1.);', 'float w=.03;float in1=smoothstep(.62-w,.62+w,f),rim=smoothstep(.5-w,.5+w,f);if(k>=1.){in1=1.;}vec3 col=mix(mix(A,E,rim),B,in1);gl_FragColor=vec4(col,1.);')]]) {
    const s2 = g.createShader(t); g.shaderSource(s2, s); g.compileShader(s2); if (!g.getShaderParameter(s2, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s2)); g.attachShader(pr, s2);
  }
  g.linkProgram(pr); g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(pr, 'p'), 2, g.FLOAT, false, 0, 0);
  const U = (n) => g.getUniformLocation(pr, n), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const goo = (A, B, E, k, ox, oy, cell) => { g.viewport(0, 0, W, H); g.uniform2f(U('R'), W, H); g.uniform2f(U('O'), ox, H - oy); g.uniform3fv(U('A'), rgb(A)); g.uniform3fv(U('B'), rgb(B)); g.uniform3fv(U('E'), rgb(E)); g.uniform1f(U('k'), k); g.uniform1f(U('cell'), cell); g.drawArrays(g.TRIANGLES, 0, 3); };

  // ---- 3D ----
  const r = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(W, H); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), key = m.studio(r, scene), cam = new THREE.PerspectiveCamera(18, W / H, 1, 300);
  cam.position.z = H / 100 / (2 * Math.tan(9 * PI / 180)); key.position.set(-7, 13, 17); key.shadow.mapSize.set(3072, 3072);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 });
  const cast = P.map((p) => { const c = m.buildCarrier(p, { res: 1024, aniso: 8 }); scene.add(c.root); return c; });
  const put = (i, o) => {
    const c = cast[i], q = { x: W / 2, y: H / 2, h: 900, ry: 0, rx: 0.04, roll: 0, z: 0, ...o }, s = q.h / 3.75 / 100;
    c.root.visible = q.y > -q.h && q.y < H + q.h && q.x > -q.h && q.x < W + q.h && q.h > 2;
    c.root.scale.setScalar(s); c.root.rotation.set(q.rx, q.ry, q.roll); c.root.position.set((q.x - W / 2) / 100, (H / 2 - q.y) / 100, q.z); c.pose(q);
    return c;
  };

  // ---- words ----
  const word = (layer, text, y, size, color = INK) => { const e = el(layer, 'T', [...text].map((c) => `<s><i>${c === ' ' ? '&nbsp;' : c}</i></s>`).join('')); Object.assign(e.style, { fontSize: size + 'px', color, top: '0px' }); e.y = y; e.is = [...e.querySelectorAll('i')]; return e; };
  const show = (e, y, t, a, b = 1e9, step = .035) => { // letters roll up at a, roll out at b
    const on = t >= a && t < b + .35 && y > -500 && y < H + 200; e.style.display = on ? '' : 'none'; if (!on) return;
    e.style.transform = `translateY(${y}px)`;
    e.is.forEach((c, i) => { const p = out(a + i * step, a + i * step + .4, t), q = io(b, b + .3, t); c.style.transform = `translateY(${(1 - p) * 125 - q * 125}%)`; });
  };
  await document.fonts.load("100px 'Bagel Fat One'"); await document.fonts.load("700 30px Figtree");
  const title = word(back, 'Tugeda', 400, 304);
  const seq = ['star', 'owl', 'bat', 'captain', 'denim', 'camo'].map(by);
  const names = seq.map((i) => word(back, P[i].name, 0, 100));
  for (const n of names) { const w0 = n.is.reduce((s, c) => s + c.parentNode.getBoundingClientRect().width, 0); n.size = min(330, 100 * 960 / w0); n.style.fontSize = n.size + 'px'; }
  const five = [word(front, 'Five parts,', 0, 180), word(front, 'all working', 0, 180)], rail = word(front, 'Off the rail', 0, 186);
  const ask = [word(front, 'Pick one, ask', 0, 142), word(front, 'on WhatsApp', 0, 142)], fin = [word(back, 'Which hero', 0, 196, CREAM), word(back, 'is yours?', 0, 196, CREAM)], sign = word(front, 'Tugeda', 0, 230, '#ffdc73');

  // ---- running stitch ----
  const path = `M -60 830 C 160 640 330 960 560 850 S 1010 620 960 960 S 560 1180 640 1420 S 1120 1560 1160 1980`;
  const svg = el(back, 'L', `<svg width="${W}" height="${H}" viewBox="0 0 1080 1920"><mask id="k"><path d="${path}" fill="none" stroke="#fff" stroke-width="40" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></mask><path d="${path}" mask="url(#k)" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-dasharray="40 30"/></svg>`);
  const thread = svg.querySelector('mask path');

  const line = el(back, ''); Object.assign(line.style, { position: 'absolute', left: 0, width: '100%', height: '16px', background: INK });
  const PART = { Hood: ['hood', [0, 1.72, .5]], Seat: ['seat', [0, .55, .95]], 'Waist panel': ['lip', [0, -2.35, .75]], Straps: ['straps', [.6, 2.1, -1.5]], Belt: ['belt', [.5, -1.72, -1.75]] };
  const tags = Object.entries(PART).map(([n, [, p]]) => { const e = el(front, 'pill', n); e.p = p; return e; });
  const phone = el(front, 'phone', '<div></div>'), screen = phone.firstChild;
  const shots = await Promise.all(Array.from({ length: 108 }, async (_, i) => { const im = new Image(); im.src = `/site/${String(i).padStart(3, '0')}.jpg`; await im.decode().catch(() => {}); return im; }));
  el(front, 'badge', '<img src="/img/logo.png">Website concept');
  await Promise.all([...document.images].map((i) => i.decode?.().catch(() => {})));

  const T0 = 3.5, BEAT = .5, v = new THREE.Vector3();
  return (t) => {
    const S = H * (io(6.4, 7.0, t) + io(8.75, 9.4, t) + io(11.0, 11.6, t) + io(14.75, 15.4, t));
    secs.forEach((s, i) => { s.style.transform = `translateY(${H * (i + 1) - S}px)`; });
    gc.style.transform = `translateY(${-S}px)`;
    cast.forEach((c) => { c.root.visible = false; });

    // opening and the print run share one field of colour
    const n = Math.floor((t - T0) / BEAT + 1e-6), at = T0 + n * BEAT;
    const sky = P[0].field, hues = [sky, ...seq.map((i) => P[i].field)], deep = [INK, '#c9f0ff', '#fff3bd', '#ffd9ee', '#dcf5a0', '#ffe9d2', '#e6dcff', '#ffd9a0'];
    if (S < H) {
      if (t < T0) goo(INK, sky, '#ffdc73', t < 1 ? mix(.315, .5, seg(0, .9, t)) : 1, W / 2, H * .5, 118);
      else { const j = min(n, 5); goo(hues[j], hues[j + 1], deep[j + 2], j === n ? seg(at, at + .34, t) : 1, W * .5, H * .56, 104); }
    }
    show(title, title.y - S, t, .8, T0 - .12, .05);
    thread.setAttribute('stroke-dashoffset', 1 - io(1.25, 2.9, t)); svg.style.transform = `translateY(${-S}px)`; svg.style.opacity = 1 - seg(T0 - .1, T0 + .1, t);
    names.forEach((e, i) => show(e, 640 - e.size - S, t, T0 + i * BEAT + .03, i === 5 ? 1e9 : T0 + (i + 1) * BEAT - .08, .012));

    const homeY = 1160, whip = (u) => ({ x: W / 2 - u * 1000, y: homeY - u * 1500, ry: -.3 - u * 4.2, roll: u * .7 });
    if (t < T0 + .4) { // Ladybug rises, turning, and settles
      const p = pop(1.15, 2.2, t), q = seg(T0 - .05, T0 + .3, t) ** 1.8;
      const o = q > 0 ? whip(q) : { y: homeY + (1 - p) * 1500, ry: -.3 - (1 - out(1.15, 2.7, t)) * 7.6 + sin(max(0, t - 2.4) * 2.2) * .28, roll: (1 - p) * .3 };
      if (t > 1.1) put(0, { h: 1230, ...o });
    }
    seq.forEach((i, j) => { // each beat: the next carrier comes in on the diagonal
      const a = T0 + j * BEAT, b = a + BEAT; if (t < a - .02 || (j < 5 && t > b + .35) || S >= H) return;
      const p = pop(a - .02, a + .36, t), q = j < 5 ? seg(b - .05, b + .3, t) ** 1.8 : 0;
      const o = q > 0 ? whip(q) : { x: W / 2 + (1 - p) * 620, y: homeY + (1 - p) * 1050 - S, ry: -.3 + (1 - p) * 2.6 + (t - a) * .25, roll: -(1 - p) * .5 };
      put(i, { h: mix(420, 1230, cl(p)), ...o });
    });

    // rail places
    const st = by('star'), pan = mix(640, -640, seg(9.0, 11.35, t)), railY = 2 * H - S + 640;
    const slot = (i) => { const x = W / 2 + (i - 3) * 255 + pan, turn = exp(-(((x - W / 2) / 170) ** 2)); return { x, y: railY + 455 + 16, h: 930, ry: mix(1.15, -.1, turn), roll: sin(t * 5 - i * .7) * .035, hook: 1, z: turn * 1.2 }; };
    line.style.transform = `translateY(${railY}px)`;
    if (S > H && S < 3 * H) P.forEach((_, i) => { if (i !== st || t > 9.4) put(i, slot(i)); });

    // five parts
    if (t > 6.4 && t <= 9.4) {
      const e = pop(7.0, 7.55, t) * (1 - io(8.6, 9.0, t)), f = io(8.7, 9.4, t), b = slot(st), y0 = H - S + 1170;
      const a = { x: W / 2 + 25, y: max(y0, y0 + S - H), h: mix(1060, 830, cl(e)), ry: -.95 + (t - 7) * .16, rx: .16, z: 0, roll: 0 };
      const o = {}; for (const k in a) o[k] = mix(a[k], b[k] ?? 0, f);
      const c = put(st, { ...o, explode: e, hook: f > .85 ? 1 : 0 }); c.root.updateMatrixWorld();
      tags.forEach((g2, i) => { const s = pop(7.35 + i * .09, 7.65 + i * .09, t) * (1 - seg(8.5, 8.65, t)); g2.style.display = s > 0 ? '' : 'none'; v.set(...g2.p); c.root.localToWorld(v).project(cam); const w = g2.offsetWidth / 2 + 24; g2.style.transform = `translate(${cl((v.x * .5 + .5) * W, w, W - w)}px, ${(.5 - v.y * .5) * H}px) translate(-50%,-50%) scale(${s})`; });
    } else tags.forEach((g2) => { g2.style.display = 'none'; });
    five.forEach((e, i) => show(e, 250 + i * 175 + H - S, t, 6.7 + i * .12));
    show(rail, 285 + 2 * H - S, t, 9.05);

    // the real site, on a phone
    ask.forEach((e, i) => show(e, 225 + i * 140 + 3 * H - S, t, 11.3 + i * .12));
    const ph = 3 * H - S; phone.style.display = abs(ph) < H * 1.2 ? '' : 'none';
    phone.style.transform = `perspective(2600px) translateY(${ph + (1 - pop(11.1, 11.95, t)) * 700}px) rotateY(${mix(-26, 0, out(11.2, 12.4, t)) + sin(t * 1.3) * 2.5}deg) rotateX(${mix(14, 2, out(11.2, 12.3, t))}deg)`;
    screen.replaceChildren(shots[cl(Math.floor((t - 11.35) * 30), 0, 107)]);

    // everyone, for the last line
    fin.forEach((e, i) => show(e, 250 + i * 190 + 4 * H - S, t, 15.1 + i * .14));
    show(sign, 1600 + 4 * H - S, t, 16.0, 1e9, .05);
    if (t > 14.75) [[3, 0, 960, 0, 3], [1, -250, 780, .1, 1.2], [2, 250, 780, .15, 1.2], [4, -415, 600, .25, -.8], [6, 415, 600, .3, -.8]].forEach(([, dx, h, d, z], i) => {
      const k = [0, by('star'), by('bat'), by('owl'), by('captain')][i], p = pop(15.15 + d, 15.85 + d, t);
      put(k, { x: W / 2 + dx, y: 4 * H - S + 1130 - (h < 700 ? 150 : h < 900 ? 70 : 0) + (1 - p) * 1300, h, z, ry: -dx / 900 + (1 - p) * 3 + sin(t * 1.6 + i) * .1, roll: -dx / 5000 });
    });
    r.render(scene, cam);
  };
};
