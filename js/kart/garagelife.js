// Go-kart test: what goes on in our garage in I MUST MONSTER TRUCK! (its walls are garage.js, its size garageplan.js).
// The truck you are not in stands in its bay. The door you drove through has been mended, after a fashion, and opens by itself (garagedoor.js).
// By the door there is a board with a key for each. Drive in, stop, and you get out of one and
// into the other: the one you left is washed and mended, and so is the one you take. The bow off the door is bow.js's. In PLEASE DRINK AGAIN none of this is here.
import * as THREE from 'three';
import { DOOR0, DOOR1, G, roofAt, room } from './garageplan.js';
import { LAMPS, LY } from './garage.js';
import { garageWall, keyBoard, keyTag } from './lettering.js';
import { buildDoor } from './garagedoor.js';
import { Parts, canvasTex } from './mesh.js';
import { buildBow } from './bow.js';
import { poster } from './immt.js';
import { game, truckDoor, truckOpened } from './store.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), HOOK = { x: 15.08, y: 1.86, z: G.z1 + 0.13 };          // HOOK = the middle of the key board
const paint = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export function buildGarageLife(scene, { T, d, o, mat, houses, view, fx, sound, phone, heightAt, rigs, park, air, both, on }) {
  const s = { look: '', still: 0, done: false, away: 0, dip: 0, swapT: 0, near: false, sulk: [], keys: false, pick: -1 }, root = new THREE.Group(); root.visible = false; scene.add(root);
  // the building knocked about: the camera can see through what is not there
  room.gone = (x, y, z) => !!(o.gone || o.falling) || o.bays.some((b) => b.open && Math.abs(b.x - x) < b.half + 0.5 && Math.abs(b.z - z) < b.half + 0.5 && y < G.H);

  // ---------------------------------------------------------------- on the walls: six old posters and a letter. One picture, one mesh
  const inside = new THREE.Group(); root.add(inside);
  { const pos = [], uv = [], nor = [], put = (cell, x, y, z, w, h, face, tilt = 0) => { const c = Math.cos(tilt), q = Math.sin(tilt), U = (cell % 4) / 4, V = 1 - (((cell / 4) | 0) + 1) / 2, P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const u = (a * w * c - b * h * q) / 2, v = (a * w * q + b * h * c) / 2; return face === 'back' ? [x + u, y + v, z] : face === 'west' ? [x, y + v, z - u] : face === 'east' ? [x, y + v, z + u] : [x + u, y, z - v]; }), n = { back: [0, 0, 1], west: [1, 0, 0], east: [-1, 0, 0], up: [0, 1, 0] }[face], T = [[U, V], [U + 0.25, V], [U + 0.25, V + 0.5], [U, V + 0.5]]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P[i]); uv.push(...T[i]); nor.push(...n); } };
    const zb = G.z0 + 0.2, xw = G.x0 + 0.14, xe = G.x1 - 0.3; put(0, 7.0, 4.9, zb, 1.7, 2.27, 'back', 0.03); put(1, 9.25, 5.15, zb, 1.8, 2.4, 'back', -0.02); put(2, 12.2, 5.05, zb, 1.7, 2.27, 'back', 0.02); put(3, 14.4, 4.85, zb, 1.6, 2.13, 'back', -0.05);
    put(5, xw, 5.0, 9.6, 1.9, 2.53, 'west', 0.02); put(4, xw, 4.8, 13.2, 1.8, 2.4, 'west', -0.04); put(6, xe, 4.0, 8.3, 0.75, 1.0, 'east', 0.09); put(6, 15.63, 1.36, 7.35, 0.3, 0.4, 'up', 1.75);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: paint(garageWall()) })); m.receiveShadow = true; inside.add(m); }
  // and one that is bigger than all of them: what this is called, in case anybody forgets
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.55), new THREE.MeshLambertMaterial({ map: poster() })); m.position.set(G.x1 - 0.29, 5.15, 12.1); m.rotation.set(0, -Math.PI / 2, 0.025, 'YXZ'); m.receiveShadow = true; inside.add(m); }
  // the work lights: the bulbs, and the light under them on the floor
  { const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff2c0', fog: false }), LAMPS.length), pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(255,226,150,.5)'); q.addColorStop(0.5, 'rgba(255,205,120,.2)'); q.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), LAMPS.length), M = new THREE.Matrix4(); LAMPS.forEach(([x, z], i) => { bulb.setMatrixAt(i, M.makeTranslation(x, LY - 0.02, z)); pool.setMatrixAt(i, M.makeTranslation(x, 0.075 + i * 0.002, z)); }); inside.add(bulb, pool); s.lamps = [bulb, pool]; }

  // ---------------------------------------------------------------- the key board: two hooks, two keys, a tag on each
  const board = new THREE.Group(); board.position.set(HOOK.x, HOOK.y, HOOK.z); root.add(board); const keyMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  { const m = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.36, 0.06), ['x', 'x', 'x', 'x', 'f', 'x'].map((q) => new THREE.MeshLambertMaterial(q === 'f' ? { map: paint(keyBoard()) } : { color: '#6b431d' }))); m.castShadow = m.receiveShadow = true; board.add(m); }
  const keys = ['shaken', 'flip'].map((who, i) => {
    const g = new THREE.Group(), P = new Parts(), hex = who === 'flip' ? '#a6e22e' : '#e8c24a', dark = who === 'flip' ? '#5b2aa0' : '#c4161c'; g.position.set((i - 0.5) * 0.92, 0.2, 0.09); { const H = new Parts(); H.box(0.05, 0.05, 0.16, '#8d9296', [g.position.x, 0.2, 0.09]); H.box(0.05, 0.12, 0.04, '#8d9296', [g.position.x, 0.23, 0.16]); board.add(H.mesh(keyMat)); }
    // the key: a ring, a round head with a cap in it, the shaft and its teeth
    P.add(new THREE.TorusGeometry(0.1, 0.012, 6, 18), '#c9ced1', new THREE.Matrix4().makeTranslation(0, -0.08, 0.02)); P.add(new THREE.CylinderGeometry(0.115, 0.115, 0.035, 18).rotateX(Math.PI / 2), hex, new THREE.Matrix4().makeTranslation(-0.02, -0.27, 0.035)); P.add(new THREE.CylinderGeometry(0.07, 0.07, 0.045, 14).rotateX(Math.PI / 2), dark, new THREE.Matrix4().makeTranslation(-0.02, -0.27, 0.035)); P.box(0.05, 0.3, 0.028, hex, [-0.02, -0.5, 0.035]); for (const [y, w] of [[-0.52, 0.06], [-0.57, 0.04], [-0.62, 0.07]]) P.box(w, 0.028, 0.026, hex, [0.02 + w / 2, y, 0.035]); const m = P.mesh(keyMat); m.castShadow = true; g.add(m);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.6), new THREE.MeshLambertMaterial({ map: paint(keyTag(who)), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })); tag.position.set(0.17, -0.44, 0.075); tag.rotation.z = 0.13; tag.castShadow = true; g.add(tag); { const S = new Parts(); S.box(0.008, 0.16, 0.008, '#e9e4d6', [0.13, -0.13, 0.07, 0, 0, 0.5]); g.add(S.mesh(keyMat)); }
    // (the one you are about to take has a bright edge, for whoever is choosing with a stick and has nothing to point with)
    const w = 0.257, h = 0.332, rim = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-w, -h], [w, -h], [w, h * 0.6], [w * 0.56, h], [-w * 0.56, h], [-w, h * 0.6]].map((p) => new THREE.Vector2(...p)))), new THREE.MeshBasicMaterial({ color: '#ffd23e', side: THREE.DoubleSide })); rim.position.set(0.17, -0.44, 0.068); rim.rotation.z = 0.13; rim.visible = false; g.add(rim); board.add(g); return { who, g, rim, w: 0, v: 0, up: 0 };
  });

  // ---------------------------------------------------------------- the door, mended (garagedoor.js)
  const door = buildDoor(scene, { T, d, o, houses, fx, sound, phone, view, both, on });

  // ---------------------------------------------------------------- the truck that stays home, and what stops you driving into it
  const parked = { flip: null, shaken: null }; const sulks = (v) => !!parked[v] && s.look === 'truck' && on.vehicle() !== v;
  function home(v) { const p = parked[v] ||= park(v, G.BAYS[v]); p.pose(); s.sulk = s.sulk.filter((q) => q !== v).concat(v); }
  function hits(x, z, r, out) { s.more?.(x, z, r, out); if (s.look === 'truck') door.hits(x, z, r, out); if (s.look !== 'truck' || x < G.x0 - 2 || x > G.x1 + 2 || z > G.z1 || z < G.z0 - 2) return; for (const v of ['flip', 'shaken']) { if (!sulks(v)) continue; const b = G.BAYS[v], ex = x - b.x, ez = z - b.z, W = 1.9, L = 3.1, px = clamp(ex, -W, W), pz = clamp(ez, -L, L), qx = ex - px, qz = ez - pz, l = Math.hypot(qx, qz); if (l >= r) continue; if (l > 1e-4) out.push({ nx: qx / l, nz: qz / l, depth: r - l, kind: 'metal' }); else { const a = W - Math.abs(ex), c = L - Math.abs(ez); if (a < c) out.push({ nx: Math.sign(ex) || 1, nz: 0, depth: a + r, kind: 'metal' }); else out.push({ nx: 0, nz: Math.sign(ez) || 1, depth: c + r, kind: 'metal' }); } } }

  const bow = buildBow(scene, { d, fx, sound, phone, heightAt, air, both, rigs, view });

  // ---------------------------------------------------------------- which game's garage it is, and the state of the door
  function look(id) { s.look = id; o.as = id; const mine = id === 'truck' && truckOpened(); o.state = mine ? 'mended' : 'whole'; houses.dress(o); root.visible = id === 'truck'; door.look(mine, mine && !game.truck ? truckDoor() || {} : null); s.sulk = []; s.done = false; s.still = 0; bow.none(); if (id !== 'truck') { for (const v of ['flip', 'shaken']) if (on.vehicle() !== v && rigs[v].group) rigs[v].group.visible = false; } }
  // through the door. (The bits of it fly, the frame is bent, and what is left of it stays)
  function smash(v = 10) {
    o.state = 'broken'; houses.dress(o); door.first(); const R = Math.random; houses.let2(o, (p) => p.when === 'burst', (p) => { const x = p.cx - G.DX, y = p.cy; return [x * (1.6 + R() * 2.2) + (R() - 0.5) * 3, 1.5 + R() * 4 + Math.max(0, y - 2.2) * (0.6 + R()), v * (0.75 + R() * 0.85) * (1.15 - Math.abs(x) * 0.14), 5 + R() * 8]; }); o.hurt = true;
  }

  // ---------------------------------------------------------------- stopping in here: out of one and into the other
  const DIM = new THREE.Color('#57503f'), LIT = new THREE.Color('#fff2c0');
  const dip = document.createElement('div'); dip.id = 'dip'; dip.style.cssText = 'position:fixed;inset:0;z-index:4;background:#0b0907;opacity:0;pointer-events:none;'; document.body.append(dip);
  const other = () => (on.vehicle() === 'shaken' ? 'flip' : 'shaken'), inBay = () => d.x > G.PARK.x0 && d.x < G.PARK.x1 && d.z > G.PARK.z0 && d.z < G.PARK.z1;
  function change() { if (s.swapT) return; s.swapT = 0.0001; s.told = true; sound.sfx?.play?.('truck_shutdown', { volume: 0.6 }); on.closing(); }
  function parking(dt, live) {
    if (s.swapT) { const was = s.swapT; s.swapT += dt; dip.style.opacity = s.swapT < 0.35 ? s.swapT / 0.35 : s.swapT < 1.0 ? 1 : Math.max(0, 1 - (s.swapT - 1.0) / 0.4); if (was < 0.6 && s.swapT >= 0.6) { const v = other(), p = { x: d.x, z: d.z, yaw: d.yaw, speed: 0 }, old = on.vehicle(); on.swap(v, p); if (parked[old]) home(old); } if (s.swapT > 1.4) { s.swapT = 0; dip.style.opacity = 0; } return; }
    if (!live || o.falling) { s.still = 0; return; } const here = inBay(); if (!here) { s.done = false; s.still = 0; return; } if (s.done) return; s.still = d.speed < 0.5 && !d.air && Math.cos(d.roll || 0) > 0.7 ? s.still + dt : 0; if (s.still > (on.slow?.() ? 2.6 : 1.15)) { s.done = true; change(); }
  }
  // (the horn, once you have parked: the other one again)
  const honk = () => { if (game.truck && s.done && !s.swapT && inBay() && d.speed < 0.5) { change(); return true; } return false; };

  // (you stopped for something else that is in here: gear.js)
  const stay = () => { if (!s.swapT) { s.done = true; s.still = 0; } };
  const cam = new THREE.Vector3();
  function update(dt, live) {
    if (s.look !== 'truck') return; bow.update(dt); door.update(dt); cam.copy(view.cam.position); const l = Math.hypot(cam.x - G.DX, cam.z - G.z1), near = l < (phone ? 75 : 130); s.near = near; root.visible = near; const within = l < 45; for (const m of s.lamps) m.visible = within && !o.gone && !o.falling; s.lamps[0].material.color.copy(DIM).lerp(LIT, door.s.lit); s.lamps[1].material.opacity = door.s.lit; { const b = o.bays[o.runs[0].bays.length]; board.visible = !b?.open && !o.gone; } const shut = door.solid && !door.up && !o.hurt && !room.within(cam.x, cam.z, 0.3); inside.visible = near && !o.gone && !shut;          // (nobody can see in)
    for (const v of ['flip', 'shaken']) if (parked[v] && on.vehicle() !== v) rigs[v].group.visible = near && !shut && (l < 60 || !phone);
    // the keys: the one for the truck you are in is not there
    keys.forEach((k, i) => { k.g.visible = s.keys || on.vehicle() !== k.who || !truckOpened(); const want = s.keys && s.pick === i ? 1 : 0; k.up += (want - k.up) * Math.min(1, dt * 10); k.v += (-60 * k.w - 3.2 * k.v) * dt; k.w += k.v * dt; if (want && Math.random() < dt * 2) k.v += (Math.random() - 0.5) * 1.6; k.g.rotation.z = k.w; k.g.position.z = 0.09 + 0.12 * k.up; k.g.scale.setScalar(1 + 0.14 * k.up); k.rim.visible = !!want; });
    parking(dt, live);
  }
  // REBUILD: the building is houses.js's business, straight after this. The door is as it was the first time it was mended
  const restore = (where) => (s.look === 'truck' ? door.restore(where) : 0);
  return { s, o, look, smash, bow, home, hits, honk, stay, on, update, restore, door, board, keys, HOOK, parked, sulks, change, roofAt, doors: [DOOR0, DOOR1] };
}
