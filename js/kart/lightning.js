// Go-kart test: lightning in I MUST MONSTER TRUCK! A thunderstorm's own, before there is any tornado (that one has its own, stormview.js). Most of it is a flash
// behind the clouds, one that lights up the whole world, and thunder (wildsound.js) that is as late as it is far away. Now and then one comes down close by: on a tree, a
// power pole or the water tower, never on you, and never nearer than NEAR metres. It is soft on purpose: no more than two flashes in a second, ever (the rule
// is in stormview.js, for all of them), and REDUCE FLASHES in the menu makes it one dim glow. Nobody gets any points for what it breaks.
import * as THREE from 'three';
import * as W from './world.js';
import { C, R } from './weather.js';
import { prefs } from './prefs.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), rnd = (k = 1) => (Math.random() * 2 - 1) * k, NEAR = 26, HIGH = 95, N = 15;
export function buildLightning(scene, { d, phone, fx, look, voice, timber, power, water, view, rumble, gale, on }) {
  const s = { next: 5, close: 25, last: null, n: 0, hits: 0, t: 9, burn: [] };
  // the one you can see come down: a crooked strip from under the cloud to what it hit, and a wide faint one round it
  const pos = new Float32Array(N * 4 * 3 * 2), g = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), ix = [], uK = { value: 0 }, glow = new Float32Array(N * 4 * 2);
  for (let q = 0; q < 2; q++) for (let i = 0; i < N; i++) { const b = (q * N + i) * 4; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); for (let k = 0; k < 4; k++) glow[b + k] = (k % 2 ? -1 : 1) * (q ? 1 : 0.999) + (q ? 0 : 10); }          // (aG: across it, from -1 to 1; ten more than that in the wide one)
  g.setAttribute('position', at); g.setAttribute('aG', new THREE.BufferAttribute(glow, 1)); g.setIndex(ix);
  const bolt = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK }, vertexShader: 'attribute float aG; varying float vG; void main() { vG = aG; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float vG; uniform float uK; void main() { float wide = step(5.0, vG), h = 1.0 - min(1.0, abs(vG - 10.0 * wide)); gl_FragColor = vec4(mix(vec3(1.0), vec3(0.50, 0.62, 1.0), wide), uK * mix(smoothstep(0.0, 0.55, h), 0.22 * h * h, wide)); }' })); bolt.frustumCulled = false; bolt.visible = false; bolt.renderOrder = 61; scene.add(bolt);
  function draw(x, y, z) {
    const cam = view.cam.position, dx = x - cam.x, dz = z - cam.z, l = Math.hypot(dx, dz) || 1, sx = dz / l, sz = -dx / l, P = []; for (let i = 0; i <= N; i++) { const u = i / N, k = 0.42 + 0.58 * Math.sin(u * Math.PI); P.push([x + sx * rnd(3.6) * k + sx * 7 * (1 - u), y + (HIGH + 1) * (1 - u), z + sz * rnd(3.6) * k + sz * 7 * (1 - u)]); } P[N] = [x, y, z];
    for (let q = 0; q < 2; q++) { const w = (q ? 0.10 : 2.4) * clamp(l / 60, 0.6, 2.4); for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const p = P[i + (k > 1 ? 1 : 0)], o = ((q * N + i) * 4 + k) * 3, e = k % 2 ? -w : w; pos[o] = p[0] + sx * e; pos[o + 1] = p[1]; pos[o + 2] = p[2] + sz * e; } } at.needsUpdate = true;
  }
  // what there is to hit, in front of you rather than behind, and never close to anybody who is driving
  function target(kind, who) {
    const fx1 = Math.sin(d.yaw), fz1 = Math.cos(d.yaw), ok = (o) => who.every((v) => Math.hypot(o.x - v.x, o.z - v.z) > NEAR), like = (o) => { const x = o.x - d.x, z = o.z - d.z, l = Math.hypot(x, z); return l > 150 ? -1e9 : (x * fx1 + z * fz1) / (l || 1) * 40 - Math.abs(l - 62) * 0.7 + Math.random() * 45; };
    if (kind === 'tower') { const A = water?.at; return A && !water.st.dir && ok(A) && Math.hypot(A.x - d.x, A.z - d.z) < 260 ? { kind, x: A.x, z: A.z, y: W.lieOf(A.x, A.z) + A.tank + A.h + 1.6 } : null; }
    const l = (kind === 'tree' ? timber.trees.filter((t) => !t.down && !t.fixed && !t.shed && (t.s || 1) > 0.6) : power.poles.filter((o) => !o.st)); let best = null, m = -500; for (const o of l) { const v = ok(o) ? like(o) : -1e9; if (v > m) { m = v; best = o; } } return best && { kind, o: best, x: best.x, z: best.z, y: kind === 'tree' ? W.heightAt(best.x, best.z) + 5.4 * (best.s || 1) : best.y + 8 };
  }
  // one close by. It is there at once; the crack comes as late as it is far, which is hardly late at all
  function strike(kind, who = [d]) {
    const order = kind ? [kind] : [...['tree', 'tree', 'pole', 'tower']].sort(() => Math.random() - 0.5); let q = null; for (const k of order) if ((q = target(k, who))) break; if (!q) return null; const { x, y, z } = q, l = Math.hypot(x - d.x, z - d.z); if (!look.flash(Math.atan2(x - view.cam.position.x, z - view.cam.position.z), 1, false)) return null;
    draw(x, y, z); s.t = 0; bolt.visible = true; s.hits++; s.last = { kind: q.kind, x, y, z, far: l, at: R.t }; const k = clamp(1 - l / 190);
    for (let i = 0; i < (phone ? 2 : 4); i++) fx.spark(x + rnd(0.5), y - i * 1.3, z + rnd(0.5), phone ? 8 : 14, i % 2 ? '#ffffff' : '#bcd4ff'); for (let i = 0; i < (phone ? 8 : 20); i++) fx.emit(x + rnd(0.6), y - Math.random() * 3, z + rnd(0.6), rnd(6), 2 + Math.random() * 6, rnd(6), i % 3 ? '#ffd27a' : '#ffffff', 0.05 + Math.random() * 0.07, 0.9 + Math.random() * 0.6, { f: 8 });
    voice.thunder(l, x, z); view.c.shake = Math.max(view.c.shake || 0, 0.55 * k); rumble?.(0.25 + 0.5 * k, 260); const a = Math.random() * 6.283, hard = Math.random();
    on.hit(() => { if (q.kind === 'tree') { fx.leaves(x, y, z, rnd(3), rnd(3), phone ? 10 : 26); if (hard < 0.6) timber.blow(q.o, Math.sin(a), Math.cos(a), l > 90); else timber.strip?.(q.o); s.burn.push({ x, z, y: y - 1.5, t: 9 }); } else if (q.kind === 'pole') { if (hard < 0.5) power.snap(q.o, Math.sin(a), Math.cos(a), 6); else if (q.o.can) power.blow(q.o, 2); else power.clap(q.x, q.z, 30); s.burn.push({ x, z, y: y - 0.4, t: 6 }); } else { water.st.shake = 1.6; on.tower?.(x, y, z); } });
    return s.last;
  }
  // one that somebody up there aimed: right there, at once, and the crack with it (the old tree in the cemetery: casket.js)
  function aimed(x, y, z, name) {
    look.flash(Math.atan2(x - view.cam.position.x, z - view.cam.position.z), 1, false); draw(x, y, z); s.t = 0; bolt.visible = true; s.hits++; s.last = { kind: 'aimed', x, y, z, far: 0, at: R.t }; for (let i = 0; i < 4; i++) fx.spark(x + rnd(0.5), y - i * 1.3, z + rnd(0.5), phone ? 8 : 16, i % 2 ? '#ffffff' : '#bcd4ff'); for (let i = 0; i < (phone ? 10 : 26); i++) fx.emit(x + rnd(0.6), y - Math.random() * 3, z + rnd(0.6), rnd(7), 2 + Math.random() * 6, rnd(7), i % 3 ? '#ffd27a' : '#ffffff', 0.05 + Math.random() * 0.07, 0.9 + Math.random() * 0.6, { f: 8 });
    voice.thunder(0, x, z, { name }); view.c.shake = Math.max(view.c.shake || 0, 0.6); rumble?.(0.8, 320); for (let i = 0; i < 3; i++) s.burn.push({ x: x + rnd(1.5), z: z + rnd(1.5), y: y - 1 - i * 1.5, t: 12 + i * 5 }); return s.last;
  }
  // live = you are out driving; near = it may come down close by; who = everybody driving
  function update(dt, live, who, near = true) {
    if (s.t < 1) { s.t += dt; const t = s.t, k = prefs.calm ? 0.45 * Math.exp(-t * 4) : Math.max(Math.exp(-t * 8), t > 0.22 ? 0.5 * Math.exp(-(t - 0.22) * 7) : 0); uK.value = k; if (t >= 1 || k < 0.01) { bolt.visible = false; s.t = 9; } }
    for (let i = s.burn.length; i--;) { const b = s.burn[i]; if ((b.t -= dt) <= 0) { s.burn.splice(i, 1); continue; } if (Math.random() < dt * 6) fx.emit(b.x + rnd(0.4), b.y, b.z + rnd(0.4), rnd(0.4) + R.x * 1.5, 1.5, rnd(0.4) + R.z * 1.5, '#4b4946', 0.5, 1.9, { puff: 1, gr: 1.5, a: 0.42, f: -0.4 }); }
    if (!(R.dark > 0.32) || R.mine < 1 || !['thunder', 'hail'].includes(R.kind)) { s.next = Math.min(s.next, 4); return; } const L = C.lightning; s.next -= dt; s.close -= dt;
    if (live && near && s.close <= 0) { s.close = L.close * (0.6 + Math.random() * 0.8); if (strike(null, who)) { s.next = Math.max(s.next, 2.5); return; } s.close = 6; }
    if (s.next <= 0) { s.next = L.every * (0.35 + Math.random() * 1.3) * (R.kind === 'hail' ? 0.8 : 1); far(); }
  }
  // and one a long way off: only a light and, a good while later, a rumble
  function far(m = 320 + Math.random() ** 1.3 * 2300, a = Math.random() < 0.65 ? d.yaw + rnd(0.9) : Math.random() * 6.283) { if (!look.flash(a, clamp(1.15 - m / 3200, 0.4, 1), m < 1500)) return; s.n++; voice.thunder(m, d.x + Math.sin(a) * m, d.z + Math.cos(a) * m); s.seen = { far: m, at: R.t }; }
  return { s, update, strike, far, aimed, bolt };
}
