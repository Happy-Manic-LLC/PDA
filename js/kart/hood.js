// Go-kart test: the rest of the neighborhood, south of the houses across the street. A second street (z 96 to 105), four
// cross streets joining it to the first, a dirt alley of jumps behind the houses (z 64), and the lot: shipping containers to
// jump along and a bowl. This file is the numbers: how high, what is underfoot, who parks where. world.js puts up the houses,
// hoodview.js draws the dirt, traffic.js drives on the streets.
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, rise = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(t, 1.5) * (1.08 - 0.08 * t));
const DIRT = 1, CONCRETE = 3, STREET = 4, CREEK = 8;

export const CROSS = [-138, -50, 30, 146], CW = 4.3;                                          // the cross streets' middles, and half their width
export const S2 = { curbN: 96.4, curbF: 105, walkN: { z0: 93.15, z1: 94.65 }, walkF: { z0: 106, z1: 107.5 } }, Z0 = 30, END = 138, WIDE = 160;
export const rowC = [-120, -98, -76, -32, -10, 12, 48, 70, 92, 114], rowD = [-122, -98, -74, -30, -8, 14];       // the new houses: this side of the second street, and across it
export const drives = [...rowC.map((c) => ({ x0: c + 2.2, x1: c + 6.2, z0: 83, z1: S2.curbN })), ...rowD.map((c) => ({ x0: c + 2.2, x1: c + 6.2, z0: S2.curbF, z1: 119 }))];
export const onCross = (x, m = 0) => CROSS.some((c) => Math.abs(x - c) < CW + m);

// ---------------------------------------------------------------- the alley: every jump is the same from both ends
// g = from its middle to the lip, up = how long the ramp is, drop = how soon it falls away behind the lip; t = half a flat top
export const ALLEY = { x0: -133.7, x1: 141.7, z: 64, z0: 53, z1: 72, hw: 3 };
const G = (x, g, h, up, drop, name) => ({ x, g, h, up, drop, name }), Tb = (x, t, h, up, name) => ({ x, t, h, up, name }), Ro = (x, n, step, h) => ({ x, n, step, h });
export const jumps = [Ro(-117, 4, 5, 0.42), Tb(-88, 3, 1.6, 7, 'table'), G(-50, 4.8, 2.3, 5.8, 0.45, 'street'), G(-6, 4.35, 2, 5.6, 0.4, 'pool'), G(30, 4.8, 2.3, 5.8, 0.45, 'street'), G(62, 4.3, 2, 5.8, 0.5, 'cars'), Tb(96, 4.5, 2.4, 9, 'big table'), Ro(125, 4, 5, 0.48)];
export const POOL = { x: -6, z: 64, hx: 3.9, hz: 4.6 };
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
export const LOT = { x0: 52, x1: 136, z0: 108.4, z1: 137 };
// two shipping containers, end to end with a gap between, a ramp up at either end and a kicker at the gap. (hw: half the deck)
export const BOXES = { z: 115, hw: 2.6, h: 2.5, a: [67, 79], b: [85, 97], ramp: 9, kick: 0.8, kl: 3.5 }, BOWL = { x: 117, z: 122.5, r: 10.5 };
export const lotJumps = [Tb(66, 2, 1.3, 5, 'lot table'), G(86, 3.4, 1.6, 5.2, 0.6, 'lot double')].map((J) => ({ ...J, z: 129, hw: 2.6 }));
function lotH(x, z) {
  const B = BOXES, v = Math.abs(z - B.z), mid = (B.a[1] + B.b[0]) / 2, u = Math.abs(x - mid), g = mid - B.a[1], e = mid - B.a[0]; let h = rough(x, z) * sst(0, 2, Math.min(x - LOT.x0, LOT.x1 - x, z - LOT.z0, LOT.z1 - z));
  if (v <= B.hw && u > g && u < e + B.ramp) return u < e ? B.h + B.kick * rise((g + B.kl - u) / B.kl) : B.h * rise((e + B.ramp - u) / B.ramp);
  const q = Math.hypot(x - BOWL.x, z - BOWL.z); if (q < BOWL.r + 3) h += 0.5 * sst(BOWL.r + 3, BOWL.r, q) - 2.9 * sst(BOWL.r, 4, q);
  for (const J of lotJumps) { const w = Math.abs(z - J.z); if (w < J.hw + 1.7) h += shape(J, x) * sst(J.hw + 1.7, J.hw, w); } return h;
}
const inLot = (x, z) => x > LOT.x0 && x < LOT.x1 && z > LOT.z0 && z < LOT.z1, inAlley = (x, z) => z > ALLEY.z0 && z < ALLEY.z1 && x > ALLEY.x0 && x < ALLEY.x1;

