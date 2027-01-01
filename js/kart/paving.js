// Go-kart test: draws every road and street there is, from the lines in roads.js. The rule here is that nothing lies on top of anything: a junction
// is one piece (the bit of the bigger road, and the mouth of each smaller one, cut to fit), the roads begin where it ends, and they share the
// very same points there. The tarmac's picture is pinned to the ground and not to the road, so it runs on from one piece into the next without a
// seam and is never stretched. On top of that, a finger's breadth up: the paint, which stops before every junction, and a soft edge of
// dust where a county road meets the grass. In the neighborhood there are curbs instead, and round corners for the lawn and the sidewalks.
// A piece = { x0, z0, x1, z1, home, make }: world.js puts up the ones at home at once, countyview.js the rest as you come near.
import * as THREE from 'three';
import { soak } from './soak.js';
import { canvasTex, rng } from './mesh.js';
import { along, ways, way, mouths } from './roads.js';
import * as ST from './streets.js';
import { ramps } from './hood.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TILE = { road: 14, gravel: 5, dirt: 5 }, WHITE = [0.86, 0.84, 0.78], YELLOW = [0.86, 0.6, 0.1], HOLE = 0.42;
const R = rng(88), wob = (s, k = 0) => Math.sin(s * 0.53 + k) * 0.5 + Math.sin(s * 1.37 + k * 2.3) * 0.3 + Math.sin(s * 3.1 + k * 5) * 0.2;

// a mesh out of loose triangles: position, its place on the tile, and a colour
class Bits {
  constructor(tile = 1, n = 3) { this.P = []; this.U = []; this.C = []; this.N = []; this.t = tile; this.n = n; }
  v(x, y, z, c = null, n = null) { this.P.push(x, y, z); this.U.push(x / this.t, -z / this.t); if (this.n) this.C.push(...(c || [1, 1, 1, 1].slice(0, this.n))); this.N.push(...(n || [0, 1, 0])); }
  // a, b, c, d go round it, seen from above, either way about
  tri(a, b, c) { const k = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (Math.abs(k) < 1e-7) return; for (const q of k > 0 ? [a, b, c] : [a, c, b]) this.v(...q); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  mesh(mat, order = 0) { if (!this.P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); if (this.n) g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, this.n)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = order; return m; }
}

