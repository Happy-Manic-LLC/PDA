// The room remembers. Two kinds of damage, both kept in the save (save.room):
// - Small things come back worse: a thing broken in a round is replaced before the next one, each time a step worse
//   (wear: 1 and 2 taped up, 3 cardboard; js/wear.js draws them, js/room.js swaps them in). Each step pays less.
// - Big damage stays: scorch marks (a rocket), dents (a cap that lands on the wall, the floor or the desk) and cracks
//   (a rocket, or a hard hit; any cap that lands near one makes it grow a little). They never go away. Past a few
//   dozen, a new one darkens or grows the nearest instead of adding another, so the picture stays readable.
// The marks are a short list (where, how big, a seed for the shape), drawn into two pictures over the room: the dents
// and cracks behind the things that stand in it, the soot in front of them (the rocket went off in front). They are
// drawn again only when something changes, so a phone pays nothing for them while you play.
// The bedroom damage meter (0 to 100) goes up with each mark and each thing that comes back as cardboard
// (T.damage says by how much). At 100 the room is TOTALLED. Nothing else happens yet: the next room comes later.
import * as THREE from 'three';
import { T } from './tuning.js';

// The marks are drawn on a canvas the ordinary way (as if over a photo), but the room is mixed in linear light, where
// 70% black only darkens the wall a little. So the opacity is bent here: a mark drawn at 70% darkens the wall the way
// 70% would on the canvas (gamma: how hard it is bent).
const markFrag = `
uniform sampler2D map;
uniform float gamma;
varying vec2 vUv;
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
void main() {
  vec4 t = texture2D(map, vUv);
  if (t.a < 0.003) discard;
  gl_FragColor = vec4(toLinear(t.rgb), 1.0 - pow(1.0 - t.a, gamma));
}`;
const markVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;
function rnd(seed) { let s = (Math.floor(seed * 7919) >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
const r3 = (x) => Math.round(x * 1000) / 1000;
const GROW_MAX = 8;          // the most a crack grows

export class Damage {
  constructor(backdrop, room, { small = false } = {}) {
    this.backdrop = backdrop; this.room = room;
    const A = backdrop.aspect, w = small ? 1280 : 2048;
    this.under = this._layer(w, Math.round(w / A), 5);       // dents and cracks: over the wall, behind the things (they start at 10)
    this.over = this._layer(Math.round(w / 2), Math.round(w / 2 / A), 200);   // soot: over everything
    this.s = { marks: [], wear: {}, broken: [], meter: 0, notes: 0 };
    this.onMeter = null;     // (main.js) the meter moved: (now, was)
  }
  _layer(w, h, order) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.NoColorSpace; tex.premultiplyAlpha = false;
    const mat = new THREE.ShaderMaterial({ vertexShader: markVert, fragmentShader: markFrag, uniforms: { map: { value: tex }, gamma: { value: 2.4 } }, transparent: true, depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    const A = this.backdrop.aspect;
    mesh.position.set(A / 2, 0.5, 0); mesh.scale.set(A, 1, 1); mesh.renderOrder = order;
    mesh.visible = false;
    this.backdrop.marks.add(mesh);
    return { c, x: c.getContext('2d'), tex, mesh };
  }

  // the save's part: save.room (made here if it is not there)
  bind(s) {
    s.marks = Array.isArray(s.marks) ? s.marks : []; s.wear ||= {}; s.broken = Array.isArray(s.broken) ? s.broken : [];
    s.meter = +s.meter || 0; s.notes = +s.notes || 0;
    this.s = s;
    this.room.wearOf = (id) => s.wear[id] || 0;
    for (const t of this.room.things) {
      if (s.wear[t.id]) t.setWear(s.wear[t.id]);
      if (s.broken.includes(t.id)) t.breakQuiet();
    }
    this.redraw();
    return s;
  }
  get meter() { return clamp(this.s.meter, 0, 100); }
  get totalled() { return this.s.meter >= 100; }
  addMeter(n) {
    if (!(n > 0) || this.s.meter >= 100) return;
    const was = this.s.meter;
    this.s.meter = clamp(was + n, 0, 100);
    this.onMeter?.(this.s.meter, was);
  }
  setMeter(n) { const was = this.s.meter; this.s.meter = clamp(+n || 0, 0, 100); this.onMeter?.(this.s.meter, was); }

  // ---------- small things: broken now, replaced (a step worse) before the next round ----------
  broke(t) { if (t?.isThing && !this.s.broken.includes(t.id)) this.s.broken.push(t.id); }
  // the round is starting: everything broken comes back, a step worse. Returns what was replaced: [{ t, step }]
  replace() {
    const out = [];
    for (const t of this.room.things) {
      if (!t.broken && !this.s.broken.includes(t.id)) continue;
      const was = this.s.wear[t.id] || 0, step = Math.min(3, was + 1);
      this.s.wear[t.id] = step;
      t.repair(); t.setWear(step);
      out.push({ t, step, was });
      if (step === 3 && was < 3) this.addMeter(T.damage.cardboard);
    }
    this.s.broken = [];
    this.backdrop.dirty = true;
    return out;
  }
  setWear(t, step) {
    step = clamp(Math.round(step), 0, 3);
    if (step) this.s.wear[t.id] = step; else delete this.s.wear[t.id];
    t.repair(); t.setWear(step);
    this.s.broken = this.s.broken.filter((id) => id !== t.id);
  }

  // ---------- big damage: never goes away ----------
  _list(k) { return this.s.marks.filter((m) => m.k === k); }
  _nearest(k, u, v, within = Infinity) {
    const A = this.backdrop.aspect;
    let best = null, bd = within;
    for (const m of this.s.marks) if (m.k === k) { const d = Math.hypot((m.u - u) * A, m.v - v); if (d < bd) { bd = d; best = m; } }
    return best;
  }
  // a rocket went off: soot (r: its reach, of the picture's height), and a crack
  scorch(u, v, r) {
    const D = T.damage, near = this._nearest('s', u, v, r * 0.8);
    if (near || this._list('s').length >= D.maxScorch) {
      const m = near || this._nearest('s', u, v);
      m.a = Math.min(2.4, (m.a || 1) + 0.35); m.r = r3(Math.min(m.r * 1.08, 0.2));
    } else this.s.marks.push({ k: 's', u: r3(u), v: r3(v), r: r3(r), s: Math.floor(Math.random() * 9999), a: 1 });
    this.addMeter(D.scorch);
    this.crack(u, v, r * 0.9, false);
    this.redraw();
  }
  // a cap landed on the room itself (not on a thing in it): a dent, a crack too if it was a hard one, and any crack
  // near it grows a little
  landed(u, v, hard, soft = false) {
    const D = T.damage;
    let grew = false;
    for (const m of this.s.marks) {
      if (m.k !== 'c' || m.g >= GROW_MAX) continue;
      const reach = m.r * (0.45 + 0.07 * m.g) + 0.025;
      if (Math.hypot((m.u - u) * this.backdrop.aspect, m.v - v) < reach) { m.g++; this.addMeter(D.grow); grew = true; break; }
    }
    if (!soft) {
      const near = this._nearest('d', u, v, 0.012);
      if (near) near.r = r3(Math.min(near.r * 1.12, 0.022));
      else if (this._list('d').length >= D.maxDents) { const m = this._nearest('d', u, v); m.r = r3(Math.min(m.r * 1.05, 0.022)); }
      else this.s.marks.push({ k: 'd', u: r3(u), v: r3(v), r: r3(0.009 + Math.random() * 0.005), s: Math.floor(Math.random() * 9999) });
      this.addMeter(D.dent);
      if (hard) this.crack(u, v, 0.06 + Math.random() * 0.03, false);
    }
    if (grew || !soft) this.redraw();
  }
  crack(u, v, len, draw = true) {
    const D = T.damage, near = this._nearest('c', u, v, 0.03);
    if (near || this._list('c').length >= D.maxCracks) {
      const m = near || this._nearest('c', u, v);
      if (m.g < GROW_MAX) { m.g = Math.min(GROW_MAX, m.g + 2); this.addMeter(D.grow * 2); }
    } else {
      this.s.marks.push({ k: 'c', u: r3(u), v: r3(v), r: r3(clamp(len, 0.04, 0.16)), s: Math.floor(Math.random() * 9999), g: 0 });
      this.addMeter(D.crack);
    }
    if (draw) this.redraw();
  }
  // (debug) some of everything, somewhere on the wall
  addSome() {
    const u = 0.25 + Math.random() * 0.6, v = 0.06 + Math.random() * 0.3;
    this.scorch(u, v, 0.07);
    for (let i = 0; i < 4; i++) this.landed(u + (Math.random() - 0.5) * 0.25, v + (Math.random() - 0.5) * 0.2, i === 0);
  }
  // (debug) the room as new: no marks, nothing worn or broken, the meter at 0
  reset() {
    this.s.marks = []; this.s.wear = {}; this.s.broken = []; this.s.meter = 0; this.s.notes = 0;
    for (const t of this.room.things) { t.repair(); t.setWear(0); }
    this.onMeter?.(0, 0);
    this.redraw();
  }

  // ---------- drawing ----------
  redraw() {
    const U = this.under, O = this.over;
    U.x.clearRect(0, 0, U.c.width, U.c.height); O.x.clearRect(0, 0, O.c.width, O.c.height);
    let nu = 0, no = 0;
    for (const m of this.s.marks) {
      if (m.k === 's') { drawScorch(O.x, O.c.width, O.c.height, m); no++; }
      else if (m.k === 'd') { drawDent(U.x, U.c.width, U.c.height, m); nu++; }
    }
    for (const m of this.s.marks) if (m.k === 'c') { drawCrack(U.x, U.c.width, U.c.height, m); nu++; }    // (cracks over the dents)
    U.mesh.visible = nu > 0; O.mesh.visible = no > 0;
    U.tex.needsUpdate = true; O.tex.needsUpdate = true;
    this.backdrop.dirty = true;
  }
}

// soot: a dark blotch with a ragged edge and a few streaks thrown outward. a: how many times it has been gone over
function drawScorch(x, W, H, m) {
  const R = rnd(m.s), cx = m.u * W, cy = m.v * H, rad = m.r * H * (1 + 0.12 * ((m.a || 1) - 1));
  const sx = 1.05 + R() * 0.3, sy = 0.85 + R() * 0.2, rot = R() * TAU;
  x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(sx, sy);
  x.globalAlpha = clamp(0.72 + 0.14 * (m.a || 1), 0, 1);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, rad);
  g.addColorStop(0, 'rgba(8,5,3,.96)'); g.addColorStop(0.45, 'rgba(10,6,3,.9)'); g.addColorStop(0.75, 'rgba(12,8,4,.55)'); g.addColorStop(1, 'rgba(12,8,4,0)');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, rad, 0, TAU); x.fill();
  for (let i = 0; i < 22; i++) {
    const a = R() * TAU, d = rad * (0.25 + R() * 0.55), r = rad * (0.07 + R() * 0.17);
    const b = x.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, 0, Math.cos(a) * d, Math.sin(a) * d, r);
    b.addColorStop(0, `rgba(10,6,3,${(0.25 + R() * 0.4).toFixed(2)})`); b.addColorStop(1, 'rgba(10,6,3,0)');
    x.fillStyle = b; x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, TAU); x.fill();
  }
  x.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const a = R() * TAU, d0 = rad * (0.3 + R() * 0.2), d1 = rad * (0.7 + R() * 0.35);
    x.strokeStyle = `rgba(10,6,3,${(0.2 + R() * 0.3).toFixed(2)})`; x.lineWidth = rad * (0.015 + R() * 0.045);
    x.beginPath(); x.moveTo(Math.cos(a) * d0, Math.sin(a) * d0); x.lineTo(Math.cos(a) * d1, Math.sin(a) * d1); x.stroke();
  }
  x.restore();
}

