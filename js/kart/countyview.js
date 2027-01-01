// Go-kart test: draws the country between the places (county.js has the numbers, roads.js the roads). It is cut into 40 m squares.
// The ones in the haze ahead of you are put on a list and built one small job a frame; the ones out of sight are switched off, and
// the ones far behind you are thrown away again, so it never holds more than what is round you. Also here: the river, the field
// fences and the signposts at the junctions (all three only sticks and paint: whatever you drive goes through them), the silo, and
// the line of far-off trees that goes wherever you go.
import * as THREE from 'three';
import { soak } from './soak.js';
import { Parts, canvasTex, rng, place } from './mesh.js';
import { BOUNDS, HEDGE, CLIFF, WIDE, river, waterAt, land, inCounty, fields, fieldAt, trees, rocks, rails, silo, riverOff } from './county.js';
import { near, off, junctions, measure, PG } from './roads.js';
import { END, Z1 } from './streets.js';
import { V } from './valley.js';
import { X0, arch, front } from './bowl.js';
import { N, trail, gate } from './north.js';
import { F, GATE, GATE2, lifts, raised } from './raceway.js';
import { tin, words as write } from './groundsview.js';
import { dist as wetOff, at as creekAt } from './creek.js';
import { down, LAWN, PLOTS, HOLE } from './gigplan.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, S = 40;
// the land that is nobody's, as rectangles (they fit round the places without a gap)
const RECTS = [[-440, F.z0, F.x0 - 17, F.z1], [98, -470, 101, -440], [98, -346, 101, -318], [-440, F.z1, -160, END], [-440, END, PG.west, BOUNDS.z1], [160, -28, PG.west, END], [N.x1, V.z1, X0, -28], [X0, PG.north, PG.west, -28], [X0, -318, 330, PG.north], [-440, V.z1, V.x0, F.z0], [-440, V.z0, V.x0, V.z1], [-440, BOUNDS.z0, 104, V.z0]];
export const HANDS = '"Segoe Print", "Ink Free", "Bradley Hand", "Comic Sans MS", cursive';

