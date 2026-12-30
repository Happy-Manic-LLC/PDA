// Go-kart test: the TWISTER-COLA STORM PROBE. A dozen soda bottles strapped together, two antennas, a propeller and some lights.
// It is waiting somewhere when a storm starts. Drive into it slowly and it is on the back of the kart or in the truck's bed (the
// tank pushes it); stop and press the button and it is on the ground. If the tornado goes over it, up it goes: you get the picture
// from inside, a printout, and points for how strong it was and how near the middle it went. If not, it falls over, and you can try again.
import * as THREE from 'three';
import * as W from './world.js';
import { Parts, canvasTex } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (k = 1) => (Math.random() * 2 - 1) * k, HIGH = 0.78;
export const WORTH = [4000, 6000, 9000, 14000, 20000, 20000];          // straight through the middle of it, for each strength
const SEAT = { kart: [0, 0.62, -1.18, 0.62], truck: [0, 2.02, -1.95, 1.1] };          // where it rides, and how big

export function buildProbe(scene, { T, d, S, storm, fx, sound, phone, mat, rig, on }) {
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  { const P = new Parts(), GL = ['#6b2f12', '#7a3514', '#3f7a35', '#6b2f12', '#8a4a1c', '#2f6a5a', '#6b2f12', '#7a3514', '#3f7a35']; const bottle = (x, z, c) => { P.cyl(0.15, 0.15, 0.86, c, [x, 0.45, z], 9).cyl(0.055, 0.15, 0.3, c, [x, 1.03, z], 9).cyl(0.055, 0.055, 0.12, c, [x, 1.23, z], 8).cyl(0.075, 0.075, 0.06, '#d8b13a', [x, 1.31, z], 8); };
    bottle(0, 0, '#6b2f12'); for (let i = 0; i < 6; i++) bottle(Math.cos(i / 6 * 6.283) * 0.33, Math.sin(i / 6 * 6.283) * 0.33, GL[i]); for (let i = 0; i < 6; i++) bottle(Math.cos((i + 0.5) / 6 * 6.283) * 0.46, Math.sin((i + 0.5) / 6 * 6.283) * 0.46, GL[(i + 3) % 9]);
    P.cyl(0.63, 0.63, 0.05, '#c9ccd0', [0, 0.12, 0], 18).cyl(0.63, 0.63, 0.05, '#c9ccd0', [0, 0.84, 0], 18).box(0.1, 0.16, 0.08, '#4a4d52', [0.62, 0.84, 0]).cyl(0.012, 0.018, 1.5, '#d9dde0', [0.3, 1.75, 0.2, 0.14, 0, -0.1], 5).cyl(0.012, 0.018, 1.15, '#d9dde0', [-0.28, 1.6, -0.22, -0.12, 0, 0.16], 5).ball(0.05, '#c5392c', [0.375, 2.5, 0.3], 1).ball(0.05, '#c5392c', [-0.37, 2.17, -0.29], 1).cyl(0.02, 0.03, 0.5, '#4a4d52', [0, 1.6, 0], 6);
    const m = P.mesh(mat); m.castShadow = true; g.add(m); }
  { const t = canvasTex(512, 128, (x) => { x.fillStyle = '#b81c1c'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#f6efdc'; x.fillRect(0, 9, 512, 5); x.fillRect(0, 114, 512, 5); x.textAlign = 'center'; for (const u of [0, 256]) { x.fillStyle = '#f6efdc'; x.font = 'italic 44px Impact, sans-serif'; x.fillText('TWISTER-COLA', u + 128, 62, 236); x.fillStyle = '#ffc81e'; x.font = '30px Impact, sans-serif'; x.fillText('STORM PROBE', u + 128, 99, 220); } }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.635, 0.635, 0.44, 22, 1, true), new THREE.MeshLambertMaterial({ map: t })); b.position.y = 0.48; g.add(b); }
  const prop = new THREE.Group(); prop.position.y = 1.86; g.add(prop); { const P = new Parts(); P.box(0.62, 0.015, 0.09, '#ffc81e', [0, 0, 0, 0.35]).box(0.09, 0.015, 0.62, '#ffc81e', [0, 0, 0, 0, 0, 0.35]).ball(0.045, '#4a4d52', null, 1); prop.add(P.mesh(mat)); }
  const lamps = ['#ff2a1c', '#46ff62', '#ffd23a'].map((c, i) => { const a = i / 3 * 6.283 + 0.5, m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(Math.cos(a) * 0.62, 0.95, Math.sin(a) * 0.62); m.userData.c = new THREE.Color(c); g.add(m); return m; });
  // so that you can find it: an orange weather balloon on a string, tied to it
  const sky = new THREE.Group(); scene.add(sky); sky.visible = false; { const P = new Parts(); P.ball(1.5, '#ff7a1a', [0, 15, 0, 0, 0, 0, 1, 1.12, 1], 3).cyl(0.02, 0.2, 0.3, '#d9560c', [0, 13.3, 0], 8).cyl(0.025, 0.025, 11.6, '#f6efdc', [0, 7.5, 0], 4).box(1.1, 0.34, 0.03, '#f6efdc', [0, 11.6, 0]); const m = P.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#7a2a00', emissiveIntensity: 0.4 })); sky.add(m); }

  // wait = where it was left for you; ride = on the back of what you drive; down = put down by you; caught = the tornado is on it; up = in it; over = it is done with
  const s = { st: 'none', x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, tilt: 0, fall: 0, t: 0, where: '', touched: false, best: 1e9, near: false, cool: 0, cam: 0, got: null, a: 0, up: 0, hint: 0 }, hits = [], spin = { v: 0 }, Q = new THREE.Vector3();
  const eye = new THREE.PerspectiveCamera(74, 4 / 3, 0.3, 300), clear = (x, z) => !W.collide(x, z, 1.1, hits).length;
  function settleAt(x, z) { let q = [x, z]; for (let i = 0; i < 40 && !clear(q[0], q[1]); i++) { const a = i * 2.4, l = 0.6 + i * 0.18; q = [x + Math.cos(a) * l, z + Math.sin(a) * l]; } s.x = q[0]; s.z = q[1]; s.y = W.heightAt(s.x, s.z); }
  function begin() { const l = S.region.probe.map((p) => ({ p, l: Math.hypot(p[0] - d.x, p[1] - d.z) })).filter((o) => o.p[2] !== s.where && (!d.tank || o.p[2] !== 'BEHIND THE SHED')), ok = l.filter((o) => o.l > 30 && o.l < 260), q = (ok.length ? ok : l)[(Math.random() * (ok.length || l.length)) | 0].p; Object.assign(s, { st: 'wait', vx: 0, vz: 0, yaw: rnd(3), tilt: 0, fall: 0, t: 0, where: q[2], touched: false, best: 1e9, near: false, cool: 0, cam: 0, got: null, tries: 0 }); settleAt(q[0], q[1]); g.scale.setScalar(1); on.waiting?.(s.where); }
  function reset() { s.st = 'none'; s.cam = 0; g.visible = sky.visible = false; }
  const seat = () => (d.big ? SEAT.truck : SEAT.kart);
  function drop() {
    if (s.st !== 'ride') return false; if (d.speed > 2.4 || d.air) { on.fast?.(); return false; } const back = d.big ? 4 : 1.95, sn = Math.sin(d.yaw), cs = Math.cos(d.yaw); let x = d.x - sn * back, z = d.z - cs * back; for (const [a, l] of [[0, 0], [1, 0.8], [-1, 0.8], [1, 1.8], [-1, 1.8]]) { const u = d.x - sn * back + cs * a * l, v = d.z - cs * back - sn * a * l; if (clear(u, v)) { x = u; z = v; break; } }
    Object.assign(s, { st: 'down', x, z, y: W.heightAt(x, z), vx: 0, vz: 0, tilt: 0, fall: 0, yaw: d.yaw, touched: true, best: 1e9, cool: 1.6, t: 0 }); g.scale.setScalar(1); sound.knock('can', 0.5); on.dropped?.(); return true;
  }
  function launch() {
    const e = clamp(S.ef, 0, 5), q = clamp(1 - Math.max(0, s.best - 2.5) / (S.r * 0.6)), pts = Math.round(Math.max(1000, WORTH[e] * lerp(0.35, 1, q)) / 50) * 50; s.st = 'up'; s.t = 0; s.cam = T.storm.cam; s.a = Math.atan2(s.x - S.x, s.z - S.z); s.up = 0; s.r0 = Math.hypot(s.x - S.x, s.z - S.z); s.got = { ef: e, mph: storm.mph(), close: Math.max(0, Math.round(s.best)), pts }; on.launched?.(s.got);
  }
  function miss() { const near = !s.near && s.best < S.r * 1.6 + 8; if (s.fall === 0) s.fall = 0.01; s.lie = Math.atan2(s.x - S.x, s.z - S.z); s.tries++; const best = s.best; s.best = 1e9; if (near) { s.near = true; on.near?.(Math.round(best), 1000 + 250 * clamp(S.ef, 0, 4)); } else on.missed?.(); }

  function update(dt, live, cam) {
    if (s.cam > 0) s.cam -= dt; if (s.st === 'none' || s.st === 'over') { g.visible = sky.visible = false; return; } s.t += dt; s.cool -= dt; const wind = storm.blowing(s.x, s.z), l = Math.hypot(s.x - d.x, s.z - d.z); spin.v += ((s.st === 'up' ? 40 : 4 + wind.s * 2 + S.gust * 9) - spin.v) * Math.min(1, dt * 2); prop.rotation.y += spin.v * dt; lamps.forEach((m, i) => m.material.color.copy(m.userData.c).multiplyScalar((s.t * 1.7 + i / 3) % 1 < 0.4 ? 1 : 0.13));
    const held = !!S.hold;
    if (s.st === 'ride') {
      const p = seat(); rig().group.localToWorld(Q.set(p[0], p[1], p[2])); g.position.copy(Q); g.quaternion.copy(rig().group.quaternion); g.scale.setScalar(p[3] * clamp(s.t * 5, 0.3, 1)); s.x = Q.x; s.y = Q.y; s.z = Q.z; g.visible = true; sky.visible = false; if (d.tank) { s.st = 'down'; s.touched = true; g.scale.setScalar(1); settleAt(d.x - Math.sin(d.yaw) * 7, d.z - Math.cos(d.yaw) * 7); }
      if (storm.gone()) s.st = 'over'; return;
    }
    if (s.st === 'wait' || s.st === 'down') {
      // ---- you, driving into it
      const big = d.big, hw = (d.tank ? 1.9 : big ? 1.15 : 0.62) + 0.6, hl = (d.tank ? 3.9 : big ? 2.6 : 0.95) + 0.6, sn = Math.sin(d.yaw), cs = Math.cos(d.yaw), dx = s.x - d.x, dz = s.z - d.z, a = dx * cs - dz * sn, b = dx * sn + dz * cs;
      if (live && !held && l < 9 && Math.abs(a) < hw + 0.25 && Math.abs(b) < hl + 0.25 && Math.abs(d.y - s.y) < 2.5) {
        if (!d.tank && d.speed < 7.5 && s.cool <= 0) { s.st = 'ride'; s.t = 0; s.touched = true; s.fall = s.tilt = 0; sound.knock('can', 0.7); on.picked?.(); return; }
        if (Math.abs(a) < hw && Math.abs(b) < hl && (d.tank || s.cool <= 0)) { const px = hw - Math.abs(a), pz = hl - Math.abs(b), nx = px < pz ? Math.sign(a) * cs : Math.sign(b) * sn, nz = px < pz ? -Math.sign(a) * sn : Math.sign(b) * cs, p = Math.min(px, pz); s.x += nx * p; s.z += nz * p; const rel = (d.vx - s.vx) * nx + (d.vz - s.vz) * nz; if (rel > 0) { s.vx += nx * rel * 1.12; s.vz += nz * rel * 1.12; if (rel > 2 && s.cool <= 0) { sound.knock('can', clamp(rel / 9)); s.cool = 0.3; if (!d.tank) on.bumped?.(); } } if (!s.touched) { s.touched = true; on.pushed?.(); } if (s.st === 'wait') { s.st = 'down'; s.best = 1e9; } }
      }
      const v = Math.hypot(s.vx, s.vz); if (v > 0.02) { const f = Math.min(1, (d.tank ? 5 : 7) * dt / v); s.vx -= s.vx * f; s.vz -= s.vz * f; s.x += s.vx * dt; s.z += s.vz * dt; s.yaw += v * 0.1 * dt; for (const h of W.collide(s.x, s.z, 0.62, hits)) { s.x += h.nx * h.depth; s.z += h.nz * h.depth; const n = s.vx * h.nx + s.vz * h.nz; if (n < 0) { s.vx -= n * h.nx * 1.4; s.vz -= n * h.nz * 1.4; } } }
      s.y = W.heightAt(s.x, s.z); if (s.fall > 0 && s.fall < 1) { s.fall = Math.min(1, s.fall + dt * 2.2); if (s.fall >= 1) sound.knock('can', clamp(1 - l / 60)); }
      // ---- the tornado, coming over it
      if (s.st === 'down' && s.touched && S.stage === 'down' && !held) { const n = Math.hypot(s.x - S.x, s.z - S.z); if (n < s.best) s.best = n; if (n < S.r * 0.62) { s.in = (s.in || 0) + dt; if (n < 3 || n > s.best + 0.4 || s.in > 2.2) { s.in = 0; launch(); return; } } else s.in = 0; if (s.best < 95 && n > s.best + 16 && n > S.r) miss(); }
      if (s.st === 'down' && s.touched && S.stage === 'rope' && s.best < 1e8) { miss(); }
      const shake = clamp(wind.s / 20) * 0.08; s.tilt = s.fall * s.fall * 1.48; g.position.set(s.x, s.y + Math.sin(s.tilt) * 0.55, s.z); g.rotation.set(0, 0, 0); g.rotateOnAxis(Q.set(Math.cos(s.lie || 0), 0, -Math.sin(s.lie || 0)), s.tilt + Math.sin(s.t * 31) * shake); g.rotateY(s.yaw); g.scale.setScalar(1); g.visible = l < 160; sky.visible = S.stage !== 'calm' && (s.st === 'wait' || l > 14); sky.position.set(s.x, s.y, s.z); sky.rotation.set(clamp(wind.z * 0.03 + S.gust * 0.12, -0.6, 0.6), Math.sin(s.t * 0.6) * 0.5, clamp(-wind.x * 0.03 - S.gust * 0.1, -0.6, 0.6)); sky.scale.setScalar(1 + clamp(l / 160) * 0.8);
      if (storm.gone()) { s.st = 'over'; }
      return;
    }
    // ---- in it: round and round, up out of sight
    s.a += 2.9 * dt; s.up = Math.min(1, s.up + dt / 6.5); const e = s.up * s.up * (3 - 2 * s.up), r = lerp(s.r0, Math.max(S.r * 0.2 + 4, S.girth(e * 46) + 2.5), clamp(s.t * 0.8)); s.x = S.x + Math.sin(s.a) * r; s.z = S.z + Math.cos(s.a) * r; s.y = S.y + 1 + e * 46; g.position.set(s.x, s.y, s.z); g.rotation.set(Math.sin(s.t * 2.1) * 0.7, s.t * 5, Math.cos(s.t * 1.7) * 0.7); g.visible = true; sky.visible = false; if (s.up >= 1 || S.stage !== 'down') { s.st = 'over'; g.visible = false; }
  }
  // what it sees in there: turning, looking across the funnel and a little down
  function lens() { const a = s.a, w = s.t; eye.position.set(s.x - Math.sin(a) * 1.2, s.y + 1.4, s.z - Math.cos(a) * 1.2); eye.up.set(Math.sin(w * 1.3) * 0.5, 1, Math.cos(w * 1.1) * 0.5).normalize(); const q = a + 2.5 + Math.sin(w * 0.9) * 0.6; eye.lookAt(s.x + Math.sin(q) * 10, s.y - 4.5 + Math.sin(w * 1.7) * 3, s.z + Math.cos(q) * 10); eye.updateMatrixWorld(); return eye; }
  return { s, begin, reset, drop, update, lens, group: g, get carrying() { return s.st === 'ride'; }, get filming() { return s.cam > 0 && s.st === 'up'; }, get way() { return s.st === 'wait' ? { x: s.x, z: s.z, far: Math.hypot(s.x - d.x, s.z - d.z), show: true, probe: true } : null; },
    // for the panel
    here() { if (s.st === 'none' || s.st === 'over') begin(); const f = d.tank ? 9 : d.big ? 8 : 5; Object.assign(s, { st: 'wait', vx: 0, vz: 0, fall: 0, touched: false, best: 1e9 }); settleAt(d.x + Math.sin(d.yaw) * f, d.z + Math.cos(d.yaw) * f); } };
}
