// Go-kart test: where the three odd jobs happen, in numbers: TIERS OF JOY (the bakery behind the SOGGY BUN) and the two weddings, the yard
// MOSTLY GONE works out of and the four things it knocks down, and WE LAUNCH BOATS on the lake: its gravel lot, its ramp and its dock.
// It imports only other numbers, so the land, the roads, the trees and the maps can all ask. x runs right, z towards you, metres.
// (cake.js, demolish.js and boats.js build what stands here; jobs.js is what they share; config/kart-gigs.json has the words and the money)
import { surf as surf2, taken as taken2 } from './gigplan.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const inR = (r, x, z, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m, outR = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));

// ---------------------------------------------------------------- the bakery, and the weddings
export const BAKERY = { lot: { x0: -189, x1: -163, z0: 87.3, z1: 108.7 }, pad: { x0: -186, x1: -164, z0: 98.7, z1: 108.7 }, pick: { x: -175, z: 103.4 }, sign: { x: -184.6, z: 106 },
  house: { x0: -180, x1: -167, z0: 88.9, z1: 97.3, wall: '#f6c9d6', H: 3, roof: '#7c4a63', side: 1, door: -170.4, windows: [-177.6, -174], back: [-176], backDoor: -170, shop: true, cake: true } };
// a wedding: the table stands across, `s` = the way you back up to it (+1: your tail points to +z). Then the chairs, and the arch at the far end
export const WEDDINGS = [{ id: 'yard', name: 'A BACK YARD WEDDING, BACK STREET', x: 147.6, z: 132.4, s: 1, rows: 4, far: 17 }, { id: 'farm', name: 'A WEDDING AT THE FARM', x: -289, z: 47, s: 1, rows: 4, far: 17 }];

// ---------------------------------------------------------------- MOSTLY GONE
export const YARD = { x0: -157.4, x1: -143.4, z0: 81.4, z1: 96.4, pick: { x: -149.6, z: 92.4 }, hut: { x: -151.4, z: 84.6 } };
export const SITES = { shed: { x: -136, z: 143.4, r: 7, name: 'A BACK YARD, BACK STREET', x0: -142.5, x1: -129.5, z0: 136.9, z1: 150.4 }, pool: { x: -151.6, z: 138.9, r: 8, name: 'THE YARD WITH THE POOL', x0: -159, x1: -144, z0: 130.4, z1: 148.4 }, garage: { x: -49.6, z: 134.4, r: 8, name: 'THE HOUSE WITH TWO GARAGE DOORS', x0: -65, x1: -45, z0: 128.4, z1: 140.4 }, duplex: { x: 36, z: 134.9, r: 11, name: 'THE DUPLEX, BACK STREET', x0: 26, x1: 46, z0: 127.4, z1: 142.4 } };
// gravel somebody put down for a crane, the flower beds, and where the middle of the turntable does the most good: x, z, and which way the truck looks
export const PADS = [{ x0: -146.8, x1: -140.8, z0: 124.7, z1: 134.6 }];
export const BEDS = { shed: [{ x0: -134, x1: -130.8, z0: 138.3, z1: 139.5 }], pool: [{ x0: -157.4, x1: -150, z0: 131.4, z1: 132.5 }], garage: [{ x0: -50.3, x1: -46.4, z0: 128.2, z1: 129.3 }], duplex: [{ x0: 31, x1: 35.4, z0: 128.1, z1: 129.2 }, { x0: 36.6, x1: 41.4, z0: 128.1, z1: 129.2 }] };
export const PARK = { shed: [[-143.8, 130.1, 0]], pool: [[-143.8, 125.2, 0]], garage: [[-59.1, 122.7, Math.PI], [-59.1, 116, Math.PI / 2]], duplex: [[31.6, 123.8, Math.PI], [31.6, 115.1, Math.PI / 2]] };

