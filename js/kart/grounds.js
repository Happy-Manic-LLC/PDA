// Go-kart test: the PLEASE DRINK AGAIN PROVING GROUNDS, the tank's own map: the numbers. Where the roads go, how high the ground is,
// what it is made of, and where everything stands. Laid out from ../reference/tank/proving-grounds-map.png (1 the gas station,
// 3 the mud, 8 the junkyard, 10 the firing line, and the hill in the middle; 2, 4, 5, 6 and 7 are shut, for a later drop).
// groundsview.js draws the land and what is round it, smash.js is everything in it that breaks.
// It is out past the end of the service road, to the right of the neighborhood: AT is its middle. Here x runs right and z towards you, as on the map.
import { rng } from './mesh.js';
import { carve } from './creek.js';
import { inGrounds, PG, off } from './roads.js';
import { land } from './county.js';
import { under } from './jobplan.js';

export { inGrounds };
export const AT = { x: PG.x, z: 0 }, HX = 150, HZ = 120;                       // its middle; half its width and depth, fence to fence
const X0 = -176, Z0 = -148, NX = 353, NZ = 297;                              // the grid of heights, one metre a step, a bit past the fence
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// the way in, from the service road: the only gap in the fence that is a gate
export const GATE = { x: AT.x - HX - 14, z: 64, yaw: Math.PI / 2 }, WAYIN = { x: -HX, z: 64, w: 6 };
// at its left and far edges the land goes over into the country's own (county.js)
const meet = (x, z, h) => { const k = Math.min(sst(PG.west - AT.x + 3, -HX - 3, x), sst(PG.north + 1, PG.north + 22, z)); return k >= 1 ? h : lerp(land(AT.x + x, z), h, k); };

// ---------------------------------------------------------------- the roads
function curve(P, closed) {
  const out = [], n = P.length, g = (i) => (closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.2)); for (let q = 0; q < k; q++) { const t = q / k, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); } }
  if (!closed) out.push(P[n - 1]); return out;
}
export const LOOP = curve([[-72, 78], [-42, 95], [0, 100], [46, 98], [78, 86], [87, 58], [83, 22], [86, -14], [82, -50], [60, -82], [22, -94], [-20, -94], [-46, -78], [-60, -46], [-69, -8], [-73, 36]], true);
// the ways off it. Shut ones run out through a gap in the fence; there the barriers stand (at = the gap, a = the way the road goes there)
export const STUBS = [
  { n: 2, name: 'trenches', p: [[-65, -26], [-92, -30], [-122, -30], [-176, -30]] }, { n: 4, name: 'river', p: [[-22, -93], [-26, -108], [-27, -148]] }, { n: 5, name: 'climb', p: [[24, -93], [27, -108], [30, -148]] },
  { n: 6, name: 'quarry', p: [[66, -77], [84, -100], [92, -120], [98, -148]] }, { n: 7, name: 'forest', p: [[84, -40], [112, -52], [150, -56], [176, -56]] },
].map((s) => ({ ...s, c: curve(s.p, false) }));
const WAYS = [{ c: LOOP, w: 6 }, ...STUBS.map((s) => ({ c: s.c, w: 4.6 })), { c: curve([[-73, 62], [-84, 62], [-96, 62]], false), w: 5 }, { c: curve([[-178, 64], [-150, 64], [-122, 64]], false), w: 3.8 }, { c: curve([[86, 40], [100, 38], [122, 32], [134, 16]], false), w: 7 }, { c: curve([[86, 6], [100, 6], [116, 4]], false), w: 6 }, { c: curve([[2, 99], [3, 84], [4, 74]], false), w: 4 },
  { c: curve([[60, -80], [46, -70], [30, -62], [14, -52], [5, -44]], false), w: 3.6 }, { c: curve([[-58, -60], [-72, -70], [-98, -78], [-122, -70], [-116, -48], [-90, -36], [-66, -22]], false), w: 4 }];

