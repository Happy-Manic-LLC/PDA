// Go-kart test: a great deal of water let go at once, wherever it is let go (the town's water tower). A shallow sheet of it on a grid: each
// square pushes what it holds towards its lower neighbours, so it runs wherever the ground does, round the houses and into the dips.
// First it rushes, and shoves whatever is loose; then it lies about in puddles on wet ground for a minute, and dries up.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, rnd = (k = 1) => (Math.random() * 2 - 1) * k;

export function buildFlood(scene, { phone, ground, walls, fx, on }) {
  const N = phone ? 46 : 64, SIZE = 112, CS = SIZE / N, NN = N * N, b = new Float32Array(NN), w = new Float32Array(NN), qx = new Float32Array(NN), qz = new Float32Array(NN), wetness = new Float32Array(NN), dip = new Float32Array(NN), out = { h: 0, vx: 0, vz: 0 }, fast = [];
  const s = { live: false, t: 0, x0: 0, z0: 0, src: null, ready: 0, HOLD: 4.6, much: 165 };
  const P = new Float32Array(NN * 3), K = new Float32Array(NN * 4), I = []; for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const k = j * N + i; I.push(k, k + N, k + 1, k + 1, k + N, k + N + 1); }
  const g = new THREE.BufferGeometry(), pA = new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage), cA = new THREE.BufferAttribute(K, 4).setUsage(THREE.DynamicDrawUsage), nA = new THREE.BufferAttribute(new Float32Array(NN * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3); g.setAttribute('position', pA); g.setAttribute('color', cA); g.setAttribute('normal', nA); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.2, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; scene.add(m);
  const DEEP = new THREE.Color('#5c8088'), FOAM = new THREE.Color('#e4ebe2'), DAMP = new THREE.Color('#33291c'), PIPE = 9.8 * CS * 0.9;
  function step(dt) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, h = b[k] + w[k]; if (i < N - 1) { const q = k + 1; qx[k] = w[k] + w[q] < 0.003 ? 0 : (qx[k] + PIPE * (h - b[q] - w[q]) * dt * Math.min(0.9, Math.max(w[k], w[q]))) * 0.995; } if (j < N - 1) { const q = k + N; qz[k] = w[k] + w[q] < 0.003 ? 0 : (qz[k] + PIPE * (h - b[q] - w[q]) * dt * Math.min(0.9, Math.max(w[k], w[q]))) * 0.995; } }
    const a = CS * CS; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, o = Math.max(0, qx[k]) + Math.max(0, qz[k]) + Math.max(0, i ? -qx[k - 1] : 0) + Math.max(0, j ? -qz[k - N] : 0), v = w[k] * a / dt; if (o > v) { const q = v / o; if (qx[k] > 0) qx[k] *= q; if (qz[k] > 0) qz[k] *= q; if (i && qx[k - 1] < 0) qx[k - 1] *= q; if (j && qz[k - N] < 0) qz[k - N] *= q; } }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; w[k] = Math.max(0, w[k] + ((i ? qx[k - 1] : 0) - qx[k] + (j ? qz[k - N] : 0) - qz[k]) * dt / a); }
  }
  const cell = (x, z) => { const i = Math.floor((x - s.x0) / CS), j = Math.floor((z - s.z0) / CS); return i < 1 || j < 1 || i >= N - 1 || j >= N - 1 ? -1 : j * N + i; };
  // the lie of the land under it, a few rows a frame, from the moment the tower starts to go
  function survey(rows) { for (; rows > 0 && s.ready < N; rows--, s.ready++) { const j = s.ready; for (let i = 0; i < N; i++) { const k = j * N + i, x = s.x0 + (i + 0.5) * CS, z = s.z0 + (j + 0.5) * CS; b[k] = ground(x, z) + (walls(x, z) ? 4 : 0); P[k * 3] = x; P[k * 3 + 1] = b[k] - 0.5; P[k * 3 + 2] = z; dip[k] = clamp(0.5 + 0.5 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27 + x * 0.05)); } } }
  const api = Object.assign(s, { mesh: m, w,
    aim(x, z, dx, dz) { s.ready = 0; s.x0 = x + dx * 22 - SIZE / 2; s.z0 = z + dz * 22 - SIZE / 2; w.fill(0); qx.fill(0); qz.fill(0); wetness.fill(0); },
    start(x, z, dx, dz) { survey(N); Object.assign(s, { live: true, t: 0, src: [x, z, dx, dz], next: 0 }); m.visible = true; },
    stop() { s.live = false; m.visible = false; w.fill(0); qx.fill(0); qz.fill(0); on.roar(0, 0, 0, 0); },
    volume: () => w.reduce((a, q) => a + q, 0) * CS * CS,
    at(x, z) { if (!s.live) return null; const k = cell(x, z); if (k < 0) return null; const h = w[k]; if (h < 0.02) return null; const q = CS * Math.max(0.1, h); out.h = h; out.vx = clamp((qx[k] + qx[k - 1]) / 2 / q, -11, 11); out.vz = clamp((qz[k] + qz[k - N]) / 2 / q, -11, 11); return out; },
    // what you are driving on: 8 = running water, 5 = a puddle, -1 = none of ours
    surf(x, z) { if (!s.live) return -1; const k = cell(x, z); return k < 0 ? -1 : w[k] > 0.07 ? 8 : wetness[k] > 0.25 && dip[k] > 0.62 ? 5 : -1; },
    update(dt, all) {
      if (!s.live) { if (s.ready < N && s.x0) survey(phone ? 2 : 3); return; } s.t += dt; const [x, z, dx, dz] = s.src, pour = s.t < s.HOLD ? Math.min(1, s.t * 6) * (1 - 0.4 * s.t / s.HOLD) : 0;
      if (pour) for (let k = 0; k < 9; k++) { const u = (k % 3 - 1) * CS, v = ((k / 3 | 0) - 1) * CS, c = cell(x + u, z + v); if (c < 0) continue; w[c] += s.much * pour * dt / 9 / (CS * CS); const sp = 11 * w[c] * CS * pour; qx[c] = lerp(qx[c], dx * sp + u * 0.5, 0.35); qz[c] = lerp(qz[c], dz * sp + v * 0.5, 0.35); }
      if (s.t < 24 || !(s.skip = !s.skip)) { step(dt / 2); step(dt / 2); } const dry = Math.exp(-dt * (s.t < 7 ? 0.03 : s.t < 14 ? 0.3 : 0.09)); fast.length = 0; let most = 0;
      for (let k = 0; k < NN; k++) {
        w[k] *= dry; const h = w[k]; if (h > 0.03) wetness[k] = Math.min(1, wetness[k] + dt * 3); else if (s.t > 40) wetness[k] = Math.max(0, wetness[k] - dt / 22); const i = k % N, v = h > 0.03 && i ? (Math.abs(qx[k]) + Math.abs(qz[k])) / (CS * Math.max(0.1, h)) : 0; if (h > most) most = h; if (h > 0.14 && v > 2.4) fast.push(k);
        const lies = wetness[k] * clamp((dip[k] - 0.6) * 6) * clamp((68 - s.t) / 10), wet = clamp((h - 0.015) / 0.07), foam = clamp(clamp(v / 7) * 0.95 + 0.3 * Math.sin(i * 1.7 + s.t * 5) * Math.sin(k * 0.13 + s.t * 3) - 0.08) * clamp(1.4 - (s.t - 5) / 8) * wet, any = Math.max(wet, lies);
        P[k * 3 + 1] = b[k] + (h > 0.012 ? h + 0.05 + (h > 0.06 ? 0.04 * Math.sin(i * 2.1 + s.t * 9) * clamp(v / 5) : 0) : wetness[k] > 0.02 ? 0.045 : -0.3);
        const q = k * 4; K[q] = lerp(DAMP.r, lerp(DEEP.r, FOAM.r, foam), any); K[q + 1] = lerp(DAMP.g, lerp(DEEP.g, FOAM.g, foam), any); K[q + 2] = lerp(DAMP.b, lerp(DEEP.b, FOAM.b, foam), any); K[q + 3] = Math.max(any * 0.88, wetness[k] * 0.42); }
      pA.needsUpdate = cA.needsUpdate = true; if (s.t < 16 && (s.n = (s.n || 0) + 1) % 4 === 0) g.computeVertexNormals(); const v = pour ? 1 : Math.max(0, 1 - (s.t - s.HOLD) / 5); if (s.t < 14) on.roar(v, x + dx * Math.min(30, s.t * 6), 1, z + dz * Math.min(30, s.t * 6));
      // spray off the front of it, and what it runs into
      const F = fast.length; if (F && v > 0.05) { for (let k = 0; k < (phone ? 2 : 6); k++) { const c = fast[(Math.random() * F) | 0], X = P[c * 3] + rnd(1), Z = P[c * 3 + 2] + rnd(1), q = api.at(X, Z); if (q) fx.emit(X, b[c] + q.h, Z, q.vx * 0.8 + rnd(1.5), 1.5 + Math.random() * 4 * v, q.vz * 0.8 + rnd(1.5), k % 3 ? '#e6ece4' : '#93a9a6', 0.06 + Math.random() * 0.14, 0.8, { a: 0.85 }); }
        if ((s.next -= dt) < 0) { s.next = 0.07; for (let k = 0; k < 3; k++) { const c = fast[(Math.random() * F) | 0], q = api.at(P[c * 3], P[c * 3 + 2]); if (q) on.hit(P[c * 3], b[c], P[c * 3 + 2], q.vx, q.vz, q.h); } } }
      for (const o of all) { const c = api.at(o.x, o.z); if (!c || o.air) continue; const k = Math.min(1, dt * (o.tank ? 0.5 : o.big ? 0.9 : 1.6) * Math.min(1, c.h * 4)); o.vx += (c.vx - o.vx) * k; o.vz += (c.vz - o.vz) * k; if (c.h > 0.06 && o.mud) o.mud = Math.max(0, o.mud - dt * 1.4); }
      if (s.t > 70) api.stop();
    } });
  return api;
}
