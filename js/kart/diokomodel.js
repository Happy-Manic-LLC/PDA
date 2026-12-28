// Go-kart test: DIOKO-KRUSHER, the rival monster truck, built from simple shapes after ../reference/monster-truck/.
// He stands on the same wheels, axles, springs and tube frame as CAP CRUSHER (chassis in truck.js), in hot pink. On top of
// that: a cracked robot clown's head with the steel showing through, an open cab with nobody in it, and a CRT on a jointed
// arm where a driver would be. Directions as for the other truck: +z forward, +y up, +x HIS LEFT, metres.
import * as THREE from 'three';
import { Parts, place, canvasTex, rng } from './mesh.js';
import { mudcoat } from './mudcoat.js';
import { shine, chassis } from './truck.js';
import { buildScreen } from './diokoscreen.js';

const PINK = '#ee1290', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, gauss = (x, w) => Math.exp(-x * x / (w * w));

// ---------------------------------------------------------------- the head: a boxy ball, pushed about. a = round from the nose, b = up from the middle
const CY = 2.2, CZ = 1.74, RX = 1.17, RY = 0.86, RZ = 1.26, AMAX = 2.15, sp = (v, e) => Math.sign(v) * Math.abs(v) ** e;
const lipMid = (a) => -0.42 + 0.36 * Math.min(1.3, Math.abs(a) / 1.02) ** 2.2, lipHalf = (a) => 0.205 * Math.sqrt(Math.max(0, 1 - (a / 1.04) ** 2)) ** 0.7;      // the grin: its middle line, and half how far it is open
function head(a, b, k = 1, out = 0) {
  const q = Math.abs(a), cb = Math.cos(b) ** 0.6, x = RX * cb * sp(Math.sin(a), 0.84), y = RY * sp(Math.sin(b), 0.9), z = RZ * cb * sp(Math.cos(a), 0.86);
  let o = out; const brow = b - (0.4 + 0.3 * (q - 0.15));
  o += 0.13 * gauss(brow, 0.13) * gauss(q - 0.46, 0.36) - 0.13 * gauss(q - 0.43, 0.2) * gauss(b - 0.2, 0.13);      // angry brows, and the sockets under them
  o += 0.11 * gauss(q - 0.62, 0.3) * gauss(b + 0.02, 0.16) + 0.1 * gauss(q, 0.5) * gauss(b + 0.86, 0.22) - 0.05 * gauss(q, 0.1) * gauss(b - 0.55, 0.3) + 0.05 * gauss(q, 0.16) * gauss(b - 0.2, 0.3);      // cheeks, chin, the crease between the brows, the bridge of the nose
  o += 0.06 * gauss(b - lipMid(a) - lipHalf(a) - 0.05, 0.05) * (q < 1.15 ? 1 : 0) + 0.07 * gauss(b - lipMid(a) + lipHalf(a) + 0.06, 0.06) * (q < 1.15 ? 1 : 0);
  const n = Math.hypot(x / RX / RX, y / RY / RY, z / RZ / RZ) || 1; return [x * k + x / RX / RX / n * o, CY + y * k + y / RY / RY / n * o, CZ + z * k + z / RZ / RZ / n * o];
}
const EYE = [[0.17, 0.12], [0.24, 0.23], [0.42, 0.33], [0.68, 0.4], [0.66, 0.27], [0.54, 0.13], [0.36, 0.08]];
const CHEEK = { a: 1.36, b: -0.06, ra: 0.36, rb: 0.44 };
function headSkin(small) {
  const w = 2048, h = 1024, k = small ? 0.5 : 1;
  return canvasTex(w * k, h * k, (g) => {
    g.scale(k, k); const Q = rng(77), X = (a) => (a + AMAX) / (2 * AMAX) * w, Y = (b) => (0.5 - b / Math.PI) * h, path = (l, close = true) => { g.beginPath(); l.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); if (close) g.closePath(); };
    const curve = (l) => { const c = new THREE.CatmullRomCurve3(l.map(([a, b]) => new THREE.Vector3(a, b, 0)), true).getPoints(60); return c.map((p) => [p.x, p.y]); };
    g.fillStyle = '#dccdae'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const r = 6 + Q() ** 3 * 70; g.fillStyle = Q() < 0.5 ? `rgba(244,234,208,${0.05 + Q() * 0.14})` : `rgba(140,108,72,${0.03 + Q() * 0.1})`; g.beginPath(); g.ellipse(Q() * w, Q() * h, r * 1.3, r, Q() * 3, 0, 7); g.fill(); }
    // the paint: blue diamonds over and under each eye
    for (const s of [1, -1]) {
      const D = [[0.07, 0.17], [0.2, 0.4], [0.5, 0.92], [0.64, 0.6], [0.96, 0.5], [0.8, 0.22], [0.66, 0.1], [0.5, -0.24], [0.4, 0.02]].map(([a, b]) => [a * s, b]); g.lineJoin = 'round';
      path(D); g.fillStyle = '#214b94'; g.fill(); g.strokeStyle = '#17233c'; g.lineWidth = 12; g.stroke(); g.save(); path(D); g.clip(); for (let i = 0; i < 130; i++) { g.fillStyle = Q() < 0.6 ? 'rgba(12,28,64,.28)' : 'rgba(96,140,205,.32)'; const a = Q() * s, b = -0.3 + Q() * 1.3; g.beginPath(); g.ellipse(X(a), Y(b), 5 + Q() * 28, 3 + Q() * 9, Q() * 3, 0, 7); g.fill(); } g.restore();
      const E = curve(EYE.map(([a, b]) => [a * s, b])); path(E); g.strokeStyle = '#120c0a'; g.lineWidth = 34; g.stroke(); }
    // the lips
    const lip = (n0) => { const up = [], dn = []; for (let i = 0; i <= 60; i++) { const a = (i / 60 * 2 - 1) * 1.04; up.push([a, lipMid(a) + lipHalf(a) + n0]); dn.unshift([a, lipMid(a) - lipHalf(a) - n0]); } return [...up, ...dn]; };
    path(lip(0.02)); g.strokeStyle = '#3a0c0b'; g.lineWidth = 66; g.lineJoin = 'round'; g.stroke(); g.strokeStyle = '#b01e1c'; g.lineWidth = 52; g.stroke(); g.strokeStyle = 'rgba(236,84,66,.6)'; g.lineWidth = 9; path(lip(0.055)); g.stroke();
    // the cracks, dark, with a chipped pale edge
    const crack = (x, y, a, l, wd) => { let n = Math.round(l / 16); const pts = [[x, y]]; while (n-- > 0) { a += (Q() - 0.5) * 1.15; x += Math.cos(a) * 17; y += Math.sin(a) * 15; pts.push([x, y]); if (Q() < 0.17 && wd > 1.5) crack(x, y, a + (Q() < 0.5 ? 1 : -1) * (0.7 + Q() * 0.6), l * 0.45, wd * 0.62); } g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.lineCap = g.lineJoin = 'round'; g.save(); g.translate(1.5, 2); g.strokeStyle = 'rgba(255,248,226,.45)'; g.lineWidth = wd * 1.5; g.stroke(); g.restore(); g.strokeStyle = '#231710'; g.lineWidth = wd; g.stroke(); };
    for (let i = 0; i < 62; i++) crack(Q() * w, h * (0.08 + Q() * 0.84), Q() * 6.28, 130 + Q() * 260, 2.2 + Q() * 3);
    for (const s of [1, -1]) for (let i = 0; i < 13; i++) { const t = i / 13 * 6.283; crack(X(s * (CHEEK.a + Math.cos(t) * CHEEK.ra)), Y(CHEEK.b + Math.sin(t) * CHEEK.rb), -t * s + (s < 0 ? Math.PI : 0), 120 + Q() * 160, 4.2); }
    // dirt, rust, oil
    for (let i = 0; i < 2600; i++) { const r = 0.7 + Q() ** 4 * 6; g.fillStyle = Q() < 0.6 ? `rgba(92,58,34,${0.3 + Q() * 0.5})` : 'rgba(30,22,18,.55)'; g.beginPath(); g.ellipse(Q() * w, h * Q() ** 0.7, r, r * (1 + Q() * 1.5), 0, 0, 7); g.fill(); }
    { const gr = g.createLinearGradient(0, Y(-0.7), 0, Y(-1.5)); gr.addColorStop(0, 'rgba(96,64,38,0)'); gr.addColorStop(1, 'rgba(84,56,34,.75)'); g.fillStyle = gr; g.fillRect(0, Y(-0.7), w, h); }
    // what is broken away: the cheeks (jagged), the mouth, the eyes, and the back where the body begins
    for (const s of [1, -1]) { const l = []; for (let i = 0; i < 34; i++) { const t = i / 34 * 6.283, r = 0.86 + (i % 2 ? 0.17 : 0) + Q() * 0.12; l.push([s * (CHEEK.a + Math.cos(t) * CHEEK.ra * r), CHEEK.b + Math.sin(t) * CHEEK.rb * r]); } path(l); g.strokeStyle = '#6e4a2c'; g.lineWidth = 22; g.stroke(); g.strokeStyle = '#f1e6cb'; g.lineWidth = 7; g.stroke(); g.fillStyle = '#000'; g.globalCompositeOperation = 'destination-out'; g.fill(); g.globalCompositeOperation = 'source-over'; }
    g.globalCompositeOperation = 'destination-out'; path(lip(-0.005)); g.fill(); for (const s of [1, -1]) { path(curve(EYE.map(([a, b]) => [a * s, b]))); g.fill(); }
  });
}
function headGeo(k, nu, nv) {
  const pos = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = (i / nu * 2 - 1) * AMAX, b = (j / nv - 0.5) * Math.PI * 0.998; pos.push(...head(a, b, k, k < 1 ? -0.05 : 0)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- the painted sides, nose to tail
const ZF = 1.52, ZB = -2.66, YT = 2.84, PZ = 489, HALF = 610, TW = 2048, ARCH = { z: -1.83, r: 0.74, h: 0.66 };
const SIDE = [[1.5, 0.93, 2.3, 2.72], [1.36, 1.02, 2.04, 2.77], [1.16, 1.07, 1.8, 2.79], [0.96, 1.09, 1.7, 2.8], [0.5, 1.1, 1.69, 2.8], [0, 1.1, 1.69, 2.79], [-0.6, 1.1, 1.69, 2.78], [-1.2, 1.11, 1.69, 2.75], [-1.8, 1.11, 1.72, 2.72], [-2.3, 1.1, 1.72, 2.69], [-2.55, 1.07, 1.75, 2.66], [-2.64, 1.02, 1.8, 2.62]];
function side(z) { let i = 0; while (i < SIDE.length - 2 && z < SIDE[i + 1][0]) i++; const a = SIDE[i], b = SIDE[i + 1], t = clamp((a[0] - z) / (a[0] - b[0])), w = lerp(a[1], b[1], t), y1 = lerp(a[3], b[3], t); let y0 = lerp(a[2], b[2], t); const q = (z - ARCH.z) / ARCH.r; if (Math.abs(q) < 1) y0 = Math.max(y0, 1.69 + ARCH.h * Math.sqrt(1 - q * q)); return [w, y0, y1]; }
const profile = (z) => { const [w, y0, y1] = side(z), h = y1 - y0; return [[w * 0.95, y0 - 0.005], [w * 0.985, y0 + 0.02], [w, y0 + h * 0.35], [w * 0.99, y0 + h * 0.7], [w * 0.97, y1 - 0.06], [w * 0.945, y1 - 0.015], [w * 0.91, y1], [w * 0.86, y1 - 0.01], [w * 0.85, y1 - 0.12]]; };
function lettering(g, t, x, y, size, tilt, width) {
  g.save(); g.translate(x, y); g.rotate(tilt); g.transform(1, 0, -0.24, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `italic 900 ${size}px Impact, "Arial Black", sans-serif`; const k = Math.min(1.3, width / g.measureText(t).width); g.scale(k, 1);
  g.strokeStyle = '#0c070c'; g.lineWidth = size * 0.3; g.strokeText(t, size * 0.03, size * 0.05); g.strokeStyle = '#ff2fa6'; g.lineWidth = size * 0.19; g.strokeText(t, 0, 0); g.strokeStyle = '#1a0f18'; g.lineWidth = size * 0.1; g.strokeText(t, 0, 0);
  const gr = g.createLinearGradient(0, -size * 0.5, 0, size * 0.5); for (const [a, c] of [[0, '#ffffff'], [0.42, '#cfd3d7'], [0.52, '#7f868e'], [0.6, '#d9dcdf'], [1, '#f6f4f2']]) gr.addColorStop(a, c); g.fillStyle = gr; g.fillText(t, 0, 0); g.restore();
}
function teeth(g, x, y, w, n) { const k = w / n; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { g.fillStyle = '#efe2c4'; g.beginPath(); g.roundRect(x + i * k + 1.5, y + (s < 0 ? -k * 1.25 : 2), k - 3, k * 1.2, k * 0.35); g.fill(); g.strokeStyle = '#2a1a22'; g.lineWidth = 2.4; g.stroke(); } }
function sideSkin(small) {
  const kk = small ? 0.5 : 1;
  return canvasTex(TW * kk, HALF * 2 * kk, (g) => { g.scale(kk, kk);
    for (const right of [false, true]) {
      const Q = rng(19), X = (z) => (right ? z - ZB : ZF - z) * PZ, Y = (y) => (YT - y) * PZ, S = right ? 1 : 1;
      g.save(); g.translate(0, right ? HALF : 0); g.beginPath(); g.rect(0, 0, TW, HALF); g.clip(); g.fillStyle = PINK; g.fillRect(0, 0, TW, HALF);
      // black, breaking up into pixels towards the tail; pink splinters and circuit tracks through it
      { const l = [[1.05, 2.72], [0.74, 2.3], [0.92, 2.2], [0.62, 1.66], [-2.7, 1.66], [-2.7, 2.72]]; g.fillStyle = '#17101a'; g.beginPath(); l.forEach(([z, y], i) => g[i ? 'lineTo' : 'moveTo'](X(z), Y(y))); g.fill(); }
      for (let i = 0; i < 46; i++) { const z = 1.0 - Q() * 1.5, y = 1.7 + Q() * 1.0, l = 0.15 + Q() * 0.5, d = (Q() - 0.35) * 0.3; g.fillStyle = Q() < 0.75 ? PINK : '#ff63bd'; g.beginPath(); g.moveTo(X(z), Y(y)); g.lineTo(X(z - l), Y(y + d)); g.lineTo(X(z - 0.02), Y(y + 0.03 + Q() * 0.04)); g.fill(); }
      g.lineCap = 'round'; for (let i = 0; i < 34; i++) { let z = 0.9 - Q() * 3.2, y = 1.72 + Q() * 1.02; g.strokeStyle = Q() < 0.8 ? '#f0269c' : '#ff8fd0'; g.lineWidth = 3 + Q() * 3; g.beginPath(); g.moveTo(X(z), Y(y)); for (let k = 0; k < 3; k++) { z -= 0.06 + Q() * 0.16; g.lineTo(X(z), Y(y)); y += (Q() < 0.5 ? 1 : -1) * 0.05; z -= 0.04; g.lineTo(X(z), Y(y)); } g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(X(z), Y(y), 6, 0, 7); g.fill(); }
      for (let i = 0; i < 150; i++) { const t = Q(), z = -1.5 - t * 1.15, y = 1.72 + Q() * 1.0; g.fillStyle = ['#ff2fa6', '#ff2fa6', '#c50f78', '#3fd3e6', '#0d0910', '#7a1c5c'][Q() * 6 | 0]; g.fillRect(X(z) - (right ? 0 : 0), Y(y), (0.05 + Q() * 0.3) * PZ * (0.5 + t), 5 + Q() * 13); }
      teeth(g, X(right ? -2.42 : -2.06), Y(2.6), 120, 5); teeth(g, X(right ? -2.6 : -2.2), Y(2.4), 150, 6); teeth(g, X(right ? -2.62 : -2.46), Y(2.12), 80, 4);
      for (const [z, y, r, c] of [[-1.3, 2.47, 27, '#e23bc9'], [-1.13, 2.36, 25, '#f5b21d'], [-1.5, 2.55, 20, '#e8505a'], [-1.26, 2.28, 24, '#49b94e'], [-1.44, 2.32, 20, '#3f86e0'], [-1.06, 2.2, 19, '#3f86e0'], [-1.38, 2.18, 21, '#ef4d74'], [-1.2, 2.13, 17, '#f58a1f']]) { const x = X(z), v = Y(y), gr = g.createRadialGradient(x - r * 0.35, v - r * 0.4, 1, x, v, r); gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, c); gr.addColorStop(1, c); g.fillStyle = gr; g.strokeStyle = '#140b12'; g.lineWidth = 5; g.beginPath(); g.arc(x, v, r, 0, 7); g.stroke(); g.fill(); }
      const t = -0.07; lettering(g, 'DIOKO-', X(0.22), Y(2.6), 168, t, 560); lettering(g, 'KRUSHER', X(-0.28), Y(2.27), 190, t, 800);
      g.save(); g.translate(X(-0.3), Y(1.9)); g.rotate(t * 0.8); g.transform(1, 0, -0.24, 1, 0, 0); g.fillStyle = '#f21a98'; g.strokeStyle = '#12090f'; g.lineWidth = 9; g.beginPath(); g.rect(-255, -46, 510, 92); g.stroke(); g.fill(); g.fillStyle = '#fff'; g.font = '400 78px Impact, "Arial Black", sans-serif'; g.letterSpacing = '5px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DIOKO-KOLA', 0, 5, 460); g.restore();
      for (let i = 0; i < 2200; i++) { const z = ZB + Q() * (ZF - ZB), y0 = side(clamp(z, -2.62, 1.48))[1], up = Q() ** 2.4 * 0.28, r = 1 + Q() * 5 * (1 - up * 2.6); g.fillStyle = Q() < 0.7 ? `rgba(118,82,52,${0.45 + Q() * 0.45})` : 'rgba(186,170,150,.7)'; g.beginPath(); g.ellipse(X(z), Y(y0 + up), r * 1.3, r, Q() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < 1100; i++) { g.fillStyle = Q() < 0.5 ? 'rgba(214,190,170,.45)' : 'rgba(20,8,14,.55)'; const r = 0.8 + Q() * 2.4; g.fillRect(Q() * TW, Q() * HALF, r, r); } g.restore();
    } });
}
function sides() {
  const zs = new Set(SIDE.map((s) => s[0])); for (let z = 1.5; z > -2.64; z -= 0.2) zs.add(+z.toFixed(2)); for (let k = 0; k <= 14; k++) zs.add(+(ARCH.z + ARCH.r * Math.cos(k / 14 * Math.PI)).toFixed(3)); const Z = [...zs].filter((z) => z >= -2.64).sort((a, b) => b - a), n = 9, pos = [], uv = [], ix = [];
  for (const s of [1, -1]) { const b0 = pos.length / 3; for (const z of Z) for (const [x, y] of profile(z)) { pos.push(x * s, y, z); uv.push((s > 0 ? ZF - z : z - ZB) * PZ / TW, 1 - ((YT - y) * PZ + (s > 0 ? 0 : HALF)) / (HALF * 2)); } for (let i = 0; i < Z.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = b0 + i * n + j, b = a + 1, c = a + n, d = c + 1; if (s > 0) ix.push(a, c, b, b, c, d); else ix.push(a, b, c, b, d, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

export function buildDioko(renderer, cfg, { phone = false } = {}) {
  const env = shine(renderer), std = (o) => new THREE.MeshStandardMaterial({ envMap: env, ...o }), group = new THREE.Group(), add = (P, m, o) => { const q = P.mesh(m, o); group.add(q); return q; };
  const pink = std({ vertexColors: true, metalness: 0.4, roughness: 0.32, envMapIntensity: 1.1, side: THREE.DoubleSide }), paint = std({ map: sideSkin(phone), metalness: 0.45, roughness: 0.3, envMapIntensity: 1.1 }), chrome = std({ vertexColors: true, metalness: 1, roughness: 0.17, envMapIntensity: 1.35 }), hard = std({ vertexColors: true, metalness: 0.3, roughness: 0.5, envMapIntensity: 0.7 }), rubber = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), skin = std({ map: headSkin(phone), metalness: 0.05, roughness: 0.5, envMapIntensity: 0.55, alphaTest: 0.5 }), gloss = std({ vertexColors: true, metalness: 0.1, roughness: 0.22, envMapIntensity: 1.2 });
  const steel = std({ vertexColors: true, metalness: 0.88, roughness: 0.3, envMapIntensity: 1.5 }), mats = [pink, paint, chrome, hard, rubber, skin, gloss, steel], under = chassis({ group, add, hard, chrome, rubber }, PINK), dark = new THREE.MeshBasicMaterial({ color: '#0b0809', side: THREE.DoubleSide });

  // ---- the head
  { const m = new THREE.Mesh(headGeo(1, 72, 52), skin); m.castShadow = m.receiveShadow = true; group.add(m); group.add(new THREE.Mesh(headGeo(0.86, 26, 18), dark)); }
  { const P = new Parts(), G = new Parts(), H = new Parts(), S = new Parts(), n0 = head(0, 0.06);
    G.add(new THREE.SphereGeometry(0.275, 24, 16), '#c81a1c', place(0, n0[1], n0[2] + 0.13)); for (let i = 0; i < 26; i++) { const Q = rng(400 + i), a = Q() * 6.28, r = Math.sqrt(Q()) * 0.9; G.add(new THREE.SphereGeometry(0.012 + Q() * 0.014, 5, 4), '#4a1210', place(Math.cos(a) * r * 0.272, n0[1] + Math.sin(a) * r * 0.272, n0[2] + 0.13 + Math.sqrt(1 - r * r) * 0.27)); }
    // lips, a steel tooth for every gap, and gums behind them
    const lip = (s, a0 = -1.04) => Array.from({ length: 25 }, (_, i) => { const a = a0 + i / 24 * -2 * a0; return head(a, lipMid(a) + s * (lipHalf(a) + 0.045), 1, 0.035); });
    G.tube(lip(1), 0.05, '#c2211f', false, 60, 7); G.tube(lip(-1), 0.058, '#c2211f', false, 60, 7);
    for (const [s, n, w] of [[1, 11, 0.95], [-1, 11, 0.9]]) for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) / ((n - 1) / 2) * w * 0.94, h = lipHalf(a), b = lipMid(a) + s * h * 0.5, c = head(a, b, 0.955), th = 0.07 + h * 0.42, r = 0.104 * (1 - 0.24 * Math.abs(a)); const m = place(c[0], c[1], c[2], 0, a, 0); S.add(new THREE.CylinderGeometry(r, r * 0.94, th * 1.6, 12), '#a9a7a3', m); S.add(new THREE.SphereGeometry(r, 12, 6).scale(1, 0.55, 1), '#c2c0bb', m.clone().multiply(place(0, -s * th * 0.8, 0))); S.add(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.02, 12), '#6f665c', m.clone().multiply(place(0, s * th * 0.5, 0))); }
    // what shows through the cheeks: the jaw's joint, its rams, a gear, and the wiring running back into the body
    for (const s of [1, -1]) {
      const at = (a, b, k) => head(s * a, b, k), J = at(1.38, 0.14, 0.93), L = at(1.12, -0.42, 0.93); P.cyl(0.17, 0.17, 0.12, '#8d9298', [J[0], J[1], J[2], 0, 0, Math.PI / 2], 18); P.cyl(0.1, 0.1, 0.17, '#d5d8db', [J[0], J[1], J[2], 0, 0, Math.PI / 2], 14); for (let i = 0; i < 8; i++) { const t = i / 8 * 6.283; P.cyl(0.018, 0.018, 0.15, '#4a4d52', [J[0], J[1] + Math.cos(t) * 0.135, J[2] + Math.sin(t) * 0.135, 0, 0, Math.PI / 2], 5); }
      for (const o of [0, 0.13]) { const a = [J[0] - s * 0.01, J[1] - 0.05 - o * 0.4, J[2] + 0.03 - o], b = [L[0] + s * 0.02, L[1] + o * 0.1, L[2] - o], mid = a.map((v, i) => lerp(v, b[i], 0.55)); P.tube([a, mid], 0.052, '#dfe2e5', false, 2, 10); P.tube([mid, b], 0.028, '#aeb3b8', false, 2, 8); } P.cyl(0.075, 0.075, 0.1, '#767b81', [L[0], L[1], L[2], 0, 0, Math.PI / 2], 12);
      { const c = at(1.62, -0.2, 0.9); for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283; H.box(0.07, 0.05, 0.045, '#5a5047', [c[0], c[1] + Math.cos(t) * 0.14, c[2] + Math.sin(t) * 0.14, t, 0, 0]); } H.cyl(0.13, 0.13, 0.06, '#4a4038', [c[0], c[1], c[2], 0, 0, Math.PI / 2], 14); }
      const col = ['#e0b21c', '#2f64b8', '#b8241f', '#2b8f4a', '#1a1a1c', '#e0b21c']; col.forEach((c, i) => { const y = 2.42 - i * 0.12, a = at(1.5 + (i % 3) * 0.08, 0.2 - i * 0.13, 0.92); H.tube([a, [s * (1.02 + 0.05 * (i % 2)), y - 0.09, 1.5 - i * 0.03], [s * 1.07, y - 0.13, 1.28], [s * 0.95, y - 0.02, 0.98]], 0.022, c, false, 14, 5); });
      for (let i = 0; i < 9; i++) { const t = i / 9 * 6.283, c = at(CHEEK.a + Math.cos(t) * CHEEK.ra * 1.32, CHEEK.b + Math.sin(t) * CHEEK.rb * 1.28, 1.0); P.add(new THREE.SphereGeometry(0.02, 6, 4), '#8b8378', place(...c)); } }
    // the blower on top of his skull, all three pipes of it, and the engine it sits on
    const hy = 2.93, C = '#e6e9ec', D = '#8f9499', bz = 1.36; H.box(0.95, 0.16, 1.1, '#26282b', [0, hy - 0.02, bz]); for (const x of [-0.42, 0.42]) for (let i = 0; i < 5; i++) H.cyl(0.05, 0.06, 0.16, '#3a3d42', [x, hy + 0.08, bz - 0.4 + i * 0.2], 7);
    P.box(0.62, 0.1, 0.98, D, [0, hy + 0.09, bz]); for (const s of [1, -1]) P.cyl(0.13, 0.13, 0.9, C, [s * 0.17, hy + 0.22, bz, Math.PI / 2, 0, 0], 12); P.box(0.6, 0.24, 0.03, '#5b5f65', [0, hy + 0.21, bz + 0.455]); for (const x of [-0.17, 0.17]) P.cyl(0.07, 0.07, 0.03, C, [x, hy + 0.22, bz + 0.475, Math.PI / 2, 0, 0], 12); for (let i = 0; i < 8; i++) P.box(0.6, 0.15, 0.035, '#b9bec3', [0, hy + 0.2, bz - 0.36 + i * 0.1]); for (const x of [-0.24, 0, 0.24]) for (const z of [-0.18, 0.18]) P.cyl(0.05, 0.06, 0.16, C, [x, hy + 0.38, bz + z], 8);
    for (const x of [-0.325, 0, 0.325]) { P.cyl(0.165, 0.165, 0.84, C, [x, hy + 0.56, bz - 0.04, Math.PI / 2, 0, 0], 18); P.add(new THREE.TorusGeometry(0.15, 0.03, 7, 18), '#f4f6f8', place(x, hy + 0.56, bz + 0.39)); P.add(new THREE.SphereGeometry(0.163, 14, 7), C, place(x, hy + 0.56, bz - 0.46)); H.cyl(0.135, 0.135, 0.02, '#0b0b0c', [x, hy + 0.56, bz + 0.375, Math.PI / 2, 0, 0], 16); }
    // the stacks, across the bed, leaning back; the headers under the floor
    for (const [x, l] of [[-0.54, 1.1], [-0.18, 1.24], [0.18, 1.28], [0.54, 1.14]]) { const m = place(x, 2.66, -1.72, -0.16, 0, 0), put = (g, c, y) => P.add(g, c, m.clone().multiply(place(0, y, 0))); put(new THREE.CylinderGeometry(0.13, 0.14, 0.1, 12), D, 0.05); put(new THREE.CylinderGeometry(0.098, 0.098, l, 14, 1, true), C, 0.1 + l / 2); put(new THREE.TorusGeometry(0.094, 0.013, 5, 14).rotateX(Math.PI / 2), '#f4f6f8', 0.1 + l); H.add(new THREE.CylinderGeometry(0.086, 0.086, 0.02, 10), '#070605', m.clone().multiply(place(0, 0.05 + l, 0))); }
    for (const s of [1, -1]) { P.box(0.16, 0.12, 0.8, C, [s * 0.4, 1.53, 0.28, 0, 0, s * 0.5]); for (let i = 0; i < 4; i++) { const z = 0.45 - i * 0.17; P.tube([[s * 0.42, 1.46, z], [s * 0.7, 1.42, z - 0.05], [s * 0.76, 1.22, z - 0.18], [s * 0.74, 1.06, z - 0.32], [s * 0.72, 1.12, z - 0.48], [s * 0.7, 1.4, z - 0.6]], 0.045, C, false, 18, 8); } }
    H.box(1.8, 0.04, 2.1, '#0d0c0c', [0, 1.71, -0.1]); H.box(1.82, 0.05, 1.98, '#141113', [0, 2.6, -1.62]); for (let i = 0; i < 9; i++) H.box(0.03, 0.03, 1.9, '#242023', [-0.8 + i * 0.2, 2.63, -1.62]); H.box(1.7, 0.05, 1.7, '#0f0c0e', [0, 2.5, 0.3]);
    add(P, chrome); add(G, gloss); add(H, hard); add(S, steel); }
  // the eyes: they glow, and there is a bulb's worth of light round them
  const mud = mudcoat(mats, { tyres: [rubber] });
  const eyes = new THREE.MeshBasicMaterial({ map: canvasTex(128, 64, (g) => { const gr = g.createRadialGradient(64, 30, 4, 64, 32, 62); gr.addColorStop(0, '#fffbd0'); gr.addColorStop(0.35, '#ffd92e'); gr.addColorStop(0.75, '#f2a00c'); gr.addColorStop(1, '#8a4a05'); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); g.strokeStyle = 'rgba(120,60,0,.35)'; g.lineWidth = 2; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(64, 32); g.lineTo(64 + Math.cos(i * 0.39) * 70, 32 + Math.sin(i * 0.39) * 40); g.stroke(); } }), toneMapped: false });
  for (const s of [1, -1]) { const nu = 8, nv = 5, pos = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...head(s * lerp(0.08, 0.78, i / nu), lerp(0.02, 0.46, j / nv), 0.965, 0)); uv.push(i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; if (s > 0) ix.push(a, a + 1, b, a + 1, b + 1, b); else ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); group.add(new THREE.Mesh(g, eyes)); }

  // ---- the body: painted sides, a tailgate, the cowl, and the open pink cab
  { const m = new THREE.Mesh(sides(), paint); m.castShadow = m.receiveShadow = true; group.add(m); const P = new Parts(), t = 0.058, tube = (pts, r = t) => P.tube(pts, r, PINK, false, Math.max(3, pts.length * 5), 8);
    for (const s of [1, -1]) {
      P.box(0.05, 0.5, 0.05, PINK, [s * 0.93, 2.5, 1.4]); tube([[s * 0.93, 2.78, 0.95], [s * 0.8, 3.12, 0.5], [s * 0.69, 3.36, 0.2]], 0.066); tube([[s * 0.93, 2.77, -0.62], [s * 0.72, 3.36, -0.62]], 0.066); tube([[s * 0.95, 2.78, 1.2], [s * 0.96, 2.8, 0.3], [s * 0.96, 2.78, -1.6]], 0.05); tube([[s * 0.7, 3.36, 0.2], [s * 0.72, 3.38, -0.66]], 0.06); tube([[s * 0.72, 3.36, -0.66], [s * 0.86, 3.04, -1.12], [s * 0.94, 2.77, -1.56]], 0.06); tube([[s * 0.62, 2.76, 0.86], [s * 0.6, 3.3, 0.16]], 0.036);
      // the panel behind the window, with its green louvres
      { const g = new THREE.BufferGeometry(), v = [[0.935, 2.77, -0.64], [0.72, 3.36, -0.64], [0.94, 2.77, -1.54]].map(([x, y, z]) => [x * s, y, z]); g.setAttribute('position', new THREE.Float32BufferAttribute(s > 0 ? [...v[0], ...v[2], ...v[1]] : [...v[0], ...v[1], ...v[2]], 3)); g.computeVertexNormals(); P.add(g, PINK); }
      for (let i = 0; i < 5; i++) { const y = 2.86 + i * 0.075, x = lerp(0.935, 0.72, (y - 2.77) / 0.59) + 0.022, l = 0.52 - i * 0.1; P.box(0.02, 0.045, l, i % 2 ? '#5d7f2c' : '#86ad3e', [s * x, y, -0.75 - l / 2 + 0.02, 0, 0, s * 0.35]); } }
    { const r = new THREE.Shape(), a = 0.66, b0 = -0.66, b1 = 0.24, q = 0.16; r.moveTo(-a + q, b0); r.lineTo(a - q, b0); r.quadraticCurveTo(a, b0, a, b0 + q); r.lineTo(a - 0.03, b1 - q); r.quadraticCurveTo(a - 0.04, b1, a - q - 0.04, b1); r.lineTo(-a + q + 0.04, b1); r.quadraticCurveTo(-a + 0.04, b1, -a + 0.03, b1 - q); r.lineTo(-a, b0 + q); r.quadraticCurveTo(-a, b0, -a + q, b0); const g = new THREE.ExtrudeGeometry(r, { depth: 0.03, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.045, bevelSegments: 3 }); g.deleteAttribute('uv'); g.rotateX(-Math.PI / 2).scale(1, 1, -1); { const ix = g.attributes.position; for (let i = 0; i < ix.count; i += 3) { const p = [0, 1, 2].map((k) => [ix.getX(i + k), ix.getY(i + k), ix.getZ(i + k)]); ix.setXYZ(i + 1, ...p[2]); ix.setXYZ(i + 2, ...p[1]); } g.computeVertexNormals(); } P.add(g, PINK, place(0, 3.37, 0)); }
    tube([[-0.7, 3.36, 0.2], [0.7, 3.36, 0.2]]); tube([[-0.72, 3.36, -0.66], [0.72, 3.36, -0.66]]); tube([[-0.9, 2.8, -0.7], [0.68, 3.32, -0.7]], 0.032); tube([[0.9, 2.8, -0.7], [-0.68, 3.32, -0.7]], 0.032); tube([[-0.84, 2.72, -2.4], [0.84, 2.72, -1.0]], 0.032); tube([[0.84, 2.72, -2.4], [-0.84, 2.72, -1.0]], 0.032);
    P.box(1.86, 0.06, 0.34, PINK, [0, 2.77, 0.9, 0.05, 0, 0]); P.box(2.0, 0.09, 0.09, PINK, [0, 2.62, -2.6]); P.box(1.9, 0.08, 0.08, PINK, [0, 1.78, -2.6]); add(P, pink); }
  const tail = new THREE.MeshBasicMaterial({ color: '#ff2a1c', toneMapped: false });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 0.86), std({ metalness: 0.4, roughness: 0.32, map: canvasTex(1024, 432, (g, w, h) => { const Q = rng(5); g.fillStyle = '#17101a'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; for (let i = 0; i < 34; i++) { let x = Q() * w, y = Q() * h; g.strokeStyle = Q() < 0.8 ? '#ee1f97' : '#ff8fd0'; g.lineWidth = 3 + Q() * 3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += 20 + Q() * 60; g.lineTo(x, y); y += Q() < 0.5 ? 18 : -18; x += 18; g.lineTo(x, y); } g.stroke(); } lettering(g, 'DIOKO-KRUSHER', w / 2, h * 0.5, 118, -0.03, 610); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(120,84,54,${0.4 + Q() * 0.4})`; g.beginPath(); g.arc(Q() * w, h - Q() ** 2.2 * 170, 1 + Q() * 4, 0, 7); g.fill(); } }) })); mats.push(m.material); m.position.set(0, 2.2, -2.645); m.rotation.y = Math.PI; m.castShadow = true; group.add(m);
    const L = new Parts(), ring = new Parts(); for (const s of [1, -1]) { L.add(new THREE.SphereGeometry(0.135, 14, 7, 0, 7, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, 0.5), '#ffffff', place(s * 0.82, 2.3, -2.65)); ring.add(new THREE.TorusGeometry(0.145, 0.022, 6, 18), '#c9ccd0', place(s * 0.82, 2.3, -2.655)); } group.add(L.mesh(tail, { cast: false, receive: false })); add(ring, chrome, { cast: false }); }

  // ---- the light on the roof, and the glows
  const beacon = new THREE.MeshBasicMaterial({ color: '#7a0d08', toneMapped: false, transparent: true, opacity: 0.92 }), glows = [];
  { const P = new Parts(); P.cyl(0.13, 0.15, 0.07, '#c9ccd0', [0, 3.47, -0.2], 16); P.cyl(0.1, 0.12, 0.05, '#8f9499', [0, 3.52, -0.2], 16); add(P, chrome); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.17, 16), beacon); m.position.set(0, 3.62, -0.2); group.add(m); const c = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 6, 0, 7, 0, Math.PI / 2), beacon); c.position.set(0, 3.705, -0.2); group.add(c); }
  const gt = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(0.3, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const glow = (x, y, z, c, r, on = group) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); q.scale.set(r, r * 0.8, 1); q.position.set(x, y, z); q.userData.r = r; on.add(q); return q; };
  for (const s of [1, -1]) { const e = head(s * 0.44, 0.22, 1, 0.12); glows.push(glow(e[0], e[1], e[2], '#ffb52a', 0.7), glow(s * 0.82, 2.3, -2.76, '#ff2a14', 0.5)); } const flash = glow(0, 3.66, -0.2, '#ff2010', 2.6); flash.visible = false;

  // ---- the driver: a CRT on an arm. B = where the arm is bolted down; the head goes where it is told and the elbow follows
  const screen = buildScreen(cfg), B = new THREE.Vector3(0, 2.5, -0.42), L1 = 0.7, L2 = 0.86, crt = new THREE.Group(), limb = [0, 1].map((k) => { const P = new Parts(), l = k ? L2 : L1; for (const s of [1, -1]) P.box(0.035, l, 0.05, k ? '#b9bec3' : '#8d9298', [s * 0.045, l / 2, 0]); P.cyl(0.022, 0.022, l * 0.72, '#e6e9ec', [0, l * 0.45, 0.05], 8); P.cyl(0.055, 0.055, 0.14, '#5a5e63', [0, 0, 0, 0, 0, Math.PI / 2], 12); if (k) P.cyl(0.05, 0.05, 0.13, '#5a5e63', [0, l, 0, 0, 0, Math.PI / 2], 12); const m = P.mesh(hard); group.add(m); return m; });
  { const P = new Parts(), G = '#4a4640', K = '#2b2826'; P.box(0.5, 0.43, 0.2, G, [0, 0, -0.02]); P.box(0.4, 0.34, 0.2, K, [0, 0, -0.2]); P.box(0.54, 0.05, 0.1, G, [0, 0.215, 0.07]); P.box(0.54, 0.075, 0.1, G, [0, -0.205, 0.07]); for (const s of [1, -1]) P.box(0.05, 0.46, 0.1, G, [s * 0.248, 0, 0.07]); for (const x of [0.13, 0.17]) P.cyl(0.013, 0.013, 0.02, '#b9b2a4', [x, -0.205, 0.125, Math.PI / 2, 0, 0], 8); P.box(0.05, 0.014, 0.01, '#ff3a2c', [-0.17, -0.205, 0.122]); for (let i = 0; i < 6; i++) P.box(0.3, 0.012, 0.01, '#171412', [0, 0.1 - i * 0.04, -0.302]); P.tube([[0.1, 0.23, -0.1], [0.2, 0.36, -0.12]], 0.006, '#c9ccd0', false, 3, 4); P.tube([[-0.06, 0.23, -0.1], [-0.13, 0.4, -0.14]], 0.006, '#c9ccd0', false, 3, 4); crt.add(P.mesh(hard));
    const g = new THREE.PlaneGeometry(0.45, 0.345, 8, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.025 * (1 - (p.getX(i) / 0.225) ** 2 * 0.5 - (p.getY(i) / 0.172) ** 2 * 0.5)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: screen.tex, toneMapped: false })); m.position.set(0, 0.008, 0.088); crt.add(m); }
  const lamp = glow(0, 0, 0.3, '#ff2be0', 0.9, crt); lamp.material.opacity = 0.35; crt.scale.setScalar(1.32); group.add(crt);
  const want = new THREE.Vector3(0, 3.02, 0), at = new THREE.Vector3(0, 3.02, 0), vel = new THREE.Vector3(), look = { y: 0, p: 0, vy: 0, vp: 0 }, V = new THREE.Vector3(), E = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), bend = new THREE.Vector3(0, 0.45, -1), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); let time = 0, lean = 0, out = 1;
  const POINTS = { engine: [0, 3.2, 1.36], mouth: [0.98, 2.1, 2.45], cheek: [1.1, 2.2, 2.0], crt: [0, 3.1, 0], stack0: [-0.54, 3.88, -1.92], stack1: [-0.18, 4.02, -1.95], stack2: [0.18, 4.06, -1.96], stack3: [0.54, 3.92, -1.93] };
  group.visible = false; const aim = new THREE.Object3D(), A1 = new THREE.Vector3(), Q1 = new THREE.Quaternion();
  return {
    group, wheels: under.wheels, screen, crt, mats, setShade(k) { for (const m of mats) { m.userData.c ??= m.color.clone(); m.color.copy(m.userData.c).multiplyScalar(k); if (m.envMap) { m.userData.e ??= m.envMapIntensity; m.envMapIntensity = m.userData.e * k; } } },
    point(name, v) { return group.localToWorld(v.set(...(POINTS[name] || POINTS.engine))); },
    // s = his driving state; you = the thing his screen watches; mood = { chase, power (0 = knocked out), leanOut, level, near }
    update(s, dt, you, mood, tb) {
      mud.set(s.mud || 0); time += dt; const n = time, on = mood.power > 0.5, buzz = (on ? 0.0035 + 0.004 * s.revs : 0) + (mood.shudder || 0) * 0.02;
      group.position.set(s.x, s.y + (s.lift || 0) + Math.sin(n * 67) * buzz, s.z); group.rotation.set(-s.pitch, s.yaw, s.roll + (s.flip || 0) + Math.sin(n * 53) * buzz * 0.6, 'YXZ'); under.roll(s, dt); group.updateMatrixWorld(true);
      const k = mood.power * (mood.power < 1 && Math.random() < 0.3 ? 0.3 : 1); eyes.color.setScalar(0.07 + 0.93 * k); glows.forEach((q) => { q.material.opacity = k; }); tail.color.set('#ff2a1c').multiplyScalar(0.15 + 0.85 * k);
      const f = mood.chase && on ? Math.max(0, Math.sin(n * 13)) ** 0.6 : 0; beacon.color.setRGB(0.3 + 2.4 * f, 0.02 + 0.28 * f, 0.015 + 0.16 * f); flash.visible = f > 0.05; if (f) flash.scale.setScalar(1.2 + 2 * f);
      // where the screen looks and how far it leans out of the window on your side
      V.set(you.x, you.y + 1, you.z); group.worldToLocal(V); const sd = Math.sign(V.x) || 1; const tip = Math.sin(s.flip || 0); lean += (mood.leanOut - lean) * (1 - Math.exp(-3.2 * dt)); if (Math.abs(V.x) > 0.8) out = lean < 0.12 ? sd : out; if (Math.abs(tip) > 0.35) out = Math.sign(tip);          // (on his side: out of the window that is on top)
      if (on) want.set(out * 1.3 * lean, 3.05 + 0.02 * lean + 0.012 * Math.sin(n * 2.1), 0.02 + 0.04 * Math.sin(n * 0.9)); else want.set(out * (0.1 + (1.25 + 0.15 * Math.abs(tip)) * lean), 2.83 + 0.1 * lean, 0.06 + 0.2 * lean);
      for (let i = Math.max(1, Math.ceil(dt * 90)), h = dt / i; i > 0; i--) { E.copy(want).sub(at).multiplyScalar(on ? 70 : 40).addScaledVector(vel, on ? -11 : -4); E.x -= clamp(s.latAcc || 0, -9, 9) * 0.25; E.y += clamp(s.vy || 0, -6, 6) * -0.6; vel.addScaledVector(E, h); at.addScaledVector(vel, h); if (Math.abs(at.x) < 1) at.y = Math.min(at.y, 3.12); at.y = Math.max(at.y, 2.76); }
      const yw = on ? Math.atan2(V.x - at.x, V.z - at.z) : 0.5, pt = on ? clamp(-Math.atan2(V.y - at.y, Math.hypot(V.x - at.x, V.z - at.z)), -0.5, 0.45) : 0.7, h = Math.min(dt, 0.04); look.vy += (wrap(yw - look.y) * 90 - look.vy * 13) * h; look.y += look.vy * h; look.vp += ((pt - look.p) * 80 - look.vp * 11) * h; look.p += look.vp * h;
      crt.position.copy(at); crt.rotation.set(look.p, look.y, (mood.tilt || 0) + (on ? 0.05 * Math.sin(n * 1.7) : 0.25), 'YXZ');
      // knocked out, the arm hangs him out where you can read the damage, the right way up whichever way up the truck is
      if (!on || s.flip) { crt.getWorldPosition(A1); aim.position.copy(A1); aim.up.set(Math.sin(n * 1.3) * 0.12 + 0.14, 1, 0); aim.lookAt(you.x, you.y + 1.6, you.z); group.getWorldQuaternion(Q1).invert(); crt.quaternion.copy(Q1.multiply(aim.quaternion)); } crt.updateMatrix();
      // the elbow: two rods between the bolt and the back of the box
      { const H = V.set(0, 0, -0.2).applyMatrix4(crt.matrix), dx = H.sub(B), d = Math.min(L1 + L2 - 0.01, dx.length()), a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), o = Math.sqrt(Math.max(0, L1 * L1 - a * a)); dx.normalize(); E.copy(bend).addScaledVector(dx, -bend.dot(dx)).normalize().multiplyScalar(o).addScaledVector(dx, a); limb[0].position.copy(B); limb[0].quaternion.setFromUnitVectors(UP, look.t1 ??= new THREE.Vector3()); (look.t1).copy(E).normalize(); limb[0].quaternion.setFromUnitVectors(UP, look.t1); limb[1].position.copy(B).add(E); (look.t2 ??= new THREE.Vector3()).copy(dx).multiplyScalar(d).sub(E).normalize(); limb[1].quaternion.setFromUnitVectors(UP, look.t2); }
      screen.update(dt, mood.level || 0, mood.near); lamp.material.color.set(screen.s.drawn === 'out' ? '#2a5cff' : '#ff2be0'); lamp.material.opacity = 0.3 + 0.1 * Math.sin(n * 9) + 0.15 * (mood.level || 0);
    },
  };
}
