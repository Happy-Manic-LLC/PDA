// Go-kart test: the dog and the bear, once there is dinner on board. They are the same dog (pets.js) and the same bear (life.js): while they can smell
// it this file has them (st 'lent'), and when it is over they get them back. About one delivery in three, never the first two, and never both at once.
//   the dog    comes out of somebody's front door. Jumps into the bed and eats, happily. A hard turn or a small jump shakes it off
//   the bear   comes out of the dumpster at SOGGY BUN, the woods or the farm. Climbs on behind: the back sinks, the front goes light. One thing out of the
//              bag every few seconds. Takes a donut, a wheelie or a good jump to lose. When it has had everything, it stays on for the ride
// Food thrown at either one of them (toss.js) works at any time. With nothing on board, a bear you have bothered takes a piece of the truck home.
// Nobody is hurt by any of this. They always land on their feet. Sliders: T.gigs.pests. Words: pests in config/kart-gigs.json.
import * as THREE from 'three';
import { Parts } from './mesh.js';
import { DUMPSTER } from './bunplan.js';

const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k, dt) => 1 - Math.exp(-k * dt), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + R() * (b - a);
// where they sit on each truck (body space): an open bed, or up on the back of the roof. And what can come off it: [what, which side]
const BED = { flip: { dog: [0.12, 2.42, -1.75], bear: [0, 2.36, -1.95] }, truck: { dog: [0.1, 3.02, -1.25], bear: [0, 3.02, -1.5] } };
BED.shaken = BED.truck;

