// Go-kart test: what stands on the floor of the BOTTLE BOWL for a show: a row of cars, a few vans, an old bus and a stack of refrigerators, and the crane
// behind the north stands that brings more as they run out. The cars are wrecks like all the others (junk.js; showlot.js has the list): this only says where they
// stand, and puts them away again. A load never lands on you: it is let go a few metres from the ground, beside you at worst.
import * as THREE from 'three';
import { Parts, place } from './mesh.js';
import { S } from './arena.js';
import { AT } from './bowl.js';

const E = Math.PI / 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t), W = (x, z) => [x + AT.x, z + AT.z];
// the crane: where the mast stands, how high the jib is, how far out the trolley can go, and where it looks when it has nothing to do
const MAST = { x: 400, z: -88 }, JIB = 71, REACH = 128, REST = -1.25, HANG = 7;
// what the crush round starts with, on the long straight by the north side: a row of eight to go over, vans, the bus, and the refrigerators at the end
const LAY = [...Array.from({ length: 8 }, (_, i) => ({ t: ['sedan', 'hatch', 'wagon', 'pickup', 'sedan', 'hatch', 'sedan', 'wagon'][i], x: 377 + i * 2.55, z: -17.2 + (i % 2) * 0.5, yaw: (i % 2 ? Math.PI : 0) + (i % 3 - 1) * 0.05 })), { t: 'pvan', x: 405, z: -17, yaw: 0.04 }, { t: 'dvan', x: 408.1, z: -16.7, yaw: Math.PI - 0.05 }, { t: 'pvan', x: 411.1, z: -17.2, yaw: -0.03 }, { t: 'bus', x: 426, z: -18.4, yaw: E + 0.02 }];
export const FRIDGES = { x: 446, z: -19 };
// where a load can come down: three abreast, across the way you would come. (a = the way the row runs)
const DROPS = [[384, -17, 0], [398, -18, 0], [418, -18, 0], [434, -19, 0], [452, -13, 0.5], [356, 36.5, 0], [370, 36.5, 0], [396, 37, 0], [358, 27, 0], [466, 2, E], [452, 41, 0], [386, -14, 0]];