// ---------------------------------------------------------------- all of it: z from the far curb of the first street on
export const onRoad = (x, z) => (z >= S2.curbN && z < S2.curbF && Math.abs(x) < WIDE - 1) || (z >= Z0 && z <= S2.curbN && onCross(x));
export function heightH(x, z) {
  if (onRoad(x, z)) { if (z > S2.curbN) for (const r of drives) if (x >= r.x0 - 0.3 && x <= r.x1 + 0.3) { if (r.z1 === S2.curbN && z < S2.curbN + 0.7) return -0.12 * (z - S2.curbN) / 0.7; if (r.z0 === S2.curbF && z > S2.curbF - 0.7) return -0.12 * (S2.curbF - z) / 0.7; } return -0.12; }
  return inAlley(x, z) ? alleyH(x, z) : inLot(x, z) ? lotH(x, z) : 0;
}
export function surfH(x, z) {
  if (onRoad(x, z)) return STREET; if ((z >= S2.walkN.z0 && z <= S2.walkN.z1) || (z >= S2.walkF.z0 && z <= S2.walkF.z1)) return CONCRETE;
  if (inAlley(x, z)) { const v = Math.abs(z - ALLEY.z), px = Math.abs(x - POOL.x); if (px < POOL.hx - 0.4 && v < POOL.hz - 0.4) return CREEK; if (px < POOL.hx + 0.5 && v < POOL.hz + 0.9 && v > ALLEY.hw) return CONCRETE; return v < ALLEY.hw + 0.4 ? DIRT : -1; }
  if (inLot(x, z)) return Math.hypot(x - BOWL.x, z - BOWL.z) < BOWL.r + 0.6 || (Math.abs(z - BOXES.z) < BOXES.hw && ((x > BOXES.a[0] && x < BOXES.a[1]) || (x > BOXES.b[0] && x < BOXES.b[1]))) ? CONCRETE : DIRT;
  for (const r of drives) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return CONCRETE; return -1;
}
// back to the street when RESET is pressed down here
export const start = (x) => { const q = clamp(x, -125, 132); return { x: q, z: 101.15, yaw: Math.PI / 2 }; };
// what there is to jump, for the run (run.js): which one you are taking off from, and what is underneath you
export const all = [...jumps.filter((J) => !J.n).map((J) => ({ ...J, z: ALLEY.z })), ...lotJumps, { x: 82, z: BOXES.z, g: 3, h: BOXES.h + BOXES.kick, up: 21, name: 'boxes' }];
export const jumpAt = (x, z) => all.findIndex((J) => Math.abs(z - J.z) < 4 && Math.abs(x - J.x) < (J.g || J.t) + J.up);
export const under = (x, z, y) => { if (Math.abs(z - ALLEY.z) < 4) { if (Math.abs(x - POOL.x) < 3 && y > 0.7) return 'swim'; if (Math.abs(x - 62) < 2.6 && y > 1.3) return 'row'; if (y > 1.1 && onCross(x, -0.6)) return 'road'; } return Math.abs(z - BOXES.z) < 3 && Math.abs(x - 82) < 2.2 && y > 1.6 ? 'boxes' : null; };
// going up off a gap's lip: how fast upward the kart has to leave to come down on the far side (0 = this is not one). Under
// about 16 mph it is on its own
export const lift = (x, z, vx, g) => { const v = Math.abs(vx), J = v > 7 && all.find((q) => q.g && q.name !== 'boxes' && Math.abs(z - q.z) < (q.hw || ALLEY.hw) + 0.6 && (q.x - x) * vx > 0 && Math.abs(Math.abs(q.x - x) - q.g) < 1.2); return J ? Math.min(8.5, g * (Math.abs(J.x - x) + J.g + 1.3) * 1.04 / (2 * v)) : 0; };
// signs somebody put up (boards.js paints them: the words are in config/kart-run.json)
export const posts = { alley: { x: -130.5, z: 59.6, yaw: Math.PI / 2 - 0.25 }, pool: { x: -17.5, z: 60.2, yaw: Math.PI / 2 - 0.35 }, lot: { x: 60.5, z: 110.4, yaw: 0.12 }, dog: { x: 5.8, z: 91.6, yaw: Math.PI + 0.1 }, slow: { x: 37.4, z: 34.2, yaw: Math.PI / 2 + 0.75 } };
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
const side = (xs, z) => xs.map((x, i) => ({ x, z, yaw: i % 3 === 1 ? -E : E })), up = (xs, z, yaw) => xs.map((x) => ({ x: x + 4.2, z, yaw }));
export const cars = [...side([-121, -93, -78, 42, 66, 82, 118], 28.75), ...side([-108, -84, -62, -38, -18, 2, 44, 62, 80, 98, 122], 103.75), ...up([-82, 122], 13.8, 0), ...up([-110, 50, 90], 38.5, Math.PI), ...up([-98, -10, 70, 114], 88, 0), ...up([-122, -30], 112.5, Math.PI),
  // three in the alley, side by side under the jump, and an old one in the lot
  { x: 59.7, z: 64.2, yaw: 0.03 }, { x: 62, z: 63.7, yaw: Math.PI - 0.04 }, { x: 64.3, z: 64.3, yaw: -0.02 }, { x: 60.5, z: 122.5, yaw: 0.9 }].map((c, i, l) => ({ type: i >= l.length - 4 ? ['hatch', 'sedan', 'hatch', 'wagon'][i - l.length + 4] : MIX[i % MIX.length], ...c, fresh: i % 4 !== 3, paint: i + ((i / MIX.length) | 0) * 2 }));
// and somebody's vacation, parked at the end of the street
cars.push({ type: 'rv', x: 147, z: 28.6, yaw: E, fresh: true });
// and who is out driving: eight of them, one of each. Every one has another like it waiting out of sight, for when it is a pancake (slot = whose place it takes)
export const traffic = [0, 1].flatMap((again) => ['hatch', 'bus', 'rv', 'sedan', 'pickup', 'wagon', 'pvan', 'dvan'].map((type, i) => ({ type, slot: i, paint: again * 2 + (i % 2), fresh: true, traffic: true, x: -100 + i * 25, z: i % 2 ? 23.35 : 101.15, yaw: i % 2 ? -E : E })));
