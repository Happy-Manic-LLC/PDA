// Go-kart test: what a tornado leaves lying in the road, for the plow (plow.js) to push. The real pieces of the real house first: squares of wall, bricks,
// shingles, beams, the sofa (houses.js lends them: p.st = 5 means they are out here, and mine). Where a piece has been lost, or the thing that fell down has no
// pieces of its own (a barn, a water tower), there are simple copies. They lie still until something touches them. In front of the blade they roll, pile
// up and slide off to the sides; that is what is heavy. When the property goes back up (putback.js) its pieces are wherever they ended up, and fly home.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, rnd = (k = 1) => (R() * 2 - 1) * k, UP = new THREE.Vector3(0, 1, 0), AX = [new THREE.Vector3(1, 0, 0), UP, new THREE.Vector3(0, 0, 1)];
// the copies: what shape, what colors, how big (half), how heavy
export const COPY = {
  board: { im: 'box', c: ['#a33424', '#96301f', '#ad3b29', '#f3ead8'], h: [0.16, 0.05, 1.5], m: 0.5 }, tin: { im: 'box', c: ['#5d6063', '#54575b', '#65686b'], h: [0.55, 0.03, 1.1], m: 0.5 }, plank: { im: 'box', c: ['#b08d5a', '#c9a873', '#8a6a42'], h: [0.14, 0.05, 1.3], m: 0.4 },
  plate: { im: 'box', c: ['#cfdcdc', '#b9c6c8', '#c0412f'], h: [0.8, 0.05, 0.95], m: 1.1 }, pipe: { im: 'log', c: ['#8d9da0', '#b9c6c8'], h: [0.1, 1.5, 0.1], m: 0.8 }, log: { im: 'log', c: ['#6b4a2b', '#7a5532', '#5c3f24'], h: [0.24, 1.5, 0.24], m: 1.2 },
  bale: { im: 'log', c: ['#d8bd6a', '#cdb05c'], h: [0.55, 0.45, 0.55], m: 0.9 }, leaf: { im: 'ball', c: ['#4f7d2e', '#5c8f36', '#456e28'], h: [0.8, 0.55, 0.8], m: 0.4 }, brick: { im: 'box', c: ['#95574a', '#a4624f', '#86493d'], h: [0.22, 0.14, 0.3], m: 0.35 }, tyre: { im: 'log', c: ['#1d1e20', '#26272a'], h: [0.42, 0.17, 0.42], m: 0.6 }, cone: { im: 'cone', c: ['#ff6a1a', '#ff7a2a'], h: [0.24, 0.36, 0.24], m: 0.15 }, blade: { im: 'box', c: ['#eef1f2', '#dfe4e6'], h: [0.34, 0.07, 1.9], m: 1.1 }, bun: { im: 'ball', c: ['#d9a45a', '#cf9648'], h: [0.5, 0.3, 0.5], m: 0.4 },
};

