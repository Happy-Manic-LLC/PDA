// Go-kart test: the people in the BOTTLE BOWL, in I MUST MONSTER TRUCK! Every one of them is a picture that turns to face you, and the graphics card decides
// what each is doing: sitting, clapping, standing, jumping about with a foam hand, holding an umbrella, ducking, or on the way out. That way there can be
// twenty thousand and they cost next to nothing. What they feel like comes from the show (show.js), the weather from the sky:
//   mood 0 to 3 = bored, warm, loud, wild; rain 0 to 1 = how many have put something over their heads; hail 0 to 1; leave(true) = everybody out, by the
//   nearest exit, along the row and then up or down the steps; leave(false) = and back again. Nobody gets hurt.
// When it is wild, hats go up. (PLEASE DRINK AGAIN has the painted rows it always had: arenaview.js)
import * as THREE from 'three';
import { DOORS, DOOR } from './arena.js';

const POSES = ['SIT', 'CLAP', 'STAND', 'ARMS', 'FOAM', 'DUCK', 'UMBRELLA', 'PONCHO'], WHO = 6, CW = 128, CH = 160, M1 = 78;          // (M1 = pixels to a metre)
const KEY = '#00ff00', KEY2 = '#00b400';          // (drawn in this green: each one's own colour goes there)
const SHIRTS = ['#c3302a', '#2f5fae', '#efe8d8', '#2c2c30', '#e0a21c', '#4d8a3c', '#7a4a9a', '#d8642a', '#8fa3b0', '#efefef', '#1f7f97', '#ff5fa8', '#c3302a', '#e0a21c'], SKIN = ['#f1c7a3', '#d9a27a', '#a8704a', '#6f4a33', '#edb98f', '#8a5a3c'], HAIR = ['#2a1c12', '#c8a05a', '#17130f', '#8a8a88', '#5a3a1e', '#b0431c'];

