// Go-kart test: the monster truck grounds, down in the valley behind the quarry (bowl.js puts them there; here they are in their own metres). The road runs under an arch into an outdoor
// course; a lane of jumps leads through a tunnel into the stadium; a second tunnel leads back out. The whole thing is one
// lap. This file is the numbers: where the lap runs, how high the dirt is, where the cars stand and what is solid.
// arenaview.js draws it. (x runs right, away from the houses; z runs toward the street, as everywhere else.)
import * as THREE from 'three';
import * as FLOOR from './bowlfloor.js';

export const DIRTY = 1, MUDDY = 2, STREETY = 4;                           // what is underfoot: dirt, and the bit of road at the way in
export const A = { x0: 159, x1: 521, z0: -80, z1: 96 };         // the land (metres)
// the stadium: its middle, half the floor's length and width, how round the corners are, and how deep the stands go
export const S = { x: 410, z: 8, a: 70, b: 42, r: 10, deep: 40, roof: 45 };
export const DOORS = [{ z: -14, out: true }, { z: 30, out: false }], DOOR = { hw: 7.5, h: 9, x0: S.x - S.a - S.deep, x1: S.x - S.a };
export const YARD = { x0: 164, x1: 300, z0: -58, z1: 54 };       // the outdoor course, wall to wall
export const HW = 7;                                            // half the width of the lap's lane
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- the lap
// in through the lower tunnel, out to the wall, along it over the flag ramp, round the far end, back, out through the upper tunnel, round outside. (Inside it is all bowlfloor.js's)
export const lap = (() => {
  const pts = [[340, 30], [351, 31.500], [363, 36.500], [378, 40], [412, 40], [442, 40], [457, 37], [467.500, 28], [471, 14], [469, 1], [461.500, -9.500], [449, -14.500], [430, -15.500], [400, -15.500], [365, -14.500], [340, -14], [300, -14], [276, -14], [258, -17], [241, -26], [225, -36], [207, -41], [190, -36], [180, -23], [177.500, -7], [181, 9], [190, 21.500], [204, 28], [222, 30], [260, 30], [300, 30]];
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'), n = Math.round(c.getLength()), P = c.getSpacedPoints(n).map((v) => ({ x: v.x, z: v.z })); P.pop();
  P.forEach((p, i) => { const a = P[(i + 1) % P.length], b = P[(i - 1 + P.length) % P.length], l = Math.hypot(a.x - b.x, a.z - b.z) || 1; p.tx = (a.x - b.x) / l; p.tz = (a.z - b.z) / l; }); return P;
})();
// the start line, and the points you have to pass (in order) for a lap to count
export const line = { x: 350, z: 31 };
export const gates = [{ x: 470, z: 10, r: 17 }, { x: 320, z: -14, r: 9 }, { x: 178, z: -10, r: 20 }, { x: 246, z: 30, r: 11 }];

