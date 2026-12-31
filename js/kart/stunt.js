// Go-kart test: flips and balance, for the two trucks that drive for real (FLIP TOP and CAP CRUSHER: SHAKEN). Part of truckdrive.js, which asks it every step.
// Four things: going up a backflip wall (worked out along the curve, over the back and off the top), turning over in the air with a bit of help coming
// down, rocking off the roof, and balancing on two wheels: BICYCLE (one side), STAND UP (the back pair), NOSE STAND (the front pair).
// Angles as in truckdrive.js: pitch + = nose up, roll + = left side up. steer + = right.
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (r, dt) => 1 - Math.exp(-r * dt), TAU = Math.PI * 2, wrap = (a) => a - TAU * Math.round(a / TAU);
// each balance: where it hangs (radians), where it has fallen over, where it is back on four wheels, how fast it goes once it goes
const HOLD = { bike: { at: 0.8, over: 1.34, down: 0.24, k: 5 }, stand: { at: 1.32, over: 1.86, down: 0.42, k: 4.4 }, nose: { at: 1.05, over: 1.58, down: 0.36, k: 4.6 } };

export function createStunt({ T, s, K, world, HC, R, on }) {
  const W4 = s.wheel, L = K.AZ * 2, b = { k: null, side: 1, t: 0, x: 0, red: 0, best: 0 }, C = () => T.truck, help = () => clamp(T.stadium?.assist ?? 0.5);
  let ride = null, armG = false, armB = false, holdP = 0, holdR = 0, popped = 0, last = null, away = 0, fresh = 0, rocking = 0;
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
      const u = ride.u, d = o.dir; if (u < 3.4) { fall(d); return; } s.vy = Math.min(14.8, u * 0.5 + 4.2 + 3.6 * (inp.boost || 0)); s.vx = d * Math.max(4.1, u * Math.cos(S.a) + 2); s.pv = clamp(u / S.r + 0.9, 1.6, 3.6); s.spinP = s.pitch; free(); s.airTime = 0.021; s.clear = 0.45; armG = armB = true; holdP = 0.3; on.offWall?.(u); return;
    }
    if (ride.u < 0.3 && th > 0.85) return fall(o.dir);      // (not enough: it hangs there, and then it does not)
    if (ride.u < 0 && ride.a < -L) { const u = ride.u; free(); s.vx = Math.sin(s.yaw) * u; s.vz = Math.cos(s.yaw) * u; s.vy = 0; s.pitch = s.pv = 0; }
  }
  const free = () => { ride = null; s.wall1 = false; };
  function fall(d) { free(); s.vx = -d * 1.7; s.vz = 0; s.vy = 0.8; s.pv = 1.5; s.spinP = s.pitch; s.airTime = 0.021; s.clear = 0.25; armG = armB = false; holdP = 0; s.flop = true; on.flop?.(); }

  // ---------------------------------------------------------------- in the air
  // when its wheels would touch, if it came down the right way up
  function until(h0) { const G = C().gravity; let t = 0.5; for (let i = 0; i < 3; i++) { const g = world.heightAt(s.x + s.vx * t, s.z + s.vz * t), h = Math.max(0, h0 - g - HC); t = (s.vy + Math.sqrt(Math.max(0, s.vy * s.vy + 2 * G * h))) / G; } return clamp(t, 0.03, 4); }
  function air(dt, inp, high, flat) {
    const F = s.noFlip ? 0 : C().flips, gas = inp.dead ? 0 : inp.gas, brake = inp.brake || 0, a = help(), p = wrap(s.pitch), r = wrap(s.roll), t = until(high); if (fresh !== s.airTime && s.airTime < 0.03 && !armG) { holdP = holdR = 0; if (world.curls?.(s.x, s.z) && s.vy > 4) armG = true; }
    if (gas < 0.2) armG = true; if (brake < 0.2) armB = true; if (s.pv > 1.1) armG = true; if (s.pv < -1.1) armB = true;
    // the throttle turns it over backward, the brake forward. A pedal you never let go of only trims the nose, unless it is turning already
    const flip = F ? (armG ? gas : 0) - (armB ? brake : 0) : 0, turning = Math.abs(p) > 1 || Math.abs(s.pv) > 1.2; holdP = Math.abs(flip) > 0.4 ? holdP + dt : 0;
    if (Math.abs(flip) > 0.4) s.pv += (flip * 3.35 * F * (1 + 0.55 * (inp.boost || 0)) - s.pv) * ease(1.2 + 3 * Math.min(1, holdP / 0.3), dt);
    else if (turning) s.pv *= Math.exp(-0.34 * dt);
    else s.pv += ((gas - brake) * 0.95 * C().air - 0.24 - s.pv) * ease(2.6, dt);
    // steering tips it: a tap leans it, held it goes, and with the hand brake at once
    const st = inp.steer, tipping = Math.abs(s.rv) > 1.6 || Math.abs(r) > 0.9; holdR = Math.abs(st) > 0.5 ? holdR + dt : 0;
    if (F && Math.abs(st) > 0.35 && (inp.hand || holdR > 0.45 || tipping)) s.rv += (st * 4.4 * F - s.rv) * ease(inp.hand ? 5 : 3, dt); else if (tipping) s.rv *= Math.exp(-0.3 * dt); else s.rv += ((st * 0.38 - r) * 2 - s.rv) * ease(2, dt);
    // and the help: near the ground, and near enough to right, it turns at the speed that brings the wheels round in time
    if (a > 0.01 && t < 0.45 + a * 1.4) { s.pv = aid(s.pitch, s.pv, wrap(flat), t, a, dt); if (!s.screw) s.rv = aid(s.roll, s.rv, 0, t, a, dt); }
    // off a side kicker it is going round once whatever you do; the help only sees to it that once is once
    if (s.screw) { const to = TAU * s.screw, left = to - s.roll; if (t > 0.05 && left * s.screw > 0) s.rv += (clamp(left / Math.max(0.1, t - 0.16), -7.5, 7.5) - s.rv) * ease(12 * a, dt); else if (left * s.screw <= 0.15) { s.rv *= Math.exp(-8 * a * dt); } } fresh = s.airTime;
  }
  // (which way up to aim for: as many whole turns as there is still time for, and no more)
  function aid(q, v, level, t, a, dt) { const ends = q + v * t, g = Math.sign(v) || 1, far = (q - level) * g, k = Math.abs(v) > 1.2 || Math.abs(wrap(q - level)) > 1 ? Math.floor((far + 3.7 * (1 + 0.5 * (s.boost || 0)) * t + 0.7) / TAU) * g : Math.round((ends - level) / TAU), to = level + TAU * k, miss = Math.abs(ends - to); if (miss > 0.4 + 1.2 * a * (1 + a)) return v; const need = clamp((to - q) / Math.max(0.1, t), -5.6, 5.6); return v + (need - v) * ease((1.5 + 15 * a) * (t < 0.25 ? 1.5 : 1), dt); }

  // ---------------------------------------------------------------- on the roof: rock it. Each way in turn, with the gas on, and it goes a bit further every time
  function rock(dt, inp) { const st = inp.steer, push = inp.dead ? 0 : Math.max(Math.abs(st), inp.gas, inp.brake || 0); rocking = push > 0.3 ? rocking + dt : Math.max(0, rocking - dt); if (push < 0.3) return; const far = Math.abs(wrap(s.roll)), inv = Math.cos(s.pitch) < 0, k = 1 + 0.85 * rocking + 0.35 * inp.gas, side = Math.cos(s.roll) * Math.cos(s.pitch) > -0.35; if (Math.abs(st) > 0.3) { const way = inv ? -1 : 1; s.rv += st * way * (side && far > 0.6 ? 17 : 10) * k * dt; } s.pv += ((inp.gas || 0) - (inp.brake || 0)) * 3.2 * k * dt; if (side && rocking > 0.5 && !inv) s.rv -= Math.sign(wrap(s.roll)) * 9 * k * dt; }

  // ---------------------------------------------------------------- two wheels
  const sign = () => (b.k === 'nose' ? -1 : b.k === 'bike' ? b.side : 1), holds = (i) => (b.k === 'bike' ? (i % 2 ? 1 : -1) === b.side : b.k === 'stand' ? i > 1 : i < 2);
  function begin(k, side, a, v) { if (b.k || ride) return; Object.assign(b, { k, side, rise: v, t: 0, x: 0, red: 0, top: 0, wob: Math.random() * 9, off: null, creep: 0, gr: undefined }); if (a !== undefined) { if (k === 'bike') s.roll = a * side; else s.pitch = k === 'nose' ? -a : a; } if (v !== undefined) { if (k === 'bike') s.rv = v * side; else s.pv = k === 'nose' ? -v : v; } s.wheelie = 0; s.vy = 0; on.balance?.(k); }
  function end(how) { const o = { k: b.k, t: b.t, red: b.red, how }; b.k = null; b.x = 0; s.tippy = 0; if (how === 'down') { s.vy = Math.min(0, s.vy); } else { s.airTime = 0.021; armG = armB = false; } on.balanced?.(o); }
  // has it got up there by itself? (rolling, two wheels on the ground, the other two well off it)
  function look(flatP, flatR) {
    if (b.k || ride || s.donut > 0.05 || s.over > 0 || s.air || s.noFlip) return; const h = W4.map((q) => q.hit), r = s.roll - flatR, p = s.pitch - flatP;
    if (Math.abs(r) > 0.44 && s.speed > 2 && h[0] !== h[1] && h[2] !== h[3] && h[0] === h[2]) begin('bike', r > 0 ? 1 : -1); else if (p > 0.66 && !h[0] && !h[1] && (h[2] || h[3])) begin('stand', 1); else if (p < -0.52 && !h[2] && !h[3] && (h[0] || h[1])) begin('nose', 1);
  }
  function balance(dt, inp) {
    const Q = HOLD[b.k], g = sign(), bike = b.k === 'bike', gas = inp.dead ? 0 : inp.gas, brake = inp.brake || 0, a = help(), hc = Math.sin(s.yaw), hs = Math.cos(s.yaw); let q = (bike ? s.roll : s.pitch) * g, v = (bike ? s.rv : s.pv) * g; b.t += dt;
    // it wants to go on falling whichever way it is falling; the longer you are up there, the less steady it gets. The help takes most of that away
    const e = q - Q.at, near = clamp(1 - Math.abs(e) / 0.6), wob = (Math.sin(b.t * 2.1 + b.wob) + 0.6 * Math.sin(b.t * 5.3 + b.wob * 2)) * Math.min(2.1, 0.25 + b.t * 0.13) * (1.25 - a);
    let u; if (bike) u = -inp.steer * b.side * 5.2 * clamp(s.speed / 7, 0.4, 1.15) - (gas < 0.1 ? 0.5 : 0); else if (b.k === 'stand') u = (gas - 0.45) * 5 - brake * 5 + (Math.abs(inp.steer) > 0.4 ? 0.2 : 0); else u = brake * 3.4 - gas * 4.4 - 0.55;
    if (b.rise) { v = Math.max(0.22 + Math.max(0, b.rise - 2.75), Math.min(b.rise, 0.3 + 3.4 * (Q.at - q))); if (q > Q.at - 0.06 || (b.k !== 'nose' && gas < 0.05 && brake > 0.3)) b.rise = 0; } else v += (Q.k * Math.sin(e) - 6.4 * a * e * near + wob + u) * dt; v *= Math.exp(-(0.35 + 2.6 * a * near) * dt); v = clamp(v, -3.4, 3.4); if (e > 0.45 * (Q.over - Q.at)) v = Math.min(v, 0.18 + 0.5 * (1 - a));          // (at the very edge it hangs for a moment: that is when you can still save it)
    // (truckdrive.js turns it by this much at the top of the next step)
    if (bike) { s.rv = v * g; s.pv += (-(s.pitch - (b.flatP || 0)) * 40 - s.pv * 10) * dt; } else { s.pv = v * g; s.rv += (-s.roll * 40 - s.rv * 10) * dt; }
    // standing on two wheels it does not go anywhere in a hurry
    if (!bike && q > 0.7) { const vf = s.vx * hc + s.vz * hs, to = b.k === 'stand' ? (b.creep > 0 ? b.creep : gas * 3 - brake * 2) : clamp(vf, -3, 3) * 0.6, n = vf + (to - vf) * ease(3.2, dt), l = (s.vx * hs - s.vz * hc) * Math.exp(-5 * dt); s.vx = hc * n + hs * l; s.vz = hs * n - hc * l; if (b.k === 'stand' && Math.abs(inp.steer) > 0.3) s.w += (inp.steer * 1.5 - s.w) * ease(3, dt); else s.w *= Math.exp(-3 * dt); }
    if (b.creep > 0) b.creep = q > 1.05 || v < 0 ? 0 : L * Math.sin(q) * v * 0.92;
    // the wheels that carry it stay where they are; the rest of it goes round them
    let gr = 0, n = 0; W4.forEach((w, i) => { if (holds(i)) { gr += world.heightAt(w.x, w.z); n++; } }); gr /= n || 1; b.gr = b.gr === undefined || b.t < 0.03 ? gr : b.gr + (gr - b.gr) * ease(22, dt); const c = Math.cos(q), sn = Math.sin(q), y = b.gr + R * (1 - c) + (bike ? K.AX : K.AZ) * sn, off = bike ? b.side * (K.AX * (1 - c) - R * sn) : (b.k === 'stand' ? 1 : -1) * (K.AZ * (1 - c) - R * sn);
    const go = b.off === null ? 0 : off - b.off; b.off = off; if (bike) { s.x -= go * hs; s.z += go * hc; } else { s.x -= go * hc; s.z -= go * hs; }
    const to = y - s.y; s.y += to * (b.t < 0.25 ? ease(18, dt) : 1); s.vy = 0; s.airTime = 0; s.air = false; s.landed += dt; s.over = 0; wheels(holds, dt);
    b.x = clamp(e > 0 ? e / (Q.over - Q.at) : e / (Q.at - Q.down), -1, 1); b.top = Math.max(b.top, q); b.red = b.x > 0.52 && b.t > 0.25 ? 2.2 : Math.max(0, b.red - dt); s.tippy = 1;
    if (q > Q.over) end('over'); else if (q < Q.down && v < 0) end('down'); else if (s.rub > 0.4) end('down');
  }
  // the wheels while it is on two, or on the wall: those that touch, touch; the rest hang
  function wheels(touch, dt) { const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), sp = Math.sin(s.pitch), cp = Math.cos(s.pitch), sr = Math.sin(s.roll), cr = Math.cos(s.roll); K.POS.forEach(([lx, lz], i) => { const w = W4[i], x = lx * cr - R * sr, y1 = lx * sr + R * cr, z = -y1 * sp + lz * cp, on2 = touch(i); w.x = s.x + x * cy + z * sy; w.z = s.z - x * sy + z * cy; w.y = s.y + y1 * cp + lz * sp; w.hit = on2; w.g = w.y - R; w.on = w.car = null; w.load += ((on2 ? 1.5 : 0) - w.load) * ease(18, dt); const to = on2 ? 0.07 : -C().droop * 0.55; w.trav += (to - w.trav) * ease(9, dt); w.comp = w.trav; w.cv = 0; w.surf = world.surfAt(w.x, w.z); w.spin += ((s.rearSpeed || 0) - w.spin) * ease(12, dt); }); }
  function view(dt) { const up = s.pitch > 0.95; s.ok += ((up ? 1 : 0) - s.ok) * ease(up ? 9 : 7, dt); const a = -HC * Math.sin(s.roll), f = -HC * Math.cos(s.roll) * Math.sin(s.pitch), sy = Math.sin(s.yaw), cy = Math.cos(s.yaw); s.ox = (a * cy + f * sy) * s.ok; s.oy = (HC * Math.cos(s.roll) * Math.cos(s.pitch) - HC) * s.ok; s.oz = (-a * sy + f * cy) * s.ok; s.tumble = up; }

  // ---------------------------------------------------------------- the things on the bowl's floor that throw it about
  function floor(dt, inp, vf) {
    s.bal = b; popped = Math.max(0, popped - dt); if (away > 0 && (away -= dt) <= 0) last = null; const F = world.stunts; if (!F || b.k || ride || s.air || s.over > 0 || s.donut > 0.2) return; const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), ax = s.x + fx * K.AZ, az = s.z + fz * K.AZ, brake = inp.brake || 0;
    // a pop-up: the front goes up as it hits it. On the brake, the back does
    if (vf > 2.4) { const p = F.popAt(ax, az), q = F.popAt(s.x - fx * K.AZ, s.z - fz * K.AZ); if (p && p !== last && popped <= 0) { last = p; away = 1.6; if (brake < 0.2) { popped = 1.4; begin('stand', 1, Math.max(0.2, s.pitch), clamp(1.95 + vf * 0.065, 2, 2.7)); on.pop1?.('front', vf); return; } } if (q && popped <= 0 && brake > 0.2) { popped = 1.4; begin('nose', 1, Math.max(0.18, -s.pitch), clamp(1.85 + vf * 0.07, 2, 2.7)); on.pop1?.('back', vf); return; } }
    // the stand-up wall: square and slow, and up it goes. Too fast, and it goes on over
    const S = F.stand; if (popped <= 0 && vf > 1 && fx * S.dir > 0.9 && Math.abs(s.z - S.z) < S.hw && (ax - S.x) * S.dir > -0.15 && (ax - S.x) * S.dir < 2.2) { popped = 2.5; const fast = clamp((vf - 10) / 3); begin('stand', 1, Math.max(0.1, s.pitch), 2.55 + 1.6 * fast); b.creep = 0.1; on.pop1?.('stand', vf); return; }
    // a side kicker: slow, it is left on two wheels. Fast, it goes round
    if (popped <= 0 && vf > 2.5) for (const k of F.kickers) { const u = (ax - k.x) * k.dir; if (fx * k.dir < 0.88 || u < k.len - 0.4 || u > k.len + 1 || Math.abs(s.z - k.mid) > 1.25) continue; popped = 1.6; if (vf < 11) begin('bike', k.side, Math.max(0.42, s.roll * k.side), 1.55); else { s.y += 0.25; s.vy = clamp(9.2 + (vf - 11) * 0.15, 9.2, 10.2); s.rv = k.side * 5.3; s.pv = 0.15; s.airTime = 0.021; s.spinP = s.spinR = 0; armG = armB = false; s.w *= 0.2; s.clear = 0.3; s.screw = k.side; } on.pop1?.('side', vf); return; }
  }
  return {
    b, holds, get riding() { return ride; },
    reset() { free(); b.k = null; b.x = 0; popped = away = rocking = 0; last = null; s.tippy = 0; s.flop = false; }, catchIt, climb, air, rock, look, floor, balance(dt, inp, flatP) { b.flatP = flatP; balance(dt, inp); },
  };
}
