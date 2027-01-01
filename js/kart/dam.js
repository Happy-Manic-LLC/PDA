// Go-kart test: the beavers' dam. A long low wall of sticks, logs and mud across the creek, just downstream of the trail. It
// grows in four stages, the pond backs up behind it (pond.js has the numbers), and it breaks: the truck, the tank, a shell, or
// the kart at turbo speed. Then the logs go, the pond drains through the gap in one long wave down the creek, and whatever
// floats goes with it. beavers.js has the ones who build it.
import * as THREE from 'three';
import { Parts, place, rng } from './mesh.js';
import { circleCollider } from './world.js';
import { groundN } from './north.js';
import { P, G, C, AT, V0, V1, S0, line, from, fillAt, inside, wet, waterY, levelOf, wave, hump, current, creek, creekY, LOW, LAST } from './pond.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, rnd = (k = 1) => (Math.random() * 2 - 1) * k, UP = new THREE.Vector3(0, 1, 0);
const BARK = ['#6a4b34', '#7a5940', '#5b4130', '#86684c', '#74583f'], PALE = '#e3c08a', PALE2 = '#cfa56c', MUDS = ['#4f3829', '#5d4431', '#6b4f38', '#463225'];
export const SECS = 40;                                   // from one stage to the next
const FALLS = [-1.7, 0.1, 1.5];                           // where the water gets over the top
const FOOT = -0.95;                                       // the bed it stands on
// how high the top of it is, along it
const crestOf = (stage, v) => { const L = levelOf(stage), e = sst(0, 1.4, Math.min(v - V0 + 0.4, V1 + 0.4 - v)); let y = L + [0, 0, 0.12, 0.2, 0.3][stage] * (0.55 + 0.45 * e) + 0.05 * Math.sin(v * 2.9 + stage) + 0.04 * Math.sin(v * 5.3); if (stage > 2) for (const f of FALLS) y -= (stage > 3 ? 0.36 : 0.26) * Math.exp(-(((v - f) / 0.36) ** 2)); return y; };

