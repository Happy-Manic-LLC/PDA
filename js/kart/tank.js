// Go-kart test: GRAND PRIZE, the tank, built from simple shapes after ../reference/tank/. Local directions as for the others:
// +z is forward, +y up, +x the driver's LEFT, y = 0 the ground under its tracks. Metres.
// Three things move by themselves: the tracks and their wheels (they lie on the ground), the hull (it rocks on them) and the
// turret on the hull, with the gun in it. tankdrive.js works out where they all are, tankgun.js aims and fires.
// The markings are pictures drawn in code, for now: MARKS below is the one place to swap in better ones.
import * as THREE from 'three';
import { Parts, place, canvasTex, rng } from './mesh.js';
import { mudcoat } from './mudcoat.js';
import { shine } from './truck.js';

const ARM = 0.6, ARM_Y = 0.74;                              // a road wheel's arm: how long, and how high up it is hung
export const HULL_L = 5.0, HULL_W = 2.4, TRACK_X = 1.86, TRACK_W = 0.8, WHEEL_R = 0.47, WHEEL_Z = [3.24, 2.16, 1.08, 0, -1.08, -2.16, -3.24];
export const RING = [0, 2.0, 0.15], TRUNNION = [0, 0.74, 1.95], BARREL = 5.05, MG = [-0.52, 1.66, 0.86];          // the turret on the hull, the gun in the turret, how far the muzzle is from there, the machine gun on the roof
const TAN = '#c39a68', TAN2 = '#ad8656', WORN = '#dcbb8b', SHADE = '#7d6040', IRON = '#48423b', DARK = '#24221f', BLACK = '#151413', GREEN = '#414735';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), V3 = (a) => new THREE.Vector3(...a);

// ---------------------------------------------------------------- shapes made of flat faces
// rings of points joined up, one ring to the next, and closed at both ends; edge = a thin worn line along every corner
function solid(P, rings, color, { edge = 0, wear = WORN, caps = true } = {}) {
  const mid = new THREE.Vector3(), all = rings.flat().map(V3); for (const p of all) mid.addScaledVector(p, 1 / all.length); const pos = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const tri = (p, q, r) => { a.set(...p); b.set(...q); c.set(...r); const n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.lengthSq() < 1e-12) return; const m = a.clone().add(b).add(c).multiplyScalar(1 / 3).sub(mid); if (n.dot(m) < 0) pos.push(...p, ...r, ...q); else pos.push(...p, ...q, ...r); };
  const n = rings[0].length; for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(rings[k][i], rings[k][j], rings[k + 1][j]); tri(rings[k][i], rings[k + 1][j], rings[k + 1][i]); }
  if (caps) for (const r of [rings[0], rings[rings.length - 1]]) for (let i = 1; i < n - 1; i++) tri(r[0], r[i], r[i + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); P.add(g, color, null);
  if (edge) { for (const r of rings) for (let i = 0; i < n; i++) rod(P, r[i], r[(i + 1) % n], edge, wear); for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) rod(P, rings[k][i], rings[k + 1][i], edge, wear); }
}
const UP = new THREE.Vector3(0, 1, 0);
function rod(P, a, b, r, color, seg = 4) { const A = V3(a), B = V3(b), d = B.clone().sub(A), l = d.length(); if (l < 0.01) return; P.add(new THREE.CylinderGeometry(r, r, l, seg), color, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(l)), new THREE.Vector3(1, 1, 1))); }
// a face (four corners, anticlockwise seen from outside) covered in bolted-on plates, nx along the first edge and ny along the second
function plates(P, q, nx, ny, { t = 0.022, gap = 0.012, color = TAN, bolts = 2, jitter = 0.03 } = {}) {
  const [a, b, c, d] = q.map(V3), at = (u, v) => a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), eu = gap / a.distanceTo(b), ev = gap / a.distanceTo(d);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const u0 = i / nx + eu, u1 = (i + 1) / nx - eu, v0 = j / ny + ev, v1 = (j + 1) / ny - ev, low = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], top = low.map((p, k) => p.clone().addScaledVector(n, t).lerp(at((u0 + u1) / 2, (v0 + v1) / 2).addScaledVector(n, t), 0.018)), C = new THREE.Color(color).offsetHSL(0, 0, (((i * 7 + j * 13) % 5) / 5 - 0.4) * jitter);
    solid(P, [low.map((p) => p.toArray()), top.map((p) => p.toArray())], C);
    for (let k = 0; k < bolts; k++) for (const v of [0.12, 0.88]) for (const s of bolts > 1 ? [0] : [0]) { const p = at(u0 + (u1 - u0) * (bolts > 1 ? 0.1 + 0.8 * k / (bolts - 1) : 0.5), v0 + (v1 - v0) * v).addScaledVector(n, t + 0.006 + s); P.add(new THREE.CylinderGeometry(0.02, 0.024, 0.02, 6), SHADE, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(UP, n), new THREE.Vector3(1, 1, 1))); }
  }
}

