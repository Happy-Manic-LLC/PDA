// Go-kart test: YOU WON. The first thing you see: the garage, shut, with a big red ribbon round the door. Then you open it:
// the light goes down, a drum roll, the door rolls up on a glow and a lot of fog, there is something in there, it rolls out,
// and the lights come back with a bang. Any key or a tap skips to the end. It plays once a visit; after that it is the
// plain title screen. Nothing here is solid, and nothing is left behind but an open garage.
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';
import { L, heightAt } from './world.js';

const G = L.garage, W = G.x1 - G.x0 - 2.2, X = (G.x0 + G.x1) / 2, Z = G.z1 - 0.14, H = 2.36, N = 5, SH = H / N, RED = '#d3182a';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, lerp = (a, b, k) => a + (b - a) * k;
const DOOR0 = 1.5, DOOR1 = 4.1, ROLL = 4.7, BANG = 6.5, OUT = { x: X + 0.2, z: 13.4 };

export function buildReveal(scene, { d, view, fx, sound, kart, ui, phone }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), root = new THREE.Group(); scene.add(root); root.visible = false;
  // the door: five sections, a ribbon round it
  const secs = Array.from({ length: N }, (_, k) => {
    const P = new Parts(); P.box(W, SH - 0.02, 0.05, '#f6f4ee', [0, 0, 0]); P.box(W, 0.02, 0.04, '#b9b4a6', [0, SH / 2 - 0.005, 0]);
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * W / 6; P.box(W / 6 - 0.22, SH - 0.17, 0.012, k === N - 1 ? '#38485a' : '#e6e2d6', [x, 0, 0.028]); }
    P.box(0.5, SH, 0.02, RED, [0, 0, 0.046]); if (k === 2) P.box(W, 0.34, 0.02, RED, [0, 0, 0.05]); const m = P.mesh(mat); m.castShadow = m.receiveShadow = true; root.add(m); return m;
  });
  const bow = new THREE.Group(); { const P = new Parts(); for (const s of [-1, 1]) { P.add(new THREE.TorusGeometry(0.36, 0.12, 8, 18), RED, new THREE.Matrix4().makeRotationZ(s * 0.35).setPosition(s * 0.52, 0.17, 0.12).multiply(new THREE.Matrix4().makeScale(1.25, 0.72, 1.15))); P.box(0.27, 0.95, 0.05, '#b81222', [s * 0.3, -0.52, 0.07, 0, 0, s * 0.42]); } P.ball(0.2, '#e8273a', [0, 0.08, 0.17], 1); bow.add(P.mesh(mat)); bow.position.set(X, H * 0.5, Z + 0.06); root.add(bow); }
  // what is behind it: a wall of light, and the light coming out along the drive
  const glowTex = canvasTex(256, 128, (g, w, h) => { const q = g.createRadialGradient(w / 2, h * 0.62, 4, w / 2, h * 0.62, w * 0.52); q.addColorStop(0, '#fffdf0'); q.addColorStop(0.3, '#ffe7a0'); q.addColorStop(0.75, '#ffb347'); q.addColorStop(1, '#f08a2a'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(10.77, 2.39), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, fog: false, toneMapped: false })); glow.position.set((G.x0 + G.x1 - 0.16) / 2, 1.245, 4.15); root.add(glow);
  // and the light on the garage's own walls, floor and ceiling: brightest at the back
  const washTex = canvasTex(8, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f08a2a'); q.addColorStop(0.55, '#7a3408'); q.addColorStop(1, '#1c0a02'); g.fillStyle = q; g.fillRect(0, 0, w, h); }), wash = new THREE.Group(), DP = G.z1 - 0.3 - 4.16; { const m = new THREE.MeshBasicMaterial({ map: washTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); wash.userData.m = m; const add = (w, x, y, turn) => { const g = new THREE.Group(), q = new THREE.Mesh(new THREE.PlaneGeometry(w, DP), m); q.rotation.x = -Math.PI / 2; g.add(q); g.rotation.z = turn; g.position.set(x, y, 4.16 + DP / 2); wash.add(g); }; add(10.77, (G.x0 + G.x1 - 0.16) / 2, 0.05, 0); add(10.77, (G.x0 + G.x1 - 0.16) / 2, 2.44, 0); add(2.39, G.x0 + 0.16, 1.245, Math.PI / 2); add(2.39, G.x1 - 0.32, 1.245, Math.PI / 2); root.add(wash); }
  const rayTex = canvasTex(128, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,226,150,0)'); q.addColorStop(1, 'rgba(255,226,150,.85)'); g.fillStyle = q; g.fillRect(0, 0, w, h); const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(0.35, 'rgba(0,0,0,0)'); e.addColorStop(0.65, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = e; g.fillRect(0, 0, w, h); });
  const rays = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 9), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false })); m.position.set(X + (i - 2) * 1.9, 0.1, Z + 4.3); m.rotation.set(-Math.PI / 2, 0, (i - 2) * 0.16); root.add(m); return m; });
  // confetti
  const NC = phone ? 110 : 220, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 0.12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NC), bits = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1); conf.frustumCulled = false; conf.visible = false; scene.add(conf);
  { const C = new THREE.Color(); for (let i = 0; i < NC; i++) { conf.setColorAt(i, C.set(['#ffc81e', '#d3182a', '#2f7fd0', '#f6efdc', '#ff5fa8', '#7ec322'][i % 6])); bits.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), a: Math.random() * 6, s: 4 + Math.random() * 7 }); } }
  function pop() { bits.forEach((b, i) => { const s = i % 2 ? 1 : -1, a = Math.random() * 1.1 + 0.25; b.p.set(OUT.x + s * 3.3, 0.2, OUT.z - 0.8); const v = 5 + Math.random() * 6; b.v.set(-s * Math.cos(a) * v * 0.62, Math.sin(a) * v + 2.4, (Math.random() - 0.35) * 5); }); conf.visible = true; }

  const s = { on: false, st: 'off', t: 0, dim: 1, seen: false }; let banged = false, bowOff = 0, beat = 0;
  const shot = (ex, ey, ez, ax, ay, az, fov) => { view.c.fixed = { eye: [ex, Math.max(ey, heightAt(ex, ez) + 0.25), ez], move: [0, 0, 0], at: [ax, ay, az], fov }; };
  function door(u) { secs.forEach((m, k) => { const c = SH * (k + 0.5) + u * (H + 0.1), over = clamp((c - (H - SH / 2)) / SH); if (over <= 0) { m.position.set(X, c, Z); m.rotation.x = 0; } else { m.position.set(X, H + 0.04 + over * 0.03, Z - Math.max(0, c - H) - 0.02); m.rotation.x = -over * Math.PI / 2; } }); }
  const put = (x, z, yaw, vx = 0, vz = 0) => { d.x = x; d.z = z; d.yaw = yaw; d.vx = vx; d.vz = vz; d.w = 0; d.y = heightAt(x, z); d.air = false; };

  // shut, with the ribbon on
  function shut() { Object.assign(s, { on: true, st: 'shut', t: 0, dim: 0.86, seen: true }); root.visible = true; bow.visible = true; banged = false; bowOff = 0; conf.visible = false; door(0); wash.visible = glow.visible = false; for (const r of rays) r.visible = false; }
  function open() { if (s.st !== 'shut') return; s.st = 'open'; s.t = 0; beat = 0; sound.start(); sound.drumroll(BANG - 0.12); }
  function bang() { if (banged) return; banged = true; s.st = 'show'; s.t = 0; s.dim = 1; door(1); bow.visible = false; sound.hush?.(); sound.fanfare(); pop(); fx.burst(OUT.x, 0.1, OUT.z, 3, 8); ui.flash(); ui.prize(); }
  function skip() { if (s.st === 'open') bang(); }
  function end() { if (!s.on) return; s.on = false; s.st = 'off'; s.dim = 1; root.visible = false; conf.visible = false; view.c.fixed = null; sound.hush?.(); }

  function update(dt) {
    if (!s.on) return; s.t += dt; const t = s.t;
    if (s.st === 'shut') { put(X, 6.4, 0); const b = 1 + Math.sin(t * 2.2) * 0.02; bow.scale.setScalar(b); bow.position.set(X, H * 0.5, Z + 0.06); bow.rotation.set(0, 0, 0); shot(X - 1.9 + Math.sin(t * 0.25) * 0.5, 1.5, 19.2, X, 1.55, Z, 46); return; }
    if (s.st === 'open') {
      s.dim = lerp(0.86, 0.1, sm(0, 1.3, t)) + 0.1 * sm(ROLL, BANG, t); const u = sm(DOOR0, DOOR1, t) * 0.92 + clamp((t - DOOR0) / (DOOR1 - DOOR0)) * 0.08; door(u);
      if (t > DOOR0 - 0.25) { if (!bowOff) { bowOff = 1; sound.clip('pop', 0.8); fx.spark(X, H * 0.5, Z + 0.3, 16, RED); sound.doorroll(DOOR1 - DOOR0 + 0.2); } const q = t - DOOR0 + 0.25; bow.position.set(X + q * 1.6, H * 0.5 + q * 3.4 - q * q * 6.4, Z + 0.1 + q * 2.6); bow.rotation.set(q * 3, q * 2, q * 5); if (q > 1.3) bow.visible = false; }
      const L0 = sm(DOOR0, DOOR1, t), fl = 0.93 + 0.07 * Math.sin(t * 9); wash.visible = glow.visible = true; glow.material.opacity = 1; wash.userData.m.opacity = 0.85 * fl; for (const [i, r] of rays.entries()) { r.visible = true; r.material.opacity = L0 * 0.8 * fl * (0.75 + 0.25 * Math.sin(t * 1.7 + i * 2)); r.scale.y = 0.35 + 0.65 * L0; }
      // fog, from under the door and then off the kart
      beat += dt * (t > DOOR0 && t < ROLL + 1 ? 1 : 0.25); while (beat > 0.035) { beat -= 0.035; const x = X + (Math.random() - 0.5) * W * 0.95; fx.smoke(x, 0.12, Z + 0.1 + Math.random() * 0.5, (Math.random() - 0.5) * 1.5, 2.2 + Math.random() * 3, 0.12, 0.013); }
      const r = sm(ROLL, BANG + 0.5, t), z = lerp(6.2, OUT.z, r), v = (r - sm(ROLL, BANG + 0.5, t - dt)) / Math.max(dt, 1e-3) * (OUT.z - 6.2); put(lerp(X, OUT.x, r), z, 0, 0, v);
      const k = sm(0.6, 4.4, t), low = sm(3.4, 5.4, t); shot(lerp(X - 1.9, X + 0.15, k) + low * 0.9, lerp(1.5, 0.55, k), lerp(19.2, 17.4, k), X, lerp(1.55, 0.85, k), Z, lerp(46, 40, k)); if (t > 1.2) view.c.shake = Math.max(view.c.shake, 0.05 + 0.1 * L0); if (t >= BANG) bang(); return;
    }
    // there it is: once round it, slowly, for as long as you like
    const r = sm(0, 1.1, t); put(OUT.x, OUT.z, 0.55 * r); for (const q of rays) { q.material.opacity = 0.35 * (1 - sm(0, 1.6, t)); q.visible = t < 1.6; } glow.material.opacity = 1 - sm(0.2, 1.6, t); glow.visible = wash.visible = t < 1.6; wash.userData.m.opacity = 0.85 * (1 - sm(0.2, 1.6, t));
    const tall = innerHeight > innerWidth, a = 0.62 + Math.sin(t * 0.22) * 0.85, R = (tall ? 4.3 : 3.7) + 1.1 * Math.exp(-t * 3.5); shot(OUT.x + Math.sin(a) * R, 1.0 + 0.25 * Math.sin(t * 0.3), OUT.z + Math.cos(a) * R, OUT.x, tall ? 0.55 : innerHeight < 500 ? 0.72 : 0.58, OUT.z, 40);
    if (conf.visible) { bits.forEach((b, i) => { b.v.y -= 7 * dt; const dr = Math.exp(-1.9 * dt); b.v.x *= dr; b.v.z *= dr; if (b.v.y < -1.1) b.v.y = -1.1; b.p.addScaledVector(b.v, dt); const h = heightAt(b.p.x, b.p.z) + 0.03; if (b.p.y < h) { b.p.y = h; b.v.set(0, 0, 0); } else b.a += dt * b.s; conf.setMatrixAt(i, M.compose(P.copy(b.p).setX(b.p.x + Math.sin(b.a) * 0.05), Q.setFromEuler(E.set(b.p.y <= h ? Math.PI / 2 : b.a, b.a * 0.6, 0)), S)); }); conf.instanceMatrix.needsUpdate = true; }
  }
  return { s, shut, open, skip, end, update };
}
