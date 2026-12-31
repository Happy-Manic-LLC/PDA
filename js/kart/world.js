// Go-kart test: the place. The house and garage, the driveway, the street with its curbs and the neighbours, and the
// backyard with the dirt loop, two jumps, the mud and puddles, the shed, the big tree, the swing set, the clothesline
// and the kiddie pool. Laid out from ../reference/go-kart/yard-map.png (1 map pixel = 5 cm; the map's middle is 0, 0;
// x runs right, z runs toward the street), with an open gate in the fence right of the garage, the street running
// far past both ends, and more mailboxes and trash cans along it.
//
// It also answers the driving questions: what surface is under a point (surfAt), how high the ground is (heightAt),
// and what solid things a circle touches (collide).
import * as THREE from 'three';
import { Parts, place, hipRoof, gableRoof, canvasTex, rng } from './mesh.js';
import { climbing, bermAt as northBerm, init as northInit, heightN, surfN, cliff, trail, TW, N as NORTH, areaOf as areaN, starts, trees as northTrees } from './north.js';
import * as ARENA from './bowl.js';
import * as VALLEY from './valley.js';
import { near as nearBig, bigAt, looseAt, start as bigStart } from './bighill.js';
import * as GROUNDS from './grounds.js';
import * as RACE from './raceway.js';
import { wet as pondWet, waterY } from './pond.js';
import * as CREEK from './creek.js';
import { taken } from './sites.js';
import { planHouse, windowBoxes, doorBoxes } from './houses.js';
import * as HOOD from './hood.js';
import * as BUN from './bunplan.js';
import * as JOB from './jobplan.js';
import { buildHoodView, cut, holes, roads } from './hoodview.js';
import * as COUNTY from './county.js';
import { atHome, inGrounds, junctions, measure, road as ROAD } from './roads.js';

export const GRASS = 0, DIRT = 1, MUD = 2, CONCRETE = 3, STREET = 4, PUDDLE = 5;
export const SURF_NAMES = ['grass', 'dirt', 'mud', 'concrete', 'street', 'puddle', 'trail', 'leaves', 'creek', 'gravel', 'rock', 'roots'];
export { ARENA, VALLEY, HOOD, RACE, COUNTY, inGrounds, atHome, measure };
export const areaOf = (z, x = 0) => (inGrounds(x, z) ? 'grounds' : COUNTY.inCounty(x, z) ? 'county' : RACE.inRace(x, z) ? 'race' : ARENA.inArena(x, z) ? ARENA.placeOf(x, z) : z < NORTH.z0 ? 'valley' : areaN(z));
// where RESET puts you: the start of whichever area you are in
export const startOf = (z, x = 0) => (JOB.inLot(x, z, 6) && { ...JOB.HITCH, speed: 0 }) || (inGrounds(x, z) && (x > GROUNDS.AT.x - GROUNDS.HX ? GROUNDS.START : GROUNDS.GATE)) || (COUNTY.inCounty(x, z) && onRoad(x, z)) || (RACE.inRace(x, z) && RACE.starts.start) || (z > 45 && !ARENA.inArena(x, z) && HOOD.start(x)) || (nearBig(x, z) && bigAt(x, z) && bigStart) || starts[areaOf(z, x)] || VALLEY.starts[areaOf(z, x)] || ARENA.starts[areaOf(z, x)] || L.start;

// the nearest bit of road, on the right-hand side of it, facing the way that is nearer home
export function onRoad(x, z) { let b = null, m = 1e9; for (const r of Object.values(ROAD)) if (r.kind === 'road') for (const p of r.p) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < m) { m = q; b = p; } } const s = (6 - b.x) * b.tx + (25.7 - b.z) * b.tz >= 0 ? 1 : -1; return { x: b.x - b.tz * s * 2, z: b.z + b.tx * s * 2, yaw: Math.atan2(b.tx * s, b.tz * s) }; }
export { junctions };

const lead = trail.filter((p) => p.z > -30);               // the first bit of the trail, from the loop out through the gap in the back fence
const PX = (px, py) => [(px - 768) / 20, (py - 512) / 20];

// ---------------------------------------------------------------- the layout
export const L = {
  start: { x: 11.4, z: 15.6, yaw: 2.0 },                  // on the driveway, nose toward the gate
  house: { x0: -24.15, x1: 5.1, z0: 3.0, z1: 11.0 },
  garage: { x0: 5.1, x1: 16.35, z0: 3.0, z1: 10.0 },
  driveway: { x0: 6.35, x1: 16.1, z0: 10.0, z1: 21.4 },
  bay: { x0: 6.3, x1: 15.2, z0: 3.6, z1: 9.0 },          // drive in here and you are home
  walk: { x0: -8.65, x1: -7.15, z0: 11.0, z1: 18.15 },
  sidewalk: { z0: 18.15, z1: 19.65 },
  curbN: 21.4, curbF: 30.0,                             // the street runs between the two curbs
  sidewalkF: { z0: 31.0, z1: 32.5 },
  streetX: 158,                                         // the street ends at ±158, at a row of barriers
  fence: { left: -31, right: 34, back: -25, side: 9.5, gate0: 21.9, gate1: 26.3, gap0: 16.0, gap1: 20.6 },       // gap = the way into the woods
  trackW: 4.6, spurW: 3.4,
  shed: { x: -4.9, z: -12.1, w: 3.6, d: 3.2 },
  tree: { x: 7.1, z: -13.85 },
  swing: { x: -18.4, z: -9.6 },
  line: { x0: -11.65, x1: -0.9, z: -5.1, h: 1.45 },
  pool: { x: 15.6, z: -7.1, r: 1.8 },
};
const nearHouses = [-46, -82, -118, 50, 86, 122];      // the neighbours on our side of the street (centre x)
const farHouses = [-110, -70, -30, 10, 50, 90, 130];   // and across it

// the dirt loop, traced off the map (clockwise from the left side), and the spur out through the gate to the driveway
const TRACK_PX = [[225, 250], [255, 160], [330, 118], [430, 112], [540, 118], [680, 108], [840, 100], [1000, 95], [1140, 100], [1250, 120],
  [1320, 165], [1355, 240], [1365, 330], [1340, 410], [1280, 460], [1180, 488], [1050, 500], [880, 505], [700, 505], [520, 495], [390, 470], [290, 420], [235, 350]];
const SPUR_PX = [[1312, 440], [1288, 540], [1262, 630], [1250, 705], [1232, 770], [1175, 818], [1085, 836]];

function curvePoints(px, closed, step) {
  const c = new THREE.CatmullRomCurve3(px.map(([a, b]) => { const [x, z] = PX(a, b); return new THREE.Vector3(x, 0, z); }), closed, 'centripetal');
  const n = Math.round(c.getLength() / step);
  const pts = c.getSpacedPoints(n).map((v) => ({ x: v.x, z: v.z }));
  if (closed) pts.pop();
  let s = 0;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], r = pts[(i - 1 + pts.length) % pts.length];
    const a = closed || i < pts.length - 1 ? q : p, b = closed || i > 0 ? r : p;
    const tx = a.x - b.x, tz = a.z - b.z, l = Math.hypot(tx, tz) || 1;
    p.tx = tx / l; p.tz = tz / l; p.s = s;
    if (i < pts.length - 1 || closed) s += Math.hypot(q.x - p.x, q.z - p.z);
  });
  return pts;
}
export const track = curvePoints(TRACK_PX, true, 0.8);
export const spur = curvePoints(SPUR_PX, false, 0.8);
const trackLen = track.length * 0.8;

// nearest track sample to a map point (used to pin things to the track)
function nearestOn(pts, x, z) {
  let best = 0, bd = 1e9;
  pts.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } });
  return pts[best];
}

// the two jumps: humps across the track, the lip facing the way round (clockwise)
export const jumps = [PX(430, 114), PX(1180, 488)].map(([x, z], i) => {
  const p = nearestOn(track, x, z);
  return { x: p.x, z: p.z, tx: p.tx, tz: p.tz, h: i === 0 ? 1.05 : 0.95, name: 'yard' };
});
// a kicker on the lawn, aimed at the shed: with the turbo it takes you over the roof
jumps.push({ x: 0.3, z: -11.6, tx: -1, tz: 0, h: 2.35, len: 1.5, hw: 1.5, name: 'shed' });
// the mud: the stretch of the loop top right, wider than the track, with three puddles in it
const mudA = nearestOn(track, ...PX(1120, 98)).s, mudB = nearestOn(track, ...PX(1362, 285)).s;
export const puddles = [[0.25, -0.9, 1.75], [0.55, 0.7, 1.15], [0.8, -0.4, 1.3]].map(([f, off, r]) => {
  const s = mudA + (mudB - mudA) * f, p = track.reduce((a, q) => (Math.abs(q.s - s) < Math.abs(a.s - s) ? q : a));
  return { x: p.x - p.tz * off, z: p.z + p.tx * off, r };
});

