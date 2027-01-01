// Go-kart test: STUMPED. Sixteen logs, a dump trailer with sides that are not quite high enough, and a white rectangle somewhere else. At the lumber yard you back in beside the
// rack and they roll in over the side; from there they are only lying in it (bulk.js). Whatever is inside the lines at the end counts. What fell off on the way is still out
// there, rolling: it can be pushed, not picked up. The beavers can pick it up. (The trailer: tipper.js. The yard and the rectangles: gigplan.js, yardkit.js. Words: kart-gigs.json)
import * as THREE from 'three';
import { Parts } from './mesh.js';
import { MILL, DROPS, dropAt } from './gigplan.js';
import { buildBulk } from './bulk.js';
import { buildAstray } from './astray.js';
import { buildYardKit, logGeo } from './yardkit.js';
import { ROOFS } from './weatherview.js';
import { soak } from './soak.js';
import { LEN, BED } from './tipper.js';
import * as creek from './creek.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (r, dt) => 1 - Math.exp(-r * dt), R = Math.random, rnd = (k = 1) => (R() * 2 - 1) * k;
export const COUNT = 16, LOG = { r: 0.2, half: 1.84, m: 62 };
// the rack: two rails running down toward the bay, and how far it is from its high end to the lip
const RACK = { x0: 142.3, x1: 146.45, y0: 3.05, y1: 2.42, z: MILL.rack.z }, SPAN = RACK.x1 - RACK.x0, TILT = Math.atan2(RACK.y0 - RACK.y1, SPAN), D1 = LOG.r * 2 + 0.01;
// how they end up lying in the trailer: five, four in the dips, five, and two on top, which is two more than there are sides for. (From the near side to the far one and back)
const PILE = [0.8, 0.4, 0, -0.4, -0.8, 0.6, 0.2, -0.2, -0.6, 0.8, 0.4, 0, -0.4, -0.8, 0.2, -0.2];

