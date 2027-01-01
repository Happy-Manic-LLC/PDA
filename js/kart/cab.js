// Go-kart test: what is on the dashboard of the three trucks: the pager on its clip, the food on its way to somebody, and whatever you have bought to
// keep it company. Seen from the driver's seat; from outside, the coloured rings on the wheels and the colour of the flames are what shows.
// Also the drink on the inside of the windshield. (gigs.js says what there is; this only puts it where it belongs.)
import * as THREE from 'three';
import { Parts, canvasTex, place } from './mesh.js';
import { makeFood } from './food.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), HOT = { fire: null, green: ['#e6ffd0', '#8cff3a', '#2fd824', '#0a8a18'], purple: ['#ffe2ff', '#d870ff', '#9a35ff', '#5210b0'], blue: ['#f0fbff', '#7fd8ff', '#2a86ff', '#0f2fd0'] };

export function buildCab(scene, { d, mat, rigs, vehicle, seat, fx, canvas, phone }) {
  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), A = new THREE.Vector3(), root = new THREE.Group(), s = { t: 0, ring: 0, food: null, kind: null, sway: 0, sv: 0, lean: 0, lv: 0, vf: 0, w: 0, use: null }, lam = (o) => new THREE.MeshLambertMaterial(o); root.visible = false; root.name = 'dashboard'; scene.add(root);
  // the top of the dash: cracked black vinyl, and a strip of tape somebody wrote on
  { const P = new Parts(); P.box(1.5, 0.05, 0.34, '#1d1c1f', [0, -0.03, 0.03, 0.08, 0, 0]); P.box(1.5, 0.12, 0.05, '#141316', [0, -0.09, -0.14, 0.2, 0, 0]); P.box(0.2, 0.004, 0.045, '#d9cda6', [-0.08, -0.003, -0.09, 0.08, 0.05, 0]); for (const x of [-0.62, 0.6]) P.box(0.12, 0.012, 0.09, '#0b0b0d', [x, -0.002, 0.08, 0.08, 0, 0]); root.add(P.mesh(mat)); }
  // the pager: lit while it is going
  const pager = new THREE.Group(), lcd = lam({ color: '#8b9c6e', emissive: '#b8ff6a', emissiveIntensity: 0 }), led = lam({ color: '#5a0f0a', emissive: '#ff2a10', emissiveIntensity: 0 }); { const P = new Parts(); P.box(0.125, 0.08, 0.034, '#1b1c1e', [0, 0.055, 0]); P.box(0.13, 0.012, 0.038, '#3c3d40', [0, 0.095, 0]); P.box(0.05, 0.06, 0.016, '#85888c', [0, 0.02, 0.026]); for (const x of [-0.04, -0.012]) P.box(0.02, 0.01, 0.006, '#66686c', [x, 0.026, -0.018]); pager.add(P.mesh(mat)); const f = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.038, 0.006), lcd); f.position.set(0, 0.062, -0.017); pager.add(f); const e = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.008), led); e.position.set(0.045, 0.028, -0.018); pager.add(e); pager.position.set(0.16, 0, 0.0); pager.rotation.set(0.12, 0.12, 0); root.add(pager); }
  // things from the shop. Each stands on a spring, or hangs from one
  const toys = { duck: new THREE.Group(), gnome: new THREE.Group(), dice: new THREE.Group() };
  { const P = new Parts(), y = '#ffd21f'; P.ball(0.062, y, [0, 0.055, 0], 2); P.ball(0.042, y, [0, 0.125, -0.028], 2); P.ball(0.03, y, [0, 0.075, 0.058], 1); P.box(0.03, 0.01, 0.034, '#f07a1c', [0, 0.118, -0.075]); for (const x of [-0.02, 0.02]) P.ball(0.0075, '#17130c', [x, 0.136, -0.062], 1); for (const x of [-0.055, 0.055]) P.ball(0.026, '#f2bd12', [x, 0.06, 0.012], 1); toys.duck.add(P.mesh(mat)); }
  { const P = new Parts(); P.cyl(0.036, 0.05, 0.085, '#2f62a8', [0, 0.05, 0], 12); P.cyl(0.05, 0.05, 0.014, '#3a2a18', [0, 0.05, 0], 12); P.ball(0.035, '#e8b48e', [0, 0.115, 0], 2); P.ball(0.033, '#f4f1e8', [0, 0.092, -0.018], 2); P.ball(0.0095, '#d98a6a', [0, 0.116, -0.036], 1); for (const x of [-0.013, 0.013]) P.ball(0.0055, '#17130c', [x, 0.126, -0.03], 1); P.cyl(0.002, 0.04, 0.1, '#c4261d', [0, 0.182, 0, 0.1, 0, 0], 12); for (const x of [-0.022, 0.022]) P.box(0.028, 0.016, 0.044, '#2a1d12', [x, 0.006, -0.012]); toys.gnome.add(P.mesh(mat)); }
  { const t = canvasTex(256, 64, (g) => { g.fillStyle = '#f0ece2'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? 'rgba(120,110,95,.18)' : 'rgba(255,255,255,.6)'; g.fillRect(Math.random() * 256, Math.random() * 64, 2, 4); } g.fillStyle = '#17130c'; const D = (i, l) => { for (const [x, y] of l) { g.beginPath(); g.arc(i * 64 + x, y, 7, 0, 7); g.fill(); } }; D(0, [[32, 32]]); D(1, [[16, 16], [48, 48]]); D(2, [[16, 16], [32, 32], [48, 48]]); D(3, [[16, 16], [48, 48], [16, 48], [48, 16], [32, 32]]); }), m = lam({ map: t }), die = (n) => { const g = new THREE.BoxGeometry(0.085, 0.085, 0.085), u = g.attributes.uv; for (let i = 0; i < 24; i++) u.setX(i, ((((i / 4) | 0) + n) % 4 + u.getX(i)) / 4); return new THREE.Mesh(g, m); }; toys.dice.string = []; for (const k of [0, 1]) { const h = new THREE.Group(), q = die(k * 2), P = new Parts(); P.box(0.004, 0.2 + k * 0.05, 0.004, '#c4261d', [0, -0.1 - k * 0.025, 0]); q.position.y = -0.24 - k * 0.05; q.rotation.set(0.3, 0.5 + k, 0.2); h.add(q, P.mesh(mat)); h.position.set(k * 0.09, 0, k * 0.03); toys.dice.add(h); toys.dice.string.push(h); } }
  toys.duck.position.set(-0.13, 0.005, -0.02); toys.gnome.position.set(-0.13, 0.005, 0); toys.dice.position.set(-0.16, 0.66, 0.05); for (const k in toys) { toys[k].visible = false; root.add(toys[k]); }
  const hold = new THREE.Group(); hold.position.set(0.36, -0.02, 0.05); root.add(hold);

  // ---------------------------------------------------------------- the rings: one on the outside of every wheel, over the bead lock it has
  const rings = {}, ringMat = new THREE.MeshStandardMaterial({ metalness: 0.35, roughness: 0.4 }), dirt = new THREE.Color('#6b4a2c'), bright = new THREE.Color(); let ringed = false;
  function dress(v) {
    const r = rigs[v]?.(); if (!r || rings[v]) return; rings[v] = []; const own = v === 'truck', tyres = own ? r.wheels.map((w) => w.m) : r.tyres; tyres.forEach((t, i) => { t.geometry.computeBoundingBox?.(); const b = t.geometry.boundingBox, rad = b.max.y, wide = Math.max(b.max.x, -b.min.x), g = new THREE.TorusGeometry(rad * 0.45, rad * 0.052, 8, 40).rotateY(Math.PI / 2), m = new THREE.Mesh(g, ringMat); m.name = 'ring'; m.position.x = wide * (own ? 0.97 : 1.0); if (own) for (const s of [-1, 1]) { const q = m.clone(); q.position.x = s * wide * 0.97; t.add(q); rings[v].push(q); } else { t.add(m); rings[v].push(m); } void i; });
  }
  function paint() { const it = s.use?.ring; ringed = !!it; for (const v in rings) for (const m of rings[v]) m.visible = ringed; if (it) bright.set(it); }

  // ---------------------------------------------------------------- the drink, on the glass: drawn once when it happens, then it runs and is gone
  const g2 = canvas.getContext('2d'), drops = []; let wet = 0;
  function splash(k) { if (!seat()) { rig()?.point('eye', A); for (let i = 0; i < 14 * k; i++) fx.emit(A.x, A.y - 0.2, A.z, d.vx + (Math.random() - 0.5) * 4, 1 + Math.random() * 3, d.vz + (Math.random() - 0.5) * 4, i % 2 ? '#5a2a10' : '#8a4a1e', 0.03 + Math.random() * 0.05, 0.8); return; } canvas.width = Math.round(innerWidth / 2); canvas.height = Math.round(innerHeight / 2); const W = canvas.width, H = canvas.height, x0 = W * (0.3 + Math.random() * 0.5), y0 = H * (0.5 + Math.random() * 0.2); for (let i = 0; i < 26 + 60 * k; i++) { const a = Math.random() * 6.28, l = Math.random() ** 1.6 * W * 0.42 * (0.5 + k); drops.push({ x: x0 + Math.cos(a) * l, y: y0 + Math.sin(a) * l * 0.75, r: (2 + Math.random() * 11 * (1 - l / W)) * (0.6 + k), v: Math.random() < 0.4 ? 8 + Math.random() * 46 : 0, a: 0.5 + Math.random() * 0.4, l: 0 }); } while (drops.length > 170) drops.shift(); wet = 5; canvas.style.display = 'block'; }
  function run(dt) {
    if (wet <= 0) return; if (!seat() || (wet -= dt) <= 0) { wet = 0; drops.length = 0; canvas.style.display = 'none'; return; } const W = canvas.width, H = canvas.height; g2.clearRect(0, 0, W, H); g2.globalAlpha = clamp(wet / 1.6); g2.lineCap = 'round';
    for (const o of drops) { o.l += o.v * dt; o.v *= Math.exp(-0.4 * dt); g2.fillStyle = g2.strokeStyle = `rgba(74,34,12,${o.a * 0.72})`; if (o.l > 1) { g2.lineWidth = o.r * 0.7; g2.beginPath(); g2.moveTo(o.x, o.y); g2.lineTo(o.x, o.y + o.l); g2.stroke(); } g2.beginPath(); g2.ellipse(o.x, o.y + o.l, o.r, o.r * 1.12, 0, 0, 7); g2.fill(); g2.fillStyle = 'rgba(255,214,170,.32)'; g2.beginPath(); g2.arc(o.x - o.r * 0.3, o.y + o.l - o.r * 0.35, o.r * 0.24, 0, 7); g2.fill(); } g2.globalAlpha = 1;
  }

  const rig = () => rigs[vehicle()]?.(), base = (r) => r.sprung || r.group;
  // where the dash is, from where the driver's eyes are
  const AT = { flip: [0, -0.46, 0.86], truck: [-0.02, -0.52, 0.98], shaken: [-0.02, -0.52, 0.98] };
  return {
    V, s, root, rings, at: () => AT[vehicle()],
    where() { const r = rig(); if (!r) return d; r.point('eye', A); A.y -= 0.5; A.x += Math.sin(d.yaw) * 0.6; A.z += Math.cos(d.yaw) * 0.6; return A; },
    bag(kind) { if (kind === s.kind) return; s.kind = kind; if (s.food) hold.remove(s.food); s.food = null; if (kind) { s.food = makeFood(kind); s.food.traverse((o) => { o.castShadow = false; }); s.food.scale.setScalar(0.72); s.food.rotation.y = Math.PI - 0.25; hold.add(s.food); } },
    buzz() { s.ring = 5.5; }, splash,
    wear(use, shop) { const it = shop.ring.items.find((i) => i.id === use.ring); s.use = { dash: use.dash, ring: it?.color || null, flame: use.flame }; for (const k in toys) toys[k].visible = k === use.dash; paint(); fx.hue = HOT[use.flame] || null; const f = rigs.flip(); if (f?.fire) f.fire.hue = use.flame; },
    update(dt) {
      s.t += dt; run(dt); const v = vehicle(), r = rig(); if (!r || !AT[v]) { root.visible = false; return; } if (s.use?.ring) { if (!rings[v]) { dress(v); paint(); } ringMat.color.copy(bright).lerp(dirt, clamp((d.mud || 0) * 0.85)); } if (v === 'flip' && r.fire && s.use && r.fire.hue !== s.use.flame) r.fire.hue = s.use.flame;
      // everything standing on it leans with what the truck does
      const vf = d.vf || 0, acc = clamp((vf - s.vf) / Math.max(dt, 0.001), -14, 14); s.vf = vf; s.sv += (acc * 0.9 - s.sway * 130 - s.sv * 7) * dt; s.sway = clamp(s.sway + s.sv * dt, -0.6, 0.6); s.lv += ((d.latAcc || 0) * 0.9 - s.lean * 130 - s.lv * 7) * dt; s.lean = clamp(s.lean + s.lv * dt, -0.6, 0.6);
      const on = seat(); root.visible = on; if (!on) { s.ring -= dt; return; } const b = base(r), [x, y, z] = AT[v]; r.point('eye', A); b.getWorldQuaternion(Q); root.quaternion.copy(Q); V.set(x, y, z).applyQuaternion(Q); root.position.copy(A).add(V); toys.duck.position.y = toys.gnome.position.y = v === 'flip' ? 0.005 : 0.165;
      hold.rotation.set(s.sway * 0.5, 0, -s.lean * 0.5); toys.duck.rotation.set(s.sway * 1.6, Math.sin(s.t * 0.7) * 0.1, -s.lean * 1.6); toys.gnome.rotation.set(s.sway, Math.atan2(0.05, 1), -s.lean); toys.dice.string.forEach((h, k) => h.rotation.set(-s.sway * (2.2 + k * 0.4) + Math.sin(s.t * 1.7 + k) * 0.03, Math.sin(s.t * 0.9 + k * 2) * 0.5, s.lean * (2.2 + k * 0.4)));
      const go = s.ring > 0; if (go) s.ring -= dt; pager.position.x = 0.16 + (go && s.ring > 4.2 ? Math.sin(s.t * 160) * 0.004 : 0); lcd.emissiveIntensity = go ? 0.75 : 0.05; led.emissiveIntensity = go && (s.t * 5) % 1 < 0.5 ? 1.6 : 0; void phone;
    },
  };
}
