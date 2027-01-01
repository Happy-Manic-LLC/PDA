// Go-kart test: every car there is. Parked in the streets, driving about (traffic.js), wrecked in the quarry, lined up at the
// stadium (arena.js) and waiting on the proving grounds (grounds.js): eight kinds of them (carshapes.js). As long as nobody has
// touched one it is only a line in a list, and all of its kind are drawn at once. The first real hit gives it a body of its own,
// and that one bends: HIT (a side caved in, a door hanging open, a bumper dangling), CRUSHED (the roof down to half, no glass left, steam),
// FLATTENED (a quarter of its height, wheels out to the sides). What comes off goes to carbits.js. The top of each car is still
// a little grid of heights: the truck's wheels stand on it. The bus folds under one axle at a time; the RV has its own ways to go.
import * as THREE from 'three';
import { rng } from './mesh.js';
import { collide, heightAt } from './world.js';
import { TYPES, NAMES, PART, FLAG, carSkin, carMaterial, derive } from './carshapes.js';
import { buildCarBits } from './carbits.js';
import { PACKED, SPILT } from './rvstuff.js';
import { cars as OLD } from './north.js';
import { cars as SHOW } from './bowl.js';
import { cars as PARKED } from './valley.js';
import { cars as HOOD, traffic as TRAFFIC } from './hood.js';
import { cars as PROVING } from './grounds.js';
import { row as RACE } from './raceway.js';
import { krusher as BROKEN, floor as FLOOR2 } from './showlot.js';
import { R as RT, AX, AZ } from './truck.js';
import { buildCrush } from './crush.js';
import { rideOf } from './tune.js';

const tri = (t) => Math.abs((((t % 1) + 1) % 1) - 0.5) * 4 - 1;          // up and down in straight lines: metal creases, it does not wave
const NV = 3, P = PART, F = FLAG, AWAY = -9999, SPARE = NAMES.map((type) => ({ type, spare: true, x: 0, z: AWAY, yaw: 0 }));
const SPOTS = [...OLD, ...SHOW, ...PARKED, ...HOOD, ...TRAFFIC, ...PROVING, ...RACE, ...SPARE, BROKEN, ...FLOOR2];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (k = 1) => (Math.random() * 2 - 1) * k;
// a colour given by name goes to that one of the type's own
const paintOf = (spot, n) => { const l = TYPES[spot.type].paints; return typeof spot.paint === 'string' ? spot.paint : l[(spot.paint ?? n) % l.length]; };

