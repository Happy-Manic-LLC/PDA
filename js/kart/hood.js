// Go-kart test: the rest of the neighborhood, south of the houses across the street. A second street, four
// cross streets joining it to the first (streets.js says where), a dirt alley of jumps behind the houses, and the lot: shipping containers to
// jump along and a bowl. This file is the numbers: how high, what is underfoot, who parks where. world.js puts up the houses,
// hoodview.js draws the dirt, paving.js the streets, traffic.js drives on them.
import * as ST from './streets.js';
import { road } from './roads.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, rise = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(t, 1.5) * (1.08 - 0.08 * t));
const DIRT = 1, CONCRETE = 3, STREET = 4, CREEK = 8;

export const CROSS = ST.CROSS, CW = ST.HW;                                          // the cross streets' middles, and half their width
export const S2 = { curbN: ST.N2, curbF: ST.S2, walkN: { z0: ST.N2 - 3.25, z1: ST.N2 - 1.75 }, walkF: { z0: ST.S2 + 1, z1: ST.S2 + 2.5 } }, Z0 = ST.S1, END = ST.END, WIDE = ST.WIDE;
// the new houses: this side of the second street, and across it. (The last thing about each: 1 = its garage is at its right-hand end, -1 = its left,
// which is where it is when there is a corner on the right)
export const rowC = [-111, -91, -71, -29, -10, 9, 51, 71, 91, 112], rowD = [-122, -98, -74, -30, -8, 14], CZ = [83, 92], DZ = [134.4, 143.4];
export const flip = (c, row) => (row === 'D' ? 1 : [-71, 9, 112, -70, 10].includes(c) ? -1 : 1), driveOf = (c, m) => (m > 0 ? { x0: c + 2.2, x1: c + 6.2 } : { x0: c - 6.2, x1: c - 2.2 });
export const drives = [...rowC.map((c) => ({ ...driveOf(c, flip(c)), z0: CZ[1], z1: S2.curbN })), ...rowD.map((c) => ({ ...driveOf(c, 1), z0: S2.curbF, z1: DZ[0] }))];
export const onCross = (x, m = 0) => CROSS.some((c) => Math.abs(x - c) < CW + m);

// ---------------------------------------------------------------- the alley: every jump is the same from both ends
// g = from its middle to the lip, up = how long the ramp is, drop = how soon it falls away behind the lip; t = half a flat top
export const ALLEY = { x0: CROSS[0] + CW, x1: CROSS[3] - CW, z: ST.ALLEY, z0: ST.ALLEY - 9.4, z1: ST.ALLEY + 8, hw: 3 };
const G = (x, g, h, up, drop, name) => ({ x, g, h, up, drop, name }), Tb = (x, t, h, up, name) => ({ x, t, h, up, name }), Ro = (x, n, step, h) => ({ x, n, step, h });
// (the two over a street: the street is five trucks wide now, so they are taller, longer, and not for the slow)
const OVER = CW + 0.6; export const jumps = [Ro(-112, 4, 5, 0.42), Tb(-88, 3, 1.6, 7, 'table'), G(-50, OVER, 2.9, 7.4, 0.45, 'street'), G(-9, 4.35, 2, 5.6, 0.4, 'pool'), G(30, OVER, 2.9, 7.4, 0.45, 'street'), G(66, 4.3, 2, 5.8, 0.5, 'cars'), Tb(94, 4.5, 2.4, 9, 'big table'), Ro(116.6, 3, 5, 0.48)];
export const POOL = { x: -9, z: ST.ALLEY, hx: 3.9, hz: 4.6 };
function shape(J, x) {
  const u = Math.abs(x - J.x); if (J.n) { const l = J.n * J.step / 2; return u < l ? J.h * Math.sin((x - J.x + l) / J.step * Math.PI) ** 2 : 0; }
  if (J.g) return u < J.g - J.drop ? 0 : u < J.g ? J.h * sst(J.g - J.drop, J.g, u) : J.h * rise((J.g + J.up - u) / J.up); return u < J.t ? J.h : J.h * rise((J.t + J.up - u) / J.up);
}
const rough = (x, z) => 0.03 * Math.sin(x * 1.3 + z * 0.5) * Math.sin(z * 1.2 - x * 0.6);
function alleyH(x, z) {
  const v = Math.abs(z - ALLEY.z); let h = 0; if (v < ALLEY.hw + 1.9) { const k = sst(ALLEY.hw + 1.9, ALLEY.hw, v); for (const J of jumps) h += shape(J, x) * k; h += rough(x, z) * k; }
  const px = Math.abs(x - POOL.x), pz = Math.abs(z - POOL.z); if (px < POOL.hx && pz < POOL.hz) h -= 0.62 * sst(POOL.hx, POOL.hx - 1, px) * sst(POOL.hz, POOL.hz - 1, pz); return h;
}

