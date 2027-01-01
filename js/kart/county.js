// Go-kart test: the country between the places: farmland, a river down the left, cliffs along the back, a ridge behind the quarry with
// the road cut through it, and a tall hedge at the front. Only the numbers (roads.js has the roads); countyview.js draws it, in
// squares, as you come near. Each place keeps its own land: this is everything that is left over.
import { END } from './streets.js';
import { rng } from './mesh.js';
import { N, TOP, heightN } from './north.js';
import { V, wild } from './valley.js';
import { AT, X0, inArena } from './bowl.js';
import { bigH } from './bighill.js';
import { F, inRace } from './raceway.js';
import { carve, shore } from './creek.js';
import { ridgeAt, corn, pasture, taken } from './sites.js';
import { flat, inLot } from './bunplan.js';
import * as JOB from './jobplan.js';
import { lay, sunk, shelf } from './gigplan.js';
import { near, off, offOld, cut, top, atHome, inGrounds, HOME, PG, junctions } from './roads.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
export const BOUNDS = { x0: -440, x1: 330, z0: -520, z1: 222 }, HEDGE = 178, CLIFF = -468, EAST = 326;
// whose land is it? (county: nobody else's)
export const inCounty = (x, z) => !(atHome(x, z) || inGrounds(x, z) || inRace(x, z) || (x > N.x0 && x < N.x1 && z > N.z0 && z < N.z1) || (x > V.x0 && x < V.x1 && z > V.z0 && z < V.z1) || inArena(x, z));

// ---------------------------------------------------------------- the river
export const river = [[-262, -560], [-268, -520], [-292, -470], [-338, -430], [-372, -370], [-392, -290], [-398, -200], [-404, -110], [-402, -20], [-396, 60], [-404, 140], [-412, 250]];
export const waterAt = (z) => -1.7 + 9 * sst(-210, -400, z), WIDE = 8;          // (it comes down out of the hills)
export function riverOff(x, z) { if (x > -225) return 99; let d = 1e9; for (let i = 0; i + 1 < river.length; i++) { const [ax, az] = river[i], [bx, bz] = river[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), q = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (q < d) d = q; } return Math.sqrt(d); }

