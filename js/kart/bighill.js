// Go-kart test: THE BIG HILL, the numbers. It starts on the quarry's floor, cuts up through the back wall beside the old
// hill climb and keeps going: 52 metres of loose dirt in four pitches, each steeper than the last, with a ledge after each
// and bumps on one side or the other. north.js and valley.js both build their ground with it (it stands across the line
// between them); bigclimb.js puts the flag, the boards and the scoring on it. u = metres up the lane from its foot.
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
export const BIG = { x: -49.5, z: -183, hw: 5.2, base: -2.5, top: 49.5, end: 88 };                     // runs toward -z
// the pitches and the ledges: [u, height]. (32, 40, 45 and 51 degrees)
const K = [[-4, -2.5], [1, -2.5], [4.5, -1.2], [18.5, 7.6], [24, 8.0], [39.5, 21], [44, 21.4], [45.2, 22.5], [60, 37.3], [64, 37.7], [73.4, 49.3], [76, 49.5], [90, 49.5]];
export const LEDGES = [21, 42, 62, 80];
const flat = (u) => { if (u <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (u - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return BIG.top; };
export const rise = (u) => (flat(u - 0.9) + flat(u - 0.45) + flat(u) + flat(u + 0.45) + flat(u + 0.9)) / 5;          // (its corners rubbed off)
// bumps: [u, across from, across to, height]. They take turns blocking a side, so the good line weaves; it is packed hard, and shows
const BUMPS = [[10, -5.2, 0.6, 0.5], [14.5, -0.8, 5.2, 0.55], [29, -5.2, 0.4, 0.75], [34.5, -0.6, 5.2, 0.75], [49.5, -0.8, 5.2, 0.8], [54.5, -5.2, 0.6, 0.8], [68, -5.2, -0.2, 0.7]];
const LINE = [[-20, 0], [6, 0.6], [10, 2.7], [14.5, -2.7], [21, -0.4], [29, 2.6], [34.5, -2.6], [42, -1.6], [49.5, -2.7], [54.5, 2.6], [62, 1.6], [68, 2.4], [76, 0], [90, 0]];
export const lineAt = (u) => { for (let i = 1; i < LINE.length; i++) if (u <= LINE[i][0]) { const a = LINE[i - 1], b = LINE[i]; return lerp(a[1], b[1], sst(0, 1, (u - a[0]) / (b[0] - a[0]))); } return 0; };
// the way down: off the top to the left, round behind the old climb, and off a drop at the end (so nobody comes up it)
const DOWN = [[-54, -263, 49.5], [-70, -261, 42.5], [-82.5, -250, 34], [-85, -233, 25.5], [-79, -219, 19]], DW = 3.9;
export const uv = (x, z) => ({ u: BIG.z - z, v: x - BIG.x });
export const near = (x, z) => x < -8 && x > -170 && z < -176 && z > -312;
function down(x, z) { let best = 99, y = 0, past = 0; for (let i = 0; i < DOWN.length - 1; i++) { const a = DOWN[i], b = DOWN[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], q = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), t = clamp(q), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (d < best) { best = d; y = lerp(a[2], b[2], t); past = i === DOWN.length - 2 && q > 1 ? 1 : 0; } } return { d: best, y, past }; }
// how high the hill is at a point (`h` = the ground as it was before anybody piled this on it)
export function bigH(x, z, h) {
  if (!near(x, z)) return h; const { u, v } = uv(x, z), a = Math.abs(v), P = rise(u), crag = 1.3 * Math.sin(x * 0.43 + z * 0.21) * Math.sin(z * 0.37 - x * 0.16) + 0.5 * Math.sin(x * 1.1 - z * 0.7);
  if (u > -4) { const over = Math.max(0, a - BIG.hw - 1.1), end = Math.max(0, u - BIG.end); if (over + end > 0) h = Math.max(h, P - over * 1.16 - end * 1.75 + crag * clamp((over + end) / 5)); }
  { const q = down(x, z), over = Math.max(0, q.d - DW); h = Math.max(h, q.y - over * (q.past ? 5 : 1.16) + (over ? crag * clamp(over / 5) : 0)); if (q.d < DW + 1) h = lerp(h, q.y, sst(DW + 1, DW, q.d) * (q.past ? 0 : 1)); }
  if (u > -4 && u < BIG.end + 0.5 && a < BIG.hw + 1.6) {
    let y = P + 0.6 * sst(BIG.hw - 0.7, BIG.hw + 0.5, a) * sst(2, 8, u) * sst(BIG.end, 74, u); for (const [bu, b0, b1, bh] of BUMPS) if (Math.abs(u - bu) < 1.9) y += bh * Math.cos((u - bu) / 1.9 * Math.PI / 2) ** 2 * sst(b0 - 0.8, b0 + 0.2, v) * sst(b1 + 0.8, b1 - 0.2, v);
    if (u < 74 && u > 1) y += 0.05 * Math.sin(x * 2.1) * Math.sin(z * 2.7); h = lerp(h, y, sst(BIG.hw + 1.6, BIG.hw + 0.5, a) * sst(-4, 0, u));
  }
  return h;
}
// what a point is on it: null, 'lane', 'down' or 'side'; and how loose the dirt is there (0 = as firm as anywhere, 1 = nothing to push against)
export function bigAt(x, z) { if (!near(x, z)) return null; const { u, v } = uv(x, z); if (u > -1 && u < BIG.end + 0.5 && Math.abs(v) < BIG.hw + 0.9) return 'lane'; if (down(x, z).d < DW + 0.4) return 'down'; return u > 3 && bigH(x, z, -99) > (z < -200 ? 13.9 : 4) ? 'side' : null; }
export function looseAt(x, z) { const w = bigAt(x, z); if (!w || w === 'down') return 0; if (w === 'side') return 0.92; const { u, v } = uv(x, z); return u < 2 || u > 75 ? 0 : lerp(0.32, 0.68, sst(1.1, 2.6, Math.abs(v - lineAt(u)))) + 0.05 * sst(44, 64, u); }
// room to get up speed, and the whole of its footprint: no trees, rocks or anything else
export const keepOff = (x, z, m = 0) => (Math.abs(x - BIG.x) < 5.5 + m && z < -150 && z > -190) || (near(x, z) && (!!bigAt(x, z) || bigH(x, z, -99) > (z < -200 ? 12 : -1)));
export const start = { x: BIG.x, z: -157.5, yaw: Math.PI };
