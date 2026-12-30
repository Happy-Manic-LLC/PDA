// Go-kart test: the valley behind the quarry, and the road down into it. Up the quarry's right-hand hill climb, across the
// rim, past a ROAD CLOSED sign, over the edge: and there it all is, down at the bottom (bowl.js). This file is the numbers:
// the road's height, the hills, the jumps on the way, the trees, the parked cars and the signs. valleyview.js draws it.
import { rng } from './mesh.js';
import { N, TOP, hill, prof, span, pick, bermOn, GRASS, TRAIL, LEAVES } from './north.js';
import { AT, X0, arch } from './bowl.js';
import { bigH, bigAt, keepOff } from './bighill.js';
import { cut, off, near } from './roads.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, soft = (t) => { t = clamp(t); return t - Math.sin(t * 6.28319) / 6.28319 * 0.6; };
export const V = { x0: N.x0, x1: X0, z0: -470, z1: N.z0 }, HWY = 5.5;          // the land, and half the road's width
export const inValley = (x, z) => z < V.z1 && x <= X0;

// how high the road is along its length: level on the rim, down the side of the hill, nearly level round the hairpin, and
// down the long straight to the arch. (Corners in the profile are rubbed smooth over 26 m)
const at = (x, z) => hill.reduce((a, p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; return d < a[1] ? [i, d] : a; }, [0, 1e9])[0], LAST = hill.length - 1;
const KEYS = [[0, TOP], [hill.findIndex((p) => p.z < V.z1 - 2), TOP], [at(-24, -309), -4.6], [at(-35, -352), -6.4], [at(86, -366.3), AT.y], [LAST, AT.y]];
const raw = hill.map((_, i) => { const k = Math.max(0, KEYS.findIndex((q, n) => n && i <= q[0]) - 1), a = KEYS[k], b = KEYS[k + 1]; return lerp(a[1], b[1], (i - a[0]) / Math.max(1, b[0] - a[0])); });
export const roadY = raw.map((_, i) => { let s = 0; for (let k = -16; k <= 16; k++) s += raw[clamp(i + k, 0, LAST)]; return s / 33; });
export const CREST = KEYS[1][0], BEND = KEYS[2][0];

// the jumps on it: they run downhill, so they throw you further than they look. off = to the driver's right
const jump = (x, z, h, len, hw, off = 0) => { const p = pick(hill, x, z); return { ...p, x: p.x - p.tz * off, z: p.z + p.tx * off, h, len, hw }; };
export const vJumps = [jump(27, -281, 1.25, 1.5, 6), jump(-3, -293.5, 1.5, 1.7, 6), jump(-2, -366, 1.5, 1.7, 6), jump(36, -366.3, 2.3, 1.9, 3.1, -2.2)];
export const vBerms = [{ name: 'the hairpin', p: span(hill, [-14, -301], [-22, -362]), side: 1, h: 2.9, w: HWY, bin: 3.4, bout: 2.6 }].map((b) => { let cx = 0, cz = 0; for (const q of b.p) { cx += q.x / b.p.length; cz += q.z / b.p.length; } return { ...b, cx, cz, R: Math.max(...b.p.map((q) => Math.hypot(q.x - cx, q.z - cz))) + b.w + 7.5 }; });
{ const b = vBerms[0], m = b.p[b.p.length >> 1]; if (((b.cx - m.x) * -m.tz + (b.cz - m.z) * m.tx) * b.side > 0) b.side = -b.side; }          // (the bank belongs on the outside of the turn)
export const bermV = (x, z) => (z < -285 ? bermOn(vBerms, x, z) : null);

