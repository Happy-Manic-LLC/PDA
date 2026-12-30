// Go-kart test: the beavers' pond, in numbers. Where the dam stands, how high the water behind it is, and how deep that makes
// any point in the woods. dam.js moves the water and draws it; world.js asks here what is under a wheel; the vehicles ask how
// deep they are in.
import { N, creek, creekDist, creekY, groundN } from './north.js';
import * as CREEK from './creek.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the dam: a long low wall over the creek, bowed against the flow
// v runs along it (metres, 0 = the middle of the creek), u across it (+ = downstream)
export const AT = 54, C = creek[AT], V0 = -4.9, V1 = 4.4, BOW = 1.1;
export const line = (v, u = 0) => { const b = u - BOW * (1 - (v / 5.4) ** 2); return { x: C.x - C.tz * v + C.tx * b, z: C.z + C.tx * v + C.tz * b }; };
// where a point is, against the dam: v along it, u in front of it or behind
export const from = (x, z) => { const dx = x - C.x, dz = z - C.z, v = -dx * C.tz + dz * C.tx; return { v, u: dx * C.tx + dz * C.tz + BOW * (1 - (v / 5.4) ** 2) }; };

// ---------------------------------------------------------------- the water
export const LOW = -0.53, RISE = [0, 0.03, 0.17, 0.44, 0.66];          // the creek's own level at the crossing, and how far above it the pond stands at each stage
export const P = { level: LOW, stage: 0, time: 0 };
// the grid: for every spot, the lowest water level that reaches it (water comes from the crossing, and has to find a way there)
export const G = { x0: 10, z0: -70, nx: 61, nz: 61, st: 0.5 };
const fill = new Float32Array(G.nx * G.nz).fill(9);
{
  const h = (k) => { const x = G.x0 + (k % G.nx) * G.st, z = G.z0 + ((k / G.nx) | 0) * G.st, { u, v } = from(x, z); return Math.abs(u) < 0.45 && v > V0 - 1.6 && v < V1 + 1.6 ? 5 : groundN(x, z); };
  const k0 = Math.round((-61.2 - G.z0) / G.st) * G.nx + Math.round((26 - G.x0) / G.st), open = [k0]; fill[k0] = h(k0);
  while (open.length) {
    let b = 0; for (let i = 1; i < open.length; i++) if (fill[open[i]] < fill[open[b]]) b = i; const k = open[b]; open[b] = open[open.length - 1]; open.pop(); if (fill[k] > 0.6) break; const i = k % G.nx, j = (k / G.nx) | 0;
    for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + c; if (I < 0 || J < 0 || I >= G.nx || J >= G.nz) continue; const q = J * G.nx + I, w = Math.max(fill[k], h(q)); if (w < fill[q] - 1e-6) { fill[q] = w; open.push(q); } }
  }
}
export const fillAt = (i, j) => fill[j * G.nx + i];
export const inside = (x, z) => x > G.x0 && x < G.x0 + (G.nx - 1) * G.st && z > G.z0 && z < G.z0 + (G.nz - 1) * G.st;
// how deep the pond is here (0 = dry, or not reached by it)
export function wet(x, z) { if (!inside(x, z)) return 0; const f = fill[Math.round((z - G.z0) / G.st) * G.nx + Math.round((x - G.x0) / G.st)]; return P.level > f ? Math.max(0, P.level - groundN(x, z)) : 0; }
// the top of whatever water is here, pond or creek; null = none
export function waterY(x, z) { if (x < -59 || x > 57) return CREEK.level(x, z); if (wet(x, z) > 0.02) return P.level; if (x > -58 && x < 54 && z > -86 && z < -30 && creekDist(x, z) < 2) { const y = creekY(x, z); if (y > groundN(x, z) + 0.05) return y; } return null; }
// a kart is mostly tyres and hope: past about 0.6 m it stops touching the bottom
export const DRAFT = 0.45, DEEP = 0.6;
export function afloat(x, z, ground) { const w = wet(x, z); if (w < 0.5) return ground; return ground + (P.level - DRAFT + 0.018 * Math.sin(P.time * 2.3 + x * 0.6) - ground) * sst(0.5, 0.72, w); }
export const levelOf = (stage, rise = 1) => LOW + RISE[stage] * rise;

// ---------------------------------------------------------------- the burst: a wave that runs down the creek from the gap
// (it goes on past the woods, all the way to the river: s runs on along creek.js's west half)
export const wave = { on: false, s: 0, t: 0, amp: 0, power: 0 }, S0 = AT * 0.9, LAST = CREEK.west[CREEK.west.length - 1].s; CREEK.wave.from = creek[creek.length - 1].s;
export const hump = (s) => { if (!wave.on) return 0; const q = s - wave.s; return wave.amp * (q > 0 ? Math.exp(-q * q / 1.6) : Math.exp(q / 6.5)); };
// which way the water is pulling at x, z, and how hard (metres a second, a second)
const pull = { x: 0, z: 0, k: 0 };
export function current(x, z) {
  pull.k = 0; if (wave.on && x < -59) { const q = CREEK.at(x, z); if (q.d < q.w + 1.4 && q.id === 1) { const h = hump(q.s + CREEK.wave.from); if (h > 0.05) { pull.x = q.tx; pull.z = q.tz; pull.k = 30 * h; } } return pull; }
  if (!wave.on || x > 48 || z < -90 || z > -28 || x < -60) return pull;
  if (wave.t < 4.2 && wet(x, z) > 0.06) { const p = line(0, 0.5), dx = p.x - x, dz = p.z - z, l = Math.hypot(dx, dz) || 1; pull.x = dx / l; pull.z = dz / l; pull.k = 9 * clamp(1.25 - l / 24) * sst(4.2, 2.6, wave.t); return pull; }
  if (creekDist(x, z) < 3.2) { let b = 9e9, q = null; for (let i = AT - 2; i < creek.length; i += 2) { const c = creek[i], e = (c.x - x) ** 2 + (c.z - z) ** 2; if (e < b) { b = e; q = c; } } if (!q || q.s < S0 - 2) return pull; const h = hump(q.s); if (h > 0.05) { pull.x = q.tx; pull.z = q.tz; pull.k = 30 * h; } }
  return pull;
}
export { creek, creekY, creekDist, N };