export function buildDebris(scene, { W, T, phone, houses, junk, d, on }) {
  const items = [], NIL = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), S = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), A = new THREE.Vector3(), C = new THREE.Color(), ims = {}, touched = new Set(), NC = phone ? 70 : 130;
  const geo = { box: () => new THREE.BoxGeometry(2, 2, 2), log: () => new THREE.CylinderGeometry(1, 1, 2, 9), ball: () => new THREE.IcosahedronGeometry(1, 1), cone: () => new THREE.ConeGeometry(1, 2, 9) };
  function pool(k) { if (ims[k]) return ims[k]; const im = new THREE.InstancedMesh(geo[k](), new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: k === 'ball' }), NC); im.castShadow = !phone; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; for (let i = 0; i < NC; i++) { im.setMatrixAt(i, NIL); im.setColorAt(i, C.set('#ffffff')); } im.userData.free = Array.from({ length: NC }, (_, i) => NC - 1 - i); scene.add(im); return (ims[k] = im); }
  function draw(it) { if (it.o) { const t = houses.tools; t.write(it.o.model, it.h); touched.add(it.o.model); return; } const h = it.h, k = it.s ?? 1; M.compose(P.set(h.x, h.y, h.z), h.q, S.set(h.hx * k, h.hy * k, h.hz * k)); it.im.setMatrixAt(it.i, M); it.im.instanceMatrix.needsUpdate = true; }
  // a copy, here
  function copy(own, what, x, z) { const K = COPY[what], im = pool(K.im); if (!im.userData.free.length) return null; const i = im.userData.free.pop(), u = 0.8 + R() * 0.45, h = { x, y: 0, z, hx: K.h[0] * u, hy: K.h[1] * u, hz: K.h[2] * u, q: new THREE.Quaternion() }; im.count = Math.max(im.count, i + 1); im.setColorAt(i, C.set(K.c[(R() * K.c.length) | 0]).multiplyScalar(0.85 + R() * 0.25)); im.instanceColor.needsUpdate = true; return make(own, { h, im, i, what, m: K.m }); }
  // which way up it likes to lie: on its flattest side
  function make(own, it) { const h = it.h, e = [h.hx, h.hy, h.hz], k = it.im && it.what && COPY[it.what].im === 'log' && h.hy > h.hx ? 0 : e.indexOf(Math.min(...e)); it.flat = e[k]; it.r = Math.min(1.5, Math.hypot(...e.filter((_, i) => i !== k))); it.lie = new THREE.Quaternion().setFromUnitVectors(AX[k], UP); it.lie.premultiply(Q.setFromAxisAngle(UP, R() * 6.283)); Object.assign(it, { own, st: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, rag: R(), heap: 0, side: R() < 0.5 ? 1 : -1, t: 0, x0: h.x, z0: h.z }); items.push(it); return it; }
  // lent by a house: p is one of its pieces
  function lend(own, o, p, x, z) { const mo = o.model; if (p.solid) { p.solid = false; mo.stale = true; } const up = mo.live.indexOf(p); if (up >= 0) mo.live.splice(up, 1); houses.tools.place(p); p.st = 5; p.set = true; p.x = x; p.z = z; return make(own, { h: p, o, m: clamp(p.mass * 1.4 + 0.12, 0.12, 1.6) }); }
  const floor = (it) => W.heightAt(it.h.x, it.h.z) + it.flat + 0.02;
  // put down for good, or dropped from `up` metres
  function set(it, up = 0) { const h = it.h; h.q.copy(it.lie); h.y = floor(it) + it.rag * 0.14; if (up > 0) { h.y += up; it.st = 1; it.vy = -2 - R() * 4; it.wx = rnd(6); it.wy = rnd(4); it.wz = rnd(6); } else if (it.rag > 0.55) h.q.premultiply(Q.setFromAxisAngle(A.set(rnd(), 0, rnd()).normalize(), 0.06 + R() * 0.14)); draw(it); }

  // a stretch of road covered with what belongs there. at(u, v) → [x, z], u along it 0 to 1, v across −1 to 1. high: it falls out of the sky
  function spread(own, { list = [], copies = [], at, high = 0 }) {
    const many = phone ? 24 : 46, used = []; for (const o of list) { const M0 = o.model; if (!M0) continue; const want = Math.ceil(many / list.length), by = { wall: [], roof: [], ceil: [], thing: [], bit: [], stud: [], beam: [], stack: [], window: [], door: [] }, away = M0.list.filter((p) => p.st && p.st !== 5 && !p.fixed && !p.pile && !(p.when && o.shows && !o.shows(p))); for (const p of away) (by[p.kind === 'bits' ? 'bit' : p.kind === 'base' ? 'wall' : p.kind] || by.bit).push(p);
      const take = (k, n) => { const l = by[k]; for (let i = 0; i < n && l.length; i++) used.push([o, l.splice((R() * l.length) | 0, 1)[0]]); }; take('thing', want * 0.16); take('wall', want * 0.24); take('roof', want * 0.24); take('ceil', want * 0.06); take('beam', want * 0.08); take('stud', want * 0.08); take('stack', want * 0.05); take('door', 1); take('bit', want * 0.2); }
    for (const [o, p] of used) { const [x, z] = at(R(), rnd(0.96)); set(lend(own, o, p, x, z), high ? high * (0.6 + R()) : 0); }
    const room = copies.length ? Math.max(0, many - used.length) : Math.max(0, Math.min(6, many * 0.5 - used.length)), kinds = copies.length ? copies : ['plank', 'brick', 'leaf', 'log']; for (let i = 0; i < room; i++) { const [x, z] = at(R(), rnd(0.96)), it = copy(own, kinds[i % kinds.length], x, z); if (it) set(it, high ? high * (0.6 + R()) : 0); } if (!copies.length) for (const k of ['log', 'leaf', 'leaf']) { const [x, z] = at(R(), rnd(0.9)), it = copy(own, k, x, z); if (it) set(it, high ? high * (0.6 + R()) : 0); }
  }
  const gone = (it) => { if (it.im) { it.im.setMatrixAt(it.i, NIL); it.im.instanceMatrix.needsUpdate = true; it.im.userData.free.push(it.i); } };
  function drop(which = () => true) { for (let i = items.length; i--;) if (which(items[i])) { gone(items[i]); items.splice(i, 1); } }
  // its time has come: the house's own pieces are let go of (raise.js has them now); the copies fly to (x, y, z) and are not there any more
  function call(own, to) { for (let i = items.length; i--;) { const it = items[i]; if (it.own !== own) continue; if (it.o) { items.splice(i, 1); continue; } it.st = 3; it.t = -it.rag * 0.5; const p = typeof to === 'function' ? to(it) : to; it.to = p; it.from = { x: it.h.x, y: it.h.y, z: it.h.z }; } }

  // ---------------------------------------------------------------- the plow's feeder: what is in front of the blade
  let pushed = [], clink = 0;
  function push(b, dt) {
    let load = 0, n = 0, hit = 0; const v = b.v; pushed.length = 0; clink -= dt;
    for (const it of items) {
      if (it.st === 3) continue; const h = it.h, dx = h.x - b.x, dz = h.z - b.z; if (dx * dx + dz * dz > 130) { if (it.st === 2) let_go(it, 0, 0); continue; } const lx = dx * b.cos - dz * b.sin, lz = dx * b.sin + dz * b.cos, r = Math.min(0.55, it.r * 0.5);
      if (b.down) {
        if (Math.abs(lx) > b.half + 0.1 || lz < 0.6 || lz > b.front + r + 0.25 || h.y > b.y + 2.6) { if (it.st === 2) { if (Math.abs(lx) > b.half) { const s = Math.sign(lx); let_go(it, b.vx * 0.55 + b.cos * s * (1.4 + Math.abs(v) * 0.14), b.vz * 0.55 - b.sin * s * (1.4 + Math.abs(v) * 0.14), 1 + Math.abs(v) * 0.08); } else if (v < 0.4) it.st = 0; } if (it.st !== 2) continue; }
        if (v < -0.2) { if (it.st === 2) { it.st = 0; h.y = floor(it); draw(it); } continue; } if (it.st !== 2) { it.st = 2; it.side = Math.abs(lx) < 0.35 ? it.side : Math.sign(lx); it.slow = 0.55 + it.rag * 0.9; hit += it.m * Math.max(0, v); }
        pushed.push(it); load += it.m; n++; const roll = Math.max(0, v) * dt, nlx = lx + it.side * roll * 0.17 * it.slow * (1 + n * 0.012), nlz = Math.max(lz, b.front + r + it.rag * 0.9); it.heap += ((it.rag * Math.min(1.25, n * 0.05)) - it.heap) * Math.min(1, dt * 5);
        h.x = b.x + nlx * b.cos + nlz * b.sin; h.z = b.z - nlx * b.sin + nlz * b.cos; h.y = floor(it) + it.heap + Math.abs(Math.sin(it.t * 3 + it.rag * 9)) * 0.12 * clamp(v / 6); it.t += roll; h.q.premultiply(Q2.setFromAxisAngle(A.set(b.cos, it.side * 0.4, -b.sin).normalize(), roll / Math.max(0.5, it.r) * (0.35 + it.rag * 0.5))); draw(it);
      } else if (Math.abs(lx) < 1.85 && Math.abs(lz) < 3 && h.y < b.y + 1 && it.st !== 1 && Math.abs(v) + Math.hypot(b.vx, b.vz) > 1.5) { const s = Math.sign(lx) || it.side; let_go(it, b.vx * (0.5 + R() * 0.4) + b.cos * s * (1 + R() * 2), b.vz * (0.5 + R() * 0.4) - b.sin * s * (1 + R() * 2), 1 + R() * 1.6); on.kick?.(it, Math.abs(v)); }
    }
    // the cars too: real ones, and heavy
    if (b.down) for (const c of junk.list) { if (c.carry || c.drive || c.hop > 1 || c.z < -9000) continue; const dx = c.x - b.x, dz = c.z - b.z; if (dx * dx + dz * dz > 90) continue; const lx = dx * b.cos - dz * b.sin, lz = dx * b.sin + dz * b.cos, al = Math.abs(Math.cos(c.yaw - b.yaw)), deep = c.S.HL * al + c.S.HW * (1 - al), wide = c.S.HW * al + c.S.HL * (1 - al); if (lz < 1.5 || lz - deep * 0.82 > b.front || Math.abs(lx) > b.half + wide * 0.7 || v < 0.3) continue;
      const need = b.front + deep * 0.82 - lz, s = Math.sign(lx) || 1, side = v * 0.3 * s; c.x += b.sin * need + b.cos * side * dt; c.z += b.cos * need - b.sin * side * dt; c.vx = b.vx + b.cos * side; c.vz = b.vz - b.sin * side; c.w += (s * 0.5 * Math.min(1, v / 5) - c.w) * Math.min(1, dt * 3); c.awake = true; c.dirty = true; load += 3.2; if (!c.plowed || c.plowed < on.time() - 0.6) on.car?.(c, v); c.plowed = on.time(); }
    if (hit > 1 && clink <= 0) { clink = 0.07; on.clink?.(clamp(hit / 22), b); } return load;
  }
  function let_go(it, vx, vz, vy = 0) { it.st = 1; it.vx = vx + rnd(0.6); it.vz = vz + rnd(0.6); it.vy = vy; it.wx = rnd(5); it.wy = rnd(3); it.wz = rnd(5); }
  function update(dt) {
    for (let i = items.length; i--;) { const it = items[i], h = it.h;
      if (it.o && it.h.st !== 5) { items.splice(i, 1); continue; }          // (the house has taken it back: REBUILD, a run, another storm)
      if (it.st === 1) { it.vy -= 15 * dt; h.x += it.vx * dt; h.y += it.vy * dt; h.z += it.vz * dt; const w = Math.hypot(it.wx, it.wy, it.wz); if (w > 0.05) h.q.premultiply(Q.setFromAxisAngle(A.set(it.wx / w, it.wy / w, it.wz / w), w * dt)); const g = floor(it); if (h.y <= g) { h.y = g; if (it.vy < -5) { on.fell?.(it, -it.vy); it.vy *= -0.22; it.vx *= 0.5; it.vz *= 0.5; } else { it.vy = 0; const f = Math.exp(-6 * dt); it.vx *= f; it.vz *= f; it.wx *= f; it.wy *= f; it.wz *= f; A.set(0, 1, 0); h.q.slerp(it.lie, Math.min(1, dt * 11)); if (Math.hypot(it.vx, it.vz) < 0.25 && h.q.angleTo(it.lie) < 0.05) it.st = 0; } } draw(it); }
      else if (it.st === 3) { it.t += dt * 1.25; if (it.t < 0) { h.x = it.from.x + rnd(0.05); h.y = it.from.y + R() * 0.08; h.z = it.from.z + rnd(0.05); draw(it); continue; } const k = Math.min(1, it.t / 0.9), e = k * k * (3 - 2 * k), q = Math.sin(k * Math.PI); h.x = it.from.x + (it.to.x - it.from.x) * e + Math.sin(k * 5 + it.rag * 6) * q * 3; h.z = it.from.z + (it.to.z - it.from.z) * e + Math.cos(k * 5 + it.rag * 6) * q * 3; h.y = it.from.y + (it.to.y - it.from.y) * e + q * 7; h.q.premultiply(Q.setFromAxisAngle(A.set(0.4, 0.8, 0.4).normalize(), dt * 9 * it.side)); it.s = 1 - clamp((k - 0.8) / 0.2); draw(it); if (k >= 1) { gone(it); items.splice(i, 1); } }
      else if (it.st === 0 && it.jolt > 0) { const a = it.jolt; h.y = floor(it) + it.rag * 0.14 + R() * a * 0.35; draw(it); it.jolt = 0; it.was = true; } else if (it.was) { it.was = false; h.y = floor(it) + it.rag * 0.14; draw(it); } }
    for (const m of touched) houses.tools.flush(m); touched.clear();
  }
  // you are on its stretch: what is still lying there starts to shake
  function stir(own, a) { for (const it of items) if (it.own === own && it.st === 0) it.jolt = a; }
  void T; void d; return { items, spread, push, update, call, drop, stir, copy, set, lend, get pushed() { return pushed.length; }, of: (own) => items.filter((i) => i.own === own) };
}
