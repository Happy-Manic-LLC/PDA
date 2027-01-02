// Go-kart test: how CAP CRUSHER drives, and FLIP TOP on numbers of its own (T.flip). Numbers only, like drive.js, and it writes into the very same state `s` (d in the
// rest of the code), so the camera, the sounds, the run and the animals need not know which of the two you are in.
// The body is a heavy box on four springs. Every wheel feels for its own ground (and for the junk cars on it), pushes the
// body up from its own corner, and hangs down when there is nothing under it; the wallowing, the squat, the bounces and
// the jumps all come out of that. Steering, grip and speed are worked out flat, along the heading, as for the kart.
import { SURF } from './drive.js';
import { getMuddy } from './mud.js';
import { R as SKY, C as RAIN, left, quick } from './weather.js';
import { createStunt } from './stunt.js';
import { createWheelie } from './wheelie.js';
import { R, AX, AZ } from './truck.js';

const GRIP = ['grass', 'dirt', 'mud', 'concrete', 'street', 'mud', 'trail', 'leaves', 'creek', 'gravel', 'rock', 'roots'];
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const PITCH2 = 2.6, ROLL2 = 1.25;                         // how hard the body is to tip, nose up and sideways (its radius of gyration, squared)
// how a tyre meets a pile of wreckage: points round the bottom of it, and how steep the climb is where each one touches
const CLAW = [-0.94, -0.78, -0.55, -0.28, 0, 0.28, 0.55, 0.78, 0.94].map((q) => [q * R, Math.sqrt(1 - q * q) * R, Math.max(-1.7, Math.min(1.7, q / Math.sqrt(1 - q * q)))]);
// what hangs lowest under it, and can come to rest on something: the two axles, the middle, the corners of the frame
const BELLY = [[0, 0.6, 1.92], [0, 0.6, -1.92], [0, 0.86, 0], [0.55, 0.9, 0.8], [-0.55, 0.9, 0.8], [0.55, 0.9, -0.8], [-0.55, 0.9, -0.8]];
const ROUND = [-0.92, -0.6, -0.25, 0, 0.25, 0.6, 0.92].map((q) => [q * R, Math.sqrt(1 - q * q) * R]);           // points round the bottom of a tyre
// flat on its back or its side: the bits of it that lie on the ground then, and how high its weight sits (it turns over round that)
const SHELL = [[0.85, 3.3, 0.2], [-0.85, 3.3, 0.2], [0.85, 3.2, -1.2], [-0.85, 3.2, -1.2], [0.95, 2.45, 2.8], [-0.95, 2.45, 2.8], [0.95, 2.45, -2.5], [-0.95, 2.45, -2.5], [1.2, 2.1, 0], [-1.2, 2.1, 0], ...[1, -1].flatMap((a) => [1, -1].flatMap((b) => [[a * (AX + 0.4), 0.8, b * AZ], [a * AX, 1.55, b * (AZ + 0.2)]]))], HC = 1.55, TAU = Math.PI * 2;
export const wrap = (a) => a - TAU * Math.round(a / TAU);
export const HULL = 1.5, HULLS = [1.2, -1.2];               // what runs into walls: two circles, one over each axle

// whose shape it is. CAP CRUSHER's here; FLIP TOP's is in flip.js (POS = where the wheels are, loose = long travel, and wheels that hang down)
export const CAP = { AX, AZ, POS: [[AX, AZ], [-AX, AZ], [AX, -AZ], [-AX, -AZ]], PITCH2, ROLL2, BELLY, SHELL, loose: false };
// a real engine and real tyres (K.real, FLIP TOP): what the ground under it is worth. mu = grip while it rolls, hook = what it finds once it has dug in,
// swing = how fast a donut goes round there, wide = how far off its own middle (m), wait = how long you hold it before it lets go (s)
const BED = { pavement: { mu: 0.75, hook: 1.06, dig: 0.5, swing: 0.68, wide: 2.5, wait: 1.25, get: 1.7, near: 9 }, grass: { mu: 0.62, hook: 1.0, dig: 0.6, swing: 0.87, wide: 1.15, wait: 0.5, get: 2.6, near: 11 }, dirt: { mu: 0.6, hook: 1.0, dig: 0.6, swing: 0.98, wide: 0.75, wait: 0.3, get: 3.2, near: 12 }, mud: { mu: 0.46, hook: 0.56, dig: 1.6, swing: 1, wide: 0.6, wait: 0.22, get: 3.4, near: 13 } };
export const bedOf = (surf, wet = 0) => (wet > 0.1 || surf === 2 || surf === 5 || surf === 8 ? 'mud' : surf === 3 || surf === 4 || surf === 10 ? 'pavement' : surf === 0 || surf === 7 ? 'grass' : 'dirt');

