// Go-kart test: CAP CRUSHER, the monster truck, built from simple shapes after ../reference/monster-truck/.
// Local directions as for the kart: +z is forward, +y up, +x the driver's LEFT, y = 0 the ground it stands on. Metres.
// The body is one smooth shell drawn through a row of cross-sections (SECTIONS); its lettering, flames, windows and the
// bottling plant are one picture made in code (skin). Wheels, axles, shocks and links move with truckdrive.js's numbers.
import * as THREE from 'three';
import { Parts, place, canvasTex, rng } from './mesh.js';
import { mudcoat } from './mudcoat.js';

export const R = 0.8, TREAD = 0.84, AX = 1.36, AZ = 1.92;           // a tyre's radius and width; how far out and how far along the wheels sit
const YELLOW = '#f0b400', BLACK = '#17181a', STEEL = '#c9ccd0', DARK = '#2a2c30';
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- the shell's cross-sections, nose to tail
// z, half width, bottom edge, the fender's crown, the hood's or cab's half width and where it starts, its top, how boxy it is
const SECTIONS = [
  [2.99, 0.92, 1.80, 2.32, 0.62, 2.34, 2.44, 0.95], [2.90, 1.00, 1.75, 2.44, 0.66, 2.46, 2.58, 0.95], [2.70, 1.06, 1.72, 2.55, 0.69, 2.57, 2.71, 0.95],
  [2.30, 1.11, 1.70, 2.64, 0.71, 2.66, 2.80, 0.95], [1.80, 1.14, 1.69, 2.68, 0.73, 2.69, 2.85, 0.95], [1.30, 1.12, 1.69, 2.66, 0.77, 2.71, 2.88, 0.92],
  [0.95, 1.08, 1.69, 2.64, 0.85, 2.77, 2.91, 0.85], [0.75, 1.055, 1.69, 2.66, 0.90, 2.81, 3.05, 0.74], [0.30, 1.045, 1.69, 2.68, 0.93, 2.84, 3.31, 0.62],
  [0.00, 1.045, 1.69, 2.68, 0.935, 2.845, 3.375, 0.6], [-0.40, 1.045, 1.69, 2.68, 0.935, 2.845, 3.39, 0.6], [-1.00, 1.055, 1.69, 2.67, 0.92, 2.83, 3.35, 0.6],
  [-1.50, 1.09, 1.69, 2.66, 0.89, 2.79, 3.21, 0.64], [-1.85, 1.12, 1.69, 2.64, 0.85, 2.74, 3.01, 0.72], [-2.15, 1.10, 1.71, 2.57, 0.80, 2.66, 2.83, 0.82],
  [-2.42, 1.04, 1.74, 2.47, 0.74, 2.55, 2.69, 0.9], [-2.57, 0.96, 1.79, 2.36, 0.68, 2.44, 2.55, 0.95], [-2.63, 0.87, 1.85, 2.26, 0.62, 2.34, 2.42, 0.95]];
const ARCH = [{ z: 1.77, r: 0.68, h: 0.56 }, { z: -1.83, r: 0.6, h: 0.54 }];
function section(z) {
  let i = 0; while (i < SECTIONS.length - 2 && z < SECTIONS[i + 1][0]) i++;
  const a = SECTIONS[Math.max(0, i - 1)], b = SECTIONS[i], c = SECTIONS[i + 1], d = SECTIONS[Math.min(SECTIONS.length - 1, i + 2)], t = clamp((b[0] - z) / (b[0] - c[0]));
  // a smooth curve through the four round it (their spacing is uneven, so the slopes are measured, not assumed)
  const S = b.map((_, k) => { if (!k) return z; const h = b[0] - c[0], m0 = a === b ? (c[k] - b[k]) : (c[k] - a[k]) / (a[0] - c[0]) * h, m1 = c === d ? (c[k] - b[k]) : (d[k] - b[k]) / (b[0] - d[0]) * h, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * b[k] + (w - 2 * u + t) * m0 + (3 * u - 2 * w) * c[k] + (w - u) * m1; });
  for (const A of ARCH) { const q = (z - A.z) / A.r; if (Math.abs(q) < 1) S[2] = Math.max(S[2], 1.69 + A.h * Math.sqrt(1 - q * q)); }
  return S;
}
const NP = 21;                                                       // points round one half of a section, from the bottom edge to the top middle
function outline(z) {
  const [, w, yb, yc, xh, ys, yt, e] = section(z), k = [[w * 0.965, yb], [w, lerp(yb, yc, 0.36)], [w * 0.975, lerp(yb, yc, 0.76)], [lerp(w, xh, 0.34), yc], [xh, ys]], out = [];
  for (let i = 0; i < 11; i++) {                                     // up the side and over the fender
    const t = i / 10 * 4, j = Math.min(3, t | 0), u = t - j, p = [k[Math.max(0, j - 1)], k[j], k[j + 1], k[Math.min(4, j + 2)]];
    out.push([0, 1].map((q) => 0.5 * (2 * p[1][q] + (p[2][q] - p[0][q]) * u + (2 * p[0][q] - 5 * p[1][q] + 4 * p[2][q] - p[3][q]) * u * u + (3 * p[1][q] - p[0][q] - 3 * p[2][q] + p[3][q]) * u * u * u)));
  }
  for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI / 2; out.push([xh * Math.max(0, Math.cos(a)) ** e, ys + (yt - ys) * Math.sin(a) ** e]); }      // the hood, or the cab
  return out;
}
// the height of the hood or a fender at x, z
function topY(x, z) { const P = outline(clamp(z, -2.6, 2.95)); x = Math.max(1e-5, Math.abs(x)); for (let i = NP - 1; i > 0; i--) if (P[i - 1][0] >= x && P[i][0] <= x) { const t = (x - P[i][0]) / (P[i - 1][0] - P[i][0] || 1); return lerp(P[i][1], P[i - 1][1], t); } return P[3][1]; }

