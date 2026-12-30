// Go-kart test: the corn. A big L of it round the farm, taller than the kart, in rows. What is driven over bends, lies down and stays down.
//
// Each plant is two flat cards crossed, thousands of them drawn in squares. Where it has been driven over is one small picture of the
// field (PRESS: how flat, and which way), and the graphics card reads that and lays each plant down. A square far away draws a third
// of its plants, wider. The same picture is what the paper map shows, crop circles and all.
import * as THREE from 'three';
import * as W from './world.js';
import { corn as FIELDS, inCorn } from './sites.js';
import { rng } from './mesh.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), rnd = (k = 1) => (Math.random() * 2 - 1) * k;
export const PX = 0.5, BOX = { x0: Math.min(...FIELDS.map((f) => f.x0)), z0: Math.min(...FIELDS.map((f) => f.z0)), x1: Math.max(...FIELDS.map((f) => f.x1)), z1: Math.max(...FIELDS.map((f) => f.z1)) };
const NX = Math.ceil((BOX.x1 - BOX.x0) / PX), NZ = Math.ceil((BOX.z1 - BOX.z0) / PX), press = new Uint8Array(NX * NZ * 4);
export const pressed = { data: press, NX, NZ, any: false, stamp: 0 };
export const flatAt = (x, z) => { const i = Math.floor((x - BOX.x0) / PX), j = Math.floor((z - BOX.z0) / PX); return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : press[(j * NX + i) * 4] / 255; };

function plants(c, seed) {          // one tile of four different plants, side by side
  const R = rng(seed), w = c.canvas.width / 4, h = c.canvas.height; c.lineCap = 'round';
  for (let k = 0; k < 4; k++) { const x = w * (k + 0.5), top = h * (0.13 + R() * 0.05); c.strokeStyle = '#6f8a35'; c.lineWidth = w * 0.055; c.beginPath(); c.moveTo(x, h); c.lineTo(x + (R() - 0.5) * 8, top); c.stroke();
    for (let i = 0; i < 11; i++) { const y = h * (0.94 - i * 0.073), s = i % 2 ? 1 : -1, l = w * (0.36 + R() * 0.13), up = h * (0.05 + R() * 0.07), dr = h * (0.03 + R() * 0.08), g = c.createLinearGradient(x, y, x + s * l, y), a = ['#5f8f2e', '#6da035', '#4f7f28', '#7dac3f'][(R() * 4) | 0]; g.addColorStop(0, a); g.addColorStop(1, '#a4bf57'); c.fillStyle = g; const t = h * 0.017; c.beginPath(); c.moveTo(x, y - t); c.quadraticCurveTo(x + s * l * 0.5, y - up - t, x + s * l, y + dr); c.quadraticCurveTo(x + s * l * 0.5, y - up + t * 1.5, x, y + t); c.fill(); }
    for (const s of [-1, 1]) { const y = h * (0.5 + s * 0.035), X = x + s * w * 0.075; c.fillStyle = '#8fae4a'; c.beginPath(); c.ellipse(X, y, w * 0.062, h * 0.058, s * 0.22, 0, 7); c.fill(); c.fillStyle = '#ecc443'; c.beginPath(); c.ellipse(X + s * 2, y - h * 0.034, w * 0.042, h * 0.03, s * 0.22, 0, 7); c.fill(); }
    c.lineWidth = w * 0.013; for (let i = 0; i < 13; i++) { c.strokeStyle = ['#d6bd6c', '#c4a552', '#e2cf8a'][i % 3]; const a = (R() - 0.5) * 2, l = h * (0.05 + R() * 0.065), y = top + R() * h * 0.05; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + a * w * 0.08, y - l * 0.7, x + a * w * 0.19, y - l * (1 - Math.abs(a) * 0.45)); c.stroke(); } }
}