// ---------------------------------------------------------------- the jumps
// Each runs along x. at = where its ramp starts, dir = which way it is driven, up = the ramp's length, h = its height,
// top = the middle's length, dip = how far the middle is sunk (0 = a flat top), down = the landing's length, hw = half its width
export const jumps = [
  { id: 'car row', at: 214, z: 30, dir: 1, up: 9, h: 2.4, top: 9, dip: 1.25, down: 12, hw: 5.4, paint: 'dirt' },
  { id: 'big gap', at: 252, z: 30, dir: 1, up: 11, h: 3.4, top: 13, dip: 1.95, down: 13, hw: 5.4, paint: 'arrow' },
  { id: 'blue table', at: 293, z: -14, dir: -1, up: 10, h: 2.8, top: 8, dip: 0, down: 13, hw: 4.6, paint: 'blue' },
  { id: 'flag ramp', at: 412, z: 40, dir: 1, up: 13, h: 2.4, top: 2, dip: 0, down: 14, hw: 7, paint: 'flag', round: true },
  // on the floor inside the lap: THE BIG ONE, a tabletop that is driven from either end, and OVER EASY along the wall. gap = nothing between its lip and its landing
  // but the floor, h2 = the landing's height, flat = how long the landing stays up there, curl = it bends up like a wave (the angle at the lip)
  { id: 'THE BIG ONE', at: 391, z: 12, dir: 1, up: 11, h: 4.3, top: 13, dip: 0, down: 11, hw: 5, paint: 'lips', mid: true },
  { id: 'OVER EASY', at: 452, z: -27.5, dir: -1, up: 10, h: 6, top: 13, gap: 2.4, h2: 3, dip: 0, down: 12, hw: 3.8, curl: 1.08, paint: 'wave', mid: true },
  // the pile outside, with cars parked on top
  { id: 'the pile', at: 222, z: 5, dir: 1, up: 9, h: 2.2, top: 13, dip: 0, down: 9, hw: 4.6, paint: 'camo', mid: true },
];
for (const J of jumps) { J.len = J.up + J.top + (J.flat || 0) + J.down; J.x = J.at + J.dir * (J.up + J.top / 2 - (J.dip ? 1.2 : 0)); J.x0 = Math.min(J.at, J.at + J.dir * J.len); J.x1 = J.x0 + J.len; J.lip = J.at + J.dir * J.up; }
// every ramp on the floor: the way up to it and the way out of it, clear for so many metres (less where the wall, or the next jump of the lap, comes first). Nothing is stood in these.
// (hw: half as wide as a truck needs with room to spare)
export const LANE = 4, lanes = jumps.filter((J) => J.x > 340).map((J) => { const end = J.at + J.dir * J.len, wall = (x) => clamp(x, S.x - S.a + 1, S.x + S.a - 1), a = [J.at - J.dir * 42, J.at].map(wall).sort((p, q) => p - q), b = [end, end + J.dir * 40].map(wall).sort((p, q) => p - q), door = J.mid ? wall : (x) => x; return { id: J.id, z: J.z, dir: J.dir, mid: !!J.mid, up: J.mid ? a : [door(J.at - J.dir * 42), J.at].sort((p, q) => p - q), over: [J.x0, J.x1], out: b }; });
export const inLane = (x, z, r = 0) => x > DOOR.x1 && lanes.some((l) => l.mid && Math.abs(z - l.z) < LANE + r);          // (from one wall to the other)
const rise = (t) => (t < 0 ? 0 : t > 1 ? 1 : Math.pow(t, 1.5) * (1.08 - 0.08 * t));             // a ramp steepens as it goes
function jumpH(J, x, z) {
  const v = Math.abs(z - J.z); if (v > J.hw + 2.6 || x < J.x0 || x > J.x1) return 0; const u = (x - J.at) * J.dir; let h;
  if (J.round) { h = J.h * Math.sin(Math.PI * u / J.len) ** 2; return h * sst(J.hw + 2.6, J.hw - 2.5, v); }
  if (J.gap) {
    const e = J.up + J.top, f = e + (J.flat || 0); if (u < J.up) h = J.curl ? J.h * (1 - Math.cos(Math.asin(u / J.up * Math.sin(J.curl)))) / (1 - Math.cos(J.curl)) : J.h * rise(u / J.up);
    else if (u < e) h = Math.max(J.h * (1 - sst(0, J.gap, u - J.up)), J.h2 * sst(4, 0, e - u)); else h = u < f ? J.h2 : J.h2 * rise((J.len - u) / J.down); return h * sst(J.hw + 1.9, J.hw, v);
  }
  if (u < J.up) h = J.h * rise(u / J.up); else if (u > J.up + J.top) h = J.h * rise((J.len - u) / J.down); else { h = J.h - J.dip * sst(0, 1.4, u - J.up) * sst(0, 4, J.up + J.top - u); }              // (steep where you fly off, gentle where you climb out)
  return h * sst(J.hw + 1.9, J.hw, v);
}
// a row of rollers outside, across the lane where it runs down to the far bend, and the bank round the outside of that bend
const near = (x, z) => { let b = 0, m = 1e9; for (let i = 0; i < lap.length; i++) { const q = (lap[i].x - x) ** 2 + (lap[i].z - z) ** 2; if (q < m) { m = q; b = i; } } return [b, Math.sqrt(m)]; };
const [r0] = near(250, -21), [b0] = near(206, -41), [b1] = near(190, 21.5);
export const bank = { from: b0, to: b1, h: 2.7 };

