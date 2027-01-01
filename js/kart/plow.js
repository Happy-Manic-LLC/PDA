// Go-kart test: the plow. A huge yellow steel blade on the front of a monster truck, five meters of it, curled over at the top, with ends that are
// angled forward and stick out past the tires, scratched and dented, with two orange lights that flash. It comes down out of the sky with a clang, one
// button lifts it and drops it, and dropped it scrapes along the road in a shower of sparks with whatever was lying there rolling up in front of it.
//
// It is heavy, and the truck knows (d.nose, which truckdrive.js carries on its springs): the front sits low, nothing lifts it, no tricks. Down, the front tires stay on
// the road whatever your feet do. Up, flooring it lifts the nose a few degrees, and it drops back. What it pushes weighs something too: speed goes
// straight through a little heap; a big one holds you back, and back, and then gives way with a crunch and you are through. Nitro shoves everything.
//
// What it goes through is carve.js. It knows nothing about houses (putback.js) and nothing about what it pushes: give it feeders, feed((box, dt) => load), and each says how heavy what
// it has in front of the blade is; box.knock = how hard it met it. on.give(k) = the heap lets go now. A shopping cart job can hang it on the same way. The numbers: T.gigs.town (tune.js). The sounds: gigsound.js, plow.
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, rnd = (k = 1) => (R() * 2 - 1) * k, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, DEG = Math.PI / 180;
// where its back is, in front of each truck, and how high the frame is that it hangs on
const MOUNT = { flip: { z: 3.3, arm: 0.92, root: 2.3 }, shaken: { z: 3.72, arm: 1.0, root: 2.55 }, truck: { z: 3.72, arm: 1.0, root: 2.55 } };
// half as wide as it is (m) at 1.3 truck widths, how tall, and its ends: where they start to turn forward and how far they come
const TRUCK = 4.08, WIDE = 1.3, HALF = TRUCK * WIDE / 2, TALL = 1.775, WING = 0.85, OUT = 0.6;
export const wing = (x, half = HALF) => { const w = clamp((Math.abs(x) - (half - WING)) / WING); return OUT * (Math.sqrt(w * w + 0.03) - 0.173) / 0.842; };

