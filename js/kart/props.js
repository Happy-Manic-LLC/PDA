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
  // (a can's lid is its own thing, sitting on top until the can is hit hard enough)
  lid: { m: 1.1, r: 0.27, half: 0, hy: 0.05, com: 0.665, rider: true, pts: [...ring(0.28, -0.02, 8), [0, 0.1, 0.03], [0, 0.1, -0.03]], i: [0.03, 0.05, 0.03], e: 0.45, snd: 'lid' },
  can: { m: 6, r: 0.27, half: 0, hy: 0.38, com: 0.36, pts: [...ring(0.25, -0.36, 9), ...ring(0.28, 0.36, 9)], i: [0.55, 0.35, 0.55], e: 0.38, snd: 'can' },
  picket: { m: 9, r: 0.06, half: 1.0, hy: 0.5, com: 0.5, pts: [[-1, -0.5, -0.03], [1, -0.5, 0.03], [-1, 0.5, 0.03], [1, 0.5, -0.03], [0, 0.5, 0.05], [0, 0, -0.05], [-1, 0, 0.05], [1, 0, -0.05]], i: [0.9, 3.0, 3.6], e: 0.15, snd: 'wood' },
  chair: { m: 3, r: 0.32, half: 0, hy: 0.4, com: 0.38, pts: [[-0.27, -0.38, -0.25], [0.27, -0.38, -0.25], [-0.27, -0.38, 0.28], [0.27, -0.38, 0.28], [-0.27, 0.45, -0.36], [0.27, 0.45, -0.36], [-0.28, 0.12, 0.2], [0.28, 0.12, 0.2]], i: [0.3, 0.28, 0.3], e: 0.3, snd: 'plastic' },
  // the KEEP OUT gate: two chain-link panels that hold until you hit them fast enough, and the sign wired to them
  gate: { m: 15, r: 0.07, half: 1.3, hy: 1.02, com: 1.02, hold: true, pts: [[-1.3, -1.02, 0], [1.3, -1.02, 0], [-1.3, 1.02, 0.04], [1.3, 1.02, -0.04], [0, 1.02, 0.05], [0, 0, -0.05], [-1.3, 0, 0.05], [1.3, 0, -0.05]], i: [4.8, 12, 9], e: 0.22, snd: 'gate' },
  sign: { m: 2.6, r: 0.08, half: 0.6, hy: 0.24, com: 1.38, hold: true, pts: [[-0.7, -0.24, 0.02], [0.7, -0.24, -0.02], [-0.7, 0.24, -0.02], [0.7, 0.24, 0.02], [0, 0, 0.05], [0, 0, -0.05]], i: [0.09, 0.5, 0.45], e: 0.42, snd: 'sign' },
  // the fences: every panel holds until you hit it hard enough. Wood bursts into its boards; chain-link tears off its posts
  fence: { m: 26, r: 0.07, half: 1.2, hy: 0.875, com: 0.875, hold: true, brk: 1, pts: [], i: [6, 14, 9], e: 0.2, snd: 'wood' },
  link: { m: 12, r: 0.07, half: 1.5, hy: 1.05, com: 1.05, hold: true, brk: 1.35, pts: [[-1.5, -1.05, 0], [1.5, -1.05, 0], [-1.5, 1.05, 0.04], [1.5, 1.05, -0.04], [0, 1.05, 0.05], [0, 0, -0.05], [-1.5, 0, 0.05], [1.5, 0, -0.05]], i: [4.8, 12, 9], e: 0.2, snd: 'gate' },
  ladder: { m: 7, r: 0.2, half: 0, hy: 1.5, com: 1.5, pts: [[-0.25, -1.5, 0.03], [0.25, -1.5, -0.03], [-0.25, 1.5, 0.03], [0.25, 1.5, -0.03], [-0.25, 0, 0.05], [0.25, 0, -0.05]], i: [5.4, 0.5, 5.6], e: 0.2, snd: 'wood' },
  stone: { m: 5, r: 0.17, half: 0, hy: 0.14, com: 0.12, pts: [[0.15, 0, 0], [-0.15, 0.02, 0], [0, 0.13, 0.03], [0, -0.12, 0], [0.02, 0, 0.16], [0, 0.02, -0.15], [0.1, 0.08, 0.09], [-0.1, -0.08, -0.09], [0.1, -0.08, -0.08], [-0.09, 0.08, 0.1]], i: [0.06, 0.06, 0.06], e: 0.42, snd: 'stone' },
  // two big tyres, one on the other, that mark the edges of the monster truck course
  tyres: { m: 70, r: 0.82, half: 0, hy: 0.68, com: 0.68, pts: [...ring(0.8, -0.68, 9), ...ring(0.8, 0.68, 9), ...ring(0.84, 0, 6)], i: [26, 22, 26], e: 0.42, snd: 'plastic' },
  // a traffic cone: light, bottom-heavy, and it goes a long way
  cone: { m: 2.2, r: 0.17, half: 0, hy: 0.36, com: 0.2, pts: [[-0.2, -0.2, -0.2], [0.2, -0.2, -0.2], [-0.2, -0.2, 0.2], [0.2, -0.2, 0.2], [0, 0.5, 0], [0.1, 0.12, 0], [-0.1, 0.12, 0], [0, 0.12, 0.1], [0, 0.12, -0.1]], i: [0.07, 0.05, 0.07], e: 0.42, snd: 'plastic' },
  // an old refrigerator. They only come out for a show (showfloor.js), in a stack: sp.up = how high up it stands, sp.off = it is not there today
  fridge: { m: 46, r: 0.42, half: 0, hy: 0.9, com: 0.9, pts: [[-0.4, -0.9, -0.36], [0.4, -0.9, -0.36], [-0.4, -0.9, 0.36], [0.4, -0.9, 0.36], [-0.4, 0.9, -0.36], [0.4, 0.9, -0.36], [-0.4, 0.9, 0.36], [0.4, 0.9, 0.36]], i: [14, 6, 14], e: 0.24, snd: 'metal' },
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
    P.cyl(0.255, 0.255, 0.01, '#1d1f20', at(0, 0.657, 0), 14);
    for (const s of [-1, 1]) P.box(0.02, 0.06, 0.12, '#6f767a', at(s * 0.262, 0.47, 0));
  } else if (kind === 'lid') {
    P.cyl(0.13, 0.285, 0.065, '#b4babd', at(0, 0.685, 0), 14); P.cyl(0.285, 0.285, 0.03, '#939a9e', at(0, 0.65, 0), 14); P.tube([[-0.06, 0.71 + y0, 0], [-0.045, 0.755 + y0, 0], [0.045, 0.755 + y0, 0], [0.06, 0.71 + y0, 0]], 0.009, '#6f767a', false, 6, 4);
  } else if (kind === 'picket') {
    for (let i = 0; i < 12; i++) { const x = -0.97 + i * 1.94 / 11; P.box(0.095, 0.86, 0.022, '#f4f2ec', at(x, 0.45, 0.02)); P.add(new THREE.ConeGeometry(0.066, 0.09, 4), '#f4f2ec', place(x, 0.925 + y0, 0.02, 0, 0, 0).multiply(new THREE.Matrix4().makeScale(1, 1, 0.24)).multiply(place(0, 0, 0, 0, Math.PI / 4, 0))); }
    for (const y of [0.26, 0.68]) P.box(2.08, 0.075, 0.035, '#e6e3da', at(0, y, -0.01));
  } else if (kind === 'fridge') {
    P.box(0.8, 1.74, 0.66, '#ffffff', at(0, 0.91, 0)); P.box(0.78, 0.5, 0.07, '#f3f1e8', at(0, 1.52, 0.36)); P.box(0.78, 1.16, 0.07, '#f3f1e8', at(0, 0.66, 0.36)); P.box(0.8, 0.03, 0.02, '#4a4d52', at(0, 1.255, 0.35)); for (const [y, h] of [[1.44, 0.26], [1.0, 0.4]]) { P.box(0.045, h, 0.05, '#b9bec3', at(-0.31, y, 0.42)); } P.box(0.16, 0.05, 0.02, '#c3201c', at(0.2, 1.66, 0.4)); P.box(0.7, 0.07, 0.6, '#2a2c30', at(0, 0.035, 0)); P.box(0.66, 1.5, 0.05, '#55595f', at(0, 0.9, -0.34)); for (const [x, y, c] of [[0.14, 0.95, '#ffc81e'], [0.26, 0.86, '#2f5fae'], [0.05, 0.78, '#d8432a']]) P.box(0.09, 0.07, 0.02, c, at(x, y, 0.4));
  } else if (kind === 'cone') {
    P.box(0.42, 0.045, 0.42, '#25262a', at(0, 0.022, 0)); P.cyl(0.028, 0.155, 0.66, '#ee5a12', at(0, 0.37, 0), 12); for (const [y, r, r2, h] of [[0.36, 0.117, 0.093, 0.12], [0.545, 0.079, 0.063, 0.08]]) P.cyl(r2, r, h, '#f4f1e8', at(0, y, 0), 12);
  } else if (kind === 'tyres') {
    for (const [y, c, c2] of [[0.34, '#2c5fb8', '#234c94'], [1.02, '#e9e4d8', '#cfc8b8']]) { P.add(new THREE.TorusGeometry(0.6, 0.23, 8, 18), c, place(0, y + y0, 0, Math.PI / 2, 0, 0, 1, 1, 1.22)); P.cyl(0.42, 0.42, 0.5, '#1c1a19', at(0, y, 0), 14); for (let i = 0; i < 18; i++) { const q = i / 18 * 6.2832; for (const s of [-1, 1]) P.box(0.1, 0.24, 0.3, c2, place(Math.cos(q + s * 0.06) * 0.79, y + s * 0.13 + y0, Math.sin(q + s * 0.06) * 0.79, s * 0.5, -q, 0)); } }
  } else if (kind === 'chair') {
    const A = '#d6dadd', t = 0.013;
    for (const s of [-0.26, 0.26]) { P.tube([[s, 0.01 + y0, 0.28], [s, 0.4 + y0, 0.2], [s, 0.56 + y0, 0.16], [s, 0.56 + y0, -0.2]], t, A); P.tube([[s, 0.01 + y0, -0.25], [s, 0.34 + y0, 0.18]], t, A, false, 4); P.tube([[s, 0.3 + y0, -0.12], [s, 0.84 + y0, -0.36]], t, A, false, 4); P.box(0.045, 0.02, 0.3, '#f1efe8', at(s, 0.575, -0.02)); }
    for (const [y, z] of [[0.35, 0.22], [0.3, -0.13], [0.84, -0.36], [0.02, 0.28], [0.02, -0.25]]) P.cyl(t, t, 0.52, A, at(0, y, z, 0, 0, Math.PI / 2), 6);
    for (let i = 0; i < 5; i++) { const x = -0.2 + i * 0.1, c = i % 2 ? '#f1ece0' : '#d1452f'; P.box(0.075, 0.008, 0.36, c, at(x, 0.33, 0.045, -0.14, 0, 0)); P.box(0.075, 0.56, 0.008, c, at(x, 0.58, -0.24, -0.42, 0, 0)); }
    for (let i = 0; i < 4; i++) { P.box(0.5, 0.01, 0.055, i % 2 ? '#e3823a' : '#d1452f', at(0, 0.335 - i * 0.012, 0.18 - i * 0.09, -0.14, 0, 0)); P.box(0.5, 0.055, 0.01, i % 2 ? '#e3823a' : '#d1452f', at(0, 0.41 + i * 0.12, -0.165 - i * 0.053, -0.42, 0, 0)); }
  } else if (kind === 'gate') {
    for (const x of [-1.29, 1.29]) P.cyl(0.03, 0.03, 2.04, '#b9bdc0', at(x, 1.02, 0), 7); for (const y of [0.03, 2.01]) P.cyl(0.028, 0.028, 2.58, '#b9bdc0', at(0, y, 0, 0, 0, Math.PI / 2), 7);
    for (const s of [-1, 1]) for (let k = -13; k <= 13; k++) { const c = k * 0.17; let x0 = Math.max(-1.27, c - 0.99), x1 = Math.min(1.27, c + 0.99); if (x1 - x0 < 0.05) continue; const m = (x0 + x1) / 2, y = 1.02 + s * (m - c), l = (x1 - x0) * Math.SQRT2; P.box(l, 0.011, 0.011, '#c5cacd', at(m, y, s * 0.006, 0, 0, s * Math.PI / 4)); }
  } else if (kind === 'fence') {
    for (let k = 0; k < 14; k++) P.box(0.155, 1.74 - (k * 7 % 5) * 0.009, 0.035, ['#947a5e', '#8c7257', '#9b8166', '#907659'][(k * 5) % 4], at(-1.2 + (k + 0.5) * 2.4 / 14, 0.87, 0)); for (const y of [0.35, 1.45]) P.box(2.4, 0.09, 0.05, '#7b6249', at(0, y, 0.04)); for (const x of [-1.2, 1.2]) P.box(0.11, 1.83, 0.11, '#6f573f', at(x, 0.915, 0));
  } else if (kind === 'link') {
    return new THREE.PlaneGeometry(3, 2.1);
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
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), signMat = new THREE.MeshLambertMaterial({ map: board }), linkMat = new THREE.MeshLambertMaterial({ alphaTest: 0.4, side: THREE.DoubleSide, map: canvasTex(768, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#c3c8cb'; g.lineWidth = 5; g.beginPath(); for (let x = -h; x < w; x += 64) { g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x + h, 0); g.lineTo(x, h); } g.stroke(); g.fillStyle = '#b6babd'; g.fillRect(0, 0, w, 15); g.fillRect(0, h - 11, w, 11); }) }), SC = new THREE.Vector3(1, 1, 1), list = [], meshes = {}, M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
  const V = () => new THREE.Vector3(), a = V(), b = V(), r = V(), t = V(), imp = V(), qi = new THREE.Quaternion(), dq = new THREE.Quaternion();
  for (const kind of Object.keys(KINDS)) {
    const mine = propSpots.filter((p) => p.type === kind); if (!mine.length) continue;
    const im = new THREE.InstancedMesh(shape(kind), kind === 'sign' ? signMat : kind === 'link' ? linkMat : mat, mine.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); meshes[kind] = im;
    mine.forEach((sp, i) => list.push({ kind, K: KINDS[kind], i, sp, p: V(), q: new THREE.Quaternion(), v: V(), w: V(), awake: false, still: 0, cool: 0 }));
  }
  { const lids = list.filter((o) => o.kind === 'lid'); list.filter((o) => o.kind === 'can').forEach((c, i) => { c.lid = lids[i]; lids[i].on = c; }); }
  const trash = buildTrash(scene, on, { push: (...a) => push(...a), ground: (...a) => ground(...a) });
  // a can bursts: the lid goes up spinning, and what was in it goes everywhere. dx, dz = the way it was hit, v = how fast
  function burst(o, dx, dz, v, turbo) {
    if (o.burst) return; o.burst = true; const l = o.lid, k = on.T.trash.power;
    l.on = null; l.awake = true; l.still = 0; l.v.set(dx * v * 0.45 + (Math.random() - 0.5) * 2.6, 3.6 + v * 0.26 + (turbo ? 2 : 0), dz * v * 0.45 + (Math.random() - 0.5) * 2.6); l.w.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 26, (Math.random() - 0.5) * 16);
    trash.spill(o.p.x, heightAt(o.p.x, o.p.z), o.p.z, dx, dz, v * k * (turbo ? 1.25 : 1), Math.round((7 + v * 1.05 + (turbo ? 5 : 0)) * on.T.trash.bits)); on.bin?.(v, o.p.x, o.p.z);
  }
  const SQ = new THREE.Matrix4(), draw = (o) => { M.compose(o.p, o.q, o.gone ? SC.set(0, 0, 0) : SC.set(o.sp.sx || 1, 1, 1).multiplyScalar(o.pop ?? 1)); if (o.flat) { M.setPosition(0, 0, 0).premultiply(SQ.makeScale(1.14, 0.13, 1.14)).setPosition(o.p); } meshes[o.kind].setMatrixAt(o.i, M); meshes[o.kind].instanceMatrix.needsUpdate = true; };
  // (where: only what is at a place it says yes to, and only what has moved: rebuild.js)
  const TQ = new THREE.Quaternion(), TA = new THREE.Vector3(0.5, 0.6, 0.6).normalize();
  // (o.tum: it is on its way home through the air: tumble(). What was flattened or lost comes down out of the sky)
  const tumbling = (o, dt) => { const u = o.tum; u.t += dt / u.secs; if (u.t < 0) return false; const k = Math.min(1, u.t), e = k * k * (3 - 2 * k), S = u.to || o.sp, hy = heightAt(S.x, S.z) + o.K.com; if (k >= 1) { delete o.tum; if (u.to) { o.p.set(S.x, hy, S.z); o.q.setFromAxisAngle(t.set(0, 1, 0), S.yaw); o.pop = undefined; draw(o); } else put(o); return true; } o.pop = u.lost ? Math.min(1, k * 4 + 0.05) : undefined; o.p.set(u.x + (S.x - u.x) * e, u.y + (hy - u.y) * e + Math.sin(k * Math.PI) * u.up, u.z + (S.z - u.z) * e); o.q.setFromAxisAngle(t.set(0, 1, 0), S.yaw); TQ.copy(u.q).slerp(o.q, e); o.q.copy(TQ).premultiply(TQ.setFromAxisAngle(TA, 6.2832 * e * u.turn)); draw(o); return false; };
  const moved = (o) => o.awake || o.burst || (o.gone && !o.sp.off) || o.flat || o.swayed || o.lean || o.holes || (o.lid && o.lid.on !== o) || Math.hypot(o.p.x - o.sp.x, o.p.z - o.sp.z) > 0.04;
  function put(o) { o.pop = undefined; o.p.set(o.sp.x, heightAt(o.sp.x, o.sp.z) + o.K.com + (o.sp.up || 0), o.sp.z); o.q.setFromAxisAngle(t.set(0, 1, 0), o.sp.yaw); o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.awake = o.blown = false; o.still = 0; o.burst = o.flat = o.swayed = false; o.gone = !!o.sp.off; o.aloft = o.lean = 0; o.holes = 0; if (o.lid) o.lid.on = o; draw(o); }
  // only what has moved, only where it says yes; over about half a second each, not quite together. who = only these. Says how many
  function tumble(where, { secs = 0.55, spread = 0.3, who = null } = {}) { let n = 0; for (const o of list) { if (o.tum || (who && !who(o)) || !moved(o) || !where(o.sp.x, o.sp.z)) continue; const lost = o.gone || o.flat || o.p.y < -3; o.tum = { t: -Math.random() * spread / secs, secs, lost, x: lost ? o.sp.x + Math.random() * 2 - 1 : o.p.x, y: lost ? heightAt(o.sp.x, o.sp.z) + 9 : o.p.y, z: lost ? o.sp.z + Math.random() * 2 - 1 : o.p.z, q: o.q.clone(), up: lost ? 0 : 1.2 + Math.min(4, Math.hypot(o.p.x - o.sp.x, o.p.z - o.sp.z) * 0.18), turn: Math.random() < 0.5 ? 1 : -1 }; o.awake = o.gone = o.flat = o.burst = false; o.v.set(0, 0, 0); o.w.set(0, 0, 0); if (lost) o.pop = 0.02; if (!popping.includes(o)) popping.push(o); n++; } return n; }
  // over to somebody else's place, and it stays there as if it lived there. And thrown, with nobody there to do it
  function hop(o, sp, secs = 0.6) { delete o.tum; o.tum = { t: 0, secs, x: o.p.x, y: o.p.y, z: o.p.z, q: o.q.clone(), up: 3.2, turn: 1, to: { x: sp.x, z: sp.z, yaw: sp.yaw } }; o.awake = false; if (!popping.includes(o)) popping.push(o); }
  const fling = (o, vx, vy, vz) => { if (!o.gone && !o.flat) wake(o, vx, vy, vz); };
  const popping = [], pops = (dt) => { for (let i = popping.length; i--;) { const o = popping[i]; if (o.tum) { if (tumbling(o, dt)) popping.splice(i, 1); continue; } o.popT += dt; const k = Math.min(1, o.popT / 0.32), b = k - 1; o.pop = k >= 1 ? undefined : Math.max(0.02, 1 + 2.7 * b * b * b + 1.7 * b * b); if (k >= 1) popping.splice(i, 1); if (!o.gone) draw(o); } };
  function restore(where) {
    for (const o of list) { if (!where || where(o.sp.x, o.sp.z)) delete o.tum; if (where) { if (!(o.awake || o.burst || (o.gone && !o.sp.off) || o.flat || o.swayed || o.lean || o.holes || (o.lid && o.lid.on !== o) || Math.hypot(o.p.x - o.sp.x, o.p.z - o.sp.z) > 0.04) || !where(o.sp.x, o.sp.z)) continue; if (!popping.includes(o)) popping.push(o); o.popT = 0; o.pop = 0.02; } else o.pop = undefined; o.p.set(o.sp.x, heightAt(o.sp.x, o.sp.z) + o.K.com + (o.sp.up || 0), o.sp.z); o.q.setFromAxisAngle(t.set(0, 1, 0), o.sp.yaw); o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.awake = o.blown = false; o.still = 0; o.burst = o.flat = o.swayed = false; o.gone = !!o.sp.off; o.aloft = o.lean = 0; o.holes = 0; if (o.lid) o.lid.on = o; draw(o); }
    if (where) return; popping.length = 0; laundry.restore(); trash.clear();
  }
  // only some of them back up (the raceway's cones, between laps)
  function stand(which, all = false) { for (const o of list) if (which(o) && (all || o.awake || o.gone || o.flat || Math.hypot(o.p.x - o.sp.x, o.p.z - o.sp.z) > 0.05)) { o.p.set(o.sp.x, heightAt(o.sp.x, o.sp.z) + o.K.com + (o.sp.up || 0), o.sp.z); o.q.setFromAxisAngle(t.set(0, 1, 0), o.sp.yaw); o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.awake = o.flat = false; o.gone = !!o.sp.off; o.still = 0; draw(o); } }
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
    const big = !!k.big, tank = !!k.tank, far = tank ? 6.8 : big ? 4.8 : 3; if (o.gone || o.flat || Math.abs(o.p.x - k.x) > far || Math.abs(o.p.z - k.z) > far || (o.K.rider && o.on)) return;
    // the nearest bit of a long thing (a fence panel)
    let px = o.p.x, pz = o.p.z, py = o.p.y;
    if (o.K.half) { t.set(1, 0, 0).applyQuaternion(o.q); const hf = o.K.half * (o.sp.sx || 1), s = Math.max(-hf, Math.min(hf, (k.x - px) * t.x + (k.z - pz) * t.z)); px += t.x * s; pz += t.z * s; py += t.y * s; }
    t.set(0, 1, 0).applyQuaternion(o.q); const tall = o.K.ball || Math.abs(t.y) * o.K.hy + (1 - Math.abs(t.y)) * Math.max(o.K.r, 0.03);
    if (py - tall > k.y + (tank ? 3.3 : big ? 3.4 : 1.35)) return;          // (it is flying over the roof)
    if (k.y > py + tall - 0.03) return; if (tall < 0.08) { if (o.K.half && Math.hypot(k.x - px, k.z - pz) < 0.5) on.over?.(); return; }      // over it, or it is lying flat
    const dx = px - k.x, dz = pz - k.z, lf = dx * fx + dz * fz, lr = -dx * fz + dz * fx, HL = k.hl ?? (tank ? 4.95 : big ? 2.75 : 0.84), HW = k.hw ?? (tank ? 2.38 : big ? 1.76 : 0.6);
    const cf = Math.max(-HL, Math.min(HL, lf)), cr = Math.max(-HW, Math.min(HW, lr)); let ef = lf - cf, er = lr - cr, d = Math.hypot(ef, er), depth;
    if (d >= o.K.r) return;
    if (d > 1e-5) { ef /= d; er /= d; depth = o.K.r - d; } else { const qf = HL - Math.abs(lf), qr = HW - Math.abs(lr); if (qf < qr) { ef = Math.sign(lf) || 1; er = 0; depth = qf + o.K.r; } else { ef = 0; er = Math.sign(lr) || 1; depth = qr + o.K.r; } }
    const nx = ef * fx - er * fz, nz = ef * fz + er * fx;
    const kvx = k.vx - k.w * dz, kvz = k.vz + k.w * dx;            // (the kart's swing adds to the hit)
    const rel = (kvx - o.v.x) * nx + (kvz - o.v.z) * nz;
    if (o.K.hold && !o.awake) {
      if (rel < (big ? -9 : o.K.brk ? T.trash.fence * o.K.brk : T.quarry.smash)) { k.x -= nx * depth; k.z -= nz * depth; if (rel > 0) { k.vx -= nx * rel * 1.4; k.vz -= nz * rel * 1.4; if (rel > 0.7 && o.cool <= 0) { o.cool = 0.25; on.hit?.(o.kind === 'fence' ? 'fence' : 'chain', rel, px, pz, 12); } } return; }
      if (o.K.brk) {                 // one panel of a fence
        on.struck?.(o, rel); if (!big) { k.vx *= 0.93; k.vz *= 0.93; }
        if (o.kind === 'fence') { o.gone = true; draw(o); t.set(1, 0, 0).applyQuaternion(o.q); const y = heightAt(o.p.x, o.p.z); for (const u of [-0.9, -0.3, 0.3, 0.9]) trash.spill(o.p.x + t.x * u * (o.sp.sx || 1), y, o.p.z + t.z * u * (o.sp.sx || 1), nx, nz, rel * (Math.abs(u) < 0.5 ? 0.95 : 0.55), 3, PLANKS, 0.25); on.fence?.(rel, px, pz); }
        else { o.awake = true; o.still = 0; o.v.set(k.vx * 0.45, 1.6 + rel * 0.12, k.vz * 0.45); o.w.set(nz * 3, (o.p.x < k.x ? 1 : -1) * 1.4, -nx * 3); on.link?.(rel, px, pz); }
        return;
      }
      // through it: both panels go, and the sign is flung off spinning
      on.smash?.(rel, o.p.x, o.p.z);
      for (const q of list) if (q.K.hold && !q.K.brk && !q.awake) { q.awake = true; q.still = 0; if (q.kind === 'sign') { q.v.set(k.vx * 0.55 + (Math.random() - 0.5) * 3, 5.5 + rel * 0.18, k.vz * 0.75); q.w.set((Math.random() - 0.5) * 9, 15, 9); } else { q.v.set(k.vx * 0.3, 0.7, k.vz * 0.35); q.w.set(nz * 2.2, (q.p.x < k.x ? 1 : -1) * 0.7, 0); } }
    }
    // under a tyre: flat, and that is where it stays
    if (big && !k.plow && !k.air && !o.K.ball && o.kind !== 'stone' && (tank || o.kind !== 'tyres') && (tank || Math.abs(lr) > 0.7 && Math.abs(lr) < 1.95) && (k.speed > 0.6 || tank && Math.abs(k.w) > 0.2) && (rel > 0 || d < 0.01)) {
      on.struck?.(o, Math.max(rel, 2)); if (o.kind === 'can') burst(o, nx, nz, Math.max(rel, 4), false); if (o.kind === 'mailbox' && !o.burst) { o.burst = true; trash.spill(o.p.x, heightAt(o.p.x, o.p.z), o.p.z, nx, nz, Math.max(4, rel * 0.7), 12, POST, 0.45); on.mail?.(rel, o.p.x, o.p.z); }
      o.flat = true; o.awake = o.wasAwake = false; o.v.set(0, 0, 0); o.w.set(0, 0, 0); o.p.y = heightAt(o.p.x, o.p.z) + 0.035 + tall * 0.13; draw(o); on.flat?.(o.K.snd, Math.max(rel, 3), o.p.x, o.p.z, o.K.m); return;
    }
    o.p.x += nx * depth; o.p.z += nz * depth;
    if (rel > 0) {
      on.struck?.(o, rel);
      const can = o.kind === 'can', turbo = (k.boost || 0) > 0.4, J = 1.25 * rel * o.K.m * (can && turbo ? 1.55 : 1), up = can && turbo ? 0.62 : Math.min(0.5, 0.16 + rel * 0.02);
      if (can) o.flung = turbo ? 1.25 : 1;
      if (o.kind === 'mailbox' && rel > 2.2 && !o.burst) { o.burst = true; trash.spill(o.p.x, heightAt(o.p.x, o.p.z), o.p.z, nx, nz, rel * 0.8 * on.T.trash.power * (turbo ? 1.2 : 1), Math.round((10 + rel * 0.95 + (turbo ? 6 : 0)) * on.T.trash.bits), POST, 0.45); on.mail?.(rel, o.p.x, o.p.z); }
      if (can && rel > 2.2) burst(o, nx, nz, rel, turbo);
      r.set(px - nx * o.K.r - o.p.x, Math.max(-o.K.hy, Math.min(o.K.hy, k.y + (big ? 0.7 : 0.27) - o.p.y)), pz - nz * o.K.r - o.p.z);
      r.x += (Math.random() - 0.5) * 0.08; r.z += (Math.random() - 0.5) * 0.08;
      push(o, r, imp.set(nx * J, J * up, nz * J));
      o.v.y = Math.min(o.v.y, 4 + rel * 0.3);
      if (can) { const most = k.speed * (turbo ? 1.2 : 1) + 2.5, h = Math.hypot(o.v.x, o.v.z); if (h > most) { o.v.x *= most / h; o.v.z *= most / h; } o.v.y = Math.min(o.v.y, turbo ? 9.5 : 5.5); }           // (a full can, not a cannonball)
      const back = Math.min(0.35, J / 130 / Math.max(1, rel)); if (!big) { k.vx -= nx * rel * back; k.vz -= nz * rel * back; }
      if (rel > 0.8 && o.cool <= 0) { o.cool = 0.15; on.hit?.(o.K.snd, rel, px, pz, o.K.m); }
    } else if (!o.awake) o.awake = true;
  }
  // ---------------------------------------------------------------- shells and bullets (tankgun.js)
  // one thing, hit from the direction (nx, nz) at v metres a second, up = how much of that goes upwards
  function smash(o, nx, nz, v, up) {
    if (o.gone || o.flat || (o.K.rider && o.on)) return; on.struck?.(o, v); const y = heightAt(o.p.x, o.p.z);
    if (o.K.hold && !o.awake) {
      if (o.kind === 'fence') { o.gone = true; draw(o); t.set(1, 0, 0).applyQuaternion(o.q); for (const u of [-0.9, -0.3, 0.3, 0.9]) trash.spill(o.p.x + t.x * u * (o.sp.sx || 1), y, o.p.z + t.z * u * (o.sp.sx || 1), nx, nz, v * (0.7 + Math.random() * 0.4), 3, PLANKS, 0.25 + up * 0.3); on.fence?.(v, o.p.x, o.p.z); return; }
      if (!o.K.brk) on.smash?.(v, o.p.x, o.p.z); else on.link?.(v, o.p.x, o.p.z); o.awake = true; o.still = 0; o.v.set(nx * v * 0.6, 1.6 + v * up * 0.5, nz * v * 0.6); o.w.set(nz * 4, (Math.random() - 0.5) * 6, -nx * 4); return;
    }
    if (o.kind === 'mailbox' && !o.burst) { o.burst = true; trash.spill(o.p.x, y, o.p.z, nx, nz, v * 0.9, Math.round(24 * T.trash.bits), POST, 0.45); on.mail?.(v, o.p.x, o.p.z); }
    if (o.kind === 'can') { o.flung = 1.25; burst(o, nx, nz, v, true); } const J = v * o.K.m; r.set(-nx * o.K.r + (Math.random() - 0.5) * 0.1, (Math.random() - 0.4) * o.K.hy, -nz * o.K.r + (Math.random() - 0.5) * 0.1); push(o, r, imp.set(nx * J, J * up, nz * J));
  }
  // ---- the tornado (storm.js): off the ground, out of sight, and a fence rocking on its posts (a = how far over)
  function wake(o, vx, vy, vz) { o.awake = o.blown = true; o.still = 0; o.v.set(vx, vy, vz); o.w.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12); }
  function take(o) { o.gone = true; o.awake = false; if (o.kind === 'can' && o.lid) { o.lid.on = null; o.lid.gone = true; draw(o.lid); } draw(o); }
  function sway(o, a) { if (o.awake || o.gone) return; o.swayed = a !== 0; a += o.lean || 0; o.q.setFromAxisAngle(t.set(0, 1, 0), o.sp.yaw); if (a) o.q.multiply(qi.setFromAxisAngle(t.set(1, 0, 0), a)); o.p.set(o.sp.x + Math.sin(o.sp.yaw) * Math.sin(a) * o.K.com, heightAt(o.sp.x, o.sp.z) + o.K.com * Math.cos(a), o.sp.z + Math.cos(o.sp.yaw) * Math.sin(a) * o.K.com); draw(o); }
  const calm = () => { for (const o of list) if (o.swayed) sway(o, 0); };
  // how far a point is from it (a fence panel is long, tall and thin)
  function gap(o, x, y, z) { let dx = x - o.p.x, dz = z - o.p.z; if (o.K.half) { t.set(1, 0, 0).applyQuaternion(o.q); const hf = o.K.half * (o.sp.sx || 1), s = Math.max(-hf, Math.min(hf, dx * t.x + dz * t.z)); dx -= t.x * s; dz -= t.z * s; } return Math.hypot(dx, dz, Math.max(0, Math.abs(y - o.p.y) - o.K.hy)); }
  function blast(x, y, z, R, power) { for (const o of list) { if (o.gone || Math.abs(o.p.x - x) > R + 2 || Math.abs(o.p.z - z) > R + 2) continue; const l = gap(o, x, y, z); if (l > R) continue; const f = 1 - l / R; if (o.K.hold && !o.awake && f < 0.25) continue; if (o.K.rider && o.on) continue; const dx = o.p.x - x, dz = o.p.z - z, h = Math.hypot(dx, dz) || 1; smash(o, dx / h, dz / h, power * (0.3 + 0.8 * f) * (0.8 + Math.random() * 0.4), 0.45 + 0.4 * f); } }
  // something going through at x, y, z: a shell takes it apart, a bullet needs a few goes at a fence
  function shot(x, y, z, rad, nx, nz, v, by, only) { for (const o of only ? [only] : list) { if (o.gone || o.flat || !only && (Math.abs(o.p.x - x) > 4 || Math.abs(o.p.z - z) > 4 || (o.K.rider && o.on) || gap(o, x, y, z) > o.K.r + rad)) continue; if (only && o.K.hold && !o.awake) { o.holes = (o.holes || 0) + 1; if (o.holes % 4) { if (o.kind === 'fence') trash.spill(x, heightAt(x, z), z, nx, nz, v * 0.7, 1, PLANKS, 0.5); on.sound?.(o.K.snd, 0.5, o.p.x, o.p.z); continue; } } smash(o, nx, nz, v * (only ? Math.min(1.2, 3 / Math.sqrt(o.K.m)) : 1), only ? 0.25 : 0.2); } }
  // the first of them on the line from P along N, or nothing
  function ray(P, N, far) {
    let best = null, at = far; for (const o of list) {
      if (o.gone || o.flat || (o.K.rider && o.on)) continue; const dx = o.p.x - P.x, dz = o.p.z - P.z, along = dx * N.x + dz * N.z; if (along < -2 || along > far + 2) continue; let s;
      if (o.K.half) { t.set(1, 0, 0).applyQuaternion(o.q); const mx = -t.z, mz = t.x, q = N.x * mx + N.z * mz; if (Math.abs(q) < 0.02) continue; s = (dx * mx + dz * mz) / q; if (s < 0.5 || s >= at) continue; if (Math.abs((P.x + N.x * s - o.p.x) * t.x + (P.z + N.z * s - o.p.z) * t.z) > o.K.half * (o.sp.sx || 1) || Math.abs(P.y + N.y * s - o.p.y) > o.K.hy) continue; }
      else { s = dx * N.x + (o.p.y - P.y) * N.y + dz * N.z; if (s < 0.5 || s >= at) continue; if (Math.hypot(P.x + N.x * s - o.p.x, P.z + N.z * s - o.p.z) > Math.max(o.K.r, o.K.ball || 0) + 0.06 || Math.abs(P.y + N.y * s - o.p.y) > o.K.hy + 0.05) continue; }
      at = s; best = o; }
    return best && { t: at, o: best };
  }
  // kinds with nothing near you are not drawn
  let turnN = 0; function cull(k, far) { if (turnN++ % 20) return; const best = {}; for (const o of list) { const q = Math.hypot(o.p.x - k.x, o.p.z - k.z); if (!(best[o.kind] < q)) best[o.kind] = q; } for (const [kind, m] of Object.entries(meshes)) m.visible = best[kind] < far; trash.cull(k, Math.min(55, far)); }
  let acc = 0, turnS = 0;
  function update(dt, k) {
    const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw);
    for (const o of list) { o.cool -= dt; kartHit(o, k, fx, fz); }
    acc = Math.min(acc + dt, 0.05); const h0 = 1 / 120;
    while (acc >= h0) {
      acc -= h0; turnS++; let h = h0;
      for (let i = 0; i < list.length; i++) { const o = list[i];
        if (!o.awake) continue; h = h0;
        // what a tornado has thrown (there may be two hundred of them): a quarter of the steps, four times as long, and nothing to bump into up there
        if (o.blown) { if ((turnS + i) % 4) continue; h = h0 * 4; if (o.p.y > heightAt(o.p.x, o.p.z) + 1.4) { o.v.y -= 12 * h; o.p.addScaledVector(o.v, h); const l = o.w.length(); if (l > 1e-4) { dq.setFromAxisAngle(t.copy(o.w).multiplyScalar(1 / l), l * h); o.q.premultiply(dq).normalize(); } o.still = 0; continue; } }
        o.v.y -= 12 * h; o.p.addScaledVector(o.v, h);
        const wl = o.w.length(); if (wl > 1e-4) { dq.setFromAxisAngle(t.copy(o.w).multiplyScalar(1 / wl), wl * h); o.q.premultiply(dq).normalize(); }
        const drag = o.K.ball ? 0.35 : o.kind === 'can' ? 1.5 : 0.5; if (o.kind === 'can' && o.p.y < heightAt(o.p.x, o.p.z) + 0.45) { o.v.x *= 1 - 0.75 * h; o.v.z *= 1 - 0.75 * h; } o.w.multiplyScalar(Math.exp(-drag * h)); o.v.multiplyScalar(Math.exp(-0.12 * h));
        const still = o.still;          // (lying on the ground is not being pushed)
        if (o.K.ball) ground(o, r.set(0, -o.K.ball, 0), h);
        else for (const p of o.K.pts) ground(o, r.set(p[0], p[1], p[2]).applyQuaternion(o.q), h);
        o.still = still;
        if (Math.abs(o.v.x) + Math.abs(o.v.z) > 0.3) for (const c of collide(o.p.x, o.p.z, Math.max(0.13, o.K.r), hits)) { o.p.x += c.nx * c.depth; o.p.z += c.nz * c.depth; const vn = o.v.x * c.nx + o.v.z * c.nz; if (vn < 0) { o.v.x -= 1.5 * vn * c.nx; o.v.z -= 1.5 * vn * c.nz; if (vn < -1.5 && o.cool <= 0) { o.cool = 0.15; on.sound?.(o.K.snd, Math.min(1, -vn / 9), o.p.x, o.p.z); } } }
        { const g = heightAt(o.p.x, o.p.z); if (o.p.y < g - 1.5) { o.p.y = g + o.K.com; o.v.y = Math.max(0, o.v.y); } }          // (through the floor: back onto it, wherever that is. The stadium's is 22 m down)
        if (o.v.lengthSq() < 0.012 && o.w.lengthSq() < 0.05) { o.still += h; if (o.still > 0.6) o.awake = o.blown = false; } else o.still = 0;
      }
      // they knock into each other
      for (const o of list) if (o.awake && !o.blown && o.v.lengthSq() > 0.5) for (const n of list) {
        if (n === o || n.gone || (n.K.rider && n.on) || n.flat || (n.K.brk && !n.awake)) continue; const dx = n.p.x - o.p.x, dz = n.p.z - o.p.z, R = o.K.r + n.K.r; if (dx * dx + dz * dz > R * R || Math.abs(n.p.y - o.p.y) > 0.7) continue;
        const d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d, rel = (o.v.x - n.v.x) * nx + (o.v.z - n.v.z) * nz; if (rel <= 0.1) continue;
        const J = 1.4 * rel / (1 / o.K.m + 1 / n.K.m); push(n, r.set(-nx * n.K.r, 0.05, -nz * n.K.r), imp.set(nx * J, J * 0.12, nz * J)); push(o, r.set(nx * o.K.r, 0, nz * o.K.r), imp.set(-nx * J, 0, -nz * J)); if (n.kind === 'can' && rel > 3) burst(n, nx, nz, rel * 0.8, false); on.sound?.(n.K.snd, Math.min(1, rel / 8), n.p.x, n.p.z);
      }
    }
    for (const o of list) if (o.kind === 'lid' && o.on && (o.on.awake || o.on.wasAwake)) { if (o.on.flat) { o.on = null; continue; } r.set(0, 0.305, 0).applyQuaternion(o.on.q); o.p.copy(o.on.p).add(r); o.q.copy(o.on.q); draw(o); }           // (a lid still on goes where its can goes)
    for (const o of list) if (o.awake || o.wasAwake) { draw(o); o.wasAwake = o.awake; }
    trash.update(dt, k);
    laundry.update(dt, k);
  }

  const laundry = buildLaundry(scene, on);
  restore();
  return { trash, blast, wake, take, sway, calm, tear: smash, shot, ray, cull, update, restore, tumble, hop, fling, pops, stand, visit(k) { const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw); for (const o of list) kartHit(o, k, fx, fz); }, list, laundry, down: () => list.filter((o) => t.set(0, 1, 0).applyQuaternion(o.q).y < 0.7).length };
}

