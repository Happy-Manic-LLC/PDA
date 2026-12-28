// Go-kart test: what a monster truck's tyres throw about. The kart's dirt is in fx.js; this is for tyres as tall as you.
// Mud goes up in thick wet lumps that splat where they land, dirt in rooster tails and clouds that drift off, grass in
// torn-up turf, and a wrecked house in splinters, drywall and brick. One draw call for everything in the air (pictures
// from one small sheet) and one for the splats. When a lot is flying it all fades sooner (see `crowd`), more so on a phone.
import * as THREE from 'three';
import { canvasTex, rng } from './mesh.js';
import { R } from './truck.js';

const SPLATS = 170, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), rnd = (a = 1) => (Math.random() - 0.5) * 2 * a, pick = (l) => l[(Math.random() * l.length) | 0];
const PUFF = 0, CLOD = 1, BLOB = 2, TURF = 3, STICK = 4, BOARD = 5, BRICK = 6, DROP = 7;                 // the sheet's pictures, left to right, top row first
// what each kind of ground is to a tyre this size (surface numbers as in drive.js)
const KIND = ['grass', 'dirt', 'mud', 'hard', 'hard', 'mud', 'dirt', 'grass', 'wet', 'gravel', 'gravel', 'dirt'];
const MUD = ['#4a3422', '#3a2818', '#5b4229', '#33231a'], DIRT = ['#8a6640', '#6b4c2e', '#a07c50', '#5a3f27'], SOIL = ['#5a4024', '#6d4e2c', '#4a3520'], STONE = ['#a59c8d', '#8a8276', '#beb5a4', '#6f695f'], WOOD = ['#c79a62', '#a97c48', '#e0bd88', '#8a6238'], WALL = ['#efe9dc', '#dcd6c8', '#f6f2e8'], CLAY = ['#a0523f', '#8a4334', '#b8654e'];
const DUST = { dirt: ['#b08a5e', '#9c774c', '#bd9a6e'], gravel: ['#cbbfa9', '#b9ad97', '#d8cdb8'], grass: ['#a3895c', '#8f7a4c'], mud: ['#6b5138', '#5a432c'], debris: ['#efe9dc', '#d9b8a4', '#e3d8c4'], hard: ['#e6e3de', '#d2cec8', '#f2f0ec'] };

