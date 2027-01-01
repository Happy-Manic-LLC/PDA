// Go-kart test: the tornado. When it comes, where it goes, how strong it is, and what the wind does to everything in its way.
//
// One storm is about four minutes, in four stages (S.stage) with parts to them (S.phase); how long each lasts is T.storm.times:
//   build   building (the sky goes, ragged cloud streams in), wall (a block of cloud drops and turns), gust (a clear gap opens behind it, and a straight
//           wind hits the ground near you: the first damage, and the warning), funnel (it comes down, with dust already going round under it)
//   down    organize (thin, getting stronger), mature (as strong and as wide as it gets)
//   rope    decay (it thins, leans over and breaks). One time in five another one is coming down by then (S.next), and takes over from it
//   clear   the sky clears (30 s)
// S is all of that as numbers; stormview.js draws it, stormsound.js plays it, probe.js
// is the soda barrel you put in its way. Strength is one number, S.force: 3.4 is an EF3, nearly half way to an EF4.
// Nothing here breaks anything itself: houses, cars, trees, fences and cans each do that in their own files, as they do for the
// truck and the tank. The wind has a name of its own when it does (gale), so that you get no points for what it wrecks.
import * as W from './world.js';
import { R as SKY } from './weather.js';
import { game } from './store.js';
import { C as DAM, P as POND } from './pond.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, rnd = (k = 1) => (Math.random() * 2 - 1) * k, any = (l) => l[(Math.random() * l.length) | 0], wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// for each strength: how far from the middle things are destroyed (metres: 10 m across at an EF0, 40 at an EF5; as far again beyond that it is only shingles, windows, leaning fences and
// branches), how far out the wind has hold of you, how hard it blows here (metres a second in the game), and what the printout says (mph)
export const RADIUS = [5, 7, 10, 13, 16, 20], WIND = [10, 15, 21, 28, 35, 42], BLOW = [9, 12, 16, 21, 27, 33],
  // how wide the funnel you see is, from the middle, at the ground and up under the cloud: a rope, a thin cone, a cone, a stovepipe, a wedge, a bigger wedge
  BASE = [0.7, 1.4, 3.2, 8.4, 17.5, 26.6], CROWN = [2.1, 5.3, 11.2, 11.6, 22.4, 32.2], 
  // (the SHOWCASE look, T.storm.showcase: a cone you can take in at one look, however strong it is. An EF5 is 1.3 times as wide at the ground as an EF3, and what it destroys is as wide as ever)
  BASE2 = [0.9, 1.9, 4.6, 7.8, 9.0, 10.1], CROWN2 = [3.2, 6.6, 11.5, 15, 17.5, 20], MPH = [[65, 85], [86, 110], [111, 135], [136, 165], [166, 200], [201, 262]];
const at = (list, f) => { const i = clamp(Math.floor(f), 0, 5), n = Math.min(5, i + 1); return lerp(list[i], list[n], clamp(f - i)); };

// ---------------------------------------------------------------- the places it can be in
// edge = where it can touch down, by = what it likes to pass through, probe = where the barrel may be waiting. The proving grounds are their own place, a long way off
export function regions() {
  const G = W.GROUNDS, X = G.AT.x;
  return {
    home: { name: 'home', x0: -380, x1: 203, z0: -455, z1: 165, siren: [20, 7, 60], edge: [[-300, 40], [-210, 140], [-60, 158], [110, 158], [205, 100], [205, -20], [150, -150], [-110, -230], [-320, -120], [60, -460]],
      by: [[0, -85], [-8, -190], [-190, -84], [-110, -90], [280, -385], [30, -330], [-60, -48], [70, -52]],
      // (the neighborhood: in at one of these and out at the other. Across the streets, or over a corner; never along the middle of it, so that most of it is still there afterwards)
      town: { x0: -150, x1: 148, z0: 5, z1: 150 }, cuts: [[[-128, 158], [-84, -34]], [[-60, 158], [-104, -34]], [[-36, 160], [-14, -40]], [[34, 160], [68, -40]], [[104, 158], [70, -36]], [[72, 158], [122, -30]], [[-176, 84], [-92, -36]], [[-178, 60], [-70, 156]], [[176, 60], [88, 156]], [[170, 96], [100, -38]]],
      // (open country, and across the county road and the service road: at least two of these every time, so there is a road to keep up with it on)
      open: [[-300, 118], [-205, 62], [186, 82], [186, 44], [186, -40], [128, -95], [150, -200], [-262, -62], [-190, -300], [-300, -240], [-70, 150], [100, 152], [-225, 8]],
      probe: [[155.4, 62, 'AT THE END OF THE STREET'], [-152, 50, 'AT THE FAR END OF THE STREET'], [139.6, 128, 'AT THE END OF THE SECOND STREET'], [-156, 126, 'WHERE THE SECOND STREET GIVES UP'], [-291, 108, 'BEHIND THE RED BARN'], [104, 150.4, 'IN THE LOT WITH THE CONTAINERS'], [-20, -178, 'IN THE QUARRY']] },
    grounds: { name: 'grounds', x0: X - G.HX, x1: X + G.HX, z0: -G.HZ, z1: G.HZ, siren: [X - 96, 8, 60], edge: [[X - 140, -100], [X - 140, 20], [X + 140, -100], [X + 140, 90], [X, -112], [X + 20, 112]],
      by: [[X - 96, 60], [X, 0], [X + 124, -20], [X + 120, 20], [X - 90, -76], [X + 20, 60], [X - 30, -40]],
      probe: [[X - 96, 84, 'BY THE GAS STATION'], [X + 146, -34, 'BEHIND THE BARN'], [X + 121, 66, 'IN THE JUNKYARD'], [X - 40, 95, 'AT THE END OF THE ROAD']] },
  };
}