// one of them, doing one thing. x = the middle, y = where the feet are
function person(g, pose, w, x, y) {
  const m = M1, skin = SKIN[w], big = w === 2 ? 1.12 : w === 4 ? 0.92 : 1, sit = pose === 0 || pose === 1 || pose === 5, hip = y - (sit ? 0.5 : 0.86) * m * big, neck = hip - (pose === 5 ? 0.34 : 0.55) * m * big, head = neck - 0.15 * m, arm = (pts, c, r = 0.1) => { g.strokeStyle = c; g.lineWidth = r * m; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(x + a * m, b) : g.moveTo(x + a * m, b))); g.stroke(); };
  // legs
  const jeans = ['#39465f', '#4a4038', '#2b2f3a', '#5a5f68', '#31486b', '#3a3a3e'][w]; for (const s of [-1, 1]) arm(sit ? [[s * 0.1, hip], [s * 0.17, hip + 0.1 * m], [s * 0.16, y - 0.04 * m]] : [[s * 0.1, hip - 0.05 * m], [s * 0.13, y - 0.05 * m]], jeans, 0.17);
  // the body, and a belly on one of them
  const hw = (w === 2 ? 0.3 : 0.23) * m * big; g.fillStyle = pose === 7 ? KEY2 : KEY; if (pose === 7) { g.fillStyle = KEY; g.beginPath(); g.moveTo(x, neck - 0.1 * m); g.lineTo(x + 0.42 * m, hip + 0.22 * m); g.lineTo(x - 0.42 * m, hip + 0.22 * m); g.closePath(); g.fill(); g.fillStyle = KEY2; g.fillRect(x - 0.02 * m, neck, 0.04 * m, hip - neck + 0.2 * m); } else { g.beginPath(); g.roundRect(x - hw, neck, hw * 2, hip - neck + 0.1 * m, 0.1 * m); g.fill(); g.fillStyle = KEY2; g.fillRect(x - hw, hip - 0.02 * m, hw * 2, 0.1 * m); }
  // the head, hair or a cap; a face, just about
  const hd = (yy) => { g.fillStyle = skin; g.beginPath(); g.ellipse(x, yy, 0.125 * m, 0.15 * m, 0, 0, 7); g.fill(); if (pose === 7) { g.strokeStyle = KEY; g.lineWidth = 0.075 * m; g.beginPath(); g.arc(x, yy, 0.16 * m, Math.PI * 0.95, Math.PI * 2.05); g.stroke(); } else if (w % 2) { g.fillStyle = HAIR[w]; g.beginPath(); g.ellipse(x, yy - 0.05 * m, 0.14 * m, 0.13 * m, 0, Math.PI, 0); g.fill(); if (w === 3) { g.fillRect(x - 0.14 * m, yy - 0.05 * m, 0.05 * m, 0.24 * m); g.fillRect(x + 0.09 * m, yy - 0.05 * m, 0.05 * m, 0.24 * m); } } else { g.fillStyle = ['#c3201c', '', '#1f3f7a', '', '#ffc81e'][w]; g.beginPath(); g.ellipse(x, yy - 0.06 * m, 0.145 * m, 0.11 * m, 0, Math.PI, 0); g.fill(); g.fillRect(x - 0.17 * m, yy - 0.075 * m, 0.34 * m, 0.035 * m); } g.fillStyle = '#2a1a14'; for (const s of [-1, 1]) g.fillRect(x + s * 0.05 * m - 1.5, yy - 0.005 * m, 3.4, 4); if (pose > 1 && pose !== 5) { g.beginPath(); g.ellipse(x, yy + 0.075 * m, 0.04 * m, 0.035 * m, 0, 0, 7); g.fill(); } else g.fillRect(x - 0.03 * m, yy + 0.07 * m, 0.06 * m, 2.4); };
  const sh = neck + 0.1 * m, sl = pose === 7 ? KEY : KEY2;
  if (pose === 5) { hd(head + 0.13 * m); for (const s of [-1, 1]) arm([[s * 0.24, sh], [s * 0.33, sh - 0.12 * m], [s * 0.1, sh - 0.27 * m]], skin, 0.085); return; }
  hd(head); const up = (s, c = skin) => { arm([[s * 0.24, sh], [s * 0.3, sh - 0.16 * m]], sl, 0.12); arm([[s * 0.3, sh - 0.16 * m], [s * 0.34, sh - 0.52 * m]], c, 0.085); }, down = (s) => { arm([[s * 0.24, sh], [s * 0.3, sh + 0.2 * m]], sl, 0.12); arm([[s * 0.3, sh + 0.2 * m], [s * (sit ? 0.14 : 0.29), sh + 0.38 * m]], skin, 0.085); }, hands = () => { for (const s of [-1, 1]) { arm([[s * 0.24, sh], [s * 0.28, sh + 0.16 * m]], sl, 0.12); arm([[s * 0.28, sh + 0.16 * m], [s * 0.04, sh + 0.02 * m]], skin, 0.085); } };
  if (pose === 0) { down(-1); down(1); if (w === 2) { g.fillStyle = '#f2efe6'; g.fillRect(x + 0.06 * m, sh + 0.24 * m, 0.14 * m, 0.17 * m); g.fillStyle = '#c3201c'; g.fillRect(x + 0.09 * m, sh + 0.24 * m, 0.03 * m, 0.17 * m); } } else if (pose === 1) hands(); else if (pose === 2) { if (w % 3 === 0) { up(1); down(-1); } else hands(); } else if (pose === 3) { up(-1); up(1); } else if (pose === 7) { down(-1); down(1); }
  else if (pose === 4) { down(-1); arm([[0.24, sh], [0.3, sh - 0.12 * m]], sl, 0.12); const a = x + 0.34 * m, b = sh - 0.2 * m; g.fillStyle = KEY; g.beginPath(); g.roundRect(a - 0.19 * m, b - 0.34 * m, 0.38 * m, 0.42 * m, 0.1 * m); g.fill(); g.beginPath(); g.roundRect(a - 0.07 * m, b - 0.7 * m, 0.15 * m, 0.5 * m, 0.07 * m); g.fill(); g.beginPath(); g.ellipse(a - 0.22 * m, b - 0.16 * m, 0.07 * m, 0.13 * m, 0.5, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = `900 ${0.25 * m}px Impact, sans-serif`; g.textAlign = 'center'; g.fillText('#1', a, b - 0.06 * m); }
  else if (pose === 6) { down(-1); arm([[0.24, sh], [0.2, sh - 0.02 * m], [0.12, sh - 0.1 * m]], sl, 0.11); arm([[0.12, sh - 0.06 * m], [0.1, head - 0.42 * m]], '#3a3a3e', 0.03); const cy = head - 0.24 * m, cx = x + 0.06 * m; for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? KEY : '#f2efe6'; g.beginPath(); g.moveTo(cx, cy - 0.3 * m); const a0 = -0.68 + i * 0.68 / 3, a1 = a0 + 0.68 / 3; g.quadraticCurveTo(cx + a0 * m * 0.9, cy - 0.24 * m, cx + a0 * m, cy); g.quadraticCurveTo(cx + (a0 + a1) / 2 * m, cy - 0.07 * m, cx + a1 * m, cy); g.quadraticCurveTo(cx + a1 * m * 0.9, cy - 0.24 * m, cx, cy - 0.3 * m); g.fill(); } }
}

