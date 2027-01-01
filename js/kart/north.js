// Go-kart test: the land behind the back fence. The woods with the twisting trail and the creek (z -28 to -135), then
// the chain-link fence and the quarry (z -135 to -240). Laid out from ../reference/go-kart/world-map.png, stretched so
// there is room to drive. This file is the numbers: where the paths run, how high the ground is, what is underfoot and
// what is solid. northview.js draws it, in pieces, as you get near.
import * as THREE from 'three';
import { rng } from './mesh.js';
import { bigH, bigAt, keepOff } from './bighill.js';
import { carve } from './creek.js';

export const MUD = 2, PUDDLE = 5, TRAIL = 6, LEAVES = 7, CREEK = 8, GRAVEL = 9, ROCK = 10, ROOTS = 11, GRASS = 0;
export const N = { x0: -96, x1: 64, z0: -244, z1: -28, res: 0.5, gateZ: -135, wx0: -56, wx1: 48 };       // wx = how wide the woods are
const nx = Math.round((N.x1 - N.x0) / N.res) + 1, nz = Math.round((N.z1 - N.z0) / N.res) + 1;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- the paths (metres: x runs right, z toward the street)
// The woods' trail: out of the yard, a berm round to the creek, a straight with rollers, a big berm on the left, back past
// the first clearing over the log, a berm on the right, a long turbo straight, a berm on the left, and up to the gate.
// It keeps the map's order of things but sweeps where the map wriggles, so it can be driven flat out.
export function curve(pts, closed, step) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal'), n = Math.round(c.getLength() / step), P = c.getSpacedPoints(n).map((v) => ({ x: v.x, z: v.z }));
  if (closed) P.pop();
  P.forEach((p, i) => { const a = P[closed ? (i + 1) % P.length : Math.min(P.length - 1, i + 1)], b = P[closed ? (i - 1 + P.length) % P.length : Math.max(0, i - 1)], l = Math.hypot(a.x - b.x, a.z - b.z) || 1; p.tx = (a.x - b.x) / l; p.tz = (a.z - b.z) / l; p.s = i * step; });
  return P;
}
export const trail = curve([[18.3, -20.3], [18.3, -26], [19.4, -32], [24.5, -38], [31, -44], [33.6, -51.5], [29.5, -59], [20, -63], [6, -63.6], [-10, -63.4], [-26, -63], [-37, -65], [-44.2, -70.5], [-45.4, -78], [-40, -84.6], [-30, -87], [-16, -87.2], [0, -86.8], [14, -86.2], [27, -86.4], [36, -89.4], [39.6, -96], [36, -103], [26, -106.2], [10, -106.6], [-8, -106.4], [-25, -106.4], [-36.5, -108.2], [-43, -113.6], [-42.6, -120.6], [-35, -125.6], [-22, -126.4], [-7, -124.8], [3, -125], [8.4, -129], [9.6, -135], [9.6, -142]], false, 0.8);
export const creek = curve([[56, -86], [44, -76.5], [34, -70], [25, -60.5], [14, -52], [2, -46.5], [-12, -42.5], [-26, -38], [-42, -37], [-60, -33]], false, 0.9);
export const ring = curve([[10, -151.4], [-8, -151], [-26, -151.6], [-43, -153.6], [-60, -157.8], [-69.8, -167], [-61, -176.4], [-43, -179.4], [-26, -179.6], [-9, -178.6], [8, -177], [24, -175.4], [36.6, -170], [38.2, -160.4], [27, -153.6]], true, 0.9);
// the quarry's playful line: small jumps beside the big ones, then a banked turn round the pond and back onto the road
export const line2 = curve([[-56, -172.6], [-46, -173.2], [-30, -173.2], [-12, -173], [2, -172.6], [12, -171], [17.6, -165.6], [14.6, -159.4], [4, -155.8]], false, 0.8);
// the way out of the back of it: over the rim from the top of the right-hand hill climb, down the far side of the hill, round a
// hairpin and along to the arch at the bottom (valley.js has the rest of it)
export const hill = curve([[34.6, -205], [36.4, -213], [39.2, -221.5], [43.4, -230], [48, -238], [52, -246.5], [53.6, -255], [51.6, -264], [45, -272], [34, -278], [20, -283.5], [5, -290], [-10, -298], [-24, -309], [-35, -323], [-39.5, -338], [-35, -352], [-23.5, -361.5], [-9, -365.7], [8, -366.3], [30, -366.3], [55, -366.3], [80, -366.3], [102, -366.3]], false, 0.8);
export const TW = 5.2, RW = 6.4, LW = 3.8;                          // how wide the trail, the quarry's road and that line are
// where the trees stand back and you can go where you like
// (the last one is a hollow by the creek crossing: the beavers' pond fills it)
export const hollow = { x: 26.8, z: -55.2, r: 5.2, dip: 0.34 };
export const clearings = [{ x: -19, z: -88, r: 12.5 }, { x: 13, z: -96.4, r: 11.5 }, { x: -11, z: -116, r: 11.5 }, hollow];
export const clearAt = (x, z, n = clearings.length) => { let k = 0; for (const c of clearings.slice(0, n)) k = Math.max(k, sst(c.r + 1.5, c.r - 2, Math.hypot(x - c.x, z - c.z))); return k; };