// ---------------------------------------------------------------- how high the land is
const roll = (x, z) => 0.5 * Math.sin(x * 0.041 + 0.6) * Math.sin(z * 0.047 - 0.9) + 0.18 * Math.sin(x * 0.12 - z * 0.09);
// behind the stadium: down from the ridge to its floor
const hollow = (x, z) => { const k = sst(X0, X0 + 40, x), t = clamp((V.z1 - 2 - z) / (66 - 18 * k)); return wild(X0, z) * (1 - k) + k * (TOP + (AT.y - 0.6 - TOP) * t * t * (3 - 2 * t) + 2.4 * Math.sin(x * 0.05) * Math.sin(t * Math.PI) + 3 * Math.sin(x * 0.021 + 1) ** 2 * (1 - t)); };
// the ridge the quarry is dug into, running out on both sides
const ridge = (x, z) => { const o = x > 0 ? x - N.x1 : N.x0 - x; return Math.max(TOP * sst(-196, -240, z), TOP * sst(-158, -176, z) * sst(42, 2, o)) + (x > X0 ? 3 * Math.sin(x * 0.021 + 1) ** 2 * sst(X0, X0 + 40, x) * sst(-212, V.z1, z) : 0); };
function lie(x, z) {
  let h = 0;
  if (z < V.z0 && x > V.x0 && x < X0) h = wild(x, z);
  else if (x > 0) { if (z < V.z1) h = hollow(x, z); else if (z < -28) { h = ridge(x, z) + roll(x, z) * sst(66, 100, x) * sst(-34, -60, z); if (x < N.x1 + 14) h = lerp(heightN(N.x1 - 0.2, z), h, sst(N.x1, N.x1 + 14, x)); } }
  else if (z < V.z1) h = bigH(x, z, wild(V.x0, z) + Math.min(60, V.x0 - x) * 0.03 * sst(V.z1, V.z1 - 12, z) + roll(x, z) * sst(V.x0, V.x0 - 25, x));
  else if (z < N.gateZ) { h = ridge(x, z) + roll(x, z) * sst(N.gateZ, N.gateZ - 22, z) * sst(N.x0, N.x0 - 25, x); if (x > N.x0 - 14 && x < N.x0) h = lerp(heightN(N.x0 + 0.2, z), h, sst(N.x0, N.x0 - 14, x)); h = bigH(x, z, h); }
  // (flat by the two streets and THE BOTTLENECK's fence, and rolling a little everywhere else)
  if (z > -28 || (x < F.x1 && z >= N.gateZ)) h += roll(x, z) * sst(4, 40, Math.max(HOME.x0 - x, x - HOME.x1, z - HOME.z1)) * (z < -28 ? sst(F.x0 - 21, F.x0 - 40, x) : sst(-28, -12, z)) * sst(PG.west, PG.west - 20, x);
  if (z > HEDGE) h += sst(HEDGE + 2, HEDGE + 46, z) * (4 + 2.5 * Math.sin(x * 0.02)); if (z < CLIFF - 2) h += 30 * sst(CLIFF - 3, CLIFF - 16, z) + 3 * Math.sin(x * 0.11) * sst(CLIFF - 3, CLIFF - 12, z);
  h += ridgeAt(x, z);
  const r = riverOff(x, z); if (r < 46) { const w = waterAt(z); h = lerp(w - 1.1, h, sst(WIDE - 2, WIDE + (h - w > 5 ? 9 : 22), r)); }
  return h;
}
export const heightC = (x, z) => carve(x, z, JOB.under(x, z, shelf(x, z, cut(x, z, JOB.flat(x, z, flat(x, z, lay(x, z, lie(x, z)))))))), land = (x, z) => sunk(x, z, heightC(x, z));          // (land = what is drawn: under the cemetery's lawn, which is its own piece, it goes down out of the way)
// fields: corner to corner, and which way they are ploughed
// (the first is grass, for the cows. The last two are the corn: corn.js)
export const fields = [{ ...pasture, c: '#7d9440', a: 0, grass: true }, { x0: -212, z0: -326, x1: -156, z1: -256, c: '#b98f58', a: 1.2 }, { x0: -330, z0: -296, x1: -268, z1: -206, c: '#c9c56e', a: 0.1, crop: 1 }, { x0: 82, z0: -132, x1: 172, z1: -52, c: '#8fae4e', a: 1.4, crop: 1 }, ...corn.map((f) => ({ ...f, c: '#8a6a42', a: 0, corn: true }))];
export const fieldAt = (x, z, m = 0) => fields.find((f) => x > f.x0 - m && x < f.x1 + m && z > f.z0 - m && z < f.z1 + m);
// grass, leaves in the fields, and the road's own (4 street, 9 gravel, 1 dirt)
export const surfOf = { road: 4, gravel: 9, dirt: 1 };
export const surfC = (x, z) => (fieldAt(x, z) && !fieldAt(x, z).grass ? 7 : riverOff(x, z) < WIDE + 1 ? 8 : 0);
export { near, off, top };

// ---------------------------------------------------------------- the edges of the world: the river, the cliffs, the hedge and the hills
export function edge(x, z, r, out) {
  const push = (nx, nz, depth, kind) => out.push({ nx, nz, depth, kind, edge: true });
  if (z > HEDGE - r - 1 && x < 204) push(0, -1, z + r + 1 - HEDGE, 'thicket'); else if (z > HEDGE && x < 207 + r && x >= 204) push(1, 0, 207 + r - x, 'thicket');          // (it stops at the gravel lot of WE LAUNCH BOATS)
  if (x < V.x0 && z < CLIFF + r) push(0, 1, CLIFF + r - z, 'rock');
  if (x < -225) { const d = riverOff(x, z), want = WIDE - 1.5 + r; if (d < want) { const e = 0.5, gx = riverOff(x + e, z) - riverOff(x - e, z), gz = riverOff(x, z + e) - riverOff(x, z - e), l = Math.hypot(gx, gz) || 1, s = gx >= -0.001 ? 1 : -1; push(gx / l * s, gz / l * s, want - d, 'thicket'); } }
  // north of the proving grounds: the thicket at the far right of the ridge. (Behind the stadium it is on your left, coming the other way)
  if (x > 104 && z < PG.north && z > -297) { if (x > EAST + 5) push(0, -1, z + r + 297, 'thicket'); else if (x > EAST - r) push(-1, 0, x + r - EAST, 'thicket'); }
}

