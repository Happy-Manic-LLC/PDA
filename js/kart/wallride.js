// Go-kart test: driving on a wall. A curved wall starts flat and curls up until it is nearly upright (raceway.js: `walls`). Drive
// onto its foot and this takes over from drive.js: the kart has a place along the wall and a height up it, speed presses it into
// the bend and the tyres hold it there. Too slow and it slides back down. Off the end it flies; off the top of a quarter pipe it
// goes up, comes round and lands back on it, nose down.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (r, dt) => 1 - Math.exp(-r * dt), TAU = Math.PI * 2, near0 = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
// the wall's cross-section, q metres up it from its foot: how far out, how high, how steep
export const phi = (w, q) => w.most * clamp(q / w.bend);
export const section = (w, q) => { const k = w.bend / w.most, f = phi(w, q), over = Math.max(0, q - w.bend); return { out: k * Math.sin(f) + over * Math.cos(w.most), up: k * (1 - Math.cos(f)) + over * Math.sin(w.most), f }; };
// a point's place against a wall: a = along it (metres), q = out past its foot, d = the way out, t = the way along
export function against(w, x, z, o = {}) {
  if (w.r) { const dx = x - w.c.x, dz = z - w.c.z, l = Math.hypot(dx, dz) || 1, th = Math.atan2(-dx, -dz); o.a = th * w.r; o.q = l - w.r; o.on = th > w.a0 && th < w.a1; o.dx = dx / l; o.dz = dz / l; }      // (th: 0 = north of its middle, going round toward the west)
  else { const dx = x - w.p.x, dz = z - w.p.z; o.dx = w.nx; o.dz = w.nz; o.q = dx * w.nx + dz * w.nz; o.a = -dx * w.nz + dz * w.nx; o.on = Math.abs(o.a) < w.half; }
  return o;
}
const alongOf = (w, a) => { if (w.r) { const th = a / w.r; return { dx: -Math.sin(th), dz: -Math.cos(th), tx: -Math.cos(th), tz: Math.sin(th), x: w.c.x - Math.sin(th) * w.r, z: w.c.z - Math.cos(th) * w.r, k: 1 / w.r }; } return { dx: w.nx, dz: w.nz, tx: -w.nz, tz: w.nx, x: w.p.x - w.nz * a, z: w.p.z + w.nx * a, k: 0 }; };
export const ends = (w) => (w.r ? [w.a0 * w.r, w.a1 * w.r] : [-w.half, w.half]);
export const spot = (w, a, q) => { const A = alongOf(w, a), S = section(w, q); return { x: A.x + A.dx * S.out, z: A.z + A.dz * S.out, up: S.up, f: S.f, A }; };