const near = (P, x, z) => P.reduce((a, q) => ((q.x - x) ** 2 + (q.z - z) ** 2 < (a.x - x) ** 2 + (a.z - z) ** 2 ? q : a));
const gateP = near(trail, 9.6, N.gateZ); export const gate = { x: gateP.x, z: N.gateZ, w: 5.4 };
// jumps: the fallen log on the trail (you can go round it), kickers beside the trail, four big ones round the quarry and a
// line of little ones next to them. hw = half its width, len stretches the yard's shape, small = you never have to hit it
const beside = (P, x, z, off, o) => { const p = pick(P, x, z); return { ...p, x: p.x - p.tz * off, z: p.z + p.tx * off, ...o }; };
const KICK = { h: 0.55, len: 0.5, hw: 1.15, small: true };
export const nJumps = [{ ...pick(trail, 2, -86.8), h: 0.92, len: 0.9, hw: 1.7, log: true },
  // over the creek, coming down from the first straight
  { x: -6, z: -50.6, tx: 0, tz: 1, h: 1.15, len: 0.75, hw: 1.5, small: true, creek: true },
  ...[[-43, -179.4, 2.3], [-4, -178, 2.0], [-28, -151.7, 2.1], [23, -152.6, 2.2]].map(([x, z, h]) => ({ ...pick(ring, x, z), h, len: 1.65, hw: RW / 2 })),
  beside(trail, -22, -63, -4.6, KICK), beside(trail, 20, -86.3, 4.5, KICK), beside(trail, 8, -106.6, -4.6, { ...KICK, h: 0.62 }), beside(trail, -20, -106.4, 4.7, { ...KICK, h: 0.62 }),
  ...[-47, -39.5, -32, -24, -16, -7].map((x, i) => ({ ...pick(line2, x, -173), h: [0.4, 0.46, 0.52, 0.56, 0.6, 0.66][i], len: 0.45, hw: LW / 2 - 0.2, small: true })),
  // the crush lane: a dirt ramp off the road, and three junk cars side by side where it drops you (junk.js)
  { x: -36, z: -161.5, tx: 1, tz: 0, h: 1.6, len: 1.25, hw: 2.3, lane: true }];
