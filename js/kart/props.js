// Go-kart test: things to knock over, and the laundry.
// Each thing is a small rigid body: a handful of corner points that hit the ground, so it tips, rolls, bounces and comes
// to rest by itself. It stands still (and costs nothing) until something hits it. One draw call for each kind of thing.
import * as THREE from 'three';
import { Parts, place, canvasTex } from './mesh.js';
import { propSpots, collide, heightAt, L } from './world.js';

const ring = (r, y, n) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832) * r, y, Math.sin(i / n * 6.2832) * r]);
// mass (kg), r = how wide it is to a kart, half = half its length for the long ones, com = how high its middle is,
// pts = the corners that touch the ground (from its middle), i = how hard it is to spin (x, y, z), e = bounce
const KINDS = {
  gnome: { m: 3, r: 0.13, half: 0, hy: 0.25, com: 0.2, pts: [...ring(0.12, -0.2, 6), [0, 0.32, 0], ...ring(0.1, 0.02, 4)], i: [0.03, 0.015, 0.03], e: 0.35, snd: 'clay' },
  flamingo: { m: 1.2, r: 0.14, half: 0, hy: 0.45, com: 0.5, pts: [[-0.04, -0.5, 0], [0.04, -0.5, 0], [0, 0.4, 0.2], [0, 0.05, -0.28], [0.12, 0.1, 0], [-0.12, 0.1, 0]], i: [0.09, 0.03, 0.09], e: 0.4, snd: 'plastic' },
  mailbox: { m: 11, r: 0.15, half: 0, hy: 0.6, com: 0.72, pts: [[-0.05, -0.72, -0.05], [0.05, -0.72, 0.05], [-0.11, 0.46, 0.26], [0.11, 0.46, 0.26], [-0.11, 0.46, -0.26], [0.11, 0.46, -0.26], [0.11, 0.2, 0.26], [-0.11, 0.2, -0.26]], i: [2.0, 0.35, 1.9], e: 0.25, snd: 'wood' },
  can: { m: 6, r: 0.27, half: 0, hy: 0.38, com: 0.36, pts: [...ring(0.25, -0.36, 9), ...ring(0.28, 0.36, 9)], i: [0.55, 0.35, 0.55], e: 0.38, snd: 'can' },
  picket: { m: 9, r: 0.06, half: 1.0, hy: 0.5, com: 0.5, pts: [[-1, -0.5, -0.03], [1, -0.5, 0.03], [-1, 0.5, 0.03], [1, 0.5, -0.03], [0, 0.5, 0.05], [0, 0, -0.05], [-1, 0, 0.05], [1, 0, -0.05]], i: [0.9, 3.0, 3.6], e: 0.15, snd: 'wood' },
  chair: { m: 3, r: 0.32, half: 0, hy: 0.4, com: 0.38, pts: [[-0.27, -0.38, -0.25], [0.27, -0.38, -0.25], [-0.27, -0.38, 0.28], [0.27, -0.38, 0.28], [-0.27, 0.45, -0.36], [0.27, 0.45, -0.36], [-0.28, 0.12, 0.2], [0.28, 0.12, 0.2]], i: [0.3, 0.28, 0.3], e: 0.3, snd: 'plastic' },
  // the KEEP OUT gate: two chain-link panels that hold until you hit them fast enough, and the sign wired to them
  gate: { m: 15, r: 0.07, half: 1.3, hy: 1.02, com: 1.02, hold: true, pts: [[-1.3, -1.02, 0], [1.3, -1.02, 0], [-1.3, 1.02, 0.04], [1.3, 1.02, -0.04], [0, 1.02, 0.05], [0, 0, -0.05], [-1.3, 0, 0.05], [1.3, 0, -0.05]], i: [4.8, 12, 9], e: 0.22, snd: 'gate' },
  sign: { m: 2.6, r: 0.08, half: 0.6, hy: 0.24, com: 1.38, hold: true, pts: [[-0.7, -0.24, 0.02], [0.7, -0.24, -0.02], [-0.7, 0.24, -0.02], [0.7, 0.24, 0.02], [0, 0, 0.05], [0, 0, -0.05]], i: [0.09, 0.5, 0.45], e: 0.42, snd: 'sign' },
  ladder: { m: 7, r: 0.2, half: 0, hy: 1.5, com: 1.5, pts: [[-0.25, -1.5, 0.03], [0.25, -1.5, -0.03], [-0.25, 1.5, 0.03], [0.25, 1.5, -0.03], [-0.25, 0, 0.05], [0.25, 0, -0.05]], i: [5.4, 0.5, 5.6], e: 0.2, snd: 'wood' },
  stone: { m: 5, r: 0.17, half: 0, hy: 0.14, com: 0.12, pts: [[0.15, 0, 0], [-0.15, 0.02, 0], [0, 0.13, 0.03], [0, -0.12, 0], [0.02, 0, 0.16], [0, 0.02, -0.15], [0.1, 0.08, 0.09], [-0.1, -0.08, -0.09], [0.1, -0.08, -0.08], [-0.09, 0.08, 0.1]], i: [0.06, 0.06, 0.06], e: 0.42, snd: 'stone' },
  ball: { m: 0.45, r: 0.13, half: 0, hy: 0.13, com: 0.13, pts: [], ball: 0.13, i: [0.004, 0.004, 0.004], e: 0.62, snd: 'ball' },
};

