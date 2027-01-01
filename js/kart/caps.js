// Go-kart run: the bottle caps to collect. Real caps from the main game (its metal crown and every brand's printed top),
// floating and slowly turning along the good lines: on the berms, at the top of the jumps, round the clearings, up the
// hill climbs, and in some awkward places. Three are gold and hidden; each of those is found once, for good.
// One draw call for all of them: the ten tops are tiles of one picture.
import { Z1, Z2 } from './streets.js';
import * as THREE from 'three';
import { rng } from './mesh.js';
import * as W from './world.js';
import * as N from './north.js';
import { spot } from './wallride.js';
import { P, wet } from './pond.js';

export const BRANDS = ['cola', 'mini', 'energy', 'decaf', 'golden', 'warm', 'rusty', 'twist', 'diet', 'dioko-kola'];
export const BRAND_COLOR = { cola: '#d9342b', mini: '#ff4fa0', energy: '#8dde1f', decaf: '#8f7ad6', golden: '#ffc81e', warm: '#e58a3c', rusty: '#b0672f', twist: '#2fa8c9', diet: '#e9e4da', 'dioko-kola': '#c81f2d' };
const SHEET = { top: { cx: 302 / 1671, cy: 240 / 941, r: 214 / 1671 }, liner: { cx: 298 / 1671, cy: 699 / 941, r: 166 / 1671 } };      // (where the metal top and the liner are on the cap sheet: js/cap.js)
export const pic = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

