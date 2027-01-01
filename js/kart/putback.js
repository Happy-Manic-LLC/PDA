// Go-kart test: PUT IT BACK. After a tornado the town is everywhere, and somebody has to plow it home. A property that is wrecked has one glowing stretch of
// road in front of it, covered with what used to be the property. Plow most of that and it flies back together behind you (raise.js), trees and poles and
// gnome included, exactly as it was. Keep moving and each one goes up faster, pays more and plays a higher note.
//
// This file is the town: which properties there are, which are wrecked (it looks at one a frame), the stretches, the queue (three at a time), the streets,
// what the landmarks do instead of a house, and the book of it, kept in the browser until the whole town is back. The steel: plow.js. What lies in the
// road: debris.js. It is one of the odd jobs (jobs.js), and the only one that never goes away by itself. Numbers: T.gigs.town (tune.js). Words: config/kart-gigs.json
import * as THREE from 'three';
import { way } from './roads.js';
import { buildDebris } from './debris.js';
import { buildRaise } from './raise.js';
import { shape } from './cows.js';
import { Parts, canvasTex } from './mesh.js';
import { onSwitch, read, write, drop } from './store.js';

const KEY = 'pda.kart.town', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, R = Math.random, rnd = (k = 1) => (R() * 2 - 1) * k, any = (l) => l[(R() * l.length) | 0], sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ACROSS = 5, CELL = 1.2, TODO = 0.05, WRECKED = 0.18, GAP = 14;          // five strips of 1.2 m; how wrecked counts as something to do, and as a wrecked building; how long between two before the tune starts over
const STREETS = { main: { name: 'MAIN STREET', z: 34.8 }, back: { name: 'BACK STREET', z: 113 } };

