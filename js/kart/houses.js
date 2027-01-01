// Go-kart test: the houses, and what CAP CRUSHER does to them.
// world.js draws every house whole, as one cheap mesh, and that is all there is until the truck comes near. Then the
// house is swapped for the same house made of loose pieces: squares of wall with the studs inside, windows, doors, the
// ceiling, the roof, and rooms with furniture. It is still one mesh and one draw call. A piece that breaks off is moved by
// writing its corners into that mesh, so what flies about and ends up on the floor is the very wall you hit.
// What stops you is a row of short colliders, one per 1.3 m of wall (a "bay"); each opens when it gives way, and then the
// kart can drive in too. A roof stays up as long as some wall within reach holds it, sags first, and comes down whole
// once enough of the walls are gone.
// A wall never throws you back. How fast you come at it decides how much it takes out of you (loseSlow, loseMedium and
// loseFast in tune.js): crawling, it buckles, tears and lets you grind through; flat out, it bursts.
// What lies about afterwards is solid. Every big piece is a box the truck's wheels climb and its chassis can sit on
// (rubble, below; truckdrive.js does the climbing). It gives way slowly under weight and a spinning wheel. The small bits
// are kicked about, and once they have lain there a while they are swept into low heaps, the oldest first.
import * as THREE from 'three';
import { rideOf } from './tune.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a = 1) => (Math.random() - 0.5) * 2 * a, TH = 0.16;
const PAPER = ['#d9b98f', '#a9c4b4', '#d8a59b', '#b3b7d6', '#e0cf8c', '#c3a9c9'], WOOD = '#b98f5c', PLASTER = '#e9e2d4';
const REACH0 = 3.1;                                         // how far (m) a bit of roof can be from the nearest standing wall

// every collider a house needs, made with the rest of the world's (world.js calls this once per house)
export function planHouse(o, box) {
  const w = o.x1 - o.x0, d = o.z1 - o.z0, n = Math.max(2, Math.round(w / 4.4)), bays = [], runs = [];
  const run = (x0, z0, x1, z1, nx, nz, inner, solid) => { const l = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(l / 1.32)), r = { x0, z0, x1, z1, nx, nz, l, inner, solid, bays: [] }; for (let i = 0; i < k; i++) { const t = (i + 0.5) / k, b = { house: o, run: r, end: i === 0 || i === k - 1, open: false, solid, inner, x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, half: l / k / 2, push: 0, bend: 0 }; r.bays.push(b); bays.push(b); const c = box(b.x - nx * 0.14, b.z - nz * 0.14, nx ? 0.14 : b.half, nx ? b.half : 0.14, 0, 'wall', o.H + 0.3); c.bay = b; } runs.push(r); };
  run(o.x0, o.z1, o.x1, o.z1, 0, 1, false, false); run(o.x0, o.z0, o.x1, o.z0, 0, -1, false, false); run(o.x0, o.z0, o.x0, o.z1, -1, 0, false, false); run(o.x1, o.z0, o.x1, o.z1, 1, 0, false, !!o.solidEnd);
  o.rooms = []; for (let i = 0; i < n; i++) o.rooms.push([o.x0 + w * i / n, o.x0 + w * (i + 1) / n]); for (let i = 1; i < n; i++) run(o.x0 + w * i / n, o.z0 + TH, o.x0 + w * i / n, o.z1 - TH, 1, 0, true, false);
  o.chimney = { x: (o.x0 + o.x1) / 2 - w * 0.2, z: (o.z0 + o.z1) / 2 - d * 0.1 }; o.stack = { house: o, open: false, stack: true, x: o.chimney.x, z: o.chimney.z, push: 0, bend: 0 }; o.stack.run = o.stack; box(o.chimney.x, o.chimney.z, 0.5, 0.5, 0, 'wall', o.H + 3).bay = o.stack; Object.assign(o, { bays, runs, hurt: false, model: null });
}