// ---------------------------------------------------------------- what stands about
export const barn = { x: -291, z: 85, yaw: Math.PI / 2, w: 13, d: 20, h: 6 }, silo = { x: -302, z: 71, r: 3.3 };
export const trees = [], rocks = [], rails = [], hay = [];
export function init({ circle, box }) {
  const R = rng(7741), ok = (x, z, m) => inCounty(x, z) && offOld(x, z) > m && riverOff(x, z) > WIDE + 4 && !fieldAt(x, z, 4) && Math.hypot(x - barn.x, z - barn.z) > 24 && junctions.every((j) => !j.post || Math.hypot(x - j.post[0], z - j.post[1]) > 6);
  let spared = 0; for (let k = 0; k < 9000 && trees.length + spared < 520; k++) {
    const x = -384 + R() * 612, z = -458 + R() * 634, s = 0.85 + R() * 0.6, thick = Math.sin(x * 0.037 + 1) * Math.sin(z * 0.041 + 2) + 0.5 * Math.sin(x * 0.09 - z * 0.07); if (thick < (x > 60 && z < -150 ? -0.5 : 0.08) || !ok(x, z, 4.2) || (z > -28 && Math.abs(x) < 168 && z < END + 8) || trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 24)) continue;
    const t = { x, z, s, a: R() * 6.28, big: false, c: R(), county: true }; if (inLot(x, z, 3.5)) { spared++; continue; } t.col = circle(x, z, 0.4 * s, 'tree'); trees.push(t);
  }
  for (let k = 0; k < 900 && rocks.length < 60; k++) { const x = -380 + R() * 600, z = -456 + R() * 300, s = 0.5 + R() * 1.1; if (!ok(x, z, 2.5 + s) || trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 9)) continue; rocks.push({ x, z, s, a: R() * 6.28, sq: 0.6 + R() * 0.35, c: R(), col: circle(x, z, s * 0.86, 'rock', land(x, z) + s) }); }
  // a post and rail fence round each field, with a gap to drive in by. It is only sticks: anything goes through it
  fields.forEach((f, n) => { if (f.corn) return; const c = [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]]; for (let i = 0; i < 4; i++) { const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4], l = Math.hypot(bx - ax, bz - az), m = Math.round(l / 3.2); for (let k = 0; k < m; k++) { const t = (k + 0.5) / m, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (Math.abs(t - 0.5) * l < 4 || offOld(x, z) < 2.2) continue; rails.push({ x, z, yaw: -Math.atan2(bz - az, bx - ax), l: l / m, field: n, st: 0, t: 0 }); } } });
  for (let k = 0; k < 14; k++) { const f = fields[k % 2 ? 2 : 0], x = f.x0 + 8 + R() * (f.x1 - f.x0 - 16), z = f.z0 + 8 + R() * (f.z1 - f.z0 - 16); if (Math.hypot(x - barn.x, z - barn.z) < 20 || taken(x, z, 2)) continue; hay.push({ x, z, yaw: R() * 3 }); hay[hay.length - 1].y = land(x, z); }
  barn.c = box(barn.x, barn.z, barn.d / 2, barn.w / 2, barn.yaw, 'wall', barn.h + 5);          // (barn.js builds it) circle(silo.x, silo.z, silo.r, 'wall', 14);
}
