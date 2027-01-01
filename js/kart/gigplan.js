// Go-kart test: where the three hauling jobs happen, in numbers. REST ASSURED (the funeral home at the west end of our street) and the cemetery on its
// hill, between the county road and the quarry; STUMPED (the lumber yard in the trees east of the quarry); ROCK BOTTOM HAULING (the hopper on the quarry's
// west lip, and the haul road over the spoil heap to the county road); and everywhere a trailer can be tipped out.
// It imports nothing, so the land, the roads, the trees and the maps can all ask. x runs right, z towards you, metres.
// (cemetery.js, casket.js, logs.js and quarryjob.js build what stands here; config/kart-gigs.json has the words and the money)
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const inR = (r, x, z, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;

// ---------------------------------------------------------------- the cemetery's hill: flat on top, and a slope you can come down on a sled
// hx, hz = half of the flat part; the rest says how far the slope runs each way
export const HILL = { x: -180, z: -212, hx: 20, hz: 14, top: 21, w: 39, e: 50, s: 49, n: 27 };
// 0 on the flat, 1 at the foot and beyond
export function down(x, z) {
  const H = HILL, ax = Math.max(0, Math.abs(x - H.x) - H.hx), az = Math.max(0, Math.abs(z - H.z) - H.hz); if (!ax && !az) return 0; const rx = x < H.x ? H.w : H.e, rz = z < H.z ? H.n : H.s; return Math.hypot(ax / rx, az / rz);
}
const A = 0.24, fall = (q) => (q <= 0 ? 0 : q >= 1 ? 1 : q < A ? q * q / (2 * A * (1 - A)) : q < 1 - A ? (q - A / 2) / (1 - A) : 1 - (1 - q) ** 2 / (2 * A * (1 - A)));
const bare = (x, z, h) => { const q = down(x, z); return q >= 1 ? h : h + Math.max(0, HILL.top - h) * (1 - fall(q)); };
// the road up: off the county road, round the front of it where the town can see you, round the quarry's side and in by the gate. [x, z, height]
export const CLIMB = [];
// the gate, and the drive across the top (it ends in front of the old tree)
export const GATE = { x: HILL.x + HILL.hx - 1.5, z: -213, w: 7.4 }, DRIVE = { z: -213, x0: -196, x1: HILL.x + HILL.hx + 3, w: 3.5 }, TREE = { x: -192.5, z: -221.2, r: 0.85 };
// the open graves: x, z = the middle of the hole, which runs along z. They are 3 long and 1.5 wide, with a pile of dirt beside each
export const PLOTS = [-190, -182, -174, -166].map((x, i) => ({ x, z: -203.6, i })), HOLE = { hl: 1.5, hw: 0.76, deep: 1.35 };
// the lawn round the graves is a piece of its own, with real holes in it (countyview.js): what is drawn under it goes down out of the way. LAWN = that piece, SUNK = where
export const LAWN = { x0: -196, x1: -160, z0: -209.4, z1: -197.8 }, SUNK = { x0: -193.9, x1: -162.1, z0: -207.3, z1: -199.9 };
export const sunk = (x, z, h) => (z < -190 && inR(SUNK, x, z) ? h - 1.9 : h);
export const inHole = (x, z, m = 0) => PLOTS.find((p) => Math.abs(x - p.x) < HOLE.hw - m && Math.abs(z - p.z) < HOLE.hl - m) || null;

// ---------------------------------------------------------------- the haul road goes over what came out of the quarry: a long heap with a road along the top of it
export const HEAP = { z: -150, x0: -182, x1: -116, flat: [-153, -145], h: 5.4, half: 4.9, bank: 0.58 };
const heapY = (x) => (x <= HEAP.x0 || x >= HEAP.x1 ? 0 : HEAP.h * (x < HEAP.flat[0] ? 1 - fall((HEAP.flat[0] - x) / (HEAP.flat[0] - HEAP.x0)) : x > HEAP.flat[1] ? 1 - fall((x - HEAP.flat[1]) / (HEAP.x1 - HEAP.flat[1])) : 1));

// ---------------------------------------------------------------- the lumber yard is up on the edge of the woods: its lane comes down along the bank to the road. [x, z, height]
const DOWN = [[166, -147.8, -0.3], [175, -141.6, -0.33], [179.4, -134.5, -0.32], [180, -126, -0.2], [180, -108, -0.05], [180.4, -100, 0.05], [182.4, -94.4, -0.1], [186.6, -91.4, -0.45], [193.9, -91, -0.72]];
const slope = (x, z, h, L = DOWN) => { let b = 1e9, y = 0; for (let i = 0; i + 1 < L.length; i++) { const [ax, az, ay] = L[i], dx = L[i + 1][0] - ax, dz = L[i + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < b) { b = d; y = ay + (L[i + 1][2] - ay) * t; } } return b < 9 ? lerp(y, h, sst(4.2, 9, b)) : h; };
// (after the road has cut its way through: the bank is the road's doing)
// (the gravel road out of the quarry: the foot of the hill is rounded off, and the far end comes up to the road instead of stopping below it)
const FOOT = [[-100, -148.4, 0], [-108, -149, -0.05], [-113, -149.6, 0.06], [-118, -149.9, 0.5], [-123, -150, 1.3], [-128, -150, 2.3], [-132, -150, 3.1], [-137, -150, 4.2], [-141, -150, 4.9], [-146, -150, 5.38], [-151, -150, 5.43]], UP = [[-254, -150, 0.02], [-264, -150, 0.03], [-272, -150.4, 0.14], [-280, -151.6, 0.34], [-287, -154.4, 0.56], [-290.4, -160, 0.72]], ROAD = [[-262, -176], [-275, -166], [-284, -162], [-293, -160], [-303, -159], [-322, -156]];
const off = (x, z) => { let b = 1e9; for (let i = 0; i + 1 < ROAD.length; i++) { const [ax, az] = ROAD[i], dx = ROAD[i + 1][0] - ax, dz = ROAD[i + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); b = Math.min(b, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return b; };
const haulway = (x, z, h) => (z < -166 || z > -138 ? h : x > -151 && x < -96 ? slope(x, z, h, FOOT) : x < -244 && x > -302 ? lerp(h, slope(x, z, h, UP), sst(4.5, 7.6, off(x, z))) : h);
export const shelf = (x, z, h) => { if (x < -96) return haulway(x, z, h); if (x < 166 || x > 200 || z > -84 || z < -152) return h; const edge = 189 + (z + 90) * 0.05, k = z > -93.2 ? 1 : sst(edge - 0.6, edge - 3.6, x); return k > 0 ? lerp(h, slope(x, z, h), k) : h; };

// ---------------------------------------------------------------- the land, over what it was (h). county.js asks
const CELL = 8, segs = new Map(); const key = (i, j) => i * 4099 + j;
export function lay(x, z, h) {
  if (x < -245 || x > -104 || z < -256 || z > -136) return h;
  const q = down(x, z); if (q < 1) { h = bare(x, z, h); const l = segs.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (l) { let b = 1e9, y = 0; for (const [ax, az, ay, dx, dz, dy, m] of l) { const t = clamp(((x - ax) * dx + (z - az) * dz) / m), d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2; if (d < b) { b = d; y = ay + dy * t; } } b = Math.sqrt(b); if (b < 10.5) h = lerp(y, h, sst(4.3, 10.5, b)); } }
  if (z > -172) { const y = heapY(x); if (y > 0) { const o = Math.max(0, Math.abs(z - HEAP.z) - HEAP.half); h = Math.max(h, y - o * HEAP.bank + 0.12 * Math.sin(x * 1.3 + z) * Math.min(1, o)); } }
  return h;
}
// (the climb, worked out once: fifty steps round the hill, each at the height the slope has there)
{ const P = [[-243.5, -213, 4.3], [-238.5, -212.4, 4.5]];
  for (const [x, z, y] of [[-233, -210.2, 5.0], [-228.4, -205.4, 5.55], [-225.9, -199.6, 6.15], [-224.3, -193.5, 6.75], [-221.6, -186.4, 7.4], [-217, -180, 8.1], [-211, -175.6, 8.85], [-203.6, -173.2, 9.55], [-195.6, -173.1, 10.2], [-188, -174.3, 10.95], [-180, -175.9, 11.9], [-172, -177.5, 12.9], [-163.6, -179.5, 13.9], [-156.6, -181.9, 14.8], [-151, -185.6, 15.6], [-147.7, -190.4, 16.3], [-146.4, -196, 17.0], [-146.6, -202, 17.9], [-148.8, -207.6, 18.9], [-153.2, -211.6, 19.9], [-158.4, -213, 20.7], [-164, -213, 21]]) P.push([x, z, y]); CLIMB.push(...P);
  for (let i = 2; i + 1 < P.length; i++) { const [ax, az, ay] = P[i], [bx, bz, by] = P[i + 1], dx = bx - ax, dz = bz - az, s = [ax, az, ay, dx, dz, by - ay, dx * dx + dz * dz]; for (let u = Math.floor((Math.min(ax, bx) - 11) / CELL); u <= Math.floor((Math.max(ax, bx) + 11) / CELL); u++) for (let v = Math.floor((Math.min(az, bz) - 11) / CELL); v <= Math.floor((Math.max(az, bz) + 11) / CELL); v++) { const k = key(u, v); if (!segs.has(k)) segs.set(k, []); segs.get(k).push(s); } } }

// ---------------------------------------------------------------- REST ASSURED: the house, the drive round in front of it
export const HOME = { lot: { x0: -158.6, x1: -136.6, z0: -22, z1: 25.4 }, house: { x0: -153.2, x1: -142, z0: -14.4, z1: -5, wall: '#f4f1e8', H: 3.4, roof: '#3d424a', side: 1, door: -147.6, windows: [-151.2, -144], back: [-150.6, -144.8], backDoor: -147.6, rest: true }, pick: { x: -147.6, z: 3.4, yaw: Math.PI / 2, r: 4.2 }, drive: { x: -147.6, r: 6.4, z: 9.6, half: 2.5 }, sign: { x: -147.6, z: 16.4 } };

// ---------------------------------------------------------------- STUMPED
export const MILL = { x0: 122, x1: 168, z0: -190, z1: -143, pick: { x: 148, z: -160.5, yaw: 0, r: 4.4 }, bay: { x: 148, z: -175, w: 4.4, l: 9.5 }, rack: { x: 142.6, z: -175 }, shed: { x: 130.5, z: -152, hw: 4.2, hd: 3 }, yard: { x0: 124, x1: 166, z0: -188, z1: -145 } };

// ---------------------------------------------------------------- ROCK BOTTOM HAULING: back up under the hopper, which stands at the closed end of its lines
export const PIT = { x0: -114, x1: -66, z0: -160, z1: -136.6, pick: { x: -101, z: -148, yaw: -Math.PI / 2, r: 4.4 }, hopper: { x: -84.5, z: -148 }, lane: { x0: -98, x1: -79, w: 4.6 }, hut: { x: -76, z: -140.4 } };

// ---------------------------------------------------------------- where it goes. x, z = the middle of the lines, w, l = across and along; yaw = the way you back in (the way your tail points)
export const DROPS = {
  house: { x: 150.4, z: 11.2, w: 10, l: 10.5, yaw: Math.PI, name: 'A HOUSE ON OUR STREET' }, farm: { x: -237, z: 15, w: 10.5, l: 10.5, yaw: Math.PI, name: 'THE FARM, BY THE ROAD' },
  drive: { x: 135, z: 13, w: 5.6, l: 17, yaw: Math.PI, name: 'A DRIVEWAY WITH NO DRIVEWAY' }, wall: { x: -172, z: 130, w: 9, l: 9, yaw: 0, name: 'A WALL SOMEBODY NEEDS' }, garden: { x: 173, z: 128.6, w: 8.4, l: 8.4, yaw: 0, name: 'A GARDEN, BACK STREET' } };
export const dropAt = (D, x, z, m = 0) => Math.abs(x - D.x) < D.w / 2 + m && Math.abs(z - D.z) < D.l / 2 + m;

// ---------------------------------------------------------------- the three roads (roads.js lays them: gravel, over the land as it is)
export const LANES = {
  hill: { w: 3.5, kind: 'gravel', drape: true, late: true, p: [...CLIMB.map(([x, z]) => [x, z]), [-172, DRIVE.z], [-184, DRIVE.z], [DRIVE.x0, DRIVE.z]] },
  haul: { w: 3.8, kind: 'gravel', drape: true, late: true, p: [[-100, -148.4], [-112, -149.6], [-130, -150], [-160, -150], [-200, -150], [-240, -150], [-264, -150], [-278, -151.2], [-287, -154.4], [-290.6, -160.6]] },
  mill: { w: 3.5, kind: 'gravel', drape: true, late: true, p: [[193.9, -91], [189.5, -91], [186, -91.7], [182.4, -94.4], [180.4, -100], [180, -108], [180, -126], [179.4, -134.5], [175, -141.6], [166, -147.8], [159, -151.6], [152, -154]] } };
const onLane = (x, z, m) => { for (const k in LANES) { const P = LANES[k].p, w = LANES[k].w + m; for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); if ((ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2 < w * w) return true; } } return false; };
// nothing grows in any of it. (On the hill there is the one old tree, and that is enough)
export const taken = (x, z, m = 0) => (x > -250 && x < -100 && z < -140 && z > -262 && down(x, z) < 0.86) || inR(PIT, x, z, m) || inR(MILL.yard, x, z, 1 + m) || onLane(x, z, 1.6 + m) || Object.values(DROPS).some((d) => Math.abs(x - d.x) < d.w / 2 + 5 + m && z > d.z - d.l / 2 - (d.yaw ? 3 : 9) - m && z < d.z + d.l / 2 + (d.yaw ? 12 : 14) + m);
export const inHome = (x, z, m = 0) => inR(HOME.lot, x, z, m);
// underfoot: 9 gravel, 3 concrete, 4 tarmac, 1 dirt (-1: nothing of ours). The roads have their own
export function surf(x, z) {
  if (z < -130) { if (x > 120) return inR(MILL.yard, x, z) ? 1 : -1; if (x < -60) return inR(PIT, x, z) ? 9 : Math.abs(z - DRIVE.z) < DRIVE.w && x > DRIVE.x0 - 2 && x < DRIVE.x1 ? 9 : -1; return -1; }
  if (x < -136 && x > -160 && z > -4 && z < 26) return onDrive(x, z) ? 4 : -1; return -1;
}
// the half ring in front of REST ASSURED: in at one end, past the steps, out at the other
export const onDrive = (x, z, m = 0) => { const D = HOME.drive, w = D.half + m, a = Math.abs(x - D.x); return z > D.z ? Math.abs(a - D.r) < w && z < 26.5 + m : Math.abs(Math.hypot(x - D.x, z - D.z) - D.r) < w; };
