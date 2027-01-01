// Go-kart test: the crane. A yellow lattice boom on a turntable in the bed of a monster truck, a winch, a chain, and whatever hangs on the end of it.
// It knows nothing about houses: demolish.js hangs a ball on it. Another job can hang something else there (hang({ mesh, r, mass, top })).
//
// On the road it is folded over the cab, the load sits in a cradle, and nothing of it is felt. Standing still it is set up: four legs push out and
// brace the truck, the boom goes up and out, and the pedals and the wheel are the crane's: steer = turn it, gas = up, brake = down.
// The load is a real weight on a chain. It pulls on the end of the boom, the boom pulls on the truck's body, and the body leans, rocks and
// jolts on the same springs it drives on (truckdrive.js). The legs take most of it: this far and no further, and it never goes over.
// The numbers: T.gigs.crane (tune.js). The sounds: gigsound.js, under crane.
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (r, dt) => 1 - Math.exp(-r * dt), R = Math.random, rnd = (k = 1) => (R() * 2 - 1) * k;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), G = 9.8;
// where it is bolted on, in each truck: along (z), the floor it turns on, the hinge, where the load rides; how hard the body is to tip over sideways and nose
// up (the same as in truckdrive.js), how far a wheel may hang before it comes off the ground, and how much of the pull gets past the legs to its springs
const MOUNT = {
  flip: { z: -1.2, deck: 1.86, top: 3.98, ride: [0, 2.98, -2.42], roll2: 1.05, pitch2: 2.05, tight: 0.12, twist: 1, give: 0.19 },
  shaken: { z: -3.1, deck: 2.3, top: 4.78, ride: [0, 3.12, -4.5], roll2: 1.3, pitch2: 2.2, tight: 0.12, twist: 1, give: 0.235 },
  truck: { z: -3.1, deck: 2.3, top: 4.78, ride: [0, 3.12, -4.5], roll2: 1.25, pitch2: 2.6, tight: 0.1, twist: 0.5, give: 0.11 },
};
const LEGS = [[1, 1], [-1, 1], [1, -1], [-1, -1]], PAD = [2.62, 3.5], ROOT = [0.5, 1.02, 2.5], SETUP = 2, BOOM = 620, N = 4, LAP = 0.8, RING = 96;

