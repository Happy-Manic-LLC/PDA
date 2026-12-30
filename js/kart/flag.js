// Go-kart test: the safety flag. A long springy fibreglass whip on the back of the kart with an orange pennant at the
// top. The tip has its own weight: it lags when the kart shoots off, whips forward when it stops, swings out in turns
// and thrashes after a landing. The pennant is a little chain of points dragged through the air by the pole's top.
import * as THREE from 'three';

const RINGS = 12, SIDES = 5, LINKS = 7, LEN = 2.15, FLY = 0.46, TALL = 0.26;
export function buildFlag(scene, kart) {
  const n = (RINGS + 1) * SIDES, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = [];
  for (let r = 0; r < RINGS; r++) for (let s = 0; s < SIDES; s++) { const a = r * SIDES + s, b = r * SIDES + (s + 1) % SIDES; idx.push(a, a + SIDES, b, b, a + SIDES, b + SIDES); }
  const g = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(pos, 3), aN = new THREE.BufferAttribute(nor, 3); g.setAttribute('position', aP); g.setAttribute('normal', aN); g.setIndex(idx);
  const pole = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#f2efe6' })); pole.castShadow = true; pole.frustumCulled = false; scene.add(pole);
  const fp = new Float32Array(LINKS * 2 * 3), fi = []; for (let i = 0; i < LINKS - 1; i++) { const a = i * 2; fi.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const fg = new THREE.BufferGeometry(), aF = new THREE.BufferAttribute(fp, 3); fg.setAttribute('position', aF); fg.setIndex(fi);
  const cloth = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ color: '#ff6a13', emissive: '#7a2600', side: THREE.DoubleSide })); cloth.castShadow = true; cloth.frustumCulled = false; scene.add(cloth);

  const V = () => new THREE.Vector3(), base = V(), up = V(), rest = V(), tip = V(), v = V(), off = V(), t = V(), c = V(), side = V(), fwd = V(), last = V(), top = V(), wind = V(), gust = V();          // (gust: which way a storm blows, and how hard (z))
  const links = Array.from({ length: LINKS }, () => ({ p: V(), q: V() })); let fresh = true, time = 0;
  const at = (s, o) => o.copy(base).addScaledVector(up, LEN * s * (1 - 0.18 * bend * s)).addScaledVector(off, s * s * (1.35 - 0.35 * s));       // along the pole: it bends more toward the top
  let bend = 0;
  function reset() { fresh = true; }
  function update(dt, d) {
    if (!pole.visible) return; time += dt; kart.group.updateMatrixWorld(true); kart.point('flag', base); kart.point('flagUp', up).sub(base).normalize(); rest.copy(base).addScaledVector(up, LEN);
    if (fresh || rest.distanceToSquared(tip) > 9) { tip.copy(rest); v.set(d.vx, 0, d.vz); }
    const steps = Math.max(1, Math.ceil(dt * 240)), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      // pulled back to straight, damped against the kart, dragged by the air, and heavy enough to sag a little
      t.subVectors(rest, tip); v.addScaledVector(t, 78 * h); v.x += -(v.x - d.vx) * 2.6 * h - v.x * 0.34 * h; v.z += -(v.z - d.vz) * 2.6 * h - v.z * 0.34 * h; v.y += -(v.y - (d.air ? d.vy : 0)) * 3.2 * h - 2 * h; tip.addScaledVector(v, h);
    }
    off.subVectors(tip, rest); off.addScaledVector(up, -off.dot(up)); const l = off.length(), most = 1.35; if (l > most) { off.multiplyScalar(most / l); const o = v.dot(off) / most; if (o > 0) v.addScaledVector(off, -o / most * 0.6); tip.copy(rest).add(off); } bend = Math.min(1, l / most);
    side.set(Math.cos(d.yaw), 0, -Math.sin(d.yaw)); fwd.set(Math.sin(d.yaw), 0, Math.cos(d.yaw));
    for (let r = 0; r <= RINGS; r++) { const s = r / RINGS, w = 0.0095 * (1 - 0.55 * s); at(s, c); for (let k = 0; k < SIDES; k++) { const a = k / SIDES * 6.2832, x = Math.cos(a), z = Math.sin(a), o = (r * SIDES + k) * 3; const nx = side.x * x + fwd.x * z, nz = side.z * x + fwd.z * z; nor[o] = nx; nor[o + 2] = nz; pos[o] = c.x + nx * w; pos[o + 1] = c.y; pos[o + 2] = c.z + nz * w; } }
    aP.needsUpdate = aN.needsUpdate = true;
    // the pennant
    at(0.94, top); if (fresh) { links.forEach((k, i) => { k.p.copy(top).addScaledVector(fwd, -i * FLY / (LINKS - 1)); k.q.copy(k.p); }); last.copy(top); fresh = false; }
    const hh = Math.min(dt, 0.03), seg = FLY / (LINKS - 1), sp = Math.hypot(d.vx, d.vz);
    links[0].p.copy(top); wind.set(0.7 + 0.5 * Math.sin(time * 0.9), 0, 0.5 * Math.cos(time * 0.7)); if (gust.z) { const k = gust.z * (9 + 4 * Math.sin(time * 7)); wind.x += gust.x * k; wind.z += gust.y * k; }
    for (let i = 1; i < LINKS; i++) { const k = links[i]; t.subVectors(k.p, k.q); k.q.copy(k.p); const flap = Math.sin(time * (13 + sp * 1.5) - i * 1.15) * (0.5 + sp * 0.5) * i / LINKS * 3.2; k.p.addScaledVector(t, 0.9).addScaledVector(wind, 5 * hh * hh); k.p.y -= 7 * hh * hh / (1 + sp * 0.25); k.p.addScaledVector(side, flap * hh * hh * 3); }
    for (let q = 0; q < 6; q++) for (let i = 1; i < LINKS; i++) { const a = links[i - 1].p, b = links[i].p; t.subVectors(b, a); const m = t.length() || 1e-4; b.copy(a).addScaledVector(t, seg / m); }
    // the pole's direction at the top is the pennant's height
    at(1, c); t.subVectors(c, top).normalize(); links.forEach((k, i) => { const w = TALL * (1 - i / (LINKS - 1) * 0.94) / 2, o = i * 6; fp[o] = k.p.x + t.x * w; fp[o + 1] = k.p.y + t.y * w; fp[o + 2] = k.p.z + t.z * w; fp[o + 3] = k.p.x - t.x * w; fp[o + 4] = k.p.y - t.y * w; fp[o + 5] = k.p.z - t.z * w; });
    aF.needsUpdate = true; fg.computeVertexNormals();
  }
  return { update, reset, gust, show(v) { pole.visible = cloth.visible = v; fresh = true; }, get lean() { return { side: off.dot(side), fwd: off.dot(fwd) }; } };
}
