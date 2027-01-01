// Go-kart test: a barn. Red board walls with some depth to them, white trim, gable ends that go right up under the roof, sliding doors
// with a white X, a hayloft door under the peak, and a gambrel roof: steep below, shallower above, the ridge running front to back.
// The roof is built on the same outline as the gables, so the two always meet. The farm's barn and the one on the proving grounds
// (smash.js) are both this. Standing, a barn is one mesh; when it comes down it is six pieces, each hinged at its foot.
import * as THREE from 'three';
import { Parts, place } from './mesh.js';

const RED = ['#a33424', '#96301f', '#ad3b29', '#8d2b1c'], WHITE = '#f3ead8', DARK = '#6f2015', TIN = ['#5d6063', '#54575b', '#65686b', '#5a5551'], WOOD = '#6e5238', THICK = 0.3, OVER = 0.75, EAVES = 0.6;
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// the outline of the end wall: half as wide as w at the eaves (h up), a bend, and the peak
export function outline(w, h) { const W = w / 2, bx = W * 0.64, by = h + W * 0.52, top = by + W * 0.29; return { W, bx, by, top, at: (x) => { const a = Math.abs(x); return a > bx ? h + (by - h) * (W - a) / (W - bx) : by + (top - by) * (bx - a) / bx; } }; }

