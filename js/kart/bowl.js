// Go-kart test: where the monster truck grounds stand. arena.js and arenaview.js know them in their own metres, as if they
// lay on a flat field; this puts them in the world: down in the valley behind the quarry (valley.js), at the bottom of the
// hill. AT is all there is to move them by. Everything outside those two files uses the numbers from here.
import * as A from './arena.js';

export const AT = { x: -60, y: -22, z: -392 };
const here = (p) => ({ ...p, x: p.x + AT.x, z: p.z + AT.z });
export const X0 = A.A.x0 + AT.x, NORTHWARD = -244;                       // its land begins right of X0, and only beyond the quarry's rim
export const inArena = (x, z) => x > X0 && z < NORTHWARD;
export const heightA = (x, z) => AT.y + A.heightA(x - AT.x, z - AT.z), surfA = () => A.DIRTY;
// on the floor, in one of the tunnels, or on the course outside
export const placeOf = (x) => A.placeOf(x - AT.x);
export const DOOR = { ...A.DOOR, x0: A.DOOR.x0 + AT.x, x1: A.DOOR.x1 + AT.x }, DOORS = A.DOORS.map((d) => ({ ...d, z: d.z + AT.z }));
export const lap = A.lap.map(here), gates = A.gates.map(here), line = here(A.line), cars = A.cars.map(here), jumps = A.jumps.map(here);
export const starts = Object.fromEntries(Object.entries(A.starts).map(([k, v]) => [k, here(v)]));
export const arch = { x: X0 + 1, z: 25.7 + AT.z }, middle = { x: A.S.x + AT.x, z: A.S.z + AT.z }, front = { x: DOOR.x0, y: AT.y + 20, z: 8 + AT.z };          // the way in, the middle of the floor, and the big sign over the doors
export const init = ({ circle, box, prop }) => A.init({ circle: (x, z, r, kind, top) => circle(x + AT.x, z + AT.z, r, kind, top === undefined ? top : top + AT.y), box: (x, z, hx, hz, a, kind, top) => box(x + AT.x, z + AT.z, hx, hz, a, kind, top === undefined ? top : top + AT.y), prop: (type, x, z, ...o) => prop(type, x + AT.x, z + AT.z, ...o) });
