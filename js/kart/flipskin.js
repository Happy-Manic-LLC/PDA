// Go-kart test: FLIP TOP's body: its lines, and the paint on them (after ../reference/flip-top/). Everything here is in
// tyre diameters, as the drawing is: z forward from halfway between the axles, y up from the ground, x out from the middle.
// flip.js makes the panels out of the lines and turns it all into metres.
import { canvasTex, rng } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
// a smooth line through points [z, value], z going down
export function curve(P) {
  const m = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return (z) => { if (z >= P[0][0]) return P[0][1]; let i = 0; while (i < P.length - 2 && z < P[i + 1][0]) i++; const a = P[i], b = P[i + 1], h = b[0] - a[0], t = clamp((z - a[0]) / h), u = t * t, w = u * t; return (2 * w - 3 * u + 1) * a[1] + (w - 2 * u + t) * h * m[i] + (3 * u - 2 * w) * b[1] + (w - u) * h * m[i + 1]; };
}
export const NOSE = 1.5, TAIL = -1.6, DOOR = [0.378, -0.585];
// the bottom edge: over the front wheel, down to the sill, over the back wheel
export const under = curve([[1.5, 1.05], [1.45, 1.03], [1.37, 1.06], [1.27, 1.15], [1.16, 1.196], [1.05, 1.202], [0.92, 1.196], [0.78, 1.165], [0.64, 1.09], [0.52, 0.99], [0.44, 0.925], [0.36, 0.9], [0.1, 0.895], [-0.2, 0.9], [-0.38, 0.93], [-0.52, 1.0], [-0.66, 1.1], [-0.8, 1.17], [-0.94, 1.198], [-1.06, 1.202], [-1.17, 1.19], [-1.27, 1.13], [-1.34, 1.05], [-1.41, 1.015], [-1.6, 0.998]]);
// the top edge, and how far out it is
export const crown = curve([[1.5, 1.315], [1.45, 1.345], [1.32, 1.385], [1.12, 1.425], [0.9, 1.44], [0.65, 1.436], [0.38, 1.428], [-0.2, 1.424], [-0.55, 1.426], [-0.75, 1.446], [-0.95, 1.462], [-1.12, 1.456], [-1.28, 1.438], [-1.45, 1.424], [-1.6, 1.408]]);
export const wide = curve([[1.5, 0.545], [1.44, 0.57], [1.3, 0.592], [1.08, 0.6], [0.85, 0.593], [0.6, 0.562], [0.38, 0.537], [-0.1, 0.532], [-0.45, 0.542], [-0.7, 0.578], [-0.95, 0.6], [-1.15, 0.6], [-1.3, 0.592], [-1.45, 0.58], [-1.6, 0.558]]);
const inner = curve([[1.5, 0.44], [1.3, 0.455], [0.9, 0.46], [0.5, 0.47], [0.3, 0.482], [-0.5, 0.482], [-0.75, 0.462], [-1.6, 0.45]]);
// one station of the side, from the bottom edge (v = 0) up and over to where the top starts (v = 1)
export function side(z, v) {
  const yb = under(z), yt = crown(z), w = wide(z), xi = inner(z), arch = clamp((yb - 0.9) / 0.2), r = 0.085 + 0.045 * arch, ys = yt - r;
  if (v > 0.68) { const a = (v - 0.68) / 0.32 * Math.PI / 2; return [xi + (w * 0.992 - xi) * Math.cos(a) ** 0.82, ys + r * Math.sin(a) ** 0.9]; }
  const t = v / 0.68, y = lerp(yb, ys, t), door = 0.905 + 0.095 * Math.sin(Math.min(1, t / 0.55) * Math.PI / 2) - 0.012 * clamp((t - 0.6) / 0.4), fender = 1 + 0.004 * Math.cos(t * 7) - 0.03 * Math.sin(t * Math.PI) ** 2 * (1 - t) - 0.008 * t;
  return [w * lerp(door, fender, arch), y];
}

// ---------------------------------------------------------------- the picture: both sides, the roof, the tail, and a plain bit
export const TW = 2176, TH = 1792, S = 684, Y1 = 1.74, SH = 600;          // S = dots to one diameter; a side is SH dots high
export const uvSide = (z, y, left) => [(left ? NOSE + 0.02 - z : z - TAIL + 0.02) * S / TW, 1 - ((Y1 - y) * S + (left ? 0 : SH)) / TH];
export const uvRoof = (x, z) => [(20 + (0.32 - z) * S) / TW, 1 - (SH * 2 + 20 + (0.42 - x) * 0.94 * S * 0.86) / TH];          // (seen from above with the nose to the left: the left side of the truck is at the bottom)
export const uvTail = (x, y) => [(700 + (0.56 - x) * S) / TW, 1 - (SH * 2 + 40 + (1.47 - y) * S) / TH];
export const uvPlain = (a, b) => [(1540 + clamp(a) * 440) / TW, 1 - (SH * 2 + 40 + clamp(b) * 440) / TH];

