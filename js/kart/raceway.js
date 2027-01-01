// Go-kart test: THE BOTTLENECK, in numbers. A go-kart raceway in the field west of the woods, and from above the whole of it is a
// soda bottle lying on its side: the cap is nearest the woods, then the neck, the shoulders, the body and the bottom. This file says
// where the track runs, how high the ground is, what is underfoot, what is solid and where things stand; racewayview.js draws it,
// trial.js keeps the times.
//
// It is laid out in the bottle's own metres: u runs from the cap (0) to the bottom (about 230), v across it (- = north).
import * as THREE from 'three';
import { carve } from './creek.js';
import { bermOn, groundN } from './north.js';
import { against, ends, spot } from './wallride.js';
import { off } from './roads.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const GRASS = 0, DIRT = 1, MUD = 2, CONCRETE = 3, STREET = 4, PUDDLE = 5, GRAVEL = 9;
export const X0 = -80, ZC = -82, F = { x0: -330, x1: -57, z0: -135, z1: -28 };                    // where u = 0 and v = 0 are; the field, fence to fence
export const at = (u, v) => ({ x: X0 - u, z: ZC + v }), uv = (x, z) => ({ u: X0 - x, v: z - ZC }), inRace = (x, z) => x < F.x1 && x > F.x0 - 20 && z > F.z0 && z < F.z1;
export const GATE = { x: F.x1, z: -97, w: 7.4 };                                                  // the way in from the woods
export const GATE2 = { x: -165, z: F.z1 - 0.6, w: 8 };                                              // and the one in from the street
export const tune = { jumps: 1, wall: 1 };                                                        // (the tuning panel's; main.js keeps it up to date)
export const rider = { y: -99 };                                                                  // how high the kart is: on the bridge or under it

// ---------------------------------------------------------------- the line, once round, from the chequered line
const PTS = [
  [5, 0], [5, -6], [5.2, -12], [8, -18.4], [13.5, -21], [18.8, -19], [23, -15.6],                                   // the cap, and its lip
  [28.5, -17.4], [33.5, -14.6], [38.5, -17],                                                                          // the chicane
  [42, -17.3], [45.5, -17], [49.2, -15.6], [50.8, -12.3], [49.2, -9], [45.5, -7.7], [41, -7.5],                       // hairpin one
  [37, -7.2], [33.4, -6], [31.9, -2.9], [33.4, 0.4], [37.2, 1.6],                                                        // hairpin two
  [43, 1.6], [49.5, 0.2], [55.5, -4.6], [60.2, -10.6], [65, -15.6],
  [71, -17.4], [79, -17.2], [86, -17.6],                                                                             // the slalom
  [92, -20.6], [97.5, -27], [103, -33.6], [110, -37.3], [118, -38],                                                  // the shoulder: down into the body
  [130, -38], [142, -38], [154, -38], [165, -38],                                                                    // the long straight
  [171.8, -36.8], [177.9, -33.3], [182.3, -28], [184.7, -21.5],                                                      // the wall
  [186, -14], [188, -6], [192, 2], [197, 10], [202.3, 19], [207.5, 27],                                              // the label
  [213, 33], [219.5, 33.8], [226, 28], [229.8, 18], [231, 6], [231, -6], [229.8, -17], [226, -27], [219.5, -33.6], [213.6, -32.8], [210, -28],      // the bottom
  [201.17, -12.33], [192.33, 3.33], [183.5, 19], [177.8, 29.1],                                                       // the bridge, back over the label
  [173.6, 34.6], [167, 37.4], [159, 38], [146, 38], [132, 38], [118, 38], [110, 37.9],                                // the rhythm, the tabletop, the pond
  [103, 36], [97, 30.6], [92, 24], [86.5, 19], [80, 17.4], [73, 17.1],                                                        // the other shoulder
  [62, 17], [50, 17], [38, 17], [28, 17], [22.6, 16], [18.4, 18.6], [13.5, 21], [8, 18.4], [5.2, 12], [5, 6]];