// ---------------------------------------------------------------- the lot
const LZ = ST.S2 + 3.4; export const LOT = { x0: 52, x1: 136, z0: LZ, z1: LZ + 28.6 };
// two shipping containers, end to end with a gap between, a ramp up at either end and a kicker at the gap. (hw: half the deck)
export const BOXES = { z: LZ + 6.6, hw: 2.6, h: 2.5, a: [67, 79], b: [85, 97], ramp: 9, kick: 0.8, kl: 3.5 }, BOWL = { x: 117, z: LZ + 14.1, r: 10.5 };
export const lotJumps = [Tb(66, 2, 1.3, 5, 'lot table'), G(86, 3.4, 1.6, 5.2, 0.6, 'lot double')].map((J) => ({ ...J, z: LZ + 20.6, hw: 2.6 }));
function lotH(x, z) {
  const B = BOXES, v = Math.abs(z - B.z), mid = (B.a[1] + B.b[0]) / 2, u = Math.abs(x - mid), g = mid - B.a[1], e = mid - B.a[0]; let h = rough(x, z) * sst(0, 2, Math.min(x - LOT.x0, LOT.x1 - x, z - LOT.z0, LOT.z1 - z));
  if (v <= B.hw && u > g && u < e + B.ramp) return u < e ? B.h + B.kick * rise((g + B.kl - u) / B.kl) : B.h * rise((e + B.ramp - u) / B.ramp);
  const q = Math.hypot(x - BOWL.x, z - BOWL.z); if (q < BOWL.r + 3) h += 0.5 * sst(BOWL.r + 3, BOWL.r, q) - 2.9 * sst(BOWL.r, 4, q);
  for (const J of lotJumps) { const w = Math.abs(z - J.z); if (w < J.hw + 1.7) h += shape(J, x) * sst(J.hw + 1.7, J.hw, w); } return h;
}
const inLot = (x, z) => x > LOT.x0 && x < LOT.x1 && z > LOT.z0 && z < LOT.z1, inAlley = (x, z) => z > ALLEY.z0 && z < ALLEY.z1 && x > ALLEY.x0 && x < ALLEY.x1;

