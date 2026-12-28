// Go-kart test: the houses, and what CAP CRUSHER does to them.
// world.js draws every house whole, as one cheap mesh, and that is all there is until the truck comes near. Then the
// house is swapped for the same house made of loose pieces: squares of wall with the studs inside, windows, doors, the
// ceiling, the roof, and rooms with furniture. It is still one mesh and one draw call. A piece that breaks off is moved by
// writing its corners into that mesh, so what flies about and ends up on the floor is the very wall you hit.
// What stops you is a row of short colliders, one per 1.3 m of wall (a "bay"); each opens when it gives way, and then the
// kart can drive in too. A roof stays up as long as some wall within reach holds it. The chimney goes only if you hit it hard.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a = 1) => (Math.random() - 0.5) * 2 * a, TH = 0.16;
const PAPER = ['#d9b98f', '#a9c4b4', '#d8a59b', '#b3b7d6', '#e0cf8c', '#c3a9c9'], WOOD = '#b98f5c', PLASTER = '#e9e2d4';
const REACH = 3.1;                                         // how far (m) a bit of roof can be from the nearest standing wall

// every collider a house needs, made with the rest of the world's (world.js calls this once per house)
export function planHouse(o, box) {
  const w = o.x1 - o.x0, d = o.z1 - o.z0, n = Math.max(2, Math.round(w / 4.4)), bays = [], runs = [];
  const run = (x0, z0, x1, z1, nx, nz, inner, solid) => { const l = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(l / 1.32)), r = { x0, z0, x1, z1, nx, nz, l, inner, solid, bays: [] }; for (let i = 0; i < k; i++) { const t = (i + 0.5) / k, b = { house: o, open: false, solid, inner, x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, half: l / k / 2, strain: 0 }; r.bays.push(b); bays.push(b); const c = box(b.x - nx * 0.14, b.z - nz * 0.14, nx ? 0.14 : b.half, nx ? b.half : 0.14, 0, 'wall', o.H + 0.3); c.bay = b; } runs.push(r); };
  run(o.x0, o.z1, o.x1, o.z1, 0, 1, false, false); run(o.x0, o.z0, o.x1, o.z0, 0, -1, false, false); run(o.x0, o.z0, o.x0, o.z1, -1, 0, false, false); run(o.x1, o.z0, o.x1, o.z1, 1, 0, false, !!o.solidEnd);
  o.rooms = []; for (let i = 0; i < n; i++) o.rooms.push([o.x0 + w * i / n, o.x0 + w * (i + 1) / n]); for (let i = 1; i < n; i++) run(o.x0 + w * i / n, o.z0 + TH, o.x0 + w * i / n, o.z1 - TH, 1, 0, true, false);
  o.chimney = { x: (o.x0 + o.x1) / 2 - w * 0.2, z: (o.z0 + o.z1) / 2 - d * 0.1 }; o.stack = { house: o, open: false, stack: true, x: o.chimney.x, z: o.chimney.z, strain: 0 }; box(o.chimney.x, o.chimney.z, 0.5, 0.5, 0, 'wall', o.H + 3).bay = o.stack; Object.assign(o, { bays, runs, hurt: false, model: null });
}

