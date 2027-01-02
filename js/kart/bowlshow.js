// Go-kart test: the stadium show of I MUST MONSTER TRUCK! Only your truck is on the floor. It comes out through smoke, then there are three rounds: WHEELIE (three
// tries, the best one counts), CRUSH (sixty seconds) and FREESTYLE (ninety, and worth as much as the other two together). Against a target, not against anybody.
// One meter says what the crowd thinks of it; when it has been WILD for a while, something happens. Every number and every line is in config/kart-show.json.
// PRACTICE is the same floor with the same crowd and no clock, and nothing is written down.
// A show is one entry in that file's list: what it is called and its three targets. Whatever a later season needs to know about one can go in there, and the
// end of every show comes out in one place: done(), with everything there is to know about how it went.
// (showfloor.js puts the cars there, showview.js is the meter on the screen and what the boards say, booth.js sells the tickets.)
import * as W from './world.js';
import { HIT, GAP } from './music.js';
import { TOWERS } from './openbowl.js';

const AT = W.ARENA.AT, E = Math.PI / 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), any = (l) => l?.[(Math.random() * l.length) | 0], R = Math.random, at = (x, z, yaw = E, speed = 0) => ({ x: x + AT.x, z: z + AT.z, yaw, speed });
// where each round starts, and where you are put down outside afterwards (in the grounds' own metres)
const START = { entrance: at(331.5, -14), wheelie: at(351, -16), crush: at(351, -16.5), freestyle: at(351, -16), practice: at(351, 37) }, OUTSIDE = at(263.5, 13.5), ROUNDS = ['wheelie', 'crush', 'freestyle'];
export const MEDALS = ['none', 'bronze', 'silver', 'gold'];

