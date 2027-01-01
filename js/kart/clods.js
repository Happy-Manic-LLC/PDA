// Go-kart test: what a monster truck's tyres throw about. The kart's dirt is in fx.js; this is for tyres as tall as you.
// Nearly all of it is FINE: grains, and sprays (one picture of a few dozen grains that spreads out as it flies), drawn out
// into streaks by their speed, with dust that thins into wisps; a real clod, tuft or splinter only now and then. One draw
// call for everything in the air (pictures from one sheet) and one for the splats of mud. When a lot is flying it all fades
// sooner (see `crowd`), more so on a phone.
import * as THREE from 'three';
import { canvasTex, rng } from './mesh.js';
import { R } from './truck.js';
import { rideOf } from './tune.js';
import { R as SKY } from './weather.js';

const SPLATS = 170, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), rnd = (a = 1) => (Math.random() - 0.5) * 2 * a, pick = (l) => l[(Math.random() * l.length) | 0];
const PUFF = 0, GRAIN = 1, SPRAY = 2, BLOB = 3, GOBS = 4, TUFT = 5, CUTS = 6, STICK = 7, CHIPS = 8, BOARD = 9, BRICK = 10, DROP = 11, DROPS = 12, SHEET = 13;          // the sheet's pictures, left to right, top row first
const LONG = [0, 0.9, 0.55, 0.45, 0.5, 0, 0.35, 0, 0.4, 0, 0, 1.6, 1.3, 1.5], DRAG = [1.5, 0.35, 1.1, 0.1, 0.5, 0.25, 1.5, 0.3, 1, 0.6, 0.1, 0.3, 0.8, 0.55];          // how far each streaks with its speed, and how soon the air stops it
// a point drawn out along the way it is going across the screen, as a camera would see it (clods.js and wash.js)
export const STREAK = `vec2 streak(vec3 vel, float size, float much, out vec2 way) { vec2 w = (modelViewMatrix * vec4(vel, 0.0)).xyz.xy; float l = length(w); way = l > 0.05 ? w / l : vec2(1.0, 0.0); float st = 1.0 + min(1.4 + much * 3.0, much * l * 0.014 / max(0.02, size)); return vec2(st, size * st); }`;
// what each kind of ground is to a tyre this size (surface numbers as in drive.js)
const KIND = ['grass', 'dirt', 'mud', 'hard', 'hard', 'slop', 'dirt', 'grass', 'wet', 'gravel', 'gravel', 'dirt'];
const MUD = ['#3f2c1c', '#342417', '#4d3722', '#2b1e14'], DIRT = ['#7a5836', '#5f4329', '#8c6a44', '#523a24'], SOIL = ['#4a3520', '#5a4024', '#3c2b1a'], STONE = ['#978d7d', '#7d7568', '#aca18f', '#655d51'], SAND = ['#9d8c70', '#857459', '#b0a084'], WOOD = ['#b98f5c', '#9a7044', '#d0ab78', '#7b5732'], WALL = ['#e2dccf', '#cfc9bb', '#ece7dc'], CLAY = ['#8f4a39', '#7a3c2e', '#a3594a'], WATER = ['#dfe9ec', '#c6d6db', '#eef4f5'], SLOP = ['#6f5a41', '#584531', '#877153'];
const DUST = { dirt: ['#a58460', '#967552', '#b0906a'], gravel: ['#b7a88e', '#a8997f', '#c2b49b'], grass: ['#97835c', '#8a774f'], mud: ['#6b5138', '#5a432c'], debris: ['#ddd5c6', '#cdb9a6', '#d2c8b6'], hard: ['#d6d2cb', '#c4bfb7', '#e0dcd5'], slop: ['#a9987d', '#c0b399'], wet: ['#dbe6e8', '#eef4f4'], rain: ['#dfe7ec', '#cfdae1', '#eef3f6'], mire: ['#6b5138', '#77664a'], muck: ['#6b5138', '#5a432c'] };
// and the same ground once it has been rained on (weather.js): water off a road, mud off the grass and the dirt, and no dust anywhere
const WETTED = { grass: 'mire', dirt: 'muck', hard: 'rain', gravel: 'rain' }, damp = () => (SKY.wet > 0.1 ? clamp((SKY.wet - 0.1) / 0.28) : 0), soaked = (on) => (WETTED[on] && Math.random() < damp() * (on === 'gravel' ? 0.7 : 1) ? WETTED[on] : on);          // (wet gravel: mostly water, and still some stones)

