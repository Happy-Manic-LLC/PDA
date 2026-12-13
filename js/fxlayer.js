// A flat drawing layer over the 3D scene (it sits in the stage, so it shakes with it). It draws what a shooting round
// adds on top of the room: the bottle rockets (the rocket itself, sparks, smoke, the flash and the shockwave), the
// slingshot in your hand, the dotted aim line and the power gauge. Everything is in pixels of the frame, from its top
// left corner. Nothing here knows the rules: js/main.js says what to draw and when.
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pick = (a) => a[(Math.random() * a.length) | 0];

// the three rockets in the bundle, in the order they are used
export const ROCKETS = [
  { id: 'blast', name: 'BLAST-OFF', body: '#d5342b', nose: '#a4141c', band: '#ffcf1a', ink: '#16224a', sparks: ['255,246,200', '255,210,58', '255,122,26'], smoke: 0 },
  { id: 'fuel', name: 'ROCKET FUEL', body: '#2260c4', nose: '#173f8a', band: '#ffcf1a', ink: '#7a1010', sparks: ['255,255,255', '255,210,58', '255,154,42'], smoke: 0 },
  { id: 'scream', name: 'SKY SCREAMER', body: '#7b31c2', nose: '#551c93', band: '#b7ff3a', ink: '#2a0a4a', sparks: ['255,255,255', '227,155,255', '166,70,255'], smoke: 1 },
];

// a soft round puff, for smoke
function puffSprite(rgb) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${rgb},.85)`); g.addColorStop(0.45, `rgba(${rgb},.5)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return c;
}

export class FxLayer {
  constructor(stage) {
    const c = (this.canvas = document.createElement('canvas'));
    c.id = 'fx';
    stage.appendChild(c);
    this.ctx = c.getContext('2d');
    this.w = this.h = 1; this.k = 1;
    this.sparks = []; this.smokes = []; this.rings = []; this.balls = []; this.crackles = [];
    this.bits = []; this.globs = [];      // the BACKYARD ARSENAL's mess, drawn plainly (not as light): chips and debris; foam and soda (js/arsenal.js)
    this.flashA = 0; this.flashRgb = '255,246,214';
    this.puffs = [puffSprite('70,66,62'), puffSprite('120,84,150'), puffSprite('225,220,210')];
    this.draws = [];        // what main.js wants drawn this frame (functions of this layer's context), under the sparks
    this._drawn = false;
    this.count = 0;         // how many particles were alive last frame (for the frame-rate check)
  }
  // w, h: the frame's size in CSS pixels
  resize(w, h) {
    const k = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = w; this.h = h; this.k = k;
    this.canvas.width = Math.max(1, Math.round(w * k)); this.canvas.height = Math.max(1, Math.round(h * k));
    this._drawn = true;
  }
  get busy() { return this.sparks.length + this.smokes.length + this.rings.length + this.balls.length + this.crackles.length + this.bits.length + this.globs.length > 0 || this.flashA > 0.004; }

  // ---------- particles ----------
  spark(x, y, vx, vy, life, rgb, size = 2, grav = 900, drag = 1.6) { if (this.sparks.length < 700 * (this.quality ?? 1) && Math.random() < (this.quality ?? 1)) this.sparks.push({ x, y, vx, vy, t: 0, life, rgb, size, grav, drag }); }
  puff(x, y, vx, vy, life, r0, r1, a = 0.5, tone = 0) { if (this.smokes.length < 160 * (this.quality ?? 1) && Math.random() < (this.quality ?? 1)) this.smokes.push({ x, y, vx, vy, t: 0, life, r0, r1, a, tone, spin: rand(0, TAU) }); }
  ring(x, y, r0, r1, life, rgb, w) { this.rings.push({ x, y, r0, r1, t: 0, life, rgb, w }); }
  flash(a, rgb = '255,246,214') { if (a > this.flashA) { this.flashA = a; this.flashRgb = rgb; } }

