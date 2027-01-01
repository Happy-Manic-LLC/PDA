// Go-kart test: draws the woods and the quarry (north.js has the layout). The land is cut into 32 m squares. A square is
// built the first time you come near it, one small job a frame so nothing hitches, and hidden again when it is out in
// the haze; far squares use simpler trees. Also here: the plants that move (bushes that shake and shed, saplings that
// bend and snap, the rope swing) and the gravel piles.
import * as THREE from 'three';
import { soak } from './soak.js';
import { Parts, place, canvasTex, rng } from './mesh.js';
import * as L from './north.js';
import { bigAt, lineAt, uv } from './bighill.js';

const { N, TW, RW } = L, CELL = 32, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const SUNNY = L.clearings.map((c) => `vec3(${c.x.toFixed(1)}, ${c.z.toFixed(1)}, ${c.r.toFixed(1)})`), NOISE = `float dh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float dn(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(dh(i), dh(i + vec2(1, 0)), f.x), mix(dh(i + vec2(0, 1)), dh(i + vec2(1, 1)), f.x), f.y); }`;
// the same light and shade, for the kart: 0.62 (shade) to 1.12 (a patch of sun)
const h2 = (x, y) => { x = x * 123.34 % 1; y = y * 456.21 % 1; if (x < 0) x++; if (y < 0) y++; const q = x * (x + 45.32) + y * (y + 45.32); x += q; y += q; return (x * y) % 1; };
export const shadeAt = (x, z, t) => { let open = 0; for (const c of L.clearings) open = Math.max(open, sst(c.r + 1, c.r - 3.5, Math.hypot(x - c.x, z - c.z))); if (open > 0.95) return 1.1; const n = (px, py) => { const i = Math.floor(px), j = Math.floor(py), f = px - i, g = py - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; }; return Math.max(open * 1.1, 0.62 + 0.5 * sst(0.45, 0.68, n(x * 0.42 + t * 0.05, z * 0.42) * 0.65 + n(x * 1.3, z * 1.3 + t * 0.09) * 0.35)); };

