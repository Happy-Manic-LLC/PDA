// Go-kart test: how high every bit of a vehicle is, seen from above: a grid over it with the highest point in each square, in its body's own
// space, so it leans and bounces with the body. (bun.js asks: does the roof touch the awning, and what does the awning fall down on?)
// Measured once for each vehicle, a slice at a time, the first time it comes near.
import * as THREE from 'three';
const S = 0.2, NX = 26, NZ = 44, X0 = -NX * S / 2, Z0 = -NZ * S / 2;
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), v = new THREE.Vector3(), M = new THREE.Matrix4();
export function buildCrown(rig, slice = 5000) {
  const body = rig.sprung || rig.group, H = new Float32Array(NX * NZ).fill(-9), skip = new Set(rig.tyres || []), api = { body, H, top: 0, done: false, tops: [] };
  const put = (p) => { const i = Math.floor((p.x - X0) / S), j = Math.floor((p.z - Z0) / S); if (i < 0 || j < 0 || i >= NX || j >= NZ) return; const k = j * NX + i; if (p.y > H[k]) H[k] = p.y; };
  function* work() {
    const list = []; rig.group.traverse((o) => { if (!o.isMesh || skip.has(o) || (o.material.transparent && !o.material.map) || o.isInstancedMesh || o.userData.still === false) return; for (let p = o; p && p !== rig.group; p = p.parent) if (!p.visible || skip.has(p)) return; list.push(o); }); let n = 0;
    for (const o of list) { const g = o.geometry, P = g.attributes.position, ix = g.index, N = ix ? ix.count : P.count, get = (i, t) => o.getVertexPosition(i, t).applyMatrix4(M); const fresh = () => { body.updateWorldMatrix(true, false); o.updateWorldMatrix(true, false); M.copy(body.matrixWorld).invert().multiply(o.matrixWorld); }; fresh();
      for (let i = 0; i < N; i += 3) { if (++n % slice === 0) { yield; fresh(); } get(ix ? ix.getX(i) : i, a); get(ix ? ix.getX(i + 1) : i + 1, b); get(ix ? ix.getX(i + 2) : i + 2, c); const l = Math.max(a.distanceTo(b), b.distanceTo(c), a.distanceTo(c)), m = Math.min(24, Math.max(1, Math.ceil(l / 0.17))); for (let p = 0; p <= m; p++) for (let q = 0; q <= m - p; q++) put(v.set(0, 0, 0).addScaledVector(a, 1 - (p + q) / m).addScaledVector(b, p / m).addScaledVector(c, q / m)); } }
    // (an aerial is not a roof)
    const was = H.slice(); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let m = -9, o = 0; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { if ((!p && !q) || i + p < 0 || j + q < 0 || i + p >= NX || j + q >= NZ) continue; const h = was[(j + q) * NX + i + p]; if (h > was[j * NX + i] - 0.35) o++; else m = Math.max(m, h); } if (!o) H[j * NX + i] = m; }
    let top = -9; for (const h of H) top = Math.max(top, h); api.top = top; for (let k = 0; k < H.length; k++) if (H[k] > top - 1.3) api.tops.push([X0 + (k % NX + 0.5) * S, H[k], Z0 + (Math.floor(k / NX) + 0.5) * S]); api.done = true;
  }
  const w = work(); api.step = () => { if (!api.done) w.next(); return api.done; };
  // the highest it is over a place in its own space (-9 = nothing there)
  api.at = (x, z) => { const i = Math.floor((x - X0) / S), j = Math.floor((z - Z0) / S); return i < 0 || j < 0 || i >= NX || j >= NZ ? -9 : H[j * NX + i]; };
  return api;
}
