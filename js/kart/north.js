// Go-kart test: the land behind the back fence. The woods with the twisting trail and the creek (z -28 to -135), then
// the chain-link fence and the quarry (z -135 to -240). Laid out from ../reference/go-kart/world-map.png, stretched so
// there is room to drive. This file is the numbers: where the paths run, how high the ground is, what is underfoot and
// what is solid. northview.js draws it, in pieces, as you get near.
import * as THREE from 'three';
import { rng } from './mesh.js';

export const MUD = 2, PUDDLE = 5, TRAIL = 6, LEAVES = 7, CREEK = 8, GRAVEL = 9, ROCK = 10, ROOTS = 11, GRASS = 0;
export const N = { x0: -96, x1: 64, z0: -244, z1: -28, res: 0.5, gateZ: -135, wx0: -56, wx1: 48 };       // wx = how wide the woods are
const nx = Math.round((N.x1 - N.x0) / N.res) + 1, nz = Math.round((N.z1 - N.z0) / N.res) + 1;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- the paths (map pixels → metres)
const WP = ([px, py]) => [(px - 594) * 0.105, -25 - (905 - py) * 0.2037], QP = ([px, py]) => [(px - 621) * 0.15, -140 - (360 - py) * 0.297];
function curve(pts, closed, step) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal'), n = Math.round(c.getLength() / step), P = c.getSpacedPoints(n).map((v) => ({ x: v.x, z: v.z }));
  if (closed) P.pop();
  P.forEach((p, i) => { const a = P[closed ? (i + 1) % P.length : Math.min(P.length - 1, i + 1)], b = P[closed ? (i - 1 + P.length) % P.length : Math.max(0, i - 1)], l = Math.hypot(a.x - b.x, a.z - b.z) || 1; p.tx = (a.x - b.x) / l; p.tz = (a.z - b.z) / l; p.s = i * step; });
  return P;
}
export const trail = curve([[768, 928], [768, 905], [774, 874], [822, 850], [790, 820], [700, 836], [640, 824], [585, 800], [470, 776], [330, 778], [236, 756], [250, 716], [370, 704], [520, 724], [640, 738], [694, 700], [630, 662], [520, 660], [440, 664], [330, 676], [220, 692], [145, 655], [180, 610], [300, 590], [420, 606], [530, 582], [650, 574], [744, 560], [748, 520], [645, 505], [590, 474], [640, 444], [716, 436], [728, 408], [690, 390], [685, 365], [685, 345]].map(WP), false, 0.8);
export const creek = curve([[1080, 600], [935, 648], [865, 700], [800, 758], [700, 786], [585, 802], [480, 828], [380, 856], [240, 852], [60, 872]].map(WP), false, 0.9);
export const ring = curve([[9.6, -146], [2, -150.5], [-20, -152], [-43, -154.5], [-62, -159], [-70.5, -167.5], [-57, -174.5], [-35, -178.5], [-11.5, -177.5], [6, -173], [24, -174.5], [38, -169], [36, -160], [21, -156]], true, 0.9);
export const TW = 3.3, RW = 6.4;                                     // how wide the trail and the quarry's road are

const near = (P, x, z) => P.reduce((a, q) => ((q.x - x) ** 2 + (q.z - z) ** 2 < (a.x - x) ** 2 + (a.z - z) ** 2 ? q : a));
const gateP = near(trail, 9.6, N.gateZ); export const gate = { x: gateP.x, z: N.gateZ, w: 5.4 };
// jumps: the fallen log on the trail, and four big ones round the quarry (len stretches the yard's shape)
export const nJumps = [{ ...pick(trail, ...WP([478, 662])), h: 0.92, len: 0.9, hw: TW / 2 + 0.2, log: true }, ...[[250, 250, 2.3], [335, 310, 2.1], [545, 232, 2.0], [760, 305, 2.2]].map(([a, b, h]) => ({ ...pick(ring, ...QP([a, b])), h, len: 1.65, hw: RW / 2 }))];
function pick(P, x, z) { const p = near(P, x, z); return { x: p.x, z: p.z, tx: p.tx, tz: p.tz }; }
const prof = (u) => { if (u < -4.2 || u > 2.3) return 0; if (u < 0.9) { const t = (u + 4.2) / 5.1; return Math.pow(t, 1.6) * (1 - 0.15 * (1 - t)); } const t = (u - 0.9) / 1.4; return 1 - t * t * (3 - 2 * t); };