// ---------------------------------------------------------------- the picture on it (one half for each side)
const PZ = 359, ZF = 3.02, ZB = -2.68, YT = 3.46, HALF = 672, TW = 2048;
const word = (g, t, x, y, size, tilt, width, fill = '#ffcf14') => {
  g.save(); g.translate(x, y); g.rotate(tilt); g.transform(1, 0, -0.2, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `italic 900 ${size}px Impact, "Arial Black", sans-serif`;
  const k = Math.min(1.25, width / g.measureText(t).width); g.scale(k, 1); g.strokeStyle = '#140406'; g.lineWidth = size * 0.26; g.strokeText(t, 0, 0); g.strokeStyle = '#8d1409'; g.lineWidth = size * 0.1; g.strokeText(t, size * 0.02, size * 0.05);
  const gr = g.createLinearGradient(0, -size * 0.5, 0, size * 0.5); gr.addColorStop(0, '#fff07a'); gr.addColorStop(0.45, fill); gr.addColorStop(1, '#f39a06'); g.fillStyle = gr; g.fillText(t, 0, 0);
g.restore();
};
function cap(g, x, y, r, a) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 0.62); g.beginPath(); for (let i = 0; i <= 84; i++) { const q = i / 84 * Math.PI * 2, w = r * (1 + 0.06 * Math.cos(q * 21)); g.lineTo(Math.cos(q) * w, Math.sin(q) * w); } g.closePath(); g.fillStyle = '#e4e6e8'; g.strokeStyle = '#1b1113'; g.lineWidth = r * 0.16; g.stroke(); g.fill();
  g.beginPath(); g.arc(0, 0, r * 0.72, 0, 7); g.fillStyle = '#a3a8ad'; g.fill(); g.beginPath(); g.arc(-r * 0.06, -r * 0.08, r * 0.58, 0, 7); g.fillStyle = '#c9cdd1'; g.fill(); g.restore();
}
// (chaser = the STORM CHASER paint, for a full STORM PHOTO LIST: white, a red stripe, and none of the flames)
function skin(chaser = false) {
  return canvasTex(TW, HALF * 2, (g) => {
    for (const right of [false, true]) {
      const Q = rng(31), X = (z) => (right ? z - ZB : ZF - z) * PZ, Y = (y) => (YT - y) * PZ, S = right ? -1 : 1;
      g.save(); g.translate(0, right ? HALF : 0); g.beginPath(); g.rect(0, 0, TW, HALF); g.clip();
      const path = (pts, close = true) => { g.beginPath(); pts.forEach((p, i) => (p.length === 2 ? g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1])) : g.bezierCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3]), X(p[4]), Y(p[5])))); if (close) g.closePath(); };
      // deep red, darker low down
      { const gr = g.createLinearGradient(0, 0, 0, HALF); for (const [t, c] of [[0, '#8f0a15'], [0.45, '#8a0914'], [0.75, '#6c060f'], [1, '#450307']]) gr.addColorStop(t, c); g.fillStyle = gr; g.fillRect(0, 0, TW, HALF); }
      if (chaser) livery(g, { X, Y, S, path, Q }); else {
      // the plant: a night scene fading out of the paint, windows lit, chimneys smoking, bottles going by on the belt
      { const cx = X(-0.42), cy = Y(2.08), gr = g.createRadialGradient(cx, cy, 20, cx, cy, 400); gr.addColorStop(0, 'rgba(24,6,10,.96)'); gr.addColorStop(0.6, 'rgba(38,6,10,.8)'); gr.addColorStop(1, 'rgba(60,6,10,0)'); g.save(); g.scale(1, 0.5); g.translate(0, cy); g.fillStyle = gr; g.fillRect(cx - 420, cy - 420, 840, 840); g.restore();
        const block = (z, y, w, h, c) => { g.fillStyle = c; g.fillRect(X(z) - w * PZ / 2, Y(y + h), w * PZ, h * PZ); }, lit = (z, y, w, h, nx, ny) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { g.fillStyle = Q() < 0.14 ? '#5a2c10' : ['#ffc552', '#ff9d2c', '#ffdf8a'][(Q() * 3) | 0]; g.fillRect(X(z) - w * PZ / 2 + (i + 0.14) * w * PZ / nx, Y(y + h) + (j + 0.14) * h * PZ / ny, w * PZ / nx * 0.72, h * PZ / ny * 0.7); } };
        for (const [z, h] of [[-0.36, 0.46], [-0.47, 0.5], [-0.58, 0.44], [-0.95, 0.4]]) { block(z, 1.95, 0.065, h, '#75605c'); block(z + 0.012, 1.95, 0.025, h, '#9c8074'); block(z, 1.95 + h - 0.05, 0.07, 0.03, '#b3421a'); }
        g.lineCap = 'round'; for (const [r0, c] of [[26, 'rgba(120,18,14,.75)'], [15, 'rgba(226,58,24,.8)'], [6, 'rgba(255,150,60,.9)']]) { g.strokeStyle = c; g.lineWidth = r0; g.beginPath(); g.moveTo(X(-0.47), Y(2.46)); for (let i = 1; i < 26; i++) g.lineTo(X(-0.47 - i * 0.042), Y(2.47 + i * 0.0035 + 0.02 * Math.sin(i * 1.1))); g.stroke(); }
        block(0.14, 1.88, 0.66, 0.3, '#39333b'); block(0.14, 2.18, 0.7, 0.02, '#6a5d62'); lit(0.14, 1.93, 0.6, 0.21, 8, 3); block(0.06, 2.2, 0.36, 0.13, '#312b33'); lit(0.06, 2.215, 0.32, 0.1, 5, 2);
        block(-0.8, 1.9, 0.44, 0.27, '#322c34'); block(-0.8, 2.17, 0.47, 0.02, '#5d5257'); lit(-0.8, 1.96, 0.38, 0.17, 6, 2);
        // the belt and its bottles, coming towards you
        g.strokeStyle = '#0f0c0e'; g.lineWidth = 17; g.beginPath(); g.moveTo(X(0.12), Y(1.79)); g.lineTo(X(-1.2), Y(1.98)); g.stroke(); g.strokeStyle = '#6d6a70'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(0.12), Y(1.81)); g.lineTo(X(-1.2), Y(2.0)); g.stroke();
        for (let i = 0; i < 9; i++) { const z = 0.05 - i * 0.137, y = 1.815 + i * 0.0197, h = (0.225 - i * 0.012) * PZ, x = X(z), y0 = Y(y); g.save(); g.translate(x, y0); const w = h * 0.17; g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w, -h * 0.52); g.bezierCurveTo(-w, -h * 0.7, -w * 0.4, -h * 0.72, -w * 0.38, -h * 0.95); g.lineTo(w * 0.38, -h * 0.95); g.bezierCurveTo(w * 0.4, -h * 0.72, w, -h * 0.7, w, -h * 0.52); g.lineTo(w, 0); g.closePath(); g.lineWidth = 5; g.strokeStyle = '#12090a'; g.stroke(); g.fillStyle = '#5a1c10'; g.fill(); g.fillStyle = '#d42a1c'; g.fillRect(-w, -h * 0.46, w * 2, h * 0.26); g.fillStyle = '#f7ead0'; g.fillRect(-w, -h * 0.36, w * 2, h * 0.07); g.fillStyle = '#f0b43a'; g.fillRect(-w * 0.5, -h, w, h * 0.09); g.fillStyle = 'rgba(255,220,170,.55)'; g.fillRect(-w * 0.7, -h * 0.5, w * 0.3, h * 0.46); g.restore(); } }
      // flames: tongues licking back out of the front arch, along the bottom, and up over the back wheel
      { const tongue = ([z, y, dz, dy, w, curl]) => { const up = [], dn = []; for (let i = 0; i <= 16; i++) { const t = i / 16, k = w * (1 - t) ** 0.75 * (0.8 + 0.35 * Math.sin(t * 5 + curl * 9)), bend = Math.sin(t * Math.PI * 1.35) * curl; up.push([z - dz * t, y + dy * t + bend + k]); dn.unshift([z - dz * t, y + dy * t + bend - k]); } return [...up, ...dn]; };
        const all = [[1.32, 2.42, 0.62, -0.22, 0.055, 0.05], [1.3, 2.3, 0.86, -0.32, 0.075, -0.05], [1.15, 2.12, 0.98, -0.23, 0.075, 0.05], [1.08, 1.95, 1.35, -0.06, 0.085, -0.045], [1.02, 1.8, 1.75, 0.02, 0.07, 0.03], [0.3, 1.74, 1.3, 0.1, 0.05, -0.04], [-0.5, 1.73, 0.75, 0.2, 0.05, -0.05], [-1.28, 2.05, 0.72, 0.3, 0.055, 0.07], [-1.34, 2.2, 0.95, 0.12, 0.06, 0.1], [-1.5, 2.3, 0.6, 0.14, 0.035, 0.05]].map(tongue);
        g.lineJoin = 'round'; g.strokeStyle = '#2a0406'; g.lineWidth = 15; for (const t of all) { path(t); g.stroke(); }
        for (const [shrink, near, far] of [[0, '#ff7a10', '#e02a08'], [0.45, '#ffb52a', '#ff6a10'], [0.75, '#ffe98a', '#ffb02a']]) for (const t of all) { const n = t.length, q = t.map(([z, y], i) => { const [mz, my] = t[n - 1 - i]; return [lerp(z, (z + mz) / 2, shrink) - (shrink ? 0.02 : 0), lerp(y, (y + my) / 2, shrink)]; }), gr = g.createLinearGradient(X(t[0][0]), 0, X(t[16][0]), 0); gr.addColorStop(0, near); gr.addColorStop(1, far); g.fillStyle = gr; path(q); g.fill(); } }
      for (const [z, y, r, a] of [[0.42, 1.88, 29, 0.2], [-1.0, 1.77, 24, -0.5], [-0.98, 2.3, 24, -0.6], [-1.3, 2.05, 34, -0.7], [-1.36, 2.36, 27, -0.5], [-1.62, 2.34, 21, -0.3]]) cap(g, X(z), Y(y), r, a * S);
      }
      // creases: the doors' edges, the rubber round the glass
      g.strokeStyle = 'rgba(30,2,6,.85)'; g.lineWidth = 4; for (const pts of [[[0.86, 2.86], [0.9, 2.5, 0.9, 2.1, 0.86, 1.7]], [[-0.4, 2.85], [-0.4, 2.4, -0.4, 2.1, -0.4, 1.7]], [[-1.23, 2.85], [-1.2, 2.6, -1.1, 2.3, -1.12, 1.7]], [[0.86, 2.86], [0.4, 2.84, -0.6, 2.84, -1.25, 2.85]]]) { path(pts, false); g.stroke(); }
      const glass = (pts) => { g.lineJoin = 'round'; path(pts); g.strokeStyle = '#16060a'; g.lineWidth = 16; g.stroke(); g.save(); path(pts); g.clip(); const gr = g.createLinearGradient(0, Y(3.25), 0, Y(2.85)); gr.addColorStop(0, '#0a0c10'); gr.addColorStop(1, '#22262c'); g.fillStyle = gr; g.fillRect(0, 0, TW, HALF);
        g.strokeStyle = '#6e5204'; g.lineWidth = 21; const bars = [[[0.42, 2.8], [-0.36, 3.34]], [[-0.36, 2.8], [-0.3, 3.4]], [[-0.44, 3.34], [-1.3, 2.8]], [[-1.24, 3.3], [-1.24, 2.7]], [[0.6, 2.8], [0.22, 3.3]]]; for (const b of bars) { path(b, false); g.stroke(); } g.strokeStyle = chaser ? '#c9ccd0' : YELLOW; g.lineWidth = 13; for (const b of bars) { path(b, false); g.stroke(); }
        g.fillStyle = 'rgba(255,255,255,.1)'; path([[0.3, 3.4], [-0.1, 3.4], [-0.5, 2.8], [-0.16, 2.8]]); g.fill(); g.restore(); };
      glass([[0.56, 2.9], [0.42, 3.12, 0.3, 3.22, 0.16, 3.235], [-0.1, 3.25, -0.2, 3.255, -0.34, 3.255], [-0.34, 2.9]]); glass([[-0.46, 2.9], [-0.46, 3.255], [-0.75, 3.25, -0.95, 3.22, -1.06, 3.17], [-1.12, 3.1, -1.14, 3.0, -1.14, 2.9]]); glass([[-1.26, 2.9], [-1.2, 3.1], [-1.36, 3.06, -1.5, 2.98, -1.56, 2.9]]);
      g.fillStyle = '#d6d9dc'; for (const z of [-0.26, -1.0]) { g.beginPath(); g.roundRect(X(z) - 24, Y(2.72), 48, 10, 5); g.fill(); g.fillStyle = '#d6d9dc'; }
      if (!chaser) { word(g, 'CAP CRUSHER', X(-0.5), Y(2.56), 150, -0.075 * 1, 735); word(g, '01', X(0.83), Y(2.64), 92, -0.04, 96); }
      // worn, muddy lower edges, and specks everywhere
      for (let i = 0; i < 2600; i++) { const z = ZB + Q() * (ZF - ZB), yb = section(clamp(z, -2.62, 2.98))[2], up = Q() ** 2.6 * 0.24, r = 1 + Q() * 4.4 * (1 - up * 3); g.fillStyle = Q() < 0.72 ? `rgba(122,84,52,${0.5 + Q() * 0.45})` : 'rgba(190,176,160,.75)'; g.beginPath(); g.ellipse(X(z), Y(yb + up), r * 1.3, r, Q() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < 900; i++) { g.fillStyle = Q() < 0.5 ? 'rgba(200,170,150,.4)' : 'rgba(30,6,8,.5)'; const r = 0.6 + Q() * 1.5; g.fillRect(Q() * TW, Q() * HALF, r, r); }
      g.restore();
    }
  });
}
const plain = (g, t, x, y, size, width, fill, edge = '') => { g.save(); g.translate(x, y); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `italic 900 ${size}px Impact, "Arial Black", sans-serif`; g.scale(Math.min(1.3, width / g.measureText(t).width), 1); if (edge) { g.strokeStyle = edge; g.lineWidth = size * 0.16; g.strokeText(t, 0, 0); } g.fillStyle = fill; g.fillText(t, 0, 0); g.restore(); };
function livery(g, { X, Y, S, path, Q }) {
  { const gr = g.createLinearGradient(0, 0, 0, HALF); for (const [t, c] of [[0, '#fbfaf5'], [0.55, '#f1f0ea'], [0.8, '#dcdad0'], [1, '#aaa598']]) gr.addColorStop(t, c); g.fillStyle = gr; g.fillRect(0, 0, TW, HALF); }
  // the stripe: down the side, over the fenders, thin line under it
  for (const [y0, y1, c] of [[2.28, 2.02, '#c4161c'], [1.97, 1.93, '#c4161c'], [2.345, 2.315, '#20242a']]) { path([[3.02, y0 + 0.05], [1.4, y0 + 0.06, 0.4, y0, -0.6, y0], [-1.6, y0, -2.2, y0 + 0.03, -2.68, y0 + 0.08], [-2.68, y1 + 0.08], [-2.2, y1 + 0.03, -1.6, y1, -0.6, y1], [0.4, y1, 1.4, y1 + 0.06, 3.02, y1 + 0.05]]); g.fillStyle = c; g.fill(); }
  // the badge on the door: a tornado, drawn by somebody in a hurry
  { const x = X(0.66), y = Y(2.56); g.save(); g.translate(x, y); g.fillStyle = '#20242a'; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.fill(); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(0, 0, 49, 0, 7); g.fill(); g.strokeStyle = '#20242a'; g.lineCap = 'round'; [[0, -28, 33], [4, -13, 26], [-2, 1, 18], [5, 14, 11], [-1, 26, 6]].forEach(([a, b, w], i) => { g.lineWidth = 10 - i; g.beginPath(); g.ellipse(a, b, w, 4.5, 0.08 * S, 0, 7); g.stroke(); }); g.restore(); }
  plain(g, 'STORM CHASER', X(-0.62), Y(2.565), 118, 640, '#20242a'); plain(g, 'WE DRIVE TOWARDS IT', X(-0.5), Y(2.15), 56, 560, '#fbfaf5');
  plain(g, 'NOT A TAXI', X(1.98), Y(2.44), 44, 190, '#20242a'); plain(g, 'EF?', X(-2.02), Y(2.44), 52, 90, '#c4161c');
  // dents from hail: it has been out a lot
  for (let i = 0; i < 130; i++) { const x = Q() * TW, y = Q() * HALF * 0.7, r = 3 + Q() * 6; g.fillStyle = 'rgba(60,64,72,.13)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(x + r * 0.3, y + r * 0.35, r * 0.6, 0, 7); g.fill(); }
}
const pane = (rear) => canvasTex(512, 160, (g, w, h) => {              // the windscreen, and the window in the back
  g.clearRect(0, 0, w, h); const p = () => { g.beginPath(); g.moveTo(40, h - 12); g.quadraticCurveTo(w / 2, h - 2, w - 40, h - 12); g.lineTo(w - 74, 16); g.quadraticCurveTo(w / 2, 4, 74, 16); g.closePath(); };
  g.lineJoin = 'round'; p(); g.strokeStyle = '#16060a'; g.lineWidth = 18; g.stroke(); g.save(); p(); g.clip(); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a0c10'); gr.addColorStop(1, '#262b32'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = rear ? '#8f6b05' : YELLOW; g.lineWidth = 11;
  for (const [a, b, c, d] of rear ? [[90, h, w - 90, 0], [90, 0, w - 90, h]] : [[120, h, 190, 0], [w - 120, h, w - 190, 0]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(150, h); g.lineTo(230, h); g.lineTo(310, 0); g.lineTo(230, 0); g.fill(); g.restore();
});

// ---------------------------------------------------------------- something for the chrome to reflect: a painted sky, a warm horizon, dark ground
export function shine(renderer) {
  const t = canvasTex(256, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128); for (const [a, c] of [[0, '#1d3040'], [0.16, '#3c5a70'], [0.3, '#8fa9b5'], [0.38, '#e9eef0'], [0.45, '#fff1d2'], [0.5, '#d9a566'], [0.53, '#241a10'], [0.7, '#33281b'], [0.85, '#5a4a36'], [1, '#15100b']]) gr.addColorStop(a, c); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(70, 36, 9, 0, 7); g.fill(); g.fillStyle = 'rgba(255,244,214,.55)'; g.fillRect(120, 22, 60, 14); g.fillStyle = 'rgba(16,24,32,.6)'; for (const x of [8, 100, 196]) g.fillRect(x, 0, 16, 60); g.fillStyle = 'rgba(20,26,18,.75)'; for (let x = 0; x < 256; x += 9) g.fillRect(x, 58 - (x * 7 % 9), 7, 10);
  }); t.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromEquirectangular(t); pm.dispose(); t.dispose(); return rt.texture;
}

function shell() {
  const zs = new Set(); for (let z = 2.99; z > -2.63; z -= 0.17) zs.add(+z.toFixed(3)); for (const s of SECTIONS) zs.add(s[0]); for (const A of ARCH) for (let k = 0; k <= 12; k++) zs.add(+(A.z + A.r * Math.cos(k / 12 * Math.PI)).toFixed(3));
  let Z = [...zs].sort((a, b) => b - a); Z = Z.filter((z, i) => !i || Z[i - 1] - z > 0.004);
  const pos = [], uv = [], idx = [], edge = [];
  for (const side of [1, -1]) {
    const base = pos.length / 3; Z.forEach((z) => { const P = outline(z); if (side > 0) edge.push([P[0][0], P[0][1], z]); P.forEach(([x, y]) => { pos.push(x * side, y, z); uv.push((side > 0 ? ZF - z : z - ZB) * PZ / TW, 1 - ((YT - y) * PZ + (side > 0 ? 0 : HALF)) / (HALF * 2)); }); });
    for (let i = 0; i < Z.length - 1; i++) for (let j = 0; j < NP - 1; j++) { const a = base + i * NP + j, b = a + 1, c = a + NP, d = c + 1; if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // the two halves meet down the middle without a crease
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (Math.abs(pos[i * 3]) < 1e-3) { const l = Math.hypot(n.getY(i), n.getZ(i)) || 1; n.setXYZ(i, 0, n.getY(i) / l, n.getZ(i) / l); }
  return { g, edge };
}
// a piece lying just above the shell between two stations, out to `x` either side, with a picture of its own
function patch(z0, z1, x, lift, tex, nx = 14, nz = 8) {
  const g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const px = p.getX(i) * 2 * x, z = lerp(z1, z0, 0.5 - p.getY(i)); p.setXYZ(i, z0 > 0 ? px : -px, topY(px, z) + lift, z + (z0 > 0 ? lift : -lift)); } g.computeVertexNormals();
  return new THREE.Mesh(g, tex);
}

export function tyre() {
  const P = new Parts(), w = TREAD, Q = rng(5), prof = [[-0.4, 0.42], [-0.47, 0.5], [-0.5, 0.66], [-0.46, 0.82], [-0.34, 0.915], [0, 0.94], [0.34, 0.915], [0.46, 0.82], [0.5, 0.66], [0.47, 0.5], [0.4, 0.42]].map(([x, r]) => new THREE.Vector2(r * R, x * w));
  const lathe = new THREE.LatheGeometry(prof, 26); lathe.deleteAttribute('uv'); P.add(lathe, '#47423c', place(0, 0, 0, 0, 0, Math.PI / 2));
  const n = 15, tan = ['#7f6b54', '#74614c', '#8a765e', '#695845'];
  for (let i = 0; i < n; i++) for (const s of [1, -1]) {               // the lugs: long bars in a V, wrapping over the shoulder
    const a = (i + (s > 0 ? 0 : 0.5)) / n * Math.PI * 2, c = tan[(Q() * 4) | 0], at = (da, r) => [Math.cos(a + da) * r, Math.sin(a + da) * r];
    { const [y, z] = at(0.03, R * 0.962), m = place(s * w * 0.2, y, z, a + 0.03, 0, 0).multiply(place(0, 0, 0, 0, s * 0.52, 0)); P.add(new THREE.BoxGeometry(w * 0.5, R * 0.085, R * 0.15), c, m); }
    { const [y, z] = at(-0.19, R * 0.885), m = place(s * w * 0.445, y, z, a - 0.19, 0, 0).multiply(place(0, 0, 0, 0, s * 0.35, -s * 0.95)); P.add(new THREE.BoxGeometry(w * 0.25, R * 0.07, R * 0.16), c, m); }
  }
  for (const s of [1, -1]) {                                          // the wheel: a deep black dish and a beadlock ring of brass bolts
    P.add(new THREE.TorusGeometry(R * 0.45, R * 0.045, 6, 24), '#1a1b1d', place(s * w * 0.44, 0, 0, 0, Math.PI / 2, 0));
    P.cyl(R * 0.43, R * 0.43, 0.02, '#111214', [s * w * 0.18, 0, 0, 0, 0, Math.PI / 2], 20); P.cyl(R * 0.17, R * 0.21, 0.13, '#25272a', [s * w * 0.26, 0, 0, 0, 0, Math.PI / 2 * s], 10); P.cyl(R * 0.07, R * 0.07, 0.17, '#3a3d42', [s * w * 0.29, 0, 0, 0, 0, Math.PI / 2], 8);
    const lip = new THREE.CylinderGeometry(R * 0.43, R * 0.43, w * 0.26, 20, 1, true); lip.deleteAttribute('uv'); const ix = lip.index.array; for (let k = 0; k < ix.length; k += 3) { const q = ix[k]; ix[k] = ix[k + 1]; ix[k + 1] = q; } lip.computeVertexNormals(); P.add(lip, '#1d1e21', place(s * w * 0.31, 0, 0, 0, 0, Math.PI / 2));
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; P.cyl(0.02, 0.022, 0.03, '#d59a4a', [s * w * 0.5, Math.cos(a) * R * 0.455, Math.sin(a) * R * 0.455, 0, 0, Math.PI / 2], 5); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.cyl(0.018, 0.018, 0.03, '#8d9094', [s * w * 0.2, Math.cos(a) * R * 0.29, Math.sin(a) * R * 0.29, 0, 0, Math.PI / 2], 5); }
  }
  return P.bake();
}

// ---------------------------------------------------------------- what is under it: the tube frame, the engine, and everything that moves
// (DIOKO-KRUSHER stands on the same one, in pink: diokomodel.js)
export function chassis({ group, add, hard, chrome, rubber, loose = null }, paint) {          // (loose: a list for the shocks and links, SHAKEN's. Then the wheels are the caller's (shaken.js), and nothing here moves by itself)
  { const P = new Parts(), t = 0.05, tube = (pts, r = t, c = paint) => P.tube(pts, r, c, false, Math.max(3, pts.length * 3), 7);
    for (const s of [1, -1]) {
      tube([[s * 0.55, 1.72, 2.5], [s * 0.6, 1.63, 1.2], [s * 0.6, 1.62, -1.2], [s * 0.55, 1.72, -2.4]]); tube([[s * 0.5, 1.0, 1.35], [s * 0.52, 0.86, 0.6], [s * 0.52, 0.86, -0.6], [s * 0.5, 1.0, -1.4]]);
      for (const [a, b] of [[[0.5, 1.0, 1.35], [0.57, 1.66, 2.15]], [[0.5, 1.0, 1.35], [0.6, 1.63, 0.8]], [[0.52, 0.86, 0.6], [0.6, 1.63, 0.8]], [[0.52, 0.86, -0.5], [0.6, 1.62, -0.1]], [[0.52, 0.86, -0.6], [0.6, 1.62, -1.2]], [[0.5, 1.0, -1.4], [0.6, 1.62, -1.2]], [[0.5, 1.0, -1.4], [0.56, 1.7, -2.2]], [[0.6, 1.63, 1.2], [0.72, 2.18, 1.5]], [[0.57, 1.68, 2.3], [0.7, 2.14, 1.98]], [[0.6, 1.63, -1.2], [0.7, 2.16, -1.55]], [[0.55, 1.7, -2.35], [0.7, 2.12, -2.05]]]) tube([[a[0] * s, a[1], a[2]], [b[0] * s, b[1], b[2]]], 0.042);
      P.box(0.03, 0.24, 0.24, '#1b1c1e', [s * 0.63, 1.42, -0.3]); for (const [y, z, a] of [[1.46, -0.27, 0.5], [1.38, -0.33, 0.5]]) P.box(0.02, 0.14, 0.05, paint, [s * 0.65, y, z, a, 0, 0]); P.box(0.02, 0.03, 0.12, paint, [s * 0.65, 1.42, -0.3]);
    }
    for (const [z, y] of [[2.35, 1.7], [1.35, 1.0], [0.6, 0.86], [-0.6, 0.86], [-1.4, 1.0], [-2.3, 1.7]]) P.cyl(0.042, 0.042, 1.08, paint, [0, y, z, 0, 0, Math.PI / 2], 7);
    tube([[0.52, 1.02, -1.45], [-0.55, 1.7, -2.3]], 0.042); tube([[-0.52, 1.02, -1.45], [0.55, 1.7, -2.3]], 0.042); tube([[0.52, 1.02, 1.4], [-0.55, 1.7, 2.35]], 0.042); tube([[-0.52, 1.02, 1.4], [0.55, 1.7, 2.35]], 0.042);
    // the engine, the gearbox and the shafts to both axles; a dark floor over it all
    P.box(0.56, 0.5, 0.92, '#26282b', [0, 1.28, 0.28]); P.box(0.4, 0.3, 0.7, '#33363a', [0, 1.16, -0.45]); P.cyl(0.06, 0.06, 1.1, '#1a1b1d', [0, 1.0, 1.2, Math.PI / 2 - 0.16, 0, 0], 8); P.cyl(0.06, 0.06, 1.1, '#1a1b1d', [0, 1.0, -1.25, Math.PI / 2 + 0.16, 0, 0], 8); P.cyl(0.13, 0.13, 0.3, '#c0201c', [0.33, 1.22, 0.92, Math.PI / 2, 0, 0], 10);
    if (loose) { const slim = new THREE.Matrix4().makeScale(0.72, 1, 1); for (const q of P.list) q.m.premultiply(slim); P.tube([[0.3, 1.68, -2.32], [0.07, 0.95, -2.6]], 0.036, paint, false, 2, 7); P.tube([[-0.3, 1.68, -2.32], [-0.07, 0.95, -2.6]], 0.036, paint, false, 2, 7); }          // (its axles tilt a long way, so the frame is a narrow one. And what holds the ball for the trailer)
    add(P, hard); }
  // ---- what moves: the wheels, the two axles, the shocks and the links between axle and frame
  const tg = loose ? null : tyre(), wheels = loose ? [] : [[AX, AZ], [-AX, AZ], [AX, -AZ], [-AX, -AZ]].map(([x, z], i) => { const pivot = new THREE.Group(), m = new THREE.Mesh(tg, rubber); m.castShadow = m.receiveShadow = true; m.rotation.x = i * 1.3; pivot.position.set(x, R, z); pivot.add(m); group.add(pivot); return { pivot, m, x, z, front: i < 2 }; });
  const axles = [1, -1].map((s) => { const P = new Parts(); P.cyl(0.085, 0.085, 1.9, '#1b1c1f', [0, 0, 0, 0, 0, Math.PI / 2], 10); P.ball(0.24, '#212327', [0.0, 0, 0], 1); P.cyl(0.2, 0.2, 0.1, '#2c2f33', [0, 0, s * 0.2, Math.PI / 2, 0, 0], 12); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; P.cyl(0.014, 0.014, 0.03, '#8d9094', [Math.cos(a) * 0.165, Math.sin(a) * 0.165, s * 0.26, Math.PI / 2, 0, 0], 5); }
    P.cyl(0.035, 0.035, loose ? 1.16 : 1.76, '#23252a', [0, 0.06, s * 0.3, 0, 0, Math.PI / 2], 7); for (const q of [1, -1]) { P.cyl(0.15, 0.15, 0.14, '#26282c', [q * 0.93, 0, 0, 0, 0, Math.PI / 2], 10); P.box(loose ? 0.13 : 0.18, 0.05, 0.62, '#1d1e21', [q * (loose ? 0.44 : 0.74), 0.13, s * -0.12]); } P.tube([[-0.75, 0.05, 0], [-0.4, 0.24, 0], [0.4, 0.24, 0], [0.75, 0.05, 0]], 0.03, '#26282c', false, 12, 6); const m = add(P, hard); if (loose) group.add(m); m.position.set(0, R, s * AZ); return m; });
  // a shock and a link are drawn one metre long, standing up from their lower end, and stretched to fit
  const shockGeo = (() => { const P = new Parts(); for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 0.15; P.cyl(0.03, 0.03, 0.5, '#5c6167', [0, 0.25, z], 7); P.cyl(0.052, 0.052, 0.42, '#e6e9ec', [0, 0.62, z], 10); P.cyl(0.058, 0.058, 0.035, '#b3201a', [0, 0.72, z], 10); P.cyl(0.06, 0.06, 0.05, '#25272b', [0, 0.41, z], 10); P.cyl(0.046, 0.046, 0.16, '#9aa0a5', [0, 0.91, z], 10); } return P.bake(); })();
  const linkGeo = (() => { const P = new Parts(); P.cyl(0.036, 0.036, 1, '#1e2023', [0, 0.5, 0], 7); return P.bake(); })();
  const stretch = [], mount = (geo, mat, axle, low, high) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; group.add(m); stretch.push({ m, axle, low: new THREE.Vector3(...low), high: new THREE.Vector3(...high) }); };
  for (const [k, s] of [[0, 1], [1, -1]]) for (const x of [1, -1]) { if (loose) { mount(shockGeo, chrome, k, [x * 0.44, 0.14, -s * 0.12], [x * 0.33, 2.17, s * 1.75]); mount(linkGeo, hard, k, [x * 0.34, -0.1, -s * 0.1], [x * 0.35, 0.92, s * 0.55]); mount(linkGeo, hard, k, [x * 0.2, 0.2, -s * 0.05], [x * 0.36, 1.4, s * 0.7]); continue; } mount(shockGeo, chrome, k, [x * 0.74, 0.14, -s * 0.12], [x * 0.64, 2.17, s * 1.75]); mount(linkGeo, hard, k, [x * 0.6, -0.1, -s * 0.1], [x * 0.5, 0.92, s * 0.55]); mount(linkGeo, hard, k, [x * 0.3, 0.2, -s * 0.05], [x * 0.52, 1.4, s * 0.7]); }
  if (loose) { for (const q of stretch) loose.push({ kind: 'link', axle: q.axle, low: q.low, high: q.high, parts: [q.m] }); return { wheels, axles }; }
  const UP = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3();
  return { wheels, roll(d, dt) {
      wheels.forEach((w, i) => { const q = d.wheel[i]; w.pivot.position.y = R + q.trav; w.pivot.rotation.y = -(w.front ? d.steer : d.steerRear); w.m.rotation.x += q.spin / R * dt; });
      axles.forEach((m, k) => { const l = d.wheel[k * 2].trav, r = d.wheel[k * 2 + 1].trav; m.position.y = R + (l + r) / 2; m.rotation.z = Math.atan2(l - r, AX * 2); m.updateMatrix(); });
      for (const s of stretch) { a.copy(s.low).applyMatrix4(axles[s.axle].matrix); b.copy(s.high).sub(a); const l = b.length(); s.m.position.copy(a); s.m.quaternion.setFromUnitVectors(UP, b.divideScalar(l)); s.m.scale.y = l; }
  } };
}