// ---------------------------------------------------------------- surfaces and heights
// A grid over the backyard (0.25 m cells) says what is underfoot there and how "dirty" it is (0..255, for the bumps
// and the mud dip); everything else (street, sidewalks, driveways, lawn) is worked out from the layout.
const G = { x0: -40, z0: -28, w: 80, d: 49.4, res: 0.25 };
G.nx = Math.ceil(G.w / G.res); G.nz = Math.ceil(G.d / G.res);
const gSurf = new Uint8Array(G.nx * G.nz), gDirt = new Uint8Array(G.nx * G.nz), gMud = new Uint8Array(G.nx * G.nz);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function segDist(pts, closed, x, z) {
  let bd = 1e9, bs = 0;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1;
    let t = ((x - a.x) * dx + (z - a.z) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = a.x + dx * t - x, ez = a.z + dz * t - z, d = ex * ex + ez * ez;
    if (d < bd) { bd = d; bs = a.s + Math.sqrt(l2) * t; }
  }
  return [Math.sqrt(bd), bs];
}
(function buildGrid() {
  const hw = L.trackW / 2, sw = L.spurW / 2;
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) {
    const x = G.x0 + (i + 0.5) * G.res, z = G.z0 + (j + 0.5) * G.res, k = j * G.nx + i;
    // a quick reject: the loop's box
    let surf = GRASS, dirt = 0, mud = 0;
    if (x > -30 && x < 33 && z > -24 && z < 3) {
      const [d, s] = segDist(track, true, x, z);
      if (d < hw + 2) {
        dirt = sstep(hw + 0.5, hw - 0.7, d);
        const inMud = s > mudA - 3 && s < mudB + 3 ? sstep(mudA - 3, mudA + 1, s) * (1 - sstep(mudB - 1, mudB + 3, s)) : 0;
        mud = inMud * sstep(hw + 1.4, hw - 0.2, d);
        if (d < hw) surf = DIRT;
        if (mud > 0.45) surf = MUD;
      }
    }
    if (surf === GRASS && x > 14 && x < 33 && z > -2 && z < 18.5) {
      const [d] = segDist(spur, false, x, z);
      if (d < sw + 1) { dirt = Math.max(dirt, sstep(sw + 0.5, sw - 0.7, d)); if (d < sw) surf = DIRT; }
    }
    if (surf === GRASS && x > 12 && x < 25 && z < -18) { const [d] = segDist(lead, false, x, z); if (d < TW / 2 + 1) { dirt = Math.max(dirt, sstep(TW / 2 + 0.5, TW / 2 - 0.6, d)); if (d < TW / 2) surf = DIRT; } }
    if (surf === GRASS && x > -3 && x < 9 && Math.abs(z + 11.6) < 1.7) surf = DIRT;                   // the shed kicker and its run-up
    // the bare patches under the swings
    for (const dx of [-0.9, 0.9]) { const e = Math.hypot((x - (L.swing.x + dx)) / 0.9, (z - (L.swing.z + 0.6)) / 0.55); if (e < 1) { surf = DIRT; dirt = Math.max(dirt, 0.5); } }
    for (const p of puddles) if (Math.hypot(x - p.x, z - p.z) < p.r) surf = PUDDLE;
    if (z > L.driveway.z0 - 0.3 && x < L.driveway.x1 + 0.5) dirt = 0;           // (the spur runs out flat onto the driveway)
    gSurf[k] = surf; gDirt[k] = Math.round(dirt * 255); gMud[k] = Math.round(mud * 255);
  }
}());

const floors = [];          // the houses' own floors
const inRect = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
const drives = [];          // every driveway (ours and the neighbours'), for the surface and the curb cuts
drives.push(L.driveway, { x0: L.garage.x0, x1: L.garage.x1, z0: L.garage.z0, z1: L.garage.z1 });      // (and the garage floor)
for (const cx of nearHouses) drives.push({ x0: cx + 2.2, x1: cx + 6.2, z0: 8.0, z1: L.curbN });
for (const cx of farHouses) drives.push({ x0: cx + 2.2, x1: cx + 6.2, z0: L.curbF, z1: 44 });

export function surfAt(x, z) { if (spill.surf) { const s = spill.surf(x, z); if (s > 0) return s; }
  if (!atHome(x, z)) { { const s = JOB.surf(x, z); if (s >= 0) return s; } if (x < -160 && z > 25) { const s = BUN.surf(x, z); if (s >= 0) return s; } const q = COUNTY.near(x, z); if (q.d < 0) { if (!q.r.drape) return COUNTY.surfOf[q.r.kind]; const w = CREEK.surf(x, z); return w === 8 ? 8 : COUNTY.surfOf[q.r.kind]; } if (CREEK.deck(x, z)) return 6; { const w = CREEK.surf(x, z); if (w >= 0) return w; } if (inGrounds(x, z)) return GROUNDS.surfG(x, z); if (COUNTY.inCounty(x, z)) return COUNTY.surfC(x, z); }
  if (RACE.inRace(x, z)) return RACE.surfR(x, z);
  if (z < NORTH.z0) return ARENA.inArena(x, z) ? ARENA.surfA(x, z) : VALLEY.surfV(x, z);
  if (z < NORTH.z1) { if (CREEK.deck(x, z)) return 6; const s = surfN(x, z); return s !== 8 && pondWet(x, z) > 0.06 ? 8 : s; }          // (under the beavers' pond it is all creek)
  if (z > L.curbN && z < L.curbF) return Math.abs(x) < L.streetX + 1 ? STREET : GRASS;
  if (z >= L.curbF) { const s = HOOD.surfH(x, z); if (s >= 0) return s; }
  if (z >= L.curbN - 0.25 && z <= L.curbN) return CONCRETE;
  if (z >= L.curbF && z <= L.curbF + 0.15) return CONCRETE;
  if ((z >= L.sidewalk.z0 && z <= L.sidewalk.z1) || (z >= L.sidewalkF.z0 && z <= L.sidewalkF.z1)) return CONCRETE;
  for (const r of drives) if (inRect(r, x, z)) return CONCRETE;
  if (inRect(L.walk, x, z)) return CONCRETE;
  if ((z > -1 && z < 11) || (z > 44 && z < 53) || (z > 74 && z < 83) || (z > 119 && z < 128)) for (const r of floors) if (inRect(r, x, z)) return CONCRETE;      // (indoors, once there is a hole to get in by)
  const i = Math.floor((x - G.x0) / G.res), j = Math.floor((z - G.z0) / G.res);
  if (i >= 0 && j >= 0 && i < G.nx && j < G.nz) return gSurf[j * G.nx + i];
  return GRASS;
}
function gridVal(arr, x, z) {
  const i = Math.floor((x - G.x0) / G.res), j = Math.floor((z - G.z0) / G.res);
  return i >= 0 && j >= 0 && i < G.nx && j < G.nz ? arr[j * G.nx + i] / 255 : 0;
}

// the jump's height profile along the track (u, metres from its middle) and across it (v)
function jumpProfile(u) {
  if (u < -4.2 || u > 2.3) return 0;
  if (u < 0.9) { const t = (u + 4.2) / 5.1; return Math.pow(t, 1.6) * (1 - 0.15 * (1 - t)); }         // the run-up: a curve that gets steeper toward the lip
  const t = (u - 0.9) / 1.4; return 1 - t * t * (3 - 2 * t);                                       // a short steep back side
}
export { CREEK };
// (over = without the planks: what is under the dock and the little bridge)
export function heightAt(x, z) { const o = CREEK.deck(x, z), h = lieOf(x, z); return o ? Math.max(h, CREEK.deckY(o, x, z)) : h; }
export function lieOf(x, z) { return atHome(x, z) ? lieAt(x, z) : JOB.launch(x, z, COUNTY.top(x, z, inGrounds(x, z) ? GROUNDS.heightG(x, z) : COUNTY.inCounty(x, z) ? COUNTY.heightC(x, z) : lieAt(x, z))); }
function lieAt(x, z) {
  if (RACE.inRace(x, z)) return RACE.heightR(x, z);
  if (z < NORTH.z0) return ARENA.inArena(x, z) ? ARENA.heightA(x, z) : VALLEY.heightV(x, z);
  if (z < NORTH.z1) return heightN(x, z);
  if (z >= L.curbF) return HOOD.heightH(x, z);
  let h = 0;
  if (z > L.curbN && z < L.curbF) {
    h = -0.12;
    for (const r of drives) if (x >= r.x0 - 0.3 && x <= r.x1 + 0.3) {           // a curb cut: a short ramp down off the driveway
      if (r.z1 === L.curbN && z < L.curbN + 0.7) h = -0.12 * (z - L.curbN) / 0.7;
      else if (r.z0 === L.curbF && z > L.curbF - 0.7) h = -0.12 * (L.curbF - z) / 0.7;
    }
    return h;
  }
  if (z > -26 && z < 18 && x > -32 && x < 35) {
    for (const J of jumps) {
      const dx = x - J.x, dz = z - J.z, u = (dx * J.tx + dz * J.tz) / (J.len || 1), v = -dx * J.tz + dz * J.tx;
      if (u > -4.3 && u < 2.4 && Math.abs(v) < (J.hw || L.trackW / 2) + 1.2) h += J.h * jumpProfile(u) * sstep((J.hw || L.trackW / 2) + (J.hw ? 0.6 : 1.2), (J.hw || L.trackW / 2) - 0.4, Math.abs(v));
    }
    const dirt = gridVal(gDirt, x, z);
    if (dirt > 0) h += dirt * 0.045 * Math.sin(x * 1.55 + z * 0.45) * Math.sin(z * 1.25 - x * 0.62) + dirt * 0.008 * Math.sin(x * 4.1 - z * 3.3);
    const mud = gridVal(gMud, x, z);
    if (mud > 0) h -= mud * 0.06;
    for (const p of puddles) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 0.3) h -= 0.09 * sstep(p.r + 0.3, p.r - 0.5, d); }
  }
  return h;
}

