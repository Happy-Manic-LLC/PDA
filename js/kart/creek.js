// Go-kart test: LITTLE FIZZ CREEK, in numbers. It comes out of the lake past the service road, goes under the roads and round the back of
// the neighborhood, through the woods past the beavers (that piece is north.js's), along the front of THE BOTTLENECK, and out to
// the river. Here: where it runs, how wide and how deep, how it cuts the land (every place asks carve() for its own piece), and
// how much water is over any point. creekview.js draws it. It imports only numbers.
import { bridges, culvert, lake } from './sites.js';
import { PIER } from './jobplan.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
// [x, z, half its width, how deep in the middle, how wide its banks are, how high the water stands (climbs evenly between two that say)]
// (0.2 deep is a ford: the kart splashes over. Past about 0.6 the kart floats)
export const EAST = [[224, 136, 3.4, 0.7, 5, lake.y], [215, 114, 2.4, 0.3, 5], [207, 96, 2.5, 0.75, 5], [194, 85, 2.9, 1.5, 4.5], [184, 79, 2.4, 0.7, 4.5], [178.4, 71, 1.9, 0.28, 4], [177.6, 64, 1.5, 0.3, 3.5], [178.4, 56, 1.9, 0.28, 4], [179.4, 47, 2.7, 0.17, 5], [176, 34.8, 2.3, 0.85, 4], [173.4, 22, 2.4, 0.5, 4.5], [173.6, 11, 2.2, 0.34, 4.5], [176, -8, 3.0, 0.17, 5], [171, -29, 2.2, 0.36, 4.5], [150, -41, 2.5, 0.3, 4.5], [120, -43, 3.0, 0.16, 5], [101, -49, 3.2, 1.25, 4.5], [84, -58, 2.2, 0.34, 4], [76, -72, 2.7, 0.17, 4.5], [72, -85, 2.1, 0.34, 4], [64, -90, 1.9, 0.32, 3], [56, -86, 1.8, 0.36, 2.6, -0.33]];
export const WEST = [[-60, -33, 1.75, 0.38, 2.6, -0.21], [-80, -32.8, 1.7, 0.3, 2], [-112, -32.6, 1.7, 0.3, 2], [-140, -32.4, 1.7, 0.26, 2], [-159.5, -32, 2.3, 0.15, 2.6], [-171, -31, 1.8, 0.26, 2], [-178.5, -26.5, 1.8, 0.3, 2.6, -0.5], [-188, -18, 2.2, 0.36, 4.5], [-206, -10, 2.4, 0.3, 5], [-232, -13, 3.0, 0.16, 5.5], [-258, -4, 2.3, 0.4, 5], [-285, -12, 3.0, 0.17, 5.5, -0.85], [-312, -8, 2.5, 0.9, 5], [-336, -22, 2.5, 0.35, 5], [-360.6, -34, 3.0, 1.5, 5], [-381, -40, 3.0, 0.4, 5.5, -1.35], [-399, -45, 4.2, 0.8, 7, -1.7]];
const STEP = 1.5;
function curve(P) {
  const o = [], n = P.length, g = (i) => P[clamp(i, 0, n - 1)], lv = []; { let a = 0; for (let i = 1; i < n; i++) if (P[i][5] !== undefined) { for (let k = a; k <= i; k++) lv[k] = lerp(P[a][5], P[i][5], (k - a) / (i - a)); a = i; } }
  for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / STEP)); for (let q = 0; q < k; q++) { const t = q / k, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t), e = t * t * (3 - 2 * t); o.push({ x: f(0), z: f(1), w: lerp(b[2], c[2], e), dp: lerp(b[3], c[3], e), bk: lerp(b[4], c[4], e), y: lerp(lv[i], lv[i + 1], t) }); } }
  const l = P[n - 1]; o.push({ x: l[0], z: l[1], w: l[2], dp: l[3], bk: l[4], y: lv[n - 1] });
  let s = 0; o.forEach((p, i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], m = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / m; p.tz = (b.z - a.z) / m; if (i) s += Math.hypot(p.x - a.x, p.z - a.z) * (i === o.length - 1 ? 1 : 1); p.s = i ? o[i - 1].s + Math.hypot(p.x - o[i - 1].x, p.z - o[i - 1].z) : 0; }); void s; return o;
}
// both run the way the water does
export const east = curve(EAST), west = curve(WEST);

const CELL = 12, FAR = 17, hash = new Map(), key = (i, j) => i * 4099 + j;
for (const [P, id] of [[east, 0], [west, 1]]) for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, dx = b.x - a.x, dz = b.z - a.z; for (let u = Math.floor((x - FAR) / CELL); u <= Math.floor((x + FAR) / CELL); u++) for (let v = Math.floor((z - FAR) / CELL); v <= Math.floor((z + FAR) / CELL); v++) { const k = key(u, v); let l = hash.get(k); if (!l) hash.set(k, l = []); l.push({ a, b, dx, dz, q: dx * dx + dz * dz || 1, id }); } }
// the nearest piece of it: d = metres from its middle. Always the same object; d is 99 if there is none about
const ans = { d: 99, w: 0, dp: 0, bk: 0, y: 0, s: 0, tx: 0, tz: 1, id: 0 };
export function at(x, z) {
  ans.d = 99; const l = hash.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!l) return ans; let best = 1e9, g = null, gt = 0;
  for (const o of l) { const t = clamp(((x - o.a.x) * o.dx + (z - o.a.z) * o.dz) / o.q), d = (o.a.x + o.dx * t - x) ** 2 + (o.a.z + o.dz * t - z) ** 2; if (d < best) { best = d; g = o; gt = t; } }
  const { a, b } = g; ans.d = Math.sqrt(best); ans.w = a.w + (b.w - a.w) * gt; ans.dp = a.dp + (b.dp - a.dp) * gt; ans.bk = a.bk + (b.bk - a.bk) * gt; ans.y = a.y + (b.y - a.y) * gt; ans.s = a.s + (b.s - a.s) * gt; ans.tx = a.tx; ans.tz = a.tz; ans.id = g.id; return ans;
}
// the lake: metres out from its shore (under 0 is in it), with a shore that is not quite round
export function shore(x, z) { const dx = x - lake.x, dz = z - lake.z; if (Math.abs(dx) > lake.rx + 14 || Math.abs(dz) > lake.rz + 14) return 99; const a = Math.atan2(dz / lake.rz, dx / lake.rx), r = Math.hypot(dx / lake.rx, dz / lake.rz), e = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5 - 0.6); return (r - e) * Math.hypot(dx, dz) / Math.max(r, 0.05); }