export function buildPaving({ heightAt, phone }) {
  // ---------------------------------------------------------------- what it is made of
  const bits = (g, W, H, n, cols, s) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(R() * W, R() * H, s * (0.5 + R()), s * (0.5 + R())); } }, Z = phone ? 512 : 1024;
  // (everything that crosses the edge of the tile is drawn again on the other side)
  const wrap = (g, W, H, f) => { for (const x of [-W, 0, W]) for (const y of [-H, 0, H]) { g.save(); g.translate(x, y); f(); g.restore(); } };
  const tarT = canvasTex(Z, Z, (g, W, H) => {
    g.fillStyle = '#54565b'; g.fillRect(0, 0, W, H); const k = Z / 1024; for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * H, r = (60 + R() * 170) * k, a = R() < 0.5 ? '20,20,24' : '120,120,122'; wrap(g, W, H, () => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${a},.11)`); q.addColorStop(1, `rgba(${a},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }); }
    bits(g, W, H, phone ? 9000 : 26000, ['#494b51', '#606369', '#6a6c72', '#43454a'], 2);
    // a few cracks (the old repairs are put down one by one: they would show that it is a tile)
    for (let i = 0; i < 4; i++) { const l = [[R() * W, R() * H]]; let a = R() * 6.28; for (let q = 0; q < 9; q++) { a += (R() - 0.5) * 1.3; const e = l[l.length - 1]; l.push([e[0] + Math.cos(a) * 34 * k, e[1] + Math.sin(a) * 34 * k]); } wrap(g, W, H, () => { g.strokeStyle = 'rgba(24,23,25,.42)'; g.lineWidth = 2.2 * k; g.lineJoin = 'round'; g.beginPath(); for (const [x, y] of l) g.lineTo(x, y); g.stroke(); }); }
  }, { repeat: [1, 1] });
  const grain = (c, cols, n, s) => canvasTex(256, 256, (g, W, H) => { g.fillStyle = c; g.fillRect(0, 0, W, H); bits(g, W, H, n, cols, s); }, { repeat: [1, 1] });
  const T = { road: tarT, gravel: grain('#a49a86', ['#8d836f', '#bdb39d', '#d0c7b2', '#7b725f'], 2600, 3), dirt: grain('#ab8558', ['#96714a', '#bf9a6c', '#8a663f', '#9c7a50'], 1500, 3), verge: grain('#93895f', ['#83794f', '#a89e74', '#7a7048', '#b3a880'], 1800, 3) };
  const lam = (map, f, o = {}) => soak(new THREE.MeshLambertMaterial({ map, vertexColors: true, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f * 2, ...o }));
  const M = { road: lam(T.road, -1), gravel: lam(T.gravel, -1), dirt: lam(T.dirt, -1), soft: Object.fromEntries(['verge', 'gravel', 'dirt'].map((k) => [k, lam(T[k], -2, { transparent: true, depthWrite: false })])), paint: lam(null, -3, { transparent: true, depthWrite: false }) };
  const curbM = soak(new THREE.MeshLambertMaterial({ vertexColors: true }), 1, 0.8);

  // ---------------------------------------------------------------- the shapes
  // how high a way's surface is at a point of it
  // (what is laid over the land: the land is drawn in two-metre steps, so go over the straight line between them, or bits of grass come up through it)
  const over = (x, z) => { const h = heightAt(x, z); return Math.max(h, (heightAt(x - 1, z) + heightAt(x + 1, z)) / 2, (heightAt(x, z - 1) + heightAt(x, z + 1)) / 2) + 0.035; };
  const yOf = (W, q) => (q.y === null ? over(q.x, q.z) : q.y);
  const slope = (W, s) => { if (W.drape) return null; const a = along(W, Math.max(0, s - 1)), b = along(W, Math.min(W.l, s + 1)), g = (b.y - a.y) / Math.max(0.5, b.s - a.s), l = Math.hypot(g, 1); return [-g * a.tx / l, 1 / l, -g * a.tz / l]; };
  const RUT = [[-1, 1], [-0.64, 0.98], [-0.4, 0.74], [-0.15, 0.98], [0.15, 0.98], [0.4, 0.74], [0.64, 0.98], [1, 1]], FLAT = [[-1, 1], [-0.5, 1], [0, 1], [0.5, 1], [1, 1]];
  // a way's surface over the steps ss
  function ribbon(B, W, ss) {
    const across = W.kind === 'road' ? FLAT : RUT; let was = null; for (const s of ss) {
      const c = along(W, s), n = slope(W, s), ends = Math.min(...W.shut.map((q) => (q.own ? Math.min(Math.abs(s - q.s0), Math.abs(s - q.s1)) : 99)), 99), fade = W.kind === 'road' ? 0 : sst(0, 5, ends);
      const row = across.map(([k, v]) => { const x = c.x - c.tz * k * c.w, z = c.z + c.tx * k * c.w, h = 1 - (1 - v) * fade; return [x, c.y === null ? over(c.x - c.tz * k * c.w * 0.985, c.z + c.tx * k * c.w * 0.985) : c.y, z, [h, h * (1 - (1 - v) * 0.12), h * (1 - (1 - v) * 0.3)], n]; });
      if (was) for (let i = 0; i + 1 < row.length; i++) B.quad(was[i], was[i + 1], row[i + 1], row[i]); was = row;
    }
  }
  const level = (J, q) => { if (q.y !== null) return q.y; const m = along(J.M, J.S), a = Math.max(0, Math.hypot(q.x - m.x, q.z - m.z) - m.w), t = clamp(a / Math.max(1, J.cut - m.w)); if (J.street) return m.y + (0.035 - m.y) * t; if (J.M.drape) return over(q.x, q.z); const e = clamp(a / 0.8); return m.y * (1 - e) + (over(q.x, q.z) + 0.015 * (1 - t)) * e; };
  function patch(B, J) { const P = J.poly, idx = THREE.ShapeUtils.triangulateShape(P.map((q) => new THREE.Vector2(q.x, q.z)), []), V = P.map((q) => [q.x, level(J, q), q.z]); const at = (x, z) => [x, level(J, { x, z, y: null }), z], long = (a, b) => (a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2 > 2.6, mid = (a, b) => at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
    // (one that goes up over the land is cut up fine enough to follow it)
    const lay = (a, b, c, n = 0) => { if (!J.m.drape || n > 6) return B.tri(a, b, c); const l = [[a, b, c], [b, c, a], [c, a, b]], k = l.map(([p, q]) => long(p, q)), m = k.filter(Boolean).length; if (!m) return B.tri(a, b, c); if (m === 3) { const p = mid(a, b), q = mid(b, c), r = mid(c, a); lay(a, p, r, n + 1); lay(p, b, q, n + 1); lay(r, q, c, n + 1); lay(p, q, r, n + 1); return; } if (m === 1) { const [p, q, r] = l[k.indexOf(true)], h = mid(p, q); lay(p, h, r, n + 1); lay(h, q, r, n + 1); return; } const [p, q, r] = l[(k.indexOf(false) + 1) % 3], h = mid(p, q), i = mid(q, r); lay(h, q, i, n + 1); lay(p, h, i, n + 1); lay(p, i, r, n + 1); };
    for (const [a, b, c] of idx) lay(V[a], V[b], V[c]); }
  // steps from a to b, no more than d apart, with others that have to be among them
  const steps = (a, b, d, more = []) => { const l = [a, ...more.filter((s) => s > a + 0.02 && s < b - 0.02), b].sort((p, q) => p - q), o = []; for (let i = 0; i + 1 < l.length; i++) { const n = Math.max(1, Math.ceil((l[i + 1] - l[i]) / d)); for (let k = 0; k < n; k++) o.push(l[i] + (l[i + 1] - l[i]) * k / n); } o.push(b); return o.filter((s, i) => !i || s - o[i - 1] > 0.015); };
  // the points of an edge: where, how high, and which way is out
  const rim = (W, side, a, b) => steps(a, b, 1.6).map((s) => { const q = along(W, s, side); return { x: q.x, z: q.z, y: yOf(W, q), nx: -q.tz * side, nz: q.tx * side, s }; });
  const cornerOf = (J, k) => { let s = 0; return J.corners[k].arc.map((q, i, l) => { if (i) s += Math.hypot(q.x - l[i - 1].x, q.z - l[i - 1].z); return { x: q.x, z: q.z, y: level(J, q), nx: q.nx, nz: q.nz, s }; }); };

  // the soft edge along a rim. (n: other things' dust, over the seam between tarmac and gravel, uses it too)
  function dust(B, E, kind) {
    const prof = kind === 'verge' ? [[-0.55, 0], [-0.05, 0.72], [0.3, 0.95], [1.35, 0]] : [[-0.12, 0], [0, 1], [0.35, 0.8], [1.05, 0]]; let was = null; for (const q of E) {
      const w = wob(q.s, q.x * 0.1), row = prof.map(([o, a], i) => { const u = o + (i === 3 ? w * 0.5 : i === 2 ? w * 0.16 : i === 0 ? w * 0.18 : 0), x = q.x + q.nx * u, z = q.z + q.nz * u, y = u <= 0.02 ? q.y : Math.max(heightAt(x, z), q.y - 0.09 * clamp(u / 1.2)); return [x, y + 0.007, z, [1, 1, 1, a * (0.86 + 0.14 * w)]]; });
      if (was) for (let i = 0; i < 3; i++) B.quad(was[i], was[i + 1], row[i + 1], row[i]); was = row; }
  }
  // paint: from offset a to offset b (metres in from the rim)
  function stripe(B, E, a, b, c, al = 0.82) { let was = null; for (const q of E) { const f = al * (0.88 + 0.12 * wob(q.s * 2.3, 1)), row = [a, b].map((o) => [q.x - q.nx * o, q.y + 0.011, q.z - q.nz * o, [...c, f]]); if (was) B.quad(was[0], was[1], row[1], row[0]); was = row; } }
  const flat = (B, W, s0, s1, a, b, c, al = 0.85) => { let was = null; for (const s of steps(s0, s1, 2)) { const row = [a, b].map((o) => { const q = along(W, s, 0, o); return [q.x, yOf(W, q) + 0.011, q.z, [...c, al]]; }); if (was) B.quad(was[0], was[1], row[1], row[0]); was = row; } };
  // a curb: its face, its top, and the bit of its back you can see. gaps = [[s0, s1], ...] where it goes down for a driveway
  function curb(P, E, gaps = []) {
    const G = 0.35, cut = (s) => { let k = 1; for (const [a, b] of gaps) k = Math.min(k, s > a && s < b ? 0 : clamp(Math.max(a - s, s - b) / G)); return k; }, S = []; for (const [a, b] of gaps) S.push(a - G, a, b, b + G); const at = (s) => { let i = 1; while (i < E.length - 1 && E[i].s < s) i++; const p = E[i - 1], q = E[i], t = clamp((s - p.s) / (q.s - p.s || 1)), L = (k) => p[k] + (q[k] - p[k]) * t; return { x: L('x'), z: L('z'), y: L('y'), nx: L('nx'), nz: L('nz'), s }; };
    const l = [...E, ...S.filter((s) => s > E[0].s && s < E[E.length - 1].s).map(at)].sort((p, q) => p.s - q.s); let was = null; for (const q of l) {
      const k = cut(q.s), top = Math.max(q.y + 0.004, 0) * 0 + (q.y > -0.05 ? q.y + 0.05 : 0.032) * k + (q.y + 0.005) * (1 - k), v = 0.92 + 0.08 * Math.sin(q.s * 7), c = [0.66 * v, 0.61 * v, 0.53 * v], d = c.map((o) => o * 0.8), f = [-q.nx, 0.2, -q.nz], X = (o) => [q.x + q.nx * o, q.z + q.nz * o], [a0, a1] = X(-0.015), [b0, b1] = X(-0.006), [e0, e1] = X(0.23);
      const row = [[a0, q.y - 0.03, a1, d, f], [b0, top - 0.012, b1, d, f], [b0, top, b1, c], [e0, top, e1, c], [e0, -0.06, e1, d, [q.nx, 0.2, q.nz]]].map((o) => (o[4] ? o : [...o, [0, 1, 0]])); if (was && !(k === 0 && was.k === 0)) for (const i of [0, 2, 3]) { const [p0, p1, r0, r1] = [was[i], was[i + 1], row[i], row[i + 1]]; for (const t of [[p0, p1, r1], [p0, r1, r0]]) { const ok = side(t, t[0][4]); for (const o of ok ? t : [t[0], t[2], t[1]]) P.v(...o); } }
      // (where it dips, for a driveway, you could see in under the edge of the lawn: there is a board behind it)
      const [h0, h1] = X(0.1), low = [h0, -0.3, h1, d, f], high = [h0, -0.003, h1, d, f]; if (was && (k < 1 || was.k < 1)) for (const t of [[was.low, was.high, high], [was.low, high, low]]) for (const o of side(t, f) ? t : [t[0], t[2], t[1]]) P.v(...o); was = Object.assign(row, { k, low, high }); }
  }
  // does it face the way of n?
  const side = ([a, b, c], n) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; return (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0; };

  // ---------------------------------------------------------------- where the curbs go down: driveways, and the dirt alley
  const sAt = (W, x) => { let b = null, m = 1e9; for (const q of W.p) if (q.z > 0 && q.z < ST.END && Math.abs(q.x) < 158) { const l = Math.abs(q.x - x); if (l < m) { m = l; b = q; } } return b.s + (x - b.x) * Math.sign(b.tx); };
  const gapsOf = (W, side) => { if (W.street) { const i = +W.name.slice(5), east = side < 0; return (i === 0 && !east) || (i === 3 && east) ? [] : [[ST.ALLEY - ST.Z1 - 3.4, ST.ALLEY - ST.Z1 + 3.4]]; } const back = W.name === 'back', q = back ? { '-1': ST.N2, 1: ST.S2 } : { '-1': ST.N1, 1: ST.S1 }; return ramps.filter((r) => Math.abs(r.z - q[side]) < 0.1).map((r) => [sAt(W, r.x0 - 0.3), sAt(W, r.x1 + 0.3)]); };

  // ---------------------------------------------------------------- cutting it all into pieces
  const pieces = [], paved = (W) => W.kind === 'road', homeAt = (W, s) => { const q = along(W, s); return W.street || (Math.abs(q.x) < 160.3 && q.z > 0 && q.z < ST.END); };
  // the stop line of a small road: how far along it, from the junction
  for (const J of mouths) { const m = along(J.M, J.S), u0 = J.street ? 2.4 : 1.5; let u = 0; for (; u < J.cut + 6; u += 0.1) { const q = along(J.m, J.end ? J.m.l - u : u), o = Math.abs(-(q.x - m.x) * m.tz + (q.z - m.z) * m.tx); if (o > m.w + u0) break; } J.stop = u; }
  const free = (W) => W.shut.map((q) => [q.s0, q.s1]).sort((a, b) => a[0] - b[0]).reduce((o, r) => { const e = o[o.length - 1]; if (e && r[0] < e[1] + 1.5) e[1] = Math.max(e[1], r[1]); else o.push([...r]); return o; }, []);
  // the open stretches of one side between a and b
  const open = (W, side, a, b) => { let l = [[a, b]]; for (const q of W.shut) { if (!q.own && q.J.side !== side) continue; const [s0, s1] = q.own ? (q.s0 < 0 ? [-1, side < 0 ? q.a : q.b] : [side < 0 ? q.a : q.b, W.l + 1]) : [q.s0, q.s1]; l = l.flatMap(([p, r]) => (s1 <= p || s0 >= r ? [[p, r]] : [[p, Math.max(p, s0)], [Math.min(r, s1), r]]).filter(([x, y]) => y - x > 0.05)); } return l; };
  function dress(o, W, a, b) {                                   // paint, dust and curbs along [a, b] of a way
    const lines = [], home = homeAt(W, (a + b) / 2); if (paved(W)) for (let s = a + 4 + R() * 20; s < b - 4; s += 9 + R() * 34) mend(o.paint, W, s);
    for (const side of [-1, 1]) for (const [p, r] of open(W, side, a, b)) { const E = rim(W, side, p, r); if (paved(W)) stripe(o.paint, E, HOLE - 0.065, HOLE + 0.065, WHITE); if (home) curb(o.curb, E, gapsOf(W, side)); else if (!W.own) for (const e of bare(E)) dust(paved(W) ? o.verge : o[W.kind === 'gravel' ? 'dustG' : 'dustD'], e, paved(W) ? 'verge' : 'x'); }
    if (paved(W)) { const no = W.shut.map((q) => (q.own ? (q.s0 < 0 ? [-1, q.J.stop + 1.3] : [W.l - q.J.stop - 1.3, W.l + 1]) : [q.s0 - 0.8, q.s1 + 0.8])).concat(W.street ? [[ST.ALLEY - ST.Z1 - 4.4, ST.ALLEY - ST.Z1 + 4.4]] : []); for (let s = Math.floor(a / 6) * 6; s < b; s += 6) { const p = Math.max(a, s), r = Math.min(b, s + 3); if (r - p > 0.2 && !no.some(([x, y]) => r > x && p < y)) lines.push([p, r]); } for (const [p, r] of lines) flat(o.paint, W, p, r, -0.07, 0.07, YELLOW); }
  }
  // an old repair: a hole somebody filled by hand, darker than the road, with an uneven edge and a line of tar poured along it
  function mend(B, W, s) { const w = 0.7 + R() * 1.6, l = 0.8 + R() * 2.4, a = (R() - 0.5) * 0.12, o = (R() - 0.5) * 2 * (along(W, s).w - 2.4 - w), c = along(W, s, 0, o), P = (k, u, v) => { const x = u * Math.cos(a) - v * Math.sin(a), z = u * Math.sin(a) + v * Math.cos(a), q = along(W, clamp(s + x, 0.1, W.l - 0.1), 0, o + z); return [q.x, yOf(W, q) + 0.006, q.z, [...k]]; }; void c; const thick = 0.3 + R() * 0.16, rag = (i) => { const q = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return q - Math.floor(q); }, n = 36, rim = [];
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), q = Math.sin(t), f = 1 / (Math.abs(c) ** 9 + Math.abs(q) ** 9) ** (1 / 9), b = (rag(i) - 0.5) * 0.11 + 0.05 * Math.sin(i * 1.7 + s); rim.push([c * f * l + Math.sign(c) * b, q * f * w + Math.sign(q) * (rag(i + 40) - 0.5) * 0.12, 0.026 + rag(i + 80) * 0.034]); }
    const tar = [0.03, 0.03, 0.034], ring = (k, dy = 0, al = thick) => rim.map(([u, v]) => { const p = P([...tar, al * (0.86 + rag(u * 3) * 0.14)], u * k, v * k); p[1] += dy; return p; }), a1 = ring(0.5), a2 = ring(1), mid2 = P([...tar, thick * 0.9], 0, 0), line = (d) => rim.map(([u, v, b]) => { const q = Math.hypot(u, v) || 1, p = P([0.012, 0.012, 0.014, 0.66 + rag(u * 5) * 0.2], u + u / q * b * d, v + v / q * b * d); p[1] += 0.002; return p; }), i1 = line(-1), i2 = line(1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; B.tri(mid2, a1[i], a1[j]); B.quad(a1[i], a2[i], a2[j], a1[j]); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; B.quad(i1[i], i2[i], i2[j], i1[j]); } }
  const box = (P, pad = 2) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of P) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); } return { x0: x0 - pad, x1: x1 + pad, z0: z0 - pad, z1: z1 + pad }; };
  const sets = () => ({ top: { road: new Bits(TILE.road), gravel: new Bits(TILE.gravel), dirt: new Bits(TILE.dirt) }, paint: new Bits(1, 4), verge: new Bits(4, 4), dustG: new Bits(TILE.gravel, 4), dustD: new Bits(TILE.dirt, 4), curb: new Bits(1) });
  const meshes = (o) => [o.top.road.mesh(M.road), o.top.gravel.mesh(M.gravel), o.top.dirt.mesh(M.dirt), o.verge.mesh(M.soft.verge, 1), o.dustG.mesh(M.soft.gravel, 1), o.dustD.mesh(M.soft.dirt, 1), o.paint.mesh(M.paint, 2), o.curb.mesh(curbM)].filter(Boolean);
  // where something of somebody's comes right up to the road there is no grass, and no dust: the SOGGY BUN's way out, and the bakery
  const aprons = [{ x0: -188.4, x1: -169, z: 40.6 }, { x0: -186, x1: -164, z: 108.5 }], bare = (E) => { const o = []; let l = []; for (const q of E) { if (aprons.some((a) => q.x > a.x0 - 0.2 && q.x < a.x1 + 0.2 && Math.abs(q.z - a.z) < 2)) { if (l.length > 1) o.push(l); l = []; } else l.push(q); } if (l.length > 1) o.push(l); return o; };
  const kindOf = (k) => (k === 'lane' ? 'road' : k);
  for (const W of ways) {
    if (W.own) continue; const shut = free(W); let s = 0; const run = (a, b) => { const n = Math.max(1, Math.round((b - a) / 40)); for (let k = 0; k < n; k++) { const p = a + (b - a) * k / n, r = a + (b - a) * (k + 1) / n, ss = steps(p, r, W.drape ? 1.4 : 2, W.p.map((q) => q.s)); pieces.push({ ...box(ss.map((q) => along(W, q)), 11), home: homeAt(W, (p + r) / 2), make: () => { const o = sets(); ribbon(o.top[kindOf(W.kind)], W, ss); dress(o, W, p, r); return meshes(o); } }); } };
    for (const [a, b] of shut) { if (a - s > 0.1) run(s, a); s = Math.max(s, b); } if (W.l - s > 0.1) run(s, W.l);
    // the junctions along it, each one piece
    for (const [a, b] of shut) { const Js = mouths.filter((J) => J.M === W && J.s0 >= a - 0.01 && J.s1 <= b + 0.01); if (!Js.length) continue; const s0 = Math.max(0, a), s1 = Math.min(W.l, b), ss = steps(s0, s1, 2, Js.flatMap((J) => J.poly.slice(0, J.edgeTo).map((q) => q.s))); pieces.push({ ...box([...ss.map((q) => along(W, q)), ...Js.flatMap((J) => J.poly)], 5), home: Js[0].street, id: Js.map((J) => J.id).join('+'), make: () => {
      const o = sets(), B = o.top[kindOf(W.kind)]; ribbon(B, W, ss); dress(o, W, s0, s1);
      for (const J of Js) {
        patch(B, J); const m = J.m, tar = paved(m), S = (u) => (J.end ? m.l - u : u), out = J.end ? 1 : -1;
        for (const k of [0, 1]) { const E = cornerOf(J, k), c = J.corners[k]; if (paved(W) && tar) stripe(o.paint, E, HOLE - 0.065, HOLE + 0.065, WHITE); if (J.street) curb(o.curb, E); else for (const e of bare(E)) dust(paved(W) ? o.verge : o[W.kind === 'gravel' ? 'dustG' : 'dustD'], e, paved(W) ? 'verge' : 'x'); if (J.cut - c.u > 0.1) { const E2 = rim(m, c.hand, Math.min(S(c.u), S(J.cut)), Math.max(S(c.u), S(J.cut))); if (tar) stripe(o.paint, E2, HOLE - 0.065, HOLE + 0.065, WHITE); if (J.street) curb(o.curb, E2); else if (!m.own) for (const e of bare(E2)) dust(paved(W) ? o.verge : o.dustG, e, paved(W) ? 'verge' : 'x'); } }
        // the line to stop at, on the right of the smaller road; and a few of its stones on the tarmac if it has any
        if (paved(W) && !m.own) { const w = along(m, S(J.cut)).w, a1 = S(J.stop), l = [[0.25, w - (tar ? 0.75 : 0.45)]]; for (const [p, r] of l) { const c = along(m, a1), q = (u, v) => { const x = c.x + c.tx * u - c.tz * v * out, z = c.z + c.tz * u + c.tx * v * out; return [x, level(J, { x, z, y: J.m.drape ? null : c.y }) + 0.012, z, [...WHITE, tar ? 0.9 : 0.72]]; }; o.paint.quad(q(-0.2, p), q(-0.2, r), q(0.2, r), q(0.2, p)); } }
        if (paved(W) && !tar && !m.own) { const D = o[m.kind === 'gravel' ? 'dustG' : 'dustD'], n = 7; let was = null; for (const u of [J.cut + 0.05, J.cut - 0.5, J.cut - 1.6, J.cut - 3.4]) { const c = along(m, S(u)), t = clamp((J.cut - u) / 3.4), row = Array.from({ length: n }, (_, i) => { const v = (i / (n - 1) * 2 - 1) * c.w * (1 - 0.1 * t), x = c.x - c.tz * v, z = c.z + c.tx * v; return [x, level(J, { x, z, y: null }) + 0.008, z, [1, 1, 1, (1 - t) ** 1.4 * (0.75 + 0.25 * Math.sin(i * 2.4 + u))]]; }); if (was) for (let i = 0; i + 1 < n; i++) D.quad(was[i], was[i + 1], row[i + 1], row[i]); was = row; } }
      }
      return meshes(o); } }); }
  }
  return { pieces, mats: M, tiles: T, curb: curbM };
}