export function buildJunk(scene, { T, on = {}, phone = false }) {
  const mat = carMaterial(), hits = [], bits = buildCarBits(scene, { phone, on: { land: (...a) => on.land?.(...a), collect: (...a) => on.collect?.(...a) } }); let clock = 0;
  // ---------------------------------------------------------------- the shapes: up close, from far off, and the one that breaks
  const bake = (id, o) => { const B = carSkin(id, o), g = B.bake(); return { g, B }; }, KIND = {};
  // which window each bit of glass is in: 0 = the windshield, 1 = the back one, then every side window, its left and its right
  const panes = (id, o) => { const wins = TYPES[id].wins; for (let i = 0; i < o.n; i += 3) { const f = o.flag[i]; if (f === F.CRACK || f === F.SHIELD) { o.win.fill(0, i, i + 3); continue; } if (f !== F.GLASS && f !== F.SHARD) continue; const q = o.pos, j = i * 3, ax = q[j + 3] - q[j], ay = q[j + 4] - q[j + 1], az = q[j + 5] - q[j + 2], bx = q[j + 6] - q[j], by = q[j + 7] - q[j + 1], bz = q[j + 8] - q[j + 2], nx = Math.abs(ay * bz - az * by), nz = Math.abs(ax * by - ay * bx) + Math.abs(az * bx - ax * bz), x = (q[j] + q[j + 3] + q[j + 6]) / 3, z = (q[j + 2] + q[j + 5] + q[j + 8]) / 3; let w = z > 0 ? 0 : 1; if (nx > nz) { let best = 9; wins.forEach(([a, b], k) => { const e = Math.max(a - z, z - b); if (e < best) { best = e; w = 2 + k * 2 + (x > 0 ? 0 : 1); } }); } o.win.fill(w, i, i + 3); } };
  for (const id of NAMES) {
    const K = TYPES[id], step = phone ? 0.62 : 0.42, hi = bake(id, { step }), lo = bake(id, { lo: true }), count = SPOTS.filter((s) => s.type === id).length;
    // (the wheels turn and the bicycles wobble in the shader: aW says which corners, and round what)
    { const n = hi.B.k.length, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const p = hi.B.g[i]; if (p >= P.W && p < P.W + 8) { a[i * 2] = K.wheels[(p - P.W) % 4][2]; a[i * 2 + 1] = K.wr; } else if (p === P.BIKE) { a[i * 2] = 1; a[i * 2 + 1] = -1; } } hi.g.setAttribute('aW', new THREE.BufferAttribute(a, 2)); }
    const inst = [hi, lo].map(({ g }) => { const paint = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPaint', paint); const m = new THREE.InstancedMesh(g, mat, count); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; });
    // the breakable one, sorted by part, so a flapping door is one stretch of it
    const cut = (o) => { const B = carSkin(id, o), g = B.bake(), n = B.k.length / 3, order = Array.from({ length: n }, (_, i) => i).sort((a, b) => B.g[a * 3] - B.g[b * 3] || a - b), out = { n: n * 3, pos: new Float32Array(n * 9), col: new Float32Array(n * 9), aP: new Float32Array(n * 3), part: new Uint8Array(n * 3), flag: new Uint8Array(n * 3), win: new Uint8Array(n * 3).fill(255), runs: [] }; const A = g.attributes; order.forEach((t, k) => { for (let v = 0; v < 3; v++) { const s = t * 3 + v, q = k * 3 + v; for (let j = 0; j < 3; j++) { out.pos[q * 3 + j] = A.position.array[s * 3 + j]; out.col[q * 3 + j] = A.color.array[s * 3 + j]; } out.aP[q] = A.aP.array[s]; out.part[q] = B.g[s]; out.flag[q] = B.f[s]; } }); panes(id, out); for (let i = 0; i < out.n; i++) { const l = out.runs[out.runs.length - 1]; if (l && l.p === out.part[i]) l.b = i + 1; else out.runs.push({ p: out.part[i], a: i, b: i + 1 }); } g.dispose(); return out; };
    KIND[id] = { inst, wreck: cut({ step, wreck: true }), lo: cut({ lo: true }) };
  }
  // ---------------------------------------------------------------- the cars
  const list = SPOTS.map((spot, n) => {
    const S = spot.S ? derive({ ...TYPES[spot.type], NU: 15, ...spot.S }) : TYPES[spot.type], { HL, HW, NU } = S; spot.bus = spot.type === 'bus'; spot.rv = spot.type === 'rv'; const Q = rng(90 + n), cells = NU * NV, soft = (k) => { const i = (k / NV) | 0; return S.REST[i] - S.BELT[i] > 0.08; };
    // how far it goes down: crushed, and flat
    const half = Array.from({ length: cells }, (_, k) => (soft(k) ? S.roof * (S.rv ? 0.42 : S.bus ? 0.47 : 0.5) : S.REST[(k / NV) | 0] * 0.86) * (0.95 + Q() * 0.12));
    const c = { n, spot, S, paint: paintOf(spot, n), half, H: new Float32Array(cells), goal: new Float32Array(cells), m: new THREE.Matrix4(), q: new THREE.Quaternion(), near: null, afar: null, x: 0, y: 0, z: 0, yaw: 0, vis: false, C: new THREE.Color() }; c.C.set(c.paint);
    // the height of its top at a point, or null beside it. (A tyre is wide: it finds the edge a little before its middle does)
    c.top = (x, z, side = 0.5) => { const dx = x - c.x, dz = z - c.z, u = dx * c.s + dz * c.c, v = dx * c.c - dz * c.s; if (Math.abs(u) > HL + 0.02 || Math.abs(v) > HW + side) return null; return c.y + tall(c, u, clamp(v, -HW, HW)) + (c.bend ? Math.abs(u) * Math.sin(c.bend) : 0); };
    return c;
  });
  const tall = (c, u, v) => { const { HL, DU, HW, NU } = c.S, a = clamp((u + HL) / DU, 0, NU - 1.001), b = clamp((v + HW) / HW, 0, NV - 1.001), i = a | 0, j = b | 0, s = a - i, t = b - j, k = i * NV + j, H = c.H; return (H[k] * (1 - t) + H[k + 1] * t) * (1 - s) + (H[k + NV] * (1 - t) + H[k + NV + 1] * t) * s; };
  const turn = (c) => { c.s = Math.sin(c.yaw); c.c = Math.cos(c.yaw); };
  function stand(c) {                                                    // where it sits on the ground
    const h = (u, v) => heightAt(c.x + c.s * u + c.c * v, c.z + c.c * u - c.s * v), f = h(1.3, 0), b = h(-1.3, 0), l = h(0, 0.75), r = h(0, -0.75); c.y = Math.max((f + b) / 2, (l + r) / 2) + (c.up || 0); c.pitch = Math.atan2(f - b, 2.6); c.roll = Math.atan2(l - r, 1.5);
  }
  // (rolled over, it turns about its middle, and lies on whatever is underneath)
  const mid = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), ONE = new THREE.Vector3(1, 1, 1), AT = new THREE.Vector3();
  function show(c) { c.q.setFromEuler(E.set(-c.pitch, c.yaw, c.roll + c.tip + c.flip)); if (!c.flip && !c.hop) AT.set(c.x, c.y, c.z); else { const hh = tall(c, 0, 0) / 2, up = Math.abs(Math.cos(c.flip)) * hh + Math.abs(Math.sin(c.flip)) * c.S.HW; mid.set(0, hh, 0).applyEuler(E); AT.set(c.x - mid.x, c.y + c.hop + up - mid.y, c.z - mid.z); } c.m.compose(AT, c.q, ONE); for (const b of [c.near, c.afar]) if (b) { b.mesh.matrix.copy(c.m); b.mesh.matrixWorldNeedsUpdate = true; } }

  // ---------------------------------------------------------------- folding: every corner of a broken car, from where it was to where it is now
  let ox = 0, oy = 0, oz = 0;
  function bent(c, x, y, z) {                                             // the skin of the body
    const S = c.S, { HL, HW, DU, NU, REST, BELT } = S, u = clamp((z + HL) / DU, 0, NU - 1.001), i = u | 0, f = u - i, r0 = REST[i] * (1 - f) + REST[i + 1] * f, b0 = BELT[i] * (1 - f) + BELT[i + 1] * f, h = tall(c, z, clamp(x, -HW, HW)), k = clamp((r0 - h) / (r0 * 0.75)), e = Math.abs(x) / HW;
    for (const D of c.dents) if (D.e) { const w = Math.exp(-(((x - D.x) / D.r) ** 2)) * clamp((D.e * z - HL + 1.1) / 1.1); z -= D.e * D.by * w; } else if (x * D.s > 0) { const w = Math.exp(-(((z - D.z) / D.r) ** 2) - ((y - 0.62) / (S.big ? 1.1 : 0.62)) ** 2) * e * e; x -= D.s * D.by * w; y -= 0.05 * w; }
    const k0 = h / r0, b1 = Math.min(b0, 1.35 * k0 * b0, h - (r0 - b0) * k0 * 0.35), over = r0 - b0 > 0.03; let q = over ? (y <= b0 ? y * b1 / b0 : b1 + (y - b0) * (h - b1) / (r0 - b0)) : y * h / r0;
    if (k > 0.015) {                                                    // in straight creases: slanting ones across the skin, the sides folded like a paper bag and pushed out at the belt, the roof in a V
      const n = c.n * 0.37, a = tri(z * 0.95 + x * 0.8 + n), b = tri(z * 1.7 - x * 1.1 + y * 0.4 + n * 2), lay = tri(y * 2.3 + 0.25 * tri(z * 0.7 + n)), k2 = k * k, mid = 4 * k * (1 - k), out = clamp(1 - Math.abs(y - b0) / (b0 * 0.8));
      q += (a * 0.075 + b * 0.05) * Math.min(1, k * 2.2) * clamp(y * 1.4) * (S.big ? 1.5 : 1) * Math.min(1, h * 2);
      if (over && y > b0) { const m = clamp(k * 4) * clamp((0.85 - k) * 3) * (y - b0) / (r0 - b0); q -= m * ((1 - e) * 0.2 + 0.1 * (1 + tri(z * (S.big ? 0.42 : 0.62) + n))) * (S.big ? 1.5 : 1); }
      x = x * (1 + 0.1 * k2) + Math.sign(x) * e * (0.13 * mid * out + 0.05 * Math.min(1, k * 5) + lay * 0.15 * k2 + b * 0.05 * k); z = z * (1 + 0.03 * k2) + a * 0.06 * k * (1 - 0.5 * e);
    }
    ox = x; oy = Math.max(0.02, q); oz = z;
    if (c.bend) { const s = Math.sin(c.bend), w = Math.cos(c.bend), zz = oz; oz = zz * w - Math.sign(zz) * Math.min(Math.abs(zz), oy) * s; oy = oy * w + Math.abs(zz) * s; }          // (broken in the middle, both ends in the air)
  }
  // a turn round x, y and z about a point, for the parts that hang by something. [px, py, pz, ax, ay, az, dx, dy, dz]
  const spun = (t) => { const sx = Math.sin(t[3]), cx = Math.cos(t[3]), sy = Math.sin(t[4]), cy = Math.cos(t[4]), sz = Math.sin(t[5]), cz = Math.cos(t[5]); let x = ox - t[0], y = oy - t[1], z = oz - t[2], a = y * cx - z * sx; z = y * sx + z * cx; y = a; a = x * cz - y * sz; y = x * sz + y * cz; x = a; a = x * cy + z * sy; z = -x * sy + z * cy; x = a; ox = x + t[0] + t[6]; oy = y + t[1] + t[7]; oz = z + t[2] + t[8]; };
  // what each part is up to: null = with the body, false = not there
  function plan(c, p) {
    const S = c.S, D = c.part, { HL, HW, wr } = S; if (c.gone & (1 << p)) return false;
    if (p === P.DOORL || p === P.DOORR) { const s = p === P.DOORL ? 1 : -1, a = D.door[s > 0 ? 0 : 1]; return a ? [s * HW, 0, S.doors[0][1], 0, -s * a, 0, 0, -0.04 * a, 0] : null; }
    if (p === P.BF || p === P.BR) { const e = p === P.BF ? 1 : -1, s = D.bump[e > 0 ? 0 : 1]; return s ? [-s * HW, S.bumpY, e * HL, 0, -s * e * 0.2, -s * Math.asin(Math.min(0.9, (S.bumpY - 0.1) / (HW * 2))), 0, 0, 0] : null; }
    if (p >= P.W && p < P.W + 8) { const i = (p - P.W) % 4, [x, y, z] = S.wheels[i], s = Math.sign(x), w = D.wheel[i]; if (w === 3) return false; return w === 2 ? [x, y, z, 0, 0.3 * s * (i - 1.5), s * (Math.PI / 2 - 0.06 * i), s * (0.12 + wr * 0.72), 0.13 - wr, 0.06 * (i - 1)] : w === 1 ? [x, y, z, 0, s * 0.55, s * 0.62, s * 0.13, -0.02, 0] : [x, y, z, c.drive ? c.spin : 0, 0, 0, 0, 0, 0]; }
    if (S.rv) { const [L, R] = c.burst; if (p === P.IN) return L || R || c.through ? null : false; if (p === P.CLOTH) return L || R ? 'cloth' : false; if (p === P.WL || p === P.WR) return (p === P.WL ? L : R) ? false : null; if (p === P.WLC || p === P.WRC) return c.through || (p === P.WLC ? L : R) ? false : null; if (p === P.FL || p === P.FR) return (p === P.FL ? L : R) ? null : false; if (p === P.GL || p === P.GR) return c.through && !(p === P.GL ? L : R) ? null : false; }
    return null;
  }
  // some = only these parts (the ones that are moving); all of it without
  function fold(c, b, some) {
    const K = b.K, S = c.S, D = c.part, pos = b.pos, nor = b.nor, src = K.pos, hoodL = Math.max(0.2, S.HL - S.z1), hide = new Uint8Array(12); hide[F.CRACK] = D.crack ? 0 : 1; const win = K.win, lost = D.glass ? -1 : c.win; hide[F.BAY] = D.hood || c.gone & (1 << P.HOOD) ? 0 : 1; const sag = c.through ? 1 : 0;
    for (const r of K.runs) {
      if (some && !some.includes(r.p)) continue; const t = plan(c, r.p), wheel = r.p >= P.W && r.p < P.W + 8, rigid = wheel || r.p === P.BF || r.p === P.BR, hood = r.p === P.HOOD && D.hood && !(c.gone & (1 << P.HOOD)), star = r.p === P.HL || r.p === P.HR ? D.lamp[r.p === P.HL ? 0 : 1] : 0, cloth = t === 'cloth', bike = r.p === P.BIKE;
      for (let i = r.a; i < r.b; i++) {
        const j = i * 3, f = K.flag[i]; let x = src[j], y = src[j + 1], z = src[j + 2];
        if (t === false || hide[f] || (win[i] < 255 && (f === F.SHARD ? !(lost & (1 << win[i])) : f === F.CRACK && lost & 1)) || (f === F.STAR && !star) || (f === F.HOLE && !(x > 0 ? D.door[0] || c.gone & (1 << P.DOORL) : D.door[1] || c.gone & (1 << P.DOORR))) || (sag && r.p === P.IN && Math.abs(z + 0.3) < 1.5 && y > 0.75)) { pos[j] = 0; pos[j + 1] = 0.3; pos[j + 2] = 0; continue; }
        if (cloth) { const o = (S.roof - 0.16 - y) * (0.55 + 0.45 * Math.sin(c.flap * 9 + z * 1.7)); x += o * 0.8; y += o * 0.5; } if (bike) { const o = Math.sin(c.spin * 0.9) * 0.05; x += o * (y - 0.5); y += Math.abs(o) * 0.4; }
        if (rigid) { ox = x; oy = y; oz = z; if (!wheel && !(t && t[5])) { bent(c, x, y, z); } } else bent(c, x, y, z);
        if (hood) { const q = clamp((z - S.z1) / hoodL); oy += (q < 0.42 ? q / 0.42 : 1 - (q - 0.42) / 0.58 * 0.62) * (S.big ? 0.3 : 0.36) * (1 - 0.18 * (x / S.HW) ** 2) + x * 0.07; oz -= q * 0.1; }
        if (t && !cloth) spun(t); pos[j] = ox; pos[j + 1] = oy; pos[j + 2] = oz;
      }
      for (let i = r.a; i < r.b; i += 3) { const j = i * 3, ax = pos[j + 3] - pos[j], ay = pos[j + 4] - pos[j + 1], az = pos[j + 5] - pos[j + 2], bx = pos[j + 6] - pos[j], by = pos[j + 7] - pos[j + 1], bz = pos[j + 8] - pos[j + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); for (let k = 0; k < 9; k += 3) { nor[j + k] = nx * l; nor[j + k + 1] = ny * l; nor[j + k + 2] = nz * l; } }
      if (some) for (const a of [b.g.attributes.position, b.g.attributes.normal]) a.addUpdateRange(r.a * 3, (r.b - r.a) * 3);
    }
    const A = b.g.attributes; if (!some) { A.position.clearUpdateRanges(); A.normal.clearUpdateRanges(); } A.position.needsUpdate = A.normal.needsUpdate = true;
  }
  // its colours: the paint, the holes where the glass was, soot, and lamps that are on
  function dye(c, b, blink = false) {
    const K = b.K, a = b.g.attributes.color.array, D = c.part, { r, g, b: bl } = c.C; for (let i = 0; i < K.n; i++) {
      const j = i * 3, f = K.flag[i], p = K.aP[i]; let R = K.col[j] + p * r, G = K.col[j + 1] + p * g, B = K.col[j + 2] + p * bl; if ((f === F.GLASS || f === F.SHIELD) && (D.glass || c.win & (1 << K.win[i]))) { R = 0.008; G = 0.008; B = 0.009; } else if (f === F.LAMP && D.lamp[K.part[i] === P.HL ? 0 : 1]) { R *= 0.22; G *= 0.22; B *= 0.24; } else if (f === F.HAZ) { const q = blink ? 2.6 : 0.55; R *= q; G *= q; B *= q; }
      if (c.char && f !== F.SHARD) { const q = 0.1 + 0.16 * Math.abs(Math.sin(K.pos[j] * 5 + K.pos[j + 2] * 3)); R = R * q + 0.012; G = G * q + 0.01; B = B * q + 0.009; } a[j] = R; a[j + 1] = G; a[j + 2] = B;
    } b.g.attributes.color.needsUpdate = true;
  }
  // a body of its own
  function body(c, which) { const K = KIND[c.spot.type][which], g = new THREE.BufferGeometry(), b = { K, g, pos: new Float32Array(K.n * 3), nor: new Float32Array(K.n * 3), dirty: true, dyed: false }; g.setAttribute('position', new THREE.BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(K.n * 3), 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), c.S.HL + 2.2); b.mesh = new THREE.Mesh(g, mat); b.mesh.castShadow = b.mesh.receiveShadow = true; b.mesh.matrixAutoUpdate = false; b.mesh.matrix.copy(c.m); b.mesh.visible = false; scene.add(b.mesh); return b; }
  const lose = (c) => { for (const k of ['near', 'afar']) if (c[k]) { scene.remove(c[k].mesh); c[k].g.dispose(); c[k] = null; } };
  const mark = (c, dye1) => { c.folded = c.dirty = true; for (const b of [c.near, c.afar]) if (b) { b.dirty = true; if (dye1) b.dyed = false; } };

  // one of them as good as new, where it started
  function mend(c) {
    Object.assign(c, { dead: false, x: c.spot.x, z: c.spot.z, yaw: c.spot.yaw, vx: 0, vz: 0, w: 0, tip: 0, tipV: 0, jam: [0, 0], by: null, done: false, awake: false, up: c.spot.up || 0, cool: 0, flip: 0, flipV: 0, over: 0, hop: 0, hopV: 0, burn: 0, char: false, shots: 0, shells: 0, bend: 0, bendTo: 0, stage: 0, knocks: 0, met: -9, dents: [], gone: 0, squash: 0, burst: [0, 0], through: null, thru: null, packed: 0, drip: 0, steam: 0, haz: false, spin: Math.random() * 6, flap: 0, fell: 0, folded: false, dirty: false, carry: null, fly: false, blown: -99, hopLag: 0, told: false, rode: false, pass: 0, wave: false, part: { door: [0, 0], bump: [0, 0], wheel: [0, 0, 0, 0], lamp: [0, 0], crack: 0, glass: 0, hood: 0 } });
    for (let k = 0; k < c.H.length; k++) c.H[k] = c.S.REST[(k / NV) | 0]; c.goal.set(c.H); crush.fresh(c, rng(190 + c.n)); lose(c); turn(c); stand(c); show(c);
  }
  function restore(where) { if (!where) bits.clear(); for (const c of list) if (!where || (!c.drive && (c.stage || c.dirty || c.dead || c.shells || c.shots || c.awake || c.flip || Math.hypot(c.x - c.spot.x, c.z - c.spot.z) > 0.06) && where(c.spot.x, c.spot.z))) mend(c); }
  // somebody is driving it (traffic.js): here, pointing there, leaning so much
  function pose(c, x, z, yaw, tip = 0) { c.x = x; c.z = z; c.yaw = yaw; c.tip = tip; turn(c); stand(c); show(c); }

  // ---------------------------------------------------------------- what comes off it
  const V = new THREE.Vector3(), QT = new THREE.Quaternion(), YY = new THREE.Vector3(0, 1, 0), few = (n) => (phone ? Math.ceil(n * 0.5) : n);
  // a part of it, from where it was. s = which side (or end) it is on
  function off(c, what, s, v, up = 3, out = 3) {
    const id = `${what}:${c.spot.type}`, K = bits.kinds[id]; if (!K) return; const f = K.from; V.set(what === 'bumper' ? 0 : what === 'hood' ? 0 : s * Math.abs(f[0]), Math.min(f[1], tall(c, f[2], 0) + 0.1), what === 'bumper' ? s * Math.abs(f[2]) : f[2]); if (what === 'wheel' || what === 'hubcap') V.z = v.wz ?? V.z; V.applyMatrix4(c.m); const e = what === 'bumper' || what === 'hood', dx = e ? c.s * (s || 1) : c.c * s, dz = e ? c.c * (s || 1) : -c.s * s;
    QT.copy(c.q); if (s < 0) QT.multiply(new THREE.Quaternion().setFromAxisAngle(YY, Math.PI)); const o = bits.spawn(id, V.x + dx * 0.15, V.y + 0.05, V.z + dz * 0.15, (v.x || 0) * 0.6 + dx * out + rnd(1), up * (0.7 + Math.random() * 0.6), (v.z || 0) * 0.6 + dz * out + rnd(1), { paint: c.paint, q: QT, spin: what === 'door' || what === 'hood' ? 5 : 8, own: c });
    if (o && (what === 'hubcap' || what === 'wheel')) { o.sp = clamp(Math.hypot(o.v.x, o.v.z), 3.5, 11); if (s < 0) o.way = -1; }
  }
  const pop = (c, i, v, up = 2.2) => { const p = P.CAP + i; if (c.gone & (1 << p) || c.part.wheel[i] === 3) return; c.gone |= 1 << p; const [x, , z] = c.S.wheels[i]; off(c, 'hubcap', Math.sign(x), { ...v, wz: z }, up, 3.4); };
  const spray = (c, id, n, v, k = 4, y = 0.8) => { for (let i = 0; i < few(n); i++) { V.set(rnd(c.S.HW), c.S.belt * y, rnd(c.S.HL * 0.6)).applyMatrix4(c.m); bits.spawn(id === 'shard' && i % 3 === 2 ? 'shard2' : id, V.x, V.y + 0.2, V.z, (v.x || 0) * 0.4 + rnd(k), 2 + Math.random() * 3.6, (v.z || 0) * 0.4 + rnd(k), { paint: c.paint, own: c }); } };
  const shut = (c, s) => (c.S.big && s > 0 ? -1 : s > 0 ? 0 : 1);          // (which door is on that side: the bus and the RV have only the one)

  // ---------------------------------------------------------------- the stages. at = { x, z: where it was hit, in the world; vx, vz: how fast that was going }
  function local(c, x, z) { const dx = x - c.x, dz = z - c.z; return [dx * c.c - dz * c.s, dx * c.s + dz * c.c]; }
  function dent(c, x, z, by) { const [u, w] = local(c, x, z), { HL, HW } = c.S, end = Math.abs(w) / HL > Math.abs(u) / HW + 0.02; if (c.dents.length >= 6) c.dents.shift(); c.dents.push(end ? { e: Math.sign(w), x: clamp(u, -HW * 0.7, HW * 0.7), r: HW * 0.75, by: Math.min(0.55, by) } : { e: 0, s: Math.sign(u) || 1, z: clamp(w, -HL + 0.5, HL - 0.5), r: c.S.big ? 1.25 : 0.72, by: Math.min(c.S.big ? 0.6 : 0.42, by) }); mark(c); return [end ? Math.sign(u) || 1 : Math.sign(u) || 1, Math.sign(w) || 1, end]; }
  function sink(c, to, secs) { for (let k = 0; k < c.H.length; k++) c.goal[k] = Math.min(c.H[k], to[k]); c.squash = secs; c.dirty = c.folded = true; }
  // hit hard enough to be CRUSHED without anything driving over it: the two zones nearest the blow give a step, the rest only buckle
  function cave(c, w, many = 2) {
    const mid = (Z) => (Math.max(-c.S.HL, Z.o.a) + Math.min(c.S.HL, Z.o.b)) / 2, l = c.Z.slice().sort((a, b) => Math.abs(mid(a) - w) - Math.abs(mid(b) - w)); l.slice(0, many).forEach((Z) => { if (!Z.l && (Z.o.kind !== 'soft' || c.S.big)) Z.l = 1; if (Z.l >= Z.o.holds.length) Z.given = true; });
    for (const Z of c.Z) for (const i of Z.o.rows) for (let j = 0; j < NV; j++) { const k = i * NV + j; c.goal[k] = Math.min(c.H[k], c.caps[Math.min(2, Z.l)][k]); } c.squash = 0.12; c.dirty = c.folded = true;
  }
  // a zone has given a step: what comes off it. (Nothing at the far end moves until the wheel gets there)
  function gave(c, Z, d, last, early) {
    const S = c.S, D = c.part, v = { x: d?.vx || 0, z: d?.vz || 0 }, end = Z.o.n === c.Z.length - 1; D.crack = 1; if (early) return mark(c, true); c.awake = true; if (Z.o.kind !== 'soft') c.dead = true;
    if (Z.o.kind === 'pillar' && Z.l === 1) for (const k of [0, 1]) { const s = k ? -1 : 1, i = shut(c, s); if (i >= 0 && !D.door[i]) D.door[i] = 0.1 + Math.random() * 0.16; if (Z.o.b > 0.2 && !(c.gone & (1 << (P.MIRL + k)))) { c.gone |= 1 << (P.MIRL + k); off(c, 'mirror', s, v, 2.4, 2); } }
    if (Z.o.kind === 'pillar' && last && Z.o.b > 0.2) { const s = Math.random() < 0.5 ? 1 : -1, i = shut(c, s); if (i >= 0 && !(c.gone & (1 << (i ? P.DOORR : P.DOORL))) && Math.random() < 0.7) { c.gone |= 1 << (i ? P.DOORR : P.DOORL); off(c, 'door', s, v, 3, 4); } spray(c, 'spring', 1, v, 4); }
    if (last) {
      S.wheels.forEach(([x, , z], i) => { if (z > Z.o.b || z <= Z.o.a || D.wheel[i] > 1) return; pop(c, i, v, 3); D.wheel[i] = 2; if (!S.big && i > 1 && Math.random() < 0.3) { D.wheel[i] = 3; off(c, 'wheel', Math.sign(x), { ...v, wz: z }, 3, 4); } });
      if (!Z.o.n) { D.lamp = [1, 1]; if (!(c.gone & (1 << P.BF))) { c.gone |= 1 << P.BF; off(c, 'bumper', 1, v, 2.4, 3); } if (!S.rv && !(c.gone & (1 << P.HOOD)) && Math.random() < 0.6) { c.gone |= 1 << P.HOOD; off(c, 'hood', 1, v, 5, 2); } D.hood = 0; c.steam = 24; }
      if (end && !(c.gone & (1 << P.BR))) { c.gone |= 1 << P.BR; off(c, 'bumper', -1, v, 2.4, 3); } spray(c, 'scrap', 2, v, 4);
    }
    mark(c, true);
  }
  // make it so. how = what did it: 'ram', 'over', 'shell', 'kart', 'car', 'ball'
  function wreck(c, n, at = {}, by = null, how = 'ram') {
    n = Math.min(3, n); if (n <= c.stage) return false; const was = c.stage, D = c.part, v = { x: at.vx || 0, z: at.vz || 0 }; c.stage = n; c.by = by; let s = 1, e = 1;
    // driven over: the zones have done the work already (crush.js), this only says so
    if (how === 'over') { if (n > 1) { c.done = true; if (c.drive || c.spot.traffic) c.haz = n < 3; } else D.crack = 1; if (n === 3) { D.glass = 1; c.haz = false; c.awake = true; c.steam = Math.min(c.steam, 6); spray(c, 'scrap', 2, v, 5); spray(c, 'shard', 4, v, 5); } mark(c, true); if (c.S.rv) camper(c, n, was, v, by); on.as(by, () => on.stage?.(c, n, how, at.v || 0)); return true; }
    if (at.x !== undefined) [s, e] = dent(c, at.x, at.z, how === 'kart' ? 0.24 : 0.3 + 0.14 * n); else { s = Math.random() < 0.5 ? 1 : -1; e = Math.random() < 0.7 ? 1 : -1; }
    const side = s > 0 ? 0 : 1, door = shut(c, s), near = side + (e > 0 ? 0 : 2);
    if (was < 1) { if (door >= 0) D.door[door] = 0.75 + Math.random() * 0.4; if (!(c.gone & (1 << (e > 0 ? P.BF : P.BR)))) D.bump[e > 0 ? 0 : 1] = s; D.lamp[side] = 1; D.crack = 1; if (n < 3) pop(c, near, v); if (n < 2) { spray(c, 'shard', 4, v, 3); if (Math.random() < 0.6) { c.gone |= 1 << (P.MIRL + side); off(c, 'mirror', s, v, 2.5, 2); } } }
    if (n >= 2 && was < 2) {
      D.glass = 1; D.hood = c.S.rv ? 0 : 1; D.lamp = [1, 1]; if (n < 3) { if (how === 'bend') sink(c, c.half, 0.12); else cave(c, at.x !== undefined ? local(c, at.x, at.z)[1] : 0, how === 'shell' ? 3 : 2); D.wheel[side] = 1; for (const [k, p] of [[0, P.BF], [1, P.BR]]) if (D.bump[k] && !(c.gone & (1 << p))) { c.gone |= 1 << p; off(c, 'bumper', k ? -1 : 1, v, 3, 2.5); break; } if (!D.bump[0] && !(c.gone & (1 << P.BF))) D.bump[0] = -s; const g = shut(c, -s); if (door >= 0 && Math.random() < 0.6) { c.gone |= 1 << (door ? P.DOORR : P.DOORL); off(c, 'door', s, v, 3.5, 3.5); } if (g >= 0 && !D.door[g] && Math.random() < 0.5) D.door[g] = 0.5; pop(c, side ? 0 : 1, v, 3); for (const k of [0, 1]) if (!(c.gone & (1 << (P.MIRL + k)))) { c.gone |= 1 << (P.MIRL + k); off(c, 'mirror', k ? -1 : 1, v, 3, 2); } spray(c, 'spring', 1, v); }
      spray(c, 'shard', n < 3 ? 9 : 6, v, 4.5); if (how !== 'shell') c.steam = 24; if (c.drive || c.spot.traffic) c.haz = n < 3;
    }
    if (n === 3) {
      sink(c, c.least, 0.15); for (const Z of c.Z) { Z.l = Z.o.holds.length; Z.given = true; } c.steam = Math.min(c.steam, 5); c.haz = false; c.awake = true;
      for (let i = 0; i < 4; i++) { pop(c, i, v, 3.6); D.wheel[i] = 2; } { const i = (Math.random() * 4) | 0, [x, , z] = c.S.wheels[i]; if (!c.S.big && Math.random() < 0.7) { D.wheel[i] = 3; off(c, 'wheel', Math.sign(x), { ...v, wz: z }, 3.4, 4.5); } }
      for (const [k, p, w, q] of [[0, P.BF, 'bumper', 1], [1, P.BR, 'bumper', -1], [0, P.MIRL, 'mirror', 1], [1, P.MIRR, 'mirror', -1]]) if (!(c.gone & (1 << p))) { c.gone |= 1 << p; off(c, w, q, v, 4, 3.5); } for (const [k, p, q] of [[0, P.DOORL, 1], [1, P.DOORR, -1]]) if (!(c.gone & (1 << p)) && shut(c, q) >= 0 && (D.door[k] || Math.random() < 0.4)) { c.gone |= 1 << p; off(c, 'door', q, v, 4.5, 4); } if (!c.S.rv && !(c.gone & (1 << P.HOOD)) && Math.random() < 0.75) { c.gone |= 1 << P.HOOD; off(c, 'hood', 1, v, 6, 2.5); } spray(c, 'spring', 2, v, 5); spray(c, 'scrap', 4, v, 5.5); spray(c, 'shard', 7, v, 6);
      if (c.S.bus || c.S.rv) c.dents.length = Math.min(c.dents.length, 2);
    }
    c.done = n >= 2; mark(c, true); if (c.S.rv) camper(c, n, was, v, by); on.as(by, () => on.stage?.(c, n, how, at.v || 0)); return true;
  }

  // ---------------------------------------------------------------- the RV
  // so many things out of it. where(i) = [across, up, along] in its own frame and which way they go
  function spill(c, ids, where, own = c) { ids.forEach((id, i) => { const [x, y, z, vx, vy, vz] = where(i); V.set(x, y, z).applyMatrix4(c.m); const paint = id === 'cap' ? ['#c0392b', '#c9a23a', '#3a72b0', '#4a8a52'][i % 4] : id === 'pawn' ? ['#b5302a', '#2f5a94', '#c9a030', '#3f7a48'][i % 4] : id === 'card' ? (i % 2 ? '#b5302a' : '#26262a') : id === 'mug' ? (i % 2 ? '#b5302a' : '#2f7d7a') : '#8e9294'; bits.spawn(id, V.x, V.y, V.z, (c.vx || 0) * 0.5 + vx * c.c + vz * c.s, vy, (c.vz || 0) * 0.5 - vx * c.s + vz * c.c, { paint, spin: 6, own }); }); }
  // that wall bursts open. s = which: 1 its left, -1 its right
  function burst(c, s, at = {}, by = null) {
    const k = s > 0 ? 0 : 1; if (!c.S.rv || c.burst[k] || c.stage > 1) return false; c.burst[k] = 1; const first = !c.burst[1 - k]; if (c.stage < 1) { c.stage = 1; const D = c.part; D.crack = 1; D.lamp[k] = 1; D.bump[(at.w || 0) < 0 ? 1 : 0] = s; pop(c, k + ((at.w || 0) < 0 ? 2 : 0), { x: 0, z: 0 }); } c.by = by;
    const n = few(18), ids = Array.from({ length: n }, (_, i) => PACKED[(c.packed + i) % PACKED.length]); c.packed += n; c.drip = 2.5; c.drips = first ? 14 : 20; for (let i = c.dents.length; i--;) if (c.dents[i].s === s) c.dents.splice(i, 1);
    spill(c, ids, (i) => [s * (c.S.HW + 0.35), 0.8 + Math.random() * 1.3, -3.2 + (i + 0.5) / n * 5.2, s * (3 + Math.random() * 5.5), 2.5 + Math.random() * 5, rnd(2.6)]); mark(c, true); on.as(by, () => on.burst?.(c, s)); return true;
  }
  // straight through the side of it. d = who, s = the side they came in by
  function through(c, d, s) {
    c.thru = { d, s, t: 0, sag: false }; c.through = true; if (c.stage < 2) c.stage = 2; c.done = true; c.by = d || null; const D = c.part; Object.assign(D, { glass: 1, crack: 0, lamp: [1, 1] }); c.haz = !!c.spot.traffic; c.drips = 0; c.steam = 12; const { HL, DU, NU } = c.S; c.goal.set(c.H);
    if (d) { for (let i = 0; i < NU; i++) { const w = Math.exp(-(((i * DU - HL + 0.3) / 1.7) ** 2)); for (let j = 0; j < NV; j++) c.goal[i * NV + j] = c.H[i * NV + j] + w * 1.05; } c.squash = 0.07; } else sagged(c); mark(c, true);
    const ids = SPILT.slice(0, few(SPILT.length)), n = ids.length, sp = d ? d.speed : 13; spill(c, ids, (i) => [-s * (c.S.HW + 0.4), 0.6 + Math.random() * 1.0, -0.3 + rnd(0.9), -s * (2 + sp * (0.15 + 0.62 * i / n)), 1.5 + Math.random() * 3, rnd(1.4)]); spray(c, 'shard', 6, { x: 0, z: 0 }, 5, 1.2); pop(c, 1, { x: 0, z: 0 }); on.as(d, () => on.through?.(c));
  }
  function sagged(c) { const { HL, DU, NU } = c.S; for (let i = 0; i < NU; i++) { const z = i * DU - HL + 0.3, w = clamp(1.28 - Math.abs(z) / 2.35); for (let j = 0; j < NV; j++) c.goal[i * NV + j] = Math.min(c.H[i * NV + j], lerp(c.S.REST[i] * (0.97 - 0.02 * j), 0.86 + 0.07 * ((i * 5 + j * 3) % 4), w * w * (3 - 2 * w) > 1 ? 1 : Math.max(0, w * w * (3 - 2 * w)))); } c.squash = 0.22; c.bendTo = 0.1; c.dirty = true; crush.sync(c, c.goal); }
  // squashed: what is soft comes out of the sides, and the cans go off
  function camper(c, n, was, v) { if (n < 2) return; if (n === 2 || was < 2) { const ids = ['mattress', 'pillow', 'pillow', 'cushion', 'mattress', 'pillow'].slice(0, few(6)); spill(c, ids, (i) => { const s = i % 2 ? 1 : -1; return [s * (c.S.HW + 0.45), 0.55, -2.8 + i * 1.05, s * 1.2, 0.6, 0]; }); const cans = Array.from({ length: few(9) }, () => 'can'); spill(c, cans, () => [rnd(0.8), 1.4, rnd(2.6), rnd(2.5), 5 + Math.random() * 4.5, rnd(2.5)]); c.fizz = 3.2; } if (n === 3) spill(c, ['gnome', 'plate', 'cupboard', 'splinter', 'splinter'], (i) => [rnd(1), 0.7, -2 + i, rnd(4), 4 + Math.random() * 3, rnd(3)]); }

  // ---------------------------------------------------------------- which cars the truck's wheels are up on: asked before every step of the driving
  function mount(d) {
    const me = d.guest ? 1 : 0;                                      // (jam: how long it has been jammed against something with this one leaning on it)
    for (const q of d.wheel) q.want = null;
    if (d.tank) { d.on1 = list.filter((c) => (d.x - c.x) ** 2 + (d.z - c.z) ** 2 < (c.S.HL + 6.5) ** 2 && c.hop < 0.4 && c.thru?.d !== d); for (const q of d.wheel) { q.car = null; for (const c of d.on1) if (c.top(q.x, q.z, 1.1) !== null) q.car = c; } return; }          // (it is on all of them it touches: tankdrive.js asks each how high it is)
    for (const c of list) {
      const dx = d.x - c.x, dz = d.z - c.z; const { HL, HW, step, big, reach } = c.S; if (dx * dx + dz * dz > reach) { c.jam[me] = 0; continue; } if (c.thru?.d === d) continue; const push = plow(c, d);
      const along = d.speed > 0.5 ? Math.abs((d.vx * c.s + d.vz * c.c) / d.speed) : 1;
      for (const q of d.wheel) {
        const ex = q.x - c.x, ez = q.z - c.z, u = ex * c.s + ez * c.c, v = ex * c.c - ez * c.s; if (Math.abs(u) > HL + RT + 0.1 || Math.abs(v) > HW + RT + 0.1) continue;
        const h = c.y + tall(c, clamp(u, -HL, HL), clamp(v, -HW, HW)), low = q.y + q.trav - RT; if (q.car !== c && push) continue; if (q.car === c || low > h - step || along > 0.7 || h - c.y < (big ? 0.95 : 0.6) || (c.stage > 1 && !big) || c.jam[me] > 0.12) q.want = c;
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
  // a wreck has nothing left to hold it: even the RV goes where it is pushed
  const weigh = (c) => (c.done && !c.spot.show ? Math.max(c.S.heavy, 0.85) : c.S.heavy);
  // one that is lying on a road, and a truck that comes up to it slowly: it does not climb on, it shoves it off the road (faster than this it goes over the top, as ever)
  // (and with PUT IT BACK's blade down it never climbs on to one, whatever state the car is in and however fast it goes)
  const plow = (c, d) => (!!d.blade && !c.spot.show) || c.done && !c.spot.show && !d.tank && d.speed < (c.S.big ? 11 : 8.5) && !c.hop && !!on.road?.(c.x, c.z);
  function shoved(c, nx, nz, px, pz, v) { v *= weigh(c); const rx = px - c.x, rz = pz - c.z; c.vx += nx * v; c.vz += nz * v; c.w = clamp(c.w + (rz * nx - rx * nz) * v * 0.42, -3.4, 3.4); c.tipV += clamp((nx * c.c - nz * c.s) * -v * 0.35, -1.6, 1.6); c.awake = true; }
  const CONTACT = [[AX, AZ, RT], [-AX, AZ, RT], [AX, -AZ, RT], [-AX, -AZ, RT], [0, AZ, 0.75], [0, -AZ, 0.75]];
  // rammed, at so many metres a second, there. true = it is not in the way any more
  function ram(c, d, v, px, pz, nx, nz) {
    const fresh = clock - c.met > 0.3; c.met = clock; if (!fresh || v < 2.8) return false; const at = { x: px, z: pz, vx: d.vx, vz: d.vz, v }, [u, w] = local(c, px, pz), side = Math.abs(u) / c.S.HW > Math.abs(w) / c.S.HL;
    if (c.S.rv && side && c.stage < 2) { const s = Math.sign(u) || 1, into = Math.abs(d.vx * c.c - d.vz * c.s); if (into > (d.tank ? 6.5 : 10) && Math.abs(w + 0.3) < 2.7) { const e = clamp(w + 0.3, -2.7, 2.7) * 0.7; c.x += c.s * e; c.z += c.c * e; through(c, d, s); d.vx *= 0.76; d.vz *= 0.76; return true; } if (v > 4.6 && burst(c, s, { w }, d)) return false; }
    if (d.tank) { if (c.stage < 1) wreck(c, 1, at, d); else if (c.stage < 3) dent(c, px, pz, 0.3); return false; }          // (it does not squash it by running into it: it climbs on, and then it does)
    c.knocks += c.S.bus ? (v > 13 ? 0.7 : 0.5) : v > 7.5 ? 2 : 1; if (c.S.rv && c.knocks > 2 && c.stage === 1 && v > 6) { wreck(c, 2, at, d); return false; }
    if (c.stage < 2 && c.knocks >= 2) wreck(c, 2, at, d); else if (c.stage < 1) wreck(c, 1, at, d); else if (c.stage === 1) dent(c, px, pz, 0.34); return false;
  }

  // and after it: metal goes down under the wheels, or the car goes sideways
  function step(d, dt) {
    if (!d.guest) clock += dt; const sy = Math.sin(d.yaw), cy = Math.cos(d.yaw);
    for (const c of list) {
      const far2 = (d.x - c.x) ** 2 + (d.z - c.z) ** 2, { HL, HW, DU, reach, big, NU } = c.S;
      if (d.tank && c.rode && far2 > (HL + 6.5) ** 2) c.rode = false; if (far2 > (d.tank ? (HL + 6.5) ** 2 : reach)) continue;
      // on its way through the RV: the roof comes down behind it
      if (c.thru?.d === d) { const h = c.thru; h.t += dt; const u = local(c, d.x, d.z)[0] * -h.s, L = d.tank ? 5.2 : 2.9; if (!h.sag && (u > HW + L * 0.55 || h.t > 1.6)) { h.sag = true; sagged(c); on.as(d, () => on.crunch?.(1, c.x, c.y + 1, c.z)); } if (u > HW + L + 0.3 || h.t > 2.4 || Math.abs(u) > HW + L + 2) { if (!h.sag) sagged(c); c.thru = null; } continue; }
      if (d.tank) tread(d, c, dt, sy, cy); else if (d.big) {
        const up = d.wheel.filter((q) => q.car === c); if (up.length) { if (big && c.stage < 1) wreck(c, 1, { vx: d.vx, vz: d.vz }, d, 'over'); crush.roll(d, c, dt * (rideOf(d).crush ?? 1), up, sy, cy); }
        const push = !up.length && plow(c, d); if (!up.length) for (const [lx, lz, r] of CONTACT) {
          if (d.y + Math.sin(d.pitch) * lz > c.y + tall(c, 0, 0) - (push ? -0.3 : 0.4)) continue; const x = d.x + cy * lx + sy * lz, z = d.z - sy * lx + cy * lz, q = inside(c, x, z, r); if (!q) continue;
          const wx = c.vx + (q.pz - c.z) * c.w, wz = c.vz - (q.px - c.x) * c.w, rel = (wx - d.vx) * q.nx + (wz - d.vz) * q.nz;           // (n points from the car to the truck)
          if (ram(c, d, rel, q.px, q.pz, q.nx, q.nz)) break; c.x -= q.nx * q.depth; c.z -= q.nz * q.depth; if (rel > 0) { shoved(c, -q.nx, -q.nz, q.px, q.pz, rel * 0.96); if (push && rel > 0.02) { const a = (c.x - d.x) * cy - (c.z - d.z) * sy < 0 ? -1 : 1, k = (Math.min(6, 2 + d.speed) * a - (c.vx * cy - c.vz * sy)) * Math.min(1, dt * 30); c.vx += cy * k; c.vz -= sy * k; }          // (like a plow: off to the side it is already on)
            const back = rel * 0.13 / weigh(c) / (rideOf(d).weight ?? rideOf(d).lbs / 10000); d.vx += q.nx * back; d.vz += q.nz * back; if (rel > 1.2 && c.cool <= 0) { c.cool = 0.25; on.shove?.(rel, q.px, c.y + 0.6, q.pz); } } c.awake = true; c.by = d;
        }
      } else for (const o of [0.55, -0.55]) {
        const x = d.x + sy * o, z = d.z + cy * o, q = inside(c, x, z, 0.5); if (!q || d.y > c.y + tall(c, 0, 0) - (c.spot.show ? 0.6 : 0.15)) continue;          // (the stadium's jumps: a kart that skims the roofs gets over)
        d.x += q.nx * q.depth; d.z += q.nz * q.depth; const vn = (d.vx - c.vx) * q.nx + (d.vz - c.vz) * q.nz;
        if (vn < 0) { const hard = vn < -5, k = hard ? 1.55 : 1.3; d.vx -= k * vn * q.nx; d.vz -= k * vn * q.nz; d.vx *= 0.95; d.vz *= 0.95; d.w += clamp((cy * q.nx - sy * q.nz) * -o * -vn * 0.7, -3, 3); shoved(c, -q.nx, -q.nz, q.px, q.pz, -vn * 0.07); c.by = d; if (hard && c.stage < 1) wreck(c, 1, { x: q.px, z: q.pz, vx: 0, vz: 0, v: -vn }, d, 'kart'); if (vn < -0.8) on.kart?.(-vn, q.px, q.pz); }
      }
    }
  }
  // the tank: it climbs what stands up to it, and what stands up to it goes down a zone at a time
  function tread(d, c, dt, sy, cy) {
    if (c.hop > 0.5) return; const { big } = c.S, v = d.vx * sy + d.vz * cy, dx = c.x - d.x, dz = c.z - d.z, front = dx * sy + dz * cy, across = dx * cy - dz * sy; let in1 = -9, qx = 0, qz = 0;
    // how far in under it the nearest bit of the car is
    for (const lx of [-1.9, 0, 1.9]) for (const lz of [4.75, 2, -1, -4.75]) { const q = inside(c, d.x + cy * lx + sy * lz, d.z - sy * lx + cy * lz, 0.45); if (q && q.depth > in1) { in1 = q.depth; qx = q.px; qz = q.pz; } } if (in1 < 0) return; c.by = d;
    if (!c.rode && Math.abs(v) > 3 && v * front > 0) { c.rode = true; if (ram(c, d, Math.abs(v), qx, qz, 0, 0)) return; if (!c.drive || c.stage > 1) { const e = Math.sign(front) * 4.9, l = clamp(across, -2.3, 2.3); shoved(c, sy * Math.sign(v), cy * Math.sign(v), d.x + sy * e + cy * l, d.z + cy * e - sy * l, Math.abs(v) * 0.22); on.shove?.(Math.min(9, Math.abs(v)), c.x, c.y + 0.6, c.z); } } c.rode = true;
    if (c.S.rv && c.stage < 1 && in1 < 0.6) return; const fell = crush.tread(d, c, dt); if (fell > 0 && c.bendTo) c.bendTo = 0; if (big && fell > 0 && c.stage < 1) wreck(c, 1, { vx: d.vx, vz: d.vz }, d, 'over');
  }
  // a shell went off. hit = the car it hit, if it was one
  function blast(x, y, z, R, nx, nz, hit, by) {
    for (const c of list) {
      if (Math.abs(c.x - x) > R + 7 || Math.abs(c.z - z) > R + 7) continue; const q = c === hit ? null : inside(c, x, z, R + 1.2); if (c !== hit && (!q || Math.abs(y - c.y) > R + 2)) continue; const f = c === hit ? 1 : clamp(q.depth / (R + 1.2)), big = c.S.big, m = big ? 0.32 : 1; let ux = c.x - x + nx * (c === hit ? 2.5 : 1), uz = c.z - z + nz * (c === hit ? 2.5 : 1); const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
      c.by = by; c.awake = true; c.vx += ux * (2 + 7 * f) * m; c.vz += uz * (2 + 7 * f) * m; c.w = clamp(c.w + rnd(2.5) * f * m, -4, 4); c.hopV = Math.max(c.hopV, (1.5 + 7 * f) * m); const at = { x, z, vx: ux * 5, vz: uz * 5 };
      if (c.spot.pg === 'bus') { struck(c, f, at, nx, nz, by); continue; }
      if (f > 0.42) { if (!big && c.stage < 3) { const T1 = 2 * c.hopV / 13, side = -(Math.sign(ux * c.c - uz * c.s) || 1), now = Math.round(c.flip / Math.PI); c.over = (now + side * (now % 2 ? 2 : c.hopV > 7.5 ? 3 : 1)) * Math.PI; c.flipV = (c.over - c.flip) / T1; } if (c.S.rv && c.stage < 2) burst(c, Math.sign(local(c, x, z)[0]) || 1, {}, by); if (!wreck(c, 2, at, by, 'shell')) on.as(by, () => on.crunch?.(clamp(0.4 + f), c.x, c.y + 0.8, c.z)); light(c); } else if (f > 0.12) { c.knocks++; if (c.stage < 1) wreck(c, 1, at, by, 'shell'); else if (c.knocks >= 3) wreck(c, 2, at, by, 'shell'); }
    }
  }
  // the proving grounds' bus: two shells dent it, the third breaks its back
  function struck(c, f, at, nx, nz, by) {
    c.hopV = Math.min(c.hopV, 1.6); c.vx *= 0.35; c.vz *= 0.35; c.w *= 0.3; if (f < 0.6 || c.stage > 1) return; c.shells++; if (c.stage < 1) wreck(c, 1, at, by, 'shell'); else dent(c, at.x, at.z, 0.5); spray(c, 'scrap', 5, { x: nx * 8, z: nz * 8 }, 5, 1); if (!c.part.glass) { c.part.glass = 1; mark(c, true); spray(c, 'shard', 8, { x: nx * 5, z: nz * 5 }, 5, 1.2); on.glass?.(c.x, c.y + 1.6, c.z, nx * 4, nz * 4); } on.as(by, () => on.crunch?.(1, c.x, c.y + 1, c.z)); if (c.shells < 3) return;
    c.H.forEach((h, k) => { c.goal[k] = Math.min(h, lerp(c.half[k], h, clamp(Math.abs(((k / NV) | 0) * c.S.DU - c.S.HL) / 2.6))); }); c.bendTo = 0.34; wreck(c, 2, at, by, 'bend'); c.H.forEach((h, k) => { c.goal[k] = Math.min(h, lerp(c.half[k], h, clamp(Math.abs(((k / NV) | 0) * c.S.DU - c.S.HL) / 2.6))); }); crush.sync(c, c.goal); light(c);
  }
  function light(c) { c.burn = 30; if (c.char) return; c.char = true; mark(c, true); }
  // a bullet. true = that was the one that did it
  function shot(c, x, y, z, by) { c.shots++; c.by = by; if (c.shots === 14) wreck(c, 1, { x, z, vx: 0, vz: 0 }, by, 'shell'); if (c.shots < 45 || c.char || c.spot.pg) return false; blast(c.x, c.y + 0.4, c.z, 1.6, 0, 0, c, by); return true; }
  const burning = (dt, fn) => { for (const c of list) if (c.burn > 0) { c.burn -= dt; if (c.vis) fn(c.x, c.y + c.hop + tall(c, 0, 0) * 0.75, c.z, clamp((c.burn - 6) / 16), c.S.big ? 1.6 : 0.8); } };
  // thrown up and rolling: until it comes down on its wheels or its roof
  function tumble(c, dt) {
    c.hopV -= 13 * dt; c.hop += c.hopV * dt; c.flip += c.flipV * dt; if (c.hop > 0) return; c.hop = 0; const v = -c.hopV; if (c.fly) { c.fly = false; c.vx *= 0.7; c.vz *= 0.7; wreck(c, v > 11 && !c.S.big ? 3 : 2, { vx: c.vx, vz: c.vz }, c.by, 'car'); on.dropped?.(c, v); } if (v > 1.5) on.as(c.by, () => on.crunch?.(clamp(v / 9), c.x, c.y + 0.5, c.z)); c.hopV = v > 2.4 ? v * 0.24 : 0;
    const to = c.over || Math.round((c.flip + c.flipV * 0.16) / Math.PI) * Math.PI, off = to - c.flip; c.flipV *= c.over ? 0.12 : 1; if (!c.hopV) { c.flipV += (off * 38 - c.flipV * 5) * dt; if (Math.abs(off) < 0.05 && Math.abs(c.flipV) < 0.4) { c.flip = Math.abs(Math.round(to / Math.PI)) % 2 ? Math.PI : 0; c.flipV = c.over = 0; } else if (c.over) c.flip += off * Math.min(1, dt * 9); } else c.flipV *= 0.75;
  }
  // once a step, when everybody has had their go: the cars that are moving. all = whoever is driving about
  function settle(dt, all) {
    for (const c of list) {
      if (c.z < -9000) continue;
      // on top of the heap: down it comes as soon as something underneath it gives
      if (c.up && (c.awake || c.stage > 0 || list.some((b) => b !== c && !b.up && Math.abs(b.x - c.x) < 3 && Math.abs(b.z - c.z) < 4 && (b.awake || b.stage > 0)))) { c.hop = c.up; c.hopV = 0; c.flipV = Math.random() < 0.5 ? 1.2 : -1.2; c.up = 0; c.awake = true; turn(c); show(c); }
      const { HL, HW, reach } = c.S, crunch = (...a) => on.as(c.by || all[0], () => on.crunch(...a)); c.cool -= dt; if (c.squash > 0) { const k = Math.min(1, dt / c.squash); c.squash = Math.max(0, c.squash - dt); for (let i = 0; i < c.H.length; i++) c.H[i] += Math.min(0, c.goal[i] - c.H[i]) * k; crush.drape(c); crush.panes(c, c.by); mark(c); if (c.flip || c.hop) show(c); } if (c.carry) continue; if (c.bend !== c.bendTo) { c.bend = c.bendTo > c.bend ? Math.min(c.bendTo, c.bend + dt * 0.9) : Math.max(c.bendTo, c.bend - dt * 1.4); mark(c); } if (!c.awake) continue;
      // sliding, scraping to a stop, against walls and each other
      const v = Math.hypot(c.vx, c.vz), slow = c.fly && c.hop > 0.1 ? 0 : Math.min(1, (c.spot.show || c.stage > 2 ? 11 : 6.5) * dt / (v || 1)), high = c.hop > 2.6; c.vx -= c.vx * slow; c.vz -= c.vz * slow; c.w -= Math.sign(c.w) * Math.min(Math.abs(c.w), 4.2 * dt); c.x += c.vx * dt; c.z += c.vz * dt; c.yaw += c.w * dt; turn(c); let stuck = false; if (c.hop > 0 || c.hopV || c.flipV) tumble(c, dt);
      if (!high) for (const u of [HL * 0.61, -HL * 0.61]) { const x = c.x + c.s * u, z = c.z + c.c * u; for (const h of collide(x, z, HW, hits)) { if (h.c?.soft || (h.c?.type === 'circle' && h.c.r < 0.3)) continue; c.x += h.nx * h.depth; c.z += h.nz * h.depth; stuck = true; const vn = c.vx * h.nx + c.vz * h.nz; if (vn < 0) { c.vx -= 1.2 * vn * h.nx; c.vz -= 1.2 * vn * h.nz; if (vn < -2) crunch(clamp(-vn / 12), x, c.y + 0.5, z); if (vn < -6 && c.stage < 1) wreck(c, 1, { x: x - h.nx, z: z - h.nz }, c.by, 'car'); } } }
      if (!high) for (const b of list) if (b !== c && !b.carry && (b.hop || 0) < 2.6 && (b.x - c.x) ** 2 + (b.z - c.z) ** 2 < (HL + b.S.HL + 1.2) ** 2) for (const u of [HL * 0.61, 0, -HL * 0.61]) { const q = inside(b, c.x + c.s * u, c.z + c.c * u, HW); if (!q) continue; stuck = true; c.x += q.nx * q.depth * 0.55; c.z += q.nz * q.depth * 0.55; b.x -= q.nx * q.depth * 0.45; b.z -= q.nz * q.depth * 0.45; const vn = (c.vx - b.vx) * q.nx + (c.vz - b.vz) * q.nz; b.awake = true; if (vn < 0) { c.vx -= 0.6 * vn * q.nx; c.vz -= 0.6 * vn * q.nz; shoved(b, -q.nx, -q.nz, q.px, q.pz, -vn * 0.6); if (vn < -2) crunch(clamp(-vn / 12), q.px, c.y + 0.5, q.pz); if (vn < -5.5) for (const o of [b, c]) if (o.stage < 1) wreck(o, 1, { x: q.px, z: q.pz, vx: c.vx, vz: c.vz }, c.by, 'car'); } }
      if (!high) for (const d of all) if (d.big && !d.tank && c.thru?.d !== d && (d.x - c.x) ** 2 + (d.z - c.z) ** 2 < reach && !d.wheel.some((q) => q.car === c)) { const me = d.guest ? 1 : 0, sy = Math.sin(d.yaw), cy = Math.cos(d.yaw); let deep = 0; for (const [lx, lz, r] of CONTACT) { const q = inside(c, d.x + cy * lx + sy * lz, d.z - sy * lx + cy * lz, r); if (q && q.depth > deep) deep = q.depth; } if (stuck && deep > 0.05) { c.jam[me] += dt; const n = Math.hypot(d.x - c.x, d.z - c.z) || 1; if (c.jam[me] < 0.12) { d.x += (d.x - c.x) / n * deep * 0.5; d.z += (d.z - c.z) / n * deep * 0.5; } } else c.jam[me] = Math.max(0, c.jam[me] - dt * 0.5); }
      c.tipV += (-90 * c.tip - 6 * c.tipV) * dt; c.tip = clamp(c.tip + c.tipV * dt, -0.3, 0.3); stand(c); show(c);
      if (v > 2 && Math.random() < dt * v * 3) on.dust?.(c.x, c.y, c.z, c.vx, c.vz);
      if (v < 0.05 && Math.abs(c.w) < 0.05 && Math.abs(c.tip) < 0.004 && Math.abs(c.tipV) < 0.05 && !c.hop && !c.hopV && !c.flipV && !(c.squash > 0)) { c.vx = c.vz = c.w = c.tip = 0; c.awake = false; show(c); }
    }
  }
  // what has ended up on a road goes back where it belongs, once you are far off and looking somewhere else
  let swept = 0;
  function sweep(dt, d, seen) {
    if ((swept += dt) < 0.7) return; swept = 0; for (const c of list) { if (c.drive || c.carry || c.hop || c.awake || c.spot.traffic || c.spot.show || c.z < -9000 || !(c.stage || c.dirty || Math.hypot(c.x - c.spot.x, c.z - c.spot.z) > 0.5)) continue; const hid = (x, z) => { const l = Math.hypot(x - d.x, z - d.z); return l > 110 && (l > 220 || !seen(x, z, 220)); }; if (hid(c.x, c.z) && on.road?.(c.x, c.z) && (c.spot.spare || hid(c.spot.x, c.spot.z))) mend(c); }
  }
  // ---- the tornado (storm.js): held up in the air there, turned so; let go of; and rolled over where it stands
  function fly(c, x, z, hop, yaw, flip) { c.x = x; c.z = z; c.hop = hop; c.yaw = yaw; c.flip = flip; c.vx = c.vz = c.w = c.hopV = c.flipV = 0; c.awake = true; turn(c); stand(c); show(c); }
  // back to its own place through the air, over and over, and on its wheels (putback.js)
  const homing = []; function gohome(c, wait = 0) { if (c.drive || c.carry || homing.some((h) => h.c === c)) return false; homing.push({ c, t: -wait, x: c.x, z: c.z, hop: c.hop || 0, yaw: c.yaw, flip: c.flip || 0, turn: Math.random() < 0.5 ? 1 : -1, over: Math.random() < 0.6 ? 1 : 0 }); c.carry = homing; return true; }
  function homeward(dt) { for (let i = homing.length; i--;) { const h = homing[i], c = h.c; if (c.carry !== homing) { homing.splice(i, 1); continue; } h.t += dt / 0.85; if (h.t < 0) continue; const k = Math.min(1, h.t), e = k * k * (3 - 2 * k), far = Math.hypot(h.x - c.spot.x, h.z - c.spot.z), dy = Math.atan2(Math.sin(c.spot.yaw - h.yaw), Math.cos(c.spot.yaw - h.yaw)); if (k >= 1) { homing.splice(i, 1); mend(c); on.home?.(c); continue; } fly(c, h.x + (c.spot.x - h.x) * e, h.z + (c.spot.z - h.z) * e, h.hop * (1 - e) + Math.sin(k * Math.PI) * (2.2 + Math.min(7, far * 0.16)), h.yaw + dy * e + h.turn * 6.2832 * e * (1 - h.over), h.flip * (1 - e) + h.turn * 6.2832 * e * h.over); c.carry = homing; } return homing.length; }
  const astray = (c) => !c.drive && !c.spot.traffic && !c.spot.spare && c.z > -9000 && !!(c.stage || c.dirty || c.dead || c.shells || c.shots || c.flip || Math.hypot(c.x - c.spot.x, c.z - c.spot.z) > 0.06);
  function land(c, secs, turns) { const now = Math.round(c.flip / Math.PI); c.over = (now + turns) * Math.PI; if (Math.abs(c.over) < 0.01) c.over = Math.PI * 2; c.flipV = (c.over - c.flip) / Math.max(0.3, secs); }
  function throwOut(c, vx, vy, vz, secs, by) { Object.assign(c, { vx, vz, hopV: vy, fly: true, awake: true, by, w: rnd(2) }); land(c, secs, Math.random() < 0.5 ? 1 : 2); }
  function roll(c, up, side, by) { if (c.hop || c.flipV) return; c.by = by; c.awake = true; c.hopV = up; land(c, 2 * up / 13, side * (c.S.big ? 1 : Math.random() < 0.5 ? 1 : 2)); if (c.stage < 2) wreck(c, c.stage + 1, {}, by, 'car'); }
  // hail: a crack across the windshield, a dimple in the roof
  function hail(c) { if (!c.part.crack && c.stage < 2) { c.part.crack = 1; mark(c, true); return true; } let some = false; for (let i = 0; i < 2; i++) { const k = ((Math.random() * NU0(c)) | 0) * NV + ((Math.random() * NV) | 0), to = Math.max(c.least[k], c.S.REST[(k / NV) | 0] - 0.16, c.H[k] - 0.035); if (to < c.H[k]) { c.H[k] = to; c.goal[k] = Math.min(c.goal[k], to); some = true; } } if (some) mark(c); return false; }
  const NU0 = (c) => c.S.NU;
  // something else has come down on one (rollers.js): dent it there
  function press(c, x, z, r, by) { const { HL, HW, DU, NU, roof } = c.S; let fell = 0, sum = 0, n = 0; for (let k = 0; k < NU * NV; k++) { const i = (k / NV) | 0, u = i * DU - HL, v = (k % NV) * HW - HW, l = Math.hypot(c.x + c.s * u + c.c * v - x, c.z + c.c * u - c.s * v - z); if (l < r + 0.6) { const to = Math.max(c.least[k], c.H[k] - by * clamp(1.4 - l / (r + 0.6))); if (to < c.H[k]) { fell += c.H[k] - to; c.H[k] = to; } } if (c.S.REST[i] > roof - 0.05) { sum += c.H[k]; n++; } } if (fell > 0.05) { mark(c); crush.sync(c); crush.panes(c, c.by); if (by > 0.2) wreck(c, sum / n < roof * 0.38 ? 3 : sum / n < roof * 0.68 ? 2 : 1, {}, c.by, 'ball'); } return fell; }

  // ---------------------------------------------------------------- once a frame: doors that flap, steam, blinkers, what falls out of the RV
  const LOOSE = [P.DOORL, P.DOORR, P.W, P.W + 1, P.W + 2, P.W + 3, P.CAP, P.CAP + 1, P.CAP + 2, P.CAP + 3, P.CLOTH, P.BIKE];
  function update(dt, d, cars) {
    for (const c of list) {
      // the burst RV loses its things whether you are looking at it or not
      if (c.drips > 0 && c.drive && Math.hypot(c.x - d.x, c.z - d.z) < 130 && Math.abs(c.t?.v || 0) > 1 && (c.drip -= dt) <= 0) { c.drip = 1.8 + Math.random() * 2.2; c.drips--; const s = c.burst[0] ? 1 : -1; spill(c, [PACKED[c.packed++ % PACKED.length]], () => [s * (c.S.HW + 0.2), 0.95, -3.1, s * 1.4, 1.2, -1]); on.drop?.(c); }
      if (!c.stage || !c.vis) continue; const D = c.part; if (c.steam > 0) { c.steam -= dt; c.puff = (c.puff || 0) - dt; if (c.puff <= 0 && !c.char) { c.puff = 0.13 + Math.random() * 0.12; const h = tall(c, c.S.HL * 0.7, 0); V.set(rnd(0.4), c.flip ? 0.4 : h + 0.15, c.S.rv ? c.S.HL * 0.86 : lerp(c.S.z1, c.S.HL, 0.5)).applyMatrix4(c.m); on.steam?.(V.x, V.y, V.z, clamp(c.steam / 6)); } } if (c.fizz > 0) { c.fizz -= dt; if (Math.random() < dt * 26) { V.set(rnd(1), tall(c, 0, 0) + 0.2, rnd(2.8)).applyMatrix4(c.m); on.fizz?.(V.x, V.y, V.z); } }
      if (c.haz && c.near) { const b = (clock * 1.5) % 1 < 0.5; if (b !== c.lit) { c.lit = b; dye(c, c.near, b); } }
      if (c.drive) { c.flap += dt * clamp(Math.abs(c.t?.v || 0) / 4, 0.3, 1.4); for (const k of [0, 1]) if (D.door[k]) D.door[k] = 0.62 + 0.5 * Math.sin(c.flap * 7.5 + k * 2) * Math.sin(c.flap * 3.1); if (c.near?.mesh.visible && !c.near.dirty) fold(c, c.near, LOOSE); } else if ((c.burst[0] || c.burst[1]) && c.near?.mesh.visible && !c.near.dirty) { c.flap += dt * 0.25; fold(c, c.near, [P.CLOTH]); }
    }
    bits.update(dt, cars);
  }
  // ---------------------------------------------------------------- drawing: the whole ones all together, near ones in full; the broken ones each by itself, folded as they come up
  const frus = new THREE.Frustum(), VP = new THREE.Matrix4(), ball = new THREE.Sphere(); let NEAR = phone ? 24 : 40, odd = false;
  function draw(d, far, cam) {
    if (cam) { cam.updateMatrixWorld(); frus.setFromProjectionMatrix(VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); } for (const id of NAMES) for (const m of KIND[id].inst) m.count = 0; let work = phone ? 1 : 2; const want = [];
    for (const c of list) {
      const q = Math.hypot(c.x - d.x, c.z - d.z), S = c.S; ball.center.set(c.x, c.y + 1, c.z); ball.radius = S.HL + 3; c.vis = q < far + (S.big ? 20 : 0) && (!cam || frus.intersectsSphere(ball)); if (!c.vis) { if (c.near) c.near.mesh.visible = false; if (c.afar) c.afar.mesh.visible = false; continue; } if (c.spot.own) continue; const close = q < NEAR * (S.big ? 1.5 : 1);          // (own: somebody else draws that one)
      if (c.folded) { const k = close || (c.near && !c.near.dirty && q < NEAR * 1.25) ? 'near' : 'afar', o = k === 'near' ? c.afar : c.near, b = (c[k] ||= body(c, k === 'near' ? 'wreck' : 'lo')); if (b.dirty) want.push([c.squash > 0 ? q - 30 : q, c, b]); if (b.ready) { b.mesh.visible = true; if (o) o.mesh.visible = false; continue; } if (o?.ready) { o.mesh.visible = true; continue; } }
      const m = KIND[c.spot.type].inst[close ? 0 : 1], i = m.count++, a = m.geometry.attributes.iPaint.array; c.m.toArray(m.instanceMatrix.array, i * 16); a[i * 4] = c.C.r; a[i * 4 + 1] = c.C.g; a[i * 4 + 2] = c.C.b; a[i * 4 + 3] = c.spin;
    }
    want.sort((a, b) => a[0] - b[0]); odd = !odd; for (const [, c, b] of want) { if (phone && odd && b.ready && c.S.big) continue; if (work-- <= 0) break; fold(c, b); if (!b.dyed) { dye(c, b); b.dyed = true; } b.dirty = false; if (!b.ready) { b.ready = true; } c.dirty = false; }
    for (const id of NAMES) for (const m of KIND[id].inst) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.iPaint.needsUpdate = true; } }
  }
  const crush = buildCrush({ T, on, tall, local, mark, gave, staged(c, n, d) { if (n > c.stage) wreck(c, n, { vx: d?.vx || 0, vz: d?.vz || 0, v: Math.hypot(d?.vx || 0, d?.vz || 0) }, d, 'over'); } });
  restore();
  // ---------------------------------------------------------------- for the panel, and for looking at: set one to a stage, just like that
  function set(c, n, s = 1) { const { x, z, yaw } = c, p = { drive: c.drive }; mend(c); Object.assign(c, { x, z, yaw }, p); turn(c); stand(c); show(c); const at = { x: c.x + c.c * s * c.S.HW + c.s * 0.5, z: c.z - c.s * s * c.S.HW + c.c * 0.5, vx: 0, vz: 0 }; if (n > 0) wreck(c, n, at, null, 'set'); if (n > 1 && c.squash) { c.H.set(c.goal); c.squash = 0; } mark(c, true); }
  // while the page loads: one flat car and its pieces, so the first crash of the day does not wait for the graphics card. Gives back the broom
  function warm(d) { const say = on.stage, c = spawn('sedan', d, 7); on.stage = () => {}; set(c, 3); on.stage = say; for (let i = 0; i < 4; i++) draw(d, 99); bits.update(0.01, []); return () => { mend(c); bits.clear(); for (const b of [c.near, c.afar]) if (b) b.mesh.visible = false; }; }
  const nearest = (d, f = () => true) => list.filter((c) => c.z > -9000 && f(c)).sort((a, b) => (a.x - d.x) ** 2 + (a.z - d.z) ** 2 - (b.x - d.x) ** 2 - (b.z - d.z) ** 2)[0];
  // nose = facing you, lined up to be driven over from the front
  function spawn(type, d, off = 10, nose = false) { const c = list.find((q) => q.spot.spare && q.spot.type === type); mend(c); c.x = d.x + Math.sin(d.yaw) * off; c.z = d.z + Math.cos(d.yaw) * off; c.yaw = d.yaw + (nose ? Math.PI : Math.PI / 2); turn(c); stand(c); show(c); return c; }
  return { list, bits, on, sweep, blast, shot, burning, light, high: (c) => tall(c, 0, 0), mend, pose, mount, step, settle, draw, update, restore, inside, dent, shoved, press, fly, tumble: gohome, homeward, astray, throwOut, roll, hail, wreck, burst, through, set, warm, nearest, spawn, KIND };
}
