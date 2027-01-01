// Go-kart test: the roads between everything. One county road goes right round the outside; the two streets run out to it at both
// ends, a gravel service road goes from the back alley to the PROVING GROUNDS, and a dirt one from our street to THE BOTTLENECK.
// Only numbers, so everybody else can ask it: where a road goes, how high it is along its way, and how
// the ground is cut or banked up to meet it (heights in metres; x runs right, z towards you). county.js is the land round them.
// At the end of it: every road and street as one line from corner to corner (ways), and every place where one joins another (mouths), for paving.js.
import { hump } from './sites.js';
import { ALLEY, COUNTY, CROSS, END, HW, R as CORNER, Z1, Z2, wide } from './streets.js';
import { lane as bunLane, LANE as BUN } from './bunplan.js';
import { LANES } from './gigplan.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const HOME = { x0: -160, x1: 160, z0: -28, z1: END };                    // our two streets, hedge to hedge: no county road comes in here
export const atHome = (x, z) => x > HOME.x0 && x < HOME.x1 && z > HOME.z0 && z < HOME.z1;
// where the proving grounds begin (grounds.js): everything right of here, in front of the stadium's ridge
export const PG = { x: 380, west: 204, north: -236 }, inGrounds = (x, z) => x > PG.west && z > PG.north;

// ---------------------------------------------------------------- where they go
// [x, z] or [x, z, height]: between two that say how high, it climbs evenly, with the corners rubbed off
const LOW = -0.17, DEF = {
  north: { w: 4.3, kind: 'road', p: [[194, Z1, 0], [194, 16], [195, -30], [194, -90, 0], [191, -150], [184, -205], [166, -250], [132, -281], [100, -300, -21.6], [86, -319], [81, -340], [76, -366.3, -22]] },
  top: { w: 4.3, kind: 'road', p: [[76, -366.3, -22], [70, -386, -21.8], [52, -409], [20, -418], [-40, -418], [-100, -417], [-150, -406, 7.6], [-192, -378], [-220, -335, 8], [-234, -285], [-240, -230, 5], [-254, -185], [-284, -162, 0.6], [-322, -156, 0], [-350, -139], [-364, -98], [-364, -50], [-352, -8], [-318, 16], [-278, 29], [-246, 33.9], [-224, Z1], [-203, Z1, 0]] },
  west: { w: 4.3, kind: 'road', p: [[-203, Z1, 0], [-203, 50], [-201.6, 62], [-197, 74], [-194, 87], [-193, 98], [-193, Z2, 0]] },          // (off the main street at a right angle)
  south: { w: 4.3, kind: 'road', p: [[-193, Z2, 0], [-193, 128], [-191, 144], [-181, 160.5], [-160, 168.4], [-130, 170.4], [0, 170.6], [130, 170.4], [160, 168.4], [182, 160.5], [192, 144], [194, 128], [194, Z2, 0]] },
  east: { w: 4.3, kind: 'road', p: [[194, Z2, 0], [194, 64], [194, Z1, 0]] },
  // (the two streets, from where they leave the neighborhood: as wide as they are there, down to the county road's own width. LOW = the street, a step under the grass)
  mainE: { w: COUNTY, wide: true, kind: 'road', p: [[156, Z1, LOW], [170, Z1, 0], [194, Z1, 0]] }, mainW: { w: COUNTY, wide: true, kind: 'road', p: [[-156, Z1, LOW], [-170, Z1, 0], [-203, Z1, 0]] },
  backE: { w: COUNTY, wide: true, kind: 'road', p: [[156, Z2, LOW], [170, Z2, 0], [194, Z2, 0]] }, backW: { w: COUNTY, wide: true, kind: 'road', p: [[-156, Z2, LOW], [-170, Z2, 0], [-193, Z2, 0]] },
  service: { w: 3.4, kind: 'gravel', drape: true, p: [[CROSS[3], ALLEY], [152, ALLEY], [160, 72.6], [167.5, 68], [174, 64.6], [181, 64], [194, 64], [236, 64]] },
  access: { w: 2.7, kind: 'dirt', drape: true, p: [[-180, Z1], [-180, 22], [-181, 5], [-176, -14], [-165, -28], [-150, -39], [-120, -42], [-90, -44], [-68, -56]] },
  // round to WE LAUNCH BOATS, on the far side of the lake (jobplan.js)
  launch: { w: 3.1, kind: 'gravel', drape: true, p: [[182.2, 160.2], [189, 166], [197, 170.6], [205, 174.2], [213, 177]] },
  // up to the wind turbines, and along the ridge both ways
  ridge: { w: 2.9, kind: 'gravel', drape: true, p: [[-163, -399], [-170, -408], [-172.5, -418], [-167.5, -428], [-154, -435], [-134, -439], [-114, -436]] }, ridgeW: { w: 2.9, kind: 'gravel', drape: true, p: [[-172.5, -418], [-184, -421], [-204, -428], [-226, -418], [-246, -402]] },
  // up to the cemetery, over the spoil heap to the quarry, and in to the lumber yard (gigplan.js)
  ...LANES,
};
const STEP = 2;
function curve(P) {
  const o = [], n = P.length, g = (i) => P[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / STEP)); for (let q = 0; q < k; q++) { const t = q / k, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push({ x: f(0), z: f(1), key: q ? undefined : b[2] }); } }
  o.push({ x: P[n - 1][0], z: P[n - 1][1], key: P[n - 1][2] }); return o;
}
export const roads = Object.entries(DEF).map(([name, D]) => {
  const p = curve(D.p), n = p.length; let l = 0; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], m = Math.hypot(b.x - a.x, b.z - a.z); q.tx = (b.x - a.x) / m; q.tz = (b.z - a.z) / m; if (i) l += Math.hypot(q.x - a.x, q.z - a.z); q.s = l; });
  if (!D.drape) { let a = 0; const raw = new Float64Array(n); for (let i = 1; i < n; i++) if (p[i].key !== undefined) { for (let k = a; k <= i; k++) raw[k] = p[a].key + (p[i].key - p[a].key) * (p[k].s - p[a].s) / (p[i].s - p[a].s); a = i; } p.forEach((q, i) => { const r = Math.min(14, i, n - 1 - i); let s = 0; for (let k = -r; k <= r; k++) s += raw[i + k]; q.y = s / (2 * r + 1) + hump(name, q.x, q.z); }); } else p.forEach((q) => { q.y = 0; }); p.forEach((q) => { q.w = D.wide ? wide(q.x) : D.w; });
  return { name, w: D.w, kind: D.kind, drape: !!D.drape, late: !!D.late, p, l };
});
export const road = Object.fromEntries(roads.map((r) => [r.name, r]));

