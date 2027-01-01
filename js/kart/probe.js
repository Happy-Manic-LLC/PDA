// Go-kart test: the CAP CYCLONE PROBE. Soda barrels strapped into a drum, on a trailer (trailer.js), parked somewhere new each time a
// warning starts. Back the monster truck up to it, hitch it, get ahead of the tornado, stop, unhitch: the legs go down, the lid slides
// back, the rack comes up and the lights go green. When the wind there is strong enough it fires by itself: bottle caps the size of a
// plate, each with a light and four little fins. The ones that reach the funnel ride up in it and report how high; what is left of
// them comes down all over the place.
import * as THREE from 'three';
import * as W from './world.js';
import { Parts, place } from './mesh.js';
import { BRANDS, BRAND_COLOR } from './caps.js';
import { game } from './store.js';
const STEEL = ['#d3d8dc', '#f0862a'];          // (I MUST MONSTER TRUCK! has no bottle caps: there they are plain sensors)
import { buildTrailer, createTrailer, wrap, LEN } from './trailer.js';
import { buildReach } from './reach.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (k = 1) => (Math.random() * 2 - 1) * k, sst = (v) => v * v * (3 - 2 * v), ease = (r, dt) => 1 - Math.exp(-r * dt);
export const FIRE = [18, 24, 30, 37, 45, 54];                // how far from the funnel it goes off, for each strength (metres; T.trailer.fire is the EF2 one)
const MOST = 24, HIGH = 300, BLINK = 60;