// ---------------------------------------------------------------- the trash
// A fixed number of bits of each sort, used round and round: a new one takes the oldest one's place. They fly, bounce and
// tumble like the bigger things, with fewer corners, and lie where they stop until something moves them.
const T4 = (x, y, z) => [[x, -y, z], [-x, -y, -z], [-x, y, z], [x, y, -z]];
const BITS = {
  paper: { n: 34, m: 0.05, r: 0.07, hy: 0.07, pts: [[0.07, 0, 0], [-0.05, 0.05, 0.03], [0, -0.06, -0.05], [0.01, 0.04, -0.06], [-0.03, -0.05, 0.05]], i: [0.0002, 0.0002, 0.0002], e: 0.3, air: 1.5, snd: 'paper' },
  bag: { n: 13, m: 0.9, r: 0.2, hy: 0.16, pts: [[0.19, -0.1, 0], [-0.17, -0.11, 0.08], [0, -0.13, -0.18], [0.05, 0.17, 0.05], [-0.12, 0.08, -0.12], [0.1, 0.02, 0.18]], i: [0.02, 0.02, 0.02], e: 0.12, air: 0.35, snd: 'paper' },
  tin: { n: 22, m: 0.06, r: 0.05, hy: 0.075, pts: [...ring(0.038, -0.072, 4), ...ring(0.038, 0.072, 4)], i: [0.00018, 0.0001, 0.00018], e: 0.42, air: 0.35, snd: 'tin' },
  bottle: { n: 15, m: 0.35, r: 0.06, hy: 0.14, pts: [...ring(0.045, -0.12, 4), [0.018, 0.16, 0], [-0.018, 0.16, 0], [0, 0.03, 0.045], [0, 0.03, -0.045]], i: [0.0035, 0.0006, 0.0035], e: 0.38, air: 0.15, snd: 'glass' },
  peel: { n: 8, m: 0.08, r: 0.09, hy: 0.04, pts: [[0.12, -0.03, 0], [-0.06, -0.03, 0.1], [-0.06, -0.03, -0.1], [0, 0.05, 0]], i: [0.0005, 0.0008, 0.0005], e: 0.08, air: 0.5, snd: 'paper' },
  pizza: { n: 9, m: 0.25, r: 0.2, hy: 0.03, pts: T4(0.2, 0.025, 0.2), i: [0.004, 0.008, 0.004], e: 0.15, air: 0.7, snd: 'paper' },
  letter: { n: 34, m: 0.03, r: 0.12, hy: 0.02, pts: T4(0.11, 0.004, 0.065), i: [0.0002, 0.0004, 0.0002], e: 0.05, air: 2.6, flat: true, snd: 'paper' },
  flyer: { n: 18, m: 0.03, r: 0.13, hy: 0.02, pts: T4(0.1, 0.006, 0.13), i: [0.0002, 0.0004, 0.0002], e: 0.05, air: 2.9, flat: true, snd: 'paper' },
  magazine: { n: 6, m: 0.2, r: 0.13, hy: 0.02, pts: T4(0.1, 0.012, 0.135), i: [0.001, 0.002, 0.001], e: 0.08, air: 1.1, flat: true, snd: 'paper' },
  parcel: { n: 5, m: 0.5, r: 0.12, hy: 0.07, pts: [...T4(0.12, 0.065, 0.09), ...T4(-0.12, 0.065, 0.09).map(([x, y, z]) => [x, -y, z])], i: [0.003, 0.004, 0.003], e: 0.2, air: 0.2, snd: 'paper' },
  plank: { n: 56, m: 0.9, r: 0.1, hy: 0.4, pts: [[0.07, -0.42, 0.015], [-0.07, -0.42, -0.015], [0.07, 0.42, -0.015], [-0.07, 0.42, 0.015], [0, 0, 0.02]], i: [0.06, 0.012, 0.06], e: 0.25, air: 0.2, snd: 'wood' },
  shoe: { n: 8, m: 0.4, r: 0.11, hy: 0.06, pts: [[0.045, -0.05, 0.14], [-0.045, -0.05, 0.14], [0.04, -0.05, -0.13], [-0.04, -0.05, -0.13], [0, 0.08, -0.1], [0, 0.02, 0.1]], i: [0.004, 0.004, 0.002], e: 0.2, air: 0.15, snd: 'paper' },
};
// the mail: envelopes, flyers in loud colours, a magazine or two, now and then a small parcel. Paper planes about on the way down
const POST = [...'eeeeeeeeeeee'].map(() => 'letter').concat([...'ffffff'].map(() => 'flyer'), ['magazine', 'magazine', 'parcel']);
const MIX = [...'pppppppppp'].map(() => 'paper').concat(['bag', 'bag', 'bag', 'tin', 'tin', 'tin', 'tin', 'tin', 'tin', 'bottle', 'bottle', 'bottle', 'bottle', 'peel', 'peel', 'pizza', 'pizza', 'shoe', 'shoe']);
const PLANKS = ['plank'];
function bitShape(kind) {
  const P = new Parts(), lumpy = (r, det, col, k, sy = 1) => { const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.sin(p.getX(i) * 91 + p.getY(i) * 57 + p.getZ(i) * 73) * 43758.5, q = 1 - k * (h - Math.floor(h)); p.setXYZ(i, p.getX(i) * q, p.getY(i) * q * sy, p.getZ(i) * q); } g.computeVertexNormals(); P.add(g, col, null); };
  if (kind === 'plank') { P.box(0.15, 0.7, 0.034, '#947a5e', [0, 0.03, 0]); P.box(0.05, 0.16, 0.03, '#a98d6e', [-0.045, -0.38, 0, 0, 0, 0.1]); P.box(0.06, 0.1, 0.03, '#a98d6e', [0.03, -0.35, 0, 0, 0, -0.12]); P.box(0.07, 0.12, 0.03, '#a98d6e', [0.03, 0.42, 0, 0, 0, 0.1]); }
  else if (kind === 'letter') { P.box(0.22, 0.006, 0.13, '#f6f1e4', [0, 0, 0]); for (const s of [-1, 1]) { P.box(0.028, 0.0015, 0.032, '#c93a2c', [0.09, s * 0.004, -0.042]); for (let k = 0; k < 3; k++) P.box(0.08 - k * 0.014, 0.0015, 0.007, '#4a4d57', [-0.005, s * 0.004, 0.0 + k * 0.018]); P.box(0.05, 0.0015, 0.006, '#7d808a', [-0.075, s * 0.004, -0.05]); } }
  else if (kind === 'flyer') { P.box(0.2, 0.004, 0.27, '#ffffff', [0, 0, 0]); for (const s of [-1, 1]) { P.box(0.17, 0.001, 0.055, '#2a1c14', [0, s * 0.003, -0.085]); P.box(0.15, 0.001, 0.09, '#fff6d8', [0, s * 0.003, 0.0]); P.box(0.17, 0.001, 0.02, '#2a1c14', [0, s * 0.003, 0.095]); } }
  else if (kind === 'magazine') { P.box(0.2, 0.022, 0.27, '#f3efe6', [0, 0, 0]); P.box(0.204, 0.003, 0.274, '#2f63b8', [0, 0.012, 0]); P.box(0.204, 0.003, 0.274, '#c23b56', [0, -0.012, 0]); P.box(0.17, 0.001, 0.05, '#ffd23a', [0, 0.0145, -0.095]); P.box(0.12, 0.001, 0.12, '#f0c9a4', [0.01, 0.0145, 0.03]); }
  else if (kind === 'parcel') { P.box(0.24, 0.13, 0.18, '#b98d5b', [0, 0, 0]); P.box(0.245, 0.133, 0.028, '#dcc08e', [0, 0, 0]); P.box(0.08, 0.002, 0.05, '#f6f1e4', [0.06, 0.0665, 0.045]); }
  else if (kind === 'paper') lumpy(0.078, 0, '#f3efe2', 0.42); else if (kind === 'bag') { lumpy(0.2, 1, '#26282b', 0.24, 0.85); P.add(new THREE.ConeGeometry(0.05, 0.1, 5), '#1b1c1f', place(0.02, 0.17, 0.02, Math.PI, 0, 0)); }
  else if (kind === 'tin') { P.cyl(0.035, 0.035, 0.125, '#ffffff', [0, 0, 0], 8); for (const s of [-1, 1]) P.cyl(s > 0 ? 0.026 : 0.035, s > 0 ? 0.035 : 0.026, 0.012, '#c9cdd0', [0, s * 0.068, 0], 8); }
  else if (kind === 'bottle') { P.cyl(0.043, 0.043, 0.16, '#5c2e18', [0, -0.045, 0], 8); P.cyl(0.016, 0.042, 0.075, '#5c2e18', [0, 0.072, 0], 8); P.cyl(0.017, 0.016, 0.055, '#6d3a20', [0, 0.135, 0], 8); P.cyl(0.0445, 0.0445, 0.065, '#d3302a', [0, -0.05, 0], 8); P.cyl(0.0448, 0.0448, 0.014, '#f3ead6', [0, -0.05, 0], 8); }
  else if (kind === 'peel') { for (let k = 0; k < 4; k++) { const a = k * 1.571; P.tube([[0, 0.045, 0], [Math.cos(a) * 0.055, 0.035, Math.sin(a) * 0.055], [Math.cos(a) * 0.115, -0.024, Math.sin(a) * 0.115]], 0.017, k % 2 ? '#e9c437' : '#f0d560', false, 4, 4); } P.cyl(0.008, 0.012, 0.04, '#7a5f22', [0, 0.07, 0], 5); }
  else if (kind === 'pizza') { P.box(0.4, 0.035, 0.4, '#d9c39a', [0, 0, 0]); P.box(0.36, 0.004, 0.36, '#efe4cc', [0, 0.02, 0]); P.cyl(0.13, 0.13, 0.004, '#c8322a', [0, 0.0235, 0], 12); P.cyl(0.095, 0.095, 0.004, '#f0c04a', [0, 0.0255, 0], 12); P.box(0.4, 0.4, 0.012, '#cfb78b', [0, 0.17, -0.24, -0.45, 0, 0]); }
  else { P.box(0.085, 0.03, 0.28, '#e9e4d8', [0, -0.045, 0]); P.box(0.078, 0.05, 0.13, '#8a4a2c', [0, -0.008, 0.065]); P.box(0.078, 0.105, 0.12, '#7d4127', [0, 0.02, -0.075]); P.box(0.05, 0.012, 0.09, '#f1ece0', [0, 0.02, 0.045, 0.3, 0, 0]); P.box(0.06, 0.01, 0.09, '#2b1a12', [0, 0.073, -0.075]); }
  return P.bake();
}
function buildTrash(scene, on, { push, ground }) {
  const share = on.phone ? 0.55 : 1, mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), NONE = new THREE.Matrix4().makeScale(0, 0, 0), C = new THREE.Color(), t = new THREE.Vector3(), dq = new THREE.Quaternion(), r = new THREE.Vector3(), hits = [], all = [], meshes = {}, next = {};
  for (const [kind, K] of Object.entries(BITS)) { const n = Math.max(3, Math.round(K.n * share)), im = new THREE.InstancedMesh(bitShape(kind), mat, n); im.castShadow = !on.phone; im.frustumCulled = false; im.visible = false; scene.add(im); meshes[kind] = im; next[kind] = 0; for (let i = 0; i < n; i++) { im.setMatrixAt(i, NONE); if (kind === 'tin') im.setColorAt(i, C.set(['#d3302a', '#7ec322', '#e8a11c', '#3a6fc0'][i % 4])); if (kind === 'flyer') im.setColorAt(i, C.set(['#ffd23a', '#ff8f3f', '#7fd0ee', '#f58fb4', '#b6e06a'][i % 5])); if (kind === 'paper') im.setColorAt(i, C.set(['#ffffff', '#f2e9cf', '#e4e6e8', '#f7d9a0'][i % 4])); all.push({ kind, K, i, p: new THREE.Vector3(), q: new THREE.Quaternion(), v: new THREE.Vector3(), w: new THREE.Vector3(), live: false, awake: false, still: 0, cool: 0 }); } }
  const of = {}; for (const b of all) (of[b.kind] ||= []).push(b);
  const draw = (b) => { meshes[b.kind].setMatrixAt(b.i, M.compose(b.p, b.q, ONE)); meshes[b.kind].instanceMatrix.needsUpdate = true; };
  function spill(x, y, z, dx, dz, v, n, mix = MIX, up = 0) {
    n = Math.min(Math.round(26 * share), Math.round(n * (on.phone ? 0.7 : 1)));
    for (let k = 0; k < n; k++) {
      const kind = mix[(Math.random() * mix.length) | 0], l = of[kind], b = l[next[kind]]; next[kind] = (next[kind] + 1) % l.length; meshes[kind].visible = true;
      const a = (Math.random() - 0.5) * 2.1, c = Math.cos(a), s = Math.sin(a), q = v * (0.25 + Math.random() * 0.75) * (b.K.m > 0.5 ? 0.75 : 1); b.live = b.awake = true; b.still = 0; b.cool = 0.15 + Math.random() * 0.3;
      b.p.set(x + (Math.random() - 0.5) * 0.34, y + 0.3 + up + Math.random() * 0.5, z + (Math.random() - 0.5) * 0.34); b.q.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      b.v.set((dx * c - dz * s) * q, 1.6 + Math.random() * 3 + v * 0.24 * Math.random() + (b.K.flat ? 1.2 + Math.random() * 3.4 : 0), (dx * s + dz * c) * q); b.w.set((Math.random() - 0.5) * 24, (Math.random() - 0.5) * 24, (Math.random() - 0.5) * 24);
    }
  }
  function clear() { for (const b of all) { b.live = b.awake = false; meshes[b.kind].setMatrixAt(b.i, NONE); } for (const m of Object.values(meshes)) { m.instanceMatrix.needsUpdate = true; m.visible = false; } }
  let acc = 0, quiet = 0;
  function update(dt, k) {
    acc = Math.min(acc + dt, 0.05); quiet -= dt; const h = 1 / 60, fx = Math.sin(k.yaw), fz = Math.cos(k.yaw);
    // the kart ploughs through what is lying about
    if (k.speed > 1) for (const b of all) { if (!b.live) continue; const x = b.p.x - k.x, z = b.p.z - k.z; if (x > 1.4 || x < -1.4 || z > 1.4 || z < -1.4 || b.p.y > k.y + 0.9 || b.p.y < k.y - 0.4) continue; const f = x * fx + z * fz, s = -x * fz + z * fx; if (Math.abs(f) > 0.9 + b.K.r || Math.abs(s) > 0.64 + b.K.r) continue; const rel = (k.vx - b.v.x) * fx + (k.vz - b.v.z) * fz; if (rel < 0.8) continue; const side = (s < 0 ? -1 : 1) * (0.25 + Math.random() * 0.4); b.awake = true; b.still = 0; b.v.set(b.v.x + (fx + -fz * side) * rel * (0.55 + Math.random() * 0.5), 0.7 + Math.random() * rel * 0.24, b.v.z + (fz + fx * side) * rel * (0.55 + Math.random() * 0.5)); b.w.set((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20); if (quiet <= 0) { quiet = 0.07; on.sound?.(b.K.snd, Math.min(1, 0.4 + rel / 14), b.p.x, b.p.z); } }
    while (acc >= h) { acc -= h; for (const b of all) {
      if (!b.awake) continue; b.cool -= h; b.v.y -= 12 * h; const g = Math.exp(-b.K.air * h);
      // a flat sheet falls the way paper does: slowly, sliding about on the air, turning over
      if (b.K.flat && b.v.y < 0.5) { t.set(0, 1, 0).applyQuaternion(b.q); const face = Math.abs(t.y), hold = Math.exp(-(1.5 + 5.5 * face) * (b.K.m > 0.1 ? 0.35 : 1) * h); b.v.y *= hold; b.v.x += t.x * t.y * 9 * h; b.v.z += t.z * t.y * 9 * h; b.w.x += (Math.random() - 0.5) * 26 * h; b.w.z += (Math.random() - 0.5) * 26 * h; }
      b.v.multiplyScalar(g); b.p.addScaledVector(b.v, h); const w = b.w.length(); if (w > 1e-3) { dq.setFromAxisAngle(t.copy(b.w).multiplyScalar(1 / w), w * h); b.q.premultiply(dq).normalize(); } b.w.multiplyScalar(Math.exp(-1.1 * h));
      if (b.p.y < heightAt(b.p.x, b.p.z) + 0.32) { const s = Math.exp(-(b.v.y * b.v.y < 1 ? 5.5 : 1) * h); b.w.multiplyScalar(s); b.v.x *= Math.sqrt(s); b.v.z *= Math.sqrt(s); for (const c of b.K.pts) ground(b, r.set(c[0], c[1], c[2]).applyQuaternion(b.q), h); if (Math.abs(b.v.x) + Math.abs(b.v.z) > 1) for (const c of collide(b.p.x, b.p.z, 0.08, hits)) { b.p.x += c.nx * c.depth; b.p.z += c.nz * c.depth; const n = b.v.x * c.nx + b.v.z * c.nz; if (n < 0) { b.v.x -= 1.4 * n * c.nx; b.v.z -= 1.4 * n * c.nz; } } }
      if (b.v.lengthSq() < 0.12 && b.w.lengthSq() < 5) { b.still += h; if (b.still > 0.35) { b.awake = false; b.v.set(0, 0, 0); b.w.set(0, 0, 0); } } else { b.still = Math.max(0, b.still - h * 0.5); }
      // (near the ground and slow: it has landed, whatever its corners say)
      const low = b.p.y < heightAt(b.p.x, b.p.z) + 0.3; if (low && b.v.x * b.v.x + b.v.z * b.v.z < 0.35) { const wl = b.w.length(); if (wl > 5) b.w.multiplyScalar(5 / wl); b.rest = (b.rest || 0) + h; if (b.rest > 0.7) { b.awake = false; b.rest = 0; b.v.set(0, 0, 0); b.w.set(0, 0, 0); } } else b.rest = 0;
      draw(b);
    } }
  }
  return { spill, update, clear, all, count: () => all.filter((b) => b.live).length, cull(k, far) { for (const [kind, m] of Object.entries(meshes)) m.visible = of[kind].some((b) => b.live && Math.hypot(b.p.x - k.x, b.p.z - k.z) < far); } };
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
        if (it.state === 'line') { if (k.y < 0.7 && Math.abs(k.z + fz * 0.2 - zL) < 0.6 && Math.abs(k.x + fx * 0.2 - it.x) < 0.75 && k.speed > 1.2) { it.state = 'kart'; it.t = 0; it.anchor = caught % ANCHOR.length; it.len = 7 + Math.random() * 5; caught++; on.cloth?.(it); } }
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