// a dent: a dark little crater, its far rim catching the light, and a chip or two of plaster knocked off round it
function drawDent(x, W, H, m) {
  const R = rnd(m.s), cx = m.u * W, cy = m.v * H, r = m.r * H;
  x.save(); x.translate(cx, cy); x.rotate(R() * TAU); x.scale(1, 0.7 + R() * 0.25);
  const g = x.createRadialGradient(-r * 0.15, -r * 0.15, 0, 0, 0, r);
  g.addColorStop(0, 'rgba(24,14,6,.75)'); g.addColorStop(0.55, 'rgba(30,18,8,.5)'); g.addColorStop(1, 'rgba(30,18,8,0)');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
  x.strokeStyle = 'rgba(255,236,205,.32)'; x.lineWidth = Math.max(1, r * 0.16);
  x.beginPath(); x.arc(0, 0, r * 0.72, 0.1 * TAU, 0.42 * TAU); x.stroke();
  x.strokeStyle = 'rgba(20,12,5,.45)'; x.lineWidth = Math.max(0.8, r * 0.09); x.lineCap = 'round';
  const n = 2 + Math.floor(R() * 3);
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, d0 = r * 0.7, d1 = r * (1.2 + R() * 0.8);
    x.beginPath(); x.moveTo(Math.cos(a) * d0, Math.sin(a) * d0); x.lineTo(Math.cos(a + (R() - 0.5) * 0.4) * d1, Math.sin(a + (R() - 0.5) * 0.4) * d1); x.stroke();
  }
  x.restore();
}