export function buildClods(scene, { T, heightAt, phone }) {
  const N = phone ? 1300 : 3800, r0 = rng(88), F = () => new Float32Array(N), pos = new Float32Array(N * 3), v = new Float32Array(N * 3), col = new Float32Array(N * 4), inf = new Float32Array(N * 4), life = F(), full = F(), grow = F(), fall = F(), alpha = F(), turn = F(), kind = new Uint8Array(N);
  const sheet = canvasTex(1024, 1024, (g) => {
    const lump = (cx, cy, r, k, rough, sx = 1, tilt = 0) => { g.beginPath(); for (let i = 0; i < k; i++) { const a = i / k * TAU, q = r * (1 - rough * r0()), x = Math.cos(a) * q * sx, y = Math.sin(a) * q; g.lineTo(cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)); } g.closePath(); };
    const cell = (n, f) => { g.save(); g.translate((n % 4) * 256 + 128, (n >> 2) * 256 + 128); f(); g.restore(); }, grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`, in_ = (r) => { const a = r0() * TAU, d = Math.sqrt(r0()) * r; return [Math.cos(a) * d, Math.sin(a) * d]; };
    // dust: very many small soft lumps, thick in the middle, ragged at the edge. The shader eats it away from the thin parts in
    cell(PUFF, () => { for (let i = 0; i < 230; i++) { const a = r0() * TAU, d = r0() ** 0.75 * 88, r = 9 + r0() * 27 * (1 - d / 130), x = Math.cos(a) * d * (0.8 + 0.2 * Math.sin(a * 3 + 1)), y = Math.sin(a) * d * (0.82 + 0.18 * Math.cos(a * 4)), q = g.createRadialGradient(x, y, 0, x, y, r), w = 200 + r0() * 55; q.addColorStop(0, grey(w, 0.17)); q.addColorStop(1, grey(w, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } });
    // one grain or clod: crumbly, pitted, no outline
    cell(GRAIN, () => { g.fillStyle = grey(208); lump(0, 0, 96, 21, 0.38); g.fill(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 150; i++) { const [x, y] = in_(100); g.fillStyle = grey(r0() < 0.55 ? 90 + r0() * 60 : 225 + r0() * 30, 0.34); lump(x, y, 4 + r0() * 16, 7, 0.5); g.fill(); } g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 16; i++) { const a = r0() * TAU, d = 84 + r0() * 26; g.fillStyle = grey(150 + r0() * 80); lump(Math.cos(a) * d, Math.sin(a) * d, 2 + r0() * 6, 6, 0.4); g.fill(); } });
    // a spray of them: mostly specks, thicker in the middle
    const scatter = (n, big, light, f) => { for (let i = 0; i < n; i++) { const a = r0() * TAU, d = r0() ** 0.7 * 116; f(Math.cos(a) * d, Math.sin(a) * d, 1.3 + r0() ** 4 * big, light + r0() * (255 - light)); } };
    cell(SPRAY, () => { for (let i = 0; i < 40; i++) { const [x, y] = in_(84), r = 14 + r0() * 26, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, grey(225, 0.055)); q.addColorStop(1, grey(225, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } for (let i = 0; i < 430; i++) { const a = r0() * TAU, d = r0() ** 0.8 * 118, r = 0.7 + r0() ** 7 * 6.5; g.fillStyle = grey(165 + r0() * 90, 0.55 + r0() * 0.45); lump(Math.cos(a) * d, Math.sin(a) * d, r, 7, 0.45); g.fill(); } });
    cell(BLOB, () => { g.fillStyle = grey(205); lump(6, 0, 62, 24, 0.24, 1.45); g.fill(); for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(-60 - r0() * 48, rnd(30) * r0(), 4 + r0() * 13, 2 + r0() * 6, 0, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 60; i++) { const [x, y] = in_(92); g.fillStyle = grey(r0() < 0.6 ? 110 + r0() * 50 : 250, r0() < 0.6 ? 0.3 : 0.2); lump(x, y, 4 + r0() * 14, 7, 0.4, 1.6); g.fill(); } g.globalCompositeOperation = 'source-over'; });
    cell(GOBS, () => scatter(260, 6.5, 165, (x, y, r, w) => { g.fillStyle = grey(w); g.beginPath(); g.ellipse(x, y, r * (1.3 + r0() * 1.4), r * 0.8, rnd(0.35), 0, TAU); g.fill(); }));
    // turf keeps its own colours: a crumbling bit of soil, hair roots, short torn grass
    const blade = (x, y, l, a, w) => { g.strokeStyle = ['#5f7f33', '#4c6a26', '#738f45', '#8a8b50', '#3d561f'][(r0() * 5) | 0]; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6 + rnd(4), y + Math.sin(a) * l * 0.6, x + Math.cos(a + 0.3) * l, y + Math.sin(a + 0.3) * l); g.stroke(); };
    cell(TUFT, () => { for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(150,122,84,.7)'; g.lineWidth = 1.4; g.beginPath(); const x = rnd(52); g.moveTo(x, 30); g.quadraticCurveTo(x + rnd(16), 62, x + rnd(30), 66 + r0() * 34); g.stroke(); } for (let i = 0; i < 60; i++) { g.fillStyle = ['#4a3520', '#5a4024', '#3a2917', '#6a4e30'][i % 4]; lump(rnd(62) * Math.sqrt(r0()), 24 + rnd(28), 7 + r0() * 17, 8, 0.45); g.fill(); } for (let i = 0; i < 90; i++) blade(rnd(62), 4 + r0() * 14, 22 + r0() * 40, -Math.PI / 2 + rnd(0.7), 2 + r0() * 2); });
    cell(CUTS, () => { scatter(170, 6, 0, (x, y, r) => { g.fillStyle = ['#4a3520', '#5a4024', '#3a2917'][(r0() * 3) | 0]; lump(x, y, r, 7, 0.4); g.fill(); }); for (let i = 0; i < 46; i++) { const [x, y] = in_(98); blade(x, y, 9 + r0() * 17, r0() * TAU, 1.8 + r0() * 1.5); } });
    const splinter = (x, y, l, w, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-l, w * 0.2); g.lineTo(-l * 0.5, -w); g.lineTo(l * 0.7, -w * 0.7); g.lineTo(l, 0); g.lineTo(l * 0.55, w * 0.5); g.lineTo(l * 0.8, w); g.lineTo(-l * 0.6, w); g.closePath(); g.fill(); g.restore(); };
    cell(STICK, () => { g.fillStyle = grey(215); splinter(0, 0, 118, 9, 0); g.fillStyle = grey(120, 0.6); splinter(-6, 2, 84, 2, 0.01); g.fillStyle = grey(255, 0.6); splinter(10, -5, 70, 1.6, 0); });
    cell(CHIPS, () => { scatter(210, 5, 165, (x, y, r, w) => { g.fillStyle = grey(w); lump(x, y, r, 5, 0.4); g.fill(); }); for (let i = 0; i < 26; i++) { const [x, y] = in_(100); g.fillStyle = grey(160 + r0() * 95); splinter(x, y, 6 + r0() * 17, 1 + r0() * 1.8, r0() * TAU); } });
    cell(BOARD, () => { g.fillStyle = grey(236); g.beginPath(); for (const [x, y] of [[-92, -50], [-40, -78], [6, -66], [70, -56], [96, 10], [60, 34], [44, 76], [-20, 58], [-60, 66], [-98, 26]]) g.lineTo(x, y); g.closePath(); g.fill(); g.strokeStyle = 'rgba(140,120,92,.75)'; g.lineWidth = 5; g.stroke(); });
    cell(BRICK, () => { g.fillStyle = grey(215); lump(0, 0, 92, 9, 0.3, 1.15); g.fill(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 70; i++) { const [x, y] = in_(100); g.fillStyle = grey(r0() < 0.6 ? 130 : 255, 0.25); lump(x, y, 4 + r0() * 14, 6, 0.4); g.fill(); } g.globalCompositeOperation = 'source-over'; });
    cell(DROP, () => { const q = g.createRadialGradient(0, 0, 10, 0, 0, 84); q.addColorStop(0, '#fff'); q.addColorStop(0.55, 'rgba(235,235,235,.9)'); q.addColorStop(1, 'rgba(200,200,200,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 84, 0, TAU); g.fill(); });
    cell(DROPS, () => scatter(300, 2.6, 205, (x, y, r, w) => { g.fillStyle = grey(w, 0.45 + r0() * 0.4); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }));
    // a sheet of water, torn: threads of it along the way it flies, thick behind and coming apart into drops in front
    cell(SHEET, () => { const q = g.createRadialGradient(-20, 0, 4, -20, 0, 92); q.addColorStop(0, grey(236, 0.34)); q.addColorStop(1, grey(236, 0)); g.fillStyle = q; g.fillRect(-120, -100, 230, 200); g.lineCap = 'round'; for (let i = 0; i < 120; i++) { const y = rnd(84) * Math.sqrt(r0()), l = 14 + r0() * 62 * (1 - Math.abs(y) / 100), x = rnd(56) - 14; g.strokeStyle = grey(225 + r0() * 30, 0.1 + r0() * 0.34); g.lineWidth = 0.8 + r0() * r0() * 5; g.beginPath(); g.moveTo(x - l * 0.6, y); g.quadraticCurveTo(x, y + rnd(5), x + l * 0.6, y + rnd(8)); g.stroke(); } for (let i = 0; i < 70; i++) { g.fillStyle = grey(240, 0.4 + r0() * 0.5); g.beginPath(); g.arc(20 + r0() * 90, rnd(88) * r0(), 0.8 + r0() * r0() * 3.4, 0, TAU); g.fill(); } });
  });
  const g = new THREE.BufferGeometry(), attr = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }, aP = attr('position', pos, 3), aC = attr('aCol', col, 4), aI = attr('aInf', inf, 4), aV = attr('aVel', v, 3);           // aInf: size, turn, picture, how worn away (0..1)
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 500 }, uMax: { value: phone ? 190 : 420 }, uMap: { value: sheet }, uCam: { value: new THREE.Vector3() }, uLit: { value: 1 } },
    vertexShader: `attribute vec4 aCol; attribute vec4 aInf; attribute vec3 aVel; varying vec4 vC; varying vec2 vT, vW; varying vec3 vK; uniform float uScale, uMax; uniform vec3 uCam; ${STREAK}
      float lng(float k) { ${LONG.map((q, i) => q ? `if (k < ${i}.5 && k > ${i - 1}.5) return ${q.toFixed(2)};` : '').join(' ')} return 0.0; }
      void main() { vC = aCol; vT = vec2(sin(aInf.y), cos(aInf.y)); vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; float z = max(0.3, -m.z); vec2 st = streak(aVel - uCam, aInf.x, lng(aInf.z), vW); vK = vec3(aInf.z, aInf.w, st.x);
        float s = st.y * uScale / z; if (aInf.z > 0.5 && s < 1.6) { vC.a *= max(0.25, s / 1.6); s = 1.6; } gl_PointSize = min(uMax, s); if (aInf.z < 0.5) vC.a *= smoothstep(1.2, 5.0, -m.z); else vC.a *= smoothstep(0.5, 1.8, -m.z); if (aCol.a < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying vec4 vC; varying vec2 vT, vW; varying vec3 vK; uniform sampler2D uMap; uniform float uLit;
      void main() { vec2 p = gl_PointCoord - 0.5; p.y = -p.y; float up = p.y; p = vec2(dot(p, vW), dot(p, vec2(-vW.y, vW.x)) * vK.z); if (vK.z < 1.02) p = vec2(p.x * vW.x - p.y * vW.y, p.x * vW.y + p.y * vW.x); if ((vK.x < 2.5 || vK.x > 4.5) && vK.x < 12.5) p = vec2(p.x * vT.y - p.y * vT.x, p.x * vT.x + p.y * vT.y); if (max(abs(p.x), abs(p.y)) > 0.48) discard; p += 0.5; p.y = 1.0 - p.y;
        float k = floor(vK.x + 0.5); vec4 t = texture2D(uMap, vec2((mod(k, 4.0) + p.x) / 4.0, 1.0 - (floor(k / 4.0) + p.y) / 4.0)); float a, sh;
        if (k < 0.5) { a = smoothstep(vK.y * 0.75, vK.y * 0.75 + 0.55, t.a) * vC.a; sh = 0.94 + up * 0.36; } else { a = t.a * vC.a; sh = 0.98 + up * 0.4; } if (a < 0.015) discard; gl_FragColor = vec4(t.rgb * vC.rgb * sh * uLit, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  sheet.generateMipmaps = true; sheet.minFilter = THREE.LinearMipmapLinearFilter;
  const points = new THREE.Points(g, mat); points.frustumCulled = false; points.renderOrder = 5; scene.add(points);
  const was = new THREE.Vector3(), now = new THREE.Vector3(), tmp = new THREE.Vector3(); let head = 0, alive = 0, frame = 0; const c = new THREE.Color();
  const crowd = () => alive / N;
  function emit(k, x, y, z, vx, vy, vz, color, s, secs, a = 1, f = 9.8, gr = 0) {
    if (crowd() > 0.86 && Math.random() < (crowd() - 0.86) * 7) return; const i = head, o = i * 3, j = i * 4; head = (head + 1) % N; if (life[i] <= 0) alive++;
    pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; v[o] = vx; v[o + 1] = vy; v[o + 2] = vz; c.set(color); col[i * 4] = c.r; col[i * 4 + 1] = c.g; col[i * 4 + 2] = c.b; col[i * 4 + 3] = 0; alpha[i] = a; inf[j] = s; inf[j + 1] = Math.random() * TAU; inf[j + 2] = kind[i] = k; inf[j + 3] = 0; turn[i] = k === PUFF ? rnd(0.5) : k === SPRAY || k === DROPS || k === CHIPS || k === CUTS ? rnd(1.2) : rnd(8); life[i] = full[i] = secs; grow[i] = gr; fall[i] = f;
  }
  // one bit of whatever the ground is, thrown at (vx, vy, vz). fine() is nearly always tiny; now and then there is a real one
  const fine = (lo, hi, k = 4) => lo + Math.random() ** k * (hi - lo);
  function lump(on, x, y, z, vx, vy, vz, big = 1) {
    const q = Math.random(), spray = (k, cols, s, secs = 0.9, a = 0.95) => emit(k, x, y, z, vx * 0.95, vy * 0.95, vz * 0.95, cols ? pick(cols) : '#ffffff', s * (0.75 + Math.random() * 0.6) * big, secs + Math.random() * 0.4, a, 9.8, 0.55 + Math.random() * 0.5), one = (k, cols, s, secs = 1.6) => emit(k, x, y, z, vx + rnd(0.5), vy, vz + rnd(0.5), cols ? pick(cols) : '#ffffff', s * big, secs);
    if (on === 'mud') q < 0.5 ? spray(GOBS, MUD, 0.55, 1.1) : q < 0.8 ? one(BLOB, MUD, fine(0.02, 0.17, 5), 2.4) : one(DROP, MUD, fine(0.012, 0.05), 1.5);
    else if (on === 'grass') q < 0.36 ? spray(CUTS, null, 0.5) : q < 0.62 ? spray(SPRAY, SOIL, 0.45) : q < 0.9 ? one(GRAIN, SOIL, fine(0.015, 0.11, 5)) : one(TUFT, null, fine(0.09, 0.3, 2.4), 2);
    else if (on === 'gravel') q < 0.48 ? spray(SPRAY, q < 0.2 ? STONE : SAND, 0.5) : one(GRAIN, q < 0.7 ? STONE : SAND, fine(0.014, 0.1, 6));
    else if (on === 'debris') q < 0.42 ? spray(CHIPS, q < 0.24 ? WOOD : q < 0.36 ? WALL : CLAY, 0.55) : q < 0.72 ? one(STICK, WOOD, fine(0.07, 0.5, 2.6), 1.9) : q < 0.86 ? one(BOARD, WALL, fine(0.05, 0.22, 2.6), 1.9) : one(BRICK, CLAY, fine(0.03, 0.14, 2.4), 1.8);
    else if (on === 'slop') q < 0.6 ? spray(DROPS, SLOP, 0.6, 0.8, 0.75) : q < 0.9 ? one(DROP, SLOP, fine(0.01, 0.045, 5), 1.2) : one(BLOB, MUD, fine(0.02, 0.09), 1.6);
    else if (on === 'rain') q < 0.78 ? spray(DROPS, WATER, 0.62, 0.7, 0.62) : one(DROP, WATER, fine(0.01, 0.045, 5), 1);
    else if (on === 'muck') q < 0.4 ? spray(GOBS, MUD, 0.44, 0.9) : q < 0.7 ? spray(DROPS, SLOP, 0.46, 0.8, 0.7) : q < 0.9 ? one(BLOB, MUD, fine(0.02, 0.14, 5), 2) : one(DROP, MUD, fine(0.012, 0.05), 1.3);
    else if (on === 'mire') q < 0.26 ? spray(GOBS, MUD, 0.4, 0.9) : q < 0.5 ? spray(CUTS, null, 0.4) : q < 0.82 ? spray(DROPS, SLOP, 0.5, 0.8, 0.7) : q < 0.95 ? one(BLOB, MUD, fine(0.02, 0.13, 5), 2) : one(TUFT, null, fine(0.09, 0.26, 2.4), 2);
    else if (on === 'wet') q < 0.7 ? spray(DROPS, WATER, 0.55, 0.75, 0.6) : one(DROP, WATER, fine(0.01, 0.04, 5), 1.1);
    else q < 0.46 ? spray(SPRAY, DIRT, 0.52) : one(GRAIN, DIRT, fine(0.015, 0.16, 6));
  }
  const cloud = (on, x, y, z, vx, vy, vz, s, a = 0.5) => { if (WETTED[on] && Math.random() < damp()) return; const moist = on === 'mud' || on === 'slop' || on === 'wet' || on === 'rain' || on === 'mire' || on === 'muck'; emit(PUFF, x, y, z, vx, vy, vz, pick(DUST[on] || DUST.dirt), s * (0.8 + Math.random() * 0.5), (moist ? 0.7 : 1.7) + Math.random() * (moist ? 0.4 : 1.6), a, moist ? 2 : 0.25, moist ? 1.5 : 1.7 + Math.random() * 0.9); };

  // the splats: flat pictures lying on the ground, the oldest reused first
  let sn = 0; const sp_ = new Float32Array(SPLATS * 12), sa_ = new Float32Array(SPLATS * 16), sg = new THREE.BufferGeometry(), sP = new THREE.BufferAttribute(sp_, 3), sA = new THREE.BufferAttribute(sa_, 4);
  { const uv = [], ix = []; for (let i = 0; i < SPLATS; i++) { uv.push(0, 0, 1, 0, 0, 1, 1, 1); ix.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); for (let j = 0; j < 4; j++) sa_.set([0.055, 0.03, 0.016, 0], (i * 4 + j) * 4); } sg.setAttribute('position', sP); sg.setAttribute('color', sA); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(ix);
    const m = canvasTex(128, 128, (q) => { q.fillStyle = '#fff'; q.translate(64, 64); q.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, l = 24 + (i % 2 ? r0() * 9 : r0() * r0() * 34); q.lineTo(Math.cos(a) * l, Math.sin(a) * l); } q.closePath(); q.fill(); for (let i = 0; i < 11; i++) { const a = r0() * TAU, l = 38 + r0() * 22; q.beginPath(); q.arc(Math.cos(a) * l, Math.sin(a) * l, 1.5 + r0() * 4, 0, TAU); q.fill(); } });
    const mesh = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: m, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh); }
  let owing = 0; const owed = new Float32Array(16), RATE = { mud: [27, 6, 0.9, 0.1], dirt: [27, 2.4, 4.2, 1.1], grass: [25, 2, 1.3, 0.15], gravel: [25, 2.6, 4.2, 1.1], debris: [13, 3.2, 2.2, 0.5], hard: [0, 0, 3.4, 0], slop: [15, 6, 1.4, 0.4], wet: [13, 6, 1.4, 0.4], rain: [8, 5, 1.2, 0.75], mire: [11, 3.2, 0.4, 0.05], muck: [14, 3.6, 0.5, 0.05] };          // lumps and clouds a second, for each m/s it slips and each m/s it rolls
  return {
    get alive() { return alive; }, N, kindOf: (q) => (q.on ? 'debris' : soaked(KIND[q.surf])),
    // one tyre at work. q = the wheel (truckdrive.js), d = its truck, share = how much of a tyre's worth (front ones do less)
    wheel(k, q, d, share, boost, dt) {
      const on = q.on ? 'debris' : soaked(KIND[q.surf]), amt = rideOf(d).dirt; if (amt <= 0) return 0; const sf = Math.sin(d.yaw), cf = Math.cos(d.yaw);
      const slip = Math.max(0, Math.abs(q.spin - d.vf) - 0.5), side = Math.abs(d.vl), dig = d.gas > 0.4 ? Math.max(0, d.longAcc) * 0.32 : 0, work = Math.min(15, slip * 1.15 + side * 0.9 + dig + boost * 3.2 * d.gas), [la, lb, pa, pb] = RATE[on];
      owed[k] = Math.min(24, owed[k] + (work * la + Math.max(0, d.speed - 1.5) * lb) * share * amt * dt); owed[k + 8] = Math.min(4, owed[k + 8] + ((on === 'hard' ? Math.max(0, work - 3.5) : work) * pa + Math.max(0, d.speed - 3) * pb) * share * amt * dt);
      const y = q.g - R, back = q.spin < -0.5 ? -1 : 1, sl = d.vl;
      for (; owed[k] >= 1; owed[k]--) {                                   // off the back of the tyre, along the way its tread is going: low and hard, or carried up and thrown high
        const w = rnd(0.36), th = 0.35 + Math.random() * 0.85, V = (1.6 + (work * 0.62 + d.speed * 0.26) * (0.45 + Math.random() * 0.75)) * (on === 'mud' ? 1.08 : 1), hz = V * Math.cos(th), up = 1.2 + V * Math.sin(th);
        lump(on, q.x - sf * 0.55 * back + cf * w, y + 0.12 + Math.random() * 0.25, q.z - cf * 0.55 * back - sf * w, d.vx * 0.3 - sf * hz * back + cf * (sl * 0.5 + rnd(0.9)), Math.min(11, up), d.vz * 0.3 - cf * hz * back - sf * (sl * 0.5 + rnd(0.9)));
      }
      for (; owed[k + 8] >= 1; owed[k + 8]--) { const V = 1 + work * 0.3; cloud(on, q.x - sf * 0.6 * back, y + 0.35, q.z - cf * 0.6 * back, d.vx * 0.3 - sf * V * back + rnd(0.8), 0.7 + Math.random() * (0.8 + work * 0.13), d.vz * 0.3 - cf * V * back + rnd(0.8), 1.1 + Math.min(1.5, work * 0.12) + (on === 'rain' ? d.speed * 0.045 : 0), on === 'rain' ? 0.16 + Math.min(0.2, d.speed * 0.011) : on === 'hard' ? 0.34 : on === 'grass' ? 0.32 : on === 'mud' || on === 'mire' || on === 'muck' ? 0.3 : on === 'wet' || on === 'slop' ? 0.24 : 0.5); }
      return work;
    },
    // a landing: everything under it goes outwards in a ring
    ring(x, y, z, on, power, vx, vz) {
      const amt = T.truck.dirt, p = clamp(power / 9, 0.15, 1.3), n = Math.round((on === 'hard' ? 0 : 34 + 100 * p) * amt * (phone ? 0.5 : 1)), m = Math.round((12 + 18 * p) * Math.min(1.4, amt) * (phone ? 0.6 : 1));
      for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(0.2), q = (2.6 + 5.5 * p) * (0.55 + Math.random() * 0.6), ca = Math.cos(a), sa = Math.sin(a); lump(on, x + ca * 1.7, y + 0.15, z + sa * 1.9, vx * 0.35 + ca * q * (0.6 + Math.random() * 0.7), 1.2 + Math.random() * (2.2 + 4.2 * p), vz * 0.35 + sa * q, 1.1); }
      for (let i = 0; i < m; i++) { const a = i / m * TAU, q = 3.2 + 5 * p, ca = Math.cos(a), sa = Math.sin(a); cloud(on, x + ca * 1.8, y + 0.35, z + sa * 2, vx * 0.3 + ca * q, 0.5 + Math.random() * 0.7, vz * 0.3 + sa * q, 1.3 + 0.9 * p, 0.5); }
    },
    // rubber on something hard: thick, white, and in no hurry
    smoke(x, y, z, vx, vz, s = 1, a = 0.42) { if (Math.random() < damp() * 0.8) return; emit(PUFF, x + rnd(0.3), y + 0.2, z + rnd(0.3), vx + rnd(0.9), 0.5 + Math.random() * 1.1, vz + rnd(0.9), pick(['#e8e6e2', '#d9d6d1', '#f2f1ee']), (0.9 + Math.random() * 0.6) * s, 1.8 + Math.random() * 1.5, a, -0.12, 1.5 + Math.random() * 0.9); },
    burst(on, x, y, z, vx, vz, n, up = 4, big = 1) { for (let i = 0; i < n; i++) { lump(on, x + rnd(0.7), y + Math.random() * 0.4, z + rnd(0.7), vx + rnd(2.6), 1 + Math.random() * up, vz + rnd(2.6), big); if (i % 5 === 0) cloud(on, x + rnd(0.6), y + 0.3, z + rnd(0.6), vx * 0.5 + rnd(1.4), 0.9, vz * 0.5 + rnd(1.4), 1.1 * big, 0.45); } },
    // water run off something being washed: k = how dirty it is (0..1)
    rinse(x, y, z, vx, vy, vz, k) { const muddy = Math.random() < k, many = Math.random() < 0.6; emit(many ? DROPS : DROP, x, y, z, vx, vy, vz, pick(muddy ? SLOP : WATER), many ? 0.4 : 0.015 + Math.random() * 0.025, 0.7, 0.7, 9.8, many ? 0.4 : 0); if (Math.random() < 0.16) emit(PUFF, x, y, z, vx * 0.4, 0.5, vz * 0.4, pick(DUST.wet), 0.7, 0.8, 0.2, 0.4, 1.3); },
    // a truck going into water: a sheet out to each side, spray over the nose. clear = the creek
    splash(x, y, z, vx, vz, power, clear) { const sp = Math.hypot(vx, vz) || 1, f = vx / sp, g_ = vz / sp, on = clear ? 'wet' : 'slop', n = Math.round((70 + power * 16) * (phone ? 0.5 : 1)); for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, r = Math.random(), out = (1 + r * 4.4) * Math.min(1.4, power / 7), up = (1.5 + (1 - r * 0.5) * Math.random() * 5) * Math.min(1.25, power / 8); lump(on, x + f * rnd(0.9) - g_ * side * 1.2, y, z + g_ * rnd(0.9) + f * side * 1.2, vx * 0.5 - g_ * side * out + rnd(0.5), up, vz * 0.5 + f * side * out + rnd(0.5)); if (i % 9 === 0) cloud(on, x - g_ * side * 1.4, y + 0.5, z + f * side * 1.4, vx * 0.4 - g_ * side * out * 0.6, 1.4, vz * 0.4 + f * side * out * 0.6, 0.9, 0.3); } },
    // a puddle, hit hard (weatherview.js): two sheets of it, up and over, for as long as the truck is going through. k = how hard
    wall(x, y, z, vx, vz, k, dt) { const sp = Math.hypot(vx, vz) || 1, f = vx / sp, g_ = vz / sp, all = owing + (phone ? 190 : 430) * Math.min(1.2, 0.35 + k) * dt, n = all | 0; owing = all - n; for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, r = Math.random(), out = (2.2 + r * 7.5) * (0.45 + 0.65 * k), up = (2.6 + Math.random() * 7.4 * (1 - r * 0.35)) * (0.4 + 0.7 * k), q = Math.random(), many = q < 0.86; emit(q < 0.62 ? SHEET : many ? DROPS : DROP, x + f * rnd(1.3) - g_ * side * 1.25, y, z + g_ * rnd(1.3) + f * side * 1.25, vx * 0.42 - g_ * side * out + rnd(0.6), up, vz * 0.42 + f * side * out + rnd(0.6), pick(WATER), many ? 0.95 + Math.random() * 0.9 : 0.02 + Math.random() * 0.045, 1.05 + Math.random() * 0.5, q < 0.62 ? 0.78 : 0.6, 9.8, many ? 1.3 : 0); if (i % 4 === 0) emit(PUFF, x - g_ * side * 1.5, y + 0.6, z + f * side * 1.5, vx * 0.4 - g_ * side * out * 0.7, up * 0.55, vz * 0.4 + f * side * out * 0.7, pick(DUST.rain), 1.3 + k, 0.9 + Math.random() * 0.5, 0.42, 3.5, 2.6); } },
    lit(v) { mat.uniforms.uLit.value = v; },
    update(dt, cam) {
      if (cam) { const u = mat.uniforms.uCam.value; now.copy(cam.position); u.lerp(tmp.subVectors(now, was).divideScalar(Math.max(1e-3, dt)), 0.4); if (u.length() > 45) u.set(0, 0, 0); was.copy(now); }
      const hurry = 1 + 3.4 * clamp((crowd() - 0.5) / 0.45), drag = DRAG.map((q) => Math.exp(-q * dt)); alive = 0; frame++;
      for (let i = 0; i < N; i++) {
        const j = i * 4; if (life[i] <= 0) { if (inf[j]) { inf[j] = 0; col[j + 3] = 0; } continue; }
        alive++; life[i] -= dt * hurry; const o = i * 3, kd = kind[i], p = kd === PUFF, dr = drag[kd]; v[o + 1] -= fall[i] * dt; if (p) v[o] = (v[o] - 0.5) * dr + 0.5; else v[o] *= dr; v[o + 2] *= dr; if (p) v[o + 1] *= dr;           // (dust slows down, and drifts off on a bit of wind)
        pos[o] += v[o] * dt; pos[o + 1] += v[o + 1] * dt; pos[o + 2] += v[o + 2] * dt; inf[j] += grow[i] * dt; inf[j + 1] += turn[i] * dt;
        if (!p && fall[i] && v[o + 1] < 0 && (i + frame) % 3 === 0) { const h = heightAt(pos[o], pos[o + 2]) + (grow[i] ? 0.02 : inf[j] * 0.3); if (pos[o + 1] < h && pos[o + 1] > h - 1.6) { pos[o + 1] = h;
          if (grow[i]) { fall[i] = 0; v[o] *= 0.3; v[o + 2] *= 0.3; v[o + 1] = 0; life[i] = Math.min(life[i], 0.12); full[i] = Math.max(full[i], 0.5); }                                        // (a spray is just gone when it lands)
          else if (kd === BLOB) { if (inf[j] > 0.07) splat(pos[o], pos[o + 2], inf[j] * (0.9 + Math.random() * 0.8)); life[i] = 0; } else if (kd === DROP) life[i] = 0;
          else if (v[o + 1] < -2.6 && kd !== TUFT) { v[o + 1] *= -0.24 * Math.random(); v[o] *= 0.45; v[o + 2] *= 0.45; turn[i] *= 0.5; } else { v[o] = v[o + 1] = v[o + 2] = fall[i] = turn[i] = 0; life[i] = Math.min(life[i], 0.9); full[i] = Math.max(full[i], 0.9); } } }
        const k = Math.max(0, life[i] / full[i]); inf[j + 3] = 1 - k; col[j + 3] = alpha[i] * (p ? Math.min(1, k * 1.6) * Math.min(1, (1 - k) * 11) : Math.min(1, k * 5));
      }
      points.visible = alive > 0; if (alive) aP.needsUpdate = aC.needsUpdate = aI.needsUpdate = aV.needsUpdate = true;
    },
    setScale(px) { mat.uniforms.uScale.value = px; }, clear() { life.fill(0); alive = 0; sa_.fill(0); sA.needsUpdate = true; },
  };

  function splat(x, z, r) {                                                // where the mud came down
    const i = sn; sn = (sn + 1) % SPLATS; const a = Math.random() * TAU, ca = Math.cos(a) * r, sa = Math.sin(a) * r; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([p, q], j) => { const o = (i * 4 + j) * 3, px = x + p * ca - q * sa, pz = z + p * sa + q * ca; sp_[o] = px; sp_[o + 1] = heightAt(px, pz) + 0.03; sp_[o + 2] = pz; sa_[(i * 4 + j) * 4 + 3] = 0.9; }); sP.needsUpdate = sA.needsUpdate = true;
  }
}
