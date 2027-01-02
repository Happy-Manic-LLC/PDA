// Go-kart test: wheelies, for the three monster trucks. Part of truckdrive.js, which asks it every step. (DIOKO's truck has its own old ones.)
// It is CAP CRUSHER's first wheelie grown up: the gas pulls the front toward a height, it is never thrown. How high depends on how hard you are pulling away.
// Up there your foot decides: a fresh press of gas brings it up, easing off lets it sink, the brake drops it. The higher it is, the weaker the gas, and past 40 degrees
// there is none of it left. Only nitro goes on from there, slowly, scraping the back bumper, and only for as long as you hold it. Nothing in here ever pushes
// it on backward once you let go.
import { C as RAIN } from './weather.js';
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (r, dt) => 1 - Math.exp(-r * dt), DEG = Math.PI / 180;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// a curve through points: [degrees, value], ...
const curve = (P) => (d) => { if (d <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (d < P[i][0]) { const [a, u] = P[i - 1], [b, v] = P[i]; return u + (v - u) * (d - a) / (b - a); } return P[P.length - 1][1]; };
// all in radians a second, by how high the front is: how fast it sinks by itself, what a fresh foot of gas is worth against that, and how fast nitro takes it on
const SINK = curve([[0, 0.45], [6, 0.9], [15, 1], [25, 0.85], [35, 0.6], [45, 0.42], [65, 0.38]]);
const GAS = curve([[0, 0.6], [8, 1.15], [15, 1.35], [28, 1.15], [35, 0.92], [40, 0.5], [46, 0.15], [55, 0]]);
const NITRO = curve([[0, 0.5], [30, 0.27], [36, 0.18], [43, 0.19], [52, 0.23], [57, 0.17], [66, 0.17]]);
export const WHEELIE = { gas: 16, nitro: 30, counts: 15, scrape: 50, over: 65, zone: [35, 45] };          // degrees

export function createWheelie({ T, s, K, level, on }) {
  // with a trigger: how far it is in is how high the front stands, once you have eased off it up there
  const DEPTH = curve([[0, 0], [0.12, 3], [0.3, 13], [0.5, 24], [0.7, 33], [0.85, 39], [1, 45]]); let held = false, tiring = 0, stuck = 0;
  const W4 = s.wheel, w = { k: null, t: 0, x: 0, red: 0, side: 1, up: false, a: 0, scrape: 0, how: '', top: 0 };
  let low = true, since = 9, own = false, rock = 0, rockT = 0, brakeT = 0, base = 0, nitroT = 0, popT = 0, popA = 0, away = 0, said = false, lit = false, power = 0;
  s.wh = w;
  function reset() { Object.assign(w, { k: null, t: 0, x: 0, red: 0, up: false, a: 0, scrape: 0, top: 0 }); low = true; since = 9; own = said = lit = false; rock = rockT = brakeT = base = nitroT = popT = away = power = 0; s.wheelie = 0; }
  // it is over: back down, or right over
  function done(how) { const o = { k: 'wheelie', t: w.t, red: w.red, how, fake: false }; w.k = null; w.t = w.x = 0; if (said) on.balanced?.(o); said = false; }

  // what your right foot has been doing. A stab is gas from (nearly) nothing; coming straight off the brake, all the weight is already rocking
  function feet(dt, gas, boost, brake, vf) {
    brakeT = brake > 0.4 ? brakeT + dt : 0; if (brakeT > 0.12 || vf < -0.5) rockT = 0.55; else rockT = Math.max(0, rockT - dt);
    if (gas < 0.35 || brake > 0.4) low = true; else if (low && gas > 0.55) { low = false; since = 0; own = w.up && w.a > 7 * DEG; rock = rockT > 0 ? 1 : 0; } since += dt;
    if (boost > 0.5) { nitroT += dt; own = true; } else if (nitroT > 0) { nitroT = 0; since = 0; own = true; }
    popT = Math.max(0, popT - dt);
  }

  // o: gas, boost, brake, steer, vf (m/s along), top (its top speed), rear and front (how much of each pair is on the ground), flat (the slope it stands on)
  // gives back how hard to turn it (radians/s²), or null: then the springs have it to themselves
  function step(dt, o) {
    const C = T.truck, L = level(), { gas, boost, brake, vf, rear, front, flat } = o, up = clamp((C.frontLift ?? 1) * (o.light || 1), 0, 3), quick = C.liftQuick ?? 1; feet(dt, gas, boost, brake, vf);
    // (the slope is followed slowly while the front is up: a bump under the back wheels is not a push)
    base += (flat - base) * (w.up ? ease(3, dt) : 1); const a = s.pitch - base, deg = a / DEG, fast = Math.abs(vf) / o.top; w.a = a;
    if (s.donut > 0.05 || s.rub > 0.5 || s.over > 0 || s.anchored || o.hand || Math.abs(s.roll) > 0.45) { drop(); return null; }          // (nor while it leans: sliding off a ledge sideways, it needs its tires back)
    // how hard it is pulling away, right now (1 = flat out from a stop)
    power += (clamp(s.longAcc / 6.5, 0, 1.1) - power) * ease(12, dt); const stab = gas > 0.55 && !low ? gas * (1 - sst(0.45, 0.8, since)) * (1 - sst(0.25, 0.6, fast)) : 0;
    let want = Math.max(power * gas, stab) * WHEELIE.gas * (1 - sst(0.8, 1.7, since)) * (1 - 0.8 * sst(0.3, 0.72, fast)) * (1 + 0.6 * rock) * (o.bite < 1 ? o.bite ** RAIN.feel.lift : 1);          // (bite: in the wet the gas spins the tires instead. Nitro lifts it just the same)
    if (boost > 0.05) want = Math.max(want, WHEELIE.nitro * boost * (C.nitroLift ?? 1) * (1 - 0.68 * sst(0.5, 0.82, fast)) * (nitroT > 0.75 && fast > 0.7 ? 0 : 1));
    want *= up; if (popT > 0 && gas > 0.4) want = Math.max(want, popA); if (brake > 0.2 || !rear || !C.frontLift) want = 0; want *= (1 - sst(0.25, 0.45, Math.abs(s.roll))) * (1 - clamp(s.rub)) * (1 - 0.5 * sst(0.15, 0.5, flat));
    const want1 = want * DEG, soon = a + Math.max(0, s.pv) * 0.1;          // (soon: where it will have swung to by the time it stops)
    if (!w.up || deg < 1.5) held = false; if (!w.up) { if (want1 > a + 0.02 && want > 1.5 && rear) { w.up = front < 0.5 && a > 0.03; if (!w.up) return turn(clamp((want1 - soon) * 9, 0, 1.9 * quick)); } else return null; }
    // ---- the front is up
    if (!rear) { away += dt; if (away > 0.12) drop(); return null; } away = 0; if (front > 0 && a < 0.09 && want1 < a + 0.03) { drop(); return null; }
    if (o.fine && gas > 0.03) { if (deg > 6 && gas < 0.86) held = true; } else if (!o.fine) held = false; tiring = held ? tiring + dt : 0; stuck = held && Math.abs(vf) < 1.6 && tiring > 1 ? stuck + dt : 0;          // (stuck: it leans on something, and is going nowhere. That is not a wheelie)
    const tired = own ? 1 - 0.55 * L.tire * sst(1.1, 2.4, since) : 0.35, foot = GAS(deg / Math.max(1, up)) * tired * (1 - 0.4 * sst(0.85, 1.05, fast)) * (gas > 0.05 ? clamp(gas * 1.1) : 0);
    let v = foot - SINK(deg) * (gas > 0.5 ? 1 : L.sink); if (deg > 40) v = Math.min(v, -0.12); if (want1 > a) v = Math.max(v, Math.min(1.9 * quick, (want1 - soon) * 9));
    if (held && o.fine) { const to = DEPTH(gas) * Math.min(1.1, up) * (1 - 0.24 * sst(0.84, 1.06, fast)) * (1 - 0.16 * L.tire * sst(3, 11, tiring) - (deg < WHEELIE.zone[0] - 2 ? 0.55 * L.tire * sst(9, 22, tiring) : 0)) * (1 - sst(0.5, 1.3, stuck)) + Math.sin(tiring * 2.3) * 1.1 * L.tire; v = clamp((to * DEG - soon) * 3.4, -SINK(deg) - 0.35, 0.95); }          // (it follows your finger, a little behind it. It sags a bit in the end: give it more. Low down, where nothing balances, it comes down by itself after a while)
    if (boost > 0.05 && brake < 0.2) { const n = deg > WHEELIE.nitro * 0.8 ? NITRO(deg) * (deg > 48 ? L.tip : 1) * (flat > 0.3 ? 0 : 1) : v; v += (Math.max(v, n) - v) * boost; }          // (from low down at speed it only hops)
    if (brake > 0.1) v = Math.min(v, -0.6 - 1.7 * brake * clamp(0.35 + a * 1.6));
    if (s.pitch > 66 * DEG && flat > 0.1) v = Math.min(v, -0.2);
    s.w += (o.steer * 0.42 * clamp(vf / 4) - s.w) * ease(3, dt);
    // ---- the last of it: the bumper scrapes, and over it goes
    w.scrape += ((deg > WHEELIE.scrape ? 1 : 0) - w.scrape) * ease(14, dt); if (deg > WHEELIE.scrape) on.scrape?.(dt, clamp((deg - WHEELIE.scrape) / 15), vf);
    w.x = clamp(deg < 40 ? (deg - 40) / 28 : (deg - 40) / 25, -1, 1); w.red = deg > WHEELIE.scrape ? 3 : Math.max(0, w.red - dt); w.top = Math.max(w.top, deg); s.wheelie = clamp(deg / 40);
    if (!w.k && deg > WHEELIE.counts) { w.k = 'wheelie'; w.t = 0; w.top = deg; w.red = 0; } else if (w.k) { w.t += dt; if (!said && w.t > 0.4) { said = true; on.balance?.('wheelie'); } if (deg < WHEELIE.counts - 4) done('down'); }
    if (deg > WHEELIE.over) { said = said || !!w.k; done('over'); w.up = false; w.scrape = 0; on.tip(); return null; }
    return turn(v);
  }
  // it goes to that speed quickly, and never all at once
  const turn = (v) => (v - s.pv) * (T.truck.liftSmooth ?? 9);
  function drop() { held = false; if (w.k) done('down'); w.up = false; w.scrape = 0; s.wheelie = 0; w.red = Math.max(0, w.red - 1 / 120); }
  return { w, step, reset, drop,
    // off the ground altogether: that is a jump now, not a wheelie
    off(dt) { if (w.up && (away += dt) > 0.12) drop(); },
    // a pop-up or a lip, hit with a stab of gas at the right moment: a kick up to this height
    pop(deg) { popT = 0.6; popA = deg; low = false; since = 0; own = true; } };
}