  // the fuse spitting: a few sparks from that point
  sputter(x, y, s, n = 2) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(40, 190) * s / 12;
      this.spark(x, y, Math.cos(a) * v, Math.sin(a) * v - 50 * s / 12, rand(0.12, 0.4), pick(['255,246,200', '255,200,60', '255,140,30']), rand(1, 2.2) * s / 12, 500);
    }
  }
  // behind a rocket in flight: smoke and a few sparks, thrown back the way it came (dx, dy = its heading, a unit vector)
  trail(x, y, dx, dy, s, kind) {
    const k = ROCKETS[kind] || ROCKETS[0];
    for (let i = 0; i < 2; i++) this.puff(x + rand(-3, 3), y + rand(-3, 3), -dx * rand(20, 70) + rand(-14, 14), -dy * rand(20, 70) + rand(-14, 14) - 10, rand(0.8, 1.5), s * 0.5, s * rand(1.5, 2.4), 0.6, k.smoke && i ? 1 : 2);
    for (let i = 0; i < 2; i++) this.spark(x, y, -dx * rand(120, 420) + rand(-90, 90), -dy * rand(120, 420) + rand(-90, 90), rand(0.15, 0.45), pick(k.sparks), rand(1.2, 2.6) * s / 12, 300);
  }
  // a small knock where a rocket glanced off something
  knock(x, y, s) {
    for (let i = 0; i < 16; i++) { const a = rand(0, TAU), v = rand(120, 520) * s / 12; this.spark(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.15, 0.4), pick(['255,255,255', '255,220,120']), rand(1.2, 2.4) * s / 12, 700); }
    this.ring(x, y, s * 0.4, s * 2.6, 0.22, '255,255,255', s * 0.25);
  }
  // it goes off: a fireball, a shockwave ring out to its reach, sparks, and smoke that hangs about
  // (reach in pixels; power 1 = the usual one; flash 0-1 = how bright the whole screen goes)
  burst(x, y, reach, { kind = 0, power = 1, flash = 0.8, s = 12 } = {}) {
    const k = ROCKETS[kind] || ROCKETS[0];
    this.balls.push({ x, y, r: reach * 0.95, t: 0, life: 0.42, rgb: k.sparks });
    this.ring(x, y, reach * 0.12, reach * 1.04, 0.42, '255,246,214', reach * 0.1);
    this.ring(x, y, reach * 0.05, reach * 0.8, 0.6, k.sparks[2], reach * 0.05);
    const n = Math.round(90 * power);
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = reach * rand(1.2, 5.5) * (0.6 + 0.4 * power);
      this.spark(x + Math.cos(a) * reach * 0.08, y + Math.sin(a) * reach * 0.08, Math.cos(a) * v, Math.sin(a) * v - reach * 0.6, rand(0.45, 1.25), pick(k.sparks), rand(1.4, 3.6) * s / 12, reach * 4.5, 2.4);
    }
    const m = Math.round(16 * power);
    for (let i = 0; i < m; i++) {
      const a = rand(0, TAU), d = reach * rand(0, 0.55);
      this.puff(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, Math.cos(a) * rand(6, 40), -rand(8, 34), rand(2.2, 3.8), reach * rand(0.2, 0.34), reach * rand(0.55, 0.9), rand(0.34, 0.55), k.smoke && i % 2 ? 1 : 0);
    }
    this.flash(flash, k.smoke ? '240,214,255' : '255,246,214');
  }
  // ---------- the BACKYARD ARSENAL's mess (js/arsenal.js) ----------
  // a chip of paint, a splinter, a scrap of paper: a little flat piece that tumbles and falls (rgb: its colour)
  bit(x, y, vx, vy, life, rgb, size = 2.5, grav = 1400) { if (this.bits.length < 260 * (this.quality ?? 1) && Math.random() < (this.quality ?? 1)) this.bits.push({ x, y, vx, vy, t: 0, life, rgb, size, grav, rot: rand(0, TAU), vr: rand(-18, 18), w: rand(0.5, 1) }); }
  // a cap hit something: chips of it fly off (pal: its colours), with a few bright sparks for the knock
  chips(x, y, s, pal, n = 7) {
    for (let i = 0; i < n; i++) { const a = rand(-Math.PI, 0) + rand(-0.5, 0.5), v = rand(90, 360) * s / 12; this.bit(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.45, 0.9), pick(pal), rand(1.6, 3.4) * s / 12); }
    for (let i = 0; i < 3; i++) { const a = rand(0, TAU), v = rand(80, 260) * s / 12; this.spark(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.08, 0.2), '255,240,200', rand(0.9, 1.6) * s / 12, 600); }
  }
  // A glob of foam or a drop of soda. stick: it stops where it lands on the wall and slides down slowly (a drip), until
  // life is up. rgb: its colour; a: how solid.
  glob(x, y, vx, vy, r, life, rgb, { stick = 0.3, grav = 900, a = 0.95, drip = 1 } = {}) {
    if (this.globs.length < 420 * (this.quality ?? 1)) this.globs.push({ x, y, vx, vy, r, t: 0, life, rgb, stick, grav, a, drip, stuck: false, trail: 0 });
  }
  // the soda grenade goes off: foam bursts out to reach, splats, sticks and drips. tint: the soda's own colour
  foam(x, y, reach, tint = '120,60,24', s = 12) {
    const q = this.quality ?? 1;
    for (let i = 0; i < Math.round(110 * q); i++) {
      const a = rand(0, TAU), v = reach * rand(1.2, 4.2), cream = Math.random() < 0.72;
      this.glob(x, y, Math.cos(a) * v, Math.sin(a) * v - reach * 0.8, rand(0.35, 1) * s * (cream ? 0.55 : 0.35), rand(2.2, 4.2), cream ? pick(['255,250,238', '250,240,214', '255,246,230']) : tint,
        { stick: rand(0.18, 0.42), grav: reach * 3, a: cream ? 0.95 : 0.85, drip: rand(0.4, 1.4) });
    }
    for (let i = 0; i < Math.round(14 * q); i++) { const a = rand(0, TAU), d = reach * rand(0, 0.5); this.puff(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.cos(a) * rand(20, 80), Math.sin(a) * rand(20, 80) - 20, rand(0.8, 1.6), reach * 0.2, reach * rand(0.5, 0.8), 0.5, 2); }
    this.ring(x, y, reach * 0.1, reach, 0.35, '255,250,236', reach * 0.08);
  }
  // soda spraying out behind something in flight (dx, dy: its heading, a unit vector)
  spray(x, y, dx, dy, s = 12, tint = '120,60,24', n = 3) {
    for (let i = 0; i < n; i++) {
      const v = rand(140, 420) * s / 12, a = Math.atan2(-dy, -dx) + rand(-0.35, 0.35);
      this.glob(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.12, 0.26) * s, rand(0.35, 0.7), Math.random() < 0.6 ? tint : '255,246,228', { stick: 9, grav: 700, a: 0.8, drip: 0 });
    }
    if (Math.random() < 0.6) this.puff(x, y, -dx * 30, -dy * 30 - 10, rand(0.4, 0.8), s * 0.4, s * 1.6, 0.35, 2);
  }
  // a drop of soda running off something sticky
  drip(x, y, s = 12, tint = '120,60,24') { this.glob(x, y, 0, rand(5, 25), rand(0.12, 0.22) * s, rand(0.7, 1.3), tint, { stick: 9, grav: 520, a: 0.8, drip: 0 }); }
  // electricity: a short circuit spitting blue-white sparks
  zap(x, y, s = 12, n = 26) {
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(160, 620) * s / 12; this.spark(x, y, Math.cos(a) * v, Math.sin(a) * v - 60, rand(0.12, 0.45), pick(['255,255,255', '190,225,255', '120,180,255']), rand(1, 2.4) * s / 12, 900); }
    this.ring(x, y, s * 0.3, s * 3.2, 0.18, '200,230,255', s * 0.2);
    this.flash(0.12, '210,235,255');
  }

  // the purple crackle after a screamer: little stars popping all over its reach for dur seconds
  crackle(x, y, reach, dur, kind = 2, s = 12) { this.crackles.push({ x, y, reach, t: 0, dur, kind, s, acc: 0 }); }

  // ---------- one frame ----------
  // dt: seconds since the last one on the game's clock (so a slowdown slows the sparks and smoke too);
  // realDt: the same in real time (the flash fades by that: it must not hang about through the slow motion)
  render(dt, realDt = dt) {
    const c = this.ctx, draws = this.draws;
    this.draws = [];
    if (!draws.length && !this.busy) {
      if (this._drawn) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height); this._drawn = false; }
      this.count = 0;
      return;
    }
    this._drawn = true;
    c.setTransform(this.k, 0, 0, this.k, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    // crackle: new little stars
    for (const k of this.crackles) {
      k.t += dt; k.acc += dt * 150 * (1 - k.t / k.dur);
      const pal = (ROCKETS[k.kind] || ROCKETS[0]).sparks;
      while (k.acc >= 1) {
        k.acc -= 1;
        const a = rand(0, TAU), d = k.reach * Math.sqrt(Math.random()), px = k.x + Math.cos(a) * d, py = k.y + Math.sin(a) * d;
        for (let i = 0; i < 4; i++) { const b = rand(0, TAU), v = rand(40, 190) * k.s / 12; this.spark(px, py, Math.cos(b) * v, Math.sin(b) * v, rand(0.1, 0.3), pick(pal), rand(1.2, 2.4) * k.s / 12, 200); }
      }
    }
    this.crackles = this.crackles.filter((k) => k.t < k.dur);
    // smoke, under everything else
    for (const p of this.smokes) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 0.9); p.vy *= Math.exp(-dt * 0.5);
      const q = p.t / p.life;
      if (q >= 1) continue;
      const r = p.r0 + (p.r1 - p.r0) * (1 - Math.pow(1 - q, 2));
      c.globalAlpha = p.a * Math.min(1, q * 8) * Math.pow(1 - q, 1.4);
      c.drawImage(this.puffs[p.tone] || this.puffs[0], p.x - r, p.y - r, r * 2, r * 2);
    }
    this.smokes = this.smokes.filter((p) => p.t < p.life);
    c.globalAlpha = 1;
    // the arsenal's mess: foam and soda, then chips (plain paint, not light)
    for (const p of this.globs) {
      p.t += dt;
      if (p.t >= p.life) continue;
      if (!p.stuck) {
        p.vx *= Math.exp(-dt * 2.2); p.vy = p.vy * Math.exp(-dt * 2.2) + p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.t >= p.stick) { p.stuck = true; p.vx = 0; p.vy = 0; }
      } else if (p.drip > 0) { const v = p.drip * 14 * Math.max(0, 1 - (p.t - p.stick) / 3); p.y += v * dt; p.trail += v * dt; }
      const q = p.t / p.life, a = p.a * (q < 0.75 ? 1 : 1 - (q - 0.75) / 0.25);
      c.fillStyle = `rgba(${p.rgb},${a.toFixed(3)})`;
      if (p.trail > 0.5) { c.fillRect(p.x - p.r * 0.45, p.y - p.trail, p.r * 0.9, p.trail); }
      c.beginPath(); c.arc(p.x, p.y, p.r * (p.stuck ? 1.15 : 1), 0, TAU); c.fill();
      if (p.r > 3 && p.rgb.startsWith('25')) { c.fillStyle = `rgba(255,255,255,${(a * 0.6).toFixed(3)})`; c.beginPath(); c.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.3, 0, TAU); c.fill(); }
    }
    this.globs = this.globs.filter((p) => p.t < p.life);
    for (const p of this.bits) {
      p.t += dt;
      if (p.t >= p.life) continue;
      p.vx *= Math.exp(-dt * 1.2); p.vy = p.vy * Math.exp(-dt * 1.2) + p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const q = p.t / p.life;
      c.globalAlpha = Math.min(1, (1 - q) * 2.5);
      c.fillStyle = `rgb(${p.rgb})`;
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.size / 2, -p.size * p.w / 2 * Math.abs(Math.cos(p.rot * 1.7)) - 0.4, p.size, p.size * p.w * Math.abs(Math.cos(p.rot * 1.7)) + 0.8); c.restore();
    }
    c.globalAlpha = 1;
    this.bits = this.bits.filter((p) => p.t < p.life);
    // what main.js asked for: the slingshot, the gauge, a rocket
    for (const d of draws) { c.save(); d(c, this); c.restore(); }
    // light: fireballs, rings, sparks
    c.globalCompositeOperation = 'lighter';
    for (const b of this.balls) {
      b.t += dt;
      const q = b.t / b.life;
      if (q >= 1) continue;
      const r = b.r * (0.5 + 0.5 * (1 - Math.pow(1 - q, 3))), a = Math.pow(1 - q, 1.3);
      const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
      g.addColorStop(0, `rgba(${b.rgb[0]},${a})`); g.addColorStop(0.4, `rgba(${b.rgb[1]},${a * 0.8})`); g.addColorStop(0.75, `rgba(${b.rgb[2]},${a * 0.4})`); g.addColorStop(1, `rgba(${b.rgb[2]},0)`);
      c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, r, 0, TAU); c.fill();
    }
    this.balls = this.balls.filter((b) => b.t < b.life);
    for (const r of this.rings) {
      r.t += dt;
      const q = r.t / r.life;
      if (q >= 1) continue;
      const e = 1 - Math.pow(1 - q, 2.4);
      c.strokeStyle = `rgba(${r.rgb},${(1 - q) * 0.9})`; c.lineWidth = Math.max(1, r.w * (1 - q * 0.7));
      c.beginPath(); c.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, 0, TAU); c.stroke();
    }
    this.rings = this.rings.filter((r) => r.t < r.life);
    c.lineCap = 'round';
    for (const p of this.sparks) {
      p.t += dt;
      if (p.t >= p.life) continue;
      const d = Math.exp(-dt * p.drag);
      p.vx *= d; p.vy = p.vy * d + p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const q = p.t / p.life;
      c.strokeStyle = `rgba(${p.rgb},${Math.min(1, (1 - q) * 1.6)})`; c.lineWidth = p.size * (1 - q * 0.5);
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.028, p.y - p.vy * 0.028); c.stroke();
    }
    this.sparks = this.sparks.filter((p) => p.t < p.life);
    c.globalCompositeOperation = 'source-over';
    // the flash over everything
    if (this.flashA > 0.004) {
      c.fillStyle = `rgba(${this.flashRgb},${Math.min(1, this.flashA)})`; c.fillRect(0, 0, this.w, this.h);
      this.flashA *= Math.exp(-realDt * 8);
    } else this.flashA = 0;
    this.count = this.sparks.length + this.smokes.length + this.bits.length + this.globs.length;
  }

  // ---------- things main.js asks for (called from a draw function, with this layer's context) ----------
  // One rocket: its middle at x, y, its nose pointing along ang (radians), len long. lit: the fuse is burning.
  // Returns where the end of its fuse is (so sparks can come from there).
  rocket(c, x, y, ang, len, kind = 0, lit = false) {
    const k = ROCKETS[kind] || ROCKETS[0], L = len, w = L * 0.22;
    c.save(); c.translate(x, y); c.rotate(ang);
    c.lineJoin = 'round'; c.lineCap = 'round';
    // the stick
    c.strokeStyle = '#6b4a22'; c.lineWidth = w * 0.3; c.beginPath(); c.moveTo(-L * 0.3, w * 0.52); c.lineTo(-L * 1.5, w * 0.52); c.stroke();
    c.strokeStyle = '#c99b5a'; c.lineWidth = w * 0.18; c.beginPath(); c.moveTo(-L * 0.3, w * 0.5); c.lineTo(-L * 1.5, w * 0.5); c.stroke();
    // the tube
    const x0 = -L * 0.5, x1 = L * 0.2;
    c.fillStyle = k.body; c.strokeStyle = '#141414'; c.lineWidth = Math.max(1, w * 0.1);
    c.beginPath(); c.roundRect(x0, -w / 2, x1 - x0, w, w * 0.12); c.fill(); c.stroke();
    c.fillStyle = k.band; c.fillRect(x0 + (x1 - x0) * 0.2, -w / 2 + w * 0.12, (x1 - x0) * 0.56, w * 0.76);
    c.fillStyle = k.ink; c.fillRect(x0 + (x1 - x0) * 0.27, -w * 0.12, (x1 - x0) * 0.42, w * 0.24);
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x0 + w * 0.1, -w / 2 + w * 0.1, (x1 - x0) - w * 0.2, w * 0.16);
    // the nose
    c.fillStyle = k.nose; c.beginPath(); c.moveTo(x1, -w * 0.62); c.lineTo(L * 0.5, 0); c.lineTo(x1, w * 0.62); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff3d6'; for (const [sx, sy] of [[0.27, -0.14], [0.33, 0.1]]) { c.beginPath(); c.arc(L * sx, w * sy, w * 0.07, 0, TAU); c.fill(); }
    // the fuse
    const fx = x0 - w * 0.75, fy = -w * 0.5;
    c.strokeStyle = '#d8cdb4'; c.lineWidth = Math.max(1, w * 0.1); c.beginPath(); c.moveTo(x0, 0); c.quadraticCurveTo(x0 - w * 0.6, w * 0.1, fx, fy); c.stroke();
    if (lit) {
      const g = c.createRadialGradient(fx, fy, 0, fx, fy, w * 1.1);
      g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(0.35, 'rgba(255,200,60,.8)'); g.addColorStop(1, 'rgba(255,120,20,0)');
      c.fillStyle = g; c.beginPath(); c.arc(fx, fy, w * 1.1, 0, TAU); c.fill();
    }
    c.restore();
    const ca = Math.cos(ang), sa = Math.sin(ang);
    return { x: x + ca * fx - sa * fy, y: y + sa * fx + ca * fy, tx: x + ca * x0, ty: y + sa * x0 };
  }

  // The slingshot. x, y: where its two arms meet; lean: radians it tips sideways; px, py: where the pouch is;
  // pull 0-1: how far back it is drawn; s: one "em" in pixels. cap: there is a bottle cap in the pouch.
  sling(c, { x, y, lean = 0, px, py, pull = 0, s = 12, cap = false }) {
    c.translate(x, y); c.rotate(lean);
    // the pouch in the fork's own space
    const ca = Math.cos(-lean), sa = Math.sin(-lean), qx = (px - x) * ca - (py - y) * sa, qy = (px - x) * sa + (py - y) * ca;
    const tipX = 3.7 * s, tipY = -6.4 * s, pw = 2.05 * s * (1 + 0.25 * pull);
    c.lineCap = 'round'; c.lineJoin = 'round';
    // the fork: the grip, then the two arms
    c.fillStyle = '#17171a'; c.strokeStyle = '#17171a';
    c.beginPath(); c.moveTo(-1.6 * s, -0.2 * s); c.lineTo(1.6 * s, -0.2 * s); c.lineTo(2.25 * s, 12 * s); c.lineTo(-2.25 * s, 12 * s); c.closePath(); c.fill();
    c.lineWidth = 2.5 * s;
    for (const side of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(side * 3.9 * s, -1.6 * s, side * tipX, tipY + s); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 0.45 * s;
    for (const side of [-1, 1]) { c.beginPath(); c.moveTo(side * 0.5 * s, -0.4 * s); c.quadraticCurveTo(side * 3.5 * s, -1.9 * s, side * (tipX - 0.5 * s), tipY + 1.4 * s); c.stroke(); }
    // ridges and the two red stripes on the grip
    c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 0.14 * s;
    for (let i = 0; i < 8; i++) { const yy = (1.1 + i * 0.62) * s; c.beginPath(); c.moveTo(-1.5 * s, yy); c.lineTo(1.5 * s, yy); c.stroke(); }
    c.strokeStyle = '#c8141c'; c.lineWidth = 0.75 * s; c.lineCap = 'butt';
    for (const o of [0, 1.35]) { c.beginPath(); c.moveTo(-1.75 * s, (5.6 + o) * s); c.lineTo(1.8 * s, (3.4 + o) * s); c.stroke(); }
    c.lineCap = 'round';
    // the red caps on the tips
    c.fillStyle = '#c8141c'; c.strokeStyle = '#6e0a10'; c.lineWidth = 0.16 * s;
    for (const side of [-1, 1]) { c.beginPath(); c.roundRect(side * tipX - 1.45 * s, tipY - 0.75 * s, 2.9 * s, 1.9 * s, 0.4 * s); c.fill(); c.stroke(); }
    // the bands, from the tips to the pouch (in front of the fork: the pouch comes toward you); thinner the further they stretch
    const bw = s * 0.95 / (1 + 0.75 * pull);
    for (const side of [-1, 1]) {
      c.strokeStyle = '#8a5a05'; c.lineWidth = bw + s * 0.22; c.beginPath(); c.moveTo(side * tipX, tipY + s * 0.3); c.lineTo(qx + side * pw, qy); c.stroke();
      c.strokeStyle = '#f4b41c'; c.lineWidth = bw; c.beginPath(); c.moveTo(side * tipX, tipY + s * 0.3); c.lineTo(qx + side * pw, qy); c.stroke();
    }
    // the leather pouch, in front of whatever is in it
    c.translate(qx, qy);
    if (cap) {
      // the cap, crimped edge and all, sitting in the pouch
      const R = 1.55 * s * (1 + 0.25 * pull), cy = -0.6 * s;
      c.fillStyle = '#8c8f96'; c.strokeStyle = '#26282c'; c.lineWidth = 0.14 * s;
      c.beginPath(); for (let i = 0; i < 42; i++) { const a = i / 42 * TAU, rr = R * (i % 2 ? 1 : 0.9); c.lineTo(Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); c.fill(); c.stroke();
      const gr = c.createRadialGradient(-R * 0.3, cy - R * 0.35, 0, 0, cy, R * 0.8);
      gr.addColorStop(0, '#f6f2e6'); gr.addColorStop(1, '#b4ae9c');
      c.fillStyle = gr; c.beginPath(); c.arc(0, cy, R * 0.74, 0, TAU); c.fill();
    }
    c.fillStyle = '#5b3b22'; c.strokeStyle = '#2b1a0e'; c.lineWidth = 0.18 * s;
    c.beginPath(); c.moveTo(-pw - 0.5 * s, -0.75 * s); c.quadraticCurveTo(0, 0.5 * s, pw + 0.5 * s, -0.75 * s); c.lineTo(pw + 0.35 * s, 0.95 * s); c.quadraticCurveTo(0, 2.3 * s, -pw - 0.35 * s, 0.95 * s); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#b9a98a'; for (const side of [-1, 1]) { c.beginPath(); c.arc(side * pw, 0.1 * s, 0.3 * s, 0, TAU); c.fill(); }
  }

  // the dotted line from the pouch to where the shot will go (t: the game's clock, so the dots march)
  aimLine(c, { x0, y0, x1, y1, s = 12, t = 0, locked = false }) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - Math.hypot(x1 - x0, y1 - y0) * 0.1;
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(4, Math.round(len / (1.5 * s))), off = (t * 1.6) % 1;
    for (let i = 0; i < n; i++) {
      const q = (i + off) / n;
      if (q < 0.1 || q > 0.965) continue;
      const a = 1 - q, x = a * a * x0 + 2 * a * q * mx + q * q * x1, y = a * a * y0 + 2 * a * q * my + q * q * y1;
      const r = s * (0.3 - 0.12 * q);
      c.globalAlpha = Math.min(1, (q - 0.1) * 6) * 0.95;
      c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(x, y, r + s * 0.09, 0, TAU); c.fill();
      c.fillStyle = locked ? '#ffcf1a' : '#fff'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }

  // A thumb aiming in a round. Where it came down: a thin ring. Where it is now: a ring that rides with it, wide enough
  // to show round the thumb. Between them a streak that fattens toward the thumb. And out ahead of the thumb, clear of
  // it, arrowheads marching the way the cap will go (push) or, pulling back, the other way from the landing ring.
  thumbStroke(c, { x0, y0, x1, y1, s = 12, r = 40, ok = true, push = true, t = 0 }) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), ux = len > 1 ? dx / len : 0, uy = len > 1 ? dy / len : -1;
    const ink = ok ? '255,243,214' : '255,120,100';
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const ring = (x, y, rad, w, a) => {
      c.strokeStyle = `rgba(12,8,5,${0.55 * a})`; c.lineWidth = w + 0.3 * s; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.stroke();
      c.strokeStyle = `rgba(${ink},${a})`; c.lineWidth = w; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.stroke();
    };
    ring(x0, y0, r * 0.62, 0.16 * s, 0.5);
    if (len > 1) {
      // the streak: a wedge from a point at the landing place to the thumb's ring
      const nx = -uy, ny = ux, w = 0.5 * s;
      c.fillStyle = `rgba(${ink},.55)`; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 + nx * w, y1 + ny * w); c.lineTo(x1 - nx * w, y1 - ny * w); c.closePath(); c.fill();
    }
    ring(x1, y1, r, 0.3 * s, 0.9);
    if (len > 0.35 * r) {
      const sgn = push ? 1 : -1, bx = push ? x1 : x0, by = push ? y1 : y0, nx = -uy, ny = ux;
      for (let i = 0; i < 3; i++) {
        const q = (i + (t * 2.2) % 1) / 3, at = r + (0.9 + 3.6 * q) * s, w = (1.15 - 0.35 * q) * s;
        const px = bx + sgn * ux * at, py = by + sgn * uy * at;
        const head = () => { c.beginPath(); c.moveTo(px - sgn * ux * w * 0.8 + nx * w, py - sgn * uy * w * 0.8 + ny * w); c.lineTo(px, py); c.lineTo(px - sgn * ux * w * 0.8 - nx * w, py - sgn * uy * w * 0.8 - ny * w); c.stroke(); };
        c.globalAlpha = Math.sin(q * Math.PI) * 0.95;
        c.strokeStyle = 'rgba(12,8,5,.6)'; c.lineWidth = 0.62 * s; head();
        c.strokeStyle = `rgb(${ink})`; c.lineWidth = 0.36 * s; head();
      }
    }
    c.restore();
  }
  // Before the first throw of a round on a touch screen: a ring beating round the cap in your hand, and arrowheads
  // climbing from it toward the crosshair. It says where a thumb goes and which way to slide it.
  thumbHere(c, { x, y, x1, y1, s = 12, r = 40, t = 0 }) {
    const beat = 0.5 + 0.5 * Math.sin(t * 5.2), dx = x1 - x, dy = y1 - y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const rad = r * (0.92 + 0.12 * beat);
    c.strokeStyle = 'rgba(12,8,5,.5)'; c.lineWidth = 0.55 * s; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.stroke();
    c.strokeStyle = `rgba(255,243,214,${0.55 + 0.4 * beat})`; c.lineWidth = 0.28 * s; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.stroke();
    for (let i = 0; i < 3; i++) {
      const q = (i + (t * 1.4) % 1) / 3, at = r + (1 + 5 * q) * s, w = (1.25 - 0.35 * q) * s, px = x + ux * at, py = y + uy * at;
      const head = () => { c.beginPath(); c.moveTo(px - ux * w * 0.8 + nx * w, py - uy * w * 0.8 + ny * w); c.lineTo(px, py); c.lineTo(px - ux * w * 0.8 - nx * w, py - uy * w * 0.8 - ny * w); c.stroke(); };
      c.globalAlpha = Math.sin(q * Math.PI) * 0.95;
      c.strokeStyle = 'rgba(12,8,5,.6)'; c.lineWidth = 0.62 * s; head();
      c.strokeStyle = '#fff3d6'; c.lineWidth = 0.36 * s; head();
    }
    c.restore();
  }

  // The power gauge again, as a ring around the crosshair (for a finger: the eyes are on the target, the hand is over
  // the corner where the bar is). It starts lower left and runs clockwise over the top; the gap is at the bottom,
  // where the name of what you aim at is written.
  powerRing(c, { x, y, r, at = 0, z0 = 0.2, z1 = 0.5, s = 12, holding = false }) {
    const A0 = Math.PI * 0.75, SW = Math.PI * 1.5, ang = (q) => A0 + SW * clamp(q, 0, 1);
    const arc = (q0, q1, w, col) => { if (q1 <= q0) return; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, ang(q0), ang(q1)); c.stroke(); };
    const inZone = holding && at >= z0 && at <= z1;
    c.save(); c.lineCap = 'butt'; c.globalAlpha = holding ? 1 : 0.6;
    arc(0, 1, 1.05 * s, 'rgba(12,8,5,.72)');
    arc(z1, 1, 0.62 * s, 'rgba(232,36,44,.85)');
    if (inZone) arc(z0, z1, 1.25 * s, 'rgba(125,255,168,.45)');
    arc(z0, z1, 0.62 * s, inZone ? '#7dffa8' : '#2fc65a');
    if (holding) {
      arc(0, Math.min(at, z0), 0.24 * s, '#fff3d6');
      const a = ang(at), mx = x + Math.cos(a) * r, my = y + Math.sin(a) * r;
      c.fillStyle = '#fff'; c.strokeStyle = '#1b1b1b'; c.lineWidth = 0.16 * s;
      c.beginPath(); c.arc(mx, my, 0.62 * s, 0, TAU); c.fill(); c.stroke();
    }
    c.restore();
  }

  // The power gauge: a bar that fills as you hold the button. The green part is the power zone (your aim is at its
  // steadiest there); past it your arm tires. x, y: its bottom middle; h: its height; at: where you are (0-1 up the
  // bar); z0, z1: the zone; big: the slingshot's wider zone (it gets a tag saying so).
  gauge(c, { x, y, h, at = 0, z0 = 0.2, z1 = 0.5, s = 12, big = false, holding = false, label = '' }) {
    const w = 1.25 * s, top = y - h;
    // a dark plate behind it all, so it reads over anything in the room
    c.fillStyle = 'rgba(12,8,5,.55)'; c.beginPath(); c.roundRect(x - w / 2 - 1.5 * s, top - 0.8 * s, w + (label ? 9.6 : 6.4) * s, h + 1.6 * s, 0.7 * s); c.fill();
    c.fillStyle = 'rgba(12,8,5,.78)'; c.strokeStyle = '#fff3d6'; c.lineWidth = 0.14 * s;
    c.beginPath(); c.roundRect(x - w / 2, top, w, h, w * 0.35); c.fill(); c.stroke();
    // past the zone: your arm tires
    c.fillStyle = 'rgba(232,36,44,.7)'; c.beginPath(); c.roundRect(x - w / 2 + 0.2 * s, top + 0.2 * s, w - 0.4 * s, Math.max(0, h * (1 - z1) - 0.2 * s), [w * 0.25, w * 0.25, 0, 0]); c.fill();
    // the zone
    const inZone = holding && at >= z0 && at <= z1;
    c.fillStyle = inZone ? '#7dffa8' : '#2fc65a';
    c.fillRect(x - w / 2 + 0.2 * s, y - h * z1, w - 0.4 * s, h * (z1 - z0));
    if (inZone) { c.strokeStyle = 'rgba(125,255,168,.55)'; c.lineWidth = 0.5 * s; c.strokeRect(x - w / 2 - 0.1 * s, y - h * z1, w + 0.2 * s, h * (z1 - z0)); }
    // where you are
    const my = y - h * clamp(at, 0, 1);
    c.fillStyle = '#fff'; c.strokeStyle = '#1b1b1b'; c.lineWidth = 0.14 * s;
    c.beginPath(); c.moveTo(x - w / 2 - 0.9 * s, my - 0.55 * s); c.lineTo(x - w / 2 + 0.15 * s, my); c.lineTo(x - w / 2 - 0.9 * s, my + 0.55 * s); c.closePath(); c.fill(); c.stroke();
    c.fillRect(x - w / 2, my - 0.1 * s, w, 0.2 * s);
    // the words
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.font = `${(0.95 * s).toFixed(1)}px Impact, 'Arial Black', sans-serif`;
    const tx = x + w / 2 + 0.5 * s, ty = y - h * (z0 + z1) / 2;
    c.lineWidth = 0.3 * s; c.strokeStyle = 'rgba(0,0,0,.8)'; c.fillStyle = inZone ? '#7dffa8' : '#fff3d6';
    c.strokeText('POWER', tx, ty - 0.55 * s); c.fillText('POWER', tx, ty - 0.55 * s);
    c.strokeText('ZONE', tx, ty + 0.5 * s); c.fillText('ZONE', tx, ty + 0.5 * s);
    if (label) {
      c.font = `${(0.8 * s).toFixed(1)}px Impact, 'Arial Black', sans-serif`;
      const tw = c.measureText(label).width + 0.8 * s;
      c.fillStyle = big ? '#ffcf1a' : 'rgba(12,8,5,.7)'; c.strokeStyle = '#1b1b1b'; c.lineWidth = 0.12 * s;
      c.beginPath(); c.roundRect(tx - 0.2 * s, ty + 1.25 * s, tw, 1.25 * s, 0.3 * s); c.fill(); c.stroke();
      c.fillStyle = big ? '#1b1b1b' : '#cfc7b8'; c.fillText(label, tx + 0.2 * s, ty + 1.9 * s);
    }
  }
}