function shape(kind) {
  const P = new Parts(), y0 = -KINDS[kind].com, at = (x, y, z, ...r) => [x, y + y0, z, ...r];
  if (kind === 'gnome') {
    P.cyl(0.075, 0.115, 0.17, '#2f62b0', at(0, 0.14, 0), 10); P.box(0.09, 0.06, 0.13, '#3b2a1c', at(-0.05, 0.03, 0.03)); P.box(0.09, 0.06, 0.13, '#3b2a1c', at(0.05, 0.03, 0.03)); P.cyl(0.107, 0.11, 0.022, '#2a1c12', at(0, 0.115, 0), 10);
    P.ball(0.07, '#efb98f', at(0, 0.27, 0), 1); P.add(new THREE.ConeGeometry(0.068, 0.15, 8), '#f4f1ea', place(0, 0.205 + y0, 0.045, Math.PI + 0.15, 0, 0)); P.ball(0.02, '#e08a72', at(0, 0.275, 0.07), 0);
    P.add(new THREE.ConeGeometry(0.085, 0.23, 10), '#cf2a24', place(0, 0.415 + y0, -0.005, -0.08, 0, 0)); P.cyl(0.024, 0.028, 0.13, '#2f62b0', at(-0.1, 0.17, 0.02, 0, 0, -0.5), 6); P.cyl(0.024, 0.028, 0.13, '#2f62b0', at(0.1, 0.17, 0.02, 0, 0, 0.5), 6);
  } else if (kind === 'flamingo') {
    P.add(new THREE.IcosahedronGeometry(0.13, 1), '#f2609a', place(0, 0.55 + y0, -0.04, 0.25, 0, 0, 0.8, 0.85, 1.45)); P.add(new THREE.ConeGeometry(0.06, 0.16, 6), '#e14a87', place(0, 0.6 + y0, -0.25, -1.9, 0, 0));
    P.tube([[0, 0.58 + y0, 0.1], [0, 0.68 + y0, 0.21], [0, 0.78 + y0, 0.17], [0, 0.86 + y0, 0.12], [0, 0.89 + y0, 0.18]], 0.022, '#f2609a', false, 12, 6); P.ball(0.038, '#f2609a', at(0, 0.885, 0.19), 1);
    P.add(new THREE.ConeGeometry(0.017, 0.08, 6), '#1d1d1f', place(0, 0.855 + y0, 0.235, 2.5, 0, 0)); for (const s of [-0.035, 0.035]) P.cyl(0.006, 0.006, 0.5, '#8a8d90', at(s, 0.22, 0), 5);
  } else if (kind === 'mailbox') {
    P.box(0.1, 0.94, 0.1, '#7c5638', at(0, 0.47, 0)); P.box(0.09, 0.07, 0.36, '#7c5638', at(0, 0.9, 0.02)); P.box(0.2, 0.14, 0.5, '#33363a', at(0, 1.0, 0.02));
    P.add(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 14, 1, false, 0, Math.PI), '#3b3e43', place(0, 1.07 + y0, 0.02, 0, 0, 0).multiply(place(0, 0, 0, Math.PI / 2, 0, 0)).multiply(place(0, 0, 0, 0, Math.PI / 2, 0)));
    P.box(0.012, 0.16, 0.03, '#d4281f', at(0.108, 1.12, -0.08)); P.box(0.012, 0.05, 0.09, '#d4281f', at(0.108, 1.19, -0.05)); P.box(0.15, 0.1, 0.012, '#4b4f55', at(0, 1.03, 0.275));
  } else if (kind === 'can') {
    P.cyl(0.262, 0.232, 0.64, '#a3a9ad', at(0, 0.34, 0), 14); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; P.box(0.022, 0.54, 0.012, '#8d9498', place(Math.cos(a) * 0.25, 0.34 + y0, Math.sin(a) * 0.25, 0, -a + Math.PI / 2, 0)); }
    for (const y of [0.05, 0.6]) P.add(new THREE.CylinderGeometry(y < 0.1 ? 0.246 : 0.272, y < 0.1 ? 0.246 : 0.272, 0.022, 14, 1, true), '#c3c8cb', place(0, y + y0, 0));
    P.cyl(0.13, 0.285, 0.065, '#b4babd', at(0, 0.685, 0), 14); P.cyl(0.285, 0.285, 0.03, '#939a9e', at(0, 0.65, 0), 14); P.tube([[-0.06, 0.71 + y0, 0], [-0.045, 0.755 + y0, 0], [0.045, 0.755 + y0, 0], [0.06, 0.71 + y0, 0]], 0.009, '#6f767a', false, 6, 4);
    for (const s of [-1, 1]) P.box(0.02, 0.06, 0.12, '#6f767a', at(s * 0.262, 0.47, 0));
  } else if (kind === 'picket') {
    for (let i = 0; i < 12; i++) { const x = -0.97 + i * 1.94 / 11; P.box(0.095, 0.86, 0.022, '#f4f2ec', at(x, 0.45, 0.02)); P.add(new THREE.ConeGeometry(0.066, 0.09, 4), '#f4f2ec', place(x, 0.925 + y0, 0.02, 0, 0, 0).multiply(new THREE.Matrix4().makeScale(1, 1, 0.24)).multiply(place(0, 0, 0, 0, Math.PI / 4, 0))); }
    for (const y of [0.26, 0.68]) P.box(2.08, 0.075, 0.035, '#e6e3da', at(0, y, -0.01));
  } else if (kind === 'chair') {
    const A = '#d6dadd', t = 0.013;
    for (const s of [-0.26, 0.26]) { P.tube([[s, 0.01 + y0, 0.28], [s, 0.4 + y0, 0.2], [s, 0.56 + y0, 0.16], [s, 0.56 + y0, -0.2]], t, A); P.tube([[s, 0.01 + y0, -0.25], [s, 0.34 + y0, 0.18]], t, A, false, 4); P.tube([[s, 0.3 + y0, -0.12], [s, 0.84 + y0, -0.36]], t, A, false, 4); P.box(0.045, 0.02, 0.3, '#f1efe8', at(s, 0.575, -0.02)); }
    for (const [y, z] of [[0.35, 0.22], [0.3, -0.13], [0.84, -0.36], [0.02, 0.28], [0.02, -0.25]]) P.cyl(t, t, 0.52, A, at(0, y, z, 0, 0, Math.PI / 2), 6);
    for (let i = 0; i < 5; i++) { const x = -0.2 + i * 0.1, c = i % 2 ? '#f1ece0' : '#d1452f'; P.box(0.075, 0.008, 0.36, c, at(x, 0.33, 0.045, -0.14, 0, 0)); P.box(0.075, 0.56, 0.008, c, at(x, 0.58, -0.24, -0.42, 0, 0)); }
    for (let i = 0; i < 4; i++) { P.box(0.5, 0.01, 0.055, i % 2 ? '#e3823a' : '#d1452f', at(0, 0.335 - i * 0.012, 0.18 - i * 0.09, -0.14, 0, 0)); P.box(0.5, 0.055, 0.01, i % 2 ? '#e3823a' : '#d1452f', at(0, 0.41 + i * 0.12, -0.165 - i * 0.053, -0.42, 0, 0)); }
  } else if (kind === 'gate') {
    for (const x of [-1.29, 1.29]) P.cyl(0.03, 0.03, 2.04, '#b9bdc0', at(x, 1.02, 0), 7); for (const y of [0.03, 2.01]) P.cyl(0.028, 0.028, 2.58, '#b9bdc0', at(0, y, 0, 0, 0, Math.PI / 2), 7);
    for (const s of [-1, 1]) for (let k = -13; k <= 13; k++) { const c = k * 0.17; let x0 = Math.max(-1.27, c - 0.99), x1 = Math.min(1.27, c + 0.99); if (x1 - x0 < 0.05) continue; const m = (x0 + x1) / 2, y = 1.02 + s * (m - c), l = (x1 - x0) * Math.SQRT2; P.box(l, 0.011, 0.011, '#c5cacd', at(m, y, s * 0.006, 0, 0, s * Math.PI / 4)); }
  } else if (kind === 'sign') {
    const g = new THREE.BoxGeometry(1.42, 0.5, 0.03); return g;
  } else if (kind === 'ladder') {
    for (const x of [-0.24, 0.24]) P.box(0.07, 3.0, 0.05, '#a88559', at(x, 1.5, 0)); for (let k = 0; k < 8; k++) P.box(0.46, 0.055, 0.045, '#8f6d47', at(0, 0.3 + k * 0.36, 0.02));
  } else if (kind === 'stone') {
    const g = new THREE.IcosahedronGeometry(0.155, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.82); P.add(g, '#968e82', null);
  } else {
    P.ball(0.13, '#f3f1ec', at(0, 0.13, 0), 3); const ph = 1.618, d = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (const [a, b] of [[1, ph], [1, -ph], [-1, ph], [-1, -ph]]) for (const p of [[0, a, b], [a, b, 0], [b, 0, a]]) { d.set(...p).normalize(); q.setFromUnitVectors(up, d); P.add(new THREE.CylinderGeometry(0.042, 0.048, 0.008, 5), '#1b1b1d', new THREE.Matrix4().compose(d.clone().multiplyScalar(0.128), q, new THREE.Vector3(1, 1, 1))); }
  }
  return P.bake();
}