export function buildPutback(kit) {
  const { scene, T, W, words, d, fx, snd, phone, props, houses, junk, J, plow } = kit, G = () => T.gigs.town, L = houses.list, KIND = words.kinds.find((k) => k.job === 'town'), SAY = KIND.says;
  const s = { on: false, posted: false, told: 0, calm: 0, quiet: 0, look: 0, chain: 0, gap: 99, slow: 0, done: 0, made: 0, parts: { house: [0, 0], mark: [0, 0], row: [0, 0], street: [0, 0] }, clock: 0, storms: 0, hit: false, grey: 0, sun: 0, queue: [], later: [], saved: null, wait: 0, back: [], t: 0, sweep: 0, five: [], streak: [], streets: [], over: false, was: '', last: null, mile: 0 };
  const near = (x, z, r) => Math.abs(x - d.x) < r && Math.abs(z - d.z) < r && Math.hypot(x - d.x, z - d.z) < r, far = (x, z) => Math.hypot(x - d.x, z - d.z), ground = (x, z) => W.heightAt(x, z), at = (x, z, up = 1) => ({ x, y: W.heightAt(x, z) + up, z });

  // ---------------------------------------------------------------- what there is to put back
  const P = [], of = new Map(), add = (o) => { o.i = P.length; Object.assign(o, { st: 'ok', hurt: 0, clear: 0, strip: null, laid: false, done: false }); o.x ??= (o.rect[0] + o.rect[1]) / 2; o.z ??= (o.rect[2] + o.rect[3]) / 2; for (const h of o.houses || (o.houses = [])) of.set(h, o); P.push(o); return o; };
  const mend = (o) => Math.max(0, ...o.houses.map((h) => (h.hurt && h.model ? houses.missing(h) : 0))), box = (...l) => [Math.min(...l.map((h) => h.x0)), Math.max(...l.map((h) => h.x1)), Math.min(...l.map((h) => h.z0)), Math.max(...l.map((h) => h.z1))];
  add({ id: 'home', name: 'HOME', houses: [L[0], L[1]], rect: box(L[0], L[1]), street: 'main', line: [-22, 15, 31.4], pay: 'house', measure: mend });
  for (let i = 2; i < L.length; i++) { const o = L[i]; if ([15, 16, 33].includes(i)) continue; const main = i < 15, z = main ? (o.side > 0 ? 31.4 : 38.2) : o.side > 0 ? 109.6 : 116.4; add({ id: `h${i}`, name: 'A HOUSE', houses: [o], rect: box(o), street: main ? 'main' : 'back', line: [o.x0 - 2, o.x1 + 2, z], pay: 'house', measure: mend }); }
  // the ones that are something else. tick(o, dt) says when it is done; begin(o) starts it
  const BUN = add({ id: 'bun', name: 'SOGGY BUN', houses: [L[16]], rect: box(L[16]), road: ['ring', 18, 44], pay: 'mark', copies: ['bun', 'plank', 'bun', 'brick'], measure: (o) => { const b = kit.bun(); return Math.max(mend(o), b.st.flat ? 1 : b.st.wrecked ? 0.3 : 0); }, style: 1, smash() { kit.bun().collapse(); }, last() { kit.bun().restore(() => true); }, yard() { snd.town.ding(at(-177, 58)); for (let i = 0; i < (phone ? 14 : 34); i++) fx.emit(-177 + rnd(7), ground(-177, 58) + 5 + R() * 3, 58 + rnd(6), rnd(3), 3 + R() * 3, rnd(3), '#f2c14a', 0.09, 1.4, { f: 7 }); } });
  add({ id: 'bakery', name: 'THE BAKERY', houses: [L[33]], rect: box(L[33]), road: ['ring', 48, 66], pay: 'mark', measure: mend, style: 3, roof(o) { const h = L[33], y = ground(o.x, o.z) + h.H; for (let i = 0; i < (phone ? 16 : 44); i++) { const a = R() * 6.28, q = 1.5 + R() * 4; fx.emit(o.x + Math.cos(a) * 3, y + R() * 1.5, o.z + Math.sin(a) * 3, Math.cos(a) * q, 0.6 + R() * 2.2, Math.sin(a) * q, '#f7f2e6', 0.9 + R() * 0.7, 1.5 + R(), { puff: 1, gr: 2.2, a: 0.62, f: 0.3 }); } } });
  add({ id: 'shop', name: 'THE PROVING GROUNDS SHOP', houses: [L[15]], rect: box(L[15]), road: ['serviceE', 10, 41], pay: 'mark', measure: mend, style: 2, spark: 1 });
  add({ id: 'farm', name: 'THE FARM', rect: [-298, -284, 78, 92], road: ['ring', 1893, 1930], pay: 'mark', copies: ['board', 'tin', 'bale', 'plank', 'board', 'bale'], measure: () => { const b = kit.barn(), c = b?.carved; return !b || b.barn.up ? 0 : c && !c.falling ? kit.big.missing(c) : 1; }, smash() { kit.barn()?.fall(null, 0.3, 1); }, begin: farmUp, tick: farmGo });
  add({ id: 'tower', name: 'THE WATER TOWER', rect: [75, 85, -42, -32], line: [60.5, 77, 31.4], pay: 'mark', copies: ['plate', 'pipe', 'plate', 'pipe', 'plank'], measure: () => { const t = kit.water()?.st; return !t ? 0 : t.dir ? 1 : t.legs.some((o) => o.n) ? 0.1 : 0; }, smash() { kit.water()?.topple((R() * 4) | 0); },
    begin(o) { o.secs = Math.max(0.6, kit.water().rise(2.3 / o.pace)); o.t = 0; snd.town.groan(at(80, -37, 10)); }, tick(o, dt) { o.t += dt; if (R() < dt * 40 && o.t < o.secs) { const a = R() * 6.28, r = 4 + R() * 9; fx.emit(80 + Math.cos(a) * r, ground(80, -37) + 0.4, -37 + Math.sin(a) * r, -Math.cos(a) * r * 0.5, 9 + R() * 5, -Math.sin(a) * r * 0.5, '#8fc8e8', 0.14, 1.1, { f: 4 }); } if (!o.thud && o.t >= o.secs) { o.thud = true; snd.town.roof(at(80, -37, 4), 1.3); snd.town.glug(at(80, -37, 12)); shake(80, -37, 2); } return o.t > o.secs + 0.5; } });
  add({ id: 'stadium', name: 'THE STADIUM', rect: [150, 400, -440, -330], x: 250, z: -380, road: null, line: [98, 138, -366.3], pay: 'mark', copies: ['tyre', 'cone', 'tyre', 'tin', 'cone'], measure: () => { const l = show(); return l.length ? clamp((l.filter(junk.astray).length / l.length - 0.3) * 1.6) : 0; }, smash() { for (const c of show()) { junk.fly(c, clamp(c.x + rnd(30), 110, 410), clamp(c.z + rnd(22), -425, -335), 0, R() * 6.28, R() < 0.4 ? 3.14 : 0); c.carry = null; c.dirty = true; } },
    begin(o) { const l = show().filter(junk.astray).sort((a, b) => a.spot.x - b.spot.x); l.forEach((c, i) => junk.tumble(c, i * 0.055)); o.t = 0; o.secs = l.length * 0.055 + 1.1; W.ARENA.FLOOR.fresh(); kit.cheer(1.4); }, tick(o, dt) { o.t += dt; return o.t > o.secs; } });
  add({ id: 'mills', name: 'THE WINDMILLS', rect: [-256, -114, -450, -410], x: -172, z: -430, road: ['ridge', 24, 58], pay: 'mark', copies: ['blade', 'plate', 'pipe', 'blade'], measure: () => { const l = kit.mills()?.list || []; return l.length ? l.filter((o) => !o.rise && (o.mask !== 7 || o.tip || o.fold > 0.2)).length / l.length : 0; }, smash() { kit.mills()?.list.forEach((o, i) => { if (i % 3 !== 1) kit.mills().topple(o, rnd(), rnd()); else kit.mills().fold(o); }); }, begin(o) { let i = 0; for (const m of kit.mills().list) if (kit.mills().rise(m, 2 / o.pace, i * 0.4)) i++; o.t = 0; o.secs = 2 / o.pace + i * 0.4; snd.town.groan(at(o.x, o.z, 8)); }, tick(o, dt) { o.t += dt; return o.t > o.secs + 0.3; } });
  const show = () => junk.list.filter((c) => c.spot.show && c.spot.z < -300), byId = (id) => P.find((o) => o.id === id), todo = () => P.filter((o) => o.st === 'todo'), left = () => P.filter((o) => o.st !== 'ok');
  // whose is this? the nearest of them, if it is near at all
  function lot(x, z) { let m = 24, b = null; for (const o of P) { if (o.id === 'stadium' || o.id === 'mills') { if (x > o.rect[0] && x < o.rect[1] && z > o.rect[2] && z < o.rect[3]) return o; continue; } const [x0, x1, z0, z1] = o.rect, l = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)); if (l < m) { m = l; b = o; } } return b; }
  const lots = new Map(), lotOf = (o, x, z) => { let v = lots.get(o); if (v === undefined) lots.set(o, v = lot(x, z)); return v; };
  const shake = (x, z, k) => { const l = far(x, z); if (l < 60) kit.eye.kick?.(2.1 + k * 1.3 * (1 - l / 60)); };

  // ---------------------------------------------------------------- the stretches, all in one sheet of light a hand above the road
  let sheet = null; const fading = [];
  function samples(o) { const l = []; if (o.road) { const [n, a, b] = o.road, p = way[n].p; for (let q = a; q <= b; q += 1) { let i = p.findIndex((v) => v.s >= q); i = clamp(i < 0 ? p.length - 1 : i, 1, p.length - 1); const A = p[i - 1], B = p[i], k = clamp((q - A.s) / (B.s - A.s || 1)), tx = lerp(A.tx, B.tx, k), tz = lerp(A.tz, B.tz, k), m = Math.hypot(tx, tz) || 1; l.push([lerp(A.x, B.x, k), lerp(A.z, B.z, k), tx / m, tz / m]); } } else { const [a, b, z] = o.line; for (let x = a; x <= b; x += 1) l.push([x, z, 1, 0]); } return l; }
  function paper() {
    const list = P.map((o) => { const l = samples(o); return { o, l, n: (l.length - 1) * ACROSS }; }), N = list.reduce((a, q) => a + q.n, 0), pos = new Float32Array(N * 12), uv = new Float32Array(N * 8), col = new Float32Array(N * 16), idx = []; let k = 0;
    for (const { o, l, n } of list) {
      const S = o.strip = { from: k, n, left: n, on: new Uint8Array(n), x: new Float32Array(n), z: new Float32Array(n), l, seen: false }; const half = ACROSS * CELL / 2; for (let i = 0; i + 1 < l.length; i++) for (let j = 0; j < ACROSS; j++) { const c = k - S.from, v0 = -half + j * CELL, v1 = v0 + CELL; let sx = 0, sz = 0; [[i, v0], [i + 1, v0], [i + 1, v1], [i, v1]].forEach(([a, v], q) => { const [x, z, tx, tz] = l[a], X = x - tz * v, Z = z + tx * v; pos.set([X, ground(X, Z) + 0.07, Z], k * 12 + q * 3); uv.set([a / 4, (v + half) / (2 * half)], k * 8 + q * 2); sx += X / 4; sz += Z / 4; col.set([1, 1, 1, 0], k * 16 + q * 4); }); S.x[c] = sx; S.z[c] = sz; const b = k * 4; idx.push(b, b + 2, b + 1, b, b + 3, b + 2); k++; }
      const m = l[l.length >> 1]; o.sx = m[0]; o.sz = m[1]; o.sr = l.length / 2 + 4;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(idx);
    const t = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,170,30,1)'); q.addColorStop(0.16, 'rgba(255,140,10,.5)'); q.addColorStop(0.84, 'rgba(255,140,10,.5)'); q.addColorStop(1, 'rgba(255,170,30,1)'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,190,50,.62)'; for (let x = -h; x < w + h; x += 64) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 24, h); c.lineTo(x + 24 + h / 2, h / 2); c.lineTo(x + 24, 0); c.lineTo(x, 0); c.lineTo(x + h / 2, h / 2); c.fill(); } c.fillStyle = 'rgba(255,240,180,1)'; c.fillRect(0, 0, w, 9); c.fillRect(0, h - 9, w, 9); }); t.wrapS = THREE.RepeatWrapping;
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m); sheet = { m, t, a: g.attributes.color, lo: 1e9, hi: -1 };
  }
  const tint = (c, a) => { const A = sheet.a.array; for (let q = 0; q < 4; q++) A[c * 16 + q * 4 + 3] = a; sheet.lo = Math.min(sheet.lo, c); sheet.hi = Math.max(sheet.hi, c); };
  function light(o, on) { const S = o.strip; if (!S || !sheet) return; for (let c = 0; c < S.n; c++) { if (on) { S.on[c] = 1; tint(S.from + c, 1); } else if (S.on[c]) { S.on[c] = 0; fading.push([S.from + c, 1]); } } S.left = on ? S.n : 0; S.seen = on; o.clear = on ? 0 : 1; }
  function glow(dt) {
    if (!sheet) return; for (let i = fading.length; i--;) { const f = fading[i]; f[1] -= dt * 4.5; tint(f[0], Math.max(0, f[1])); if (f[1] <= 0) { fading[i] = fading[fading.length - 1]; fading.pop(); } } if (sheet.hi >= 0) { if (sheet.a.updateRanges.length > 12) { sheet.a.clearUpdateRanges(); sheet.a.addUpdateRange(0, sheet.a.array.length); } else sheet.a.addUpdateRange(sheet.lo * 16, (sheet.hi - sheet.lo + 1) * 16); sheet.a.needsUpdate = true; sheet.lo = 1e9; sheet.hi = -1; }
    sheet.m.visible = J.on && !!J.o && J.o.k.job === 'town' || fading.length > 0; if (sheet.m.visible) { sheet.t.offset.x = (sheet.t.offset.x + dt * 0.35) % 1; sheet.m.material.opacity = 0.72 + 0.28 * Math.sin(s.t * 3.4); }
  }

  // ---------------------------------------------------------------- what lies in the road
  const debris = buildDebris(scene, { W, T, phone, houses, junk, d, on: { time: () => s.t, clink: (v, b) => snd.town.clink(v, { x: b.x + b.sin * 4, y: b.y + 0.5, z: b.z + b.cos * 4 }), kick(it, v) { if (s.t > (s.kicked || 0)) { s.kicked = s.t + 0.12; snd.town.clink(0.25 + v * 0.02, it.h); d.pv += rnd(0.12); } }, fell(it, v) { const l = far(it.h.x, it.h.z); if (l < 55 && s.t > (s.fell || 0)) { s.fell = s.t + 0.06; snd.town.fell(clamp(v / 16) * (1 - l / 60), it.h, it.what || it.h.kind); } if (l < 40 && R() < 0.5) fx.emit(it.h.x, it.h.y + 0.1, it.h.z, rnd(1.5), 0.8, rnd(1.5), '#cbbfa8', 0.5, 0.9, { puff: 1, gr: 1.8, a: 0.4, f: -0.1 }); }, car(c, v) { snd.town.roof({ x: c.x, y: c.y || 0, z: c.z }, clamp(0.3 + v / 25)); kit.eye.kick?.(2.2 + v * 0.08); } } });
  plow.feed((b, dt) => debris.push(b, dt)); plow.on.give = (k, b) => debris.burst(k, b);
  // spread over its stretch of road. Near you it is still coming down. (Cars that were blown about are in it too)
  function lay(o, high = true) {
    if (!sheet) paper(); light(o, true); if (o.laid) return; o.laid = true; const S = o.strip, l = S.l, n = l.length - 1, place = (u, v) => { const q = clamp(u) * n, i = Math.min(n - 1, q | 0), k = q - i, [x0, z0, tx, tz] = l[i], [x1, z1] = l[i + 1]; return [lerp(x0, x1, k) - tz * v * 2.7, lerp(z0, z1, k) + tx * v * 2.7]; }, seen = far(o.sx, o.sz) < 95;
    for (const h of o.houses) { houses.make(h); const M = h.model; if (!M.blown) { M.blown = true; M.mesh.geometry.boundingSphere.radius += 34; } } debris.spread(o.id, { list: o.houses, copies: o.copies || [], at: place, high: seen && high ? 16 : 0 });
    if (!seen && o.pay === 'house') { const c = junk.list.find((q) => junk.astray(q) && !q.carry && lotOf(q, q.spot.x, q.spot.z) === o); if (c && R() < 0.6) { const [x, z] = place(0.3 + R() * 0.5, rnd(0.4)); junk.fly(c, x, z, 0, R() * 6.28, 0); c.carry = null; c.dirty = true; } }
  }

  // ---------------------------------------------------------------- putting them back
  const raise = buildRaise({ houses, ground, on: { cue, done: (h) => { const o = of.get(h); if (o && o.houses.every((q) => !q.rising)) complete(o); }, blocked: (h) => inside(h.x0 - 1.4, h.x1 + 1.4, h.z0 - 1.4, h.z1 + 1.4), lost: (h) => { const o = of.get(h); if (o && o.st === 'rise') { if (s.on) complete(o); else o.st = 'ok'; } } } });
  const inside = (x0, x1, z0, z1) => d.x > x0 && d.x < x1 && d.z > z0 && d.z < z1 && d.y < 7;
  let lastStyle = -1, lastGag = '';
  // its stretch is clear: it goes up, as soon as there are fewer than three others going up
  function trigger(o) {
    if (o.st !== 'todo') return; o.st = 'queue'; light(o, false); if (s.gap < GAP && s.chain) s.chain++; else { s.chain = 1; s.streak.length = 0; } s.gap = 0; s.slow = 0; o.step = s.chain; s.streak.push(o); s.queue.push(o); snd.town.go(at(o.sx, o.sz), o.step);
  }
  const rising = () => P.filter((o) => o.st === 'rise').length;
  function launch(o) {
    o.st = 'rise'; o.t = 0; o.thud = false; o.pace = G().speed * Math.min(2.1, 1 + (Math.min(13, o.step || 1) - 1) * 0.09); o.gag = ''; const hi = { x: o.x, y: ground(o.x, o.z) + 9, z: o.z };
    // (one in five has something wrong with it first, and never the same thing twice in a row)
    if (o.houses.length && o.pay === 'house' && R() < G().wrong) { const c = ['roof', 'door', 'cow', 'mail'].filter((g) => g !== lastGag && (g !== 'cow' || freeCow()) && (g !== 'mail' || pal(o))); lastGag = o.gag = any(c); }
    debris.call(o.id, o.houses.length ? hi : o.id === 'farm' ? { x: -291, y: 24, z: 85 } : { ...hi, y: hi.y + 4 }); let style = o.style; if (style === undefined) { do style = (R() * 3) | 0; while (style === lastStyle); lastStyle = style; }
    if (o.houses.length) { if (o.smash && !o.houses[0].hurt) houses.make(o.houses[0]); o.houses.forEach((h, i) => raise.start(h, { pace: o.pace, style: i ? 2 : style, gag: !i && (o.gag === 'roof' || o.gag === 'door') ? o.gag : '' })); } else o.begin(o); o.yarded = false; o.sung = false;
  }
  // what raise.js says is happening to a house, as it happens
  function cue(h, what, job, x, z, name) {
    const o = of.get(h); if (!o) return; const p = at(x ?? o.x, z ?? o.z, 1.5), T1 = snd.town; if (what === 'lift') T1.lift(at(o.x, o.z, 2), o.pace); else if (what === 'wall') { T1.wall(p); shake(p.x, p.z, 1.1); puffs(p.x, p.z, 4); } else if (what === 'clack') { T1.clack(p); if (o.spark) fx.spark(p.x, p.y + R() * 2, p.z, 9, '#9fd8ff'); } else if (what === 'pane') T1.pane(p); else if (what === 'door') T1.door(p); else if (what === 'spin') T1.spin(at(o.x, o.z, 8), o.pace);
    else if (what === 'roof') { T1.roof(at(o.x, o.z, 4), 1); shake(o.x, o.z, 2.6); puffs(o.x, o.z, phone ? 8 : 16, h); o.roof?.(o); } else if (what === 'hmm') T1.hmm(at(o.x, o.z, 5)); else if (what === 'brick') T1.brick(p); else if (what === 'thing') T1.thing(p, name); else if (what === 'yard') yard(o); else if (what === 'light') { lamp(o, 1); sing(o); }
  }
  function puffs(x, z, n, h = null) { if (far(x, z) > 75) return; for (let i = 0; i < n; i++) { const a = i / n * 6.283, X = h ? clamp(x + Math.cos(a) * 9, h.x0 - 0.4, h.x1 + 0.4) : x + rnd(1.5), Z = h ? clamp(z + Math.sin(a) * 9, h.z0 - 0.4, h.z1 + 0.4) : z + rnd(1.5); fx.emit(X, ground(X, Z) + 0.2, Z, Math.cos(a) * 2.2, 0.6 + R(), Math.sin(a) * 2.2, '#dccfb8', 0.7, 1.1, { puff: 1, gr: 2.4, a: 0.45, f: -0.1 }); } }
  const sing = (o) => { if (o.sung) return; o.sung = true; snd.town.note(o.step || 1, at(o.x, o.z, 3)); };
  // the lights: one window while the street is not finished, all of them together when it is
  function lamp(o, n) { if (!o.street) n = 2; for (const h of kit.power()?.lamps || []) if (of.get(h.o) === o) { h.dim = n < 2; h.on = true; h.t = n < 2 ? 0.25 : 0.5; } if (n < 2) snd.town.light(at(o.x, o.z, 2)); }
  // everything round it: mailbox, fence, hedge, cars, gnome
  const springs = [];
  function yard(o, all = false) {
    if (o.yarded && !all) return; o.yarded = true; const mine = all ? () => true : (x, z) => lot(x, z) === o; let box2 = null; if (o.gag === 'mail') { const q = pal(o), a = mail(o), b = q && mail(q); if (a && b) { box2 = a; props.hop(a, b.sp, 0.6); props.hop(b, a.sp, 0.6); later(3, () => { snd.town.hmm(at(o.x, o.z, 2)); }); later(3.5, () => { for (const m of [a, b]) props.tumble(() => true, { who: (k) => k === m, spread: 0 }); }); } }
    const n = props.tumble(mine, { who: box2 ? (k) => k !== box2 : null }); if (n) snd.town.things(at(o.x, o.z), n); kit.brush()?.spring(mine); kit.boards.restore(mine); kit.breaks.restore(mine); for (const q of W.softs) if (q.flat && mine(q.x, q.z)) { q.flat = false; springs.push([q, 0]); } for (const t of kit.timber.trees) if (mine(t.x, t.z)) kit.timber.rise(t, R() * 0.4); for (const q of kit.power()?.poles || []) if (mine(q.x, q.z)) kit.power().raise(q, R() * 0.3);
    let i = 0; for (const c of junk.list) if (junk.astray(c) && !c.spot.show && mine(c.spot.x, c.spot.z) && junk.tumble(c, 0.1 + i * 0.16)) i++; if (o.id === 'home' || all) kit.garage?.restore(); if (o.gag === 'cow') porch(o); o.yard?.(o);
  }
  const mail = (o) => props.list.find((p) => p.kind === 'mailbox' && lotOf(p, p.sp.x, p.sp.z) === o), pal = (o) => P.find((q) => q !== o && q.street === o.street && q.done && q.st === 'ok' && q.houses[0]?.side === o.houses[0]?.side && Math.abs(q.x - o.x) < 46 && mail(q)) || null;
  const later = (t, fn) => s.later.push({ t, fn });

  // ---------------------------------------------------------------- cows: on the porch, in the barn, and under a parachute
  const freeCow = () => (kit.cows()?.cows || []).find((c) => !c.carry && !c.drop && c.st !== 'hung' && far(c.x, c.z) > 60), hang = (c, x, y, z, yaw) => { Object.assign(c, { st: 'hung', carry: null, drop: null, x, y, z, yaw, head: 0, legs: 0, lie: 0, roll: 0, tilt: 0, squash: 0.6 }); return c; };
  function porch(o) {
    const c = freeCow(), h = o.houses[0]; if (!c) return; const x = h.door ?? o.x, z = (h.side > 0 ? h.z1 : h.z0) + h.side * 1.7, y = ground(x, z) + 0.12; hang(c, x, y, z, h.side > 0 ? 0.5 : 2.6); kit.cows().moo(c, 1.4, true); puffs(x, z, 6); let t = 0; s.back.push((dt) => { t += dt; c.squash *= Math.exp(-7 * dt); c.head = 0.1 + 0.1 * Math.sin(t * 3); if (t > 2.4) { if (!c.up1) { c.up1 = 1; snd.town.spin(at(x, z, 2), 1.6); kit.cows().moo(c, 1); } c.y += dt * (t - 2.4) * 34; c.yaw += dt * 9; c.legs = 0.6; c.ph += dt * 14; } if (t > 3.9) { c.up1 = 0; kit.cows().home(c); return true; } return false; });
  }
  // the barn comes down where the animals are standing. It thinks about it, and then it does it properly
  function farmUp(o) {
    const B = kit.barn(), g = B.root; B.restore(); o.y0 = W.lieOf ? W.lieOf(-291, 85) : g.position.y; o.y0 = g.position.y; o.t = 0; o.ph = 0; o.r0 = g.rotation.y; g.position.y = o.y0 + 24; g.scale.setScalar(0.02); const l = (kit.cows()?.cows || []).filter((c) => !c.carry && !c.drop && c.st !== 'hung').sort((a, b) => Math.hypot(a.hx + 291, a.hz - 85) - Math.hypot(b.hx + 291, b.hz - 85)).slice(0, 4); o.herd = l; l.forEach((c, i) => { const x = -291 + [-4.2, 3.6, -1.2, 5][i], z = 85 + [5.2, 5.6, 4.6, -3][i]; hang(c, x, ground(x, z), z, [0.2, -0.3, 0.9, 1.6][i]); puffs(x, z, 3); }); snd.town.spin(at(-291, 85, 18), 0.7);
  }
  function farmGo(o, dt) {
    const B = kit.barn(), g = B.root; if (inside(-300, -282, 75, 95)) { shove(0, -1); return false; } o.t += dt * Math.min(1.5, o.pace); const t = o.t, up = 1.42; for (const c of o.herd) { c.squash *= Math.exp(-6 * dt); c.head = t > 1.5 && t < 2.5 ? 0.25 : 0.05; }
    if (t < 1) { const k = t; g.scale.setScalar(Math.max(0.02, sst(0, 1, k))); g.rotation.y = o.r0 + (1 - k) * 7; g.position.y = o.y0 + 24; } else if (t < 1.5) { const k = (t - 1) / 0.5; g.scale.setScalar(1); g.rotation.y = o.r0; g.position.y = o.y0 + lerp(24, up, k * k); }
    else if (t < 2.5) { if (!o.ph) { o.ph = 1; snd.town.roof(at(-291, 85, 2), 1.2); shake(-291, 85, 3); puffs(-291, 92, 10); for (const c of o.herd) { c.squash = 1; kit.cows().moo(c, 1.6, true); } } const k = (t - 1.5); g.position.y = o.y0 + up + Math.abs(Math.sin(k * 11)) * 0.18 * (1 - k); g.rotation.z = Math.sin(k * 17) * 0.035 * (1 - k * 0.7); }
    else if (t < 2.9) { const k = sst(0, 1, (t - 2.5) / 0.4); g.rotation.z = 0; g.position.y = o.y0 + lerp(up, 3.4, k); if (o.ph === 1) { o.ph = 2; snd.town.hmm(at(-291, 85, 3)); } } else if (t < 3.35) { const k = (t - 2.9) / 0.45; g.position.y = o.y0 + 3.4 * (1 - k * k); } else { g.position.y = o.y0; g.rotation.set(0, o.r0, 0); g.scale.setScalar(1); g.updateMatrixWorld(true); if (o.ph !== 3) { o.ph = 3; snd.town.roof(at(-291, 85, 2), 1.5); snd.town.wall(at(-291, 90, 2)); shake(-291, 85, 4); puffs(-291, 92, 18); drops(o); } return t > 3.7; }
    return false;
  }
  // the cows, last, one by one
  let canopy = null; const chutes = [], MC = new THREE.Matrix4(), QC = new THREE.Quaternion(), EC = new THREE.Euler(), SC = new THREE.Vector3(), PC = new THREE.Vector3(), MAX = phone ? 5 : 9;
  function drops(o) {
    if (!canopy) { const Q = new Parts(); for (let i = 0; i < 10; i++) Q.add(new THREE.SphereGeometry(2.15, 3, 6, i * 0.62832, 0.62832, 0, 1.25).scale(1, 0.72, 1), i % 2 ? '#f4efe2' : ['#d8352a', '#2f6fc0', '#e8b21e'][(i >> 1) % 3], [0, 3.1, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; Q.tube([[Math.cos(a) * 2, 3.6, Math.sin(a) * 2], [Math.cos(a) * 0.35, 1.5, Math.sin(a) * 0.5]], 0.018, '#e9e2cf', false, 1, 3); } canopy = new THREE.InstancedMesh(Q.bake(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), MAX); canopy.frustumCulled = false; canopy.castShadow = !phone; scene.add(canopy); }
    const all = kit.cows()?.cows || [], l = [...o.herd, ...all.filter((c) => !o.herd.includes(c) && !c.carry && !c.drop && c.st !== 'hung' && Math.hypot(c.x - c.hx, c.z - c.hz) > 26)].slice(0, MAX); l.forEach((c, i) => chutes.push({ c, t: -0.6 - i * 1.15, i, y: 30 + R() * 5, go: false, a: R() * 6 })); o.herd = [];
  }
  function falling(dt) {
    if (!chutes.length) return; canopy.count = MAX; for (let i = 0; i < MAX; i++) { const h = chutes.find((q) => q.i === i), c = h?.c; if (!h) { canopy.setMatrixAt(i, MC.makeScale(0, 0, 0)); continue; } h.t += dt; if (h.t < 0) { canopy.setMatrixAt(i, MC.makeScale(0, 0, 0)); continue; }
      const g = ground(c.hx, c.hz); if (!h.go) { h.go = true; hang(c, c.hx, g + h.y, c.hz, R() * 6.28); snd.town.flap(at(c.hx, c.hz, h.y)); if (i % 2 === 0) kit.cows().moo(c, 1.2); } if (!h.down) { const y = g + h.y - h.t * 6.2, w = Math.sin(h.t * 1.7 + h.a) * Math.min(1, (y - g) / 6); c.x = c.hx + w * 1.3; c.z = c.hz + Math.cos(h.t * 1.3 + h.a) * 0.5 * Math.min(1, (y - g) / 6); c.y = Math.max(g, y); c.roll = w * 0.16; c.legs = 0.35; c.ph += dt * 4; c.yaw += dt * 0.35; h.cx = c.x; h.cz = c.z; if (y <= g) { h.down = s.t; Object.assign(c, { y: g, st: 'wobble', t: 0, squash: 1, roll: 0, tilt: 0 }); kit.cows().moo(c, 1.3); snd.town.thing(at(c.x, c.z), 'bed'); puffs(c.x, c.z, 5); } }
      const e = h.down ? clamp((s.t - h.down) / 1.1) : 0, open = Math.min(1, h.t * 3.5), S1 = open * (1 + e * 0.35); EC.set(0, h.a, (h.down ? 0 : c.roll * 1.4) + e * 0.5); MC.compose(PC.set(h.cx + e * 1.2, (h.down ? g : c.y) + e * 0.05, h.cz), QC.setFromEuler(EC), SC.set(S1, Math.max(0.01, open * (1 - e)), S1)); canopy.setMatrixAt(i, MC); if (e >= 1) { canopy.setMatrixAt(i, MC.makeScale(0, 0, 0)); chutes.splice(chutes.indexOf(h), 1); } }
    canopy.instanceMatrix.needsUpdate = true; canopy.visible = true; if (!chutes.length) canopy.visible = false;
  }
  function shove(x, z) { const v = d.vx * x + d.vz * z; if (v < 6) { d.vx += x * 0.9; d.vz += z * 0.9; } }

  // ---------------------------------------------------------------- it is back. What that is worth
  const earn = (k, n) => { const q = s.parts[k]; q[0]++; q[1] += n; s.made += n; kit.back.earn(n); };
  function complete(o) {
    if (o.st !== 'rise') return; if (!o.yarded) yard(o); sing(o); o.last?.(o); o.st = 'ok'; o.done = true; o.safe = s.t + 5; o.told = false; const first = !o.paid; o.paid = true; o.heal = 2; o.hurt = 0; o.laid = false; for (const h of o.houses) h.hard = J.on; const P1 = KIND.pays, extra = Math.min(P1.most, Math.max(0, (o.step || 1) - 1));
    // (it pays the first time. If you knocked it down again yourself, that one is on you)
    if (first) { s.done++; earn(o.pay, P1[o.pay]); if (extra) earn('row', extra); kit.note(`${o.name === 'A HOUSE' ? 'BACK' : o.name} +$${P1[o.pay] + extra}${(o.step || 1) > 1 ? `   ${o.step} IN A ROW` : ''}`); snd.coin?.(); } else kit.note(`${o.name === 'A HOUSE' ? 'BACK' : o.name} AGAIN. $0`);
    s.five.push(s.clock); while (s.five.length > 5) s.five.shift(); if (s.five.length === 5 && s.five[4] - s.five[0] <= 30) kit.back.dare('fivein30');
    if (o.street && !P.some((q) => q.street === o.street && q.st !== 'ok')) street(o.street); const n = P.filter((q) => q.done).length, of1 = n + left().length; SAY.during.forEach((t, i) => { if (i >= s.mile && of1 > 3 && n / of1 > (i + 1) / (SAY.during.length + 1.6)) { s.mile = i + 1; kit.beep(t); } });
    save(); if (!left().length && !s.hit) finish();
  }
  // a whole street: its lights, all at once
  function street(key) {
    const l = P.filter((q) => q.street === key), did = l.filter((q) => q.done); if (did.length < 3) { for (const q of did) lamp(q, 2); return; } const S = STREETS[key]; for (const q of kit.power()?.poles || []) if (Math.abs(q.z - S.z) < 30) kit.power().raise(q, R() * 0.3); later(0.5, () => { for (const q of l) lamp(q, 2); snd.town.hum(at(d.x, S.z)); snd.town.chord(); }); const pay = !s.streets.includes(key); if (pay) { s.streets.push(key); earn('street', KIND.pays.street); } kit.shout(`${S.name} IS BACK`, pay ? `THE LIGHTS ARE ON. SOMEBODY IS HOME. +$${KIND.pays.street}` : 'AGAIN', 3); kit.cheer(0.6); kit.gear?.unlock('plow'); const lately = s.streak.filter((q) => q.street === key); if (lately.length >= did.length && did.length >= 5) kit.back.dare('streetrun');
  }
  function finish() {
    if (s.over) return; s.over = true; later(2.2, () => {
      // (and everything else there is, wherever it got to)
      yard({ gag: '', id: '', x: d.x, z: d.z }, true); for (const h of L) if (h.hurt && !h.rising) houses.whole(h); debris.drop(); junk.bits.clear(); kit.rest(); kit.power()?.birds.reset(); s.sun = 1; snd.town.bells(); for (let i = 0; i < 16; i++) later(i * 0.14, () => kit.heal(() => true, 0.74)); later(2.4, () => { if (kit.storm().S.stage !== 'down') kit.healed(); }); later(1.6, () => { for (const h of kit.power()?.lamps || []) if (!h.on || h.dim) { h.on = true; h.dim = false; h.t = 0.3 + R() * 0.5; } }); if (J.o?.k.job === 'town') { if (s.done > 2) kit.gear?.unlock('plow'); kit.shout('THE TOWN IS BACK', `EVERY LAST GNOME. +$${KIND.pays.town}`, 4); if (!s.storms) kit.back.dare('beatstorm'); } later(1.2, () => kit.beep(SAY.done));
      const o = J.o?.k.job === 'town' ? J.o : null, Q = s.parts, made = s.made; if (o) { const m = Math.floor(s.clock / 60), sec = String(Math.floor(s.clock % 60)).padStart(2, '0'), lines = [[`HOUSES, ${Q.house[0]}`, Q.house[1]]]; if (Q.mark[0]) lines.push([`LANDMARKS, ${Q.mark[0]}`, Q.mark[1]]); if (Q.row[1]) lines.push(['IN A ROW', Q.row[1]]); if (Q.street[0]) lines.push(['WHOLE STREETS', Q.street[1]]); lines.push(['THE WHOLE TOWN', KIND.pays.town]); kit.done({ lines, stars: 5, why: 'town', paid: made, how: 'town', big: true, wait: 4.5, time: `${m}:${sec}` }); s.last = { secs: s.clock, made: made + KIND.pays.town, n: s.done }; }
      close();
    });
  }
  // it is off the list, for whatever reason
  function close() { s.on = s.posted = false; s.queue.length = 0; s.streak.length = 0; for (const o of P) { o.done = o.laid = o.paid = o.told = false; o.safe = 0; o.st = 'ok'; if (o.strip?.seen) light(o, false); } s.streets = []; Object.assign(s, { done: 0, made: 0, clock: 0, storms: 0, hit: false, mile: 0, chain: 0, parts: { house: [0, 0], mark: [0, 0], row: [0, 0], street: [0, 0] }, five: [], calm: 0, quiet: 0 }); s.saved = null; try { drop(KEY); } catch { /* private mode */ } later(0.1, () => { s.over = false; }); }
  function save() { if (!s.on) return; try { write(KEY, JSON.stringify({ left: left().map((o) => o.id), was: P.filter((o) => o.done).map((o) => o.id), paid: P.filter((o) => o.paid).map((o) => o.id), streets: s.streets, done: s.done, made: s.made, parts: s.parts, clock: Math.round(s.clock), storms: s.storms, mile: s.mile })); } catch { /* private mode */ } }

  // ---------------------------------------------------------------- wrecking it (after a reload, and for the panel)
  function wreck(o) {
    const mine = (x, z) => lot(x, z) === o; for (const h of o.houses) if (!(houses.missing(h) > 0.3)) houses.ruin(h); o.smash?.(o); if (o.id === 'stadium' || o.id === 'mills') return;
    for (const p of props.list) if (lotOf(p, p.sp.x, p.sp.z) === o && R() < (phone ? 0.35 : 0.6) && p.p.y > -5) props.fling(p, rnd(11), 4 + R() * 6, rnd(11)); for (const t of kit.timber.trees) if (mine(t.x, t.z) && R() < 0.6) { const a = R() * 6.28; kit.timber.blow(t, Math.cos(a), Math.sin(a), true); } for (const q of kit.power()?.poles || []) if (!q.st && mine(q.x, q.z) && R() < 0.5) kit.power().snap(q, rnd(), rnd(), 9, { quiet: true });
    for (const q of W.softs) if (mine(q.x, q.z) && R() < 0.5) q.flat = true; for (const c of junk.list) if (!c.drive && !c.carry && !c.spot.show && !c.spot.traffic && !c.spot.spare && c.z > -9000 && mine(c.spot.x, c.spot.z) && R() < 0.7) { const a = R() * 6.28, r = 4 + R() * 7; junk.fly(c, c.spot.x + Math.cos(a) * r, c.spot.z + Math.sin(a) * r, 0, R() * 6.28, R() < 0.35 ? 3.1416 : 0); c.carry = null; c.dirty = true; }
  }
  let toWreck = []; function wreckAll(l) { toWreck = [...l].sort((a, b) => far(a.x, a.z) - far(b.x, b.z)); }

  // ---------------------------------------------------------------- is it time?
  const mineOn = () => J.o?.k.job === 'town', settled = (o) => o.houses.every((h) => !h.model?.live.length);
  const want = (o) => { o.st = 'todo'; o.done = false; if (mineOn() && J.on) lay(o); };
  function post(quiet) { if (!kit.back.post(KIND.id, quiet)) return false; s.on = s.posted = true; s.over = false; for (const o of P) if (o.hurt >= TODO && o.st === 'ok') o.st = 'todo'; if (!quiet) kit.beep(SAY.post, true); save(); return true; }
  function watch(dt) {
    const S = kit.storm().S, blows = kit.storm().alive || S.stage === 'down' || S.stage === 'build' || S.stage === 'rope'; if (toWreck.length && (s.wait -= dt) <= 0) { s.wait = 0.06; const o = toWreck.shift(); wreck(o); if (!toWreck.length) { s.look = 0; s.full = P.length + 2; } return; }
    // one of them a frame
    const o = P[s.look++ % P.length]; if (o.st === 'ok' || o.st === 'todo') { const was = o.hurt; o.hurt = o.measure(o); if (o.hurt > was + 0.02) s.quiet = 0; if (s.on && o.st === 'ok' && o.hurt >= TODO && !blows && settled(o) && !s.over) { want(o); if (s.hit) s.more = (s.more || 0) + 1; save(); } else if (o.st === 'todo' && o.hurt < 0.005 && !blows && settled(o)) { o.st = 'ok'; light(o, false); o.laid = false; debris.drop((i) => i.own === o.id); if (s.on && !left().length) close(), kit.back.unpost(); } }
    // (one that you had put back yourself, flat again. Somebody saw that)
    if (s.on && o.paid && !o.told && o.hurt >= WRECKED && o.st !== 'rise' && o.st !== 'queue' && !blows && !s.hit && !s.stormed) { o.told = true; kit.beep(SAY.again); }
    if (s.full > 0) s.full--; s.quiet += dt; if (S.stage === 'down') { s.hit = s.on || s.hit; s.calm = 0; s.stormed = true; } else if (blows || S.stage === 'clear') s.calm = Math.min(s.calm + dt, S.stage === 'clear' ? 1 : 0); else s.calm += dt;
    // another one went through in the middle of it
    if (s.hit && s.on && !blows && s.calm > 1.5 && s.quiet > 1) { s.hit = false; s.storms++; if (s.more) kit.beep(SAY.oh); s.more = 0; save(); }
    if (!s.on && !s.over && !blows && S.stage !== 'clear' && !s.full && kit.free() && !kit.quiet() && !J.o && s.quiet > (s.stormed ? 2.5 : 12) && s.calm > (s.stormed ? 3 : 0)) { const n = P.filter((q) => q.hurt >= WRECKED && q.id !== 'stadium' && q.id !== 'mills').length; if (n >= G().from) { if (post(false)) s.stormed = false; } else if (s.calm > 20) s.stormed = false; }
    // the page was opened again, or a run was driven, and there is a town in pieces in the book
    if (s.saved && !toWreck.length && kit.free() && !kit.quiet() && (s.saved.t += dt) > 1.2) { const v = s.saved; s.saved = null; const l = v.left.map(byId).filter(Boolean); if (l.length) { wreckAll(l); Object.assign(s, { done: v.done || 0, made: v.made || 0, clock: v.clock || 0, storms: v.storms || 0, mile: v.mile || 0 }); if (v.parts?.house) s.parts = v.parts; for (const o of l) { o.st = 'todo'; o.hurt = 1; } for (const id of v.was || []) { const o = byId(id); if (o && !l.includes(o)) o.done = true; } for (const id of v.paid || v.was || []) { const o = byId(id); if (o) o.paid = true; } s.streets = [...(v.streets || [])]; s.on = s.posted = true; if (!mineOn()) kit.back.post(KIND.id, true); else for (const o of l) later(0.2 + l.length * 0.07, () => { if (o.st === 'todo' && J.on) lay(o); }); } }
  }
  onSwitch(() => { for (const o of P) { if (o.strip?.seen) light(o, false); o.st = 'ok'; o.done = o.laid = false; } debris.drop(); s.on = s.posted = s.over = false; s.queue.length = 0; s.saved = null; try { const v = JSON.parse(read(KEY) || 'null'); if (v && Array.isArray(v.left) && v.left.length) s.saved = { ...v, t: 0 }; } catch { /* private mode */ } })();

  // ---------------------------------------------------------------- driving it: the blade over the stretches, and what stands up again as you go by
  function sweep() {
    const b = plow.box(); if (!b.down || b.lift || b.v < 0.8 || !sheet) return; for (const o of P) { if (o.st !== 'todo' || !near(o.sx, o.sz, o.sr + 6)) continue; const S = o.strip; if (!S.seen) continue; let n = 0; for (let c = 0; c < S.n; c++) { if (!S.on[c]) continue; const x = S.x[c] - b.x, z = S.z[c] - b.z, lz = x * b.sin + z * b.cos; if (lz < b.front - 2 || lz > b.front + 0.5 || Math.abs(x * b.cos - z * b.sin) > b.half + 0.55) continue; S.on[c] = 0; fading.push([S.from + c, 1]); n++; } if (n) { S.left -= n; o.clear = 1 - S.left / S.n; if (o.clear >= G().share) trigger(o); } }
  }
  const fine = (x, z, o) => { const q = lotOf(o, x, z); return !q || q.st === 'ok'; };
  function passing() {
    const S = kit.storm().S, fresh = kit.carve.fresh; if (S.stage === 'down') return; kit.heal((x, z, m) => Math.hypot(x - d.x, z - d.z) < 23 + m, 0.74); for (const o of P) if (o.heal > 0) { o.heal -= 0.12; const q = o.rect; kit.heal((x, z, m) => x > q[0] - 13 - m && x < q[1] + 13 + m && z > q[2] - 13 - m && z < q[3] + 13 + m, 0.78); } const c = Math.cos(d.yaw), si = Math.sin(d.yaw), x0 = d.x - si * 4, z0 = d.z - c * 4, by = (x, z, r) => Math.hypot(x - x0, z - z0) < r && !fresh(x, z);          // (fresh: the plow did that only just now, and it is not put back under its nose)
     for (const t of kit.timber.trees) if (by(t.x, t.z, 21) && kit.timber.rise(t, R() * 0.2)) snd.town.tree(at(t.x, t.z, 3)); for (const q of kit.power()?.poles || []) if (by(q.x, q.z, 25) && kit.power().raise(q)) snd.town.pole(at(q.x, q.z, 4));
    props.tumble((x, z) => by(x, z, 19), { who: (p) => fine(p.sp.x, p.sp.z, p) && (!p.awake || p.v.length() < 0.5), spread: 0.15 }); for (const q of junk.list) if (junk.astray(q) && !q.carry && by(q.spot.x, q.spot.z, 24) && fine(q.spot.x, q.spot.z, q) && Math.hypot(q.vx || 0, q.vz || 0) < 0.4 && s.t - (q.plowed || -9) > 1.2) { junk.tumble(q); break; }
    const w = (x, z) => by(x, z, 15) && !by(x, z, 5) && (lot(x, z)?.st ?? 'ok') === 'ok'; kit.brush()?.spring(w); kit.boards.restore(w); kit.breaks.restore(w); for (const q of W.softs) if (q.flat && w(q.x, q.z)) { q.flat = false; springs.push([q, 0]); }
  }
  // (nothing can hurt one while it goes up, and for five seconds after. Then it is a house like any other, and you have a plow on)
  const safe = (o) => o.st === 'queue' || o.st === 'rise' || s.t < (o.safe || 0), firm = (on) => { for (const o of P) for (const h of o.houses) h.hard = on && safe(o); const b = kit.barn(), w = kit.water(); if (b) b.hard = on && safe(byId('farm')); if (w) w.hard = on && safe(byId('tower')); };

  function always(dt) {
    s.t += dt; watch(dt); raise.update(dt); falling(dt); junk.homeward(dt); debris.update(dt); glow(dt); for (let i = springs.length; i--;) { const [q] = springs[i], k = (springs[i][1] += dt / 0.5); q.k = q.mesh.scale.y = k >= 1 ? 1 : 1 - Math.exp(-5 * k) * Math.cos(k * 11) * 0.9; if (k >= 1 || q.flat) { if (!q.flat && q.water) q.water.visible = true; springs.splice(i, 1); } }
    while (s.queue.length && rising() < 3) launch(s.queue.shift()); for (const o of P) if (o.st === 'rise' && !o.houses.length && o.tick(o, dt)) complete(o);
    for (let i = s.later.length; i--;) { const q = s.later[i]; if ((q.t -= dt) <= 0) { s.later.splice(i, 1); q.fn(); } } for (let i = s.back.length; i--;) if (s.back[i](dt)) s.back.splice(i, 1);
    const g = s.on && mineOn() && J.on && !s.over ? 1 : 0; s.grey += (g - s.grey) * (1 - Math.exp(-dt * (g ? 0.5 : 0.35))); s.sun = Math.max(0, s.sun - dt / 14);
  }

  const KEYN = () => (document.documentElement.classList.contains('touch') ? '' : 'Z');
  const api = {
    // has somebody finished a whole street here already? (gear.js asks it of a save from before that was worth anything)
    streetDone: () => s.streets.length > 0 || ['main', 'back'].some((k) => { const l = P.filter((o) => o.street === k), v = s.saved, out = v ? v.left || [] : []; return l.filter((o) => (v ? (v.was || []).includes(o.id) : o.done)).length > 2 && l.every((o) => (v ? !out.includes(o.id) : o.st === 'ok')); }),
    s, P, plow, debris, raise, lot, todo, left, chutes, lay, trigger, wreck, wreckAll, samples, get sheet() { return sheet; }, get busy() { return toWreck.length; },
    // ---- as a job
    place: () => 'THE WHOLE TOWN', far: () => 20, begin(o) { o.phase = 'go'; const S = Object.entries(STREETS).map(([k, v]) => ({ k, x: clamp(d.x, -126, 126), z: v.z })).filter((q) => P.some((p) => p.st === 'todo' && p.street === q.k)).concat([{ x: 5, z: 33.5 }]).sort((a, b) => far(a.x, a.z) - far(b.x, b.z)); o.stand = { ...S[0], r: 9 }; }, pick: (o) => o.stand,
    equip(o) { plow.fit(10); void o; if (!sheet) paper(); const l = todo().sort((a, b) => far(a.sx, a.sz) - far(b.sx, b.sz)); l.forEach((p, i) => later(0.9 + i * 0.07, () => { if (p.st === 'todo' && J.on && mineOn()) lay(p); })); later(1.1, () => { if (J.on && mineOn()) plow.set(true); }); firm(true); },
    strip() { plow.strip(); firm(false); for (const o of P) if (o.strip?.seen) { light(o, false); } s.chain = 0; }, end() {}, quit() { for (const o of P) if (o.st === 'queue') { s.queue = s.queue.filter((q) => q !== o); launch(o); } save(); }, hide: (v) => plow.hide(v), moved() {}, reset() { s.chain = 0; },
    go(dt, o) {
      s.clock += dt; s.gap += dt; if (d.speed < 1.5) s.slow += dt; else s.slow = 0; if (s.slow > 1.3 || s.gap > GAP) { s.chain = 0; s.streak.length = 0; } plow.update(dt); if ((s.sweep -= dt) <= 0) { s.sweep = 0.12; passing(); firm(true); } if ((s.keep = (s.keep || 0) + dt) > 15) { s.keep = 0; save(); }
      for (const p of P) if (p.st === 'todo' && p.clear > 0.02 && near(p.sx, p.sz, p.sr + 8)) debris.stir(p.id, clamp(p.clear / G().share)); void o;
    },
    step(h) { if (J.o.phase !== 'job') return; plow.step(h); sweep(); for (const q of raise.live) if (q.held > 0.35 && of.get(q.o)) { const o = q.o; if (Math.abs(d.vz) < 7) d.vz += o.side * 15 * h; } },
    where() { const sy = Math.sin(d.yaw), cy = Math.cos(d.yaw); let m = 1e9, b = null; for (const o of P) { if (o.st !== 'todo' || o.sx === undefined) continue; const x = o.sx - d.x, z = o.sz - d.z, l = Math.hypot(x, z) || 1, w = l * (1.35 - 0.5 * (x * sy + z * cy) / l); if (w < m) { m = w; b = o; } } return b ? { x: b.sx, z: b.sz, name: b.name === 'A HOUSE' ? STREETS[b.street].name : b.name, close: b.sr + 3, o: b } : { x: d.x, z: d.z, name: '', close: 1e9 }; },
    page(o) {
      const n = P.filter((q) => q.done).length, all = n + left().length || 1, pct = Math.round(n / all * 100), w = api.where(), l = w.o ? far(w.x, w.z) : 0, st = ['main', 'back'].map((k) => { const q = P.filter((p) => p.street === k && p.st !== 'ok').length; return q ? `<span>${STREETS[k].name}<b>${q}</b></span>` : ''; }).join(''); void o;
      // (all of it is back and the slip is on its way out: what it came to, not the empty list)
      if (!s.on && s.last) return { title: 'PUT IT BACK', html: `<div class="tally town"><b>TOWN</b><u class="s"><em style="width:100%"></em></u><i>${s.last.n}/${s.last.n}</i></div><div class="row on">$${s.last.made} IN ALL</div>`, hint: 'GOOD AS IT EVER WAS' };
      return { title: 'PUT IT BACK', html: `<div class="tally town"><b>TOWN</b><u class="s"><em style="width:${pct}%"></em></u><i>${n}/${all}</i></div><div class="streets">${st}</div><div class="row${s.chain > 1 ? ' on' : ''}">${s.chain > 1 ? `${s.chain} IN A ROW. DO NOT STOP` : `$${s.made} SO FAR`}</div>`, hint: !w.o ? 'LOOK BEHIND YOU' : !plow.down ? `THE PLOW IS UP${KEYN() ? '. Z DROPS IT' : ''}` : l < (w.o.sr + 3) ? 'PLOW WHAT GLOWS' : `${w.name}  ${Math.round(l / 5) * 5} M` };
    },
    // the camera: a bit higher and further back, so you see what you are pushing, and turned a little towards whatever is going up beside you
    cam3() { if (!J.on || !mineOn()) return null; let a = 0, n = 0; const sy = Math.sin(d.yaw), cy = Math.cos(d.yaw), x0 = d.x - sy * 13, z0 = d.z - cy * 13; for (const o of P) if (o.st === 'rise' && o.t !== undefined) { const x = o.x - x0, z = o.z - z0, l = Math.hypot(x, z); if (l > 70) continue; const q = Math.atan2(x * cy - z * sy, x * sy + z * cy), k = 1 / (0.4 + Math.abs(q)); if (Math.abs(q) > 2.1) continue; a += q * k; n += k; } a = n ? a / n : 0; return { yaw: Math.sign(a) * clamp(Math.abs(a) - 0.5, 0, 0.44), down: plow.down ? 1 : 0 }; },
    button: () => [plow.down ? 'PLOW UP' : 'PLOW DOWN', plow.down ? 'DRIVE NORMALLY' : 'PUSH'], press(on) { if (on) { plow.toggle(); return true; } return false; }, always, fine: () => true, heard() {},
    // ---- from outside. REBUILD from the menu did it all, for nothing; or a run began, and the world was made new behind our back
    cancel() { if (!s.on && !left().length) return; const l = left().length; raise.stop(); debris.drop(); toWreck = []; const mineNow = mineOn(); close(); s.over = false; s.later.length = 0; for (const o of P) o.hurt = 0; kit.back.unpost(mineNow); void l; },
    wiped() { if (!s.on || s.over) { toWreck = []; for (const o of P) o.hurt = 0; return; } const l = left().map((o) => o.id), v = { left: l, was: P.filter((o) => o.done).map((o) => o.id), paid: P.filter((o) => o.paid).map((o) => o.id), streets: [...s.streets], done: s.done, made: s.made, parts: s.parts, clock: s.clock, storms: s.storms, mile: s.mile, t: 0 }; raise.stop(); debris.drop(); s.queue.length = 0; for (const o of P) { o.laid = false; if (o.strip?.seen) light(o, false); o.st = 'ok'; o.hurt = 0; } s.saved = v; },
    // the map: the stretches still to do, as lines
    marks() { if (!s.on || !J.on || !mineOn()) return []; return P.filter((o) => o.st === 'todo' && o.strip).map((o) => { const l = o.strip.l, a = l[0], b = l[l.length - 1]; return [a[0], a[1], b[0], b[1]]; }); },
    // the light: a little grey while it is in pieces, and better than before for a moment when it is not
    sky: () => (1 - 0.3 * s.grey) * (1 + 0.22 * Math.min(1, s.sun * 2)),
    test: { one() { const o = api.where().o; if (o) trigger(o); } },
    panel(what) { if (what === 'town') wreckAll(P); else if (what === 'street') { const k = Math.abs(d.z - 113) < Math.abs(d.z - 34.8) ? 'back' : 'main'; wreckAll(P.filter((o) => o.street === k)); } else if (what === 'one') { const o = api.where().o || todo().sort((a, b) => far(a.x, a.z) - far(b.x, b.z))[0]; if (!sheet) paper(); if (o) trigger(o); else { const h = P.filter((q) => q.pay === 'house' && q.st === 'ok').sort((a, b) => far(a.x, a.z) - far(b.x, b.z))[0]; if (!h) return; if (h.hurt < TODO) wreck(h); later(1, () => { if (h.st !== 'ok') return; h.st = 'todo'; trigger(h); }); } } },
    ready: () => { for (const o of P) { o.hurt = o.measure(o); if (o.hurt >= TODO && o.st === 'ok') o.st = 'todo'; } return todo().length; }, post,
  };
  // (they are off when the gear is on and the job is not this one)
  plow.on.clang = () => { snd.plow.clang(); kit.dust(d.x + Math.sin(d.yaw) * 3.6, d.z + Math.cos(d.yaw) * 3.6, 10); const x = d.x + Math.sin(d.yaw) * 3.8, z = d.z + Math.cos(d.yaw) * 3.8; fx.spark(x, ground(x, z) + 0.4, z, 16, '#ffb340'); kit.eye.kick?.(6); };
  void shape; void BUN; return api;
}
