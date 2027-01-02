// REEL MODE: the scenes. Each is 6 to 8 seconds with its best moment around second 4. Times are in seconds from where the recording starts; before that
// is the run-up (lead), which happens and is not recorded.
//   load(A)      what it needs first (waits are allowed here, and only here)
//   start(A)     where everything stands
//   act(t, A)    what happens at a time (once(t, when) is true once)
//   drive(t, A)  which buttons are pressed: steer -1..1 (1 = right), gas and brake 0..1, turbo, hand, horn, fine (the gas is a trigger: how far it is in counts)
//   slow(t, A)   how fast time goes: 1, or less for slow motion
//   roll         the truck stands at its start while the place is built, and goes this long before the recording starts
//   wait         where it stands meanwhile, if that is somewhere else
//   day          until then the light stays as it was at the waiting place (the game goes by where the truck is, and the camera can be outside a tunnel)
//   clear        pieces of houses nearer to the lens than m metres are left out of the picture
//   expose(t, A) how far the lens is open: 1 = as the game has it
//   cam(t, A)    where the camera is: eye, at, fov (the lens, upright in degrees), shake, roll
// A is the take: A.d the truck, A.K the game, A.tall = the upright picture. A.by(ahead, left, up) is a place next to the truck.
const once = (t, when) => t >= when - 1e-6 && t < when + 1 / 60 - 1e-6;

// a lens that keeps something this big (half of it, in metres) the same size, as somebody with a zoom would
const zoom = (eye, at, half, lo, hi) => Math.max(lo, Math.min(hi, 114.6 * Math.atan(half / Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]))));
// the steering that keeps it on a line: through x, z and heading that way
const line = (d, x, z, yaw, k = 0.09) => { const h = Math.atan2(Math.sin(d.yaw - yaw), Math.cos(d.yaw - yaw)), off = (d.z - z) * Math.sin(yaw) - (d.x - x) * Math.cos(yaw); return Math.max(-1, Math.min(1, h * 1.3 - off * k)); };
// (what the game draws to help you aim is not for the film)
const unmarked = (A, which) => A.K.view.cam.parent.traverse((o) => { if (o.isMesh && ![].concat(o.material).some((m) => !which(m, o))) o.layers.disableAll(); });
// the same, round a bend to the left: through the middle of it, so far out. ff = how far the wheel is turned for a start
const bend = (d, x, z, r, ff) => { const a = d.yaw - Math.atan2(d.z - z, x - d.x); return Math.max(-1, Math.min(1, Math.atan2(Math.sin(a), Math.cos(a)) * 1.3 - (Math.hypot(d.x - x, d.z - z) - r) * 0.09 - ff)); };
const flip = (A) => { A.K.ride('flip', true); A.K.T.hood.traffic = 0; };

