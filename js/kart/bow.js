// Go-kart test: the bow off the garage door, in I MUST MONSTER TRUCK! The truck takes it along on its nose, where it is in the way of
// most of what there is to see. When the truck lands it slips off, flutters, and is a thing on the driveway: wind moves it, a kart kicks
// it, a tornado has it. A tire goes over it once and it is flat, with a track across. Nobody keeps it: next time the game starts it is gone.
import * as THREE from 'three';
import { makeBow } from './reveal.js';
import { G } from './garageplan.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, R = Math.random;
const SIZE = 1.5, LYING = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), UP = new THREE.Vector3(0, 1, 0);          // (it faces +z; on its back it faces up)

export function buildBow(scene, { d, fx, sound, phone, heightAt, air, both, rigs, view }) {
  const u = { uTrack: { value: new THREE.Vector4(0, 1, 0, 0) } }, mat = new THREE.MeshLambertMaterial({ vertexColors: true });          // (uTrack = which way the tire went, how far off the middle, and whether one did)
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTrack = u.uTrack; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform vec4 uTrack;').replace('#include <color_fragment>', `#include <color_fragment>
      if (uTrack.w > 0.0) { float off = vAt.x * uTrack.y - vAt.y * uTrack.x - uTrack.z, al = vAt.x * uTrack.x + vAt.y * uTrack.y, in1 = 1.0 - smoothstep(0.31, 0.35, abs(off)); float bar = step(0.46, fract(al * 4.6 + abs(off) * 3.4)) * step(0.025, abs(off)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.19, 0.11, 0.06), vec3(0.03, 0.022, 0.016), bar), in1 * uTrack.w * mix(0.5, 0.94, bar)); }`);
  };
  const g = makeBow(mat); g.visible = false; scene.add(g); g.traverse((m) => { m.castShadow = true; m.receiveShadow = true; });
  const s = { st: 'none', t: 0, flat: 0, want: 0, spin: 0, who: null, side: 1 }, p = g.position, v = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), n = new THREE.Vector3(), a = new THREE.Vector3(), w = { x: 0, z: 0, up: 0 };
  const scale = () => { const f = s.flat; g.scale.set(SIZE * (1 + 0.14 * f), SIZE * (1 + 0.1 * f), SIZE * (1 - 0.91 * f)); }, lift = () => 0.07 + 0.02 * s.flat;
  function none() { s.st = 'none'; g.visible = false; u.uTrack.value.w = 0; s.flat = s.want = 0; }
  // on the nose of whichever it is: over the bonnet and the windscreen, leaning back
  function nose(out, turn) { const r = rigs[s.who]?.group; if (!r) return false; r.updateMatrixWorld(true); r.getWorldQuaternion(turn); out.set(0, 2.45, 2.62).applyQuaternion(turn).add(r.getWorldPosition(a)); return true; }
  // it has come through the door and the bow has come with it
  function ride(who) { none(); s.st = 'ride'; s.who = who; s.t = 0; s.side = R() < 0.5 ? -1 : 1; g.visible = true; }
  function drop() { if (s.st !== 'ride') return; s.st = 'fall'; s.t = 0; v.set(d.vx * 0.9 + s.side * 1.1, 2.6, d.vz * 0.3 + 0.5); s.spin = s.side * 1.4; sound.cloth?.(); }
  // (the film of it was skipped: it has landed already)
  function lay(x = G.DX + 1.1, z = G.OUT.z + 3.9) { none(); s.st = 'lie'; g.visible = true; p.set(x, heightAt(x, z), z); v.set(0, 0, 0); settle(0.5 + R() * 0.5, 1); scale(); }
  function settle(yaw, k) { const e = 0.5, x = heightAt(p.x + e, p.z) - heightAt(p.x - e, p.z), z = heightAt(p.x, p.z + e) - heightAt(p.x, p.z - e); n.set(-x, 2 * e, -z).normalize(); q.setFromUnitVectors(UP, n).multiply(q2.setFromAxisAngle(UP, yaw)).multiply(LYING); g.quaternion.slerp(q, k); }
  const yawOf = () => { a.set(0, 1, 0).applyQuaternion(g.quaternion); return Math.atan2(-a.x, -a.z); };

  function trucks(dt) {
    for (const c of both()) {
      const S = Math.sin(c.yaw), C = Math.cos(c.yaw), x = p.x - c.x, z = p.z - c.z; if (Math.abs(x) > 7 || Math.abs(z) > 7) continue; const lx = x * C - z * S, lz = x * S + z * C, hi = p.y - c.y, sp = Math.hypot(c.vx, c.vz), big = c.big || c.tank;
      // in the air, or standing up: the front of the truck has it, and takes it along
      if (s.st === 'fall') { const L = big ? 3.5 : 1.6; if (big && Math.abs(lx) < 2.4 && lz > 0 && lz < L && hi > 0.9 && hi < 3.3) { const k = L - lz; p.x += S * k; p.z += C * k; const f = v.x * S + v.z * C, t = c.vx * S + c.vz * C; if (f < t) { v.x += S * (t - f); v.z += C * (t - f); } } continue; }
      if (c.air || Math.abs(hi) > 1.4) continue;
      if (!big) { if (Math.hypot(lx, lz) < 1.75 && sp > 1) { const k = s.flat > 0.5 ? 0.35 : 0.8; v.x = c.vx * k + C * Math.sign(lx || 1) * 1.2; v.z = c.vz * k - S * Math.sign(lx || 1) * 1.2; v.y = s.flat > 0.5 ? 0.5 : 1.2 + sp * 0.12; s.spin = Math.sign(lx || 1) * (1 + sp * 0.2); if (s.t > 0.4) sound.cloth?.(); s.t = 0; } continue; }
      for (const wz of c.tank ? [-2.4, -0.8, 0.8, 2.4] : [-1.95, 1.95]) for (const wx of [-1.42, 1.42]) {
        const ox = lx - wx, oz = lz - wz; if (Math.hypot(ox, oz * 0.8) > 1.42 || sp < 0.35) continue;
        v.x += (c.vx * 0.22 - v.x) * Math.min(1, dt * 9); v.z += (c.vz * 0.22 - v.z) * Math.min(1, dt * 9); if (s.want) continue; s.want = 1; sound.sfx?.play?.('trash_can_crush', { volume: 0.3, rate: 1.3, secs: 0.35, position: p }); sound.cloth?.(); for (let i = 0; i < (phone ? 4 : 9); i++) fx.emit(p.x + (R() - 0.5) * 2, p.y + 0.15, p.z + (R() - 0.5) * 2, (R() - 0.5) * 2, 0.6 + R(), (R() - 0.5) * 2, ['#cbbfa9', '#b8a98e'][i % 2], 0.25, 0.8, { puff: 1, gr: 1.6, a: 0.3, f: 1.2 });
        // the way the tire went, seen from the bow
        q.copy(g.quaternion).invert(); a.set(S, 0, C).applyQuaternion(q); const l = Math.hypot(a.x, a.y) || 1, tx = a.x / l, ty = a.y / l; a.set(C * -ox, 0, -S * -ox).applyQuaternion(q).divideScalar(SIZE); u.uTrack.value.set(tx, ty, clamp(a.x * ty - a.y * tx, -0.55, 0.55), 1);
      }
    }
  }

  function update(dt) {
    if (s.st === 'none') return; s.t += dt; const t = s.t;
    if (s.st === 'ride') { if (!nose(n, q)) return; const k = sm(t / 0.16); p.set(G.DX + (n.x - G.DX) * k, G.DH / 2 + (n.y - G.DH / 2) * k, G.z1 + (n.z - G.z1) * k); q.multiply(q2.setFromEuler(new THREE.Euler(-0.42 * k + 0.07 * Math.sin(t * 31), 0.1 * Math.sin(t * 23), 0.13 * k))); g.quaternion.copy(q); g.scale.setScalar(2.05 + (SIZE + 0.18 - 2.05) * k); return; }
    air?.(p.x, p.z, w); const blow = Math.hypot(w.x, w.z), light = s.flat > 0.5 ? 0.55 : 1, floor = heightAt(p.x, p.z) + lift();
    if (s.flat !== s.want) { s.flat = clamp(s.flat + dt * 12); }
    if (s.st === 'fall') {
      // cloth and wire: it does not fall, it comes down. From side to side, turning over on the way
      const fl = sm(t / 0.5); v.y += (-9.5 + w.up * 1.5) * dt; v.y = Math.max(v.y, -2.3 - 3 * Math.max(0, 0.3 - t)); const k = Math.exp(-2.9 * dt); v.x = (v.x - w.x * 0.9 * light) * k + w.x * 0.9 * light; v.z = (v.z - w.z * 0.9 * light) * k + w.z * 0.9 * light;
      p.addScaledVector(v, dt); p.x += Math.cos(t * 5.2) * 1.5 * fl * dt * s.side; trucks(dt); q2.setFromAxisAngle(UP, s.spin * dt); g.quaternion.premultiply(q2);
      const near = clamp(1 - (p.y - floor) / 2.2); settle(yawOf() + Math.sin(t * 5.2) * 0.2, clamp((1.2 + 7 * near) * dt)); a.set(Math.cos(t * 1.3), 0, Math.sin(t * 1.3)); q2.setFromAxisAngle(a, Math.cos(t * 5.2 + 0.6) * 1.7 * (1 - near) * dt * (1 + blow * 0.12)); g.quaternion.premultiply(q2);
      scale(); const f2 = heightAt(p.x, p.z) + lift(); if (p.y <= f2) { p.y = f2; if (t > 0.35 && w.up < 7) { s.st = 'lie'; s.t = 0; v.y = 0; v.x *= 0.4; v.z *= 0.4; fx.burst(p.x, p.y, p.z, 3, 1.4); if (!s.heard || R() < 0.5) sound.knock?.('wood', 0.12); s.heard = true; } } return;
    }
    // on the ground. What it takes to move it: a real wind, or somebody
    trucks(dt); if (v.y > 0.4) { s.st = 'fall'; s.t = 0.3; return; } const pull = Math.max(0, blow * light - 5.5), up = w.up * light;
    if (up > 6 || pull > 9) { s.st = 'fall'; s.t = 0.2; v.set(w.x * 0.35, 1.5 + up * 0.35 + R() * 2, w.z * 0.35); s.spin = (R() - 0.5) * 7; return; }
    if (pull > 0) { v.x += w.x / blow * pull * 0.8 * dt; v.z += w.z / blow * pull * 0.8 * dt; } const k = Math.exp(-(pull > 0 ? 0.8 : 4.5) * dt); v.x *= k; v.z *= k; v.y = 0; const go = Math.hypot(v.x, v.z);
    if (go > 0.02) { p.x += v.x * dt; p.z += v.z * dt; p.y = heightAt(p.x, p.z) + lift(); settle(yawOf() + clamp(s.spin * 0.25, -1, 1) * go * dt, Math.min(1, dt * 12)); } else { p.y += (heightAt(p.x, p.z) + lift() - p.y) * Math.min(1, dt * 14); settle(yawOf(), Math.min(1, dt * 10)); } scale();
    g.visible = Math.hypot(p.x - view.cam.position.x, p.z - view.cam.position.z) < (phone ? 90 : 150);
  }
  return { s, p, v, mesh: g, ride, drop, lay, none, update };
}
