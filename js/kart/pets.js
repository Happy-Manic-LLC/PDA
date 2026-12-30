// Go-kart test: who else lives on these streets. One dog, who comes out of somebody's front door and wants your tires, and a
// few cats, who do what cats do: sit on a parked car, walk along a fence, wash, lie in the road, push a gnome over, or get
// into a box. Nobody is ever hurt: the dog keeps to the outside of the wheels and goes home when it is tired; a cat is
// always gone before you get there. Moved by hand from here, like the rest of the animals (life.js). Sliders: T.hood.
import * as THREE from 'three';
import { Parts, place } from './mesh.js';
import { heightAt, collide, surfAt } from './world.js';

const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k, dt) => 1 - Math.exp(-k * dt), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + R() * (b - a);
const oval = (P, col, x, y, z, rx, ry, rz, tilt = 0) => P.add(new THREE.IcosahedronGeometry(1, 2), col, place(x, y, z, tilt, 0, 0, rx, ry, rz)), cone = (P, col, r, h, ...at) => P.add(new THREE.ConeGeometry(r, h, 5), col, place(...at));

function dogShapes() {                                                       // +z is forward. The body's middle is at 0, 0.46 up
  const F = '#b9793f', D = '#7a4a26', W = '#f3ead8', body = new Parts(), head = new Parts(), jaw = new Parts(), leg = new Parts(), tail = new Parts();
  oval(body, F, 0, 0, -0.04, 0.135, 0.145, 0.33); oval(body, F, 0, 0.0, 0.19, 0.15, 0.175, 0.17); oval(body, W, 0, -0.06, 0.2, 0.115, 0.13, 0.17); oval(body, D, 0, 0.075, -0.08, 0.115, 0.09, 0.2); oval(body, F, 0, 0.0, -0.27, 0.125, 0.13, 0.13); body.cyl(0.085, 0.115, 0.2, F, [0, 0.13, 0.3, 0.65, 0, 0], 9); body.add(new THREE.TorusGeometry(0.095, 0.02, 6, 14), '#c8261e', place(0, 0.17, 0.33, 0.65 + Math.PI / 2, 0, 0)); body.ball(0.028, '#e8c24a', [0, 0.075, 0.41], 1);
  oval(head, F, 0, 0.03, 0.02, 0.105, 0.1, 0.115); oval(head, W, 0, -0.005, 0.14, 0.058, 0.046, 0.1); oval(head, W, 0, 0.075, 0.075, 0.026, 0.05, 0.06); head.ball(0.028, '#17110e', [0, 0.022, 0.235], 1);
  for (const s of [-1, 1]) { head.ball(0.02, '#17110e', [s * 0.052, 0.058, 0.105], 1); head.ball(0.007, '#fff', [s * 0.056, 0.066, 0.12], 0); head.box(0.05, 0.012, 0.016, D, [s * 0.052, 0.09, 0.105, 0, 0, s * 0.35]); oval(head, D, s * 0.105, 0.025, -0.015, 0.026, 0.085, 0.052); cone(head, '#fffbe8', 0.009, 0.034, s * 0.03, -0.05, 0.2, Math.PI, 0, 0); }
  oval(jaw, W, 0, -0.006, 0.07, 0.044, 0.02, 0.085); oval(jaw, '#e0637a', 0, 0.012, 0.09, 0.028, 0.01, 0.085); for (const s of [-1, 1]) cone(jaw, '#fffbe8', 0.008, 0.03, s * 0.03, 0.022, 0.125);
  leg.cyl(0.046, 0.032, 0.24, F, [0, -0.1, 0], 7); leg.cyl(0.03, 0.025, 0.2, W, [0, -0.29, 0], 7); oval(leg, W, 0, -0.395, 0.025, 0.036, 0.026, 0.055);
  tail.tube([[0, 0, 0], [0, 0.08, -0.07], [0, 0.2, -0.09], [0, 0.29, -0.03]], 0.024, D, false, 8, 6); tail.ball(0.027, W, [0, 0.29, -0.03], 1);
  return Object.fromEntries(Object.entries({ body, head, jaw, leg, tail }).map(([k, p]) => [k, p.bake()]));
}
// a cat, in this one's colours: standing, sitting and folded up like a loaf are three different bodies with one head
export function catShapes({ a: A, b: B, w: W }) {
  const stand = new Parts(), sit = new Parts(), loaf = new Parts(), head = new Parts(), leg = new Parts(), tail = new Parts();
  oval(stand, A, 0, 0, 0, 0.075, 0.08, 0.2); oval(stand, A, 0, 0.015, 0.12, 0.07, 0.08, 0.09); oval(stand, W, 0, -0.035, 0.06, 0.055, 0.055, 0.15); for (let k = 0; k < 4; k++) oval(stand, B, 0, 0.045, -0.12 + k * 0.07, 0.062, 0.042, 0.015); stand.cyl(0.045, 0.06, 0.1, A, [0, 0.05, 0.19, 0.7, 0, 0], 8);
  oval(sit, A, 0, 0.12, -0.06, 0.095, 0.12, 0.12); oval(sit, A, 0, 0.22, 0.0, 0.07, 0.14, 0.075, 0.15); oval(sit, W, 0, 0.21, 0.045, 0.048, 0.11, 0.045); for (const [y, z, rx, rz] of [[0.15, -0.095, 0.07, 0.08], [0.2, -0.07, 0.055, 0.07], [0.27, -0.02, 0.05, 0.052]]) oval(sit, B, 0, y, z, rx, 0.012, rz); for (const s of [-1, 1]) { sit.cyl(0.022, 0.02, 0.2, W, [s * 0.035, 0.1, 0.075], 6); oval(sit, W, s * 0.035, 0.018, 0.095, 0.024, 0.018, 0.035); oval(sit, A, s * 0.085, 0.07, -0.02, 0.035, 0.065, 0.085); oval(sit, W, s * 0.085, 0.02, 0.06, 0.024, 0.018, 0.045); }
  oval(loaf, A, 0, 0.085, 0, 0.11, 0.09, 0.2); oval(loaf, W, 0, 0.07, 0.13, 0.08, 0.065, 0.075); for (let k = 0; k < 4; k++) oval(loaf, B, 0, 0.135, -0.13 + k * 0.07, 0.085, 0.045, 0.015); loaf.tube([[0.03, 0.04, -0.18], [0.12, 0.03, -0.12], [0.135, 0.03, 0.02], [0.11, 0.03, 0.12]], 0.022, B, false, 10, 6);
  oval(head, A, 0, 0, 0, 0.068, 0.06, 0.062); oval(head, W, 0, -0.018, 0.046, 0.032, 0.024, 0.026); head.ball(0.009, '#d9788a', [0, -0.004, 0.074], 0); for (const s of [-1, 1]) { head.ball(0.0135, '#b9d14a', [s * 0.028, 0.012, 0.052], 1); head.ball(0.0075, '#0f0d0c', [s * 0.029, 0.012, 0.062], 0); cone(head, A, 0.03, 0.062, s * 0.041, 0.068, -0.005, 0, 0, -s * 0.22); cone(head, '#d9a0a0', 0.016, 0.04, s * 0.04, 0.062, 0.012, 0, 0, -s * 0.22); for (const q of [-0.12, 0.12]) head.box(0.07, 0.002, 0.002, '#f6f3ea', [s * 0.06, -0.012 + q * 0.05, 0.055, 0, 0, s * q]); } oval(head, B, 0, 0.045, 0.012, 0.016, 0.014, 0.045);
  leg.cyl(0.024, 0.017, 0.17, A, [0, -0.07, 0], 6); oval(leg, W, 0, -0.158, 0.01, 0.021, 0.015, 0.03);
  tail.tube([[0, 0, 0], [0, 0.07, -0.05], [0, 0.17, -0.055], [0, 0.26, -0.02], [0, 0.3, 0.02]], 0.017, B, false, 12, 6);
  return Object.fromEntries(Object.entries({ stand, sit, loaf, head, leg, tail }).map(([k, p]) => [k, p.bake()]));
}
const COATS = [{ a: '#d98a3a', b: '#a85f20', w: '#f7ead6' }, { a: '#2a2829', b: '#1c1a1b', w: '#3a3738' }, { a: '#8d9199', b: '#646871', w: '#e9e8e4' }, { a: '#f0e8da', b: '#b8743a', w: '#ffffff' }];

