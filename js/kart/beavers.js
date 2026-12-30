// Go-kart test: two beavers, who live on the creek and have work to do. They pick a small tree on the bank, stand up and chew
// it through, watch it fall (one in three comes down across the trail), carry the branches off in their teeth, swim them to
// the dam (dam.js) and pack them in. Come too close and one stops, stands up, looks at you, slaps its tail on the water and
// goes under. Nothing you do hurts them: run into one and it bounces, shakes itself, and slaps its tail at you.
import * as THREE from 'three';
import { Parts, place } from './mesh.js';
import { heightAt, collide, boxCollider, dropCollider } from './world.js';
import { trees, trailDist, creekDist, groundN } from './north.js';
import { C, P, creek, wet, waterY, line, from, current } from './pond.js';

const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k, dt) => 1 - Math.exp(-k * dt), rnd = (k = 1) => (R() * 2 - 1) * k;
const wrap = (a) => { while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; return a; }, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the shapes. +z is forward. Flat faces, a few big ones: fur by the slab
const FUR = '#7a4526', FUR2 = '#8f552f', FUR3 = '#5f341d', DARK = '#382721', TAN = '#b98352', LIP = '#caa070';
export function beaverShapes() {
  // a lump with corners: how round it is comes from how few faces it has
  const lump = (p, col, x, y, z, rx, ry, rz, tilt = 0, seed = 1, det = 1, yaw = 0, roll = 0) => { const g = new THREE.IcosahedronGeometry(1, det), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const h = Math.sin(Math.round(a.getX(i) * 50) * 12.9 + Math.round(a.getY(i) * 50) * 78.2 + Math.round(a.getZ(i) * 50) * 37.7 + seed) * 43758.5, k = 0.93 + 0.13 * (h - Math.floor(h)); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } g.computeVertexNormals(); p.add(g, col, place(x, y, z, tilt, yaw, roll, rx, ry, rz)); };
  const tuft = (p, col, x, y, z, rx, ry, rz, s = 1) => p.add(new THREE.ConeGeometry(0.085 * s, 0.13 * s, 4), col, place(x, y, z, rx, ry, rz, 1, 1, 0.5));
  const body = new Parts(), head = new Parts(), tail = new Parts(), arm = new Parts(), leg = new Parts(), branch = new Parts();
  // the body: all of it is behind. Origin at the hips
  lump(body, FUR, 0, 0.02, 0.0, 0.33, 0.315, 0.36, 0, 1); lump(body, FUR, 0, 0.03, 0.34, 0.275, 0.27, 0.31, 0.1, 2); lump(body, FUR2, 0, 0.17, 0.12, 0.235, 0.18, 0.36, 0.08, 3); lump(body, FUR3, 0, -0.13, 0.12, 0.27, 0.19, 0.4, 0, 4); lump(body, TAN, 0, -0.17, 0.28, 0.185, 0.15, 0.25, 0, 5);
  for (const s of [-1, 1]) { lump(body, FUR2, s * 0.2, -0.02, -0.06, 0.18, 0.23, 0.24, 0, 6 + s, 1); tuft(body, FUR3, s * 0.3, 0.02, 0.2, -1.9, s * 0.5, s * -0.5, 1.2); tuft(body, FUR3, s * 0.24, 0.17, -0.2, -2.1, s * 0.3, s * -0.4, 1.1); tuft(body, FUR, s * 0.22, 0.2, 0.36, -2, s * 0.3, s * -0.4, 1.1); }
  tuft(body, FUR3, 0, 0.32, 0.02, -2.0, 0, 0, 1.3); tuft(body, FUR, 0, 0.29, 0.3, -2.0, 0, 0, 1.2); tuft(body, FUR3, 0, 0.17, -0.3, -2.3, 0, 0, 1.3);
  // the head: wide, low, and not impressed. Origin at the neck
  lump(head, FUR, 0, 0.05, 0.1, 0.235, 0.205, 0.225, 0, 11); lump(head, FUR2, 0, 0.145, 0.09, 0.17, 0.115, 0.17, 0, 12); for (const s of [-1, 1]) { lump(head, FUR2, s * 0.155, -0.035, 0.13, 0.11, 0.115, 0.13, 0, 13 + s); tuft(head, FUR3, s * 0.235, -0.07, 0.08, 0, 0, s * 2.1, 1.1); tuft(head, FUR, s * 0.24, 0.0, 0.06, 0, 0, s * 1.75, 1); }
  lump(head, LIP, 0, -0.03, 0.29, 0.135, 0.092, 0.1, 0, 16); for (const s of [-1, 1]) lump(head, TAN, s * 0.068, -0.055, 0.325, 0.075, 0.062, 0.07, 0, 17 + s); lump(head, FUR, 0, 0.055, 0.27, 0.085, 0.06, 0.1, 0.25, 19); lump(head, '#1d1412', 0, 0.026, 0.382, 0.062, 0.043, 0.034, 0, 20, 0);
  head.box(0.1, 0.03, 0.05, '#3a1c17', [0, -0.118, 0.325]); lump(head, TAN, 0, -0.15, 0.24, 0.1, 0.045, 0.1, 0, 21);
  head.box(0.013, 0.11, 0.05, '#4a2410', [0, -0.135, 0.374, 0.1, 0, 0]);
  for (const s of [-1, 1]) {
    // the teeth
    head.add(new THREE.CylinderGeometry(0.037, 0.033, 0.118, 4, 1), s > 0 ? '#ef8a1d' : '#e67f16', place(s * 0.0315, -0.138, 0.378, 0.1, 0, 0).multiply(place(0, 0, 0, 0, 0, 0, 1.02, 1, 0.75)).multiply(place(0, 0, 0, 0, Math.PI / 4, 0)));
    // an eye: a black bead, half shut, and a brow with an opinion
    lump(head, '#120c0a', s * 0.112, 0.082, 0.268, 0.046, 0.044, 0.034, 0, 22, 1); head.ball(0.0105, '#ffffff', [s * 0.121, 0.081, 0.302], 0); lump(head, FUR2, s * 0.114, 0.112, 0.262, 0.062, 0.034, 0.05, 0.12, 23 + s, 1, 0, s * 0.16); head.box(0.135, 0.036, 0.055, '#331d13', [s * 0.108, 0.142, 0.272, 0.15, s * 0.25, s * 0.34]);
    lump(head, FUR3, s * 0.185, 0.2, 0.02, 0.068, 0.07, 0.036, 0, 25 + s, 1); lump(head, DARK, s * 0.187, 0.2, 0.042, 0.04, 0.043, 0.022, 0, 27, 0); for (const k of [-1, 0, 1]) head.box(0.15, 0.005, 0.005, '#e8d3ae', [s * 0.185, -0.05 + k * 0.026, 0.33, 0, s * 0.35, s * k * 0.16]);
  }
  // the tail: a paddle, with scales
  { const g = new THREE.CylinderGeometry(1, 1, 1, 9), a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getZ(i) > 0.55) a.setX(i, a.getX(i) * 0.72); g.computeVertexNormals(); tail.add(g, DARK, place(0, 0, -0.38, 0, 0, 0, 0.2, 0.042, 0.36)); lump(tail, FUR3, 0, 0.0, -0.02, 0.115, 0.075, 0.13, 0, 30); }
  for (let r = 0; r < 6; r++) for (let q = -2; q <= 2; q++) { const x = (q + (r % 2) * 0.5) * 0.072, z = -0.14 - r * 0.098; if ((x / 0.175) ** 2 + ((z + 0.38) / 0.33) ** 2 > 0.86) continue; for (const s of [-1, 1]) tail.box(0.047, 0.012, 0.047, (r + q) % 2 ? '#4d3a32' : '#594439', [x, s * 0.021, z, 0, Math.PI / 4, 0]); }
  // arms: short, with hands
  lump(arm, FUR, 0, -0.09, 0.01, 0.085, 0.135, 0.09, 0, 33); lump(arm, DARK, 0, -0.225, 0.04, 0.058, 0.045, 0.075, 0, 34, 0); for (const x of [-0.036, 0, 0.036]) arm.add(new THREE.ConeGeometry(0.013, 0.062, 4), '#1c1513', place(x, -0.235, 0.12, Math.PI / 2 + 0.35, 0, 0));
  lump(leg, FUR2, 0, -0.06, 0.02, 0.12, 0.145, 0.15, 0, 36); lump(leg, DARK, 0, -0.2, 0.12, 0.095, 0.04, 0.17, 0, 37, 0); for (const x of [-0.06, -0.02, 0.02, 0.06]) leg.add(new THREE.ConeGeometry(0.014, 0.075, 4), '#1c1513', place(x, -0.215, 0.29, Math.PI / 2 + 0.25, 0, 0));
  // what it carries: a branch, sideways, with the leaves still on
  branch.cyl(0.026, 0.034, 1.25, '#6b4b33', [0, 0, 0, 0, 0, Math.PI / 2], 6); branch.cyl(0.012, 0.03, 0.07, '#e3c08a', [-0.655, 0, 0, 0, 0, Math.PI / 2], 6); branch.cyl(0.01, 0.018, 0.42, '#6b4b33', [0.42, 0.12, 0.02, 0, 0, -0.75], 5); for (const [x, y, z, s] of [[0.6, 0.04, 0, 1], [0.68, 0.18, 0.06, 0.9], [0.52, 0.26, 0, 1], [0.78, 0.06, -0.08, 0.8], [0.4, 0.12, 0.09, 0.7]]) lump(branch, ['#6f9c3c', '#547f33', '#86a843'][(x * 50 | 0) % 3], x, y, z, 0.15 * s, 0.08 * s, 0.12 * s, 0.3, x * 9, 0);
  return { body: body.bake(), head: head.bake(), tail: tail.bake(), arm: arm.bake(), leg: leg.bake(), branch: branch.bake() };
}