// ---------------------------------------------------------------- the ground beside the streets, for world.js: the round corners of the lawn, the lawn where the street narrows, and the
// ends of the sidewalks where they meet a round corner. All of it triangles seen from above: [[x, z], [x, z], [x, z]]
export function corners() {
  const { HW, R: Q, N1, S1, N2, S2, CROSS } = ST, lawn = [], walk = [];
  const arcAt = (b) => Q - Math.sqrt(Math.max(0, Q * Q - (Q - b) ** 2));          // (how far out from the cross street the grass begins, b metres in from the curb)
  for (const c of CROSS) for (const s of [-1, 1]) for (const [z, t, w0, w1] of [[S1, 1, 1, 2.5], [N2, -1, 1.75, 3.25]]) {
    const x0 = c + s * HW, X = x0 + s * Q, Y = z + t * Q; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI / 2, b = (i + 1) / 12 * Math.PI / 2, p = (o) => [X - s * Math.cos(o) * Q, Y - t * Math.sin(o) * Q]; lawn.push([[X, Y], p(a), p(b)]); }
    const far = x0 + s * 4.4, n = 5; for (let i = 0; i < n; i++) { const b0 = w0 + (w1 - w0) * i / n, b1 = w0 + (w1 - w0) * (i + 1) / n, p = [x0 + s * (arcAt(b0) + 0.2), z + t * b0], q = [x0 + s * (arcAt(b1) + 0.2), z + t * b1], u = [far, z + t * b0], v = [far, z + t * b1]; walk.push([p, u, v], [p, v, q]); }
  }
  for (const s of [-1, 1]) for (const [z, t, m] of [[N1, -1, ST.Z1], [S1, 1, ST.Z1], [N2, -1, ST.Z2], [S2, 1, ST.Z2]]) for (let x = 150; x < 160; x += 1) { const e = (q) => m + t * ST.wide(s * q), p = [s * x, e(x)], q = [s * (x + 1), e(x + 1)], u = [s * x, z], v = [s * (x + 1), z]; lawn.push([p, q, v], [p, v, u]); }
  // the mouth of the service road, out of the last cross street: a hole in the lawn, and two round corners
  const S = mouths.find((q) => q.id === 'S'), sz = S.corners.map((q) => q.z), hole = { x0: CROSS[3] + HW, x1: S.corners[0].x, z0: Math.min(...sz), z1: Math.max(...sz) }; for (const q of S.corners) for (let i = 1; i < q.arc.length; i++) lawn.push([[q.x, q.z], [q.arc[i - 1].x, q.arc[i - 1].z], [q.arc[i].x, q.arc[i].z]]);
  return { lawn, walk, hole, square: CROSS.flatMap((c) => [-1, 1].flatMap((s) => [[S1, 1], [N2, -1]].map(([z, t]) => { const a = c + s * HW, b = a + s * Q, d = z + t * Q; return { x0: Math.min(a, b), x1: Math.max(a, b), z0: Math.min(z, d), z1: Math.max(z, d) }; }))), walkEnd: 4.4 };
}
void way;
