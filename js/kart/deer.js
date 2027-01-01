// Go-kart test: the deer. There are six of them on the whole map, and no more. They live in the woods, along the stream and at the edges
// of the farm, and get on with it: they graze, wander, drink, chase about for no reason and go over fences. Now and then one of them, only
// ever one, turns up on somebody's lawn. A truck coming near sends them off; they never stop on a road. One that is hit goes for a short
// flight, gets up and leaves. Out of sight and far off, they move from one of their places to another. Sliders: T.life in tune.js.
import * as THREE from 'three';
import { Parts, place } from './mesh.js';
import { heightAt, collide, surfAt, atHome, HOOD, COUNTY } from './world.js';
import { edge } from './streets.js';
import { N, trees as WOODS, trailDist, creekDist, creek as BROOK, clearings } from './north.js';
import { east, west, level } from './creek.js';
import { pasture, corn } from './sites.js';
import { barn } from './county.js';

const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k, dt) => 1 - Math.exp(-k * dt);
const wrap = (a) => { while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; return a; };
const oval = (P, col, x, y, z, rx, ry, rz, tilt = 0) => P.add(new THREE.IcosahedronGeometry(1, 1), col, place(x, y, z, tilt, 0, 0, rx, ry, rz));
export const MOST = 6;
// how far it is to the edge of the nearest road (under nothing = on it)
const offRoad = (x, z) => (atHome(x, z) ? edge(x, z) : COUNTY.off(x, z));

// +z is forward, feet at 0
function shapes() {
  const F = '#a8713f', D = '#8a5a30', W = '#f0e4cc', body = new Parts(), head = new Parts(), horns = new Parts(), leg = new Parts();
  oval(body, F, 0, 0, 0, 0.2, 0.235, 0.52); oval(body, F, 0, 0.05, 0.32, 0.19, 0.25, 0.27); oval(body, W, 0, -0.13, 0.02, 0.15, 0.13, 0.42); oval(body, W, 0, 0.05, -0.47, 0.12, 0.15, 0.09); body.add(new THREE.ConeGeometry(0.055, 0.2, 5), W, place(0, 0.17, -0.54, -2.3, 0, 0));
  body.add(new THREE.CylinderGeometry(0.08, 0.135, 0.52, 7), F, place(0, 0.29, 0.53, 0.55, 0, 0)); body.add(new THREE.CylinderGeometry(0.055, 0.09, 0.4, 6), W, place(0, 0.22, 0.6, 0.55, 0, 0));
  for (let k = 0; k < 9; k++) body.ball(0.021, W, [(k % 2 ? 1 : -1) * (0.13 + (k % 3) * 0.017), 0.12 + (k % 2) * 0.03, -0.32 + k * 0.065], 0);
  oval(head, F, 0, 0.04, 0.06, 0.088, 0.095, 0.13); oval(head, F, 0, 0.0, 0.2, 0.053, 0.053, 0.11); oval(head, W, 0, -0.03, 0.2, 0.046, 0.04, 0.095); head.ball(0.031, '#231812', [0, 0.012, 0.3], 1);
  for (const s of [-1, 1]) { head.ball(0.026, '#17100c', [s * 0.074, 0.065, 0.11], 1); head.ball(0.009, '#fff', [s * 0.09, 0.075, 0.122], 0); head.add(new THREE.ConeGeometry(0.047, 0.2, 5), D, place(s * 0.145, 0.13, 0.0, -0.2, 0, -s * 1.05, 1, 1, 0.5)); }
  for (const s of [-1, 1]) { horns.tube([[s * 0.04, 0.11, 0.03], [s * 0.13, 0.28, -0.04], [s * 0.2, 0.44, 0.03], [s * 0.16, 0.56, 0.12]], 0.015, '#d8c49a', false, 10, 5); horns.tube([[s * 0.12, 0.27, -0.03], [s * 0.1, 0.38, 0.09]], 0.012, '#d8c49a', false, 4, 5); horns.tube([[s * 0.19, 0.41, 0.01], [s * 0.29, 0.5, 0.06]], 0.011, '#d8c49a', false, 4, 5); }
  leg.cyl(0.052, 0.034, 0.4, F, [0, -0.17, 0], 6); leg.cyl(0.03, 0.023, 0.42, D, [0, -0.55, 0], 6); leg.cyl(0.03, 0.036, 0.07, '#231812', [0, -0.785, 0.005], 6);
  return { body: body.bake(), head: head.bake(), horns: horns.bake(), leg: leg.bake() };
}

