// Go-kart test: what lives here. Deer that stand and stare and then run the wrong way, squirrels, birds going over and
// birds on the ground, and one bear, who now and then would like a word. Nobody is ever hurt: a deer you hit goes for a
// short flight, gets up, and leaves; the bear only wants to shove you.
// Everything is moved from here by hand (no physics but the deer's flight). Animals far from the kart are quietly picked
// up and put down again somewhere ahead of it, so a few of each feels like a lot. Sliders: T.life in tune.js.
import * as THREE from 'three';
import { Parts, place } from './mesh.js';
import { heightAt, collide, surfAt, L } from './world.js';
import { trail, trees, clearings, N } from './north.js';

const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k, dt) => 1 - Math.exp(-k * dt);
const wrap = (a) => { while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; return a; };
const oval = (P, col, x, y, z, rx, ry, rz, tilt = 0) => P.add(new THREE.IcosahedronGeometry(1, 1), col, place(x, y, z, tilt, 0, 0, rx, ry, rz));

// ---------------------------------------------------------------- the shapes. +z is forward, feet at 0
function deerShapes() {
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
function bearShapes() {
  const F = '#7d5130', D = '#5c3a22', T = '#c79a68', body = new Parts(), head = new Parts(), jaw = new Parts(), leg = new Parts();
  oval(body, F, 0, 0, -0.12, 0.46, 0.45, 0.72); oval(body, F, 0, 0.13, 0.4, 0.43, 0.45, 0.45); oval(body, D, 0, 0.36, 0.34, 0.27, 0.22, 0.33); oval(body, F, 0, 0.0, -0.58, 0.41, 0.41, 0.35); oval(body, '#93643c', 0, -0.2, 0.05, 0.36, 0.28, 0.6); body.ball(0.1, D, [0, 0.12, -0.93], 1);
  oval(head, F, 0, 0, 0, 0.27, 0.25, 0.27); oval(head, F, 0, -0.03, -0.2, 0.25, 0.26, 0.26); oval(head, T, 0, -0.02, 0.27, 0.13, 0.1, 0.19); oval(head, '#1b120c', 0, 0.045, 0.45, 0.055, 0.042, 0.035);
  for (const s of [-1, 1]) { head.ball(0.032, '#120c08', [s * 0.11, 0.08, 0.215], 1); head.ball(0.011, '#fff', [s * 0.118, 0.093, 0.243], 0); head.box(0.12, 0.024, 0.03, D, [s * 0.11, 0.135, 0.22, 0, 0, s * 0.34]); oval(head, F, s * 0.2, 0.22, -0.03, 0.09, 0.09, 0.05); oval(head, T, s * 0.2, 0.215, 0.0, 0.055, 0.055, 0.035); head.add(new THREE.ConeGeometry(0.017, 0.06, 4), '#fffbe8', place(s * 0.065, -0.115, 0.36, Math.PI, 0, 0)); }
  oval(jaw, T, 0, -0.02, 0.15, 0.1, 0.045, 0.16); oval(jaw, '#d1495b', 0, 0.018, 0.15, 0.06, 0.02, 0.12); for (const s of [-1, 1]) jaw.add(new THREE.ConeGeometry(0.014, 0.05, 4), '#fffbe8', place(s * 0.06, 0.035, 0.24));
  leg.cyl(0.19, 0.145, 0.5, F, [0, -0.2, 0], 8); leg.cyl(0.15, 0.16, 0.22, D, [0, -0.52, 0], 8); oval(leg, D, 0, -0.61, 0.07, 0.165, 0.075, 0.21); for (const x of [-0.09, -0.03, 0.03, 0.09]) leg.add(new THREE.ConeGeometry(0.016, 0.08, 4), '#e9dfc4', place(x, -0.63, 0.28, Math.PI / 2 + 0.3, 0, 0));
  return { body: body.bake(), head: head.bake(), jaw: jaw.bake(), leg: leg.bake() };
}
function squirrelShapes() {
  const F = '#a5633a', W = '#f1dfc2', body = new Parts(), tail = new Parts();
  oval(body, F, 0, 0.1, -0.02, 0.066, 0.075, 0.12, -0.25); oval(body, W, 0, 0.08, 0.05, 0.048, 0.055, 0.07); oval(body, F, 0, 0.2, 0.11, 0.05, 0.05, 0.066); oval(body, W, 0, 0.185, 0.16, 0.026, 0.024, 0.03); body.ball(0.0105, '#1a110c', [0, 0.194, 0.187], 0);
  for (const s of [-1, 1]) { body.ball(0.0125, '#120c08', [s * 0.04, 0.213, 0.137], 0); body.add(new THREE.ConeGeometry(0.018, 0.05, 4), F, place(s * 0.032, 0.262, 0.09)); oval(body, F, s * 0.05, 0.045, -0.06, 0.03, 0.045, 0.055); body.box(0.022, 0.018, 0.065, '#7d4827', [s * 0.048, 0.01, -0.03]); body.box(0.018, 0.07, 0.02, F, [s * 0.034, 0.045, 0.085]); }
  tail.tube([[0, 0.0, 0.02], [0, 0.05, -0.05], [0, 0.13, -0.075]], 0.036, '#a5633a', false, 5, 6); oval(tail, '#b9774a', 0, 0.17, -0.075, 0.056, 0.12, 0.062, 0.1); oval(tail, '#cf9464', 0, 0.265, -0.035, 0.047, 0.06, 0.055, 0.7);
  return { body: body.bake(), tail: tail.bake() };
}
function birdShapes() {
  const body = new Parts(), wing = new Parts();
  oval(body, '#ffffff', 0, 0, 0, 0.055, 0.052, 0.12); body.ball(0.046, '#ffffff', [0, 0.034, 0.11], 1); body.add(new THREE.ConeGeometry(0.014, 0.05, 4), '#e8a11c', place(0, 0.03, 0.17, Math.PI / 2, 0, 0)); body.box(0.055, 0.008, 0.11, '#c9ced4', [0, 0.008, -0.14]); for (const s of [-1, 1]) body.cyl(0.005, 0.005, 0.085, '#c98a2c', [s * 0.022, -0.075, -0.018, 0.5, 0, 0], 4); for (const s of [-1, 1]) body.ball(0.009, '#111', [s * 0.035, 0.045, 0.135], 0);
  wing.add(new THREE.BoxGeometry(0.21, 0.009, 0.11), '#ffffff', place(0.105, 0, 0)); wing.add(new THREE.BoxGeometry(0.12, 0.008, 0.075), '#b9c0c8', place(0.26, 0, -0.018, 0, -0.25, 0));
  return { body: body.bake(), wing: wing.bake() };
}

export function buildLife(scene, { T, d, sound, fx, phone, on }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), root = new THREE.Group(); scene.add(root); let time = 0, scared = 0, area = 'yard';
  const mesh = (g, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; m.position.set(x, y, z); parent.add(m); return m; };
  const gone = (o) => Math.hypot(o.x - d.x, o.z - d.z), hits = [];
  // where the kart is headed: a spot `far` metres on (along the trail when it is on it, else straight ahead), `side` metres off to one side
  let ti = 0;
  function ahead(far, side) {
    if (area === 'woods') { let b = 1e9; for (let i = 0; i < trail.length; i += 2) { const q = (trail[i].x - d.x) ** 2 + (trail[i].z - d.z) ** 2; if (q < b) { b = q; ti = i; } } const p = trail[ti], dir = Math.sin(d.yaw) * p.tx + Math.cos(d.yaw) * p.tz < 0 ? -1 : 1, q = trail[clamp(ti + Math.round(far / 0.8) * dir, 4, trail.length - 10)]; return { x: q.x - q.tz * side, z: q.z + q.tx * side, tx: q.tx, tz: q.tz }; }
    const s = Math.sin(d.yaw), c = Math.cos(d.yaw); return { x: d.x + s * far + c * side, z: d.z + c * far - s * side, tx: s, tz: c };
  }
  const clear = (x, z, r = 0.7) => x > -150 && x < 150 && z > N.gateZ + 4 && (z < 42 || (z > 54 && z < 73) || (z > 84 && z < 118) || (z > 129 && z < 135)) && !(z > -26.5 && z < 12 && x > -25 && x < 17 && z > 2) && !collide(x, z, r, hits).length && surfAt(x, z) !== 8;
  const seen = (x, z) => { const a = wrap(Math.atan2(x - d.x, z - d.z) - d.yaw); return Math.abs(a) < 0.95; };

  // ---------------------------------------------------------------- deer
  const DS = deerShapes(), deer = Array.from({ length: phone ? 3 : 4 }, (_, i) => {
    const g = new THREE.Group(), b = new THREE.Group(); b.position.y = 0.95; g.add(b); mesh(DS.body, b); const neck = new THREE.Group(); neck.position.set(0, 0.5, 0.66); b.add(neck); const h = mesh(DS.head, neck); if (i % 2 === 0) h.add(new THREE.Mesh(DS.horns, mat));
    const legs = [[0.11, 0.36], [-0.11, 0.36], [0.11, -0.36], [-0.11, -0.36]].map(([x, z]) => mesh(DS.leg, b, x, -0.12, z)); g.visible = false; root.add(g); const s = 0.92 + R() * 0.16 + (i % 2 ? -0.08 : 0); g.scale.setScalar(s);
    return { g, b, neck, h, legs, x: 0, y: 0, z: 0, yaw: 0, st: 'away', t: R() * 3, ph: R() * 6, sp: 0, spin: 0, vy: 0, vx: 0, vz: 0, hit: 0, look: 0, bold: false };
  });
  function putDeer(o) {
    for (let k = 0; k < 6; k++) { const s = R() < 0.5 ? -1 : 1, p = area === 'yard' && Math.abs(d.z - 25) < 9 ? { x: d.x + Math.sign(Math.sin(d.yaw) || 1) * (34 + R() * 34), z: R() < 0.5 ? 15.5 + R() * 2 : 35 + R() * 4 } : ahead(34 + R() * 30, s * (5 + R() * 5)); if (area === 'quarry' || !clear(p.x, p.z) || (gone({ x: p.x, z: p.z }) < 26)) continue; Object.assign(o, { x: p.x, z: p.z, yaw: R() * 6.28, st: 'graze', t: 0, bold: R() < 0.55, sp: 0, spin: 0 }); o.g.visible = true; return; }
    o.t = -1.5;
  }
  function runFrom(o, across) { o.st = 'run'; o.t = 0; const a = Math.atan2(o.x - d.x, o.z - d.z), r = d.speed > 1 ? Math.atan2(d.vx, d.vz) : d.yaw, side = Math.sign(wrap(a - r)) || 1; o.to = across ? r - side * 1.35 : r + side * (0.9 + R() * 0.4); sound.hoof?.(0.5); if (across && gone(o) < 20) sound.snort?.(0.7); }
  function stepDeer(o, dt) {
    o.t += dt; const far = gone(o), NEAR = d.tank ? 3.6 : d.big ? 1.3 : 0;
    if (o.st === 'away') { if (o.t > 1 && !hide) putDeer(o); return; }
    if (o.st !== 'fly' && (far > 85 || (far > 45 && !seen(o.x, o.z)))) { o.st = 'away'; o.g.visible = false; o.t = R(); return; }
    let headTo = 0, bob = 0;
    if (o.st === 'graze') { headTo = Math.sin(time * 0.5 + o.ph) > -0.2 ? 1.35 : 0.1; if (far < 24 && d.speed > 2) { o.st = 'stare'; o.t = 0; } }
    // it has seen you. It thinks about it
    else if (o.st === 'stare') { headTo = -0.2; o.yaw += wrap(Math.atan2(d.x - o.x, d.z - o.z) - o.yaw) * ease(5, dt) * 0.6; if (far < (o.bold ? 13.5 : 11) + d.speed * 0.25 && o.t > 0.25) runFrom(o, o.bold); else if (far > 34) { o.st = 'graze'; } }
    else if (o.st === 'run') {
      o.sp += (9.5 - o.sp) * ease(4, dt); o.yaw += wrap(o.to - o.yaw) * ease(7, dt); o.x += Math.sin(o.yaw) * o.sp * dt; o.z += Math.cos(o.yaw) * o.sp * dt;
      for (const c of collide(o.x, o.z, 0.45, hits)) { if (c.kind === 'bush') continue; o.x += c.nx * c.depth; o.z += c.nz * c.depth; o.to = Math.atan2(Math.sin(o.to) + c.nx * 0.5, Math.cos(o.to) + c.nz * 0.5); }
      o.ph += dt * 10.5; headTo = -0.1; bob = Math.max(0, Math.sin(o.ph)) * 0.34; if (o.t > 3.4 && far > 20) { o.st = 'graze'; o.sp = 0; }
    } else if (o.st === 'fly') {
      o.vy -= 13 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.spin += o.sv * dt; const h = heightAt(o.x, o.z); for (const c of collide(o.x, o.z, 0.45, hits)) { o.x += c.nx * c.depth; o.z += c.nz * c.depth; o.vx *= 0.5; o.vz *= 0.5; }
      if (o.y < h && o.vy < 0) { o.y = h; if (o.vy < -3) { o.vy *= -0.36; o.sv *= 0.55; o.vx *= 0.55; o.vz *= 0.55; sound.land(2.5); fx.burst(o.x, h, o.z, surfAt(o.x, o.z), 2.5); } else { o.st = 'down'; o.t = 0; o.vy = 0; } }
    } else if (o.st === 'down') { o.spin += (Math.round(o.spin / 6.2832) * 6.2832 + (o.t < 0.9 ? 1.5 : 0) - o.spin) * ease(o.t < 0.9 ? 9 : 7, dt); headTo = o.t > 1.2 ? Math.sin(o.t * 26) * 0.35 : 0.5; if (o.t > 1.9) { o.spin = 0; sound.snort?.(); runFrom(o, false); o.hit = 4; } }
    o.hit -= dt; if (o.st !== 'fly') o.y = heightAt(o.x, o.z);
    // the kart
    if (o.st !== 'fly' && o.st !== 'down' && o.hit <= 0 && far < NEAR + 1.35 && Math.abs(d.y - o.y) < 1.5) {
      const nx = (o.x - d.x) / (far || 1), nz = (o.z - d.z) / (far || 1), rel = d.vx * nx + d.vz * nz;
      if (rel > 3.5) { o.st = 'fly'; o.t = 0; o.vy = 4.2 + rel * 0.2; o.vx = d.vx * 0.75 + nx * 1.5; o.vz = d.vz * 0.75 + nz * 1.5; o.sv = (R() < 0.5 ? -1 : 1) * (7 + rel * 0.35); o.sp = 0; if (!d.big) { d.vx *= 0.8; d.vz *= 0.8; } sound.bonk?.(clamp(rel / 14)); sound.bleat?.(); on.deer?.(rel); }
      else { o.x += nx * (NEAR + 1.35 - far); o.z += nz * (NEAR + 1.35 - far); if (o.st !== 'run') runFrom(o, false); }
    }
    o.look += (headTo - o.look) * ease(o.st === 'down' ? 30 : 5, dt); o.neck.rotation.x = o.look; o.neck.position.set(0, 0.5 - Math.max(0, o.look) * 0.42, 0.66 + Math.max(0, o.look) * 0.05);
    const run = o.st === 'run' ? 1 : 0, air = o.st === 'fly', q = Math.sin(o.ph) * 0.95 * run; o.legs.forEach((l, i) => { l.rotation.x = air ? Math.sin(time * 22 + i * 1.7) * 0.9 : (i < 2 ? -q : q) + (i % 2 ? 0.16 : -0.16) * run + Math.sin(time * 0.7 + i) * 0.02; });
    o.g.position.set(o.x, o.y + bob, o.z); o.g.rotation.set(0, o.yaw, 0); o.b.rotation.set(run * Math.cos(o.ph) * -0.2 + (air ? o.spin : 0), 0, air ? 0 : o.spin % 6.2832); o.b.position.y = 0.95 - (o.st === 'down' && o.t < 1.4 ? 0.62 : 0);
  }

  // ---------------------------------------------------------------- squirrels: from tree to tree, over the trail, up the trunk
  const SS = squirrelShapes(), squirrels = Array.from({ length: phone ? 5 : 8 }, () => { const g = new THREE.Group(); mesh(SS.body, g); const tail = mesh(SS.tail, g, 0, 0.05, -0.1); g.scale.setScalar(1.55); g.visible = false; root.add(g); return { g, tail, x: 0, y: 0, z: 0, yaw: 0, st: 'away', t: R() * 2, ph: R() * 6, up: 0, a: 0, tree: null, to: null, hop: 0, vy: 0 }; });
  const treeBy = (x, z, r0, r1, not) => { let pick = null, n = 0; for (const t of trees) { if (t === not || t.down || t.z < N.gateZ + 3) continue; const q = Math.hypot(t.x - x, t.z - z); if (q > r0 && q < r1 && R() < 1 / ++n) pick = t; } return pick; };
  const foot = (t, a) => ({ x: t.x + Math.sin(a) * ((t.big ? 0.62 : 0.4) * t.s + 0.3), z: t.z + Math.cos(a) * ((t.big ? 0.62 : 0.4) * t.s + 0.3) });
  function dash(o) { const p = ahead(9, 0), t = treeBy((o.x + p.x) / 2, (o.z + p.z) / 2, 1, 11, o.tree) || treeBy(o.x, o.z, 2, 14, o.tree); if (!t) return; o.to = t; o.ta = Math.atan2(o.x - t.x, o.z - t.z); o.st = 'dash'; o.t = 0; if (gone(o) < 14) sound.chitter?.(clamp(1 - gone(o) / 16)); }
  function stepSquirrel(o, dt) {
    o.t += dt; const far = gone(o);
    if (o.st === 'away') { if (o.t < 1 || area !== 'woods') return; o.t = R() * 0.5; const p = ahead(16 + R() * 26, (R() - 0.5) * 12), t = treeBy(p.x, p.z, 0, 9); if (!t || Math.hypot(t.x - d.x, t.z - d.z) < 12) return; const f = foot(t, R() * 6.28); Object.assign(o, { x: f.x, z: f.z, yaw: R() * 6.28, st: 'sit', t: 0, tree: t, up: 0, wait: 2 + R() * 5, shy: 6 + R() * 12 }); o.g.visible = true; return; }
    if (far > 48 || (far > 16 && !seen(o.x, o.z)) || area !== 'woods') { o.st = 'away'; o.g.visible = false; o.t = 0; return; }
    let hop = 0, tilt = 0;
    if (o.st === 'sit') { if ((far < o.shy && d.speed > 2) || o.t > o.wait) dash(o); }
    else if (o.st === 'dash') {
      const f = foot(o.to, o.ta), dx = f.x - o.x, dz = f.z - o.z, l = Math.hypot(dx, dz), sp = 7; o.yaw += wrap(Math.atan2(dx, dz) + Math.sin(o.t * 5) * 0.25 - o.yaw) * ease(14, dt); o.ph += dt * 17; hop = Math.abs(Math.sin(o.ph)) * 0.2; tilt = Math.cos(o.ph * 2) * 0.3;
      if (l < 0.35) { o.tree = o.to; o.st = far < 22 ? 'climb' : 'sit'; o.t = 0; o.wait = 2 + R() * 5; o.up = 0; o.a = o.ta; } else { o.x += dx / l * sp * dt; o.z += dz / l * sp * dt; }
    } else if (o.st === 'climb') {
      const top = 4.6, r = (o.tree.big ? 0.42 : 0.27) * o.tree.s; if (o.t < 1.5) o.up = Math.min(top, o.up + 4.2 * dt); else if (far > 11 && o.t > 4) o.up -= 2.2 * dt; if (o.up <= 0 && o.t > 2) { o.up = 0; o.st = 'sit'; o.t = 0; o.wait = 1 + R() * 4; } o.a += dt * (o.t < 1.5 ? 2.2 : 0);
      o.x = o.tree.x + Math.sin(o.a) * r; o.z = o.tree.z + Math.cos(o.a) * r;
    }
    // under your wheels: straight up in the air, every time
    if (o.st !== 'climb' && far < 1.7 && o.hop <= 0 && d.speed > 2) { o.vy = 6; o.hop = 0.01; sound.squeak?.(); on.squirrel?.(); }
    if (o.hop > 0) { o.vy -= 15 * dt; o.hop += o.vy * dt; if (o.hop < 0) o.hop = 0; }
    o.y = (o.st === 'climb' ? heightAt(o.tree.x, o.tree.z) + o.up : heightAt(o.x, o.z)) + hop + o.hop;
    o.g.position.set(o.x, o.y, o.z); if (o.st === 'climb') o.g.rotation.set(o.t < 1.5 || o.up > 3 ? -1.5 : 1.5, o.a + Math.PI, 0, 'YXZ'); else o.g.rotation.set(tilt + o.hop * 1.5, o.yaw, 0, 'YXZ');
    o.tail.rotation.x = o.st === 'sit' ? 0.1 + Math.max(0, Math.sin(time * 9 + o.ph)) * 0.25 * (Math.sin(time * 0.9 + o.ph) > 0.4) : -0.75 + tilt * 0.7;
  }

  // ---------------------------------------------------------------- birds: two flocks going round overhead, and some on the ground that are not staying
  const BS = birdShapes(), nSky = phone ? 6 : 9, nLand = phone ? 5 : 7, NB = nSky + nLand, bodies = new THREE.InstancedMesh(BS.body, mat, NB), wings = new THREE.InstancedMesh(BS.wing, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), NB * 2); for (const m of [bodies, wings]) { m.frustumCulled = false; root.add(m); }
  { const C = new THREE.Color(); for (let i = 0; i < NB; i++) { C.set(i < nSky ? '#3f434c' : ['#6d8fc0', '#c9684a', '#8f7a5d'][i % 3]); bodies.setColorAt(i, C); wings.setColorAt(i * 2, C); wings.setColorAt(i * 2 + 1, C); } }
  const land = Array.from({ length: nLand }, (_, i) => ({ x: 0, y: 0, z: 0, yaw: R() * 6.28, st: 'none', vx: 0, vy: 0, vz: 0, ph: R() * 6, off: [Math.cos(i * 2.4) * (0.4 + i * 0.2), Math.sin(i * 2.4) * (0.4 + i * 0.2)] })), flockAt = { x: 0, z: 0, t: -2, up: false }, center = { x: 4, z: -10 };
  const M = new THREE.Matrix4(), B = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), HID = new THREE.Matrix4().makeScale(0, 0, 0);
  // (flap = wings out, beating; fold = standing: wings along its sides, tail down)
  const bird = (i, x, y, z, yaw, pitch, roll, flap, fold = 0, size = 1) => { M.compose(P.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, roll, 'YXZ')), S.setScalar(size)); bodies.setMatrixAt(i, M); for (const s of [0, 1]) { B.copy(M).multiply(place(s ? -0.035 : 0.035, 0.02, 0.01, 0, s ? Math.PI : 0, 0)).multiply(place(0, 0, 0, 0, fold ? (s ? -1.5 : 1.5) : 0, fold ? 0 : flap)); if (fold) B.multiply(place(0, 0.005, 0, s ? -0.95 : 0.95, 0, 0, 0.56, 1, 0.75)); wings.setMatrixAt(i * 2 + s, B); } };
  function stepBirds(dt) {
    const show = T.life.birds; center.x += (d.x + Math.sin(d.yaw) * 22 - center.x) * ease(0.25, dt); center.z += (d.z + Math.cos(d.yaw) * 22 - center.z) * ease(0.25, dt);
    for (let i = 0; i < nSky; i++) {
      if (!show) { bodies.setMatrixAt(i, HID); wings.setMatrixAt(i * 2, HID); wings.setMatrixAt(i * 2 + 1, HID); continue; } const f = i % 2, k = i >> 1, dir = f ? -1 : 1, a = time * (f ? 0.23 : 0.31) * dir - k * 0.11 * dir + f * 2.4, r = (f ? 27 : 18) + (k % 2) * 1.4 + Math.sin(time * 0.6 + i) * 0.8, y = (area === 'woods' ? 10 : 12.5) + f * 4 + Math.sin(time * 0.8 + k * 1.7) * 0.7 + k * 0.25;
      const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r, glide = Math.sin(time * 0.7 + f * 2 + k * 0.3) > 0.35; bird(i, x, y + heightAt(center.x, center.z), z, dir > 0 ? -a : Math.PI - a, 0, dir * -0.35, glide ? 0.12 : Math.sin(time * 13 + i * 1.3) * 0.75, 0, 1.9);
    }
    // the ones on the ground: up they go when you come
    const F = flockAt; F.t += dt; const far = Math.hypot(F.x - d.x, F.z - d.z);
    if (F.t > 0 && !F.on && show && area !== 'quarry') { const p = ahead(26 + R() * 22, (R() - 0.5) * 3); F.t = -0.7; if (Math.hypot(p.x - d.x, p.z - d.z) > 20 && clear(p.x, p.z, 1.2)) { F.x = p.x; F.z = p.z; F.on = true; F.up = false; for (const b of land) Object.assign(b, { x: p.x + b.off[0], z: p.z + b.off[1], st: 'peck', yaw: R() * 6.28 }); } }
    if (F.on && !F.up && (far < 9 + d.speed * 0.35 || (time < scared && far < 45))) { F.up = true; F.t = 0; sound.flutter?.(0.9); on.birds?.(); land.forEach((b) => { const a = Math.atan2(b.x - d.x, b.z - d.z) + (R() - 0.5) * 1.6, v = 5 + R() * 3 + d.speed * 0.35; b.st = 'fly'; b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; b.vy = 3.6 + R() * 2.4; b.t = R() * 0.12; }); }
    if (F.on && ((F.up && F.t > 4.5) || (!F.up && far > 60) || !show)) { F.on = false; F.t = -1 - R() * 4; }
    land.forEach((b, k) => {
      const i = nSky + k; if (!F.on) { bodies.setMatrixAt(i, HID); wings.setMatrixAt(i * 2, HID); wings.setMatrixAt(i * 2 + 1, HID); return; }
      if (b.st === 'peck') { b.ph += dt; const peck = Math.max(0, Math.sin(b.ph * 5 + k)) * (Math.sin(b.ph * 0.9 + k * 2) > 0); if (R() < dt * 0.7) b.yaw += (R() - 0.5) * 2; b.y = heightAt(b.x, b.z) + 0.13 - peck * 0.02; bird(i, b.x, b.y, b.z, b.yaw, -0.5 + peck * 1.25, 0, 0, 1, 1.35); }
      else { b.t -= dt; if (b.t < 0) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy += (2.4 - b.vy) * ease(0.8, dt); } bird(i, b.x, b.y, b.z, Math.atan2(b.vx, b.vz), -0.35, 0, Math.sin(time * 30 + k * 2) * 1.05, 0, 1.35); }
    });
    bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- the bear
  // It comes out behind you, stands up, says what it thinks, and runs exactly where you ran (so it never meets a tree).
  // Keep going for a while and it gives up and sits down. Let it catch you and you get shoved.
  const KS = bearShapes(), bear = { g: new THREE.Group(), st: 'away', t: 0, x: 0, y: 0, z: 0, yaw: 0, ph: 0, sp: 0, next: 0, path: [], stand: 0, sit: 0, open: 0, spin: 0 };
  { const g = bear.g, b = bear.b = new THREE.Group(); b.position.y = 0.72; g.add(b); bear.bodyM = mesh(KS.body, b); const h = bear.head = new THREE.Group(); h.position.set(0, 0.28, 0.9); b.add(h); mesh(KS.head, h); bear.jaw = mesh(KS.jaw, h, 0, -0.1, 0.13); bear.legs = [[0.25, 0.42], [-0.25, 0.42], [0.26, -0.55], [-0.26, -0.55]].map(([x, z]) => mesh(KS.leg, b, x, -0.05, z)); g.scale.setScalar(1.18); g.visible = false; root.add(g); }
  const crumbs = [];
  const later = () => { bear.next = T.life.bearEvery * (0.6 + R() * 0.8); }; later();
  // it steps out up ahead, beside the way you are going, and stands up. Once you are past it, it comes
  function send(now = false) {
    if (bear.st !== 'away') return false;
    for (let k = 0; k < (now ? 14 : 4); k++) {
      const p = ahead(24 + R() * 7, (k % 2 ? 1 : -1) * (area === 'woods' ? 4 + R() : 4.5 + R() * 1.5)); if (!clear(p.x, p.z, 0.9) || Math.hypot(p.x - d.x, p.z - d.z) < 14 || !seen(p.x, p.z)) continue;
      Object.assign(bear, { x: p.x, z: p.z, y: heightAt(p.x, p.z), st: 'wait', t: 0, sp: 0, path: [], yaw: Math.atan2(d.x - p.x, d.z - p.z), min: 99, spin: 0, sit: 0, stand: 0, said: 0 }); bear.g.visible = true; sound.roar?.(1, 1, 'roar'); on.bear?.('seen'); return true;
    }
    return false;
  }
  function stepBear(dt, live) {
    const o = bear; o.t += dt;
    { const c = crumbs[crumbs.length - 1]; if (!c || Math.hypot(d.x - c.x, d.z - c.z) > 1) { if (c && Math.hypot(d.x - c.x, d.z - c.z) > 6) crumbs.length = 0; crumbs.push({ x: d.x, z: d.z }); if (crumbs.length > 60) crumbs.shift(); if (o.st === 'chase') o.path.push({ x: d.x, z: d.z }); } }
    if (o.st === 'away') { if (live && T.life.bear && area !== 'quarry' && !hide) { o.next -= dt * (area === 'woods' ? 1.5 : 0.8); if (o.next <= 0 && d.speed > 4 && !d.air) { if (send()) later(); else o.next = 2; } } return; }
    const far = gone(o), nx = (d.x - o.x) / (far || 1), nz = (d.z - o.z) / (far || 1); let stand = 0, sit = 0, open = 0, wave = 0;
    if (!live && o.st !== 'leave') { o.st = 'leave'; o.t = 0; }
    if (o.st === 'wait') {
      stand = 1; open = 0.55 + 0.45 * Math.sin(o.t * 7); wave = 1; o.yaw += wrap(Math.atan2(nx, nz) - o.yaw) * ease(8, dt); o.min = Math.min(o.min, far); const past = far < 13 && Math.sin(d.yaw) * -nx + Math.cos(d.yaw) * -nz < 0.1;
      if (past || (o.t > 1.2 && far > o.min + 3) || o.t > 7 || far < 2.4) { let b = 0, m = 1e9; crumbs.forEach((c, k) => { const q = Math.hypot(c.x - o.x, c.z - o.z); if (q <= m) { m = q; b = k; } }); o.path = m < 9 ? crumbs.slice(b).map((c) => ({ ...c })) : [{ x: d.x, z: d.z }]; o.st = 'chase'; o.t = 0; o.sp = Math.max(6, d.speed * 0.9); if (o.min < 40) sound.roar?.(0.9, 1.1, 'chase'); }
    }
    // (watching the weather. It is not interested in you, unless you drive at it, or the weather comes for it)
    else if (o.st === 'gaze') { stand = 1; open = 0.12 + 0.12 * Math.sin(o.t * 1.3); if (hide) o.yaw += wrap(Math.atan2(hide.x - o.x, hide.z - o.z) - o.yaw) * ease(2, dt); if (far < 7 || !hide || hide.near !== undefined && Math.hypot(hide.x - o.x, hide.z - o.z) < hide.r + 24) { o.st = 'leave'; o.t = 0; } else if (far > 95) { o.st = 'away'; o.g.visible = false; return; } }
    else if (o.st === 'chase') {
      // a bit quicker than a careful driver, a bit slower than a good one; it never gets far behind, or right on top, for long
      const S = T.life.bearSpeed, want = far > 7.5 ? Math.max(S, Math.min(S * 1.7, d.speed * 1.12)) : far < 3.5 ? S * 0.96 : S; o.sp += (want - o.sp) * ease(2.2, dt); let go = o.sp * dt;
      while (go > 0 && o.path.length > 1) { const p = o.path[0], l = Math.hypot(p.x - o.x, p.z - o.z); if (l < go) { o.x = p.x; o.z = p.z; o.path.shift(); go -= l; } else { o.x += (p.x - o.x) / l * go; o.z += (p.z - o.z) / l * go; go = 0; } }
      if (o.path.length <= 3 || far < 5) { o.x += nx * go * (go > 0 ? 1 : 0); o.z += nz * go * (go > 0 ? 1 : 0); } const p = o.path[Math.min(2, o.path.length - 1)]; const a = far < 4 || !p ? Math.atan2(nx, nz) : Math.atan2(p.x - o.x, p.z - o.z); o.yaw += wrap(a - o.yaw) * ease(9, dt); o.ph += dt * (4 + o.sp * 0.75); open = 0.35 + 0.3 * Math.sin(time * 5); if (Math.floor(o.ph / 3.1416) !== o.step) { o.step = Math.floor(o.ph / 3.1416); if (far < 26) sound.paw?.(clamp(1 - far / 28)); }
      if (o.t > 4 && Math.floor(o.t / 3.6) !== o.said) { o.said = Math.floor(o.t / 3.6); if (far < 24) sound.roar?.(0.5, 1, 'growl'); }
      if (far < 1.75 + (d.tank ? 3.2 : d.big ? 1.3 : 0) && Math.abs(d.y - o.y) < 1.4 && o.t > 0.3) {
        const rel = -(d.vx * nx + d.vz * nz);
        if (rel > 8 && ((d.boost || 0) > 0.35 || d.big)) { o.st = 'flop'; o.t = 0; o.sv = 9; sound.bonk?.(1); sound.roar?.(0.6, 1.5, 'groan'); if (!d.big) { d.vx *= 0.6; d.vz *= 0.6; } fx.burst(o.x, o.y + 0.5, o.z, 1, 6); on.bear?.('bowled'); }
        else { const s = Math.sin(d.yaw), c = Math.cos(d.yaw), side = R() < 0.5 ? -1 : 1, q = d.big ? 0.2 : 1; d.vx += (nx * 4.5 + c * side * 3.4) * q; d.vz += (nz * 4.5 - s * side * 3.4) * q; d.w += side * 4 * q; d.hv += 0.9 * q; d.rv += side * 2.2 * q; o.st = 'swipe'; o.t = 0; sound.roar?.(1, 1.15, 'swipe'); sound.bonk?.(0.9); fx.burst(d.x, d.y + 0.3, d.z, 1, 5); on.bear?.('caught'); }
      }
      else if (o.t > T.life.bearRun || (o.t > 5 && far > 40)) { o.st = 'puff'; o.t = 0; if (far < 30) sound.roar?.(0.5, 0.8, 'groan'); on.bear?.('lost'); }
    } else if (o.st === 'swipe') { stand = o.t < 0.9 ? 1 : 0; open = 0.8; wave = o.t < 0.5 ? 1 : 0; if (o.t > 1.3) { o.st = 'puff'; o.t = 0; } }
    // worn out: down on its backside, waving
    else if (o.st === 'puff') { sit = 1; open = 0.5 + 0.4 * Math.sin(o.t * 9); wave = o.t > 0.7 ? 0.8 : 0; o.yaw += wrap(Math.atan2(nx, nz) - o.yaw) * ease(3, dt); if (o.t > 6 || (far > 45 && o.t > 2)) { o.st = 'leave'; o.t = 0; } }
    else if (o.st === 'flop') { o.spin = Math.min(Math.PI, o.spin + o.sv * dt); if (o.t > 2.6) { o.spin = 0; o.st = 'leave'; o.t = 0; sound.roar?.(0.3, 1.3, 'growl'); } }
    else if (o.st === 'leave') { const a = Math.atan2(-nx, -nz); o.yaw += wrap(a - o.yaw) * ease(3, dt); o.x += Math.sin(o.yaw) * 6 * dt; o.z += Math.cos(o.yaw) * 6 * dt; o.ph += dt * 8; if (far > 34 || o.t > 7) { o.st = 'away'; o.g.visible = false; later(); return; } for (const c of collide(o.x, o.z, 0.6, hits)) { o.x += c.nx * c.depth; o.z += c.nz * c.depth; } }
    const h = heightAt(o.x, o.z); o.y += (h - o.y) * ease(18, dt); if (Math.abs(h - o.y) > 2) o.y = h; o.stand += (stand - o.stand) * ease(9, dt); o.sit += (sit - o.sit) * ease(7, dt); o.open += (open - o.open) * ease(14, dt);
    const moving = o.st === 'chase' || o.st === 'leave' ? 1 : 0, q = Math.sin(o.ph), up = o.stand * 1.15 + o.sit * 0.95; o.g.position.set(o.x, o.y + moving * Math.abs(Math.cos(o.ph)) * 0.16, o.z); o.g.rotation.set(0, o.yaw, o.spin);
    o.b.position.y = (o.spin ? 0.72 - o.spin * 0.36 : 0.72) + o.stand * 0.42 - o.sit * 0.18; o.b.rotation.x = -up + moving * Math.cos(o.ph) * 0.17; o.head.rotation.x = up * 0.98 - moving * Math.cos(o.ph) * 0.12 - o.open * 0.12; o.jaw.rotation.x = o.open * 0.62;
    o.legs.forEach((l, i) => { const f = i < 2; l.rotation.set(o.spin ? Math.sin(time * 13 + i * 2) * 0.7 : f ? moving * (-q * 0.95 + (i ? 0.2 : -0.2)) - o.stand * 1.25 - o.sit * 0.35 : moving * (q * 0.95 + (i % 2 ? 0.2 : -0.2)) + o.stand * 1.12 - o.sit * 0.65, 0, 0); if (i === 1 && wave) { l.rotation.x = -2.1; l.rotation.z = Math.sin(time * 9) * 0.5; } });
  }

  function update(dt, where, live) {
    time += dt; area = where; const near = d.z > N.gateZ - 30;
    root.visible = near || bear.st !== 'away'; if (!root.visible) return;
    for (const o of deer) { if (T.life.deer) stepDeer(o, dt); else if (o.g.visible) { o.g.visible = false; o.st = 'away'; } }
    for (const o of squirrels) { if (T.life.squirrels) stepSquirrel(o, dt); else if (o.g.visible) { o.g.visible = false; o.st = 'away'; } }
    stepBirds(dt); stepBear(dt, live);
  }
  function reset() { for (const o of [...deer, ...squirrels]) { o.st = 'away'; o.g.visible = false; o.t = R(); } bear.st = 'away'; bear.g.visible = false; crumbs.length = 0; center.x = d.x + Math.sin(d.yaw) * 22; center.z = d.z + Math.cos(d.yaw) * 22; flockAt.on = false; flockAt.t = -1; later(); }
  // the tornado (storm.js): the deer run, nothing new comes out, and the bear stands at the edge of the trees and watches it. null = it is over
  let hide = null; function shelter(S) {
    hide = S; if (!S) { if (bear.st === 'gaze') { bear.st = 'leave'; bear.t = 0; } return; } for (const o of deer) if (o.st === 'graze' || o.st === 'stare') { runFrom(o, false); o.to = Math.atan2(o.x - S.x, o.z - S.z); } for (const o of squirrels) if (o.st === 'sit') dash(o);
    if (bear.st !== 'away' || !T.life.bear || area === 'quarry' || S.stage === 'clear') return; const woods = area === 'woods'; for (let k = 0; k < 12; k++) { const p = woods ? ahead(20 + R() * 9, (k % 2 ? 1 : -1) * (4.5 + R() * 2)) : { x: clamp(d.x + (R() - 0.5) * 46, -46, 44), z: -31 - R() * 3 }; if (!clear(p.x, p.z, 0.9) || Math.hypot(p.x - d.x, p.z - d.z) < 15 || Math.hypot(p.x - S.x, p.z - S.z) < S.r + 45) continue; Object.assign(bear, { x: p.x, z: p.z, y: heightAt(p.x, p.z), st: 'gaze', t: 0, sp: 0, path: [], yaw: Math.atan2(S.x - p.x, S.z - p.z), spin: 0, sit: 0, stand: 1 }); bear.g.visible = true; return; }
  }
  // a monster truck's horn: everything with ears leaves
  function startle() { scared = time + 0.15; for (const o of deer) if (T.life.deer && (o.st === 'graze' || o.st === 'stare') && gone(o) < 50) runFrom(o, false); for (const o of squirrels) if (T.life.squirrels && o.st === 'sit' && gone(o) < 40) dash(o); }
  return { update, reset, startle, shelter, send: () => send(true), deer, squirrels, bear, birds: land, flock: flockAt, putDeer, get behind() { return bear.st === 'chase' || (bear.st === 'puff' && bear.t < 1.6 && bear.y > -99); } };
}
