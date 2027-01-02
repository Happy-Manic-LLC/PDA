// Go-kart test: the far end of a delivery. Which houses can be delivered to and what is put out at them (a porch at every one; a doormat, a lit
// porch lamp and a number that glows on the mailbox at the one that is waiting), aiming and throwing the food out of the cab, where it comes
// down, and what happens to it then: an arm out of the door, a dog, a roof, a window. A house that is gone has a lawn chair in the rubble,
// and in the BOTTLE BOWL it is a man in row 7. gigs.js decides what any of that is worth.
import * as THREE from 'three';
import { Parts, canvasTex, place, rng } from './mesh.js';
import { makeFood } from './food.js';
import { buildAsks } from './asks.js';

const G = 9.8, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, INK = '#17130c';
// the man in row 7: where he sits (the stadium's ground is 22 m down), and how the stand goes up in front of him from the wall along the far side
export const ROW = { x: 330, z: -334, wall: -342, y: -22, mid: 350, half: 58 };
const stand = (x, z) => { if (Math.abs(x - ROW.mid) > ROW.half) return null; const u = z - ROW.wall; if (u < 0) return null; if (u < 0.8) return ROW.y + 1.75; if (u < 5.4) return ROW.y + 1.75 + (u - 0.8) / 4.6 * 1.95; if (u < 16) return ROW.y + 3.7 + (u - 5.4) / 10.6 * 6.7; return u < 28 ? ROW.y + 12.6 + (u - 16) * 0.72 : ROW.y + 22; };
const front = (o) => ({ x: o.door, z: o.side > 0 ? o.z1 : o.z0, s: o.side });
export const flatOf = (o) => { if (o.falling) return true; let n = 0, open = 0; for (const b of o.bays || []) if (!b.inner) { n++; if (b.open) open++; } return n > 0 && open / n > 0.45; };