const STEP = 0.8;
export const line = (() => {
  const c = new THREE.CatmullRomCurve3(PTS.map(([u, v]) => { const p = at(u, v); return new THREE.Vector3(p.x, 0, p.z); }), true, 'centripetal'); c.arcLengthDivisions = 3000;
  const n = Math.round(c.getLength() / STEP), P = c.getSpacedPoints(n).map((q) => ({ x: q.x, z: q.z })); P.pop();
  P.forEach((p, i) => { const a = P[(i + 1) % n], b = P[(i - 1 + n) % n], l = Math.hypot(a.x - b.x, a.z - b.z); p.tx = (a.x - b.x) / l; p.tz = (a.z - b.z) / l; p.i = i; p.s = i * STEP; p.u = X0 - p.x; p.v = p.z - ZC; });
  return P;
})();
export const M = line.length, LAP = M * STEP;
// the sample nearest a place, looking on from another one
const mark = (u, v, from = 0) => { let b = 1e9, k = 0; for (let i = from; i < M; i++) { const d = (line[i].u - u) ** 2 + (line[i].v - v) ** 2; if (d < b) { b = d; k = i; } } return k; };
export const K = {}; { let i = 0; for (const [n, u, v] of [['lip', 23, -15.6], ['chicane', 38.5, -17], ['hair1', 45.5, -17], ['hair1b', 45.5, -7.7], ['hair2', 36, -6.9], ['hair2b', 37.2, 1.6], ['out', 60.2, -10.6], ['slalom', 69, -17.2], ['slalomEnd', 88, -18.3], ['drop', 92, -20.6], ['straight', 116, -38], ['wall', 165, -38], ['wallEnd', 184.7, -21.5], ['label', 185.4, -17], ['labelEnd', 206, 25], ['base', 211, 31.5], ['baseMid', 231, 0], ['baseEnd', 215, -33.4], ['bridge', 210, -28], ['bridgeEnd', 177.8, 29.1], ['body', 167, 37.4], ['pond', 119, 38], ['shoulder', 107, 37.4], ['shoulderEnd', 80, 17.4], ['back', 62, 17], ['lip2', 22.6, 16], ['cap', 13.5, 21]]) { i = mark(u, v, i); K[n] = i; } }
const inS = (i, a, b) => i >= K[a] && i < K[b];
for (const p of line) {
  const i = p.i; p.hw = i < K.lip || i >= K.lip2 ? 4.4 : i < K.drop ? 3.1 : i < K.wall ? 4 : i < K.label ? 4.2 : i < K.base ? 4 : i < K.bridge ? 4.6 : i < K.bridgeEnd ? 3.6 : i < K.shoulder ? 4.2 : i < K.shoulderEnd ? 3.8 : 3.5;
  p.surf = i >= K.label && i < K.labelEnd ? MUD : i >= K.labelEnd && i < K.shoulder ? DIRT : STREET;
}
{ const w = line.map((p) => p.hw); for (const p of line) { let a = 0; for (let k = -6; k <= 6; k++) a += w[(p.i + k + M) % M]; p.hw = a / 13; } }
export const pit = { u: -3.6, hw: 2.2, v0: 15, v1: -14, box: { u: -3.6, v: 1, r: 4.6 } };           // the pit lane, on the woods' side of the start

// ---------------------------------------------------------------- the bridge: a bank of earth, a long wooden trestle over the label, and down again.
// It has to clear one and a half monster trucks, stacks and all. s0 and s1 = where the ramps start and stop, foot = how far they take to
// bend up, crest = how far each side of the top takes to bend over (shorter = more air), half = how far each way the trestle goes
export const BR = (() => { const a = at(210, -28), b = at(177.8, 29.1), l = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / l, tz = (b.z - a.z) / l, p = at(192.5, 3); return { x: a.x, z: a.z, tx, tz, l, sx: (p.x - a.x) * tx + (p.z - a.z) * tz, hw: 3.6, h: 7.8, half: 19, s0: -1.5, s1: 72, foot: 6, crest: 3.7 }; })();
export const onBridge = (x, z) => { const dx = x - BR.x, dz = z - BR.z; return { s: dx * BR.tx + dz * BR.tz, q: -dx * BR.tz + dz * BR.tx }; };
export const rampH = (s) => { const L = s < BR.sx ? BR.sx - BR.s0 : BR.s1 - BR.sx, e = Math.abs(s - BR.sx), t = L - e, m = BR.h / (L - (BR.foot + BR.crest) / 2); return t <= 0 ? 0 : t < BR.foot ? m * t * t / (2 * BR.foot) : e > BR.crest ? m * (t - BR.foot / 2) : BR.h - m * e * e / (2 * BR.crest); };
// the earth under the road up: as high as the ramp out to where the trestle starts, and then it falls away under it
const END = 0.6, bankH = (s) => { const e = Math.abs(s - BR.sx), k = BR.half - END - e; return k <= 0 ? rampH(s) : Math.max(0, rampH(BR.sx + Math.sign(s - BR.sx) * (BR.half - END)) - k * 1.05); };
// the frames that hold it up. The two nearest the road stand along it, the others more and more square to the bridge
export const bents = (() => { const p = line[mark(192.5, 3, K.label)], nx = -p.tz, nz = p.tx, a = BR.tx * nx + BR.tz * nz, b = -BR.tz * nx + BR.tx * nz, off = (BR.x + BR.tx * BR.sx - p.x) * nx + (BR.z + BR.tz * BR.sx - p.z) * nz, out = []; for (const d of [-1, 1]) [[6.1, 1], [10.1, 0.5], [13.9, 0]].forEach(([w, k], n) => { const at0 = (Math.sign(a) * d * w - off * k) / a, sk = -b / a * k; out.push({ d, n, s: (q) => BR.sx + at0 + q * sk }); }); return out; })();
export const deckAt = (x, z, m = 0.5) => { const { s, q } = onBridge(x, z); return Math.abs(q) < BR.hw + m && Math.abs(s - BR.sx) < BR.half ? rampH(s) : null; };
const CUT = 5.1;                                                                                  // how far each side of the label's middle the road is dug in

