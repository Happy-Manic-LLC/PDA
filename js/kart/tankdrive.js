// Go-kart test: how GRAND PRIZE drives. Numbers only, and like the truck's (truckdrive.js) it writes into the one shared state `s`,
// so the cameras, the sounds, the run and the animals need not know what you are in. s.tank says it is this one.
// It is sixty tons on fourteen sprung wheels, seven a side, each on an arm of its own with a long way to go up and down
// (T.tank.travel). An arm drops as fast as its spring can push it and comes up as the ground does; its spring and its damper push
// the hull, which floats on the fourteen of them: it squats, dives, leans and rocks, and settles after one short bounce.
// Near the top of its travel a wheel meets a stiff stop. There is no steering wheel: each track has a speed
// of its own (s.run is how far each has gone round), and the difference turns it, so standing still it turns on the spot.
// Hardly anything stops it. Fences, bushes, sheds and trees go down, house walls burst, cars are pressed flat (junk.js);
// only the edges of the world, cliffs and big machines hold.
import { SURF } from './drive.js';
import { deep } from './grounds.js';
import { R } from './truck.js';
import { TRACK_X, WHEEL_Z } from './tank.js';

const GRIP = ['grass', 'dirt', 'mud', 'concrete', 'street', 'mud', 'trail', 'leaves', 'creek', 'gravel', 'rock', 'roots'];
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const PITCH2 = 6.4, ROLL2 = 2.1, SQUAT = 2.7, DIVE = 3.0, LEAN = 2.0;                          // how hard the hull is to tip, nose up and sideways
const NOSE = [[4.05, 0.42], [4.7, 0.95], [-4.05, 0.42], [-4.7, 0.95]];                // the tracks slope up at each end: they climb with that, not with a wheel
// what runs into things: circles all round the outline
const OUT = [[1.62, 4.2], [0, 4.25], [-1.62, 4.2], [1.62, 2.1], [-1.62, 2.1], [1.62, 0], [-1.62, 0], [1.62, -2.1], [-1.62, -2.1], [1.62, -4.2], [0, -4.25], [-1.62, -4.2]], RIM = 0.78;
export const TANK = { HL: 4.95, HW: 2.4, TOP: 3.25, MASS: 6 };          // half its length and width, how high the roof is, how many times the truck it weighs