export function buildProbe(scene, { T, d, S, storm, fx, phone, mat, junk, gear, on }) {
  const car = buildTrailer(mat), g = car.group; g.visible = false; scene.add(g);
  // so that you can find it: an orange weather balloon on a string, tied to it
  const sky = new THREE.Group(); scene.add(sky); sky.visible = false; { const P = new Parts(); P.ball(1.5, '#ff7a1a', [0, 15, 0, 0, 0, 0, 1, 1.12, 1], 3).cyl(0.02, 0.2, 0.3, '#d9560c', [0, 13.3, 0], 8).cyl(0.025, 0.025, 11.6, '#f6efdc', [0, 7.5, 0], 4).box(1.1, 0.34, 0.03, '#f6efdc', [0, 11.6, 0]); sky.add(P.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#7a2a00', emissiveIntensity: 0.4 }))); }

  // ---------------------------------------------------------------- the sensors: one mesh for all of them, and one of lights
  const capG = (() => { const P = new Parts(), n = 20; const sh = new THREE.CylinderGeometry(0.15, 0.175, 0.055, n * 2, 1), a = sh.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), l = Math.hypot(x, z); if (l > 0.16) { const k = 1 + (Math.round(Math.atan2(x, z) / Math.PI * n) % 2 ? -0.07 : 0.05); a.setX(i, x * k); a.setZ(i, z * k); } } sh.computeVertexNormals(); P.add(sh, '#ffffff').cyl(0.12, 0.12, 0.012, '#7d7d7d', [0, 0.03, 0], 18).cyl(0.105, 0.105, 0.016, '#ffffff', [0, 0.032, 0], 18).cyl(0.045, 0.05, 0.03, '#3a3d42', [0, 0.045, 0], 10); for (let i = 0; i < 4; i++) { const q = i / 4 * 6.283; P.box(0.012, 0.1, 0.13, '#c9c9c9', [Math.sin(q) * 0.2, -0.02, Math.cos(q) * 0.2, 0, q, 0]); } return P.bake(); })();
  const caps = new THREE.InstancedMesh(capG, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.03 }), MOST); caps.frustumCulled = false; caps.count = 0; caps.castShadow = false; scene.add(caps);
  const lp = new Float32Array(MOST * 3), lc = new Float32Array(MOST * 3), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3)); const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), q = x.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(0.25, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const lights = new THREE.Points(lg, new THREE.PointsMaterial({ map: glow, size: phone ? 7 : 9, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); lights.frustumCulled = false; lights.renderOrder = 4.2; lights.visible = false; scene.add(lights);

  // ---------------------------------------------------------------- the state of it
  // wait = parked, shut; ride = on the truck; down = you put it down (open: 0 to 1, armed at the end of it); up = it has fired; over = done with, still standing there
  const s = { st: 'none', x: 0, y: 0, z: 0, where: '', open: 0, armed: false, t: 0, can: false, gap: 99, towed: 0, clean: true, best: 1e9, cam: 0, got: null, told: 0, cool: 0, kart: 0, off: 0, late: 0, list: [], in: 0, high: 0, ef: 0, mph: 0, read: false, top: 0, last: '' };
  let near = [], frame = 0; const M4 = new THREE.Matrix4(), Q = new THREE.Vector3(), E = new THREE.Euler(), QT = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), col = new THREE.Color(), hits = [], spin = { v: 0 }, up1 = new THREE.Vector3(0, 1, 0);
  const ground = (x, z) => { let h = W.heightAt(x, z); for (const c of near) { const t = c.top(x, z, 0.35); if (t !== null && t > h) h = t; } return h; };
  const tr = createTrailer({ T, ground, collide: W.collide, surf: W.surfAt, on: { over() { s.clean = false; gear.roll(at()); fx.burst(b.x, b.y, b.z, W.surfAt(b.x, b.z), 8); on.flipped?.(); }, fold(v) { gear.knock(at(), clamp(0.4 + v * 0.3)); on.folded?.(); }, hit(v) { if (s.cool <= 0) { s.cool = 0.25; gear.knock(at(), clamp(v / 9)); } } } }), b = tr.b, at = () => ({ x: b.x, y: b.y + 0.8, z: b.z });
  const clear = (x, z, r) => !W.collide(x, z, r, hits).length && !(W.wet?.(x, z) > 0.1), truck = () => d.big && !d.tank && !s.busy?.();

  // only ever where a truck can drive up to it, on level ground (reach.js): not on a step in the quarry
  const reach = buildReach({ heightAt: (x, z) => W.heightAt(x, z), wet: (x, z) => W.wet?.(x, z) || 0 }), fits = (x, z) => clear(x, z, 1.7) && !junk.list.some((c) => c.z > -9000 && Math.hypot(c.x - x, c.z - z) < 4.5);
  let hops = 0, flew = false;
  // it came down somewhere you could never get to: it does not stay there, it goes over the edge to the nearest place you can
  function settle() {
    if (b.held || reach.good(S.region, b.x, b.z)) { hops = 0; return; } const q = reach.near(S.region, b.x, b.z, fits); if (!q) return; if (hops++ > 3) { hops = 0; b.x = q[0]; b.z = q[1]; b.y = W.heightAt(b.x, b.z) + 0.2; return; }
    const G = T.truck.gravity, l = Math.hypot(q[0] - b.x, q[1] - b.z), up = W.heightAt(q[0], q[1]) + 0.5 - b.y, t = 0.9 + l * 0.03 + Math.max(0, up) * 0.06; tr.toss((q[0] - b.x) / t, G * t / 2 + up / t, (q[1] - b.z) / t); b.fly.bounced = true; b.over = false; gear.knock(at(), 0.7);
  }
  // somewhere flat with room round it, the drawbar pointing where there is most room to back up to it
  function park(x, z, yaw = null) {
    let q = [x, z]; for (let i = 0; i < 240 && !(fits(q[0], q[1]) && reach.good(S.region, q[0], q[1])); i++) { const a = i * 2.4, l = 0.8 + i * 0.16; q = [x + Math.cos(a) * l, z + Math.sin(a) * l]; }
    if (yaw === null) { let m = -1; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + rnd(0.1); let n = 0; for (const l of [3.5, 6, 9, 13, 18]) { if (!clear(q[0] + Math.sin(a) * l, q[1] + Math.cos(a) * l, l < 4 ? 1.2 : 2) || !reach.at(S.region, q[0] + Math.sin(a) * l, q[1] + Math.cos(a) * l) || Math.abs(W.heightAt(q[0] + Math.sin(a) * l, q[1] + Math.cos(a) * l) - W.heightAt(...q)) > 0.4 + l * 0.12) break; n++; } n += Math.random() * 0.6 - 0.08 * Math.abs(W.heightAt(q[0] + Math.sin(a) * 6, q[1] + Math.cos(a) * 6) - W.heightAt(...q)); if (n > m) { m = n; yaw = a; } } }
    tr.set(q[0], q[1], yaw); b.legs = 1; sync();
  }
  const sync = () => { s.x = b.x; s.y = b.y; s.z = b.z; };
  function fresh(st) { Object.assign(s, { st, open: 0, armed: false, t: 0, can: false, towed: 0, clean: true, best: 1e9, cam: 0, got: null, told: 0, cool: 0, late: 0, list: [], in: 0, high: 0, ef: 0, mph: 0, read: false, top: 0 }); caps.count = 0; }
  function begin() { if (s.st === 'ride') return; const l = S.region.probe.map((p) => ({ p, l: Math.hypot(p[0] - d.x, p[1] - d.z) })).filter((o) => o.p[2] !== s.where), ok = l.filter((o) => o.l > 30 && o.l < 300), q = (ok.length ? ok : l)[(Math.random() * (ok.length || l.length)) | 0].p; fresh('wait'); s.where = q[2]; park(q[0], q[1]); on.waiting?.(s.where); }
  function reset() { fresh('none'); g.visible = sky.visible = lights.visible = false; }

  // ---------------------------------------------------------------- the button
  function hitch() {
    if (s.st === 'ride') { if (d.speed > 1.6 || d.air) { on.fast?.(); return true; } return loose(true); }
    if (!s.can) return false; const n = tr.ball(d), t = tr.tip(); s.st = 'ride'; s.off = Math.hypot(n.x - t.x, n.z - t.z); s.armed = false; s.towed = 0; s.clean = true; s.best = 1e9; b.legs = 0; b.held = true; gear.hitch({ x: n.x, y: n.y, z: n.z }); on.hitched?.(); return true;
  }
  // off the ball. put = you did it, standing still: the legs go down
  function loose(put) {
    if (s.st !== 'ride') return false; s.st = 'down'; s.t = 0; s.open = 0; s.armed = false; s.can = false; s.late = 1.2; b.held = false; const p = at(); if (put && !b.over) { b.legs = 1; b.vx = b.vz = b.w = 0; gear.unhitch(p); gear.legs(p); fx.burst(b.x + Math.sin(b.yaw) * 0.9, b.y + 0.1, b.z + Math.cos(b.yaw) * 0.9, W.surfAt(b.x, b.z), 3); on.dropped?.(s.towed, s.clean); } else { gear.knock(p, 1); gear.rattle(p, 0.8, 4); on.torn?.(); } return true;
  }
  // RESET puts it back on its wheels. true = it did, and that is all RESET does this time
  function upright() { if (s.st === 'none' || !b.over || b.fly || Math.hypot(b.x - d.x, b.z - d.z) > 45) return false; tr.right(); if (s.st !== 'ride') b.legs = 1; else { b.vx = d.vx; b.vz = d.vz; } gear.legs(at()); on.righted?.(); return true; }
  // you have been put somewhere else: it comes with you, straight behind
  function follow() { if (s.st !== 'ride') return; if (!truck()) return void loose(false); tr.behind(d); sync(); }

  // ---------------------------------------------------------------- up they go
  const range = (ef) => FIRE[clamp(ef, 0, 5)] * T.trailer.fire / 30, off = (x, z) => Math.hypot(x - S.x, z - S.z) - S.real(2);
  function launch(test = false) {
    s.st = 'up'; s.t = 0; s.in = s.high = 0; s.ef = clamp(S.ef, 0, 5); s.mph = 0; s.read = false; s.cam = 0; s.test = test; g.updateMatrixWorld(true); // how many of them the wind will get: all of them if it is coming right over, fewer the wider it means to pass
    const n = Math.round(clamp(T.trailer.sensors, 1, MOST)), way = S.stage === 'down' ? storm.forecast().slice(0, 6) : [[S.x, S.z]], miss = Math.max(0, Math.min(...way.map((p, i) => { const o = way[i + 1] || p, dx = o[0] - p[0], dz = o[1] - p[1], u = clamp(((b.x - p[0]) * dx + (b.z - p[1]) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(b.x - p[0] - dx * u, b.z - p[1] - dz * u); })) - S.real(2)) / range(S.ef), luck = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - 0.5), caught = Math.round(n * clamp(1.12 - 0.75 * miss + rnd(0.05), 0.15, 1)); s.list = []; s.miss = miss;
    for (let i = 0; i < n; i++) { car.slot(i % 16, Q); car.rack.localToWorld(Q); const a = i / n * 6.283 + rnd(0.2), h = 2.2 + Math.random() * 4.5; s.list.push({ i, st: 'up', x: Q.x, y: Q.y, z: Q.z, vx: Math.sin(a) * h, vy: 18 + Math.random() * 8, vz: Math.cos(a) * h, wait: (i >> 2) * 0.09 + Math.random() * 0.06, t: 0, ok: luck[i] < caught, lag: 0.7 + Math.random() * 0.7, rx: rnd(3), ry: rnd(3), sp: 5 + Math.random() * 9, brand: BRANDS[i % BRANDS.length], h: 0, top: 0, on: true, blink: Math.random(), rise: 10 + Math.random() * 9, life: 13 + Math.random() * 22, most: 130 + Math.random() ** 0.8 * 480, r: 1.5 + Math.random() * 3.5, a: 0 }); caps.setColorAt(i, col.set(game.truck ? STEEL[i % 2] : BRAND_COLOR[BRANDS[i % BRANDS.length]])); }
    caps.instanceColor.needsUpdate = true; gear.launch(at()); fx.steam(b.x, b.y + 2.2, b.z, 0, 0, phone ? 5 : 9, 0.8); fx.burst(b.x, b.y + 1.9, b.z, 1, 4); on.launched?.(s.ef);
  }
  function fly(q, dt) {
    q.t += dt; q.blink += dt * (q.st === 'lie' ? 1.4 : 2.6);
    if (q.st === 'up') {                                       // out of the rack: thrown up, and what blows there takes it from there
      if ((q.wait -= dt) > 0) return; const w = storm.blowing(q.x, q.z), dx = S.x - q.x, dz = S.z - q.z, l = Math.hypot(dx, dz) || 1, live = S.stage === 'down' && S.v > 0, edge = l - S.girth(q.y - S.y), pull = live ? (q.ok ? 17 : -4) * q.lag * clamp(1.35 - (l - S.real(q.y - S.y)) / Math.max(20, range(S.ef) * 1.25)) * clamp(0.5 + S.force * 0.2) : 0;
      q.vx += (dx / l * pull + (w.x - q.vx) * (q.ok ? 0.34 : 0.1) * (live ? 1 : 0)) * dt; q.vz += (dz / l * pull + (w.z - q.vz) * (q.ok ? 0.34 : 0.1) * (live ? 1 : 0)) * dt; q.vy += (-8.2 + (live && q.ok && edge < 14 ? 7 : 0)) * dt; const k = Math.exp(-0.16 * dt); q.vx *= k; q.vz *= k; q.vy *= k; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      if (live && q.ok && edge < 3.2) { q.st = 'in'; q.t = 0; q.a = Math.atan2(q.x - S.x, q.z - S.z); q.r0 = l; q.h = Math.max(1, q.y - S.y); q.e = clamp(S.ef, 0, 5); s.in++; on.entered?.(s.in); }
      else if (q.y < W.heightAt(q.x, q.z) + 0.06) land(q); return;
    }
    if (q.st === 'in') {                                       // round and round it, and up. Past the cloud it is only a dot on the radar
      const gone = S.stage !== 'down', gi = S.girth(Math.min(q.h, 120)); q.a += (1.1 + 26 / Math.max(6, gi + 4)) * q.lag * dt; q.h += q.rise * (0.55 + 0.45 * Math.sin(q.t * 0.9 + q.i)) * dt * clamp(0.6 + S.force * 0.12); q.top = Math.max(q.top, q.h); s.high = Math.max(s.high, q.h); s.ef = Math.max(s.ef, clamp(S.ef, 0, 5)); q.e = Math.max(q.e, clamp(S.ef, 0, 5));
      const r = lerp(q.r0, gi + q.r * (0.6 + 0.4 * Math.sin(q.t * 1.7 + q.i)), clamp(q.t * 0.9)), ox = q.x, oz = q.z; q.x = S.x + S.dirX * q.h * 0.06 + Math.sin(q.a) * r; q.z = S.z + S.dirZ * q.h * 0.06 + Math.cos(q.a) * r; q.y = S.y + q.h; if (dt > 0) { q.vx = (q.x - ox) / dt; q.vz = (q.z - oz) / dt; }
      if (gone || q.t > q.life || q.h > q.most) { q.on = false; if (Math.random() < 0.3) { q.st = 'gone'; return; } q.st = 'out'; q.t = 0; q.y = Math.min(q.y, S.y + 85 + Math.random() * 20); const v = Math.hypot(q.vx, q.vz) || 1, f = 12 + Math.random() * 26; q.vx = q.vx / v * f + (q.x - S.x) / (r || 1) * 8 * Math.random(); q.vz = q.vz / v * f + (q.z - S.z) / (r || 1) * 8 * Math.random(); q.vy = 3; } return;
    }
    if (q.st === 'out') { const k = Math.exp(-0.12 * dt); q.vx *= k; q.vz *= k; q.vy = Math.max(-19, q.vy - 9 * dt); q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < W.heightAt(q.x, q.z) + 0.06) land(q); return; }
    if (q.st === 'lie') { const l = Math.hypot(q.x - d.x, q.z - d.z); if (l < (d.tank ? 2.9 : d.big ? 2.2 : 1.5) && Math.abs(d.y - q.y) < 2.5) { q.st = 'gone'; on.found?.(); } else if (q.t > BLINK) q.st = 'gone'; }
  }
  // down again: out of whatever it fell into, where you can get at it
  function land(q) { const R = S.region; q.x = clamp(q.x, R.x0 + 6, R.x1 - 6); q.z = clamp(q.z, R.z0 + 6, R.z1 - 6); const x = q.x, z = q.z; for (let i = 0; i < 40 && W.collide(q.x, q.z, 0.8, hits).length; i++) { const a = i * 2.4, l = 0.7 + i * 0.22; q.x = x + Math.cos(a) * l; q.z = z + Math.sin(a) * l; } q.st = 'lie'; q.t = 0; q.on = true; q.y = W.heightAt(q.x, q.z) + 0.05; q.rx = rnd(0.25); if (Math.hypot(q.x - d.x, q.z - d.z) < 60) gear.land(q); }
  const worth = (q) => 1000 * (q.top > HIGH ? 2 : 1) * (q.e >= 4 ? 2 : 1);

  // ---------------------------------------------------------------- one step of it on the truck (with the truck's own steps)
  const wind = { x: 0, z: 0, rock: 0 };
  function blow() { wind.x = wind.z = wind.rock = 0; if (S.stage !== 'down' || S.v <= 0) return wind; const w = storm.blowing(b.x, b.z), k = b.legs > 0.5 ? 0.62 : 0.42; if (w.s < 3) return wind; wind.x = w.x * k; wind.z = w.z * k; wind.rock = Math.sin(s.wob = (s.wob || 0) + 0.12) * w.s * (b.legs > 0.5 ? 0.42 : 0.2); return wind; }
  function tow(h) { if (s.st !== 'ride' || !truck()) return; if (!near.f || near.f !== frame) { near = junk.list.filter((c) => c.z > -9000 && Math.abs(c.x - b.x) < 7 && Math.abs(c.z - b.z) < 7 && !c.fly && !c.carry); near.f = frame; } tr.step(h, d, blow()); s.towed += Math.abs(d.vf) * h; if (b.stretch > 1.5) { s.off += h; if (s.off > 0.4) loose(false); } else s.off = 0; sync(); if (!isFinite(b.x + b.yaw)) tr.behind(d); }

  // ---------------------------------------------------------------- whoever drives into it
  function bump() {
    const l = Math.hypot(b.x - d.x, b.z - d.z); if (l > 8 || b.fly) return; const hw = (d.tank ? 1.9 : d.big ? 1.2 : 0.62) + 0.92, hl = (d.tank ? 3.9 : d.big ? 2.62 : 0.95) + 0.98, sn = Math.sin(d.yaw), cs = Math.cos(d.yaw), dx = b.x - d.x, dz = b.z - d.z, a = dx * cs - dz * sn, c = dx * sn + dz * cs; if (Math.abs(a) > hw || Math.abs(c) > hl || Math.abs(d.y - b.y) > 2.4) return;
    const px = hw - Math.abs(a), pz = hl - Math.abs(c), side = px < pz, k = side ? Math.sign(a) : Math.sign(c), nx = side ? k * cs : k * sn, nz = side ? -k * sn : k * cs, p = Math.min(px, pz), rel = (d.vx - b.vx) * nx + (d.vz - b.vz) * nz;
    if (!d.big) { d.x -= nx * p; d.z -= nz * p; if (rel > 0) { d.vx -= nx * rel * 1.25; d.vz -= nz * rel * 1.25; if (rel > 1.5 && s.cool <= 0) { s.cool = 0.4; gear.knock(at(), clamp(rel / 9)); on.kart?.(rel); } } return; }
    b.x += nx * p; b.z += nz * p; if (rel > 0) { b.vx += nx * rel * 1.05; b.vz += nz * rel * 1.05; b.w += clamp((dz * nx - dx * nz) * -0.12 * rel, -1, 1); if (!d.tank) { d.vx -= nx * rel * 0.16; d.vz -= nz * rel * 0.16; } if (rel > 13) b.shoved = 1.5; if (rel > 6.5) b.rv += (nx * Math.cos(b.yaw) - nz * Math.sin(b.yaw)) * -0.22 * rel; if (rel > 1.2 && s.cool <= 0) { s.cool = 0.35; gear.knock(at(), clamp(rel / 8)); } if (s.st === 'wait' && !s.told) { s.told = 1; if (d.tank) on.pushed?.(); } }
  }

  // ---------------------------------------------------------------- every frame
  function update(dt, live, cam) {
    frame++; if (S.stage === 'build' && S.region) reach.tick(S.region); if (s.st === 'none') { if (g.visible) g.visible = false; return; } s.t += dt; s.cool -= dt; s.late -= dt; const held = !!S.hold, l = Math.hypot(b.x - d.x, b.z - d.z), wd = storm.blowing(b.x, b.z);
    if (s.st === 'ride') { if (!truck() || held) loose(false); else if (Math.abs(b.slip) > 1.6 && s.cool <= 0 && b.load > 0.3) { s.cool = 0.5; gear.rattle(at(), clamp(Math.abs(b.slip) / 7), 3); } if (b.load < 0.25) s.hop = true; else if (s.hop) { s.hop = false; gear.knock(at(), 0.45); gear.rattle(at(), 0.5, 2); } }
    if (s.st !== 'ride') {
      if (live && !held) bump(); near = l < 60 || b.fly ? junk.list.filter((c) => c.z > -9000 && Math.abs(c.x - b.x) < 7 && Math.abs(c.z - b.z) < 7 && !c.fly && !c.carry) : [];
      // (standing still with nothing happening to it, it costs nothing)
      if (b.fly || Math.hypot(b.vx, b.vz) > 0.02 || Math.abs(b.rv) > 0.01 || Math.abs(b.w) > 0.01 || wd.s > 3 && S.stage === 'down' || s.t < 2 || frame % 30 === 0) { const n = Math.max(1, Math.round(dt * 120)), w = blow(); for (let i = 0; i < n; i++) tr.step(dt / n, null, w); }
      if (b.fly) flew = true; else if (flew) { flew = false; settle(); }
      // strong enough, and not standing on its legs: up it goes
      if (!b.fly && S.stage === 'down' && S.force >= 4 && (b.legs < 0.5 || b.over) && wd.r < S.R * 0.42 + 4) { tr.toss(wd.x * 0.8, 13 + S.force * 1.5, wd.z * 0.8); if (s.st === 'down') s.st = 'over'; on.lifted?.(); }
      sync();
    }
    // ---- near enough to hitch?
    { let can = false; s.gap = 99; if ((s.st === 'wait' || s.st === 'down') && truck() && live && !held && !b.over && !b.fly && l < 9) { const n = tr.ball(d), t = tr.tip(); s.gap = Math.hypot(n.x - t.x, n.z - t.z); can = s.late <= 0 && s.gap < T.trailer.reach && Math.abs(d.vf) < 3 && Math.abs(wrap(b.yaw - d.yaw)) < 1.15 && !d.air; } s.can = can; }
    // ---- opening up: the lid back, the rack up, and green
    const want = s.st === 'down' && !b.over && !b.fly && b.legs > 0.5 ? 1 : s.st === 'up' || s.st === 'over' ? s.open : 0; if (want && s.open === 0 && s.st === 'down' && s.t > 0.35) gear.open(at()); if (s.st !== 'down' || s.t > 0.35) s.open = want > s.open ? Math.min(1, s.open + dt / 2.2) : Math.max(want, s.open - dt / 0.7); if (s.st === 'down' && s.open >= 1 && !s.armed) { s.armed = true; s.best = 1e9; gear.armed(at()); on.armed?.(); } if (s.open < 1) s.armed = false;
    // ---- it goes by itself. Or the thing goes by, too far off
    if (s.st === 'down' && s.armed && S.stage === 'down' && !held) { const n = off(b.x, b.z); if (n < range(S.ef) && S.force > 0.4) launch(); else { s.best = Math.min(s.best, n); if (s.best < 170 && n > s.best + 26) { const m = Math.round(s.best); s.best = 1e9; if (s.told < 9) { s.told = 9; on.missed?.(m); setTimeout(() => { s.told = 1; }, 20000); } } } }
    // ---- what they are doing up there
    if (s.st === 'up') {
      let air = 0, inn = 0; for (const q of s.list) { if (q.st !== 'gone') fly(q, dt); if (q.st === 'up' || q.st === 'out') air++; else if (q.st === 'in') inn++; } s.now = inn; if (inn) s.mph = Math.max(s.mph, storm.mph()); if (s.cam === 0 && (s.in >= 3 && s.t > 1.6 || s.t > 2.6)) { s.cam = T.storm.cam; pick(); } if (s.cam > 0) { s.cam -= dt; if (s.cam <= 0) s.cam = -1; }
      if (!s.read && !inn && !s.list.some((q) => q.st === 'up') && s.cam < 0) { s.read = true; const pts = s.list.reduce((n, q) => n + (q.top > 0 ? worth(q) : 0), 0); s.got = { n: s.in, of: s.list.length, high: Math.round(s.high), ef: s.ef, mph: s.mph, pts }; on.read?.(s.got); }
      if (s.read && s.list.every((q) => q.st === 'gone')) s.st = 'over';
    }
    show(dt, l, wd, cam);
  }
  function show(dt, l, wd, cam) {
    g.visible = l < 420; g.position.set(b.x, b.y, b.z); g.rotation.set(-b.pitch, b.yaw, b.roll, 'YXZ'); if (b.over) g.position.y -= 0.12; const o = s.open, a = sst(clamp(o * 2.1)), r = sst(clamp((o - 0.4) / 0.55)); car.lid.position.set(0, 1.74 + Math.sin(clamp(a) * Math.PI) * 0.1 - a * 0.12, -1.02 * a); car.lid.rotation.x = -0.42 * a; car.rack.position.y = lerp(1.35, 2.12, r); car.rack.visible = o > 0.05;
    for (const w of car.wheels) w.rotation.x += b.spin / 0.41 * dt; s.leg = (s.leg ?? 1) + ((b.legs > 0.5 ? 1 : 0) - (s.leg ?? 1)) * ease(b.legs > 0.5 ? 26 : 9, dt); for (const q of car.legs) q.position.y = (1 - s.leg) * 0.46; spin.v += ((4 + wd.s * 2 + S.gust * 9) - spin.v) * Math.min(1, dt * 2); car.prop.rotation.y += spin.v * dt;
    // the lights: slow and yellow while it is shut, quick while it opens, green once it is armed, red when it is on its side
    car.lamps.forEach((m, i) => { const on1 = s.armed ? true : (s.t * (o > 0 ? 5 : 1.4) + i / 4) % 1 < 0.5; m.material.color.set(b.over ? '#ff2a1c' : s.armed ? '#35ff5a' : s.st === 'over' || s.st === 'up' ? '#7a8088' : '#ffb81e').multiplyScalar(on1 ? 1.25 : 0.16); });
    sky.visible = S.stage !== 'calm' && s.st !== 'ride' && s.st !== 'over' && s.st !== 'up' && !b.fly && l > 16 && l < 520; if (sky.visible) { sky.position.set(b.x, b.y + 0.6, b.z); sky.rotation.set(clamp(wd.z * 0.03 + S.gust * 0.12, -0.6, 0.6), Math.sin(s.t * 0.6) * 0.5, clamp(-wd.x * 0.03 - S.gust * 0.1, -0.6, 0.6)); sky.scale.setScalar(1 + clamp(l / 160) * 0.8); }
    // the sensors: in the rack while it is open, and wherever they are after that
    let n = 0, k = 0; const all = Math.round(clamp(T.trailer.sensors, 1, MOST)); if (s.st === 'up') { for (const q of s.list) { const see = q.st !== 'gone' && !(q.st === 'in' && q.h > 170); if (q.st === 'lie') E.set(q.rx, q.ry, 0); else E.set(q.rx + q.t * q.sp, q.ry + q.t * q.sp * 0.6, q.t * 2); M4.compose(Q.set(q.x, q.y, q.z), QT.setFromEuler(E), see ? ONE : Q.clone().set(0, 0, 0)); caps.setMatrixAt(q.i, M4); lp[k * 3] = q.x; lp[k * 3 + 1] = q.y + (q.st === 'lie' ? 0.14 : 0); lp[k * 3 + 2] = q.z; const f = see && q.on && q.blink % 1 < 0.55 && (q.st !== 'lie' || Math.hypot(q.x - d.x, q.z - d.z) < 260) ? 1 : 0; col.set(q.st === 'lie' ? '#ffd23a' : BRAND_COLOR[q.brand]).multiplyScalar(f * 1.3); lc[k * 3] = col.r; lc[k * 3 + 1] = col.g; lc[k * 3 + 2] = col.b; k++; } n = s.list.length; }
    else if (o > 0.1 && s.st === 'down') { g.updateMatrixWorld(true); n = Math.min(16, all); for (let i = 0; i < n; i++) { car.slot(i, Q); const x = Q.x, z = Q.z; car.rack.localToWorld(Q); E.set(0.5, Math.atan2(x, z) + b.yaw, 0, 'YXZ'); M4.compose(Q, QT.setFromEuler(E), ONE); caps.setMatrixAt(i, M4); if (!caps.instanceColor || s.t < 4) caps.setColorAt(i, col.set(game.truck ? STEEL[i % 2] : BRAND_COLOR[BRANDS[i % BRANDS.length]])); } E.order = 'XYZ'; if (caps.instanceColor) caps.instanceColor.needsUpdate = s.t < 4; }
    caps.count = n; if (n) caps.instanceMatrix.needsUpdate = true; lights.visible = k > 0; if (k) { lg.setDrawRange(0, k); lg.attributes.position.needsUpdate = lg.attributes.color.needsUpdate = true; }
  }

  // ---------------------------------------------------------------- what three of them see, one after the other
  const eye = new THREE.PerspectiveCamera(78, 4 / 3, 0.3, 420); let three = []; const pick = () => { const l = s.list.filter((q) => q.st === 'in'), m = l.length ? l : s.list.filter((q) => q.st === 'up'); three = m.sort((a, c) => a.h - c.h).filter((_, i) => i % Math.max(1, Math.floor(m.length / 3)) === 0).slice(0, 3); };
  // what else is up there with them. (Only the little camera sees these: a cow, a car, and somebody's roof)
  const extras = new THREE.Group(); extras.visible = false; scene.add(extras); { const one = (f, at) => { const P = new Parts(); f(P); const m = P.mesh(mat, { cast: false }); m.userData.at = at; extras.add(m); };
    one((P) => { P.box(0.95, 0.95, 1.9, '#f3efe6').box(0.97, 0.5, 0.6, '#2b2320', [0, 0.16, 0.3]).box(0.97, 0.42, 0.45, '#2b2320', [0, -0.1, -0.62]).box(0.5, 0.5, 0.72, '#f3efe6', [0, 0.42, 1.2]).box(0.4, 0.26, 0.2, '#e8a9a0', [0, 0.3, 1.6]).box(0.42, 0.24, 0.42, '#e8a9a0', [0, -0.5, -0.42]).box(0.05, 0.05, 0.8, '#2b2320', [0, 0.35, -1.25, 0.6]); for (const x of [0.33, -0.33]) { for (const z of [0.7, -0.7]) P.box(0.2, 0.85, 0.2, '#f3efe6', [x, -0.82, z, z * 0.5]); P.cyl(0.02, 0.05, 0.25, '#d8c79a', [x * 0.55, 0.76, 1.2], 5); } }, [1.2, 1.7, 0.8, 0]);
    one((P) => { P.box(1.75, 0.6, 4.2, '#b8412f').box(1.5, 0.55, 2.1, '#1d2730', [0, 0.55, -0.2]).box(1.55, 0.08, 1.9, '#b8412f', [0, 0.84, -0.2]).box(1.8, 0.16, 0.12, '#c9ccd0', [0, -0.16, 2.12]).box(1.8, 0.16, 0.12, '#c9ccd0', [0, -0.16, -2.12]); for (const x of [0.86, -0.86]) for (const z of [1.3, -1.3]) P.cyl(0.33, 0.33, 0.22, '#1c1d1f', [x, -0.3, z, 0, 0, Math.PI / 2], 12); }, [5.0, 3.4, -2.6, 1]);
    for (let i = 0; i < 7; i++) one((P) => { if (i % 3 === 2) P.box(1.9, 0.07, 1.3, '#6b5a4c').box(1.9, 0.05, 0.4, '#4a3d34', [0, 0.05, 0.3]); else P.box(0.16, 0.05, 1.6 + i * 0.12, ['#c9a878', '#e9e2d0', '#8a6a48'][i % 3]); }, [0.4 + i * 1.05, 1.1 + (i * 1.7) % 4, ((i * 2.3) % 5) - 2.5, 2 + i]); }
  // each goes by once: from behind it to well in front, tumbling
  function passing(q, ux, uz, tx, tz, k, t) { for (const m of extras.children) { const [t0, side, up, n] = m.userData.at, u = t - t0, f = u * (n < 2 ? 5.5 : 8.5) - 2; m.visible = u > 0 && f < 34; if (!m.visible) continue; const s1 = -side * 0.55 + 0.8 * Math.sin(u * 1.3 + n); m.position.set(q.x + ux * (k + s1) + tx * f, q.y + up - u * 0.5 - f * 0.12, q.z + uz * (k + s1) + tz * f); m.rotation.set(u * 1.1 + n, u * 0.8 + n * 2, u * 0.7); } }
  function lens() {
    const c = T.storm.cam, i = clamp(Math.floor((c - s.cam) / (c / 3)), 0, 2); let q = three[i % Math.max(1, three.length)]; if (!q || !['in', 'up', 'out'].includes(q.st) || q.h > 120) q = s.list.find((o) => o.st === 'in' && o.h < 90) || s.list.find((o) => o.st === 'up' || o.st === 'out') || q || s.list[0]; s.eye = q; s.view = i;
    // (from its own edge of the funnel: along the way it is going, a little down and in, rolling as it goes)
    const w = q.t + i * 2, ox = q.x - S.x, oz = q.z - S.z, l = Math.hypot(ox, oz) || 1, ux = ox / l, uz = oz / l, tx = uz, tz = -ux, k = 5; eye.position.set(q.x + ux * k, q.y + 0.5, q.z + uz * k); const f = 0.95 + 0.25 * Math.sin(w * 0.9); passing(q, ux, uz, tx, tz, k, c - s.cam); eye.up.set(Math.sin(w * 1.3) * 0.42, 1, Math.cos(w * 1.1) * 0.42).normalize(); eye.lookAt(q.x + ux * k + (tx * f - ux * (0.34 + 0.24 * Math.sin(w * 0.7))) * 10, q.y - 3.6 + Math.sin(w * 1.7) * 2.6, q.z + uz * k + (tz * f - uz * (0.34 + 0.24 * Math.sin(w * 0.7))) * 10); eye.updateMatrixWorld(); return eye;
  }
  return { s, reach, park, b, tr, begin, reset, hitch, upright, follow, tow, update, lens, launch, loose, group: g, extras, get carrying() { return s.st === 'ride'; }, get filming() { return s.cam > 0 && s.st === 'up'; },
    get way() { return s.st === 'wait' ? { x: b.x, z: b.z, far: Math.hypot(b.x - d.x, b.z - d.z), show: true, probe: true } : null; },
    // for the radar: every one that is in it, blinking; for the photographs: where they are while they go up; for the maps: the ones that came down
    dots: () => (s.st === 'up' ? s.list.filter((q) => q.st === 'in') : []), get shot() { const l = s.st === 'up' && s.t < 9 ? s.list.filter((q) => q.st === 'up' || q.st === 'in' && q.h < 110) : []; return l.length ? { x: l.reduce((n, q) => n + q.x, 0) / l.length, y: l.reduce((n, q) => n + q.y, 0) / l.length, z: l.reduce((n, q) => n + q.z, 0) / l.length } : null; }, lying: () => (s.st === 'up' ? s.list.filter((q) => q.st === 'lie') : []),
    // for the panel: right behind the truck, the drawbar a step from the ball
    here() { if (s.st === 'none' || s.st === 'over' || s.st === 'up') begin(); if (s.st === 'ride') return; fresh('wait'); const f = truck() ? 2.78 + LEN + 0.7 : 7; tr.set(d.x - Math.sin(d.yaw) * f, d.z - Math.cos(d.yaw) * f, d.yaw); b.legs = 1; sync(); }, up1 };
}