export function buildToss(scene, { T, W, phone, mat, d, fx, houses, junk, props, pets, rig, on, cam }) {
  const root = new THREE.Group(), H = (x, z) => W.heightAt(x, z), Q = rng(77), lam = (o) => new THREE.MeshLambertMaterial(o), see = (m) => { m.castShadow = !phone; m.receiveShadow = true; return m; }; root.name = 'deliveries'; scene.add(root);
  // ---------------------------------------------------------------- the houses there are: a front door, and a mailbox of their own
  const boxes = props.list.filter((o) => o.kind === 'mailbox'), stops = [];
  for (const o of houses.list) { if (o.ours || o.shop || o.bun || o.door === undefined) continue; const f = front(o); let box = null, l = 30; for (const b of boxes) { const q = Math.abs(b.p.x - f.x), u = (b.p.z - f.z) * f.s; if (q < 9 && u > 3 && u < 26 && q + u < l) { l = q + u; box = b; } } if (!box) continue; const back = Math.abs(f.z - 26) > 40, n = (back ? 200 : 100) + Math.round((f.x + 140) / 4) * 2 + (f.s > 0 ? 1 : 0); stops.push({ house: o, box, bx: box.p.x, bz: box.p.z, f, no: n, name: `${n} ${back ? 'SECOND STREET' : 'OUR STREET'}` }); }
  const bowl = { stand: true, no: 'ROW 7', name: 'THE BOTTLE BOWL, ROW 7' };
  // a porch at each of them, with a lamp beside the door
  { const P = new Parts(); for (const { f } of stops) { const y = H(f.x, f.z + f.s * 1.2), z = (u) => f.z + f.s * u; for (let k = 0; k < 7; k++) P.box(3.3, 0.05, 0.26, ['#b79a72', '#ab8d65', '#c0a47d'][(Q() * 3) | 0], [f.x, y + 0.085, z(0.24 + k * 0.285)]); P.box(3.36, 0.11, 0.07, '#8a6e4b', [f.x, y + 0.05, z(2.1)]); for (const s of [-1, 1]) P.box(0.07, 0.11, 2, '#8a6e4b', [f.x + s * 1.66, y + 0.05, z(1.08)]); P.box(0.1, 0.16, 0.09, '#2a2724', [f.x + 0.82, y + 1.86, z(0.09)]); P.cyl(0.055, 0.075, 0.16, '#e9e2cc', [f.x + 0.82, y + 1.76, z(0.19)], 8); P.cyl(0.09, 0.03, 0.05, '#2a2724', [f.x + 0.82, y + 1.865, z(0.19)], 8); } root.add(see(P.mesh(mat))); }

  // ---------------------------------------------------------------- what is put out where somebody is waiting
  const halo = canvasTex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 64); q.addColorStop(0, 'rgba(255,226,140,.95)'); q.addColorStop(0.25, 'rgba(255,200,90,.42)'); q.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const glow = (s, o = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false })); m.scale.setScalar(s); return m; };
  const asks = buildAsks(root, { T, W, mat, phone, d, fx, houses, junk, flatOf, glow, broken: (o, x) => panes.has(`${o.x0},${o.z0},${x}`), on: { sound: (k, p) => on.ask_sound?.(k, p), lost: (a, why) => on.lost?.(a, why), horn: () => !!on.horn?.() } });          // (special requests: what is set out for them, and whether a throw did it)
  const redo = (tex, fn) => { const c = tex.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); fn(g, c.width, c.height); tex.needsUpdate = true; };
  const kits = [0, 1, 2].map(() => {
    const g = new THREE.Group(), k = { g, spot: null }; g.visible = false; root.add(g);
    k.matTex = canvasTex(512, 288, () => {}); k.mat = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.035, 0.72), [lam({ color: '#6d5133' }), lam({ color: '#6d5133' }), lam({ map: k.matTex }), lam({ color: '#6d5133' }), lam({ color: '#6d5133' }), lam({ color: '#6d5133' })]); k.mat.receiveShadow = true; g.add(k.mat);
    k.lamp = new THREE.Group(); k.lamp.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff0b8' })), glow(1.7, 0.85)); g.add(k.lamp);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: halo, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.42 })); k.pool = pool; g.add(pool);
    // the number, on a board on top of the mailbox: read from up or down the street
    k.noTex = canvasTex(256, 128, () => {}); const nm = new THREE.MeshBasicMaterial({ map: k.noTex, side: THREE.DoubleSide }); k.no = new THREE.Group(); for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), nm); q.position.x = s * 0.022; q.rotation.y = s * Math.PI / 2; k.no.add(q); } { const P = new Parts(); P.box(0.03, 0.56, 1.06, '#2a1f14', [0, 0, 0]); P.box(0.05, 0.4, 0.05, '#2a1f14', [0, -0.42, 0]); k.no.add(P.mesh(mat)); } const h = glow(2.6, 0.8); k.no.add(h); k.halo = h; g.add(k.no);
    return k;
  });
  const MATS = ['GO AWAY', 'NOT YOU AGAIN', 'WIPE YOUR TIRES', 'WELCOME. SORT OF.', 'WE HEARD YOU', 'NO MONSTER TRUCKS'];
  // the lawn chair and its sign: put together once, taken where it is needed
  const chair = new THREE.Group(); { const P = new Parts(), a = '#b9bec4'; for (const s of [-1, 1]) { P.tube([[s * 0.3, 0.02, 0.28], [s * 0.3, 0.42, -0.22], [s * 0.3, 0.98, -0.42]], 0.017, a, 8, 6); P.tube([[s * 0.3, 0.02, -0.34], [s * 0.3, 0.42, 0.24], [s * 0.3, 0.63, 0.24], [s * 0.3, 0.63, -0.26]], 0.017, a, 8, 6); P.box(0.06, 0.025, 0.5, '#e8e2d2', [s * 0.3, 0.65, 0]); } for (let k = 0; k < 6; k++) P.box(0.6, 0.012, 0.062, k % 2 ? '#f3f0e4' : '#2f9a58', [0, 0.425, -0.2 + k * 0.083]); for (let k = 0; k < 7; k++) P.box(0.6, 0.06, 0.012, k % 2 ? '#f3f0e4' : '#2f9a58', [0, 0.5 + k * 0.072, -0.255 - k * 0.0255, -0.34, 0, 0]); P.box(0.045, 1.7, 0.045, '#8b6844', [0.62, 0.82, -0.1, 0, 0, -0.07]); chair.add(see(P.mesh(mat)));
    const t = canvasTex(512, 300, (g, w, h) => { g.fillStyle = '#c99f66'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,60,25,.16)'; for (let i = 0; i < 24; i++) g.fillRect(0, i * 13, w, 4); g.fillStyle = '#1c1712'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 122px "Marker Felt", "Comic Sans MS", Impact, sans-serif'; g.save(); g.translate(w / 2, 84); g.rotate(-0.03); g.fillText('STILL', 0, 0, w * 0.9); g.restore(); g.save(); g.translate(w / 2, 212); g.rotate(0.02); g.fillText('HUNGRY', 0, 0, w * 0.92); g.restore(); }), q = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.67), lam({ map: t, side: THREE.DoubleSide })); q.position.set(0.66, 1.62, -0.06); q.rotation.z = -0.07; chair.add(q); chair.visible = false; root.add(chair); }
  // whoever is in row 7: all you see is two arms and a piece of cardboard
  const fan = new THREE.Group(); { const t = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#ffe27a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c4261d'; g.lineWidth = 16; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 104px Impact, sans-serif'; g.fillText('ROW 7', w / 2, 84, w * 0.86); g.fillStyle = '#c4261d'; g.font = '900 72px Impact, sans-serif'; g.fillText('SNACKS HERE', w / 2, 180, w * 0.86); }); fan.sign = new THREE.Group(); const q = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); q.position.y = 2.5; q.rotation.y = Math.PI; fan.sign.add(q); const h = glow(6, 0.6); h.position.y = 2.5; fan.sign.add(h); const P = new Parts(); for (const s of [-1, 1]) P.tube([[s * 0.28, 0.2, 0], [s * 0.7, 1.0, 0.03], [s * 1.1, 1.8, 0.02]], 0.085, s > 0 ? '#3a6fb0' : '#3a6fb0', 8, 8); for (const s of [-1, 1]) P.ball(0.12, '#d8a27c', [s * 1.12, 1.86, -0.03], 1); P.ball(0.26, '#d8a27c', [0, 0.55, 0], 2); P.cyl(0.28, 0.3, 0.16, '#c4261d', [0, 0.74, 0], 12); P.box(0.3, 0.03, 0.24, '#c4261d', [0, 0.68, -0.28]); fan.sign.add(see(P.mesh(mat))); fan.add(fan.sign); fan.visible = false; root.add(fan); }
  // a door that opens: the dark behind it, the leaf, and an arm that is as long as it has to be
  const door = new THREE.Group(), leaf = new THREE.Group(), arm = { g: new THREE.Group(), k: 0, to: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), wave: 0 }; { const dark = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 2.02), new THREE.MeshBasicMaterial({ color: '#2a1a0c' })); dark.position.set(0, 1.03, 0.125); door.add(dark); const P = new Parts(); P.box(0.96, 2.04, 0.05, '#3f6b4a', [0.48, 0, 0]); for (const y of [0.5, -0.45]) P.box(0.6, 0.62, 0.065, '#355c3f', [0.48, y, 0]); P.ball(0.045, '#e8c24a', [0.86, 0, 0.05], 1); leaf.add(see(P.mesh(mat))); leaf.position.set(-0.5, 1.03, 0.16); door.add(leaf); door.visible = false; root.add(door);
    const st = canvasTex(64, 64, (g) => { g.fillStyle = '#8a5a9c'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.24)'; for (let k = 0; k < 4; k++) g.fillRect(0, k * 16, 64, 5); }); arm.sleeve = see(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 1, 10, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5), lam({ map: st }))); const H2 = new Parts(); H2.ball(0.1, '#d8a27c', [0, 0, 0.05], 2); for (let k = 0; k < 4; k++) H2.box(0.035, 0.035, 0.15, '#d8a27c', [-0.055 + k * 0.037, 0.01, 0.16, 0.25, 0, 0]); H2.box(0.035, 0.035, 0.1, '#d8a27c', [0.1, 0.02, 0.09, 0, 0.7, 0]); arm.hand = see(H2.mesh(mat)); arm.g.add(arm.sleeve, arm.hand); arm.g.visible = false; root.add(arm.g); }
  // the way it will go: a row of dots, and a ring on the ground (gold = the mat)
  const DOTS = 30, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), DOTS), ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false, fog: false })), M = new THREE.Matrix4(); ring.renderOrder = 6; dots.frustumCulled = false; dots.visible = ring.visible = false; root.add(dots, ring);
  const COL = { mat: '#ffd23a', porch: '#7dff5a', lawn: '#ffffff', roof: '#ff4a2e', window: '#ff4a2e', miss: '#a9a59c', chair: '#ffd23a', ask: '#ffd23a' };

  const s = { list: [], at: 0, aim: null, bag: null, st: 'none', t: 0, zone: '', dog: false, flat: false, up: [], lain: [], idle: 0 }, V = new THREE.Vector3(), E = new THREE.Vector3();
  const now = () => s.list[s.at] || null, spotOf = (q) => { if (!q) return null; if (q.stand) return { x: ROW.x, z: ROW.z, y: stand(ROW.x, ROW.z) }; const f = q.f, u = flatOf(q.house) ? 3.2 : 0.56, x = f.x, z = f.z + f.s * u; return { x, z, y: H(x, z) + 0.1 }; };
  // ---- set out for these, or for nobody
  function set(list, at = 0) {
    if (!at) { for (const m of s.up) root.remove(m); s.up = []; } for (const o of s.lain) o.m.parent?.remove(o.m); s.lain = []; s.idle = 0; asks.clear(); s.list = list; s.at = at; s.st = 'none'; s.aim = null; off(); if (s.bag) { if (s.zone === 'roof' && s.st === 'gone') s.up.push(s.bag); else root.remove(s.bag); s.bag = null; } s.got = false; door.visible = arm.g.visible = false; arm.k = arm.to = 0; chair.visible = fan.visible = false; s.flat = false;
    if (list[at] && !list[at].stand) asks.set(on.ask?.(at), list[at]);
    kits.forEach((k, i) => { const q = list[i]; k.spot = q && !q.stand && i >= at ? q : null; k.g.visible = !!k.spot; if (!k.spot) return; const f = q.f, y = H(f.x, f.z + f.s * 1.2); k.mat.position.set(f.x, y + 0.13, f.z + f.s * 0.56); k.mat.rotation.y = f.s > 0 ? 0 : Math.PI; k.lamp.position.set(f.x + 0.82, y + 1.72, f.z + f.s * 0.19); k.pool.position.set(f.x, y + 0.125, f.z + f.s * 1.4); const T0 = MATS[(q.no * 7 + i) % MATS.length];
      redo(k.matTex, (g, w, h) => { g.fillStyle = '#b98d55'; g.fillRect(0, 0, w, h); for (let n = 0; n < 900; n++) { g.fillStyle = n % 2 ? 'rgba(70,45,18,.18)' : 'rgba(255,230,180,.16)'; g.fillRect(R() * w, R() * h, 2, 9); } g.strokeStyle = '#3a2614'; g.lineWidth = 14; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = '#2a1a0c'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = T0.length > 9 ? [T0.slice(0, T0.lastIndexOf(' ', 11)), T0.slice(T0.lastIndexOf(' ', 11) + 1)] : [T0]; g.font = `900 ${L.length > 1 ? 86 : 118}px Impact, sans-serif`; L.forEach((l, n) => g.fillText(l, w / 2, h / 2 + (n - (L.length - 1) / 2) * 92 + 4, w * 0.8)); });
      redo(k.noTex, (g, w, h) => { g.fillStyle = '#2a1f14'; g.fillRect(0, 0, w, h); g.shadowColor = '#ffc02e'; g.shadowBlur = 20; g.fillStyle = '#ffe48a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 104px Impact, sans-serif'; for (let n = 0; n < 3; n++) g.fillText(q.no, w / 2, h / 2 + 5, w * 0.86); }); });
  }
  const off = () => { dots.visible = ring.visible = false; };

  // ---------------------------------------------------------------- where it goes. Step by step until it meets something: { x, y, z, zone, path, t }
  const inYard = (o, x, z) => { const f = front(o), u = (z - f.z) * f.s, far = Math.abs((now()?.bz ?? f.z + f.s * 12) - f.z) + 0.6; return x > o.x0 - 2.6 && x < o.x1 + 2.6 && u > -0.4 && u < far; };
  function zoneAt(x, y, z) {
    const q = now(); if (!q) return 'miss'; if (q.stand) { const l = Math.hypot(x - ROW.x, z - ROW.z), up = z - ROW.wall; return stand(x, z) === null || up < 0.6 ? 'miss' : l < 1.7 ? 'mat' : l < 5 ? 'porch' : up < 16 ? 'lawn' : 'roof'; }
    const o = q.house, f = q.f, u = (z - f.z) * f.s, wide = T.gigs.mat; if (flatOf(o)) { const l = Math.hypot(x - f.x, u - 3.2); return l < 0.85 * wide ? 'mat' : l < 2.4 ? 'porch' : inYard(o, x, z) || l < 7 ? 'lawn' : 'miss'; }
    if (Math.abs(x - f.x) < 0.74 * wide && u > 0.02 && u < 0.56 + 0.5 * wide) return 'mat'; if (Math.abs(x - f.x) < 1.85 && u > -0.4 && u < 2.3) return 'porch'; return inYard(o, x, z) ? 'lawn' : 'miss';
  }
  const near = []; const roofY = (o, x, z) => { const w = o.x1 - o.x0, dd = o.z1 - o.z0, W2 = w / 2 + 0.35, D2 = dd / 2 + 0.35, lx = Math.abs(x - (o.x0 + o.x1) / 2), lz = Math.abs(z - (o.z0 + o.z1) / 2); return lx > W2 || lz > D2 ? -99 : (o.y || 0) + o.H + 0.1 + Math.min(D2 - lz, W2 - lx) / D2 * Math.min(3, dd * 0.38); };
  function fly(p, v, bait = false) {
    const dt = 1 / 60, path = [[p.x, p.y, p.z]], stadium = !!now()?.stand && !bait, f = {}; let { x, y, z } = p, vx = v.x, vy = v.y, vz = v.z, hit = 0; near.length = 0; for (const o of houses.list) if (Math.abs((o.x0 + o.x1) / 2 - x) < 55 && Math.abs((o.z0 + o.z1) / 2 - z) < 50 && !flatOf(o)) near.push(o);
    for (let n = 1; n < 300; n++) {
      const x0 = x, y0 = y, z0 = z; vy -= G * dt; x += vx * dt; y += vy * dt; z += vz * dt; if (n % 3 === 0) path.push([x, y, z]);
      if (!stadium && !bait) { const k = asks.step(x0, y0, z0, x, y, z, vx, vy, vz, n * dt, f); if (k === 'wall') { const F = now().f; z = F.z + F.s * 0.14; vz = Math.abs(vz) * F.s * 0.14; vx *= 0.35; vy = Math.min(vy, 0.4); continue; } if (k?.go) { [vx, vy, vz] = k.go; y = k.y; continue; } if (k) { path.push([k.x, k.y, k.z]); return { ...k, path, t: n * dt, sprung: f.at }; } }
      if (stadium) { const h = stand(x, z), top = stand(x0, z0); if (h !== null && y < h + 0.05) { if (top === null && y < ROW.y + 1.7) { vx *= -0.2; vz *= -0.25; z = z0; x = x0; continue; } path.push([x, h, z]); return { x, y: h, z, zone: zoneAt(x, y, z), path, t: n * dt }; } }
      else for (const o of near) {
        const r = roofY(o, x, z); if (r < -50) continue; const wall = x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1;
        if (y > (o.y || 0) + o.H + 0.05) { if (y < r) { path.push([x, r, z]); return { x, y: r, z, zone: 'roof', house: o, path, t: n * dt }; } continue; }
        if (!wall) continue; const F = front(o), was = (z0 - F.z) * F.s, by = (o.y || 0) + o.H * 0.55;
        if (was >= -0.02) { if (o === now()?.house) for (const w of o.windows || []) if (Math.abs(x - w) < 0.62 && Math.abs(y - by) < 0.53 && !panes.has(`${o.x0},${o.z0},${w}`)) { path.push([x, y, z]); return { x, y, z: F.z, zone: 'window', house: o, wx: w, path, t: n * dt }; } z = F.z + F.s * 0.12; vz = Math.abs(vz) * F.s * 0.14; vx *= 0.35; vy = Math.min(vy, 0.4); } else { x = x0; z = z0; vx *= -0.15; vz *= -0.15; } if (++hit > 6) vx = vz = 0;
      }
      const g = H(x, z); let deck = 0; if (!stadium) { const q = now(); if (q && !flatOf(q.house) && Math.abs(x - q.f.x) < 1.7) { const u = (z - q.f.z) * q.f.s; if (u > 0 && u < 2.1) deck = 0.11; } } if (y < g + deck) { path.push([x, g + deck, z]); return { x, y: g + deck, z, zone: bait ? 'miss' : zoneAt(x, y, z), path, t: n * dt, wall: hit > 0, sprung: f.at }; }
    }
    return { x, y: H(x, z), z, zone: 'miss', path, t: 5 };
  }
  const panes = new Set(), holes = []; let hole = null;
  // what a window looks like after dinner has been through it: the dark of the room, and what is left of the glass around the edge
  function broken(o, x, y, z, s) {
    hole ||= { g: new THREE.PlaneGeometry(1.24, 1.06), m: new THREE.MeshBasicMaterial({ map: canvasTex(248, 212, (g, w, h) => { const q = g.createRadialGradient(w / 2, h * 0.6, 10, w / 2, h / 2, w * 0.7); q.addColorStop(0, '#4a3520'); q.addColorStop(1, '#17110b'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(200,226,238,.72)'; for (let k = 0; k < 26; k++) { const e = k % 4, a = R(), l = 16 + R() * 46, b = 9 + R() * 16, [px, py, nx, ny] = [[a * w, 0, 0, 1], [w, a * h, -1, 0], [a * w, h, 0, -1], [0, a * h, 1, 0]][e]; g.beginPath(); g.moveTo(px - ny * b, py - nx * b); g.lineTo(px + ny * b, py + nx * b); g.lineTo(px + nx * l + (R() - 0.5) * 14, py + ny * l + (R() - 0.5) * 14); g.closePath(); g.fill(); } g.strokeStyle = '#efe9da'; g.lineWidth = 12; g.strokeRect(5, 5, w - 10, h - 10); }) }) };
    const m = new THREE.Mesh(hole.g, hole.m); m.position.set(x, y, z + s * 0.035); m.rotation.y = s > 0 ? 0 : Math.PI; m.house = o; root.add(m); holes.push(m); while (holes.length > 12) root.remove(holes.shift());
  }

  // ---------------------------------------------------------------- aiming. The throw goes toward the door by itself; how far swings out and back until you let go. A finger or the mouse, once it moves, has it instead
  const REACH = () => (now()?.stand ? 42 : T.gigs.reach), dist = () => { const p = spotOf(now()); return p ? Math.hypot(p.x - d.x, p.z - d.z) : 1e9; }, close = () => !!now() && dist() < REACH() && (!s.lain.length || on.left() > 0), prey = () => on.prey?.() || null, can = () => s.st === 'none' && !!d.big && !d.tank && !(d.over > 0.5) && (close() || !!prey());
  // (what it is aimed at: an animal that wants it (hungry.js), what the customer asked for, or the door)
  const goal = () => asks.aim() || spotOf(now());
  function hold() { if (s.aim || !can()) return false; const q = prey(); s.aim = { t: 0, turn: 0, far: 0, own: false, dx: 0, dy: 0, prey: !!q && (q.first || !close()), at: q }; return true; }
  function drag(dx, dy) { const a = s.aim; if (!a) return; a.dx += dx; a.dy += dy; if (!a.own && Math.hypot(a.dx, a.dy) > 14) { a.own = true; a.far = a.r - (a.base || Math.min(dist(), REACH())); } if (a.own) { a.turn = clamp(a.turn - dx * 0.0032, -0.9, 0.9); a.far = clamp(a.far - dy * 0.055, -20, 16); } }
  // the stick of a controller: slower than a finger, slower still close to the mark, and the mark pulls a little. It helps. It does not do it for you
  function nudge(x, y, dt) { const a = s.aim; if (!a) return; const m = Math.hypot(x, y); if (!m && !a.own) return; const to = a.to, p = a.prey ? a.at : goal(), l = to && p ? Math.hypot(to.x - p.x, to.z - p.z) : 9, near = clamp(1 - (l - 1.2) / 4.5); if (m) { const k = 175 * m ** 0.7 * (1 - 0.5 * near) * dt; drag(x * k, y * k); } if (a.own && near) { const q = 1 - Math.exp(-(m ? 0.9 : 0.5) * near * dt); a.turn -= a.turn * q; a.far -= a.far * q; } }
  function shot() {
    const a = s.aim, p = a.prey ? (a.at = prey() || a.at) : goal(), up = !a.prey && !!now().stand; rig().point('eye', E); let ux = p.x - E.x, uz = p.z - E.z; const l0 = Math.hypot(ux, uz) || 1; ux /= l0; uz /= l0; E.x += ux * 1.15; E.z += uz * 1.15; E.y += 0.1; const base = a.base = Math.hypot(p.x - E.x, p.z - E.z);
    // (out and back in a little over three seconds, slowest round the door)
    const lo = Math.max(2.2, base - (up ? 11 : 9)), hi = base + (up ? 9 : 8), hard = a.prey ? 0 : asks.hard, k = 0.5 - 0.5 * Math.cos(a.t * T.gigs.swing * (hard > 1 ? hard : 1));
    // (aimed by hand at something somebody asked for: your arm is not that steady. Wait for it)
    const sw = a.own && !a.prey ? asks.sway * T.gigs.asks.sway : 0; a.r = a.own ? Math.max(2, base + a.far + Math.sin(a.t * 4.7) * 2.3 * sw) : lo + (hi - lo) * k; const turn = a.turn + Math.sin(a.t * 6.1 + 1) * 0.07 * sw, c = Math.cos(turn), q = Math.sin(turn), dx = ux * c + uz * q, dz = uz * c - ux * q;
    let e = up ? 0.98 : a.prey ? 0.5 : asks.lob || 0.66, dy = p.y - E.y, den = a.r * Math.tan(e) - dy; while (den < 0.6 && e < 1.4) { e += 0.05; den = a.r * Math.tan(e) - dy; } const v = Math.sqrt(G * a.r * a.r / (2 * Math.cos(e) ** 2 * Math.max(0.3, den))), h = v * Math.cos(e), w = T.gigs.lead; V.set(dx * h + d.vx * w, v * Math.sin(e), dz * h + d.vz * w); return fly(E, V, a.prey);
  }
  function release() {
    if (!s.aim) return null; const to = shot(), bait = s.aim.prey, who = s.aim.at?.who; s.aim = null; off(); const m = makeFood(bait ? on.bit() : on.food()); root.add(m); s.many = !bait && !!on.many?.(); s.idle = 0; s.slowed = s.sprung = false; to.bait = bait; to.v = Math.hypot(d.vx, d.vz); s.bag = m; m.position.copy(E); Object.assign(s, { st: 'fly', t: 0, to, vel: V.clone(), from: E.clone(), v: Math.hypot(d.vx, d.vz), zone: '', wait: 0, dog: false }); if (bait) on.fed(who); else { on.thrown(); if (asks.thrown(to)) on.seen(); to.win = asks.judge(to); } return to;
  }
  const drop = () => { s.aim = null; off(); };
  // ---- it has come down
  function landed() {
    const q = now(), to = s.to; if (to.bait) { const m = s.bag; s.bag = null; s.st = 'none'; m.position.set(to.x, to.y + 0.02, to.z); m.rotation.set(0, R() * 6, 0); on.bait(to, m); return; }
    const won = asks.judge(to); if (!won && to.zone === 'ask') to.zone = 'porch'; s.zone = to.zone; s.st = 'lie'; s.t = 0; s.bag.rotation.set(0, R() * 6, to.zone === 'mat' ? 0 : R() < 0.35 ? 1.5 : 0.05); s.bag.position.set(to.x, to.y + (s.bag.rotation.z > 1 ? 0.12 : 0.01), to.z); if (to.gone) s.bag.visible = false; if (won) asks.won(to, s.bag); on.landed(to.zone, to, won);
    if (to.zone === 'window') { s.bag.visible = false; panes.add(`${to.house.x0},${to.house.z0},${to.wx}`); houses.pane?.(to.house, to.wx, q.f.z); broken(to.house, to.wx, (to.house.y || 0) + to.house.H * 0.55, q.f.z, q.f.s); fx.glass(to.x, to.y, to.z, 0, -q.f.s * 2, 60); }
    if (s.many) { s.lain.push({ m: s.bag, zone: to.zone, to, won }); s.bag = null; s.st = 'next'; return; }
    s.wait = q.stand ? 0.5 : { ask: 1.2, mat: 1.3, porch: 1.6, lawn: 5.5 + R() * 3.5, roof: 1.6, window: 1.4, miss: 1e9 }[to.zone] ?? 1.5; s.maybe = lawnDog(to.zone, q);
  }
  const lawnDog = (zone, q) => (zone === 'lawn' && !q.stand && on.dogs?.() && R() < T.gigs.dog ? 1.2 + R() * 1.6 : 1e9);
  // ---- three things in the bag, thrown one at a time: when the last one is down, or you drive off, the best of them is what counts
  const RANK = ['ask', 'mat', 'porch', 'lawn', 'window', 'roof', 'miss'];
  function settle() { const q = now(), rank = (o) => (o.won ? -1 : RANK.indexOf(o.zone)), b = s.lain.reduce((a, o) => (!a || rank(o) < rank(a) ? o : a), null); if (!b) return; s.aim = null; off(); s.lain = s.lain.filter((o) => o !== b); s.bag = b.m; s.to = b.to; s.zone = b.zone; s.st = 'lie'; s.t = 0; s.wait = b.zone === 'miss' ? 1e9 : 0.5; s.maybe = lawnDog(b.zone, q); if (b.zone === 'miss') on.allmissed?.(); }
  const fetchBack = (o) => { s.lain = s.lain.filter((v) => v !== o); root.remove(o.m); on.back(false, o.m.userData.kind); };
  function open(q) { const hatch = s.zone === 'ask' && asks.hatch(); if (hatch) { arm.a.set(hatch.x, hatch.y, hatch.z); return; } const f = q.f, flat = flatOf(q.house), y = H(f.x, f.z + f.s * 0.5); if (!flat) { door.visible = true; door.position.set(f.x, y + 0.02, f.z); door.rotation.y = f.s > 0 ? 0 : Math.PI; leaf.rotation.y = 0; on.bell({ x: f.x, y: y + 1.5, z: f.z }); } arm.a.set(f.x, y + (flat ? 0.15 : 1.15), f.z + f.s * (flat ? 1.4 : -0.1)); }
  function finish(zone) { const v = s.v, z = zone; s.st = 'gone'; s.t = 0; on.done(z, v); }
  const reachTo = (dt) => { arm.k += (arm.to - arm.k) * Math.min(1, dt * (arm.to ? 5 : 4.4)); arm.g.visible = arm.k > 0.02; if (!arm.g.visible) return; const l = arm.a.distanceTo(arm.b) || 1, len = Math.max(0.15, l * arm.k); arm.g.position.copy(arm.a); arm.g.lookAt(arm.b); if (arm.wave > 0) { arm.g.rotateX(-0.7 + Math.sin(arm.wave * 15) * 0.35); arm.wave -= dt; } arm.sleeve.scale.z = len - 0.05; arm.hand.position.z = len - 0.08; };

  // ---------------------------------------------------------------- each frame
  function update(dt, t) {
    const q = now(); asks.update(dt);
    for (const k of kits) if (k.spot) { const b = k.spot.box, gone = b.gone; k.no.visible = true; if (gone) k.no.position.set(k.spot.bx, H(k.spot.bx, k.spot.bz) + 0.75, k.spot.bz); else { V.set(0, 1.62, 0).applyQuaternion(b.q); k.no.position.set(b.p.x, Math.max(H(b.p.x, b.p.z) + 0.45, b.p.y + V.y), b.p.z); } k.halo.material.opacity = 0.62 + 0.25 * Math.sin(t * 4.2); const flat = flatOf(k.spot.house), lit = !flat && !door.visible; k.mat.visible = !flat; k.lamp.visible = !flat; k.pool.visible = lit || !flat; }
    if (q && !q.stand) { const flat = flatOf(q.house); if (flat !== s.flat || flat !== chair.visible) { s.flat = flat; chair.visible = flat; if (flat) { const f = q.f, z = f.z + f.s * 3.2; chair.position.set(f.x, H(f.x, z), z); chair.rotation.y = f.s > 0 ? 0 : Math.PI; } } } else chair.visible = false;
    fan.visible = !!q?.stand; if (fan.visible) { fan.position.set(ROW.x, stand(ROW.x, ROW.z), ROW.z); fan.sign.rotation.z = Math.sin(t * 5) * 0.16; fan.sign.position.y = Math.abs(Math.sin(t * 5)) * 0.2; }
    if (s.aim) { if (d.over > 0.5 || (s.aim.prey ? !prey() && s.aim.t > 0.1 : !now() || dist() > REACH() + 6)) drop(); else { s.aim.t += dt; const to = shot(), P = to.path, blind = !s.aim.prey && asks.blind, g0 = s.aim.at, c = blind ? '#ffffff' : s.aim.prey ? (Math.hypot(to.x - g0.x, to.z - g0.z) < 4 ? '#ffd23a' : '#ffffff') : COL[to.zone] || '#ffffff'; s.aim.to = to; const wide = Math.max(0.9, Math.hypot(cam.position.x - to.x, cam.position.y - to.y, cam.position.z - to.z) / 15); dots.visible = true; ring.visible = !blind; for (let i = 0; i < DOTS; i++) { const u = ((i + (t * 2.2 % 1)) / DOTS) * (P.length - 1), n = Math.min(P.length - 2, Math.floor(u)), f = u - n, a = P[Math.max(0, n)], b = P[Math.max(0, n) + 1] || a, k = (0.8 + 0.4 * i / DOTS) * wide; M.makeScale(k, k, k).setPosition(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f); dots.setMatrixAt(i, M); } dots.instanceMatrix.needsUpdate = true; dots.material.color.set(c); ring.material.color.set(c); ring.position.set(to.x, to.y + 0.06, to.z); const z = (1 + 0.12 * Math.sin(t * 9)) * Math.max(1, wide * 0.8); ring.scale.set(z, 1, z); } }
    if (s.st === 'next') { s.t += dt; if (s.t > 0.7) { if (on.left() > 0) s.st = 'none'; else settle(); } return; }
    if (s.st === 'none' && s.lain.length && !s.aim) { s.idle += dt; const good = s.lain.some((o) => o.zone !== 'miss'), won = s.lain.some((o) => o.won); for (const o of s.lain) if (o.zone === 'miss' && s.idle > 0.8 && !d.air && Math.hypot(d.x - o.m.position.x, d.z - o.m.position.z) < (d.speed < 7 ? 3.6 : 2.4)) { fetchBack(o); break; } if (good && (dist() > (asks.again ? 95 : REACH() + 9) || s.idle > (won ? 11 : 26))) settle(); }
    if (s.st === 'none' || !s.bag && s.st !== 'gone') { if (door.visible && s.st === 'none') { arm.to = 0; reachTo(dt); } return; } s.t += dt;
    if (s.st === 'fly') { const k = Math.min(1, s.t / Math.max(0.05, s.to.t)), P = s.to.path, u = k * (P.length - 1), n = Math.min(P.length - 2, Math.floor(u)), a = P[n], b = P[n + 1] || a, f = u - n; s.bag.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f); if (s.to.sprung && !s.sprung && s.t >= s.to.sprung) { s.sprung = true; asks.sprang({ x: a[0], y: a[1], z: a[2] }); } if (s.to.win && asks.s.a?.c.slow && !s.slowed && s.to.t - s.t < 0.42) { s.slowed = true; on.slow?.(asks.s.a.c.slow); } s.bag.rotation.x += dt * 5.5; s.bag.rotation.z += dt * 1.7; if (k >= 1) landed(); return; }
    if (s.st === 'lie') {
      if (s.zone === 'miss') { if (Math.hypot(d.x - s.bag.position.x, d.z - s.bag.position.z) < (d.speed < 7 ? 3.6 : 2.4) && !d.air) { root.remove(s.bag); s.bag = null; s.st = 'none'; on.back(); } else if (s.t > 60) { root.remove(s.bag); s.bag = null; s.st = 'none'; on.back(true); } return; }
      if (s.t > s.maybe) { s.maybe = 1e9; if (pets.fetch?.(s.bag, q.house, { got() { if (s.st !== 'lie') return false; s.dog = true; s.st = 'dog'; s.t = 0; on.dog(); return true; } })) s.wait += 6; }
      if (s.t > s.wait) { if (q.stand) { on.bell(null); finish(s.zone); return; } open(q); s.st = 'arm'; s.t = 0; } return;
    }
    if (s.st === 'dog') { if (s.t > 2.4) finish('dog'); return; }
    if (s.st === 'arm') {
      leaf.rotation.y += (-1.9 - leaf.rotation.y) * Math.min(1, dt * 9); const kept = s.zone === 'roof' || s.zone === 'window' || (s.zone === 'ask' && !asks.hatch());
      if (kept) { arm.b.set(arm.a.x, arm.a.y + 0.35, arm.a.z + q.f.s * 1.5); arm.to = s.t > 0.35 && s.t < 2.3 ? 1 : 0; if (s.t > 0.4 && s.t < 0.5) arm.wave = 1.8; reachTo(dt); if (s.t > 2.6) finish(s.zone); return; }
      arm.b.copy(s.bag.position); arm.b.y += 0.3; if (!s.got) { arm.to = s.t > 0.35 ? 1 : 0; reachTo(dt); if (arm.k > 0.965) { s.got = true; s.gt = 0; s.tip = arm.b.clone(); for (const o of s.lain) if (o.zone === 'mat' || o.zone === 'porch') o.m.visible = false; on.took({ x: arm.b.x, y: arm.b.y, z: arm.b.z }); } } else { arm.to = 0; arm.b.copy(s.tip); reachTo(dt); arm.g.updateMatrixWorld(true); arm.hand.getWorldPosition(V); s.bag.position.set(V.x, V.y - 0.42, V.z); s.bag.rotation.set(0, s.bag.rotation.y, 0); if (arm.k < 0.09) { s.bag.visible = false; s.got = false; finish(s.zone); } } return;
    }
    if (s.st === 'gone') { arm.to = 0; reachTo(dt); leaf.rotation.y += (0 - leaf.rotation.y) * Math.min(1, dt * 6); if (s.t > 0.9) { door.visible = false; if (s.bag && s.zone !== 'roof') { root.remove(s.bag); s.bag = null; } } }
  }
  return {
    s, stops, bowl, root, asks, goal, prey, settle,
    // (where your head turns while you aim)
    look() { const q = s.aim?.prey && s.aim.at; if (q) return { x: q.x, y: q.y, z: q.z, pitch: -0.2 }; const p = asks.aim(); return p && !asks.blind ? { ...p, pitch: p.y > 4 ? 0.1 : -0.1 - 0.5 * clamp((11.5 - Math.hypot(p.x - d.x, p.z - d.z)) / 5.5) }          /* (right beside the truck: over its roof, or the truck is all there is to see) */ : spotOf(now()); },
    set, hold, drag, nudge, release, drop, can, dist, zoneAt, fly, update, REACH, get now() { return now(); }, target: () => spotOf(now()), inYard: (q, x, z) => !!q?.house && inYard(q.house, x, z), flatOf, panes, chair, fan, arm, door,
    // on to the next house of the same job (what is on a roof stays there until the next job)
    next() { if (s.bag && s.zone === 'roof') s.up.push(s.bag); else if (s.bag) root.remove(s.bag); s.bag = null; s.got = false; set(s.list, s.at + 1); }, restore() { panes.clear(); while (holes.length) root.remove(holes.pop()); },
  };
}
