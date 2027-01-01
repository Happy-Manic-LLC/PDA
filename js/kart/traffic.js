// Go-kart test: the people who live here, trying to get home. A few cars and a school bus drive round the streets of hood.js:
// on the right, slowly, one at a time through each corner. They brake for whatever is in the way and lean on the horn; a
// monster truck coming at them makes them back up. Each one is a car of junk.js with somebody at the wheel (c.drive): the
// kart bounces off it, the truck turns it into one of the others. Dented, it goes on slower, a door flapping and the horn stuck;
// crushed, it stands there with its blinkers on. It stays where it died, and another like it (its twin: hood.js has two of
// each) turns up out of sight. The ones far behind you are put down again up ahead, out in the haze.
// The bus and the RV go right round the county road instead, and two of the others go out along the top half of it and back in down our street.
import { CROSS, HW, S1, N2, Z1, Z2, S2 as FAR, COUNTY, wide } from './streets.js';
import { road } from './roads.js';

const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// (the lanes: in our streets the middle of each is three and a half metres off the line, out on the county road two. EDGE = behind the line you stop at)
const MID = [Z1, Z2], SIDE = 3.5, SIDE2 = 3.5, EDGE = [S1 + 3, N2 - 3], OUT = 1.95;
// a corner is [which cross street, which of the two streets]. From one to the next there is one lane each way
const goes = ([i, j]) => { const o = []; if (i > 0) o.push([i - 1, j]); if (i < CROSS.length - 1) o.push([i + 1, j]); o.push([i, 1 - j]); return o; };
const same = (a, b) => a[0] === b[0] && a[1] === b[1], id = (n) => n[0] * 2 + n[1];
// the lane from corner a to corner b: where it starts and where it ends, clear of the corners themselves
function lane(a, b) {
  if (a[1] === b[1]) { const s = Math.sign(b[0] - a[0]), z = MID[a[1]] + s * SIDE; return [[CROSS[a[0]] + s * (HW + 2.6), z], [CROSS[b[0]] - s * (HW + 2.6), z]]; }
  const s = b[1] > a[1] ? 1 : -1, x = CROSS[a[0]] - s * SIDE2; return s > 0 ? [[x, EDGE[0]], [x, EDGE[1]]] : [[x, EDGE[1]], [x, EDGE[0]]];
}
const straight = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); };
// round the corner: a curve from the end of one lane to the start of the next
function round(p, d0, q, d1) { let c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (Math.abs(d0[0] * d1[0] + d0[1] * d1[1]) < 0.5) c = d0[0] ? [q[0], p[1]] : [p[0], q[1]]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) * 1.12, n = Math.max(2, Math.round(l)); return Array.from({ length: n }, (_, k) => { const t = k / n, u = 1 - t; return [p[0] * u * u + 2 * c[0] * u * t + q[0] * t * t, p[1] * u * u + 2 * c[1] * u * t + q[1] * t * t]; }); }
const dir = (l) => { const x = l[1][0] - l[0][0], z = l[1][1] - l[0][1], m = Math.hypot(x, z); return [x / m, z / m]; };