// ---------------------------------------------------------------- which bit of the line is nearest, on a grid (the bridge's deck is not on it: that is up in the air)
const GX = F.x0 - 20, GZ = F.z0, nx = F.x1 - GX + 1, nz = F.z1 - GZ + 1, NEAR = new Int16Array(nx * nz).fill(-1);
{
  const best = new Float32Array(nx * nz).fill(18 * 18);
  for (const p of line) { if (p.i >= K.bridge && p.i < K.bridgeEnd && Math.abs(onBridge(p.x, p.z).s - BR.sx) < BR.half + 0.4) continue; const i0 = Math.round(p.x - GX), j0 = Math.round(p.z - GZ); for (let j = Math.max(0, j0 - 18); j <= Math.min(nz - 1, j0 + 18); j++) for (let i = Math.max(0, i0 - 18); i <= Math.min(nx - 1, i0 + 18); i++) { const d = (i + GX - p.x) ** 2 + (j + GZ - p.z) ** 2, k = j * nx + i; if (d < best[k]) { best[k] = d; NEAR[k] = p.i; } } }
}
const T0 = { p: null, d: 0, a: 0, s: 0, far: 99 };
// off = metres right of the middle (the driver's right), s = how far round; null = nowhere near
export function trackAt(x, z, t = T0) {
  const i = Math.round(x - GX), j = Math.round(z - GZ); if (i < 0 || j < 0 || i >= nx || j >= nz) return null; const k = NEAR[j * nx + i]; if (k < 0) return null;
  let b = 1e9, p = null; for (let e = -3; e <= 3; e++) { const q = line[(k + e + M) % M], d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < b) { b = d; p = q; } }
  const dx = x - p.x, dz = z - p.z; t.p = p; t.d = -dx * p.tz + dz * p.tx; t.a = clamp(dx * p.tx + dz * p.tz, -0.5, 0.5); t.s = p.s + t.a; t.far = Math.abs(t.d); return t;
}

// ---------------------------------------------------------------- banks, jumps and the rest of what sticks up
const slice = (a, b) => line.slice(a, b);
export const berms = [
  { name: 'the shoulder', p: slice(K.drop + 12, K.straight + 2), side: 1, h: 1.7, w: 4 },
  { name: 'the bottom', p: slice(K.labelEnd + 3, K.baseMid - 12), side: -1, h: 1.9, w: 4.6 },
  { name: 'off the bridge', p: slice(K.bridgeEnd - 6, K.body - 2), side: -1, h: 1.3, w: 4.2 },
].map((b) => { let cx = 0, cz = 0; for (const q of b.p) { cx += q.x / b.p.length; cz += q.z / b.p.length; } const o = { bin: 1.7, bout: 1.6, ...b, cx, cz }; o.R = Math.max(...b.p.map((q) => Math.hypot(q.x - cx, q.z - cz))) + b.w + 7.5; return o; });
export const bermAt = (x, z) => bermOn(berms, x, z);
// along the far side of the body (metres on from K.body): four rollers, a tabletop, and the jump over the pond
export const RHYTHM = { rollers: 2, gap: 4.2, n: 4, h: 0.34, table: 21.5, th: 1.25, pond: 39, ph: 1.3 };
const S0 = K.body * STEP;
export const pond = { r: 0, y: -0.2 }; { const p = line[Math.round((S0 + RHYTHM.pond + 10.2) / STEP)]; Object.assign(pond, { x: p.x, z: p.z, tx: p.tx, tz: p.tz, l: 4.3, w: 6.6 }); }
function rhythm(s) {
  const R = RHYTHM; let q = s - S0 - R.rollers, h = 0;
  if (q > 0 && q < R.n * R.gap) h += R.h * (0.5 - 0.5 * Math.cos(q / R.gap * 6.2832));
  q = s - S0 - R.table; if (q > 0 && q < 15) h += R.th * (q < 5 ? (q / 5) ** 1.55 : q < 10 ? 1 : 1 - sst(10, 15, q));
  q = s - S0 - R.pond; if (q > 0 && q < 25) h += q < 5.2 ? R.ph * (q / 5.2) ** 1.6 : q < 5.9 ? R.ph * (1 - (q - 5.2) / 0.7) : q > 14.2 ? 1.05 * sst(14.2, 17, q) * sst(24.5, 17.4, q) : 0;
  return h * tune.jumps;
}
// the stunt yard, inside the body. dir = which way you hit it (+1 = toward the bottom)
export const YARD = { u0: 111, u1: 173, v0: -31, v1: 31, circle: { ...at(145, -13), r: 10.5 } };
const SPINE = { u: 134, v: 9, hw: 4, h: 1.7, l: 4.6 }, KICK = { u: 158, v: 9, hw: 2, h: 1.35, l: 4.4 }, ROW = { u: 125, v: 24.5, hw: 2.6, h: 1.7, l: 6.2, land: 15.6 };
export const stunts = { SPINE, KICK, ROW };
export const twist = (x, z) => { if (x > F.x1) return false; const { u, v } = uv(x, z); return u > YARD.u0 && u < YARD.u1 && v > YARD.v0 && v < YARD.v1; };
export const row = [2.0, 4.4, 6.8, 9.2, 11.6].map((du, k) => ({ ...at(ROW.u + du, ROW.v + (k % 2 ? 0.25 : -0.2)), yaw: (k % 2 ? Math.PI : 0) + (k * 0.37 % 0.12) - 0.05, type: ['hatch', 'sedan', 'wagon', 'hatch', 'pickup'][k], paint: [2, 1, 0, 3, 1][k], race: true }));
function yardH(u, v) {
  if (u < YARD.u0 - 4 || u > YARD.u1 + 4 || v < 2 || v > YARD.v1 + 3) return 0; let h = 0;
  { const d = Math.abs(u - SPINE.u), w = Math.abs(v - SPINE.v); if (d < SPINE.l && w < SPINE.hw + 0.5) h = SPINE.h * (1 - d / SPINE.l) ** 1.35 * sst(SPINE.hw + 0.5, SPINE.hw, w); }
  { const q = KICK.u - u, w = Math.abs(v - KICK.v); if (q > -KICK.l && q < 0.6 && w < KICK.hw + 0.4) h = Math.max(h, KICK.h * (q < 0 ? (1 + q / KICK.l) ** 1.5 : 1 - q / 0.6) * sst(KICK.hw + 0.4, KICK.hw, w)); }
  { const q = u - ROW.u, w = Math.abs(v - ROW.v); if (w < ROW.hw + 0.5 && q > -ROW.l && q < ROW.land + 7) h = Math.max(h, (q < 0 ? ROW.h * (1 + q / ROW.l) ** 1.5 : q < 0.6 ? ROW.h * (1 - q / 0.6) : q > ROW.land - 1.4 ? 1.35 * sst(ROW.land - 1.4, ROW.land, q) * (1 - clamp((q - ROW.land) / 6.6)) : 0) * sst(ROW.hw + 0.5, ROW.hw, w)); }
  return h * tune.jumps;
}
// the curved walls (wallride.js): one round the end of the long straight, and the quarter pipe at the end of the yard.
// foot = how far from the middle (or along the way in) the floor starts to curl up
export const walls = [
  { name: 'wall', foot: 1.6, c: at(165, -18), r: 24.1, a0: -0.08, a1: 1.69, len: 4.4, bend: 1.9, most: 1.34 },
  { name: 'quarter', foot: 2, p: at(113.5, -8), nx: 1, nz: 0, half: 11, len: 3.5, bend: 2.4, most: 1.42 }];

