// Go-kart test: how the kart drives. Numbers only, no graphics, so it can be tested on its own.
// It runs in small fixed steps. The kart is a heading and a velocity that need not agree: the angle between them is
// the slide. Grip pulls the velocity round to the heading (fast on concrete, slowly on dirt), and in a drift the
// steering sets how far the nose points into the turn, so a slide can be held, deepened or caught. It never slides by
// itself: the handbrake starts one, and it lasts while you keep steering into it on the gas. Straighten up and it grips.
//
// Directions: heading `yaw` 0 faces +z; w (turn rate) and beta (slide angle) are positive to the driver's RIGHT.

import { getMuddy } from './mud.js';

// What each surface does besides its grip slider (config/go-kart.json): loose = the back end lets go when you turn
// hard; power = how much of the engine gets to the ground; top = share of top speed it allows; drag = slows a coasting kart
export const SURF = [
  { name: 'grass', loose: 0.9, power: 0.85, top: 0.84, drag: 0.5 },
  { name: 'dirt', loose: 1, power: 0.95, top: 0.94, drag: 0.35 },
  { name: 'mud', loose: 1, power: 0.6, top: 0.56, drag: 1.1 },
  { name: 'concrete', loose: 0.1, power: 1, top: 1, drag: 0.22 },
  { name: 'street', loose: 0.08, power: 1, top: 1, drag: 0.2 },
  { name: 'puddle', loose: 1, power: 0.55, top: 0.48, drag: 1.8 },
  { name: 'trail', loose: 0.85, power: 0.95, top: 0.92, drag: 0.4 },
  { name: 'leaves', loose: 0.9, power: 0.7, top: 0.62, drag: 0.9 },
  { name: 'creek', loose: 0.8, power: 0.62, top: 0.5, drag: 1.6 },
  { name: 'gravel', loose: 1, power: 0.84, top: 0.9, drag: 0.6 },
  { name: 'rock', loose: 0.3, power: 0.95, top: 0.95, drag: 0.3 },
  { name: 'roots', loose: 0.75, power: 0.85, top: 0.8, drag: 0.6 },
];
const GRIP = ['grass', 'dirt', 'mud', 'concrete', 'street', 'mud', 'trail', 'leaves', 'creek', 'gravel', 'rock', 'roots'];