export function buildBarn({ w, d, h, back = false }, mat) {
  const O = outline(w, h), { W, bx, by, top } = O, D = d / 2, LOW = -0.6;          // (the walls go a little way into the ground)
  // boards standing side by side, from x0 to x1, their tops cut to the outline
  const wall = (P, x0, x1, z0, thick, color, tall) => { const s = new THREE.Shape(), cuts = [x0, ...[-bx, 0, bx].filter((q) => q > x0 + 1e-4 && q < x1 - 1e-4), x1]; s.moveTo(x0, LOW); s.lineTo(x1, LOW); for (const q of cuts.reverse()) s.lineTo(q, tall ?? O.at(q)); s.closePath(); P.add(new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }), color, [0, 0, z0]); };
  const boards = (P, half, z0, tall) => { const n = Math.round(half * 2 / 0.72), pw = half * 2 / n; for (let i = 0; i < n; i++) wall(P, -half + i * pw + 0.018, -half + (i + 1) * pw - 0.018, z0, 0.07, RED[(i * 7 + 1) % 4], tall); };
  // a flat stick from a to b on the face of a wall
  const stick = (P, ax, ay, bx2, by2, wide, z, thick = 0.09, color = WHITE) => { const l = Math.hypot(bx2 - ax, by2 - ay); P.box(l, wide, thick, color, [(ax + bx2) / 2, (ay + by2) / 2, z, 0, 0, Math.atan2(by2 - ay, bx2 - ax)]); };
  // a door: a dark panel, a white frame and a white X
  const door = (P, x, y, dw, dh, z, t) => { P.box(dw, dh, 0.1, DARK, [x, y + dh / 2, z]); const X = dw / 2 - t / 2, a = z + 0.08; for (const s of [-1, 1]) P.box(t, dh, 0.09, WHITE, [x + s * X, y + dh / 2, a]); for (const q of [t / 2, dh - t / 2]) P.box(dw, t, 0.09, WHITE, [x, y + q, a]); stick(P, x - X, y + t / 2, x + X, y + dh - t / 2, t * 0.85, a - 0.012); stick(P, x + X, y + t / 2, x - X, y + dh - t / 2, t * 0.85, a - 0.022); };

  // an end wall: its outside faces +z, and is at z = 0
  const end = (front) => () => {
    const P = new Parts(); wall(P, -W, W, -THICK, THICK - 0.05, '#7d2618'); boards(P, W, -0.05);
    for (const s of [-1, 1]) { P.box(0.34, h - LOW, 0.12, WHITE, [s * (W - 0.15), (h + LOW) / 2, 0.05]); stick(P, s * W, h - 0.2, s * bx, by - 0.2, 0.34, 0.05); stick(P, s * bx, by - 0.2, 0, top - 0.2, 0.34, 0.05); }
    P.box(w - 0.1, 0.28, 0.1, WHITE, [0, h + 0.05, 0.05]);
    if (front || back) { const dw = 2.35, dh = Math.min(h - 0.75, 4.2); P.box(dw * 2 + 2.6, 0.2, 0.18, '#3a3733', [0, dh + 0.32, 0.12]); for (const s of [-1, 1]) { door(P, s * (dw / 2 + 0.03), 0.02, dw, dh, 0.08, 0.24); for (const q of [-0.7, 0.7]) P.box(0.1, 0.34, 0.08, '#3a3733', [s * (dw / 2 + 0.03) + q, dh + 0.2, 0.2]); } }
    if (front) { const y = h + 0.65, l = 2; door(P, 0, y, l, 2.05, 0.08, 0.2); P.box(0.22, 0.24, 1.7, WOOD, [0, top - 0.62, 0.5]); P.box(0.07, 0.5, 0.07, '#2f2c29', [0, top - 0.95, 1.2]); } else P.box(1.5, 1.2, 0.1, '#22282c', [0, h + 1.5, 0.03]).box(1.8, 0.16, 0.1, WHITE, [0, h + 0.86, 0.07]).box(1.8, 0.16, 0.1, WHITE, [0, h + 2.14, 0.07]).box(0.16, 1.4, 0.1, WHITE, [-0.8, h + 1.5, 0.07]).box(0.16, 1.4, 0.1, WHITE, [0.8, h + 1.5, 0.07]);
    return P;
  };
  // a long wall, the same way round
  const long = () => { const P = new Parts(), l = D - 0.02; wall(P, -l, l, -THICK, THICK - 0.05, '#7d2618', h); boards(P, l, -0.05, h); for (const s of [-1, 1]) P.box(0.34, h - LOW, 0.12, WHITE, [s * (D - 0.15), (h + LOW) / 2, 0.05]); P.box(d - 0.1, 0.3, 0.1, WHITE, [0, h - 0.17, 0.05]); const n = d > 15 ? 3 : 2; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * d / (n + 0.4); P.box(1.25, 1.25, 0.09, '#22282c', [x, 2.9, 0.03]); for (const s of [-1, 1]) { P.box(0.16, 1.5, 0.1, WHITE, [x + s * 0.68, 2.9, 0.06]); P.box(1.5, 0.16, 0.1, WHITE, [x, 2.9 + s * 0.68, 0.06]); } P.box(0.09, 1.25, 0.08, WHITE, [x, 2.9, 0.07]); P.box(1.25, 0.09, 0.08, WHITE, [x, 2.9, 0.07]); } return P; };
  // half the roof (s = which side), about a point halfway down it. Its underside lies on the outline
  const py = h + (top - h) * 0.56, px = W * 0.56, L = d + OVER * 2;
  const roof = (s) => () => {
    const P = new Parts(), k = (by - h) / (W - bx), feet = [W + EAVES * 0.62, h - EAVES * 0.62 * k];
    for (const [a, b, first] of [[[0, top], [bx, by], true], [[bx, by], feet, false]]) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(e), ny = Math.cos(e), long2 = l + (first ? 0.1 : 0.02), mx = (a[0] + b[0]) / 2 + Math.cos(e) * (first ? 0.05 : 0), my = (a[1] + b[1]) / 2 + Math.sin(e) * (first ? 0.05 : 0), at = (up, z) => [s * (mx + nx * up - px), my + ny * up - py, z, 0, 0, s * e];
      P.box(long2, 0.1, L - 0.1, WOOD, at(0.03, 0)); const n = Math.round(L / 1.25), pw = L / n; for (let i = 0; i < n; i++) { const z = -L / 2 + (i + 0.5) * pw; P.box(long2, 0.1, pw, TIN[(i * 5 + (first ? 0 : 2)) % 4], at(0.12, z)); if (i) P.box(long2, 0.09, 0.07, '#4a4d50', at(0.19, z - pw / 2)); }
      for (const q of [-1, 1]) P.box(long2, 0.34, 0.1, WHITE, at(-0.01, q * (L / 2 + 0.03)));
    }
    P.box(0.12, 0.24, L, WHITE, [s * (feet[0] + 0.02 - px), feet[1] + 0.03 - py, 0, 0, 0, 0]); P.box(0.42, 0.1, L + 0.06, '#494c4f', [s * (0.17 - px), top + 0.17 - py, 0, 0, 0, s * -0.42]); return P;
  };

  // [what it is, where it stands, how it is turned, where it ends up, how it lies there, how long that takes, how long it waits]
  const flat = Math.atan2(top - h, W), list = [
    [end(true), [0, 0, D], [0, 0, 0], [0, 0.12, D - 0.4], [-1.5, 0, 0], 1.05, 0.05], [end(false), [0, 0, -D], [0, Math.PI, 0], [0, 0.4, -D + 0.4], [-1.46, Math.PI, 0], 1.05, 0.12],
    [long, [-W, 0, 0], [0, -Math.PI / 2, 0], [-W + 0.3, 0.3, 0], [-1.45, -Math.PI / 2, 0], 1.1, 0.2], [long, [W, 0, 0], [0, Math.PI / 2, 0], [W - 0.3, 0.35, 0], [-1.43, Math.PI / 2, 0], 1.1, 0.16],
    [roof(1), [px, py, 0], [0, 0, 0], [px + 0.9, 0.95, 0.5], [0.03, 0.09, flat - 0.06], 1.0, 0.18], [roof(-1), [-px, py, 0], [0, 0, 0], [-px - 0.7, 1.1, -0.4], [-0.04, -0.07, -flat + 0.09], 1.1, 0.24]];
  const g = new THREE.Group(), all = new Parts(); for (const [make, p, e] of list) { const M = place(...p, ...e); for (const it of make().list) all.list.push({ ...it, m: M.clone().multiply(it.m) }); }
  const whole = all.mesh(mat); g.add(whole); let bits = null, live = [];
  const Eu = (e) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...e, 'YXZ'));
  const cut = () => (bits ||= list.map(([make, p, e, p1, e1, secs, wait]) => { const m = make().mesh(mat); g.add(m); return { m, p0: new THREE.Vector3(...p), q0: Eu(e), p1: new THREE.Vector3(...p1), q1: Eu(e1), secs, wait, t: 0 }; }));
  const api = { g, whole, top, up: true, w, d, h,
    // six pieces, ready to go (made the first time somebody comes near)
    ready() { for (const b of cut()) b.m.visible = !api.up; },
    // down it comes. then = the roof has landed
    fall(then) { if (!api.up) return; cut(); api.up = false; whole.visible = false; live = bits; bits.forEach((b, i) => { b.m.visible = true; b.t = -b.wait; b.then = i === 4 ? then : null; b.m.position.copy(b.p0); b.m.quaternion.copy(b.q0); }); },
    update(dt) { if (!live.length) return; live = live.filter((b) => { b.t += dt; if (b.t < 0) return true; const k = clamp(b.t / b.secs), e = k * k; b.m.position.lerpVectors(b.p0, b.p1, e); b.m.quaternion.slerpQuaternions(b.q0, b.q1, e); if (k < 1) return true; b.then?.(); return false; }); },
    stand() { live = []; api.up = true; whole.visible = true; for (const b of bits || []) b.m.visible = false; } };
  return api;
}

