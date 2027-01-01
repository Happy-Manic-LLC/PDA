// Go-kart test: the cows. Herds of four to eight in the fields along the county road, in the valley and by the PROVING GROUNDS.
// They graze, wander, lie down, chew and watch you go by. They cannot be hurt or knocked over: a kart bounces off one, a truck
// moves one along. The tornado takes them from an EF2 up, round and round, still chewing, and puts them down on their feet.
//
// They are one shape drawn many times. What each is doing (head down, legs going, lying, chewing) is four numbers a cow, and the
// graphics card does the moving, so a herd costs about as much as a hedge. Only the ones near you think.
import * as THREE from 'three';
import * as W from './world.js';
import { Parts, place } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (k = 1) => (Math.random() * 2 - 1) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k, dt) => 1 - Math.exp(-k * dt);
// where the herds are: x, z, how many, how far they stray
const HERDS = [[-243, 62, 7, 17], [-184, -290, 5, 20], [-300, -250, 6, 22], [128, -92, 7, 24], [-200, -165, 5, 20], [225, 122, 5, 15], [-60, -384, 5, 16], [213, 6, 4, 9]];

export function shape({ w = '#f3efe6', b = '#25211f', nose = '#eab3a8', bull = false } = {}) {
  const P = new Parts(), W1 = w, B1 = b, part = [], add = (id, fn) => { const from = P.list.length; fn(); for (let i = from; i < P.list.length; i++) part.push(id); };
  // 0 body, 1 head, 2 to 5 legs, 6 tail. Everything stands with its feet at 0 and faces +z
  add(0, () => { P.box(0.92, 0.84, 1.75, W1, [0, 1.14, 0]); P.box(0.8, 0.16, 1.6, W1, [0, 1.6, 0]); P.box(0.78, 0.2, 1.4, W1, [0, 0.68, -0.05]); P.box(0.95, 0.5, 0.62, B1, [0, 1.3, 0.36]); P.box(0.82, 0.12, 0.6, B1, [0, 1.63, 0.36]); P.box(0.95, 0.36, 0.42, B1, [0, 1.08, -0.55]); P.box(0.5, 0.17, 0.4, B1, [0.12, 1.62, -0.6]); if (bull) { P.box(1.02, 0.56, 0.72, B1, [0, 1.5, 0.5]); P.box(0.7, 0.24, 0.6, B1, [0, 1.86, 0.52]); P.box(0.98, 0.3, 0.6, B1, [0, 0.98, 0.45]); } else P.box(0.36, 0.2, 0.36, '#e8a7a0', [0, 0.56, -0.5]); if (!bull) for (const [x, z] of [[-0.09, -0.42], [0.09, -0.42], [-0.09, -0.58], [0.09, -0.58]]) P.box(0.05, 0.1, 0.05, '#d98f88', [x, 0.42, z]); P.box(0.5, 0.52, 0.4, B1, [0, 1.42, 0.98, -0.5, 0, 0]); });
  add(1, () => { P.box(0.42, 0.44, 0.56, B1, [0, 1.72, 1.32]); if (bull) { P.box(0.52, 0.34, 0.3, B1, [0, 1.92, 1.16]); P.add(new THREE.TorusGeometry(0.075, 0.018, 5, 12), '#e2b23a', [0, 1.47, 1.8]); for (const s of [-1, 1]) P.tube([[s * 0.2, 1.98, 1.14], [s * 0.46, 2.02, 1.18], [s * 0.6, 2.14, 1.34], [s * 0.58, 2.32, 1.5]], 0.05, '#e6dcc2', false, 8, 5); } else P.box(0.15, 0.38, 0.5, W1, [0, 1.78, 1.38]); P.box(0.44, 0.3, 0.22, nose, [0, 1.6, 1.68]); for (const s of [-1, 1]) { P.box(0.06, 0.07, 0.03, '#7b4a44', [s * 0.11, 1.64, 1.8]); P.box(0.26, 0.1, 0.13, B1, [s * 0.33, 1.84, 1.12, 0, 0, s * -0.3]); P.box(0.1, 0.11, 0.03, '#ffffff', [s * 0.15, 1.82, 1.605]); P.box(0.05, 0.07, 0.03, '#0d0b0b', [s * 0.15, 1.81, 1.622]); if (!bull) P.box(0.06, 0.15, 0.06, '#d9cba6', [s * 0.15, 2.01, 1.12, 0, 0, s * -0.35]); } if (!bull) P.box(0.11, 0.07, 0.03, '#f2c84a', [0.38, 1.76, 1.19]); });
  add(7, () => { P.box(0.36, 0.09, 0.36, bull ? '#3a2820' : '#d79b91', [0, 1.45, 1.58]); });                                   // the jaw: it goes round and round
  [[-0.3, 0.62], [0.3, 0.62], [-0.3, -0.64], [0.3, -0.64]].forEach(([x, z], i) => add(2 + i, () => { P.box(0.24, 0.62, 0.26, i === 1 || i === 2 ? B1 : W1, [x, 0.52, z]); P.box(0.2, 0.2, 0.22, W1, [x, 0.2, z]); P.box(0.22, 0.12, 0.25, '#3a332e', [x, 0.06, z + 0.01]); }));
  add(6, () => { P.box(0.07, 0.72, 0.07, W1, [0, 1.16, -0.92]); P.box(0.13, 0.22, 0.12, B1, [0, 0.74, -0.92]); });
  const n = P.list.map((q) => (q.geo.index ? q.geo.index.count : q.geo.attributes.position.count)), g = P.bake(), a = new Float32Array(g.attributes.position.count); let o = 0; n.forEach((c, i) => { a.fill(part[i], o, o + c); o += c; }); g.setAttribute('aPart', new THREE.BufferAttribute(a, 1)); return g;
}