// ---------------------------------------------------------------- the ground, on a one-metre grid
const nx = V.x1 - V.x0 + 1, nz = V.z1 - V.z0 + 1, H = new Float32Array(nx * nz), D = new Float32Array(nx * nz).fill(99), SU = new Uint8Array(nx * nz);
const nearRoad = new Int16Array(nx * nz).fill(-1); hill.forEach((p, q) => { if (p.z > V.z1 + 16) return; const r = 15; for (let j = Math.max(0, Math.ceil(p.z - r - V.z0)); j <= Math.min(nz - 1, p.z + r - V.z0); j++) for (let i = Math.max(0, Math.ceil(p.x - r - V.x0)); i <= Math.min(nx - 1, p.x + r - V.x0); i++) { const d = Math.hypot(V.x0 + i - p.x, V.z0 + j - p.z), k = j * nx + i; if (d < D[k]) { D[k] = d; nearRoad[k] = q; } } });
// the hillside down from the rim, a floor that tips toward the arch, and higher ground on the two far sides
export const wild = (x, z) => lerp(TOP, lerp(-6, AT.y, soft((x + 42) / 126)), soft((V.z1 - 2 - z) / 66)) + 15 * sst(-60, -94, x) * sst(-262, -300, z) + 17 * sst(-426, -466, z) * sst(92, 60, x) + sst(-250, -262, z) * sst(X0 - 1, X0 - 14, x) * (0.5 * Math.sin(x * 0.13 + 1) * Math.sin(z * 0.11) + 0.16 * Math.sin(x * 0.41 - z * 0.33));
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const x = V.x0 + i, z = V.z0 + j, k = j * nx + i, d = D[k]; let h = wild(x, z), s = Math.sin(x * 0.07 + 2) * Math.sin(z * 0.09) > 0.25 ? LEAVES : GRASS;
  { const b = bigAt(x, z); h = bigH(x, z, h); if (b) s = b === 'side' ? 10 : TRAIL; }
  if (d < 14) { const q = nearRoad[k], p = hill[q], along = (x - p.x) * p.tx + (z - p.z) * p.tz, y = q < LAST ? lerp(roadY[q], roadY[Math.min(LAST, q + 1)], clamp(along / 0.8)) : roadY[q]; h = lerp(h, y, sst(HWY + 7.5, HWY + 0.6, d)); if (d < HWY) s = TRAIL; }
  { const b = bermV(x, z); if (b) { h += b.h; if (b.h > 0.05) s = TRAIL; } }
  for (const J of vJumps) { const dx = x - J.x, dz = z - J.z; if (dx * dx + dz * dz > 200) continue; h += J.h * prof((dx * J.tx + dz * J.tz) / J.len) * sst(J.hw + 1.8, J.hw - 0.4, Math.abs(-dx * J.tz + dz * J.tx)); }
  H[k] = cut(x, z, h); SU[k] = s;          // (the county road goes round the bottom of it: roads.js)
}
const bil = (g, x, z) => { const fx = clamp(x - V.x0, 0, nx - 1.001), fz = clamp(z - V.z0, 0, nz - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * nx + i; return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + nx] * (1 - a) + g[k + nx + 1] * a) * b; };
export const heightV = (x, z) => bil(H, x, z), roadDist = (x, z) => bil(D, x, z);
export const surfV = (x, z) => SU[clamp(Math.round(z - V.z0), 0, nz - 1) * nx + clamp(Math.round(x - V.x0), 0, nx - 1)];
export const starts = { valley: (() => { const p = hill[CREST - 14]; return { x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz) }; })() };
// how far along the road a point is (its nearest step): for the way home, and for how near the crowd sounds
export const along = (x, z) => at(x, z);

// ---------------------------------------------------------------- what stands on it
// three wrecks behind the last ramp (to one side: there has to be a clear lane for the way home), and the people who came to watch and will be walking home
const last = vJumps[3];
export const cars = [...[13.5, 16.4, 19.3].map((u, i) => ({ type: ['sedan', 'pickup', 'hatch'][i], paint: 2 + i, x: last.x + u, z: last.z + 4.9 + (i - 1) * 0.3, yaw: i % 2 ? Math.PI : 0.04 })), ...[[34, -343], [40.4, -342.6], [46.8, -343.3], [59.5, -343], [66, -342.4], [37, -331], [50, -331.4], [56.4, -330.8], [69, -331.2]].map(([x, z], i) => ({ type: ['pickup', 'wagon', 'hatch', 'sedan', 'pvan', 'pickup', 'dvan', 'sedan', 'wagon'][i], x, z, yaw: (i % 2 ? Math.PI : 0) + Math.sin(i * 7) * 0.07 }))];
export const lot = { x0: 26, x1: 76, z0: -349, z1: -325 };
// the signs: where each stands (which way = the heading of somebody reading it). What they say: "signs" in config/kart-run.json
const by = (P, x, z, off) => { const p = pick(P, x, z); return { x: p.x - p.tz * off, z: p.z + p.tx * off, yaw: Math.atan2(p.tx, p.tz) }; };
export const posts = { poster: { x: -26.4, z: -91.6, yaw: -1.75 }, gate: { x: 15.6, z: -147.5, yaw: Math.PI - 0.5 }, big: { x: -41.2, z: -177.5, yaw: 0.35 }, foot: { x: 24.3, z: -185.4, yaw: Math.PI - 0.1 }, rim: by(hill, 37.5, -216, 4.6), fine: by(hill, 53, -262, 5.4), bend: by(hill, -8, -297, -7), slow: by(hill, -8, -365.5, 7.2), parking: { x: 29, z: -353, yaw: Math.PI / 2 - 0.5 } };
export const closed = (() => { const p = hill[CREST - 9]; return { x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz), tx: p.tx, tz: p.tz }; })();
export const flags = []; for (let i = at(50, -366.3); i < LAST - 6; i += 12) for (const s of [-1, 1]) if (off(hill[i].x, hill[i].z + s * (HWY + 1.6)) > 1.5) flags.push({ x: hill[i].x, z: hill[i].z + s * (HWY + 1.6) });
export const lamps = []; for (let i = CREST + 14; i < LAST - 10; i += 21) { const p = hill[i], s = i > at(-14, -301) && i < at(-22, -362) ? -1 : (i / 21 | 0) % 2 ? 1 : -1; if (off(p.x - p.tz * s * (HWY + 1.5), p.z + p.tx * s * (HWY + 1.5)) > 1.5) lamps.push({ x: p.x - p.tz * s * (HWY + 1.5), z: p.z + p.tx * s * (HWY + 1.5) }); }

