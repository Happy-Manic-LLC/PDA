// Go-kart test: the little two-wheeled trailer the CAP CYCLONE PROBE stands on, and how it drives. One body on two wheels, with a
// ball at the end of its drawbar. Hitched, it is held to the truck at that one point and pulls back on it; everything else (swinging
// wide, folding up when you brake in a bend, going the wrong way in reverse, tipping over) comes out of the tyres and that point.
// Its directions: +z towards the hitch, +x its left, y = 0 the ground under its axle.
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';
import { game, onSwitch } from './store.js';
import { trailer as wetly, grabs } from './weather.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, ease = (r, dt) => 1 - Math.exp(-r * dt);
export const wrap = (a) => a - 6.283185 * Math.round(a / 6.283185);
export const LEN = 2.55, BALL = { y: 0.92, z: -2.78 };        // axle to coupler; where the ball sits on the truck
const STD = { LEN, BALL, CG: 0.25, HW: 0.95, HC: 1.05, M: 900, I: 1150 }, TM = 4300, TI = 9500, FOLD = 1.32, LEAN = 0.4, R = 0.41;

// ---------------------------------------------------------------- what it looks like
export function buildTrailer(mat) {
  const group = new THREE.Group(), add = (P, to = group, y = 0, z = 0) => { const m = P.mesh(mat); m.position.set(0, y, z); to.add(m); return m; };
  const STEEL = '#8d949b', DARK = '#33373c', YEL = '#ffc81e', RED = '#c5301f';
  { const P = new Parts();                                      // the frame: rails, drawbar, coupler, mudguards, spare
    P.box(1.62, 0.09, 2.2, DARK, [0, 0.62, -0.02]).box(1.7, 0.05, 2.26, STEEL, [0, 0.69, -0.02]).cyl(0.045, 0.045, 1.86, DARK, [0, 0.41, 0, 0, 0, Math.PI / 2], 8);
    for (const s of [1, -1]) { P.tube([[s * 0.72, 0.62, 1.02], [s * 0.4, 0.7, 1.6], [s * 0.07, 0.86, 2.2]], 0.045, DARK, false, 8, 6); P.box(0.34, 0.035, 0.52, RED, [s * 0.98, 0.93, 0]).box(0.34, 0.035, 0.34, RED, [s * 0.98, 0.83, 0.38, 0.72]).box(0.34, 0.035, 0.34, RED, [s * 0.98, 0.83, -0.38, -0.72]).box(0.05, 0.3, 0.05, DARK, [s * 0.83, 0.78, 0]); }
    P.box(0.16, 0.13, 0.42, STEEL, [0, 0.89, 2.34]).ball(0.115, STEEL, [0, 0.92, 2.55], 1).cyl(0.02, 0.02, 0.24, RED, [0, 1.03, 2.3, 0.5], 6).cyl(0.03, 0.03, 0.5, STEEL, [0.17, 0.74, 1.95], 7).cyl(0.09, 0.09, 0.05, '#1c1d1f', [0.17, 0.46, 1.95, 0, 0, Math.PI / 2], 10);
    for (let i = 0; i < 7; i++) P.add(new THREE.TorusGeometry(0.04, 0.012, 4, 7), '#c9ccd0', [-0.12 - 0.03 * Math.sin(i), 0.8 - 0.012 * i * (6 - i), 2.4 - i * 0.075, 0, i % 2 ? 1.57 : 0, 0.3]);
    P.add(new THREE.TorusGeometry(0.27, 0.11, 8, 18), '#1c1d1f', [0, 1.0, -1.26, 0.1, 0, 0]).cyl(0.18, 0.18, 0.08, '#d9dde0', [0, 1.0, -1.24, Math.PI / 2 + 0.1], 12).box(0.09, 0.5, 0.09, DARK, [0, 0.86, -1.14]);
    for (const s of [1, -1]) P.box(0.2, 0.1, 0.05, '#ff2a1c', [s * 0.68, 0.66, -1.15]).box(0.11, 0.42, 0.11, DARK, [s * 0.84, 0.66, 0.86]);
    // the drum: soda barrels stood in a ring, two steel straps round them, an armoured skirt and a rim
    const C = ['#b3241c', '#2b5fa8', '#3f7a35', '#c9801f', '#b3241c', '#6a3f8f', '#2f8a94', '#c9801f', '#b3241c', '#3f7a35']; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, x = Math.sin(a) * 0.55, z = Math.cos(a) * 0.55; P.cyl(0.185, 0.185, 0.98, C[i], [x, 1.23, z], 10); for (const y of [0.95, 1.5]) P.cyl(0.195, 0.195, 0.035, '#d9dde0', [x, y, z], 10); }
    P.cyl(0.5, 0.5, 0.9, DARK, [0, 1.2, 0], 12).cyl(0.86, 0.9, 0.2, STEEL, [0, 0.81, 0], 16).add(new THREE.TorusGeometry(0.73, 0.055, 6, 26), STEEL, [0, 1.72, 0, Math.PI / 2]); for (const y of [1.03, 1.52]) P.add(new THREE.CylinderGeometry(0.752, 0.752, 0.075, 26, 1, true), '#e9ecee', [0, y, 0]); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; P.ball(0.03, '#e9ecee', [Math.sin(a) * 0.87, 0.85, Math.cos(a) * 0.87], 0); }
    // aerials, and a vane arm for the propeller
    P.cyl(0.01, 0.017, 1.5, '#e9ecee', [0.66, 2.25, -0.5, -0.08, 0, -0.1], 5).cyl(0.01, 0.017, 1.1, '#e9ecee', [-0.68, 2.05, -0.44, -0.1, 0, 0.14], 5).ball(0.045, RED, [0.735, 3.0, -0.56], 1).ball(0.045, RED, [-0.755, 2.6, -0.495], 1).cyl(0.02, 0.028, 1.05, DARK, [-0.6, 2.1, 0.5], 6);
    const m = add(P); m.castShadow = true; }
  const hazard = canvasTex(1024, 96, (x) => { x.fillStyle = '#ffc81e'; x.fillRect(0, 0, 1024, 96); x.fillStyle = '#17130c'; for (let i = -2; i < 34; i++) { x.beginPath(); x.moveTo(i * 32, 96); x.lineTo(i * 32 + 16, 96); x.lineTo(i * 32 + 48, 0); x.lineTo(i * 32 + 32, 0); x.fill(); } });
  const sign = (x) => { x.fillStyle = '#17130c'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#ffc81e'; x.fillRect(0, 6, 1024, 6); x.fillRect(0, 116, 1024, 6); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '74px Impact, sans-serif'; for (const u of [256, 768]) { x.fillStyle = '#ffc81e'; x.fillText(game.truck ? 'CYCLONE PROBE' : 'CAP CYCLONE PROBE', u, 68, 460); } }, name = canvasTex(1024, 128, sign); onSwitch(() => { const c = name.image, x = c.getContext('2d'); x.setTransform(c.width / 1024, 0, 0, c.height / 128, 0, 0); sign(x); name.needsUpdate = true; });
  const band = (t, r, h, y) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 26, 1, true), new THREE.MeshLambertMaterial({ map: t })); b.position.y = y; b.rotation.y = Math.PI / 2; group.add(b); }; band(name, 0.768, 0.3, 1.27); band(hazard, 0.768, 0.12, 1.63);
  { const t = canvasTex(256, 128, (x) => { x.fillStyle = '#f6efdc'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#c5301f'; x.lineWidth = 9; x.strokeRect(7, 7, 242, 114); x.fillStyle = '#17130c'; x.textAlign = 'center'; x.font = '34px Impact, sans-serif'; x.fillText('FOR VEHICLES', 128, 56, 220); x.fillStyle = '#c5301f'; x.font = '42px Impact, sans-serif'; x.fillText('OVER 1 TON', 128, 102, 220); }), g = new THREE.PlaneGeometry(0.82, 0.41), m = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); for (const [x, y, z, r] of [[0, 1.0, 1.0, 0], [0.89, 1.02, -0.52, Math.PI / 2], [-0.89, 1.02, -0.52, -Math.PI / 2], [0, 1.5, -1.3, Math.PI]]) { const s = new THREE.Mesh(g, m); s.position.set(x, y, z); s.rotation.y = r; s.rotation.order = 'YXZ'; if (z > 0.9) s.rotation.x = -0.15; group.add(s); } }
  const wheels = [1, -1].map((s) => { const P = new Parts(); P.cyl(R, R, 0.24, '#1c1d1f', [0, 0, 0, 0, 0, Math.PI / 2], 16).cyl(0.22, 0.22, 0.26, '#d9dde0', [0, 0, 0, 0, 0, Math.PI / 2], 12).box(0.28, 0.07, 0.36, RED).box(0.28, 0.36, 0.07, RED); const m = add(P); m.position.set(s * 0.98, R, 0); return m; });
  const legs = [1, -1].map((s) => { const P = new Parts(); P.box(0.075, 0.62, 0.075, YEL, [0, 0.36, 0]).box(0.27, 0.05, 0.27, YEL, [0, 0.03, 0]); const m = add(P); m.position.set(s * 0.84, 0, 0.86); return m; });
  const lid = new THREE.Group(); group.add(lid); { const P = new Parts(); P.cyl(0.7, 0.79, 0.12, STEEL, [0, 0.06, 0], 20).cyl(0.5, 0.62, 0.09, YEL, [0, 0.15, 0], 20).tube([[-0.2, 0.18, 0], [-0.16, 0.29, 0], [0.16, 0.29, 0], [0.2, 0.18, 0]], 0.022, DARK, false, 10, 5); add(P, lid); } lid.position.y = 1.74;
  const rack = new THREE.Group(); group.add(rack); { const P = new Parts(); P.cyl(0.07, 0.07, 0.9, STEEL, [0, 0, 0], 8); for (let i = 0; i < 4; i++) P.cyl(0.33 - i * 0.045, 0.33 - i * 0.045, 0.03, DARK, [0, -0.28 + i * 0.22, 0], 12); add(P, rack); }
  const prop = new THREE.Group(); prop.position.set(-0.6, 2.66, 0.5); group.add(prop); { const P = new Parts(); P.box(0.56, 0.015, 0.09, YEL, [0, 0, 0, 0.4]).box(0.09, 0.015, 0.56, YEL, [0, 0, 0, 0, 0, 0.4]).ball(0.045, DARK, null, 1); add(P, prop); }
  const lamps = [[0.5, 0.62], [-0.5, 0.62], [0.5, -0.62], [-0.5, -0.62]].map(([x, z]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb81e', toneMapped: false })); m.position.set(x, 1.79, z); group.add(m); return m; });
  // where a sensor sits in the rack: four rings of four
  const slot = (i, V) => { const k = i >> 2, a = (i & 3) / 4 * 6.283 + k * 0.785, r = 0.36 - k * 0.045; return V.set(Math.sin(a) * r, -0.2 + k * 0.22, Math.cos(a) * r); };
  return { group, wheels, legs, lid, rack, prop, lamps, slot };
}

// ---------------------------------------------------------------- how it drives
// (size: another trailer, with numbers of its own: boats.js has a longer one)
export function createTrailer({ T, ground, collide, surf, on = {}, size = {} }) {
  let { LEN, BALL, CG, HW, HC, M, I } = { ...STD, ...size }; const weigh = (m, i) => { M = m; I = i; };
  const b = { x: 0, z: 0, y: 0, yaw: 0, vx: 0, vz: 0, w: 0, vy: 0, pitch: 0, roll: 0, rv: 0, spin: 0, legs: 1, over: false, slip: 0, fold: 0, held: false, stretch: 0, load: 1, fly: null, knock: 0 }, hits = [], H = { x: 0, y: 0, z: 0, ox: 0, oz: 0 };
  // the ball on the back of the truck, as it stands now
  function ball(d) { const lx = 0, ly = BALL.y, lz = BALL.z, sy = Math.sin(d.yaw), cy = Math.cos(d.yaw), sp = Math.sin(d.pitch), cp = Math.cos(d.pitch), sr = Math.sin(d.roll), cr = Math.cos(d.roll), x = lx * cr - ly * sr, y1 = lx * sr + ly * cr, z = -y1 * sp + lz * cp; H.ox = x * cy + z * sy; H.oz = -x * sy + z * cy; H.x = d.x + H.ox; H.z = d.z + H.oz; H.y = d.y + y1 * cp + lz * sp; return H; }
  const tip = (o = {}) => { o.x = b.x + Math.sin(b.yaw) * LEN; o.z = b.z + Math.cos(b.yaw) * LEN; return o; };
  function set(x, z, yaw) { Object.assign(b, { x, z, yaw, vx: 0, vz: 0, w: 0, vy: 0, roll: 0, rv: 0, pitch: 0, over: false, slip: 0, fold: 0, stretch: 0, fly: null }); b.y = ground(x, z); }
  // straight behind it, on the ball
  function behind(d) { ball(d); set(H.x - Math.sin(d.yaw) * LEN, H.z - Math.cos(d.yaw) * LEN, d.yaw); b.vx = d.vx; b.vz = d.vz; }
  const push = (px, pz, jx, jz) => { b.vx += jx / M; b.vz += jz / M; b.w += (pz * jx - px * jz) / I; };

  // one step. d = the truck, when it is hitched to it; wind = what blows there (metres a second, across the ground)
  function step(h, d, wind) {
    const C = T.trailer, G = T.truck.gravity; if (b.fly) return tumble(h, G); let fx = Math.sin(b.yaw), fz = Math.cos(b.yaw); const lx = fz, lz = -fx;
    // the ground under each wheel, and the springs over it. (It is light: it bounces)
    const gl = ground(b.x + lx * HW * Math.cos(b.roll), b.z + lz * HW * Math.cos(b.roll)), gr = ground(b.x - lx * HW * Math.cos(b.roll), b.z - lz * HW * Math.cos(b.roll)), sr = Math.sin(b.roll), cr = Math.cos(b.roll), K = 105, D = 4.6; let up = 0, tq = 0, load = 0;
    for (const [s, g] of [[1, gl], [-1, gr]]) { const c = g - (b.y + s * HW * sr), v = b.vy + s * HW * cr * b.rv; if (c < -0.13) continue; const F = clamp(G / 2 + K * c - D * v, 0, 60); up += F; load += F / G; tq += F * (s * HW * cr + HC * sr); if (c > 0.32) { b.y += (c - 0.32) * 0.5; if (b.vy < 0) b.vy *= -0.2; } }
    load = clamp(load, 0, 1.6); b.load += (load - b.load) * ease(30, h); const s0 = surf(b.x, b.z), dry = s0 === 4 || s0 === 3 ? 1 : s0 === 2 || s0 === 5 || s0 === 8 ? 0.62 : 0.84, stick = dry * (b.over ? 0.55 : 1) * wetly(s0, b.x, b.z, Math.hypot(b.vx, b.vz), dry, 0.84);
    // tyres: they roll along and hold sideways, up to a point; past it they slide, and hold less. Hard on the brakes, they hold a lot less
    const ax = -fx * CG, az = -fz * CG, va = b.vx + b.w * az, vz = b.vz - b.w * ax, side = va * lx + vz * lz, brake = d ? clamp((d.braking || 0) * clamp(Math.abs(d.vf) / 6)) : 0, most = 9.6 * stick * load * (1 - 0.62 * brake * C.jack) / Math.max(0.2, C.sway) * (Math.abs(b.slip) > 1.4 ? 0.72 : 1); let lat = 0;
    if (b.legs > 0.5 && !d || b.over) { const v = Math.hypot(b.vx, b.vz), f = Math.min(1, (b.over ? 6.5 : 11) * load * h / Math.max(0.001, v)); b.vx -= b.vx * f; b.vz -= b.vz * f; b.w -= b.w * Math.min(1, (b.over ? 4 : 9) * h); b.spin += (0 - b.spin) * ease(5, h); }
    else { const j = clamp(-side * M / (1 + CG * CG * M / I) * grabs(Math.hypot(b.vx, b.vz), h), -most * M * h, most * M * h); push(ax, az, lx * j, lz * j); lat = j / M / h; const vl = b.vx * fx + b.vz * fz, r = Math.min(Math.abs(vl), (0.35 + 0.0065 * vl * vl) * C.drag * h); b.vx -= fx * Math.sign(vl) * r; b.vz -= fz * Math.sign(vl) * r; b.spin = vl; }
    b.slip = side; if (wind) { b.vx += wind.x * h; b.vz += wind.z * h; }
    // ---- the ball: what it takes to keep the two points together, on both of them
    if (d) {
      ball(d); const rx = fx * (LEN - CG), rz = fz * (LEN - CG), wt = -d.w, ex = d.vx + wt * H.oz - (b.vx + b.w * rz), ez = d.vz - wt * H.ox - (b.vz - b.w * rx), k11 = 1 / M + 1 / TM + rz * rz / I + H.oz * H.oz / TI, k22 = 1 / M + 1 / TM + rx * rx / I + H.ox * H.ox / TI, k12 = -rx * rz / I - H.ox * H.oz / TI, det = k11 * k22 - k12 * k12, jx = (k22 * ex - k12 * ez) / det, jz = (k11 * ez - k12 * ex) / det;
      push(rx, rz, jx, jz); const pull = C.pull; d.vx -= jx / TM * pull; d.vz -= jz / TM * pull; d.w += (H.oz * jx - H.ox * jz) / TI * pull;
      // folded right up, it is against the truck's bumper and goes no further
      const a = wrap(b.yaw - d.yaw); b.fold = a; if (Math.abs(a) > FOLD) { const rel = b.w + d.w; if (rel * a > 0) { if (Math.abs(rel) > 0.7 && b.knock <= 0) { b.knock = 0.5; on.fold?.(Math.abs(rel)); } b.w = -d.w - rel * 0.15; } b.yaw -= Math.sign(a) * Math.min(Math.abs(a) - FOLD, 2 * h); }
    }
    b.knock -= h; b.x += (b.vx - b.w * fz * CG) * h; b.z += (b.vz + b.w * fx * CG) * h; b.yaw += b.w * h; b.w *= Math.exp(-0.25 * h);
    // ---- up and down, and over: the push of the tyres is down at the road and the weight is up there
    b.vy += (up - G) * h; b.y += b.vy * h; const lean = lat * HC * 1.42 * C.tip; b.rv += (tq + lean) / 1.15 * h + (wind?.rock || 0) * h; b.rv *= Math.exp(-(b.over ? 5 : 1) * h); b.roll += b.rv * h; if (Math.abs(b.roll) > 1.5) { b.roll = Math.sign(b.roll) * 1.5; b.rv *= -0.2; }
    // (standing on its legs it rocks, and that is all the wind can do. Somebody running into it is another matter)
    b.shoved = Math.max(0, (b.shoved || 0) - h); if (!d && b.legs > 0.5 && !b.over && !b.shoved && Math.abs(b.roll) > 0.24) { b.roll = Math.sign(b.roll) * 0.24; if (b.rv * b.roll > 0) b.rv *= -0.35; }
    // It is very hard to put on its side. Curbs, bumps, jumps, a jackknife, a knock: it leans, rocks and drops back. Only sliding sideways hard, at speed, for over a second, takes it past that
    // (bank: how the ground lies under it, so that a hillside is not a lean)
    const bank = Math.atan2(clamp(gl - gr, -1.6, 1.6), 2 * HW), q = b.roll - bank, fast = Math.hypot(b.vx, b.vz); b.risk = clamp((b.risk || 0) + (d && Math.abs(lat) > 6.2 && fast > 13 && Math.abs(q) > 0.2 ? h * C.tip : -2.5 * h), 0, 1.4);
    if (!b.over && b.risk < 1.15 && !(b.shoved > 0 && !d)) { b.rv -= q * 9 * h; if (Math.abs(q) > LEAN) { b.roll = bank + Math.sign(q) * LEAN; if (b.rv * q > 0) b.rv *= -0.25; } }
    if (!b.over && Math.abs(b.roll - bank) > 0.95) { b.over = true; b.risk = 0; on.over?.(); }
    fx = Math.sin(b.yaw); fz = Math.cos(b.yaw); if (d) {
      ball(d); for (let i = 0; i < 2; i++) { const tx = b.x + fx * LEN, tz = b.z + fz * LEN, ex = H.x - tx, ez = H.z - tz, rx = fx * (LEN - CG), rz = fz * (LEN - CG), k11 = 1 / M + rz * rz / I, k22 = 1 / M + rx * rx / I, k12 = -rx * rz / I, det = k11 * k22 - k12 * k12, px = (k22 * ex - k12 * ez) / det, pz = (k11 * ez - k12 * ex) / det; if (!i) b.stretch = Math.hypot(ex, ez); const t = (rz * px - rx * pz) / I; b.x += px / M + (Math.sin(b.yaw) - Math.sin(b.yaw + t)) * CG; b.z += pz / M + (Math.cos(b.yaw) - Math.cos(b.yaw + t)) * CG; b.yaw += t; fx = Math.sin(b.yaw); fz = Math.cos(b.yaw); }
      b.pitch += (Math.asin(clamp((H.y - BALL.y - b.y) / LEN, -0.7, 0.7)) - b.pitch) * ease(40, h);
    } else { const f = ground(b.x + fx * LEN * 0.6, b.z + fz * LEN * 0.6); b.pitch += (Math.atan2(f - b.y, LEN * 0.6) * (b.over ? 0.4 : 1) - b.pitch) * ease(14, h); }
    // ---- walls, trees, houses
    collide(b.x, b.z, 0.95, hits); for (const q of hits) { const c = q.c; if (c && (c.soft || (c.type === 'circle' && c.r < 0.13) || b.y + 0.3 > c.top)) continue; b.x += q.nx * q.depth; b.z += q.nz * q.depth; const vn = b.vx * q.nx + b.vz * q.nz; if (vn < 0) { b.vx -= 1.25 * vn * q.nx; b.vz -= 1.25 * vn * q.nz; if (vn < -1.2) on.hit?.(-vn); } }
  }

  // ---- off the ground, all of it: it goes over and over, and comes down on its side
  function toss(vx, vy, vz) { b.fly = { p: rnd(4) + 3, r: rnd(5), y: rnd(3), t: 0 }; b.vx = vx; b.vy = vy; b.vz = vz; }
  function tumble(h, G) { const f = b.fly; f.t += h; if (f.free !== false) { b.vy -= G * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; } b.pitch += f.p * h; b.roll += f.r * h; b.yaw += f.y * h; const g = ground(b.x, b.z); if (f.free !== false && b.y < g + 0.5 && b.vy < 0) { on.hit?.(-b.vy); if (b.vy < -5 && !f.bounced) { f.bounced = true; b.y = g + 0.5; b.vy *= -0.32; b.vx *= 0.55; b.vz *= 0.55; f.p *= 0.6; return; } b.fly = null; b.y = g + 0.2; b.vy = 0; b.pitch = 0; b.roll = Math.random() < 0.5 ? 1.5 : -1.5; b.rv = 0; b.over = true; } }
  const right = () => { b.risk = b.shoved = 0; b.roll = b.rv = b.pitch = b.vy = 0; b.over = false; b.fly = null; b.y = ground(b.x, b.z); b.w = 0; };
  return { b, H, ball, tip, set, behind, step, toss, right, weigh };
}