export function buildStands({ to, LV, ringAt, exits, tex, lam, phone, R }) {
  const u = { uTime: { value: 0 }, uMood: { value: 0 }, uRain: { value: 0 }, uHail: { value: 0 }, uGo: { value: -1 }, uBack: { value: 99 } }, s = { mood: 0, out: false, empty: 0 }, jobs = [], hats = [], seats = []; let mat = null;
  const STEP = phone ? 1.12 : 0.66, SIZE = phone ? 1.22 : 1;
  jobs.push(() => {
    const t = tex(CW * POSES.length, CH * WHO, (g) => { g.clearRect(0, 0, CW * POSES.length, CH * WHO); for (let w = 0; w < WHO; w++) POSES.forEach((_, p) => { g.save(); g.beginPath(); g.rect(p * CW + 1, w * CH + 1, CW - 2, CH - 2); g.clip(); person(g, p, w, (p + 0.5) * CW, (w + 1) * CH - 3); g.restore(); }); }); t.anisotropy = 2;
    mat = lam({ map: t, alphaTest: 0.42 }); mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 iPos, iMid, iTo, iCol; attribute vec4 iR; uniform float uTime, uMood, uRain, uHail, uGo, uBack; varying vec3 vCol;`).replace('#include <uv_vertex>', '').replace('#include <begin_vertex>', `
        // m = how worked up this one is: some are always ahead of the others, and somebody is never impressed
        float m = uMood + (iR.y - 0.5) * 1.1 - step(0.96, iR.z) * 1.6, beat = uTime * (2.1 + 2.6 * iR.x) + iR.z * 40.0, pose = 0.0, hop = 0.0;
        if (m < 0.55) { pose = step(0.965, fract(beat * 0.021)); } else if (m < 1.5) { pose = step(0.5, fract(beat * 1.1)); } else if (m < 2.35) { pose = fract(beat * 0.17) < 0.4 ? 3.0 : 2.0; hop = 0.05 * abs(sin(beat * 1.3)); } else { pose = iR.x < 0.34 ? 4.0 : fract(beat * 0.4) < 0.8 ? 3.0 : 2.0; hop = 0.34 * abs(sin(beat * 1.55)); }
        float cover = step(iR.w, uRain * 0.86), high = pose; if (cover > 0.5) { pose = iR.w < uRain * 0.5 ? 6.0 : 7.0; hop *= 0.7; }
        float duck = step(fract(iR.w * 7.13 + 0.11), uHail); if (duck > 0.5) { pose = 5.0; hop = 0.05 * abs(sin(uTime * 9.0 + iR.x * 9.0)); }
        // on the way out: get up, along the row, then by the steps to the exit. And back the same way
        vec3 at = iPos; float show = 1.0; if (uGo >= 0.0) { float v = 2.3 + 1.3 * iR.x, l1 = distance(iPos, iMid), l2 = distance(iMid, iTo), q = max(0.0, uGo - 0.3 - 3.2 * iR.z) * v; if (uBack < 90.0) q = max(0.0, (l1 + l2) - max(0.0, uBack - 6.0 * iR.z) * v * 0.7);
          if (q > 0.01) { at = q < l1 ? mix(iPos, iMid, q / max(0.01, l1)) : mix(iMid, iTo, min(1.0, (q - l1) / max(0.01, l2))); show = step(q, l1 + l2 - 0.05); pose = cover > 0.5 ? pose : 2.0; if (duck > 0.5) pose = 5.0; hop = 0.07 * abs(sin(q * 3.1)); } }
        float who = floor(iR.x * 5.99); vMapUv = vec2((pose + uv.x) / 8.0, 1.0 - (who + 1.0 - uv.y) / 6.0); vCol = iCol;
        vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - at; vec2 right = normalize(vec2(eye.z, -eye.x) + 1e-5); float big = ${(SIZE).toFixed(2)} * (0.94 + 0.12 * iR.y) * show;
        vec3 transformed = at + vec3(right.x * position.x * big, position.y * big + hop, right.y * position.x * big);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol;').replace('#include <map_fragment>', '#include <map_fragment>\n{ float k = diffuseColor.g - max(diffuseColor.r, diffuseColor.b); if (k > 0.05) diffuseColor.rgb = mix(diffuseColor.rgb, vCol * diffuseColor.g, clamp(k * 3.0, 0.0, 1.0)); }'); }; });
  const c = new THREE.Color(), ring0 = ringAt(0, 3), gate = (p, d) => p[2] < -0.97 && DOORS.some((q) => Math.abs(p[1] + p[3] * d - q.z) < DOOR.hw + 0.8);
  // one tier, in six pieces round the ring, so that what is behind you is not drawn
  LV.forEach((L, k) => jobs.push(() => {
    const rows = Math.round((L.to - L.from) / 1.05), parts = Array.from({ length: 6 }, () => []), ex = exits.map((p) => ({ p, a: Math.atan2(p[1] - 8, p[0] - 410) })); for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows, d = L.from + (L.to - L.from) * t, y = L.y0 + (L.y1 - L.y0) * t - 0.06, ring = ringAt(d, 6); let left = R() * STEP; for (let i = 0; i < ring.length - 1; i++) {
        const a = ring[i], b = ring[i + 1], A = [a[0] + a[2] * d, a[1] + a[3] * d], B = [b[0] + b[2] * d, b[1] + b[3] * d], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (!k && gate(a, d) && gate(b, d)) { continue; }
        for (; left < l; left += STEP * (0.92 + R() * 0.16)) { if (R() < 0.055) continue; const q = left / l, x = A[0] + (B[0] - A[0]) * q, z = A[1] + (B[1] - A[1]) * q; let e = null, m = 1e9; for (const o of ex) { const X = o.p[0] + o.p[2] * d, Z = o.p[1] + o.p[3] * d, w = (X - x) ** 2 + (Z - z) ** 2; if (w < m) { m = w; e = o.p; } } const dx = L.from + 2.2, off = d - dx; if (m < 2.5 ** 2 && off > -0.7 && off < 5) continue; if (m < 1.1) continue;          // (the exit itself, and the steps to it)
          parts[Math.floor((Math.atan2(z - 8, x - 410) / 6.2832 + 1) * 6) % 6].push([x, y, z, e[0] + e[2] * d, y, e[1] + e[3] * d, e[0] + e[2] * (dx + 0.6), L.y0 + (L.y1 - L.y0) * 2.4 / (L.to - L.from), e[1] + e[3] * (dx + 0.6)]); } left -= l; } }
    for (const list of parts) { const n = list.length; if (!n) continue; const g = new THREE.InstancedBufferGeometry(), w = CW / M1 / 2, h = CH / M1; g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, w, h, 0, -w, h, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0.35, 0, 1, 0.35, 0, 1, 0.35, 0, 1, 0.35], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const P = new Float32Array(n * 3), Q = new Float32Array(n * 3), T = new Float32Array(n * 3), C = new Float32Array(n * 3), Z = new Float32Array(n * 4); list.forEach((p, i) => { P.set(p.slice(0, 3), i * 3); Q.set(p.slice(3, 6), i * 3); T.set(p.slice(6, 9), i * 3); c.set(SHIRTS[(R() * SHIRTS.length) | 0]); C.set([c.r, c.g, c.b], i * 3); Z.set([R(), R(), R(), R()], i * 4); if (R() < 0.012) seats.push([p[0], p[1], p[2]]); }); for (const [nm, a, z] of [['iPos', P, 3], ['iMid', Q, 3], ['iTo', T, 3], ['iCol', C, 3], ['iR', Z, 4]]) g.setAttribute(nm, new THREE.InstancedBufferAttribute(a, z)); g.instanceCount = n;
      const box = new THREE.Box3().setFromArray(P); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 3; const q = new THREE.Mesh(g, mat); q.receiveShadow = false; to.add(q); s.count = (s.count || 0) + n; } }));
  // ---------------------------------------------------------------- hats
  const N = phone ? 40 : 90; let hm = null; const H = new THREE.Matrix4(), E = new THREE.Euler(), Q4 = new THREE.Quaternion(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), nil = new THREE.Matrix4().makeScale(0, 0, 0); jobs.push(() => {
    const g = new THREE.SphereGeometry(0.2, 8, 4, 0, 6.3, 0, Math.PI / 2), brim = new THREE.CylinderGeometry(0.2, 0.2, 0.02, 8); brim.translate(0, 0.01, 0.13); const pos = [...g.toNonIndexed().attributes.position.array, ...brim.toNonIndexed().attributes.position.array], nor = [...g.toNonIndexed().attributes.normal.array, ...brim.toNonIndexed().attributes.normal.array], gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); gg.scale(1.5, 1.5, 1.5);
    hm = new THREE.InstancedMesh(gg, lam({ side: THREE.DoubleSide }), N); hm.frustumCulled = false; for (let i = 0; i < N; i++) { hm.setMatrixAt(i, nil); hm.setColorAt(i, c.set(SHIRTS[(R() * SHIRTS.length) | 0])); hats.push({ on: false, i }); } to.add(hm); });
  let due = 0; function toss(dt, rate) {
    if (!hm) return; due += rate * dt; while (due > 1) { due--; const o = hats.find((q) => !q.on), p = seats[(Math.random() * seats.length) | 0]; if (!o || !p) break; const inx = 410 - p[0], inz = 8 - p[2], l = Math.hypot(inx, inz) || 1; Object.assign(o, { on: true, t: 0, x: p[0], y: p[1] + 1.9, z: p[2], vx: inx / l * (2 + Math.random() * 7), vy: 7 + Math.random() * 7, vz: inz / l * (2 + Math.random() * 7), a: Math.random() * 6, w: 4 + Math.random() * 8 }); }
    let any = false; for (const o of hats) if (o.on) { any = true; o.t += dt; o.vy -= 9.8 * dt; const k = Math.exp(-0.5 * dt); o.vx *= k; o.vz *= k; o.vy = Math.max(o.vy, -7); if (o.y > 0.06 || o.vy > 0) { o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.a += o.w * dt; } const low = s.floor(o.x, o.z) + 0.05; if (o.y < low) o.y = low; if (o.t > 9) { o.on = false; hm.setMatrixAt(o.i, nil); continue; } Q4.setFromEuler(E.set(Math.sin(o.a) * 1.2, o.a, 0)); hm.setMatrixAt(o.i, H.compose(V.set(o.x, o.y, o.z), Q4, one)); } hm.visible = any; if (any) hm.instanceMatrix.needsUpdate = true;
  }
  // how high the stands are, out there (a hat comes down on somebody)
  s.floor = (x, z) => { const ax = Math.abs(x - 410) - 60, az = Math.abs(z - 8) - 32, o = (ax > 0 && az > 0 ? Math.hypot(ax, az) : Math.max(ax, az)) - 10; if (o < 5) return 0; for (const L of LV) if (o < L.to + 0.5) return L.y0 + (L.y1 - L.y0) * Math.max(0, Math.min(1, (o - L.from) / (L.to - L.from))); return 33; };
  void ring0;
  return {
    jobs, s, u,
    // mood as the crowd meter says (0 to 3), the weather, and whether they have to go
    update(dt, { mood = 0, rain = 0, hail = 0, leave = false } = {}) {
      u.uTime.value += dt; s.mood += (mood - s.mood) * Math.min(1, dt * 2.6); u.uMood.value = s.mood; u.uRain.value += Math.max(-dt * 0.12, Math.min(dt * 0.22, rain - u.uRain.value)); u.uHail.value += Math.max(-dt * 0.3, Math.min(dt * 1.6, hail - u.uHail.value));
      if (leave) { if (u.uGo.value < 0 || u.uBack.value < 90) { u.uGo.value = 0; u.uBack.value = 99; } u.uGo.value = Math.min(99, u.uGo.value + dt); s.out = true; s.empty = Math.min(1, u.uGo.value / 15); } else if (u.uGo.value >= 0) { if (u.uBack.value >= 90) { if (u.uGo.value < 6) { u.uBack.value = 60; } else u.uBack.value = 0; } u.uBack.value += dt; s.empty = Math.max(0, 1 - u.uBack.value / 24); if (u.uBack.value > 26) { u.uGo.value = -1; u.uBack.value = 99; s.out = false; } }
      toss(dt, s.mood > 2.3 && !s.out ? 16 * (s.mood - 2) : 0);
    },
    wave(n = 30) { due += n; }, get count() { return s.count || 0; },
  };
}
