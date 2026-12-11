// The Display Vault, as you see it (the VAULT button): full screen, one bottle at a time on a slowly turning turntable
// under a light, its plaque underneath, and a row of slots along the bottom, one per brand in series order. Drag to turn
// the bottle any way you like (round, over, upside down: its top, its bottom), scroll or pinch to come in on the
// label; leave it a few seconds and it stands itself back up on the turntable and goes on with its slow spin.
// Four displays, bought in the catalogue (config/vault.json tiers): a SHOEBOX, a WALL SHELF, a CURIO CABINET and THE
// VAULT, a museum room. Each has its own setting, lighting, music and plaque. A slot is locked (a black silhouette),
// bronze (a little grubby), silver (polished, a soft shine) or gold (the factory error, on a gold base, with a gleam).
// The game's own renderer draws it while it is open: js/main.js stops drawing the room (see frame there).
// hooks: renderer(), env(), words(text), brands(), tier(), makeCap(type), radio, sound, onClose()
import * as THREE from 'three';
import { T } from './tuning.js';
import { Bottle } from './bottle.js';
import { CAP_H } from './cap.js';
import { BOTTLE_SVG } from './hud.js';
import { vault } from './vault.js';

const LEVEL = ['locked', 'bronze', 'silver', 'gold'];
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (k) => k * k * (3 - 2 * k);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ---------- textures made here ----------
function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const speckle = (x, w, h, n, col, size = 2) => { for (let i = 0; i < n; i++) { x.fillStyle = col(); x.fillRect(Math.random() * w, Math.random() * h, size * Math.random() + 0.5, size * Math.random() + 0.5); } };
const TEX = {};
const tex = (k, make) => (TEX[k] ||= make());
// cardboard: brown, a little blotchy, with the ribs of the corrugation showing through
const cardboard = () => tex('card', () => canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#a77a48'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${90 + Math.random() * 60},${60 + Math.random() * 40},30,.12)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 20 + Math.random() * 90, 0, 7); x.fill(); }
  for (let y = 0; y < h; y += 9) { x.fillStyle = 'rgba(60,40,20,.08)'; x.fillRect(0, y, w, 3); }
  speckle(x, w, h, 2500, () => `rgba(${50 + Math.random() * 60},35,15,.25)`);
}, true));
// a dark wood grain
const wood = (k = 'wood', base = '#5a3418') => tex(k, () => canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    const y = Math.random() * h, a = 0.05 + Math.random() * 0.12;
    x.strokeStyle = Math.random() < 0.5 ? `rgba(20,8,0,${a})` : `rgba(255,200,140,${a * 0.6})`; x.lineWidth = 1 + Math.random() * 3;
    x.beginPath(); x.moveTo(0, y); for (let xx = 0; xx <= w; xx += 32) x.lineTo(xx, y + Math.sin(xx / 60 + i) * 6); x.stroke();
  }
}, true));
// velvet: deep red, a soft nap
const velvet = () => tex('velvet', () => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#6a0a14'; x.fillRect(0, 0, w, h);
  speckle(x, w, h, 6000, () => (Math.random() < 0.5 ? 'rgba(255,90,110,.07)' : 'rgba(0,0,0,.12)'), 1.5);
}, true));
// the grime on a bronze one: smudges, a fingerprint or two, dust
const grime = () => tex('grime', () => canvasTex(512, 512, (x, w, h) => {
  x.clearRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const cx = Math.random() * w, cy = Math.random() * h, r = 10 + Math.random() * 60;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(${80 + Math.random() * 40},${60 + Math.random() * 30},35,${0.25 + Math.random() * 0.3})`); g.addColorStop(1, 'rgba(80,60,35,0)');
    x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  for (let f = 0; f < 4; f++) {          // fingerprints
    const cx = Math.random() * w, cy = Math.random() * h;
    x.strokeStyle = 'rgba(70,55,40,.28)'; x.lineWidth = 1.2;
    for (let k = 3; k < 22; k += 2.4) { x.beginPath(); x.ellipse(cx, cy, k * 0.75, k, 0.3, 0, Math.PI * 2); x.stroke(); }
  }
  speckle(x, w, h, 2600, () => `rgba(${110 + Math.random() * 60},${90 + Math.random() * 40},60,${0.3 + Math.random() * 0.4})`, 1.6);
}));
// soft cloud for the floor fog
const fogTex = () => tex('fog', () => {
  const t = canvasTex(256, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const cx = Math.random() * w, cy = Math.random() * h, r = 20 + Math.random() * 60;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(220,225,235,.22)'); g.addColorStop(1, 'rgba(220,225,235,0)');
      x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
      // wrap the edges so it tiles
      for (const [dx, dy] of [[w, 0], [-w, 0], [0, h], [0, -h]]) { x.fillStyle = g; x.save(); x.translate(dx, dy); x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore(); }
    }
  }, true);
  t.colorSpace = THREE.NoColorSpace;
  return t;
});
// a wall: plaster with faint stripes (the shelf's), or dark panelling (the museum's)
const wallTex = (k, base, stripe) => tex(k, () => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  if (stripe) for (let xx = 0; xx < w; xx += 32) { x.fillStyle = stripe; x.fillRect(xx, 0, 12, h); }
  speckle(x, w, h, 3000, () => `rgba(0,0,0,${Math.random() * 0.06})`, 2);
}, true));

// the gleam: a bright band in world space that sweeps across the glass (gold), or a slow soft sheen (silver)
function gleamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { pos: { value: -100 }, width: { value: 2.2 }, strength: { value: 0 }, color: { value: new THREE.Color('#fff4d0') } },
    vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float pos, width, strength; uniform vec3 color; varying vec3 vW; varying vec3 vN; void main(){ float d = (vW.y + vW.x * 0.7) - pos; float b = exp(-d * d / (width * width)); float face = 0.35 + 0.65 * max(0.0, vN.z); gl_FragColor = vec4(color * b * strength * face, 1.0); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

export class VaultView {
  constructor(root, hooks) {
    this.h = hooks;
    this.isOpen = false;
    this.sel = 0;
    this.t = 0;
    this.spin = { a: 0, v: 0, drag: false };
    this.zoom = 0; this.zoomTo = 0;
    this.ptr = new Map();          // the fingers (or the mouse) down on the stage
    this.look = new THREE.Vector2(0, 0);      // where the pointer is (-1..1), for the security camera
    const el = (this.el = document.createElement('div'));
    el.id = 'vault';
    el.innerHTML = `
      <div class="vStage"></div>
      <div class="vTop"><div class="vHead"><b>THE DISPLAY VAULT</b><span class="vTier"></span></div><button class="vClose">CLOSE <small>(V)</small></button></div>
      <div class="vPlaque"><div class="pl"></div><button class="vGuide">AUDIO GUIDE</button></div>
      <div class="vSub"></div>
      <div class="vRow"><button class="vArrow vPrev">&lt;</button><div class="vSlots"></div><button class="vArrow vNext">&gt;</button></div>`;
    root.appendChild(el);
    const q = (s) => el.querySelector(s);
    Object.assign(this, { stageEl: q('.vStage'), tierEl: q('.vTier'), plaqueEl: q('.vPlaque .pl'), guideEl: q('.vGuide'), subEl: q('.vSub'), slotsEl: q('.vSlots') });
    // what you do here stays here: the desk underneath never hears of it
    for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'click', 'wheel', 'contextmenu']) el.addEventListener(ev, (e) => e.stopPropagation());
    q('.vClose').addEventListener('click', () => this.close());
    q('.vPrev').addEventListener('click', () => this.select(this.sel - 1));
    q('.vNext').addEventListener('click', () => this.select(this.sel + 1));
    this.guideEl.addEventListener('click', () => this.guide());
    this.slotsEl.addEventListener('click', (e) => { const s = e.target.closest('.vSlot'); if (s) this.select(+s.dataset.i); });
    this._input();
    this._key = (e) => {
      if (!this.isOpen || e.target?.closest?.('.lil-gui, input, textarea')) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); this.select(this.sel - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); this.select(this.sel + 1); }
      else if (e.key === '+' || e.key === '=') this.zoomTo = clamp(this.zoomTo + 0.2, 0, 1);
      else if (e.key === '-') this.zoomTo = clamp(this.zoomTo - 0.2, 0, 1);
    };
    // the 3D side
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 16 / 9, 1, 2000);
    this.spinner = new THREE.Group();          // the turntable's top: it turns slowly
    this.scene.add(this.spinner);
    // the bottle is held at its middle, so it can be turned any way; standing, it turns with the turntable
    this.holder = new THREE.Group();
    this.scene.add(this.holder);
    this.tb = { q: new THREE.Quaternion(), w: new THREE.Vector3(), free: false, idle: 0, lift: 0, yawOff: 0 };
    // a soft light from where you stand, so the label facing you is never in the bottle's own shade (no shadows)
    this.front = new THREE.DirectionalLight(0xffffff, 1);
    this.scene.add(this.front, this.front.target);
    this.gleam = gleamMaterial();
  }

  // ---------- open and close ----------
  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.t = 0;
    this.brands = this.h.brands();
    // it opens on the brand you last looked at, or the first on display
    if (this.sel >= this.brands.length || this.brands[this.sel]?.level === 0) { const k = this.brands.findIndex((b) => b.level > 0); this.sel = k >= 0 ? k : 0; }
    this.tier = -1;
    this.el.classList.add('on');
    addEventListener('keydown', this._key, true);
    this.refresh();
  }
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.el.classList.remove('on');
    removeEventListener('keydown', this._key, true);
    this._jingle?.(); this._jingle = null;
    this._music?.(); this._music = null;
    try { speechSynthesis?.cancel(); } catch { /* none */ }
    this.subEl.classList.remove('on');
    this._clearBottle();
    this._clearSet();
    this.tier = -1;
    this.h.onClose?.();
  }
  // the records or the display changed (a debug button, a parcel): draw it all again
  refresh() {
    if (!this.isOpen) return;
    this.brands = this.h.brands();
    const tier = clamp(this.h.tier(), 0, 3);
    if (tier !== this.tier) this._buildSet(tier);
    this._slots();
    this.select(this.sel, true);
  }

  // ---------- the slots along the bottom ----------
  _slots() {
    const lab = ['???', 'BRONZE', 'SILVER', 'GOLD'];
    this.slotsEl.innerHTML = this.brands.map((b, i) => `<button class="vSlot lv-${LEVEL[b.level]}${i === this.sel ? ' sel' : ''}" data-i="${i}"
      style="--tint:${esc(b.level === 3 && b.error?.kind === 'silver' ? b.error.tint || '#d4dae2' : b.type.tint)};--band:${esc(b.type.labelColor)}">
      ${BOTTLE_SVG(b.level === 3 && b.error?.kind === 'empty' ? 'empty' : 'full')}<span class="no">No. ${String(b.no || i + 1).padStart(2, '0')}</span><span class="md">${lab[b.level]}</span></button>`).join('');
  }
  select(i, force = false) {
    const n = this.brands.length;
    if (!n) return;
    i = ((i % n) + n) % n;
    if (i === this.sel && !force && this.bottle) return;
    this.sel = i;
    for (const s of this.slotsEl.children) s.classList.toggle('sel', +s.dataset.i === i);
    this.slotsEl.children[i]?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: force ? 'auto' : 'smooth' });
    const b = this.brands[i];
    this._showBottle(b);
    this._plaque(b);
    // its jingle, quietly, while it is on show (a locked one keeps its secret)
    this._jingle?.(); this._jingle = null;
    if (b.level > 0) this._jingle = this.h.radio?.vaultJingle(b.name) || null;
    this.subEl.classList.remove('on');
    try { speechSynthesis?.cancel(); } catch { /* none */ }
  }

  // ---------- the plaque ----------
  _plaque(b) {
    const tier = this.h.tier(), td = this._tiers()[tier] || {}, r = b.rec || {};
    const date = (s) => {
      if (!s) return ['ages ago', 'N/A', 'before the records', 'before records began'][tier];
      const [y, m, d] = s.split('-').map(Number);
      return tier === 0 ? `${MONTHS[m - 1].slice(0, 3).toLowerCase()} ${d}` : tier === 1 ? `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}-${String(y).slice(2)}` : `${d} ${MONTHS[m - 1]} ${y}`;
    };
    const info = b.info || {};
    const f = { brand: b.name, flavour: info.flavour || '', tagline: info.tagline || '', series: b.series || 1, no: String(b.no || this.sel + 1).padStart(2, '0'),
      opened: r.opened || 0, wins: r.wins || 0, slips: r.slips || 0, best: r.best || 0, first: date(r.first), note: info.note || '', hint: b.hint || '', says: b.error?.says || '' };
    const fill = (s) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in f ? f[k] : m));
    let lines = b.level > 0 ? (td.plaque || ['{brand}', '{note}']).map(fill) : (td.locked || ['???', '{hint}']).map(fill);
    if (b.level === 3 && td.error) lines.splice(lines.length - 1, 0, fill(td.error));
    if (tier === 0) lines = lines.map((l, k) => (k === 0 ? l : l.toLowerCase()));          // (handwritten: only the name in capitals)
    if (tier === 1) lines = lines.map((l) => l.toUpperCase());                               // (a label maker only does capitals)
    const words = this.h.words || ((t) => t);
    this.plaqueEl.innerHTML = lines.map((l, k) => `<span class="vl${k === 0 ? ' nm' : ''}${k === lines.length - 1 && b.level > 0 ? ' note' : ''}">${esc(words(l))}</span>`).join('');
    this.el.classList.toggle('locked', b.level === 0);
    this.guideText = b.level > 0 ? `Exhibit number ${Number(f.no)}. ${b.name}. ${f.note}` : 'This exhibit has not yet been acquired.';
  }
  _tiers() { return vault.data.tiers || []; }

  // the audio guide (THE VAULT): the collector's note in a grave museum voice, with subtitles
  guide() {
    const text = this.guideText || '';
    this.subEl.textContent = `"${text}"`;
    this.subEl.classList.add('on');
    clearTimeout(this._subT);
    const done = () => { this._subT = setTimeout(() => this.subEl.classList.remove('on'), 1200); };
    try {
      const ss = window.speechSynthesis;
      if (!ss) throw new Error('none');
      ss.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const vs = ss.getVoices().filter((v) => /^en/i.test(v.lang));
      u.voice = vs.find((v) => /en-GB/i.test(v.lang) && /male|daniel|george|arthur|ryan/i.test(v.name)) || vs.find((v) => /en-GB/i.test(v.lang)) || vs.find((v) => /male|david|mark|guy/i.test(v.name)) || vs[0] || null;
      u.rate = T.vault.guideRate; u.pitch = T.vault.guidePitch; u.volume = 1;
      u.onend = done; u.onerror = done;
      ss.speak(u);
      this._subT = setTimeout(() => this.subEl.classList.remove('on'), 4000 + text.length * 90);    // (if the voice never says it is done)
    } catch { this._subT = setTimeout(() => this.subEl.classList.remove('on'), 2500 + text.length * 60); }
    this.h.sound?.play?.('clunk', { gain: 0.35, rate: 1.6 });
  }

  // ---------- the bottle on the turntable ----------
  _clearBottle() {
    const o = this.shown;
    if (!o) return;
    this.holder.remove(o.group);
    o.twinDispose?.();
    o.bottle?.dispose(); o.cap?.dispose(); o.spare?.dispose();
    for (const m of o.mats) m.dispose();
    this.shown = null; this.bottle = null;
  }
  _showBottle(b) {
    this._clearBottle();
    const err = b.level === 3 ? b.error : null;
    const bottle = new Bottle(b.type, { error: err });
    bottle.sealed = true;          // (sealed, and full to the cap: it can be turned upside down)
    const group = new THREE.Group();
    group.add(bottle.group);
    const o = { group, bottle, mats: [], cap: null, spare: null, level: b.level, rise: 0 };
    // its cap (and the spare one stacked on top, for the factory error that has two)
    const cap = this.h.makeCap?.(b.type);
    if (cap) {
      bottle.capSeat.add(cap.group); o.cap = cap;
      if (err?.kind === 'double') { const sp = this.h.makeCap(b.type); sp.group.position.y = CAP_H * 0.97; sp.group.rotation.set(0.07, 0.6, -0.05); cap.body.add(sp.group); o.spare = sp; }
    }
    bottle.contactShadow.visible = true; bottle.glow.visible = b.level > 0;
    // the glass meshes (their materials are the game's: each is copied before it is changed)
    const glass = [];
    bottle.group.traverse((m) => { if (m.isMesh && m.renderOrder >= 2 && m.renderOrder <= 4 && m.geometry === bottle.group.children.find((c) => c.renderOrder === 2)?.geometry) glass.push(m); });
    const own = (m) => { const c = m.material.clone(); o.mats.push(c); m.material = c; return c; };
    if (b.level === 0) {
      // locked: a black silhouette, cap and all
      const black = new THREE.MeshBasicMaterial({ color: 0x050505 });
      o.mats.push(black);
      bottle.group.traverse((m) => { if (m.isMesh || m.isPoints) m.visible = false; });
      if (glass[0]) {
        glass[0].visible = true; glass[0].material = black; glass[0].renderOrder = 0;
        // a faint rim of light round it, so it reads as a shape even on a black wall
        const rimM = new THREE.MeshBasicMaterial({ color: 0x6a6058, side: THREE.BackSide });
        o.mats.push(rimM);
        const rim = new THREE.Mesh(glass[0].geometry, rimM); rim.scale.set(1.035, 1.006, 1.035); rim.renderOrder = -1;
        bottle.group.add(rim);
      }
      cap?.group.traverse((m) => { if (m.isMesh) { m.material = black; m.visible = true; } });
      bottle.contactShadow.visible = true;
      bottle.fill = 0;
    } else {
      for (const m of glass) {
        const c = own(m);
        if (b.level >= 2) { c.envMapIntensity = (c.envMapIntensity ?? 1) * 1.8; if ('clearcoat' in c) c.clearcoat = 1; if ('roughness' in c) c.roughness = Math.min(c.roughness, 0.05); }
      }
      if (b.level === 1) {
        // bronze: a little grubby. A film of grime over the glass, and the labels a shade yellowed
        const gm = new THREE.MeshStandardMaterial({ map: grime(), transparent: true, depthWrite: false, roughness: 1, metalness: 0, opacity: 0.55 });
        o.mats.push(gm);
        const film = new THREE.Mesh(glass[0]?.geometry, gm);
        film.scale.setScalar(1.004); film.renderOrder = 5;
        if (glass[0]) bottle.group.add(film);
        for (const l of bottle.labels) { const c = own(l); c.color = new THREE.Color('#d9ccb0'); }
      } else {
        // silver and gold: polished, with a sheen (gold: a gleam sweeps across now and then)
        const gl = this.gleam.clone(); o.mats.push(gl);
        const sheen = new THREE.Mesh(glass[0]?.geometry, gl);
        sheen.scale.setScalar(1.006); sheen.renderOrder = 6;
        if (glass[0]) bottle.group.add(sheen);
        o.gleam = gl;
      }
    }
    // its middle (it is turned about that)
    const box = new THREE.Box3();
    group.updateMatrixWorld(true);
    bottle.group.traverse((m) => { if (m.isMesh && m.visible && m !== bottle.contactShadow && m !== bottle.glow) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
    o.cy = box.isEmpty() ? 11 : (box.min.y + box.max.y) / 2;
    group.scale.setScalar(0.94);
    this.holder.add(group);
    // a new one arrives standing on the turntable, facing you
    const TB = this.tb; TB.free = false; TB.idle = 0; TB.lift = 0; TB.w.set(0, 0, 0); TB.yawOff = -this.spin.a;
    this.shown = o; this.bottle = bottle;
    this.base?.material && this.base.material !== this.goldMat && (this.baseMat = this.base.material);
    if (this.base) this.base.material = b.level === 3 ? this.goldMat : this.baseMat;
  }

  // ---------- the four displays ----------
  _clearSet() {
    if (this.set) { this.scene.remove(this.set); this.set.traverse((m) => { if (m.isMesh || m.isPoints || m.isLine) { m.geometry?.dispose(); if (!m.material?.userData?.keep) m.material?.dispose?.(); } }); }
    this.set = null; this.fx = null;
    this.base = null; this.baseMat = null;
  }
  _buildSet(tier) {
    this._clearSet();
    this.tier = tier;
    const td = this._tiers()[tier] || {};
    this.tierEl.textContent = td.name || '';
    this.el.className = `on t${tier}`;
    const s = (this.set = new THREE.Group()), fx = (this.fx = { t: 0 });
    this.scene.add(s);
    this.scene.environment = this.h.env?.() || null;
    this.scene.environmentIntensity = [0.35, 0.6, 0.55, 0.45][tier];
    this.scene.fog = null;
    const add = (geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], shadow = true) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot);
      m.receiveShadow = shadow; m.castShadow = shadow; s.add(m); return m;
    };
    const std = (o) => new THREE.MeshStandardMaterial(o);
    this.goldMat = std({ color: '#ffcf5a', metalness: 1, roughness: 0.2, envMapIntensity: 2.4, emissive: '#7a5410', emissiveIntensity: 0.9 });
    s.add(new THREE.HemisphereLight(0xffffff, 0x221a10, [0.3, 0.4, 0.3, 0.2][tier]));
    this.front.color.set(['#ffe6c4', '#fff2e0', '#ffeedd', '#eef3ff'][tier]);
    fx.front = [1.7, 1.5, 1.5, 1.6][tier];
    // the key light on the bottle
    const key = new THREE.SpotLight(0xffffff, 1, 0, 0.42, 0.55, 1.2);
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004;
    key.target.position.set(0, 10, 0);
    s.add(key, key.target);
    fx.key = key;
    // the turntable (its top turns: the spinner sits on it)
    const tt = (top, side, r = 7.5, h = 1.4) => {
      const base = add(new THREE.CylinderGeometry(r, r * 1.03, h, 64), side, [0, -1.5 - h / 2, 0]);
      const plate = add(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 0.35, 64), top, [0, -1.5 + 0.17, 0]);
      this.spinner.add(plate); plate.position.set(0, -1.5 + 0.17, 0);       // (the plate turns with the bottle)
      this.base = base; this.baseMat = side;
      fx.plate = plate;
      return base;
    };
    if (this.fx?.plateOld) this.spinner.remove(this.fx.plateOld);
    for (const c of [...this.spinner.children]) if (c !== this.shown?.group) this.spinner.remove(c);

    if (tier === 0) {
      // SHOEBOX: a bottle in a shoebox, lit by a flashlight taped to the lid
      this.scene.background = new THREE.Color('#0f0a06');
      key.color.set('#ffdca8'); key.intensity = 1800; key.angle = 0.45; key.penumbra = 0.85; key.position.set(13, 27.5, 8);
      const card = std({ map: cardboard(), roughness: 0.95 });
      card.map.repeat.set(2, 1);
      add(new THREE.PlaneGeometry(90, 50), card, [0, -3.2, 0], [-Math.PI / 2, 0, 0]);            // the floor of the box
      add(new THREE.PlaneGeometry(90, 40), card, [0, 16.8, -25]);                                    // the back
      add(new THREE.PlaneGeometry(50, 40), card, [-45, 16.8, 0], [0, Math.PI / 2, 0]);               // the sides
      add(new THREE.PlaneGeometry(50, 40), card, [45, 16.8, 0], [0, -Math.PI / 2, 0]);
      const lid = add(new THREE.PlaneGeometry(92, 52), card, [0, 31, -14], [Math.PI / 2 + 0.38, 0, 0]);
      lid.material = card.clone(); lid.material.side = THREE.DoubleSide;
      // the flashlight, taped to the underside of the lid
      const torch = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 12, 24), std({ color: '#b01d1d', roughness: 0.5 }));
      const head = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 1.5, 3, 24), std({ color: '#1d1d1d', metalness: 0.6, roughness: 0.3 }));
      head.position.y = -7.4;
      const lens = new THREE.Mesh(new THREE.CircleGeometry(2.1, 24), new THREE.MeshBasicMaterial({ color: '#fff2c8' }));
      lens.position.y = -8.95; lens.rotation.x = Math.PI / 2;
      const tape = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3, 0.2), std({ color: '#e2d3a6', roughness: 0.9 }));
      tape.position.set(0, -1, 1.45);
      torch.add(body, head, lens, tape);
      torch.position.set(14, 29.5, 8.5); torch.lookAt(0, 6, 0); torch.rotateX(-Math.PI / 2);
      s.add(torch);
      fx.lens = lens;
      tt(std({ color: '#efeae0', roughness: 1 }), std({ map: cardboard(), roughness: 0.95 }), 7.2, 0.8);
    } else if (tier === 1) {
      // WALL SHELF: a wooden shelf, a mirror behind, a string of Christmas lights
      this.scene.background = new THREE.Color('#1d1712');
      key.color.set('#fff0dc'); key.intensity = 2200; key.angle = 0.5; key.penumbra = 0.7; key.position.set(-10, 50, 40);
      const wall = std({ map: wallTex('wallS', '#cdbb98', 'rgba(255,255,255,.07)'), roughness: 0.9 }); wall.map.repeat.set(6, 4);
      const MZ = -11, MW = 56, MH = 23, MY = 10.5;
      // the wall round the mirror (four pieces, so the mirror is a hole you look through)
      add(new THREE.PlaneGeometry(200, 60), wall, [0, MY + MH / 2 + 30, MZ - 0.05], [0, 0, 0], false);
      add(new THREE.PlaneGeometry(200, 60), wall, [0, MY - MH / 2 - 30, MZ - 0.05], [0, 0, 0], false);
      add(new THREE.PlaneGeometry(80, MH), wall, [-MW / 2 - 40, MY, MZ - 0.05], [0, 0, 0], false);
      add(new THREE.PlaneGeometry(80, MH), wall, [MW / 2 + 40, MY, MZ - 0.05], [0, 0, 0], false);
      const frameM = std({ map: wood('woodL', '#8a5a2b'), roughness: 0.6 });
      for (const [w, h, x, y] of [[MW + 3, 1.6, 0, MY + MH / 2 + 0.8], [MW + 3, 1.6, 0, MY - MH / 2 - 0.8], [1.6, MH, -MW / 2 - 0.8, MY], [1.6, MH, MW / 2 + 0.8, MY]]) add(new THREE.BoxGeometry(w, h, 1), frameM, [x, y, MZ + 0.3]);
      // the glass of the mirror: faint, so what is behind it (the reflection) shows
      const mg = new THREE.MeshPhysicalMaterial({ color: '#cfd8dc', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false });
      add(new THREE.PlaneGeometry(MW, MH), mg, [0, MY, MZ], [0, 0, 0], false);
      // the shelf and its brackets
      const shelfM = std({ map: wood('woodL', '#8a5a2b'), roughness: 0.55 });
      add(new THREE.BoxGeometry(96, 2.6, 26), shelfM, [0, -2.8, MZ + 13]);
      for (const x of [-34, 34]) add(new THREE.BoxGeometry(2, 10, 12), shelfM, [x, -9, MZ + 6]);
      tt(std({ color: '#3b3b3b', roughness: 0.4, metalness: 0.4 }), std({ color: '#262626', roughness: 0.35, metalness: 0.6 }), 7.2, 1.2);
      // the reflection: the room behind the mirror, mirrored (a copy of the bottle is made in _mirror)
      const behind = std({ map: wallTex('wallS2', '#a08e70', 'rgba(255,255,255,.06)'), roughness: 0.9 }); behind.map.repeat.set(6, 4);
      add(new THREE.PlaneGeometry(200, 120), behind, [0, 16, 2 * MZ - 60], [0, 0, 0], false);
      const shelf2 = add(new THREE.BoxGeometry(96, 2.6, 26), shelfM, [0, -2.8, 2 * MZ - (MZ + 13)]);
      shelf2.castShadow = false;
      fx.mirrorZ = MZ;
      { const l = new THREE.PointLight('#ffe8c8', 900, 0, 1.4); l.position.set(10, 30, 2 * MZ - 40); s.add(l); }
      // the Christmas lights, along the top of the mirror and down its sides, and their reflection
      const pts = [];
      for (let i = 0; i <= 24; i++) { const k = i / 24, x = -MW / 2 - 3 + k * (MW + 6); pts.push(new THREE.Vector3(x, MY + MH / 2 + 2.5 - Math.sin(k * Math.PI * 4) ** 2 * 3, MZ + 2)); }
      const curve = new THREE.CatmullRomCurve3(pts);
      add(new THREE.TubeGeometry(curve, 120, 0.12, 6), std({ color: '#1d3a1d', roughness: 0.6 }), [0, 0, 0], [0, 0, 0], false);
      const cols = ['#ff2a2a', '#30d050', '#3a7bff', '#ffcc22', '#ff7a1a', '#c040ff'];
      fx.bulbs = [];
      for (let i = 0; i < 22; i++) {
        const p = curve.getPoint((i + 0.5) / 22), c = cols[i % cols.length];
        const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.2, roughness: 0.3 });
        const bulb = add(new THREE.SphereGeometry(0.55, 12, 8), m, [p.x, p.y - 0.7, p.z], [0, 0, 0], false);
        bulb.scale.set(0.8, 1.4, 0.8);
        fx.bulbs.push({ m, ph: Math.random() * 6, sp: 0.5 + Math.random() * 1.5 });
        const twin = add(new THREE.SphereGeometry(0.55, 12, 8), m, [p.x, p.y - 0.7, 2 * MZ - p.z], [0, 0, 0], false);
        twin.scale.copy(bulb.scale);
      }
      fx.glows = [];
      for (const [x, c] of [[-20, '#ff4040'], [0, '#40ff70'], [20, '#4080ff']]) { const l = new THREE.PointLight(c, 60, 40, 1.6); l.position.set(x, MY + MH / 2, MZ + 4); s.add(l); fx.glows.push(l); }
    } else if (tier === 2) {
      // CURIO CABINET: glass doors that swing open, red velvet, the hum of the cabinet light
      this.scene.background = new THREE.Color('#120c0a');
      key.color.set('#ffe9c4'); key.intensity = 1900; key.angle = 0.5; key.penumbra = 0.8; key.position.set(0, 33, 6);
      key.distance = 0;
      const outer = std({ map: wallTex('wallC', '#2b1a14', 'rgba(255,200,150,.03)'), roughness: 0.9 }); outer.map.repeat.set(5, 3);
      add(new THREE.PlaneGeometry(240, 160), outer, [0, 20, -14], [0, 0, 0], false);
      const vel = new THREE.MeshPhysicalMaterial({ map: velvet(), roughness: 0.95, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff5c70') });
      vel.map.repeat.set(3, 2);
      const W = 44, H = 38, D = 24, Y0 = -3.2, Z0 = -12;
      const cab = std({ map: wood('woodD', '#3d1f0e'), roughness: 0.45 });
      add(new THREE.PlaneGeometry(W, H), vel, [0, Y0 + H / 2, Z0 + 0.1], [0, 0, 0], false);                       // velvet back
      add(new THREE.PlaneGeometry(W, D), vel, [0, Y0 + 0.05, Z0 + D / 2], [-Math.PI / 2, 0, 0]);                  // velvet floor
      add(new THREE.BoxGeometry(W + 4, 2, D + 2), cab, [0, Y0 - 1, Z0 + D / 2]);                                    // the cabinet: floor, roof, sides
      add(new THREE.BoxGeometry(W + 4, 2.4, D + 2), cab, [0, Y0 + H + 1.2, Z0 + D / 2]);
      add(new THREE.BoxGeometry(2, H, D + 2), cab, [-W / 2 - 1, Y0 + H / 2, Z0 + D / 2]);
      add(new THREE.BoxGeometry(2, H, D + 2), cab, [W / 2 + 1, Y0 + H / 2, Z0 + D / 2]);
      add(new THREE.BoxGeometry(W + 8, 6, D + 4), cab, [0, Y0 - 5, Z0 + D / 2]);                                    // its stand
      // the light strip under the roof
      const strip = add(new THREE.BoxGeometry(W - 6, 0.5, 1.2), new THREE.MeshBasicMaterial({ color: '#fff1cf' }), [0, Y0 + H - 0.4, Z0 + 4], [0, 0, 0], false);
      fx.strip = strip;
      tt(vel, std({ color: '#b58b3a', metalness: 1, roughness: 0.3 }), 7.2, 1.4);
      // the glass doors, hinged at the sides: they swing open as you arrive
      const glassM = new THREE.MeshPhysicalMaterial({ color: '#dfe9ec', transparent: true, opacity: 0.14, roughness: 0.02, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
      const muntin = std({ map: wood('woodD', '#3d1f0e'), roughness: 0.45 });
      fx.doors = [];
      for (const side of [-1, 1]) {
        const hinge = new THREE.Group(); hinge.position.set(side * W / 2, Y0 + H / 2, Z0 + D + 0.5);
        const door = new THREE.Group(); door.position.x = -side * W / 4; hinge.add(door);
        door.add(new THREE.Mesh(new THREE.PlaneGeometry(W / 2 - 0.6, H - 0.6), glassM));
        for (const [w, h, x, y] of [[W / 2, 1.2, 0, H / 2 - 0.6], [W / 2, 1.2, 0, -H / 2 + 0.6], [1.2, H, -W / 4 + 0.6, 0], [1.2, H, W / 4 - 0.6, 0], [W / 2, 0.6, 0, 4]]) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.8), muntin); m.position.set(x, y, 0); m.castShadow = true; door.add(m);
        }
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), std({ color: '#c9a04a', metalness: 1, roughness: 0.25 })); knob.position.set(-side * (W / 4 - 2), 0, 0.8); door.add(knob);
        s.add(hinge); fx.doors.push({ hinge, side });
      }
      fx.doorT = 0;
    } else {
      // THE VAULT: a museum room. A plinth under a cold light, velvet ropes, sweeping red laser beams, a security camera
      // that follows you, fog along the floor, and an audio guide
      this.scene.background = new THREE.Color('#07080b');
      key.color.set('#e8f0ff'); key.intensity = 2600; key.angle = 0.3; key.penumbra = 0.5; key.position.set(0, 70, 14);
      const FL = -16;
      const floorM = std({ color: '#0d0e12', roughness: 0.22, metalness: 0.3 });
      add(new THREE.PlaneGeometry(300, 200), floorM, [0, FL, 0], [-Math.PI / 2, 0, 0]);
      const wallM = std({ map: wallTex('wallV', '#3a3f4c', 'rgba(255,255,255,.03)'), roughness: 0.8 }); wallM.map.repeat.set(8, 3);
      { const w = new THREE.SpotLight('#c8d4ff', 2600, 0, 0.38, 0.9, 1.3); w.position.set(0, 10, 40); w.target.position.set(0, 18, -40); s.add(w, w.target); }
      add(new THREE.PlaneGeometry(300, 140), wallM, [0, FL + 70, -40], [0, 0, 0], false);
      // the plinth
      const marble = std({ color: '#e9e6df', roughness: 0.35 });
      add(new THREE.BoxGeometry(18, -FL - 3.2 + 0.0, 18), marble, [0, (FL + -3.2) / 2, 0]);
      add(new THREE.BoxGeometry(20, 1, 20), marble, [0, -3.2 - 0.0, 0]);
      tt(std({ color: '#1a1a1a', roughness: 0.3 }), std({ color: '#141414', roughness: 0.25, metalness: 0.5 }), 7.2, 1.2);
      // velvet ropes on brass posts, in front
      const brass = std({ color: '#c9a04a', metalness: 1, roughness: 0.28 });
      const rope = new THREE.MeshPhysicalMaterial({ color: '#7a0b16', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#ff6070') });
      const posts = [[-34, 24], [34, 24]];      // (two, with one rope low between them: nothing stands in front of the plinth)
      for (const [x, z] of posts) {
        add(new THREE.CylinderGeometry(0.7, 0.9, 16, 16), brass, [x, FL + 8, z]);
        add(new THREE.CylinderGeometry(3.2, 3.6, 1, 24), brass, [x, FL + 0.5, z]);
        add(new THREE.SphereGeometry(1.3, 16, 12), brass, [x, FL + 16.5, z]);
      }
      for (let i = 0; i < posts.length - 1; i++) {
        const [x0, z0] = posts[i], [x1, z1] = posts[i + 1];
        const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, FL + 15.5, z0), new THREE.Vector3((x0 + x1) / 2, FL + 4, (z0 + z1) / 2 + 3), new THREE.Vector3(x1, FL + 15.5, z1));
        add(new THREE.TubeGeometry(c, 40, 0.55, 8), rope);
      }
      // the laser beams: thin red lines (and a softer glow round each) that sweep slowly across the room
      fx.lasers = [];
      const beamM = new THREE.MeshBasicMaterial({ color: '#ff1a1a', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const glowM = new THREE.MeshBasicMaterial({ color: '#ff2020', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false });
      for (let i = 0; i < 5; i++) {
        const piv = new THREE.Group();
        piv.position.set(i % 2 ? 70 : -70, FL + 4 + i * 7, -20 + i * 9);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 220, 6), beamM); beam.rotation.z = Math.PI / 2; beam.position.x = (i % 2 ? -1 : 1) * 110;
        const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 220, 8), glowM); glow.rotation.z = Math.PI / 2; glow.position.x = beam.position.x;
        piv.add(beam, glow); s.add(piv);
        fx.lasers.push({ piv, ph: i * 1.7, sp: 0.18 + i * 0.05, amp: 0.16 + (i % 3) * 0.05, base: (i % 2 ? 1 : -1) * 0.05 });
      }
      // fog along the floor: layers of cloud drifting past each other
      fx.fog = [];
      for (let i = 0; i < 4; i++) {
        const t = fogTex().clone(); t.needsUpdate = true; t.repeat.set(2, 1);
        const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: '#9aa4b8' });
        const p = add(new THREE.PlaneGeometry(220, 60), m, [0, FL + 0.6 + i * 1.4, 10 - i * 8], [-Math.PI / 2 + 0.06, 0, 0], false);
        p.renderOrder = 7;
        fx.fog.push({ t, sp: (i % 2 ? 1 : -1) * (0.008 + i * 0.004) });
      }
      // the security camera, high on the wall: it turns to follow the pointer, its light blinks
      const cam = new THREE.Group();
      const camM = std({ color: '#dcdcd6', roughness: 0.5 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(4, 3.2, 9), camM); box.position.z = 2.5;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.5, 10), camM); hood.position.set(0, 1.85, 2.8);
      const lensM = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1, 16), std({ color: '#111', roughness: 0.1, metalness: 0.5 })); lensM.rotation.x = Math.PI / 2; lensM.position.z = 7.3;
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2020' })); led.position.set(1.3, -0.9, 7);
      cam.add(box, hood, lensM, led);
      const mount = new THREE.Group(); mount.position.set(-40, 22, -30);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 6, 8), camM); arm.position.y = 3;
      mount.add(arm, cam); s.add(mount);
      fx.secCam = cam; fx.led = led;
    }
    this._music?.();
    this._music = this.h.sound?.vaultMusic?.(tier) || null;
  }

  // the wall shelf's mirror: a copy of the bottle on show, reflected (made again whenever the bottle changes)
  _mirror() {
    const o = this.shown;
    if (this.tier !== 1 || !o || o.twin || o.level === 0) return;
    const twin = new Bottle(this.brands[this.sel].type, { error: o.level === 3 ? this.brands[this.sel].error : null });
    twin.sealed = true;
    const cap = this.h.makeCap?.(this.brands[this.sel].type);
    if (cap) twin.capSeat.add(cap.group);
    twin.contactShadow.visible = false; twin.glow.visible = false;
    // (held the same way as the real one, through the looking glass: the mirror turns it round front to back)
    const inner = new THREE.Group(); inner.add(twin.group);
    const g = new THREE.Group(); g.scale.set(1, 1, -1); g.add(inner);
    this.scene.add(g);
    o.twin = { g, inner, bottle: twin, cap };
    const dispose = () => { this.scene.remove(g); twin.dispose(); cap?.dispose(); };
    o.twinDispose = dispose;
  }

  // ---------- input: turn it, come closer ----------
  _input() {
    const st = this.stageEl;
    st.addEventListener('pointerdown', (e) => {
      try { st.setPointerCapture?.(e.pointerId); } catch { /* (a pointer the browser no longer has) */ }
      this.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.ptr.size === 1) { this.spin.drag = true; this.spin.lastX = e.clientX; this.spin.lastY = e.clientY; this.spin.lastT = performance.now(); this.tb.w.set(0, 0, 0); }
      else if (this.ptr.size === 2) { this.spin.drag = false; const [a, b] = [...this.ptr.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.zoomTo }; }
    });
    const up = (e) => {
      this.ptr.delete(e.pointerId);
      if (this.ptr.size < 2) this.pinch = null;
      if (this.ptr.size === 0) this.spin.drag = false;
      else if (this.ptr.size === 1) { const p = [...this.ptr.values()][0]; this.spin.drag = true; this.spin.lastX = p.x; this.spin.lastY = p.y; this.spin.lastT = performance.now(); }
    };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('pointermove', (e) => {
      const r = this.el.getBoundingClientRect();
      this.look.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
      if (!this.ptr.has(e.pointerId)) return;
      this.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pinch && this.ptr.size >= 2) {
        const [a, b] = [...this.ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        this.zoomTo = clamp(this.pinch.z + (d - this.pinch.d) / Math.max(120, r.height * 0.6), 0, 1);
      } else if (this.spin.drag) {
        // it turns the way you push it: across turns it round, up and down tips it over (about the middle of it)
        const now = performance.now(), dx = e.clientX - this.spin.lastX, dy = e.clientY - this.spin.lastY, dt = Math.max(0.008, (now - this.spin.lastT) / 1000);
        const ang = (Math.hypot(dx, dy) / Math.max(200, r.width * 0.5)) * Math.PI * T.vault.dragSpin, TB = this.tb;
        if (ang > 0) {
          _v.set(dy, dx, 0).normalize().applyQuaternion(this.camera.quaternion);
          TB.q.premultiply(_q.setFromAxisAngle(_v, ang));
          TB.w.multiplyScalar(0.5).addScaledVector(_v, (0.5 * ang) / dt);
          TB.free = true; TB.idle = 0;
        }
        this.spin.lastX = e.clientX; this.spin.lastY = e.clientY; this.spin.lastT = now;
      }
    });
    st.addEventListener('wheel', (e) => { e.preventDefault(); this.zoomTo = clamp(this.zoomTo - Math.sign(e.deltaY) * 0.12, 0, 1); }, { passive: false });
  }

  // ---------- every frame while it is open ----------
  frame(dt) {
    if (!this.isOpen) return;
    const R = this.h.renderer(), fx = this.fx || {};
    this.t += dt; fx.t = (fx.t || 0) + dt;
    const size = R.getSize(new THREE.Vector2());
    this.camera.aspect = size.x / Math.max(1, size.y);
    if (this.camera.fov !== T.vault.fov) this.camera.fov = T.vault.fov;
    // the turntable keeps up its slow spin; the bottle stands on it and turns with it, unless you have it in hand
    const S = this.spin, TB = this.tb;
    S.v += (T.vault.spin - S.v) * (1 - Math.exp(-dt * T.vault.spinEase)); S.a += S.v * dt;
    this.spinner.rotation.y = S.a;
    let tilt = 0;
    if (TB.free && !S.drag) {
      // let go: it carries on turning a little, then is still; left alone a while, it stands itself back up
      const w = TB.w.length();
      if (w > 1e-4) TB.q.premultiply(_q.setFromAxisAngle(_v.copy(TB.w).divideScalar(w), w * dt));
      TB.w.multiplyScalar(Math.exp(-dt * 3));
      TB.idle += dt;
      if (TB.idle > T.vault.settle) {
        _v.set(0, 0, 1).applyQuaternion(TB.q);
        const yaw = Math.hypot(_v.x, _v.z) > 0.05 ? Math.atan2(_v.x, _v.z) : S.a + TB.yawOff;      // (facing whichever way it faces now)
        _q.setFromEuler(_e.set(0, yaw, 0));
        TB.q.slerp(_q, 1 - Math.exp(-dt * 3.5));
        tilt = TB.q.angleTo(_q);
        if (tilt < 0.01) { TB.q.copy(_q); TB.free = false; TB.yawOff = yaw - S.a; }
      } else tilt = 1;
    } else if (TB.free) tilt = 1;
    if (!TB.free) TB.q.setFromEuler(_e.set(0, S.a + TB.yawOff, 0));
    // lifted off the turntable while it is turned about, so it never goes through it
    TB.lift += (Math.min(1, tilt / 0.25) - TB.lift) * (1 - Math.exp(-dt * 6));
    this.holder.quaternion.copy(TB.q);
    // the camera: the whole bottle, or in close on the label
    this.zoom += (this.zoomTo - this.zoom) * (1 - Math.exp(-dt * 7));
    const z = smooth(this.zoom), narrow = this.camera.aspect < 1.5;
    const far = T.vault.camFar * (narrow ? 1.1 : 1), dist = THREE.MathUtils.lerp(far, clamp(T.vault.zoomNear, 8, far), z), ty = THREE.MathUtils.lerp(4.2, 6.8, z);
    this.camera.position.set(0, ty + dist * 0.13, dist);
    this.camera.lookAt(0, ty, 0);
    this.camera.updateProjectionMatrix();
    this.el.classList.toggle('close', this.zoom > 0.45);
    this.front.position.set(this.camera.position.x + 10, this.camera.position.y + 12, this.camera.position.z);
    this.front.target.position.set(0, 8, 0);
    this.front.intensity = (fx.front ?? 1.5) * T.vault.frontLight;
    // the bottle on show: it rises onto the turntable, its bubbles go on rising
    const o = this.shown;
    if (o) {
      o.rise = Math.min(1, o.rise + dt / 0.45);
      const k = smooth(o.rise);
      o.group.scale.setScalar(0.94 * (0.92 + 0.08 * k));
      const cyS = o.cy * o.group.scale.y;
      o.group.position.y = -cyS - (1 - k) * 2;
      this.holder.position.set(0, -1.5 + cyS + TB.lift * T.vault.lift, 0);
      // its shadow and the glow on the turntable stay with the turntable: gone while it is up in the air
      o.bottle.contactShadow.visible = TB.lift < 0.05; o.bottle.glow.visible = o.level > 0 && TB.lift < 0.05;
      if (o.level > 0) o.bottle.update(dt);
      else { o.bottle.contactShadow.material.opacity = 0.6; }
      if (o.gleam) {
        const U = o.gleam.uniforms;
        if (o.level === 3) {
          const every = Math.max(1.5, T.vault.gleamEvery), ph = (this.t % every) / 1.1;
          U.pos.value = ph < 1 ? THREE.MathUtils.lerp(-14, 40, ph) : -100; U.width.value = 2.4; U.strength.value = 1.6; U.color.value.set('#fff1c4');
        } else { U.pos.value = 12 + 13 * Math.sin(this.t * 0.45); U.width.value = 6; U.strength.value = 0.16; U.color.value.set('#e8f2ff'); }
      }
      if (this.tier === 1 && !o.twin && o.level > 0) this._mirror();
      if (o.twin) {
        const h = this.holder, q = TB.q, t = o.twin;
        t.g.position.set(h.position.x, h.position.y, 2 * this.fx.mirrorZ - h.position.z);
        t.g.quaternion.set(-q.x, -q.y, q.z, q.w);
        t.inner.position.copy(o.group.position); t.inner.scale.copy(o.group.scale);
        t.bottle.update(dt);
      }
    }
    // the display itself
    if (this.tier === 0 && fx.key) { const f = 1 - 0.06 * Math.max(0, Math.sin(this.t * 13) * Math.sin(this.t * 3.1)) - (Math.random() < 0.004 ? 0.4 : 0); fx.key.intensity = 1800 * f; }
    if (fx.bulbs) for (const b of fx.bulbs) b.m.emissiveIntensity = 0.6 + 1.8 * (0.5 + 0.5 * Math.sin(this.t * b.sp + b.ph));
    if (fx.glows) fx.glows.forEach((l, i) => { l.intensity = 40 + 30 * Math.sin(this.t * (0.7 + i * 0.3) + i); });
    if (fx.doors) {
      fx.doorT = Math.min(1, fx.doorT + dt / 1.6);
      const k = smooth(clamp((fx.doorT - 0.15) / 0.85, 0, 1));
      for (const d of fx.doors) d.hinge.rotation.y = d.side * k * 1.3;
      if (fx.strip) fx.strip.material.color.setScalar(0.92 + 0.08 * Math.sin(this.t * 120));     // (the hum, in light)
    }
    if (fx.lasers) for (const l of fx.lasers) { l.piv.rotation.z = l.base + l.amp * Math.sin(this.t * l.sp + l.ph); l.piv.rotation.y = 0.25 * Math.sin(this.t * l.sp * 0.6 + l.ph); }
    if (fx.fog) for (const f of fx.fog) f.t.offset.x += f.sp * dt * 2;
    if (fx.secCam) {
      // it looks at where the pointer is, out in front of the plinth
      const p = new THREE.Vector3(this.look.x, this.look.y, 0.5).unproject(this.camera);
      const dir = p.sub(this.camera.position).normalize(), at = this.camera.position.clone().addScaledVector(dir, 70);
      const m = fx.secCam.parent, local = m.worldToLocal(at.clone());
      const yaw = Math.atan2(local.x, local.z), pitch = Math.atan2(-local.y, Math.hypot(local.x, local.z));
      fx.secCam.rotation.y += (clamp(yaw, -1.2, 1.4) - fx.secCam.rotation.y) * (1 - Math.exp(-dt * 3));
      fx.secCam.rotation.x += (clamp(pitch, -0.2, 1.1) - fx.secCam.rotation.x) * (1 - Math.exp(-dt * 3));
      fx.led.visible = (this.t % 1.4) < 0.7;
    }
    R.render(this.scene, this.camera);
  }
}
