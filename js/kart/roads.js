// Go-kart test: the roads between everything. One county road goes right round the outside; the two streets run out to it at both
// ends, a gravel service road goes from the back alley to the PROVING GROUNDS, and a dirt one from our street to THE BOTTLENECK.
// Only numbers, so everybody else can ask it: where a road goes, how high it is along its way, and how
// the ground is cut or banked up to meet it (heights in metres; x runs right, z towards you). county.js is the land round them.
import { hump } from './sites.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const HOME = { x0: -160, x1: 160, z0: -28, z1: 138 };                    // our two streets, hedge to hedge: no county road comes in here
export const atHome = (x, z) => x > HOME.x0 && x < HOME.x1 && z > HOME.z0 && z < HOME.z1;
// where the proving grounds begin (grounds.js): everything right of here, in front of the stadium's ridge
export const PG = { x: 380, west: 204, north: -236 }, inGrounds = (x, z) => x > PG.west && z > PG.north;

// ---------------------------------------------------------------- where they go
// [x, z] or [x, z, height]: between two that say how high, it climbs evenly, with the corners rubbed off
const DEF = {
  north: { w: 4.3, kind: 'road', p: [[194, 25.7, 0], [195, -30], [194, -90, 0], [191, -150], [184, -205], [166, -250], [132, -281], [100, -300, -21.6], [86, -319], [81, -340], [76, -366.3, -22]] },
  top: { w: 4.3, kind: 'road', p: [[76, -366.3, -22], [70, -386, -21.8], [52, -409], [20, -418], [-40, -418], [-100, -417], [-150, -406, 7.6], [-192, -378], [-220, -335, 8], [-234, -285], [-240, -230, 5], [-254, -185], [-284, -162, 0.6], [-322, -156, 0], [-350, -139], [-364, -98], [-364, -50], [-352, -8], [-318, 14], [-275, 23], [-228, 25.7, 0]] },
  west: { w: 4.3, kind: 'road', p: [[-228, 25.7, 0], [-205, 42], [-195, 70], [-193, 100.7, 0]] },
  south: { w: 4.3, kind: 'road', p: [[-193, 100.7, 0], [-191, 130], [-176, 155], [-145, 166], [0, 168], [145, 166], [178, 155], [192, 130], [194, 100.7, 0]] },
  east: { w: 4.3, kind: 'road', p: [[194, 100.7, 0], [194, 64], [194, 25.7, 0]] },
  mainE: { w: 4.3, kind: 'road', p: [[158, 25.7, -0.12], [170, 25.7, 0], [194, 25.7, 0]] }, mainW: { w: 4.3, kind: 'road', p: [[-158, 25.7, -0.12], [-170, 25.7, 0], [-228, 25.7, 0]] },
  backE: { w: 4.3, kind: 'road', p: [[158, 100.7, -0.12], [170, 100.7, 0], [194, 100.7, 0]] }, backW: { w: 4.3, kind: 'road', p: [[-158, 100.7, -0.12], [-170, 100.7, 0], [-193, 100.7, 0]] },
  service: { w: 3.4, kind: 'gravel', drape: true, p: [[150, 64], [194, 64], [236, 64]] },
  access: { w: 2.7, kind: 'dirt', drape: true, p: [[-180, 25.7], [-181, 5], [-176, -14], [-165, -28], [-150, -39], [-120, -42], [-90, -44], [-68, -56]] },
  // round to WE LAUNCH BOATS, on the far side of the lake (jobplan.js)
  launch: { w: 3.1, kind: 'gravel', drape: true, p: [[177, 156], [188, 166], [200, 173.5], [213, 177]] },
  // up to the wind turbines, and along the ridge both ways
  ridge: { w: 2.9, kind: 'gravel', drape: true, p: [[-163, -399], [-173, -410], [-170, -424], [-154, -435], [-134, -439], [-114, -436]] }, ridgeW: { w: 2.9, kind: 'gravel', drape: true, p: [[-172, -412], [-184, -425], [-204, -429], [-226, -418], [-246, -402]] },
};
const STEP = 2;
function curve(P) {
  const o = [], n = P.length, g = (i) => P[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / STEP)); for (let q = 0; q < k; q++) { const t = q / k, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push({ x: f(0), z: f(1), key: q ? undefined : b[2] }); } }
  o.push({ x: P[n - 1][0], z: P[n - 1][1], key: P[n - 1][2] }); return o;
}
export const roads = Object.entries(DEF).map(([name, D]) => {
  const p = curve(D.p), n = p.length; let l = 0; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], m = Math.hypot(b.x - a.x, b.z - a.z); q.tx = (b.x - a.x) / m; q.tz = (b.z - a.z) / m; if (i) l += Math.hypot(q.x - a.x, q.z - a.z); q.s = l; });
  if (!D.drape) { let a = 0; const raw = new Float64Array(n); for (let i = 1; i < n; i++) if (p[i].key !== undefined) { for (let k = a; k <= i; k++) raw[k] = p[a].key + (p[i].key - p[a].key) * (p[k].s - p[a].s) / (p[i].s - p[a].s); a = i; } p.forEach((q, i) => { const r = Math.min(14, i, n - 1 - i); let s = 0; for (let k = -r; k <= r; k++) s += raw[i + k]; q.y = s / (2 * r + 1) + hump(name, q.x, q.z); }); } else p.forEach((q) => { q.y = 0; });
  return { name, w: D.w, kind: D.kind, drape: !!D.drape, p, l };
});
export const road = Object.fromEntries(roads.map((r) => [r.name, r]));