// ---------------------------------------------------------------- the house in pieces
function pieces(o) {
  const P = [], N = [], C = [], list = [], col = new THREE.Color(); let cur = null;
  const begin = (kind, more) => { cur = { kind, a: P.length / 3, st: 0, t: 0, rag: Math.random(), ...more }; };
  const end = () => { cur.n = P.length / 3 - cur.a; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = cur.a * 3; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); } Object.assign(cur, { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2 }); list.push(cur); const p = cur; cur = null; return p; };
  const quad = (a, b, c, d, n, hex) => { col.set(hex); for (const p of [a, b, c, a, c, d]) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(col.r, col.g, col.b); } };
  const box = (w, h, d, hex, x, y, z) => { const X = w / 2, Y = h / 2, Z = d / 2, a = [x - X, y - Y, z - Z], b = [x + X, y - Y, z - Z], c = [x + X, y + Y, z - Z], e = [x - X, y + Y, z - Z], A = [x - X, y - Y, z + Z], B = [x + X, y - Y, z + Z], D = [x + X, y + Y, z + Z], E = [x - X, y + Y, z + Z];
    quad(A, B, D, E, [0, 0, 1], hex); quad(b, a, e, c, [0, 0, -1], hex); quad(B, b, c, D, [1, 0, 0], hex); quad(a, A, E, e, [-1, 0, 0], hex); quad(E, D, c, e, [0, 1, 0], hex); quad(a, b, B, A, [0, -1, 0], hex); };
  const one = (kind, more, w, h, d, hex, x, y, z) => { begin(kind, more); box(w, h, d, hex, x, y, z); return end(); };
  const w = o.x1 - o.x0, d = o.z1 - o.z0, mx = (o.x0 + o.x1) / 2, mz = (o.z0 + o.z1) / 2, H = o.H, wall = o.brick ? '#95574a' : o.wall, paper = (x) => PAPER[(o.rooms.findIndex(([a, b]) => x >= a && x <= b + 0.01) + (o.i || 0) + 6) % 6];

  // ---- the walls: squares about two feet across, brick or board outside, wallpaper inside, studs between
  for (const r of o.runs) {
    const cols = r.bays.length * 2, cw = r.l / cols, dx = (r.x1 - r.x0) / r.l, dz = (r.z1 - r.z0) / r.l, rows = 4, ch = H / rows;
    const at = (s, out) => [r.x0 + dx * s - r.nx * (TH / 2) + r.nx * out, r.z0 + dz * s - r.nz * (TH / 2) + r.nz * out], size = (l, t) => [dx ? l : t, dx ? t : l];
    for (let i = 0; i < cols; i++) {
      const bay = r.bays[i >> 1], s = (i + 0.5) * cw, [x, z] = at(s, 0), [sx, sz] = size(cw, TH);
      for (let j = 0; j < rows; j++) {
        const y = (j + 0.5) * ch; begin('wall', { bay, low: j < 2, brick: !!o.brick && !r.inner }); box(sx, ch, sz, r.inner ? PLASTER : wall, x, y, z);
        const face = (out, hex, h0, h1, nx, nz) => { const [px, pz] = at(s, out), a = [px - dx * cw / 2, h0, pz - dz * cw / 2], b = [px + dx * cw / 2, h0, pz + dz * cw / 2], c = [b[0], h1, b[2]], e = [a[0], h1, a[2]]; (dx * nz - dz * nx > 0) ? quad(a, b, c, e, [nx, 0, nz], hex) : quad(b, a, e, c, [nx, 0, nz], hex); };
        if (o.brick && !r.inner) for (let q = 0.15; q < H; q += 0.16) if (q > y - ch / 2 && q <= y + ch / 2) face(TH / 2 + 0.005, '#7f493c', q - 0.006, q + 0.006, r.nx, r.nz);
        face(-TH / 2 - 0.004, paper(x - r.nx * 0.3), y - ch / 2, y + ch / 2, -r.nx, -r.nz); if (r.inner) face(TH / 2 + 0.004, paper(x + r.nx * 0.3), y - ch / 2, y + ch / 2, r.nx, r.nz);
        end();
      }
      if (i % 2 === 0) { const [ux, uz] = at(i * cw + 0.05, 0), [a, b] = size(0.09, 0.1); one('stud', { bay }, a, H - 0.02, b, WOOD, ux, H / 2, uz); }
      if (!r.inner && i % 2 === 0) { const [fx, fz] = at((i + 1) * cw, 0), [a, b] = size(cw * 2, TH + 0.05); one('base', { bay }, a + 0.02, 0.245, b, '#8f8a84', fx, 0.1225, fz); }
    }
  }
  // ---- windows, doors, the garage door
  for (const [s, f, W, door] of [[o.side, o.side > 0 ? o.z1 : o.z0, o.windows, o.door], [-o.side, o.side > 0 ? o.z0 : o.z1, o.back || [], o.backDoor]]) {
    for (const x of W) { begin('window', { glass: true }); windowBoxes(box, o, x, f, s, s === o.side); end(); }
    if (door !== undefined) { begin('door', {}); doorBoxes(box, door, f, s, s !== o.side && o.brick); end(); }
  }
  if (o.garage) { const f = o.side > 0 ? o.z1 : o.z0, s = o.side; for (let k = 0; k < 4; k++) { begin('door', { tin: true }); box(3, 0.55, 0.1, '#f3f1ea', o.garage, 0.275 + k * 0.55, f + s * 0.05); if (k) box(3, 0.03, 0.12, '#cfcbc0', o.garage, k * 0.55 - 0.02, f + s * 0.06); end(); } }
  // ---- the ceiling and the roof, on one grid
  const W2 = w / 2 + 0.35, D2 = d / 2 + 0.35, RH = Math.min(3, d * 0.38), nx = Math.round(W2 * 2 / 1.4), nz = Math.round(D2 * 2 / 1.45), base = H + 0.08;
  const F = [(x, z) => (D2 - (z - mz)) / D2, (x, z) => (D2 + (z - mz)) / D2, (x, z) => (W2 - (x - mx)) / D2, (x, z) => (W2 + (x - mx)) / D2], G = [[0, 1 / D2], [0, -1 / D2], [1 / D2, 0], [-1 / D2, 0]], y = (i, x, z) => base + Math.max(0, F[i](x, z)) * RH;
  const cut = (poly, f) => { const out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = f(p), b = f(q); if (a >= -1e-9) out.push(p); if ((a > 1e-9 && b < -1e-9) || (a < -1e-9 && b > 1e-9)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return out; };
  const tri = (a, b, c, hex) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l); col.set(hex); for (const p of [a, b, c]) { P.push(...p); N.push(...n); C.push(col.r, col.g, col.b); } };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x0 = mx - W2 + W2 * 2 * i / nx, x1 = mx - W2 + W2 * 2 * (i + 1) / nx, z0 = mz - D2 + D2 * 2 * j / nz, z1 = mz - D2 + D2 * 2 * (j + 1) / nz, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, stack = Math.abs(cx - o.chimney.x) < 0.75 && Math.abs(cz - o.chimney.z) < 0.75;
    one('ceil', { top: true, keep: stack }, x1 - x0, 0.14, z1 - z0, '#f1eee6', cx, H + 0.02, cz);
    begin('roof', { top: true, keep: stack }); const low = (p) => [p[0], Math.max(base, p[1] - 0.12), p[2]];
    for (let k = 0; k < 4; k++) { let poly = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]; for (let q = 0; q < 4; q++) if (q !== k) poly = cut(poly, (p) => F[q](p[0], p[1]) - F[k](p[0], p[1]) + (q < k ? -1e-7 : 0)); if (poly.length < 3) continue; const v = poly.map((p) => [p[0], y(k, p[0], p[1]), p[1]]); for (let q = 1; q < v.length - 1; q++) { tri(v[0], v[q], v[q + 1], o.roof); tri(low(v[0]), low(v[q + 1]), low(v[q]), '#a07a4c'); }
      v.forEach((p, q) => { const r = v[(q + 1) % v.length], edge = (Math.abs(p[0] - r[0]) < 1e-6 && (Math.abs(p[0] - x0) < 1e-6 || Math.abs(p[0] - x1) < 1e-6)) || (Math.abs(p[2] - r[2]) < 1e-6 && (Math.abs(p[2] - z0) < 1e-6 || Math.abs(p[2] - z1) < 1e-6)); if (edge) { tri(p, low(p), low(r), '#8a6a42'); tri(p, low(r), r, '#8a6a42'); } }); }
    end();
  }
  // ---- what never moves: the floor
  begin('fixed', { fixed: true }); box(w - 0.3, 0.05, d - 0.3, '#a9825a', mx, 0.03, mz); for (let x = o.x0 + 0.6; x < o.x1 - 0.3; x += 0.6) box(0.02, 0.052, d - 0.3, '#8c6942', x, 0.031, mz); end();
  // ---- the chimney, in blocks, all the way down to its fireplace
  const br = o.brick ? '#9c4634' : '#8b7f76', { x: hx, z: hz } = o.chimney; const top = H + 3.25, nb = 7; for (let i = 0; i < nb; i++) { begin('stack', { bay: o.stack, low: i < 2, order: i, brick: true }); box(0.9, top / nb, 0.9, br, hx, (i + 0.5) * top / nb, hz); if (i === 0) box(0.6, 0.6, 0.02, '#1c1613', hx, 0.42, hz + o.side * 0.455); if (i === 1) box(1.1, 0.1, 0.3, '#f1eee6', hx, 1.2, hz + o.side * 0.52); end(); }
  // ---- the rooms
  o.rooms.forEach(([a, b], i) => { const c = (a + b) / 2, k = (i + (o.i || 0)) % 4, f = o.side, L = (kind, x, z, draw, more) => { begin('thing', { name: kind, ...more }); draw(x, z); end(); };
    if (k === 0) { L('sofa', c - 0.6, mz + f * 1.6, (x, z) => { box(2, 0.42, 0.85, '#b5473c', x, 0.3, z); box(2, 0.55, 0.25, '#a33b31', x, 0.72, z + f * 0.35); for (const s of [-1, 1]) box(0.22, 0.62, 0.85, '#a33b31', x + s * 1.02, 0.4, z); }); L('tv', c - 0.6, mz - f * 1.5, (x, z) => { box(1.3, 0.5, 0.45, '#7a5432', x, 0.3, z); box(1.05, 0.8, 0.5, '#2b2521', x, 0.96, z); box(0.8, 0.58, 0.02, '#7fa8b5', x, 0.98, z + f * 0.26); }); L('lamp', c + 1.2, mz + f * 2.1, (x, z) => { box(0.3, 0.06, 0.3, '#4b4038', x, 0.08, z); box(0.05, 1.4, 0.05, '#4b4038', x, 0.8, z); box(0.46, 0.36, 0.46, '#f3d98c', x, 1.6, z); }); }
    if (k === 1) { L('toilet', c + 0.9, mz - f * 1.6, (x, z) => { box(0.42, 0.42, 0.62, '#fbfaf5', x, 0.26, z); box(0.5, 0.07, 0.7, '#ffffff', x, 0.5, z); box(0.52, 0.55, 0.22, '#fbfaf5', x, 0.72, z - f * 0.36); box(0.1, 0.05, 0.04, '#c9cdd0', x + 0.18, 0.9, z - f * 0.24); }, { upright: true }); L('tub', c - 0.9, mz - f * 1.6, (x, z) => { box(1.7, 0.12, 0.8, '#f3f6f6', x, 0.14, z); for (const s of [-1, 1]) { box(1.7, 0.55, 0.1, '#f3f6f6', x, 0.38, z + s * 0.38); box(0.1, 0.55, 0.8, '#f3f6f6', x + s * 0.83, 0.38, z); } }); L('fridge', c + 1.2, mz + f * 1.9, (x, z) => { box(0.85, 1.75, 0.75, '#f0efe8', x, 0.93, z); box(0.86, 0.03, 0.76, '#b9b7ae', x, 1.25, z); box(0.05, 0.5, 0.06, '#9aa0a4', x - 0.32, 1.0, z - f * 0.4); }, { tin: true }); L('counter', c - 0.8, mz + f * 2.0, (x, z) => { box(1.9, 0.86, 0.65, '#8fb0a0', x, 0.48, z); box(2, 0.06, 0.72, '#efe8d8', x, 0.94, z); }); }
    if (k === 2) { L('bed', c, mz - f * 1.4, (x, z) => { box(1.7, 0.35, 2.1, '#7a5432', x, 0.25, z); box(1.6, 0.25, 2.0, '#f4f1ea', x, 0.52, z); box(1.64, 0.1, 1.3, '#4f79b8', x, 0.65, z + f * 0.35); box(1.7, 1.0, 0.1, '#6a4527', x, 0.6, z - f * 1.05); }); L('dresser', c + 0.7, mz + f * 2.0, (x, z) => { box(1.3, 0.95, 0.5, '#946a3e', x, 0.52, z); for (const q of [0.35, 0.65]) box(1.1, 0.03, 0.52, '#5f4025', x, q, z); }); }
    if (k === 3) { L('table', c, mz + f * 1.2, (x, z) => { box(1.7, 0.07, 1, '#a87442', x, 0.78, z); for (const s of [-1, 1]) for (const q of [-1, 1]) box(0.08, 0.72, 0.08, '#8a5c32', x + s * 0.75, 0.4, z + q * 0.4); }); for (const s of [-1, 1]) L('chair', c + s * 1.2, mz + f * 1.2, (x, z) => { box(0.45, 0.06, 0.45, '#c08a50', x, 0.48, z); box(0.06, 0.95, 0.45, '#a87442', x + s * 0.2, 0.5, z); for (const q of [-1, 1]) box(0.05, 0.45, 0.05, '#a87442', x - s * 0.18, 0.25, z + q * 0.18); }); L('shelf', c, mz - f * 2.2, (x, z) => { box(1.6, 1.9, 0.35, '#7a5432', x, 1.0, z); for (let q = 0; q < 3; q++) for (let v = 0; v < 7; v++) box(0.12, 0.36, 0.05, ['#c43a2c', '#e8a11c', '#3a6fc0', '#efe8d8', '#5d8a2c'][(q * 3 + v) % 5], x - 0.6 + v * 0.2, 0.45 + q * 0.55, z + f * 0.19); }); }
  });
  return { P: new Float32Array(P), N: new Float32Array(N), C: new Float32Array(C), list };
}
// the parts world.js's own whole house uses too, so the swap cannot be seen
export function windowBoxes(box, o, x, f, s, shutters) { const y = o.H * 0.55; box(1.35, 1.15, 0.08, '#f4f1ea', x, y, f + s * 0.03); box(1.15, 0.95, 0.1, '#3a5168', x, y, f + s * 0.05); box(0.05, 0.95, 0.12, '#f4f1ea', x, y, f + s * 0.06); if (shutters) for (const q of [-0.85, 0.85]) box(0.34, 1.2, 0.08, '#2b3a5c', x + q, y, f + s * 0.05); }
export function doorBoxes(box, x, f, s, slider) { if (slider) { box(2.2, 2.15, 0.08, '#f4f1ea', x, 1.08, f + s * 0.03); for (const q of [-0.5, 0.5]) box(0.9, 1.95, 0.1, '#3a5168', x + q, 1.05, f + s * 0.05); return; } box(1.0, 2.1, 0.1, '#f6f3ec', x, 1.05, f + s * 0.04); box(0.4, 0.5, 0.12, '#3a5168', x, 1.55, f + s * 0.05); }

