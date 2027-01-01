// Go-kart test: where the newer things stand, in numbers, so the land, the roads and the trees can all keep out of their way.
// LITTLE FIZZ CREEK (creek.js) and its bridges, the lake at the end of it, the town's water tower, the wind turbines on their ridge,
// the corn, and what lives by the barn. It imports nothing. x runs right, z towards you, metres.
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const CREEK_NAME = 'LITTLE FIZZ CREEK', TOWN = 'PLEASANT FALLS';

// a road goes over the creek here, on a hump: h = how much higher, l = how far each way it takes to climb, half = half the length of the bridge itself
export const bridges = [
  { id: 'main', road: 'mainE', x: 176, z: 34.8, h: 0.75, l: 12, half: 4.4 },
  { id: 'county', road: 'east', x: 194, z: 85, h: 1.15, l: 13, half: 5.2 },
  { id: 'river', road: 'top', x: -361.5, z: -33.8, h: 0.9, l: 14, half: 5.4 }];
export const hump = (name, x, z) => { let y = 0; for (const b of bridges) if (b.road === name) { const l = Math.hypot(x - b.x, z - b.z); if (l < b.l) y = Math.max(y, b.h * sst(b.l, 2.5, l)); } return y; };
export const culvert = { x: 177.6, z: 64, half: 3.4 };                         // under the service road, in a pipe
export const lake = { x: 229, z: 147, rx: 24, rz: 16, y: -0.24, deep: 2.6 };

// the town's water tower: a tank on four legs, between the back hedge, the woods and the far field
export const tower = { x: 80, z: -37, foot: 5.2, top: 3.4, tank: 19, r: 5.4, h: 6.6 };          // foot, top = how far out the legs stand; tank = how high it starts

// the wind turbines, along a low ridge in the far north-west; `line` = the top of the ridge
export const turbines = [[-116, -446], [-144, -449], [-172, -446], [-200, -440], [-228, -428], [-254, -411]].map(([x, z], i) => ({ x, z, i }));
export const RIDGE = 8.5; export function ridgeAt(x, z) { if (x > -78 || x < -292 || z > -372 || z < -490) return 0; let d = 1e9; for (let i = 0; i + 1 < turbines.length; i++) { const a = turbines[i], b = turbines[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)); d = Math.min(d, Math.hypot(x - a.x - dx * t, z - a.z - dz * t)); } return RIDGE * sst(38, 7, d); }

// the corn: two pieces that make an L round the farm. And the farm
export const corn = [{ x0: -372, z0: 106, x1: -212, z1: 172 }, { x0: -372, z0: 34, x1: -320, z1: 106 }];
export const inCorn = (x, z, m = 0) => corn.some((f) => x > f.x0 - m && x < f.x1 + m && z > f.z0 - m && z < f.z1 + m);
export const pasture = { x0: -314, z0: 36, x1: -214, z1: 101 }, coop = { x: -268, z: 90, yaw: -0.5 }, herd = { x: -243, z: 62, r: 17 };

// nothing else may stand here
export const taken = (x, z, m = 0) => Math.hypot(x - tower.x, z - tower.z) < 11 + m || turbines.some((t) => Math.hypot(x - t.x, z - t.z) < 7 + m) || inCorn(x, z, 1 + m) || Math.hypot(x - coop.x, z - coop.z) < 9 + m;