// ---------------------------------------------------------------- the ground, on a one-metre grid
const nx = A.x1 - A.x0 + 1, nz = A.z1 - A.z0 + 1, H = new Float32Array(nx * nz), D = new Float32Array(nx * nz).fill(99);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const x = A.x0 + i, z = A.z0 + j, k = j * nx + i, inYard = x > YARD.x0 - 1 && x < YARD.x1 && z > YARD.z0 - 1 && z < YARD.z1 + 1; let h = 0;
  if (Math.abs(x - 335) < 178 && z > -56 && z < 52) { const [n, d] = near(x, z); D[k] = d; if (x < DOOR.x0) {
    const p = lap[n], side = -(x - p.x) * p.tz + (z - p.z) * p.tx;                              // (+ = to the driver's right: the outside of the far bend, which turns left)
    if (n > r0 - 4 && n < r0 + 34) { const u = n - r0; h += 0.62 * Math.max(0, Math.sin(u / 5.2 * Math.PI)) ** 2 * sst(-1, 3, u) * sst(31, 26, u) * sst(HW + 1.5, HW - 1.5, d); }
    if (n >= b0 && n <= b1 && side > 0) { const e = sst(b0, b0 + 16, n) * sst(b1, b1 - 16, n), t = (d - HW + 3.2) / 6; h += bank.h * e * (t <= 0 ? 0 : t < 1 ? t * t * (1.4 - 0.4 * t) : 1 - sst(1.15, 2.1, t)); }
  } }
  for (const J of jumps) if (J.x < 340) h = Math.max(h, jumpH(J, x, z));
  // heaps of dirt round the edges of the course, where the lane is not
  if (inYard) { const off = sst(HW + 3, HW + 10, D[k]); if (off > 0 && !(x > 212 && x < 268 && z > -8 && z < 18)) h += off * 0.55 * Math.max(0, Math.sin(x * 0.17 + 1.3) * Math.sin(z * 0.21 + x * 0.05)); }
  if (x < 172 && z > 20 && z < 32) h = lerp(-0.12, h, sst(160, 170, x));                         // the street is a little lower: it comes up to meet the dirt
  H[k] = h;
}
FLOOR.lay((x, z) => jumps.reduce((h, J) => (J.x > 340 ? Math.max(h, jumpH(J, x, z)) : h), 0));
export const laneDist = (x, z) => { const i = clamp(Math.round(x - A.x0), 0, nx - 1), j = clamp(Math.round(z - A.z0), 0, nz - 1); return D[j * nx + i]; };
export function heightA(x, z) { if (FLOOR.onFloor(x, z)) return FLOOR.heightF(x, z); const fx = clamp(x - A.x0, 0, nx - 1.001), fz = clamp(z - A.z0, 0, nz - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * nx + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + nx] * (1 - a) + H[k + nx + 1] * a) * b; }
export const surfA = (x, z) => (x < 166 && z > 21.4 && z < 30 ? STREETY : FLOOR.inPit(x, z) ? MUDDY : DIRTY);
export const inArena = (x) => x > A.x0;
// inside: on the floor or in one of the tunnels
// (round the outside of the bowl, behind the stands, is outdoors)
export const inBowl = (x, z, m = 0) => x > S.x - S.a - S.deep - m && x < S.x + S.a + S.deep + m && Math.abs(z - S.z) < S.b + S.deep + m;
export const placeOf = (x, z = S.z) => (!inBowl(x, z) ? 'arena' : x > DOOR.x1 ? 'stadium' : 'tunnel');
export const BOOTH = { x: 288.5, z: 13.5 };                       // the ticket booth (booth.js), between the two doors, and where you stop in front of it
export const shut = { gone: false };                                // gone = not there at all: PLEASE DRINK AGAIN has no booth (main.js says which)
export const BAY = { x: 277.6, z: 13.5 };
export const starts = { arena: { x: 172, z: 25.7, yaw: Math.PI / 2 }, stadium: { x: 343, z: 30, yaw: Math.PI / 2 }, tunnel: { x: 343, z: 30, yaw: Math.PI / 2 } };