export function createRide({ T, walls, floor, tune, on = {} }) {
  const o = {}, m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  let r = null;
  function start(s, w) {
    const A = alongOf(w, o.a), fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), al = fx * A.tx + fz * A.tz, out = fx * A.dx + fz * A.dz, v = s.vx * fx + s.vz * fz, dir = al >= 0 ? 1 : -1;
    r = { w, a: o.a, q: Math.max(0.02, o.q), v, psi: Math.atan2(out, Math.abs(al)), dir, slip: 0, h: 0, vh: 0, spin: 0, time: 0, high: 0, floor: floor(A.x - A.dx * 0.2, A.z - A.dz * 0.2), yaw0: s.yaw, best: 0 };
    s.ride = r; s.air = false; s.seat = true;
  }
  function pose(s) {
    const P = spot(r.w, r.a, Math.min(r.q, r.w.len)), { A } = P, c = Math.cos(P.f), n = Math.sin(P.f), cp = Math.cos(r.psi), sp = Math.sin(r.psi);
    s.x = P.x; s.z = P.z; s.y = r.floor + P.up + r.h;
    Y.set(-A.dx * n, c, -A.dz * n); Z.set(A.tx * r.dir * cp + A.dx * c * sp, n * sp, A.tz * r.dir * cp + A.dz * c * sp).normalize(); X.crossVectors(Y, Z); m.makeBasis(X, Y, Z); e.setFromRotationMatrix(m);
    s.pitch = -e.x; s.yaw = e.y; s.roll = e.z;
  }
  function leave(s, fly, vy = 0) {
    const A = alongOf(r.w, r.a), f = phi(r.w, Math.min(r.q, r.w.len)), cp = Math.cos(r.psi), sp = Math.sin(r.psi), al = r.v * cp * r.dir, up = r.v * sp - r.slip, h = up * Math.cos(f);
    s.vx = A.tx * al + A.dx * h; s.vz = A.tz * al + A.dz * h; s.seat = true; s.yaw = Math.atan2(A.tx * r.dir * cp + A.dx * sp, A.tz * r.dir * cp + A.dz * sp);
    if (fly) { s.air = true; s.airTime = 0.02; s.vy = Math.max(vy, up * Math.sin(f)); } else { s.pitch = 0; s.air = false; s.roll = 0; }
    s.ride = null; const was = r; r = null; on.done?.(was);
  }
  // true = it did the driving this step
  function step(s, dt, inp) {
    if (!r) {
      if (s.speed < 0.6) return false; let w = null;
      for (const q of walls) { against(q, s.x, s.z, o); if (o.on && o.q > 0 && o.q < 1.3 && (s.vx * o.dx + s.vz * o.dz > 0.15)) { const fl = floor(s.x - o.dx * (o.q + 0.2), s.z - o.dz * (o.q + 0.2)); if (s.y - fl < 1.2) { w = q; break; } } }
      if (!w) return false; start(s, w);
    }
    const w = r.w, G = T.jump.gravity, base = T.engine.topSpeed, boost = inp.dead ? 0 : inp.boost || 0, gas = inp.dead ? 0 : inp.gas; r.time += dt;
    s.gas = gas; s.pGas = inp.gas; s.pBrake = Math.max(inp.brake || 0, 0); s.hand = inp.hand; s.on = !inp.dead; s.braking = inp.brake || 0; s.surf = s.rearSurf = 3; s.drift = 0; s.driftTime = 0; s.beta = 0; s.berm = 0; s.slide = Math.abs(r.slip); s.wet = 0;
    const lock = T.steer.max * (1 - T.steer.highSpeed * clamp(Math.abs(r.v) / base)); s.steer += (inp.steer * lock - s.steer) * ease(T.steer.speed, dt);
    if (r.h > 0 || r.vh > 0) {                                       // off the top of a quarter pipe
      r.vh -= G * dt; r.h += r.vh * dt; r.a += r.v * Math.cos(r.psi0) * r.dir * dt * 0.8; r.t += dt; const turn = (r.psi0 > 0 ? -2 * r.psi0 : 0) / r.long; r.spin += inp.steer * 7.5 * T.jump.air * dt; r.psi = r.psi0 + turn * r.t - r.spin * r.side; s.airTime = r.t; s.air = true;
      if (r.h <= 0) { const sp = near0(r.psi - -r.psi0), full = Math.round((r.psi0 * 2 * -1 - (r.psi - r.psi0)) / TAU); const v = Math.hypot(r.v * Math.cos(r.psi0), r.vh); r.h = 0; const hit = -r.vh * 0.45; r.vh = 0; r.psi = -r.psi0; r.v = v * (Math.abs(sp) < 1 ? 1 : 0.45); r.q = w.len - 0.02; s.air = false; on.flown?.({ turns: Math.abs(full), air: r.t, clean: Math.abs(sp) < 1, high: r.high }); s.hv -= Math.min(2, hit * 0.3); on.land?.(hit, r.t); r.high = 0; }
      r.high = Math.max(r.high, r.h);
    } else {
      s.air = false; const f = phi(w, r.q), A = alongOf(w, r.a), v = r.v, cp = Math.cos(r.psi), al = v * cp, cen = al * al * A.k;
      // which way "right" is: + when the wall is on the driver's right
      const rx = -A.tz * r.dir, rz = A.tx * r.dir; r.side = rx * A.dx + rz * A.dz > 0 ? 1 : -1;
      const N = Math.max(0, G * Math.cos(f) + cen * Math.sin(f)), mu = 1.05 * tune.wall, pull = G * Math.sin(f) - cen * Math.cos(f), hold = mu * N + (Math.abs(v) > 3 ? 1.2 : 0);
      // engine and brakes along the way it points; going up costs, coming down pays
      const top = base * (1 + T.turbo.speed * boost), push = T.engine.accel * (1 + T.turbo.power * boost); let a = gas * push * clamp(1 - (v / top) ** 2) * Math.min(1, 0.35 + N / G); if (inp.brake > 0) a -= v > 0.3 ? T.engine.brake * inp.brake * Math.min(1, N / G) : T.engine.accel * 0.5 * inp.brake * clamp(1 + v / T.engine.reverse);
      a -= G * Math.sin(f) * Math.sin(r.psi) * 0.92; r.v += a * dt; if (!gas && !inp.brake) r.v -= Math.sign(r.v) * Math.min(Math.abs(r.v), 0.9 * dt); if (v > top) r.v -= (v - top) * 0.9 * dt;
      // the front wheels, as far as they can hold; and the way straight on carries it up the wall
      const bite = Math.max(3, mu * N), roll = v * Math.tan(s.steer) / 1.1, wr = Math.sign(roll) * Math.min(Math.abs(roll), bite / Math.max(1, Math.abs(v))); s.w += (wr - s.w) * ease(T.steer.response, dt);
      r.psi += (s.w * r.side + v * Math.abs(cp) * A.k * Math.cos(f) * Math.sign(cp || 1)) * dt;
      // the nose falls away downhill, less the harder it is pressed on; and a little of its own accord the kart lines up with the wall
      r.psi -= Math.sin(f) * Math.cos(r.psi) * Math.max(0, G - cen * 0.8) * 0.055 * dt * (Math.abs(v) > 2 ? 1 : 2.5); if (f > 0.7 && Math.abs(inp.steer) < 0.25 && w.r) r.psi -= r.psi * ease(1.6 * tune.wall, dt);
      const over = Math.max(0, Math.abs(pull) - hold) * Math.sign(pull); r.slip += (over ? over * 0.8 : 0) * dt; if (!over) r.slip *= Math.exp(-5 * dt); r.slip = clamp(r.slip, -6, 9);
      r.a += r.v * Math.cos(r.psi) * r.dir * dt; r.q += (r.v * Math.sin(r.psi) - r.slip) * dt; s.latAcc += (clamp(cen * r.side, -14, 14) - s.latAcc) * ease(8, dt);
      if (f > 0.45) { r.best = w.r ? r.time : r.best + dt; on.riding?.(r, dt); }
      const [e0, e1] = ends(w);
      if (r.q >= w.len) {
        const up = r.v * Math.sin(r.psi) - r.slip;
        if (!w.r && up > 2.2) { r.q = w.len; r.vh = up * 0.97; r.h = 0.001; r.t = 0; r.psi0 = r.psi; r.spin = 0; r.long = 2 * r.vh / G; r.high = 0; on.launch?.(r.vh); }
        else { r.q = w.len; r.psi = Math.min(r.psi, 0); if (up > 1.5) { r.v *= 0.96; on.scrape?.(up); } }
      }
      pose(s);
      if (r.q <= 0) { r.q = 0; pose(s); leave(s, false); s.x -= A.dx * 0.05; s.z -= A.dz * 0.05; finish(s, dt, gas, base); return true; }
      if (r.a < e0 || r.a > e1) { pose(s); const high = section(w, r.q).up; if (high > 0.25) { leave(s, true); const nudge = w.r ? 2.6 : 0.9; s.vx -= A.dx * nudge; s.vz -= A.dz * nudge; } else leave(s, false); finish(s, dt, gas, base); return true; }
    }
    pose(s); { const A = alongOf(w, r.a), f = phi(w, Math.min(r.q, w.len)), al = r.v * Math.cos(r.psi) * r.dir, up = r.v * Math.sin(r.psi) - r.slip; if (r.h > 0) { s.vx = A.tx * al * 0.8; s.vz = A.tz * al * 0.8; s.vy = r.vh; } else { s.vx = A.tx * al + A.dx * up * Math.cos(f); s.vz = A.tz * al + A.dz * up * Math.cos(f); s.vy = up * Math.sin(f); } }
    finish(s, dt, gas, base); return true;
  }
  function finish(s, dt, gas, base) {
    const q = s.ride, v = q ? q.v : Math.hypot(s.vx, s.vz); s.vf = v; s.vl = 0; s.speed = q ? Math.abs(q.v) : Math.hypot(s.vx, s.vz); s.rearSpeed += ((gas > 0 ? Math.max(v, gas * base * 0.4) : v) - s.rearSpeed) * ease(12, dt);
    const K = T.susp.stiffness, C = T.susp.damping; s.hv += (-K * s.h - C * s.hv) * dt; s.h = clamp(s.h + s.hv * dt, -0.105, 0.13); s.pv += (-K * s.p - C * s.pv) * dt; s.p = clamp(s.p + s.pv * dt, -0.22, 0.22); s.rv += (-K * s.r - C * s.rv) * dt; s.r = clamp(s.r + s.rv * dt, -0.24, 0.24);
    const to = clamp(Math.abs(s.rearSpeed) / base, 0, 1.2) * 0.86 + gas * 0.14; s.revs += (to - s.revs) * ease(to > s.revs ? 9 : 5, dt);
  }
  return { step, drop(s) { r = null; s.ride = null; }, get now() { return r; } };
}
