// Go-kart test: what the rest of the neighborhood looks like: the second street and the cross streets, the alley and the lot
// (their dirt is a mesh of its own, bent to hood.js's heights), the swimming pool, the shipping containers and the bowl, and
// what stands about in front of the new houses. world.js calls it while it builds, and lends it its tools.
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';
import * as H from './hood.js';

const { CROSS, CW, S2, ALLEY, LOT, BOXES, BOWL, POOL, WIDE, END } = H, C2 = (S2.curbN + S2.curbF) / 2;
// rectangles with holes cut in them
export const cut = (rects, holes) => holes.reduce((L, h) => L.flatMap((r) => { if (h.x1 <= r.x0 || h.x0 >= r.x1 || h.z1 <= r.z0 || h.z0 >= r.z1) return [r]; const o = [], a = Math.max(r.x0, h.x0), b = Math.min(r.x1, h.x1); if (h.x0 > r.x0) o.push({ ...r, x1: h.x0 }); if (h.x1 < r.x1) o.push({ ...r, x0: h.x1 }); if (h.z0 > r.z0) o.push({ x0: a, x1: b, z0: r.z0, z1: h.z0 }); if (h.z1 < r.z1) o.push({ x0: a, x1: b, z0: h.z1, z1: r.z1 }); return o; }), rects);
export const roads = [...CROSS.map((c) => ({ x0: c - CW, x1: c + CW, z0: H.Z0, z1: S2.curbN })), { x0: -WIDE, x1: WIDE, z0: S2.curbN, z1: S2.curbF }];
// the alley between one cross street and the next, and the lot: these have their own ground
const DZ = 5.2, strips = CROSS.slice(0, -1).map((c, i) => ({ x0: c + CW, x1: CROSS[i + 1] - CW, z0: ALLEY.z - DZ, z1: ALLEY.z + DZ }));
export const holes = [...roads, ...strips, LOT];