// ---------------------------------------------------------------- all of it: z from the far curb of the first street on
export const onRoad = (x, z) => ST.edge(x, z) < 0 && Math.abs(x) <= WIDE;
// how high the tarmac is: a step down from the grass, coming up to the county road's own height at either end
const LOW = -0.12, END0 = 156, tar = (x) => { const a = Math.abs(x); if (a <= END0) return LOW; const p = road[x > 0 ? 'mainE' : 'mainW'].p; let i = 1; while (i < p.length - 1 && Math.abs(p[i].x) < a) i++; const q = p[i - 1], r = p[i], t = clamp((a - Math.abs(q.x)) / (Math.abs(r.x) - Math.abs(q.x))); return q.y + (r.y - q.y) * t + 0.05; };
export const streetH = tar;
// every driveway that runs down to a curb: ours are put in by world.js
export const ramps = [...drives.map((r) => (r.z1 === S2.curbN ? { x0: r.x0, x1: r.x1, z: r.z1, s: 1 } : { x0: r.x0, x1: r.x1, z: r.z0, s: -1 }))];
export function roadH(x, z) { const y = tar(x), e = ST.edge(x, z); if (e > -0.7) for (const r of ramps) { const u = (z - r.z) * r.s; if (u >= 0 && u < 0.7 && x >= r.x0 - 0.3 && x <= r.x1 + 0.3) return y * u / 0.7; } return y; }
export function heightH(x, z) {
  if (onRoad(x, z)) return roadH(x, z); { const o = x - CROSS[3] - CW; if (o >= 0 && o < 4.1 && Math.abs(z - ST.ALLEY) < 7.4 - 3 * Math.min(1, o / 3)) return LOW * (1 - o / 4.1); }          // (the last one: up out of the cross street onto the service road)
  return inAlley(x, z) ? alleyH(x, z) : inLot(x, z) ? lotH(x, z) : 0;
}
export function surfH(x, z) {
  if (onRoad(x, z)) return STREET; if (x > CROSS[3] && Math.abs(z - ST.ALLEY) < 5 && gravel(x, z)) return 9; if ((z >= S2.walkN.z0 && z <= S2.walkN.z1) || (z >= S2.walkF.z0 && z <= S2.walkF.z1)) return CONCRETE;
  if (inAlley(x, z)) { const v = Math.abs(z - ALLEY.z), px = Math.abs(x - POOL.x); if (px < POOL.hx - 0.4 && v < POOL.hz - 0.4) return CREEK; if (px < POOL.hx + 0.5 && v < POOL.hz + 0.9 && v > ALLEY.hw) return CONCRETE; return v < ALLEY.hw + 0.4 ? DIRT : -1; }
  if (inLot(x, z)) return Math.hypot(x - BOWL.x, z - BOWL.z) < BOWL.r + 0.6 || (Math.abs(z - BOXES.z) < BOXES.hw && ((x > BOXES.a[0] && x < BOXES.a[1]) || (x > BOXES.b[0] && x < BOXES.b[1]))) ? CONCRETE : DIRT;
  for (const r of drives) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return CONCRETE; return -1;
}
// back to the street when RESET is pressed down here
export const start = (x) => { const q = clamp(x, -120, 120); return { x: q, z: ST.Z2 + 3.2, yaw: Math.PI / 2 }; };
const gravel = (x, z) => { const p = road.service.p; for (let i = 0; i < 12; i++) if (Math.hypot(p[i].x - x, p[i].z - z) < road.service.w) return true; return false; };
// what there is to jump, for the run (run.js): which one you are taking off from, and what is underneath you
export const all = [...jumps.filter((J) => !J.n).map((J) => ({ ...J, z: ALLEY.z })), ...lotJumps, { x: 82, z: BOXES.z, g: 3, h: BOXES.h + BOXES.kick, up: 21, name: 'boxes' }];
export const jumpAt = (x, z) => all.findIndex((J) => Math.abs(z - J.z) < 4 && Math.abs(x - J.x) < (J.g || J.t) + J.up);
export const under = (x, z, y) => { if (Math.abs(z - ALLEY.z) < 4) { if (Math.abs(x - POOL.x) < 3 && y > 0.7) return 'swim'; if (Math.abs(x - 66) < 2.6 && y > 1.3) return 'row'; if (y > 1.1 && onCross(x, -0.6)) return 'road'; } return Math.abs(z - BOXES.z) < 3 && Math.abs(x - 82) < 2.2 && y > 1.6 ? 'boxes' : null; };
// going up off a gap's lip: how fast upward the kart has to leave to come down on the far side (0 = this is not one). Under
// about 16 mph it is on its own
const gapAt = (x, z, vx) => Math.abs(vx) > 7 && all.find((q) => q.g && q.name !== 'boxes' && Math.abs(z - q.z) < (q.hw || ALLEY.hw) + 0.6 && (q.x - x) * vx > 0 && Math.abs(Math.abs(q.x - x) - q.g) < 1.2);
// (over a street it needs to be going forward as well: the kart loses too much of it on the way up the ramp)
export const carry = (x, z, vx) => { const J = gapAt(x, z, vx); return J && J.g > 8 && Math.abs(vx) > 9 ? Math.max(1, 14.6 / Math.abs(vx)) : 1; };
export const lift = (x, z, vx, g) => { const v = Math.abs(vx), J = gapAt(x, z, vx); return J ? Math.min(12, g * (Math.abs(J.x - x) + J.g + 1.3) * (J.g > 8 ? 0.98 : 1.04) / (2 * v)) : 0; };
// signs somebody put up (boards.js paints them: the words are in config/kart-run.json)
export const posts = { alley: { x: -122.6, z: ST.ALLEY - 4.4, yaw: Math.PI / 2 - 0.25 }, pool: { x: -20.5, z: ST.ALLEY - 3.8, yaw: Math.PI / 2 - 0.35 }, lot: { x: 60.5, z: LZ + 2, yaw: 0.12 }, dog: { x: -4.2, z: 99, yaw: Math.PI + 0.1 }, slow: { x: 50.4, z: ST.S1 + 4.2, yaw: Math.PI / 2 + 0.75 }, rv: { x: 145.8, z: ST.S1 + 4.6, yaw: Math.PI - 0.25 } };
// the containers' sides (you can be on top of them, or squeeze between them, but not go through)
export function init({ box }) {
  // the faces of the gaps: fall short and you hit dirt. (The truck climbs out: main.js leaves these out for it)
  for (const J of all) if (J.g && J.name !== 'boxes') for (const s of [-1, 1]) box(J.x + s * (J.g - J.drop * 0.55), J.z, 0.14, (J.hw || ALLEY.hw) + 0.2, 0, 'dirt', J.h - 0.65).lip = true;
  const B = BOXES; for (const [a, b] of [B.a, B.b]) { for (const s of [-1, 1]) box((a + b) / 2, B.z + s * (B.hw + 0.05), (b - a) / 2, 0.08, 0, 'machine', B.h - 0.35); const e = a === B.a[0] ? b : a, o = e === b ? 1 : -1; box(e + o * 0.02, B.z, 0.06, B.hw, 0, 'machine', B.h - 0.35); }
  for (const [x, o] of [[B.a[0], -1], [B.b[1], 1]]) for (let k = 0; k < 5; k++) { const u = (k + 0.5) / 6, h = B.h * rise(1 - (k + 1) / 6); if (h > 0.45) for (const s of [-1, 1]) box(x + o * u * B.ramp, B.z + s * (B.hw + 0.05), B.ramp / 12, 0.08, 0, 'wood', h - 0.2); }
}