// ---------------------------------------------------------------- the zones
export const HILL = { x: 5, z: -34, h: 17, top: 10, r: 47 }, PAD = { x0: -126, x1: -80, z0: 36, z1: 84 }, MUD = { x: -99, z: -78, hx: 36, hz: 25 }, YARD = { x0: 97, x1: 146, z0: -34, z1: 74 };
export const RANGE = { z: 11, x0: -36, x1: 46, y: 3 }, LINE = { z: 63, x0: -22, x1: 32, y: 1.5 }, TOWER = { x: -114, z: 6, y: 3.2 };
export const BUNKER = { x: 5, z: -36, y: HILL.h }, BARN = { x: 124, z: -20, w: 15, d: 12, h: 5 }, START = { x: AT.x - 90, z: 73, yaw: Math.PI / 2 }, TOILET = { x: AT.x - 119, z: 77 }, HOME = { x: AT.x - 110, z: 75, r: 9 };
export const SHOP = { x0: AT.x - 121, x1: AT.x - 109, z0: 44, z1: 53, H: 2.9, side: 1, wall: '#5f7355', roof: '#6d6a66', windows: [AT.x - 118, AT.x - 111.5], back: [AT.x - 115], door: AT.x - 115, shop: true };
export const PUMPS = [[-99.5, 60], [-93.5, 60]], CANOPY = { x: -96.5, z: 60, w: 15, d: 8, h: 5.2 };
const CAR = ['sedan', 'pickup', 'hatch', 'wagon', 'pvan', 'sedan', 'dvan', 'hatch', 'wagon', 'pickup', 'hatch', 'sedan', 'pvan', 'rv', 'wagon'];          // (one of them is somebody's RV)
export const cars = [[104, 58, 1.5], [104.4, 52.6, 1.66], [103.8, 47.4, 1.5], [104.2, 27, 1.62], [103.9, 21.8, 1.5], [104.6, 16.8, 1.6], [114.6, 58.4, 1.5], [114.9, 53, 4.75], [115, 20.4, 1.7], [114.6, 14.8, 4.6], [126, 24, 0.3], [131.4, 25.2, 0.1], [136.8, 24.4, -0.1], [138.4, 5.8, 1.2], [111.5, 3.2, 2.2]]
  .map(([x, z, yaw], i) => ({ x: AT.x + x, z: z + AT.z, yaw, type: CAR[i], paint: 1 + i, show: true, pg: 'car' }));
cars.push({ x: AT.x + 122, z: 41, yaw: Math.PI / 2 - 0.14, type: 'bus', show: true, pg: 'bus' });
export const STACKS = [[99.5, 65], [126, 66], [139, 56], [140, 40], [140, 15], [108, -8]], DRUMS = [[98.8, 33], [100.1, 33.4], [99.2, 34.5], [101.8, 36.2], [119.6, 28.6], [121, 28.2], [120.4, 29.8], [123.6, 30.8], [134.6, 47.6], [135.9, 47.2], [135.6, 48.9], [133, 50.4], [133.4, 33.6], [134.8, 34], [131, -8.2], [132.3, -8.8]];
export const CLOWNS = Array.from({ length: 12 }, (_, i) => [RANGE.x0 + 3 + i * 6.9, RANGE.z - (i % 2 ? 3.2 : 0.4)]), GONGS = Array.from({ length: 9 }, (_, i) => [RANGE.x0 + 6.4 + i * 8.6 + (i % 3) * 0.5, RANGE.z + 2.6 + (i % 2) * 1.2, 0.42 + (i % 3) * 0.13]);
export const BAGS = Array.from({ length: 9 }, (_, i) => [LINE.x0 + 3 + i * 6, LINE.z]), BLOCKS = Array.from({ length: 8 }, (_, i) => [LINE.x0 + 6 + i * 6, LINE.z - 0.2]);
export const BOARD = { x: -26, z: 111, yaw: Math.atan2(-60, -34), w: 17, h: 8 };