export function buildProps(scene, on = {}) {
  const T = on.T, board = canvasTex(512, 180, (g, w, h) => { g.fillStyle = '#c3201c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f6efe2'; g.lineWidth = 9; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#f6efe2'; g.font = '900 112px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillText('KEEP OUT', w / 2, 130, w - 60); g.fillStyle = 'rgba(90,50,20,.28)'; for (let i = 0; i < 30; i++) g.fillRect((i * 97) % w, (i * 53) % h, 3 + i % 7, 2 + i % 9); });
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), signMat = new THREE.MeshLambertMaterial({ map: board }), list = [], meshes = {}, M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
  const V = () => new THREE.Vector3(), a = V(), b = V(), r = V(), t = V(), imp = V(), qi = new THREE.Quaternion(), dq = new THREE.Quaternion();
  for (const kind of Object.keys(KINDS)) {
    const mine = propSpots.filter((p) => p.type === kind); if (!mine.length) continue;
    const im = new THREE.InstancedMesh(shape(kind), kind === 'sign' ? signMat : mat, mine.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); meshes[kind] = im;
    mine.forEach((sp, i) => list.push({ kind, K: KINDS[kind], i, sp, p: V(), q: new THREE.Quaternion(), v: V(), w: V(), awake: false, still: 0, cool: 0 }));
  }
  const draw = (o) => { meshes[o.kind].setMatrixAt(o.i, M.compose(o.p, o.q, ONE)); meshes[o.kind].instanceMatrix.needsUpdate = true; };
  function restore() {
    for (const o of list) { o.p.set(o.sp.x, heightAt(o.sp.x, o.sp.z) + o.K.com, o.sp.z); o.q.setFromAxisAngle(t.set(0, 1, 0), o.sp.yaw); o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.awake = false; o.still = 0; draw(o); }
    laundry.restore();
  }
  // an impulse (world) at an offset from the middle
  function push(o, off, j) {
    o.v.addScaledVector(j, 1 / o.K.m); qi.copy(o.q).invert(); b.crossVectors(off, j).applyQuaternion(qi); b.set(b.x / o.K.i[0], b.y / o.K.i[1], b.z / o.K.i[2]).applyQuaternion(o.q); o.w.add(b);
    const l = o.w.length(); if (l > 26) o.w.multiplyScalar(26 / l); if (!o.awake) { o.awake = true; } o.still = 0;
  }
  const ease = (o, off, n) => { qi.copy(o.q).invert(); b.crossVectors(off, n).applyQuaternion(qi); return 1 / o.K.m + b.x * b.x / o.K.i[0] + b.y * b.y / o.K.i[1] + b.z * b.z / o.K.i[2]; };
  const UP = new THREE.Vector3(0, 1, 0), hits = [];

  function ground(o, off, dt) {
    const x = o.p.x + off.x, z = o.p.z + off.z, h = heightAt(x, z), pen = h - (o.p.y + off.y); if (pen <= 0) return;
    a.crossVectors(o.w, off).add(o.v); const vn = a.y;
    let j = 0;
    if (vn < 0) { const e = vn < -0.7 ? o.K.e : 0; j = -(1 + e) * vn / ease(o, off, UP); push(o, off, imp.set(0, j, 0)); if (vn < -1.6 && o.cool <= 0) { o.cool = 0.12; on.sound?.(o.K.snd, Math.min(1, -vn / 9), o.p.x, o.p.z); } }
    a.crossVectors(o.w, off).add(o.v); t.set(a.x, 0, a.z); const vt = t.length();
    if (vt > 1e-3) { t.multiplyScalar(1 / vt); const jt = Math.min(vt / ease(o, off, t), 0.55 * (j + o.K.m * 15 * dt * 0.5)); push(o, off, imp.copy(t).multiplyScalar(-jt)); }
    o.p.y += pen * 0.35;
  }
  // the kart's box against one thing: shove it away, a little up, from bumper height
  const cs = { x: 0, z: 0 };
  function kartHit(o, k, fx, fz) {
    if (Math.abs(o.p.x - k.x) > 3 || Math.abs(o.p.z - k.z) > 3) return;
    // the nearest bit of a long thing (a fence panel)
    let px = o.p.x, pz = o.p.z, py = o.p.y;
    if (o.K.half) { t.set(1, 0, 0).applyQuaternion(o.q); const s = Math.max(-o.K.half, Math.min(o.K.half, (k.x - px) * t.x + (k.z - pz) * t.z)); px += t.x * s; pz += t.z * s; py += t.y * s; }
    t.set(0, 1, 0).applyQuaternion(o.q); const tall = o.K.ball || Math.abs(t.y) * o.K.hy + (1 - Math.abs(t.y)) * Math.max(o.K.r, 0.03);
    if (k.y > py + tall - 0.03) return; if (tall < 0.08) { if (o.K.half && Math.hypot(k.x - px, k.z - pz) < 0.5) on.over?.(); return; }      // over it, or it is lying flat
    const dx = px - k.x, dz = pz - k.z, lf = dx * fx + dz * fz, lr = -dx * fz + dz * fx, HL = 0.84, HW = 0.6;
    const cf = Math.max(-HL, Math.min(HL, lf)), cr = Math.max(-HW, Math.min(HW, lr)); let ef = lf - cf, er = lr - cr, d = Math.hypot(ef, er), depth;
    if (d >= o.K.r) return;
    if (d > 1e-5) { ef /= d; er /= d; depth = o.K.r - d; } else { const qf = HL - Math.abs(lf), qr = HW - Math.abs(lr); if (qf < qr) { ef = Math.sign(lf) || 1; er = 0; depth = qf + o.K.r; } else { ef = 0; er = Math.sign(lr) || 1; depth = qr + o.K.r; } }
    const nx = ef * fx - er * fz, nz = ef * fz + er * fx;
    const kvx = k.vx - k.w * dz, kvz = k.vz + k.w * dx;            // (the kart's swing adds to the hit)
    const rel = (kvx - o.v.x) * nx + (kvz - o.v.z) * nz;
    if (o.K.hold && !o.awake) {
      if (rel < T.quarry.smash) { k.x -= nx * depth; k.z -= nz * depth; if (rel > 0) { k.vx -= nx * rel * 1.4; k.vz -= nz * rel * 1.4; if (rel > 0.7 && o.cool <= 0) { o.cool = 0.25; on.hit?.('chain', rel, px, pz, 12); } } return; }
      // through it: both panels go, and the sign is flung off spinning
      on.smash?.(rel, o.p.x, o.p.z);
      for (const q of list) if (q.K.hold && !q.awake) { q.awake = true; q.still = 0; if (q.kind === 'sign') { q.v.set(k.vx * 0.55 + (Math.random() - 0.5) * 3, 5.5 + rel * 0.18, k.vz * 0.75); q.w.set((Math.random() - 0.5) * 9, 15, 9); } else { q.v.set(k.vx * 0.3, 0.7, k.vz * 0.35); q.w.set(nz * 2.2, (q.p.x < k.x ? 1 : -1) * 0.7, 0); } }
    }
    o.p.x += nx * depth; o.p.z += nz * depth;
    if (rel > 0) {
      const J = 1.25 * rel * o.K.m, up = Math.min(0.5, 0.16 + rel * 0.02);
      r.set(px - nx * o.K.r - o.p.x, Math.max(-o.K.hy, Math.min(o.K.hy, k.y + 0.27 - o.p.y)), pz - nz * o.K.r - o.p.z);
      r.x += (Math.random() - 0.5) * 0.08; r.z += (Math.random() - 0.5) * 0.08;
      push(o, r, imp.set(nx * J, J * up, nz * J));
      const back = Math.min(0.35, J / 130 / Math.max(1, rel)); k.vx -= nx * rel * back; k.vz -= nz * rel * back;
      if (rel > 0.8 && o.cool <= 0) { o.cool = 0.15; on.hit?.(o.K.snd, rel, px, pz, o.K.m); }
    } else if (!o.awake) o.awake = true;
  }
  // kinds with nothing near you are not drawn
  let turnN = 0; function cull(k, far) { if (turnN++ % 20) return; const best = {}; for (const o of list) { const q = Math.hypot(o.p.x - k.x, o.p.z - k.z); if (!(best[o.kind] < q)) best[o.kind] = q; } for (const [kind, m] of Object.entries(meshes)) m.visible = best[kind] < far; }
  let acc = 0;
  function update(dt, k) {
    const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw);
    for (const o of list) { o.cool -= dt; kartHit(o, k, fx, fz); }
    acc = Math.min(acc + dt, 0.05); const h = 1 / 120;
    while (acc >= h) {
      acc -= h;
      for (const o of list) {
        if (!o.awake) continue;
        o.v.y -= 12 * h; o.p.addScaledVector(o.v, h);
        const wl = o.w.length(); if (wl > 1e-4) { dq.setFromAxisAngle(t.copy(o.w).multiplyScalar(1 / wl), wl * h); o.q.premultiply(dq).normalize(); }
        const drag = o.K.ball ? 0.35 : 0.5; o.w.multiplyScalar(Math.exp(-drag * h)); o.v.multiplyScalar(Math.exp(-0.12 * h));
        if (o.K.ball) ground(o, r.set(0, -o.K.ball, 0), h);
        else for (const p of o.K.pts) ground(o, r.set(p[0], p[1], p[2]).applyQuaternion(o.q), h);
        if (Math.abs(o.v.x) + Math.abs(o.v.z) > 0.3) for (const c of collide(o.p.x, o.p.z, Math.max(0.13, o.K.r), hits)) { o.p.x += c.nx * c.depth; o.p.z += c.nz * c.depth; const vn = o.v.x * c.nx + o.v.z * c.nz; if (vn < 0) { o.v.x -= 1.5 * vn * c.nx; o.v.z -= 1.5 * vn * c.nz; if (vn < -1.5 && o.cool <= 0) { o.cool = 0.15; on.sound?.(o.K.snd, Math.min(1, -vn / 9), o.p.x, o.p.z); } } }
        if (o.p.y < -3) o.p.y = 0.5;
        if (o.v.lengthSq() < 0.012 && o.w.lengthSq() < 0.05) { o.still += h; if (o.still > 0.6) o.awake = false; } else o.still = 0;
      }
      // they knock into each other
      for (const o of list) if (o.awake && o.v.lengthSq() > 0.5) for (const n of list) {
        if (n === o) continue; const dx = n.p.x - o.p.x, dz = n.p.z - o.p.z, R = o.K.r + n.K.r; if (dx * dx + dz * dz > R * R || Math.abs(n.p.y - o.p.y) > 0.7) continue;
        const d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d, rel = (o.v.x - n.v.x) * nx + (o.v.z - n.v.z) * nz; if (rel <= 0.1) continue;
        const J = 1.4 * rel / (1 / o.K.m + 1 / n.K.m); push(n, r.set(-nx * n.K.r, 0.05, -nz * n.K.r), imp.set(nx * J, J * 0.12, nz * J)); push(o, r.set(nx * o.K.r, 0, nz * o.K.r), imp.set(-nx * J, 0, -nz * J)); on.sound?.(n.K.snd, Math.min(1, rel / 8), n.p.x, n.p.z);
      }
    }
    for (const o of list) if (o.awake || o.wasAwake) { draw(o); o.wasAwake = o.awake; }
    laundry.update(dt, k);
  }

  const laundry = buildLaundry(scene, on);
  restore();
  return { cull, update, restore, list, laundry, down: () => list.filter((o) => t.set(0, 1, 0).applyQuaternion(o.q).y < 0.7).length };
}