// ---------------------------------------------------------------- a building in pieces: what they are made with (the garage is made with it too, garage.js)
export function kit() {
  const P = [], N = [], C = [], list = [], col = new THREE.Color(); let cur = null;
  const begin = (kind, more) => { cur = { kind, a: P.length / 3, st: 0, t: 0, rag: Math.random(), ...more }; };
  const end = () => { cur.n = P.length / 3 - cur.a; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = cur.a * 3; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); } Object.assign(cur, { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 }); list.push(cur); const p = cur; cur = null; return p; };
  const quad = (a, b, c, d, n, hex) => { col.set(hex); for (const p of [a, b, c, a, c, d]) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(col.r, col.g, col.b); } };
  const box = (w, h, d, hex, x, y, z) => { const X = w / 2, Y = h / 2, Z = d / 2, a = [x - X, y - Y, z - Z], b = [x + X, y - Y, z - Z], c = [x + X, y + Y, z - Z], e = [x - X, y + Y, z - Z], A = [x - X, y - Y, z + Z], B = [x + X, y - Y, z + Z], D = [x + X, y + Y, z + Z], E = [x - X, y + Y, z + Z];
    quad(A, B, D, E, [0, 0, 1], hex); quad(b, a, e, c, [0, 0, -1], hex); quad(B, b, c, D, [1, 0, 0], hex); quad(a, A, E, e, [-1, 0, 0], hex); quad(E, D, c, e, [0, 1, 0], hex); quad(a, b, B, A, [0, -1, 0], hex); };
  const one = (kind, more, w, h, d, hex, x, y, z) => { begin(kind, more); box(w, h, d, hex, x, y, z); return end(); };
  const tri = (a, b, c, hex) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l); col.set(hex); for (const p of [a, b, c]) { P.push(...p); N.push(...n); C.push(col.r, col.g, col.b); } };
  return { P, N, C, list, begin, end, quad, box, one, tri, done: () => ({ P: new Float32Array(P), N: new Float32Array(N), C: new Float32Array(C), list }) };
}
// ---------------------------------------------------------------- the house in pieces
function pieces(o) {
  const { begin, end, quad, box, one, tri, done } = kit();
  const w = o.x1 - o.x0, d = o.z1 - o.z0, mx = (o.x0 + o.x1) / 2, mz = (o.z0 + o.z1) / 2, H = o.H, wall = o.brick ? '#95574a' : o.wall, paper = (x) => PAPER[(o.rooms.findIndex(([a, b]) => x >= a && x <= b + 0.01) + (o.i || 0) + 6) % 6];

  // ---- the walls: squares about two feet across, brick or board outside, wallpaper inside, studs between
  for (const r of o.runs) {
    const cols = r.bays.length * 2, cw = r.l / cols, dx = (r.x1 - r.x0) / r.l, dz = (r.z1 - r.z0) / r.l, rows = 4, ch = H / rows;
    const at = (s, out) => [r.x0 + dx * s - r.nx * (TH / 2) + r.nx * out, r.z0 + dz * s - r.nz * (TH / 2) + r.nz * out], size = (l, t) => [dx ? l : t, dx ? t : l];
    const square = (i, j) => {
      const s = (i + 0.5) * cw, [x, z] = at(s, 0), [sx, sz] = size(cw, TH), y = (j + 0.5) * ch; box(sx, ch, sz, r.inner ? PLASTER : wall, x, y, z);
      const face = (out, hex, h0, h1, nx, nz) => { const [px, pz] = at(s, out), a = [px - dx * cw / 2, h0, pz - dz * cw / 2], b = [px + dx * cw / 2, h0, pz + dz * cw / 2], c = [b[0], h1, b[2]], e = [a[0], h1, a[2]]; (dx * nz - dz * nx > 0) ? quad(a, b, c, e, [nx, 0, nz], hex) : quad(b, a, e, c, [nx, 0, nz], hex); };
      if (o.brick && !r.inner) for (let q = 0.15; q < H; q += 0.16) if (q > y - ch / 2 && q <= y + ch / 2) face(TH / 2 + 0.005, '#7f493c', q - 0.006, q + 0.006, r.nx, r.nz);
      if (r.nz && o.ours && !r.inner) for (const q of flakes(o)) { if (q.front !== r.nz > 0) continue; const u0 = Math.max(q.s0, x - cw / 2), u1 = Math.min(q.s1, x + cw / 2), v0 = Math.max(q.y0, y - ch / 2), v1 = Math.min(q.y1, y + ch / 2); if (u1 - u0 < 0.01 || v1 - v0 < 0.01) continue; const zz = z + r.nz * (TH / 2 + 0.018), A0 = [u0, v0, zz], B0 = [u1, v0, zz], C0 = [u1, v1, zz], D0 = [u0, v1, zz]; r.nz > 0 ? quad(A0, B0, C0, D0, [0, 0, 1], q.hex) : quad(B0, A0, D0, C0, [0, 0, -1], q.hex); }
      face(-TH / 2 - 0.004, paper(x - r.nx * 0.3), y - ch / 2, y + ch / 2, -r.nx, -r.nz); if (r.inner) face(TH / 2 + 0.004, paper(x + r.nx * 0.3), y - ch / 2, y + ch / 2, r.nx, r.nz);
    };
    for (let i = 0; i < cols; i++) {
      const bay = r.bays[i >> 1], brick = !!o.brick && !r.inner;
      // half of the wall comes away in slabs of four squares, the rest square by square; loose bricks and lumps of plaster are inside it, out of sight
      if (i % 2 === 0) for (const j of [0, 2]) { if (Math.random() < 0.55) { begin('wall', { bay, low: j === 0, brick }); for (const u of [0, 1]) for (const v of [0, 1]) square(i + u, j + v); end(); } else for (const u of [0, 1]) for (const v of [0, 1]) { begin('wall', { bay, low: j === 0, brick }); square(i + u, j + v); end(); } }
      if (i % 2 === 0) for (let q = 0; q < (r.inner ? 2 : brick ? 5 : 3); q++) { const [x, z] = at((i + 0.3 + Math.random() * 1.4) * cw, 0), hard = brick && q < 4, [a, b] = size(hard ? 0.25 : 0.22 + Math.random() * 0.2, hard ? 0.11 : 0.07); one('bit', { bay, small: true, brick: hard }, a, hard ? 0.09 : 0.16 + Math.random() * 0.16, b, hard ? '#95574a' : q % 2 ? PLASTER : wall, x, 0.4 + Math.random() * (H - 0.8), z); }
      if (i % 2 === 0) { const [ux, uz] = at(i * cw + 0.05, 0), [a, b] = size(0.09, 0.1); one('stud', { bay }, a + 0.02, H - 0.02, b + 0.02, WOOD, ux, H / 2, uz); }
      if (!r.inner && i % 2 === 0) { const [fx, fz] = at((i + 1) * cw, 0), [a, b] = size(cw * 2, TH + 0.05); one('base', { bay }, a + 0.02, 0.245, b, '#8f8a84', fx, 0.1225, fz); }
    }
  }
  // ---- windows, doors, the garage door
  for (const [s, f, W, door] of [[o.side, o.side > 0 ? o.z1 : o.z0, o.windows, o.door], [-o.side, o.side > 0 ? o.z0 : o.z1, o.back || [], o.backDoor]]) {
    for (const x of W) { begin('window', { glass: true }); windowBoxes(box, o, x, f, s, s === o.side); end(); }
    if (door !== undefined) { begin('door', {}); doorBoxes(box, door, f, s, s !== o.side && o.brick); end(); }
  }
  if (o.garage) { const f = o.side > 0 ? o.z1 : o.z0, s = o.side; for (let k = 0; k < 4; k++) { begin('door', { tin: true }); box(3, 0.55, 0.1, '#f3f1ea', o.garage, 0.275 + k * 0.55, f + s * 0.05); if (k) box(3, 0.03, 0.12, '#cfcbc0', o.garage, k * 0.55 - 0.02, f + s * 0.06); end(); } }
  // ---- the ceiling and the roof, on one grid
  const W2 = w / 2 + 0.35, D2 = d / 2 + 0.35, RH = Math.min(3, d * 0.38), nx = Math.round(W2 * 2 / 1.4), nz = Math.round(D2 * 2 / 1.45), base = H + 0.08;
  const F = [(x, z) => (D2 - (z - mz)) / D2, (x, z) => (D2 + (z - mz)) / D2, (x, z) => (W2 - (x - mx)) / D2, (x, z) => (W2 + (x - mx)) / D2], G = [[0, 1 / D2], [0, -1 / D2], [1 / D2, 0], [-1 / D2, 0]], y = (i, x, z) => base + Math.max(0, F[i](x, z)) * RH;
  const cut = (poly, f) => { const out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = f(p), b = f(q); if (a >= -1e-9) out.push(p); if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return out; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x0 = mx - W2 + W2 * 2 * i / nx, x1 = mx - W2 + W2 * 2 * (i + 1) / nx, z0 = mz - D2 + D2 * 2 * j / nz, z1 = mz - D2 + D2 * 2 * (j + 1) / nz, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, stack = Math.abs(cx - o.chimney.x) < 0.75 && Math.abs(cz - o.chimney.z) < 0.75;
    one('ceil', { loft: true, keep: stack }, x1 - x0, 0.14, z1 - z0, '#f1eee6', cx, H + 0.02, cz);
    begin('roof', { loft: true, keep: stack }); const low = (p) => [p[0], Math.max(base, p[1] - 0.12), p[2]];
    for (let k = 0; k < 4; k++) { let poly = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]; for (let q = 0; q < 4; q++) if (q !== k) poly = cut(poly, (p) => F[q](p[0], p[1]) - F[k](p[0], p[1]) + (q < k ? -1e-7 : 0)); if (poly.length < 3) continue; const v = poly.map((p) => [p[0], y(k, p[0], p[1]), p[1]]); for (let q = 1; q < v.length - 1; q++) { tri(v[0], v[q], v[q + 1], o.roof); tri(low(v[0]), low(v[q + 1]), low(v[q]), '#a07a4c'); }
      v.forEach((p, q) => { const r = v[(q + 1) % v.length], edge = (Math.abs(p[0] - r[0]) < 1e-6 && (Math.abs(p[0] - x0) < 1e-6 || Math.abs(p[0] - x1) < 1e-6)) || (Math.abs(p[2] - r[2]) < 1e-6 && (Math.abs(p[2] - z0) < 1e-6 || Math.abs(p[2] - z1) < 1e-6)); if (edge) { tri(p, low(p), low(r), '#8a6a42'); tri(p, low(r), r, '#8a6a42'); } }); }
    end();
  }
  { let open = false; const add = (...q) => { if (!open) { begin('beam', { loft: true, tin: true }); open = true; } box(...q); }; gutter(o, add, () => { if (open) { end(); open = false; } }); }
  // ---- beams across, up in the loft: nobody sees them until they are in the way
  for (let x = o.x0 + 1; x < o.x1 - 0.6; x += 2.1) for (const s of [-1, 1]) one('beam', { loft: true }, 0.2, 0.24, d / 2 - 0.3, '#a67c49', x, H + 0.2, mz + s * d / 4);
  // ---- what never moves: the floor
  begin('fixed', { fixed: true }); box(w - 0.3, 0.05, d - 0.3, '#a9825a', mx, 0.03, mz); for (let x = o.x0 + 0.6; x < o.x1 - 0.3; x += 0.6) box(0.02, 0.052, d - 0.3, '#8c6942', x, 0.031, mz); end();
  // ---- the chimney, in blocks, all the way down to its fireplace
  const br = o.brick ? '#9c4634' : '#8b7f76', { x: hx, z: hz } = o.chimney; const top = H + 3.25, nb = 7; for (let i = 0; i < nb; i++) { begin('stack', { bay: o.stack, low: i < 2, order: i, brick: true }); box(0.9, top / nb, 0.9, br, hx, (i + 0.5) * top / nb, hz); if (i === 0) box(0.6, 0.6, 0.02, '#1c1613', hx, 0.42, hz + o.side * 0.455); if (i === 1) box(1.1, 0.1, 0.3, '#f1eee6', hx, 1.2, hz + o.side * 0.52); end(); }
  for (let i = 0; i < 26; i++) one('bit', { bay: o.stack, small: true, brick: true }, 0.26, 0.1, 0.13, br, hx + rnd(0.28), 0.4 + Math.random() * 2.6, hz + rnd(0.28));
  // ---- the heaps small bits are swept into: under the floor until they are wanted
  for (let i = 0; i < 14; i++) { begin('pile', { fixed: true, pile: true, n: 0 }); const ring = [], hue = ['#b9ab95', '#a08b70', o.brick ? '#9a6a5a' : '#c9beaa']; for (let q = 0; q < 9; q++) { const a = q / 9 * 6.283, r = 0.85 + Math.random() * 0.3; ring.push([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a + 0.3) * r * 0.55, 0.6 + Math.random() * 0.25, Math.sin(a + 0.3) * r * 0.55]); } const tip = [rnd(0.15), 1, rnd(0.15)], put = (p) => [mx + p[0], p[1] - 9, mz + p[2]]; for (let q = 0; q < 9; q++) { const a = put(ring[q * 2]), b = put(ring[q * 2 + 1]), c = put(ring[(q * 2 + 2) % 18]), e = put(ring[(q * 2 + 3) % 18]); tri(a, b, c, hue[q % 3]); tri(c, b, e, hue[(q + 1) % 3]); tri(b, put(tip), e, hue[(q + 2) % 3]); } end(); }
  // ---- the rooms
  o.rooms.forEach(([a, b], i) => { const c = (a + b) / 2, k = (i + (o.i || 0)) % 4, f = o.side, L = (kind, x, z, draw, more) => { begin('thing', { name: kind, ...more }); draw(x, z); end(); };
    if (k === 0) { L('sofa', c - 0.6, mz + f * 1.6, (x, z) => { box(2, 0.42, 0.85, '#b5473c', x, 0.3, z); box(2, 0.55, 0.25, '#a33b31', x, 0.72, z + f * 0.35); for (const s of [-1, 1]) box(0.22, 0.62, 0.85, '#a33b31', x + s * 1.02, 0.4, z); }); L('tv', c - 0.6, mz - f * 1.5, (x, z) => { box(1.3, 0.5, 0.45, '#7a5432', x, 0.3, z); box(1.05, 0.8, 0.5, '#2b2521', x, 0.96, z); box(0.8, 0.58, 0.02, '#7fa8b5', x, 0.98, z + f * 0.26); }); L('lamp', c + 1.2, mz + f * 2.1, (x, z) => { box(0.3, 0.06, 0.3, '#4b4038', x, 0.08, z); box(0.05, 1.4, 0.05, '#4b4038', x, 0.8, z); box(0.46, 0.36, 0.46, '#f3d98c', x, 1.6, z); }); }
    if (k === 1) { L('toilet', c + 0.9, mz - f * 1.6, (x, z) => { box(0.42, 0.42, 0.62, '#fbfaf5', x, 0.26, z); box(0.5, 0.07, 0.7, '#ffffff', x, 0.5, z); box(0.52, 0.55, 0.22, '#fbfaf5', x, 0.72, z - f * 0.36); box(0.1, 0.05, 0.04, '#c9cdd0', x + 0.18, 0.9, z - f * 0.24); }, { upright: true }); L('tub', c - 0.9, mz - f * 1.6, (x, z) => { box(1.7, 0.12, 0.8, '#f3f6f6', x, 0.14, z); for (const s of [-1, 1]) { box(1.7, 0.55, 0.1, '#f3f6f6', x, 0.38, z + s * 0.38); box(0.1, 0.55, 0.8, '#f3f6f6', x + s * 0.83, 0.38, z); } }); L('fridge', c + 1.2, mz + f * 1.9, (x, z) => { box(0.85, 1.75, 0.75, '#f0efe8', x, 0.93, z); box(0.86, 0.03, 0.76, '#b9b7ae', x, 1.25, z); box(0.05, 0.5, 0.06, '#9aa0a4', x - 0.32, 1.0, z - f * 0.4); }, { tin: true }); L('counter', c - 0.8, mz + f * 2.0, (x, z) => { box(1.9, 0.86, 0.65, '#8fb0a0', x, 0.48, z); box(2, 0.06, 0.72, '#efe8d8', x, 0.94, z); }); }
    if (k === 2) { L('bed', c, mz - f * 1.4, (x, z) => { box(1.7, 0.35, 2.1, '#7a5432', x, 0.25, z); box(1.6, 0.25, 2.0, '#f4f1ea', x, 0.52, z); box(1.64, 0.1, 1.3, '#4f79b8', x, 0.65, z + f * 0.35); box(1.7, 1.0, 0.1, '#6a4527', x, 0.6, z - f * 1.05); }); L('dresser', c + 0.7, mz + f * 2.0, (x, z) => { box(1.3, 0.95, 0.5, '#946a3e', x, 0.52, z); for (const q of [0.35, 0.65]) box(1.1, 0.03, 0.52, '#5f4025', x, q, z); }); }
    if (k === 3) { L('table', c, mz + f * 1.2, (x, z) => { box(1.7, 0.07, 1, '#a87442', x, 0.78, z); for (const s of [-1, 1]) for (const q of [-1, 1]) box(0.08, 0.72, 0.08, '#8a5c32', x + s * 0.75, 0.4, z + q * 0.4); }); for (const s of [-1, 1]) L('chair', c + s * 1.2, mz + f * 1.2, (x, z) => { box(0.45, 0.06, 0.45, '#c08a50', x, 0.48, z); box(0.06, 0.95, 0.45, '#a87442', x + s * 0.2, 0.5, z); for (const q of [-1, 1]) box(0.05, 0.45, 0.05, '#a87442', x - s * 0.18, 0.25, z + q * 0.18); }); L('shelf', c, mz - f * 2.2, (x, z) => { box(1.6, 1.9, 0.35, '#7a5432', x, 1.0, z); for (let q = 0; q < 3; q++) for (let v = 0; v < 7; v++) box(0.12, 0.36, 0.05, ['#c43a2c', '#e8a11c', '#3a6fc0', '#efe8d8', '#5d8a2c'][(q * 3 + v) % 5], x - 0.6 + v * 0.2, 0.45 + q * 0.55, z + f * 0.19); }); }
  });
  return done();
}
// our house has been painted once. What is left of the paint: strips a brick high, the same every time, more of it up under the eaves
export function flakes(o) {
  if (!o.ours || !o.brick) return []; if (o.paint) return o.paint; const l = o.paint = [], h = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (h(i, j) * (1 - s) + h(i + 1, j) * s) * (1 - t) + (h(i, j + 1) * (1 - s) + h(i + 1, j + 1) * s) * t; };
  for (const front of [true, false]) for (let k = 0; k < 17; k++) { const y0 = 0.262 + k * 0.16 - 0.04, y1 = Math.min(o.H - 0.02, y0 + 0.152); let s0 = null; for (let x = o.x0 + 0.02; ; x += 0.19) { const end = x > o.x1 - 0.2, on = !end && noise(x * 0.42 + (front ? 0 : 50), k * 0.3) * 0.68 + noise(x * 1.5, k * 0.75 + 9) * 0.32 + k * 0.011 > 0.47 + h(x, k) * 0.05; if (on && s0 === null) s0 = x; if (!on && s0 !== null) { l.push({ s0, s1: x, y0, y1, front, hex: h(k, s0) < 0.5 ? '#ddd5bd' : '#d5ccb2' }); s0 = null; } if (end) break; } }
  return l;
}
// and its gutter, which let go at one end. each() = after every couple of metres of it
export function gutter(o, box, each = () => {}) {
  if (!o.ours || !o.brick) return; const z = o.z1 + 0.42, n = 118, a = o.x0 - 0.3, L = o.x1 - 0.25 - a, sag = (u) => (u < 0.52 ? 0.02 * Math.sin(u * 30) : 0.34 * Math.sin((u - 0.52) / 0.26 * Math.PI) * (u < 0.78 ? 1 : 0) + (u >= 0.78 ? 1.15 * ((u - 0.78) / 0.22) ** 1.7 : 0));
  for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, x = a + L * u, y = o.H + 0.02 - sag(u), out = z + (u > 0.78 ? (u - 0.78) * 1.3 : 0); box(L / n + 0.02, 0.05, 0.16, '#cfcabb', x, y - 0.05, out); box(L / n + 0.02, 0.13, 0.03, k % 9 === 4 ? '#8a6a4a' : '#e4dfd0', x, y, out + 0.08); if (k % 8 === 7 || k === n - 1) each(); }
  for (const [y, dx] of [[2.45, 0], [1.85, 0.02], [1.25, 0.07]]) box(0.11, 0.62, 0.11, '#d8d3c4', o.x0 + 0.2 + dx, y, o.z1 + 0.12); each(); box(1.3, 0.11, 0.11, '#d8d3c4', o.x0 + 1.1, 0.09, o.z1 + 1.05); each();
}
// the parts world.js's own whole house uses too, so the swap cannot be seen
export function windowBoxes(box, o, x, f, s, shutters) { const y = o.H * 0.55; box(1.35, 1.15, 0.08, '#f4f1ea', x, y, f + s * 0.03); box(1.15, 0.95, 0.1, '#3a5168', x, y, f + s * 0.05); box(0.05, 0.95, 0.12, '#f4f1ea', x, y, f + s * 0.06); if (shutters) for (const q of [-0.85, 0.85]) if (o.ours && x === o.windows[1] && q > 0) box(0.34, 1.2, 0.08, '#2b3a5c', x + 1.05, 0.62, f + s * 0.16); else box(0.34, 1.2, 0.08, '#2b3a5c', x + q, y, f + s * 0.05); }
export function doorBoxes(box, x, f, s, slider) { if (slider) { box(2.2, 2.15, 0.08, '#f4f1ea', x, 1.08, f + s * 0.03); for (const q of [-0.5, 0.5]) box(0.9, 1.95, 0.1, '#3a5168', x + q, 1.05, f + s * 0.05); return; } box(1.0, 2.1, 0.1, '#f6f3ec', x, 1.05, f + s * 0.04); box(0.4, 0.5, 0.12, '#3a5168', x, 1.55, f + s * 0.05); }