export function buildNorth(scene, { phone, leafMat, mat, on }) {
  const root = new THREE.Group(); scene.add(root);
  const uTime = { value: 0 }, R = rng(51), jobs = [], chunks = [], M = new THREE.Matrix4(), HI = phone ? 12 : 42, MID = phone ? 22 : 60, C = new THREE.Color();

  // ---------------------------------------------------------------- the ground
  const grain = canvasTex(512, 512, (g, W, Hh) => { g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, W, Hh); for (let i = 0; i < 260; i++) { const v = R() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},.035)`; g.beginPath(); g.ellipse(R() * W, R() * Hh, 10 + R() * 46, 8 + R() * 30, R() * 3, 0, 7); g.fill(); } for (let i = 0; i < 9000; i++) { const v = 158 + R() * 97 | 0; g.fillStyle = `rgba(${v},${v},${v},.75)`; const s = 0.7 + R() * R() * 3; g.beginPath(); g.ellipse(R() * W, R() * Hh, s * 1.4, s, R() * 3, 0, 7); g.fill(); } }, { repeat: [1, 1] });
  const ground = new THREE.MeshLambertMaterial({ vertexColors: true, map: grain });
  ground.onBeforeCompile = (sh) => { sh.uniforms.uTime = uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp; uniform float uTime;\n${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      { float w = smoothstep(-137.0, -131.0, vWp.z) * smoothstep(-27.0, -34.0, vWp.z);                     // light coming through the leaves, moving a little
        float n = dn(vWp.xz * 0.42 + vec2(uTime * 0.05, 0.0)) * 0.65 + dn(vWp.xz * 1.3 + vec2(0.0, uTime * 0.09)) * 0.35, k = smoothstep(0.45, 0.68, n);
        ${SUNNY.map((v) => `k = max(k, 0.94 * smoothstep(${v}.z + 1.0, ${v}.z - 3.5, distance(vWp.xz, ${v}.xy)));`).join('\n        ')}                    // full sun in the clearings
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.56, 0.63, 0.66), vec3(1.22, 1.14, 0.92), k), w); }`); }; soak(ground, 0.9, 0.5);
  const col = Object.fromEntries(Object.entries({ leaf1: '#645b33', leaf2: '#7a6135', leaf3: '#55642e', trail: '#b08d62', trail2: '#96754d', creek: '#5e5a48', gravel: '#a89d8b', gravel2: '#93897a', road: '#b7a488', rock: '#8e877c', rock2: '#6f6a62', rock3: '#a59a86', ledge: '#8b8a52', mud: '#5b4630', dark: '#3f3a24', grass: '#7d9440', meadow: '#8f9a4c', berm: '#a97f52' }).map(([k, v]) => [k, new THREE.Color(v)]));
  const nz2 = (x, z) => Math.sin(x * 1.31 + z * 0.7) * Math.sin(z * 1.77 - x * 0.4) * 0.5 + Math.sin(x * 3.7) * Math.sin(z * 4.1) * 0.3 + (R() - 0.5) * 0.5;
  function colour(x, z, y, slope, c) {
    const q = nz2(x, z);
    if (z > N.gateZ) {
      c.copy(q > 0.15 ? col.leaf2 : q < -0.2 ? col.leaf3 : col.leaf1).lerp(col.dark, clamp(0.25 - q * 0.3)); const d = L.trailDist(x, z), on = Math.max(sst(TW / 2 + 0.55, TW / 2 - 0.35, d), sst(L.LANE / 2 + 0.5, L.LANE / 2 - 0.4, L.laneDist(x, z))); if (on > 0) c.lerp(C.copy(col.trail).lerp(col.trail2, clamp(0.5 + q)), on);
      const cl = L.clearAt(x, z); if (cl > 0) c.lerp(C.copy(col.meadow).lerp(col.trail, clamp(0.35 + q * 0.7)), cl * (1 - on * 0.8));
      for (const J of L.nJumps) if (J.small && J.z > N.gateZ) { const dx = x - J.x, dz = z - J.z, u = dx * J.tx + dz * J.tz, v = Math.abs(-dx * J.tz + dz * J.tx), m = sst(J.hw + 1, J.hw, v) * sst(-15, -12, u) * sst(13, 9, u); if (m > 0) c.lerp(C.copy(col.trail).lerp(col.trail2, clamp(0.5 + q)), m); }
      const w = sst(3.0, 1.3, L.creekDist(x, z)); if (w > 0) c.lerp(col.creek, w * 0.85); if (z > -31) c.lerp(col.grass, (1 - on) * sst(-31, -28.3, z));
    } else {
      const e = L.pit(x, z), wall = sst(-160, -174, z), floor = sst(3, -1, e); c.copy(q > 0 ? col.leaf1 : col.leaf3); c.lerp(C.copy(col.ledge).lerp(col.gravel2, clamp(0.45 + q * 0.6)), wall);
      if (floor > 0) c.lerp(C.copy(col.gravel).lerp(col.gravel2, clamp(0.5 + q)), floor); const r = sst(RW / 2 + 0.8, RW / 2 - 0.8, L.ringDist(x, z)); if (r > 0) c.lerp(C.copy(col.road).lerp(col.gravel, clamp(0.3 + q * 0.5)), r * 0.85);
      const s = L.surfN(x, z); if (s === L.GRAVEL && e > 0) c.copy(col.road).lerp(col.gravel, clamp(0.5 + q)); if (s === L.MUD || s === L.PUDDLE) c.copy(col.mud); else if (s === L.ROCK && e < 0) c.copy(col.rock3);
      const li = sst(L.LW / 2 + 0.5, L.LW / 2 - 0.5, L.lineDist(x, z)); if (li > 0 && e < 2 && s !== L.MUD && s !== L.PUDDLE) c.lerp(C.copy(col.road).lerp(col.trail, 0.35 + q * 0.2), li * 0.8);
      const big = bigAt(x, z); if (big === 'lane' || big === 'down') { dirtOf(big, x, z, q, c); return c; }
      const st = L.bermAt(x, z) ? 0 : sst(0.85, 1.5, slope); if (st > 0) { const band = Math.sin(y * 3.3 + Math.sin(x * 0.4) * 0.8 + z * 0.1) * 0.5 + 0.5; c.lerp(C.copy(col.rock2).lerp(col.rock3, clamp(band * 0.7 + q * 0.5 + 0.1)), st); }
    }
    // berms: fresh packed dirt, darker where wheels have worn the bank
    { const b = L.bermAt(x, z); if (b && b.h > 0.02) c.lerp(C.copy(col.berm).lerp(col.trail2, clamp(0.25 + q * 0.4 + 0.45 * Math.exp(-(((b.t - 0.62) / 0.16) ** 2)))), sst(0.02, 0.2, b.h)); }
    return c;
  }
  // the big hill's lane: loose orange dirt, and the packed line up it, darker
  const dirtOf = (big, x, z, q, c) => { const { u, v } = uv(x, z); c.copy(col.berm).lerp(col.trail, clamp(0.35 + q * 0.6)); if (big === 'lane') c.lerp(col.trail2, 0.25 + 0.6 * sst(2.3, 0.9, Math.abs(v - lineAt(u)))); return c; };
  function tile(ch, half) {
    const st = 0.5, x0 = ch.x0, z0 = ch.z0 + half * CELL / 2, w = Math.round(Math.min(CELL, N.x1 - x0) / st), h = Math.round(Math.min(CELL / 2, N.z1 - z0) / st); if (w < 1 || h < 1) return;
    const n0 = (w + 1) * (h + 1), rim = []; for (let i = 0; i < w; i++) rim.push(i); for (let j = 0; j < h; j++) rim.push(j * (w + 1) + w); for (let i = w; i > 0; i--) rim.push(h * (w + 1) + i); for (let j = h; j > 0; j--) rim.push(j * (w + 1));
    const n = n0 + rim.length, P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), K = new Float32Array(n * 3), U = new Float32Array(n * 2), idx = new Uint16Array(w * h * 6), c = new THREE.Color(), dark = ch.solid; let k = 0;
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++, k++) {
      const x = x0 + i * st, z = z0 + j * st, y = L.groundN(x, z) - (x < -57.1 && z > -134.9 && z < -28.1 ? 6 : 0), gx = L.groundN(x + 0.4, z) - L.groundN(x - 0.4, z), gz = L.groundN(x, z + 0.4) - L.groundN(x, z - 0.4), l = Math.hypot(gx, 0.8, gz);
      P.set([x, y, z], k * 3); Nn.set([-gx / l, 0.8 / l, -gz / l], k * 3); U.set([x / 5, z / 5], k * 2); colour(x, z, y, Math.hypot(gx, gz) / 0.8, c);
      let ao = 1; for (const t of dark) { const d = (t.x - x) ** 2 + (t.z - z) ** 2, r = t.r; if (d < r * r) ao = Math.min(ao, 0.5 + 0.5 * Math.sqrt(d) / r); } K.set([c.r * ao, c.g * ao, c.b * ao], k * 3);
    }
    // a skirt hanging off the edge, so no light shows between a near square and a coarser far one
    rim.forEach((v, q) => { const o = (n0 + q) * 3; for (let e = 0; e < 3; e++) { P[o + e] = P[v * 3 + e] - (e === 1 ? 0.9 : 0); Nn[o + e] = Nn[v * 3 + e]; K[o + e] = K[v * 3 + e]; } U[(n0 + q) * 2] = U[v * 2]; U[(n0 + q) * 2 + 1] = U[v * 2 + 1]; });
    const skirt = (st2) => { const o = []; for (let q = 0; q < rim.length; q += st2) { const r2 = (q + st2) % rim.length, a = rim[q], b = rim[r2], c = n0 + q, e = n0 + r2; o.push(a, b, c, b, e, c, a, c, b, b, c, e); } return o; };
    k = 0; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; idx.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(Uint16Array.from([...idx, ...skirt(1)]), 1));
    const m = new THREE.Mesh(g, ground); m.receiveShadow = true;
    // far off, the same points with a quarter of the triangles
    const co = new Uint16Array((w >> 1) * (h >> 1) * 6); k = 0; for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { const a = j * (w + 1) + i, b = a + 2 * (w + 1); co.set([a, b, a + 2, a + 2, b, b + 2], k); k += 6; }
    const gf = new THREE.BufferGeometry(); for (const q of ['position', 'normal', 'color', 'uv']) gf.setAttribute(q, g.attributes[q]); gf.setIndex(new THREE.BufferAttribute(Uint16Array.from([...co, ...skirt(2)]), 1)); const mf = new THREE.Mesh(gf, ground); mf.visible = false; ch.group.add(m, mf); ch.fine.push(m); ch.coarse.push(mf);
  }

  // ---------------------------------------------------------------- the shapes that repeat
  const GR = ['#5d8a35', '#6f9c3c', '#86a843', '#547f33', '#7a9f3e'];
  const treeGeo = (big, lo) => { const P = new Parts(), r = big ? 0.6 : 0.36, h = big ? 6.2 : 5.4, bark = big ? '#5d5043' : '#574b40';
    P.cyl(r * 0.62, r * 1.05, h, bark, [0, h / 2 - 0.15, 0], lo ? 5 : 8);
    if (!lo) { for (let k = 0; k < (big ? 6 : 3); k++) { const a = k * 6.283 / (big ? 6 : 3) + 0.4; P.cyl(r * 0.12, r * 0.42, r * 2.7, bark, [Math.cos(a) * r * 1.35, 0.12, Math.sin(a) * r * 1.35, 0, -a, Math.PI / 2 - 0.42], 5); } for (const a of big ? [0.6, 2.7, 4.6] : [1.2, 4.1]) P.cyl(r * 0.2, r * 0.42, 2.6, bark, [Math.cos(a) * 0.9, h - 0.7, Math.sin(a) * 0.9, Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85], 5); }
    const n = lo ? 2 : phone ? (big ? 5 : 3) : big ? 7 : 5; for (let k = 0; k < n; k++) { const a = k * 2.4 + 0.5, q = k ? (big ? 2.1 : 1.35) : 0, s = (big ? 2.5 : 2.0) * (lo ? 1.35 : phone ? 1.18 : 1) * (0.85 + (k * 37 % 10) / 32); P.add(new THREE.IcosahedronGeometry(s, lo ? 0 : 1), GR[k % 5], place(Math.cos(a) * q, h + 0.7 + (k * 53 % 10) / 10 * 1.5, Math.sin(a) * q, 0, a, 0, 1, 0.8, 1)); }
    return P.bake(); };
  const G = { tree: treeGeo(false, false), treeLo: treeGeo(false, true), big: treeGeo(true, false), bigLo: treeGeo(true, true) };
  { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, q = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(); if (!q.has(k)) q.set(k, 0.8 + R() * 0.32); const s = q.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } g.computeVertexNormals(); const P = new Parts(); P.add(g, '#948d82', null); G.rock = P.bake(); }
  { const P = new Parts(); P.ball(0.78, '#5b8a34', [0, 0.52, 0], 1); P.ball(0.6, '#6f9a3c', [0.42, 0.42, 0.2], 1); P.ball(0.55, '#4f7d2f', [-0.4, 0.4, -0.22], 1); G.bush = P.bake(); const Q = new Parts(); Q.ball(0.84, '#5b8a34', [0, 0.52, 0], 0); Q.ball(0.66, '#6f9a3c', [0.42, 0.42, 0.2], 0); G.bushLo = Q.bake(); }
  { const P = new Parts(); P.cyl(0.022, 0.045, 2.3, '#6d5640', [0, 1.15, 0], 5); P.ball(0.5, '#7da542', [0, 2.35, 0], 0); P.ball(0.36, '#92b34c', [0.22, 1.85, 0.12], 0); P.ball(0.32, '#6b9538', [-0.2, 1.7, -0.14], 0); G.sapling = P.bake(); }
  const inst = (geo, list, m, fn) => { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach((t, i) => { im.setMatrixAt(i, fn(t)); const v = 0.86 + (t.c ?? 0.5) * 0.28; im.setColorAt(i, C.setRGB(v * 1.03, v, v * 0.94)); }); im.computeBoundingSphere(); im.receiveShadow = false; return im; };
  const atTree = (t) => place(t.x, L.groundN(t.x, t.z) - 0.05, t.z, 0, t.a, 0, t.s * (t.big ? 0.8 : 1), t.s * (t.big ? 0.85 : 1), t.s * (t.big ? 0.8 : 1));

  // ---------------------------------------------------------------- the squares
  for (let z = N.z0; z < N.z1; z += CELL) for (let x = N.x0; x < N.x1; x += CELL) {
    const inn = (l) => l.filter((t) => t.x >= x && t.x < x + CELL && t.z >= z && t.z < z + CELL), ch = { x0: x, z0: z, cx: x + CELL / 2, cz: z + CELL / 2, group: new THREE.Group(), fine: [], coarse: [], state: 0, trees: inn(L.trees), rocks: inn(L.rocks), bushes: inn(L.bushes) };
    ch.solid = [...ch.trees.map((t) => ({ x: t.x, z: t.z, r: (t.big ? 1.8 : 1.15) * t.s })), ...ch.rocks.map((t) => ({ x: t.x, z: t.z, r: t.s * 1.5 })), ...ch.bushes.map((t) => ({ x: t.x, z: t.z, r: t.s * 1.3 }))];
    ch.group.visible = false; root.add(ch.group); chunks.push(ch);
  }
  function plant(ch) {
    ch.hi = new THREE.Group(); ch.lo = new THREE.Group(); ch.group.add(ch.hi, ch.lo);
    for (const [k, l] of [['tree', ch.trees.filter((t) => !t.big)], ['big', ch.trees.filter((t) => t.big)]]) if (l.length) for (const [g, to] of [[k, ch.hi], [k + 'Lo', ch.lo]]) { const im = inst(G[g], l, leafMat, atTree); if (k === 'tree') l.forEach((t, i) => { (t.ims ||= []).push([im, i]); }); to.add(im); }          // (timber.js can lay these down one by one)
    if (ch.rocks.length) { const im = inst(G.rock, ch.rocks, mat, (t) => place(t.x, L.groundN(t.x, t.z) + t.s * 0.16, t.z, 0, t.a, 0, t.s, t.s * t.sq, t.s * 0.92)); im.castShadow = im.receiveShadow = true; ch.group.add(im); }
    if (ch.bushes.length) { const im = inst(G.bush, ch.bushes, leafMat, (t) => place(t.x, L.groundN(t.x, t.z), t.z, 0, t.a, 0, t.s * 1.25)); im.castShadow = true; ch.bushes.forEach((b, i) => { b.im = im; b.i = i; }); const lo = inst(G.bushLo, ch.bushes, leafMat, (t) => place(t.x, L.groundN(t.x, t.z), t.z, 0, t.a, 0, t.s * 1.25)); ch.hi.add(im); ch.lo.add(lo); }
  }
  const make = (ch) => { ch.state = 1; jobs.push([ch, () => tile(ch, 0)], [ch, () => tile(ch, 1)], [ch, () => { plant(ch); ch.state = 2; }]); };
  const run = () => { const j = jobs.shift(); if (j) j[1](); };

  // ---------------------------------------------------------------- water: the creek and the pond
  const stream = canvasTex(128, 256, (g) => { g.fillStyle = '#6d8480'; g.fillRect(0, 0, 128, 256); const e = g.createLinearGradient(0, 0, 128, 0); e.addColorStop(0, 'rgba(92,78,54,.75)'); e.addColorStop(0.25, 'rgba(92,78,54,0)'); e.addColorStop(0.75, 'rgba(92,78,54,0)'); e.addColorStop(1, 'rgba(92,78,54,.75)'); g.fillStyle = e; g.fillRect(0, 0, 128, 256); for (let i = 0; i < 70; i++) { g.strokeStyle = ['rgba(232,240,232,.4)', 'rgba(52,70,66,.35)', 'rgba(170,190,180,.3)'][i % 3]; g.lineWidth = 0.7 + R() * 1.7; const x = R() * 128, y = R() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6 - R() * 12, y + 14, x, y + 20 + R() * 34); g.stroke(); } }, { repeat: [1, 1] });
  { const pos = [], uv = [], idx = []; L.creek.forEach((p, i) => { for (const s of [-1, 1]) { const x = p.x - p.tz * s * 2.15, z = p.z + p.tx * s * 2.15; pos.push(x, L.creekY(p.x, p.z), z); uv.push((s + 1) / 2, p.s / 5); } if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: stream, transparent: true, opacity: 0.84, side: THREE.DoubleSide, emissive: '#20383c' })); m.renderOrder = 2; root.add(m); m.userData.creek = true; }
  { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshLambertMaterial({ color: '#8a7350', transparent: true, opacity: 0.88, emissive: '#2e2618' })); m.rotation.x = -Math.PI / 2; m.scale.set(L.pond.rx * 1.02, L.pond.rz * 1.02, 1); m.position.set(L.pond.x, L.pond.y, L.pond.z); m.renderOrder = 2; root.add(m); }

  // ---------------------------------------------------------------- the made things
  const W = new Parts(), Qy = new Parts(), gy = (x, z) => L.groundN(x, z);
  // the fallen logs over the jump on the trail
  { const J = L.nJumps[0], a = Math.atan2(J.tx, J.tz); for (const [u, y, r] of [[0.75, 0.52, 0.3], [1.22, 0.4, 0.27]]) { const x = J.x + J.tx * u, z = J.z + J.tz * u; W.cyl(r, r * 1.08, 4.3, '#7b5d42', place(x, gy(J.x - J.tx * 5, J.z - J.tz * 5) + y, z, 0, a, 0).multiply(place(0, 0, 0, 0, 0, Math.PI / 2)), 10); for (const s of [-2.16, 2.16]) W.cyl(r * 0.92, r * 0.92, 0.03, '#c9a473', place(x, gy(J.x - J.tx * 5, J.z - J.tz * 5) + y, z, 0, a, 0).multiply(place(s, 0, 0, 0, 0, Math.PI / 2)), 10); } }
  // the roots you can see: knobbly ridges running out from the big trees and over the trail
  for (const r of L.roots) { const pts = []; for (let k = -3; k <= 3; k++) { const v = k / 3 * r.l, x = r.x - r.tz * v + r.tx * Math.sin(k * 2.1) * 0.06, z = r.z + r.tx * v + r.tz * Math.sin(k * 2.1) * 0.06; pts.push([x, gy(x, z) + r.h * 0.45 - (Math.abs(k) === 3 ? 0.06 : 0), z]); } W.tube(pts, 0.062 + r.h * 0.2, '#6a4f39', false, 9, 5); }
  // the tree fort: a platform round the trunk, rails, a crooked roof
  { const f = L.fort, y = gy(f.x, f.z), at = (x, h, z, ...q) => place(f.x, y, f.z, 0, f.a, 0).multiply(place(x, h, z, ...q)); W.box(3.2, 0.12, 3.2, '#9a7850', at(0, 3.05, 0)); for (let k = -3; k <= 3; k++) W.box(0.4, 0.04, 3.24, k % 2 ? '#a88559' : '#8f6d47', at(k * 0.46, 3.13, 0)); for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) W.box(0.1, 2.1, 0.1, '#7f6040', at(x, 4.1, z)); for (const s of [-1.5, 1.5]) { W.box(0.06, 0.16, 3.0, '#a88559', at(s, 3.75, 0)); W.box(0.06, 0.16, 3.0, '#a88559', at(s, 3.45, 0)); } W.box(3.0, 0.3, 0.06, '#a88559', at(0, 3.6, -1.5)); W.box(3.7, 0.07, 3.6, '#7c5a3c', at(0, 5.2, 0, 0.09, 0, 0.05)); for (const s of [-1, 1]) W.box(0.1, 1.6, 0.1, '#7f6040', at(s * 1.0, 2.4, 0.9, 0.6, 0, s * 0.5)); W.box(0.9, 0.55, 0.04, '#d8c79a', at(-0.8, 3.75, 1.54, 0, 0, 0.06)); }
  // a branch for the rope swing
  { const s = L.swing, y = gy(s.tx, s.tz), a = Math.atan2(s.x - s.tx, s.z - s.tz), l = Math.hypot(s.x - s.tx, s.z - s.tz) + 0.6; W.add(new THREE.CylinderGeometry(0.09, 0.2, l, 6), '#5f4836', place(s.tx, y + 4.5, s.tz, 0, a, 0).multiply(place(0, 0.12, l / 2, Math.PI / 2 - 0.08, 0, 0))); }
  const woodStuff = W.blocks(mat, CELL); root.add(woodStuff);

  let quarryBuilt = false; const quarry = new THREE.Group(); root.add(quarry);
  function buildQuarry() {
    quarryBuilt = true; const g = L.gate, Hf = 2.1, runs = [[N.x0 + 2, g.x - g.w / 2], [g.x + g.w / 2, N.x1 - 2]];
    for (const [a, b] of runs) for (let x = a, n = Math.round((b - a) / 3), k = 0; k <= n; k++) { x = a + (b - a) * k / n; const e = k === 0 || k === n; Qy.cyl(e ? 0.075 : 0.045, e ? 0.075 : 0.045, Hf + (e ? 0.5 : 0.15), '#a9adb0', [x, (Hf + (e ? 0.5 : 0.15)) / 2, g.z], 7); if (e) Qy.ball(0.09, '#a9adb0', [x, Hf + 0.5, g.z], 0); }
    // (the wire between the posts is panels you can tear out: props.js)
    // the dump truck
    { const T0 = L.TRUCK, y = gy(T0.x, T0.z), at = (x, h, z, ...r) => place(T0.x, y, T0.z, 0, -T0.a, 0).multiply(place(x, h, z, ...r)), Y = '#d9a21e', D = '#a97a12';
      Qy.box(6.2, 0.35, 1.5, '#4b4a46', at(0, 1.0, 0)); for (const [x, z] of [[2.3, 1.2], [2.3, -1.2], [-0.9, 1.2], [-0.9, -1.2], [-2.35, 1.2], [-2.35, -1.2]]) { Qy.cyl(0.72, 0.72, 0.5, '#232425', at(x, 0.72, z, Math.PI / 2, 0, 0), 14); Qy.cyl(0.34, 0.34, 0.53, Y, at(x, 0.72, z, Math.PI / 2, 0, 0), 10); }
      Qy.box(1.5, 1.25, 2.1, Y, at(1.55, 2.1, 0)); Qy.box(1.55, 0.55, 1.9, '#39505c', at(1.6, 2.3, 0)); Qy.box(1.7, 0.12, 2.3, D, at(1.55, 2.78, 0)); Qy.box(1.15, 1.0, 1.9, Y, at(2.75, 1.65, 0)); Qy.box(0.08, 0.7, 1.4, '#3a3a38', at(3.34, 1.6, 0)); for (const s of [-0.75, 0.75]) Qy.cyl(0.13, 0.13, 0.06, '#f6efd8', at(3.36, 1.35, s, 0, 0, Math.PI / 2), 8); Qy.box(0.25, 0.3, 2.5, '#8d8c87', at(3.4, 0.85, 0));
      Qy.box(3.9, 0.14, 2.6, D, at(-1.35, 1.75, 0, 0, 0, 0.05)); for (const s of [-1.3, 1.3]) { Qy.box(3.9, 1.15, 0.1, Y, at(-1.35, 2.3, s, 0, 0, 0.05)); for (let k = 0; k < 5; k++) Qy.box(0.1, 1.15, 0.16, D, at(-3.0 + k * 0.82, 2.3, s, 0, 0, 0.05)); } Qy.box(0.1, 1.35, 2.7, Y, at(0.62, 2.45, 0)); Qy.box(0.9, 0.08, 2.7, Y, at(0.95, 3.1, 0, 0, 0, 0.12)); for (let k = 0; k < 9; k++) Qy.ball(0.35 + R() * 0.2, '#99907f', at(-2.8 + k * 0.36, 2.55 + R() * 0.25, (R() - 0.5) * 1.6), 0, 0.1); }
    // the conveyor belt: a hopper, a long rusty truss up on legs, a tin shed at the top
    { const B = L.BELT, y = gy(B.x, B.z), at = (x, h, z, ...r) => place(B.x, y, B.z, 0, -B.a, 0).multiply(place(x, h, z, ...r)), O = '#8c4a2c', O2 = '#6f3a24', tilt = 0.315;
      Qy.box(2.0, 1.1, 1.9, O, at(-6.6, 0.95, 0)); for (const s of [-1, 1]) Qy.box(2.3, 0.9, 0.08, O2, at(-6.6, 1.75, s * 1.05, s * 0.35, 0, 0)); Qy.box(0.08, 0.9, 2.2, O2, at(-7.7, 1.75, 0, 0, 0, 0.3)); Qy.box(1.8, 0.4, 1.7, '#3b3733', at(-6.6, 0.3, 0));
      const len = 13.4; Qy.box(len, 0.1, 0.95, '#2c2927', at(0.2, 3.45, 0, 0, 0, tilt)); for (const s of [-0.55, 0.55]) { Qy.box(len, 0.12, 0.08, O, at(0.2, 3.62, s, 0, 0, tilt)); Qy.box(len, 0.12, 0.08, O, at(0.33, 3.02, s, 0, 0, tilt)); for (let k = 0; k < 13; k++) { const u = -6 + k; Qy.box(0.06, 0.75, 0.06, O2, at(0.2 + u * Math.cos(tilt), 3.33 + u * Math.sin(tilt), s, 0, 0, tilt + (k % 2 ? 0.75 : -0.75))); } } for (let k = 0; k < 16; k++) { const u = -5.8 + k * 0.78; Qy.ball(0.2, '#9b9283', at(0.2 + u * Math.cos(tilt), 3.6 + u * Math.sin(tilt), (R() - 0.5) * 0.4), 0, 0.12); }
      for (const u of [-2.4, 2.0, 5.6]) for (const s of [-0.62, 0.62]) { const top = 3.0 + u * Math.tan(tilt); Qy.box(0.13, top, 0.13, O, at(u, top / 2, s * 1.12, s * -0.09, 0, 0)); Qy.box(0.07, 0.07, 1.4, O2, at(u, top * 0.55, 0)); }
      Qy.box(2.1, 1.7, 2.0, '#93513a', at(7.0, 6.0, 0)); Qy.box(2.5, 0.12, 2.4, '#7a4230', at(7.0, 6.95, 0, 0, 0, -0.08)); Qy.box(0.7, 0.6, 0.05, '#39322d', at(7.0, 6.1, 1.02)); for (const x of [6.1, 7.9]) for (const s of [-0.85, 0.85]) Qy.box(0.17, 5.2, 0.17, O, at(x, 2.6, s)); for (const h of [1.6, 3.4]) { Qy.box(1.8, 0.09, 0.09, O2, at(7.0, h, 0.85)); Qy.box(1.8, 0.09, 0.09, O2, at(7.0, h, -0.85)); } Qy.box(0.6, 1.2, 0.6, O2, at(8.2, 4.9, 0, 0, 0, 0.5)); }
    quarry.add(Qy.blocks(mat, 40));
  }

  // the gravel piles: cones that slump as you plough through them
  const pg = new THREE.ConeGeometry(1, 1, 22, 5); { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.45) { const q = 0.93 + 0.1 * Math.sin(i * 7.7); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } pg.translate(0, 0.5, 0); pg.computeVertexNormals(); }
  const pm = soak(new THREE.MeshLambertMaterial({ map: grain, color: '#b3aca0' }), 0.9, 0.3), heaps = L.piles.map((p) => { const m = new THREE.Mesh(pg, pm); m.castShadow = m.receiveShadow = true; m.position.set(p.x, gy(p.x, p.z) - 0.05, p.z); root.add(m); return m; });

  // ---------------------------------------------------------------- saplings, bushes, the swing
  const sap = inst(G.sapling, L.saplings, leafMat, (t) => place(t.x, gy(t.x, t.z), t.z, 0, t.a, 0, t.s)); sap.castShadow = true; sap.frustumCulled = false; root.add(sap);
  for (const s of L.saplings) Object.assign(s, { lean: 0, v: 0, dx: 1, dz: 0, snapped: false, y: gy(s.x, s.z) });
  const ax = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const drawSap = (s, i) => { q.setFromAxisAngle(ax.set(s.dz, 0, -s.dx), s.lean); q2.setFromAxisAngle(UP, s.a); sap.setMatrixAt(i, M.compose(pos.set(s.x, s.y + (s.snapped ? 0.16 : 0), s.z), q.multiply(q2), scl.setScalar(s.s))); sap.instanceMatrix.needsUpdate = true; };
  const rope = new THREE.Group(); { const P = new Parts(); P.cyl(0.022, 0.022, 3.85, '#c9b48a', [0, -1.92, 0], 5); P.add(new THREE.TorusGeometry(0.33, 0.12, 7, 16), '#232427', place(0, -3.95, 0)); P.ball(0.06, '#c9b48a', [0, -3.62, 0], 0); const m = P.mesh(mat); rope.add(m); rope.position.set(L.swing.x, gy(L.swing.tx, L.swing.tz) + 4.75, L.swing.z); root.add(rope); }
  const sw = { ax: 0, az: 0, vx: 0, vz: 0, hit: 0 };
  let brush = 0, crunch = 0;
  function restore() { for (const b of L.bushes) if (b.flat && b.im) { b.flat = 0; b.shake = 0.012; } L.saplings.forEach((s, i) => { s.lean = s.v = 0; s.snapped = false; drawSap(s, i); }); L.piles.forEach((p) => { p.a = 1; }); Object.assign(sw, { ax: 0, az: 0, vx: 0, vz: 0 }); }
  function plants(dt, d, fx) {
    const ds = Math.sin(d.yaw), dc = Math.cos(d.yaw), under = (dx, dz, m) => Math.abs(dx * ds + dz * dc) < (d.tank ? 4.9 : 2.6) + m && Math.abs(dx * dc - dz * ds) < (d.tank ? 2.35 : 1.75) + m;           // (under the monster truck, or the tank)
    brush = Math.max(0, brush - dt * 3);
    if (d.z > -24 && Math.abs(sw.ax) + Math.abs(sw.az) < 0.01) return;
    const sp = d.speed, ux = sp > 0.3 ? d.vx / sp : 0, uz = sp > 0.3 ? d.vz / sp : 0;
    let thick = false; for (const b of L.bushes) {
      if (!b.im) continue; const dx = d.x - b.x, dz = d.z - b.z, r = b.s * 1.1 + 0.45, in_ = (d.big ? under(dx, dz, b.s * 0.8) : dx * dx + dz * dz < r * r) && d.y < L.groundN(b.x, b.z) + 1; if (b.flat) continue;
      if (in_ && sp > 0.8) { const k = d.big || thick ? 1 : Math.exp(-1.2 * dt); thick = true; d.vx *= k; d.vz *= k; if (!b.shake || b.shake < 0.3) { on.rustle(clamp(sp / 9, 0.25, 1)); fx.leaves(b.x, L.groundN(b.x, b.z) + b.s * 0.8, b.z, d.vx * 0.35, d.vz * 0.35, 6 + sp * 1.6); } b.shake = Math.min(1, 0.3 + sp / 9); b.ux = ux; b.uz = uz; b.in = 1; brush = Math.min(1, sp / 8); if (Math.random() < dt * sp * 2) fx.leaves(d.x, d.y + 0.5, d.z, d.vx * 0.3, d.vz * 0.3, 2); }
      if (d.big && in_ && sp > 0.8 && !d.air) { b.flat = 1; b.im.setMatrixAt(b.i, M.compose(pos.set(b.x, L.groundN(b.x, b.z), b.z), q.setFromAxisAngle(UP, b.a), scl.set(b.s * 1.6, b.s * 0.22, b.s * 1.6))); b.im.instanceMatrix.needsUpdate = true; continue; }
      if (b.shake > 0.01) { b.shake *= Math.exp(-(in_ ? 0.5 : 2.3) * dt); const w = Math.sin(uTime.value * 27 + b.a) * b.shake, l = (in_ ? 0.45 : 0) * b.shake + w * 0.24; b.im.setMatrixAt(b.i, M.compose(pos.set(b.x, L.groundN(b.x, b.z), b.z), q.setFromAxisAngle(ax.set(b.uz, 0, -b.ux), l).multiply(q2.setFromAxisAngle(UP, b.a)), scl.set(b.s * 1.25 * (1 + w * 0.05), b.s * 1.25 * (1 - (in_ ? 0.25 : 0) * b.shake), b.s * 1.25))); b.im.instanceMatrix.needsUpdate = true; }
    }
    L.saplings.forEach((s, i) => {
      const dx = s.x - d.x, dz = s.z - d.z, dd = d.big ? (under(-dx, -dz, 0) ? 0.3 : 9) : Math.hypot(dx, dz);
      if (dd < 0.75 && !s.snapped && d.y < s.y + 1) { const push = (d.vx * dx + d.vz * dz) / (dd || 1); if (push > 0 || dd < 0.4) { s.dx = ux || dx / dd; s.dz = uz || dz / dd; s.v = Math.max(s.v, sp * 1.5); if (sp > (d.big ? 1 : 6.5)) { s.snapped = true; s.v = Math.max(3, sp * 0.9); if (!d.big) { d.vx *= 0.95; d.vz *= 0.95; } on.snap(clamp(sp / 12, 0.4, 1), i); fx.leaves(s.x, s.y + 1.6, s.z, d.vx * 0.4, d.vz * 0.4, 16); } else if (!s.t || uTime.value - s.t > 0.6) { s.t = uTime.value; on.rustle(0.4); fx.leaves(s.x, s.y + 2, s.z, d.vx * 0.2, d.vz * 0.2, 4); } } }
      if (s.snapped) { if (s.lean < 1.5) { s.v += 9 * Math.sin(s.lean + 0.1) * dt; s.lean += s.v * dt; if (s.lean >= 1.5) { s.lean = 1.5; on.rustle(0.5); fx.leaves(s.x + s.dx * 1.8, s.y + 0.3, s.z + s.dz * 1.8, 0, 0, 8); } drawSap(s, i); } }
      else if (Math.abs(s.lean) > 0.002 || Math.abs(s.v) > 0.01) { s.v += (-70 * s.lean - 3.2 * s.v) * dt; s.lean = Math.max(-0.9, Math.min(1.25, s.lean + s.v * dt)); if (dd < 0.75 && s.lean < 0.5) s.lean = 0.5; drawSap(s, i); }
    });
    // the swing: a tyre on a rope
    { const w = sw, bx = L.swing.x + Math.sin(w.az) * 3.95, bz = L.swing.z + Math.sin(w.ax) * 3.95; w.hit -= dt; if (Math.hypot(d.x - bx, d.z - bz) < (d.big ? 2.3 : 1.0) && d.y < 1.2 && w.hit <= 0 && sp > 0.6) { w.hit = 0.5; w.vz += d.vx * 0.3; w.vx += d.vz * 0.3; on.knock('plastic', clamp(sp / 10, 0.2, 0.9)); on.swing?.(); }
      w.vx += (-3.2 * Math.sin(w.ax) - 0.22 * w.vx) * dt; w.vz += (-3.2 * Math.sin(w.az) - 0.22 * w.vz) * dt; w.ax = clamp(w.ax + w.vx * dt, -1.35, 1.35); w.az = clamp(w.az + w.vz * dt, -1.35, 1.35); rope.rotation.set(-w.ax, 0, w.az); }
    // piles
    crunch -= dt; const p = d.z < N.gateZ ? L.pileAt(d.x, d.z) : null; if (p && !d.air && sp > 1) { p.a = Math.max(0.2, p.a - dt * sp * 0.075); const k = Math.exp(-(d.tank ? 0.05 : d.big ? 0.25 : 0.9) * dt); d.vx *= k; d.vz *= k; fx.stones(d.x, d.y + 0.15, d.z, d.vx, d.vz, sp * dt * 26); if (crunch <= 0) { crunch = 0.22; on.stones(clamp(sp / 9, 0.3, 1)); } }
    L.piles.forEach((p, i) => { const s = p.r * (1 + (1 - p.a) * 0.45); heaps[i].scale.set(s, p.h * p.a + 0.05, s); });
  }

  // ---------------------------------------------------------------- every frame
  let tick = 0;
  function update(dt, d, cam, far, fx) {
    uTime.value += dt; stream.offset.y -= dt * 0.35; run(); plants(dt, d, fx);
    if (tick++ % 6) return;
    const x = cam.position.x, z = cam.position.z; let next = null, nd = 1e9;
    for (const ch of chunks) {
      const dx = Math.max(0, Math.abs(ch.cx - x) - CELL / 2), dz = Math.max(0, Math.abs(ch.cz - z) - CELL / 2), q = Math.hypot(dx, dz); ch.group.visible = q < far + 4;
      if (ch.hi) { ch.hi.visible = q < HI; ch.lo.visible = !ch.hi.visible; } for (const m of ch.fine) m.visible = q < MID; for (const m of ch.coarse) m.visible = q >= MID; if (!ch.state && q < far + 14 && q < nd) { nd = q; next = ch; }
    }
    if (next && jobs.length < 3) make(next);
    if (!quarryBuilt && d.z < -88) jobs.push([null, buildQuarry]), quarryBuilt = true;
    const deep = z < 20; sap.visible = woodStuff.visible = rope.visible = deep && z > -190; heaps.forEach((h) => { h.visible = z < -95 && z > -285; }); quarry.visible = z < -60 && z > -300;
  }
  // behind the loading screen: what you can see over the yard's fence
  function preload(x, z, r) { for (const ch of chunks) if (Math.hypot(Math.max(0, Math.abs(ch.cx - x) - CELL / 2), Math.max(0, Math.abs(ch.cz - z) - CELL / 2)) < r) make(ch); while (jobs.length) run(); }
  restore();
  return { geo: G, grain, update, restore, preload, get brush() { return brush; }, get waiting() { return jobs.length; }, chunks, sw, buildNow() { for (const ch of chunks) if (!ch.state) make(ch); while (jobs.length) run(); if (!quarryBuilt) buildQuarry(); } };
}