// a cap's top, flat, as a picture (also for the flipping caps on the screens)
export function drawTop(x, sheet, top, X, Y, S, gold = false) {
  const t = SHEET.top, r = t.r * sheet.width; x.save(); x.beginPath(); x.arc(X + S / 2, Y + S / 2, S / 2 - 1, 0, 7); x.clip(); x.drawImage(sheet, t.cx * sheet.width - r, t.cy * sheet.height - r, r * 2, r * 2, X, Y, S, S);
  if (gold) { x.globalCompositeOperation = 'multiply'; x.fillStyle = '#ffc52e'; x.fillRect(X, Y, S, S); x.globalCompositeOperation = 'source-over'; const g = x.createRadialGradient(X + S * 0.38, Y + S * 0.32, 0, X + S / 2, Y + S / 2, S * 0.5); g.addColorStop(0, 'rgba(255,250,205,.85)'); g.addColorStop(0.45, 'rgba(255,214,80,.35)'); g.addColorStop(1, 'rgba(190,110,0,.25)'); x.fillStyle = g; x.fillRect(X, Y, S, S); x.fillStyle = '#8a4b00'; x.font = `900 ${S * 0.3}px Impact, "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('GOLD', X + S / 2, Y + S * 0.52); }
  else if (top) { const q = S * 0.78; x.beginPath(); x.arc(X + S / 2, Y + S / 2, q / 2, 0, 7); x.clip(); x.drawImage(top, X + (S - q) / 2, Y + (S - q) / 2, q, q); }
  x.restore();
}

function crown() {
  const F = 21, seg = F * 2, prof = [[0, 0.62], [1.05, 0.61], [1.3, 0.52], [1.45, 0.26], [1.58, 0]], pos = [], uv = [], lin = [], idx = [];
  prof.forEach(([r, y], j) => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, q = r + (r > 1.3 ? (i % 2 ? -0.07 : 0.07) : 0), x = Math.cos(a) * q, z = Math.sin(a) * q; pos.push(x, y - 0.31, z); uv.push(0.5 + x / 3.26, 0.5 - z / 3.26); lin.push(0); } });
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; if (j) idx.push(a, a + 1, b); idx.push(a + 1, b + 1, b); }
  const c = pos.length / 3; pos.push(0, 0.2, 0); uv.push(0.5, 0.5); lin.push(1); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; pos.push(Math.cos(a) * 1.4, 0.2, Math.sin(a) * 1.4); uv.push(0.5 + Math.cos(a) * 0.48, 0.5 - Math.sin(a) * 0.48); lin.push(1); if (i) idx.push(c, c + i, c + i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aLin', new THREE.Float32BufferAttribute(lin, 1)); g.setIndex(idx); g.computeVertexNormals(); g.rotateX(Math.PI / 2); return g;
}

// ---------------------------------------------------------------- where they go
export function placeCaps() {
  const R = rng(4242), out = []; const add = (x, z, up = 0.65, o = {}) => out.push({ x, y: W.heightAt(x, z) + up, z, ...o }), at = (x, y, z, o = {}) => out.push({ x, y, z, ...o });
  // on the banks of the berms, where you want to be
  for (const b of N.berms) for (let i = 6; i < b.p.length - 6; i += 5) { const p = b.p[i], v = b.w - b.bin + 0.72 * (b.bin + b.bout); add(p.x - p.tz * b.side * v, p.z + p.tx * b.side * v, 0.7); }
  // where a kart at a good speed is at the top of each jump (the big ones have a trail of three)
  const jump = (J, v, len = 1, ground) => { const lip = J.h + ground, vy = v * J.h * 0.33 / len, t = vy / 15, u = 0.9 * len; for (const k of J.h > 1.5 ? [0.55, 1.05, 1.7] : [1]) { const q = t * k, s = u + v * q; at(J.x + J.tx * s, lip + vy * q - 7.5 * q * q + 0.55, J.z + J.tz * s); } };
  for (const J of W.jumps) { if (J.name !== 'shed') jump(J, 11.5, 1, 0); } for (const J of N.nJumps) { const g = W.heightAt(J.x - J.tx * 5 * J.len, J.z - J.tz * 5 * J.len); jump(J, J.small ? 10 : 13, J.len, g); }
  // rings in the clearings, lines up the hill climbs, and something waiting at the top
  for (const c of N.clearings) for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; const x = c.x + Math.cos(a) * c.r * 0.55, z = c.z + Math.sin(a) * c.r * 0.55; if (N.trailDist(x, z) > 1) add(x, z); }
  for (const c of N.climbs) { for (const u of [4, 7.5, 11, 14.5, 18]) add(c.x + c.tx * u, c.z + c.tz * u, 0.75); for (const v of [-1.6, 0, 1.6]) add(c.x + c.tx * (c.l + 4) - c.tz * v, c.z + c.tz * (c.l + 4) + c.tx * v); }
  // along the trail's straights, round the yard's loop, the quarry's road, up the street, and over the front lawn
  const along = (P, step, from, to, ok, off = 0) => { for (let i = from; i < to; i += step) { const p = P[i]; if (p && ok(p)) add(p.x - p.tz * off, p.z + p.tx * off); } }, plain = (p) => !N.bermAt(p.x, p.z) && N.nJumps.every((J) => Math.hypot(J.x - p.x, J.z - p.z) > 6);
  along(N.trail, 8, 14, N.trail.length - 12, (p) => plain(p) && !N.berms.some((b) => b.p.includes(p)), 1.1); along(N.ring, 9, 2, N.ring.length, (p) => plain(p) && !N.berms.some((b) => b.p.includes(p)));
  along(W.track, 9, 4, W.track.length, (p) => W.jumps.every((J) => Math.hypot(J.x - p.x, J.z - p.z) > 8)); along(W.spur, 7, 3, W.spur.length, () => true);
  for (let x = -96; x <= 96; x += 13.5) add(x, Z1 + Math.sin(x * 0.12) * 5); for (const [x, z] of [[-16, 15.6], [-9.6, 14.6], [-2, 15], [2.4, 16.8]]) add(x, z);
  // awkward ones: between the trees well off the trail, in the creek, the pond, on a rock ledge, behind the shed
  let n = 0; for (let k = 0; k < 400 && n < 11; k++) { const x = -50 + R() * 92, z = -34 - R() * 96, t = N.trailDist(x, z); if (t < 7.5 || N.clearAt(x, z) > 0 || N.trees.some((q) => Math.hypot(q.x - x, q.z - z) < 1.9) || N.rocks.some((q) => Math.hypot(q.x - x, q.z - z) < q.s + 1.3) || out.some((q) => Math.hypot(q.x - x, q.z - z) < 7)) continue; add(x, z, 0.65, { hard: true }); n++; }
  for (const i of [30, 58, 92]) { const p = N.creek[i]; if (p) add(p.x, p.z, 0.75, { hard: true }); } add(N.pond.x + 3, N.pond.z, 1.3, { hard: true });
  for (const [x, z] of [[-30, -202.5], [-10, -203], [-36, -211], [-6, -15.8], [32.2, -22.6], [-29.4, 7.4]]) add(x, z, 0.7, { hard: true }); for (const p of N.piles) add(p.x, p.z, 0.8);
  // over the hill and down to the stadium
  along(N.hill, 9, 6, N.hill.length - 4, (p) => W.VALLEY.vJumps.every((J) => Math.hypot(J.x - p.x, J.z - p.z) > 8) && W.VALLEY.cars.every((c) => Math.hypot(c.x - p.x, c.z - p.z) > 5), -1.4); for (const J of W.VALLEY.vJumps) jump(J, 13, J.len, W.heightAt(J.x - J.tx * 5 * J.len, J.z - J.tz * 5 * J.len));
  // the rest of the neighborhood: over its jumps, along the second street, across the containers and round the bowl
  const H = W.HOOD; for (const J of H.all) { if (J.name === 'boxes') { for (const x of [71, 75, 89, 93]) at(x, J.h + 0.0, J.z); at(J.x, 4.25, J.z); continue; } const y = J.h + (J.g ? 0.72 : 0.5); for (const [x, u] of J.g ? [[-3.2, 0.75], [0, 1.25], [3.2, 0.75]] : [[-1.6, 0.45], [1.6, 0.45]]) at(J.x + x, y + u, J.z); }
  for (let x = -124; x <= 134; x += 17) add(x, Z2 + Math.sin(x * 0.1) * 5); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; add(H.BOWL.x + Math.cos(a) * 7.6, H.BOWL.z + Math.sin(a) * 7.6); } add(H.BOWL.x, H.BOWL.z); add(H.POOL.x, H.POOL.z + 3, 0.9, { hard: true });
  // the proving grounds: round its road, across the mud, up the hill, and by the things worth shooting at
  { const G = W.GROUNDS, L = G.LOOP, X = G.AT.x; for (let i = 0; i < L.length; i += Math.max(1, Math.round(L.length / 17))) add(X + L[i].x, L[i].z, 1); for (const [x, z] of [[-110, -78], [-99, -72], [-88, -84], [-40, -20], [-30, -26], [30, 30], [5, -20], [122, 34], [110, 40], [128, 8]]) add(X + x, z, 1); }
  // in the corn, where nobody can see them, and out over the creek
  for (const [x, z] of [[-300, 141], [-236, 158], [-352, 118], [-346, 61], [-262, 128]]) add(x, z, 0.8, { hard: true }); for (const [x, y, z] of [[W.CREEK.plank.x, 1.2, W.CREEK.plank.z], [W.CREEK.dock.x + 4.6, 1.2, W.CREEK.dock.z], [194, 2.9, 85]]) at(x, y, z);
  // THE BOTTLENECK: sixty of them, along the line you want through the bends, over the jumps, and in places nobody should be
  { const Q = W.RACE, L = Q.line, m = Q.M, K = Q.K, n0 = out.length, p3 = (i, o, up, y0 = -99) => { const p = L[((i % m) + m) % m], x = p.x - p.tz * o, z = p.z + p.tx * o; at(x, Q.heightR(x, z, y0) + up, z); }, turn = (i) => { const a = L[(i - 5 + m) % m], b = L[(i + 5) % m]; return a.tx * b.tz - a.tz * b.tx; };
    for (let i = 14; i < m - 6; i += 24) { if (i > K.body - 6 && i < K.pond + 24 || i > K.wall + 4 && i < K.wallEnd || i > K.slalom - 6 && i < K.slalomEnd + 7) continue; p3(i, Math.max(-1, Math.min(1, turn(i) * 2.6)) * (L[i].hw - 1.3), 0.65, i > K.bridge && i < K.bridgeEnd ? 99 : -99); }
    const ph = Q.pond; for (const [u, y] of [[-7, 2.1], [-2, 2.7], [3, 2.1]]) at(ph.x + ph.tx * u, y + 0.4, ph.z + ph.tz * u); for (const u of [-22, -30]) { const x = ph.x + ph.tx * u, z = ph.z + ph.tz * u; at(x, Q.heightR(x, z, -99) + 1.9, z); }
    for (const q of [0.25, 0.42, 0.6, 0.78]) { const w = Q.walls.find((o) => o.r), p = spot(w, (w.a0 + (w.a1 - w.a0) * q) * w.r, w.len * 0.72); at(p.x - p.A.dx * 0.6, Q.heightR(p.x - p.A.dx * 2.6, p.z - p.A.dz * 2.6, -99) + p.up + 0.5, p.z - p.A.dz * 0.6); }
    { const w = Q.walls.find((o) => !o.r); for (const a of [-6, 0, 6]) { const p = spot(w, a, w.len); at(p.x, Q.heightR(p.x - p.A.dx * 3, p.z - p.A.dz * 3, -99) + p.up + 1.7, p.z); } }
    const put = (u, v, up, o) => { const p = Q.at(u, v); at(p.x, Q.heightR(p.x, p.z, -99) + up, p.z, o); }, S = Q.stunts, hard = { hard: true }; put(S.SPINE.u, S.SPINE.v, 1.7); put(S.KICK.u, S.KICK.v, 1.6); for (const c of Q.row) at(c.x, 2.7, c.z); { const c = Q.YARD.circle; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; at(c.x + Math.cos(a) * 7.6, Q.heightR(c.x, c.z, -99) + 0.65, c.z + Math.sin(a) * 7.6); } }
    // behind the garage, in the pit box, under the gantry, at the back of a stand, at the bottom of the bottle, in the pond, on the logo
    for (const [u, v] of [[-16, 12], [Q.pit.u, Q.pit.box.v], [17.5, 0], [48, -39], [243, 0], [112, 57 - 6.5], [172, -24], [100, 18], [224, 0]]) put(u, v, 0.7, hard); at(ph.x + ph.tz * 2.4, 0.5, ph.z - ph.tx * 2.4, hard); out.raceway = out.length - n0; }
  out.forEach((c, i) => { c.brand = BRANDS[(i * 7 + (i / 5 | 0)) % BRANDS.length]; });
  // the gold ones
  const B = N.BELT, tx = B.x + Math.cos(B.a) * 7, tz = B.z + Math.sin(B.a) * 7;
  const gold = [{ id: 'conveyor', letter: 'J', x: tx, z: tz - 1.6, y: W.heightAt(tx, tz) + 7.6, where: 'THE TOP OF THE CONVEYOR' }, { id: 'pond', letter: 'E', x: N.pond.x - 6.4, z: N.pond.z - 5.6, y: W.heightAt(N.pond.x - 6.4, N.pond.z - 5.6) + 0.75, where: 'BEHIND THE POND' }, { id: 'shed', letter: 'T', x: W.L.shed.x, z: -11.7, y: 3.75, where: 'THE SHED ROOF' }];
  for (const g of gold) out.push({ ...g, gold: true, brand: 'golden' });
  return out;
}

export async function buildCaps(scene, { phone }) {
  const [sheet, ...tops] = await Promise.all([pic('assets/img/cap-sheet.png'), ...BRANDS.map((b) => pic(`assets/img/kits/${b}-cap.webp`))]);
  const Q = 256, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 768; const x = cv.getContext('2d'), cell = (i) => [(i % 4) * Q, (i / 4 | 0) * Q];
  x.fillStyle = '#a89a86'; x.fillRect(0, 0, 1024, 768);
  if (sheet) { BRANDS.forEach((b, i) => drawTop(x, sheet, tops[i], ...cell(i), Q)); drawTop(x, sheet, null, ...cell(10), Q, true); const l = SHEET.liner, r = l.r * sheet.width; x.drawImage(sheet, l.cx * sheet.width - r, l.cy * sheet.height - r, r * 2, r * 2, ...cell(11), Q, Q); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const list = placeCaps(), geo = crown(), MAX = Math.min(list.length, 90), tile = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2); tile.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aTile', tile);
  const mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aTile; attribute float aLin;').replace('#include <uv_vertex>', '#include <uv_vertex>\n{ vec2 t = aTile; vMapUv = vec2((t.x + (aLin > 0.5 ? 1.0 - uv.x : uv.x)) / 4.0, 1.0 - (t.y + 1.0 - uv.y) / 3.0); }'); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * 0.34;\n#include <opaque_fragment>'); };
  const im = new THREE.InstancedMesh(geo, mat, MAX); im.frustumCulled = false; im.castShadow = !phone; scene.add(im);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); let time = 0, sea = -9; const far = phone ? 55 : 80;
  const dry = () => { for (let k = list.length; k--;) if (list[k].rain) list.splice(k, 1); };
  // one more, falling: they lie where they land for a minute and a half
  function rain(x, y, z) { if (off) return; const brand = BRANDS[(Math.random() * BRANDS.length) | 0]; list.push({ x, y, z, brand, color: BRAND_COLOR[brand], rain: true, t: 0, floor: W.heightAt(x, z) + 0.6, got: false, pop: 0 }); }
  let off = false; function reset(found = []) { dry(); for (const c of list) { c.got = off || (c.gold && found.includes(c.id)); c.pop = 0; } }
  function shut(v) { off = v; reset(); if (v) { im.count = 0; im.visible = false; } }          // (I MUST MONSTER TRUCK!: nobody left any lying about)
  // draw the near ones; hand back any the kart has just driven through
  function update(dt, d, cam, on) {
    if (off) return []; time += dt; let n = 0; const hit = []; if (Math.abs(P.level - sea) > 0.03) { sea = P.level; for (const c of list) if (c.x > 8 && c.x < 42 && c.z < -38 && c.z > -72) { c.dry ??= c.y; c.y = Math.max(c.dry, wet(c.x, c.z) > 0.05 ? sea + 0.45 : -9); } }          // (the beavers' pond: they float up with it)
    for (let k = list.length; k--;) { const c = list[k]; if (!c.rain) continue; c.t += dt; if (c.y > c.floor) c.y = Math.max(c.floor, c.y - 8.5 * dt); if (c.t > 90 || (c.got && c.pop <= 0)) list.splice(k, 1); }
    for (const [i, c] of list.entries()) {
      if (c.got && !(c.pop > 0)) continue; const dx = c.x - cam.x, dz = c.z - cam.z; if (dx * dx + dz * dz > far * far) continue;
      if (on && !c.got) { const ax = c.x - d.x, az = c.z - d.z, ay = c.y - (d.y + 0.55), r = (c.gold ? 1.95 : 1.35) + (d.tank ? 2.6 : d.big ? 1.15 : 0); if (ax * ax + az * az < r * r && ay > -1.5 && ay < (c.gold ? 1.9 : 1.6) + (d.tank ? 2.2 : d.big ? 1.7 : 0)) { c.got = true; c.pop = 0.16; hit.push(c); } }
      if (c.pop > 0) c.pop -= dt; if (n >= MAX) continue;          // (clear: one the camera is about to fly through gets out of its way)
      const k = c.pop > 0 ? 1 + (0.16 - c.pop) * 6 : 1, cy = c.y - cam.y, clear = Math.abs(c.x - d.x) + Math.abs(c.z - d.z) > 5 ? Math.min(1, Math.max(0.001, (Math.sqrt(dx * dx + cy * cy + dz * dz) - 2) / 3)) : 1, sc = (c.gold ? 0.44 : 0.27) * k * clear; e.set(0.12 * Math.sin(time * 1.1 + i), time * (c.gold ? 1.5 : 1.15) + i * 0.7, 0); im.setMatrixAt(n, M.compose(p.set(c.x, c.y + Math.sin(time * 1.9 + i * 0.8) * 0.09, c.z), q.setFromEuler(e), s.setScalar(sc)));
      const t = c.gold ? 10 : BRANDS.indexOf(c.brand); tile.setXY(n, t % 4, t / 4 | 0); n++;
    }
    im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; tile.needsUpdate = true; return hit;
  }
  reset();
  return { list, update, reset, shut, rain, dry, sheet, tops: Object.fromEntries(BRANDS.map((b, i) => [b, tops[i]])), mesh: im };
}