// ---------------------------------------------------------------- the ground
// what the land does further out: green hills, rolling. (r = how far out past the fence it starts to)
export const wild = (x, z) => { const o = Math.hypot(Math.max(0, Math.abs(x) - HX - 4), Math.max(0, Math.abs(z) - HZ - 4)), k = sst(0, 90, o); return k * (9 + 9 * Math.sin(x * 0.016 + 1.3) * Math.cos(z * 0.019 - 0.4) + 6 * Math.sin(x * 0.031 - z * 0.022)) + (z < 0 ? 16 * sst(60, 240, o) : 0); };
const roll = (x, z) => 0.55 * Math.sin(x * 0.045 + 0.7) * Math.sin(z * 0.052 - 0.4) + 0.2 * Math.sin(x * 0.13 - z * 0.1) + 0.5;
const H = new Float32Array(NX * NZ), D = new Float32Array(NX * NZ).fill(99), SU = new Uint8Array(NX * NZ), WET = new Float32Array(NX * NZ);
for (const { c, w } of WAYS) for (const [px, pz] of c) { const r = 12; for (let j = Math.max(0, Math.ceil(pz - r - Z0)); j <= Math.min(NZ - 1, pz + r - Z0); j++) for (let i = Math.max(0, Math.ceil(px - r - X0)); i <= Math.min(NX - 1, px + r - X0); i++) { const d = Math.hypot(X0 + i - px, Z0 + j - pz) - w, k = j * NX + i; if (d < D[k]) D[k] = d; } }
const box = (x, z, x0, x1, z0, z1, e) => sst(-e, 0, Math.min(x - x0, x1 - x, z - z0, z1 - z));
// the ruts: long ones, side by side and not quite straight, with lumps along them that do not match on the two sides
export const inMud = (x, z) => { const u = (x - MUD.x) / MUD.hx, v = (z - MUD.z) / MUD.hz, l = (u ** 4 + v ** 4) ** 0.25; return sst(1.06, 0.88, l); };
const ruts = (x, z) => { const a = (x + z * 0.5) * 0.894, w = (z - x * 0.5) * 0.894 + 1.3 * Math.sin(a * 0.11); return 0.36 * Math.sin(w * 1.18) + 0.27 * Math.sin(a * 0.62 + 1.7 * Math.sin(w * 0.47)) + 0.14 * Math.sin(a * 1.5 + w * 0.8); };
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + i, z = Z0 + j, k = j * NX + i, d = D[k], R = HILL; let h = roll(x, z) + wild(x, z), s = 0;
  h = lerp(h, 0.2 + 0.25 * roll(x, z), sst(5, -1, d)); if (d < 0) s = 1;
  // the hill in the middle: a flat top for the bunker, and on the side towards you a shelf cut into it, a bank of bare earth behind
  { const l = Math.hypot((x - R.x) / 1.16, z - R.z), t = 1 - sst(R.top, R.r, l); h += R.h * t * (1 - 0.03 * roll(x, z)) - (t > 0.98 ? h * 0.96 : 0); if (t > 0.05) { const k1 = sst(-6, 0, Math.min(x - RANGE.x0, RANGE.x1 - x)), f = k1 * sst(RANGE.z - 6.5, RANGE.z - 3.8, z) * sst(RANGE.z + 13, RANGE.z + 5, z); h = lerp(h, RANGE.y, f); if (k1 > 0.4 && z > RANGE.z - 9 && z < RANGE.z + 6) s = 1; } }
  { const f = box(x, z, LINE.x0 - 2, LINE.x1 + 2, LINE.z - 2, LINE.z + 13, 5); h = lerp(h, LINE.y, f); if (f > 0.7) s = 1; }
  { const f = 1 - sst(8, 22, Math.hypot(x - TOWER.x, z - TOWER.z)); h = lerp(h, TOWER.y, f); if (f > 0.75) s = 9; }
  // the junkyard tips down towards the road, so what is round rolls that way
  { const f = box(x, z, YARD.x0, YARD.x1 + 8, YARD.z0, YARD.z1, 7); h = lerp(h, 0.3 + 3 * sst(YARD.x0 - 4, YARD.x1 + 6, x) + 0.05 * Math.sin(x * 0.9) * Math.sin(z * 0.8), f); if (f > 0.6) s = 1; }
  { const f = inMud(x, z); if (f > 0) { const q = ruts(x, z); h = lerp(h, -0.35 + q, f); if (f > 0.4) s = 2; WET[k] = f * sst(-0.3, -0.46, q); if (WET[k] > 0.5) s = 5; } }
  { const f = box(x, z, PAD.x0, PAD.x1, PAD.z0, PAD.z1, 7); h = lerp(h, 0, f); if (f >= 1) s = 3; }
  H[k] = carve(x + AT.x, z, meet(x, z, h)); SU[k] = s;
}
const bil = (g, x, z) => { const fx = clamp(x - X0, 0, NX - 1.001), fz = clamp(z - Z0, 0, NZ - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * NX + i; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + NX] * (1 - a) + g[k + NX + 1] * a) * b; };
const out = (x, z) => x < X0 || x > X0 + NX - 1 || z < Z0 || z > Z0 + NZ - 1;
// beyond the fence: the hill climb, the pit and the river, as plain shapes. The tank may go and look: REACH is how far (either way from the middle)
export const CL = { x: 34, z: -222, h: 46, r: 62 }, QU = { x: 122, z: -196 }, LAKE = { x: 250, z: -330 }, REACH = { x: 246, z: 214 };
export const farG = (X, z) => { const x = X - AT.x, k = Math.hypot((x - CL.x) / 1.15, z - CL.z), q = Math.hypot((x - QU.x) / 1.3, z - QU.z), l = Math.hypot((x - LAKE.x) / 2.2, z - LAKE.z); const inn = !out(x, z); let h = inn ? bil(H, x, z) : wild(x, z) + roll(x, z); if (k < CL.r) h += CL.h * (1 - sst(4, CL.r, k)) * 0.95; if (q < 56) h = h * sst(40, 56, q) + (7 - 15 * (1 - sst(0, 1, Math.floor(q / 9) * 9 / 40))) * (1 - sst(40, 56, q)); if (l < 60) h *= sst(34, 60, l); if (z < -HZ - 4 && Math.abs(x + 27) < 16) h = Math.min(h, h * 0.25 + 0.15 * (-z - HZ) * 0.35) - 1.4 * sst(14, 7, Math.abs(x + 27)); return inn ? h : carve(X, z, under(X, z, meet(x, z, h))); };
// what is drawn out there is a net of four-metre squares, each cut into two triangles: stand on exactly that
const FX = 256, FZ = 224, FS = 4, FN = FX * 2 / FS + 1; let net = null;
function onNet(x, z) {
  if (Math.abs(x) >= FX || Math.abs(z) >= FZ) return farG(x + AT.x, z); if (!net) { net = new Float32Array(FN * (FZ * 2 / FS + 1)); for (let k = 0; k < net.length; k++) net[k] = farG(AT.x - FX + (k % FN) * FS, -FZ + ((k / FN) | 0) * FS); }
  const u = (x + FX) / FS, v = (z + FZ) / FS, i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * FN + i, p = net[k + 1], q = net[k + FN]; return a + b <= 1 ? net[k] + a * (p - net[k]) + b * (q - net[k]) : net[k + FN + 1] + (1 - a) * (q - net[k + FN + 1]) + (1 - b) * (p - net[k + FN + 1]);
}
// (these take places in the world, like everybody else's)
export const heightG = (x, z) => { x -= AT.x; return Math.abs(x) > 176 || Math.abs(z) > 144 ? onNet(x, z) : bil(H, x, z); };
export const surfG = (x, z) => { x -= AT.x; return out(x, z) ? (Math.hypot((x - QU.x) / 1.3, z - QU.z) < 50 ? 9 : Math.abs(x + 27) < 6 && z < -HZ - 4 ? 8 : 0) : SU[Math.round(z - Z0) * NX + Math.round(x - X0)]; };
export const roadG = (x, z) => (out(x - AT.x, z) ? 99 : bil(D, x - AT.x, z)), wetG = (x, z) => (out(x - AT.x, z) ? 0 : bil(WET, x - AT.x, z));
export const deep = (x, z) => inMud(x - AT.x, z);                              // how much of the mud's grip there is on you