const LIME = ['#d9ff2e', '#a6e60c', '#5f9a04'], VIOLET = ['#c04bff', '#8a14d8', '#43067a'];
export function paint() {
  return canvasTex(TW, TH, (g) => {
    const base = (x, y, w, h, Q, n = 1) => {          // black, with violet in it where the light catches
      const gr = g.createLinearGradient(0, y, 0, y + h); for (const [t, c] of [[0, '#1a0a2b'], [0.34, '#220b3a'], [0.44, '#110620'], [0.6, '#0a0412'], [1, '#07030d']]) gr.addColorStop(t, c); g.fillStyle = gr; g.fillRect(x, y, w, h);
      for (let i = 0; i < w * h / 115 * n; i++) { const q = Q(); g.fillStyle = q < 0.55 ? 'rgba(126,46,190,.55)' : q < 0.85 ? 'rgba(178,92,240,.6)' : 'rgba(236,205,255,.75)'; const r = 0.6 + Q() * 1.2; g.fillRect(x + Q() * w, y + Q() * h, r, r); }
    };
    const blob = (pts) => { g.beginPath(); const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!i) g.moveTo(mx, my); else g.quadraticCurveTo(a[0], a[1], mx, my); } { const a = pts[0], b = pts[1]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); };
    // a splash: a fat line that runs out to a point, with a dark edge, a wet shine along the top of it and a shadow underneath
    const splash = (px, [hi, mid, lo], { line = 6, shine = 1 } = {}) => {
      const n = 44, at = (t) => { const f = t * (px.length - 1), i = Math.min(px.length - 2, f | 0), u = f - i, p = [px[Math.max(0, i - 1)], px[i], px[i + 1], px[Math.min(px.length - 1, i + 2)]]; return [0, 1, 2].map((k) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * u + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * u * u + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * u * u * u)); };
      const C = Array.from({ length: n + 1 }, (_, i) => at(i / n)), N = C.map((c, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
      const band = (lo1, hi1) => { const A = [], B = []; C.forEach((c, i) => { const w = Math.max(0.5, c[2]) * (1 + 0.1 * Math.sin(i * 0.9 + c[0] * 0.02)); A.push([c[0] + N[i][0] * w * lo1, c[1] + N[i][1] * w * lo1]); B.unshift([c[0] + N[i][0] * w * hi1, c[1] + N[i][1] * w * hi1]); }); return [...A, ...B]; };
      const up = N[(n / 2) | 0][1] < 0 ? 1 : -1, full = band(-1, 1); g.lineJoin = 'round'; blob(full); g.strokeStyle = '#12021e'; g.lineWidth = line * 2; g.stroke();
      const ys = C.map((c) => c[1]), gr = g.createLinearGradient(0, Math.min(...ys) - 30, 0, Math.max(...ys) + 30); gr.addColorStop(0, hi); gr.addColorStop(0.5, mid); gr.addColorStop(1, lo); g.fillStyle = mid; g.fill(); g.save(); blob(full); g.clip(); g.fillStyle = gr; g.globalAlpha = 0.75; g.fillRect(0, 0, TW, TH); g.globalAlpha = 1;
      blob(band(-up * 1.1, -up * 0.45)); g.fillStyle = lo; g.globalAlpha = 0.8; g.fill(); g.globalAlpha = 1; blob(band(up * 0.18, up * 0.62)); g.fillStyle = hi; g.globalAlpha = 0.85; g.fill(); g.globalAlpha = shine; const w1 = band(up * 0.5, up * 0.7); g.fillStyle = 'rgba(255,255,255,.85)'; for (const [a, b] of [[0.12, 0.3], [0.42, 0.62], [0.72, 0.8]]) { const i0 = (a * n) | 0, i1 = (b * n) | 0; blob([...w1.slice(i0, i1), ...w1.slice(w1.length - i1, w1.length - i0)]); g.fill(); } g.restore(); g.globalAlpha = 1;
    };
    const drop = (x, y, r, [hi, mid, lo], sq = 1) => { g.save(); g.translate(x, y); g.scale(1, sq); g.beginPath(); g.arc(0, 0, r + 2.5, 0, 7); g.fillStyle = '#12021e'; g.fill(); const gr = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); gr.addColorStop(0, hi); gr.addColorStop(0.6, mid); gr.addColorStop(1, lo); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-r * 0.35, -r * 0.4, r * 0.28, r * 0.17, -0.6, 0, 7); g.fill(); g.restore(); };
    const word = (t, x, y, size, width, tilt = 0) => {
      g.save(); g.translate(x, y); g.rotate(tilt); g.transform(1, 0, -0.24, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.font = `900 ${size}px Impact, "Arial Black", sans-serif`; const m = g.measureText(t).width; g.scale(width / m, 1); const b = size * 0.36;
      g.strokeStyle = '#0c0214'; g.lineWidth = size * 0.26; g.strokeText(t, 0, b); g.strokeStyle = '#7d1fc4'; g.lineWidth = size * 0.17; g.strokeText(t, 0, b); g.strokeStyle = '#1a0526'; g.lineWidth = size * 0.085; g.strokeText(t, size * 0.012, b + size * 0.02);
      const gr = g.createLinearGradient(0, b - size * 0.8, 0, b); gr.addColorStop(0, '#fff6d2'); gr.addColorStop(0.45, '#fbe7a4'); gr.addColorStop(0.55, '#f2cf78'); gr.addColorStop(1, '#e2b053'); g.fillStyle = gr; g.fillText(t, 0, b); g.restore();
    };
    for (const left of [true, false]) {
      const Q = rng(77), X = (z) => (left ? NOSE + 0.02 - z : z - TAIL + 0.02) * S, Y = (y) => (Y1 - y) * S, P = (l) => l.map(([z, y, w]) => [X(z), Y(y), w * S]);
      g.save(); g.translate(0, left ? 0 : SH); g.beginPath(); g.rect(0, 0, TW, SH); g.clip(); base(0, 0, 2048, SH, Q); { const Q1 = rng(31); base(2048, 0, TW - 2048, SH, Q1); }
      // violet first: along the bottom of both arches and the sill
      splash(P([[0.6, 1.16, 0.03], [0.47, 1.17, 0.034], [0.37, 1.21, 0.02], [0.33, 1.27, 0.003]]), VIOLET); splash(P([[0.5, 1.08, 0.03], [0.4, 1.09, 0.024], [0.31, 1.075, 0.014], [0.24, 1.09, 0.003]]), VIOLET);
      splash(P([[1.36, 1.045, 0.01], [1.27, 1.165, 0.03], [1.1, 1.225, 0.04], [0.9, 1.222, 0.045], [0.72, 1.17, 0.05], [0.58, 1.09, 0.055], [0.46, 1.0, 0.05], [0.36, 0.955, 0.03], [0.24, 0.965, 0.004]]), VIOLET);
      splash(P([[0.12, 0.93, 0.02], [-0.02, 0.975, 0.02], [-0.14, 0.99, 0.012], [-0.2, 0.975, 0.002]]), VIOLET);
      splash(P([[0.36, 0.905, 0.01], [0.2, 0.92, 0.024], [0, 0.915, 0.026], [-0.2, 0.93, 0.028], [-0.4, 0.97, 0.036], [-0.56, 1.06, 0.045], [-0.74, 1.165, 0.045], [-0.95, 1.225, 0.042], [-1.13, 1.225, 0.036], [-1.27, 1.16, 0.028], [-1.36, 1.05, 0.02]]), VIOLET);
      // then lime over it: up off the front corner, over the wheel, and a tongue that curls back on itself
      splash(P([[1.0, 1.33, 0.03], [0.86, 1.378, 0.034], [0.7, 1.392, 0.028], [0.57, 1.37, 0.02], [0.5, 1.325, 0.013], [0.53, 1.288, 0.004]]), LIME); splash(P([[1.22, 1.25, 0.02], [1.15, 1.33, 0.022], [1.05, 1.385, 0.014], [0.97, 1.402, 0.002]]), LIME);
      splash(P([[1.4, 1.05, 0.008], [1.34, 1.13, 0.024], [1.22, 1.235, 0.042], [1.05, 1.312, 0.052], [0.88, 1.325, 0.054], [0.72, 1.285, 0.05], [0.6, 1.235, 0.034], [0.5, 1.2, 0.016], [0.43, 1.185, 0.002]]), LIME);
      splash(P([[0.36, 1.02, 0.004], [0.3, 0.975, 0.02], [0.2, 0.955, 0.016], [0.13, 0.99, 0.003]]), LIME);
      splash(P([[-0.7, 1.25, 0.03], [-0.86, 1.352, 0.034], [-1.02, 1.392, 0.03], [-1.17, 1.38, 0.02], [-1.26, 1.335, 0.01], [-1.3, 1.29, 0.002]]), LIME); splash(P([[-0.4, 1.06, 0.02], [-0.5, 1.17, 0.018], [-0.61, 1.25, 0.01], [-0.68, 1.28, 0.002]]), LIME);
      splash(P([[0.08, 0.905, 0.004], [-0.06, 0.925, 0.014], [-0.22, 0.965, 0.024], [-0.38, 1.035, 0.034], [-0.54, 1.13, 0.045], [-0.72, 1.235, 0.052], [-0.92, 1.305, 0.055], [-1.1, 1.302, 0.05], [-1.24, 1.24, 0.04], [-1.33, 1.15, 0.024], [-1.37, 1.07, 0.004]]), LIME);
      // the last of the bed, behind the wheel: both run on round the corner to the tail
      splash(P([[-1.33, 1.075, 0.012], [-1.41, 1.05, 0.026], [-1.51, 1.05, 0.03], [-1.62, 1.075, 0.026]]), VIOLET); splash(P([[-1.35, 1.12, 0.006], [-1.43, 1.105, 0.018], [-1.53, 1.13, 0.02], [-1.63, 1.2, 0.014]]), LIME); { const Q2 = rng(12); for (let i = 0; i < 9; i++) drop(X(lerp(-1.36, -1.57, Q2())), Y(lerp(1.17, 1.4, Q2())), 2.2 + Q2() ** 3 * 9, i % 3 ? LIME : VIOLET); }
      // and what it threw off
      for (let i = 0; i < 78; i++) { const z = lerp(1.4, -1.34, Q()), y = lerp(under(z) + 0.16, crown(z) + 0.02, Q() ** 0.8), r = 2.2 + Q() ** 3 * 13; if (z < 0.33 && z > -0.55 && y > 0.98) { if (Q() < 0.7) continue; } drop(X(z), Y(y), r, Q() < 0.34 ? LIME : Q() < 0.6 ? VIOLET : ['#ffffff', '#b9a6c9', '#4d3560'], 0.8 + Q() * 0.3); }
      // the name: all of it between the front edge of the door and the pipes, which stand over the back of it, with room to spare when you look at it from behind a bit
      word('FLIP', X(0.045), Y(1.292), 156, 350, -0.17); word('TOP', X(0.03 + (left ? -0.04 : 0.045)), Y(1.08), 156, 294, -0.17);
      // the gaps round the door
      g.strokeStyle = 'rgba(3,0,8,.9)'; g.lineWidth = 5; for (const z of DOOR) { g.beginPath(); g.moveTo(X(z), Y(1.5)); g.lineTo(X(z), Y(0.85)); g.stroke(); } g.fillStyle = '#d5d8dc'; g.beginPath(); g.roundRect(X(-0.47) - 30, Y(1.352), 60, 13, 6); g.fill();
      g.restore();
    }
    { const Q = rng(5); base(0, SH * 2, TW, TH - SH * 2, Q);
      // the roof: the name, the right way up for the camera behind it
      const cx = 20 + (0.32 + 0.14) * S, cy = SH * 2 + 20 + 0.42 * 0.94 * S * 0.86; g.save(); g.translate(cx, cy); g.rotate(-Math.PI / 2); g.scale(-1, 1); word('FLIP', 0, -92, 206, 372, -0.05); word('TOP', 0, 100, 206, 316, -0.05); g.restore();
      // the tail: the name again, and soda along the bottom
      const X = (x) => 700 + (0.56 - x) * S, Y = (y) => SH * 2 + 40 + (1.47 - y) * S, P = (l) => l.map(([z, y, w]) => [X(z), Y(y), w * S]); g.save(); g.beginPath(); g.rect(690, SH * 2 + 20, 1.16 * S + 20, 0.56 * S); g.clip();
      splash(P([[0.62, 1.09, 0.02], [0.35, 1.045, 0.022], [0.1, 1.05, 0.02], [-0.15, 1.035, 0.024], [-0.4, 1.06, 0.03], [-0.62, 1.14, 0.03]]), VIOLET); splash(P([[-0.02, 1.06, 0.003], [-0.12, 1.09, 0.02], [-0.25, 1.085, 0.03], [-0.38, 1.12, 0.036], [-0.62, 1.27, 0.05]]), LIME); splash(P([[0.62, 1.26, 0.04], [0.46, 1.1, 0.024], [0.36, 1.085, 0.012], [0.3, 1.1, 0.002]]), LIME);
      for (let i = 0; i < 18; i++) drop(X(lerp(0.5, -0.5, Q())), Y(lerp(1.1, 1.4, Q())), 2 + Q() ** 2 * 6, Q() < 0.4 ? LIME : VIOLET); word('FLIP TOP', X(0), Y(1.262), 148, 440, -0.05); g.restore(); }
  });
}
