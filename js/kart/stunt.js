// Go-kart test: flips and balance, for the three monster trucks (DIOKO's own one has none of it). Part of truckdrive.js, which asks it every step.
// Nothing in here happens by itself: every trick has a move of its own, and a moment for it. How long a moment is TRICK DIFFICULTY (LEVELS).
// Five things: the WHEELIE (brake and gas held, then let go of the brake), going up a backflip wall (worked out along the curve, over the back and off the top), turning over in the air with a bit of help coming
// down, rocking off the roof, and balancing on two wheels: BICYCLE (one side), STAND UP (the back pair), NOSE STAND (the front pair).
// Angles as in truckdrive.js: pitch + = nose up, roll + = left side up. steer + = right.
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (r, dt) => 1 - Math.exp(-r * dt), TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU);
// each balance: where it hangs (radians), where it has fallen over, where it is back on four wheels, how fast it goes once it goes
// hold = how long brake and gas may be held together for a wheelie (s, from and to), edge = how near the moment a pedal has to be stabbed (s), donut = x how long one takes, spin = x how fast it turns over up there,
// help = x the landing help, easy = the help also finishes a flip, bal = how much it steadies itself on two wheels, lim = how crooked it may land and stay up (radians), wob = how much it wobbles up there
export const LEVELS = {
  easy: { hold: [0.5, 9], edge: 0.45, donut: 0.6, spin: 1.15, help: 1.6, easy: true, bal: 0.5, lim: 1.1, wob: 0.6, kick: [2.5, 11.5], wall: 1 },
  normal: { hold: [0.8, 1.7], edge: 0.2, donut: 1, spin: 1, help: 1, easy: false, bal: 0.2, lim: 0.6, wob: 1, kick: [5, 11], wall: 0 },
  hard: { hold: [0.9, 1.3], edge: 0.11, donut: 1.15, spin: 0.94, help: 0, easy: false, bal: 0.08, lim: 0.42, wob: 1.35, kick: [6.5, 10.5], wall: 0 },
};
const HOLD = { wheelie: { at: 0.74, over: 1.3, down: 0.13, k: 1.7 }, bike: { at: 0.8, over: 1.34, down: 0.24, k: 5 }, stand: { at: 1.32, over: 1.86, down: 0.42, k: 4.4 }, nose: { at: 1.05, over: 1.58, down: 0.36, k: 4.6 } };