// (the bull in farm.js walks the same way)
export const walker = (U) => (sh) => { sh.uniforms.uT = U.uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
    attribute float aPart; attribute vec4 aA; attribute vec2 aB; uniform float uT;
    vec3 swing(vec3 p, vec3 c, float a) { float s = sin(a), k = cos(a); p -= c; return vec3(p.x, p.y * k - p.z * s, p.y * s + p.z * k) + c; }
    vec3 cow(vec3 p, bool n) { vec3 z = n ? vec3(0.0) : vec3(1.0); float id = floor(aPart + 0.5);
      if (id == 7.0) { if (!n) { float q = uT * 6.5 + aB.y * 7.0; p.x += sin(q) * 0.055 * aB.x; p.y += cos(q) * 0.035 * aB.x - 0.01; } id = 1.0; }
      if (id == 1.0) { float side = sin(uT * 0.4 + aB.y * 5.0) * 0.12; p = swing(p, vec3(0.0, 1.55, 1.05) * z, aA.x * 1.25); if (!n) { p.y -= aA.x * 0.62; p.z += aA.x * 0.12; p.x += side * (p.z - 1.0) * 0.5; } }
      if (id == 6.0) { float a = sin(uT * 1.9 + aB.y * 9.0) * (0.25 + 0.75 * smoothstep(0.2, 1.0, sin(uT * 0.37 + aB.y * 4.0))); vec3 c = vec3(0.0, 1.5, -0.92) * z; float s = sin(a * 0.8), k = cos(a * 0.8); vec3 q = p - c; p = vec3(q.x * k - q.y * s, q.x * s + q.y * k, q.z) + c; }
      if (id > 1.5 && id < 5.5) { float leg = id - 2.0, f = (leg == 0.0 || leg == 3.0) ? 0.0 : 3.1416, front = leg < 1.5 ? 1.0 : 0.0; p = swing(p, vec3(0.0, 0.84, front > 0.5 ? 0.62 : -0.64) * z, sin(aA.z + f) * aA.y * 0.62); if (!n) { p.y = mix(p.y, max(p.y * 0.3, 0.0) + 0.62, aA.w); p.z = mix(p.z, p.z + (front > 0.5 ? 0.18 : 0.12), aA.w); } }
      if (!n) p.y -= aA.w * 0.56; return p; }`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = cow(objectNormal, true);').replace('#include <begin_vertex>', 'vec3 transformed = cow(position, false);'); };

export function buildCows(scene, { T, d, phone, fx, sound, view, on }) {
  const herds = [], cows = [], hits = [], NIL = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P0 = new THREE.Vector3(), S1 = new THREE.Vector3();
  const good = (x, z, m = 1.3) => { const s = W.surfAt(x, z), e = []; if (s === 8 || s === 4 || s === 5 || s === 2) return false; W.COUNTY.edge(x, z, 3, e); return !e.length && W.COUNTY.off(x, z) > 2.2 && !W.collide(x, z, m, hits).length && (W.wet(x, z) || 0) < 0.05; };
  // (a herd moves to the nearest place there is room for it)
  for (const [hx, hz, n, r] of HERDS) { let c = null; for (let k = 0; k < 80 && !c; k++) { const a = k * 2.4, l = k * 0.9, x = hx + Math.cos(a) * l, z = hz + Math.sin(a) * l; let ok = 0; for (let i = 0; i < 8; i++) if (good(x + Math.cos(i * 0.785) * 7, z + Math.sin(i * 0.785) * 7)) ok++; if (ok >= 6 && good(x, z)) c = { x, z }; } if (!c) continue; const h = { i: herds.length, x: c.x, z: c.z, r, list: [], moo: 3 + Math.random() * 9, near: 1e9, fled: 0 }; herds.push(h); for (let i = 0; i < n; i++) { let q = null; for (let k = 0; k < 30 && !q; k++) { const a = Math.random() * 6.28, l = 3 + Math.random() * r * 0.75, x = c.x + Math.cos(a) * l, z = c.z + Math.sin(a) * l; if (good(x, z) && !h.list.some((o) => (o.hx - x) ** 2 + (o.hz - z) ** 2 < 9)) q = { x, z }; } if (!q) continue; const o = { i: cows.length, h, hx: q.x, hz: q.z, sz: 0.92 + Math.random() * 0.18, seed: Math.random() * 9 }; h.list.push(o); cows.push(o); } }
  const N = cows.length, geo = shape(), aA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), aB = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); aA.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aA', aA); geo.setAttribute('aB', aB);
  const U = { uT: { value: 0 } }, mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // aA: head (0 up, 1 in the grass), how far the legs swing, how far through the step, lying down. aB: chewing, and its own number
  const move = walker(U);
  mat.onBeforeCompile = move; const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.frustumCulled = false; mesh.castShadow = !phone; mesh.receiveShadow = false; if (!phone) { const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = move; mesh.customDepthMaterial = dm; } scene.add(mesh); cows.forEach((o) => aB.setXY(o.i, 1, o.seed));

  // ---------------------------------------------------------------- what they say
  let ac = null; const FAR = 95;
  function moo(o, v = 1, big = false) {
    ac = sound.context; if (!ac || ac.state !== 'running' || !sound.out || sound.muted) return; const e = view.cam.matrixWorld.elements, dx = o.x - e[12], dy = o.y - e[13], dz = o.z - e[14], l = Math.hypot(dx, dy, dz) || 1, g1 = clamp(1 - l / FAR) ** 1.3 * v * T.sound.nature * (sound.lull ?? 1); if (g1 < 0.01) return;
    // (a real one, once it has been fetched)
    if (T.sound.real && sound.sfx.has('cow_moo_01')) { sound.sfx.play(big ? ['cow_close_01', 'cow_close_02', 'cow_close_03'] : ['cow_moo_01', 'cow_moo_02', 'cow_moo_03', 'cow_moo_04'], { volume: Math.min(1.8, v * 1.5) * T.sound.nature * (sound.lull ?? 1), rate: lerp(0.9, 1.1, o.seed % 1), position: { x: o.x, y: o.y + 1, z: o.z }, reach: FAR, big: true, key: big ? 'cowclose' : 'moo', cooldown: 0.3 }); api.last = { t: performance.now(), big, v: +g1.toFixed(2), real: true }; return; }
    const t = ac.currentTime + 0.02, T1 = (big ? 1.9 : 1.15) * lerp(0.85, 1.2, Math.random()), f0 = (big ? 104 : 126) * lerp(0.88, 1.16, (o.seed % 1)), out = ac.createGain(), pan = ac.createStereoPanner ? ac.createStereoPanner() : null; out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(g1 * (big ? 0.95 : 0.55), t + 0.13); out.gain.setValueAtTime(g1 * (big ? 0.95 : 0.55), t + T1 * 0.62); out.gain.exponentialRampToValueAtTime(0.0008, t + T1);
    if (pan) { pan.pan.value = clamp((dx * e[0] + dy * e[1] + dz * e[2]) / l * 0.8, -1, 1); out.connect(pan).connect(sound.out); } else out.connect(sound.out);
    // a throat (two saws and some breath), and a mouth that opens: mmm, then ooo
    const mix = ac.createGain(); mix.gain.value = 1; for (const [k, g] of [[1, 0.6], [1.006, 0.4], [0.5, 0.22]]) { const q = ac.createOscillator(), a = ac.createGain(); q.type = 'sawtooth'; q.frequency.setValueAtTime(f0 * k * 0.92, t); q.frequency.linearRampToValueAtTime(f0 * k * 1.24, t + T1 * 0.38); q.frequency.linearRampToValueAtTime(f0 * k * 0.8, t + T1); a.gain.value = g; q.connect(a).connect(mix); q.start(t); q.stop(t + T1 + 0.05); }
    for (const [fa, fb, q, g] of [[210, 420, 4, 1.5], [620, 890, 6, 0.95], [1900, 2300, 5, 0.16]]) { const f = ac.createBiquadFilter(), a = ac.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(fa, t); f.frequency.linearRampToValueAtTime(fb, t + T1 * 0.35); f.frequency.linearRampToValueAtTime(fa * 1.15, t + T1); a.gain.value = g; mix.connect(f).connect(a).connect(out); }
    if (big) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; mix.connect(f).connect(out); } api.last = { t: performance.now(), big, v: +g1.toFixed(2) };
  }

  // ---------------------------------------------------------------- one cow
  function home(o) { Object.assign(o, { x: o.hx, z: o.hz, y: W.heightAt(o.hx, o.hz), yaw: Math.random() * 6.28, st: Math.random() < 0.2 ? 'lie' : 'graze', t: Math.random() * 9, wait: 4 + Math.random() * 12, vx: 0, vz: 0, head: 1, legs: 0, ph: 0, lie: 0, carry: null, drop: null, tilt: 0, roll: 0, squash: 0, look: 0, cool: 0, to: null, still: 0, push: 0 }); if (o.st === 'lie') o.lie = 1; draw(o); }
  function draw(o) { E.set(o.tilt, o.yaw, o.roll); Q.setFromEuler(E); const k = o.sz, s = o.squash; S1.set(k * (1 + s * 0.22), k * (1 - s * 0.3), k * (1 + s * 0.18)); M.compose(P0.set(o.x, o.y, o.z), Q, S1); mesh.setMatrixAt(o.i, M); aA.setXYZW(o.i, o.head, o.legs, o.ph, o.lie); aB.setX(o.i, o.st === 'trot' ? 0 : 1); }
  const go = (o, x, z, st = 'walk') => { o.to = [x, z]; o.st = st; o.t = 0; };
  function stray(o) { const h = o.h; for (let k = 0; k < 8; k++) { const a = Math.random() * 6.28, l = 3 + Math.random() * 8, x = o.x + Math.cos(a) * l, z = o.z + Math.sin(a) * l; if (Math.hypot(x - h.x, z - h.z) < h.r && good(x, z)) return go(o, x, z); } o.wait = 4; o.t = 0; }
  function think(o, dt, S, storm, vs) {
    o.t += dt; o.cool -= dt; let head = 0, legs = 0, lie = 0, sp = 0; const dx = d.x - o.x, dz = d.z - o.z, far = Math.hypot(dx, dz), h = o.h, hide = storm.on && S.stage !== 'clear' && S.dark > 0.45;
    if (o.st === 'graze') { head = Math.sin(time * 0.23 + o.seed) > -0.35 ? 1 : 0.25; if (hide) { huddle(o); } else if (far < 26 && d.speed > 2 && o.cool < 0) { o.st = 'stare'; o.t = 0; } else if (o.t > o.wait) { o.t = 0; o.wait = 6 + Math.random() * 14; if (Math.random() < 0.16) { o.st = 'lie'; o.wait = 16 + Math.random() * 25; } else stray(o); } }
    // it follows you with its head, then all of it. Chewing
    else if (o.st === 'stare') { const a = wrap(Math.atan2(dx, dz) - o.yaw); if (Math.abs(a) > 0.25) { o.yaw += clamp(a, -1, 1) * dt * 1.5; legs = 0.45; o.ph += dt * 6; } if (hide) huddle(o); else if (far > 42 || o.t > 9) { o.st = 'graze'; o.t = 0; o.cool = 7 + Math.random() * 6; } }
    else if (o.st === 'lie') { lie = 1; if (hide) huddle(o); else if (o.t > o.wait || far < 7) { o.st = 'graze'; o.t = 0; } }
    else if (o.st === 'walk' || o.st === 'trot' || o.st === 'huddle') { const run = o.st === 'trot', q = o.to || [o.x, o.z], l = Math.hypot(q[0] - o.x, q[1] - o.z); if (l > 0.6 && o.t < 14) { const a = wrap(Math.atan2(q[0] - o.x, q[1] - o.z) - o.yaw); o.yaw += clamp(a, -1, 1) * dt * (run ? 5 : 2); sp = (run ? 4.2 : o.st === 'huddle' ? 2 : 0.85) * clamp(1.2 - Math.abs(a)); legs = run ? 1 : 0.6; o.ph += dt * (run ? 11 : 5); head = run ? 0 : 0.3; }
      else if (o.st === 'huddle') { if (!hide) { o.st = 'graze'; o.t = 0; } else { const back = Math.atan2(o.x - S.x, o.z - S.z), a = wrap(back - o.yaw); if (Math.abs(a) > 0.1) { o.yaw += clamp(a, -1, 1) * dt * 1.6; legs = 0.4; o.ph += dt * 5; } head = 0.72; } }
      else { o.st = run ? 'stare' : 'graze'; o.t = 0; } if (o.st === 'walk' && hide) huddle(o); }
    // set down again: it wobbles, looks left, looks right, and there is grass here too
    else if (o.st === 'wobble') { const k = clamp(1 - o.t / 1.6); o.roll = Math.sin(o.t * 11) * 0.2 * k; o.tilt = Math.sin(o.t * 8) * 0.1 * k; legs = 0.35 * k; o.ph += dt * 9; if (o.t > 1.5) o.yaw += Math.sin((o.t - 1.5) * 2.4) * dt * 1.5; if (o.t > 4.4) { o.st = hide ? 'huddle' : 'graze'; o.to = null; o.t = 0; o.roll = o.tilt = 0; o.cool = 4; o.h2 = true; } }
    // somebody is coming through
    for (const v of vs) { const x = v.x - o.x, z = v.z - o.z, l = Math.hypot(x, z), v2 = v.speed || 0; if (l < (v.big ? 8.5 : 5) && v2 > 1.5 && o.st !== 'trot' && o.st !== 'wobble' && o.cool < 6) { const a = Math.atan2(-x, -z) + rnd(0.7); for (let k = 0; k < 5; k++) { const b = a + (k ? rnd(1.6) : 0), m = 6 + Math.random() * 6, tx = o.x + Math.sin(b) * m, tz = o.z + Math.cos(b) * m; if (good(tx, tz, 1)) { go(o, tx, tz, 'trot'); break; } } o.cool = 7; if (Math.random() < 0.35) moo(o, 0.8); } bump(o, v, l, x, z, v2, dt); }
    if (sp) { const x = o.x + Math.sin(o.yaw) * sp * dt, z = o.z + Math.cos(o.yaw) * sp * dt; if (W.collide(x, z, 0.8, hits).length || W.COUNTY.off(x, z) < 0.4 && !o.push) { o.to = null; o.t = 99; } else { o.x = x; o.z = z; } }
    if (Math.abs(o.vx) + Math.abs(o.vz) > 0.02) { o.x += o.vx * dt; o.z += o.vz * dt; for (const c of W.collide(o.x, o.z, 0.9, hits)) { o.x += c.nx * c.depth; o.z += c.nz * c.depth; } const f = Math.exp(-3.2 * dt); o.vx *= f; o.vz *= f; legs = Math.max(legs, clamp(Math.hypot(o.vx, o.vz) / 3)); o.ph += dt * 9; } o.push = Math.max(0, o.push - dt);
    for (const q of h.list) if (q !== o && !q.carry) { const x = o.x - q.x, z = o.z - q.z, l = Math.hypot(x, z); if (l < 1.7 && l > 0.01) { o.x += x / l * (1.7 - l) * dt * 2; o.z += z / l * (1.7 - l) * dt * 2; } }
    const g = W.heightAt(o.x, o.z); o.y += (g - o.y) * ease(14, dt); if (Math.abs(g - o.y) > 1.5) o.y = g; o.head += (head - o.head) * ease(2.6, dt); o.legs += (legs - o.legs) * ease(8, dt); o.lie += (lie - o.lie) * ease(2.2, dt); o.squash *= Math.exp(-7 * dt);
  }
  function huddle(o) { const h = o.h, a = (h.list.indexOf(o) / h.list.length) * 6.28, r = 1.2 + 0.55 * h.list.length * 0.5; go(o, h.x + Math.cos(a) * r, h.z + Math.sin(a) * r, 'huddle'); }
  // the kart bounces off; the truck and the tank move it along in front of them. Nobody gets through, and nobody gets hurt
  function bump(o, v, l, x, z, v2, dt) {
    if (Math.abs((v.y || 0) - o.y) > 2.2) return; const s = Math.sin(v.yaw), c = Math.cos(v.yaw), al = -x * s - z * c, ac1 = -x * c + z * s, hl = v.tank ? 4.4 : v.big ? 2.7 : 0.95, hw = v.tank ? 2.2 : v.big ? 1.5 : 0.55, R = 0.78, px = clamp(al, -hl, hl), pz = clamp(ac1, -hw, hw); let ex = al - px, ez = ac1 - pz, e = Math.hypot(ex, ez); if (e > R) return; if (e < 0.02) { ex = al > 0 ? 1 : -1; ez = 0; e = 1; } const nx = (ex * s + ez * c) / e, nz = (ex * c - ez * s) / e, over = R - (e === 1 ? 0 : e), rel = (v.vx - o.vx) * nx + (v.vz - o.vz) * nz;
    if (v.big) { o.x += nx * over; o.z += nz * over; if (rel > 0) { o.vx += nx * rel * 1.05; o.vz += nz * rel * 1.05; const k = v.tank ? 0.02 : 0.06; v.vx -= nx * rel * k; v.vz -= nz * rel * k; } o.push = 0.4; if (o.st !== 'trot' && o.st !== 'wobble') { o.st = 'stare'; o.t = 0; } if (rel > 2 && o.cool2 !== (time | 0)) { o.cool2 = time | 0; moo(o, 1); on.bump(o, rel, v); } }
    else { v.x -= nx * over; v.z -= nz * over; if (rel > 0) { v.vx -= nx * rel * 1.55; v.vz -= nz * rel * 1.55; v.w += rnd(1.2) * clamp(rel / 6); o.vx += nx * rel * 0.12; o.vz += nz * rel * 0.12; o.squash = Math.max(o.squash, clamp(rel / 14, 0, 0.5)); if (rel > 1.2) { moo(o, 1); on.bump(o, rel, v); } } }
  }

  // ---------------------------------------------------------------- up in it
  function lift(o, S) { o.carry = { t: 0, T: lerp(5, 9, Math.random()), a: Math.atan2(o.x - S.x, o.z - S.z), r: Math.max(4, Math.hypot(o.x - S.x, o.z - S.z)), y0: o.y, top: lerp(9, 22, Math.random()), spin: rnd(1) > 0 ? 0.9 : -0.9, tz: rnd(0.9), tx: rnd(0.7), h0: Math.random() * 6 }; o.st = 'air'; o.head = 0; api.up++; moo(o, 1); on.lift(o); }
  function flying(o, dt, S) {
    const q = o.carry, f = o.drop; o.ph += dt * 2.4; o.legs += (0.55 - o.legs) * ease(3, dt); o.head += (0.12 + 0.12 * Math.sin(time + o.seed) - o.head) * ease(2, dt); o.lie *= Math.exp(-4 * dt);
    if (q) {
      q.t += dt; const k = clamp(q.t / (q.T * 0.7)), e = k * k * (3 - 2 * k); q.a += (0.75 + S.v * 0.022) * dt; const r = lerp(q.r, Math.max(S.R * 0.32 + 5 + q.top * 0.25, S.girth(q.top * e) + 4), clamp(q.t * 0.5)); o.x = S.x + Math.sin(q.a) * r; o.z = S.z + Math.cos(q.a) * r; const g = W.heightAt(o.x, o.z); o.y = Math.max(g + 0.2, lerp(q.y0, Math.max(g, S.y) + q.top, e) + Math.sin(q.t * 1.4 + q.h0) * 0.9 * e); o.yaw += q.spin * dt; o.roll = Math.sin(q.t * 0.8 + q.h0) * q.tz * e; o.tilt = Math.sin(q.t * 0.6) * q.tx * e;
      if (q.t < q.T && S.stage === 'down') return true; const to = landing(o, S), l = Math.hypot(to.x - o.x, to.z - o.z), T1 = clamp(l / 13, 1.8, 3.6), G = 9; o.carry = null; o.drop = { t: 0, T: T1, x0: o.x, y0: o.y, z0: o.z, ...to, vy: (to.y - o.y + 0.5 * G * T1 * T1) / T1, G, roll: o.roll, tilt: o.tilt, spin: q.spin }; return true;
    }
    if (f) { f.t += dt; const k = clamp(f.t / f.T); o.x = lerp(f.x0, f.x, k); o.z = lerp(f.z0, f.z, k); o.y = Math.max(W.heightAt(o.x, o.z), f.y0 + f.vy * f.t - 0.5 * f.G * f.t * f.t); o.yaw += f.spin * dt * (1 - k); const u = 1 - clamp(k * 1.35); o.roll = f.roll * u; o.tilt = f.tilt * u; if (k < 1) return true; o.drop = null; o.y = f.y; o.st = 'wobble'; o.t = 0; o.squash = 1; o.roll = o.tilt = 0; const l = Math.hypot(o.x - d.x, o.z - d.z); if (l < 90) { fx.burst(o.x, o.y + 0.1, o.z, W.surfAt(o.x, o.z), 4); } if (l < 34) moo(o, 1.5, true); else moo(o, 0.8); on.land(o, l); return true; }
    return false;
  }
  function landing(o, S) { let b = null, m = 1e9; for (let i = 0; i < 50; i++) { const a = Math.random() * 6.28, l = S.R + 8 + Math.random() * 38, x = S.x + Math.sin(a) * l, z = S.z + Math.cos(a) * l; if (!good(x, z, 1.4)) continue; const w = l + Math.random() * 20 + (Math.sin(a) * S.dirX + Math.cos(a) * S.dirZ > 0.5 ? 40 : 0) + Math.abs(Math.hypot(x - d.x, z - d.z) - 18) * 0.35; if (w < m) { m = w; b = { x, z, y: W.heightAt(x, z) }; } } return b || { x: o.hx, z: o.hz, y: W.heightAt(o.hx, o.hz) }; }

  // ---------------------------------------------------------------- all of them
  let time = 0, slow = 0; cows.forEach(home);
  function update(dt, storm, vs) {
    time += dt; U.uT.value = time; slow -= dt; const S = storm.S, reach = phone ? 95 : 150; let any = false, up = 0;
    if (slow <= 0) { slow = 0.3; for (const h of herds) { h.near = Math.hypot(h.x - d.x, h.z - d.z); } }
    for (const h of herds) { if (h.near < 80) { h.moo -= dt; if (h.moo <= 0) { h.moo = 6 + Math.random() * 14; const o = h.list[(Math.random() * h.list.length) | 0]; if (o && !o.carry) moo(o, storm.on ? 0.9 : 0.6); } } }
    for (const o of cows) {
      if (o.st === 'hung') { up++; o.shown = true; draw(o); any = true; continue; } if (o.carry || o.drop) { up++; flying(o, dt, S); draw(o); any = true; continue; } if (storm.alive && S.ef >= 2 && api.aloft < (phone ? 4 : 7) && o.st !== 'wobble') { const r = Math.hypot(o.x - S.x, o.z - S.z); if (r < S.R * 0.8 && Math.random() < dt * 1.1) { lift(o, S); continue; } }
      const l = Math.hypot(o.x - d.x, o.z - d.z), show = l < reach + 40 || o.st === 'wobble'; if (!show) { if (o.shown) { o.shown = false; mesh.setMatrixAt(o.i, NIL); any = true; } continue; } o.shown = true; any = true; if (l < reach || o.st === 'wobble') think(o, dt, S, storm, vs); draw(o);
    }
    api.aloft = up; mesh.visible = any; if (any) { mesh.instanceMatrix.needsUpdate = true; aA.needsUpdate = true; aB.needsUpdate = true; }
  }
  const api = { herds, cows, mesh, update, moo, home, up: 0, aloft: 0, last: null,
    // something good on the ground at p: the nearest few come over for it. And how many have got there
    feed(p, r) { const l = cows.filter((o) => !o.carry && !o.drop && ['graze', 'walk', 'stare', 'lie'].includes(o.st) && Math.hypot(o.x - p.x, o.z - p.z) < r).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 3); l.forEach((o, i) => { const q = Math.hypot(o.x - p.x, o.z - p.z); if (q > 2.6) { const a = Math.atan2(o.x - p.x, o.z - p.z) + (i - 1) * 0.5; go(o, p.x + Math.sin(a) * 1.9, p.z + Math.cos(a) * 1.9); o.lie = 0; } }); return l.length; },
    eaters: (x, z) => cows.filter((o) => !o.carry && Math.hypot(o.x - x, o.z - z) < 2.9).length,
    restore(near = null) { for (const o of cows) if (!near || Math.hypot(o.x - o.hx, o.z - o.hz) > 3 && near(o.hx, o.hz)) { home(o); o.shown = false; } },
    startle() { for (const o of cows) if (!o.carry && !o.drop && (o.st === 'graze' || o.st === 'lie') && Math.hypot(o.x - d.x, o.z - d.z) < 60) { o.st = 'stare'; o.t = 0; o.cool = 0; } },
    // the panel: the nearest herd, all of it, now
    send(S) { let b = null, m = 1e9; for (const h of herds) { const l = Math.hypot(h.x - S.x, h.z - S.z); if (l < m) { m = l; b = h; } } if (!b) return; b.list.forEach((o, i) => { if (o.carry || o.drop) return; const a = i / b.list.length * 6.28, r = S.R * 0.5 + 3; o.x = S.x + Math.sin(a) * r; o.z = S.z + Math.cos(a) * r; o.y = W.heightAt(o.x, o.z); setTimeout(() => { if (!o.carry && !o.drop) lift(o, S); }, i * 280); }); },
  };
  return api;
}