// ---------------------------------------------------------------- what stands on it
// the cars: parked in the dips of the jumps, on top of the mounds, and beside the blue table. Their paint is loud, as at a show
// each is a kind (carshapes.js) and which of its colours. Under the jumps only the low ones: you have to get over them
const YEL = ['hatch', 2], GRN = ['wagon', 0], RED = ['hatch', 0], PNK = ['sedan', 1], BLU = ['pickup', 0], ORG = ['pickup', 1], TAN = ['sedan', 0], VAN = ['pvan', 4], BOX = ['dvan', 0], BUS = ['bus', 0], RV = ['rv', 0];
export const cars = []; const car = (x, z, yaw, [type, paint], o = {}) => cars.push({ type, x, z, yaw, paint, show: true, ...o });
// four abreast, nose to tail with the lane: a line of roofs under each side of the truck
const abreast = (J, paint) => [-3.5, -1.25, 1.25, 3.5].forEach((z, i) => car(J.x, J.z + z, J.dir * Math.PI / 2 + (i % 2 ? 0.03 : -0.02), paint[i]));
const J = Object.fromEntries(jumps.map((q) => [q.id, q]));
abreast(J['car row'], [YEL, GRN, PNK, TAN]);
car(J['big gap'].x, 30, 0.02, BUS); for (const s of [-1, 1]) for (const e of [-1, 1]) car(J['big gap'].x + s * 2.75, 30 + e * 2.25, e > 0 ? 0 : Math.PI, s > 0 ? (e > 0 ? PNK : BLU) : e > 0 ? YEL : TAN);
// beside THE BIG ONE, nose to tail, not in anybody's way
[YEL, PNK, GRN, BLU, RED, TAN].forEach((c, i) => car(394.5 + i * 4.7, J['THE BIG ONE'].z + 8.6, Math.PI / 2 + (i % 2 ? 0.04 : -0.03), c));
// at the end of OVER EASY's strip: junk vans in a heap and an old RV, behind a mound. Over them or into them
{ const x = 373; [[-2.6, VAN], [0, BOX], [2.6, VAN]].forEach(([dx, c], i) => car(x + dx, -28.2 + (i % 2 ? 0.3 : -0.2), i % 2 ? Math.PI + 0.05 : -0.04, c)); car(x - 6.2, -28, 0.03, RV); car(x - 1.1, -28, 0.16, BOX, { up: 2.15 }); }
for (const [dx, dz, c] of [[-2.6, -1.5, RED], [2.4, -1.4, BLU], [0, 1.6, ORG]]) car(J['the pile'].x + dx, 5 + dz, Math.PI / 2 + 0.05, c);
for (const [x, z, c, a] of [[281, -22.4, YEL, 0.1], [277, -22.2, VAN, 0.1], [281, -4.6, GRN, 0], [277, -4.8, BOX, 0.06], [252, 12, RED, 1.4], [257, 15, BLU, 1.5]]) car(x, z, a, c);
// buses parked tight along the wall, off to the side of the lap
car(440, 48.55, Math.PI / 2 + 0.01, BUS); car(454, 48.55, Math.PI / 2 - 0.02, BUS); car(428, 48.55, -Math.PI / 2 + 0.02, RV); for (let i = 0; i < 3; i++) car(355 + i * 4.8, 48.6, Math.PI / 2 + 0.03, RED);

// long inflatable walls, [x from, x to, z] (none now: they were in the way); containers by the doors
export const tubes = [];
export const boxes = [[342.8, -2.7, Math.PI / 2, 0], [342.8, 4, Math.PI / 2, 1]];                  // containers: x, z, turn, colour
export const stands = [{ x: 250, z: -66, w: 74, yaw: 0 }, { x: 196, z: -66, w: 26, yaw: 0 }, { x: 236, z: 62, w: 92, yaw: Math.PI }, { x: 154, z: -14, w: 52, yaw: Math.PI / 2 }];       // outdoor stands: middle of the front edge, facing the course
export const lights = [[212, -60], [276, -60], [196, 56], [276, 56], [161, -34], [161, 12]];
export const tyres = []; { const at = (n, off) => { const p = lap[(n + lap.length) % lap.length]; tyres.push([p.x - p.tz * off, p.z + p.tx * off]); }, idx = (x, z) => near(x, z)[0];
  for (const J of jumps) if (!J.mid && J.x < 340) for (const e of [J.at - J.dir * 1, J.at + J.dir * (J.len + 1)]) for (const s of [-1, 1]) tyres.push([e, J.z + s * (J.hw + 2.7)]);
  for (const [x, z, o] of [[258, -17, -8.4], [241, -26, -8.4], [225, -36, -8.4], [207, -33, -8.6], [186, 2, -8.4], [194, 17, -8.4], [208, 28, -8.4]]) at(idx(x, z), o); for (let i = tyres.length; i--;) if (inLane(tyres[i][0], tyres[i][1], 1.2)) tyres.splice(i, 1); }

