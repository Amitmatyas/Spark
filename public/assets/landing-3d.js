/* SPARK landing page, the 3D part. The page is a stack of full-screen sections; scrolling moves the SPARK mark, and the mark
   carries you to the next one (MOVES). Without WebGL, or with animations stopped, the page stays an ordinary scrolling page. */
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { motion, stopClips } from './landing.js';
const C = { purple: 0x7326D4, lilac: 0xECAAFF };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const isPhone = () => innerWidth <= 820;
let catchUp = () => {};

/* ---------- stage ---------- */
function stage(canvas, { fov = 28, env = 1 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isPhone() ? 1.75 : 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, .05, 120);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = env;
  const s = { renderer, scene, camera, w: 1, h: 1, onSize: null };
  const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; s.w = w; s.h = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); s.onSize?.(); };
  const ro = new ResizeObserver(fit); ro.observe(canvas); s.fit = fit; fit();
  return s;
}
/* runs fn(p, t, pointer): p and pointer are eased; time stands still when motion is off */
function run(getP, fn) {
  let p = getP(), t = 0, last = performance.now(); const m = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; m.tx = e.clientX / innerWidth * 2 - 1; m.ty = e.clientY / innerHeight * 2 - 1; });
  const step = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; const k = motion.still ? 1 : 1 - Math.exp(-dt * 7);
    p += (getP() - p) * k; if (!motion.still) { t += dt; m.x += (m.tx - m.x) * k * .5; m.y += (m.ty - m.y) * k * .5; }
    if (fn(p, t, m) !== false) requestAnimationFrame(step); };
  catchUp = () => { p = getP(); };
  requestAnimationFrame(step);
}


/* ---------- the SPARK mark, traced from Branding/logo.png ---------- */
export function logo({ ring, star } = {}) {
  const c = .447, a = .31, k = .06, r = .31, D = Math.PI / 180, s = new THREE.Shape();
  s.moveTo(Math.cos(71 * D), Math.sin(71 * D)); s.absarc(0, 0, 1, 71 * D, 385 * D, false);
  s.lineTo(c + a, c); s.quadraticCurveTo(c + k, c - k, c, c - a);
  s.lineTo(r * Math.cos(19 * D), r * Math.sin(19 * D)); s.absarc(0, 0, r, 19 * D, -288 * D, true);
  s.lineTo(c - a, c); s.quadraticCurveTo(c - k, c + k, c, c + a); s.closePath();
  const q = new THREE.Shape(); const e = .014, A = a - .012; // blunt tips keep the bevel clean
  q.moveTo(A, -e); q.lineTo(A, e); q.quadraticCurveTo(k, k, e, A); q.lineTo(-e, A); q.quadraticCurveTo(-k, k, -A, e); q.lineTo(-A, -e); q.quadraticCurveTo(-k, -k, -e, -A); q.lineTo(e, -A); q.quadraticCurveTo(k, -k, A, -e);
  const ex = (sh, d, b, o = 1) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * o, bevelOffset: -b * o * (o < 1 ? 0 : 1), bevelSegments: 8, curveSegments: 96 }); g.translate(0, 0, -(d - 2 * b) / 2); return g; };
  const g = new THREE.Group();
  g.ring = new THREE.Mesh(ex(s, .4, .04), ring || new THREE.MeshPhysicalMaterial({ color: C.purple, roughness: .3, clearcoat: .7, clearcoatRoughness: .2 }));
  g.star = new THREE.Mesh(ex(q, .42, .018, .6), star || new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35, emissive: 0xffffff, emissiveIntensity: .25 }));
  g.star.position.set(c, c, 0); g.home = c; g.add(g.ring, g.star); return g;
}

let dead = false; $('#stage').addEventListener('webglcontextlost', () => { dead = true; });
const S = stage($('#stage'), { fov: 26, env: .9 }), { scene, camera } = S;
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 5, 5); scene.add(key);
const rim = new THREE.DirectionalLight(C.lilac, 2.5); rim.position.set(4, 1, -4); scene.add(rim);
const A = logo(), B = logo(); scene.add(A, B); // A: the mark you fly through. B: the one waiting behind it

