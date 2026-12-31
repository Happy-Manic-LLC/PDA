// Go-kart test: the floor of the BOTTLE BOWL, made for trucks that flip, balance and spin. Numbers only, in the grounds' own metres (arena.js);
// bowlview.js draws it and stunt.js is what the trucks do with it. Loose dirt on a half-metre grid, which wears down where you drive; on top of it the things
// too steep for a grid (the walls, the side kickers), worked out exactly.
//      z -28   OVER EASY, west; then a mound, and the vans to land in            (x runs right, z runs toward the way in; the lap goes round the outside)
//      z  -1   backflip wall, east; pop-up, two mounds, two pop-ups, then the pit
//      z  12   THE BIG ONE, both ways, with the pit at its east end
//      z  27   backflip wall, west; pop-up, two mounds, a side kicker and room to land
//      z  40   the lap: the other side kicker, and the flag ramp
export const F = { x0: 340, x1: 480, z0: -34, z1: 50 }, STEP = 0.5;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// what the panel changes (T.stadium): how tall the backflip walls are (m), how steep at the lip (degrees), how fast the dirt wears
export const TUNE = { wall: 4.6, steep: 78, wear: 1 };

// x = the foot of it, dir = which way it is driven, hw = half its width
export const walls = [{ name: 'BACKFLIP WALL', x: 364, z: -1, dir: 1, hw: 4.6 }, { name: 'BACKFLIP WALL', x: 456, z: 27, dir: -1, hw: 4.6 }];
export const stand = { name: 'STAND-UP WALL', x: 343.6, z: 18, dir: -1, hw: 3.4, h: 3.1, r: 2, steep: 80 };
// for the wheels on one side only. side = 1: the driver's left, -1: right. The ramp itself is at z, the truck's middle at mid
export const kickers = [{ name: 'SIDE KICKER, LEFT', x: 384, z: 0, mid: 27, dir: -1, side: 1, len: 7.5, h: 1.35, hw: 0.95 }, { name: 'SIDE KICKER, RIGHT', x: 377, z: 0, mid: 42, dir: 1, side: -1, len: 7.5, h: 1.35, hw: 0.95 }];
for (const k of kickers) k.z = k.mid - k.dir * k.side * 1.45;          // (driven toward +x the driver's left is -z)
export const popups = [{ x: 392, z: -1, r: 1.5 }, { x: 428, z: 27, r: 1.5 }, { x: 430, z: -1, r: 1.5 }, { x: 445, z: -4.7, r: 1.5 }].map((q) => ({ name: 'POP-UP', h: 0.82, hw: 3.4, ...q }));
// mounds: rx, rz = how long and wide, turn = which way it lies. No two alike
export const mounds = [{ x: 416, z: 28, h: 1.7, rx: 4.6, rz: 4, turn: 0.25 }, { x: 406, z: 28.500, h: 1.45, rx: 4, rz: 4.4, turn: -0.3 }, { x: 404, z: -1.500, h: 1.35, rx: 4, rz: 4.2, turn: 0.4 }, { x: 414.500, z: 0, h: 1.75, rx: 4.8, rz: 4, turn: -0.15 }, { x: 388, z: -28, h: 1.9, rx: 5, rz: 4.3, turn: 0.1 }, { x: 400, z: -7.8, h: 1.05, rx: 3.6, rz: 3.2, turn: 0.7 }, { x: 422.500, z: -8.500, h: 0.95, rx: 3.4, rz: 2.9, turn: -0.6 }, { x: 432.500, z: 20, h: 0.9, rx: 2.9, rz: 2.7, turn: 0.2 }].map((m, i) => ({ name: 'MOUND', i, ...m }));
export const pit = { name: 'DONUT PIT', x: 448.500, z: 9.500, r: 10.5 };
export const inPit = (x, z, m = 0) => (x - pit.x) ** 2 + (z - pit.z) ** 2 < (pit.r + m) ** 2;