// ---------------------------------------------------------------- the ground
const HILL = 3;                                                                                   // the cap and the neck stand on a rise
const EDGE = Float32Array.from({ length: nz }, (_, j) => groundN(F.x1, GZ + j)), FRONT = Float32Array.from({ length: 40 }, (_, i) => groundN(F.x1 - i, F.z0));
export function field(x, z) {
  const { u, v } = uv(x, z), top = HILL * (1 - sst(90, 114, u)) * (1 - sst(27, 44, Math.abs(v))) * sst(-24, -7, u); let h = top;
  const e = x - F.x1; if (e > -9) { const j = clamp(z - GZ, 0, nz - 1.01), k = j | 0; h = lerp(lerp(EDGE[k], EDGE[k + 1], j - k), h, sst(0, -9, e)); }
  if (z < F.z0 + 6 && x > F.x1 - 39) { const i = clamp(F.x1 - x, 0, 38.9), k = i | 0; h = lerp(lerp(FRONT[k], FRONT[k + 1], i - k), h, sst(F.z0, F.z0 + 6, z)); }
  return h;
}
const wave = (x, z) => 0.09 * Math.sin(x * 0.31 + z * 0.12) * Math.sin(z * 0.27 - x * 0.09) + 0.035 * Math.sin(x * 1.1 + 0.4) * Math.sin(z * 0.97);
export const puddles = [[9, 1.5, 1.5], [17, -1.7, 1.25], [27, 0.5, 1.6], [37, -1.3, 1.4], [44, 1.6, 1.3], [51, -0.4, 1.5]].map(([m, off, r]) => { const p = line[K.label + Math.round(m / STEP)]; return { x: p.x - p.tz * off, z: p.z + p.tx * off, r }; });
export function heightR(x, z, y = rider.y) {
  const dk = deckAt(x, z); if (dk !== null && y > dk - 1.3) return dk;
  const { u, v } = uv(x, z), t = trackAt(x, z); let h = field(x, z), rough = 1;
  if (t) {
    const { p, far } = t, on = sst(p.hw + 2.6, p.hw + 0.5, far), i = p.i; rough = 1 - on;
    if (i >= K.label - 6 && i < K.base) {
      const m = t.s - K.label * STEP, k = sst(-4, 4, m) * sst(LABEL + 5, LABEL - 5, m);
      h -= 0.6 * sst(12, 6, Math.hypot(u - 192.5, v - 3)) * sst(CUT + 2.5, CUT - 0.4, far);
      // (bumps all the way across it, two ruts, and the puddles sit in hollows)
      if (k > 0) { const w = sst(p.hw + 1, p.hw - 0.6, far); h += k * w * (0.055 * Math.sin(m * 2.1 + Math.sin(t.d * 1.3)) + 0.05 * Math.sin(m * 0.83 + t.d * 0.9) - 0.075 * (Math.exp(-(((t.d + 0.75) / 0.34) ** 2)) + Math.exp(-(((t.d - 0.85) / 0.34) ** 2))) * (0.6 + 0.4 * Math.sin(m * 0.4))); for (const q of puddles) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r + 0.4) h -= 0.1 * k * sst(q.r + 0.4, q.r - 0.5, d); } }
    } else if (i >= K.body - 4 && i < K.shoulder + 10) { const w = sst(p.hw + 1.7, p.hw - 0.2, far); if (w > 0) h += rhythm(t.s) * w; }
    else if (p.surf === STREET && far > p.hw && far < p.hw + 0.7) h += 0.028 * (0.5 + 0.5 * Math.sin(t.s * 5.2));             // the kerbs rumble
    if (p.surf === DIRT && far < p.hw + 1) h += 0.022 * Math.sin(t.s * 1.7 + t.d * 1.1) * Math.sin(t.d * 1.9 - t.s * 0.6);
  }
  { const dx = x - pond.x, dz = z - pond.z, a = dx * pond.tx + dz * pond.tz, b = -dx * pond.tz + dz * pond.tx, d = Math.hypot(a / pond.l, b / pond.w); if (d < 1.25) { h -= 0.55 * sst(1.2, 0.6, d); rough *= sst(0.7, 1.2, d); } }
  const inYard = sst(YARD.u0 - 4, YARD.u0 + 1, u) * sst(YARD.u1 + 4, YARD.u1 - 1, u) * sst(YARD.v0 - 3, YARD.v0 + 1, v) * sst(YARD.v1 + 3, YARD.v1 - 1, v);
  if (u > -26 && u < 1.5) rough *= sst(20, 26, Math.abs(v + 6));                                 // (the paddock is rolled flat)
  h += wave(x, z) * rough * (1 - inYard * 0.8) * sst(0, 6, F.x1 - x) * sst(0, 5, F.z1 - z) * sst(0, 5, z - F.z0);
  if (inYard > 0) h += yardH(u, v);
  { const b = bermAt(x, z); if (b) h += b.h; }
  // the bank up to the bridge
  { const { s, q } = onBridge(x, z); if (s > BR.s0 && s < BR.s1 && Math.abs(q) < 9) { const r = bankH(s), over = Math.abs(q) - BR.hw - 0.7; if (r > 0.02) h = Math.max(h, over < 0 ? r + (h - field(x, z)) * 0.3 : r - over * 0.95 - 0.02); } }
  return z > -46 ? carve(x, z, h) : h;
}
export const LABEL = (K.labelEnd - K.label) * STEP;
export function surfR(x, z, y = rider.y) {
  const dk = deckAt(x, z); if (dk !== null && y > dk - 1.3) return CONCRETE;
  const { u, v } = uv(x, z), t = trackAt(x, z);
  { const dx = x - pond.x, dz = z - pond.z; if (Math.hypot((dx * pond.tx + dz * pond.tz) / pond.l, (-dx * pond.tz + dz * pond.tx) / pond.w) < 0.92) return PUDDLE; }
  if (t) {
    const { p, far } = t;
    if (far < p.hw) { if (p.surf === MUD) { for (const q of puddles) if ((x - q.x) ** 2 + (z - q.z) ** 2 < q.r * q.r) return PUDDLE; return MUD; } if (p.surf === DIRT && p.i < K.bridge && p.i > K.base && far > 2.8) return GRAVEL; return p.surf; }
    if (p.surf === STREET && far < p.hw + 0.7) return CONCRETE; if (p.surf !== STREET && far < p.hw + 1.2) return p.surf === MUD ? MUD : DIRT;
    if (p.i > K.hair1 - 6 && p.i < K.out && far < p.hw + 2.4) return GRAVEL;                     // run-off
  }
  { const { s, q } = onBridge(x, z); if (s > BR.s0 && s < BR.s1 && Math.abs(q) < BR.hw + 1) return DIRT; }
  if (Math.abs(u - pit.u) < pit.hw && v < pit.v0 && v > pit.v1) return CONCRETE; if (u < 1 && u > -26 && v > -23 && v < 17) return GRAVEL;
  if (bermAt(x, z)?.h > 0.05) return DIRT;
  if (u > YARD.u0 && u < YARD.u1 && v > YARD.v0 && v < YARD.v1) { const l = Math.hypot(x - YARD.circle.x, z - YARD.circle.z); return l < YARD.circle.r && l > 0 ? STREET : DIRT; }
  if (label0(u, v)) return DIRT; if (service(u, v)) return GRAVEL;
  return GRASS;
}
// the bottle itself: half as wide as this at u. (The label is a band of bare dirt right across it.)
export const wide = (u) => (u < 0 || u > 237 ? 0 : u < 3.5 ? 20 + 5.4 * Math.sqrt(u / 3.5) : u < 17 ? 25.4 : u < 22 ? lerp(25.4, 20.8, sst(17, 22, u)) : u < 84 ? 21.6 : u < 118 ? lerp(21.6, 43.4, sst(84, 118, u)) : u < 214 ? 43.4 : 43.4 - 26 * (1 - Math.sqrt(Math.max(0, 1 - ((u - 214) / 23) ** 2))));
// (a gravel service road closes the bottle's outline where the track cuts across it)
export const service = (u, v) => u > 168 && u < 224 && Math.abs(Math.abs(v) - wide(u) + 3) < 2.6;
export const BAND = { u0: 179, u1: 210 }, label0 = (u, v) => u > BAND.u0 && u < BAND.u1 && Math.abs(v) < wide(u) - 1;

