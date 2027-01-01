// Go-kart test: what the weather of I MUST MONSTER TRUCK! looks like, apart from the falling rain itself (that is the storm's: stormview.js) and the wet
// ground (soak.js): the gray light, the small splashes everywhere, and the puddles. They lie in the low spots of the roads, the quarry and the stadium,
// grow as it gets wetter and shrink as it dries, and a truck that hits one fast enough sends most of it over whatever is standing next to it.
// Worked out from config/kart-weather.json; the weather itself is weather.js. Everything here is off in PLEASE DRINK AGAIN.
import * as THREE from 'three';
import { rng } from './mesh.js';
import { C, R } from './weather.js';
import { WET } from './soak.js';
import { roads } from './roads.js';
import { N } from './north.js';
import { AT, FLOOR } from './bowl.js';
import { G } from './garageplan.js';
import { Z1, Z2 } from './streets.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const MIST = new THREE.Color('#9fb2bb'), HIGH = new THREE.Color('#b4bfca'), SUNK = new THREE.Color('#c9d2da'), FAR = new THREE.Color('#aab4bd'), SLATE = new THREE.Color('#7f93ad'), TONE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>';
// (roofs put up elsewhere: each says whether it is over x, z)
export const ROOFS = [];
export const covered = (x, z, L) => ROOFS.some((f) => f(x, z)) || (x > G.x0 && x < G.x1 && z > G.z0 && z < G.z1) || (L && x > L.x0 && x < L.x1 && z > L.z0 && z < L.z1);