export function buildDam(scene, { T, d, phone, others, fx, mat, sound, bits, on }) {
  const root = new THREE.Group(); scene.add(root); const at = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
  // ---------------------------------------------------------------- the four of them, built once
  const lie = (x, y, z, dx, dy, dz) => { const l = Math.hypot(dx, dy, dz) || 1; return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromUnitVectors(UP, A.set(dx / l, dy / l, dz / l)), new THREE.Vector3(1, 1, 1)); };
  // a log, its ends gnawed to pale points; a stick is a thin one
  function log(p, W, x, y, z, dx, dy, dz, len, r, chewed = true) { const m = lie(x, y, z, dx, dy, dz), seg = r > 0.05 ? 7 : 5; p.cyl(r * 0.94, r, len, BARK[(W() * 5) | 0], m, seg); if (!chewed) return; for (const s of [-1, 1]) p.cyl(s > 0 ? r * 0.34 : r * 0.94, s > 0 ? r * 0.9 : r * 0.3, r * 1.7, W() < 0.7 ? PALE : PALE2, m.clone().multiply(place(0, s * (len / 2 + r * 0.82), 0)), seg); }
  const T0 = { x: -C.tz, z: C.tx }, F0 = { x: C.tx, z: C.tz };          // (along it, and downstream)
  function shape(stage) {
    const p = new Parts(), W = rng(70 + stage), r = (k = 1) => (W() * 2 - 1) * k, bed = (v, u) => { const q = line(v, u); return Math.max(FOOT, groundN(q.x, q.z)); };
    const put = (v, u, y, a, tilt, len, rad, chewed) => { const q = line(v, u), slope = (2 * v / 29) * 1.1, ax = T0.x * Math.cos(a) + F0.x * (Math.sin(a) + slope), az = T0.z * Math.cos(a) + F0.z * (Math.sin(a) + slope); log(p, W, q.x, y, q.z, ax * Math.cos(tilt), Math.sin(tilt), az * Math.cos(tilt), len, rad, chewed); };
    const lump = (v, u, y, s) => { const q = line(v, u), g = new THREE.IcosahedronGeometry(1, 0); p.add(g, MUDS[(W() * 4) | 0], place(q.x, y, q.z, r(0.4), W() * 6, r(0.4), s * (1 + W() * 0.5), s * (0.55 + W() * 0.3), s * (0.9 + W() * 0.4))); };
    if (stage === 1) {                                    // sticks, crossed any old how
      for (let i = 0; i < 17; i++) { const v = r(2.3), y = bed(v, 0) + 0.12 + W() * 0.42; put(v, r(0.55), y, i % 3 ? (i % 2 ? 0.75 : -0.75) + r(0.3) : r(0.25), r(0.42), 1.1 + W() * 1.1, 0.03 + W() * 0.035); }
      for (let i = 0; i < 4; i++) put(r(1.6), r(0.3), bed(0, 0) + 0.1 + W() * 0.2, r(0.3), r(0.06), 1.6 + W() * 0.6, 0.075); for (let i = 0; i < 3; i++) lump(r(1.6), r(0.4), bed(0, 0) + 0.06, 0.16); return p.bake();
    }
    const end = stage === 2 ? 0.75 : 1, v0 = V0 * end, v1 = V1 * end, n = 30, top = (v) => crestOf(stage, v);
    // the middle of it: mud, packed. (Two colours of it, a face here and a face there)
    { const rows = [[-1, 0], [-0.55, 0.62], [-0.12, 1], [0.3, 0.95], [0.75, 0.5], [1.05, 0]], tri = [[], []], pt = (i, j) => { const v = v0 + (v1 - v0) * i / n, [q, k] = rows[j], b = bed(v, 0), h = Math.max(0.05, top(v) - 0.05 - b), wide = 0.4 + 0.62 * Math.min(1.25, h), w = line(v, q * wide + 0.07 * Math.sin(i * 7.7 + j * 3.1)); return [w.x, (k ? b : Math.min(b, groundN(w.x, w.z)) - 0.12) + h * k + (k && k < 1 ? 0.06 * Math.sin(i * 4.3 + j * 9) : 0), w.z]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < rows.length - 1; j++) { const a = pt(i, j), b = pt(i + 1, j), c = pt(i, j + 1), e = pt(i + 1, j + 1); tri[(i * 5 + j * 3) % 7 < 3 ? 0 : 1].push(...a, ...b, ...c, ...b, ...e, ...c); }
      tri.forEach((l, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); g.computeVertexNormals(); p.add(g, MUDS[k], null); }); }
    const face = (v, k) => { const h = Math.max(0.05, top(v) - bed(v, 0)), wide = 0.4 + 0.62 * Math.min(1.25, h); return { u: wide * (0.22 + 0.72 * (1 - k)), y: bed(v, 0) + h * k }; }, thick = 0.045 + 0.018 * stage;
    // logs laid along both faces and on top, not one of them straight
    const rows = stage === 2 ? 2 : stage === 3 ? 4 : 5; for (let k = 0; k < rows; k++) for (let v = v0 + 0.5 + W() * 0.5; v < v1 - 0.3; v += 0.85 + W() * 0.5) { const f = face(v, (k + 0.55) / (rows + 0.25)); if (f.y > top(v) + 0.02 && stage > 2) continue; put(v, f.u + 0.03, f.y, r(0.17), r(0.1), 1.2 + W() * 1.2, thick * (0.75 + W() * 0.7)); if (k > rows - 3) put(v + r(0.3), -f.u * 0.85, f.y - 0.04, r(0.2), r(0.1), 1.1 + W(), thick * (0.7 + W() * 0.5)); }
    for (let v = v0 + 0.3; v < v1; v += 0.7) if (stage < 3 || FALLS.every((f) => Math.abs(v - f) > 0.55)) put(v, r(0.12), top(v) + 0.02, r(0.35), r(0.12), 0.9 + W() * 0.9, thick * (0.7 + W() * 0.5));
    // sticks leaning on the back of it, feet in the creek; and the ones that stick out of the top
    for (let i = 0; i < [0, 0, 14, 26, 40][stage]; i++) { const v = v0 + 0.4 + W() * (v1 - v0 - 0.8), f = face(v, 0.45 + W() * 0.3); put(v, f.u + 0.12, f.y, -Math.PI / 2 + r(0.75), 0.75 + r(0.25), 0.7 + W() * 0.8, 0.022 + W() * 0.028); }
    for (let i = 0; i < [0, 0, 5, 12, 22][stage]; i++) { const v = v0 + 0.3 + W() * (v1 - v0 - 0.6); put(v, r(0.3), top(v) + 0.1, r(3), 0.5 + W() * 0.75, 0.55 + W() * 0.6, 0.02 + W() * 0.022); }
    // posts, gnawed off at the top
    for (let i = 0; i < [0, 0, 2, 6, 9][stage]; i++) { const v = v0 + 0.7 + (v1 - v0 - 1.4) * (i + 0.5 * W()) / [1, 1, 2, 6, 9][stage]; if (FALLS.some((f) => Math.abs(v - f) < 0.35) && stage > 2) continue; const h = 0.4 + W() * 0.28 + stage * 0.05, q = line(v, 0.32 + r(0.15)), m = lie(q.x, top(v) - 0.06 + h * 0.18, q.z, r(0.16), 1, r(0.16)), R1 = 0.075 + W() * 0.05; p.cyl(R1, R1 * 1.1, h, BARK[(W() * 5) | 0], m, 7); p.cyl(R1 * 0.12, R1 * 0.95, R1 * 2.3, PALE, m.clone().multiply(place(0, h / 2 + R1 * 1.1, 0)), 7); }
    for (let i = 0; i < [0, 0, 9, 22, 34][stage]; i++) { const v = v0 + 0.2 + W() * (v1 - v0 - 0.4), k = W(), f = face(v, k); lump(v, W() < 0.4 ? -f.u * 0.9 : f.u, Math.min(f.y, top(v)) - 0.02, 0.11 + W() * 0.13); }
    // a few branches with the leaves still on
    for (let i = 0; i < [0, 0, 2, 3, 6][stage]; i++) { const v = v0 + 0.8 + W() * (v1 - v0 - 1.6), q = line(v, r(0.4)), y = top(v) + 0.16; for (let k = 0; k < 4; k++) p.add(new THREE.IcosahedronGeometry(1, 0), ['#6f9c3c', '#547f33', '#86a843'][(W() * 3) | 0], place(q.x + r(0.24), y + W() * 0.16, q.z + r(0.24), r(), r(3), 0, 0.13, 0.07, 0.11)); }
    return p.bake();
  }
  // everything stands on the bed, and is stretched when the panel makes the pond higher or lower
  const stretch = () => 1 + (levelOf(4, T.beavers.rise) - levelOf(4)) / (levelOf(4) - FOOT);
  const meshes = [1, 2, 3, 4].map((k) => { const m = new THREE.Mesh(shape(k), mat); m.castShadow = m.receiveShadow = true; m.visible = false; root.add(m); return m; });

  // ---------------------------------------------------------------- the pond: one flat sheet that goes up and down
  const uni = { uLevel: { value: LOW }, uTime: { value: 0 }, uSuck: { value: 0 }, uGap: { value: new THREE.Vector2(...Object.values(line(0, 0))) }, uRing: { value: Array.from({ length: phone ? 8 : 14 }, () => new THREE.Vector4(0, 0, 99, 0)) } }, RN = uni.uRing.value.length;
  const NOISE = `float ph(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float pn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(ph(i),ph(i+vec2(1,0)),f.x),mix(ph(i+vec2(0,1)),ph(i+vec2(1,1)),f.x),f.y);}`;
  const FOG = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) };
  const water = new THREE.Mesh((() => {
    const pos = [], a = [], idx = [], at2 = new Map(), st = 2, vert = (i, j) => { const k = j * G.nx + i; if (!at2.has(k)) { at2.set(k, pos.length / 3); const x = G.x0 + i * G.st, z = G.z0 + j * G.st; pos.push(x, 0, z); a.push(groundN(x, z), Math.min(1, fillAt(i, j))); } return at2.get(k); };
    for (let j = 0; j + st < G.nz; j += st) for (let i = 0; i + st < G.nx; i += st) { let low = 9; for (let q = 0; q <= st; q++) for (let w = 0; w <= st; w++) low = Math.min(low, fillAt(i + q, j + w)); if (low > 0.4) continue; const e = vert(i, j), b = vert(i + st, j), c = vert(i, j + st), f = vert(i + st, j + st); idx.push(e, c, b, b, c, f); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBed', new THREE.Float32BufferAttribute(a, 2)); g.setIndex(idx); return g;
  })(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...FOG, ...uni },
    vertexShader: `attribute vec2 aBed; varying vec2 vBed; varying vec3 vP; varying float vY; uniform float uLevel, uSuck; uniform vec2 uGap;
      #include <fog_pars_vertex>
      void main() { vBed = aBed; vec3 p = position; p.y = uLevel - uSuck * exp(-distance(p.xz, uGap) / 5.0); vP = p; vY = p.y; vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vBed; varying vec3 vP; varying float vY; uniform float uTime, uLevel; uniform vec4 uRing[${RN}];
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      void main() {
        float deep = vY - vBed.x; if (deep < 0.0 || uLevel < vBed.y - 0.03) discard;
        vec2 q = vP.xz; float a = pn(q * 2.1 + vec2(uTime * 0.25, uTime * 0.13)), b = pn(q * 4.6 - vec2(uTime * 0.31, -uTime * 0.2)); vec2 tilt = vec2(a - 0.5, b - 0.5) * 0.3; float foam = 0.0;
        for (int i = 0; i < ${RN}; i++) { vec4 r = uRing[i]; if (r.z > 2.6) continue; vec2 e = q - r.xy; float l = length(e), w = 0.35 + r.z * 1.5, k = exp(-pow(abs(l - w) / (0.13 + 0.12 * r.z), 2.0)) * (1.0 - r.z / 2.6) * r.w; tilt += e / max(l, 0.1) * k * 0.7; foam += k * 0.26; }
        vec3 V = normalize(cameraPosition - vP), n = normalize(vec3(tilt.x, 1.0, tilt.y)); float f = pow(1.0 - max(0.0, dot(n, V)), 3.0), sun = pow(max(0.0, dot(reflect(-V, n), normalize(vec3(-0.62, 0.62, 0.42)))), 60.0);
        vec3 c = mix(vec3(0.155, 0.135, 0.072), vec3(0.035, 0.058, 0.047), smoothstep(0.0, 0.7, deep)); c = mix(c, vec3(0.33, 0.41, 0.36), clamp(f * 0.95 + 0.06 * smoothstep(0.62, 0.8, a * 0.6 + b * 0.4), 0.0, 0.75)); c += vec3(1.0, 0.86, 0.6) * sun * 0.28;
        foam += 0.4 * smoothstep(0.07, 0.0, deep) * smoothstep(0.45, 0.7, b); c = mix(c, vec3(0.78, 0.8, 0.72), clamp(foam, 0.0, 0.8));
        gl_FragColor = vec4(c, clamp(mix(0.42, 0.93, smoothstep(0.0, 0.45, deep)) + foam * 0.4, 0.0, 0.97));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` }));
  water.frustumCulled = false; water.renderOrder = 3; water.visible = false; root.add(water);
  let ringAt = 0; const ring = (x, z, k = 1) => { const r = uni.uRing.value[ringAt]; ringAt = (ringAt + 1) % RN; r.set(x, z, 0, k); };

  // lily pads: they come up once it is a real pond, and sit on whatever the water is doing
  const pads = []; { const W = rng(12); for (let i = 0; i < 900 && pads.length < 26; i++) { const x = 19 + W() * 18, z = -66 + W() * 20; P.level = levelOf(3); const w = wet(x, z); P.level = LOW; if (w < 0.12 || w > 0.5 || pads.some((q) => Math.hypot(q.x - x, q.z - z) < 0.8 + W() * 0.6)) continue; pads.push({ x, z, a: W() * 6.28, s: 0.2 + W() * 0.2, f: W() < 0.2, up: 0, ph: W() * 6, push: 0 }); } }
  const padMesh = new THREE.InstancedMesh((() => { const p = new Parts(), g = new THREE.CircleGeometry(1, 9, 0.28, 5.72); g.rotateX(-Math.PI / 2); p.add(g, '#5d8f3a', null); const e = new THREE.CircleGeometry(0.55, 8, 0.5, 5.3); e.rotateX(-Math.PI / 2); p.add(e, '#76a648', [0, 0.012, 0]); return p.bake(); })(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), pads.length), blooms = pads.filter((q) => q.f), bloomMesh = new THREE.InstancedMesh((() => { const p = new Parts(); for (let k = 0; k < 7; k++) p.add(new THREE.ConeGeometry(0.16, 0.5, 4), k % 2 ? '#fff4f2' : '#f6cfd6', place(Math.cos(k * 0.9) * 0.2, 0.2, Math.sin(k * 0.9) * 0.2, Math.sin(k * 0.9) * 0.7, 0, -Math.cos(k * 0.9) * 0.7, 1, 1, 0.5)); p.ball(0.12, '#f0b832', [0, 0.2, 0], 0); return p.bake(); })(), mat, Math.max(1, blooms.length));
  for (const m of [padMesh, bloomMesh]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 4; root.add(m); }
  // ---------------------------------------------------------------- what comes over the top at the last two stages
  const fallU = { uTime: uni.uTime, uOn: { value: 0 } }, falls = [3, 4].map((stage) => {
    const pos = [], uv = [], idx = [], L = levelOf(stage), n = 7; FALLS.forEach((f) => { const o = pos.length / 3; for (let i = 0; i <= n; i++) { const v = f + (i / n - 0.5) * 1.25, foot = Math.max(creekY(line(v, 1.3).x, line(v, 1.3).z) + 0.03, groundN(line(v, 1.3).x, line(v, 1.3).z) + 0.03), lip = Math.max(L + 0.015, crestOf(stage, f) + 0.03); [[-0.75, L + 0.01], [-0.1, lip], [0.42, lip - 0.07], [0.72, (lip + foot) / 2 + 0.03], [1.0, foot + 0.05], [1.75, foot]].forEach(([u, y], j) => { const q = line(v, u + 0.05 * Math.sin(i * 2.1)); pos.push(q.x, y, q.z); uv.push(i / n, j / 5); }); if (i) for (let j = 0; j < 5; j++) { const a = o + (i - 1) * 6 + j, b = o + i * 6 + j; idx.push(a, a + 1, b, b, a + 1, b + 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...fallU }, vertexShader: `varying vec2 vU; varying vec3 vP;
      #include <fog_pars_vertex>
      void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`, fragmentShader: `varying vec2 vU; varying vec3 vP; uniform float uTime, uOn;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      void main() { float s = pn(vec2(vU.x * 9.0 + vP.x * 3.0, vU.y * 5.0 - uTime * 4.2)), t = pn(vec2(vU.x * 21.0, vU.y * 9.0 - uTime * 6.5)), side = smoothstep(0.0, 0.22, vU.x + (s - 0.5) * 0.2) * smoothstep(1.0, 0.78, vU.x + (t - 0.5) * 0.2), w = smoothstep(0.35, 0.75, s * 0.6 + t * 0.5) , foot = smoothstep(0.7, 0.86, vU.y);
        vec3 c = mix(vec3(0.17, 0.24, 0.2), vec3(0.8, 0.86, 0.82), clamp(w * smoothstep(0.1, 0.4, vU.y) + foot * 0.45, 0.0, 1.0)); gl_FragColor = vec4(c, side * smoothstep(0.0, 0.18, vU.y) * smoothstep(1.0, 0.86, vU.y) * mix(0.6, 0.95, w) * uOn);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` })); m.renderOrder = 4; m.visible = false; root.add(m); return m;
  });

  // ---------------------------------------------------------------- the wave down the creek: a bulge that runs along a ribbon laid over it
  const waveU = { uS: { value: 0 }, uAmp: { value: 0 }, uTime: uni.uTime }, surge = (() => {
    const pos = [], a = [], idx = [], W = 6; let n = 0; for (let i = AT - 1; i < creek.length; i++) { const c = creek[i]; for (let j = 0; j <= W; j++) { const q = (j / W - 0.5) * 2; pos.push(c.x - c.tz * q * 3.1, creekY(c.x, c.z), c.z + c.tx * q * 3.1); a.push(c.s, q); } if (n) for (let j = 0; j < W; j++) { const e = (n - 1) * (W + 1) + j, f = n * (W + 1) + j; idx.push(e, e + 1, f, f, e + 1, f + 1); } n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(a, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...waveU }, vertexShader: `attribute vec2 aAt; varying vec2 vA; varying float vH; varying vec3 vP; uniform float uS, uAmp;
      #include <fog_pars_vertex>
      void main() { vA = aAt; float q = aAt.x - uS, h = uAmp * (q > 0.0 ? exp(-q * q / 1.6) : exp(q / 6.5)); vH = h; vec3 p = position; p.y += 0.03 + h * (1.0 - 0.55 * aAt.y * aAt.y); vP = p; vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`, fragmentShader: `varying vec2 vA; varying float vH; varying vec3 vP; uniform float uS, uAmp, uTime;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE}
      void main() { if (vH < 0.03) discard; float n = pn(vec2(vA.x * 1.1 - uTime * 6.0, vA.y * 5.0)), m = pn(vP.xz * 3.5 + uTime), q = vA.x - uS, w = smoothstep(0.46, 0.78, n * 0.65 + m * 0.4) * 0.6 + smoothstep(-1.7, 0.5, q) * smoothstep(0.22, 0.62, m * 0.75 + n * 0.3) * 0.85;
        vec3 c = mix(vec3(0.16, 0.19, 0.145), vec3(0.72, 0.75, 0.68), clamp(w, 0.0, 1.0)); gl_FragColor = vec4(c, smoothstep(0.03, 0.2, vH) * smoothstep(1.0, 0.8, abs(vA.y)) * 0.94);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; root.add(m); return m;
  })();

  // ---------------------------------------------------------------- the pieces, once it goes
  const NP = phone ? 22 : 44, stickGeo = (() => { const p = new Parts(); p.cyl(0.94, 1, 1, '#74563d', null, 7); for (const s of [-1, 1]) p.add(new THREE.CylinderGeometry(s > 0 ? 0.3 : 0.94, s > 0 ? 0.94 : 0.3, 0.12, 7), PALE, place(0, s * 0.55, 0)); return p.bake(); })(), pieces = new THREE.InstancedMesh(stickGeo, mat, NP), list = Array.from({ length: NP }, (_, i) => ({ i, live: false, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), r: 0.05, l: 1, rest: 0, float: false })), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
  pieces.castShadow = true; pieces.frustumCulled = false; pieces.visible = false; root.add(pieces); for (let i = 0; i < NP; i++) pieces.setMatrixAt(i, NONE);
  let next = 0; function toss(x, y, z, vx, vy, vz, big) { const o = list[next]; next = (next + 1) % NP; Object.assign(o, { live: true, rest: 0, float: false, r: big ? 0.07 + Math.random() * 0.06 : 0.025 + Math.random() * 0.025, l: big ? 1.1 + Math.random() * 0.9 : 0.7 + Math.random() * 0.8, life: 40 + Math.random() * 15 }); o.p.set(x, y, z); o.v.set(vx, vy, vz); o.w.set(rnd(7), rnd(5), rnd(7)); o.q.set(rnd(), rnd(), rnd(), rnd()).normalize(); pieces.visible = true; return o; }
  function stepPieces(dt) {
    if (!pieces.visible) return; let any = false;
    for (const o of list) {
      if (!o.live) continue; any = true; o.life -= dt; if (o.life < 0) { o.live = false; pieces.setMatrixAt(o.i, NONE); continue; }
      const g = groundN(o.p.x, o.p.z), w = waterY(o.p.x, o.p.z), c = current(o.p.x, o.p.z), top = w === null ? g : Math.max(g, w + (c.k > 0 ? c.k / 40 : 0));
      if (o.p.y > top + o.r || o.v.y > 0.5) { o.v.y -= 12 * dt; o.float = false; } else {
        if (!o.float && o.v.y < -2.5) { if (w !== null) { splashAt(o.p.x, w, o.p.z, 0.5); ring(o.p.x, o.p.z, 0.8); } o.v.y *= -0.22; } else o.v.y = 0; o.float = w !== null; o.p.y += (top + (w === null ? o.r * 0.7 : -o.r * 0.2) - o.p.y) * Math.min(1, dt * 12); const drag = Math.exp(-(w === null ? 4 : 0.7) * dt); o.v.x *= drag; o.v.z *= drag; o.w.multiplyScalar(Math.exp(-3 * dt)); if (w !== null) o.w.y += rnd(1.2) * dt * 3;
        // it lies down flat
        A.copy(UP).applyQuaternion(o.q); B.set(A.x, 0, A.z); if (B.lengthSq() < 0.01) B.set(1, 0, 0); Q.setFromUnitVectors(A, B.normalize()); M.makeRotationFromQuaternion(Q); o.q.premultiply(new THREE.Quaternion().slerp(Q, Math.min(1, dt * 5)));
      }
      if (c.k > 0 && o.p.y < top + 0.6) { const V = 4.5 + c.k * 0.12; o.v.x += (c.x * V - o.v.x) * Math.min(1, dt * 2.6); o.v.z += (c.z * V - o.v.z) * Math.min(1, dt * 2.6); }
      o.p.addScaledVector(o.v, dt); const l = o.w.length(); if (l > 0.02) o.q.premultiply(Q.setFromAxisAngle(A.copy(o.w).divideScalar(l), l * dt)).normalize(); const f = Math.min(1, o.life); pieces.setMatrixAt(o.i, M.compose(o.p, o.q, S.set(o.r * f, o.l, o.r * f)));
    }
    S.set(1, 1, 1); pieces.instanceMatrix.needsUpdate = true; pieces.visible = any;
  }
  function splashAt(x, y, z, k) { const n = Math.round((phone ? 7 : 12) * k); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = (0.4 + Math.random() * 1.6) * k; fx.emit(x + Math.cos(a) * 0.15, y + 0.05, z + Math.sin(a) * 0.15, Math.cos(a) * q, (1 + Math.random() * 2.6) * k, Math.sin(a) * q, Math.random() < 0.75 ? '#e4ece6' : '#9fb0a2', 0.03 + Math.random() * 0.06, 0.6 + Math.random() * 0.3, { a: 0.85 }); } }

  // ---------------------------------------------------------------- solid: a row of posts that are only there when the wall is
  const wall = { gone: true }, posts = []; for (let v = V0 + 0.3; v < V1; v += 0.62) { const q = line(v, 0.05), c = circleCollider(q.x, q.z, 0.5, 'dam', 0); c.g = wall; c.v = v; posts.push(c); }
  const s = { stage: 0, age: 0, broken: 0, rose: 0, shown: 0, shake: 0, hits: 0, crossing: null };
  function solid() { wall.gone = s.stage < 2 || s.broken > 0; const k = stretch(); for (const c of posts) c.top = FOOT + (crestOf(Math.max(2, s.stage), c.v) - FOOT) * k; }
  // a stage up (or set by hand): the new one comes up out of the mud with the old one still inside it
  function setStage(n, quick) { n = clamp(Math.round(n), 1, 4); if (n === s.stage && !s.broken) return; s.stage = n; s.broken = 0; P.stage = n; s.rose = quick ? 1 : 0; s.shown = n; if (quick) P.level = levelOf(n, T.beavers.rise); solid(); }

  // ---------------------------------------------------------------- breaking it
  function smash(by, dir) {
    if (!s.stage || s.broken > 0) return false; const was = s.stage, big = was / 4, k = stretch(), sx = dir ? dir.x : 0, sz = dir ? dir.z : 0; wave.on = was > 1; Object.assign(wave, { s: S0 - 1, t: 0, amp: 0.35 + 0.95 * big ** 1.4, from: P.level }); s.broken = 5.2; s.stage = 0; P.stage = 0; solid(); s.age = 0;
    for (let i = 0; i < Math.round(NP * (0.35 + 0.65 * big)); i++) { const v = (V0 + (V1 - V0) * Math.random()) * (was < 2 ? 0.45 : 0.9), q = line(v, rnd(0.4)), y = FOOT + 0.15 + (crestOf(Math.max(2, was), v) - FOOT) * k * Math.random(), f = 2.2 + Math.random() * (3 + 4 * big); toss(q.x, y, q.z, C.tx * f + sx * 0.35 + rnd(1.6), 2 + Math.random() * (2.5 + 4 * big), C.tz * f + sz * 0.35 + rnd(1.6), i % 5 < 2); }
    const m = line(0, 0); for (let i = 0; i < (phone ? 40 : 90) * big; i++) { const q = line(rnd(3.4), rnd(0.5)), f = 2 + Math.random() * 6; fx.emit(q.x, FOOT + 0.3 + Math.random() * 1.1, q.z, C.tx * f + rnd(2), 1.5 + Math.random() * 5.5, C.tz * f + rnd(2), i % 3 ? (i % 2 ? '#e8efe9' : '#a9b5a4') : MUDS[i % 4], 0.05 + Math.random() * 0.11, 1 + Math.random() * 0.5, { a: 0.9 }); if (i % 4 === 0) fx.emit(q.x, FOOT + 0.7, q.z, C.tx * 2 + rnd(2.5), 1.4 + Math.random() * 2, C.tz * 2 + rnd(2.5), i % 8 ? '#e6ece6' : '#8d7860', 0.7, 1 + Math.random() * 0.6, { puff: 1, gr: 2.4, a: 0.45, f: 1.6 }); }
    ring(m.x, m.z, 1); on.broke(was, by, { x: m.x, y: P.level, z: m.z }); return true;
  }
  // the kart, not fast enough: a few sticks off the top, and no thank you
  function bump(v, x, z) { if (s.broken > 0 || !s.stage) return; const y = FOOT + (crestOf(Math.max(2, s.stage), from(x, z).v) - FOOT) * stretch(); for (let i = 0; i < Math.min(5, 1 + Math.round(v / 3)); i++) toss(x + rnd(0.5), y + 0.1, z + rnd(0.5), rnd(2.2), 2 + Math.random() * 2.5, rnd(2.2), false); s.shake = 0.35; s.hits++; on.knocked(v, x, y, z); }
  const fast = () => (on.boost?.() || 0) > 0.45 && d.speed > 6;
  // is any of it under this vehicle?
  function touches(o) { const fx0 = Math.sin(o.yaw), fz0 = Math.cos(o.yaw), hw = (o.tank ? 2.3 : o.big ? 1.6 : 0.55) + 0.4, hl = (o.tank ? 4.7 : o.big ? 2.7 : 0.95) + 0.4; if (Math.hypot(o.x - C.x, o.z - C.z) > 13) return false; const reach = s.stage < 2 ? 2.2 : 9; for (const c of posts) { if (Math.abs(c.v) > reach) continue; const dx = c.x - o.x, dz = c.z - o.z; if (Math.abs(dx * fx0 + dz * fz0) < hl && Math.abs(dx * fz0 - dz * fx0) < hw && o.y < c.top + 0.7) return true; } return false; }

  let drip = 0, sticks = 0; const wetOnes = new Map();
  function update(dt, live, cam) {
    const near = Math.hypot(d.x - C.x, d.z - C.z), show = near < 130; P.time += dt; uni.uTime.value = P.time; root.visible = show;
    // it grows
    if (s.broken > 0) { s.broken -= dt; if (s.broken <= 0) { s.broken = 0; s.stage = 0; setStage(1); on.again?.(); } }
    else if (live) { if (!s.stage) setStage(1); s.age += dt * T.beavers.build * (api.hurry || 1); const n = Math.min(4, 1 + Math.floor(s.age / SECS)); if (n > s.stage) { setStage(n); on.grew?.(n); } }
    // the water follows it: up slowly, down in a rush
    if (s.broken > 0) { wave.t += dt; const k = clamp(wave.t / 4); P.level = (wave.from ?? LOW) + (levelOf(0, T.beavers.rise) - (wave.from ?? LOW)) * (1 - (1 - k) ** 1.7); uni.uSuck.value = 0.42 * sst(0, 0.35, wave.t) * sst(4, 1.4, wave.t) * Math.min(1, wave.amp); }
    else { const to = levelOf(s.stage, T.beavers.rise); P.level += clamp(to - P.level, -0.3 * dt, 0.055 * dt); uni.uSuck.value = 0; }
    if (wave.on) { if (s.broken <= 0) wave.t += dt; wave.s += (9.5 - 0.35 * Math.min(8, wave.t)) * dt; wave.amp *= Math.exp(-(wave.t < 3 ? 0.06 : wave.amp > 0.55 ? 0.12 : 0.016) * dt); waveU.uS.value = wave.s; waveU.uAmp.value = wave.amp; surge.visible = show && wave.s < creek[creek.length - 1].s + 9; if (wave.amp < 0.07 || wave.s > creek[creek.length - 1].s + LAST + 8) { wave.on = surge.visible = false; }
      // spray off the front of it
      if (show && wave.on && wave.s < creek[creek.length - 1].s) { const c = creek[Math.min(creek.length - 1, Math.round(wave.s / 0.9))]; if (Math.hypot(c.x - d.x, c.z - d.z) < 55) for (let i = 0; i < Math.ceil((phone ? 70 : 170) * dt * wave.amp); i++) { const q = rnd(2.4), y = creekY(c.x, c.z) + wave.amp * 0.8; fx.emit(c.x - c.tz * q, y, c.z + c.tx * q, c.tx * (6 + Math.random() * 4) + rnd(1.5), 1 + Math.random() * 3.2 * Math.min(1, wave.amp), c.tz * (6 + Math.random() * 4) + rnd(1.5), i % 4 ? '#e9efe8' : '#8f836a', 0.05 + Math.random() * 0.09, 0.7, { a: 0.85 }); if (i % 6 === 0) fx.emit(c.x - c.tz * q, y, c.z + c.tx * q, c.tx * 6, 0.9, c.tz * 6, '#dfe7e0', 0.6, 0.8, { puff: 1, gr: 1.7, a: 0.35, f: 1 }); } }
      // and it takes hold of whatever is in the way
      for (const o of others()) { const c = current(o.x, o.z); if (!c.k || (o.y > (waterY(o.x, o.z) ?? -9) + 1.1)) continue; const k = c.k * (o.tank ? 0.05 : o.big ? 0.16 : 1) * dt; if ((o.vx * c.x + o.vz * c.z) < 9) { o.vx += c.x * k; o.vz += c.z * k; } if (!o.big) { o.w += rnd(9) * dt + 0.8 * dt; o.hv += rnd(3) * dt; } }
      for (const b of bits()) { const c = current(b.p.x, b.p.z); if (!c.k || b.p.y > (waterY(b.p.x, b.p.z) ?? groundN(b.p.x, b.p.z)) + 0.8) continue; b.v.x += (c.x * 5.5 - b.v.x) * Math.min(1, dt * 4); b.v.z += (c.z * 5.5 - b.v.z) * Math.min(1, dt * 4); b.v.y += 12.5 * dt; b.wake?.(); } }
    for (const o of others()) {
      if (s.broken <= 0 && s.stage && touches(o)) { if (o.big ? Math.hypot(o.vx, o.vz) > 0.7 : o === d && s.stage > 2 && fast()) { if (smash(o, { x: o.vx, z: o.vz })) { const k = o.tank ? 0.96 : o.big ? 0.86 : 0.62; o.vx *= k; o.vz *= k; if (!o.big) { o.hv += 0.9; o.pv += 0.6; } } } else if (!o.big && s.stage === 1 && o.speed > 3 && (o.damHit || 0) < P.time) { o.damHit = P.time + 1; bump(o.speed * 0.5, o.x, o.z); } }
      // ripples, a wave off the nose, and a big one going in
      const w = wet(o.x, o.z), e = wetOnes.get(o) || { t: 0, in: 0 }; wetOnes.set(o, e); const sp = Math.hypot(o.vx, o.vz), y = P.level; if (w > 0.1 && o.y < y + 0.4) {
        e.t -= dt * (0.6 + sp * 0.35); if (e.t <= 0 && sp > 0.4) { e.t = 0.55; ring(o.x, o.z, Math.min(1.4, 0.4 + sp * 0.09 + (o.big ? 0.4 : 0))); }
        if (sp > 1.6) { const fx0 = o.vx / sp, fz0 = o.vz / sp, nose = o.tank ? 4.6 : o.big ? 2.6 : 0.9, half = o.tank ? 2 : o.big ? 1.4 : 0.5, n = (o.big ? 2.6 : 1.5) * Math.min(1.5, w / 0.4) * sp * dt * (phone ? 5 : 9); e.owe = Math.min(16, (e.owe || 0) + n); for (; e.owe >= 1; e.owe--) { const side = Math.random() < 0.5 ? -1 : 1, q = Math.random(), out = (0.8 + sp * 0.2) * (0.6 + Math.random() * 0.7); fx.emit(o.x + fx0 * nose * (1 - q * 0.4) - fz0 * side * half * (0.35 + q * 0.7), y + 0.04, o.z + fz0 * nose * (1 - q * 0.4) + fx0 * side * half * (0.35 + q * 0.7), fx0 * sp * 0.55 - fz0 * side * out, 0.7 + Math.random() * (0.8 + sp * 0.18), fz0 * sp * 0.55 + fx0 * side * out, Math.random() < 0.7 ? '#e6ede7' : '#8f9a83', 0.035 + Math.random() * (o.big ? 0.11 : 0.07), 0.6, { a: 0.8 }); } }
        if (!e.in) { e.in = 1; if (sp > 3.5 && w > 0.1) { on.entered?.(o, sp, w, { x: o.x, y, z: o.z }); ring(o.x, o.z, 1.4); } }
      } else if (w < 0.03) e.in = 0;
    }
    // driving right across it, once it is as big as it gets
    if (live) { const w = wet(d.x, d.z) > 0.12 && d.y < P.level + 0.3; if (w && s.stage === 4) { s.crossing ||= { x: d.x, z: d.z, far: 0 }; s.crossing.far = Math.max(s.crossing.far, Math.hypot(d.x - s.crossing.x, d.z - s.crossing.z)); s.crossing.dry = 0; } else if (s.crossing) { s.crossing.dry += dt; if (s.crossing.dry > 0.3) { if (Math.hypot(d.x - s.crossing.x, d.z - s.crossing.z) > 9) on.crossed(); s.crossing = null; } } }
    // ---- drawing it
    stepPieces(dt); if (!show) return; uni.uLevel.value = P.level; water.visible = P.level > LOW + 0.012; const k = stretch(); s.rose = Math.min(1, s.rose + dt / 2.4); s.shake = Math.max(0, s.shake - dt);
    meshes.forEach((m, i) => { const n = i + 1, on1 = n === s.stage, old = n === s.stage - 1 && s.rose < 1; m.visible = on1 || old; if (!m.visible) return; const e = on1 ? 1 - (1 - s.rose) ** 3 : 1, y = k * (0.45 + 0.55 * e); m.scale.set(1, y, 1); m.position.set(rnd(0.03) * (s.shake > 0), FOOT * (1 - y) - 0.25 * (1 - e), rnd(0.03) * (s.shake > 0)); });
    falls.forEach((m, i) => { const full = s.stage === i + 3 && s.broken <= 0 ? sst(0.05, 0.0, levelOf(s.stage, T.beavers.rise) - P.level) : 0; m.visible = full > 0.01; if (m.visible) { fallU.uOn.value = full; m.scale.y = k; m.position.y = FOOT * (1 - k); if (near < 40 && (drip += dt * (phone ? 20 : 45)) > 1) for (; drip > 1; drip--) { const q = line(FALLS[(Math.random() * 3) | 0] + rnd(0.4), 1 + Math.random() * 0.4); fx.emit(q.x, creekY(q.x, q.z) + 0.08, q.z, rnd(0.8) + C.tx * 0.5, 0.6 + Math.random() * 1.2, rnd(0.8) + C.tz * 0.5, '#eaf0ea', 0.03 + Math.random() * 0.045, 0.45, { a: 0.75 }); } } });
    for (const r of uni.uRing.value) if (r.z < 9) r.z += dt;
    { const up = s.stage === 4 && P.level > levelOf(4, T.beavers.rise) - 0.12; let some = false, b = 0; pads.forEach((q, i) => { q.up = clamp(q.up + (up ? dt / 3 : -dt / 0.8) - (up && q.up <= 0 ? Math.max(0, 0.3 - (i % 7) * 0.02) * dt : 0)); some ||= q.up > 0; const w = q.up > 0 && wet(q.x, q.z) > 0.03; let px = 0, pz = 0; if (w) for (const o of others()) { const dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz), R0 = o.big ? 3 : 1.4; if (l < R0) { px = dx / (l || 1) * (R0 - l); pz = dz / (l || 1) * (R0 - l); } } q.px = (q.px || 0) + (px - (q.px || 0)) * Math.min(1, dt * 3); q.pz = (q.pz || 0) + (pz - (q.pz || 0)) * Math.min(1, dt * 3);
      const e = w ? q.s * sst(0, 1, q.up) : 0, y = P.level + 0.012 + 0.008 * Math.sin(P.time * 1.7 + q.ph); padMesh.setMatrixAt(i, e ? place(q.x + q.px, y, q.z + q.pz, 0.02 * Math.sin(P.time + q.ph), q.a, 0, e) : NONE); if (q.f) bloomMesh.setMatrixAt(b++, e ? place(q.x + q.px, y, q.z + q.pz, 0, q.a, 0, e * 1.1) : NONE); }); padMesh.visible = bloomMesh.visible = some; if (some) padMesh.instanceMatrix.needsUpdate = bloomMesh.instanceMatrix.needsUpdate = true; }
  }
  // a run starts (or T): sticks, a trickle, and the whole thing ahead of them
  function restore() { Object.assign(s, { stage: 0, age: 0, broken: 0, crossing: null, hits: 0 }); wave.on = false; wave.amp = 0; surge.visible = false; for (const o of list) if (o.live) { o.live = false; pieces.setMatrixAt(o.i, NONE); } pieces.instanceMatrix.needsUpdate = true; pieces.visible = false; for (const q of pads) q.up = 0; for (const r of uni.uRing.value) r.z = 99; P.level = levelOf(1, T.beavers.rise); setStage(1, true); }
  restore();
  const api = { s, P, wave, hurry: 1, update, restore, smash, bump, ring, splashAt, toss, fast, levelOf, get level() { return P.level; }, get stage() { return s.stage; }, get broken() { return s.broken > 0; },
    set(n) { s.broken = 0; wave.on = surge.visible = false; s.age = (n - 1) * SECS; s.stage = 0; setStage(n); s.crossing = null; }, full(n) { this.set(n); P.level = levelOf(n, T.beavers.rise); s.rose = 1; },
    // a shell went off
    blast(x, z, R) { if (!s.stage || s.broken > 0) return false; for (const c of posts) if ((s.stage > 1 || Math.abs(c.v) < 2.2) && Math.hypot(c.x - x, c.z - z) < R + 0.6) return smash('shell'); return false; },
    // where to swim to with a branch: along the pond side of it
    crest: (v) => { const p = line(clamp(v, V0 + 1.2, V1 - 1.2), 0), q = line(clamp(v, V0 + 1.2, V1 - 1.2) + 0.5, 0); return { x: p.x, z: p.z, yaw: Math.atan2(q.x - p.x, q.z - p.z), y: FOOT + (crestOf(Math.max(2, s.stage), v) - FOOT) * stretch() }; }, spot: (v) => line(clamp(v, V0 + 1.8, V1 - 1.6), -1.35), middle: () => line(0, -1.6), pieces: list, water, meshes, pads }; return api;
}
