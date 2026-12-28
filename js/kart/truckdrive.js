// Go-kart test: how CAP CRUSHER drives. Numbers only, like drive.js, and it writes into the very same state `s` (d in the
// rest of the code), so the camera, the sounds, the run and the animals need not know which of the two you are in.
// The body is a heavy box on four springs. Every wheel feels for its own ground (and for the junk cars on it), pushes the
// body up from its own corner, and hangs down when there is nothing under it; the wallowing, the squat, the bounces and
// the jumps all come out of that. Steering, grip and speed are worked out flat, along the heading, as for the kart.
import { SURF } from './drive.js';
import { R, AX, AZ } from './truck.js';

const GRIP = ['grass', 'dirt', 'mud', 'concrete', 'street', 'mud', 'trail', 'leaves', 'creek', 'gravel', 'rock', 'roots'];
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const PITCH2 = 2.6, ROLL2 = 1.25;                         // how hard the body is to tip, nose up and sideways (its radius of gyration, squared)
const ROUND = [-0.92, -0.6, -0.25, 0, 0.25, 0.6, 0.92].map((q) => [q * R, Math.sqrt(1 - q * q) * R]);           // points round the bottom of a tyre
export const HULL = 1.5, HULLS = [1.2, -1.2];               // what runs into walls: two circles, one over each axle