// ---------------------------------------------------------------- the fence, and what shuts the side roads
// corners cut off a little; a gap wherever a shut road goes through
export const fence = [], gaps = [];
{ const c = 14, P = [[-HX + c, -HZ], [HX - c, -HZ], [HX, -HZ + c], [HX, HZ - c], [HX - c, HZ], [-HX + c, HZ], [-HX, HZ - c], [-HX, -HZ + c], [-HX + c, -HZ]];
  for (const s of STUBS) { const q = s.c.findIndex(([x, z]) => Math.abs(x) >= HX || Math.abs(z) >= HZ), a = s.c[q - 1], b = s.c[q + 1], side = Math.abs(b[0]) >= HX - 1; s.at = side ? [Math.sign(b[0]) * HX, b[1]] : [b[0], -HZ]; s.a = Math.atan2(b[0] - a[0], b[1] - a[1]); gaps.push({ x: s.at[0], z: s.at[1], a: s.a, n: s.n, side, w: 6.6 }); }
  const all = [...gaps, { ...WAYIN, open: true }];
  for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l; let cuts = all.filter((g) => Math.abs((g.x - ax) * uz - (g.z - az) * ux) < 0.5).map((g) => (g.x - ax) * ux + (g.z - az) * uz).filter((u) => u > 0 && u < l).sort((a, b) => a - b), from = 0; for (const u of [...cuts, l + 6.6]) { const to = Math.min(l, u - 6.6); if (to - from > 1) fence.push({ x0: ax + ux * from, z0: az + uz * from, ux, uz, l: to - from }); from = u + 6.6; } } }

