// Go-kart test: TIERS OF JOY. A five-tier wedding cake on a stand on the back of a monster truck. Every tier sits on the one under it and is held there by
// frosting: brake, turn, hit something or stand on a hill and it slides; drive the other way and it comes back; too far and it is on the road. Here: the
// bakery, the two weddings that have been waiting, the cake itself, and whoever eats what is left. (jobs.js runs it; the numbers are in config/kart-gigs.json)
import * as THREE from 'three';
import { soak } from './soak.js';
import { Parts, canvasTex, place } from './mesh.js';
import { words as write } from './groundsview.js';
import { BAKERY, WEDDINGS } from './jobplan.js';
import { softer } from './weather.js';
import { Z2, wide } from './streets.js';
import { buildFolk } from './folk.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, rnd = (k = 1) => (R() * 2 - 1) * k, ease = (r, dt) => 1 - Math.exp(-r * dt);
const RAD = [0.66, 0.54, 0.43, 0.33, 0.24], HIGH = [0.37, 0.35, 0.33, 0.31, 0.29], HOLD = [1.32, 1.2, 1.1, 1.03, 0.97], PINK = '#f08fb4', CREAM = '#fdf6e8', MINT = '#a9dcc6';
// where the stand is bolted on, on each truck (its own directions: up, and back)
const DECK = { flip: [2.42, -1.62], truck: [2.32, -3.3], shaken: [2.32, -3.3] };

// one tier: feet at 0
function tier(P, i, y = 0) {
  const r = RAD[i], h = HIGH[i], n = Math.round(r * 34); P.cyl(r, r, h - 0.02, CREAM, [0, y + h / 2, 0], 30).cyl(r * 0.97, r, 0.025, '#fffdf6', [0, y + h - 0.005, 0], 30);
  for (let k = 0; k < n; k++) { const a = k / n * 6.2832; P.ball(0.042, k % 2 ? '#fffdf6' : PINK, [Math.sin(a) * r, y + 0.03, Math.cos(a) * r], 0).ball(0.032, '#fffdf6', [Math.sin(a) * (r - 0.02), y + h - 0.005, Math.cos(a) * (r - 0.02)], 0); }
  const m = Math.max(5, Math.round(r * 14)); for (let k = 0; k < m; k++) for (let q = 0; q < 5; q++) { const a = (k + (q + 0.5) / 5) / m * 6.2832, s = Math.sin((q + 0.5) / 5 * Math.PI); P.ball(0.022, i % 2 ? MINT : PINK, [Math.sin(a) * (r + 0.006), y + h * 0.78 - s * h * 0.3, Math.cos(a) * (r + 0.006)], 0); }
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + i * 1.3; P.ball(0.05, '#e4557f', [Math.sin(a) * (r - 0.07), y + h + 0.025, Math.cos(a) * (r - 0.07)], 0).ball(0.034, '#f7b3c8', [Math.sin(a) * (r - 0.07), y + h + 0.06, Math.cos(a) * (r - 0.07)], 0).ball(0.026, '#5e9a4a', [Math.sin(a + 0.16 / r) * (r - 0.08), y + h + 0.015, Math.cos(a + 0.16 / r) * (r - 0.08)], 0); }
}
function couple(P) { P.cyl(0.13, 0.13, 0.02, '#fff', [0, 0.01, 0], 14).cyl(0.02, 0.075, 0.17, '#ffffff', [0.055, 0.1, 0], 10).ball(0.032, '#f0c6a0', [0.055, 0.21, 0], 1).ball(0.034, '#7a4a1e', [0.055, 0.222, -0.012], 0).cyl(0.032, 0.03, 0.17, '#17171c', [-0.05, 0.1, 0], 8).ball(0.032, '#f0c6a0', [-0.05, 0.215, 0], 1).cyl(0.03, 0.03, 0.05, '#17171c', [-0.05, 0.258, 0], 8).cyl(0.046, 0.046, 0.008, '#17171c', [-0.05, 0.236, 0], 10); for (let k = 0; k < 9; k++) { const a = k / 8 * Math.PI; P.ball(0.018, k % 2 ? PINK : '#ffffff', [Math.cos(a) * 0.12, 0.04 + Math.sin(a) * 0.3, -0.04], 0); } }

