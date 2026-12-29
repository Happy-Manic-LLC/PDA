// Go-kart test: everything that has come off a car and has a life of its own: doors, hoods, bumpers, wheels, hubcaps, mirrors, glass,
// springs, and what was packed in the RV (rvstuff.js). Never more than CAP of them: a new one takes the place of the oldest.
// One draw call for the lot. Wheels and hubcaps roll away, wobble and fall over; cans roll; the gnome lands on its feet.
import * as THREE from 'three';
import { TYPES, NAMES, PART, FLAG, Skin, carSkin, carMaterial } from './carshapes.js';
import { STUFF } from './rvstuff.js';
import { collide, heightAt } from './world.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, UP = new THREE.Vector3(0, 1, 0);
export function buildCarBits(scene, { phone = false, on = {} }) {
  const CAP = phone ? 30 : 80, N = CAP + 8, kinds = {}, list = [], hits = []; let clock = 0;
  // ---- the shapes: the parts are cut out of the cars' own skins
  const cut = (B, part) => { const o = new Skin(null), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < B.k.length; i++) { if (B.g[i] !== part || (B.f[i] !== FLAG.NONE && B.f[i] !== FLAG.GLASS)) continue; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], B.p[i * 3 + k]); hi[k] = Math.max(hi[k], B.p[i * 3 + k]); } } const c = lo.map((v, k) => (v + hi[k]) / 2); for (let i = 0; i < B.k.length; i++) if (B.g[i] === part && (B.f[i] === FLAG.NONE || B.f[i] === FLAG.GLASS)) o.v([B.p[i * 3] - c[0], B.p[i * 3 + 1] - c[1], B.p[i * 3 + 2] - c[2]], B.k[i] === '#17191b' ? '#141517' : B.k[i], 0, 0); return { o, half: hi.map((v, k) => (v - lo[k]) / 2), c }; };
  const add = (id, B, half, o) => { const thin = half.indexOf(Math.min(...half)); kinds[id] = { id, geo: B.bake(true), half, thin, r: Math.max(0.05, Math.hypot(...half) * 0.62), ...o }; };
  for (const id of NAMES) { const B = carSkin(id, { step: phone ? 0.6 : 0.42 }), door = id === 'bus' || id === 'rv' ? PART.DOORR : PART.DOORL; for (const [n, p, o] of [['door', door, { how: 'flat', snd: 'metal' }], ['hood', PART.HOOD, { how: 'flat', snd: 'metal' }], ['bumper', PART.BF, { how: 'flat', snd: 'metal' }], ['wheel', PART.W, { how: 'wheel', snd: 'tyre' }], ['hubcap', PART.CAP, { how: 'wheel', snd: 'tin', hub: true }], ['mirror', PART.MIRL, { how: 'flat', small: true, snd: 'tin' }]]) { if (n === 'hood' && id === 'rv') continue; const q = cut(B, p); if (!q.o.k.length) continue; add(`${n}:${id}`, q.o, q.half, { ...o, from: q.c, R: n === 'wheel' ? TYPES[id].wr : n === 'hubcap' ? q.half[1] : 0 }); } }
  for (const [id, q] of Object.entries(STUFF)) { const B = new Skin(null); q.make(B); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < B.p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], B.p[i]); hi[i % 3] = Math.max(hi[i % 3], B.p[i]); } add(id, B, hi.map((v, k) => (v - lo[k]) / 2), { ...q, low: -lo[1] }); }
  let verts = 0; for (const k of Object.values(kinds)) verts += k.geo.attributes.position.count;
  const mesh = new THREE.BatchedMesh(N, verts, 0, carMaterial(true)); mesh.sortObjects = false; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  for (const k of Object.values(kinds)) { k.gid = mesh.addGeometry(k.geo); k.geo.dispose(); delete k.geo; }
  const first = kinds.shard.gid, free = Array.from({ length: N }, () => { const i = mesh.addInstance(first); mesh.setVisibleAt(i, false); mesh.setColorAt(i, new THREE.Color('#fff')); return i; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), A = new THREE.Vector3(), B1 = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), E = new THREE.Euler();
  const drop = (o) => { mesh.setVisibleAt(o.i, false); free.push(o.i); o.dead = true; };
  // ---- one more. paint = the colour of its painted parts; own = whose it is (a car), so mending that car takes it back
  function spawn(id, x, y, z, vx, vy, vz, { paint = '#8e9294', q = null, spin = 7, own = null } = {}) {
    const K = kinds[id]; if (!K) return null; const live = list.filter((o) => !o.fade); if (live.length >= CAP) live[0].fade = 0.3; if (!free.length) { const o = list.shift(); drop(o); }
    const i = free.pop(), o = { i, K, id, own, p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(vx, vy, vz), q: q ? q.clone() : new THREE.Quaternion().setFromEuler(E.set(rnd(3), rnd(3), rnd(3))), w: new THREE.Vector3(rnd(spin), rnd(spin), rnd(spin)), t: 0, rest: false, fade: 0, lie: 0, cool: 0 };
    if (K.how === 'wheel') Object.assign(o, { h: Math.atan2(vx, vz), sp: Math.hypot(vx, vz), lean: 0.05, turn: rnd(0.8), way: Math.random() < 0.5 ? 1 : -1, roll: 0, over: 0 }); mesh.setGeometryIdAt(i, K.gid); mesh.setVisibleAt(i, true); mesh.setColorAt(i, C.set(paint)); list.push(o); if (id === 'roll') unroll(o); return o;
  }
  // ---- the toilet roll: a strip of paper that comes off it as it goes, and settles on the ground
  const NP = 64, strips = [0, 1].map(() => { const g = new THREE.BufferGeometry(), a = new Float32Array(NP * 6), I = []; for (let i = 0; i < NP - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#e9e6dd', side: THREE.DoubleSide })); m.frustumCulled = false; m.visible = false; scene.add(m); return { m, a, pts: [], of: null }; }); let sN = 0;
  function unroll(o) { const s = strips[sN++ % 2]; s.of = o; s.pts = [[o.p.x, o.p.y, o.p.z, 0]]; s.m.visible = true; }
  function paper(s, dt) {
    if (!s.m.visible) return; const o = s.of; let moved = false; if (o && !o.dead) { const l = s.pts[s.pts.length - 1]; if (Math.hypot(o.p.x - l[0], o.p.y - l[1], o.p.z - l[2]) > 0.17 && s.pts.length < NP) { s.pts.push([o.p.x, o.p.y, o.p.z, 0]); moved = true; } } else if (!o || o.dead) { s.m.visible = false; return; }
    for (const p of s.pts) { const g = heightAt(p[0], p[2]) + 0.03; if (p[1] > g) { p[3] = Math.min(1.5, p[3] + 2.2 * dt); p[1] = Math.max(g, p[1] - p[3] * dt); p[0] += Math.sin(p[1] * 5 + p[2]) * 0.25 * dt; moved = true; } } if (!moved) return;
    const n = s.pts.length; for (let i = 0; i < NP; i++) { const k = Math.min(i, n - 1), p = s.pts[k], q = s.pts[Math.min(n - 1, k + 1)], r = s.pts[Math.max(0, k - 1)], dx = q[0] - r[0], dz = q[2] - r[2], l = Math.hypot(dx, dz) || 1, w = 0.09, tw = Math.sin(k * 0.7) * 0.05 * (p[1] > heightAt(p[0], p[2]) + 0.1 ? 1 : 0.2); s.a[i * 6] = p[0] - dz / l * w; s.a[i * 6 + 1] = p[1] + tw; s.a[i * 6 + 2] = p[2] + dx / l * w; s.a[i * 6 + 3] = p[0] + dz / l * w; s.a[i * 6 + 4] = p[1] - tw; s.a[i * 6 + 5] = p[2] - dx / l * w; } s.m.geometry.attributes.position.needsUpdate = true; s.m.geometry.computeVertexNormals();
  }
  const noise = (o, v) => { if (o.cool > clock || v < 0.6) return; o.cool = clock + 0.16; on.land?.(o.K, clamp(v / 9), o.p.x, o.p.y, o.p.z); };
  // ---- somebody drives through it
  function shove(o, d) {
    if (o.K.small && !o.K.hub && o.id !== 'cap') return; const dx = o.p.x - d.x, dz = o.p.z - d.z, L = d.tank ? 5 : d.big ? 2.9 : 1.1, W = d.tank ? 2.4 : d.big ? 1.7 : 0.7; if (Math.abs(dx) > L + 1 || Math.abs(dz) > L + 1 || o.p.y > d.y + 2.2 || o.p.y < d.y - 1) return; const s = Math.sin(d.yaw), c = Math.cos(d.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) > W + 0.15 || Math.abs(lz) > L + 0.15 || o.t < 0.5) return;
    if (o.had) return; if ((o.K.hub || o.id === 'cap') && o.t > 0.7 && on.collect?.(o, d)) { o.had = true; o.fade = 0.12; return; } if (d.speed < 0.8 || o.hit > clock) return; o.hit = clock + 0.22; const e = Math.sign(lx) || 1, k = o.id === 'beachball' ? 1.5 : 0.85; o.v.set(d.vx * k + c * e * (1 + Math.random() * 1.6), 0.8 + Math.random() * 1.4 + (o.id === 'beachball' ? 3 : 0), d.vz * k - s * e * (1 + Math.random() * 1.6)); o.w.set(rnd(6), rnd(6), rnd(6)); o.rest = false; o.lie = 0; if (o.K.how === 'wheel') { o.h = Math.atan2(o.v.x, o.v.z); o.sp = Math.hypot(o.v.x, o.v.z); o.lean = Math.min(o.lean, 0.5); o.over = 0; o.t = 0.6; } noise(o, d.speed * 0.5);
  }
  function step(o, dt, cars) {
    o.t += dt; if (o.fade > 0 && (o.fade -= dt) <= 0) return false; for (const d of cars) shove(o, d); if (o.rest) return true; const K = o.K, floor = heightAt(o.p.x, o.p.z);
    if (o.t > 0.1 && Math.abs(o.v.x) + Math.abs(o.v.z) > 0.8 && ((o.n = (o.n || 0) + 1) & 1)) for (const h of collide(o.p.x, o.p.z, Math.min(0.4, K.r), hits, o.p.y)) { if (h.c?.soft || h.kind === 'bush') continue; o.p.x += h.nx * h.depth; o.p.z += h.nz * h.depth; const vn = o.v.x * h.nx + o.v.z * h.nz; if (vn < 0) { o.v.x -= 1.45 * vn * h.nx; o.v.z -= 1.45 * vn * h.nz; if (K.how === 'wheel') { o.h = Math.atan2(o.v.x, o.v.z); o.sp = Math.hypot(o.v.x, o.v.z); } noise(o, -vn); } }
    if (K.how === 'wheel') {
      const R = K.R, half = K.half[0], sh = Math.sin(o.h), ch = Math.cos(o.h), slope = (heightAt(o.p.x + sh * 0.5, o.p.z + ch * 0.5) - heightAt(o.p.x - sh * 0.5, o.p.z - ch * 0.5)), r = R * Math.cos(o.lean) + half * Math.sin(o.lean), low = o.p.y - r <= floor + 0.03;
      o.v.y -= 12 * dt; if (low) { if (!o.over) { o.sp += (-7 * slope - (K.hub ? 0.75 : 0.55)) * dt; const wob = clamp(1.6 - o.sp * 0.3); o.h += (o.turn * (0.5 + wob * 2) + Math.sin(o.t * 7) * wob) * dt; o.lean = 0.05 + 0.26 * wob * Math.abs(Math.sin(o.t * 5.2)); if (o.sp < 0.7 || o.t > 13) o.over = 1; } else { o.sp *= Math.exp(-2.2 * dt); o.h += o.way * 3.4 * (1 - o.lean / 1.6) * dt; o.lean = Math.min(Math.PI / 2, o.lean + (0.35 + o.lean * 3.4) * dt); if (o.lean > 1.2 && !o.told) { o.told = true; noise(o, 3); } } }
      o.v.x = sh * o.sp; o.v.z = ch * o.sp; o.p.addScaledVector(o.v, dt); const y = heightAt(o.p.x, o.p.z) + r; if (o.p.y < y) { o.p.y = y; if (o.v.y < -1.6) { noise(o, -o.v.y); o.v.y *= -0.5; } else o.v.y = 0; } o.roll += o.sp * dt / R; o.q.setFromAxisAngle(UP, o.h).multiply(Q.setFromEuler(E.set(o.roll, 0, 0))); if (o.lean) o.q.premultiply(Q2.setFromAxisAngle(A.set(sh, 0, ch), o.lean * o.way)); if (o.over && o.lean >= Math.PI / 2 && o.sp < 0.15) o.rest = true; return true;
    }
    const ball = K.how === 'ball', light = o.id === 'beachball' ? 4.5 : K.id === 'card' || K.id === 'map' ? 5 : 12; o.v.y -= light * dt; if (light < 6) o.v.multiplyScalar(Math.exp(-0.5 * dt)); o.p.addScaledVector(o.v, dt);
    const lying = ball ? K.r0 || K.r : K.how === 'up' ? K.low : K.how === 'roll' ? Math.min(K.half[0], K.half[2]) : Math.max(0.012, K.half[K.thin]), y = floor + (ball ? K.R || 0.36 : THREE.MathUtils.lerp(Math.min(K.r, 0.45), lying, o.lie));
    if (o.p.y < y) {
      o.p.y = y; const v = -o.v.y; if (v > (ball ? 0.5 : 1.7)) { noise(o, v); o.v.y = v * (ball ? 0.72 : o.id === 'duck' ? 0.55 : 0.3); o.v.x *= ball ? 0.92 : 0.66; o.v.z *= ball ? 0.92 : 0.66; o.w.multiplyScalar(0.6); }
      else { o.v.y = 0; const k = Math.exp(-(ball ? 0.45 : K.how === 'roll' ? 1.3 : 5.5) * dt); o.v.x *= k; o.v.z *= k; if (ball) { const s = Math.hypot(o.v.x, o.v.z); if (s > 0.05) o.w.set(o.v.z / 0.36, 0, -o.v.x / 0.36); else { o.rest = true; } } else {
        o.w.multiplyScalar(Math.exp(-9 * dt)); o.lie = Math.min(1, o.lie + dt * 3.5); if (K.how === 'roll') { A.copy(UP).applyQuaternion(o.q); B1.set(A.x, 0, A.z); if (B1.lengthSq() < 0.01) B1.set(1, 0, 0); B1.normalize(); const s = o.v.x * B1.z - o.v.z * B1.x; o.w.copy(B1).multiplyScalar(-s / lying); } else { A.set(0, 0, 0).setComponent(K.how === 'up' ? 1 : K.thin, 1).applyQuaternion(o.q); B1.set(0, K.how !== 'up' && A.y < 0 ? -1 : 1, 0); }
        Q.setFromUnitVectors(A, B1); Q2.identity().slerp(Q, Math.min(1, dt * 9)); o.q.premultiply(Q2); if (o.lie >= 1 && Math.hypot(o.v.x, o.v.z) < 0.1) o.rest = true; } }
    }
    const w = o.w.length(); if (w > 0.05) o.q.premultiply(Q.setFromAxisAngle(A.copy(o.w).divideScalar(w), w * dt)); return true;
  }
  kinds.beachball.R = 0.36;
  function update(dt, cars) { clock += dt; for (let k = list.length; k--;) { const o = list[k], still = o.rest && !o.fade; if (!step(o, dt, cars)) { drop(o); list.splice(k, 1); continue; } if (still && o.rest && o.drawn) continue; S.setScalar(o.fade > 0 ? clamp(o.fade / 0.3) : 1); mesh.setMatrixAt(o.i, M.compose(o.p, o.q, S)); o.drawn = true; } mesh.visible = list.length > 0; for (const s of strips) paper(s, dt); }
  return { spawn, update, list, kinds, CAP, mesh, clear() { for (const o of list) drop(o); list.length = 0; for (const s of strips) s.m.visible = false; }, take(own) { for (let k = list.length; k--;) if (list[k].own === own) { drop(list[k]); list.splice(k, 1); } } };
}
