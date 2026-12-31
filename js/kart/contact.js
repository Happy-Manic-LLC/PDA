// Go-kart test: does anything on a truck touch one of its tires? Every part of it is measured, point by point, against the shape the soft tires
// have at that moment (blown up, flattened, wrinkled, steered). SHOW TIRE CONTACT in FLIP TOP's and SHAKEN's tuning folders puts bright red on
// whatever touches one, and it shows through the tire. Nothing is made until the switch is on.
import * as THREE from 'three';
import { D } from './flipkit.js';

const STEP = 0.035, M = new THREE.Matrix4(), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), step = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
// all of its surface as points, each with the thing that moves it. (parts: one list for every bone or mesh)
export function pointsOf(group, tyres) {
  const out = []; group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.isMesh || tyres.includes(o) || o.userData.still === false || (o.material.transparent && !o.material.map)) return; const g = o.geometry, P = g.attributes.position, si = g.attributes.skinIndex, ix = g.index, C = g.attributes.color, n = ix ? ix.count : P.count, by = new Map(), seen = new Set();
    const put = (i, p) => { const k = o.isSkinnedMesh ? si.getX(i) : 0; let l = by.get(k); if (!l) by.set(k, (l = [])); const key = `${k},${Math.round(p.x / 0.02)},${Math.round(p.y / 0.02)},${Math.round(p.z / 0.02)}`; if (seen.has(key)) return; seen.add(key); l.push(p.x, p.y, p.z, C ? (Math.round(C.getX(i) * 255) << 16) | (Math.round(C.getY(i) * 255) << 8) | Math.round(C.getZ(i) * 255) : 0); };
    for (let i = 0; i < n; i += 3) { const [x, y, z] = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)); a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y); c.fromBufferAttribute(P, z); const m = Math.min(40, Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), a.distanceTo(c)) / STEP))); for (let p = 0; p <= m; p++) for (let q = 0; q <= m - p; q++) { v.set(0, 0, 0).addScaledVector(a, 1 - (p + q) / m).addScaledVector(b, p / m).addScaledVector(c, q / m); put(x, v); } }
    for (const [k, l] of by) out.push({ o, bone: o.isSkinnedMesh ? o.skeleton.bones[k] : null, inv: o.isSkinnedMesh ? o.skeleton.boneInverses[k] : null, pts: l, name: o.isSkinnedMesh ? o.skeleton.bones[k].name : o.name || o.parent?.name || o.type });
  });
  return out;
}
// what is inside a tire (or closer to it than `near`): f(part, tire, how deep, x, y, z in the world)
export function touching(parts, tyres, near, f) {
  const w = tyres.map((t) => { const u = t.material.userData.u, hub = t.parent; return { inv: new THREE.Matrix4().copy(hub.matrixWorld).invert(), G: u.uG.value, S: u.uS.value, Q: u.uQ.value, W: u.uW.value, hw: u.uHW.value * 0.962 * 1.014, n: new THREE.Vector3().copy(u.uN.value).transformDirection(t.matrix) }; });
  for (const p of parts) {
    if (p.o.visible === false) continue; if (p.bone) M.multiplyMatrices(p.bone.matrixWorld, p.inv); else M.copy(p.o.matrixWorld);
    for (let i = 0; i < p.pts.length; i += 4) { v.set(p.pts[i], p.pts[i + 1], p.pts[i + 2]).applyMatrix4(M);
      for (let k = 0; k < 4; k++) { const t = w[k]; a.copy(v).applyMatrix4(t.inv); const r = Math.hypot(a.y, a.z), x = Math.abs(a.x); if (x > t.hw + 0.16 || r < 0.262 * D || r > 0.62 * D) continue;
        const e = Math.min(1, x / t.hw), R0 = D * (0.5 - 0.044 * e * e - 0.046 * e ** 5) * (1 + t.G * (1 - 0.6 * e * e)), down = Math.max(0, (a.y * t.n.y + a.z * t.n.z) / (D / 2)), wall = t.hw * (1 - t.S) + 0.055 * t.W * (r < 0.46 * D ? 1 : 0) + t.Q * 0.72 * step((down - 0.25) / 0.61); if (r - R0 > near || x - wall > near) continue; f(p, k, Math.min(R0 - r, wall - x), v, i); break; } }
  }
}
export function buildContact(scene) {
  let mesh = null, parts = null, of = null; const MAX = 6000;
  return { count: 0, names: [], update(rig, on) {
    if (!on || !rig) { if (mesh) mesh.visible = false; parts = null; of = null; return; }
    if (of !== rig || parts.at === undefined || rig.meshes && parts.m !== rig.meshes[0]) { parts = pointsOf(rig.group, rig.tyres); parts.at = 1; parts.m = rig.meshes?.[0]; of = rig; }
    if (!mesh) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3)); mesh = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ff0010', size: 0.06, depthTest: false, transparent: true, toneMapped: false, fog: false })); mesh.frustumCulled = false; mesh.renderOrder = 50; scene.add(mesh); }
    let n = 0; const P = mesh.geometry.attributes.position, s = new Set(); touching(parts, rig.tyres, 0.004, (p, k, d, q) => { s.add(p.name); if (n < MAX) P.setXYZ(n++, q.x, q.y, q.z); }); P.needsUpdate = true; mesh.geometry.setDrawRange(0, n); mesh.visible = n > 0; this.count = n; this.names = [...s];
  } };
}