/* outline of the opening: the hole, plus the notch up to the middle of the star */
const D = Math.PI / 180, HOLE = .325, rimPts = [];
for (let i = 0; i <= 40; i++) { const a = lerp(72, 379, i / 40) * D; rimPts.push(new THREE.Vector3(Math.cos(a) * HOLE, Math.sin(a) * HOLE, 0)); }
[[.5, .12], [.58, .34], [.5, .5], [.34, .58], [.12, .5]].forEach(([x, y]) => rimPts.push(new THREE.Vector3(x, y, 0)));
const v = new THREE.Vector3(), opening = o => { o.updateMatrixWorld(); return 'polygon(' + rimPts.map(p => { v.copy(p).applyMatrix4(o.matrixWorld).project(camera); return `${((v.x + 1) * W / 2).toFixed(1)}px ${((1 - v.y) * H / 2).toFixed(1)}px`; }).join(',') + ')'; };

const panels = $$('.panel').map(el => ({ el, z: $('.z', el), in: $('.in', el) }));
let W = 1, H = 1, cover = 1, total = 0, flying = null;
const place0 = () => { if (!flying || panels[0].y0 === undefined) return null; let i = panels.length - 1; while (i > 0 && scrollY < panels[i].y0) i--; const p = panels[i]; return { i, k: (scrollY - p.y0) / (p.rest + p.fly) }; };
/* px of scroll per section: read it (its overflow), rest a little, fly */
function measure() {
  const old = W, oldH = H, at = place0();
  W = innerWidth; H = S.h > 1 ? S.h : innerHeight; cover = Math.hypot(W, H) / 2 * 1.14;
  if (!flying) return;
  let y = 0;
  panels.forEach((p, i) => {
    p.z.style.transform = p.in.style.transform = ''; p.over = Math.max(0, p.in.offsetHeight - H);
    const s = $$('.spot', p.el).find(e => e.offsetWidth), r = s?.getBoundingClientRect(), o = p.el.getBoundingClientRect();
    p.moves = !!s && p.in.contains(s); p.spot = r ? { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, r: r.width / 2 } : { x: W * .2, y: H * .85, r: H * .07 };
    p.blocks = $$('.block', p.el).map(b => { const q = b.getBoundingClientRect(), k = $('.spot', b), z = k?.getBoundingClientRect(); return { id: b.id, y: q.top - o.top, spot: z?.width ? { x: z.left - o.left + z.width / 2, y: z.top - o.top + z.height / 2, r: z.width / 2 } : null }; });
    p.y0 = y; p.rest = p.over + H * .3; p.fly = i < panels.length - 1 ? H * 1.4 : 0; y += p.rest + p.fly;
  });
  total = y; $('#space').style.height = total + H - H * .3 + 'px';
  if (at && (W !== old || H !== oldH)) { const p = panels[at.i]; scrollTo({ top: p.y0 + at.k * (p.rest + p.fly), behavior: 'instant' }); catchUp(); }
}
function mode(fly) { flying = fly; document.body.classList.toggle('fly', fly); if (!fly) { $('#space').style.height = 0; panels.forEach(p => { p.el.style.cssText = p.z.style.cssText = p.in.style.cssText = ''; }); } S.fit(); measure(); }
S.onSize = () => { camera.position.set(0, 0, S.h / 2 / Math.tan(13 * D)); camera.near = 10; camera.far = 9000; camera.updateProjectionMatrix(); measure(); };
/* put a mark at a screen position (px). z lifts it towards the viewer without changing where or how big it looks */
const place = (o, x, y, r, z = 0) => { const d = camera.position.z, q = (d - z) / d; o.position.set((x - W / 2) * q, (H / 2 - y) * q, z); o.scale.set(r * q, r * q, Math.min(r, H * .36) * q); o.visible = r > .5; };
const put = (o, a, z) => { place(o, a.x, a.y, a.r, z); o.rotation.set(a.rx, a.ry, a.rz); };
const mix = (a, b, k) => { const o = {}; for (const i in a) o[i] = lerp(a[i], b[i], k); return o; };
const step = (f, a, b) => smooth((f - a) / (b - a)), line = (f, a, b) => clamp((f - a) / (b - a));
const poly = pts => 'polygon(' + pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',') + ')';
const starShape = (cx, cy, a, rot) => { const out = []; for (let q = 0; q < 4; q++) for (let j = 0; j < 8; j++) { const t = j / 8, k = .194, u = (1 - t) ** 2 + 2 * t * (1 - t) * k, w = t * t + 2 * t * (1 - t) * k, g = rot + q * Math.PI / 2; out.push([cx + a * (u * Math.cos(g) - w * Math.sin(g)), cy + a * (u * Math.sin(g) + w * Math.cos(g))]); } return poly(out); };
const oval = (cx, cy, r, flat) => poly(Array.from({ length: 64 }, (_, i) => [cx + Math.cos(i * Math.PI / 32) * r, cy + Math.sin(i * Math.PI / 32) * r * flat]));

