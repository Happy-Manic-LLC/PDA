// Go-kart test: the cameras. A chases from behind and above; B is the driver's seat, looking over the steering
// wheel. In the monster trucks B is on the roof, and C is the seat.
// Both lean a little into turns, open up with speed, and jolt on hard landings.
import * as THREE from 'three';
import { rideOf } from './tune.js';
import { see, ball as seeBall } from './seethrough.js';
import { clear as roomFor, room } from './garageplan.js';
import { collide, heightAt } from './world.js';
import { BR, onBridge, rampH } from './raceway.js';

const lerp = (a, b, t) => a + (b - a) * t, ease = (rate, dt) => 1 - Math.exp(-rate * dt), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

export function buildCam(T, canopyFade) {
  const cam = new THREE.PerspectiveCamera(60, 1, 0.06, 340);
  const c = { mode: 'A', show: null, yaw: 0, pitch: 0, x: 0, y: 0, z: 0, fixed: null, sway: 0, roll: 0, bank: 0, fast: 0, jolt: 0, joltV: 0, shake: 0, boost: 0, blend: 1, look: 0, aim: null, gun: null, crane: null, back: false, over: null, lift: 0, seat: null, hold: 0, turnV: 0, shut: 1 };          // (seat = puts the eye where the driver's is, in the trucks; hold = a donut: the chase camera keeps looking the way it was)
           // (back: you are holding the look-back button; look = how far round the camera has got)
  const eye = new THREE.Vector3(), at = new THREE.Vector3(), up = new THREE.Vector3(), eye0 = new THREE.Vector3(), fov0 = { v: 60 }, q0 = new THREE.Quaternion(), hits = [];
  let near = 1, time = 0, high = 0, tow = 0, hb = 7, craned = 0, cyaw = 0; const cmid = new THREE.Vector3(), cto = new THREE.Vector3();
  // looking around (look.js): how far you have turned it, how far up, and how far away it is. Let go and it waits, then swings back if you are moving
  const orb = { yaw: 0, pitch: 0, zoom: 1, z: 1, idle: 0, k: 0, held: false, back: 0 }, WAIT = 1.5, HEAD = 2.1; c.orb = orb;
  function around(v, d, dt) {
    const first = c.mode !== 'A'; if (v?.zoom && !first) orb.z = clamp(orb.z * Math.exp(v.zoom), 0.5, 2.6); orb.zoom += (orb.z - orb.zoom) * ease(9, dt); orb.held = !!v?.held && !c.show && !c.fixed && !(d.tank && first);
    if (orb.home && (orb.held || !(orb.yaw || orb.pitch))) orb.home = false; if (orb.held) { orb.idle = orb.back = 0; orb.yaw += v.yaw; orb.pitch += v.pitch; if (first) { orb.yaw = clamp(orb.yaw, -HEAD, HEAD); orb.pitch = clamp(orb.pitch, -0.75, 0.9); } else { orb.yaw = Math.atan2(Math.sin(orb.yaw), Math.cos(orb.yaw)); orb.pitch = clamp(orb.pitch, -1.15, 0.6); } }
    else if (orb.yaw || orb.pitch) { orb.idle += dt; if (orb.home) { orb.idle = WAIT + 1; orb.back = 1; } if (orb.idle > WAIT && (d.speed > 1.2 || d.air || orb.home)) { orb.back = Math.min(1, orb.back + dt * 1.6); const e = ease(3.4 * orb.back, dt); orb.yaw -= orb.yaw * e; orb.pitch -= orb.pitch * e; if (Math.abs(orb.yaw) + Math.abs(orb.pitch) < 0.004) orb.yaw = orb.pitch = 0; } else if (orb.idle > WAIT) orb.back = 0; }
    const w = Math.min(1, Math.abs(orb.yaw) / 0.5 + Math.abs(orb.pitch) / 0.35); orb.k = w * w * (3 - 2 * w);
  }
  // the plow is on (putback.js): up and back a bit, and turned towards the house that is going up. plowK = how much of that, and what comes back is the turn
  let plowK = 0, plowY = 0; const plowed = (dt) => { const p = c.mode === 'A' ? c.plow : null; plowK += ((p ? 0.45 + 0.55 * p.down : 0) - plowK) * ease(1.8, dt); plowY += ((p ? p.yaw : 0) - plowY) * ease(2.1, dt); if (plowK < 0.002) plowK = 0; if (!p && Math.abs(plowY) < 0.002) plowY = 0; return plowY; };
  function update(d, dt, aspect, tb = null, look = null, real = dt) {
    around(look, d, real);
    time += dt; if (tb) { c.boost += (tb.boost - c.boost) * ease(tb.boost > c.boost ? 5 : 2.5, dt); c.shake = Math.max(c.shake, tb.near * 0.28 * T.turbo.shudder * T.cam.shake); }
    const big = !!d.big, tank = !!d.tank, Q = rideOf(d), top = big ? Q.topSpeed : T.engine.topSpeed, sp = clamp(d.speed / top, 0, 1.2), tall = aspect < 0.8;
    c.fast += (sp - c.fast) * ease(2.2, dt);
    // it looks where the kart is going more than where its nose points, so a slide shows
    const go = d.speed > 1.5 && d.vf > 0 ? Math.atan2(d.vx, d.vz) : d.yaw;
    const aim = tank ? d.yaw : d.ride && !d.ride.w.r && d.ride.h > 0 ? c.yaw : c.mode === 'A' ? turn(d.yaw, go, 0.5) : c.mode === 'C' ? turn(d.yaw, go, 0.1) - d.steer * 0.16 : turn(d.yaw, go, 0.22) - d.steer * 0.2;
    // a donut: from outside the picture stays still, pulls back and up a little, and swings in behind afterwards. From the seat it goes round, but never faster than your head would like
    const round1 = d.stunts ? d.donut || 0 : 0; c.hold += ((round1 > 0.15 ? 1 : 0) - c.hold) * ease(round1 > 0.15 ? 5 : 1.5, dt); if (c.hold < 0.004) c.hold = 0;
    if (c.hold && c.mode === 'A') c.yaw = turn(c.yaw, aim, ease(3.4 * (1 - c.hold) ** 2, dt));
    else if (c.mode === 'C' && big && !tank) { const off = Math.atan2(Math.sin(aim - c.yaw), Math.cos(aim - c.yaw)), want = clamp(off * 11, -5.2, 5.2); c.turnV += (want - c.turnV) * ease(c.hold > 0.1 ? 7 : 20, dt); c.yaw += c.turnV * dt; const far = Math.atan2(Math.sin(d.yaw - c.yaw), Math.cos(d.yaw - c.yaw)); if (Math.abs(far) > 0.5) c.yaw += far - Math.sign(far) * 0.5; }
    else c.yaw = turn(c.yaw, aim, ease(tank ? 4.5 : c.mode === 'A' ? big ? 3.9 : 5.2 : big ? 9 : 15, dt)); { const p = Math.atan2(Math.sin(d.pitch), Math.cos(d.pitch)); c.pitch += ((d.tumble ? 0 : p) - c.pitch) * ease(11, dt); }
    const X = d.x + (d.ox || 0), Y = d.y + (d.oy || 0), Z = d.z + (d.oz || 0); c.x += (X - c.x) * ease(22, dt); c.z += (Z - c.z) * ease(22, dt); c.y += (Y - c.y) * ease(d.air ? 5 : d.real ? 4.6 : big ? 6 : 9, dt);
    c.roll += (clamp(d.latAcc * 0.0036, -0.075, 0.075) * T.cam.lean - c.roll) * ease(4, dt);
    // the jolt: a stiff spring kicked by a landing
    c.joltV += (-260 * c.jolt - 15 * c.joltV) * dt; c.jolt += c.joltV * dt; c.shake *= Math.exp(-6 * dt);
    const jx = Math.sin(time * 61) * c.shake * 0.05, jy = c.jolt + Math.sin(time * 73) * c.shake * 0.05;
    // (a load in an open trailer: far enough back to see it over the tailgate)
    tow += ((c.load ? 1 : 0) - tow) * ease(1.6, dt); if (tow < 0.002) tow = 0;
    c.look = Math.max(0, Math.min(1, c.look + (c.back ? 1 : -1) * dt / 0.32)); const round = c.look * c.look * (3 - 2 * c.look), face = c.yaw + (tank && c.aim ? c.aim.yaw : 0) + Math.PI * round + orb.yaw + plowed(dt) * (1 - orb.k) * (1 - round), fx = Math.sin(face), fz = Math.cos(face), cl = Math.cos(orb.yaw), sl = Math.sin(orb.yaw), tilt = d.tumble ? 0 : d.roll;
    // (turning over, nobody wants to be on the roof: it drops back until the wheels are down)
    const out = c.mode === 'A' || !!c.crane || craned > 0.02 || (big && d.tumble) || (c.out && (d.air || d.over > 0)); if (out !== c.out && c.mode !== 'A') { eye0.copy(cam.position); q0.copy(cam.quaternion); fov0.v = cam.fov; c.blend = 0; } c.out = out;
    if (out) {
      const A = big ? { distance: Q.camDistance, height: Q.camHeight, fov: Q.camFov } : T.camA, pull = 1 + (c.fast * 0.26 + c.boost * 0.1) * T.cam.pull, mid = tank ? 2.4 : big ? 1.95 : 0.5; let dist = A.distance * pull * (tall ? 1.12 : 1) * (1 + 0.26 * c.hold) * (1 + 0.02 * plowK) + 3.4 * tow, h = A.height * (1 + c.fast * 0.1 * T.cam.pull) * (1 + 0.3 * c.hold) * (1 + 0.62 * plowK) + 1.9 * tow;
      // turned: the same distance from the middle of you, further round, and further up or down. Zoomed: nearer or further along the same line
      if (orb.zoom !== 1) { dist *= orb.zoom; h = mid + (h - mid) * orb.zoom; } if (orb.pitch) { const far = Math.hypot(dist, h - mid), e = clamp(Math.atan2(h - mid, dist) - orb.pitch, -0.12, 1.45); dist = far * Math.cos(e); h = mid + far * Math.sin(e); }
      // not through the walls: come in closer when a house is in the way
      let free = 1; for (let k = 1; k <= 5; k++) { const f = k / 5; if (collide(c.x - fx * dist * f, c.z - fz * dist * f, 0.25, hits).some((q) => q.kind === 'wall')) { free = Math.max(0.3, (k - 1) / 5); break; } }
      // (looking round, everything counts: walls it is lower than, trunks, containers, and the ground itself)
      if (orb.k > 0.02 || orb.zoom > 1.25) { const n = 14; let f1 = 1; for (let k = 2; k <= n; k++) { const f = k / n, x = c.x - fx * dist * f, z = c.z - fz * dist * f, y = c.y + mid + (h - mid) * f; if (heightAt(x, z) + 0.45 > y + (f > 0.8 ? 0.9 : 0) || (y < heightAt(x, z) + 7 && collide(x, z, 0.3, hits, y).some((q) => q.kind !== 'cone' && q.kind !== 'car' && !(q.c.r < 0.3)))) { f1 = Math.max(0.12, (k - 1.4) / n); break; } } free = lerp(free, f1, Math.min(1, orb.k * 2 + (orb.zoom > 1.25 ? 1 : 0))); }
      near += (free - near) * ease(free < near ? 14 : 3, dt);
      eye.set(c.x - fx * dist * near, c.y + h * (1 + (1 - near) * 0.35) + jy, c.z - fz * dist * near); { const r = Math.hypot(eye.x - c.x, eye.z - c.z), own = big ? 4.1 : 1.7, over = (tank ? 4.6 : big ? 4.2 : 1.7) + 0.5; if (orb.k > 0 && r < own && eye.y < c.y + over) eye.y += (c.y + over - eye.y) * Math.min(1, (own - r) * 1.6) * orb.k; } eye.y = Math.max(eye.y, heightAt(eye.x, eye.z) + 0.7);
      // something as tall as a truck right where the camera is (DIOKO on your tail): go up and look over it
      const o = c.over, l = o ? Math.hypot(o.x - eye.x, o.z - eye.z) : 99, up1 = l < 7.5 ? Math.max(0, o.y + 5.5 - eye.y) * (1 - Math.max(0, l - 4.4) / 3.1) : 0; c.lift += (up1 - c.lift) * ease(up1 > c.lift ? 9 : 2.5, dt); eye.y += c.lift;
      // under THE BOTTLENECK's bridge: it ducks below the beams as you do, and comes up again beyond the railing
      { const { s, q } = onBridge(eye.x, eye.z), deck = Math.abs(s - BR.sx) < BR.half + 3 && Math.abs(q) < BR.hw + 11 ? rampH(s) : 0; if (deck > c.y + 2.5) { const w = clamp((BR.hw + 11 - Math.abs(q)) / 9.5, 0, 1) * clamp((BR.half + 3 - Math.abs(s - BR.sx)) / 3, 0, 1), roof = Math.max(heightAt(eye.x, eye.z) + 0.9, deck - 1.5); eye.y -= Math.max(0, eye.y - roof) * w * w * (3 - 2 * w); } }
      // our garage: not through its walls or its roof, from either side of them. The doorway is a hole
      { const y0 = c.y + mid, f = room.within(c.x, c.z, 16) ? roomFor(c.x, y0, c.z, eye.x, eye.y, eye.z) : 1; c.shut += (f - c.shut) * (f < c.shut ? 1 : ease(4, dt)); if (c.shut < 0.995) { eye.x = c.x + (eye.x - c.x) * c.shut; eye.y = y0 + (eye.y - y0) * c.shut; eye.z = c.z + (eye.z - c.z) * c.shut; } }
      const look = (big ? 3 + c.fast * 3 : 1.5 + c.fast * 1.2) * (1 - orb.k) * (1 + 0.5 * plowK); at.set(c.x + fx * look, c.y + (big ? 1.95 : 0.42) + jy * 0.6, c.z + fz * look); up.set(0, 1, 0);
      // backing a trailer up: from high above, a little behind the far end of it, so you can see where it is going
      if (c.high) hb = c.high.back; high += ((c.high && orb.k < 0.5 ? 1 : 0) - high) * ease(c.high ? 3.2 : 2.6, dt); if (high < 0.002) high = 0; if (high) { const k = high * high * (3 - 2 * high), sx = Math.sin(d.yaw), sz = Math.cos(d.yaw), up1 = tall ? 19 : 16.5; eye.x = lerp(eye.x, c.x - sx * (hb + 6), k); eye.y = lerp(eye.y, Math.max(heightAt(c.x, c.z), c.y) + up1, k); eye.z = lerp(eye.z, c.z - sz * (hb + 6), k); at.x = lerp(at.x, c.x - sx * (hb - 1.6), k); at.y = lerp(at.y, c.y, k); at.z = lerp(at.z, c.z - sz * (hb - 1.6), k); }
      // the crane is up: behind the truck and well above it, turning with the boom, so the truck, the ball and the whole of the house are in it. It stands still while the truck rocks. You can still look round and zoom
      { const q = c.crane; craned += ((q ? q.up : 0) - craned) * ease(q ? 2.6 : 3.4, real); if (craned < 0.004) craned = 0; if (q) { const S = q.site, sa = S ? Math.atan2(S.x - q.x, S.z - q.z) : 0, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), to = q.face ?? (S ? sa + Math.sin(turn(q.a - sa)) * 0.42 : q.a), n = S ? 3 : 2; if (q.look) cto.copy(q.look); else cto.set((q.x + q.ball.x + (S ? S.x : 0)) / n, q.y + 2.6, (q.z + q.ball.z + (S ? S.z : 0)) / n);          // (look, face, dist, tip: a job that wants to see something else than the whole crane: casket.js)
        if (!c.crane1) { cyaw = c.yaw; cmid.copy(cto); } if (q.cut) { q.cut = false; cyaw = to; cmid.copy(cto); craned = q.up; } c.crane1 = q; const off = turn(to - cyaw), slow = Math.max(0, Math.abs(off) - 0.05) * Math.sign(off); cyaw += clamp(slow * ease(2.4, real), -2.2 * real, 2.2 * real); cmid.lerp(cto, ease(1.7, real)); } else if (!craned) c.crane1 = null;
        if (craned && c.crane1) { const k = craned * craned * (3 - 2 * craned), p = c.crane1, f = cyaw + Math.PI * round + orb.yaw, sx = Math.sin(f), cz = Math.cos(f), e = clamp((p.tip ?? 0.56) - orb.pitch, 0.12, 1.4), D = (p.dist ?? p.far * 1.5 + 2) * orb.zoom * (tall ? 1.5 : 1), mx = cmid.x, mz = cmid.z, my = p.look ? cmid.y : p.y + 2.6; let hy = my + Math.sin(e) * D; const ex = mx - sx * Math.cos(e) * D, ez = mz - cz * Math.cos(e) * D; hy = Math.max(hy, heightAt(ex, ez) + 1.2); eye.x = lerp(eye.x, ex, k); eye.y = lerp(eye.y, hy + jy, k); eye.z = lerp(eye.z, ez, k); at.x = lerp(at.x, mx, k); at.y = lerp(at.y, my + jy * 0.4, k); at.z = lerp(at.z, mz, k); } }
      // (the tank: over its roof and well down the road, so there is something to aim at)
      if (tank && orb.k < 1) { const x1 = at.x, y1 = at.y, z1 = at.z, far = 26, p = c.aim ? c.aim.pitch * (1 - round) : 0; at.set(c.x + fx * far, eye.y - (h - 1.3) * 0.98 + Math.tan(p) * (far + dist) + jy * 0.6, c.z + fz * far); eye.y = Math.max(heightAt(eye.x, eye.z) + 0.9, eye.y - Math.max(0, p) * 6 * (1 - orb.k)); at.x = lerp(at.x, x1, orb.k); at.y = lerp(at.y, y1, orb.k); at.z = lerp(at.z, z1, orb.k); }
      cam.fov = (A.fov + (c.fast * 7 + c.boost * 11 + d.burst * 5) * T.cam.pull) * (tall ? 1.14 : 1);
    } else if (tank && c.gun) {
      // the gunner's sight: just over the barrel, looking exactly where it points
      c.gun(eye, at); eye.y += jy * 0.25; at.add(eye); up.set(Math.sin(d.yaw + Math.PI / 2) * Math.sin(d.roll) * -0.5, 1, Math.cos(d.yaw + Math.PI / 2) * Math.sin(d.roll) * -0.5); cam.fov = T.tank.gunFov * (tall ? 1.5 : 1);
    } else if (big && c.mode === 'C' && c.seat) {
      // in the driver's seat: where it is depends on the truck, and it rides on the body's springs
      const calm = 1 - 0.75 * c.hold; c.seat(eye); eye.y += jy * 0.22 * calm; const q = (c.pitch * cl + tilt * sl) * 0.9 * (1 - 2 * round) - (d.flip ? 0.02 : 0.1) * cl + orb.pitch; at.set(eye.x + fx * Math.cos(q) * 4, eye.y + Math.sin(q) * 4 + jy * 0.25 * calm, eye.z + fz * Math.cos(q) * 4); up.set(0, 1, 0); cam.fov = ((d.flip ? 66 : 64) + (c.fast * 5 + c.boost * 8) * T.cam.pull) * (tall ? 1.24 : 1);
    } else if (big) {
      // on the roof, looking down over the blower: a driver's eye would see nothing else
      const sy = Math.sin(d.yaw), cy = Math.cos(d.yaw), sp1 = Math.sin(d.pitch), cp = Math.cos(d.pitch), h = 3.85, back = tall ? 0.7 : 0; eye.set(d.x - sy * (back * cp + h * sp1) + cy * h * -Math.sin(d.roll), d.y + h * cp - back * sp1 + jy * 0.5, d.z - cy * (back * cp + h * sp1) + sy * h * Math.sin(d.roll));
      const q = (c.pitch * cl + tilt * sl) * 0.85 * (1 - 2 * round) - 0.2 - 0.06 * round + orb.pitch; at.set(eye.x + fx * Math.cos(q) * 4, eye.y + Math.sin(q) * 4 + jy * 0.3, eye.z + fz * Math.cos(q) * 4); up.set(0, 1, 0); cam.fov = (72 + (c.fast * 5 + c.boost * 9) * T.cam.pull) * (tall ? 1.1 : 1);
    } else {
      // your head: it follows the kart's own position exactly, but takes the edge off its bucking
      const B = T.camB, sy = Math.sin(d.yaw), cy = Math.cos(d.yaw), p = c.pitch * 0.75, back = B.back * (tall ? 1.35 : 1), h = B.height + d.h * 0.8 + jy * 0.45 + (tall ? 0.08 : 0);
      eye.set(d.x - sy * (back * Math.cos(p) + h * Math.sin(p)), d.y + h * Math.cos(p) - back * Math.sin(p), d.z - cy * (back * Math.cos(p) + h * Math.sin(p)));
      eye.x += sy * h * -d.p; eye.z += cy * h * -d.p;               // (you rock with the seat, or braking puts its back in your face)
      eye.x += cy * -d.latAcc * 0.0035; eye.z += -sy * -d.latAcc * 0.0035;                    // pushed to the outside of a turn
      const q = (p * cl + tilt * sl) * 0.9 * (1 - 2 * round) - 0.2 + 0.08 * round + orb.pitch; at.set(eye.x + fx * Math.cos(q) * 4, eye.y + Math.sin(q) * 4 + jy * 0.4, eye.z + fz * Math.cos(q) * 4); up.set(0, 1, 0);
      cam.fov = (B.fov + (c.fast * 5 + c.boost * 9) * T.cam.pull) * (tall ? 1.08 : 1);
    }
    cam.up.copy(up); cam.position.copy(eye); cam.position.x += jx; cam.lookAt(at); c.bank += ((d.air ? 0 : d.roll * d.berm) - c.bank) * ease(6, dt); cam.rotateZ(tank ? (c.mode === 'A' ? -c.roll * 0.5 : 0) : c.mode === 'A' ? -c.roll + c.bank * 0.42 * T.cam.lean : big ? (-c.roll * 0.3 * cl + d.roll * 0.7 * cl - c.pitch * 0.8 * sl) * (c.mode === 'C' ? 1 - 0.7 * c.hold : 1) : (-c.roll * 0.8 + d.roll * 0.55 - d.r * 0.5) * cl - c.pitch * 0.7 * sl);
    if (c.blend < 1) { c.blend = Math.min(1, c.blend + dt * 2.2); const k = c.blend * c.blend * (3 - 2 * c.blend); cam.position.lerpVectors(eye0, cam.position, k); cam.quaternion.slerpQuaternions(q0, cam.quaternion.clone(), k); cam.fov = fov0.v + (cam.fov - fov0.v) * k; }
    // the show-off camera has it (showoff.js): it stands beside the jump and turns to follow
    if (c.show) { cam.position.copy(c.show.eye); cam.position.x += jx * 1.4; cam.position.y += Math.sin(time * 73) * c.shake * 0.07; cam.up.set(0, 1, 0); cam.lookAt(c.show.at); cam.fov = c.show.fov * (tall ? 1.55 : 1); }
    // you really need to go: the whole view squirms. And a fixed shot, for the clothesline
    if (c.sway > 0 && !c.show) cam.rotateZ(Math.sin(time * 4.3) * 0.02 * (0.4 + c.sway));
    // the camcorder (stormcam.js): out of the window, pointed where you point it
    if (c.film) { const f = c.film, k = Math.cos(f.pitch); cam.position.copy(f.eye); cam.up.set(0, 1, 0); cam.lookAt(f.eye.x + Math.sin(f.yaw) * k, f.eye.y + Math.sin(f.pitch), f.eye.z + Math.cos(f.yaw) * k); cam.rotateZ(f.roll); cam.fov = f.fov * (tall ? 1.35 : 1); }
    if (c.fixed) { const f = c.fixed; f.t = (f.t || 0) + dt; cam.position.set(f.eye[0] + f.t * f.move[0], f.eye[1] + f.t * f.move[1], f.eye[2] + f.t * f.move[2]); cam.up.set(0, 1, 0); cam.lookAt(...f.at); cam.fov = f.fov * (tall ? 1.45 : 1); }
    // (from outside nothing comes right up to the lens: a nearer limit further off keeps far-away road from shimmering)
    const apart = c.mode === 'A' || !!c.fixed || !!c.show; cam.near = apart && !c.film ? 0.24 : 0.06;
    cam.aspect = aspect; cam.updateProjectionMatrix(); if (tank) cam.updateMatrixWorld();          // (the gun is aimed through it before it is next drawn)
    // what stands between the chase camera and what you drive goes see-through (seethrough.js)
    { const on = c.mode === 'A' && !c.fixed && !c.show && !c.film ? T.cam.fade : 0; see.k.value += (on - see.k.value) * (on ? ease(5, dt) : 1); see.eye.value.copy(cam.position); see.at.value.set(d.x, d.y + (tank ? 1.6 : big ? 1.7 : 0.6), d.z); see.r.value = tank ? 3.3 : big ? 3 : 1.3; see.gap.value = tank ? 5.4 : big ? 3.6 : 1.3; if (c.crane && craned > 0.5) { const q = c.crane, l = c.crane.ball; see.at.value.set((q.x + l.x) / 2, Math.max(q.y + 1.5, (q.y + l.y) / 2), (q.z + l.z) / 2); see.r.value = 8; see.gap.value = 9; seeBall.at.value.copy(l); seeBall.r.value = q.r + 1.3; seeBall.gap.value = q.r + 0.5; } seeBall.k.value = c.crane && !c.fixed ? 0.94 * craned : 0; }
    // leaves right in front of the camera fade
    canopyFade.uFade.value += (0.85 - canopyFade.uFade.value) * ease(6, dt);
    canopyFade.uKart.value.copy(cam.position);
  }
  return {
    cam, c, update,
    snap(d) { c.yaw = d.yaw; c.hold = c.turnV = 0; c.x = d.x; c.y = d.y; c.z = d.z; c.roll = c.jolt = c.joltV = c.shake = c.fast = c.look = 0; orb.yaw = orb.pitch = orb.idle = orb.k = 0; c.blend = 1; near = c.shut = 1; },
    // the cannon: more than any landing
    jolt(v) { c.joltV -= 5.5 * v * T.cam.shake; c.shake = Math.min(3, c.shake + 1.6 * v * T.cam.shake); },
    boom(v) { c.joltV += 2.6 * v; c.shake = Math.min(4, c.shake + 3.2 * v); },
    // back from the show-off camera to your own (cut: at once)
    back(cut) { if (!c.show) return; c.show = null; if (cut) return; eye0.copy(cam.position); q0.copy(cam.quaternion); fov0.v = cam.fov; c.blend = 0; },
    toggle(three = false) { eye0.copy(cam.position); q0.copy(cam.quaternion); fov0.v = cam.fov; c.blend = 0; c.turnV = 0; orb.yaw = orb.pitch = orb.k = 0; c.mode = three ? { A: 'C', C: 'B', B: 'A' }[c.mode] : c.mode === 'A' ? 'B' : 'A'; return c.mode; },
    kick(p) { const v = Math.max(0, p - 2.2) * T.cam.shake; c.joltV -= Math.min(5, v * 0.75); c.shake = Math.min(2.2, c.shake + v * 0.24); },
  };
}