// roots: little ridges across the trail, in bunches beside big trees
const R0 = rng(77);
export const roots = []; export const rootSpots = [30, 62, 96, 128, 168, 201, 226, 252].map((s) => Math.min(trail.length - 12, Math.round(s / 0.8))).map((i) => { const p = trail[i], side = R0() < 0.5 ? -1 : 1; for (let k = 0; k < 4; k++) { const off = (k - 1.5) * (0.75 + R0() * 0.35), a = (R0() - 0.5) * 0.7; roots.push({ x: p.x + p.tx * off, z: p.z + p.tz * off, tx: p.tx * Math.cos(a) - p.tz * Math.sin(a), tz: p.tz * Math.cos(a) + p.tx * Math.sin(a), h: 0.075 + R0() * 0.05, l: TW / 2 + 0.7, side }); } return { x: p.x, z: p.z, side, tree: { x: p.x - p.tz * side * (TW / 2 + 1.25), z: p.z + p.tx * side * (TW / 2 + 1.25) } }; });

// ---------------------------------------------------------------- the quarry's shape
const Q = { x: -18, z: -170, a: 52, b: 26 }; export const TOP = 13.5;
// how far outside the pit's floor a point is, along the line from its middle (negative = on the floor)
export const pit = (x, z) => { const dx = x - Q.x, dz = z - Q.z, r = Math.hypot(dx / Q.a, dz / Q.b); return r < 1e-3 ? -26 : (r - 1) * Math.hypot(dx, dz) / r; };
export const pond = { x: -7.6, z: -162.5, rx: 10.5, rz: 5.6, y: -3.0 };
export const climbs = [[-61, -183.6, -58.5, -203.4], [30, -179.2, 36, -198.2]].map(([x, z, x1, z1]) => { const l = Math.hypot(x1 - x, z1 - z); return { x, z, tx: (x1 - x) / l, tz: (z1 - z) / l, l, hw: 3.3 }; });
export const piles = [{ x: -25, z: -187.5, r: 4.2, h: 2.3, a: 1 }, { x: 13, z: -183.5, r: 4.6, h: 2.6, a: 1 }, { x: 35.5, z: -156.5, r: 2.8, h: 1.5, a: 1 }, { x: -72, z: -178, r: 2.8, h: 1.4, a: 1 }];

// ---------------------------------------------------------------- distance to the paths, on a grid
function field(paths, reach) {
  const f = new Float32Array(nx * nz).fill(99);
  for (const [P, closed] of paths) for (let i = 0; i < (closed ? P.length : P.length - 1); i++) {
    const a = P[i], b = P[(i + 1) % P.length], i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - reach - N.x0) / N.res)), i1 = Math.min(nx - 1, Math.ceil((Math.max(a.x, b.x) + reach - N.x0) / N.res)), j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - reach - N.z0) / N.res)), j1 = Math.min(nz - 1, Math.ceil((Math.max(a.z, b.z) + reach - N.z0) / N.res));
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
    for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) { const x = N.x0 + q * N.res, z = N.z0 + j * N.res, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2), d = Math.hypot(a.x + dx * t - x, a.z + dz * t - z), k = j * nx + q; if (d < f[k]) f[k] = d; }
  }
  return f;
}
const dTrail = field([[trail, false]], 6), dCreek = field([[creek, false]], 6), dRing = field([[ring, true], [[{ x: gate.x, z: -130 }, { x: gate.x, z: -147 }], false]], 7);
const H = new Float32Array(nx * nz), SU = new Uint8Array(nx * nz);
const roll = (x, z) => (0.34 * Math.sin(x * 0.11 + 1) * Math.sin(z * 0.09) + 0.2 * Math.sin(x * 0.23 - z * 0.17)) * sst(-29, -42, z) * sst(-133, -120, z);
export const creekY = (x, z) => roll(x, z) - 0.2;