export function buildLogs(kit) {
  const { scene, T, W, d, fx, snd, mat, J, tipper: tip, breaks, props, junk, phone } = kit, hs = snd.haul, yk = buildYardKit(kit), V = new THREE.Vector3(), M = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(1e-4, 1e-4, 1e-4), C = { x: 0, y: 0, z: 0 }; const g0 = W.heightAt(MILL.rack.x, MILL.rack.z);
  const s = { rows: [], go: 0, next: 0, moving: 0, stolen: 0, roll: 0, near: false, used: false, sleep: 0, thief: null };

  // ---------------------------------------------------------------- the yard: sawdust, the shed, stacks of what is not yours, a saw, a sign
  const yard = new THREE.Group(); scene.add(yard); {
    yard.add(yk.patch(MILL.yard.x0 - 1, MILL.yard.x1 + 1, MILL.yard.z0 - 1, MILL.yard.z1 + 1, (c, w, h) => { yk.speckle(c, w, h, '#a5815a', ['#8f6c47', '#bb9569', '#7c5c3c', '#c9a679', '#6d5137'], 9000); const X = (x) => (x - MILL.yard.x0 + 1) / (MILL.yard.x1 - MILL.yard.x0 + 2) * w, Z = (z) => (z - MILL.yard.z0 + 1) / (MILL.yard.z1 - MILL.yard.z0 + 2) * h; for (const [x, z, r] of [[132, -161, 5.5], [141, -182, 6], [157, -183, 5], [135, -172, 4]]) { const q = c.createRadialGradient(X(x), Z(z), 2, X(x), Z(z), r * 12); q.addColorStop(0, 'rgba(238,205,148,.95)'); q.addColorStop(0.6, 'rgba(228,190,130,.6)'); q.addColorStop(1, 'rgba(228,190,130,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); } c.strokeStyle = 'rgba(84,60,38,.5)'; c.lineWidth = 9; for (const o of [-0.95, 0.95]) { c.beginPath(); c.moveTo(X(148 + o), Z(-181)); c.lineTo(X(148 + o), Z(-158)); c.quadraticCurveTo(X(149 + o), Z(-150), X(167), Z(-147 + o)); c.stroke(); } }, { px: 640, soft: 0.07 }));
    const b = MILL.bay, a = b.w / 2, e = b.l / 2; yard.add(yk.lines([[[b.x - a, b.z + e + 3.5], [b.x - a, b.z - e], [b.x + a, b.z - e], [b.x + a, b.z + e + 3.5]]], '#fff6dc', 0.2)); yard.add(yk.lines([0, 1, 2].map((i) => [[b.x - 0.8, b.z + e + 5.4 - i * 1.8 + 0.8], [b.x, b.z + e + 4.6 - i * 1.8], [b.x + 0.8, b.z + e + 5.4 - i * 1.8 + 0.8]]), '#ffc81e', 0.2));
    const on = (P, x, z, yaw = 0) => { const m = yk.shade(P.mesh(mat)); m.position.set(x, W.heightAt(x, z), z); m.rotation.y = yaw; yard.add(m); return m; };
    // the shed: open at the front, and everything in it hangs on a nail
    { const S = MILL.shed, P = new Parts(), w = S.hw, l = S.hd, WD = ['#8a6a48', '#7d5f40', '#94734f', '#75593b']; for (let i = 0; i < 14; i++) P.box(w * 2 / 14 - 0.02, 2.9, 0.08, WD[i % 4], [-w + (i + 0.5) * w * 2 / 14, 1.45, -l]); for (const q of [1, -1]) for (let i = 0; i < 10; i++) P.box(0.08, 2.7 + 0.5 * i / 9, l * 0.2 - 0.02, WD[(i * 3) % 4], [q * w, 1.35 + 0.25 * i / 9, -l + (i + 0.5) * l * 0.2]); for (const x of [-w, 0, w]) P.box(0.18, 3.3, 0.18, '#5f4630', [x, 1.65, l]); P.box(w * 2 + 0.8, 0.1, l * 2 + 1, '#7b8288', [0, 3.16, 0.1, -0.09]); for (let i = 0; i < 16; i++) P.box(0.06, 0.05, l * 2 + 1, '#a3592f', [-w - 0.3 + i * (w * 2 + 0.6) / 15, 3.23, 0.1, -0.09]); P.box(3.4, 0.1, 0.8, '#a98355', [-1.6, 0.95, -l + 0.6]).box(0.1, 0.9, 0.7, '#6b4a2c', [-3, 0.45, -l + 0.6]).box(0.1, 0.9, 0.7, '#6b4a2c', [-0.2, 0.45, -l + 0.6]); for (let i = 0; i < 5; i++) P.cyl(0.32 - i * 0.03, 0.32 - i * 0.03, 0.015, '#c3c8cc', [-3.2 + i * 0.72, 1.95, -l + 0.07, Math.PI / 2, 0, 0], 14); P.box(0.5, 0.26, 0.24, '#d9601f', [-2.2, 1.13, -l + 0.6]).box(0.75, 0.09, 0.03, '#b9bec2', [-1.6, 1.12, -l + 0.6]).cyl(0.28, 0.28, 0.85, '#2f5f8a', [2.6, 0.43, -l + 0.7], 12).cyl(0.29, 0.29, 0.05, '#d9dde0', [2.6, 0.86, -l + 0.7], 12); on(P, S.x, S.z); const top = W.heightAt(S.x, S.z); W.boxCollider(S.x, S.z - l, w, 0.1, 0, 'wood', top + 3); for (const q of [1, -1]) W.boxCollider(S.x + q * w, S.z, 0.1, l, 0, 'wood', top + 3); ROOFS.push((x, z) => Math.abs(x - S.x) < w + 0.3 && Math.abs(z - S.z) < l + 0.4); }
    // a big saw on a bench, and where the sawdust comes from
    { const P = new Parts(); P.box(3.4, 0.16, 1.1, '#6d747b', [0, 0.95, 0]); for (const [x, z] of [[-1.5, 0.4], [1.5, 0.4], [-1.5, -0.4], [1.5, -0.4]]) P.box(0.12, 0.95, 0.12, '#565d63', [x, 0.47, z]); P.cyl(0.62, 0.62, 0.03, '#cfd4d8', [0.2, 1.05, 0, Math.PI / 2, 0, 0], 22); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; P.box(0.1, 0.05, 0.03, '#e8ecef', [0.2 + Math.cos(a) * 0.63, 1.05 + Math.sin(a) * 0.63, 0, 0, 0, a]); } P.box(0.7, 0.5, 0.5, '#3f7a35', [-1.2, 0.55, 0]); on(P, 135.5, -161, 0.25); W.boxCollider(135.5, -161, 1.7, 0.55, 0.25, 'metal', W.heightAt(135.5, -161) + 1.1); }
    for (const [x, z, r, h] of [[132, -163.6, 2.3, 1.15], [141.2, -184.2, 1.8, 0.8]]) { const g = new THREE.ConeGeometry(r, h, 18, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.1 * Math.sin(p.getX(i) * 5 + p.getZ(i) * 3); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } g.computeVertexNormals(); const m = yk.shade(new THREE.Mesh(g, soak(new THREE.MeshLambertMaterial({ color: '#e3be84' })))); m.position.set(x, W.heightAt(x, z) + h / 2 - 0.06, z); yard.add(m); }
    { const B = yk.board(3.1, 1.25, [['STUMPED', 0.5, '#7a2f16'], ['LOGS. MORE LOGS', 0.24]], { back: '#e8d3a4', up: 1.75 }); B.position.set(162, W.heightAt(162, -143.4), -143.4); B.rotation.y = 0.5; yard.add(B); breaks.thing({ x: 162, z: -143.4, r: 1.5, t: 'front', mesh: B, half: [1.5, 1.2, 0.1], need: [3, 1], slow: [0.9, 0.99] }); }
    { const B = yk.board(1.7, 0.95, [['BACK IN', 0.4, '#c4261d'], ['THEY FIND THE WAY', 0.2]], { up: 1.35 }), x = MILL.bay.x + 3.2, z = MILL.bay.z - MILL.bay.l / 2 - 0.9; B.position.set(x, W.heightAt(x, z), z); yard.add(B); breaks.thing({ x, z, r: 0.9, t: 'front', mesh: B, half: [0.8, 0.9, 0.1], need: [3, 1], slow: [0.95, 0.99] }); }
    // the rack
    { const P = new Parts(); for (const z of [-1.25, 1.25]) { const cx = (RACK.x0 + RACK.x1) / 2 - 0.15, l = SPAN + 0.5; P.box(l, 0.16, 0.16, '#6b4a2c', [cx - MILL.rack.x, (RACK.y0 + RACK.y1) / 2 - 0.09, z, 0, 0, -TILT]); for (const [x, y] of [[RACK.x0 + 0.1, RACK.y0], [145.1, RACK.y0 - (145.1 - RACK.x0) * Math.tan(TILT)]]) { P.box(0.2, y - 0.1, 0.2, '#5f4630', [x - MILL.rack.x, (y - 0.1) / 2, z]); } P.box(0.16, 1.3, 0.16, '#5f4630', [RACK.x0 - 0.1 - MILL.rack.x, RACK.y0 + 0.45, z]); P.box(2.9, 0.1, 0.1, '#5f4630', [1, 1.3, z, 0, 0, 0.5]); } for (const x of [RACK.x0 + 0.1, 145.1]) P.box(0.12, 0.12, 2.5, '#5f4630', [x - MILL.rack.x, 1.0, 0]); const m = yk.shade(P.mesh(mat)); m.position.set(MILL.rack.x, g0, MILL.rack.z); yard.add(m); for (const x of [RACK.x0 + 0.1, 145.1]) W.boxCollider(x, MILL.rack.z, 0.12, 1.35, 0, 'wood', g0 + 1.9); }
    // what is stacked everywhere else: one draw
    const g = logGeo(2.1, 0.24), l = [], pile = (x, z, yaw, n, half = 2.1) => { const c = Math.cos(yaw), q = Math.sin(yaw), y0 = W.heightAt(x, z); let w = n, y = 0.24; for (let r = 0; w > 0; r++, w--) { for (let i = 0; i < w; i++) { const u = (i - (w - 1) / 2) * 0.49; l.push([x + c * u + rnd(0.02), y0 + y, z - q * u, yaw + rnd(0.015), 0.94 + R() * 0.1]); } y += 0.425; } W.boxCollider(x, z, n * 0.245, half, yaw, 'wood', y0 + 1.1); }; pile(156, -182.5, 0.04, 6); pile(160.6, -181.5, -0.06, 5); pile(128.5, -178, Math.PI / 2, 6); pile(128.5, -184, Math.PI / 2 + 0.05, 5); pile(163, -165, 0.02, 5); pile(132.5, -169.5, 0.1, 4); for (let i = 0; i < 5; i++) { const x = 137 + R() * 5, z = -156 + R() * 6; l.push([x, W.heightAt(x, z) + 0.2, z, R() * 3, 0.8]); }
    const im = new THREE.InstancedMesh(g, mat, l.length), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), sc = new THREE.Vector3(), cc = new THREE.Color(); l.forEach(([x, y, z, yaw, k], i) => { im.setMatrixAt(i, M.compose(V.set(x, y, z), q1.setFromEuler(e1.set(0, yaw, R() * 6, 'YXZ')), sc.set(k, k, 1))); im.setColorAt(i, cc.setHSL(0.08, 0.1, 0.78 + R() * 0.22)); }); im.castShadow = !phone; im.receiveShadow = true; im.computeBoundingSphere(); yard.add(im);
  }

  // ---------------------------------------------------------------- the sixteen
  const drop = { tip: null, hits: 0, n: 0 };
  const bulk = buildBulk({ W, d, T, box: tip.box, on: {
    hit(q, v, what) { const p = bulk.mid(q, C); hs.log(p, clamp((v - 0.5) / 7, 0, 1), what === 'steel'); if (what === 'ground' && v > 3 && R() < 0.5) fx.burst(p.x, p.y - 0.15, p.z, W.surfAt(p.x, p.z), v * 0.35); },
    out(q) { const o = J.o; if (!o || o.k.job !== 'logs' || o.over || o.st !== 'haul') return; const p = bulk.mid(q, C); q.lost = J.t; if (!tip.up && !(o.drop && dropAt(o.drop, p.x, p.z, 3))) { o.fell++; if ((o.sayT || 0) < J.t) { o.sayT = J.t + 3.2; const l = o.k.lost; kit.note(l[o.fell === 1 ? 0 : 1 + ((R() * (l.length - 1)) | 0)]); } kit.view.jolt(); } },
  } });
  for (let i = 0; i < COUNT; i++) { const k = 0.93 + R() * 0.13; bulk.add({ r: LOG.r * k, half: LOG.half * (0.97 + R() * 0.05), m: LOG.m * k, grip: 0.62, bounce: 0.13, fixed: true, shade: 0.78 + R() * 0.22, k }); }
  const im = new THREE.InstancedMesh(logGeo(LOG.half + LOG.r * 0.6, LOG.r, 12), mat, COUNT); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); { const c = new THREE.Color(); bulk.list.forEach((q, i) => im.setColorAt(i, c.setHSL(0.08, 0.1, q.shade))); }
  // where the n-th one lies on the rack: ten on the rails, six in the dips on top of those
  const seat = (n) => { if (n < 10) return [n * D1, 0]; return [(n - 10 + 1.5) * D1, LOG.r * 1.74]; };
  function rack(all = true) { s.rows = bulk.list.slice(); s.rows.forEach((q, i) => { const [u, v] = seat(i); q.u = u; q.v = v; q.fixed = true; q.gone = false; q.asleep = false; q.was = false; q.lost = 0; q.stolen = null; q.w = 0; sit(q); }); s.go = 0; void all; }
  function sit(q) { const u = q.u - 0.12, x = RACK.x1 - u * Math.cos(TILT), y = g0 + RACK.y1 + u * Math.sin(TILT) + LOG.r + q.v; q.p.forEach((p, i) => { p.x = p.px = x; p.y = p.py = y; p.z = p.pz = RACK.z + (q.w || 0) + (i ? 1 : -1) * q.half; p.vx = p.vy = p.vz = 0; p.in = false; }); }
  // one after another down the rails, over the lip, and in over the side: as hard as it takes to come down in the middle of whatever is standing there
  function roll(dt, o) {
    if (!s.rows.length) return; s.moving = 0; const mid = s.on ? clamp(tip.tail(V).z + Math.cos(tip.b.yaw) * BED.l / 2 - RACK.z, -1.4, 1.4) : 0;          // (the last of them straighten up on the way down, so that they go in lengthwise)
    s.rows.forEach((q, i) => { if (s.go && i < 4) q.w = (q.w || 0) + clamp(mid - (q.w || 0), -1.1 * dt, 1.1 * dt); const [u, v] = seat(i), was = q.u; q.u += clamp(u - q.u, -1.5 * dt, 1.5 * dt); q.v += clamp(v - q.v, -2.2 * dt, 2.2 * dt); q.spin += (was - q.u) / LOG.r * -1; s.moving = Math.max(s.moving, Math.abs(q.u - u)); sit(q); });
    if (!s.go) return; s.next -= dt; const q = s.rows[0]; if (s.next > 0 || q.u > 0.2) return; s.next = 0.27 + R() * 0.12; s.rows.shift(); const b = tip.b, up = 0.5, near = s.on && Math.abs(b.x - MILL.bay.x) < 2.2, at = PILE[COUNT - 1 - s.rows.length] ?? 0, to = near ? b.x + at * 0.6 - 0.1 : MILL.bay.x, vx = clamp((to - RACK.x1) / up, 1.1, 4.4); bulk.put(q, RACK.x1 + 0.05, g0 + RACK.y1 + LOG.r + 0.03, RACK.z + (q.w || 0) + rnd(0.03), near ? b.yaw + rnd(0.006) : 0, { x: vx, y: 0.1, z: near ? b.vz : 0 }); if (near) q.want = at * Math.cos(b.yaw); q.spin = R() * 6; tip.s.guard = 0.5; hs.log({ x: RACK.x1, y: g0 + 2, z: RACK.z }, 0.5, false); if (!s.rows.length) { s.go = 0; if (o) { o.st = 'settle'; o.t1 = 0; } }
  }

  // ---------------------------------------------------------------- the rectangle: lines, a board with what they ordered
  const places = ['house', 'farm'].map((id) => { const D = { ...DROPS[id], id }, g = new THREE.Group(); g.add(yk.marked(D)); const far = D.yaw > 1 ? -1 : 1, x = D.x - D.w / 2 - 0.9, z = D.z + far * (D.l / 2 - 0.6), B = yk.board(1.9, 1.05, [['LOGS HERE', 0.38, '#7a2f16'], ['ALL OF THEM', 0.2], ['(16)', 0.18]], { up: 1.45 }); B.position.set(x, W.heightAt(x, z), z); B.rotation.y = far < 0 ? 0.25 : Math.PI - 0.25; g.add(B); g.visible = false; scene.add(g); return { D, g }; });
  const show = (D) => { for (const q of places) q.g.visible = !!D && q.D.id === D.id; };
  const count = (o) => { let in1 = 0, on = 0, out = 0; for (const q of bulk.list) { if (q.gone || q.fixed) continue; if (q.p.some((p) => p.in) && s.on) { on++; continue; } const p = bulk.mid(q, C); if (o.drop && dropAt(o.drop, p.x, p.z, 0.12)) in1++; else out++; } o.in = in1; o.aboard = on; o.out = out; return o; };
  const still = () => bulk.list.every((q) => q.fixed || q.gone || q.asleep || (q.v ?? 9) < 0.35 || s.on && q.p.some((p) => p.in));

  function finish(o) {
    count(o); const n = o.in, k = o.k, L = [[`${n} LOG${n === 1 ? '' : 'S'} INSIDE THE LINES`, n * k.each]]; if (n === COUNT) { L.push([`ALL ${COUNT}`, k.all]); kit.back.dare('alllogs'); } if (o.aboard === 1 && n >= 10) { kit.back.dare('keeplast'); L.push(['ONE LOG, KEPT. WE SAW', 0]); }
    const stars = n >= 15 ? 5 : n >= 12 ? 4 : n >= 8 ? 3 : n >= 5 ? 2 : 1; if (n < COUNT) kit.beep(k.says.short); kit.shout(n === COUNT ? 'ALL OF THEM' : n ? `${n} OF ${COUNT}` : 'NO LOGS', n === COUNT ? 'COUNTED TWICE' : n > 11 ? 'THE REST ARE SOMEWHERE' : n ? 'FOLLOW THE TRAIL OF THEM BACK' : 'THEY ORDERED LOGS', 2.6); s.sleep = J.t; kit.done({ lines: L, stars, why: n === COUNT ? 'logsall' : n >= 12 ? 'logsmost' : n >= 8 ? 'logssome' : 'logsfew', how: { in: n, aboard: o.aboard, out: o.out }, wait: 1.6 });
  }
  const parked = () => { const b = tip.b, B = MILL.bay, a = Math.sin(b.yaw), x = b.x - B.x, z = b.z - (B.z + 0.15); return { x, z, a, ok: Math.abs(x) < 0.85 && Math.abs(z) < 1.4 && Math.abs(a) < 0.16 && Math.cos(b.yaw) > 0, in: Math.abs(x) < B.w / 2 && Math.abs(z) < 5.2 && Math.cos(b.yaw) > 0.8 }; };

  function go(dt, o, on) {
    tip.go(dt, o, on); roll(dt, o); if (o.over) return; const q = parked();
    if (o.st === 'empty') { if (q.ok && d.speed < 0.5 && !tip.up) { if ((o.t1 = (o.t1 || 0) + dt) > 0.35) { o.st = 'load'; s.go = 1; s.next = 0.5; snd.clank(C, 0.8); kit.shout('HOLD STILL', 'HERE THEY COME', 2); } } else o.t1 = 0; }
    else if (o.st === 'settle') { if ((o.t1 += dt) > 1.6) { count(o); o.st = 'haul'; o.took = o.aboard; tip.s.guard = 0; for (const q of bulk.list) q.want = undefined; kit.shout(`${o.aboard} LOGS`, o.aboard === COUNT ? 'NOT TIED DOWN. THEY SAID IT WOULD HURT THEIR FEELINGS' : 'THE OTHERS WANTED TO STAY', 3); } }
    else if (o.st === 'haul') {
      count(o); if (o.in && still()) o.calm = (o.calm || 0) + dt; else o.calm = 0;
      // everything that left with you is inside the lines: that is that
      if (!o.aboard && o.in && (o.in === COUNT || !o.out) && o.calm > 0.7) finish(o);
    }
    tip.weigh((o.aboard || 0) * LOG.m * 1.1);
  }
  // what a loose one runs into (astray.js), and what it sounds like on the way
  const off = buildAstray(kit, bulk); function loose() { const { fast, at } = off.update(); hs.set('roll', fast > 1.2 ? clamp(fast / 9, 0.1, 0.9) : 0, 0.7 + fast * 0.05, at); }

  // ---------------------------------------------------------------- the beavers: a log that has come to rest near the stream is a log that nobody wanted
  const stolen = new THREE.InstancedMesh(logGeo(LOG.half * 0.86, LOG.r, 8), mat, COUNT); stolen.count = 0; stolen.frustumCulled = false; stolen.castShadow = true; scene.add(stolen); const onDam = []; const thief = { st: null, g: null, q: null, x: 0, z: 0, yaw: 0, t: 0, to: null };
  function water(x, z) { let best = null, m = 1e9; for (const l of [creek.east, creek.west]) for (const p of l) { const e = Math.hypot(p.x - x, p.z - z); if (e < m && creek.level(p.x, p.z) !== null) { m = e; best = p; } } return best && m < 16 ? { x: best.x, z: best.z, far: m } : null; }
  function steal(dt) {
    const B = kit.beavers?.(), them = B?.them; if (!them) return; const t = thief; t.t += dt;
    if (!t.st) { if ((s.sneak = (s.sneak || 0) - dt) > 0) return; s.sneak = 1.5; for (const q of bulk.list) { if (!q.asleep || q.gone || q.fixed || !q.lost || J.t - q.lost < 7) continue; const p = bulk.mid(q, C); if (Math.hypot(p.x - d.x, p.z - d.z) < 13 || J.o?.drop && dropAt(J.o.drop, p.x, p.z, 1)) continue; const w = water(p.x, p.z); if (!w) continue; if (!t.g) { t.g = them[0].g.clone(true); t.g.scale.setScalar(1.3); scene.add(t.g); } Object.assign(t, { st: 'come', q, x: w.x, z: w.z, to: w, t: 0 }); t.g.visible = true; break; } return; }
    const q = t.q, p = bulk.mid(q, C), yaw = Math.atan2(t.to.x - p.x, t.to.z - p.z), bx = p.x + Math.sin(yaw) * 0.1, bz = p.z + Math.cos(yaw) * 0.1; if (q.fixed && t.st !== 'drag' && t.st !== 'swim' || q.gone || !q.asleep && t.st === 'come') { t.st = null; t.g.visible = false; return; }
    const walk = (x, z, v) => { const l = Math.hypot(x - t.x, z - t.z); if (l < 0.25) return true; t.yaw = Math.atan2(x - t.x, z - t.z); t.x += Math.sin(t.yaw) * v * dt; t.z += Math.cos(t.yaw) * v * dt; return false; };
    if (t.st === 'come') { if (Math.hypot(d.x - p.x, d.z - p.z) < 7 && d.speed > 1) { t.st = null; t.g.visible = false; return; } if (walk(bx + Math.sin(yaw) * 2.2, bz + Math.cos(yaw) * 2.2, 1.7)) { t.st = 'grab'; t.t = 0; } }
    else if (t.st === 'grab') { t.yaw = yaw + Math.PI; if (t.t > 1.1) { t.st = 'drag'; t.t = 0; q.fixed = true; q.stolen = { x: p.x, z: p.z, yaw: Math.atan2(q.p[1].x - q.p[0].x, q.p[1].z - q.p[0].z) }; if (Math.cos(q.stolen.yaw - yaw) < 0) q.stolen.yaw += Math.PI; if (Math.hypot(d.x - p.x, d.z - p.z) < 70) kit.note(J.o?.k.job === 'logs' ? 'A BEAVER HAS ONE OF YOUR LOGS' : 'A BEAVER FOUND A LOG'); } }
    // (backwards, because that is how you move a log that weighs three of you)
    else if (t.st === 'drag') { const z = q.stolen, done = walk(t.to.x, t.to.z, 0.95); let a = t.yaw - z.yaw; a -= 6.2832 * Math.round(a / 6.2832); z.yaw += a * ease(1.6, dt); z.x += (t.x - Math.sin(z.yaw) * 2.1 - z.x) * ease(6, dt); z.z += (t.z - Math.cos(z.yaw) * 2.1 - z.z) * ease(6, dt); q.p.forEach((e, i) => { const k = i ? 1 : -1; e.x = z.x + Math.sin(z.yaw) * q.half * k; e.z = z.z + Math.cos(z.yaw) * q.half * k; const wy = creek.level(e.x, e.z), gy = W.heightAt(e.x, e.z); e.y = Math.max(gy + q.r, wy === null ? -99 : wy + 0.02) + (i ? 0.16 : 0); e.in = false; e.px = e.x; e.py = e.y; e.pz = e.z; }); if (done && t.t > 1) { t.st = 'swim'; t.t = 0; } if (t.t > 30) { t.st = 'swim'; t.t = 0; } }
    // and under, both of them. It turns up on the dam
    else if (t.st === 'swim') { q.p.forEach((e) => { e.y -= dt * 0.5; }); if (t.t > 1.3) { q.gone = true; t.g.visible = false; t.st = null; s.stolen++; const v = onDam.length; onDam.push({ v: ((v * 1.7) % 5) - 2.4, h: (v / 4 | 0) * 0.3, a: rnd(0.25) }); dam(); if (J.o?.k.job === 'logs') kit.note('IT IS PART OF THE DAM NOW'); } }
    const wet = creek.level(t.x, t.z), gy = W.heightAt(t.x, t.z), y = wet !== null && wet - gy > 0.2 ? wet - 0.06 : gy + 0.34; t.g.position.set(t.x, y + Math.abs(Math.sin(t.t * 9)) * 0.04 - (t.st === 'swim' ? t.t * 0.6 : 0), t.z); t.g.rotation.set(0, t.yaw + (t.st === 'drag' ? Math.PI : 0), Math.sin(t.t * 9) * 0.09);
  }
  function dam() { const P = kit.dam?.(), ok = P && !P.broken && P.stage > 0; if (!ok && onDam.length && P?.broken) onDam.length = 0; stolen.count = ok ? onDam.length : 0; if (!stolen.count) return; onDam.forEach((o, i) => { const p = P.crest(o.v); M.makeRotationFromEuler(new THREE.Euler(0.12 * o.a, p.yaw + o.a, 0, 'YXZ')).setPosition(p.x, p.y + 0.12 + o.h, p.z); stolen.setMatrixAt(i, M); }); stolen.instanceMatrix.needsUpdate = true; }

  // ---------------------------------------------------------------- all the time, whether anybody is paying or not
  let dt0 = 0; function always(dt) {
    dt0 = dt; const o = J.o?.k.job === 'logs' ? J.o : null, far = Math.hypot(d.x - MILL.rack.x, d.z - MILL.rack.z); s.near = far < 260; yard.visible = far < 330; if (!o) roll(dt, null);
    // (nobody has been back for the ones that were left lying about: gone, and the rack is full again)
    if (!o && s.used && J.t - s.sleep > 40) { let close = false; for (const q of bulk.list) { if (q.fixed || q.gone) continue; const p = bulk.mid(q, C); if (Math.hypot(p.x - d.x, p.z - d.z) < 90) { close = true; break; } } if (!close && far > 90 && !thief.st) { rack(); show(null); s.used = false; } }
    loose(); steal(dt); if (onDam.length && (s.damT = (s.damT || 0) - dt) < 0) { s.damT = 1; dam(); } let any = s.near; if (!any) for (const q of bulk.list) if (!q.gone && !q.fixed) { any = true; break; } im.visible = any; if (any) { bulk.list.forEach((q, i) => im.setMatrixAt(i, q.gone || q.hid ? ZERO : bulk.matrix(q, M))); im.instanceMatrix.needsUpdate = true; }
  }
  const who = { moved: () => bulk.carried(), spilled() { const o = J.o; if (o) o.sayT = J.t + 4; } };
  // (fill it without the rack, for the panel: five, four, five, the way they lie)
  function fill(n = COUNT) { tip.pose(); bulk.carried(); s.rows = []; s.go = 0; let i = 0, y = LOG.r + 0.03; for (let r = 0; i < n; r++) { const w = r % 2 ? 4 : 5; for (let k = 0; k < w && i < n; k++) { const q = bulk.list[i++]; bulk.world((k - (w - 1) / 2) * 0.405, y, BED.l / 2, V); q.hid = false; bulk.put(q, V.x, V.y, V.z, tip.b.yaw); for (const p of q.p) p.in = true; q.was = true; q.lost = 0; } y += 0.36; } for (; i < COUNT; i++) { bulk.list[i].gone = true; bulk.list[i].fixed = false; } }
  return {
    s, bulk, yard, parked, count, fill, rack, onDam, thief, tip, places,
    make(o) { o.drop = o.to ? { ...DROPS[o.to], id: o.to } : (() => { const id = ['house', 'farm'][s.turn = ((s.turn ?? (R() * 2 | 0)) + 1) % 2]; return { ...DROPS[id], id }; })(); }, place: (o) => o.drop.name, far: (o) => Math.hypot(o.drop.x - MILL.bay.x, o.drop.z - MILL.bay.z) * 1.5, pick: () => ({ ...MILL.pick }),
    begin() { s.used = true; for (const q of bulk.list) q.gone = q.hid = false; rack(); show(null); },
    equip(o) { Object.assign(o, { st: 'empty', fell: 0, in: 0, aboard: 0, out: 0, t1: 0 }); s.on = true; if (Math.abs(Math.sin((d.yaw - MILL.pick.yaw) / 2)) > 0.35 || Math.hypot(d.x - MILL.pick.x, d.z - MILL.pick.z) > 3.5) kit.put({ x: MILL.pick.x, z: MILL.pick.z, yaw: MILL.pick.yaw, speed: 0 }); tip.fit(who); show(o.drop); },
    strip() { s.on = false; for (const q of bulk.list) if (!q.fixed && q.p.some((p) => p.in)) { q.gone = true; for (const p of q.p) p.in = false; } tip.strip(); s.sleep = J.t; }, end() { s.used = true; s.sleep = J.t; s.go = 0; if (s.rows.length) rack(); },
    hide(v) { if (v) { bulk.stow(); tip.hide(true); } else { tip.hide(false); bulk.unstow(); } }, moved() { tip.behind(); }, reset() { /* they lie as they fell */ },
    step(h) { tip.step(h); }, stepAll(h) { bulk.step(h); }, always(dt) { always(dt); if (s.on) { tip.draw(dt); bulk.turn(dt); } }, go, press: (on, o) => { if (!on) return false; if (can(o)) { finish(o); return true; } return tip.press(); }, button: (o) => (o.st === 'empty' || o.st === 'load' || o.st === 'settle' ? (tip.up ? tip.label() : null) : can(o) ? ['THAT IS ALL', `${o.in} INSIDE THE LINES`] : tip.label()),
    cam: () => tip.cam(), towing: () => s.on, fine: () => tip.straight(), where: (o) => (o.st === 'haul' ? { x: o.drop.x, z: o.drop.z, name: o.drop.name, close: 9 } : { x: MILL.bay.x, z: MILL.bay.z, name: 'THE STACK', close: 7 }),
    page(o) {
      if (o.st !== 'haul') { const q = parked(); return { title: o.title, bill: o.billed, html: `${tip.bar(count(o).aboard / COUNT)}`, hint: o.st === 'load' ? 'HOLD STILL' : o.st === 'settle' ? 'LET THEM SETTLE' : q.ok ? 'STOP THERE' : q.in ? (Math.abs(q.a) >= 0.16 ? 'STRAIGHTEN IT OUT' : Math.abs(q.x) >= 0.85 ? (q.x > 0 ? 'CLOSER TO THE RACK' : 'NOT SO CLOSE TO THE RACK') : q.z > 0 ? 'A LITTLE FURTHER BACK' : 'A LITTLE FORWARD') : 'BACK IN BESIDE THE STACK' }; }
      const D = o.drop, l = Math.hypot(D.x - tip.b.x, D.z - tip.b.z), at = l < 24; return { title: o.title, bill: o.billed, html: `${tip.bar(o.aboard / COUNT)}<div class="row${o.in ? ' on' : ''}">${o.in ? `${o.in} INSIDE THE LINES` : o.fell ? `${o.fell} FELL OFF` : `${o.aboard} LOGS`}</div>`, hint: !at ? (o.aboard ? `${D.name}  ${Math.round(l / 5) * 5} M` : 'NONE LEFT ABOARD. PUSH SOME THERE') : can(o) ? 'PUSH MORE IN, OR CALL IT A DAY' : !o.aboard ? (tip.up ? 'LOWER THE BED' : 'PUSH THEM INSIDE THE LINES') : tip.up ? (tip.s.k > 0.75 ? 'NOW FORWARD, SLOWLY' : 'WAIT FOR IT') : dropAt(D, tip.tail(V).x, V.z, -0.6) ? (((V.x - D.x) * Math.sin(D.yaw) + (V.z - D.z) * Math.cos(D.yaw)) > 1.2 ? 'TOO FAR. THEY LAND BEHIND YOU' : 'STOP. TIP IT') : 'BACK IN BETWEEN THE LINES' };
    },
    key(o) { const D = o.drop, f = D.yaw > 1 ? 1 : -1; kit.put({ x: D.x, z: D.z + f * 15, yaw: D.yaw + Math.PI, speed: 0 }); o.st = 'haul'; o.took = COUNT; o.keyed = true; tip.behind(); fill(); },
    restore: () => { onDam.length = 0; dam(); return 0; }, small: () => bulk.list.filter((q) => !q.fixed && !q.gone && !q.p.some((p) => p.in)).map((q) => { const o = bulk.mid(q, {}), a = q.p[0], b = q.p[1]; o.vx = (a.vx + b.vx) / 2; o.vz = (a.vz + b.vz) / 2; o.speed = Math.hypot(o.vx, o.vz); o.yaw = Math.atan2(b.x - a.x, b.z - a.z); return o; }),
    test: { fill(o) { o.st = 'haul'; o.took = COUNT; fill(); }, half(o) { o.st = 'haul'; fill(8); }, allin(o) { let i = 0; for (const q of bulk.list) { q.hid = false; bulk.put(q, o.drop.x + ((i % 8) - 3.5) * 0.6, W.heightAt(o.drop.x, o.drop.z) + 0.3 + (i / 8 | 0) * 0.45, o.drop.z, 0); q.was = false; i++; } o.st = 'haul'; }, river(o) { void o; const q = bulk.list[0]; bulk.put(q, 168.6, W.heightAt(168.6, 14) + 0.4, 14, 0.5); q.gone = q.hid = false; q.lost = -99; } },
  };
  // (may you call it done: nothing aboard but the one you are keeping, or nothing left to tip, and the bed is down)
  function can(o) { return o.st === 'haul' && !tip.up && (o.in > 0 || !o.aboard) && (!o.aboard || o.aboard === 1 && o.in > 0); }
  void lerp; void dt0; void LEN; void drop;
}