export function buildCorn(scene, { T, phone, d, fx, sound, view, on }) {
  const root = new THREE.Group(); scene.add(root); const R = rng(8123), cv = document.createElement('canvas'); cv.width = phone ? 512 : 1024; cv.height = 512; plants(cv.getContext('2d'), 5); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const field = new THREE.DataTexture(press, NX, NZ, THREE.RGBAFormat); field.magFilter = field.minFilter = THREE.LinearFilter; field.needsUpdate = true;
  const U = { uField: { value: field }, uBox: { value: new THREE.Vector4(BOX.x0, BOX.z0, 1 / (NX * PX), 1 / (NZ * PX)) }, uCar: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, uDir: { value: [new THREE.Vector2(), new THREE.Vector2()] }, uTall: { value: 1 }, uT: { value: 0 }, uWind: { value: new THREE.Vector3(0.5, 0.3, 0.12) }, uCam: { value: new THREE.Vector3() } };
  const mat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
    attribute float aTile; uniform sampler2D uField; uniform vec4 uBox; uniform vec4 uCar[2]; uniform vec2 uDir[2]; uniform float uTall, uT; uniform vec3 uWind, uCam; varying float vLow, vFlat;`)
    .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x = (vMapUv.x + aTile) * 0.25;')
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
    .replace('#include <project_vertex>', `vec4 wp = instanceMatrix * vec4(transformed.x, transformed.y * uTall, transformed.z, 1.0); vec3 o = instanceMatrix[3].xyz; float up = wp.y - o.y;
      vec4 f = texture2D(uField, (o.xz - uBox.xy) * uBox.zw); vec2 way = f.gb * 2.0 - 1.0; float k = f.r;
      vec2 lean = way * k; for (int i = 0; i < 2; i++) { vec2 q = o.xz - uCar[i].xy; float s = uCar[i].z; if (s > 0.0) { float a = dot(q, uDir[i]), b = q.x * uDir[i].y - q.y * uDir[i].x, e = max(abs(a) - uCar[i].w, 0.0); float c = smoothstep(s + 0.9, s * 0.5, length(vec2(b, e))); lean += (normalize(q + 0.001) * 0.45 + uDir[i] * 0.55) * c * (1.0 - k); } }
      float l = min(length(lean), 1.0), sway = sin(uT * (1.4 + uWind.z * 3.0) + o.x * 0.35 + o.z * 0.27) * 0.5 + 0.5; vec2 w = uWind.xy * uWind.z * (0.35 + sway) * (1.0 - l); float bend = l * 1.47; vec2 dn = l > 0.001 ? lean / length(lean) : vec2(1.0, 0.0);
      float fl = smoothstep(0.55, 0.95, l); vec2 across = vec2(-dn.y, dn.x) * (uv.x - 0.5) * 2.1 + dn * (fract(o.x * 3.7 + o.z * 5.1) - 0.5) * 0.7;
      wp.xz = o.xz + mix(wp.xz - o.xz, across, fl) + dn * up * sin(bend) + w * up * up * 0.13; wp.y = o.y + up * cos(bend) + 0.05 * l + 0.02 + fl * 0.07 * fract(o.x * 7.3 + o.z * 2.9); vFlat = fl; vLow = clamp(up / 2.4, 0.0, 1.0) + l * 0.35;
      vec4 mvPosition = viewMatrix * modelMatrix * wp; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLow, vFlat;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb * (0.42 + 0.68 * smoothstep(0.0, 0.9, vLow)), vec3(0.74, 0.62, 0.27) * (0.62 + diffuseColor.g * 1.1), vFlat * 0.8);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')          // (both sides of a leaf are lit the same)
     ; };
  // ---------------------------------------------------------------- the plants, in squares, in rows
  const TALL = 2.65, WIDE = 1.12, geo = (() => { const g = new THREE.BufferGeometry(), p = [], u = [], n = [], idx = []; for (const a of [0.5, 0.5 + Math.PI / 2]) { const c = Math.cos(a) * WIDE / 2, s = Math.sin(a) * WIDE / 2, k = p.length / 3; for (const [q, y] of [[-1, 0], [1, 0], [-1, 0.5], [1, 0.5], [-1, 1], [1, 1]]) { p.push(q * c, y * TALL, q * s); u.push((q + 1) / 2, y); n.push(0, 1, 0); } idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4, k + 4, k + 3, k + 5); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(idx); return g; })();
  const SQ = 22, ROW = phone ? 1.15 : 0.98, STEP = phone ? 0.92 : 0.72, cells = [], M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), YY = new THREE.Vector3(0, 1, 0), Pv = new THREE.Vector3(), Sv = new THREE.Vector3(); let total = 0;
  for (const f of FIELDS) for (let x = f.x0; x < f.x1; x += SQ) for (let z = f.z0; z < f.z1; z += SQ) { const l = []; for (let a = Math.ceil((x + 0.4) / ROW) * ROW; a < Math.min(x + SQ, f.x1 - 0.4); a += ROW) for (let b = z + 0.3; b < Math.min(z + SQ, f.z1 - 0.3); b += STEP) { const X = a + (R() - 0.5) * 0.22, Z = b + (R() - 0.5) * 0.4; if (W.COUNTY.off(X, Z) < 1.6) continue; l.push([X, Z]); } if (!l.length) continue; for (let i = l.length; i-- > 1;) { const j = (R() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; }
    cells.push({ x: x + SQ / 2, z: z + SQ / 2, l, im: null }); total += l.length; }
  const everything = () => { for (const c of cells) { if (!c.im) sow(c); c.im.count = c.l.length; } return [root, ...cells.map((c) => c.im)]; };          // (for the picture from above)
  function sow(c) { const g = geo.clone(), t = new Float32Array(c.l.length), im = new THREE.InstancedMesh(g, mat, c.l.length); c.l.forEach(([x, z], i) => { t[i] = (R() * 4) | 0; const s = 0.86 + R() * 0.28; im.setMatrixAt(i, M.compose(Pv.set(x, W.lieOf(x, z) - 0.03, z), Qn.setFromAxisAngle(YY, R() * 6.28), Sv.set(1, s, 1))); }); g.setAttribute('aTile', new THREE.InstancedBufferAttribute(t, 1)); im.computeBoundingSphere(); im.boundingSphere.radius += 3; im.receiveShadow = false; im.visible = false; root.add(im); c.im = im; }

  // ---------------------------------------------------------------- lying down
  let lo = 1e9, hi = -1, li = 1e9, ri = -1;
  function lay(x, z, r, dx, dz, k = 1) { const i0 = Math.max(0, Math.floor((x - r - BOX.x0) / PX)), i1 = Math.min(NX - 1, Math.floor((x + r - BOX.x0) / PX)), j0 = Math.max(0, Math.floor((z - r - BOX.z0) / PX)), j1 = Math.min(NZ - 1, Math.floor((z + r - BOX.z0) / PX)); let n = 0; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = BOX.x0 + (i + 0.5) * PX, Z = BOX.z0 + (j + 0.5) * PX, e = Math.hypot(X - x, Z - z); if (e > r) continue; const q = (j * NX + i) * 4, v = Math.round(255 * k * clamp((r - e) / 0.35 + 0.3)); if (v <= press[q]) continue; if (press[q] < 120 && v >= 120 && inCorn(X, Z)) n++; press[q] = v; press[q + 1] = 127.5 + dx * 127; press[q + 2] = 127.5 + dz * 127; if (j < lo) lo = j; if (j > hi) hi = j; if (i < li) li = i; if (i > ri) ri = i; }
    if (n) { pressed.any = true; pressed.stamp++; } return n; }
  function send() { if (hi < 0) return; if (hi - lo < 44) for (let j = lo; j <= hi; j++) field.addUpdateRange((j * NX + li) * 4, (ri - li + 1) * 4); field.needsUpdate = true; lo = li = 1e9; hi = ri = -1; }          // (a row at a time: that is how the graphics card takes part of a picture)

  // ---------------------------------------------------------------- going round in one: a crop circle is a path that comes back to where it was, all one way round
  const path = []; let circles = 0, turned = 0;
  function round(o) { const p = path[path.length - 1]; if (!inCorn(o.x, o.z)) { if (path.length) path.length = 0; return; } if (p && Math.hypot(o.x - p.x, o.z - p.z) < 1.2) return; if (p && Math.hypot(o.x - p.x, o.z - p.z) > 9) path.length = 0; path.push({ x: o.x, z: o.z, yaw: o.yaw }); if (path.length > 160) path.shift(); const n = path.length - 1; for (let i = n - 8; i >= 0; i--) { const q = path[i]; if (Math.hypot(q.x - o.x, q.z - o.z) > (o.big ? 3.6 : 2.6)) continue; let a = 0, w = 0; for (let k = i; k < n; k++) { const u = path[k], v = path[k + 1]; a += u.x * v.z - v.x * u.z; w += Math.atan2(Math.sin(v.yaw - u.yaw), Math.cos(v.yaw - u.yaw)); } a = Math.abs(a + o.x * q.z - q.x * o.z) / 2; if (Math.abs(w) > 4.7 && a > 28 && a < 2600) { circles++; path.length = 0; on.circle(Math.sqrt(a / Math.PI), q); } return; } }

  let t = 0, n = 0, bite = 0, rustled = 0, got = 0, eat = 0, was = false, torn = 0, lx = 0, lz = 0; const api = { everything,
    root, cells, field, U, lay, total, get circles() { return circles; }, path,
    // the panel's: a circle in front of you
    circle(x, z, r = 9) { for (let a = 0; a < 6.3; a += 0.05) lay(x + Math.cos(a) * r, z + Math.sin(a) * r, 1.4, -Math.sin(a), Math.cos(a)); for (let a = 0; a < 6.3; a += 0.2) lay(x + Math.cos(a) * r * 0.4, z + Math.sin(a) * r * 0.4, 1.3, -Math.sin(a), Math.cos(a)); send(); },
    update(dt, cam, sees, all, storm, gust) {
      t += dt; const near = Math.hypot(Math.max(BOX.x0 - cam.x, 0, cam.x - BOX.x1), Math.max(BOX.z0 - cam.z, 0, cam.z - BOX.z1)); root.visible = near < sees; if (near > sees + 60) { if (was) { was = false; eat = 0; on.through(dt, false, false, all[0]); } return; } got = 0;
      U.uT.value = t; U.uTall.value = T.farm.corn; U.uWind.value.set(gust.x || 0.6, gust.y || 0.3, 0.12 + (storm.on ? storm.S.gust * 0.55 : 0)); U.uCam.value.copy(cam);
      if (n++ % (near < 40 ? 2 : 5) === 0) { let made = 0; for (const c of cells) { const l = Math.hypot(c.x - cam.x, c.z - cam.z) - SQ * 0.7; if (!c.im && l < Math.min(sees, 60 + n * 3) && made < 1) { sow(c); made++; } if (!c.im) continue; const k = T.farm.dense * (l < 26 ? 1 : l < 60 ? (phone ? 0.55 : 0.75) : phone ? 0.34 : 0.5); c.im.visible = l < sees; c.im.count = Math.max(1, Math.min(c.l.length, Math.round(c.l.length * k))); } }
      // whoever is driving through it
      all.forEach((o, i) => { const C = U.uCar.value[i], D = U.uDir.value[i]; if (!C) return; const here = inCorn(o.x, o.z, 4) && o.y - W.lieOf(o.x, o.z) < 1.4; const half = o.tank ? 4.2 : o.big ? 2.5 : 0.9, w = o.tank ? 2.35 : o.big ? 1.75 : 0.78; C.set(o.x, o.z, here ? w : 0, half); D.set(Math.sin(o.yaw), Math.cos(o.yaw)); if (!here) { if (i === 0 && path.length) path.length = 0; return; }
        if (o.air || o.speed < 0.4) return; const s = Math.sin(o.yaw), c = Math.cos(o.yaw), dx = o.vx, dz = o.vz; let k = 0; const m = o.tank ? 5 : o.big ? 3 : 2; for (let q = 0; q < m; q++) { const u = m === 1 ? 0 : (q / (m - 1) * 2 - 1) * half * 0.8; k += lay(o.x + s * u, o.z + c * u, w, dx, dz); }
        if (i === 0) { round(o); got = k; } if (!k) return; const v = o.speed; if (!o.big) { const q = Math.exp(-0.55 * dt * clamp(k / 4)); o.vx *= q; o.vz *= q; }
        if (Math.hypot(o.x - cam.x, o.z - cam.z) < 60) { bite += k * (phone ? 0.25 : 0.55) * clamp(v / 9, 0.15, 1.2); while (bite > 1) { bite--; const u = half + Math.random() * 0.7, a = rnd(w), x = o.x + s * u + c * a, z = o.z + c * u - s * a, y = W.lieOf(x, z) + 0.5 + Math.random() * 1.5, r = Math.random(); if (r < 0.13 && v > 4) fx.emit(x, y, z, o.vx * 0.7 + rnd(2.5), 3 + Math.random() * 3.5, o.vz * 0.7 + rnd(2.5), r < 0.07 ? '#ecc443' : '#d9b03a', 0.1 + Math.random() * 0.06, 1.5, { f: 9 }); else fx.emit(x, y, z, o.vx * 0.45 + rnd(2), 1 + Math.random() * 2.4, o.vz * 0.45 + rnd(2), ['#6da035', '#86ad42', '#a4bf57', '#4f7f28'][(r * 40 | 0) % 4], 0.06 + Math.random() * 0.1, 1.2, { f: 3.5 }); } if (t > rustled) { rustled = t + 0.16; on.rustle(clamp(v / 12, 0.15, 1), o); } } });
      // how much of what is under you was still standing a moment ago (0 = you have been along here before): that is what there is to hear
      { const o = all[0], w = o.tank ? 4.7 : o.big ? 3.5 : 1.56, now = o.air ? 0 : clamp(got / Math.max(0.2, dt * o.speed * w * 4)); eat += (now - eat) * Math.min(1, dt * 9); const inside = inCorn(o.x, o.z, 0.5), up = inside && eat > 0.14 && o.speed > 0.6; on.through(dt, up, was && !inside && Math.hypot(o.x - lx, o.z - lz) < 4, o); lx = o.x; lz = o.z; was = inside && (up || was && eat > 0.05); }
      const S = storm.S; if (storm.alive && S.force > 0.4 && S.x > BOX.x0 - 40 && S.x < BOX.x1 + 40 && S.z > BOX.z0 - 40 && S.z < BOX.z1 + 40) { const r = S.r * (0.3 + 0.06 * S.force); for (let k = 0; k < (phone ? 10 : 18); k++) { const a = Math.random() * 6.283, l = Math.sqrt(Math.random()) * r, x = S.x + Math.sin(a) * l, z = S.z + Math.cos(a) * l; if (!inCorn(x, z)) continue; const m = lay(x, z, 1.5, Math.cos(a) - Math.sin(a) * 0.35, -Math.sin(a) - Math.cos(a) * 0.35); if (m && t > torn) { torn = t + 0.14 + Math.random() * 0.16; on.torn(x, z, S.force); } if (m && Math.hypot(x - cam.x, z - cam.z) < 170) fx.emit(x, W.lieOf(x, z) + 1, z, Math.cos(a) * 11, 6 + Math.random() * 12, -Math.sin(a) * 11, k % 4 ? '#7dac3f' : '#ecc443', 0.14 + Math.random() * 0.22, 2.2, { f: 1.5 }); } }
      send();
    },
    restore() { if (!pressed.any) return 0; press.fill(0); pressed.any = false; pressed.stamp++; path.length = 0; field.clearUpdateRanges?.(); field.needsUpdate = true; lo = li = 1e9; hi = ri = -1; return 1; },
  };
  return api;
}