// ---------------------------------------------------------------- how far it is to the nearest one
const CELL = 16, FAR = 46, hash = new Map(), key = (i, j) => i * 4099 + j;
roads.forEach((r) => { for (let i = 0; i + 1 < r.p.length; i++) { const a = r.p[i], b = r.p[i + 1], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; for (let u = Math.floor((x - FAR) / CELL); u <= Math.floor((x + FAR) / CELL); u++) for (let v = Math.floor((z - FAR) / CELL); v <= Math.floor((z + FAR) / CELL); v++) { const cx = Math.max(u * CELL - x, 0, x - (u + 1) * CELL), cz = Math.max(v * CELL - z, 0, z - (v + 1) * CELL); if (cx * cx + cz * cz > FAR * FAR) continue; const k = key(u, v); let l = hash.get(k); if (!l) hash.set(k, l = []); l.push({ r, a, b, dx: b.x - a.x, dz: b.z - a.z, q: (b.x - a.x) ** 2 + (b.z - a.z) ** 2 }); } } });
// the nearest road: d = metres from its middle less half its width (so under 0 is on it), y = how high it is there. The answer is always the same object
const ans = { d: 99, y: 0, r: null, x: 0, z: 0, tx: 0, tz: 1, s: 0 };
export function near(x, z, shaped = false) {
  ans.d = 99; ans.r = null; const l = hash.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!l) return ans;
  for (const g of l) { if (shaped && g.r.drape) continue; const t = clamp(((x - g.a.x) * g.dx + (z - g.a.z) * g.dz) / g.q), px = g.a.x + g.dx * t, pz = g.a.z + g.dz * t, d = Math.sqrt((x - px) ** 2 + (z - pz) ** 2) - g.r.w; if (d < ans.d) { ans.d = d; ans.r = g.r; ans.y = g.a.y + (g.b.y - g.a.y) * t; ans.x = px; ans.z = pz; ans.tx = g.a.tx; ans.tz = g.a.tz; ans.s = g.a.s + (g.b.s - g.a.s) * t; } }
  return ans;
}
export const off = (x, z) => near(x, z).d;
// the land h, cut down or built up so a road can get through: level with it for a metre and a half either side, then a bank
const LEVEL = 1.6, BANK = 0.52;
export function cut(x, z, h) {
  const l = hash.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!l) return h; const q = near(x, z, true); if (!q.r) return h;
  const o = Math.max(0, q.d - LEVEL), most = o * BANK * sst(-1, 9, o) + 0.02 * o, dh = h - q.y, k = o > 30 ? sst(FAR - 6, 30, q.d) : 1; return Math.abs(dh) <= most ? h : q.y + Math.sign(dh) * (most + (Math.abs(dh) - most) * (1 - k));
}
// ... and the top of the road itself, which is what you drive on
export const LIFT = 0.05;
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
  { id: 'A', name: 'MAIN STREET, EAST END', x: 194, z: 25.7, post: [201.6, 17.2] }, { id: 'B', name: 'SERVICE ROAD', x: 194, z: 64, post: [201.4, 72.4] }, { id: 'C', name: 'BACK STREET, EAST END', x: 194, z: 100.7, post: [201.6, 109] },
  { id: 'D', name: 'BACK STREET, WEST END', x: -193, z: 100.7, post: [-200.8, 109] }, { id: 'E', name: 'MAIN STREET, WEST END', x: -228, z: 25.7, post: [-233, 34.6] }, { id: 'F', name: 'THE BOTTLENECK ROAD', x: -180, z: 25.7, post: [-187.4, 17.4] },
  { id: 'G', name: 'STADIUM', x: 76, z: -366.3, post: [84.4, -374] }, { id: 'H', name: 'THE WOODS', x: -20, z: -92, post: null }, { id: 'I', name: 'THE QUARRY', x: 27, z: -154, post: null },
];
