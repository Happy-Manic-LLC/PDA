// Go-kart test: the monster truck's anchors. Four launchers on the corners of its frame fire steel spikes on chains into the ground, and
// there it stays: it rocks, it leans into the wind and it jumps on its springs, but it does not leave. An EF5 right over it can break
// one of the chains. The other three hold; it swings about on them. A broken one is gone until REBUILD.
import * as THREE from 'three';
import { rideOf } from './tune.js';
import * as W from './world.js';
import { Parts } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, ease = (r, dt) => 1 - Math.exp(-r * dt);
export const PAY = [1500, 3000, 6000, 11000, 20000, 20000];   // straight over you, for each strength
// where the launchers are on it, and how far out and along the spikes go in (x = its left, z = forward)
const AT = [[0.92, 1.02, 2.5], [-0.92, 1.02, 2.5], [0.92, 1.02, -2.4], [-0.92, 1.02, -2.4]], OUT = [[2.75, 4.35], [-2.75, 4.35], [2.75, -4.25], [-2.75, -4.25]], LINKS = 22, AT2 = [[0.52, 1.78, 2.42], [-0.52, 1.78, 2.42], [0.52, 1.74, -2.56], [-0.52, 1.74, -2.56]];          // (AT2 = FLIP TOP's, under its bumpers)