export function buildBowlShow({ cfg, d, run, ui, music, sound, arena, gigs, weather, floor, fireworks, flames, fx, combo, view, out, hooks }) {
  const C = cfg, K = C.crowd, s = { on: false, mode: null, phase: null, round: null, t: 0, left: 0, raw: {}, pts: {}, total: 0, tries: [], cur: null, meter: 0, level: 0, top: 0, fans: 0, chain: 0, chainT: 0, quiet: 0, still: 0, wildT: 0, wildCool: 0, wildN: 0, seen: {}, clock: 0, shots: 0, hold: null, busy: false, timing: {}, medal: null, note: null, near: new Map(), wall: 0, crashT: 0, was: 0 };
  // (kept in this game's own save: shows done, the best total, FANS, and how many of each medal. The shelf in the garage reads it: trophies.js)
  const book = () => { const b = (run.save.show ||= {}); b.n ||= 0; b.best ||= 0; b.fans ||= 0; b.got ||= { none: 0, bronze: 0, silver: 0, gold: 0 }; return b; };
  // the show that is on next
  const entry = (n = book().n) => { const L = C.shows, q = L[Math.min(n, L.length - 1)], more = Math.max(0, n - L.length + 1) * C.more.add, up = (v, k) => (more ? Math.min(C.more.top - k, v + more) : v); return { ...q, n: n + 1, bronze: up(q.bronze, 3000), silver: up(q.silver, 1500), gold: up(q.gold, 0) }; };
  const nice = (v) => Math.round(v).toLocaleString('en-US'), worth = (r) => Math.round(C.most[r] * (1 - Math.exp(-(s.raw[r] || 0) / C.par[r])) / 5) * 5, sum = () => (s.total = ROUNDS.reduce((a, r) => a + (s.pts[r] = worth(r)), 0));
  const live = () => s.on && ['wheelie', 'crush', 'freestyle', 'practice'].includes(s.phase), wet = () => (weather.R.wet > K.wetFrom ? 1 : 0);

  // ---------------------------------------------------------------- what the crowd makes of it
  // the same thing again is worth less every time, and is slowly forgotten
  function stale(key) { const o = (s.seen[key] ||= { n: 0, t: s.clock }); o.n = Math.max(0, o.n - (s.clock - o.t) / 22); o.t = s.clock; const f = Math.max(K.least, K.again ** o.n); o.n++; return f; }
  const lift = (v) => { s.meter = clamp(s.meter + v * (1 - K.rain * weather.R.fall) * (1 - 0.6 * (s.meter / 100) ** 2), 0, 100); s.quiet = 0; s.still = Math.min(s.still, 0.4); };
  const count = (pts, trick = false) => { const f = s.phase === 'freestyle' || s.phase === 'practice'; if (!f) return 0; const S = C.freestyle.soft, p = trick && pts > S ? S * (1 + Math.log(pts / S)) : pts, v = p * (trick && wet() ? K.wet : 1) * (1 + C.freestyle.crowd * s.level); s.raw.freestyle = (s.raw.freestyle || 0) + v; return v; };
  const say = (big, small = '', hot = true, secs = 1.5) => { s.note = { big, small, hot, t: secs }; };
  // every trick that is paid for comes through here (combo.js)
  function trick(pts, name) {
    if (!live()) return; const air = /AIR$|^HOP$/.test(name), save = name === 'THE SAVE', f = stale(name.replace(/^(DOUBLE|TRIPLE|QUADRUPLE|\dX) /, '').replace(/ x\d+$/, '')), g = K.gain; if (name === 'HOP') { lift(1.2 * f); return; }
    const k = save ? 1 : air ? clamp(pts / 900, 0.35, 1.7) : clamp(pts / 3000, 0.35, 2.4), v = count(save ? C.freestyle.save : pts * f, true); lift((save ? g.save : air ? g.air : name === 'WHEELIE' ? g.wheelie : g.trick) * k * f); if (v > 0) say(name, `+${nice(v)}${wet() ? '  WET: x2' : ''}`);
  }
  // one more car: n = 1 hurt, 2 crushed, 3 flat. One after another makes a chain
  const pays = { 1: 'hurt', 2: 'crushed', 3: 'flat' }; function smashed(c, n) {
    if (!live() || !c || c.z < -9000) return; const Q = C.crush, was = c.counted && c.countedIn === s.id ? c.counted : 0; if (n <= was) return; let pts = 0; for (let k = was + 1; k <= n; k++) pts += Q[pays[k]]; c.counted = n; c.countedIn = s.id; if (n < 2 && was === 0) { s.chainT = Math.max(s.chainT, 0.6); hit(pts, 'hurt'); return; }
    if (c.S.big) pts *= Q.big; const gift = floor.s.rv === c && n === 3; if (gift) { music.nudge(-2, 0.3); pts += Q.bonus; floor.s.rv = null; } chain(); hit(pts, n === 3 ? 'flat' : 'smash', gift ? 'FREE RV' : null);
  }
  const chain = () => { s.chain = s.chainT > 0 ? Math.min(C.crush.chainMost, s.chain + 1) : 1; s.chainT = C.crush.chain; };
  function hit(pts, kind, name = null) { const m = Math.max(1, s.chain), v = pts * m; if (s.phase === 'crush') s.raw.crush = (s.raw.crush || 0) + v; else count(v * C.freestyle.smash); lift((K.gain[kind] || 0.6) * (1 + 0.14 * (m - 1))); if (kind !== 'hurt') say(name || (m > 1 ? `${C.lines.chain} x${m}` : 'CRUNCH'), `+${nice(v)}`, m > 2, 1.1); }
  function struck(o) { if (o.kind !== 'fridge') return; floor.shaken(o); if (!live() || o.show2 === s.id) return; o.show2 = s.id; s.chainT = Math.max(s.chainT, 1.2); hit(C.crush.fridge, 'fridge'); }
  // over it goes. They came for this
  function crashed(v) { const f = stale('CRASH'), k = clamp(v, 0.5, 1.8); lift(K.gain.crash * k * f); const got = count(C.freestyle.crash * k * f); const [a, b] = any(C.lines.crash); say(a, got > 0 ? `+${nice(got)}` : ''); ui.shout(a, b, 2); sound.cheer(1, true); music.nudge(-2.5, 0.35); s.crashT = 3; }
  function near(what) { const f = stale('NEAR'); lift(K.gain.near * f); const got = count(C.freestyle.near * f); say(what, got > 0 ? `+${nice(got)}` : '', false, 1.2); }

  // ---------------------------------------------------------------- it is wild: something happens
  function wild(kind = null) {
    const can = s.phase === 'wheelie' ? ['flames', 'fireworks'] : ['flames', 'rv', 'fireworks'], k = kind || can[s.wildN++ % can.length]; s.wildCool = K.wildEvery; s.wildT = 0; ui.shout(...C.lines.wild[k], 2.2); sound.cheer(1.4, true); arena.stands?.wave(40);
    if (k === 'flames') blaze(3, 1); else if (k === 'fireworks') rockets(18, 2.8); else if (!floor.send('rv')) blaze(3, 1); return k;
  }
  const blaze = (secs, size, which = (o) => o.tower || o.wall) => { flames.fire(which, secs, size, 0.05); hooks.roar(size); };
  // (in the upper half of what the camera sees, whichever way it looks: nobody ever turns round for a rocket)
  function rockets(n, secs, big = 3.8) { const cam = view.cam, c = cam.position, e = cam.matrixWorld.elements, tan = Math.tan(cam.fov * Math.PI / 360); for (let i = 0; i < n; i++) { const l = 60 + R() * 50, u = (((i * 0.618) % 1) - 0.5) * 1.7 * tan * Math.min(cam.aspect, 2) * l, v = (0.3 + R() * 0.6) * tan * l, x = c.x - e[8] * l + e[0] * u + e[4] * v, y = Math.max(AT.y + 16, c.y - e[9] * l + e[1] * u + e[5] * v), z = c.z - e[10] * l + e[2] * u + e[6] * v, q = Math.hypot(c.x - x, c.z - z) || 1; fireworks.rocket(x, y, z, ['ball', 'ring', 'willow', 'cap'][i % 4], fireworks.COLORS[i % fireworks.COLORS.length], { x: (c.x - x) / q, z: (c.z - z) / q }, { wait: i * secs / n, climb: 0.5, big: big * (0.8 + R() * 0.4) }); } }

  // ---------------------------------------------------------------- in, round by round, and out
  const shot = (eye, to, fov, move = [0, 0, 0]) => { view.c.fixed = { eye: [eye[0] + AT.x, eye[1] + AT.y, eye[2] + AT.z], at: [to[0] + AT.x, to[1] + AT.y, to[2] + AT.z], fov, move }; }, free = () => { if (view.c.fixed) { view.c.fixed = null; view.snap(d); } };
  function fresh(mode) { Object.assign(s, { on: true, mode, id: (s.id || 0) + 1, raw: {}, pts: {}, total: 0, tries: [], cur: null, meter: K.start, level: 0, top: 0, fans: 0, chain: 0, chainT: 0, quiet: 0, still: 0, wildT: 0, wildCool: 4, wildN: 0, seen: {}, clock: 0, medal: null, note: null, wall: 0, crashT: 0, show: entry(), welcome: C.lines.welcome[book().n % C.lines.welcome.length], flat: 0, slept: 0, ended: false }); s.near.clear(); sum(); combo.drop(); arena.busy = true; }
  // the tickets (booth.js). Gives back why not, or nothing
  function enter(mode) {
    if (s.on || s.busy) return ' '; if (gigs.s.job) return C.lines.booth.busy; if (hooks.stormy()) return C.lines.booth.storm; if (mode === 'show' && gigs.book.cash < C.fee) { hooks.no(); return C.lines.booth.poor; }
    if (mode === 'show' && C.fee > 0) { gigs.spend(C.fee); s.paid = C.fee; hooks.paid(); } else s.paid = 0; start(mode); return null;
  }
  async function start(mode, from = null) {
    if (s.busy) return; s.busy = true; music.want('entrance', 'riff', 'freestyle', 'win'); await hooks.dark(true); await hooks.ready(); hooks.bare(); floor.clear(); out.fresh(); if (mode === 'practice' || from === 'crush' || from === 'freestyle') floor.lay(); else floor.ready(); fresh(mode); s.stillIn = true;
    const wait = performance.now(); if (mode === 'show' && !from) { while (!music.has('entrance') && performance.now() - wait < 2500 && music.running) await new Promise((r) => setTimeout(r, 50)); entrance(); } else if (mode === 'practice') { place('practice'); go('practice'); } else { place(from); ready(from); }
    s.busy = false; hooks.dark(false);
  }
  const place = (r) => hooks.put(START[r]);
  function phase(p, r = s.round) { s.phase = p; s.round = r; s.t = 0; s.hold = null; s.did = {}; }
  // smoke across the mouth of the tunnel, as thick as a wall. old = it has been hanging there for a while
  function smoke(n, old = 0) { const q = at(342, -14); for (; n > 0; n--) { const h = R(); fx.emit(q.x - 3.2 + R() * 3.6, AT.y + 0.5 + h * 6.2, q.z - 7.4 + R() * 14.8, 0.15 + R() * 0.7, 0.15 + R() * 0.4, (R() - 0.5) * 0.9, R() < 0.5 ? '#f1eef2' : '#c9c5cd', 3.4 + R() * 2.4 + old * 2, 1.9 + R() * 1.3, { puff: 1, gr: 0.7, a: 0.85, f: 0 }); } }
  // the truck waits in the dark of the tunnel, in the smoke. On the hit it is out, and the flames go
  function entrance() { place('entrance'); phase('entrance', null); smoke(150, 0.5); music.play('entrance'); shot([365, 1.5, -8.5], [341, 3.6, -14.2], 44, [0.5, 0.05, 0]); s.timing.entrance = null; }
  function ready(r) { free(); phase('ready', r); const [a, b] = C.lines.rounds[r]; ui.shout(a, b, 2.8); sound.stamp?.(); s.left = C.rounds[r] || 0; if (r !== 'freestyle') riff(); else music.want('freestyle'); }
  const riff = () => { if (music.now !== 'riff') music.play('riff', { fade: 0.25 }); };
  function go(r) {
    phase(r, r); free(); s.ended = false; s.left = C.rounds[r] || 0; s.chain = s.chainT = 0; if (r === 'wheelie') { s.tries = []; arm(); } if (r === 'practice') { riff(); ui.shout(...C.lines.rounds.practice, 3); }
    // (its last hit is at 90.0: a shorter round comes in late, a longer one starts on the riff)
    if (r === 'freestyle') { s.lead = Math.max(0, s.left - HIT.freestyle); s.from = Math.max(0, HIT.freestyle - s.left); s.timing.freestyle = null; if (s.lead > 0) riff(); else if (!music.play('freestyle', { from: s.from })) music.stop(0.3); s.back = null; }
  }
  const arm = () => { s.cur = { armed: 0, t: 0, top: 0, up: false, rest: 0, small: null }; };
  // what comes after this round
  function next() { const i = ROUNDS.indexOf(s.round); sum(); s.ended = true; if (i < 2) { sound.cheer(1.2, true); arena.stands?.wave(40); } if (i === 0) { s.busy = true; phase('wait'); hooks.dark(true).then(() => { if (!s.on) return; out.fresh(); floor.lay(); place('crush'); ready('crush'); s.busy = false; hooks.dark(false); }); } else if (i === 1) ready('freestyle'); else over(); }
  function over() { phase('over'); blaze(2.4, 1.1); rockets(24, 3, 4); sound.cheer(1.4, true); arena.stands?.wave(60); ui.shout(...C.lines.over, 2.4); hooks.kick(5); }
  const medalOf = (v, q) => (v >= q.gold ? 3 : v >= q.silver ? 2 : v >= q.bronze ? 1 : 0);
  function results() {
    sum(); const b = book(), q = s.show, m = medalOf(s.total, q); phase('results'); s.medal = MEDALS[m]; s.pay = C.pay[s.medal]; s.record = s.total > b.best; s.bestWas = b.best; s.gotFans = Math.round(s.fans); view.c.fixed = null; board(); if (m >= 2) music.play('win', { fade: 0.02 }); else music.stop(0.4);
    // (it is yours from here on, whether you watch the rest of it or not)
    b.n++; b.best = Math.max(b.best, s.total); b.fans += s.gotFans; b.got[s.medal]++; gigs.earn(s.pay); run.keep(); hooks.done({ show: q, medal: s.medal, total: s.total, pts: { ...s.pts }, fans: s.gotFans, pay: s.pay, best: b.best });
  }
  // the board at the far end, as big as it will go on this screen
  function board() { const a = hooks.aspect(), w = innerWidth < innerHeight ? 33 : 46, v = Math.min(34, 2 * Math.atan(w / 2 / 58 / a) * 180 / Math.PI), tall = innerWidth < innerHeight, f = tall ? 50 : Math.max(26, v), D = w / 2 / (Math.tan(f * (tall ? 1.45 : 1) * Math.PI / 360) * a), x = 486.5, l = Math.min(D, 138); shot([x - l, 46.5 - l * 0.11, 8], [x, 47.2, 8], f); }
  async function finish() { if (s.busy) return; s.busy = true; await hooks.dark(true); free(); stop(); floor.clear(); out.fresh(); hooks.put(OUTSIDE); s.busy = false; hooks.dark(false); hooks.after(); }
  function stop() { s.on = false; s.phase = s.round = s.mode = null; arena.busy = false; arena.crowd.mood = 0.6; music.stop(0.6); s.hold = null; }
  // out early: you left, or there is a tornado
  function quit(why = 'left') { if (!s.on) return; const show = s.mode === 'show' && s.phase !== 'results'; free(); stop(); floor.clear(); if (why === 'stormy') { if (show && s.paid) gigs.earn(s.paid); ui.shout(...C.lines.stormy.map((t) => t.replace('$ IS', s.paid ? `$${s.paid} IS` : 'TICKET IS')), 4); } else if (show) ui.shout(...C.lines.left, 3); }

  // ---------------------------------------------------------------- every frame, in real seconds (the song does not slow down either)
  function round(real) {
    const r = s.phase; s.t += real;
    if (r === 'wheelie') {
      const c = s.cur, w = d.bal?.k === 'wheelie' && !d.bal.fake ? d.wh || d.bal : null; if (c.rest > 0) { const end = s.tries.length >= C.rounds.tries; c.rest -= real; if (c.rest < 0.34 && !c.dark && !end) { c.dark = true; const id = s.id; hooks.dark(true).then(() => { if (s.on && s.id === id && s.phase === 'wheelie') place('wheelie'); hooks.dark(false); }); } if (c.rest <= 0) { if (end) { s.cur = null; next(); } else arm(); } return; }
      if (w) { c.up = true; c.t = Math.max(c.t, d.bal.t); c.top = Math.max(c.top, w.top || 0, (w.a || 0) * 57.3); } else if (c.up && (c.t >= 1.5 || (c.t >= 0.8 && c.top >= 34))) { tried(c); return; } else if (c.up) { if (c.t >= 0.5 && c.t * c.top > (c.small ? c.small.t * c.small.top : 0)) c.small = { t: c.t, top: c.top }; c.up = false; c.t = c.top = 0; } if (!c.up) { c.armed += real; if (c.armed >= C.rounds.try) tried(c); } s.left = Math.max(0, C.rounds.try - c.armed); return;
    }
    if (r === 'crush') { s.left = Math.max(0, C.rounds.crush - s.t); supply(real); if (s.left <= 0) next(); return; }
    if (r === 'practice') { supply(real); if (d.x < W.ARENA.DOOR.x0 + 14) { quit('practice'); hooks.after(); } return; }
    // FREESTYLE: the clock is the song's. (Only if it is not playing, or stands still for a while, does this keep its own)
    supply(real, 2); if (s.lead > 0) { s.left = C.rounds.freestyle - s.t; if (s.t >= s.lead) { s.lead = 0; music.play('freestyle', { from: 0 }); } return; }
    const p = music.pos('freestyle'), own = (s.back ?? s.from) + real; s.back = p !== null && Math.abs(p - own) < 3 ? p : own; s.left = HIT.freestyle - s.back;
    if (s.left <= Math.min(0.01, real / 2)) { s.timing.freestyle = p === null ? null : Math.round((p - HIT.freestyle) * 1000); s.left = 0; over(); }
  }
  function tried(c) { if (c.small && c.small.t * c.small.top > c.t * c.top) Object.assign(c, c.small); const v = c.t >= 0.5 ? c.t * c.top / 35 : 0, L = C.lines; s.tries.push({ t: c.t, top: c.top, v }); const best = Math.max(...s.tries.map((q) => q.v)); s.raw.wheelie = best; sum(); c.rest = 2; c.up = false; if (v > 0) { const first = v >= best - 1e-6; ui.shout(`${c.t.toFixed(1)} SECONDS, ${Math.round(c.top)}°`, any(L.tryGood), 2); say(`TRY ${s.tries.length}`, first ? `BEST SO FAR: ${nice(worth('wheelie'))}` : 'NOT YOUR BEST', first, 2); sound.cheer(Math.min(1.3, 0.4 + v * 0.1), v > 4); } else ui.shout(...L.tryNone, 2); }
  let want = 0; function supply(real, slow = 1) { want -= real; if (want > 0 || floor.loading) return; if (floor.left() <= C.crush.low) { floor.send(); want = C.crush.every * slow; } }
  // where the truck nearly was
  function passing(real) {
    if (d.air || d.speed < 9) { s.wall = 0; return; } const X = d.x - AT.x, Z = d.z - AT.z, gap = Math.min(X - 340, 480 - X, Z + 34, 50 - Z) - 1.8; s.wall = gap < 1.5 && gap > 0.1 && d.speed > 12 ? s.wall + real : 0; if (s.wall > 0.45) { s.wall = -3; near(C.lines.near[2]); }
    hooks.cars((c) => { if (c.stage || c.carry || c.hop > 0.5) return; const l = Math.hypot(c.x - d.x, c.z - d.z), m = s.near.get(c); if (l < 7) s.near.set(c, Math.min(m ?? 9, hooks.gap(c))); else if (m !== undefined) { s.near.delete(c); if (m < 0.9 && m > 0.05 && d.speed > 11) near(C.lines.near[0]); } });
  }
  function meter(real) {
    const k = K, lv = s.level; if (live()) {
      if (d.bal?.k && d.bal.t > 0.5) lift(k.gain.hold * real * (1 + 0.3 * Math.min(5, d.bal.t)) * (s.phase === 'wheelie' ? 1.6 : 1)); else if (d.donut > 0.5) lift(1.9 * real);
      // (on its side with the wheels turning counts as sitting still, after a bit)
      s.still = d.speed < 1.2 && !(d.donut > 0.3) ? s.still + real : 0; s.quiet += real; const gone = s.still > k.stillAfter && s.crashT <= 0 ? k.still : s.quiet > k.wait ? k.drop * (1 + 0.5 * s.level) : 0; s.meter = clamp(s.meter - gone * real, 0, 100);
      if (d.over > 0 && !s.was) crashed(0.5 + Math.min(1, (s.fast || 0) / 20) + Math.min(0.7, (s.aloft || 0) * 0.4)); s.was = d.over > 0; s.fast = Math.max(d.speed, (s.fast || 0) * 0.97); s.aloft = d.air ? d.airTime : Math.max(0, (s.aloft || 0) - real * 0.8); passing(real);
      s.fans += k.fans[s.level] * real; s.top = Math.max(s.top, s.meter);
    }
    if (s.held !== undefined && s.held !== null) s.meter = s.held; s.level = k.at.filter((v) => s.meter >= v).length; if (s.level > lv && live()) { sound.cheer(0.5 + 0.25 * s.level, s.level > 1); }
    s.crashT = Math.max(0, s.crashT - real); s.chainT = Math.max(0, s.chainT - real); if (!s.chainT) s.chain = 0; s.wildCool = Math.max(0, s.wildCool - real); s.wildT = s.level === 3 && live() ? s.wildT + real : 0; if (s.wildT >= k.wild && s.wildCool <= 0) wild();
    if (s.note && (s.note.t -= real) <= 0) s.note = null;
    // what the stands do: seated, clapping, standing, jumping. (How loud the song is has nothing to do with it: stadiumsound.js)
    const A = k.at, m = s.meter, f = (a, b, x, y) => x + (y - x) * clamp((m - a) / (b - a)); arena.crowd.mood = s.phase === 'over' || s.phase === 'results' ? (s.phase === 'over' ? 3 : [0.7, 1.2, 2, 3][MEDALS.indexOf(s.medal)]) : m < A[0] ? f(0, A[0], 0, 0.5) : m < A[1] ? f(A[0], A[1], 0.75, 1.5) : m < A[2] ? f(A[1], A[2], 1.6, 2.3) : f(A[2], 100, 2.5, 3);
  }
  function update(real) {
    if (!s.on || s.busy && !s.phase) return; s.clock += real; if (hooks.stormy() && s.phase !== 'results') { quit('stormy'); return; }
    if (s.phase === 'entrance') {
      const p = music.pos('entrance') ?? s.t; s.t += real; s.puff = (s.puff || 0) + real * (p < 1.1 + GAP ? 150 : p < 2.4 + GAP ? 60 : 0); if (s.puff >= 1) { smoke(Math.floor(Math.min(s.puff, 24))); s.puff %= 1; }
      // (half a second of next to nothing. Then everything there is)
      { const to = HIT.entrance - p - (music.ahead || 0); if (!s.did.hush && to <= GAP) { s.did.hush = true; if (to > 0.05) sound.duck?.(-40, to - 0.02, true, 0.006); } }
      if (!s.did.off && p >= HIT.entrance - 0.42) { s.did.off = true; hooks.launch({ ...START.entrance, speed: 17 }); }
      if (!s.did.hit && p >= HIT.entrance - Math.min(0.01, real / 2)) { s.did.hit = true; s.timing.entrance = music.pos('entrance') === null ? null : Math.round((p - HIT.entrance) * 1000); flames.fire((o) => o.door, 1.5, 1); flames.fire((o) => o.wall, 1.1, 0.9, 0.03); hooks.roar(1); hooks.kick(5); sound.cheer(1.3, true); arena.stands?.wave(25); s.meter = Math.max(s.meter, K.start + 8); }
      if (!s.did.two && p > 2.9 + GAP) { s.did.two = true; shot([d.x - AT.x - 11, 2.1, d.z - AT.z - 6.5], [486, 37, 6], 54, [0.6, 0.12, 0]); } if (!s.did.three && p > 5.4 + GAP) { s.did.three = true; free(); }
      if (p >= C.rounds.entrance + GAP || s.skip) { s.skip = false; if (!s.did.off) hooks.launch(START.wheelie); ready('wheelie'); }
    } else if (s.phase === 'ready') { s.t += real; if (s.round === 'freestyle' && s.t > C.rounds.between - 0.7) music.stop(0.5, 'riff'); const late = s.round === 'freestyle' && music.running && !music.has('freestyle') && s.t < C.rounds.between + 5; if (s.t >= C.rounds.between && !late) go(s.round); }
    else if (s.phase === 'over') { s.t += real; if (s.t > 2.6) { if (s.mode === 'show') results(); else finish(); } }
    else if (s.phase === 'results') { s.t += real; if (!s.did.horn && MEDALS.indexOf(s.medal) < 2 && s.t > 1.6) { s.did.horn = true; hooks.horn(); } if (!s.did.pop && s.t > 4.6) { s.did.pop = true; if (s.medal !== 'none') { sound.cheer(1.2, true); rockets(s.medal === 'gold' ? 24 : 10, 3, 3.6); } else sound.aww(0.8); } if (s.t > 9.6 || (s.skip && s.t > 0.8)) { s.skip = false; finish(); } }
    else { if (s.phase && live()) round(real); if (live() && s.phase !== 'practice' && d.x - AT.x < 337) { place(s.phase); ui.shout(...C.lines.door, 2); } }
    if (s.on) meter(real); if (s.phase !== 'entrance' && s.phase !== 'results') s.skip = false;
  }
  // hands off: on the way in, and while the board is being read. (true = it has the wheel)
  function drive(inp) { if (!s.on) return false; if (s.phase === 'entrance') { const p = music.pos('entrance') ?? s.t; inp.steer = 0; inp.hand = inp.turbo = false; inp.gas = s.did?.off && p < 2.3 + GAP ? 0.85 : 0; inp.brake = s.did?.off ? (p > 2.9 + GAP && d.vf > 0.5 ? 0.55 : 0) : 1; return true; } if (s.phase === 'results' || (s.busy && s.phase)) { inp.steer = inp.gas = 0; inp.hand = inp.turbo = false; inp.brake = d.vf > 0.4 ? 1 : 0; return true; } return false; }
  // RESET: back on its wheels, where the round began
  function again() { if (!s.on) return false; if (live() || s.phase === 'ready') place(s.round || 'practice'); return true; }
  { const skip = () => { if (s.on && (s.phase === 'entrance' || s.phase === 'results') && !run.blocked) s.skip = true; }; addEventListener('keydown', (e) => { if (!e.repeat && ['Space', 'Enter', 'NumpadEnter'].includes(e.code)) skip(); }); addEventListener('pointerdown', (e) => { if (!e.target.closest?.('button, input, #tunePanel, .lil-gui')) skip(); }); }
  return { s, C, book, entry, enter, start, quit, finish, update, drive, again, trick, smashed, struck, wild, near, blaze, rockets, results, over, medalOf, live, worth, sum, START, ready, go,
    // (for the panel and the tests: the meter held at a value, or let go; a round at once; the last ten seconds)
    hold(v) { s.held = v; if (v !== null) s.meter = v; }, async jump(r) { s.paid = 0; if (s.on) { free(); stop(); } await start(r === 'practice' ? 'practice' : 'show', ['wheelie', 'crush', 'freestyle'].includes(r) ? r : null); },
    last(secs = 10) { if (s.phase !== 'freestyle') return false; s.back = HIT.freestyle - secs; music.play('freestyle', { from: s.back }); return true; }, get on() { return s.on; }, get crowd() { return s.on ? (s.phase === 'over' || (s.ended && s.phase !== 'results') ? 1.55 : 0.35 + 1.25 * (s.meter / 100) ** 1.3) : null; }, get stands() { return arena.crowd; } };
}