export function buildCrane(kit, on) {
  const { scene, T, W, d, fx, snd, phone } = kit, mat = new THREE.MeshLambertMaterial({ vertexColors: true }),          // (its own paint: what is between you and the load fades, and this never does)
    C = () => T.gigs.crane, root = new THREE.Group(); root.visible = false; scene.add(root);
  const V = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), shade = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
  const s = { fit: false, on: false, k: 0, dir: 0, x: 0, z: 0, y: 0, yaw: 0, r0: 0, p0: 0, a: 0, a0: 0, w: 0, alpha: 0, u: 0, L: 3, L0: 3, heldT: 0, heldL: 0, turn: 0, lift: 0, lively: 0, hold: 0, tw: 0, twV: 0, sag: 0, sagV: 0, side: 0, sideV: 0, t: 0, slack: 0, load: 1, pull: 0, lifted: 0, dig: [0, 0, 0, 0], jolts: [], rattle: 0, rv: 0, creak: 0, ring: 0, off: false, was: 0, ghost: false };
  const B = { p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0.85, mass: 1500, top: 0.95, mesh: null, was: 0 }, tip = new THREE.Vector3(), tipWas = new THREE.Vector3(), tv = new THREE.Vector3(), F = new THREE.Vector3(), o0 = new THREE.Vector3(), pads = LEGS.map(() => new THREE.Vector3());
  const kind = () => MOUNT[kit.vehicle()] || MOUNT.truck, real = () => (d.flip ? T.flip : d.shaken ? T.shaken : null), heavy = () => { const q = real(); return q ? q.lbs * 0.4536 : 4300 * T.truck.weight; };
  const tall = () => s.y + C().height, straight = () => Math.atan2(tall() - s.hy, C().reach), far = () => Math.hypot(C().reach, tall() - s.hy);

  // ---------------------------------------------------------------- what it is made of
  const YEL = '#f6b71c', DK = '#2b2e33', ST = '#8d949b';
  // a stretch of lattice, `l` long, along +z from 0: four rails and the zigzag between them
  const lattice = (w, l) => { const P = new Parts(), q = w / 2, n = Math.max(3, Math.round(l / (w * 1.15))), st = l / n, b = 0.052 * (0.7 + w); for (const x of [-q, q]) for (const y of [-q, q]) P.box(b * 1.35, b * 1.35, l, YEL, [x, y, l / 2]); const dg = Math.hypot(w, st), a = Math.atan2(w, st); for (let i = 0; i < n; i++) { const z = (i + 0.5) * st, f = i % 2 ? 1 : -1; for (const e of [-q, q]) { P.box(b * 0.8, b * 0.8, dg, YEL, [e, 0, z, f * a, 0, 0]); P.box(b * 0.8, b * 0.8, dg, YEL, [0, e, z, 0, f * a, 0]); } } for (const z of [0.03, l - 0.03]) for (const e of [-q, q]) { P.box(w, b * 1.6, b * 1.6, DK, [0, e, z]); P.box(b * 1.6, w, b * 1.6, DK, [e, 0, z]); } return shade(P.mesh(mat)); };
  const SIZE = [0.68, 0.55, 0.43, 0.32]; let secs = [], secL = 0, made = '';
  // (made again when the panel makes it longer)
  function sections(l) { const k = l.toFixed(1); if (k === made) return; made = k; for (const m of secs) { m.removeFromParent(); m.geometry.dispose(); } secL = (l + (N - 1) * LAP) / N; secs = SIZE.map((w, i) => { const m = lattice(w, secL); if (i === N - 1) { const P = new Parts(); P.cyl(0.3, 0.3, 0.13, DK, [0, 0, secL + 0.06, 0, 0, Math.PI / 2], 18).cyl(0.1, 0.1, 0.5, ST, [0, 0, secL + 0.06, 0, 0, Math.PI / 2], 10).box(0.08, 0.5, 0.5, YEL, [0.17, 0, secL - 0.05]).box(0.08, 0.5, 0.5, YEL, [-0.17, 0, secL - 0.05]).ball(0.07, '#ff2a14', [0, 0.38, secL + 0.02], 1); m.add(shade(P.mesh(mat))); } root.add(m); return m; }); }
  // the mast: it turns with the boom. Behind the hinge the winch, and a weight with something written on it
  const masts = {}; { const t = canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#f6b71c'; g.fillRect(0, 0, w, h); g.fillStyle = '#17130c'; for (let x = -h; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 28, h); g.lineTo(x + 28 + 26, h - 26); g.lineTo(x + 26, h - 26); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x, 26); g.lineTo(x + 28, 26); g.lineTo(x + 54, 0); g.lineTo(x + 26, 0); g.closePath(); g.fill(); } g.font = 'bold 62px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MOSTLY SAFE', w / 2, h / 2 + 3); }), sm = new THREE.MeshLambertMaterial({ map: t }), ym = new THREE.MeshLambertMaterial({ color: '#f6b71c' });
    for (const v of ['flip', 'shaken']) { const K = MOUNT[v], h = K.top - K.deck, P = new Parts(), g = new THREE.Group(); P.cyl(0.52, 0.56, 0.16, DK, [0, 0.08, 0], 22).cyl(0.44, 0.44, 0.1, ST, [0, 0.21, 0], 22); for (const x of [-0.2, 0.2]) { P.box(0.09, h - 0.15, 0.3, YEL, [x, h / 2 + 0.1, 0]); P.box(0.11, 0.42, 0.5, YEL, [x * 1.9, h - 0.02, 0]); } for (let y = 0.5; y < h - 0.3; y += 0.45) P.box(0.34, 0.07, 0.09, YEL, [0, y, 0.1]).box(0.34, 0.07, 0.09, YEL, [0, y + 0.2, -0.1]); P.cyl(0.11, 0.11, 0.95, ST, [0, h, 0, 0, 0, Math.PI / 2], 12).box(0.7, 0.14, 1.0, DK, [0, h - 0.24, -0.5]).cyl(0.24, 0.24, 0.5, ST, [0, h + 0.1, -0.42, 0, 0, Math.PI / 2], 16).cyl(0.31, 0.31, 0.05, DK, [0.26, h + 0.1, -0.42, 0, 0, Math.PI / 2], 16).cyl(0.31, 0.31, 0.05, DK, [-0.26, h + 0.1, -0.42, 0, 0, Math.PI / 2], 16); g.add(shade(P.mesh(mat))); const cw = shade(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.42), [ym, ym, ym, ym, sm, sm])); cw.position.set(0, h - 0.02, -1.0); g.add(cw); g.visible = false; root.add(g); masts[v] = g; } masts.truck = masts.shaken; }
  // what it stands on, and the cradle: bolted to the body, so they lean with it. The two without a bed get a rack over the tail
  const beds = {}; for (const v of ['flip', 'shaken']) { const K = MOUNT[v], P = new Parts(), [, ry, rz] = K.ride, y = K.deck; if (v === 'flip') { P.box(1.3, 0.1, 2.0, DK, [0, y - 0.04, -1.72]); for (const x of [-0.5, 0.5]) P.box(0.12, 0.5, 0.12, DK, [x, y - 0.28, -1.2]).box(0.12, 0.5, 0.12, DK, [x, y - 0.28, -2.3]); } else { P.box(1.36, 0.12, 2.75, DK, [0, y - 0.05, -3.92]); for (const x of [-0.6, 0.6]) P.tube([[x, y - 0.1, -5.1], [x, y - 0.6, -3.9], [x * 0.9, 1.1, -2.65]], 0.07, YEL, false, 12, 7).tube([[x, y - 0.1, -3.5], [x * 0.9, 1.15, -2.55]], 0.06, DK, false, 8, 6).box(0.08, 0.3, 2.7, YEL, [x * 1.13, y + 0.08, -3.92]); } for (const a of [0.5, 2.07, 3.64, 5.21]) { const cx = Math.cos(a), cz = Math.sin(a); P.box(0.14, ry - y - 0.3, 0.14, YEL, [cx * 0.6, (ry + y - 0.25) / 2 - 0.02, rz + cz * 0.6, cz * 0.35, 0, -cx * 0.35]); } P.add(new THREE.TorusGeometry(0.66, 0.06, 8, 24), ST, [0, ry - 0.5, rz, Math.PI / 2, 0, 0]); beds[v] = shade(P.mesh(mat)); beds[v].visible = false; } beds.truck = beds.shaken;
  // (loose things in the bed. They have no business there)
  const junk = (() => { const P = new Parts(); P.cyl(0.15, 0.11, 0.26, '#9aa1a8', [0, 0.13, 0], 12).add(new THREE.TorusGeometry(0.14, 0.012, 5, 14, Math.PI), '#4a4d52', [0, 0.26, 0]); const a = shade(P.mesh(mat)), P2 = new Parts(); P2.box(0.06, 0.05, 0.4, '#c4261d', [0, 0.03, 0]).cyl(0.07, 0.07, 0.06, ST, [0, 0.035, 0.2], 6); return [a, shade(P2.mesh(mat))]; })();
  // the legs: a beam out of the frame, a second one out of the first, and a foot. Unit long, stretched between their two ends
  const bar = (w, c, n) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(w, w, 1), new THREE.MeshLambertMaterial({ color: c }), n); m.frustumCulled = false; m.castShadow = true; root.add(m); return m; }, outer = bar(0.24, YEL, 4), inner = bar(0.17, '#d8dde2', 4), jack = bar(0.15, '#eef1f4', 4), sleeve = bar(0.25, YEL, 4);
  const foot = (() => { const P = new Parts(); P.cyl(0.2, 0.46, 0.12, DK, [0, 0.1, 0], 14).cyl(0.48, 0.48, 0.07, YEL, [0, 0.035, 0], 14); const m = new THREE.InstancedMesh(P.bake(), mat, 4); m.frustumCulled = false; m.castShadow = true; root.add(m); return m; })();
  const link = new THREE.TorusGeometry(0.135, 0.047, 6, 10).scale(0.78, 1.42, 1), LINKS = 46, chain = new THREE.InstancedMesh(link, new THREE.MeshLambertMaterial({ color: '#7d848b' }), LINKS); chain.frustumCulled = false; chain.castShadow = true; root.add(chain);
  const between = (m, i, a, b) => { V3.subVectors(b, a); const l = V3.length() || 1e-3; Q.setFromUnitVectors(V.set(0, 0, 1), V3.divideScalar(l)); m.setMatrixAt(i, M.compose(V.addVectors(a, b).multiplyScalar(0.5), Q, V2.set(1, 1, l))); m.instanceMatrix.needsUpdate = true; };

  // where it will come down (on whatever is there, roof or grass), and how far it reaches from here
  const drape = (n, rings) => { const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * rings * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * rings * 4), 4)); for (let r = 0; r + 1 < rings; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = r * n + i, b = r * n + j; idx.push(a, a + n, b, b, a + n, b + n); } g.setIndex(idx); return g; };
  const skin = (o, t) => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: o, depthWrite: false, depthTest: t, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 });
  const both = (g, a, b, order) => [skin(a, true), skin(b, false)].map((m, i) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order + i; q.visible = false; scene.add(q); return q; }), MN = 26, MR = [0, 0.55, 0.93, 1, 1.16], spotG = drape(MN, 5), spotM = both(spotG, 1, 0.6, 6), ringG = drape(RING, 4), ringM = both(ringG, 1, 0.35, 4), TELL = [[1, 1, 1], [1, 0.45, 0.05], [1, 0.08, 0.05]]; let ringT = 0;
  function spotAt(x, z) {
    const P = spotG.attributes.position, K = spotG.attributes.color, told = on.tell?.(x, z, B.r) || 0, c = TELL[told]; for (let r = 0; r < 5; r++) for (let i = 0; i < MN; i++) { const a = i / MN * 6.2832, q = MR[r] * B.r, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, k = r * MN + i; P.setXYZ(k, X, on.under(X, Z) + 0.06, Z); if (r < 3) K.setXYZW(k, 0.02, 0.02, 0.03, r < 2 ? 0.62 : 0.5); else K.setXYZW(k, c[0], c[1], c[2], r === 3 ? 0.95 : 0.0); } P.needsUpdate = K.needsUpdate = true;
  }
  function ringAt(x, z, rad) { const P = ringG.attributes.position, K = ringG.attributes.color, w = B.r; for (let i = 0; i < RING; i++) { const a = i / RING * 6.2832, sx = Math.sin(a), cz = Math.cos(a), c = TELL[on.tell?.(x + sx * rad, z + cz * rad, w * 0.8) || 0], hot = c !== TELL[0] ? 1.7 : 1; [-w, -w * 0.86, w * 0.86, w].forEach((q, r) => { const X = x + sx * (rad + q), Z = z + cz * (rad + q), k = r * RING + i; P.setXYZ(k, X, W.heightAt(X, Z) + 0.08, Z); K.setXYZW(k, c[0], c[1], c[2], (r === 0 || r === 3 ? 0.42 : 0.15) * hot); }); } P.needsUpdate = K.needsUpdate = true; }

  // ---------------------------------------------------------------- the load
  function hang(o) { if (B.mesh) B.mesh.removeFromParent(); Object.assign(B, { mesh: o.mesh, r: o.r, mass: o.mass, top: o.top ?? o.r + 0.1 }); root.add(o.mesh); }
  const bodyAt = (x, y, z, o) => { const b = kit.body(); b.updateWorldMatrix(true, false); return b.localToWorld(o.set(x, y, z)); }, mine = (o) => { const K = kind(); return bodyAt(...K.ride, o); };
  function fit() { s.fit = true; s.on = false; s.k = s.dir = 0; s.w = s.u = 0; root.visible = !s.off; dress(); rest(); }
  function dress() { const v = kit.vehicle(), K = kind(), b = kit.body(); for (const k of ['flip', 'shaken']) { beds[k].visible = masts[k].visible = false; } const m = beds[v] || beds.truck; if (m.parent !== b) b.add(m); m.visible = (masts[v] || masts.truck).visible = true; junk.forEach((j, i) => { if (j.parent !== b) b.add(j); j.visible = true; j.userData.at = v === 'flip' ? [[0.5, K.deck + 0.02, -0.95], [-0.48, K.deck + 0.02, -1.5]][i] : [[0.54, K.deck + 0.02, -3.5], [-0.5, K.deck + 0.02, -3.75]][i]; }); }
  function strip() { s.fit = s.on = false; s.k = s.dir = 0; root.visible = false; free(); for (const k of ['flip', 'shaken']) beds[k].removeFromParent(); for (const j of junk) j.removeFromParent(); for (const m of [...spotM, ...ringM]) m.visible = false; snd.crane.set(0, 0); }
  function hide(h) { s.off = h; root.visible = s.fit && !h; if (h) { now(); for (const m of [...spotM, ...ringM]) m.visible = false; snd.crane.set(0, 0); for (const k of ['flip', 'shaken']) beds[k].visible = false; for (const j of junk) j.visible = false; } else if (s.fit) { dress(); rest(); } }
  const rest = () => { mine(B.p); B.v.set(0, 0, 0); s.slack = 0; };
  // folded up this instant, wherever it was: the truck has been put somewhere else
  function now() { s.on = false; s.k = s.dir = 0; s.w = s.u = s.turn = s.lift = 0; free(); if (s.fit) rest(); }
  function free() { d.twist = 0; d.shiver = 0; d.haul = null; d.tight = 0; s.jolts.length = 0; s.tw = s.twV = 0; s.dig.fill(0); }

  // ---------------------------------------------------------------- setting it up and packing it up. It always packs up, whatever the load is lying under
  const can = () => s.fit && !s.off && !s.on && d.speed < 1.4 && !d.air && !(d.over > 0) && Math.abs(d.roll) < 0.35 && Math.abs(d.pitch) < 0.35;
  function setUp() {
    if (!can()) return false; const K = kind(), c = Math.cos(d.yaw), n = Math.sin(d.yaw); Object.assign(s, { on: true, dir: 1, k: 0, x: d.x, z: d.z, y: W.heightAt(d.x, d.z), yaw: d.yaw, r0: d.roll, p0: d.pitch, a: d.yaw, w: 0, alpha: 0, u: 0, turn: 0, lift: 0, heldT: 0, heldL: 0, lively: 0, hold: 0, t: 0, L: 1.8, sag: 0, sagV: 0, side: 0, sideV: 0, ghost: false, lifted: 0, down: false });
    s.bx = d.x + n * K.z; s.bz = d.z + c * K.z; s.hy = s.y + K.top; free(); d.tight = K.tight; sections(far()); LEGS.forEach(([a, f], i) => { const x = a * PAD[0], z = f * PAD[1]; pads[i].set(d.x + x * c + z * n, 0, d.z - x * n + z * c); pads[i].y = W.heightAt(pads[i].x, pads[i].z); }); snd.crane.hiss(1); snd.winch(1.9); return true;
  }
  function pack() { if (!s.on || s.dir < 0) return false; s.dir = -1; s.ghost = true; s.a0 = s.a; s.L0 = s.L; point(s.k, tip); o0.copy(B.p).sub(tip); o0.y += s.L; s.w = s.u = s.turn = s.lift = 0; snd.winch(2); snd.crane.hiss(0.8); return true; }
  const press = () => (s.on ? pack() : setUp());

  // ---------------------------------------------------------------- the end of the boom, k of the way up (1 = at work)
  const el = (k) => (k < 0.58 ? lerp(0.015, 1.12, sst(0.2, 0.58, k)) : lerp(1.12, straight(), sst(0.58, 1, k))), long = (k) => lerp(secL, far(), sst(0.32, 0.97, k));
  function point(k, o) { const e = k >= 1 ? straight() : el(k), l = k >= 1 ? far() : long(k); return o.set(s.bx + Math.sin(s.a) * Math.cos(e) * l, s.hy + Math.sin(e) * l, s.bz + Math.cos(s.a) * Math.cos(e) * l); }
  // the way the body leans carries the end of the boom along: nearly all of that is taken out again at the turntable
  function leaned(o) { const q = C().aim; if (q <= 0) return o; const r = d.roll - s.r0, p = d.pitch - s.p0, c = Math.cos(s.yaw), n = Math.sin(s.yaw), x = o.x - s.x, y = o.y - s.y, z = o.z - s.z, lx = x * c - z * n, lz = x * n + z * c, dx = -y * r * q, dz = -y * p * q; o.y += (lx * r + lz * p) * q; o.x += dx * c + dz * n; o.z += -dx * n + dz * c; return o; }

  // ---------------------------------------------------------------- one step of it, standing. It takes the truck's own step along
  const crank = (h) => {
    const A = C(), ms = A.turn, t = -s.turn, go = Math.abs(t) > 0.05; s.heldT = go && Math.sign(t) * (s.w || t) >= 0 ? s.heldT + h * Math.min(1, 0.4 + Math.abs(t)) : 0;
    const want = go ? Math.sign(t) * ms * Math.min(1, Math.abs(t) ** 1.2) * (0.1 + 0.9 * clamp(s.heldT / 1.7) ** 1.35) : 0, acc = (want * s.w < 0 ? 2.1 : Math.abs(want) < Math.abs(s.w) ? 1.15 : 0.62) * ms / 0.72, was = s.w; s.w += clamp(want - s.w, -acc * h, acc * h); s.alpha += ((s.w - was) / h - s.alpha) * ease(30, h); s.a += s.w * h;
    // the winch. Let go of it and the brake bites at once; held down long enough it just lets the chain run
    const l = s.lift, up = l > 0.05, dn = l < -0.05; s.heldL = (up && s.u <= 0.01) || (dn && s.u >= -0.01) ? s.heldL + h : 0; const to = up ? -(0.5 + 2.3 * clamp(s.heldL / 0.9)) * l : dn ? (0.6 + 9.6 * clamp((s.heldL - 0.18) / 0.75) ** 1.4) * -l : 0, au = to ? (dn ? 9.5 : 7) : 26; s.u += clamp(to - s.u, -au * h, au * h);
    const lo = B.top + 0.7, hang = tip.distanceTo(B.p), hi = tip.y - W.heightAt(B.p.x, B.p.z) - B.r + 0.9; if (s.u > 0 && s.L > hang + 0.5) s.u = 0; s.L += s.u * h; if (s.L < lo) { s.L = lo; s.u = Math.max(0, s.u); } if (s.L > hi) { s.L = Math.max(lo, hi); s.u = Math.min(0, s.u); }
  };
  function swing(h) {
    const A = C(), p = B.p, v = B.v, m = B.mass; leaned(point(1, tip)); tv.copy(tip).sub(tipWas).divideScalar(h); tipWas.copy(tip); if (tv.length() > 60) tv.set(0, 0, 0);
    // left alone it is a slow, lazy pendulum. At careful speeds somebody is holding it still with the winch and the boom; flung about, or just after a hard stop, nobody is
    const fast = clamp((Math.abs(s.w) / A.turn - 0.42) / 0.45); if (fast > 0.25) s.hold = 0.24; else s.hold -= h; s.lively += ((s.hold > 0 ? Math.max(fast, s.lively) : 0) - s.lively) * ease(s.hold > 0 ? 5 : 9, h); const calm = (1 - s.lively) * (1 - clamp(s.slack / 0.25)), w0 = 4.1 / Math.max(0.3, A.settle), ox = p.x - tip.x, oz = p.z - tip.z, kx = Math.max(0, w0 * w0 - G / Math.max(1, s.L)) * calm + 0.45 * (1 - calm) + 8 * Math.max(0, Math.hypot(ox, oz) - 2), c = 1.55 * w0 * calm + 1.1 * w0 * Math.max(0, 1 - s.lively - calm) + 0.12,          // (it flies out a couple of metres, and no further)
      px = clamp(kx * Math.hypot(ox, oz), 0, 24) / Math.max(0.01, Math.hypot(ox, oz));
    v.y -= G * h; v.x += (-ox * px - c * (v.x - tv.x * 0.86)) * h; v.z += (-oz * px - c * (v.z - tv.z * 0.86)) * h; if (v.length() > 34) v.setLength(34); p.addScaledVector(v, h);
    // the chain only ever pulls
    V.copy(p).sub(tip); const l = V.length() || 1e-3; let j = 0; if (l > s.L) { V.divideScalar(l); const rel = v.dot(V) - tv.dot(V) - s.u; if (rel > 0) { const snap = s.slack > 0.06 && rel > 1; j = rel * (snap ? 1.16 : 1); v.addScaledVector(V, -j); if (snap && rel > 1.8) { snd.crane.chain(p, clamp(rel / 7, 0.25, 1)); s.rattle = 1; } } p.copy(tip).addScaledVector(V, s.L); s.slack = 0; } else { s.slack = s.L - l; if (s.slack < 0.03) V.divideScalar(l); }
    // (what it pulls with: a blow is over in one step, so it is spread over a few)
    const t = Math.min(j * m / h, m * G * 14); s.pull += (t - s.pull) * ease(38, h); s.load = s.pull / (m * G); F.copy(V).normalize().multiplyScalar(s.pull);
    const g = W.heightAt(p.x, p.z) + B.r; if (p.y < g) { p.y = g; const q = -v.y; if (q > 1.2) { on.slam?.(p, q); if (q > 2) struck(0, q * 0.25, 0); } v.y = q > 0 ? q * 0.1 : v.y; const f = Math.exp(-5 * h); v.x *= f; v.z *= f; }
    // (never into the truck it hangs from)
    { const x = p.x - s.x, z = p.z - s.z, q = Math.hypot(x, z), most = 3.1 + B.r; if (q < most && p.y < s.y + 5.2) { const nx = x / (q || 1), nz = z / (q || 1); p.x += nx * Math.min(most - q, 0.15); p.z += nz * Math.min(most - q, 0.15); const r = v.x * nx + v.z * nz; if (r < 0) { v.x -= 1.3 * r * nx; v.z -= 1.3 * r * nz; } } }
    on.touch?.(h, B, tip);
  }
  // it has hit something: dx, dy, dz = how much speed that took off it. It comes back through the chain and the boom a moment later
  function struck(dx, dy, dz) { const k = B.mass * C().jolt; s.jolts.push({ t: 0.07, x: dx * k, y: dy * k, z: dz * k }); if (s.jolts.length > 8) s.jolts.shift(); }

  // standing there: the legs hold it where it is. Everything else is up to the springs
  function brace(h, inp, monster) {
    if (!s.on) return false; if (Math.hypot(d.x - s.x, d.z - s.z) > 0.8) { now(); return false; } s.t += h; const K = kind(), A = C();          // (somebody has put the truck down somewhere else)
    if (s.dir) { s.k = clamp(s.k + s.dir * h / SETUP); moving(h); if (s.dir > 0 && s.k >= 1) { s.dir = 0; s.ghost = false; B.v.set(0, 0, 0); tipWas.copy(tip); s.pull = B.mass * G; } else if (s.dir < 0 && s.k <= 0) { s.dir = 0; s.on = false; free(); rest(); on.packed?.(); } }
    else { crank(h); swing(h); }
    const at = s.dir ? sst(0.3, 1, s.k) : 1, mass = heavy(), share = K.give * A.sway, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw); if (s.dir) F.set(0, -B.mass * G * at, 0);
    // what hangs there, and the boom itself half way along, turned into how hard they tip the body sideways (r) and nose down (p)
    const tipIt = (x, y, z, fx1, fy, fz1) => { const rx = x - s.x, rz = z - s.z, lx = rx * cy - rz * sy, lz = rx * sy + rz * cy, f = fx1 * cy - fz1 * sy, g = fx1 * sy + fz1 * cy, ry = y - s.y - 1.4; return [(lx * fy - ry * f) / (mass * K.roll2), (lz * fy - ry * g) / (mass * K.pitch2)]; };
    let [r, p] = tipIt(tip.x, tip.y, tip.z, F.x, F.y, F.z); const [br, bp] = tipIt((tip.x + s.bx) / 2, tip.y, (tip.z + s.bz) / 2, 0, -BOOM * G * at, 0); r += br; p += bp; d.rv += r * share * h; d.pv += p * share * h; d.vy += (F.y + B.mass * G * 0.6) * 8 * share / mass * h;
    for (let i = s.jolts.length; i--;) { const q = s.jolts[i]; if ((q.t -= h) > 0) continue; s.jolts.splice(i, 1); const [jr, jp] = tipIt(tip.x, tip.y, tip.z, q.x, q.y, q.z), k = 0.11 * (0.35 + 3.4 * kind().give); const a = clamp(jr * k, -0.85, 0.85), b = clamp(jp * k, -0.6, 0.6); d.rv += a; d.pv += b; d.vy += clamp(q.y / mass * 0.5 - Math.abs(a) * 0.3, -1.2, 1.2); if (d.haul) { d.haul.kr += a * 0.5; d.haul.kp += b * 0.5; } s.sagV += q.y / mass * 0.5 + 0.7 * Math.abs(a); s.sideV += a * 1.2; s.rattle = Math.max(s.rattle, clamp(Math.abs(a) + Math.abs(b))); s.twV += rnd(0.25) * (Math.abs(a) + Math.abs(b)); }
    // the legs: this far, and no further
    const lr = d.roll - s.r0, lp = d.pitch - s.p0, stop = (x, v, lim) => (Math.abs(x) > lim ? -(x - Math.sign(x) * lim) * 330 - (x * v > 0 ? v * 13 : v * 4) : 0); d.rv += stop(lr, d.rv, 0.135) * h; d.pv += stop(lp, d.pv, 0.075) * h;
    // starting and stopping the boom twists it the other way
    s.twV += (-s.alpha * 1.9 * A.sway * K.twist - 78 * s.tw - 5.2 * s.twV) * h; s.tw = clamp(s.tw + s.twV * h, -0.075, 0.075); d.haul ||= { r: 0, p: 0, kr: 0, kp: 0 }; d.haul.r = lr * 0.55; d.haul.p = lp * 0.5; d.twist = K.twist === 1 ? s.tw : 0;
    d.vx = d.vz = d.w = 0; const base = d.y; d.anchored = true; monster.step(h, { ...inp, steer: 0, gas: 0, brake: 0, boost: 0, hand: false, turbo: false }); d.anchored = false; d.x = s.x; d.z = s.z; d.yaw = s.yaw + (K.twist === 1 ? 0 : s.tw); if (!isFinite(d.y)) d.y = base; if (d.y > s.y + 0.2) { d.y = s.y + 0.2; d.vy = Math.min(0, d.vy); } d.air = false; d.airTime = 0; d.over = 0; d.vx = d.vz = d.vf = d.vl = d.w = 0; d.speed = 0; d.rearSpeed = 0; for (const q of d.wheel) q.spin = 0;
    // (the engine only has the pumps to turn)
    const busy = clamp(Math.abs(s.w) / A.turn + Math.abs(s.u) / 5 + (s.dir ? 0.7 : 0)); d.gas = 0.1 + 0.3 * busy; d.pGas = 0; d.revs += (0.12 + 0.3 * busy - d.revs) * ease(4, h);
    // the boom gives a little
    s.sagV += ((s.load - 1) * 9 - s.sag * 150 - s.sagV * 3.2) * h; s.sag = clamp(s.sag + s.sagV * h, -0.35, 0.55); s.sideV += (-s.alpha * 3 - s.side * 120 - s.sideV * 3) * h; s.side = clamp(s.side + s.sideV * h, -0.4, 0.4); return true;
  }
  // on the way up, or down again: the load is carried along, through anything
  function moving(h) {
    const K = kind(); if (s.dir < 0) { s.a = s.a0 + wrap(s.yaw - s.a0) * (1 - sst(0.25, 0.95, s.k)); s.L = lerp(1.7, s.L0, sst(0.55, 1, s.k)); } point(s.k, tip); mine(V2); const q = sst(0.24, 0.8, s.k);
    if (s.dir > 0) { const a = Math.max(on.under(tip.x, tip.z, B.r), on.clear?.() ?? -99), y = Math.max(s.y + 3.6, a + B.r + 0.9);          // (high enough to turn over all of it)
      s.L = lerp(1.7, Math.max(B.top + 0.7, tall() - y), sst(0.62, 1, s.k)); V.copy(tip); V.y -= s.L; } else { V.copy(tip); V.y -= s.L; V.addScaledVector(o0, sst(0.45, 1, s.k)); }
    V3.lerpVectors(V2, V, q); V3.y += Math.sin(q * Math.PI) * 1.1; B.v.copy(V3).sub(B.p).divideScalar(Math.max(h, 1e-3)).multiplyScalar(0.1); B.p.copy(V3); tipWas.copy(tip); if (!s.down && s.k > 0.2 && s.dir > 0) { s.down = true; snd.crane.stamp(); for (const q of pads) fx.burst(q.x, q.y + 0.08, q.z, W.surfAt(q.x, q.z), 2.2); d.vy += 0.5; }
    void K;
  }

  // ---------------------------------------------------------------- what you see
  const H = new THREE.Vector3(), E = new THREE.Vector3(), dirn = new THREE.Vector3(), rgt = new THREE.Vector3(), A1 = new THREE.Vector3(), A2 = new THREE.Vector3(), A3 = new THREE.Vector3(), A4 = new THREE.Vector3(); let groan = 0, puff = 0, clink = 0;
  function draw(dt, look) {
    if (!s.fit || s.off) return; const K = kind(), v = kit.vehicle(); dress(); if (!secs.length) { s.hy = s.y + K.top; sections(Math.hypot(C().reach, C().height - K.top)); }
    // the mast turns on the deck, and leans with it
    const mast = masts[v] || masts.truck, b = kit.body(); bodyAt(0, K.deck, K.z, A1); b.getWorldQuaternion(Q); const rel = s.on ? wrap(s.a - s.yaw) : 0; Q.multiply(Q2.setFromAxisAngle(UP, rel)); mast.position.copy(A1); mast.quaternion.copy(Q); H.set(0, K.top - K.deck, 0).applyQuaternion(Q).add(A1);
    // the boom: from the hinge to where its end is, bent a little
    if (s.on) { E.copy(tip); rgt.set(Math.cos(s.a), 0, -Math.sin(s.a)); E.y -= s.sag * 0.34; E.addScaledVector(rgt, s.side * 0.5); } else { dirn.set(0, 0.015, 1).applyQuaternion(Q).normalize(); E.copy(H).addScaledVector(dirn, secL); }
    const l = H.distanceTo(E), bow = s.on ? s.sag * 0.3 + 0.1 * s.k : 0, at = (t, o) => { o.lerpVectors(H, E, t); o.y += Math.sin(Math.PI * t) * bow; return o; };
    secs.forEach((m, i) => { const t0 = (l - secL) / (N - 1) * i / l, t1 = Math.min(1, t0 + secL / l); at(t0, A2); at(t1, A3); V.subVectors(A3, A2).normalize(); m.position.copy(A2); M.lookAt(V, V2.set(0, 0, 0), UP); m.quaternion.setFromRotationMatrix(M); });
    // the load, and the chain
    if (!s.on) mine(B.p); B.mesh.position.copy(B.p); const live = s.on && s.k > 0.3; A2.copy(E); A2.y -= 0.25; if (live) V2.subVectors(A2, B.p).normalize(); else V2.set(0, 1, 0).applyQuaternion(b.getWorldQuaternion(Q)); Q.setFromUnitVectors(UP, V2); if (s.slack < 0.1) B.mesh.quaternion.slerp(Q, ease(14, dt)); A3.copy(V2.set(0, 1, 0).applyQuaternion(B.mesh.quaternion)).multiplyScalar(B.top).add(B.p);
    let n = 0; if (live) { const len = A2.distanceTo(A3), loose = Math.sqrt(Math.max(0, s.slack)) * 0.75, step1 = 0.3, cnt = Math.min(LINKS, Math.max(1, Math.round(len / step1))), put = (t, o) => { o.lerpVectors(A3, A2, t); const w = Math.sin(Math.PI * t) * loose + Math.sin(s.t * 26 + t * 9) * s.rattle * 0.05; o.x += w * rgt.x; o.z += w * rgt.z; return o; }; put(0, A1); for (let i = 0; i < cnt; i++) { put((i + 1) / cnt, V2); dirn.subVectors(V2, A1); const q = dirn.length() || 1e-3; Q.setFromUnitVectors(UP, dirn.divideScalar(q)); Q.multiply(Q2.setFromAxisAngle(UP, i % 2 ? Math.PI / 2 : 0)); M.compose(V.addVectors(A1, V2).multiplyScalar(0.5), Q, V3.set(1, clamp(q / step1, 0.6, 1.25), 1)); chain.setMatrixAt(n++, M); A1.copy(V2); } } chain.count = n; chain.instanceMatrix.needsUpdate = true;
    // the legs
    const g = kit.rig().group; g.updateWorldMatrix(true, false); const lk = s.on ? (s.dir < 0 ? sst(0, 0.3, s.k) : sst(0, 0.13, s.k)) : 0, dk = s.on ? (s.dir < 0 ? sst(0.05, 0.22, s.k) : sst(0.1, 0.2, s.k)) : 0; LEGS.forEach(([a, f], i) => { g.localToWorld(A1.set(a * ROOT[0], ROOT[1], f * ROOT[2])); if (!s.on) { g.localToWorld(A2.set(a * (ROOT[0] + 0.34), ROOT[1], f * (ROOT[2] + 0.3))); } else { A2.copy(pads[i]); A2.y += 0.92; g.localToWorld(A4.set(a * (ROOT[0] + 0.34), ROOT[1], f * (ROOT[2] + 0.3))); A2.lerpVectors(A4, V.copy(A2), lk); } A3.lerpVectors(A1, A2, s.on ? 0.55 : 1); between(outer, i, A1, A3); between(inner, i, A1, A2); A4.copy(A2); A4.y -= 0.3; A3.copy(A2); A3.y = lerp(A2.y - 0.4, pads[i].y - s.dig[i], s.on ? dk : 0); if (!s.on) A3.y = A2.y - 0.4; V.copy(A2); V.y += 0.24; between(sleeve, i, A1.copy(V), A4); between(jack, i, A1.copy(A2), A4.copy(A3)); M.makeTranslation(A3.x, A3.y, A3.z); foot.setMatrixAt(i, M); }); foot.instanceMatrix.needsUpdate = true;
    // what it does to the truck, and what that sounds like
    const lr = s.on ? d.roll - s.r0 : 0, rate = Math.abs(d.rv) + Math.abs(d.pv); s.rattle *= Math.exp(-3.2 * dt); if (s.on && !s.dir) {
      const up1 = d.wheel.filter((q) => !q.hit).length; if (up1 && !s.lifted) { s.lifted = 1; on.lifted?.(); } else if (!up1) s.lifted = 0; const big = clamp(Math.abs(lr) / 0.135); LEGS.forEach(([a], i) => { const k = Math.sign(-lr) === a ? big : 0, soft = W.surfAt(pads[i].x, pads[i].z); if (k > 0.85 && (soft === 0 || soft === 7 || soft === 1)) s.dig[i] = Math.min(0.13, s.dig[i] + dt * 0.12 * k); });
      if ((groan -= dt) < 0 && (big > 0.55 || rate > 0.35)) { groan = 0.35 + R() * 0.8; snd.crane.groan({ x: d.x, y: d.y + 1, z: d.z }, clamp(0.25 + big * 0.6 + rate * 0.3)); } if ((puff -= dt) < 0 && rate > 0.45) { puff = 0.16; const q = pads[(R() * 4) | 0]; fx.burst(q.x, q.y + 0.06, q.z, W.surfAt(q.x, q.z), 0.9); } if ((clink -= dt) < 0 && (rate > 0.4 || s.rattle > 0.25)) { clink = 0.09 + R() * 0.2; snd.crane.tick({ x: d.x, y: d.y + 2, z: d.z }, clamp(rate * 0.5 + s.rattle)); }
      const sp = Math.hypot(B.v.x, B.v.y, B.v.z); snd.crane.set(clamp(Math.abs(s.w) / C().turn * 0.8 + Math.abs(s.u) * 0.16 + (s.turn || s.lift ? 0.16 : 0)), clamp((sp - 3.2) / 9), s.u < 0 ? 1.18 : 1);
    } else snd.crane.set(s.dir ? 0.85 : 0, 0, s.dir > 0 ? 1.1 : 0.95);
    junk.forEach((j, i) => { const [x, y, z] = j.userData.at, q = clamp(rate * 0.05 + s.rattle * 0.09, 0, 0.12); j.position.set(x + Math.sin(s.t * 31 + i) * q * 0.4, y + Math.abs(Math.sin(s.t * (19 + i * 5))) * q, z + Math.cos(s.t * 27 + i * 2) * q * 0.4); j.rotation.set(Math.sin(s.t * 23 + i) * q * 2, i * 1.1, Math.sin(s.t * 29) * q * 2); });
    d.shiver = s.on ? clamp(rate * 0.3 + s.rattle * 0.8) : 0;
    // the mark under it, and the ring
    const show = s.on && !s.dir; for (const m of spotM) m.visible = show; if (show) spotAt(B.p.x, B.p.z); const want = look && !s.on ? 1 : 0; s.ring += (want - s.ring) * ease(6, dt); const vis = s.ring > 0.02; for (const m of ringM) m.visible = vis; if (vis) { ringM[0].material.opacity = s.ring; ringM[1].material.opacity = 0.35 * s.ring; if ((ringT -= dt) <= 0 || d.speed > 0.1) { ringT = 0.15; ringAt(d.x + Math.sin(d.yaw) * K.z, d.z + Math.cos(d.yaw) * K.z, C().reach); } }
  }
  // the controls, while it stands: taken away from the truck
  function take(inp) { if (!s.on) return false; s.turn = s.dir ? 0 : inp.steer || 0; s.lift = s.dir ? 0 : clamp((inp.gas || 0) - (inp.brake || 0), -1, 1); inp.gas = inp.brake = inp.steer = 0; inp.hand = inp.turbo = false; return true; }
  // where to look at it from: behind the truck, high up, along the boom
  const cam = () => (s.on && !s.off ? { x: s.x, y: s.y, z: s.z, a: s.a, yaw: s.yaw, far: C().reach, ball: B.p, r: B.r, up: s.dir ? sst(0.1, 0.6, s.k) : 1, out: s.dir < 0 } : null);
  return { s, B, tip, root, hang, fit, strip, hide, now, setUp, pack, press, can, brace, take, draw, struck, cam, MOUNT, get base() { return { x: s.bx, z: s.bz }; }, get up() { return s.on && !s.dir; } };
}