export function buildClods(scene, { T, heightAt, phone }) {
  const N = phone ? 900 : 2400, r0 = rng(88), F = () => new Float32Array(N), pos = new Float32Array(N * 3), v = new Float32Array(N * 3), col = new Float32Array(N * 4), inf = new Float32Array(N * 3), life = F(), full = F(), grow = F(), fall = F(), alpha = F(), turn = F(), kind = new Uint8Array(N);
  const sheet = canvasTex(512, 256, (g) => {
    const lump = (cx, cy, r, k, rough, sx = 1) => { g.beginPath(); for (let i = 0; i < k; i++) { const a = i / k * TAU, q = r * (1 - rough * r0()); g.lineTo(cx + Math.cos(a) * q * sx, cy + Math.sin(a) * q); } g.closePath(); };
    const cell = (n, f) => { g.save(); g.translate((n % 4) * 128 + 64, (n >> 2) * 128 + 64); f(); g.restore(); }, shade = (top, low) => { const q = g.createLinearGradient(0, -52, 0, 52); q.addColorStop(0, top); q.addColorStop(1, low); return q; };
    // a cloud: soft lumps on lumps, so it is not a plain round blur
    cell(PUFF, () => { for (let i = 0; i < 26; i++) { const a = r0() * TAU, d = Math.sqrt(r0()) * 30, r = 14 + r0() * 17, x = Math.cos(a) * d, y = Math.sin(a) * d, q = g.createRadialGradient(x, y, 0, x, y, r), w = y < 0 ? 255 : 214; q.addColorStop(0, `rgba(${w},${w},${w},.3)`); q.addColorStop(1, `rgba(${w},${w},${w},0)`); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); } });
    cell(CLOD, () => { g.fillStyle = shade('#fff', '#8d8d8d'); lump(0, 0, 50, 13, 0.34); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(0,0,0,${0.12 + r0() * 0.2})`; lump(rnd(26), rnd(26), 5 + r0() * 9, 7, 0.4); g.fill(); } });
    cell(BLOB, () => { g.fillStyle = shade('#f2f2f2', '#777'); lump(0, 4, 48, 26, 0.14); g.fill(); for (const [x, y, r] of [[-40, 28, 12], [38, -30, 13], [44, 22, 8], [-30, -40, 9]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-14, -16, 13, 6, -0.6, 0, TAU); g.fill(); g.beginPath(); g.ellipse(12, -24, 5, 3, 0.3, 0, TAU); g.fill(); });
    // turf keeps its own colours: soil with the grass still on it
    cell(TURF, () => { g.fillStyle = shade('#8a6238', '#3f2a16'); lump(0, 16, 38, 12, 0.3, 1.25); g.fill(); for (let i = 0; i < 26; i++) { const x = rnd(40), l = 24 + r0() * 34; g.strokeStyle = ['#7fae3a', '#5f8f2a', '#9cc24c', '#4c7a22'][i % 4]; g.lineWidth = 3 + r0() * 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 6 + r0() * 6); g.quadraticCurveTo(x + rnd(5), -l * 0.5, x + rnd(16), 4 - l); g.stroke(); } });
    cell(STICK, () => { g.fillStyle = shade('#fff', '#9a9a9a'); g.beginPath(); g.moveTo(-60, 2); g.lineTo(-34, -9); g.lineTo(50, -7); g.lineTo(60, -1); g.lineTo(38, 3); g.lineTo(52, 8); g.lineTo(-40, 9); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; for (const y of [-3, 3]) { g.beginPath(); g.moveTo(-44, y); g.lineTo(40, y); g.stroke(); } });
    cell(BOARD, () => { g.fillStyle = shade('#fff', '#d0d0d0'); g.beginPath(); for (const [x, y] of [[-46, -30], [-6, -44], [40, -26], [50, 14], [20, 40], [-18, 30], [-48, 20]]) g.lineTo(x, y); g.closePath(); g.fill(); g.strokeStyle = 'rgba(120,96,66,.8)'; g.lineWidth = 7; g.stroke(); });
    cell(BRICK, () => { g.fillStyle = shade('#fff', '#8f8f8f'); g.beginPath(); for (const [x, y] of [[-44, -22], [30, -30], [46, -6], [42, 26], [-10, 32], [-22, 20], [-46, 24]]) g.lineTo(x, y); g.closePath(); g.fill(); });
    cell(DROP, () => { const q = g.createRadialGradient(-8, -8, 4, 0, 0, 40); q.addColorStop(0, '#fff'); q.addColorStop(0.5, '#c8c8c8'); q.addColorStop(1, 'rgba(150,150,150,.0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); });
  });
  const g = new THREE.BufferGeometry(), attr = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }, aP = attr('position', pos, 3), aC = attr('aCol', col, 4), aI = attr('aInf', inf, 3);           // aInf: size, turn, picture
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 500 }, uMax: { value: phone ? 190 : 420 }, uMap: { value: sheet } },
    vertexShader: `attribute vec4 aCol; attribute vec3 aInf; varying vec4 vC; varying vec2 vT; varying float vK; uniform float uScale, uMax;
      void main() { vC = aCol; vK = aInf.z; vT = vec2(sin(aInf.y), cos(aInf.y)); vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; float s = aInf.x * uScale / max(0.3, -m.z); gl_PointSize = min(uMax, s); if (aInf.z < 0.5) vC.a *= smoothstep(1.2, 4.5, -m.z); if (aCol.a < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying vec4 vC; varying vec2 vT; varying float vK; uniform sampler2D uMap;
      void main() { vec2 p = gl_PointCoord - 0.5; p = vec2(p.x * vT.y - p.y * vT.x, p.x * vT.x + p.y * vT.y); if (max(abs(p.x), abs(p.y)) > 0.49) discard; p += 0.5; float k = floor(vK + 0.5); vec4 t = texture2D(uMap, vec2((mod(k, 4.0) + p.x) / 4.0, 1.0 - (floor(k / 4.0) + p.y) / 2.0)); float a = t.a * vC.a; if (a < 0.02) discard; gl_FragColor = vec4(t.rgb * vC.rgb, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  sheet.generateMipmaps = false; sheet.minFilter = THREE.LinearFilter;
  const points = new THREE.Points(g, mat); points.frustumCulled = false; points.renderOrder = 5; scene.add(points);
  let head = 0, alive = 0, frame = 0; const c = new THREE.Color();
  const crowd = () => alive / N;
  function emit(k, x, y, z, vx, vy, vz, color, s, secs, a = 1, f = 9.8, gr = 0) {
    if (crowd() > 0.86 && Math.random() < (crowd() - 0.86) * 7) return; const i = head, o = i * 3; head = (head + 1) % N; if (life[i] <= 0) alive++;
    pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; v[o] = vx; v[o + 1] = vy; v[o + 2] = vz; c.set(color); col[i * 4] = c.r; col[i * 4 + 1] = c.g; col[i * 4 + 2] = c.b; col[i * 4 + 3] = 0; alpha[i] = a; inf[o] = s; inf[o + 1] = Math.random() * TAU; inf[o + 2] = kind[i] = k; turn[i] = k ? rnd(9) : rnd(0.5); life[i] = full[i] = secs; grow[i] = gr; fall[i] = f;
  }
  // one lump of whatever the ground is, thrown at (vx, vy, vz)
  function lump(on, x, y, z, vx, vy, vz, big = 1) {
    const q = Math.random(), s = (0.15 + Math.random() ** 2 * 0.44) * big;
    if (on === 'mud') q < 0.68 ? emit(BLOB, x, y, z, vx, vy * 1.12, vz, pick(MUD), s * 1.25, 2.4) : emit(DROP, x, y, z, vx * 1.1 + rnd(1.6), vy * 1.15, vz * 1.1 + rnd(1.6), pick(MUD), 0.1 + Math.random() * 0.09, 1.5);
    else if (on === 'grass') q < 0.52 ? emit(TURF, x, y, z, vx, vy, vz, '#ffffff', s * 1.5 + 0.08, 2.2) : emit(CLOD, x, y, z, vx, vy, vz, pick(SOIL), s * 0.8, 1.9);
    else if (on === 'gravel') q < 0.6 ? emit(CLOD, x, y, z, vx, vy * 0.9, vz, pick(STONE), s * 0.55, 1.8) : emit(CLOD, x, y, z, vx, vy, vz, pick(DIRT), s * 0.85, 2);
    else if (on === 'debris') q < 0.42 ? emit(STICK, x, y, z, vx, vy, vz, pick(WOOD), 0.2 + Math.random() * 0.5, 2.1) : q < 0.68 ? emit(BOARD, x, y, z, vx, vy * 0.9, vz, pick(WALL), 0.14 + Math.random() * 0.34, 2) : q < 0.84 ? emit(BRICK, x, y, z, vx, vy * 0.85, vz, pick(CLAY), 0.12 + Math.random() * 0.18, 1.9) : emit(STICK, x, y, z, vx * 1.2, vy * 1.2, vz * 1.2, pick(WOOD), 0.08 + Math.random() * 0.1, 1.4);
    else emit(CLOD, x, y, z, vx, vy, vz, pick(DIRT), s, 2.1);
  }
  const cloud = (on, x, y, z, vx, vy, vz, s, a = 0.5) => emit(PUFF, x, y, z, vx, vy, vz, pick(DUST[on] || DUST.dirt), s, (on === 'mud' ? 0.9 : 1.9) + Math.random() * (on === 'mud' ? 0.4 : 1.5), a, 0.35, on === 'mud' ? 1.4 : 2.1);

  // the splats: flat pictures lying on the ground, the oldest reused first
  let sn = 0; const sp_ = new Float32Array(SPLATS * 12), sa_ = new Float32Array(SPLATS * 16), sg = new THREE.BufferGeometry(), sP = new THREE.BufferAttribute(sp_, 3), sA = new THREE.BufferAttribute(sa_, 4);
  { const uv = [], ix = []; for (let i = 0; i < SPLATS; i++) { uv.push(0, 0, 1, 0, 0, 1, 1, 1); ix.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); for (let j = 0; j < 4; j++) sa_.set([0.055, 0.03, 0.016, 0], (i * 4 + j) * 4); } sg.setAttribute('position', sP); sg.setAttribute('color', sA); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(ix);
    const m = canvasTex(128, 128, (q) => { q.fillStyle = '#fff'; q.translate(64, 64); q.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, l = 24 + (i % 2 ? r0() * 9 : r0() * r0() * 34); q.lineTo(Math.cos(a) * l, Math.sin(a) * l); } q.closePath(); q.fill(); for (let i = 0; i < 11; i++) { const a = r0() * TAU, l = 38 + r0() * 22; q.beginPath(); q.arc(Math.cos(a) * l, Math.sin(a) * l, 1.5 + r0() * 4, 0, TAU); q.fill(); } });
    const mesh = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: m, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh); }
  const owed = new Float32Array(16), RATE = { mud: [12, 2.8, 1.6, 0.2], dirt: [11, 0.9, 3.4, 0.7], grass: [10, 0.9, 1.2, 0.1], gravel: [10, 1, 3.2, 0.7], debris: [10, 2.6, 1.8, 0.4], hard: [0, 0, 3, 0] };          // lumps and clouds a second, for each m/s it slips and each m/s it rolls
  return {
    get alive() { return alive; }, N, kindOf: (q) => (q.on ? 'debris' : KIND[q.surf]),
    // one tyre at work. q = the wheel (truckdrive.js), d = its truck, share = how much of a tyre's worth (front ones do less)
    wheel(k, q, d, share, boost, dt) {
      const on = q.on ? 'debris' : KIND[q.surf], amt = T.truck.dirt; if (on === 'wet' || amt <= 0) return 0; const sf = Math.sin(d.yaw), cf = Math.cos(d.yaw);
      const slip = Math.max(0, Math.abs(q.spin - d.vf) - 0.5), side = Math.abs(d.vl), dig = d.gas > 0.4 ? Math.max(0, d.longAcc) * 0.32 : 0, work = Math.min(15, slip * 1.15 + side * 0.9 + dig + boost * 3.2 * d.gas), [la, lb, pa, pb] = RATE[on];
      owed[k] = Math.min(14, owed[k] + (work * la + Math.max(0, d.speed - 1.5) * lb) * share * amt * dt); owed[k + 8] = Math.min(4, owed[k + 8] + ((on === 'hard' ? Math.max(0, work - 3.5) : work) * pa + Math.max(0, d.speed - 3) * pb) * share * amt * dt);
      const y = q.g - R, back = q.spin < -0.5 ? -1 : 1, sl = d.vl;
      for (; owed[k] >= 1; owed[k]--) {                                   // off the back of the tyre, along the way its tread is going: low and hard, or carried up and thrown high
        const w = rnd(0.36), th = 0.35 + Math.random() * 0.85, V = (1.6 + (work * 0.62 + d.speed * 0.26) * (0.45 + Math.random() * 0.75)) * (on === 'mud' ? 1.08 : 1), hz = V * Math.cos(th), up = 1.2 + V * Math.sin(th);
        lump(on, q.x - sf * 0.55 * back + cf * w, y + 0.12 + Math.random() * 0.25, q.z - cf * 0.55 * back - sf * w, d.vx * 0.3 - sf * hz * back + cf * (sl * 0.5 + rnd(0.9)), Math.min(11, up), d.vz * 0.3 - cf * hz * back - sf * (sl * 0.5 + rnd(0.9)));
      }
      for (; owed[k + 8] >= 1; owed[k + 8]--) { const V = 1 + work * 0.3; cloud(on, q.x - sf * 0.6 * back, y + 0.35, q.z - cf * 0.6 * back, d.vx * 0.3 - sf * V * back + rnd(0.8), 0.7 + Math.random() * (0.8 + work * 0.13), d.vz * 0.3 - cf * V * back + rnd(0.8), 1.1 + Math.min(1.5, work * 0.12), on === 'hard' ? 0.4 : on === 'grass' ? 0.4 : on === 'mud' ? 0.45 : 0.72); }
      return work;
    },
    // a landing: everything under it goes outwards in a ring
    ring(x, y, z, on, power, vx, vz) {
      if (on === 'wet') return; const amt = T.truck.dirt, p = clamp(power / 9, 0.15, 1.3), n = Math.round((on === 'hard' ? 0 : 16 + 60 * p) * amt * (phone ? 0.5 : 1)), m = Math.round((9 + 13 * p) * Math.min(1.4, amt) * (phone ? 0.6 : 1));
      for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(0.2), q = (2.6 + 5.5 * p) * (0.55 + Math.random() * 0.6), ca = Math.cos(a), sa = Math.sin(a); lump(on, x + ca * 1.7, y + 0.15, z + sa * 1.9, vx * 0.35 + ca * q, 1.6 + Math.random() * (2.2 + 4.2 * p), vz * 0.35 + sa * q, 1.1); }
      for (let i = 0; i < m; i++) { const a = i / m * TAU, q = 3.2 + 5 * p, ca = Math.cos(a), sa = Math.sin(a); cloud(on, x + ca * 1.8, y + 0.35, z + sa * 2, vx * 0.3 + ca * q, 0.5 + Math.random() * 0.7, vz * 0.3 + sa * q, 1.5 + 0.9 * p, 0.75); }
    },
    burst(on, x, y, z, vx, vz, n, up = 4, big = 1) { for (let i = 0; i < n; i++) { lump(on, x + rnd(0.7), y + Math.random() * 0.4, z + rnd(0.7), vx + rnd(2.6), 1 + Math.random() * up, vz + rnd(2.6), big); if (i % 5 === 0) cloud(on, x + rnd(0.6), y + 0.3, z + rnd(0.6), vx * 0.5 + rnd(1.4), 0.9, vz * 0.5 + rnd(1.4), 1.1 * big, 0.45); } },
    update(dt) {
      const hurry = 1 + 3.4 * clamp((crowd() - 0.5) / 0.45), dr = Math.exp(-1.5 * dt); alive = 0; frame++;
      for (let i = 0; i < N; i++) {
        if (life[i] <= 0) { if (inf[i * 3]) { inf[i * 3] = 0; col[i * 4 + 3] = 0; } continue; }
        alive++; life[i] -= dt * hurry; const o = i * 3, p = !kind[i]; v[o + 1] -= fall[i] * dt; if (p) { v[o] = (v[o] - 0.5) * dr + 0.5; v[o + 1] *= dr; v[o + 2] *= dr; }           // (clouds slow down, and drift off on a bit of wind)
        pos[o] += v[o] * dt; pos[o + 1] += v[o + 1] * dt; pos[o + 2] += v[o + 2] * dt; inf[o] += grow[i] * dt; inf[o + 1] += turn[i] * dt;
        if (!p && fall[i] && v[o + 1] < 0 && (i + frame) % 2 === 0) { const h = heightAt(pos[o], pos[o + 2]) + inf[o] * 0.22; if (pos[o + 1] < h && pos[o + 1] > h - 1.6) { pos[o + 1] = h; if (kind[i] === BLOB) { splat(pos[o], pos[o + 2], inf[o] * (1.1 + Math.random() * 0.8)); life[i] = 0; } else if (kind[i] === DROP) life[i] = 0; else if (v[o + 1] < -4 && kind[i] !== TURF) { v[o + 1] *= -0.22; v[o] *= 0.4; v[o + 2] *= 0.4; } else { v[o] = v[o + 1] = v[o + 2] = fall[i] = turn[i] = 0; life[i] = Math.min(life[i], 0.9); full[i] = Math.max(full[i], 0.9); } } }
        const k = Math.max(0, life[i] / full[i]); col[i * 4 + 3] = alpha[i] * (p ? Math.min(1, k * 1.5) * Math.min(1, (1 - k) * 9) : Math.min(1, k * 5));
      }
      points.visible = alive > 0; if (alive) aP.needsUpdate = aC.needsUpdate = aI.needsUpdate = true;
    },
    setScale(px) { mat.uniforms.uScale.value = px; }, clear() { life.fill(0); alive = 0; sa_.fill(0); sA.needsUpdate = true; },
  };

  function splat(x, z, r) {                                                // where the mud came down
    const i = sn; sn = (sn + 1) % SPLATS; const a = Math.random() * TAU, ca = Math.cos(a) * r, sa = Math.sin(a) * r; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([p, q], j) => { const o = (i * 4 + j) * 3, px = x + p * ca - q * sa, pz = z + p * sa + q * ca; sp_[o] = px; sp_[o + 1] = heightAt(px, pz) + 0.03; sp_[o + 2] = pz; sa_[(i * 4 + j) * 4 + 3] = 0.9; }); sP.needsUpdate = sA.needsUpdate = true;
  }
}