// ---------------------------------------------------------------- colliders
// boxes (centre, half sizes, turned by a) and circles; a spatial hash finds the ones near a point
// (soft = one of the things the monster truck squashes flat: a bush, the pool, the swing set. Flat, it stops nothing any more)
export const softs = []; let making = null;
const colliders = [], hash = new Map(), CELL = 6;
const key = (i, j) => i * 10007 + j;
function addCollider(c) {
  colliders.push(c); if (making) c.soft = making;
  const R = c.type === 'circle' ? c.r : Math.hypot(c.hx, c.hz);
  for (let i = Math.floor((c.x - R) / CELL); i <= Math.floor((c.x + R) / CELL); i++)
    for (let j = Math.floor((c.z - R) / CELL); j <= Math.floor((c.z + R) / CELL); j++) {
      const k = key(i, j); if (!hash.has(k)) hash.set(k, []); hash.get(k).push(c);
    }
  return c;
}
export function boxCollider(x, z, hx, hz, a = 0, kind = 'wall', top = 40) { return addCollider({ type: 'box', x, z, hx, hz, c: Math.cos(a), s: Math.sin(a), kind, top }); }
export function circleCollider(x, z, r, kind = 'wall', top = 40) { return addCollider({ type: 'circle', x, z, r, kind, top }); }
// a wall along a line from a to b, t thick
function lineCollider(ax, az, bx, bz, t, kind) {
  const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
  boxCollider((ax + bx) / 2, (az + bz) / 2, l / 2, t / 2, Math.atan2(dz, dx), kind);
}
// the berm under a point, if there is one (north.js)
export { looseAt, bigAt, GROUNDS };
// how deep the pond is at a point, and the top of the water there
export const wet = (x, z) => { if (CREEK.deck(x, z)) return 0; const p = z < -28 && z > -75 && x < 56 && x > 9 ? pondWet(x, z) : 0; if (p > 0) return p; const y = CREEK.level(x, z); return y === null ? 0 : Math.max(0, y - heightAt(x, z)); }, waterTop = (x, z) => Math.max(heightAt(x, z), (z < -28 && z > -90 && x < 60 && waterY(x, z)) || -99, CREEK.level(x, z) ?? -99);
export function moveCollider(c, x, z) { dropCollider(c); c.x = x; c.z = z; addCollider(c); }
// water lying about where it should not be (flood.js): its own say about what is underfoot
export const spill = { surf: null };
export function dropCollider(c) { colliders.splice(colliders.indexOf(c), 1); for (const l of hash.values()) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); } }
export const onClimb = (x, z) => z < NORTH.gateZ && climbing(x, z);
export const bermAt = (x, z) => (inGrounds(x, z) || COUNTY.inCounty(x, z) ? null : RACE.inRace(x, z) ? RACE.bermAt(x, z) : z < NORTH.z0 ? VALLEY.bermV(x, z) : z < NORTH.z1 ? northBerm(x, z) : null);
// what a circle at x, z with radius r runs into: [{ nx, nz, depth, kind }] (n points away from the thing)
const _seen = new Set();
export function collide(x, z, r, out = [], y) {
  out.length = 0; _seen.clear();
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
      const list = hash.get(key(i, j)); if (!list) continue;
      for (const c of list) {
        if (_seen.has(c)) continue; _seen.add(c);
        if (y !== undefined && y > c.top) continue;            // flying over it
        if (c.kind === 'bush') continue;                       // (you go through those: brush.js, northview.js)
        if (c.soft?.flat || c.bay?.open || c.tree?.down || c.g?.gone) continue;          // (squashed flat, a hole in a wall, a tree lying down, or blown up)
        if (y !== undefined && y < c.low) continue;            // passing under it
        if (c.type === 'circle') {
          const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz);
          if (d < r + c.r) out.push({ nx: d ? dx / d : 1, nz: d ? dz / d : 0, depth: r + c.r - d, kind: c.kind, c });
        } else {
          // into the box's own frame
          const dx = x - c.x, dz = z - c.z, lx = dx * c.c + dz * c.s, lz = -dx * c.s + dz * c.c;
          const qx = Math.max(-c.hx, Math.min(c.hx, lx)), qz = Math.max(-c.hz, Math.min(c.hz, lz));
          let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), nlx, nlz, depth;
          if (d > 1e-6) { if (d >= r) continue; nlx = ex / d; nlz = ez / d; depth = r - d; }
          else {           // the centre is inside: out the nearest side
            const px = c.hx - Math.abs(lx), pz = c.hz - Math.abs(lz);
            if (px < pz) { nlx = Math.sign(lx) || 1; nlz = 0; depth = px + r; } else { nlx = 0; nlz = Math.sign(lz) || 1; depth = pz + r; }
          }
          out.push({ nx: nlx * c.c - nlz * c.s, nz: nlx * c.s + nlz * c.c, depth, kind: c.kind, c });
        }
      }
    }
  if (y !== undefined && z < NORTH.gateZ && z > NORTH.z0 && x > NORTH.x0 && x < NORTH.x1) cliff(x, z, r, y, out);           // the quarry's rock faces
  if (!atHome(x, z)) COUNTY.edge(x, z, r, out);
  return out;
}

// ---------------------------------------------------------------- things to knock over (props.js builds them)
export const propSpots = [];
const prop = (type, x, z, yaw = 0, extra = {}) => { propSpots.push({ type, x, z, yaw, ...extra }); if (type === 'can') propSpots.push({ type: 'lid', x, z, yaw }); };