export const cars = [{ type: 'sedan', paint: 1, x: -27.4, z: -160.9, yaw: 0.05 }, { type: 'hatch', paint: 1, x: -25.0, z: -162.2, yaw: Math.PI - 0.06 }, { type: 'wagon', paint: 3, x: -22.6, z: -161.0, yaw: 0.03 }, { type: 'pickup', paint: 1, x: 14, z: -181, yaw: 1.2 }, { type: 'pvan', paint: 2, x: -58.6, z: -167.6, yaw: 2.5 }, { type: 'wagon', paint: 0, x: -25.8, z: 50.4, yaw: Math.PI }, { type: 'sedan', paint: 0, x: 107.8, z: 50.6, yaw: Math.PI }];
const inLane = (x, z, m = 0) => (x > -49 && x < -20 && Math.abs(z + 161.5) < 3.4 + m) || cars.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < (3 + m) ** 2);
// rollers: a row of low bumps down one lane of the first straight (the other lane is flat)
export const rollers = Array.from({ length: 6 }, (_, i) => beside(trail, 9 - i * 4.4, -63.5, -1.35, { h: 0.3, hw: 1.15, r: 1.35 }));
// berms: curved dirt walls round the outside of a turn, from one point on a path to another. side = +1 when the outside is
// to the driver's right; w = half the path, so the bank starts inside its edge
export const span = (P, a, b) => { const i = P.indexOf(near(P, ...a)), j = P.indexOf(near(P, ...b)); return i < j ? P.slice(i, j + 1) : [...P.slice(i), ...P.slice(0, j + 1)]; };
const BIN = 1.7, BOUT = 1.5;                                          // the bank starts this far inside the path's edge and tops out this far beyond it (bin, bout)
export const berms = [
  { name: 'creek bend', p: span(trail, [23, -36], [15, -63.2]), side: 1, h: 1.25, w: TW / 2 },
  { name: 'big left', p: span(trail, [-29, -63.3], [-23, -87.1]), side: -1, h: 1.6, w: TW / 2 },
  { name: 'far right', p: span(trail, [27, -86.4], [19, -106.4]), side: 1, h: 1.5, w: TW / 2 },
  { name: 'last left', p: span(trail, [-29, -106.8], [-22, -126.4]), side: -1, h: 1.45, w: TW / 2 },
  { name: 'hill climb bowl', p: span(ring, [-46, -154], [-68.4, -172]), side: -1, h: 2.3, w: RW / 2 - 0.9, bin: 2.3, bout: 2.5 },
  { name: 'far bowl', p: span(ring, [36, -170.6], [22, -152.6]), side: -1, h: 1.9, w: RW / 2, bin: 2.7, bout: 1.8 },
  { name: 'pond turn', p: span(line2, [6, -172.2], [6, -156.4]), side: -1, h: 1.25, w: LW / 2 },
].map((b) => { let cx = 0, cz = 0; for (const q of b.p) { cx += q.x / b.p.length; cz += q.z / b.p.length; } return { bin: BIN, bout: BOUT, ...b, cx, cz, R: Math.max(...b.p.map((q) => Math.hypot(q.x - cx, q.z - cz))) + b.w + 7.5 }; });
// where a point is on a berm: how high the dirt is there, how much it is a bank under you (0..1), and which way it runs
export function bermOn(list, x, z) {
  let best = null;
  for (const b of list) {
    if (Math.abs(x - b.cx) > b.R || Math.abs(z - b.cz) > b.R) continue;
    let bi = 0, bd = 1e9; for (let i = 0; i < b.p.length; i++) { const d = (b.p[i].x - x) ** 2 + (b.p[i].z - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    const p = b.p[bi], v = (-(x - p.x) * p.tz + (z - p.z) * p.tx) * b.side, along = (x - p.x) * p.tx + (z - p.z) * p.tz, n = b.p.length;
    if (v < b.w - b.bin || v > b.w + b.bout + 2.4 + b.bin * 0.4 || (bi === 0 && along < -4) || (bi === n - 1 && along > 4)) continue;
    const i = bi + along / 0.8, end = sst(-1, 6, i) * sst(n, n - 6, i), t = (v - (b.w - b.bin)) / (b.bin + b.bout), h = b.h * end * (t < 1 ? t * t * (1.35 - 0.35 * t) : 1 - sst(1.05, 1.75, t));
    if (!best || h > best.h) best = { h, k: end * sst(0.06, 0.3, t) * sst(1.35, 1.05, t), t, tx: p.tx, tz: p.tz, side: b.side, nx: -p.tz * b.side, nz: p.tx * b.side, b };
  }
  return best;
}
export const bermAt = (x, z) => bermOn(berms, x, z);
export function pick(P, x, z) { const p = near(P, x, z); return { x: p.x, z: p.z, tx: p.tx, tz: p.tz }; }
export const prof = (u) => { if (u < -4.2 || u > 2.3) return 0; if (u < 0.9) { const t = (u + 4.2) / 5.1; return Math.pow(t, 1.6) * (1 - 0.15 * (1 - t)); } const t = (u - 0.9) / 1.4; return 1 - t * t * (3 - 2 * t); };

// roots: little ridges across the trail, in bunches beside big trees
const R0 = rng(77);
export const roots = []; export const rootSpots = [14, 78, 116, 160, 236, 262, 330, 372].map((m) => Math.min(trail.length - 12, Math.round(m / 0.8))).filter((i) => clearAt(trail[i].x, trail[i].z) < 0.1 && !bermAt(trail[i].x - trail[i].tz * 3, trail[i].z + trail[i].tx * 3) && !bermAt(trail[i].x + trail[i].tz * 3, trail[i].z - trail[i].tx * 3)).map((i) => { const p = trail[i], side = R0() < 0.5 ? -1 : 1, ox = p.x - p.tz * side * (TW / 2 + 0.75), oz = p.z + p.tx * side * (TW / 2 + 0.75);
  // (they reach in over the trail's edge and stop: the middle is clean)
  for (let k = 0; k < 4; k++) { const off = (k - 1.5) * (0.75 + R0() * 0.35), a = (R0() - 0.5) * 0.5; roots.push({ x: ox + p.tx * off, z: oz + p.tz * off, tx: p.tx * Math.cos(a) - p.tz * Math.sin(a), tz: p.tz * Math.cos(a) + p.tx * Math.sin(a), h: 0.07 + R0() * 0.045, l: 1.45, side }); } return { x: ox, z: oz, side, tree: { x: p.x - p.tz * side * (TW / 2 + 2.5), z: p.z + p.tx * side * (TW / 2 + 2.5) } }; });

// the path out through the west side of the woods, from the clearing to THE BOTTLENECK's gate (raceway.js)
export const lane = curve([[-21, -92.5], [-26, -96], [-33, -97.2], [-45, -96.7], [-57, -97], [-60, -97]], false, 0.8), LANE = 4.6; export const laneDist = (x, z) => (x > -20 || z > -88 || z < -106 || z < -300 ? 99 : lane.reduce((b, p) => Math.min(b, Math.hypot(p.x - x, p.z - z)), 99));

// ---------------------------------------------------------------- the quarry's shape
const Q = { x: -16, z: -170, a: 60, b: 27 }; export const TOP = 13.5;
// how far outside the pit's floor a point is, along the line from its middle (negative = on the floor)
export const pit = (x, z) => { const dx = x - Q.x, dz = z - Q.z, r = Math.hypot(dx / Q.a, dz / Q.b); return r < 1e-3 ? -26 : (r - 1) * Math.hypot(dx, dz) / r; };
// on one of the two hill climbs (only there does a slope beat the engine)
export const climbing = (x, z) => bigAt(x, z) === 'lane' || climbs.some((c) => { const u = (x - c.x) * c.tx + (z - c.z) * c.tz; return u > -3 && u < c.l + 1 && Math.abs(-(x - c.x) * c.tz + (z - c.z) * c.tx) < c.hw + 1.4; });
export const pond = { x: -7.6, z: -162.5, rx: 10, rz: 5, y: -3.0 };
export const climbs = [[-61, -187.4, -58.5, -207.2], [29, -187.2, 35, -206.2]].map(([x, z, x1, z1]) => { const l = Math.hypot(x1 - x, z1 - z); return { x, z, tx: (x1 - x) / l, tz: (z1 - z) / l, l, hw: 3.3 }; });
export const piles = [{ x: -24, z: -190, r: 4.2, h: 2.3, a: 1 }, { x: 13.5, z: -187.5, r: 4.4, h: 2.5, a: 1 }, { x: 28.6, z: -164.6, r: 2.8, h: 1.5, a: 1 }, { x: -31, z: -168.3, r: 2.6, h: 1.3, a: 1 }];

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
const dTrail = field([[trail, false]], 6), dCreek = field([[creek, false]], 6), dRing = field([[ring, true], [[{ x: gate.x, z: -130 }, { x: gate.x, z: -151 }], false]], 7), dLine = field([[line2, false]], 5), dHill = field([[hill, false]], 7);
const H = new Float32Array(nx * nz), SU = new Uint8Array(nx * nz);
const roll = (x, z) => (0.34 * Math.sin(x * 0.11 + 1) * Math.sin(z * 0.09) + 0.2 * Math.sin(x * 0.23 - z * 0.17)) * sst(-29, -42, z) * sst(-133, -120, z);
// (below the beavers' dam the creek runs in a deeper cut, so the dam has something to stand in and the water somewhere to go)
const cutAt = (x) => 0.55 * sst(24.5, 19.5, x) * sst(-14, 12, x);
export const creekY = (x, z) => roll(x, z) - 0.2 - cutAt(x);
// low rises that keep the pond in one place: from the dam's far end over to the berm, and from its near end across the trail
const RIMS = [[[21.6, -50.8], [24, -47.6], [28.5, -45.4], [33, -44.2], [37, -43]], [[15.2, -60], [16.2, -62.6], [16.4, -67]]], RIM = 0.3;
const rimAt = (x, z) => { let d = 9; for (const P of RIMS) for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; };

(function shape() {
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = N.x0 + i * N.res, z = N.z0 + j * N.res, k = j * nx + i; let h, s;
    if (z > N.gateZ) {                       // ---- the woods
      const dt = dTrail[k], dc = dCreek[k], on = sst(TW / 2 + 0.6, TW / 2 - 0.5, dt);
      h = roll(x, z) - 0.09 * on * sst(-28, -33, z) + (1 - on) * sst(-28, -31, z) * (0.055 * Math.sin(x * 1.7 + z * 0.4) * Math.sin(z * 1.9 - x * 0.5) + 0.05);
      { const q = cutAt(x); h -= sst(3.4 + q * 1.6, 0.9, dc) * (lerp(0.62, 0.4, on) + q); h -= hollow.dip * (1 - on) * sst(hollow.r + 1, 1, Math.hypot(x - hollow.x, z - hollow.z)); }
      if (x > 8 && x < 45 && z > -75 && z < -35) { const d = rimAt(x, z), top = RIM - 0.6 * sst(0.6, 6.5, d); if (d < 6.5) { const k = clamp(0.5 + (top - h) / 0.3) * sst(1.6, 4, dc); h = lerp(h, top, k) + 0.075 * k * (1 - k); } }
      if (x > 54 && z < -66) h = lerp(h, carve(x, z, h), sst(54, 57, x));          // (the creek comes in from outside here)
      const cl = clearAt(x, z); h -= cl * (1 - on) * 0.05 * Math.sin(x * 1.7 + z * 0.4) * Math.sin(z * 1.9 - x * 0.5);          // (a clearing is smoother)
      const la = laneDist(x, z); if (la < LANE / 2 + 1) h -= (1 - on) * sst(LANE / 2 + 1, LANE / 2 - 0.6, la) * (0.05 + 0.055 * Math.sin(x * 1.7 + z * 0.4) * Math.sin(z * 1.9 - x * 0.5));
      s = dc < 1.75 ? CREEK : dt < TW / 2 || cl > 0.45 || la < LANE / 2 ? TRAIL : LEAVES;
      for (const r of rollers) { const dx = x - r.x, dz = z - r.z, u = dx * r.tx + dz * r.tz, v = Math.abs(-dx * r.tz + dz * r.tx); if (Math.abs(u) < 2.2 && v < 2.2) h += r.h * Math.max(0, Math.cos(u / 2.2 * Math.PI / 2)) ** 2 * sst(r.hw + 0.8, r.hw - 0.2, v); }
      if (z > -29.5 && dt >= TW / 2) s = GRASS;
    } else {                                 // ---- the quarry
      const e = pit(x, z), wall = sst(-160, -174, z), dr = dRing[k];
      h = -2.5 * (1 - sst(-7, 0.5, e));
      let t = 0; for (let q = 0; q < 3; q++) t += TOP / 3 * sst(q * 9 + 0.4, q * 9 + 1.8, e + 0.7 * Math.sin(x * 0.31 + z * 0.12 + q * 2) + 0.35 * Math.sin(x * 0.83 - z * 0.7));
      h += t * wall + (e < 0 ? 0.07 * Math.sin(x * 0.9) * Math.sin(z * 1.1 + 1) : 0);
      const pd = Math.hypot((x - pond.x) / pond.rx, (z - pond.z) / pond.rz); h -= 1.05 * sst(1.25, 0.45, pd) * (e < 0 ? 1 : 0);
      s = e < 0.4 ? GRAVEL : wall > 0.3 ? ROCK : dr < RW / 2 ? GRAVEL : LEAVES;
      if (e < 0 && dr > RW / 2 + 1 && Math.sin(x * 0.21 + 2) * Math.sin(z * 0.27) > 0.62) s = ROCK;            // bare rock showing through the floor
      if (e < 2 && dLine[k] < LW / 2) s = GRAVEL; if (e > 14 && dHill[k] < 4.6) s = GRAVEL;
      if (pd < 1.28) s = MUD; if (pd < 0.97) s = PUDDLE;
      // the hill climbs: a road straight up the terraces, curving up out of the floor
      for (const c of climbs) { const u = (x - c.x) * c.tx + (z - c.z) * c.tz, v = Math.abs(-(x - c.x) * c.tz + (z - c.z) * c.tx); if (u > -5 && u < c.l + 5 && v < 5.2) { const m = sst(4.9, c.hw, v) * sst(-5, -1.5, u) * sst(c.l + 5, c.l + 1.5, u), base = -1.4, S0 = (TOP - base) / c.l, foot = u < -2.5 ? base : u < 2.5 ? base + S0 * (u + 2.5) ** 2 / 10 : base + S0 * u, hr = Math.min(TOP, u < -2.5 ? lerp(h, base, sst(-5, -2.5, u)) : foot); h = lerp(h, hr, m); if (m > 0.5) s = GRAVEL; } }
      { const q = bigAt(x, z); h = bigH(x, z, h); if (q) s = q === 'side' ? ROCK : TRAIL; }                  // the big one (bighill.js)
    }
    // the berms: packed dirt, wherever they are
    { const b = bermAt(x, z); if (b) { h += b.h; if (b.h > 0.03) s = z > N.gateZ && dCreek[k] < 1.75 ? s : TRAIL; } }
    for (const J of nJumps) { const dx = x - J.x, dz = z - J.z; if (dx * dx + dz * dz > 150) continue; const u = (dx * J.tx + dz * J.tz) / J.len, v = Math.abs(-dx * J.tz + dz * J.tx); h += J.h * prof(u) * sst(J.hw + (J.small ? 0.7 : 1.6), J.hw - (J.small ? 0.15 : 0.4), v); if (J.small && z > N.gateZ && v < J.hw + 0.4 && u > -14 && u < 12 && s !== CREEK) s = TRAIL; }
    H[k] = h; SU[k] = s;
  }
}());

const bil = (g, x, z) => { let fx = (x - N.x0) / N.res, fz = (z - N.z0) / N.res; fx = clamp(fx, 0, nx - 1.001); fz = clamp(fz, 0, nz - 1.001); const i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * nx + i; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + nx] * (1 - a) + g[k + nx + 1] * a) * b; };
export const trailDist = (x, z) => bil(dTrail, x, z), creekDist = (x, z) => bil(dCreek, x, z), ringDist = (x, z) => bil(dRing, x, z), lineDist = (x, z) => bil(dLine, x, z), hillDist = (x, z) => bil(dHill, x, z), groundN = (x, z) => bil(H, x, z);
// room kept clear round the kickers: a run-up and somewhere to land
const kickRoom = (x, z, w) => nJumps.some((J) => { if (!J.small || J.z < N.gateZ) return false; const dx = x - J.x, dz = z - J.z, u = dx * J.tx + dz * J.tz; return u > (J.creek ? -14 : -8) && u < (J.creek ? 20 : 14) && Math.abs(-dx * J.tz + dz * J.tx) < J.hw + w; });
const offBerm = (x, z, m = 0.9) => { for (const [a, b] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) { const q = bermAt(x + a, z + b); if (q && q.h > 0.02) return false; } return true; };
let rootBump = 1; export const setRoots = (v) => { rootBump = v; };
export function pileAt(x, z) { for (const p of piles) { const d = Math.hypot(x - p.x, z - p.z), r = p.r * (1 + (1 - p.a) * 0.45); if (d < r) return p; } return null; }
export function heightN(x, z) {
  let h = bil(H, x, z);
  if (z > N.gateZ) { if (bil(dTrail, x, z) < TW / 2 + 3) for (const r of roots) { const dx = x - r.x, dz = z - r.z, u = dx * r.tx + dz * r.tz; if (u > -0.35 && u < 0.35 && Math.abs(-dx * r.tz + dz * r.tx) < r.l) h += r.h * rootBump * Math.exp(-u * u / 0.012); } }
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
const BANK = [[12.3, -59.1, 0.9, 1], [7.4, -59.7, 0.88, 1], [27.6, -46.6, 0.95, 1], [24.6, -51.4, 0.74], [29.8, -50.6, 0.78], [23.6, -54.7, 0.68], [20.3, -49.4, 0.76], [17.6, -48.3, 0.7], [14.3, -57.2, 0.74], [13.5, -45.5, 0.76], [9.6, -54.6, 0.72], [8.6, -45.0, 0.74], [25.4, -49.3, 0.7], [16.6, -46.9, 0.68], [6.4, -53.4, 0.7], [35.2, -65.6, 0.74], [36.6, -68.0, 0.7]];
export function init({ circle, box, line, prop, drop }) {
  const R = rng(404), taken = [];
  const clear = (x, z, r) => taken.every((t) => (t.x - x) ** 2 + (t.z - z) ** 2 > (t.r + r) ** 2), take = (x, z, r) => taken.push({ x, z, r });
  const tree = (x, z, s, big = false) => { const t = { x, z, s, a: R() * 6.28, big, c: R() }; trees.push(t); t.col = circle(x, z, (big ? 0.62 : 0.4) * s, 'tree'); take(x, z, 1.1 * s); };
  for (const r of rootSpots) tree(r.tree.x, r.tree.z, 1.25, true);
  // the tree with the rope swing, and the one with the fort, each a little off the trail
  const nextTo = (x, z, off) => { const p = near(trail, x, z); return { x: p.x - p.tz * off, z: p.z + p.tx * off }; };
  { const p = nextTo(-4, -63.5, 6.2), q = nextTo(-4, -63.5, 3.9); tree(p.x, p.z, 1.45, true); Object.assign(swing, { x: q.x, z: q.z, tx: p.x, tz: p.z }); take(q.x, q.z, 1.6); }
  { const p = nextTo(-3, -87, -6.6), q = nextTo(-3, -87, -4.5); tree(p.x, p.z, 1.6, true); Object.assign(fort, { x: p.x, z: p.z, a: Math.atan2(q.x - p.x, q.z - p.z) }); prop('ladder', q.x, q.z, fort.a); take(q.x, q.z, 1.2); }
  // the big ones the map shows by the bends, then the rest, thick
  for (let z = -31; z > N.gateZ + 3; z -= 5.2) for (let x = N.wx0 + 1; x < N.wx1; x += 5.2) {
    const px = x + (R() - 0.5) * 3.2, pz = z + (R() - 0.5) * 3.2, d = trailDist(px, pz), c = creekDist(px, pz), s = 0.85 + R() * 0.6, edge = px < N.wx0 + 6 || px > N.wx1 - 6;
    if (d < TW / 2 + 1.9 + 0.4 * s || clearAt(px, pz, 3) > (R() < 0.04 ? 0.6 : 0.02) || kickRoom(px, pz, 1.6) || !offBerm(px, pz, 1.3) || c < 2.6 || (Math.abs(px - gate.x) < 6 && pz < N.gateZ + 8) || !clear(px, pz, 1.3) || (!edge && R() < 0.2)) continue;
    tree(px, pz, s);
  }
  // round the quarry: along the front, and up on the rim
  for (let z = -139; z > N.z0 + 2; z -= 5) for (let x = N.x0 + 2; x < N.x1 - 1; x += 5) {
    const px = x + (R() - 0.5) * 3, pz = z + (R() - 0.5) * 3, e = pit(px, pz), wall = sst(-160, -174, pz);
    if (e < (wall > 0.3 ? 30 : 4.5) || !offBerm(px, pz, 2) || ringDist(px, pz) < RW / 2 + 2 || (Math.abs(px - gate.x) < 7 && pz > -150) || climbs.some((c) => { const u = (px - c.x) * c.tx + (pz - c.z) * c.tz, v = Math.abs(-(px - c.x) * c.tz + (pz - c.z) * c.tx); return u > c.l - 3 && u < c.l + 13 && v < 6; }) || R() < 0.15) continue; if (hillDist(px, pz) < 6.9 || keepOff(px, pz, 1)) { R(); R(); R(); continue; }          // (the road over the top)
    tree(px, pz, 0.8 + R() * 0.5);
  }
  const rock = (x, z, s, solid = true) => { const it = { x, z, s, a: R() * 6.28, sq: 0.6 + R() * 0.35, c: R() }; if (inLane(x, z, s) || keepOff(x, z, s) || (z < -200 && hillDist(x, z) < 5.8 + s)) return; rocks.push(it); if (solid) it.col = circle(x, z, s * 0.86, 'rock'); take(x, z, s); };
  for (let i = 8; i < trail.length - 14; i += 12 + ((R() * 16) | 0)) { const p = trail[i], sd = R() < 0.5 ? -1 : 1, s = 0.3 + R() * 0.45, off = sd * (TW / 2 + 1.2 + s + R() * 0.8), x = p.x - p.tz * off, z = p.z + p.tx * off; if (clear(x, z, s + 0.2) && trailDist(x, z) > TW / 2 + s + 0.9 && clearAt(x, z, 3) < 0.05 && !kickRoom(x, z, s + 0.8) && offBerm(x, z)) rock(x, z, s); }
  for (let i = 0; i < creek.length; i += 2) for (const sd of [-1, 1]) if (R() < 0.62) { const p = creek[i], s = 0.22 + R() * 0.5, off = sd * (1.9 + R() * 0.7), x = p.x - p.tz * off, z = p.z + p.tx * off; if (trailDist(x, z) > TW / 2 + s + 1.1 && offBerm(x, z) && !kickRoom(x, z, 1.6 + s) && x > N.wx0 && x < N.wx1) rock(x, z, s, s > 0.36); }
  for (let k = 0; k < 90; k++) { const x = N.x0 + 6 + R() * 146, z = -141 - R() * 90, e = pit(x, z); if (ringDist(x, z) < RW / 2 + 1.5 || lineDist(x, z) < LW / 2 + 1.6 || !offBerm(x, z, 1.6) || climbs.some((c) => { const u = (x - c.x) * c.tx + (z - c.z) * c.tz; return u > -26 && u < c.l + 9 && Math.abs(-(x - c.x) * c.tz + (z - c.z) * c.tx) < 5.8; }) || Math.hypot((x - pond.x) / pond.rx, (z - pond.z) / pond.rz) < 1.1 || piles.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 2) || Math.hypot(x + 39, z + 189.5) < 8 || (z < -186 && Math.abs(x + 2) < 14) || !clear(x, z, 1)) continue; if (Math.abs(groundN(x + 0.9, z) - groundN(x - 0.9, z)) + Math.abs(groundN(x, z + 0.9) - groundN(x, z - 0.9)) > 1.1) continue; if (e > -5 || R() < 0.2) rock(x, z, 0.4 + R() * (e > -2 ? 1.0 : 0.5)); }
  for (let a = 0; a < 6.28; a += 0.36) { const x = pond.x + Math.cos(a) * pond.rx * 1.18, z = pond.z + Math.sin(a) * pond.rz * 1.22; if (R() < 0.55 && ringDist(x, z) > RW / 2 + 0.6) rock(x, z, 0.25 + R() * 0.3, false); }
  for (let k = 0; k < 420 && bushes.length < 170; k++) { const x = N.wx0 + 2 + R() * (N.wx1 - N.wx0 - 4), z = -30 - R() * 103, s = 0.5 + R() * 0.45, d = trailDist(x, z); if (d < TW / 2 + 0.7 + s || clearAt(x, z, 3) > 0.02 || kickRoom(x, z, s + 0.4) || !offBerm(x, z) || creekDist(x, z) < 2.4 || !clear(x, z, s * 0.7) || (Math.abs(x - gate.x) < 4 && z < -128)) continue; bushes.push({ x, z, s, a: R() * 6.28, c: R() }); take(x, z, s * 0.8); }
  // a tangle down both edges of the woods, so you cannot see out of them
  for (let z = -30; z > N.gateZ + 1; z -= 1.9) for (const x of [N.wx0 - 0.6, N.wx1 + 0.6]) bushes.push({ x: x + (R() - 0.5) * 0.8, z, s: 1.5 + R() * 0.8, a: R() * 6.28, c: R() * 0.6, wall: true });
  for (let k = 0; k < 400 && saplings.length < 46; k++) { const near = R() < 0.6, p = trail[(R() * trail.length) | 0], off = (R() < 0.5 ? -1 : 1) * (TW / 2 + 0.9 + R() * 2.4), x = near ? p.x - p.tz * off : N.wx0 + 4 + R() * 96, z = near ? p.z + p.tx * off : -32 - R() * 98; if (z > -30 || z < N.gateZ + 3 || trailDist(x, z) < TW / 2 + 0.7 || clearAt(x, z, 3) > 0.02 || kickRoom(x, z, 0.5) || !offBerm(x, z, 0.5) || creekDist(x, z) < 2.1 || !clear(x, z, 0.5)) continue; saplings.push({ x, z, s: 0.8 + R() * 0.5, a: R() * 6.28 }); take(x, z, 0.5); }
  // loose rocks on the quarry floor, that clatter off
  for (let k = 0, n = 0; k < 200 && n < 34; k++) { const a = R() * 6.28, q = Math.sqrt(R()) * 0.93, x = Q.x + Math.cos(a) * Q.a * q, z = Q.z + Math.sin(a) * Q.b * q; if (Math.hypot((x - pond.x) / pond.rx, (z - pond.z) / pond.rz) < 1.3 || piles.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 0.6) || climbs.some((c) => { const u = (x - c.x) * c.tx + (z - c.z) * c.tz; return u > -24 && u < 5 && Math.abs(-(x - c.x) * c.tz + (z - c.z) * c.tx) < 3; }) || lineDist(x, z) < LW / 2 + 0.7 || ringDist(x, z) < 2 || !offBerm(x, z) || !clear(x, z, 0.4)) continue; const a2 = R() * 6; if (!inLane(x, z) && !keepOff(x, z)) prop('stone', x, z, a2); n++; }
  // the gate and its sign, the chain-link fence, the edges of the world
  for (const s of [-1, 1]) prop('gate', gate.x + s * 1.34, gate.z, 0); prop('sign', gate.x - 0.2, gate.z + 0.12, 0);
