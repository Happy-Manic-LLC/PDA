// Go-kart test: the junk cars. Seven old wrecks: five in the quarry (three of them in a row behind a ramp) and two parked
// on the street; the loud ones and the old school buses at the monster truck grounds (arena.js), and the ones parked outside it (valley.js). The top of each one is a little grid of heights. The truck's wheels stand on that grid and press it
// down, so a roof folds flat where you drive over it and stays that way. Met side on, a car is shoved along instead,
// until it is jammed against something or already flat. To the kart they are simply in the way. The tank flattens them outright,
// and its shells throw them over and set them alight.
import * as THREE from 'three';
import { Parts, place, rng } from './mesh.js';
import { collide, heightAt } from './world.js';
import { cars as OLD } from './north.js';
import { cars as SHOW } from './bowl.js';
import { cars as PARKED } from './valley.js';
import { cars as HOOD, traffic as TRAFFIC } from './hood.js';
import { cars as PROVING } from './grounds.js';
import { R as RT, AX, AZ } from './truck.js';

const SPOTS = [...OLD, ...SHOW, ...PARKED, ...HOOD, ...TRAFFIC, ...PROVING], NU = 9, NV = 3;                       // the grid: 9 along the car, 3 across
// how long and wide each kind is (halves), its heights along its length, how flat it goes, and what counts as well and truly flat
const CAR = { HL: 2.2, HW: 0.9, REST: [0.92, 0.96, 1.16, 1.42, 1.44, 1.4, 1.0, 0.92, 0.84], FLAT: [0.6, 0.62, 0.62, 0.6, 0.62, 0.6, 0.6, 0.58, 0.56], low: 0.6, step: 0.4, glass: 2.45, flat: 2.7, heavy: 1, reach: 49, soft: 1 };
const BUS = { HL: 4.2, HW: 1.15, REST: [2.3, 2.36, 2.38, 2.38, 2.38, 2.36, 2.3, 1.5, 1.3], FLAT: [0.95, 1.0, 1.02, 0.98, 1.0, 1.02, 0.95, 0.9, 0.85], low: 0.95, step: 1.0, glass: 4.2, flat: 4.5, heavy: 0.4, reach: 81, soft: 2.4 };
for (const K of [CAR, BUS]) K.DU = K.HL * 2 / (NU - 1); const { HL, DU, REST } = CAR;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const PAINT = ['#7d8f9a', '#b08a3a', '#5f7a55', '#a9a39a', '#8a4a3a', '#3f6f8a', '#c2b28a'];

// one car, standing on y = 0, +z its front. `glass` marks the corners that are window
function carGeo(paint, seed, fresh = false) {
  const P = new Parts(), Q = rng(seed), body = new THREE.BoxGeometry(1, 1, 1, 4, 3, 14).toNonIndexed(), p = body.attributes.position, wh = (z) => { const u = clamp((z + HL) / DU, 0, NU - 1), i = Math.min(NU - 2, u | 0); return lerp(REST[i], REST[i + 1], u - i); };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 0.5, z = p.getZ(i) * 4.3, end = Math.max(0, Math.abs(z) - 1.7) / 0.45, top = Math.min(0.93, wh(z)) - 0.04 * end; p.setXYZ(i, x * 1.76 * (1 - 0.09 * end * end - (y > 0.9 ? 0.07 : y < 0.1 ? 0.06 : 0)), 0.27 + y * (top - 0.27) + (y > 0.9 ? 0.025 * (1 - 4 * x * x) : 0), z); }
  P.add(body, paint, null);
  const cab = new THREE.BoxGeometry(1, 1, 1, 4, 4, 14).toNonIndexed(), c = cab.attributes.position; for (let i = 0; i < c.count; i++) { const x = c.getX(i), y = c.getY(i) + 0.5, z = c.getZ(i) + 0.5, r = Math.sin(clamp(y) * Math.PI / 2); c.setXYZ(i, x * lerp(1.6, 1.22, y ** 1.5), 0.89 + y * 0.52 + (y > 0.9 ? 0.03 * (1 - 4 * x * x) : 0), lerp(lerp(-1.42, 1.02, z), lerp(-0.82, 0.4, z), r)); }
  P.add(cab, paint, null);
  for (const [x, z] of [[0.76, 1.32], [-0.76, 1.32], [0.76, -1.32], [-0.76, -1.32]]) { const r = Q() < 0.3 ? 0.27 : 0.32; P.cyl(r, r, 0.2, '#1d1c1b', [x, r, z, 0, 0, Math.PI / 2], 12); P.cyl(0.17, 0.17, 0.215, Q() < 0.5 ? '#8c8a84' : '#6d4a30', [x, r, z, 0, 0, Math.PI / 2], 9); P.box(0.03, 0.42, 0.84, '#141312', [x * 1.13, 0.5, z]); }
  for (const s of [1, -1]) { P.box(1.72, 0.13, 0.1, '#9da1a3', [0, 0.42, s * 2.17, 0, 0, (Q() - 0.5) * 0.08]); for (const x of [0.62, -0.62]) if (s < 0 || Q() < 0.8) P.box(0.27, 0.13, 0.04, s > 0 ? '#e8e3cf' : '#a02a20', [x, 0.67, s * 2.12]); }
  P.box(0.7, 0.12, 0.03, '#23211f', [0, 0.65, 2.13]); P.box(0.42, 0.12, 0.02, '#d9cfa8', [0, 0.55, -2.14]);
  const g = P.bake(), pos = g.attributes.position, col = g.attributes.color, C = new THREE.Color(), rust = new THREE.Color('#7a4526'), dark = new THREE.Color('#1b2329'), glass = new Uint8Array(pos.count), nBody = p.count, nCab = c.count;
  for (let t = 0; t < (nBody + nCab) / 3; t += 2) {                    // (a panel at a time: two triangles)
    let x = 0, y = 0, z = 0; for (let k = 0; k < 6; k++) { x += pos.getX(t * 3 + k) / 6; y += pos.getY(t * 3 + k) / 6; z += pos.getZ(t * 3 + k) / 6; }
    const cabin = t * 3 >= nBody, win = cabin && y > 0.95 && y < 1.345 && (Math.abs(x) > 0.52 ? Math.abs(z + 0.22) > 0.07 && z > -1.12 && z < 0.72 : Math.abs(x) < 0.6);
    C.setRGB(col.getX(t * 3), col.getY(t * 3), col.getZ(t * 3)); if (win) C.copy(dark); else if (fresh) C.multiplyScalar(0.95 + Q() * 0.07); else C.lerp(rust, clamp((0.55 - y) * 1.6 * Q() + (Q() < 0.13 ? 0.55 * Q() : 0))).multiplyScalar(0.92 + Q() * 0.12);
    for (let k = 0; k < 6; k++) { col.setXYZ(t * 3 + k, C.r, C.g, C.b); if (win) glass[t * 3 + k] = 1; }
  }
  return { g, glass };
}

