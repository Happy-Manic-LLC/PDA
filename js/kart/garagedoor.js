// Go-kart test: HOME's garage door in I MUST MONSTER TRUCK!, from the day after you drove through it. Somebody put it back together: the same
// five sections, the dents hammered out, two panels off some other door, a sheet of plywood, duct tape, new bolts. It sees a truck coming and rolls
// up by itself, along tracks under the ceiling, and it comes down again when you have gone. It never comes down on anything.
// Go at it faster than it can open and it is a hole again. It is mended while you are out, for $10, and each time there is one more patch on it, up to six.
// (The building is garage.js, what goes on inside it garagelife.js, the first time through the door truckopen.js. The numbers in T.door: tune.js.)
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';
import { G, room } from './garageplan.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, rnd = (k = 1) => (R() * 2 - 1) * k;
const N = 5, W = G.DW - 0.04, H = G.DH, SH = H / N, X = G.DX, Z = G.z1 - 0.14, RAD = 0.46, FAR = H + 0.38, BAD = 2, WAIT = 3, COST = 10;          // (FAR = how far the bottom of it goes along the track. BAD = the section that sticks)
export const PATCHES = 6;
const WHITE = '#eeebe0', INSET = '#dcd8cb', SEAM = '#b3aea0', GLASS = '#33424f', MINT = '#6f9482', RUST = '#8f4430', TAPE = '#aeb4b6', TAPE2 = '#c3c8ca', PLY = '#c09a63', PLY2 = '#a9834f', BOLT = '#e3e6e8', BACK = '#a7afb2', STILE = '#868f93', RUBBER = '#22201e';

// along the track: straight up, round the bend, and back under the ceiling. s = how far; into o: y, z
function path(s, o) { const q = s - H; if (q <= 0) { o.y = s; o.z = Z; return o; } const a = q / RAD; if (a < Math.PI / 2) { o.y = H + RAD * Math.sin(a); o.z = Z - RAD * (1 - Math.cos(a)); return o; } const l = q - RAD * Math.PI / 2; o.y = H + RAD + l * 0.03; o.z = Z - RAD - l; return o; }
// how far up it is, a share q of the way through the movement: a jerk, a drop back, off it goes, it sticks at the bad panel, and the rest all at once
const STEPS = [[0, 0], [0.05, 0.042], [0.1, 0.03], [0.17, 0.085], [0.5, 0.46], [0.55, 0.49], [0.64, 0.497], [0.69, 0.56], [0.9, 0.94], [1, 1]];
const along = (q) => { if (q <= 0) return 0; for (let i = 1; i < STEPS.length; i++) if (q <= STEPS[i][0]) { const [a, u] = STEPS[i - 1], [b, v] = STEPS[i]; return u + (v - u) * (q - a) / (b - a); } return 1; };

