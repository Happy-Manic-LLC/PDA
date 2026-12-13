// Moving targets in a shooting round: balloons, paper airplanes, parachute army men (and how the fly is drawn).
//
// Everything here is drawn in code on the flat layer over the room (js/fxlayer.js), so a face or a shape is changed
// by editing one small function below: drawFace (EXPRESSIONS) for the balloons' printed faces, drawPlane, drawFly. The
// balloons and the army men are pictures (assets/img/movers, packed by tools/import-movers.html from the art in
// targets/movers). What a balloon may say and
// which movers a round gets are in config/movers.json; what they pay and how fast they go are sliders (T.movers in
// js/tuning.js).
//
// Positions are in "frame heights": x runs 0 to the frame's width / height, y runs 0 (top) to 1 (bottom). The game
// (js/main.js) tells this file when a round starts and ends, where the crosshair is, where a cap is about to land
// (incoming), where it landed (hit) and where a rocket went off (blast); it gets back what was popped, and pays.
import { T } from './tuning.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2;

// ---------- the balloons ----------
// Pictures in five colours (targets/movers, packed by tools/import-movers.html into assets/img/movers/balloons.*): the
// balloon and its knot. The string and the face are drawn here. A trait is how a balloon behaves (the sad one sinks,
// the smug one dodges, the nervous one bolts when you aim at it, the sleeping one drifts slowly until a pop wakes the
// room); skin is its colour. say: the word that pops up with the points. points: which slider pays it.
export const TRAITS = {
  happy:   { skin: 'yellow', say: 'POP!', points: 'happy' },
  sad:     { skin: 'blue', say: 'YOU MONSTER', points: 'sad' },
  smug:    { skin: 'purple', say: 'NOT SO SMUG NOW', points: 'smug' },
  nervous: { skin: 'green', say: 'IT KNEW', points: 'nervous' },
  asleep:  { skin: 'red', say: 'RUDE AWAKENING', points: 'asleep' },
  saying:  { skin: null, say: 'POP!', points: 'saying' },          // (any colour)
  writer:  { skin: 'yellow', say: 'HEY!', points: 'saying' },
};
export const BALLOON_TRAITS = ['happy', 'sad', 'smug', 'nervous', 'asleep'];
export const MOVER_KINDS = ['balloon', 'plane', 'soldier'];
export const SKINS = ['red', 'blue', 'yellow', 'green', 'purple'];
// shreds: the rubber when it pops (the README's colours; the packed list carries them too). color: [light, mid, dark],
// only for drawing one in code if the pictures did not load.
const SKIN_LOOK = {
  red:    { shreds: '#993732', color: ['#d8736a', '#a63a31', '#6b1e19'] },
  blue:   { shreds: '#3f4f78', color: ['#8696c4', '#465a8e', '#263459'] },
  yellow: { shreds: '#b97a15', color: ['#f2c25a', '#d1931f', '#8f5d0c'] },
  green:  { shreds: '#475c33', color: ['#90a978', '#56703d', '#2f4220'] },
  purple: { shreds: '#714e65', color: ['#b394a8', '#80586f', '#4c3242'] },
};
const INK = '#151413';