export function buildShowFloor(scene, { junk, props, W: world, d, phone, mat, on }) {
  const spare = junk.list.filter((c) => c.spot.show2), s = { on: false, used: [], loads: [], rest: 0, wait: 0, n: 0, rv: null, busy: false }, root = new THREE.Group(); root.name = 'show crane'; root.visible = false; scene.add(root); let built = false, jib = null, trolley = null, hook = null, rope = null, beam = null;
  const take = (t) => { const i = spare.findIndex((c) => c.spot.type === t && !s.used.includes(c)) ; if (i < 0) return null; s.used.push(spare[i]); return spare[i]; }, off = (c) => { c.carry = null; c.spot.x = 0; c.spot.z = -9999; junk.mend(c); };
  const fridges = () => props.list.filter((o) => o.kind === 'fridge');
  // a car for good, here, on its wheels
  function stand(c, x, z, yaw) { [c.spot.x, c.spot.z] = W(x, z); c.spot.yaw = yaw; junk.mend(c); }
  function clear() { for (const c of s.used) off(c); s.used.length = 0; s.loads.length = 0; s.rv = null; s.wait = 0; for (const o of fridges()) { o.sp.off = true; } props.stand((o) => o.kind === 'fridge', true); s.on = false; if (beam) beam.visible = false; }
  function lay() { clear(); s.on = true; for (const q of LAY) { const c = take(q.t); if (c) stand(c, q.x, q.z, q.yaw); } for (const o of fridges()) o.sp.off = false; props.stand((o) => o.kind === 'fridge', true); make(); }
  // what there is still to flatten, as far as the crane is concerned
  const left = () => s.used.filter((c) => !c.carry && c.stage < 3 && !(c.squash > 0)).length, fresh = () => spare.filter((c) => !s.used.includes(c));

  // ---------------------------------------------------------------- the crane itself: a tower crane, yellow, older than it should be
  function make() {
    if (built) return; built = true; const P = new Parts(), J = new Parts(), Y = '#e8b81c', D = '#3a3d42', H = JIB + 8; const bar = (Q, a, b, r, c) => { const v = new THREE.Vector3().subVectors(b, a), l = v.length(), g = new THREE.BoxGeometry(r, l, r); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); Q.add(g, c, place((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
    for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]]) bar(P, V(x, 0, z), V(x, JIB, z), 0.3, Y); for (let y = 0, k = 0; y < JIB - 3; y += 3.6, k++) { const q = k % 2 ? 1 : -1; for (const e of [-1.2, 1.2]) { bar(P, V(-1.2 * q, y, e), V(1.2 * q, y + 3.6, e), 0.14, Y); bar(P, V(e, y, -1.2 * q), V(e, y + 3.6, 1.2 * q), 0.14, Y); } } P.box(6, 1.4, 6, '#8f8d86', [0, 0.5, 0]);
    // (the jib runs along +z; a counterweight behind; the cab beside the mast)
    for (const x of [-0.9, 0.9]) bar(J, V(x, 0, -14), V(x, 0, REACH), 0.26, Y); bar(J, V(0, 1.7, -2), V(0, 1.7, REACH - 2), 0.24, Y); for (let z = 0, k = 0; z < REACH - 4; z += 4, k++) for (const x of [-0.9, 0.9]) bar(J, V(x, 0, z + (k % 2 ? 4 : 0)), V(0, 1.7, z + (k % 2 ? 0 : 4)), 0.11, Y); for (let z = -12; z < REACH; z += 4) bar(J, V(-0.9, 0, z), V(0.9, 0, z), 0.1, Y); bar(J, V(0, 0, 0), V(0, 9, 0), 0.5, Y); bar(J, V(0, 9, 0), V(0, 1.7, 52), 0.1, D); bar(J, V(0, 9, 0), V(0, 1.7, 100), 0.1, D); bar(J, V(0, 9, 0), V(0, 0.2, -13), 0.1, D); J.box(2.6, 3.4, 3, '#77756e', [0, -1.3, -12.5]); J.box(1.9, 2.2, 2, '#f2efe4', [2.1, -0.6, 1.2]); J.box(1.95, 0.9, 1.4, '#26323c', [2.1, -0.3, 1.6]); J.ball(0.3, '#ff3b2a', [0, 9.4, 0], 1);
    const mk = (Q, to) => { const m = new THREE.Mesh(Q.bake(), mat); m.castShadow = false; m.matrixAutoUpdate = true; to.add(m); return m; }; const [X, Z] = W(MAST.x, MAST.z); root.position.set(X, AT.y, Z); mk(P, root); jib = new THREE.Group(); jib.position.y = JIB; root.add(jib); const jm = mk(J, jib); jm.frustumCulled = false; void H;
    const T = new Parts(); T.box(2.4, 0.5, 1.8, D, [0, -0.3, 0]); for (const x of [-0.9, 0.9]) T.box(0.3, 0.5, 2, '#1c1d20', [x, 0, 0]); trolley = mk(T, jib); rope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 5), new THREE.MeshBasicMaterial({ color: '#17181a' })); rope.frustumCulled = false; scene.add(rope);
    const B = new Parts(); B.box(9.6, 0.42, 0.42, Y, [0, 1.9, 0]); for (const x of [-4.2, 0, 4.2]) { B.cyl(0.05, 0.05, 1.1, D, [x, 1.3, 0], 5); B.cyl(0.85, 0.95, 0.34, '#a3271d', [x, 0.72, 0], 14); B.cyl(0.7, 0.7, 0.1, '#1d1e21', [x, 0.52, 0], 14); } beam = mk(B, scene); beam.castShadow = true; beam.frustumCulled = false; beam.visible = rope.visible = false;
  }
  const J = { a: REST, r: 30, y: JIB - 6 };
  function rig(x, y, z, yaw) { beam.position.set(x, y, z); beam.rotation.y = yaw; const top = AT.y + JIB - 0.5; rope.position.set(x, (top + y + 2.1) / 2, z); rope.scale.y = Math.max(0.1, top - y - 2.1); beam.visible = rope.visible = true; }
  // where to: near enough to see, far enough to be safe, nothing in the way
  function site(n) { const px = d.x - AT.x, pz = d.z - AT.z, ok = DROPS.map((q, i) => { const l = Math.hypot(q[0] - px, q[1] - pz); let bad = l < 15 ? 200 : 0; for (const c of junk.list) { if (c.z < -9000 || c.carry) continue; const a = c.x - AT.x - q[0], b = c.z - AT.z - q[1]; if (Math.abs(a) < 7 && Math.abs(b) < 5.5) bad += c.stage > 2 ? 4 : 60; } const ahead = Math.sin(d.yaw) * (q[0] - px) + Math.cos(d.yaw) * (q[1] - pz); return [bad + Math.abs(l - 34) * 0.7 - (ahead > 0 ? 14 : 0) + (i === s.last ? 30 : 0), i]; }).sort((a, b) => a[0] - b[0]); void n; return ok[0][1]; }
  // three at a time (or one RV, as a present)
  function send(kind = null) {
    if (!built || s.loads.length) return false; let cars = []; if (kind === 'rv') { const c = take('rv') || take('bus'); if (c) cars = [c]; } else { const f = fresh().filter((c) => c.spot.type !== 'rv'), big = s.n % 3 === 2 && f.find((c) => c.S.big); if (big) { s.used.push(big); cars = [big]; } else for (let i = 0; i < 3; i++) { const l = fresh().filter((c) => !c.S.big && c.spot.type !== 'rv' && c.spot.type !== 'bus'); if (!l.length) break; const c = l[(Math.random() * l.length) | 0]; s.used.push(c); cars.push(c); } }
    if (!cars.length) { if (!recycle()) return false; return send(kind); } s.n++; const i = site(cars.length), q = DROPS[i]; s.last = i; s.loads.push({ cars, q, t: 0, from: REST, kind, gone: false }); for (const c of cars) c.carry = s; on.coming?.(kind, ...W(q[0], q[1])); return true;
  }
  // (practice goes on for as long as you like: the flat ones far away are used again)
  function recycle() { const old = s.used.filter((c) => c.stage > 2 && !c.carry && !c.fly && Math.hypot(c.x - d.x, c.z - d.z) > 34).slice(0, 6); for (const c of old) { off(c); s.used.splice(s.used.indexOf(c), 1); } return old.length > 0; }
  function update(dt) {
    if (!built) return; root.visible = s.on || s.loads.length > 0; if (!root.visible) { if (beam.visible) beam.visible = rope.visible = false; return; }
    const l = s.loads[0]; if (!l) { J.a += (REST - J.a) * Math.min(1, dt * 1.4); J.r += (30 - J.r) * Math.min(1, dt); jib.rotation.y = J.a; trolley.position.z = J.r; if (beam.visible) { const y = beam.position.y + dt * 26, [X, Z] = W(MAST.x + Math.sin(J.a) * J.r, MAST.z + Math.cos(J.a) * J.r); rig(X, Math.min(AT.y + JIB - 8, y), Z, J.a + E); if (Math.abs(J.a - REST) < 0.05) beam.visible = rope.visible = false; } return; }
    // swing in over the stands, let it down, let it go
    l.t += dt; const dx = l.q[0] - MAST.x, dz = l.q[1] - MAST.z, a1 = Math.atan2(dx, dz), r1 = Math.hypot(dx, dz), k = ease(clamp(l.t / 2)), low = ease(clamp((l.t - 1.35) / 1.25)); J.a = REST + (a1 - REST) * k; J.r = 34 + (r1 - 34) * k; jib.rotation.y = J.a; trolley.position.z = J.r; const sway = Math.sin(l.t * 2.6) * 0.5 * (1 - low), [X, Z] = W(MAST.x + Math.sin(J.a) * J.r + sway, MAST.z + Math.cos(J.a) * J.r), g = world.heightAt(X, Z), yaw = l.q[2] + E - (1 - k) * 0.7, big = l.cars[0].S.big, hang = HANG + (big ? 1.5 : 0), y = (AT.y + JIB - 9) * (1 - low) + (g + hang + 2.6) * low; rig(X, y, Z, yaw - E);
    l.cars.forEach((c, i) => { const o = l.cars.length > 1 ? (i - (l.cars.length - 1) / 2) * 4.2 : 0, cx = X + Math.cos(yaw - E) * o, cz = Z - Math.sin(yaw - E) * o; junk.fly(c, cx, cz, y - c.S.roof + 0.4 - world.heightAt(cx, cz), yaw - E + (l.cars.length > 1 ? 0 : E), 0); c.carry = s; });
    if (l.t > 2.75) { for (const c of l.cars) { c.carry = null; c.hopV = -1.5; c.w = (Math.random() - 0.5) * 0.3; c.awake = true; c.fell2 = true; if (l.kind === 'rv') { s.rv = c; } } s.loads.shift(); s.rest = 1; on.dropped?.(l.kind, X, Z, l.cars); }
  }
  // the whole stack goes when one of them does: what is on top of it comes down
  function shaken(o) { if (o.kind !== 'fridge' || s.busy) return; s.busy = true; for (const q of fridges()) if (q !== o && !q.awake && !q.flat && !q.gone && q.sp.up > o.sp.up && Math.abs(q.sp.x - o.sp.x) + Math.abs(q.sp.z - o.sp.z) < 3) props.fling(q, d.vx * 0.25 + (Math.random() - 0.5) * 2, 1 + Math.random(), d.vz * 0.25 + (Math.random() - 0.5) * 2); s.busy = false; }
  // (keep: something a show put there)
  return { s, lay, clear, ready() { s.on = true; make(); }, update, send, left, shaken, make, mine: (c) => s.used.includes(c), get loading() { return s.loads.length > 0; }, get crane() { return J; } };
}
export const OFF = { x: S.x, z: S.z };
