// Go-kart test: the big things the plow goes through: the farm's barn and the three grandstands at THE BOTTLENECK. Until it gets there they are what they always were, one
// drawing and one thing to run into (barn.js, racewayview.js), and for everybody without a plow they stay that. When the blade arrives, the same thing takes their place made
// of loose pieces, and comes apart the way a house does: it is the same breaking (houses.js, a second time), with its own walls, its own weight (tough) and its own way of falling.
// Whoever is sitting in a grandstand has left by then, over the back.
import * as W from './world.js';
import { buildHouses, kit as loose } from './houses.js';
import { outline } from './barn.js';
import { stands } from './raceway.js';

const R = Math.random, rnd = (k = 1) => (R() * 2 - 1) * k, RED = ['#a33424', '#96301f', '#ad3b29', '#8d2b1c'], WHITE = '#f3ead8', DARK = '#6f2015', TIN = ['#5d6063', '#54575b', '#65686b', '#5a5551'], WOOD = '#8a6844';
// eight corners: four, and the same four moved by o. Whichever way round they come, every side faces outwards
function slabs(K) {
  return (q, o, hex) => {
    const p = [...q, ...q.map((a) => [a[0] + o[0], a[1] + o[1], a[2] + o[2]])], m = [0, 1, 2].map((i) => p.reduce((s, a) => s + a[i], 0) / 8);
    for (const [a, b, c, d] of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) {
      const A = p[a], B = p[b], C = p[c], D = p[d], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n); if (l < 1e-9) continue; n = n.map((x) => x / l);
      const out = n[0] * (A[0] - m[0]) + n[1] * (A[1] - m[1]) + n[2] * (A[2] - m[2]) >= 0; out ? K.quad(A, B, C, D, n, hex) : K.quad(D, C, B, A, n.map((x) => -x), hex);
    }
  };
}
// the heaps that small bits are swept into (houses.js)
function heaps(K, mx, mz, hue) { for (let i = 0; i < 14; i++) { K.begin('pile', { fixed: true, pile: true, n: 0 }); const ring = []; for (let q = 0; q < 9; q++) { const a = q / 9 * 6.283, r = 0.85 + R() * 0.3; ring.push([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a + 0.3) * r * 0.55, 0.6 + R() * 0.25, Math.sin(a + 0.3) * r * 0.55]); } const tip = [rnd(0.15), 1, rnd(0.15)], put = (p) => [mx + p[0], p[1] - 9, mz + p[2]]; for (let q = 0; q < 9; q++) { const a = put(ring[q * 2]), b = put(ring[q * 2 + 1]), c = put(ring[(q * 2 + 2) % 18]), e = put(ring[(q * 2 + 3) % 18]); K.tri(a, b, c, hue[q % 3]); K.tri(c, b, e, hue[(q + 1) % 3]); K.tri(b, put(tip), e, hue[(q + 2) % 3]); } K.end(); } }
// its four sides, in lengths a blade can take one at a time. Nothing solid yet: that is when it is opened
function plan(o) {
  const bays = [], runs = [], run = (x0, z0, x1, z1, nx, nz) => { const l = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(l / 1.32)), r = { x0, z0, x1, z1, nx, nz, l, inner: false, solid: false, bays: [] }; for (let i = 0; i < k; i++) { const t = (i + 0.5) / k, b = { house: o, run: r, end: i === 0 || i === k - 1, open: false, solid: false, inner: false, x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, half: l / k / 2, push: 0, bend: 0, list: [] }; r.bays.push(b); bays.push(b); } runs.push(r); };
  run(o.x0, o.z1, o.x1, o.z1, 0, 1); run(o.x0, o.z0, o.x1, o.z0, 0, -1); run(o.x0, o.z0, o.x0, o.z1, -1, 0); run(o.x1, o.z0, o.x1, o.z1, 1, 0);
  const stack = { house: o, open: true, stack: true, x: 1e5, z: 1e5, push: 0, bend: 0, list: [] }; stack.run = stack; return Object.assign(o, { bays, runs, stack, chimney: { x: 1e5, z: 1e5 }, rooms: [], hurt: false, model: null, mesh: { visible: false }, side: 1 });
}
const nearest = (o, x, z, nx, nz) => { let b = null, m = 1e9; for (const q of o.bays) { if (nx !== undefined && (q.run.nx !== nx || q.run.nz !== nz)) continue; const l = Math.hypot(q.x - x, q.z - z); if (l < m) { m = l; b = q; } } return b; };