const DOOR = { x: 10.725, z: 16.4 };
export const SCENES = [
  // ------------------------------------------------------------------------------------------------ 1
  { id: 1, file: '01-garage-door', title: 'THROUGH THE GARAGE DOOR', note: 'Camera low on the driveway', secs: 7.5, clear: { m: 2.9, of: (A) => [A.K.garage.o] }, lead: 0.4, at: { x: DOOR.x, z: 9, yaw: 0, speed: 0 },
    load(A) { const { K, W } = A, s = JSON.parse(W.localStorage.getItem('pda.truck')); delete s.opened; W.localStorage.setItem('pda.truck', JSON.stringify(s)); K.garage.s.open = null; K.garage.look('truck'); K.ride('flip', true); },
    start(A) { const { K } = A; let dim = 1; Object.defineProperty(K.reveal.s, 'dim', { configurable: true, get: () => dim, set: (v) => { dim = Math.max(0.62, v); } });          // (broad daylight: the game makes it darker here than the reel wants)
      K.opener.keys(); K.garage.s.keys = false; K.garage.s.pick = -1; A.out = 0; A.off = false; },
    act(t, A) { const o = A.K.opener; if (once(t, 1)) o.start('flip'); if (!A.out && t > 1 && o.s.st === 'out') { A.out = t; o.s.st = 'off'; } if (A.out && !A.off && t > A.out + 1.25) { A.off = true; A.K.garage.bow.drop(); } },
    drive(t, A) { const u = A.out ? t - A.out : -1; return u < 0 ? {} : u < 1.5 ? { gas: u < 1.1 ? 1 : 0, turbo: u > 0.3 && u < 0.95 } : { brake: u < 1.9 ? 1 : 0, steer: 1, hand: u > 1.75, gas: u > 2.6 ? 1 : 0 }; },
    cam(t, A) { const { d, tall, lerp, sm } = A, k = sm(0, 4, t), u = A.out ? t - A.out : -1, away = sm(1.25, 3, u), side = tall ? 3.4 : 3.5, eye = [DOOR.x + lerp(side, side - 1, away), lerp(0.7, 1.15, away), lerp(33, 27.5, k) + (tall ? 5 : 9) * away], on = sm(0.1, 0.75, u), door = [DOOR.x + (tall ? 0 : 0.5), tall ? 4.2 : 2.9, DOOR.z];
      return { eye, at: [lerp(door[0], d.x, on), lerp(door[1], d.y + 1.75, on), lerp(door[2], d.z, on)], fov: lerp(tall ? 62 : 50, tall ? 86 : 74, sm(0.3, 1.15, u)) - (tall ? 12 : 30) * sm(1.5, 2.5, u), shake: u < 0 ? 0.25 * sm(1.6, 4, t) : 1.1 * Math.exp(-u * 2) }; } },
  // ------------------------------------------------------------------------------------------------ 2
  { id: 2, file: '02-nitro-wheelie', title: 'FLIP TOP, ON ITS BACK WHEELS', note: 'Camera right beside it', secs: 7.5, lead: 0.3, at: { x: 30, z: 35, yaw: -Math.PI / 2, speed: 9 },
    load(A) { A.K.ride('flip', true); A.K.T.hood.traffic = 0; },
    // (up with the nitro, held where it balances, then all of it until the bumper scrapes, and off in time)
    drive(t, A) { const deg = A.d.pitch * 57.3, hot = t > 0.1 && (t < 1.3 || (t > 2.9 && t < 4.35) || (t < 6.1 && deg < 45)); return { fine: t > 0.7, gas: t > 6.3 ? 0.1 : t < 0.7 ? 1 : 0.85, turbo: hot }; },
    cam(t, A) { const { tall, lerp, sm } = A, a = sm(0.2, 2.4, t), b = sm(2.6, 6.4, t); A.yaw = -Math.PI / 2; const eye = A.by(lerp(lerp(9, 1.8, a), -6.4, b), tall ? lerp(6.4, 9, a) : lerp(5.4, 6.3, a), 0), at = A.by(lerp(0.6, tall ? -1.9 : -0.9, a), 0, lerp(lerp(2.0, 1.95, a), 1.85, sm(5.6, 7, t))); eye[1] = lerp(0.7, 0.95, b); return { eye, at, fov: tall ? 80 : 72, shake: 0.35 + 0.5 * A.d.wh.scrape }; } },
  // ------------------------------------------------------------------------------------------------ 3
  { id: 3, file: '03-huge-jump', title: 'OVER EASY, AND OVER THE CAMERA', note: 'Camera under the ramp', secs: 7.5, lead: 4.4, roll: 0.3, at: { x: 417, z: -419.5, yaw: -Math.PI / 2, speed: 5 }, load: flip,
    drive(t, A) { const { d } = A; return t < -0.3 ? { brake: 1 } : t > 5 ? { gas: 0.8, steer: t > 5.3 ? -0.8 : 0 } : { gas: 1, turbo: t > 1.5 && t < 2.9, steer: d.air ? 0 : (d.z + 419.5) * 0.05 }; },
    cam(t, A) { const { d, tall, lerp, sm } = A, k = sm(2.9, 5, t), in1 = sm(0.9, 2.5, t), eye = [lerp(371.5, 366, k), -20.9, lerp(lerp(-401, -415.2, in1), -411.5, k)], at = [Math.min(d.x, lerp(412, 386, sm(0.9, 2.1, t))), Math.max(d.y + 1.4, lerp(-20, -17.5, in1)), d.z]; return { eye, at, fov: zoom(eye, at, tall ? 7 : 4.4, 17, tall ? 84 : 74) }; } },
  // ------------------------------------------------------------------------------------------------ 4
  { id: 4, file: '04-backflip', title: 'THE BACKFLIP WALL', note: 'In slow motion, and nobody in their seat', secs: 7.5, lead: 4.3, roll: 0.3, at: { x: 287, z: -393, yaw: Math.PI / 2, speed: 12 }, load: flip, start(A) { A.off = A.land = A.air = 0; },
    act(t, A) { const { d, K } = A; K.arena.cheer = Math.max(K.arena.cheer, t > 1 ? 1.2 : 0.7); if (!A.off && d.air && t > 1) A.off = t; if (A.off && !A.land) { A.air += A.slow / 60; if (!d.air && A.air > 0.6) A.land = t; } },
    slow: (t, A) => (A.off && !(A.land && t > A.land + 0.3) ? 0.36 : 1),
    drive(t, A) { const { d } = A; return t < -0.3 ? { brake: 1 } : d.wall1 ? { gas: 1 } : A.off && d.air ? { brake: A.air > 0.9 ? 1 : 0 } : A.land ? { gas: 0.3, fine: true } : { gas: d.speed < 12 ? 1 : 0.2, fine: true }; },
    cam(t, A) { const { d, tall, lerp, sm } = A, up = sm(1.2, 2.2, t) * (1 - sm(4.1, 6.2, t)), k = sm(0.6, 2, t), b = sm(2, 6.4, t), eye = [lerp(lerp(303.5, 311, k), 317, b), lerp(-21, -14.6, up), lerp(lerp(-383, -379.5, k), -381.5, b)], at = [Math.min(d.x + (d.ox || 0) + 0.3, 319), Math.max(d.y + (d.oy || 0) + 1.5, -19.6), d.z]; return { eye, at, fov: zoom(eye, at, tall ? 7 : 4.4, 30, tall ? 84 : 66) }; } },
  // ------------------------------------------------------------------------------------------------ 5
  { id: 5, file: '05-mud-donut', title: 'A DONUT IN THE PIT', note: 'The camera goes round the other way', secs: 7.5, lead: 4.9, roll: 0.7, at: { x: 387, z: -383, yaw: Math.PI / 2, speed: 0 }, load(A) { flip(A); A.K.T.flip.dirt = 0.22; A.K.T.mud.build = 0.3; },          // (as much mud as there is in the game, and you would not see the truck)
    act(t, A) { const { d } = A; if (t < 0) { A.cx = d.x; A.cz = d.z; } A.cx += (d.x - A.cx) * 0.06; A.cz += (d.z - A.cz) * 0.06; A.K.arena.cheer = Math.max(A.K.arena.cheer, 0.7); },
    drive: (t) => (t < -0.7 ? { brake: 1 } : { gas: 1, steer: 1 }),
    cam(t, A) { const { d, tall, lerp, sm } = A, a = 0.2 + 0.55 * t, r = lerp(8.8, 7, sm(1, 4, t)); return { eye: [A.cx + Math.sin(a) * r, d.y + lerp(2.4, 1.7, sm(1, 4, t)), A.cz + Math.cos(a) * r], at: [A.cx, d.y + 1.35, A.cz], fov: tall ? 84 : 62, shake: 0.5 }; } },
  // ------------------------------------------------------------------------------------------------ 6
  { id: 6, file: '06-car-crush', title: 'FIVE CARS AND AN RV', note: 'Right beside the wheels', secs: 7.5, lead: 4.3, roll: 0.3, at: { x: -263, z: -118, yaw: Math.PI / 2, speed: 10 }, load: flip,
    start(A) { const { K } = A, E = Math.PI / 2; [['hatch', 0, 0.05], ['sedan', 2.1, -0.05], ['wagon', 4.2, 0.04], ['pickup', 6.3, -0.04], ['pvan', 8.4, 0.04], ['rv', 24, 0]].forEach(([n, x, y]) => K.junk.spawn(n, { x: -234 + x, z: -118, yaw: E + y }, 0)); },
    drive: (t, A) => (t < -0.3 ? { brake: 1 } : A.d.x > -198 ? { brake: 0.5, steer: 0.6 } : { gas: A.d.x < -224 && A.d.speed > 14.5 ? 0.3 : 1, fine: A.d.x < -224, turbo: A.d.x > -224, steer: line(A.d, 0, -118, Math.PI / 2) }),
    cam(t, A) { const { d, tall, lerp, sm } = A, k = sm(-244, -218, d.x), far = Math.max(Math.min(d.x + lerp(3.5, 10, k), -200.5), d.x - 3), z = -118 + lerp(tall ? 9.5 : 7, tall ? 10.5 : 7.8, k), eye = [far, A.K.W.heightAt(far, z) + lerp(0.9, 1.5, k), z], at = [d.x + lerp(1.6, 0.6, k), d.y + 1.3, d.z]; return { eye, at, fov: tall ? 82 : 60, shake: 0.3 }; } },
  // ------------------------------------------------------------------------------------------------ 7
  { id: 7, file: '07-plow-house', title: 'THE PLOW COMES HOME', note: 'Camera in the living room', secs: 7.5, lead: 4.3, roll: 0.3, at: { x: 21, z: 58.3, yaw: Math.PI / 2, speed: 0 },
    load(A) { flip(A); const g = A.K.jobs.gear; g.unlock('plow'); g.choose('plow'); },
    start(A) { const { K } = A; K.jobs.gear.plow.set(true); K.houses.make(K.houses.list[12]); },
    clear: { m: 1.7, of: (A) => A.K.houses.list.slice(12, 15) }, expose: (t, A) => A.lerp(2.1, 1, A.sm(49, 58, A.d.x)),          // (a camera in a dark room opens up, and closes again when the wall is gone)
    drive: (t, A) => (t < 0.45 ? { brake: 1 } : { gas: 1, turbo: A.d.x > 30 && A.d.x < 60, steer: line(A.d, 0, 58.3, Math.PI / 2) }),
    cam(t, A) { const { d, tall, lerp, sm } = A, k = sm(49, 56, d.x), eye = [Math.max(lerp(49.3, 48.5, sm(0, 3.4, t)), d.x - 7.5), lerp(1.35, 1.9, k), lerp(63.4, 58.6, k)], at = [lerp(45.6, d.x, sm(38, 46, d.x)), lerp(1.45, d.y + 1.5, sm(38, 46, d.x)), lerp(58.6, d.z, sm(38, 46, d.x))]; return { eye, at, fov: tall ? 88 : 74, shake: 0.4 }; } },
  // ------------------------------------------------------------------------------------------------ 8
  { id: 8, file: '08-wrecking-ball', title: 'HALF A DUPLEX', note: 'The other half is not ours', secs: 7.5, lead: 12, at: { x: 31.6, z: 122.6, yaw: Math.PI, speed: 0 }, load: flip,
    start(A) { const { K } = A; A.demo = K.jobs.mods.demo; K.gigs.test.start('duplex'); unmarked(A, (m) => m.polygonOffset && m.transparent && !m.depthWrite && m.isMeshBasicMaterial && m.polygonOffsetFactor <= -3); },
    // (the crane goes up and the ball comes down before the recording starts, pointing away from the house)
    act(t, A) { const { K } = A; if (once(t, -11)) K.jobs.test('fit'); if (once(t, -10.5)) K.reset(A.demo.spot('duplex', 0)); if (once(t, -9.5)) K.jobs.anchor(); },
    drive(t, A) { const { B } = A.demo.crane, high = B.p.y - A.K.W.heightAt(B.p.x, B.p.z); return { hand: true, rig: { turn: t > -0.4 && t < 5 ? -1 : 0, out: t > -6.8 && t < -0.5 && A.demo.crane.s.r > 7.2 ? -0.7 : 0, up: t > -6.8 && t < -0.5 && high > 1.7 ? -0.5 : 0, spin: 0 } }; },
    cam(t, A) { const { tall } = A; return { eye: tall ? [17.2, 2, 132.8] : [18.2, 1.8, 132.6], at: tall ? [30, 4.2, 128.3] : [30, 3.6, 128.3], fov: tall ? 92 : 62, shake: 0.3 }; } },
  // ------------------------------------------------------------------------------------------------ 9
  { id: 9, file: '09-wedding-cake', title: 'TIERS OF JOY', note: 'Five tiers, one corner', secs: 7.5, lead: 4.3, roll: 0.3, at: { x: 127, z: 71.5, yaw: 0, speed: 9 }, load: flip,
    start(A) { const { K } = A; K.gigs.test.start('cake'); K.jobs.test('fit'); A.cake = K.jobs.mods.cake; },
    act(t, A) { if (once(t, -0.3)) A.cake.test.full(); },
    // (one metre a second faster and there are four)
    drive(t, A) { const { d } = A; return t < -0.3 ? { hand: true } : { gas: d.speed < 9 ? 0.7 : 0.05, fine: true, steer: d.z < 95 ? line(d, 127, 0, 0) : d.x < 148 ? bend(d, 149, 96, 22, 0.35) : line(d, 0, 118, Math.PI / 2) }; },
    cam(t, A) { const { tall, lerp, sm } = A, k = sm(0.6, 5, t); return { eye: A.by(lerp(-5.6, tall ? -8 : -7, k), lerp(-4.6, 0.7, k), lerp(2.9, 3.6, k)), at: A.by(-0.8, 0, 2.35), fov: tall ? 74 : 55, shake: 0.3 }; } },
  // ------------------------------------------------------------------------------------------------ 10
  { id: 10, file: '10-burger-toss', title: 'ONE COMBO MEAL, DELIVERED', note: 'Out of the window, onto the mat. Without stopping', secs: 7.5, lead: 4.3, roll: 0.3, at: { x: -34.2, z: 121, yaw: Math.PI / 2, speed: 8 }, load: flip,
    start(A) { const { K } = A, T = K.toss; K.gigs.test.start('combo'); K.gigs.test.carry(); const o = K.gigs.s.job; A.to = T.stops.find((q) => q.no === 266); o.stops[0] = A.to; T.set(o.stops, 0); A.held = A.off = A.land = 0; unmarked(A, (m, o2) => o2.parent === T.root && m.isMeshBasicMaterial && !m.map && (o2.isInstancedMesh || o2.geometry.type === 'RingGeometry')); },
    // (the throw button is held until it lines up with the mat, and let go)
    act(t, A) { const { K, d } = A, T = K.toss, a = T.s.aim; if (!A.held && d.x > A.to.f.x - 14) { A.held = true; K.gigs.toss(true); } else if (A.held && !A.off && a?.to?.zone === 'mat') { A.off = t; K.gigs.toss(false); } if (A.off && !A.land && T.s.st !== 'fly') A.land = t; },
    slow: (t, A) => (A.off && !(A.land && t > A.land + 0.15) ? 0.7 : 1),
    drive: (t, A) => (t < -0.3 ? { hand: true } : { gas: A.d.speed < 8 ? 0.8 : 0.1, fine: true, steer: line(A.d, 0, 121, Math.PI / 2) }),
    cam(t, A) { const { d, tall, lerp, sm } = A, T = A.K.toss, f = A.to.f, b = T.s.bag?.position, u = A.off ? sm(0.2, 1, (t - A.off) / 2.5) : 0, k = A.land ? sm(0, 1.6, t - A.land) : 0, y = A.K.W.heightAt(f.x - 5, f.z - 2.6), eye = [f.x - lerp(tall ? 7 : 5.2, tall ? 4.2 : 3.2, k), y + lerp(1.1, 0.95, k), f.z - lerp(2.6, 2.2, k)], mat = [f.x, y + 0.6, f.z - 0.7], go = Math.atan2(d.x - eye[0], d.z - eye[2]), to = Math.atan2(mat[0] - eye[0], mat[2] - eye[2]) + lerp(tall ? 0.36 : 0.52, tall ? 0.24 : 0.36, k), a = lerp(go, to, u), h = lerp(d.y + 1.5, lerp(1.3, 1.0, k), u), up = b && T.s.st === 'fly' ? Math.atan2(b.y - eye[1], Math.hypot(b.x - eye[0], b.z - eye[2])) - 0.4 : 0;          // (it goes up further than you would think: the camera looks up after it)
      return { eye, at: [eye[0] + Math.sin(a) * 6, Math.max(h, eye[1] + 6 * Math.tan(Math.min(0.42, up))), eye[2] + Math.cos(a) * 6], fov: tall ? 84 : lerp(56, 62, u), shake: 0.2 }; } },
  // ------------------------------------------------------------------------------------------------ 11
  { id: 11, file: '11-flying-boat', title: 'IT IS ABOVE YOU', note: 'Up the ramp too fast, and the boat goes on without the trailer', secs: 7.5, lead: 5, roll: 0, at: { x: 230, z: 166, yaw: 0, speed: 6 }, wait: { x: 230, z: 184, yaw: 0, speed: 0 }, load: flip,
    start(A) { const { K } = A; A.boat = K.jobs.mods.boat; K.gigs.test.start('launch'); A.up = A.down = 0; },
    act(t, A) { const { K, boat } = A, S = boat.S; if (once(t, -4)) { K.gigs.s.job.boat = 'pontoon'; K.jobs.test('key'); } if (once(t, 0)) boat.moved(K.gigs.s.job); if (t > 0 && S.pop && !A.up) A.up = t; if (A.up && !S.pop && !A.down) A.down = t; },
    slow: (t, A) => (A.up && !(A.down && t > A.down + 0.2) ? 0.42 : 1),
    drive(t, A) { const { d } = A; A.run = t <= 0 ? 0 : (A.run || 0) + A.slow / 60; return t < 0 ? { hand: true } : A.run < 1.6 ? { gas: 1, turbo: true } : d.vf > 0.6 ? { brake: 1 } : { hand: true }; },
    cam(t, A) { const { d, tall, lerp } = A, S = A.boat.S; const k = A.sm(0.6, 1.8, t), at = [230, lerp(d.y + 1.5, S.y + 1, 0.5 * k), lerp(d.z, S.z, 0.5 * k)], eye = [lerp(223.5, tall ? 213 : 218.5, A.sm(tall ? 2.6 : 3.6, tall ? 4.6 : 5.4, t)), 1.1, 200.5]; return { eye, at, fov: zoom(eye, at, lerp(3.4, tall ? 9 : 6.2, k), 14, tall ? 84 : 76) }; } },
  // ------------------------------------------------------------------------------------------------ 12
  { id: 12, file: '12-casket', title: 'DOWNHILL CASKET RUN', note: 'The mourners are watching', secs: 7.5, lead: 5, roll: 0, at: { x: -205, z: -184, yaw: Math.PI / 2, speed: 15 }, wait: { x: -178, z: -165, yaw: Math.PI, speed: 0 }, load: flip,
    start(A) { const { K } = A; A.rest = K.jobs.mods.rest; K.gigs.test.start('rest'); },
    act(t, A) { const { K, rest } = A; if (once(t, -4)) K.jobs.test('fit'); if (once(t, 0)) { rest.equip(K.gigs.s.job); rest.moved(); A.off = 0; } if (t > 0 && rest.c.mode === 'free' && !A.off) A.off = t;
      if (once(t, -3)) { rest.yard.folk.list.forEach((o, i) => Object.assign(o, { x0: -180.5 + i * 1.35, z0: -197 + (i % 3) * 0.5, sit0: false })); rest.yard.folk.reset(); } },          // (they have got up and come to the edge, to see)
    slow: (t, A) => (A.off && t > A.off + 0.35 && A.rest.c.x < -163 ? 0.5 : 1),
    // (a hard turn away from the hill, and it is gone over the side. Then after it, at a distance)
    drive(t, A) { const { d } = A, c = A.rest?.c; if (t < 0) return { hand: true }; if (!A.off) return { gas: 1, turbo: t < 1.2, steer: t > 0.4 ? -1 : line(d, 0, -184, Math.PI / 2) }; const a = Math.atan2(c.x - d.x, c.z - d.z), e = Math.atan2(Math.sin(a - d.yaw), Math.cos(a - d.yaw)), far = Math.hypot(c.x - d.x, c.z - d.z); return { steer: Math.max(-1, Math.min(1, -e * 1.6)), gas: far > 11 ? 0.7 : 0, brake: far < 8 && d.speed > 4 ? 1 : 0 }; },
    cam(t, A) { const { d, tall, lerp } = A, c = A.rest.c, on = c.mode === 'free', q = on ? c : d, u = A.off ? A.sm(A.off, A.off + 0.8, t) : 0, k = A.sm(-170, -158, on ? c.x : -200), low = A.sm(-188, -172, on ? c.x : -200), x = lerp(-172, q.x + 2, k), z = lerp(tall ? -164.5 : -167.5, q.z + (tall ? 12 : 9), k), y = Math.max(A.K.W.heightAt(x, z) + 1, lerp(lerp(17, 14.4, low), Math.max(A.K.W.heightAt(x, z), q.y - 3) + 1.6, k)), m = (tall ? 0.6 : 0.55) * u, at = [lerp(d.x, q.x, m), lerp(d.y + 1.8, q.y + 1.3, m), lerp(d.z, q.z, m)]; return { eye: [x, y, z], at, fov: tall ? 84 : lerp(50, 62, k) }; } },
  // ------------------------------------------------------------------------------------------------ 13
  { id: 13, file: '13-tornado', title: 'STRAIGHT AT THE TORNADO', note: 'Lightning behind it', secs: 7.5, specks: 10, lead: 5, at: { x: 176, z: 116, yaw: -Math.PI / 2, speed: 0 },
    load(A) { A.K.ride('flip', true); A.K.T.hood.traffic = 0; A.K.T.storm.moods = false; A.K.T.storm.travel = 3.2; },
    // (it is there already, and comes up the street along the front of the houses. The truck waits out the run-up)
    start(A) { const { K } = A, S = K.tornado.S, P = K.tornado.panel; P.strength(4); P.here(150); S.x = 48; S.z = 106; S.head = Math.PI / 2; S.way = [[300, 106]]; S.trail = [[S.x, S.z]];
      // (the small ones that go round its foot fade before they reach the lens)
      K.view.cam.parent.traverse((o) => { const m = o.isMesh && o.material; if (m?.vertexShader?.includes('attribute float aId')) { m.fragmentShader = m.fragmentShader.replace(/\}\s*$/, 'gl_FragColor.a *= smoothstep(6.0, 15.0, 1.0 / gl_FragCoord.w); }'); m.needsUpdate = true; } }); },
    act(t, A) { const { K, d } = A, S = K.tornado.S; S.head = Math.PI / 2; if (once(t, 0)) { d.vx = -10; } for (const [at, off, far] of [[0.75, 0.24, 900], [2.45, -0.34, 700], [3.9, 0.5, 420], [5.5, -0.6, 500]]) if (once(t, at)) { const e = K.view.cam.position; K.tornado.bolts.far(far, Math.atan2(S.x - e.x, S.z - e.z) + off); } },
    drive(t, A) { const { d } = A; return t < -0.9 ? { brake: 1 } : { brake: t > 4.5 && t < 6.2 ? 0.8 : 0, gas: t < 2.4 ? 0.8 : t < 4.5 ? 0.5 : t > 6.2 ? 0.35 : 0, turbo: t > 1.1 && t < 1.9, steer: d.z > 117 ? 0.14 : d.z < 115 ? -0.14 : 0 }; },
    // (always from the far side of the truck, so that the two of them are in the picture together: it a little to the left, and what it is driving at to the right)
    cam(t, A) { const { d, tall, lerp, sm } = A, S = A.K.tornado.S, k = sm(0, 6.5, t), a = Math.atan2(S.x - d.x, S.z - d.z), s = Math.sin(a), c = Math.cos(a), back = lerp(8.8, 9.6, k), side = tall ? 1.2 : lerp(4.2, 3.6, k), q = tall ? 0.2 : 0.9;
      return { eye: [d.x - s * back - c * side, lerp(0.95, 1.5, k), d.z - c * back + s * side], at: [d.x + s * 7 - c * q, lerp(3.4, 4.7, k), d.z + c * 7 + s * q], fov: tall ? 80 : lerp(60, 68, k), shake: 0.5 + 0.5 * k }; } },
  // ------------------------------------------------------------------------------------------------ 14
  { id: 14, file: '14-houses-back', title: 'PUT IT BACK', note: 'The houses fly back together behind the plow', secs: 7.5, lead: 15, roll: 0.5, wait: { x: 120, z: 109.5, yaw: -Math.PI / 2, speed: 0 }, at: { x: 128, z: 109.5, yaw: -Math.PI / 2, speed: 9 }, load: flip,
    start(A) { A.K.gigPanel.go('town', 'street'); A.town = A.K.jobs.mods.town; },
    act(t, A) { if (once(t, -7)) A.K.gigPanel.go('town', 'begin'); if (once(t, -6)) A.K.jobs.test('fit'); },
    drive: (t, A) => (t < -0.3 ? { brake: 1 } : { gas: A.d.speed < 12 ? 1 : 0.3, turbo: A.d.speed < 9, steer: line(A.d, 0, 109.5, -Math.PI / 2) }),
    cam(t, A) { const { d, tall, lerp, sm } = A, k = sm(0, 5, t), eye = [d.x - lerp(9, 4.5, k), lerp(2.6, 3.3, k), 121], at = [d.x + (tall ? lerp(2.6, 2, k) : lerp(5, 5.6, k)), 3, 101]; return { eye, at, fov: tall ? 78 : 54, shake: 0.3 }; } },
  // ------------------------------------------------------------------------------------------------ 15
  { id: 15, file: '15-last-shot', title: 'THE LAST SHOT', note: 'It lands in front of the camera and stops', secs: 7.5, works: true, lead: 4.4, roll: 0.4, day: 3, wait: { x: 215, z: -395, yaw: -Math.PI / 2, speed: 0 }, at: { x: 252, z: -403.4, yaw: -Math.PI / 2, speed: 13 }, load: flip, start(A) { A.off = A.land = 0; A.K.fireworks.setScale(3300); },
    act(t, A) { const { d, K } = A, F = K.fireworks, C = F.COLORS, face = { x: -1, z: 0 }; if (!A.off && t > 0.6 && d.air) A.off = t; if (A.off && !A.land && !d.air) A.land = t;
      const u = A.land ? t - A.land : -1; if (once(t, 2.8)) for (const [x, z, c] of [[193, -411.5, 0], [193, -396, 2], [201, -412.5, 3], [201, -395, 6]]) F.fountain(x, z, C[c], { secs: 4.6, high: 1.5 });
      [[0.1, 200, 9, -415, 'ball', 0, 1.3], [0.3, 200, 9, -392, 'ball', 2, 1.3], [0.75, 206, 12, -410, 'ring', 6, 1.3], [1.0, 206, 12, -396, 'ball', 3, 1.3], [1.45, 204, 10, -417, 'ball', 2, 1.4], [1.6, 204, 10, -391, 'ball', 0, 1.4], [2.0, 208, 13.5, -403, 'cap', 0, 1.8], [2.55, 200, 9, -414, 'ball', 3, 1.3], [2.7, 200, 9, -393, 'ball', 6, 1.3], [3.1, 206, 13, -409, 'ring', 2, 1.4], [3.3, 206, 13, -397, 'ball', 0, 1.4], [3.8, 202, 10, -416, 'ball', 6, 1.4], [3.95, 202, 10, -391, 'ball', 2, 1.4], [4.35, 208, 13, -403, 'cap', 0, 1.7]].forEach(([at, x, y, z, k, c, big]) => { if (once(u, at)) F.rocket(x, -22 + y, z, k, C[c], face, { climb: 0.35, big }); }); },
    drive(t, A) { const { d } = A, u = A.land ? t - A.land : -1; return t < -0.4 ? { brake: 1 } : u < 0 ? { gas: d.air ? 0 : 1, turbo: t > 0.2 && t < 0.7, steer: d.air ? 0 : (d.z + 403.4) * 0.05 } : { brake: u > 0.22 && d.vf > 0.6 ? 1 : 0, hand: u > 0.5 }; },
    cam(t, A) { const { d, tall } = A, eye = [176, -20.95, -404.1], at = [Math.min(d.x, 224), Math.max(-20, d.y + 1.5) + 0.75 * A.sm(3, 4.2, t), d.z]; return { eye, at, fov: zoom(eye, at, tall ? 6.4 : 4.6, 17, tall ? 80 : 58) }; } },
];