// ---------------------------------------------------------------- what it is made of, a section at a time: [where across, what to add]. So it can come apart in the same bits it is made of
function section(k, n) {
  const L = [], put = (x, fn) => L.push([x, fn]), w = W / 6, seed = (i) => Math.abs(Math.sin(i * 127.1 + k * 311.7) * 43758.5) % 1;
  // a hammered surface: nearly flat
  const beaten = (w1, h1, amp, s) => { const g = new THREE.PlaneGeometry(w1, h1, 5, 4), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), edge = Math.min(1, (w1 / 2 - Math.abs(x)) * 9) * Math.min(1, (h1 / 2 - Math.abs(y)) * 9); a.setZ(i, edge * amp * (Math.sin(x * 9.1 + s * 40) * Math.cos(y * 7.7 + s * 17) + 0.6 * Math.sin(x * 17 + y * 13 + s * 9))); } const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
  const odd = (i) => (k === 1 && i < 2 ? MINT : k === 3 && i === 4 ? RUST : n >= 1 && k === 0 && (i === 3 || i === 4) ? '#c79a2e' : null);
  for (let i = 0; i < 6; i++) put((i - 2.5) * w, (P) => {
    const x = (i - 2.5) * w, c = odd(i), hit = Math.exp(-(((i - 2.5) / 1.6) ** 2)) * Math.exp(-(((k - 1.2) / 1.5) ** 2)), base = new THREE.Color(c || WHITE).offsetHSL(0, 0, (seed(i) - 0.5) * 0.035 - hit * 0.02);
    P.box(w, SH - 0.035, 0.05, base, [x, 0, 0]); P.box(w, 0.035, 0.035, c ? '#5d6a62' : SEAM, [x, SH / 2 - 0.012, 0]);
    const glass = k === 3 && !c; P.add(beaten(w - 0.18, SH - 0.32, glass ? 0 : 0.006 + 0.019 * hit, seed(i)), glass ? (i === 1 ? '#3d4c52' : GLASS) : c ? new THREE.Color(c).offsetHSL(0, 0, -0.035) : INSET, [x, 0, 0.032]);
    if (glass) { P.box(0.05, SH - 0.32, 0.02, SEAM, [x, 0, 0.04]); if (i === 2) P.box(0.03, 0.62, 0.012, TAPE2, [x + 0.19, 0.02, 0.05, 0, 0, 0.7]).box(0.03, 0.4, 0.012, TAPE2, [x + 0.25, -0.1, 0.051, 0, 0, -0.5]); }
    // what the hammer left: the odd bruise
    if (!glass && hit > 0.35) for (let q = 0; q < 2; q++) { const r = 0.05 + 0.07 * seed(i * 7 + q), u = x + (seed(i + q * 3) - 0.5) * 0.55, v = (seed(i * 3 + q) - 0.5) * 0.6; P.add(new THREE.CircleGeometry(r, 9), '#bdb8aa', [u, v, 0.05]).add(new THREE.CircleGeometry(r * 0.62, 8), '#cbc6b8', [u + r * 0.2, v + r * 0.22, 0.052]); }
    // from inside: bare steel, a stile, the hinges. New bolts in all of them, in front as well
    P.box(w - 0.01, SH - 0.05, 0.012, c ? new THREE.Color(c).lerp(new THREE.Color(BACK), 0.45) : BACK, [x, 0, -0.03]); if (i) { P.box(0.11, SH - 0.05, 0.04, STILE, [x - w / 2, 0, -0.05]); P.box(0.16, 0.2, 0.03, BOLT, [x - w / 2, SH / 2 - 0.12, -0.075]); for (const y of [-1, 1]) P.cyl(0.024, 0.024, 0.03, BOLT, [x - w / 2, y * (SH / 2 - 0.1), 0.035, Math.PI / 2, 0, 0], 6); }
  });
  for (const s of [-1, 1]) put(s * 2.5 * w, (P) => { P.box(0.1, SH - 0.05, 0.06, STILE, [s * (W / 2 - 0.06), 0, -0.05]); P.cyl(0.045, 0.045, 0.14, '#55595c', [s * (W / 2 + 0.03), SH / 2 - 0.05, -0.05, 0, 0, Math.PI / 2], 8); });
  const screws = (P, x, y, w1, h1, a = 0, z = 0.1) => { for (const u of [-1, 0, 1]) for (const v of [-1, 1]) { const p = u * (w1 / 2 - 0.07), q = v * (h1 / 2 - 0.07); P.cyl(0.02, 0.02, 0.02, '#4b4337', [x + p * Math.cos(a) - q * Math.sin(a), y + p * Math.sin(a) + q * Math.cos(a), z, Math.PI / 2, 0, 0], 6); } };
  const tape = (x, y, l, a, c = TAPE, z = 0.056) => put(x, (P) => { P.box(l, 0.165, 0.008, c, [x, y, z, 0, 0, a]); for (const q of [-0.045, 0.03]) P.box(l - 0.03, 0.01, 0.009, '#989ea1', [x - q * Math.sin(a), y + q * Math.cos(a), z + 0.001, 0, 0, a]); });
  // the sheet of plywood, screwed on over the worst of it, and not quite level
  if (k === 2) put(0.55, (P) => { const a = -0.028; P.box(2.15, 1.0, 0.035, PLY, [0.55, 0, 0.066, 0, 0, a]); for (const [y, h1] of [[0.34, 0.03], [0.16, 0.05], [-0.09, 0.025], [-0.3, 0.045]]) P.box(2.13, h1, 0.004, PLY2, [0.55, y, 0.085, 0, 0, a + (y > 0 ? 0.006 : -0.008)]); P.add(new THREE.CircleGeometry(0.055, 9), '#7d5c34', [0.1, 0.22, 0.088]).add(new THREE.CircleGeometry(0.04, 8), '#7d5c34', [1.2, -0.2, 0.088]); screws(P, 0.55, 0, 2.15, 1.0, a, 0.09); });
  if (k === 1) { tape(0.25, 0.12, 1.5, 0.32); tape(1.9, -0.18, 0.95, -0.55, TAPE2); } if (k === 2) tape(-1.55, 0.2, 1.1, 0.14, TAPE2); if (k === 0) tape(-0.7, 0.05, 0.8, 1.1); if (k === 4) tape(-1.4, -0.25, 1.25, -0.08);
  if (k === 0) put(0, (P) => P.box(W, 0.07, 0.085, RUBBER, [0, -SH / 2 + 0.01, 0]));
  // ---- and what has been added since, one thing each time it has been mended
  // (1 is the yellow panel, above.) 2: more tape
  if (n >= 2) { if (k === 2) { tape(-2.05, 0, 1.35, 0.72, TAPE2, 0.06); tape(-2.05, 0, 1.35, -0.72, TAPE, 0.064); } if (k === 1) tape(-0.9, -0.3, 1.5, -0.05, TAPE2, 0.06); if (k === 3) { tape(0.0, 0.1, 1.5, 0.5, TAPE, 0.062); tape(2.55, -0.1, 0.75, -0.9, TAPE2, 0.06); } if (k === 4) { tape(1.6, 0.1, 1.7, 0.1, TAPE2, 0.06); tape(0.6, -0.2, 0.7, 1.2, TAPE, 0.062); } if (k === 0) tape(2.4, 0.15, 1.0, 0.35, TAPE2, 0.06); }
  // 3: a road sign. There is a bend coming
  if (n >= 3 && k === 1) put(1.5, (P) => { const x = 1.5, a = Math.PI / 4 + 0.07; P.box(0.79, 0.79, 0.02, '#26231c', [x, 0, 0.082, 0, 0, a]).box(0.74, 0.74, 0.022, '#f0b51f', [x, 0, 0.084, 0, 0, a]); for (const [u, v, w1, h1] of [[-0.1, -0.15, 0.1, 0.34], [0.02, 0.04, 0.3, 0.1]]) P.box(w1, h1, 0.006, '#26231c', [x + u, v, 0.098, 0, 0, 0.07]); P.add(new THREE.CircleGeometry(0.15, 3), '#26231c', [x + 0.22, 0.055, 0.101, 0, 0, 0.07]); for (const v of [-0.4, 0.4]) P.cyl(0.025, 0.025, 0.02, BOLT, [x - v * 0.07, v, 0.1, Math.PI / 2, 0, 0], 6); });
  // 4: a baking tray, and what was baked on it
  if (n >= 4 && k === 2) put(-1.95, (P) => { const x = -1.95, y = -0.03, a = 0.11, c = '#595d61'; P.box(1.16, 0.78, 0.02, '#6c7175', [x, y, 0.075, 0, 0, a]); for (const [u, v, w1, h1] of [[0, 0.38, 1.18, 0.035], [0, -0.38, 1.18, 0.035], [0.575, 0, 0.035, 0.78], [-0.575, 0, 0.035, 0.78]]) P.box(w1, h1, 0.06, c, [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a), 0.095, 0, 0, a]); for (const [u, v, r] of [[-0.3, 0.14, 0.09], [0.02, 0.15, 0.085], [0.33, 0.17, 0.09], [-0.28, -0.15, 0.085], [0.05, -0.14, 0.09]]) P.add(new THREE.CircleGeometry(r, 10), '#3b2c22', [x + u, y + v, 0.088]); screws(P, x, y, 1.16, 0.78, a, 0.095); });
  // 5: most of the bottom half of a car door
  if (n >= 5 && k === 0) put(-2.0, (P) => { const x = -2.0, y = -0.02, c = '#3f6a93'; P.box(1.5, 0.82, 0.06, c, [x, y, 0.09, 0, 0, -0.05]).box(1.46, 0.07, 0.03, '#d9dcdd', [x, y + 0.02, 0.13, 0, 0, -0.05]).box(1.5, 0.1, 0.05, '#2f5274', [x, y + 0.4, 0.1, 0, 0, -0.05]).box(0.26, 0.07, 0.05, '#e6e9ea', [x + 0.5, y + 0.23, 0.14, 0, 0, -0.05]).box(0.1, 0.3, 0.05, '#2a2c2f', [x - 0.68, y + 0.55, 0.09, 0, 0, 0.35]); for (const [u, v, r] of [[-0.55, -0.3, 0.1], [0.2, -0.34, 0.07], [0.62, -0.28, 0.09]]) P.add(new THREE.CircleGeometry(r, 8), '#8a4b2c', [x + u, y + v, 0.123]); screws(P, x, y, 1.5, 0.82, -0.05, 0.125); });
  // 6: a piece of somebody's roof over the glass, and a hubcap, because there was one
  if (n >= 6 && k === 3) put(-1.5, (P) => { const x = -1.5, a = 0.05; for (let i = 0; i < 9; i++) P.box(0.1, 0.92, 0.03 + (i % 2) * 0.03, i % 2 ? '#8d3b2b' : '#7a3022', [x + (i - 4) * 0.19, (i - 4) * 0.19 * a, 0.08, 0, 0, a]).box(0.1, 0.9, 0.02, '#6a2a1e', [x + (i - 4) * 0.19 + 0.095, (i - 4) * 0.19 * a, 0.072, 0, 0, a]); screws(P, x, 0, 1.7, 0.9, a, 0.11); });
  if (n >= 6 && k === 4) put(2.1, (P) => P.cyl(0.36, 0.4, 0.07, '#c9ced1', [2.1, 0, 0.085, Math.PI / 2, 0, 0], 20).cyl(0.14, 0.16, 0.05, '#eceff0', [2.1, 0, 0.14, Math.PI / 2, 0, 0], 14).cyl(0.045, 0.045, 0.04, '#3a3d40', [2.35, 0.1, 0.12, Math.PI / 2, 0, 0], 8));
  return L;
}

