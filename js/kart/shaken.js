// Go-kart test: CAP CRUSHER: SHAKEN. CAP CRUSHER's body, paint and frame (truck.js), standing the way FLIP TOP does (loose.js): both axles tilt, the body
// leans on springs of its own, and the tyres are soft and swell. It drives on FLIP TOP's code too (truckdrive.js) with numbers of its own, T.shaken: the
// bruiser of the two. Heavier, lower, wider, slower round, and worse news for a house. The one it was made from stays as it was.
import * as THREE from 'three';
import { mudcoat } from './mudcoat.js';
import { buildTruck, shine } from './truck.js';
import { CAP } from './truckdrive.js';
import { D, mir } from './flipkit.js';
import { tyreKit, rubber } from './fliptyre.js';
import { buildLoose } from './loose.js';

const AX = 1.45, AZ = 1.92, WIDE = 0.62, GOLD = '#d9a21b';          // where its wheels are (m), a tyre's width (tyre diameters)
export const SHAKE = { AX, AZ, POS: [[AX, AZ], [-AX, AZ], [AX, -AZ], [-AX, -AZ]], PITCH2: 2.2, ROLL2: 1.3, BELLY: CAP.BELLY, SHELL: CAP.SHELL.map(([x, y, z], i) => (i < 10 ? [x, y - 0.05, z] : [x + Math.sign(x) * (AX - CAP.AX), y, z])), loose: true, real: true };
export const TRACK = WIDE * D;

export function buildShaken(renderer, { T, phone = false, group, sprung }) {
  const F = () => T.shaken, rods = [], truck = buildTruck(renderer, { rods, group, sprung, stencil({ group: g, cut, canvasTex }) {
    // sprayed on the tailgate through a piece of cardboard, by somebody who was in a hurry
    const map = canvasTex(512, 112, (c) => { c.clearRect(0, 0, 512, 112); c.font = '900 92px Impact, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f3ead2'; const w = [...'SHAKEN'], step = 76; w.forEach((l, i) => { const x = 256 + (i - 2.5) * step; c.save(); c.translate(x, 58 + (i % 2 ? 1.5 : -1.5)); const k = Math.min(1.35, 60 / c.measureText(l).width); c.scale(k, 1); c.fillText(l, 0, 0); c.restore(); c.clearRect(x - 2.5, 0, 5, l === 'K' || l === 'N' ? 0 : 112); }); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.136), cut(map)); m.position.set(0, 1.955, -2.676); m.rotation.y = Math.PI; g.add(m); } });
  group.add(sprung); const env = shine(renderer), uGlow = { value: 0.1 }, rubbers = [0, 1, 2, 3].map(() => rubber((o) => new THREE.MeshStandardMaterial({ envMap: env, ...o }), uGlow)), mud = mudcoat(rubbers, { low: 0.8, high: 3.3, tyres: rubbers }); for (const m of rubbers) m.customProgramCacheKey = () => 'flip-tyre';
  const geo = tyreKit(WIDE, phone, T.flip.shape.round, GOLD).skin(null, D); geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight'); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.25);
  const axles = truck.under.axles, tyres = [], pivots = [0, 1, 2, 3].map((i) => { const p = new THREE.Group(), m = new THREE.Mesh(geo, rubbers[i]); m.castShadow = m.receiveShadow = true; m.scale.x = i % 2 ? -1 : 1; m.rotation.x = i * 1.3; rubbers[i].userData.u.uHW.value = TRACK / 2; p.position.x = (i % 2 ? -1 : 1) * AX; p.add(m); axles[i >> 1].add(p); tyres.push(m); return p; });
  // (the axles were made for wheels closer in: a hub reaches out to each of these)
  { const g = new THREE.CylinderGeometry(0.12, 0.12, 0.3, 14).rotateZ(Math.PI / 2); g.deleteAttribute('uv'); const mat = new THREE.MeshStandardMaterial({ color: '#26282c', metalness: 0.25, roughness: 0.5, envMap: env }); for (const a of axles) for (const s of mir) { const m = new THREE.Mesh(g, mat); m.position.x = s * 1.02; a.add(m); } truck.mats.push(mat); }
  // its lowest edges over the wheels, and what is inside them
  const hard = []; for (const s of mir) for (const [x, y, z] of truck.edge) if (Math.abs(z) > 1.1 && Math.abs(z) < 2.95) { hard.push([s * x, y - 0.035, z], [s * (x - 0.07), y + 0.02, z]); } for (const s of mir) for (const [z, y] of [[2.3, 1.72], [2.45, 1.72], [2.6, 1.74], [-2.3, 1.72], [-2.45, 1.74]]) hard.push([s * 0.78, y, z]);
  const loose = buildLoose({ hard: () => hard, F, spec: () => ({ ax: AX, az: AZ, arch: 2.25 / D }), sprung, axles, pivots, tyres, rubbers, rods, unit: 1 }); truck.mats.push(...rubbers); let time = 0;
  return {
    group, sprung, body: sprung, truck, tyres, ride: loose.ride, hub: loose.hub, wheels: pivots.map((p, i) => ({ pivot: p, m: tyres[i], front: i < 2 })), mats: truck.mats, glows: truck.glows, inside: truck.inside, wear: truck.wear, get dressed() { return truck.dressed; }, setShade: truck.setShade,
    point: truck.point,          // (these lean with the body)
    update(d, dt, tb = null, on = true) {
      const live = Math.min(dt, 0.1); time += live; truck.mud.set(d.mud || 0); mud.set(d.mud || 0); truck.turn(live); const buzz = (on ? 0.0045 + 0.004 * (d.revs || 0) : 0) + (tb ? tb.near * 0.012 : 0); loose.sway(d, live);
      group.position.set(d.x, d.y, d.z); group.rotation.set(-d.pitch, d.yaw, d.roll, 'YXZ'); loose.pose(d, live); sprung.position.y += Math.sin(time * 67) * buzz; sprung.rotation.z += Math.sin(time * 53) * buzz * 0.5; group.updateMatrixWorld(true); loose.press(d);
    },
  };
}
