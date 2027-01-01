// Go-kart test: where the tornado has been. A ribbon along its path, laid on the ground: scoured down to dark bare dirt in the middle, the grass
// combed flat and pale at the edges, all of it in the swirls it goes round in. Along it and a good way out to the sides, bits of whatever was there,
// fewer the further out. On water, a muddy streak that clears in a minute. It stays until REBUILD (or until it has been so far that the oldest of it has to go).
import * as THREE from 'three';
import * as W from './world.js';
import * as CR from './creek.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, MUDDY = 60;
export function buildTrack(scene, { phone, noise }) {
  const ROWS = phone ? 620 : 1300, N = phone ? 9 : 13, V = ROWS * N, STEP = phone ? 3.6 : 3, P = new Float32Array(V * 3), A = new Float32Array(V * 4), ix = []; for (let j = 0; j < ROWS - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; ix.push(a, a + 1, a + N, a + 1, a + N + 1, a + N); }
  const g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(P, 3), q = new THREE.BufferAttribute(A, 4); p.setUsage(THREE.DynamicDrawUsage); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', p); g.setAttribute('aA', q); g.setIndex(ix); g.setDrawRange(0, 0);
  const fog = { uLit: { value: 1 }, uFog: { value: new THREE.Color() }, uNear: { value: 40 }, uFar: { value: 400 } }, OUT = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`;
  // aA: how dark, how torn, how far along (metres), how far across (metres from the middle, its left side the minus one)
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide, uniforms: { uN: { value: noise }, ...fog },
    vertexShader: 'attribute vec4 aA; varying vec4 vA; varying vec2 vP; varying float vD; void main() { vA = aA; vP = position.xz; vec4 m = modelViewMatrix * vec4(position, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; float l = length(m.xyz); vec4 n = projectionMatrix * vec4(m.xyz * (1.0 - min(0.02 * l, 1.3) / max(l, 0.5)), 1.0); gl_Position.z = n.z / n.w * gl_Position.w; }',          // (a little nearer than it is, the further off the more: the ground is not quite the same shape as this between its points)
    fragmentShader: `varying vec4 vA; varying vec2 vP; varying float vD; uniform sampler2D uN; uniform float uLit, uNear, uFar; uniform vec3 uFog; void main() {
      float n = texture2D(uN, vP * 0.045).r, c = texture2D(uN, vP * vec2(0.31, 0.27) + n * 0.4).r, u = clamp(vA.w, -1.0, 1.0);
      // the marks it leaves: one arc after another, each the front of the circle it went round in as it moved on
      float arc = vA.z + 9.0 * sqrt(max(0.0, 1.02 - u * u)) - 5.0 * u, s = texture2D(uN, vec2(arc * 0.085 + n * 0.10, u * 0.55 + arc * 0.006)).r, band = 0.5 + 0.5 * sin(arc * 0.95 + (n - 0.5) * 5.0);
      float torn = smoothstep(0.40, 0.66, vA.y * (0.70 + 0.62 * n) + (s - 0.48) * 0.35);
      vec3 grass = mix(vec3(0.150, 0.172, 0.058), vec3(0.082, 0.098, 0.034), smoothstep(0.35, 0.65, s * 0.7 + band * 0.3)), dirt = vec3(0.088, 0.054, 0.031) * (0.50 + 0.80 * c) * (0.72 + 0.42 * band * s + 0.2 * s); vec3 col = mix(grass, dirt, torn) * uLit;
      float a = vA.x * mix(clamp(0.20 + 1.05 * s + 0.4 * (n - 0.5), 0.0, 0.8), 0.94, torn); if (a < 0.012) discard; col = mix(col, uFog, smoothstep(uNear, uFar, vD)); gl_FragColor = vec4(col, a);${OUT} }` })); m.frustumCulled = false; m.renderOrder = 1; m.visible = false; scene.add(m);
  // what it dropped along the way: boards, shingles, insulation, branches, sheets of metal, leaves, trash
  const CAP = phone ? 150 : 620, KIND = [['#a8814d', 0.16, 0.05, 1.9], ['#a8814d', 0.13, 0.05, 1.2], ['#5b4a44', 0.42, 0.03, 0.34], ['#6a3a30', 0.36, 0.03, 0.4], ['#e79fb4', 0.55, 0.13, 0.8], ['#6b4f33', 0.09, 0.09, 2.3], ['#5d4630', 0.07, 0.07, 1.4], ['#c9ced2', 0.8, 0.02, 1.1], ['#e9e4d8', 0.14, 0.04, 1.3], ['#5f7f2f', 0.5, 0.12, 0.7], ['#4e6b28', 0.7, 0.16, 0.5], ['#f1ede2', 0.3, 0.02, 0.22], ['#c5392c', 0.12, 0.12, 0.2], ['#2f6fae', 0.26, 0.05, 0.3]], junk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), CAP); junk.count = 0; junk.frustumCulled = false; junk.castShadow = false; junk.receiveShadow = true; junk.visible = false; scene.add(junk);
  // the mud on the water: patches of it, each clearing on its own
  const MUD = phone ? 22 : 44, mp = new Float32Array(MUD * 12), ma = new Float32Array(MUD * 12), mi = []; for (let k = 0; k < MUD; k++) { const b = k * 4; mi.push(b, b + 2, b + 1, b, b + 3, b + 2); }
  const mg = new THREE.BufferGeometry(), mP = new THREE.BufferAttribute(mp, 3), mA = new THREE.BufferAttribute(ma, 3); mg.setAttribute('position', mP); mg.setAttribute('aM', mA); mg.setIndex(mi); const muddy = { uNow: { value: 0 } }; let mud = 0, mudT = -1e9, mudAt = null; for (let i = 0; i < MUD * 4; i++) ma[i * 3 + 2] = -1e9;
  const murk = new THREE.Mesh(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, uniforms: { uN: { value: noise }, ...muddy, ...fog }, vertexShader: 'attribute vec3 aM; uniform float uNow; varying vec2 vU, vP; varying float vK, vD; void main() { vU = aM.xy; vP = position.xz; vK = 1.0 - (uNow - aM.z) / 60.0; vec4 m = modelViewMatrix * vec4(position, 1.0); vD = -m.z; gl_Position = vK <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * m; }',
    fragmentShader: `varying vec2 vU, vP; varying float vK, vD; uniform sampler2D uN; uniform float uNow, uLit, uNear, uFar; uniform vec3 uFog; void main() { float n = texture2D(uN, vP * 0.06 + uNow * 0.004).r, a = smoothstep(1.0, 0.25, length(vU) + (n - 0.5) * 0.9) * min(1.0, vK * 1.3) * 0.78; if (a < 0.012) discard; gl_FragColor = vec4(mix(vec3(0.125, 0.082, 0.042) * (0.7 + 0.6 * n) * uLit, uFog, smoothstep(uNear, uFar, vD)), a);${OUT} }` })); murk.frustumCulled = false; murk.renderOrder = 3; murk.visible = false; scene.add(murk);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(), VP = new THREE.Vector3(), VS = new THREE.Vector3(); let rows = 0, last = null, bits = 0, owed = 0, long = 0, head = 0; const hold = (x, z) => { const s = W.surfAt(x, z); return s === 5 || s === 8 ? 0 : s === 3 || s === 4 || s === 10 ? 0.55 : 1; };          // (0.55: a road. Mud on it, and no grass)
  // (bend: how sharply it is turning here, one over metres. On the inside of a tight turn one row would lie across the next: there it thins out instead)
  let bend = 0; function row(x, z, yaw, wide, bare, dark, torn, cut) {
    if (rows >= ROWS) { const k = 60; P.copyWithin(0, k * N * 3); A.copyWithin(0, k * N * 4); rows -= k; p.clearUpdateRanges(); q.clearUpdateRanges(); } else { p.addUpdateRange(rows * N * 3, N * 3); q.addUpdateRange(rows * N * 4, N * 4); } const sx = Math.cos(yaw), sz = -Math.sin(yaw);
    for (let i = 0; i < N; i++) { const u = (i / (N - 1)) * 2 - 1, X = x + sx * u * wide, Z = z + sz * u * wide, j = rows * N + i, e = clamp((1 - Math.abs(u)) * 3.2) * clamp((1 - u * wide * bend * 1.3) * 1.8), k = Math.abs(u) * wide / bare; P[j * 3] = X; P[j * 3 + 1] = W.heightAt(X, Z) + 0.05; P[j * 3 + 2] = Z; const h = hold(X, Z), hard = h === 0.55, b = clamp(1.75 - k * 1.1); A[j * 4] = cut ? 0 : dark * e * h * (hard ? b * torn : 1); A[j * 4 + 1] = hard ? 1 : torn * b; A[j * 4 + 2] = long; A[j * 4 + 3] = u; }
    rows++; p.needsUpdate = q.needsUpdate = true; g.setDrawRange(0, Math.max(0, rows - 1) * (N - 1) * 6); m.visible = true;
  }
  // where it stops it thins out, not a straight cut across
  function taper() { const n = Math.min(6, rows); for (let r = 0; r < n; r++) for (let i = 0; i < N; i++) { const j = ((rows - 1 - r) * N + i) * 4; A[j] *= r / 6; A[j + 1] *= 0.55 + 0.45 * r / 6; } q.clearUpdateRanges(); q.needsUpdate = true; }
  const top = (x, z) => CR.level(x, z) ?? (W.wet(x, z) > 0.1 ? W.waterTop(x, z) : null);
  function streak(S) {
    if (mudAt && Math.hypot(S.x - mudAt[0], S.z - mudAt[1]) < 3) return; let y = null, x = S.x, z = S.z; for (const [u, v] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) { x = S.x + u * S.r; z = S.z + v * S.r; y = top(x, z); if (y !== null) break; } if (y === null) return; mudAt = [S.x, S.z]; mudT = muddy.uNow.value;
    const k = mud++ % MUD, r = S.r * 1.25 + 1, a = Math.random() * 6.28; for (let i = 0; i < 4; i++) { const u = i === 1 || i === 2 ? 1 : -1, v = i > 1 ? 1 : -1, b = (k * 4 + i) * 3; mp[b] = x + (u * Math.cos(a) + v * Math.sin(a)) * r; mp[b + 1] = y + 0.05; mp[b + 2] = z + (v * Math.cos(a) - u * Math.sin(a)) * r; ma[b] = u; ma[b + 1] = v; ma[b + 2] = mudT; } mP.needsUpdate = mA.needsUpdate = true;
  }
  // it heals: wherever the plow has been (putback.js). where = which ground, k = how much of it is left after this. The bits lying about go too
  const NIL = new THREE.Matrix4().makeScale(0, 0, 0); function heal(where, k = 0.7) {
    if (!rows) return 0; let lo = 1e9, hi = -1; for (let r = 0; r < rows; r++) { const c = (r * N + (N >> 1)) * 3; if (!where(P[c], P[c + 2], 30)) continue; for (let i = 0; i < N; i++) { const j = r * N + i; if (A[j * 4] <= 0 || !where(P[j * 3], P[j * 3 + 2], 0)) continue; A[j * 4] = A[j * 4] < 0.03 ? 0 : A[j * 4] * k; if (r < lo) lo = r; if (r > hi) hi = r; } }
    if (hi >= lo) { if (q.updateRanges.length > 24) q.clearUpdateRanges(), q.addUpdateRange(0, rows * N * 4); else q.addUpdateRange(lo * N * 4, (hi - lo + 1) * N * 4); q.needsUpdate = true; }
    let gone = 0; for (let i = 0; i < junk.count; i++) { junk.getMatrixAt(i, M); const e = M.elements; if (!e[0] && !e[1] && !e[2] || !where(e[12], e[14], 0) || Math.random() > 0.3) continue; junk.setMatrixAt(i, NIL); gone++; } if (gone) junk.instanceMatrix.needsUpdate = true; return hi >= lo ? 1 : 0;
  }
  return {
    heal, mesh: m, junk, murk, get rows() { return rows; }, get bits() { return bits; },
    update(S, dt, on) {
      fog.uLit.value = 1 - 0.45 * S.dark; if (scene.fog) { fog.uFog.value.copy(scene.fog.color); fog.uNear.value = scene.fog.near; fog.uFar.value = scene.fog.far; } muddy.uNow.value += dt; murk.visible = on && muddy.uNow.value - mudT < MUDDY; if (!on) return; if (S.stage !== 'down') { if (last) taper(); last = null; return; } if (S.force > 0.3) streak(S);
      if (last && Math.hypot(S.x - last.x, S.z - last.z) < STEP) return; const l = last ? Math.hypot(S.x - last.x, S.z - last.z) : 0, jump = !last || l > 30; if (jump && last === null && rows) row(S.x, S.z, S.head, 1, 1, 0, 0, true); else if (jump && rows) { row(last.x, last.z, head, 1, 1, 0, 0, true); row(S.x, S.z, S.head, 1, 1, 0, 0, true); }
      let go = last && !jump ? Math.atan2(S.x - last.x, S.z - last.z) : S.head; if (last && !jump) { let t = Math.atan2(Math.sin(go - head), Math.cos(go - head)); t = clamp(t, -0.3, 0.3); go = head + t; bend += (t / l - bend) * 0.45; } else bend = 0; head = go; long += jump ? STEP : l; last = { x: S.x, z: S.z }; const f = S.force, bare = Math.max(2.2, S.r * (0.62 + 0.05 * f)), wide = Math.max(4, S.r * 1.75); row(S.x, S.z, go, wide, bare, clamp(0.5 + 0.25 * f) * (jump ? 0 : 1), clamp(0.34 + 0.3 * f), false);
      // what it lets go of: most of it along the path, some of it a long way out
      owed += (0.4 + 0.75 * f) * (phone ? 0.3 : 1); while (owed >= 1) { owed--; const a = Math.random() * 6.283, r = S.r * (0.25 + Math.random() * 1.1 - Math.log(1 - Math.random() * 0.97) * 0.75), x = S.x + Math.sin(a) * r, z = S.z + Math.cos(a) * r; if (!hold(x, z) || W.collide(x, z, 0.6, []).length) continue; const k = KIND[(Math.random() * KIND.length) | 0], i = bits % CAP; bits++; const s = 0.8 + Math.random() * 0.7; junk.setMatrixAt(i, M.compose(VP.set(x, W.heightAt(x, z) + k[2] * 0.5 + 0.03, z), Q.setFromEuler(E.set(rnd(0.1), Math.random() * 6.28, rnd(0.1))), VS.set(k[1] * s, k[2], k[3] * s))); junk.setColorAt(i, C.set(k[0]).multiplyScalar(0.75 + Math.random() * 0.4)); junk.count = Math.min(CAP, bits); junk.instanceMatrix.needsUpdate = true; if (junk.instanceColor) junk.instanceColor.needsUpdate = true; junk.visible = true; }
    },
    clear() { const had = rows; rows = bits = 0; last = mudAt = null; owed = 0; mudT = -1e9; murk.visible = false; for (let i = 0; i < MUD * 4; i++) ma[i * 3 + 2] = -1e9; mA.needsUpdate = true; g.setDrawRange(0, 0); m.visible = junk.visible = false; junk.count = 0; return had ? 1 : 0; },
  };
}