// ---------------------------------------------------------------- the markings
const STENCIL = (g, s, size) => { g.font = `900 ${size}px Impact, "Arial Narrow Bold", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; return g.measureText(s).width; };
// black paint through a stencil: a bridge across the closed letters, and paint worn off it
function stencil(w, h, text, { bars = [], ink = '#1d1a16', wear = 1, space = 0 } = {}) {
  return canvasTex(w, h, (g) => {
    g.clearRect(0, 0, w, h); const size = h * 0.98; g.fillStyle = ink; try { g.letterSpacing = `${space}px`; } catch { /* older browsers: closer together */ } const k = Math.min(1.35, (w - 16) / STENCIL(g, text, size)); g.save(); g.translate(w / 2, h * 0.53); g.scale(k, 1); g.fillText(text, 0, 0); g.restore();
    const R = rng(text.length * 7 + 3); g.globalCompositeOperation = 'destination-out'; for (const x of bars) g.fillRect(x * w - h * 0.022, 0, h * 0.044, h);
    for (let i = 0; i < 260 * wear; i++) { g.globalAlpha = 0.2 + R() * 0.6; const r = R() ** 4 * h * 0.022 + 0.6; g.beginPath(); g.ellipse(R() * w, R() * h, r * (1 + R() * 2), r, R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; for (let i = 0; i < 9 * wear; i++) { g.lineWidth = 0.6 + R() * 0.7; g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); g.lineTo(x + (R() - 0.3) * h, y + (R() - 0.5) * h * 0.3); g.stroke(); }
  });
}
const MARKS = {
  name: () => stencil(1536, 224, 'GRAND PRIZE', { bars: [], wear: 0.7, space: 8 }),
  number: () => stencil(256, 200, '01', { bars: [0.27], wear: 0.25, space: 8 }),
  // the bottle cap: navy, a paler ring where the crimps start, the lightning
  cap: () => canvasTex(256, 256, (g) => { const R = rng(4); g.fillStyle = '#1d2a5e'; g.fillRect(0, 0, 256, 256); const s = g.createRadialGradient(96, 84, 10, 128, 128, 128); s.addColorStop(0, 'rgba(120,145,220,.4)'); s.addColorStop(0.6, 'rgba(40,60,130,.1)'); s.addColorStop(1, 'rgba(5,8,26,.55)'); g.fillStyle = s; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(130,150,215,.55)'; g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke();
    const z = [[156, 34], [76, 136], [118, 140], [92, 222], [184, 108], [138, 106]]; for (const [o, c] of [[5, '#0c1230'], [0, '#ffc81e']]) { g.fillStyle = c; g.beginPath(); z.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + o, y + o)); g.closePath(); g.fill(); } g.fillStyle = 'rgba(195,154,104,.5)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(R() * 256, R() * 256, R() * 3, R() * 1.6, R() * 3, 0, 7); g.fill(); } }),
  // the sleeve round the barrel, laid out flat: left to right is root to muzzle, up is round it. The words are on the left, the right and the top
  barrel: () => canvasTex(1024, 512, (g, w, h) => { const R = rng(9); g.fillStyle = '#322b23'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = ['rgba(78,66,50,.28)', 'rgba(16,13,10,.3)', 'rgba(150,120,82,.1)'][i % 3]; g.beginPath(); g.ellipse(R() * w, R() * h, 3 + R() * 30, 1 + R() * 5, 0, 0, 7); g.fill(); }
    for (const x of [0, 170, 822, 940]) { g.fillStyle = 'rgba(10,8,6,.75)'; g.fillRect(x, 0, 7, h); g.fillStyle = 'rgba(150,122,86,.45)'; g.fillRect(x + 7, 0, 3, h); for (let y = 12; y < h; y += 32) { g.fillStyle = '#8b7350'; g.fillRect(x + 14, y, 6, 6); } }
    const say = (y, sx, sy) => { g.save(); g.translate(492, y); g.scale(sx, sy); const n = STENCIL(g, 'PLEASE DRINK AGAIN', 96), k = 590 / n; g.scale(k, 1); g.fillStyle = '#efe3c6'; g.fillText('PLEASE DRINK AGAIN', 0, 4); g.restore(); };
    say(h - 8, -1, 1); say(-8, -1, 1); say(h / 2, 1, -1); say(h * 0.75, -1, 1); g.globalAlpha = 0.5; g.fillStyle = '#322b23'; for (let i = 0; i < 260; i++) g.fillRect(R() * w, R() * h, 1 + R() * 6, 1 + R() * 2); }),
};

// ---------------------------------------------------------------- the track: a belt pulled round the idler, the sprocket and all seven
// road wheels, wherever each of those happens to be. lay(trav) works out the line it takes now, at(s) is a place along it
const AROUND = [[WHEEL_Z[0], 0.57, 0.52], [4.3, 0.95, 0.45], [-4.28, 0.98, 0.46], ...WHEEL_Z.slice(1).reverse().map((z) => [z, 0.57, 0.52])];           // z, y, radius, the way the belt goes round: the front road wheel, the idler, the sprocket, then along the ground from the back
function belt() {
  const n = AROUND.length, seg = new Float32Array(n), Y = new Float32Array(n), P = new Float32Array(3 * 140); let m = 0, l = 1, l0 = 0;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), add = (z, y) => { if (m && Math.hypot(P[m * 3 - 3] - z, P[m * 3 - 2] - y) < 1e-3 || m > 138) return; P[m * 3] = z; P[m * 3 + 1] = y; m++; };
  const total = () => { l = 0; P[2] = 0; for (let i = 1; i < m; i++) { l += Math.hypot(P[i * 3] - P[i * 3 - 3], P[i * 3 + 1] - P[i * 3 - 2]); P[i * 3 + 2] = l; } };
  function lay(trav) {
    for (let i = 0; i < n; i++) Y[i] = AROUND[i][1] + (i === 0 ? trav[0] : i > 2 ? trav[9 - i] : 0);
    for (let i = 0; i < n; i++) { const [az, , ar] = AROUND[i], [bz, , br] = AROUND[(i + 1) % n], ay = Y[i], by = Y[(i + 1) % n], L = Math.hypot(bz - az, by - ay), uz = (bz - az) / L, uy = (by - ay) / L, c = (ar - br) / L, s = Math.sqrt(1 - c * c); seg[i] = Math.atan2(uy * c - uz * s, uz * c + uy * s); }
    m = 0; let top = 0;
    for (let i = 0; i < n; i++) {
      const [z, , r] = AROUND[i], y = Y[i], a0 = seg[(i + n - 1) % n], turn = wrap(seg[i] - a0); if (i === 2) top = m;
      if (turn > 0) { const q = Math.max(1, Math.ceil(turn / 0.24)); for (let k = 0; k <= q; k++) add(z + Math.cos(a0 + turn * k / q) * r, y + Math.sin(a0 + turn * k / q) * r); } else add(z + Math.cos(a0 + turn / 2) * r, y + Math.sin(a0 + turn / 2) * r);          // (a wheel pushed up between its neighbours: the belt is bent over it)
      if (i === 1) { const a = seg[1], z0 = P[m * 3 - 3], y0 = P[m * 3 - 2], z1 = AROUND[2][0] + Math.cos(a) * AROUND[2][2], y1 = Y[2] + Math.sin(a) * AROUND[2][2]; for (let k = 1; k < 7; k++) add(z0 + (z1 - z0) * k / 7, y0 + (y1 - y0) * k / 7); }          // (the run along the top, which hangs)
    }
    add(P[0], P[1]); total(); if (!l0) l0 = l + 0.012; const slack = clamp(Math.sqrt(3 * 8.5 * Math.max(0, l0 - l) / 8), 0.02, 0.14); for (let k = 1; k < 7; k++) P[(top - 7 + k) * 3 + 1] -= 4 * slack * (k / 7) * (1 - k / 7); total();
  }
  lay(new Float32Array(7));
  return { lay, get length() { return l; }, rest: l0, at(s, o) { s = ((s % l) + l) % l; let a = 0, b = m - 1; while (b - a > 1) { const q = (a + b) >> 1; if (P[q * 3 + 2] <= s) a = q; else b = q; } a *= 3; const t = (s - P[a + 2]) / (P[a + 5] - P[a + 2] || 1); o.z = P[a] + (P[a + 3] - P[a]) * t; o.y = P[a + 1] + (P[a + 4] - P[a + 1]) * t; o.a = Math.atan2(P[a + 4] - P[a + 1], P[a + 3] - P[a]); return o; } };
}
function armGeo() {                                                    // a road wheel's arm, from the hull (0, 0, 0) back to the wheel
  const P = new Parts(), out = Math.PI / 2; P.box(0.09, 0.15, ARM, IRON, [0, 0, -ARM / 2]); P.cyl(0.13, 0.13, 0.13, TAN2, [0, 0, 0, 0, 0, out], 12); P.cyl(0.11, 0.11, 0.2, TAN2, [0.05, 0, -ARM, 0, 0, out], 12); return P.bake();
}
function linkGeo() {                                                   // one link lying on the ground, the outside of it down
  const P = new Parts(), w = TRACK_W; for (const s of [1, -1]) { P.box(w * 0.4, 0.05, 0.155, '#37322d', [s * w * 0.215, -0.022, 0]); P.box(w * 0.36, 0.03, 0.12, '#5c5146', [s * w * 0.215, -0.056, 0]); P.box(0.05, 0.085, 0.2, '#6d5f4e', [s * w * 0.475, -0.004, 0]); }
  P.box(0.045, 0.055, 0.2, '#574c40', [0, -0.012, 0]); P.box(0.05, 0.13, 0.09, '#6b5d4c', [0, 0.075, 0]); return P.bake();
}
function wheelGeo() {
  const P = new Parts(), r = WHEEL_R, turn = (g, x = 0) => g.applyMatrix4(place(x, 0, 0, 0, 0, -Math.PI / 2)), lathe = (p, c) => { const g = new THREE.LatheGeometry(p.map(([R, x]) => new THREE.Vector2(R, x)), 24); g.deleteAttribute('uv'); P.add(turn(g), c, null); };
  for (const x of [0.2, -0.2]) lathe([[r * 0.8, x - 0.13], [r * 0.97, x - 0.13], [r, x - 0.1], [r, x + 0.1], [r * 0.97, x + 0.13], [r * 0.86, x + 0.13]], '#2c2926');
  lathe([[0.02, 0.42], [0.085, 0.42], [0.1, 0.405], [0.105, 0.34], [0.15, 0.335], [0.165, 0.27], [0.3, 0.2], [0.345, 0.24], [0.375, 0.33], [0.405, 0.335], [r * 0.87, 0.33]], TAN); lathe([[0.375, 0.334], [0.4, 0.342], [0.408, 0.334]], WORN); lathe([[r * 0.86, -0.3], [0.25, -0.24], [0.01, -0.24]], TAN2);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; P.cyl(0.016, 0.018, 0.03, SHADE, [0.25 + 0.02, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0, 0, Math.PI / 2], 5); } P.cyl(0.03, 0.03, 0.03, SHADE, [0.43, 0, 0, 0, 0, Math.PI / 2], 6); return P.bake();
}
function sprocketGeo() {
  const P = new Parts(), out = Math.PI / 2; for (const x of [0.27, -0.27]) { P.cyl(0.4, 0.4, 0.07, TAN2, [x, 0, 0, 0, 0, out], 22); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2832; P.box(0.07, 0.12, 0.1, IRON, place(x, Math.cos(a) * 0.43, Math.sin(a) * 0.43, a, 0, 0)); } } P.cyl(0.2, 0.2, 0.6, TAN2, [0, 0, 0, 0, 0, out], 14);
  P.add(new THREE.TorusGeometry(0.3, 0.035, 6, 22), WORN, place(0.31, 0, 0, 0, out, 0)); P.cyl(0.24, 0.25, 0.1, TAN, [0.33, 0, 0, 0, 0, -out], 16); P.cyl(0.1, 0.13, 0.1, TAN, [0.42, 0, 0, 0, 0, -out], 12); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2832; P.cyl(0.02, 0.02, 0.03, SHADE, [0.385, Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0, 0, out], 5); } return P.bake();
}

// ---------------------------------------------------------------- the bow
// a strip of ribbon along `at(t)` (its middle), `across(t)` = which way it is wide, `wide(t)`; it cups a little and has creases where it is pulled in
function ribbon(at, across, wide, { n = 34, m = 6, fork = 0, cup = 0.1, crease = 0.02, seed = 0 } = {}) {
  const pos = [], ix = [], p = new THREE.Vector3(), q = new THREE.Vector3(), w = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const t = i / n; for (let j = 0; j <= m; j++) { const v = j / m * 2 - 1, t1 = fork ? t * (1 - fork * (1 - Math.abs(v)) * t ** 6) : t; at(t1, p); at(Math.min(1, t1 + 0.01), q); if (t1 > 0.985) { q.copy(p); at(t1 - 0.01, w); q.add(q).sub(w); } q.sub(p).normalize(); across(t1, w).normalize(); nn.crossVectors(q, w).normalize(); const W = wide(t1), c = cup * W * (v * v - 0.5) + crease * Math.sin(v * 7 + seed + t1 * 3) * (1.15 - W / 0.6); p.addScaledVector(w, v * W / 2).addScaledVector(nn, c); pos.push(p.x, p.y, p.z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function bowGeo() {
  const P = new Parts(), RED = '#ffffff', K = new THREE.Vector3(0.1, 1.56, -0.62);
  // (how far out the turret's side is at a height and a distance along: the tails lie on it, not in it)
  const out = (y, z) => { const lo = z > 0.4 ? 2.16 - (z - 0.4) * 0.34 : 2.16, hi = z > 0.1 ? 1.58 - (z - 0.1) * 0.38 : 1.58; return y > 1.17 ? 0 : y > 0.4 ? lo + (hi - lo) * (y - 0.4) / 0.74 : lo; };
  const lay = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (x > 0.6) p.setX(i, Math.max(x, out(y, z) + 0.075)); if (x < 1.65 && y < 1.2) p.setY(i, Math.max(y, 1.2 - Math.max(0, x - 1.45) * 1.2)); } g.computeVertexNormals(); return g; };
  const loop = (turn, lift, L, H, W, seed) => { const e = new THREE.Vector3(Math.sin(turn) * Math.cos(lift), Math.sin(lift), Math.cos(turn) * Math.cos(lift)), side = new THREE.Vector3(Math.cos(turn), 0, -Math.sin(turn)), f = new THREE.Vector3().crossVectors(e, side).negate(); if (f.y < 0) f.negate();
    P.add(ribbon((t, o) => { const a = t * Math.PI * 2, x = (1 - Math.cos(a)) / 2, y = Math.sin(a) * (0.35 + 0.65 * x); return o.copy(K).addScaledVector(e, L * x + 0.06).addScaledVector(f, H * y); }, (t, o) => o.copy(side), (t) => W * (0.3 + 0.7 * Math.sin(Math.PI * t) ** 0.7), { seed, crease: 0.03 }), RED, null); };
  // four big loops, two standing up between them, one hanging out over the back
  loop(0.45, 0.3, 1.3, 0.42, 1.0, 1); loop(-0.75, 0.3, 1.15, 0.4, 0.92, 2); loop(2.7, 0.3, 1.3, 0.42, 1.0, 3); loop(-2.35, 0.32, 1.15, 0.4, 0.92, 4); loop(1.57, 0.22, 1.12, 0.38, 0.86, 5); loop(0.1, 0.95, 1.12, 0.38, 0.86, 6); loop(3.05, 0.92, 1.1, 0.38, 0.86, 7);
  // the knot, pulled tight
  { const g = new THREE.SphereGeometry(0.2, 16, 12); g.deleteAttribute('uv'); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.07 * Math.sin(a * 9); p.setXYZ(i, p.getX(i) * k * 0.95, p.getY(i) * 1.05, p.getZ(i) * k * 0.95); } g.computeVertexNormals(); P.add(g, RED, place(K.x, K.y + 0.05, K.z)); }
  // two tails: over the edge of the roof and down the left side of the turret, in front of the cap
  const tail = (pts, W, seed) => { const c = new THREE.CatmullRomCurve3(pts.map(V3), false, 'centripetal'); P.add(lay(ribbon((t, o) => c.getPoint(clamp(t), o), (t, o) => { const q = c.getTangent(clamp(t, 0.01, 0.99)); return o.set(q.z * -0.25 + 0.12, 0, 1).addScaledVector(q, -o.dot(q)); }, (t) => W * (0.35 + 0.65 * Math.min(1, t * 3.2)), { fork: 0.16, seed, n: 44, m: 8, cup: 0.04 })), RED, null); };
  tail([[0.12, 1.56, -0.55], [0.7, 1.46, -0.3], [1.36, 1.27, 0.0], [1.68, 1.02, 0.22], [2.0, 0.64, 0.46], [2.18, 0.3, 0.66], [2.24, 0.0, 0.82]], 0.58, 2); tail([[-0.05, 1.54, -0.5], [-0.3, 1.44, 0.1], [-0.62, 1.26, 0.7], [-0.9, 1.17, 1.15], [-1.12, 0.92, 1.62], [-1.26, 0.6, 2.02]], 0.46, 5);
  const g = P.bake(); return g;
}

export function buildTank(renderer) {
  const env = shine(renderer), std = (o) => new THREE.MeshStandardMaterial({ envMap: env, ...o });
  const paint = std({ vertexColors: true, metalness: 0.08, roughness: 0.74, envMapIntensity: 0.42 }), iron = std({ vertexColors: true, metalness: 0.35, roughness: 0.62, envMapIntensity: 0.55 }), silk = std({ color: '#c20c1c', metalness: 0.12, roughness: 0.3, envMapIntensity: 0.9, side: THREE.DoubleSide });
  // the paint is not one flat colour: big pale and dark patches, dust, and scratches through to the primer
  paint.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPt = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPt; float ph(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float pn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(ph(i), ph(i + vec3(1, 0, 0)), f.x), mix(ph(i + vec3(0, 1, 0)), ph(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(ph(i + vec3(0, 0, 1)), ph(i + vec3(1, 0, 1)), f.x), mix(ph(i + vec3(0, 1, 1)), ph(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float a = pn(vPt * 1.3 + 3.0), b = pn(vPt * 5.5), s = pn(vPt * vec3(9.0, 60.0, 5.0)), k = pn(vPt * 34.0); diffuseColor.rgb *= 0.86 + 0.16 * a + 0.1 * b + 0.05 * k; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62, smoothstep(0.8, 0.86, s) * smoothstep(0.45, 0.62, b)); }`);
  };
  const mats = [paint, iron, silk], group = new THREE.Group(), under = new THREE.Group(), hull = new THREE.Group(), turret = new THREE.Group(), gun = new THREE.Group(), slide = new THREE.Group(), roof = new THREE.Group(), mg = new THREE.Group(); group.add(under, hull); hull.add(turret); turret.position.set(...RING); turret.add(gun, roof); gun.position.set(...TRUNNION); gun.add(slide); roof.position.set(MG[0], 1.16, MG[2] - 0.08); roof.add(mg); mg.position.set(0, MG[1] - 1.16, 0.08);
  const put = (P, m, to, o) => { const q = P.mesh(m, o); to.add(q); return q; }, both = [1, -1];
  // a painted marking lying on a surface: where its middle is, which way it faces, and how big
  const sticker = (map, to, at, face, up, w, h) => { const m = std({ map, transparent: true, metalness: 0.05, roughness: 0.72, envMapIntensity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); mats.push(m); const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), z = V3(face).normalize(), x = new THREE.Vector3().crossVectors(V3(up), z).normalize(); q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z)); q.position.set(...at); q.receiveShadow = true; to.add(q); return q; };

  // ---------------------------------------------------------------- the hull
  const deck = (z) => (z > 2.75 ? 1.98 - (z - 2.75) * 0.2 : 1.98);
  { const P = new Parts(), side = (x, l) => l.map(([z, y]) => [x, y, z]);
    // the tub between the tracks, and the wide part over them
    { const l = [[4.98, 1.5], [4.96, 1.4], [4.3, 0.62], [-4.5, 0.62], [-4.86, 0.95], [-4.94, 1.94], [2.75, 1.94], [4.0, 1.72]]; solid(P, [side(1.38, l), side(-1.38, l)], TAN, { edge: 0.012 }); }
    for (const s of both) { const l = [[4.86, 1.55], [4.72, 1.36], [-4.94, 1.36], [-4.94, deck(0) - 0.03], [2.75, deck(0) - 0.03], [4.86, deck(4.86) - 0.03]]; solid(P, [side(s * 1.36, l), side(s * 2.3, l)], TAN2); }
    // plates over the front and the deck
    plates(P, [[1.34, 1.735, 4.0], [-1.34, 1.735, 4.0], [-1.34, 1.955, 2.75], [1.34, 1.955, 2.75]].reverse(), 1, 2, { bolts: 4 }); plates(P, [[1.34, 1.52, 4.96], [-1.34, 1.52, 4.96], [-1.34, 1.725, 4.02], [1.34, 1.725, 4.02]].reverse(), 1, 3, { bolts: 4 }); plates(P, [[-1.34, 0.68, 4.36], [1.34, 0.68, 4.36], [1.34, 1.38, 4.945], [-1.34, 1.38, 4.945]], 1, 2, { bolts: 2, color: TAN2 });
    for (const s of both) { const q = (z0, z1, nx) => { const a = [s * 1.4, deck(z0) - 0.025, z0], b = [s * 2.29, deck(z0) - 0.025, z0], c = [s * 2.29, deck(z1) - 0.025, z1], d = [s * 1.4, deck(z1) - 0.025, z1]; plates(P, s > 0 ? [b, a, d, c].reverse() : [a, b, c, d].reverse(), 1, nx, { t: 0.03, color: TAN }); }; q(4.84, 2.78, 2); q(2.72, -4.9, 5); }
    plates(P, [[1.34, 1.945, -2.55], [-1.34, 1.945, -2.55], [-1.34, 1.945, -4.9], [1.34, 1.945, -4.9]], 2, 1, { t: 0.05, bolts: 3 });
    // skirts: seven bolted panels a side, the first cut away in front, the last lifted over the sprocket
    for (const s of both) { const top = (z) => deck(z) - 0.015, x0 = 2.31, x1 = 2.37, Z = [3.92, 2.72, 1.5, 0.28, -0.94, -2.16, -3.38], panel = (l) => solid(P, [side(s * x0, l), side(s * x1, l.map(([z, y], i, a) => { const cz = a.reduce((m, p) => m + p[0], 0) / a.length, cy = a.reduce((m, p) => m + p[1], 0) / a.length; return [z + (cz - z) * 0.012, y + (cy - y) * 0.018]; }))], TAN), bolt = (z, y) => P.cyl(0.024, 0.028, 0.024, SHADE, [s * (x1 + 0.008), y, z, 0, 0, Math.PI / 2], 6);
      panel([[4.84, 1.53], [4.78, top(4.78)], [3.93, top(3.93)], [3.93, 1.03], [4.12, 1.03]]); for (let i = 0; i < 6; i++) { panel([[Z[i] - 0.01, 1.03], [Z[i] - 0.01, top(Z[i])], [Z[i + 1] + 0.01, top(Z[i + 1])], [Z[i + 1] + 0.01, 1.03]]); for (const z of [Z[i] - 0.09, Z[i + 1] + 0.09]) for (const y of [1.12, 1.45, 1.78]) bolt(z, y); } panel([[-3.39, 1.03], [-3.39, top(0)], [-4.92, top(0)], [-4.92, 1.56], [-4.6, 1.56], [-4.2, 1.45], [-3.85, 1.2], [-3.66, 1.03]]);
      for (const [z, y] of [[-3.5, 1.78], [-4.1, 1.78], [-4.78, 1.78], [-4.78, 1.64], [4.6, 1.52], [4.05, 1.14], [4.05, 1.62]]) bolt(z, y); rod(P, [s * 2.35, 1.985, 2.7], [s * 2.35, 1.985, -4.9], 0.018, WORN);
      // hinges and lifting eyes along the top
      for (const z of [2.1, 0.4, -1.4, -3.0, -4.3]) { P.box(0.14, 0.05, 0.3, TAN2, [s * 2.2, 2.03, z]); P.cyl(0.02, 0.02, 0.32, SHADE, [s * 2.29, 2.04, z, Math.PI / 2, 0, 0], 6); } for (const z of [3.35, 4.2]) { P.box(0.24, 0.05, 0.16, TAN2, [s * 1.62, deck(z) + 0.03, z, 0.2, 0, 0]); P.add(new THREE.TorusGeometry(0.055, 0.016, 5, 10), SHADE, place(s * 1.62, deck(z) + 0.09, z, 0, Math.PI / 2, 0)); }
      // the lamp box on the fender, a rubber flap under it, and a shackle on the nose
      P.box(0.92, 0.36, 0.2, TAN2, [s * 1.85, 1.585, 4.86]); P.box(0.8, 0.2, 0.05, BLACK, [s * 1.85, 1.62, 4.965]); for (const x of [-0.41, 0.41]) P.box(0.05, 0.27, 0.12, TAN, [s * 1.85 + x, 1.62, 4.99]); for (const y of [1.505, 1.735]) P.box(0.88, 0.04, 0.12, TAN, [s * 1.85, y, 4.99]); for (let k = -3; k <= 3; k++) P.box(0.012, 0.2, 0.014, SHADE, [s * 1.85 + k * 0.105, 1.62, 5.03]); P.box(0.8, 0.012, 0.014, SHADE, [s * 1.85, 1.62, 5.03]);
      solid(P, [[[s * 1.42, 1.47, 4.98], [s * 2.36, 1.47, 4.98], [s * 2.36, 1.44, 4.93], [s * 1.42, 1.44, 4.93]], [[s * 1.44, 1.13, 5.16], [s * 2.34, 1.13, 5.16], [s * 2.34, 1.12, 5.12], [s * 1.44, 1.12, 5.12]]], '#3b3631', { edge: 0.006, wear: '#5d554b' });
      P.box(0.14, 0.16, 0.12, TAN2, [s * 0.98, 1.2, 4.86]); P.add(new THREE.TorusGeometry(0.09, 0.026, 7, 14), IRON, place(s * 0.98, 1.06, 4.94, 0.3, Math.PI / 2, 0, 1, 1.25, 1)); P.box(0.14, 0.16, 0.12, TAN2, [s * 1.0, 1.05, -4.93]); P.add(new THREE.TorusGeometry(0.09, 0.026, 7, 14), IRON, place(s * 1.0, 0.91, -5.0, 0, Math.PI / 2, 0, 1, 1.25, 1)); }
    // the driver's three periscopes and hatch
    for (const x of [-0.42, 0, 0.42]) { P.box(0.36, 0.13, 0.2, TAN, [x, 2.0, 2.72]); P.box(0.28, 0.07, 0.02, '#16202a', [x, 2.015, 2.825]); } P.box(1.3, 0.04, 0.5, TAN2, [0, 1.96, 2.62]);
    // the back: two big slatted grilles, the lamp boxes; and the louvres on the engine deck
    P.box(2.5, 0.8, 0.06, TAN2, [0, 1.52, -4.96]); for (const s of both) { P.box(1.1, 0.62, 0.04, BLACK, [s * 0.6, 1.53, -4.985]); for (let k = 0; k < 9; k++) P.box(1.1, 0.022, 0.05, TAN, [s * 0.6, 1.265 + k * 0.066, -5.005, 0.5, 0, 0]); for (const x of [0.04, 0.6, 1.16]) P.box(0.05, 0.68, 0.06, TAN, [s * x, 1.53, -5.01]); for (const y of [1.2, 1.86]) P.box(1.16, 0.05, 0.06, TAN, [s * 0.6, y, -5.01]);
      P.box(0.66, 0.26, 0.12, TAN, [s * 1.92, 1.76, -4.98]); P.box(0.54, 0.16, 0.02, '#2a0d0a', [s * 1.92, 1.76, -5.045]); P.box(0.7, 0.4, 0.05, '#3b3631', [s * 1.88, 1.32, -4.97, 0.12, 0, 0]);
      P.box(1.0, 0.02, 1.4, BLACK, [s * 0.67, 2.0, -4.05]); for (let k = 0; k < 15; k++) P.box(0.026, 0.045, 1.36, TAN2, [s * 0.67 + (k - 7) * 0.066, 2.015, -4.05]); for (const z of [-3.35, -4.05, -4.75]) P.box(1.06, 0.05, 0.05, TAN, [s * 0.67, 2.02, z]); for (const x of [0.13, 1.21]) P.box(0.05, 0.05, 1.45, TAN, [s * x, 2.02, -4.05]); P.box(0.55, 0.02, 0.7, BLACK, [s * 1.85, 2.012, -4.2]); for (let k = 0; k < 8; k++) P.box(0.55, 0.03, 0.03, TAN2, [s * 1.85, 2.02, -4.5 + k * 0.086]); }
    P.cyl(1.72, 1.72, 0.14, DARK, [0, 2.02, RING[2]], 30); put(P, paint, hull); }
  { const t = MARKS.name(); for (const s of both) sticker(t, hull, [s * 2.383, 1.49, -0.55], [s, 0, 0], [0, 1, 0], 4.35, 0.63); }

  // ---------------------------------------------------------------- the turret: a low wedge, flat-sided, its cheeks swept back
  const low = [[2.2, 0.66], [1.2, 1.5], [0.2, 1.84], [-1.75, 1.8], [-2.5, 1.42]], wide = [[2.72, 0.7], [1.52, 1.78], [0.4, 2.16], [-1.85, 2.08], [-2.72, 1.66]], high = [[1.62, 0.74], [0.95, 1.26], [0.1, 1.58], [-1.8, 1.56], [-2.6, 1.3]], yh = [1.02, 1.08, 1.13, 1.15, 1.15];
  const loop = (l, y) => [...l.map(([z, x], i) => [x, Array.isArray(y) ? y[i] : y, z]), ...l.slice().reverse().map(([z, x], i) => [-x, Array.isArray(y) ? y[l.length - 1 - i] : y, z])];
  { const P = new Parts(); solid(P, [loop(low, 0.1), loop(wide, 0.4), loop(high, yh)], TAN, { edge: 0.012 });
    const L = loop(wide, 0.4), H = loop(high, yh), B = loop(low, 0.1), n = L.length;
    for (let i = 0; i < 4; i++) { const j = i + 1, k = n - 1 - i, m = k - 1, ny = i === 2 ? 1 : 1, nx = i === 2 ? 3 : i === 0 ? 1 : 1; plates(P, [L[i], L[j], H[j], H[i]], nx, ny, { t: 0.035, bolts: 3 }); plates(P, [L[m], L[k], H[k], H[m]], nx, ny, { t: 0.035, bolts: 3 }); plates(P, [L[j], L[i], B[i], B[j]], nx, 1, { t: 0.02, color: TAN2 }); plates(P, [L[k], L[m], B[m], B[k]], nx, 1, { t: 0.02, color: TAN2 }); }
    // the front, dark round the gun, and the roof with its seams
    P.box(1.24, 0.62, 0.3, DARK, [0, 0.72, 2.02]); for (const s of both) { solid(P, [[[s * 0.62, 0.4, 2.7], [s * 0.74, 0.4, 2.72], [s * 0.76, 1.03, 1.66], [s * 0.62, 1.03, 1.62]], [[s * 0.62, 0.4, 1.9], [s * 0.74, 0.4, 1.9], [s * 0.76, 1.03, 1.5], [s * 0.62, 1.03, 1.5]]], TAN2); }
    for (const [a, b] of [[[1.4, 1.155, -0.1], [-1.4, 1.155, -0.1]], [[1.45, 1.165, -1.55], [-1.45, 1.165, -1.55]], [[0, 1.16, -1.55], [0, 1.16, -2.55]], [[0.75, 1.1, 1.3], [0.75, 1.165, -0.1]], [[-0.98, 1.1, 1.1], [-0.98, 1.165, -0.1]]]) rod(P, a, b, 0.012, SHADE, 4);
    const R = rng(12); for (let i = 0; i < 46; i++) { const z = -2.4 + R() * 3.3, x = (R() - 0.5) * 2.5; P.cyl(0.018, 0.02, 0.02, SHADE, [x, z > 0.1 ? 1.13 - (z - 0.1) * 0.07 : 1.16, z], 5); }
    // hatches with glass blocks round them, the sight box, grenade tubes, lifting eyes
    for (const [x, z, r, y] of [[-0.52, 0.78, 0.44, 1.09], [0.82, 0.35, 0.36, 1.14]]) { P.cyl(r, r + 0.03, 0.12, TAN2, [x, y + 0.04, z], 20); P.cyl(r * 0.78, r * 0.8, 0.07, TAN, [x, y + 0.13, z], 18); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.2832 + 0.2; P.box(0.15, 0.09, 0.08, TAN, place(x + Math.sin(a) * r * 0.93, y + 0.12, z + Math.cos(a) * r * 0.93, 0, a, 0)); P.box(0.11, 0.05, 0.02, '#16202a', place(x + Math.sin(a) * (r * 0.93 + 0.042), y + 0.125, z + Math.cos(a) * (r * 0.93 + 0.042), 0, a, 0)); } }
    P.box(0.5, 0.26, 0.5, TAN, [-1.05, 1.24, -0.55]); P.box(0.36, 0.15, 0.03, '#16202a', [-1.05, 1.27, -0.295]); P.box(0.55, 0.03, 0.55, TAN2, [-1.05, 1.38, -0.55]); for (const s of both) { if (s < 0) for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) P.cyl(0.055, 0.055, 0.24, IRON, place(s * (1.62 - k * 0.02), 0.8 + j * 0.13, 1.08 - k * 0.16, 1.05, s * 0.75, 0), 9); for (const z of [0.7, -2.1]) P.add(new THREE.TorusGeometry(0.06, 0.018, 5, 10), SHADE, place(s * 1.28, 1.2, z)); P.box(0.3, 0.07, 0.6, TAN2, [s * 1.2, 1.2, -1.2]); }
    // the basket hung on the back: rails right round it, and it is packed
    { const X = 1.72, z0 = -2.35, z1 = -3.62, rail = (y, r) => { const l = [[X, y, z0], [X, y, z1 + 0.35], [X - 0.32, y, z1], [-X + 0.32, y, z1], [-X, y, z1 + 0.35], [-X, y, z0]]; for (let i = 0; i < 5; i++) rod(P, l[i], l[i + 1], r, TAN, 6); }; for (const [y, r] of [[0.36, 0.03], [0.62, 0.02], [0.86, 0.02], [1.12, 0.03]]) rail(y, r); for (const s of both) { for (const z of [-2.5, -2.9, -3.27]) rod(P, [s * X, 0.34, z], [s * X, 1.13, z], 0.024, TAN, 6); rod(P, [s * (X - 0.32), 0.34, z1], [s * (X - 0.32), 1.13, z1], 0.024, TAN, 6); rod(P, [s * 1.5, 0.3, -2.5], [s * 1.72, 0.36, -3.3], 0.03, TAN2, 5); } for (const x of [-0.7, 0, 0.7]) rod(P, [x, 0.34, z1], [x, 1.13, z1], 0.024, TAN, 6);
      P.box(3.3, 0.03, 1.1, IRON, [0, 0.36, -3.05]); [[-1.18, 0.82, 0.62], [-0.32, 0.76, 0.56], [0.5, 0.78, 0.64], [1.24, 0.6, 0.54]].forEach(([x, w, h], i) => { P.box(w, h, 0.82, i % 2 ? '#4a5140' : GREEN, [x, 0.39 + h / 2, -3.05]); P.box(w + 0.02, 0.04, 0.84, '#2f3428', [x, 0.36 + h * 0.8, -3.05]); for (const s of both) P.box(0.07, h * 0.5, 0.02, '#22261d', [x + s * w * 0.3, 0.4 + h * 0.62, -3.475]); }); P.cyl(0.13, 0.13, 2.1, '#6b6350', [0.1, 1.07, -2.72, 0, 0, Math.PI / 2], 9); }
    P.box(0.62, 0.05, 0.62, TAN2, [MG[0], 1.13, MG[2] - 0.08]); put(P, paint, turret); }
  // the cap and the number on each side: they lie in the plane of the long flat panel
  { const face = std({ map: MARKS.cap(), roughness: 0.42, metalness: 0.25, envMapIntensity: 0.8 }), navy = std({ color: '#1b2756', roughness: 0.42, metalness: 0.3, envMapIntensity: 0.8 }), num = MARKS.number(); mats.push(face, navy);
    const pts = []; for (let i = 0; i <= 126; i++) { const a = i / 126 * 6.2832; pts.push(new THREE.Vector2(Math.cos(a), Math.sin(a)).multiplyScalar(0.41 * (1 + 0.045 * Math.cos(a * 21)))); } const rim = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.035, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 2 });
    for (const s of both) { const a = new THREE.Vector3(s * 2.16, 0.4, 0.4), b = new THREE.Vector3(s * 2.08, 0.4, -1.85), c = new THREE.Vector3(s * 1.57, 1.14, -0.85), z = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); if (z.x * s < 0) z.negate(); const at = (dz, up, out) => { const q = a.clone().lerp(b, (0.4 - dz) / 2.25), h = new THREE.Vector3(s * 1.57, 1.14, dz); return q.lerp(h, up).addScaledVector(z, out); };
      const cap = new THREE.Group(), x = new THREE.Vector3().crossVectors(UP, z).normalize(); cap.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z)); cap.position.copy(at(-0.5, 0.5, 0.035)); const r = new THREE.Mesh(rim, navy), f = new THREE.Mesh(new THREE.CircleGeometry(0.385, 40), face); r.castShadow = r.receiveShadow = f.receiveShadow = true; f.position.z = 0.068; cap.add(r, f); turret.add(cap); sticker(num, turret, at(-1.42, 0.5, 0.05).toArray(), z.toArray(), [0, 1, 0], 0.66, 0.5); } }
  // the gun: the block it sits in, the tan collar, the dark sleeve with the words on it, the bore
  { const P = new Parts(), m = [[-0.55, 0.3], [0.55, 0.3], [0.55, -0.3], [-0.55, -0.3]]; solid(P, [m.map(([x, y]) => [x, y, 0]), m.map(([x, y]) => [x * 0.98, y, 0.42]), m.map(([x, y]) => [x * 0.62, y * 0.86, 0.95])], TAN, { edge: 0.012 }); for (const s of both) for (const y of [-0.16, 0.16]) P.cyl(0.03, 0.03, 0.03, SHADE, [s * 0.4, y, 0.62, Math.PI / 2, 0, 0], 6); P.box(0.16, 0.16, 0.1, DARK, [0.4, 0.05, 0.66]); put(P, paint, gun);
    const Q = new Parts(), out = Math.PI / 2, tube = (r0, r1, l, z, c) => Q.cyl(r1, r0, l, c, [0, 0, z + l / 2, out, 0, 0], 22); tube(0.3, 0.3, 0.2, 0.86, TAN2); tube(0.275, 0.262, 0.85, 1.02, TAN); tube(0.3, 0.3, 0.07, 1.5, TAN2); tube(0.29, 0.29, 0.08, 1.84, WORN); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832; Q.cyl(0.018, 0.018, 0.03, SHADE, [Math.cos(a) * 0.255, Math.sin(a) * 0.255, 1.92, out, 0, 0], 5); } put(Q, paint, slide);
    const nz = 1, na = 28, r0 = 0.252, r1 = 0.232, z0 = 1.9, z1 = BARREL - 0.2, pos = [], uv = [], nor = [], ix = []; for (let i = 0; i <= nz; i++) for (let k = 0; k <= na; k++) { const a = k / na * 6.2832, r = r0 + (r1 - r0) * i / nz; pos.push(Math.cos(a) * r, Math.sin(a) * r, z0 + (z1 - z0) * i / nz); nor.push(Math.cos(a), Math.sin(a), 0); uv.push(i / nz, k / na); } for (let k = 0; k < na; k++) { const a = k, b = k + na + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const sleeve = std({ map: MARKS.barrel(), roughness: 0.7, metalness: 0.15, envMapIntensity: 0.5 }); mats.push(sleeve); const b = new THREE.Mesh(g, sleeve); b.castShadow = b.receiveShadow = true; slide.add(b);
    const M = new Parts(); M.add(new THREE.LatheGeometry([[0.13, -0.6], [0.13, -0.01], [0.15, 0.01], [0.235, 0.01], [0.25, -0.02], [0.25, -0.2], [0.236, -0.22], [0.236, -0.3]].map(([r, y]) => new THREE.Vector2(r, y)), 26).applyMatrix4(place(0, 0, 0, out, 0, 0)), '#5b4c3a', place(0, 0, BARREL)); M.cyl(0.13, 0.13, 0.02, '#050505', [0, 0, BARREL - 0.55, out, 0, 0], 18); M.box(0.07, 0.07, 0.12, IRON, [0, 0.27, BARREL - 0.1]); const o = put(M, iron, slide); o.material = iron; iron.side = THREE.DoubleSide; }
  // the machine gun on the roof: a post, a box with an eye in it, and the gun beside the box
  { const P = new Parts(); P.cyl(0.2, 0.24, 0.14, TAN2, [0, 0.07, 0], 14); P.cyl(0.13, 0.15, 0.2, TAN, [0, 0.22, 0], 12); P.box(0.36, 0.1, 0.34, TAN2, [0, 0.33, 0]); for (const s of both) P.box(0.05, 0.3, 0.2, TAN, [s * 0.17, 0.46, 0]); put(P, paint, roof); const Q = new Parts(); Q.box(0.3, 0.34, 0.42, TAN, [-0.08, 0.12, 0]); Q.box(0.34, 0.04, 0.46, TAN2, [-0.08, 0.3, 0]); Q.box(0.22, 0.2, 0.04, DARK, [-0.08, 0.13, 0.22]); Q.cyl(0.07, 0.07, 0.05, '#1e3346', [-0.08, 0.15, 0.24, Math.PI / 2, 0, 0], 14); Q.box(0.16, 0.16, 0.3, TAN2, [0.42, -0.06, -0.12]); put(Q, paint, mg);
    const G = new Parts(); G.box(0.13, 0.15, 0.62, '#2b2a29', [0.2, 0.02, 0.05]); G.cyl(0.036, 0.036, 0.5, '#2b2a29', [0.2, 0.03, 0.55, Math.PI / 2, 0, 0], 9); for (let k = 0; k < 6; k++) G.cyl(0.045, 0.045, 0.02, '#1a1918', [0.2, 0.03, 0.42 + k * 0.07, Math.PI / 2, 0, 0], 9); G.cyl(0.022, 0.024, 0.65, '#22201f', [0.2, 0.03, 1.0, Math.PI / 2, 0, 0], 8); G.cyl(0.034, 0.034, 0.12, '#22201f', [0.2, 0.03, 1.32, Math.PI / 2, 0, 0], 8); put(G, iron, mg); }
  // the antennas: they whip about when it does
  const whips = [[0.95, -2.15, 2.3], [-0.6, -2.3, 1.65], [-1.1, -1.95, 0.85]].map(([x, z, l]) => { const P = new Parts(); P.cyl(0.05, 0.06, 0.12, DARK, [0, 0.06, 0], 9); P.cyl(0.022, 0.03, l * 0.3, DARK, [0, 0.1 + l * 0.15, 0], 6); P.cyl(0.009, 0.016, l * 0.7, '#2f2d2a', [0, 0.1 + l * 0.65, 0], 5); P.ball(0.022, DARK, [0, 0.1 + l, 0], 0); const m = put(P, iron, turret, { receive: false }); m.position.set(x, 1.15, z); return { m, p: 0, r: 0, vp: 0, vr: 0, k: 60 + 50 / l }; });
  const bow = new THREE.Mesh(bowGeo(), silk); bow.castShadow = bow.receiveShadow = true; turret.add(bow);
  // lamps
  const lamp = new THREE.MeshBasicMaterial({ color: '#ffd58a', toneMapped: false }), red = new THREE.MeshBasicMaterial({ color: '#ff3420', toneMapped: false }), glows = [];
  { const P = new Parts(), Q = new Parts(), gt = canvasTex(64, 64, (g) => { const s = g.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, 'rgba(255,255,255,.8)'); s.addColorStop(0.3, 'rgba(255,255,255,.25)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); });
    for (const s of both) { P.box(0.34, 0.15, 0.02, '#ffffff', [s * 1.7, 1.62, 4.995]); Q.box(0.4, 0.1, 0.02, '#ffffff', [s * 1.96, 1.76, -5.055]); for (const [x, y, z, c, r] of [[s * 1.7, 1.62, 5.08, '#ffb850', 0.95], [s * 1.96, 1.76, -5.12, '#ff2a14', 0.6]]) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); q.scale.set(r, r * 0.7, 1); q.position.set(x, y, z); glows.push(q); hull.add(q); } } hull.add(P.mesh(lamp, { cast: false, receive: false }), Q.mesh(red, { cast: false, receive: false })); }

  // ---------------------------------------------------------------- what runs on the ground: wheels, sprockets, two belts of links
  const B = belt(), N = Math.round(B.rest / 0.2), pitch = B.rest / N, arms = new THREE.InstancedMesh(armGeo(), paint, 14), tread = new THREE.InstancedMesh(linkGeo(), iron, N * 2), wheels = new THREE.InstancedMesh(wheelGeo(), paint, 16), cogs = new THREE.InstancedMesh(sprocketGeo(), paint, 2); for (const m of [tread, wheels, cogs, arms]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); under.add(m); }
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q4 = new THREE.Quaternion(), PV = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), SM = new THREE.Vector3(0.86, 0.86, 0.86), at = {};
  const FLAT = new Float32Array(7); function roll(d) {
    both.forEach((s, k) => {
      const trav = d.trav?.[k] || FLAT, run = d.run?.[k] || 0, flip = s > 0 ? 0 : Math.PI;
      B.lay(trav); const fit = B.length / B.rest, gone = ((run % B.rest) + B.rest) % B.rest;
      for (let i = 0; i < N; i++) { B.at((i * pitch - gone) * fit, at); E.set(-at.a, 0, 0); M.compose(PV.set(s * TRACK_X, at.y + 0.045, at.z), Q4.setFromEuler(E), ONE); tread.setMatrixAt(k * N + i, M); }
      const spin = run / WHEEL_R * (s > 0 ? 1 : -1); for (let i = 0; i < 7; i++) { E.set(spin + i, flip, 0, 'YXZ'); wheels.setMatrixAt(k * 8 + i, M.compose(PV.set(s * (TRACK_X + 0.02), 0.1 + WHEEL_R + trav[i], WHEEL_Z[i]), Q4.setFromEuler(E), ONE)); const a = Math.asin(clamp((0.1 + WHEEL_R + trav[i] - ARM_Y) / ARM, -0.95, 0.95)); E.set(a, 0, 0, 'XYZ'); arms.setMatrixAt(k * 7 + i, M.compose(PV.set(s * 1.44, ARM_Y, WHEEL_Z[i] + ARM * Math.cos(a)), Q4.setFromEuler(E), ONE)); }
      E.set(spin * 1.15, flip, 0, 'YXZ'); wheels.setMatrixAt(k * 8 + 7, M.compose(PV.set(s * (TRACK_X + 0.02), 0.95, 4.3), Q4.setFromEuler(E), SM)); E.set(spin * 1.1, flip, 0, 'YXZ'); cogs.setMatrixAt(k, M.compose(PV.set(s * TRACK_X, 0.98, -4.28), Q4.setFromEuler(E), ONE));
    }); arms.instanceMatrix.needsUpdate = tread.instanceMatrix.needsUpdate = wheels.instanceMatrix.needsUpdate = cogs.instanceMatrix.needsUpdate = true;
  }
  roll({});

  group.visible = false; let t = 0; const mud = mudcoat(mats.filter((m) => m !== silk), { low: 0.3, high: 3.4, tyres: [iron] }), POINTS = { engine: [0, 2.1, -4.1], mouth: [0, 2.6, -4.0], stack0: [0.6, 1.5, -5.1], stack1: [-0.6, 1.5, -5.1] };
  const tip = new THREE.Vector3(), tail = new THREE.Vector3();
  return {
    group, hull, turret, gun, slide, bow, mats, glows, wheels, tread, length: B.rest,
    setShade(k) { for (const m of mats) { m.userData.c ??= m.color.clone(); m.color.copy(m.userData.c).multiplyScalar(k); if (m.envMap) m.userData.e ??= m.envMapIntensity, m.envMapIntensity = m.userData.e * k; } },
    point(name, v) { return hull.localToWorld(v.set(...(POINTS[name] || POINTS.engine))); },
    // the end of the barrel and the way it points; the same for the machine gun
    muzzle(p, dir) { gun.localToWorld(p.set(0, 0, BARREL)); if (dir) dir.copy(p).sub(gun.localToWorld(tail.set(0, 0, 0))).normalize(); return p; },
    mgMuzzle(p, dir) { mg.localToWorld(p.set(0.2, 0.03, 1.4)); if (dir) dir.copy(p).sub(mg.localToWorld(tail.set(0.2, 0.03, 0))).normalize(); return p; },
    trunnion(p) { return gun.localToWorld(p.set(0, 0, 0)); }, eye(p) { return turret.localToWorld(p.set(-0.2, 1.62, 0.9)); },
    // d: the shared driving state (tankdrive.js): d.trav = how far each road wheel is up or down, d.run = how far each track has gone round. aim: tankgun.js
    update(d, dt, on = true, aim = null) {
      t += dt; mud.set(d.mud || 0); const buzz = on ? 0.0025 + 0.003 * d.revs : 0, jig = (Math.sin(t * 61) + Math.sin(t * 83 + 1)) * buzz * 0.5; group.position.set(d.x, d.y, d.z); group.rotation.set(-d.pitch, d.yaw, d.roll, 'YXZ'); hull.position.y = jig; roll(d);
      if (aim) { turret.rotation.y = aim.yaw; gun.rotation.x = -aim.pitch; slide.position.z = -aim.recoil * 0.55; mg.rotation.x = -aim.mgPitch; mg.position.z = 0.08 - aim.mgKick * 0.05; bow.visible = aim.bow; }
      const k = Math.min(dt, 0.033), ax = clamp(d.longAcc || 0, -20, 20), ar = clamp(d.latAcc || 0, -14, 14), c = aim ? Math.cos(aim.yaw) : 1, s = aim ? Math.sin(aim.yaw) : 0; for (const w of whips) { w.vp += (-w.k * w.p - 1.8 * w.vp - (ax * c + ar * s) * 1.1 + (aim ? aim.jolt * 26 : 0)) * k; w.vr += (-w.k * w.r - 1.8 * w.vr + (ar * c - ax * s) * 1.1) * k; w.p = clamp(w.p + w.vp * k, -0.9, 0.9); w.r = clamp(w.r + w.vr * k, -0.9, 0.9); w.m.rotation.set(w.p, 0, w.r); }
    }, tip,
  };
}
