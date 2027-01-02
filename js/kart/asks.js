// Go-kart test: special requests. Two food orders in three want it done a certain way: through a window that opens and shuts, into the basket of a mower that
// will not stop, down the chimney. This file is what stands at the house for that, where the throw has to go, and whether it went there. The list itself (words,
// pay, how big the target is) is `asks` in config/kart-gigs.json; `kind` there is one of KINDS below, so a new one with its own words needs no code.
// toss.js throws, gigs.js pays. Nobody here can be hurt: whoever is in the way of the truck gets out of it.
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, R = Math.random, TAU = Math.PI * 2;
const SKIN = '#d8a27c', GOLD = '#ffd23a';

export function buildAsks(root, { T, W, mat, phone, d, fx, houses, junk, flatOf, glow, broken, on }) {
  const G = new THREE.Group(), hits = [], H = (x, z) => W.heightAt(x, z), lam = (o) => new THREE.MeshLambertMaterial(o), see = (m) => { m.castShadow = !phone; m.receiveShadow = true; return m; }; G.name = 'requests'; root.add(G);
  const s = { a: null, lead: 1.4 }, kits = {}, mesh = (fn) => { const P = new Parts(); fn(P); return see(P.mesh(mat)); }, group = (...l) => { const g = new THREE.Group(); g.add(...l); return g; };
  // from the front door: dx to the side, u out toward the street
  const at = (q, dx, u) => ({ x: q.f.x + dx, z: q.f.z + q.f.s * u }), uOf = (q, z) => (z - q.f.z) * q.f.s, top = (o) => (o.y || 0);
  const free = (x, z, r) => !W.collide(x, z, r, hits).length && !junk.list.some((c) => Math.abs(c.x - x) < 7 && Math.abs(c.z - z) < 7 && junk.inside(c, x, z, r + 0.2));
  const find = (q, r, list) => { for (const [dx, u] of list) { const p = at(q, dx, u); if (free(p.x, p.z, r)) return p; } return null; };
  const turn = (g, q, x, z, y = H(x, z)) => { g.position.set(x, y, z); g.rotation.set(0, q.f.s > 0 ? 0 : Math.PI, 0); G.add(g); g.visible = true; return g; };

  // ---------------------------------------------------------------- where it has to go: a thin gold outline and a soft glow, and only when you are near
  const line = (geo) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false, depthWrite: false })), mark = { ring: line(new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2)), box: line((() => { const q = new THREE.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map((p) => new THREE.Vector2(...p))); q.holes.push(new THREE.Path([[-0.455, -0.45], [-0.455, 0.45], [0.455, 0.45], [0.455, -0.45]].map((p) => new THREE.Vector2(...p)))); return new THREE.ShapeGeometry(q); })()), halo: glow(3, 0.5) };
  for (const k in mark) { mark[k].visible = false; mark[k].renderOrder = 5; G.add(mark[k]); }

  // ---------------------------------------------------------------- what there is to set out. Each is put together the first time somebody asks for it
  const room = () => canvasTex(256, 212, (g, w, h) => { const q = g.createRadialGradient(w * 0.6, h * 0.3, 8, w * 0.5, h * 0.5, w * 0.75); q.addColorStop(0, '#fff3c4'); q.addColorStop(0.45, '#ffcf73'); q.addColorStop(1, '#c9812e'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,62,20,.45)'; g.fillRect(w * 0.1, h * 0.68, w * 0.8, h * 0.07); g.fillRect(w * 0.16, h * 0.75, 9, h * 0.25); g.fillRect(w * 0.8, h * 0.75, 9, h * 0.25); g.fillRect(w * 0.57, h * 0.34, 5, h * 0.34); g.fillStyle = '#fffbe4'; g.beginPath(); g.moveTo(w * 0.5, h * 0.36); g.lineTo(w * 0.67, h * 0.36); g.lineTo(w * 0.63, h * 0.17); g.lineTo(w * 0.54, h * 0.17); g.fill(); g.fillStyle = 'rgba(196,58,40,.85)'; for (const [x, a] of [[0, 1], [w, -1]]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + a * 62, 0); g.quadraticCurveTo(x + a * 40, h * 0.5, x + a * 20, h); g.lineTo(x, h); g.fill(); } });
  const MAKE = {
    window() {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.24), new THREE.MeshBasicMaterial({ map: room() })), frame = mesh((P) => { for (const x of [-0.8, 0.8]) P.box(0.11, 1.46, 0.1, '#fbf8ef', [x, 0, 0.05]); for (const y of [-0.67, 0.67]) P.box(1.7, 0.11, 0.1, '#fbf8ef', [0, y, 0.05]); P.box(1.86, 0.07, 0.2, '#e9e3d2', [0, -0.75, 0.09]); }), sash = new THREE.Group(); back.position.z = 0.01;
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 1.16), new THREE.MeshLambertMaterial({ color: '#8fb4c6', transparent: true, opacity: 0.62 })); sash.add(glass, mesh((P) => { for (const x of [-0.7, 0, 0.7]) P.box(x ? 0.07 : 0.045, 1.2, 0.05, '#ffffff', [x, 0, 0.01]); for (const y of [-0.58, 0, 0.58]) P.box(1.46, y ? 0.07 : 0.045, 0.05, '#ffffff', [0, y, 0.01]); })); sash.position.z = 0.13; return { g: group(back, frame, sash), sash };
    },
    wife() {
      const k = MAKE.window(); k.sash.visible = false; const body = mesh((P) => { P.cyl(0.13, 0.24, 0.5, '#7d3f78', [0, -0.34, 0], 12); P.ball(0.15, '#7d3f78', [0, -0.13, 0], 2); P.cyl(0.05, 0.06, 0.12, '#e8b48e', [0, -0.03, 0], 8); P.ball(0.155, '#e8b48e', [0, 0.14, 0], 2); P.ball(0.17, '#8b8f97', [0, 0.18, -0.045], 2); P.ball(0.085, '#8b8f97', [0, 0.35, -0.07], 2); for (const x of [-0.06, 0.06]) { P.ball(0.04, '#ffffff', [x, 0.16, 0.125], 2); P.ball(0.019, '#17130c', [x, 0.16, 0.158], 1); P.box(0.085, 0.014, 0.02, '#5b3c2a', [x, 0.225, 0.14, 0, 0, x > 0 ? 0.3 : -0.3]); } P.box(0.07, 0.016, 0.02, '#a5332a', [0, 0.06, 0.148]); for (const x of [-0.2, 0.2]) P.cyl(0.045, 0.04, 0.34, '#7d3f78', [x, -0.3, 0.06, 0.5, 0, x > 0 ? 0.7 : -0.7], 7); }); k.her = group(body); k.her.position.set(0, -0.06, 0.1); k.her.scale.set(1.15, 1.15, 0.42); k.g.add(k.her); return k;
    },
    mower() {
      const g = mesh((P) => {
        P.box(0.72, 0.34, 0.86, '#c4261d', [0, 0.52, 0.52]); P.box(0.66, 0.1, 0.8, '#d8352a', [0, 0.74, 0.5]); P.box(0.5, 0.2, 0.04, '#17130c', [0, 0.54, 0.97]); for (const x of [-0.22, 0.22]) P.ball(0.055, '#fff3b0', [x, 0.6, 0.96], 1); P.box(0.8, 0.12, 0.75, '#8d1c15', [0, 0.4, -0.3]); P.box(0.5, 0.1, 0.42, '#17130c', [0, 0.66, -0.34]); P.box(0.5, 0.42, 0.09, '#17130c', [0, 0.88, -0.56, -0.12, 0, 0]); P.box(1.25, 0.16, 0.66, '#e0a81c', [0, 0.2, 0.12]);
        for (const x of [-0.42, 0.42]) { P.cyl(0.2, 0.2, 0.15, '#1b1b1d', [x, 0.2, 0.74, 0, 0, Math.PI / 2], 14); P.cyl(0.33, 0.33, 0.22, '#1b1b1d', [x * 1.06, 0.33, -0.42, 0, 0, Math.PI / 2], 16); P.cyl(0.14, 0.14, 0.24, '#e0a81c', [x * 1.06, 0.33, -0.42, 0, 0, Math.PI / 2], 10); } P.cyl(0.02, 0.02, 0.4, '#2a2724', [0, 0.92, 0.12, -0.5, 0, 0], 6); P.add(new THREE.TorusGeometry(0.16, 0.022, 6, 16), '#17130c', new THREE.Matrix4().makeRotationX(-0.95).setPosition(0, 1.08, 0.03));
        P.cyl(0.17, 0.2, 0.46, '#3f8a86', [0, 0.95, -0.34], 10); P.ball(0.18, '#3f8a86', [0, 1.17, -0.34], 2); P.ball(0.145, SKIN, [0, 1.42, -0.32], 2); P.cyl(0.25, 0.27, 0.03, '#e8d38a', [0, 1.5, -0.32], 14); P.cyl(0.13, 0.15, 0.13, '#e8d38a', [0, 1.57, -0.32], 12); for (const x of [-0.05, 0.05]) P.ball(0.018, '#17130c', [x, 1.43, -0.185], 0); P.box(0.11, 0.035, 0.03, '#5b3c2a', [0, 1.365, -0.19]); for (const x of [-0.2, 0.2]) { P.cyl(0.05, 0.045, 0.4, '#3f8a86', [x, 1.09, -0.17, 1.1, 0, x > 0 ? 0.25 : -0.25], 7); P.ball(0.055, SKIN, [x * 0.72, 1.05, 0.02], 1); P.cyl(0.07, 0.065, 0.42, '#5a5f8a', [x * 0.6, 0.76, -0.1, Math.PI / 2, 0, 0], 7); P.box(0.11, 0.1, 0.2, '#6b4423', [x * 0.6, 0.52, 0.12]); }
      }), basket = mesh((P) => { const c = '#6f757a'; for (const [w, l, x, z] of [[1.06, 0.05, 0, 0.42], [1.06, 0.05, 0, -0.42], [0.05, 0.88, 0.52, 0], [0.05, 0.88, -0.52, 0]]) { P.box(w, 0.05, l, c, [x, 0.56, z]); for (let y = 0; y < 4; y++) P.box(w, 0.025, l * 0.7, '#8d9397', [x, 0.1 + y * 0.12, z]); } for (let i = 0; i < 9; i++) for (const z of [-0.42, 0.42]) P.box(0.022, 0.54, 0.022, c, [-0.48 + i * 0.12, 0.29, z]); P.box(1.0, 0.24, 0.8, '#5d8c35', [0, 0.16, 0]); for (let i = 0; i < 30; i++) P.box(0.02, 0.12, 0.02, i % 2 ? '#79a84a' : '#4c7a2b', [(R() - 0.5) * 0.9, 0.31, (R() - 0.5) * 0.7, R() - 0.5, 0, R() - 0.5]); }); basket.position.set(0, 0.34, -1.2); const fist = mesh((P) => { P.cyl(0.05, 0.045, 0.5, '#3f8a86', [0, 0.25, 0], 7); P.ball(0.075, SKIN, [0, 0.53, 0], 1); }); fist.position.set(0.22, 1.16, -0.34); fist.visible = false; return { g: group(g, basket, fist), basket, fist };
    },
    pool() {
      const P1 = mesh((P) => { for (let i = 0; i < 28; i++) { const a = (i + 0.5) / 28 * TAU; P.box(0.6, 0.66, 0.06, i % 2 ? '#3f9bd0' : '#f4f6f2', [Math.sin(a) * 2.6, 0.33, Math.cos(a) * 2.6, 0, a, 0]); } P.add(new THREE.TorusGeometry(2.6, 0.075, 6, 40), '#f4f6f2', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.67, 0)); for (const x of [-0.24, 0.24]) P.cyl(0.03, 0.03, 1.25, '#c9ccd0', [2.72, 0.62, x, 0, 0, 0.12], 6); for (let i = 0; i < 4; i++) P.box(0.06, 0.03, 0.5, '#c9ccd0', [2.8 - i * 0.035, 0.18 + i * 0.25, 0]); }), water = new THREE.Mesh(new THREE.CircleGeometry(2.56, 40).rotateX(-Math.PI / 2), lam({ color: '#46b6dc', emissive: '#0d4c66', emissiveIntensity: 0.5, transparent: true, opacity: 0.93 })); water.position.y = 0.52;
      const ring = mesh((P) => { const n = 12; for (let i = 0; i < n; i++) P.add(new THREE.TorusGeometry(0.56, 0.17, 10, 6, TAU / n + 0.01), i % 2 ? '#ffffff' : '#ff5d8f', new THREE.Matrix4().makeRotationX(Math.PI / 2).multiply(new THREE.Matrix4().makeRotationZ(i / n * TAU))); P.ball(0.13, '#ffb81f', [0, 0.28, 0.72], 2); P.cyl(0.09, 0.13, 0.34, '#ffb81f', [0, 0.14, 0.64, 0.3, 0, 0], 8); P.cyl(0.005, 0.045, 0.14, '#f07a1c', [0, 0.27, 0.87, Math.PI / 2, 0, 0], 6); for (const x of [-0.07, 0.07]) P.ball(0.02, '#17130c', [x, 0.33, 0.82], 0); }); return { g: group(P1, water, ring), ring, water };
    },
    tramp() {
      const a = mesh((P) => { for (let i = 0; i < 24; i++) { const q = (i + 0.5) / 24 * TAU; P.box(0.52, 0.05, 0.3, i % 2 ? '#2f6fd0' : '#3b82ea', [Math.sin(q) * 1.9, 0.84, Math.cos(q) * 1.9, 0, q, 0]); } for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; P.cyl(0.035, 0.035, 0.84, '#aab0b6', [Math.sin(q) * 1.92, 0.41, Math.cos(q) * 1.92], 6); } P.add(new THREE.TorusGeometry(1.92, 0.035, 5, 30), '#aab0b6', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.12, 0)); }), bed = new THREE.Mesh(new THREE.CircleGeometry(1.78, 32).rotateX(-Math.PI / 2), lam({ color: '#26282c', side: THREE.DoubleSide })); bed.position.y = 0.82;
      // and a small roof over the porch, with a hatch in the big one above it
      const roof = mesh((P) => { P.box(4.1, 0.1, 2.5, '#7c4a36', [0, 2.6, 1.15, 0.16, 0, 0]); for (let k = 0; k < 6; k++) P.box(4.12, 0.03, 0.06, '#65392a', [0, 2.84 - k * 0.066, 0.1 + k * 0.41, 0.16, 0, 0]); for (const x of [-1.85, 1.85]) P.box(0.12, 2.4, 0.12, '#f4f1ea', [x, 1.2, 2.2]); P.box(4.1, 0.16, 0.08, '#f4f1ea', [0, 2.36, 2.38]); P.box(1.0, 0.72, 0.7, '#f4f1ea', [1.15, 3.36, -0.35]); P.box(0.78, 0.5, 0.04, '#17110d', [1.15, 3.36, 0.01]); P.box(1.16, 0.07, 0.9, '#7c4a36', [1.15, 3.75, -0.33, 0.12, 0, 0]); }); return { g: group(a, bed), bed, roof };
    },
    yard() {
      const who = mesh((P) => { P.cyl(0.17, 0.2, 0.62, '#c9672f', [0, 1.0, 0], 9).ball(0.17, '#c9672f', [0, 1.3, 0], 1); for (const x of [-0.09, 0.09]) { P.cyl(0.085, 0.075, 0.74, '#3a3a40', [x, 0.37, 0], 7); P.box(0.12, 0.08, 0.24, '#17130c', [x, 0.04, 0.05]); } P.ball(0.145, SKIN, [0, 1.62, 0], 2); P.cyl(0.155, 0.16, 0.09, '#2f6fd0', [0, 1.72, 0], 12); P.box(0.2, 0.025, 0.18, '#2f6fd0', [0, 1.69, 0.18]); }), arm = new THREE.Group(), sleeve = see(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1, 10).translate(0, 0.5, 0), lam({ color: '#c9672f' }))), hand = mesh((P) => { P.ball(0.24, SKIN, [0, 0.16, 0], 2); for (let i = 0; i < 4; i++) P.cyl(0.055, 0.06, 0.36, SKIN, [-0.17 + i * 0.115, 0.46, 0, 0, 0, 0.16 - i * 0.11], 7); P.cyl(0.055, 0.065, 0.3, SKIN, [0.27, 0.24, 0, 0, 0, -0.95], 7); }); arm.add(sleeve, hand); arm.position.set(0.2, 1.3, 0); return { g: group(who, arm), arm, sleeve, hand };
    },
  };
  const kit = (k) => (kits[k] ||= MAKE[k]());

  // ---------------------------------------------------------------- the kinds. fits = is this house any good for it; set = put it out; aim = where the throw starts
  // out from (nothing = the door, as always); step = what happens to it in the air (p0 to p1, v = how fast, t = when that is); won = is this landing the one
  const onPorch = (z) => z === 'mat' || z === 'porch', pane = (q) => [...(q.house.windows || [])].filter((x) => !broken(q.house, x)).sort((a, b) => Math.abs(a - q.f.x) - Math.abs(b - q.f.x))[0];
  const inBox = (a, p1, k = 1) => Math.abs(p1.x - a.x) < 0.78 * a.size * k && Math.abs(p1.y - a.y) < 0.66 * a.size * k;
  const KINDS = {
    window: {
      fits: (q) => pane(q) !== undefined, lob: 0.36,
      set(a, q) { a.x = pane(q); a.z = q.f.z + q.f.s * 0.1; a.y = top(q.house) + q.house.H * 0.55; const k = a.k = kit('window'); turn(k.g, q, a.x, a.z, a.y); k.sash.visible = true; },
      open: (a, t) => { const P = a.c.period || 6, u = ((t % P) + P) % P / P; return sst(0, 0.16, u) - sst(0.56, 0.72, u); },
      aim: (a) => ({ x: a.x, y: a.y - 0.2, z: a.z }),
      step(a, p0, p1, v, t) { const q = a.q, u0 = uOf(q, p0.z), u1 = uOf(q, p1.z); if (u0 < 0 || u1 >= 0 || !inBox(a, p1)) return null; return KINDS.window.open(a, t) > 0.55 ? { zone: 'ask', x: p1.x, y: p1.y, z: q.f.z, gone: true } : 'wall'; },
      update(a) { a.k.sash.position.y = 1.2 * KINDS.window.open(a, a.t); a.mark = ['box', a.x, a.y, a.z + a.q.f.s * 0.2, 1.62, 1.38]; },
      hit(a, to) { on.sound('curtain', to); },
    },
    basket: {
      lane(q) { const o = q.house, g = o.garage ?? 1e9, lo = g < q.f.x ? g + 2.6 : o.x0 - 0.5, hi = g > q.f.x && g < 1e8 ? g - 2.6 : o.x1 + 0.5; for (const u of [8, 9.4, 6.8, 10.6]) { let a = null, best = null; for (let x = lo; x <= hi + 0.01; x += 0.7) { const ok = free(x, q.f.z + q.f.s * u, 1.15); if (ok) { a ??= x; if (!best || x - a > best[1] - best[0]) best = [a, x]; } else a = null; } if (best && best[1] - best[0] > 5) return [...best, u]; } return null; },
      fits: (q) => !!KINDS.basket.lane(q), lob: 0.8,
      set(a, q) { a.l = KINDS.basket.lane(q) || [q.f.x - 4, q.f.x + 4, 8]; a.k = kit('mower'); a.k.g.rotation.order = 'YXZ'; a.dx = a.dz = 0; turn(a.k.g, q, a.l[0], q.f.z + q.f.s * a.l[2]); a.ph = 0; },
      // back and forth, and round at each end
      pos(a, t) { const [x0, x1, u] = a.l, v = a.c.speed || 1.5, L = (x1 - x0) / v, N = 1.1, P = 2 * (L + N), q = ((t % P) + P) % P, back = q > L + N, w = back ? q - L - N : q, k = Math.min(1, w / L), turnK = sst(L, L + N, w), e = back ? Math.PI / 2 * 3 : Math.PI / 2; return { x: back ? x1 - (x1 - x0) * k : x0 + (x1 - x0) * k, z: a.q.f.z + a.q.f.s * u, yaw: e + turnK * Math.PI }; },
      cage(a, t) { const p = KINDS.basket.pos(a, t); return { x: p.x + a.dx - Math.sin(p.yaw) * 1.2, z: p.z + a.dz - Math.cos(p.yaw) * 1.2 }; },
      aim(a) { const p = KINDS.basket.cage(a, a.ph + (a.still ? 0 : s.lead)); return { ...p, y: H(p.x, p.z) + 0.9 }; },
      step(a, p0, p1, v, t) { const y = H(p1.x, p1.z) + 0.92; if (v.y >= 0 || p0.y < y || p1.y >= y) return null; const c = KINDS.basket.cage(a, a.ph + (a.still ? 0 : t - a.t)); return Math.hypot(p1.x - c.x, p1.z - c.z) < 0.68 * a.size ? { zone: 'ask', x: p1.x, y, z: p1.z, ride: true } : null; },
      update(a, dt) { const p = KINDS.basket.pos(a, a.ph), g = a.k.g, x = p.x + a.dx, z = p.z + a.dz, l = Math.hypot(x - d.x, z - d.z); a.still = l < 5.2; if (!a.still) a.ph += dt; a.k.fist.visible = a.still || a.cheer > 0; if (a.k.fist.visible) a.k.fist.rotation.z = Math.sin(a.t * 14) * 0.4; if (l < 3.6) { a.dx += (x - d.x) / (l || 1) * (3.6 - l); a.dz += (z - d.z) / (l || 1) * (3.6 - l); } else if (l > 8) { a.dx *= Math.exp(-dt); a.dz *= Math.exp(-dt); } g.position.set(x, H(x, z) + Math.abs(Math.sin(a.t * 31)) * 0.008, z); g.rotation.y = p.yaw; const c = KINDS.basket.cage(a, a.ph); a.mark = ['ring', c.x, H(c.x, c.z) + 1.0, c.z, 0.74 * a.size]; if (!a.still && !phone && R() < dt * 9) fx.burst(p.x + a.dx, H(x, z) + 0.15, p.z + a.dz, 0, 0.25); if (!a.still) on.hum?.(x, z); },
      hit(a, to) { a.cheer = 4; on.sound('basket', to); },
      hold: (a, m) => { a.k.basket.attach(m); m.position.set(0.05, 0.3, 0); m.rotation.set(0.2, 0.6, 0.1); },
    },
    ring: {
      spots: [[-4.6, 7.4], [4.6, 7.4], [-4.2, 9], [4.2, 9], [0, 8.2], [-6.5, 7.4], [6.5, 7.4], [0, 10.4]], lob: 0.86,
      fits: (q) => !!KINDS.ring.place(q), place(q) { const g = q.house.garage ?? 1e9; return find(q, 3, KINDS.ring.spots.filter(([dx]) => Math.abs(q.f.x + dx - g) > 4.6)); },
      set(a, q) { const p = KINDS.ring.place(q) || at(q, 0, 8); a.x = p.x; a.z = p.z; a.y = H(p.x, p.z); a.k = kit('pool'); turn(a.k.g, q, p.x, p.z); a.k.g.scale.set(1, 1, 1); a.k.ring.visible = true; },
      pos(a, t) { const q = t * (a.c.speed || 1); return { x: a.x + Math.sin(q * 0.43 + 0.6) * 1.35, z: a.z + Math.sin(q * 0.31) * 1.3 }; },
      aim(a) { const p = KINDS.ring.pos(a, a.t + s.lead); return { ...p, y: a.y + 0.6 }; },
      step(a, p0, p1, v, t) { const y = a.y + 0.62; if (v.y >= 0 || p0.y < y || p1.y >= y || Math.hypot(p1.x - a.x, p1.z - a.z) > 2.6) return null; const c = KINDS.ring.pos(a, t); return Math.hypot(p1.x - c.x, p1.z - c.z) < 0.74 * a.size ? { zone: 'ask', x: p1.x, y: y - 0.02, z: p1.z, ride: true } : { zone: 'lawn', x: p1.x, y: a.y + 0.44, z: p1.z, wet: true }; },
      update(a) { const c = KINDS.ring.pos(a, a.t), f = a.q.f.s; a.k.ring.position.set((c.x - a.x) * f, 0.56 + Math.sin(a.t * 1.7) * 0.02, (c.z - a.z) * f); a.k.ring.rotation.set(Math.sin(a.t * 1.3) * 0.05, a.t * 0.35, Math.cos(a.t * 1.1) * 0.05); a.mark = ['ring', c.x, a.y + 0.72, c.z, 0.8 * a.size]; if (Math.hypot(d.x - a.x, d.z - a.z) < 4 && !a.flat && (d.y || 0) < a.y + 2) { a.flat = true; a.k.g.scale.set(1.12, 0.1, 1.12); a.k.ring.visible = false; for (let i = 0; i < 40; i++) { const q = R() * TAU; fx.emit(a.x + Math.sin(q) * 2, a.y + 0.4, a.z + Math.cos(q) * 2, Math.sin(q) * (2 + R() * 5), 2 + R() * 5, Math.cos(q) * (2 + R() * 5), i % 2 ? '#bfe9f5' : '#5fc3e2', 0.06 + R() * 0.1, 0.9); } on.sound('burst', a); lose(a, 'THAT WAS THE POOL'); } },
      hit(a, to) { on.sound('splash', to); }, hold(a, m) { a.k.ring.attach(m); m.position.set(0, 0.08, 0); m.rotation.set(0, 0.4, 0); },
    },
    bounce: {
      spots: [[0, 7.2], [-1.6, 7.2], [1.6, 7.2], [0, 8.4], [-2.6, 8], [2.6, 8]], lob: 0.8,
      fits: (q) => !!find(q, 2.1, KINDS.bounce.spots),
      set(a, q) { const p = find(q, 2.1, KINDS.bounce.spots) || at(q, 0, 7.2); a.x = p.x; a.z = p.z; a.y = H(p.x, p.z); a.k = kit('tramp'); turn(a.k.g, q, p.x, p.z); turn(a.k.roof, q, q.f.x, q.f.z, H(q.f.x, q.f.z + q.f.s)); a.k.g.scale.set(1, 1, 1); a.base = H(q.f.x, q.f.z + q.f.s); a.sink = 0; },
      roof: (a, u) => a.base + 2.84 - u * 0.163,
      aim: (a) => ({ x: a.x, y: a.y + 0.84, z: a.z }),
      step(a, p0, p1, v, t, f) {
        const q = a.q, u = uOf(q, p1.z), x = p1.x - q.f.x; if (u > -0.1 && u < 2.42 && Math.abs(x) < 2.08) { const r = KINDS.bounce.roof(a, u); if (p0.y >= r - 0.02 && p1.y < r + 0.02 && v.y < 0) return { zone: f.sprung ? 'ask' : 'porch', x: p1.x, y: r + 0.06, z: p1.z, up: true }; }
        const y = a.y + 0.86; if (a.flat || f.sprung || v.y >= 0 || p0.y < y || p1.y >= y) return null; const dx = p1.x - a.x, dz = p1.z - a.z; if (Math.hypot(dx, dz) > 1.8) return null;
        // (off the middle of it, straight up onto the little roof. Off the edge, wherever the edge feels like)
        const k = 1.45 / a.size, tx = q.f.x + dx * k, tz = q.f.z + q.f.s * 1.2 + dz * k, up = 7.2, yr = KINDS.bounce.roof(a, 1.2), fl = (up + Math.sqrt(Math.max(0.1, up * up - 19.6 * (yr - y)))) / 9.8; f.sprung = true; f.at = t - a.t; return { go: [(tx - p1.x) / fl, up, (tz - p1.z) / fl], y };
      },
      update(a, dt) { a.sink = Math.max(0, a.sink - dt * 2.2); a.k.bed.position.y = 0.82 - Math.sin(a.sink * 9) * a.sink * 0.28; const w = at(a.q, 0, 1.2); a.mark = ['ring', a.x, a.y + 0.9, a.z, 1.05 * a.size]; void w; if (!a.flat && Math.hypot(d.x - a.x, d.z - a.z) < 3.4 && (d.y || 0) < a.y + 2) { a.flat = true; a.k.g.scale.set(1.05, 0.12, 1.05); on.sound('boing', a); lose(a, 'THAT WAS THE TRAMPOLINE'); } },
      sprang(a, p) { a.sink = 0.8; on.sound('boing', p); }, hatch: (a) => { const p = at(a.q, 1.15 * a.q.f.s, 0.1); return { x: p.x, y: a.base + 3.3, z: p.z }; },
      hit(a, to) { on.sound('splat', to); },
    },
    behind: {
      spots: [0, 2, -2, 4, -4], lob: 1.02, blind: true,
      place(q) { const o = q.house, deep = Math.abs(o.z1 - o.z0); for (const e of [4.6, 3.8, 5.6]) for (const dx of KINDS.behind.spots) { const p = at(q, clamp(q.f.x + dx, o.x0 + 2, o.x1 - 2) - q.f.x, -(deep + e)); if (free(p.x, p.z, 1)) return p; } return null; },
      fits: (q) => !!KINDS.behind.place(q),
      set(a, q) { const p = KINDS.behind.place(q) || at(q, 0, -13); a.x = p.x; a.z = p.z; a.y = H(p.x, p.z); a.wave = 0; a.up = 0; a.k = kit('yard'); turn(a.k.g, q, p.x, p.z); a.ridge = top(q.house) + q.house.H + 3.1; },
      aim: (a) => (a.wave > 0 || a.seen ? { x: a.x, y: a.y + 0.2, z: a.z } : null),
      step(a, p0, p1, v) { if (v.y >= 0 || p1.y > a.y + 1.6) return null; return Math.hypot(p1.x - a.x, p1.z - a.z) < 1.9 * a.size ? { zone: 'ask', x: p1.x, y: p1.y, z: p1.z, gone: true } : null; },
      honk(a) { a.wave = a.c.wave || 9; a.seen = true; },
      update(a, dt) { a.wave = Math.max(0, a.wave - dt); a.up += ((a.wave > 0 || a.cheer > 0 ? 1 : 0) - a.up) * Math.min(1, dt * 4); const L = 0.5 + a.up * (a.ridge + 1.5 - a.y - 1.3); a.k.sleeve.scale.y = L; a.k.hand.position.y = L - 0.1; a.k.arm.rotation.z = Math.sin(a.t * 6) * 0.05 * a.up; a.k.hand.rotation.z = Math.sin(a.t * 9) * 0.5 * a.up; a.mark = a.up > 0.3 ? ['halo', a.x + 0.2, a.ridge + 1.6, a.z, 2.6] : null; },
      hint: (a) => (a.wave > 0 ? '' : a.seen ? 'HONK AGAIN TO SEE THE HAND' : 'HONK FIRST'), hit(a, to) { a.cheer = 3; on.sound('splat', to); },
    },
    chimney: {
      fits: (q) => !!q.house.chimney && !q.house.stack?.open, lob: 1.13,
      set(a, q) { a.x = q.house.chimney.x; a.z = q.house.chimney.z; a.y = top(q.house) + q.house.H + 3.25; },
      aim: (a) => ({ x: a.x, y: a.y, z: a.z }),
      step(a, p0, p1, v) { if (v.y >= 0 || p0.y < a.y || p1.y >= a.y) return null; return Math.max(Math.abs(p1.x - a.x), Math.abs(p1.z - a.z)) < 0.5 * a.size ? { zone: 'ask', x: a.x, y: a.y, z: a.z, gone: true } : null; },
      update(a, dt) { a.mark = ['ring', a.x, a.y + 0.06, a.z, 0.62 * Math.max(1, a.size)]; if (a.q.house.stack?.open) lose(a, 'THAT WAS THE CHIMNEY'); if (a.soot > 0) { a.soot -= dt; for (let i = 0; i < 2; i++) fx.emit(a.x + (R() - 0.5) * 0.5, a.y, a.z + (R() - 0.5) * 0.5, (R() - 0.5) * 2, 3 + R() * 4, (R() - 0.5) * 2, R() < 0.3 ? '#efc552' : '#2a2724', 0.08 + R() * 0.14, 1.4); } },
      hit(a, to) { a.soot = 1.1; on.sound('chimney', to); },
    },
    // (the last three go to the porch like any other. It is how you throw that is asked for)
    moving: { fits: () => true, porch: true, won: (a, to) => onPorch(to.zone) && to.v >= (a.c.mph || 15) * 0.447, hint: (a) => `${Math.round((d.speed || 0) * 2.237)} OF ${a.c.mph || 15} MPH` },
    quiet: {
      fits: () => true, porch: true, won: (a, to) => onPorch(to.zone), set(a) { a.noise = 0; },
      update(a, dt) { const l = Math.hypot(d.x - a.q.f.x, d.z - a.q.f.z), near = clamp((62 - l) / 30), g = d.on === false ? 0 : d.gas || 0; a.close = near > 0; const more = near * ((g > 0.45 ? (g - 0.45) * 52 : 0) + (d.boost > 0.1 ? 75 : 0) + ((d.slip || 0) > 3 ? 16 : 0) + (on.horn?.() ? 95 : 0)) * (a.c.ears || 1); a.noise = clamp(a.noise + (more - 13) * dt, 0, 100); if (a.noise >= 100 && a.st === 'open') { on.sound('baby', { x: a.q.f.x, y: 1.6, z: a.q.f.z }); lose(a, 'THE BABY IS UP'); } },
      noise(a, n) { if (a.close) a.noise = Math.min(100, a.noise + n); }, meter: (a) => (a.close ? a.noise : null),
    },
    unseen: {
      fits: (q) => pane(q) !== undefined, porch: true, won: (a, to) => onPorch(to.zone) && !a.caught,
      set(a, q) { a.x = pane(q); a.z = q.f.z + q.f.s * 0.1; a.y = top(q.house) + q.house.H * 0.55; a.k = kit('wife'); turn(a.k.g, q, a.x, a.z, a.y); },
      // 1 = she is looking out, 0 = at whatever is on the stove. Never for the same time twice
      looking: (a) => (a.eye || 0) > 0.45,
      update(a, dt) { if ((a.eyeT = (a.eyeT || 0) - dt) <= 0) { a.out = !a.out; const P = a.c.period || 4.4; a.eyeT = a.out ? P * (0.25 + R() * 0.25) : P * (0.3 + R() * 0.4); } a.eye = clamp((a.eye || 0) + (a.out ? dt : -dt) / 0.4); a.k.her.rotation.y = Math.PI * (1 - sst(0, 1, a.eye)) + Math.sin(a.t * 2.3) * 0.12; a.k.her.position.x = Math.sin(a.t * 0.9) * 0.08; }, hint: (a) => (KINDS.unseen.looking(a) ? 'SHE IS LOOKING' : 'NOW. SHE IS NOT LOOKING'),
      thrown(a) { a.caught = KINDS.unseen.looking(a); return a.caught; },
    },
  };
  const K = (a = s.a) => (a ? KINDS[a.c.kind] : null), live = () => s.a?.st === 'open';
  function lose(a, why) { if (a.st !== 'open') return; a.st = 'lost'; a.why = why; on.lost(a, why); }
  function clear() { const a = s.a; s.a = null; for (const k in mark) mark[k].visible = false; if (!a) return; for (const k in kits) { const q = kits[k]; if (q.g.parent) G.remove(q.g); if (q.roof?.parent) G.remove(q.roof); for (const m of q.held || []) m.parent?.remove(m); q.held = null; } }
  // something wanted here, by this customer. (Put out while you are still somewhere else)
  function set(c, q) { clear(); if (!c || !KINDS[c.kind]) return null; const a = s.a = { c, q, t: R() * 20, st: 'open', size: (c.size || 1) * (T.gigs.asks.size || 1), mark: null, cheer: 0 }; K(a).set?.(a, q); update(0.0001); return a; }

  function update(dt) {
    const a = s.a; if (!a) return; a.t += dt; a.cheer = Math.max(0, a.cheer - dt); if (a.st === 'open' && flatOf(a.q.house)) { lose(a, 'THE HOUSE IS GONE. SO IS THE REQUEST'); clear(); s.a = a; a.bare = true; } if (a.bare) return; K(a).update?.(a, dt);
    if (K(a).porch) { const p = at(a.q, 0, 1.05); a.mark = ['ring', p.x, H(p.x, p.z) + 0.16, p.z, 1.15]; }
    // the outline: near enough to throw, and not yet done
    const l = Math.hypot(a.q.f.x - d.x, a.q.f.z - d.z), m = live() && l < T.gigs.reach + 8 ? a.mark : null, k = clamp((T.gigs.reach + 8 - l) / 5) * (0.72 + 0.2 * Math.sin(a.t * 3.4)); mark.ring.visible = m?.[0] === 'ring'; mark.box.visible = m?.[0] === 'box'; mark.halo.visible = !!m; if (!m) return;
    const r = m[4]; mark.halo.position.set(m[1], m[2], m[3]); mark.halo.scale.setScalar(m[0] === 'box' ? 3 : Math.max(1.5, r * 2.5)); mark.halo.material.opacity = 0.34 * k; const e = mark[m[0]]; if (m[0] === 'ring') { e.position.set(m[1], m[2], m[3]); e.scale.set(r, 1, r); e.material.opacity = k; } else if (m[0] === 'box') { e.position.set(m[1], m[2], m[3]); e.rotation.y = a.q.f.s > 0 ? 0 : Math.PI; e.scale.set(r, m[5], 1); e.material.opacity = k; }
  }
  const P0 = {}, P1 = {}, V1 = {};
  return {
    s, G, KINDS, set, clear, update, mark, live, lose: (why) => s.a && lose(s.a, why),
    fits: (c, q) => !!KINDS[c.kind] && !!q?.house && !q.house.hurt && !flatOf(q.house) && KINDS[c.kind].fits(q),
    // for toss.js: where to aim from (null = the door), how high an arc, and may you see where it comes down
    aim: () => (live() ? K().aim?.(s.a) || null : null), get lob() { return live() && K().aim?.(s.a) ? s.a.c.lob || K().lob || 0 : 0; }, get blind() { return live() && !!K().blind && !!K().aim(s.a); },
    // (the one you do while driving past: time to turn round and drive past again)
    get again() { return live() && s.a.c.kind === 'moving'; },
    // (how hard it is to hold: 0 = the porch, as ever; over 1 and the swing is that much quicker too)
    get hard() { return live() && K().aim?.(s.a) ? s.a.c.hard ?? 1 : 0; }, get sway() { return this.hard ? s.a.c.sway ?? s.a.c.hard ?? 1 : 0; },
    // one step of a flight. f = this flight's own notes. 'wall' = it bounces off; { go } = new speed; { zone } = it is over
    step(x0, y0, z0, x, y, z, vx, vy, vz, tt, f) { if (!live()) return null; const k = K(); if (!k.step) return null; P0.x = x0; P0.y = y0; P0.z = z0; P1.x = x; P1.y = y; P1.z = z; V1.x = vx; V1.y = vy; V1.z = vz; return k.step(s.a, P0, P1, V1, s.a.t + tt, f); },
    thrown(to) { s.lead = clamp(to.t || 1.4, 0.6, 2.6); return live() && !!K().thrown?.(s.a); }, sprang: (p) => K()?.sprang?.(s.a, p),
    // did that do it?
    judge(to) { if (!live()) return false; const k = K(); return k.won ? k.won(s.a, to) : to.zone === 'ask'; },
    won(to, m) { const a = s.a; a.st = 'won'; K().hit?.(a, to); if (to.ride && K().hold) { K().hold(a, m); (a.k.held ||= []).push(m); } },
    honk() { if (live()) K().honk?.(s.a); }, noise(n) { if (live()) K().noise?.(s.a, n); }, hint: () => (live() ? K().hint?.(s.a) || '' : ''), meter: () => (live() ? K().meter?.(s.a) ?? null : null),
    hatch: () => (s.a && !s.a.bare && K().hatch ? K().hatch(s.a) : null),
  };
}
