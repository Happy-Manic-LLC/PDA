// Metal crown cap: procedural fluted shell that can bend, a printed liner underneath.
import * as THREE from 'three';
import { printCap } from './dotmatrix.js';
import { T } from './tuning.js';

export const CAP_R = 1.6;      // skirt radius (cm)
export const CAP_H = 0.62;     // height (cm)
const LINER_R = 1.3;
const FLUTES = 21;

// Where things are on reference/Text-free six-view metal bottle-cap sheet.png (as fractions of the image).
const SHEET = {
  top: { cx: 302 / 1671, cy: 240 / 941, r: 214 / 1671 },     // outer crimp radius
  liner: { cx: 298 / 1671, cy: 699 / 941, r: 166 / 1671 },   // cream liner radius
};

let BASE = null;
function baseGeometry() {
  if (BASE) return BASE;
  const NA = FLUTES * 8;
  const h = CAP_H;
  const prof = [
    [0, h], [0.4, h], [0.8, h], [1.05, h - 0.01], [1.2, h - 0.04], [1.3, h - 0.1], [1.36, h - 0.18],
    [1.4, h - 0.26], [1.45, 0.26], [1.5, 0.15], [1.55, 0.07], [1.58, 0.0],
  ];
  const pos = [], uv = [], idx = [];
  for (let j = 0; j < prof.length; j++) {
    const [r0, y0] = prof[j];
    const skirt = Math.max(0, Math.min(1, (h - 0.12 - y0) / (h - 0.12)));
    for (let i = 0; i <= NA; i++) {
      const a = (i / NA) * Math.PI * 2;
      const c = Math.cos(a * FLUTES);
      const pleat = Math.sign(c) * Math.pow(Math.abs(c), 0.55);
      const r = r0 + (r0 > 1.3 ? pleat * 0.085 * Math.pow(skirt, 0.7) : 0);
      const y = y0 + (j === prof.length - 1 ? c * 0.025 : 0);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      pos.push(x, y, z);
      uv.push(0.5 + x / (2 * CAP_R * 1.02), 0.5 - z / (2 * CAP_R * 1.02));
    }
  }
  const row = NA + 1;
  for (let j = 0; j < prof.length - 1; j++) {
    for (let i = 0; i < NA; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const liner = new THREE.CircleGeometry(LINER_R, 64);
  liner.rotateX(Math.PI / 2);   // face down (-y); texture "up" points to +z
  liner.translate(0, h - 0.07, 0);
  BASE = { shell: g, liner };
  return BASE;
}

let MATS = null;
function materials(sheet) {
  if (MATS) return MATS;
  // top map cropped from the reference sheet
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d');
  const W = sheet.width, H = sheet.height;
  const t = SHEET.top, r = t.r * W;
  x.fillStyle = '#a89a86'; x.fillRect(0, 0, 1024, 1024);
  x.drawImage(sheet, t.cx * W - r, t.cy * H - r, r * 2, r * 2, 0, 0, 1024, 1024);
  const topTex = new THREE.CanvasTexture(c);
  topTex.colorSpace = THREE.SRGBColorSpace; topTex.anisotropy = 8;
  const outer = new THREE.MeshStandardMaterial({ map: topTex, metalness: 0.75, roughness: 0.32, envMapIntensity: 1.2 });
  const inner = new THREE.MeshStandardMaterial({ color: 0xbfb19a, metalness: 0.8, roughness: 0.35, side: THREE.BackSide });
  MATS = { outer, inner, sheet };
  return MATS;
}

// A brand's cap: the same crown, with the kit's round cap-top picture printed on the flat of the top.
// (The underside is untouched: that is where the prize text goes.)
// A rusty cap is the same again with rust over it, with or without a picture.
const PRINTED = new Map();      // picture (or PLAIN) -> [clean, rusty], each { mat, canvas, tex, orm, ormTex, size, pic, rust }
const PLAIN = {};
function drawPrint(p) {
  const pic = p.pic, m = MATS, S = 1024, x = p.canvas.getContext('2d');
  const W = m.sheet.width, H = m.sheet.height, t = SHEET.top, r = t.r * W;
  const metal = () => x.drawImage(m.sheet, t.cx * W - r, t.cy * H - r, r * 2, r * 2, 0, 0, S, S);
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  x.fillStyle = '#a89a86'; x.fillRect(0, 0, S, S);
  metal();
  const R = (T.labels.capPrint / (CAP_R * 1.02)) * (S / 2);     // the shell's texture runs out to 1.02 cap radii
  if (pic) {
    x.save();
    x.beginPath(); x.arc(S / 2, S / 2, R, 0, Math.PI * 2); x.clip();
    x.drawImage(pic, S / 2 - R, S / 2 - R, R * 2, R * 2);
    // a little of the metal's wear over the paint
    x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.3;
    metal();
    x.restore();
  }
  if (p.rust) {
    // rust: brown over everything, thickest round the crimped edge, in blotches, with pits
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    x.save();
    x.globalCompositeOperation = 'multiply'; x.globalAlpha = 1;
    const ring = x.createRadialGradient(S / 2, S / 2, S * 0.16, S / 2, S / 2, S * 0.5);
    ring.addColorStop(0, 'rgb(232,206,176)'); ring.addColorStop(0.5, 'rgb(214,150,96)'); ring.addColorStop(1, 'rgb(150,80,40)');
    x.fillStyle = ring; x.fillRect(0, 0, S, S);
    x.globalCompositeOperation = 'source-over';
    const cols = ['176,82,24', '204,112,38', '112,48,18', '224,138,56', '150,62,20'];
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI * 2, rr = S * 0.5 * Math.sqrt(0.06 + 0.94 * rnd()), px = S / 2 + Math.cos(a) * rr, py = S / 2 + Math.sin(a) * rr;
      const r = S * (0.012 + 0.07 * rnd() * rnd()), c = cols[i % 5], al = (0.3 + 0.55 * rnd()) * (0.5 + 0.5 * (rr / (S * 0.5)));
      const gr = x.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, `rgba(${c},${al.toFixed(3)})`); gr.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = gr; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(52,24,12,${(0.15 + 0.4 * rnd()).toFixed(3)})`; x.fillRect(S * rnd(), S * rnd(), 1 + 2.5 * rnd(), 1 + 2.5 * rnd()); }
    x.restore();
  }
  p.tex.needsUpdate = true;
  // paint is not as shiny or as mirror-like as bare metal (green = roughness, blue = metalness)
  const o = p.orm.getContext('2d');
  o.fillStyle = 'rgb(0,163,255)'; o.fillRect(0, 0, 256, 256);
  const g = o.createRadialGradient(128, 128, R / 4 - 3, 128, 128, R / 4 + 1);
  g.addColorStop(0, 'rgb(0,235,70)'); g.addColorStop(1, 'rgba(0,235,70,0)');
  if (pic) { o.fillStyle = g; o.fillRect(0, 0, 256, 256); }
  if (p.rust) { o.globalAlpha = 0.85; o.fillStyle = 'rgb(0,236,40)'; o.fillRect(0, 0, 256, 256); o.globalAlpha = 1; }   // rust is rough, not shiny
  p.ormTex.needsUpdate = true;
  p.size = T.labels.capPrint;
}
function printedTop(pic, rust = false) {
  const key = pic || PLAIN, at = rust ? 1 : 0;
  let pair = PRINTED.get(key);
  if (!pair) PRINTED.set(key, pair = [null, null]);
  let p = pair[at];
  if (!p) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1024;
    const orm = document.createElement('canvas'); orm.width = orm.height = 256;
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const ormTex = new THREE.CanvasTexture(orm);
    const mat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.75, roughness: 0.5, metalnessMap: ormTex, roughnessMap: ormTex, envMapIntensity: 1.2 });
    p = pair[at] = { mat, canvas, tex, orm, ormTex, size: -1, pic, rust };
  }
  if (p.size !== T.labels.capPrint) drawPrint(p);
  return p.mat;
}
/** the Labels slider for the cap print moved: print the tops again */
export function reprintTops() {
  for (const pair of PRINTED.values()) for (const p of pair) if (p && p.size !== T.labels.capPrint) drawPrint(p);
}

// A note in pen in place of the print: shaky ballpoint capitals, gone over twice.
function penNote(x, lines, S, seed = (Math.random() * 1e9) | 0) {
  let s = seed | 0;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rs = () => rnd() * 2 - 1;
  const longest = Math.max(1, ...lines.map((l) => l.length));
  const px = Math.min(S * 0.30, (S * 0.74) / (longest * 0.62), (S * 0.62) / (lines.length * 1.15));
  x.save();
  x.translate(S / 2, S / 2); x.rotate(-0.09 + rs() * 0.05);
  x.font = `${Math.round(px)}px "Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Sans MS", cursive`;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = x.lineCap = 'round';
  lines.forEach((line, li) => {
    const y = (li - (lines.length - 1) / 2) * px * 1.15;
    const step = px * 0.66, x0 = -((line.length - 1) * step) / 2;
    [...line].forEach((ch, ci) => {
      x.save();
      x.translate(x0 + ci * step + rs() * px * 0.03, y + rs() * px * 0.05 + ci * px * 0.02);
      x.rotate(rs() * 0.09);
      // the pen went over it more than once, not quite in the same place
      for (let k = 0; k < 3; k++) {
        x.strokeStyle = `rgba(22,34,120,${0.5 + rnd() * 0.3})`; x.lineWidth = px * (0.045 + rnd() * 0.035);
        x.strokeText(ch, rs() * px * 0.02, rs() * px * 0.02);
      }
      x.fillStyle = 'rgba(22,34,120,.55)'; x.fillText(ch, 0, 0);
      x.restore();
    });
  });
  // underlined, hard
  const w = longest * px * 0.66;
  for (let k = 0; k < 2; k++) {
    x.strokeStyle = `rgba(22,34,120,${0.55 + rnd() * 0.25})`; x.lineWidth = px * 0.05;
    x.beginPath();
    const yb = (lines.length / 2) * px * 1.15 - px * 0.12 + k * px * 0.09;
    x.moveTo(-w * 0.52 + rs() * px * 0.1, yb + rs() * px * 0.04);
    x.quadraticCurveTo(rs() * w * 0.2, yb + px * 0.12 * rs(), w * 0.5 + rs() * px * 0.1, yb - px * 0.06 + rs() * px * 0.05);
    x.stroke();
  }
  x.restore();
}

// look: how the cap writer's state shows in the print, { style, power, blocks } (see printCap), or nothing
export function linerCanvas(sheet, lines, size, flaw, smudged, contrast = 1, handwritten = false, look = null) {
  const S = 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  const W = sheet.width, H = sheet.height;
  const l = SHEET.liner, r = l.r * W;
  x.fillStyle = '#e8dfc9'; x.fillRect(0, 0, S, S);
  x.drawImage(sheet, l.cx * W - r, l.cy * H - r, r * 2, r * 2, 0, 0, S, S);
  if (lines && lines.length) {
    // a slightly paler liner under the print so the ink reads
    const lift = 0.16 * Math.min(contrast, 2);
    if (lift > 0) {
      const gr = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2 * 0.9);
      gr.addColorStop(0, `rgba(250,244,228,${lift})`); gr.addColorStop(1, 'rgba(250,244,228,0)');
      x.fillStyle = gr; x.fillRect(0, 0, S, S);
    }
    if (handwritten) penNote(x, lines.map((l) => String(l).toUpperCase()), S);
    else printCap(x, lines, { cx: S / 2, cy: S / 2, r: S / 2 * 0.96, size, flaw, smudged, contrast, ...(look || {}) });
  }
  return c;
}

export class Cap {
  /** entry: { lines: [...], size: 'big'|'small', smudged? }. top: a round picture to print on the top (a kit's cap top), or nothing. rust: a rusty cap. */
  constructor(sheet, entry, flaw = 0.5, top = null, { rust = false } = {}) {
    const base = baseGeometry();
    const m = materials(sheet);
    this.entry = entry;
    this.geo = base.shell.clone();
    this.basePos = Float32Array.from(this.geo.attributes.position.array);
    this.linerGeo = base.liner.clone();
    this.linerBase = Float32Array.from(this.linerGeo.attributes.position.array);
    this.linerTex = new THREE.CanvasTexture(linerCanvas(sheet, entry.lines, entry.size, flaw, entry.smudged, entry.contrast ?? 1, entry.handwritten));
    this.linerTex.colorSpace = THREE.SRGBColorSpace; this.linerTex.anisotropy = 8;
    this.linerMat = new THREE.MeshStandardMaterial({ map: this.linerTex, roughness: 0.75, metalness: 0 });

    this.group = new THREE.Group();     // positioned/rotated by the game
    this.body = new THREE.Group();      // local wobble/tilt
    this.group.add(this.body);
    const outer = new THREE.Mesh(this.geo, top || rust ? printedTop(top, rust) : m.outer);
    const inner = new THREE.Mesh(this.geo, m.inner);
    const liner = new THREE.Mesh(this.linerGeo, this.linerMat);
    outer.castShadow = inner.castShadow = true;
    this.body.add(outer, inner, liner);
    this.meshes = [outer, inner, liner];
    this.bend = 0; this.bendAngle = 0;
    this._applied = -1;
  }

  /** amount 0..~1.5, angle: direction (radians, cap-local, 0 = +x) of the edge being pried. */
  setBend(amount, angle) {
    if (Math.abs(amount - this._applied) < 1e-4 && angle === this.bendAngle) return;
    this.bend = amount; this.bendAngle = angle; this._applied = amount;
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const deform = (src, attr) => {
      const p = attr.array;
      for (let i = 0; i < p.length; i += 3) {
        const x = src[i], y = src[i + 1], z = src[i + 2];
        const t = (x * dx + z * dz) / CAP_R;               // -1 far edge .. 1 pried edge
        let w = Math.max(0, (t + 0.15) / 1.15); w = w * w * (3 - 2 * w); w *= w;
        const low = 1 - y / CAP_H;                           // skirt bottom = 1
        const lift = amount * 0.5 * w;
        const flare = amount * 0.28 * w * low;
        const rr = Math.hypot(x, z) || 1;
        p[i] = x + dx * flare * 0.6 + (x / rr) * flare * 0.4;
        p[i + 1] = y + lift + amount * 0.12 * w * low;
        p[i + 2] = z + dz * flare * 0.6 + (z / rr) * flare * 0.4;
      }
      attr.needsUpdate = true;
    };
    deform(this.basePos, this.geo.attributes.position);
    deform(this.linerBase, this.linerGeo.attributes.position);
    this.geo.computeVertexNormals();
    this.geo.computeBoundingSphere();
  }

  // A different message under the same cap (nobody has seen the liner yet): print it afresh.
  reprint(sheet, entry, flaw = 0.5) {
    const c = this.linerTex.image;
    c.getContext('2d').drawImage(linerCanvas(sheet, entry.lines, entry.size, flaw, entry.smudged, entry.contrast ?? 1, entry.handwritten, entry.look), 0, 0, c.width, c.height);
    this.linerTex.needsUpdate = true;
  }

  // Foam-over: soda soaks the liner and dries into a brown sugar stain, the print run until it can't be read.
  // (Brown like a spilt drink, never red: red blotches read as blood.)
  ruin() {
    const c = this.linerTex.image, x = c.getContext('2d'), S = c.width;
    const copy = document.createElement('canvas'); copy.width = copy.height = S;
    copy.getContext('2d').drawImage(c, 0, 0);
    x.save();
    x.filter = 'blur(7px)';
    x.drawImage(copy, 0, 0);
    x.filter = 'none';
    // runny streaks of the ink, all washed one way
    x.globalAlpha = 0.35;
    for (let i = 1; i <= 5; i++) x.drawImage(copy, i * 3, i * 9);
    x.globalAlpha = 1;
    // the wet patch: a soft amber wash over most of the liner
    const wash = x.createRadialGradient(S * 0.52, S * 0.48, S * 0.05, S * 0.5, S * 0.5, S * 0.47);
    wash.addColorStop(0, 'rgba(150,95,35,0.36)'); wash.addColorStop(0.8, 'rgba(135,82,28,0.32)'); wash.addColorStop(1, 'rgba(120,70,20,0)');
    x.fillStyle = wash; x.fillRect(0, 0, S, S);
    // dried puddles: pale in the middle, a dark brown ring where the sugar settled (a coffee-cup ring)
    const ring = (px, py, r, a) => {
      const gr = x.createRadialGradient(px, py, r * 0.55, px, py, r);
      gr.addColorStop(0, 'rgba(140,85,30,0)'); gr.addColorStop(0.8, `rgba(120,70,22,${a * 0.5})`);
      gr.addColorStop(0.93, `rgba(92,52,16,${a})`); gr.addColorStop(1, 'rgba(92,52,16,0)');
      x.fillStyle = gr; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    };
    x.filter = 'blur(3px)';      // (soft edges: a sharp ring reads as a circle drawn on it)
    for (let i = 0; i < 4; i++) ring(S * (0.22 + Math.random() * 0.56), S * (0.22 + Math.random() * 0.56), S * (0.07 + Math.random() * 0.13), 0.32 + Math.random() * 0.2);
    // and one big tide line, where the soak stopped
    x.strokeStyle = 'rgba(95,55,18,0.4)'; x.lineWidth = 5;
    x.beginPath(); x.ellipse(S / 2 + 10, S / 2 - 6, S * 0.36, S * 0.31, 0.4, 0, Math.PI * 2); x.stroke();
    x.filter = 'none';
    x.restore();
    this.linerTex.needsUpdate = true;
    this.ruined = true;
  }

  // A prize that was there and is lost (a golden bottle popped on a heartbeat): stamped VOID, still readable underneath.
  voidPrize() {
    const c = this.linerTex.image, x = c.getContext('2d'), S = c.width;
    x.save();
    x.translate(S / 2, S / 2); x.rotate(-0.38);
    x.globalAlpha = 0.82;
    x.strokeStyle = '#c8141c'; x.fillStyle = '#c8141c'; x.lineWidth = S * 0.022;
    x.strokeRect(-S * 0.27, -S * 0.105, S * 0.54, S * 0.21);
    x.font = `bold ${Math.round(S * 0.17)}px Impact, "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('VOID', 0, S * 0.012);
    x.restore();
    this.linerTex.needsUpdate = true;
  }

  dispose() {
    this.geo.dispose(); this.linerGeo.dispose(); this.linerTex.dispose(); this.linerMat.dispose();
  }
}