export function createStunt({ T, s, K, world, HC, R, on }) {
  const W4 = s.wheel, L = K.AZ * 2, b = { k: null, side: 1, t: 0, x: 0, red: 0, best: 0 }, C = () => T.truck, V = () => LEVELS[T.tricks?.level] || LEVELS.normal, help = () => clamp((C().landAssist ?? 0.5) * V().help);
  const cue = { gas: 0, brake: 0, a: 0 }; let gasT = 9, brakeT = 9, wasGas = 0, wasBrake = 0, stopP = false, stopR = false, slowP = false, slowR = false, side1 = 0, lipT = 0, fr = true;
  let ride = null, armG = false, armB = false, armS = false, holdP = 0, holdR = 0, popped = 0, last = null, away = 0, fresh = 0, rocking = 0;
  s.wall1 = false; s.bal = b;

  // ---------------------------------------------------------------- the backflip wall
  // along the curve of the wheels' middles: a flat run-in, a curve, and on past the lip in a straight line. a = how far (m), 0 = the foot
  const curve = (S, a) => { const r = S.r - R, l = r * S.a; if (a <= 0) return [a, R, 0]; if (a < l) { const t = a / r; return [r * Math.sin(t), S.r - r * Math.cos(t), t]; } return [r * Math.sin(S.a) + (a - l) * Math.cos(S.a), S.r - r * Math.cos(S.a) + (a - l) * Math.sin(S.a), S.a]; };
  const ahead = (S, a) => { const p = curve(S, a); let q = a + L; for (let i = 0; i < 5; i++) { const n = curve(S, q); q += L - Math.hypot(n[0] - p[0], n[1] - p[1]); } return [p, curve(S, q)]; };
  function catchIt(vf) {
    if (ride || s.air || s.over > 0 || vf < 2 || !world.stunts) return; const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), w = world.stunts.wallNear(s.x + fx * K.AZ, s.z + fz * K.AZ); if (!w || w.u < -0.2 || w.u > 1.6 || fx * w.o.dir < 0.86) return;
    ride = { o: w.o, S: w.s, a: w.u - L, u: vf, z: s.z, slip: fz * vf * 0.4, y0: world.heightAt(w.o.x - w.o.dir * 3, s.z) }; b.k = null; s.wheelie = 0; s.donut = 0; s.wall1 = true; on.wall?.(vf);
  }
  function climb(dt, inp) {
    const o = ride.o, S = ride.S, gas = inp.dead ? 0 : inp.gas, end = (S.r - R) * S.a, was = s.pitch; const [p0, q0] = ahead(S, ride.a), tilt = Math.atan2(q0[1] - p0[1], q0[0] - p0[0]);
    ride.u += ((gas * 6.2 * (1 + 0.55 * (inp.boost || 0)) - (inp.brake || 0) * 9 * Math.sign(ride.u)) - Math.sin(tilt) * C().gravity * 0.98 - (gas > 0.1 ? 0.4 : 1.4) * Math.sign(ride.u)) * dt; ride.a += ride.u * dt; ride.slip *= Math.exp(-2 * dt); ride.z += ride.slip * dt;
    const [p, q] = ahead(S, ride.a), th = Math.atan2(q[1] - p[1], q[0] - p[0]), mx = (p[0] + q[0]) / 2 + Math.sin(th) * R, my = (p[1] + q[1]) / 2 - Math.cos(th) * R, sq = o.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    const px = s.x; s.x = o.x + o.dir * mx; s.z = ride.z; s.y = ride.y0 + my; s.yaw += wrap(sq - s.yaw) * ease(5, dt); s.roll *= Math.exp(-6 * dt); s.pitch = th; s.pv = clamp((th - was) / dt, -6, 6); s.rv = s.w = 0; s.vx = (s.x - px) / dt; s.vz = ride.slip; s.vy = 0;
    s.gas = gas; s.steer += (0 - s.steer) * ease(6, dt); s.steerRear *= Math.exp(-6 * dt); s.airTime = 0; s.air = false; s.landed = 0; s.over = 0; s.surf = s.rearSurf = 1; s.slip = Math.max(0, gas * 5 - 1); s.rearSpeed = ride.u + gas * 4; s.revs += (clamp(0.35 + gas * 0.65) - s.revs) * ease(5, dt); s.longAcc = 0; s.latAcc = 0; s.vf = ride.u; s.vl = 0; s.speed = Math.abs(ride.u); s.slide = s.slip * 0.6; s.donut = 0;
    wheels((i) => i > 1 || ride.a + L < end, dt); view(dt);
    if (ride.a >= end && ride.u > 0) {                      // off the top: the speed goes where the wall points, and it is already turning
      const u = ride.u, d = o.dir; if (u < 3.4) { fall(d); return; } s.vy = Math.min(14.8, u * 0.5 + 4.2 + 3.6 * (inp.boost || 0)); s.vx = d * Math.max(4.1, u * Math.cos(S.a) + 2); s.pv = clamp(u / S.r + 0.9, 1.6, 3.6); s.spinP = s.pitch; free(); s.airTime = 0.021; s.clear = 0.45; armG = armB = true; holdP = 0.3; s.spun = true; if (!V().wall) { armG = armB = false; holdP = 0; s.pv = clamp(WALL(u), 0.8, 5); } on.offWall?.(u); return;
    }
    if (ride.u < 0.3 && th > 0.85) return fall(o.dir);      // (not enough: it hangs there, and then it does not)
    if (ride.u < 0 && ride.a < -L) { const u = ride.u; free(); s.vx = Math.sin(s.yaw) * u; s.vz = Math.cos(s.yaw) * u; s.vy = 0; s.pitch = s.pv = 0; }
  }
  // (how fast it is turning when it leaves the wall: a little too slow and it is short of a whole turn, a little too fast and it is past it)
  const WALL = (u) => 0.9 + u * 0.34;
  const free = () => { ride = null; s.wall1 = false; };
  function fall(d) { free(); s.vx = -d * 1.7; s.vz = 0; s.vy = 0.8; s.pv = 1.5; s.spinP = s.pitch; s.airTime = 0.021; s.clear = 0.25; armG = armB = false; holdP = 0; s.flop = s.spun = true; on.flop?.(); }

  // ---------------------------------------------------------------- in the air
  // when its wheels would touch, if it came down the right way up
  function until(h0) { const G = C().gravity; let t = 0.5; for (let i = 0; i < 3; i++) { const g = world.heightAt(s.x + s.vx * t, s.z + s.vz * t), h = Math.max(0, h0 - g - HC); t = (s.vy + Math.sqrt(Math.max(0, s.vy * s.vy + 2 * G * h))) / G; } return clamp(t, 0.03, 4); }
  // Every jump: it settles level by itself and comes down on its wheels, whatever your feet are doing. A pedal has to be let go and pressed again up here,
  // and held, before it turns. Then it builds up, and goes on by itself, and only the other pedal stops it. Steering and the hand brake do the same sideways
  function air(dt, inp, high, flat) {
    const o = V(), F = s.noFlip ? 0 : C().airSpin * o.spin, gas = inp.dead ? 0 : inp.gas, brake = inp.brake || 0, p = wrap(s.pitch), r = wrap(s.roll), t = until(high); if (s.airTime < 0.03 && fresh !== s.airTime) { holdP = holdR = 0; stopP = stopR = slowP = slowR = false; if (!s.spun) armG = armB = armS = false; }
    if (gas < 0.2) armG = true; if (brake < 0.2) armB = true; if (!inp.hand) armS = true; const push = F ? (armG ? gas : 0) - (armB ? brake : 0) : 0, st = F && armS && inp.hand && Math.abs(inp.steer) > 0.4 ? Math.sign(inp.steer) : s.spun && Math.abs(s.rv) > 1 && inp.steer * s.rv < -0.4 ? Math.sign(inp.steer) : 0;
    if (Math.abs(push) < 0.4) { holdP = 0; stopP = slowP = false; } else holdP += dt; if (!st) { holdR = 0; stopR = slowR = false; } else holdR += dt;
    if (!s.spun && t > 0.65 && (holdP > 0.2 || holdR > 0.18)) s.spun = true;          // (a foot that comes back on the gas just before it lands is not asking for a flip)
    if (s.spun) {
      if (Math.abs(push) > 0.4 && !stopP) { const was = s.pv; if (push * was < 0 && Math.abs(was) > 1.2) slowP = true; const against = slowP; s.pv = clamp(s.pv + push * (against ? 12 : 10) * F * (1 + 0.4 * (inp.boost || 0)) * dt, -6, 6); if (slowP && (was * s.pv <= 0 || Math.abs(s.pv) < 0.3)) { s.pv = 0; stopP = true; } }
      if (st && !stopR) { if (st * s.rv < 0 && Math.abs(s.rv) > 1.2) slowR = true; const against = slowR; s.rv = clamp(s.rv + st * (against ? 13 : 9) * F * dt, -5.8, 5.8); if (against && (Math.abs(s.rv) < 0.45 || st * s.rv > 0)) { s.rv = 0; stopR = true; } }
      // EASY: near the ground it turns at the speed that brings the wheels round in time
      if (o.easy) { if (t < 1.25) { s.pv = aid(s.pitch, s.pv, wrap(flat), t, 0.8, dt); s.rv = aid(s.roll, s.rv, 0, t, 0.8, dt); } fresh = s.airTime; return; }
      // the help: only when it is nearly level already and has stopped turning. It never finishes one for you
      const a = help(), dp = wrap(p - flat); if (a > 0.01 && t < 0.6) { if (Math.abs(dp) < 0.35 && Math.abs(s.pv) < 1.7 && !(Math.abs(push) > 0.4 && !stopP)) s.pv += (clamp(-dp / Math.max(0.12, t), -2, 2) - s.pv) * ease(12 * a, dt); if (Math.abs(r) < 0.35 && Math.abs(s.rv) < 1.7 && !st) s.rv += (clamp(-r / Math.max(0.12, t), -2, 2) - s.rv) * ease(12 * a, dt); }
    } else if (Math.abs(p) < 1.35 && Math.abs(r) < 1.2 && !(s.over > 0)) {
      const soon = clamp(1 - t / 0.7), nose = clamp(Math.atan2(s.vy, Math.max(6, s.speed)) * 0.35, -0.16, 0.2) * (1 - soon) + clamp(flat, -0.5, 0.5) * soon + (gas - brake) * 0.05 * C().air; s.pv += (clamp((nose - p) * 4.2, -2.6, 2.6) - s.pv) * ease(7, dt); s.rv += (clamp((inp.steer * 0.06 - r) * 4.2, -2.6, 2.6) - s.rv) * ease(7, dt);
    }
    fresh = s.airTime;
  }
  // (which way up to aim for: as many whole turns as there is still time for, and no more)
  function aid(q, v, level, t, a, dt) { const ends = q + v * t, g = Math.sign(v) || 1, far = (q - level) * g, k = Math.abs(v) > 1.2 || Math.abs(wrap(q - level)) > 1 ? Math.floor((far + 3.7 * (1 + 0.5 * (s.boost || 0)) * t + 0.7) / TAU) * g : Math.round((ends - level) / TAU), to = level + TAU * k, miss = Math.abs(ends - to); if (miss > 0.4 + 1.2 * a * (1 + a)) return v; const need = clamp((to - q) / Math.max(0.1, t), -5.6, 5.6); return v + (need - v) * ease((1.5 + 15 * a) * (t < 0.25 ? 1.5 : 1), dt); }

  // ---------------------------------------------------------------- on the roof: rock it. Each way in turn, with the gas on, and it goes a bit further every time
  function rock(dt, inp) { const st = inp.steer, push = inp.dead ? 0 : Math.max(Math.abs(st), inp.gas, inp.brake || 0); rocking = push > 0.3 ? rocking + dt : Math.max(0, rocking - dt); if (push < 0.3) return; const far = Math.abs(wrap(s.roll)), inv = Math.cos(s.pitch) < 0, k = 1 + 0.85 * rocking + 0.35 * inp.gas, side = Math.cos(s.roll) * Math.cos(s.pitch) > -0.35; if (Math.abs(st) > 0.3) { const way = inv ? -1 : 1; s.rv += st * way * (side && far > 0.6 ? 17 : 10) * k * dt; } s.pv += ((inp.gas || 0) - (inp.brake || 0)) * 3.2 * k * dt; if (side && rocking > 0.5 && !inv) s.rv -= Math.sign(wrap(s.roll)) * 9 * k * dt; }

  // ---------------------------------------------------------------- two wheels
  const sign = () => (b.k === 'nose' ? -1 : b.k === 'bike' ? b.side : 1), holds = (i) => (b.k === 'bike' ? (i % 2 ? 1 : -1) === b.side : b.k === 'nose' ? i < 2 : i > 1);
  function begin(k, side, a, v, quiet) { if (b.k || ride) return; Object.assign(b, { k, side, rise: v, t: 0, x: 0, red: 0, top: 0, wob: Math.random() * 9, off: null, creep: 0, gr: undefined, fake: false, go: Math.max(2.2, s.vf || 0) }); cue.gas = cue.brake = 0; s.spun = false; if (a !== undefined) { if (k === 'bike') s.roll = a * side; else s.pitch = k === 'nose' ? -a : a; } if (v !== undefined) { if (k === 'bike') s.rv = v * side; else s.pv = k === 'nose' ? -v : v; } s.wheelie = 0; s.vy = 0; if (!quiet) on.balance?.(k); }
  function end(how) { const o = { k: b.k, t: b.t, red: b.red, how, fake: b.fake }; s.wheelie = 0; b.k = null; b.x = 0; s.tippy = 0; if (how === 'down') { s.vy = Math.min(0, s.vy); } else { s.airTime = 0.021; s.spun = true; armG = armB = armS = false; } on.balanced?.(o); }
  // ---------------------------------------------------------------- the moves
  // brake and gas together, standing still: it squats and strains. Let go of the brake in time and the front goes up. Too soon and it only drives off; too late, and the tires have let go
  function wound(secs) { const h = V().hold, k = C().wheelieHold ?? 1; return secs < h[0] * k ? -1 : secs > h[1] * k ? 1 : 0; }
  function launch(flat) { begin('wheelie', 1, Math.max(0.03, s.pitch - flat), 2.1); b.go = Math.max(2.6, s.vf || 0); on.pop?.(1.2); }
  // a pedal stabbed at the right moment: how long since each went down, and what is waiting for one
  function feet(dt, inp) { const g = inp.dead ? 0 : inp.gas, q = inp.brake || 0; gasT = g > 0.6 && wasGas <= 0.6 ? 0 : gasT + dt; brakeT = q > 0.6 && wasBrake <= 0.6 ? 0 : brakeT + dt; wasGas = g; wasBrake = q; cue.gas = Math.max(0, cue.gas - dt); cue.brake = Math.max(0, cue.brake - dt); }
  function cued(flat) {
    if (b.k || ride || s.air || s.over > 0 || s.donut > 0.05) return; const e = V().edge;
    if (cue.gas > 0 && gasT < e && wasGas > 0.6 && wasBrake < 0.3) { begin('wheelie', 1, Math.max(0.05, s.pitch - flat), 2); on.pop1?.('front', s.speed); } else if (cue.brake > 0 && brakeT < e && wasBrake > 0.6) { begin('nose', 1, Math.max(0.05, flat - s.pitch), clamp(1.7 + s.speed * 0.07, 1.9, 2.7)); on.pop1?.('back', s.speed); }
  }
  // back on the ground after a jump. Too crooked, after a flip, and it goes on over whichever end it came down on: slowly, and you may still catch it
  function touch(t, flat, flatR) {
    if (s.clear > 0) return; const o = V(), pe = wrap(s.pitch - flat), re = wrap(s.roll - flatR), spun = s.spun; s.spun = false; if (b.k || ride || s.noFlip) return;
    if (spun && Math.abs(pe) < 1.25 && Math.abs(re) < 1.25) { const ep = pe + s.pv * 0.13, er = re + s.rv * 0.13; if (Math.abs(er) > o.lim * 0.85 && Math.abs(er) > Math.abs(ep)) tilt('bike', Math.sign(er), Math.max(0.26, re * Math.sign(er)), s.rv * Math.sign(er)); else if (Math.abs(ep) > o.lim) tilt(ep > 0 ? 'stand' : 'nose', 1, Math.max(0.42, pe * Math.sign(ep)), s.pv * Math.sign(ep)); if (b.k) return; }
    if (t > 0.4 && s.vf > 5) { cue.brake = o.edge; if (pe > 0.2) cue.gas = o.edge; }
  }
  function tilt(k, side, a, v) { begin(k, side, a, undefined, true); b.fake = true; b.rise = 0; v = clamp(v, 0, 3.4) * 0.6 + 0.35; if (k === 'bike') s.rv = v * side; else s.pv = k === 'nose' ? -v : v; }
  // one side's wheels up on something high, at speed, and the wheel turned into it: the only way onto two of them without a side kicker
  function look(flatP, flatR) {
    const f1 = W4[0].hit || W4[1].hit; if (fr && !f1 && s.pitch > 0.16 && s.vf > 3 && s.vf < 11 && !s.air) cue.gas = Math.max(cue.gas, V().edge); fr = f1;
    if (b.k || ride || s.donut > 0.05 || s.over > 0 || s.air || s.noFlip) return; { const dg = (W4[0].g + W4[2].g - W4[1].g - W4[3].g) / 2; if (Math.abs(dg) > 0.6 && s.speed > 9.5 && !W4.some((q) => q.car || q.on)) side1 = 0.45 * Math.sign(dg); else side1 = Math.sign(side1) * Math.max(0, Math.abs(side1) - 1 / 120); } s.sided = side1; const h = W4.map((q) => q.hit), r = s.roll - flatR, p = s.pitch - flatP;
    if (side1 && r * side1 > 0 && Math.abs(r) > 0.3 && h[0] !== h[1] && h[2] !== h[3] && h[0] === h[2] && s.steer * side1 < -0.14 * C().lock / 0.5) begin('bike', r > 0 ? 1 : -1, Math.abs(r), 1.4); void p;
  }
  function balance(dt, inp) {
    const Q = HOLD[b.k], g = sign(), bike = b.k === 'bike', gas = inp.dead ? 0 : inp.gas, brake = inp.brake || 0, o = V(), a = o.bal, wh = b.k === 'wheelie', hc = Math.sin(s.yaw), hs = Math.cos(s.yaw); let q = (bike ? s.roll : s.pitch) * g, v = (bike ? s.rv : s.pv) * g; b.t += dt;
    // it wants to go on falling whichever way it is falling; the longer you are up there, the less steady it gets. The help takes most of that away
    const e = q - Q.at, near = clamp(1 - Math.abs(e) / 0.6), wob = (Math.sin(b.t * 2.1 + b.wob) + 0.6 * Math.sin(b.t * 5.3 + b.wob * 2)) * Math.min(3.6, 0.2 + b.t * 0.2) * (1.25 - a) * o.wob * (wh ? 0.6 : b.fake ? 0.3 : 1);
    let u; if (bike) u = -inp.steer * b.side * 5.2 * clamp(s.speed / 7, 0.4, 1.15) - (gas < 0.1 ? 0.5 : 0); else if (wh) u = (gas - 0.55) * 3.3 - brake * 8; else if (b.k === 'stand') u = (gas - 0.45) * 5 - brake * 5 + (Math.abs(inp.steer) > 0.4 ? 0.2 : 0); else u = brake * 3.4 - gas * 4.4 - 0.55;
    if (wh && b.rise && gas < 0.3) b.rise = 0; if (b.rise) { v = Math.max(0.22 + Math.max(0, b.rise - 2.75), Math.min(b.rise, 0.3 + 3.4 * (Q.at - q))); if (q > Q.at - 0.06 || (b.k !== 'nose' && gas < 0.05 && brake > 0.3)) b.rise = 0; } else v += (Q.k * Math.sin(e) - 6.4 * a * e * near + wob + u) * dt; v *= Math.exp(-(0.35 + 2.6 * a * near) * dt); v = clamp(v, -3.4, 3.4); if (e > 0.45 * (Q.over - Q.at)) v = Math.min(v, 0.18 + 0.5 * (1 - a));          // (at the very edge it hangs for a moment: that is when you can still save it)
    // (truckdrive.js turns it by this much at the top of the next step)
    if (bike) { s.rv = v * g; s.pv += (-(s.pitch - (b.flatP || 0)) * 40 - s.pv * 10) * dt; } else { s.pv = v * g; s.rv += (-s.roll * 40 - s.rv * 10) * dt; }
    // standing on two wheels it does not go anywhere in a hurry
    if (wh) { b.go = clamp(b.go + ((gas > 0.1 ? gas * 4 : -1.6) - brake * 9) * dt, 0, Math.max(12, b.go - dt)); const l = (s.vx * hs - s.vz * hc) * Math.exp(-5 * dt); s.vx = hc * b.go + hs * l; s.vz = hs * b.go - hc * l; s.w += (inp.steer * 0.45 - s.w) * ease(3, dt); s.wheelie = clamp(q / Q.at); } else if (!bike && q > 0.7) { const vf = s.vx * hc + s.vz * hs, to = b.k === 'stand' ? (b.creep > 0 ? b.creep : gas * 3 - brake * 2) : clamp(vf, -3, 3) * 0.6, n = vf + (to - vf) * ease(3.2, dt), l = (s.vx * hs - s.vz * hc) * Math.exp(-5 * dt); s.vx = hc * n + hs * l; s.vz = hs * n - hc * l; if (b.k === 'stand' && Math.abs(inp.steer) > 0.3) s.w += (inp.steer * 1.5 - s.w) * ease(3, dt); else s.w *= Math.exp(-3 * dt); }
    if (b.creep > 0) b.creep = q > 1.05 || v < 0 ? 0 : L * Math.sin(q) * v * 0.92;
    // the wheels that carry it stay where they are; the rest of it goes round them
    let gr = 0, n = 0; W4.forEach((w, i) => { if (holds(i)) { gr += world.heightAt(w.x, w.z); n++; } }); gr /= n || 1; if (wh && b.gr !== undefined && b.gr - gr > 0.5) { b.fake = true; end('off'); s.spun = false; return; } b.gr = b.gr === undefined || b.t < 0.03 ? gr : b.gr + (gr - b.gr) * ease(22, dt); const c = Math.cos(q), sn = Math.sin(q), y = b.gr + R * (1 - c) + (bike ? K.AX : K.AZ) * sn, off = bike ? b.side * (K.AX * (1 - c) - R * sn) : (b.k === 'nose' ? -1 : 1) * (K.AZ * (1 - c) - R * sn);
    const go = b.off === null ? 0 : off - b.off; b.off = off; if (bike) { s.x -= go * hs; s.z += go * hc; } else { s.x -= go * hc; s.z -= go * hs; }
    const to = y - s.y; s.y += to * (b.t < 0.25 ? ease(18, dt) : 1); s.vy = 0; s.airTime = 0; s.air = false; s.landed += dt; s.over = 0; wheels(holds, dt);
    b.x = clamp(e > 0 ? e / (Q.over - Q.at) : e / (Q.at - Q.down), -1, 1); b.top = Math.max(b.top, q); b.red = b.x > 0.52 && b.t > 0.25 ? 2.2 : Math.max(0, b.red - dt); s.tippy = 1;
    if (q > Q.over) end('over'); else if (q < Q.down && v < 0) end('down'); else if (wh && b.go < 0.6 && b.t > 0.6) b.rise = 0; else if (s.rub > 0.4) end('down');
  }
  // the wheels while it is on two, or on the wall: those that touch, touch; the rest hang
  function wheels(touch, dt) { const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), sp = Math.sin(s.pitch), cp = Math.cos(s.pitch), sr = Math.sin(s.roll), cr = Math.cos(s.roll); K.POS.forEach(([lx, lz], i) => { const w = W4[i], x = lx * cr - R * sr, y1 = lx * sr + R * cr, z = -y1 * sp + lz * cp, on2 = touch(i); w.x = s.x + x * cy + z * sy; w.z = s.z - x * sy + z * cy; w.y = s.y + y1 * cp + lz * sp; w.hit = on2; w.g = w.y - R; w.on = w.car = null; w.load += ((on2 ? 1.5 : 0) - w.load) * ease(18, dt); const to = on2 ? 0.07 : -(C().droop ?? 0.5) * 0.55; w.trav += (to - w.trav) * ease(9, dt); w.comp = w.trav; w.cv = 0; w.surf = world.surfAt(w.x, w.z); w.spin += ((s.rearSpeed || 0) - w.spin) * ease(12, dt); }); }
  function view(dt) { const up = s.pitch > 0.95; s.ok += ((up ? 1 : 0) - s.ok) * ease(up ? 9 : 7, dt); const a = -HC * Math.sin(s.roll), f = -HC * Math.cos(s.roll) * Math.sin(s.pitch), sy = Math.sin(s.yaw), cy = Math.cos(s.yaw); s.ox = (a * cy + f * sy) * s.ok; s.oy = (HC * Math.cos(s.roll) * Math.cos(s.pitch) - HC) * s.ok; s.oz = (-a * sy + f * cy) * s.ok; s.tumble = up; }

  // ---------------------------------------------------------------- the things on the bowl's floor that throw it about
  function floor(dt, inp, vf) {
    s.bal = b; feet(dt, inp); popped = Math.max(0, popped - dt); if (away > 0 && (away -= dt) <= 0) last = null; const F = world.stunts; if (!F || b.k || ride || s.air || s.over > 0 || s.donut > 0.2) return; const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), ax = s.x + fx * K.AZ, az = s.z + fz * K.AZ, brake = inp.brake || 0;
    // a pop-up: the front goes up as it hits it. On the brake, the back does
    if (vf > 2.4) { const p = F.popAt(ax, az), q = F.popAt(s.x - fx * K.AZ, s.z - fz * K.AZ); if (p && p !== last && popped <= 0) { last = p; away = 1.6; popped = 1.4; cue.gas = cue.brake = V().edge; if (V().easy && brake < 0.2) { begin('wheelie', 1, Math.max(0.2, s.pitch), 2); on.pop1?.('front', vf); return; } s.pv += 0.5; } void q; }
    // the stand-up wall: square and slow, and up it goes. Too fast, and it goes on over
    const S = F.stand; if (popped <= 0 && vf > (V().easy ? 1 : 3) && fx * S.dir > 0.9 && Math.abs(s.z - S.z) < S.hw && (ax - S.x) * S.dir > -0.15 && (ax - S.x) * S.dir < 2.2) { popped = 2.5; const fast = clamp((vf - 10) / 3); begin('stand', 1, Math.max(0.1, s.pitch), 2.55 + 1.6 * fast); b.creep = 0.1; on.pop1?.('stand', vf); return; }
    // a side kicker: slow, it is left on two wheels. Fast, it goes round
    if (popped <= 0 && vf > 2.5) for (const k of F.kickers) { const u = (ax - k.x) * k.dir; if (fx * k.dir < 0.88 || u < k.len - 0.4 || u > k.len + 1 || Math.abs(s.z - k.mid) > 1.25) continue; popped = 1.6; if (vf < V().kick[0]) { s.rv += k.side * 0.8; return; } if (vf < V().kick[1]) begin('bike', k.side, Math.max(0.42, s.roll * k.side), 1.55); else { s.y += 0.25; s.vy = clamp(9.2 + (vf - 11) * 0.15, 9.2, 10.2); s.rv = k.side * (V().easy ? 5.3 : clamp(5.3 + (vf - 12.5) * 0.4, 4.6, 7)); s.pv = 0.15; s.airTime = 0.021; s.spinP = s.spinR = 0; armG = armB = armS = false; s.w *= 0.2; s.clear = 0.3; s.spun = true; } on.pop1?.('side', vf); return; }
  }
  return {
    b, holds, wound, launch, cued, touch, get level() { return V(); }, get riding() { return ride; },
    reset() { free(); s.spun = false; s.sided = side1 = 0; cue.gas = cue.brake = 0; gasT = brakeT = 9; fr = true; b.k = null; b.x = 0; popped = away = rocking = 0; last = null; s.tippy = 0; s.flop = false; }, catchIt, climb, air, rock, look, floor, balance(dt, inp, flatP) { b.flatP = flatP; balance(dt, inp); },
  };
}