// ---------------------------------------------------------------- the barn: boards on a frame, a loft full of nothing, tin on top. Its big doors are at the south end and the north
function barnPieces(o) {
  const K = loose(), slab = slabs(K), { one, box, begin, end } = K, mx = (o.x0 + o.x1) / 2, mz = (o.z0 + o.z1) / 2, w = o.x1 - o.x0, d = o.z1 - o.z0, y = o.y0, h = o.h, O = outline(w, h), { W: HW, bx, by, top } = O, rows = [[-0.3, 2, true], [2, 4.1, false], [4.1, h, false]];
  for (const r of o.runs) {
    const along = r.nz ? [1, 0] : [0, 1], dir = Math.sign(r.nz ? r.x1 - r.x0 : r.z1 - r.z0) || 1;
    r.bays.forEach((b, i) => {
      const cw = b.half, at = (s, out) => [b.x + along[0] * s - r.nx * out, b.z + along[1] * s - r.nz * out], size = (l, t) => [along[0] ? l : t, along[0] ? t : l];
      for (const s of [-0.5, 0.5]) { const red = RED[(i * 2 + (s > 0 ? 1 : 0)) * 7 % 4]; for (let j = 0; j < 3; j++) { const [a, c, low] = rows[j]; begin('wall', { bay: b, low }); const [x, z] = at(s * cw, 0.035), [p, q] = size(cw - 0.03, 0.07); box(p, c - a, q, red, x, y + (a + c) / 2, z); const [x2, z2] = at(s * cw, 0.13), [p2, q2] = size(cw, 0.12); box(p2, c - a, q2, '#7d2618', x2, y + (a + c) / 2, z2); if (j === 2) { const [x3, z3] = at(s * cw, -0.05), [p3, q3] = size(cw, 0.1); box(p3, 0.28, q3, WHITE, x3, y + h - (r.nx ? 0.17 : -0.05), z3); } end(); } }
      { const [x, z] = at(-cw, 0.3), [p, q] = size(0.2, 0.2); one('stud', { bay: b }, p, h - 0.05, q, WOOD, x, y + h / 2, z); } for (let q = 0; q < 3; q++) { const [x, z] = at(rnd(cw), 0.1), [p, c] = size(0.1 + R() * 0.12, 0.05); one('bit', { bay: b, small: true }, p, 0.4 + R() * 0.7, c, q ? RED[q] : WOOD, x, y + 0.6 + R() * (h - 1.4), z); }
    });
    for (const s of [0, 1]) { const b = r.bays[s ? r.bays.length - 1 : 0], X = s ? r.x1 : r.x0, Z = s ? r.z1 : r.z0, q = (s ? -1 : 1) * dir * 0.15, [p, c] = along[0] ? [0.34, 0.12] : [0.12, 0.34]; one('stud', { bay: b }, p, h + 0.6, c, WHITE, X + along[0] * q + r.nx * 0.05, y + h / 2 - 0.3, Z + along[1] * q + r.nz * 0.05); }
    if (r.nx) for (let i = 0; i < 3; i++) { const z = mz + (i - 1) * d / 3.4, X = (r.nx > 0 ? o.x1 : o.x0); begin('window', { glass: true }); box(0.09, 1.25, 1.25, '#22282c', X + r.nx * 0.03, y + 2.9, z); for (const s of [-1, 1]) { box(0.1, 1.5, 0.16, WHITE, X + r.nx * 0.06, y + 2.9, z + s * 0.68); box(0.1, 0.16, 1.5, WHITE, X + r.nx * 0.06, y + 2.9 + s * 0.68, z); } box(0.08, 1.25, 0.09, WHITE, X + r.nx * 0.07, y + 2.9, z); box(0.08, 0.09, 1.25, WHITE, X + r.nx * 0.07, y + 2.9, z); end(); }
  }
  // the gable ends and their trim, and the doors under them
  for (const s of [-1, 1]) {
    const Z = s > 0 ? o.z1 : o.z0, n = Math.round(w / 1.3), pw = w / n, bar = (ax, ay, cx, cy, wide, z, hex, t = 0.09) => { const l = Math.hypot(cx - ax, cy - ay), ux = -(cy - ay) / l * wide / 2, uy = (cx - ax) / l * wide / 2; slab([[mx + ax + ux, y + ay + uy, z], [mx + cx + ux, y + cy + uy, z], [mx + cx - ux, y + cy - uy, z], [mx + ax - ux, y + ay - uy, z]], [0, 0, s * t], hex); };
    for (let i = 0; i < n; i++) { const a = -HW + i * pw, c = a + pw; begin('wall', { loft: true }); slab([[mx + a + 0.015, y + h, Z], [mx + c - 0.015, y + h, Z], [mx + c - 0.015, y + O.at(c), Z], [mx + a + 0.015, y + O.at(a), Z]], [0, 0, -s * 0.1], RED[(i * 7 + 1) % 4]); end(); }
    for (const q of [-1, 1]) { begin('beam', { loft: true }); bar(q * HW, h - 0.2, q * bx, by - 0.2, 0.34, Z, WHITE); end(); begin('beam', { loft: true }); bar(q * bx, by - 0.2, 0, top - 0.2, 0.34, Z, WHITE); end(); }
    const door = (x, y0, dw, dh, t) => { const z = Z + s * 0.08; box(dw, dh, 0.1, DARK, mx + x, y + y0 + dh / 2, z); const X = dw / 2 - t / 2, a = Z + s * 0.13; for (const q of [-1, 1]) box(t, dh, 0.09, WHITE, mx + x + q * X, y + y0 + dh / 2, a + s * 0.04); for (const q of [t / 2, dh - t / 2]) box(dw, t, 0.09, WHITE, mx + x, y + y0 + q, a + s * 0.04); bar(x - X, y0 + t / 2, x + X, y0 + dh - t / 2, t * 0.85, a - s * 0.012, WHITE); bar(x + X, y0 + t / 2, x - X, y0 + dh - t / 2, t * 0.85, a - s * 0.022, WHITE); };
    for (const q of [-1, 1]) { begin('door', {}); door(q * 1.205, 0.02, 2.35, 4.2, 0.24); end(); } one('beam', { loft: true }, 7.3, 0.2, 0.18, '#3a3733', mx, y + 4.52, Z + s * 0.12);
    begin('wall', { loft: true }); if (s < 0) door(0, h + 0.65, 2, 2.05, 0.2); else { box(1.5, 1.2, 0.1, '#22282c', mx, y + h + 1.5, Z + 0.03); for (const q of [-1, 1]) { box(1.8, 0.16, 0.1, WHITE, mx, y + h + 1.5 + q * 0.64, Z + 0.07); box(0.16, 1.4, 0.1, WHITE, mx + q * 0.8, y + h + 1.5, Z + 0.07); } } end();
  }
  // the roof: four slopes, each in two lengths of tin
  const k = (by - h) / (HW - bx), foot = [HW + 0.37, h - 0.37 * k], L = d + 1.5, n = Math.round(L / 1.3), pw = L / n, UPV = 0.12;
  for (const s of [-1, 1]) for (const [a, b, f] of [[[0, top], [bx, by], 0], [[bx, by], foot, 2]]) { const e = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / e, ny = (b[0] - a[0]) / e; for (let j = 0; j < 2; j++) { const p = (t, up) => [mx + s * (a[0] + (b[0] - a[0]) * t + nx * up), y + a[1] + (b[1] - a[1]) * t + ny * up]; for (let i = 0; i < n; i++) { const z = mz - L / 2 + i * pw, A = p(j / 2, 0), B = p((j + 1) / 2, 0), C2 = p((j + 1) / 2, UPV), D2 = p(j / 2, UPV), A1 = p(j / 2, 0.19), B1 = p((j + 1) / 2, 0.19); begin('roof', { loft: true, tin: true }); slab([[...A, z], [...B, z], [...C2, z], [...D2, z]], [0, 0, pw], TIN[(i * 5 + f) % 4]); if (i) slab([[...D2, z - 0.035], [...C2, z - 0.035], [...B1, z - 0.035], [...A1, z - 0.035]], [0, 0, 0.07], '#4a4d50'); if (!j && !f && s > 0) box(0.5, 0.12, pw, '#494c4f', mx, y + top + 0.2, z + pw / 2); if (!i || i === n - 1) slab([[...p(j / 2, -0.17), i ? z + pw : z - 0.08], [...p((j + 1) / 2, -0.17), i ? z + pw : z - 0.08], [...p((j + 1) / 2, 0.17), i ? z + pw : z - 0.08], [...p(j / 2, 0.17), i ? z + pw : z - 0.08]], [0, 0, 0.08], WHITE); end(); } } }
  // up in the loft: the boards, and what holds them
  const nx = 6, nz = 8; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) one('ceil', { loft: true }, w / nx - 0.04, 0.1, d / nz - 0.04, (i + j) % 2 ? '#9a7850' : '#8c6c46', o.x0 + (i + 0.5) * w / nx, y + h - 0.35, o.z0 + (j + 0.5) * d / nz);
  for (let j = 1; j < 6; j++) for (const s of [-1, 1]) one('beam', { loft: true }, HW - 0.3, 0.26, 0.22, WOOD, mx + s * HW / 2, y + h - 0.55, o.z0 + j * d / 6);
  // what is in it, and the ground it stands on
  begin('fixed', { fixed: true }); box(w - 0.3, 0.05, d - 0.3, '#8f7550', mx, y + 0.02, mz); for (let i = 0; i < 46; i++) { const l = 0.5 + R(), z = R() < 0.5; box(z ? 0.05 : l, 0.054, z ? l : 0.05, '#c9a94e', mx + rnd(w / 2 - 1), y + 0.021, mz + rnd(d / 2 - 1)); } end();
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = o.z0 + 2.6 + i * 3.6, x = s > 0 ? o.x1 - 1.3 : o.x0 + 1.3; if ((i + (s > 0 ? 1 : 0)) % 3 === 0) { begin('thing', { name: 'stall' }); for (const q of [0.35, 0.8, 1.25]) box(2.1, 0.16, 0.06, WOOD, x, y + q, z); for (const q of [-1, 1]) box(0.12, 1.5, 0.12, WOOD, x + q * 1, y + 0.75, z); end(); } else { begin('thing', { name: 'hay' }); box(1.1, 0.62, 1.5, i % 2 ? '#d8b04e' : '#c9a144', x, y + 0.34, z); for (const q of [-1, 1]) box(1.12, 0.64, 0.05, '#a87f35', x, y + 0.34, z + q * 0.4); end(); } }
  heaps(K, mx, mz, ['#8d3a28', '#a08b70', '#c9a94e']); return K.done();
}