// a crack: three to five arms from where it hit, each a jagged line that forks now and then. The whole crack is
// worked out from its seed at its biggest; how much of it shows depends on how much it has grown (g).
function crackArms(m) {
  const R = rnd(m.s), arms = [], n = 3 + Math.floor(R() * 3), a0 = R() * TAU;
  const walk = (a, len, depth) => {
    const pts = [[0, 0]], seg = 7 + Math.floor(R() * 4);
    let px = 0, py = 0, dir = a;
    for (let i = 1; i <= seg; i++) {
      dir += (R() - 0.5) * 0.7;
      px += Math.cos(dir) * len / seg; py += Math.sin(dir) * len / seg;
      pts.push([px, py]);
    }
    const arm = { pts, depth, kids: [] };
    if (depth < 2) for (let i = 2; i < seg - 1; i++) if (R() < 0.22) arm.kids.push({ at: i, arm: walk(dir + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.6), len * (0.3 + R() * 0.3), depth + 1) });
    return arm;
  };
  for (let i = 0; i < n; i++) arms.push(walk(a0 + (i / n) * TAU + (R() - 0.5) * 0.9, 0.55 + R() * 0.45, 0));
  return arms;
}
const armCache = new Map();
function drawCrack(x, W, H, m) {
  let arms = armCache.get(m.s);
  if (!arms) { arms = crackArms(m); armCache.set(m.s, arms); }
  const cx = m.u * W, cy = m.v * H, L = m.r * H, show = 0.35 + 0.65 * (m.g || 0) / GROW_MAX;
  const lw = Math.max(1, H / 900) * (1 + 0.04 * (m.g || 0));
  x.save(); x.translate(cx, cy); x.lineCap = 'round'; x.lineJoin = 'round';
  const line = (arm, ox, oy, frac, width, pass) => {
    const pts = arm.pts, last = (pts.length - 1) * clamp(frac, 0, 1);
    if (last <= 0) return;
    x.lineWidth = width;
    x.beginPath(); x.moveTo(ox + pts[0][0] * L, oy + pts[0][1] * L);
    for (let i = 1; i <= Math.ceil(last); i++) {
      const k = Math.min(1, last - (i - 1)), p = pts[i - 1], q = pts[i];
      x.lineTo(ox + (p[0] + (q[0] - p[0]) * k) * L, oy + (p[1] + (q[1] - p[1]) * k) * L);
    }
    x.stroke();
    for (const kid of arm.kids) {
      if (kid.at > last) continue;
      const p = pts[kid.at];
      line(kid.arm, ox + p[0] * L, oy + p[1] * L, (last - kid.at) / (pts.length - 1 - kid.at) * 1.1, width * 0.7, pass);
    }
  };
  // the lit edge of the crack, then the crack itself
  x.strokeStyle = 'rgba(255,238,210,.28)';
  for (const a of arms) line(a, 0.9 * lw, 0.9 * lw, show, lw * 1.2, 0);
  x.strokeStyle = 'rgba(22,13,6,.82)';
  for (const a of arms) line(a, 0, 0, show, lw * 1.5, 1);
  // a little crushed patch where it hit
  const g = x.createRadialGradient(0, 0, 0, 0, 0, L * 0.08);
  g.addColorStop(0, 'rgba(22,13,6,.5)'); g.addColorStop(1, 'rgba(22,13,6,0)');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, L * 0.08, 0, TAU); x.fill();
  x.restore();
}