export function createTruck(T, world, on, s) {
  Object.assign(s, { steerRear: 0, rearOn: true, big: 0, wheelie: 0, wheel: Array.from({ length: 4 }, () => ({ trav: 0, comp: 0, cv: 0, g: 0, hit: false, spin: 0, car: null, x: 0, z: 0, y: 0, surf: 3, bump: 0 })) });
  const W4 = s.wheel, POS = [[AX, AZ], [-AX, AZ], [AX, -AZ], [-AX, -AZ]], hits = [], near = [];
  let pull = 0, wound = 0, rough = 0, dirY = 1;

  function hubs() {                                         // where each wheel's middle would be with its spring at rest
    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), sp = Math.sin(s.pitch), cp = Math.cos(s.pitch), sr = Math.sin(s.roll), cr = Math.cos(s.roll);
    dirY = cp * cr;
    POS.forEach(([lx, lz], i) => { const x = lx * cr - R * sr, y1 = lx * sr + R * cr, y = y1 * cp + lz * sp, z = -y1 * sp + lz * cp, q = W4[i]; q.x = s.x + x * cy + z * sy; q.z = s.z - x * sy + z * cy; q.y = s.y + y; });
  }
  // how high a wheel's middle must be to roll over what is under it: ground, rocks, a car
  function under(q, fx, fz) {
    let h = -99; q.rock = 0; world.collide(q.x, q.z, R * 0.9, near); const rocks = near.filter((c) => c.kind === 'rock' && c.c?.r < 0.95);
    for (const [a, up] of ROUND) { const x = q.x + fx * a, z = q.z + fz * a; let g = world.heightAt(x, z); for (const c of rocks) { const d2 = (x - c.c.x) ** 2 + (z - c.c.z) ** 2, r2 = c.c.r * c.c.r; if (d2 < r2) g += Math.sqrt(r2 - d2) * 0.6; } h = Math.max(h, g + up); if (q.car) { const t = q.car.top(x, z); if (t !== null) h = Math.max(h, t + up); } }
    return h;
  }

  function reset(p) {
    Object.assign(s, { x: p.x, z: p.z, yaw: p.yaw, vx: 0, vz: 0, vy: 0, w: 0, steer: 0, steerRear: 0, vf: 0, vl: 0, speed: 0, beta: 0, drift: 0, driftTime: 0, air: false, airTime: 0, pitch: 0, roll: 0, pv: 0, rv: 0,
      h: 0, hv: 0, p: 0, r: 0, rearSpeed: 0, slide: 0, latAcc: 0, longAcc: 0, mud: 0, revs: 0, landed: 9, berm: 0, bermTime: 0, burst: 0, bermHigh: 0, wheelie: 0, big: 1 });
    const v = p.speed || 0; s.vx = Math.sin(s.yaw) * v; s.vz = Math.cos(s.yaw) * v; s.rearSpeed = v; pull = rough = 0; wound = 1;
    s.y = world.heightAt(s.x, s.z); for (const q of W4) Object.assign(q, { trav: 0, comp: 0, cv: 0, car: null, spin: v, hit: true });
    hubs(); const g = W4.map((q) => under(q, Math.sin(s.yaw), Math.cos(s.yaw))); s.pitch = Math.atan2((g[0] + g[1] - g[2] - g[3]) / 2, AZ * 2); s.roll = Math.atan2((g[0] + g[2] - g[1] - g[3]) / 2, AX * 2); s.y = (g[0] + g[1] + g[2] + g[3]) / 4 - R; W4.forEach((q, i) => { q.g = g[i]; });
  }

  function step(dt, inp) {
    const C = T.truck, G = C.gravity, W = C.weight; let fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), rx = -fz, rz = fx;
    let vf = s.vx * fx + s.vz * fz, vl = s.vx * rx + s.vz * rz; const vfWas = vf, speed = Math.hypot(s.vx, s.vz);
    const boost = inp.dead ? 0 : inp.boost || 0, gas = inp.dead ? 0 : inp.gas, top = C.topSpeed * (1 + C.nitroSpeed * boost);
    s.surf = world.surfAt(s.x + fx * AZ, s.z + fz * AZ); s.rearSurf = world.surfAt(s.x - fx * AZ, s.z - fz * AZ);
    s.gas = gas; s.pGas = inp.gas; s.pBrake = inp.brake || 0; s.hand = inp.hand; s.on = !inp.dead; s.braking = 0;
    const S = SURF[s.rearSurf], grip = (T.grip[GRIP[s.surf]] + T.grip[GRIP[s.rearSurf]]) / 2;
    const feet = W4.reduce((n, q) => n + (q.hit ? 0.25 : 0), 0), rearFeet = (W4[2].hit ? 0.5 : 0) + (W4[3].hit ? 0.5 : 0), frontFeet = feet * 2 - rearFeet;

    // ---- steering: both ends, less of it the faster you go
    const quick = clamp(speed / C.topSpeed); s.steer += (inp.steer * C.lock * (1 - 0.66 * quick) - s.steer) * ease(6.5, dt);
    s.steerRear += ((s.rearOn ? -inp.steer * 0.46 * C.rearSteer * (1 - 0.88 * quick) : 0) - s.steerRear) * ease(5, dt);
    // ---- the engine: it takes a moment to get all that weight going, then keeps shoving
    pull += ((gas > 0 ? gas : 0) - pull) * ease(gas > pull ? 3.2 : 9, dt);
    const easy = 1 - (1 - S.power) * 0.45, topS = top * (1 - (1 - S.top) * 0.4);       // big tyres: mud and leaves hardly bother it
    let a = 0;
    if (feet > 0) {
      s.landed += dt;
      if (gas > 0) a += vf < -0.4 ? 12 * gas : pull * C.power / W * (1 + C.nitro * boost) * easy * clamp(1 - (vf / topS) ** 2) * (0.35 + 0.65 * rearFeet);
      if (inp.brake > 0) { if (vf > 0.5) { a -= C.brake * inp.brake * (0.4 + 0.6 * feet); s.braking = inp.brake; } else if (!inp.dead) a -= inp.brake * C.power * 0.7 * clamp(1 + vf / 7); }
      if (vf > topS) a -= (vf - topS) * 0.8; if (inp.seized) a -= Math.sign(vf) * Math.min(Math.abs(vf), 2.2);
      vf += a * dt; const rub = (0.4 + Math.abs(vf) * (0.05 + S.drag * 0.13) * (gas > 0 ? 0.3 : 1) + (inp.hand ? 6 : 0)) * feet * dt; vf = Math.abs(vf) <= rub && !(gas > 0 || inp.brake > 0) ? 0 : vf - Math.sign(vf) * Math.min(rub, Math.abs(vf));
      vf -= Math.sin(clamp(Math.atan2((W4[0].g + W4[1].g - W4[2].g - W4[3].g) / 2, AZ * 2), -0.9, 0.9)) * G * 0.62 * feet * dt;                                         // hills pull
    }
    // ---- turning. Four tyres' worth of grip, and a lot of truck to swing round
    const hold = Math.min(12.5, grip * 1.02) * (inp.hand ? 0.5 : 1), roll = vf * (Math.tan(s.steer) * clamp(frontFeet * 2) - Math.tan(s.steerRear) * rearFeet) / (AZ * 2), most = hold * (inp.hand ? 2.3 : 1.06) / Math.max(1.2, Math.abs(vf));
    if (feet > 0) {
      s.w += (clamp(roll * (inp.hand ? 1.35 : 1), -most, most) - s.w) * ease(5.2 / W, dt) * Math.min(1, feet * 1.6);
      const nl = vl * Math.exp(-grip * 0.72 * (inp.hand ? 0.3 : 1) / Math.sqrt(W) * feet * dt), fwd = vf < 0 ? -1 : 1; vf = fwd * Math.sqrt(vf * vf + (vl * vl - nl * nl) * 0.86); vl = nl;
    } else { s.w *= Math.exp(-0.4 * dt); s.w += (inp.steer * 0.75 * C.air - s.w) * ease(1.1 * Math.abs(inp.steer), dt); }
    const side = s.w * vf * feet; s.latAcc += (-side - s.latAcc) * ease(10, dt); s.longAcc += (clamp(feet ? (vf - vfWas) / dt : 0, -18, 24) - s.longAcc) * ease(10, dt);
    s.beta = speed > 1 && vf > 0 ? Math.atan2(-vl, vf) : 0; s.driftTime = Math.abs(s.beta) > 0.24 && speed > 4 && feet ? s.driftTime + dt : 0;
    const spinTo = inp.hand && feet ? 0 : feet && !(gas > 0.7 && vf < 5) ? vf : gas > 0 ? Math.max(vf, gas * top * (feet ? 0.42 : 1.1)) : vf * 0.8; s.rearSpeed += (spinTo - s.rearSpeed) * ease(feet ? 7 : 3, dt); s.slide = feet ? Math.abs(vl) + Math.max(0, Math.abs(s.rearSpeed - vf) - 1) * 0.6 : 0;
    s.vx = fx * vf + rx * vl; s.vz = fz * vf + rz * vl; s.yaw -= s.w * dt; s.x += s.vx * dt; s.z += s.vz * dt;

    // ---- the ground, under every wheel by itself
    s.y += s.vy * dt; s.pitch += s.pv * dt; s.roll += s.rv * dt; hubs(); fx = Math.sin(s.yaw); fz = Math.cos(s.yaw);
    const k = 64 / (Math.max(0.2, C.softness) * Math.sqrt(W)), c = 2 * C.damping * Math.sqrt(k), up = 0.5 * C.travel, down = Math.min(0.62 * C.travel, G / k * 1.5), was = feet; let az = -G, ap = 0, ar = 0, n = 0, bottom = 0, lift = 0;
    W4.forEach((q, i) => {
      const [lx, lz] = POS[i], g = under(q, fx, fz), old = q.g; q.g = Math.min(g, Math.max(old, q.y + q.trav * dirY - 0.02) + (q.car?.spot.bus ? 4.5 : 11) * dt); if (g < q.g) q.g = g;
      const comp = (q.g - q.y) / Math.max(0.5, dirY); q.hit = comp > -down; q.surf = world.surfAt(q.x, q.z);
      if (q.hit) {
        const cv = clamp((comp - q.comp) / dt, -9, 9); q.cv += (cv - q.cv) * ease(110, dt); let F = G + k * comp + c * q.cv; const over = comp - up;
        if (over > 0) { F += 700 * over + 16 * Math.max(0, q.cv); bottom = Math.max(bottom, q.cv); if (over > 0.16) lift = Math.max(lift, over - 0.16); }
        F = Math.max(0, F) / 4; az += F; ap += F * lz / PITCH2; ar += F * lx / ROLL2; n++; q.trav = Math.min(comp, up + 0.16);
      } else { q.cv = 0; q.trav += (-down - q.trav) * ease(9, dt); }
      q.comp = Math.max(comp, -down - 0.02); q.spin += ((q.hit ? (i > 1 || gas > 0.7 && vf < 5 ? s.rearSpeed : vf) : s.rearSpeed) - q.spin) * ease(14, dt);
    });
    if (lift) { s.y += lift; s.vy = Math.max(s.vy, 0); }
    // ---- what tips it: pulling away and braking, turning, a wheelie, and in the air your right foot
    const flat = Math.atan2((W4[0].g + W4[1].g - W4[2].g - W4[3].g) / 2, AZ * 2);
    if (gas < 0.3 || inp.brake > 0.3) wound = Math.min(1, wound + dt * 5); if (gas > 0.75 && vf > -1 && vf < 5 && wound > 0.5 && rearFeet) { s.wheelie = 1; wound = 0; }
    if (boost > 0.5 && vf < C.topSpeed * 0.85 && rearFeet) s.wheelie = Math.max(s.wheelie, 0.8);
    s.wheelie = gas < 0.5 || inp.brake > 0.2 ? Math.max(0, s.wheelie - dt * 5) : Math.max(0, s.wheelie - dt * (vf > 7 ? 0.85 : 0.18));
    if (n) {
      ap += clamp(s.longAcc, -14, 14) * 1.5 / PITCH2 * n / 4; ar -= clamp(side, -13, 13) * 1.3 / ROLL2 * n / 4;
      if (s.wheelie > 0.02 && rearFeet) { const want = 0.44 * C.wheelie * sst(0, 0.5, s.wheelie), have = s.pitch - (frontFeet ? flat : 0); if (have < want) ap = Math.max(ap, 0) + clamp((want - have) * 34, 0, 13 * Math.max(0.3, C.wheelie)) - s.pv * 6.5; else ap -= s.pv * 2; }
      s.pv *= Math.exp(-0.5 * dt); s.rv *= Math.exp(-1.1 * dt);
    } else {
      const rate = (gas - (inp.brake || 0)) * 0.95 * C.air - 0.24, edge = rate * s.pitch > 0 ? 1 - sst(0.55, 1.0, Math.abs(s.pitch)) : 1;
      s.pv += (rate * edge - s.pv) * ease(2.6, dt); s.rv += (-1.6 * s.roll - s.rv) * ease(1.5, dt);
    }
    s.vy += az * dt; s.pv += ap * dt; s.rv += ar * dt;
    if (Math.abs(s.pitch) > 1.05) { s.pitch = Math.sign(s.pitch) * 1.05; s.pv *= -0.1; } if (Math.abs(s.roll) > 0.62) { s.roll = Math.sign(s.roll) * 0.62; s.rv *= -0.1; }
    // ---- leaving the ground, and coming back to it
    if (!n) { s.airTime += dt; s.landed = 0; if (s.airTime > 0.05 && !s.air) { s.air = true; on.launch?.(s.vy); } rough = Math.min(rough, s.vy); }
    else if (s.airTime > 0) { const t = s.airTime, hit = Math.max(0, -Math.min(rough, s.vy) + flat * vf * 0.4); if (s.air && t > 0.12) { on.land?.(hit, t); s.vx *= 1 - Math.min(0.06, hit * 0.004); s.vz *= 1 - Math.min(0.06, hit * 0.004); } s.air = false; s.airTime = 0; rough = 0; }
    if (bottom > 1.6 && s.thud <= 0) { s.thud = 0.3; on.thud?.(bottom); } s.thud = Math.max(0, (s.thud || 0) - dt);

    // ---- running into things: walls, trees, machines, rock faces. (Small things are props.js's and junk.js's.)
    for (const o of HULLS) {
      const px = s.x + fx * o, pz = s.z + fz * o; world.collide(px, pz, HULL, hits); const bottomY = s.y + Math.sin(s.pitch) * o;
      cliffs(px, pz, o, hits);
      for (const h of hits) {
        const q = h.c; if (q && (bottomY + 0.3 > q.top || (h.kind === 'rock' && q.r < 0.95) || (q.type === 'circle' && q.r < 0.11))) continue; if (q?.soft) { on.flatten?.(q.soft, s.vx, s.vz); continue; } if (q?.tree && on.fell?.(q.tree, h, s)) continue; if (q?.bay && on.breach?.(q.bay, h, s, dt)) continue;          // (a house: houses.js says whether the wall holds)
        s.x += h.nx * h.depth; s.z += h.nz * h.depth; const vn = s.vx * h.nx + s.vz * h.nz; if (vn >= 0) continue;
        s.vx -= 1.18 * vn * h.nx; s.vz -= 1.18 * vn * h.nz; s.vx *= 0.97; s.vz *= 0.97; s.w += clamp((fz * h.nx - fx * h.nz) * -o * -vn * 0.16, -1.4, 1.4); if (vn < -0.8) { s.pv += clamp((fx * h.nx + fz * h.nz) * -vn * 0.09, -0.8, 0.8); on.hit?.(h.kind, -vn, px - h.nx * HULL, pz - h.nz * HULL); }
      }
    }
    s.vf = s.vx * fx + s.vz * fz; s.vl = s.vx * -fz + s.vz * fx; s.speed = Math.hypot(s.vx, s.vz); s.h = s.hv = s.p = s.r = 0;
    if (feet && s.speed > 0.8) { if (s.surf === 8) s.mud = Math.max(0, s.mud - dt * 0.45); else if (s.surf === 2 || s.surf === 5) s.mud = Math.min(1, s.mud + dt * 0.1); }
    const rev = clamp(0.1 + 0.9 * Math.pow(clamp(Math.abs(s.rearSpeed) / C.topSpeed, 0, 1.25), 0.85)) * 0.86 + gas * 0.14; s.revs += ((feet ? rev : gas > 0 ? 1.12 : rev * 0.8) - s.revs) * ease(rev > s.revs ? 4.5 : 3, dt);
  }
  // the quarry's rock faces: too steep even for this. (It climbs anything it can get a tyre onto.)
  function cliffs(x, z, o, out) {
    if (!world.rough?.(x, z)) return; const base = Math.max(world.heightAt(x, z), s.y + Math.sin(s.pitch) * o); let gx = 0, gz = 0, m = 0;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, cx = Math.cos(a), cz = Math.sin(a), up = world.heightAt(x + cx * 1.5, z + cz * 1.5) - base; if (up > 2.35) { gx += cx * up; gz += cz * up; m = Math.max(m, up); } }
    if (m) { const l = Math.hypot(gx, gz) || 1; out.push({ nx: -gx / l, nz: -gz / l, depth: Math.min(0.14, (m - 2.35) * 0.2), kind: 'rock' }); }
  }
  return { s, step, reset };
}
