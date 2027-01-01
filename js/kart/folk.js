// Go-kart test: small people who stand about: the wedding guests, the two getting married, whoever is in the cabin of a boat. A round body, a head and two
// arms each, all of one crowd in three draws. They hop when they are pleased and get out of the way when you are not looking. Nobody can be hurt.
import * as THREE from 'three';
import { Parts } from './mesh.js';

const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P0 = new THREE.Vector3(), S1 = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), R = Math.random;
const SKIN = ['#f0c6a0', '#d9a27a', '#a87148', '#7a4d30', '#f3d3b4'], HAIR = ['#2a1c14', '#6b4423', '#c79a4a', '#8d8d8d', '#1a1716', '#a3481f'];
export function buildFolk(scene, list, { phone = false, ground, d }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), n = list.length, geo = (fn) => { const P = new Parts(); fn(P); return P.bake(); };
  const body = geo((P) => { P.cyl(0.17, 0.2, 0.62, '#ffffff', [0, 1.0, 0], 9).ball(0.17, '#ffffff', [0, 1.3, 0], 1).cyl(0.085, 0.075, 0.74, '#3a3a40', [0.09, 0.37, 0], 7).cyl(0.085, 0.075, 0.74, '#3a3a40', [-0.09, 0.37, 0], 7).box(0.12, 0.08, 0.24, '#17130c', [0.09, 0.04, 0.05]).box(0.12, 0.08, 0.24, '#17130c', [-0.09, 0.04, 0.05]); });
  const gown = geo((P) => { P.cyl(0.15, 0.52, 1.12, '#ffffff', [0, 0.56, 0], 14).cyl(0.17, 0.15, 0.34, '#ffffff', [0, 1.2, 0], 10).ball(0.16, '#ffffff', [0, 1.33, 0], 1); });
  const head = geo((P) => { P.ball(0.145, '#ffffff', [0, 1.62, 0], 2).cyl(0.06, 0.07, 0.12, '#ffffff', [0, 1.46, 0], 7).ball(0.02, '#17130c', [0.052, 1.64, 0.132], 0).ball(0.02, '#17130c', [-0.052, 1.64, 0.132], 0); }), hair = geo((P) => { P.ball(0.158, '#ffffff', [0, 1.665, -0.03], 1); }), veil = geo((P) => { P.cyl(0.15, 0.36, 0.8, '#ffffff', [0, 1.36, -0.13, 0.14], 10); });
  const arm = geo((P) => { P.cyl(0.05, 0.045, 0.52, '#ffffff', [0, -0.26, 0], 6).ball(0.058, '#f0c6a0', [0, -0.54, 0], 1); });
  const im = (g, k = n) => { const m = new THREE.InstancedMesh(g, mat, Math.max(1, k)); m.frustumCulled = false; m.castShadow = !phone; scene.add(m); m.count = k; return m; }, wives = list.filter((o) => o.gown), men = list.filter((o) => !o.gown), A = { body: im(body, men.length), gown: im(gown, wives.length), head: im(head), hair: im(hair), arm: im(arm, n * 2), veil: im(veil, wives.length) }, C = new THREE.Color();
  list.forEach((o, i) => { Object.assign(o, { i, x0: o.x, z0: o.z, yaw0: o.yaw || 0, yaw: o.yaw || 0, y: 0, vx: 0, vz: 0, up: 0, vy: 0, st: 'be', t: R() * 6, glad: 0, sit0: !!o.sit, sit: !!o.sit, ph: R() * 6, fear: 0, nod: 0, clap: 0 }); const c = o.color || ['#3d5f8f', '#8f3d4e', '#5a7d3a', '#d9a23a', '#6a4a8a', '#3f8a86', '#c9672f', '#2e3340'][i % 8]; A.head.setColorAt(i, C.set(SKIN[(i * 7) % 5])); A.hair.setColorAt(i, C.set(HAIR[(i * 5) % 6])); for (const k of [0, 1]) A.arm.setColorAt(i * 2 + k, C.set(c)); });
  men.forEach((o, k) => { o.k = k; A.body.setColorAt(k, C.set(o.color || ['#3d5f8f', '#8f3d4e', '#5a7d3a', '#d9a23a', '#6a4a8a', '#3f8a86', '#c9672f', '#2e3340'][o.i % 8])); }); wives.forEach((o, k) => { o.k = k; A.gown.setColorAt(k, C.set('#fbf8f2')); A.veil.setColorAt(k, C.set('#ffffff')); });
  const all = Object.values(A); let time = 0, shown = true;
  function draw(o) {
    const y = o.y + o.up - (o.sit ? 0.4 : 0), run = Math.min(1, Math.hypot(o.vx, o.vz) / 3); E.set(run * 0.16, o.yaw, 0); Q.setFromEuler(E); M.compose(P0.set(o.x, y, o.z), Q, S1.setScalar(o.size || 1)); (o.gown ? A.gown : A.body).setMatrixAt(o.k, M); if (o.gown) A.veil.setMatrixAt(o.k, M); if (o.nod > 0) { M2.makeTranslation(0, 1.46, 0).multiply(M3.makeRotationX(0.34 * Math.max(0, Math.sin(o.nod * 4.2)))).multiply(M3.makeTranslation(0, -1.46, 0)).premultiply(M); A.head.setMatrixAt(o.i, M2); A.hair.setMatrixAt(o.i, M2); } else { A.head.setMatrixAt(o.i, M); A.hair.setMatrixAt(o.i, M); }          // (nod: slowly, for that many seconds)
    for (const s of [0, 1]) { const g = s ? -1 : 1, wave = o.glad > 0 || o.wave ? 2.7 + Math.sin(time * 11 + o.ph + s) * 0.35 : run > 0.1 ? 2.3 + Math.sin(time * 15 + s * 3) * 0.5 : 0.12 + Math.sin(time * 1.3 + o.ph) * 0.04; M2.makeTranslation(g * 0.215, 1.3, 0); M3.makeRotationFromEuler(o.hold && !s ? new THREE.Euler(-1.9, 0, 0.25) : o.clap > 0 ? new THREE.Euler(-1.25, 0, -g * (0.3 + 0.28 * Math.max(0, Math.sin(time * 17)))) : new THREE.Euler(o.sit && wave < 1 ? -0.8 : 0, 0, g * (o.wave === 1 && s ? 0.12 : wave))); A.arm.setMatrixAt(o.i * 2 + s, M2.multiply(M3).premultiply(M)); }
  }
  return {
    list, get shown() { return shown; }, show(v) { shown = v; for (const m of all) m.visible = v; },
    cheer(x, z, r = 40, secs = 4) { for (const o of list) if (Math.hypot(o.x - x, o.z - z) < r) o.glad = secs * (0.7 + R() * 0.5); },
    // up out of the chair and away from x, z
    scare(o, x = d.x, z = d.z, k = 1) { if (o.fear > 0.6) return; const a = Math.atan2(o.x - x, o.z - z) + (R() - 0.5) * 0.9; o.sit = false; o.fear = 1.6 + R(); o.vx = Math.sin(a) * (3.6 + R() * 2) * k; o.vz = Math.cos(a) * (3.6 + R() * 2) * k; o.vy = 2.6; o.up = Math.max(o.up, 0.01); },
    reset() { for (const o of list) Object.assign(o, { x: o.x0, z: o.z0, yaw: o.yaw0, sit: o.sit0, vx: 0, vz: 0, up: 0, vy: 0, fear: 0, glad: 0 }); },
    update(dt, collide) {
      if (!shown) return; time += dt; for (const o of list) {
        if (o.fixed) { draw(o); continue; } const dx = o.x - d.x, dz = o.z - d.z, l = Math.hypot(dx, dz), sp = d.speed || 0; o.glad -= dt; o.fear -= dt; o.nod -= dt; o.clap -= dt;
        // (a truck coming is something you notice; one that is right here you do not wait for)
        if (l < 4.4 || (l < 4 + sp * 0.75 && sp > 2 && (dx * d.vx + dz * d.vz) / (l * sp) > 0.8)) this.scare(o); if (l < 3.1) { o.x = d.x + dx / (l || 1) * 3.1; o.z = d.z + dz / (l || 1) * 3.1; }
        if (o.fear > 0) { o.x += o.vx * dt; o.z += o.vz * dt; o.yaw += wrap(Math.atan2(o.vx, o.vz) - o.yaw) * Math.min(1, dt * 12); if (collide) for (const c of collide(o.x, o.z, 0.3)) { o.x += c.nx * c.depth; o.z += c.nz * c.depth; } if (o.up <= 0) { o.vy = 1.7; o.up = 0.01; } } else { o.vx *= Math.exp(-6 * dt); o.vz *= Math.exp(-6 * dt); if (o.back) { const bx = o.x0 - o.x, bz = o.z0 - o.z, b = Math.hypot(bx, bz); if (b > 0.15 && Math.hypot(o.x0 - d.x, o.z0 - d.z) > 6.5) { o.vx = bx / b * 1.3; o.vz = bz / b * 1.3; o.x += o.vx * dt; o.z += o.vz * dt; o.yaw += wrap(Math.atan2(bx, bz) - o.yaw) * Math.min(1, dt * 6); o.y = ground(o.x, o.z); draw(o); continue; } }          // (and back to where they stood, once there is room)
          if (!o.sit) o.yaw += wrap((l < 45 ? Math.atan2(-dx, -dz) : o.yaw0) - o.yaw) * Math.min(1, dt * 4); if (o.glad > 0 && o.up <= 0) { o.vy = 2.3; o.up = 0.01; } }
        if (o.up > 0) { o.vy -= 11 * dt; o.up = Math.max(0, o.up + o.vy * dt); } o.y = ground(o.x, o.z); draw(o);
      }
      for (const m of all) m.instanceMatrix.needsUpdate = true;
    },
  };
}