// ---------------------------------------------------------------- breaking them
export function buildHouses(scene, list, { T, d, mat, on }) {
  const Q = new THREE.Quaternion(), S = new THREE.Quaternion(), A = new THREE.Vector3(), UP = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], Y = UP[1]; let time = 0, thump = 0;
  const near = (o, m) => d.x > o.x0 - m && d.x < o.x1 + m && d.z > o.z0 - m && d.z < o.z1 + m;
  function make(o) {
    if (o.model) return; const m = pieces(o), g = new THREE.BufferGeometry(), attr = (n, a) => { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
    m.pos = attr('position', m.P.slice()); m.nor = attr('normal', m.N.slice()); attr('color', m.C); g.boundingSphere = new THREE.Sphere(new THREE.Vector3((o.x0 + o.x1) / 2, 2, (o.z0 + o.z1) / 2), Math.hypot(o.x1 - o.x0, o.z1 - o.z0) / 2 + 14); m.mesh = new THREE.Mesh(g, mat); m.mesh.castShadow = m.mesh.receiveShadow = true; scene.add(m.mesh); m.live = []; m.check = 0; m.roofs = m.list.filter((p) => p.kind === 'ceil').length; o.model = m; o.mesh.visible = false;
  }
  // a piece comes loose: from now on it has a place, a turn and a speed of its own
  function loose(o, p, vx, vy, vz, spin) {
    if (p.st === 0) { Object.assign(p, { x: p.cx, y: p.cy, z: p.cz, q: new THREE.Quaternion() }); if (p.kind === 'ceil') { o.gone = (o.gone || 0) + 1; } }
    if (p.st !== 1) o.model.live.push(p); Object.assign(p, { st: 1, t: 0, vx, vy, vz, wx: rnd(spin), wy: rnd(spin * 0.6), wz: rnd(spin), fall: 0 }); o.hurt = true;
  }
  const hit = (o, p, k = 1) => { const m = Math.max(0.6, Math.min(3, p.hx * p.hy * p.hz * 30)), v = (0.45 + Math.random() * 0.75) * k / Math.sqrt(m) * 1.1, sx = p.cx - d.x, sz = p.cz - d.z, l = Math.hypot(sx, sz) || 1, out = 1 + Math.random() * 2.2; loose(o, p, d.vx * v + sx / l * out, 1 + Math.random() * 3.4 + d.speed * 0.1, d.vz * v + sz / l * out, 7); };

  // the truck pushes on one bay of a wall. true = it gives way and you go through
  function breach(b, h, s, dt) {
    const o = b.house, k = T.truck.wreck; if (b.solid || k <= 0) return false; if (b.open) return true; if (!o.model) make(o); const vn = -(s.vx * h.nx + s.vz * h.nz);
    const need = b.stack ? 6.5 : 2.4;
    if (vn < need / k) { if (vn < 0.02 && !(s.gas > 0.5 || s.pBrake > 0.5)) return false; if (b.strain === 0) on.creak(0.5); for (const q of o.bays) if (!q.open && Math.hypot(q.x - b.x, q.z - b.z) < 1.6) q.strain += dt; if (b.stack) b.strain += dt; if (b.strain < (b.stack ? 1.1 : 0.4)) return false; }
    b.open = true; o.hurt = true; const loss = clamp((b.stack ? 0.2 : b.inner ? 0.035 : o.brick ? 0.085 : 0.07) / Math.sqrt(k), 0, 0.3); s.vx *= 1 - loss; s.vz *= 1 - loss; if (!b.inner) s.pv += rnd(0.12) + 0.05;
    const inside = s.x > o.x0 + 0.5 && s.x < o.x1 - 0.5 && s.z > o.z0 + 0.5 && s.z < o.z1 - 0.5; let glass = false;
    for (const p of o.model.list) { if (p.st || p.bay !== b) continue; if (b.stack) { if (p.order < 4) hit(o, p, 1.5); else p.fall = time + 0.05 + p.order * 0.05; continue; } if (p.cy - p.hy < s.y + 3.4 && Math.random() < 0.94) hit(o, p); } for (const p of o.model.list) if (!p.st && (p.kind === 'window' || p.kind === 'door') && Math.hypot(p.cx - b.x, p.cz - b.z) < 0.85 + p.hx * 0.35) { hit(o, p, 0.9); glass ||= p.glass; }
    if (!b.stack) for (const p of o.model.list) if (p.st === 0 && p.kind === 'wall' && !p.low && !p.bay.solid && p.rag < 0.42 && Math.hypot(p.cx - b.x, p.cz - b.z) < 1.15) hit(o, p, 0.5);          // (a ragged edge)
    on.wall({ house: o, x: b.x, z: b.z, v: Math.max(3, vn), inner: b.inner, brick: (!!o.brick && !b.inner) || b.stack, glass, vx: s.vx, vz: s.vz }); o.model.dirty = true;
    if (!b.inner && !b.stack) { if (!o.said) { o.said = 1; on.house(o, 'in'); } else if (inside && o.said === 1 && o.enter && Math.hypot(b.x - o.enter.x, b.z - o.enter.z) > 5) { o.said = 2; on.house(o, 'through'); } if (!inside) o.enter = { x: b.x, z: b.z }; } return true;
  }

  function touch(o, dt) {                                   // whatever is inside the outline of what you drive
    const s = Math.sin(d.yaw), c = Math.cos(d.yaw), big = !!d.big, HW = big ? 1.85 : 0.75, HL = big ? 2.95 : 1.15, top = d.y + (big ? 3.45 : 1.2), can = big && T.truck.wreck > 0; let n = 0, tops = 0;
    for (const p of o.model.list) {
      if (p.fixed || p.st === 1) continue; const at = p.st ? p : { x: p.cx, y: p.cy, z: p.cz }, dx = at.x - d.x, dz = at.z - d.z, along = dx * s + dz * c, over = dx * c - dz * s; if (Math.abs(along) > HL + 2.6 || Math.abs(over) > HW + 1.2) continue;
      if (p.st === 0) { if (!(can || p.kind === 'thing') || (p.keep && !o.stack.open) || p.bay?.solid || (p.bay && !p.bay.open && !p.top && d.y < o.H)) continue;
        // the roof over it goes too, however high, a little ahead and well behind: or you would see nothing but shingles
        if (p.top) { if (along < HL + 0.7 + p.rag * 0.8 && along > -HL - 2.4 && Math.abs(over) < HW + p.rag * 0.95 && p.cy + p.hy > d.y + 0.25) { hit(o, p, 0.75); if (p.kind === 'roof') p.vy += 1.5 + Math.random() * 2.5; n++; tops++; } continue; }
        const rx = Math.min(0.5, p.hx), rz = Math.min(0.5, p.hz); if (Math.abs(along) < HL + (p.kind === 'thing' ? rz : 0.15) && Math.abs(over) < HW + (p.kind === 'thing' ? rx : 0.1) && p.cy - p.hy < top && p.cy + p.hy > d.y + 0.25) { if (p.kind === 'thing' && !big && d.speed < 1.5) continue; hit(o, p, p.kind === 'thing' ? 1 : 0.6); n++; if (p.kind === 'thing') on.thing(p, d.speed); } }
      else if (p.st === 2 && time > p.t + 0.5 && d.speed > 3 && Math.abs(along) < HL && Math.abs(over) < HW && d.y < 1 && n < 10) { n++; loose(o, p, d.vx * (0.3 + Math.random() * 0.5) + rnd(1.5), 0.8 + Math.random() * 1.8, d.vz * (0.3 + Math.random() * 0.5) + rnd(1.5), 5); }
    }
    if (tops) { o.model.dirty = true; d.vx *= 1 - Math.min(0.05, tops * 0.006); d.vz *= 1 - Math.min(0.05, tops * 0.006); on.roof(tops, d.x + s * 1.5, d.y + 3, d.z + c * 1.5); }
  }
  // the roof: anything too far from a wall that still stands comes down, a bit at a time
  function hold(o) {
    const up = o.bays.filter((b) => !b.open); if (!o.stack.open) up.push({ x: o.chimney.x, z: o.chimney.z, near: 1.5 }); let n = 0;
    for (const p of o.model.list) if (p.top && p.st === 0 && !p.fall && !(p.keep && !o.stack.open)) { let ok = false; for (const b of up) if (Math.hypot(p.cx - b.x, p.cz - b.z) < (b.near || REACH)) { ok = true; break; } if (!ok) { p.fall = time + 0.12 + Math.random() * 0.9; n++; } }
    for (const p of o.model.list) if (p.st === 0 && p.bay?.open && !p.low && p.kind === 'wall' && Math.random() < 0.5) p.fall = time + Math.random() * 1.2; if (n > 3) on.creak(1);
  }
  function move(o, dt) {
    const M = o.model, { P, N, pos, nor } = M; let a0 = 1e9, a1 = -1;
    for (let i = M.live.length - 1; i >= 0; i--) {
      const p = M.live[i]; p.t += dt; const rest = 0.05 + Math.min(p.hx, p.hy, p.hz), ground = p.st === 1 ? 0.05 + Math.min(0.5, (p.hx + p.hy + p.hz) * 0.36) : rest;
      if (p.st === 1) {
        p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const w = Math.hypot(p.wx, p.wy, p.wz); if (w > 0.01) { Q.setFromAxisAngle(A.set(p.wx / w, p.wy / w, p.wz / w), w * dt); p.q.premultiply(Q); }
        if (o.solidEnd && p.x > o.x1 - 0.3 && p.x < o.x1 + 2.5 && p.y < o.H + 0.2 && p.z > o.z0 && p.z < o.z1) { p.x = o.x1 - 0.3; p.vx = -Math.abs(p.vx) * 0.3; }          // (not through the garage's wall)
        // off the truck's back, not through it
        if (d.big && p.vy < 0 && p.y > d.y + 2.4 && p.y < d.y + 3.7 && Math.abs((p.x - d.x) * Math.cos(d.yaw) - (p.z - d.z) * Math.sin(d.yaw)) < 1.6 && Math.abs((p.x - d.x) * Math.sin(d.yaw) + (p.z - d.z) * Math.cos(d.yaw)) < 2.8) { const q = Math.sign((p.x - d.x) * Math.cos(d.yaw) - (p.z - d.z) * Math.sin(d.yaw)) || 1; p.vy = 1.2 + Math.random() * 1.5; p.vx = d.vx * 0.6 + Math.cos(d.yaw) * q * 3; p.vz = d.vz * 0.6 - Math.sin(d.yaw) * q * 3; }
        const h = on.ground(p.x, p.z); if (p.y < h + ground) { p.y = h + ground; const v = -p.vy; if (v > 4 && time > thump) { thump = time + 0.07; on.land(p, v, h); } if (v > 2.2) { p.vy = v * 0.26; p.vx *= 0.55; p.vz *= 0.55; p.wx *= 0.5; p.wy *= 0.5; p.wz *= 0.5; }
          else { p.st = 3; p.t = 0; p.from = p.q.clone(); p.y0 = p.y; const e = [p.hx, p.hy, p.hz], k = p.upright ? 1 : e.indexOf(Math.min(...e)); A.copy(UP[k]).applyQuaternion(p.q); const s = A.y < 0 && !p.upright ? -1 : 1; A.multiplyScalar(s); p.to = new THREE.Quaternion().setFromUnitVectors(A, Y).multiply(p.q); p.y1 = h + (p.upright ? 0.05 + p.hy : rest + Math.random() * 0.16); } }
      } else { const k = clamp(p.t / 0.28), e = k * k * (3 - 2 * k); p.q.slerpQuaternions(p.from, p.to, e); p.y = p.y0 + (p.y1 - p.y0) * e; if (k >= 1) { p.st = 2; p.t = time; M.live.splice(i, 1); } }
      const { x: qx, y: qy, z: qz, w: qw } = p.q, x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2;
      const m0 = 1 - yy - zz, m1 = xy - wz, m2 = xz + wy, m3 = xy + wz, m4 = 1 - xx - zz, m5 = yz - wx, m6 = xz - wy, m7 = yz + wx, m8 = 1 - xx - yy, X = pos.array, R = nor.array;
      for (let j = p.a * 3, e = (p.a + p.n) * 3; j < e; j += 3) { const x = P[j] - p.cx, y = P[j + 1] - p.cy, z = P[j + 2] - p.cz, u = N[j], v = N[j + 1], w = N[j + 2]; X[j] = p.x + m0 * x + m1 * y + m2 * z; X[j + 1] = p.y + m3 * x + m4 * y + m5 * z; X[j + 2] = p.z + m6 * x + m7 * y + m8 * z; R[j] = m0 * u + m1 * v + m2 * w; R[j + 1] = m3 * u + m4 * v + m5 * w; R[j + 2] = m6 * u + m7 * v + m8 * w; }
      a0 = Math.min(a0, p.a); a1 = Math.max(a1, p.a + p.n);
    }
    if (a1 > 0) for (const b of [pos, nor]) { b.clearUpdateRanges(); b.addUpdateRange(a0 * 3, (a1 - a0) * 3); b.needsUpdate = true; }
  }
  let made = 0;
  function update(dt, far) {
    time += dt; made -= dt;
    for (const o of list) {
      const show = Math.hypot((o.x0 + o.x1) / 2 - d.x, (o.z0 + o.z1) / 2 - d.z) < far + 12, m = o.model;
      if (!m) { o.mesh.visible = show; if (d.big && made <= 0 && T.truck.wreck > 0 && near(o, 24)) { make(o); made = 0.12; } continue; }
      m.mesh.visible = show; if (!o.hurt && !near(o, 5)) continue; if (near(o, 4)) touch(o, dt);
      if (m.dirty && time > m.check) { m.dirty = false; m.check = time + 0.2; hold(o); if (o.said < 3 && (o.gone || 0) > m.roofs * 0.5) { o.said = 3; on.house(o, 'down'); } }
      for (const p of m.list) if (p.fall && p.st === 0 && time > p.fall) { loose(o, p, rnd(0.5), -0.5, rnd(0.5), 1.6); m.dirty = true; }
      if (m.live.length) move(o, dt);
    }
  }
  // every house whole again. true = you were standing in one of them
  function restore() {
    let inside = false; for (const o of list) { if (!o.hurt) continue; inside ||= near(o, 1.8); for (const b of [...o.bays, o.stack]) { b.open = false; b.strain = 0; } o.hurt = false; o.said = o.gone = 0; o.enter = null; const m = o.model; if (!m) continue; m.pos.array.set(m.P); m.nor.array.set(m.N); for (const b of [m.pos, m.nor]) { b.clearUpdateRanges(); b.needsUpdate = true; } m.live.length = 0; m.dirty = false; for (const p of m.list) { p.st = 0; p.fall = 0; } }
    return inside;
  }
  return { list, breach, update, restore, make, get flying() { return list.reduce((n, o) => n + (o.model ? o.model.live.length : 0), 0); } };
}
