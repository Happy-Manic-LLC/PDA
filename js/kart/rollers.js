// Go-kart test: the giant ball and the steel barrels. Real weights: they roll, bounce, lean on slopes, knock down fences and
// signs, shove and dent junk cars, and get shoved by whoever drives into them. Bodies are a ball (one point touches the
// ground at a time) or a barrel (two rims of points); everything else about them is the same.
import * as THREE from 'three';
import { canvasTex, rng } from './mesh.js';

export const BALL = 1.85, BAR = { r: 0.98, h: 1.3 };                      // the ball's radius; a barrel's radius and half its length
const G = 13.5, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), FONT = (s) => `${s}px "Alfa Slab One", Impact, sans-serif`;
const KIND = { ball: { m: 1.7, I: 1.7 * BALL * BALL * 0.5, e: 0.52, mu: 0.9, drag: 0.1, spin: 0.16, R: BALL }, barrel: { m: 1.0, I: 1.05, e: 0.3, mu: 0.55, drag: 0.08, spin: 0.35, R: 1.63 } };
const RIM = [1, -1].flatMap((s) => Array.from({ length: 8 }, (_, i) => new THREE.Vector3(Math.cos(i * Math.PI / 4) * BAR.r, s * BAR.h, Math.sin(i * Math.PI / 4) * BAR.r)));
const V = () => new THREE.Vector3();

