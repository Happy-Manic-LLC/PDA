// Go-kart test: signs somebody nailed together, and the barricade across the top of the hill road. Hit one and it goes:
// it flies off the way you were going, turning over, and lies where it lands until T or a new run puts it back.
import * as THREE from 'three';
import { Parts, canvasTex, rng } from './mesh.js';

const q = new THREE.Quaternion(), ax = new THREE.Vector3();
export function buildBoards(scene, { posts, closed, words, heightAt, mat, d, on }) {
  const R = rng(611), list = [];
  const add = (mesh, x, z, yaw, w, h, up = 0, more = null) => { const y = heightAt(x, z) + up; mesh.position.set(x, y, z); mesh.rotation.set(0, yaw, 0); mesh.castShadow = true; scene.add(mesh); list.push({ mesh, x, y, z, yaw, w, h, home: mesh.position.clone(), turn: mesh.quaternion.clone(), v: new THREE.Vector3(), s: new THREE.Vector3(), st: 0, ...more }); return list[list.length - 1]; };
  // paint: brushed on by hand by somebody in a hurry, over boards that were something else
  const paint = (lines, { base = '#c9a36a', ink = '#17130c' } = {}) => canvasTex(512, 320, (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? 'rgba(255,240,205,.16)' : 'rgba(80,48,20,.14)'; g.fillRect(0, i * H / 5, W, H / 5); g.fillStyle = 'rgba(40,22,8,.75)'; g.fillRect(0, i * H / 5 - 2, W, 4); }
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(70,40,16,${0.08 + R() * 0.16})`; g.lineWidth = 1 + R() * 1.5; const y = R() * H, x = R() * W; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + R() * 120, y + R() * 3); g.stroke(); }
    const big = Math.min(118, 268 / lines.length); g.textAlign = 'center'; g.textBaseline = 'middle';
    const font = (f) => { g.font = `900 ${f}px "Arial Narrow", Arial, sans-serif`; }; g.lineJoin = g.lineCap = 'round';
    lines.forEach((s, i) => { let f = big * 0.98; font(f); const gap = 0.045, wide = () => [...s].reduce((a, q) => a + g.measureText(q).width + f * gap, 0); if (wide() > W - 60) { f *= (W - 60) / wide(); font(f); } let x = W / 2 - wide() / 2, y = H / 2 + (i - (lines.length - 1) / 2) * big + 4; const c = i % 3 === 1 && lines.length > 2 ? '#a3160f' : ink, lean = (R() - 0.5) * 0.05; for (const q of s) { const wd = g.measureText(q).width + f * gap; g.save(); g.translate(x + wd / 2, y + (x - W / 2) * lean + (R() - 0.5) * f * 0.1); g.rotate((R() - 0.5) * 0.16); g.scale(1, 0.95 + R() * 0.16); g.fillStyle = g.strokeStyle = c; g.lineWidth = f * 0.045; g.fillText(q, 0, 0); g.strokeText(q, 0, 0); g.restore(); x += wd; } });
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(23,19,12,.8)'; g.fillRect(40 + R() * (W - 80), H * 0.55 + R() * 50, 3, 14 + R() * 40); }
  });
  const sign = (at, text) => {
    const w = 2.7, h = 1.7, P = new Parts(); for (const s of [-0.85, 0.85]) P.box(0.12, 2.5, 0.12, '#6f5236', [s, 1.15, 0.09, 0, 0, s * 0.03]); const m = P.mesh(mat), face = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), [0, 1, 2, 3, 4, 5].map((k) => (k === 5 ? new THREE.MeshLambertMaterial({ map: paint(text.split('/').map((t) => t.trim())), emissive: '#ffffff', emissiveIntensity: 0 }) : wood)));
    face.position.set(0, 1.85, 0); face.rotation.z = (R() - 0.5) * 0.09; face.castShadow = true; m.add(face); add(m, at.x, at.z, at.yaw, w, 2.7);
  };
  const wood = new THREE.MeshLambertMaterial({ color: '#8b6a44' });
  for (const [id, at] of Object.entries(posts)) if (words?.[id]) sign(at, words[id]);
  // the barricade: two striped trestles and a door-sized sign leaning between them
  { const c = closed, off = (o, f = 0) => [c.x - c.tz * o + c.tx * f, c.z + c.tx * o + c.tz * f];
    for (const [o, t] of [[-3.7, 0.12], [3.7, -0.1]]) { const P = new Parts(); for (const y of [0.55, 1.1]) for (let k = 0; k < 7; k++) P.box(0.5, 0.3, 0.05, k % 2 ? '#f2f0ea' : '#e8642a', [(k - 3) * 0.5, y, 0]); for (const s of [-1.4, 1.4]) for (const z of [-0.32, 0.32]) P.box(0.09, 1.45, 0.09, '#7b5d3f', [s, 0.68, z, z * -0.75, 0, 0]); P.ball(0.13, '#ffb21c', [0, 1.4, 0], 1); const [x, z] = off(o); add(P.mesh(mat), x, z, c.yaw + t, 3.5, 1.4); }
    { const [x, z] = off(0, 0.4); sign({ x, z, yaw: c.yaw }, words?.closed || 'ROAD CLOSED'); } }
  const knock = (o, k) => { const v = Math.max(3, d.speed), big = d.big ? 1 : 0.7; o.st = 1; o.t = 0; o.v.set(d.vx * 0.75 + (Math.random() - 0.5) * 3, (2.6 + v * 0.24) * big, d.vz * 0.75 + (Math.random() - 0.5) * 3); o.s.set(Math.cos(d.yaw) * (3 + v * 0.3), (Math.random() - 0.5) * 5, -Math.sin(d.yaw) * (3 + v * 0.3)); if (!d.big) { d.vx *= 0.9; d.vz *= 0.9; } on.hit(o, k); };
  return {
    // (somebody else's: far = how far off you can see it, lie = how thick it is when it is down, off = it is not there)
    list, put: (mesh, x, z, yaw, w, h, more) => add(mesh, x, z, yaw, w, h, 0, more),
    // a shell going off near it, or a bullet through it
    blast(x, z, R, nx, nz) { for (const o of list) { if (o.st || o.off) continue; const dx = o.x - x, dz = o.z - z, ux = Math.cos(o.yaw), uz = -Math.sin(o.yaw), a = Math.max(-o.w / 2, Math.min(o.w / 2, dx * ux + dz * uz)), l = Math.hypot(dx - ux * a, dz - uz * a); if (l > R) continue; const v = Math.min(16, 4 + R * 2), h = Math.hypot(dx, dz) || 1; o.st = 1; o.t = 0; o.v.set((dx / h * 0.6 + nx * 0.7) * v, 3 + v * 0.5 * Math.random(), (dz / h * 0.6 + nz * 0.7) * v); o.s.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 12); on.hit(o, v); } },
    restore(where) { for (const o of list) { if (where && (!o.st || !where(o.home.x, o.home.z))) continue; o.st = 0; o.mesh.position.copy(o.home); o.mesh.quaternion.copy(o.turn); } },
    // (wind = which way it blows, how hard and a clock: world.js, gust. Near you, they give a little in it)
    update(dt, far, wind) {
      const blow = wind && wind.z > 0.5 ? Math.min(1, (wind.z - 0.5) * 2.4) : 0;
      const s = Math.sin(d.yaw), c = Math.cos(d.yaw), L = d.tank ? 5 : d.plow ? d.plow.front + 0.5 : d.big ? 2.9 : 1, W = d.tank ? 2.4 : d.plow ? d.plow.half : d.big ? 1.7 : 0.65, reach = d.tank || d.plow ? 9 : 7;
      for (const o of list) {
        const dx = o.x - d.x, dz = o.z - d.z; const see = o.far || far; o.mesh.visible = !o.off && dx * dx + dz * dz < see * see; if (!o.mesh.visible) continue;
        if (!o.st && (blow > 0 || o.blown) && dx * dx + dz * dz < 6400) { o.blown = blow > 0; o.mesh.quaternion.copy(o.turn); if (blow > 0) o.mesh.quaternion.multiply(q.setFromAxisAngle(ax.set(1, 0, 0), blow * (0.045 * (wind.x * Math.sin(o.yaw) + wind.y * Math.cos(o.yaw)) + 0.045 * Math.sin(wind.w * 5.1 + o.x) + 0.02 * Math.sin(wind.w * 12.3 + o.z)))); }
        if (!o.st) { if (Math.abs(dx) > reach || Math.abs(dz) > reach || d.speed < (d.tank || d.plow ? 0.3 : 1.2) || d.y > o.y + o.h) continue; const ux = Math.cos(o.yaw), uz = -Math.sin(o.yaw); for (let k = -2; k <= 2; k++) { const px = dx + ux * k * o.w * 0.23, pz = dz + uz * k * o.w * 0.23; if (Math.abs(px * s + pz * c) < L && Math.abs(px * c - pz * s) < W) { knock(o, d.speed); break; } } continue; }
        if (o.st === 2) continue; const m = o.mesh, p = m.position; o.t += dt; o.v.y -= 11 * dt; p.addScaledVector(o.v, dt); const a = o.s.length(); if (a > 0.01) m.quaternion.premultiply(q.setFromAxisAngle(ax.copy(o.s).divideScalar(a), a * dt));
        const g = heightAt(p.x, p.z) + (o.lie || 0.12); if (p.y < g) { p.y = g; if (o.v.y < -2) { on.land(o, -o.v.y); o.v.y *= -0.25; o.v.x *= 0.5; o.v.z *= 0.5; o.s.multiplyScalar(0.5); } else { // down: it falls over onto its face or its back, and stays there
          ax.set(0, 0, 1).applyQuaternion(m.quaternion); const up = ax.y >= 0 ? 1 : -1, l = Math.hypot(ax.x, ax.z), tilt = Math.acos(Math.min(1, Math.abs(ax.y))); if (tilt < 0.06 || l < 1e-3 || o.t > 6) { o.st = 2; continue; } const n = Math.min(tilt, dt * 5); ax.set(-ax.z * up / l, 0, ax.x * up / l); m.quaternion.premultiply(q.setFromAxisAngle(ax, n)); o.v.set(o.v.x * 0.8, 0, o.v.z * 0.8); o.s.set(0, 0, 0); } }
      }
    },
  };
}
