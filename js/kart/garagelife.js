// Go-kart test: what goes on in our garage in I MUST MONSTER TRUCK! (its walls are garage.js, its size garageplan.js).
// The truck you are not in stands in its bay. The hole you made in the door has a tarp over it, which gets out of your way and comes back
// down behind you, until a tornado wants it. By the door there is a board with a key for each. Drive in, stop, and you get out of one and
// into the other: the one you left is washed and mended, and so is the one you take. In PLEASE DRINK AGAIN none of this is here.
import * as THREE from 'three';
import { DOOR0, DOOR1, G, roofAt, room } from './garageplan.js';
import { LAMPS, LY } from './garage.js';
import { garageWall, keyBoard, keyTag, tarpPaint } from './lettering.js';
import { Parts, canvasTex } from './mesh.js';
import { makeBow } from './reveal.js';
import { game, truckOpened } from './store.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), Z1 = G.z1 + 0.46, NX = 13, NY = 11, TW = 6.9, TH = 5.75, HOOK = { x: 15.08, y: 1.86, z: G.z1 + 0.13 };          // HOOK = the middle of the key board
const paint = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export function buildGarageLife(scene, { d, o, mat, houses, view, fx, sound, phone, heightAt, rigs, park, air, both, on }) {
  const s = { look: '', tarp: 'none', still: 0, done: false, away: 0, dip: 0, swapT: 0, near: false, worn: null, sulk: [], keys: false, pick: -1, blow: 0 }, root = new THREE.Group(); root.visible = false; scene.add(root);
  // the building knocked about: the camera can see through what is not there
  room.gone = (x, y, z) => !!(o.gone || o.falling) || o.bays.some((b) => b.open && Math.abs(b.x - x) < b.half + 0.5 && Math.abs(b.z - z) < b.half + 0.5 && y < G.H);

  // ---------------------------------------------------------------- on the walls: six old posters and a letter. One picture, one mesh
  const inside = new THREE.Group(); root.add(inside);
  { const pos = [], uv = [], nor = [], put = (cell, x, y, z, w, h, face, tilt = 0) => { const c = Math.cos(tilt), q = Math.sin(tilt), U = (cell % 4) / 4, V = 1 - (((cell / 4) | 0) + 1) / 2, P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const u = (a * w * c - b * h * q) / 2, v = (a * w * q + b * h * c) / 2; return face === 'back' ? [x + u, y + v, z] : face === 'west' ? [x, y + v, z - u] : face === 'east' ? [x, y + v, z + u] : [x + u, y, z - v]; }), n = { back: [0, 0, 1], west: [1, 0, 0], east: [-1, 0, 0], up: [0, 1, 0] }[face], T = [[U, V], [U + 0.25, V], [U + 0.25, V + 0.5], [U, V + 0.5]]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P[i]); uv.push(...T[i]); nor.push(...n); } };
    const zb = G.z0 + 0.2, xw = G.x0 + 0.14, xe = G.x1 - 0.3; put(0, 7.0, 4.9, zb, 1.7, 2.27, 'back', 0.03); put(1, 9.25, 5.15, zb, 1.8, 2.4, 'back', -0.02); put(2, 12.2, 5.05, zb, 1.7, 2.27, 'back', 0.02); put(3, 14.4, 4.85, zb, 1.6, 2.13, 'back', -0.05);
    put(5, xw, 5.0, 9.6, 1.9, 2.53, 'west', 0.02); put(4, xw, 4.8, 13.2, 1.8, 2.4, 'west', -0.04); put(6, xe, 4.0, 8.3, 0.75, 1.0, 'east', 0.09); put(6, 15.63, 1.36, 7.35, 0.3, 0.4, 'up', 1.75);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: paint(garageWall()) })); m.receiveShadow = true; inside.add(m); }
  // the work lights: the bulbs, and the light under them on the floor
  { const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff2c0', fog: false }), LAMPS.length), pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(255,226,150,.5)'); q.addColorStop(0.5, 'rgba(255,205,120,.2)'); q.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), LAMPS.length), M = new THREE.Matrix4(); LAMPS.forEach(([x, z], i) => { bulb.setMatrixAt(i, M.makeTranslation(x, LY - 0.02, z)); pool.setMatrixAt(i, M.makeTranslation(x, 0.075 + i * 0.002, z)); }); inside.add(bulb, pool); s.lamps = [bulb, pool]; }

  // ---------------------------------------------------------------- the key board: two hooks, two keys, a tag on each
  const board = new THREE.Group(); board.position.set(HOOK.x, HOOK.y, HOOK.z); root.add(board); const keyMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  { const m = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.36, 0.06), ['x', 'x', 'x', 'x', 'f', 'x'].map((q) => new THREE.MeshLambertMaterial(q === 'f' ? { map: paint(keyBoard()) } : { color: '#6b431d' }))); m.castShadow = m.receiveShadow = true; board.add(m); }
  const keys = ['shaken', 'flip'].map((who, i) => {
    const g = new THREE.Group(), P = new Parts(), hex = who === 'flip' ? '#a6e22e' : '#e8c24a', dark = who === 'flip' ? '#5b2aa0' : '#c4161c'; g.position.set((i - 0.5) * 0.92, 0.2, 0.09); { const H = new Parts(); H.box(0.05, 0.05, 0.16, '#8d9296', [g.position.x, 0.2, 0.09]); H.box(0.05, 0.12, 0.04, '#8d9296', [g.position.x, 0.23, 0.16]); board.add(H.mesh(keyMat)); }
    // the key: a ring, a round head with a cap in it, the shaft and its teeth
    P.add(new THREE.TorusGeometry(0.1, 0.012, 6, 18), '#c9ced1', new THREE.Matrix4().makeTranslation(0, -0.08, 0.02)); P.add(new THREE.CylinderGeometry(0.115, 0.115, 0.035, 18).rotateX(Math.PI / 2), hex, new THREE.Matrix4().makeTranslation(-0.02, -0.27, 0.035)); P.add(new THREE.CylinderGeometry(0.07, 0.07, 0.045, 14).rotateX(Math.PI / 2), dark, new THREE.Matrix4().makeTranslation(-0.02, -0.27, 0.035)); P.box(0.05, 0.3, 0.028, hex, [-0.02, -0.5, 0.035]); for (const [y, w] of [[-0.52, 0.06], [-0.57, 0.04], [-0.62, 0.07]]) P.box(w, 0.028, 0.026, hex, [0.02 + w / 2, y, 0.035]); const m = P.mesh(keyMat); m.castShadow = true; g.add(m);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.6), new THREE.MeshLambertMaterial({ map: paint(keyTag(who)), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })); tag.position.set(0.17, -0.44, 0.075); tag.rotation.z = 0.13; tag.castShadow = true; g.add(tag); { const S = new Parts(); S.box(0.008, 0.16, 0.008, '#e9e4d6', [0.13, -0.13, 0.07, 0, 0, 0.5]); g.add(S.mesh(keyMat)); } board.add(g); return { who, g, w: 0, v: 0, up: 0 };
  });

  // ---------------------------------------------------------------- the tarp: a blue one, with the word DOOR on it. A net of points on strings
  const N = NX * NY, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), pins = new Map(), dx = TW / (NX - 1), dy = TH / (NY - 1), at = (i, j) => j * NX + i, tg = new THREE.PlaneGeometry(TW, TH, NX - 1, NY - 1), tm = new THREE.MeshLambertMaterial({ map: paint(tarpPaint()), side: THREE.DoubleSide, transparent: true }), cloth = new THREE.Mesh(tg, tm); cloth.castShadow = cloth.receiveShadow = true; cloth.frustumCulled = false; cloth.visible = false; scene.add(cloth);
  const hang = () => { pins.clear(); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = at(i, j) * 3, x = G.DX - TW / 2 + i * dx; P[k] = Q[k] = x * 0.985 + G.DX * 0.015; P[k + 1] = Q[k + 1] = G.DH + 0.22 - j * dy - 0.035 * i; P[k + 2] = Q[k + 2] = Z1 + 0.05 * Math.sin(i * 2.1 + j) + j * 0.02; } for (const i of [0, 3, 5, 8, 10, 12]) { const k = at(i, 0) * 3; pins.set(at(i, 0), [P[k] + (i === 12 ? -0.35 : 0), P[k + 1] + (i === 5 ? 0.06 : i === 12 ? -0.28 : 0), Z1 - 0.06]); } for (const [i, j] of [[0, 5], [12, 6]]) { const k = at(i, j) * 3; pins.set(at(i, j), [P[k], P[k + 1], G.z1 + 0.3, 1]); } };          // (the last two are only tape: they let go when it is pulled)
  const links = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { if (i < NX - 1) links.push(at(i, j), at(i + 1, j), dx, 1); if (j < NY - 1) links.push(at(i, j), at(i, j + 1), dy, 1); if (i < NX - 1 && j < NY - 1) links.push(at(i, j), at(i + 1, j + 1), Math.hypot(dx, dy), 0.35, at(i + 1, j), at(i, j + 1), Math.hypot(dx, dy), 0.35); if (j < NY - 2) links.push(at(i, j), at(i, j + 2), dy * 2, 0.12); if (i < NX - 2) links.push(at(i, j), at(i + 2, j), dx * 2, 0.12); }
  const wind = { x: 0, z: 0, up: 0 }; let owed = 0, clock = 0, faded = 1;
  function step(h, who) {
    clock += h; const g = 7.5 * h * h, w = air?.(G.DX, G.z1, wind) || wind, loose = s.tarp === 'off'; for (let p = 0; p < N; p++) {
      const k = p * 3, x = P[k], y = P[k + 1], z = P[k + 2], f = 0.985, j = (p / NX) | 0, sway = (Math.sin(clock * 1.3 + x * 0.6) * 0.5 + Math.sin(clock * 3.1 + y * 1.4 + x) * 0.35) * 0.9 * (0.3 + j / NY); let vx = (x - Q[k]) * f, vy = (y - Q[k + 1]) * f, vz = (z - Q[k + 2]) * f; const v = Math.hypot(vx, vy, vz); if (v > 0.4) { vx *= 0.4 / v; vy *= 0.4 / v; vz *= 0.4 / v; }
      Q[k] = x; Q[k + 1] = y; Q[k + 2] = z; P[k] += vx + w.x * 0.9 * h * h * (loose ? 3 : 1); P[k + 1] += vy - g + (loose ? w.up * 1.6 * h * h : 0); P[k + 2] += vz + (sway + w.z * 0.9 * (loose ? 3 : 1)) * h * h;
    }
    for (let it = 0; it < 5; it++) {
      for (let l = 0; l < links.length; l += 4) { const a = links[l] * 3, b = links[l + 1] * 3, r = links[l + 2], X = P[b] - P[a], Y = P[b + 1] - P[a + 1], Z = P[b + 2] - P[a + 2], q = Math.hypot(X, Y, Z) || 1e-5; if (q < r && links[l + 3] === 1) continue; const e = (q - r) / q * 0.5 * links[l + 3]; P[a] += X * e; P[a + 1] += Y * e; P[a + 2] += Z * e; P[b] -= X * e; P[b + 1] -= Y * e; P[b + 2] -= Z * e; }
      for (const [p, c] of pins) { const k = p * 3; if (c[3] && Math.hypot(P[k] - c[0], P[k + 1] - c[1], P[k + 2] - c[2]) > 0.55) { pins.delete(p); s.tape = 6; continue; } P[k] = c[0]; P[k + 1] = c[1]; P[k + 2] = c[2]; }
    }
    // what is left of the door is behind it, and has corners: it hangs over them, unless somebody is on their way through
    if (!loose && !who.some((c) => Math.abs(c.x - G.DX) < 7 && Math.abs(c.z - Z1) < 4.2)) for (let p = NX; p < N; p++) { const k = p * 3, j = (p / NX) | 0, z = G.z1 + 0.5 + 0.55 * Math.min(1, j / 3); if (P[k + 2] < z && Math.abs(P[k] - G.DX) < 3.7) { P[k + 2] += (z - P[k + 2]) * 0.25; Q[k + 2] = P[k + 2]; } }
    // a truck in it: pushed out of the nearest side of whatever part of the truck that is, and dragged along a little
    for (const c of who) { if (Math.abs(c.x - G.DX) > 8 || Math.abs(c.z - Z1) > 9) continue; const S = Math.sin(c.yaw), C = Math.cos(c.yaw), big = c.big, W = c.tank ? 2.2 : big ? 1.95 : 0.7, L = c.tank ? 4.8 : big ? 3.15 : 1.0, H1 = big ? 2.5 : 0.7, H2 = big ? 3.75 : 1.4, CW = big ? 1.25 : 0.4, CL = big ? 1.5 : 0.5; for (let p = 0; p < N; p++) {
      const k = p * 3, rx = P[k] - c.x, rz = P[k + 2] - c.z, ry = P[k + 1] - c.y, lx = rx * C - rz * S, lz = rx * S + rz * C; if (Math.abs(lx) > W || Math.abs(lz) > L || ry > H2) continue; const cab = Math.abs(lx) < CW && Math.abs(lz) < CL, top = cab ? H2 : H1; if (ry > top) continue; const up = top - ry, side = W - Math.abs(lx), end = L - Math.abs(lz); let nx = lx, nz = lz, ny = 0; if (up < side && up < end) ny = up; else if (end < side + 0.5) nz = Math.sign(lz) * L; else nx = Math.sign(lx) * W; P[k + 1] += ny; P[k] = c.x + nx * C + nz * S; P[k + 2] = c.z - nx * S + nz * C; const f = 0.35; Q[k] += (P[k] - c.vx * h - Q[k]) * f; Q[k + 1] += (P[k + 1] - Q[k + 1]) * f; Q[k + 2] += (P[k + 2] - c.vz * h - Q[k + 2]) * f;
    } }
    for (let p = 0; p < N; p++) { const k = p * 3, y = heightAt(P[k], P[k + 2]) + 0.05; if (P[k + 1] < y) { P[k + 1] = y; Q[k] += (P[k] - Q[k]) * 0.6; Q[k + 2] += (P[k + 2] - Q[k + 2]) * 0.6; } }
  }
  const drawn = () => { const a = tg.attributes.position; a.array.set(P); a.needsUpdate = true; tg.computeVertexNormals(); };
  function hangUp() { s.tarp = 'up'; s.blow = s.tape = 0; hang(); for (let i = 0; i < 150; i++) step(1 / 60, []); cloth.visible = true; drawn(); }

  // ---------------------------------------------------------------- the truck that stays home, and what stops you driving into it
  const parked = { flip: null, shaken: null }; const sulks = (v) => !!parked[v] && s.look === 'truck' && on.vehicle() !== v;
  function home(v) { const p = parked[v] ||= park(v, G.BAYS[v]); p.pose(); s.sulk = s.sulk.filter((q) => q !== v).concat(v); }
  function hits(x, z, r, out) { if (s.look !== 'truck' || x < G.x0 - 2 || x > G.x1 + 2 || z > G.z1 || z < G.z0 - 2) return; for (const v of ['flip', 'shaken']) { if (!sulks(v)) continue; const b = G.BAYS[v], ex = x - b.x, ez = z - b.z, W = 1.9, L = 3.1, px = clamp(ex, -W, W), pz = clamp(ez, -L, L), qx = ex - px, qz = ez - pz, l = Math.hypot(qx, qz); if (l >= r) continue; if (l > 1e-4) out.push({ nx: qx / l, nz: qz / l, depth: r - l, kind: 'metal' }); else { const a = W - Math.abs(ex), c = L - Math.abs(ez); if (a < c) out.push({ nx: Math.sign(ex) || 1, nz: 0, depth: a + r, kind: 'metal' }); else out.push({ nx: 0, nz: Math.sign(ez) || 1, depth: c + r, kind: 'metal' }); } } }

  // ---------------------------------------------------------------- the bow, once it has come out through the door on the front of the truck
  const bow = makeBow(mat); bow.visible = false; scene.add(bow); bow.traverse((m) => { m.castShadow = true; }); const V = new THREE.Vector3(), Qt = new THREE.Quaternion(), Q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.82, 0.22, 0.16));
  // (k = how far from the door to the truck it has got: 1 = it is staying)
  function wear(v, k = 1) { s.worn = v; s.wornK = k; } function bowOn(dt) {
    const v = s.worn, r = v && rigs[v]?.group; bow.visible = !!r && on.vehicle() === v && s.look === 'truck' && !(view.c.mode === 'C' && !view.c.fixed && !view.c.show); if (!bow.visible) return; r.updateMatrixWorld(true); rigs[v].point('engine', V); r.getWorldQuaternion(Qt); s.wob = (s.wob || 0) + dt; const k = s.wornK, e = k * k * (3 - 2 * k); if (k >= 1) { const j = 1 + 0.03 * Math.sin(s.wob * 17) * Math.min(1, d.speed / 12); bow.position.copy(V).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(Qt), 0.3); bow.quaternion.copy(Qt).multiply(Q2); bow.scale.setScalar(1.12 * j); return; }
    bow.position.set(G.DX + (V.x - G.DX) * e, G.DH / 2 + (V.y + 0.3 - G.DH / 2) * e + 3.1 * Math.sin(Math.PI * k), G.z1 + 0.4 + (V.z - G.z1 - 0.4) * e); bow.quaternion.setFromEuler(new THREE.Euler(-0.82 * k - 6.283 * e, 0.22 * k + 0.7 * Math.sin(Math.PI * k), 0.16 * k)); bow.scale.setScalar(2.05 + (1.12 - 2.05) * e);
  }

  // ---------------------------------------------------------------- which game's garage it is, and the state of the door
  function look(id) { s.look = id; o.as = id; const broken = id === 'truck' && truckOpened(); o.state = broken ? 'broken' : 'whole'; houses.dress(o); root.visible = id === 'truck'; if (broken) { hangUp(); } else { s.tarp = 'none'; cloth.visible = false; } s.sulk = []; s.done = false; s.still = 0; if (id !== 'truck') { s.worn = null; for (const v of ['flip', 'shaken']) if (on.vehicle() !== v && rigs[v].group) rigs[v].group.visible = false; } }
  // through the door. (The bits of it fly, the frame is bent, and what is left of it stays)
  function smash(v = 10) {
    o.state = 'broken'; houses.dress(o); const R = Math.random; houses.let2(o, (p) => p.when === 'burst', (p) => { const x = p.cx - G.DX, y = p.cy; return [x * (1.6 + R() * 2.2) + (R() - 0.5) * 3, 1.5 + R() * 4 + Math.max(0, y - 2.2) * (0.6 + R()), v * (0.75 + R() * 0.85) * (1.15 - Math.abs(x) * 0.14), 5 + R() * 8]; }); o.hurt = true;
  }

  // ---------------------------------------------------------------- stopping in here: out of one and into the other
  const dip = document.createElement('div'); dip.id = 'dip'; dip.style.cssText = 'position:fixed;inset:0;z-index:4;background:#0b0907;opacity:0;pointer-events:none;'; document.body.append(dip);
  const other = () => (on.vehicle() === 'shaken' ? 'flip' : 'shaken'), inBay = () => d.x > G.PARK.x0 && d.x < G.PARK.x1 && d.z > G.PARK.z0 && d.z < G.PARK.z1;
  function change() { if (s.swapT) return; s.swapT = 0.0001; s.told = true; sound.sfx?.play?.('truck_shutdown', { volume: 0.6 }); on.closing(); }
  function parking(dt, live) {
    if (s.swapT) { const was = s.swapT; s.swapT += dt; dip.style.opacity = s.swapT < 0.35 ? s.swapT / 0.35 : s.swapT < 1.0 ? 1 : Math.max(0, 1 - (s.swapT - 1.0) / 0.4); if (was < 0.6 && s.swapT >= 0.6) { const v = other(), p = { x: d.x, z: d.z, yaw: d.yaw, speed: 0 }, old = on.vehicle(); on.swap(v, p); if (parked[old]) home(old); s.worn = null; } if (s.swapT > 1.4) { s.swapT = 0; dip.style.opacity = 0; } return; }
    if (!live || o.falling) { s.still = 0; return; } const here = inBay(); if (!here) { s.done = false; s.still = 0; return; } if (s.done) return; s.still = d.speed < 0.5 && !d.air && Math.cos(d.roll || 0) > 0.7 ? s.still + dt : 0; if (s.still > 1.15) { s.done = true; change(); }
  }
  // (the horn, once you have parked: the other one again)
  const honk = () => { if (game.truck && s.done && !s.swapT && inBay() && d.speed < 0.5) { change(); return true; } return false; };

  const cam = new THREE.Vector3();
  function update(dt, live) {
    if (s.look !== 'truck') return; cam.copy(view.cam.position); const l = Math.hypot(cam.x - G.DX, cam.z - G.z1), near = l < (phone ? 75 : 130); s.near = near; root.visible = near; const within = l < 45; inside.visible = near; for (const m of s.lamps) m.visible = within && !o.gone && !o.falling; { const b = o.bays[o.runs[0].bays.length]; board.visible = !b?.open && !o.gone; } inside.visible = near && !o.gone;
    for (const v of ['flip', 'shaken']) if (parked[v] && on.vehicle() !== v) rigs[v].group.visible = near && (l < 60 || !phone);
    // the keys: the one for the truck you are in is not there
    keys.forEach((k, i) => { k.g.visible = s.keys || on.vehicle() !== k.who || !truckOpened(); const want = s.keys && s.pick === i ? 1 : 0; k.up += (want - k.up) * Math.min(1, dt * 10); k.v += (-60 * k.w - 3.2 * k.v) * dt; k.w += k.v * dt; if (want && Math.random() < dt * 2) k.v += (Math.random() - 0.5) * 1.6; k.g.rotation.z = k.w; k.g.position.z = 0.09 + 0.12 * k.up; k.g.scale.setScalar(1 + 0.14 * k.up); });
    bowOn(dt); parking(dt, live);
    if (s.tarp === 'none') return; const S = on.storm?.(); if (s.tarp === 'up' && (o.gone || o.falling || o.torn > 3 || (S && Math.hypot(S.x - G.DX, S.z - G.z1) < S.r * 1.25 + 7))) { s.tarp = 'off'; pins.clear(); sound.cloth?.(); }
    if (s.tarp === 'off' && (s.blow += dt) > 14) { cloth.visible = false; s.tarp = 'gone'; } if (s.tarp === 'gone') return; cloth.visible = near; if (!near || l > 90) return; if (s.tape > 0 && (s.tape -= dt) <= 0 && Math.abs(d.z - Z1) > 6) { for (const [i, j] of [[0, 5], [12, 6]]) if (!pins.has(at(i, j))) pins.set(at(i, j), [G.DX - TW / 2 + i * dx, G.DH + 0.22 - j * dy - 0.035 * i, G.z1 + 0.3, 1]); }
    owed = Math.min(0.05, owed + dt); const h = 1 / 60; let n = 0; while (owed >= h) { owed -= h; step(h, both()); n++; } if (n) drawn();
    // between you and the camera it is a window
    const cross = (cam.z - Z1) * (d.z - Z1) < 0 || Math.abs(cam.z - Z1) < 2.5 || Math.abs(d.z - Z1) < 3.6, want = cross && Math.abs(d.x - G.DX) < 7 && Math.abs(d.z - Z1) < 16 && Math.abs(cam.x - G.DX) < 9 && !view.c.fixed ? 0.3 : 1; faded += (want - faded) * Math.min(1, dt * 6); tm.opacity = faded; tm.depthWrite = faded > 0.95; cloth.castShadow = faded > 0.6;
  }
  // REBUILD: the building is houses.js's business. The tarp is hung up again
  function restore(where) { if (s.look !== 'truck' || (where && !where(G.DX, G.z1))) return 0; if (o.state === 'broken' && s.tarp !== 'none') hangUp(); return 0; }
  return { s, o, look, smash, wear, home, hits, honk, update, restore, hangUp, board, keys, HOOK, parked, sulks, change, roofAt, doors: [DOOR0, DOOR1], get tarp() { return s.tarp; } };
}