// ---------------------------------------------------------------- a grandstand: five rows of planks on posts, a red board along the front and a striped awning
function standPieces(o) {
  const K = loose(), slab = slabs(K), { one, box, begin, end } = K, s = o.s, f = s.yaw ? -1 : 1, y = o.y0, w = s.w, x0 = s.x - w / 2, Z = (b) => s.z - b * f, n = Math.round(w / 2.6), pw = w / n, front = (x) => nearest(o, x, Z(0.1), 0, f), back = (x) => nearest(o, x, Z(6.1), 0, -f);
  for (let r = 0; r < 5; r++) { const b = 0.9 + r * 1.05, h = 0.75 + r * 0.62; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * pw; begin('roof', { loft: true, seat: true, tin: true }); box(pw - 0.02, 0.1, 0.95, r % 2 ? '#b8bcbf' : '#a5a9ad', x, y + h - 0.05, Z(b)); end(); begin('beam', { loft: true, seat: true, tin: true }); box(pw - 0.02, 0.5, 0.06, '#5c6166', x, y + h - 0.36, Z(b - 0.45)); end(); } for (let i = 0; i <= w / 5; i++) { const x = Math.min(x0 + w - 0.1, x0 + 0.1 + i * 5); one('beam', { seat: true, loft: true, tin: true }, 0.1, Math.max(0.3, h - 0.1), 0.1, '#5c6166', x, y + (h - 0.1) / 2, Z(b + 0.35)); } }
  for (const r of o.runs) if (r.nz === f) r.bays.forEach((b, i) => { begin('wall', { bay: b, low: true }); box(b.half * 2, 1, 0.1, '#c3201c', b.x, y + 0.45, Z(0.1)); end(); for (let q = 0; q < 2; q++) one('bit', { bay: b, small: true }, 0.3 + R() * 0.3, 0.1, 0.06, q ? '#c3201c' : WOOD, b.x + rnd(b.half), y + 0.3 + R() * 0.5, Z(0.2)); void i; });
  for (let i = 0; i <= 6; i++) { const x = x0 + i * w / 6, b = back(x); one('stud', { bay: b, tin: true }, 0.12, 6.1, 0.12, '#8a8d90', x, y + 3, Z(6.1)); begin('beam', { loft: true, tin: true }); const a = [x - 0.04, y + 5.14, Z(0.05)], c = [x - 0.04, y + 6, Z(6.35)]; slab([a, c, [c[0], c[1] + 0.08, c[2]], [a[0], a[1] + 0.08, a[2]]], [0.08, 0, 0], '#8a8d90'); end(); }
  for (let i = 0; i < 12; i++) { const a = x0 - 0.3 + i * (w + 0.6) / 12, c = a + (w + 0.6) / 12; for (const [p, q] of [[0, 0.5], [0.5, 1]]) { const P = (t) => [5.25 + 0.85 * t, Z(-0.3 + 6.7 * t)]; begin(i % 3 ? 'roof' : 'ceil', { loft: true }); slab([[a, y + P(p)[0], P(p)[1]], [c, y + P(p)[0], P(p)[1]], [c, y + P(q)[0], P(q)[1]], [a, y + P(q)[0], P(q)[1]]], [0, 0.05, 0], i % 2 ? '#f2ebd6' : '#9e0d0a'); end(); } }
  void front; heaps(K, s.x, Z(3.2), ['#9ea2a6', '#8a8d90', '#c3201c']); return K.done();
}