// ---------------------------------------------------------------- where things are
export const pose = (i, back = 0) => { const p = line[(i - Math.round(back / STEP) + M) % M]; return { x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz), speed: 0 }; };
export const starts = { start: { ...pose(0, 7) }, neck: pose(K.lip, 5), body: pose(K.straight, 10), label: pose(K.label, 8), base: pose(K.base, 6), yard: { ...at(166, 0), yaw: Math.PI / 2, speed: 0 }, gate: { x: GATE.x - 3, z: GATE.z, yaw: -Math.PI / 2, speed: 0 }, outside: { x: GATE.x + 13, z: -97.6, yaw: Math.PI / 2, speed: 0 } };
// what has to be passed, in order, for a lap to count
export const checks = ['lip', 'hair1b', 'slalomEnd', 'straight', 'wallEnd', 'labelEnd', 'baseMid', 'bridgeEnd', 'pond', 'shoulderEnd', 'back', 'cap'].map((n) => K[n]);
export const zones = [{ name: 'HAIRPINS', a: K.hair1 - 5, b: K.hair2b + 4 }, { name: 'THE BOTTOM', a: K.baseMid - 14, b: K.baseEnd + 2 }, { name: 'THE SHOULDER', a: K.shoulder + 2, b: K.shoulderEnd + 4 }];
// the slalom's cones: down the middle, a gate at a time, and a line of them down each side
export const cones = []; { const n = 4; for (let k = 0; k < n; k++) { const p = line[K.slalom + k * 9], o = (k % 2 ? 1 : -1) * 0.3; cones.push({ x: p.x - p.tz * o, z: p.z + p.tx * o, gate: k, side: k % 2 ? 1 : -1, i: p.i }); } for (let i = K.slalom - 4; i < K.slalomEnd + 7; i += 4) for (const s of [-1, 1]) { const p = line[i], o = s * (p.hw - 0.1); cones.push({ x: p.x - p.tz * o, z: p.z + p.tx * o, i }); } }
export const starters = [[0, 7], [1.9, 11], [-1.9, 14.5]];                                          // the grid
// barriers: lines of them, at an even spacing. Tyres on the bends, boards along the straights
export const barriers = [];
const free = (x, z, off) => line.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 > (p.hw + Math.min(off - 0.25, 1.4)) ** 2);
function wallOf(a, b, side, off, kind) { let run = null; for (let i = a; i <= b; i += 2) { const p = line[(i + M) % M], o = side * (p.hw + off), x = p.x - p.tz * o, z = p.z + p.tx * o; if (!free(x, z, off)) { run = null; continue; } if (!run) barriers.push(run = { kind, pts: [] }); run.pts.push([x, z]); } }
wallOf(4, K.hair1 - 6, 1, 1.7, 'tyres'); wallOf(K.hair1 - 6, K.hair1b, 1, 2.6, 'tyres'); wallOf(K.hair2 - 2, K.hair2b + 2, -1, 2.4, 'tyres'); wallOf(K.out - 2, K.drop + 6, 1, 1.7, 'boards'); wallOf(K.drop + 8, K.straight + 4, 1, 4.6, 'tyres'); wallOf(K.straight + 4, K.wall - 4, 1, 1.9, 'boards');
wallOf(K.labelEnd - 6, K.baseMid - 8, -1, 4.8, 'tyres'); wallOf(K.baseMid - 8, K.bridge - 5, -1, 2.2, 'tyres'); wallOf(K.bridgeEnd - 4, K.body - 2, -1, 4.6, 'tyres'); wallOf(K.body - 2, K.shoulder, 1, 2.4, 'boards'); wallOf(K.shoulder, K.shoulderEnd, 1, 2, 'tyres'); wallOf(K.shoulderEnd, K.lip2, 1, 1.8, 'boards'); wallOf(K.lip2, K.cap + 14, 1, 1.7, 'tyres');
for (const [a, b, v] of [[36.6, 45.6, -12.35], [36, 44, -2.9]]) barriers.push({ kind: 'tyres', pts: Array.from({ length: Math.round((b - a) / 1.6) + 1 }, (_, i) => { const p = at(a + i * 1.6, v); return [p.x, p.z]; }) });          // between the hairpins
{ const p0 = at(0.1, 8.5), p1 = at(0.1, -8); barriers.push({ kind: 'pit', pts: [[p0.x, p0.z], [p1.x, p1.z]] }); }
// three small stands: by the hairpins, along the straight, and at the pond
export const stands = [{ ...at(48, -27.5), yaw: 0, w: 30 }, { ...at(141, -45.2), yaw: 0, w: 30 }, { ...at(112, 47.4), yaw: Math.PI, w: 26 }];          // yaw = which way they look
export const sign = { ...at(-12.4, -15), yaw: Math.PI / 2 };
export const flags = []; for (const [u, v] of [[-22, -21], [-22, -9], [-8, -22], [-8, 14], [2, 24.5], [2, -27], [30, -26], [66, -26], [120, -44.8], [160, -45.4], [97, 41], [126, 47], [30, 25], [60, 25], [238, -14], [238, 0], [238, 14], [172, 8], [112, -22], [112, 6]]) flags.push(at(u, v));
export const trees = [];
for (const c of cones) c.yaw = 0;

