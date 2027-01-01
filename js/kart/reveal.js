// Go-kart test: YOU WON. The first thing you see: the garage, shut, with a big red ribbon round the door. Then you open it:
// the light goes down, a drum roll, the door rolls up on a glow and a lot of fog, there is something in there, it rolls out,
// and the lights come back with a bang. Any key or a tap skips to the end. It plays once a visit; after that it is the
// plain title screen. Nothing here is solid, and nothing is left behind but an open garage.
// The same shut door stands behind the choice between the two games (choose), and I MUST MONSTER TRUCK! borrows the door, the bow
// and the light behind it for an opening of its own (truckopen.js).
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';
import { heightAt } from './world.js';
import { G } from './garageplan.js';
import { panel } from './garage.js';

const W = G.DW, X = G.DX, Z = G.z1 - 0.14, H = G.DH, N = 5, SH = H / N, RED = '#d3182a', MX = (G.x0 + G.x1) / 2, IN = 9, BOW = 2.05;          // (IN = where the kart waits; BOW = it has to go round a door for a monster truck)
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, lerp = (a, b, k) => a + (b - a) * k;
const DOOR0 = 1.5, DOOR1 = 4.1, ROLL = 4.7, BANG = 6.5, OUT = { x: X + 0.2, z: 21.2 };
// the bow by itself: the truck takes one with it on its bonnet
export function makeBow(mat) { const P = new Parts(), g = new THREE.Group(); for (const s of [-1, 1]) { P.add(new THREE.TorusGeometry(0.36, 0.12, 8, 18), RED, new THREE.Matrix4().makeRotationZ(s * 0.35).setPosition(s * 0.52, 0.17, 0.12).multiply(new THREE.Matrix4().makeScale(1.25, 0.72, 1.15))); P.box(0.27, 0.95, 0.05, '#b81222', [s * 0.3, -0.52, 0.07, 0, 0, s * 0.42]); } P.ball(0.2, '#e8273a', [0, 0.08, 0.17], 1); g.add(P.mesh(mat)); return g; }