export function init({ circle, box, prop }) {
  const Y = YARD, wall = (x0, z0, x1, z1, kind = 'wall') => box((x0 + x1) / 2, (z0 + z1) / 2, Math.max(0.5, Math.abs(x1 - x0) / 2), Math.max(0.5, Math.abs(z1 - z0) / 2), 0, kind);
  // round the course (the way in from the street is the gap), and the front of the stadium between its doors
  wall(Y.x0 - 1, Y.z0 - 0.6, Y.x1 + 4, Y.z0 - 0.6); wall(Y.x0 - 1, Y.z1 + 0.6, Y.x1 + 4, Y.z1 + 0.6); wall(Y.x0 - 0.6, Y.z0, Y.x0 - 0.6, 20.2); wall(Y.x0 - 0.6, 31.4, Y.x0 - 0.6, Y.z1); wall(157.6, 20.2, Y.x0, 20.2); wall(157.6, 31.4, Y.x0, 31.4);
  const zs = [Y.z0 - 4, ...DOORS.flatMap((d) => [d.z - DOOR.hw, d.z + DOOR.hw]), Y.z1 + 4]; for (let k = 0; k < zs.length; k += 2) wall(DOOR.x0 + 0.5, zs[k], DOOR.x1 - 0.5, zs[k + 1]);         // (solid from the outside wall to the floor: the tunnels are what is left)
  // round the floor: straight sides, and the corners in short pieces
  wall(S.x - S.a, S.z - S.b - 1, S.x + S.a, S.z - S.b - 1); wall(S.x - S.a, S.z + S.b + 1, S.x + S.a, S.z + S.b + 1); wall(S.x + S.a + 1, S.z - S.b, S.x + S.a + 1, S.z + S.b);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 4; k++) { const a = (k + 0.5) / 4 * Math.PI / 2, x = S.x + sx * (S.a - S.r + Math.cos(a) * (S.r + 1)), z = S.z + sz * (S.b - S.r + Math.sin(a) * (S.r + 1)); box(x, z, 1, 2.2, Math.atan2(sz * Math.sin(a), sx * Math.cos(a)), 'wall'); }
  for (const [x0, x1, z] of tubes) box((x0 + x1) / 2, z, (x1 - x0) / 2, 1.1, 0, 'wall', 2.1);
  // the back of the stands, from the outside
  { const o = S.deep, R0 = S.r + o; wall(S.x - S.a + S.r, S.z - S.b - o, S.x + S.a - S.r, S.z - S.b - o); wall(S.x - S.a + S.r, S.z + S.b + o, S.x + S.a - S.r, S.z + S.b + o); wall(S.x + S.a + o, S.z - S.b + S.r, S.x + S.a + o, S.z + S.b - S.r); for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI / 2; box(S.x + sx * (S.a - S.r + Math.cos(a) * R0), S.z + sz * (S.b - S.r + Math.sin(a) * R0), 1, 5.2, Math.atan2(sz * Math.sin(a), sx * Math.cos(a)), 'wall'); } }
  for (const [x, z, a] of boxes) box(x, z, 3.1, 1.25, a, 'machine', 2.7);
  for (const [x, z] of [[170.5, 17.6], [170.5, 33.8]]) circle(x, z, 1.5, 'wall'); for (const [x, z] of lights) circle(x, z, 0.5, 'machine');
  for (const [x, z] of tyres) prop('tyres', x, z, (x * 7 + z) % 6);
  // refrigerators, in a stack: four, three, two, one. They are only there during a show (showfloor.js)
  for (let k = 0; k < 4; k++) for (let i = 0; i < 4 - k; i++) prop('fridge', 446, -19 + (i - (3 - k) / 2) * 0.98, -Math.PI / 2, { up: k * 1.8, off: true });
  // the ticket booth, beside the way in (booth.js)
  const hut = box(BOOTH.x, BOOTH.z, 2.1, 1.7, 0, 'wall', 4); if (hut) hut.g = shut;
}