// ---------------------------------------------------------------- every road and street from one corner to the next, as one line each
// A way is what is laid in one go: points with their own width and height (y = the top of the tarmac; the draped ones take the land's). Where one joins
// another there is a mouth: a piece cut to fit between the edge of the bigger one and the end of the smaller one, with a round corner on each side.
// A junction is the bit of the bigger road there and its mouths, all one piece, and the roads begin where it ends: nothing lies on anything.
export const LIFT = 0.05;
const line = (name, kind, pts, o = {}) => { const n = pts.length; let s = 0; const p = pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; if (i) s += Math.hypot(q.x - a.x, q.z - a.z); return { x: q.x, z: q.z, y: q.y, w: q.w, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l, s }; }); return { name, kind, p, l: s, drape: false, shut: [], ...o }; };
const legs = (...l) => { const o = []; for (const p of l) for (const q of p) { const e = o[o.length - 1]; if (!e || Math.hypot(e.x - q.x, e.z - q.z) > 0.3) o.push(q); } return o; };
const laid = (n, back) => { const r = road[n], p = r.p.map((q) => ({ x: q.x, z: q.z, w: q.w, y: r.drape ? null : q.y + LIFT })); return back ? p.reverse() : p; }, STREET = LOW + LIFT;
const row = (x0, z0, x1, z1, step = 4) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step)); return Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return { x, z: z0 + (z1 - z0) * i / n, w: x0 === x1 ? HW : wide(x), y: STREET }; }); };
const part = (n, a, b) => laid(n).filter((q) => q.x >= a && q.x <= b);
export const ways = [
  line('ring', 'road', legs(laid('west'), laid('south'), laid('east'), laid('north'), laid('top'), laid('mainW', true), row(-155, Z1, -152, Z1, 1), row(-148, Z1, 148, Z1), row(152, Z1, 155, Z1, 1), laid('mainE'))),
  line('back', 'road', legs(laid('backW', true), row(-155, Z2, -152, Z2, 1), row(-148, Z2, 148, Z2), row(152, Z2, 155, Z2, 1), laid('backE'))),
  ...CROSS.map((x, i) => line(`cross${i}`, 'road', row(x, Z1, x, Z2, 4), { street: true })),
  line('serviceW', 'gravel', part('service', 0, 194), { drape: true }), line('serviceE', 'gravel', part('service', 194, 999), { drape: true }),
  ...['access', 'launch', 'ridge', 'ridgeW', 'hill', 'haul', 'mill'].map((n) => line(n, road[n].kind, laid(n), { drape: true })),
  line('bunIn', 'lane', bunLane.filter((_, i) => i < 24).map((q) => ({ x: q.x, z: q.z, w: BUN.half, y: LIFT })), { own: true }), line('bunOut', 'lane', bunLane.filter((_, i, l) => i > l.length - 24).map((q) => ({ x: q.x, z: q.z, w: BUN.half, y: LIFT })), { own: true }),
];
export const way = Object.fromEntries(ways.map((w) => [w.name, w]));
// a point along a way, off metres to the right of its middle (edge: 1 or -1 = its own edge, and off is further out from there)
export function along(W, s, side = 0, off = 0) {
  const p = W.p, n = p.length; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (p[m].s <= s) a = m; else b = m; } const q = p[a], r = p[b], t = clamp((s - q.s) / (r.s - q.s || 1)); let tx = q.tx + (r.tx - q.tx) * t, tz = q.tz + (r.tz - q.tz) * t; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const w = q.w + (r.w - q.w) * t, o = side ? side * (w + off) : off;
  return { x: q.x + (r.x - q.x) * t - tz * o, z: q.z + (r.z - q.z) * t + tx * o, y: q.y === null ? null : q.y + (r.y - q.y) * t, tx, tz, w, s };
}
const cross2 = (a, b, c, d) => { const ux = b.x - a.x, uz = b.z - a.z, vx = d.x - c.x, vz = d.z - c.z, k = ux * vz - uz * vx; if (Math.abs(k) < 1e-9) return null; const t = ((c.x - a.x) * vz - (c.z - a.z) * vx) / k, u = ((c.x - a.x) * uz - (c.z - a.z) * ux) / k; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t, u] : null; };
export const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].z > z) !== (P[j].z > z) && x < (P[j].x - P[i].x) * (z - P[i].z) / (P[j].z - P[i].z) + P[i].x) c = !c; return c; };
// m (its start: end = 0, or its last point: 1) comes out on M at the place nearest to it; r = how round
function mouth(id, m, end, M, r, o = {}) {
  const e = m.p[end ? m.p.length - 1 : 0], far = (q) => (M === m ? Math.abs(q.s - e.s) > 60 : true); let S = 0, b = 1e9; for (const q of M.p) if (far(q)) { const l = (q.x - e.x) ** 2 + (q.z - e.z) ** 2; if (l < b) { b = l; S = q.s; } }
  { let best = 1e9, at = S; for (let s = S - 3; s <= S + 3; s += 0.05) { const q = along(M, s), l = (q.x - e.x) ** 2 + (q.z - e.z) ** 2; if (l < best) { best = l; at = s; } } S = at; }
  const T = along(M, S), dir = end ? -1 : 1, out = along(m, end ? m.l - 14 : Math.min(14, m.l)), side = Math.sign(-(out.x - T.x) * T.tz + (out.z - T.z) * T.tx) || 1, reach = 30 + r, ms = (u) => (end ? m.l - u : u), C = [];
  for (const g of [-1, 1]) {                                     // the corner back along M, and the one on along it
    // (which edge of the small road looks that way)
    const mid = along(m, ms(Math.min(10, m.l))), hand = Math.sign((-mid.tz * T.tx + mid.tx * T.tz) * g) || 1; let hit = null, step = 0.5;
    for (let i = 0; i * step < reach && !hit; i++) { const a = along(M, S + g * i * step, side, r), a2 = along(M, S + g * (i + 1) * step, side, r); for (let k = 0; k * step < reach && k * step < m.l - 1; k++) { const c = along(m, ms(k * step), hand, r), c2 = along(m, ms((k + 1) * step), hand, r), q = cross2(a, a2, c, c2); if (q) { hit = { s: S + g * (i + q[0]) * step, u: (k + q[1]) * step, x: a.x + (a2.x - a.x) * q[0], z: a.z + (a2.z - a.z) * q[0] }; break; } } }
    if (!hit) throw new Error(`no corner at ${id}`); const A = along(M, hit.s, side), B = along(m, ms(hit.u), hand); let a0 = Math.atan2(A.z - hit.z, A.x - hit.x), a1 = Math.atan2(B.z - hit.z, B.x - hit.x); a1 = a0 + Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) * r / 0.8)), arc = []; for (let i = 0; i <= n; i++) { const t = i / n, w = a0 + (a1 - a0) * t, ra = Math.hypot(A.x - hit.x, A.z - hit.z), rb = Math.hypot(B.x - hit.x, B.z - hit.z), q = ra + (rb - ra) * t; arc.push({ x: hit.x + Math.cos(w) * q, z: hit.z + Math.sin(w) * q, y: A.y === null || B.y === null ? null : A.y + (B.y - A.y) * t, nx: -Math.cos(w), nz: -Math.sin(w) }); }
    C.push({ ...hit, hand, arc });
  }
  const [a, c] = C, cut = Math.max(a.u, c.u) + 0.02, P = []; for (let s = a.s, n = Math.max(2, Math.ceil((c.s - a.s) / 1.5)), i = 0; i <= n; i++) P.push(along(M, s + (c.s - a.s) * i / n, side)); const edgeTo = P.length;
  P.push(...c.arc.slice(1)); for (let u = c.u + 1; u < cut; u++) P.push(along(m, ms(u), c.hand)); if (cut - c.u > 0.05) P.push(along(m, ms(cut), c.hand)); P.push(along(m, ms(cut))); if (cut - a.u > 0.05) P.push(along(m, ms(cut), a.hand)); for (let u = Math.ceil(cut) - 1; u > a.u + 0.05; u--) if (u < cut - 0.05) P.push(along(m, ms(u), a.hand)); P.push(...a.arc.slice(1).reverse());
  const xs = P.map((q) => q.x), zs = P.map((q) => q.z), drape = !!M.drape, own = near0(T.x, T.z), J = { id, m, M, end, side, S, s0: a.s, s1: c.s, cut, corners: C, poly: P, edgeTo, r, drape, street: !!(M.street || Math.abs(T.x) < 156 && T.z > 0 && T.z < END), x: T.x, z: T.z, y: T.y === null ? 0 : T.y - LIFT, road: own, soft: m.drape ? road[m.name.replace(/[EW]$/, '')] || road[m.name] : null, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), dir, ...o };
  M.shut.push({ s0: a.s, s1: c.s, side, J }); m.shut.push(end ? { s0: m.l - cut, s1: m.l + 1, J, a: m.l - (a.hand < 0 ? a.u : c.u), b: m.l - (a.hand < 0 ? c.u : a.u), own: true } : { s0: -1, s1: cut, J, a: a.hand < 0 ? a.u : c.u, b: a.hand < 0 ? c.u : a.u, own: true }); return J;
}
const near0 = (x, z) => { let b = null, m = 1e9; for (const r of roads) for (const q of r.p) { const l = (q.x - x) ** 2 + (q.z - z) ** 2; if (l < m) { m = l; b = r; } } return b; };
// all of them. name = what is on the list of junctions in the README
export const mouths = [];
{ const W = way, add = (...a) => mouths.push(mouth(...a));
  add('E', W.ring, 0, W.ring, 9, { name: 'MAIN STREET, WEST END' }); add('A', W.ring, 1, W.ring, 9, { name: 'MAIN STREET, EAST END' }); add('D', W.back, 0, W.ring, 9, { name: 'BACK STREET, WEST END' }); add('C', W.back, 1, W.ring, 9, { name: 'BACK STREET, EAST END' });
  CROSS.forEach((x, i) => { add(`${i + 1}N`, W[`cross${i}`], 0, W.ring, CORNER, { name: `CROSS STREET ${i + 1} AND OUR STREET` }); add(`${i + 1}S`, W[`cross${i}`], 1, W.back, CORNER, { name: `CROSS STREET ${i + 1} AND THE BACK STREET` }); });
  add('S', W.serviceW, 0, W.cross3, 4, { name: 'SERVICE ROAD AND CROSS STREET 4' }); add('B', W.serviceW, 1, W.ring, 5, { name: 'SERVICE ROAD, WEST SIDE' }); add('B2', W.serviceE, 0, W.ring, 5, { name: 'SERVICE ROAD, EAST SIDE' });
  add('F', W.access, 0, W.ring, 5, { name: 'THE BOTTLENECK ROAD' }); add('L', W.launch, 0, W.ring, 5, { name: 'WE LAUNCH BOATS ROAD' }); add('R', W.ridge, 0, W.ring, 5, { name: 'THE WIND TURBINES' }); add('RW', W.ridgeW, 0, W.ridge, 4, { name: 'THE FORK ON THE RIDGE' });
  add('CE', W.hill, 0, W.ring, 5, { name: 'THE CEMETERY ROAD' }); add('HA', W.haul, 1, W.ring, 5, { name: 'THE HAUL ROAD' }); add('MI', W.mill, 0, W.ring, 2, { name: 'THE LUMBER YARD' });
  add('BI', W.bunIn, 0, W.ring, 2.2, { name: 'SOGGY BUN, IN' }); add('BO', W.bunOut, 1, W.ring, 2.2, { name: 'SOGGY BUN, OUT' });
}

