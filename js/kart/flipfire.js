// Go-kart test: the fire out of FLIP TOP's four pipes. Blue where it comes out, then white and yellow, orange, red at the end, and a little dark smoke. Each flame is a string of
// soft round puffs that are born at the pipe, swell, roll and thin out to a point, all worked out on the graphics card and
// drawn in one go. flicker while it idles, longer with the revs, twice as long on nitro, and a fireball when you let go of the gas.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);
export function buildFire(phone) {
  const N = 4, EACH = phone ? 13 : 20, U = { uT: { value: 0 }, uTip: { value: Array.from({ length: N }, () => new THREE.Vector3()) }, uDir: { value: Array.from({ length: N }, () => new THREE.Vector3(0, 1, 0)) }, uLen: { value: new Array(N).fill(0) }, uFat: { value: new Array(N).fill(0.1) }, uWind: { value: new THREE.Vector3() }, uDay: { value: 1 }, uTurn: { value: 0 } };
  const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); const a = []; for (let i = 0; i < N; i++) for (let k = 0; k < EACH; k++) a.push(i, (k + 0.5) / EACH, (k * 0.618 + i * 0.37) % 1); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(a), 3)); g.instanceCount = N * EACH;
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `
    attribute vec3 aP; uniform float uT; uniform vec3 uTip[${N}]; uniform vec3 uDir[${N}]; uniform float uLen[${N}]; uniform float uFat[${N}]; uniform vec3 uWind; uniform float uTurn; varying vec2 vQ; varying vec3 vK;
    void main() {
      int i = int(aP.x + 0.5); float len = uLen[i], fat = uFat[i], t = fract(aP.y + uT * (1.5 + 0.35 * aP.z)); vQ = position.xy; vK = vec3(t, aP.z, len);
      if (len < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec3 c = uTip[i] + uDir[i] * len * t + uWind * len * t * t; float w = t * t * len * 0.09; c += vec3(sin(uT * 13.0 + aP.x * 2.1 + t * 9.0), sin(uT * 11.0 + aP.z * 7.0 + t * 7.0) * 0.7, cos(uT * 12.0 + aP.x + t * 8.0)) * w;
      { float b = uTurn * t, cb = cos(b), sb = sin(b); c.xz = mat2(cb, -sb, sb, cb) * c.xz; }          // (it stays where it was let go, while the truck turns on: in a donut it winds round it)
      vec4 v = modelViewMatrix * vec4(c, 1.0); vec3 ax = (modelViewMatrix * vec4(uDir[i] + uWind * t * 1.6, 0.0)).xyz; vec2 d = length(ax.xy) > 0.02 ? normalize(ax.xy) : vec2(0.0, 1.0); float flat1 = clamp(length(ax.xy) / max(length(ax), 1e-3), 0.0, 1.0);
      // round at the pipe, fattest a third of the way along, and out to nothing
      float s = fat * (0.62 + 1.25 * sin(3.1416 * pow(t, 0.62))) * (1.0 - 0.72 * t * t), l = max(s * (1.0 + 0.75 * flat1), len * flat1 * 0.17); v.xy += d * position.y * l + vec2(d.y, -d.x) * position.x * s; v.z += 0.06; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `
    uniform float uT, uDay; varying vec2 vQ; varying vec3 vK;
    float h(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); } float n(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      float t = vK.x, r = length(vQ); if (r > 1.0) discard; vec2 p = vQ * 1.6 + vK.y * 31.0 - vec2(0.0, uT * 2.4); float k = n(p) * 0.65 + n(p * 2.3 + 5.0) * 0.35, a = smoothstep(1.0, 0.15, r + (k - 0.5) * (0.5 + 0.9 * t)); a *= smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.62, 1.0, t)); if (a < 0.01) discard;
      float q = t + (k - 0.5) * 0.2, hot = smoothstep(0.55, 1.0, a); vec3 c = mix(vec3(0.10, 0.30, 1.0), vec3(1.0, 0.92, 0.62), smoothstep(0.05, 0.17, q)); c = mix(c, vec3(1.0, 0.80, 0.26), smoothstep(0.17, 0.30, q)); c = mix(c, vec3(1.0, 0.42, 0.05), smoothstep(0.30, 0.52, q)); c = mix(c, vec3(0.80, 0.09, 0.02), smoothstep(0.52, 0.74, q)); c = mix(c, vec3(1.0, 0.97, 0.88), 0.7 * hot * smoothstep(0.05, 0.14, q) * (1.0 - smoothstep(0.22, 0.45, q))); c = mix(c, vec3(0.55, 0.75, 1.0), 0.5 * hot * (1.0 - smoothstep(0.03, 0.10, q))); c *= 0.95 + 0.45 * k;
      // the last of it is no longer fire: dark smoke, thin, and more of it the bigger the flame
      float sm = smoothstep(0.70, 0.86, q); c = mix(c, vec3(0.035, 0.032, 0.03), sm); a *= 1.0 - 0.45 * sm; float glow = 1.0 - sm;
      a *= 0.66; gl_FragColor = vec4(c * a * (1.12 + 0.25 * (1.0 - uDay) * glow), a * mix(0.75, 0.3 + 0.55 * uDay, glow)); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6;
  const pop = new Array(N).fill(0), wob = Array.from({ length: N }, () => Math.random() * 9), w = new THREE.Vector3(), len = new Array(N).fill(0); let gas = 0, armed = 0, power = 0;
  return {
    mesh, U, pop, len,
    // the fireball: one pipe or two, never the same ones
    bang(v = 1) { const l = [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, 1 + (Math.random() < 0.6 ? 1 : 0)); for (const i of l) pop[i] = v; return l; },
    // d = the truck, back = its speed as wind on the flames (in its own directions), C = T.flip.pipes. true = it banged this time
    update(d, dt, on, boost, C, R, windZ, windX, turn = 0) {
      U.uTurn.value += (Math.max(-1.7, Math.min(1.7, turn * 0.33)) - U.uTurn.value) * ease(9, dt);
      U.uT.value += dt; const T = U.uT.value, want = on ? d.gas || 0 : 0; gas += (want - gas) * ease(want > gas ? 9 : 14, dt); let banged = false;
      if (on && d.gas > 0.6 && d.revs > 0.42) armed = Math.min(1, armed + dt * 2.5); else if (d.gas < 0.15) { if (on && armed > 0.35) { this.bang(clamp(armed * (0.55 + d.revs * 0.6))); banged = true; } armed = 0; }
      power += (gas * (0.28 + 0.95 * clamp(d.revs, 0, 1.15)) - power) * ease(12, dt); w.set(windX, 0.02, windZ); U.uWind.value.lerp(w, ease(8, dt)); mesh.visible = on || pop.some((p) => p > 0.02);
      for (let i = 0; i < N; i++) {
        pop[i] *= Math.exp(-4.6 * dt); const f = 0.75 + 0.25 * Math.sin(T * 31 + wob[i]) * Math.sin(T * 17.3 + wob[i] * 2), idle = on ? 0.2 * Math.max(0.12, Math.sin(T * 7.1 + wob[i]) * Math.sin(T * 5.3 + wob[i] * 1.7) + 0.45) : 0, full = power * 1.45 * f * (1 + boost), l = (Math.max(idle, full) + pop[i] * 1.1) * C.flame; len[i] = l;
        U.uLen.value[i] = l; U.uFat.value[i] = R * (0.95 + 1.25 * Math.min(1.1, power) + 0.35 * boost + 2.6 * pop[i]) * (0.6 + 0.4 * C.flame);
      } return banged;
    },
  };
}
