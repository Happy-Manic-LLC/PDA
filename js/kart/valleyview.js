// Go-kart test: draws the valley behind the quarry (valley.js has the numbers): the hillside, the road down, its lamps and
// flags, the trees, the car park, and the searchlights that wave about over the stadium, which is the first anybody hears
// of it. Made one piece at a time once you are on your way there, like everything else past the back fence.
import * as THREE from 'three';
import { Parts, canvasTex, rng, place } from './mesh.js';
import { hill, TOP } from './north.js';
import { V, HWY, heightV, wild, roadDist, bermV, surfV, trees, rocks, flags, lamps, lot, vJumps } from './valley.js';
import { AT, X0, middle } from './bowl.js';
import { S } from './arena.js';
import { bigH, bigAt, lineAt, uv, near as nearBig } from './bighill.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function buildValley(scene, { phone, mat, leafMat, geo, grain }) {
  const root = new THREE.Group(); root.visible = false; scene.add(root); const R = rng(3107), jobs = [], cells = [], C = new THREE.Color(), HI = phone ? 26 : 62;
  const lam = new THREE.MeshLambertMaterial({ vertexColors: true, map: grain }), col = Object.fromEntries(Object.entries({ grass: '#7d8a42', dry: '#a49a56', leaf: '#6c6236', leaf2: '#55622f', road: '#b08d62', road2: '#8d6d47', bank: '#a97f52', rock: '#8a8074', lot: '#a08a63' }).map(([k, v]) => [k, new THREE.Color(v)]));
  const noise = (x, z) => Math.sin(x * 0.31 + z * 0.17) * Math.sin(z * 0.23 - x * 0.12) * 0.55 + Math.sin(x * 1.31 + z * 0.7) * Math.sin(z * 1.77 - x * 0.4) * 0.3 + (R() - 0.5) * 0.4;
  function colour(x, z, slope, c) {
    const q = noise(x, z), d = roadDist(x, z); c.copy(col.grass).lerp(col.dry, clamp(0.45 + q * 0.8)); if (surfV(x, z) === 7) c.lerp(C.copy(col.leaf).lerp(col.leaf2, clamp(0.5 + q)), 0.7); c.lerp(col.rock, sst(0.6, 1.0, slope) * 0.75);
    { const e = Math.min(x - lot.x0, lot.x1 - x, z - lot.z0, lot.z1 - z), k = sst(-3, 2, e); if (k > 0) c.lerp(C.copy(col.lot).lerp(col.dry, clamp(0.3 + q * 0.6)), k * 0.85); }
    const on = sst(HWY + 1.2, HWY - 0.8, d); if (on > 0) { c.lerp(C.copy(col.road).lerp(col.road2, clamp(0.4 + q * 0.7)), on); c.lerp(col.road2, on * 0.6 * Math.max(Math.exp(-(((d - 1.6) / 0.55) ** 2)), 0.6 * Math.exp(-(((d - 3.9) / 0.6) ** 2)))); }
    if (z > -312 && x < -8) { const w = bigAt(x, z); if (w === 'side') c.copy(col.rock).lerp(col.bank, clamp(0.35 + 0.35 * Math.sin((heightV(x, z)) * 1.7 + Math.sin(x * 0.4)) + q * 0.4)); else if (w) { c.copy(col.bank).lerp(col.road, clamp(0.35 + q * 0.5)); if (w === 'lane') { const { u, v } = uv(x, z); c.lerp(col.road2, 0.25 + 0.6 * sst(2.3, 0.9, Math.abs(v - lineAt(u)))); } } if (w) return c; }
    const b = bermV(x, z); if (b && b.h > 0.03) c.lerp(C.copy(col.bank).lerp(col.road2, clamp(0.3 + q * 0.4)), sst(0.03, 0.3, b.h)); return c;
  }
  // one square of land, with a skirt round it so no light shows between a fine one and a coarse one
  function sheet(x0, z0, x1, z1, st, high, tint) {
    const w = Math.round((x1 - x0) / st), h = Math.round((z1 - z0) / st), P = [], Nn = [], K = [], U = [], I = [], c = new THREE.Color(), vert = (x, z, drop) => { const y = high(x, z), gx = high(x + 0.7, z) - high(x - 0.7, z), gz = high(x, z + 0.7) - high(x, z - 0.7), l = Math.hypot(gx, 1.4, gz); P.push(x, y - drop, z); Nn.push(-gx / l, 1.4 / l, -gz / l); tint(x, z, Math.hypot(gx, gz) / 1.4, c); K.push(c.r, c.g, c.b); U.push(x / 5, z / 5); };
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) vert(x0 + i * st, z0 + j * st, 0); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const rim = []; for (let i = 0; i < w; i++) rim.push([i, 0]); for (let j = 0; j < h; j++) rim.push([w, j]); for (let i = w; i > 0; i--) rim.push([i, h]); for (let j = h; j > 0; j--) rim.push([0, j]); const n0 = P.length / 3; for (const [i, j] of rim) vert(x0 + i * st, z0 + j * st, 0.7); rim.forEach(([i, j], k) => { const [i2, j2] = rim[(k + 1) % rim.length], a = j * (w + 1) + i, b = j2 * (w + 1) + i2, e = n0 + k, f = n0 + (k + 1) % rim.length; I.push(a, b, e, b, f, e); });
    const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', Nn, 3], ['color', K, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(I); const m = new THREE.Mesh(g, lam); m.receiveShadow = true; root.add(m); return m;
  }
  const cut = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + 2 * Math.round((b - a) * i / n / 2)), xs = cut(V.x0, V.x1, 7), zs = cut(V.z0, V.z1, 8); xs[7] = V.x1;
  for (let i = 0; i < 7; i++) for (let j = 7; j >= 0; j--) jobs.push(() => {
    const [x0, x1, z0, z1] = [xs[i], xs[i + 1], zs[j], zs[j + 1]], fine = hill.some((p) => p.x > x0 - 9 && p.x < x1 + 9 && p.z > z0 - 9 && p.z < z1 + 9), mine = trees.filter((t) => t.x >= x0 - 2 && t.x < x1 + 2 && t.z >= z0 - 2 && t.z < z1 + 2), st = fine || (x1 - x0) % 2 || (z1 > -312 && x0 < -8) ? 1 : 2;
    sheet(x0, z0, x1, z1, st, heightV, (x, z, s, c) => { colour(x, z, s, c); let ao = 1; for (const t of mine) { const d = (t.x - x) ** 2 + (t.z - z) ** 2, r = 1.7 * t.s; if (d < r * r) ao = Math.min(ao, 0.55 + 0.45 * Math.sqrt(d) / r); } c.multiplyScalar(ao); });
  });
  // the same ridge carries on past the grounds: nobody goes there, but you can see it from everywhere
  const far = (x, z) => { const k = sst(X0, X0 + 40, x), t = clamp((V.z1 - 2 - z) / (66 - 18 * k)); return wild(X0, z) * (1 - k) + k * (TOP + (AT.y - 0.6 - TOP) * t * t * (3 - 2 * t) + 2.4 * Math.sin(x * 0.05) * Math.sin(t * Math.PI) + 3 * Math.sin(x * 0.021 + 1) ** 2 * (1 - t)); };
  jobs.push(() => { sheet(X0, -318, X0 + 200, V.z1, 4, far, (x, z, s, c) => c.copy(col.grass).lerp(col.dry, clamp(0.4 + noise(x, z))).lerp(col.leaf2, 0.35)); }, () => { sheet(X0 + 200, -318, X0 + 480, V.z1, 8, far, (x, z, s, c) => c.copy(col.grass).lerp(col.dry, clamp(0.4 + noise(x, z))).lerp(col.leaf2, 0.35)); });

  // and either side of the quarry: the back of the ridge, where the rim runs out
  const rimX = 64, back = (x, z) => { const o = x > 0 ? x - rimX : -96 - x; return -0.3 + Math.max(TOP * sst(-196, -240, z), TOP * sst(-158, -176, z) * sst(42, 2, o)) + (x > X0 ? 3 * Math.sin(x * 0.021 + 1) ** 2 * sst(X0, X0 + 40, x) * sst(-212, V.z1, z) : 0); }, west = (x, z) => bigH(x, z, wild(V.x0, z) + (V.x0 - x) * 0.03), plain = (x, z, s, c) => c.copy(col.grass).lerp(col.dry, clamp(0.4 + noise(x, z))).lerp(col.leaf2, 0.35);
  jobs.push(() => { sheet(rimX, V.z1, rimX + 184, -156, 4, back, plain); }, () => { sheet(-216, V.z1, V.x0, -156, 4, (x, z) => bigH(x, z, back(x, z)), plain); sheet(-216, V.z0 - 2, V.x0, V.z1, 6, west, plain); });

  // ---------------------------------------------------------------- trees and rocks, a square at a time
  const at = (t, y) => place(t.x, y - 0.05, t.z, 0, t.a, 0, t.s), stand = (g, list, fn, m) => { const im = new THREE.InstancedMesh(g, m, list.length); list.forEach((t, i) => { im.setMatrixAt(i, fn(t)); const v = 0.84 + (t.c ?? 0.5) * 0.3; im.setColorAt(i, C.setRGB(v * 1.04, v, v * 0.92)); }); im.computeBoundingSphere(); return im; };
  for (let z = V.z0; z < V.z1; z += 38) for (let x = V.x0; x < V.x1; x += 40) { const inn = (l) => l.filter((t) => t.x >= x && t.x < x + 40 && t.z >= z && t.z < z + 38), tr = inn(trees), ro = inn(rocks); if (tr.length + ro.length) jobs.push(() => {
    const c = { x: x + 20, z: z + 19, hi: new THREE.Group(), lo: new THREE.Group() }; if (tr.length) for (const [g, to] of [[geo.tree, c.hi], [geo.treeLo, c.lo]]) { const im = stand(g, tr, (t) => at(t, heightV(t.x, t.z)), leafMat); tr.forEach((t, i) => { (t.ims ||= []).push([im, i]); }); to.add(im); }
    if (ro.length) { const im = stand(geo.rock, ro, (t) => place(t.x, heightV(t.x, t.z) + t.s * 0.16, t.z, 0, t.a, 0, t.s, t.s * t.sq, t.s * 0.92), mat); im.castShadow = im.receiveShadow = true; root.add(im); } c.hi.visible = false; root.add(c.hi, c.lo); cells.push(c); }); }
  jobs.push(() => { const l = []; for (let k = 0; k < 230; k++) { const x = X0 + 4 + R() ** 1.4 * 330, z = V.z1 - 5 - R() * 44; l.push({ x, z, s: 1 + R() * 0.7, a: R() * 6.28, c: R() }); } root.add(stand(geo.treeLo, l, (t) => at(t, far(t.x, t.z)), leafMat)); });
  jobs.push(() => { const l = []; for (let k = 0; k < 150; k++) { const e = R() < 0.4, x = e ? rimX + 3 + R() * 110 : -100 - R() * 60, z = e || R() < 0.3 ? V.z1 + 3 + R() * 62 : V.z1 - R() * 220; l.push({ x, z, s: 1 + R() * 0.6, a: R() * 6.28, c: R() }); } root.add(stand(geo.treeLo, l, (t) => at(t, (t.z > V.z1 ? back : west)(t.x, t.z)), leafMat)); });

  // ---------------------------------------------------------------- the road's lamps and flags, and arrows on the ramps
  const glowTex = canvasTex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.2, 'rgba(255,226,160,.7)'); q.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  jobs.push(() => {
    const P = new Parts(), B = new Parts(), glow = []; for (const l of lamps) { const y = heightV(l.x, l.z); P.cyl(0.06, 0.1, 4.4, '#6b523a', [l.x, y + 2.1, l.z, 0, 0, (R() - 0.5) * 0.08], 6); P.cyl(0.05, 0.3, 0.2, '#2c2f33', [l.x, y + 4.42, l.z], 8); B.ball(0.17, '#ffe2a0', [l.x, y + 4.22, l.z], 1); glow.push(l.x, y + 4.2, l.z); }
    const cols = ['#c3201c', '#ffc81e', '#1f7f97', '#ff4fa0', '#e9e4d8']; flags.forEach((f, i) => { const y = heightV(f.x, f.z); P.cyl(0.05, 0.07, 6.6, '#d9dcde', [f.x, y + 3.2, f.z], 6); const g = new THREE.PlaneGeometry(0.95, 3.7, 1, 6), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, 0.16 * Math.sin(p.getY(k) * 1.9 + i) * (p.getX(k) + 0.5)); for (const s of [0, Math.PI]) P.add(g.clone(), cols[(i >> 1) % 5], place(f.x, y + 4.5, f.z, 0, Math.PI / 2 + s, 0).multiply(place(s ? -0.5 : 0.5, 0, 0))); });
    root.add(P.mesh(mat)); const bulb = B.mesh(new THREE.MeshBasicMaterial({ color: '#ffe9b8', toneMapped: false, fog: false }), { cast: false, receive: false }); root.add(bulb);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(glow, 3)); root.add(new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, size: 3.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })));
    // yellow chevrons on the ramps, worn half away
    const cm = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, map: canvasTex(256, 256, (q, W) => { q.fillStyle = '#ffc81e'; for (const y of [30, 110, 190]) { q.beginPath(); q.moveTo(20, y + 50); q.lineTo(128, y - 10); q.lineTo(236, y + 50); q.lineTo(236, y + 16); q.lineTo(128, y - 44); q.lineTo(20, y + 16); q.fill(); } q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { q.fillStyle = `rgba(0,0,0,${0.2 + R() * 0.5})`; q.beginPath(); q.ellipse(R() * W, R() * W, 1 + R() * 8, 1 + R() * 3, R() * 3, 0, 7); q.fill(); } }) });
    for (const J of vJumps) { const g = new THREE.PlaneGeometry(1, 1, 8, 10), p = g.attributes.position, u0 = -3.4 * J.len, u1 = 0.7 * J.len, w = Math.min(J.hw, 3.4); for (let i = 0; i < p.count; i++) { const v = p.getX(i) * 2 * w * 0.8, u = u0 + (p.getY(i) + 0.5) * (u1 - u0), x = J.x + J.tx * u - J.tz * v, z = J.z + J.tz * u + J.tx * v; p.setXYZ(i, x, heightV(x, z) + 0.05, z); } g.computeVertexNormals(); const m = new THREE.Mesh(g, cm); m.renderOrder = 1; root.add(m); }
  });

  // ---------------------------------------------------------------- the searchlights: seen from the yard on, over the trees
  const beams = new THREE.Group(), bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0.3 } }, vertexShader: 'varying float h; varying vec3 n, e; void main() { h = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); e = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float h; varying vec3 n, e; uniform float uA; void main() { float k = pow(abs(dot(normalize(n), normalize(e))), 1.6); gl_FragColor = vec4(1.0, 0.97, 0.84, uA * k * pow(1.0 - h, 1.1)); }' });
  const list = [[-60, -34, 0], [-60, 34, 1.7], [52, -30, 3.1], [52, 30, 4.6]].map(([x, z, p]) => { const g = new THREE.CylinderGeometry(11, 1.4, 190, 18, 1, true); g.translate(0, 95, 0); const m = new THREE.Mesh(g, bm); m.position.set(x, S.roof, z); m.frustumCulled = false; m.renderOrder = 5; m.userData.p = p; beams.add(m); return m; }); scene.add(beams);
  let time = 0, n = 0; const api = {
    root, get left() { return jobs.length; }, finish() { while (jobs.length) jobs.shift()(); },
    update(dt, d, cam) {
      time += dt; const p = cam.position; if (jobs.length && (d.z < -75 || time > 14)) { if (d.z < -75 || n % 14 === 0) jobs.shift()(); if (d.z < -190) for (let k = 0; k < 2 && jobs.length; k++) jobs.shift()(); }
      root.visible = p.z < -138; for (const m of list) { const q = m.userData.p; m.rotation.set(0.34 * Math.sin(time * 0.31 + q) + 0.12, 0, 0.42 * Math.sin(time * 0.23 + q * 2.1)); }
      // further off than the camera sees, they are drawn nearer and smaller, so they look the same
      const dx = middle.x - p.x, dz = middle.z - p.z, l = Math.hypot(dx, dz), k = Math.min(1, 235 / l); beams.scale.setScalar(k); beams.position.set(p.x + dx * k, p.y + (AT.y - p.y) * k, p.z + dz * k); beams.visible = l > 70; bm.uniforms.uA.value = p.z > V.z1 ? 0.6 : 0.4;          // (by daylight they need to be stronger)
      if (n++ % 6) return; for (const c of cells) { const q = Math.hypot(Math.max(0, Math.abs(c.x - p.x) - 20), Math.max(0, Math.abs(c.z - p.z) - 19)); c.hi.visible = q < HI; c.lo.visible = !c.hi.visible; }
    },
  };
  return api;
}