// ---------------------------------------------------------------- the land h with the creek cut into it
const bed = (h, y, d, w, dp, bk) => { if (d < w) return Math.min(h, y - dp * (1 - (d / w) ** 2.4) - 0.02); const o = d - w; if (o > bk * 2) return h; const lip = y + 0.3 * Math.min(o, 1.3), t = sst(0.15, bk, o); let q = lerp(lip, h, t); const low = y + 0.26 * sst(0, 1, o); if (q < low) q = lerp(low, q, sst(bk, bk * 2, o)); return q; };
const piped = (x, z) => (Math.abs(x - culvert.x) < 14 ? sst(culvert.half + 0.5, culvert.half + 2.2, Math.abs(z - culvert.z)) : 1);
export function carve(x, z, h) {
  const q = at(x, z); if (q.d < q.w + q.bk * 2) { const k = piped(x, z); if (k > 0) { const c = bed(h, q.y, q.d, q.w, q.dp, q.bk); h = k < 1 ? lerp(h, c, k) : c; } }
  const s = shore(x, z); if (s < 9) { if (s < 0) h = Math.min(h, lake.y - 0.03 - lake.deep * sst(0, -9, s)); else { const t = sst(0.2, 7, s), lip = lake.y + 0.12 * Math.min(s, 2.4), low = lerp(lake.y + 0.22 * sst(0, 1.5, s), h, sst(4, 9, s)); h = Math.max(lerp(lip, h, t), Math.min(low, lake.y + 0.4)); const q2 = at(x, z); if (q2.d < q2.w + 2) h = Math.min(h, bed(9, q2.y, q2.d, q2.w, q2.dp, q2.bk)); } }
  return h;
}
// the top of the water at x, z (null = none), and how deep it is over the ground there
export function level(x, z) { if (shore(x, z) < 0.6) return lake.y; const q = at(x, z); return q.d < q.w + 0.5 && piped(x, z) > 0.5 ? q.y + swell(q.id, q.s) : null; }
export const wet = (x, z, ground) => { const y = level(x, z); return y === null ? 0 : Math.max(0, y - ground); };
// 8 = in the water, 9 = a gravel bar by a ford, -1 = neither
export function surf(x, z) { if (shore(x, z) < -0.4) return 8; const q = at(x, z); if (piped(x, z) < 0.6) return -1; if (q.d < q.w - 0.35) return 8; return q.dp < 0.22 && q.d < q.w + 2.2 ? 9 : -1; }
// how close is running water? (for the sound of it, and for keeping things out)
export const dist = (x, z) => Math.min(at(x, z).d - ans.w, shore(x, z));
export const clears = (x, z, m) => dist(x, z) > m;

// ---------------------------------------------------------------- the beavers' wave goes on down it (pond.js moves it; only the west half is downstream)
export const wave = { on: false, s: 0, amp: 0, from: 0 };
export function swell(id, s) { if (!wave.on || id !== 1) return 0; const q = s + wave.from - wave.s; return q > 9 || q < -30 ? 0 : wave.amp * (q > 0 ? Math.exp(-q * q / 1.6) : Math.exp(q / 6.5)); }
export { bridges, culvert, lake };

// ---------------------------------------------------------------- planks you can drive on: the little bridge in the woods, and the dock
// each runs along (ux, uz) from its middle, hl long and hw wide each way, `y(u)` high. up = it is still there
export const plank = { x: 25.9, z: -61.6, ux: 0.9, uz: 0.436, hl: 4.7, hw: 1.05, up: true, y: (u) => 0.34 - 0.24 * (u / 4.7) ** 2 };
export const dock = { x: lake.x - lake.rx * 0.93 + 3.4, z: lake.z + 1.5, ux: 1, uz: 0, hl: 6, hw: 1.15, up: true, y: () => 0.42 };
// (and the long one by the ramp of WE LAUNCH BOATS: jobplan.js)
export const pier = { x: PIER.x, z: PIER.z, ux: 0, uz: 1, hl: PIER.hl, hw: PIER.hw, up: true, y: () => PIER.y };
export const decks = [plank, dock, pier];
export function deck(x, z, m = 0) { for (const o of decks) { if (!o.up) continue; const dx = x - o.x, dz = z - o.z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue; const u = dx * o.ux + dz * o.uz, v = -dx * o.uz + dz * o.ux; if (Math.abs(u) < o.hl + m && Math.abs(v) < o.hw + m) return o; } return null; }
export const deckY = (o, x, z) => o.y((x - o.x) * o.ux + (z - o.z) * o.uz);