export function buildDeer({ root, mat, T, d, sound, fx, seen, on }) {
  const DS = shapes(), hits = []; let time = 0, hide = null, spots = null, clock = 0;
  const mesh = (g, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; m.position.set(x, y, z); parent.add(m); return m; };
  const list = Array.from({ length: MOST }, (_, i) => {
    const g = new THREE.Group(), b = new THREE.Group(); b.position.y = 0.95; g.add(b); mesh(DS.body, b); const neck = new THREE.Group(); neck.position.set(0, 0.5, 0.66); b.add(neck); const h = mesh(DS.head, neck); if (i % 2 === 0) h.add(new THREE.Mesh(DS.horns, mat));
    const legs = [[0.11, 0.36], [-0.11, 0.36], [0.11, -0.36], [-0.11, -0.36]].map(([x, z]) => mesh(DS.leg, b, x, -0.12, z)); g.visible = false; root.add(g); g.scale.setScalar(0.96 + R() * 0.16 + (i % 2 ? -0.08 : 0));
    return { g, b, neck, h, legs, n: i, at: null, x: 0, y: 0, z: -9999, yaw: 0, st: 'away', t: 0, next: 3, move: R() * 8, ph: R() * 6, sp: 0, to: 0, up: 0, uv: 0, spin: 0, vy: 0, vx: 0, vz: 0, hit: 0, look: 0, gx: 0, gz: 0, fear: false };
  });
  const gone = (o) => Math.hypot(o.x - d.x, o.z - d.z), water = (x, z) => { const y = level(x, z); return y !== null && y > heightAt(x, z) + 0.02; };
  const free = (x, z, r = 0.8) => offRoad(x, z) > 6 && !water(x, z) && surfAt(x, z) !== 8 && !collide(x, z, r, hits).length;

  // ---------------------------------------------------------------- where they live: [kind, x, z, and the water's edge if there is any]
  function find() {
    spots = []; const far = (x, z, m) => spots.every((s) => Math.hypot(s.x - x, s.z - z) > m), add = (kind, x, z, more) => { if (free(x, z, 1.4) && far(x, z, 15)) spots.push({ kind, x, z, ...more }); };
    for (let k = 0, n = 0; k < 500 && n < 12; k++) { const x = N.wx0 + 5 + R() * (N.wx1 - N.wx0 - 10), z = N.gateZ + 10 + R() * (N.z1 - N.gateZ - 22), q = trailDist(x, z), was = spots.length; if (q < 4 || q > 17 || creekDist(x, z) < 2.5) continue; add('woods', x, z); n += spots.length - was; }
    for (const c of clearings.slice(0, 3)) add('woods', c.x + 5, c.z + 4);
    // the woods out in the county: wherever enough trees stand together
    { const L = COUNTY.trees; for (let k = 0, n = 0; k < 260 && n < 14; k++) { const t = L[(R() * L.length) | 0], x = t.x + (R() - 0.5) * 9, z = t.z + (R() - 0.5) * 9; if (offRoad(x, z) < 11 || offRoad(x, z) > 60 || L.reduce((m, q) => m + (Math.hypot(q.x - x, q.z - z) < 15 ? 1 : 0), 0) < 4) continue; const was = spots.length; add('woods', x, z); n += spots.length - was; } }
    // the stream: a step back from the water, and where to put its head down
    for (const line of [east, west, BROOK]) for (let i = 6; i < line.length - 6; i += 9) { const p = line[i], tx = p.tx ?? line[i + 1].x - p.x, tz = p.tz ?? line[i + 1].z - p.z, l = Math.hypot(tx, tz) || 1; for (const s of R() < 0.5 ? [1, -1] : [-1, 1]) { let w = 0; for (let m = 0.4; m < 6; m += 0.2) if (!water(p.x - tz / l * s * m, p.z + tx / l * s * m)) { w = m; break; } if (!w) continue; const x = p.x - tz / l * s * (w + 3.4), z = p.z + tx / l * s * (w + 3.4), was = spots.length; add('stream', x, z, { wx: p.x - tz / l * s * (w + 0.75), wz: p.z + tx / l * s * (w + 0.75), wy: Math.atan2(tz / l * s, -tx / l * s) }); if (spots.length > was) break; } }
    // the edges of the farm: along the pasture's fence, along the corn, behind the barn
    for (const f of [pasture, ...corn]) for (let k = 0; k < 4; k++) { const a = [[f.x0, f.z0], [f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1]][k], b = [[f.x1, f.z0], [f.x1, f.z1], [f.x0, f.z1], [f.x0, f.z0]][k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; for (let u = 14; u < l - 8; u += 27) add('farm', a[0] + (b[0] - a[0]) * u / l + nx * 5, a[1] + (b[1] - a[1]) * u / l + nz * 5, { over: Math.atan2(-nx, -nz) }); }
    add('farm', barn.x - 16, barn.z - 14); add('farm', barn.x + 15, barn.z - 17);
    // and other people's lawns
    for (let k = 0, n = 0; k < 400 && n < 9; k++) { const x = -128 + R() * 256, z = R() < 0.6 ? 46 + R() * 24 : 124 + R() * 22, e = edge(x, z); if (e < 6 || e > 16 || surfAt(x, z) !== 0) continue; const was = spots.length; add('town', x, z); n += spots.length - was; }
  }
  // one of its places, not where you can see it arrive. Only one of them ever goes to town, and only now and then
  function settle(o, first) {
    const town = !first && R() < 0.07 && !list.some((q) => q !== o && q.at?.kind === 'town'), turn = o.n % 3, want = town ? ['town'] : turn === 1 ? ['stream'] : turn === 2 ? ['farm'] : ['woods']; let best = null, m = 1e9;
    for (let k = 0; k < 26; k++) { const s = spots[(R() * spots.length) | 0]; if (s.kind === 'town' ? !town : !want.includes(s.kind) && k < 18) continue; const x = s.x + (R() - 0.5) * 3, z = s.z + (R() - 0.5) * 3, l = Math.hypot(x - d.x, z - d.z); if (l < 60 || (l < 150 && seen(x, z)) || !free(x, z) || list.some((q) => q !== o && q.at === s) || list.filter((q) => q !== o && Math.hypot(q.x - x, q.z - z) < 45).length > 1) continue; const q = Math.abs(l - 105) * (0.5 + R()); if (q < m) { m = q; best = [s, x, z]; } }
    if (!best) return false; Object.assign(o, { at: best[0], x: best[1], z: best[2], y: heightAt(best[1], best[2]), yaw: R() * 6.28, st: 'graze', t: 0, next: 2 + R() * 6, sp: 0, spin: 0, up: 0, uv: 0, fear: false, move: 25 + R() * 45 }); return true;
  }

  // ---------------------------------------------------------------- running, and what is in the way
  function bolt(o, to, fear) { o.st = 'run'; o.t = 0; o.to = to; o.fear = fear; o.next = fear ? 4 : 2 + R() * 2.5; if (fear) { sound.hoof?.(0.5); if (gone(o) < 24) sound.snort?.(0.6); } }
  function runFrom(o) {
    // away from you, and whichever way keeps it off the road
    const a = Math.atan2(o.x - d.x, o.z - d.z); let best = a, m = -1e9; for (const q of [0, 0.5, -0.5, 1, -1, 1.45, -1.45]) { let k = -Math.abs(q) * 5 + R() * 3; for (const l of [6, 14, 24]) { const x = o.x + Math.sin(a + q) * l, z = o.z + Math.cos(a + q) * l; k += clamp(offRoad(x, z), -4, 4) * 2; if (water(x, z)) k -= 4; if (collide(x, z, 0.5, hits).some((h) => !low(h, x, z))) k -= 4; } if (k > m) { m = k; best = a + q; } } bolt(o, best, true);
  }
  // something it can jump: a fence, a wall of tires, a hay bale lying down
  const low = (h, x, z) => !!h.c && h.c.top - heightAt(x, z) < 1.7;
  const leap = (o) => { o.uv = 5.7; o.up = 0.01; };
  function gallop(o, dt, fast) {
    o.sp += (fast - o.sp) * ease(4, dt); o.yaw += wrap(o.to - o.yaw) * ease(6, dt); const sx = Math.sin(o.yaw), cz = Math.cos(o.yaw); o.x += sx * o.sp * dt; o.z += cz * o.sp * dt;
    if (!o.up) { let jump = false; for (const m of [2.2, 3.4]) { const x = o.x + sx * m, z = o.z + cz * m; for (const h of collide(x, z, 0.35, hits)) { if (low(h, x, z)) jump = true; else { o.to = Math.atan2(Math.sin(o.to) + h.nx * 0.7, Math.cos(o.to) + h.nz * 0.7); } } if (!jump) for (const r of COUNTY.rails) if (!r.st && Math.abs(r.x - x) < 2 && Math.abs(r.z - z) < 2) { const u = (x - r.x) * Math.cos(r.yaw) - (z - r.z) * Math.sin(r.yaw), v = (x - r.x) * Math.sin(r.yaw) + (z - r.z) * Math.cos(r.yaw); if (Math.abs(u) < r.l / 2 + 0.2 && Math.abs(v) < 0.7) jump = true; } if (jump) break; } if (jump) leap(o); }
    for (const h of collide(o.x, o.z, 0.45, hits)) { if (h.kind === 'bush' || (o.up > 0 && low(h, o.x, o.z))) continue; o.x += h.nx * h.depth; o.z += h.nz * h.depth; if (o.up <= 0) o.to = Math.atan2(Math.sin(o.to) + h.nx * 0.5, Math.cos(o.to) + h.nz * 0.5); }
    // it goes over a road if it has to, straight across; it does not turn onto one
    if (!o.fear) { const x = o.x + sx * 9, z = o.z + cz * 9; if (offRoad(x, z) < 2.5 && offRoad(o.x, o.z) > 1) o.to += dt * 5 * (o.n % 2 ? 1 : -1); }
  }

  function step(o, dt) {
    o.t += dt; const far = gone(o), NEAR = d.tank ? 3.6 : d.big ? 1.3 : 0, close = o.x < 9000 && far < 125; let headTo = 0, bob = 0, moving = 0;
    // out of sight: it is still there. After a while it goes somewhere else
    if (o.st === 'away' || (!close && o.st !== 'fly' && o.st !== 'down')) { o.g.visible = false; o.move -= dt; if (o.st === 'run' || o.st === 'walk') { o.st = 'graze'; o.up = 0; o.sp = 0; } if (o.st !== 'away' && offRoad(o.x, o.z) < 2) o.move = 0; if (!hide && o.move <= 0 && (o.st === 'away' || far > 125) && !settle(o, o.st === 'away')) o.move = 3; return; }
    o.g.visible = true; const scare = (d.big ? 30 : 20) + d.speed * 0.45, coming = far < scare && (d.speed > 2 || far < 12);
    if (o.st !== 'fly' && o.st !== 'down' && !(o.st === 'run' && o.fear) && coming) { if (o.st === 'stare' ? o.t > 0.35 || far < scare * 0.7 : false) runFrom(o); else if (o.st !== 'stare') { o.st = 'stare'; o.t = 0; o.sp = 0; } }
    if (o.st === 'graze') {
      headTo = Math.sin(time * 0.5 + o.ph) > -0.45 ? 1.35 : 0.1;
      if (o.t > o.next) { o.t = 0; o.next = 4 + R() * 7; const q = R(); if (o.at?.kind === 'stream' && q < 0.45 && o.at.wx) { o.st = 'walk'; o.gx = o.at.wx; o.gz = o.at.wz; o.then = 'drink'; } else if (q < 0.7) { for (let k = 0; k < 8; k++) { const a = R() * 6.28, l = 3 + R() * 5, x = (o.at ? (o.at.x + o.x) / 2 : o.x) + Math.sin(a) * l, z = (o.at ? (o.at.z + o.z) / 2 : o.z) + Math.cos(a) * l; if (free(x, z)) { o.st = 'walk'; o.gx = x; o.gz = z; o.then = 'graze'; break; } } } else if (o.at?.kind !== 'town') bolt(o, o.at?.over !== undefined && R() < 0.75 ? o.at.over + (R() - 0.5) * 0.5 + (o.in ? Math.PI : 0) : R() * 6.28, false); if (o.st === 'run') o.in = !o.in; }
    } else if (o.st === 'walk') {
      const x = o.gx - o.x, z = o.gz - o.z, l = Math.hypot(x, z); o.sp += (1.15 - o.sp) * ease(4, dt); if (l > 0.3) { o.yaw += wrap(Math.atan2(x, z) - o.yaw) * ease(3, dt); o.x += Math.sin(o.yaw) * o.sp * dt; o.z += Math.cos(o.yaw) * o.sp * dt; } for (const h of collide(o.x, o.z, 0.45, hits)) { o.x += h.nx * h.depth; o.z += h.nz * h.depth; } moving = 0.45; o.ph += dt * 5.2; headTo = 0.25;
      if (l < 0.5 || o.t > 9) { o.st = o.then; o.t = 0; o.next = o.then === 'drink' ? 5 + R() * 6 : 4 + R() * 6; o.sp = 0; }
    } else if (o.st === 'drink') { o.yaw += wrap(o.at.wy - o.yaw) * ease(3, dt); headTo = Math.sin(time * 0.6 + o.ph) > -0.6 ? 1.62 + Math.sin(time * 5) * 0.03 : -0.1; if (o.t > o.next) { o.st = 'walk'; o.t = 0; o.gx = o.at.x; o.gz = o.at.z; o.then = 'graze'; } }
    // it has seen you. It thinks about it
    else if (o.st === 'stare') { headTo = -0.2; o.yaw += wrap(Math.atan2(d.x - o.x, d.z - o.z) - o.yaw) * ease(5, dt) * 0.6; if (far > scare + 8) { o.st = 'graze'; o.t = 0; } }
    else if (o.st === 'run') {
      gallop(o, dt, o.fear ? 11.5 : 8.5); o.ph += dt * 10.5; moving = 1; headTo = -0.1; bob = Math.max(0, Math.sin(o.ph)) * 0.36;
      if (o.t > o.next && o.up <= 0) { if (o.fear && far < 52) { o.next = o.t + 1; if (far < 24) runFrom(o); } else if (offRoad(o.x, o.z) > 3 && !water(o.x, o.z)) { o.st = 'graze'; o.t = 0; o.sp = 0; o.next = 3 + R() * 5; } else o.next = o.t + 0.3; }
    } else if (o.st === 'fly') {
      o.vy -= 13 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.spin += o.sv * dt; const h = heightAt(o.x, o.z); for (const c of collide(o.x, o.z, 0.45, hits)) { o.x += c.nx * c.depth; o.z += c.nz * c.depth; o.vx *= 0.5; o.vz *= 0.5; }
      if (o.y < h && o.vy < 0) { o.y = h; if (o.vy < -3) { o.vy *= -0.36; o.sv *= 0.55; o.vx *= 0.55; o.vz *= 0.55; sound.land(2.5); fx.burst(o.x, h, o.z, surfAt(o.x, o.z), 2.5); } else { o.st = 'down'; o.t = 0; o.vy = 0; } }
    } else if (o.st === 'down') { o.spin += (Math.round(o.spin / 6.2832) * 6.2832 + (o.t < 0.9 ? 1.5 : 0) - o.spin) * ease(o.t < 0.9 ? 9 : 7, dt); headTo = o.t > 1.2 ? Math.sin(o.t * 26) * 0.35 : 0.5; if (o.t > 1.9) { o.spin = 0; sound.snort?.(); runFrom(o); o.hit = 4; } }
    if (o.up > 0) { o.uv -= 13 * dt; o.up += o.uv * dt; bob = 0; if (o.up <= 0) o.up = o.uv = 0; }
    o.hit -= dt; if (o.st !== 'fly') o.y = heightAt(o.x, o.z);
    // whoever is driving
    if (o.st !== 'fly' && o.st !== 'down' && o.hit <= 0 && far < NEAR + 1.35 && Math.abs(d.y - o.y - o.up) < 1.5) {
      const nx = (o.x - d.x) / (far || 1), nz = (o.z - d.z) / (far || 1), rel = d.vx * nx + d.vz * nz;
      if (rel > 3.5) { o.st = 'fly'; o.up = 0; o.t = 0; o.vy = 4.2 + rel * 0.2; o.vx = d.vx * 0.75 + nx * 1.5; o.vz = d.vz * 0.75 + nz * 1.5; o.sv = (R() < 0.5 ? -1 : 1) * (7 + rel * 0.35); o.sp = 0; if (!d.big) { d.vx *= 0.8; d.vz *= 0.8; } sound.bonk?.(clamp(rel / 14)); sound.bleat?.(); on.deer?.(rel); }
      else { o.x += nx * (NEAR + 1.35 - far); o.z += nz * (NEAR + 1.35 - far); if (o.st !== 'run') runFrom(o); }
    }
    o.look += (headTo - o.look) * ease(o.st === 'down' ? 30 : 5, dt); o.neck.rotation.x = o.look; o.neck.position.set(0, 0.5 - Math.max(0, o.look) * 0.42, 0.66 + Math.max(0, o.look) * 0.05);
    const air = o.st === 'fly', over = o.up > 0, q = Math.sin(o.ph) * (moving > 0.6 ? 0.95 : 0.42) * (moving ? 1 : 0); o.legs.forEach((l, i) => { l.rotation.x = air ? Math.sin(time * 22 + i * 1.7) * 0.9 : over ? (i < 2 ? -1.15 : 1.05) * clamp(0.35 + o.up) : moving && moving < 0.6 ? (i === 0 || i === 3 ? q : -q) : (i < 2 ? -q : q) + (i % 2 ? 0.16 : -0.16) * moving + Math.sin(time * 0.7 + i) * 0.02; });
    o.g.position.set(o.x, o.y + bob + o.up, o.z); o.g.rotation.set(0, o.yaw, 0); o.b.rotation.set((over ? -o.uv * 0.075 : moving > 0.6 ? Math.cos(o.ph) * -0.2 : 0) + (air ? o.spin : 0), 0, air ? 0 : o.spin % 6.2832); o.b.position.y = 0.95 - (o.st === 'down' && o.t < 1.4 ? 0.62 : 0);
  }

  function update(dt) {
    time += dt; if (!spots) { if ((clock += dt) < 1.5) return; find(); for (const o of list) settle(o, true); }
    const n = T.life.deer ? Math.min(MOST, Math.round(T.life.deerMost ?? MOST)) : 0; for (const o of list) { if (o.n < n) step(o, dt); else if (o.st !== 'away') { o.st = 'away'; o.g.visible = false; o.x = 0; o.z = -9999; o.at = null; o.move = 0; } }
  }
  const calm = (o) => o.g.visible && o.st !== 'fly' && o.st !== 'down' && o.st !== 'run';
  return { list, update, get spots() { return spots; }, settle, bolt, runFrom,
    reset() { for (const o of list) { o.st = 'away'; o.g.visible = false; o.x = 0; o.z = -9999; o.at = null; o.move = o.n * 0.2; o.up = o.uv = 0; } },
    startle() { for (const o of list) if (calm(o) && gone(o) < 60) runFrom(o); },
    // the tornado: they run, away from it, and nobody new comes out until it is over
    shelter(S) { hide = S; if (S) for (const o of list) if (calm(o)) { bolt(o, Math.atan2(o.x - S.x, o.z - S.z), true); } },
    // for the panel and for looking at: one of them here, doing that
    show(n, x, z, st = 'graze', at = null) { const o = list[n]; Object.assign(o, { x, z, y: heightAt(x, z), at, st, t: 0, next: 30, sp: 0, up: 0, uv: 0, spin: 0, move: 99 }); return o; } };
}