export const WHEELBASE = 1.1, FRONT = 0.55, REAR = -0.55;
const R_KART = 0.5;                                    // the two collision circles, one at each axle
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export function createDrive(T, world, on = {}) {
  const s = {
    x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, w: 0,
    steer: 0, vf: 0, vl: 0, speed: 0, beta: 0, drift: 0, driftTime: 0,
    air: false, airTime: 0, pitch: 0, roll: 0, surf: 3, rearSurf: 3, gas: 0, braking: 0, hand: false,
    h: 0, hv: 0, p: 0, pv: 0, r: 0, rv: 0,            // the body on its springs: height, pitch, roll
    rearSpeed: 0, slide: 0, latAcc: 0, longAcc: 0, mud: 0, revs: 0,
    landed: 9, berm: 0, bermTime: 0, burst: 0, bermHigh: 0,     // since it landed; how much of a banked turn is under it, for how long, the kick coming out, how high up the bank
  };
  let hf = 0, hr = 0, vyf = 0, vyAvg = 0;
  const hits = [];

  function reset(p) {
    Object.assign(s, { x: p.x, z: p.z, yaw: p.yaw, vx: 0, vz: 0, vy: 0, w: 0, steer: 0, vf: 0, vl: 0, speed: 0, beta: 0, drift: 0, driftTime: 0, air: false, airTime: 0,
      h: 0, hv: 0, p: 0, pv: 0, r: 0, rv: 0, rearSpeed: 0, slide: 0, latAcc: 0, longAcc: 0, mud: 0, revs: 0, landed: 9, berm: 0, bermTime: 0, burst: 0, bermHigh: 0 });
    const v = p.speed || 0; s.vx = Math.sin(s.yaw) * v; s.vz = Math.cos(s.yaw) * v; s.rearSpeed = v;
    const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
    hf = world.heightAt(s.x + fx * FRONT, s.z + fz * FRONT); hr = world.heightAt(s.x + fx * REAR, s.z + fz * REAR);
    world.ride?.drop(s); s.y = (hf + hr) / 2; vyf = vyAvg = 0; s.pitch = Math.atan2(hf - hr, WHEELBASE); s.roll = 0;
  }

  function step(dt, inp) {
    // up on a curved wall, wallride.js does the driving. (seat = it has just put the kart down somewhere)
    if (world.ride) { world.at(s.y); if (world.ride.step(s, dt, inp)) { getMuddy(s, dt, T); return; } if (s.seat) { s.seat = false; const a = Math.sin(s.yaw), b = Math.cos(s.yaw); hf = world.heightAt(s.x + a * FRONT, s.z + b * FRONT); hr = world.heightAt(s.x + a * REAR, s.z + b * REAR); vyf = vyAvg = 0; } }
    let fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), rx = -fz, rz = fx;
    let vf = s.vx * fx + s.vz * fz, vl = s.vx * rx + s.vz * rz;
    const vf0 = vf, vl0 = vl, boost = inp.dead ? 0 : inp.boost || 0, speed = Math.hypot(s.vx, s.vz), base = T.engine.topSpeed, top = base * (1 + T.turbo.speed * boost), pull = T.engine.accel * (1 + T.turbo.power * boost);
    s.surf = world.surfAt(s.x, s.z); s.rearSurf = world.surfAt(s.x + fx * REAR, s.z + fz * REAR);
    // ---- a berm: the bank under the wheels pushes the kart round the corner
    const B = !s.air && world.bermAt ? world.bermAt(s.x, s.z) : null, bk = B ? B.k : 0, riding = bk > 0.3 && speed > 5;
    s.berm += (bk - s.berm) * ease(bk > s.berm ? 14 : 7, dt); s.bermHigh = B ? clamp(B.t, 0, 1.4) : 0;
    if (riding) s.bermTime += dt;
    else if (s.bermTime > 0 && !s.air) { if (bk < 0.12) { if (s.bermTime > 0.4) { s.burst = clamp(s.bermTime / 1.1, 0.35, 1); on.burst?.(s.burst); } s.bermTime = 0; } }
    s.burst = Math.max(0, s.burst - dt * 1.7);
    const S = SURF[s.rearSurf], grip = T.grip[GRIP[s.rearSurf]], gripF = T.grip[GRIP[s.surf]];
    const gas = inp.dead ? 0 : inp.gas;                      // (dead: the engine is not running)
    s.gas = gas; s.pGas = inp.gas; s.pBrake = Math.max(inp.brake || 0, 0); s.hand = inp.hand; s.on = !inp.dead;

    // the wheel turns toward where you push it, with less lock at speed
    const lock = T.steer.max * (1 - T.steer.highSpeed * clamp(speed / top, 0, 1));
    s.steer += (inp.steer * lock - s.steer) * ease(T.steer.speed, dt);
    const push = lock ? s.steer / lock : 0;                 // -1..1, where the wheel really is
    const vfWas = vf;

    if (!s.air) {
      // ---- engine and brakes, along the heading
      const topS = top * lerp(S.top, 1.02, clamp(bk * 1.4, 0, 1)) + s.burst * T.berm.burst;
      s.braking = 0;
      let a = 0;
      s.landed += dt;
      const steep = world.onClimb && !world.onClimb(s.x, s.z) ? 0 : sst(0.42, 0.53, Math.sin(s.pitch));                 // a hill climb: gravity takes over from the engine
      const bitten = S.power * (1 - 0.2 * steep);                                  // the tyres scrabble on a steep one
      if (gas > 0) a += vf < -0.3 ? steep > 0.5 ? gas * pull * bitten : T.engine.brake * gas : gas * pull * bitten * clamp(1 - (vf / topS) ** 2, 0, 1);
      if (inp.brake > 0) {
        if (vf > 0.4) { a -= T.engine.brake * inp.brake * (0.55 + 0.45 * clamp(grip / 9, 0, 1)); s.braking = inp.brake; }
        else if (!inp.dead) a -= inp.brake * T.engine.accel * 0.6 * clamp(1 - vf / -T.engine.reverse, 0, 1);
      }
      a += s.burst * T.berm.burst * 2.6;                    // the kick out of a berm
      if (vf > topS) a -= (vf - topS) * (s.rearSurf === 8 ? 2.4 * T.woods.creek : S.drag > 1 ? 2.2 : S.drag > 0.8 ? 1.5 : 0.9);                // mud and puddles haul you down; off the turbo it eases back
      if (inp.seized) a -= Math.sign(vf) * Math.min(Math.abs(vf) * 1.5, 1.6 + Math.abs(vf) * 0.42);        // blown up: the engine drags the kart to a stop
      vf += a * dt;
      let rub = (0.5 + Math.abs(vf) * S.drag * (gas > 0 ? 0.25 : 1) + (inp.hand ? 4.5 + grip * 0.25 : 0)) * dt;
      if (Math.abs(vf) <= rub && !(gas > 0 || inp.brake > 0)) vf = 0; else if (Math.abs(vf) > rub) vf -= Math.sign(vf) * rub;
      vf -= Math.sin(s.pitch) * T.jump.gravity * lerp(s.pitch > 0 ? 0.26 : 0.45, T.quarry.hill, steep) * dt;             // hills pull

      // ---- letting go: hard steering at speed on something loose, or the handbrake anywhere
      const beta = speed > 0.6 && vf > -1 ? Math.atan2(-vl, Math.abs(vf)) : 0;
      const start = (inp.hand || bk < 0.35) && ((inp.hand && speed > 3.5 && Math.abs(push) > 0.15) || (T.drift.trigger < 1 && S.loose > 0.5 && Math.abs(push) > T.drift.trigger && speed > 5 && vf > 0));
      if (bk > 0.35 && !inp.hand) s.drift += (clamp(0.5 * T.berm.slide, 0, 0.85) - s.drift) * ease(5, dt);
      if (start) s.drift = Math.min(1, s.drift + dt * (inp.hand ? 6 : 3.6));
      else if (s.drift > 0.3 && gas > 0.3 && speed > 3.5 && push * beta > 0 && Math.abs(push) > 0.4 && Math.abs(beta) > 0.12) s.drift = Math.max(0, s.drift - dt * (S.loose < 0.5 ? 0.3 : 0.1));     // steering into it on the gas: the slide carries on
      else s.drift = Math.max(0, s.drift - dt * 4.5);      // anything else and the tyres bite again
      s.driftTime = s.drift > 0.5 && Math.abs(beta) > 0.2 ? s.driftTime + dt : 0;

      // ---- turning
      const loft = lerp(1, sst(0, 0.55, s.landed), 1 - T.jump.grab);                    // just down from a jump: the tyres take a moment to bite
      let g = (grip + 1.2 * bk * T.berm.hold) * lerp(0.25, 1, loft) * (1 - T.drift.letGo * s.drift * (0.35 + 0.65 * S.loose));
      g *= 1 - clamp(0.6 * T.berm.slide, 0, 0.8) * bk;                       // on a bank it is the dirt wall that turns the kart, not the tyres: they let go
      g *= lerp(T.drift.plant, 1, clamp(s.drift * 2, 0, 1));                 // not sliding: it goes where it points
      if (inp.hand) g *= lerp(1, T.drift.handbrake, clamp(speed / 5, 0, 1)) * 1.6;
      const bite = (4 + 0.9 * gripF) * T.steer.bite + 10 * bk * T.berm.hold;                          // the most the front wheels can pull sideways (m/s²)
      const roll = vf * Math.tan(s.steer) / WHEELBASE;       // where the front wheels point it...
      const wGrip = Math.sign(roll) * Math.min(Math.abs(roll), bite / Math.max(1, Math.abs(vf)));      // ...as far as they can hold
      const most = 0.85 * T.drift.amount * (inp.hand ? 1.4 : 1);                                    // the slide you are asking for
      let want = push * most + Math.sign(beta) * Math.min(Math.abs(beta), 0.3) * T.drift.hold * 0.6 * gas;
      want = clamp(want, -most * 1.15, most * 1.15);
      const over = Math.abs(beta) > most ? T.drift.catch : 1;
      const wSlide = g * Math.sin(beta) + 3.4 * over * (want - beta);
      const wT = lerp(wGrip, clamp(wSlide, -4.2, 4.2), s.drift * clamp((speed - 2) / 3, 0, 1));
      s.w += (wT - s.w) * ease(T.steer.response, dt);
      // it holds its line: nose and speed are both swung along the way the berm runs, easing back down off the lip. Steer
      // against it, or brake, and it lets you go
      if (bk > 0.05 && speed > 4 && T.berm.hold > 0) {
        // the back end kicks out up the bank: the nose points into the turn, more on the gas and the harder you turn in, and it
        // squirms a little, so the bank steers the kart round while it slides
        const go = s.vx * B.tx + s.vz * B.tz < 0 ? -1 : 1, up = clamp((B.t - 0.66) * 0.95, -0.34, 0.45), tx = B.tx * go - B.nx * up, tz = B.tz * go - B.nz * up;
        let a = s.yaw - Math.atan2(tx, tz); while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;                      // + = it should turn right
        const out = -push * B.side * go > 0.25 ? 1 : push * B.side * go > 0.25 ? 0.25 : 0.8, k = clamp(bk * 1.5, 0, 1) * T.berm.hold * out * clamp((speed - 4) / 4, 0, 1), into = clamp(-push * B.side * go, -0.6, 1);
        const kick = -B.side * go * T.berm.slide * clamp(bk * 1.6 - 0.2, 0, 1) * clamp((speed - 5) / 6, 0, 1) * (0.2 + 0.2 * gas + 0.2 * into + (inp.hand ? 0.25 : 0) + 0.035 * Math.sin(s.x * 0.9 + s.z * 1.3)); a += kick;
        s.yaw -= a * ease(3.6 * k, dt); s.w += clamp(a * 4, -2, 2) * ease(4 * k, dt) * 0.4;
        const c = Math.cos(s.yaw), n = Math.sin(s.yaw), sp = Math.hypot(vf, vl), ax = fx * vf + rx * vl, az = fz * vf + rz * vl; let q = Math.atan2(ax, az) - Math.atan2(tx, tz); while (q > Math.PI) q -= Math.PI * 2; while (q < -Math.PI) q += Math.PI * 2;
        if (vf > 0) { const m = Math.atan2(ax, az) - q * ease(4.6 * k, dt), nx = Math.sin(m) * sp, nz = Math.cos(m) * sp; fx = n; fz = c; rx = -fz; rz = fx; vf = nx * fx + nz * fz; vl = nx * rx + nz * rz; }
      }

      // ---- grip swings the velocity round to the heading; some of the sideways speed is kept as forward speed
      const nl = vl * Math.exp(-g * dt), keep = lerp(lerp(0.88, 0.55, s.drift), 0.97, bk);
      const fwd = vf < 0 ? -1 : 1;
      vf = fwd * Math.sqrt(vf * vf + (vl * vl - nl * nl) * keep);
      s.latAcc = lerp(s.latAcc, clamp(-(nl - vl) / dt, -30, 30) * -1, ease(14, dt));      // + = pushed to the right
      vl = nl;
      s.beta = beta;
      const spinTo = inp.hand ? 0 : gas > 0 ? Math.max(vf, gas * topS * (S.loose > 0.5 ? 0.75 : 0.35) * clamp(1.4 - vf / topS, 0, 1)) : vf;
      s.rearSpeed += (spinTo - s.rearSpeed) * ease(12, dt);
    } else {
      const yard = !!world.twist?.(s.x, s.z), spin = yard ? 8 : 1.5; s.w *= Math.exp(-(yard && !push ? 5 : 0.5) * dt); s.w += (push * spin * T.jump.air - s.w) * ease((yard ? 9 : 1.6) * T.jump.air * Math.abs(push), dt);          // (over the stunt yard's ramps you can spin it right round)
      s.airTime += dt; s.landed = 0; s.latAcc *= Math.exp(-6 * dt);
      s.rearSpeed += ((gas > 0 ? top * 1.15 * gas : vf * 0.8) - s.rearSpeed) * ease(3.5, dt);     // the wheels race in the air
    }
    s.longAcc = lerp(s.longAcc, s.air ? 0 : clamp((vf - vfWas) / dt, -25, 25), ease(12, dt));
    s.slide = s.air ? 0 : Math.abs(vl) + Math.max(0, Math.abs(s.rearSpeed - vf) - 1) * 0.55;

    // ---- deep water (the beavers' pond): it hauls the kart down, and past about 0.6 m the kart floats: for a couple of seconds
    // nothing you do does much, and it turns slowly round. Then it finds something to push against and paddles out
    const wet = !s.air && world.wet ? world.wet(s.x, s.z) : 0; s.wet = wet; if (wet > 0.15) { const k = clamp((wet - 0.15) / 0.45, 0, 1); vf *= Math.exp(-(0.25 + 0.95 * k) * dt); vl *= Math.exp(-0.7 * k * dt); }
    if (wet > 0.62 && !s.swum) { s.swum = true; s.afloat = 2.1; s.whirl = Math.abs(s.w) > 0.2 ? Math.sign(s.w) : s.x % 0.2 > 0.1 ? 1 : -1; on.float?.(); } else if (wet < 0.45) { s.swum = false; s.afloat = 0; }
    if (s.afloat > 0) { s.afloat -= dt; const q = clamp(s.afloat / 0.4, 0, 1) * 0.86; vf = lerp(vf, vf0 * Math.exp(-0.45 * dt), q); vl = lerp(vl, vl0 * Math.exp(-0.45 * dt), q); const go = Math.hypot(vf, vl); if (go > speed && go > 0.5) { vf *= Math.max(0.5, speed) / go; vl *= Math.max(0.5, speed) / go; } s.w = lerp(s.w, s.whirl * 0.95, ease(3.2 * q, dt)); s.rv += Math.sin(s.afloat * 5) * 1.4 * dt; }
    s.vx = fx * vf + rx * vl; s.vz = fz * vf + rz * vl;
    s.yaw -= s.w * dt;
    s.x += s.vx * dt; s.z += s.vz * dt;

    // ---- running into things
    fx = Math.sin(s.yaw); fz = Math.cos(s.yaw);
    for (const o of [FRONT, REAR]) {
      const list = world.collide(s.x + fx * o, s.z + fz * o, R_KART, hits, s.y + Math.sin(s.pitch) * o);
      for (const c of list) {
        const vn = s.vx * c.nx + s.vz * c.nz; if (c.c?.g && on.ram?.(c.c.g, c, s)) { s.hv += Math.min(0.4, -vn * 0.03); continue; }          // (it went through it)
        s.x += c.nx * c.depth; s.z += c.nz * c.depth;
        if (vn < 0) {
          const e = c.kind === 'bush' ? 0.05 : c.kind === 'pool' ? 0.75 : 0.35;
          s.vx -= (1 + e) * vn * c.nx; s.vz -= (1 + e) * vn * c.nz;
          s.vx *= 0.96; s.vz *= 0.96;
          s.w += clamp((fz * c.nx - fx * c.nz) * -o * -vn * 0.7, -3, 3);         // a glancing hit turns the nose
          if (vn < -0.8) { s.hv += Math.min(0.5, -vn * 0.05); s.pv += clamp((fx * c.nx + fz * c.nz) * -vn * 0.12, -1.5, 1.5); on.hit?.(c.kind, -vn, s.x + fx * o - c.nx * R_KART, s.z + fz * o - c.nz * R_KART); }
        }
      }
    }

    // ---- the ground: follow it, leave it off a lip, come back down on it
    vf = s.vx * fx + s.vz * fz;
    const nf = world.heightAt(s.x + fx * FRONT, s.z + fz * FRONT), nr = world.heightAt(s.x + fx * REAR, s.z + fz * REAR), ground = (nf + nr) / 2;
    const G = T.jump.gravity;
    if (!s.air) {
      const step = nf - hf, vNow = clamp(step / dt, -speed * 0.7, speed * 0.7);
      const stepUp = Math.max(step, nr - hr);
      if (stepUp > 0.05) {                                    // a curb: a kick, and a little speed lost
        s.hv += 0.55 * T.susp.bump * clamp(speed / 8, 0.2, 1.2); s.pv += (step > 0.05 ? 1.1 : -0.9) * T.susp.bump * clamp(speed / 8, 0.2, 1);
        s.vx *= 0.97; s.vz *= 0.97; on.bump?.(speed);
      }
      if (s.berm < 0.22 && vyf > 1.2 && nf < hf + vyf * dt - 0.5 * G * dt * dt - 0.004) {                        // off the lip of a jump
        s.air = true; s.airTime = 0; s.vy = vyf * T.jump.height; s.y += s.vy * dt; s.pv += 0.4; on.launch?.(s.vy);
      } else if (ground < s.y - (s.berm > 0.22 ? 0.12 : 0.035)) { s.air = true; s.airTime = 0; s.vy = 0; }                  // off a curb
      else {
        const vA = clamp((ground - s.y) / dt, -speed * 0.7, speed * 0.7);
        if (stepUp <= 0.05) { s.hv -= clamp(vA - vyAvg, -0.6, 0.6) * 0.45 * T.susp.bump; vyAvg = vA; vyf = lerp(vyf, vNow, ease(60, dt)); }
        s.y = ground;
        s.pitch = lerp(s.pitch, Math.atan2(nf - nr, WHEELBASE), ease(26, dt));
        const lx = fz * 0.5, lz = -fx * 0.5;                                                  // half a kart to the left
        s.roll = lerp(s.roll, Math.atan2(world.heightAt(s.x + lx, s.z + lz) - world.heightAt(s.x - lx, s.z - lz), 1), ease(20, dt));
      }
    } else {
      s.vy -= G * dt; s.y += s.vy * dt;
      if (s.airTime > 0.05) s.pitch = Math.max(-0.32, s.pitch - T.jump.noseDip * dt * clamp(s.airTime * 4, 0, 1.3));
      s.roll *= Math.exp(-2 * dt);
      if (s.y <= ground && s.vy < 2) {
        const slope = clamp((nf - nr) / WHEELBASE, -0.6, 0.6) * vf, hit = Math.max(0, slope - s.vy), t = s.airTime;
        s.y = ground; vyf = vyAvg = 0;
        s.hv -= Math.min(2.2, hit * 0.34); s.pv += clamp((Math.atan2(nf - nr, WHEELBASE) - s.pitch) * 5, -2.5, 2.5);
        if (hit > 3.4) { s.vy = hit * 0.24; s.airTime = 0.001; s.y += 0.002; }                  // a hard one bounces
        else { s.air = false; s.airTime = 0; }
        s.vx *= 1 - Math.min(0.05, hit * 0.003); s.vz *= 1 - Math.min(0.05, hit * 0.003);
        if (hit > 0.7) on.land?.(hit, t);
      }
    }
    hf = nf; hr = nr;

    // ---- the body on its springs: it squats, dives, leans out of the turn and rings after a landing
    const K = T.susp.stiffness, C = T.susp.damping, soft = 150 / Math.max(30, K);
    const pT = clamp(s.longAcc * 0.0065 * T.susp.lean * soft, -0.16, 0.13), rT = clamp(s.latAcc * 0.0105 * T.susp.lean * soft, -0.2, 0.2);
    s.hv += (-K * s.h - C * s.hv) * dt; s.h += s.hv * dt;
    s.pv += (-K * (s.p - pT) - C * s.pv) * dt; s.p += s.pv * dt;
    s.rv += (-K * (s.r - rT) - C * s.rv) * dt; s.r += s.rv * dt;
    if (s.h < -0.105) { s.h = -0.105; s.hv = Math.abs(s.hv) * 0.35; } else if (s.h > 0.13) { s.h = 0.13; s.hv *= -0.2; }
    s.p = clamp(s.p, -0.22, 0.22); s.r = clamp(s.r, -0.24, 0.24);

    s.vf = s.vx * fx + s.vz * fz; s.vl = s.vx * -fz + s.vz * fx; s.speed = Math.hypot(s.vx, s.vz);
    getMuddy(s, dt, T);
    // the engine: revs follow the back wheels, and it revs up on its own when you blip the gas
    const revT = clamp(Math.abs(s.rearSpeed) / base, 0, 1.2) * 0.86 + gas * 0.14;
    s.revs += (revT - s.revs) * ease(revT > s.revs ? 9 : 5, dt);
  }
  return { s, step, reset };
}