// an old school bus, the same way: a long box, a snub hood, windows all along it
function busGeo(paint, seed, fresh = false) {
  const P = new Parts(), Q = rng(seed), wh = (z) => { const u = clamp((z + BUS.HL) / BUS.DU, 0, NU - 1), i = Math.min(NU - 2, u | 0); return lerp(BUS.REST[i], BUS.REST[i + 1], u - i); };
  const cab = new THREE.BoxGeometry(1, 1, 1, 4, 6, 22).toNonIndexed(), c = cab.attributes.position; for (let i = 0; i < c.count; i++) { const x = c.getX(i), y = c.getY(i) + 0.5, z = c.getZ(i) + 0.5; c.setXYZ(i, x * (y > 0.9 ? 1.9 : 2.24), 0.42 + y * 1.93 + (y > 0.9 ? 0.05 * (1 - 4 * x * x) : 0), lerp(-4.15, 2.45, z)); } P.add(cab, paint, null);
  const hood = new THREE.BoxGeometry(1, 1, 1, 3, 2, 5).toNonIndexed(), p = hood.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 0.5, z = lerp(2.4, 4.1, p.getZ(i) + 0.5); p.setXYZ(i, x * 1.7 * (1 - 0.1 * y), 0.4 + y * (Math.min(1.45, wh(z)) - 0.4), z); } P.add(hood, paint, null);
  for (const z of [3.1, -2.5]) for (const s of [1, -1]) { P.cyl(0.44, 0.44, 0.28, '#1d1c1b', [s * 0.98, 0.44, z, 0, 0, Math.PI / 2], 12); P.cyl(0.2, 0.2, 0.3, '#8c8a84', [s * 0.98, 0.44, z, 0, 0, Math.PI / 2], 8); }
  for (const s of [1, -1]) { for (const y of [0.78, 1.16]) P.box(0.03, 0.07, 6.5, '#1b1a19', [s * 1.11, y, -0.85]); P.box(2.1, 0.16, 0.12, '#2a2927', [0, 0.5, s > 0 ? 4.14 : -4.2]); for (const x of [0.62, -0.62]) P.box(0.24, 0.16, 0.05, s > 0 ? '#e8e3cf' : '#a02a20', [x, s > 0 ? 0.86 : 1.9, s > 0 ? 4.12 : -4.17]); } P.box(1.1, 0.34, 0.05, '#23211f', [0, 0.86, 4.1]);
  const g = P.bake(), pos = g.attributes.position, col = g.attributes.color, C = new THREE.Color(), rust = new THREE.Color('#7a4526'), glass = new Uint8Array(pos.count), n0 = c.count, n1 = p.count;
  for (let t = 0; t < (n0 + n1) / 3; t += 2) { let x = 0, y = 0, z = 0; for (let k = 0; k < 6; k++) { x += pos.getX(t * 3 + k) / 6; y += pos.getY(t * 3 + k) / 6; z += pos.getZ(t * 3 + k) / 6; }
    const side = Math.abs(x) > 0.85, win = t * 3 < n0 && y > 1.38 && y < 2.05 && (side ? Math.abs(((z + 4.15) / 0.9) % 1 - 0.5) < 0.36 : Math.abs(x) < 0.8); C.setRGB(col.getX(t * 3), col.getY(t * 3), col.getZ(t * 3)); if (win) C.set('#1b2329'); else if (fresh) C.multiplyScalar(0.95 + Q() * 0.07); else C.lerp(rust, clamp((0.8 - y) * 1.3 * Q() + (Q() < 0.1 ? 0.5 * Q() : 0))).multiplyScalar(0.92 + Q() * 0.12);
    for (let k = 0; k < 6; k++) { col.setXYZ(t * 3 + k, C.r, C.g, C.b); if (win) glass[t * 3 + k] = 1; } }
  return { g, glass };
}

