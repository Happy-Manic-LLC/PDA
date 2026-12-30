// Go-kart test: the funnel itself, from the wall cloud down to the dirt (stormview.js puts it where storm.js says it is).
//   before it   a dark wall cloud comes down under the storm's base and turns slowly, with rags of cloud under it, and rain hangs to one side
//   forming     a thin funnel comes down out of that, wavering; before it gets there, dust is already going round on the ground beneath it
//   the thing   two layers: a dark core, and round it a see-through sleeve whose streaks climb as they go round. At its foot a skirt of what it is picking up
//   strong      (EF4 and up) smaller ones going round the big one, coming and going
//   the end     it thins to a rope, bends over sideways, comes apart in the middle, and the top half goes back up
// All of it is a handful of meshes the graphics card bends (BEND: the same bend for every part, and again below in plain numbers for what goes round it).
import * as THREE from 'three';
import { rng } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const HIGH = 92, TONE = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

export function buildFunnel(twist, { U, phone, T }) {
  const F = { uFun: { value: 0 }, uThin: { value: 0 }, uR: { value: 5 }, uSeed: { value: 0 }, uLean: { value: new THREE.Vector2() }, uForce: { value: 0 }, uTurn: { value: 0 }, uWave: { value: 0 }, uAside: { value: new THREE.Vector2() }, uCut: { value: new THREE.Vector4(-1, -1, 1, 1) }, uBack: { value: 0 }, uDust: { value: 0 }, uWide: { value: 15 }, uSkirt: { value: 0 }, uTall: { value: 10 }, uMany: { value: 0 }, uFall: { value: 0 }, uIce: { value: 0 } };
  const all = { ...U, ...F }, mat = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: all, ...o }), put = (g, m, order) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; twist.add(q); return q; };
  const BEND = `uniform float uT, uThin, uSeed, uR, uCloud, uWave, uTurn; uniform vec2 uLean, uAside;
    vec2 bend(float h) { float s = uT * 0.55 + uSeed, k = mix(1.0, 2.6, uThin), q = 1.0 - h; return uLean * h * h * 26.0 + vec2(sin(s + h * 4.2), cos(s * 0.83 + h * 3.6)) * (uR * 0.35 + 2.2) * k * h * (1.25 - h) + vec2(sin(h * 13.0 - uT * 1.7), cos(h * 11.0 - uT * 1.4)) * (uThin * 3.0 + uWave * 1.7) * (1.0 - h * 0.6) + vec2(sin(uT * 0.61 + uSeed * 2.0), cos(uT * 0.47 + uSeed)) * uR * 0.34 * q * q * q + uAside * sin(3.14159 * min(1.0, h * 1.04)); }`;
  // the lines of a grid: `across` round by `up` high, as (share of the way round, share of the way up)
  const grid = (across, up, pow = 1) => { const p = [], ix = []; for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) { p.push(i / across, Math.pow(j / up, pow), 0); if (j && i) { const a = j * (across + 1) + i, b = a - across - 1; ix.push(b - 1, b, a, b - 1, a, a - 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; };
  // lightning behind it draws its outline; everything else only lights it up a little
  const LIT = `uniform float uBack; uniform vec3 uHue; uniform vec4 uFlash; uniform vec3 uHaze, uTint; uniform float uVis;`;

  // ---------------------------------------------------------------- the funnel: core and sleeve, one shape, two sizes
  const tube = grid(phone ? 26 : 40, phone ? 34 : 52, 1.15);
  const funnel = (sleeve) => mat({ side: THREE.DoubleSide, forceSinglePass: true, defines: sleeve ? { SLEEVE: 1 } : {},
    vertexShader: `${BEND} uniform float uFun, uForce; varying float vH, vA, vE, vD; varying vec3 vN2;
      float wide(float h, float tip) { float r = mix(uR, uR * 2.2 + 12.0, pow(h, 1.8)); r *= mix(1.0, 0.16 + 0.5 * h, uThin); r *= mix(smoothstep(-0.03, 0.42, h - tip) * 0.85 + 0.05, 1.0, smoothstep(0.93, 1.0, uFun)); r = max(r, 0.25); r += smoothstep(0.72, 0.95, h) * 20.0 * uCloud;
        #ifdef SLEEVE
        return r * 1.0 + 0.3;
        #else
        return r * mix(0.6, 0.72, clamp(uForce / 5.0, 0.0, 1.0));
        #endif
      }
      void main() { float tip = mix(0.82, 0.0, uFun), h = mix(tip, 1.0, position.y), a = position.x * 6.28318, r = wide(h, tip), r2 = wide(h + 0.02, tip), w = 1.0 - smoothstep(0.7, 0.9, h);
        r *= 1.0 + w * (0.085 * sin(a * 2.0 + h * 9.0 - uTurn * 2.6) + 0.055 * sin(a * 3.0 - h * 17.0 - uTurn * 3.7) + 0.05 * sin(h * 21.0 - uT * 1.9 + uSeed) + 0.035 * sin(a * 5.0 + h * 33.0 - uTurn * 5.0));
        vec2 c = bend(h); vec3 p = vec3(c.x + sin(a) * r, h * ${HIGH.toFixed(1)} + (1.0 - uCloud) * 14.0 * smoothstep(0.7, 1.0, h), c.y + cos(a) * r); vec4 m = modelViewMatrix * vec4(p, 1.0); vN2 = normalize(normalMatrix * vec3(sin(a), -(r2 - r) / ${(HIGH * 0.02).toFixed(2)}, cos(a))); vH = h; vA = position.x; vE = abs(dot(vN2, normalize(m.xyz))); vD = length(m.xyz) / max(0.02, length(modelMatrix[0].xyz)); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying float vH, vA, vE, vD; varying vec3 vN2; uniform sampler2D uN; uniform float uT, uTurn, uCloud, uFun, uForce; uniform vec4 uCut; ${LIT}
      void main() { float str = clamp(uForce / 5.0, 0.0, 1.0), climb = uTurn * 0.34;
        // (up and round: the pattern leans over, and slides along its own lean)
        float n = texture2D(uN, vec2(vA * 2.0 - uTurn * 0.30 - vH * 1.3, vH * 0.8 - climb * 0.5)).r, q = texture2D(uN, vec2(vA * 6.0 - uTurn * 0.72 - vH * 2.2, vH * 0.9 - climb)).r, f = texture2D(uN, vec2(vA * 11.0 - uTurn * 1.1 - vH * 3.0, vH * 1.7 - climb * 1.6)).r;
        float foot = smoothstep(0.32, 0.0, vH) * smoothstep(0.9, 1.0, uFun), top = smoothstep(0.8, 0.98, vH), rim = pow(1.0 - vE, 2.2) * uBack * uFlash.z; vec3 dirt = uTint * uTint;
        #ifdef SLEEVE
        float s = smoothstep(0.34, 0.74, q * 0.62 + f * 0.42 + n * 0.12); vec3 col = mix(vec3(0.034, 0.038, 0.035), vec3(0.165, 0.176, 0.158), s) * mix(1.12, 0.6, str) * (0.75 + 0.45 * vN2.x); col = mix(col, dirt * (0.3 + 0.9 * s), foot * 0.8);
        float a = smoothstep(0.0, 0.62, vE) * (0.14 + 0.72 * s) * mix(0.85, 1.0, str) + rim * 0.8;
        #else
        float s = clamp((n * 0.62 + q * 0.5 - 0.3) * 2.0, 0.0, 1.0); vec3 col = mix(vec3(0.010, 0.012, 0.011), vec3(0.072, 0.078, 0.068), s) * mix(1.15, 0.55, str) * (0.7 + 0.5 * vN2.x * vN2.x); col = mix(col, dirt * (0.2 + 0.5 * s), foot * 0.7);
        float a = smoothstep(0.02, 0.42, vE) * (0.86 + 0.2 * s);
        #endif
        float hz = 1.0 - exp(-vD / uVis); col = mix(col, uHaze, min(0.42, hz)); col += uHue * uFlash.z * (0.06 * s * (1.0 - uBack) + rim * 0.0) + uHue * rim * 0.55; a *= 1.0 - top; a *= mix(1.0, uCloud, smoothstep(0.66, 0.8, vH));
        // coming apart: nothing between the two ends
        a *= max(uCut.z * smoothstep(uCut.x + 0.03, uCut.x - 0.05, vH), smoothstep(uCut.y - 0.03, uCut.y + 0.06, vH)); if (a < 0.01) discard; gl_FragColor = vec4(col, min(0.97, a));${TONE}
      }` });
  const core = put(tube, funnel(false), 3), sleeve = put(tube, funnel(true), 3.4);

  // ---------------------------------------------------------------- the wall cloud: a ragged slab under the base, going round
  const wall = put(grid(phone ? 30 : 48, 9), mat({ side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `${BEND} uniform sampler2D uN; varying vec2 vP; varying float vR, vL, vD; void main() { float t = position.y, a = position.x * 6.28318, r = 84.0 * t + 6.0 * min(1.0, t * 40.0), w = uT * 0.045; vec2 q = vec2(sin(a - w), cos(a - w)) * r; float n = texture2D(uN, q * 0.0085).r, n2 = texture2D(uN, q * 0.024 + 0.4).r; float y = 76.0 - 3.0 * sin(t * 3.1) + 20.0 * smoothstep(0.5, 1.0, t) - (n - 0.4) * 17.0 * smoothstep(0.1, 0.4, t) - (n2 - 0.5) * 11.0 + (1.0 - uCloud) * 30.0; vL = (n - 0.4) * 1.4 + (n2 - 0.5); vP = q; vR = t; vec2 c = bend(0.92) * 0.8; vec4 m = modelViewMatrix * vec4(c.x + sin(a) * r, y, c.y + cos(a) * r, 1.0); vD = length(m.xyz) / max(0.02, length(modelMatrix[0].xyz)); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec2 vP; varying float vR, vL, vD; uniform sampler2D uN; uniform float uT, uCloud; ${LIT} void main() { float n = texture2D(uN, vP * 0.011 + uT * 0.002).r, q = texture2D(uN, vP * 0.034 - uT * 0.003).r, s = clamp(n * 0.6 + q * 0.6 - 0.25, 0.0, 1.0); vec3 col = mix(vec3(0.016, 0.021, 0.018), vec3(0.082, 0.097, 0.081), s) * (1.0 - 0.45 * clamp(vL, 0.0, 1.0)); float hz = 1.0 - exp(-vD / uVis); col = mix(col, uHaze * 0.8, min(0.4, hz)); col += uHue * uFlash.z * 0.12 * s;
      float rag = texture2D(uN, vP * 0.021 + 0.7).r; float a = smoothstep(1.0, 0.34, vR + (q - 0.5) * 0.7 + (rag - 0.5) * 0.9 * smoothstep(0.25, 0.7, vR)) * smoothstep(0.05, 0.75, uCloud) * (0.8 + 0.25 * s); if (a < 0.01) discard; gl_FragColor = vec4(col, min(0.96, a));${TONE} }` }), 2.5);
  // the rags under it: soft tatters that drift round with it, torn off and pulled up again
  const scud = (() => { const N = phone ? 12 : 24, R = rng(77), s = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) s[i] = R(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4));
    const m = new THREE.Points(g, mat({ vertexShader: `attribute vec4 aS; ${BEND} uniform float uScale, uVis; varying float vA, vS, vK; void main() { float p = fract(aS.x + uT * (0.02 + 0.02 * aS.w)), r = 12.0 + 56.0 * aS.z, a = aS.y * 6.28318 + uT * 0.055 * (1.4 - aS.z); vec2 c = bend(0.9) * 0.8; vec4 m = modelViewMatrix * vec4(c.x + sin(a) * r, 61.0 + 15.0 * p + 6.0 * aS.w + (1.0 - uCloud) * 24.0, c.y + cos(a) * r, 1.0); float k = max(0.02, length(modelMatrix[0].xyz)); vA = sin(p * 3.14159) * smoothstep(0.4, 1.0, uCloud) * 0.85; vS = aS.w; vK = min(0.25, 0.5 * (1.0 - exp(-length(m.xyz) / k / uVis))); gl_PointSize = min(${phone ? '200.0' : '420.0'}, (17.0 + 22.0 * aS.w) * k * uScale / max(0.5, -m.z)); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying float vA, vS, vK; uniform sampler2D uN; uniform float uT; ${LIT} void main() { vec2 q = (gl_PointCoord - 0.5) * vec2(1.0, 1.7); float d = length(q) * 2.0, n = texture2D(uN, gl_PointCoord * vec2(0.42, 0.3) + vS * 3.0 + uT * 0.004).r, e = texture2D(uN, gl_PointCoord * 0.9 + vS * 7.0).r, a = vA * smoothstep(0.32, 0.75, (1.0 - d) * 0.8 + n * 0.62 + e * 0.42 - 0.5) * smoothstep(1.0, 0.7, length(gl_PointCoord - 0.5) * 2.0); if (a < 0.012) discard; gl_FragColor = vec4(mix(vec3(0.018, 0.023, 0.020) + 0.045 * n * n, uHaze, vK) + uHue * uFlash.z * 0.08, a);${TONE} }` })); m.frustumCulled = false; m.renderOrder = 2.7; twist.add(m); return m; })();
  // rain and hail, hanging to one side of it in grey sheets
  const curtain = put((() => { const g = new THREE.BufferGeometry(), p = [], ix = [], L = [[104, 0], [132, 0.37]], N = phone ? 12 : 20; L.forEach(([r, off], k) => { for (let i = 0; i <= N; i++) for (const y of [0, 1]) p.push(i / N, y, r + off); for (let i = 0; i < N; i++) { const b = k * (N + 1) * 2 + i * 2; ix.push(b, b + 2, b + 1, b + 2, b + 3, b + 1); } }); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; })(), mat({ side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `uniform float uSeed; varying vec2 vP; varying float vO, vN3; void main() { float r = floor(position.z), a = uSeed * 1.7 + (position.x - 0.5) * 2.15; vO = fract(position.z); vec4 m = modelViewMatrix * vec4(sin(a) * r, position.y * 98.0 - 4.0, cos(a) * r, 1.0); vP = position.xy; vN3 = length(m.xyz) / max(0.02, length(modelMatrix[0].xyz)); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec2 vP; varying float vO, vN3; uniform sampler2D uN; uniform float uT, uFall, uIce; ${LIT} void main() { float x = vP.x + vP.y * 0.07, big = texture2D(uN, vec2(x * 1.3 + vO - uT * 0.004, 0.3 + vO)).r, s = texture2D(uN, vec2(x * 15.0 + vO * 5.0, vP.y * 0.5 + uT * 0.75)).r, f = texture2D(uN, vec2(x * 34.0, vP.y * 0.9 + uT * 1.3 + vO)).r; float a = smoothstep(0.0, 0.22, vP.x) * smoothstep(1.0, 0.78, vP.x) * smoothstep(1.0, 0.8, vP.y) * smoothstep(0.25, 0.7, big + 0.08) * (0.3 + 0.55 * s + 0.35 * f * f) * uFall * smoothstep(12.0, 60.0, vN3);
      vec3 col = mix(uHaze * 0.72, uHaze * 1.12 + 0.012, s); float ice = smoothstep(0.7, 0.86, texture2D(uN, vec2(x * 60.0, vP.y * 5.0 + uT * 3.2)).r) * uIce; col = mix(col, vec3(0.6, 0.66, 0.68), ice * 0.7); col += uHue * uFlash.z * 0.1; if (a < 0.01) discard; gl_FragColor = vec4(col, min(0.82, a * 0.85));${TONE} }` }), 2.3);

  // ---------------------------------------------------------------- its foot: a skirt of whatever it is tearing up, and the puffs that boil off it
  const skirt = put(grid(phone ? 24 : 40, 6), mat({ side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `${BEND} uniform float uWide, uTall, uSkirt; uniform sampler2D uN; varying float vT, vA, vK2; void main() { float t = position.y, a = position.x * 6.28318, n = texture2D(uN, vec2(position.x * 2.0 - uTurn * 0.4, t * 0.4)).r, r = mix(uR * 0.9, uWide * (0.72 + 0.3 * n), pow(t, 0.7)) * (0.35 + 0.65 * min(1.0, uSkirt * 1.6)), h = pow(t, 1.5) * uTall * (0.55 + 0.9 * n); vec2 c = bend(h / ${HIGH.toFixed(1)}); vec4 m = modelViewMatrix * vec4(c.x + sin(a) * r, h + 0.2, c.y + cos(a) * r, 1.0); vT = t; vA = position.x; vK2 = length(m.xyz) / max(0.02, length(modelMatrix[0].xyz)); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying float vT, vA, vK2; uniform sampler2D uN; uniform float uTurn, uSkirt; ${LIT} void main() { float n = texture2D(uN, vec2(vA * 3.0 - uTurn * 0.62 - vT * 0.5, vT * 0.5 - uTurn * 0.12)).r, q = texture2D(uN, vec2(vA * 8.0 - uTurn * 1.15 - vT, vT * 0.9 - uTurn * 0.2)).r, s = clamp(n * 0.8 + q * 0.6 - 0.35, 0.0, 1.0); vec3 col = uTint * uTint * (0.14 + 0.95 * s); col = mix(col, uHaze, min(0.45, 1.0 - exp(-vK2 / uVis))); col += uHue * uFlash.z * 0.05 * s;
      float a = min(1.0, uSkirt) * smoothstep(1.0, 0.35, vT + (0.5 - q) * 0.55) * (0.28 + 0.8 * s) * smoothstep(2.0, 12.0, vK2); if (a < 0.012) discard; gl_FragColor = vec4(col, min(0.9, a));${TONE} }` }), 3.6);
  const dust = (() => { const N = phone ? 150 : 420, s = new Float32Array(N * 4), R = rng(5); for (let i = 0; i < N * 4; i++) s[i] = R(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4));
    const m = new THREE.Points(g, mat({ vertexShader: `attribute vec4 aS; ${BEND} uniform float uWide, uScale, uDust, uVis; varying float vA, vS, vK; void main() { float p = fract(aS.x + uT * (0.16 + 0.16 * aS.w)), r = uWide * (0.2 + 0.62 * aS.z) * mix(1.12, 0.72 + 0.5 * aS.w, p), a = aS.y * 6.28318 + uTurn * (2.0 - 1.0 * aS.z), h = pow(p, 1.35) * (0.09 + 0.2 * aS.w * (1.2 - aS.z)) * min(1.0, 0.25 + uWide * 0.05); vec2 c = bend(h); vec4 m = modelViewMatrix * vec4(c.x + sin(a) * r, h * ${HIGH.toFixed(1)} + 0.4, c.y + cos(a) * r, 1.0);
        float k = max(0.02, length(modelMatrix[0].xyz)); vA = sin(p * 3.14159) * min(1.0, uDust) * (0.4 + 0.45 * aS.w); vS = aS.z; vK = min(0.6, 1.0 - exp(-length(m.xyz) / k / uVis)); vA *= smoothstep(1.0, 7.0, -m.z); gl_PointSize = min(${phone ? '130.0' : '300.0'}, uWide * (0.2 + 0.34 * p + 0.16 * aS.w) * k * uScale / max(0.5, -m.z)); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying float vA, vS, vK; uniform vec3 uTint, uHaze; uniform sampler2D uN; void main() { vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0, n = texture2D(uN, gl_PointCoord * 0.35 + vS).r, a = vA * clamp((1.0 - d) * 1.6 - (1.0 - n) * 0.7, 0.0, 1.0); if (a < 0.012) discard; gl_FragColor = vec4(mix(uTint * uTint * (0.12 + 0.62 * n * n + 0.16 * vS), uHaze, vK * 0.6), a);${TONE} }` })); m.frustumCulled = false; m.renderOrder = 4; twist.add(m); return m; })();

  // ---------------------------------------------------------------- the small ones, going round the big one
  const MANY = 5, small = put((() => { const g = new THREE.BufferGeometry(), p = [], ix = [], id = [], A = phone ? 8 : 12, B = phone ? 10 : 16; for (let k = 0; k < MANY; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { p.push(i / A, j / B, 0); id.push(k); if (i && j) { const a = k * (A + 1) * (B + 1) + j * (A + 1) + i, b = a - A - 1; ix.push(b - 1, b, a, b - 1, a, a - 1); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aId', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(ix); return g; })(), mat({ side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `attribute float aId; ${BEND} uniform float uWide, uMany; varying float vH, vA, vE, vF; void main() { float life = fract(uT * (0.085 + 0.02 * aId) + aId * 0.37 + uSeed), h = position.y, a = position.x * 6.28318, top = 0.36 + 0.18 * fract(aId * 0.61); vF = smoothstep(0.0, 0.22, life) * smoothstep(1.0, 0.7, life) * uMany;
        float o = aId * 1.2566 * 2.0 + uTurn * (0.92 + 0.07 * aId) - h * 1.7, R1 = mix(uR + uWide * (0.36 + 0.05 * aId), uR * 1.15 + h * 6.0, smoothstep(0.1, 1.0, h)), r = (0.7 + uR * 0.09 + h * (1.2 + uR * 0.12)) * (0.45 + 0.55 * vF) * (1.0 + 0.14 * sin(h * 14.0 - uT * 6.0 + aId)); vec2 c = bend(h * top), d = vec2(sin(o), cos(o)) * R1 + vec2(sin(uT * 2.3 + h * 5.0 + aId), cos(uT * 1.9 + h * 6.0)) * 1.1; vec3 p = vec3(c.x + d.x + sin(a) * r, h * top * ${HIGH.toFixed(1)}, c.y + d.y + cos(a) * r); vec4 m = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * vec3(sin(a), 0.0, cos(a))); vE = abs(dot(n, normalize(m.xyz))); vH = h; vA = position.x; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying float vH, vA, vE, vF; uniform sampler2D uN; uniform float uTurn; ${LIT} void main() { float s = texture2D(uN, vec2(vA * 3.0 - uTurn * 1.6 - vH * 1.5, vH * 0.8 - uTurn * 0.5)).r; vec3 col = mix(vec3(0.02, 0.022, 0.02), vec3(0.13, 0.135, 0.118), smoothstep(0.3, 0.75, s)); col = mix(col, uTint * uTint * (0.2 + 0.7 * s), smoothstep(0.45, 0.0, vH) * 0.75); col += uHue * uFlash.z * uBack * (1.0 - vE) * 0.6; float a = smoothstep(0.02, 0.6, vE) * vF * (0.5 + 0.6 * s) * smoothstep(1.0, 0.72, vH); if (a < 0.012) discard; gl_FragColor = vec4(col, min(0.95, a));${TONE} }` }), 3.8);

  // (the same bend, for what goes round it)
  function bend(h) { const t = U.uT.value, s = t * 0.55 + F.uSeed.value, th = F.uThin.value, k = lerp(1, 2.6, th), R = F.uR.value, q = (R * 0.35 + 2.2) * k * h * (1.25 - h), l = F.uLean.value, w = (th * 3 + F.uWave.value * 1.7) * (1 - h * 0.6), e = R * 0.34 * (1 - h) ** 3, g = Math.sin(Math.PI * Math.min(1, h * 1.04)), A = F.uAside.value, sd = F.uSeed.value; return [l.x * h * h * 26 + Math.sin(s + h * 4.2) * q + Math.sin(h * 13 - t * 1.7) * w + Math.sin(t * 0.61 + sd * 2) * e + A.x * g, l.y * h * h * 26 + Math.cos(s * 0.83 + h * 3.6) * q + Math.cos(h * 11 - t * 1.4) * w + Math.cos(t * 0.47 + sd) * e + A.y * g]; }

  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, to = (u, v, k) => { u.value += (v - u.value) * k; };
  let popped = 0; const api = { F, bend, core, sleeve, wall, scud, curtain, skirt, dust, small, MANY,
    // how much there is of the extra ones, 0 to 1
    get many() { return small.visible ? F.uMany.value : 0; }, pop() { popped = 1; },
    seed() { F.uSeed.value = Math.random() * 6; },
    // `low` = the lower level of detail; `shoot` = somebody has a camera out, so the small ones are worth drawing even so
    update(S, cam, dt, low, shoot) {
      const L = T.storm.look, down = S.stage === 'down', rope = S.stage === 'rope', k1 = Math.min(1, dt * 1.5); popped = Math.max(0, popped - dt / 1.6); F.uFun.value = S.fun; F.uThin.value = Math.max(S.thin, S.stage === 'build' ? 0.42 : down ? 0.42 * (1 - sm(0, 9, S.t)) : 0); F.uForce.value = S.force; F.uTurn.value += dt * (S.stage === 'build' ? 1.1 : 1.35 + 0.42 * S.force) * (rope ? 1.3 : 1); to(F.uWave, S.stage === 'build' || down && S.t < 5 ? 1 : 0, k1 * 0.5);
      const rr = (S.stage === 'build' ? 3.6 : S.r * 0.255) * (down ? sm(-1, 6, S.t) * 0.35 + 0.65 : 1); to(F.uR, rr, k1); F.uLean.value.set(S.dirX * 0.7 * S.speed / 8, S.dirZ * 0.7 * S.speed / 8);
      // before it is down, a small whirl of dust on the ground under it; when they meet, a burst
      const foot = S.stage === 'build' ? S.foot || 0 : 0, body = down ? 0.75 + 0.25 * clamp(S.force / 3) : foot * 0.6; to(F.uDust, body + popped * 0.8, Math.min(1, dt * (popped ? 6 : down ? 0.8 : 1.4))); to(F.uWide, S.stage === 'build' ? 5 + 2 * foot : Math.max(9, S.r * 0.8) * (1 + 0.55 * popped), Math.min(1, dt * (popped ? 4 : 1.2))); to(F.uSkirt, down ? 0.8 + popped * 0.7 : foot * 0.35, Math.min(1, dt * (popped ? 5 : 0.9))); to(F.uTall, down ? 6 + 2.6 * S.force + 9 * popped : 3, Math.min(1, dt * (popped ? 5 : 1)));
      to(F.uMany, S.many || 0, Math.min(1, dt * 0.8)); F.uFall.value = clamp(S.rain * 1.1) * S.cloud; F.uIce.value = S.hail;
      // the end of it: over sideways, in two, and up
      const u = rope ? S.t / S.ropes : 0, side = 46 * sm(0.05, 0.7, u), a = S.head + 1.9; F.uAside.value.set(Math.sin(a) * side, Math.cos(a) * side); if (rope) F.uCut.value.set(lerp(0.36, 0.02, sm(0.56, 0.9, u)) + (u < 0.5 ? 1.2 : 0), u < 0.5 ? -1 : lerp(0.3, 0.98, sm(0.5, 1, u)), 1 - sm(0.62, 0.9, u), 0); else F.uCut.value.set(-1, -1, 1, 1);
      // is the lightning behind it, from here?
      const f = U.uFlash.value, dx = S.x - cam.position.x, dz = S.z - cam.position.z, l = Math.hypot(dx, dz) || 1; F.uBack.value = clamp((f.x * dx / l + f.y * dz / l - 0.55) / 0.35) * (S.near > S.r * 0.5 ? 1 : 0.3);
      core.visible = S.fun > 0.005; sleeve.visible = core.visible && L.sleeve; wall.visible = L.wall && S.cloud > 0.01; scud.visible = L.scud && S.cloud > 0.3; curtain.visible = L.curtain && F.uFall.value > 0.02; dust.visible = F.uDust.value > 0.01; skirt.visible = L.skirt && F.uSkirt.value > 0.01; small.visible = L.small && (!low || shoot) && F.uMany.value > 0.01;
    } };
  return api;
}