export function createTank(T, world, on, s) {
  const N = WHEEL_Z.length, trav = [new Float32Array(N), new Float32Array(N)], two = () => [new Float32Array(N), new Float32Array(N)], vel = two(), was2 = two(), drop = two(), floor = two(), touch = two(), hits = [], near = [], rocks = []; Object.assign(s, { tank: 0, trav, run: [0, 0], track: [0, 0], pivot: 0 });
  let rb = null, pull = 0, thud = 0, push = 0, grindAt = 0, fall = 0, side = 0;

  // how high the ground is under a point, with the rocks, cars and wreckage lying on it. Fills in what it is standing on
  let over = null, on1 = null;
  // (x1, z1 = the same place, but under the hull and not the track: a small car goes between the tracks, and the belly is on it)
  function under(x, z, x1, z1) {
    let g = world.heightAt(x, z); over = on1 = null; for (const c of rocks) { const d2 = (x - c.x) ** 2 + (z - c.z) ** 2, r2 = c.r * c.r; if (d2 < r2) g += Math.sqrt(r2 - d2) * 0.35; }
    if (s.on1) for (const c of s.on1) { let t = c.top(x, z); if (t === null && x1 !== undefined) { t = c.top(x1, z1, 0.3); if (t !== null) t -= 0.08; } if (t !== null && t > g) { g = t; over = c; } } if (rb?.any) { const t = rb.top(4, x, z); if (t > g + 0.02) { g = t; on1 = rb.at; } } return g;
  }

  function reset(p) {
    Object.assign(s, { x: p.x, z: p.z, yaw: p.yaw, vx: 0, vz: 0, vy: 0, w: 0, steer: 0, steerRear: 0, vf: 0, vl: 0, speed: 0, beta: 0, drift: 0, driftTime: 0, air: false, airTime: 0, pitch: 0, roll: 0, pv: 0, rv: 0,
      h: 0, hv: 0, p: 0, r: 0, rearSpeed: 0, slide: 0, latAcc: 0, longAcc: 0, mud: 0, revs: 0, landed: 9, berm: 0, bermTime: 0, burst: 0, bermHigh: 0, wheelie: 0, big: 1, tank: 1, over: 0, spinP: 0, spinR: 0, ox: 0, oy: 0, oz: 0, ok: 0, tumble: false, pivot: 0 });
    s.rub = s.hung = s.wall = s.labour = s.stuck = 0; pull = thud = fall = push = 0; s.track[0] = s.track[1] = 0; const v = p.speed || 0; s.vx = Math.sin(s.yaw) * v; s.vz = Math.cos(s.yaw) * v; s.on1 = null; rocks.length = 0;
    const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), at = (x, z) => world.heightAt(s.x + fz * x + fx * z, s.z - fx * x + fz * z), f = (at(TRACK_X, 3.2) + at(-TRACK_X, 3.2)) / 2, b = (at(TRACK_X, -3.2) + at(-TRACK_X, -3.2)) / 2, l = (at(TRACK_X, 3.2) + at(TRACK_X, -3.2)) / 2, r = (at(-TRACK_X, 3.2) + at(-TRACK_X, -3.2)) / 2;
    s.pitch = Math.atan2(f - b, 6.4); s.roll = Math.atan2(l - r, TRACK_X * 2); s.y = (f + b) / 2; for (const a of [...trav, ...vel, ...was2, ...drop]) a.fill(0); for (const a of touch) a.fill(1); for (const a of floor) a.fill(NaN); corners(fx, fz); for (const q of s.wheel) Object.assign(q, { trav: 0, comp: 0, cv: 0, car: null, spin: v, hit: true, load: 1, on: null });
  }
  // the four ends of the tracks, for everything that asks about "the wheels"
  function corners(fx, fz) {
    s.wheel.forEach((q, i) => { const k = i % 2, sx = k ? -1 : 1, z = i < 2 ? 3.24 : -3.24, j = i < 2 ? 0 : N - 1; q.x = s.x + fz * sx * TRACK_X + fx * z; q.z = s.z - fx * sx * TRACK_X + fz * z; q.g = s.y + sx * TRACK_X * Math.sin(s.roll) + z * Math.sin(s.pitch) + trav[k][j] + R; q.y = q.g; q.surf = world.surfAt(q.x, q.z); });
  }

  function step(dt, inp) {
    const C = T.tank, W = Math.max(0.3, C.weight), G = C.gravity; rb = on.rubble; rb?.step(s, dt, inp.dead ? 0 : Math.max(inp.gas, inp.brake || 0)); let fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), rx = -fz, rz = fx;
    let vf = s.vx * fx + s.vz * fz, vl = s.vx * rx + s.vz * rz; const was = vf, boost = inp.dead ? 0 : inp.boost || 0, gas = inp.dead ? 0 : inp.gas, top = C.topSpeed * (1 + C.boost * boost), feet = s.feet ?? 1;
    s.surf = world.surfAt(s.x + fx * 3.2, s.z + fz * 3.2); s.rearSurf = world.surfAt(s.x - fx * 3.2, s.z - fz * 3.2); s.gas = gas; s.pGas = inp.gas; s.pBrake = inp.brake || 0; s.hand = inp.hand; s.on = !inp.dead; s.braking = 0; s.steer = inp.steer * 0.3; s.steerRear = 0;
    const S = SURF[s.rearSurf], grip = (T.grip[GRIP[s.surf]] + T.grip[GRIP[s.rearSurf]]) / 2;

    // ---- the turbine takes its time, and so does everything after it
    pull += (gas - pull) * ease(gas > pull ? 4.2 : 6, dt); const easy = 1 - (1 - S.power) * 0.16, topS = top * (1 - (1 - S.top) * 0.08) * (s.x > 900 ? 1 - 0.5 * deep(s.x, s.z) : 1), slope = Math.atan2(rise(1) - rise(-1), 6.48);
    if (feet > 0) {
      s.landed += dt; let a = 0; if (gas > 0) a += vf < -0.3 ? 6 * gas : pull * C.power / W * (1 + 0.6 * boost) * easy * clamp(1.1 - (Math.max(0, vf) / topS) ** 2.2) * (1 + 0.3 * clamp(1 - vf / 4));
      if (inp.brake > 0) { if (vf > 0.4) { a -= C.brake / Math.sqrt(W) * inp.brake; s.braking = inp.brake; } else if (!inp.dead) a -= inp.brake * C.power * 0.6 / W * clamp(1 + vf / C.reverse); }
      if (vf > topS) a -= (vf - topS) * 0.7; vf += a * feet * dt; const rub = ((gas > 0 || inp.brake > 0 ? 0.1 : C.coast / W) + (inp.hand ? 7 : 0) + S.drag * 0.02 * Math.abs(vf) + s.rub * 0.25 * Math.abs(vf)) * feet * dt; vf = Math.abs(vf) <= rub && !(gas > 0 || inp.brake > 0) ? 0 : vf - Math.sign(vf) * Math.min(rub, Math.abs(vf)); { const wet = world.wet?.(s.x, s.z) || 0; if (wet > 0.1) vf *= Math.exp(-Math.min(1, wet) * 0.3 * feet * dt); }
      push += (clamp((vf - was) / dt, -13, 13) - push) * ease(13, dt);          // (what the tracks do to it, not the hill: that is what tips the hull)
      if (Math.abs(slope) > 0.03) { const g = Math.sin(clamp(slope, -0.9, 0.9)) * G * C.hills * feet * dt; if (Math.abs(vf) > 0.05 || Math.abs(slope) > 0.35 || gas > 0 || inp.brake > 0) vf -= g; }
    } else push *= Math.exp(-8 * dt);
    // ---- one track against the other. Standing still, one goes forward and the other back; rolling, one slows down
    const slow = clamp(1 - Math.abs(vf) / 3.2), wide = C.turn / Math.sqrt(1 + (vf / 11) ** 2), rate = wide + (C.pivot - wide) * slow, firm = 0.72 + 0.28 * clamp(grip / 9), want = inp.dead ? 0 : inp.steer * rate * firm;
    if (feet > 0) { s.w += (want - s.w) * ease((Math.abs(want) > Math.abs(s.w) ? 2.3 + 0.7 * (1 - slow) : 3.6) / Math.sqrt(W), dt) * feet; const nl = vl * Math.exp(-(0.55 + grip * 0.3) / Math.sqrt(W) * feet * dt); vl = nl; vf -= Math.sign(vf) * Math.min(Math.abs(vf), Math.abs(s.w) * C.scrub * feet * dt); } else s.w *= Math.exp(-0.25 * dt);
    const half = s.w * TRACK_X; for (let k = 0; k < 2; k++) { const sx = k ? -1 : 1, v = (feet > 0 ? vf : gas > 0 ? Math.max(vf, gas * top * 0.8) : vf * 0.9) + sx * half; s.track[k] += (v - s.track[k]) * ease(feet > 0 ? 14 : 3, dt); s.run[k] += s.track[k] * dt; }
    s.pivot = clamp(Math.abs(half) / 1.2) * slow; s.rearSpeed = Math.max(Math.abs(s.track[0]), Math.abs(s.track[1])) * (vf < -0.2 ? -1 : 1);
    s.latAcc += (-s.w * vf * feet - s.latAcc) * ease(8, dt); s.longAcc += (clamp(feet ? (vf - was) / dt : 0, -14, 14) - s.longAcc) * ease(8, dt); s.slide = feet ? Math.abs(vl) + s.pivot * 2.2 + Math.abs(half) * 0.35 : 0;
    s.vx = fx * vf + rx * vl; s.vz = fz * vf + rz * vl; s.yaw -= s.w * dt; s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt; s.pitch += s.pv * dt; s.roll += s.rv * dt; fx = Math.sin(s.yaw); fz = Math.cos(s.yaw);

    // ---- the ground, under every road wheel
    world.collide(s.x, s.z, 5.4, near); rocks.length = 0; for (const h of near) if (h.kind === 'rock' && h.c?.type === 'circle' && h.c.r < 1.25) rocks.push(h.c); if (rb?.any) rb.round(4, s.x, s.z, 5.4);
    const k = 80 * Math.max(0.1, C.stiffness) / W ** 0.3, c = 2 * C.damping * Math.sqrt(k), up = Math.max(0.05, C.travel), low = -up * 0.8, climb = Math.abs(vf) + Math.abs(half), sp = Math.sin(s.pitch), cr = Math.cos(s.roll), sr = Math.sin(s.roll); let az = -G, ap = 0, ar = 0, n = 0, bottom = 0, lift = 0, rub1 = 0, heavy = 0;
    const feel = (lx, lz, ly, j, sd) => {
      const x = s.x + fz * lx * cr + fx * lz, z = s.z - fx * lx * cr + fz * lz, y = s.y + lx * sr + lz * sp + ly; let g = under(x, z, s.x + fz * lx * 0.42 + fx * lz, s.z - fx * lx * 0.42 + fz * lz);
      if (j >= 0) { const old = floor[sd][j]; if (g > old && touch[sd][j]) g = Math.min(g, old + (over || on1 ? 1.8 + 0.7 * climb : 1.5 + 1.1 * climb) * dt); floor[sd][j] = g; } const comp = g - y;          // (a round wheel rolls up a step, it does not jump up it)
      if (on1) { rub1 += j >= 0 ? 1 / 14 : 0; rb.grind(on1, 7, Math.sign(vf || 1) * 5, dt, fx, fz); if (comp > 0.12) heavy = Math.max(heavy, comp); } return comp;
    };
    for (let sd = 0; sd < 2; sd++) {
      const lx = sd ? -TRACK_X : TRACK_X;
      for (let j = 0; j < N; j++) {
        const lz = WHEEL_Z[j], comp = feel(lx, lz, 0, j, sd), at = trav[sd][j]; drop[sd][j] = Math.min(4.5, drop[sd][j] + 60 * dt); const free = Math.max(low, at - drop[sd][j] * dt); if (comp >= free) {
          const cv = clamp((comp - (touch[sd][j] ? was2[sd][j] : at)) / dt, -9, 9); vel[sd][j] += (cv - vel[sd][j]) * ease(90, dt); const v = vel[sd][j]; let F = G + k * comp + c * (v > 0 ? 0.85 : 1.2) * v; if (comp > up * 0.6) F += k * 1.4 * (comp - up * 0.6); const ov = comp - up; if (ov > 0) { F += 480 * ov + 26 * Math.max(0, v); bottom = Math.max(bottom, v); if (ov > 0.16) lift = Math.max(lift, ov - 0.16); }
          F = Math.max(0, F) / 14; az += F; ap += F * lz / PITCH2; ar += F * lx / ROLL2; n++; trav[sd][j] = Math.min(comp, up + 0.04); drop[sd][j] = Math.max(0, -v); touch[sd][j] = 1; was2[sd][j] = comp;
        } else { vel[sd][j] = 0; touch[sd][j] = 0; trav[sd][j] = free; }
      }
      for (const [lz, ly] of NOSE) { const comp = feel(lx, lz, ly, -1, sd); if (comp > 0) { const F = Math.max(0, Math.min(110, 240 * comp) - 26 * Math.max(0, s.vy + s.pv * lz)) / 14; az += F; ap += F * lz / PITCH2; ar += F * lx / ROLL2; } }
    }
    s.feet = n / 14; s.rub += (clamp(rub1) - s.rub) * ease(rub1 > s.rub ? 10 : 5, dt); if (lift) { s.y += lift * Math.min(1, dt * 30); s.vy = Math.max(s.vy, 0); }
    if (s.rub > 0.08 && (grindAt -= dt) <= 0 && Math.abs(vf) + Math.abs(half) > 0.5) { grindAt = 0.16 + Math.random() * 0.12; on.heave?.(clamp(0.15 + heavy + Math.abs(vf) * 0.03), 2); }
    // squat, dive and lean
    if (n) { ap += push * (push > 0 ? SQUAT : DIVE) * feet / PITCH2; ar -= clamp(s.w * vf, -8, 8) * LEAN * feet / ROLL2; s.pv *= Math.exp(-0.4 * dt); s.rv *= Math.exp(-0.6 * dt); } else { az -= G * 0.45; const to = clamp(-0.12 - s.pitch * 0.9, -0.55, 0.3); s.pv += (to - s.pv) * ease(2.6, dt); s.rv += (-s.roll * 1.2 - s.rv) * ease(2.6, dt); }          // (so much of it comes down soon, and nearly level)
    az -= 16 * (1 - n / 14) * Math.max(0, s.vy - 3.2);          // (and off a steep lip it is not thrown up like a kart)
    s.vy += az * dt; s.pv += ap * dt; s.rv += ar * dt; if (Math.abs(s.pitch) > 0.95) { s.pitch = Math.sign(s.pitch) * 0.95; if (s.pitch * s.pv > 0) s.pv = 0; } if (Math.abs(s.roll) > 0.62) { s.roll = Math.sign(s.roll) * 0.62; if (s.roll * s.rv > 0) s.rv = 0; }
    if (!n) { s.airTime += dt; s.landed = 0; fall = Math.min(fall, s.vy); if (s.airTime > 0.06 && !s.air) { s.air = true; on.launch?.(s.vy); } }
    else if (s.airTime > 0) { const t = s.airTime, hit = Math.max(0, -Math.min(fall, s.vy)); if (s.air && t > 0.1) { on.land?.(hit * 1.25, t, true); if (hit > 1.2) on.slam?.(hit, t); } s.air = false; s.airTime = 0; fall = 0; }
    if (bottom > 1.3 && thud <= 0) { thud = 0.35; on.thud?.(bottom * 1.4); } thud -= dt;

    // ---- running into things. Hardly any of them notice for long
    side = 1 - side; const mx = s.muzzle; if (mx && Math.hypot(s.vx, s.vz) + Math.abs(s.w) > 0.3 && mx.y < 3.4 + s.y) for (const h of world.collide(mx.x, mx.z, 0.4, hits, mx.y)) if (h.c?.bay && !h.c.bay.solid) on.breach?.(h.c.bay, h, s);          // (the gun goes through the wall first)
    for (let i = 0; i < OUT.length; i++) {
      const [lx, lz] = OUT[i]; if (i > 2 && i < 9 && (i & 1) !== side) continue; const px = s.x + fz * lx + fx * lz, pz = s.z - fx * lx + fz * lz, low = s.y + lz * sp; world.collide(px, pz, RIM, hits); if (i % 3 === 1 || i < 3) cliffs(px, pz, low, hits);
      for (const h of hits) {
        const q = h.c; if (q && (low + 0.55 > q.top || (h.kind === 'rock' && q.type === 'circle' && q.r < 1.25) || (q.type === 'circle' && q.r < 0.13))) continue; if (q?.soft) { on.flatten?.(q.soft, s.vx, s.vz); continue; } if (q?.tree && on.fell?.(q.tree, h, s)) continue; if (q?.bay && on.breach?.(q.bay, h, s)) continue; if (q?.g && on.ram?.(q.g, h, s)) continue; if (q?.lip) continue;
        const d = Math.min(h.depth, 0.5); s.x += h.nx * d; s.z += h.nz * d; const vn = s.vx * h.nx + s.vz * h.nz; if (vn >= 0) { s.w *= Math.exp(-3 * dt); continue; } s.vx -= 1.04 * vn * h.nx; s.vz -= 1.04 * vn * h.nz; s.w += clamp(((px - s.x) * h.nz - (pz - s.z) * h.nx) * vn * 0.02, -0.5, 0.5); if (vn < -0.8) { s.pv += clamp((fx * h.nx + fz * h.nz) * -vn * 0.03, -0.35, 0.35); on.hit?.(h.kind, -vn, px - h.nx * RIM, pz - h.nz * RIM); }
      }
    }
    s.vf = s.vx * fx + s.vz * fz; s.vl = s.vx * -fz + s.vz * fx; s.speed = Math.hypot(s.vx, s.vz); s.h = s.hv = s.p = s.r = 0; corners(fx, fz); for (let i = 0; i < 4; i++) { const q = s.wheel[i]; q.hit = touch[i % 2][i < 2 ? 0 : N - 1] > 0; q.trav = 0; q.spin = s.track[i % 2]; }
    if (feet && s.speed + s.pivot > 0.6) { if (s.surf === 8) s.mud = Math.max(0, s.mud - dt * 0.35); else if (s.surf === 2 || s.surf === 5 || s.rearSurf === 2) s.mud = Math.min(1, s.mud + dt * 0.12); else if (T.wash.dry > 0 && s.mud > 0.12) s.mud = Math.max(0.12, s.mud - dt / T.wash.dry); }
    const rev = 0.14 + 0.5 * clamp(Math.abs(s.rearSpeed) / C.topSpeed, 0, 1.3) + 0.34 * gas + 0.12 * Math.abs(inp.steer); s.revs += ((s.on ? rev : 0) - s.revs) * ease(rev > s.revs ? 2.2 : 1.1, dt);
  }
  const rise = (e) => { const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); return world.heightAt(s.x + fx * e * 3.24, s.z + fz * e * 3.24); };
  // rock faces, too steep even for this
  function cliffs(x, z, y, out) {
    if (!world.rough?.(x, z)) return; const base = Math.max(world.heightAt(x, z), y); let gx = 0, gz = 0, m = 0; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, cx = Math.cos(a), cz = Math.sin(a), h = world.heightAt(x + cx * 1.5, z + cz * 1.5) - base; if (h > 2.1) { gx += cx * h; gz += cz * h; m = Math.max(m, h); } }
    if (m) { const l = Math.hypot(gx, gz) || 1; out.push({ nx: -gx / l, nz: -gz / l, depth: Math.min(0.14, (m - 2.1) * 0.2), kind: 'rock' }); }
  }
  // the gun going off: all of it is thrown back and rocks on its springs. at = where the gun points from the hull's nose (radians, + = left)
  function recoil(at, v) { const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), c = Math.cos(at), l = Math.sin(at), k = v / Math.sqrt(Math.max(0.3, T.tank.weight)); s.vx -= (fx * c + fz * l) * k * 0.95; s.vz -= (fz * c - fx * l) * k * 0.95; s.pv += c * k * 0.44; s.rv += l * k * 0.55; s.vy += k * 0.2; }
  return { s, step, reset, recoil };
}