export function buildBeavers(scene, { T, d, phone, dam, timber, treeGeo, leafMat, fx, voice, others, on }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), root = new THREE.Group(); scene.add(root); const SH = beaverShapes(), hits = []; let time = 0, felled = 0;
  const mesh = (g, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; m.position.set(x, y, z); parent.add(m); return m; };

  // ---------------------------------------------------------------- the trees they work on
  // the tree being chewed is taken out of the forest and drawn on its own, so that its foot can be cut away: a bit of stump, the
  // chewed part, and the rest of it standing on that
  const mine = trees.filter((t) => t.bank && !t.big), CUT = 0.62, SIDES = 9, chopped = new Map(), tall = (() => { const g = treeGeo.clone(), p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, out = { p: [], n: [], c: [] }; for (let i = 0; i < p.count; i += 3) { let top = -9; for (let k = 0; k < 3; k++) top = Math.max(top, p.getY(i + k)); if (top < 1.3) continue; for (let k = 0; k < 3; k++) { out.p.push(p.getX(i + k), Math.max(CUT, p.getY(i + k)), p.getZ(i + k)); out.n.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k)); out.c.push(c.getX(i + k), c.getY(i + k), c.getZ(i + k)); } } const q = new Parts(); q.cyl(0.03, 0.33, 0.3, '#e0bb82', [0, CUT - 0.15, 0, Math.PI, 0, 0], 8); const tip = q.bake(); for (const [k, a] of [['p', 'position'], ['n', 'normal'], ['c', 'color']]) out[k].push(...tip.attributes[a].array); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(out.p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(out.n, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(out.c, 3)); o.computeBoundingSphere(); return o; })();
  const BARKC = new THREE.Color('#574b40'), WOOD = new THREE.Color('#e6c491'), WOOD2 = new THREE.Color('#c99a5f'), CC = new THREE.Color(), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
  // the chewed part: rings of corners, pulled in at the waist as it goes (k = 0 whole, 1 = through; done = the stump that is left)
  function waist(o, k, done) {
    const R0 = 0.375, rows = done ? [[-0.2, 1.05, 0], [0.16, 1, 0], [0.24, 0.96, 1], [0.36, 0.66, 1], [0.5, 0.22, 1], [0.56, 0.05, 1]] : [[-0.2, 1.05, 0], [0.12, 1, 0], [0.2, 1.0, 1], [0.38, 1, 2], [0.56, 1.0, 1], [CUT + 0.02, 0.985, 0]], p = [], c = [];
    const at = (j, i) => { const [y, r, w] = rows[j], a = i / SIDES * 6.2832, bite = 1 - 0.09 * Math.abs(Math.sin(i * 5.1 + j * 2.7)) * (w ? k : 0), rr = R0 * r * bite * (done ? 1 : w === 2 ? 1 - 0.8 * k : w === 1 ? 1 - 0.22 * k : 1); return [Math.cos(a) * rr, y + (w === 1 && !done ? (j === 2 ? 1 : -1) * 0.13 * (1 - k) : 0), Math.sin(a) * rr]; };
    for (let j = 0; j < rows.length - 1; j++) { const pale = done ? rows[j + 1][2] : rows[j][2] || rows[j + 1][2] === 2 || (rows[j][2] && rows[j + 1][2]) ? 1 : 0; for (let i = 0; i < SIDES; i++) { p.push(...at(j, i), ...at(j + 1, i), ...at(j, i + 1), ...at(j, i + 1), ...at(j + 1, i), ...at(j + 1, i + 1)); const chewed = pale && (done || (rows[j][2] && rows[j + 1][2])); CC.copy(BARKC).lerp((i * 3 + j) % 4 ? WOOD : WOOD2, chewed ? clamp(k * 9) : 0); for (let q = 0; q < 6; q++) c.push(CC.r, CC.g, CC.b); } }
    const g = o.foot.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); o.k = k;
  }
  function chop(t) {
    let o = chopped.get(t); if (o) return o; const up = new THREE.Mesh(tall, leafMat), foot = new THREE.Mesh(new THREE.BufferGeometry(), mat); up.castShadow = foot.castShadow = foot.receiveShadow = true; up.matrixAutoUpdate = false; const y = groundN(t.x, t.z); up.matrix.compose(new THREE.Vector3(t.x, y - 0.05, t.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.a), new THREE.Vector3(t.s, t.s, t.s)); foot.position.set(t.x, y - 0.05, t.z); foot.rotation.y = t.a; foot.scale.setScalar(t.s); root.add(up, foot);
    // (the forest's own pictures of it are put away; timber.js moves this one instead)
    o = { t, up, foot, k: 0, old: t.ims || [], fake: [{ setMatrixAt(i, M) { up.matrix.copy(M); up.matrixWorldNeedsUpdate = true; }, instanceMatrix: {} }, 0], log: null, age: 0, left: 3 }; t.ims = [o.fake]; hide(o); chopped.set(t, o); waist(o, 0); return o;
  }
  const hide = (o) => { for (const [im, i] of o.old) { im.setMatrixAt(i, NONE); im.instanceMatrix.needsUpdate = true; } };
  // (a square of the woods drawn after we took the tree out of it brings it back: put it away again)
  function tidy() { for (const o of chopped.values()) if (o.t.ims.length > 1 || o.t.ims[0] !== o.fake) { const late = o.t.ims.filter((q) => q !== o.fake); o.old.push(...late); o.t.ims = [o.fake]; hide(o); } }
  function unchop(o) { const t = o.t; if (o.log) { dropCollider(o.log); o.log = null; } root.remove(o.up, o.foot); o.foot.geometry.dispose(); t.ims = o.old.length ? o.old : undefined; chopped.delete(t); timber.stand(t); }

  // which way it will come down: across the trail, or anywhere but (and best of all into the water)
  const LEN = 6.6; function wayDown(t, over) { let best = null, most = -1e9; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, x = Math.sin(a), z = Math.cos(a); let near = 99, mid = 99, dampAt = 0; for (let q = 1; q <= LEN * t.s; q += 0.6) { const X = t.x + x * q, Z = t.z + z * q, l = trailDist(X, Z); near = Math.min(near, l); if (q < 4.8 * t.s) mid = Math.min(mid, l); if (waterY(X, Z) !== null || creekDist(X, Z) < 2) dampAt++; } const at = from(t.x + x * 4, t.z + z * 4), hitsDam = Math.abs(at.u) < 2.2 && Math.abs(at.v) < 6 ? 6 : 0, w = over ? -mid * 4 - near : Math.min(near, 4.5) * 3 + dampAt * 0.5 - hitsDam; if (w > most) { most = w; best = { x, z }; } } return best; }
  function fall(o) {
    const t = o.t, over = t.over, w = wayDown(t, over); waist(o, 1, true); o.age = 0; felled++; timber.fell(t, w.x, w.z, over); voice.fall({ x: t.x + w.x * 2, y: groundN(t.x, t.z) + 2, z: t.z + w.z * 2 }, t.s); on.fell?.(t, over);
    // lying there it is a log: something to jump, go round, or drive a tank over
    const a = 0.75 * t.s, b = 4.6 * t.s, m = (a + b) / 2, x = t.x + w.x * m, z = t.z + w.z * m; o.log = boxCollider(x, z, (b - a) / 2, 0.3 * t.s, Math.atan2(w.z, w.x), 'wood', Math.max(heightAt(x, z), groundN(t.x, t.z)) + 0.62 * t.s); o.log.log = o; o.log.g = { gone: true }; o.lands = 1.15;
  }
  // something heavy has driven over it
  function crunch(o, v) { const t = o.t; if (!o.log || o.log.g.gone || o.gone) return; o.log.g.gone = true; o.gone = true; o.up.visible = false; for (let q = 0.9; q < 5 * t.s; q += 0.55) { const x = t.x + t.dx * q, z = t.z + t.dz * q, y = heightAt(x, z) + 0.3; if (dam.toss && q < 4.2) dam.toss(x, y, z, d.vx * 0.3 + rnd(3), 2 + R() * 3, d.vz * 0.3 + rnd(3), q < 3); if (q > 3.4 * t.s) fx.leaves(x, y + 0.4, z, d.vx * 0.3, d.vz * 0.3, 12); } on.crunch?.(v, t.x + t.dx * 2.5, groundN(t.x, t.z) + 0.4, t.z + t.dz * 2.5); }

  // ---------------------------------------------------------------- the two of them
  const them = [0, 1].map((n) => {
    const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const spine = new THREE.Group(); b.add(spine); mesh(SH.body, spine); const neck = new THREE.Group(); neck.position.set(0, 0.1, 0.56); spine.add(neck); mesh(SH.head, neck); const twig = mesh(SH.branch, neck, 0, -0.1, 0.4); twig.visible = false;
    const tail = new THREE.Group(); tail.position.set(0, -0.1, -0.3); spine.add(tail); mesh(SH.tail, tail); const arms = [1, -1].map((s) => mesh(SH.arm, spine, s * 0.2, -0.06, 0.42)), legs = [1, -1].map((s) => mesh(SH.leg, b, s * 0.2, -0.1, -0.04)); g.scale.setScalar(n ? 1.12 : 1.25); root.add(g);
    const o = { n, g, b, spine, neck, tail, arms, legs, twig, x: 0, y: 0, z: 0, yaw: 0, st: 'idle', t: 0, up: 0, sw: 0, sink: 0, ph: R() * 6, sp: 0, flick: 0, look: 0, pitch: 0, roll: 0, job: null, vy: 0, vx: 0, vz: 0, spin: 0, nerve: 0, wake: 0, chip: 0, stuck: 0, loads: 0, size: n ? 1.12 : 1.25 }; return o;
  });
  const far = (o) => Math.hypot(o.x - d.x, o.z - d.z), go = (o, st) => { o.st = st; o.t = 0; o.stuck = 0; };
  function home() { them.forEach((o, i) => { const q = line(i ? 3.6 : -3.4, -2.4); Object.assign(o, { x: q.x, z: q.z, y: heightAt(q.x, q.z), yaw: Math.atan2(26 - q.x, -58 - q.z), up: 0, sink: 0, sw: 0, job: null, nerve: 0, spin: 0, loads: 0, away: null, later: null }); o.twig.visible = false; go(o, 'idle'); o.wait = 1 + i * 1.6; }); }
  // a tree nobody is at: near the dam, and every third one has to be one of those by the trail
  function pick(o) {
    const other = them[1 - o.n].job?.o?.t, over = (felled + (them[1 - o.n].job?.kind === 'chew' ? 1 : 0)) % 3 === 1; const free = (t) => !t.down && t !== other && Math.hypot(t.x - C.x, t.z - C.z) < 26; let l = mine.filter((t) => free(t) && t.over === over); if (!l.length) l = mine.filter(free); if (!l.length) return null;
    return l.map((t) => [Math.hypot(t.x - o.x, t.z - o.z) + R() * 5 + (Math.hypot(t.x - C.x, t.z - C.z)) * 0.3, t]).sort((a, b) => a[0] - b[0])[0][1];
  }
  function work(o) {
    // a tree that is down and still has branches on it comes before a new one
    let best = null; for (const q of chopped.values()) if (q.t.down && !q.gone && q.left > 0 && q.age > 2 && them[1 - o.n].job?.o !== q) best = best && best.age > q.age ? best : q;
    if (best) { const t = best.t, k = 3.6 * t.s; o.job = { kind: 'haul', o: best, x: t.x + t.dx * k - t.dz * 0.8, z: t.z + t.dz * k + t.dx * 0.8 }; return go(o, 'walk'); }
    const t = pick(o); if (!t) { const p = dam.spot(rnd(2.6)); o.job = { kind: 'pat', x: p.x, z: p.z }; return go(o, 'walk'); }
    const q = chop(t), w = wayDown(t, t.over), side = R() < 0.5 ? 1 : -1, a = Math.atan2(w.x, w.z) + side * 1.75, r = 0.37 * t.s + 0.4 * o.size; o.job = { kind: 'chew', o: q, x: t.x + Math.sin(a) * r, z: t.z + Math.cos(a) * r, need: 20 + R() * 9 }; go(o, 'walk');
  }
  // the nearest water, for when it is time to leave
  function toWater(o) { let best = null, m = 1e9; const try1 = (x, z) => { const w = waterY(x, z); if (w === null || w - groundN(x, z) < 0.28) return; const l = Math.hypot(x - o.x, z - o.z) - 0.25 * Math.min(12, Math.hypot(x - d.x, z - d.z)); if (l < m) { m = l; best = { x, z }; } }; for (let i = 24; i < 100; i += 2) try1(creek[i].x, creek[i].z); for (let k = 0; k < 26; k++) try1(18 + R() * 18, -66 + R() * 19); return best; }
  // one step of the way. Says when it is there
  function toward(o, x, z, pace, dt, close = 0.35) {
    const dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz); o.wet = depth(o) > 0.26; const v = (o.wet ? 1.7 : 1.25) * pace, turn = Math.atan2(dx, dz); if (l < close) { o.sp += -o.sp * ease(8, dt); return true; } let a = turn; const s0 = from(o.x, o.z), s1 = from(x, z);
    // (round the end of the dam, not over the top)
    if (s0.u * s1.u < 0 && Math.abs(s0.u) < 6 && Math.abs(s0.v) < 5.6) { const e = line(s0.v + s1.v > 0 ? 6.2 : -6.4, s0.u * 0.4); a = Math.atan2(e.x - o.x, e.z - o.z); }
    o.yaw += wrap(a - o.yaw) * ease(5, dt); o.sp += (v - o.sp) * ease(4, dt); const px = o.x, pz = o.z; o.x += Math.sin(o.yaw) * o.sp * dt; o.z += Math.cos(o.yaw) * o.sp * dt; for (const c of collide(o.x, o.z, 0.34, hits, o.y + 0.2)) { if (c.kind === 'bush' || c.kind === 'dam' || c.c?.log || (o.job?.o && c.c === o.job.o.t.col && l < 1.6)) continue; o.x += c.nx * c.depth + -c.nz * 0.4 * dt * (o.n ? 1 : -1); o.z += c.nz * c.depth + c.nx * 0.4 * dt * (o.n ? 1 : -1); }
    o.stuck = Math.hypot(o.x - px, o.z - pz) < 0.25 * o.sp * dt ? o.stuck + dt : Math.max(0, o.stuck - dt * 0.5); o.ph += dt * (o.wet ? 5 : 8.5) * pace; return o.stuck > 4;
  }
  const depth = (o) => { const w = waterY(o.x, o.z); return w === null ? 0 : w - groundN(o.x, o.z); };
  function slap(o, k = 1) { const x = o.x - Math.sin(o.yaw) * 0.75, z = o.z - Math.cos(o.yaw) * 0.75, w = waterY(x, z), y = w ?? heightAt(x, z); voice.slap({ x, y, z }, w === null ? 0.7 * k : k, w === null); o.flick = 1; if (w === null) { fx.burst(x, y, z, 2, 4); return; } dam.ring(x, z, 1.5); dam.splashAt(x, y, z, 1.7 * k); for (let i = 0; i < (phone ? 6 : 12); i++) { const a = i / 12 * 6.283; fx.emit(x, y + 0.1, z, Math.cos(a) * 1.5, 1.2 + R() * 1.6, Math.sin(a) * 1.5, '#eef4ef', 0.35, 0.5, { puff: 1, gr: 1.8, a: 0.4, f: 3 }); } on.slap?.(o); }
  // frightened, or insulted: stop, stand up, look at you for a moment, find some water, slap it, gone
  function leave(o) { if (['stare', 'scurry', 'slapping', 'under', 'fly', 'shake', 'both'].includes(o.st)) return; o.twig.visible = false; o.nerve = 7; go(o, 'stare'); }

  function step(o, dt, live) {
    o.t += dt; o.nerve -= dt; let stand = 0, down = 0, look = 0, nod = 0, tail = 0, still = true; const l = far(o), J = o.job;
    // too close. (Sit there with the engine off for a while and they get used to you)
    if (live && l < 8 && o.nerve <= 0 && ['walk', 'chew', 'idle', 'haul', 'pack', 'watch'].includes(o.st) && Math.abs(d.y - o.y) < 4 && (d.speed > 0.8 || l < 4)) leave(o);
    if (o.st === 'idle') { stand = o.t % 6 > 4 ? 0.9 : 0; if (o.t > (o.wait || 1.2)) { o.wait = 0; work(o); } }
    else if (o.st === 'walk') {
      still = false; if (J.o && (J.o.gone || (J.kind === 'chew' && J.o.t.down))) { o.job = null; go(o, 'idle'); }
      else if (toward(o, J.x, J.z, 1, dt, J.kind === 'chew' ? 0.22 : 0.45)) { go(o, J.kind === 'chew' ? 'chew' : J.kind === 'haul' ? 'haul' : 'pack'); o.sp = 0; if (J.kind === 'chew') { o.x = J.x; o.z = J.z; } }
    } else if (o.st === 'chew') {
      const q = J.o, t = q.t; if (t.down) { o.job = null; go(o, 'idle'); } else {
        stand = 1; o.yaw += wrap(Math.atan2(t.x - o.x, t.z - o.z) - o.yaw) * ease(8, dt); q.k = Math.min(1, q.k + dt * T.beavers.chew / J.need); const rest = Math.sin(o.t * 0.9) > 0.86; if (!rest) { nod = Math.sin(o.t * 52) * 0.07 + Math.sin(o.t * 2.1) * 0.22; o.gnaw = 1; }
        if (Math.abs(q.k - (q.drawn ?? 0)) > 0.03) { q.drawn = q.k; waist(q, q.k); }
        if (!rest && (o.chip += dt * (phone ? 9 : 18)) > 1 && l < 45) { o.chip = 0; const y = groundN(t.x, t.z) + 0.38 * t.s, a = Math.atan2(o.x - t.x, o.z - t.z) + rnd(1.1); fx.emit(t.x + Math.sin(a) * 0.3 * t.s, y, t.z + Math.cos(a) * 0.3 * t.s, Math.sin(a) * (0.8 + R() * 1.6), 0.8 + R() * 1.8, Math.cos(a) * (0.8 + R() * 1.6), R() < 0.7 ? '#efd3a0' : '#c99a5f', 0.03 + R() * 0.035, 0.9); }
        if (q.k > 0.87 && !q.creak) { q.creak = true; voice.creak({ x: t.x, y: o.y + 2.5, z: t.z }); on.creak?.(t); } if (q.k > 0.87) { const m = q.up.matrix.elements, sway = Math.sin(o.t * 9) * 0.006 * t.s; m[4] = sway; }
        if (q.k >= 1) { fall(q); go(o, 'watch'); }
      }
    } else if (o.st === 'watch') { stand = 1; look = 0; if (o.t > 2.4) { o.job = null; work(o); } }
    else if (o.st === 'haul') { nod = Math.sin(o.t * 30) * 0.1; o.gnaw = 0.6; if (o.t > 2) { const q = J.o; q.left--; o.twig.visible = true; const v = rnd(2.6), p = dam.spot(v); o.job = { kind: 'pack', x: p.x, z: p.z, v }; go(o, 'walk'); } }
    else if (o.st === 'pack') { const p = line(from(o.x, o.z).v, 0.4); o.yaw += wrap(Math.atan2(p.x - o.x, p.z - o.z) - o.yaw) * ease(6, dt); stand = 0.55; nod = Math.sin(o.t * 7) * 0.16; if (o.t > 0.9 && o.twig.visible) { o.twig.visible = false; o.loads++; voice.pack({ x: o.x, y: o.y, z: o.z }); const q = line(clamp(from(o.x, o.z).v, -3, 3), -0.3); fx.burst(q.x, P.level + 0.25, q.z, 2, 2); } if (o.t > 2.6) { o.job = null; work(o); } }
    else if (o.st === 'stare') { stand = 1; look = 1; o.yaw += wrap(Math.atan2(d.x - o.x, d.z - o.z) - o.yaw) * ease(9, dt); if (o.t > 1.05) { o.away = depth(o) > 0.26 ? null : toWater(o); go(o, o.away ? 'scurry' : 'slapping'); } }
    else if (o.st === 'scurry') { still = false; if (toward(o, o.away.x, o.away.z, 3.4, dt, 0.4) || o.t > 4.5) go(o, 'slapping'); }
    else if (o.st === 'slapping') { tail = o.t < 0.42 ? sst(0, 0.36, o.t) : 0; if (o.t > 0.42 && !o.done) { o.done = true; slap(o); } if (o.t > 0.8) { o.done = false; if (depth(o) > 0.2) go(o, 'under'); else { o.nerve = 6; o.job = null; go(o, 'idle'); o.wait = 1.5; } } }
    // gone. It comes up somewhere else, further from you, a few seconds later
    else if (o.st === 'under') { down = 1; if (o.t > 0.7 && !o.moved) { o.moved = true; let best = null, m = -1; for (let k = 0; k < 40; k++) { const x = 17 + R() * 20, z = -67 + R() * 20, w = wet(x, z); if (w < 0.28) continue; const q = Math.min(14, Math.hypot(x - d.x, z - d.z)) - 0.3 * Math.hypot(x - o.x, z - o.z); if (q > m) { m = q; best = { x, z }; } } if (best) { o.nx = best.x; o.nz = best.z; } else { o.nx = o.x; o.nz = o.z; } o.for = 2.6 + R() * 2; } if (o.t > (o.for || 9)) { o.x = o.nx; o.z = o.nz; o.moved = false; o.for = 0; const y = waterY(o.x, o.z) ?? heightAt(o.x, o.z); dam.ring(o.x, o.z, 1); dam.splashAt(o.x, y, o.z, 0.6); o.yaw = Math.atan2(d.x - o.x, d.z - o.z); o.nerve = Math.max(o.nerve, 3); if (o.later) { o.later = null; go(o, 'both'); } else { go(o, 'idle'); o.wait = 1.6; if (J && J.kind === 'chew' && !J.o.t.down) { o.back = true; } o.job = null; } } }
    // over the bonnet: up, round, down, and a good shake
    else if (o.st === 'fly') { o.vy -= 13 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.spin += o.sv * dt; for (const c of collide(o.x, o.z, 0.35, hits, o.y)) { if (c.kind === 'dam') continue; o.x += c.nx * c.depth; o.z += c.nz * c.depth; o.vx *= 0.5; o.vz *= 0.5; } const w = waterY(o.x, o.z), h = w === null ? heightAt(o.x, o.z) : w - 0.12; if (o.y < h && o.vy < 0) { o.y = h; if (w !== null) { dam.ring(o.x, o.z, 1.5); dam.splashAt(o.x, w, o.z, 1.6); voice.plop({ x: o.x, y: w, z: o.z }); o.vy = 0; } else if (o.vy < -3) { voice.bonk?.(0.4); fx.burst(o.x, h, o.z, 7, 3); } if (o.vy < -3) { o.vy *= -0.4; o.vx *= 0.55; o.vz *= 0.55; o.sv *= 0.6; } else { go(o, 'shake'); o.spin = 0; } } }
    else if (o.st === 'shake') { o.yaw += wrap(Math.atan2(d.x - o.x, d.z - o.z) - o.yaw) * ease(o.t > 1.1 ? 8 : 0.5, dt); if (o.t < 1.1) { o.roll = Math.sin(o.t * 46) * 0.32 * (1.1 - o.t); if (R() < dt * 50) fx.emit(o.x + rnd(0.3), o.y + 0.5, o.z + rnd(0.3), rnd(3), 1 + R() * 2, rnd(3), R() < 0.5 ? '#cfe0d8' : '#7a5a3c', 0.03 + R() * 0.03, 0.6); } else { stand = 1; look = 1; o.roll = 0; } if (o.t > 2) { o.nerve = 5; go(o, 'slapping'); } }
    // the dam has gone: both of them, up together, looking at you, and down come the tails
    else if (o.st === 'both') { stand = o.t < 2.0 ? 1 : 0; look = 1; o.yaw += wrap(Math.atan2(d.x - o.x, d.z - o.z) - o.yaw) * ease(7, dt); tail = o.t > 2.1 && o.t < 2.5 ? sst(2.1, 2.46, o.t) : 0; if (o.t > 2.5 && !o.done) { o.done = true; slap(o, 1.15); } if (o.t > 3.1) { o.done = false; o.nerve = 4; o.job = { kind: 'pat', x: dam.spot(o.n ? 1.2 : -1.2).x, z: dam.spot(o.n ? 1.2 : -1.2).z }; go(o, 'walk'); } }

    // ---- under the wheels
    if (!['fly', 'under'].includes(o.st) && o.sink < 0.5) for (const v of others()) { const q = Math.hypot(v.x - o.x, v.z - o.z), r = v.tank ? 3 : v.big ? 1.9 : 1.2; if (q > r || Math.abs(v.y - o.y) > 1.6 || (o.hit || 0) > time) continue; const nx = (o.x - v.x) / (q || 1), nz = (o.z - v.z) / (q || 1), rel = v.vx * nx + v.vz * nz; if (rel < 2.5) { o.x += nx * (r - q); o.z += nz * (r - q); if (v === d) leave(o); continue; } o.hit = time + 1.2; o.twig.visible = false; Object.assign(o, { vx: v.vx * 0.6 + nx * 2.5, vz: v.vz * 0.6 + nz * 2.5, vy: 4.4 + rel * 0.16, sv: (R() < 0.5 ? -1 : 1) * (7 + rel * 0.3), spin: 0, job: null }); o.y += 0.15; go(o, 'fly'); if (!v.big) { v.vx *= 0.82; v.vz *= 0.82; } voice.bonk?.(clamp(rel / 14)); if (v === d) on.bonked?.(rel); break; }

    // ---- where that leaves it
    const w = waterY(o.x, o.z), g0 = heightAt(o.x, o.z), swim = w !== null && w - g0 > 0.26 ? 1 : 0; o.sw += (swim - o.sw) * ease(7, dt); o.up += (stand - o.up) * ease(7, dt); o.sink += (down - o.sink) * ease(down ? 6 : 9, dt); o.look += (look - o.look) * ease(6, dt); if (o.st !== 'shake') o.roll *= Math.exp(-8 * dt);
    if (o.st !== 'fly') { const to = swim ? w - 0.05 : g0 + 0.27 * o.size; o.y += (to - o.y) * ease(12, dt); if (Math.abs(to - o.y) > 1.6) o.y = to; const c = current(o.x, o.z); if (c.k > 0 && swim && o.st !== 'both') { o.x += c.x * 1.6 * dt; o.z += c.z * 1.6 * dt; } }
    const moving = still ? 0 : 1, up = o.up, land = 1 - o.sw, step1 = Math.sin(o.ph); if (o.sw > 0.5 && moving && (o.wake -= dt) < 0 && l < 60) { o.wake = 0.42; dam.ring(o.x + Math.sin(o.yaw) * 0.5, o.z + Math.cos(o.yaw) * 0.5, 0.55); }
    o.g.visible = o.sink < 0.93 && l < 120; if (!o.g.visible) return; const air = o.st === 'fly';
    o.g.position.set(o.x, o.y + moving * land * Math.abs(step1) * 0.05 + up * land * 0.06 - o.sink * 0.95, o.z); o.g.rotation.set(0, o.yaw, 0); o.b.rotation.set(air ? o.spin : o.sink * 0.95 + o.sw * -0.08, moving * land * step1 * 0.1, o.roll + moving * land * step1 * 0.13, 'YXZ');
    // standing: the back end stays where it is, the front comes up (in the water, just the head and chest)
    o.spine.rotation.x = -up * (1.12 - 0.42 * o.sw); o.spine.position.set(0, up * 0.02, up * -0.05); o.neck.rotation.set(up * (0.98 - 0.35 * o.sw) + nod - o.sw * 0.12 - o.sink * 0.2, moving * Math.sin(o.ph * 0.5) * 0.12 + (o.st === 'chew' ? Math.sin(o.t * 1.3) * 0.16 : 0), o.st === 'chew' ? 0.35 * Math.sin(o.t * 0.7) : 0);
    // the tail: flat on the ground behind it when it stands, up when it is about to come down
    o.flick = Math.max(0, o.flick - dt * 3.2); const drag = o.sw * (0.06 + 0.1 * Math.sin(o.ph) * moving); o.tail.rotation.set(up * (1.02 - 0.42 * o.sw) + (1 - up) * land * 0.12 + tail * 1.35 - o.flick * 0.22 * Math.cos(o.flick * 14) - drag, moving * Math.sin(o.ph * (o.sw > 0.5 ? 1 : 0.5)) * 0.22, 0);
    o.arms.forEach((m, i) => { const s = i ? -1 : 1; m.rotation.set(up * (-0.55 + (o.st === 'chew' ? -0.55 + Math.sin(o.t * 9 + i) * 0.06 : 0)) + (1 - up) * (land * moving * step1 * s * 0.75 + o.sw * (0.9 + 0.5 * Math.sin(o.ph + i * 3.1))), 0, s * up * 0.14); }); o.legs.forEach((m, i) => { const s = i ? -1 : 1; m.rotation.x = land * moving * -step1 * s * 0.6 + o.sw * (1.1 + 0.55 * Math.sin(o.ph * 1.4 + i * 3.1)) + (air ? Math.sin(time * 24 + i) : 0); m.position.y = -0.1 + up * land * -0.02; });
  }

  let tidyAt = 0; function update(dt, live) {
    time += dt; const near = Math.hypot(d.x - C.x, d.z - C.z) < 140 && d.x < 900; root.visible = near && T.beavers.on; if (!T.beavers.on) { for (const o of them) voice.gnaw(o.n, null); return; }
    for (const o of them) { o.gnaw = 0; step(o, dt, live); voice.gnaw(o.n, o.gnaw && near ? o : null, o.gnaw); }
    if ((tidyAt -= dt) < 0) { tidyAt = 0.5; tidy(); }
    for (const o of [...chopped.values()]) { const t = o.t; if (t.down && o.k < 1) waist(o, 1, true); if (!t.down) { continue; } o.age += dt; if (o.lands > 0 && (o.lands -= dt) <= 0 && o.log) { o.log.g.gone = false; }
      // the truck and the tank go through it
      if (o.log && !o.log.g.gone) for (const v of others()) { if (!v.big) continue; const s = Math.sin(v.yaw), c = Math.cos(v.yaw), hw = v.tank ? 2.4 : 1.6, hl = v.tank ? 4.9 : 2.7; for (let q = 0.9; q < 4.6 * t.s; q += 0.5) { const x = t.x + t.dx * q - v.x, z = t.z + t.dz * q - v.z; if (Math.abs(x * c - z * s) < hw && Math.abs(x * s + z * c) < hl && v.y < o.log.top + 0.9 && Math.hypot(v.vx, v.vz) > 1) { crunch(o, Math.hypot(v.vx, v.vz)); break; } } }
      // long done with, and nobody looking: something new has grown there
      if (o.age > 100 && Math.hypot(t.x - d.x, t.z - d.z) > 48 && them.every((b) => b.job?.o !== o)) unchop(o); }
  }
  // you broke it. (Both of them, wherever they were)
  function outrage() { for (const o of them) { if (o.st === 'fly') { o.job = null; continue; } o.twig.visible = false; const q = line(o.n ? 1.5 : -1.5, -3.4 - o.n * 0.4); o.nx = q.x; o.nz = q.z; o.moved = true; o.for = 1.4; o.later = 'both'; o.job = null; o.done = false; if (o.sink < 0.5 && far(o) < 60) { const w = waterY(o.x, o.z); if (w !== null) dam.splashAt(o.x, w, o.z, 0.5); } go(o, 'under'); } }
  function restore() { for (const o of [...chopped.values()]) unchop(o); felled = 0; home(); }
  home();
  // the tornado: under, and staying under. (Twice a second, for as long as it goes on.) false = they may come up
  function shelter(on1) { for (const o of them) { if (o.st === 'under') { if (on1) { o.moved = true; o.nx ??= o.x; o.nz ??= o.z; o.for = o.t + 3; } else o.for = Math.min(o.for || 1, o.t + 1.5); } else if (on1) leave(o); } }
  return { them, update, restore, outrage, shelter, chopped, get felled() { return felled; }, leave,
    // for the panel: whichever tree is furthest along comes down now, and whoever is nearest slaps
    drop() { let q = [...chopped.values()].filter((o) => !o.t.down).sort((a, b) => b.k - a.k)[0]; if (!q || Math.hypot(q.t.x - d.x, q.t.z - d.z) > 45) { const t = mine.filter((p) => !p.down).sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z))[0]; if (!t) return null; q = chop(t); } q.k = 1; voice.creak({ x: q.t.x, y: 2, z: q.t.z }); fall(q); return q.t; }, slapNow() { const o = them.slice().sort((a, b) => far(a) - far(b))[0]; o.done = false; o.away = depth(o) > 0.26 ? null : toWater(o); go(o, o.away ? 'scurry' : 'slapping'); return o; } };
}