export function buildPets(scene, { T, d, houses, junk, props, noise, fx, seen, phone, on }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), root = new THREE.Group(), hits = []; scene.add(root); let time = 0;
  const mesh = (g, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; m.position.set(x, y, z); parent.add(m); return m; }, group = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const gone = (o) => Math.hypot(o.x - d.x, o.z - d.z), hood = () => d.z > 12 && d.z < 134 && Math.abs(d.x) < 156;
  // out of the way of walls, trees and cars
  function fend(o, r) { for (const c of collide(o.x, o.z, r, hits, o.y + 0.3)) { if (c.kind === 'bush' || c.c?.lip) continue; o.x += c.nx * c.depth; o.z += c.nz * c.depth; } for (const c of junk.list) { if (Math.abs(c.x - o.x) > 5 || Math.abs(c.z - o.z) > 5) continue; const q = junk.inside(c, o.x, o.z, r); if (q) { o.x += q.nx * q.depth; o.z += q.nz * q.depth; } } }
  // where a point is as you see it: sideways and along, from the middle of whatever you are driving
  const local = (o) => { const s = Math.sin(d.yaw), c = Math.cos(d.yaw), x = o.x - d.x, z = o.z - d.z; return [x * c - z * s, x * s + z * c]; }, world = (a, b) => { const s = Math.sin(d.yaw), c = Math.cos(d.yaw); return [d.x + c * a + s * b, d.z - s * a + c * b]; };

  // ---------------------------------------------------------------- the dog
  const DS = dogShapes(), dog = { g: new THREE.Group(), st: 'away', t: 0, x: 0, y: 0, z: 0, yaw: 0, sp: 0, ph: 0, next: 20, bark: 0, cool: 0, open: 0, sit: 0, hop: 0, vy: 0, side: 1, home: null, hold: 0, low: 0, bites: 0 };
  { const g = dog.g, b = dog.b = group(g, 0, 0.44, 0); g.scale.setScalar(1.3); mesh(DS.body, b); dog.neck = group(b, 0, 0.21, 0.36); mesh(DS.head, dog.neck); dog.jaw = mesh(DS.jaw, dog.neck, 0, -0.035, 0.1); dog.tail = mesh(DS.tail, b, 0, 0.05, -0.35); dog.legs = [[0.08, 0.2], [-0.08, 0.2], [0.08, -0.24], [-0.08, -0.24]].map(([x, z]) => mesh(DS.leg, b, x, -0.03, z)); g.visible = false; root.add(g); }
  // the door it came out of: a dark hallway, and the door standing open. There is only ever one
  const door = group(root, 0, 0, 0), dark = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 2.02), new THREE.MeshBasicMaterial({ color: '#17110d' })), leaf = group(door, -0.5, 1.03, 0.16); { dark.position.set(0, 1.03, 0.125); door.add(dark); const P = new Parts(); P.box(0.96, 2.04, 0.05, '#8c3b2c', [0.48, 0, 0]); for (const y of [0.5, -0.45]) P.box(0.6, 0.62, 0.065, '#7a3125', [0.48, y, 0]); P.ball(0.045, '#e8c24a', [0.86, 0, 0.05], 1); mesh(P.bake(), leaf); door.visible = false; }
  const front = (o) => ({ x: o.door, z: o.side > 0 ? o.z1 : o.z0, s: o.side }), later = () => { dog.next = T.hood.dogEvery * rnd(0.6, 1.4); };
  function send(now = false) {
    if (dog.st !== 'away' || hide || on.busy?.()) return false; const go = d.speed > 1 ? Math.atan2(d.vx, d.vz) : d.yaw; let best = null, q = 1e9;
    for (const o of houses.list) { if (o.ours || o.hurt || o.falling || o.door === undefined) continue; const f = front(o), x = f.x - d.x, z = f.z + f.s * 3 - d.z, l = Math.hypot(x, z), a = Math.abs(wrap(Math.atan2(x, z) - go)), side = (d.z - f.z) * f.s; if (l > (now ? 48 : 36) || l < 9 || a > 1.15 || side < 3) continue; const k = Math.abs(l - 20) + a * 6; if (k < q) { q = k; best = o; } }
    if (!best) return false; const f = front(best); Object.assign(dog, { st: 'out', t: 0, home: best, x: f.x, z: f.z - f.s * 0.5, yaw: f.s > 0 ? 0 : Math.PI, sp: 3, sit: 0, hop: 0, cool: 0.6, hold: 0, bites: 0, bark: 0.1, side: R() < 0.5 ? -1 : 1, low: 0 }); dog.y = heightAt(f.x, f.z); dog.g.visible = true; door.visible = true; door.position.set(f.x, 0, f.z); door.rotation.y = f.s > 0 ? 0 : Math.PI; leaf.rotation.y = 0; noise.knock?.(f.x, f.z); on.dog('out'); return true;
  }
  const bark = (v = 1) => { const o = dog, len = noise.bark(o.x, o.y + 0.6, o.z, v, 1, gone(o) < 15 ? 1 : 0); o.bark = len ? len + rnd(0.1, 0.6) : rnd(0.32, 0.85); o.yap = len ? Math.min(0.4, len * 0.5) : 0.16; };
  // The rest of the time you only hear it: behind the fence to the right of our yard. It barks at nothing every so often, at you when
  // you come near, growls if you stop beside it, and loses its temper if you come through its fence
  const pen = { x: 37.2, z: -7, next: 6, near: 0, still: 0, angry: 0 };
  function penned(dt, live) {
    if (!live || !T.hood.dog || dog.st !== 'away') { if (pen.still > 0) noise.quietly?.(); pen.still = 0; return; } const p = pen, l = Math.hypot(p.x - d.x, p.z - d.z), y = heightAt(p.x, p.z) + 0.6; if (l > 90) return; p.next -= dt; p.angry -= dt;
    if (l < 7 && d.speed < 0.6 && !d.air) { p.still += dt; if (p.still > 0.8) { noise.growl(p.x, y, p.z, 1, 9); return; } } else { if (p.still > 0.8) noise.quietly?.(); p.still = 0; }
    if (l < 15 && !p.near) p.next = Math.min(p.next, 0.2); p.near = l < 15; if (p.next > 0) return; const len = noise.bark(p.x, y, p.z, 1, 1, p.angry > 0 ? 2 : p.near ? 1 : 0) || 0.3; p.next = len + (p.angry > 0 ? rnd(0.1, 0.5) : p.near ? rnd(0.4, 1.6) : rnd(8, 20));
  }
  // something broke at x, z: the dog minds if it was its fence, and a cat close by says what it thinks
  let yowled = 0; function broke(x, z, kind) {
    if (kind === 'fence') { if (dog.st === 'away' ? Math.hypot(pen.x - x, pen.z - z) < 13 : Math.hypot(dog.x - x, dog.z - z) < 9) { if (dog.st === 'away') { pen.angry = 5; pen.next = 0.25; } else { noise.bark(dog.x, dog.y + 0.6, dog.z, 1, 1, 2); dog.bark = 1.2; } } }
    if (time - yowled < 1.5) return; for (const o of cats) if (o.st !== 'away' && Math.hypot(o.x - x, o.z - z) < 10) { yowled = time; noise.meow(o.x, o.y + 0.3, o.z, 1); return; }
  }
  function stepDog(dt, live) {
    const o = dog; o.t += dt; if (o.st === 'away') { if (live && T.hood.dog && hood()) { o.next -= dt; if (o.next <= 0 && d.speed > 3.5) { if (send()) later(); else o.next = 1.2; } } return; }
    const far = gone(o), big = !!d.big; let run = 0, open = 0.25, sit = 0, head = 0, wag = 1; o.cool -= dt; o.yap = Math.max(0, (o.yap || 0) - dt); if (o.home?.hurt) door.visible = false;
    if (far > 85 || !T.hood.dog) { o.st = 'away'; o.g.visible = door.visible = false; later(); return; }
    if (o.st === 'out') { const f = front(o.home); o.sp += (9 - o.sp) * ease(5, dt); o.z += f.s * o.sp * dt; run = 1; if ((o.z - f.z) * f.s > 2.4) { o.st = 'chase'; o.t = 0; } if ((o.bark -= dt) < 0) bark(); }
    else if (o.st === 'chase') {
      // the back tire on whichever side it is on, from just outside it
      const [lx, lz] = local(o), W = d.tank ? [2.85, -3.6] : big ? [2.15, -1.75] : [0.92, -0.62]; if (Math.abs(lx) > 0.3) o.side = Math.sign(lx); const lead = clamp(far / 14, 0, 0.9), [tx0, tz0] = world(o.side * W[0], W[1]), tx = tx0 + d.vx * lead, tz = tz0 + d.vz * lead, l = Math.hypot(tx0 - o.x, tz0 - o.z);
      if (o.hold > 0) {
        // it has got it! It is not sure what happens now
        o.hold -= dt; const [hx, hz] = world(o.side * W[0], W[1] - 0.25); o.x += (hx - o.x) * ease(16, dt); o.z += (hz - o.z) * ease(16, dt); o.yaw += wrap(d.yaw - o.side * 0.75 - o.yaw) * ease(12, dt); o.sp = d.speed; run = clamp(d.speed / 6); open = 0.12; head = Math.sin(o.t * 34) * 0.3; o.low = 0.05; const k = big ? 0.12 : 1; if (!d.air) { d.vx *= 1 - 0.75 * k * dt; d.vz *= 1 - 0.75 * k * dt; d.w += o.side * 1.5 * k * dt; if (!big) d.rv += Math.sin(o.t * 34) * 3 * dt; }
        if (o.hold <= 0 || d.air || d.speed < 0.5) { o.hold = 0; o.cool = rnd(1.1, 2.2); o.sp *= 0.72; if (R() < 0.4) noise.yip(o.x, o.y + 0.5, o.z); else bark(); }
      } else {
        const S = T.hood.dogSpeed, to = far > 9 ? Math.max(S, Math.min(S * 1.5, d.speed * 1.12)) : l < 0.6 ? d.speed : l < 3 ? Math.max(3.5, Math.min(S, d.speed + 2.2)) : S; o.sp += (to - o.sp) * ease(3.2, dt); const a = Math.atan2(tx - o.x, tz - o.z); o.yaw += wrap(a - o.yaw) * ease(l < 2 ? 12 : 7, dt); o.x += Math.sin(o.yaw) * Math.min(o.sp, l / dt) * dt; o.z += Math.cos(o.yaw) * Math.min(o.sp, l / dt) * dt; run = clamp(o.sp / 7); open = 0.35; if ((o.bark -= dt) < 0) bark(clamp(0.6 + 5 / far));
        if (l < 0.55 && o.cool <= 0 && !d.air) { o.hold = rnd(0.45, 1.1); o.bites++; noise.chomp(o.x, o.y + 0.4, o.z); noise.growl(o.x, o.y + 0.4, o.z); on.dog('bite'); }
      }
      if ((o.t > T.hood.dogRun && o.hold <= 0) || (o.t > 4 && far > 30) || (d.speed < 0.6 && o.t > 6)) { o.st = 'puff'; o.t = 0; on.dog(d.speed > 2 || far > 8 ? 'lost' : 'bored'); }
    } else if (o.st === 'puff') { sit = 1; open = 0.55 + 0.3 * Math.sin(time * 17); o.sp = 0; o.yaw += wrap(Math.atan2(d.x - o.x, d.z - o.z) - o.yaw) * ease(4, dt); if (o.t > 0.8 && o.t < 3.2 && (o.bark -= dt) < 0) { bark(0.6); o.bark = 1.2; } if (o.t > 4.5) { o.st = 'home'; o.t = 0; } }
    else if (o.st === 'home') { const f = front(o.home), out = f.z + f.s * 2.2, near = Math.abs(o.x - f.x) < 0.5 && (o.z - f.z) * f.s < 3, tx = f.x, tz = near || (o.z - f.z) * f.s < 0.6 ? f.z - f.s : out, l = Math.hypot(tx - o.x, tz - o.z), v = o.fled ? 9 : 4.2; wag = o.fled ? 0 : 1; o.sp += (v - o.sp) * ease(4, dt); o.yaw += wrap(Math.atan2(tx - o.x, tz - o.z) - o.yaw) * ease(near ? 14 : 5, dt); o.x += Math.sin(o.yaw) * Math.min(o.sp * dt, l); o.z += Math.cos(o.yaw) * Math.min(o.sp * dt, l); run = clamp(o.sp / 7); if ((o.z - f.z) * f.s < -0.35) { o.st = 'in'; o.t = 0; o.g.visible = false; o.fled = false; noise.knock?.(f.x, f.z); } else if (o.t > 40) { o.st = 'away'; o.g.visible = door.visible = false; later(); return; } }
    else if (o.st === 'in') { if (o.t > 0.5) { o.st = 'away'; door.visible = false; later(); } leaf.rotation.y += (0 - leaf.rotation.y) * ease(10, dt); return; }
    leaf.rotation.y += (-1.95 - leaf.rotation.y) * ease(11, dt);
    // never under the wheels: whatever you are driving is wider than it looks to a dog
    const inDoor = o.st === 'out' || (o.st === 'home' && Math.abs(o.x - front(o.home).x) < 0.7 && (o.z - front(o.home).z) * front(o.home).s < 2.6); if (!inDoor) fend(o, 0.3);
    { const [lx, lz] = local(o), HW = d.tank ? 2.7 : big ? 1.95 : 0.8, HL = d.tank ? 5.4 : big ? 3.1 : 1.2; if (Math.abs(lx) < HW && Math.abs(lz) < HL && Math.abs(d.y - o.y) < (big ? 3 : 1)) { if (lz > HL * 0.5 && !big && o.hop <= 0 && d.speed > 3) { o.vy = 5.6; o.hop = 0.01; noise.yip(o.x, o.y + 0.5, o.z); } else if (o.hop <= 0.3) { const s = Math.sign(lx) || o.side, [x, z] = world(s * HW, lz); o.x += (x - o.x) * ease(20, dt); o.z += (z - o.z) * ease(20, dt); } } }
    if (o.hop > 0) { o.vy -= 14 * dt; o.hop = Math.max(0, o.hop + o.vy * dt); }
    const h = heightAt(o.x, o.z); if (h > o.y) o.y += (h - o.y) * ease(26, dt); else { o.fall = (o.fall || 0) + 14 * dt; o.y = Math.max(h, o.y - o.fall * dt); if (o.y <= h) o.fall = 0; }
    o.sit += (sit - o.sit) * ease(8, dt); o.open += ((o.yap > 0 ? 1 : open) - o.open) * ease(24, dt); o.ph += dt * (5 + o.sp * 1.55) * (run > 0.05 ? 1 : 0); const q = Math.sin(o.ph), k = Math.cos(o.ph);
    o.g.position.set(o.x, o.y + o.hop + run * Math.max(0, q) * 0.13, o.z); o.g.rotation.y = o.yaw; o.b.rotation.x = run * k * -0.2 - o.sit * 0.96 - (o.yap > 0 ? 0.1 : 0) + (o.hop > 0 ? -0.3 : 0); o.b.position.y = 0.44 - o.sit * 0.165 - (o.hold > 0 ? 0.04 : 0); o.neck.rotation.set(run * k * 0.16 + o.sit * 0.84 - (o.yap > 0 ? 0.35 : 0) + (o.hold > 0 ? 0.35 : 0), head, 0); o.jaw.rotation.x = o.open * 0.75; o.tail.rotation.set(o.fled ? 2.4 : -0.35 + run * -0.5, 0, wag * Math.sin(time * 19) * 0.55);
    o.legs.forEach((g, i) => { g.rotation.x = i < 2 ? run * (-q * 1.05 + (i ? 0.22 : -0.22)) + o.sit * 0.96 : run * (q * 1.05 + (i % 2 ? 0.22 : -0.22)) - o.sit * 0.54; });
    if (run > 0.5 && R() < dt * 14 && !phone) fx.burst(o.x, h + 0.05, o.z, surfAt(o.x, o.z), 0.35);
  }

  // ---------------------------------------------------------------- the cats
  const BOX = (() => { const P = new Parts(); for (const [w, l, x, z] of [[0.62, 0.02, 0, 0.21], [0.62, 0.02, 0, -0.21], [0.02, 0.42, 0.3, 0], [0.02, 0.42, -0.3, 0]]) P.box(w, 0.3, l, '#b98d5b', [x, 0.15, z]); P.box(0.6, 0.02, 0.42, '#8d6a41', [0, 0.02, 0]); P.box(0.6, 0.015, 0.2, '#c69a66', [0, 0.27, 0.3, 0.7, 0, 0]); P.box(0.6, 0.015, 0.2, '#c69a66', [0, 0.27, -0.3, -0.7, 0, 0]); P.box(0.08, 0.2, 0.005, '#dcc08e', [0, 0.15, 0.222]); return P.bake(); })();
  const cats = COATS.map((coat, i) => { const S = catShapes(coat), g = new THREE.Group(), o = { i, g, st: 'away', act: '', t: -i * 0.7, x: 0, y: 0, z: 0, yaw: 0, sp: 0, ph: R() * 6, vy: 0, hop: 0, up: 0, look: 0, nod: 0, on: null, wait: 0 }; o.b = group(g, 0, 0, 0); o.stand = group(o.b, 0, 0.215, 0); mesh(S.stand, o.stand); o.legs = [[0.04, 0.12], [-0.04, 0.12], [0.045, -0.13], [-0.045, -0.13]].map(([x, z]) => mesh(S.leg, o.stand, x, -0.035, z)); o.sit = mesh(S.sit, o.b); o.loaf = mesh(S.loaf, o.b); o.head = group(o.b, 0, 0, 0); mesh(S.head, o.head); o.paw = mesh(S.leg, o.b, 0.04, 0.2, 0.1); o.tail = mesh(S.tail, o.b); o.box = mesh(BOX, g); g.scale.setScalar(1.45); g.visible = false; root.add(g); return o; });
  const free = (x, z, r = 0.4) => !collide(x, z, r, hits).length && !junk.list.some((c) => Math.abs(c.x - x) < 6 && Math.abs(c.z - z) < 6 && junk.inside(c, x, z, r + 0.2)) && surfAt(x, z) !== 8 && !houses.list.some((o) => x > o.x0 - 0.5 && x < o.x1 + 0.5 && z > o.z0 - 0.5 && z < o.z1 + 0.5);
  const taken = (o, w) => cats.some((c) => c !== o && c.st !== 'away' && (c.on === w || c.act === o.act));
  const pickOf = (l) => l[(R() * l.length) | 0], range = (x, z) => { const q = Math.hypot(x - d.x, z - d.z); return q > 20 && q < 62; };
  // what a cat might be doing round here. Each finds itself a place, or gives up
  const ACTS = {
    roof(o) { const c = pickOf(junk.list.filter((q) => q.spot.fresh && !q.drive && !q.done && !q.folded && !q.awake && !q.S.big && !q.S.rack && q.S.roof < 1.9 && range(q.x, q.z))); if (!c || taken(o, c)) return false; Object.assign(o, { on: c, x: c.x + c.s * (c.S.r0 + c.S.r1) / 2, z: c.z + c.c * (c.S.r0 + c.S.r1) / 2, y: c.y + c.S.roof + 0.02, yaw: c.yaw + pickOf([0, 1.57, 3.14]), pose: R() < 0.6 ? 'loaf' : 'sit' }); return true; },
    fence(o) { const p = pickOf(props.list.filter((q) => q.kind === 'fence' && !q.gone && !q.awake && q.p.z > 0 && range(q.p.x, q.p.z))); if (!p || taken(o, p)) return false; const a = p.sp.yaw, ux = Math.cos(a), uz = -Math.sin(a), run = props.list.filter((q) => q.kind === 'fence' && !q.gone && !q.awake && Math.abs(q.sp.yaw - a) < 0.02).map((q) => ({ q, u: (q.p.x - p.p.x) * ux + (q.p.z - p.p.z) * uz, v: (q.p.x - p.p.x) * -uz + (q.p.z - p.p.z) * ux })).filter((k) => Math.abs(k.v) < 0.1 && Math.abs(k.u) < 9).sort((m, n) => m.u - n.u); let i = run.findIndex((k) => k.q === p), j = i; while (i > 0 && run[i].u - run[i - 1].u < 2.8) i--; while (j < run.length - 1 && run[j + 1].u - run[j].u < 2.8) j++; const list = run.slice(i, j + 1); if (list.length < 2) return false; Object.assign(o, { on: p, list: list.map((k) => k.q), ux, uz, bx: p.p.x, bz: p.p.z, u0: list[0].u - 0.9, u1: list[list.length - 1].u + 0.9, u: list[0].u, way: 1, pose: 'walk', y: heightAt(p.p.x, p.p.z) + 1.77 }); return true; },
    can(o) { const p = pickOf(props.list.filter((q) => q.kind === 'can' && !q.awake && !q.burst && !q.flat && q.p.y < heightAt(q.p.x, q.p.z) + 0.5 && range(q.p.x, q.p.z))); if (!p || taken(o, p)) return false; Object.assign(o, { on: p, x: p.p.x, z: p.p.z, y: heightAt(p.p.x, p.p.z) + 0.74, yaw: R() * 6.28, pose: 'sit' }); return true; },
    gnome(o) { const p = pickOf(props.list.filter((q) => q.kind === 'gnome' && !q.awake && !q.flat && q.p.z > 0 && q.p.y > heightAt(q.p.x, q.p.z) + 0.15 && range(q.p.x, q.p.z))); if (!p || taken(o, p)) return false; const a = R() * 6.28; Object.assign(o, { on: p, x: p.p.x - Math.sin(a) * 0.42, z: p.p.z - Math.cos(a) * 0.42, yaw: a, pose: 'sit', done: false }); return free(o.x, o.z, 0.2); },
    road(o) { for (let k = 0; k < 8; k++) { const x = d.x + (R() - 0.5) * 110, z = pickOf([24.65, 99.65]) + (R() - 0.5) * 3; if (range(x, z) && free(x, z, 1)) { Object.assign(o, { x, z, yaw: R() * 6.28, pose: 'loaf' }); return true; } } return false; },
    wash(o) { return lawn(o, 'sit'); }, stare(o) { return lawn(o, 'sit'); }, box(o) { return lawn(o, 'box'); }, sun(o) { return lawn(o, 'loaf'); }, hunt(o) { return lawn(o, 'walk'); },
  };
  function lawn(o, pose) { for (let k = 0; k < 9; k++) { const a = d.yaw + (R() - 0.5) * 2.4, l = rnd(22, 55), x = d.x + Math.sin(a) * l, z = d.z + Math.cos(a) * l, s = surfAt(x, z); if ((s === 0 || s === 3) && z > 11 && z < 134 && Math.abs(x) < 150 && free(x, z)) { Object.assign(o, { x, z, yaw: R() * 6.28, pose }); return true; } } return false; }
  const flee = (o, a = Math.atan2(o.x - d.x, o.z - d.z)) => { o.st = 'flee'; o.t = 0; o.to = a + (R() - 0.5) * 0.9; o.yaw = o.to; o.sp = 0; o.vy = 4.4; o.up = o.y - heightAt(o.x, o.z); o.hop = 0.01; o.on = null; noise.meow(o.x, o.y + 0.3, o.z, 1); if (gone(o) < 7) on.cat?.(); };
  // the tornado: the dog goes in, and each cat goes under the nearest car and stays there
  let hide = false; function shelter(on1) {
    hide = on1; if (!on1) { for (const o of cats) if (o.st === 'under') { o.st = 'stroll'; o.t = 0; o.to = o.yaw; } return; } if (dog.g.visible && !['in', 'home'].includes(dog.st)) { if (dog.st === 'chase') on.dog('lost'); Object.assign(dog, { st: 'home', t: 0, hold: 0, fled: true }); }
    for (const o of cats) if (o.st === 'be' || o.st === 'stroll' || o.st === 'flee' && o.t > 1.5) { let c = null, m = 32; for (const q of junk.list) { if (q.drive || q.stage > 1 || q.z < -9000) continue; const l = Math.hypot(q.x - o.x, q.z - o.z); if (l < m && !cats.some((k) => k !== o && k.den === q)) { m = l; c = q; } } o.den = c; o.st = c ? 'den' : 'flee'; o.t = 0; o.on = null; o.act = ''; o.up = 0; if (!c) { o.to = R() * 6.28; o.sp = 0; } }
  }
  function stepCat(o, dt) {
    o.t += dt; if (o.st === 'away') { if (o.t < 1.4 || hide || !hood()) return; o.t = R() * 0.5; const act = pickOf(Object.keys(ACTS)); if (cats.some((c) => c !== o && c.st !== 'away' && c.act === act)) return; o.act = act; o.on = null; if (!ACTS[act](o)) return; Object.assign(o, { st: 'be', t: 0, sp: 0, hop: 0, up: 0, vy: 0, wait: rnd(16, 34), n: 0, look: 0 }); if (!['roof', 'fence', 'can'].includes(act)) o.y = heightAt(o.x, o.z); o.g.visible = true; return; }
    const far = gone(o); if (far > 74 || (o.st === 'be' && o.t > o.wait + 20 && !seen(o.x, o.z))) { o.st = 'away'; o.g.visible = false; o.t = -R() * 2; return; }
    const v = d.speed, shy = (d.tank ? 10 : d.big ? 7.5 : 4.2) + v * 0.16; let pose = o.pose, run = 0, look = Math.sin(time * 0.4 + o.i * 2) * 0.5, nod = 0, lick = 0, bat = 0, crouch = 0;
    const eyes = wrap(Math.atan2(d.x - o.x, d.z - o.z) - o.yaw); if (far < 16 && Math.abs(eyes) < 1.4) look = eyes;
    if (o.st === 'be') {
      const c = o.on; if (c && (o.act === 'roof' ? c.awake || c.folded : o.act === 'fence' ? o.list.some((q) => q.gone || q.awake) : c.awake && !o.done)) return flee(o); if ((far < shy && v > 1.5 && Math.abs(d.y - o.y) < 4) || (dog.g.visible && Math.hypot(dog.x - o.x, dog.z - o.z) < 5 && o.act !== 'roof')) return flee(o, dog.g.visible && far > shy ? Math.atan2(o.x - dog.x, o.z - dog.z) : undefined);
      if (o.act === 'fence') { if (o.pause > 0) { o.pause -= dt; pose = 'sit'; } else { o.u += o.way * 0.62 * dt; run = 0.36; if (o.u > o.u1 || o.u < o.u0) { o.way *= -1; o.u = clamp(o.u, o.u0, o.u1); o.pause = rnd(1.5, 4); } } o.x = o.bx + o.ux * o.u; o.z = o.bz + o.uz * o.u; o.yaw += wrap(Math.atan2(o.ux * o.way, o.uz * o.way) - o.yaw) * ease(9, dt); }
      else if (o.act === 'wash') lick = 1;
      else if (o.act === 'can' && far > 16) lick = Math.sin(time * 0.3 + o.i) > 0 ? 1 : 0;
      else if (o.act === 'gnome' && !o.done && far < 34) { const k = o.t % 3.2; look = 0; nod = 0.25; bat = k > 2.2 && k < 2.9 ? Math.sin((k - 2.2) / 0.7 * Math.PI) : 0; if (k > 2.55 && o.n < Math.floor(o.t / 3.2) + 1) { o.n = Math.floor(o.t / 3.2) + 1; const s = Math.sin(o.yaw), q = Math.cos(o.yaw), last = o.n >= 3; c.awake = true; c.still = 0; c.v.x += s * (last ? 0.9 : 0.12); c.v.z += q * (last ? 0.9 : 0.12); c.w.x += q * (last ? 5 : 0.7); c.w.z -= s * (last ? 5 : 0.7); if (last) o.done = true; } }
      else if (o.act === 'hunt') { const k = o.t % 6; if (k < 3) { o.yaw += Math.sin(time * 0.6 + o.i) * dt * 0.5; const x = o.x + Math.sin(o.yaw) * 0.5 * dt, z = o.z + Math.cos(o.yaw) * 0.5 * dt; if (free(x, z, 0.2)) { o.x = x; o.z = z; } else o.yaw += 2 * dt; run = 0.3; crouch = 0.6; nod = 0.2; } else if (k < 4.6) { crouch = 1; nod = 0.15; look = 0; o.g.rotation.z = 0; o.wiggle = Math.sin(time * 16) * 0.12; } else if (o.hop <= 0 && k < 4.75) { o.vy = 3.1; o.hop = 0.01; o.sp = 2.6; } o.wiggle = k > 3 && k < 4.6 ? o.wiggle : 0; if (o.hop > 0) { const x = o.x + Math.sin(o.yaw) * o.sp * dt, z = o.z + Math.cos(o.yaw) * o.sp * dt; if (free(x, z, 0.2)) { o.x = x; o.z = z; } run = 0.6; } }
      if (R() < dt * 0.06 && far < 30) noise.meow(o.x, o.y + 0.3, o.z);
      if (o.act === 'road' && on.stuck?.(o.x, o.z) && o.t > 6) { o.honked = (o.honked || 0) + dt; if (o.honked > 5) { o.honked = 0; o.st = 'stroll'; o.t = 0; o.to = d.z > 60 ? 0 : Math.PI; noise.meow(o.x, o.y + 0.3, o.z); } }
    } else if (o.st === 'den' || o.st === 'under') {
      const c = o.den, x = c.x - o.x, z = c.z - o.z, l = Math.hypot(x, z); if (c.carry || c.fly || c.stage > 1 || (o.st === 'under' && l > 2)) { o.den = null; o.st = 'flee'; o.t = 0; o.sp = 4; o.to = R() * 6.28; } else if (o.st === 'den') { pose = 'walk'; run = 1; o.sp += (9 - o.sp) * ease(6, dt); o.yaw += wrap(Math.atan2(x, z) - o.yaw) * ease(12, dt); const s = Math.min(l, o.sp * dt); o.x += x / (l || 1) * s; o.z += z / (l || 1) * s; if (l < 0.4 || o.t > 8) { o.st = 'under'; o.sp = 0; o.t = 0; o.yaw = c.yaw + (R() < 0.5 ? 1.57 : -1.57); } } else { pose = 'loaf'; look = Math.sin(time * 0.7 + o.i) * 0.8; }
    } else if (o.st === 'stroll') { pose = 'walk'; run = 0.4; o.yaw += wrap(o.to - o.yaw) * ease(3, dt); o.x += Math.sin(o.yaw) * 1.1 * dt; o.z += Math.cos(o.yaw) * 1.1 * dt; if (o.t > 6) { o.st = 'be'; o.act = 'stare'; o.pose = 'sit'; o.t = 0; } if (far < shy && v > 1.5) return flee(o); }
    else if (o.st === 'flee') {
      pose = 'walk'; look = 0; if (o.t > 0.28) { o.sp += (11 - o.sp) * ease(9, dt); run = 1; } o.x += Math.sin(o.yaw) * o.sp * dt; o.z += Math.cos(o.yaw) * o.sp * dt; if (o.t > 0.4) { for (const c of collide(o.x, o.z, 0.25, hits)) { if (c.kind === 'bush') continue; o.x += c.nx * c.depth; o.z += c.nz * c.depth; o.to = Math.atan2(Math.sin(o.to) + c.nx * 0.6, Math.cos(o.to) + c.nz * 0.6); } if (far < 9 && v > 3) { const go = Math.atan2(d.vx, d.vz), a = Math.atan2(o.x - d.x, o.z - d.z), s = Math.sign(wrap(a - go)) || 1; o.to = go + s * 1.3; } } o.yaw += wrap(o.to - o.yaw) * ease(10, dt);
      if (o.t > 2.4 && far > 17) { o.sp = 0; o.st = 'be'; o.act = R() < 0.5 ? 'wash' : 'stare'; o.pose = 'sit'; o.t = 0; o.wait = 8; o.yaw = Math.atan2(d.x - o.x, d.z - o.z); } if (far < 1.7 && o.hop <= 0) { o.vy = 6; o.hop = 0.01; }
    }
    const ground = heightAt(o.x, o.z); if (o.hop > 0) { o.vy -= 14 * dt; o.hop += o.vy * dt; if (o.hop + o.up <= 0) { o.hop = 0; o.up = 0; o.vy = 0; } } if (o.st === 'flee') o.y = ground + o.up; else if (!['roof', 'fence', 'can'].includes(o.act)) o.y = ground; else if (o.act === 'roof') o.y = o.on.y + 1.43;
    const S = pose === 'sit', L = pose === 'loaf', B = pose === 'box', W = !S && !L && !B, air = o.hop > 0; o.sit.visible = S || B; o.loaf.visible = L; o.stand.visible = W; o.box.visible = B; o.paw.visible = S && (lick > 0 || bat > 0); o.tail.visible = !L && !B;
    o.ph += dt * (run > 0.7 ? 19 : 8) * (run > 0 ? 1 : 0); const q = Math.sin(o.ph), k = Math.cos(o.ph), gallop = run > 0.7 ? 1 : 0; o.look += (clamp(look, -1.35, 1.35) - o.look) * ease(6, dt); if (lick) nod = 0.55 + Math.sin(time * 9) * 0.16;
    o.g.position.set(o.x, o.y + Math.max(0, o.hop) + gallop * Math.max(0, q) * 0.1, o.z); o.g.rotation.set(0, o.yaw + (o.wiggle || 0), 0); o.stand.position.y = 0.215 - crouch * 0.075; o.stand.rotation.x = gallop * k * -0.28 + (air && !gallop ? -0.25 : 0); o.b.position.y = B ? 0.02 : 0;
    o.legs.forEach((g, i) => { g.rotation.x = air && o.t < 0.5 ? (i < 2 ? -0.7 : 0.7) : gallop ? (i < 2 ? -q : q) * 1.1 : run * 1.5 * Math.sin(o.ph + (i % 3 ? Math.PI : 0)) + crouch * (i < 2 ? -0.6 : 0.6); g.scale.y = 1 - crouch * 0.35; });
    const H = S || B ? [0, 0.4, 0.045] : L ? [0, 0.2, 0.2] : [0, 0.33 - crouch * 0.09, 0.27 - crouch * -0.02]; o.head.position.set(H[0], H[1] - (lick ? 0.05 : 0) + gallop * k * 0.02, H[2]); o.head.rotation.set(nod + (L && far > 20 ? 0.25 : 0), lick ? 0.35 : o.look, lick ? 0.25 : 0, 'YXZ');
    if (o.paw.visible) { o.paw.position.set(0.045, 0.25, 0.06); o.paw.rotation.x = lick ? -2.2 + Math.sin(time * 9) * 0.22 : -1.3 - bat * 0.5; o.paw.rotation.z = bat * -0.3; }
    if (o.tail.visible) { o.tail.position.set(0, S ? 0.05 : 0.245 - crouch * 0.07, S ? -0.15 : -0.19); const puffy = o.st === 'flee' && o.t < 0.9 ? 2.2 : 1; o.tail.scale.set(puffy, 1, puffy); o.tail.rotation.set(S ? -1.25 : gallop ? -1.1 : -0.15 - crouch * 1.1, 0, Math.sin(time * (o.act === 'stare' ? 2.6 : 1.5) + o.i) * (S ? 0.7 : 0.35)); }
  }
  return {
    dog, cats, pen, broke, send: () => send(true), root,
    update(dt, live) { time += dt; const near = d.z > -40 && d.x < 200; root.visible = near; if (!near) { if (dog.st !== 'away') { dog.st = 'away'; dog.g.visible = door.visible = false; later(); } return; } stepDog(dt, live); penned(dt, live); cats.forEach((o, i) => { if (i < T.hood.cats) stepCat(o, dt); else if (o.g.visible) { o.g.visible = false; o.st = 'away'; } }); },
    shelter,
    // the horn
    startle() { for (const o of cats) if (o.st === 'be' && gone(o) < 30) flee(o); if (dog.g.visible && gone(dog) < 26 && dog.st !== 'in' && dog.st !== 'out') { noise.yip(dog.x, dog.y + 0.5, dog.z); if (dog.st === 'chase') on.dog('lost'); dog.st = 'home'; dog.t = 0; dog.hold = 0; dog.fled = true; } },
    small: () => { const l = []; if (dog.g.visible && dog.st !== 'in') l.push(dog); for (const o of cats) if (o.st !== 'away' && !['roof', 'fence', 'can'].includes(o.act)) l.push(o); return l; },
    reset() { pen.next = rnd(4, 9); pen.near = pen.still = pen.angry = 0; noise.quietly?.(); dog.st = 'away'; dog.g.visible = door.visible = false; dog.fled = false; dog.next = Math.min(T.hood.dogEvery, 30) * rnd(0.5, 1); for (const o of cats) { o.st = 'away'; o.g.visible = false; o.t = R(); } },
  };
}
