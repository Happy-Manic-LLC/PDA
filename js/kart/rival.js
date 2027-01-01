// Go-kart test: DIOKO-KRUSHER, a monster truck with nobody in it and a faulty mind. He wants your caps, your things to smash,
// and now and then you. This file is the mind, and what happens when he runs into you or you run into him. What he looks like:
// diokomodel.js; his screen: diokoscreen.js; his voice and engine: diokosound.js; his faces and words: config/dioko-krusher.json.
// He lives in the BOTTLE BOWL and is never anywhere else: he is there, waiting, each time you drive in, and once you are out of the
// doors he is gone. Knock him out twice and he goes off in a sulk until the next time you come in.
// He drives by the same rules as CAP CRUSHER (truckdrive.js), with a state of his own, `r`; main.js's as() puts his name on what he does.
import { createTruck } from './truckdrive.js';
import { buildDioko } from './diokomodel.js';
import { buildDiokoSound } from './diokosound.js';
import { createWay } from './rivalway.js';
import { buildParty } from './party.js';
import { game } from './store.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), one = (l) => l[(Math.random() * l.length) | 0], rnd = (a, b) => a + Math.random() * (b - a);
const FAULTS = ['lost', 'loading', 'circles', 'bogged'], WORTH = { can: 50, mailbox: 50, fence: 40, link: 60, flamingo: 30, gnome: 30 };

