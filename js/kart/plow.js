// Go-kart test: the plow. A huge yellow steel blade on the front of a monster truck, a bit wider than the tires, scratched and dented, with two orange
// lights that flash. It comes down out of the sky with a clang, one button lifts it and drops it, and dropped it scrapes along the road in a shower of
// sparks with whatever was lying there in front of it. What it pushes weighs something: the truck slows, and its nose goes down on its springs.
//
// It knows nothing about houses (putback.js) and nothing about what it pushes: give it feeders, feed((box, dt) => load), and each says how heavy what
// it has in front of the blade is. A shopping cart job can hang it on the same way. The numbers: T.gigs.town (tune.js). The sounds: gigsound.js, plow.
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, rnd = (k = 1) => (R() * 2 - 1) * k, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// where its back is, in front of each truck, and how high the frame is that it hangs on
const MOUNT = { flip: { z: 3.3, arm: 0.92, root: 2.3 }, shaken: { z: 3.72, arm: 1.0, root: 2.55 }, truck: { z: 3.72, arm: 1.0, root: 2.55 } };
export const HALF = 2.34, TALL = 1.42;

export function buildPlow(kit) {
  const { T, W, d, fx, snd, phone } = kit, rig = kit.rig, root = new THREE.Group(), blade = new THREE.Group(), arms = new THREE.Group(), feeds = [], V = new THREE.Vector3(); root.add(arms, blade);
  const s = { fit: false, down: false, k: 0, v: 0, drop: 0, hid: false, load: 0, felt: 0, scrape: 0, owe: 0, t: 0, hit: 0, box: { x: 0, y: 0, z: 0, sin: 0, cos: 1, half: HALF, front: 3.9, v: 0, vx: 0, vz: 0, down: false, lift: 0, boost: 0, yaw: 0 } };
  const YEL = '#f4b41a', DK = '#2a2c30', ST = '#8f979e', mat = new THREE.MeshLambertMaterial({ vertexColors: true });

  // ---------------------------------------------------------------- the blade: curled like a wave, and it has met things before
  const dents = Array.from({ length: 15 }, (_, i) => [(-1 + 2 * ((i * 0.618) % 1)) * (HALF - 0.2), 0.16 + ((i * 0.377) % 1) * 1.05, 0.13 + ((i * 0.71) % 1) * 0.2, 0.03 + ((i * 0.53) % 1) * 0.055]);
  const curl = (u, v) => { const x = (u - 0.5) * 2 * HALF, y = v * TALL; let z = -0.3 * Math.sin(Math.PI * clamp(v * 0.93 + 0.02)) + 0.2 * v * v; for (const [a, b, r, k] of dents) { const q = ((x - a) ** 2 + (y - b) ** 2) / (r * r); if (q < 6) z -= k * Math.exp(-q); } z += 0.018 * Math.sin(x * 5.1 + y * 3) * (0.3 + v); return [x, y + (v > 0.93 ? 0.02 * Math.sin(x * 7.3) : 0), z]; };
  const sheet = (back) => { const nx = phone ? 26 : 44, ny = 12, P = [], U = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [x, y, z] = curl(i / nx, j / ny); P.push(x, y, z - (back ? 0.07 : 0)); U.push(back ? 1 - i / nx : i / nx, j / ny); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; I.push(...(back ? [a, c, b, b, c, e] : [a, b, c, b, e, c])); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const paint = (back) => canvasTex(1024, 320, (g, w, h) => {
    g.fillStyle = YEL; g.fillRect(0, 0, w, h); const sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(255,240,170,.35)'); sh.addColorStop(0.5, 'rgba(120,70,0,.12)'); sh.addColorStop(1, 'rgba(60,30,0,.35)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
    // stripes at both ends, and a word somebody put there with a brush
    for (const e of [0, 1]) { g.save(); g.beginPath(); g.rect(e ? w - 118 : 0, 0, 118, h); g.clip(); g.fillStyle = '#17130c'; for (let x = -h; x < 200; x += 62) { const X = e ? w - 118 + x : x; g.beginPath(); g.moveTo(X, h); g.lineTo(X + 31, h); g.lineTo(X + 31 + h, 0); g.lineTo(X + h, 0); g.fill(); } g.restore(); }
    g.save(); g.translate(w / 2, h * 0.47); g.rotate(-0.025); g.font = `900 ${back ? 104 : 168}px Impact, "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#17130c'; g.fillText(back ? 'PUSH GENTLY' : 'SORRY', 0, 0, w - 270); g.restore();
    // what it has been through: paint gone along the bottom and in patches, rust round the patches, and long scratches the way things slide off
    for (let i = 0; i < 46; i++) { const x = R() * w, y = h - R() * R() * h * 0.95, r = 5 + R() * 20, q = g.createRadialGradient(x, y, r * 0.3, x, y, r); q.addColorStop(0, '#5d6268'); q.addColorStop(0.62, '#6f4a2a'); q.addColorStop(1, 'rgba(140,80,30,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, r * (1 + R()), r * 0.7, rnd(1), 0, 7); g.fill(); }
    for (let i = 0; i < 150; i++) { const x = R() * w, y = h * (0.1 + 0.9 * Math.sqrt(R())), l = 20 + R() * 150, a = rnd(0.16) + (x > w / 2 ? 0.1 : -0.1); g.strokeStyle = R() < 0.6 ? `rgba(226,230,233,${0.25 + R() * 0.5})` : `rgba(70,52,30,${0.2 + R() * 0.4})`; g.lineWidth = 0.7 + R() * 2.2; g.beginPath(); g.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); g.lineTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); g.stroke(); }
    const e = g.createLinearGradient(0, h - 42, 0, h); e.addColorStop(0, 'rgba(150,156,162,0)'); e.addColorStop(0.45, '#9aa0a6'); e.addColorStop(1, '#d6dade'); g.fillStyle = e; g.fillRect(0, h - 42, w, 42); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(40,42,46,.4)'; g.fillRect(R() * w, h - 24 + R() * 22, 1 + R() * 3, 6); }
  });
  const shade = (m) => { m.castShadow = !phone; m.receiveShadow = true; return m; }; blade.add(shade(new THREE.Mesh(sheet(false), new THREE.MeshPhongMaterial({ map: paint(false), shininess: 46, specular: '#6a6350' }))), shade(new THREE.Mesh(sheet(true), new THREE.MeshLambertMaterial({ map: paint(true) }))));
  { const P = new Parts(), at = (x, v, dz) => { const [, y, z] = curl(0.5 + x / (2 * HALF), v); return [x, y, z + dz]; };
    P.box(HALF * 2 + 0.06, 0.13, 0.1, '#c3c8cd', [0, 0.05, 0.02, 0.2, 0, 0]); P.box(HALF * 2 + 0.04, 0.11, 0.13, DK, [0, TALL + 0.02, 0.15, -0.2, 0, 0]);          // the edge that does the scraping, and the lip
    for (const x of [-1.75, -1.05, -0.35, 0.35, 1.05, 1.75]) for (let i = 0; i < 4; i++) { const [, y, z] = at(x, 0.14 + i * 0.24, -0.15); P.box(0.09, 0.4, 0.2, '#c98e10', [x, y, z, (i - 1.5) * 0.28, 0, 0]); }
    P.box(HALF * 1.72, 0.17, 0.17, DK, [0, 0.52, -0.5]); for (const x of [-HALF - 0.02, HALF + 0.02]) { P.box(0.05, TALL * 0.95, 0.42, '#d99c12', [x, TALL * 0.48, -0.1]); P.box(0.05, 0.3, 0.05, DK, [x, TALL + 0.1, 0.05]); }
    for (const x of [-1, 1]) { P.cyl(0.06, 0.06, 0.34, DK, [x * (HALF - 0.18), TALL + 0.18, 0.06], 8); P.cyl(0.18, 0.2, 0.08, DK, [x * (HALF - 0.18), TALL + 0.36, 0.06], 14); } blade.add(shade(P.mesh(mat))); }
  // the lights. Each has a glow that is on for half of the time, and they take turns
  const LAMP = [-1, 1].map((x) => { const on = new THREE.MeshBasicMaterial({ color: '#ff8a14', toneMapped: false }), m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.15, 1), on), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,214,140,1)'); q.addColorStop(0.3, 'rgba(255,140,30,.55)'); q.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); m.position.set(x * (HALF - 0.18), TALL + 0.48, 0.06); h.position.copy(m.position); h.scale.setScalar(2.2); blade.add(m, h); return { m, h, on }; });
  // two arms and two rams between the truck and the blade: unit long, stretched from one end to the other
  const bar = (w, c) => { const m = shade(new THREE.Mesh(new THREE.BoxGeometry(w, w, 1), new THREE.MeshLambertMaterial({ color: c }))); arms.add(m); return m; }, rods = [-1, 1].map((x) => ({ x, arm: bar(0.2, YEL), ram: bar(0.15, DK), rod: bar(0.09, '#dfe4e8') })), A = new THREE.Vector3(), B = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const between = (m, a, b) => { V.subVectors(b, a); const l = V.length() || 1e-3; m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Z, V.divideScalar(l)); m.scale.set(1, 1, l); };
  const frame = { m: null }; { const P = new Parts(); P.box(2.0, 0.26, 0.3, DK, [0, 0, 0]).box(0.34, 0.5, 0.34, YEL, [-0.82, 0.06, 0.06]).box(0.34, 0.5, 0.34, YEL, [0.82, 0.06, 0.06]).cyl(0.11, 0.11, 0.5, ST, [-0.82, 0.3, 0.2, 0, 0, Math.PI / 2], 10).cyl(0.11, 0.11, 0.5, ST, [0.82, 0.3, 0.2, 0, 0, Math.PI / 2], 10); frame.m = shade(P.mesh(mat)); arms.add(frame.m); }

  const K = () => MOUNT[kit.vehicle()] || MOUNT.truck;
  // up is clear of the road and tipped back; down is on it. drop: how far up in the sky it still is
  function pose() {
    const q = K(), e = s.k, lift = (1 - e) * 0.86 + s.drop, sink = clamp(-d.pitch * 0.9, -0.2, 0.25) * e; blade.position.set(0, 0.02 + lift + (e > 0.5 ? Math.max(0, sink * 1.6) : 0), q.z + 0.3); blade.rotation.x = -0.3 * (1 - e); arms.visible = s.drop < 0.05; frame.m.position.set(0, q.arm, q.root);
    if (arms.visible) for (const r of rods) { A.set(r.x * 0.82, q.arm - 0.06, q.root + 0.1); B.set(r.x * 1.0, 0.5, -0.5).applyEuler(blade.rotation).add(blade.position); between(r.arm, A, B); A.set(r.x * 0.5, q.arm + 0.22, q.root + 0.12); B.set(r.x * 0.5, 1.08, -0.3).applyEuler(blade.rotation).add(blade.position); between(r.rod, A, B); V.lerpVectors(A, B, 0.56); B.copy(V); between(r.ram, A, B); }
  }
  function home() { const g = rig().group; if (root.parent !== g) g.add(root); }
  // where the blade is, and how it is moving, for whatever it pushes
  function box() { const b = s.box, q = K(); b.sin = Math.sin(d.yaw); b.cos = Math.cos(d.yaw); b.x = d.x; b.y = d.y; b.z = d.z; b.yaw = d.yaw; b.front = q.z + 0.34; b.vx = d.vx; b.vz = d.vz; b.v = d.vx * b.sin + d.vz * b.cos; b.down = s.fit && !s.hid && s.k > 0.75 && s.drop < 0.1; b.lift = d.air ? 1 : 0; b.boost = d.boost || 0; return b; }

  const api = {
    s, root, feed: (fn) => feeds.push(fn), box, get down() { return s.down; }, HALF,
    fit(up = 9) { s.fit = true; s.hid = false; s.drop = up; s.v = 0; s.down = false; s.k = 0; s.load = s.felt = 0; home(); root.visible = true; pose(); },
    strip() { s.fit = s.down = false; s.load = s.felt = 0; root.removeFromParent(); snd.plow?.set(0, 0, 0); },
    hide(v) { s.hid = v; root.visible = !v; if (v) { s.load = 0; snd.plow?.set(0, 0, 0); } else home(); },
    toggle() { api.set(!s.down); }, set(v) { if (!s.fit || s.hid || s.drop > 0.1 || s.down === v) return; s.down = v; snd.plow?.ram(v); },
    // (in the truck's own small steps) what is in front of it holds it back, and pushes its nose down
    step(h) {
      if (!s.fit || s.hid || s.drop > 0.1) return; s.felt += ((s.box.down ? s.load : 0) - s.felt) * (1 - Math.exp(-7 * h)); const on = s.k > 0.75 && !d.air; if (!on) return; const b = s.box, v = d.vx * b.sin + d.vz * b.cos, L = s.felt * T.gigs.town.push * (1 - 0.62 * clamp(d.boost || 0)); if (Math.abs(v) < 0.05) return;
      const drag = (1.1 + 0.05 * Math.abs(v) + (v > 0 ? L * (3.3 + 0.66 * v) : 0)) * h, k = Math.min(1, drag / Math.abs(v)); d.vx -= b.sin * v * k; d.vz -= b.cos * v * k; if (v > 0) { d.pv -= Math.min(1.2, L) * 3.1 * h * sst(0, 4, v); d.labour = Math.max(d.labour || 0, clamp(L * 0.55)); }
    },
    update(dt) {
      if (!s.fit || s.hid) return; home(); s.t += dt; s.hit -= dt;
      if (s.drop > 0) { s.v += 34 * dt; s.drop -= s.v * dt; if (s.drop <= 0) { s.drop = 0; d.pv -= 1.15; d.vy -= 0.8; api.on.clang?.(); } }
      const to = s.down ? 1 : 0, was = s.k; s.k = clamp(s.k + Math.sign(to - s.k) * dt * (s.down ? 4.6 : 2.6), Math.min(was, to), Math.max(was, to)); if (was < 1 && s.k >= 1) { snd.plow?.land(); const b = box(); if (!d.air) for (let i = 0; i < 3; i++) { const x = rnd(HALF); fx.spark(d.x + b.sin * b.front + b.cos * x, W.heightAt(d.x, d.z) + 0.1, d.z + b.cos * b.front - b.sin * x, 7, '#ffb340'); } kit.eye?.kick?.(3.4); }
      pose(); const b = box(); let load = 0; for (const f of feeds) load += f(b, dt) || 0; s.load = b.down ? clamp(load / 7, 0, 1.5) : 0;
      // steel on the road: sparks. On grass and dirt, grass and dirt
      const scrape = b.down && !d.air ? clamp(Math.abs(b.v) / 9) : 0; s.scrape = scrape; snd.plow?.set(scrape, s.load, clamp(b.v / 22)); if (scrape > 0.05) {
        s.owe += dt * (phone ? 50 : 115) * scrape * (0.65 + 0.35 * Math.min(1, s.load * 2)); while (s.owe >= 1) { s.owe--; const x = rnd(HALF), px = d.x + b.sin * b.front + b.cos * x, pz = d.z + b.cos * b.front - b.sin * x, surf = W.surfAt(px, pz), y = W.heightAt(px, pz) + 0.07, hard = surf === 3 || surf === 4 || surf === 10, side = x / HALF;
          if (hard) { const q = 0.25 + R() * 0.55, up = 0.5 + R() * 2.6; fx.emit(px, y, pz, b.vx * q + b.cos * side * (1.5 + R() * 4) + rnd(0.8), up, b.vz * q - b.sin * side * (1.5 + R() * 4) + rnd(0.8), R() < 0.3 ? '#fff3c8' : R() < 0.6 ? '#ffc04a' : '#ff8a1e', 0.035 + R() * 0.045, 0.22 + R() * 0.4, { f: 9 }); }
          else if (R() < 0.55) fx.emit(px, y, pz, b.vx * 0.5 + b.cos * side * 3 + rnd(1), 1 + R() * 2, b.vz * 0.5 - b.sin * side * 3 + rnd(1), surf === 0 ? (R() < 0.5 ? '#5f8a35' : '#7a5a38') : '#a98359', 0.05 + R() * 0.07, 0.7, { f: 9 }); } }
      const f = (s.t * 2.1) % 1; LAMP.forEach((l, i) => { const a = (f + i * 0.5) % 1, k = a < 0.34 ? 1 : 0; l.on.color.setRGB(k ? 1.7 : 0.5, k ? 0.72 : 0.2, k ? 0.1 : 0.02); l.h.material.opacity = k ? 0.95 : 0; l.h.visible = !!k; });
    },
    on: {},
  };
  return api;
}