// (loose = { rods, group, sprung }: SHAKEN's. The body hangs on `sprung`, and shaken.js moves it all)
export function buildTruck(renderer, loose = null) {
  const env = shine(renderer), std = (o) => new THREE.MeshStandardMaterial({ envMap: env, ...o });
  const paint = std({ map: skin(), metalness: 0.55, roughness: 0.25, envMapIntensity: 1.25 }), red = std({ color: '#840812', metalness: 0.55, roughness: 0.25, envMapIntensity: 1.25 });
  const chrome = std({ vertexColors: true, metalness: 1, roughness: 0.17, envMapIntensity: 1.35 }), hard = std({ vertexColors: true, metalness: 0.25, roughness: 0.5, envMapIntensity: 0.7 }), rubber = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  const mats = [paint, red, chrome, hard, rubber], base = loose?.group || new THREE.Group(), group = loose?.sprung || base, add = (P, m, o) => { const q = P.mesh(m, o); group.add(q); return q; };
  const under = chassis({ group: base, add, hard, chrome, rubber, loose: loose?.rods }, YELLOW);
  const { g: skinGeo, edge } = shell(), body = new THREE.Mesh(skinGeo, paint); body.castShadow = body.receiveShadow = true; group.add(body);
  const inside = new THREE.Mesh(skinGeo, new THREE.MeshBasicMaterial({ color: '#0b0909', side: THREE.BackSide })); group.add(inside);

  // ---- red bits: the rolled lower edge, the lip under the grille, the tail's face, the mirrors
  { const P = new Parts(), C = '#ffffff';
    for (const s of [1, -1]) P.tube(edge.map(([x, y, z]) => [x * s * 0.995, y, z]), 0.032, C, false, 110, 5);
    P.tube([[0.93, 1.92, 2.93], [0.9, 1.83, 3.0], [0.55, 1.79, 3.07], [0, 1.78, 3.1], [-0.55, 1.79, 3.07], [-0.9, 1.83, 3.0], [-0.93, 1.92, 2.93]], 0.088, C, false, 30, 8);
    for (const s of [1, -1]) { P.tube([[s * 0.9, 1.84, 2.99], [s * 0.87, 2.05, 3.03], [s * 0.86, 2.3, 3.0]], 0.075, C, false, 10, 7); P.add(new THREE.SphereGeometry(1, 12, 8), C, new THREE.Matrix4().compose(new THREE.Vector3(s * 1.16, 2.95, 0.5), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, s * 0.25, 0)), new THREE.Vector3(0.1, 0.085, 0.17))); P.cyl(0.02, 0.026, 0.2, C, [s * 1.04, 2.89, 0.54, 0, 0, s * 1.2], 6); }
    { const O = outline(-2.63), v = []; for (let i = 0; i < NP - 1; i++) for (const s of [1, -1]) { const a = O[i], b = O[i + 1], m = [0, 2.1, -2.66]; const A = [a[0] * s, a[1], -2.63], B = [b[0] * s, b[1], -2.63]; v.push(...m, ...(s > 0 ? A : B), ...(s > 0 ? B : A)); } v.push(0, 2.1, -2.66, -O[0][0], O[0][1], -2.63, O[0][0], O[0][1], -2.63);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); red.side = THREE.DoubleSide; P.add(g, C); }
    red.vertexColors = true; add(P, red); }

  // ---- chrome: the blower and its three intakes, the four stacks, the headers, the bottle-cap jaw
  { const P = new Parts(), C = '#e6e9ec', D = '#8f9499', hy = 2.86;
    P.box(0.62, 0.1, 1.02, D, [0, hy + 0.03, 1.5]); P.box(0.54, 0.2, 0.92, C, [0, hy + 0.17, 1.5]); for (let i = 0; i < 9; i++) P.box(0.6, 0.17, 0.035, '#b9bec3', [0, hy + 0.17, 1.1 + i * 0.1]);
    for (const s of [1, -1]) P.cyl(0.13, 0.13, 0.95, C, [s * 0.17, hy + 0.2, 1.5, Math.PI / 2, 0, 0], 12);
    P.box(0.7, 0.05, 0.62, D, [0, hy + 0.32, 1.42]); for (const x of [-0.3, -0.1, 0.1, 0.3]) for (const z of [1.22, 1.62]) P.cyl(0.018, 0.018, 0.12, C, [x, hy + 0.36, z], 5);
    for (const x of [-0.325, 0, 0.325]) { P.cyl(0.165, 0.165, 0.86, C, [x, hy + 0.5, 1.44, Math.PI / 2, 0, 0], 18); P.add(new THREE.TorusGeometry(0.15, 0.03, 7, 18), '#f4f6f8', place(x, hy + 0.5, 1.88)); P.add(new THREE.TorusGeometry(0.166, 0.012, 5, 16), D, place(x, hy + 0.5, 1.24)); P.add(new THREE.SphereGeometry(0.163, 14, 7), C, place(x, hy + 0.5, 1.01)); }
    P.cyl(0.075, 0.075, 0.26, C, [0, hy + 0.17, 2.1, Math.PI / 2, 0, 0], 12);
    // the air horn: four trumpets on the roof, the longest in the middle
    { const bell = (l, r) => { const v = [[0.02, 0], [0.024, l * 0.5], [0.034, l * 0.78], [r * 0.62, l * 0.93], [r, l], [r * 0.93, l - 0.004], [0.03, l * 0.8]].map(([a, b]) => new THREE.Vector2(a, b)); return new THREE.LatheGeometry(v, 16).rotateX(Math.PI / 2); };
      for (const [x, l, r] of [[-0.31, 0.62, 0.075], [-0.105, 0.86, 0.095], [0.105, 0.76, 0.088], [0.31, 0.54, 0.07]]) { const y = topY(x, -0.5) + 0.12; P.add(bell(l, r), C, place(x, y, -0.86)); P.cyl(0.04, 0.04, 0.07, D, [x, y, -0.89, Math.PI / 2, 0, 0], 10); for (const z of [-0.78, -0.4]) P.box(0.03, 0.12, 0.05, D, [x, y - 0.05, z]); }
      P.box(0.78, 0.035, 0.05, D, [0, topY(0, -0.78) + 0.05, -0.78]); }
    // the stacks: one row, straight up and a little back, the middle two taller
    for (const [x, l] of [[-0.6, 1.02], [-0.2, 1.24], [0.2, 1.3], [0.6, 1.08]]) { const y0 = topY(x, -2.12) - 0.04, m = place(x, y0, -2.12, -0.2, 0, 0), put = (g, c, y) => P.add(g, c, m.clone().multiply(place(0, y, 0))); put(new THREE.CylinderGeometry(0.135, 0.15, 0.09, 12), D, 0.03); put(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 12), C, 0.12); put(new THREE.CylinderGeometry(0.083, 0.083, l, 14, 1, true), C, 0.1 + l / 2); put(new THREE.TorusGeometry(0.08, 0.012, 5, 14).rotateX(Math.PI / 2), '#f4f6f8', 0.1 + l); put(new THREE.CylinderGeometry(0.072, 0.072, 0.02, 10), '#070605', 0.05 + l); }
    // the headers, either side of the engine under the floor
    for (const s of [1, -1]) { P.box(0.16, 0.1, 0.8, C, [s * 0.4, 1.53, 0.28, 0, 0, s * 0.5]); for (let i = 0; i < 4; i++) { const z = 0.58 - i * 0.19; P.tube([[s * 0.42, 1.44, z], [s * 0.66, 1.38, z - 0.03], [s * 0.72, 1.14, z - 0.12], [s * 0.7, 1.03, z - 0.27], [s * 0.7, 1.12, z - 0.42], [s * 0.7, 1.38, z - 0.56]], 0.042, C, false, 18, 8); } }
    // the jaw: a steel bottle cap bent over the nose, its crimps for teeth, rust and red paint worn into it
    { const n = 150, rows = [[0.6, 0], [0.74, 0], [0.88, 0], [0.98, 0], [1.03, 0.08], [1.045, 0.18], [1.06, 0.27], [1.05, 0.3]], pos = [], col = [], ix = [], q = new THREE.Color(), w = new THREE.Color(), rnd = rng(8);
      for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * 3.3, wave = 1 - 2 * Math.abs(Math.sin(a * 8.6 + Math.PI / 2)) ** 0.8, side = Math.abs(Math.sin(a)); rows.forEach(([r, drop], j) => { const x = r * 1.17 * Math.sin(a), z = 2.0 + r * 1.08 * Math.cos(a), out = j > 3 ? 1 + 0.018 * wave : 1, over = Math.max(0, z - 2.92); let y = topY(Math.min(1.02, Math.abs(x)), z) + 0.062 - over * 0.75 - drop * (0.62 + 0.12 * side) - (j > 5 ? 0.085 * wave : j === 5 ? 0.03 * wave : 0); if (j < 4) y += 0.02 * Math.sin(j * 1.1) * wave * (j / 3); pos.push(x * out, y, z * (j > 3 ? 1 : 1) + (j > 3 ? 0.02 * wave * Math.cos(a) : 0));
          q.set('#b4aea4').lerp(w.set('#7c6a58'), clamp(rnd() * 0.55 + (j > 5 ? 0.35 : 0))); if (j >= 3 && j <= 6 && wave < -0.35) q.lerp(w.set('#a5201a'), 0.55 * rnd() + 0.2); if (j === 0) q.multiplyScalar(0.55); col.push(q.r, q.g, q.b); }); }
      const m = rows.length; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a0 = i * m + j, b = a0 + m; ix.push(a0, a0 + 1, b, a0 + 1, b + 1, b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals();
      const steel = std({ vertexColors: true, metalness: 0.8, roughness: 0.42, side: THREE.DoubleSide, envMapIntensity: 1.1 }), J = new THREE.Mesh(g, steel); J.castShadow = J.receiveShadow = true; mats.push(steel); group.add(J); }
    for (const x of [-0.62, -0.31, 0, 0.31, 0.62]) P.add(new THREE.ConeGeometry(0.125, 0.27, 14), '#d8b48c', place(x, 1.93, 3.1 - x * x * 0.12));
    add(P, chrome); }

  // ---- painted and black parts: the grille, belts
  { const P = new Parts();
    P.box(1.5, 0.62, 0.06, '#0a0a0b', [0, 2.08, 2.985]); for (let i = 0; i < 7; i++) P.box(1.3 - Math.abs(i - 3) * 0.02, 0.03, 0.05, '#2e3134', [0, 1.92 + i * 0.062, 3.03]); for (const s of [1, -1]) P.box(0.5, 0.2, 0.05, '#0c0c0d', [s * 0.56, 2.27, 3.02, 0, s * 0.16, s * 0.32]);
    P.cyl(0.16, 0.16, 0.1, '#141517', [0, 3.03, 2.13, Math.PI / 2, 0, 0], 18); P.cyl(0.1, 0.1, 0.12, '#5a5e63', [0, 3.03, 2.135, Math.PI / 2, 0, 0], 12); for (const x of [-0.325, 0, 0.325]) { P.cyl(0.135, 0.135, 0.02, '#4e0c0a', [x, 3.36, 1.865, Math.PI / 2, 0, 0], 16); P.box(0.27, 0.014, 0.02, '#8a8f94', [x, 3.36, 1.88]); }
    P.box(1.9, 0.04, 2.1, '#0d0c0c', [0, 1.71, -0.02]); P.box(1.5, 0.04, 0.6, '#0d0c0c', [0, 1.78, 2.6]); P.box(1.5, 0.04, 0.3, '#0d0c0c', [0, 1.8, -2.45]); for (const z of [1.76, -1.83]) P.box(1.2, 0.04, 1.4, '#0d0c0c', [0, 2.22, z]);
    add(P, hard); }

  // ---- lights: two angry yellow eyes, two round red ones behind, and the glow round them
  const eyes = new THREE.MeshBasicMaterial({ color: '#ffd84a', toneMapped: false }), tail = new THREE.MeshBasicMaterial({ color: '#ff3a24', toneMapped: false }), glows = [];
  { const P = new Parts(), s0 = new THREE.Shape([[0.4, 2.23], [0.66, 2.35], [0.8, 2.35], [0.74, 2.24], [0.52, 2.17]].map(([x, y]) => new THREE.Vector2(x, y))), W = '#ffffff';
    for (const s of [1, -1]) { const g = new THREE.ShapeGeometry(s0); if (s < 0) { g.scale(-1, 1, 1); const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const q = ix[k]; ix[k] = ix[k + 1]; ix[k + 1] = q; } } g.deleteAttribute('uv'); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 3.085 - Math.abs(p.getX(i)) * 0.045); P.add(g, W); }
    const m = P.mesh(eyes, { cast: false, receive: false }); group.add(m);
    const L = new Parts(); for (const s of [1, -1]) L.add(new THREE.SphereGeometry(0.135, 14, 7, 0, 7, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, 0.5), W, place(s * 0.68, 2.16, -2.63)); group.add(L.mesh(tail, { cast: false, receive: false }));
    const ring = new Parts(); for (const s of [1, -1]) ring.add(new THREE.TorusGeometry(0.145, 0.022, 6, 18), STEEL, place(s * 0.68, 2.16, -2.64)); add(ring, chrome, { cast: false });
    const gt = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(0.3, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
    for (const [x, y, z, c, r] of [[0.55, 2.26, 3.16, '#ffb52a', 0.75], [-0.55, 2.26, 3.16, '#ffb52a', 0.75], [0.68, 2.16, -2.75, '#ff2a14', 0.55], [-0.68, 2.16, -2.75, '#ff2a14', 0.55]]) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); q.scale.set(r, r * 0.8, 1); q.position.set(x, y, z); glows.push(q); group.add(q); } }
  // the glass at each end, and the name across the tail
  const cut = (map) => { const m = std({ map, metalness: 0.4, roughness: 0.12, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }); mats.push(m); return m; };
  group.add(patch(0.88, 0.31, 0.84, 0.012, cut(pane(false)))); group.add(patch(-2.06, -1.48, 0.8, 0.012, cut(pane(true))));
  const tag = cut(canvasTex(720, 192, (g) => { g.clearRect(0, 0, 720, 192); word(g, 'CAP CRUSHER', 360, 98, 138, -0.05, 610); })); { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.3), tag); m.position.set(0, 2.17, -2.672); m.rotation.y = Math.PI; group.add(m); }

  const POINTS = { eye: [0.8, 3.16, 0.8], engine: [0, 3.2, 1.5], mouth: [0.55, 3.75, 1.45], stack0: [-0.6, 3.85, -2.38], stack1: [-0.2, 4.08, -2.42], stack2: [0.2, 4.12, -2.43], stack3: [0.6, 3.9, -2.39] };
  if (loose) loose.stencil?.({ group, cut, canvasTex }); base.visible = false; const shake = { t: 0 }, mud = mudcoat(mats, { tyres: [rubber] });
  // ---- the STORM CHASER outfit: made the first time it is put on
  let kit = null; const own = { skin: paint.map, tag: tag.map };
  function outfit() {
    const g = new THREE.Group(), P = new Parts(), C = '#e6e9ec', K = '#23262b', y = 3.74, lamp = new THREE.MeshBasicMaterial({ color: '#fff4cf', toneMapped: false });
    for (const s of [1, -1]) { P.tube([[s * 0.66, y, 0.3], [s * 0.7, y, 0.1], [s * 0.7, y, -1.2], [s * 0.6, y, -1.4]], 0.03, K, false, 14, 6); for (const z of [0.12, -0.5, -1.2]) P.cyl(0.02, 0.026, y - topY(0.7, z) + 0.05, K, [s * 0.69, (y + topY(0.7, z)) / 2, z], 6); } for (const z of [0.3, -0.12, -0.42, -0.72, -1.05, -1.4]) P.cyl(0.022, 0.022, z === 0.3 || z === -1.4 ? 1.3 : 1.4, K, [0, y, z, 0, 0, Math.PI / 2], 6);
    // six lamps across the front of the rack, two behind
    const L = new Parts(); for (const x of [-0.55, -0.33, -0.11, 0.11, 0.33, 0.55]) { P.cyl(0.1, 0.075, 0.11, K, [x, y - 0.01, 0.35, Math.PI / 2, 0, 0], 14); L.cyl(0.086, 0.086, 0.02, '#ffffff', [x, y - 0.01, 0.41, Math.PI / 2, 0, 0], 14); } for (const x of [-0.45, 0.45]) { P.cyl(0.08, 0.06, 0.09, K, [x, y - 0.02, -1.45, Math.PI / 2, 0, 0], 12); L.cyl(0.068, 0.068, 0.02, '#ffffff', [x, y - 0.02, -1.5, Math.PI / 2, 0, 0], 12); }
    // an aerial, a box of something that hums, and the mast
    P.box(0.42, 0.2, 0.36, '#d9dcdf', [-0.4, y + 0.12, -0.75]); P.box(0.3, 0.03, 0.03, '#c4161c', [-0.4, y + 0.16, -0.56]); P.cyl(0.006, 0.012, 1.25, K, [0.6, y + 0.6, -1.25, -0.1, 0, 0], 5); P.cyl(0.045, 0.06, 0.34, K, [0.14, y + 0.17, -0.95], 10); g.add(P.mesh(hard)); g.add(L.mesh(lamp, { cast: false, receive: false }));
    // the dish: it goes round. Nobody has looked at what it says
    const dish = new THREE.Group(), D = new Parts(), bowl = new THREE.LatheGeometry([[0, 0], [0.12, 0.014], [0.24, 0.056], [0.34, 0.12], [0.355, 0.13], [0.34, 0.135], [0.235, 0.075], [0.12, 0.03], [0, 0.016]].map(([a, b]) => new THREE.Vector2(a, b)), 22); bowl.deleteAttribute('uv'); D.add(bowl, '#f2f3f1', place(0, 0.22, 0.04, Math.PI / 2 - 0.3, 0, 0)); D.cyl(0.05, 0.05, 0.12, K, [0, 0.04, 0], 10); D.box(0.07, 0.2, 0.06, K, [0, 0.14, -0.02]); for (const a of [0, 2.1, 4.2]) D.tube([[Math.cos(a) * 0.27, 0.24 + Math.sin(a) * 0.26, 0.14], [0, 0.33, 0.4]], 0.009, C, false, 2, 4); D.add(new THREE.SphereGeometry(0.045, 10, 7), '#c4161c', place(0, 0.33, 0.41)); dish.add(D.mesh(hard)); dish.position.set(0.14, y + 0.32, -0.95); g.add(dish);
    // the sign, read from the front and from behind
    const board = canvasTex(1024, 232, (c, w, h) => { c.fillStyle = '#c4161c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fbfaf5'; c.lineWidth = 12; c.strokeRect(14, 14, w - 28, h - 28); plain(c, 'STORM CHASER', w / 2, h / 2 + 6, 168, 900, '#fbfaf5'); }), sm = std({ map: board, metalness: 0.1, roughness: 0.5, envMapIntensity: 0.6 }); mats.push(sm); for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.29), sm); m.position.set(0, y + 0.23, -0.1 + s * 0.022); if (s < 0) m.rotation.y = Math.PI; m.castShadow = true; g.add(m); } { const B = new Parts(); B.box(1.32, 0.33, 0.036, K, [0, y + 0.23, -0.1]); g.add(B.mesh(hard)); }
    group.add(g); return { g, dish, skin: skin(true), tag: canvasTex(720, 192, (c) => { c.clearRect(0, 0, 720, 192); plain(c, 'STORM CHASER', 360, 98, 128, 610, '#fbfaf5', '#20242a'); }) };
  }
  function wear(on) { if (!on && !kit) return; kit ||= outfit(); kit.on = kit.g.visible = !!on; paint.map = on ? kit.skin : own.skin; tag.map = on ? kit.tag : own.tag; }
  return {
    edge, wear, get dressed() { return !!kit?.on; }, group: base, mud, under, turn(dt) { if (kit?.on) kit.dish.rotation.y += dt * 1.9; }, wheels: under.wheels, inside, glows, mats, setShade(k) { for (const m of mats) { m.userData.c ??= m.color.clone(); m.color.copy(m.userData.c).multiplyScalar(k); if (m.envMap) m.userData.e ??= m.envMapIntensity, m.envMapIntensity = m.userData.e * k; } },
    point(name, v) { return group.localToWorld(v.set(...(POINTS[name] || POINTS.engine))); },
    // d is the shared driving state (truckdrive.js): d.wheel has each wheel's travel, turn and roll
    update(d, dt, tb = null, on = true) {
      mud.set(d.mud || 0); shake.t += dt; if (kit?.on) kit.dish.rotation.y += dt * 1.9; const n = shake.t, buzz = (on ? 0.0035 + 0.004 * d.revs : 0) + (tb ? tb.near * 0.012 : 0);
      group.position.set(d.x, d.y + Math.sin(n * 67) * buzz, d.z); group.rotation.set(-d.pitch, d.yaw, d.roll + Math.sin(n * 53) * buzz * 0.6, 'YXZ');
      under.roll(d, dt);
    },
  };
}