/* extra marks: one for the long page, a loose star, a shower */
const E = logo(), Q = logo(); scene.add(E); Q.ring.visible = false; Q.star.position.set(0, 0, 0); scene.add(Q);
const drops = Array.from({ length: 26 }, () => { const o = new THREE.Group(); o.add(A.ring.clone(), A.star.clone()); scene.add(o); return o; });
const veil = $('#veil'), cloak = (color, clip) => { veil.style.visibility = 'visible'; veil.style.background = color; veil.style.clipPath = clip; };

/* One transition per seam. f: 0 = resting on this section, 1 = resting on the next one.
   c: { a, b: resting poses, p, n: sections, t } . Each one moves the marks and sets n.el's clip. */
const MOVES = {
  // fly through the hole
  through({ f, a, b, p, n, m, t }) {
    const e = f * f * (3 - 2 * f), r = a.r * Math.pow(cover / HOLE / a.r, e), c = smooth(f * 1.5), x = lerp(a.x, W / 2, c), y = lerp(a.y, H / 2, c), k = r * HOLE / cover, still = 1 - smooth(f * 2.2);
    put(A, { x, y, r, rx: a.rx * still, ry: a.ry * still, rz: e * 1.5 });
    const g = Math.pow(r / a.r, .4); if (f) p.z.style.transform = `translate(${x - a.x * g}px,${y - a.y * g}px) scale(${g})`; p.in.style.opacity = 1 - smooth(f * 3.2);
    n.el.style.clipPath = opening(A); n.z.style.transform = `translate(${x - W / 2 * k}px,${y - H / 2 * k}px) scale(${k})`;
    if (b.y - b.r < H && k > .03) put(B, { ...b, x: x + (b.x - W / 2) * k, y: y + (b.y - H / 2) * k, r: b.r * k }, -H * .2 * (1 - k));
  },
  // the star jumps out and opens into the next section
  star({ f, a, b, n }) {
    const u = step(f, 0, .36), s0 = a.r * .31, big = cover / .46, v = line(f, .36, 1), grow = q => H * .2 * Math.pow(big / (H * .2), q * q * .4 + q * .6), rot = -u * Math.PI / 2 - v * .9;
    put(A, a); A.star.visible = f === 0;
    if (f > 0 && f < .36) { const sx = a.x + a.r * .447, sy = a.y - a.r * .447; put(Q, { x: lerp(sx, W / 2, u), y: lerp(sy, H / 2, u) - Math.sin(u * Math.PI) * H * .14, r: lerp(s0, H * .2, u) / .31, rx: 0, ry: u * Math.PI * 2, rz: -rot }, H * .2); }
    if (f >= .36) { const o = grow(Math.min(1, v * 1.12)); const g = step(v, 0, .22); cloak(`rgb(${lerp(255, 126, g)},${lerp(255, 48, g)},255)`, starShape(W / 2, H / 2, o * 1.12, rot)); n.el.style.clipPath = starShape(W / 2, H / 2, grow(v) * lerp(0, 1, step(v, 0, .25)), rot); if (v > .3) A.visible = false; } else n.el.style.clipPath = poly([[0, 0], [0, 0], [0, 0]]);
    const pop = step(f, .74, 1); put(B, { ...b, r: b.r * pop, rz: (1 - pop) * 2 });
  },
  // the mark drops, and the shock wave carries the next section
  drop({ f, a, b, n }) {
    const fx = W / 2, fy = H * .74, r = Math.min(H * .24, W * .3), up = { x: fx, y: -r * .75, r, rx: -.4, ry: 0, rz: 1.2 }, flat = { x: fx, y: fy, r, rx: -1.22, ry: 0, rz: 0 };
    const u = step(f, 0, .3), v = line(f, .3, .5), w = line(f, .5, 1);
    if (f < .3) put(A, mix(a, up, u)); else if (f < .5) put(A, mix(up, flat, Math.pow(v, 1.6))); else { const g = step(w, .12, 1), o = mix(flat, b, g); o.y -= Math.sin(g * Math.PI) * H * .22; o.rz = g * Math.PI * 2; put(A, o); }
    const R = Math.pow(w, 1.25) * Math.hypot(W / 2, H) * 1.5, sq = lerp(.4, 1, smooth(w * 1.4)); if (w > 0) cloak('#AA46FF', oval(fx, fy, R + H * .09 * Math.sin(w * Math.PI), sq)); n.el.style.clipPath = oval(fx, fy, R, sq);
  },
  // the camera dives into the purple body of the mark, and comes back out in the next section
  dive({ f, a, b, p, n }) {
    const out = f >= .5, o = out ? b : a, k = out ? 2 - 2 * f : 2 * f, e = k * (.3 + .7 * k), R = cover / .3, r = o.r * Math.pow(R / o.r, e), w = smooth(e * 1.6), rz = (o.rz || 0) - Math.PI * (out ? 2 - e : e), g = 225 * D, G = g + rz, g0 = g + (o.rz || 0);
    const x = lerp(o.x + .66 * o.r * Math.cos(g0), W / 2, w), y = lerp(o.y - .66 * o.r * Math.sin(g0), H / 2, w), tilt = 1 - w;
    if (f) put(A, { x: x - .66 * r * Math.cos(G), y: y + .66 * r * Math.sin(G), r, rx: o.rx * tilt, ry: o.ry * tilt, rz }, H * .1 * e); else put(A, a);
    n.el.style.clipPath = out ? 'none' : poly([[0, 0], [0, 0], [0, 0]]);
  },
  // a shower of marks washes the page from top to bottom
  rain({ f, a, b, n, t }) {
    const r = Math.max(H * .13, W * .075), gap = r * 1.25, cols = Math.min(13, Math.ceil(W / gap) + 1), x0 = (W - (cols - 1) * gap) / 2, y = lerp(-r * 3.4, H + r * 3.4, line(f, .02, .98)), top = [], wave = j => Math.sin(j * 2.4) * r * .8;
    for (let j = 0; j < cols; j++) { const x = x0 + j * gap; [0, 1].forEach(k => { const o = drops[j * 2 + k]; put(o, { x: x + k * gap / 2, y: y + wave(j) + (k ? -r * .55 : 0), r: r * (k ? .8 : 1), rx: .3 * Math.sin(j + f * 9), ry: .7 * Math.sin(j * 1.7 + f * 11), rz: j * 2 - f * 7 }, k ? H * .05 : H * .14); if (!(f > 0 && f < 1)) o.visible = false; }); top.push([x, y + wave(j)]); }
    n.el.style.clipPath = poly([[W + 9, -9], [-9, -9], [-9, top[0][1]], ...top, [W + 9, top[cols - 1][1]]]);
    if (y < a.y) put(A, a, -H * .05); if (y > b.y) put(B, b, -H * .05);
  },
  // the other way round: this whole page shrinks into the hole of the next mark
  into({ f, a, b, p, n }) {
    const e = 1 - (1 - f) * (1 - f) * (1 + 2 * f), r = b.r * Math.pow(cover / HOLE / b.r, 1 - e), c = step(f, .25, 1), x = lerp(W / 2, b.x, c), y = lerp(H / 2, b.y, c), k = r * HOLE / cover, w = step(f, .5, 1);
    if (!f) { put(A, a); n.el.style.clipPath = poly([[0, 0], [0, 0], [0, 0]]); return; }
    put(B, { x, y, r, rx: b.rx * w, ry: b.ry * w, rz: -(1 - e) * 2 }); p.el.style.zIndex = 3; p.el.style.clipPath = opening(B); p.el.style.opacity = 1 - step(f, .86, .99); p.z.style.transform = `translate(${x - W / 2 * k}px,${y - H / 2 * k}px) scale(${k})`;
    if (f < .9) put(A, { ...a, x: x + (a.x - W / 2) * k, y: y + (a.y - H / 2) * k, r: a.r * k }, -H * .2 * (1 - k)); n.el.style.clipPath = 'none'; n.in.style.opacity = step(f, .45, .95);
  },
};
const ORDER = ['through', 'rain', 'star', 'into', 'drop', 'dive'];