// ---------------------------------------------------------------- the laundry: five little cloths of springy points
// They hang from the line and stir in the wind. Drive through and one catches on the kart, comes off the line and drags
// behind; after a while (or a hard landing) it lets go and lies where it fell.
function buildLaundry(scene, on) {
  const NX = 5, NY = 6, items = [], C = L.line, W = 0.86, H = 0.8, n = NX * NY;
  const atlas = canvasTex(1280, 256, (g) => {
    const cell = (i, fn) => { g.save(); g.translate(i * 256, 0); fn(); g.restore(); };
    const shirt = (c, d) => { g.fillStyle = c; g.beginPath(); g.moveTo(84, 6); g.lineTo(172, 6); g.lineTo(250, 66); g.lineTo(214, 114); g.lineTo(190, 96); g.lineTo(192, 250); g.lineTo(64, 250); g.lineTo(66, 96); g.lineTo(42, 114); g.lineTo(6, 66); g.closePath(); g.fill(); g.strokeStyle = d; g.lineWidth = 6; g.beginPath(); g.arc(128, 2, 30, 0.2, 2.94); g.stroke(); };
    cell(0, () => shirt('#f3efe4', '#cfc8b8')); cell(1, () => { shirt('#c93a2c', '#8f241b'); g.fillStyle = '#f3d23c'; g.fillRect(66, 120, 125, 18); });
    cell(2, () => { g.fillStyle = '#3d64a0'; g.beginPath(); g.moveTo(54, 4); g.lineTo(202, 4); g.lineTo(222, 252); g.lineTo(146, 252); g.lineTo(128, 96); g.lineTo(110, 252); g.lineTo(34, 252); g.closePath(); g.fill(); g.strokeStyle = '#27457a'; g.lineWidth = 7; g.beginPath(); g.moveTo(54, 24); g.lineTo(204, 24); g.stroke(); });
    cell(3, () => { g.fillStyle = '#f2cf45'; g.fillRect(16, 4, 224, 248); g.fillStyle = '#fff3bf'; g.fillRect(16, 200, 224, 14); g.fillRect(16, 224, 224, 8); });
    cell(4, () => { g.fillStyle = '#ef7fa8'; g.fillRect(16, 4, 224, 248); g.fillStyle = '#fbd3e0'; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc(34 + (i * 67) % 200, 24 + (i * 41) % 215, 13, 0, 7); g.fill(); } });
  });
  const pos = new Float32Array(n * 5 * 3), uv = new Float32Array(n * 5 * 2), idx = [];
  for (let c = 0; c < 5; c++) {
    const p = new Float32Array(n * 3), q = new Float32Array(n * 3);
    items.push({ p, q, x: C.x0 + 1.5 + c * 1.95, state: 'line', t: 0, anchor: 0, len: 8 });
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = c * n + j * NX + i; uv[k * 2] = (c + 0.01 + 0.98 * i / (NX - 1)) / 5; uv[k * 2 + 1] = 1 - j / (NY - 1); if (i < NX - 1 && j < NY - 1) idx.push(k, k + NX, k + 1, k + 1, k + NX, k + NX + 1); }
  }
  const g = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(pos, 3); aP.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', aP); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: atlas, alphaTest: 0.5, side: THREE.DoubleSide })); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  const line = C.h + 0.05, zL = C.z + 0.3;
  function restore() { for (const it of items) { it.state = 'line'; it.t = 0; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 3; it.p[k] = it.q[k] = it.x + (i / (NX - 1) - 0.5) * W; it.p[k + 1] = it.q[k + 1] = line - j / (NY - 1) * H; it.p[k + 2] = it.q[k + 2] = zL + j * 0.004; } } caught = 0; }
  let caught = 0, time = 0, acc = 0;
  const ANCHOR = [[0, 0.86, -0.56], [0.26, 0.5, -0.5], [-0.3, 0.62, -0.72], [0.36, 0.3, -0.3], [-0.36, 0.3, -0.3]];      // what they catch on: the hoop, the rails, the engine
  const dxr = W / (NX - 1), dyr = H / (NY - 1);
  function link(p, a, b, rest, fa, fb) {
    const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.hypot(dx, dy, dz) || 1e-5, s = (d - rest) / d, wa = fa ? 0 : fb ? 1 : 0.5, wb = fb ? 0 : fa ? 1 : 0.5;
    p[a] += dx * s * wa; p[a + 1] += dy * s * wa; p[a + 2] += dz * s * wa; p[b] -= dx * s * wb; p[b + 1] -= dy * s * wb; p[b + 2] -= dz * s * wb;
  }
  function update(dt, k) {
    time += dt; acc = Math.min(acc + dt, 0.05); const h = 1 / 60;
    const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw);
    while (acc >= h) {
      acc -= h;
      for (const it of items) {
        const { p, q } = it;
        if (it.state === 'line') { if (k.y < 0.7 && Math.abs(k.z + fz * 0.2 - zL) < 0.6 && Math.abs(k.x + fx * 0.2 - it.x) < 0.75 && k.speed > 1.2) { it.state = 'kart'; it.t = 0; it.anchor = caught % ANCHOR.length; it.len = 7 + Math.random() * 5; caught++; on.cloth?.(); } }
        else if (it.state === 'kart') { it.t += h; if (it.t > it.len) { it.state = 'loose'; it.t = 0; } }
        else if (it.t < 3) it.t += h; else continue;            // lying on the ground: nothing more to work out
        const A = ANCHOR[it.anchor], ax = k.x + fz * A[0] + fx * A[2], ay = k.y + k.h + A[1], az = k.z - fx * A[0] + fz * A[2];
        const gust = Math.sin(time * 1.3 + it.x) * 0.6 + Math.sin(time * 3.1 + it.x * 2) * 0.35;
        for (let i = 0; i < n; i++) {
          const o = i * 3, vx = (p[o] - q[o]) * 0.975, vy = (p[o + 1] - q[o + 1]) * 0.975, vz = (p[o + 2] - q[o + 2]) * 0.975; q[o] = p[o]; q[o + 1] = p[o + 1]; q[o + 2] = p[o + 2];
          const flap = it.state === 'kart' ? Math.sin(time * 26 + i * 0.9) * Math.min(1, k.speed / 8) : 0;
          p[o] += vx + flap * 0.004; p[o + 1] += vy - 9 * h * h + (it.state === 'kart' ? Math.min(6, k.speed * 0.45) * h * h + flap * 0.006 : 0); p[o + 2] += vz + (it.state === 'line' ? (gust + 0.35) * 1.5 * h * h : 0);
        }
        for (let pass = 0; pass < 4; pass++) {
          for (let i = 0; i < NX; i++) {
            const o = i * 3;
            if (it.state === 'line' && i % 2 === 0) { p[o] = it.x + (i / (NX - 1) - 0.5) * W; p[o + 1] = line; p[o + 2] = zL; }
            if (it.state === 'kart' && i < 2) { p[o] = ax + fz * (i * 0.1 - 0.05); p[o + 1] = ay; p[o + 2] = az - fx * (i * 0.1 - 0.05); }
          }
          for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
            const a = (j * NX + i) * 3, pin = (q2) => j === 0 && (it.state === 'line' ? q2 % 2 === 0 : it.state === 'kart' ? q2 < 2 : false);
            if (i < NX - 1) link(p, a, a + 3, dxr, pin(i), pin(i + 1)); if (j < NY - 1) link(p, a, a + NX * 3, dyr, pin(i), false);
            if (i < NX - 1 && j < NY - 1) link(p, a, a + NX * 3 + 3, Math.hypot(dxr, dyr), pin(i), false);
          }
        }
        if (it.state !== 'line') for (let i = 0; i < n; i++) { const o = i * 3, gy = heightAt(p[o], p[o + 2]) + 0.025 + (i % 3) * 0.004; if (p[o + 1] < gy) { p[o + 1] = gy; q[o] = p[o] - (p[o] - q[o]) * 0.4; q[o + 2] = p[o + 2] - (p[o + 2] - q[o + 2]) * 0.4; q[o + 1] = gy; } }
      }
    }
    items.forEach((it, c) => pos.set(it.p, c * n * 3)); aP.needsUpdate = true;
    if ((frame = (frame + 1) % 2) === 0) g.computeVertexNormals();
  }
  let frame = 0;
  return { update, restore, items, drop() { for (const it of items) if (it.state === 'kart') { it.state = 'loose'; it.t = 0; } } };
}