// ---------------------------------------------------------------- breaking them
// More than one can drive about in here: d is whoever is at it just now (use() changes it, and swaps in the wall they are part
// way through and the rubble round them), `you` is always you. on.as(who, what) does a thing in somebody's name.
export function buildHouses(scene, list, { T, d: you, mat, phone, on }) {
  let d = you, all = [you]; const kept = new Map(), use = (v) => { if (v === d) return; kept.set(d, { X, by, clock }); const k = kept.get(v) || { X: null, by: [], clock: 0 }; d = v; X = k.X; by = k.by; clock = k.clock; }, clearOf = (x, z, m) => all.every((v) => Math.hypot(x - v.x, z - v.z) > m);
  const Q = new THREE.Quaternion(), A = new THREE.Vector3(), UP = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], Y = UP[1], BITS = phone ? 45 : 130, MOST = phone ? 150 : 320, SOLID0 = phone ? 190 : 340, CELL = 0.4; let FLYING = MOST, SOLID = SOLID0;          // (how many at once: MOST LOOSE PIECES in the panel turns both)
  let time = 0, thump = 0, bonk = 0;
  const near = (o, m, v = d) => v.x > o.x0 - m && v.x < o.x1 + m && v.z > o.z0 - m && v.z < o.z1 + m, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  function make(o) {
    if (o.model) return; const m = (o.pieces || pieces)(o), g = new THREE.BufferGeometry(), attr = (n, a) => { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
    m.pos = attr('position', m.P.slice()); m.nor = attr('normal', m.N.slice()); attr('color', m.C); g.boundingSphere = new THREE.Sphere(new THREE.Vector3((o.x0 + o.x1) / 2, o.H * 0.7, (o.z0 + o.z1) / 2), Math.hypot(o.x1 - o.x0, o.z1 - o.z0) / 2 + 14); m.mesh = new THREE.Mesh(g, mat); m.mesh.castShadow = m.mesh.receiveShadow = true; scene.add(m.mesh); m.check = 0; m.roofs = m.list.filter((p) => p.kind === 'ceil').length; o.model = m; o.mesh.visible = false;
    m.lofts = m.list.filter((p) => p.loft); for (const b of [...o.bays, o.stack]) b.list = []; for (const p of m.list) { p.q = new THREE.Quaternion(); p.mass = clamp(p.hx * p.hy * p.hz * 9, 0.05, 3); p.bay?.list.push(p); } m.outer = o.bays.filter((b) => !b.inner && !b.solid); m.piles = m.list.filter((p) => p.pile);
    m.wins = m.list.filter((p) => p.kind === 'window' || p.kind === 'door'); m.x0 = o.x0 - 8; m.z0 = o.z0 - 8; m.w = Math.ceil((o.x1 - o.x0 + 16) / CELL); m.h = Math.ceil((o.z1 - o.z0 + 16) / CELL); m.F = new Float32Array(m.w * m.h); clear(m); dress(o);
  }
  const clear = (m) => { m.live = []; m.solid = []; m.bits = []; m.sag = []; m.fall = []; m.dirty = m.stale = false; m.staleAt = 0; m.a0 = 1e9; m.a1 = -1; m.F.fill(0); };

  // put a piece where it says it is: p.x, y, z and its turn p.q
  function write(M, p, sx = 1, sy = 1) {
    const { P, N, pos, nor } = M, { x: qx, y: qy, z: qz, w: qw } = p.q, x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2;
    const m0 = 1 - yy - zz, m1 = xy - wz, m2 = xz + wy, m3 = xy + wz, m4 = 1 - xx - zz, m5 = yz - wx, m6 = xz - wy, m7 = yz + wx, m8 = 1 - xx - yy, X = pos.array, R = nor.array;
    for (let j = p.a * 3, e = (p.a + p.n) * 3; j < e; j += 3) { const x = (P[j] - p.cx) * sx, y = (P[j + 1] - p.cy) * sy, z = (P[j + 2] - p.cz) * sx, u = N[j], v = N[j + 1], w = N[j + 2]; X[j] = p.x + m0 * x + m1 * y + m2 * z; X[j + 1] = p.y + m3 * x + m4 * y + m5 * z; X[j + 2] = p.z + m6 * x + m7 * y + m8 * z; R[j] = m0 * u + m1 * v + m2 * w; R[j + 1] = m3 * u + m4 * v + m5 * w; R[j + 2] = m6 * u + m7 * v + m8 * w; }
    M.a0 = Math.min(M.a0, p.a); M.a1 = Math.max(M.a1, p.a + p.n);
  }
  const flush = (M) => { if (M.a1 < 0) return; for (const b of [M.pos, M.nor]) { let s = M.a0 * 3, e = M.a1 * 3; for (const r of b.updateRanges) { s = Math.min(s, r.start); e = Math.max(e, r.start + r.count); } b.clearUpdateRanges(); b.addUpdateRange(s, e - s); b.needsUpdate = true; } M.a0 = 1e9; M.a1 = -1; };          // (what moved while nobody was looking is still owed: three.js clears the ranges when it has drawn them)
  const place = (p) => { if (!p.set) { p.set = true; p.x = p.cx; p.y = p.cy; p.z = p.cz; p.q.identity(); } return p; };
  const hide = (M, p) => { place(p); p.st = 4; p.solid = false; p.y = -6; write(M, p, 0, 0); };

  // a building with more than one set of parts (the garage: its door whole, and what is left of it): only the ones it has now are there
  const dress = (o) => { const M = o.model; if (!o.shows || !M) return; for (const p of M.list) if (p.when && !o.shows(p)) hide(M, p); flush(M); };
  // the same while the rest of it stays as it is, knocked about or not: only the parts that which() says
  const wear = (o, which) => { const M = o.model; if (!o.shows || !M) return; for (const p of M.list) { if (!which(p)) continue; if (!o.shows(p)) { if (p.st !== 4) hide(M, p); } else if (p.st === 4) { p.st = 0; p.set = p.solid = false; place(p); write(M, p); } } flush(M); };
  // show some of them after all, and let them fly: fn says how fast, or false for not this one
  function let2(o, which, fn, spin = 7) { make(o); const M = o.model; for (const p of M.list) { if (!which(p)) continue; p.st = p.set = 0; const v = fn(p); if (v) { p.st = 0; loose(o, p, v[0], v[1], v[2], v[3] ?? spin); } else { place(p); p.st = 0; p.solid = false; p.x = p.cx; p.y = p.cy; p.z = p.cz; p.q.identity(); write(M, p); } } M.dirty = false; }

  // a piece comes loose: from now on it has a place, a turn and a speed of its own
  function loose(o, p, vx, vy, vz, spin) {
    const M = o.model; place(p); if (p.st === 0 && p.kind === 'ceil') o.gone = (o.gone || 0) + 1; if (p.small && M.live.length > FLYING) { hide(M, p); return; } if (p.solid) { p.solid = false; M.stale = true; }
    if (p.st !== 1 && p.st !== 3) M.live.push(p); Object.assign(p, { st: 1, t: 0, vx, vy, vz, wx: rnd(spin), wy: rnd(spin * 0.6), wz: rnd(spin), fall: 0, slid: 0 }); o.hurt = true;
  }
  const hit = (o, p, k = 1) => { const m = Math.max(0.6, Math.min(3, p.hx * p.hy * p.hz * 30)), v = (0.45 + Math.random() * 0.75) * k / Math.sqrt(m) * 1.1, sx = p.cx - d.x, sz = p.cz - d.z, l = Math.hypot(sx, sz) || 1, out = 1 + Math.random() * 2.2; o.by = d; loose(o, p, d.vx * v + sx / l * out, 1 + Math.random() * 3.4 + d.speed * 0.1, d.vz * v + sz / l * out, 7); };

  // ---------------------------------------------------------------- the truck against a wall
  // One wall is one "crossing": it takes a share of the speed you came with, spread over the couple of metres it takes to get
  // through. X = the crossing going on now.
  let X = null, clock = 0, body = null; const LONG = 1.9;
  function share(v, b, boost) { const C = rideOf(body), a = v < 9 ? C.loseSlow + (C.loseMedium - C.loseSlow) * sst(3, 9, v) : C.loseMedium + (C.loseFast - C.loseMedium) * sst(10, 16, v), l = a + (Math.min(a, C.loseFast) - a) * boost; return clamp((b.stack ? Math.max(0.3, l * 1.4) : l * (b.inner ? 0.4 : 1)) / T.truck.wreck, 0, 0.92); }
  // the truck pushes on one bay of a wall. true = houses.js deals with it (it never throws you back); false = it is as hard as rock
  function breach(b, h, s) {
    const o = b.house, k = s.tank ? T.tank.houses : rideOf(s).wreck; if (o.rising) return true; if (s.plow && b.open) return true; if (b.solid && !s.plow || k <= 0) return false; if (b.open) return true; if (shut(o, s)) return false;
    if (s.plow && -(s.vx * h.nx + s.vz * h.nz) > 0.1) { make(o); o.by = s; carved(o, b, s.plow, 0.3); return true; }          // (the side of the truck, turning, with a blade that wide on the front: the wall is as good as gone)
             // (rising: it is putting itself together round you. hard: you are here to put them back: putback.js)
    if (!o.model) make(o); const vn = -(s.vx * h.nx + s.vz * h.nz); body = s;
    // (sixty tons: it does not so much burst a wall as not notice it. Turning on the spot counts too)
    if (s.tank) { const v = Math.max(vn, Math.abs(s.w) * 3.4); if (v < 0.2) return true; o.by = s; o.hurt = true; if (!X || X.run !== b.run) X = { run: b.run, v0: Math.max(s.speed, vn), d: 0, slow: 0, nx: h.nx, nz: h.nz }; X.until = clock + 0.3; X.lose = Math.max(X.lose || 0, Math.min(0.5, (b.stack ? 0.14 : b.inner ? 0.03 : 0.08) / Math.max(0.3, T.tank.weight))); give(o, b, s, Math.max(6.2, X.v0 * 1.3), v); return true; }
    if (vn <= 0) return true; o.by = s; const boost = s.boost > 0.5 ? 1 : 0;
    if (!X || X.run !== b.run) X = { run: b.run, v0: Math.max(s.speed, vn), d: 0, slow: 0, lose: 0, nx: h.nx, nz: h.nz }; X.until = clock + 0.3; X.lose = Math.max(X.lose, Math.min(0.92, share(X.v0, b, boost) * (b.end && !b.inner ? 1.25 : 1)));
    const need = (b.stack ? 0.7 : b.inner ? 0.4 : 0.62) * (1 - sst(4, 14, X.v0 + boost * 9)) / Math.sqrt(k); o.hurt = true;
    if (h.depth > b.push) { const was = b.push; b.push = h.depth; if (b.push < need) { bend(o, b, b.push, h); for (const q of o.bays) if (q !== b && q.run === b.run && !q.open && Math.hypot(q.x - b.x, q.z - b.z) < 1.5) bend(o, q, b.push * 0.4, h); if (Math.floor(was / 0.11) !== Math.floor(b.push / 0.11)) on.crack(clamp(0.35 + b.push), b.x, b.z, !!o.brick && !b.inner || !!b.stack); } }
    if (b.push < need) { X.slow = clock + 0.1; return true; }
    give(o, b, s, X.v0 + boost * 6, vn); return true;
  }
  // a wall leaning in where it is pushed, cracks and all, before it goes
  function bend(o, b, by, h) {
    if (by <= b.bend) return; b.bend = by; const M = o.model, r = b.run, x = r.nx || 0, z = r.nz || 0, side = b.stack ? 0 : h.nx * x + h.nz * z > 0 ? -1 : 1, dx = b.stack ? -h.nx : x * side, dz = b.stack ? -h.nz : z * side;
    for (const p of b.list) { if (p.st) continue; place(p); const y = p.cy, low = y < 1.2, f = low ? 0.3 + 0.7 * y / 1.2 : 1 - 0.8 * (y - 1.2) / Math.max(0.5, o.H - 1.2), n = by * Math.max(0, f) * (0.75 + p.rag * 0.5), t = by * (low ? 0.55 : -0.5) * (0.6 + p.rag * 0.9); p.x = p.cx + dx * n; p.z = p.cz + dz * n; p.q.setFromAxisAngle(A.set(dz, 0, -dx), t); if (p.kind === 'wall') p.q.multiply(Q.setFromAxisAngle(A.set(dx, 0, dz), (p.rag - 0.5) * by * 0.5)); write(M, p); }
    if (by > 0.12) for (const p of M.wins) if (!p.st && Math.hypot(p.cx - b.x, p.cz - b.z) < 0.8 + p.hx * 0.3) { loose(o, p, dx * 1.5 + rnd(0.6), 0.5, dz * 1.5 + rnd(0.6), 3); if (p.glass) on.glass(p.cx, p.cy, p.cz, dx, dz); }
  }
  // and then it goes: a slow one tears and topples in front of you, a fast one bursts
  function give(o, b, s, v, vn) {
    b.open = true; const M = o.model, e = sst(3, 15, v), slow = v < 5, inside = s.x > o.x0 + 0.5 && s.x < o.x1 - 0.5 && s.z > o.z0 + 0.5 && s.z < o.z1 - 0.5; let glass = false; const l = Math.max(0.1, s.speed), fx = s.vx / l, fz = s.vz / l;
    const burst = (p, k) => { if (slow) { const u = 0.5 + Math.random() * 0.9; loose(o, p, fx * u * (0.5 + p.cy * 0.7) + rnd(0.5), 0.3 + Math.random() * 0.8, fz * u * (0.5 + p.cy * 0.7) + rnd(0.5), 2.2); } else { hit(o, p, k * (0.55 + 0.55 * e)); if (e > 0.6) { p.vx += rnd(5 * e); p.vz += rnd(5 * e); p.vy += Math.random() * 3.5 * e; } } };
    for (const p of b.list) { if (p.st) continue; if (b.stack) { if (p.small || p.order < 4) burst(p, 1.2); else later(M, p, 0.05 + p.order * 0.06); continue; } if (p.cy - p.hy < s.y + 3.4 && Math.random() < (slow ? 0.86 : 0.95)) burst(p, 1); }
    for (const p of M.wins) if (!p.st && Math.hypot(p.cx - b.x, p.cz - b.z) < 0.85 + p.hx * 0.35) { burst(p, 0.9); glass ||= p.glass; }
    if (!b.stack) for (const p of M.list) if (p.st === 0 && p.kind === 'wall' && !p.low && p.bay && !p.bay.solid && p.rag < 0.3 + 0.25 * e && Math.hypot(p.cx - b.x, p.cz - b.z) < 1.15) burst(p, 0.5);          // (a ragged edge)
    if (s.tank) { if (!b.inner) { s.pv += 0.1 + rnd(0.05); s.rv += rnd(0.12); } } else if (!b.inner && !s.plow) s.pv += 0.1 + 0.42 * Math.sin(Math.PI * clamp(e * 0.9 + 0.08)) + rnd(0.08); if (!s.tank) s.rv += rnd(b.inner ? 0.1 : 0.28);                                   // (the nose goes up over what it knocks down)
    on.wall({ house: o, x: b.x, z: b.z, v: Math.max(2, vn), e, slow, inner: b.inner, brick: (!!o.brick && !b.inner) || !!b.stack, glass, vx: s.vx, vz: s.vz }); M.dirty = true;
    entered(o, b, inside);
  }
  const entered = (o, b, inside) => { if (b.inner || b.stack) return; if (!o.said) { o.said = 1; on.house(o, 'in'); } else if (inside && o.said === 1 && o.enter && Math.hypot(b.x - o.enter.x, b.z - o.enter.z) > 5) { o.said = 2; on.house(o, 'through'); } if (!inside) o.enter = { x: b.x, z: b.z }; };

  // ---------------------------------------------------------------- the plow (carve.js): five meters of steel, and nothing stops it
  // c = the blade: where the truck is and which way it faces, how far to each side it goes (half), how far ahead its edge is (front, wing), what heights it covers
  // (lo, hi), how fast it is going (v) and how hard it hits (e, 0 to 1). A wall it has reached leans in exactly as far as the blade has pushed, which at a walk is half a
  // meter of groaning and at any speed is nothing at all; then that stretch goes, and only that stretch. What was above it has nothing under it any more (hold)
  const lane = (c, x, z) => { const dx = x - c.x, dz = z - c.z; c.lx = dx * c.cos - dz * c.sin; c.lz = dx * c.sin + dz * c.cos; return c.lx; };
  function carved(o, b, c, e) {
    b.open = true; o.hurt = true; const M = o.model; let glass = false; const burst = (p, k) => { lane(c, p.cx, p.cz); const q = c.v * (0.7 + Math.random() * 0.75) * k + 1.2 + 2.5 * e, w = clamp(c.lx, -3, 3) * (0.5 + 1.3 * e) + rnd(0.6 + 2.4 * e); loose(o, p, c.sin * q + c.cos * w, 0.4 + Math.random() * (1 + 4.2 * e), c.cos * q - c.sin * w, 2.2 + 6 * e); };
    for (const p of b.list) {
      if (p.st) continue; if (b.stack) { if (p.small || p.order < 4) burst(p, 1); else later(M, p, 0.05 + p.order * 0.06); continue; }
      const y0 = p.cy - p.hy, y1 = p.cy + p.hy; if (y1 < c.lo + 0.1) continue;          // (raised, it goes over what is under it: the truck's bumper sees to that)
      if (y0 < c.hi - 0.5 || (y0 < c.hi + 0.1 && Math.random() < 0.3 + 0.6 * e)) burst(p, 1); else if (Math.abs(lane(c, p.cx, p.cz)) > 2.15 && p.rag < 0.3) continue; else later(M, p, 0.04 + (0.1 + 0.3 * (1 - e)) * p.rag);          // (and what is left hanging at the sides)
    }
    for (const p of M.wins) if (!p.st && Math.hypot(p.cx - b.x, p.cz - b.z) < 0.85 + p.hx * 0.35) { burst(p, 0.9); glass ||= p.glass; }
    if (!b.stack) for (const p of M.list) if (p.st === 0 && p.kind === 'wall' && !p.low && p.bay && !p.bay.open && p.rag < 0.12 + 0.2 * e && Math.hypot(p.cx - b.x, p.cz - b.z) < 1.15) later(M, p, Math.random() * 0.3);
    if (glass) CUT.glass = true; M.dirty = true;
  }
  const CUT = { hold: 0, open: 0, outer: 0, again: false, glass: false, brick: false, x: 0, z: 0 }, DOWN = { nx: 0, nz: 0 };
  function cut(o, c, need) {
    CUT.hold = CUT.open = CUT.outer = 0; CUT.again = false; CUT.glass = CUT.brick = false; if (o.rising) return CUT; const no = shut(o, d); if (!o.model) make(o); let first = null; const cosA = (r) => Math.abs((r.nx || 0) * c.sin + (r.nz || 0) * c.cos);
    for (let i = -1; i < o.bays.length; i++) {
      const b = i < 0 ? o.stack : o.bays[i]; if (b.open || Math.abs(b.x - c.x) > 9 || Math.abs(b.z - c.z) > 9) continue; const r = b.run, ux = b.stack ? c.cos * 0.45 : Math.abs(r.nz) * b.half * 0.95, uz = b.stack ? -c.sin * 0.45 : Math.abs(r.nx) * b.half * 0.95; let deep = -1;
      for (let q = -1; q < 2; q++) { const lx = lane(c, b.x + ux * q, b.z + uz * q); if (Math.abs(lx) > c.half || c.lz < 1.5) continue; deep = Math.max(deep, c.front + c.wing(lx) + (b.stack ? 0.45 : TH) - c.lz); } if (deep <= 0) continue;
      if (no) { CUT.hold = 9; return CUT; }          // (not that one, not now: putback.js)
      // (a whole side of a house is one wall: how hard it was met is how fast you were going when you first touched it)
      if (!r.metT || time - r.metT > 0.5) r.met = c.v + c.boost * 9; r.metT = time; const most = need * (b.stack ? 1.5 : b.inner ? 0.35 : o.brick ? 1.2 : 1) * (1 - sst(c.need0, c.need1, r.met)) * (b.stack ? 1 : cosA(r));
      if (deep < most) { const was = b.push; if (deep > was) { b.push = deep; DOWN.nx = -c.sin; DOWN.nz = -c.cos; bend(o, b, Math.min(0.75, deep), DOWN); o.hurt = true; if (Math.floor(was / 0.13) !== Math.floor(deep / 0.13) && time > thump) { thump = time + 0.07; on.crack(clamp(0.3 + deep), b.x, b.z, !!o.brick && !b.inner || !!b.stack); if (Math.random() < 0.3) on.creak(0.8); } } CUT.hold = Math.max(CUT.hold, 1); continue; }
      o.by = d; carved(o, b, c, c.e); entered(o, b, d.x > o.x0 + 0.5 && d.x < o.x1 - 0.5 && d.z > o.z0 + 0.5 && d.z < o.z1 - 0.5); first ||= b; CUT.again = time - (r.openT ?? -9) < 1.3; r.openT = time; CUT.open++; if (!b.inner) CUT.outer++; if (o.brick && !b.inner || b.stack) CUT.brick = true;
    }
    if (first) { CUT.x = first.x; CUT.z = first.z; if (o.said > 1 && !o.ran) { const mx = (o.x0 + o.x1) / 2 - c.x, mz = (o.z0 + o.z1) / 2 - c.z; if (Math.abs(mx * c.cos - mz * c.sin) < (o.x1 - o.x0) / 2 * Math.abs(c.cos) + (o.z1 - o.z0) / 2 * Math.abs(c.sin) - c.half) o.ran = true; } o.cutT = time; on.wall({ house: o, x: first.x, z: first.z, v: Math.max(3, c.v), e: c.e, slow: c.e < 0.2, inner: !CUT.outer, brick: CUT.brick, glass: CUT.glass, vx: d.vx, vz: d.vz }); }
    return CUT;
  }
  // everything of a house's that is in front of the blade goes along with it, rolling over itself, and slides off the ends; and nothing is left lying under the truck. back: how much there is of it
  function scoop(o, c, dt) {
    const M = o.model; if (!M || !o.hurt || o.rising) return 0; if (!M.blown) { M.blown = true; M.mesh.geometry.boundingSphere.radius += 34; } let load = 0, n = 0; const grab = (p) => {
      const lx = lane(c, p.x, p.z), ax = Math.abs(lx); if (ax > c.half + 0.5 || c.lz < -3.4 || c.lz > c.front + 2.2) return; const r = Math.min(0.5, Math.max(p.hx, p.hy, p.hz) * 0.5), face = c.front + c.wing(lx), side = Math.sign(lx) || (p.rag < 0.5 ? -1 : 1), y = p.y - c.lo;
      if (c.lz > face - 1.7 && c.lz < face + r + 0.1 && y < c.hi - c.lo + 0.5 && y > -0.9) {
        load += p.mass; const go = c.v * (1.03 + 0.1 * p.rag) + 0.3, w = side * (0.5 + 0.13 * c.v * (0.5 + p.rag)) * (ax > c.half * 0.8 ? 2.2 : 1), up = Math.random() < dt * (2 + c.v * 0.5) ? 0.9 + Math.random() * (1 + 0.12 * c.v) : 0;
        if (p.st !== 1) { if (n++ > 26) return; loose(o, p, c.sin * go + c.cos * w, 0.7 + Math.random() * (0.8 + 0.1 * c.v), c.cos * go - c.sin * w, 3 + c.v * 0.25); if (p.st !== 1) return; } else { const f = p.vx * c.sin + p.vz * c.cos; if (f < go) { const k = go - f; p.vx += c.sin * k; p.vz += c.cos * k; } p.vx += c.cos * w * dt * 5; p.vz -= c.sin * w * dt * 5; if (up && p.vy < up) p.vy = up; }
        const in1 = face + r - c.lz; if (in1 > 0) { const k = Math.min(in1, 0.3 + c.v * dt * 1.5); p.x += c.sin * k; p.z += c.cos * k; } return;
      }
      // (past the blade: out from under the wheels)
      if (p.st !== 1 && ax < 2 && c.lz < face - 1.2 && y < 1.3 && (Math.abs(c.v) > 0.5 || Math.abs(d.w) > 0.3) && n++ < 26) loose(o, p, d.vx * 0.3 + c.cos * side * (2 + Math.random() * 2), 0.8 + Math.random() * 1.2, d.vz * 0.3 - c.sin * side * (2 + Math.random() * 2), 4);
    };
    for (const p of M.live) if (p.st === 1) grab(p); for (const p of M.solid) if (p.solid && !p.pile && p.st === 2) grab(p); for (const p of M.bits) if (p.st === 2) grab(p);
    // furniture, the stumps of a wall it has opened, and whatever else still stands where the blade is
    for (const p of M.list) { if (p.st !== 0 || p.fixed || p.loft && !p.seat || p.keep && !o.stack.open || p.bay && !p.bay.open) continue; const lx = lane(c, p.cx, p.cz), face = c.front + c.wing(lx); if (Math.abs(lx) > c.half + Math.min(0.4, p.hx) || c.lz < face - 1.5 || c.lz > face + Math.min(0.4, p.hz)) continue; const y0 = p.cy - p.hy, y1 = p.cy + p.hy; if (y0 > c.hi || y1 < c.lo + 0.1) continue; const q = c.v * (0.9 + Math.random() * 0.4) + 1, w = clamp(lx, -2, 2) * (0.4 + c.e); loose(o, p, c.sin * q + c.cos * w, 0.6 + Math.random() * (1 + 3 * c.e), c.cos * q - c.sin * w, 2 + 5 * c.e); if (p.kind === 'thing') on.thing(p, c.v); M.dirty = true; }
    return load;
  }

  // ---------------------------------------------------------------- rubble: what the truck climbs over
  // by = the big settled pieces close to it, looked up once a frame; each wheel gets its own short list out of that
  let by = [], looked = -1; const own = [[], [], [], [], []];
  function topOf(p, x, z) { const dx = x - p.x, dz = z - p.z; if (p.pile) { const r = Math.hypot(dx, dz) / p.r; return r < 1 ? p.top - p.hv * r * r : -99; } const u = p.ha - Math.abs(dx * p.ax + dz * p.az), v = p.hb - Math.abs(dz * p.ax - dx * p.az), e = Math.min(u, v); return e < -0.04 ? -99 : p.top - Math.max(0, 0.07 - e) * 0.9; }
  const rubble = {
    at: null, get any() { return by.length; },
    // i = 0 to 3 a wheel, 4 the chassis. Then top(i, x, z) = how high the wreckage is there (-99 = none), and .at is the piece
    round(i, x, z, r) { const l = own[i]; l.length = 0; for (const p of by) { const q = r + p.far; if ((p.x - x) ** 2 + (p.z - z) ** 2 < q * q) l.push(p); } return l.length; },
    top(i, x, z) { let m = -99; for (const p of own[i]) { const t = topOf(p, x, z); if (t > m) { m = t; rubble.at = p; } } return m; },
    // weight on a piece, and a tyre spinning on it: it breaks up, packs down and creeps out behind
    grind(p, load, spin, dt, fx, fz) {
      if (!p.solid) return; const o = p.house, W = Math.max(0.2, T.truck.debrisWeight), most = p.pile ? p.hv * 0.4 : p.hv * 1.25, k = Math.min(most - (p.dug || 0), dt * load * (0.05 + 0.2 * Math.min(1.5, Math.abs(spin) / 6)) / W * (0.4 + p.hv)); if (k > 0) { p.dug = (p.dug || 0) + k; p.top -= k; p.y -= k; }
      if (!p.pile && Math.abs(spin) > 2) { const c = -Math.sign(spin) * Math.min(1.1, Math.abs(spin) * 0.1) * dt / (0.5 + p.mass * W); p.x += fx * c; p.z += fz * c; } if (k > 0 || Math.abs(spin) > 2) { p.moved = true; o.model.stale = true; }
    },
    // once a step, before the truck drives: what the walls and the big things in front take out of its speed
    step(s, dt, push) {
      body = s; clock += dt; s.wall = 0; const sp = Math.hypot(s.vx, s.vz);
      if (X) {
        if (clock > X.until && X.d > LONG) X = null; else if (clock > X.until + 2.5) X = null; else {
          X.d += sp * dt; const goal = X.v0 * (1 - X.lose * sst(0, 1, X.d / LONG)), into = -(s.vx * X.nx + s.vz * X.nz) > 0 || clock < X.until, slowest = 1.25 * Math.min(1.4, T.truck.power / 9.5); let v = sp;
          if (into && sp > 0.05) { if (v > goal) v = Math.max(goal, v - 70 * dt); if (push > 0.3 && clock < X.slow && v < slowest) v = Math.min(slowest, Math.max(v, sp + 4 * dt)); else if (push <= 0.3 && clock < X.slow) v = Math.max(0, v - 9 * dt); if (push > 0.3 && v < slowest * 0.8) v = Math.max(v, Math.min(sp, slowest)); s.vx *= v / sp; s.vz *= v / sp; }
          if (into && clock < X.until) s.wall = clock < X.slow ? 1 : 0.6;
        }
      }
      // too tall for a wheel: it is shoved along in front until it breaks up
      if (s.tank) { // it does not push the wreckage along, it goes over it, and what it goes over is flat after
        if (sp + Math.abs(s.w) < 0.05) return; const S = Math.sin(s.yaw), c = Math.cos(s.yaw); for (const p of by) { if (!p.solid || p.top - s.y < 0.5) continue; const dx = p.x - s.x, dz = p.z - s.z, r = Math.min(p.ha || p.r, p.hb || p.r); if (Math.abs(dx * S + dz * c) > 4.9 + r || Math.abs(dx * c - dz * S) > 2.35 + r) continue; const k = Math.min(p.top - s.y - 0.48, dt * (2.5 + sp * 1.2)); p.top -= k; p.y -= k; p.dug = (p.dug || 0) + k; p.moved = true; p.house.model.stale = true; if (p.mass > 0.35 && time > thump) { thump = time + 0.2; on.crunch(0.25 + 0.25 * p.mass, p.x, p.top, p.z, p); } } return; }
      if (!by.length || sp < 0.03) return; let most = dt * (3.6 + 0.5 * sp) * Math.max(0, T.truck.debrisWeight); const S = Math.sin(s.yaw), c = Math.cos(s.yaw), vf = s.vx * S + s.vz * c, dir = Math.sign(vf), W = Math.max(0.2, T.truck.debrisWeight);
      for (const p of by) {
        if (p.pile || !p.solid || p.top - s.y < 0.5) continue; const dx = p.x - s.x, dz = p.z - s.z, al = (dx * S + dz * c) * dir, ov = dx * c - dz * S, r = Math.min(p.ha, p.hb); if (al < 1.6 || al > 2.75 + r || Math.abs(ov) > 1.5 + r) continue;
        const go = Math.abs(vf) * dt, lose = Math.min(sp * 0.9, most, dt * (1 + 2.5 * p.mass) * W); most -= lose; p.x += S * dir * go; p.z += c * dir * go; const w = Math.sign(ov || 1) * go * 0.35; p.x += c * w; p.z -= S * w; p.shoved = (p.shoved || 0) + go + (push > 0.3 ? dt * 0.5 / W : 0); s.vx *= 1 - lose / sp; s.vz *= 1 - lose / sp; p.moved = true; p.house.model.stale = true;
        if (p.shoved > 1.2 + p.rag * 2.2) { p.shoved = -9; const k = Math.max(0, p.top - s.y - 0.34 - p.rag * 0.15); p.top -= k; p.y -= k; p.dug = (p.dug || 0) + k; on.crunch(clamp(0.4 + p.mass * 0.4), p.x, p.top, p.z, p); } else if (time > thump) { thump = time + 0.16; on.crunch(0.25 + 0.2 * p.mass, p.x, p.y, p.z, p); }
      }
    },
  };
  function look() {
    by.length = 0; if (!d.big || d.plow) return; for (const o of list) { const M = o.model; if (!M || !o.hurt || !near(o, 13)) continue; for (const p of M.solid) if (p.solid && Math.abs(p.x - d.x) < (d.tank ? 7.5 : 5) && Math.abs(p.z - d.z) < (d.tank ? 7.5 : 5)) by.push(p); }
  }
  // the pile a falling piece lands on: a grid of heights over the house and round it
  const cell = (M, x, z) => { const i = ((x - M.x0) / CELL) | 0, j = ((z - M.z0) / CELL) | 0; return i < 0 || j < 0 || i >= M.w || j >= M.h ? -1 : j * M.w + i; }, piled = (M, x, z) => { const i = cell(M, x, z); return i < 0 ? 0 : M.F[i]; };
  function raise(M, p) { const g = on.ground(p.x, p.z), h = p.top - g, r = p.pile ? p.r * 0.8 : p.far; for (let x = p.x - r; x <= p.x + r; x += CELL) for (let z = p.z - r; z <= p.z + r; z += CELL) { const i = cell(M, x, z); if (i < 0 || M.F[i] >= h) continue; const cx = M.x0 + ((i % M.w) + 0.5) * CELL, cz = M.z0 + (((i / M.w) | 0) + 0.5) * CELL; if (topOf(p, cx, cz) > -9) M.F[i] = h; } }
  // down at last: how it lies, how big it is that way up
  function settle(o, p) {
    const M = o.model; p.st = 2; p.t = time; p.house = o; if (p.small) { M.bits.push(p); return; }
    const e = [p.hx, p.hy, p.hz], k = p.k, a = (k + 1) % 3, b = (k + 2) % 3; A.copy(UP[a]).applyQuaternion(p.q); const l = Math.hypot(A.x, A.z) || 1; p.ax = A.x / l; p.az = A.z / l; p.ha = e[a]; p.hb = e[b]; p.hv = e[k]; p.far = Math.hypot(p.ha, p.hb); p.top = p.y + p.hv; p.dug = p.shoved = 0; p.solid = true; M.solid.push(p); raise(M, p);
  }
  // small bits are swept into low heaps: the oldest first, and never the ones under your nose
  function sweep(o) {
    const M = o.model; let n = 0;
    // (a long way off, the small ones are not worth keeping: a few at a time they shrink away)
    if (Math.hypot((o.x0 + o.x1) / 2 - you.x, (o.z0 + o.z1) / 2 - you.z) > 75) for (let i = M.bits.length, k = 0; i-- && k < 8;) { const p = M.bits[i]; if (p.st !== 2) { M.bits.splice(i, 1); continue; } k++; p.fade = (p.fade || 1) - 0.06; if (p.fade > 0) write(M, p, p.fade, p.fade); else { p.fade = 0; M.bits.splice(i, 1); hide(M, p); } }
    if (M.solid.length > SOLID) { const p = M.solid.find((q) => q.solid && !q.pile && q.st === 2 && q.mass < 0.6 && time - q.t > 4 && clearOf(q.x, q.z, 5)); if (p) { M.bits.unshift(p); M.stale = true; } }
    while (M.bits.length && n < 6) {
      const p = M.bits[0]; if (p.st !== 2) { M.bits.shift(); continue; } const over = M.bits.length > BITS; if (!over && time - p.t < 9) break; if (!over && !clearOf(p.x, p.z, 5)) break; M.bits.shift(); n++;
      let h = null, q = 1.7; for (const c of M.piles) if (c.n) { const l = Math.hypot(c.x - p.x, c.z - p.z); if (l < q && c.n < 26) { q = l; h = c; } } h ||= M.piles.find((c) => !c.n); if (h && !h.n && !clearOf(p.x, p.z, 4)) { hide(M, p); continue; }
      if (h) { if (!h.n) { h.set = true; h.x = p.x; h.z = p.z; h.q.setFromAxisAngle(Y, Math.random() * 6.28); h.st = 2; h.house = o; h.dug = 0; } h.n++; h.r = Math.min(1.5, 0.45 + 0.06 * h.n); const t = Math.min(0.34, 0.05 + 0.014 * h.n), g = on.ground(h.x, h.z); h.hv = t; h.far = h.r; h.top = g + t; h.y = g + t * (h.hy * 0.98); write(M, h, h.r, t); if (!h.solid) { h.solid = true; M.solid.push(h); } raise(M, h); }
      hide(M, p);
    }
  }

  const shut = (o, s) => !!o.hard && s === you && !(s.x > o.x0 + 0.5 && s.x < o.x1 - 0.5 && s.z > o.z0 + 0.5 && s.z < o.z1 - 0.5);          // put back by you, just now: you do not take the gutter off it again going past. (Come through the roof and it is a house like any other)
  function touch(o, dt) {                                   // whatever is inside the outline of what you drive
    const safe = shut(o, d);
    const M = o.model, s = Math.sin(d.yaw), c = Math.cos(d.yaw), big = !!d.big, tank = !!d.tank, HW = tank ? 2.4 : big ? 1.85 : 0.75, HL = tank ? 4.85 : big ? 2.95 : 1.15, top = d.y + (tank ? 3.35 : big ? 3.45 : 1.2), can = tank ? T.tank.houses > 0 : big && rideOf(d).wreck > 0; let n = 0, tops = 0;
    for (const p of M.list) {
      if (p.fixed || p.st === 1 || p.st > 2) continue; const at = p.st || p.set ? p : { x: p.cx, y: p.cy, z: p.cz }, dx = at.x - d.x, dz = at.z - d.z, along = dx * s + dz * c, over = dx * c - dz * s; if (Math.abs(along) > HL + 2.6 || Math.abs(over) > HW + 1.2) continue;
      if (p.st === 0) { if (safe) continue; if (!(can || p.kind === 'thing') || (p.keep && !o.stack.open) || p.bay?.solid || (p.bay && !p.bay.open && !p.loft && d.y < o.H)) continue;
        // the roof over it goes too, however high, a little ahead and well behind: or you would see nothing but shingles
        if (o.metal && (p.loft ? p.cy - p.hy > d.y + 4.4 : p.when && !p.st && p.cy - p.hy > d.y + 4.7)) continue;
        if (p.loft && d.plow) {          // (the plow goes in under it: what the cab touches goes now, and the roof over that hangs there a moment longer the faster you are through)
          if (p.fall || along > HL + 0.5 || along < -HL || Math.abs(over) > HW + p.rag * 0.5) continue; if (p.cy - p.hy < d.y + 3.5) { const q = 0.5 + 0.5 * Math.random(); loose(o, p, d.vx * q + c * over * 0.8, 0.4 + Math.random() * 1.5, d.vz * q - s * over * 0.8, 3); tops++; } else { droop(M, p, 0.3 + p.rag * 0.4); later(M, p, 0.3 + 1.1 * sst(3, 11, d.speed) + p.rag * 0.6); M.dirty = true; } continue; }
        if (p.loft) { if (along < HL + 0.7 + p.rag * 0.8 && along > -HL - 2.4 && Math.abs(over) < HW + p.rag * 0.95 && p.cy + p.hy > d.y + 0.25) { const q = clamp(d.speed / 9); hit(o, p, 0.75); p.vy *= 0.25 + 0.75 * q; if (p.kind === 'roof') p.vy += (1.5 + Math.random() * 2.5) * q; n++; tops++; } continue; }
        const rx = Math.min(0.5, p.hx), rz = Math.min(0.5, p.hz); if (Math.abs(along) < HL + (p.kind === 'thing' ? rz : 0.15) && Math.abs(over) < HW + (p.kind === 'thing' ? rx : 0.1) && p.cy - p.hy < top && p.cy + p.hy > d.y + 0.25) { if (p.kind === 'thing' && (!big && d.speed < 1.5 || p.sturdy && d.speed < 3.6)) continue; hit(o, p, p.kind === 'thing' ? 1 : 0.6); n++; if (p.kind === 'thing') { on.thing(p, d.speed); const k = tank || d.plow ? 0.998 : 1 - Math.min(0.12, 0.05 * p.mass * T.truck.debrisWeight); d.vx *= k; d.vz *= k; } } }
      // on the floor already. The bits scatter; a square of wall may still fly if you are quick; the rest you have to climb
      else if (time > p.t + 0.5 && d.speed > (p.small ? 1.2 : big ? 7 : 3) && Math.abs(along) < HL && Math.abs(over) < HW && Math.abs(d.y - p.y) < 1 && n < 10 && (p.small || (p.mass < 0.5 && (!big || Math.random() < dt * 5)))) { n++; loose(o, p, d.vx * (0.3 + Math.random() * 0.5) + rnd(1.5), 0.8 + Math.random() * 1.8, d.vz * (0.3 + Math.random() * 0.5) + rnd(1.5), 5); }
      // the kart is not that tall: it bumps into anything it cannot roll over
      else if (!big && p.solid && !p.pile && p.top - d.y > 0.32 && !d.air) { const u = dx * p.ax + dz * p.az, v = dz * p.ax - dx * p.az, pu = p.ha + 0.6 - Math.abs(u), pv = p.hb + 0.6 - Math.abs(v); if (pu > 0 && pv > 0) { let nx, nz, q; if (pu < pv) { q = pu; nx = -Math.sign(u) * p.ax; nz = -Math.sign(u) * p.az; } else { q = pv; nx = Math.sign(v) * p.az; nz = -Math.sign(v) * p.ax; } d.x += nx * Math.min(q, 0.3); d.z += nz * Math.min(q, 0.3); const vn = d.vx * nx + d.vz * nz; if (vn < 0) { d.vx -= 1.2 * vn * nx; d.vz -= 1.2 * vn * nz; if (vn < -1) on.kart(-vn, p); } } }
    }
    if (tops) { M.dirty = true; const k = 1 - Math.min(0.03, tops * 0.003 * T.truck.debrisWeight) * (tank || d.plow ? 0.15 : 1); d.vx *= k; d.vz *= k; on.roof(tops, d.x + s * 1.5, d.y + 3, d.z + c * 1.5); }
  }
  // ---------------------------------------------------------------- the roof: it hangs where nothing holds it, then it comes down
  const later = (M, p, t) => { if (!p.fall) { p.fall = time + t; M.fall.push(p); } }, droop = (M, p, by) => { if (p.st || by <= (p.droop || 0)) return; if (!p.droop) { p.sg = 0; M.sag.push(p); } p.droop = by; };
  function hold(o) {
    const M = o.model, up = o.bays.filter((b) => !b.open); if (!o.stack.open) up.push({ x: o.chimney.x, z: o.chimney.z, near: 1.5 }); const REACH = o.reach || REACH0; let n = 0;
    if (!o.falling && M.outer.filter((b) => b.open).length > M.outer.length * (o.ran ? 0.6 * (o.fall || 0.24) : o.cutT && !o.falling ? Math.max(0.42, o.fall || 0) : o.fall || 0.24) - (o.stack.open && !o.metal ? 1 : 0)) return collapse(o);
    for (const p of M.list) if (p.loft && p.st === 0 && !p.fall && !(p.keep && !o.stack.open)) { let m = 99; for (const b of up) m = Math.min(m, Math.hypot(p.cx - b.x, p.cz - b.z) - (b.near ? b.near - REACH : 0)); if (m > REACH) { droop(M, p, 0.25 + p.rag * 0.3); later(M, p, 0.45 + Math.random() * 0.9); n++; } else if (m > REACH * 0.62) droop(M, p, (m / REACH - 0.6) * 0.8); }
    for (const p of M.list) if (p.st === 0 && p.bay?.open && !p.low && !p.hang && p.kind === 'wall' && Math.random() < 0.5) later(M, p, Math.random() * 1.2); if (n > 3) on.creak(1);
  }
  // too much of the wall is gone: the lot groans, sags, and falls in from where you are outwards
  function collapse(o) {
    const M = o.model; o.falling = true; on.collapse(o, 0); M.boom = time + 0.85;
    for (const p of M.list) { if (p.st || p.fixed) continue; const l = Math.hypot(p.cx - d.x, p.cz - d.z); if (p.loft) { droop(M, p, 0.35 + p.rag * 0.35); later(M, p, 0.8 + l * 0.07 + Math.random() * 0.3); } else if (p.kind === 'wall' && !p.low && !p.bay?.solid && Math.random() < 0.55) later(M, p, 1 + l * 0.08 + Math.random() * 0.5); }
  }
  function sagging(M, dt) {
    for (let i = M.sag.length - 1; i >= 0; i--) { const p = M.sag[i]; if (p.st) { M.sag.splice(i, 1); p.droop = 0; continue; } const k = p.droop - p.sg; if (k < 0.004) { if (!p.fall) { M.sag.splice(i, 1); } continue; } p.sg += k * Math.min(1, dt * 2.6); place(p); p.y = p.cy - p.sg; p.q.setFromAxisAngle(A.set(p.rag - 0.5, 0, 0.5 - ((p.rag * 7) % 1)).normalize(), p.sg * 0.35); write(M, p); }
  }
  function move(o, dt) {
    const M = o.model;
    for (let i = M.live.length - 1; i >= 0; i--) {
      const p = M.live[i]; if (p.st === 4) { M.live.splice(i, 1); continue; } p.t += dt; const least = Math.min(p.hx, p.hy, p.hz), rest = 0.04 + least, ground = p.st === 1 ? 0.05 + Math.min(0.5, (p.hx + p.hy + p.hz) * 0.36) : rest;
      if (p.st === 1) {
        p.vy -= 13 * dt; if (p.aloft > 0 && gust) { p.aloft -= dt; const w = gust(p.x, p.z); if (w.s > 1) { const k = Math.min(1, dt * (p.small ? 2.4 : 1.3)); p.vx += (w.x - p.vx) * k; p.vz += (w.z - p.vz) * k; if (p.y < o.H + 16) p.vy += (12 + w.up * 0.5) * dt; } } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const w = Math.hypot(p.wx, p.wy, p.wz); if (w > 0.01) { Q.setFromAxisAngle(A.set(p.wx / w, p.wy / w, p.wz / w), w * dt); p.q.premultiply(Q); }
        if (o.solidEnd && p.x > o.x1 - 0.3 && p.x < o.x1 + 2.5 && p.y < o.H + 0.2 && p.z > o.z0 && p.z < o.z1) { p.x = o.x1 - 0.3; p.vx = -Math.abs(p.vx) * 0.3; }          // (not through the garage's wall)
        for (const d of all) if (d.big) {
          const sy = Math.sin(d.yaw), cy = Math.cos(d.yaw), ov = (p.x - d.x) * cy - (p.z - d.z) * sy, al = (p.x - d.x) * sy + (p.z - d.z) * cy;
          // off the truck's back, not through it; a big one is felt
          if (p.vy < 0 && p.y > d.y + (d.tank ? 1.7 : 2.4) && p.y < d.y + 3.7 && Math.abs(ov) < (d.tank ? 2.2 : 1.6) && Math.abs(al) < (d.tank ? 4.6 : 2.8)) { if (!p.small && p.vy < -2) { const k = Math.min(0.5, p.mass * 0.35 * T.truck.debrisWeight) * (d.tank ? 0.12 : d.plow ? 0.15 : 1); d.vy -= k; d.pv -= al * k * 0.05; d.rv += ov * k * 0.12; d.vx *= 1 - k * 0.04; d.vz *= 1 - k * 0.04; if (time > bonk) { bonk = time + 0.14; on.bonk(clamp(0.3 + p.mass * 0.4), p.x, p.y, p.z); } } const q = Math.sign(ov) || 1; p.vy = 1.2 + Math.random() * 1.5; p.vx = d.vx * 0.6 + cy * q * 3; p.vz = d.vz * 0.6 - sy * q * 3; }
          else if (p.y < d.y + 0.9 && Math.abs(ov) < (d.tank ? 2.3 : 1.8) && Math.abs(al) < (d.tank ? 4.7 : 2.7)) { const q = (Math.sign(ov) || 1) * 2.6 * dt; p.x += cy * q; p.z -= sy * q; }          // (and not up through its wheels)
        }
        const h = on.ground(p.x, p.z) + piled(M, p.x, p.z) * 0.92; if (p.y < h + ground) { p.y = h + ground; const v = -p.vy; if (v > 4 && time > thump) { thump = time + 0.07; on.land(p, v, h); } if (v > 2.2) { p.vy = v * (p.small ? 0.3 : 0.2); p.vx *= 0.55; p.vz *= 0.55; p.wx *= 0.5; p.wy *= 0.5; p.wz *= 0.5; }
          else if (h - on.ground(p.x, p.z) > 1.05 && p.slid < 3) { p.slid++; const a = Math.random() * 6.28; p.vy = 1.2; p.vx = Math.cos(a) * 2.2; p.vz = Math.sin(a) * 2.2; }          // (a heap that high does not hold: it tumbles off)
          else { p.st = 3; p.t = 0; p.from = p.q.clone(); p.y0 = p.y; const e = [p.hx, p.hy, p.hz], k = p.k = p.upright ? 1 : e.indexOf(Math.min(...e)); A.copy(UP[k]).applyQuaternion(p.q); const s = A.y < 0 && !p.upright ? -1 : 1; A.multiplyScalar(s); p.to = new THREE.Quaternion().setFromUnitVectors(A, Y).multiply(p.q); const pile = h - on.ground(p.x, p.z) > 0.08; if (pile) p.to.premultiply(Q.setFromAxisAngle(A.set(rnd(), 0, rnd()).normalize(), 0.08 + Math.random() * 0.2)); p.y1 = h + (p.upright ? 0.04 + p.hy : rest + (pile ? Math.random() * 0.1 : 0)); } }
      } else if (p.st !== 3) { M.live.splice(i, 1); continue; } else { const k = clamp(p.t / 0.28), e = k * k * (3 - 2 * k); p.q.slerpQuaternions(p.from, p.to, e); p.y = p.y0 + (p.y1 - p.y0) * e; if (k >= 1) { M.live.splice(i, 1); settle(o, p); } }
      write(M, p);
    }
  }
  // ---------------------------------------------------------------- shells and bullets (tankgun.js)
  // how high the roof is over a point; -99 = there is none, or none left
  function roof(o, x, z) {
    const w = o.x1 - o.x0, dd = o.z1 - o.z0, W2 = w / 2 + 0.35, D2 = dd / 2 + 0.35, lx = Math.abs(x - (o.x0 + o.x1) / 2), lz = Math.abs(z - (o.z0 + o.z1) / 2); if (lx > W2 || lz > D2) return -99; if (o.cover && !o.hurt) return o.cover(x, z);
    if (o.hurt && o.model && !o.model.lofts.some((p) => p.st === 0 && Math.abs(p.cx - x) < p.hx + 0.1 && Math.abs(p.cz - z) < p.hz + 0.1)) return -99; if (o.cover) return o.cover(x, z); return o.H + 0.1 + Math.min(D2 - lz, W2 - lx) / D2 * Math.min(3, dd * 0.38);
  }
  // one goes off at x, y, z, having come along (nx, nz): everything within R comes apart at once, walls, roof, rooms and all
  // (push = how hard the bits fly, 1 = a shell. Says how many came loose)
  function blast(x, y, z, R, nx, nz, power, s, push = 1) {
    let all = 0; if (power <= 0) return 0; for (const o of list) {
      if (x < o.x0 - R * 2 || x > o.x1 + R * 2 || z < o.z0 - R * 2 || z > o.z1 + R * 2) continue; make(o); const M = o.model, open = new Set(); let n = 0; o.by = s;
      for (const b of [...o.bays, o.stack]) if (!b.open && !b.solid && Math.hypot(b.x - x, b.z - z, Math.max(0, y - o.H - 0.2) * 0.8) < R * (b.stack ? 0.6 : 0.95)) { b.open = true; open.add(b); }
      for (const p of M.list) {
        if (p.fixed || p.st === 1 || p.st > 2 || p.bay?.solid || (p.keep && !o.stack.open)) continue; const at = p.set ? p : { x: p.cx, y: p.cy, z: p.cz }, dx = at.x - x, dy = at.y - y, dz = at.z - z, l = Math.hypot(dx, dy, dz) || 1, r = R * (0.78 + p.rag * 0.5);
        if (l > r) { if (p.glass && !p.st && l < R * 2.3) { loose(o, p, dx / l * 3, 1, dz / l * 3, 4); on.glass(at.x, at.y, at.z, dx / l * 2, dz / l * 2); } else if (p.st === 0 && open.has(p.bay)) { if (p.kind === 'stack') later(M, p, 0.05 + p.order * 0.06); else if (l < R * 1.5) loose(o, p, dx / l * 4 + rnd(2), 1 + Math.random() * 3, dz / l * 4 + rnd(2), 5); else later(M, p, Math.random() * 0.5); } continue; }
        const f = 1 - l / (r * 1.35), v = (7 + 13 * f) * push / Math.sqrt(Math.max(0.6, Math.min(3, p.hx * p.hy * p.hz * 30))) * (0.7 + Math.random() * 0.6); n++; loose(o, p, dx / l * v + nx * v * 0.5 + rnd(2.4), Math.max(0, dy / l) * v * 0.7 + (2 + Math.random() * 7 * (0.4 + f)) * push, dz / l * v + nz * v * 0.5 + rnd(2.4), 9);
      }
      if (!n && !open.size) continue; all += n; o.hurt = M.dirty = true; on.wall({ house: o, x, z, v: 15, e: 1, slow: false, inner: false, brick: !!o.brick, glass: false, vx: nx * 7, vz: nz * 7 }); if (open.size && !o.said) { o.said = 1; on.house(o, 'in'); }
    } return all;
  }
  // the tornado (storm.js). ef = how strong it is here: 0 lifts shingles, 1 takes the windows and more of them, 2 the whole roof, 3 the walls,
  // 4 and 5 everything down to the floor. blowing(x, z) = the wind there. A slice of the pieces a frame; says how many came loose
  let slice = 0; function tear(o, by, ef, blowing, S, dt) {
    if (o.rising) return 0; if (!o.model) { if (made > 0) return 0; make(o); made = 0.15; } const M = o.model; if (!M.blown) { M.blown = true; M.mesh.geometry.boundingSphere.radius += 34; } if (M.live.length > (phone ? FLYING * 0.35 : FLYING)) return 0; const parts = 6; slice = (slice + 1) % parts; let n = 0, glass = 0, wall = null, roofs = 0; const q = 1 - Math.exp(-dt * parts * (0.55 + ef * 0.3)), top = ef < 1 ? 0.12 : 0.34, most = phone ? 5 : 16;
    for (let i = slice; i < M.list.length && n < most; i += parts) {
      const p = M.list[i]; if (p.fixed || p.pile || p.st > 0 && !(p.st === 2 && ef > 2 && p.small && Math.random() < 0.05)) continue; if (Math.random() > q) continue; const glassy = p.kind === 'window' || p.kind === 'door' || p.glass;
      if (ef < 2 ? !(p.kind === 'roof' && p.rag < top || ef > 0 && p.glass) : ef < 3 ? !(p.loft && !p.keep || glassy && !p.bay?.solid) : ef < 4 ? p.bay?.solid || p.bay?.inner && p.rag > 0.4 || p.kind === 'stack' || p.kind === 'thing' && p.rag > 0.4 : false) continue;
      const x = p.st ? p.x : p.cx, z = p.st ? p.z : p.cz; const away = Math.hypot(x - S.x, z - S.z) / S.r; if (away > 1.08) { if (p.st || away > 2.1) continue; const k = 2.15 - away; if (!(p.kind === 'roof' && !p.keep && p.rag < 0.13 * k || p.glass && S.ef >= 1 && p.rag < 0.5 * k)) continue; }          // (further out: a few shingles and the windows, fewer the further)
      const w = blowing(x, z), m = Math.max(0.7, Math.min(2.4, Math.sqrt(p.hx * p.hy * p.hz * 30))), k = (0.45 + Math.random() * 0.4) / m;
      o.by = by; loose(o, p, w.x * k + rnd(2), 3 + (2 + w.up * 0.35) * Math.random() * 1.6 / m, w.z * k + rnd(2), 7); p.aloft = 0.8 + Math.random() * (p.small ? 2.6 : 1.6); n++; if (p.glass) { glass++; if (glass < 3) on.glass(x, p.cy, z, w.x * 0.3, w.z * 0.3); } if (p.loft) roofs++;
      const b = p.bay; if (b && !b.open && !p.loft && p.kind === 'wall' && ef > 2) { b.open = true; if (!b.inner) wall = b; } if (p.kind === 'stack' && o.stack) o.stack.open = true;
    }
    if (n) { o.hurt = true; M.dirty = ef > 2; if (wall) on.wall({ house: o, x: wall.x, z: wall.z, v: 12, e: 0.8, slow: false, inner: false, brick: !!o.brick, glass: glass > 0, vx: 0, vz: 0 }); else if (roofs) on.lift?.(o, roofs, ef); if (wall || roofs) o.torn = (o.torn || 0) + 1; } return n;
  }
  // a bullet: glass goes at once, a door or a square of wall after a few of them
  function shot(o, x, y, z, nx, nz, s) {
    if (!(T.tank.houses > 0)) return; make(o); const M = o.model; let best = null, q = 0.95; for (const p of M.list) { if (p.st || p.fixed || p.small || p.bay?.solid || (p.loft && p.keep)) continue; const l = Math.hypot(Math.max(0, Math.abs(p.cx - x) - p.hx), Math.max(0, Math.abs(p.cy - y) - p.hy), Math.max(0, Math.abs(p.cz - z) - p.hz)) + (p.glass ? -0.4 : 0); if (l < q) { q = l; best = p; } }
    if (!best) return; const p = best; o.by = s; p.hits = (p.hits || 0) + 1; if (p.hits < (p.glass ? 1 : p.kind === 'stud' || p.kind === 'beam' ? 30 : 12)) return; p.hits = 0; loose(o, p, nx * 3 + rnd(1.5), 1 + Math.random() * 1.5, nz * 3 + rnd(1.5), 5); if (p.glass) on.glass(p.cx, p.cy, p.cz, nx * 2, nz * 2); else on.crack(0.25, p.cx, p.cz, !!p.brick); M.dirty = true;
    const b = p.bay; if (b && !b.open && !b.list.some((u) => u.kind === 'wall' && !u.st)) { b.open = true; on.wall({ house: o, x: b.x, z: b.z, v: 4, e: 0.3, slow: true, inner: b.inner, brick: !!o.brick, glass: false, vx: nx, vz: nz }); }
  }
  let made = 0, gust = null;          // (gust: the tornado's wind, while there is one)
  let turnH = 0; function update(dt0, far, who = [you]) {
    time += dt0; made -= dt0; all = who; turnH++;
    for (let i = 0; i < list.length; i++) { const o = list[i]; let dt = dt0;
      // (in a tornado a dozen of them come apart at once: on a phone the ones across the street move every third frame, three times as far)
      if (phone && gust && o.hurt && o.model && !all.some((v) => near(o, 9, v))) { o.owe = (o.owe || 0) + dt0; if ((turnH + i) % 3) continue; dt = Math.min(0.12, o.owe); o.owe = 0; }
      const show = Math.hypot((o.x0 + o.x1) / 2 - you.x, (o.z0 + o.z1) / 2 - you.z) < far + 12, m = o.model;
      if (!m) { o.mesh.visible = show; if (made <= 0 && all.some((v) => v.big && near(o, 24, v))) { make(o); made = 0.12; } continue; }
      m.mesh.visible = show; if (o.rising) continue; if (!o.hurt && !all.some((v) => near(o, 5, v))) continue; for (const v of all) if (near(o, 9, v)) on.as(v, () => touch(o, dt)); on.as(o.by || you, () => {
      if (m.dirty && time > m.check) { m.dirty = false; m.check = time + 0.2; hold(o); if (o.said < 3 && (o.gone || 0) > m.roofs * 0.5) { o.said = 3; on.house(o, 'down'); } }
      if (m.boom && time > m.boom) { m.boom = 0; on.collapse(o, 1); }
      for (let i = m.fall.length - 1; i >= 0; i--) { const p = m.fall[i]; if (p.st) m.fall.splice(i, 1); else if (time > p.fall) { m.fall.splice(i, 1); loose(o, p, rnd(0.5), -0.5, rnd(0.5), 1.6); m.dirty = true; } }
      if (m.sag.length) sagging(m, dt); if (m.live.length) move(o, dt); if (m.bits.length || m.solid.length > SOLID) sweep(o);
      for (const p of m.solid) if (p.moved) { p.moved = false; if (p.solid) p.pile ? write(m, p, p.r, p.hv) : write(m, p); }
      if (m.stale && time > m.staleAt) { m.stale = false; m.staleAt = time + 0.5; m.solid = m.solid.filter((p) => p.solid); m.F.fill(0); for (const p of m.solid) raise(m, p); }
      flush(m); });
    }
    for (const v of all) on.as(v, look);
  }
  // every house whole again. true = you were standing in one of them
  // (where: only the houses at a place it says yes to, and those put themselves together over half a second, piece by piece: rebuild.js)
  const mending = [], mends = (dt) => { for (let i = mending.length; i--;) { const q = mending[i], m = q.o.model; q.t += dt; const k = Math.min(1, q.t / 0.55); if (!m || q.o.hurt) { mending.splice(i, 1); continue; } const a = m.pos.array, b = k - 1, e = 1 + 2.2 * b * b * b + 1.2 * b * b; if (k >= 1) { a.set(q.to); mending.splice(i, 1); } else for (let j = 0; j < a.length; j++) a[j] = q.from[j] + (q.to[j] - q.from[j]) * e; m.pos.clearUpdateRanges(); m.pos.addUpdateRange(0, a.length); m.pos.needsUpdate = true; } };
  // one pane, by whatever was thrown at it (a delivery, usually): x = the window, z = the wall it is in
  function pane(o, x, z) { make(o); const M = o.model; for (const p of M.wins) if (!p.st && Math.abs(p.cx - x) < 0.9 && Math.abs(p.cz - z) < 0.6) { loose(o, p, rnd(0.5), 0.4, -o.side * 2.2, 3); if (p.glass) on.glass(p.cx, p.cy, p.cz, 0, -o.side); } o.hurt = M.dirty = true; }
  function restore(where) {
    let inside = false; if (!where) { X = null; by.length = 0; kept.clear(); mending.length = 0; } for (const o of list) { if (!o.hurt || (where && !where((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2))) continue; if (where) { X = null; by.length = 0; if (o.model) mending.push({ o, t: 0, from: o.model.pos.array.slice(), to: o.model.P }); } inside ||= o.metal ? near(o, 2.2) && !near(o, -2.2) : near(o, 1.8); for (const b of [...o.bays, o.stack]) { b.open = false; b.push = b.bend = 0; } o.hurt = o.falling = o.ran = false; o.cutT = 0; o.said = o.gone = o.torn = 0; o.enter = o.by = o.rising = null; const m = o.model; if (!m) continue; clear(m); m.boom = 0; m.pos.array.set(m.P); m.nor.array.set(m.N); for (const b of [m.pos, m.nor]) { b.clearUpdateRanges(); b.addUpdateRange(0, b.array.length); b.needsUpdate = true; } for (const p of m.list) { p.st = p.fall = p.droop = p.dug = p.hits = 0; p.set = p.solid = p.moved = false; if (p.pile) p.n = 0; } if (o.shows) { dress(o); if (where) mending.at(-1).to = m.pos.array.slice(); } }
    return inside;
  }
  for (const o of list) if (o.metal) make(o);
  // as it was before, at once, and nothing lerped
  function whole(o) { if (!o.model) return; o.hurt = true; restore((x, z) => x === (o.x0 + o.x1) / 2 && z === (o.z0 + o.z1) / 2); for (let i = mending.length; i--;) if (mending[i].o === o) mending.splice(i, 1); }
  // how much of it is not where it belongs, 0 to 1
  const missing = (o) => { const M = o.model; if (!M || !o.hurt) return 0; let n = 0, k = 0; for (const p of M.list) { if (p.fixed || (p.when && o.shows && !o.shows(p))) continue; n++; if (p.st) k++; } return k / Math.max(1, n); };
  // a wreck that somebody else made, all at once: some stumps of wall, and the rest lying about. Nothing moves and nothing is heard
  function ruin(o) {
    make(o); const M = o.model; if (!M.blown) { M.blown = true; M.mesh.geometry.boundingSphere.radius += 34; } o.hurt = o.falling = true; o.said = 3; M.dirty = false; for (const b of o.bays) if (!b.solid && Math.random() < 0.74) b.open = true; if (Math.random() < 0.6) o.stack.open = true; let n = M.solid.length; const most = SOLID * 0.62;
    for (const p of M.list) {
      if (p.fixed || p.st || (p.when && o.shows && !o.shows(p))) continue; if (p.bay && !p.loft && (p.bay.solid || !p.bay.open && (p.cy < 1.5 || Math.random() < 0.3))) continue; if (p.kind === 'stack' && !o.stack.open) continue; if (p.loft) o.gone = (o.gone || 0) + 1;
      if (Math.random() < (p.small ? 0.8 : p.kind === 'thing' ? 0 : 0.34) || n > most) { hide(M, p); continue; } place(p); const e = [p.hx, p.hy, p.hz], k = e.indexOf(Math.min(...e)), a = Math.random() * 6.28, r = Math.random() * Math.random() * 7; p.k = k; p.x = clamp(p.cx + Math.cos(a) * r, o.x0 - 6, o.x1 + 6); p.z = clamp(p.cz + Math.sin(a) * r, o.z0 - 5, o.z1 + 5); p.q.setFromUnitVectors(UP[k], Y).premultiply(Q.setFromAxisAngle(Y, Math.random() * 6.28)).premultiply(Q.setFromAxisAngle(A.set(rnd(), 0, rnd()).normalize(), Math.random() * 0.16)); p.y = on.ground(p.x, p.z) + Math.min(1, piled(M, p.x, p.z)) * 0.9 + e[k] + 0.03; write(M, p); settle(o, p); p.t = time - 20; n++;
    }
    flush(M);
  }
  return { list, use, let2, wear, whole, missing, ruin, tools: { write, flush, hide, place, make }, dress(o) { if (o.model) { o.hurt = true; restore((x, z) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1); mending.length = 0; o.model.pos.array.set(o.model.P); dress(o); } }, pane, blast, shot, roof, breach, cut, scoop, tear, mends, near: (o, m, v) => near(o, m, v), most(k) { FLYING = Math.round(MOST * k); SOLID = Math.round(SOLID0 * k); }, set wind(f) { gust = f; }, update, restore, make, collapse(o) { make(o); o.hurt = true; collapse(o); }, rubble, get crossing() { return X; }, get flying() { return list.reduce((n, o) => n + (o.model ? o.model.live.length : 0), 0); }, get solid() { return list.reduce((n, o) => n + (o.model ? o.model.solid.length : 0), 0); } };
}