// ---------------------------------------------------------------- where they are, and what takes their place when
export function buildBig(kit, on) {
  const { scene, T, d, phone, mat } = kit, spots = [], open = [];
  const inst = buildHouses(scene, open, { T, d, phone, mat, on: { ...on, house(o, what) { o.feat?.(what); } } });
  const add = (o, more) => { plan(Object.assign(o, more)); o.big = api; spots.push(o); return o; };
  const api = {
    list: open, spots, get inst() { return inst; },
    cut: (...a) => inst.cut(...a), scoop: (...a) => inst.scoop(...a), near: (...a) => inst.near(...a), breach: (...a) => inst.breach(...a), most: (k) => inst.most(k), missing: (o) => (o.isOpen ? inst.missing(o) : 0), collapse: (o) => inst.collapse(o),
    // is the blade (c) at one of them? Then from now on it is made of pieces. And the people in the seats have seen it coming
    reach(c, v) {
      for (const o of spots) { if (o.isOpen || o.away()) { if (o.crowd) o.crowd(c, 0); continue; } const x = c.x + c.sin * c.front, z = c.z + c.cos * c.front, l = Math.hypot(Math.max(o.x0 - x, 0, x - o.x1), Math.max(o.z0 - z, 0, z - o.z1)); if (o.crowd && l < 7 + v * 0.9) o.crowd(c, 1); if (l < c.half + 1 && v > 0.1 && o.ready()) start(o); }
    },
    // the pieces are made a while before they are wanted, one building at a time
    update(dt, far, who) { if (d.plow || kit.demo?.free.on) for (const o of spots) if (!o.model && !o.away() && inst.near(o, 45) && o.ready()) { inst.make(o); o.model.mesh.visible = false; break; } if (open.length) inst.update(dt, far, who); for (const o of spots) { if (o.model && !o.isOpen) o.model.mesh.visible = false; o.tick?.(dt); } for (let i = open.length; i--;) { const o = open[i]; if (o.held > 0) o.held -= dt; if (!o.hurt && !(o.held > 0) && !inst.near(o, 14)) shut(o); } },          // (held: it is the ball that is at it, and the truck stands further off)
    restore(where) { let n = 0; for (const o of [...open]) { if (where && !where((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2)) continue; n++; inst.whole(o); shut(o); } for (const o of spots) if (!where || where((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2)) o.home?.(); return n; },
    // (PUT IT BACK, or a storm with nothing left to knock down)
    of: (name) => spots.find((o) => o.name === name),
  };
  function start(o) { o.isOpen = true; o.held = 2; open.push(o); o.swap(true); if (o.model) o.model.mesh.visible = true; else inst.make(o); o.cols = o.bays.map((b) => { const r = b.run, c = W.boxCollider(b.x - r.nx * 0.14, b.z - r.nz * 0.14, r.nx ? 0.14 : b.half, r.nx ? b.half : 0.14, 0, 'wall', o.y0 + o.wallTop); c.bay = b; return c; }); }
  function shut(o) { o.isOpen = false; open.splice(open.indexOf(o), 1); for (const c of o.cols || []) W.dropCollider(c); o.cols = null; o.scored = false; if (o.model) o.model.mesh.visible = false; o.swap(false); }

  // the barn. Opened, it is down as far as everybody else is concerned: what stands there is in pieces, and those are what you run into
  const B = kit.barn(); if (B) { const at = B.at, y0 = B.root.position.y; add({ name: 'barn', x0: at.x - at.w / 2, x1: at.x + at.w / 2, z0: at.z - at.d / 2, z1: at.z + at.d / 2, H: y0 + at.h, h: at.h, y0, wallTop: at.h + 0.3, tough: 1.8, fall: 0.3, reach: 7.4, pieces: barnPieces }, { away: () => !B.barn.up, ready: () => !B.hard, swap(v) { B.carved = v ? this : null; B.barn.up = !v; B.barn.whole.visible = !v; }, feat(what) { if (what !== 'in' && !this.scored) { this.scored = true; on.barn?.(); } } }); }
  // the grandstands (racewayview.js draws them, each on its own: s.view)
  for (const s of stands) { const f = s.yaw ? -1 : 1, za = s.z - 0.05 * f, zb = s.z - 6.2 * f, y0 = W.RACE.heightR(s.x, s.z, -99), o = add({ name: 'stand', s, x0: s.x - s.w / 2, x1: s.x + s.w / 2, z0: Math.min(za, zb), z1: Math.max(za, zb), H: y0 + 5, y0, wallTop: 1, tough: 1.5, fall: 0.34, reach: 6.4, pieces: standPieces }, {
    away: () => !!s.c?.g?.gone, ready: () => !!s.view, swap(v) { s.c.g.gone = v; for (const m of s.view.still) m.visible = !v; }, feat(what) { if (what !== 'in' && !this.scored) { this.scored = true; on.stand?.(); } },
    crowd(c, v) { if (v && !this.fled && s.view) { this.fled = 0.001; on.flee?.(s.x, s.z); } }, tick(dt) { if (!this.fled || this.fled > 3) return; this.fled += dt; s.view.crowd.forEach((m, i) => { const t = Math.max(0, this.fled - 0.12 * i); m.position.y = t * 3.4 - 4.6 * t * t; m.position.z = -f * 5.2 * Math.max(0, t - 0.1); m.visible = m.position.y > -3.6; }); if (this.fled > 2) this.fled = 9; }, home() { this.fled = 0; if (s.view) for (const m of s.view.crowd) { m.visible = true; m.position.set(0, 0, 0); } } }); void o; }
  return api;
}