// the long ways round: one step a metre, on the right, both ways about. x = the corners of our street it goes through
const circuit = (l, cross) => {
  const even = (p) => { const o = [p[0]]; let left = 1; for (let i = 0; i < p.length; i++) { let a = p[i]; const b = p[(i + 1) % p.length]; let m = Math.hypot(b[0] - a[0], b[1] - a[1]); while (m >= left) { a = [a[0] + (b[0] - a[0]) * left / m, a[1] + (b[1] - a[1]) * left / m]; o.push(a); m -= left; left = 1; } left -= m; } return o; };
  let c = even(l); for (let q = 0; q < 14; q++) c = c.map((p, i) => { const a = c[(i + c.length - 1) % c.length], b = c[(i + 1) % c.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  return [c, [...c].reverse()].map((w) => { const p = even(w.map((q, i) => { const a = w[(i + w.length - 1) % w.length], b = w[(i + 1) % w.length], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const o = Math.abs(q[0]) < 175 && Math.abs(q[1] - Z1) < 5 ? OUT + (SIDE - OUT) * (wide(q[0]) - COUNTY) / (HW - COUNTY) : OUT; return [q[0] - (b[1] - a[1]) / m * o, q[1] + (b[0] - a[0]) / m * o]; })); return { p, x: cross ? CROSS.map((x, i) => { let k = 0, m = 1e9; p.forEach((q, j) => { const e = Math.hypot(q[0] - x, q[1] - MID[0]); if (e < m) { m = e; k = j; } }); return { n: i * 2, k: (k - 12 + p.length) % p.length }; }) : [] }; });
};
const go = (...names) => names.flatMap((n) => (n[0] === '-' ? [...road[n.slice(1)].p].reverse() : road[n].p).map((q) => [q.x, q.z])), bend = (l, x, z) => l.filter((q) => Math.hypot(q[0] - x, q[1] - z) > 9);
const ROUND = circuit([...go('north'), ...bend(go('top'), -203, Z1), ...bend(go('west'), -203, Z1), ...go('south', 'east')], false), HALF = circuit([...bend(go('north'), 194, Z1), ...go('top', '-mainW'), [-140, Z1], [140, Z1], ...bend(go('mainE'), 194, Z1)], true), WAYS = { 1: ROUND, 2: ROUND, 5: HALF, 7: HALF };

export function buildTraffic({ T, d, junk, phone, others, on }) {
  const cars = junk.list.filter((c) => c.spot.traffic), SLOTS = cars.length / 2, slots = Array.from({ length: SLOTS }, (_, k) => ({ now: cars[k], next: cars[k + SLOTS] })), took = new Array(CROSS.length * 2).fill(null), things = []; let clock = 0;
  const want = () => Math.min(SLOTS, Math.round(T.hood.traffic * (phone ? 0.67 : 1)));
  for (const c of cars) c.t = { on: false, pts: [], s: 0, v: 0, at: null, to: null, corner: [], off: 0, swing: 0, stuck: 0, horn: 0, back: 0, wreck: 0, bump: 0, daze: 0, slip: null, mood: 0.85 + R() * 0.3, long: WAYS[c.spot.slot], way: null, k: 0, wait: 0 };
  const pt = (t, s) => { const n = t.pts.length, k = clamp(s, 0, n - 1.001), i = k | 0, f = k - i, a = t.pts[i], b = t.pts[Math.min(n - 1, i + 1)]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  // the road goes on: pick where to go at the next corner (straight on, more often than not)
  function further(t) {
    if (t.way) { const { p, x } = t.way, n = p.length; for (let i = 0; i < 40; i++) { const k = (t.k + i) % n; for (const q of x) if (q.k === k) t.corner.push({ n: q.n, s0: t.pts.length, s1: t.pts.length + 25 }); t.pts.push(p[k]); } t.k = (t.k + 40) % n; return; }
    const from = t.at, here = t.to, ways = goes(here).filter((n) => !same(n, from)), on1 = ways.find((n) => n[0] - here[0] === here[0] - from[0] && n[1] - here[1] === here[1] - from[1]), next = on1 && R() < 0.5 ? on1 : ways[(R() * ways.length) | 0], a = lane(from, here), b = lane(here, next);
    const s0 = t.pts.length; t.pts.push(...round(a[1], dir(a), b[0], dir(b))); t.corner.push({ n: id(here), s0, s1: t.pts.length + 2 }); t.pts.push(...straight(b[0], b[1])); t.at = here; t.to = next;
  }
  const letGo = (c) => { for (let i = 0; i < took.length; i++) if (took[i] === c) took[i] = null; };
  // put one down on a lane, far enough off that nobody sees it arrive
  function put(c, near = 112, most = 150) {
    const t = c.t; letGo(c); if (t.long) {
      for (let q = 0; q < 30; q++) { const way = t.long[(R() * 2) | 0], n = way.p.length, k = (R() * n) | 0, p = way.p[(k + 6) % n], l = Math.hypot(p[0] - d.x, p[1] - d.z); if (l < near || l > most + 90 + q * 6 || junk.list.some((o) => o !== c && Math.hypot(o.x - p[0], o.z - p[1]) < 13)) continue; Object.assign(t, { on: true, pts: [], s: 6, v: 9, way, k, corner: [], off: 0, swing: 0, stuck: 0, back: 0, wreck: 0, bump: 0, daze: 0, slip: null }); further(t); further(t); junk.mend(c); c.drive = true; pose(c); return true; } return false;
    }
    for (let k = 0; k < 24; k++) {
      const a = [(R() * CROSS.length) | 0, (R() * 2) | 0], w = goes(a), b = w[(R() * w.length) | 0], l = lane(a, b), pts = straight(l[0], l[1]), s = 6 + R() * (pts.length - 16), p = pts[s | 0], q = Math.hypot(p[0] - d.x, p[1] - d.z); if (q < near || q > most + k * 8) continue; if (junk.list.some((o) => o !== c && Math.hypot(o.x - p[0], o.z - p[1]) < 13)) continue;
      Object.assign(t, { on: true, pts, s, v: 6, at: a, to: b, corner: [], off: 0, swing: 0, stuck: 0, back: 0, wreck: 0, bump: 0, daze: 0, slip: null }); further(t); junk.mend(c); c.drive = true; pose(c); return true;
    }
    return false;
  }
  function away(c) { letGo(c); c.t.on = false; c.t.wreck = c.t.daze = 0; c.drive = false; junk.mend(c); c.x = 0; c.z = -9999; c.awake = false; }
  function pose(c) {
    const t = c.t, a = pt(t, t.s + 1.4), b = pt(t, t.s - 1.4), yaw = Math.atan2(a[0] - b[0], a[1] - b[1]), p = pt(t, t.s), o = t.off, x = p[0] - Math.cos(yaw) * o, z = p[1] + Math.sin(yaw) * o, q = t.slip; c.vx = Math.sin(yaw) * t.v; c.vz = Math.cos(yaw) * t.v;
    junk.pose(c, x + (q ? q.x : 0), z + (q ? q.z : 0), yaw + (q ? q.a : 0) + clamp((t.swing - o) * 0.12, -0.3, 0.3) * Math.sign(t.v || 1) * -1, t.bump > 0 ? Math.sin(t.bump * 26) * t.bump * 0.09 : 0);
  }
  // what is in the way on the next bit of road: how far off, and what. off = how far to the right of the lane it means to be
  function ahead(c, off, far) {
    const t = c.t, w = c.S.HW + 0.2, nose = c.S.HL; let best = far, who = null; for (const o of things) {
      if (o.c === c || Math.abs(o.x - c.x) > far + 8 || Math.abs(o.z - c.z) > far + 8) continue;
      for (let s = nose; s < best + nose; s += 1.3) { const p = pt(t, t.s + s), q = pt(t, t.s + s + 1), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = p[0] - (q[1] - p[1]) / l * off - o.x, z = p[1] + (q[0] - p[0]) / l * off - o.z; if (x * x + z * z < (o.r + w) ** 2) { best = Math.max(0, s - nose); who = o; break; } }
    } return { gap: best, who };
  }
  const disc = (x, z, yaw, l, r, more) => { const s = Math.sin(yaw), k = Math.cos(yaw); for (const u of l) things.push({ x: x + s * u, z: z + k * u, r, ...more }); };
  function honk(c, secs) { const t = c.t; if (t.horn > clock) return; t.horn = clock + 1.6 + R() * 2.4; on.honk(c, secs); }

  // a truck is on its way through that corner: let it
  const truckAt = (n) => { const x = CROSS[n >> 1], z = MID[n & 1]; for (const o of others()) { if (!o.big || o.speed < 2.5) continue; const a = x - o.x, b = z - o.z, l = Math.hypot(a, b); if (l < 9 + o.speed * 1.5 && (l < 11 || (a * o.vx + b * o.vz) / (l * o.speed) > 0.8)) return true; } return false; };
  function drive(c, dt) {
    const t = c.t; while (t.pts.length - t.s < 45) further(t); while (t.s > 60) { t.pts.splice(0, 30); t.s -= 30; for (const k of t.corner) { k.s0 -= 30; k.s1 -= 30; } }
    // corners: slow down for them, and wait until nobody else is in there
    const open = t.way && (c.z < -34 || c.z > FAR + 2 || Math.abs(c.x) > 152); let to = T.hood.speed * t.mood * (open ? (c.spot.rv ? 1.25 : 1.6) : c.spot.bus ? 0.85 : c.spot.rv ? 0.62 : 1) * (c.stage ? 0.6 : 1), stop = 1e9; const turnAt = (s) => { const a = pt(t, s), b = pt(t, s + 2), e = pt(t, s + 4); return Math.abs(wrap(Math.atan2(e[0] - b[0], e[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1]))); }; if (Math.max(turnAt(t.s), turnAt(t.s + 4)) > 0.12) to = Math.min(to, 4.4);
    for (let i = t.corner.length; i--;) { const k = t.corner[i]; if (t.s - c.S.HL > k.s1) { if (took[k.n] === c) took[k.n] = null; t.corner.splice(i, 1); continue; } const g = k.s0 - t.s - c.S.HL; if (g < 9 && (!took[k.n] || took[k.n] === c)) took[k.n] = c; if (g > -0.5 && (took[k.n] !== c || truckAt(k.n))) stop = Math.min(stop, g); }
    const look = 7 + t.v * 1.9, A = ahead(c, t.off, look), mad = A.who && A.who.who; let why = null; if (A.gap < stop) { stop = A.gap - 1.6; why = A.who; }
    // the truck, coming this way: back up
    t.who = why; let run = false; for (const o of others()) if (o.big && !o.air) { const x = o.x - c.x, z = o.z - c.z, l = Math.hypot(x, z), f = (x * c.s + z * c.c) / (l || 1); if (l < (o.tank ? 24 : 17) && f > 0.75 && (o.vx * -x + o.vz * -z) / (l || 1) > 1.5) run = true; }
    if (run) { honk(c, 0.9); t.back = 1.1; } t.back -= dt; const min = t.pts.length && t.s > 5 ? -5.5 : 0;
    // (too close to it to get out round it: back a bit first)
    if (t.swing !== 0 && t.stuck > 4 && !(t.rev > 0)) { t.rev = 1.7; t.stuck = 2; if (++t.tries > 4) { t.tries = 0; t.swing = 0; } } t.rev = Math.max(0, (t.rev || 0) - dt);
    if (t.back > 0) { t.v += clamp(min - t.v, -11 * dt, 11 * dt); } else if (t.rev > 0) { t.v += clamp((min ? -2.4 : 0) - t.v, -5 * dt, 5 * dt); } else { const most = stop < 1e8 ? Math.sqrt(Math.max(0, 2 * 4.6 * Math.max(0, stop))) : to, v = Math.min(to, most); t.v += clamp(v - t.v, -13 * dt, 2.6 * dt); if (t.v < 0 && v >= 0) t.v = Math.min(v, t.v + 9 * dt); if (stop < 0.3 && t.v < 1.5) t.v = Math.max(0, t.v - 9 * dt); }
    // stood there: the horn, and after a bit of that, round it
    if (why?.who?.film) t.stuck = 0;          // (they are filming: it waits, and says nothing)
    if (Math.abs(t.v) < 0.4 && why) { t.stuck += dt; if (t.stuck > 0.9) honk(c, t.stuck > 5 ? 1.1 : 0.35); } else if (t.v > 1) t.stuck = Math.max(0, t.stuck - dt * 3); else if (why) t.stuck += dt;
    if (mad && A.gap < 5 && t.v > 3) honk(c, 0.5);
    if (t.swing === 0 && t.stuck > 3.2 && why && !(why.c && why.c.drive)) { for (const o of open ? [-3.3, 1.7, -4.6] : [3, -3.7, -6.6, 1.7]) if (ahead(c, o, 11).gap > 10) { t.swing = o; t.tries = 0; t.round = t.s + 13 + (why.c?.S.HL || 2); break; } }
    if (t.swing !== 0 && t.s > t.round && ahead(c, 0, 9).gap > 8) t.swing = 0; t.off += clamp(t.swing - t.off, -1, 1) * Math.min(1, Math.max(Math.abs(t.v), 0.7) * 0.75 * dt + 0);
    { const go = t.v * dt; t.s = Math.max(2, t.s + go); c.spin += go / c.S.wr; if (t.slip) { const k = Math.exp(-(Math.abs(t.v) * 0.3 + 0.1) * dt); t.slip.x *= k; t.slip.z *= k; t.slip.a *= k; if (Math.abs(t.slip.x) + Math.abs(t.slip.z) + Math.abs(t.slip.a) < 0.02) t.slip = null; } } t.bump = Math.max(0, t.bump - dt); pose(c);
  }
  // knocked off its line, but it still goes: find the road again and pull back onto it
  function rejoin(c) {
    const t = c.t; let best = 49, s = -1; for (let i = 2; i < t.pts.length - 6; i++) { const q = (t.pts[i][0] - c.x) ** 2 + (t.pts[i][1] - c.z) ** 2; if (q < best) { best = q; s = i; } } if (s < 0) return false;
    const { x, z, yaw } = c; Object.assign(t, { s, v: 0, off: 0, swing: 0, stuck: 0, slip: null, bump: 0 }); c.drive = true; c.awake = false; c.w = c.tipV = 0; pose(c); t.slip = { x: x - c.x, z: z - c.z, a: wrap(yaw - c.yaw) }; pose(c); return true;
  }
  // one step of everything: before the driving, so the driving finds them where they are
  function update(dt) {
    clock += dt; const n = want(), home = d.z > -70 && d.x < 230, out = d.z > -70 || Math.abs(d.x + 25) > 95 || d.z < -300, near = home || out; let k = 0;
    if (near) { things.length = 0; for (const o of others()) disc(o.x, o.z, o.yaw, o.tank ? [3.6, 1.2, -1.2, -3.6] : o.big ? [1.5, 0, -1.5] : [0.4, -0.4], o.tank ? 2.4 : o.big ? 1.75 : 0.65, { who: o }); for (const c of junk.list) if (Math.abs(c.x - d.x) < 175 && Math.abs(c.z - d.z) < 175) disc(c.x, c.z, c.yaw, c.S.big ? [3.2, 1.6, 0, -1.6, -3.2] : [1.3, 0, -1.3], c.S.big ? 1.15 : 0.95, { c }); for (const o of on.small?.() || []) things.push({ x: o.x, z: o.z, r: 0.4, who: o }); }
    const clear = (c) => { const l = Math.hypot(c.x - d.x, c.z - d.z); return !c.awake && !c.hop && l > 110 && (l > 220 || !on.seen(c.x, c.z, 220)) && on.road(c.x, c.z); };          // (a wreck on the road, far off, and you are looking somewhere else)
    const gone = (c) => Math.hypot(c.x - d.x, c.z - d.z) > 100 || (Math.hypot(c.x - d.x, c.z - d.z) > 38 && !on.seen(c.x, c.z));
    for (const o of slots) {
      const c = o.now, t = c.t; if (k++ >= n) { for (const q of [c, o.next]) if (q.t.on || q.z > -9000) away(q); continue; } if (!(t.long ? out : home)) continue; const lost = t.long ? 340 : 165, far = Math.hypot(c.x - d.x, c.z - d.z);
      { const q = o.next; if (q.z > -9000 && !q.drive && q.t.wreck > 0 && clear(q)) away(q); else if (t.wreck > 5 && !c.drive && clear(c)) { away(c); put(c); continue; } }
      if (c.drive) { drive(c, dt); if ((far > lost && (!t.long || (t.wait -= dt) < 0) && (t.wait = 2)) || (t.stuck > 14 && (far > 60 || !on.seen(c.x, c.z)))) put(c); } else if (t.daze > 0) { t.daze -= dt; if (c.stage > 1 || c.dead) { t.daze = 0; t.wreck = 0.01; letGo(c); } else if (t.daze <= 0) { if (c.hop || c.flip || Math.hypot(c.vx, c.vz) > 0.8) t.daze = 0.15; else if (!rejoin(c)) t.wreck = 0.01; } }
      // done for: its twin takes over, if that one is not lying about in plain sight itself
      else if (t.wreck > 0) { t.wreck += dt; const q = o.next; if (t.wreck > 5 && (q.z < -9000 || (t.wreck > 20 && gone(q))) && put(q)) { o.now = q; o.next = c; } } else if (!t.on) put(c);
    }
  }
  // and after it: did somebody hit one?
  function after() {
    for (const c of cars) {
      if (!c.drive) continue; if (c.stage !== c.t.stage) { const was = c.t.stage; c.t.stage = c.stage; if (c.stage > (was || 0)) c.t.news = true; } const t = c.t, news = t.news; t.news = false; const on1 = others().some((o) => o.big && o.wheel.some((q) => q.car === c)); if (!c.awake && !on1 && !news && !c.thru) continue;
      const p = pt(t, t.s), dv = Math.hypot(c.vx - c.s * t.v, c.vz - c.c * t.v), big = c.by?.big; void p;
      if (on1 || news || c.thru || dv > (big ? 0.9 : 2.6)) { c.drive = false; t.on = true; c.awake = true; if (c.stage > 1 || c.dead) { t.wreck = 0.01; letGo(c); } else t.daze = 0.45; if (news) on.wreck(c, c.by); continue; }
      // a knock: it rocks, it stops, it has something to say
      c.awake = false; c.w = 0; c.tipV = c.tip = 0; if (t.bump <= 0) { t.bump = 0.7; t.horn = 0; honk(c, 0.8); on.knock?.(c); } t.v *= 0.35; pose(c);
    }
  }
  function restore() { took.fill(null); let k = 0; const n = want(); slots.forEach((o, i) => { o.now = cars[i]; o.next = cars[i + SLOTS]; }); for (const c of cars) { c.t.on = false; c.t.wreck = c.t.daze = c.t.stage = 0; c.t.slip = null; c.drive = false; if (k++ < n) { if (!put(c, 45, 130)) away(c); } else away(c); } }
  return { cars, slots, update, after, restore, put, took, under: (x, z) => cars.some((c) => c.drive && Math.abs(x - c.x) < 3.2 && Math.abs(z - c.z) < 3.2) };
}
