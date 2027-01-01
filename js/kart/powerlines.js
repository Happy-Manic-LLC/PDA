// Go-kart test: the power lines. Wooden poles down the county road, the service road and our two streets, three wires sagging
// between them, a transformer on every third pole, small birds along the wires when it is calm, and lights in the houses.
//
// A pole is up, leaning, coming down, down, or up in the tornado. A wire is only the curve between two pole tops, worked out
// again whenever one of them moves, and never lower than the ground: that is all it takes for it to go slack, drag the next
// pole over and lie across the road. A wire that has come down is live for a while (T.power.live) and says so.
import * as THREE from 'three';
import * as W from './world.js';
import { Parts, place } from './mesh.js';
import { mouths, road } from './roads.js';
import { corner, HW, Z1, Z2 } from './streets.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (k = 1) => (Math.random() * 2 - 1) * k, any = (l) => l[(Math.random() * l.length) | 0];
const TOP = 8.7, ARM = 8.0, SPAN = 1.05, CUT = 0.45, SEG = 10, UP = 0, FALL = 2, DOWN = 3, FLY = 4, RISE = 5;
const TIPS = [[-SPAN, ARM + 0.2], [0, TOP + 0.12], [SPAN, ARM + 0.2]];          // where the three wires sit on a pole: across, up
export const BLUE = '#8ffbe6';

// ---------------------------------------------------------------- where the poles stand
function survey() {
  const R = W.COUNTY, hits = [], free = (x, z) => { if ((W.atHome(x, z) && corner(x, z) < 5) || mouths.some((m) => x > m.x0 - 2.5 && x < m.x1 + 2.5 && z > m.z0 - 2.5 && z < m.z1 + 2.5)) return false; const s = W.surfAt(x, z), out = []; R.edge(x, z, 2, out); return !out.length && (s === 0 || s === 7) && !W.collide(x, z, 0.9, hits).length && R.off(x, z) > 1.1 && !W.junctions.some((j) => j.post && Math.hypot(j.post[0] - x, j.post[1] - z) < 3) && (W.wet(x, z) || 0) < 0.05; };
  const lines = [], line = (name, ends, step, sides, closed = false) => {
    const P = []; let side = sides[0], last = -1e9;
    for (let i = 0; i < ends.length; i++) { const q = ends[i]; if (q.s - last < step) continue; let hit = null; for (const s of [side, ...sides.filter((k) => k !== side)]) for (const o of [0, 0.7, 1.4, 2.4]) { if (hit) break; const k = Math.sign(s) * (Math.abs(s) + o), x = q.x - q.tz * k, z = q.z + q.tx * k; if (free(x, z)) hit = { x, z, s }; } if (!hit) continue; side = hit.s; last = q.s; P.push({ x: hit.x, z: hit.z }); }
    if (P.length > 1) lines.push({ name, P, closed });
  };
  const loop = []; let s = 0; for (const n of ['north', 'top', 'west', 'south', 'east']) { const r = road[n]; for (const p of r.p) loop.push({ x: p.x, z: p.z, tx: p.tx, tz: p.tz, s: s + p.s }); s += r.l; }
  line('county road', loop, 33, [6.6, -6.6], true);
  line('service road', road.service.p.map((p) => ({ ...p })), 24, [5.4, -5.4]);
  const street = (z, x0, x1) => Array.from({ length: x1 - x0 }, (_, i) => ({ x: x0 + i, z, tx: 1, tz: 0, s: i }));
  line('main street', street(Z1, -150, 151), 31, [HW + 1.3, HW + 2.9]); line('back street', street(Z2, -150, 151), 31, [-HW - 1.3, -HW - 3.0]);          // (on the far side: across from it MOSTLY GONE needs the air)
  return lines;
}