// ---------------------------------------------------------------- who parks where. fresh = somebody still drives it (not a rusty wreck)
// type = which of the eight in carshapes.js; its colour is one of that kind's own, a different one every time
const E = Math.PI / 2, MIX = ['sedan', 'hatch', 'wagon', 'pickup', 'sedan', 'pvan', 'hatch', 'wagon', 'sedan', 'dvan', 'pickup', 'hatch', 'sedan', 'pvan', 'wagon', 'hatch', 'pickup'];
// Along the streets on one side only, never within 15 m of a corner and never in front of a house (they would never get their food); in the driveways, the rest
const side = (xs, z) => xs.map((x, i) => ({ x, z, yaw: i % 3 === 1 ? -E : E })), up = (xs, z, yaw, row) => xs.map((x) => ({ x: x + 4.2 * flip(x, row), z, yaw }));
export const cars = [...side([-104, -93, 63, 74, 101], ST.N1 + 1.3), ...side([-107.4, -86, 60, 71, 84, 101], ST.S2 - 1.3), ...up([-82, -118, -46, 122, 50], 16.6, 0), ...up([-110, 52, 82, -70, 10], ST.S1 + 6, E * 2), ...up([-91, -10, 71, 112, -29, 9], S2.curbN - 6.2, 0), ...up([-122, -30, 14, -98], S2.curbF + 6.4, E * 2, 'D'),
  // three in the alley, side by side under the jump, and an old one in the lot
  { x: 63.7, z: ST.ALLEY + 0.2, yaw: 0.03 }, { x: 66, z: ST.ALLEY - 0.3, yaw: E * 2 - 0.04 }, { x: 68.3, z: ST.ALLEY + 0.3, yaw: -0.02 }, { x: 60.5, z: LZ + 14.1, yaw: 0.9 }].map((c, i, l) => ({ type: i >= l.length - 4 ? ['hatch', 'sedan', 'hatch', 'wagon'][i - l.length + 4] : MIX[i % MIX.length], ...c, fresh: i % 4 !== 3, paint: i + ((i / MIX.length) | 0) * 2 }));
// and somebody's vacation, for sale, on the empty lot on the corner at the end of our street
export const EMPTY = { x0: 144.6, x1: 158.6, z0: ST.S1 + 1.2, z1: ST.S1 + 20 };
cars.push({ type: 'rv', x: 152, z: ST.S1 + 10.5, yaw: 0.42, fresh: true });
// and who is out driving: eight of them, one of each. Every one has another like it waiting out of sight, for when it is a pancake (slot = whose place it takes)
export const traffic = [0, 1].flatMap((again) => ['hatch', 'bus', 'rv', 'sedan', 'pickup', 'wagon', 'pvan', 'dvan'].map((type, i) => ({ type, slot: i, paint: again * 2 + (i % 2), fresh: true, traffic: true, x: -100 + i * 25, z: i % 2 ? ST.Z1 - 3.2 : ST.Z2 + 3.2, yaw: i % 2 ? -E : E })));