export function buildAnchor(scene, { T, d, S, storm, fx, gear, mat, rig, view, rumble, on }) {
  const s = { on: false, t: 0, back: 0, lost: [false, false, false, false], can: false, best: 1e9, ef: 0, pull: 0, x: 0, z: 0, yaw: 0, ox: 0, oz: 0, oy: 0, vx: 0, vz: 0, vy: 0, rs: 0, snap: null, paid: false, kick: 0 };
  const spikes = AT.map(() => ({ u: 0, x: 0, y: 0, z: 0, out: false })), V = new THREE.Vector3(), P = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), D = new THREE.Vector3(), prev = new THREE.Vector3(), B = new THREE.Vector3();
  const guns = [AT, AT2].map((A) => { const K = new Parts(); A.forEach(([x, y, z], i) => { const a = Math.sign(x), f = Math.sign(z); if (A === AT2) { K.cyl(0.07, 0.085, 0.34, '#1a1b1e', [x + a * 0.04, y - 0.03, z + f * 0.03, f * 0.95, 0, -a * 0.62], 12).cyl(0.09, 0.09, 0.05, '#9fe60a', [x + a * 0.11, y - 0.12, z + f * 0.14, f * 0.95, 0, -a * 0.62], 14).box(0.14, 0.12, 0.14, '#26282d', [x, y + 0.07, z]); return; } K.cyl(0.11, 0.13, 0.5, '#33373c', [x + a * 0.06, y - 0.05, z + f * 0.04, f * 0.95, 0, -a * 0.62], 10).cyl(0.14, 0.14, 0.07, '#ffc81e', [x + a * 0.17, y - 0.19, z + f * 0.2, f * 0.95, 0, -a * 0.62], 10).box(0.24, 0.16, 0.24, '#8d949b', [x, y + 0.1, z]); }); K.box(0.16, 0.1, 0.34, '#33373c', [0, 0.86, -2.62]).cyl(0.035, 0.05, 0.1, '#c9ccd0', [0, 0.92, -2.78], 10).ball(0.075, '#e9ecee', [0, 0.98, -2.78], 2); const m = K.mesh(mat); m.castShadow = false; return m; });
  const chainG = new THREE.TorusGeometry(0.075, 0.021, 5, 8); chainG.scale(1, 1.5, 1); const chain = new THREE.InstancedMesh(chainG, new THREE.MeshLambertMaterial({ color: '#aeb4ba', emissive: '#22262a' }), LINKS * 4); chain.frustumCulled = false; chain.count = 0; chain.castShadow = true; scene.add(chain);
  const spikeG = (() => { const K = new Parts(); K.cyl(0.055, 0.055, 0.62, '#d9dde0', [0, 0.16, 0], 8).cyl(0.055, 0.005, 0.32, '#8d949b', [0, -0.31, 0], 8).cyl(0.15, 0.15, 0.05, '#ffc81e', [0, 0.4, 0], 10).box(0.24, 0.03, 0.03, '#8d949b', [0, -0.05, 0]); return K.bake(); })(), spike = new THREE.InstancedMesh(spikeG, mat, 4); spike.frustumCulled = false; spike.count = 0; scene.add(spike);
  const truck = () => d.big && !d.tank, corner = (i, o) => rig().group.localToWorld(o.set(...(d.flip ? AT2 : AT)[i])), left = () => s.lost.filter((q) => !q).length;

  // ---------------------------------------------------------------- the button
  function press() { if (s.on) return release(); if (!s.can) { if (truck() && d.speed > 1.4) on.moving?.(); return false; } if (!left()) return false; Object.assign(s, { on: true, t: 0, best: 1e9, ef: 0, had: 0, pull: 0, x: d.x, z: d.z, yaw: d.yaw, ox: 0, oz: 0, oy: 0, vx: 0, vz: 0, vy: 0, rs: 0, snap: null, paid: false }); const sn = Math.sin(d.yaw), cs = Math.cos(d.yaw); spikes.forEach((q, i) => { const [a, f] = OUT[i]; q.out = !s.lost[i]; q.u = 0; q.x = d.x + a * cs + f * sn; q.z = d.z - a * sn + f * cs; q.y = W.heightAt(q.x, q.z); q.shot = false; }); on.down?.(); return true; }
  function release(quiet = false) { if (!s.on) return false; settle(); s.on = false; s.back = quiet ? 0 : 1; if (quiet) for (const q of spikes) q.out = false; else gear.winch({ x: d.x, y: d.y + 1, z: d.z }, 0.95); s.snap = null; on.up?.(); return true; }
  function snap() { if (!s.on || left() < 2) return false; const l = [0, 1, 2, 3].filter((i) => !s.lost[i] && spikes[i].out), w = storm.blowing(d.x, d.z), i = l.sort((a, b) => (spikes[a].x - d.x) * w.x + (spikes[a].z - d.z) * w.z - (spikes[b].x - d.x) * w.x - (spikes[b].z - d.z) * w.z)[0]; s.lost[i] = true; s.snap = { i, t: 0 }; corner(i, V); gear.snap(V); fx.spark(V.x, V.y, V.z, 14, '#ffd65a'); s.vy += rnd(1) > 0 ? 1.7 : -1.7; s.vx += w.x * 0.08; s.vz += w.z * 0.08; view.kick(10); view.c.shake = Math.max(view.c.shake || 0, 1.5 * T.cam.shake); rumble(1, 400); on.snapped?.(left()); return true; }
  const mend = () => { release(true); s.lost.fill(false); s.back = 0; };

  // ---------------------------------------------------------------- one step of the truck while it is down: the wheels may turn, the springs do as they like, and it stays
  function step(h, inp, monster) {
    const A = T.anchor, w = storm.blowing(d.x, d.z), blow = S.stage === 'down' ? clamp(w.s / 34, 0, 1.25) : 0, sn = Math.sin(s.yaw), cs = Math.cos(s.yaw), n = left(), t = (s.t += h), soft = 1 / Math.max(0.25, A.hold), three = n < 4 && s.lost.some((q, i) => q && !spikes[i].out || q), wl = w.x * cs - w.z * sn, wf = w.x * sn + w.z * cs, gust = blow * (0.65 + 0.35 * Math.sin(t * 2.3) + 0.3 * Math.sin(t * 5.1 + 1)); s.pull += (Math.max(blow, s.kick) - s.pull) * ease(5, h); s.kick = Math.max(0, s.kick - h * 1.4);
    // leaning into it, and thrown about on the springs
    d.rv += (clamp(wl * 0.42, -13, 13) * blow + (Math.sin(t * 8.3) * 9 + Math.sin(t * 13.1 + 2) * 6) * gust * Math.min(1.6, soft)) * h * (three ? 1.35 : 1); d.pv += (clamp(-wf * 0.2, -7, 7) * blow + (Math.sin(t * 7.1 + 1) * 5 + Math.sin(t * 11.7) * 4) * gust * Math.min(1.6, soft)) * h; d.vy += (7 * gust * Math.max(0, Math.sin(t * 6.2)) + 3.4 * blow) * h;
    // sideways, on the chains. With three of them there is a lot more slack
    const k = (three ? 13 : 150) * A.hold, c = three ? 1.5 : 9, wob = three ? 1 : 0.35; s.vx += (w.x * blow * wob * (0.7 + 0.5 * Math.sin(t * 1.9)) - k * s.ox - c * s.vx) * h; s.vz += (w.z * blow * wob * (0.7 + 0.5 * Math.sin(t * 2.3 + 1)) - k * s.oz - c * s.vz) * h; s.vy += ((Math.sin(t * 1.7) * 9 + wl * 0.35) * blow * (three ? 1 : 0.25) - (three ? 9 : 160) * A.hold * s.oy - (three ? 0.9 : 9) * s.vy) * h; s.ox += s.vx * h; s.oz += s.vz * h; s.oy += s.vy * h; const m = three ? 1.35 : 0.22, l = Math.hypot(s.ox, s.oz); if (l > m) { s.ox *= m / l; s.oz *= m / l; s.vx *= 0.4; s.vz *= 0.4; s.kick = Math.max(s.kick, 0.8); } if (Math.abs(s.oy) > 0.75) { s.oy = Math.sign(s.oy) * 0.75; s.vy *= -0.3; }
    d.vx = d.vz = d.w = 0; const base = d.y; monster.step(h, { ...inp, gas: 0, brake: 0, boost: 0, hand: false, turbo: false }); d.x = s.x + s.ox; d.z = s.z + s.oz; d.yaw = s.yaw + s.oy; const g = W.heightAt(d.x, d.z); if (d.y > g + 0.24) { d.y = g + 0.24; if (d.vy > 0) { d.vy = 0; s.kick = Math.max(s.kick, 0.6); } } if (!isFinite(d.y)) d.y = base; d.air = false; d.airTime = 0; d.over = 0; d.vx = s.vx * 0.2; d.vz = s.vz * 0.2; d.vf = d.vl = 0; d.speed = 0;
    // the pedals: the wheels go round, and that is all
    const gas = inp.dead ? 0 : inp.gas || 0, br = inp.dead ? 0 : inp.brake || 0; s.rs += (gas * rideOf(d).topSpeed * 0.8 - br * 7 - s.rs) * ease(gas || br ? 3 : 6, h); d.rearSpeed = s.rs; d.gas = gas; d.pGas = inp.gas || 0; d.slide = Math.abs(s.rs) * 0.5; for (const q of d.wheel) q.spin = s.rs; d.revs += (Math.max(0.1, gas) - d.revs) * ease(4, h); if (gas + br > 0.3) d.rv += Math.sin(t * 17) * 3 * h;
  }
  const settle = () => { d.vx = d.vz = d.w = 0; d.rearSpeed = 0; };

  // ---------------------------------------------------------------- every frame
  const from = new THREE.Vector3(), to = new THREE.Vector3();
  function links(i, a, b, sag, n0, wave = 0, n = LINKS) { let k = n0; const put = (u, o) => { o.lerpVectors(a, b, u); o.y -= Math.sin(u * Math.PI) * sag; if (wave) { const w = u * u * wave; o.x += Math.sin(s.snap.t * 17 + u * 7) * w; o.y += Math.sin(s.snap.t * 23 + u * 9 + 1) * w * 0.8; o.z += Math.cos(s.snap.t * 19 + u * 6) * w; } return o; }; put(0, prev); for (let j = 0; j < n; j++) { put((j + 1) / n, B); D.subVectors(B, prev); const len = D.length(); if (len < 1e-4) continue; Q.setFromUnitVectors(UP, D.divideScalar(len)); Q2.setFromAxisAngle(UP, j % 2 ? Math.PI / 2 : 0); Q.multiply(Q2); M.compose(P.addVectors(prev, B).multiplyScalar(0.5), Q, V.set(1, clamp(len / 0.17, 0.4, 1.9), 1)); chain.setMatrixAt(k++, M); prev.copy(B); } return k; }
  function update(dt, live) {
    if (truck()) { const g = guns[d.flip ? 1 : 0]; if (g.parent !== rig().group) rig().group.add(g); }
    if (s.on && (!truck() || S.hold)) release(true); s.can = truck() && live && !s.on && s.back <= 0 && !d.air && d.speed < 1.4 && !(d.over > 0) && !S.hold && left() > 0; if (s.back > 0) { s.back -= dt / 1; if (s.back <= 0) for (const q of spikes) q.out = false; }
    if (!s.on && s.back <= 0) { chain.count = spike.count = 0; return; } rig().group.updateMatrixWorld(true); let n = 0, k = 0;
    if (s.on && S.stage === 'down') { const near = S.near; if (s.t > 1) { if (near < s.best) { s.best = near; s.ef = clamp(S.ef, 0, 5); } if (!s.paid && s.best < 75 && near > s.best + 12) pay(); if (S.force >= 4.5 && near - S.real(2) * 0.6 < 15 && n < 1 && !s.lost.some(Boolean) && Math.random() < dt * 0.16 * T.anchor.snap / Math.max(0.2, T.anchor.hold)) snap(); } if (s.pull > 0.1) { gear.strain({ x: d.x, y: d.y + 1, z: d.z }, clamp(s.pull), dt); view.c.shake = Math.max(view.c.shake || 0, s.pull * 0.4 * T.cam.shake); } } else if (s.on && !s.paid && s.best < 75) pay();
    if (s.snap) s.snap.t += dt;
    spikes.forEach((q, i) => {
      if (!q.out) return; corner(i, from); const at = s.on ? clamp((s.t - 0.06 - i * 0.17) / 0.085) : 0; if (s.on) { if (at > 0 && !q.shot) { q.shot = true; gear.spike(from); view.kick(2.2); rumble(0.6, 90); d.pv += (i < 2 ? 0.35 : -0.35); d.rv += (i % 2 ? -0.35 : 0.35); fx.burst(from.x, from.y - 0.3, from.z, 1, 1.5); } if (at >= 1 && !q.in) { q.in = true; fx.burst(q.x, q.y + 0.1, q.z, W.surfAt(q.x, q.z), 6); } q.u = at; } else { q.in = false; q.u = clamp(s.back); }
      if (q.u <= 0) return; to.set(q.x, q.y + 0.22, q.z); const cut = s.lost[i]; if (!cut || !s.snap || s.snap.i !== i) to.lerpVectors(from, to, q.u);
      // the spike stays where it went in, leaning back along its chain
      D.subVectors(from, to).normalize(); D.y += 0.25; D.normalize(); Q.setFromUnitVectors(UP, D); M.compose(V.copy(to), Q, ONE); spike.setMatrixAt(k++, M);
      if (cut) { if (s.snap?.i === i) { const w = storm.blowing(d.x, d.z), f = Math.min(1, s.snap.t * 6), l = 1.9, sp = Math.max(1, w.s), hang = clamp(1 - w.s / 9); to.set(from.x + w.x / sp * l * (1 - hang), from.y - 0.25 - 0.75 * hang, from.z + w.z / sp * l * (1 - hang)); n = links(i, from, to, 0.1, n, (0.75 * Math.exp(-s.snap.t * 0.35) + 0.2 * clamp(w.s / 25)) * f, 13); } return; }
      const taut = s.on ? clamp(0.25 + s.pull * 1.1 + (s.t < 1.4 ? 0.7 : 0)) : 0.6; n = links(i, from, to, 0.34 * (1 - taut) + Math.sin(s.t * 31 + i * 2) * 0.03 * s.pull, n);
    });
    chain.count = n; spike.count = k; if (n) chain.instanceMatrix.needsUpdate = true; if (k) spike.instanceMatrix.needsUpdate = true;
  }
  // it has gone by: how near its middle came, and how strong it was
  function pay() { s.paid = true; const near = Math.max(0, s.best), over = near < Math.max(7, S.r * 0.6), k = over ? 1 : clamp(1 - (near - 5) / 66) ** 1.5; const pts = Math.round(PAY[s.ef] * k / 50) * 50; if (pts - s.had >= 100) { on.passed?.({ pts: pts - s.had, near: Math.round(near), ef: s.ef, over }); s.had = pts; } s.best = 1e9; if (S.stage === 'down') s.paid = false; }
  return { s, press, release, snap, mend, step, update, get left() { return left(); } };
}
