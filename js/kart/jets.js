// Go-kart test: jets. Now and then one, two or three of them come over low and fast, mostly from behind you, and are gone.
// They are the grand prize (assets/img/prizes/fighter-jet.webp): grey, blue and yellow tails, a gold canopy, a cap on each
// wing. They only fly over: a streak behind each wing, a noise that arrives after they do, and a car alarm or two.
import * as THREE from 'three';
import { Parts, place, canvasTex } from './mesh.js';
import { heightAt } from './world.js';

const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + R() * (b - a), C = 343;
function shapes() {
  const P = new Parts(), G = '#a3a9b1', D = '#5b616b', N = '#22315e';
  // a wing or a fin: a flat shape with a little thickness. pts = its outline (x, z)
  const plate = (pts, t, col, m) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))), g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, t / 2, 0); P.add(g, col, m || null); };
  P.add(new THREE.CylinderGeometry(0.85, 1.05, 7, 12), G, place(0, 0, -1.5, Math.PI / 2, 0, 0, 1.15, 1, 0.85)); P.add(new THREE.CylinderGeometry(0.5, 0.88, 4, 12), G, place(0, 0, 4, Math.PI / 2, 0, 0, 1.1, 1, 0.9)); P.add(new THREE.ConeGeometry(0.52, 3.2, 12), D, place(0, 0, 7.55, Math.PI / 2, 0, 0, 1.1, 1, 0.9));
  P.add(new THREE.IcosahedronGeometry(1, 2), '#e2a516', place(0, 0.72, 3.6, 0.04, 0, 0, 0.52, 0.62, 1.75)); for (const s of [-1, 1]) {
    P.box(0.95, 0.95, 4.6, D, [s * 1.18, -0.2, 0.3]); P.box(0.06, 0.16, 9.5, N, [s * 0.99, 0.28, 0.9]); P.add(new THREE.CylinderGeometry(0.6, 0.72, 2, 12), '#6d5f50', place(s * 0.72, 0, -5.8, Math.PI / 2, 0, 0)); P.add(new THREE.CylinderGeometry(0.42, 0.5, 0.2, 12), '#ff9a3c', place(s * 0.72, 0, -6.82, Math.PI / 2, 0, 0));
    plate([[s * 0.9, 1.8], [s * 5.9, -2.6], [s * 5.9, -4], [s * 0.9, -4.2]], 0.16, G); plate([[s * 0.8, 4.4], [s * 1.7, 1.2], [s * 0.8, 1.2]], 0.12, G); plate([[s * 0.8, -4.4], [s * 3.3, -6.4], [s * 3.3, -7.3], [s * 0.8, -6.9]], 0.12, D);
    P.add(new THREE.CylinderGeometry(0.13, 0.13, 2.6, 8), '#e9ebee', place(s * 5.95, 0, -2.9, Math.PI / 2, 0, 0)); P.add(new THREE.ConeGeometry(0.13, 0.5, 8), N, place(s * 5.95, 0, -1.35, Math.PI / 2, 0, 0));
    const fin = place(s * 1.05, 0.55, 0, 0, 0, s * -0.3).multiply(place(0, 0, 0, 0, 0, Math.PI / 2)); plate([[0, -3.2], [2.5, -5.4], [2.5, -6.5], [0, -6.2]], 0.12, D, fin); plate([[1.85, -4.83], [2.5, -5.4], [2.5, -6.5], [1.85, -6.42]], 0.14, N, fin); plate([[1.95, -4.92], [2.18, -5.12], [2.18, -6.46], [1.95, -6.43]], 0.15, '#f2c21c', fin); }
  return P.bake();
}
const cap = () => canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#dfe3e8'; g.beginPath(); for (let i = 0; i <= 42; i++) { const a = i / 42 * 6.2832, r = i % 2 ? 122 : 106; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); g.fillStyle = '#1c2c62'; g.beginPath(); g.arc(128, 128, 92, 0, 7); g.fill(); g.fillStyle = '#ffd21f'; g.beginPath(); for (const [x, y] of [[150, 46], [78, 142], [122, 142], [104, 212], [182, 108], [136, 108]]) g.lineTo(x, y); g.fill(); });