// the gates: the boom goes up for anybody who comes up to it like a person. At speed, in something big, it has no time to, and breaks
// (main.js has the truck and the tank ask here). at = how far up it is by now
export const lifts = (d, g, at) => { const l = Math.hypot(d.x - g.x, d.z - g.z); return l < (d.big ? 20 : 15) && (!d.big || d.speed < 8 || at > 0.3); };
const bars = { in: { gone: false }, back: { gone: false } }; export const raised = (name, yes) => { bars[name].up = yes; }; const curls = (x, z, r, out) => { for (const w of walls) { const q = against(w, x, z, CO); if (!q.on || q.q < -3 || q.q > 4) continue; const k = q.q + r - w.foot; if (k > 0) out.push({ nx: -q.dx, nz: -q.dz, depth: k, kind: 'wood' }); } }, CO = {};
export const shut = (x, z, r, out) => { curls(x, z, r, out); if (!bars.in.gone && !bars.in.up && Math.abs(x - GATE.x) < r + 0.3 && Math.abs(z - GATE.z) < GATE.w / 2 + r) { const s = x > GATE.x ? 1 : -1; out.push({ nx: s, nz: 0, depth: r + 0.3 - Math.abs(x - GATE.x), kind: 'gate', c: { g: bars.in, top: 40 } }); return true; } if (!bars.back.gone && !bars.back.up && Math.abs(z - GATE2.z) < r + 0.3 && Math.abs(x - GATE2.x) < GATE2.w / 2 + r) { const s = z > GATE2.z ? 1 : -1; out.push({ nx: 0, nz: s, depth: r + 0.3 - Math.abs(z - GATE2.z), kind: 'gate', c: { g: bars.back, top: 40 } }); return true; } return false; };
// what is solid. Everything that can be broken (breakables.js) is a piece: { kind: 'brk', t = what of, b = which run of it, from a to b }
export const pieces = [];
export function init({ circle, box }) {
  const seg = (ax, az, bx, bz, t, kind, top) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); return box((ax + bx) / 2, (az + bz) / 2, l / 2 + 0.05, t / 2, Math.atan2(dz, dx), kind, top); };
  const piece = (t, b, ax, az, bx, bz, c) => { const g = { kind: 'brk', t, b, i: pieces.length, ax, az, bx, bz, x: (ax + bx) / 2, z: (az + bz) / 2, l: Math.hypot(bx - ax, bz - az), gone: false, thru: t === 'chain' }; if (c) c.g = g; pieces.push(g); return g; }, split = (t, b, ax, az, bx, bz, step, make) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step)), P = (i) => [ax + (bx - ax) * i / n, az + (bz - az) * i / n]; for (let i = 0; i < n; i++) piece(t, b, ...P(i), ...P(i + 1), make(...P(i), ...P(i + 1))); };
  for (const b of barriers) for (let i = 1; i < b.pts.length; i++) { const [ax, az] = b.pts[i - 1], [bx, bz] = b.pts[i], y = heightR((ax + bx) / 2, (az + bz) / 2, -99); split(b.kind, barriers.indexOf(b), ax, az, bx, bz, b.kind === 'pit' ? 1.6 : 9, (...q) => seg(...q, b.kind === 'tyres' ? 0.9 : 0.3, b.kind === 'tyres' ? 'tyre' : b.kind === 'pit' ? 'curbstone' : 'wood', y + (b.kind === 'pit' ? 0.7 : 0.95))); }
  // the fence round the field
  for (const [a, b, c, d] of [[F.x0, F.z0 + 1, F.x1, F.z0 + 1], [F.x0, F.z1 - 0.6, GATE2.x - GATE2.w / 2, F.z1 - 0.6], [GATE2.x + GATE2.w / 2, F.z1 - 0.6, F.x1, F.z1 - 0.6], [F.x0, F.z0, F.x0, F.z1]]) split('chain', `${a} ${b}`, a, b, c, d, 3, (...q) => seg(...q, 0.5, 'chain', 40));
  // the fences in front of the stands
  for (const s of stands) { const z = s.z + (s.yaw ? -0.95 : 0.95); split('front', s.x, s.x - s.w / 2, z, s.x + s.w / 2, z, 2, (...q) => seg(...q, 0.16, 'wood', heightR(s.x, z, -99) + 1)); }
  // the two booms: nobody runs into those but the truck and the tank (shut, above)
  bars.in = piece('boom', 'in', GATE.x, GATE.z - GATE.w / 2, GATE.x, GATE.z + GATE.w / 2); bars.back = piece('boom', 'back', GATE2.x - GATE2.w / 2, GATE2.z, GATE2.x + GATE2.w / 2, GATE2.z);
  for (const s of [-1, 1]) { circle(GATE.x, GATE.z + s * GATE.w / 2, 0.28, 'wood').g = bars.in; circle(GATE2.x + s * GATE2.w / 2, GATE2.z, 0.28, 'wood').g = bars.back; }          // (a post goes with its boom)
  // the rails up on the bridge, and the frames underneath it (you go between the two in the middle, and nowhere else)
  for (const s of [-1, 1]) { const o = s * (BR.hw + 0.35), P = (m) => [BR.x + BR.tx * m - BR.tz * o, BR.z + BR.tz * m + BR.tx * o]; for (let m = RAIL[0]; m < RAIL[1] - 0.1; m += 2) { const e = Math.min(m + 2, RAIL[1]), y = Math.max(rampH(m), rampH(e)); const c = seg(...P(m), ...P(e), 0.2, 'wood', y + 0.85); c.low = Math.min(rampH(m), rampH(e)) - 0.55; } }
  { const P = (s, q) => [BR.x + BR.tx * s - BR.tz * q, BR.z + BR.tz * s + BR.tx * q], wall = (s0, q0, s1, q1) => seg(...P(s0, q0), ...P(s1, q1), 0.36, 'wood', Math.min(rampH(s0), rampH(s1)) - 0.45), Q = BR.hw; for (const b of bents) { wall(b.s(-Q), -Q, b.s(Q), Q); const c = bents.find((o) => o.d === b.d && o.n === b.n + 1), end = BR.sx + b.d * (BR.half - 0.3); for (const q of [-Q, Q]) wall(b.s(q), q, c ? c.s(q) : end, q); } }
  for (const s of stands) { const y = heightR(s.x, s.z, -99), c = Math.cos(s.yaw), n = Math.sin(s.yaw); s.c = box(s.x - n * 3.2, s.z - c * 3.2, s.w / 2 + 0.2, 3.4, 0, 'wall', y + 5); s.c.g = { kind: 'stand', gone: false }; }
  for (const s of [-1, 1]) { circle(sign.x, sign.z + s * 7.6, 0.4, 'wood'); } { const p = at(-0.6, 0), q = at(10.6, 0); circle(p.x, p.z, 0.3, 'gate'); circle(q.x, q.z, 0.3, 'gate'); }
  { const p = at(-10.5, 6); box(p.x, p.z, 2.4, 5, 0, 'wall', heightR(p.x, p.z, -99) + 3.2); }           // the garage behind the pits
  { const p = at(-0.6, -10.4); circle(p.x, p.z, 0.2, 'gate'); }          // the board with the times on it
  // the backs of the curved walls
  for (const w of walls) { const [a0, a1] = ends(w), n = Math.max(2, Math.round((a1 - a0) / 2.5)); for (let i = 0; i < n; i++) { const p = spot(w, a0 + (a1 - a0) * i / n, w.len), q = spot(w, a0 + (a1 - a0) * (i + 1) / n, w.len); seg(p.x + p.A.dx * 0.35, p.z + p.A.dz * 0.35, q.x + q.A.dx * 0.35, q.z + q.A.dz * 0.35, 0.3, 'wood', p.up - 0.3); } }
  // trees round the edge, outside of everything
  const R = ((s) => () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(912);
  for (let u = -18; u < 246; u += 5.6) for (const side of [-1, 1]) { const uu = u + R() * 3, v = side * (wide(clamp(uu, 1, 236)) + 7 + R() * 6), lim = side < 0 ? 50.4 : 52, w = Math.abs(v); if (w > lim || uu < 2 && w < 30 || stands.some((s) => { const q = at(uu, v); return Math.abs(q.x - s.x) < s.w / 2 + 2 && Math.abs(q.z - s.z) < 9; }) || (uu > 236 && w < 30)) continue; const p = at(uu, v), s = 0.8 + R() * 0.45; if (p.x < F.x0 + 1.5 || line.some((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 49)) continue; if (off(p.x, p.z) < 2.4) { R(); R(); continue; } const t = { ...p, s, a: R() * 6.28, c: R(), fixed: true }; trees.push(t); t.col = circle(p.x, p.z, 0.4 * s, 'tree'); t.col.tree = t; }          // (fixed: nothing knocks these over but the plow)
}
// where the railings start and stop
export const RAIL = [BR.s0 + 9, BR.s1 - 9];