export function buildHoodView(scene, { R, mat, far, near, canopy, slab, asphalt, concrete, home, prop, soft, bush, treeAt, hedge, fence, box, colours, lowEnd, GREEN, GREENS, specks }) {
  const blocks = [], out = { blocks, water: null }, PPM = lowEnd ? 9 : 14;
  const keep = (m) => { m.geometry.computeBoundingSphere(); scene.add(m); blocks.push(m); return m; };
  // ---------------------------------------------------------------- the streets
  slab(roads, -0.12, asphalt, 6);
  const cuts = [...roads, ...strips.map((s) => ({ ...s, z0: ALLEY.z - 3.4, z1: ALLEY.z + 3.4 }))];
  slab([...cut([{ x0: -WIDE, x1: WIDE, ...S2.walkN }, { x0: -WIDE, x1: WIDE, ...S2.walkF }], roads), ...H.drives, ...H.rowC.map((c) => ({ x0: c - 2.6, x1: c - 1.4, z0: 83, z1: S2.walkN.z0 })), ...H.rowD.map((c) => ({ x0: c - 2.1, x1: c - 0.9, z0: S2.walkF.z1, z1: 119 }))], 0.012, concrete, 1.5);
  // dashed yellow down the middle, on the old street as well, and a white line to stop at
  { const pos = [], col = [], q = (x0, z0, x1, z1, c) => { for (const [x, z] of [[x0, z0], [x1, z1], [x1, z0], [x0, z0], [x0, z1], [x1, z1]]) { pos.push(x, -0.108, z); col.push(...c); } }, Y = [0.78, 0.5, 0.08], W = [0.72, 0.7, 0.64], by = (c, m) => CROSS.some((k) => Math.abs(k - c) < m);
    for (const z of [24.65, C2 - 1.05]) for (let x = -154; x < 154; x += 6) if (!by(x + 1.4, 8)) q(x, z - 0.07, x + 2.8, z + 0.07, Y);
    for (const c of CROSS) { for (let z = 36; z < 92; z += 6) if (Math.abs(z + 1.4 - ALLEY.z) > 5) q(c - 0.07, z, c + 0.07, z + 2.8, Y); q(c - CW + 0.3, 31.2, c - 0.3, 31.6, W); q(c + 0.3, S2.curbN - 1.6, c + CW - 0.3, S2.curbN - 1.2, W); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.receiveShadow = true; scene.add(m); }
  // the curbs, open wherever something crosses them
  const curb = (a, b, at, alongX, gaps) => { let p = a; for (const [g0, g1] of [...gaps.filter(([g0, g1]) => g1 > a && g0 < b).sort((u, v) => u[0] - v[0]), [b, b]]) { for (let s = p; s < g0 - 0.05; s += 22) { const l = Math.min(22, g0 - s), m = s + l / 2; far.box(alongX ? l : 0.22, 0.16, alongX ? 0.22 : l, '#d6cdbd', alongX ? [m, -0.05, at] : [at, -0.05, m]); } p = Math.max(p, g1); } };
  const cx = CROSS.map((c) => [c - CW, c + CW]), dr = (f) => H.drives.filter(f).map((r) => [r.x0 - 0.3, r.x1 + 0.3]);
  curb(-WIDE, WIDE, S2.curbN - 0.12, true, [...cx, ...dr((r) => r.z1 === S2.curbN)]); curb(-WIDE, WIDE, S2.curbF + 0.12, true, dr((r) => r.z0 === S2.curbF));
  for (const c of CROSS) for (const s of [-1, 1]) curb(H.Z0, S2.curbN, c + s * (CW + 0.1), false, [[ALLEY.z - 3.4, ALLEY.z + 3.4]]);
  for (const sx of [-WIDE + 2, WIDE - 2]) for (let z = S2.curbN + 0.8; z < S2.curbF; z += 2.1) { far.box(0.12, 0.9, 1.6, '#f2f0ea', [sx, 0.45, z]); for (let k = 0; k < 3; k++) far.box(0.13, 0.12, 1.62, k % 2 ? '#f2f0ea' : '#e8642a', [sx, 0.25 + k * 0.22, z]); }

  // ---------------------------------------------------------------- dirt that is bent to shape. xs = where it has a corner to keep
  const bumpy = (r, xs, height, paint, step = 0.5) => {
    const X = [], Z = []; for (let x = r.x0; x < r.x1 - 0.01; x += step) X.push(x); X.push(r.x1); for (const x of xs) if (x > r.x0 && x < r.x1) X.push(x); X.sort((a, b) => a - b); for (let z = r.z0; z < r.z1 - 0.01; z += step) Z.push(z); Z.push(r.z1);
    const n = X.length, m = Z.length, pos = new Float32Array(n * m * 3), uv = new Float32Array(n * m * 2), idx = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * n + i, ex = i ? i < n - 1 ? 0 : -0.01 : 0.01; pos.set([X[i], height(X[i] + ex, Math.min(r.z1 - 0.01, Math.max(r.z0 + 0.01, Z[j]))), Z[j]], k * 3); uv.set([(X[i] - r.x0) / (r.x1 - r.x0), 1 - (Z[j] - r.z0) / (r.z1 - r.z0)], k * 2); if (i < n - 1 && j < m - 1) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const w = Math.round((r.x1 - r.x0) * PPM), h = Math.round((r.z1 - r.z0) * PPM), tex = canvasTex(w, h, (c, W, HH) => { c.fillStyle = GREEN; c.fillRect(0, 0, W, HH); specks(c, W, HH, R, Math.round(W * HH / 7), GREENS, PPM / 9); paint(c, (x) => (x - r.x0) * PPM, (z) => (z - r.z0) * PPM, W, HH); }); tex.anisotropy = 4;
    const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex })); o.receiveShadow = true; o.castShadow = true; return keep(o);
  };
  const soil = (c, X, Z, x0, x1, z0, z1) => {                                // a patch of bare dirt with a ragged edge, then its grain
    c.fillStyle = 'rgba(110,86,46,.5)'; for (let x = x0; x < x1; x += 0.7) for (const [z, s] of [[z0, -1], [z1, 1]]) { c.beginPath(); c.ellipse(X(x), Z(z + s * R() * 0.35), PPM * (0.5 + R() * 0.5), PPM * (0.25 + R() * 0.35), 0, 0, 7); c.fill(); }
    c.fillStyle = '#8f7352'; c.fillRect(X(x0), Z(z0), (x1 - x0) * PPM, (z1 - z0) * PPM); for (let i = 0; i < (x1 - x0) * (z1 - z0) * 0.7; i++) { c.fillStyle = i % 2 ? 'rgba(180,142,96,.15)' : 'rgba(80,54,30,.13)'; c.beginPath(); c.ellipse(X(x0 + R() * (x1 - x0)), Z(z0 + R() * (z1 - z0)), PPM * (0.3 + R()), PPM * (0.2 + R() * 0.5), R() * 3, 0, 7); c.fill(); }
    for (let i = 0; i < (x1 - x0) * (z1 - z0) * 16; i++) { c.fillStyle = ['#7e6243', '#a08463', '#705638', '#ab8f6d'][i % 4]; c.fillRect(X(x0 + R() * (x1 - x0)), Z(z0 + R() * (z1 - z0)), PPM / 9 * (0.6 + R()), PPM / 9 * (0.6 + R())); }
  };
  const ruts = (c, X, Z, x0, x1, z) => { c.lineWidth = PPM * 0.2; for (const o of [-1.1, -0.55, 0.5, 1.15]) { c.strokeStyle = 'rgba(85,55,30,.4)'; c.beginPath(); for (let x = x0; x <= x1; x += 1.5) c.lineTo(X(x), Z(z + o + Math.sin(x * 0.21 + o * 5) * 0.22)); c.stroke(); } };
  // what is painted at a lip: a row of white and orange, so you see it coming
  const lip = (c, X, Z, x, z, hw) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? 'rgba(242,240,234,.9)' : 'rgba(232,100,42,.92)'; c.fillRect(X(x) - PPM * 0.22, Z(z - hw + k * hw / 4), PPM * 0.44, PPM * hw / 4); } };
  const edges = (J) => (J.g ? [J.g + J.up, J.g + 0.01, J.g, J.g - J.drop * 0.3, J.g - J.drop * 0.6, J.g - J.drop] : J.n ? [] : [J.t, J.t + J.up]).flatMap((u) => [J.x - u, J.x + u]);
  for (const s of strips) bumpy(s, [...H.jumps.flatMap(edges), POOL.x - POOL.hx, POOL.x + POOL.hx], H.heightH, (c, X, Z) => {
    soil(c, X, Z, s.x0, s.x1, ALLEY.z - ALLEY.hw, ALLEY.z + ALLEY.hw); ruts(c, X, Z, s.x0, s.x1, ALLEY.z);
    for (const J of H.jumps) if (!J.n && J.x + 12 > s.x0 && J.x - 12 < s.x1) for (const q of [-1, 1]) lip(c, X, Z, J.x + q * ((J.g || J.t) + 0.3), ALLEY.z, ALLEY.hw);
    if (POOL.x > s.x0 && POOL.x < s.x1) { c.fillStyle = '#d8cfbf'; c.fillRect(X(POOL.x - POOL.hx - 0.25), Z(POOL.z - POOL.hz - 0.55), (POOL.hx * 2 + 0.5) * PPM, (POOL.hz * 2 + 1.1) * PPM); c.fillStyle = '#7cc4d6'; c.fillRect(X(POOL.x - POOL.hx + 0.1), Z(POOL.z - POOL.hz + 0.1), (POOL.hx * 2 - 0.2) * PPM, (POOL.hz * 2 - 0.2) * PPM); }
  });
  { // the pool's water: light wobbling on the bottom of it
    const t = canvasTex(256, 256, (c) => { c.fillStyle = '#4fb6d2'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(215,250,255,.55)'; for (let i = 0; i < 46; i++) { c.lineWidth = 1 + R() * 2.4; const x = R() * 256, y = R() * 256; c.beginPath(); c.ellipse(x, y, 10 + R() * 22, 7 + R() * 14, R() * 3, 0, 7); c.stroke(); } }, { repeat: [2, 2] });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(POOL.hx * 2 - 0.1, POOL.hz * 2 - 0.1), new THREE.MeshLambertMaterial({ map: t, transparent: true, opacity: 0.8, emissive: '#1d5d70', emissiveIntensity: 0.5 })); m.rotation.x = -Math.PI / 2; m.position.set(POOL.x, -0.13, POOL.z); m.receiveShadow = true; keep(m); out.water = t;
    for (const s of [-0.3, 0.3]) near.tube([[POOL.x + s, -0.4, POOL.z - POOL.hz + 0.35], [POOL.x + s, 0.7, POOL.z - POOL.hz + 0.1], [POOL.x + s, 0.75, POOL.z - POOL.hz - 0.35], [POOL.x + s, 0, POOL.z - POOL.hz - 0.45]], 0.03, '#d7dcdf', false, 14, 6);
  }
  // ---------------------------------------------------------------- the lot
  const deck = (x, z) => Math.abs(z - BOXES.z) <= BOXES.hw + 0.3 && x > BOXES.a[0] - BOXES.ramp - 0.5 && x < BOXES.b[1] + BOXES.ramp + 0.5;
  bumpy(LOT, H.lotJumps.flatMap(edges), (x, z) => (deck(x, z) ? 0 : H.heightH(x, z)), (c, X, Z) => {
    soil(c, X, Z, LOT.x0 + 0.8, LOT.x1 - 0.8, LOT.z0 + 0.8, LOT.z1 - 0.8); for (let i = 0; i < 900; i++) { c.fillStyle = GREENS[i % GREENS.length]; const x = LOT.x0 + R() * (LOT.x1 - LOT.x0), z = LOT.z0 + R() * (LOT.z1 - LOT.z0); if (Math.sin(x * 0.4) + Math.sin(z * 0.5 + 1) < 0.5) continue; c.beginPath(); c.ellipse(X(x), Z(z), PPM * (0.1 + R() * 0.3), PPM * (0.08 + R() * 0.2), R() * 3, 0, 7); c.fill(); }
    for (const z of [BOXES.z, 129]) ruts(c, X, Z, LOT.x0 + 2, LOT.x1 - 24, z); for (const J of H.lotJumps) for (const q of [-1, 1]) lip(c, X, Z, J.x + q * ((J.g || J.t) + 0.3), J.z, J.hw);
    // the bowl: old concrete, cracked, and somebody has been at it with a spray can
    const bx = X(BOWL.x), bz = Z(BOWL.z), r = (BOWL.r + 0.5) * PPM; c.fillStyle = '#b9b0a2'; c.beginPath(); c.arc(bx, bz, r, 0, 7); c.fill(); c.save(); c.clip(); for (let i = 0; i < 2600; i++) { c.fillStyle = ['#aaa193', '#c8bfb0', '#9f978a'][i % 3]; c.fillRect(bx + (R() - 0.5) * 2 * r, bz + (R() - 0.5) * 2 * r, 2, 2); }
    c.strokeStyle = 'rgba(60,54,48,.5)'; c.lineWidth = 1.5; for (let i = 0; i < 9; i++) { let a = R() * 6.28, q = r; c.beginPath(); while (q > r * 0.25) { c.lineTo(bx + Math.cos(a) * q, bz + Math.sin(a) * q); a += (R() - 0.5) * 0.3; q -= PPM * (0.6 + R()); } c.stroke(); }
    for (const q of [0.62, 0.8]) { c.strokeStyle = 'rgba(80,60,44,.28)'; c.lineWidth = PPM * 0.35; c.beginPath(); c.arc(bx, bz, r * q, 0.4 + q, 5.6); c.stroke(); }
    c.translate(bx, bz); c.rotate(-0.35); c.font = `900 ${PPM * 3.1}px Impact, "Arial Black", sans-serif`; c.textAlign = 'center'; c.lineWidth = PPM * 0.3; c.strokeStyle = '#22315e'; c.fillStyle = '#f2609a'; c.strokeText('DRINK', 0, -PPM * 0.2); c.fillText('DRINK', 0, -PPM * 0.2); c.fillStyle = '#f0c02c'; c.strokeText('AGAIN', 0, PPM * 3.2); c.fillText('AGAIN', 0, PPM * 3.2); c.restore();
    c.strokeStyle = '#6f8ea8'; c.lineWidth = PPM * 0.28; c.beginPath(); c.arc(bx, bz, BOWL.r * PPM, 0, 7); c.stroke();
  }, 0.6);
  // the containers: ribbed sides, doors on the ends, plywood on the roof; and the ramps up to them, nailed together out of planks
  { const P = new Parts(), B = BOXES, W = B.hw * 2; for (const [[a, b], c, c2] of [[B.a, '#2f6f9c', '#285f86'], [B.b, '#c2552d', '#a84826']]) { const m = (a + b) / 2, l = b - a; P.box(l, B.h - 0.06, W, c, [m, B.h / 2 - 0.03, B.z]); for (let x = a + 0.3; x < b - 0.1; x += 0.42) for (const s of [-1, 1]) P.box(0.2, B.h - 0.4, 0.06, c2, [x, B.h / 2, B.z + s * (B.hw + 0.02)]); for (const s of [-1, 1]) P.box(l + 0.04, 0.16, 0.12, c2, [m, 0.1, B.z + s * B.hw]); const e = a === B.a[0] ? b + 0.03 : a - 0.03; for (const s of [-1.2, -0.2, 0.2, 1.2]) P.cyl(0.03, 0.03, B.h - 0.3, '#d9d6cf', [e, B.h / 2, B.z + s], 6); }
    const ramp = (x0, x1, h, base) => { const n = Math.max(5, Math.round(Math.abs(x1 - x0) / 0.45)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, ya = base + h(a), yb = base + h(b), l = Math.hypot(b - a, yb - ya); P.box(l * 0.94, 0.07, W, ['#b8915c', '#a9834f', '#c39d68'][i % 3], [(a + b) / 2, (ya + yb) / 2 - 0.03, B.z, 0, 0, Math.atan2(yb - ya, b - a)]); if (i % 3 === 1) for (const s of [-1, 0, 1]) P.box(0.12, Math.max(0.05, (ya + yb) / 2 - base - 0.05), 0.12, '#7d5d3d', [(a + b) / 2, base + ((ya + yb) / 2 - base) / 2 - 0.03, B.z + s * (B.hw - 0.15)]); } };
    const y = (x) => H.heightH(x, B.z), mid = (B.a[1] + B.b[0]) / 2; ramp(B.a[0] - B.ramp, B.a[0] - 0.02, y, 0); ramp(B.b[1] + B.ramp, B.b[1] + 0.02, y, 0); for (const s of [-1, 1]) { const g = B.b[0] - mid; ramp(mid + s * (g + B.kl), mid + s * (g + 0.02), (x) => y(x) - B.h, B.h); } for (const s of [-1, 1]) for (let k = 0; k < 8; k++) P.box(0.1, 0.09, W / 8, k % 2 ? '#f2f0ea' : '#e8642a', [mid + s * (B.b[0] - mid + 0.03), y(mid + s * (B.b[0] - mid + 0.05)) - 0.02, B.z - B.hw + (k + 0.5) * W / 8]);
    keep(P.mesh(mat)); }

  // ---------------------------------------------------------------- the houses, and what is out in front of them
  H.rowC.forEach((c, i) => {
    const [wall, roof] = colours[(i + 5) % colours.length]; home({ x0: c - 6.5, x1: c + 6.5, z0: 74, z1: 83, wall, H: 2.8, roof, side: 1, door: c - 2, windows: [c - 4.6, c + 0.4], garage: c + 4.2 });
    prop('mailbox', c + 1.6, 95.55, 0); prop('can', c + 6.9, 95.6, R() * 6); if (i % 2) prop('can', c + 7.75, 95.62, R() * 6);
    if (i % 3 === 0) { prop('gnome', c - 3.5, 88.5 + R() * 2, R() * 6); prop('gnome', c + 0.4, 88 + R() * 2, R() * 6); } else if (i % 3 === 1) { prop('flamingo', c - 4, 89 + R(), R() * 6); prop('flamingo', c - 3.3, 89.7 + R(), R() * 6); } soft('bush', c - 5, 83.7, (P) => { bush(P, c - 5, 83.7, 0.62, i % 2 > 0, R); box(c - 5, 83.7, 0.5, 0.45, 0, 'bush'); });
  });
  H.rowD.forEach((c, i) => {
    const [wall, roof] = colours[(i + 2) % colours.length]; home({ x0: c - 6.5, x1: c + 6.5, z0: 119, z1: 128, wall, H: 2.8, roof, side: -1, door: c - 1.5, windows: [c - 4.6, c + 0.8], garage: c + 4.2 });
    prop('mailbox', c + 1.4, 105.6, Math.PI); prop('can', c + 6.9, 105.65, R() * 6); if (i % 2 === 0) prop('can', c + 7.7, 105.6, R() * 6); if (i % 2) prop('gnome', c - 3, 112 + R() * 3, R() * 6); else { prop('flamingo', c - 4, 112, R() * 6); prop('flamingo', c - 3.3, 112.8, R() * 6); } soft('bush', c - 5, 118.3, (P) => { bush(P, c - 5, 118.3, 0.62, i % 2 > 0, R); box(c - 5, 118.3, 0.5, 0.45, 0, 'bush'); });
  });
  // the back fences along the alley (through them is a way in, like everywhere), and some life in the yards
  for (const c of H.rowC) fence(near, c - 6, 71.6, c + 6, 71.6, R); for (const c of [-98, -10, 70, 114]) fence(near, c - 3.6, 56.4, c + 3.6, 56.4, R);
  for (const [x, z, a] of [[-9.6, 58.4, 0.3], [-2.4, 58.3, -0.4], [-12.2, 63, 1.6], [66, 57, 2.8], [-72, 57.6, 3]]) prop('chair', x, z, a); prop('ball', 48, 70.2, 0); prop('ball', -94, 57, 0);
  hedge(-WIDE, END, WIDE, END + 2); hedge(-WIDE - 1.6, 44.7, -WIDE, S2.curbN - 1); hedge(WIDE, 44.7, WIDE + 1.6, S2.curbN - 1); hedge(-WIDE - 1.6, S2.curbF + 1, -WIDE, END); hedge(WIDE, S2.curbF + 1, WIDE + 1.6, END); for (const s of [-1, 1]) box(s * (WIDE - 1.4), C2, 0.6, 6, 0, 'wood');
  for (let x = -152; x <= 152; x += 19) { const free = (q, far1) => !H.onCross(q, 3) && !H.drives.some((r) => (far1 ? r.z0 === S2.curbF : r.z1 === S2.curbN) && q > r.x0 - 2 && q < r.x1 + 2); if (free(x)) treeAt(near, canopy, x, 95.45, 0.85 + R() * 0.3); if (free(x + 8, true)) treeAt(far, canopy, x + 8, 105.55, 0.85 + R() * 0.3); }
  for (const [x, z] of [[-107, 70.6], [-64, 57.4], [-21, 70.4], [80, 57.3], [104, 70.7], [22, 117], [24, 131], [34, 122], [44, 133], [142, 116], [146, 130], [-88, 133], [-52, 124], [-148, 80], [-150, 56], [154, 78], [-146, 124]]) treeAt(near, canopy, x, z, 0.95 + R() * 0.4);
  return out;
}
