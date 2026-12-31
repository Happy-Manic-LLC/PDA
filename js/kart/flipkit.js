// Go-kart test: what FLIP TOP is put together with: its size, and shapes that each know which bone they hang on and how they
// take the light. Laid out in tyre diameters, made into metres at the end.
import * as THREE from 'three';
import { Parts, place } from './mesh.js';
import { R } from './truck.js';

// it is drawn in tyre diameters, and all of it is made this much bigger than its wheels are to the driving (R, 0.8 m)
export const SIZE = 1.06, D = R * 2 * SIZE, RF = R * SIZE, mir = [1, -1];
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (r, dt) => 1 - Math.exp(-r * dt);
export const LIMEC = '#9fe60a', BLACK = '#17181b', STEEL = '#8b9097', CHROME = '#eef1f4', DARK = '#2a2c31', PURPLE = '#7a12c8';
// how a thing takes the light: metal, rough, glows in the dark, rubber
export const CH = [1, 0.14, 0, 0], ST = [0.85, 0.42, 0, 0], HARD = [0.25, 0.5, 0, 0], SHINY = [0.3, 0.2, 0, 0], NEON = [0.15, 0.3, 1, 0], RUB = [0, 0.92, 0, 1], HOT = [0.9, 0.3, 0, 0];

// (lean = on a phone: rounder things have fewer sides)
export class Kit extends Parts {
  constructor(lean = false) { super(); this.lean = lean; this.b = 0; this.s = HARD; this.f = true; this.m = null; }          // (m = everything added from now on is moved by this)
  on(bone, surf = this.s, fit = true) { this.b = bone; this.s = surf; this.f = fit; return this; }          // (fit: it is part of the body, and is pulled about with it)
  cyl(a, b, h, c, at, n = 12, ...o) { return super.cyl(a, b, h, c, at, this.lean ? Math.max(5, Math.round(n * 0.62)) : n, ...o); } ball(r, c, at, d = 1, ...o) { return super.ball(r, c, at, this.lean ? Math.max(0, d - 1) : d, ...o); } tube(p, r, c, shut, n, k = 8, ...o) { return super.tube(p, r, c, shut, this.lean ? Math.max(1, Math.round(n * 0.6)) : n, this.lean ? Math.max(5, Math.round(k * 0.7)) : k, ...o); }
  add(geo, c, at, j) { if (this.m) at = this.m.clone().multiply(at instanceof THREE.Matrix4 ? at : place(...(at || []))); super.add(geo, c, at, j); Object.assign(this.list.at(-1), { b: this.b, s: this.s, f: this.f }); return this; }
  skin(fit, k = 1) {
    let n = 0, ni = 0; for (const { geo } of this.list) { n += geo.attributes.position.count; ni += geo.index ? geo.index.count : geo.attributes.position.count; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), srf = new Uint8Array(n * 4), si = new Uint16Array(n * 4), sw = new Uint8Array(n * 4), ix = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let o = 0, q = 0;
    for (const { geo, c, m, b, s, f } of this.list) { const P = geo.attributes.position, N = geo.attributes.normal, at = o; nm.getNormalMatrix(m);
      for (let i = 0; i < P.count; i++, o++) { v.fromBufferAttribute(P, i).applyMatrix4(m); if (f && fit) fit(v); pos.set([v.x * k, v.y * k, v.z * k], o * 3); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], o * 3); const cc = geo.attributes.color; if (cc) col.set([cc.getX(i), cc.getY(i), cc.getZ(i)], o * 3); else col.set([c.r, c.g, c.b], o * 3); srf.set(s.map((x) => x * 255), o * 4); si[o * 4] = b; sw[o * 4] = 255; }
      const flip = m.determinant() < 0; if (geo.index) { const I = geo.index.array; for (let i = 0; i < I.length; i += 3) { ix[q++] = at + I[i]; ix[q++] = at + I[i + (flip ? 2 : 1)]; ix[q++] = at + I[i + (flip ? 1 : 2)]; } } else for (let i = 0; i < P.count; i++) ix[q++] = at + i; geo.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSurf', new THREE.BufferAttribute(srf, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.4, 0), 5); this.list = []; return g;
  }
}
// a pipe along points, with colours along it, its end cut off at a slant, and a dark inside
export function pipe(pts, r, cols, slant, seg = 26, rs = 14) {
  const C = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), F = C.computeFrenetFrames(seg, false), pos = [], nor = [], col = [], ix = [], n = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(), c2 = new THREE.Color(), tip = C.getPointAt(1), dir = C.getTangentAt(1), up = new THREE.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
  for (const inside of [0, 1]) { const from = inside ? seg - 5 : 0, rr = inside ? r * 0.84 : r, base = pos.length / 3; for (let i = from; i <= seg; i++) { const u = i / seg; C.getPointAt(u, p); const k = u * (cols.length - 1), j = Math.min(cols.length - 2, k | 0); c.set(cols[j]).lerp(c2.set(cols[j + 1]), k - j); if (inside) c.setRGB(0.02, 0.012, 0.03);
      for (let a = 0; a <= rs; a++) { const w = a / rs * Math.PI * 2; n.copy(F.normals[i]).multiplyScalar(Math.cos(w)).addScaledVector(F.binormals[i], Math.sin(w)); const cut = Math.max(0, (u - 0.86) / 0.14) * n.dot(up) * -slant * r; pos.push(p.x + n.x * rr + dir.x * cut, p.y + n.y * rr + dir.y * cut, p.z + n.z * rr + dir.z * cut); const s = inside ? -1 : 1; nor.push(n.x * s, n.y * s, n.z * s); col.push(c.r, c.g, c.b); } }
    const m = rs + 1, h = seg - from; for (let i = 0; i < h; i++) for (let a = 0; a < rs; a++) { const q = base + i * m + a; if (inside) ix.push(q, q + m, q + 1, q + 1, q + m, q + m + 1); else ix.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); return { g, tip, dir };
}
// the material for all of that: metal, shine and glow come with each corner
export const surfaced = (m, uGlow, extra = null) => { m.onBeforeCompile = (sh) => { sh.uniforms.uGlow = uGlow; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSurf; varying vec4 vSurf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = aSurf;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSurf; uniform float uGlow;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(vSurf.y, 0.6, mudOn);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vSurf.x * (1.0 - mudOn);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vSurf.z * uGlow * (1.0 - mudOn * 0.85);'); extra?.(sh); }; return m; };