export function buildPlow(kit) {
  const { T, W, d, fx, snd, phone } = kit, G = () => T.gigs.town, rig = kit.rig, root = new THREE.Group(), blade = new THREE.Group(), steel = new THREE.Group(), arms = new THREE.Group(), feeds = [], V = new THREE.Vector3(); root.add(arms, blade); blade.add(steel);
  const s = { fit: false, down: false, k: 0, v: 0, drop: 0, hid: false, load: 0, felt: 0, scrape: 0, owe: 0, dust: 0, t: 0, strain: 0, surge: 0, shove: 0, rat: 0, squat: 0, sink: 0, since: 9, low: true, top: 0, gives: 0, bangT: 0, box: { x: 0, y: 0, z: 0, sin: 0, cos: 1, half: HALF, front: 3.9, v: 0, vx: 0, vz: 0, down: false, lift: 0, boost: 0, yaw: 0, tall: TALL, knock: 0, wing: (x) => wing(x, s.box.half) } };
  const nose = { m: 0.3, z: 3.6, dive: 0.2, pull: 1 }, size = () => clamp(G().width ?? WIDE, 0.9, 2) / WIDE;
  const YEL = '#f4b41a', DK = '#2a2c30', ST = '#8f979e', mat = new THREE.MeshLambertMaterial({ vertexColors: true });

  // ---------------------------------------------------------------- the blade: curled like a wave, and it has met things before
  const dents = Array.from({ length: 15 }, (_, i) => [(-1 + 2 * ((i * 0.618) % 1)) * (HALF - 0.2), 0.2 + ((i * 0.377) % 1) * 1.3, 0.15 + ((i * 0.71) % 1) * 0.22, 0.03 + ((i * 0.53) % 1) * 0.055]);
  const curl = (u, v) => { const x = (u - 0.5) * 2 * HALF, w = clamp((Math.abs(x) - (HALF - WING)) / WING), y = v * TALL * (1 + 0.07 * w * w); let z = -0.5 * Math.sin(Math.PI * clamp(v * 0.9 + 0.02)) + 0.34 * v ** 3 + wing(x); for (const [a, b, r, k] of dents) { const q = ((x - a) ** 2 + (y - b) ** 2) / (r * r); if (q < 6) z -= k * Math.exp(-q); } z += 0.018 * Math.sin(x * 5.1 + y * 3) * (0.3 + v); return [x - Math.sign(x) * 0.1 * w * w, y + (v > 0.93 ? 0.02 * Math.sin(x * 7.3) : 0), z]; };
  const sheet = (back) => { const nx = phone ? 32 : 52, ny = phone ? 12 : 16, P = [], U = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [x, y, z] = curl(i / nx, j / ny); P.push(x, y, z - (back ? 0.07 : 0)); U.push(back ? 1 - i / nx : i / nx, j / ny); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; I.push(...(back ? [a, c, b, b, c, e] : [a, b, c, b, e, c])); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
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
  const shade = (m) => { m.castShadow = !phone; m.receiveShadow = true; return m; }; steel.add(shade(new THREE.Mesh(sheet(false), new THREE.MeshPhongMaterial({ map: paint(false), shininess: 46, specular: '#6a6350' }))), shade(new THREE.Mesh(sheet(true), new THREE.MeshLambertMaterial({ map: paint(true) }))));
  { const P = new Parts(), at = (x, v, dz) => { const [, y, z] = curl(0.5 + x / (2 * HALF), v); return [x, y, z + dz]; }, IN = HALF - WING, a = Math.atan2(OUT * 0.96, WING), l = Math.hypot(OUT, WING);
    // the edge that does the scraping, the lip, and the same again along each end
    P.box(IN * 2 + 0.06, 0.16, 0.12, '#c3c8cd', [0, 0.06, 0.02, 0.2, 0, 0]); P.box(IN * 2 + 0.04, 0.13, 0.16, DK, [0, TALL + 0.02, 0.33, -0.3, 0, 0]);
    for (const q of [-1, 1]) { const x = q * (HALF - WING / 2 - 0.03); P.box(l, 0.16, 0.12, '#c3c8cd', [x, 0.06, OUT * 0.47, 0.2, -q * a, 0]); P.box(l, 0.13, 0.16, DK, [x, TALL * 1.03 + 0.02, 0.33 + OUT * 0.47, -0.3, -q * a, q * 0.07]); }
    for (const x of [-2.2, -1.5, -0.75, 0, 0.75, 1.5, 2.2]) for (let i = 0; i < 4; i++) { const [, y, z] = at(x, 0.14 + i * 0.24, -0.17); P.box(0.1, 0.5, 0.24, '#c98e10', [x, y, z, (i - 1.5) * 0.32, 0, 0]); }
    P.box(IN * 2.1, 0.2, 0.2, DK, [0, 0.62, -0.74]); P.box(IN * 2.1, 0.16, 0.16, DK, [0, 1.24, -0.6]); for (const q of [-1, 1]) { const x = q * (HALF - 0.1); P.box(0.07, TALL * 1.02, 0.6, '#d99c12', [x, TALL * 0.52, OUT - 0.16, 0, q * 0.25, 0]); P.box(0.06, 0.44, 0.06, '#ff7a1c', [x, TALL * 1.07 + 0.2, OUT + 0.1]); }
    for (const x of [-1, 1]) { P.cyl(0.07, 0.07, 0.36, DK, [x * (HALF - 0.95), TALL + 0.18, 0.1], 8); P.cyl(0.19, 0.21, 0.09, DK, [x * (HALF - 0.95), TALL + 0.37, 0.1], 14); } steel.add(shade(P.mesh(mat))); }
  // the lights. Each has a glow that is on for half of the time, and they take turns
  const LAMP = [-1, 1].map((x) => { const on = new THREE.MeshBasicMaterial({ color: '#ff8a14', toneMapped: false }), m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.15, 1), on), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,214,140,1)'); q.addColorStop(0.3, 'rgba(255,140,30,.55)'); q.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); h.scale.setScalar(2.2); blade.add(m, h); return { m, h, on, x }; });
  // two arms and two rams between the truck and the blade: unit long, stretched from one end to the other
  const bar = (w, c) => { const m = shade(new THREE.Mesh(new THREE.BoxGeometry(w, w, 1), new THREE.MeshLambertMaterial({ color: c }))); arms.add(m); return m; }, rods = [-1, 1].map((x) => ({ x, arm: bar(0.24, YEL), ram: bar(0.19, DK), rod: bar(0.11, '#dfe4e8') })), A = new THREE.Vector3(), B = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const between = (m, a, b) => { V.subVectors(b, a); const l = V.length() || 1e-3; m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Z, V.divideScalar(l)); m.scale.set(1, 1, l); };
  const frame = { m: null }; { const P = new Parts(); P.box(2.0, 0.26, 0.3, DK, [0, 0, 0]).box(0.34, 0.5, 0.34, YEL, [-0.82, 0.06, 0.06]).box(0.34, 0.5, 0.34, YEL, [0.82, 0.06, 0.06]).cyl(0.11, 0.11, 0.5, ST, [-0.82, 0.3, 0.2, 0, 0, Math.PI / 2], 10).cyl(0.11, 0.11, 0.5, ST, [0.82, 0.3, 0.2, 0, 0, Math.PI / 2], 10); frame.m = shade(P.mesh(mat)); arms.add(frame.m); }


  const K = () => MOUNT[kit.vehicle()] || MOUNT.truck, AHEAD = 0.5;
  // up is clear of the road and tipped back; down is on it, flat, whatever the truck is doing behind it. drop: how far up in the sky it still is
  function pose() {
    const q = K(), e = s.k, z = q.z + AHEAD - 0.06, wide = size(), p = clamp(Math.atan2(Math.sin(d.pitch), Math.cos(d.pitch)), -0.5, 0.5), lift = (1 - e) * 0.98 + s.drop, x1 = d.x + Math.sin(d.yaw) * z, z1 = d.z + Math.cos(d.yaw) * z, on = d.air ? s.sink * 0.9 : clamp((W.heightAt(x1, z1) + 0.02 - d.y - z * Math.sin(p)) / Math.cos(p), -0.55, 0.75); s.sink += (on - s.sink) * 0.5;
    const r = s.rat * 0.05; blade.position.set(rnd(r), 0.02 + lift + s.sink * e * (s.drop > 0 ? 0 : 1) + rnd(r), z); blade.rotation.set(-0.32 * (1 - e) + p * e, 0, rnd(r * 0.5)); steel.scale.x = wide; for (const l of LAMP) { l.m.position.set(l.x * (HALF - 0.95) * wide, TALL + 0.5, 0.1); l.h.position.copy(l.m.position); } arms.visible = s.drop < 0.05; frame.m.position.set(0, q.arm, q.root);
    if (arms.visible) for (const r of rods) { A.set(r.x * 0.82, q.arm - 0.06, q.root + 0.1); B.set(r.x * 1.1, 0.6, -0.78).applyEuler(blade.rotation).add(blade.position); between(r.arm, A, B); A.set(r.x * 0.5, q.arm + 0.22, q.root + 0.12); B.set(r.x * 0.5, 1.28, -0.66).applyEuler(blade.rotation).add(blade.position); between(r.rod, A, B); V.lerpVectors(A, B, 0.56); B.copy(V); between(r.ram, A, B); }
  }
  function home() { const g = rig().group; if (root.parent !== g) { g.add(root); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); } }
  // off the truck and on its rack in the garage (gear.js): p = where that is, null = nowhere
  function shelf(p) { if (s.fit) { s.shelf = null; return; } if (!p) { if (s.shelf) { s.shelf = null; root.removeFromParent(); } return; } if (s.shelf === p && root.parent === kit.scene) return; s.shelf = p; kit.scene.add(root); root.visible = true; root.position.set(p.x, p.y, p.z); root.rotation.set(0, p.yaw, 0); arms.visible = false; blade.position.set(0, 0, 0); blade.rotation.set(-0.1, 0, 0); steel.scale.x = 1; for (const l of LAMP) { l.m.position.set(l.x * (HALF - 0.95), TALL + 0.5, 0.1); l.on.color.setRGB(0.5, 0.2, 0.02); l.h.visible = false; } }
  // where the blade is, and how it is moving, for whatever it pushes
  // what the edge is lying on, in three places: s.hard = how much of that is street, concrete or sidewalk; s.curb = one of them has just gone up or down a step
  const lies = [-0.7, 0, 0.7].map((x) => ({ x, y: 0, on: -1, px: 0, pz: 0 }));
  function under() { let n = 0; s.curb = false; for (const q of lies) { place(q.x * s.box.half); const on = W.surfAt(V.x, V.z), y = W.heightAt(V.x, V.z); if (on === 3 || on === 4 || on === 10) n++; if (on !== q.on && q.on >= 0 && Math.abs(y - q.y) > 0.06 && Math.abs(y - q.y) < 0.3 && Math.hypot(V.x - q.px, V.z - q.pz) < 1.6) s.curb = true; q.on = on; q.y = y; q.px = V.x; q.pz = V.z; } s.hard = n / 3; }
  function box() { const b = s.box, q = K(); b.sin = Math.sin(d.yaw); b.cos = Math.cos(d.yaw); b.x = d.x; b.y = d.y; b.z = d.z; b.yaw = d.yaw; b.half = HALF * size(); b.front = q.z + AHEAD; b.vx = d.vx; b.vz = d.vz; b.v = d.vx * b.sin + d.vz * b.cos; b.down = s.fit && !s.hid && s.k > 0.75 && s.drop < 0.1; b.lift = d.air ? 1 : 0; b.boost = d.boost || 0; return b; }
  const place = (x, o = V) => { const b = s.box, f = b.front + b.wing(x); o.set(d.x + b.sin * f + b.cos * x, 0, d.z + b.cos * f - b.sin * x); o.y = W.heightAt(o.x, o.z); return o; };
  // its weight comes on when it lands, and goes when it goes
  const heavy = () => { nose.m = 0.3 * clamp(G().weight ?? 1, 0, 3); nose.z = K().z + 0.35; nose.pull = s.k > 0.5 ? 0.3 : 0.75; d.nose = s.fit && !s.hid && !(s.drop > 0) && nose.m > 0 ? nose : null; d.blade = s.fit && !s.hid; };          // (blade: it is on, so a car is shoved aside and never climbed: junk.js)

  const api = {
    s, root, shelf, feed: (fn) => feeds.push(fn), box, get down() { return s.down; }, get HALF() { return HALF * size(); }, TALL, nose,
    fit(up = 9) { Object.assign(s, { fit: true, hid: false, drop: up, v: 0, down: false, k: 0, load: 0, felt: 0, strain: 0, surge: 0, shove: 0, squat: 0, since: 9, top: 0 }); home(); root.visible = true; pose(); },
    strip() { s.fit = s.down = false; s.load = s.felt = s.surge = s.shove = 0; d.nose = null; d.dozer = 0; d.blade = false; api.carve?.off(); root.removeFromParent(); snd.plow?.set(0, 0, 0); },
    hide(v) { s.hid = v; root.visible = !v; if (v) { s.load = 0; d.nose = null; d.dozer = 0; d.blade = false; api.carve?.off(); snd.plow?.set(0, 0, 0); } else home(); },
    toggle() { api.set(!s.down); }, set(v) { if (!s.fit || s.hid || s.drop > 0.1 || s.down === v) return; s.down = v; snd.plow?.ram(v); },
    // (in the truck's own small steps) the weight on the nose, what the back tires do about it, and what is in front of it holding it back
    step(h) {
      if (!s.fit || s.hid || s.drop > 0) { d.nose = null; d.blade = false; if (d.plow) api.carve?.off(); return; } heavy(); api.carve?.step(h); s.felt += ((s.box.down ? s.load : 0) - s.felt) * (1 - Math.exp(-7 * h)); if (d.air) return; const sy = Math.sin(d.yaw), cy = Math.cos(d.yaw), v = d.vx * sy + d.vz * cy, W4 = d.wheel, front = W4[0].hit || W4[1].hit, rear = W4[2].hit || W4[3].hit, gas = d.gas || 0, boost = clamp(d.boost || 0), low = s.k > 0.75, I = 2.2 + nose.m * nose.z * nose.z;
      // the back digs in: it sits down on its springs, and the harder it is pushing the lower
      { const to = rear ? clamp(gas * (low ? 0.3 + 0.5 * Math.min(1, s.felt) + 0.35 * boost : 0.3)) : 0, F = 7.5 * s.squat; s.squat += (to - s.squat) * (1 - Math.exp(-(to > s.squat ? 5 : 3) * h)); d.vy -= F * h / (1 + nose.m); d.pv += F * 1.85 * h / I; }
      const flat = Math.atan2((W4[0].g + W4[1].g - W4[2].g - W4[3].g) / 2, 3.7), a = d.pitch - flat;
      if (low) { s.top = 0; s.since = 9; if (rear && !d.anchored) for (const i of [0, 1]) { const q = W4[i], o = q.hit ? Math.max(0, -q.comp - 0.04) : 0.3; if (o > 0) d.pv -= o * 34 * h; } if (a > 0.02 && d.pv > 0) d.pv *= Math.exp(-14 * h); if (!front && rear) d.pv -= 8 * h;
        // (and a knock from the side does not tip it up on to one front tire either: too much steel out there)
        const lean = d.roll - Math.atan2((W4[0].g + W4[2].g - W4[1].g - W4[3].g) / 2, 3); if (Math.abs(lean) > 0.05 && d.rv * lean > 0) d.rv *= Math.exp(-16 * h); if (rear && W4[0].hit !== W4[1].hit) d.rv -= (W4[0].hit ? -1 : 1) * 9 * h; }
      else {
        // up: a boot on the gas lifts the nose a little, and that is all. Then all of that steel comes down again
        if (gas < 0.35) s.low = true; else if (s.low && gas > 0.6) { s.low = false; s.since = 0; } if (boost > 0.5 && !s.lit) s.since = 0; s.lit = boost > 0.5; s.since += h; const most = 3.4 * DEG;
        if (s.since < 0.55 && rear && v < 12 && gas > 0.5) { const want = clamp((most - a - Math.max(0, d.pv) * 0.12) * 9, 0, 1.15); if (d.pv < want) d.pv += (want - d.pv) * Math.min(1, 11 * h); }
        if (a > most) d.pv -= ((a - most) * 130 + Math.max(0, d.pv) * 12) * h; if (a > s.top) s.top = a; if (s.top > 1.6 * DEG && a < 0.2 * DEG && d.pv < -0.2) { const k = clamp(s.top / most); s.top = 0; d.pv -= 0.35 * k; s.rat = 1; kit.eye?.kick?.(3 + 1.6 * k); snd.plow?.bounce?.(k); }
      }
      if (!low || Math.abs(v) < 0.05) return;
      // what it meets takes a little of the speed at once; what it is pushing takes it bit by bit, and never all of it while you are on the gas
      const L = s.felt * G().push, going = gas > 0.3 ? 3.4 + 3.6 * boost : 0; let dv = (0.9 + 0.035 * Math.abs(v)) * h; if (v > 0) { dv += L * (2.6 + 0.5 * v) * (1 - 0.74 * boost) * sst(going, going + 4, v) * h; if (s.shove) { dv += Math.min(s.shove * 0.05 * G().push * (1 - 0.6 * boost), Math.max(0, v - going) * 0.22); s.shove = 0; } }
      dv = Math.min(Math.abs(v), dv); if (s.surge > 0) { s.surge -= h; if (gas > 0.2 && v < 24) dv -= (9 + 5 * boost) * clamp(s.surge / 0.5) * h; } const k = dv / Math.abs(v); d.vx -= sy * v * k; d.vz -= cy * v * k; if (v > 0) d.labour = Math.max(d.labour || 0, clamp(L * 0.7) * gas);
    },
    update(dt) {
      api.carve?.update(dt); if (!s.fit || s.hid) return; home(); s.t += dt; s.bangT -= dt; s.rat = Math.max(0, s.rat - dt * 3.2);
      if (s.drop > 0) { s.v += 34 * dt; s.drop -= s.v * dt; if (s.drop <= 0) { s.drop = 0; s.rat = 1; heavy(); d.pv -= 1.5; d.vy -= 1.1; api.on.clang?.(); } }
      const to = s.down ? 1 : 0, was = s.k; s.k = clamp(s.k + Math.sign(to - s.k) * dt * (s.down ? 4.6 : 2.3), Math.min(was, to), Math.max(was, to)); if (was < 1 && s.k >= 1) { s.rat = 0.8; box(); under(); snd.plow?.land(s.hard); if (!d.air) { d.pv += 0.25; for (let i = 0; i < 5; i++) { place(rnd(s.box.half)); fx.spark(V.x, V.y + 0.1, V.z, 7, '#ffb340'); } } kit.eye?.kick?.(4.2); }
      const b = box(), full = s.load; b.knock = 0; let load = 0; for (const f of feeds) load += f(b, dt) || 0; s.load = b.down ? clamp(load / (phone ? 5 : 7.5), 0, 1.6) : 0; s.shove += b.knock; const gas = d.gas || 0;
      // it runs into something: a bang, a little shake, and it rattles
      if (b.knock > 1.2 && b.v > 4) { const k = clamp(b.knock * b.v / 70); if (s.bangT <= 0 && k > 0.14) { s.bangT = 0.16; snd.plow?.bang?.(k); kit.eye?.kick?.(2.5 + 2.2 * k); s.rat = Math.max(s.rat, k); if (k > 0.3) for (let i = 0; i < 2 + k * 5; i++) { place(rnd(b.half)); fx.spark(V.x, V.y + 0.3 + R(), V.z, 5, '#ffc04a'); } } }
      // a big heap: it packs, and groans, and then it gives. Nitro does not wait for it
      if (b.down && s.load > 0.5 && gas > 0.3 && b.v > 0.5) s.strain += dt * (s.load - 0.3) * (0.5 + b.v / 11) * (1 + 1.6 * b.boost) / Math.max(0.3, G().push); else s.strain = Math.max(0, s.strain - dt * 0.8);
      // (or it was there, and now it is not: the house it came from has called it home)
      if (b.down && full > 0.55 && s.load < 0.25 && b.v > 2) { s.strain = 1; s.load = full; }
      if (s.strain >= 1) { const k = clamp((s.load - 0.3) / 1.1); s.load = 0; s.strain = 0; s.surge = 0.45 + 0.2 * k; s.gives++; s.rat = 1; api.on.give?.(k, b); snd.plow?.give?.(k); kit.eye?.kick?.(3.6 + 2 * k); const hard = W.surfAt(d.x, d.z); for (let i = 0; i < (phone ? 12 : 30); i++) { const x = rnd(b.half); place(x); fx.emit(V.x, V.y + 0.3 + R() * 1.2, V.z, b.vx * 0.7 + b.cos * Math.sign(x) * (1 + R() * 4), 0.8 + R() * 2.4, b.vz * 0.7 - b.sin * Math.sign(x) * (1 + R() * 4), hard === 0 ? '#a89a72' : '#cfc6b4', 0.7 + R() * 0.7, 1.1 + R() * 0.6, { puff: 1, gr: 2.4, a: 0.5, f: 0.4 }); } }
      // what the engine makes of it (trucksound.js): it digs in, lower and louder, the more there is in front of it; and it lets go, up, when the heap does
      { const to = !b.down || d.air || gas < 0.15 ? 0 : s.surge > 0 ? -0.6 : gas * clamp(0.28 + 0.85 * s.load); d.dozer = (d.dozer || 0) + (to - (d.dozer || 0)) * (1 - Math.exp(-(to < 0 ? 14 : to > (d.dozer || 0) ? 7 : 2.2) * dt)); }
      pose();
      // steel on the road: sparks. On grass and dirt, grass and dirt. On nitro with something in front of it, the whole edge is lit up
      const scrape = b.down && !d.air ? clamp(Math.abs(b.v) / 9) : 0, hot = b.boost * clamp(0.35 + s.load); s.scrape = scrape; under(); const over = Math.abs(b.v) > 0.35 && b.down && !d.air ? clamp(Math.abs(b.v) / 22, 0.02) : 0; snd.plow?.set(over, s.hard, s.load, hot, s.strain); if (over && s.curb) { snd.plow?.curb(clamp(Math.abs(b.v) / 15)); s.rat = Math.max(s.rat, 0.35); } if (scrape > 0.05) {
        s.owe += dt * (phone ? 50 : 115) * scrape * (0.65 + 0.35 * Math.min(1, s.load * 2)) * (1 + 1.9 * hot); while (s.owe >= 1) { s.owe--; const x = rnd(b.half); place(x); const px = V.x, pz = V.z, surf = W.surfAt(px, pz), y = V.y + 0.07, hard = surf === 3 || surf === 4 || surf === 10, side = x / b.half, up1 = hot > 0.3 && R() < 0.4;
          if (hard || up1) { const q = 0.25 + R() * 0.55, up = (up1 ? 2 : 0.5) + R() * (up1 ? 4.5 : 2.6); fx.emit(px, y + (up1 ? R() * 0.9 : 0), pz, b.vx * q + b.cos * side * (1.5 + R() * 4) + rnd(0.8), up, b.vz * q - b.sin * side * (1.5 + R() * 4) + rnd(0.8), R() < 0.3 + 0.3 * hot ? '#fff3c8' : R() < 0.6 ? '#ffc04a' : '#ff8a1e', 0.035 + R() * (0.045 + 0.04 * hot), 0.22 + R() * (0.4 + 0.3 * hot), { f: 9 }); }
          else if (R() < 0.55) fx.emit(px, y, pz, b.vx * 0.5 + b.cos * side * 3 + rnd(1), 1 + R() * 2, b.vz * 0.5 - b.sin * side * 3 + rnd(1), surf === 0 ? (R() < 0.5 ? '#5f8a35' : '#7a5a38') : '#a98359', 0.05 + R() * 0.07, 0.7, { f: 9 }); }
        // dust: a little all along it, and a wave of it off both ends when there is a load on
        s.dust += dt * (phone ? 7 : 16) * scrape * (0.25 + Math.min(1.2, s.load)); while (s.dust >= 1) { s.dust--; const e = R() < 0.6, q = R() < 0.5 ? -1 : 1, x = e ? q * b.half * (0.85 + R() * 0.2) : rnd(b.half); place(x); fx.emit(V.x, V.y + 0.2 + R() * 0.5, V.z, b.vx * 0.35 + b.cos * (e ? q * (1.5 + R() * 2.5) : rnd(1)), 0.4 + R() * 1.1, b.vz * 0.35 - b.sin * (e ? q * (1.5 + R() * 2.5) : rnd(1)), '#cfc6b4', 0.4 + R() * 0.45, 0.9 + R() * 0.6, { puff: 1, gr: 2, a: 0.36, f: 0.2 }); } }
      const f = (s.t * 2.1) % 1; LAMP.forEach((l, i) => { const a = (f + i * 0.5) % 1, k = a < 0.34 ? 1 : 0; l.on.color.setRGB(k ? 1.7 : 0.5, k ? 0.72 : 0.2, k ? 0.1 : 0.02); l.h.material.opacity = k ? 0.95 : 0; l.h.visible = !!k; });
    },
    on: {},
  };
  return api;
}