export function buildHungry(scene, { T, W, d, mat, phone, pets, life, houses, junk, fx, gigs, rigs, vehicle, cam, noise, sound, view, ui, words, beep, rumble, area, danger, honking, calm, shaken = () => {}, cheer = () => {} }) {
  const P = () => T.gigs.pests, Y = (x, z) => W.heightAt(x, z), hits = [], s = { who: null, st: 'none', t: 0, o: null, order: null, owe: 0, eat: 0, shake: 0, food: null, busy: 0, again: 0, told: {}, ate: 0, angry: false, lost: null, trail: [], from: null, hint: 0, wait: 0 };
  const root = new THREE.Group(); root.name = 'hungry'; scene.add(root); const V = new THREE.Vector3(), rig = () => rigs[vehicle()]?.(), body = () => { const r = rig(); return r?.sprung || r?.group; }, loose = [];
  const world = (a, b) => { const q = Math.sin(d.yaw), c = Math.cos(d.yaw); return [d.x + c * a + q * b, d.z - q * a + c * b]; }, local = (o) => { const q = Math.sin(d.yaw), c = Math.cos(d.yaw), x = o.x - d.x, z = o.z - d.z; return [x * c - z * q, x * q + z * c]; }, far = () => (s.o ? Math.hypot(s.o.x - d.x, s.o.z - d.z) : 1e9);
  const smell = () => 18 + 42 * clamp((gigs.carrying?.heat ?? 0) / 100), bed = () => (BED[vehicle()] || BED.truck)[s.who], isBear = () => s.who === 'bear';
  const say = (what, v = 1) => { const o = s.o; if (!o) return; const k = clamp(1.15 - far() / 42); if (isBear()) { if (k > 0.05) sound.roar?.((what === 'roar' ? 1 : 0.55) * k, what === 'happy' ? 1.35 : 1, what === 'roar' ? 'roar' : what === 'happy' ? 'groan' : 'growl'); } else if (what === 'yip') noise.yip(o.x, o.y + 0.5, o.z); else if (what === 'chomp') noise.chomp(o.x, o.y + 0.5, o.z); else if (what === 'growl') noise.growl(o.x, o.y + 0.5, o.z); else noise.bark(o.x, o.y + 0.6, o.z, v, 1, 1); };

  // ---------------------------------------------------------------- getting them, and giving them back
  function lend(who, x, z, yaw) {
    const o = who === 'dog' ? pets.dog : life.bear; if (who === 'dog') { pets.shut(); Object.assign(o, { hold: 0, hop: 0, vy: 0, fled: false, prize: null, cb: null }); } else Object.assign(o, { path: [], spin: 0 }); Object.assign(o, { st: 'lent', lent: step, x, z, y: Y(x, z), yaw, sp: 3, t: 0 }); o.g.visible = true; s.o = o; s.who = who;
  }
  function home() { const o = s.o; if (!o) return; const r = s.who === 'dog' ? pets.root : life.root; if (o.g.parent !== r) r.add(o.g); o.g.visible = false; o.g.rotation.set(0, o.yaw, 0); o.st = 'away'; o.lent = null; o.next = (s.who === 'dog' ? T.hood.dogEvery : T.life.bearEvery) * rnd(0.6, 1.4); }
  function clear() { weigh(0); if (s.o) home(); if (s.food) { root.remove(s.food); s.food = null; } if (s.bit) { s.bit.parent?.remove(s.bit); s.bit = null; } Object.assign(s, { who: null, st: 'none', o: null, t: 0, shake: 0, eat: 0, busy: 0, again: 0, angry: false, ate: 0, wait: 0 }); s.trail.length = 0; sign.style.display = 'none'; }
  const set = (st) => { s.st = st; s.t = 0; };
  // all that bear on the back bumper (truckdrive.js)
  function weigh(k) { if (k > 0) d.rider = { m: 0.85 * k, z: -2.6, pull: 1 - 0.32 * k, top: 1 - 0.24 * k, front: 1 - 0.3 * k }; else if (d.rider) d.rider = null; }

  // ---------------------------------------------------------------- who turns up, and where
  const clearAt = (x, z, r) => !W.collide(x, z, r, hits).length;
  function behind(l0, l1, r) { for (let i = 0; i < 24; i++) { const a = d.yaw + Math.PI + (R() - 0.5) * (i < 12 ? 1.1 : 2.4), l = rnd(l0, l1), x = d.x + Math.sin(a) * l, z = d.z + Math.cos(a) * l; if (clearAt(x, z, r) && !houses.list.some((o) => !o.hurt && x > o.x0 - 1 && x < o.x1 + 1 && z > o.z0 - 1 && z < o.z1 + 1)) return { x, z }; } return null; }
  function bearAt(force) {
    const l = Math.hypot(DUMPSTER.x - d.x, DUMPSTER.z - d.z); if (l > 9 && l < (force ? 60 : Math.min(48, smell()))) return { x: DUMPSTER.x + 1.9, z: DUMPSTER.z + 1.2, bin: true };
    const a = area(); if (force || a === 'woods' || a === 'farm') return behind(24, 32, 0.9); return null;
  }
  function come(who, force = false) {
    if (s.who || danger()) return false; if (who === 'dog') { if (pets.dog.st !== 'away' || life.bear.st !== 'away' && !force) return false; if (pets.send(1)) { s.who = 'dog'; s.o = pets.dog; set('door'); return true; } if (!force) return false; const p = behind(20, 28, 0.4); if (!p) return false; lend('dog', p.x, p.z, Math.atan2(d.x - p.x, d.z - p.z)); start(); return true; }
    if (!['away', 'gaze', 'wait', 'leave'].includes(life.bear.st) || pets.dog.st !== 'away' && !force) return false; const p = bearAt(force); if (!p) return false; lend('bear', p.x, p.z, Math.atan2(d.x - p.x, d.z - p.z)); start(); if (p.bin) { set('bin'); sound.bonk?.(0.9); } return true;
  }
  function start() { set('come'); s.trail.length = 0; s.shake = s.eat = s.again = s.ate = 0; say(isBear() ? 'roar' : 'bark'); if (!s.angry) ui.shout(...(isBear() ? ['A BEAR', 'IT CAN SMELL THAT'] : ['THE DOG', 'IT CAN SMELL THAT']), 1.8); }

  // ---------------------------------------------------------------- moving one. Straight at it, or the way you went if there is something in between. Never through a wall, and never under a wheel
  function go(o, tx, tz, v, dt, quick = 7) {
    o.sp += (v - o.sp) * ease(3.4, dt); const l = Math.hypot(tx - o.x, tz - o.z); o.yaw += wrap(Math.atan2(tx - o.x, tz - o.z) - o.yaw) * ease(l < 2 ? 12 : quick, dt); const k = Math.min(o.sp * dt, l); o.x += Math.sin(o.yaw) * k; o.z += Math.cos(o.yaw) * k; fend(o, dt); return l;
  }
  function fend(o, dt) {
    const r = isBear() ? 0.75 : 0.32; for (const c of W.collide(o.x, o.z, r, hits, o.y + 0.3)) { if (c.kind === 'bush' || c.c?.lip) continue; o.x += c.nx * c.depth; o.z += c.nz * c.depth; } for (const c of junk.list) { if (Math.abs(c.x - o.x) > 5 || Math.abs(c.z - o.z) > 5) continue; const q = junk.inside(c, o.x, o.z, r); if (q) { o.x += q.nx * q.depth; o.z += q.nz * q.depth; } }
    // out of the way of the truck: it sees it coming, and steps aside
    const [lx, lz] = local(o), HW = isBear() ? 2.3 : 1.95, HL = isBear() ? 3.5 : 3.1, side = Math.sign(lx) || 1, vf = d.vf || 0; if (vf > 5 && lz > HL && lz < HL + vf * 0.5 && Math.abs(lx) < HW + 0.5) { const [x, z] = world(side * (HW + 1.2), lz); o.x += (x - o.x) * ease(9, dt); o.z += (z - o.z) * ease(9, dt); }
    if (Math.abs(lx) < HW && Math.abs(lz) < HL && Math.abs((d.y || 0) - o.y) < 3) { const [x, z] = lz < -HL * 0.6 ? world(lx, -HL) : world(side * HW, lz); o.x += (x - o.x) * ease(22, dt); o.z += (z - o.z) * ease(22, dt); }
  }
  // after you: along the last of where you have been, if it is not close yet
  function chase(o, dt, S, tx, tz) {
    const l = far(); let ax = tx, az = tz; if (l > 9 && s.trail.length > 4) { let b = 0, m = 1e9; s.trail.forEach((p, i) => { const q = Math.hypot(p.x - o.x, p.z - o.z); if (q < m) { m = q; b = i; } }); const p = s.trail[Math.min(s.trail.length - 1, b + 4)]; if (m < 12) { ax = p.x; az = p.z; } }
    go(o, ax, az, l > 9 ? Math.max(S, Math.min(S * 1.35, d.speed * 1.08)) : Math.max(4, Math.min(S * 1.2, d.speed + 4)), dt);
  }
  // through the air, from a to b (b may be moving)
  function arc(o, dt, secs, high, to) { const k = clamp(s.t / secs), f = s.from, h = 4 * k * (1 - k) * high; to(V); o.x = f.x + (V.x - f.x) * k; o.z = f.z + (V.z - f.z) * k; o.y = f.y + (V.y - f.y) * k + h; return k >= 1; }

  // ---------------------------------------------------------------- one step. Gives back how it is to look (pets.js and life.js do the legs)
  const pose = { run: 0, open: 0.3, sit: 0, stand: 0, head: 0, wag: 1, wave: 0, reach: 0, ride: null, fly: false }, ride = { x: 0, y: 0, z: 0, yaw: 0, rx: 0 };
  function step(dt) {
    const o = s.o, p = P(), bear = isBear(), S = bear ? p.bearSpeed : p.dogSpeed; Object.assign(pose, { run: clamp((o.sp || 0) / 6), open: bear ? 0.35 : 0.35, sit: 0, stand: 0, head: 0, wag: 1, wave: 0, reach: 0, ride: null, fly: false }); s.t += dt; const l = far(), c = gigs.carrying;
    if (danger() && !['off', 'trot'].includes(s.st)) { if (s.st === 'on' || s.st === 'joy') off(); else set('trot'); }
    if (l > 120) { clear(); return pose; }
    if (s.st === 'bin') { pose.stand = 1; pose.wave = 1; pose.open = 0.6; pose.run = 0; o.yaw = Math.atan2(d.x - o.x, d.z - o.z); if (s.t > 1.3) set('come'); return pose; }
    if (s.st === 'come') {
      if (!s.angry && !c) { set('trot'); return pose; } const [bx, bz] = s.angry ? world(local(o)[0] > 0 ? 2.5 : -2.5, 0.2) : world(0, -3.4); chase(o, dt, S, bx, bz); pose.open = 0.5; if ((s.wait -= dt) < 0) { s.wait = bear ? 2.6 : rnd(0.5, 1); say('bark', clamp(0.5 + 6 / l)); } const q = Math.hypot(bx - o.x, bz - o.z);
      if (s.angry && q < 1.9 && d.speed < 9 && s.t > 0.6) { set('grab'); return pose; }
      if (!s.angry && s.t > 0.8 && !d.air && q < (bear ? 2 : 1.7) + 0.1 * d.speed && Math.abs(d.y - o.y) < 2.2 && !(d.over > 0)) { s.from = { x: o.x, y: o.y, z: o.z }; set('hop'); return pose; }
      if (s.t > (p.run ?? 17) || s.t > 5 && l > smell() + 22) { set('puff'); ui.shout(...(bear ? ['LOST THE BEAR', 'IT IS SITTING DOWN'] : ['LOST THE DOG', 'DINNER IS SAFE']), 1.8); } return pose;
    }
    if (s.st === 'hop') {
      pose.fly = true; pose.run = 0.6; pose.open = 0.7; o.yaw += wrap(d.yaw - o.yaw) * ease(9, dt); const b = body(), q = bed(); if (!b) { clear(); return pose; }
      if (arc(o, dt, bear ? 0.75 : 0.5, bear ? 0.9 : 1.3, (v) => b.localToWorld(v.set(...q)))) { b.add(o.g); set('on'); s.eat = 0; s.shake = 0; s.ate = 0; view.kick(bear ? 9 : 3); rumble(bear ? 1 : 0.4, bear ? 420 : 140); shaken(bear ? 1 : 0.3); if (bear) { sound.bonk?.(1); d.pv = (d.pv || 0) + 0.5; say('roar'); } else say('bark'); ui.shout(...(bear ? ['THERE IS A BEAR IN YOUR TRUCK', 'DONUT, WHEELIE OR A GOOD JUMP. OR FEED IT'] : ['THERE IS A DOG IN YOUR TRUCK', 'TURN HARD, JUMP, OR THROW IT SOMETHING']), 3); if (bear) tell('bear'); } return pose;
    }
    if (s.st === 'on' || s.st === 'joy') return aboard(dt, o, p, bear);
    if (s.st === 'off') {
      pose.fly = true; pose.run = 0.5; if (arc(o, dt, 0.62, 1.1, (v) => v.set(s.to.x, Y(s.to.x, s.to.z), s.to.z))) { o.sp = 4; fx.burst(o.x, o.y + 0.05, o.z, W.surfAt(o.x, o.z), bear ? 2 : 0.6); if (bear) { sound.paw?.(1); say('growl'); } else say(s.ate > 15 ? 'bark' : 'yip'); set(s.food ? 'fetch' : bear ? 'puff' : 'trot'); } return pose;
    }
    if (s.st === 'fetch') { const f = s.food; if (!f) { set('trot'); return pose; } pose.open = 0.5; if (go(o, f.position.x, f.position.z, S * 0.85, dt, 10) < (bear ? 1.2 : 0.75) || s.t > 8) { set('eat'); s.busy = bear ? p.bearBusy : p.dogBusy; } return pose; }
    if (s.st === 'eat') {
      pose.run = 0; pose.sit = bear ? 1 : 0.25; o.sp = 0; const f = s.food; pose.open = 0.35 + 0.35 * Math.sin(s.t * 13); pose.head = Math.sin(s.t * 5) * 0.2; pose.down = bear ? 0.5 : 0.9; if (f) { f.scale.setScalar(Math.max(0.05, 1 - 0.95 * s.t / s.busy)); if (R() < dt * 5) fx.emit(f.position.x, f.position.y + 0.2, f.position.z, rnd(-1.4, 1.4), rnd(1, 2.6), rnd(-1.4, 1.4), R() < 0.5 ? '#efc552' : '#c98a3a', 0.05, 0.8); } if ((s.wait -= dt) < 0) { s.wait = rnd(0.9, 1.8); say(bear ? 'happy' : 'chomp'); }
      if (s.t > s.busy) { if (f) root.remove(f); s.food = null; if (c && l < smell() && s.again < 1) { s.again++; set('come'); ui.shout(...(bear ? ['THE BEAR IS STILL HUNGRY', ''] : ['THE DOG IS STILL HUNGRY', '']), 1.6); } else set('trot'); } return pose;
    }
    if (s.st === 'puff') { pose.run = 0; pose.sit = 1; pose.wave = s.t > 0.8 ? 0.8 : 0; o.sp = 0; pose.open = 0.55 + 0.3 * Math.sin(s.t * 12); o.yaw += wrap(Math.atan2(d.x - o.x, d.z - o.z) - o.yaw) * ease(4, dt); if (s.t > 4) set('trot'); return pose; }
    // a piece of the truck. Both hands, one foot against the door
    if (s.st === 'grab') { const sd = local(o)[0] > 0 ? 1 : -1, [x, z] = world(sd * 2.35, 0.45); o.x += (x - o.x) * ease(14, dt); o.z += (z - o.z) * ease(14, dt); o.yaw += wrap(d.yaw - sd * 1.57 - o.yaw) * ease(10, dt); pose.run = 0; pose.stand = 1; pose.reach = 1; pose.open = 0.6; if (s.t > 0.95) { pull(sd); s.angry = false; set('trot'); } return pose; }
    // home, at a trot, tail up, and it does not look back
    { const a = Math.atan2(o.x - d.x, o.z - d.z); go(o, o.x + Math.sin(a) * 9, o.z + Math.cos(a) * 9, bear ? 6.5 : 7.5, dt, 3); pose.run = bear ? 1 : 0.8; if (s.t > 11 || s.t > 3 && l > 38) clear(); return pose; }
  }
  function aboard(dt, o, p, bear) {
    const b = bed(), c = gigs.carrying, slow = d.speed < 1.2; pose.run = 0; pose.ride = ride; ride.x = b[0]; ride.y = b[1]; ride.z = b[2]; const M = body(); if (!M || o.g.parent !== M) { clear(); return pose; } M.localToWorld(V.set(...b)); o.x = V.x; o.y = V.y; o.z = V.z;
    ride.yaw = bear ? Math.PI + Math.sin(s.t * 0.55) * 1.1 : Math.sin(s.t * 1.4) * 0.5 + (s.st === 'on' ? 0.9 : 0); ride.rx = bear ? 0 : 0; o.yaw = d.yaw + ride.yaw; if (bear) weigh(Math.min(1, s.t * 2)); pose.sit = 1;
    // ---- hanging on. The dog lets go in a hard turn or over any bump worth the name; the bear needs telling
    const lat = Math.abs(d.latAcc || 0), G = Math.max(0.1, bear ? p.bearGrip : p.dogGrip); let k = 0; if (bear) { if (d.donut > 0.5) k += 1 / 2.1; if (d.wh?.up && d.wh.a > 0.42) k += 1 / 1.3; if (d.airTime > 0.3) k += 1 / 0.45; } else { if (lat > 5 && d.speed > 5 || d.donut > 0.4) k += clamp((Math.max(lat, d.donut > 0.4 ? 9 : 0) - 3.6) / 5, 0.2, 1.4); if (d.airTime > 0.08) k += 1 / 0.1; if (d.wh?.up && d.wh.a > 0.35) k += 0.8; }
    s.shake = clamp(s.shake + (k ? k / G : bear ? -0.12 : -0.3) * dt, 0, 1); if (s.shake > 0.25) { pose.open = 0.9; ride.yaw += Math.sin(s.t * 30) * 0.1 * s.shake; ride.x += Math.sin(s.t * 23) * 0.12 * s.shake; } if (s.shake >= 1) { cheer(0.8); ui.shout(...(bear ? ['BEAR OVERBOARD', 'ON ITS FEET. IT IS WAVING'] : ['DOG OVERBOARD', 'ON ITS FEET. NO HARD FEELINGS']), 2.4); off(); return pose; }
    if (s.st === 'joy') {
      // nothing left to eat. It is a nice day, and it is going your way
      pose.wave = bear ? 1 : 0; pose.open = bear ? 0.3 + 0.2 * Math.sin(s.t * 3) : 0.6; if ((s.wait -= dt) < 0) { s.wait = rnd(4, 8); say('happy'); cheer(0.4); } s.still = slow ? (s.still || 0) + dt : 0; if (s.still > 1.4 && s.t > 2 || !bear && s.t > 1.2 || s.t > 150) { if (bear) ui.shout('THIS IS ITS STOP', 'IT DID NOT TIP', 2.2); off(); } return pose;
    }
    if (!c) { if (bear && s.ate) { set('joy'); s.wait = 1; s.still = 0; } else if (s.ate) { set('joy'); s.still = 0; } else off(); return pose; }
    if (bear) {
      const E = Math.max(0.5, p.bearEats); s.eat += dt; const u = s.eat % E; pose.reach = u > E - 0.9 ? 1 : 0; pose.open = u < 0.9 && s.eat > E ? 0.4 + 0.4 * Math.sin(s.t * 16) : u > E - 0.9 ? 0.8 : 0.2; pose.head = pose.reach ? 0.35 : 0;
      if (s.eat >= E * (s.ate + 1)) { s.ate++; const it = gigs.take('bear'), n = { fries: 'THE FRIES', drink: 'THE DRINK' }[it] || 'THE MEAL'; say('chomp'); say('growl'); noise.chomp(o.x, o.y + 1, o.z); rumble(0.5, 160); crumbs(10); if (it && gigs.carrying) ui.shout(`THERE GO ${n}`, 'THE BEAR IS VERY GRATEFUL', 1.8); }
    } else {
      const v = p.dogEats * dt; s.ate += v; gigs.nibble(v, 'dog'); pose.sit = 0; pose.down = 0.75 + 0.25 * Math.sin(s.t * 15); pose.open = 0.4 + 0.4 * Math.sin(s.t * 17); pose.wag = 2; if (R() < dt * 9) crumbs(1); if ((s.wait -= dt) < 0) { s.wait = rnd(0.7, 1.5); say('chomp'); }
    }
    return pose;
  }
  const crumbs = (n) => { for (let i = 0; i < n; i++) fx.emit(s.o.x, s.o.y + 0.5, s.o.z, d.vx * 0.9 + rnd(-1.5, 1.5), (d.vy || 0) + rnd(1, 3), d.vz * 0.9 + rnd(-1.5, 1.5), R() < 0.5 ? '#efc552' : R() < 0.5 ? '#c98a3a' : '#c4261d', 0.05 + R() * 0.03, 0.9); };
  // off it goes: a jump, and always onto its feet
  function off(to = null) {
    const o = s.o; if (!o) return; const r = s.who === 'dog' ? pets.root : life.root; r.add(o.g); weigh(0); const sd = (d.latAcc || 0) > 0 ? -1 : 1, was = s.ate; let [x, z] = world(sd * (isBear() ? 4.2 : 3.4), -2.2); x += d.vx * 0.45; z += d.vz * 0.45; for (const c of W.collide(x, z, 1, hits)) { x += c.nx * c.depth; z += c.nz * c.depth; }
    if (to) { const a = Math.atan2(to.x - d.x, to.z - d.z); x = d.x + Math.sin(a) * 4.5 + d.vx * 0.4; z = d.z + Math.cos(a) * 4.5 + d.vz * 0.4; } s.from = { x: o.x, y: o.y, z: o.z }; s.to = { x, z }; s.ate = was; if (s.who === 'dog' && was > 12) tell('dog'); set('off');
  }
  const tell = (who) => { const t = words[who]?.says; if (!t || s.told[who] > 0) return; s.told[who] = 300; setTimeout(() => beep(t), who === 'bear' ? 2600 : 1400); };

  // ---------------------------------------------------------------- food, thrown (toss.js): to = where it came down, m = the thing itself
  function bait(to, m) { root.add(m); loose.push({ m, t: 0 }); if (!s.o || !['come', 'hop', 'on', 'joy', 'puff', 'bin', 'trot'].includes(s.st)) return false; const l = Math.hypot(to.x - s.o.x, to.z - s.o.z), on1 = s.st === 'on' || s.st === 'joy' || s.st === 'hop'; if (!on1 && l > 17) return false; loose.pop(); if (s.food) root.remove(s.food); s.food = m; ui.shout(...(isBear() ? ['THE BEAR IS BUSY', 'GO'] : ['GOOD DOG', 'IT WILL BE A WHILE']), 2); if (s.st === 'on' || s.st === 'joy') off(to); else if (s.st === 'hop') { s.from = { x: s.o.x, y: s.o.y, z: s.o.z }; s.to = { x: to.x, z: to.z }; set('off'); } else set('fetch'); return true; }
  // what TOSS is for, just now. first = before any house
  const aimAt = { x: 0, y: 0, z: 0, first: false, who: '' }; function prey() {
    if (!gigs.carrying || !s.o) return null; aimAt.who = s.who; if (s.st === 'on') { const sd = (s.side ||= 1), [x, z] = world(sd * 8.5, -7); Object.assign(aimAt, { x, z, y: Y(x, z), first: true }); return aimAt; }
    if (s.st !== 'come') return null; const l = far(); if (l > 30) return null; const k = clamp(l / 16, 0, 0.9) * Math.min(s.o.sp, 12), n = Math.max(6, l - k * 0.9), ux = (s.o.x - d.x) / (l || 1), uz = (s.o.z - d.z) / (l || 1); Object.assign(aimAt, { x: d.x + ux * n, z: d.z + uz * n, y: Y(d.x + ux * n, d.z + uz * n), first: l < 15 }); return aimAt;
  }

  // ---------------------------------------------------------------- a bear that has been bothered, and no dinner to be had: a piece of the truck
  const MIRROR = { truck: (sd) => [[sd * 1.16, 2.95, 0.5, 0.34], [sd * 1.0, 2.86, 0.5, 0.2]], shaken: (sd) => [[sd * 1.16, 2.95, 0.5, 0.34], [sd * 1.0, 2.86, 0.5, 0.2]] };
  function pull(sd) {
    const v = vehicle(), gate = v === 'flip', r = rig(); if (!r || s.lost) return; const P1 = new Parts(); s.lost = { v, undo: null };
    if (gate) { const b = body().getObjectByName('tailgate'), k = b?.scale.clone(); b?.scale.setScalar(0.0001); s.lost.undo = () => b?.scale.copy(k); } else s.lost.undo = sink(r.sprung || r.group, MIRROR[v](sd));
    if (gate) { P1.box(1.9, 0.72, 0.09, '#3a1a5e', [0, 0, 0]); P1.box(1.9, 0.1, 0.1, '#9be022', [0, 0.05, 0.01]); } else { P1.box(0.42, 0.3, 0.1, '#c9ccd0', [0, 0, 0]); P1.box(0.36, 0.24, 0.02, '#8fb4c6', [0, 0, 0.055]); P1.box(0.3, 0.05, 0.05, '#2a2724', [-0.3, -0.06, 0]); }
    const m = P1.mesh(mat); m.castShadow = !phone; m.position.set(0, -0.12, 0.42); m.scale.setScalar(0.85); s.o.head.add(m); s.bit = m; const w = words.bear[gate ? 'gate' : 'bit']; gigs.earn(-Math.min(15, gigs.book.cash)); ui.shout(w[0], `${w[1]}. -$15. ANOTHER ONE IS AT THE GARAGE`, 3.4); sound.bonk?.(1); noise.chomp(d.x, d.y + 2, d.z); view.kick(5); rumble(0.8, 220); for (let i = 0; i < 12; i++) fx.emit(s.o.x, s.o.y + 2, s.o.z, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), '#c9ccd0', 0.06, 0.9);
  }
  // fold whatever is within r of a point into that point, and a way to put it back
  function sink(g, pts) { const un = []; if (!pts.length) return null; g.updateWorldMatrix(true, true); const I = new THREE.Matrix4(), v = new THREE.Vector3(); g.traverse((m) => { const p = m.geometry?.attributes?.position; if (!p || !m.isMesh) return; m.updateWorldMatrix(true, false); I.copy(g.matrixWorld).invert().multiply(m.matrixWorld); const old = []; const J = I.clone().invert(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(I); for (const [x, y, z, r] of pts) if ((v.x - x) ** 2 + (v.y - y) ** 2 + (v.z - z) ** 2 < r * r) { old.push(i, p.getX(i), p.getY(i), p.getZ(i)); v.set(x * 0.9, y - 0.05, z).applyMatrix4(J); p.setXYZ(i, v.x, v.y, v.z); break; } } if (old.length) { p.needsUpdate = true; un.push(() => { for (let i = 0; i < old.length; i += 4) p.setXYZ(old[i], old[i + 1], old[i + 2], old[i + 3]); p.needsUpdate = true; }); } }); return () => un.forEach((f) => f()); }
  function mend(quiet) { const l = s.lost; if (!l) return; l.undo?.(); s.lost = null; if (!quiet) ui.shout('GOOD AS NEW', 'THE BEAR KEEPS THE OLD ONE', 2); }
  let bother = 0; function bothered(dt) {
    const b = life.bear; bother = Math.max(0, bother - dt); if (s.who || gigs.carrying || s.lost || bother > 0 || !['wait', 'gaze', 'leave', 'puff'].includes(b.st) || danger()) return; const l = Math.hypot(b.x - d.x, b.z - d.z); if (!(l < 16 && honking() || l < 5.5 && d.speed > 7)) return;
    bother = 40; s.angry = true; lend('bear', b.x, b.z, b.yaw); start(); ui.shout('NOW YOU HAVE DONE IT', 'IT WAS HAVING A NICE DAY', 2.2);
  }

  // ---------------------------------------------------------------- where it is coming from: a road sign, at the edge of the screen
  const sign = document.createElement('div'); sign.id = 'pestsign'; sign.innerHTML = '<canvas width="168" height="168"></canvas>'; document.body.append(sign); const css = document.createElement('style'); css.textContent = '#pestsign { position: fixed; z-index: 3; width: 104px; height: 104px; margin: -52px 0 0 -52px; display: none; pointer-events: none; filter: drop-shadow(0 3px 3px rgba(0,0,0,.45)); } #pestsign canvas { width: 100%; height: 100%; display: block; } .screen #pestsign, .filming #pestsign, .showing #pestsign { display: none !important; } @media (max-width: 560px), (max-height: 460px) { #pestsign { width: 62px; height: 62px; margin: -31px 0 0 -31px; } }'; document.head.append(css);
  const pg = sign.firstChild.getContext('2d'); let drew = ''; function paint(who, a) {
    const key = `${who}${Math.round(a * 12)}`; if (key === drew) return; drew = key; const g = pg; g.clearRect(0, 0, 168, 168); g.save(); g.translate(84, 84);
    // the arrow sticks out of the side it is on
    g.save(); g.rotate(a); g.fillStyle = '#17130c'; g.beginPath(); g.moveTo(-25, -50); g.lineTo(0, -82); g.lineTo(25, -50); g.fill(); g.fillStyle = '#c4261d'; g.beginPath(); g.moveTo(-15, -54); g.lineTo(0, -73); g.lineTo(15, -54); g.fill(); g.restore();
    g.save(); g.rotate(Math.PI / 4); for (const [r, c] of [[43, '#17130c'], [39, '#ffc81f'], [34, '#17130c'], [31.5, '#ffc81f']]) { g.fillStyle = c; g.beginPath(); g.roundRect(-r, -r, r * 2, r * 2, 9); g.fill(); } g.restore(); g.fillStyle = '#17130c'; const e = (x, y, rx, ry, q = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, q, 0, 7); g.fill(); };
    if (who === 'dog') { e(0, 12, 14, 11); for (const [x, y, q] of [[-18, -3, -0.5], [-7, -14, -0.15], [7, -14, 0.15], [18, -3, 0.5]]) e(x, y, 5.6, 8, q); }
    else { e(0, 10, 20, 13); for (let i = -2; i <= 2; i++) { const x = i * 10.5, y = -9 - (2 - Math.abs(i)) * 3.4; e(x, y, 5.2, 6.4, i * 0.12); g.beginPath(); g.moveTo(x - 2.4, y - 8); g.lineTo(x + i * 0.7, y - 18); g.lineTo(x + 2.4, y - 8); g.fill(); } } g.restore();
  }
  function warn(time) {
    const show = s.o && (s.st === 'come' || s.st === 'door' || s.st === 'bin') && !s.hidden; if (!show) { if (sign.style.display !== 'none') sign.style.display = 'none'; return; } const e = cam.matrixWorld.elements, ax = s.o.x - e[12], az = s.o.z - e[14], f = -(ax * e[8] + az * e[10]), r = ax * e[0] + az * e[2], a = Math.atan2(r, f), l = far(); let x = 0.5 + Math.sin(a) * 0.47, y = 0.5 - Math.cos(a) * 0.4; x = clamp(x, 0.07, 0.93); y = clamp(y, 0.27, 0.66); if (Math.abs(a) < 0.5) y = 0.27;
    paint(s.who, a); const k = 1 + Math.sin(time * (l < 12 ? 16 : 8)) * 0.07; sign.style.display = 'block'; sign.style.left = `${(x * 100).toFixed(1)}%`; sign.style.top = `${(y * 100).toFixed(1)}%`; sign.style.transform = `scale(${(k * clamp(1.25 - l / 90, 0.7, 1.15)).toFixed(3)})`;
  }

  // ---------------------------------------------------------------- every frame, before pets.js and life.js move anything
  let time = 0; function update(dt, on) {
    time += dt; for (const k in s.told) s.told[k] -= dt; for (const q of [...loose]) if ((q.t += dt) > 30 && Math.hypot(q.m.position.x - d.x, q.m.position.z - d.z) > 12 || q.t > 90) { root.remove(q.m); loose.splice(loose.indexOf(q), 1); } if (!on) { if (s.who) clear(); s.order = null; return; }
    { const t = s.trail, c = t[t.length - 1]; if (!c || Math.hypot(d.x - c.x, d.z - c.z) > 1.5) { t.push({ x: d.x, z: d.z }); if (t.length > 60) t.shift(); } }
    // a fresh order on board: is anybody going to want it?
    const c = gigs.carrying, p = P(); if (c !== s.order) { s.order = c; if (c && !c.pest && p.on && gigs.book.fed >= 2 && !c.quietly) { s.owe += p.often; if (R() < s.owe) { s.owe -= 1; c.pest = R() < (p.bears ?? 0.45) ? 'bear' : 'dog'; } } }
    if (s.st === 'door') { if (pets.dog.st === 'chase') { const o = pets.dog; lend('dog', o.x, o.z, o.yaw); start(); } else if (pets.dog.st === 'away' || pets.dog.st === 'home') clear(); }
    if (c?.pest && !c.pestT && !s.who && p.on && !danger() && !d.air && (s.wait -= dt) < 0) { s.wait = 0.5; if (come(c.pest)) c.pestT = 1; }
    bothered(dt); if (s.lost && (s.lost.v !== vehicle() || calm())) mend(s.lost.v !== vehicle()); warn(time);
  }
  return { s, root, update, clear, bait, prey, come, mend, pull, get active() { return !!s.who; }, get aboard() { return s.st === 'on' || s.st === 'joy'; },
    // for the tuning panel: this one, now, whatever it takes
    send(who) { clear(); if (!gigs.carrying) { gigs.test.start('combo'); gigs.test.carry(); } s.order = gigs.carrying; if (s.order) { s.order.pest = who; s.order.pestT = 1; } if (who === 'bear' && life.bear.st !== 'away') { life.bear.st = 'away'; life.bear.g.visible = false; } if (who === 'dog') pets.reset(); return come(who, true); } };
}
