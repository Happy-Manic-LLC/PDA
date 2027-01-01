// Go-kart test: where the SOGGY BUN stands, in numbers: the lot on the corner of the main street and the county road, the building, the
// drive-through lane round the back of it, and what stands along the lane. It imports nothing, so the land, the roads and the maps can all ask.
// x runs right, z towards you, metres. (bun.js builds it, gigs.js sends you there)
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// (DZ: how far it all moved down when the streets were made wide enough for the trucks)
export const DZ = 9.1, LOT = { x0: -189.6, x1: -162.7, z0: 31 + DZ, z1: 72.4 + DZ };
export const HOUSE = { x0: -184, x1: -170.4, z0: 43 + DZ, z1: 55 + DZ, wall: '#f1e6cc', H: 3.05, roof: '#b3372b', side: -1, door: -179.6, windows: [-182.4, -176.6, -173.6], back: [-181.5, -173.2], backDoor: -177.4, bun: true };
// the lane: in off the county road, along the back, round the corner, past the window and out onto the main street. Its middle, and half its width
export const LANE = { half: 2.55, R: 9, in: [-195.8, 68 + DZ], turn: [-175.6, 59 + DZ], out: [-166.6, 34.9] };
export const lane = (() => { const p = [], add = (x, z, tx, tz) => { const q = p[p.length - 1]; p.push({ x, z, tx, tz, s: q ? q.s + Math.hypot(x - q.x, z - q.z) : 0 }); }, { R, turn: [cx, cz], in: [ix, iz], out: [ox, oz] } = LANE; for (let x = ix; x < cx; x += 0.6) add(x, iz, 1, 0); for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI / 2; add(cx + Math.sin(a) * R, cz + Math.cos(a) * R, Math.cos(a), -Math.sin(a)); } for (let z = cz - 0.6; z > oz; z -= 0.6) add(ox, z, 0, -1); return p; })();
const ans = { d: 99, s: 0, side: 0, x: 0, z: 0, tx: 0, tz: 1 };          // d = how far off its middle, s = how far along, side = which side (left is +)
export function laneAt(x, z) { ans.d = 99; if (x < LOT.x0 - 6 || x > LOT.x1 + 2 || z < LOT.z0 - 4 || z > LOT.z1 + 2) return ans; let b = 1e9, q = null; for (const p of lane) { const l = (p.x - x) ** 2 + (p.z - z) ** 2; if (l < b) { b = l; q = p; } } const w = (x - q.x) * q.tz - (z - q.z) * q.tx; return Object.assign(ans, { d: Math.sqrt(b), s: q.s, side: w, x: q.x, z: q.z, tx: q.tx, tz: q.tz }); }
// what stands along it. (The driver sits on the left, so everything you talk to is on the left)
export const BAR = { x: -186.2, z: 68 + DZ }, MENU = { x: -178.6, z: 64.3 + DZ }, WINDOW = { x: -170.4, z: 47.4 + DZ }, AWNING = { x0: -169.75, x1: -163.75, z0: 43.6 + DZ, z1: 51.4 + DZ }, SIGN = { x: -187, z: 34 + DZ }, STOP = { menu: 12.6, window: 0 };
{ const near = (x, z) => laneAt(x, z).s; STOP.menu = near(MENU.x - 0.4, 68 + DZ); STOP.window = near(-166.6, WINDOW.z - 0.3); }
export const TABLES = [[-186.2, 40.2 + DZ, 0.2], [-186.4, 46.4 + DZ, -0.1], [-186.1, 52.4 + DZ, 0.15]], DUMPSTER = { x: -182.4, z: 58.4 + DZ, yaw: 0.06 }, CANS = [[-173.6, 71.4], [-167.4, 67.2], [-163.2, 60.4], [-163.2, 55.4], [-184.6, 64.7], [-170.9, 57.6], [-171.7, 57.9]].map(([x, z]) => [x, z + DZ]);
export const inLot = (x, z, m = 0) => x > LOT.x0 - m && x < LOT.x1 + m && z > LOT.z0 - m && z < LOT.z1 + m;
// the land under it is flat, and blends into what is round it
export const flat = (x, z, h) => { if (!inLot(x, z, 6)) return h; const o = Math.max(LOT.x0 - x, x - LOT.x1, LOT.z0 - z, z - LOT.z1, 0); return h * sst(0, 6, o); };
// what is underfoot: street in the lane and the lot, concrete round the building
export const surf = (x, z) => (!inLot(x, z) && laneAt(x, z).d > LANE.half ? -1 : x > HOUSE.x0 - 1.3 && x < HOUSE.x1 + 0.7 && z > HOUSE.z0 - 1.6 && z < HOUSE.z1 + 1.4 ? 3 : laneAt(x, z).d < LANE.half + 0.1 || z < 42 + DZ ? 4 : 0);
