// Go-kart test: what is left of DIOKO-KRUSHER in I MUST MONSTER TRUCK! It does not drive, it does not race, it does not talk. It stands at the edge of
// the stadium's parking lot with its hood up, one wheel lying next to it, leaking grape soda, and somebody has hung a piece of cardboard on its face.
// It is a wreck like the others (junk.js, showlot.js): hit it, drive over it, push it with the plow, drop the ball on it. This only draws it, folded as far
// as the wreck is. Once you have been gone for a while it is standing there again, just as broken. (In PLEASE DRINK AGAIN rival.js has the same model, alive.)
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';
import { game, onSwitch } from './store.js';
import { SPOT } from './showlot.js';

const PINK = '#ee1290', R = Math.random, GRAPE = ['#6a1fb0', '#8a35d6', '#4b1288'], DAY = 240;
export function buildKrusher(scene, { model, junk, fx, sound, W, d, phone }) {
  const c = junk.list.find((q) => q.spot.own), g = model.group, extra = new THREE.Group(), lot = new THREE.Group(); scene.add(lot); lot.visible = false;
  const s = { on: false, gone: 0, drip: 0, hit: 0, seen: false }, mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  // the hood, up, on a broomstick; what is under it does not look good either
  { const P = new Parts(); P.box(1.5, 0.05, 1.25, PINK, [0, 3.5, 0.62, -1.18, 0, 0]); P.box(1.34, 0.03, 1.1, '#3a0a26', [0, 3.49, 0.655, -1.18, 0, 0]); for (const x of [-0.5, 0, 0.5]) P.box(0.05, 0.04, 1.0, '#8c0f58', [x, 3.47, 0.68, -1.18, 0, 0]); P.tube([[0.66, 2.9, 1.2], [0.62, 3.95, 0.82]], 0.022, '#b98d55', false, 2, 6); extra.add(P.mesh(mat)); }
  // the cardboard: a flap of a box, tape at the corners, and whoever wrote it ran out of room
  { const t = canvasTex(phone ? 512 : 1024, phone ? 300 : 600, (q, w, h) => {
      q.fillStyle = '#b98d5a'; q.fillRect(0, 0, w, h); q.globalAlpha = 0.1; for (let x = 0; x < w; x += w / 70) { q.fillStyle = (x * 7 | 0) % 2 ? '#6d4a24' : '#e6c596'; q.fillRect(x, 0, w / 150, h); } q.globalAlpha = 1; q.strokeStyle = 'rgba(80,50,20,.55)'; q.lineWidth = w / 180; q.beginPath(); q.moveTo(0, h * 0.13); q.lineTo(w, h * 0.16); q.stroke();
      q.fillStyle = '#1c1512'; q.textAlign = 'center'; q.textBaseline = 'middle'; const put = (str, x, y, size, a, max) => { q.save(); q.translate(x * w, y * h); q.rotate(a); q.font = `900 ${size * w}px "Marker Felt", "Comic Sans MS", "Arial Black", sans-serif`; q.fillText(str, 0, 0, max * w); q.restore(); }; put('OUT OF', 0.47, 0.38, 0.235, -0.035, 0.86); put('ORDER', 0.5, 0.74, 0.255, 0.02, 0.86);
      q.fillStyle = 'rgba(214,206,178,.82)'; for (const [x, y, a] of [[0.03, 0.06, -0.7], [0.97, 0.06, 0.7], [0.03, 0.95, 0.7], [0.97, 0.95, -0.7]]) { q.save(); q.translate(x * w, y * h); q.rotate(a); q.fillRect(-w * 0.09, -w * 0.022, w * 0.18, w * 0.044); q.restore(); }
      q.fillStyle = 'rgba(92,28,140,.5)'; for (let i = 0; i < 16; i++) { q.beginPath(); q.arc(w * (0.72 + R() * 0.26), h * (0.55 + R() * 0.43), w * (0.004 + R() * R() * 0.03), 0, 7); q.fill(); } });
    const q = new THREE.PlaneGeometry(1.72, 1.01, 8, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -0.16 * (p.getX(i) / 0.86) ** 2); q.computeVertexNormals(); const m = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); m.position.set(0.05, 1.5, 3.3); m.rotation.set(-0.12, 0, -0.07); m.castShadow = true; extra.add(m); }
  g.add(extra); extra.visible = false;
  // beside it: the wheel that came off, the crate it is standing on instead, and what has run out
  const wheel = new THREE.Mesh(model.wheels[0].m.geometry, model.wheels[0].m.material), at = new THREE.Vector3(); wheel.castShadow = wheel.receiveShadow = true; lot.add(wheel);
  { const P = new Parts(); P.box(0.62, 0.5, 0.5, '#9c2b20', [0, 0.25, 0]); for (const y of [0.1, 0.25, 0.4]) P.box(0.64, 0.05, 0.52, '#7d1f16', [0, y, 0]); for (const x of [-0.2, 0, 0.2]) P.cyl(0.045, 0.06, 0.2, '#3f7a3a', [x, 0.56, 0.1], 7); const m = P.mesh(mat); m.name = 'crate'; lot.add(m); lot.crate = m; }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 14, 14).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ transparent: true, depthWrite: false, shininess: 110, specular: '#d9b6ff', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, map: canvasTex(256, 256, (q, w, h) => { q.clearRect(0, 0, w, h); const blot = (x, y, r, a) => { const l = q.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(78,20,140,${a})`); l.addColorStop(0.72, `rgba(104,34,176,${a * 0.96})`); l.addColorStop(0.9, `rgba(150,80,214,${a * 0.6})`); l.addColorStop(1, 'rgba(160,90,220,0)'); q.fillStyle = l; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); }; for (const [x, y, r] of [[0.5, 0.46, 0.27], [0.36, 0.56, 0.18], [0.63, 0.6, 0.2], [0.56, 0.3, 0.15], [0.24, 0.66, 0.1], [0.78, 0.5, 0.09], [0.5, 0.78, 0.13], [0.47, 0.92, 0.06]]) blot(x * w, y * h, r * w, 0.88); q.fillStyle = 'rgba(235,215,255,.5)'; for (let i = 0; i < 60; i++) { q.beginPath(); q.arc(w * (0.28 + R() * 0.46), h * (0.3 + R() * 0.42), 0.6 + R() * 1.8, 0, 7); q.fill(); } }) })); pool.renderOrder = 1; lot.add(pool);

  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.035, 0, -0.065)), from = (x, z) => [c.spot.x + Math.cos(c.spot.yaw) * x + Math.sin(c.spot.yaw) * z, c.spot.z - Math.sin(c.spot.yaw) * x + Math.cos(c.spot.yaw) * z];
  const body = { wheel: Array.from({ length: 4 }, () => ({ trav: 0, spin: 0 })), steer: 0.5, steerRear: 0, revs: 0, mud: 0.25, latAcc: 0, vy: 0, lift: 0, pitch: 0, roll: 0, flip: 0 }, mood = { chase: false, power: 0, leanOut: 1, level: 0, near: true, shudder: 0, tilt: 0 };
  // where everything stands when nobody has touched it yet
  function set() {
    Object.assign(c.spot, SPOT); junk.mend(c); s.gone = 0; s.hit = 0; const [wx, wz] = from(2.9, 2.35), [cx, cz] = from(1.3, 1.9), [px, pz] = from(0.3, 1.1);
    wheel.position.set(wx, W.heightAt(wx, wz) + 0.44, wz); wheel.rotation.set(0, 0.4, Math.PI / 2 - 0.05); lot.crate.position.set(cx, W.heightAt(cx, cz), cz); lot.crate.rotation.y = c.spot.yaw + 0.3; lot.crate.visible = true;
    const p = pool.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = px + ((i % 15) / 14 - 0.5) * 6.4, z = pz + (((i / 15) | 0) / 14 - 0.5) * 6.4; p.setXYZ(i, x, W.heightAt(x, z) + 0.03, z); } p.needsUpdate = true; pool.geometry.computeVertexNormals(); pool.geometry.computeBoundingSphere();
  }
  function here(on) {
    s.on = on; extra.visible = lot.visible = on; model.wheels[0].pivot.visible = !on; if (on) { set(); model.screen.clear?.(); model.screen.base('out'); g.visible = true; return; }
    c.spot.x = 0; c.spot.z = -9999; junk.mend(c); g.visible = false; g.scale.set(1, 1, 1); model.screen.base('idle');
  }
  const spray = (x, y, z, n, v) => { for (let i = 0; i < (phone ? n / 2 : n); i++) { const a = R() * 6.283; fx.emit(x, y, z, Math.cos(a) * v * R(), v * (0.5 + R() * 0.8), Math.sin(a) * v * R(), GRAPE[(R() * 3) | 0], 0.05 + R() * 0.08, 0.9 + R() * 0.6, { f: 9 }); } };
  // it was hit, crushed or flattened (1, 2, 3)
  function struck(n) { if (!s.on) return; spray(c.x, c.y + 1.4, c.z, 26 + n * 16, 4 + n * 1.6); lot.crate.visible = false; if (n > s.hit) { s.hit = n; sound.sfx?.play?.('soda_spray', { volume: 0.8, position: { x: c.x, y: c.y + 1, z: c.z }, cooldown: 0.5 }); } }
  function update(dt) {
    if (game.truck !== s.on) here(game.truck); if (!s.on) return; const l = Math.hypot(c.x - d.x, c.z - d.z), far = l > 170; if (l < 26) s.seen = true;
    // gone for a while: tomorrow. It has not fixed itself
    if (far && (c.stage || c.dirty || Math.hypot(c.x - SPOT.x, c.z - SPOT.z) > 0.5)) { if ((s.gone += dt) > DAY) set(); } else s.gone = far ? s.gone : 0;
    g.visible = l < (phone ? 190 : 330); lot.visible = l < 150; if (!g.visible) return;
    Object.assign(body, { x: c.x, y: c.y, z: c.z, yaw: c.yaw }); if (l < 120 || !s.posed) { s.posed = true; model.update(body, Math.min(dt, 0.05), d, mood); }
    c.m.decompose(V, Q, SC); let now = 0, was = 0; for (let i = 0; i < c.H.length; i++) { now += c.H[i]; was += c.S.REST[(i / 3) | 0]; } const k = Math.max(0.16, now / was); if (!c.stage && !c.flip && !c.hop) Q.multiply(tilt); g.position.copy(V); g.quaternion.copy(Q); g.scale.set(1 + (1 - k) * 0.2, k, 1 + (1 - k) * 0.1); g.updateMatrixWorld(true);
    // it drips, and now and then it lets go of a little steam, as if that were an effort
    if (l < 70 && !c.hop) { if ((s.drip -= dt) < 0) { s.drip = 0.16 + R() * 0.3; at.set(0.2 + R() * 0.5, 0.9, 1.2 + R() * 0.5).applyMatrix4(g.matrixWorld); fx.emit(at.x, at.y, at.z, 0, -0.2, 0, GRAPE[(R() * 3) | 0], 0.055, 0.6, { f: 9 }); if (R() < 0.14) { at.set(0, 3.2, 1.3).applyMatrix4(g.matrixWorld); fx.smoke(at.x, at.y, at.z, 0, 0.9, 0.1, 0.02); } } }
  }
  onSwitch(() => { if (game.truck !== s.on) here(game.truck); });
  return { s, c, update, struck, set: () => { if (s.on) set(); }, at: () => ({ x: c.x, z: c.z }) };
}