export function createTruck(T, world, on, s, K = CAP) {
  Object.assign(s, { wetF: 1, wetR: 1, wetGo: 1, wetStop: 1, float: 0, steerRear: 0, rearOn: true, big: 0, wheelie: 0, rub: 0, hung: 0, wall: 0, labour: 0, stuck: 0, wheel: s.wheel || Array.from({ length: 4 }, () => ({ trav: 0, comp: 0, cv: 0, g: 0, load: 1, slope: 0, on: null, hit: false, spin: 0, car: null, x: 0, z: 0, y: 0, surf: 3, bump: 0 })) });
  const W4 = s.wheel, POS = K.POS, hits = [], near = [];
  let rb = null, pull = 0, held = 0, launch = false, lit = false, rough = 0, dirY = 1, claw = 0, lastSteer = 0, spinning = 0, ax0 = 0, az0 = 0, hint = 0, heave = 0, spin4 = 0, grab = 0, off = 9, ask = 0, fling = 0, slipping = false, slipT = 0, clock = 0;

  function hubs() {                                         // where each wheel's middle would be with its spring at rest
    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), sp = Math.sin(s.pitch), cp = Math.cos(s.pitch), sr = Math.sin(s.roll), cr = Math.cos(s.roll);
    dirY = cp * cr;
    POS.forEach(([lx, lz], i) => { const x = lx * cr - R * sr, y1 = lx * sr + R * cr, y = y1 * cp + lz * sp, z = -y1 * sp + lz * cp, q = W4[i]; q.x = s.x + x * cy + z * sy; q.z = s.z - x * sy + z * cy; q.y = s.y + y; });
  }
  // how high a wheel's middle must be to roll over what is under it: ground, rocks, a car
  function under(q, fx, fz, i) {
    let h = -99; q.on = null; q.slope = 0; q.rock = 0; world.collide(q.x, q.z, R * 0.9, near); const rocks = near.filter((c) => c.kind === 'rock' && c.c?.r < 0.95);
    for (const [a, up] of ROUND) { const x = q.x + fx * a, z = q.z + fz * a; let g = world.heightAt(x, z); for (const c of rocks) { const d2 = (x - c.c.x) ** 2 + (z - c.c.z) ** 2, r2 = c.c.r * c.c.r; if (d2 < r2) g += Math.sqrt(r2 - d2) * 0.6; } h = Math.max(h, g + up); if (q.car) { const t = q.car.top(x, z, 0.66); if (t !== null) h = Math.max(h, t + up); } }
    if (rb?.any && rb.round(i, q.x, q.z, 1)) for (const [a, up, steep] of CLAW) for (const v of [-0.26, 0.26]) { const t = rb.top(i, q.x + fx * a + fz * v, q.z + fz * a - fx * v) + up; if (t > h + 0.02) { h = t; q.on = rb.at; q.slope = steep; } }
    return h;
  }

  // where its weight is, from the point it stands on (across, up, along the world)
  const cog = (o) => { const cr = Math.cos(s.roll), a = -HC * Math.sin(s.roll), f = -HC * cr * Math.sin(s.pitch), sy = Math.sin(s.yaw), cy = Math.cos(s.yaw); o.x = a * cy + f * sy; o.y = HC * cr * Math.cos(s.pitch); o.z = -a * sy + f * cy; return o; }, c0 = {}, c1 = {};
  let armG = false, armB = false, armS = false, holdP = 0, holdR = 0;

  const UP = !s.guest ? createWheelie({ T, s, K, level: () => ST.level, on: { balance: on.balance, balanced: on.balanced, scrape: (dt, k, vf) => on.scrape?.(dt, k, vf), tip: () => ST.tip() } }) : null;          // (wheelies)
  const ST = !s.guest ? createStunt({ T, s, K, world, HC, R, on, lift: UP }) : null;          // (flips, the backflip walls and balancing on two wheels)
  let both2 = false, slow2 = false, again = 0, lean1 = 0, vlWas = 0;

  function reset(p) {
    ST?.reset(); UP?.reset(); s.clear = 0; s.screw = false;
    Object.assign(s, { x: p.x, z: p.z, yaw: p.yaw, vx: 0, vz: 0, vy: 0, w: 0, steer: 0, steerRear: 0, vf: 0, vl: 0, speed: 0, beta: 0, drift: 0, driftTime: 0, air: false, airTime: 0, pitch: 0, roll: 0, pv: 0, rv: 0,
      h: 0, hv: 0, p: 0, r: 0, rearSpeed: 0, slide: 0, latAcc: 0, longAcc: 0, mud: 0, revs: 0, landed: 9, berm: 0, bermTime: 0, burst: 0, bermHigh: 0, wheelie: 0, big: 1, over: 0, spinP: 0, spinR: 0, ox: 0, oy: 0, oz: 0, ok: 0, tumble: false });
    const v = p.speed || 0; s.vx = Math.sin(s.yaw) * v; s.vz = Math.cos(s.yaw) * v; s.rearSpeed = v; pull = rough = held = spinning = claw = hint = grab = ask = fling = 0; spin4 = v; slipping = false; wetSpin = spinTo2 = loose = s.float = 0; tail = 1; s.donut = s.donutDir = 0; launch = lit = false; again = lean1 = 0; both2 = slow2 = false; s.rub = s.hung = s.wall = s.labour = s.stuck = 0; ax0 = s.x; az0 = s.z;
    s.y = world.heightAt(s.x, s.z); for (const q of W4) Object.assign(q, { trav: 0, comp: 0, cv: 0, car: null, spin: v, hit: true });
    hubs(); const g = W4.map((q, i) => under(q, Math.sin(s.yaw), Math.cos(s.yaw), i)); s.pitch = Math.atan2((g[0] + g[1] - g[2] - g[3]) / 2, K.AZ * 2); s.roll = Math.atan2((g[0] + g[2] - g[1] - g[3]) / 2, K.AX * 2); s.y = (g[0] + g[1] + g[2] + g[3]) / 4 - R; W4.forEach((q, i) => { q.g = g[i]; });
  }

  // ---- in the wet (weather.js): what each tire has left, blended as it rolls from one thing onto the next. wetF and wetR = cornering, front and back;
  // wetGo = the gas; wetStop = the brakes. Dry, all four are exactly 1 and the rest is 0, and nothing in this file is any different from before
  let wetD = 0, loose = 0, tail = 1, wetSpin = 0, spinTo2 = 0;
  function wetTires(dt, inp, gas, speed) {
    if (!(SKY.wet > 0) || s.guest) { s.wetF = s.wetR = s.wetGo = s.wetStop = tail = 1; wetD = loose = wetSpin = spinTo2 = s.float = 0; return; }
    const F = RAIN.feel, k = quick(speed), bold = sst(0.6, 0.95, gas), e = ease(10, dt), to = (n, v) => { s[n] += (v - s[n]) * e; }; let f = 0, r = 0, g = 0;
    for (let i = 0; i < 4; i++) { const q = W4[i], a = left('sideways', q.surf, q.x, q.z, T.grip.dirt / T.grip[GRIP[q.surf]]); if (i < 2) f += a / 2; else r += a / 2; g += left('forward', q.surf, q.x, q.z, BED.dirt.mu / BED.mud.mu) / 4; }
    // (up on a big puddle, hit fast: for a moment there is hardly anything under the tires but water)
    s.float = Math.max(0, s.float - dt); const fl = 1 - (1 - RAIN.puddles.floatGrip) * sst(0, 0.45, s.float); wetD = 1 - g;
    to('wetF', (1 - (1 - f) * k) * fl); to('wetR', (1 - (1 - r) * k) * fl); to('wetGo', (1 - (1 - g) * Math.max(k, bold)) * fl); to('wetStop', (1 - (1 - g) * k) * fl);
    // a powerslide: on the gas with the wheel over, the back comes round, and only so far. Off the gas, or steering into it, the tires catch
    const lost = 1 - (s.wetF + s.wetR) / 2, into = Math.abs(vlWas) > 1 && inp.steer * vlWas > 0.15, go = into || inp.hand ? 0 : sst(0.45, 0.95, gas) * sst(0.3, 0.85, Math.abs(inp.steer)) * sst(5, 11, speed) * clamp(lost * 3.4) * (1 - sst(0.5, 0.85, Math.abs(s.beta)));
    loose += (go - loose) * ease(go > loose ? 4 : 7, dt); tail = (1 - F.slide * loose) * (s.float <= 0 && !inp.hand && (gas < 0.35 || into) ? Math.min(1 / (1 - lost), 1 + F.catch * lost) : 1);
    wetSpin += (spinTo2 - wetSpin) * ease(spinTo2 > wetSpin ? 5 : 8, dt); spinTo2 = 0;
  }
  // CAP CRUSHER's engine never knew what a tire can hold. In the wet it does: as strong as ever, and what the ground will not take spins the tires
  function soaked(gas, vf, topS, boost, drive, easy, rearFeet, W) {
    const C = T.truck; if (vf < -0.4) return 12 * gas * drive * s.wetStop; const most = drive * C.power / W * (1 + C.nitro * boost) * easy * (0.35 + 0.65 * rearFeet), need = (gas > 0.15 ? pull + Math.max(0, 0.8 - pull) * s.rub : pull) * clamp(1 - (vf / topS) ** 2), got = need * (1 - (1 - s.wetGo) * sst(0.04, 0.32, need));
    // (near its top speed it asks so little of the tires that they hold: as fast as ever, it only takes longer to get there)
    spinTo2 = RAIN.feel.spin * 42 * (need - got) * (1 + 0.5 * boost); return most * got;
  }

  // ---- FLIP TOP's engine, in real units: horsepower, pounds-feet, pounds. It pushes on the tyres, the tyres push on the ground, and what the
  // ground will not take spins them up. Floored from a stop they spin, dig in after a moment, and then it goes. Short of the floor it never lets go.
  function engine(dt, gas, vf, topS, boost, drive, feet, inp) {
    const C = T.truck, name = bedOf(s.rearSurf, world.wet?.(s.x, s.z) || 0), E = BED[name], g1 = 9.81 * (C.grips?.[name] ?? 1) * clamp(feet * 2.1) * s.wetGo, lost = 1 - s.wetGo, kg = C.lbs * 0.4536, floor = gas > 0.93, straight = 1 - clamp((Math.abs(inp.steer) - 0.45) / 0.4); s.bed = name; clock += dt;
    if (gas < 0.5) { off += dt; if (off > 0.15) grab = Math.max(0, grab - dt * 5); } else off = 0;
    if (gas <= 0) { slipping = false; spin4 += (vf - spin4) * ease(s.donut > 0.1 ? 3 : 8, dt); return 0; }
    const rpm = Math.max(2700, Math.abs(spin4) / 0.848 * C.gear * 9.549), tq = Math.min(C.torque, C.hp * 5252 / rpm) * (1 - sst(6700, 7500, rpm)), push = tq * 1.3558 * C.gear * 0.82 / 0.848 / kg * pull * (1 + C.nitro * 0.5 * boost) * (floor && slipT < 0.5 ? 1.3 : 1), hold = lerp(E.mu, E.hook, grab) * g1;
    if (vf < -0.4) { slipping = false; spin4 += (vf - spin4) * ease(8, dt); return 12 * gas * drive; }
    const gov = clamp(1 - (Math.max(0, vf) / topS) ** 4);
    // (once they have dug in they hold, until you turn hard or lift off)
    if (floor && !slipping && push > hold && s.donut < 0.05) slipping = true; if (!floor || push < hold * 0.97) { if (spin4 - vf < 1.6) slipping = false; if (!floor) slipping = false; }
    if (s.donut > 0.05) { const to = lerp(10, 19, clamp((gas - 0.5) / 0.5)) * (1 + 0.2 * boost) * (name === 'pavement' ? 0.92 : 1); spin4 += (to - spin4) * ease(5, dt); slipping = true; grab = 0; return 0; }
    slipT = slipping ? slipT + dt : gas < 0.5 ? 0 : slipT; if (slipping) { if (slipT > 0.32) grab = Math.min(1, grab + dt / E.dig * straight * (1 - Math.min(0.7, 1.8 * lost))); spin4 += clamp((push - hold * 0.9) * 8, -30, 46) * dt; if (spin4 < vf) { spin4 = vf; } if (grab > 0.97 && name !== 'mud') spin4 += (vf - spin4) * ease(9 * (1 - Math.min(0.75, 2.4 * lost)), dt); return Math.min(push, hold * (0.86 + 0.14 * grab)) * gov * drive; }
    spin4 += (vf - spin4) * ease(11, dt); return Math.min(push, (floor ? E.hook : E.mu) * g1) * gov * drive;
  }
  // ---- a donut: floored with the wheel over, all four let go and both ends swing. Steering makes it tight or wide, the throttle how fast it goes
  // round. Let go of either and it shoots out the way it is facing.
  function donut(dt, gas, vf, vl, speed, boost, feet, inp) {
    const both = gas > 0.6 && Math.abs(inp.steer) > 0.6; if (!both) slow2 = false; else if (!both2) slow2 = speed < (again > 0 ? 10.5 : 4.5); both2 = both; again = s.donut > 0.5 ? 2.5 : Math.max(0, again - dt);          // (fresh out of one, straight into the next the other way: a figure eight)
    // (it counts from when gas and steering went on together, and only from slow: hitting something in a bend is not asking for one)
    const C = T.truck, st = Math.abs(inp.steer), name = (K.real && s.bed) || bedOf(s.rearSurf, world.wet?.(s.x, s.z) || 0), E = BED[name], on = s.donut > 0.05, can = gas > (on ? 0.66 : 0.93) && st > (on ? 0.45 : 0.85) && feet > 0.45 && !inp.hand && !(inp.brake > 0.2) && s.rub < 0.4 && !(s.over > 0) && (on ? Math.sign(inp.steer) === s.donutDir : speed < 11 && slow2) && !s.noFlip && !s.nose;
    if (!can) { ask = 0; if (s.donut > 0.3 && !s.leaving) { s.leaving = true; fling = 0.4; } s.donut = Math.max(0, s.donut - dt * (wetD ? 9 / (1 + RAIN.feel.donutLonger * 8 * wetD) : 9)); if (s.donut <= 0) s.leaving = false; }
    else { ask += dt; if (ask > (C.donutHold ?? 0.7) * ST.level.donut * (again > 0 ? 0.5 : 1) || on) { if (!on) { s.donutDir = Math.sign(inp.steer); s.leaving = false; } s.donut = Math.min(1, s.donut + dt * E.get); } }
    // out of it: the tyres are still going like mad, so it goes where the nose points, and stops turning at once
    if (fling > 0) { fling -= dt; vf += Math.max(0, (K.real ? spin4 : 11) - vf) * 1.15 * ease(1.9, dt); vl *= Math.exp(-3.2 * dt); s.w *= Math.exp(-8 * dt); }
    if (s.donut <= 0.01) return [vf, vl];
    const k = s.donut, rate = Math.PI * 2 / 1.3 * E.swing * (C.donutSpeed ?? 0.85) * lerp(0.5, 1, clamp((gas - 0.5) / 0.5)) * (0.86 + 0.14 * st) * (1 + 0.15 * boost) * (1 + wetD * RAIN.feel.donutFaster), wide = E.wide / Math.max(0.2, C.donutTight ?? 0.8) * lerp(2.6, 1, clamp((st - 0.3) / 0.65)) * (1 + wetD * RAIN.feel.donutWider), v = rate * wide, d = s.donutDir;
    if (!s.leaving) s.w += (d * rate - s.w) * ease(E.get * 1.5 * k, dt); const e = ease(2.1 * k, dt); return [vf + (v * 0.55 - vf) * e, vl + (-d * v * 0.83 - vl) * e];
  }

  function step(dt, inp) {
    const C = T.truck, G = C.gravity, W = K.real ? C.lbs / 10000 : C.weight, NO = s.nose || null, RD = s.rider || null; rb = on.rubble;          // (RD: something heavy sitting on the back: hungry.js)
              // (NO: something heavy hangs off the front: plow.js. No tricks with it on, and nothing in here is any different without it)
    if (NO && ST && (ST.b.k || UP.w.up || s.donut > 0)) { ST.b.k = null; UP.drop(); s.donut = s.donutDir = 0; s.spun = false; }
    rb?.step(s, dt, inp.dead ? 0 : Math.max(inp.gas, s.vf < 0.5 ? inp.brake || 0 : 0)); let fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), rx = -fz, rz = fx;
    let vf = s.vx * fx + s.vz * fz, vl = s.vx * rx + s.vz * rz; const vfWas = vf, speed = Math.hypot(s.vx, s.vz); vlWas = vl;
    const boost = inp.dead ? 0 : inp.boost || 0, gas = inp.dead ? 0 : inp.gas, top = C.topSpeed * (1 + C.nitroSpeed * boost);
    if (ST) { s.wh = UP.w; if (s.clear > 0) s.clear -= dt; ST.catchIt(vf); if (ST.riding) { ST.climb(dt, inp); if (ST.riding || s.airTime > 0) return; } if (!NO) ST.floor(dt, inp, vf); if (s.airTime > 0.02 || ST.b.k) { vf = s.vx * fx + s.vz * fz; vl = s.vx * rx + s.vz * rz; } }
    s.surf = world.surfAt(s.x + fx * K.AZ, s.z + fz * K.AZ); s.rearSurf = world.surfAt(s.x - fx * K.AZ, s.z - fz * K.AZ);
    s.gas = gas; s.pGas = inp.gas; s.pBrake = inp.brake || 0; s.hand = inp.hand; s.on = !inp.dead; s.braking = 0;
    const S = SURF[s.rearSurf]; wetTires(dt, inp, gas, speed); const grip = (T.grip[GRIP[s.surf]] * s.wetF + T.grip[GRIP[s.rearSurf]] * s.wetR) / 2;
    const feet = W4.reduce((n, q) => n + (q.hit ? 0.25 : 0), 0), rearFeet = (W4[2].hit ? 0.5 : 0) + (W4[3].hit ? 0.5 : 0), frontFeet = feet * 2 - rearFeet;

    // ---- steering: both ends, less of it the faster you go
    const quick = clamp(speed / C.topSpeed); s.steer += (inp.steer * C.lock * (1 - 0.66 * quick) - s.steer) * ease(6.5, dt);
    s.steerRear += ((s.rearOn ? -inp.steer * 0.46 * C.rearSteer * (1 - 0.88 * quick) : 0) - s.steerRear) * ease(5, dt);
    // ---- the engine: it takes a moment to get all that weight going, then keeps shoving
    pull += ((gas > 0 ? gas : 0) - pull) * ease(gas > pull ? K.real ? 7 : 3.2 : 9, dt);
    const easy = 1 - (1 - S.power) * 0.45, topS = top * (1 - (1 - S.top) * 0.4);       // big tyres: mud and leaves hardly bother it
    // on wreckage the tyres slip and claw: floored, they spin, and a gentle foot grips better. Working the wheel, a burst of nitro, and just sitting there digging all help them bite
    claw += (Math.min(1, Math.abs(inp.steer - lastSteer) / Math.max(dt, 1e-3) * 0.12) - claw) * ease(claw < 0.5 ? 6 : 1.5, dt); lastSteer = inp.steer;
    const heavy = Math.max(0, C.debrisWeight), bite = clamp((0.64 + 0.45 * (gas > 0.15 ? clamp((0.85 - gas) / 0.4) : 0) + 0.55 * boost + 0.22 * claw + 0.1 * Math.max(0, s.stuck - 1.5)) * C.debrisGrip, 0.05, 1.5), press = clamp((W4[0].load + W4[1].load + W4[2].load + W4[3].load) / 4), steep = sst(0.12, 0.5, Math.atan2((W4[0].g + W4[1].g - W4[2].g - W4[3].g) / 2, K.AZ * 2)), soft = (world.loose?.(s.x, s.z) || 0) * steep * C.hillLoose, drive = (1 - s.rub * (1 - bite * (0.25 + 0.75 * press))) * (1 - clamp(soft, 0, 0.95));
    s.soft = soft;          // (loose dirt on a steep climb: the tyres dig instead of pulling)
    let a = 0, up4 = 0; for (const q of W4) if (q.hit && q.on) up4 += q.load * q.slope; up4 = clamp(up4, -2.6, 2.6) * -G * 0.095 * (0.4 + 0.6 * heavy); if (up4 * vf > 0) up4 *= 0.3;
    if (feet > 0) {
      s.landed += dt;
      if (K.real) a += engine(dt, gas, vf, topS, boost, drive, feet, inp);
      else if (gas > 0 && wetD) a += soaked(gas, vf, topS, boost, drive, easy, rearFeet, W);
      else if (gas > 0) a += vf < -0.4 ? 12 * gas * drive : drive * (gas > 0.15 ? pull + Math.max(0, 0.8 - pull) * s.rub : pull) * C.power / W * (1 + C.nitro * boost) * easy * clamp(1 - (vf / topS) ** 2) * (0.35 + 0.65 * rearFeet);
      if (inp.brake > 0) { if (vf > 0.5) { a -= C.brake * inp.brake * (0.4 + 0.6 * feet) * s.wetStop; s.braking = inp.brake; } else if (!inp.dead) a -= inp.brake * (K.real ? 11 : C.power) * 0.7 * clamp(1 + vf / 7) * drive * s.wetStop; }
      if (RD) { if (a > 0) a *= RD.pull; const m = topS * RD.top; if (vf > m) a -= (vf - m) * 0.9; } if (vf > topS) a -= (vf - topS) * 0.8; if (inp.seized) a -= Math.sign(vf) * Math.min(Math.abs(vf), 2.2);
      vf += (a + up4) * dt; const rub = (s.rub * heavy * (0.9 + 0.42 * Math.abs(vf)) + s.hung * heavy * 5) * dt + (0.4 + Math.abs(vf) * (0.05 + S.drag * 0.13) * (gas > 0 ? 0.3 : 1) + (inp.hand ? 6 : 0)) * feet * dt; vf = Math.abs(vf) <= rub && !(gas > 0 || inp.brake > 0) ? 0 : vf - Math.sign(vf) * Math.min(rub, Math.abs(vf)); { const wet = world.wet?.(s.x, s.z) || 0; if (wet > 0.1 && feet) vf *= Math.exp(-Math.min(1, wet) * 0.55 * dt); }          // (a pond: it pushes on through)
      vf -= Math.sin(clamp(Math.atan2((W4[0].g + W4[1].g - W4[2].g - W4[3].g) / 2, K.AZ * 2), -0.9, 0.9)) * G * 0.62 * feet * (1 - s.rub) * dt;                                         // hills pull
    }
    // the big hill (bighill.js) pulls properly: all that weight has to be lifted, and landing on a slope costs what it should
    s.lipped = Math.max(0, (s.lipped || 0) - dt); const onBig = world.loose?.(s.x, s.z) || 0; if (onBig) { const sl = Math.atan2((W4[0].g + W4[1].g - W4[2].g - W4[3].g) / 2, K.AZ * 2); if (sl > 0.1) vf -= Math.sin(Math.min(1.1, sl)) * G * C.hillPull * (0.4 + 0.6 * feet) * (feet || s.y < W4[2].g + 1.5 ? 1 : 0.25) * dt; }
    // ---- turning. Four tyres' worth of grip, and a lot of truck to swing round
    const hold = Math.min(12.5, grip * 1.02) * (1 - 0.35 * s.rub) * (inp.hand ? 0.5 : 1), roll = vf * (Math.tan(s.steer) * clamp(frontFeet * 2) * (NO?.front ?? 1) * (RD?.front ?? 1) - Math.tan(s.steerRear) * rearFeet) / (K.AZ * 2), most = hold * (inp.hand ? 2.3 : 1.06) * (1 + (loose && RAIN.feel.swing * loose)) / Math.max(1.2, Math.abs(vf));
    if (feet > 0) {
      s.w += (clamp(roll * (inp.hand ? 1.35 : 1), -most, most) - s.w) * ease(5.2 / W * (1 - (s.donut || 0)), dt) * Math.min(1, feet * 1.6);
      const nl = vl * Math.exp(-grip * 0.72 * (inp.hand ? 0.3 : 1) * tail / Math.sqrt(W) * feet * (1 - (s.donut || 0)) * dt), fwd = vf < 0 ? -1 : 1; vf = fwd * Math.sqrt(vf * vf + (vl * vl - nl * nl) * 0.86); vl = nl;
      if (ST) [vf, vl] = donut(dt, gas, vf, vl, speed, boost, feet, inp);
    } else { if (ST) { s.donut = Math.max(0, s.donut - dt * 4); ask = fling = 0; } s.w *= Math.exp(-0.4 * dt); s.w += (inp.steer * 0.75 * C.air - s.w) * ease(1.1 * Math.abs(inp.steer), dt); }
    const side = ST && s.donut > 0.01 ? lerp(s.w * vf, s.donutDir * (11 + 3.4 * Math.sin(clock * 2.9) + 1.8 * Math.sin(clock * 7.3)) * Math.min(1, Math.abs(s.w) / 3.6), s.donut) * feet : s.w * vf * feet; s.latAcc += (-side - s.latAcc) * ease(10, dt); s.longAcc += (clamp(feet ? (vf - vfWas) / dt : 0, -18, 24) - s.longAcc) * ease(10, dt);
    s.beta = speed > 1 && vf > 0 ? Math.atan2(-vl, vf) : 0; s.driftTime = Math.abs(s.beta) > 0.24 && speed > 4 && feet ? s.driftTime + dt : 0;
    const want = s.rub > 0.2 || s.wall ? (gas > 0.3 ? gas * (4.5 + 5 * boost) : inp.brake > 0.3 && vf < 0.5 && !inp.dead ? -4 * inp.brake : 0) * Math.max(s.rub, s.wall * 0.6) * clamp(1 - Math.abs(vf) / 10) : soft > 0.05 && gas > 0.3 ? gas * soft * (13 + 5 * boost) : 0; spinning += (want - spinning) * ease(want ? 4 : 8, dt); const spinTo = inp.hand && feet ? 0 : feet && !(gas > 0.7 && vf < 5) ? vf : gas > 0 ? Math.max(vf, gas * top * (feet ? 0.42 : 1.1)) : vf * 0.8; s.rearSpeed += (spinTo + spinning - s.rearSpeed) * ease(feet ? 7 : 3, dt); s.slide = feet ? Math.abs(vl) + Math.max(0, Math.abs(s.rearSpeed - vf) - 1) * 0.6 : 0;
    if (!K.real && wetSpin > 0.05 && feet && !inp.hand) s.rearSpeed += (vf + wetSpin - s.rearSpeed) * ease(9, dt); if (K.real) { if (feet && !inp.hand && Math.abs(spinning) < 1) s.rearSpeed = spin4; else spin4 = s.rearSpeed; s.slip = feet ? Math.max(0, Math.abs(s.rearSpeed - vf) - 1) : 0; s.slide = feet ? Math.abs(vl) + s.slip * 0.6 : 0; }
    if (ST && !K.real && s.donut > 0.05) { s.rearSpeed += (14 - s.rearSpeed) * ease(5, dt); s.slip = 9 * s.donut; s.slide = Math.max(s.slide, s.slip * 0.6); } else if (!K.real) s.slip = wetSpin;
    s.vx = fx * vf + rx * vl; s.vz = fz * vf + rz * vl; if (ST && s.donut > 0.01) { const t = -s.w * dt * s.donut, c1 = Math.cos(t), s1 = Math.sin(t), x = s.vx; s.vx = x * c1 + s.vz * s1; s.vz = s.vz * c1 - x * s1; } s.yaw -= s.w * dt; s.x += s.vx * dt; s.z += s.vz * dt;

    // ---- the ground, under every wheel by itself
    // (off the ground it turns round its own weight, not round the point it stands on)
    const loft = !s.noFlip && (s.airTime > 0.02 || s.over > 0); if (loft) cog(c0); s.y += s.vy * dt; s.pitch += s.pv * dt; s.roll += s.rv * dt;
    if (loft) { cog(c1); s.x += c0.x - c1.x; s.y += c0.y - c1.y; s.z += c0.z - c1.z; if (s.airTime > 0.02) { s.spinP += s.pv * dt; s.spinR += s.rv * dt; } } hubs(); const upright = dirY > 0.32 || s.noFlip; fx = Math.sin(s.yaw); fz = Math.cos(s.yaw);
    const k = 64 / (Math.max(0.2, C.softness) * Math.sqrt(W)), c = 2 * C.damping * Math.sqrt(k), up = K.loose ? C.bump : 0.5 * C.travel, down = Math.min(s.tight || 9, K.loose ? C.droop : 0.62 * C.travel, G / k * 1.5), was = feet;          // (tight: the legs of the crane are out, crane.js)
    let az = -G, ap = 0, ar = 0, n = 0, bottom = 0, lift = 0, onIt = 0, jolt = 0;
    W4.forEach((q, i) => {
      const [lx, lz] = POS[i], g = under(q, fx, fz, i), old = q.g; q.g = Math.min(g, Math.max(old, q.y + q.trav * dirY - 0.02) + (q.on ? 2.6 + 0.45 * Math.abs(s.vf) : q.car ? 2.8 + 0.12 * Math.abs(s.vf) : 11) * dt); if (g < q.g) q.g = g; q.wall = q.car ? g - q.g : 0;
      const comp = (q.g - q.y) / Math.max(0.5, dirY); q.hit = upright && comp > -down; q.surf = world.surfAt(q.x, q.z);
      if (q.hit) {
        const cv = clamp((comp - q.comp) / dt, -9, 9); q.cv += (cv - q.cv) * ease(110, dt); let F = G + k * comp + c * q.cv; const over = comp - up;
        if (over > 0) { F += 700 * over + 16 * Math.max(0, q.cv); bottom = Math.max(bottom, q.cv); if (over > 0.16) lift = Math.max(lift, over - 0.16); }
        F = Math.max(0, F) / 4; q.load += (Math.min(1.6, F * 4 / G) - q.load) * ease(30, dt); if (q.on) { onIt += 0.25; jolt = Math.max(jolt, Math.abs(q.cv)); rb.grind(q.on, q.load, spinning, dt, fx, fz); } az += F; ap += F * lz / K.PITCH2; ar += F * lx / K.ROLL2; n++; q.trav = Math.min(comp, up + 0.16);
      } else { q.load += (0 - q.load) * ease(30, dt); q.cv = 0; if (K.loose) { const low = Math.max(s.tight ? -s.tight : -C.droop * (was ? 1 : 0.68), Math.min(comp, up)); q.trav = upright ? Math.max(low, q.trav + (low - q.trav) * ease(11, dt)) : q.trav + (-C.droop * 0.5 - q.trav) * ease(6, dt); } else q.trav += (-down - q.trav) * ease(9, dt); }          // (K.loose: FLIP TOP's wheel goes on down until it finds something)
      q.comp = Math.max(comp, -down - 0.02); q.spin += ((q.hit ? (i > 1 || K.real || gas > 0.7 && vf < 5 || q.on ? s.rearSpeed : vf) : s.rearSpeed) - q.spin) * ease(14, dt);
    });
    // the chassis coming to rest on something: it takes the weight off the wheels, and there you sit with them spinning
    let sat = 0; if (rb?.any && rb.round(4, s.x, s.z, 2.6)) { const sp = Math.sin(s.pitch), cp = Math.cos(s.pitch), sr = Math.sin(s.roll), cr = Math.cos(s.roll); for (const [lx, ly, lz] of K.BELLY) { const x = lx * cr - ly * sr, y1 = lx * sr + ly * cr, z = -y1 * sp + lz * cp, pen = rb.top(4, s.x + x * fz + z * fx, s.z - x * fx + z * fz) - (s.y + y1 * cp + lz * sp); if (pen <= 0) continue; const F = Math.max(0, 62 * Math.min(0.4, pen) - 2.2 * s.vy) * 0.6; az += F; ap += F * lz / K.PITCH2; ar += F * lx / K.ROLL2; sat += F / G; rb.grind(rb.at, Math.min(1.5, F / G * 2), spinning, dt, fx, fz); } }
    s.hung += (clamp(sat) - s.hung) * ease(14, dt); s.rub += (Math.min(1, onIt + clamp(sat) * 0.5) - s.rub) * ease(onIt > s.rub ? 16 : 7, dt);
    if (s.rub > 0.1 && (heave -= dt) <= 0 && (jolt > 0.7 || Math.abs(spinning) > 2.5 || s.hung > 0.3 && s.speed > 0.6)) { heave = 0.13 + Math.random() * 0.1; on.heave?.(clamp(jolt / 4 + s.speed * 0.03), Math.abs(spinning)); }
    // stuck: on the pedals and going nowhere
    if ((gas > 0.4 || (inp.brake || 0) > 0.4) && !inp.dead && (s.rub > 0.12 || s.hung > 0.1) && Math.hypot(s.x - ax0, s.z - az0) < 1.7) { s.stuck += dt; if (s.stuck > 4 && hint <= 0) { hint = 7; on.stuck?.(); } } else if (Math.hypot(s.x - ax0, s.z - az0) >= 1.7 || s.rub < 0.05 && s.hung < 0.05) { ax0 = s.x; az0 = s.z; s.stuck = 0; } hint = Math.max(0, hint - dt);
    s.labour += (clamp(Math.max(s.rub * Math.max(gas, inp.brake || 0) * (1 - s.speed / 9), s.wall * Math.max(gas, 0.3))) - s.labour) * ease(7, dt);
    const two = !!ST?.b.k; if (two) n = 2; if (lift && !two) { s.y += lift; s.vy = Math.max(s.vy, 0); }
    // ---- what tips it: pulling away and braking, turning, a wheelie, and in the air your right foot
    const flat = Math.atan2((W4[0].g + W4[1].g - W4[2].g - W4[3].g) / 2, K.AZ * 2);
    // a wheelie builds: floor it from slow, hold it, and after a moment (wheelieDelay) the front starts to come up, all the way
    // over another second or so (wheelieLift). Floored at speed, it only lifts its nose. Nitro throws it up at once.
    // (that is DIOKO's truck. Yours: wheelie.js)
    if (ST) held = 0; else if (gas < 0.7 || inp.brake > 0.2) held = 0; else if (gas > 0.9 && rearFeet && K.real) { if (!held) launch = vf > -1 && vf < 9.5; if (!slipping) held += dt; } else if (gas > 0.9 && rearFeet) { if (!held) launch = vf > -1 && vf < 5.5; held += dt; }
    const upBy = held - C.wheelieDelay, long = 1 / Math.max(0.1, C.wheelieLift), pop = !ST && boost > 0.5 && vf < C.topSpeed * 0.85 && rearFeet > 0; let aim = !held ? 0 : launch ? clamp(upBy / long + 0.12 * Math.sign(Math.max(0, upBy))) * (K.real ? 1 - sst(long + 0.25, long + 1.3, upBy) : 1 - sst(long + 0.9, long + 2.4, upBy)) : 0.2 * sst(0, 0.5, held) * (1 - sst(0.9, 2, held)); aim *= 1 - s.rub;
    if (pop) { aim = Math.max(aim, C.wheelieNitro); if (!lit && C.wheelieNitro > 0.05) { s.pv += 0.7 * Math.min(1.5, C.wheelieNitro) * Math.min(1, C.wheelie); on.pop?.(C.wheelieNitro); } } if (ST && boost > 0.5 && !lit && rearFeet) on.pop?.(1.2); lit = boost > 0.5;
    if (!ST) s.wheelie = aim > s.wheelie ? Math.min(aim, s.wheelie + dt * (pop ? 9 : 1.6 * Math.max(1, C.wheelieLift))) : Math.max(aim, s.wheelie - dt * (gas < 0.5 ? 1.7 : 0.8));
    if (two) { ST.balance(dt, inp, flat); az = ap = ar = 0; UP.w.up = false; } else if (n) {
      // how it leans is the springs' business and stays loose. What may not happen by itself is wheels leaving the ground: once two of them hang, whatever is lifting them gets weaker and its weight pulls it back
      const flatR = Math.atan2((W4[0].g + W4[2].g - W4[1].g - W4[3].g) / 2, K.AX * 2), pe = s.pitch - flat, re = s.roll - flatR, tr = ST && !(s.over > 0) && !s.anchored ? 1 : 0, noFront = tr && !W4[0].hit && !W4[1].hit, noRear = tr && !W4[2].hit && !W4[3].hit, noL = tr && !W4[0].hit && !W4[2].hit, noR = tr && !W4[1].hit && !W4[3].hit, TR = C.tipResist ?? 1, FL = 0.3;
      const pull1 = clamp(s.longAcc, -14, 14) * (NO ? NO.pull : 1); ap += pull1 * (tr && (pull1 > 0 && pe > 0.05 || noFront) ? FL : 1) * 1.5 / K.PITCH2 * n / 4; { const l = tr ? clamp(Math.abs(side) / 10, 0, 1.2) * (1 - s.donut) : 0, k = Math.max(0, l - lean1) * (C.corner ?? 1) * (noL || noR ? 0.2 : 1); lean1 += (l - lean1) * ease(1.7, dt); ar -= Math.sign(side) * k * 20; if (!UP?.w.up && !NO) ap += k * 8; }          // (thrown into a hard turn, the inside front tire comes up for a moment, until it has settled into it)
      ar -= clamp(side, -13, 13) * (K.loose ? 1.3 * C.tip : 1.3) * (noL || noR ? 0.25 / Math.max(0.25, TR) : 1) / K.ROLL2 * n / 4;
      if (noFront && pe > 0.04) ap -= (pe - 0.04) * 30 * (1 - 0.8 * FL) + Math.max(0, s.pv) * 9 * (1 - 0.6 * FL); if (noRear && pe < -0.06) ap += (-0.06 - pe) * 30 + Math.max(0, -s.pv) * 9;
      if ((noL && re < 0 || noR && re < 0 || noL && re > 0 || noR && re > 0) && !s.sided) { ar -= (Math.abs(re) > 0.05 ? re - Math.sign(re) * 0.05 : 0) * 34 * TR; if (s.rv * re > 0) ar -= s.rv * 9 * TR; }
      if (!ST && s.wheelie > 0.02 && rearFeet) { const want = 0.44 * C.wheelie * s.wheelie, have = s.pitch - (frontFeet ? flat : 0); if (have < want) ap = Math.max(ap, 0) + clamp((want - have) * 34, 0, 13 * Math.max(0.3, C.wheelie)) * (pop ? 1 : Math.min(1, 0.55 + s.wheelie)) - s.pv * 6.5; else ap -= s.pv * 2; }
      // the gas lifting the front, and holding it there. The back tires carry it, so the whole truck goes round them: up in the middle as the nose goes up
      if (ST && !NO) { const u = UP.step(dt, { gas, boost, brake: inp.brake || 0, steer: inp.steer, hand: inp.hand, vf, top: C.topSpeed, rear: rearFeet, front: frontFeet, flat, bite: s.wetGo, light: RD ? 1.3 : 1, fine: inp.fine }); if (u !== null) { ap = u; az += K.AZ * Math.cos(s.pitch) * u * 0.7; } }
      s.pv *= Math.exp(-0.5 * dt); s.rv *= Math.exp(-1.1 * dt);
      if (RD && !UP?.w.up) { ap -= RD.m * G * RD.z * Math.cos(s.pitch) / K.PITCH2; az -= RD.m * G * 0.35; }
      if (NO) { const A = NO.m * NO.z * NO.z, I = K.PITCH2 + A, B = K.ROLL2 + NO.m * 3; az = (az + G) / (1 + NO.m) - G; ap = (ap * K.PITCH2 - NO.m * G * NO.z * Math.cos(s.pitch)) / I; ar = ar * K.ROLL2 / B; }
    } else if (ST) { UP.off(dt); ST.air(dt, inp, s.y + HC * Math.cos(s.roll) * Math.cos(s.pitch), flat); } else {
      const brake = inp.brake || 0, p = wrap(s.pitch), r = wrap(s.roll), F = s.noFlip ? 0 : C.flips; if (s.airTime < 0.03) { armG = armB = armS = false; holdP = holdR = 0; if (world.curls?.(s.x, s.z) && s.vy > 4) armG = true; } if (gas < 0.2) armG = true; if (brake < 0.2) armB = true; const tip = inp.tip || 0, side1 = inp.hand || Math.abs(tip) > 0.93; armS = armS || !side1;
      // still on the pedal from the ground, it only trims the nose (but off the ramp that curls right up, the gas you are already on is enough). Let go and press again up here, and round it goes: gas over backwards, brake over forwards
      // (once it has been round, and there is no time for another, it leaves you the right way up)
      const roomLeft = (s.vy + Math.sqrt(Math.max(0, s.vy * s.vy + 2 * G * Math.max(0, s.y - (W4[0].g + W4[2].g) / 2 + R)))) / G, over1 = (a, q) => Math.abs(a) > 4.4 && Math.abs(q) < 0.85 && roomLeft * 3.7 < 5.6, enoughP = over1(s.spinP, p), enoughR = over1(s.spinR, r);
      const flip = F && !enoughP ? (armG ? gas : 0) - (armB ? brake : 0) : 0; holdP = Math.abs(flip) > 0.4 ? holdP + dt : 0;
      if (Math.abs(flip) > 0.4) s.pv += (flip * 3.9 * F - s.pv) * ease(1.2 + 3.4 * Math.min(1, holdP / 0.3), dt);
      else if (F && Math.abs(p) > 1.0 && Math.abs(s.pv) > 0.7) s.pv += (Math.sign(s.pv) * Math.max(2.1, Math.abs(s.pv) * 0.9) - s.pv) * ease(1.5, dt);                    // half way round, it keeps going
      else { const slope = Math.atan2((W4[0].g + W4[1].g - W4[2].g - W4[3].g) / 2, K.AZ * 2), soon = s.vy < -1 && s.y - (W4[0].g + W4[2].g) / 2 + R < -s.vy * 0.55, rate = (gas - brake) * 0.95 * C.air - 0.24, edge = rate * p > 0 ? 1 - sst(0.55, 1.0, Math.abs(p)) : 1; s.pv += ((F && ((soon && Math.abs(p) > 0.25) || enoughP) ? clamp(slope - p, -1, 1) * 2.4 : rate * edge) - s.pv) * ease(F && (soon || enoughP) ? 5 : 2.6, dt); }
      // steering leans it a little; with the hand brake it goes all the way over
      const roll = F && !enoughR && armS && side1 && Math.abs(inp.steer) > 0.35 ? Math.sign(inp.steer) : 0; holdR = roll ? holdR + dt : 0;
      if (roll) s.rv += (roll * 4.3 * F - s.rv) * ease(1.5 + 4 * Math.min(1, holdR / 0.25), dt); else if (F && Math.abs(r) > 1.0 && Math.abs(s.rv) > 0.7) s.rv += (Math.sign(s.rv) * Math.max(2.2, Math.abs(s.rv) * 0.9) - s.rv) * ease(1.5, dt); else s.rv += (((F && s.airTime > 0.15 ? (tip ? tip * 0.62 : inp.steer * 0.38) : 0) - r) * (Math.abs(r) > 0.4 ? 2.6 : 1.6) - s.rv) * ease(Math.abs(r) > 0.4 ? 3.5 : 1.5, dt);
    }
    // on its roof, its side, its nose: the bodywork takes it, and it slides to a stop
    let down1 = 0; if (!s.noFlip && dirY < 0.62 && !two && !UP?.w.up && !(s.clear > 0)) {
      cog(c0); const sp = Math.sin(s.pitch), cp = Math.cos(s.pitch), sr = Math.sin(s.roll), cr = Math.cos(s.roll), cf = -HC * cr * sp, cl = -HC * sr;
      for (const [lx, ly, lz] of K.SHELL) { const x = lx * cr - ly * sr, y1 = lx * sr + ly * cr, z = -y1 * sp + lz * cp, pen = world.heightAt(s.x + x * fz + z * fx, s.z - x * fx + z * fz) - (s.y + y1 * cp + lz * sp); if (pen <= 0) continue; const vp = s.vy + s.pv * (z - cf) + s.rv * (x - cl), Q = Math.min(130, Math.max(0, 150 * Math.min(0.5, pen) - 9 * vp)) * 0.42; az += Q; ap += Q * (z - cf) / K.PITCH2 * 0.55; ar += Q * (x - cl) / K.ROLL2 * 0.45; down1++; }
      if (down1) { if (!s.over) on.roof?.(Math.max(2, -s.vy), upright); const k = Math.exp(-2.3 * dt), t = Math.exp(-3.2 * dt); s.vx *= k; s.vz *= k; s.pv *= t; s.rv *= t; s.w *= t; ST?.rock(dt, inp); }
    }
    if (ST && !NO && !two && n && !down1 && !(s.airTime > 0)) { ST.look(flat, Math.atan2((W4[0].g + W4[2].g - W4[1].g - W4[3].g) / 2, K.AX * 2)); ST.cued(flat); }
    s.over = down1 ? s.over + dt : upright && n ? Math.max(0, s.over - dt * 3) : s.over > 0 ? s.over + dt : 0;
    s.vy += az * dt; s.pv += ap * dt; s.rv += ar * dt;
    // (coming down with one end or one side on a ledge: the springs may not throw the rest of it over)
    if (ST && n && !two && !UP.w.up && !s.spun && !s.anchored && !(s.over > 0) && s.donut < 0.05) { const most = 2.4, e = ease(40, dt); if ((!W4[0].hit && !W4[1].hit || !W4[2].hit && !W4[3].hit) && Math.abs(s.pv) > most) s.pv -= (s.pv - Math.sign(s.pv) * most) * e; if (!s.sided && Math.abs(s.rv) > most && (!W4[0].hit && !W4[2].hit || !W4[1].hit && !W4[3].hit)) s.rv -= (s.rv - Math.sign(s.rv) * most) * e; }
    // (a car folding under it soaks up the kick: it climbs and drops, it is not thrown)
    if (W4.some((q) => q.car && q.hit)) { const soak = (v, most) => (Math.abs(v) > most ? v - (v - Math.sign(v) * most) * ease(16, dt) : v); if (s.vy > 0) s.vy = soak(s.vy, 1.7); s.pv = soak(s.pv, 1.1); s.rv = soak(s.rv, 0.9); }
    { const flatA = Math.abs(flat), P1 = Math.max(1.05, flatA + 0.35), hard = s.noFlip || !!NO; if ((n || hard) && !ST?.b.k && !UP?.w.up && !(ST && s.spun && s.clear > 0)) { if (Math.abs(s.pitch) > 3.3 || Math.abs(s.roll) > 2) { s.pitch = wrap(s.pitch); s.roll = wrap(s.roll); if (Math.cos(s.pitch) < 0 && Math.cos(s.roll) < 0) { s.pitch = wrap(Math.PI - s.pitch); s.roll = wrap(s.roll - Math.PI); s.yaw += Math.PI; s.pv *= -1; } }
      if (Math.abs(s.pitch) > P1) { s.pitch = hard ? Math.sign(s.pitch) * P1 : s.pitch - Math.sign(s.pitch) * Math.min(Math.abs(s.pitch) - P1, 4 * dt); if (s.pitch * s.pv > 0) s.pv *= -0.1; } if (Math.abs(s.roll) > 0.62) { s.roll = hard ? Math.sign(s.roll) * 0.62 : s.roll - Math.sign(s.roll) * Math.min(Math.abs(s.roll) - 0.62, 4 * dt); if (s.roll * s.rv > 0) s.rv *= -0.1; } } }
    // where it would be standing if it were the right way up: what the cameras look at
    { const up1 = s.air || s.over > 0 || (two || UP?.w.up) && Math.abs(s.pitch) > 0.9; s.ok += ((up1 ? 1 : 0) - s.ok) * ease(up1 ? 14 : 7, dt); if (s.ok > 0.01) { cog(c1); s.ox = c1.x * s.ok; s.oy = (c1.y - HC) * s.ok; s.oz = c1.z * s.ok; } else s.ox = s.oy = s.oz = 0; s.tumble = s.over > 0.1 || two && Math.abs(s.pitch) > 0.95 || (s.air && Math.max(Math.abs(wrap(s.pitch)), Math.abs(wrap(s.roll))) > 0.95); }
    // ---- leaving the ground, and coming back to it
    if (!n && sat < 0.05 && !down1) {
      // off something really steep, the speed goes where the ramp points: up instead of along, not as well as
      if (!s.airTime) { s.spinP = ST && s.spun ? s.pitch : 0; s.spinR = ST && s.spun ? s.roll : 0; const V = Math.hypot(s.vx, s.vz), lip = Math.atan2(s.vy, V); if (!s.noFlip && !onBig && lip > 0.62 && V > 5 && !(s.lipped > 0)) { const k = Math.cos(lip); s.vx *= k; s.vz *= k; s.vy = Math.min(14.5, V * Math.sin(lip)); s.lipped = 0.7; } } s.airTime += dt; s.landed = 0; if (s.airTime > 0.05 && !s.air) { s.air = true; on.launch?.(s.vy); } rough = Math.min(rough, s.vy); }
    else if (s.airTime > 0) { const t = s.airTime, hit = Math.max(0, -Math.min(rough, s.vy) + flat * vf * 0.4); if (ST && !down1) ST.touch(t, flat, Math.atan2((W4[0].g + W4[2].g - W4[1].g - W4[3].g) / 2, K.AX * 2)); if (s.air && t > 0.12) { on.land?.(hit, t, n > 0 && !down1); s.vx *= 1 - Math.min(0.06, hit * 0.004); s.vz *= 1 - Math.min(0.06, hit * 0.004); } s.air = false; s.airTime = 0; rough = 0; }
    if (bottom > 1.6 && s.thud <= 0) { s.thud = 0.3; on.thud?.(bottom); } s.thud = Math.max(0, (s.thud || 0) - dt);

    // ---- running into things: walls, trees, machines, rock faces. (Small things are props.js's and junk.js's.)
    for (const o of HULLS) {
      const px = s.x + fx * o, pz = s.z + fz * o; world.collide(px, pz, HULL, hits); const bottomY = s.y + Math.sin(s.pitch) * o;
      cliffs(px, pz, o, hits);
      for (const h of hits) {
        const q = h.c; if (q && (bottomY + 0.3 > q.top || bottomY + 0.3 < q.low || (h.kind === 'rock' && q.r < 0.95) || (q.type === 'circle' && q.r < 0.11))) continue; if (q?.soft) { on.flatten?.(q.soft, s.vx, s.vz); continue; } if (q?.tree && on.fell?.(q.tree, h, s)) continue; if (q?.bay && on.breach?.(q.bay, h, s)) continue; if (q?.g && on.ram?.(q.g, h, s)) continue;          // (a house: houses.js says whether the wall holds)
        s.x += h.nx * h.depth; s.z += h.nz * h.depth; const vn = s.vx * h.nx + s.vz * h.nz; if (vn >= 0) continue;
        s.vx -= 1.18 * vn * h.nx; s.vz -= 1.18 * vn * h.nz; s.vx *= 0.97; s.vz *= 0.97; s.w += clamp((fz * h.nx - fx * h.nz) * -o * -vn * 0.16, -1.4, 1.4); if (vn < -0.8) { s.pv += clamp((fx * h.nx + fz * h.nz) * -vn * 0.09, -0.8, 0.8); on.hit?.(h.kind, -vn, px - h.nx * HULL, pz - h.nz * HULL); }
      }
    }
    s.vf = s.vx * fx + s.vz * fz; s.vl = s.vx * -fz + s.vz * fx; s.speed = Math.hypot(s.vx, s.vz); s.h = s.hv = s.p = s.r = 0;
    getMuddy(s, dt, T);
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