// ---------------------------------------------------------------- how far it is to the nearest one
const CELL = 16, FAR = 46, hash = new Map(), key = (i, j) => i * 4099 + j;
roads.forEach((r) => { for (let i = 0; i + 1 < r.p.length; i++) { const a = r.p[i], b = r.p[i + 1], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; for (let u = Math.floor((x - FAR) / CELL); u <= Math.floor((x + FAR) / CELL); u++) for (let v = Math.floor((z - FAR) / CELL); v <= Math.floor((z + FAR) / CELL); v++) { const cx = Math.max(u * CELL - x, 0, x - (u + 1) * CELL), cz = Math.max(v * CELL - z, 0, z - (v + 1) * CELL); if (cx * cx + cz * cz > FAR * FAR) continue; const k = key(u, v); let l = hash.get(k); if (!l) hash.set(k, l = []); l.push({ r, a, b, dx: b.x - a.x, dz: b.z - a.z, q: (b.x - a.x) ** 2 + (b.z - a.z) ** 2 }); } } });
// the nearest road: d = metres from its middle less half its width (so under 0 is on it), y = how high it is there. The answer is always the same object
const ans = { d: 99, y: 0, r: null, x: 0, z: 0, tx: 0, tz: 1, s: 0 };
// (old: the way it was before the cemetery, the lumber yard and the haul road, so that the trees stay where they were)
export function near(x, z, shaped = false, old = false) {
  ans.d = 99; ans.r = null; const l = hash.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!l) return ans;
  for (const g of l) { if (shaped && g.r.drape || old && g.r.late) continue; const t = clamp(((x - g.a.x) * g.dx + (z - g.a.z) * g.dz) / g.q), px = g.a.x + g.dx * t, pz = g.a.z + g.dz * t, d = Math.sqrt((x - px) ** 2 + (z - pz) ** 2) - (g.a.w + (g.b.w - g.a.w) * t); if (d < ans.d) { ans.d = d; ans.r = g.r; ans.y = g.a.y + (g.b.y - g.a.y) * t; ans.x = px; ans.z = pz; ans.tx = g.a.tx; ans.tz = g.a.tz; ans.s = g.a.s + (g.b.s - g.a.s) * t; } }
  // (the round corners where one joins another are road as well)
  // (a track that goes up over the land has its corner go up with it)
  if (ans.d > 0 && ans.d < 9) for (const m of mouths) if (x > m.x0 && x < m.x1 && z > m.z0 && z < m.z1 && !(shaped && m.m.drape) && !(old && m.soft?.late) && inside(m.poly, x, z)) { ans.d = -0.05; if (m.m.drape) ans.r = m.soft; else { ans.r = m.road; ans.y = m.y; } break; }
  return ans;
}
export const off = (x, z) => near(x, z).d, offOld = (x, z) => near(x, z, false, true).d;
// the land h, cut down or built up so a road can get through: level with it for a metre and a half either side, then a bank
const LEVEL = 1.6, BANK = 0.52;
export function cut(x, z, h) {
  const l = hash.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!l) return h; const q = near(x, z, true); if (!q.r) return h;
  const o = Math.max(0, q.d - LEVEL), most = o * BANK * sst(-1, 9, o) + 0.02 * o, dh = h - q.y, k = o > 30 ? sst(FAR - 6, 30, q.d) : 1; return Math.abs(dh) <= most ? h : q.y + Math.sign(dh) * (most + (Math.abs(dh) - most) * (1 - k));
}
// ... and the top of the road itself, which is what you drive on
export function top(x, z, h) { const q = near(x, z); if (q.d > 0.7) return h; const y = q.r.drape ? h + 0.03 : q.y + LIFT; return q.d < 0 ? y : h + (y - h) * sst(0.7, 0, q.d); }