// the farm's own: what it takes to bring it down, and what happens then. c = its collider (county.js)
export function buildFarmBarn(scene, { at, c, mat, W, phone, d, on }) {
  const y = W.lieOf(at.x, at.z), b = buildBarn({ w: at.w, d: at.d, h: at.h, back: true }, mat), g = b.g; g.position.set(at.x, y, at.z); g.rotation.y = Math.PI; scene.add(g); c.top = y + b.top; c.g = { kind: 'bigbarn', get gone() { return !b.up; } };
  let t = 0;
  function fall(by, nx = 0, nz = 0) { if (!b.up) return false; b.fall(() => on.down(at.x, y, at.z, at.w, at.d)); on.going(by, at.x, y, at.z, nx, nz); return true; }
  return { root: g, barn: b, fall, at,
    // a shell in it, or one that went off against it
    shell: () => fall(d), near(x, z) { if (Math.abs(x - at.x) < at.w / 2 + 1.6 && Math.abs(z - at.z) < at.d / 2 + 1.6) fall(d); },
    // true = it is not in the way any more
    ram(h, s) { if (!b.up) return true; if (this.hard) return false;          // (PUT IT BACK has just stood it up)
      const v = -(s.vx * h.nx + s.vz * h.nz); if (!s.big || v < (s.tank ? 1.2 : 4)) return false; fall(s, -h.nx, -h.nz); s.vx *= 0.7; s.vz *= 0.7; return true; },
    update(dt, cam, sees, storm) {
      const l = Math.hypot(at.x - cam.x, at.z - cam.z); g.visible = l - 14 < sees; if (l < 90 && (t += dt) > 0.5) { t = -1e9; b.ready(); } b.update(dt);
      const S = storm?.S; if (b.up && storm?.alive && S.ef >= 3 && Math.hypot(at.x - S.x, at.z - S.z) < S.r + 4) { const x = at.x - S.x, z = at.z - S.z, q = Math.hypot(x, z) || 1; fall(null, z / q, -x / q); }
    },
    restore() { if (this.carved) { this.carved.big.restore((x, z) => Math.abs(x - at.x) < 2 && Math.abs(z - at.z) < 2); return 1; } if (b.up) return 0; b.stand(); return 1; } };          // (carved: the plow has been at it, and it is standing there in pieces: big.js)
}
