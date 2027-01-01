// Go-kart test: where the monster truck grounds stand. arena.js and arenaview.js know them in their own metres, as if they
// lay on a flat field; this puts them in the world: down in the valley behind the quarry (valley.js), at the bottom of the
// hill. AT is all there is to move them by. Everything outside those two files uses the numbers from here.
import * as A from './arena.js';
import * as F from './bowlfloor.js';

export const AT = { x: -60, y: -22, z: -392 };
const here = (p) => ({ ...p, x: p.x + AT.x, z: p.z + AT.z });
export const X0 = A.A.x0 + AT.x, NORTHWARD = -296;                       // its land begins right of X0, at the foot of the ridge
export const inArena = (x, z) => x > X0 && z < NORTHWARD;
// all of it, corner to corner, in the world's own metres, and how far outside that a point is (0 = standing in it). Whoever switches
// things on and off measures from here: the stadium goes on a long way past where the valley stops
export const LAND = { x0: X0, x1: A.A.x1 + AT.x, z0: A.A.z0 + AT.z, z1: NORTHWARD }, gap = (x, z) => Math.hypot(Math.max(LAND.x0 - x, 0, x - LAND.x1), Math.max(LAND.z0 - z, 0, z - LAND.z1));
export const heightA = (x, z) => AT.y + A.heightA(x - AT.x, z - AT.z), surfA = (x, z) => (F.inPit(x - AT.x, z - AT.z) || muddy(x, z) ? A.MUDDY : A.DIRTY);
// rain on the floor (I MUST MONSTER TRUCK! has no roof): it turns to mud, in patches that grow. soaked.k = how wet it is (main.js says so every frame);
// patch = 0 to 1, where it starts and where it comes last; from = how high that has to be to be mud now. openbowl.js draws it by the same numbers
export const soaked = { k: 0, get from() { return 1.04 - 0.56 * Math.max(0, Math.min(1, (this.k - 0.3) / 0.6)); } };
export const patch = (x, z) => 0.5 + 0.28 * Math.sin(x * 0.19 + 1.7 * Math.sin(z * 0.11)) + 0.22 * Math.sin(z * 0.23 + 1.3 * Math.sin(x * 0.16 + 2));
function muddy(x, z) { if (soaked.k < 0.3) return false; const a = x - AT.x, b = z - AT.z; return F.onFloor(a, b) && patch(a, b) > soaked.from && F.heightF(a, b) < 0.3; }
// on the floor, in one of the tunnels, or on the course outside
export const placeOf = (x, z) => A.placeOf(x - AT.x, z === undefined ? undefined : z - AT.z), inBowl = (x, z, m) => A.inBowl(x - AT.x, z - AT.z, m);
export const DOOR = { ...A.DOOR, x0: A.DOOR.x0 + AT.x, x1: A.DOOR.x1 + AT.x }, DOORS = A.DOORS.map((d) => ({ ...d, z: d.z + AT.z }));
export const lap = A.lap.map(here), gates = A.gates.map(here), line = here(A.line), cars = A.cars.map(here), jumps = A.jumps.map(here);
export const starts = Object.fromEntries(Object.entries(A.starts).map(([k, v]) => [k, here(v)]));
export const shut = A.shut, BOOTH = here(A.BOOTH), BAY = here(A.BAY);
export const arch = { x: X0 + 1, z: 25.7 + AT.z }, middle = { x: A.S.x + AT.x, z: A.S.z + AT.z }, front = { x: DOOR.x0, y: AT.y + 20, z: 8 + AT.z };          // the way in, the middle of the floor, and the big sign over the doors
// the floor (bowlfloor.js), in the world's metres
const w = (f) => (x, z, ...o) => f(x - AT.x, z - AT.z, ...o);
export const FLOOR = { ...F, popAt: w(F.popAt), wallNear(x, z) { const q = F.wallNear(x - AT.x, z - AT.z); return q && { ...q, o: here(q.o) }; }, inPit: w(F.inPit), onFloor: w(F.onFloor), press: w(F.press), spots: Object.fromEntries(Object.entries(F.spots).map(([k, v]) => [k, here(v)])), kickers: F.kickers.map((k) => ({ ...here(k), mid: k.mid + AT.z })), stand: here(F.stand), popups: F.popups.map(here), pit: here(F.pit), walls: F.walls.map(here) };
export const init = ({ circle, box, prop }) => A.init({ circle: (x, z, r, kind, top) => circle(x + AT.x, z + AT.z, r, kind, top === undefined ? top : top + AT.y), box: (x, z, hx, hz, a, kind, top) => box(x + AT.x, z + AT.z, hx, hz, a, kind, top === undefined ? top : top + AT.y), prop: (type, x, z, ...o) => prop(type, x + AT.x, z + AT.z, ...o) });