// ---------- the faces: printed on the rubber in black ink ----------
// Deadpan: two solid upright ovals for eyes, set wide apart, and one short straight mouth, a little off level and a
// little off centre. No smile, nose, brows, outline or shine. Each balloon gets one of these at random. The face never
// shows anything; the only two things that change: a cap flies close and the eyes slide toward where it went, and stay
// there; and for a second after a near miss the mouth is the tiny round one. Units: the balloon's radius. To change a
// face, change its row.
export const EXPRESSIONS = {
  neutral:  { mouth: { x: 0.05, w: 0.3, slope: 0.12 } },
  tilted:   { mouth: { x: 0.04, w: 0.3, slope: -0.14 } },          // the mouth tilted the other way
  short:    { mouth: { x: 0.06, w: 0.15, slope: 0.1 } },
  smallEye: { mouth: { x: 0.04, w: 0.28, slope: 0.1 }, eyeR: 0.78 },  // the right eye a little smaller
  round:    { mouth: { o: true } },                                 // a tiny round mouth
};
export const EXPRESSION_NAMES = Object.keys(EXPRESSIONS);
const EYE = { x: 0.33, y: -0.15, rx: 0.075, ry: 0.138 }, MOUTH_Y = 0.27;
// a point on the face bent round the balloon: toward its edge things come closer together, and narrower
const bend = (x, y) => [Math.sin(x * 1.1) / 1.1, Math.sin(y * 1.05) / 1.05];
const narrow = (x) => Math.cos(x * 1.1);
// c: moved to the balloon's middle; u: its radius in pixels; look: where the eyes have slid (-1..1 each way); oh: > 0
// for the round mouth of a near miss
export function drawFace(c, u, expr, look = { x: 0, y: 0 }, oh = 0) {
  const E = EXPRESSIONS[expr] || EXPRESSIONS.neutral;
  c.fillStyle = INK; c.strokeStyle = INK;
  for (const sx of [-1, 1]) {
    const k = sx > 0 && E.eyeR ? E.eyeR : 1, [x, y] = bend(sx * EYE.x + look.x * 0.075, EYE.y + look.y * 0.06);
    c.beginPath(); c.ellipse(x * u, y * u, EYE.rx * k * narrow(sx * EYE.x) * u, EYE.ry * k * u, 0, 0, TAU); c.fill();
  }
  const M = oh > 0 ? { o: true } : E.mouth;
  if (M.o) {
    const [x, y] = bend(0.03, MOUTH_Y + 0.02);
    c.lineWidth = 0.034 * u; c.beginPath(); c.ellipse(x * u, y * u, 0.042 * u, 0.05 * u, 0, 0, TAU); c.stroke();
    return;
  }
  c.lineWidth = 0.052 * u; c.lineCap = 'butt'; c.beginPath();
  for (let i = 0; i <= 6; i++) { const f = i / 6 - 0.5, [x, y] = bend(M.x + f * M.w, MOUTH_Y + f * M.w * M.slope); c[i ? 'lineTo' : 'moveTo'](x * u, y * u); }
  c.stroke();
}
// worn print: a tile of specks and scuffs that rubs some of the ink away
let WEAR = null;
function wearTile() {
  if (WEAR) return WEAR;
  const n = 96, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const x = cv.getContext('2d');
  for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(0,0,0,${rand(0.25, 0.9).toFixed(2)})`; x.beginPath(); x.arc(rand(0, n), rand(0, n), rand(0.4, 1.5), 0, TAU); x.fill(); }
  for (let i = 0; i < 7; i++) { x.strokeStyle = `rgba(0,0,0,${rand(0.3, 0.7).toFixed(2)})`; x.lineWidth = rand(0.5, 1.2); const p = rand(0, n), q = rand(0, n); x.beginPath(); x.moveTo(p, q); x.lineTo(p + rand(-14, 14), q + rand(-4, 4)); x.stroke(); }
  return (WEAR = cv);
}

// ---------- the fly (the game moves it; this only draws it) ----------
// x, y in pixels; s = the size of one "em" of the HUD in pixels; t = seconds.
export function drawFly(c, x, y, angle, s, t, dead = false) {
  const u = s * 0.9;
  c.save(); c.translate(x, y); c.rotate(angle || 0);
  if (dead) {
    // flat on the wall: a smear, the body squashed, legs every way, crosses for eyes
    c.fillStyle = 'rgba(150,170,40,.75)'; c.beginPath(); c.ellipse(0.1 * u, 0.1 * u, 1.05 * u, 0.8 * u, 0.4, 0, TAU); c.fill();
    c.strokeStyle = '#14110d'; c.lineWidth = 0.09 * u; c.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 0.95 * u, Math.sin(a) * 0.95 * u); c.stroke(); }
    c.fillStyle = '#14110d'; c.beginPath(); c.ellipse(0, 0, 0.5 * u, 0.62 * u, 0, 0, TAU); c.fill();
    c.strokeStyle = '#e9dcbb'; c.lineWidth = 0.07 * u;
    for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 0.24 * u - 0.1 * u, -0.5 * u); c.lineTo(sx * 0.24 * u + 0.1 * u, -0.3 * u); c.moveTo(sx * 0.24 * u + 0.1 * u, -0.5 * u); c.lineTo(sx * 0.24 * u - 0.1 * u, -0.3 * u); c.stroke(); }
    c.restore(); return;
  }
  // a soft shadow so it reads against anything
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0.25 * u, 0.45 * u, 0.6 * u, 0.4 * u, 0, 0, TAU); c.fill();
  // six legs, twitching
  c.strokeStyle = '#14110d'; c.lineWidth = 0.07 * u; c.lineCap = 'round';
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const yy = (-0.15 + i * 0.25) * u, tw = Math.sin(t * 30 + i * 2 + sx) * 0.05 * u;
    c.beginPath(); c.moveTo(sx * 0.2 * u, yy); c.lineTo(sx * 0.55 * u, yy + (i - 1) * 0.12 * u + tw); c.lineTo(sx * 0.72 * u, yy + (i - 1) * 0.3 * u + 0.12 * u + tw); c.stroke();
  }
  // the wings: a blur of two positions
  const flap = Math.sin(t * 150);
  for (const sx of [-1, 1]) for (const k of [0.25, 0.6]) {
    c.save(); c.translate(sx * 0.16 * u, -0.05 * u); c.rotate(sx * (0.95 + flap * k));
    c.fillStyle = 'rgba(225,240,255,.42)'; c.strokeStyle = 'rgba(30,30,40,.45)'; c.lineWidth = 0.035 * u;
    c.beginPath(); c.ellipse(0, 0.52 * u, 0.24 * u, 0.56 * u, 0, 0, TAU); c.fill(); c.stroke();
    c.restore();
  }
  // abdomen with bands, thorax, head, the big red eyes
  c.fillStyle = '#1c1814'; c.beginPath(); c.ellipse(0, 0.36 * u, 0.3 * u, 0.44 * u, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(120,130,60,.8)'; c.lineWidth = 0.05 * u;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-0.24 * u, (0.26 + i * 0.16) * u); c.lineTo(0.24 * u, (0.26 + i * 0.16) * u); c.stroke(); }
  c.fillStyle = '#2a251f'; c.beginPath(); c.ellipse(0, -0.12 * u, 0.3 * u, 0.28 * u, 0, 0, TAU); c.fill();
  c.fillStyle = '#14110d'; c.beginPath(); c.ellipse(0, -0.46 * u, 0.22 * u, 0.17 * u, 0, 0, TAU); c.fill();
  c.fillStyle = '#b3241c';
  for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * 0.15 * u, -0.48 * u, 0.11 * u, 0.13 * u, sx * 0.3, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.55)';
  for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 0.18 * u, -0.53 * u, 0.035 * u, 0, TAU); c.fill(); }
  c.restore();
}

// ---------- the paper airplane ----------
// At the origin, nose to the right; L = its length in pixels. A catalogue page: cream paper, a price burst, colour blocks.
function drawPlane(c, L, p) {
  const bank = Math.sin(p.t * 3 + p.seed) * 0.12;
  c.lineJoin = 'round';
  // the far wing, darker
  c.fillStyle = '#cfc3a4'; c.beginPath(); c.moveTo(0.5 * L, 0); c.lineTo(-0.5 * L, (-0.3 + bank) * L); c.lineTo(-0.36 * L, 0); c.closePath(); c.fill();
  // the near wing, with the page's print on it
  c.save();
  c.beginPath(); c.moveTo(0.5 * L, 0); c.lineTo(-0.5 * L, (0.24 + bank) * L); c.lineTo(-0.34 * L, 0); c.closePath();
  c.fillStyle = '#f4ecd6'; c.fill(); c.clip();
  c.fillStyle = '#ee4b35'; c.fillRect(-0.5 * L, 0.03 * L, 0.5 * L, 0.05 * L);
  c.fillStyle = '#2f5c9c'; c.fillRect(-0.44 * L, 0.11 * L, 0.2 * L, 0.1 * L);
  c.fillStyle = '#f7c21b'; c.beginPath(); c.arc(-0.12 * L, 0.1 * L, 0.05 * L, 0, TAU); c.fill();
  c.restore();
  // the keel underneath, and the fold
  c.fillStyle = '#e3d8bd'; c.beginPath(); c.moveTo(0.5 * L, 0); c.lineTo(-0.34 * L, 0); c.lineTo(-0.3 * L, 0.13 * L); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,40,20,.55)'; c.lineWidth = Math.max(1, 0.012 * L);
  c.beginPath(); c.moveTo(0.5 * L, 0); c.lineTo(-0.5 * L, (-0.3 + bank) * L); c.lineTo(-0.36 * L, 0); c.lineTo(-0.5 * L, (0.24 + bank) * L); c.closePath(); c.moveTo(0.5 * L, 0); c.lineTo(-0.36 * L, 0); c.stroke();
}
// hit: a ball of crumpled page
function drawCrumple(c, L, p) {
  c.fillStyle = '#efe6cf'; c.strokeStyle = 'rgba(60,40,20,.6)'; c.lineWidth = Math.max(1, 0.012 * L);
  c.beginPath();
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = (0.2 + 0.07 * Math.sin(i * 2.7 + p.seed)) * L; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-0.12 * L, -0.08 * L); c.lineTo(0.02 * L, 0.03 * L); c.lineTo(0.13 * L, -0.06 * L); c.moveTo(0.02 * L, 0.03 * L); c.lineTo(-0.03 * L, 0.15 * L); c.stroke();
  c.fillStyle = '#ee4b35'; c.fillRect(-0.1 * L, 0.02 * L, 0.09 * L, 0.03 * L);
  c.fillStyle = '#f7c21b'; c.beginPath(); c.arc(0.07 * L, 0.06 * L, 0.03 * L, 0, TAU); c.fill();
}

// ---------- the parachute army men ----------
// Pictures: tools/import-movers.html packs the art in the project's targets/movers folder into one picture and a list
// (assets/img/movers). For each of the five ranks there is a canopy and a body. The two were painted on one canvas, so
// drawn from the same point they make the whole soldier: that point is the top of the canopy, where he swings from.
// The list gives each piece's place from that point, in units of the whole soldier's height.
export const RANKS = ['private', 'corporal', 'sergeant', 'lieutenant', 'captain'];     // lowest to highest
const piece = (c, img, p, U) => c.drawImage(img, p.x, p.y, p.w, p.h, p.at[0] * U, p.at[1] * U, p.at[2] * U, p.at[3] * U);
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, k) => a + (b - a) * k;

// ---------- the movers ----------
export class Movers {
  // sound: the game's sounds (js/audio.js). fx: the flat layer (for confetti).
  constructor({ sound = null, fx = null } = {}) {
    this.sound = sound; this.fx = fx;
    this.cfg = { sayings: [], writer: { text: 'I CAN FLOAT NOW.', fromAct: 3, chance: 0.12 }, hides: [], waves: [] };
    this.list = []; this.scraps = []; this.queue = [];
    this.on = false; this.t = 0; this.A = 16 / 9; this.H = 600;
    this.stats = this._stats();
    this.art = null;          // the army men's pictures (loadArt)
  }
  _stats() { return { balloons: 0, planes: 0, soldiers: 0, escaped: 0, came: 0, sad: 0, landed: 0, seen: { balloon: 0, plane: 0, soldier: 0 } }; }
  // config/movers.json
  load(data = {}) {
    const d = this.cfg;
    if (Array.isArray(data.sayings)) d.sayings = data.sayings.filter((s) => typeof s === 'string' && s.trim());
    if (data.writer) d.writer = { ...d.writer, ...data.writer };
    if (Array.isArray(data.hides)) d.hides = data.hides.filter((h) => h && h.u != null && h.v != null);
    if (Array.isArray(data.waves)) d.waves = data.waves.filter((w) => w && Array.isArray(w.movers));
    return d.waves.length;
  }

  // A round begins. n: which round this is for the player (1, 2, 3...), act: the cap writer's act,
  // spots: [{ x, y }] tops of furniture a balloon can rise from behind (frame heights), lite: a phone.
  start({ n = 1, act = 1, spots = [], lite = false } = {}) {
    this.stop();
    const M = T.movers;
    this.on = !!M.enabled; this.t = 0; this.n = n; this.act = act; this.spots = spots; this.lite = lite;
    this.stats = this._stats();
    if (!this.on) return;
    // one or two waves, from the recipes this round is old enough for; later rounds lean to the later recipes
    const ok = this.cfg.waves.filter((w) => n >= (w.from || 1));
    const count = Math.min(Math.round(M.maxWaves), n < (M.secondWaveFrom || 3) ? 1 : Math.random() < clamp(0.35 + 0.05 * n, 0, 0.8) ? 2 : 1);
    let at = M.firstWave + rand(0, 1.5);
    for (let i = 0; i < count && ok.length; i++) {
      const w = (x) => (x.weight ?? 1) * (1 + 0.15 * (x.from || 1));
      let r = Math.random() * ok.reduce((s, x) => s + w(x), 0), rec = ok[ok.length - 1];
      for (const x of ok) { r -= w(x); if (r <= 0) { rec = x; break; } }
      this.queue.push({ at, movers: rec.movers });
      at += M.waveGap + rand(0, 2);
    }
  }
  // the round is over (the card is up): what is left drifts off. Returns the round's numbers.
  end() {
    if (this.ending) return { ...this.stats };
    const left = this.list.filter((m) => m.kind === 'balloon' && !m.dead && !m.gone).length;      // (not popped = got away)
    this.stats.escaped += left;
    for (const m of this.list) if (m.kind === 'balloon' && !m.dead) m.out = true;
    this.queue = [];
    this.ending = true;
    return { ...this.stats };
  }
  // everything away at once (the view has gone back to the desk)
  stop() { this.list = []; this.scraps = []; this.queue = []; this._later = []; this._writerUp = false; this._heard = {}; this.on = false; this.ending = false; }
  get busy() { return this.list.length > 0 || this.scraps.length > 0; }
  get balloonsUp() { return this.list.filter((m) => m.kind === 'balloon' && !m.dead && !m.out).length; }

  // ---------- making them ----------
  // kind: balloon, plane or soldier. trait: a balloon's (happy, sad, smug, nervous, asleep, saying or writer) or an
  // army man's rank (private, corporal, sergeant, lieutenant, captain; left out, one is drawn by how often each comes).
  spawn(kind, trait = null, o = {}) {
    const M = T.movers, A = this.A, size = M.size * (this.lite ? T.touch?.moverSize || 1 : 1);      // (bigger on a phone)
    let m = null;
    if (kind === 'balloon') {
      trait ||= 'happy';
      const tr = TRAITS[trait] || TRAITS.happy;
      const text = trait === 'saying' ? (o.text || pick(this.cfg.sayings.length ? this.cfg.sayings : ['POP ME'])) : trait === 'writer' ? this.cfg.writer.text : '';
      // o.color, o.expr: a colour and a face of your own (the Debug buttons); else the trait's colour and a face at random
      const skin = SKINS.includes(o.color) ? o.color : tr.skin || pick(SKINS);
      const expr = EXPRESSIONS[o.expr] ? o.expr : pick(EXPRESSION_NAMES);
      // (one with words is bigger, on a phone more so)
      m = { kind, trait, text, skin, expr, color: SKIN_LOOK[skin].color, r: 0.05 * size * (text ? (this.lite ? 1.6 : 1.3) : 1), t: 0, life: M.life * rand(0.85, 1.2), seed: rand(0, 100),
        vx: 0, vy: 0, wx: 0, wy: 0, wT: 0, shock: 0, scared: 0, dodged: false, awake: trait !== 'asleep', kick: 0, tail: null, clipY: null,
        look: { x: 0, y: 0 }, lookAt: null, oh: 0 };
      // in from the left or the right, or up from behind the furniture
      const spot = this.spots.length && Math.random() < 0.45 ? pick(this.spots) : null;
      if (o.x != null) { m.x = o.x; m.y = o.y; }
      else if (spot) { m.x = clamp(spot.x + rand(-0.03, 0.03), 0.08, A - 0.08); m.y = spot.y + m.r * 1.3; m.clipY = spot.y; m.vy = -0.16; m.rising = true; }
      else { const left = Math.random() < 0.5; m.x = left ? -m.r * 1.5 : A + m.r * 1.5; m.y = rand(0.14, 0.42); m.vx = (left ? 1 : -1) * 0.16; }
    } else if (kind === 'plane') {
      const left = o.left ?? Math.random() < 0.5;
      m = { kind, r: 0.055 * size, L: 0.13 * size, t: 0, seed: rand(0, 100), x: left ? -0.08 : A + 0.08, y: rand(0.14, 0.4), dir: left ? 0 : Math.PI, th: left ? 0 : Math.PI,
        v: 0.5 * M.speed * rand(0.9, 1.15), loopAt: Math.random() < 0.7 ? rand(0.25, 0.6) * A : -1, loop: 0, loopDir: Math.random() < 0.5 ? 1 : -1, state: 'fly' };
    } else if (kind === 'soldier') {
      if (!this.art) return null;                    // (the pictures did not load)
      const rank = RANKS.includes(trait) ? trait : this._rank(o.ranks), R = M.ranks?.[rank] || {};
      // U: his whole height, canopy and all. A higher rank is a little smaller and comes down faster.
      const U = (M.soldierSize || 0.2) * size * (R.size || 1) * (this.art.ranks[rank]?.tall || 1);
      m = { kind, rank, name: rank.toUpperCase(), U, r: U * 0.33, t: 0, seed: rand(0, 100), x0: o.x ?? rand(0.12, 0.88) * A, px: 0, py: -U * 1.05,
        vy: 0.085 * M.speed * (R.speed || 1) * rand(0.9, 1.1), amp: rand(0.16, 0.26), sway: 0, state: 'fall', x: 0, y: 0 };
      m.px = m.x0; this._soldierMid(m);
    }
    if (m) {
      this.list.push(m); this.stats.came++; this.stats.seen[kind]++;
      // the first balloon of a round is heard being blown up; the first army man comes with a call
      const first = kind === 'balloon' ? 'balloonUp' : kind === 'soldier' ? 'soldierCall' : '';
      if (first && !(this._heard ||= {})[first]) { this._heard[first] = true; this.sound?.play?.(first, { pan: clamp((m.x ?? m.x0) / this.A * 2 - 1, -1, 1) * 0.6 }); }
    }
    return m;
  }
  _wave(w) {
    const max = this.lite ? T.movers.maxBalloonsPhone : T.movers.maxBalloons;
    let delay = 0;
    for (const g of w.movers) {
      const n = Math.max(1, Math.round(g.count || 1));
      for (let i = 0; i < n; i++) {
        let trait = null;
        if (g.kind === 'balloon') {
          if (this.balloonsUp + this._pending('balloon') >= max) break;
          trait = pick(Array.isArray(g.traits) && g.traits.length ? g.traits : ['happy']);
          // now and then, from act 3: the cap writer has got into the balloons
          const wr = this.cfg.writer;
          if (this.act >= (wr.fromAct || 3) && !this._writerUp && Math.random() < (wr.chance ?? 0.12)) { trait = 'writer'; this._writerUp = true; }
        }
        if (g.kind === 'soldier' && Array.isArray(g.ranks) && g.ranks.length) trait = pick(g.ranks);
        this._later.push({ at: this.t + delay, kind: g.kind, trait });
        delay += g.kind === 'plane' ? rand(1.1, 1.8) : g.kind === 'soldier' ? rand(0.5, 1.1) : rand(0.25, 0.7);
      }
    }
  }
  _pending(kind) { return this._later.filter((x) => x.kind === kind).length; }
  _later = [];
  _writerUp = false;

  // ---------- every frame ----------
  // A: the frame's width / height. H: its height in pixels. aim: the crosshair { x, y } in frame heights, or null.
  // play: the round is being played (false while it zooms in, and once the card is up).
  update(dt, { A = this.A, H = this.H, aim = null, play = true, deskY = T.movers.deskV } = {}) {
    this.A = A; this.H = H; this.deskY = deskY;
    if (!this.on && !this.busy) return;
    if (play) this.t += dt;
    const M = T.movers, speed = M.speed;
    if (play && !this.ending) {
      while (this.queue.length && this.t >= this.queue[0].at) this._wave(this.queue.shift());
      this._later = this._later.filter((x) => { if (this.t < x.at) return true; this.spawn(x.kind, x.trait); return false; });
    } else if (this.ending) this._later = [];
    for (const m of this.list) {
      m.t += dt;
      if (m.kind === 'balloon') this._balloon(m, dt, aim, speed);
      else if (m.kind === 'plane') this._plane(m, dt);
      else this._soldier(m, dt);
    }
    this.list = this.list.filter((m) => !m.gone);
    for (const s of this.scraps) {
      s.t += dt;
      if (!s.rest) {
        s.vy += 1.6 * dt; if (s.kind === 'string') s.vy = Math.min(s.vy, 0.42);       // (a thread drifts down)
        s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.spin * dt; s.vx *= 1 - 1.5 * dt;
        if (s.y >= s.floor) { s.y = s.floor; s.rest = true; s.t = 0; }
      }
    }
    if (this.scraps.length > 48) this.scraps.splice(0, this.scraps.length - 48);
    this.scraps = this.scraps.filter((s) => !(s.rest && s.t > 6) && !(this.ending && s.rest && s.t > 1.5));
  }
  _balloon(b, dt, aim, speed) {
    const A = this.A;
    if (b.popAt != null) { b.shock = 1; if (this.t >= b.popAt || this.ending) this._pop(b); return; }      // (a rocket's chain: it knows it is next)
    b.shock = Math.max(0, b.shock - dt); b.kick = Math.max(0, b.kick - dt); b.oh = Math.max(0, b.oh - dt);
    // the eyes slide toward where a cap went, and stay there
    if (b.lookAt) {
      const dx = b.lookAt.x - b.x, dy = b.lookAt.y - b.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 3.5);
      b.look.x += (dx / d - b.look.x) * k; b.look.y += (dy / d - b.look.y) * k;
    }
    if (b.rising && b.y < b.clipY - b.r * 1.6) { b.rising = false; b.clipY = null; }
    if (b.t > b.life) b.out = true;
    // the crosshair on a nervous one
    b.scared += ((b.trait === 'nervous' && aim && Math.hypot(aim.x - b.x, aim.y - b.y) < b.r * 2.6 ? 1 : 0) - b.scared) * Math.min(1, dt * 6);
    let tx = 0, ty = 0, sp = 0.06 * speed;
    if (b.out) { tx = 0; ty = -0.3; sp = 1; }
    else if (b.rising) { ty = -0.16; sp = 1; }
    else {
      b.wT -= dt;
      const inside = b.x > 0.1 && b.x < A - 0.1;
      if (b.wT <= 0 || !inside) {
        // a new place to drift toward, somewhere in the upper room
        const gx = rand(0.14, A - 0.14), gy = b.trait === 'sad' ? b.y + 0.2 : rand(0.1, 0.5);
        const d = Math.hypot(gx - b.x, gy - b.y) || 1;
        b.wx = (gx - b.x) / d; b.wy = (gy - b.y) / d; b.wT = rand(1.6, 3.4);
      }
      tx = b.wx; ty = b.wy;
      if (b.trait === 'sad') { ty = b.y < this.deskY - 0.2 ? 0.55 : 0; tx *= 0.5; }        // it sinks, down to just over the desk
      if (b.trait === 'asleep' && !b.awake) sp *= 0.45;
      if (b.trait === 'nervous') sp *= 1 + 2.4 * b.scared;
      // keep to the room: off the edges, above the desk
      if (b.y < 0.09) ty = Math.max(ty, 0.6); if (b.y > this.deskY - 0.14) ty = Math.min(ty, -0.4);
      // and off each other
      for (const o of this.list) if (o !== b && o.kind === 'balloon' && !o.dead) {
        const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy), min = (b.r + o.r) * 0.95;
        if (d < min && d > 0.001) { tx += dx / d * 1.5 * (1 - d / min); ty += dy / d * 1.5 * (1 - d / min); }
      }
    }
    const ease = 1 - Math.exp(-dt * (b.kick > 0 ? 0.6 : 2.2));
    b.vx += (tx * sp - b.vx) * ease; b.vy += (ty * sp - b.vy) * ease;
    if (b.scared > 0.3) { b.vx += rand(-1, 1) * 0.5 * dt; b.vy += rand(-1, 1) * 0.5 * dt; }
    b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(b.t * 1.9 + b.seed) * 0.006 * dt * 8;       // the bob
    // the string: its end follows late
    const ex = b.x - b.vx * 0.35, ey = b.y + b.r * 1.15 + 0.13;
    b.tail ||= { x: ex, y: ey };
    b.tail.x += (ex - b.tail.x) * Math.min(1, dt * 4); b.tail.y += (ey - b.tail.y) * Math.min(1, dt * 6);
    if (b.y < -0.2 || b.x < -0.3 || b.x > A + 0.3) { b.gone = true; if (!this.ending) this.stats.escaped++; }
  }
  _plane(p, dt) {
    const A = this.A;
    if (p.state === 'fly') {
      // gliding: a slow weave, and once on the way across, a loop
      if (p.loopAt > 0 && p.loop === 0 && (p.dir === 0 ? p.x > p.loopAt : p.x < A - p.loopAt)) p.loop = 0.0001;
      if (p.loop > 0 && p.loop < 1) { p.loop = Math.min(1, p.loop + dt / 1.05); p.th = p.dir + p.loopDir * p.loop * TAU * (p.dir === 0 ? -1 : 1); }
      else p.th = p.dir + Math.sin(p.t * 2.3 + p.seed) * 0.38;
      p.x += Math.cos(p.th) * p.v * dt; p.y += Math.sin(p.th) * p.v * dt;
      p.y = clamp(p.y, 0.06, this.deskY - 0.2);
      if (this.ending) p.v *= 1 + dt;
      if (p.x < -0.15 || p.x > A + 0.15) p.gone = true;
    } else {
      // crumpled: it spirals down to the floor and lies there
      if (!p.rest) {
        p.vy = Math.min(0.5, (p.vy || 0) + 0.7 * dt);
        p.x += Math.cos(p.t * 9) * 0.1 * dt + (p.vx || 0) * dt; p.y += p.vy * dt; p.th += 7 * dt;
        if (p.y >= this.deskY - 0.03) { p.y = this.deskY - 0.03; p.rest = true; p.t = 0; this.sound?.tap?.(0.9); }
      } else if (p.t > 2.5) p.gone = true;
    }
  }
  // An army man. In the air (fall) the whole of him swings from the top of the canopy as he drifts down. Hit, the two
  // pieces part: the canopy (can) folds and flutters down slowly, the body (bod) drops, clatters on the desk and
  // bounces. One nobody hits never lands on the desk: he sinks behind its far edge, to the floor of the room, and is
  // gone (he got down: stats.landed).
  _soldier(s, dt) {
    const A = this.art?.ranks[s.rank];
    if (!A) { s.gone = true; return; }
    if (s.state === 'fall') {
      s.py += s.vy * dt * (this.ending ? 3 : 1);
      const ph = s.t * 1.9 + s.seed;
      s.sway = Math.sin(ph) * s.amp;
      s.px = s.x0 + Math.sin(ph * 0.55 + 1) * 0.035;
      if (s.py >= this.deskY) { s.gone = true; this.stats.landed++; }      // (the top of his canopy has gone behind the desk)
      this._soldierMid(s);
    } else if (s.state === 'hit') {
      const b = s.bod, c = s.can, floor = this.deskY - 0.12 * s.U;
      if (!b.rest) {
        b.vy += 2.6 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt;
        if (b.y >= floor && b.vy > 0) {
          b.y = floor;
          if (b.n++) this.sound?.plastic?.(0.5, 2); else this.sound?.plastic?.();
          if (b.vy > 0.3 && b.n <= 2) { b.vy *= -0.38; b.vx *= 0.6; b.spin = b.spin * 0.45 + rand(-2, 2); }
          else { b.rest = true; b.t = 0; b.lie = Math.round((b.a - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2; }     // on his side
        }
      } else { b.t += dt; b.a += (b.lie - b.a) * Math.min(1, dt * 14); }
      c.t += dt;
      c.y = Math.min(this.deskY - 0.05 * s.U, c.y + 0.075 * dt); c.x += Math.sin(c.t * 3.6 + s.seed) * 0.06 * dt;
      if (b.rest && b.t > 3 && c.t > 4) s.gone = true;
    }
  }
  // where on the frame a point of him is, given from the top of the canopy in units of his height (he may be swinging)
  _soldierAt(s, lx, ly) {
    const ca = Math.cos(s.sway), sa = Math.sin(s.sway);
    return [s.px + (lx * ca - ly * sa) * s.U, s.py + (lx * sa + ly * ca) * s.U];
  }
  _soldierMid(s) { [s.x, s.y] = this._soldierAt(s, 0, 0.5); }
  // does (x, y) touch him? The dome of the canopy counts as much as the man; the cords between them do not.
  _soldierHit(s, x, y, reach) {
    const A = this.art?.ranks[s.rank];
    if (!A) return false;
    const [cx, cy] = this._soldierAt(s, A.canopy.mid[0], A.canopy.at[3] * 0.36);
    if (Math.hypot(cx - x, cy - y) < 0.25 * s.U + reach) return true;
    const b = A.body, [x0, y0] = this._soldierAt(s, b.mid[0], b.at[1] + 0.1), [x1, y1] = this._soldierAt(s, b.mid[0], b.at[1] + b.at[3] - 0.08);
    const dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(x0 + dx * t - x, y0 + dy * t - y) < 0.13 * s.U + reach;
  }
  // which rank drops in: from the list a wave gives (one named twice is twice as likely), else by how often each comes
  _rank(list) {
    const R = T.movers.ranks || {};
    if (Array.isArray(list) && list.some((r) => RANKS.includes(r))) return pick(list.filter((r) => RANKS.includes(r)));
    const w = (r) => Math.max(0, R[r]?.often ?? 1);
    let x = Math.random() * RANKS.reduce((t, r) => t + w(r), 0);
    for (const r of RANKS) { x -= w(r); if (x <= 0) return r; }
    return RANKS[0];
  }
  // the pictures (assets/img/movers, made by tools/import-movers.html). Without them no army men drop in.
  async loadArt(base = 'assets/img/movers') {
    try {
      const r = await fetch(`${base}/soldiers.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json(), img = new Image();
      img.src = `${base}/${j.file}`; await img.decode();
      this.art = { img, ranks: j.ranks || {} };
    } catch (e) { console.warn("The army men's pictures did not load (assets/img/movers): none will drop in.", e); this.art = null; }
    // the balloons (without them they are drawn in code)
    try {
      const r = await fetch(`${base}/balloons.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json(), img = new Image();
      img.src = `${base}/${j.file}`; await img.decode();
      this.balloons = { img, colors: j.colors || {} };
    } catch (e) { console.warn("The balloons' pictures did not load (assets/img/movers): they are drawn in code.", e); this.balloons = null; }
    return !!this.art;
  }

  // ---------- being shot at ----------
  // a cap has been thrown and will land at (x, y) in `dur` seconds: the smug one steps aside, once
  incoming(x, y, dur = 0.4) {
    const dodgers = [];
    for (const b of this.list) if (b.kind === 'balloon' && !b.dead && !b.out && Math.hypot(b.x - x, b.y - y) < 0.5) b.lookAt = { x, y };
    for (const b of this.list) {
      if (b.kind !== 'balloon' || b.trait !== 'smug' || b.dodged || b.dead || b.out) continue;
      if (Math.hypot(b.x - x, b.y - y) > b.r + 0.035) continue;
      b.dodged = true;
      const side = b.x > x ? 1 : -1, d = b.r * 2.6 / Math.max(0.15, dur);
      b.vx = side * d; b.vy = -0.4 * d * Math.sign(b.y - 0.2 || 1); b.kick = dur + 0.25; b.wT = 0;
      dodgers.push(b);
      this.sound?.play?.('balloonDodge', { pan: clamp(b.x / this.A * 2 - 1, -1, 1) });
    }
    return dodgers;
  }
  // what is under the crosshair: a label for it, or ''
  under(x, y) {
    const m = this._at(x, y, 0.015)[0];
    if (!m) return '';
    return m.kind === 'balloon' ? (m.trait === 'saying' || m.trait === 'writer' ? 'A BALLOON' : `THE ${m.trait.toUpperCase()} BALLOON`) : m.kind === 'plane' ? 'PAPER AIRPLANE' : m.name;
  }
  _hittable(m) {
    if (m.dead || m.gone) return false;
    if (m.kind === 'balloon') return m.popAt == null && !(m.rising && m.y > m.clipY - m.r * 0.2);
    if (m.kind === 'plane') return m.state === 'fly';
    return m.state === 'fall';
  }
  _at(x, y, reach) {
    return this.list.filter((m) => {
      if (!this._hittable(m)) return false;
      if (m.kind === 'soldier') return y < this.deskY && this._soldierHit(m, x, y, reach);      // (not the part of him behind the desk)
      return Math.hypot(m.x - x, m.y - y) < m.r + reach;
    });
  }
  // a cap landed at (x, y): everything it touched. Returns [{ kind, trait, say, points, x, y }], empty for a miss.
  // (an army man's also has rank, and name: the rank in capitals, for the popup)
  hit(x, y, reach = 0.02) {
    const got = this._at(x, y, reach);
    // one cap pops every balloon it touches, but only one plane or soldier
    const balloons = got.filter((m) => m.kind === 'balloon');
    const pops = !got.length ? [] : balloons.length ? balloons : [got[0]];
    // a balloon it only just missed: the round mouth, for a second
    for (const b of this.list) if (b.kind === 'balloon' && !pops.includes(b) && this._hittable(b) && Math.hypot(b.x - x, b.y - y) < b.r + 0.09) b.oh = 1;
    return pops.map((m) => this._down(m, 0));
  }
  // a rocket went off at (x, y) with this reach: everything in it goes, the balloons one after another
  blast(x, y, reach) {
    return this.list.filter((m) => this._hittable(m) && Math.hypot(m.x - x, m.y - y) < reach + m.r)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
      .map((m, i) => this._down(m, 0.12 + i * 0.13));
  }
  _down(m, delay) {
    const P = T.movers;
    const res = { kind: m.kind, trait: m.trait || '', x: m.x, y: m.y, delay, say: '', points: 0 };
    if (m.kind === 'balloon') {
      const tr = TRAITS[m.trait] || TRAITS.happy;
      res.say = tr.say; res.points = P[tr.points] ?? 60;
      this.stats.balloons++; if (m.trait === 'sad') this.stats.sad++;
      if (delay > 0) { m.popAt = this.t + delay; m.shock = 1; } else this._pop(m);
    } else if (m.kind === 'plane') {
      res.say = 'CRUMPLED!'; res.points = P.plane; this.stats.planes++;
      m.state = 'hit'; m.t = 0; m.vx = Math.cos(m.th) * m.v * 0.25; this.sound?.crumple?.();
    } else {
      const A = this.art?.ranks[m.rank];
      res.say = 'MAN DOWN!'; res.rank = m.rank; res.name = m.name; res.points = P.ranks?.[m.rank]?.points ?? 100; this.stats.soldiers++;
      // the canopy and the body part, each from where it was
      const [cx, cy] = this._soldierAt(m, A.canopy.mid[0], A.canopy.mid[1]), [bx, by] = this._soldierAt(m, A.body.mid[0], A.body.mid[1]);
      m.can = { x: cx, y: cy, a: m.sway, t: 0 };
      m.bod = { x: bx, y: by, vx: rand(-0.12, 0.12), vy: 0.05, a: m.sway, spin: (Math.random() < 0.5 ? -1 : 1) * rand(3, 6), n: 0, rest: false, t: 0 };
      m.state = 'hit'; this.sound?.crumple?.(0.6);
      const pan = clamp(m.x / this.A * 2 - 1, -1, 1);
      this.sound?.play?.('soldierHit', { pan, delay: 0.03 });
      if (m.rank === 'lieutenant' || m.rank === 'captain') this.sound?.play?.('soldierRank', { pan, delay: 0.35 });
    }
    return res;
  }
  _pop(b) {
    if (b.dead) return;
    b.dead = true; b.gone = true;
    const H = this.H, px = b.x * H, py = b.y * H, fx = this.fx;
    this.sound?.balloonPop?.(clamp(b.x / this.A * 2 - 1, -1, 1), b.trait === 'sad');
    fx?.ring?.(px, py, b.r * H * 0.6, b.r * H * 2.2, 0.18, '255,255,255', 3);
    // it bursts into a few shreds of rubber in its colour, which fall to the desk
    const col = this.balloons?.colors?.[b.skin]?.shreds || SKIN_LOOK[b.skin]?.shreds || '#993732';
    for (let i = 0, n = this.lite ? 4 : 6; i < n; i++) {
      const a = i / n * TAU + rand(-0.4, 0.4), v = rand(0.22, 0.55);
      this.scraps.push({ x: b.x + Math.cos(a) * b.r * 0.5, y: b.y + Math.sin(a) * b.r * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.3, a: rand(0, TAU), spin: rand(-12, 12), t: 0,
        color: col, r: b.r * rand(0.2, 0.4), seed: rand(0, 9), floor: this.deskY - rand(0.005, 0.04), rest: false });
    }
    // and its string falls
    if (H) {
      const { x, y, tilt } = this._pose(b, H), [kx, ky] = this._knot(b, x, y, b.r * H, tilt), tail = b.tail || { x: b.x, y: b.y + 0.2 };
      this.scraps.push({ kind: 'string', x: kx / H, y: ky / H, vx: b.vx * 0.3, vy: 0, a: 0, spin: 0, t: 0, len: Math.max(0.06, Math.hypot(tail.x - kx / H, tail.y - ky / H)), seed: b.seed,
        lie: (Math.random() < 0.5 ? -1 : 1) * Math.PI / 2, floor: this.deskY - 0.01, rest: false });
    }
    // the others saw it: shocked, and they back away. A sleeper that is popped wakes everybody, and they scatter.
    const wake = b.trait === 'asleep';
    for (const o of this.list) {
      if (o === b || o.kind !== 'balloon' || o.dead) continue;
      const d = Math.hypot(o.x - b.x, o.y - b.y);
      if (!wake && d > 0.42) continue;
      o.shock = wake ? 1.4 : 0.9;
      const k = wake ? 0.75 : 0.28 * (1 - d / 0.42);
      o.vx += (o.x - b.x) / (d || 1) * k; o.vy += (o.y - b.y) / (d || 1) * k; o.kick = wake ? 0.9 : 0.3; o.wT = 0;
      if (wake) o.awake = true;
    }
  }

  // ---------- drawing ----------
  // c: the flat layer's context, in CSS pixels. Called once a frame while a round is on.
  draw(c) {
    if (!this.list.length && !this.scraps.length) return;
    const H = this.H;
    c.save();
    for (const s of this.scraps) {
      c.save(); c.translate(s.x * H, s.y * H); c.globalAlpha = s.rest ? clamp(1 - (s.t - 4) / 2, 0, 1) : 1;
      if (s.kind === 'string') {
        // a thread, wavy as it drifts down; once down, it lies along the desk
        const L = s.len * H, k = s.rest ? clamp(s.t / 0.35, 0, 1) : 0;
        c.rotate(lerp(Math.sin(s.t * 2.2 + s.seed) * 0.25, s.lie, k));
        c.strokeStyle = 'rgba(236,230,212,.9)'; c.lineWidth = Math.max(0.8, this.H * 0.0014); c.lineCap = 'round'; c.beginPath();
        for (let i = 0; i <= 10; i++) { const f = i / 10; c[i ? 'lineTo' : 'moveTo'](Math.sin(f * 7 + s.seed + (s.rest ? 0 : s.t * 4)) * L * 0.06 * (1 - k * 0.6), f * L); }
        c.stroke();
      } else {
        // a shred of rubber: a torn curl
        const r = s.r * H; c.rotate(s.a);
        c.fillStyle = s.color; c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(-r * 0.2, -r * 0.85, r, -r * 0.25); c.lineTo(r * 0.55, r * 0.05);
        c.quadraticCurveTo(r * 0.1, r * 0.45, -r * 0.45, r * 0.3); c.closePath(); c.fill();
        c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, r * 0.2, r * 0.55, r * 0.05); c.lineTo(r * 0.5, r * 0.2); c.quadraticCurveTo(0, r * 0.4, -r * 0.6, r * 0.18); c.closePath(); c.fill();
      }
      c.restore();
    }
    // soldiers and planes behind, balloons in front
    for (const m of this.list) if (m.kind === 'soldier') this._drawSoldier(c, m, H);
    for (const m of this.list) if (m.kind === 'plane') {
      c.save(); c.translate(m.x * H, m.y * H); c.rotate(m.th);
      if (m.state === 'fly') { if (Math.cos(m.th) < 0) c.scale(1, -1); drawPlane(c, m.L * H, m); }
      else { c.globalAlpha = m.rest ? clamp(2.5 - m.t, 0, 1) : 1; drawCrumple(c, m.L * H, m); }
      c.restore();
    }
    for (const m of this.list) if (m.kind === 'balloon' && !m.dead) this._drawBalloon(c, m, H);
    c.restore();
  }
  _drawSoldier(c, m, H) {
    const A = this.art?.ranks[m.rank];
    if (!A) return;
    const img = this.art.img, U = m.U * H;
    // a piece turned and squashed about its own middle, with that middle at (x, y)
    const part = (p, x, y, a, sx = 1, sy = 1) => { c.save(); c.translate(x * H, y * H); c.rotate(a); c.scale(sx, sy); c.translate(-p.mid[0] * U, -p.mid[1] * U); piece(c, img, p, U); c.restore(); };
    const shadow = (x, y, rx, k) => { c.fillStyle = `rgba(10,6,3,${0.42 * k})`; c.beginPath(); c.ellipse(x * H, y * H, rx * H, rx * H * 0.22, 0, 0, TAU); c.fill(); };
    if (m.state === 'fall') {
      c.save();
      c.beginPath(); c.rect(-H, -H, H * 4, H + this.deskY * H); c.clip();      // (he sinks behind the desk's far edge)
      c.translate(m.px * H, m.py * H); c.rotate(m.sway); piece(c, img, A.canopy, U); piece(c, img, A.body, U); c.restore();
      return;
    }
    if (m.state === 'landed') {
      // the canopy comes down behind him and lies on the desk; he stands in front of it
      const k = smooth(clamp(m.t / 0.9, 0, 1)), cm = A.canopy.mid, feet = A.body.feet;
      part(A.canopy, m.px + (cm[0] + m.side * 0.16 * k) * m.U, lerp(m.py + cm[1] * m.U, this.deskY - 0.075 * m.U, k), m.side * 0.3 * k, 1 + 0.1 * k, 1 - 0.68 * k);
      shadow(m.px + feet[0] * m.U, m.py + feet[1] * m.U - 0.008 * m.U, 0.13 * m.U, 1);
      c.save(); c.translate(m.px * H, m.py * H); piece(c, img, A.body, U); c.restore();
      return;
    }
    const cn = m.can, b = m.bod, k = clamp(cn.t / 0.18, 0, 1);
    c.globalAlpha = clamp((4 - cn.t) / 0.8, 0, 1);
    part(A.canopy, cn.x, cn.y, cn.a + Math.sin(cn.t * 5 + m.seed) * 0.5 * k, 1 - k * (0.5 + 0.14 * Math.sin(cn.t * 8)), 1 - k * (0.3 + 0.12 * Math.sin(cn.t * 6.3 + 1)));
    c.globalAlpha = b.rest ? clamp(3 - b.t, 0, 1) : 1;
    if (b.rest || b.y > this.deskY - 0.3 * m.U) shadow(b.x, this.deskY, 0.2 * m.U, c.globalAlpha * clamp(1 - (this.deskY - 0.12 * m.U - b.y) / (0.2 * m.U), 0, 1));
    part(A.body, b.x, b.y, b.a);
    c.globalAlpha = 1;
  }
  // where the string leaves the knot, in pixels, for a balloon at (x, y) of radius u turned by tilt
  _knot(b, x, y, u, tilt) {
    const P = this.balloons?.colors?.[b.skin], R = u * 0.9, k = P ? P.knot : [0, 1.42];
    return [x + (k[0] * Math.cos(tilt) - k[1] * Math.sin(tilt)) * R, y + (k[0] * Math.sin(tilt) + k[1] * Math.cos(tilt)) * R];
  }
  // how it sits this moment: a slow bob, and a slight tilt with its drift (it is a balloon, not a picture sliding by)
  _pose(b, H) {
    const bob = Math.sin(b.t * 1.25 + b.seed) * 0.0065 * H;
    const tilt = clamp(b.vx * 1.3, -0.22, 0.22) + Math.sin(b.t * 0.8 + b.seed * 1.7) * 0.07 + (b.shock > 0 ? Math.sin(b.t * 50) * 0.03 : 0);
    return { x: b.x * H, y: b.y * H + bob, tilt };
  }
  _drawBalloon(c, b, H) {
    const u = b.r * H, R = u * 0.9, { x, y, tilt } = this._pose(b, H);      // R: half the width of its body
    const P = this.balloons?.colors?.[b.skin];
    c.save();
    if (b.clipY != null) { c.beginPath(); c.rect(x - u * 4, 0, u * 8, b.clipY * H); c.clip(); }      // (still coming up from behind something)
    // the string: an off-white thread from the knot, swaying, its end following late
    const [kx, ky] = this._knot(b, x, y, u, tilt), tx = b.tail ? b.tail.x * H : kx, ty = b.tail ? b.tail.y * H : ky + u * 2;
    c.strokeStyle = 'rgba(236,230,212,.92)'; c.lineWidth = Math.max(0.8, u * 0.028); c.lineCap = 'round';
    c.beginPath(); c.moveTo(kx, ky);
    c.bezierCurveTo(kx + Math.sin(b.t * 2 + b.seed) * u * 0.35, ky + (ty - ky) * 0.35, tx + Math.sin(b.t * 1.6 + b.seed + 1) * u * 0.3, ky + (ty - ky) * 0.7, tx, ty);
    c.stroke();
    c.translate(x, y); c.rotate(tilt);
    if (P && this.balloons.img) c.drawImage(this.balloons.img, P.x, P.y, P.w, P.h, P.at[0] * R, P.at[1] * R, P.at[2] * R, P.at[3] * R);
    else {
      // (no pictures: one drawn here)
      const C = b.color, g = c.createRadialGradient(-R * 0.35, -R * 0.45, u * 0.1, 0, 0, u * 1.15);
      g.addColorStop(0, C[0]); g.addColorStop(0.55, C[1]); g.addColorStop(1, C[2]);
      c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, R, R * 1.18, 0, 0, TAU); c.fill();
      c.fillStyle = C[2]; c.beginPath(); c.moveTo(0, R * 1.16); c.lineTo(-u * 0.11, R * 1.42); c.lineTo(u * 0.11, R * 1.42); c.closePath(); c.fill();
    }
    // the print: the face in worn black ink, or a saying in bold white letters edged in black (black ink alone could
    // not be read at the size a balloon is, least of all on a phone)
    if (b.text) this._drawText(c, b, u);
    else this._ink(c, u, b, (x2) => drawFace(x2, u, b.expr, b.look, b.oh));
    c.restore();
  }
  // black ink printed on the rubber, a little worn: drawn on a scrap canvas, rubbed, then laid on
  _ink(c, u, b, draw) {
    const m = c.getTransform(), k = Math.hypot(m.a, m.b) || 1, S = Math.ceil(u * 2.6 * k);      // (its scale, turned or not)
    const cv = this._inkCv ||= document.createElement('canvas');
    // (square, and at least as big as the face: a new canvas is 300 by 150, and Safari stretches what is left of a
    // face cut off at its foot down over the balloon)
    if (cv.width < S || cv.height < S) cv.width = cv.height = Math.max(S, cv.width, cv.height);
    const x = cv.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S);
    x.setTransform(k, 0, 0, k, S / 2, S / 2); draw(x);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out';
    const pat = x.createPattern(wearTile(), 'repeat');
    pat.setTransform?.(new DOMMatrix().translate((b.seed * 7) % 96, (b.seed * 13) % 96));
    x.fillStyle = pat; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'source-over';
    c.save(); c.globalAlpha *= 0.9; c.drawImage(cv, 0, 0, S, S, -S / 2 / k, -S / 2 / k, S / k, S / k); c.restore();
  }
  // a saying in place of a face: up to five short lines, as big as fits, white with a black edge. The cap writer's is
  // in the plant's typewriter print.
  _drawText(c, b, u) {
    const writer = b.trait === 'writer';
    if (!b.lines) {
      const words = b.text.split(/\s+/), lines = [], max = writer ? 6 : 8;
      for (const w of words) { const last = lines[lines.length - 1]; if (last != null && (last + ' ' + w).length <= max) lines[lines.length - 1] = last + ' ' + w; else lines.push(w); }
      b.lines = lines.slice(0, 5);
    }
    const n = b.lines.length, font = writer ? "700 100px 'Courier New', Courier, monospace" : "400 100px Impact, 'Arial Black', sans-serif";
    c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (!b.fs) {
      const wide = Math.max(...b.lines.map((l) => c.measureText(l).width));
      b.fs = Math.min(1.55 / wide * 100, 1.6 / (n * 1.02));      // (in balloon radii: no wider than 1.55, no taller than 1.6)
    }
    const fs = b.fs * u;
    c.font = font.replace('100px', `${fs}px`);
    c.lineJoin = 'round'; c.strokeStyle = 'rgba(18,14,10,.92)'; c.lineWidth = fs * 0.2; c.fillStyle = '#fffaf0';
    b.lines.forEach((l, i) => { const yy = (i - (n - 1) / 2) * fs * 1.0 - 0.04 * u; c.strokeText(l, 0, yy); c.fillText(l, 0, yy); });
  }
}