for (const [a, b] of [[N.x0 + 2, gate.x - gate.w / 2], [gate.x + gate.w / 2, N.x1 - 2]]) for (let n = Math.round((b - a) / 3), k = 0; k < n; k++) prop('link', a + (b - a) * (k + 0.5) / n, gate.z, 0, { sx: (b - a) / n / 3 });
  // outside the woods there is only a thicket behind the wire
  for (const [a, b] of [[N.x0 + 1, N.wx0], [N.wx1, N.x1 - 1]]) { for (let x = a; x < b; x += 1.7) bushes.push({ x, z: gate.z + 1.9 + (R() - 0.5) * 0.5, s: 1.4 + R() * 0.6, a: R() * 6.28, c: R() * 0.6, wall: true }); }
  circle(gate.x - gate.w / 2, gate.z, 0.1, 'chain'); circle(gate.x + gate.w / 2, gate.z, 0.1, 'chain');
  // (and the creek runs in and out through it)
  for (let i = bushes.length; i--;) if (bushes[i].wall && creekDist(bushes[i].x, bushes[i].z) < 2.7) bushes.splice(i, 1);
  // (nothing stands on the lane, and there is a gap in the tangle at the end of it)
  { const off = (l, m) => { for (let i = l.length; i--;) { const t = l[i]; if (t.wall ? t.x < -50 && Math.abs(t.z + 97) < 8.4 : laneDist(t.x, t.z) < LANE / 2 + m * (t.s || 1) || (t.x < -45 && Math.abs(t.z + 97) < 8)) { if (t.col) drop(t.col); l.splice(i, 1); } } }; off(trees, 1.15); off(bushes, 0.9); off(saplings, 0.4); }
  // (none of it is solid: the tangle is only bushes, and beyond the quarry's two ends the county goes on)
  // small trees along the creek and in the hollow, for the beavers (over = one that can come down across the trail)
  for (const [x, z, s, over] of BANK) { const t = { x, z, s, a: x * 7 % 6.28, big: false, c: Math.abs(x * z) % 1, bank: true, over: !!over }; trees.push(t); t.col = circle(x, z, 0.4 * s, 'tree'); }
  // the machines
  box(TRUCK.x, TRUCK.z, 3.3, 1.45, TRUCK.a, 'machine'); for (const [u, r, t] of [[-6.6, 1.15, 0.2], [-2.4, 0.3, 0.6], [2.0, 0.3, 2], [5.6, 0.3, 3], [6.9, 1.25, 4.6]]) circle(BELT.x + Math.cos(BELT.a) * u, BELT.z + Math.sin(BELT.a) * u, r, 'machine', t);
}
export const TRUCK = { x: -39.5, z: -189.6, a: 0.12 }, BELT = { x: -3, z: -191.5, a: -0.08 };
export const areaOf = (z) => (z < N.gateZ - 0.5 ? 'quarry' : z < -26 ? 'woods' : 'yard');
const first = trail.find((p) => p.z < -30.5);
export const starts = { woods: { x: first.x, z: first.z, yaw: Math.atan2(first.tx, first.tz) }, quarry: { x: gate.x, z: gate.z - 5, yaw: Math.PI } };
