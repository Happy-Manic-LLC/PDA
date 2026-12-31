// Go-kart test: what the tyres do to the place. Dirt, mud, grass, dust and water thrown up (one draw call of soft and
// hard points), and the tracks they leave (one draw call of short strips, the oldest reused first).
import * as THREE from 'three';

const N = 1500, TR = 2600;
export function buildFx(scene, world) {
  // ---------------------------------------------------------------- bits in the air
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 4), size = new Float32Array(N), soft = new Float32Array(N);
  const v = new Float32Array(N * 3), life = new Float32Array(N), full = new Float32Array(N), grow = new Float32Array(N), fall = new Float32Array(N), alpha = new Float32Array(N);
  const g = new THREE.BufferGeometry();
  const attr = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
  const aP = attr('position', pos, 3), aC = attr('aCol', col, 4), aS = attr('aSize', size, 1), aF = attr('aSoft', soft, 1);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uScale: { value: 500 } },
    vertexShader: `attribute vec4 aCol; attribute float aSize; attribute float aSoft; varying vec4 vC; varying float vS; uniform float uScale;
      void main() { vC = aCol; vS = aSoft; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = min(160.0, aSize * uScale / max(0.3, -m.z)); }`,
    fragmentShader: `varying vec4 vC; varying float vS;
      void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = mix(smoothstep(1.0, 0.82, d), (1.0 - d) * (1.0 - d * 0.5), vS); if (a < 0.02) discard; gl_FragColor = vec4(vC.rgb, vC.a * a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(g, mat); points.frustumCulled = false; points.renderOrder = 5; scene.add(points);
  let head = 0; const c = new THREE.Color();
  function emit(x, y, z, vx, vy, vz, color, s, secs, { puff = 0, gr = 0, a = 1, f = 9.8 } = {}) {
    const i = head; head = (head + 1) % N;
    if (G !== 1) { s *= puff ? G * 0.8 : G; }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; v[i * 3] = vx; v[i * 3 + 1] = vy; v[i * 3 + 2] = vz;
    c.set(color); col[i * 4] = c.r; col[i * 4 + 1] = c.g; col[i * 4 + 2] = c.b; alpha[i] = a; size[i] = s; soft[i] = puff; life[i] = full[i] = secs; grow[i] = gr; fall[i] = f;
  }
  const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a, pick = (l) => l[(Math.random() * l.length) | 0];
  const DIRTC = ['#83633f', '#66492e', '#9c7a52'], MUDC = ['#3a2a1b', '#4f3a26', '#2b1e13'], GRASSC = ['#5d8a2c', '#46701f', '#6b4a26'], WATER = ['#f4fafb', '#cfdee2', '#a99a84', '#8d7559'];

  // what comes off one back tyre: `amount` is how hard it is sliding or spinning, dx/dz is where it is thrown
  const owed = [0, 0, 0, 0, 0, 0, 0, 0]; let G = 1;                 // (G: how big the bits are; the monster truck throws clods)
  function tyre(k, surf, x, y, z, dx, dz, amount, speed, dt) {
    if (surf === 7) { owed[k] = Math.min(4, owed[k] + (amount * 1.6 + speed * 0.7) * dt); while (owed[k] >= 1) { owed[k]--; leaf(x + rnd(0.2), y + 0.1, z + rnd(0.2), dx * 0.4 + rnd(0.9), 1.1 + Math.random() * 1.6, dz * 0.4 + rnd(0.9), true); } return; }
    if (surf === 9) { owed[k] = Math.min(9, owed[k] + (amount * 13 + speed * 1.7) * spray * dt); while (owed[k] >= 1) { owed[k]--; const p = 0.3 + Math.random() * 0.6; if (Math.random() < 0.2) emit(x, y + 0.1, z, dx * p * 0.5 + rnd(0.4), 0.5 + Math.random() * 0.6, dz * p * 0.5 + rnd(0.4), '#cbbfa9', 0.5, 1 + Math.random() * 0.5, { puff: 1, gr: 1.8, a: 0.42, f: -0.2 }); else emit(x + rnd(0.1), y + 0.05, z + rnd(0.1), dx * p + rnd(1.3), 1 + Math.random() * 3.1, dz * p + rnd(1.3), pick(STONE), 0.025 + Math.random() * 0.05, 1); } return; }
    if (surf === 6 || surf === 11) surf = 1; else if (surf === 8) surf = 5; else if (surf === 10) surf = 3;
    const rate = surf === 2 ? amount * 9 + speed * 2.4 : surf === 1 ? amount * 9 + speed * 0.7 : surf === 0 ? amount * 4.5 : surf === 5 ? speed * 9 : amount > 4 ? amount * 1.3 : 0;
    owed[k] = Math.min(6, owed[k] + rate * dt);
    while (owed[k] >= 1) {
      owed[k]--;
      const p = 0.25 + Math.random() * 0.4, jx = rnd(0.8), jz = rnd(0.8);
      if (surf === 1) { if (Math.random() < 0.6) emit(x, y + 0.1, z, dx * p + jx * 0.4, 0.6 + Math.random() * 0.7, dz * p + jz * 0.4, Math.random() < 0.5 ? '#c29a6c' : '#a98359', 0.55, 0.9 + Math.random() * 0.6, { puff: 1, gr: 1.9, a: 0.5, f: -0.3 }); else emit(x, y + 0.05, z, dx * p + jx, 1.4 + Math.random() * 2.2, dz * p + jz, pick(DIRTC), 0.035 + Math.random() * 0.05, 0.8); }
      else if (surf === 2) emit(x, y + 0.08, z, dx * p * 1.1 + jx, 1.6 + Math.random() * 2.8, dz * p * 1.1 + jz, pick(MUDC), 0.045 + Math.random() * 0.085, 1.0);
      else if (surf === 0) emit(x, y + 0.05, z, dx * p + jx, 1.2 + Math.random() * 1.8, dz * p + jz, pick(GRASSC), 0.03 + Math.random() * 0.035, 0.7);
      else if (surf === 5) emit(x + jx * 0.3, y + 0.1, z + jz * 0.3, dx * p * 0.7 + jx * 2.2, 1.8 + Math.random() * 2.6, dz * p * 0.7 + jz * 2.2, pick(WATER), 0.04 + Math.random() * 0.07, 0.8, { a: 0.85 });
      else emit(x, y + 0.1, z, dx * 0.12 + jx * 0.3, 0.4, dz * 0.12 + jz * 0.3, '#d8d2ca', 0.4, 0.7, { puff: 1, gr: 1.6, a: 0.3, f: -0.4 });
    }
  }
  // leaves: they flutter down slowly. dry = the brown ones off the ground
  const STONE = ['#a59c8d', '#8a8276', '#beb5a4', '#6f695f'], LEAF = ['#7da542', '#9cb84d', '#b9a83e', '#5f8d35'], DRY = ['#9a7434', '#7c5a2c', '#b48a3f', '#6b6a34']; let spray = 1;
  function leaf(x, y, z, vx, vy, vz, dry) { emit(x, y, z, vx, vy, vz, pick(dry ? DRY : LEAF), 0.05 + Math.random() * 0.05, dry ? 0.9 : 1.6, { f: dry ? 6 : 2.6 }); }
  function leaves(x, y, z, vx, vz, n) { for (let i = 0; i < n; i++) leaf(x + rnd(0.6), y + rnd(0.4), z + rnd(0.6), vx + rnd(1.6), 0.6 + Math.random() * 1.9, vz + rnd(1.6), Math.random() < 0.2); }
  // a cap collected: a ring of glints in its colour. And a drip, for the laundry
  function spark(x, y, z, n, color) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.4, q = 1.5 + Math.random() * 1.9; emit(x, y, z, Math.cos(a) * q, 1 + Math.random() * 2.2, Math.sin(a) * q, i % 3 ? color : '#fff8e0', 0.045 + Math.random() * 0.05, 0.45 + Math.random() * 0.25, { f: 6 }); } emit(x, y, z, 0, 0, 0, '#fff6d0', 0.9, 0.16, { puff: 1, gr: 5, a: 0.75, f: 0 }); }
  function drip(x, y, z) { emit(x, y, z, 0, 0, 0, '#cfe4ea', 0.035, 0.6, { f: 9.8, a: 0.95 }); }
  // a berm: a fan of dirt off the outside wheels and over the lip
  let roost_ = 0; function roost(x, y, z, ox, oz, vx, vz, k, dt) { roost_ = Math.min(14, roost_ + k * 190 * dt); while (roost_ >= 1) { roost_--; const q = 1.4 + Math.random() * 3.4; if (Math.random() < 0.3) emit(x, y + 0.15, z, vx * 0.2 + ox * q * 0.6, 0.9 + Math.random() * 1.2, vz * 0.2 + oz * q * 0.6, Math.random() < 0.5 ? '#c29a6c' : '#a98359', 0.6, 1 + Math.random() * 0.6, { puff: 1, gr: 2.1, a: 0.5, f: 0.4 }); else emit(x + rnd(0.3), y + 0.1, z + rnd(0.3), vx * 0.25 + ox * q + rnd(0.7), 1.8 + Math.random() * 3, vz * 0.25 + oz * q + rnd(0.7), pick(DIRTC), 0.03 + Math.random() * 0.06, 1.1); } }
  let owe = 0; function stones(x, y, z, vx, vz, n) { owe = Math.min(24, owe + n * spray); while (owe >= 1) { owe--; const a = Math.random() * 6.28, q = 1.2 + Math.random() * 3; emit(x + Math.cos(a) * 0.6, y, z + Math.sin(a) * 0.6, vx * 0.5 + Math.cos(a) * q, 1.4 + Math.random() * 2.8, vz * 0.5 + Math.sin(a) * q, pick(STONE), 0.035 + Math.random() * 0.085, 1.2); if (Math.random() < 0.12) emit(x, y + 0.3, z, vx * 0.3 + rnd(1), 0.8, vz * 0.3 + rnd(1), '#cbbfa9', 0.6, 1.2, { puff: 1, gr: 2, a: 0.4, f: -0.2 }); } }
  // driving into a puddle: two sheets of water out to the sides and a spray over the nose
  function splash(x, y, z, vx, vz, power) {
    const sp = Math.hypot(vx, vz) || 1, fx = vx / sp, fz = vz / sp, n = Math.round(90 + power * 22);
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, r0 = Math.random(), out = (0.7 + r0 * 3.4) * Math.min(1.35, power / 5), up = (1.6 + (1 - r0 * 0.55) * Math.random() * 4.6) * Math.min(1.25, power / 6);
      emit(x + fx * rnd(0.5) - fz * side * 0.45, y + 0.08, z + fz * rnd(0.5) + fx * side * 0.45, vx * 0.45 - fz * side * out + rnd(0.5), up, vz * 0.45 + fx * side * out + rnd(0.5), i % 4 === 3 ? '#6b5238' : pick(WATER), 0.022 + Math.random() ** 2 * 0.085, 0.9 + Math.random() * 0.3, { a: 0.9 });
    }
    for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1, q = 0.6 + Math.random() * 1.8; emit(x - fz * side * 0.6, y + 0.2, z + fx * side * 0.6, vx * 0.4 - fz * side * q, 1.6 + Math.random() * 1.8, vz * 0.4 + fx * side * q, i % 3 ? '#eef3f1' : '#b7a58c', 0.4, 0.6, { puff: 1, gr: 2.2, a: 0.42, f: 4 }); }
  }
  function burst(x, y, z, surf, power) {                // a landing, or a crash
    if (surf === 9 || surf === 10) { stones(x, y + 0.1, z, 0, 0, 8 + power * 5); return; } if (surf === 7) { leaves(x, y + 0.2, z, 0, 0, 6 + power * 2); return; } if (surf === 6 || surf === 11) surf = 1; if (surf === 8) surf = 5;
    const n = Math.round(6 + power * 3), cols = surf === 0 ? GRASSC : surf === 2 || surf === 5 ? MUDC : surf === 1 ? DIRTC : ['#cfc6b8', '#a69c8e'];
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = 1 + Math.random() * 2.4; emit(x + Math.cos(a) * 0.5, y + 0.08, z + Math.sin(a) * 0.6, Math.cos(a) * q, 0.8 + Math.random() * 1.8, Math.sin(a) * q, pick(cols), 0.03 + Math.random() * 0.05, 0.7); }
    if (surf === 1 || surf === 0) for (let i = 0; i < 8; i++) { const a = i * 0.785; emit(x + Math.cos(a) * 0.5, y + 0.15, z + Math.sin(a) * 0.5, Math.cos(a) * 2, 0.5, Math.sin(a) * 2, '#b98d5e', 0.6, 0.8, { puff: 1, gr: 1.8, a: 0.36, f: -0.2 }); }
  }

  // ---------------------------------------------------------------- the engine: smoke, steam, flames, fizz
  // white smoke off a hot engine (k = 0..1), in the kart's wake
  let puffs = 0;
  function smoke(x, y, z, vx, vz, k, dt) { puffs = Math.min(6, puffs + (10 + 85 * k) * dt); while (puffs >= 1) { puffs--; emit(x + rnd(0.1), y + rnd(0.05), z + rnd(0.1), vx * 0.35 + rnd(0.5), 0.9 + Math.random() * 1.1, vz * 0.35 + rnd(0.5), Math.random() < 0.8 ? '#f4f2ee' : '#cfccc8', 0.28 + 0.2 * k, 0.8 + Math.random() * 0.9, { puff: 1, gr: 1.7 + 1.5 * k, a: 0.28 + 0.5 * k, f: -0.7 }); } }
  function steam(x, y, z, vx, vz, n, big = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = (0.6 + Math.random() * 2.4) * big; emit(x, y, z, vx * 0.4 + Math.cos(a) * q, (0.8 + Math.random() * 2.8) * big, vz * 0.4 + Math.sin(a) * q, i % 5 ? '#fbfaf7' : '#d9dcdc', 0.35 * big, 0.9 + Math.random() * 1.3, { puff: 1, gr: 2.4 * big, a: 0.6, f: -0.8 }); } }
  // bits thrown by the bang, and the flash
  function bang(x, y, z, vx, vz) { for (let i = 0; i < 12; i++) emit(x + rnd(0.1), y, z + rnd(0.1), vx * 0.6 + rnd(2), 1 + Math.random() * 2, vz * 0.6 + rnd(2), i % 2 ? '#ffd65a' : '#ff8a1e', 0.3, 0.16 + Math.random() * 0.12, { puff: 1, gr: 3, a: 0.95, f: 0 }); for (let i = 0; i < 26; i++) emit(x, y, z, vx * 0.6 + rnd(4), 1.5 + Math.random() * 4, vz * 0.6 + rnd(4), i % 3 ? '#2a2623' : '#ffb03a', 0.025 + Math.random() * 0.045, 1.1); for (let i = 0; i < 8; i++) emit(x, y, z, vx * 0.4 + rnd(1.4), 1 + Math.random(), vz * 0.4 + rnd(1.4), '#4a4643', 0.5, 1.4, { puff: 1, gr: 1.9, a: 0.5, f: -0.6 }); }
  let licks = 0;
  function flame(x, y, z, dx, dz, k, dt) { licks = Math.min(3, licks + 130 * k * dt); while (licks >= 1) { licks--; const q = 2.2 + Math.random() * 2.2; emit(x, y, z, dx * q + rnd(0.3), rnd(0.3) + 0.2, dz * q + rnd(0.3), ['#6fb6ff', '#ffc24a', '#ff7a1c'][(Math.random() * 3) | 0], 0.22 + Math.random() * 0.15, 0.08 + Math.random() * 0.1, { puff: 1, gr: -0.8, a: 1, f: 0 }); } }
  // nitro: a blue spear out of one of the truck's stacks, white at its root, orange only where it breaks up
  const spear = [0, 0, 0, 0, 0, 0, 0, 0];          // (four pipes each: you, and DIOKO)
  let hue = null;          // four colours from the shop instead of the blue and the orange (cab.js)
  function nitro(k, x, y, z, dx, dy, dz, vx, vz, b, dt) { spear[k] = Math.min(4, spear[k] + 95 * b * dt); while (spear[k] >= 1) { spear[k]--; const q = 6 + Math.random() * 7, i = Math.random(); emit(x + rnd(0.03), y, z + rnd(0.03), vx * 0.75 + dx * q + rnd(0.5), dy * q, vz * 0.75 + dz * q + rnd(0.5), hue ? hue[i < 0.3 ? 0 : i < 0.62 ? 1 : i < 0.9 ? 2 : 3] : i < 0.3 ? '#e6f3ff' : i < 0.86 ? pick(['#2f7dff', '#4aa0ff', '#1f55ff']) : '#ff9a3a', 0.3 + Math.random() * 0.22, 0.09 + Math.random() * 0.13, { puff: 1, gr: 0.5, a: 1, f: -2 }); } }
  // a car's windows going, bits of its trim, and a big truck's landing: clods and a ring of dust
  function glass(x, y, z, vx, vz, n = 70) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = 1 + Math.random() * 4.5; emit(x + Math.cos(a) * 0.7, y + rnd(0.2), z + Math.sin(a) * 0.9, vx * 0.3 + Math.cos(a) * q, 0.8 + Math.random() * 4, vz * 0.3 + Math.sin(a) * q, pick(['#e8f6f8', '#bfe0e4', '#8fb9c0', '#ffffff']), 0.025 + Math.random() * 0.05, 0.9 + Math.random() * 0.7, { a: 0.95 }); } }
  // a wall going: plaster dust that hangs about, and crumbs of brick or board
  function plaster(x, z, vx, vz, n, brick) { for (let i = 0; i < n; i++) { const y = 0.3 + Math.random() * 2.4; if (i % 2) emit(x + rnd(0.7), y, z + rnd(0.7), vx * 0.3 * Math.random() + rnd(1.2), 0.2 + Math.random() * 0.9, vz * 0.3 * Math.random() + rnd(1.2), pick(brick ? ['#cda793', '#e6dccd', '#d9cbb8'] : ['#efe9dc', '#dcd3c2', '#e6dccd']), 0.7, 1.1 + Math.random() * 1.1, { puff: 1, gr: 1.7, a: 0.5, f: 0.1 }); else emit(x + rnd(0.6), y, z + rnd(0.6), vx * 0.6 * Math.random() + rnd(3), 1 + Math.random() * 3.6, vz * 0.6 * Math.random() + rnd(3), pick(brick ? ['#95574a', '#7f493c', '#e9e2d4'] : ['#b98f5c', '#e9e2d4', '#8a6a42']), 0.03 + Math.random() * 0.06, 1.1); } }
  function scrap(x, y, z, vx, vz, n) { for (let i = 0; i < n; i++) emit(x + rnd(0.8), y, z + rnd(0.8), vx * 0.3 + rnd(3.5), 1 + Math.random() * 4, vz * 0.3 + rnd(3.5), i % 4 ? pick(['#6f6a63', '#8d9194', '#7a4526']) : '#ffc46a', i % 4 ? 0.04 + Math.random() * 0.06 : 0.03, i % 4 ? 1.1 : 0.4); }
  function crater(x, y, z, surf, power, vx, vz) { const cols = surf === 0 ? GRASSC : surf === 7 ? ['#9a7434', '#7c5a2c', '#b48a3f'] : surf === 9 || surf === 10 ? STONE : surf === 3 || surf === 4 ? ['#a69c8e', '#8d867b'] : surf === 5 || surf === 8 ? WATER : DIRTC, dust = surf === 4 || surf === 3 ? '#cfc6b8' : surf === 5 || surf === 8 ? '#eef3f1' : surf === 9 || surf === 10 ? '#cbbfa9' : '#bd9566', n = Math.round(14 + power * 5);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = 1.5 + Math.random() * (2 + power * 0.35); emit(x + Math.cos(a) * 0.6, y + 0.1, z + Math.sin(a) * 0.6, vx * 0.35 + Math.cos(a) * q, 1.5 + Math.random() * (2 + power * 0.42), vz * 0.35 + Math.sin(a) * q, pick(cols), 0.05 + Math.random() * 0.1, 1.2); }
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + Math.random(); emit(x + Math.cos(a) * 0.7, y + 0.3, z + Math.sin(a) * 0.7, vx * 0.25 + Math.cos(a) * 3.2, 0.7 + Math.random(), vz * 0.25 + Math.sin(a) * 3.2, dust, 0.9, 1 + Math.random() * 0.5, { puff: 1, gr: 2.6, a: 0.42, f: -0.2 }); } }
  // soda: a brown stream onto the engine, fizz jumping off it
  function fizz(x, y, z, tx, ty, tz, vx, vz) { for (let i = 0; i < 2; i++) emit(x + rnd(0.02), y, z + rnd(0.02), vx + (tx - x) * 3.2, -1.0, vz + (tz - z) * 3.2, i ? '#5b2a14' : '#8a4a25', 0.035 + Math.random() * 0.025, 0.2); for (let i = 0; i < 3; i++) emit(tx + rnd(0.15), ty, tz + rnd(0.15), vx + rnd(1.1), 0.9 + Math.random() * 1.8, vz + rnd(1.1), i ? '#fff6e6' : '#c08a5e', 0.018 + Math.random() * 0.03, 0.4 + Math.random() * 0.2); }

  // ---------------------------------------------------------------- tracks on the ground
  const tp = new Float32Array(TR * 12), tc = new Float32Array(TR * 16), idx = new Uint16Array(TR * 6);
  for (let i = 0; i < TR; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
  const tg = new THREE.BufferGeometry(), tP = new THREE.BufferAttribute(tp, 3), tC = new THREE.BufferAttribute(tc, 4);
  tP.setUsage(THREE.DynamicDrawUsage); tC.setUsage(THREE.DynamicDrawUsage); tg.setAttribute('position', tP); tg.setAttribute('color', tC); tg.setIndex(new THREE.BufferAttribute(idx, 1));
  const tm = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  tm.frustumCulled = false; tm.renderOrder = 1; scene.add(tm);
  let th = 0, dirtyFrom = -1, dirtyN = 0;
  const lastT = Array(8).fill(null);
  const INK = [['#3f5a1e', 0.42], ['#4b2d16', 0.5], ['#22130a', 0.72], ['#1c1a19', 0.6], ['#121111', 0.62], ['#22130a', 0], ['#41281a', 0.45], ['#33291a', 0.45], ['#22130a', 0], ['#5c5347', 0.42], ['#1c1a19', 0.4], ['#41281a', 0.45]].map(([h, a]) => { const q = new THREE.Color(h); return [q.r, q.g, q.b, a]; });
  // tyre k is at x, z: lay a strip from where it was. strength 0 lifts the pen.
  const RUT = [['#2e2210', 0.86], ['#3a2210', 0.62]].map(([h, a]) => { const q = new THREE.Color(h); return [q.r, q.g, q.b, a]; });          // (a monster truck's: it tears the grass right off, and digs into dirt)
  function track(k, x, z, w, surf, strength, deep = false) {
    const p = lastT[k];
    if (strength < 0.03) { lastT[k] = null; return; }
    if (!p) { lastT[k] = { x, z, e: null, a: 0 }; return; }
    const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz);
    if (l < 0.2) return; if (l > 2.5) { lastT[k] = { x, z, e: null, a: 0 }; return; }
    const nx = -dz / l * w / 2, nz = dx / l * w / 2, e = [x + nx, z + nz, x - nx, z - nz], s = p.e || [p.x + nx, p.z + nz, p.x - nx, p.z - nz], ink = deep && (surf === 0 || surf === 7) ? RUT[0] : deep && (surf === 1 || surf === 6) ? RUT[1] : INK[surf], a = ink[3] * Math.min(1, strength), i = th;
    const lift = surf === 3 ? 0.03 : 0.018;
    const put = (j, px, pz, al) => { const o = (i * 4 + j); tp[o * 3] = px; tp[o * 3 + 1] = world.heightAt(px, pz) + lift; tp[o * 3 + 2] = pz; tc[o * 4] = ink[0]; tc[o * 4 + 1] = ink[1]; tc[o * 4 + 2] = ink[2]; tc[o * 4 + 3] = al; };
    put(0, s[0], s[1], p.a); put(1, s[2], s[3], p.a); put(2, e[0], e[1], a); put(3, e[2], e[3], a);
    if (dirtyFrom < 0) dirtyFrom = i; dirtyN++; th = (th + 1) % TR; lastT[k] = { x, z, e, a };
  }

  let tick = 0;
  function update(dt) {
    tick++; for (let i = 0; i < N; i++) {
      if (life[i] <= 0) { if (size[i]) size[i] = 0; continue; }
      life[i] -= dt; const o = i * 3; v[o + 1] -= fall[i] * dt; const dr = soft[i] ? Math.exp(-2.2 * dt) : 1; v[o] *= dr; v[o + 2] *= dr;
      pos[o] += v[o] * dt; pos[o + 1] += v[o + 1] * dt; pos[o + 2] += v[o + 2] * dt; size[i] += grow[i] * dt;
      if (!soft[i] && v[o + 1] < 0 && (i + tick) % 3 === 0 && pos[o + 1] < world.heightAt(pos[o], pos[o + 2]) + 0.02) { v[o] = v[o + 1] = v[o + 2] = 0; fall[i] = 0; life[i] = Math.min(life[i], 0.25); }
      const k = Math.max(0, life[i] / full[i]); col[i * 4 + 3] = alpha[i] * (soft[i] ? k * Math.min(1, (1 - k) * 6) : Math.min(1, k * 4));
    }
    aP.needsUpdate = aC.needsUpdate = aS.needsUpdate = aF.needsUpdate = true;
    if (dirtyN) {
      if (dirtyFrom + dirtyN <= TR) { tP.addUpdateRange(dirtyFrom * 12, dirtyN * 12); tC.addUpdateRange(dirtyFrom * 16, dirtyN * 16); }
      tP.needsUpdate = tC.needsUpdate = true; dirtyFrom = -1; dirtyN = 0;
    }
  }
  function clear() { tc.fill(0); tP.clearUpdateRanges(); tC.clearUpdateRanges(); tP.needsUpdate = tC.needsUpdate = true; life.fill(0); lastT.fill(null); dirtyFrom = -1; dirtyN = 0; }
  return { emit, nitro, get hue() { return hue; }, set hue(v) { hue = v; }, glass, scrap, plaster, crater, setBig(v) { G = v; }, spark, drip, leaves, stones, roost, setSpray(v) { spray = v; }, tyre, splash, burst, smoke, steam, bang, flame, fizz, track, update, clear, setScale: (px) => { mat.uniforms.uScale.value = px; }, after() { tP.clearUpdateRanges(); tC.clearUpdateRanges(); } };
}
