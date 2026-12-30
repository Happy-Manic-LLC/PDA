// Go-kart test: where the tornado has been. A ribbon along its path, laid on the ground: the grass dark and combed flat, torn soil down the
// middle where it was strong; and along it, bits of whatever was there. It stays until REBUILD, or until the next storm needs the room.
import * as THREE from 'three';
import * as W from './world.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function buildTrack(scene, { phone, noise }) {
  const ROWS = phone ? 420 : 700, N = 9, V = ROWS * N, STEP = 3, P = new Float32Array(V * 3), A = new Float32Array(V * 3), ix = []; for (let j = 0; j < ROWS - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; ix.push(a, a + 1, a + N, a + 1, a + N + 1, a + N); }
  const g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(P, 3), q = new THREE.BufferAttribute(A, 3); p.setUsage(THREE.DynamicDrawUsage); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', p); g.setAttribute('aA', q); g.setIndex(ix); g.setDrawRange(0, 0);
  // aA: how dark, how torn, how far along (the comb of the grass runs with it)
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide, uniforms: { uN: { value: noise }, uLit: { value: 1 }, uFog: { value: new THREE.Color() }, uNear: { value: 40 }, uFar: { value: 400 } },
    vertexShader: 'attribute vec3 aA; varying vec3 vA; varying vec2 vP; varying float vD; void main() { vA = aA; vP = position.xz; vec4 m = modelViewMatrix * vec4(position, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 vA; varying vec2 vP; varying float vD; uniform sampler2D uN; uniform float uLit, uNear, uFar; uniform vec3 uFog; void main() { float n = texture2D(uN, vP * 0.045).r, c = texture2D(uN, vP * vec2(0.31, 0.27) + n * 0.4).r, s = texture2D(uN, vec2(vA.z * 0.02 + vP.x * 0.19, vP.y * 0.19 - vA.z * 0.02)).r; float torn = smoothstep(0.42, 0.75, vA.y * (0.55 + 0.9 * n)); vec3 col = mix(vec3(0.058, 0.066, 0.024) * (0.6 + 0.9 * s), vec3(0.075, 0.045, 0.026) * (0.55 + 0.9 * c), torn) * uLit; float a = vA.x * clamp(0.35 + 0.9 * n + 0.35 * s - 0.25, 0.0, 1.0); if (a < 0.012) discard; col = mix(col, uFog, smoothstep(uNear, uFar, vD)); gl_FragColor = vec4(col, min(0.86, a));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 1; m.visible = false; scene.add(m);
  // what it dropped along the way: boards, shingles, branches, sheets of metal, leaves
  const CAP = phone ? 90 : 260, KIND = [['#a8814d', 0.16, 0.05, 1.9], ['#5b4a44', 0.42, 0.03, 0.34], ['#6b4f33', 0.09, 0.09, 2.3], ['#c9ced2', 0.8, 0.02, 1.1], ['#e9e4d8', 0.14, 0.04, 1.3], ['#5f7f2f', 0.5, 0.12, 0.7], ['#8a6238', 0.2, 0.05, 1]], junk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), CAP); junk.count = 0; junk.frustumCulled = false; junk.castShadow = false; junk.receiveShadow = true; junk.visible = false; scene.add(junk);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(), VP = new THREE.Vector3(), VS = new THREE.Vector3(); let rows = 0, last = null, bits = 0, owed = 0, long = 0, head = 0; const hold = (x, z) => { const s = W.surfAt(x, z); return s === 5 || s === 8 ? 0 : s === 3 || s === 4 || s === 10 ? 0.42 : 1; };
  function row(x, z, yaw, wide, dark, torn, cut) {
    if (rows >= ROWS) { P.copyWithin(0, 60 * N * 3); A.copyWithin(0, 60 * N * 3); rows -= 60; } const sx = Math.cos(yaw), sz = -Math.sin(yaw);
    for (let i = 0; i < N; i++) { const u = (i / (N - 1)) * 2 - 1, X = x + sx * u * wide, Z = z + sz * u * wide, k = (rows * N + i) * 3, e = clamp((1 - Math.abs(u)) * 2.2); P[k] = X; P[k + 1] = W.heightAt(X, Z) + 0.05; P[k + 2] = Z; A[k] = cut ? 0 : dark * e * hold(X, Z); A[k + 1] = torn * (1 - u * u); A[k + 2] = long; }
    rows++; p.needsUpdate = q.needsUpdate = true; g.setDrawRange(0, Math.max(0, rows - 1) * (N - 1) * 6); m.visible = true;
  }
  return {
    mesh: m, junk, get rows() { return rows; }, get bits() { return bits; },
    update(S, dt, on) {
      const u = m.material.uniforms; u.uLit.value = 1 - 0.45 * S.dark; if (scene.fog) { u.uFog.value.copy(scene.fog.color); u.uNear.value = scene.fog.near; u.uFar.value = scene.fog.far; } if (!on) return; if (S.stage !== 'down') { last = null; return; }
      if (last && Math.hypot(S.x - last.x, S.z - last.z) < STEP) return; const l = last ? Math.hypot(S.x - last.x, S.z - last.z) : 0, jump = !last || l > 30; if (jump && last === null && rows) row(S.x, S.z, S.head, 1, 0, 0, true); else if (jump && rows) { row(last.x, last.z, head, 1, 0, 0, true); row(S.x, S.z, S.head, 1, 0, 0, true); }
      const go = last && !jump ? Math.atan2(S.x - last.x, S.z - last.z) : S.head; head = go; long += jump ? STEP : l; last = { x: S.x, z: S.z }; const wide = Math.max(4, S.r * (0.3 + 0.05 * S.force)); row(S.x, S.z, go, wide, clamp(0.55 + 0.12 * S.force) * (jump ? 0 : 1), clamp((S.force - 1) / 3.2), false);
      // what it lets go of, off to the sides
      owed += (0.35 + 0.3 * S.force) * (phone ? 0.5 : 1); while (owed >= 1) { owed--; const a = Math.random() * 6.283, r = wide * (0.3 + Math.random() * 1.1), x = S.x + Math.sin(a) * r, z = S.z + Math.cos(a) * r; if (!hold(x, z) || W.collide(x, z, 0.6, []).length) continue; const k = KIND[(Math.random() * KIND.length) | 0], i = bits % CAP; bits++; const f = 0.8 + Math.random() * 0.7; junk.setMatrixAt(i, M.compose(VP.set(x, W.heightAt(x, z) + k[2] * 0.5 + 0.03, z), Q.setFromEuler(E.set((Math.random() - 0.5) * 0.16, Math.random() * 6.28, (Math.random() - 0.5) * 0.16)), VS.set(k[1] * f, k[2], k[3] * f))); junk.setColorAt(i, C.set(k[0]).multiplyScalar(0.75 + Math.random() * 0.4)); junk.count = Math.min(CAP, bits); junk.instanceMatrix.needsUpdate = true; if (junk.instanceColor) junk.instanceColor.needsUpdate = true; junk.visible = true; }
    },
    // (w = only what is out of the way of that, for REBUILD: the track goes all at once or not at all)
    clear() { const had = rows; rows = bits = 0; last = null; owed = 0; g.setDrawRange(0, 0); m.visible = junk.visible = false; junk.count = 0; return had ? 1 : 0; },
  };
}