/* The mark on the long page turns with the scroll: once along the prices, its star orbits it on the way to the questions,
   and it flips over on the way to the form. Wide screens keep one mark at the side; on phones each part has its own. */
const LONG = [A, E, B];
const orbit = (o, k) => { const g = Math.PI / 4 + k * Math.PI * 2, d = o.home * Math.SQRT2 + Math.sin(k * Math.PI) * .85; o.star.position.set(Math.cos(g) * d, Math.sin(g) * d, Math.sin(k * Math.PI) * .3); };
const long = (p, base, rd, only) => {
  const [P, F, Z] = p.blocks, wide = !P.spot;
  if (wide) { const fy = Math.min(p.over, F.y - H * .15), zy = Math.min(p.over, Z.y - H * .15); return { ...base, orbit: step(rd, fy - H * .75, fy), rz: -Math.PI * 2 * step(rd, H * .05, fy - H * .75), ry: base.ry + Math.PI * 2 * step(rd, zy - H * .75, zy) }; }
  const all = p.blocks.map((b, j) => { const y = b.spot.y - rd, v = j ? step(H * 1.02 - y, 0, H * .5) : 1; return { ...base, x: b.spot.x, y: y + base.bob, r: b.spot.r * lerp(.4, 1, v), rz: j ? 0 : -Math.PI * 2 * step(rd, 0, H * .3), ry: base.ry + (j === 2 ? (v - 1) * Math.PI * 2 : 0), orbit: j === 1 ? v : 0 }; });
  return only === undefined ? all : all[only];
};
const fades = $$('#tail :is(h2, .lead, .prices li, .note, details, .field, #submitBtn, footer)').filter(e => !e.parentElement.closest('.fade')); fades.forEach(e => e.classList.add('fade'));
const film = $('.film'), nav = $('#nav'), form = $('#contact'); let cur = -1, filmOff = false;
addEventListener('pointerdown', () => { filmOff = false; }); // autoplay was refused: try again after a tap

