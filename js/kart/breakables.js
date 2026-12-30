// Go-kart test: the fences and gates that used to be the edges of separate maps. THE BOTTLENECK's chain-link, its tyre walls, boards,
// pit barriers and the fences in front of the stands, both its gates, and the gate of the PROVING GROUNDS. The truck and the tank go
// through them, a shell blows a piece out, a tornado takes them, and the kart only bends the wire and bounces off.
// Each piece is one collider (raceway.js: c.g = { kind: 'brk', t, ... }) and one drawn piece here. A piece that breaks is hidden, and
// loose bits of it are thrown from a small pool. The wire round the proving grounds is groundsview.js's own (tear, lean).
import * as THREE from 'three';
import { canvasTex, place } from './mesh.js';
import * as RW from './raceway.js';
import * as W from './world.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a) => (Math.random() - 0.5) * 2 * a, FH = 2.2, DS = THREE.DoubleSide;

export function buildBreakables(scene, { phone, fx, grounds, on }) {
  const H = (x, z) => W.heightAt(x, z), root = new THREE.Group(); scene.add(root); let track = null;          // track = the raceway's own group: its pieces go to the graphics card with it
  const lam = (o) => new THREE.MeshLambertMaterial(o), C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), E = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), FZ = new THREE.Vector3(0, 0, 1), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
  const pieces = RW.pieces, grid = new Map(), cellOf = (x, z) => `${Math.floor(x / 6)} ${Math.floor(z / 6)}`; for (const g of pieces) { const k = cellOf(g.x, g.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(g); g.show = []; }
  const about = (x, z, r, fn) => { for (let i = Math.floor((x - r) / 6); i <= Math.floor((x + r) / 6); i++) for (let j = Math.floor((z - r) / 6); j <= Math.floor((z + r) / 6); j++) for (const g of grid.get(`${i} ${j}`) || []) if ((g.x - x) ** 2 + (g.z - z) ** 2 < (r + g.l / 2) ** 2) fn(g); };
  const st = { time: 0, broken: 0, open: false, said: false, told: -99, link: 0 };

  // ---------------------------------------------------------------- loose bits: thrown, bounced, kicked, and left lying
  const bits = [], pools = [];
  const pool = (geo, m, n, half, more) => { const im = new THREE.InstancedMesh(geo, m, n); im.frustumCulled = false; im.castShadow = !phone; im.visible = false; for (let i = 0; i < n; i++) { im.setMatrixAt(i, NONE); im.setColorAt(i, C.set('#ffffff')); } const p = { im, n, half, next: 0, own: Array(n).fill(null), ...more }; pools.push(p); (track || root).add(im); return p; };
  function toss(p, x, y, z, q, vx, vy, vz, { color, spin = 6, scale = 1, half } = {}) {
    if (!p) return null; const i = p.next++ % p.n, old = p.own[i]; if (old) bits.splice(bits.indexOf(old), 1); const o = { p, i, x, y, z, q: q.clone(), vx, vy, vz, wx: rnd(spin), wy: rnd(spin), wz: rnd(spin), h: half || p.half, s: scale, t: 0, rest: false, roll: p.tyre ? 1.2 + Math.random() * 2.5 : 0, a: 0 }; p.own[i] = o; bits.push(o); if (color) { p.im.setColorAt(i, C.set(color)); p.im.instanceColor.needsUpdate = true; } p.im.visible = true; return o;
  }
  const lay = (o) => { if (o.mesh) { o.mesh.position.set(o.x, o.y, o.z); o.mesh.quaternion.copy(o.q); return; } o.p.im.setMatrixAt(o.i, M.compose(A.set(o.x, o.y, o.z), o.q, E.setScalar(o.s))); E.setScalar(1); o.p.im.instanceMatrix.needsUpdate = true; };
  function step(o, dt) {
    const g = H(o.x, o.z); o.t += dt; o.vy -= 15 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const v = Math.hypot(o.vx, o.vz), tyre = o.p?.tyre;
    // a tyre lands on its edge and rolls off the way it is going, until it runs out and falls over
    if (tyre && o.roll > 0 && o.t > 0.25) { o.a += v * dt / 0.46; const yaw = Math.atan2(o.vx, o.vz), lean = 0.5 * Math.max(0, 1 - v / 3); Q.setFromAxisAngle(UP, yaw); Q2.setFromAxisAngle(A.set(1, 0, 0), o.a); Q.multiply(Q2); Q2.setFromAxisAngle(A.set(0, 0, 1), Math.PI / 2 + lean); o.q.slerp(Q.multiply(Q2), Math.min(1, dt * 14)); if (o.y < g + 0.46) { o.y = g + 0.46; if (o.vy < -2) { o.vy *= -0.55; } else { o.vy = 0; o.roll -= dt; } const k = Math.exp(-0.35 * dt); o.vx *= k; o.vz *= k; if (v < 1) o.roll = 0; } lay(o); return true; }
    const w = Math.hypot(o.wx, o.wy, o.wz); if (w > 1e-3) { Q.setFromAxisAngle(A.set(o.wx / w, o.wy / w, o.wz / w), w * dt); o.q.premultiply(Q).normalize(); }
    // how far down it reaches, whichever way up it is
    const ax = (x, y, z) => Math.abs(A.set(x, y, z).applyQuaternion(o.q).y), hh = o.h, low = ax(1, 0, 0) * hh[0] + ax(0, 1, 0) * hh[1] + ax(0, 0, 1) * hh[2];
    if (o.y - low * o.s < g) { o.y = g + low * o.s; const hard = -o.vy; if (hard > 2) { o.vy = hard * (tyre ? 0.5 : o.big ? 0.12 : 0.3); o.wx = o.wx * 0.5 + rnd(hard * 0.4); o.wz = o.wz * 0.5 + rnd(hard * 0.4); if (o.big && hard > 3) on.land(o, hard); } else o.vy = 0; const k = Math.exp(-(o.big ? 3 : 4.5) * dt); o.vx *= k; o.vz *= k; o.wx *= Math.exp(-6 * dt); o.wy *= Math.exp(-6 * dt); o.wz *= Math.exp(-6 * dt);
      // it falls over onto its flat side
      const n = hh[1] <= hh[0] && hh[1] <= hh[2] ? 1 : hh[2] <= hh[0] ? 2 : 0; A.set(n === 0 ? 1 : 0, n === 1 ? 1 : 0, n === 2 ? 1 : 0).applyQuaternion(o.q); B.set(0, A.y < 0 ? -1 : 1, 0); Q.setFromUnitVectors(A, B); Q2.identity().slerp(Q, Math.min(1, dt * 7)); o.q.premultiply(Q2).normalize(); if (Math.abs(A.y) > 0.996 && Math.hypot(o.vx, o.vz) < 0.25 && !o.vy && o.t > 0.8) o.rest = true; }
    lay(o); return true;
  }
  // somebody drives into what is lying there
  function kicked(list) { for (const v of list) { if (v.speed < 1.5) continue; const r = v.tank ? 3.2 : v.big ? 2.3 : 1.0, s = Math.sin(v.yaw), c = Math.cos(v.yaw); for (const o of bits) { if (o.mesh) continue; const dx = o.x - v.x, dz = o.z - v.z; if (dx * dx + dz * dz > (r * 1.7) ** 2 || o.y - v.y > 2.4) continue; const a = dx * c - dz * s, b = dx * s + dz * c; if (Math.abs(a) > r * 0.75 || Math.abs(b) > r * 1.5 || (o.hit || 0) > st.time) continue; o.hit = st.time + 0.4; o.rest = false; o.t = 0; const l = Math.hypot(dx, dz) || 1, k = 0.5 + Math.random() * 0.4; o.vx = v.vx * k + dx / l * 2; o.vz = v.vz * k + dz / l * 2; o.vy = 1 + Math.min(4, v.speed * 0.2); o.wx = rnd(5); o.wz = rnd(5); if (o.roll !== undefined && o.p?.tyre) o.roll = 1 + Math.random() * 2; } } }

  // ---------------------------------------------------------------- the raceway's walls, drawn (racewayview.js asks for them when it is built)
  const list = (t) => pieces.filter((g) => g.t === t), shown = (im, i, m) => { const r = { im, i, m: m.clone() }; im.setMatrixAt(i, m); return r; }; let tyreP, halfP, plankP, blockP;
  const cells = []; const byCell = (l) => { const by = new Map(); for (const g of l) { const k = `${Math.floor(g.x / 44)} ${Math.floor(g.z / 54)}`; if (!by.has(k)) by.set(k, []); by.get(k).push(g); } return [...by.values()]; };
  const walls = {
    begin(g) { track = g; }, hang: (...a) => hang(...a), keepSign: (...a) => keepSign(...a),
    tyres(lots) {
      const seg = phone ? 7 : 9, n = phone ? 2 : 3, h = 0.95 / n, pts = (y) => [[0.2, y + 0.02], [0.41, y], [0.46, y + h / 2], [0.41, y + h - 0.01], [0.2, y + h - 0.03]].map(([x, q]) => new THREE.Vector2(x, q)), one = new THREE.LatheGeometry(pts(-h / 2), seg), all = []; for (let k = 0; k < n; k++) all.push([new THREE.LatheGeometry(pts(k * h), seg), k === 1 ? '#fffdf5' : '#b9b7b0']); const geo = merge(all), tm = lam({ vertexColors: true }), lm = lam({}), cs = ['#c22a1f', '#efe9da', '#2b2c30', '#2b2c30'];
      let k = 0; for (const g of list('tyres')) { g.stacks = []; const m = Math.max(1, Math.round(g.l / 0.94)); for (let i = 0; i < m; i++) { const q = (i + 0.5) / m, x = g.ax + (g.bx - g.ax) * q, z = g.az + (g.bz - g.az) * q; g.stacks.push([x, z, k++]); } }
      for (const l of byCell(list('tyres'))) { const im = new THREE.InstancedMesh(geo, tm, l.reduce((a, g) => a + g.stacks.length, 0)); let i = 0; for (const g of l) for (const [x, z, q] of g.stacks) { g.show.push(shown(im, i, place(x, H(x, z) - 0.03, z, 0, q * 1.3, 0))); im.setColorAt(i++, C.set(cs[(q >> 1) % 4])); } im.computeBoundingSphere(); im.castShadow = !phone; im.receiveShadow = true; track.add(im); lots.push({ m: im, r: 120 }); }
      tyreP = pool(one, lm, phone ? 40 : 110, [0.44, h / 2, 0.44], { tyre: true, h, n, cs });
    },
    // boards with adverts on: two pieces to an advert, whichever side you read it from
    boards(map) {
      const tile = (m) => { m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aU;').replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vec2((normal.z < 0.0 ? aU.y : aU.x) + uv.x * aU.w, aU.z + uv.y * 0.25);\n#endif'); }; m.customProgramCacheKey = () => 'advert'; return m; }, l = list('boards'), geo = new THREE.BoxGeometry(1, 0.92, 0.07), half = new THREE.BoxGeometry(0.8, 0.92, 0.07), m = tile(lam({ map })), im = new THREE.InstancedMesh(geo, m, l.length), u = new Float32Array(l.length * 4), post = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 1.1, 0.09), lam({ color: '#8a8d90' }), l.length);
      l.forEach((g, i) => { const y0 = H(g.ax, g.az), y1 = H(g.bx, g.bz), k = (i / 2 | 0) % 8, b = (k % 2) * 0.5; g.u = [b + (i % 2 ? 0.25 : 0), b + (i % 2 ? 0 : 0.25), 1 - ((k >> 1) + 1) * 0.25]; u.set([...g.u, 0.25], i * 4); A.set(g.bx - g.ax, y1 - y0, g.bz - g.az); const len = A.length(); A.normalize(); M.lookAt(B.set(0, 0, 0), C3.set(A.z, 0, -A.x), UP); Q.setFromRotationMatrix(M); g.q = Q.clone(); M.makeBasis(A, UP, B.set(-A.z, 0, A.x).normalize()); M.setPosition((g.ax + g.bx) / 2, (y0 + y1) / 2 + 0.46, (g.az + g.bz) / 2); M.scale(E.set(len + 0.01, 1, 1)); E.setScalar(1); g.show.push(shown(im, i, M)); g.yaw = Math.atan2(-A.z, A.x); post.setMatrixAt(i, place(g.ax, y0 + 0.45, g.az)); });
      geo.setAttribute('aU', new THREE.InstancedBufferAttribute(u, 4)); im.computeBoundingSphere(); im.receiveShadow = true; track.add(im, post); post.computeBoundingSphere(); const n = phone ? 16 : 40; half.setAttribute('aU', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); halfP = pool(half, m, n, [0.4, 0.46, 0.035]); halfP.u = half.attributes.aU;
    },
    // the red and white plastic along the pit lane, and the fences in front of the stands
    blocks() {
      const l = list('pit'), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.75, 1), lam({}), l.length); l.forEach((g, i) => { g.color = i % 2 ? '#c3201c' : '#efe9da'; g.show.push(shown(im, i, place(g.x, H(g.x, g.z) + 0.33, g.z, 0, Math.atan2(g.bx - g.ax, g.bz - g.az), 0, 1, 1, g.l + 0.02))); im.setColorAt(i, C.set(g.color)); }); im.computeBoundingSphere(); im.receiveShadow = true; track.add(im); blockP = pool(new THREE.BoxGeometry(0.3, 0.75, 1.55), lam({}), 12, [0.15, 0.375, 0.78]);
      const f = list('front'), n = 6, fm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lam({}), f.length * (n + 2)); let i = 0; for (const g of f) { const y = H(g.x, g.z), yaw = Math.atan2(-(g.bz - g.az), g.bx - g.ax), one = (o, h, w, t, y1, c) => { g.show.push(shown(fm, i, place(g.ax + (g.bx - g.ax) * o, y + y1, g.az + (g.bz - g.az) * o, 0, yaw, 0, w, h, t))); fm.setColorAt(i++, C.set(c)); }; for (let k = 0; k < n; k++) one((k + 0.5) / n, 0.86 + (k % 2) * 0.07, 0.2, 0.045, 0.47, k % 2 ? '#c3201c' : '#f4efe0'); one(0.5, 0.07, g.l, 0.07, 0.3, '#d8cbb0'); one(0.5, 0.07, g.l, 0.07, 0.7, '#d8cbb0'); } fm.computeBoundingSphere(); fm.castShadow = !phone; track.add(fm);
      plankP = pool(new THREE.BoxGeometry(0.2, 0.62, 0.045), lam({}), phone ? 24 : 70, [0.1, 0.31, 0.022]);
    },
    // the wire round the field: posts that bend, a rail along the top, and wire that goes with them
    wire(map) { const m = lam({ map, alphaTest: 0.32, side: DS }), by = new Map(); for (const g of list('chain')) { if (!by.has(g.b)) by.set(g.b, []); by.get(g.b).push(g); } for (const l of by.values()) chain(l, m); },
  };
  const C3 = new THREE.Vector3(); const chains = [], sheets = [];
  function merge(l) { const pos = [], nor = [], col = [], idx = []; for (const [g, c] of l) { const o = pos.length / 3; C.set(c); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) col.push(C.r, C.g, C.b); for (const i of g.index.array) idx.push(i + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g; }
  function chain(l, m) {
    const n = l.length, base = []; l.forEach((g) => base.push([g.ax, H(g.ax, g.az), g.az])); base.push([l[n - 1].bx, H(l[n - 1].bx, l[n - 1].bz), l[n - 1].bz]); const dx = l[0].bx - l[0].ax, dz = l[0].bz - l[0].az, dl = Math.hypot(dx, dz), G = new THREE.BufferGeometry(), I = [], uv = []; base.forEach((p, i) => { const u = i * l[0].l / 0.42; uv.push(u, 0, u, FH / 0.42); if (i < n) I.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1); }); G.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(base.length * 6), 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(base.flatMap(() => [0, 1, 0, 0, 1, 0]), 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(I);
    const mesh = new THREE.Mesh(G, m), posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, FH + 0.1, 5).translate(0, FH / 2, 0), lam({ color: '#a9adb0' }), base.length), rail = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 4).rotateX(Math.PI / 2), posts.material, n), o = { l, n, base, G, I: Uint16Array.from(I), posts, rail, ox: -dz / dl, oz: dx / dl, b: new Float32Array(n + 1), to: new Float32Array(n + 1), v: new Float32Array(n + 1), held: new Float32Array(n + 1), live: false }; mesh.frustumCulled = posts.frustumCulled = rail.frustumCulled = false; l.forEach((g, i) => { g.chain = o; g.k = i; }); track.add(mesh, posts, rail); chains.push(o); set(o);
  }
  function set(o) {
    const P = o.G.attributes.position; o.base.forEach(([x, y, z], i) => { const b = o.b[i], an = Math.atan(b / FH), s = Math.sin(an) * FH; P.setXYZ(i * 2, x + o.ox * s * 0.1, y, z + o.oz * s * 0.1); P.setXYZ(i * 2 + 1, x + o.ox * s, y + FH * Math.cos(an), z + o.oz * s); A.set(o.oz, 0, -o.ox); Q.setFromAxisAngle(A, an); o.posts.setMatrixAt(i, M.compose(B.set(x, y, z), Q, E)); });
    for (let i = 0; i < o.n; i++) { if (o.l[i].gone) { o.rail.setMatrixAt(i, NONE); continue; } A.fromBufferAttribute(P, i * 2 + 1); B.fromBufferAttribute(P, i * 2 + 3); const l = A.distanceTo(B); C3.subVectors(B, A).divideScalar(l || 1); Q.setFromUnitVectors(FZ, C3); A.add(B).multiplyScalar(0.5); o.rail.setMatrixAt(i, M.compose(A, Q, B.set(1, 1, l))); } P.needsUpdate = o.posts.instanceMatrix.needsUpdate = o.rail.instanceMatrix.needsUpdate = true;
  }
  const wired = (o) => { const a = o.G.index.array; for (let i = 0; i < o.n; i++) for (let q = 0; q < 6; q++) a[i * 6 + q] = o.l[i].gone ? 0 : o.I[i * 6 + q]; o.G.index.needsUpdate = true; };
  // somebody leans on it: it bows, and mostly comes back
  function lean(x, z, v, vx = 0, vz = 0) { let any = false; for (const o of chains) { const q = o.l[0], ux = (q.bx - q.ax) / q.l, uz = (q.bz - q.az) / q.l, dx = x - q.ax, dz = z - q.az, u = dx * ux + dz * uz, off = dx * o.ox + dz * o.oz; if (Math.abs(off) > 5 || u < -4 || u > o.n * q.l + 4) continue; const way = Math.sign(vx * o.ox + vz * o.oz) || -Math.sign(off) || 1, a = clamp(0.35 + v * 0.13, 0, 1.6) * way; for (let i = 0; i <= o.n; i++) { const k = Math.exp(-(((i * q.l - u) / 3.6) ** 2)) * a; if (Math.abs(k) > Math.abs(o.to[i]) + 0.02 && !o.held[i]) { o.to[i] = k; o.v[i] += k * 3; o.live = true; any = true; } } } return any; }

  // ---------------------------------------------------------------- a sheet of wire caught on whoever went through, for a moment
  const NX = 4, NZ = 5; function sheetOf(m) { const g = new THREE.PlaneGeometry(3, 3, NX, NZ), mesh = new THREE.Mesh(g, m), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 7, u.getY(i) * 7); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh); return { mesh, g, who: null, t: 0, on: false, at: { x: 0, z: 0, yaw: 0, vx: 0, vz: 0 }, k: 1, trail: [] }; }
  { const m = lam({ alphaTest: 0.32, side: DS, map: canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#c3c8c9'; g.lineWidth = 4.4; for (const [a, b, c, e] of [[0, 32, 32, 0], [32, 0, 64, 32], [64, 32, 32, 64], [32, 64, 0, 32]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, e); g.stroke(); } }, { repeat: [1, 1] }) }); for (let i = 0; i < 3; i++) sheets.push(sheetOf(m)); }
  function drag(who) { const s = sheets.find((q) => q.who === who && q.t < 0.5) ? null : sheets.find((q) => !q.on) || sheets.reduce((a, b) => (a.t > b.t ? a : b), sheets[0]); if (!s) return; Object.assign(s, { who, t: 0, on: true, secs: 0.9 + Math.random() * 0.8, side: rnd(0.8), k: 1, seed: Math.random() * 9 }); s.mesh.visible = true; }
  function sheetStep(s, dt) {
    if (!s.on) return; s.t += dt; const a = s.at, w = s.who; if (w) { a.x = w.x; a.z = w.z; a.y = w.y; a.yaw = w.yaw; a.vx = w.vx; a.vz = w.vz; a.back = w.tank ? 4.9 : 2.9; a.speed = w.speed; if (s.t > s.secs || w.speed < 1) s.who = null; } else { a.x += a.vx * dt; a.z += a.vz * dt; const k = Math.exp(-2.6 * dt); a.vx *= k; a.vz *= k; a.speed *= k; s.k = Math.max(0, s.k - dt * 2.2); if (a.speed < 0.15 && s.k <= 0) s.on = false; }
    const P = s.g.attributes.position, sn = Math.sin(a.yaw), cs = Math.cos(a.yaw), go = clamp(a.speed / 9); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const q = j / NZ, u = (i / NX - 0.5) * 3 * (1 - 0.25 * Math.sin(q * 3 + s.seed)), back = a.back + q * 2.9 * (0.8 + 0.2 * go), sway = Math.sin(st.time * 9 - q * 4 + s.seed) * 0.42 * q * go + s.side, lift = s.k * Math.max(0, 0.95 - q * 2.2) + 0.07 + 0.13 * Math.abs(Math.sin(i * 2.3 + j * 1.9 + s.seed)) + go * 0.3 * q * Math.abs(Math.sin(st.time * 14 + i + j * 1.4)), l = u + sway, x = a.x - sn * back - cs * l, z = a.z - cs * back + sn * l; P.setXYZ(j * (NX + 1) + i, x, H(x, z) + lift, z); } P.needsUpdate = true; s.g.computeVertexNormals();
  }

  // ---------------------------------------------------------------- something breaks. s = who did it (their speed, their mass), v = how hard
  function smash(g, s, v, how = 'ram') {
    if (g.gone) return false; g.gone = true; st.broken++; for (const q of g.show) { q.im.setMatrixAt(q.i, NONE); q.im.instanceMatrix.needsUpdate = true; } const vx = s?.vx || 0, vz = s?.vz || 0, sp = Math.hypot(vx, vz) || 1, up = 1.5 + Math.min(6, v * 0.28), y = H(g.x, g.z), side = (k) => rnd(1.5 + v * 0.18) * k; if (s && on.cast) on.cast(s, g);
    if (g.t === 'tyres') for (const [x, z] of g.stacks) { const h = tyreP.h; for (let k = 0; k < tyreP.n; k++) toss(tyreP, x, y + (k + 0.5) * h, z, Q.identity(), vx * (0.4 + Math.random() * 0.8) + side(1), up * (0.4 + Math.random() * 0.8), vz * (0.4 + Math.random() * 0.8) + side(1), { color: tyreP.cs[(Math.random() * 4) | 0], spin: 5 }); }
    else if (g.t === 'boards') for (const e of [0, 1]) { const q = 0.25 + e * 0.5; Q.setFromAxisAngle(UP, g.yaw); const o = toss(halfP, g.ax + (g.bx - g.ax) * q, y + 0.5, g.az + (g.bz - g.az) * q, Q, vx * (0.5 + Math.random() * 0.6) + side(0.7), up * (0.7 + Math.random() * 0.7), vz * (0.5 + Math.random() * 0.6) + side(0.7), { spin: 7 }); if (o) { halfP.u.setXYZW(o.i, g.u[0] + e * 0.125, g.u[1] + (1 - e) * 0.125, g.u[2], 0.125); halfP.u.needsUpdate = true; } fx.plaster?.(g.x, g.z, vx * 0.4, vz * 0.4, 3, false); }
    else if (g.t === 'pit') { Q.setFromAxisAngle(UP, Math.atan2(g.bx - g.ax, g.bz - g.az)); toss(blockP, g.x, y + 0.4, g.z, Q, vx * (0.7 + Math.random() * 0.5) + side(0.8), up, vz * (0.7 + Math.random() * 0.5) + side(0.8), { color: g.color, spin: 6 }); }
    else if (g.t === 'front') for (let k = 0; k < 6; k++) { const q = (k + 0.5) / 6; Q.setFromAxisAngle(UP, Math.atan2(-(g.bz - g.az), g.bx - g.ax)); toss(plankP, g.ax + (g.bx - g.ax) * q, y + 0.5, g.az + (g.bz - g.az) * q, Q, vx * (0.4 + Math.random() * 0.8) + side(0.8), up * (0.5 + Math.random()), vz * (0.4 + Math.random() * 0.8) + side(0.8), { color: k % 2 ? '#c3201c' : '#f4efe0', spin: 9 }); }
    else if (g.t === 'chain' && g.chain) { const o = g.chain, way = Math.sign(vx * o.ox + vz * o.oz) || 1; for (const i of [g.k, g.k + 1]) { const both = (i === 0 || o.l[i - 1].gone) && (i === o.n || o.l[i].gone); o.held[i] = 1; o.to[i] = way * (both ? 4.5 : 1.5); o.v[i] += way * 4; } o.live = true; wired(o); if (s && how === 'ram') drag(s); }
    else if (g.t === 'boom') g.go?.(s, v);
    if (!st.said && s && how !== 'gale' && on.kart(s)) { st.said = true; on.said(s); paint(true); }
    on.broke(g, s, v, how); return true;
  }

  // ---------------------------------------------------------------- the big things: the booms, the gates, and the signs over them
  const loose = [], swings = [], hung = {};
  // a thing with its own mesh comes off and flies: a copy of it does, so the first one can go back
  function fly(mesh, half, vx, vy, vz, spin) {
    mesh.updateWorldMatrix(true, false); const m = new THREE.Group(), c = mesh.clone(), box = new THREE.Box3().setFromObject(mesh); mesh.matrixWorld.decompose(c.position, m.quaternion, c.scale); box.getCenter(m.position); c.position.sub(m.position).applyQuaternion(Q.copy(m.quaternion).invert()); c.quaternion.identity(); c.matrixAutoUpdate = true; c.visible = true; m.add(c); scene.add(m); mesh.visible = false; const o = { mesh: m, from: mesh, x: m.position.x, y: m.position.y, z: m.position.z, q: m.quaternion.clone(), vx, vy, vz, wx: rnd(spin * 0.4), wy: spin * (Math.random() < 0.5 ? -1 : 1), wz: rnd(spin * 0.4), h: half, s: 1, t: 0, rest: false, big: true }; bits.push(o); loose.push(o); return o; }
  // a sign loses one of its corners, swings from the other, and then that goes too
  function swing(mesh, w, h, wait = 0.1, half) { mesh.updateWorldMatrix(true, false); const m = mesh.clone(); scene.add(m); m.matrixAutoUpdate = true; mesh.getWorldPosition(m.position); mesh.getWorldQuaternion(m.quaternion); m.visible = true; mesh.visible = false; const q = m.quaternion.clone(), side = Math.random() < 0.5 ? -1 : 1, pin = new THREE.Vector3(side * w / 2, h / 2, 0), at = pin.clone().applyQuaternion(q).add(m.position); swings.push({ m, from: mesh, q, pin, at, a: 0, v: 0, side, t: -wait, secs: 1.1 + Math.random() * 0.9, half: half || [w / 2, h / 2, 0.08], w }); }
  function swingStep(dt) { for (let i = swings.length; i--;) { const o = swings[i]; o.t += dt; if (o.t < 0) continue; const L = o.w * 0.6; o.v += (9.8 / L * Math.cos(o.a) * 1.5 - o.v * 0.9) * dt; o.a += o.v * dt; Q.setFromAxisAngle(FZ, o.a * o.side); o.m.quaternion.copy(o.q).multiply(Q); A.copy(o.pin).applyQuaternion(o.m.quaternion); o.m.position.copy(o.at).sub(A); if (o.t > o.secs) { swings.splice(i, 1); const b = { mesh: o.m, from: o.from, x: o.m.position.x, y: o.m.position.y, z: o.m.position.z, q: o.m.quaternion.clone(), vx: rnd(1), vy: 0, vz: rnd(1), wx: rnd(1), wy: rnd(1), wz: o.v * 0.5 * o.side, h: o.half, s: 1, t: 0, rest: false, big: true }; bits.push(b); loose.push(b); } else on.creak?.(o); } }
  // the two booms (kart gates). The posts stay; the boom spins off, the nearest sign comes down, and so does the big one over the way in
  const boomOf = (name) => pieces.find((g) => g.t === 'boom' && g.b === name);
  for (const name of ['in', 'back']) { const g = boomOf(name); g.go = (s, v) => { const m = hung[`boom:${name}`]; if (m) fly(m, name === 'in' ? [0.07, 0.1, 3.6] : [4, 0.08, 0.05], (s?.vx || 0) * 0.9 + rnd(2), 4 + v * 0.25, (s?.vz || 0) * 0.9 + rnd(2), 9); const l = hung[`signs:${name}`] || []; l.forEach((q, i) => swing(q, 2.5, 1.56, 0.1 + i * 0.35)); if (hung.arch && name === 'in') swing(hung.arch, 15, 3.1, 0.25, [7.5, 1.55, 0.1]); }; }
  // what the sign says, once somebody has gone in anyway
  const signs = []; const paint = (yes) => { for (const o of signs) { const c = o.t.image, x = c.getContext('2d'); if (yes) { const { width: w, height: h } = c; x.save(); x.translate(w / 2, h * o.at); x.rotate(-0.05); x.fillStyle = '#f2ead4'; x.fillRect(-w * 0.47, -h * 0.13, w * 0.94, h * 0.26); x.strokeStyle = '#17130c'; x.lineWidth = 5; x.strokeRect(-w * 0.47, -h * 0.13, w * 0.94, h * 0.26); x.fillStyle = '#c3201c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${Math.round(h * 0.16)}px Impact, "Arial Narrow", sans-serif`; x.fillText(on.line, 0, 4, w * 0.88); x.restore(); } else x.drawImage(o.was, 0, 0); o.t.needsUpdate = true; } };
  const keepSign = (t, at = 0.8) => { const was = document.createElement('canvas'); was.width = t.image.width; was.height = t.image.height; was.getContext('2d').drawImage(t.image, 0, 0); signs.push({ t, was, at }); };

  // the gate of the proving grounds: two leaves on hinges. They open for anybody who comes up to them like a person
  const PG = { x: 0, z: 0, leaves: [], a: 0, g: null, sign: null };
  function hang(name, o) { hung[name] = o; if (name !== 'pg') return; Object.assign(PG, o); PG.g = { kind: 'brk', t: 'pg', i: 0, x: PG.x, z: PG.z, l: 12, gone: false, show: [] }; PG.c = W.boxCollider(PG.x, PG.z, 0.18, 5.9, 0, 'gate', H(PG.x, PG.z) + 2.7); PG.shut = { kind: 'brk', t: 'pg', gone: false }; PG.c.g = PG.shut; }
  function pgStep(dt, list) { if (!PG.g) return; if (PG.g.gone) { PG.shut.gone = true; return; } let open = 0; for (const v of list) { const dx = v.x - PG.x, dz = v.z - PG.z, l = Math.hypot(dx, dz); if (l > 24 || Math.abs(dz) > 16) continue; if (v.big && v.speed > 6.5 && PG.a < 0.3) continue; open = 1; } PG.a += (open - PG.a) * Math.min(1, dt * 3.4); if (Math.abs(PG.a - (PG.was ?? -1)) > 0.002) { PG.was = PG.a; PG.leaves.forEach((m, i) => { m.rotation.y = (i ? 1 : -1) * PG.a * 1.5; }); } PG.shut.gone = PG.a > 0.25; }
  function pgSmash(s, v, how) { if (!PG.g || PG.g.gone) return false; PG.g.gone = PG.shut.gone = true; PG.leaves.forEach((m, i) => { fly(m, [0.06, 1.3, 2.95], (s?.vx || 0) * (0.7 + Math.random() * 0.4), 3 + v * 0.22, (s?.vz || 0) * 0.8 + (i ? 1 : -1) * (2 + v * 0.15), 5 + v * 0.2); }); if (PG.sign) swing(PG.sign, 11.2, 2.1, 0.2); st.broken++; on.broke(PG.g, s, v, how); return true; }

  // ---------------------------------------------------------------- who touches what
  let n = 0; const near = (o) => o.x < RW.F.x1 + 20 && o.x > RW.F.x0 - 20 && o.z > RW.F.z0 - 20 && o.z < RW.F.z1 + 20;
  const api = {
    root, walls, st, bits, chains, sheets, PG, hang, keepSign, lean, drag, signs, get open() { return boomOf('in').gone || boomOf('back').gone || st.said; },
    // the hull of the truck or the tank is against a piece. true = it is not in the way any more
    ram(g, h, s) {
      const v = -(s.vx * h.nx + s.vz * h.nz) + Math.abs(s.w || 0) * 1.5; if (g.gone) return true;
      if (g.t === 'pg') { if (v < 3) return false; s.vx *= 0.94; s.vz *= 0.94; return pgSmash(s, v, 'ram'); }
      if (g.t === 'boom') { if (v < 2) return false; s.vx *= 0.96; s.vz *= 0.96; return smash(g, s, v); }
      if (g.t === 'chain') { if (v < 2.6) { if (v > 0.3) { lean(s.x - h.nx * (s.tank ? 4.4 : 2.6), s.z - h.nz * (s.tank ? 4.4 : 2.6), v, s.vx, s.vz); if (st.time > st.link) { st.link = st.time + 0.6; on.bent(v); } } return false; } about(g.x, g.z, s.tank ? 2.4 : 1.6, (q) => { if (q.t === 'chain' && q.b === g.b) smash(q, s, v); }); s.vx *= 0.985; s.vz *= 0.985; return true; }
      if (v < 0.8) return false; smash(g, s, Math.max(v, s.speed * 0.6)); const k = g.t === 'tyres' ? 0.975 : 0.985; s.vx *= k; s.vz *= k; return true;
    },
    // a kart does no more than bend the wire
    bump(kind, v, x, z, s) { if (kind === 'chain') lean(x, z, v * 1.2, x - s.x, z - s.z); else if (kind === 'link') grounds.lean(x, z, v * 0.8); },
    blast(x, z, r) { about(x, z, r, (g) => { if (g.t === 'boom') return; const dx = g.x - x, dz = g.z - z, l = Math.hypot(dx, dz) || 1, k = Math.max(4, 13 - l * 2); smash(g, { vx: dx / l * k, vz: dz / l * k, shell: true }, 12, 'shell'); }); for (const name of ['in', 'back']) { const g = boomOf(name); if (Math.hypot(g.x - x, g.z - z) < r + 2) smash(g, { vx: rnd(6), vz: rnd(6), shell: true }, 12, 'shell'); } if (PG.g && Math.hypot(PG.x - x, PG.z - z) < r + 4) pgSmash({ vx: rnd(5), vz: rnd(5), shell: true }, 12, 'shell'); },
    update(dt, list, S) {
      st.time += dt; n++; pgStep(dt, list); swingStep(dt);
      // what is under the big ones: a tyre wall is no higher than the truck's belly
      for (const s of list) if (s.big && s.speed > 1 && near(s)) { const L = s.tank ? 4.6 : 2.6, w = s.tank ? 2.3 : 1.6, sn = Math.sin(s.yaw), cs = Math.cos(s.yaw); about(s.x, s.z, L + 0.5, (g) => { if (g.gone || g.t === 'chain' || g.t === 'boom') return; const dx = g.x - s.x, dz = g.z - s.z; if (Math.abs(dx * cs - dz * sn) < w + 0.4 && Math.abs(dx * sn + dz * cs) < L && s.y - H(g.x, g.z) < 1.2) smash(g, s, s.speed); }); }
      // and what the tornado takes
      if (S && S.stage === 'down' && S.force > 0.6 && near(S)) { let k = 0; about(S.x, S.z, S.r * 0.32, (g) => { if (k > 2 || g.gone || Math.random() > dt * 5) return; k++; const dx = g.x - S.x, dz = g.z - S.z, l = Math.hypot(dx, dz) || 1, v = 6 + S.force * 3; smash(g, { vx: (-dz / l * 0.9 - dx / l * 0.3) * v, vz: (dx / l * 0.9 - dz / l * 0.3) * v, gale: true }, 12 + S.force * 4, 'gale'); }); }
      if (PG.g && S && S.stage === 'down' && S.force > 0.9 && Math.hypot(S.x - PG.x, S.z - PG.z) < S.r * 0.4) pgSmash({ vx: rnd(12), vz: rnd(12), gale: true }, 20, 'gale');
      if (bits.length) { if (n % 2 === 0) kicked(list); for (const o of bits) if (!o.rest) step(o, dt); }
      for (const o of chains) if (o.live) { let busy = false; for (let i = 0; i <= o.n; i++) { if (!o.held[i]) { const back = 0.2 * Math.sign(o.to[i]) * Math.min(1, Math.abs(o.to[i])); o.to[i] += (back - o.to[i]) * Math.min(1, dt * 1.6); } o.v[i] += ((o.to[i] - o.b[i]) * 90 - o.v[i] * 8) * dt; o.b[i] += o.v[i] * dt; if (Math.abs(o.v[i]) > 0.01) busy = true; } set(o); o.live = busy; }
      for (const s of sheets) sheetStep(s, dt);
    },
    // everything as it was: all of it, or only what near(x, z) says
    restore(where) {
      const all = !where; let k = 0; for (const g of pieces) { if (!g.gone || (!all && !where(g.x, g.z))) continue; k++; g.gone = false; for (const q of g.show) { q.im.setMatrixAt(q.i, q.m); q.im.instanceMatrix.needsUpdate = true; } if (g.chain) { const o = g.chain; o.dirty = true; for (const i of [g.k, g.k + 1]) o.held[i] = o.to[i] = 0; o.live = true; } if (g.t === 'boom') back(hung[`boom:${g.b}`], ...(hung[`signs:${g.b}`] || []), g.b === 'in' ? hung.arch : null); }
      for (const o of chains) if (o.dirty) { o.dirty = false; for (let i = 0; i <= o.n; i++) if ((i && o.l[i - 1].gone) || (i < o.n && o.l[i].gone)) { o.held[i] = 1; o.to[i] ||= 1.5; } wired(o); set(o); }
      if (PG.g?.gone && (all || where(PG.x, PG.z))) { k++; PG.g.gone = false; PG.a = 0; back(...PG.leaves, PG.sign); }
      for (let i = bits.length; i--;) { const o = bits[i]; if (o.mesh || (!all && !where(o.x, o.z))) continue; o.p.im.setMatrixAt(o.i, NONE); o.p.im.instanceMatrix.needsUpdate = true; o.p.own[o.i] = null; bits.splice(i, 1); }
      for (const s of sheets) if (all || where(s.at.x, s.at.z)) { s.on = false; s.who = null; s.mesh.visible = false; }
      if (all) { for (const o of loose) if (o.mesh.parent) back(o.from); st.said = false; st.broken = 0; paint(false); for (const o of chains) { o.b.fill(0); o.to.fill(0); o.v.fill(0); o.held.fill(0); o.live = false; set(o); } } return k;
    },
  };
  function back(...l) { for (const m of l) { if (!m) continue; m.visible = true; for (let i = swings.length; i--;) if (swings[i].from === m) { scene.remove(swings[i].m); swings.splice(i, 1); } for (let i = loose.length; i--;) if (loose[i].from === m) { scene.remove(loose[i].mesh); const k = bits.indexOf(loose[i]); if (k >= 0) bits.splice(k, 1); loose.splice(i, 1); } } }
  return api;
}