export function buildJets(scene, { T, d, cam, noise, on }) {
  const geo = shapes(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, transparent: true }), badge = new THREE.MeshLambertMaterial({ map: cap(), transparent: true, alphaTest: 0.3, fog: false, side: THREE.DoubleSide }), glow = new THREE.MeshBasicMaterial({ color: '#ffb25a', fog: false, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });
  // the streaks: thin near the wing, wider and fainter behind
  const L = 190, streak = (() => { const g = new THREE.BufferGeometry(), pos = [], col = [], idx = [], n = 10; for (const s of [-1, 1]) for (const up of [0, 1]) { const o = pos.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, w = 0.12 + t * 1.7, z = -3.6 - t * L, a = 0.55 * Math.min(1, t * 14) * (1 - t) ** 1.4; for (const k of [-1, 1]) { pos.push(s * 5.95 + (up ? 0 : k * w), up ? k * w : 0, z); col.push(1, 0.97, 0.92, a); } if (i < n) idx.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3); } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); return g; })(), air = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const list = [0, 1, 2].map(() => { const g = new THREE.Group(), b = new THREE.Group(); g.scale.setScalar(1.5); g.add(b); b.add(new THREE.Mesh(geo, mat)); for (const s of [-1, 1]) for (const y of [0.1, -0.1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), badge); m.rotation.set(-Math.PI / 2, 0, 0); m.position.set(s * 3.5, y, -2.3); b.add(m); } for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.42, 4.2, 8, 1, true), glow); f.rotation.x = -Math.PI / 2; f.position.set(s * 0.72, 0, -9); b.add(f); } const w = new THREE.Mesh(streak, air); g.add(w); g.visible = false; g.traverse((m) => { m.frustumCulled = false; }); scene.add(g); return { g, b, w, on: false, x: 0, y: 0, z: 0, back: 0, side: 0, up: 0, roll: 0 }; });
  const s = { live: false, t: 0, next: 25, yaw: 0, v: 135, x: 0, y: 0, z: 0, n: 0, seen: 0, passed: false, alarm: 0, beeps: 0, car: null }, later = () => { s.next = T.hood.jetsEvery * rnd(0.5, 1.5); };
  // (they come in level, and climb away)
  const high = (u) => Math.max(0, u - s.d0) * 0.018;
  function send(o = {}) {
    const look = cam.matrixWorld.elements, face = Math.atan2(-look[8], -look[10]); Object.assign(s, { live: true, t: 0, passed: false, yaw: o.yaw ?? face + (R() < 0.5 ? rnd(-0.4, 0.4) : Math.PI + rnd(-0.35, 0.35)), v: rnd(120, 150), n: o.n || (R() < 0.35 ? 1 : R() < 0.6 ? 2 : 3), y: Math.max(0, d.y) + (o.y ?? rnd(27, 37)) }); s.d0 = Math.cos(s.yaw - face) > 0 ? 460 : 820; const off = o.off ?? rnd(-30, 30), fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); const lead = s.d0 / s.v; s.x = d.x + d.vx * lead + fz * off - fx * s.d0; s.z = d.z + d.vz * lead - fx * off - fz * s.d0; s.trick = R() < 0.4 ? lead + rnd(0.6, 1.4) : 99;
    { let top = 0; for (let k = 0; k <= 40; k++) { const u = s.d0 + (k - 12) * 14; top = Math.max(top, heightAt(s.x + fx * u, s.z + fz * u)); } s.y = Math.max(s.y, top + 24); }
    list.forEach((j, i) => { j.on = i < s.n; j.g.visible = false; j.back = [0, 21, 21][i]; j.side = [0, -19, 19][i]; j.up = [0, 1.5, -1][i]; j.roll = 0; j.min = 1e9; }); return true;
  }
  return {
    s, list, send, reset() { s.live = false; cam.far = 340; for (const j of list) { j.on = false; j.g.visible = false; } s.beeps = 0; later(); s.next = Math.min(s.next, 35); },
    update(dt, open, live) {
      if (s.beeps > 0 && (s.alarm -= dt) <= 0) { s.alarm = 0.42; s.beeps--; if (s.car && !s.car.done) noise.honk(s.car.x, s.car.y + 1, s.car.z, 0.2, s.car.n); }
      if (!s.live) { if (live && open && T.hood.jets && (s.next -= dt) <= 0) { send(); later(); } return; }
      s.t += dt; cam.far = 900; const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), e = cam.matrixWorld.elements, ex = e[12], ey = e[13], ez = e[14]; let any = false, close = 0;
      list.forEach((j, i) => {
        if (!j.on) { noise.jet(i, null); return; } const u = s.t * s.v - j.back, wob = Math.sin(s.t * 1.3 + i * 2); j.x = s.x + fx * u + fz * (j.side + wob * 0.8); j.z = s.z + fz * u - fx * (j.side + wob * 0.8); j.y = s.y + j.up + wob * 0.6 + high(u); const l = Math.hypot(j.x - ex, j.y - ey, j.z - ez); if (l < 860) any = true;
        j.g.visible = open && l < 860; j.g.position.set(j.x, j.y, j.z); j.g.rotation.set(-0.02 * clamp((u - s.d0) / 60), s.yaw, 0, 'YXZ'); j.roll = i === 0 && s.t > s.trick ? Math.min(Math.PI * 2, (s.t - s.trick) * 5.2) : wob * 0.12 + j.side * -0.004; j.b.rotation.z = j.roll;
        // what you hear left it a while ago, and comes from there
        let q = s.t, X = j.x, Y = j.y, Z = j.z; for (let k = 0; k < 4; k++) { const r = Math.hypot(X - ex, Y - ey, Z - ez); q = s.t - r / C; const w = q * s.v - j.back; X = s.x + fx * w + fz * j.side; Z = s.z + fz * w - fx * j.side; Y = s.y + j.up + high(w); } const r = Math.hypot(X - ex, Y - ey, Z - ez) || 1, to = (fx * (ex - X) + fz * (ez - Z)) / r;
        noise.jet(i, open && r < 620 ? { x: X, y: Y, z: Z, pitch: clamp(1 / (1 - to * s.v / C * 0.8), 0.6, 1.7), tail: clamp(0.5 - to * 0.6) } : null); close = Math.max(close, clamp(1 - r / 130) ** 1.3 * clamp(0.6 - to)); if (r < 620) any = true;
      });
      if (close > 0.1 && open) on.shake(close * 1.7); if (!s.passed && s.t * s.v > s.d0 + 10) { s.passed = true; s.seen++; on.over(s.n, s.seen); if (open && R() < 0.45) { s.car = on.parked(); s.beeps = s.car ? 9 : 0; s.alarm = 0.5; } } if (s.t > 5 && !any) { s.live = false; cam.far = 340; list.forEach((j, i) => { j.on = false; j.g.visible = false; noise.jet(i, null); }); }
      const o = open ? 1 : 0; mat.opacity = badge.opacity = o;
    },
  };
}
