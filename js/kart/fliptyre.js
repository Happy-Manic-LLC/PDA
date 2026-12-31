// Go-kart test: FLIP TOP's tyres (and CAP CRUSHER's, when the switch in the panel is on: T.truck.softTyres). Soft and wide, high in the
// middle and round at the shoulders. They are flat where they stand, crease when it digs in, and blow up like balloons with
// how fast they TURN: taller, narrower, rounder. That is worked out on the graphics card, one wheel at a time.
import * as THREE from 'three';
import { place } from './mesh.js';
import { mudcoat } from './mudcoat.js';
import { shine, R, AX } from './truck.js';
import { Kit, surfaced, clamp, lerp, ease, mir, D, RF, CH, HARD, RUB, PURPLE } from './flipkit.js';

// ---------------------------------------------------------------- a tyre with its wheel: a soft carcass with deep curved bars, a purple ring, a chrome dish. The outside is +x
// (round = how much lower its shoulders are than its middle: 0 is a flat tread)
export function tyreKit(tw, lean, round = 1, ring = PURPLE) {
  const K = new Kit(lean), w = tw / 2 * 0.962, r1 = 0.5, top = (x) => 0.5 - round * (0.044 * x * x + 0.046 * Math.abs(x) ** 5), CROSS = [0, 0.18, 0.36, 0.54, 0.7, 0.83, 0.92], half = [...CROSS.map((x) => [x, top(x) - 0.03]), [0.975, lerp(top(1), 0.355, 0.35) - 0.02], [1, 0.352], [0.985, 0.31], [0.89, 0.262], [0.66, 0.24]], prof = [...half.slice(1).reverse().map(([x, r]) => [-x, r]), ...half].map(([x, r]) => new THREE.Vector2(r, x * w));
  K.on(0, RUB, false); { const g = new THREE.LatheGeometry(prof, lean ? 44 : 72); g.deleteAttribute('uv'); K.add(g, '#1d1c1d', place(0, 0, 0, 0, 0, Math.PI / 2)); }
  // the bars: from just past the middle, sweeping back and over the shoulder
  const n = 17, at = (a, r, x) => new THREE.Vector3(x, Math.cos(a) * r, Math.sin(a) * r);
  for (let i = 0; i < n; i++) for (const s of mir) { const a0 = (i + (s > 0 ? 0 : 0.5)) / n * Math.PI * 2, L = [[-0.06, 0, top(0), 1], [0.18, 0.08, top(0.18), 1], [0.4, 0.145, top(0.4), 1.03], [0.6, 0.19, top(0.6), 1.07], [0.78, 0.225, top(0.78), 1.1], [0.93, 0.248, top(0.93), 1.12], [1.012, 0.262, lerp(top(1), 0.375, 0.45), 0.98], [1.014, 0.268, 0.36, 0.5]], pos = [], ix = [];
    const ring = L.map(([x, da, r, k]) => { const a = a0 + da, hw = 0.062 * k, low = r - 0.055, xo = x * w * s, xi = x > 0.9 ? xo - s * 0.035 : xo; return [at(a - hw * 1.25, low, xi), at(a - hw, r, xo), at(a + hw, r, xo), at(a + hw * 1.25, low, xi)]; });
    for (let e = 0; e < 3; e++) for (let k = 0; k < L.length - 1; k++) { const b = pos.length / 3; for (const q of [ring[k][e], ring[k][e + 1], ring[k + 1][e], ring[k + 1][e + 1]]) pos.push(q.x, q.y, q.z); if (s > 0) ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); else ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    { const b = pos.length / 3; for (const q of ring[0]) pos.push(q.x, q.y, q.z); if (s > 0) ix.push(b, b + 2, b + 1, b, b + 3, b + 2); else ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); K.add(g, i % 3 ? '#2b2928' : '#312e2c', null); }
  const X = (x) => [x, 0, 0, 0, 0, Math.PI / 2], ringed = (r, t, x, c, seg = 40) => K.add(new THREE.TorusGeometry(r, t, 8, seg), c, place(x, 0, 0, 0, Math.PI / 2, 0)), lathe = (l, c) => { const g = new THREE.LatheGeometry(l.map(([r, x]) => new THREE.Vector2(r, x)), 36); g.deleteAttribute('uv'); K.add(g, c, place(0, 0, 0, 0, 0, -Math.PI / 2)); };
  K.on(0, [0.65, 0.25, 0, 0], false); lathe([[0.255, w * 0.86], [0.255, w * 1.0], [0.248, w * 1.03], [0.205, w * 1.03], [0.198, w * 1.0], [0.198, w * 0.9]], ring);
  K.on(0, CH, false); lathe([[0.2, w * 0.98], [0.192, w * 0.97], [0.182, w * 0.78], [0.166, w * 0.55], [0.15, w * 0.5]], '#e4e7ea'); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; K.cyl(0.0085, 0.0095, 0.016, '#f4f6f8', [w * 1.035 + 0.004, Math.cos(a) * 0.227, Math.sin(a) * 0.227, 0, 0, Math.PI / 2], 6); }
  K.on(0, HARD, false); K.cyl(0.155, 0.155, 0.012, '#0d0e10', X(w * 0.46), 28); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; K.box(0.03, 0.075, 0.046, '#26282c', [w * 0.52, Math.cos(a) * 0.108, Math.sin(a) * 0.108, a, 0, 0]); } K.on(0, CH, false); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; K.cyl(0.0085, 0.0085, 0.03, '#d8dce0', [w * 0.56, Math.cos(a) * 0.086, Math.sin(a) * 0.086, 0, 0, Math.PI / 2], 6); }
  K.on(0, HARD, false); K.cyl(0.068, 0.072, 0.05, '#1a1b1e', X(w * 0.57), 18); K.cyl(0.04, 0.046, 0.085, '#0e0f11', X(w * 0.62), 14); K.cyl(0.235, 0.235, 0.012, '#121316', X(-w * 0.7), 24); return K;
}