export async function buildRival(scene, { T, W, d, phone, renderer, ground, events, junk, houses, props, caps, fx, sound, view, run, ui, trample, paws, as, free, crowded, coming, downed }) {
  const cfg = await fetch('config/dioko-krusher.json', { cache: 'no-store' }).then((q) => q.json());
  const model = buildDioko(renderer, cfg, { phone }), voice = buildDiokoSound({ T, sound, cfg }), screen = model.screen, way = createWay(W, ground); scene.add(model.group);
  // his own copy of the truck's numbers: the same, but for how fast
  const mine = Object.create(T.truck, { topSpeed: { get: () => T.truck.topSpeed * T.rival.speed * b.pace }, power: { get: () => T.truck.power * (0.6 + 0.4 * T.rival.speed) * (0.5 + 0.5 * b.pace) } }), Tr = Object.create(T, { truck: { value: mine } });
  const r = { guest: 1 }, truck = createTruck(Tr, ground, { land: events.land, thud: events.thud, hit: events.hit, fell: events.fell, breach: events.breach, get rubble() { return events.rubble; }, heave: events.heave, stuck: events.stuck, pop: events.pop, flatten: events.flatten }, r); r.big = 1; r.guest = 1; r.noFlip = true; const party = await buildParty(scene, { phone, heightAt: W.heightAt });
  const inp = { steer: 0, gas: 0, brake: 0, hand: false, boost: 0, dead: false, seized: false }, tb = { boost: 0, near: 0, held: false }, V = { x: 0, y: 0, z: 0 };
  // b = what is on his mind
  const b = { goal: 'follow', t: 0, target: null, path: null, at: 0, planAt: 0, pace: 1, fault: null, ft: 0, faultAt: 14, ramAt: 12, out: 0, boot: 0, roll: 0, rollTo: 0, stuck: 0, back: 0, backs: 0, seen: false, far: 0, side: 0, sideAt: 0, hush: 0, bump: 0, jab: 0, chat: 5, shudder: 0, tilt: 0, still: 0, you: 0, score: 0, boost: 0, lurch: 0, smashAt: 0, capAt: 0, taken: [], where: null, log: [] };
  const mood = { chase: false, power: 1, leanOut: 0, level: 0, near: true, shudder: 0, tilt: 0 };
  let live = false, dist = 99, ang = 0, near = 0;
  // whether he is about at all. out = seconds since he left (he does not come straight back), show = still making his entrance
  const visit = { here: false, t: 0, out: 0, kos: 0, leaving: 0, wait: 0, show: 0, bowl: false, sulk: false, came: 0 };

  // ---------------------------------------------------------------- something happens to him: a face, words, a voice
  const note = (k) => { b.log.push([+(b.clock || 0).toFixed(1), k]); if (b.log.length > 80) b.log.shift(); };
  function feel(name, talk = true) {
    const m = cfg.moments[name]; if (!m || (b.out && name !== 'out')) return; note(name);
    const busy = (b.fault === 'loading' || b.fault === 'bogged' && b.on) && !['loading', 'bogged', 'out', 'hit', 'rammed'].includes(name); const speak = () => { if (name === 'spotted' && dist < 80) voice.rev(1); if (talk && m.voice) { if (['rammed', 'out', 'hit', 'youcrashed', 'spotted'].includes(name)) voice.want(m.voice); else voice.speak(m.voice); } }; if (busy) { speak(); return; }          // (nothing takes his mind off LOADING)
    if (m.secs) screen.show(m.face, m.secs); else { screen.base(m.face); if (['loading', 'bogged'].includes(name)) screen.clear(); } const say = Math.random() < (m.chance ?? 1); if (m.say && (say || m.secs > 2)) screen.say(one(m.say)); if (say) speak();
  }
  // his points. They are his: nothing of yours goes down, but what he has taken you can not
  function gain(n) { if (!live) return; b.score += n; ui.rival?.(n, b.score); }
  const on = new Proxy({
    struck(o, rel) { if (rel > 1.4 && WORTH[o.kind] && !o.his) { o.his = true; gain(WORTH[o.kind]); if (Math.random() < 0.25) feel('smashed'); } }, car(c, n) { gain([0, 100, 300, 500][n] * (c.spot.bus ? 2 : 1)); if (n > 1) feel('crushed'); }, camper(c, what) { gain(what === 'burst' ? 1000 : 2500); feel('crushed'); }, wall() { gain(60); if (b.fault === 'lost') smack(9); }, thing() { gain(40); }, timber() { gain(60); }, flattened(k) { gain(k === 'bush' ? 30 : 150); if (k !== 'bush') feel('crushed'); },
    house(o, what) { gain({ in: 500, through: 1000, down: 1500 }[what]); if (what !== 'in' || b.fault !== 'lost') feel('crushed'); }, bumped(kind, v) { if (v > 2.6) smack(v); },
  }, { get: (t, k) => t[k] || (() => {}) });
  // into something that does not move
  function smack(v) { if (b.out || b.hush > 0) return; b.hush = 1.2; b.shudder = 0.5; screen.glitch(0.4); if (v > 5 || b.fault === 'lost') { feel('crashed'); cough(0.8); } if (b.fault === 'lost') { b.fault = null; b.back = 1.3; b.goal = 'follow'; } if (v > 18) knockOut(0); }
  function cough(v) { as(r, () => { voice.backfire(v); const p = model.point(`stack${(Math.random() * 4) | 0}`, tmp); fx.bang(p.x, p.y, p.z, r.vx, r.vz); }); voice.glitch(0.8); }
  const tmp = model.group.position.clone();

  function knockOut(side) {
    if (b.out) return; b.out = 10; visit.kos++; visit.wait = 0; b.fault = null; b.goal = 'follow'; feel('out', false); downed?.(); b.log.push([+(b.clock || 0).toFixed(1), 'KNOCKED OUT']); voice.choke(); voice.want(cfg.moments.out?.voice, 8); b.rollTo = side ? side * (Math.random() < 0.55 ? Math.PI / 2 : Math.PI) : 0; b.rv = side * 2.4;
    as(r, () => { const p = model.point('engine', tmp); fx.bang(p.x, p.y, p.z, r.vx, r.vz); fx.steam(p.x, p.y, p.z, r.vx, r.vz, 26, 1.1); voice.backfire(0.7); sound.knock('metal', 0.8); });
  }
  function wake() { b.boot = 2.2; screen.clear(); b.out = 0; feel('reboot'); b.out = 0.001; b.rollTo = 0; b.rv = 0; }

  // ---------------------------------------------------------------- him against you
  // A row of circles down the middle of each. He is five times a kart's weight, so the kart does the moving; but whatever he
  // brings to it is capped, so he can shove you about and never hurt you
  const HIS = [1.8, 0, -1.8], YOURS = [[0.45, -0.45], [1.8, 0, -1.8], [3.3, 1.1, -1.1, -3.3]];
  function meet() {
    if (Math.abs(r.x - d.x) > 11 || Math.abs(r.z - d.z) > 11) return; const dy = d.y - r.y; if (dy > 2.5 || dy < -2.6) return; const R = 1.34 + (d.tank ? 1.95 : d.big ? 1.34 : 0.62), sr = Math.sin(r.yaw), cr = Math.cos(r.yaw), sd = Math.sin(d.yaw), cd = Math.cos(d.yaw); let deep = 0, nx = 0, nz = 0, od = 0, or = 0;
    for (const p of HIS) for (const q of YOURS[d.tank ? 2 : d.big ? 1 : 0]) { const x = d.x + sd * q - r.x - sr * p, z = d.z + cd * q - r.z - cr * p, l = Math.hypot(x, z); if (R - l > deep) { deep = R - l; nx = l ? x / l : 1; nz = l ? z / l : 0; od = q; or = p; } } if (!deep) return;
    const share = d.tank ? 0.08 : d.big ? 0.5 : 0.88; d.x += nx * deep * share; d.z += nz * deep * share; r.x -= nx * deep * (1 - share); r.z -= nz * deep * (1 - share);
    const you = Math.max(0, -(d.vx * nx + d.vz * nz)), him = Math.max(0, r.vx * nx + r.vz * nz), close = you + him - Math.max(0, d.vx * nx + d.vz * nz) - Math.max(0, -(r.vx * nx + r.vz * nz)); if (close <= 0) return;
    const boost = d.boost > 0.4 ? 1 : 0, push = Math.min(close, you * (b.goal === 'ram' && him > you ? 0.5 : d.big ? 0.55 : 0.95) + Math.min(4.2, him * (d.big ? 0.45 : 0.7))) * (d.tank ? 0.12 : 1), give = Math.min(close * 1.1, you * (d.tank ? 1.1 : d.big ? 0.8 : 0.22) * (1 + 0.5 * boost) + him * (d.tank ? 1 : d.big ? 0.55 : 0.12));
    d.vx += nx * push; d.vz += nz * push; r.vx -= nx * give; r.vz -= nz * give; d.w += clamp((cd * nx - sd * nz) * od * push * (d.big ? 0.1 : 0.55), -1.7, 1.7); r.w += clamp((sr * nz - cr * nx) * -or * -give * 0.18, -1.6, 1.6); if (d.big) { d.pv += clamp((sd * nx + cd * nz) * push * 0.05, -0.5, 0.5); d.rv += clamp((cd * nx - sd * nz) * -push * 0.07, -0.6, 0.6); } const across = cr * nx - sr * nz; r.rv += clamp(across * give * 0.16, -1.4, 1.4); r.pv -= clamp((sr * nx + cr * nz) * give * 0.05, -0.5, 0.5);
    if (close < 1.8 || b.bump > 0) return; b.bump = 0.7; const x = d.x - nx * (R * 0.4), z = d.z - nz * (R * 0.4), v = Math.min(1, close / 14); if (!sound.crash('metal', Math.max(0.35, close / 11))) sound.knock('metal', v); fx.scrap(x, d.y + 1, z, d.vx, d.vz, 6 + Math.round(v * 22)); fx.spark(x, d.y + 1.1, z, 8 + Math.round(v * 16), '#ffb340'); view.kick(2.4 + Math.min(5, close * 0.32)); screen.glitch(0.3);
    const blow = you * (d.tank ? 1.9 : d.big ? 1 : 0.62) * (boost ? 1.55 : 1), flank = Math.abs(across) > 0.72; b.last = { you, him, blow, flank, push };
    if (b.out) return; if (b.goal === 'ram' ? him > 2 || him > you : him > you * 1.1) { if (b.goal !== 'ram' && close < 3.5) { b.back = 0.5; return; } feel('rammed'); b.goal = 'follow'; b.t = 0; b.jab = 1; b.back = d.big ? 0 : 0.7; b.ramAt = rnd(16, 34) * (1.6 - T.rival.aggression * 1.2); }
    else if (blow > 14.5 || (flank && blow > 10.5)) { const side = flank ? -Math.sign(across) || 1 : 0; knockOut(side); run.on.rival?.(); const w = cfg.down; if (w) ui.shout(...one(w)); }
    else { feel('hit'); b.shudder = 0.4; if (blow > 6) { cough(0.6); b.ramAt = Math.min(b.ramAt, 5); } }
  }

  // ---------------------------------------------------------------- what he does next
  const ahead = () => { const v = Math.max(0.1, d.speed), fx0 = d.speed > 2 ? d.vx / v : Math.sin(d.yaw), fz0 = d.speed > 2 ? d.vz / v : Math.cos(d.yaw); return (r.x - d.x) * fx0 + (r.z - d.z) * fz0; };
  // the cap you are after: in front of you and close
  const after = (c) => { const x = c.x - d.x, z = c.z - d.z, l = Math.hypot(x, z); return l < 34 && (x * Math.sin(d.yaw) + z * Math.cos(d.yaw)) / (l || 1) > 0.72; };
  function wantCap() { let best = null, q = 1e9; for (const c of caps.list) { if (c.got || c.gold || c.y - W.heightAt(c.x, c.z) > 2.6) continue; const l = Math.hypot(c.x - r.x, c.z - r.z), y = Math.hypot(c.x - d.x, c.z - d.z); if (l > 80 || y > 75) continue; const w = l * 0.8 + y * 0.35 - (after(c) ? 26 : 0) + (c === b.bad ? 60 : 0); if (w < q) { q = w; best = c; } } return best; }
  // a kart can be buried in a house: he leaves the ones beside it alone, on purpose or by mistake
  const buries = (o) => !d.big && Math.hypot(Math.max(o.x0 - d.x, 0, d.x - o.x1), Math.max(o.z0 - d.z, 0, d.z - o.z1)) < 16;
  function wantSmash() {
    let best = null, q = 1e9; const see = (x, z, w, o) => { const l = Math.hypot(x - r.x, z - r.z), y = Math.hypot(x - d.x, z - d.z); if (l > 65 || y > 70 || l < 5) return; const k = l + y * 0.4 + w; if (k < q) { q = k; best = { x, z, o }; } };
    for (const c of junk.list) if (!c.done) see(c.x, c.z, 0, c); for (const o of props.list) if ((o.kind === 'can' || o.kind === 'mailbox') && !o.flat && !o.burst) see(o.p.x, o.p.z, 12, o); for (const o of W.softs) if (!o.flat && o.kind !== 'bush') see(o.x, o.z, 6, o); if (T.rival.aggression > 0.2 && !(b.houseAt > 0)) for (const o of houses.list) if (!o.hurt && !o.falling && !buries(o)) see((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2, 38, o); return best;
  }
  function choose() {
    b.t = 0; b.path = null; b.planAt = 0; b.target = null; const A = T.rival.aggression;
    if (dist > 62) { b.goal = 'follow'; return; }
    if (b.ramAt <= 0 && A > 0.02 && dist < 60) { b.goal = 'ram'; note('goes for you'); if (Math.random() < 0.8) feel('chasing'); return; }
    const c = wantCap(), s = b.smashAt <= 0 ? wantSmash() : null, u = Math.random(); if (s && (u < 0.42 || !c)) { b.goal = 'smash'; b.target = s; b.smashAt = rnd(5, 14); if (s.o.x0 !== undefined) b.houseAt = rnd(50, 80) * (1.5 - T.rival.aggression); } else if (c && u < 0.93) { b.goal = 'cap'; b.target = c; } else b.goal = 'follow';
  }
  function mistake(kind = one(FAULTS)) {
    if (b.out || b.boot > 0) return; b.fault = kind; b.ft = 0; b.path = null; b.where = null; note(`fault: ${kind}`); cough(0.55 + Math.random() * 0.4);
    if (kind === 'lost') { b.where = way.wall(r, { list: houses.list.filter((o) => !buries(o)) }); if (!b.where) { b.fault = 'circles'; } } if (b.fault === 'lost') feel('lost'); if (b.fault === 'loading') { b.ends = rnd(2.4, 4); feel('loading'); } if (b.fault === 'circles') { b.ends = rnd(4, 6.5); b.turn = Math.random() < 0.5 ? 1 : -1; feel('circles'); }
    if (b.fault === 'bogged') { b.ends = rnd(4, 5.5); b.where = way.heap(r, houses, junk); b.on = !b.where; if (b.on) feel('bogged'); }
  }
  const setFault = () => { const s = ahead(), lead = s > 26 ? 0.4 : dist > 50 && s < 0 ? 1.7 : 1; b.faultAt = rnd(15, 36) * (1.7 - 1.35 * T.rival.mistakes) * lead; };

  // steer for a point. Returns how far round it is
  function toward(x, z, fast, dt) {
    const a = wrap(Math.atan2(x - r.x, z - r.z) - r.yaw), q = Math.abs(a), l = Math.hypot(x - r.x, z - r.z); inp.steer = clamp(-a * 1.9, -1, 1); const most = Math.min(fast, q > 0.25 ? Math.max(5, fast * (1 - (q - 0.25) * 0.85)) : fast, 4 + l * 2.2 + (b.goal === 'follow' ? 0 : 6));
    // too close and too far round to turn into: back up with the wheels the other way, like anybody parking
    if (q > 0.9 && l < 11) b.orbit = (b.orbit || 0) + dt; else b.orbit = Math.max(0, (b.orbit || 0) - dt * 2); if (b.orbit > 0.9) { b.orbit = 0; b.tack = 1.5; } if (b.tack > 0) { b.tack -= dt; if (q < 0.45) b.tack = 0; inp.gas = 0; inp.brake = 1; inp.steer = r.vf < 0.3 ? clamp(a * 1.9, -1, 1) : inp.steer; } else { inp.gas = r.speed < most ? clamp((most - r.speed) * 0.6, 0.25, 1) : 0; inp.brake = r.speed > most + 2.5 ? 0.6 : 0; } return a;
  }
  // drive to somewhere, by a way that can be driven
  function go(x, z, fast, dt) {
    b.planAt -= dt; if (!b.path && b.planAt <= 0 || b.planAt <= 0 && Math.hypot(x - b.px, z - b.pz) > 6 || b.planAt < -6) { b.path = way.find(r.x, r.z, x, z); b.at = 0; b.px = x; b.pz = z; b.planAt = 0.9 + dist * 0.012; }
    const P = b.path; if (!P || !P.length) return toward(x, z, fast, dt); while (b.at < P.length - 1 && Math.hypot(P[b.at].x - r.x, P[b.at].z - r.z) < 5 + r.speed * 0.25) b.at++;
    let i = b.at; const see = 7 + r.speed * 0.9; while (i < P.length - 1 && Math.hypot(P[i + 1].x - r.x, P[i + 1].z - r.z) < see && way.clear(r.x, r.z, P[i + 1].x, P[i + 1].z)) i++; const p = P[i], last = i >= P.length - 1; return last && P.whole ? toward(x, z, fast, dt) : toward(p.x, p.z, fast, dt);
  }

  // ---------------------------------------------------------------- once a frame: what he makes of it all
  let shown = false;
  // his comings and goings
  const HOME = { x: W.ARENA.middle.x, z: W.ARENA.middle.z }, WAIT = { x: W.ARENA.AT.x + 353, z: W.ARENA.AT.z + 14, yaw: -0.68 }, inside = (o, m = 0) => W.ARENA.inBowl(o.x, o.z, m), floor = (x, z) => W.ARENA.placeOf(x, z) === 'stadium' && Math.abs(z - HOME.z) < 40 && Math.abs(x - HOME.x) < 67, bye = (sulk) => { if (visit.leaving) return; visit.leaving = 0.01; visit.walk = 0; visit.sulk = sulk; b.fault = null; b.goal = 'follow'; b.path = null; b.planAt = 0; feel('leaving'); note('leaves'); };
  function gone() { visit.here = false; visit.leaving = visit.wait = visit.show = 0; visit.out = 0; visit.kos = 0; b.out = b.boot = b.roll = b.rollTo = 0; note('gone'); }
  function come(why) { Object.assign(visit, { here: true, t: 0, kos: 0, leaving: 0, wait: 0, show: 0, why }); visit.came++; note(`comes: ${why}`); b.out = b.boot = b.roll = b.rollTo = 0; b.fresh = true; live = false; coming?.(); }
  const poof = () => as(r, () => { voice.backfire(1); for (let k = 0; k < 4; k++) fx.steam(r.x + rnd(-1.5, 1.5), r.y + 1 + k * 0.5, r.z + rnd(-1.5, 1.5), 0, 0, 22, 1.6); fx.bang(r.x, r.y + 2, r.z, 0, 0); party.burst(r.x, r.y + 2, r.z, 0, 0, 0.5); });
  function visits(dt) {
    const bowl = inside(d, visit.bowl ? 3 : -4);
    if (bowl && !visit.bowl && (!visit.here || visit.leaving)) { come('stadium'); visit.wait = 25; } if (!bowl && visit.bowl) visit.sulk = false; visit.bowl = bowl;
    if (!visit.here) { visit.out += dt; return; }
    if (!bowl) { visit.off = (visit.off || 0) + dt; if (visit.off < 0.1 && live && dist < 60) feel('leaving'); if (!live || !seen() || dist > 45 || visit.off > 1.6 || !inside(r)) { if (live && dist < 90 && seen()) poof(); gone(); } return; } visit.off = 0; if (live && !b.out && !inside(r)) enter(true);          // (out of the doors: he stays behind, and by the time you look round he is not there)
    visit.t += dt; if (visit.show > 0) visit.show -= dt; if (visit.leaving) { visit.leaving += dt; 
      if (live && !b.out && !(b.boot > 0)) { visit.walk = (visit.walk || 0) + dt; if (dist > 42 && !seen() || dist > 120) gone(); else if (visit.walk > 16) { if (dist < 130) poof(); gone(); } } return; }          // (nowhere to go where you can not see him: he goes off with a bang, like everything else he owns)
    if (!b.out && !(b.boot > 0) && visit.kos >= 2) bye(true);
  }
  function think(dt) {
    const may = T.rival.on && !game.truck; if (may) visits(dt); else if (visit.here) gone();          // (in I MUST MONSTER TRUCK! it has broken down in the parking lot: krusher.js)
    const want = may && visit.here && ['run', 'free', 'home', 'burst'].includes(run.s.mode) && free0(); if (want !== live) { live = want; if (live) { if (!shown) voice.stock(); shown = true; if (r.x === undefined || Math.hypot(r.x - d.x, r.z - d.z) > 120 || b.fresh) enter(); } model.group.visible = live; screen.clear(); } if (!live) return;
    b.clock = (b.clock || 0) + dt; dist = Math.hypot(r.x - d.x, r.z - d.z); ang = Math.atan2(d.x - r.x, d.z - r.z); near = clamp(1 - (dist - 6) / 60); for (const k of ['hush', 'bump', 'smashAt', 'houseAt', 'shudder']) b[k] = Math.max(0, (b[k] || 0) - dt); b.t += dt; if (!b.fault && b.goal !== 'ram') b.ramAt -= dt * (0.4 + 1.2 * T.rival.aggression) * (dist < 60 ? 1 : 0.3);
    Object.assign(inp, { steer: 0, gas: 0, brake: 0, hand: false, boost: 0, dead: false }); mood.chase = visit.show > 0; b.wantBoost = 0;
    // the first sight of you, or the first in a while
    if (dist > 85) b.far += dt; if (dist < 46 && (!b.seen || b.far > 3)) { b.seen = true; b.far = 0; if (!b.out && !visit.leaving) feel('spotted'); }
    // he keeps up: quicker when you have left him, slower and stupider when he has left you
    const s = ahead(), gap = dist * (s > 0 ? 1 : -1); b.pace += ((gap < -28 ? 1 + clamp((-gap - 28) / 90) * 0.32 : gap > 24 ? 1 - clamp((gap - 24) / 60) * 0.3 : 1) * (d.big ? 1 : 0.93) - b.pace) * Math.min(1, dt * 0.8);
    { const v = b.goal === 'ram', at = b.tail > 0 ? 1.25 : 1, back = -((r.x - d.x) * Math.sin(d.yaw) + (r.z - d.z) * Math.cos(d.yaw)); b.tail = !b.out && back > (b.tail > 0 ? 1 : 3) && back > dist * 0.55 && (v ? dist < 55 * at : dist < 24 * at && d.speed > 4 && r.speed > 4) ? 0.7 : Math.max(0, (b.tail || 0) - dt); }
    // passing
    if (dist < 17 && d.speed > 5 && r.speed > 5 && !b.out) { const q = s > 3.2 ? 1 : s < -3.2 ? -1 : 0; if (q && b.side && q !== b.side && b.clock - b.sideAt > 5) { feel(q > 0 ? 'passed' : 'overtaken'); b.sideAt = b.clock; } if (q) b.side = q; } else if (dist > 30) b.side = 0;

    if (b.out) return down(dt);
    // sat at the stadium with his engine running, looking at the gate, until you are nearly there (or drive past him)
    if (visit.wait > 0) { visit.wait -= dt; mood.chase = dist < 60; inp.brake = 1; inp.dead = false; if (dist < 27 || d.speed > 3 && s < -4 && dist < 60 || visit.wait <= 0) { visit.wait = 0; feel('spotted'); b.lurch = 0.7; b.t = 0; } screen.base(cfg.moments.chase?.face || 'idle'); return; }
    if (visit.leaving) { if (!b.off || visit.leaving < 0.1) { const a = Math.atan2(r.x - d.x, r.z - d.z); b.off = null; for (let k = 0; k < 24 && !b.off; k++) { const q = a + (Math.random() - 0.5) * (0.6 + k * 0.2), l = 70 + Math.random() * 40, x = d.x + Math.sin(q) * l, z = d.z + Math.cos(q) * l; if (floor(x, z) && way.of(x, z) !== 255) b.off = { x, z }; } b.off ||= { x: HOME.x + (d.x > HOME.x ? -55 : 55), z: HOME.z + rnd(-12, 12) }; b.path = null; b.planAt = 0; }
      if (b.back > 0) { b.back -= dt; inp.brake = 1; } else go(b.off.x, b.off.z, mine.topSpeed * 1.1, dt); if (dist > 20) b.wantBoost = 0.5; if (Math.hypot(b.off.x - r.x, b.off.z - r.z) < 10) b.off = null; unstick(dt); screen.base('smug'); return; }
    if (b.lurch > 0) { b.lurch -= dt; inp.gas = 1; b.wantBoost = 0.7; inp.steer = Math.sin(b.clock * 7) * 0.5; }
    else if (b.back > 0) { b.back -= dt; inp.brake = 1; inp.steer = b.turn || (b.turn = Math.random() < 0.5 ? 1 : -1); if (b.back <= 0) { b.path = null; b.planAt = 0; b.turn = 0; } }
    else if (b.fault) faulty(dt); else { b.faultAt -= dt * (dist < 90 ? 1 : 0.2); if (b.faultAt <= 0 && T.rival.mistakes > 0 && b.goal !== 'ram') { setFault(); mistake(); } else normal(dt, s); }
    unstick(dt); screen.base(cfg.moments[b.fault === 'loading' ? 'loading' : b.fault === 'bogged' && b.on ? 'bogged' : b.goal === 'ram' ? 'chase' : s > 8 && dist < 80 ? 'ahead' : 'idle']?.face || 'idle');
    if ((b.chat -= dt) < 0 && !screen.s.text && !b.fault) { b.chat = rnd(7, 14); const m = cfg.moments[b.goal === 'ram' ? 'chase' : 'idle']; if (m?.say) screen.say(one(m.say)); if (s > 10 && dist < 40 && Math.random() < 0.5) voice.speak('taunt'); }
    eat();
  }
  const free0 = () => free() || run.s.mode === 'home' || run.s.mode === 'burst';
  function normal(dt, s) {
    const top = mine.topSpeed; mood.chase = b.goal === 'ram' || visit.show > 0;
    if (dist > 62 && b.goal !== 'follow') { b.goal = 'follow'; b.path = null; } if (b.goal === 'follow') {
      // somewhere in front of you, or beside you if you are stopped: near enough to stare
      const still = d.speed < 1.5; if (still && dist < 11) { inp.brake = r.speed > 0.6 ? 0.8 : 0; if (r.speed < 0.6) { b.still += dt; } } else { b.still = 0; const l = still ? 0 : clamp(d.speed * 1.6, 4, 26), x = d.x + (d.speed > 1.5 ? d.vx / d.speed : 0) * l, z = d.z + (d.speed > 1.5 ? d.vz / d.speed : 0) * l; go(x, z, still ? Math.min(top, 3 + dist * 0.4) : top, dt); if (dist > 45) b.wantBoost = 0.5; }
      if (b.t > (still ? 3.5 : 2.2) && dist < 55) choose(); return;
    }
    if (b.goal === 'ram') {
      // where you will be; and not so fast that it hurts
      if (b.t > 9 || dist > 70 || d.air && d.y > r.y + 4) { b.goal = 'follow'; b.t = 0; b.ramAt = rnd(12, 26) * (1.6 - T.rival.aggression * 1.2); return; } const lead = clamp(dist / Math.max(7, r.speed), 0, 1.3), x = d.x + d.vx * lead * 0.85, z = d.z + d.vz * lead * 0.85, soft = d.speed + 6.5 + 2 * T.rival.aggression, fast = dist < 16 ? Math.min(top * 1.1, soft) : top * 1.1;
      if (!d.big && houses.list.some((o) => Math.hypot(Math.max(o.x0 - d.x, 0, d.x - o.x1), Math.max(o.z0 - d.z, 0, d.z - o.z1)) < 5)) { b.goal = 'follow'; b.t = 0; b.ramAt = 6; return; } if (dist < 20 && way.clear(r.x, r.z, x, z)) toward(x, z, fast, dt); else go(x, z, fast, dt); if (dist > 16 && T.rival.aggression > 0.3) b.wantBoost = 0.6; if (b.t > 4 && Math.random() < dt * 0.12) voice.speak('taunt'); return;
    }
    const o = b.target, gone = !o || (o.o?.x0 !== undefined && buries(o.o)) || (b.goal === 'cap' ? o.got : o.o.done || o.o.flat || o.o.burst || o.o.falling); if (gone || b.t > 13) { if (!gone && b.goal === 'cap') b.bad = o; choose(); return; }
    const a = go(o.x, o.z, b.goal === 'cap' ? top * 0.92 : top, dt), l = Math.hypot(o.x - r.x, o.z - r.z); if (b.goal === 'smash') { if (l < 24 && Math.abs(a) < 0.5 && (o.o.x0 !== undefined || way.clear(r.x, r.z, o.x, o.z))) { toward(o.x, o.z, top, dt); inp.gas = 1; inp.brake = 0; if (o.o.x0 !== undefined) b.wantBoost = 0.8; } if (l < 3 || (o.o.x0 !== undefined && l < 6)) choose(); } else if (l < 7 && Math.abs(a) > 1.1) { inp.gas = Math.min(inp.gas, 0.4); }
  }
  function faulty(dt) {
    b.ft += dt; const k = b.fault, end = () => { b.fault = null; b.goal = 'follow'; b.t = 0; b.path = null; b.planAt = 0; };
    if (k === 'lost') { toward(b.where.x, b.where.z, 13, dt); inp.gas = Math.max(inp.gas, Math.abs(inp.steer) < 0.6 ? 0.9 : 0.5); inp.brake = 0; if (b.ft > 7 || b.ft > 1.5 && Math.abs(wrap(Math.atan2(b.where.x - r.x, b.where.z - r.z) - r.yaw)) > 1.9) end(); }
    else if (k === 'loading') { if (r.speed > 0.5) inp.brake = 1; if (b.ft > b.ends) { end(); b.lurch = 1.1; screen.clear(); cough(0.9); } }
    else if (k === 'circles') { inp.steer = b.turn; inp.gas = r.speed < 7 ? 0.8 : 0.2; if (b.ft > b.ends) end(); }
    else if (k === 'bogged') {
      if (!b.on) { toward(b.where.x, b.where.z, 8, dt); if (Math.hypot(b.where.x - r.x, b.where.z - r.z) < 1.4 || r.rub > 0.5 || b.ft > 6) { b.on = true; b.ft = 0; feel('bogged'); } return; }
      inp.gas = 1; inp.steer = Math.sin(b.ft * 2.6) * 0.8; b.spin = true; if (b.ft > b.ends) { b.spin = false; end(); b.lurch = 0.9; cough(1); }
    }
  }
  // on the pedals and going nowhere: back off, and try it another way; and if that is no good, be somewhere else when nobody is looking
  function unstick(dt) {
    if (b.fault || b.lurch > 0) { b.stuck = 0; return; } if ((inp.gas > 0.3 || inp.brake > 0.5 && b.back <= 0 && r.speed < 0.3 && b.goal !== 'follow') && r.speed < 0.9) b.stuck += dt; else b.stuck = Math.max(0, b.stuck - dt * 2); if (r.speed > 5) b.backs = Math.max(0, b.backs - dt * 0.4);
    if (b.stuck > 1.3 && b.back <= 0) { b.stuck = 0; b.backs++; b.back = rnd(1, 1.8); b.path = null; way.sore(r.x + Math.sin(r.yaw) * 3, r.z + Math.cos(r.yaw) * 3); if (b.backs > 1) b.wantBoost = 1; if (b.goal === 'cap') b.bad = b.target; if (b.goal !== 'follow') { b.goal = 'follow'; b.t = 0; } }
    // out of sight: he turns up somewhere nearer
    const hid = !seen(); b.lost = (b.backs > 4 || dist > 130) && hid ? (b.lost || 0) + dt : 0; if (visit.leaving) { if (b.backs > 3 && hid) gone(); return; } if (b.lost > 2.5 || (dist > 260) || b.backs > 9 && dist > 25) enter(true);
  }
  const seen = () => { const c = view.cam, m = c.matrixWorld.elements, x = r.x - c.position.x, z = r.z - c.position.z, l = Math.hypot(x, z) || 1; return l < 150 && (-(x * m[8] + z * m[10]) / l > 0.45); };
  // he comes in from somewhere you are not looking
  function enter(quiet) { b.fresh = false; b.backs = b.lost = 0; b.back = b.lurch = b.stuck = 0; b.fault = null; b.goal = 'follow'; b.path = null; b.planAt = 0; const p = visit.wait > 0 ? WAIT : way.spot(d, view.cam, floor); truck.reset({ ...p, speed: visit.wait > 0 ? 0 : 6 }); dist = Math.hypot(r.x - d.x, r.z - d.z); b.t = 0; note('comes in'); if (!quiet) { voice.start(); b.seen = false; b.far = 0; setFault(); b.ramAt = rnd(9, 16); if (!(visit.wait > 0)) { visit.show = 7; b.seen = true; if (dist < 90) { feel('spotted'); cough(0.7); } b.wantBoost = 0.6; } } }
  // caps: his if he touches them. (Never a gold one.) Just driving about, they grow back once you are not looking
  function eat() {
    if (b.out) return; for (const c of caps.list) { if (c.got || c.gold) continue; const x = c.x - r.x, z = c.z - r.z, y = c.y - r.y; if (x * x + z * z > 5.8 || y < -1 || y > 3.4) continue; const yours = after(c) || Math.hypot(c.x - d.x, c.z - d.z) < 12; c.got = true; c.pop = 0.16; b.taken.push([c, b.clock]); if (dist < 70) { fx.spark(c.x, c.y, c.z, 10, '#ff3da8'); as(r, () => sound.cap(false, 0)); } gain(T.run.capPoints); feel(yours ? 'stole' : 'cap'); if (b.goal === 'cap') choose(); }
    if (run.s.mode === 'free' && b.taken.length && b.clock - b.taken[0][1] > 45) { const [c] = b.taken[0]; if (Math.hypot(c.x - d.x, c.z - d.z) > 40) { c.got = false; c.pop = 0; b.taken.shift(); } else b.taken.push(b.taken.shift()); }
  }
  // knocked out: lying there, then a reboot
  function down(dt) {
    inp.dead = true; if (b.boot > 0) { b.boot -= dt; if (b.boot <= 0) { b.out = 0; b.boot = 0; screen.clear(); feel('back'); cough(1); b.lurch = 0.5; setFault(); b.goal = 'follow'; b.t = 0; b.ramAt = rnd(8, 14); } }
    else { b.out -= dt; if (b.out <= 0) wake(); else if (dist < 90) { if (Math.random() < dt * 5) { const p = model.point(Math.random() < 0.5 ? 'cheek' : 'crt', tmp); fx.spark(p.x, p.y, p.z, 5 + (Math.random() * 9 | 0), Math.random() < 0.6 ? '#ffc65a' : '#8fd0ff'); if (Math.random() < 0.4) as(r, () => sound.knock('tin', 0.7)); } const p = model.point('engine', tmp); fx.smoke(p.x, p.y, p.z, r.vx, r.vz, 0.3, dt); } }
  }

  // ---------------------------------------------------------------- once a step, and once a frame after it
  function step(h) {
    if (!live) return; tb.boost += ((b.wantBoost || 0) - tb.boost) * Math.min(1, h * 8); inp.boost = tb.boost; r.boost = tb.boost;
    as(r, () => { junk.mount(r); truck.step(h, inp); if (b.spin) { r.vx *= Math.exp(-9 * h); r.vz *= Math.exp(-9 * h); r.rearSpeed += (11 - r.rearSpeed) * Math.min(1, h * 6); r.slide = 7; } if (b.out && b.roll) { const q = Math.exp(-2.4 * h); r.vx *= q; r.vz *= q; r.w *= q; } junk.step(r, h); }); meet();
  }
  function after2(dt) {
    if (!live) { voice.update(r.x === undefined ? { ...r, x: 0, y: 0, z: 0, vx: 0, vz: 0, revs: 0, gas: 0, speed: 0, slide: 0 } : r, dt, false, tb, 999, view.cam, false); return; }
    // off the ground: hooray. (How long he will be up there says how big)
    if (r.air && !b.out && r.airTime > 0.12) { if (!b.party) { const h = r.y - W.heightAt(r.x, r.z), t = (r.vy + Math.sqrt(Math.max(0, r.vy * r.vy + 2 * mine.gravity * Math.max(0, h)))) / mine.gravity + r.airTime; if (t > 0.5 || h > 0.9) { b.party = true; b.parties = (b.parties || 0) + 1; b.size = clamp((t - 0.25) / 1.1, 0.25, 1.8); if (dist < 130) { party.burst(r.x - Math.sin(r.yaw) * 0.8, r.y + 3.1, r.z - Math.cos(r.yaw) * 0.8, r.vx, r.vz, b.size, crowded?.() || 0); as(r, () => sound.cloth()); } } } } else if (!r.air) b.party = false;
    // rolling over, and back up onto its wheels
    if (b.roll !== b.rollTo) { const q = b.rollTo - b.roll; b.rv = (b.rv || 0) + Math.sign(q) * 7 * dt; b.roll += b.rv * dt; if (Math.sign(b.rollTo - b.roll) !== Math.sign(q)) { const v = Math.abs(b.rv); b.roll = b.rollTo; b.rv = 0; as(r, () => { if (dist < 90) { sound.crash('metal', Math.min(0.7, v / 6)); fx.burst(r.x, r.y + 0.2, r.z, r.surf, 6); fx.scrap(r.x, r.y + 1, r.z, r.vx, r.vz, 14); if (dist < 25) view.kick(3 + v * 0.3); } }); } }
    r.flip = b.roll; const n = Math.abs(Math.sin(b.roll)), c = Math.cos(b.roll); r.lift = 1.62 * n + Math.max(0, -c) * 3.35;
    as(r, () => { if (!b.out) trample(); props.visit(r); if (dist < 95 && !b.roll) { fx.setBig(1.9); paws(r, 4, dt); fx.setBig(d.big ? 1.9 : 1); if (tb.boost > 0.25) { const cp = Math.cos(r.pitch); for (let k = 0; k < 4; k++) { const p = model.point(`stack${k}`, tmp); fx.nitro(4 + k, p.x, p.y, p.z, -Math.sin(r.yaw) * 0.2, cp, -Math.cos(r.yaw) * 0.2, r.vx, r.vz, tb.boost, dt); } } } else for (let k = 4; k < 8; k++) fx.track(k, 0, 0, 0, 0, 0); });
    const s = b.shudder; mood.power = b.out && !b.boot ? 0 : b.boot > 0 ? 0.9 : 1; mood.leanOut = b.out || b.fault === 'loading' || b.fault === 'bogged' ? clamp((60 - dist) / 8) : clamp((23 - dist) / 7) * (r.speed < 16 ? 1 : 0.6); mood.shudder = s; mood.level = voice.level; mood.near = dist < 60; const far = Math.min(phone ? 115 : 170, scene.fog.far); model.group.visible = dist < far + 8; mood.tilt += (Math.sin(b.clock * 0.7) * 0.12 * (b.goal === 'follow' ? 1 : 0) - mood.tilt) * Math.min(1, dt * 3);
    if (model.group.visible) model.update(r, dt, d, mood, tb); voice.update(r, dt, !b.out || b.boot > 0 && b.boot < 1, tb, dist, view.cam, true);
  }
  // ask for something from the panel
  function ask(k) {
    if (k === 'toggle') { T.rival.on = !T.rival.on; if (T.rival.on && inside(d)) come('asked'); return; } if (k === 'near') { T.rival.on = true; if (inside(d)) come('asked'); return; } if (!live) return; if (k === 'leave') { bye(false); return; } if (k === 'jump') { r.vy = 11; return; } if (k === 'ram') { b.fault = null; b.goal = 'ram'; b.t = 0; b.path = null; feel('chasing'); return; } if (k === 'out') { knockOut(Math.random() < 0.5 ? 1 : -1); return; } if (FAULTS.includes(k)) mistake(k);
  }
  return {
    s: r, b, visit, party, inp, model, voice, screen, cfg, way, truck, on, bus: voice.bus, ask, think, step, after: after2, get live() { return live; }, get dist() { return dist; }, get near() { return near; }, bogged() {}, meet,
    // the tank's gun (tankgun.js): 1 = a shell right into him, less = one close by, hardly anything = a bullet
    shot(v, nx, nz) {
      if (!live || b.out) return; if (v >= 1) { r.vx += nx * 6; r.vz += nz * 6; r.vy = Math.max(r.vy, 3); knockOut(Math.sign(Math.cos(r.yaw) * nx - Math.sin(r.yaw) * nz) || 1); run.on.rival?.(); if (cfg.down) ui.shout(...one(cfg.down)); return; }
      if (v > 0.25) { feel('hit'); b.shudder = 0.5; cough(0.6); screen.glitch(0.4); r.vx += nx * 7 * v; r.vz += nz * 7 * v; return; } b.pepper = (b.pepper || 0) + v; b.shudder = Math.max(b.shudder, 0.15); if (b.pepper > 1.4) { b.pepper = 0; feel('hit'); screen.glitch(0.3); cough(0.4); }
    },
    // he is on your tail: coming for you, or right behind you while you drive. (The mirror: it stays a moment, so it does not flicker)
    get tails() { return live && b.tail > 0; },
    // you ran into something: he saw that
    saw(v) { if (live && v > 6.5 && dist < 55 && !b.out && b.bump <= 0) feel('youcrashed'); },
    // you have been put somewhere: not on top of him
    makeRoom() { if (live && Math.hypot(r.x - d.x, r.z - d.z) < 9) enter(true); },
    restore() { b.score = 0; b.taken.length = 0; b.out = b.boot = b.roll = b.rollTo = 0; b.fault = null; b.spin = false; b.fresh = true; b.log.length = 0; for (const o of props.list) o.his = false; way.forget(); gone(); visit.bowl = false; party.clear(); if (live) { live = false; } },
  };
}
