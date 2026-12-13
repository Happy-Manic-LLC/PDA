// The things in the room you can hit. Each one is a cut-out sprite with two pictures (intact and destroyed),
// a hit shape traced from its outline, and a soft shadow. Where they stand comes from config/room.json
// (edit it with the layout editor, js/roomedit.js), what they are worth from config/targets.json, and the
// pictures and shapes from assets/img/targets (written by tools/import-art.html).
import * as THREE from 'three';
import { T } from './tuning.js';
import { spriteTexture, spriteMaterial, shadowMaterial } from './backdrop.js';
import { taped, cardboard } from './wear.js';

const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not load ' + src)); i.src = src; });
const getJson = (url) => fetch(`${url}?v=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json());
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (x) => x * x * (3 - 2 * x);
const hash = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const QUAD = new THREE.PlaneGeometry(1, 1);
const SPRITE_DIR = 'assets/img/targets';

function inPoly(poly, x, y) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// a soft round blob for the shadow under things that stand on something
function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.35, 'rgba(0,0,0,0.75)'); g.addColorStop(0.7, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
// a blurred copy of a sprite's outline for the shadow of things on the wall; pad = extra room all round, as a fraction of the sprite
const SIL_PAD = 0.12;
function silhouetteTexture(img) {
  const s = 64 / Math.max(img.width, img.height), w = Math.max(4, Math.round(img.width * s)), h = Math.max(4, Math.round(img.height * s));
  const px = Math.round(w * SIL_PAD), py = Math.round(h * SIL_PAD);
  const c = document.createElement('canvas'); c.width = w + px * 2; c.height = h + py * 2;
  const x = c.getContext('2d');
  x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 / 9;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) x.drawImage(img, px + dx * 2.2, py + dy * 2.2, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

class Thing {
  constructor(room, d) {
    this.room = room; this.d = d;     // d is the layout entry; the editor changes it in place
    this.sprite = room.sprites[d.sprite];
    this.broken = false; this.anim = null; this.hi = 0; this.hitAt = -9; this.preview = false;
    this.wear = 0;        // how many times it has been replaced: 1, 2 taped up, 3 cardboard (js/damage.js; setWear)
    this.fall = null;     // knocked off its shelf (a MINT-O GEYSER): { du, dv, rot } from where it stood, as picture fractions; it lies there until replaced
    this.shorted = false; // foam got into it (a SODA GRENADE): a screen goes dark instead of flickering
    const st = this.sprite.states;
    this.group = new THREE.Group(); this.rotor = new THREE.Group(); this.group.add(this.rotor);
    this.meshB = new THREE.Mesh(QUAD, spriteMaterial(room.tex[st.broken.file]));
    this.meshI = new THREE.Mesh(QUAD, spriteMaterial(room.tex[st.intact.file]));
    this.rotor.add(this.meshB, this.meshI);
    this.floor = this.sprite.mount !== 'wall';
    this.shadow = new THREE.Mesh(QUAD, shadowMaterial(this.floor ? room.blob : room.sil[st.intact.file]));
    room.backdrop.things.add(this.group);
    room.backdrop.shadows.add(this.shadow);
    this.place();
  }

  // what the game asks about a target
  get isThing() { return true; }
  get id() { return this.d.id; }
  get kind() { return this.d.sprite; }
  // (a cardboard one is a different thing to hit: it pays less, sounds like cardboard, and only rocks)
  get info() {
    const i = this.room.kinds[this.d.sprite] || {};
    return this.wear >= 3 ? { ...i, sounds: ['thud', 'hit_generic'], loop: null, loopEnd: null, say: 'IT\'S CARDBOARD', react: 'rock' } : i;
  }
  get label() { return this.room.kinds[this.d.sprite]?.label || this.d.sprite.toUpperCase(); }
  get name() {
    const n = this.wear >= 3 ? `CARDBOARD ${this.label}` : (this.info.name || this.d.sprite.toUpperCase()) + (this.wear ? ' (TAPED)' : '');
    return this.broken ? `${n} (BROKEN)` : n;
  }
  // each repair step pays a little less (T.damage.wearPay)
  get points() {
    const p = (this.info.points || 0) * Math.max(0.1, 1 - (T.damage?.wearPay ?? 0.15) * this.wear);
    return this.broken ? Math.max(5, Math.round(p * this.room.brokenPoints)) : Math.round(p);
  }
  get say() { return this.broken ? 'ALREADY BROKEN' : this.info.say || 'HIT!'; }
  get sounds() { return this.info.sounds || ['thud']; }
  get react() { return this.info.react || 'rock'; }
  get shown() { return this.broken || this.preview; }   // which picture is up (the editor can preview the destroyed one)
  // its broken state: a cardboard one keeps its own outline (its broken picture is drawn from the intact one)
  get bstate() { return this.wear >= 3 ? this.sprite.states.intact : this.sprite.states.broken; }
  get state() { return this.shown ? this.bstate : this.sprite.states.intact; }
  get bnudge() { return this.wear >= 3 ? [0, 0] : this.room.layout.nudge?.[this.d.sprite] || [0, 0]; }
  get nudge() { return this.shown ? this.bnudge : [0, 0]; }
  get pivot() { const b = this.sprite.states.intact.box; return this.react === 'swing' ? [(b[0] + b[2]) / 2, b[1]] : [0, 0]; }

  // picture fraction <-> this thing's own units (its intact height = 1, from where it stands, y down)
  local(u, v) { const d = this.d, f = this.fall; if (f) { u -= f.du; v -= f.dv; } return [(u - d.x) * this.room.backdrop.aspect / d.h * (d.flip ? -1 : 1), (v - d.y) / d.h]; }
  toPlate(lx, ly) { const d = this.d, f = this.fall; return [d.x + (d.flip ? -1 : 1) * lx * d.h / this.room.backdrop.aspect + (f ? f.du : 0), d.y + ly * d.h + (f ? f.dv : 0)]; }
  // where it stands now, as picture fractions (its base, or a wall thing's middle)
  get at() { const d = this.d, f = this.fall; return { u: d.x + (f ? f.du : 0), v: d.y + (f ? f.dv : 0) }; }
  // Knocked off its shelf: it drops to f (du, dv from where it stood; rot: how it lies), bounces twice and shows its
  // broken picture as it lands. Returns false if it was already down.
  knock(now, f) {
    if (this.fall) return false;
    this.hitAt = now; this.broken = true;
    this.fall = { du: f.du, dv: f.dv, rot: f.rot };
    this.anim = { type: 'fall', t0: now, dur: 1.3 };
    return true;
  }
  // (from the save: it is still lying where it fell)
  setFallen(f) { this.broken = true; this.anim = null; this.fall = { du: f.du || 0, dv: f.dv || 0, rot: f.rot || 0 }; this.pose(0); }
  contains(u, v) { const [x, y] = this.local(u, v), n = this.nudge; return this.state.shape.some((p) => inPoly(p, x - n[0], y - n[1])); }
  inBox(u, v) { const [x, y] = this.local(u, v), b = this.state.box, n = this.nudge; return x >= b[0] + n[0] && x <= b[2] + n[0] && y >= b[1] + n[1] && y <= b[3] + n[1]; }
  get rect() {
    const b = this.state.box, n = this.nudge, p = this.toPlate(b[0] + n[0], b[1] + n[1]), q = this.toPlate(b[2] + n[0], b[3] + n[1]);
    return [Math.min(p[0], q[0]), p[1], Math.max(p[0], q[0]), q[1]];
  }
  // the hit shape of the state it's in, as picture fractions (for the editor's overlay)
  outline() { const n = this.nudge; return this.state.shape.map((p) => p.map(([x, y]) => this.toPlate(x + n[0], y + n[1]))); }

  place() {
    const d = this.d, A = this.room.backdrop.aspect;
    this.group.position.set(d.x * A, 1 - d.y, 0);
    this.group.scale.set(d.flip ? -d.h : d.h, d.h, 1);
    const order = 10 + (d.z || 0) * 2;
    this.meshB.renderOrder = order; this.meshI.renderOrder = order + 1; this.shadow.renderOrder = 1;
    this.pose(0);
  }

  hit(now) {
    this.hitAt = now;
    if (this.broken) { this.anim = { type: 'jiggle', t0: now, dur: 0.6 }; return false; }
    this.broken = true;
    const type = this.react, dur = { rock: 2.4, hop: 1.2, static: 1.2, swing: 3.2, flicker: 0.9, deflate: 1.9, shatter: 0.45 }[type] || 1;
    this.anim = { type, t0: now, dur };
    return true;
  }
  repair() { this.broken = false; this.anim = null; this.hitAt = -9; this.fall = null; this.shorted = false; this.pose(0); }
  // knocked over while you were away (a saved broken thing, put back as it was when the page opens): no animation
  breakQuiet() { this.broken = true; this.anim = null; this.pose(0); }
  // the replacement it is on: its pictures are swapped for the taped or cardboard ones (drawn once, kept by the room)
  setWear(n) {
    n = clamp(Math.round(n) || 0, 0, 3);
    this.wear = n;
    const st = this.sprite.states, uI = this.meshI.material.uniforms, uB = this.meshB.material.uniforms;
    uI.map.value = n ? this.room.wearTex(this, n, false) : this.room.tex[st.intact.file];
    uB.map.value = n >= 3 ? this.room.wearTex(this, n, true) : this.room.tex[st.broken.file];
    this.pose(0);
    this.room.backdrop.dirty = true;
  }

  // set everything from the current state and animation; returns true while it's still moving
  pose(now) {
    const d = this.d, st = this.sprite.states, A = this.room.backdrop.aspect;
    let rot = 0, dy = 0, sc = 1, sy = 1, tint = 1, k = this.broken ? 1 : 0;
    const a = this.anim;
    if (a) {
      const t = now - a.t0;
      if (a.type === 'rock') rot = 0.13 * Math.sin(15 * t) * Math.exp(-2.6 * t);
      else if (a.type === 'hop' || a.type === 'static') { dy = t < 0.28 ? Math.sin(Math.PI * t / 0.28) * 0.09 : 0; rot = 0.05 * Math.sin(22 * t) * Math.exp(-5 * t); }
      else if (a.type === 'swing') rot = 0.11 * Math.sin(7.5 * t) * Math.exp(-1.5 * t);
      else if (a.type === 'flicker') { k = t < 0.08 ? 0 : t < 0.8 ? (hash(Math.floor(t * 26)) > 0.5 ? 1 : 0) : 1; if (t < 0.08) tint = 1.7; }
      else if (a.type === 'deflate') { k = smooth(clamp(t / 1.5, 0, 1)); sy = 1 - 0.22 * k; rot = 0.02 * Math.sin(26 * t) * Math.exp(-4 * t); }
      else if (a.type === 'shatter') sc = 1 + 0.1 * Math.exp(-14 * t);
      else if (a.type === 'jiggle') rot = 0.035 * Math.sin(34 * t) * Math.exp(-7 * t) * (a.amp || 1);
      else if (a.type === 'fall') {
        // off the shelf: it drops (picking up speed), bounces twice, and the broken picture comes up as it lands
        const f = this.fall, land = 0.42, q = clamp(t / land, 0, 1);
        const fallK = q * q, b1 = t > land ? Math.max(0, Math.sin(Math.PI * clamp((t - land) / 0.26, 0, 1))) * 0.18 + Math.max(0, Math.sin(Math.PI * clamp((t - land - 0.26) / 0.16, 0, 1))) * 0.06 : 0;
        a.k = fallK; a.bounce = b1;
        rot = f.rot * smooth(clamp(t / (land + 0.3), 0, 1)) + (t < land ? 0.4 * Math.sin(t * 16) * (1 - q) : 0);
        k = t < land ? 0 : 1;
      }
      if (t > a.dur) this.anim = null;
    }
    // lying on the floor: where it fell, on its side
    let fx = 0, fy = 0;
    if (this.fall) {
      const f = this.fall, fa = a?.type === 'fall' ? a : null, kk = fa ? fa.k : 1, bb = fa ? fa.bounce : 0;
      fx = f.du * this.room.backdrop.aspect / d.h * (d.flip ? -1 : 1) * (fa ? Math.min(1, kk * 1.2) : 1);
      fy = f.dv / d.h * kk - bb;
      if (!fa) rot = f.rot;
    }
    if (this.preview) k = 1;
    // a broken screen keeps flickering while a round is on
    if (this.react === 'static' && this.broken && this.room.live && !this.shorted) tint = 0.86 + 0.28 * hash(Math.floor(now * 14));
    if (this.shorted) tint = 0.55;      // (dark: shorted out)
    const P = this.pivot;
    this.rotor.position.set(P[0] + fx, -P[1] + dy - fy, 0);
    this.rotor.rotation.z = rot;
    this.rotor.scale.setScalar(sc);
    const nb = this.bnudge, bst = this.bstate;
    const set = (mesh, b, n, squash) => {
      const bw = b[2] - b[0], bh = (b[3] - b[1]) * squash;
      mesh.scale.set(bw, bh, 1);
      mesh.position.set((b[0] + b[2]) / 2 + n[0] - P[0], -(b[3] + n[1] - bh / 2) + P[1], 0);
    };
    set(this.meshI, st.intact.box, [0, 0], sy);
    set(this.meshB, bst.box, nb, 1);
    const flash = Math.max(0, 0.55 * Math.exp(-(now - this.hitAt) * 14));
    this.meshI.visible = k < 0.999; this.meshB.visible = k > 0.001;
    this.meshI.material.uniforms.opacity.value = 1 - k;
    for (const m of [this.meshI, this.meshB]) { const u = m.material.uniforms; u.hi.value = this.hi; u.flash.value = flash; u.tint.value = tint; }
    // the shadow follows the state it's in
    const cur = k > 0.5 ? bst : st.intact, n = k > 0.5 ? nb : [0, 0], f = d.flip ? -1 : 1;
    const strength = (T.round.shadow ?? 0.5) * (this.info.shadow ?? 1);
    const su = this.shadow.material.uniforms;
    this.shadow.visible = strength > 0.001 && !this.fall;
    if (this.floor) {
      const base = cur.base || [cur.box[0], cur.box[2]], w = (base[1] - base[0]) * d.h;
      this.shadow.position.set(d.x * A + f * ((base[0] + base[1]) / 2 + n[0]) * d.h + w * 0.07, 1 - d.y - n[1] * d.h - w * 0.012, 0);
      this.shadow.scale.set(w * 1.55, Math.max(w * 0.3, d.h * 0.03), 1);
      su.opacity.value = Math.min(1, strength * 1.15);
    } else {
      const b = cur.box, bw = (b[2] - b[0]) * d.h, bh = (b[3] - b[1]) * d.h;
      su.map.value = this.room.sil[cur.file];
      this.shadow.position.set(d.x * A + f * ((b[0] + b[2]) / 2 + n[0]) * d.h + d.h * 0.035, 1 - d.y - ((b[1] + b[3]) / 2 + n[1]) * d.h - d.h * 0.05, 0);
      this.shadow.scale.set(f * bw * (1 + 2 * SIL_PAD), bh * (1 + 2 * SIL_PAD), 1);
      su.opacity.value = Math.min(1, strength * 0.9);
    }
    return !!this.anim || flash > 0.004;
  }

  dispose() {
    this.room.backdrop.things.remove(this.group);
    this.room.backdrop.shadows.remove(this.shadow);
    this.meshI.material.dispose(); this.meshB.material.dispose(); this.shadow.material.dispose();
  }
}

export class Room {
  constructor(backdrop) {
    this.backdrop = backdrop;
    this.sprites = {}; this.kinds = {}; this.bg = []; this.things = [];
    this.tex = {}; this.sil = {}; this.blob = blobTexture();
    this.worn = {};             // the taped and cardboard pictures, made when first needed (js/wear.js)
    this.wearOf = null;         // (main.js) id -> the replacement step it is on, for things made by setLayout
    this.layout = { things: [], nudge: {} };
    this.firstBonus = 0; this.brokenPoints = 0.1;
    this.live = false;          // a shooting round is on
    this.editing = false;
    this._hi = null; this._moving = false;
  }

  async load() {
    const [man, layout] = await Promise.all([getJson(`${SPRITE_DIR}/sprites.json`), getJson('config/room.json'), this.loadTargets()]);
    this.sprites = man.sprites || {};
    const files = Object.values(this.sprites).flatMap((s) => Object.values(s.states).map((st) => st.file));
    await Promise.all(files.map(async (f) => {
      const img = await loadImage(`${SPRITE_DIR}/${f}`);
      this.tex[f] = spriteTexture(img);
      this.sil[f] = silhouetteTexture(img);
    }));
    this.setLayout(layout);
  }
  async loadTargets() {
    const j = await getJson('config/targets.json');
    this.kinds = j.kinds || {};
    this.bg = (j.targets || []).map((t) => ({ kind: t.id, sounds: t.sound ? [t.sound] : ['thud'], ...t }));
    this.firstBonus = j.firstBonus || 0;
    this.brokenPoints = j.brokenPoints ?? 0.1;
    this.momFirst = j.momFirst || ''; this.momNotes = j.momNotes || [];      // Mom's notes on the wall (js/main.js, momFixed)
  }

  setLayout(layout) {
    for (const t of this.things) t.dispose();
    this.things = [];
    // (waiting: a thing whose sprite has not been imported yet. It is kept, and saved again with the rest, so it turns up once the art is there.)
    const all = (layout.things || []).map((d) => ({ ...d }));
    this.layout = { ...layout, things: all.filter((d) => this.sprites[d.sprite]), waiting: all.filter((d) => !this.sprites[d.sprite]), nudge: { ...(layout.nudge || {}) } };
    for (const d of this.layout.things) this.things.push(new Thing(this, d));
    if (this.wearOf) for (const t of this.things) { const n = this.wearOf(t.id); if (n) t.setWear(n); }
    this.backdrop.dirty = true;
  }
  // a thing's taped (n 1, 2) or cardboard (3) picture; broken: the knocked-about cardboard one
  wearTex(t, n, broken) {
    const key = `${t.kind}|${n}|${broken ? 1 : 0}`;
    if (this.worn[key]) return this.worn[key];
    const img = this.tex[t.sprite.states.intact.file]?.image;
    if (!img) return this.tex[t.sprite.states[broken ? 'broken' : 'intact'].file];
    let seed = 0; for (const ch of t.kind) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
    const max = this.small ? 512 : 768;
    const c = n >= 3 ? cardboard(img, t.label, seed, max, broken) : taped(img, n, seed, max);
    return (this.worn[key] = spriteTexture(c));
  }
  add(sprite, x = 0.5, y = 0.3) {
    let n = 1; while (this.things.some((t) => t.id === `${sprite}${n}`)) n++;
    const like = this.things.find((t) => t.kind === sprite);
    const d = { id: `${sprite}${n}`, sprite, x, y, h: like ? like.d.h : 0.12, z: Math.max(0, ...this.things.map((t) => t.d.z || 0)) };
    this.layout.things.push(d);
    const t = new Thing(this, d); this.things.push(t); this.backdrop.dirty = true;
    return t;
  }
  remove(t) {
    t.dispose();
    this.things = this.things.filter((x) => x !== t);
    this.layout.things = this.layout.things.filter((d) => d !== t.d);
    this.backdrop.dirty = true;
  }

  // front to back: higher layers first, later in the list first on a tie
  ordered() { return this.things.map((t, i) => [t, i]).sort((a, b) => (b[0].d.z || 0) - (a[0].d.z || 0) || b[1] - a[1]).map((p) => p[0]); }
  targetAt(u, v) {
    return this.ordered().find((t) => t.contains(u, v))
      || this.bg.find((t) => u >= t.rect[0] && u <= t.rect[2] && v >= t.rect[1] && v <= t.rect[3]) || null;
  }
  // how many different kinds of thing there are to hit
  // (canHit: main.js leaves out what a round's view never shows)
  get total() { const ok = this.canHit || (() => true); return new Set([...this.things.filter(ok).map((t) => t.kind), ...this.bg.map((t) => t.kind)]).size; }

  // returns true if this hit broke something
  hit(target, now) {
    if (!target.isThing) { this.backdrop.react(target.react || 'jiggle', target.rect, now); return false; }
    const broke = target.hit(now);
    this.backdrop.dirty = true;
    if (broke) this.onBroke?.(target);     // (js/damage.js: it is replaced, a step worse, before the next round)
    return broke;
  }
  repairAll() {
    if (!this.things.some((t) => t.broken)) return;
    for (const t of this.things) t.repair();
    this.backdrop.dirty = true;
  }
  get anyBroken() { return this.things.some((t) => t.broken); }

  // every frame: hiTarget glows by hiAmt (0-1)
  update(now, hiTarget, hiAmt) {
    let moving = false;
    for (const t of this.things) {
      const hi = t === hiTarget ? hiAmt : 0;
      if (hi !== t.hi) moving = true;
      t.hi = hi;
      if (t.pose(now)) moving = true;
    }
    const bg = hiTarget && !hiTarget.isThing && hiAmt > 0.01 ? hiTarget : null;
    this.backdrop.hiRect = bg ? bg.rect : null;
    this.backdrop.hiAmt = hiAmt;
    // redo the blurred copy while anything moves, and once more when it stops
    this.backdrop.animating = moving || this._moving;
    this._moving = moving;
  }
}