// ---------------------------------------------------------------- the way along them
// every step of every road, joined up, and how far each one is from somewhere (ends = [[x, z, metres already], ...])
const nodes = roads.flatMap((r) => { const l = r.p.map((q) => ({ x: q.x, z: q.z, r, to: [] })); l.forEach((n, i) => { if (i) { const m = Math.hypot(n.x - l[i - 1].x, n.z - l[i - 1].z); n.to.push([l[i - 1], m]); l[i - 1].to.push([n, m]); } }); return l; });
for (const r of roads) for (const q of [r.p[0], r.p[r.p.length - 1]]) { const me = nodes.find((n) => n.r === r && n.x === q.x && n.z === q.z); for (const o of roads) if (o !== r) { let b = null, m = 5; for (const n of nodes) if (n.r === o) { const l = Math.hypot(n.x - me.x, n.z - me.z); if (l < m) { m = l; b = n; } } if (b) { b.to.push([me, m]); me.to.push([b, m]); } } }
// (the gravel one goes straight across the county road, not only up to it)
for (const r of roads) if (r.drape) for (const o of roads) if (!o.drape) { let a = null, b = null, m = 3; for (const p of nodes) if (p.r === r) for (const q of nodes) if (q.r === o) { const l = Math.hypot(p.x - q.x, p.z - q.z); if (l < m) { m = l; a = p; b = q; } } if (a && !a.to.some(([n]) => n === b)) { a.to.push([b, m]); b.to.push([a, m]); } }
export function measure(ends) {
  const far = new Map(), next = new Map(), open = []; for (const [x, z, m = 0] of ends) { let b = nodes[0], q = 1e9; for (const n of nodes) { const l = Math.hypot(n.x - x, n.z - z); if (l < q) { q = l; b = n; } } if (!(far.get(b) <= m + q)) { far.set(b, m + q); open.push(b); } }
  while (open.length) { let k = 0; for (let i = 1; i < open.length; i++) if (far.get(open[i]) < far.get(open[k])) k = i; const n = open.splice(k, 1)[0]; for (const [o, m] of n.to) { const l = far.get(n) + m; if (l < (far.get(o) ?? 1e9)) { far.set(o, l); next.set(o, n); if (!open.includes(o)) open.push(o); } } }
  const at = (x, z) => { let b = nodes[0], q = 1e18; for (const n of nodes) { const l = (n.x - x) ** 2 + (n.z - z) ** 2; if (l < q) { q = l; b = n; } } return [b, Math.sqrt(q)]; };
  return { far: (x, z) => { const [b, q] = at(x, z); return (far.get(b) ?? 1e9) + q; }, step(x, z, ahead = 16) { let [b, q] = at(x, z); if (q > 9) return b; for (let l = 0; l < ahead && next.has(b);) { const o = next.get(b); l += Math.hypot(o.x - b.x, o.z - b.z); b = o; } return b; } };
}

// ---------------------------------------------------------------- where they meet
// every junction: where, and the ways out of it (which = the road, dir = 1 along it, -1 back). signs point to `to`
export const junctions = [
  { id: 'A', name: 'MAIN STREET, EAST END', x: 194, z: Z1, post: [201.6, Z1 - 9] }, { id: 'B', name: 'SERVICE ROAD', x: 194, z: 64, post: [201.4, 72.4] }, { id: 'C', name: 'BACK STREET, EAST END', x: 194, z: Z2, post: [201.6, Z2 + 9] },
  { id: 'D', name: 'BACK STREET, WEST END', x: -193, z: Z2, post: [-200.8, Z2 + 9] }, { id: 'E', name: 'MAIN STREET, WEST END', x: -203, z: Z1, post: [-212, Z1 - 8] }, { id: 'F', name: 'THE BOTTLENECK ROAD', x: -180, z: Z1, post: [-187.4, Z1 - 8.4] },
  { id: 'G', name: 'STADIUM', x: 76, z: -366.3, post: [84.4, -374] }, { id: 'H', name: 'THE WOODS', x: -20, z: -92, post: null }, { id: 'I', name: 'THE QUARRY', x: 27, z: -154, post: null },
];