// ---------------------------------------------------------------- the steep ones
// a wall: a curve of radius r that ends `steep` up, h high. len = how far it reaches along the floor
export function shape(o) { const a = (o.steep ?? TUNE.steep) * Math.PI / 180, h = o.h ?? TUNE.wall, r = o.r ?? h / (1 - Math.cos(a)), up = r * (1 - Math.cos(a)), arc = r * Math.sin(a), more = Math.max(0, h - up); return { a, h, r, up, arc, len: arc + more / Math.tan(a) }; }
const BACK = 1.15;                                          // the far side of a backflip wall drops this steeply (m along, for all of it)
const wallAt = (o, x, z, s, back) => { const v = Math.abs(z - o.z); if (v > o.hw + 0.5) return 0; const u = (x - o.x) * o.dir; if (u <= 0) return 0; let h; if (u < s.arc) h = s.r - Math.sqrt(s.r * s.r - u * u); else if (u < s.len) h = s.up + (u - s.arc) * Math.tan(s.a); else h = back ? s.h * (1 - clamp((u - s.len - 0.25) / BACK)) : s.h; return h * sst(o.hw + 0.5, o.hw, v); };
const kickAt = (k, x, z) => { const v = Math.abs(z - k.z); if (v > k.hw + 0.3) return 0; const u = (x - k.x) * k.dir; if (u <= 0 || u > k.len + 1.4) return 0; return (u < k.len ? k.h * Math.pow(u / k.len, 1.25) : k.h * (1 - (u - k.len) / 1.4)) * sst(k.hw + 0.3, k.hw, v); };
let WS = walls.map(shape), SS = shape(stand); export const wallShape = (i) => WS[i];
export function steepAt(x, z) {
  let h = 0; for (let i = 0; i < 2; i++) { const o = walls[i]; if (Math.abs(z - o.z) < o.hw + 0.5 && Math.abs(x - o.x) < 9) h = Math.max(h, wallAt(o, x, z, WS[i], true)); }
  if (x < 344 && Math.abs(z - stand.z) < 4) h = Math.max(h, wallAt(stand, x, z, SS, false)); for (const k of kickers) if (Math.abs(z - k.z) < 1.3) h = Math.max(h, kickAt(k, x, z)); return h;
}

// ---------------------------------------------------------------- the dirt
export const nx = Math.round((F.x1 - F.x0) / STEP) + 1, nz = Math.round((F.z1 - F.z0) / STEP) + 1; const NEW = new Float32Array(nx * nz), H = new Float32Array(nx * nz);
export const wear = new Float32Array(nx * nz);              // how worn each spot is, 0 to 1 (for the colour)
const lump = (m, x, z) => { const c = Math.cos(m.turn), s = Math.sin(m.turn), a = (x - m.x) * c + (z - m.z) * s, b = (z - m.z) * c - (x - m.x) * s, q = Math.hypot(a / m.rx, b / m.rz); if (q >= 1.05) return 0; const n = m.i ?? 0, wob = 1 + 0.1 * Math.sin(a * 1.7 + n) * Math.sin(b * 1.9 - n * 2) + 0.05 * Math.sin(a * 3.7 + b * 2.3 + n); return m.h * wob * (1 - sst(0.12 + 0.03 * (n % 4), 1.02, q)); };
export const popAt = (x, z) => popups.find((p) => Math.abs(x - p.x) < p.r && Math.abs(z - p.z) < p.hw);
const popH = (p, x, z) => { const u = Math.abs(x - p.x) / p.r, v = Math.abs(z - p.z); return u >= 1 || v > p.hw + 0.5 ? 0 : p.h * (1 - u ** 2.6) * sst(p.hw + 0.5, p.hw - 0.2, v); };
// jump(x, z) = the ramps that arena.js knows (THE BIG ONE, OVER EASY, the flag ramp)
export function lay(jump) {
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = F.x0 + i * STEP, z = F.z0 + j * STEP; let h = jump(x, z); for (const m of mounds) h = Math.max(h, lump(m, x, z)); for (const p of popups) h = Math.max(h, popH(p, x, z)); const l = Math.sqrt((x - pit.x) ** 2 + (z - pit.z) ** 2) - pit.r; if (l < 1.2) h -= 0.13 * sst(1.2, -1.2, l); NEW[j * nx + i] = h; }
  H.set(NEW);
}
const grid = (x, z) => { const fx = clamp((x - F.x0) / STEP, 0, nx - 1.001), fz = clamp((z - F.z0) / STEP, 0, nz - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, k = j * nx + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + nx] * (1 - a) + H[k + nx + 1] * a) * b; };
export const dirtAt = grid, heightF = (x, z) => Math.max(grid(x, z), steepAt(x, z)), onFloor = (x, z) => x >= F.x0 && x <= F.x1 && z >= F.z0 && z <= F.z1;
export const gridH = H;