export const trees = [], rocks = [];
export function init({ circle, box }) {
  const R = rng(9241), taken = [], open = (x, z) => x > lot.x0 - 5 && x < lot.x1 + 6 && z > lot.z0 - 6 && z < lot.z1 + 6;
  for (let z = V.z1 - 3; z > V.z0 + 3; z -= 6) for (let x = V.x0 + 2; x < V.x1 - 2; x += 6) {
    const px = x + (R() - 0.5) * 4.4, pz = z + (R() - 0.5) * 4.4, d = roadDist(px, pz), s = 0.85 + R() * 0.6, flat = sst(-300, -316, pz) * sst(-420, -404, pz) * sst(-62, -44, px), slope = pz > -312;
    if (d < HWY + 2.6 || (bermV(px, pz)?.h || 0) > 0.01 || open(px, pz) || (px > 76 && pz < -340 && pz > -462) || px > V.x1 - 3) continue;
    // (nothing tall where you first see over the edge)
    { const ux = px - 45, uz = -235 - pz, a = Math.atan2(ux, uz); if (a > 0.2 && a < 1.4 && Math.hypot(ux, uz) < 66) continue; } if (R() < (slope ? 0.46 : 0.3) + 0.62 * flat) continue; if (keepOff(px, pz, 1)) { R(); R(); R(); continue; } if (off(px, pz) < 2.8) { R(); R(); continue; }
    const t = { x: px, z: pz, s, a: R() * 6.28, big: false, c: R() }; t.col = circle(px, pz, 0.4 * s, 'tree'); trees.push(t); taken.push(t);
  }
  for (let k = 0; k < 300 && rocks.length < 34; k++) { const x = V.x0 + 6 + R() * 180, z = -262 - R() * 190, s = 0.45 + R() * 0.6; if (roadDist(x, z) < HWY + 1.6 + s || open(x, z) || (x > 74 && z < -340) || (bermV(x, z)?.h || 0) > 0.01 || taken.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 5) || keepOff(x, z, 1) || off(x, z) < 2 + s) continue; rocks.push({ x, z, s, a: R() * 6.28, sq: 0.6 + R() * 0.35, c: R() }); circle(x, z, s * 0.86, 'rock'); }
  // the edges: up on the far hills, along the top beyond the quarry, and beside the arch; and the stand, from behind
  const wall = (x0, z0, x1, z1, kind = 'bush') => box((x0 + x1) / 2, (z0 + z1) / 2, Math.max(0.6, Math.abs(x1 - x0) / 2), Math.max(0.6, Math.abs(z1 - z0) / 2), 0, kind);
  // (with a gap where the county road comes in, and where it goes out)
  const gapped = (x, z0, z1) => { let a = null; for (let z = z0; z <= z1; z += 1) { const open1 = off(x, z) < 2.6 || z + 1 > z1; if (!open1 && a === null) a = z; if (open1 && a !== null) { wall(x, a, x, z); a = null; } } };
  gapped(V.x0 + 1.5, V.z0, V.z1); wall(V.x0, V.z0 + 2, X0, V.z0 + 2); wall(N.x1 - 1.5, V.z1, X0, V.z1); gapped(X0 - 1.5, arch.z + 5.7, V.z1); wall(X0 - 1.5, V.z0, X0 - 1.5, arch.z - 5.5); wall(154 - 15.5 + AT.x, -14 - 26.5 + AT.z, 154 + AT.x, -14 + 26.5 + AT.z, 'wall');
}