export function buildWeatherView(scene, { W, phone, sky, d, clods, on }) {
  const root = new THREE.Group(); root.name = 'weather'; root.visible = false; scene.add(root); WET.uWetN.value = sky.noise; WET.uWetSun.value.copy(sky.SUN).normalize(); WET.uWetHow.value.set(C.look.dark, C.look.shine);
  const uT = { value: 0 }, uFall = { value: 0 }, uGrow = { value: 0 }, H = W.heightAt, hue = new THREE.Color();

  // ---------------------------------------------------------------- the light: cloud over the sun, everything a little grayer, nothing hidden
  const was = { on: false, fog: new THREE.Color(), sky2: new THREE.Color(), sun: new THREE.Color(), far: new THREE.Color() };
  function untint(L) { if (!was.on) return; was.on = false; scene.fog.color.copy(was.fog); L.sky2.color.copy(was.sky2); L.sun.color.copy(was.sun); L.far.color.copy(was.far); }
  function tint(L, area) {
    sky.U.uGrey.value.set(R.grey, R.dim); if (!(R.grey > 0.001 || R.dim > 0.001 || R.fall > 0.001)) return; const q = area === 'tunnel' ? 0.15 : 1, g = R.grey * q, k = R.dim * q, f = R.fall * q; was.on = true; was.fog.copy(scene.fog.color); was.sky2.copy(L.sky2.color); was.sun.copy(L.sun.color); was.far.copy(L.far.color);
    scene.fog.color.lerp(hue.copy(MIST).multiplyScalar(1.04 - 0.34 * R.dim), g * 0.82); L.sky2.color.lerp(HIGH, g * 0.45); L.sun.color.lerp(SUNK, g * 0.8); L.far.color.lerp(FAR, g * 0.8); L.sun.intensity *= 1 - 0.92 * k; L.sky2.intensity *= 1 + 0.12 * k; scene.fog.near *= 1 - 0.14 * f; if (R.dark > 0) { const n = R.dark * q; L.sky2.color.lerp(SLATE, n * 0.55); scene.fog.color.lerp(SLATE, n * 0.3); L.sky2.intensity *= 1 - 0.30 * n; L.sun.intensity *= 1 - 0.35 * n; } sky.U.uHaze.value.copy(scene.fog.color);
  }

  // ---------------------------------------------------------------- where the puddles are: looked for once, a little each frame, the first time it gets wet
  const list = [], flat = (x, z, r) => { const c = H(x, z); let lo = 9, hi = -9, far = 0; for (let i = 0; i < 8; i++) { const a = i * 0.785, h = H(x + Math.sin(a) * r, z + Math.cos(a) * r) - c; lo = Math.min(lo, h); hi = Math.max(hi, h); far += (H(x + Math.sin(a) * r * 2.6, z + Math.cos(a) * r * 2.6) - c) / 8; } return { c, lo, hi, far }; };
  const apart = (x, z, m) => list.every((p) => Math.hypot(p.x - x, p.z - z) > m + p.r), lay = (x, z, r, where) => list.push({ x, z, r, where, y: 0, in: false, rest: 0, had: null, seed: list.length * 0.173 % 1 });
  function* look() {
    const Q = rng(61);
    // our two streets: now in one lane, now in the other, and never in front of our own driveway
    for (const mid of [Z1, Z2]) for (let x = -146; x < 148; x += 15 + Q() * 11) { const r = 1.7 + Q() * 1.9, z = mid + (Q() < 0.5 ? -1 : 1) * (1.2 + Q() * 2.6); if ((mid === Z1 && Math.abs(x - G.DX) < 8) || W.surfAt(x, z) !== 4) continue; const f = flat(x, z, r); if (f.hi - f.lo < 0.14) lay(x, z, r, 'street'); yield; }
    // the roads round the outside: the lowest place in every stretch
    for (const o of roads) { if (o.name.startsWith('main') || o.name.startsWith('back')) continue; const P = o.p; for (let i = 8; i < P.length - 8; i += 24 + (Q() * 12 | 0)) { let b = i; for (let k = i; k < Math.min(P.length - 6, i + 18); k++) if (P[k].y < P[b].y - 0.01) b = k; const p = P[b], u = (Q() - 0.5) * p.w * 1.1, x = p.x + p.tz * u, z = p.z - p.tx * u, r = Math.min(p.w * 0.62, 1.5 + Q() * 1.5); if (![1, 4, 9].includes(W.surfAt(x, z))) continue; const f = flat(x, z, r * 0.8); if (f.lo > -0.14 && f.hi < 0.3 && apart(x, z, 12)) lay(x, z, r, 'road'); yield; } }
    // the quarry and the stadium's floor: whatever is lower than what is round it
    const dips = function* (x0, x1, z0, z1, n, rmin, rmax, where, ok) { const all = []; for (let x = x0; x < x1; x += 3) { for (let z = z0; z < z1; z += 3) { if (!ok(x, z)) continue; const f = flat(x, z, 2); if (f.lo > (where === 'stadium' ? -0.2 : -0.07) && f.hi < 0.4) all.push({ x, z, k: Math.min(0.9, f.far) + Q() * 0.12 }); } yield; } all.sort((a, b) => b.k - a.k); let k = 0; for (const o of all) { if (k >= n) break; if (!apart(o.x, o.z, 9)) continue; lay(o.x, o.z, rmin + Q() * (rmax - rmin), where); k++; } };
    yield* dips(N.x0 + 6, N.x1 - 6, N.z0 + 8, N.gateZ - 6, 15, 2.1, 3.9, 'quarry', (x, z) => [1, 9].includes(W.surfAt(x, z)) && !(W.wet?.(x, z) > 0)); const B = FLOOR.F; yield* dips(B.x0 + AT.x + 8, B.x1 + AT.x - 8, B.z0 + AT.z + 8, B.z1 + AT.z - 8, 9, 2, 3.4, 'stadium', (x, z) => !FLOOR.inPit(x, z, 2));
    draw();
  }
  let work = null, mesh = null;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12, fog: false, uniforms: { uT, uFall, uGrow, uN: { value: sky.noise }, uSky: WET.uWetSky, uSun: WET.uWetSun, uLit: WET.uWetLit, uNear: { value: 10 }, uFar: { value: 200 }, uFog: { value: scene.fog.color } },
    vertexShader: 'attribute vec2 aQ; attribute vec2 aR; varying vec2 vQ, vR; varying vec3 vW; varying float vZ; void main() { vQ = aQ; vR = aR; vW = position; vec4 m = viewMatrix * vec4(position, 1.0); vZ = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec2 vQ, vR; varying vec3 vW; varying float vZ; uniform float uT, uFall, uGrow, uLit, uNear, uFar; uniform vec3 uSky, uSun, uFog; uniform sampler2D uN;
      float ring(vec2 p, float s, float o) { vec2 q = p * s, c = floor(q); float h = fract(sin(dot(c, vec2(127.1, 311.7)) + o) * 43758.5), t = fract(uT * (1.1 + h * 0.7) + h * 9.0); vec2 f = fract(q) - 0.5 - (vec2(h, fract(h * 7.3)) - 0.5) * 0.5; float r = length(f); return step(h, uFall) * (1.0 - t) * smoothstep(0.045, 0.0, abs(r - t * 0.42)); }
      void main() { float n = texture2D(uN, vW.xz * 0.045 + vR.x).r * 0.7 + texture2D(uN, vW.xz * 0.16).r * 0.3, l = length(vQ) * (0.72 + 0.56 * n), a = smoothstep(uGrow, uGrow - 0.10, l); if (a < 0.01) discard;
        vec3 v = normalize(cameraPosition - vW); float w = ring(vW.xz, 1.5, 0.0) + ring(vW.xz + 3.7, 2.3, 1.7), e = texture2D(uN, vW.xz * 0.35 + uT * vec2(0.05, 0.03)).r - 0.5; vec3 nn = normalize(vec3(e * 0.16 + w * 0.10, 1.0, e * 0.12 - w * 0.10)); float f = pow(1.0 - max(dot(v, nn), 0.0), 4.0), g = pow(max(dot(nn, normalize(uSun + v)), 0.0), 160.0);
        float m = texture2D(uN, vW.xz * 0.09 + vec2(vW.y, uT * 0.01)).r; vec3 c = mix(vec3(0.030, 0.034, 0.038), uSky, 0.07 + 0.10 * smoothstep(0.40, 0.60, m) + 0.76 * f); c += uSky * 0.16 * smoothstep(uGrow - 0.075, uGrow - 0.035, l) * smoothstep(uGrow, uGrow - 0.035, l) + uSky * w * 0.20 * smoothstep(26.0, 6.0, vZ) + vec3(1.0, 0.95, 0.85) * g * uLit * 1.6; c = mix(c, uFog, smoothstep(uNear, uFar, vZ)); gl_FragColor = vec4(c, a * (0.72 + 0.24 * f));${TONE} }` });
  function draw() {                                          // all of them in one piece. Each lies flat: where the ground comes up through it, that is its edge
    const n = list.length, p = new Float32Array(n * 12), q = new Float32Array(n * 8), r = new Float32Array(n * 8), ix = [], E = 1.75; list.forEach((o, i) => { let top = -99; for (let a = 0; a < 8; a++) top = Math.max(top, Math.min(H(o.x, o.z) + 0.05, H(o.x + Math.sin(a * 0.785) * o.r * 0.5, o.z + Math.cos(a * 0.785) * o.r * 0.5))); o.y = Math.max(H(o.x, o.z), top) + 0.018; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], j) => { p.set([o.x + u * o.r * E, o.y, o.z + v * o.r * E], (i * 4 + j) * 3); q.set([u * E, v * E], (i * 4 + j) * 2); r.set([o.seed, o.r], (i * 4 + j) * 2); }); ix.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.BufferAttribute(q, 2)); g.setAttribute('aR', new THREE.BufferAttribute(r, 2)); g.setIndex(ix); mesh = new THREE.Mesh(g, mat); mesh.name = 'puddles'; mesh.frustumCulled = false; mesh.renderOrder = 2; root.add(mesh);
  }
  // how far across they are now, as a part of what they are at their biggest (a puddle is there from `from` on, and full when it is soaked)
  const grow = () => { const P = C.puddles; return R.wet > P.from ? Math.min(1.5, P.size) * lerp(0.3, 1, sst(P.from, 1, R.wet)) : 0; };

  // ---------------------------------------------------------------- the small splashes where drops land, round about you
  const SN = phone ? C.look.splashesPhone : C.look.splashes, SP = new Float32Array(SN * 3), SB = new Float32Array(SN).fill(-9), sg = new THREE.BufferGeometry(), sP = new THREE.BufferAttribute(SP, 3).setUsage(THREE.DynamicDrawUsage), sB = new THREE.BufferAttribute(SB, 1).setUsage(THREE.DynamicDrawUsage), uScale = { value: 500 }; sg.setAttribute('position', sP); sg.setAttribute('aB', sB); let at = 0, owe = 0;
  const specks = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT, uScale, uSky: WET.uWetSky }, vertexShader: 'attribute float aB; varying float vK; uniform float uT, uScale; void main() { vK = (uT - aB) / 0.30; vec4 m = viewMatrix * vec4(position, 1.0); gl_Position = vK > 0.0 && vK < 1.0 ? projectionMatrix * m : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = clamp(0.34 * uScale / max(0.5, -m.z), 2.0, 60.0); }',
    fragmentShader: `varying float vK; uniform vec3 uSky; void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; p.y = -p.y; vec2 q = vec2(p.x, (p.y + 0.55) * 2.7); float r = length(q), a = smoothstep(0.16, 0.0, abs(r - 0.15 - vK * 0.7)) * (1.0 - vK) * 0.75, up = -0.55 + 1.25 * vK * (1.4 - vK) ; for (int i = -1; i < 2; i++) { vec2 o = p - vec2(float(i) * 0.55 * vK, up - abs(float(i)) * 0.22); a = max(a, smoothstep(0.13, 0.04, length(o * vec2(1.3, 0.8))) * (1.0 - vK)); } if (a < 0.03) discard; gl_FragColor = vec4(uSky * 1.25 + 0.10, a * 0.8);${TONE} }` })); specks.frustumCulled = false; specks.renderOrder = 3; root.add(specks);
  function spatter(dt, cam) {
    owe = Math.min(SN, owe + SN * Math.min(1, R.fall * 1.1) * dt / 0.30); const x0 = cam.position.x, z0 = cam.position.z, e = cam.matrixWorld.elements, a0 = Math.atan2(-e[8], -e[10]); for (; owe >= 1; owe--) { const l = 2 + Math.random() ** 0.8 * (phone ? 13 : 19), a = a0 + (Math.random() - 0.5) * 1.9, x = x0 + Math.sin(a) * l, z = z0 + Math.cos(a) * l; if (covered(x, z, W.L.garage)) continue; SP[at * 3] = x; SP[at * 3 + 1] = Math.max(H(x, z), W.waterTop?.(x, z) ?? -99) + 0.07; SP[at * 3 + 2] = z; SB[at] = uT.value; at = (at + 1) % SN; } sP.needsUpdate = sB.needsUpdate = true;
  }

  // ---------------------------------------------------------------- through one of them: the wall of water, and who was standing there
  let hit = null; const wet = [], s = { big: 0, last: null, splashes: 0 };
  function enter(p, v, r) {
    const P = C.puddles, k = clamp((v - 2.5) / 15) * clamp(r / 2.3, 0.55, 1.25); const edge = Math.abs((p.x - d.x) * Math.cos(d.yaw) - (p.z - d.z) * Math.sin(d.yaw)) > r - 0.1; if (v < P.fast || (edge && v < 14)) on.noise(k, v); else on.hit(k, v, edge); if (v < P.fast) return; s.splashes++; s.big = 1; p.had = null;
    if (!hit) hit = { t: 0.36, k, p, got: new Set(), v }; else { hit.k = Math.max(hit.k, k); hit.t = Math.max(hit.t, 0.3); } if (v > P.floats && r > 1.5) d.float = P.floatFor * clamp(r / 2.4, 0.7, 1.25);
  }
  function through(dt) {
    const g = grow(), v = Math.hypot(d.vx, d.vz); let wash = 0; if (d.big && !d.tank && g > 0) for (const p of list) { const dx = p.x - d.x, dz = p.z - d.z, far = p.r * g + 3.4; if (dx * dx + dz * dz > far * far) { p.in = false; p.for = 0; p.feet = 0; continue; } const r = p.r * g * 0.92, q = d.wheel.find((w) => w.hit && (w.x - p.x) ** 2 + (w.z - p.z) ** 2 < r * r && Math.abs(w.g - 0.8 - p.y) < 0.7); if (q) { if (!p.in && v > 2.2) enter(p, v, p.r * g); p.in = true; p.for = (p.for || 0) + dt; if (v > 1.5) clods.wheel && on.wash(v, dt); if (p.r * g > 2.5 || p.for > 0.3) wash = 1;          // (a long one: for as long as there is a tire in it)
      if (v < C.puddles.fast && v > 0.8) { let m = 0; d.wheel.forEach((w, i) => { if (w.hit && (w.x - p.x) ** 2 + (w.z - p.z) ** 2 < r * r) m |= 1 << i; }); if (m & ~(p.feet || 0)) on.tire(v); p.feet = m; } } else { p.in = false; p.for = 0; p.feet = 0; } }
    on.long(!!wash, v);
    if (!hit) return; hit.t -= dt; const sf = Math.sin(d.yaw), cf = Math.cos(d.yaw), y = H(d.x, d.z); if (hit.t > 0) clods.wall(d.x + sf * 1.9, y + 0.15, d.z + cf * 1.9, d.vx, d.vz, hit.k, dt); const reach = 3 + C.puddles.reach * Math.min(1.1, hit.k); on.near(d.x + sf * 1.5, d.z + cf * 1.5, reach, (o) => { if (hit.got.has(o.it)) return; hit.got.add(o.it); wet.push({ o, t: 2.6 }); clods.burst('rain', o.x, o.y, o.z, d.vx * 0.15, d.vz * 0.15, phone ? 7 : 14, 2.4, 1); on.soaked(o); });
    if (hit.t <= 0) { const l = [...hit.got]; s.last = { n: l.length, k: hit.k, v: hit.v }; on.over(l.length, hit.k, hit.p); hit = null; }
  }
  // (and they drip)
  function drip(dt) { for (let i = wet.length; i--;) { const q = wet[i]; if ((q.t -= dt) <= 0) { wet.splice(i, 1); continue; } if (Math.random() < dt * 16) { const o = q.o.now ? q.o.now() : q.o; clods.rinse(o.x + (Math.random() - 0.5) * 0.7, o.y + 0.3 + Math.random() * 0.5, o.z + (Math.random() - 0.5) * 0.7, 0, -0.4, 0, 0); } } }

  return {
    s, list, grow, tint, untint, roof: (x, z) => covered(x, z, W.L.garage), get root() { return root; }, mat, setScale(v) { uScale.value = v; },
    at: (x, z) => { const g = grow(); return g > 0 ? list.find((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r * g) ** 2) || null : null; },
    all() { if (!work) work = look(); while (!work.next().done); return list; },                    // (tests: now, all of it)
    update(dt, cam, area) {
      WET.uWet.value = R.wet; if (!R.on || (R.wet <= 0 && R.fall <= 0.001)) { root.visible = false; if (!R.on) sky.U.uGrey.value.set(0, 0); return; } root.visible = area !== 'tunnel'; uT.value += dt; uFall.value = R.fall; uGrow.value = grow(); if (mesh) mesh.visible = uGrow.value > 0;
      WET.uWetLit.value = Math.max(0, 1 - 1.2 * R.dim - (sky.s?.k || 0)); WET.uWetSky.value.copy(scene.fog.color).multiplyScalar(1.02); WET.uWetHow.value.set(C.look.dark, C.look.shine); mat.uniforms.uNear.value = scene.fog.near; mat.uniforms.uFar.value = scene.fog.far;
      if (!work) work = look(); if (!mesh) { const t = performance.now(); while (performance.now() - t < 2.5) if (work.next().done) break; } specks.visible = R.fall > 0.02 && area !== 'tunnel'; if (specks.visible) spatter(dt, cam); through(dt); drip(dt); s.big = Math.max(0, s.big - dt);
    },
  };
}