export function buildCounty(scene, { T, d, phone, mat, leafMat, geo, grain, heightAt, paving, on }) {
  const root = new THREE.Group(); scene.add(root); const R = rng(1903), C = new THREE.Color(), squares = [], jobs = [], perm = [];
  const lam = soak(new THREE.MeshLambertMaterial({ vertexColors: true, map: grain }), 0.7, 0.12), col = Object.fromEntries(Object.entries({ grass: '#7d9440', dry: '#a59d55', lush: '#66832f', bank: '#a08a5e', rock: '#8f867a', rock2: '#6f685f', sand: '#9c8a66', verge: '#99905a', silt: '#7d6a4c', gravel: '#ada28c' }).map(([k, v]) => [k, new THREE.Color(v)]));
  const noise = (x, z) => Math.sin(x * 0.31 + z * 0.17) * Math.sin(z * 0.23 - x * 0.12) * 0.5 + Math.sin(x * 1.31 + z * 0.7) * Math.sin(z * 1.77 - x * 0.4) * 0.25 + (R() - 0.5) * 0.3;
  function colour(x, z, y, slope, c) {
    const q = noise(x, z), big = Math.sin(x * 0.021 + 2) * Math.sin(z * 0.026), o = off(x, z); c.copy(col.grass).lerp(col.dry, clamp(0.22 + q * 0.5 + big * 0.4 + (z < -150 ? 0.22 : 0))).lerp(col.lush, clamp(0.2 - q * 0.4 - big * 0.3));
    if (o < 6) c.lerp(col.verge, 0.6 * sst(6, 1, o)); if (o < 26 && slope > 0.25) c.lerp(col.bank, sst(0.25, 0.5, slope) * 0.8);
    { const q0 = z < -140 && x < -100 ? down(x, z) : 9; if (q0 < 1.1) { c.lerp(C.copy(col.grass).lerp(col.lush, 0.55 + q * 0.5), 0.86 * sst(1.1, 0.8, q0)); if (q0 <= 0.02) c.lerp(C.set('#6f9a3c'), 0.55); if (o < 3) c.lerp(col.verge, 0.5); return c; } }          // (the cemetery's hill: green all the way up, and somebody mows the top)
    c.lerp(C.copy(col.rock).lerp(col.rock2, clamp(0.5 + 0.5 * Math.sin(y * 1.9 + Math.sin(x * 0.3)) + q * 0.4)), sst(0.8, 1.3, slope)); const r = riverOff(x, z); if (r < 20) c.lerp(col.sand, sst(17, 9, r) * 0.9); const w = wetOff(x, z); if (w < 5) { const g = creekAt(x, z), ford = g.d < 9 && g.dp < 0.24; c.lerp(ford ? C.copy(col.gravel) : C.copy(col.silt), sst(ford ? 4.2 : 2.6, 0.2, w + q * 0.8) * 0.9); } return c;
  }
  const mine = (x, z) => land(x, z);
  // a square of land, with a skirt round it so no light shows between two that do not quite meet
  function sheet(x0, z0, x1, z1, st, land = mine) {
    const w = Math.max(1, Math.round((x1 - x0) / st)), h = Math.max(1, Math.round((z1 - z0) / st)), sx = (x1 - x0) / w, sz = (z1 - z0) / h, W = w + 3, G = new Float32Array(W * (h + 3)); for (let j = -1; j <= h + 1; j++) for (let i = -1; i <= w + 1; i++) G[(j + 1) * W + i + 1] = land(clamp(x0 + i * sx, x0 - 1.5, x1 + 1.5), clamp(z0 + j * sz, z0 - 1.5, z1 + 1.5));
    const rim = []; for (let i = 0; i < w; i++) rim.push([i, 0]); for (let j = 0; j < h; j++) rim.push([w, j]); for (let i = w; i > 0; i--) rim.push([i, h]); for (let j = h; j > 0; j--) rim.push([0, j]);
    const n0 = (w + 1) * (h + 1), n = n0 + rim.length, P = new Float32Array(n * 3), Q = new Float32Array(n * 3), K = new Float32Array(n * 3), U = new Float32Array(n * 2), I = [], c = new THREE.Color(); let k = 0;
    const vert = (i, j, drop) => { const q = (j + 1) * W + i + 1, x = x0 + i * sx, z = z0 + j * sz, y = G[q], ex = i === 0 || i === w ? sx + Math.min(1.5, sx) : 2 * sx, ez = j === 0 || j === h ? sz + Math.min(1.5, sz) : 2 * sz, gx = (G[q + 1] - G[q - 1]) / ex, gz = (G[q + W] - G[q - W]) / ez, l = Math.hypot(gx, 1, gz); P.set([x, y - drop, z], k * 3); Q.set([-gx / l, 1 / l, -gz / l], k * 3); U.set([x / 5, z / 5], k * 2); colour(x, z, y, Math.hypot(gx, gz), c); K.set([c.r, c.g, c.b], k * 3); k++; };
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) vert(i, j, 0); for (const [i, j] of rim) vert(i, j, 0.9); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    rim.forEach(([i, j], q) => { const [i2, j2] = rim[(q + 1) % rim.length], a = j * (w + 1) + i, b = j2 * (w + 1) + i2, e = n0 + q, f = n0 + (q + 1) % rim.length; I.push(a, b, e, b, f, e); });
    const g = new THREE.BufferGeometry(); for (const [name, a, s] of [['position', P, 3], ['normal', Q, 3], ['color', K, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.BufferAttribute(a, s)); g.setIndex(I); const m = new THREE.Mesh(g, lam); m.receiveShadow = true; return m;
  }

  const RR = rng(88), bits = (g, W, H, n, cols, s) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(RR() * W, RR() * H, s * (0.5 + RR()), s * (0.5 + RR())); } };

  // ---------------------------------------------------------------- the squares
  const inn = (c, l) => l.filter((t) => t.x >= c.x0 && t.x < c.x1 && t.z >= c.z0 && t.z < c.z1), add = (x0, z0, x1, z1, make) => { const c = { x0, z0, x1, z1, make, on: false, st: 'none', left: null, g: null, trees: null }; squares.push(c); return c; };
  const wetBy = (c) => { for (let i = c.x0; i <= c.x1; i += 5) for (let j = c.z0; j <= c.z1; j += 5) if (wetOff(i, j) < 8) return true; return false; };
  const pose = (t, y) => place(t.x, y - 0.05, t.z, 0, t.a, 0, t.s), stand = (g, list, fn, m) => { const im = new THREE.InstancedMesh(g, m, list.length); list.forEach((t, i) => { im.setMatrixAt(i, fn(t)); const v = 0.86 + (t.c ?? 0.5) * 0.3; im.setColorAt(i, C.setRGB(v * 1.03, v * 1.01, v * 0.88)); }); im.computeBoundingSphere(); return im; };
  for (const [x0, z0, x1, z1] of RECTS) for (let x = x0; x < x1 - 0.5; x += S) for (let z = z0; z < z1 - 0.5; z += S) {
    const c = add(x, z, Math.min(x1, x + S), Math.min(z1, z + S), (c) => {
      let by = false; for (let i = c.x0; i <= c.x1 && !by; i += 8) for (let j = c.z0; j <= c.z1; j += 8) if (near(i, j, true).d < 27 || riverOff(i, j) < 22 || down(i, j) < 1.15) { by = true; break; } const st = c.z1 <= CLIFF - 1 || c.z0 >= HEDGE + 4 || c.x0 >= 230 ? 5 : wetBy(c) ? 1.25 : by ? 2 : 4, out = [() => c.g.add(sheet(c.x0, c.z0, c.x1, c.z1, st))];
      const tr = inn(c, trees), ro = inn(c, rocks); if (tr.length + ro.length) out.push(() => {
        if (tr.length) { c.hi = new THREE.Group(); c.lo = new THREE.Group(); c.trees = tr; for (const [g, to] of [[geo.tree, c.hi], [geo.treeLo, c.lo]]) { const im = stand(g, tr, (t) => pose(t, heightAt(t.x, t.z)), leafMat); im.castShadow = to === c.hi; tr.forEach((t, i) => { (t.ims ||= []).push([im, i]); }); to.add(im); } c.g.add(c.hi, c.lo); for (const t of tr) if (t.down || t.lean || t.bare) on.laid(t); }
        if (ro.length) { const im = stand(geo.rock, ro, (t) => place(t.x, heightAt(t.x, t.z) + t.s * 0.16, t.z, 0, t.a, 0, t.s, t.s * t.sq, t.s * 0.92), mat); im.castShadow = im.receiveShadow = true; c.g.add(im); } });
      if (c.z0 < HEDGE && c.z1 >= HEDGE) out.push(() => { const P = new Parts(); for (let x = c.x0; x < Math.min(c.x1, 202); x += 10) P.box(10.1, 2.7 + R() * 0.4, 2.2, '#4f7a30', [x + 5, land(x + 5, HEDGE) + 1.2, HEDGE + 1, 0, 0, 0], 0.07); c.g.add(P.mesh(mat, { cast: false })); });
      return out; }); void c; }
  // (the road is its own squares: it goes over other people's land as well. paving.js cut it up; the pieces at home are world.js's)
  for (const p of paving.pieces) if (!p.home) add(p.x0, p.z0, p.x1, p.z1, (c) => [() => { for (const m of p.make()) c.g.add(m); }]).road = true;
  // the lawn on top of the cemetery's hill, with the open graves cut out of it, and their earth walls
  add(LAWN.x0, LAWN.z0, LAWN.x1, LAWN.z1, (c) => [() => {
    const up = (x, z) => heightAt(x, z) + 0.03, a = PLOTS[0].z - HOLE.hl, b = PLOTS[0].z + HOLE.hl, put = (x0, z0, x1, z1) => c.g.add(sheet(x0, z0, x1, z1, 2, up)); put(LAWN.x0, LAWN.z0, LAWN.x1, a); put(LAWN.x0, b, LAWN.x1, LAWN.z1); let x = LAWN.x0; for (const p of PLOTS) { put(x, a, p.x - HOLE.hw, b); x = p.x + HOLE.hw; } put(x, a, LAWN.x1, b);
    const P = new Parts(), h = HOLE.deep + 0.3; for (const p of PLOTS) { const y = heightAt(p.x, p.z) - h / 2 + 0.02, w = HOLE.hw * 2; for (const s of [-1, 1]) P.box(0.1, h, HOLE.hl * 2 + 0.2, '#6b4a30', [p.x + s * (HOLE.hw + 0.045), y, p.z]).box(w, h, 0.1, '#5d3f28', [p.x, y, p.z + s * (HOLE.hl + 0.045)]).box(0.11, 0.3, HOLE.hl * 2 + 0.2, '#4b3422', [p.x + s * (HOLE.hw + 0.04), y + h / 2 - 0.2, p.z]); P.box(w + 0.1, 0.1, HOLE.hl * 2 + 0.1, '#4a3322', [p.x, y - h / 2 + 0.02, p.z]); } c.g.add(P.mesh(mat, { cast: false }));
  }]);
  // the fields: rows ploughed or rows growing
  const rows = (c0, crop) => canvasTex(256, 256, (g, W, H) => { g.fillStyle = c0; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 32) { const q = g.createLinearGradient(x, 0, x + 32, 0), a = crop ? 'rgba(74,84,26,.6)' : 'rgba(70,42,20,.6)'; q.addColorStop(0, a); q.addColorStop(0.4, 'rgba(255,244,190,.16)'); q.addColorStop(1, a); g.fillStyle = q; g.fillRect(x, 0, 32, H); } bits(g, W, H, 3200, crop ? ['#8e9a3c', '#e4cf7c', '#a4a04a', '#6f7d30'] : ['#7f5c36', '#a57f50', '#6d4d2c', '#c19a68'], 3.4); }, { repeat: [1, 1] });
  fields.forEach((f) => { if (f.grass) return; f.mat = null; for (let x = f.x0; x < f.x1 - 1; x += 48) for (let z = f.z0; z < f.z1 - 1; z += 48) { const x1 = Math.min(f.x1, x + 48), z1 = Math.min(f.z1, z + 48); add(x, z, x1, z1, (c) => [() => {
    f.mat ||= soak(new THREE.MeshLambertMaterial({ map: rows(f.c, f.crop), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 0.8, 0.3); const w = Math.round((x1 - x) / 4), h = Math.round((z1 - z) / 4), g = new THREE.PlaneGeometry(1, 1, w, h), p = g.attributes.position, uv = g.attributes.uv, k = Math.cos(f.a), s = Math.sin(f.a); for (let i = 0; i < p.count; i++) { const a = x + (p.getX(i) + 0.5) * (x1 - x), b = z + (0.5 - p.getY(i)) * (z1 - z); p.setXYZ(i, a, land(a, b) + 0.09, b); uv.setXY(i, (a * k + b * s) / 9, (b * k - a * s) / 9); } g.computeVertexNormals(); const m = new THREE.Mesh(g, f.mat); m.receiveShadow = true; c.g.add(m);
 }]); } });
  // the river, all of it at once: it is only a strip
  let water = null; perm.push(() => {
    const q = new THREE.CatmullRomCurve3(river.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(90), P = [], U = [], I = []; q.forEach((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(90, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / l, tz = (b.z - a.z) / l; for (const v of [-1, 1]) { P.push(p.x - tz * v * (WIDE + 5), waterAt(p.z), p.z + tx * v * (WIDE + 5)); U.push((v + 1) / 2, i * 0.55); } if (i) { const e = i * 2; I.push(e - 2, e - 1, e, e, e - 1, e + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const N1 = g.attributes.normal; if (N1.getY(0) < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); }
    water = canvasTex(128, 512, (c, W, H) => { c.fillStyle = '#54808f'; c.fillRect(0, 0, W, H); for (let i = 0; i < 150; i++) { c.strokeStyle = `rgba(${RR() < 0.6 ? '196,222,226' : '40,72,84'},${0.12 + RR() * 0.35})`; c.lineWidth = 1 + RR() * 3; const x = RR() * W, y = RR() * H; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6 * (RR() - 0.5), y + 20, x + 8 * (RR() - 0.5), y + 30 + RR() * 40); c.stroke(); } }); water.wrapT = THREE.RepeatWrapping; root.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: water, emissive: '#22353c' })));
  });
  perm.push(() => {
    const P = new Parts();          // (the barn beside it is barn.js)
    P.cyl(silo.r, silo.r, 11, '#c7c4ba', [silo.x, 5.5, silo.z], 18); P.ball(silo.r, '#a9a79e', [silo.x, 11, silo.z], 2); for (let k = 1; k < 6; k++) P.cyl(silo.r + 0.05, silo.r + 0.05, 0.12, '#8f8d84', [silo.x, k * 2, silo.z], 18); root.add(P.mesh(mat));
  });

  // ---------------------------------------------------------------- things that only stand there until you come through: field fences and signposts
  const loose = []; const V3 = new THREE.Vector3(), Q3 = new THREE.Quaternion(), M3 = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), AX = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), Q4 = new THREE.Quaternion();
  const railGeo = (() => { const P = new Parts(); P.box(0.14, 1.25, 0.14, '#7d6243', [-1.6, 0.5, 0]); for (const y of [0.42, 0.88]) P.box(3.3, 0.11, 0.07, y > 0.5 ? '#8f7350' : '#86694a', [0, y, 0.08, 0, 0, 0.012]); return P.bake(); })();
  const lay = (o) => { const k = Math.min(1, o.t / 0.45), a = o.st ? k * k * 1.5 : 0, y = o.y + (o.st ? Math.sin(k * Math.PI) * 0.35 * o.v : 0); Q3.setFromAxisAngle(AX.set(o.dz || 0, 0, -(o.dx || 0)), a); M3.compose(V3.set(o.x + (o.dx || 0) * k * o.v, y, o.z + (o.dz || 0) * k * o.v), Q3.multiply(Q4.setFromAxisAngle(up, o.yaw + (o.st ? k * o.w : 0))), ONE); if (o.im) { o.im.setMatrixAt(o.i, M3); o.im.instanceMatrix.needsUpdate = true; } else { o.g.matrix.copy(M3); o.g.matrixWorldNeedsUpdate = true; } };
  fields.forEach((f, n) => { const list = rails.filter((o) => o.field === n); if (list.length) perm.push(() => { const im = new THREE.InstancedMesh(railGeo, mat, list.length); list.forEach((o, i) => { Object.assign(o, { im, i, y: land(o.x, o.z), st: 0, t: 0, v: 0, w: 0, r: 1.7, kind: 'rail' }); lay(o); loose.push(o); }); im.computeBoundingSphere(); im.castShadow = !phone; root.add(im); f.im = im; }); });
  // the signposts. Which way, and how far, comes from the roads themselves
  const GO = [['HOME', [[158, Z1, 147], [-158, Z1, 169]]], ['PROVING GROUNDS', [[230, 64]]], ['THE BOTTLENECK', [[-165, -28]]], ['STADIUM', [[81, -366, 20]]]].map(([name, ends]) => ({ name, m: measure(ends) })), spots = [];
  // (in the woods, along the trail)
  const walked = (x, z) => { let l = 0, best = 0, m = 1e9; trail.forEach((p, i) => { if (i) l += Math.hypot(p.x - trail[i - 1].x, p.z - trail[i - 1].z); const q = Math.hypot(p.x - x, p.z - z); if (q < m) { m = q; best = l; } }); return best; }, fork = walked(-20, -92), dig = walked(gate.x, N.gateZ);
  for (const j of junctions) {
    let arms; if (j.post) arms = GO.map(({ name, m }) => { const p = m.step(j.x, j.z, 14), far = m.far(j.x, j.z); return { name, far, dir: Math.atan2(p.x - j.x, p.z - j.z) }; }).filter((a) => a.far > 24); else if (j.id === 'H') arms = [{ name: 'THE BOTTLENECK', far: 45, dir: -Math.PI / 2 }, { name: 'THE QUARRY', far: dig - fork, dir: Math.PI * 0.86 }, { name: 'HOME', far: fork + 15, dir: 0.5 }]; else arms = [{ name: 'STADIUM', far: 400, dir: Math.PI * 0.9 }, { name: 'THE WOODS', far: dig + 20 - fork, dir: -0.35 }, { name: 'HOME', far: dig + 35, dir: 0 }];
    spots.push({ id: j.id, x: j.post ? j.post[0] : j.id === 'H' ? -17 : 23.5, z: j.post ? j.post[1] : j.id === 'H' ? -96.8 : -146.5, arms });
  }
  const paints = ['#efe0b8', '#d9c08a', '#e8d6a6', '#cfe0c0'], rowsN = spots.reduce((n, s) => n + s.arms.length, 0), AW = 1024, AH = 1024, RH = AH / Math.ceil(rowsN / 2); let atlas = null;
  perm.push(() => { let k = 0; atlas = new THREE.MeshLambertMaterial({ map: canvasTex(AW, AH, (g) => { for (const s of spots) for (const a of s.arms) { const x = (k % 2) * AW / 2, y = Math.floor(k / 2) * RH; a.k = k++; g.save(); g.beginPath(); g.rect(x, y, AW / 2, RH); g.clip(); g.fillStyle = paints[k % 4]; g.fillRect(x, y, AW / 2, RH); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(92,58,24,${0.06 + RR() * 0.16})`; g.fillRect(x + RR() * AW / 2, y + RR() * RH, 40 + RR() * 160, 1 + RR() * 2.5); } g.fillStyle = a.name === 'HOME' ? '#a3160f' : '#2a1c10'; g.textBaseline = 'middle'; const far = `${Math.round(a.far / 10) * 10} M`; let f = RH * 0.62; g.font = `900 ${f}px ${HANDS}`; const w = g.measureText(a.name).width + g.measureText(far).width * 0.8 + 34; if (w > AW / 2 - 46) f *= (AW / 2 - 46) / w; g.font = `900 ${f}px ${HANDS}`; g.lineWidth = f * 0.05; g.strokeStyle = g.fillStyle; const tx = x + 20, ty = y + RH / 2 + 2; g.save(); g.translate(tx, ty); g.rotate((RR() - 0.5) * 0.03); g.fillText(a.name, 0, 0); g.strokeText(a.name, 0, 0); g.restore(); g.textAlign = 'right'; g.font = `900 ${f * 0.8}px ${HANDS}`; g.fillText(far, x + AW / 2 - 22, ty + 2); g.restore(); } }) }); });
  for (const s of spots) perm.push(() => {
    const g = new THREE.Group(), P = new Parts(), H = 2.25 + s.arms.length * 0.46; P.cyl(0.09, 0.12, H, '#6f5236', [0, H / 2 - 0.1, 0], 7); P.ball(0.13, '#c3201c', [0, H, 0], 1); g.add(P.mesh(mat));
    s.arms.forEach((a, i) => { const y = H - 0.38 - i * 0.46, L = 1.95, h = 0.2, pos = [], uv = [], u0 = (a.k % 2) / 2, v1 = 1 - Math.floor(a.k / 2) * RH / AH, v0 = v1 - RH / AH, quad = (z, flip) => { const T1 = [[-0.25, -h], [L, -h], [L + 0.26, 0], [L, h], [-0.25, h]], t = (x) => { const q = (x + 0.25) / (L + 0.51); return u0 + 0.5 * (flip ? 1 - q : q); }; for (const [p, q, r] of flip ? [[0, 2, 1], [0, 3, 2], [0, 4, 3]] : [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) for (const e of [p, q, r]) { pos.push(T1[e][0], T1[e][1], z); uv.push(t(T1[e][0]), v0 + (T1[e][1] + h) / (2 * h) * (v1 - v0)); } }; quad(0.13, false); quad(-0.13, true);          // (one plank on each side of the post, so it is never in front of the words)
     
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.computeVertexNormals(); const m = new THREE.Mesh(G, atlas); m.position.y = y; m.rotation.y = a.dir - Math.PI / 2; m.castShadow = !phone; g.add(m); });
    g.matrixAutoUpdate = false; root.add(g); s.g = g; Object.assign(s, { y: heightAt(s.x, s.z), yaw: 0, st: 0, t: 0, v: 0, w: 0, r: 0.35, kind: 'post' }); lay(s); loose.push(s);
  });
  // the gate of the proving grounds, and THE BOTTLENECK's sign where you turn off for it
  perm.push(() => {
    const P = new Parts(), x = PG.x - 150, z = 64, steel = '#5c6166', face = (map, w, h, X, Y, Z, yaw) => { const pm = new THREE.MeshLambertMaterial({ color: '#8b8f92' }), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), [0, 1, 2, 3, 4, 5].map((k) => (k > 3 ? new THREE.MeshLambertMaterial({ map }) : pm))); m.position.set(X, Y, Z); m.rotation.y = yaw; m.castShadow = true; root.add(m); return m; }, leaves = [];
    for (const s of [-1, 1]) { P.box(0.6, 8.4, 0.6, steel, [x, 4.2, z + s * 6]); P.box(1.3, 0.7, 1.3, '#b7b0a2', [x, 0.3, z + s * 6]); P.ball(0.42, '#ffc81e', [x, 8.7, z + s * 6], 1); const L = new Parts(); for (const y of [0.35, 1.5, 2.6]) L.box(0.1, 0.1, 5.7, steel, [0, y, -s * 2.85]); for (let k = 0; k <= 7; k++) L.box(0.07, 2.4, 0.07, '#8b9094', [0, 1.45, -s * (0.1 + k * 0.79)]); L.box(0.06, 0.09, 6.1, steel, [0, 1.45, -s * 2.85, s * 0.38, 0, 0]); const m = L.mesh(mat); m.position.set(x, 0, z + s * 5.75); root.add(m); leaves.push(m); } P.box(0.5, 0.4, 12, steel, [x, 5.99, z]); P.box(0.5, 0.4, 12, steel, [x, 8.51, z]);
    const say = (f) => tin(1024, 192, (g, W, H) => { g.strokeStyle = '#c3201c'; g.lineWidth = 12; g.strokeRect(10, 10, W - 20, H - 20); write(g, 'PRIVATE PROVING GROUNDS.', W / 2, 74, 92, '#c3201c', { max: W - 70 }); write(g, f, W / 2, 145, 46, '#17130c', { max: W - 80 }); }, { rust: 0.7, seed: 41 }); on.hang?.('pg', { x, z, leaves, sign: face(say('AUTHORISED GRAND PRIZE WINNERS ONLY.'), 11.2, 2.1, x, 7.25, z, -Math.PI / 2) });
    const X = -176, Z = 13.6, y = 0; for (const s of [-2.09, 2.09]) P.box(0.16, 3.95, 0.16, '#6f5236', [X + s, 1.87 + y, Z]);          // (you can read it from both sides: so they stand at its ends)
    const only = tin(768, 384, (g, W, H) => { g.fillStyle = '#c3201c'; g.fillRect(0, 0, W, 90); write(g, 'KARTS PREFERRED', W / 2, 48, 66, '#efe6d0', { max: W - 60 }); write(g, 'THE BOTTLENECK', W / 2, 190, 122, '#17130c', { max: W - 60 }); write(g, 'MIND YOUR HEAD. AND SHOULDERS.', W / 2, 318, 54, '#c3201c', { max: W - 60 }); }, { rust: 0.5, seed: 17 }); on.keepSign?.(only, 0.83); face(only, 4, 2, X, 2.7, Z, 0);
    root.add(P.mesh(mat)); void arch; void front; void GATE;
  });
  // the back gate of the raceway: the same boom and the same two signs as the one in the woods
  let boom = null, lifted = 0; perm.push(() => {
    const P = new Parts(), { x, z, w } = GATE2, y = 0; for (const s of [-1, 1]) { P.box(0.34, 2.9, 0.34, '#6f5236', [x + s * w / 2, 1.4 + y, z]); P.ball(0.24, '#ffc81e', [x + s * w / 2, 3, z], 1); } root.add(P.mesh(mat)); const B = new Parts(); for (let k = 0; k < 10; k++) B.box(w / 10, 0.16, 0.1, k % 2 ? '#f2f0ea' : '#c3201c', [(k + 0.5) * w / 10, 0, 0]); boom = B.mesh(mat); boom.position.set(x - w / 2, 1.05, z + 0.1); root.add(boom); on.hang?.('boom:back', boom);
    const t = tin(640, 400, (g) => { g.strokeStyle = '#c3201c'; g.lineWidth = 16; g.strokeRect(14, 14, 612, 372); write(g, 'KARTS PREFERRED.', 320, 120, 118, '#c3201c', { max: 570 }); write(g, 'MANAGEMENT', 320, 232, 88, '#17130c', { max: 540 }); write(g, 'HAS GIVEN UP.', 320, 324, 88, '#17130c', { max: 540 }); }, { seed: 12, rust: 0.6 }); on.keepSign?.(t); const tins = []; const face1 = new THREE.MeshLambertMaterial({ map: t }), bare = new THREE.MeshLambertMaterial({ color: '#8b8f92' }); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.56, 0.06), [0, 1, 2, 3, 4, 5].map((k) => (k === 4 ? face1 : bare)));          // (they hang on the wire: nothing on the back)
      m.position.set(x + s * (w / 2 + 1.6), 2.1, z + 0.3); m.castShadow = true; root.add(m); tins.push(m); } on.hang?.('signs:back', [tins[0]]);
  });

  // ---------------------------------------------------------------- the far-off hills: always the same way off, but they stand on the ground, however high up you are. The land
  // goes into the haze before it gets there, and so do their feet, a long way down: so there is no gap and no edge, from the street or from the top of a jump
  const haze = canvasTex(1024, 128, (g) => { const Q = rng(5); for (const [y, c, r] of [[62, '#9db98f', 26], [84, '#7f9d5e', 24]]) { g.fillStyle = c; g.fillRect(0, y + 8, 1024, 128); for (let x = 0; x < 1024 + r; x += 13) { g.beginPath(); g.arc(x % 1024, y + Math.sin(x * 0.7) * 9 + Q() * 12, r * (0.5 + Q() * 0.6), 0, 7); g.fill(); } } }, { repeat: [16, 1] }); haze.wrapT = THREE.ClampToEdgeWrapping;
  const FEET = 5, rg = new THREE.CylinderGeometry(1, 1, FEET, 40, 1, true).translate(0, 0.5 - FEET / 2, 0); { const uv = rg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (1 - uv.getY(i)) * FEET); }
  const hillMat = new THREE.MeshBasicMaterial({ map: haze, alphaTest: 0.5, side: THREE.BackSide }); const uFoot = { value: 0.1 }; hillMat.onBeforeCompile = (sh) => { sh.uniforms.uFoot = uFoot; sh.fragmentShader = ('uniform float uFoot;\n' + sh.fragmentShader).replace('#include <map_fragment>', '#ifdef USE_MAP\n vec4 sampledDiffuseColor = texture2D(map, vec2(vMapUv.x, max(vMapUv.y, 0.02))); diffuseColor *= sampledDiffuseColor;\n#endif').replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - 0.76 * smoothstep(uFoot, uFoot + 0.42, vMapUv.y));\n#endif'); };
  const ring = new THREE.Mesh(rg, hillMat); ring.renderOrder = -0.5; ring.frustumCulled = false; scene.add(ring);

  // ---------------------------------------------------------------- frame by frame
  const free = (o) => o.traverse((m) => { if (m.isInstancedMesh) m.dispose(); else if (m.geometry) m.geometry.dispose(); });
  const drop = (c) => { if (c.trees) { for (const t of c.trees) t.ims = (t.ims || []).filter(([im]) => im.parent !== c.hi && im.parent !== c.lo); c.trees = c.hi = c.lo = null; } if (c.g) { root.remove(c.g); free(c.g); c.g = null; } c.st = 'none'; c.left = null; };
  const step = (c) => { if (c.st === 'none') { c.st = 'building'; c.g = new THREE.Group(); c.g.visible = false; c.left = c.make(c); } const j = c.left.shift(); if (j) j(); if (!c.left.length) { c.st = 'built'; c.left = null; c.g.traverse((m) => { if (m !== c.g) { m.updateMatrix(); m.matrixAutoUpdate = false; } }); root.add(c.g); } };
  let n = 0, built = 0, dropped = 0; const api = {
    root, ring, squares, spots, loose, all: false, get stats() { return { built: squares.filter((c) => c.st === 'built').length, shown: squares.filter((c) => c.on).length, all: squares.length, made: built, dropped }; },
    // how much has to be there before you may look: used when you are put somewhere, not when you drive
    now(x, z, far) { while (perm.length) perm.shift()(); for (const c of squares) if (c.st !== 'built' && Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1)) < far) { while (c.st !== 'built') step(c); built++; } n = 0; },
    // the whole of it, for a picture from above
    everything(yes) { api.all = yes; if (yes) { api.now(0, 0, 2000); for (const c of squares) c.g.visible = true; } },
    restore(where) { for (const o of loose) if (o.st && (!where || where(o.x, o.z))) { o.st = 0; o.t = 0; lay(o); } },
    // what has blown over or been driven through
    // a tornado lays the fence rails and the signposts flat as it goes over
    blow(x, z, r, v) { for (const o of loose) { if (o.st) continue; const dx = o.x - x, dz = o.z - z; if (dx < r && dx > -r && dz < r && dz > -r && dx * dx + dz * dz < r * r) this.knock(o, dz + dx * 0.4, dz * 0.4 - dx, 6 + v * 0.3, true); } },
    knock(o, dx, dz, v, quiet) { if (o.st) return; o.st = 1; o.t = 0; const l = Math.hypot(dx, dz) || 1; o.dx = dx / l; o.dz = dz / l; o.v = clamp(v * 0.09, 0.2, 1.9); o.w = (Math.random() - 0.5) * 1.6; if (!quiet) on.hit(o, v); },
    update(dt, cam, sees, open) {
      const p = cam.position, inside = !open; root.visible = open || api.all; ring.visible = open && !api.all; if (ring.visible) { const r = cam.far * 0.88, h = r * 0.078; const up = Math.max(0, p.y), y = up * 0.1 + h * 0.36; ring.position.set(p.x, y, p.z); uFoot.value = (Math.min(0, up * (1 - r / (scene.fog.far * 0.9))) - y) / h + 0.5; ring.scale.set(r, h, r); }
      if (perm.length) { perm.shift()(); } else if (!inside || n % 8 === 0) {          // one job a frame, the nearest first, and the ones you are heading for before the ones behind
        let best = null, q = Math.max(sees + 70, 300); const s = Math.sin(d.yaw), k = Math.cos(d.yaw), v = Math.min(60, d.speed * 3); if (api.next?.st === 'building') best = api.next; else for (const c of squares) if (c.st !== 'built') { const x = Math.max(c.x0 - d.x, 0, d.x - c.x1), z = Math.max(c.z0 - d.z, 0, d.z - c.z1), l = Math.hypot(x, z) - (((c.x0 + c.x1) / 2 - d.x) * s + ((c.z0 + c.z1) / 2 - d.z) * k > 0 ? v : 0) - (c.road ? 20 : 0); if (l < q) { q = l; best = c; } } api.next = best; if (best) { step(best); if (best.st === 'built') { built++; api.next = null; } }
      }
      if (water) water.offset.y = (water.offset.y + dt * 0.32) % 1; if (boom) { const go = lifts(d, GATE2, lifted) ? 1 : 0; lifted += (go - lifted) * Math.min(1, dt * 5); raised('back', lifted > 0.3); boom.rotation.z = lifted * 1.35; }
      for (const o of loose) { if (o.st === 1) { o.t += dt; lay(o); if (o.t > 0.45) o.st = 2; continue; } if (o.st) continue; const dx = o.x - d.x, dz = o.z - d.z; if (dx > 6 || dx < -6 || dz > 6 || dz < -6 || d.speed < 0.7 || d.y > o.y + 1.4) continue; const s = Math.sin(d.yaw), k = Math.cos(d.yaw), u = Math.abs(dx * s + dz * k), v = Math.abs(dx * k - dz * s), L = d.tank ? 4.6 : d.big ? 2.7 : 1.1, W = d.tank ? 2.1 : d.big ? 1.6 : 0.7; if (u < L + o.r * 0.5 && v < W + o.r * 0.6) api.knock(o, d.vx, d.vz, d.speed); }
      if (n++ % 5) return; for (const f of fields) if (f.im) f.im.visible = api.all || Math.hypot(Math.max(f.x0 - p.x, 0, p.x - f.x1), Math.max(f.z0 - p.z, 0, p.z - f.z1)) < Math.min(sees, phone ? 90 : 170); for (const s of spots) if (s.g) s.g.visible = Math.hypot(s.x - p.x, s.z - p.z) < Math.min(sees, 160);
      if (api.all) return; for (const c of squares) { const l = Math.hypot(Math.max(c.x0 - p.x, 0, p.x - c.x1), Math.max(c.z0 - p.z, 0, p.z - c.z1)); if (c.st === 'built') { c.on = l < sees; c.g.visible = c.on; if (c.hi) { c.hi.visible = l < (phone ? 22 : 55); c.lo.visible = !c.hi.visible; } if (l > Math.max(sees + 190, 430) && Math.hypot(Math.max(c.x0 - d.x, 0, d.x - c.x1), Math.max(c.z0 - d.z, 0, d.z - c.z1)) > 430) {          // (from the camera AND from you: just after a jump the camera is still where you were)
          drop(c); c.on = false; dropped++; } } }
    },
  };
  return api;
}