/* a menu link flies through the mark straight to its section, without passing the ones between */
const ALIAS = { work: 'works', services: 'video', pricing: 'prices' }; // links to the previous page's sections
let jump = null, here = 0;
const find = id => { const el = document.getElementById(ALIAS[id] || id), i = panels.findIndex(p => p.el.contains(el)); if (!el || i < 0) return null; const q = panels[i], k = q.blocks.findIndex(b => b.id === el.id); return { i, q, k: Math.max(0, k), off: k > 0 ? Math.min(q.over, q.blocks[k].y - H * (isPhone() ? .1 : .15)) : 0 }; };
const goTo = id => {
  const d = find(id); if (!d || jump) return; settle = null;
  if (d.i === here) return scrollTo({ top: d.i ? d.q.y0 + 4 + d.off : 0, behavior: 'smooth' });
  jump = { from: here, to: d.i, off: d.off, k: d.k, y: scrollY, t: performance.now() };
};
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]:not(.skip)'); if (!a || !flying) return; e.preventDefault(); goTo(a.hash.slice(1)); });
/* arriving with a #link, for example from the privacy page */
const arrive = () => { const d = location.hash && flying && find(location.hash.slice(1)); if (d && d.i) { scrollTo({ top: d.q.y0 + 4 + d.off, behavior: 'instant' }); catchUp(); } };
/* keyboard: bring the section of the focused element, and the element itself, into view */
document.addEventListener('focusin', e => {
  if (!flying || jump) return; const i = panels.findIndex(q => q.el.contains(e.target)); if (i < 0) return;
  const p = panels[i], r = e.target.getBoundingClientRect(); if (i === here && r.top > 70 && r.bottom < H - 20) return;
  let y = 0; for (let o = e.target; o && o !== p.in; o = o.offsetParent) y += o.offsetTop;
  settle = null; scrollTo({ top: p.y0 + 4 + clamp(y - H * .4, 0, p.over), behavior: 'instant' });
});
new ResizeObserver(() => measure()).observe($('#tail .in')); panels.slice(0, -1).forEach(p => new ResizeObserver(() => measure()).observe(p.in));