// a wheel on a mound: it digs a rut, throws a bit of it out to either side, and in the end wears the whole thing flatter. dirty = where the picture has to be made again
export const dirty = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, any: false };
const soil = mounds.map((m) => [m.x, m.z, Math.max(m.rx, m.rz) + 0.6]);
export function press(x, z, push, dt) {
  if (!(TUNE.wear > 0) || !soil.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r)) return; const ci = Math.round((x - F.x0) / STEP), cj = Math.round((z - F.z0) / STEP);
  for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) { if (i < 1 || j < 1 || i > nx - 2 || j > nz - 2) continue; const k = j * nx + i, l = Math.hypot(F.x0 + i * STEP - x, F.z0 + j * STEP - z), full = NEW[k], w = l < 0.75 ? 1 : l < 1.15 ? -0.28 : 0; if (!w || full < 0.05) continue; H[k] = clamp(H[k] - w * push * TUNE.wear * dt * 0.42, full * 0.42, full + 0.1); wear[k] = Math.min(1, wear[k] + Math.abs(w) * push * TUNE.wear * dt * 1.5); }
  dirty.any = true; dirty.x0 = Math.min(dirty.x0, x - 1.5); dirty.x1 = Math.max(dirty.x1, x + 1.5); dirty.z0 = Math.min(dirty.z0, z - 1.5); dirty.z1 = Math.max(dirty.z1, z + 1.5);
}
const all = () => Object.assign(dirty, { x0: F.x0, x1: F.x1, z0: F.z0, z1: F.z1, any: true });
export function fresh() { let worn = false; for (let k = 0; k < H.length; k++) if (H[k] !== NEW[k]) { worn = true; break; } if (!worn) return false; H.set(NEW); wear.fill(0); all(); return true; }
export function retune(o) { const ch = o.wall !== TUNE.wall || o.steep !== TUNE.steep; Object.assign(TUNE, o); if (ch) WS = walls.map(shape); return ch; }

// ---------------------------------------------------------------- what is where, for whoever drives on it (stunt.js), and for the panel: where to stand in front of each
export const wallNear = (x, z) => { for (let i = 0; i < 2; i++) { const o = walls[i], u = (x - o.x) * o.dir; if (u > -7 && u < 8 && Math.abs(z - o.z) < o.hw) return { o, s: WS[i], u }; } return null; };
const face = (dir) => dir * Math.PI / 2;
export const spots = { 'BACKFLIP WALL, west': { x: 346, z: -1, yaw: face(1) }, 'BACKFLIP WALL, east': { x: 475, z: 27, yaw: face(-1) }, 'POP-UP, after the west wall': { x: 378, z: -1, yaw: face(1) }, 'POP-UP, after the east wall': { x: 442, z: 27, yaw: face(-1) }, 'STAND-UP WALL': { x: 357, z: 18, yaw: face(-1) }, 'SIDE KICKER, left wheels': { x: 400, z: 27, yaw: face(-1) }, 'SIDE KICKER, right wheels': { x: 354, z: 42, yaw: face(1) }, 'MOUNDS, a pair': { x: 388, z: 28, yaw: face(1) }, 'THE BIG ONE': { x: 350, z: 12, yaw: face(1) }, 'DONUT PIT': { x: 448.5, z: 9.5, yaw: face(-1) }, 'VANS AND THE RV': { x: 412, z: -28, yaw: face(-1) }, 'OVER EASY': { x: 476, z: -28, yaw: face(-1) }, 'FLAG RAMP': { x: 384, z: 40, yaw: face(1) } };