export function buildCake(kit) {
  const { scene, T, W, d, fx, snd, mat, phone, breaks, J } = kit, root = new THREE.Group(), H = (x, z) => W.lieOf(x, z), hits = []; scene.add(root); const lam = (map, o = {}) => new THREE.MeshLambertMaterial({ map, ...o }), shade = (m) => { m.castShadow = !phone; m.receiveShadow = true; return m; };

  // ---------------------------------------------------------------- the bakery: the building is one of the houses. The rest stands round it
  { const { house: h, pad, sign, pick } = BAKERY, y = H(pick.x, pick.z), g = new THREE.Group(); g.position.y = y; root.add(g); const P = new Parts();
    const tar = canvasTex(512, 256, (c, w, q) => { c.fillStyle = '#6a676b'; c.fillRect(0, 0, w, q); for (let i = 0; i < 5000; i++) { c.fillStyle = ['#5d5a5e', '#77747a', '#838087'][i % 3]; c.fillRect(R() * w, R() * q, 2, 2); } const X = (x) => (x - pad.x0) / (pad.x1 - pad.x0) * w, Z = (z) => (z - pad.z0) / (pad.z1 - pad.z0) * q; c.strokeStyle = 'rgba(255,214,228,.85)'; c.lineWidth = 5; c.strokeRect(X(pick.x - 2.4), Z(pick.z - 3.8), X(pick.x + 2.4) - X(pick.x - 2.4), Z(pick.z + 4.6) - Z(pick.z - 3.8)); c.save(); c.translate(X(pick.x), Z(pick.z + 0.6)); write(c, 'CAKE', 0, -16, 36, 'rgba(255,214,228,.85)'); write(c, 'LOADING. BREATHE.', 0, 16, 17, 'rgba(255,214,228,.85)'); c.restore(); for (let i = 0; i < 5; i++) { const x = R() * w, z = R() * q; c.fillStyle = 'rgba(255,250,240,.5)'; c.beginPath(); c.ellipse(x, z, 9 + R() * 12, 6 + R() * 6, R() * 3, 0, 7); c.fill(); } });
    const lotG = new THREE.PlaneGeometry(pad.x1 - pad.x0, pad.z1 - pad.z0, 22, 1).rotateX(-Math.PI / 2), px = (pad.x0 + pad.x1) / 2, pz = (pad.z0 + pad.z1) / 2; { const A = lotG.attributes.position; for (let i = 0; i < A.count; i++) if (A.getZ(i) > 0) { A.setZ(i, Z2 - wide(A.getX(i) + px) - pz); A.setY(i, 0.02); } }          // (its front edge is the edge of the street)
    const lot = new THREE.Mesh(lotG, soak(lam(tar, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }))); lot.position.set((pad.x0 + pad.x1) / 2, 0.03, (pad.z0 + pad.z1) / 2); lot.receiveShadow = true; g.add(lot);
    // a scalloped awning, pink and white, over the front
    const n = 17, aw = (h.x1 - h.x0 - 0.6) / n; for (let k = 0; k < n; k++) { const x = h.x0 + 0.3 + (k + 0.5) * aw, c = k % 2 ? '#ffffff' : PINK; P.box(aw, 0.05, 1.35, c, [x, 2.62, h.z1 + 0.68, 0.36, 0, 0]).cyl(aw / 2, aw / 2, 0.05, c, [x, 2.36, h.z1 + 1.31, Math.PI / 2, 0, 0], 10); }
    // the two cakes in the window that have been there since it opened, and the tubs of flowers
    for (const x of h.windows) { P.box(1.5, 0.06, 0.4, '#8a5a3a', [x, 0.86, h.z1 + 0.22]); for (const [i, u] of [[2, 0], [3, 0.33], [4, 0.64]]) P.cyl(RAD[i] * 0.55, RAD[i] * 0.55, 0.2, i % 2 ? PINK : CREAM, [x, 1.0 + u * 0.62, h.z1 + 0.25], 14); }
    for (const x of [h.x0 + 0.7, h.x1 - 0.7]) { P.cyl(0.4, 0.32, 0.55, '#b5653a', [x, 0.28, h.z1 + 1.9], 12); for (let k = 0; k < 10; k++) P.ball(0.13, k % 3 ? '#4f8a3a' : ['#e4557f', '#ffd23a', '#ffffff'][k % 3], [x + rnd(0.3), 0.6 + R() * 0.25, h.z1 + 1.9 + rnd(0.3)], 0); }
    g.add(shade(P.mesh(mat)));
    // over the door, and by the road: a cake on a pole
    const board = canvasTex(1024, 220, (c, w, q) => { c.fillStyle = '#7c2f4e'; c.fillRect(0, 0, w, q); c.strokeStyle = '#ffe3ec'; c.lineWidth = 9; c.strokeRect(12, 12, w - 24, q - 24); write(c, 'TIERS OF JOY', w / 2, 92, 104, '#ffe3ec', { font: 'Georgia, "Times New Roman", serif' }); write(c, 'WEDDINGS. BIRTHDAYS. REGRETS.', w / 2, 172, 42, '#f7a9c4'); }), s = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.6, 0.12), [0, 0, 0, 0, 1, 1].map((v) => (v ? lam(board) : new THREE.MeshLambertMaterial({ color: '#5b2239' })))); s.position.set((h.x0 + h.x1) / 2, h.H + 1.0, h.z1 + 0.46); g.add(shade(s));
    const pole = new Parts(); pole.cyl(0.11, 0.13, 5, '#f4ead2', [0, 2.5, 0], 10); { const Q = new Parts(); let up = 0; for (let i = 0; i < 4; i++) { tier(Q, i, up); up += HIGH[i]; } for (const it of Q.list) { it.m.premultiply(place(0, 5, 0, 0, 0, 0, 1.75)); pole.list.push(it); } } const m = shade(pole.mesh(mat)); m.position.set(sign.x, 0, sign.z); g.add(m); breaks.thing({ x: sign.x, z: sign.z, r: 0.5, t: 'front', mesh: m, half: [0.8, 3.6, 0.8], need: [6, 1.5], slow: [0.8, 0.98], c: W.circleCollider(sign.x, sign.z, 0.2, 'wood', y + 4) });
  }

  // ---------------------------------------------------------------- the weddings. They have been waiting for a while
  const guests = []; const sites = WEDDINGS.map((w) => {
    const g = new THREE.Group(), y = (x, z) => H(x, z), S = { ...w, g, y: H(w.x, w.z), chairs: [], got: [], glad: 0 }; root.add(g); const things = [], add = (P, x, z, yaw, half, o) => { const m = shade(P.mesh(mat)); m.position.set(x, y(x, z), z); m.rotation.y = yaw; g.add(m); const t = breaks.thing({ x, z, r: Math.max(half[0], half[2]), t: 'front', mesh: m, half, need: [1.5, 0.4], slow: [0.96, 0.995], ...o }); things.push(t); return t; };
    // the table: long, with a cloth to the ground, plates and glasses, and room in the middle
    { const P = new Parts(); P.box(6.6, 0.06, 1.25, '#ffffff', [0, 0.92, 0]).box(6.64, 0.7, 0.03, '#f6f1ea', [0, 0.58, 0.62]).box(6.64, 0.7, 0.03, '#f6f1ea', [0, 0.58, -0.62]).box(0.03, 0.7, 1.25, '#f0eae2', [3.31, 0.58, 0]).box(0.03, 0.7, 1.25, '#f0eae2', [-3.31, 0.58, 0]); for (let k = 0; k < 14; k++) for (const s of [-1, 1]) P.ball(0.05, PINK, [-3.2 + k * 0.49, 0.9 - 0.05 * Math.sin(k * 1.57), s * 0.64], 0); for (const x of [-2.9, -2.35, -1.8, -1.25, 1.25, 1.8, 2.35, 2.9]) { P.cyl(0.15, 0.15, 0.015, '#dfe5ea', [x, 0.958, 0.25], 14).cyl(0.035, 0.012, 0.13, '#e9f2f5', [x + 0.17, 1.06, 0.05], 7).cyl(0.03, 0.03, 0.01, '#e9f2f5', [x + 0.17, 0.955, 0.05], 7); } for (const x of [-2.6, 2.6]) { P.cyl(0.07, 0.05, 0.2, '#b9d3dc', [x, 1.05, -0.25], 8); for (let k = 0; k < 9; k++) P.ball(0.07, ['#e4557f', '#ffffff', '#5e9a4a'][k % 3], [x + rnd(0.13), 1.2 + R() * 0.12, -0.25 + rnd(0.13)], 0); }
      S.table = add(P, w.x, w.z + w.s * 0.7, 0, [3.3, 0.5, 0.65], { need: [2.4, 1.7], slow: [0.8, 0.96], on: () => broke(S, 'table') }); S.table.c = W.boxCollider(w.x, w.z + w.s * 0.7, 3.3, 0.6, 0, 'wood', S.y + 1); S.table.c.g = S.table; }
    // the chairs, two together, on both sides of the aisle
    for (let r = 0; r < w.rows; r++) for (const s of [-1, 1]) for (let q = 0; q < 2; q++) { const P = new Parts(), x = w.x + s * (1.7 + q * 1.35), z = w.z + w.s * (6.2 + r * 1.75); for (const u of [-0.3, 0.3]) { P.box(0.44, 0.05, 0.44, '#ffffff', [u, 0.46, 0]).box(0.44, 0.07, 0.04, '#ffffff', [u, 0.9, -0.21]).box(0.44, 0.05, 0.03, '#f3f1ec', [u, 0.72, -0.2]); for (const a of [-0.19, 0.19]) P.box(0.04, 0.92, 0.04, '#ffffff', [u + a, 0.46, -0.2]).box(0.04, 0.46, 0.04, '#ffffff', [u + a, 0.23, 0.2]); } if (!r) for (let k = 0; k < 4; k++) P.ball(0.06, PINK, [(s > 0 ? -0.55 : 0.55) + rnd(0.05), 0.86 + rnd(0.07), -0.2], 0); S.chairs.push(add(P, x, z, w.s > 0 ? 0 : Math.PI, [0.6, 0.45, 0.3], { on: () => broke(S, 'chair', x, z) })); }
    // (they sit with their backs to you, looking at the arch)
    for (let k = 0; k < (phone ? 7 : 11); k++) { const r = k % w.rows, s = k % 2 ? 1 : -1, q = (k >> 1) % 2; guests.push({ x: w.x + s * (1.7 + q * 1.35) + (k % 3 ? 0.3 : -0.3), z: w.z + w.s * (6.2 + r * 1.75), yaw: w.s > 0 ? 0 : Math.PI, sit: true, S }); }
    guests.push({ x: w.x + 2.0, z: w.z + w.s * 2.3, yaw: Math.PI, gown: true, S, own: true }, { x: w.x - 2.0, z: w.z + w.s * 2.3, yaw: Math.PI, color: '#1c1c22', S, own: true }, { x: w.x, z: w.z + w.s * (w.far - 1.6), yaw: Math.PI, color: '#4a4a52', S });
    // the arch, all flowers
    { const P = new Parts(), z = w.z + w.s * w.far, pts = []; for (let k = 0; k <= 22; k++) { const a = k / 22 * Math.PI; pts.push([Math.cos(a) * 1.5, k === 0 || k === 22 ? 0 : 1.35 + Math.sin(a) * 1.45, 0]); } P.tube(pts, 0.055, '#ffffff', false, 40, 6); pts.forEach((p, k) => { for (let q = 0; q < 4; q++) P.ball(0.1 + R() * 0.09, ['#e4557f', '#ffffff', '#5e9a4a', '#f7b3c8', '#4f8a3a'][(k + q) % 5], [p[0] + rnd(0.12), p[1] + rnd(0.12) + (k === 0 || k === 22 ? 0.4 : 0), rnd(0.12)], 0); }); S.arch = add(P, w.x, z, 0, [1.6, 1.4, 0.2], { r: 1.5, need: [2.5, 0.6], on: () => broke(S, 'arch') }); }
    { const P = new Parts(); for (let k = 0; k < 9; k++) P.box(1.5, 0.012, 1.36, k % 2 ? '#f3ede4' : '#fbf7f0', [w.x, y(w.x, w.z + w.s * (5 + k * 1.35)) + 0.03, w.z + w.s * (5 + k * 1.35)]); g.add(P.mesh(mat, { cast: false })); }
    // on the way in: which wedding, and which way round
    { const map = canvasTex(256, 320, (c, a, b) => { c.fillStyle = '#fffaf2'; c.fillRect(0, 0, a, b); c.strokeStyle = PINK; c.lineWidth = 8; c.strokeRect(10, 10, a - 20, b - 20); const F = { font: '"Segoe Print", "Bradley Hand", Georgia, serif' }; write(c, 'WEDDING', a / 2, 62, 46, '#7c2f4e', F); write(c, 'CAKE:', a / 2, 130, 38, '#17130c', F); write(c, 'BACK UP TO', a / 2, 180, 32, '#17130c', F); write(c, 'THE TABLE', a / 2, 218, 32, '#17130c', F); write(c, '(gently)', a / 2, 272, 34, '#c4261d', F); }), m = new THREE.Group(), b = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), lam(map, { side: THREE.DoubleSide })), P = new Parts(); P.box(0.06, 1.5, 0.06, '#c9a877', [-0.42, 0.7, -0.05]).box(0.06, 1.5, 0.06, '#c9a877', [0.42, 0.7, -0.05]); b.position.y = 1.0; b.rotation.y = Math.PI; m.add(b, P.mesh(mat)); const x = w.x + 5.4, z = w.z - w.s * 5; m.position.set(x, y(x, z), z); g.add(m); breaks.thing({ x, z, r: 0.5, t: 'front', mesh: m, half: [0.5, 0.6, 0.05], need: [1.5, 0.4], slow: [0.97, 1] }); }
    // where the cake ends up
    S.stand = new THREE.Group(); S.stand.position.set(w.x, S.y + 0.95, w.z + w.s * 0.7); g.add(S.stand); S.things = things; return S;
  });
  const folk = buildFolk(scene, guests, { phone, ground: (x, z) => W.heightAt(x, z), d });
  function broke(S, what, x, z) {
    const o = J.o, mine = o?.k.job === 'cake' && o.site === S && o.phase === 'job' && !o.over, D = o?.k.damage || {}; if (what === 'chair') for (const q of folk.list) if (q.S === S && Math.hypot(q.x - x, q.z - z) < 1.6) folk.scare(q);
    if (!mine) return; if (what === 'chair') { o.chairs++; kit.bill('chairs', D.chair, 'THAT WAS A CHAIR. SOMEBODY WAS IN IT'); } else if (what === 'table') { o.spoilt = true; kit.bill('table', D.table, 'THAT WAS THE TABLE'); } else { o.spoilt = true; kit.bill('arch', D.arch, 'THAT WAS THE ARCH. IT WAS HER GRANDMOTHER’S'); }
  }

  // ---------------------------------------------------------------- the cake on the truck
  const deck = new THREE.Group(), stand = (() => { const P = new Parts(); P.cyl(0.8, 0.8, 0.06, '#c9ced3', [0, -0.03, 0], 26).cyl(0.74, 0.74, 0.02, '#eef1f3', [0, 0.005, 0], 26); for (let k = 0; k < 20; k++) { const a = k / 20 * 6.2832; P.ball(0.035, k % 2 ? PINK : '#ffffff', [Math.sin(a) * 0.8, -0.02, Math.cos(a) * 0.8], 0); } return shade(P.mesh(mat)); })(), legs = { flip: legsOf([[0.55, 0.45], [-0.55, 0.45], [0.55, -0.45], [-0.55, -0.45]], 0.75), truck: armsOf(), shaken: armsOf() }; deck.visible = false; deck.add(stand);
  function legsOf(l, h) { const P = new Parts(); for (const [x, z] of l) P.cyl(0.035, 0.035, h, '#8d949b', [x, -h / 2 - 0.04, z], 8); return shade(P.mesh(mat)); }
  // (the coupe has no bed. Two arms off the back bumper, and hope)
  function armsOf() { const P = new Parts(); for (const s of [-1, 1]) P.tube([[s * 0.5, -1.35, 0.75], [s * 0.55, -1.25, -0.1], [s * 0.5, -0.08, -0.2]], 0.045, '#8d949b', false, 14, 7).tube([[s * 0.5, -0.08, -0.15], [s * 0.6, -0.5, 0.55]], 0.03, '#8d949b', false, 6, 6).box(0.2, 0.25, 0.06, '#33373c', [s * 0.5, -1.3, 0.78]); return shade(P.mesh(mat)); }
  for (const k in legs) { deck.add(legs[k]); }
  const tiers = RAD.map((r, i) => { const P = new Parts(); tier(P, i); const m = shade(P.mesh(mat)); return { i, r, h: HIGH[i], m, x: 0, z: 0, vx: 0, vz: 0, y: 0, vy: 0, on: true, lean: 0, rx: 0, rz: 0 }; }), top = (() => { const P = new Parts(); couple(P); const m = shade(P.mesh(mat)); m.scale.setScalar(1.25); return m; })();
  for (const t of tiers) deck.add(t.m); deck.add(top); const A = { f: 0, l: 0, n: 9.8, pvx: 0, pvz: 0, pvy: 0, kick: 0, fresh: 2, wait: 0 }, fallen = [], smears = []; let wobble = 0;
  // what is left of a tier on the ground: a heap, a star of frosting, some of the roses
  const heap = RAD.map((r, i) => {
    const P = new Parts(), h = HIGH[i], n = 13; P.cyl(r * 0.86, r * 1.02, h * 0.62, CREAM, place(0, h * 0.27, 0, 0.2, i, 0.1), 16).cyl(r * 0.8, r * 0.86, 0.03, '#fffdf6', place(0.02, h * 0.585, 0.03, 0.2, i, 0.1), 16).cyl(r * 0.5, r * 0.62, h * 0.4, '#dcab62', place(r * 0.62, h * 0.24, r * 0.3, 0.7, 0.4, -0.5), 9).cyl(r * 0.45, r * 0.45, 0.03, '#e4557f', place(r * 0.7, h * 0.42, r * 0.38, 0.7, 0.4, -0.5), 9);
    // (the frosting went out flat, in drops that get smaller)
    P.cyl(r * 1.25, r * 1.35, 0.025, '#fffaf0', [0, 0.012, 0], 15); for (let k = 0; k < n; k++) { const q = k / n * 6.28 + rnd(0.2), l = r * (1.25 + R() * 0.5), w = r * (0.14 + R() * 0.16); P.cyl(w, w * 1.1, 0.022, k % 4 ? '#fffaf0' : PINK, [Math.sin(q) * l, 0.011, Math.cos(q) * l], 8); if (k % 3 === 0) P.cyl(w * 0.45, w * 0.5, 0.02, '#fffaf0', [Math.sin(q) * l * 1.3, 0.01, Math.cos(q) * l * 1.3], 7); }
    for (let k = 0; k < 4; k++) P.ball(0.05, k % 2 ? '#e4557f' : PINK, [rnd(r), k < 2 ? h * 0.6 : 0.05, rnd(r)], 0); return P.bake();
  });
  // frosting on the truck: thrown at it from behind and above, and it stays where it lands
  const SM = phone ? 16 : 34, blob = (() => { const P = new Parts(); for (let k = 0; k < 6; k++) P.add(new THREE.IcosahedronGeometry(1, 1), k % 4 === 3 ? PINK : '#fffaf0', place(k ? rnd(0.11) : 0, k ? rnd(0.13) - 0.04 : 0, 0, 0, 0, rnd(3), k ? 0.03 + R() * 0.05 : 0.1, k ? 0.03 + R() * 0.07 : 0.12, 0.018)); return P.bake(); })(), ray = new THREE.Raycaster(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3();
  // the back half of the truck as one still shape, in the body's own directions: made once for each truck, so that throwing frosting at it costs nothing
  const skins = {}, skinOf = () => {
    const v = kit.vehicle(); if (skins[v]) return skins[v]; const b = kit.body(), g = kit.rig().group; if (!b || !g) return null; g.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(b.matrixWorld).invert(), out = [], q = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], see = (m) => { for (let p = m; p && p !== g; p = p.parent) if (!p.visible) return false; return true; };
    g.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || inside(m) || m.material.transparent || !see(m) || !m.geometry.attributes.position) return; const x = m.geometry.index, n = x ? x.count : m.geometry.attributes.position.count, M = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), seen = new Map(), at = (i, o) => { let p = seen.get(i); if (!p) { m.getVertexPosition(i, V3); V3.applyMatrix4(M); seen.set(i, p = [V3.x, V3.y, V3.z]); } return o.fromArray(p); }; for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) at(x ? x.getX(i + k) : i + k, q[k]); if (q[0].y > 1.1 && q[0].z < 1.4 && q[0].z > -4 && Math.abs(q[0].x) < 1.35) for (const p of q) out.push(p.x, p.y, p.z); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return (skins[v] = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
  };
  function smear(n, window = false) {
    const b = kit.body(), skin = skinOf(); if (!b || !skin) return; const D = DECK[kit.vehicle()] || DECK.truck; for (let i = 0; i < n && smears.length < SM; i++) {
      const glass = window || R() < 0.4; V1.set(rnd(glass ? 0.5 : 0.9), glass ? D[0] + 0.5 + R() * 0.5 : D[0] + 0.5, D[1] - (glass ? 0.8 : rnd(0.7))); V2.set(V1.x * 0.8 + rnd(0.2), glass ? D[0] + 0.25 + rnd(0.2) : 0.6, glass ? 1.5 : V1.z + rnd(0.5)); V2.sub(V1).normalize(); ray.set(V1, V2); ray.far = 5; const h = ray.intersectObject(skin, false)[0]; if (!h) continue;
      const m = new THREE.Mesh(blob, mat); m.castShadow = false; V3.copy(h.face.normal); if (V3.dot(V2) > 0) V3.negate(); m.position.copy(h.point).addScaledVector(V3, 0.012); m.lookAt(V1.copy(m.position).add(V3)); m.rotateZ(rnd(0.5)); const k = 0.4 + R() * 0.65; m.scale.set(k, k * (1 + R() * 0.7), 0.8); b.add(m); smears.push(m); }
  }
  const inside = (m) => { for (let p = m; p; p = p.parent) if (p === deck) return true; return false; }, wipe = () => { for (const m of smears) m.removeFromParent(); smears.length = 0; };
  const left = () => tiers.reduce((n, t) => n + (t.on ? 1 : 0), 0), mount = () => { const b = kit.body(), D = DECK[kit.vehicle()] || DECK.truck; if (deck.parent !== b) b.add(deck); deck.position.set(0, D[0], D[1]); for (const k in legs) legs[k].visible = k === kit.vehicle(); };
  function whole() { for (const t of tiers) { Object.assign(t, { x: 0, z: 0, vx: 0, vz: 0, y: 0, vy: 0, on: true, lean: 0, rx: 0, rz: 0 }); t.m.visible = true; deck.add(t.m); } settle(0); A.fresh = 2; wobble = 0; top.visible = true; deck.add(top); }
  const calm = () => { A.fresh = 3; A.f = A.l = 0; for (const t of tiers) { t.vx = t.vz = 0; t.x *= 0.5; t.z *= 0.5; } };
  // heights, from the stand up: each on whatever is left under it
  function settle(dt) { let y = 0, bx = 0, bz = 0; for (const t of tiers) { if (!t.on) continue; t.want = y; if (!dt) t.y = y; else if (t.y > y) { t.vy -= 11 * dt; t.y = Math.max(y, t.y + t.vy * dt); if (t.y === y) { t.vy = 0; if (t.drop) { t.drop = false; snd.cream(null, 0.4); } } } else t.y = y; bx += t.x; bz += t.z; t.m.position.set(bx, t.y, bz); t.m.rotation.set(clamp(t.z / t.r) * 0.32, 0, clamp(-t.x / t.r) * 0.32); y += t.h; } top.position.set(bx, (tiers.filter((t) => t.on).pop()?.y ?? 0) + (y ? tiers.filter((t) => t.on).pop().h : 0.01), bz); top.rotation.z = clamp(-bx, -0.5, 0.5) * 0.5; return y; }
  function drop(t, ax = 0, az = 0) {
    if (!t.on) return; t.on = false; t.m.getWorldPosition(V1); const s = Math.sin(d.yaw), c = Math.cos(d.yaw), l = Math.hypot(ax, az) || 1, q = 1.3; scene.attach(t.m); fallen.push({ i: t.i, m: t.m, x: V1.x, y: V1.y, z: V1.z, vx: d.vx + (ax / l * c + az / l * s) * q, vy: (d.vy || 0) + 0.8, vz: d.vz + (-ax / l * s + az / l * c) * q, px: rnd(2), pz: rnd(2), st: 'fall', t: 0, size: 1, own: t });
    for (const u of tiers) if (u.on && u.i > t.i) { u.vx += rnd(0.35); u.vz += rnd(0.35); u.drop = true; u.vy = 0; } const n = left(), o = J.o; smear(5, true); snd.cream(null, 0.5); if (o && !o.over) kit.shout(n ? `${['', 'ONE TIER', 'TWO TIERS', 'THREE TIERS', 'FOUR TIERS'][n]} LEFT` : 'THAT WAS THE CAKE', n ? kit.any(o.k.lost) : 'THE COUPLE ON TOP IS STILL ON THERE. DELIVER THEM', 2);
  }
  function ride(dt) {
    const G = 9.8, s = Math.sin(d.yaw), c = Math.cos(d.yaw), k = 1 / Math.max(dt, 0.004), ax = clamp((d.vx - A.pvx) * k, -40, 40), az = clamp((d.vz - A.pvz) * k, -40, 40), ay = clamp(((d.vy || 0) - A.pvy) * k, -30, 60); A.pvx = d.vx; A.pvz = d.vz; A.pvy = d.vy || 0; if (A.fresh > 0) { A.fresh--; return; }
    // what the cake feels, forwards and to its left: the truck going out from under it, and the slope
    const e = ease(9, dt), f = -(ax * s + az * c) - G * Math.sin(d.pitch), l = -(ax * c - az * s) - G * Math.sin(d.roll), up = Math.cos(d.pitch) * Math.cos(d.roll); A.f += (clamp(f, -13, 13) - A.f) * e; A.l += (clamp(l, -13, 13) - A.l) * e; A.n += (clamp(G * up + ay, 0, 30) - A.n) * ease(14, dt);
    const S = T.gigs.cakeSlide * softer(), light = clamp(1.6 - A.n / 16, 0.8, 1.6), hurt = up < 0.2; let under = 0.86, sum = 0; if (hurt) A.turn = (A.turn || 0) + dt; else A.turn = 0;
    for (const t of tiers) {
      if (!t.on) continue; const lim = under * 0.56, w2 = 15 / HOLD[t.i], F = lim * 15 / HOLD[t.i] ** 2 / 8.4 * S * light, C = 3.4, quiet = Math.hypot(A.f, A.l) < 2.2; let fx1 = A.l * F, fz1 = A.f * F; if (quiet && !t.awake) { fx1 *= 0.3; fz1 *= 0.3; }
      // (frosting: it gives slowly and it does not go all the way back by itself)
      t.vx += (fx1 - w2 * (t.x - t.rx) - C * t.vx) * dt; t.vz += (fz1 - w2 * (t.z - t.rz) - C * t.vz) * dt; if (A.kick) { t.vx += rnd(A.kick) * lim; t.vz += rnd(A.kick) * lim; } t.x += t.vx * dt; t.z += t.vz * dt; const give = quiet ? 0.12 : 0.5; t.rx += (t.x * 0.55 - t.rx) * ease(give, dt); t.rz += (t.z * 0.55 - t.rz) * ease(give, dt);
      t.lean = Math.hypot(t.x, t.z) / lim; sum = Math.max(sum, t.lean); under = t.r; if (t.lean > 1 && A.wait > 0 && !hurt) { const k = 0.98 / t.lean; t.x *= k; t.z *= k; t.vx *= 0.5; t.vz *= 0.5; } else if (t.lean > 1 || (hurt && A.turn > 0.12 + t.i * 0.14)) { const x = t.x, z = t.z; t.x = clamp(t.x, -lim, lim); t.z = clamp(t.z, -lim, lim); A.wait = 0.42; drop(t, hurt ? rnd() : x, hurt ? rnd() : z); }
    }
    A.wait -= dt; A.kick = 0; if (sum > 0.72 && sum > wobble) smear(1); wobble += (sum - wobble) * ease(sum > wobble ? 12 : 0.8, dt); settle(dt);
  }

  // ---------------------------------------------------------------- on the ground, and who gets it
  function lie(dt) {
    for (let i = fallen.length; i--;) { const o = fallen[i]; o.t += dt; if (o.st === 'fall') { o.vy -= 12 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.m.rotation.x += o.px * dt; o.m.rotation.z += o.pz * dt; const g = W.heightAt(o.x, o.z); for (const c of W.collide(o.x, o.z, 0.3, hits, o.y)) { o.x += c.nx * c.depth; o.z += c.nz * c.depth; const v = o.vx * c.nx + o.vz * c.nz; if (v < 0) { o.vx -= v * c.nx; o.vz -= v * c.nz; } } if (o.y <= g + 0.05) { o.st = 'lie'; o.t = 0; o.y = g; o.own.m.visible = false; o.m = new THREE.Mesh(heap[o.i], mat); o.m.receiveShadow = true; o.m.position.set(o.x, g, o.z); o.m.rotation.y = R() * 6.28; root.add(o.m); snd.cream({ x: o.x, y: g, z: o.z }, 1.1); for (let k = 0; k < (phone ? 12 : 28); k++) { const a = R() * 6.28, q = 1 + R() * 3.4; fx.emit(o.x, g + 0.2, o.z, Math.sin(a) * q + o.vx * 0.25, 1.4 + R() * 3, Math.cos(a) * q + o.vz * 0.25, k % 4 ? '#fffaf0' : PINK, 0.05 + R() * 0.08, 0.9); } o.next = 2.2 + R() * 2; } else o.m.position.set(o.x, o.y, o.z); continue; }
      const l = Math.hypot(o.x - d.x, o.z - d.z); if (o.st === 'lie') { if (l < 1.9 && !o.flat && !d.air) { o.flat = true; o.m.scale.set(1.35, 0.3, 1.35); snd.cream(null, 0.7); smear(2); }
        // somebody has noticed: the dog in our streets, and the hens and the cows at the farm
        if ((o.next -= dt) < 0) { o.next = 3; const pets = kit.pets, near = kit.farm?.()?.feed?.(o, 34) || kit.cows?.()?.feed?.(o, 42) || 0; if (near) o.eat = true; else if (W.atHome(o.x, o.z) && pets?.fetch?.(o.m, { side: o.z > Z2 - 40 ? -1 : 1 }, { got() { if (o.st !== 'lie') return false; o.st = 'dog'; o.t = 0; kit.shout('THE DOG HAS A TIER', 'A WHOLE ONE. IT HAS NEVER BEEN HAPPIER', 2); return true; } })) o.next = 9; }
        if (o.eat && o.size > 0) { const n = (kit.farm?.()?.eaters?.(o.x, o.z) || 0) + (kit.cows?.()?.eaters?.(o.x, o.z) || 0) * 3; o.size -= dt * n * 0.035; if (n && R() < dt * n * 1.5) fx.emit(o.x + rnd(0.3), o.m.position.y + 0.2, o.z + rnd(0.3), rnd(0.8), 1.4, rnd(0.8), '#fffaf0', 0.05, 0.6); const k = clamp(o.size, 0.02, 1); if (!o.flat) o.m.scale.setScalar(k); if (o.size < 0.12) o.st = 'gone'; } if (o.t > 240 && l > 90) o.st = 'gone'; }
      if (o.st === 'dog' && o.t > 3.6) o.st = 'gone'; if (o.st === 'gone') { o.m.removeFromParent(); fallen.splice(i, 1); } }
  }
  // hand to hand, off the back of the truck and onto the table: one tier at a time
  function unload(dt, o) { const S = o.site; o.un += dt; const n = Math.floor(o.un / 0.42), l = o.stack; for (let i = 0; i < l.length; i++) { const t = l[i], k = clamp((o.un - i * 0.42) / 0.55); if (k <= 0) continue; if (!t.off) { t.off = true; scene.attach(t.m); t.from = t.m.position.clone(); t.q = t.m.quaternion.clone(); } const e = k * k * (3 - 2 * k); V2.set(S.stand.position.x, t.to + (S.table.gone ? -0.93 : 0), S.stand.position.z); t.m.position.lerpVectors(t.from, V2, e); t.m.position.y += Math.sin(k * Math.PI) * 0.9; t.m.quaternion.copy(t.q).slerp(Q0, e); if (k >= 1 && !t.set) { t.set = true; snd.cream(t.m.position, 0.25); fx.emit(t.m.position.x, t.m.position.y, t.m.position.z, 0, 0.6, 0, '#ffffff', 0.3, 0.5, { puff: 1, gr: 1.5, a: 0.4 }); } } return n > l.length + 0.5; }
  const Q0 = new THREE.Quaternion(), tail = () => kit.spot(0, 0.9, -3.0, V1);

  const mod = {
    make(o) { o.site = sites[R() < 0.55 ? 0 : 1]; o.sponsor = R() < (o.k.sponsor?.share ?? 0.4); if (o.sponsor) { o.pay = o.k.pay + o.k.sponsor.pay; o.note = kit.any(o.k.sponsor.notes); o.by = o.k.sponsor.by; } },
    place: (o) => o.site.name, far: (o) => (Math.abs(o.site.x - BAKERY.pick.x) + Math.abs(o.site.z - Z2)) * 1.02, pick: () => ({ ...BAKERY.pick, r: 3.6 }),
    equip(o) { o.phase = 'job'; o.chairs = 0; o.un = 0; o.stack = null; o.wheel = 0; o.did = false; whole(); wipe(); mount(); deck.visible = true; skinOf(); if (o.sponsor) kit.note('DO ONE WHEELIE ON THE WAY: $100. THE COUPLE DOES NOT KNOW'); },
    strip() { deck.visible = false; deck.removeFromParent(); }, end(o) { if (o) o.site.clean = 45; mod.wipeAt = J.t + 40; }, hide(on) { deck.visible = !on; if (!on) { mount(); calm(); } }, moved: calm, reset() { mount(); calm(); }, fine: () => true,
    where: (o) => ({ x: o.site.x, z: o.site.z - o.site.s * 3.5, name: 'THE WEDDING', close: 6 }),
    go(dt, o) {
      if (o.over) return; mount(); if (o.stack) { if (unload(dt, o)) pay(o); return; } ride(Math.min(dt, 0.05));
      // the sponsor's wheelie: the front ones off the ground and the back ones on it, long enough to be on purpose
      if (o.sponsor && !o.did) { const q = d.wheel; o.wheel = q && !q[0].hit && !q[1].hit && (q[2].hit || q[3].hit) && d.pitch > 0.16 && d.speed > 2 ? o.wheel + dt : 0; if (o.wheel > 0.7) { o.did = true; snd.register(); kit.shout('THE SPONSOR SAW THAT', '+$100. THE COUPLE DID NOT', 2.4); } }
      const S = o.site, p = tail(), z = (p.z - (S.z + S.s * 0.1)) * S.s, x = Math.abs(p.x - S.x), round = -Math.cos(d.yaw) * S.s; o.gap = Math.hypot(Math.max(0, x - 2.4), z); o.round = round; o.can = x < 3.2 && z > -2.5 && z < 1.2 && round > 0.75 && !d.air;
      if (o.can && d.speed < 0.8) { if ((o.hold2 = (o.hold2 || 0) + dt) > 0.5) begin(o); } else o.hold2 = 0;
    },
    page(o) { const l = Math.hypot(o.site.x - d.x, o.site.z - d.z), n = left(); return { html: picture(o), hint: o.stack ? 'NOBODY BREATHE' : o.can ? (d.speed > 0.8 ? 'SLOWLY' : 'HOLD IT THERE') : l < 24 ? (o.round < 0.4 ? 'TURN ROUND. TAIL TO THE TABLE' : 'BACK UP TO THE TABLE. SLOWLY') : `${n ? 'THE WEDDING' : 'THE PLASTIC COUPLE'}  ${Math.round(l / 5) * 5} M`, title: n ? `${n} OF 5 TIERS` : 'PLASTIC COUPLE', bill: o.billed }; },
    hear(what, a, b) { if (what === 'landed' && a > 2) A.kick = Math.max(A.kick, Math.min(4.5, (a - 2) * 0.62 * T.gigs.cakeSlide)); if (what === 'bumped' && a !== 'bush' && b > 2.5) A.kick = Math.max(A.kick, Math.min(3, (b - 2) * 0.4 * T.gigs.cakeSlide)); },
    always(dt) { let any1 = false; for (const S of sites) { const l = Math.hypot(S.x - d.x, S.z - d.z), on = l < 190; S.g.visible = on; any1 ||= l < 120; if (S.clean > 0 && !(J.o?.site === S) && (S.clean -= dt) <= 0) { for (const m of S.got) m.removeFromParent(); S.got.length = 0; if (l > 60 && !J.o) breaks.restore?.((x, z) => Math.abs(x - S.x) < 8 && Math.abs(z - S.z - 8) < 14); else S.clean = l > 60 ? 0 : 5; } } folk.show(any1); folk.update(dt, (x, z, r) => W.collide(x, z, r, hits)); if (fallen.length) lie(dt); if (mod.wipeAt && J.t > mod.wipeAt && J.o?.k.job !== 'cake') { mod.wipeAt = 0; wipe(); } root.visible = true; },
    key(o) { const S = o.site; kit.put({ x: S.x + 1, z: S.z - S.s * 22, yaw: 0, speed: 0 }); calm(); }, restore(w) { let n = 0; for (const o of fallen) if (w(o.x, o.z)) { o.st = 'gone'; n++; } for (const S of sites) if (w(S.x, S.z)) folk.reset(); return n; },
    test: { lean() { for (const t of tiers) { t.x = 0.1 + t.i * 0.02; t.rx = 0.1; } settle(0); }, drop() { const l = tiers.filter((t) => t.on); if (l.length) drop(l[Math.min(2, l.length - 1)], 1, 0); }, full: () => whole() },
    tiers, A, sites, folk, fallen, smears, left, deck,
  };
  function begin(o) { let y = o.site.stand.position.y; o.stack = []; for (const t of tiers) if (t.on) { o.stack.push({ m: t.m, to: y }); y += t.h; } o.stack.push({ m: top, to: y }); o.un = 0; o.count = left(); }
  function pay(o) {
    const n = o.count, k = o.k, L = []; o.site.got.push(...o.stack.map((t) => t.m.clone())); for (const m of o.site.got) if (!m.parent) scene.add(m); for (const t of o.stack) { t.off = false; deck.add(t.m); } o.stack = null; for (const t of tiers) t.m.visible = false; top.visible = false;
    if (n) L.push([`${n} TIER${n > 1 ? 'S' : ''} AT $${k.each}`, n * k.each]); else L.push(['ONE PLASTIC COUPLE', 1]); if (n === 5) L.push(['ALL FIVE OF THEM', k.all]); if (o.did) L.push(['THE SPONSOR', k.sponsor.pay]); folk.cheer(o.site.x, o.site.z, 40, n ? 5 : 2); if (n) for (let i = 0; i < 40; i++) fx.emit(o.site.x + rnd(3), o.site.y + 2 + R() * 1.5, o.site.z + rnd(1.5), rnd(1.5), 1.5 + R() * 1.5, rnd(1.5), ['#ffffff', PINK, '#ffe08a'][i % 3], 0.05, 2.4, { f: 1.4 });
    const st = n === 5 ? 5 : n === 4 ? 4 : n === 3 ? 3 : n ? 2 : 1; kit.done({ lines: L, stars: st - (o.chairs > 3 ? 1 : 0) - (o.spoilt ? 1 : 0) - (o.resets ? 0.5 : 0), why: n === 0 ? 'cake0' : o.spoilt ? 'cakewreck' : o.chairs > 3 ? 'cakechairs' : n === 5 ? 'cake5' : n >= 3 ? 'cake3' : 'cake1', big: n === 5 && !o.billed, how: n });
  }
  // the little picture in the corner: every tier where it is, and a dotted hole where one was
  function picture(o) {
    let y = 84, x = 0, h = ''; const c = Math.cos(d.yaw), n = left(); void c; for (const t of tiers) { const w = t.r * 62, q = 13; if (!t.on) continue; const px = clamp((t.x + t.z * 0.5) / 0.3, -1.4, 1.4) * 11; x += px; const hot = t.lean > 0.75 ? '#ff5a3c' : t.lean > 0.42 ? '#ffc94a' : '#fff6e4'; h += `<g transform="translate(${(50 + x).toFixed(1)} ${y - q}) rotate(${(px * 0.9).toFixed(1)})"><rect x="${(-w).toFixed(1)}" y="0" width="${(w * 2).toFixed(1)}" height="${q}" rx="3" fill="${hot}"/><path d="M${(-w + 2).toFixed(1)} 4q${(w / 3).toFixed(1)} 5 ${(w * 2 / 3 - 1).toFixed(1)} 0t${(w * 2 / 3 - 1).toFixed(1)} 0 ${(w * 2 / 3 - 1).toFixed(1)} 0" fill="none" stroke="#e4557f" stroke-width="2"/></g>`; y -= q; }
    for (let i = n; i < 5; i++) { const w = RAD[i] * 62; h += `<rect x="${(50 - w).toFixed(1)}" y="${y - 13}" width="${(w * 2).toFixed(1)}" height="13" rx="3" fill="none" stroke="#a08c5e" stroke-dasharray="3 3" stroke-width="1.5"/>`; y -= 13; } if (o.stack) h = '';
    return `<svg class="cake" viewBox="0 0 100 94" stroke="#17130c" stroke-width="2">${h}<path d="M${(50 + x - 6).toFixed(1)} ${84 - n * 13}l3-9 3 9zM${(50 + x + 3).toFixed(1)} ${84 - n * 13}v-9h4v9z" fill="#fff"/><path d="M8 85h84" stroke-width="4"/></svg>`;
  }
  return mod;
}