(function shape() {
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = N.x0 + i * N.res, z = N.z0 + j * N.res, k = j * nx + i; let h, s;
    if (z > N.gateZ) {                       // ---- the woods
      const dt = dTrail[k], dc = dCreek[k], on = sst(TW / 2 + 0.6, TW / 2 - 0.5, dt);
      h = roll(x, z) - 0.09 * on * sst(-28, -33, z) + (1 - on) * sst(-28, -31, z) * (0.055 * Math.sin(x * 1.7 + z * 0.4) * Math.sin(z * 1.9 - x * 0.5) + 0.05);
      h -= sst(3.4, 0.9, dc) * lerp(0.62, 0.4, on);
      s = dc < 1.75 ? CREEK : dt < TW / 2 ? TRAIL : LEAVES;
      if (z > -29.5 && dt >= TW / 2) s = GRASS;
    } else {                                 // ---- the quarry
      const e = pit(x, z), wall = sst(-160, -174, z), dr = dRing[k];
      h = -2.5 * (1 - sst(-7, 0.5, e));
      let t = 0; for (let q = 0; q < 3; q++) t += TOP / 3 * sst(q * 9 + 0.4, q * 9 + 1.8, e + 0.7 * Math.sin(x * 0.31 + z * 0.12 + q * 2) + 0.35 * Math.sin(x * 0.83 - z * 0.7));
      h += t * wall + (e < 0 ? 0.07 * Math.sin(x * 0.9) * Math.sin(z * 1.1 + 1) : 0);
      const pd = Math.hypot((x - pond.x) / pond.rx, (z - pond.z) / pond.rz); h -= 1.05 * sst(1.25, 0.45, pd) * (e < 0 ? 1 : 0);
      s = e < 0.4 ? GRAVEL : wall > 0.3 ? ROCK : dr < RW / 2 ? GRAVEL : LEAVES;
      if (e < 0 && dr > RW / 2 + 1 && Math.sin(x * 0.21 + 2) * Math.sin(z * 0.27) > 0.62) s = ROCK;            // bare rock showing through the floor
      if (pd < 1.28) s = MUD; if (pd < 0.97) s = PUDDLE;
      // the hill climbs: a road straight up the terraces, curving up out of the floor
      for (const c of climbs) { const u = (x - c.x) * c.tx + (z - c.z) * c.tz, v = Math.abs(-(x - c.x) * c.tz + (z - c.z) * c.tx); if (u > -5 && u < c.l + 5 && v < 5.2) { const m = sst(4.9, c.hw, v) * sst(-5, -1.5, u) * sst(c.l + 5, c.l + 1.5, u), base = -1.4, S0 = (TOP - base) / c.l, foot = u < -2.5 ? base : u < 2.5 ? base + S0 * (u + 2.5) ** 2 / 10 : base + S0 * u, hr = Math.min(TOP, u < -2.5 ? lerp(h, base, sst(-5, -2.5, u)) : foot); h = lerp(h, hr, m); if (m > 0.5) s = GRAVEL; } }
    }
    for (const J of nJumps) { const dx = x - J.x, dz = z - J.z; if (dx * dx + dz * dz > 150) continue; const u = (dx * J.tx + dz * J.tz) / J.len, v = Math.abs(-dx * J.tz + dz * J.tx); h += J.h * prof(u) * sst(J.hw + 1.6, J.hw - 0.4, v); }
    H[k] = h; SU[k] = s;
  }
}());