// ---------------------------------------------------------------- the rubber: uN = which way the ground is, in the wheel's own directions; uQ = how far it is pushed in; uG = how much taller it has got, uS = how much narrower
export function rubber(std, uGlow) {
  const u = { uN: { value: new THREE.Vector3(0, -1, 0) }, uQ: { value: 0 }, uW: { value: 0 }, uTw: { value: 0 }, uHW: { value: 0.55 }, uG: { value: 0 }, uS: { value: 0 } }, k = (v) => (RF * v).toFixed(3), m = surfaced(std({ vertexColors: true, metalness: 1, roughness: 1, envMapIntensity: 1 }), uGlow, (sh) => { Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uN; uniform float uQ, uW, uTw, uHW, uG, uS; varying vec3 vCrease;').replace('#include <begin_vertex>', `#include <begin_vertex>
      if (aSurf.w > 0.5) { float r = length(position.yz), soft = smoothstep(${k(0.5)}, ${k(0.68)}, r), sideOn = clamp(abs(position.x) / uHW, 0.0, 1.0); float ang = uTw * soft * soft, ca = cos(ang), sa = sin(ang); transformed.yz = mat2(ca, sa, -sa, ca) * transformed.yz;
        float a = atan(position.z, position.y), wall = soft * (1.0 - smoothstep(${k(0.8)}, ${k(0.95)}, r)) * smoothstep(0.6, 0.95, sideOn); float fold = a * 11.0 + r * 13.0 + 0.6 * sin(a * 4.0); vCrease = vec3(position.z, position.y, wall * uW); transformed.x += sign(position.x) * wall * uW * 0.055 * sin(fold);
        transformed.yz *= 1.0 + uG * soft * (1.0 - 0.6 * sideOn * sideOn); transformed.x *= 1.0 - uS * soft;
        float full = ${RF.toFixed(3)} * (1.0 + uG), dd = dot(transformed, uN), in1 = max(0.0, dd - (full - uQ)); transformed -= uN * in1 * 0.985; float near1 = smoothstep(${k(0.25)}, ${k(0.86)}, dd); transformed.x += sign(position.x) * soft * sideOn * sideOn * near1 * uQ * 0.72 * (1.0 - 0.45 * smoothstep(${k(0.9)}, ${k(1)}, r)); } else vCrease = vec3(0.0, 1.0, 0.0);`); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCrease;').replace('#include <color_fragment>', '#include <color_fragment>\nif (vCrease.z > 0.01) { float a = atan(vCrease.x, vCrease.y), k = vCrease.z * sin(a * 11.0 + length(vCrease.xy) * 13.0 + 0.6 * sin(a * 4.0) + 0.9); diffuseColor.rgb = diffuseColor.rgb * (1.0 + min(k, 0.0) * 0.85) + vec3(0.085, 0.08, 0.075) * pow(max(k, 0.0), 2.0); }'); }); m.userData.u = u; return m;
}
// how blown up each of the four is (0..1), from how fast it turns: they swell quickly, and go down slowly
export const blowUp = (g, wheel, dt) => { for (let i = 0; i < 4; i++) { const to = clamp((Math.abs(wheel[i].spin) - 3.5) / 15.5) ** 1.4; g[i] += (to - g[i]) * ease(to > g[i] ? 4.2 : 2.1, dt); } return g; };
// which way the ground is under it, from how high it is under each wheel
const N = new THREE.Vector3(), M = new THREE.Matrix4();
export function groundUnder(d, ax, az) { const W = d.wheel, near = !d.air && !(d.over > 0), sp = near ? clamp((W[0].g + W[1].g - W[2].g - W[3].g) / (4 * az), -1, 1) : 0, sr = near ? clamp((W[0].g + W[2].g - W[1].g - W[3].g) / (4 * ax), -1, 1) : 0, sy = Math.sin(d.yaw), cy = Math.cos(d.yaw); return N.set(-(sr * cy + sp * sy), 1, -(-sr * sy + sp * cy)).normalize().negate(); }
export const pressOn = (m, u, n) => { M.copy(m.matrixWorld).invert(); u.uN.value.copy(n).transformDirection(M); };

// ---------------------------------------------------------------- the same four on CAP CRUSHER, only to look at: off until T.truck.softTyres is on
export function softTyres(renderer, truck, T, phone) {
  let made = null; const g = [0, 0, 0, 0], sq = [0.05, 0.05, 0.05, 0.05], KX = 0.93, KR = 0.815 / RF;
  function make() { const uGlow = { value: 0.1 }, env = shine(renderer), rub = [0, 1, 2, 3].map(() => rubber((o) => new THREE.MeshStandardMaterial({ envMap: env, ...o }), uGlow)), mud = mudcoat(rub, { tyres: rub }), geo = tyreKit(0.65, phone, T.flip.shape.round, '#d9a21b').skin(null, D); for (const m of rub) m.customProgramCacheKey = () => 'flip-tyre'; geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight'); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
    const list = truck.wheels.map((w, i) => { const m = new THREE.Mesh(geo, rub[i]); m.castShadow = m.receiveShadow = true; m.scale.set((i % 2 ? -1 : 1) * KX, KR, KR); rub[i].userData.u.uHW.value = 0.325 * D; w.pivot.add(m); return m; }); truck.mats.push(...rub); return { list, rub, mud }; }
  return { g, get on() { return !!T.truck.softTyres; }, update(d, dt) {
    const on = !!T.truck.softTyres; if (!on && !made) return; made ||= make(); truck.wheels.forEach((w, i) => { w.m.visible = !on; made.list[i].visible = on; }); if (!on) return; blowUp(g, d.wheel, dt); made.mud.set(d.mud || 0); const F = T.flip, n = groundUnder(d, AX, 1.92); let up = 0;
    for (let i = 0; i < 4; i++) { const q = d.wheel[i], want = q.hit ? 0.06 * clamp(q.load, 0, 1.6) * F.tyreSoft * (1 - 0.5 * g[i]) : 0; sq[i] += (want - sq[i]) * ease(want > sq[i] ? 30 : 13, dt); up += (g[i] * F.grow * R - sq[i]) / 4; truck.wheels[i].m.parent.updateMatrixWorld?.(); }
    truck.group.position.y += up; truck.group.updateMatrixWorld(true); truck.wheels.forEach((w, i) => { const u = made.rub[i].userData.u, m = made.list[i]; m.rotation.x = w.m.rotation.x; w.pivot.position.y += g[i] * F.grow * R - sq[i] - up; w.pivot.updateMatrixWorld(true); pressOn(m, u, n); u.uQ.value = sq[i]; u.uG.value = g[i] * F.grow; u.uS.value = g[i] * F.shrink; });
  } };
}
