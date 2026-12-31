// Go-kart test: every bird that flies. Two flocks and a loner that keep you company, two buzzards over the quarry, a few over the farm, some on
// the ground that are not staying, and a row on somebody's roof. (The small ones on the wires live in powerlines.js, and feel the same wind.)
//
// A bird has a speed of its own through the air (b.a), and the air has one too (link.air, from the tornado's files): what you see is the two
// together. So into the wind it beats like mad and stands still, and with the wind it goes past like a thrown shoe. Nothing here is told to look
// blown about; it is.
//
// What a storm does to them: they get nervous while it builds (lower, closer, louder, and off the roofs), most of them leave when the funnel
// shows, all away from it (that is a warning, if you can read it), some sit it out in a tree that stands, under the barn roof or behind a house,
// and a few stay and regret it. Whoever comes too near goes round with the rest of the rubbish, comes out at the top, dizzy, less a few feathers,
// and flies off. No bird is ever hurt. How far off they mind goes by how strong it is. Sliders: T.storm.birds in tune.js.
import * as THREE from 'three';
import { Parts, place } from './mesh.js';
import { heightAt } from './world.js';

const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k, dt) => 1 - Math.exp(-k * dt), rnd = (k = 1) => (R() * 2 - 1) * k, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const oval = (P, col, x, y, z, rx, ry, rz) => P.add(new THREE.IcosahedronGeometry(1, 1), col, place(x, y, z, 0, 0, 0, rx, ry, rz)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function shapes() {
  const body = new Parts(), wing = new Parts();
  oval(body, '#ffffff', 0, 0, 0, 0.055, 0.052, 0.12); body.ball(0.046, '#ffffff', [0, 0.034, 0.11], 1); body.add(new THREE.ConeGeometry(0.014, 0.05, 4), '#e8a11c', place(0, 0.03, 0.17, Math.PI / 2, 0, 0)); body.box(0.055, 0.008, 0.11, '#c9ced4', [0, 0.008, -0.14]); for (const s of [-1, 1]) body.cyl(0.005, 0.005, 0.085, '#c98a2c', [s * 0.022, -0.075, -0.018, 0.5, 0, 0], 4); for (const s of [-1, 1]) body.ball(0.009, '#111', [s * 0.035, 0.045, 0.135], 0);
  wing.add(new THREE.BoxGeometry(0.21, 0.009, 0.11), '#ffffff', place(0.105, 0, 0)); wing.add(new THREE.BoxGeometry(0.12, 0.008, 0.075), '#b9c0c8', place(0.26, 0, -0.018, 0, -0.25, 0));
  return { body: body.bake(), wing: wing.bake() };
}

export function buildBirds(scene, { T, d, sound, phone, on, ahead, clear }) {
  // who there is. home = where they go round (null: you), n = how many, r = how wide, y = how high, w = how fast round, size, col
  const FLOCKS = [
    { id: 'near', n: phone ? 3 : 5, r: 18, y: 12.5, w: 0.31, size: 1.9, col: ['#3f434c'] }, { id: 'wide', n: phone ? 3 : 4, r: 27, y: 16.5, w: -0.23, size: 1.9, col: ['#3f434c', '#4b4238'] },
    { id: 'loner', n: phone ? 1 : 2, r: 41, y: 20, w: 0.17, size: 2.5, col: ['#5c4632'] }, { id: 'quarry', home: [-16, -172], n: 2, r: 21, y: 17, w: 0.2, size: 3.5, col: ['#2d2723'], soar: true },
    { id: 'farm', home: [-262, 84], n: phone ? 2 : 3, r: 17, y: 12, w: -0.34, size: 1.8, col: ['#5d6b86', '#46506a'] }, { id: 'roof', n: phone ? 2 : 4, r: 15, y: 11, w: 0.36, size: 1.5, col: ['#8d8f98', '#75777f'] },
    { id: 'pass', n: phone ? 5 : 11, r: 20, y: 11, w: 0.3, size: 1.8, col: ['#3f434c', '#57483a', '#4c5564'] }, { id: 'land', n: phone ? 5 : 7, r: 14, y: 9, w: 0.3, size: 1.35, col: ['#6d8fc0', '#c9684a', '#8f7a5d'] }];
  const G = shapes(), list = [], NB = FLOCKS.reduce((n, f) => n + f.n, 0), bodies = new THREE.InstancedMesh(G.body, new THREE.MeshLambertMaterial({ vertexColors: true }), NB), wings = new THREE.InstancedMesh(G.wing, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), NB * 2);
  const NF = phone ? 16 : 40, quills = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.19), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), NF), falling = []; for (const m of [bodies, wings, quills]) { m.frustumCulled = false; scene.add(m); } bodies.castShadow = !phone;
  const C = new THREE.Color(), HID = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), B = new THREE.Matrix4(), Lm = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(1, 1, 1), ONE = new THREE.Vector3(1, 1, 1);
  FLOCKS.forEach((f, g) => { f.c = { x: f.home ? f.home[0] : 0, z: f.home ? f.home[1] : 0 }; f.ph = g * 2.4; f.list = []; for (let k = 0; k < f.n; k++) { const b = { i: list.length, f, k, st: 'none', t: 0, wait: 0, p: new THREE.Vector3(), a: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, roll: 0, pitch: 0, kick: 0, gust: R() * 2, sx: 0, sz: 0, flap: R() * 6, effort: 0, ruff: 0, nerve: R(), seat: null, spin: [0, 0, 0] }; list.push(b); f.list.push(b); C.set(f.col[k % f.col.length]); b.hex = '#' + C.getHexString(); bodies.setColorAt(b.i, C); wings.setColorAt(b.i * 2, C); wings.setColorAt(b.i * 2 + 1, C); } });
  for (let i = 0; i < NF; i++) { quills.setMatrixAt(i, HID); quills.setColorAt(i, C.set('#ffffff')); } let quill = 0;

  // what they are told about the storm. (Without one: still air)
  const none = { stage: 'calm', phase: 'calm', t: 0, dark: 0, fun: 0, force: 0, peak: 0, near: 1e9, x: 0, y: 0, z: 0, R: 10, r: 5, v: 0, gust: 0 }; let link = { S: none, air: (x, z, o) => { o.x = o.z = o.up = 0; return o; }, trees: [], houses: [], barn: null }, time = 0, area = 'yard', scared = -1, nerves = 0, quiet = 1e9, calls = 0, was = 'calm', nextBack = 0, brood = 0;
  const wind = { x: 0, z: 0, up: 0 }, K = () => T.storm.birds;

  // ---------------------------------------------------------------- drawing one. fold = it stands, wings along its sides; else how far they are up
  const FOLD = [0, 1].map((s) => place(s ? -0.035 : 0.035, 0.02, 0.01, 0, s ? Math.PI : 0, 0).multiply(place(0, 0, 0, 0, s ? -1.5 : 1.5, 0)).multiply(place(0, 0.005, 0, s ? -0.95 : 0.95, 0, 0, 0.56, 1, 0.75)));
  function draw(b, flap, fold, size) {
    M.compose(P.copy(b.p), Q.setFromEuler(E.set(b.pitch, b.yaw, b.roll, 'YXZ')), V.set(size * (1 + b.ruff * 0.45), size * (1 + b.ruff * 0.35), size)); bodies.setMatrixAt(b.i, M);
    for (const s of [0, 1]) { if (fold) B.multiplyMatrices(M, FOLD[s]); else B.multiplyMatrices(M, Lm.compose(P.set(s ? -0.035 : 0.035, 0.02, 0.01), Q.setFromEuler(E.set(0, s ? Math.PI : 0, flap + (b.ruff > 0.3 ? Math.sin(time * 9 + s * 2) * 0.25 : 0), 'YXZ')), ONE)); wings.setMatrixAt(b.i * 2 + s, B); }
  }
  const hide = (b) => { bodies.setMatrixAt(b.i, HID); wings.setMatrixAt(b.i * 2, HID); wings.setMatrixAt(b.i * 2 + 1, HID); };

  // ---------------------------------------------------------------- feathers
  function shed(b, n) { for (let i = 0; i < n; i++) { const q = falling[quill] || (falling[quill] = { p: new THREE.Vector3(), v: new THREE.Vector3() }); q.p.copy(b.p); q.v.set(b.v.x * 0.5 + rnd(1.5), rnd(1), b.v.z * 0.5 + rnd(1.5)); q.t = 6 + R() * 4; q.s = R() * 6.28; q.k = 0.8 + R() * 0.7; quills.setColorAt(quill, C.set(i % 3 ? b.hex : '#e9e6dd')); quills.instanceColor.needsUpdate = true; quill = (quill + 1) % NF; } }
  function stepQuills(dt) { let any = false; falling.forEach((q, i) => { if (!(q.t > 0)) return; any = true; q.t -= dt; const g = heightAt(q.p.x, q.p.z) + 0.03, low = q.p.y <= g; link.air(q.p.x, q.p.z, wind); const k = ease(1.6, dt); q.v.x += (wind.x * 0.8 - q.v.x) * k; q.v.z += (wind.z * 0.8 - q.v.z) * k; q.v.y += ((wind.up || 0) * 0.5 - 0.75 - q.v.y) * k; if (low) { q.p.y = g; q.v.multiplyScalar(0.9); } else { q.p.addScaledVector(q.v, dt); q.p.x += Math.sin(time * 2.6 + q.s) * 0.5 * dt; } if (q.t <= 0) { quills.setMatrixAt(i, HID); return; } Q.setFromEuler(E.set(low ? 1.57 : 1.2 + Math.sin(time * 2.6 + q.s) * 0.7, q.s + time * (low ? 0 : 0.8), 0)); quills.setMatrixAt(i, M.compose(q.p, Q, V.setScalar(q.k * clamp(q.t * 2)))); }); if (any) quills.instanceMatrix.needsUpdate = true; }

  // ---------------------------------------------------------------- somewhere to sit. Every seat knows whether what it is on still stands
  const S = () => link.S, blowing = () => S().stage === 'down' || S().stage === 'rope', offS = (x, z) => (blowing() || S().fun > 0.05 ? Math.hypot(x - S().x, z - S().z) : 1e9);
  const treeSeat = (t, inside) => { const a = R() * 6.28, l = inside ? 1.35 : 0.5 + R(); return { kind: 'tree', x: t.x + Math.sin(a) * l * t.s, z: t.z + Math.cos(a) * l * t.s, y: heightAt(t.x, t.z) + (inside ? 5 + R() * 0.6 : 7.6 + R() * 0.5) * t.s * (t.big ? 1.12 : 1), ok: () => !t.down && !(inside && t.bare) }; };
  const roofSeat = (o, k = R()) => { const w = o.x1 - o.x0, q = o.z1 - o.z0, half = Math.max(0.4, w / 2 - q / 2 - 0.5); return { kind: 'roof', x: (o.x0 + o.x1) / 2 + (k * 2 - 1) * half * 0.9, z: (o.z0 + o.z1) / 2, y: (o.y || 0) + o.H + 0.08 + Math.min(3, q * 0.38) + 0.13, ok: () => !o.model || (o.gone || 0) < 3 }; };
  function leeSeat(o) { const x = (o.x0 + o.x1) / 2, z = (o.z0 + o.z1) / 2, dx = x - S().x, dz = z - S().z, side = Math.abs(dx) > Math.abs(dz), sx = side ? (dx > 0 ? o.x1 + 0.7 : o.x0 - 0.7) : x + rnd(3), sz = side ? z + rnd(2) : dz > 0 ? o.z1 + 0.7 : o.z0 - 0.7; return { kind: 'lee', x: sx, z: sz, y: heightAt(sx, sz) + 0.13, ok: () => (o.gone || 0) < 4 }; }
  function seatNear(x, z, reach, what, not = 0) {
    const o = [], add = (l, seat) => { if (l < reach && l > not) o.push([l * (0.5 + R()), seat]); };
    if (what !== 'roof') { const T1 = link.trees, n = T1.length, a = (R() * n) | 0; for (let i = 0, got = 0; i < n && got < 14; i++) { const t = T1[(a + i) % n], l = Math.abs(t.x - x) + Math.abs(t.z - z); if (l > reach * 1.4 || t.down || t.shed || t.bare || t.s < 0.6 || offS(t.x, t.z) < S().r * 2.4 + 10) continue; got++; add(Math.hypot(t.x - x, t.z - z), () => treeSeat(t, what === 'hide')); } }
    for (const h of link.houses) { const hx = (h.x0 + h.x1) / 2, hz = (h.z0 + h.z1) / 2, l = Math.hypot(hx - x, hz - z); if ((h.gone || 0) > 2 || offS(hx, hz) < S().r * 2.4 + 12) continue; add(l * (what === 'hide' ? 0.8 : 1), () => (what === 'hide' ? leeSeat(h) : roofSeat(h))); }
    const b = link.barn; if (b && !b.gone && what === 'hide') { const l = Math.hypot(b.x - x, b.z - z); if (l < reach * 1.8) o.push([l * 0.25, () => { const q = rnd(1); return { kind: 'barn', x: b.x + q * b.w * 0.3, z: b.z + rnd(b.d * 0.25), y: b.y + b.h - 0.2 + R() * 0.5, ok: () => !b.gone }; }]); }
    if (!o.length) return null; o.sort((p, q) => p[0] - q[0]); return o[0][1]();
  }

  // ---------------------------------------------------------------- what they can be doing
  const set = (b, st, t = 0) => { b.st = st; b.t = t; if (st !== 'go' && st !== 'sit') b.seat = null; };
  const around = (b, x, z, l0, l1, y) => { const a = R() * 6.28, l = l0 + R() * (l1 - l0); b.p.set(x + Math.sin(a) * l, 0, z + Math.cos(a) * l); b.p.y = heightAt(b.p.x, b.p.z) + y; b.v.set(0, 0, 0); b.a.set(0, 0, 0); };
  function up(b, x, z, v = 6) { const a = Math.atan2(b.p.x - x, b.p.z - z) + rnd(0.8); set(b, 'up'); b.a.set(Math.sin(a) * (v + R() * 3), 3.6 + R() * 2.4, Math.cos(a) * (v + R() * 3)); b.wait = R() * 0.25; }
  // where the flock wants this one: on a ring, turning; pulled in, lower and quicker when they are nervous
  function post(b, o) { const f = b.f, k = nerves * (f.soar ? 0.6 : 1), dir = Math.sign(f.w), a = f.a - b.k * (0.11 + 2 / f.r * 0.6) * dir * (1 - 0.35 * k) + f.ph, r = (f.r + (b.k % 2) * 1.4 + Math.sin(time * 0.6 + b.i) * 0.8) * (1 - 0.5 * k); o.set(f.c.x + Math.cos(a) * r, f.gy + (area === 'woods' && !f.home ? f.y - 1.5 : f.y) * (1 - 0.42 * k) + Math.max(0, 3.2 * k - 1.5) + Math.sin(time * 0.8 + b.k * 1.7) * (0.7 + k) + b.k * 0.25, f.c.z + Math.sin(a) * r); return o; }
  const to = new THREE.Vector3(), want = new THREE.Vector3();
  // it wants to go that way at that speed, over the ground. It gets what its wings and the wind allow
  function fly(b, dt, max, turn = 3.2) {
    link.air(b.p.x, b.p.z, wind); const k = K(), h = clamp((b.p.y - heightAt(b.p.x, b.p.z)) / 7, 0.35, 1.25), wx = wind.x * k * h, wz = wind.z * k * h, ws = Math.hypot(wx, wz);
    // gusts: a shove to one side, and over it tips
    b.gust -= dt; if (b.gust < 0) { b.gust = 0.35 + R() * 1.5; if (ws > 1.2) { const q = rnd(1), g = Math.min(9, ws * 0.62); b.sx = -wz / ws * q * g; b.sz = wx / ws * q * g; b.kick = q * Math.min(1.25, ws * 0.12); b.v.y += rnd(Math.min(3, ws * 0.2)); if (ws > 11 && R() < 0.08) shed(b, 1); } } const e = ease(1.5, dt); b.sx -= b.sx * e; b.sz -= b.sz * e; b.kick -= b.kick * ease(2.2, dt);
    // what is left to do with its own wings, and how hard that is
    let ax = want.x - wx, ay = want.y, az = want.z - wz; const l = Math.hypot(ax, az); if (l > max) { ax *= max / l; az *= max / l; } const u = ease(turn, dt); b.a.x += (ax - b.a.x) * u; b.a.z += (az - b.a.z) * u; b.a.y += (clamp(ay, -5, 5) - b.a.y) * u;
    b.v.x = b.a.x + wx + b.sx; b.v.z = b.a.z + wz + b.sz; b.v.y += (b.a.y + (wind.up || 0) * k * 0.25 - b.v.y) * ease(4, dt); b.p.addScaledVector(b.v, dt); const g = heightAt(b.p.x, b.p.z) + 1.1; if (b.p.y < g) { b.p.y = g; b.v.y = Math.max(b.v.y, 1); }
    // it faces the way it is flying through the air, not the way it is going: that is how you see that it is losing
    const s = Math.hypot(b.a.x, b.a.z), yaw = s > 0.5 ? Math.atan2(b.a.x, b.a.z) : b.yaw, dy = wrap(yaw - b.yaw); b.yaw += dy * ease(5, dt); b.effort += (clamp(l / max + Math.max(0, b.v.y) * 0.12, 0, 1.6) - b.effort) * ease(3, dt); b.roll += (clamp(-dy * 1.3, -0.8, 0.8) - b.roll) * ease(4, dt); b.pitch += (clamp(-b.v.y * 0.07, -0.55, 0.5) - b.pitch) * ease(4, dt);
    const hard = ws > 2 ? clamp(b.effort) : 0, beat = b.f.soar && !hard && b.effort < 0.9 ? 0 : 11 + 17 * Math.max(hard, nerves * 0.5, b.st === 'up' || b.st === 'flee' ? 0.85 : 0); b.flap += dt * beat; const glide = !hard && nerves < 0.1 && b.st === 'loop' && (b.f.soar || Math.sin(time * 0.7 + b.f.ph + b.k * 0.3) > 0.35);
    const roll = b.roll; b.roll += b.kick; draw(b, glide ? 0.12 + Math.sin(time * 1.3 + b.i) * 0.04 : Math.sin(b.flap) * (0.72 + 0.35 * hard), 0, b.f.size); b.roll = roll; return ws;
  }

  // ---- the funnel has it
  function spin(b, dt) {
    const s = S(), h = b.p.y - s.y; if (!blowing() || s.force < 0.25 || h > b.top) { thrown(b); return; } const rad = s.girth ? s.girth(h) : s.R * 0.3; b.rad += (rad + b.off - b.rad) * ease(1.4, dt); const v = Math.max(8, s.v * 0.85); b.ang += v / Math.max(3, b.rad) * dt; const x = s.x + Math.sin(b.ang) * b.rad, z = s.z + Math.cos(b.ang) * b.rad; b.v.set((x - b.p.x) / dt, b.lift * (0.7 + 0.5 * Math.sin(time * 1.3 + b.i)), (z - b.p.z) / dt); const vl = Math.hypot(b.v.x, b.v.z); if (vl > 45) { b.v.x *= 45 / vl; b.v.z *= 45 / vl; } b.p.addScaledVector(b.v, dt); b.p.y = Math.max(b.p.y, heightAt(b.p.x, b.p.z) + 0.8);
    b.pitch += b.spin[0] * dt; b.yaw += b.spin[1] * dt; b.roll += b.spin[2] * dt; b.ruff = Math.min(1, b.ruff + dt * 0.5); b.flap += dt * 31; if (R() < dt * 0.25) shed(b, 1); draw(b, Math.sin(b.flap) * 1.15 + rnd(0.15), 0, b.f.size * 1.35);
  }
  function caught(b) { const s = S(); set(b, 'spin'); b.ang = Math.atan2(b.p.x - s.x, b.p.z - s.z); b.rad = Math.max(1, Math.hypot(b.p.x - s.x, b.p.z - s.z)); b.off = 1.2 + R() * 5; b.top = 34 + R() * 30; b.lift = 2.6 + R() * 2.6; b.spin = [rnd(5), rnd(6), rnd(5)]; api.took++; }
  function thrown(b) { const s = S(), x = Math.sin(b.ang), z = Math.cos(b.ang), v = 11 + R() * 7; set(b, 'dizzy'); b.a.set(x * v + z * 8, 2.5, z * v - x * 8); b.v.copy(b.a); b.pitch = wrap(b.pitch); b.roll = wrap(b.roll); b.sx = b.sz = 0; b.ruff = 1; b.side = R() * 6; shed(b, 3 + (R() * 3 | 0)); api.out++; if (Math.hypot(b.p.x - d.x, b.p.z - d.z) < 90) sound.alarm?.(0.05, pan(b)); return s; }
  // dizzy: it falls a way, finds its wings, and goes home by a very crooked road
  function dizzy(b, dt) {
    const u = clamp(b.t / 2.2); link.air(b.p.x, b.p.z, wind); b.side += dt * 3.1; const w = Math.atan2(b.v.x, b.v.z) + Math.sin(b.side) * 0.05; want.set(Math.sin(w) * 8, (1 - u) * -3 + Math.sin(b.side * 1.3) * 1.6, Math.cos(w) * 8); b.a.lerp(want, ease(1.1, dt)); b.v.copy(b.a); b.v.x += wind.x * K() * 0.6; b.v.z += wind.z * K() * 0.6; b.p.addScaledVector(b.v, dt); const g = heightAt(b.p.x, b.p.z) + 2.5; if (b.p.y < g) b.p.y = g; b.yaw += (wrap(w - b.yaw) + Math.sin(b.side * 2) * 0.6) * ease(3, dt); b.pitch += (Math.sin(b.side * 1.7) * 0.45 - b.pitch) * ease(3, dt); b.roll += (Math.sin(b.side) * 0.9 - b.roll) * ease(3, dt); b.flap += dt * (14 + 9 * Math.sin(b.side * 2.3)); draw(b, Math.sin(b.flap) * 0.95, 0, b.f.size); if (b.t > 5.5) set(b, 'flee');
  }

  // the wire of it: how near is too near, for how strong it is
  const mind = () => { const s = S(); return (90 + 75 * Math.max(s.force, (s.peak || 0) * 0.75 * s.fun)) * (s.stage === 'build' ? sst(0.02, 0.25, s.fun) : s.stage === 'down' ? 1 : 0) * clamp(K() * 1.5, 0, 1.4); };
  const pan = (b) => { const a = Math.atan2(b.p.x - d.x, b.p.z - d.z) - d.yaw; return -Math.sin(a); };
  function brain(b, dt) {
    const s = S(), l = Math.hypot(b.p.x - d.x, b.p.z - d.z), r = Math.hypot(b.p.x - s.x, b.p.z - s.z), alive = blowing() || (s.stage === 'build' && s.fun > 0.02); b.t += dt; if (b.ruff > 0 && b.st !== 'spin' && b.st !== 'dizzy') b.ruff = Math.max(0, b.ruff - dt / 40);
    if (b.st === 'none') { hide(b); return; } if (b.st === 'spin') { spin(b, dt); return; } if (b.st === 'dizzy') { dizzy(b, dt); return; }
    // too near: that is that
    if (blowing() && s.force > 0.55 && K() > 0.05 && r < s.R * 0.62 && b.p.y - s.y < 46 && (b.st !== 'sit' || r < s.r * 1.1)) { caught(b); return; }
    if (b.st === 'sit') {
      const q = b.seat; if (!q.ok() || (b.hiding ? r < s.r * 1.6 && blowing() : nerves > 0.22 + b.nerve * 0.4) || (!b.hiding && l < 7 + d.speed * 0.45) || (time < scared && l < 60)) { const was = b.hiding; b.hiding = false; up(b, alive ? s.x : d.x, alive ? s.z : d.z); if (was && alive) set(b, 'flee'); if (l < 40 && !alive) sound.flutter?.(0.4); return; }
      if (b.t > b.stay) { b.t = 0; b.stay = 10 + R() * 25; if (!b.hiding && b.f.id !== 'roof') up(b, d.x, d.z, 3); return; } b.ph = (b.ph || 0) + dt; if (R() < dt * 0.4) b.turn = b.yaw + rnd(1.4); if (b.turn !== undefined) b.yaw += (b.turn - b.yaw) * ease(6, dt); link.air(b.p.x, b.p.z, wind); const sway = Math.hypot(wind.x, wind.z) * K(); b.p.set(q.x, q.y, q.z); if (q.kind === 'tree') { b.p.x += Math.sin(time * 2.1 + q.x) * Math.min(0.35, sway * 0.03); b.p.z += Math.cos(time * 1.8 + q.z) * Math.min(0.35, sway * 0.03); } b.roll = Math.sin(time * 5 + b.i) * Math.min(0.22, sway * 0.02); b.pitch = b.hiding ? -0.2 : -0.45 + Math.max(0, Math.sin(b.ph * 0.9 + b.i)) ** 8 * 0.9; b.ruff = Math.max(b.ruff, b.hiding ? 0.35 : 0); draw(b, 0, 1, b.f.size * 0.9); return;
    }
    // is it time to go?
    if (alive && !['flee', 'go'].includes(b.st) && r < mind() * (b.nerve > 0.8 ? 0.42 : 1) && b.t > b.k * 0.22) { if (b.nerve > 0.5 && b.nerve <= 0.8) { b.seat = seatNear(b.p.x, b.p.z, 75, 'hide'); if (b.seat) { b.hiding = true; const q = b.seat; set(b, 'go'); b.seat = q; } else set(b, 'flee'); } else set(b, 'flee'); b.lean = rnd(0.35); }
    if (b.st === 'loop') { post(b, to); const far = Math.hypot(to.x - b.p.x, to.z - b.p.z); if (far > 110) { b.p.copy(to); b.v.set(0, 0, 0); } const f = b.f, da = f.va, vx = -(to.z - f.c.z) * da, vz = (to.x - f.c.x) * da; want.set(vx + (to.x - b.p.x) * 1.7, (to.y - b.p.y) * 1.6, vz + (to.z - b.p.z) * 1.7); fly(b, dt, 10 + 3 * nerves, 5); if (b.f.id === 'pass' && !alive && nerves < 0.1) { set(b, 'flee'); b.lean = 0; } return; }
    if (b.st === 'up') { if (b.wait > 0) { b.wait -= dt; draw(b, 0, 1, b.f.size * 0.9); return; } want.set(b.a.x, 2.8, b.a.z); fly(b, dt, 11, 3); if (b.t > 2.2 && b.f.id !== 'land') set(b, 'loop'); else if (b.t > 4.5) { set(b, 'none'); } return; }
    if (b.st === 'go') { const q = b.seat; if (!q || !q.ok()) { b.hiding = false; set(b, alive ? 'flee' : 'loop'); return; } to.set(q.x, q.y, q.z); const l2 = to.distanceTo(b.p), hv = clamp(l2 * 1.4, 1.6, b.hiding ? 12 : 8); want.subVectors(to, b.p).multiplyScalar(hv / Math.max(0.01, l2)); if (l2 > 9) want.y += 1.2; fly(b, dt, 12, 4); if (l2 < 0.9 || b.t > 25) { if (b.t > 25 && l2 > 6) { set(b, 'flee'); return; } b.st = 'sit'; b.t = 0; b.stay = b.f.id === 'roof' ? 30 + R() * 60 : 12 + R() * 22; b.p.copy(to); b.roll = 0; } return; }
    if (b.st === 'flee') { // away from it, all of them more or less the same way, and low
      const a = alive ? Math.atan2(b.p.x - s.x, b.p.z - s.z) : Math.atan2(b.p.x - d.x, b.p.z - d.z), y = heightAt(b.p.x, b.p.z) + 8 + (b.i % 5) * 1.1 + (b.f.soar ? 6 : 0), w = a + (b.lean || 0) + Math.sin(time * 0.9 + b.i) * 0.12; want.set(Math.sin(w) * 13, (y - b.p.y) * 1.2, Math.cos(w) * 13); fly(b, dt, 12.5 + (b.i % 3) * 0.6, 2.4); if (l > (phone ? 130 : 175)) { set(b, 'none'); b.away = true; } return; }
  }

  // ---------------------------------------------------------------- the ones on the ground: up they go when you come
  const land = FLOCKS.find((f) => f.id === 'land'), F = { x: 0, z: 0, t: -2, on: false, up: false }; land.list.forEach((b, i) => { b.offx = Math.cos(i * 2.4) * (0.4 + i * 0.2); b.offz = Math.sin(i * 2.4) * (0.4 + i * 0.2); });
  function ground(dt) {
    F.t += dt; const far = Math.hypot(F.x - d.x, F.z - d.z), show = T.life.birds && nerves < 0.12 && quiet > 34;
    if (F.t > 0 && !F.on && show && area !== 'quarry') { const p = ahead(26 + R() * 22, (R() - 0.5) * 3); F.t = -0.7; if (Math.hypot(p.x - d.x, p.z - d.z) > 20 && clear(p.x, p.z, 1.2)) { F.x = p.x; F.z = p.z; F.on = true; F.up = false; for (const b of land.list) { b.p.set(p.x + b.offx, 0, p.z + b.offz); b.st = 'peck'; b.t = 0; b.yaw = R() * 6.28; b.roll = 0; b.ph = R() * 6; } } }
    if (F.on && !F.up && (far < 9 + d.speed * 0.35 || (time < scared && far < 45) || nerves > 0.15)) { F.up = true; F.t = 0; if (far < 60) sound.flutter?.(0.9); on.birds?.(); for (const b of land.list) up(b, nerves > 0.15 ? S().x : d.x, nerves > 0.15 ? S().z : d.z, 5 + d.speed * 0.35); }
    if (F.on && ((F.up && F.t > 4.6) || (!F.up && far > 60) || !T.life.birds)) { if (!F.up) for (const b of land.list) set(b, 'none'); F.on = false; F.t = -1 - R() * 4; }
    land.list.forEach((b, k) => { if (b.st !== 'peck') return; b.ph += dt; const peck = Math.max(0, Math.sin(b.ph * 5 + k)) * (Math.sin(b.ph * 0.9 + k * 2) > 0 ? 1 : 0); if (R() < dt * 0.7) b.yaw += rnd(1); b.p.y = heightAt(b.p.x, b.p.z) + 0.13 - peck * 0.02; b.pitch = -0.5 + peck * 1.25; draw(b, 0, 1, b.f.size); });
  }

  // ---------------------------------------------------------------- all of it, every frame
  const home = (b) => { if (b.f.id === 'pass' || b.f.id === 'land') { set(b, 'none'); b.away = false; return; } b.away = b.hiding = false; b.ruff = 0; if (b.f.id === 'roof') { const o = seatNear(d.x, d.z, 90, 'roof', 22); if (o) { set(b, 'go'); b.seat = o; b.p.set(o.x, o.y, o.z); b.st = 'sit'; b.stay = 40 + R() * 60; b.yaw = rnd(3); return; } } set(b, 'loop'); post(b, b.p); };
  function update(dt, where) {
    time += dt; area = where; const s = S(), show = T.life.birds; bodies.visible = wings.visible = show; if (!show) return; const storm = s.stage !== 'calm';
    nerves += ((storm && s.stage !== 'clear' ? clamp(sst(0.12, 0.62, s.dark) * (s.stage === 'rope' ? 0.5 : 1) + (s.stage === 'build' ? (s.blast || 0) * 0.4 : 0)) * clamp(K() * 2) : 0) - nerves) * ease(0.8, dt);
    if (was !== s.stage) { if (['down', 'rope', 'build'].includes(was) && (s.stage === 'clear' || s.stage === 'calm')) { quiet = 0; nextBack = 15 + R() * 5; } if (s.stage === 'build') quiet = 1e9; was = s.stage; } if (!storm || s.stage === 'clear') quiet += dt; else quiet = 1e9 * (s.stage === 'build' ? 1 : 0);
    for (const f of FLOCKS) { const c = f.c; if (!f.home) { c.x += (d.x + Math.sin(d.yaw) * 22 - c.x) * ease(0.25, dt); c.z += (d.z + Math.cos(d.yaw) * 22 - c.z) * ease(0.25, dt); if (Math.hypot(c.x - d.x, c.z - d.z) > 150) { c.x = d.x; c.z = d.z; } } f.va = f.w * (1 + 0.9 * nerves); f.a = (f.a || 0) + f.va * dt; const g = heightAt(c.x, c.z) + (f.id === 'quarry' ? 13 : 0); f.gy = f.gy === undefined || Math.abs(f.gy - g) > 40 ? g : f.gy + (g - f.gy) * ease(0.7, dt); }
    // the funnel is showing: whoever lives over there comes past you, going the other way
    if (s.stage === 'build' && s.fun > 0.12 && brood !== 1 && K() > 0.05) { brood = 1; const ps = FLOCKS.find((f) => f.id === 'pass'), near = Math.hypot(s.x - d.x, s.z - d.z); if (near < mind() * 1.6 + 120) ps.list.forEach((b, k) => { const a = Math.atan2(s.x - d.x, s.z - d.z), l = Math.min(near * 0.7, 62 + k * 5.5), q = rnd(15) + 3; set(b, 'flee'); b.lean = rnd(0.12); b.away = false; b.p.set(d.x + Math.sin(a) * l + Math.cos(a) * q, 0, d.z + Math.cos(a) * l - Math.sin(a) * q); b.p.y = heightAt(b.p.x, b.p.z) + 8 + R() * 6; b.a.set(-Math.sin(a) * 11, 0, -Math.cos(a) * 11); b.yaw = a + Math.PI; }); } if (s.stage === 'calm' || s.stage === 'clear') brood = 0;
    // it goes over a wood: something was sitting in one of those trees
    if (blowing() && s.force > 0.8 && K() > 0.05 && Math.hypot(s.x - d.x, s.z - d.z) < 260 && (api.flush -= dt) < 0) { api.flush = 1.1 + R() * 1.6; const b = list.find((q) => q.st === 'none' && q.f.id !== 'land' && q.f.id !== 'pass') || list.find((q) => q.st === 'none' && q.f.id === 'pass'), n = list.filter((q) => q.st === 'spin').length; if (b && n < (phone ? 4 : 9)) { const n1 = link.trees.length; let t = null; for (let i = 0, a = (R() * n1) | 0; i < n1 && !t; i++) { const q = link.trees[(a + i) % n1]; if (!q.down && Math.abs(q.x - s.x) < s.R && Math.abs(q.z - s.z) < s.R) t = q; } if (t) { b.p.set(t.x, heightAt(t.x, t.z) + 6, t.z); b.away = true; up(b, s.x, s.z, 7); b.t = 0.3; } } }
    ground(dt); for (const b of list) if (b.st !== 'peck') brain(b, dt);
    // they come back in ones and twos, to whatever is still standing
    if (quiet < 1e8 && quiet > nextBack) { const l = list.filter((b) => (b.st === 'none' && b.f.id !== 'land' && b.f.id !== 'pass') || b.hiding); if (l.length) { nextBack = quiet + 3.5 + R() * 6; const f = l[(R() * l.length) | 0]; for (const b of [f, ...(R() < 0.45 ? l.filter((q) => q !== f && q.f === f.f).slice(0, 1) : [])]) { if (b.hiding) { b.hiding = false; up(b, d.x, d.z, 3); continue; } const c = b.f.home ? b.f.c : { x: d.x + Math.sin(d.yaw) * 14, z: d.z + Math.cos(d.yaw) * 14 }; around(b, c.x, c.z, 85, 105, 15); b.away = false; const q = seatNear(c.x, c.z, 55, 'any', 9); if (q) { set(b, 'go'); b.seat = q; } else set(b, 'loop'); b.yaw = Math.atan2(c.x - b.p.x, c.z - b.p.z); } } else if (quiet > 60) quiet = 1e8 + 1; }
    // a row on a roof, now and then, when it is quiet
    if (nerves < 0.05 && quiet > 40 && (api.row -= dt) < 0) { api.row = 24 + R() * 40; const rf = FLOCKS.find((f) => f.id === 'roof'); if (rf.list.every((b) => b.st === 'loop')) { const hs = link.houses.filter((h) => { const l = Math.hypot((h.x0 + h.x1) / 2 - d.x, (h.z0 + h.z1) / 2 - d.z); return !h.model && l > 24 && l < 80; }), h = hs[(R() * hs.length) | 0]; if (h) rf.list.forEach((b, k) => { set(b, 'go'); b.seat = roofSeat(h, 0.3 + k * 0.1 + R() * 0.03); }); } }
    for (const b of FLOCKS.find((f) => f.id === 'roof').list) if (b.st === 'sit' && Math.hypot(b.p.x - d.x, b.p.z - d.z) > 130) set(b, 'loop');
    // and what they have to say about it
    calls -= dt; if (calls < 0) { const l = nerves > 0.12 ? list.filter((b) => ['loop', 'flee', 'up', 'go', 'spin'].includes(b.st) && Math.hypot(b.p.x - d.x, b.p.z - d.z) < 80) : []; calls = l.length ? (0.35 + R() * 1.5) * (1.6 - nerves) * (phone ? 1.3 : 1) : 0.5; if (l.length) { const b = l[(R() * l.length) | 0], q = Math.hypot(b.p.x - d.x, b.p.z - d.z); sound.alarm?.(0.075 * (0.4 + 0.6 * nerves) * (1 - q / 95), pan(b)); } } sound.hush?.(storm ? (s.stage === 'clear' ? clamp((quiet - 14) / 25) : clamp(1 - nerves * 3)) : clamp((quiet - 14) / 25));
    stepQuills(dt); bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  }
  const reset = () => { nerves = 0; quiet = 1e8 + 1; brood = 0; F.on = false; F.t = -1; for (const f of FLOCKS) if (!f.home) { f.c.x = d.x + Math.sin(d.yaw) * 22; f.c.z = d.z + Math.cos(d.yaw) * 22; f.gy = heightAt(f.c.x, f.c.z); } for (const f of FLOCKS) { f.a ??= 0; f.gy ??= heightAt(f.c.x, f.c.z); } for (const b of list) home(b); };
  const api = { list, flocks: FLOCKS, flockAt: F, land: land.list, took: 0, out: 0, flush: 0, row: 12, update, reset, startle() { scared = time + 0.15; }, get nerves() { return nerves; }, get quiet() { return quiet; }, get calm() { return nerves < 0.12 && quiet > 24; }, get circling() { return list.filter((b) => b.st === 'spin').length; },
    link(o) { link = { ...link, ...o }; reset(); }, air: (x, z, o) => link.air(x, z, o),
    // the button: a flock right beside it, on the side you can see
    beside() { const s = S(); if (!blowing()) return false; const a = Math.atan2(d.x - s.x, d.z - s.z); list.filter((b) => b.f.id !== 'land').slice(0, phone ? 9 : 18).forEach((b, k) => { set(b, 'loop'); b.hiding = false; const q = a + rnd(0.9), l = s.R * (0.6 + R() * 0.7); b.p.set(s.x + Math.sin(q) * l, 0, s.z + Math.cos(q) * l); b.p.y = heightAt(b.p.x, b.p.z) + 5 + R() * 9; b.a.set(rnd(5), 0, rnd(5)); b.v.copy(b.a); b.nerve = k % 2 ? 0.95 : 0.2; set(b, 'flee'); b.lean = rnd(0.5); }); return true; } };
  return api;
}