/* A transition never stays half way: when the scrolling stops inside one, it plays on to its end by itself. */
let settle = null, lastRaw = scrollY, lastMove = 0, dir = 1, touching = false;
addEventListener('touchstart', () => { touching = true; settle = null; }, { passive: true });
['touchend', 'touchcancel'].forEach(k => addEventListener(k, e => { if (e.touches.length) return; touching = false; lastMove = performance.now(); }, { passive: true }));
addEventListener('wheel', e => { if (settle && Math.sign(e.deltaY) === -settle.dir) settle = null; if ((jump || settle) && e.cancelable) e.preventDefault(); }, { passive: false });
addEventListener('touchmove', e => { if (jump && e.cancelable) e.preventDefault(); }, { passive: false });
function finish(now) {
  if (jump) { settle = null; lastRaw = scrollY; return; }
  if (settle) { const k = clamp((now - settle.t) / settle.d); scrollTo({ top: lerp(settle.from, settle.to, smooth(k)), behavior: 'instant' }); lastRaw = scrollY; if (k === 1) settle = null; return; }
  const y = scrollY; if (y !== lastRaw) { dir = Math.sign(y - lastRaw); lastRaw = y; lastMove = now; return; }
  if (touching || now - lastMove < 110) return;
  let i = panels.length - 1; while (i > 0 && y < panels[i].y0) i--; const p = panels[i], a = p.y0 + p.rest, b = a + p.fly;
  if (p.fly && y > a + 1 && y < b) { const to = dir > 0 ? b + 4 : a - 2; settle = { from: y, to, dir, t: now, d: 350 + 950 * Math.abs(to - y) / p.fly }; }
}

