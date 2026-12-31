// Go-kart test: the fire out of FLIP TOP's four pipes. It is only there on turbo or nitro, and for a moment after a good trick; the rest of the time there is
// hot air over the pipes, and a puff of dark smoke when it is floored (main.js). A flame starts at the rim of its pipe, goes where the pipe points, bends back
// with the wind and ends in a point: blue at the pipe, then yellow, orange, red. Each is a string of soft puffs worked out on the graphics card, all in one go.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);
// at the pipe, then along it to the tip (the ones after the first are from the shop)
export const HUES = { fire: ['#2a5cff', '#ffe27a', '#ff7a12', '#d81f08'], green: ['#d6ffe0', '#a8ff3c', '#28d21e', '#04700f'], purple: ['#ffe2ff', '#e36bff', '#8a1fff', '#3d0692'], blue: ['#f2fbff', '#7fd8ff', '#1f7dff', '#0b22b4'] };
export function buildFire(phone) {
  const N = 4, EACH = phone ? 26 : 40, col = (c) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace), four = (f) => Array.from({ length: N }, f), U = { uT: { value: 0 }, uTip: { value: four(() => new THREE.Vector3()) }, uDir: { value: four(() => new THREE.Vector3(0, 1, 0)) }, uCut: { value: four(() => new THREE.Vector3(0, 1, 0)) }, uLen: { value: four(() => 0) }, uFat: { value: 0.12 }, uHeat: { value: 0 }, uWind: { value: new THREE.Vector3() }, uDay: { value: 1 }, uTurn: { value: 0 }, uC: { value: HUES.fire.map(col) } };
  const LAY = `uniform float uT; uniform vec3 uTip[${N}]; uniform vec3 uDir[${N}]; uniform vec3 uCut[${N}]; uniform float uFat; uniform vec3 uWind; uniform float uTurn;
    // (what was let go a moment ago stays where it was while the truck turns on: in a donut it winds round it)
    vec3 along(int i, float len, float t) { vec3 c = uTip[i] + uDir[i] * len * t + uWind * len * pow(t, 1.7); float b = uTurn * t * 0.6, cb = cos(b), sb = sin(b); c.xz = mat2(cb, -sb, sb, cb) * c.xz; return c; }`;
  const quads = (each) => { const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); const a = []; for (let i = 0; i < N; i++) for (let k = 0; k < each; k++) a.push(i, (k + 0.5) / each, (k * 0.618 + i * 0.37) % 1); g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(a), 3)); g.instanceCount = N * each; return g; };
  const NOISE = 'float h(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); } float n(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }';
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `
    attribute vec3 aP; uniform float uLen[${N}]; varying vec2 vQ; varying vec3 vK; ${LAY}
    void main() {
      int i = int(aP.x + 0.5); float len = uLen[i], t = fract(aP.y + uT * (2.6 + 0.3 * aP.z)); vQ = position.xy; vK = vec3(t, aP.z, 0.0);
      if (len < 0.03) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec3 c = along(i, len, t); c += vec3(sin(uT * 17.0 + aP.x * 2.1 + t * 8.0), 0.0, cos(uT * 15.0 + aP.x + t * 7.0)) * t * t * len * 0.05;
      vec4 v = modelViewMatrix * vec4(c, 1.0); vec3 ax = (modelViewMatrix * vec4(uDir[i] + uWind * 1.7 * pow(t, 0.7), 0.0)).xyz; vec2 d = length(ax.xy) > 0.02 ? normalize(ax.xy) : vec2(0.0, 1.0); float flat1 = clamp(length(ax.xy) / max(length(ax), 1e-3), 0.0, 1.0);
      // as wide as the pipe where it comes out, a little wider a third of the way up, and out to a point
      float s = uFat * (0.92 + 0.42 * sin(3.1416 * pow(t, 0.7))) * (1.0 - 0.86 * t * t), l = max(s * (1.0 + 0.6 * flat1), len * (1.0 + length(uWind)) * flat1 * 0.11); v.xy += d * position.y * l + vec2(d.y, -d.x) * position.x * s;
      // how far over the rim this corner is (the pipe is cut off at a slant)
      vK.z = dot(v.xyz - (modelViewMatrix * vec4(uTip[i], 1.0)).xyz, (modelViewMatrix * vec4(uCut[i], 0.0)).xyz); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `
    uniform float uT, uDay; uniform vec3 uC[4]; varying vec2 vQ; varying vec3 vK; ${NOISE}
    void main() {
      float t = vK.x, r = length(vQ); if (r > 1.0 || vK.z < 0.0) discard; vec2 p = vQ * 1.5 + vK.y * 31.0 - vec2(0.0, uT * 3.0); float k = n(p) * 0.65 + n(p * 2.3 + 5.0) * 0.35, a = smoothstep(1.0, 0.2, r + (k - 0.5) * (0.25 + 1.1 * t)); a *= (1.0 - smoothstep(0.7, 1.0, t)) * smoothstep(0.0, 0.02, vK.z); if (a < 0.01) discard;
      float q = t + (k - 0.5) * 0.16; vec3 c = mix(uC[0], uC[1], smoothstep(0.10, 0.24, q)); c = mix(c, uC[2], smoothstep(0.34, 0.56, q)); c = mix(c, uC[3], smoothstep(0.62, 0.84, q)); c = mix(c, vec3(1.0, 0.97, 0.9), 0.12 * smoothstep(0.6, 1.0, a) * smoothstep(0.12, 0.22, q) * (1.0 - smoothstep(0.3, 0.5, q))); c *= 0.95 + 0.4 * k;
      a *= 0.5; gl_FragColor = vec4(c * a * (1.15 + 0.3 * (1.0 - uDay)), a * (0.6 + 0.3 * uDay)); }` });
  // the hot air over the pipes: nothing but a wobble in the light
  const air = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `
    attribute vec3 aP; uniform float uHeat; varying vec2 vQ; varying float vH; ${LAY}
    void main() { int i = int(aP.x + 0.5); float t = position.y * 0.5 + 0.5; vQ = vec2(position.x, t); vH = aP.x; if (uHeat < 0.03) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec4 v = modelViewMatrix * vec4(along(i, 1.05, t), 1.0); vec3 ax = (modelViewMatrix * vec4(uDir[i] + uWind * 1.2, 0.0)).xyz; vec2 d = length(ax.xy) > 0.02 ? normalize(ax.xy) : vec2(0.0, 1.0); v.xy += vec2(d.y, -d.x) * position.x * uFat * (1.1 + 1.3 * t); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform float uT, uHeat; varying vec2 vQ; varying float vH; ${NOISE}
    void main() { float w = n(vec2(vQ.x * 2.6 + vH * 9.0 + 0.5 * sin(vQ.y * 9.0 - uT * 9.0), vQ.y * 5.0 - uT * 5.5)) - 0.5, a = abs(w) * 0.62 * uHeat * (1.0 - vQ.x * vQ.x) * smoothstep(0.0, 0.08, vQ.y) * (1.0 - vQ.y); gl_FragColor = vec4(w > 0.0 ? vec3(1.0, 0.98, 0.94) : vec3(0.16, 0.15, 0.16), a); }` });
  const mesh = new THREE.Group(), fire = new THREE.Mesh(quads(EACH), m), heat = new THREE.Mesh(quads(1), air); for (const o of [heat, fire]) { o.frustumCulled = false; o.renderOrder = 6; mesh.add(o); }
  const wob = four(() => Math.random() * 9), w = new THREE.Vector3(), len = four(() => 0); let flash = 0, gas = 0, power = 0, hot = 0, was = 0, hue = 'fire';
  return {
    mesh, U, len, get lit() { return Math.max(...len); }, get hue() { return hue; }, set hue(v) { hue = HUES[v] ? v : 'fire'; HUES[hue].forEach((c, i) => U.uC.value[i].copy(col(c))); },
    // a trick: v = how good it was (1 = a backflip)
    burst(v = 1) { flash = Math.max(flash, clamp(v, 0.45, 2)); },
    // d = the truck, back = its speed as wind on the flames (in its own directions), C = T.flip.pipes. true = it has just been floored
    update(d, dt, on, boost, C, R, windZ, windX, turn = 0) {
      U.uTurn.value += (clamp(turn * 0.33, -1.7, 1.7) - U.uTurn.value) * ease(9, dt); U.uT.value += dt; U.uFat.value = R * 0.84; const T = U.uT.value, want = on ? d.gas || 0 : 0; gas += (want - gas) * ease(want > gas ? 9 : 5, dt); const floored = on && want > 0.85 && was < 0.3; was = want > 0.85 ? 1 : want < 0.3 ? 0 : was;
      power += (clamp(boost) - power) * ease(boost > power ? 16 : 9, dt); if (power < 0.02) power = 0; flash = flash < 0.05 ? 0 : flash * Math.exp(-2.6 * dt); hot += ((on ? 0.35 + 0.65 * Math.max(gas, d.revs || 0) : 0) - hot) * ease(2, dt); U.uHeat.value = hot; w.set(windX, 0.02, windZ); U.uWind.value.lerp(w, ease(8, dt)); fire.visible = power > 0 || flash > 0; heat.visible = hot > 0.03;
      for (let i = 0; i < N; i++) { const f = 0.88 + 0.12 * Math.sin(T * 31 + wob[i]) * Math.sin(T * 17.3 + wob[i] * 2); U.uLen.value[i] = len[i] = (1.75 * power + 1.35 * flash) * f * C.flame; }
      return floored;
    },
  };
}
