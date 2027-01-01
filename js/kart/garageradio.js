// Go-kart test: the old radio on the workbench. It plays the one song it can get, small and tinny, from where it stands: loud in the garage, through the wall
// outside, gone down the street. Stop next to it for a button, or roll gently into the bench, and it goes off and on. Hit it properly and it crackles and dies;
// the next time you come home somebody has taped it up. It remembers all of that, and how far into the song it was. (I MUST MONSTER TRUCK! only. The sound
// itself is music.js: radio.)
import * as THREE from 'three';
import { Parts, canvasTex, place } from './mesh.js';
import { G } from './garageplan.js';
import { game } from './store.js';

const AT = { x: 15.62, y: 1.03, z: 8.02 }, BENCH = { x0: 15.3, x1: 16.2, z0: 4.3, z1: 8.95 }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random;
export function buildGarageRadio(scene, { music, d, garage, door, run, mat, cam, fx, sound, rumble }) {
  const root = new THREE.Group(), body = new THREE.Group(), tape = new THREE.Group(), s = { near: false, cool: 0, v: 0, y: AT.y, tilt: 0, fall: 0, keep: 0, shake: 0, loud: 0 }; root.name = 'garage radio'; root.position.set(AT.x, AT.y, AT.z); scene.add(root); root.add(body); body.add(tape);
  const book = () => (run.save.radio ||= { on: 1, pos: 0, hurt: 0, tape: 0 });
  // ---- a wooden box that has been through things: a cloth front, a dial, two knobs, a coat hanger. (its face looks along -x, at the trucks)
  const P = new Parts(), W1 = '#7a4a26', W2 = '#5f3718', CREAM = '#e6d9b4', BR = '#c9a24a'; P.box(0.26, 0.4, 0.72, W1, [0, 0.22, 0]); P.box(0.3, 0.05, 0.78, W2, [0, 0.43, 0]); P.box(0.3, 0.04, 0.78, W2, [0, 0.02, 0]); P.box(0.02, 0.29, 0.34, '#3b2a1a', [-0.135, 0.22, 0.15]); for (let k = 0; k < 6; k++) P.box(0.02, 0.012, 0.33, '#b99b62', [-0.146, 0.11 + k * 0.045, 0.15]);
  for (const [y, z] of [[0.11, -0.12], [0.11, -0.28]]) P.add(new THREE.CylinderGeometry(0.042, 0.048, 0.05, 12), CREAM, place(-0.15, y, z, 0, 0, Math.PI / 2)); P.add(new THREE.CylinderGeometry(0.008, 0.008, 0.72, 5), '#aeb4b8', place(0.06, 0.78, -0.22, 0.35, 0, 0)); P.add(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 5), '#aeb4b8', place(0.06, 1.13, -0.17, 1.5, 0, 0)); P.box(0.03, 0.05, 0.4, BR, [0, 0.47, 0.05]); for (const q of [-1, 1]) P.box(0.05, 0.03, 0.05, '#2b2521', [0, -0.0, q * 0.3]);
  const m = new THREE.Mesh(P.bake(), mat); m.castShadow = m.receiveShadow = true; body.add(m);
  const dialT = canvasTex(128, 64, (g) => { g.fillStyle = '#f6e7b0'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#3a2a12'; g.font = '900 15px Impact, sans-serif'; g.textAlign = 'center'; ['55', '70', '90', '120', '160'].forEach((t, i) => { g.fillText(t, 16 + i * 24, 24); g.fillRect(15 + i * 24, 30, 2, 12); }); g.fillStyle = '#c3201c'; g.fillRect(71, 6, 3, 50); }), glow = new THREE.MeshBasicMaterial({ map: dialT, toneMapped: false }), face = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.135), glow); face.rotation.y = -Math.PI / 2; face.position.set(-0.137, 0.3, -0.2); body.add(face);
  // (silver tape: one more strip each time)
  const tm = new THREE.MeshLambertMaterial({ color: '#b4b9bd' }), strips = [[0.006, 0.07, 0.8, 0.02, 0.3, 0.06, 0.25], [0.006, 0.065, 0.62, 0.02, 0.16, 0, -0.5], [0.006, 0.06, 0.55, 0.02, 0.24, 0.1, 1.2]].map(([w, h, l, , y, z, r]) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), tm); q.position.set(-0.152, y, z); q.rotation.x = r; tape.add(q); const o = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.006, h), tm); o.position.set(0, 0.458, z); q.userData.top = o; tape.add(o); return q; });
  const bench = () => garage.model?.list.find((p) => p.sturdy && p.name === 'counter'), stands = () => { const b = bench(); return !b || !b.st; };
  const inside = () => d.x > G.x0 && d.x < G.x1 && d.z > G.z0 && d.z < G.z1, gone = () => garage.falling || (garage.gone || 0) > (garage.model?.roofs || 9) * 0.5;
  function toggle() { const b = book(); if (b.hurt) { music.radio.fizz(4, 0.25, 0.3); return false; } b.on = b.on ? 0 : 1; if (!b.on) { b.pos = music.radio.place; music.radio.stop(0.06); } music.radio.fizz(3, 0.16, 0.25); sound.click?.(); s.shake = 0.3; run.keep(); return true; }
  // that was not a bump
  function smash() { const b = book(); if (b.hurt) return; b.hurt = 1; b.pos = music.radio.place; if (b.on) music.radio.fizz(22, 1.5, 0.95); music.radio.stop(0.35); s.shake = 0.6; for (let i = 0; i < 9; i++) fx?.emit(AT.x - 0.2, AT.y + 0.3, AT.z + (R() - 0.5) * 0.6, -1 - R() * 2, 1 + R() * 2, (R() - 0.5) * 3, R() < 0.5 ? '#ffd23a' : '#7a4a26', 0.03 + R() * 0.03, 0.5 + R() * 0.5); run.keep(); }
  function press() { if (!s.near) return false; toggle(); return true; }
  // the truck against the bench, at walking pace: it holds. (Anything more and it does not: houses.js)
  const slow = () => d.speed < 3.6; function hits(x, z, r, out) { if (game.id !== 'truck' || !slow() || !stands() || gone()) return; const px = clamp(x, BENCH.x0, BENCH.x1), pz = clamp(z, BENCH.z0, BENCH.z1), ex = x - px, ez = z - pz, l = Math.hypot(ex, ez); if (l >= r) return; if (l > 1e-4) out.push({ nx: ex / l, nz: ez / l, depth: r - l, kind: 'metal' }); else out.push({ nx: -1, nz: 0, depth: x - BENCH.x0 + r, kind: 'metal' }); }
  function touching() { const a = Math.sin(d.yaw), c = Math.cos(d.yaw); let m = 9; for (const f of [-2.7, -1.3, 0, 1.3, 2.7]) for (const q of [-1.8, 1.8]) { const x = d.x + a * f + c * q, z = d.z + c * f - a * q; m = Math.min(m, Math.hypot(Math.max(0, BENCH.x0 - x, x - BENCH.x1), Math.max(0, BENCH.z0 - z, z - BENCH.z1))); } return m; }
  const look = new THREE.Vector3();
  return {
    s, book, toggle, smash, press, hits, AT, root, label: () => (s.near ? (book().hurt ? 'RADIO: BROKEN' : book().on ? 'RADIO OFF' : 'RADIO ON') : null),
    // busy = there is a rack to choose from here (gear.js); hush = something else is going on
    update(dt, { busy = false, hush = false } = {}) {
      const on = game.id === 'truck', far = Math.hypot(cam.position.x - AT.x, cam.position.z - AT.z); root.visible = on && far < 60 && !gone(); if (!on) { music.radio.to({ on: false, loud: 0, shut: 1, side: 0 }); s.near = false; return; } const b = book(), here = Math.hypot(d.x - AT.x, d.z - AT.z); s.cool = Math.max(0, s.cool - dt);
      // gone for a while: somebody has been at it with the tape
      if (b.hurt && here > 70) { b.hurt = 0; b.tape = Math.min(3, b.tape + 1); run.keep(); }
      const up = stands(), y = up ? AT.y : 0.1; if (!up && !b.hurt && here < 60) smash(); s.y += (y - s.y) * (1 - Math.exp(-dt * 9)); s.shake = Math.max(0, s.shake - dt); root.position.set(AT.x - (up ? 0 : 0.5), s.y, AT.z); body.rotation.set(b.hurt ? 0.1 : 0, 0, (b.hurt ? (up ? 0.14 : 1.45) : 0) + (s.shake > 0 ? Math.sin(s.shake * 70) * 0.05 : 0)); strips.forEach((q, i) => (q.visible = q.userData.top.visible = b.tape > i)); const lit = b.on && !b.hurt; glow.color.setScalar(lit ? 1 : 0.3); if (lit && music.radio.playing) body.position.y = Math.abs(Math.sin(performance.now() / 231)) * 0.006; else body.position.y = 0;
      const gap = here < 12 && inside() ? touching() : 9; if (gap < 0.34) { if (d.speed > 3.8) { if (!b.hurt && Math.hypot(d.x - AT.x, d.z - AT.z) < 6) smash(); } else if (!s.was && s.cool <= 0 && (s.v > 0.35 || d.speed > 0.35)) { s.cool = 1.2; toggle(); rumble?.(0.3, 80); } } s.was = gap < (s.was ? 0.6 : 0.34); s.v = d.speed;
      s.near = !hush && !busy && inside() && here < 6.3 && d.speed < 2 && up;
      // ---- how much of it gets to you
      const q = cam.position, l = Math.hypot(q.x - AT.x, q.y - AT.y, q.z - AT.z), within = q.x > G.x0 && q.x < G.x1 && q.z > G.z0 && q.z < G.z1 + 1, torn = gone(), way = clamp((q.z - G.z1 + 3) / 9), open = torn ? 1 : clamp(door?.() ?? 0) * way; const loud = lit && !hush ? (within ? 1 / (1 + (l / 9) ** 2) + 0.25 : clamp(1 - l / 62) ** 2 * (0.42 + 0.45 * open)) : 0; s.loud = loud;
      look.set(1, 0, 0).applyQuaternion(cam.quaternion); const side = clamp((look.x * (AT.x - q.x) + look.z * (AT.z - q.z)) / Math.max(2, l), -1, 1) * 0.75; music.radio.to({ on: !!lit, loud, shut: within || torn ? 0 : 1 - 0.75 * open, side });
      if (music.radio.playing && (s.keep += dt) > 8) { s.keep = 0; b.pos = Math.round(music.radio.place * 10) / 10; run.keep(); }
    },
    // (a game is loaded, or changed: back to where it was)
    wake() { const b = book(); music.radio.at = b.pos || 0; if (b.hurt) { b.hurt = 0; b.tape = Math.min(3, b.tape + 1); } },
  };
}