const bil = (g, x, z) => { let fx = (x - N.x0) / N.res, fz = (z - N.z0) / N.res; fx = clamp(fx, 0, nx - 1.001); fz = clamp(fz, 0, nz - 1.001); const i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * nx + i; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + nx] * (1 - a) + g[k + nx + 1] * a) * b; };
export const trailDist = (x, z) => bil(dTrail, x, z), creekDist = (x, z) => bil(dCreek, x, z), ringDist = (x, z) => bil(dRing, x, z), groundN = (x, z) => bil(H, x, z);
let rootBump = 1; export const setRoots = (v) => { rootBump = v; };
export function pileAt(x, z) { for (const p of piles) { const d = Math.hypot(x - p.x, z - p.z), r = p.r * (1 + (1 - p.a) * 0.45); if (d < r) return p; } return null; }
export function heightN(x, z) {
  let h = bil(H, x, z);
  if (z > N.gateZ) { if (bil(dTrail, x, z) < TW / 2 + 0.7) for (const r of roots) { const dx = x - r.x, dz = z - r.z, u = dx * r.tx + dz * r.tz; if (u > -0.35 && u < 0.35 && Math.abs(-dx * r.tz + dz * r.tx) < r.l) h += r.h * rootBump * Math.exp(-u * u / 0.012); } }
  else { const p = pileAt(x, z); if (p) { const d = Math.hypot(x - p.x, z - p.z) / (p.r * (1 + (1 - p.a) * 0.45)); h += p.h * p.a * (1 - d) * (1 - 0.25 * d); } }
  return h;
}
export function surfN(x, z) {
  const i = Math.round((x - N.x0) / N.res), j = Math.round((z - N.z0) / N.res); if (i < 0 || j < 0 || i >= nx || j >= nz) return LEAVES;
  const s = SU[j * nx + i];
  if (s === TRAIL) for (const r of rootSpots) if ((x - r.x) ** 2 + (z - r.z) ** 2 < 5) return ROOTS;
  return s;
}
// rock faces: is the ground a circle's width away a wall to something at height y? (Driving off a ledge is fine.)
const DIR = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
export function cliff(x, z, r, y, out) {
  y = Math.max(y, Math.min(y + 0.5, groundN(x, z)));                      // (the nose of a kart going up a hill is lower than the ground it is just meeting)
  let gx = 0, gz = 0, most = 0; for (const [a, b] of DIR) { const up = groundN(x + a * r, z + b * r) - y; if (up > 0.62) { gx += a * up; gz += b * up; most = Math.max(most, up); } }
  if (most) { const l = Math.hypot(gx, gz) || 1; out.push({ nx: -gx / l, nz: -gz / l, depth: Math.min(0.12, (most - 0.62) * 0.25), kind: 'rock' }); }
}