export function buildReveal(scene, { d, view, fx, sound, kart, ui, phone }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), root = new THREE.Group(); scene.add(root); root.visible = false;
  // the door: five sections, a ribbon round it
  const secs = Array.from({ length: N }, (_, k) => { const P = new Parts(); for (let i = 0; i < 6; i++) panel((w, h, dd, hex, x, y, z) => P.box(w, h, dd, hex, [x, y, z]), k, i, (i - 2.5) * W / 6, 0, 0, N); const m = P.mesh(mat); m.castShadow = m.receiveShadow = true; root.add(m); return m; });
  const bow = makeBow(mat); bow.position.set(X, H * 0.5, Z + 0.1); root.add(bow);
  // what is behind it: a wall of light, and the light coming out along the drive
  const glowTex = canvasTex(256, 128, (g, w, h) => { const q = g.createRadialGradient(w / 2, h * 0.62, 4, w / 2, h * 0.62, w * 0.52); q.addColorStop(0, '#fffdf0'); q.addColorStop(0.3, '#ffe7a0'); q.addColorStop(0.75, '#ffb347'); q.addColorStop(1, '#f08a2a'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(G.x1 - G.x0 - 0.5, G.H - 0.1), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, fog: false, toneMapped: false })); glow.position.set(MX, G.H / 2, 4.4); root.add(glow);
  // and the light on the garage's own walls, floor and ceiling: brightest at the back
  const washTex = canvasTex(8, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f08a2a'); q.addColorStop(0.55, '#7a3408'); q.addColorStop(1, '#1c0a02'); g.fillStyle = q; g.fillRect(0, 0, w, h); }), wash = new THREE.Group(), DP = G.z1 - 0.3 - 4.42; { const m = new THREE.MeshBasicMaterial({ map: washTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }); wash.userData.m = m; const add = (w, x, y, turn) => { const g = new THREE.Group(), q = new THREE.Mesh(new THREE.PlaneGeometry(w, DP), m); q.rotation.x = -Math.PI / 2; g.add(q); g.rotation.z = turn; g.position.set(x, y, 4.42 + DP / 2); wash.add(g); }; const w = G.x1 - G.x0 - 0.5, h = G.H - 0.1; add(w, MX, 0.06, 0); add(w, MX, G.H - 0.1, 0); add(h, G.x0 + 0.45, G.H / 2, Math.PI / 2); add(h, G.x1 - 0.45, G.H / 2, Math.PI / 2); root.add(wash); }
  const rayTex = canvasTex(128, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,226,150,0)'); q.addColorStop(1, 'rgba(255,226,150,.85)'); g.fillStyle = q; g.fillRect(0, 0, w, h); const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(0.35, 'rgba(0,0,0,0)'); e.addColorStop(0.65, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = e; g.fillRect(0, 0, w, h); });
  const rays = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 11), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false })); m.position.set(X + (i - 2) * 1.35, 0.1, Z + 5.3); m.rotation.set(-Math.PI / 2, 0, (i - 2) * 0.16); root.add(m); return m; });
  // confetti
  const NC = phone ? 110 : 220, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 0.12), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NC), bits = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1); conf.frustumCulled = false; conf.visible = false; scene.add(conf);
  { const C = new THREE.Color(); for (let i = 0; i < NC; i++) { conf.setColorAt(i, C.set(['#ffc81e', '#d3182a', '#2f7fd0', '#f6efdc', '#ff5fa8', '#7ec322'][i % 6])); bits.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), a: Math.random() * 6, s: 4 + Math.random() * 7 }); } }
  function pop() { bits.forEach((b, i) => { const s = i % 2 ? 1 : -1, a = Math.random() * 1.1 + 0.25; b.p.set(OUT.x + s * 3.3, 0.2, OUT.z - 0.8); const v = 5 + Math.random() * 6; b.v.set(-s * Math.cos(a) * v * 0.62, Math.sin(a) * v + 2.4, (Math.random() - 0.35) * 5); }); conf.visible = true; }

  const s = { on: false, st: 'off', t: 0, dim: 1, seen: false }; let banged = false, bowOff = 0, beat = 0;
  const shot = (ex, ey, ez, ax, ay, az, fov) => { view.c.fixed = { eye: [ex, Math.max(ey, heightAt(ex, ez) + 0.25), ez], move: [0, 0, 0], at: [ax, ay, az], fov }; };
  // where you stand to look at it: far enough back for all of the door, with room over it for what is written there. A phone on its side has
  // less room up there, and one held upright has plenty
  const stand = () => { const tall = innerHeight > innerWidth, flat = !tall && innerHeight < 500; return s.pick ? [[X, 1.7, tall ? 35 : 33], tall ? 3.1 : flat ? 3.0 : 3.35, tall ? 46 : 44] : [[X - 2.6, 1.7, flat ? 33.4 : 32], tall ? 4.4 : flat ? 4.5 : 4.1, 46]; };
  const front = (t) => { const [e, A, f] = stand(); shot(e[0] + Math.sin(t * 0.25) * 0.7, e[1], e[2], X, A, Z, f); };
  function door(u) { secs.forEach((m, k) => { const c = SH * (k + 0.5) + u * (H + 0.1), over = clamp((c - (H - SH / 2)) / SH); if (over <= 0) { m.position.set(X, c, Z); m.rotation.x = 0; } else { m.position.set(X, H + 0.04 + over * 0.03, Z - Math.max(0, c - H) - 0.02); m.rotation.x = -over * Math.PI / 2; } }); }
  const put = (x, z, yaw, vx = 0, vz = 0) => { d.x = x; d.z = z; d.yaw = yaw; d.vx = vx; d.vz = vz; d.w = 0; d.y = heightAt(x, z); d.air = false; };

  // shut, with the ribbon on
  function shut(pick = false) { Object.assign(s, { on: true, st: 'shut', t: s.on && s.st === 'shut' ? s.t : 0, dim: 0.86, seen: s.seen || !pick, pick }); root.visible = true; bow.visible = true; banged = false; bowOff = 0; conf.visible = false; door(0); wash.visible = glow.visible = false; for (const r of rays) r.visible = false; }
  function open() { if (s.st !== 'shut') return; s.st = 'open'; s.t = 0; beat = 0; sound.start(); sound.drumroll(BANG - 0.12); }
  function bang() { if (banged) return; banged = true; s.st = 'show'; s.t = 0; s.dim = 1; door(1); bow.visible = false; sound.hush?.(); sound.fanfare(); pop(); fx.burst(OUT.x, 0.1, OUT.z, 3, 8); ui.flash(); ui.prize(); }
  function skip() { if (s.st === 'open') bang(); }
  function end() { if (!s.on) return; s.on = false; s.st = 'off'; s.dim = 1; root.visible = false; conf.visible = false; view.c.fixed = null; sound.hush?.(); }

  function update(dt) {
    if (!s.on) return; s.t += dt; const t = s.t;
    if (s.st === 'shut') { if (!s.pick) put(X, IN, 0); const b = BOW * (1 + Math.sin(t * 2.2) * 0.02); bow.scale.setScalar(b); bow.position.set(X, H * 0.5, Z + 0.1); bow.rotation.set(0, 0, 0); front(t); return; }
    if (s.st === 'open') {
      s.dim = lerp(0.86, 0.1, sm(0, 1.3, t)) + 0.1 * sm(ROLL, BANG, t); const u = sm(DOOR0, DOOR1, t) * 0.92 + clamp((t - DOOR0) / (DOOR1 - DOOR0)) * 0.08; door(u);
      if (t > DOOR0 - 0.25) { if (!bowOff) { bowOff = 1; sound.clip('pop', 0.8); fx.spark(X, H * 0.5, Z + 0.4, 26, RED); sound.doorroll(DOOR1 - DOOR0 + 0.2); } const q = t - DOOR0 + 0.25; bow.position.set(X + q * 2.4, H * 0.5 + q * 4.6 - q * q * 6.9, Z + 0.15 + q * 4.2); bow.rotation.set(q * 3, q * 2, q * 5); if (q > 1.4) bow.visible = false; }
      const L0 = sm(DOOR0, DOOR1, t), fl = 0.93 + 0.07 * Math.sin(t * 9); wash.visible = glow.visible = true; glow.material.opacity = 1; wash.userData.m.opacity = 0.85 * fl; for (const [i, r] of rays.entries()) { r.visible = true; r.material.opacity = L0 * 0.8 * fl * (0.75 + 0.25 * Math.sin(t * 1.7 + i * 2)); r.scale.y = 0.35 + 0.65 * L0; }
      // fog, from under the door and then off the kart
      beat += dt * (t > DOOR0 && t < ROLL + 1 ? 1 : 0.25); while (beat > 0.035) { beat -= 0.035; const x = X + (Math.random() - 0.5) * W * 0.95; fx.smoke(x, 0.12, Z + 0.1 + Math.random() * 0.5, (Math.random() - 0.5) * 1.5, 2.2 + Math.random() * 3, 0.12, 0.013); }
      const r = sm(ROLL, BANG + 0.5, t), z = lerp(IN, OUT.z, r), v = (r - sm(ROLL, BANG + 0.5, t - dt)) / Math.max(dt, 1e-3) * (OUT.z - IN); put(lerp(X, OUT.x, r), z, 0, 0, v);
      const k = sm(0.6, 4.4, t), low = sm(3.4, 5.4, t); const [e, A, f] = stand(); shot(lerp(e[0], X + 0.15, k) + low * 1.1, lerp(e[1], 0.6, k), lerp(e[2], OUT.z + 4.6, k), X, lerp(A, 2.05, k), Z, lerp(f, 44, k)); if (t > 1.2) view.c.shake = Math.max(view.c.shake, 0.05 + 0.1 * L0); if (t >= BANG) bang(); return;
    }
    // there it is: once round it, slowly, for as long as you like
    const r = sm(0, 1.1, t); put(OUT.x, OUT.z, 0.55 * r); for (const q of rays) { q.material.opacity = 0.35 * (1 - sm(0, 1.6, t)); q.visible = t < 1.6; } glow.material.opacity = 1 - sm(0.2, 1.6, t); glow.visible = wash.visible = t < 1.6; wash.userData.m.opacity = 0.85 * (1 - sm(0.2, 1.6, t));
    const tall = innerHeight > innerWidth, a = 0.62 + Math.sin(t * 0.22) * 0.85, R = (tall ? 4.3 : 3.7) + 1.1 * Math.exp(-t * 3.5); shot(OUT.x + Math.sin(a) * R, 1.0 + 0.25 * Math.sin(t * 0.3), OUT.z + Math.cos(a) * R, OUT.x, tall ? 0.55 : innerHeight < 500 ? 0.72 : 0.58, OUT.z, 40);
    if (conf.visible) { bits.forEach((b, i) => { b.v.y -= 7 * dt; const dr = Math.exp(-1.9 * dt); b.v.x *= dr; b.v.z *= dr; if (b.v.y < -1.1) b.v.y = -1.1; b.p.addScaledVector(b.v, dt); const h = heightAt(b.p.x, b.p.z) + 0.03; if (b.p.y < h) { b.p.y = h; b.v.set(0, 0, 0); } else b.a += dt * b.s; conf.setMatrixAt(i, M.compose(P.copy(b.p).setX(b.p.x + Math.sin(b.a) * 0.05), Q.setFromEuler(E.set(b.p.y <= h ? Math.PI / 2 : b.a, b.a * 0.6, 0)), S)); }); conf.instanceMatrix.needsUpdate = true; }
  }
  // the choice between the two games, in front of the same door. whole = false: the door is the other game's, and there is not much left of it
  function choose(whole = true) { shut(true); root.visible = whole; }
  return { s, shut, choose, open, skip, end, update, parts: { root, secs, bow, door, glow, wash, X, Z, W, H, SH, N, BOW, shot, stand } };
}