// ---------------------------------------------------------------- what grows and lies about
export const trees = [], rocks = [], bushes = [];
const clear = (x, z, m) => roadG(x + AT.x, z) > m && !(x > PAD.x0 - 5 && x < PAD.x1 + 8 && z > PAD.z0 - 6 && z < PAD.z1 + 5) && !(x > YARD.x0 - 4 && z > YARD.z0 - 6 && z < YARD.z1 + 4) && inMud(x, z) === 0 && Math.hypot(x - TOWER.x, z - TOWER.z) > 26 && !(x > RANGE.x0 - 10 && x < RANGE.x1 + 10 && z > -16 && z < 90) && Math.hypot(x - BUNKER.x, z - BUNKER.z) > 15 && !(Math.abs(x - BUNKER.x) < 34 && z > -58 && z < 12 && m > 2) && !(Math.abs(x - BOARD.x) < 16 && z > 96);
export function init({ circle, box }) {
  const R = rng(20260), far = (l, x, z, m) => l.every((o) => (o.x - AT.x - x) ** 2 + (o.z - z) ** 2 > m * m);
  for (let k = 0; k < 2400 && trees.length < 120; k++) { const x = (R() - 0.5) * 2 * (HX - 6), z = (R() - 0.5) * 2 * (HZ - 6), edge = Math.min(HX - Math.abs(x), HZ - Math.abs(z)), thick = Math.sin(x * 0.06 + 1) * Math.sin(z * 0.07 + 2) > 0.1 || edge < 16, s = 0.7 + R() * 0.55; if (!thick || !clear(x, z, 3) || !far(trees, x, z, 4.4)) continue; const t = { x: x + AT.x, z, s, a: R() * 6.28, big: false, c: R(), pg: true }; t.col = circle(t.x, z, 0.4 * s, 'tree'); trees.push(t); }
  for (let k = 0; k < 900 && rocks.length < 44; k++) { const a = R() * 6.28, l = 14 + R() * 34, on = k % 3, x = on ? HILL.x + Math.cos(a) * l * 1.1 : (R() - 0.5) * 2 * (HX - 8), z = on ? HILL.z + Math.sin(a) * l : (R() - 0.5) * 2 * (HZ - 8), s = on ? 0.7 + R() * 1.5 : 0.5 + R() * 0.8; if (!clear(x, z, 1.6 + s) || !far(rocks, x, z, 3.4) || !far(trees, x, z, 2.4)) continue; const o = { x: x + AT.x, z, s, a: R() * 6.28, sq: 0.55 + R() * 0.35, c: R() }; o.col = circle(o.x, z, s * 0.86, 'rock', heightG(o.x, z) + s); rocks.push(o); }
  for (let k = 0; k < 900 && bushes.length < 90; k++) { const x = (R() - 0.5) * 2 * (HX - 4), z = (R() - 0.5) * 2 * (HZ - 4); if (!clear(x, z, 1.5) || !far(trees, x, z, 2)) continue; bushes.push({ x: x + AT.x, z, s: 0.5 + R() * 0.6, a: R() * 6.28, c: R() }); }
  // more trees, out past the fence
  for (let k = 0, n = trees.length; k < 5000 && trees.length < n + 330; k++) { const x = (R() - 0.5) * 2 * (REACH.x + 6), z = (R() - 0.5) * 2 * (REACH.z + 8), o = Math.max(Math.abs(x) - HX, Math.abs(z) - HZ), s = 0.9 + R() * 0.75; if (o < 6 || Math.sin(x * 0.05) * Math.sin(z * 0.06 + 1) < -0.25 || Math.hypot((x - QU.x) / 1.3, z - QU.z) < 56 || roadG(AT.x + x, z) < 5 || (Math.abs(x + 27) < 14 && z < -HZ) || Math.hypot(x - CL.x, z - CL.z) < 60 || (x < -HX && Math.abs(z + 30) < 36) || x < -HX - 22 || z < PG.north + 6 || off(AT.x + x, z) < 5 || !far(trees, x, z, 5)) continue; const t = { x: x + AT.x, z, s, a: R() * 6.28, big: false, c: R(), pg: true, wild: true }; t.col = circle(t.x, z, 0.4 * s, 'tree'); trees.push(t); }
  // the fence, two metres at a time: it bends and gives a bit, and something heavy enough goes through it (smash.js)
  for (const f of fence) { f.secs = []; for (let a = 0; a < f.l - 0.1; a += 24) { const l = Math.min(24, f.l - a), n = Math.max(1, Math.round(l / 2)); for (let i = 0; i < n; i++) { const u = a + l * (i + 0.5) / n, c = box(AT.x + f.x0 + f.ux * u + f.uz * 0.5, f.z0 + f.uz * u - f.ux * 0.5, l / n / 2 + 0.05, 0.5, Math.atan2(f.uz, f.ux), 'link'); c.g = { kind: 'fence', thru: true, solid: true, x: AT.x + f.x0 + f.ux * u, z: f.z0 + f.uz * u, gone: false }; f.secs.push(c.g); } } }
  // (the concrete across a shut road, in five lengths. The kart bounces off; the truck and the tank shove it out of the way)
  for (const q of gaps) { q.blocks = []; for (let k = 0; k < 5; k++) { const o = (k - 2) * 2.74, x = AT.x + q.x + (q.side ? 0 : o), z = q.z + (q.side ? o : 0), c = box(x, z, 1.38, 0.42, q.side ? Math.PI / 2 : 0, 'wall', heightG(x, z) + 1.25); c.g = { kind: 'barrier', solid: true, bounce: true, x, z, half: [1.3, 0.62, 0.36], gone: false }; q.blocks.push(c.g); } }
  for (const s of [-1, 1]) circle(AT.x + WAYIN.x, WAYIN.z + s * WAYIN.w, 0.32, 'gate');
  box(TOILET.x, TOILET.z, 0.65, 0.65, 0, 'machine', 2.6);
}