run(() => scrollY, (y, t, m) => {
  if (dead) { mode(false); film.pause(); return false; }
  if (flying === motion.still || flying === null) { const first = flying === null; mode(!motion.still); if (!flying) film.pause(); else if (first) { arrive(); document.fonts.ready.then(() => { measure(); if (scrollY === lastRaw) arrive(); }); } }
  if (!flying) return;
  finish(performance.now());
  let i = panels.length - 1; while (i > 0 && y < panels[i].y0) i--;
  let u = 0; if (jump) { u = clamp((performance.now() - jump.t) / 1600); if (u === 1) { const q = panels[jump.to]; scrollTo({ top: jump.to ? q.y0 + 4 + jump.off : 0, behavior: 'instant' }); catchUp(); i = jump.to; y = scrollY; jump = null; } else { i = jump.from; y = jump.y; } }
  const ni = jump ? jump.to : i + 1, p = panels[i], n = panels[ni], local = Math.max(0, y - p.y0), read = Math.min(p.over, local), f = jump ? u : p.fly ? clamp((local - p.rest) / p.fly) : 0;
  const rest = (j, q, rd) => ({ x: q.spot.x, y: q.spot.y - (q.moves ? rd : 0) + Math.sin(t * .8) * 4, bob: Math.sin(t * .8) * 4, r: q.spot.r, rx: -.1 + m.y * .12, ry: (j % 2 ? .5 : -.5) + Math.sin(t * .5) * .16 + m.x * .22, rz: 0 });
  [A, B, E, Q, ...drops].forEach(o => { o.visible = false; }); [A, E, B].forEach(o => o.star.position.set(o.home, o.home, 0)); A.star.visible = true; veil.style.visibility = 'hidden';
  p.z.style.transform = ''; p.in.style.transform = `translateY(${-read}px)`; p.in.style.opacity = 1;
  panels.forEach((q, j) => { const on = j === i || j === ni && (f > 0 || ORDER[ni - 1] === 'through'); q.el.style.opacity = on ? 1 : 0; q.el.style.zIndex = j === ni ? 2 : 1; q.el.style.pointerEvents = j === i && f < .2 || j === ni && f > .8 ? 'auto' : 'none'; if (j === i) q.el.style.clipPath = 'none'; });
  const isLong = q => q.blocks.length > 0;
  const la = isLong(p) ? long(p, rest(i, p, read), read) : null, a = !la ? rest(i, p, read) : Array.isArray(la) ? la.reduce((u, w) => Math.abs(w.y - H * .4) < Math.abs(u.y - H * .4) ? w : u) : la;
  if (n) {
    const kind = ORDER[ni - 1] || 'through', nr = jump ? jump.off : 0, b = isLong(n) ? long(n, rest(ni, n, nr), nr, jump ? jump.k : 0) : rest(ni, n, 0);
    n.z.style.transform = ''; n.in.style.transform = nr ? `translateY(${-nr}px)` : ''; n.in.style.opacity = 1;
    n.el.style.opacity = kind !== 'through' ? 1 : jump ? smooth(u * 6) : i ? smooth((local - p.over) / (H * .25)) : 1;
    MOVES[kind]({ f, a, b, p, n, t, m });
  } else (Array.isArray(la) ? la : [la]).forEach((o, j) => { if (o.y + o.r * 2 < 0 || o.y - o.r * 2 > H) return; put(LONG[j], o); if (o.orbit > 0 && o.orbit < 1) orbit(LONG[j], o.orbit); });
  if (isLong(p) || n && isLong(n) && f > .6) fades.forEach(q => { if (q.classList.contains('seen')) return; const z = q.getBoundingClientRect(); if (z.top < H * .92 && z.bottom > 0) q.classList.add('seen'); });
  const now = f > .55 ? ni : i; here = now;
  if (now !== cur) { cur = now; const el = panels[now].el; nav.classList.toggle('dark', /plum|void/.test(el.className)); if (el.id !== 'works') stopClips(); }
  document.body.classList.toggle('at-form', isLong(panels[now]) && form.getBoundingClientRect().top < H * .8);
  const solid = f < .1 && read > 8; nav.style.background = solid ? getComputedStyle(p.el).backgroundColor : '';
  if (i > 1) { if (!film.paused) film.pause(); } else if (film.paused && !filmOff) film.play().catch(() => { filmOff = true; });
  S.renderer.render(scene, camera);
});