export function createStorm({ T, d, fx, houses, junk, props, timber, boards, dam, rollers, targets, land, flatten, as, phone, on }) {
  const place = regions(), hits = [];
  // who did it, when nobody did. It is asked for a position and a speed like any driver
  const gale = { gale: true, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, w: 0, speed: 0, big: false, tank: false, air: false, wheel: [], mud: 0, pv: 0, rv: 0, hv: 0, surf: 0, rearSurf: 0, ox: 0, oy: 0, oz: 0 };
  const S = { stage: 'calm', t: 0, build: 75, life: 150, ropes: 13, low: 15, foot: 0, many: 0, peak: 2, force: 0, ef: -1, r: 5, R: 10, v: 0, x: 0, y: 0, z: 0, head: 0, speed: 0, region: place.home, phase: 'calm', org: 20, starts: [60, 85, 100], wall: 0, slot: 0, slotW: 0.5, slotA: 0, inA: 0, inflow: 0, hook: 0, wrap: 0, blast: 0, front: null, short: 0, r0: 0.7, r1: 5, o0: 0.7, o1: 5, mood: null, next: null, again: false, twin: false, turn: 0, dark: 0, gust: 0, rain: 0, hail: 0, cloud: 0, fun: 0, thin: 0, way: [], trail: [], top: 0, near: 1e9, dirX: 1, dirZ: 0, wet: 0, dust: 0, white: 0, picked: 0, storms: 0, hold: null, hunt: false, forced: -1, seed: [0, 0, 0, 0] };
  // the same as it looks, sounds and blows: a thunderstorm of the weather's (weather.js) has its own dark sky, gusts and hail, and the more of the two is what there is. Never both of them
  const M = Object.create(S, { stage: { get: () => (S.stage === 'calm' && (SKY.dark > 0.02 || SKY.hail > 0.02 || SKY.boom > 0) ? 'thunder' : S.stage) }, dark: { get: () => Math.max(S.dark, SKY.dark) }, gust: { get: () => Math.max(S.gust, SKY.gust) }, hail: { get: () => Math.max(S.hail, SKY.hail) } });
  let driven = 0, since = 1e9, due = 0, frame = 0, falls = 0, lofted = 0, wasEf = -1, close3 = 0, survived = false, thrownAt = -99, clock = 0, nextRain = 0; const tint = { r: 0.36, g: 0.27, b: 0.18 };
  const schedule = () => { due = T.storm.every * 60 * lerp(0.73, 1.36, Math.random()); }; schedule();
  const regionOf = (o) => (W.inGrounds(o.x, o.z) ? place.grounds : place.home), inside = (R, x, z, m = 0) => x > R.x0 + m && x < R.x1 - m && z > R.z0 + m && z < R.z1 - m;

  // ---------------------------------------------------------------- how strong this one gets
  function roll() { if (S.forced >= 0) return S.forced; if (T.storm.strength >= 0) return Math.round(T.storm.strength); const q = Math.random(); return q < 0.05 ? 5 : q < 0.05 + 1 / 6 ? 4 : 1 + ((Math.random() * 3) | 0); }
  // (real: how wide the realistic one would be here. The probe and the anchors go by that, whichever of the two you are looking at)
  S.girth = (h) => girth(h); S.real = (h = 0) => lerp(S.o0, S.o1, Math.pow(clamp(h / 92), 1.12)); S.straight = (x, z) => straight(x, z);
  // (t = seconds since it touched down)
  const shape = (t) => { const m = Math.max(1, S.life - S.org); return (0.06 + 0.46 * sst(0, S.org, t) + 0.48 * sst(S.org * 0.8, S.org + m * 0.28, t)) * (1 - 0.6 * sst(S.org + m * 0.84, S.org + m * 1.02, t)) * (0.95 + 0.05 * Math.sin(t * 0.23 + S.seed[0])); };
  // how wide the funnel is (what you see of it) this far up
  const girth = (h = 0) => lerp(S.r0, S.r1, Math.pow(clamp(h / 92), 1.12));

  // ---------------------------------------------------------------- where it goes
  // is this in the neighborhood, and does a straight line from here to there go through it? (Once a storm is what it gets)
  const inTownAt = (x, z, m = 0) => { const K = S.region.town; return !!K && x > K.x0 + m && x < K.x1 - m && z > K.z0 + m && z < K.z1 - m; }, through = (x0, z0, [x1, z1]) => { for (let i = 1; i <= 12; i++) if (inTownAt(lerp(x0, x1, i / 12), lerp(z0, z1, i / 12), 14)) return true; return false; };
  // It heads for one place after another and never quite straight: it weaves, dawdles, hurries, and turns when it gets there.
  function route() {
    const R = S.region, far = R.edge.filter((p) => Math.hypot(p[0] - d.x, p[1] - d.z) > (R === place.home ? 130 : 90)), e = any(far.length ? far : R.edge); S.x = e[0] + rnd(12); S.z = e[1] + rnd(12); S.y = W.heightAt(S.x, S.z); S.seed = [0, 1, 2, 3].map(() => Math.random() * 6.28);
    const mixed = (l) => l.slice().sort(() => Math.random() - 0.5), by = R.open ? [...mixed(R.open).slice(0, 2), ...mixed(R.by).slice(0, 3)] : mixed(R.by).slice(0, 5), a = Math.random() * 6.28, mine = [clamp(d.x + Math.cos(a) * 45, R.x0 + 20, R.x1 - 20), clamp(d.z + Math.sin(a) * 45, R.z0 + 20, R.z1 - 20)];
    // (it goes by somewhere near you, more often than not; the rest in the order it comes to them)
    // (once across a part of the neighborhood, most times: the part you are in, if you are in it)
    const K = R.town, inTown = K && d.x > K.x0 && d.x < K.x1 && d.z > K.z0 && d.z < K.z1; let cut = null; if (R.cuts && (inTown || Math.random() < 0.88)) { const l = mixed(R.cuts), off = (c) => { const [p, q] = c, ux = q[0] - p[0], uz = q[1] - p[1], t = clamp(((d.x - p[0]) * ux + (d.z - p[1]) * uz) / (ux * ux + uz * uz)); return Math.abs(Math.hypot(d.x - p[0] - ux * t, d.z - p[1] - uz * t) - 34); }; cut = inTown ? l.slice(0, 5).sort((p, q) => off(p) - off(q))[0] : l[0]; }
    // (it has two minutes: it starts where it can get there in one of them, and goes there first)
    const toCut = (px, pz) => Math.min(Math.hypot(cut[0][0] - px, cut[0][1] - pz), Math.hypot(cut[1][0] - px, cut[1][1] - pz)); if (cut) { const ok = (far.length ? far : R.edge).filter((p) => toCut(...p) < 230), q = ok.length ? any(ok) : R.edge.slice().sort((p, o) => toCut(...p) - toCut(...o))[0]; S.x = q[0] + rnd(12); S.z = q[1] + rnd(12); S.y = W.heightAt(S.x, S.z); }
    const l = cut ? [cut, ...(inTown || Math.random() < 0.35 ? [] : [mine]), ...by.slice(0, 2)] : Math.random() < 0.8 ? [mine, ...by.slice(0, 4)] : by, near = (p) => (p[0].length ? 0.4 * Math.min(Math.hypot(p[0][0] - x, p[0][1] - z), Math.hypot(p[1][0] - x, p[1][1] - z)) : Math.hypot(p[0] - x, p[1] - z)); let x = S.x, z = S.z; S.way = [];
    while (l.length) { l.sort((p, q) => near(p) - near(q)); if (!S.way.length && cut) { const i = l.indexOf(cut); if (i > 0 && Math.hypot(l[0][0] - x, l[0][1] - z) + toCut(...l[0]) > 260) l.unshift(l.splice(i, 1)[0]); } else if (S.way.length === 1 && l.includes(cut)) l.unshift(l.splice(l.indexOf(cut), 1)[0]); const p = l.shift(); if (cut && !p[0].length && p !== mine && through(x, z, p)) continue; if (p[0].length) { const turn = Math.hypot(p[1][0] - x, p[1][1] - z) < Math.hypot(p[0][0] - x, p[0][1] - z), a = p[turn ? 1 : 0], b = p[turn ? 0 : 1]; S.way.push(a.slice(), b.slice()); [x, z] = b; } else { S.way.push(p); [x, z] = p; } }
    S.head = Math.atan2(S.way[0][0] - S.x, S.way[0][1] - S.z); S.trail = [];
  }
  const steer = { t: 0 };
  function advance(o, dt, live) {
    const q = S.seed; o.t += dt; let to = o.way[0]; if (live && S.hunt) to = [d.x, d.z]; else if (!to) { const pick = () => any(S.region.open && Math.random() < 0.6 ? S.region.open : S.region.by); to = pick(); if (S.region.town) for (let i = 0; i < 14 && (through(o.x, o.z, to) || Math.hypot(to[0] - o.x, to[1] - o.z) < 40); i++) to = pick(); o.way.push(to); }
    if (Math.hypot(to[0] - o.x, to[1] - o.z) < 14 && !(live && S.hunt)) o.way.shift();
    if (live) moods(o, dt); const q1 = live && S.mood ? S.mood.kind : '';
    const weave = (0.55 * Math.sin(o.t * 0.21 + q[1]) + 0.35 * Math.sin(o.t * 0.53 + q[2])) * (live && S.hunt ? 0.25 : 1), want = Math.atan2(to[0] - o.x, to[1] - o.z) + weave; o.head += clamp(wrap(want - o.head), -1, 1) * Math.min(1, dt * (q1 === 'turn' ? 2.6 : q1 === 'dash' ? 1.7 : 0.75));
    o.speed = T.storm.travel * (1 + 0.3 * Math.sin(o.t * 0.13 + q[3]) + 0.18 * Math.sin(o.t * 0.37 + q[0])); if (q1 === 'dash') o.speed = Math.max(o.speed, Math.min(14, T.storm.travel * 2.1)); else if (q1 === 'stall') o.speed *= 0.1; if (live) o.speed = S.speed + clamp(o.speed - S.speed, -7 * dt, 7 * dt);          // (the truck does 16.5 flat out on the grass and the kart 14.7 on a road: it can always be caught)
    o.x += Math.sin(o.head) * o.speed * dt; o.z += Math.cos(o.head) * o.speed * dt;
  }
  // it does not keep to its road: every so often it turns hard, comes straight at you for a few seconds, or stops over something and thinks about it
  let moody = 14; function moods(o, dt) {
    if (S.mood) { S.mood.t -= dt; if (S.mood.kind === 'dash') { S.mood.to[0] = d.x; S.mood.to[1] = d.z; } if (S.mood.t <= 0) { const i = S.way.indexOf(S.mood.to); if (i >= 0) S.way.splice(i, 1); if (S.mood.kind === 'dash' && inTownAt(o.x, o.z)) while (S.way.length > 1 && inTownAt(...S.way[0], -45)) S.way.shift(); S.mood = null; } return; }
    if (S.hunt || !T.storm.moods || S.stage !== 'down' || S.t < S.org * 0.6 || S.t > S.life - 6 || (moody -= dt) > 0) return; moody = 8 + Math.random() * 9; mood(Math.random() < 0.36 && !inTownAt(o.x, o.z, -20) ? 'turn' : Math.random() < 0.55 && S.near < 280 ? 'dash' : 'stall', o);
  }
  function mood(kind, o = S) { const a = o.head + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 0.9), R = S.region, to = kind === 'turn' ? [clamp(o.x + Math.sin(a) * 75, R.x0 + 12, R.x1 - 12), clamp(o.z + Math.cos(a) * 75, R.z0 + 12, R.z1 - 12)] : kind === 'dash' ? [d.x, d.z] : null; S.mood = { kind, to, t: kind === 'turn' ? 7 : kind === 'dash' ? 4 + Math.random() * 2.5 : 4 + Math.random() * 4 }; if (to) S.way.unshift(to); }
  // where it will be, for the map in the panel
  function forecast() { const o = { t: steer.t, x: S.x, z: S.z, head: S.head, way: S.way.slice(), speed: 0 }, out = [[o.x, o.z]], left = S.stage === 'down' ? S.life - S.t : S.stage === 'build' ? S.life : 0; if (S.mood?.kind === 'stall') o.x += 0.01; for (let t = 0; t < left; t += 0.5) { advance(o, 0.5, false); if ((t * 2) % 4 === 0) out.push([o.x, o.z]); } return out; }

  // ---------------------------------------------------------------- the wind at a place: round it, in towards it, along with it, and up
  const wind = { x: 0, z: 0, up: 0, s: 0, r: 0 };
  function blowing(x, z, o = wind) {
    const dx = x - S.x, dz = z - S.z, r = Math.hypot(dx, dz) || 0.01, core = S.R * 0.5, k = r < core ? r / core : Math.pow(core / r, 1.15) * clamp((S.R * 3.4 - r) / S.R), v = S.v * k, ux = dx / r, uz = dz / r, pull = r < core * 0.5 ? 0.1 : 0.45;
    o.r = r; o.s = v; o.x = (uz - ux * pull) * v + Math.sin(S.head) * S.speed * k * 0.5; o.z = (-ux - uz * pull) * v + Math.cos(S.head) * S.speed * k * 0.5; o.up = S.v * 0.75 * Math.exp(-((r / (S.R * 0.62)) ** 2)); return o;
  }

  // ---------------------------------------------------------------- the stages
  // (at = that far into it: a thunderstorm has filled the sky in already)
  function begin({ peak = null, region = null, at = 0 } = {}) {
    if (S.stage !== 'calm') return false; S.region = region || regionOf(d); S.peak = peak ?? roll(); S.stage = 'build'; S.t = at; const Q = T.storm.times; S.starts = [Q.building, Q.building + Q.wall, Q.building + Q.wall + Q.gust]; S.build = S.starts[2] + Q.funnel; S.org = Q.organize; S.life = Q.organize + Q.mature * lerp(0.8, 1.2, Math.random()); S.ropes = Q.decay; S.foot = S.many = 0; tidy(); S.force = 0; S.ef = wasEf = -1; S.hold = null; S.white = 0; S.picked = 0; S.storms++; survived = false; close3 = 0; steer.t = 0; nextRain = 0; route(); { const a = Math.atan2(S.x - d.x, S.z - d.z), side = Math.random() < 0.5 ? -1 : 1; S.slotA = a - side * 1.1; S.sideA = side; S.inA = a + side * 1.75; } on.begin?.(S); return true;
  }
  const tidy = () => { was = ''; Object.assign(S, { phase: 'building', wall: 0, slot: 0, slotW: 0.5, inflow: 0, hook: 0, wrap: 0, blast: 0, front: null, mood: null, next: null, again: false, twin: false, r0: 0.7, r1: 5, o0: 0.7, o1: 5, speed: 0, short: (S.peak <= 1 && Math.random() < 0.55) ? 1 : 0 }); };
  function touchdown() { if (S.stage === 'calm') begin(); if (S.stage !== 'build') return; S.top = 0; S.stage = 'down'; S.t = 0; S.dark = S.cloud = 1; S.foot = 0; S.fun = Math.max(S.fun, 0.86); S.phase = 'organize'; S.wall = S.slot = S.inflow = S.hook = 1; S.front = null; S.blast = 0; moody = 6 + Math.random() * 8; S.trail = [[S.x, S.z]]; on.down?.(S); }
  function end() { S.stage = 'rope'; S.phase = 'decay'; S.t = 0; S.mood = null; thin0 = [S.r0, S.r1]; if (S.again || (!S.twin && Math.random() < T.storm.second)) another(); on.rope?.(S); }
  // ---- another one: a new wall cloud somewhere near, while the first is going. It touches down as that one lifts, and from then on it is the tornado
  let thin0 = [1, 5]; function another() {
    const R = S.region; let best = null, m = -1e9; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, l = 95 + Math.random() * 75, x = S.x + Math.sin(a) * l, z = S.z + Math.cos(a) * l; if (!inside(R, x, z, 25)) continue; const q = Math.hypot(x - d.x, z - d.z), v = -Math.abs(q - 150) - (q < 85 ? 200 : 0) + Math.random() * 20; if (v > m) { m = v; best = [x, z]; } } if (!best) return;
    S.again = false; S.next = { stage: 'build', t: 0, x: best[0], z: best[1], y: W.heightAt(...best), head: Math.random() * 6.28, dirX: 0, dirZ: 1, speed: 0, r: RADIUS[0], R: WIND[0], r0: 0.7, r1: 6, fun: 0, thin: 0, force: 0, foot: 0, wall: 0, many: 0, wrap: 0, cloud: 1, rain: S.rain, hail: 0, ropes: S.ropes }; on.another?.(S.next, S);
  }
  function takeover() { const N = S.next, peak = clamp(Math.min(S.peak, roll()), 1, 5); on.passed?.(S); Object.assign(S, { stage: 'down', phase: 'organize', t: 0, x: N.x, y: N.y, z: N.z, head: N.head, speed: 0, peak: S.forced >= 0 ? S.forced : peak, life: S.org + Math.max(20, T.storm.times.mature * 0.7), force: 0, ef: -1, fun: Math.max(0.86, N.fun), thin: 0, foot: 0, wall: 1, slot: 1, slotW: 0.5, r0: N.r0, r1: N.r1, o0: N.r0, o1: N.r1, next: null, twin: true, short: 0, top: 0, trail: [[N.x, N.z]], many: 0, wrap: 0 }); S.turn++; wasEf = -1; survived = false; close3 = 0; steer.t = 0; S.seed = S.seed.map(() => Math.random() * 6.28); S.way = [[clamp(d.x, S.region.x0 + 20, S.region.x1 - 20), clamp(d.z, S.region.z0 + 20, S.region.z1 - 20)]]; S.slotA = Math.atan2(S.x - d.x, S.z - d.z) + 1.1; S.near = Math.hypot(d.x - S.x, d.z - S.z); on.down?.(S); }
  // called off: a new run, or somebody has had enough
  function reset() { if (S.stage !== 'calm') since = 0; Object.assign(S, { stage: 'calm', t: 0, force: 0, ef: -1, dark: 0, gust: 0, rain: 0, hail: 0, cloud: 0, fun: 0, thin: 0, foot: 0, many: 0, near: 1e9, wet: 0, v: 0, hold: null, white: 0, picked: 0 }); tidy(); S.phase = 'calm'; wasEf = -1; for (const c of junk.list) { c.carry = null; c.fly = false; } props.calm(); on.over?.(true); }

  function update(dt, live) {
    clock += dt; frame++; const go = S.stage, dq = dt * SKY.fast;          // (dq: its own clock. Ten times as quick while the weather is being hurried)
    if (go === 'calm') { S.wet = Math.max(0, S.wet - dt / 70); since += dt; if (live && d.speed > 0.6) driven += dt; if (live && T.storm.on && !game.truck && driven > Math.max(240, due) && since > 360) { begin(); driven = 0; schedule(); } return; }
    S.t += dq;
    if (go === 'build') {
      const t = S.t, b = S.build, [a1, a2, a3] = S.starts, lf = Math.max(0.1, b - a3), h0 = a1 * 0.62; S.phase = t < a1 ? 'building' : t < a2 ? 'wall' : t < a3 ? 'gust' : 'funnel'; if (S.phase !== was) { was = S.phase; on.phase?.(was, S); if (was === 'gust') blow(); }
      S.dark = sst(0, a1 * 0.5, t); S.gust = 0.75 * sst(a1 * 0.05, a1 * 0.66, t); S.rain = 0.85 * sst(a1 * 0.4, a1 * 0.62, t) * (1 - 0.35 * sst(a1, a2, t)); S.hail = sst(h0, h0 + 3, t) * (1 - sst(h0 + 17, h0 + 21, t)); S.cloud = sst(a1 * 0.2, a1 * 0.9, t); S.inflow = sst(a1 * 0.3, a1 * 0.75, t); S.hook = sst(a1 * 0.3, a2, t);
      S.wall = sst(a1, a1 + (a2 - a1) * 0.75, t); S.slot = sst(a2 - 1, a2 + (a3 - a2) * 0.35, t); S.slotW = 0.5; S.fun = 0.9 * sst(a3, b + 0.5, t); S.foot = sst(a3 + lf * 0.22, a3 + lf * 0.6, t); S.r1 = lerp(4, 7, sst(a3, b, t)); S.r0 = 0.7; gusting(dt); S.wet = Math.min(1, S.wet + dq * S.rain / 30); if (t >= b) touchdown();
    } else if (go === 'down') {
      const u = S.t / S.life; S.phase = S.t < S.org ? 'organize' : 'mature'; S.force = clamp((S.peak + 0.62) * shape(S.t), 0, 5.99); S.gust = 1; S.rain += (0.55 - S.rain) * Math.min(1, dq * 0.2); S.hail = Math.max(0, S.hail - dq * 0.3); { const to = S.short && S.force < 1.9 ? 0.86 + 0.03 * Math.sin(S.t * 0.7) : 1; S.fun += clamp(to - S.fun, -0.12 * dt, 0.5 * dt); } S.many = sst(3.9, 4.5, S.force); S.wrap = sst(4, 4.7, S.force); S.slotW = lerp(0.5, 0.75, u); S.inflow = 1 - 0.4 * u; S.thin = 0.4 * sst(0.93, 1.02, u); { const w = T.storm.funnel, k = Math.min(1, dq * 1.2); const sc = T.storm.showcase; S.r0 += (at(sc ? BASE2 : BASE, S.force) * w - S.r0) * k; S.r1 += (at(sc ? CROWN2 : CROWN, S.force) * w - S.r1) * k; S.o0 += (at(BASE, S.force) * w - S.o0) * k; S.o1 += (at(CROWN, S.force) * w - S.o1) * k; } let n = Math.floor(S.force); if (n < wasEf && S.force > wasEf - 0.15) n = wasEf;
      if (n !== wasEf) { on.rated?.(n, wasEf, S); wasEf = n; } S.ef = n; if (u >= 1) end();
    } else if (go === 'rope') { const u = S.t / S.ropes; S.force = Math.max(0, S.force - dq * 0.3); S.thin = Math.max(S.thin, sst(0, 0.4, u)); S.many = 0; S.wrap = 0; S.fun = 1; S.slotW = lerp(0.75, 2.6, sst(0, 0.6, u)); S.inflow = 0.6 * (1 - u); S.wall = 1 - sst(0.45, 1, u); S.r0 = lerp(thin0[0], 0.8, sst(0, 0.45, u)); S.r1 = lerp(thin0[1], 3, sst(0.05, 0.6, u)); S.o0 = S.r0; S.o1 = S.r1;
      if (S.next) { const N = S.next; N.t += dt; N.wall = sst(0.04, 0.4, u); N.foot = sst(0.6, 0.82, u); N.fun = 0.9 * sst(0.45, 1.02, u); N.r1 = lerp(4, 7, u); N.rain = S.rain; if (u >= 1) return takeover(); }
      S.gust = lerp(1, 0.6, u); S.rain = Math.max(0.2, S.rain - dq * 0.03); if (u >= 1) { S.stage = 'clear'; S.t = 0; S.ef = -1; S.force = 0; S.v = 0; since = 0; on.lifted?.(S); } }
    else { const u = S.t / 30; S.dark = 1 - sst(0, 1, u); S.gust = 0.6 * (1 - sst(0, 0.7, u)); S.rain = Math.max(0, S.rain - dq * 0.03); S.cloud = Math.max(0, S.cloud - dq / 14); S.phase = 'clear'; S.slot = S.cloud; S.slotW = 2.6; S.inflow = S.hook = 0; S.wall = 0; S.fun = S.thin = S.many = 0; if (u >= 1) { S.stage = S.phase = 'calm'; S.t = 0; S.dark = S.gust = S.rain = S.cloud = 0; since = 0; props.calm(); on.over?.(false); return; } }
    // where it is
    if (S.stage === 'down' || S.stage === 'rope') { advance2(dt); S.r = at(RADIUS, S.force) * T.storm.wide * (S.stage === 'rope' ? 0.6 : 1); S.R = at(WIND, S.force) * T.storm.funnel * (S.stage === 'rope' ? 0.6 : 1); if (S.ef > S.top) S.top = S.ef; S.v = at(BLOW, S.force) * (S.stage === 'rope' ? 1 - S.t / S.ropes : 1); }
    else if (S.stage === 'build') { S.y += (W.heightAt(S.x, S.z) - S.y) * Math.min(1, dt); S.r = RADIUS[0] * T.storm.wide; S.R = WIND[0] * T.storm.funnel; S.v = 0; S.top = 0; }
    S.near = Math.hypot(d.x - S.x, d.z - S.z); S.dirX = Math.sin(S.head); S.dirZ = Math.cos(S.head);
    Object.assign(gale, { x: S.x, y: S.y, z: S.z, vx: S.dirX * S.speed, vz: S.dirZ * S.speed, speed: S.speed, yaw: S.head });
    if (S.stage === 'down' && S.v > 0) as(gale, () => wreckage(dt)); colours(dt); carried(dt); rainCaps(dt); alongside(dt, live);
  }
  function advance2(dt) { const o = { t: steer.t, x: S.x, z: S.z, head: S.head, way: S.way, speed: S.speed }; advance(o, dt, true); steer.t = o.t; const R = S.region; S.x = clamp(o.x, R.x0 + 4, R.name === 'home' && o.z < -260 ? 440 : R.x1 - 4); S.z = clamp(o.z, R.z0 + 4, R.z1 - 4); S.head = o.head; S.speed = o.speed; const h = W.heightAt(S.x, S.z); S.y += (h - S.y) * Math.min(1, dt * 1.6); const l = S.trail[S.trail.length - 1]; if (!l || Math.hypot(l[0] - S.x, l[1] - S.z) > 5) { S.trail.push([S.x, S.z]); } }

  // ---------------------------------------------------------------- the gust: a straight wind out of the back of the storm, before there is any funnel. It comes over the ground
  // from the storm's side, across where you are and on past, as a front with sixty metres of wind behind it
  let was = '', due2 = 0; const LONG = 60, SIDE = 70;
  function blow(x = d.x, z = d.z) { const a = Math.atan2(x - S.x, z - S.z) + rnd(0.25), R = S.region; S.slotA = Math.atan2(S.x - d.x, S.z - d.z) - (S.sideA || 1) * 1.1; S.front = { x: clamp(x + rnd(14), R.x0 + 30, R.x1 - 30), z: clamp(z + rnd(14), R.z0 + 30, R.z1 - 30), dx: Math.sin(a), dz: Math.cos(a), t: 0, T: Math.max(4, S.starts[2] - S.starts[1]), at: -80, k: 0, broke: 0 }; due2 = 0; on.gust?.(S.front, S); }
  function straight(x, z) { const F = S.front; if (!F) return 0; const l = (x - F.x) * F.dx + (z - F.z) * F.dz, q = Math.abs((x - F.x) * F.dz - (z - F.z) * F.dx); return F.k * sst(F.at + 6, F.at - 6, l) * sst(F.at - LONG - 25, F.at - LONG + 10, l) * sst(SIDE, SIDE * 0.6, q); }
  function gusting(dt) {
    const F = S.front; if (!F) { S.blast = 0; return; } F.t += dt; const u = F.t / F.T; F.k = sst(0, 0.08, u) * (1 - sst(0.72, 1, u)); F.at = -80 + 24 * Math.min(F.t, F.T * 0.8); S.blast = straight(d.x, d.z); if (u >= 1) { S.front = null; S.blast = 0; return; } as(gale, () => gustwork(dt, F));
  }
  // what it does: loose things go along with it, fences lean over and some of them go (the other fences are breakables.js), the trees bend (main.js) and drop leaves
  function gustwork(dt, F) {
    const vx = F.dx * 13, vz = F.dz * 13; Object.assign(gale, { vx, vz, speed: 13 });
    for (const o of props.list) {
      if (o.gone || o.flat) continue; if (Math.abs(o.p.x - F.x) > 150 || Math.abs(o.p.z - F.z) > 150) continue; const w = straight(o.p.x, o.p.z), K = o.K; if (w < 0.1) { if (o.swayed && K.brk) props.sway(o, 0); continue; } if (K.rider && o.on) continue;
      if (K.hold && !o.awake) { if (K.brk) props.sway(o, w * (0.2 + 0.08 * Math.sin(clock * 11 + o.p.x * 0.7 + o.p.z))); if (o.kind !== 'stone' && F.broke < 26 && chance(0.13 * w, dt)) { F.broke++; props.tear(o, F.dx, F.dz, 7, 0.5); } continue; }
      if (o.kind === 'stone' || o.kind === 'tyres') continue; if (!o.awake) { if (!chance(1.6 * w, dt)) continue; props.wake(o, vx * 0.45, 2.6 + Math.random() * 1.5, vz * 0.45); o.aloft = 0.7; }
      const k = clamp(3 / Math.sqrt(K.m), 0.3, 2.2) * dt * w; o.v.x += (vx - o.v.x) * k; o.v.z += (vz - o.v.z) * k; o.still = 0; if (o.aloft > 0) { o.aloft -= dt; o.v.y += 9 * dt; }
    }
    due2 += dt * (phone ? 5 : 12); while (due2 >= 1) { due2--; const t = timber.trees[(Math.random() * timber.trees.length) | 0]; if (!t || t.down || Math.hypot(t.x - d.x, t.z - d.z) > 90 || straight(t.x, t.z) < 0.3) continue; fx.leaves(t.x, W.heightAt(t.x, t.z) + 3.4 * t.s, t.z, vx, vz, 6); if (Math.random() < 0.3) on.branch?.(t.x, t.z); }
  }

  // ---------------------------------------------------------------- what it does to things
  const chance = (rate, dt) => Math.random() < 1 - Math.exp(-rate * dt), MOVING = phone ? 14 : 34, CARRY = phone ? 3 : 5;
  function wreckage(dt) {
    const R = S.r, R2 = R * 2, ef = S.ef, w = wind, here = S.near < 170; falls = Math.max(0, falls - dt * 3); lofted = 0;
    const strength = (r) => ef - (r > R * 0.78 ? 1 : 0);
    // ---- the small things: cans, gnomes, chairs, mailboxes, fences
    for (const o of props.list) {
      if (o.gone || o.flat) continue; const dx = o.p.x - S.x, dz = o.p.z - S.z; if (Math.abs(dx) > R2 || Math.abs(dz) > R2) { if (o.swayed) props.sway(o, 0); continue; } const r = Math.hypot(dx, dz), edge = r > R, e = edge ? (ef >= 3 || ef >= 1 && r < R * 1.5 ? 0 : -1) : strength(r), K = o.K; if (K.rider && o.on) continue; if (r > R2) continue;
      blowing(o.p.x, o.p.z); const l = Math.hypot(w.x, w.z) || 1, nx = w.x / l, nz = w.z / l;
      if (K.hold && !o.awake) { if (e >= 1 && chance(1.5 + e * 0.6, dt)) { props.tear(o, nx, nz, w.s * 0.55, 0.5); continue; } if (K.brk && edge && ef >= 1 && !o.lean && chance(0.5 * (2.1 - r / R), dt)) { o.lean = (Math.sin(o.sp.yaw) * nx + Math.cos(o.sp.yaw) * nz > 0 ? 1 : -1) * (0.1 + Math.random() * 0.3) * (2.2 - r / R); props.sway(o, 0); } if (K.brk && here) props.sway(o, Math.sin(clock * 9 + o.p.x * 0.7 + o.p.z) * 0.13 * clamp(w.s / 8)); continue; }
      if (e < (o.kind === 'mailbox' ? 1 : o.kind === 'stone' ? 3 : o.kind === 'tyres' ? 4 : 0)) continue;
      if (!o.awake) { if (!chance(edge ? 0.45 : 1.3, dt) || edge && !here) continue; if (lofted >= MOVING || !here && Math.random() < 0.6) { props.take(o); S.picked++; continue; } o.aloft = (1.6 + Math.random() * 2.6) * (edge ? 0.5 : 1); if (o.kind === 'can' || o.kind === 'mailbox') props.tear(o, nx, nz, Math.min(9, w.s * 0.5), 0.6); else props.wake(o, nx * w.s * 0.3, 2.5, nz * w.s * 0.3); }
      if (o.awake) { lofted++; o.gust = clock; const k = clamp(3 / Math.sqrt(K.m), 0.3, 2.2) * dt; o.v.x += (w.x * 1.1 - o.v.x) * k; o.v.z += (w.z * 1.1 - o.v.z) * k; o.still = 0; if (o.aloft > 0) { o.aloft -= dt; if (o.p.y < S.y + 16) o.v.y += (13 + w.up * clamp(8 / K.m, 0.15, 1)) * dt; } else if ((o.aloft -= dt) < -5) o.aloft = Math.random() < 0.4 ? 2 : -4; }
    }
    // ---- what has come off cars already
    for (const o of junk.bits.list) { if (o.fade > 0) continue; const r = Math.hypot(o.p.x - S.x, o.p.z - S.z); if (r > R) continue; blowing(o.p.x, o.p.z); o.rest = false; o.lie = 0; o.drawn = false; o.v.x += (w.x - o.v.x) * 1.6 * dt; o.v.z += (w.z - o.v.z) * 1.6 * dt; if (o.p.y < S.y + 14 && Math.sin(clock * 0.7 + o.i) > -0.2) o.v.y += (9.8 + w.up) * dt; if (o.sp !== undefined) o.sp = Math.min(13, Math.hypot(o.v.x, o.v.z)); }
    // ---- signs, bushes, swings
    if (ef >= 1) for (const o of boards.list) if (!o.st) { const r = Math.hypot(o.x - S.x, o.z - S.z); if (r < R && strength(r) >= 1 && chance(1.2, dt)) { blowing(o.x, o.z); const l = Math.hypot(w.x, w.z) || 1; boards.blast(o.x - w.x / l, o.z - w.z / l, 1.8, w.x / l, w.z / l); } }
    if (ef >= 2) for (const o of W.softs) if (!o.flat) { const r = Math.hypot(o.x - S.x, o.z - S.z); if (r < R && strength(r) >= (o.kind === 'bush' ? 3 : 2) && chance(0.9, dt)) { blowing(o.x, o.z); if (here) flatten(o, w.x * 0.4, w.z * 0.4); else o.flat = true; } }
    if (ef >= 0 && here) { const l = W.L.line; if (l && Math.hypot(l.x0 - S.x, l.z - S.z) < R) props.laundry.drop(); }
    // ---- trees. (At an EF0 it is only the leaves and a branch here and there)
    { const N = timber.trees.length, step = phone ? 5 : 3; for (let i = frame % step; i < N; i += step) { const t = timber.trees[i]; if (t.down) continue; const dx = t.x - S.x, dz = t.z - S.z; if (Math.abs(dx) > R2 || Math.abs(dz) > R2) continue; const r = Math.hypot(dx, dz); if (r > R2) continue; const e = r > R ? 0 : strength(r);
      // (at the edges they are left leaning, away from the middle of it)
      if (r > R * 0.85 && r < R * 1.7 && ef >= 1 && !t.tilt && chance(0.4 * step, dt)) timber.tilt(t, dx / r, dz / r, (0.1 + Math.random() * 0.22) * clamp(1.9 - r / R, 0.3, 1)); if (e < 1) { if (here && chance(0.25 * step, dt)) { blowing(t.x, t.z); fx.leaves(t.x, W.heightAt(t.x, t.z) + 3.4 * t.s, t.z, w.x, w.z, 5); if (Math.random() < 0.25) on.branch?.(t.x, t.z); } continue; }
      if (e >= 1 && !t.bare && chance(0.3 * step, dt)) { timber.strip(t); if (here) { blowing(t.x, t.z); fx.leaves(t.x, W.heightAt(t.x, t.z) + 3.6 * t.s, t.z, w.x, w.z, phone ? 6 : 16); } }
      if (t.big ? e < 2 : e < 2 && t.s > 0.95) continue; if (t.shed && e < 3) continue; if (!chance((e < 2 ? 0.35 : 0.5 + e * 0.35) * step, dt)) continue; if (falls > 6) continue; falls++; blowing(t.x, t.z); const l = Math.hypot(w.x, w.z) || 1; timber.blow(t, w.x / l, w.z / l, !here || falls > 3.5); if (here) fx.leaves(t.x, W.heightAt(t.x, t.z) + 4 * t.s, t.z, w.x * 0.7, w.z * 0.7, phone ? 6 : 14); } }
    // ---- houses: shingles, then the roof, then the walls, then all of it
    for (const o of houses.list) { const dx = Math.max(o.x0 - S.x, 0, S.x - o.x1), dz = Math.max(o.z0 - S.z, 0, S.z - o.z1), r = Math.hypot(dx, dz); if (r > R2 * 1.05) continue; const n = houses.tear(o, gale, r > R ? (ef >= 1 ? 1 : 0) : strength(r), blowing, S, dt); if (n) { S.white = Math.min(1, S.white + n * (here ? 0.004 : 0.002)); S.picked += n; } }
    // ---- cars
    let up = 0; for (const c of junk.list) if (c.carry) up++;
    for (const c of junk.list) {
      if (c.z < -9000 || c.carry || c.fly) continue; const r = Math.hypot(c.x - S.x, c.z - S.z); if (r > R2) continue; if (r > R) { if (ef >= 2 && c.stage < 1 && !c.drive && chance(0.1, dt)) { blowing(c.x, c.z); junk.wreck(c, 1, { x: c.x - w.x * 0.1, z: c.z - w.z * 0.1, vx: w.x, vz: w.z }, gale, 'car'); } continue; } const e = strength(r), big = c.S.big; if (e < 1) continue; blowing(c.x, c.z); const l = Math.hypot(w.x, w.z) || 1;
      if (c.stage < 1 && chance(e > 1 ? 2 : 0.35, dt)) junk.wreck(c, 1, { x: c.x - w.x / l * 1.5, z: c.z - w.z / l * 1.5, vx: w.x, vz: w.z }, gale, 'car');
      // it rocks, and slides
      const slide = (big ? (e >= 3 ? 0.55 : e === 2 ? 0.3 : 0.1) : e >= 2 ? 0.9 : 0.55); c.awake = true; c.by = gale; c.gust = clock; c.vx += w.x * slide * dt; c.vz += w.z * slide * dt; if (chance(2.4, dt)) { c.tipV += rnd(big ? 0.7 : 1.3); c.w = clamp(c.w + rnd(0.5), -2, 2); }
      if (c.drive) { c.vx += w.x * 0.3; c.vz += w.z * 0.3; continue; }
      const cool = clock - (c.blown || -99);
      if (c.S.rv && e >= 2 && c.stage < 2 && chance(0.9, dt)) junk.burst(c, Math.random() < 0.5 ? 1 : -1, {}, gale);
      if (e >= (big ? 4 : 3) && cool > 9 && up < CARRY && r < R * 0.85 && chance(0.8, dt)) { up++; c.blown = clock; S.picked += 3; c.carry = { t: 0, T: lerp(2.4, 5.2, Math.random()) * (big ? 0.8 : 1), a: Math.atan2(c.x - S.x, c.z - S.z), r, top: lerp(9, big ? 14 : 24, Math.random()) * (e > 4 ? 1.3 : 1), hop: c.hop || 0, sp: rnd(1) > 0 ? 1 : -1, spin: lerp(1.2, 3.4, Math.random()) }; on.lift?.(c); }
      else if (cool > 5 && (big ? e === 3 : e >= 2) && chance(big ? 0.3 : 0.6, dt)) { c.blown = clock; junk.roll(c, big ? 3.4 : 4.4 + Math.random() * 2, Math.sign(w.x * c.c - w.z * c.s) || 1, gale); c.vx += w.x * 0.25; c.vz += w.z * 0.25; }
    }
    // ---- the dam, the ball and the barrel, and what stands about on the proving grounds
    if (ef >= 2 && POND.stage) { if (Math.hypot(DAM.x - S.x, DAM.z - S.z) < R + 2 && chance(0.7, dt)) dam.smash(null); }
    if (ef >= 2) for (const o of rollers.list) { const r = Math.hypot(o.p.x - S.x, o.p.z - S.z); if (r < R) { blowing(o.p.x, o.p.z); o.awake = true; o.v.x += w.x * 0.7 * dt; o.v.z += w.z * 0.7 * dt; } }
    const G = targets(); if (S.region === place.grounds) { if (ef >= 1 && chance(2, dt)) { const a = Math.random() * 6.28, x = S.x + Math.cos(a) * R * 0.7, z = S.z + Math.sin(a) * R * 0.7; blowing(x, z); land.tear(x, z, 3, w.x * 0.5, w.z * 0.5); } if (G && ef >= 2) for (const o of G.O) { if (!o.up || o.kind === 'bunker' || ((o.kind === 'leg' || o.kind === 'tower') && ef < 5)) continue; const r = Math.hypot(o.x - S.x, o.z - S.z); if (r < R && strength(r) >= (o.kind === 'barn' ? 3 : 2) && chance(0.5, dt)) { blowing(o.x, o.z); const l = Math.hypot(w.x, w.z) || 1; o.hurt({ how: 'near', x: o.x - w.x / l * 2, y: (o.y || 0) + 1, z: o.z - w.z / l * 2, nx: w.x / l, nz: w.z / l }); } } }
  }
  // ---- cars that are up in it: round and round, higher, and then let go
  function carried(dt) {
    for (const c of junk.list) {
      const q = c.carry; if (!q || Array.isArray(q)) continue; q.t += dt; c.gust = clock; const k = clamp(q.t / q.T), e = k * k * (3 - 2 * k), big = c.S.big; q.a += (1.3 + S.v * 0.045) * dt * (big ? 0.8 : 1); const r = lerp(q.r, Math.max(S.R * 0.34 + q.top * 0.3, girth(c.hop || 0) + (big ? 5 : 3)), clamp(q.t * 0.8)), x = S.x + Math.sin(q.a) * r, z = S.z + Math.cos(q.a) * r, hop = lerp(q.hop, q.top, e) + Math.sin(q.t * 3) * 0.6 * e;
      const g0 = W.heightAt(c.x, c.z), g1 = W.heightAt(x, z); c.hopLag = (c.hopLag || 0) + (g0 - g1); c.hopLag *= Math.exp(-1.5 * dt); junk.fly(c, x, z, Math.max(0.05, hop + clamp(c.hopLag, -5, 20)), c.yaw + q.spin * 0.6 * dt, c.flip + q.sp * q.spin * dt);
      if (q.t < q.T && (S.stage === 'down' || S.stage === 'rope')) continue;
      c.carry = null; c.hopLag = 0; const a = q.a + Math.PI / 2 * 0.8, sp = (8 + S.v * 0.45) * (big ? 0.75 : 1); let vx = Math.sin(a) * sp, vz = Math.cos(a) * sp; const R = S.region, T1 = 1.2 + Math.sqrt(Math.max(1, c.hop) * 2 / 13), tx = c.x + vx * T1, tz = c.z + vz * T1; if (!inside(R, tx, tz, 12)) { const mx = clamp(tx, R.x0 + 20, R.x1 - 20), mz = clamp(tz, R.z0 + 20, R.z1 - 20); vx = (mx - c.x) / T1; vz = (mz - c.z) / T1; }
      junk.throwOut(c, vx, 3 + Math.random() * 3, vz, T1, gale);
    }
  }
  // ---- what the dust at its foot is made of
  const DUST = { 0: [0.33, 0.29, 0.17], 1: [0.44, 0.31, 0.19], 2: [0.28, 0.2, 0.13], 3: [0.45, 0.42, 0.38], 4: [0.36, 0.34, 0.32], 5: [0.5, 0.56, 0.56], 6: [0.42, 0.3, 0.18], 7: [0.4, 0.3, 0.12], 8: [0.55, 0.62, 0.63], 9: [0.5, 0.45, 0.37], 10: [0.48, 0.44, 0.38], 11: [0.4, 0.29, 0.17] };
  function colours(dt) { const s = W.surfAt(S.x, S.z), c = S.region === place.home && W.wet(S.x, S.z) > 0.1 ? DUST[8] : DUST[s] || DUST[1], k = Math.min(1, dt * 0.8), w = clamp(S.white) * 0.55; S.white = Math.max(0, S.white - dt * 0.3); tint.r += (lerp(c[0], 0.72, w) - tint.r) * k; tint.g += (lerp(c[1], 0.69, w) - tint.g) * k; tint.b += (lerp(c[2], 0.63, w) - tint.b) * k; }

  // ---------------------------------------------------------------- you
  // The wind on whatever you drive: it is pushed along and slowed down. (Before the driving each frame.) The tank only feels an EF5
  function shove(o, dt) {
    if (S.front && S.stage === 'build') { const w = straight(o.x, o.z); if (w < 0.05 || o.tank) return 0; const s = (o.big ? 1.1 : 2.4) * w; o.vx += S.front.dx * s * dt; o.vz += S.front.dz * s * dt; o.w += rnd(1.2) * w * (o.big ? 0.2 : 1) * dt; return w * 12; }
    if (S.hold || S.v <= 0 || S.stage !== 'down') return 0; const P = T.storm, tank = !!o.tank, big = !!o.big, r = Math.hypot(o.x - S.x, o.z - S.z), reach = S.R * 3.4; if (r > reach) return 0; const w = blowing(o.x, o.z); let k = tank ? P.pullTank * clamp((S.force - 4.4) * 1.6) * (r < S.R ? 1 : 0.2) : big ? P.pullTruck : P.pullKart; if (k <= 0) return 0;
    const s = tank ? 0.2 : big ? 0.42 : 1; { const q = clamp(1 - (r - S.R * 0.7) / (S.R * 2.7)), g = S.v * 0.34 * q * q * (r > S.R * 0.3 ? 1 : 0); w.x += (S.x - o.x) / r * g; w.z += (S.z - o.z) / r * g; }          // (in toward it, and more the nearer you are)
    o.vx += w.x * s * k * dt; o.vz += w.z * s * k * dt; const slow = Math.min(0.5, clamp(w.s / 22) * (tank ? 0.5 : big ? 0.45 : 0.8) * k) * dt; o.vx -= o.vx * slow; o.vz -= o.vz * slow; const drift = (tank ? 0.07 : big ? 0.09 : 0.17) * k; o.x += w.x * drift * dt; o.z += w.z * drift * dt; o.w += (tank ? 0.5 * clamp(w.s / 25) : rnd(1.5) * clamp(w.s / 14) * (big ? 0.35 : 1)) * k * dt; return w.s;
  }
  // can it pick this up, right now?
  const lifts = (o) => S.stage === 'down' && !S.hold && !o.tank && clock - thrownAt > 9 && S.force >= (o.big ? 4 : 2) && S.near < S.R * (o.big ? 0.4 : 0.46) && (o.big ? T.storm.pullTruck : T.storm.pullKart) > 0;
  function grab() { S.hold = { t: 0, T: d.big ? 3.6 : 4.4, a: Math.atan2(d.x - S.x, d.z - S.z), r: Math.max(5, S.near), y0: d.y, yaw: d.yaw, top: (d.big ? 13 : 17) + S.force * 1.6, out: null, eye: null }; on.grabbed?.(S); }
  // somewhere to come down: open, level, not on a roof, and not in its way
  function spotNear() {
    const R = S.region, sideX = Math.cos(S.head), sideZ = -Math.sin(S.head); let best = null, m = -1e9;
    for (let i = 0; i < 90; i++) { const a = Math.random() * 6.283, l = S.R + 14 + Math.random() * 45, x = S.x + Math.sin(a) * l, z = S.z + Math.cos(a) * l; if (!inside(R, x, z, 14)) continue; const h = W.heightAt(x, z), s = W.surfAt(x, z); if (s === 8 || s === 5) continue; let ok = !W.collide(x, z, d.big ? 3.4 : 2.4, hits).length; for (const [u, v] of [[2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]]) if (Math.abs(W.heightAt(x + u, z + v) - h) > 0.8) ok = false; if (!ok || houses.list.some((o) => x > o.x0 - 3 && x < o.x1 + 3 && z > o.z0 - 3 && z < o.z1 + 3) || (W.wet?.(x, z) || 0) > 0.1) continue;
      const v = Math.abs(Math.sin(a) * sideX + Math.cos(a) * sideZ) * 20 - Math.max(0, Math.sin(a) * S.dirX + Math.cos(a) * S.dirZ) * 12 + (s === 4 || s === 3 ? 6 : 0) + Math.random() * 6; if (v > m) { m = v; best = { x, z, y: h }; } }
    return best;
  }
  // while it has you. Round and up, then out in an arc onto your wheels. true = the driving is not to be done this time
  function ride(dt, land) {
    const q = S.hold; if (!q) return false; q.t += dt; const x0 = d.x, y0 = d.y, z0 = d.z, big = d.big;
    if (!q.out) {
      const k = clamp(q.t / q.T), e = k * k * (3 - 2 * k); q.a += (1.5 + 1.1 * e) * clamp(26 / Math.max(1, girth(d.y - S.y)), 0.5, 1) * dt; const r = lerp(q.r, Math.max(S.R * 0.3 + 7, girth(d.y - S.y) + 6), clamp(q.t * 0.7)); d.x = S.x + Math.sin(q.a) * r; d.z = S.z + Math.cos(q.a) * r; const g = W.heightAt(d.x, d.z); d.y = lerp(q.y0, Math.max(g, S.y) + q.top, e) + Math.sin(q.t * 2.6) * 0.5 * e; d.y = Math.max(d.y, g + 0.3);
      d.yaw += (1.2 + 3.2 * e) * dt; d.pitch = Math.sin(q.t * 2.1) * 0.55 * e; d.roll = Math.sin(q.t * 1.7 + 1) * 0.75 * e;
      if (q.t >= q.T || S.stage !== 'down') { const to = spotNear() || (() => { const p = W.startOf(d.z, d.x); return { x: p.x, z: p.z, y: W.heightAt(p.x, p.z) }; })(), l = Math.hypot(to.x - d.x, to.z - d.z), G = 13, T1 = clamp(l / 24, 1.5, 3.2); q.out = { ...to, t: 0, T: T1, x0: d.x, y0: d.y, z0: d.z, vy: (to.y - d.y + 0.5 * G * T1 * T1) / T1, G, p0: d.pitch, r0: d.roll, w0: d.yaw, yaw: Math.atan2(to.x - d.x, to.z - d.z) }; q.out.turn = wrap(q.out.yaw - d.yaw) + 6.283; on.thrown?.(q.out); }
    } else {
      const o = q.out; o.t += dt; const k = clamp(o.t / o.T); d.x = lerp(o.x0, o.x, k); d.z = lerp(o.z0, o.z, k); d.y = o.y0 + o.vy * o.t - 0.5 * o.G * o.t * o.t; d.y = Math.max(d.y, W.heightAt(d.x, d.z) + 0.05); d.yaw = o.w0 + o.turn * sst(0, 0.85, k); d.pitch = o.p0 * (1 - sst(0, 0.8, k)); d.roll = o.r0 * (1 - sst(0, 0.8, k));
      if (k >= 1) { S.hold = null; thrownAt = clock; land({ x: o.x, z: o.z, yaw: o.yaw, speed: 7 }); return true; }
    }
    const i = 1 / Math.max(dt, 1e-3); d.vx = (d.x - x0) * i; d.vy = (d.y - y0) * i; d.vz = (d.z - z0) * i; d.speed = Math.min(30, Math.hypot(d.vx, d.vz)); d.vf = d.speed; d.vl = 0; d.air = true; d.airTime = 0.01; if (big) for (const w of d.wheel) { w.hit = false; w.car = null; } return true;
  }
  // did you stand next to a bad one, and get away?
  function alongside(dt, live) { if (S.stage !== 'down' || survived || !live) return; if (S.ef >= 3 && S.near < S.R + 12) close3 += dt; else if (close3 > 2.5 && S.near > S.R + 26 && !S.hold) { survived = true; on.survived?.(S); } if (close3 > 2.5 && S.ef < 3 && !S.hold) { survived = true; on.survived?.(S); } }

  // ---------------------------------------------------------------- after it lifts: twenty seconds of bottle caps, over the way it came
  let falling = [];
  function startRain() { const n = phone ? 34 : 60, l = S.trail; falling = []; if (!l.length) return; const mine = l.filter((p) => Math.hypot(p[0] - d.x, p[1] - d.z) < 130), last = l.slice(-14); for (let i = 0; i < n; i++) { const p = any(mine.length && i % 3 ? mine : last), a = Math.random() * 6.28, q = 3 + Math.random() * 16, x = p[0] + Math.cos(a) * q, z = p[1] + Math.sin(a) * q; if (W.collide(x, z, 0.8, hits).length) continue; falling.push({ x, z, t: i / n * 20 }); } nextRain = 0; }
  function rainCaps(dt) { if (!falling.length) return; nextRain += dt; while (falling.length && falling[0].t < nextRain) { const p = falling.shift(); on.cap?.(p.x, W.heightAt(p.x, p.z) + 26 + Math.random() * 8, p.z); } }

  return {
    get now() { return clock; }, S, M, gale, tint, place, begin, touchdown, end, reset, update, blowing, forecast, girth, straight, mood, another() { S.again = true; if (S.stage === 'down') end(); else if (S.stage === 'rope' && !S.next && S.t < S.ropes * 0.3) another(); }, shove, lifts, grab, ride, startRain, spotNear,
    get on() { return S.stage !== 'calm'; }, get alive() { return S.stage === 'down'; }, get driven() { return driven; }, get due() { return due; }, set driven(v) { driven = v; }, get falling() { return falling.length; },
    // for the panel: this strong, from now on (null = let it decide). While it is down it goes there at once
    strength(n) { S.forced = n ?? -1; if (n === null) return; S.peak = n; if (S.stage === 'down') { S.short = 0; const m = S.life - S.org; if (S.t < S.org + m * 0.28 || S.t > S.org + m * 0.8) S.t = S.org + m * 0.4; } },
    across: (ef) => RADIUS[clamp(ef, 0, 5)] * 2 * T.storm.wide,          // (how wide a strip one of these leaves)
    mph: () => { const [a, b] = MPH[clamp(S.ef, 0, 5)]; return Math.round(lerp(a, b, clamp(S.force - S.ef))); },
    clear() { falling = []; }, gone() { return S.stage === 'rope' || S.stage === 'clear' || S.stage === 'calm'; },
  };
}