// ---------------------------------------------------------------- building it
export function buildWorld(scene, { lowEnd = false } = {}) {
  const R = rng(212);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const out = { canopyMats: [], water: [], updatables: [] };

  // the backyard ground: one bumpy mesh with the lawn, the dirt and the mud painted on it
  const PPM = lowEnd ? 10 : 16;
  const groundTex = canvasTex(Math.round(G.w * PPM), Math.round(G.d * PPM), (g, W, H) => paintGround(g, W, H, PPM, R));
  const gg = new THREE.PlaneGeometry(G.w, G.d, Math.round(G.w * 2), Math.round(G.d * 2));
  gg.rotateX(-Math.PI / 2); gg.translate(G.x0 + G.w / 2, 0, G.z0 + G.d / 2);
  const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, heightAt(gp.getX(i), gp.getZ(i)));
  gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ map: groundTex }));
  ground.receiveShadow = true; scene.add(ground);

  // the rest of the world's lawn, everywhere but the backyard and the street (which sit lower in places)
  const lawnTex = canvasTex(256, 256, (g, W, H) => { g.fillStyle = GREEN; g.fillRect(0, 0, W, H); specks(g, W, H, R, 7000, GREENS, 2.2); }, { repeat: [1, 1] });

  // the street, the sidewalks and every driveway: flat slabs with their own textures
  const asphalt = canvasTex(512, 512, (g, W, H) => {
    g.fillStyle = '#4c4f57'; g.fillRect(0, 0, W, H); specks(g, W, H, R, 9000, ['#41444b', '#585b63', '#62656c', '#3b3e45'], 2);
    g.strokeStyle = 'rgba(25,22,22,.55)'; g.lineWidth = 2;
    for (let i = 0; i < 4; i++) { g.beginPath(); let x = R() * W, y = R() * H; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 80; y += (R() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); }
  }, { repeat: [1, 1] });
  const concrete = canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = '#c9bfae'; g.fillRect(0, 0, W, H); specks(g, W, H, R, 3000, ['#bdb3a2', '#d3cab9', '#b7ad9c'], 2);
    g.fillStyle = 'rgba(90,80,70,.45)'; g.fillRect(0, 0, W, 3); g.fillRect(0, 0, 3, H);
  });
  concrete.wrapS = concrete.wrapT = asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping;
  const slab = (rects, y, tex, scale) => {
    const pos = [], uv = [];
    for (const r of rects) {
      const q = [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z0], [r.x1, r.z1], [r.x0, r.z1]];
      for (const [x, z] of [q[0], q[2], q[1], q[3], q[5], q[4]]) { pos.push(x, y, z); uv.push(x / scale, -z / scale); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex })); m.receiveShadow = true; scene.add(m); return m;
  };
  const SX = L.streetX + 2, FAR = SX, gx1 = G.x0 + G.w, gz1 = G.z0 + G.d;
  slab(cut([{ x0: NORTH.x1, x1: FAR, z0: -28, z1: G.z0 }, { x0: -FAR, x1: G.x0, z0: G.z0, z1: gz1 }, { x0: gx1, x1: FAR, z0: G.z0, z1: gz1 }, { x0: -FAR, x1: FAR, z0: L.curbF, z1: 140 }], holes), 0, lawnTex, 9);
  out.meadow = slab([{ x0: RACE.F.x0 - 20, x1: RACE.F.x1 - 0.5, z0: RACE.F.z0, z1: -28 }], -0.03, lawnTex, 9);          // (plain grass where THE BOTTLENECK is, until somebody goes near it)
  slab([{ x0: -SX, x1: SX, z0: L.curbN, z1: L.curbF }], -0.12, asphalt, 6);
  slab([{ x0: -SX, x1: SX, ...L.sidewalk }, ...cut([{ x0: -SX, x1: SX, ...L.sidewalkF }], roads), ...drives.map((r) => ({ ...r, z0: r.z0, z1: r.z1 })), L.walk,
    { x0: -8.9, x1: -6.9, z0: 10.9, z1: 11.6 }], 0.012, concrete, 1.5);

  // a thing of its own mesh, that can be flattened: `draw` builds it, and the colliders it makes belong to it
  const soft = (kind, x, z, draw) => { const P = new Parts(), s = { kind, x, z, flat: false, k: 1, v: 0 }; making = s; draw(P); making = null; s.mesh = P.mesh(mat); scene.add(s.mesh); softs.push(s); return s; };
  // a house: whole, in a mesh of its own, with a collider for every bit of wall. houses.js breaks it
  out.houses = []; const home = (o) => { const P = new Parts(); house(P, o); o.i = out.houses.length; planHouse(o, boxCollider); o.mesh = P.mesh(mat); scene.add(o.mesh); floors.push(o); out.houses.push(o); return o; };
  const near = new Parts(), far = new Parts(), yard = new Parts(), canopy = new Parts(), canopyFar = new Parts();

  // curbs: a long concrete edge each side, cut down at every driveway
  for (const [zc, dir] of [[L.curbN - 0.12, 1], [L.curbF + 0.08, -1]]) {
    const cuts = drives.filter((r) => (dir > 0 ? r.z1 >= L.curbN - 0.5 && r.z0 < L.curbN : r.z0 <= L.curbF + 0.5 && r.z1 > L.curbF)).map((r) => [r.x0 - 0.3, r.x1 + 0.3]).concat(dir < 0 ? HOOD.CROSS.map((c) => [c - HOOD.CW, c + HOOD.CW]) : []).sort((a, b) => a[0] - b[0]);
    let x = -SX;
    for (const [a, b] of [...cuts, [SX, SX]]) {
      if (a > x) near.box(a - x, 0.16, 0.22, '#d6cdbd', [(a + x) / 2, -0.05, zc]);
      x = b;
    }
  }
  // the street's ends: a row of striped barriers
  // (they came down when the county road was joined on: roads.js. The hedges either side of the way out are still there)

  // our house, its garage, the front door, the windows, the bushes and the flower beds
  // (its right-hand end is the garage's wall as well: that one does not break)
  home({ ...L.house, ours: true, solidEnd: true, brick: true, H: 2.9, roof: '#75513f', side: 1, door: -7.9, windows: [-20.5, -15.6, -11.7, -4.2, 0.6], back: [-21, -16.5, -4, 1.2], backDoor: -10.4 });
  garage(yard, L.garage, '#95574a');
  for (const x of [9.5]) { yard.box(1.35, 1.1, 0.08, '#f4f1ea', [x, 1.65, L.house.z0 - 0.03]); yard.box(1.15, 0.9, 0.1, '#3a5168', [x, 1.65, L.house.z0 - 0.05]); yard.box(0.05, 0.9, 0.12, '#f4f1ea', [x, 1.65, L.house.z0 - 0.06]); }
  { const g = L.garage, w = g.x1 - g.x0, side = 1.1; boxCollider(g.x1 - 0.11, (g.z0 + g.z1) / 2, 0.13, (g.z1 - g.z0) / 2, 0, 'wall'); boxCollider((g.x0 + g.x1) / 2, g.z0 + 0.35, w / 2, 0.45, 0, 'wall'); for (const x of [g.x0 + side / 2, g.x1 - side / 2]) boxCollider(x, g.z1 - 0.11, side / 2, 0.14, 0, 'wall'); }
  for (let k = 0, x = -23.2; k < 8; k++) {               // the front bushes, a few at a time: the truck flattens what it drives over
    const a = L.house.x0 + k * 3.65625, b = a + 3.65625; soft('bush', (a + b) / 2, 11.5, (P) => { for (; x < Math.min(4.5, b); x += 1.25) { if (Math.abs(x + 7.9) < 1.2) continue; const pink = R() < 0.3; bush(P, x, 11.55 + R() * 0.2, 0.45 + R() * 0.2, pink, R); } boxCollider((a + b) / 2, 11.5, (b - a) / 2, 0.45, 0, 'bush'); }).half = (b - a) / 2;
  }
  yard.box(L.house.x1 - L.house.x0, 0.05, 1.1, '#5b3a26', [(L.house.x0 + L.house.x1) / 2, 0.02, 11.55]);          // the mulch bed
  yard.box(1.6, 0.18, 0.6, '#bdb3a3', [-7.9, 0.09, 11.25]); yard.box(1.6, 0.18, 0.4, '#bdb3a3', [-7.9, 0.3, 11.1]);    // the front step
  // the garden hose reel by the garage
  yard.cyl(0.32, 0.32, 0.16, '#2f6b33', [4.4, 0.45, 11.25, Math.PI / 2, 0, 0], 16); yard.box(0.08, 0.9, 0.08, '#56575a', [4.4, 0.45, 11.25]);

  // the fences: wooden ones round the backyard (with the open gate right of the garage), and between the neighbours
  const F = L.fence;
  fence(yard, F.left, F.back, F.gap0, F.back, R); fence(yard, F.gap1, F.back, F.right, F.back, R);
  for (const x of [F.gap0, F.gap1]) yard.box(0.17, 2.05, 0.17, '#5f4934', [x, 1.02, F.back]);
  // brambles between our fence and the edges of the woods, so the only way in is the gap
  for (const [a, b] of [[NORTH.wx0 - 2, F.left], [F.right, NORTH.wx1 + 2]]) { let x = a + 0.7; const n = Math.max(1, Math.round((b - a) / 9)), w = (b - a) / n; for (let k = 0; k < n; k++) { const c = a + (k + 0.5) * w; soft('bush', c, -27, (P) => { for (; x < c + w / 2; x += 1.5) bush(P, x, -27.2 + R() * 0.5, 0.95 + R() * 0.3, false, R); boxCollider(c, -27, w / 2, 0.8, 0, 'bush'); }).half = w / 2; } }
  fence(yard, F.left, F.back, F.left, F.side, R);
  fence(yard, F.right, F.back, F.right, F.side, R);
  fence(yard, F.left, F.side, L.house.x0, F.side, R);
  fence(yard, L.garage.x1, F.side, F.gate0, F.side, R);
  fence(yard, F.gate1, F.side, F.right, F.side, R);
  // the gate, swung open into the yard
  const gw = F.gate1 - F.gate0 - 0.25;
  { const a = -1.75; fence(yard, F.gate0, F.side, F.gate0 + Math.cos(a) * gw, F.side + Math.sin(a) * gw, R); }
  for (const x of [F.gate0, F.gate1]) yard.box(0.16, 2.0, 0.16, '#6e5038', [x, 1.0, F.side]);
  // the neighbours' fences: from house to house behind the front yards, and the white picket ones by the street
  const nearSorted = [...nearHouses].sort((a, b) => a - b);
  const runs = [[-SX, nearSorted[0] - 6.5]];
  for (let i = 0; i < nearSorted.length - 1; i++) runs.push([nearSorted[i] + 6.5, nearSorted[i + 1] - 6.5]);
  runs.push([nearSorted[nearSorted.length - 1] + 6.5, SX]);
  for (const [a, b] of runs) {
    const segs = [[a, b]];
    for (const [x0, x1] of [[F.left, F.right]]) if (a < x1 && b > x0) { segs.length = 0; if (a < x0) segs.push([a, x0]); if (b > x1) segs.push([x1, b]); }
    for (const [x0, x1] of segs) if (x1 - x0 > 0.5) fence(near, x0, 4.5, x1, 4.5, R);
  }
  for (let i = 0; i < 4; i++) prop('picket', F.left - 0.05, F.side + 1.1 + i * 2.15, Math.PI / 2);      // our side of the left neighbour's front fence: knock it down
  for (const z of [F.side + 0.05, 18.05]) near.box(0.12, 1.1, 0.12, '#f1efe8', [F.left - 0.05, 0.55, z]);

  // with the fences gone there is nothing to stop you at the back of the neighbours' yards but these: tall hedges, right round
  // (brush.js draws them, two metres at a time, and lets you through. The dice are still thrown, so nothing after them moves)
  out.hedges = []; const spare = new Parts(), hedge = (x0, z0, x1, z1) => { for (let x = x0; x < x1 - 0.1; x += 12) { const w = Math.min(12, x1 - x); for (let z = z0; z < z1 - 0.1; z += 12) { const q = Math.min(12, z1 - z); spare.box(w, 2.5 + R() * 0.3, q, '#4f7a30', [x + w / 2, 1.2, z + q / 2], 0.06); } } out.hedges.push({ x0, z0, x1, z1 }); };
  hedge(-SX, -28, NORTH.wx0 - 2, -26); hedge(NORTH.wx1 + 2, -28, SX, -26); hedge(-SX - 1.6, -28, -SX, L.curbN - 1); hedge(SX, -28, SX + 1.6, L.curbN - 1);

  // the neighbours: houses down our side and across the street, each with its driveway, mailbox and trash cans
  const colours = [['#e8e1d0', '#5a5f66'], ['#c9d6dc', '#59504a'], ['#efe3b8', '#6a4b3a'], ['#d8c3a5', '#4e555d'], ['#bcd0b5', '#5d4b44'], ['#e6d2d2', '#555a61'], ['#d7d7cf', '#6b4a36']];
  nearHouses.forEach((cx, i) => {
    const [wall, roof] = colours[i % colours.length];
    home({ x0: cx - 6.5, x1: cx + 6.5, z0: -1, z1: 8.0, wall, H: 2.8, roof, side: 1, door: cx - 2, windows: [cx - 4.6, cx + 0.4], garage: cx + 4.2 });
    prop('mailbox', cx + 1.6, 20.55, 0); prop('can', cx + 6.9, 20.6, R() * 6); prop('can', cx + 7.75, 20.62, R() * 6);
    if (i % 2 === 0) { prop('gnome', cx - 3.5, 13.5 + R() * 2, R() * 6); prop('flamingo', cx - 1, 15 + R(), R() * 6); prop('flamingo', cx - 0.3, 15.6 + R(), R() * 6); }
    else { prop('gnome', cx - 4.4, 14 + R() * 2, R() * 6); prop('gnome', cx + 0.5, 13 + R() * 2, R() * 6); }
    for (const [bx, r, pink, cr] of [[cx - 5.5, 0.6, false, 0.5], [cx - 3.2, 0.55, true, 0.45], [cx + 1.2, 0.6, false, 0.5]]) soft('bush', bx, 8.7, (P) => { bush(P, bx, 8.7, r, pink, R); circleCollider(bx, 8.7, cr, 'bush'); });
  });
  const low = (a, b) => { const n = Math.max(1, Math.round((b - a) / 9)), w = (b - a) / n; for (let k = 0; k < n; k++) { const x = a + (k + 0.5) * w; soft('bush', x, 45.2, (P) => { P.box(w, 1.2, 0.9, '#4f7a30', [x, 0.6, 45.2], 0.05); boxCollider(x, 45.1, w / 2, 0.55, 0, 'bush'); }).half = w / 2; } };
  const row = (a, b) => { for (const r of cut([{ x0: a, x1: b, z0: 45, z1: 46 }], roads.map((q) => ({ ...q, x0: q.x0 - 1, x1: q.x1 + 1 })))) if (r.x1 - r.x0 > 0.6) low(r.x0, r.x1); };
  farHouses.forEach((cx, i) => {
    const [wall, roof] = colours[(i + 3) % colours.length];
    home({ x0: cx - 6.5, x1: cx + 6.5, z0: 44, z1: 53, wall, H: 2.8, roof, side: -1, door: cx - 1.5, windows: [cx - 4.6, cx + 0.8], garage: cx + 4.2 });
    prop('mailbox', cx + 1.4, 30.6, Math.PI); prop('can', cx + 6.9, 30.65, R() * 6); prop('can', cx + 7.7, 30.6, R() * 6);
    if (i % 3 === 0) prop('gnome', cx - 3, 38 + R() * 3, R() * 6); else if (i % 3 === 1) { prop('flamingo', cx - 2, 37, R() * 6); prop('flamingo', cx - 1.4, 37.7, R() * 6); }
    // a hedge to the next house (not across a street)
    if (i < farHouses.length - 1) row(cx + 6.5, farHouses[i + 1] - 6.5);
  });
  row(-SX, farHouses[0] - 6.5); row(farHouses[farHouses.length - 1] + 6.5, SX);

  // our mailbox, our trash cans (by the garage and out at the curb), and the lawn ornaments out front
  prop('mailbox', 4.6, 20.5, 0); prop('mailbox', 18.6, 20.55, 0); prop('mailbox', -26, 20.55, 0);
  prop('can', 16.9, 10.5, 0.3); prop('can', 17.7, 10.6, 1.2); prop('can', 6.9, 20.62, 2); prop('can', 7.75, 20.6, 0.4);
  for (const [x, z] of [[-18, 14.5], [-14, 16.8], [-3, 13.6], [1.5, 15.8], [-10.5, 12.8], [-6.2, 15.2], [-22.5, 13.2]]) prop('gnome', x, z, R() * 6.28);
  for (const [x, z] of [[-20, 16.5], [-19.2, 17.25], [-12, 14.2], [-11.25, 15.0], [2.8, 13.4], [3.55, 14.05], [-25.5, 16.8], [-1.2, 17.1]]) prop('flamingo', x, z, R() * 6.28);
  northInit({ circle: circleCollider, box: boxCollider, line: lineCollider, prop, drop: dropCollider }); VALLEY.init({ circle: circleCollider, box: boxCollider }); for (const t of [...northTrees, ...VALLEY.trees]) t.col.tree = t;
  prop('chair', 20.35, -9.1, -2.4); prop('ball', 22.35, -7.35, 0);

  ARENA.init({ circle: circleCollider, box: boxCollider, prop });
  GROUNDS.init({ circle: circleCollider, box: boxCollider }); for (const t of GROUNDS.trees) t.col.tree = t; home(GROUNDS.SHOP); home(BUN.HOUSE); for (const [x, z] of BUN.CANS) prop('can', x, z, x * 3);
  COUNTY.init({ circle: circleCollider, box: boxCollider }); for (const t of COUNTY.trees) t.col.tree = t;
  RACE.init({ circle: circleCollider, box: boxCollider });
  // nothing grows in the creek, on the corn or under the water tower
  for (const [l, m] of [[COUNTY.trees, 2.4], [COUNTY.rocks, 1.2], [COUNTY.rails, 1], [GROUNDS.trees, 2.2], [GROUNDS.rocks, 1.2], [GROUNDS.bushes, 0.8], [RACE.trees, 0.9]]) for (let i = l.length; i--;) { const t = l[i]; if (CREEK.clears(t.x, t.z, m) && !taken(t.x, t.z) && !JOB.taken(t.x, t.z, 1)) continue; if (t.col) dropCollider(t.col); l.splice(i, 1); }
  for (const c of RACE.cones) prop('cone', c.x, c.z, 0, { cone: c });

  // (baked into the street with everything else, but each still knows its own corners, so the tank can knock it over: timber.js)
  out.baked = []; const grown = (t, lists, make) => { const at = lists.map((P) => P.list.length); make(); lists.forEach((P, i) => P.tag(at[i], t)); Object.assign(t, { baked: true, a: 0, bits: [] }); out.baked.push(t); return t; };
  const treeAt = (P, C, x, z, s) => { grown({ x, z, s }, [P, C], () => tree(P, C, x, z, s, R)).col = circleCollider(x, z, 0.32 * s, 'tree'); };
  // the rest of the neighborhood, over the back yards (hood.js), as far as the tall hedge at the end of it
  const hood = buildHoodView(scene, { R, mat, far, near, canopy: canopyFar, slab, asphalt, concrete, home, prop, soft, bush, treeAt: (...a) => treeAt(...a), hedge, fence, box: boxCollider, colours, lowEnd, GREEN, GREENS, specks }); HOOD.init({ box: boxCollider });

  // street trees on the grass strips, the neighbours' trees, and a wall of trees behind the back fence
  for (let x = -150; x <= 150; x += 19) {
    if (!drives.some((r) => r.z1 >= L.curbN - 1 && x > r.x0 - 2 && x < r.x1 + 2) && Math.abs(x - 4.6) > 3) treeAt(near, canopy, x, 20.45, 0.85 + R() * 0.3);
    if (!HOOD.onCross(x + 9, 2) && !drives.some((r) => r.z0 <= L.curbF + 1 && x + 9 > r.x0 - 2 && x + 9 < r.x1 + 2)) treeAt(far, canopyFar, x + 9, 31.0 - 0.5, 0.85 + R() * 0.3);
  }
  for (let z = -22; z <= 2; z += 8) { tree(near, canopyFar, F.left - 4 - R() * 3, z, 1 + R() * 0.4, R); tree(near, canopyFar, F.right + 4 + R() * 3, z, 1 + R() * 0.4, R); }
  treeAt(yard, canopy, 29.6, 6.6, 0.75);                     // the round tree in the right front of the backyard (map: bottom right)
  for (const [bx, bz, r, cr] of [[-29.2, 1.5, 1.0, 0.9], [-9.9, -14.6, 1.0, 0.9], [32.4, -1.2, 0.9, 0.8]]) soft('bush', bx, bz, (P) => { bush(P, bx, bz, r, false, R); circleCollider(bx, bz, cr, 'bush'); });

  // the big tree in the middle of the loop
  { const T0 = L.tree; grown({ x: T0.x, z: T0.z, s: 1.9, big: true }, [yard, canopy], () => {
    yard.cyl(0.55, 0.85, 4.2, '#5b4130', [T0.x, 2.1, T0.z], 10);
    for (const [a, l] of [[0.4, 2.4], [2.3, 2.1], [4.2, 2.6]]) yard.cyl(0.16, 0.32, l, '#5b4130', [T0.x + Math.cos(a) * 0.9, 3.9, T0.z + Math.sin(a) * 0.9, Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7], 7);
    for (let k = 0; k < 11; k++) { const a = k * 2.4, r = k ? 2.2 + R() * 2.3 : 0; canopy.ball(2.4 + R() * 1.4, ['#55822f', '#6b9536', '#7da33d', '#8fb045'][k % 4], [T0.x + Math.cos(a) * r, 5.6 + R() * 2.2, T0.z + Math.sin(a) * r], 1, 0.06); }
    for (const [a, r] of [[0.5, 1.2], [2.6, 1.0], [4.5, 1.1]]) yard.cyl(0.08, 0.22, 1.4, '#5b4130', [T0.x + Math.cos(a) * r, 0.2, T0.z + Math.sin(a) * r, 0, 0, Math.PI / 2 - 0.15], 6);
    }).col = circleCollider(T0.x, T0.z, 0.85, 'tree'); }

  // the shed, with boards leaning on its side and a bucket by the door
  { const S = L.shed; let near1, wagon; grown({ x: S.x, z: S.z, s: 1, shed: true }, [yard], () => {
    yard.box(S.w, 2.2, S.d, '#a57c52', [S.x, 1.1, S.z], 0.04);
    for (let k = 0; k < 14; k++) yard.box(0.02, 2.1, S.d + 0.02, '#8d6844', [S.x - S.w / 2 + 0.25 * (k + 1), 1.08, S.z]);
    yard.add(gableRoof(S.w, S.d, 1.0, 0.3), '#5e5550', place(S.x, 2.2, S.z, 0, Math.PI / 2, 0));
    for (const dx of [-0.48, 0.48]) {
      yard.box(0.92, 1.85, 0.05, '#946e48', [S.x + dx, 0.95, S.z + S.d / 2 + 0.03]);
      yard.box(1.1, 0.07, 0.03, '#7a5838', [S.x + dx, 0.95, S.z + S.d / 2 + 0.07, 0, 0, Math.sign(dx) * 1.1]);
    }
    for (let k = 0; k < 3; k++) yard.box(0.22, 2.0, 0.04, '#a88a64', [S.x + S.w / 2 + 0.25 + k * 0.08, 0.95, S.z + 0.6 + k * 0.28, -0.0, 0, -0.18 - k * 0.04]);
    yard.cyl(0.18, 0.14, 0.34, '#9aa0a4', [S.x + 1.2, 0.17, S.z + S.d / 2 + 0.45], 10);
    }).col = boxCollider(S.x, S.z, S.w / 2 + 0.1, S.d / 2 + 0.1, 0, 'wood', 2.35);
    // the little red wagon beside it
    grown({ x: S.x - 3, z: S.z + 2, s: 1, shed: true, tin: true }, [yard], () => {
    yard.box(0.9, 0.22, 0.5, '#c0322a', [S.x - 3.0, 0.32, S.z + 2.0, 0, 0.5, 0]);
    for (const [ox, oz] of [[-0.32, -0.22], [0.32, -0.22], [-0.32, 0.22], [0.32, 0.22]]) yard.cyl(0.1, 0.1, 0.06, '#222', place(S.x - 3.0 + ox * Math.cos(0.5) + oz * Math.sin(0.5), 0.1, S.z + 2.0 - ox * Math.sin(0.5) + oz * Math.cos(0.5), 0, 0.5, Math.PI / 2), 10);
    yard.box(0.6, 0.03, 0.03, '#333', [S.x - 3.55, 0.32, S.z + 2.35, 0, 0.5 + 0.6, -0.4]);
    }).col = boxCollider(S.x - 3.0, S.z + 2.0, 0.5, 0.3, -0.5, 'metal', 0.5); for (const t of out.baked) t.col.tree = t; }

  // the swing set: an A-frame each end, the top bar, two swings
  soft('swing', L.swing.x, L.swing.z, (yard) => { const W0 = L.swing, half = 2.3, top = 2.25;
    for (const sx of [-half, half]) for (const sz of [-0.95, 0.95]) {
      const fx = W0.x + sx * 1.08, fz = W0.z + sz;
      const from = new THREE.Vector3(fx, 0, fz), to = new THREE.Vector3(W0.x + sx, top, W0.z), mid = from.clone().add(to).multiplyScalar(0.5), dir = to.clone().sub(from);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      yard.add(new THREE.CylinderGeometry(0.045, 0.05, dir.length(), 8), '#c3c7cb', new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
      circleCollider(fx, fz, 0.12, 'metal');
    }
    yard.cyl(0.055, 0.055, half * 2 + 0.3, '#c3c7cb', [W0.x, top, W0.z, 0, 0, Math.PI / 2], 10);
    for (const sx of [-half - 0.15, half + 0.15]) yard.box(0.16, 0.16, 0.16, '#c8302a', [W0.x + sx, top, W0.z]);
    for (const dx of [-0.9, 0.9]) {
      for (const dz of [-0.2, 0.2]) yard.cyl(0.008, 0.008, 1.7, '#444', [W0.x + dx, top - 0.85, W0.z + dz], 4);
      yard.box(0.5, 0.05, 0.45, '#2f63b8', [W0.x + dx, top - 1.72, W0.z]);
    } });

  // the clothesline posts and the line (the laundry is props.js's: you can drive through it)
  soft('line', (L.line.x0 + L.line.x1) / 2, L.line.z, (yard) => { const C = L.line;
    for (const x of [C.x0, C.x1]) { yard.cyl(0.06, 0.07, C.h + 0.2, '#7b5a3e', [x, (C.h + 0.2) / 2, C.z], 8); yard.box(0.08, 0.08, 0.9, '#7b5a3e', [x, C.h + 0.1, C.z]); circleCollider(x, C.z, 0.12, 'wood'); }
    for (const dz of [-0.3, 0.3]) yard.cyl(0.006, 0.006, C.x1 - C.x0, '#e8e4da', [(C.x0 + C.x1) / 2, C.h + 0.05, C.z + dz, 0, 0, Math.PI / 2], 3); });

  // the kiddie pool: a blue inflatable ring with yellow flowers, and water in it
  const pool = soft('pool', L.pool.x, L.pool.z, (yard) => { const P0 = L.pool;
    yard.add(new THREE.CylinderGeometry(P0.r, P0.r, 0.42, 28, 1, true), '#3c8fd6', place(P0.x, 0.21, P0.z));
    yard.add(new THREE.TorusGeometry(P0.r, 0.09, 6, 28), '#6fb8f0', place(P0.x, 0.42, P0.z, Math.PI / 2, 0, 0));
    yard.add(new THREE.CircleGeometry(P0.r, 28), '#2f78bd', place(P0.x, 0.01, P0.z, -Math.PI / 2, 0, 0));
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; yard.ball(0.09, '#f2cf32', [P0.x + Math.cos(a) * (P0.r + 0.01), 0.22, P0.z + Math.sin(a) * (P0.r + 0.01)], 0); }
    const water = new THREE.Mesh(new THREE.CircleGeometry(P0.r - 0.05, 28), new THREE.MeshLambertMaterial({ color: '#7fd0ee', transparent: true, opacity: 0.82, emissive: '#1d4d66' }));
    water.rotation.x = -Math.PI / 2; water.position.set(P0.x, 0.33, P0.z); scene.add(water); out.poolWater = water;
    circleCollider(P0.x, P0.z, P0.r + 0.08, 'pool'); }); pool.water = out.poolWater;

  // the puddles' water: brown at the edges, sky in the middle, with a few glints of low sun
  const wet = canvasTex(256, 256, (g) => {
    const blob = (r) => { g.beginPath(); for (let a = 0; a < 6.29; a += 0.1) { const q = r * (1 + 0.09 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5 + 2)); g.lineTo(128 + Math.cos(a) * q, 128 + Math.sin(a) * q); } g.closePath(); };
    for (const [r, c] of [[110, 'rgba(58,43,30,.5)'], [102, 'rgba(82,66,50,.75)'], [94, '#6f665a'], [84, '#7f8683']]) { blob(r); g.fillStyle = c; g.fill(); }
    blob(76); g.save(); g.clip(); const s = g.createLinearGradient(40, 40, 210, 220); s.addColorStop(0, '#dfe3d8'); s.addColorStop(0.45, '#9fb8c1'); s.addColorStop(1, '#6d8790'); g.fillStyle = s; g.fillRect(0, 0, 256, 256);
    g.lineCap = 'round'; for (let i = 0; i < 12; i++) { g.strokeStyle = i % 3 ? 'rgba(255,246,220,.5)' : 'rgba(70,60,50,.3)'; g.lineWidth = 1.5 + R() * 3; const x = 60 + R() * 110, y = 60 + R() * 130; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 18, y - 5, x + 30 + R() * 25, y); g.stroke(); } g.restore();
  });
  const pmat = new THREE.MeshBasicMaterial({ map: wet, transparent: true });
  for (const p of puddles) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.r * 2.35, p.r * 2.2), pmat);
    m.rotation.x = -Math.PI / 2; m.renderOrder = 2; m.rotation.z = R() * 3; m.position.set(p.x, heightAt(p.x, p.z) + 0.075, p.z); scene.add(m);
  }

  out.horizon = [];          // (the line of far-off trees goes along with you now: countyview.js)

  // leaves right in front of the camera fade, so you can see the kart under a tree (only the green: trunks stay)
  const cmat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const fade = { uKart: { value: new THREE.Vector3() }, uFade: { value: 0 }, uGust: { value: new THREE.Vector4() } };          // (uGust: which way it blows, how hard, and a clock. All nought unless there is a storm)
  cmat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, fade);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec4 uGust;').replace('#include <project_vertex>', `#include <project_vertex>
    if (uGust.z > 0.001) {
      #ifdef USE_INSTANCING
      vec4 gw = modelMatrix * instanceMatrix * vec4(transformed, 1.0); float gh = max(0.0, position.y - 1.0) * length(instanceMatrix[1].xyz);
      #else
      vec4 gw = modelMatrix * vec4(transformed, 1.0); float gh = clamp(gw.y - 1.4, 0.0, 8.0);
      #endif
      float ph = gw.x * 0.31 + gw.z * 0.23, sw = 0.5 + 0.42 * sin(uGust.w * 2.7 + ph) + 0.2 * sin(uGust.w * 6.3 + ph * 3.1), fl = sin(uGust.w * 17.0 + gw.x * 2.3 + gw.y * 3.7) * 0.05;
      float ga = min(gh * gh * 0.05, 1.7) * uGust.z; mvPosition.xyz += (viewMatrix * vec4(uGust.x * (sw * ga + fl * min(gh, 1.0) * uGust.z), -0.18 * ga * sw, uGust.y * (sw * ga + fl * min(gh, 1.0) * uGust.z), 0.0)).xyz; gl_Position = projectionMatrix * mvPosition;
    }`).replace('#include <fog_vertex>', '#include <fog_vertex>\n\n#ifdef USE_INSTANCING\nvWp = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform vec3 uKart; uniform float uFade; float leaf = 1.0;\nfloat lh(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\nfloat ln(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(lh(i), lh(i + vec3(1,0,0)), f.x), mix(lh(i + vec3(0,1,0)), lh(i + vec3(1,1,0)), f.x), f.y), mix(mix(lh(i + vec3(0,0,1)), lh(i + vec3(1,0,1)), f.x), mix(lh(i + vec3(0,1,1)), lh(i + vec3(1,1,1)), f.x), f.y), f.z); }')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vColor.g > vColor.r * 1.03) leaf = 0.8 + 0.2 * smoothstep(0.25, 0.7, ln(vWp * 6.5)) + ${lowEnd ? '0.11' : '0.22 * ln(vWp * 1.7)'};
      if (uFade > 0.0 && vColor.g > vColor.r * 1.03) { float d = distance(vWp, uKart); float k = uFade * (1.0 - smoothstep(2.2, 5.0, d));
        vec2 c = floor(gl_FragCoord.xy); if (fract((c.x + c.y * 2.0) / 4.0) < k * 1.0 || (k > 0.6 && mod(c.x + c.y, 2.0) < 1.0)) discard; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vec3(leaf * 1.06, leaf, leaf * 0.85);');
  };
  home(JOB.BAKERY.house);          // (last, so that it changes nothing about how the rest came out)
  out.canopyFade = fade; out.gust = fade.uGust.value; out.puddles = pmat; out.leafMat = cmat; out.mat = mat;
  // squashing them, and standing them up again
  out.squash = (dt, x, z, far) => { for (const s of softs) { s.mesh.visible = Math.hypot(s.x - x, s.z - z) < far; if (!s.flat || s.k <= 0.1) continue; s.k = Math.max(0.1, s.k - dt * 7); s.mesh.scale.y = s.k; if (s.water) s.water.visible = false; } };
  out.standUp = () => { for (const s of softs) { s.flat = false; s.k = 1; s.mesh.scale.y = 1; if (s.water) s.water.visible = true; } };
  out.blocks = [near.blocks(mat), far.blocks(mat), yard.blocks(mat), canopy.blocks(cmat), canopyFar.blocks(cmat)].flatMap((g) => { scene.add(g); return g.children.slice(); }).concat(hood.blocks); out.ripple = hood.water;           // (main.js hides the ones out in the haze)
  return out;
}

// ---------------------------------------------------------------- the painted backyard
const GREEN = '#7d9440', GREENS = ['#71883a', '#889f4a', '#768d3c', '#8fa450', '#6c8237', '#9aab58', '#a3a758'];      // a lawn at the end of a dry summer day
function specks(g, W, H, R, n, cols, s) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(R() * W, R() * H, s * (0.5 + R()), s * (0.5 + R())); }
}
function paintGround(g, W, H, ppm, R) {
  const X = (x) => (x - G.x0) * ppm, Z = (z) => (z - G.z0) * ppm;
  g.fillStyle = GREEN; g.fillRect(0, 0, W, H);
  // mowing stripes
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,190,.035)' : 'rgba(20,50,0,.04)'; g.fillRect(i * W / 40, 0, W / 40, H); }
  specks(g, W, H, R, Math.round(W * H / 6), GREENS, ppm / 9);
  const path = (pts, closed) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z)))); if (closed) g.closePath(); };
  const offsetPath = (pts, closed, off) => { g.beginPath(); pts.forEach((p, i) => { const x = X(p.x - p.tz * off), y = Z(p.z + p.tx * off); i ? g.lineTo(x, y) : g.moveTo(x, y); }); if (closed) g.closePath(); };
  g.lineJoin = g.lineCap = 'round';
  for (const [pts, closed, w] of [[track, true, L.trackW], [spur, false, L.spurW], [lead, false, TW]]) {
    path(pts, closed); g.strokeStyle = 'rgba(110,86,46,.55)'; g.lineWidth = (w + 1.1) * ppm; g.stroke();
    path(pts, closed); g.strokeStyle = '#8f7352'; g.lineWidth = w * ppm; g.stroke();
  }
  // the bare patches under the swings
  g.fillStyle = '#8f7352'; g.beginPath(); g.ellipse(X(3.4), Z(-11.6), 6 * ppm, 1.75 * ppm, 0, 0, 7); g.fill();
  for (const dx of [-0.9, 0.9]) { g.beginPath(); g.ellipse(X(L.swing.x + dx), Z(L.swing.z + 0.6), 0.9 * ppm, 0.55 * ppm, 0, 0, 7); g.fill(); }
  // dirt grain, clipped to the dirt
  g.save();
  path(track, true); g.lineWidth = L.trackW * ppm; g.strokeStyle = '#000';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const m = cv.getContext('2d');
  m.lineJoin = m.lineCap = 'round'; m.strokeStyle = '#fff';
  for (const [pts, closed, w] of [[track, true, L.trackW], [spur, false, L.spurW], [lead, false, TW]]) { m.beginPath(); pts.forEach((p, i) => (i ? m.lineTo(X(p.x), Z(p.z)) : m.moveTo(X(p.x), Z(p.z)))); if (closed) m.closePath(); m.lineWidth = w * ppm; m.stroke(); }
  m.globalCompositeOperation = 'source-atop';
  m.fillStyle = '#8f7352'; m.fillRect(0, 0, W, H);
  for (let i = 0; i < 500; i++) { m.fillStyle = i % 2 ? 'rgba(180,142,96,.13)' : 'rgba(80,54,30,.12)'; m.beginPath(); m.ellipse(R() * W, R() * H, ppm * (0.4 + R() * 1.6), ppm * (0.3 + R() * 0.7), R() * 3, 0, 7); m.fill(); }
  specks(m, W, H, R, Math.round(W * H / 9), ['#7e6243', '#a08463', '#705638', '#ab8f6d', '#876b4a'], ppm / 9);
  // old wheel ruts along the loop
  m.lineWidth = ppm * 0.22;
  for (const off of [-1.3, -0.7, 0.6, 1.25]) { offsetPath(track, true, off + (R() - 0.5) * 0.2); m.strokeStyle = 'rgba(85,55,30,.5)'; m.beginPath(); track.forEach((p, i) => { const x = X(p.x - p.tz * off), y = Z(p.z + p.tx * off); i ? m.lineTo(x, y) : m.moveTo(x, y); }); m.closePath(); m.stroke(); }
  g.drawImage(cv, 0, 0);
  g.restore();
  // the mud: darker and wetter, a little wider than the track
  const mudPts = track.filter((p) => p.s > mudA - 2 && p.s < mudB + 2);
  path(mudPts, false); g.strokeStyle = 'rgba(70,46,28,.55)'; g.lineWidth = (L.trackW + 2.2) * ppm; g.stroke();
  path(mudPts, false); g.strokeStyle = '#4b3826'; g.lineWidth = (L.trackW + 0.6) * ppm; g.stroke();
  for (let i = 0; i < 260; i++) {
    const p = mudPts[Math.floor(R() * mudPts.length)], off = (R() - 0.5) * (L.trackW + 1);
    g.fillStyle = ['#3f2f20', '#5d4730', '#35271a', '#69523a'][i % 4];
    g.beginPath(); g.ellipse(X(p.x - p.tz * off), Z(p.z + p.tx * off), ppm * (0.15 + R() * 0.5), ppm * (0.1 + R() * 0.3), R() * 3, 0, 7); g.fill();
  }
  for (const p of puddles) { g.fillStyle = '#33271b'; g.beginPath(); g.ellipse(X(p.x), Z(p.z), (p.r + 0.35) * ppm, (p.r + 0.2) * ppm, 0, 0, 7); g.fill(); }
  // worn grass where karts have cut the corners before (as in the map)
  g.strokeStyle = 'rgba(120,98,52,.35)'; g.lineWidth = ppm * 0.25;
  for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(X(21 + k * 0.6), Z(-6.5), (7.5 + k * 0.5) * ppm, (5.2 + k * 0.4) * ppm, 0.1, 0, Math.PI * 2); g.stroke(); }
}

// ---------------------------------------------------------------- shapes for the buildings, fences and trees
function house(P, o) {
  const w = o.x1 - o.x0, d = o.z1 - o.z0, cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2, H = o.H, f = o.side > 0 ? o.z1 : o.z0, s = o.side;
  P.box(w, H, d, o.brick ? '#95574a' : o.wall, [cx, H / 2, cz]);
  if (o.brick) for (let y = 0.15; y < H; y += 0.16) P.box(w + 0.01, 0.012, d + 0.01, '#7f493c', [cx, y, cz]);       // the mortar lines
  P.box(w + 0.05, 0.25, d + 0.05, '#8f8a84', [cx, 0.12, cz]);                                                       // the foundation
  P.box(w + 0.7, 0.14, d + 0.7, '#f1eee6', [cx, H + 0.02, cz]);                                                     // the eaves
  P.add(hipRoof(w, d, Math.min(3, d * 0.38)), o.roof, place(cx, H + 0.08, cz));
  P.box(0.9, 1.3, 0.9, o.brick ? '#9c4634' : '#8b7f76', [cx - w * 0.2, H + 2.6, cz - d * 0.1]);                     // the chimney
  const box = (a, b, c, hex, x, y, z) => P.box(a, b, c, hex, [x, y, z]), b = s > 0 ? o.z0 : o.z1;
  for (const x of o.windows) windowBoxes(box, o, x, f, s, true); doorBoxes(box, o.door, f, s, false);
  for (const x of o.back || []) windowBoxes(box, o, x, b, -s, false); if (o.backDoor !== undefined) doorBoxes(box, o.backDoor, b, -s, true);
  if (o.garage) { P.box(3.0, 2.2, 0.1, '#f3f1ea', [o.garage, 1.1, f + s * 0.05]); for (let y = 0.5; y < 2.2; y += 0.5) P.box(3.0, 0.03, 0.12, '#cfcbc0', [o.garage, y, f + s * 0.06]); }
}
// our garage, its door up: walls on three sides, a lit workbench, shelves, and the little door at the back you are driving home for
function garage(P, g, wall) {
  const w = g.x1 - g.x0, d = g.z1 - g.z0, cx = (g.x0 + g.x1) / 2, cz = (g.z0 + g.z1) / 2, H = 2.75, dw = w - 2.2, side = (w - dw) / 2, t = 0.22;
  const brick = (bw, bh, bd, x, y, z) => { P.box(bw, bh, bd, wall, [x, y, z]); for (let q = y - bh / 2 + 0.15; q < y + bh / 2; q += 0.16) P.box(bw + 0.01, 0.012, bd + 0.01, '#7f493c', [x, q, z]); };
  brick(t, H, d, g.x1 - t / 2, H / 2, cz); brick(w, H, t, cx, H / 2, g.z0 + t / 2); for (const s of [-1, 1]) brick(side, H, t, cx + s * (dw + side) / 2, H / 2, g.z1 - t / 2); brick(dw, 0.4, t, cx, H - 0.2, g.z1 - t / 2);
  P.box(w + 0.7, 0.14, d + 0.7, '#f1eee6', [cx, H + 0.02, cz]); P.add(hipRoof(w, d, 2.1), '#75513f', place(cx, H + 0.08, cz));
  for (const s of [-1, 1]) P.box(0.14, 2.36, 0.3, '#f1eee6', [cx + s * (dw / 2 + 0.05), 1.18, g.z1 - 0.1]); P.box(dw + 0.24, 0.14, 0.3, '#f1eee6', [cx, 2.4, g.z1 - 0.1]);
  P.box(dw, 0.07, 2.3, '#f6f4ee', [cx, 2.52, g.z1 - 1.6]); for (let k = 0; k < 4; k++) P.box(dw, 0.02, 0.03, '#cfcbc0', [cx, 2.475, g.z1 - 0.7 - k * 0.55]);          // the door, slid up under the ceiling
  P.box(w - 0.4, 0.02, d - 0.4, '#a49a8a', [cx, 0.018, cz]); P.box(0.04, 2.7, d - 0.4, '#c9b99c', [g.x0 + 0.08, 1.35, cz]); P.box(w - 0.4, 2.7, 0.04, '#d3c4a6', [cx, 1.35, g.z0 + t + 0.03]); P.box(0.04, 2.7, d - 0.4, '#c9b99c', [g.x1 - t - 0.03, 1.35, cz]);
  // the bathroom door at the back, with a moon cut in it and a light over it
  const bx = cx, bz = g.z0 + t + 0.08; P.box(1.2, 2.2, 0.06, '#efe8d8', [bx, 1.1, bz]); P.box(0.98, 2.05, 0.08, '#4d7f9c', [bx, 1.03, bz + 0.02]); P.add(new THREE.TorusGeometry(0.1, 0.035, 6, 14, 4), '#ffe9a8', place(bx, 1.62, bz + 0.07, 0, 0, 0.9)); P.ball(0.045, '#e8c24a', [bx + 0.38, 1.0, bz + 0.09], 0);
  P.box(0.9, 0.24, 0.05, '#fff2c4', [bx, 2.42, bz + 0.03]);
  // a bench, a pegboard, shelves of cans, a crate of empties
  P.box(2.6, 0.08, 0.7, '#9b7850', [cx - 3.6, 0.9, g.z0 + 0.65]); for (const s of [-1.2, 1.2]) P.box(0.08, 0.9, 0.6, '#7d5d3d', [cx - 3.6 + s, 0.45, g.z0 + 0.65]); P.box(2.4, 1.0, 0.03, '#b89a6c', [cx - 3.6, 1.7, g.z0 + 0.3]); for (let k = 0; k < 6; k++) P.box(0.05, 0.3 + (k % 3) * 0.1, 0.04, k % 2 ? '#c43a2c' : '#8d9296', [cx - 4.5 + k * 0.36, 1.7, g.z0 + 0.34]);
  for (const y of [0.5, 1.1, 1.7]) { P.box(2.2, 0.05, 0.45, '#8c8f92', [cx + 3.7, y, g.z0 + 0.5]); for (let k = 0; k < 6; k++) P.cyl(0.11, 0.11, 0.26, ['#d3302a', '#e8a11c', '#3a6fc0', '#7ec322', '#efe8d8'][(k + (y * 10 | 0)) % 5], [cx + 2.9 + k * 0.33, y + 0.16, g.z0 + 0.5], 8); }
  P.box(0.7, 0.4, 0.5, '#a9824f', [g.x1 - 0.8, 0.2, cz + 1]);
}
function fence(P, ax, az, bx, bz, R) {
  // panel by panel: each one is a thing you can drive through (props.js)
  const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 2.4)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; prop('fence', ax + dx * t, az + dz * t, -Math.atan2(dz, dx), { sx: l / n / 2.4 }); }
}
function tree(P, C, x, z, s, R) {
  P.cyl(0.2 * s, 0.32 * s, 3 * s, '#5d4331', [x, 1.5 * s, z], 7);
  for (let k = 0; k < 6; k++) { const a = k * 2.1 + R(), r = k ? (0.9 + R() * 0.8) * s : 0; C.ball((1.3 + R() * 0.7) * s, ['#5f8c33', '#77a03b', '#8bb043', '#6b9637'][k % 4], [x + Math.cos(a) * r, (3.6 + R() * 1.2) * s, z + Math.sin(a) * r], 1, 0.08); }
}
function bush(P, x, z, r, pink, R) {
  for (let k = 0; k < 3; k++) P.ball(r * (0.8 + R() * 0.35), k % 2 ? '#4f7f2e' : '#5d8f35', [x + (R() - 0.5) * r, r * 0.65, z + (R() - 0.5) * r * 0.6], 1, 0.08);
  if (pink) for (let k = 0; k < 6; k++) P.ball(r * 0.14, '#ef8fb0', [x + (R() - 0.5) * r * 1.3, r * (0.7 + R() * 0.6), z + (R() - 0.2) * r * 0.8], 0);
}