export function buildDoor(scene, { T, d, o, houses, fx, sound, phone, view, both, on }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), root = new THREE.Group(), leaf = new THREE.Group(); root.visible = false; root.add(leaf); scene.add(root);
  // st: none = this is not that door (yet); whole = it is there; hole = it was. q = how far through the movement, dir = which way, hold = how long until it thinks you have gone
  const s = { st: 'none', q: 0, u: 0, dir: 0, hold: 0, n: -1, away: 0, lit: 1, bump: 0, knock: 0, shut: false, stay: false, stuck: false, landed: true, t: 0, owe: '', tell: 0, wait: 0, looks: false, blocked: '' }, A = { y: 0, z: 0 }, B = { y: 0, z: 0 };
  const save = () => (on.save().door ||= { n: 0, broken: 0, was: 0 }), E = new THREE.Matrix4();
  // ---- the five sections
  const secs = Array.from({ length: N }, () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.castShadow = m.receiveShadow = true; leaf.add(m); return m; });
  function make(n) { if (s.n === n) return; s.n = n; secs.forEach((m, k) => { const P = new Parts(); for (const [, fn] of section(k, n)) fn(P); m.geometry.dispose(); m.geometry = P.bake(); }); }
  // ---- the tracks, the shaft with its springs, and the motor: they were never the problem
  const rig = (() => {
    const P = new Parts(), C = '#aab1b4', D = '#7b8488', bar = (y0, z0, y1, z1, x, c = C, w = 0.07, t = 0.09) => { const l = Math.hypot(y1 - y0, z1 - z0); P.box(w, l + 0.02, t, c, [x, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(z1 - z0, y1 - y0), 0, 0]); };
    for (const q of [-1, 1]) { const x = X + q * (W / 2 + 0.06); bar(0.02, Z - 0.1, H, Z - 0.1, x); let a = path(H, {}); for (let i = 1; i <= 7; i++) { const b = path(H + RAD * Math.PI / 2 * i / 7, {}); bar(a.y, a.z - 0.1 * (1 - (i - 1) / 7), b.y, b.z - 0.1 * (1 - i / 7), x); a = b; } const e = path(FAR + H + 0.15, {}); bar(a.y, a.z, e.y, e.z, x); for (const z of [Z - 2.3, e.z + 0.25]) P.box(0.05, 1.5, 0.05, D, [x, H + RAD + 0.85, z]); }
    P.cyl(0.035, 0.035, W + 0.4, '#8b9296', [X, H + 1.02, Z - 0.2, 0, 0, Math.PI / 2], 8); for (const q of [-1, 1]) { P.cyl(0.085, 0.085, 1.5, '#3e4245', [X + q * 1.1, H + 1.02, Z - 0.2, 0, 0, Math.PI / 2], 10).cyl(0.13, 0.13, 0.09, D, [X + q * (W / 2 + 0.05), H + 1.02, Z - 0.2, 0, 0, Math.PI / 2], 12); } P.box(0.16, 0.3, 0.1, D, [X, H + 1.02, Z - 0.13]);
    const e = path(FAR + H + 0.3, {}); P.box(0.07, 0.06, Z - 0.5 - e.z, D, [X, H + RAD + 0.42, (Z - 0.5 + e.z) / 2]).box(0.62, 0.36, 0.8, '#c9452f', [X, H + RAD + 0.44, e.z + 0.2]).box(0.5, 0.1, 0.6, '#3e4245', [X, H + RAD + 0.24, e.z + 0.2]); for (const q of [-0.25, 0.25]) P.box(0.04, 1.2, 0.04, D, [X + q, H + RAD + 1.1, e.z + 0.2]); const m = P.mesh(mat); m.receiveShadow = true; root.add(m); return m;
  })();
  // ---- the orange light over it, on the little roof
  const lamp = new THREE.Group(); lamp.position.set(X, H + 0.34, G.z1 + 0.27); root.add(lamp); { const P = new Parts(); P.cyl(0.17, 0.2, 0.09, '#2b2d30', [0, 0.045, 0], 14); lamp.add(P.mesh(mat)); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.35, 1), new THREE.MeshBasicMaterial({ color: '#8a4a10', toneMapped: false })); dome.position.y = 0.09; lamp.add(dome); const OFF = new THREE.Color('#9a5414'), ON = new THREE.Color('#ffb02e');
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 1, 32, 32, 32); q.addColorStop(0, 'rgba(255,226,150,1)'); q.addColorStop(0.18, 'rgba(255,165,40,.75)'); q.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.scale.setScalar(2.2); halo.position.set(0, 0.2, 0.75); halo.visible = false; lamp.add(halo);

  // ---------------------------------------------------------------- where the sections are, k = how much it is shaking
  const low = () => path(s.u * FAR, B).y;          // (how high the bottom of it is)
  function pose(k = 0) { secs.forEach((m, i) => { const a = s.u * FAR + SH * i; path(a, A); path(a + SH, B); const j = k * Math.sin(s.t * (61 + i * 9) + i * 2.1), q = k * Math.sin(s.t * (47 - i * 4) + i); m.position.set(X + j * 0.012, (A.y + B.y) / 2 + q * 0.008, (A.z + B.z) / 2 + j * 0.016 + s.bump * 0.11 * Math.exp(-Math.abs(i - 1.3))); m.rotation.set(Math.atan2(B.z - A.z, B.y - A.y) + q * 0.008, 0, q * 0.004); }); }

  // ---------------------------------------------------------------- what it sounds like
  const level = () => T.sound.door ?? 1, at = { x: X, y: 3, z: Z + 0.4 }, play = (n, v = 1, opt = {}) => sound.sfx?.play?.(n, { volume: v * level(), position: at, cooldown: 0, big: true, ...opt }); let roll = null;
  function squeak(v = 1, up = 1) { const c = sound.context; if (!c || c.state !== 'running' || !sound.out || sound.muted || level() <= 0) return; const t = c.currentTime + 0.01, a = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), far = clamp(1 - Math.hypot(at.x - sound.sfx.ear.x, at.z - sound.sfx.ear.z) / 60); a.type = 'sawtooth'; a.frequency.setValueAtTime(540 * up, t); a.frequency.linearRampToValueAtTime(930 * up, t + 0.07); a.frequency.linearRampToValueAtTime(700 * up, t + 0.15); f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 3.5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3 * v * far * level(), t + 0.02); g.gain.setTargetAtTime(0, t + 0.11, 0.03); a.connect(f).connect(g).connect(sound.out); a.start(t); a.stop(t + 0.3); }
  // the recording is nine seconds of a door: so much of it as this one takes. Backwards and lower on the way down
  function rolls(up) { roll?.stop?.(0.08); const left = (up ? 1 - s.q : s.q) * secsOf(up); if (up) roll = play('garage_door_open', 1.15, { keep: true, pitchJitter: 0.02, offset: s.q < 0.05 ? 0.06 : 0.8, secs: left + 0.06, fade: 0.02 }); else { const n = sound.sfx?.turned?.('garage_door_open'); roll = n ? play(n, 0.95, { keep: true, pitchJitter: 0.02, rate: 0.8, offset: 2.6, secs: (left + 0.02) * 0.8, fade: 0.05 }) : null; } }
  const secsOf = (up) => Math.max(0.3, T.door.secs) * (up ? 1 : 1.55);

  // ---------------------------------------------------------------- who wants in, or out
  const inside = (c) => room.within(c.x, c.z, -0.2), off = (c) => Math.hypot(c.x - X, c.z - Z);
  // a truck that is on its way through it: where it will cross the line of the door, if it goes on like this (or goes on turning like this)
  function coming(c) {
    if (inside(c)) return true; const r = off(c); if (r > T.door.dist) return false; const dx = c.x - X, dz = c.z - Z, v = Math.hypot(c.vx, c.vz); if (dz < 0) return false;
    if (v < 0.7) return Math.abs(dx) < 3 && dz < 11 && Math.abs(Math.cos(c.yaw)) > 0.87;
    for (const t of [0, 0.4]) { const a = (c.w || 0) * t, vx = c.vx * Math.cos(a) + c.vz * Math.sin(a), vz = c.vz * Math.cos(a) - c.vx * Math.sin(a); if (vz > -0.5 * v) continue; if (Math.abs(dx + vx * (dz / -vz)) < 3.9) return true; } return false;
  }
  // anything in the doorway: a truck as long as it is with what it has on, whatever it is towing, a car somebody left there, a log
  const long = (c) => (c.tank ? [4.9, 4.9] : !c.big ? [1.3, 1.3] : [c.plow ? 5.4 : on.ball?.(c) === 'front' ? 4.7 : 3.4, on.ball?.(c) === 'back' ? 6.2 : 3.3]);
  const across = (x, z, yaw, f, b, w) => { const sn = Math.sin(yaw), cs = Math.cos(yaw); for (let t = -b; t <= f + 0.01; t += Math.max(0.3, (f + b) / 14)) if (Math.abs(x + sn * t - X) < 3.1 + w * Math.abs(cs) && Math.abs(z + cs * t - Z) < 1.05 + w * Math.abs(sn)) return true; return false; };
  function blocked() { for (const c of both()) { const [f, b] = long(c); if (across(c.x, c.z, c.yaw, f, b, c.tank ? 2.3 : c.plow ? 2.7 : c.big ? 2 : 0.8)) return 'truck'; } for (const q of on.others?.() || []) if (across(q.x, q.z, q.yaw || 0, q.l, q.l, q.w)) return q.what || 'thing'; const e = view.cam.position; if (Math.abs(e.x - X) < 3.6 && Math.abs(e.z - Z) < 1.3 && !view.c.fixed) return 'camera'; return ''; }
  // how much room somebody needs under it, where the door is: at the nose, and at the cab
  const tall = (c) => (c.tank ? 3.4 : !c.big ? 1.5 : on.ball?.(c) ? 5.6 : c.flip ? 4.0 : 4.6), nose = (c) => (c.tank ? 2.2 : c.big ? 2.5 : 1.3), TOUGH = (c) => (c.plow ? 1.6 : c.big ? 4.2 : 99);
  const shutTo = (c, k) => { const y = low(); return y < nose(c) || (y < tall(c) && k); };          // (k = is that the cab?)

  // ---------------------------------------------------------------- it stops you, if you lean on it. (Any faster, and it does not: update)
  function hits(x, z, r, out) {
    if (s.st !== 'whole' || Math.abs(x - X) > W / 2 + r || Math.abs(z - Z) >= r + 0.05) return; const y = low(); if (y > 5.5) return; let c = null, l = 9; for (const q of both()) { const e = Math.hypot(q.x - x, q.z - z); if (e < l) { l = e; c = q; } } if (!c) { if (y > 2.4) return; } else { if (!shutTo(c, l < 1.7)) return; if (Math.abs(c.vz) > TOUGH(c)) return; }
    const way = Math.sign((c ? c.z : z) - Z) || 1; out.push({ nx: 0, nz: way, depth: r - (z - Z) * way, kind: 'metal' }); if (c && !(s.knock > 0)) { const v = -c.vz * way; if (v > 0.5) { s.knock = 0.5; s.bump = -way * clamp(v / 4, 0.2, 1); play(['metal_02', 'metal_03'], 0.35 + v * 0.12, { rate: 0.6, secs: 0.5 }); } }
  }

  // ---------------------------------------------------------------- and now it is a hole again
  const PART = new Set(['whole', 'mended', 'bent', 'broken', 'torn']), worn = (p) => PART.has(p.when), made = [];
  const bits = () => on.bits?.() || null, sweep = () => { const l = bits(); for (const b of made.splice(0)) { scene.remove(b.mesh); b.mesh.traverse((m) => m.geometry?.dispose?.()); const i = l ? l.indexOf(b) : -1; if (i >= 0) l.splice(i, 1); } };
  function smash(vx = 0, vz = 8, how = 'ram', who = null) {
    if (s.st !== 'whole') return false; s.st = 'hole'; s.dir = 0; s.away = 0; roll?.stop?.(0.05); roll = null; const D = save(); D.broken = 1; on.keep(); const down = o.falling || (o.gone || 0) > 8; o.state = 'torn'; o.hurt = true; if (!down) houses.wear(o, worn);
    // the same bits it was made of: three to a section, and every patch goes its own way
    sweep(); pose(); const list = bits(), v = Math.hypot(vx, vz), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(); if (list) secs.forEach((m, k) => { m.updateMatrixWorld(true); const all = section(k, s.n); for (const c of phone ? [-1.5, 1.5] : [-2, 0, 2]) { const half = phone ? 1.5 : 1, P = new Parts(); let n = 0; for (const [x, fn] of all) if (x >= c - half && x < c + half + (c + half > W / 2 - 0.1 ? 1 : 0) && x > c - half - 1) { if (k === 0 && x === 0) continue; fn(P); n++; } if (!n) continue; const g = P.bake(); g.translate(-c, 0, 0); const e = new THREE.Mesh(g, mat), y = m.position.y; e.castShadow = !phone; E.copy(m.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(c, 0, 0)).decompose(p, q, one); const at1 = Math.exp(-(((y - 1.6) / 1.9) ** 2)) * Math.exp(-((c / 2.3) ** 2)), f = 0.35 + 0.65 * at1; e.position.copy(p); e.quaternion.copy(q); scene.add(e); const b = { mesh: e, x: p.x, y: p.y, z: p.z, q: q.clone(), vx: vx * f + c * (0.5 + R() * 0.8) + rnd(1), vy: (1.2 + v * 0.22) * (0.5 + R() * 0.8), vz: vz * f * (0.75 + R() * 0.4) + rnd(1), wx: rnd(3) + Math.sign(vz) * 2, wy: rnd(3), wz: rnd(3), h: [half, SH / 2, 0.05], s: 1, t: 0, rest: false, big: true }; list.push(b); made.push(b); } });
    const k = clamp(v / 12, 0.35, 1.2); play('crash_01', 1.2 * k); play('fence_smash_heavy', 1.4 * k, { rate: 0.84 }); play('car_crush_long_02', 0.9 * k, { delay: 0.07 }); if (how !== 'gale') sound.v8?.crush?.(k); const way = Math.sign(vz) || 1; fx.scrap(X, 2.2, Z + way * 0.6, vx * 0.5, vz * 0.9, phone ? 12 : 28); for (let i = 0; i < (phone ? 24 : 60); i++) fx.emit(X + rnd(W / 2), R() * H, Z + way * 0.4, rnd(3), 1 + R() * 4, vz * (0.3 + R() * 0.7) + rnd(1), [WHITE, INSET, PLY, TAPE2, MINT][(R() * 5) | 0], 0.05 + R() * 0.08, 1.3 + R(), { f: 8 });
    on.broke?.(k, how, who); return true;
  }

  // ---------------------------------------------------------------- and somebody has been at it with a hammer. quiet = nobody saw it, nobody pays
  function mend(quiet = false) { const D = save(); if (!quiet) D.n = D.was ? Math.min(PATCHES, (D.n || 0) + 1) : 0; D.was = 1; D.broken = 0; o.state = 'mended'; houses.whole(o); houses.wear(o, worn); stand(); if (!quiet) { D.owe = 1; s.tell = 2.2; } on.keep(); on.mended?.(); }
  function stand() { const D = save(); sweep(); make(clamp(D.n | 0, 0, PATCHES)); Object.assign(s, { st: 'whole', q: 0, u: 0, dir: 0, hold: 0, away: 0, bump: 0, shut: false, landed: true }); pose(); }
  // does it look at it from here? Behind you, or so far off that it would be a dot
  function seen() { const e = view.cam.matrixWorld.elements, p = view.cam.position, x = X - p.x, y = 3 - p.y, z = Z - p.z, l = Math.hypot(x, y, z); return l < 170 && (-e[8] * x - e[9] * y - e[10] * z) / (l || 1) > 0.52; }
  // which game's garage this is. n = what the patches were the last time (the choice between the games, before either of them is going)
  function look(mine, was) { s.looks = mine; root.visible = mine; s.stay = s.shut = false; if (!mine) { s.st = 'none'; s.lit = 1; room.up = 99; sweep(); return; } if (was) { sweep(); make(clamp((was.n | 0) + (was.broken && was.was ? 1 : 0), 0, PATCHES)); Object.assign(s, { st: 'whole', q: 0, u: 0, dir: 0, shut: false, landed: true }); pose(); return; } const D = save(); if (D.broken || !D.was) { const owe = D.broken; D.n = D.was ? Math.min(PATCHES, D.n + 1) : 0; D.was = 1; D.broken = 0; if (owe) { D.owe = 1; s.tell = 9; } on.keep(); } else if (D.owe) s.tell = 9; stand(); }
  // the first time of all, when it was still in one piece and had a bow on (truckopen.js, garagelife.js)
  function first() { s.looks = root.visible = true; s.st = 'hole'; s.away = 0; Object.assign(save(), { n: 0, broken: 1, was: 0, owe: 0 }); on.keep(); }

  // ---------------------------------------------------------------- every frame
  function update(dt) {
    s.t += dt; if (!s.looks) return; if (s.knock > 0) s.knock -= dt; const up = !(o.falling || (o.gone || 0) > 8), near = Math.hypot(view.cam.position.x - X, view.cam.position.z - Z) < (phone ? 120 : 260); leaf.visible = s.st === 'whole'; root.visible = near && up; lamp.visible = up;
    // what you owe for it, once there is a moment
    if (s.tell > 0 && (s.tell -= dt) <= 0) { const D = save(); if (!on.free?.()) s.tell = 1.5; else if (D.owe) { D.owe = 0; on.keep(); on.bill?.(COST, D.n); } }
    const list = both(), S = on.storm?.(); on.duck?.(inside(d) ? 1 : clamp((21 - off(d)) / 5));          // (the crane keeps its head down) let lit = s.st === 'hole' ? 1 : s.u > 0.03 || list.some(inside) ? 1 : 0; s.lit += (lit - s.lit) * (1 - Math.exp(-dt * 5)); room.up = s.st === 'whole' ? low() : 99;
    if (s.st === 'hole') { halo.visible = false; dome.material.color.copy(OFF); if (!on.live() || on.keepOff?.() || !up || houses.missing(o) > 0.45) { s.away = 0; return; } s.away = Math.min(...list.map(off)) > 42 && !seen() ? s.away + dt : 0; if (s.away > 1.5) mend(); return; } if (s.st !== 'whole') return;
    // the building is going, or the wind has come for it
    if (!up) { const w = S ? on.air?.(X, Z) : null; smash(w ? w.x * 0.5 : rnd(2), w ? w.z * 0.5 : rnd(3), 'fall'); return; } if (S && Math.hypot(S.x - X, S.z - Z) < S.r * 1.15 + 5) { const w = on.air?.(X, Z); smash(w ? w.x * 0.55 : rnd(6), w ? w.z * 0.55 : 9, 'gale'); return; }
    // somebody is not waiting for it
    for (const c of list) { const v = c.vz, way = Math.sign(v), sp = Math.abs(v); if (sp < TOUGH(c) || Math.abs(c.x - X) > W / 2 + 0.6 || (c.y || 0) > 3) continue; const [f, b] = long(c), e = Math.cos(c.yaw) * v > 0 ? f : b, gap = (Z - c.z) * way, k = sp * dt * 1.5 + 0.2; if (gap < -1.2 || gap > e + k) continue; if (!shutTo(c, gap < 1.9 + k)) continue; smash(c.vx, c.vz, c.plow ? 'plow' : 'ram', c); const m = c.plow ? 0.95 : 0.82; c.vx *= m; c.vz *= m; return; }
    // the ball, wherever it hangs
    const Q = on.hanging?.(); if (Q && Math.abs(Q.p.z - Z) < Q.r + 0.12 && Math.abs(Q.p.x - X) < W / 2 + Q.r * 0.4 && Q.p.y + Q.r > low() && Q.p.y - Q.r < H) { const v = Math.abs(Q.v.z); if (v > 2.2) { smash(Q.v.x, Q.v.z, 'ball'); Q.v.multiplyScalar(0.8); return; } const way = Math.sign(Q.p.z - Z) || 1; Q.p.z = Z + way * (Q.r + 0.13); if (Q.v.z * way < 0) { if (v > 0.4 && !(s.knock > 0)) { s.knock = 0.4; s.bump = -way * clamp(v / 2.5); play('metal_02', 0.4 + v * 0.2, { rate: 0.5 }); } Q.v.z *= -0.3; } }
    // open up, or come down
    const want = s.shut ? false : s.stay || (on.live() && list.some(coming)), here = list.some((c) => inside(c) || off(c) < T.door.dist * 0.9); if (want || (here && s.q > 0 && s.dir >= 0)) s.hold = WAIT; else s.hold -= dt;
    if (s.dir <= 0 && want && s.q < 1) { s.dir = 1; s.landed = false; rolls(true); if (s.q < 0.02) { play('metal_03', 0.5, { rate: 0.7, secs: 0.3 }); } }
    else if (!s.dir && s.q >= 1 && s.hold <= 0 && !s.shut) { s.blocked = blocked(); if (s.blocked) s.hold = 1; else { s.dir = -1; rolls(false); } }
    if (s.dir < 0) { s.blocked = blocked(); if (s.blocked) { s.dir = 1; s.hold = WAIT; rolls(true); play('metal_02', 0.5, { rate: 0.8, secs: 0.3 }); } }
    if (s.dir) { const was = s.q; s.q = clamp(s.q + s.dir * dt / secsOf(s.dir > 0)); s.u = along(s.q); if ((was - 0.55) * (s.q - 0.55) <= 0 && was !== s.q) squeak(1, s.dir > 0 ? 1 : 0.8); if (s.dir > 0 && s.q >= 1) { s.dir = 0; play('metal_02', 0.55, { rate: 0.75, secs: 0.35 }); } if (s.dir < 0 && s.q <= 0) { s.dir = 0; s.bump = 0.25; s.landed = true; play('trash_can_lid_bang', 0.9, { rate: 0.42 }); play('metal_02', 0.9, { rate: 0.45 }); sound.v8?.thud?.(0.35 * clamp(1 - off(d) / 50) * level()); for (let i = 0; i < 10; i++) fx.smoke?.(X + rnd(W / 2), 0.1, Z + 0.25, rnd(0.4), 0.7, 0.05, 0.012); } }
    s.bump *= Math.exp(-dt * 6); pose(s.dir ? (Math.abs(s.q - 0.6) < 0.05 ? 2.2 : 1) : Math.abs(s.bump) * 2);
    const flash = s.dir && Math.sin(s.t * 17) > -0.1; halo.visible = !!flash; dome.material.color.copy(flash ? ON : OFF);
  }

  // ---------------------------------------------------------------- REBUILD: the first repair again. (houses.js puts the building back afterwards, and looks at o.state)
  function restore(where) { if (!s.looks || (where && !where(X, G.z1))) return 0; const D = save(), was = s.st === 'hole' || D.n > 0; if (!was) return 0; const open = s.q; Object.assign(D, { n: 0, broken: 0, was: 1, owe: 0 }); on.keep(); o.state = 'mended'; o.hurt = true; houses.wear(o, worn); stand(); if (open) { s.q = open; s.u = along(open); s.hold = WAIT; pose(); } return 1; }
  return {
    s, save, update, hits, smash, mend, look, first, restore, seen, blocked, coming, low, get up() { return s.u; }, get solid() { return s.st === 'whole'; },
    // (for the tuning panel, and for the start of the game: hold it shut; let it go; open it now)
    patch() { if (!s.looks) return; const D = save(); D.n = D.n >= PATCHES ? 0 : D.n + 1; D.was = 1; on.keep(); if (s.st === 'hole') mend(true); else make(D.n); pose(); return D.n; },
    shut(v = true) { s.shut = v; if (v) { s.q = s.u = 0; s.dir = 0; pose(); } }, open() { s.shut = false; s.stay = true; }, leave() { s.stay = false; s.shut = false; }, wide() { s.shut = false; s.stay = false; if (s.st !== 'whole') return; s.q = s.u = 1; s.dir = 0; s.hold = WAIT; roll?.stop?.(0.1); pose(); },
  };
}