// ---------------------------------------------------------------- where everything stands
// trees, rocks and bushes are placed once, here (so they are solid from the start); they are drawn when you get near
export const trees = [], rocks = [], bushes = [], saplings = [], fort = { x: 0, z: 0 }, swing = { x: 0, z: 0 };
export function init({ circle, box, line, prop }) {
  const R = rng(404), taken = [];
  const clear = (x, z, r) => taken.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > (t.r + r) ** 2), take = (x, z, r) => taken.push({ x, z, r });
  const tree = (x, z, s, big = false) => { trees.push({ x, z, s, a: R() * 6.28, big, c: R() }); circle(x, z, (big ? 0.62 : 0.4) * s, 'tree'); take(x, z, 1.1 * s); };
  for (const r of rootSpots) tree(r.tree.x, r.tree.z, 1.25, true);
  // the tree with the rope swing, and the one with the fort, each a little off the trail
  const beside = (i, off) => { const p = trail[i]; return { x: p.x - p.tz * off, z: p.z + p.tx * off }; };
  { const p = beside(Math.round(80 / 0.8), 4.6), q = beside(Math.round(80 / 0.8), 2.35); tree(p.x, p.z, 1.45, true); Object.assign(swing, { x: q.x, z: q.z, tx: p.x, tz: p.z }); take(q.x, q.z, 1.6); }
  { const p = beside(Math.round(183 / 0.8), -5.2), q = beside(Math.round(183 / 0.8), -3.2); tree(p.x, p.z, 1.6, true); Object.assign(fort, { x: p.x, z: p.z, a: Math.atan2(q.x - p.x, q.z - p.z) }); prop('ladder', q.x, q.z, fort.a); take(q.x, q.z, 1.2); }
  // the big ones the map shows by the bends, then the rest, thick
  for (let z = -31; z > N.gateZ + 3; z -= 4.5) for (let x = N.wx0 + 1; x < N.wx1; x += 4.5) {
    const px = x + (R() - 0.5) * 3.2, pz = z + (R() - 0.5) * 3.2, d = trailDist(px, pz), c = creekDist(px, pz), s = 0.85 + R() * 0.6, edge = px < N.wx0 + 6 || px > N.wx1 - 6;
    if (d < TW / 2 + 1.15 + 0.4 * s || c < 2.6 || (Math.abs(px - gate.x) < 6 && pz < N.gateZ + 8) || !clear(px, pz, 1.3) || (!edge && R() < 0.2)) continue;
    tree(px, pz, s);
  }
  // round the quarry: along the front, and up on the rim
  for (let z = -139; z > N.z0 + 2; z -= 5) for (let x = N.x0 + 2; x < N.x1 - 1; x += 5) {
    const px = x + (R() - 0.5) * 3, pz = z + (R() - 0.5) * 3, e = pit(px, pz), wall = sst(-160, -174, pz);
    if (e < (wall > 0.3 ? 30 : 4.5) || ringDist(px, pz) < RW / 2 + 2 || (Math.abs(px - gate.x) < 7 && pz > -150) || climbs.some((c) => { const u = (px - c.x) * c.tx + (pz - c.z) * c.tz, v = Math.abs(-(px - c.x) * c.tz + (pz - c.z) * c.tx); return u > c.l - 3 && u < c.l + 13 && v < 6; }) || R() < 0.15) continue;
    tree(px, pz, 0.8 + R() * 0.5);
  }
  const rock = (x, z, s, solid = true) => { rocks.push({ x, z, s, a: R() * 6.28, sq: 0.6 + R() * 0.35, c: R() }); if (solid) circle(x, z, s * 0.86, 'rock'); take(x, z, s); };
  for (let i = 8; i < trail.length - 14; i += 5 + ((R() * 9) | 0)) { const p = trail[i], sd = R() < 0.5 ? -1 : 1, s = 0.3 + R() * 0.45, off = sd * (TW / 2 + 0.35 + s), x = p.x - p.tz * off, z = p.z + p.tx * off; if (clear(x, z, s + 0.2) && trailDist(x, z) > TW / 2 + s * 0.8) rock(x, z, s); }
  for (let i = 0; i < creek.length; i += 2) for (const sd of [-1, 1]) if (R() < 0.62) { const p = creek[i], s = 0.22 + R() * 0.5, off = sd * (1.9 + R() * 0.7), x = p.x - p.tz * off, z = p.z + p.tx * off; if (trailDist(x, z) > TW / 2 + s + 0.3 && x > N.wx0 && x < N.wx1) rock(x, z, s, s > 0.36); }
  for (let k = 0; k < 90; k++) { const x = N.x0 + 6 + R() * 146, z = -141 - R() * 90, e = pit(x, z); if (ringDist(x, z) < RW / 2 + 1.5 || climbs.some((c) => { const u = (x - c.x) * c.tx + (z - c.z) * c.tz; return u > -26 && u < c.l + 9 && Math.abs(-(x - c.x) * c.tz + (z - c.z) * c.tx) < 5.8; }) || Math.hypot((x - pond.x) / pond.rx, (z - pond.z) / pond.rz) < 1.1 || piles.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 2) || Math.hypot(x + 38, z + 185) < 8 || (z < -183 && Math.abs(x + 2) < 14) || !clear(x, z, 1)) continue; if (Math.abs(groundN(x + 0.9, z) - groundN(x - 0.9, z)) + Math.abs(groundN(x, z + 0.9) - groundN(x, z - 0.9)) > 1.1) continue; if (e > -5 || R() < 0.2) rock(x, z, 0.4 + R() * (e > -2 ? 1.0 : 0.5)); }
  for (let a = 0; a < 6.28; a += 0.36) { const x = pond.x + Math.cos(a) * pond.rx * 1.18, z = pond.z + Math.sin(a) * pond.rz * 1.22; if (R() < 0.55 && ringDist(x, z) > RW / 2 + 0.6) rock(x, z, 0.25 + R() * 0.3, false); }
  for (let k = 0; k < 420 && bushes.length < 170; k++) { const x = N.wx0 + 2 + R() * (N.wx1 - N.wx0 - 4), z = -30 - R() * 103, s = 0.5 + R() * 0.45, d = trailDist(x, z); if (d < TW / 2 + s * 0.9 || creekDist(x, z) < 2.4 || !clear(x, z, s * 0.7) || (Math.abs(x - gate.x) < 4 && z < -128)) continue; bushes.push({ x, z, s, a: R() * 6.28, c: R() }); take(x, z, s * 0.8); }
  // a tangle down both edges of the woods, so you cannot see out of them
  for (let z = -30; z > N.gateZ + 1; z -= 1.9) for (const x of [N.wx0 - 0.6, N.wx1 + 0.6]) bushes.push({ x: x + (R() - 0.5) * 0.8, z, s: 1.5 + R() * 0.8, a: R() * 6.28, c: R() * 0.6, wall: true });
  for (let k = 0; k < 400 && saplings.length < 46; k++) { const near = R() < 0.6, p = trail[(R() * trail.length) | 0], off = (R() < 0.5 ? -1 : 1) * (TW / 2 + 0.2 + R() * 2.4), x = near ? p.x - p.tz * off : N.wx0 + 4 + R() * 96, z = near ? p.z + p.tx * off : -32 - R() * 98; if (z > -30 || z < N.gateZ + 3 || trailDist(x, z) < TW / 2 + 0.1 || creekDist(x, z) < 2.1 || !clear(x, z, 0.5)) continue; saplings.push({ x, z, s: 0.8 + R() * 0.5, a: R() * 6.28 }); take(x, z, 0.5); }
  // loose rocks on the quarry floor, that clatter off
  for (let k = 0, n = 0; k < 200 && n < 34; k++) { const a = R() * 6.28, q = Math.sqrt(R()) * 0.93, x = Q.x + Math.cos(a) * Q.a * q, z = Q.z + Math.sin(a) * Q.b * q; if (Math.hypot((x - pond.x) / pond.rx, (z - pond.z) / pond.rz) < 1.3 || piles.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 0.6) || climbs.some((c) => { const u = (x - c.x) * c.tx + (z - c.z) * c.tz; return u > -24 && u < 5 && Math.abs(-(x - c.x) * c.tz + (z - c.z) * c.tx) < 3; }) || !clear(x, z, 0.4)) continue; prop('stone', x, z, R() * 6); n++; }
  // the gate and its sign, the chain-link fence, the edges of the world
  for (const s of [-1, 1]) prop('gate', gate.x + s * 1.34, gate.z, 0); prop('sign', gate.x - 0.2, gate.z + 0.12, 0);
  line(N.x0 + 2, gate.z, gate.x - gate.w / 2, gate.z, 0.14, 'chain'); line(gate.x + gate.w / 2, gate.z, N.x1 - 2, gate.z, 0.14, 'chain'); circle(gate.x - gate.w / 2, gate.z, 0.1, 'chain'); circle(gate.x + gate.w / 2, gate.z, 0.1, 'chain');
  box(N.wx0 - 0.5, -81, 0.8, 55, 0, 'bush'); box(N.wx1 + 0.5, -81, 0.8, 55, 0, 'bush');
  box(N.x0 + 1.5, -188, 0.6, 55, 0, 'rock'); box(N.x1 - 1.5, -188, 0.6, 55, 0, 'rock'); box(-16, N.z0 + 1.5, 82, 0.6, 0, 'rock');
  // the machines
  box(TRUCK.x, TRUCK.z, 3.3, 1.45, TRUCK.a, 'machine'); for (const [u, r] of [[-6.6, 1.15], [-2.4, 0.3], [2.0, 0.3], [5.6, 0.3], [6.9, 1.25]]) circle(BELT.x + Math.cos(BELT.a) * u, BELT.z + Math.sin(BELT.a) * u, r, 'machine');
}
export const TRUCK = { x: -39, z: -185.5, a: 0.12 }, BELT = { x: -3, z: -188.5, a: -0.08 };
export const areaOf = (z) => (z < N.gateZ - 0.5 ? 'quarry' : z < -26 ? 'woods' : 'yard');
const first = trail.find((p) => p.z < -30.5);
export const starts = { woods: { x: first.x, z: first.z, yaw: Math.atan2(first.tx, first.tz) }, quarry: { x: gate.x, z: gate.z - 5, yaw: Math.PI } };