export function buildRollers(scene, { T, W, junk, props, timber, spots, on, ART }) {
  const ballMat = new THREE.MeshLambertMaterial({ map: canvasTex(1024, 512, (g, w, h) => {
    const c = ['#c3201c', '#efe8d8', '#ffc81e', '#1f5fae', '#ff4fa0', '#efe8d8']; for (let i = 0; i < 12; i++) { g.fillStyle = c[i % 6]; g.fillRect(i * w / 12, 0, w / 12 + 1, h); }
    g.fillStyle = '#17130c'; g.fillRect(0, h * 0.37, w, h * 0.26); g.fillStyle = '#ffc81e'; g.fillRect(0, h * 0.385, w, h * 0.012); g.fillRect(0, h * 0.603, w, h * 0.012); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = FONT(74); for (const [i, s] of ART.entries()) { g.fillStyle = i % 2 ? '#ff4fa0' : '#ffffff'; g.fillText(s, (i + 0.5) * w / ART.length, h * 0.505, w / ART.length - 40); }
    for (const y of [0, h - 46]) { g.fillStyle = '#17130c'; g.fillRect(0, y, w, 46); } const R = rng(5); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(70,50,30,${R() * 0.16})`; g.beginPath(); g.ellipse(R() * w, R() * h, 3 + R() * 22, 2 + R() * 6, R() * 3, 0, 7); g.fill(); }
  }) }), ballGeo = new THREE.SphereGeometry(BALL, 36, 24);
  const steel = (paint, ink, say, n) => new THREE.MeshLambertMaterial({ map: canvasTex(512, 256, (g, w, h) => { const R = rng(n); g.fillStyle = paint; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.fillRect(0, h * 0.3, w, h * 0.4); g.fillStyle = paint; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = FONT(56); g.fillText(say, w * 0.25, h * 0.51, w * 0.44); g.fillText(say, w * 0.75, h * 0.51, w * 0.44); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${R() < 0.6 ? '110,58,26' : '30,26,24'},${R() * 0.45})`; g.beginPath(); g.ellipse(R() * w, R() * h, 1 + R() * 9, 1 + R() * 14, 0, 0, 7); g.fill(); } }) });
  const bars = [['#3f6f9a', '#efe8d8', 'NOT SODA'], ['#c9a21c', '#17130c', 'PROBABLY SODA'], ['#a83226', '#efe8d8', 'EMPTY-ISH']].map((q, i) => steel(...q, 9 + i)), lid = new THREE.MeshLambertMaterial({ color: '#7d7f80' });
  // a barrel's outline, turned: two rolled rims and two ribs
  const barGeo = new THREE.LatheGeometry([[0.9, -1.2], [0.9, -1.3], [0.98, -1.3], [0.98, -1.2], [0.93, -1.17], [0.93, -0.5], [0.98, -0.44], [0.93, -0.38], [0.93, 0.38], [0.98, 0.44], [0.93, 0.5], [0.93, 1.17], [0.98, 1.2], [0.98, 1.3], [0.9, 1.3], [0.9, 1.2]].map(([x, y]) => new THREE.Vector2(x, y)), 26), capGeo = new THREE.CylinderGeometry(0.91, 0.91, 2.4, 22);
  const list = spots.map((s, n) => {
    const K = KIND[s.kind], ball = s.kind === 'ball', mesh = new THREE.Mesh(ball ? ballGeo : barGeo, ball ? ballMat : bars[n % 3]); mesh.castShadow = mesh.receiveShadow = true; if (!ball) { const c = new THREE.Mesh(capGeo, lid); c.castShadow = false; mesh.add(c); } scene.add(mesh);
    return { n, s, K, ball, mesh, p: V(), v: V(), w: V(), q: new THREE.Quaternion(), awake: false, still: 0, cool: 0, air: 0, by: null, x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, speed: 0, big: true, hl: ball ? 1.5 : 1.1, hw: ball ? 1.5 : 1.1 };
  });
  const place = (o) => { const { s } = o, y = W.heightAt(s.x, s.z); o.p.set(s.x, y + (o.ball ? BALL : s.lie ? BAR.r : BAR.h) + (s.up || 0), s.z); o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.q.setFromEuler(new THREE.Euler(s.lie ? Math.PI / 2 : 0, s.yaw || 0, 0, 'YXZ')); if (o.ball) o.q.setFromEuler(new THREE.Euler(0.12, s.yaw || 0, 0.1)); o.awake = false; o.still = 0; o.by = null; draw(o); };
  const draw = (o) => { o.mesh.position.copy(o.p); o.mesh.quaternion.copy(o.q); };
  const r = V(), n = V(), a = V(), b = V(), t = V(), ax = V(), dq = new THREE.Quaternion(), hits = [];
  const wake = (o) => { o.awake = true; o.still = 0; };
  // a push `j` along `d` at `arm` from its middle
  const push = (o, arm, d, j) => { o.v.addScaledVector(d, j / o.K.m); o.w.addScaledVector(a.crossVectors(arm, d), j / o.K.I); };
  // what is under a point: the ground, or the top of a car if it is over one
  function floor(x, y, z) { let h = W.heightAt(x, z); for (const c of junk.list) if ((c.x - x) ** 2 + (c.z - z) ** 2 < 30) { const q = c.top(x, z); if (q !== null && q > h && y > q - 0.75) { h = q; floor.car = c; } } return h; }
  function slope(x, z) { const e = 0.6; return n.set(W.heightAt(x - e, z) - W.heightAt(x + e, z), 2 * e, W.heightAt(x, z - e) - W.heightAt(x, z + e)).normalize(); }
  // one point of it against the ground
  function touch(o, arm, h, share) {
    const x = o.p.x + arm.x, y = o.p.y + arm.y, z = o.p.z + arm.z; floor.car = null; const g = floor(x, y, z); if (g <= y) return false; const car = floor.car; if (car) n.set(0, 1, 0); else slope(x, z); const pen = (g - y) * n.y;
    b.crossVectors(o.w, arm).add(o.v); const vn = b.dot(n), rn = a.crossVectors(arm, n).lengthSq(), k = 1 / (1 / o.K.m + rn / o.K.I); let j = 0;
    if (vn < 0) { j = -(1 + (vn < -1.6 ? o.K.e : 0)) * vn * k * share; push(o, arm, n, j); if (vn < -2.2) thump(o, -vn, x, g, z, car); }
    b.crossVectors(o.w, arm).add(o.v); t.copy(b).addScaledVector(n, -b.dot(n)); const vt = t.length(); if (vt > 1e-3) { t.multiplyScalar(-1 / vt); const rt = a.crossVectors(arm, t).lengthSq(); push(o, arm, t, Math.min(vt / (1 / o.K.m + rt / o.K.I), o.K.mu * (j + o.K.m * G * h * share))); }
    o.p.addScaledVector(n, Math.min(pen, 0.6) * 0.3 * share); return true;
  }
  const mine = (o, fn) => on.as(o.by || on.me, fn);
  function thump(o, v, x, y, z, car) { if (car && v > 2.5) junk.press(car, x, z, o.ball ? 1.3 : 0.9, clamp(v * 0.075, 0.1, 0.9)); if (o.cool > 0) return; o.cool = 0.14; mine(o, () => on.land(o, v, x, y, z, !!car)); }
  // into something that stands still: walls, rocks, big trees. Little trees go down, soft things are rolled flat
  function walls(o) {
    const R = o.ball ? BALL * 0.96 : 1.1; for (const h of W.collide(o.p.x, o.p.z, R, hits, o.p.y - (o.ball ? BALL : 0.98) + 0.5)) {
      const c = h.c, vn = o.v.x * h.nx + o.v.z * h.nz; if (c?.soft) { if (vn < -1) mine(o, () => on.flatten(c.soft, o.v.x, o.v.z)); continue; } if (c?.type === 'circle' && c.r < 0.11) continue;
      if (c?.tree && !c.tree.big && vn < -3.5) { const s = { vx: o.v.x, vz: o.v.z, pv: 0 }; if (mine(o, () => timber.hit(c.tree, h, s))) { o.v.x = s.vx * 0.93; o.v.z = s.vz * 0.93; continue; } }
      o.p.x += h.nx * h.depth; o.p.z += h.nz * h.depth; if (vn < 0) { n.set(h.nx, 0, h.nz); r.set(-h.nx * R, 0, -h.nz * R); const e = o.ball ? 0.62 : 0.35; o.v.addScaledVector(n, -(1 + e) * vn); if (vn < -1.5 && o.cool <= 0) { o.cool = 0.14; mine(o, () => on.wall(o, -vn, o.p.x + r.x, o.p.y, o.p.z + r.z, h.kind)); } }
    }
    for (const c of junk.list) { if ((c.x - o.p.x) ** 2 + (c.z - o.p.z) ** 2 > 49) continue; const top = c.top(o.p.x, o.p.z); if (top !== null && o.p.y - o.K.R * 0.45 > top) continue; if (o.p.y - (o.ball ? BALL : 0.98) > c.y + Math.max(0.5, junk.high(c) - 0.1)) continue;
      const q = junk.inside(c, o.p.x, o.p.z, o.ball ? 1.5 : 1.0); if (!q) continue; o.p.x += q.nx * q.depth * 0.8; o.p.z += q.nz * q.depth * 0.8; const vn = (o.v.x - c.vx) * q.nx + (o.v.z - c.vz) * q.nz; if (vn >= 0) continue; const heavy = o.ball ? 0.62 : 0.4; o.v.x -= q.nx * vn * 1.3 * (1 - heavy * 0.5); o.v.z -= q.nz * vn * 1.3 * (1 - heavy * 0.5); c.by = o.by || on.me; junk.shoved(c, -q.nx, -q.nz, q.px, q.pz, -vn * heavy); if (vn < -4 && o.ball) { junk.press(c, q.px, q.pz, 1.0, clamp(-vn * 0.03, 0, 0.6)); o.v.y += -vn * 0.16; } if (vn < -1.5 && o.cool <= 0) { o.cool = 0.14; mine(o, () => on.car(o, -vn, q.px, c.y + 0.7, q.pz)); } }
  }
  // the point on a barrel's middle line nearest to `c` (a ball: its middle)
  const spine = (o, c, to) => { if (o.ball) return to.copy(o.p); ax.set(0, 1, 0).applyQuaternion(o.q); return to.copy(o.p).addScaledVector(ax, clamp(a.subVectors(c, o.p).dot(ax), -0.75, 0.75)); };
  const s1 = V(), s2 = V(), box = V(), d3 = V();
  // whoever drives into it. A truck is a box; what is behind the hit is its weight
  function driver(o, d) {
    const X = d.x + (d.ox || 0), Y = d.y + (d.oy || 0), Z = d.z + (d.oz || 0), far = o.K.R + (d.tank ? 5.9 : d.big ? 3.6 : 1.3); if ((o.p.x - X) ** 2 + (o.p.z - Z) ** 2 > far * far || Math.abs(o.p.y - Y - 1.5) > 5.5) return;
    const sy = Math.sin(d.yaw), cy = Math.cos(d.yaw), HW = d.tank ? 2.35 : d.big ? 1.62 : 0.55, HL = d.tank ? 4.85 : d.big ? 2.7 : 0.85, lo = d.big ? 0.35 : 0.05, hi = d.big ? 3.0 : 0.95, R = o.ball ? BALL : BAR.r; box.set(X, Y + 1.2, Z); spine(o, box, s1); const dx = s1.x - X, dz = s1.z - Z, dy = s1.y - Y, lx = dx * cy - dz * sy, lz = dx * sy + dz * cy, qx = clamp(lx, -HW, HW), qz = clamp(lz, -HL, HL), qy = clamp(dy, lo, hi);
    let ex = lx - qx, ey = dy - qy, ez = lz - qz, l = Math.hypot(ex, ey, ez), deep; if (l >= R) return; if (l > 1e-4) { ex /= l; ey /= l; ez /= l; deep = R - l; } else { const kx = HW - Math.abs(lx), kz = HL - Math.abs(lz); ey = 0; if (kx < kz) { ex = Math.sign(lx) || 1; ez = 0; deep = kx + R; } else { ex = 0; ez = Math.sign(lz) || 1; deep = kz + R; } }
    n.set(ex * cy + ez * sy, ey, -ex * sy + ez * cy); wake(o); o.by = d; const M = d.tank ? 60 : d.big ? 9 : 1.5, up = n.y < -0.55; o.p.addScaledVector(n, up ? deep * 0.2 : deep);
    if (up) { if (d.big) { d.vy = Math.max(d.vy, Math.min(6, -d.vy * 0.5 + 1.5)); d.y += deep * 0.25; } }                // (it came down on top of it)
    r.copy(s1).sub(o.p).addScaledVector(n, -R); a.crossVectors(o.w, r); const rel = (d.vx - o.v.x - a.x) * n.x + ((d.air ? d.vy : 0) - o.v.y - a.y) * n.y + (d.vz - o.v.z - a.z) * n.z; if (rel <= 0) return;
    const j = 1.55 * rel / (1 / M + 1 / o.K.m); d3.copy(n); if (o.ball) o.v.addScaledVector(n, j / o.K.m); else { o.v.addScaledVector(n, j / o.K.m); o.w.addScaledVector(a.crossVectors(r, n), j * 0.6 / o.K.I); } if (rel > 3 && !up && o.cool <= 0 && o.air < 0.2) { o.v.y += (rel - 2) * (d.big ? 0.36 : 0.12) * (0.8 + Math.random() * 0.4); if (!o.ball) o.w.add(a.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(rel * 0.7)); }
    d.vx -= d3.x * j / M * 0.8; d.vz -= d3.z * j / M * 0.8; if (rel > 1.2 && o.cool <= 0) { o.cool = 0.18; on.as(d, () => on.ram(o, rel, s1.x - d3.x * R, s1.y - d3.y * R, s1.z - d3.z * R)); }
  }
  function pair(o, u) {
    if (o.p.distanceToSquared(u.p) > (o.K.R + u.K.R) ** 2) return; spine(o, u.p, s1); spine(u, s1, s2); spine(o, s2, s1); d3.subVectors(s1, s2); const l = d3.length() || 1, R = (o.ball ? BALL : BAR.r) + (u.ball ? BALL : BAR.r); if (l >= R) return; d3.multiplyScalar(1 / l); const k = u.K.m / (o.K.m + u.K.m); o.p.addScaledVector(d3, (R - l) * k); u.p.addScaledVector(d3, -(R - l) * (1 - k)); const vn = b.subVectors(o.v, u.v).dot(d3); wake(o); wake(u); u.by ||= o.by; o.by ||= u.by; if (vn >= 0) return;
    const j = -1.45 * vn / (1 / o.K.m + 1 / u.K.m); push(o, r.subVectors(s1, o.p).addScaledVector(d3, o.ball ? 0 : -BAR.r), d3, j); d3.negate(); push(u, r.subVectors(s2, u.p).addScaledVector(d3, u.ball ? 0 : -BAR.r), d3, j); if (vn < -1.2 && o.cool <= 0) { o.cool = u.cool = 0.14; mine(o, () => on.wall(o.ball ? u : o, -vn, s1.x, s1.y, s1.z, 'barrel')); }
  }
  function step(h) {
    for (const o of list) {
      if (!o.awake) continue; o.v.y -= G * h; o.p.addScaledVector(o.v, h); const wl = o.w.length(); if (wl > 14) o.w.multiplyScalar(14 / wl); if (wl > 1e-4) { dq.setFromAxisAngle(t.copy(o.w).multiplyScalar(1 / wl), Math.min(wl, 14) * h); o.q.premultiply(dq).normalize(); }
      o.v.multiplyScalar(Math.exp(-o.K.drag * h)); o.w.multiplyScalar(Math.exp(-o.K.spin * h)); let down = false;
      if (o.ball) { slope(o.p.x, o.p.z); down = touch(o, r.copy(n).multiplyScalar(-BALL), h, 1); }
      else { let k = 0; for (const p of RIM) { r.copy(p).applyQuaternion(o.q); if (o.p.y + r.y < W.heightAt(o.p.x + r.x, o.p.z + r.z) + 0.02) k++; } for (const p of RIM) if (touch(o, r.copy(p).applyQuaternion(o.q), h, 1 / Math.max(1, k * 0.6))) down = true; if (down) o.w.multiplyScalar(Math.exp(-1.0 * h)); }
      o.air = down ? 0 : o.air + h; walls(o);
      if (o.p.z > -28 && Math.abs(o.p.x) > 95) { o.p.x = Math.sign(o.p.x) * 95; if (o.v.x * o.p.x > 0) o.v.x *= -0.6; }          // (the ends of the street)
      const g = W.heightAt(o.p.x, o.p.z); if (o.p.y < g - 3 || !isFinite(o.p.x + o.p.y + o.p.z)) { place(o); continue; }
      if (down && o.v.lengthSq() < 0.05 && o.w.lengthSq() < 0.05) { o.still += h; if (o.still > 0.7) { o.awake = false; o.v.set(0, 0, 0); o.w.set(0, 0, 0); } } else o.still = 0;
    }
    for (let i = 0; i < list.length; i++) for (let k = i + 1; k < list.length; k++) if (list[i].awake || list[k].awake) pair(list[i], list[k]);
  }
  let acc = 0; const restore = () => { for (const o of list) place(o); }; restore();
  return {
    list, restore,
    update(dt, all, cam, far) {
      acc = Math.min(acc + dt, 0.05); const h = 1 / 90; for (const o of list) o.cool -= dt; for (const o of list) for (const d of all) driver(o, d); while (acc >= h) { acc -= h; step(h); }
      for (const o of list) {
        if (o.awake) { draw(o); o.speed = Math.hypot(o.v.x, o.v.z); if (o.speed > 1.2) { Object.assign(o, { x: o.p.x, z: o.p.z, y: o.p.y - (o.ball ? BALL : BAR.r), vx: o.v.x, vz: o.v.z, yaw: Math.atan2(o.v.x, o.v.z), w0: 0, airy: o.air > 0.1 }); mine(o, () => props.visit({ x: o.x, y: o.y, z: o.z, vx: o.vx, vz: o.vz, yaw: o.yaw, w: 0, speed: o.speed, air: o.airy, big: true, hl: o.hl, hw: o.hw })); on.roll(o, dt); } }
        // left somewhere nobody is: it is found and put back
        o.lost = !o.awake && (o.p.x - o.s.x) ** 2 + (o.p.z - o.s.z) ** 2 > 900 && (o.p.x - cam.x) ** 2 + (o.p.z - cam.z) ** 2 > 6400 && (o.s.x - cam.x) ** 2 + (o.s.z - cam.z) ** 2 > 3600 ? (o.lost || 0) + dt : 0; if (o.lost > 15) { o.lost = 0; place(o); }
        o.mesh.visible = (o.p.x - cam.x) ** 2 + (o.p.z - cam.z) ** 2 < far * far;
      }
    },
  };
}