export function buildPower(scene, { T, d, phone, fx, view, sound, houses, mat, on }) {
  const lines = survey(), poles = [], spans = [], X = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), NIL = new THREE.Matrix4().makeScale(0, 0, 0), UPV = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  lines.forEach((L, n) => {
    const at = poles.length; L.poles = L.P.map((p, i) => { const a = L.P[i ? i - 1 : L.closed ? L.P.length - 1 : 0], b = L.P[i + 1 < L.P.length ? i + 1 : L.closed ? 0 : i], o = { i: at + i, k: i, n, x: p.x, z: p.z, y: W.heightAt(p.x, p.z), yaw: Math.atan2(b.x - a.x, b.z - a.z), can: i % 3 === 1, spans: [], line: L }; o.col = W.circleCollider(p.x, p.z, 0.17, 'wood', o.y + 8); o.g = o.col.g = { kind: 'pole', o, gone: false }; poles.push(o); return o; });
    const N = L.poles.length; for (let i = 0; i < (L.closed ? N : N - 1); i++) { const a = L.poles[i], b = L.poles[(i + 1) % N]; if (Math.hypot(a.x - b.x, a.z - b.z) > 95) continue; const o = { i: spans.length, a, b, ends: [{}, {}], L: 0, down: false, live: 0, hot: 1, seed: Math.random() * 9 }; spans.push(o); a.spans.push(o); b.spans.push(o); }
  });

  // ---------------------------------------------------------------- the shapes
  const root = new THREE.Group(); scene.add(root); const N = poles.length, wood = '#6b5138', dark = '#4f3b29';
  const pg = (() => { const P = new Parts(); P.cyl(0.13, 0.17, TOP - CUT, wood, [0, (TOP - CUT) / 2, 0], 7); P.box(2.5, 0.15, 0.13, dark, [0, ARM - CUT, 0.13]); for (const s of [-1, 1]) P.box(0.05, 0.95, 0.05, dark, [s * 0.42, ARM - CUT - 0.38, 0.12, 0, 0, s * 1.0]); for (const [x, y] of TIPS) P.cyl(0.055, 0.075, 0.17, '#a9c3c0', [x, y - CUT - 0.07, x ? 0.13 : 0], 6); P.box(0.02, 1.1, 0.24, '#d8c89a', [0.165, 1.55, 0]); return P.bake(); })();
  const sg = (() => { const P = new Parts(); P.cyl(0.16, 0.19, 1.1, wood, [0, 0.0, 0], 7); for (let i = 0; i < 5; i++) P.box(0.05, 0.3, 0.06, i % 2 ? '#c9a873' : '#b08d5a', [Math.cos(i * 1.26) * 0.09, 0.58, Math.sin(i * 1.26) * 0.09, 0, i, 0.1]); return P.bake(); })();
  const cg = (() => { const P = new Parts(); P.cyl(0.3, 0.3, 0.86, '#ffffff', [0, 0, 0], 12); P.cyl(0.32, 0.32, 0.07, '#e8e8e8', [0, 0.45, 0], 12); P.cyl(0.32, 0.32, 0.05, '#d5d5d5', [0, -0.41, 0], 12); for (const s of [-1, 1]) P.cyl(0.05, 0.07, 0.2, '#c7b9a2', [s * 0.13, 0.58, 0], 6); P.box(0.16, 0.13, 0.02, '#ffe27a', [0, 0.05, 0.3]); return P.bake(); })();
  const cans = poles.filter((o) => o.can); cans.forEach((o, i) => { o.ci = i; });
  const im = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = !phone; root.add(q); return q; };
  const pm = im(pg, mat, N), sm = im(sg, mat, N), cm = im(cg, mat, cans.length); sm.castShadow = false; cans.forEach((o) => cm.setColorAt(o.ci, C.set('#9aa1a3')));
  poles.forEach((o) => { sm.setMatrixAt(o.i, place(o.x, o.y, o.z, 0, o.yaw, 0)); });
  const CAN = new THREE.Matrix4().makeTranslation(0, 6.55 - CUT, -0.5);
  // where a pole is: its own turn, then the lean, about the place it breaks at
  function set(o) {
    if (o.fly) { o.m.compose(o.fly.p, o.fly.q, ONE); }
    else { Q.setFromAxisAngle(X.set(o.az, 0, -o.ax), o.th); Q2.setFromAxisAngle(UPV, o.yaw); o.m.compose(X.set(o.x, o.y + CUT, o.z), Q.multiply(Q2), ONE); }
    pm.setMatrixAt(o.i, o.m); pm.instanceMatrix.needsUpdate = true; if (o.can) { cm.setMatrixAt(o.ci, M.multiplyMatrices(o.m, CAN)); cm.instanceMatrix.needsUpdate = true; } for (const q of o.spans) q.hot = Math.max(q.hot, 0.1);
  }
  const tip = (o, k, v) => v.set(TIPS[k][0], TIPS[k][1] - CUT, k === 1 ? 0 : 0.13).applyMatrix4(o.m);

  // ---------------------------------------------------------------- the wires: flat strips that turn to face you, never thinner than a dot
  const V = spans.length * 3 * (SEG + 1) * 2, wp = new Float32Array(V * 3), wd = new Float32Array(V * 3), ws = new Float32Array(V * 2), idx = []; let v0 = 0;
  for (let s = 0; s < spans.length; s++) for (let k = 0; k < 3; k++) for (let i = 0; i <= SEG; i++) { const t = i / SEG; ws[v0 * 2] = 1; ws[v0 * 2 + 1] = Math.sin(Math.PI * t) * (k === 1 ? 0.8 : 1); ws[v0 * 2 + 2] = -1; ws[v0 * 2 + 3] = ws[v0 * 2 + 1]; if (i < SEG) idx.push(v0, v0 + 1, v0 + 2, v0 + 1, v0 + 3, v0 + 2); v0 += 2; }
  const wg = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(wp, 3), aD = new THREE.BufferAttribute(wd, 3); aP.setUsage(THREE.DynamicDrawUsage); aD.setUsage(THREE.DynamicDrawUsage); wg.setAttribute('position', aP); wg.setAttribute('aD', aD); wg.setAttribute('aS', new THREE.BufferAttribute(ws, 2)); wg.setIndex(idx);
  const U = { uT: { value: 0 }, uW: { value: 0.05 }, uPx: { value: 0.0006 } }, wm = new THREE.MeshBasicMaterial({ color: '#23211f', side: THREE.DoubleSide });
  wm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aD; attribute vec2 aS; uniform float uT, uW, uPx;').replace('#include <begin_vertex>', 'vec3 transformed = position; { float q = position.x * 0.05 + position.z * 0.07; transformed.xz += vec2(sin(uT * 1.7 + q), cos(uT * 1.3 + q)) * uW * aS.y; transformed.y += sin(uT * 2.3 + q * 2.0) * uW * 0.35 * aS.y; }').replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); { vec3 n = cross((modelViewMatrix * vec4(aD, 0.0)).xyz, mvPosition.xyz); mvPosition.xyz += n / max(1e-4, length(n)) * aS.x * max(0.008, -mvPosition.z * uPx); } gl_Position = projectionMatrix * mvPosition;'); };
  const wires = new THREE.Mesh(wg, wm); wires.frustumCulled = false; root.add(wires);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), pt = new Float32Array((SEG + 1) * 3); let time = 0;
  const end = (q, e, k, v) => { const f = q.ends[e].p; if (f) return v.set(f.x + (k - 1) * 0.35, f.y, f.z + (k - 1) * 0.2); return tip(e ? q.b : q.a, k, v); };
  function string(q, storm) {
    const o0 = q.i * 3 * (SEG + 1) * 2, gone = q.ends[0].p && q.ends[1].p, low = q.down; q.low.length = 0;
    for (let k = 0; k < 3; k++) {
      end(q, 0, k, A); end(q, 1, k, B); const l = A.distanceTo(B), L = Math.max(l, q.L), sag = Math.max(0.02 * l, Math.min(9, Math.sqrt(Math.max(0, 0.375 * l * (L - l) * 1.06)))), o1 = o0 + k * (SEG + 1) * 2, whip = storm ? storm * (0.5 + 0.5 * k) : 0, jump = q.live > 0 ? q.jump || 0 : 0;
      for (let i = 0; i <= SEG; i++) {
        const t = i / SEG, b = Math.sin(Math.PI * t); let x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t - 4 * sag * t * (1 - t), z = A.z + (B.z - A.z) * t;
        if (whip) { x += Math.sin(time * 9 + i * 1.3 + q.seed + k) * whip * b; z += Math.cos(time * 8 + i * 1.7 + q.seed) * whip * b; y += Math.sin(time * 11 + i * 2.1 + k) * whip * 0.7 * b; }
        if (low) { const g = W.heightAt(x, z) + 0.05; if (y < g + 0.02) { y = g; if (jump) { const u = Math.abs(t - q.at); if (u < 0.22) { const h = jump * (1 - u / 0.22) * (0.55 + 0.45 * Math.sin(k * 2 + i)); y += h; x += h * 0.5 * Math.sin(q.seed * 7 + time * 30); } } } if (y < g + 1.1) q.low.push([x, y, z]); }
        if (gone) { x = A.x; y = A.y - 40; z = A.z; } pt[i * 3] = x; pt[i * 3 + 1] = y; pt[i * 3 + 2] = z;
      }
      for (let i = 0; i <= SEG; i++) { const a = Math.max(0, i - 1) * 3, b = Math.min(SEG, i + 1) * 3, o = (o1 + i * 2) * 3; for (let j = 0; j < 3; j++) { wp[o + j] = wp[o + 3 + j] = pt[i * 3 + j]; wd[o + j] = wd[o + 3 + j] = pt[b + j] - pt[a + j]; } }
    }
    const n = 3 * (SEG + 1) * 2 * 3; aP.addUpdateRange(o0 * 3, n); aD.addUpdateRange(o0 * 3, n); aP.needsUpdate = aD.needsUpdate = true;
  }
  // a spot on a wire while it hangs: where a bird would sit
  const perch = (q, k, t, v) => { tip(q.a, k, A); tip(q.b, k, B); const l = A.distanceTo(B), sag = Math.max(0.02 * l, Math.min(9, Math.sqrt(Math.max(0, 0.375 * l * (Math.max(l, q.L) - l) * 1.06)))); return v.lerpVectors(A, B, t).setY(A.y + (B.y - A.y) * t - 4 * sag * t * (1 - t) + 0.02); };

  // ---------------------------------------------------------------- lights in the windows, and which poles they hang off
  const lamps = [], glow = []; for (const o of houses.list) { if (o.shop) continue; let b = null, m = 60; const cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2; for (const p of poles) { const l = Math.hypot(p.x - cx, p.z - cz); if (l < m) { m = l; b = p; } } if (!b) continue; const h = { o, p: b, on: true, t: 0, at: [] }; const f = (o.side > 0 ? o.z1 : o.z0) + o.side * 0.112; o.windows.forEach((x, i) => { if ((lamps.length + i) % 3) { h.at.push(glow.length); glow.push(place(x, o.H * 0.55, f, 0, o.side > 0 ? 0 : Math.PI, 0, 1.12, 0.92, 1)); } }); h.at.push(glow.length); glow.push(place(o.door + 0.72, 1.95, f + o.side * 0.04, 0, o.side > 0 ? 0 : Math.PI, 0, 0.2, 0.3, 1)); lamps.push(h); }
  const lm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(30, 26, 4, 32, 32, 44); q.addColorStop(0, '#fff3c4'); q.addColorStop(0.5, '#f4c66a'); q.addColorStop(1, '#b9812f'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(120,70,30,.35)'; g.fillRect(0, 0, 9, 64); g.fillRect(55, 0, 9, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() }), Math.max(1, glow.length)); lm.frustumCulled = false; root.add(lm);
  // (h.dim: one window only. The rest of them wait for the whole street: putback.js)
  const light = (h, on1) => { const v = on1 ? (h.dim ? 1 : 2) : 0; if (h.lit === v) return; h.lit = v; h.at.forEach((i, k) => lm.setMatrixAt(i, v === 2 || (v === 1 && !k) ? glow[i] : NIL)); lm.instanceMatrix.needsUpdate = true; };

  // ---------------------------------------------------------------- the big blue flash
  const state = { flash: { t: -99, x: 0, y: 0, z: 0 }, zap: -99, broken: 0, blown: 0 }, soon = [], after = (t, fn) => soon.push({ t, fn }), STAR = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#ffffff'); q.addColorStop(0.16, 'rgba(205,255,246,.95)'); q.addColorStop(0.42, 'rgba(70,225,215,.4)'); q.addColorStop(1, 'rgba(0,90,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const stars = Array.from({ length: 3 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: STAR, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(0.001); s.t = 9; s.big = 1; root.add(s); return s; });
  const star = (x, y, z, big) => { const s = stars.reduce((a, b) => (b.t > a.t ? b : a)); s.position.set(x, y, z); s.t = 0; s.big = big; s.visible = true; };
  function blow(o, chain = 0) {
    if (!o || !o.can || o.blown) return; o.blown = true; state.blown++; cm.setColorAt(o.ci, C.set('#1c1a19')); cm.instanceColor.needsUpdate = true; const p = X.set(0, 6.6 - CUT, -0.5).applyMatrix4(o.m), x = p.x, y = p.y, z = p.z, l = Math.hypot(x - d.x, z - d.z), k = clamp(1.25 - l / 420, 0.25, 1.1);
    Object.assign(state.flash, { t: time, x, y, z }); star(x, y, z, 17); on.flash(Math.atan2(x - d.x, z - d.z), k); on.arc('boom', { x, y, z }, l);
    if (l < 170) { for (let i = 0; i < (phone ? 2 : 4); i++) fx.spark(x, y, z, 12, i % 2 ? BLUE : '#ffe9a8'); for (let i = 0; i < (phone ? 16 : 40); i++) fx.emit(x, y, z, rnd(5), 1 + Math.random() * 5, rnd(5), i % 3 ? '#ffd98a' : '#c9fff3', 0.05 + Math.random() * 0.06, 0.9 + Math.random() * 0.9, { f: 8 }); fx.steam?.(x, y, z, 0, 0, 5); o.smoke = 5; }
    out(o, 2); if (chain > 0) for (const s of [-1, 1]) { const next = along(o, s, (q) => q.can && !q.blown); if (next) after(0.3 + Math.random() * 0.5, () => blow(next, chain - 1)); }
  }
  function along(o, s, ok) { const L = o.line.poles, n = L.length; for (let i = 1; i < 8; i++) { let k = o.k + s * i; if (o.line.closed) k = (k + n) % n; if (!L[k]) return null; if (ok(L[k])) return L[k]; } return null; }
  // the houses that hang off this pole or the ones beside it
  function out(o, reach = 1) { for (const h of lamps) if (h.on && h.p.n === o.n && Math.abs(h.p.k - o.k) <= reach) { h.on = false; h.t = 0.5 + Math.random() * 0.8; } }

  // ---------------------------------------------------------------- coming down
  function snap(o, dx, dz, v, { quiet = false, fly = null, deep = 0 } = {}) {
    if (!o || o.st >= FALL) return false; const l = Math.hypot(dx, dz) || 1; if (o.th < 0.03) { o.ax = dx / l; o.az = dz / l; } o.st = FALL; o.w = Math.max(o.w, 0.35 + Math.min(2.2, v * 0.09)); o.g.gone = true; state.broken++;
    const near = Math.hypot(o.x - d.x, o.z - d.z); if (near < 90) { for (let i = 0; i < 12; i++) fx.emit(o.x + rnd(0.2), o.y + 0.5 + Math.random() * 0.4, o.z + rnd(0.2), o.ax * v * 0.2 + rnd(2), 1 + Math.random() * 3, o.az * v * 0.2 + rnd(2), i % 2 ? '#b98f5c' : '#7d5d3d', 0.07 + Math.random() * 0.09, 0.8, { f: 9 }); if (!quiet) on.arc('snap', { x: o.x, y: o.y + 1, z: o.z }, near); }
    for (const q of o.spans) { q.hot = 9; if (!q.down) { q.down = true; q.live = T.power.live * (0.85 + Math.random() * 0.3); q.at = q.a === o ? 0.2 : 0.8; q.next = 0; } const p = q.a === o ? q.b : q.a; if (p.st === UP) { const ux = o.x - p.x, uz = o.z - p.z, m = Math.hypot(ux, uz) || 1; if (p.th < 0.03) { p.ax = ux / m; p.az = uz / m; } p.lean = Math.max(p.lean, 0.2 + Math.random() * 0.2); if (deep < 1 && Math.random() < 0.34) after(0.55 + Math.random() * 0.5, () => snap(p, ux, uz, 3, { deep: deep + 1 })); } }
    if (fly) { set(o); o.st = FLY; o.fly = { p: new THREE.Vector3(o.x, o.y + CUT + 0.4, o.z), q: new THREE.Quaternion().setFromRotationMatrix(o.m), v: new THREE.Vector3(fly.x * 0.4, 6, fly.z * 0.4), w: new THREE.Vector3(rnd(2.6), rnd(2), rnd(2.6)), t: 1.4 + Math.random() * 1.8 }; for (const q of o.spans) { const e = q.ends[q.a === o ? 0 : 1]; tip(o, 1, X); e.p = X.clone(); e.v = new THREE.Vector3(fly.x * 0.6, 4, fly.z * 0.6); } }
    out(o); birds.scatter(o.x, o.z, 60); if (o.can) after(0.12 + Math.random() * 0.2, () => blow(o, fly ? 3 : 1)); else { const t = along(o, Math.random() < 0.5 ? 1 : -1, (q) => q.can && !q.blown); if (t && (fly || Math.random() < 0.6)) after(0.25 + Math.random() * 0.4, () => blow(t, fly ? 3 : 0)); }
    if (deep === 0) on.broke(o, near); return true;
  }
  function fall(o, dt, S, storm) {
    // putting itself back (raise(), below): up it comes, a little too far, and its wires snap tight behind it
    if (o.st === RISE) { const u = o.up; u.t += dt / 0.6; const k = Math.min(1, Math.max(0, u.t)), b = k - 1, e = 1 + 2.9 * b * b * b + 1.9 * b * b; if (u.p) { o.fly.p.lerpVectors(u.p, X.set(o.x, o.y + CUT, o.z), e); o.fly.p.y += Math.sin(k * Math.PI) * 4; o.fly.q.copy(u.q).slerp(Q2.setFromAxisAngle(UPV, o.yaw), Math.min(1, k * 1.1)); } else o.th = u.th * (1 - e); set(o); if (k >= 1) { mend(o); for (const q of o.spans) q.hot = 1.4; for (const h of lamps) if (!h.on && h.p.n === o.n && Math.abs(h.p.k - o.k) <= 1 && !h.p.st) { h.on = true; h.t = 0.4 + Math.random() * 0.4; } on.up?.(o); } return; }
    if (o.st === UP) { const to = o.lean, was = o.th; o.w += ((to - o.th) * 9 - o.w * 3.2) * dt; o.th += o.w * dt; if (Math.abs(o.th - was) > 1e-5 || Math.abs(to - o.th) > 0.002) set(o); return; }
    if (o.st === FALL) {
      o.w += (2.3 * Math.sin(Math.max(0.04, o.th)) - o.w * 0.12) * dt; o.th += o.w * dt; const h = W.heightAt(o.x + o.ax * 7, o.z + o.az * 7) - o.y - CUT + 0.15, most = Math.PI / 2 - Math.atan2(h, 7);
      if (o.th >= most) { o.th = most; if (o.w > 0.5) { const near = Math.hypot(o.x - d.x, o.z - d.z); if (near < 80) { for (let q = 2; q < 9; q += 2) fx.burst(o.x + o.ax * q, W.heightAt(o.x + o.ax * q, o.z + o.az * q) + 0.1, o.z + o.az * q, W.surfAt(o.x + o.ax * q, o.z + o.az * q), 2.4); on.arc('land', { x: o.x + o.ax * 5, y: o.y, z: o.z + o.az * 5 }, near); } o.w *= -0.22; } else { o.w = 0; o.st = DOWN; } } set(o); return;
    }
    if (o.st === FLY && o.fly.t > -90) {
      const f = o.fly; f.t -= dt; const g = W.heightAt(f.p.x, f.p.z); if (storm && f.t > 0) { S.blowing(f.p.x, f.p.z, gust); f.v.x += (gust.x * 0.8 - f.v.x) * dt * 1.6; f.v.z += (gust.z * 0.8 - f.v.z) * dt * 1.6; if (f.p.y < g + 15) f.v.y += (gust.up * 0.7 + 3) * dt; else f.v.y -= 4 * dt; } else f.v.y -= 11 * dt;
      f.p.addScaledVector(f.v, dt); const l = f.w.length(); if (l > 1e-3) f.q.premultiply(Q.setFromAxisAngle(X.copy(f.w).divideScalar(l), l * dt));
      if (f.p.y < g + 0.25 && f.v.y < 0) { f.p.y = g + 0.2; f.v.y *= -0.18; f.v.x *= 0.5; f.v.z *= 0.5; f.w.multiplyScalar(0.3); X.set(0, 1, 0).applyQuaternion(f.q); const a = Math.atan2(X.x, X.z); Q2.setFromEuler(new THREE.Euler(Math.PI / 2, a, 0, 'YXZ')); f.q.slerp(Q2, Math.min(1, dt * 14)); if (f.t < -2.5 && f.v.lengthSq() < 0.6) { f.q.copy(Q2); f.p.y = g + 0.16; f.t = -99; o.st = FLY; } }
      set(o);
    }
  }
  const gust = { x: 0, z: 0, up: 0, s: 0, r: 0 };
  // the loose end of a wire whose pole has gone: it is blown about, it drops, and it never gets further off than the wire is long
  function tail(q, e, dt, S, storm) { const f = q.ends[e]; if (!f.p || f.rest) return; const o = e ? q.a : q.b; if (storm) { S.blowing(f.p.x, f.p.z, gust); f.v.x += (gust.x - f.v.x) * dt * 2; f.v.z += (gust.z - f.v.z) * dt * 2; f.v.y += gust.up * 0.8 * dt; } f.v.y -= 9.8 * dt; f.p.addScaledVector(f.v, dt); if (!q.ends[1 - e].p) { tip(o, 1, A); const l = A.distanceTo(f.p); if (l > q.L) { f.p.sub(A).multiplyScalar(q.L / l).add(A); f.v.multiplyScalar(0.9); } } const g = W.heightAt(f.p.x, f.p.z) + 0.05; if (f.p.y < g) { f.p.y = g; f.v.set(f.v.x * 0.7, 0, f.v.z * 0.7); if (!storm && f.v.lengthSq() < 0.05) f.rest = true; } q.hot = Math.max(q.hot, 0.2); }

  // ---------------------------------------------------------------- the birds
  const birds = (() => {
    const N1 = phone ? 9 : 24, F = phone ? 1 : 2, per = Math.floor(N1 / F), P = new Parts(); P.ball(0.085, '#3b3a44', place(0, 0.1, 0, 0.35, 0, 0, 0.8, 0.85, 1.45), 0); P.ball(0.055, '#2c2b34', [0, 0.2, 0.09], 0); P.box(0.05, 0.012, 0.13, '#2c2b34', [0, 0.06, -0.16, -0.25, 0, 0]); P.box(0.014, 0.014, 0.05, '#c98f3a', [0, 0.195, 0.15]); P.ball(0.05, '#a8795a', place(0, 0.09, 0.06, 0, 0, 0, 0.9, 1, 0.8), 0); for (const s of [-1, 1]) P.box(0.17, 0.012, 0.1, '#34333d', [s * 0.12, 0.13, -0.01]); const g = P.bake();
    const mm = new THREE.MeshLambertMaterial({ vertexColors: true }), aF = new THREE.InstancedBufferAttribute(new Float32Array(N1 * 2), 2); aF.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aF', aF);
    // (wings folded in while it sits, beating when it does not; and a peck now and then)
    mm.onBeforeCompile = (sh) => { sh.uniforms.uT = U.uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aF; uniform float uT;').replace('#include <begin_vertex>', 'vec3 transformed = position; { float w = max(0.0, abs(position.x) - 0.045), s = sign(position.x); if (w > 0.0) { float a = sin(uT * 27.0 + aF.y * 9.0) * 1.1; transformed.x = s * (0.045 + w * mix(0.16, cos(a), aF.x)); transformed.y += w * sin(a) * aF.x - w * 0.35 * (1.0 - aF.x); } float n = smoothstep(0.93, 1.0, sin(uT * (0.7 + aF.y * 0.2) + aF.y * 20.0)) * (1.0 - aF.x); transformed.z += n * 0.05 * step(0.15, position.y); transformed.y -= n * 0.09 * step(0.15, position.y); transformed *= 1.35; }'); };
    const m = new THREE.InstancedMesh(g, mm, N1); m.frustumCulled = false; m.visible = false; root.add(m);
    const flocks = Array.from({ length: F }, (_, f) => ({ st: 'none', t: 3 + f * 6, q: null, k: 0, list: Array.from({ length: per }, (_, i) => ({ i: f * per + i, p: new THREE.Vector3(), v: new THREE.Vector3(), from: new THREE.Vector3(), t: 0, u: 0, to: 0, hop: 0, st: 0, yaw: 0, s: Math.random(), away: 0 })) }));
    const air = { x: 0, z: 0, up: 0 }; let calm = true; const at = new THREE.Vector3();
    const go = (f, x, z) => { f.st = 'out'; f.t = 0; for (const b of f.list) { b.st = 2; b.t = -Math.random() * 0.28; const a = Math.atan2(b.p.x - x, b.p.z - z) + rnd(0.8); b.v.set(Math.sin(a) * (7 + Math.random() * 4), 4 + Math.random() * 3.5, Math.cos(a) * (7 + Math.random() * 4)); } if (Math.hypot(f.list[0].p.x - d.x, f.list[0].p.z - d.z) < 45) on.flutter?.(f.list[0].p); };
    function land(f) { let q = null; for (let i = 0; i < 24 && !q; i++) { const s = any(spans), x = (s.a.x + s.b.x) / 2, z = (s.a.z + s.b.z) / 2, l = Math.hypot(x - d.x, z - d.z); if (s.down || s.a.st || s.b.st || l < 26 || l > 95 || flocks.some((o) => o !== f && o.q === s && o.st !== 'none')) continue; q = s; } if (!q) { f.t = 3; return; } f.q = q; f.k = (Math.random() * 3) | 0; f.st = 'in'; f.t = 0; const u0 = 0.18 + Math.random() * 0.35, gap = (0.24 + Math.random() * 0.1) / Math.max(8, q.L), dir = Math.random() * 6.28; f.list.forEach((b, i) => { b.st = 1; b.t = -Math.random() * 1.8; b.u = b.to = clamp(u0 + i * gap * (1 + (i % 4 === 3 ? 1.4 : 0)), 0.03, 0.97); b.away = 0; perch(q, f.k, b.u, at); b.from.set(at.x + Math.sin(dir) * 45 + rnd(9), at.y + 14 + rnd(4), at.z + Math.cos(dir) * 45 + rnd(9)); b.yaw = Math.atan2(q.b.x - q.a.x, q.b.z - q.a.z) + (Math.random() < 0.75 ? 1.571 : -1.571); }); }
    function update(dt, ok) {
      calm = ok && T.power.birds; let any1 = false;
      for (const f of flocks) {
        f.t += dt; if (f.st === 'none') { f.nerve = undefined; if (f.t > (f.wait || 3) && calm) land(f); continue; } any1 = true;
        if (f.st !== 'out') { const x = (f.q.a.x + f.q.b.x) / 2, z = (f.q.a.z + f.q.b.z) / 2, l = Math.hypot(x - d.x, z - d.z); if (l > 135) { f.st = 'none'; f.t = 0; f.wait = 1; for (const b of f.list) m.setMatrixAt(b.i, NIL); continue; } const c = f.list[per >> 1].p; if ((!calm && (f.nerve = (f.nerve ?? Math.random() * 6) - dt) < 0) || f.q.down || (d.speed > 2.5 && Math.hypot(c.x - d.x, c.z - d.z) < (d.tank ? 27 : d.big ? 21 : 8.5))) go(f, d.x, d.z); }
        let left = 0; for (const b of f.list) {
          b.t += dt; let fly = 1; if (b.st === 1) { perch(f.q, f.k, b.u, at); const k = clamp(b.t / 2.2); if (b.t < 0) b.p.copy(b.from); else { b.p.lerpVectors(b.from, at, 1 - (1 - k) ** 2); b.p.y += Math.sin(k * Math.PI) * 1.6; } if (k >= 1) { b.st = 0; b.t = 0; fly = 0; } left++; b.dir = Math.atan2(at.x - b.from.x, at.z - b.from.z); }
          else if (b.st === 0) { fly = 0; left++; if (Math.random() < dt * 0.22) b.to = clamp(b.u + rnd(0.35) / f.q.L, 0.03, 0.97); if (Math.abs(b.to - b.u) > 1e-4) { b.hop += dt * 11; b.u += clamp(b.to - b.u, -dt * 0.4 / f.q.L, dt * 0.4 / f.q.L); } perch(f.q, f.k, b.u, b.p); if (Math.abs(b.to - b.u) > 1e-4) b.p.y += Math.abs(Math.sin(b.hop)) * 0.05; if (Math.random() < dt * 0.012) { b.st = 1; b.t = -0.6 - Math.random() * 2; b.from.set(b.p.x + rnd(16), b.p.y + 7, b.p.z + rnd(16)); b.t = 0; } }
          else { if (b.t > 0) { on.air?.(b.p.x, b.p.z, air); const kw = T.storm.birds; b.p.x += air.x * kw * dt; b.p.z += air.z * kw * dt; b.p.addScaledVector(b.v, dt); b.v.y += dt * 0.6; b.dir = Math.atan2(b.v.x, b.v.z); } else fly = 0; if (b.t < 5) left++; }
          aF.setXY(b.i, fly, b.s); if (b.t > 5 && b.st === 2) m.setMatrixAt(b.i, NIL); else { Q.setFromAxisAngle(UPV, fly && b.dir !== undefined ? b.dir : b.yaw); m.setMatrixAt(b.i, M.compose(b.p, Q, ONE)); }
        }
        if (!left) { f.st = 'none'; f.t = 0; f.wait = 9 + Math.random() * 16; }
      }
      m.visible = any1; if (any1) { m.instanceMatrix.needsUpdate = true; aF.needsUpdate = true; }
    }
    return { m, flocks, update, scatter(x, z, r = 70) { for (const f of flocks) if ((f.st === 'sit' || f.st === 'in') && Math.hypot(f.list[0].p.x - x, f.list[0].p.z - z) < r) go(f, x, z); }, now() { for (const f of flocks) if (f.st === 'none') land(f); }, reset() { for (const f of flocks) { f.st = 'none'; f.t = 0; f.wait = 0.5; for (const b of f.list) m.setMatrixAt(b.i, NIL); } m.instanceMatrix.needsUpdate = true; } };
  })();

  // ---------------------------------------------------------------- everything as it was
  function mend(o) { Object.assign(o, { st: UP, th: 0, w: 0, ax: 1, az: 0, lean: 0, fly: null, blown: false, smoke: 0, m: o.m || new THREE.Matrix4(), push: 0 }); o.g.gone = false; if (o.can) { cm.setColorAt(o.ci, C.set('#9aa1a3')); cm.instanceColor.needsUpdate = true; } set(o); for (const q of o.spans) { q.ends[q.a === o ? 0 : 1] = {}; if (q.a.st === UP && q.b.st === UP) { q.down = false; q.live = 0; } q.hot = 1; } }
  function raise(o, wait = 0) { if (o.st === RISE || (!o.st && !o.lean && !o.blown)) return false; o.up = { t: -wait, th: o.th, p: o.fly ? o.fly.p.clone() : null, q: o.fly ? o.fly.q.clone() : null }; o.st = RISE; return true; }
  function restore(near = null) { let n = 0; for (const o of poles) if ((o.st || o.lean || o.blown) && (!near || near(o.x, o.z))) { mend(o); n++; } if (!near) { soon.length = 0; state.broken = state.blown = 0; for (const h of lamps) { h.on = true; h.t = 0; h.dim = false; } } else for (const h of lamps) if ((!h.on || h.dim) && near(h.o.x0, h.o.z0)) { h.on = true; h.t = 0; h.dim = false; } return n; }
  for (const q of spans) q.low = []; for (const o of poles) mend(o); for (const q of spans) { tip(q.a, 0, A); tip(q.b, 0, B); q.L = A.distanceTo(B) * 1.004; string(q, 0); q.hot = 0; } for (const h of lamps) light(h, true);

  // ---------------------------------------------------------------- every frame
  const hum = { t: 0 }; let zapAt = -9, look = 0;
  function update(dt, storm, S, live) {
    time += dt; U.uT.value = time; const alive = storm.alive, wild = S.gust || 0; U.uW.value += (0.05 + wild * 0.3 - U.uW.value) * Math.min(1, dt); U.uPx.value = Math.tan(view.cam.fov * 0.00873) / innerHeight * 0.75;
    for (let i = soon.length; i--;) if ((soon[i].t -= dt) <= 0) soon.splice(i, 1)[0].fn();
    // the wind takes them
    if (alive && S.ef >= 1) for (const o of poles) { if (o.st) continue; const r = Math.hypot(o.x - S.x, o.z - S.z); if (r > S.r * 2) continue; const e = S.ef - (r > S.r * 0.78 ? 1 : 0); storm.blowing(o.x, o.z, gust); if (r < S.r && e >= 1) { if (Math.random() < dt * (0.8 + e * 0.5)) snap(o, gust.x, gust.z, 5 + gust.s, { fly: e >= 2 && Math.random() < 0.75 ? { x: gust.x, z: gust.z } : null }); } else if (!o.lean) { const l = Math.hypot(gust.x, gust.z) || 1; o.ax = gust.x / l; o.az = gust.z / l; o.lean = 0.05 + 0.08 * clamp(gust.s / 15); } }
    for (const o of poles) { if (o.st === UP ? o.lean || o.th > 1e-3 : o.st !== DOWN) fall(o, dt, storm, alive); if (o.smoke > 0) { o.smoke -= dt; if (Math.random() < dt * 7) { X.set(0, 6.7 - CUT, -0.5).applyMatrix4(o.m); if (Math.hypot(X.x - d.x, X.z - d.z) < 110) fx.emit(X.x, X.y, X.z, rnd(0.4), 1.4, rnd(0.4), '#4a4744', 0.6, 1.8, { puff: 1, gr: 1.6, a: 0.5, f: -0.4 }); } } if (o.push > 0) o.push -= dt; }
    aP.clearUpdateRanges(); aD.clearUpdateRanges(); let near = 1e9, hit = null;
    for (const q of spans) {
      for (let e = 0; e < 2; e++) tail(q, e, dt, storm, alive && Math.hypot(q.a.x - S.x, q.a.z - S.z) < S.R * 3); const mx = (q.a.x + q.b.x) / 2, mz = (q.a.z + q.b.z) / 2, l = Math.hypot(mx - d.x, mz - d.z); let whip = 0; if (alive && l < 220) { const r = Math.hypot(mx - S.x, mz - S.z); if (r < S.R * 2.2) { whip = clamp(1 - (r - S.R * 0.6) / (S.R * 1.6)) * (0.3 + S.force * 0.3); q.hot = Math.max(q.hot, 0.1); } }
      if (q.live > 0) {
        q.live -= dt; if (l < 130) { q.next -= dt; q.jump = Math.max(0, (q.jump || 0) - dt * 2.6); if (q.next <= 0) { q.next = 0.07 + Math.random() * Math.random() * 0.9; q.at = 0.05 + Math.random() * 0.9; q.jump = 0.15 + Math.random() * 0.75; const p = q.low.length && any(q.low); if (p) { fx.spark(p[0], p[1] + 0.05, p[2], phone ? 6 : 10, Math.random() < 0.7 ? BLUE : '#ffe28a'); if (Math.random() < 0.5) star(p[0], p[1] + 0.2, p[2], 1.6 + Math.random() * 1.6); if (l < 70) on.arc('spit', { x: p[0], y: p[1], z: p[2] }, Math.hypot(p[0] - d.x, p[2] - d.z)); } } q.hot = Math.max(q.hot, 0.05);
          if (live && time > zapAt) { const w = d.tank ? 2.6 : d.big ? 2 : 1.15; for (const p of q.low) { const r = Math.hypot(p[0] - d.x, p[2] - d.z); if (r < near) { near = r; hit = r < w && p[1] < d.y + 1 && d.y - p[1] < (d.big ? 1.6 : 0.7) ? p : null; } } } }
      }
      if (q.hot > 0) { q.hot -= dt; string(q, whip); }
    }
    if (hit) { zapAt = time + 3; state.zap = time; star(hit[0], hit[1] + 0.4, hit[2], 7); for (let i = 0; i < 3; i++) fx.spark(hit[0] + rnd(0.6), hit[1] + 0.3 + i * 0.3, hit[2] + rnd(0.6), 14, i % 2 ? '#ffffff' : BLUE); on.zap({ x: hit[0], y: hit[1], z: hit[2] }); }
    for (const s of stars) if (s.t < 1) { s.t += dt; const k = s.t / (s.big > 9 ? 0.55 : 0.12); s.material.opacity = clamp(1 - k) * (0.75 + 0.25 * Math.sin(s.t * 90)); s.scale.setScalar(Math.max(0.001, s.big * (0.45 + 0.75 * Math.min(1, k * 2)))); if (k >= 1) { s.t = 9; s.scale.setScalar(0.001); s.visible = false; } }
    // the lights stay on while there is a house for them to be in, and flicker before they go
    look -= dt; for (const h of lamps) if (h.t > 0) { h.t -= dt; light(h, h.t > 0 && Math.sin(h.t * 41) * Math.sin(h.t * 17) > -0.1 && !h.o.hurt); } if (look <= 0) { look = 0.4; for (const h of lamps) if (!(h.t > 0)) light(h, h.on && !h.o.hurt); }
    birds.update(dt, on.calm ? on.calm() : !storm.on);
    // the buzz of a transformer, close to
    hum.t -= dt; if (hum.t <= 0) { hum.t = 0.25; let b = null, m = 16; for (const o of cans) if (!o.blown && !o.st) { const l = Math.hypot(o.x - d.x, o.z - d.z); if (l < m) { m = l; b = o; } } on.hum(b ? 1 - m / 16 : 0); }
  }

  return {
    root, lines, poles, spans, lamps, birds, state, update, restore, raise, snap, blow,
    get time() { return time; }, get live() { return spans.filter((q) => q.live > 0).length; },
    // driven into: true = it did not stop you. (g, h, s: the pole, how it was hit, by whom)
    ram(g, h, s) { const o = g.o, v = -(s.vx * h.nx + s.vz * h.nz) + Math.abs(s.w || 0) * 1.2; if (v > (s.tank ? 0.9 : 3.4)) { snap(o, s.vx, s.vz, v); s.vx *= s.tank ? 0.99 : 0.93; s.vz *= s.tank ? 0.99 : 0.93; on.rammed(o, v); return true; } if (v > 0.7 && o.lean < 0.16) { if (o.th < 0.02) { o.ax = -h.nx; o.az = -h.nz; } o.lean = Math.min(0.16, o.lean + v * 0.02); } return false; },
    blast(x, z, r, nx, nz) { let n = 0; for (const o of poles) if (!o.st) { const l = Math.hypot(o.x - x, o.z - z); if (l < r && snap(o, (o.x - x) / (l + 0.1) + nx * 0.6, (o.z - z) / (l + 0.1) + nz * 0.6, 16)) n++; } return n; },
    startle(x = d.x, z = d.z, r = 80) { birds.scatter(x, z, r); },
    // the lines clapping together in the wind: a flash on one near (x, z), and nothing is broken by it. (The showcase tornado, stormview.js)
    clap(x, z, r) { const l = poles.filter((o) => !o.st && Math.hypot(o.x - x, o.z - z) < r); if (!l.length) return false; const o = l[(Math.random() * l.length) | 0], px = o.x, py = o.y + 7.6, pz = o.z, q = Math.hypot(px - d.x, pz - d.z), go = (big) => { Object.assign(state.flash, { t: time, x: px, y: py, z: pz }); star(px, py, pz, big); on.flash(Math.atan2(px - d.x, pz - d.z), clamp(0.42 - q / 700, 0.08, 0.3)); if (q < 170) for (let i = 0; i < (phone ? 6 : 14); i++) fx.emit(px, py, pz, rnd(4), Math.random() * 4, rnd(4), i % 3 ? '#ffd98a' : '#c9fff3', 0.05 + Math.random() * 0.05, 0.8, { f: 8 }); }; go(12); on.arc(q < 90 ? 'spit' : 'boom', { x: px, y: py, z: pz }, q); if (Math.random() < 0.6) after(0.22 + Math.random() * 0.2, () => go(9)); return true; },
    // the panel: the nearest line, all of it, now
    kaboom() { let b = null, m = 1e9; for (const o of poles) if (!o.st) { const l = Math.hypot(o.x - d.x, o.z - d.z); if (l < m && l > 8) { m = l; b = o; } } if (!b) return; snap(b, rnd(), rnd(), 7); const c = b.can ? b : along(b, 1, (q) => q.can && !q.blown) || along(b, -1, (q) => q.can && !q.blown); after(0.35, () => blow(c, 5)); },
  };
}