export function buildJunk(scene, { T, on = {}, phone = false }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), hits = [], near = [];
  const list = SPOTS.map((spot, n) => {
    const S = spot.bus ? BUS : CAR, { FLAT, HL, HW } = S, { g, glass } = (spot.bus ? busGeo : carGeo)(spot.paint && (spot.show || spot.fresh) ? spot.paint : PAINT[n % PAINT.length], 40 + n, spot.fresh), mesh = new THREE.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.rotation.order = 'YXZ'; scene.add(mesh);
    const Q = rng(90 + n), least = Array.from({ length: NU * NV }, (_, k) => FLAT[(k / NV) | 0] + (Q() - 0.5) * 0.12), rest0 = g.attributes.position.array.slice(), n0 = g.attributes.normal.array.slice();
    const c = { n, spot, S, mesh, g, glass, rest0, n0, least, H: new Float32Array(NU * NV), x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, w: 0, pitch: 0, roll: 0, tip: 0, tipV: 0, jam: [0, 0], by: null, dirty: false, broke: false, done: false, awake: false, cool: 0 };
    // the height of its top at a point, or null beside it. (A tyre is wide: it finds the edge a little before its middle does)
    c.top = (x, z) => { const dx = x - c.x, dz = z - c.z, u = dx * c.s + dz * c.c, v = dx * c.c - dz * c.s; if (Math.abs(u) > HL + 0.02 || Math.abs(v) > HW + 0.5) return null; return c.y + tall(c, u, clamp(v, -HW, HW)) + (c.bend ? Math.abs(u) * Math.sin(c.bend) : 0); };
    return c;
  });
  const tall = (c, u, v) => { const { HL, DU, HW } = c.S, a = clamp((u + HL) / DU, 0, NU - 1.001), b = clamp((v + HW) / HW, 0, NV - 1.001), i = a | 0, j = b | 0, s = a - i, t = b - j, k = i * NV + j, H = c.H; return (H[k] * (1 - t) + H[k + 1] * t) * (1 - s) + (H[k + NV] * (1 - t) + H[k + NV + 1] * t) * s; };
  const low3 = (c, i) => Math.min(c.H[i * NV], c.H[i * NV + 1], c.H[i * NV + 2]);
  const turn = (c) => { c.s = Math.sin(c.yaw); c.c = Math.cos(c.yaw); };
  function stand(c) {                                                    // where it sits on the ground
    const h = (u, v) => heightAt(c.x + c.s * u + c.c * v, c.z + c.c * u - c.s * v), f = h(1.3, 0), b = h(-1.3, 0), l = h(0, 0.75), r = h(0, -0.75); c.y = Math.max((f + b) / 2, (l + r) / 2); c.pitch = Math.atan2(f - b, 2.6); c.roll = Math.atan2(l - r, 1.5);
  }
  // (rolled over, it turns about its middle, and lies on whatever is underneath)
  const mid = new THREE.Vector3(); function show(c) { const m = c.mesh; m.rotation.set(-c.pitch, c.yaw, c.roll + c.tip + c.flip); if (!c.flip && !c.hop) { m.position.set(c.x, c.y, c.z); return; } const hh = tall(c, 0, 0) / 2, up = Math.abs(Math.cos(c.flip)) * hh + Math.abs(Math.sin(c.flip)) * c.S.HW; mid.set(0, hh, 0).applyEuler(m.rotation); m.position.set(c.x - mid.x, c.y + c.hop + up - mid.y, c.z - mid.z); }
  // fold the metal down to the grid
  function fold(c) {
    const { HL, HW, DU, REST, low } = c.S;
    if (!c.wob) { c.wob = new Float32Array(c.rest0.length / 3); for (let i = 0; i < c.wob.length; i++) { const x = c.rest0[i * 3], z = c.rest0[i * 3 + 2]; c.wob[i] = Math.sin(x * 23 + z * 17 + c.n) * Math.sin(z * 31 - x * 11); } }
    const P = c.g.attributes.position, C = c.g.attributes.color, a = P.array, o = c.rest0;
    for (let i = 0; i < P.count; i++) { const x = o[i * 3], y = o[i * 3 + 1], z = o[i * 3 + 2]; if (y < 0.5 && Math.abs(x) < 0.6) continue; const u = clamp((z + HL) / DU, 0, NU - 1.001), r0 = lerp(REST[u | 0], REST[(u | 0) + 1], u % 1), h = tall(c, z, clamp(x, -HW, HW)), k = clamp((r0 - h) / (r0 - low)), up = clamp((y - 0.42) / (r0 - 0.42)), j = c.wob[i] * k * up, lo = Math.min(0.42, h * 0.9);
      a[i * 3] = x * (1 + 0.13 * k * (1 - up * 0.6)) + j * 0.06; a[i * 3 + 1] = y > 0.42 ? lo + (y - 0.42) * (h - lo) / (r0 - 0.42) + j * 0.05 : y * (1 - 0.12 * k) * lo / 0.42; a[i * 3 + 2] = z + j * 0.05; if (c.glass[i] && k > 0.3) C.setXYZ(i, 0.012, 0.011, 0.01); }
    if (c.bend) { const s = Math.sin(c.bend), q = Math.cos(c.bend); for (let i = 0; i < P.count; i++) { const z = a[i * 3 + 2], y = a[i * 3 + 1]; a[i * 3 + 1] = y * q + Math.abs(z) * s; a[i * 3 + 2] = z * q - Math.sign(z) * Math.min(Math.abs(z), y) * s; } }          // (broken in the middle, both ends in the air)
    P.needsUpdate = C.needsUpdate = true; c.g.computeVertexNormals(); c.dirty = false;
  }
  const colours = list.map((c) => c.g.attributes.color.array.slice());
  // one of them as good as new, where it started
  function mend(c) { Object.assign(c, { x: c.spot.x, z: c.spot.z, yaw: c.spot.yaw, vx: 0, vz: 0, w: 0, tip: 0, tipV: 0, jam: [0, 0], by: null, broke: false, done: false, awake: false, flip: 0, flipV: 0, hop: 0, hopV: 0, burn: 0, char: false, shots: 0, shells: 0, bend: 0, bendTo: 0, held: 0 }); for (let k = 0; k < NU * NV; k++) c.H[k] = c.S.REST[(k / NV) | 0]; c.g.attributes.color.array.set(colours[c.n]); turn(c); if (c.folded) fold(c); c.folded = c.dirty = false; stand(c); show(c); }
  function restore() { for (const c of list) mend(c); }
  // somebody is driving it (traffic.js): here, pointing there, leaning so much
  function pose(c, x, z, yaw, tip = 0) { c.x = x; c.z = z; c.yaw = yaw; c.tip = tip; turn(c); stand(c); show(c); }

  // which cars the truck's wheels are up on: asked before every step of the driving
  function mount(d) {
    const me = d.guest ? 1 : 0;                                      // (jam: how long it has been jammed against something with this one leaning on it)
    for (const q of d.wheel) q.want = null;
    if (d.tank) { d.on1 = list.filter((c) => (d.x - c.x) ** 2 + (d.z - c.z) ** 2 < (c.S.HL + 6.5) ** 2 && c.hop < 0.4); for (const q of d.wheel) { q.car = null; for (const c of d.on1) if (c.top(q.x, q.z) !== null) q.car = c; } return; }          // (it is on all of them it touches: tankdrive.js asks each how high it is)
    for (const c of list) {
      const dx = d.x - c.x, dz = d.z - c.z; const { HL, HW, step } = c.S; if (dx * dx + dz * dz > c.S.reach) { c.jam[me] = 0; continue; }
      const along = d.speed > 0.5 ? Math.abs((d.vx * c.s + d.vz * c.c) / d.speed) : 1;
      for (const q of d.wheel) {
        const ex = q.x - c.x, ez = q.z - c.z, u = ex * c.s + ez * c.c, v = ex * c.c - ez * c.s; if (Math.abs(u) > HL + RT + 0.1 || Math.abs(v) > HW + RT + 0.1) continue;
        const h = c.y + tall(c, clamp(u, -HL, HL), clamp(v, -HW, HW)), low = q.y + q.trav - RT; if (q.car === c || low > h - step || (along > 0.7 && !c.spot.bus) || h - c.y < (c.spot.bus ? 1.25 : 0.78) || c.jam[me] > 0.12) q.want = c;
      }
    }
    for (const q of d.wheel) q.car = q.want;
  }
  // a circle against a car's outline: how far in it is, and which way is out
  function inside(c, x, z, r) {
    const { HL, HW } = c.S;
    const dx = x - c.x, dz = z - c.z, u = dx * c.s + dz * c.c, v = dx * c.c - dz * c.s, qu = clamp(u, -HL, HL), qv = clamp(v, -HW, HW); let eu = u - qu, ev = v - qv, l = Math.hypot(eu, ev), depth; if (l >= r) return null;
    if (l > 1e-5) { eu /= l; ev /= l; depth = r - l; } else { const a = HL - Math.abs(u), b = HW - Math.abs(v); if (a < b) { eu = Math.sign(u) || 1; ev = 0; depth = a + r; } else { eu = 0; ev = Math.sign(v) || 1; depth = b + r; } }
    return { nx: eu * c.s + ev * c.c, nz: eu * c.c - ev * c.s, depth, px: c.x + qu * c.s + qv * c.c, pz: c.z + qu * c.c - qv * c.s };
  }
  function shoved(c, nx, nz, px, pz, v) { v *= c.S.heavy; const rx = px - c.x, rz = pz - c.z; c.vx += nx * v; c.vz += nz * v; c.w = clamp(c.w + (rz * nx - rx * nz) * v * 0.42, -3.4, 3.4); c.tipV += clamp((nx * c.c - nz * c.s) * -v * 0.35, -1.6, 1.6); c.awake = true; }
  const CONTACT = [[AX, AZ, RT], [-AX, AZ, RT], [AX, -AZ, RT], [-AX, -AZ, RT], [0, AZ, 0.75], [0, -AZ, 0.75]];

  // and after it: metal goes down under the wheels, or the car goes sideways
  function step(d, dt) {
    const sy = Math.sin(d.yaw), cy = Math.cos(d.yaw);
    for (const c of list) {
      const far2 = (d.x - c.x) ** 2 + (d.z - c.z) ** 2, { HL, HW, DU, reach } = c.S;
      if (d.tank && c.rode && far2 > (HL + 6.5) ** 2) c.rode = false; if (d.tank ? far2 < (HL + 6.5) ** 2 : far2 < reach) {
        if (d.tank) tread(d, c, dt, sy, cy); else if (d.big) {
          const up = d.wheel.filter((q) => q.car === c); let fell = 0;
          for (let k = 0; k < NU * NV; k++) {
            const u = ((k / NV) | 0) * DU - HL, v = (k % NV) * HW - HW, x = c.x + c.s * u + c.c * v, z = c.z + c.c * u - c.s * v; if (c.H[k] <= c.least[k]) continue; let to = c.H[k];
            for (const q of up) if (q.hit) { const du = Math.abs((q.x - x) * c.s + (q.z - z) * c.c), dv = Math.abs((q.x - x) * c.c - (q.z - z) * c.s); if (du < 0.75 && dv < 1.15) to = Math.min(to, Math.max(c.least[k], c.H[k] - (dv < 0.8 ? 7.5 : 4.5) * c.S.soft * dt * (1 + Math.max(0, q.cv) * 0.3))); }
            const lx = (x - d.x) * cy - (z - d.z) * sy, lz = (x - d.x) * sy + (z - d.z) * cy; if (up.length && Math.abs(lx) < 0.95 && Math.abs(lz) < 2.7) to = Math.min(to, Math.max(c.least[k], d.y + 0.9 + Math.sin(d.pitch) * lz - c.y));
            // with the truck's weight on it the roof goes, tyre or no tyre
            if (up.length > 1 && Math.abs(lx) < 1.9 && Math.abs(lz) < 2.9) to = Math.min(to, Math.max(c.least[k] + 0.05, c.H[k] - 2.6 * c.S.soft * dt));
            if (to < c.H[k]) { fell += c.H[k] - to; c.H[k] = to; c.dirty = c.folded = true; }
          }
          if (fell > 0) {
            c.fell = (c.fell || 0) + fell; const k = 1 - Math.min(0.012, fell * 0.02); d.vx *= k; d.vz *= k;
            if (!c.broke && c.H[4 * NV + 1] + c.H[3 * NV + 1] < c.S.glass) { c.broke = true; on.glass?.(c.x, c.y + 1.15, c.z, d.vx, d.vz); }
            if (c.cool <= 0 && c.fell > 0.35) { on.crunch?.(clamp(c.fell / 2.2), c.x, c.y + 0.8, c.z); c.fell = 0; c.cool = 0.13; }
            if (!c.done && low3(c, 3) + low3(c, 4) + low3(c, 5) < c.S.flat) { c.done = true; on.flat?.(c); }
          }
          if (!up.length) for (const [lx, lz, r] of CONTACT) {
            if (d.y + Math.sin(d.pitch) * lz > c.y + tall(c, 0, 0) - 0.4) continue; const x = d.x + cy * lx + sy * lz, z = d.z - sy * lx + cy * lz, q = inside(c, x, z, r); if (!q) continue;
            const wx = c.vx + (q.pz - c.z) * c.w, wz = c.vz - (q.px - c.x) * c.w, rel = (wx - d.vx) * q.nx + (wz - d.vz) * q.nz;           // (n points from the car to the truck)
            c.x -= q.nx * q.depth; c.z -= q.nz * q.depth; if (rel > 0) { shoved(c, -q.nx, -q.nz, q.px, q.pz, rel * 0.96); const back = rel * 0.13 / c.S.heavy / T.truck.weight; d.vx += q.nx * back; d.vz += q.nz * back; if (rel > 1.2 && c.cool <= 0) { c.cool = 0.25; on.shove?.(rel, q.px, c.y + 0.6, q.pz); } } c.awake = true; c.by = d;
          }
        } else for (const o of [0.55, -0.55]) {
          const x = d.x + sy * o, z = d.z + cy * o, q = inside(c, x, z, 0.5); if (!q || d.y > c.y + tall(c, 0, 0) - (c.spot.show ? 0.6 : 0.15)) continue;          // (the stadium's jumps: a kart that skims the roofs gets over)
          d.x += q.nx * q.depth; d.z += q.nz * q.depth; const vn = (d.vx - c.vx) * q.nx + (d.vz - c.vz) * q.nz;
          if (vn < 0) { d.vx -= 1.3 * vn * q.nx; d.vz -= 1.3 * vn * q.nz; d.vx *= 0.95; d.vz *= 0.95; d.w += clamp((cy * q.nx - sy * q.nz) * -o * -vn * 0.7, -3, 3); shoved(c, -q.nx, -q.nz, q.px, q.pz, -vn * 0.07); c.by = d; if (vn < -0.8) on.kart?.(-vn, q.px, q.pz); }
        }
      }
    }
  }
  // the tank: whatever comes under the front of it is pressed down as it comes, and under a track it ends up about as thick as a doormat
  function tread(d, c, dt, sy, cy) {
    if (c.hop > 0.5) return; const { HL, HW, DU } = c.S, thin = c.spot.bus ? 0.5 : 0.3; let fell = 0, on1 = false;
    for (let k = 0; k < NU * NV; k++) {
      const u = ((k / NV) | 0) * DU - HL, v = (k % NV) * HW - HW, x = c.x + c.s * u + c.c * v - d.x, z = c.z + c.c * u - c.s * v - d.z, lx = Math.abs(x * cy - z * sy), lz = x * sy + z * cy, al = Math.abs(lz); if (lx > 2.6 || al > 5.25) continue; on1 = true; const base = d.y - c.y + Math.sin(d.pitch) * lz; let least = thin + (k * 7 % 5) * 0.02 + (lx < 1.3 ? 0.1 : 0);
      if (c.spot.pg === 'car' && c.held < 0.4) least = Math.max(least, Math.min(0.82, c.S.REST[(k / NV) | 0] * 0.8));          // (the proving grounds': first the roof goes, and only then the rest of it)
      const shape = base + (al > 3.7 ? (al - 3.7) * 0.8 : 0.02), to = Math.min(c.H[k], Math.max(least, shape, al < 4.4 && lx < 2.45 ? c.H[k] - 11 * dt : shape)); if (to < c.H[k] - 1e-4) { const q = Math.max(to, c.H[k] - 16 * dt); fell += c.H[k] - q; c.H[k] = q; c.dirty = c.folded = true; }
    }
    if (on1 && c.spot.pg) { const was = c.held; c.held += dt; if (c.bendTo) c.bendTo = 0; if (was < 0.4 && c.held >= 0.4) c.fell = 2; }
    if (fell <= 0) return; if (!c.rode) { c.rode = true; const v = d.vx * sy + d.vz * cy, x = c.x - d.x, z = c.z - d.z, lz = x * sy + z * cy, lx = clamp(x * cy - z * sy, -2.3, 2.3); if (Math.abs(v) > 3 && v * lz > 0 && !c.drive) { const e = Math.sign(lz) * 4.9; shoved(c, sy * Math.sign(v), cy * Math.sign(v), d.x + sy * e + cy * lx, d.z + cy * e - sy * lx, Math.abs(v) * 0.5); on.shove?.(Math.min(9, Math.abs(v)), c.x, c.y + 0.6, c.z); } }
    c.by = d; c.fell = (c.fell || 0) + fell; const k = 1 - Math.min(0.004, fell * 0.004) / Math.max(0.3, T.tank.weight); d.vx *= k; d.vz *= k; if (!c.broke && c.H[4 * NV + 1] + c.H[3 * NV + 1] < c.S.glass) { c.broke = true; on.glass?.(c.x, c.y + 1.15, c.z, d.vx, d.vz); }
    if (c.cool <= 0 && c.fell > 0.35) { on.crunch?.(clamp(c.fell / 2.2), c.x, c.y + 0.8, c.z); c.fell = 0; c.cool = 0.13; } if (!c.done && low3(c, 3) + low3(c, 4) + low3(c, 5) < c.S.flat) { c.done = true; on.flat?.(c); }
  }
  // a shell went off. hit = the car it hit, if it was one
  function blast(x, y, z, R, nx, nz, hit, by) {
    for (const c of list) {
      if (Math.abs(c.x - x) > R + 6 || Math.abs(c.z - z) > R + 6) continue; const q = c === hit ? null : inside(c, x, z, R + 1.2); if (c !== hit && (!q || Math.abs(y - c.y) > R + 2)) continue; const f = c === hit ? 1 : clamp(q.depth / (R + 1.2)), m = c.S.heavy ** 0.6; let ux = c.x - x + nx * (c === hit ? 2.5 : 1), uz = c.z - z + nz * (c === hit ? 2.5 : 1); const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
      c.by = by; c.awake = true; c.vx += ux * (2 + 7 * f) * m; c.vz += uz * (2 + 7 * f) * m; c.w = clamp(c.w + (Math.random() - 0.5) * 5 * f, -4, 4); c.hopV = Math.max(c.hopV, (1.5 + 7 * f) * m); if (f > 0.3) { const side = ux * c.c - uz * c.s; c.flipV = -(Math.sign(side) || 1) * (2.4 + 4.6 * f + Math.random() * 1.6) * m; }
      press(c, x, z, 1.2, 0.55 * f); c.dirty = c.folded = true; if (c.spot.pg === 'bus') { struck(c, f, x, z, nx, nz, by); continue; } if (c.spot.pg && f > 0.42) on.fling?.(c, ux, uz); if (f > 0.42) light(c); on.as(by, () => { on.crunch?.(clamp(0.4 + f), c.x, c.y + 0.8, c.z); if (!c.done && f > 0.42) { c.done = true; on.flat?.(c); } });
    }
  }
  // the proving grounds' bus: two shells dent it, the third breaks its back
  function struck(c, f, x, z, nx, nz, by) {
    c.hopV = Math.min(c.hopV, 2.2); c.flipV = 0; c.vx *= 0.35; c.vz *= 0.35; c.w *= 0.3; if (f < 0.6 || c.done) return; c.shells++; on.fling?.(c, nx, nz); if (!c.broke) { c.broke = true; on.glass?.(c.x, c.y + 1.6, c.z, nx * 4, nz * 4); } on.as(by, () => on.crunch?.(1, c.x, c.y + 1, c.z)); if (c.shells < 3) return;
    press(c, c.x, c.z, 1.6, 0.9); c.bendTo = 0.36; light(c); on.as(by, () => { c.done = true; on.flat?.(c); });
  }
  function light(c) { c.burn = 30; if (c.char) return; c.char = c.dirty = c.folded = true; const a = c.g.attributes.color.array; for (let i = 0; i < a.length; i += 3) { const k = 0.1 + 0.16 * Math.abs(Math.sin(c.rest0[i] * 5 + c.rest0[i + 2] * 3)); a[i] = a[i] * k + 0.012; a[i + 1] = a[i + 1] * k + 0.01; a[i + 2] = a[i + 2] * k + 0.009; } }
  // a bullet. true = that was the one that did it
  function shot(c, x, y, z, by) { c.shots++; c.by = by; press(c, x, z, 0.1, 0.02); if (!c.broke && c.shots > 4) { c.broke = true; on.glass?.(c.x, c.y + 1.15, c.z, 0, 0); } if (c.shots === 14) c.dirty = c.folded = true; if (c.shots < 45 || c.char || c.spot.pg) return false; blast(c.x, c.y + 0.4, c.z, 1.6, 0, 0, c, by); return true; }
  const burning = (dt, fn) => { for (const c of list) if (c.burn > 0) { c.burn -= dt; if (c.mesh.visible) fn(c.x, c.y + c.hop + tall(c, 0, 0) * 0.75, c.z, clamp((c.burn - 6) / 16), c.spot.bus ? 1.6 : 0.8); } };
  // thrown up and rolling: until it comes down on its wheels or its roof
  function tumble(c, dt) {
    c.hopV -= 13 * dt; c.hop += c.hopV * dt; c.flip += c.flipV * dt; if (c.hop > 0) return; c.hop = 0; const v = -c.hopV; if (v > 1.5) { on.as(c.by, () => on.crunch?.(clamp(v / 9), c.x, c.y + 0.5, c.z)); press(c, c.x, c.z, 1.4, 0.05 * v); } c.hopV = v > 2.4 ? v * 0.24 : 0;
    const to = Math.round((c.flip + c.flipV * 0.16) / Math.PI) * Math.PI, off = to - c.flip; if (!c.hopV) { c.flipV += (off * 38 - c.flipV * 5) * dt; if (Math.abs(off) < 0.04 && Math.abs(c.flipV) < 0.3) { c.flip = Math.abs(Math.round(to / Math.PI)) % 2 ? Math.PI : 0; c.flipV = 0; } } else c.flipV *= 0.75;
  }
  // once a step, when everybody has had their go: the cars that are moving. all = whoever is driving about
  function settle(dt, all) {
    for (const c of list) {
      const { HL, HW, reach } = c.S, crunch = (...a) => on.as(c.by || all[0], () => on.crunch(...a)); c.cool -= dt; if (c.bend !== c.bendTo) { c.bend = c.bendTo > c.bend ? Math.min(c.bendTo, c.bend + dt * 0.9) : Math.max(c.bendTo, c.bend - dt * 1.4); c.dirty = c.folded = true; } if (!c.awake) continue;
      // sliding, scraping to a stop, against walls and each other
      const v = Math.hypot(c.vx, c.vz), slow = Math.min(1, (c.spot.show ? 11 : 6.5) * dt / (v || 1)); c.vx -= c.vx * slow; c.vz -= c.vz * slow; c.w -= Math.sign(c.w) * Math.min(Math.abs(c.w), 4.2 * dt); c.x += c.vx * dt; c.z += c.vz * dt; c.yaw += c.w * dt; turn(c); let stuck = false; if (c.hop > 0 || c.hopV || c.flipV) tumble(c, dt);
      for (const u of [HL * 0.61, -HL * 0.61]) { const x = c.x + c.s * u, z = c.z + c.c * u; for (const h of collide(x, z, 0.85, hits)) { if (h.c?.soft || (h.c?.type === 'circle' && h.c.r < 0.3)) continue; c.x += h.nx * h.depth; c.z += h.nz * h.depth; stuck = true; const vn = c.vx * h.nx + c.vz * h.nz; if (vn < 0) { c.vx -= 1.2 * vn * h.nx; c.vz -= 1.2 * vn * h.nz; if (vn < -2) crunch(clamp(-vn / 12), x, c.y + 0.5, z); } } }
      for (const b of list) if (b !== c && (b.x - c.x) ** 2 + (b.z - c.z) ** 2 < (c.spot.bus || b.spot.bus ? 60 : 30)) for (const u of [HL * 0.61, 0, -HL * 0.61]) { const q = inside(b, c.x + c.s * u, c.z + c.c * u, 0.85); if (!q) continue; stuck = true; c.x += q.nx * q.depth * 0.55; c.z += q.nz * q.depth * 0.55; b.x -= q.nx * q.depth * 0.45; b.z -= q.nz * q.depth * 0.45; const vn = (c.vx - b.vx) * q.nx + (c.vz - b.vz) * q.nz; b.awake = true; if (vn < 0) { c.vx -= 0.6 * vn * q.nx; c.vz -= 0.6 * vn * q.nz; shoved(b, -q.nx, -q.nz, q.px, q.pz, -vn * 0.6); if (vn < -2) crunch(clamp(-vn / 12), q.px, c.y + 0.5, q.pz); } }
      for (const d of all) if (d.big && !d.tank && (d.x - c.x) ** 2 + (d.z - c.z) ** 2 < reach && !d.wheel.some((q) => q.car === c)) { const me = d.guest ? 1 : 0, sy = Math.sin(d.yaw), cy = Math.cos(d.yaw); let deep = 0; for (const [lx, lz, r] of CONTACT) { const q = inside(c, d.x + cy * lx + sy * lz, d.z - sy * lx + cy * lz, r); if (q && q.depth > deep) deep = q.depth; } if (stuck && deep > 0.05) { c.jam[me] += dt; const n = Math.hypot(d.x - c.x, d.z - c.z) || 1; if (c.jam[me] < 0.12) { d.x += (d.x - c.x) / n * deep * 0.5; d.z += (d.z - c.z) / n * deep * 0.5; } } else c.jam[me] = Math.max(0, c.jam[me] - dt * 0.5); }
      c.tipV += (-90 * c.tip - 6 * c.tipV) * dt; c.tip = clamp(c.tip + c.tipV * dt, -0.3, 0.3); stand(c); show(c);
      if (v > 2 && Math.random() < dt * v * 3) on.dust?.(c.x, c.y, c.z, c.vx, c.vz);
      if (v < 0.05 && Math.abs(c.w) < 0.05 && Math.abs(c.tip) < 0.004 && Math.abs(c.tipV) < 0.05 && !c.hop && !c.hopV && !c.flipV) { c.vx = c.vz = c.w = c.tip = 0; c.awake = false; show(c); }
    }
  }
  let turnOf = 0;                                                          // (one car folded a frame, in turn: it is the dearest thing here)
  function draw(d, far) { for (let k = 1; k <= list.length; k++) { const c = list[(turnOf + k) % list.length]; if (c.dirty) { turnOf = c.n; fold(c); break; } } for (const c of list) { c.mesh.visible = (c.x - d.x) ** 2 + (c.z - d.z) ** 2 < far * far; } }
  restore();
  // something else has come down on one (rollers.js): dent it there
  function press(c, x, z, r, by) { const { HL, HW, DU } = c.S; let fell = 0; for (let k = 0; k < NU * NV; k++) { const u = ((k / NV) | 0) * DU - HL, v = (k % NV) * HW - HW, l = Math.hypot(c.x + c.s * u + c.c * v - x, c.z + c.c * u - c.s * v - z); if (l > r + 0.6) continue; const to = Math.max(c.least[k], c.H[k] - by * clamp(1.4 - l / (r + 0.6))); if (to < c.H[k]) { fell += c.H[k] - to; c.H[k] = to; } } if (fell > 0.05) { c.dirty = c.folded = true; if (!c.broke && c.H[4 * NV + 1] + c.H[3 * NV + 1] < c.S.glass) { c.broke = true; on.glass?.(c.x, c.y + 1.15, c.z, 0, 0); } } return fell; }
  return { list, blast, shot, burning, light, high: (c) => tall(c, 0, 0), mend, pose, mount, step, settle, draw, restore, inside, shoved, press };
}