// ---------------------------------------------------------------- WE LAUNCH BOATS: a gravel lot south of the lake, a hump, and a concrete ramp down into it
export const LOT = { x0: 209, x1: 253, z0: 171, z1: 200, y: 0.15 }, RAMP = { x: 230, half: 3.7, top: 166.6, foot: 176, end: 149.4, crest: 1.0, slope: 0.235 };
export const PIER = { x: 236.2, z: 160.4, hl: 7.6, hw: 1.0, y: 0.42 }, HUT = { x: 215, z: 194.6 }, SPACE = { x: 246.4, z: 187.5, w: 4.6, l: 12.5 }, HITCH = { x: 226, z: 185.5, yaw: Math.PI };
// a truck in deep water: how high the lake is holding it up just now (boats.js says; the trucks' ground in main.js asks)
export const RAFT = { on: false, y: 0, lift: (x, z, h) => (h < RAFT.y && x > 203 && x < 256 && z > 128 && z < 166 ? RAFT.y : h) };
const RZ = { x0: RAMP.x - RAMP.half, x1: RAMP.x + RAMP.half, z0: RAMP.end, z1: RAMP.foot };
const rampY = (z) => { const R = RAMP; if (z >= R.foot) return LOT.y; if (z > R.top) return LOT.y + (R.crest - LOT.y) * clamp((R.foot - z) / (R.foot - R.top)) ** 1.55; const d = R.top - z; return R.crest - R.slope * (d - 1.6 * (1 - Math.exp(-d / 1.6))); };
export const onRamp = (x, z, m = 0) => inR(RZ, x, z, m), inLot = (x, z, m = 0) => inR(LOT, x, z, m) || inR(RZ, x, z, m);
// the ground there, over whatever the land was (h)
export function launch(x, z, h) {
  if (x < 196 || x > 266 || z < 144 || z > 214) return h; if (onRamp(x, z)) return rampY(z);
  const o = outR(LOT, x, z), q = outR(RZ, x, z); let y = o < 7 ? lerp(LOT.y, h, sst(0, 7, o)) : h; if (q < 1.6) { const r = rampY(clamp(z, RAMP.end, RAMP.foot)); y = lerp(r, y, sst(0, 1.6, q)); } return y;
}
// ... and what the coarse land under it is pressed down to, so none of it comes up through the gravel
export function under(x, z, h) { if (x < 196 || x > 266 || z < 144 || z > 214) return h; const o = outR(LOT, x, z), q = outR(RZ, x, z); if (o < 8) h = lerp(LOT.y - 0.55, h, sst(3.5, 8, o)); if (q < 5) h = Math.min(h, lerp(rampY(clamp(z, RAMP.end, RAMP.foot)) - 0.5, h, sst(3, 5, q))); return h; }
// flat under the bakery
export const flat = (x, z, h) => { const o = outR(BAKERY.lot, x, z); return o > 5 ? h : h * sst(0, 5, o); };
// what is underfoot: 3 concrete, 4 street, 9 gravel (nothing of ours: -1)
export function surf(x, z) { { const s = surf2(x, z); if (s >= 0) return s; } if (x > 196 && z > 144) return onRamp(x, z) && z < RAMP.foot - 3 ? 3 : inR(LOT, x, z, 0.5) ? 9 : -1; if (x < -160 && z > 74) return inR(BAKERY.pad, x, z) ? 4 : inR(BAKERY.house, x, z, 1) ? 3 : -1; return -1; }
// nothing grows in any of it
export const taken = (x, z, m = 0) => taken2(x, z, m) || inR(BAKERY.lot, x, z, 1 + m) || inR(YARD, x, z, m) || inLot(x, z, 4 + m) || inR({ x0: 232, x1: 240, z0: 150, z1: 170 }, x, z, 2 + m) || Object.values(SITES).some((s) => inR(s, x, z, 1 + m)) || PADS.some((p) => inR(p, x, z, 0.5 + m)) || WEDDINGS.some((w) => Math.abs(x - w.x) < 9 + m && z > w.z - 12 && z < w.z + w.far + 3);
