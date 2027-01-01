// Go-kart test: painted letters. The two titles on the choice screen, and whatever else is painted by hand in the garage.
// The letters are cut out by hand here, not a font: a phone that has no Impact on it still gets the same poster.
// Each is a shape one high; the first number is how wide it is, then its outline, then the hole in it if it has one.
const L = {
  M: [1.05, [0, 0, 0.35, 0.01, 0.53, 0.4, 0.71, 0, 1.05, 0.02, 1.05, 1, 0.75, 1, 0.76, 0.5, 0.61, 0.84, 0.45, 0.84, 0.29, 0.5, 0.3, 1, 0, 0.99]],
  I: [0.5, [0, 0, 0.5, 0.01, 0.5, 0.23, 0.4, 0.23, 0.4, 0.77, 0.5, 0.77, 0.5, 1, 0, 0.99, 0, 0.77, 0.1, 0.77, 0.1, 0.23, 0, 0.23]],
  U: [0.87, [0, 0.01, 0.31, 0, 0.31, 0.62, 0.37, 0.73, 0.5, 0.73, 0.56, 0.62, 0.56, 0, 0.87, 0.01, 0.87, 0.73, 0.7, 1, 0.17, 1, 0, 0.73]],
  S: [0.87, [0.13, 0, 0.85, 0, 0.85, 0.27, 0.36, 0.26, 0.32, 0.3, 0.32, 0.36, 0.74, 0.37, 0.87, 0.5, 0.87, 0.86, 0.73, 1, 0.02, 1, 0.02, 0.73, 0.5, 0.74, 0.55, 0.7, 0.55, 0.64, 0.13, 0.63, 0, 0.5, 0, 0.13]],
  T: [0.87, [0, 0, 0.87, 0.02, 0.86, 0.29, 0.59, 0.28, 0.59, 1, 0.27, 1, 0.28, 0.28, 0.01, 0.28]],
  O: [0.9, [0.16, 0, 0.73, 0, 0.9, 0.16, 0.9, 0.84, 0.73, 1, 0.16, 1, 0, 0.84, 0, 0.16], [0.35, 0.26, 0.55, 0.26, 0.59, 0.32, 0.59, 0.68, 0.55, 0.74, 0.35, 0.74, 0.31, 0.68, 0.31, 0.32]],
  N: [0.91, [0, 0, 0.31, 0, 0.61, 0.5, 0.61, 0, 0.91, 0.01, 0.91, 1, 0.62, 1, 0.3, 0.48, 0.3, 1, 0, 0.99]],
  E: [0.79, [0, 0, 0.78, 0.01, 0.77, 0.26, 0.3, 0.25, 0.3, 0.38, 0.67, 0.38, 0.67, 0.62, 0.3, 0.62, 0.3, 0.75, 0.79, 0.75, 0.79, 1, 0, 1]],
  R: [0.91, [0, 0, 0.69, 0, 0.87, 0.15, 0.87, 0.46, 0.75, 0.58, 0.91, 1, 0.57, 1, 0.44, 0.65, 0.3, 0.65, 0.3, 1, 0, 0.99], [0.3, 0.23, 0.54, 0.23, 0.57, 0.27, 0.57, 0.38, 0.54, 0.42, 0.3, 0.42]],
  C: [0.85, [0.16, 0, 0.84, 0, 0.84, 0.3, 0.37, 0.29, 0.31, 0.36, 0.31, 0.65, 0.37, 0.71, 0.85, 0.71, 0.85, 1, 0.16, 1, 0, 0.84, 0, 0.16]],
  K: [0.94, [0, 0, 0.3, 0, 0.3, 0.34, 0.54, 0, 0.91, 0.01, 0.6, 0.44, 0.94, 1, 0.58, 1, 0.38, 0.66, 0.3, 0.77, 0.3, 1, 0, 0.99]],
  P: [0.87, [0, 0, 0.69, 0, 0.87, 0.15, 0.87, 0.51, 0.7, 0.67, 0.3, 0.67, 0.3, 1, 0, 1], [0.3, 0.24, 0.53, 0.24, 0.57, 0.28, 0.57, 0.39, 0.53, 0.43, 0.3, 0.43]],
  L: [0.75, [0, 0, 0.3, 0, 0.3, 0.73, 0.75, 0.73, 0.75, 1, 0, 1]],
  A: [0.95, [0.27, 0, 0.68, 0, 0.95, 1, 0.64, 1, 0.6, 0.83, 0.35, 0.83, 0.31, 1, 0, 1], [0.475, 0.3, 0.55, 0.61, 0.4, 0.61]],
  D: [0.89, [0, 0, 0.65, 0, 0.89, 0.2, 0.89, 0.8, 0.65, 1, 0, 1], [0.3, 0.26, 0.5, 0.26, 0.58, 0.34, 0.58, 0.66, 0.5, 0.74, 0.3, 0.74]],
  G: [0.88, [0.16, 0, 0.85, 0, 0.85, 0.28, 0.37, 0.28, 0.31, 0.34, 0.31, 0.66, 0.37, 0.73, 0.58, 0.73, 0.58, 0.63, 0.46, 0.63, 0.46, 0.42, 0.88, 0.42, 0.88, 1, 0.16, 1, 0, 0.84, 0, 0.16]],
  Y: [0.92, [0, 0, 0.34, 0, 0.46, 0.3, 0.58, 0, 0.92, 0, 0.61, 0.62, 0.61, 1, 0.31, 1, 0.31, 0.62]],
  B: [0.88, [0, 0, 0.68, 0, 0.84, 0.14, 0.84, 0.38, 0.74, 0.49, 0.88, 0.6, 0.88, 0.86, 0.72, 1, 0, 1], [0.3, 0.22, 0.52, 0.22, 0.55, 0.26, 0.55, 0.36, 0.52, 0.4, 0.3, 0.4], [0.3, 0.6, 0.54, 0.6, 0.58, 0.64, 0.58, 0.74, 0.54, 0.78, 0.3, 0.78]],
  W: [1.2, [0, 0, 0.3, 0, 0.36, 0.55, 0.48, 0.12, 0.72, 0.12, 0.84, 0.55, 0.9, 0, 1.2, 0, 1.03, 1, 0.74, 1, 0.6, 0.52, 0.46, 1, 0.17, 1]],
  V: [0.94, [0, 0, 0.32, 0, 0.47, 0.58, 0.62, 0, 0.94, 0, 0.64, 1, 0.3, 1]],
  H: [0.88, [0, 0, 0.3, 0, 0.3, 0.36, 0.58, 0.36, 0.58, 0, 0.88, 0, 0.88, 1, 0.58, 1, 0.58, 0.63, 0.3, 0.63, 0.3, 1, 0, 1]],
  F: [0.76, [0, 0, 0.76, 0, 0.76, 0.27, 0.3, 0.27, 0.3, 0.42, 0.66, 0.42, 0.66, 0.67, 0.3, 0.67, 0.3, 1, 0, 1]],
  '!': [0.42, [0.03, 0, 0.42, 0, 0.35, 0.64, 0.1, 0.64], null, [0.08, 0.73, 0.37, 0.73, 0.37, 1, 0.08, 1]],
  "'": [0.24, [0, 0, 0.24, 0, 0.16, 0.34, 0.05, 0.34]], '&': [0, []], ' ': [0.34, []],
};
const dice = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const GAP = 0.09;
export const wide = (text) => [...text].reduce((n, c) => n + (L[c]?.[0] ?? 0.4) + GAP, -GAP);

// one line of it as a path. warp(x, y) = where a point of it (0 to 1 across and down) really goes; R = nobody cuts two letters the same
export function trace(text, x, y, w, h, warp = null, R = null) {
  const p = new Path2D(), k = w / wide(text); let at = 0; for (const c of text) {
    const g = L[c] || L[' '], tilt = R ? (R() - 0.5) * 0.05 : 0, up = R ? (R() - 0.5) * 0.045 : 0; for (const poly of g.slice(1)) { if (!poly?.length) continue; for (let i = 0; i < poly.length; i += 2) { const u = poly[i], v = poly[i + 1], a = (at + u + (v - 0.5) * tilt) * k / w, b = v + up + (u - g[0] / 2) * tilt, [X, Y] = warp ? warp(a, b) : [a, b], px = x + X * w, py = y + Y * h; i ? p.lineTo(px, py) : p.moveTo(px, py); } p.closePath(); } at += g[0] + GAP; }
  return p;
}
const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// painted letters with a side to them: a black edge, a thick red side going down and back, the face in two colours, and the brush marks
export function chunky(g, path, { box: [x, y, w, h], deep = 0.09, back = [0.35, 1], face = ['#fff27a', '#ffc81e', '#f4791c', '#c9201a'], side = ['#8f0f16', '#4a070c'], ink = '#120a07', line = 0.05, R = dice(5) }) {
  const D = h * deep, n = Math.max(6, Math.round(D / 1.5)); g.save(); g.lineJoin = 'round';
  // the shadow of all of it, the black round it, and its side
  g.strokeStyle = ink; g.lineWidth = h * line * 2.4; for (let i = n; i >= 0; i -= 2) { g.save(); g.translate(back[0] * D * i / n, back[1] * D * i / n); g.stroke(path); g.restore(); }
  for (let i = n; i > 0; i--) { g.save(); g.translate(back[0] * D * i / n, back[1] * D * i / n); g.fillStyle = i > n * 0.55 ? side[1] : side[0]; g.fill(path, 'evenodd'); g.restore(); }
  g.lineWidth = h * line; g.stroke(path);
  // the face
  const q = g.createLinearGradient(0, y, 0, y + h); face.forEach((c, i) => q.addColorStop(face.length > 1 ? Math.min(1, i / (face.length - 1)) : 0, c)); g.fillStyle = q; g.fill(path, 'evenodd');
  g.save(); g.clip(path, 'evenodd');
  // brush marks along it, thin places where the board shows, and a wet highlight along the top of every letter
  for (let i = 0; i < w * 0.55; i++) { const a = x + R() * w, b = y + R() * h, l = h * (0.08 + R() * 0.32), t = R(); g.strokeStyle = t < 0.42 ? `rgba(255,246,190,${0.05 + R() * 0.13})` : t < 0.86 ? `rgba(150,20,10,${0.04 + R() * 0.1})` : `rgba(60,20,10,${0.05 + R() * 0.1})`; g.lineWidth = 1 + R() * h * 0.012; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + l * 0.5, b + (R() - 0.5) * h * 0.03, a + l, b + (R() - 0.5) * h * 0.04); g.stroke(); }
  g.translate(-h * 0.012, -h * 0.02); g.strokeStyle = 'rgba(255,255,235,.75)'; g.lineWidth = h * 0.022; g.globalCompositeOperation = 'source-atop'; g.save(); g.translate(h * 0.03, h * 0.045); g.stroke(path); g.restore(); g.globalCompositeOperation = 'source-over';
  g.restore();
  g.restore();
}
// mud, flung from the lower left
function splat(g, W, H, n, R, hue = ['#3b2413', '#54351c', '#2a190d']) { for (let i = 0; i < n; i++) { const a = -0.2 - R() * 1.1, l = (R() ** 1.7) * W * 0.95, x = W * 0.02 + Math.cos(a) * l, y = H * 0.98 + Math.sin(a) * l * 0.75, r = (0.6 + R() ** 3 * 9) * W / 1200 * (1.25 - l / W); g.fillStyle = hue[(R() * 3) | 0]; g.beginPath(); g.ellipse(x, y, r * (1 + R() * 1.4), r, a, 0, 7); g.fill(); } }
// a truck, side on, one long: big tyres, a cab, a bed, pipes. (Only its shape: it is on posters)
export function truckShape(g, x, y, s, body = '#c4161c', dark = '#120a07', air = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(air); const w = (a, b) => { g.fillStyle = dark; g.beginPath(); g.arc(a, b, 0.17, 0, 7); g.fill(); for (let i = 0; i < 14; i++) { g.save(); g.translate(a, b); g.rotate(i / 14 * 6.283); g.fillRect(0.15, -0.02, 0.045, 0.04); g.restore(); } g.fillStyle = '#d9dcdf'; g.beginPath(); g.arc(a, b, 0.075, 0, 7); g.fill(); g.fillStyle = dark; g.beginPath(); g.arc(a, b, 0.035, 0, 7); g.fill(); };
  g.strokeStyle = dark; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0.24, -0.17); g.lineTo(0.76, -0.17); g.moveTo(0.24, -0.17); g.lineTo(0.4, -0.3); g.moveTo(0.76, -0.17); g.lineTo(0.62, -0.3); g.stroke();
  const p = new Path2D('M0.04 -0.28 L0.04 -0.43 L0.33 -0.45 L0.41 -0.62 L0.66 -0.62 L0.74 -0.45 L0.99 -0.42 L1.0 -0.28 Z'); g.lineWidth = 0.035; g.lineJoin = 'round'; g.stroke(p); g.fillStyle = body; g.fill(p); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(0.06, -0.42, 0.9, 0.03); g.fillStyle = '#bfe0ea'; g.beginPath(); g.moveTo(0.44, -0.585); g.lineTo(0.53, -0.585); g.lineTo(0.53, -0.46); g.lineTo(0.385, -0.46); g.closePath(); g.moveTo(0.56, -0.585); g.lineTo(0.645, -0.585); g.lineTo(0.7, -0.46); g.lineTo(0.56, -0.46); g.closePath(); g.fill();
  g.strokeStyle = '#d9dcdf'; g.lineWidth = 0.028; for (const a of [0.3, 0.355]) { g.beginPath(); g.moveTo(a, -0.45); g.lineTo(a - 0.03, -0.74); g.stroke(); } w(0.22, -0.17); w(0.79, -0.17); g.restore();
}
const burst = (g, x, y, r, n, a, b) => { for (let i = 0; i < n * 2; i++) { const q = i / n * Math.PI, t = (i + 1) / n * Math.PI; g.fillStyle = i % 2 ? a : b; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); g.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); g.closePath(); g.fill(); } };
const paper = (g, W, H, R, n = 900) => { for (let i = 0; i < n; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(40,20,0,.06)'; g.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 2); } g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = W / 300; for (const x of [0.5]) { g.beginPath(); g.moveTo(x * W, 0); g.lineTo(x * W, H); g.stroke(); } g.beginPath(); g.moveTo(0, H * 0.5); g.lineTo(W, H * 0.5); g.stroke(); };

// ---------------------------------------------------------------- I MUST MONSTER TRUCK!
// a truck show poster: SUNDAY SUNDAY SUNDAY without the Sunday. The letters are clear of the board, so it can stand on its own (board = with it)
export function truckTitle(W = 1200, board = true) {
  const H = Math.round(W * 0.7), c = make(W, H), g = c.getContext('2d'), R = dice(93), k = W / 1200;
  if (board) {
    g.save(); const m = 10 * k, edge = new Path2D(); edge.moveTo(m, m * 1.6); for (let i = 1; i <= 12; i++) edge.lineTo(m + (W - 2 * m) * i / 12, m * (1 + R() * 0.8)); for (let i = 1; i <= 8; i++) edge.lineTo(W - m * (0.8 + R() * 0.6), m + (H - 2 * m) * i / 8); for (let i = 11; i >= 0; i--) edge.lineTo(m + (W - 2 * m) * i / 12, H - m * (0.8 + R() * 0.8)); edge.closePath(); g.fillStyle = '#f0a01c'; g.fill(edge); g.clip(edge);
    burst(g, W * 0.52, H * 0.5, W, 17, '#ffcf2e', '#f07a18'); const q = g.createRadialGradient(W * 0.52, H * 0.5, W * 0.12, W * 0.52, H * 0.5, W * 0.72); q.addColorStop(0, 'rgba(255,240,150,.5)'); q.addColorStop(0.45, 'rgba(230,90,10,.05)'); q.addColorStop(1, 'rgba(120,10,10,.72)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    // dirt along the bottom, and two tyre tracks up out of it
    g.fillStyle = '#4b2e18'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.9); for (let i = 0; i <= 40; i++) g.lineTo(W * i / 40, H * (0.905 + 0.03 * Math.sin(i * 1.7) * R())); g.lineTo(W, H); g.fill();
    paper(g, W, H, R, 1500); g.restore();
  }
  // I MUST small, on a slant; MONSTER swelling to the right; TRUCK! as big as it goes
  const A = [70 * k, 48 * k, 470 * k, 128 * k], B = [44 * k, 196 * k, 1106 * k, 236 * k], C = [96 * k, 466 * k, 1012 * k, 288 * k];
  g.save(); g.translate(A[0], A[1]); g.rotate(-0.035); chunky(g, trace('I MUST', 0, 0, A[2], A[3], null, R), { box: [0, 0, A[2], A[3]], deep: 0.12, face: ['#ffffff', '#fff3cf', '#ffd98a'], side: ['#1f3f8f', '#0e1f4d'], R }); g.restore();
  if (board) truckShape(g, 700 * k, 208 * k, 360 * k, '#2f6fd0', '#120a07', -0.2);
  chunky(g, trace('MONSTER', B[0], B[1], B[2], B[3], (a, b) => [a, b * (0.86 + 0.24 * Math.sin(a * Math.PI)) - 0.12 * Math.sin(a * Math.PI) + 0.03], R), { box: B, R });
  chunky(g, trace('TRUCK!', C[0], C[1], C[2], C[3], (a, b) => [a + (0.5 - b) * 0.035, b * (0.92 + 0.12 * a) - 0.06 * a], R), { box: C, deep: 0.1, face: ['#ffef6a', '#ffb81a', '#ee4d17', '#b3121a'], R });
  splat(g, W, H, 150, R); return c;
}
// ---------------------------------------------------------------- PLEASE DRINK AGAIN
// a tin soda sign that has hung outside for years: enamel, a white line, two holes for the nails, and rust round them
export function sodaTitle(W = 1200) {
  const H = Math.round(W * 0.7), c = make(W, H), g = c.getContext('2d'), R = dice(41), k = W / 1200, r = (x, y, w, h, q) => { g.beginPath(); g.roundRect(x * k, y * k, w * k, h * k, q * k); };
  r(8, 12, 1184, 818, 74); g.fillStyle = '#5c0d10'; g.fill(); r(8, 6, 1184, 810, 74); const q = g.createLinearGradient(0, 0, W * 0.4, H); q.addColorStop(0, '#e23038'); q.addColorStop(0.45, '#c3141f'); q.addColorStop(1, '#990c17'); g.fillStyle = q; g.fill(); r(34, 30, 1132, 762, 56); g.lineWidth = 11 * k; g.strokeStyle = '#fbf3e2'; g.stroke();
  // the cap, half off the corner of it
  g.save(); r(40, 36, 1120, 750, 50); g.clip(); g.translate(1010 * k, 660 * k); g.rotate(0.3); g.fillStyle = '#e9b63c'; g.beginPath(); for (let i = 0; i < 42; i++) { const a = i / 42 * 6.283, l = (i % 2 ? 222 : 246) * k; g.lineTo(Math.cos(a) * l, Math.sin(a) * l); } g.closePath(); g.fill(); g.fillStyle = '#c98f1f'; g.beginPath(); g.arc(0, 0, 190 * k, 0, 7); g.fill(); g.fillStyle = '#f3cd62'; g.beginPath(); g.arc(0, 0, 178 * k, 0, 7); g.fill(); g.restore();
  const line = (t, x, y, w, h) => { const p = trace(t, x * k, y * k, w * k, h * k); g.save(); g.lineJoin = 'round'; g.translate(7 * k, 9 * k); g.fillStyle = g.strokeStyle = '#4d070c'; g.lineWidth = 9 * k; g.stroke(p); g.fill(p, 'evenodd'); g.restore(); g.save(); g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = '#fdf6e6'; g.lineWidth = 9 * k; g.stroke(p); g.fill(p, 'evenodd'); g.restore(); };
  line('PLEASE', 100, 92, 700, 188); line('DRINK', 100, 326, 640, 188); line('AGAIN', 100, 560, 640, 188);
  // the shine, the nails, the rust
  g.save(); r(8, 6, 1184, 810, 74); g.clip(); g.globalAlpha = 0.16; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W * 0.62, 0); g.lineTo(W * 0.2, H); g.lineTo(0, H); g.fill(); g.globalAlpha = 1; for (const [x, y, n] of [[80, 70, 60], [1120, 70, 60], [80, 752, 50], [600, 812, 70], [1120, 752, 90]]) { for (let i = 0; i < n; i++) { const a = R() * 6.28, l = R() ** 2 * 62; g.fillStyle = `rgba(${90 + R() * 60 | 0},${40 + R() * 26 | 0},16,${0.12 + R() * 0.4})`; g.beginPath(); g.ellipse((x + Math.cos(a) * l) * k, (y + Math.sin(a) * l + R() * 16) * k, (2 + R() * 9) * k, (2 + R() * 7) * k, 0, 0, 7); g.fill(); } g.fillStyle = '#2a1712'; g.beginPath(); g.arc(x * k, y * k, 10 * k, 0, 7); g.fill(); g.fillStyle = '#c9ced1'; g.beginPath(); g.arc((x - 2) * k, (y - 2) * k, 7 * k, 0, 7); g.fill(); } g.restore();
  return c;
}

// ---------------------------------------------------------------- the two keys by the door: the board they hang on, a tag for each, and what was sprayed on the tarp
export function keyBoard() {
  const c = make(768, 540), g = c.getContext('2d'), R = dice(17); g.fillStyle = '#a9743e'; g.fillRect(0, 0, 768, 540); for (let i = 0; i < 260; i++) { g.strokeStyle = R() < 0.5 ? 'rgba(90,50,15,.18)' : 'rgba(255,220,160,.12)'; g.lineWidth = 1 + R() * 3; const y = R() * 540; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(250, y + R() * 16 - 8, 500, y + R() * 16 - 8, 768, y + R() * 10 - 5); g.stroke(); } g.lineWidth = 16; g.strokeStyle = '#6b431d'; g.strokeRect(8, 8, 752, 524); g.fillStyle = '#c9ced1'; for (const [x, y] of [[34, 34], [734, 34], [34, 506], [734, 506]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  chunky(g, trace('TAKE ONE', 120, 42, 528, 92, null, R), { box: [120, 42, 528, 92], deep: 0.08, face: ['#fff', '#fff3cf', '#ffd98a'], side: ['#b3121a', '#5c0a0e'], R }); g.fillStyle = 'rgba(40,20,5,.5)'; g.font = 'italic 700 25px Georgia, serif'; g.textAlign = 'center'; g.fillText('(the other one stays home and sulks)', 384, 512); return c;
}
export function keyTag(who) {
  const c = make(300, 400), g = c.getContext('2d'), R = dice(who.length), F = who === 'flip'; g.fillStyle = '#f3e6c4'; g.beginPath(); g.moveTo(70, 0); g.lineTo(230, 0); g.lineTo(300, 70); g.lineTo(300, 400); g.lineTo(0, 400); g.lineTo(0, 70); g.closePath(); g.fill(); g.save(); g.clip(); for (let i = 0; i < 700; i++) { g.fillStyle = R() < 0.5 ? 'rgba(120,80,20,.07)' : 'rgba(255,255,255,.12)'; g.fillRect(R() * 300, R() * 400, 1 + R() * 4, 1 + R() * 2); } g.fillStyle = 'rgba(60,40,20,.16)'; g.beginPath(); g.ellipse(246, 330, 40, 30, 0.4, 0, 7); g.fill(); g.restore();
  g.fillStyle = '#b3121a'; g.beginPath(); g.arc(150, 44, 25, 0, 7); g.fill(); g.fillStyle = '#3a2a18'; g.beginPath(); g.arc(150, 44, 13, 0, 7); g.fill(); truckShape(g, 40, 372, 220, F ? '#3b1a66' : '#c4161c', '#120a07', 0); if (F) { g.strokeStyle = '#a6e22e'; g.lineWidth = 6; g.beginPath(); g.moveTo(66, 294); g.quadraticCurveTo(140, 312, 240, 290); g.stroke(); }
  const L2 = (t, x, y, w, h) => chunky(g, trace(t, x, y, w, h, null, R), { box: [x, y, w, h], deep: 0.07, line: 0.07, face: F ? ['#e6ff9a', '#a6e22e', '#5c9a12'] : ['#ffef6a', '#ffb81a', '#ee4d17'], side: F ? ['#4a1f86', '#22103f'] : ['#8f0f16', '#4a070c'], R }); if (F) { L2('FLIP', 58, 84, 184, 74); L2('TOP', 70, 172, 160, 66); } else { L2('CAP', 86, 78, 128, 48); L2('CRUSHER', 22, 132, 256, 50); L2('SHAKEN', 40, 192, 220, 50); } return c;
}
export function tarpPaint() {
  const c = make(512, 440), g = c.getContext('2d'), R = dice(29); g.fillStyle = '#2f6db8'; g.fillRect(0, 0, 512, 440); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; for (let x = 0; x < 512; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 440); g.stroke(); } for (let y = 0; y < 440; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  for (const [a, b, x1, y1] of [[0, 146, 512, 150], [0, 292, 512, 288], [170, 0, 174, 440], [342, 0, 338, 440]]) { g.strokeStyle = 'rgba(10,30,70,.35)'; g.lineWidth = 5; g.beginPath(); g.moveTo(a, b); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(190,220,255,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(a + 3, b + 3); g.lineTo(x1 + 3, y1 + 3); g.stroke(); } g.lineWidth = 12; g.strokeStyle = '#24579a'; g.strokeRect(6, 6, 500, 428); g.fillStyle = '#d9c26a'; for (let i = 0; i <= 8; i++) for (const y of [14, 426]) { g.beginPath(); g.arc(14 + i * 60.5, y, 6, 0, 7); g.fill(); }
  // white spray paint, and what ran out of it
  const p = trace('DOOR', 96, 128, 320, 150, null, R); g.save(); g.globalAlpha = 0.9; g.shadowColor = '#fff'; g.shadowBlur = 9; g.fillStyle = '#f7f4ea'; g.fill(p, 'evenodd'); g.restore(); g.strokeStyle = 'rgba(247,244,234,.85)'; for (const [x, l, w] of [[128, 60, 6], [212, 38, 5], [263, 84, 6], [377, 46, 5], [402, 26, 4]]) { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, 268); g.lineTo(x, 268 + l); g.stroke(); }
  g.fillStyle = '#b9bdc0'; for (const [x, y, w, h, a] of [[62, 330, 120, 26, 0.5], [408, 70, 90, 26, -0.7], [300, 392, 100, 24, 0.1]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(-w / 2, 0, w, 2); g.fillStyle = '#b9bdc0'; g.restore(); } return c;
}

// ---------------------------------------------------------------- what is up on the garage wall: six posters off old shows, and the post
// one picture, four across and two down; a square of it is a poster three wide and four high
export function garageWall() {
  const S = 256, c = make(S * 4, S * 8 / 3 | 0), g = c.getContext('2d'), h = S * 4 / 3, R = dice(8), at = (i, fn) => { g.save(); g.translate((i % 4) * S, ((i / 4) | 0) * h); g.beginPath(); g.rect(0, 0, S, h); g.clip(); fn(); g.restore(); };
  const big = (t, x, y, w, hh, o = {}) => chunky(g, trace(t, x, y, w, hh, null, R), { box: [x, y, w, hh], deep: 0.1, line: 0.07, R, ...o }), small = (t, y, size, hex, x = S / 2) => { g.fillStyle = hex; g.font = `900 ${size}px Impact, "Arial Narrow", "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y, S - 16); };
  at(0, () => { g.fillStyle = '#1c2f7a'; g.fillRect(0, 0, S, h); burst(g, S / 2, h * 0.5, S * 1.3, 11, '#24409c', '#1a2a6a'); truckShape(g, 22, h * 0.74, 212, '#d3182a', '#0b0b10', -0.24); big('MUD', 26, 18, 128, 60); big('BOWL', 60, 82, 172, 58); g.fillStyle = '#5a3a1c'; g.fillRect(0, h * 0.8, S, h); small("'91  NO SHIRTS. NO REFUNDS.", h * 0.86, 21, '#ffd23a'); small('BRING A TOWEL', h * 0.94, 19, '#fff'); });
  at(1, () => { g.fillStyle = '#ffc81e'; g.fillRect(0, 0, S, h); burst(g, S / 2, h * 0.55, S * 1.3, 13, '#ff9d1a', '#ffd23a'); big('TRUCK', 14, 16, 226, 74); big('VS', 88, 104, 78, 52, { face: ['#fff', '#cfe4ff'], side: ['#1f3f8f', '#0e1f4d'] }); big('BUS', 48, 172, 160, 74); small('ONE NIGHT ONLY', h * 0.81, 27, '#17130c'); small('THE BUS LOST', h * 0.9, 24, '#b3121a'); });
  at(2, () => { g.fillStyle = '#7a0c12'; g.fillRect(0, 0, S, h); burst(g, S / 2, h * 0.62, S * 1.3, 9, '#93121a', '#6b090f'); big('CRUSH', 14, 14, 226, 72, { face: ['#fff', '#ffe28a', '#ff9d1a'] }); truckShape(g, 24, h * 0.7, 208, '#2c2c32', '#050506', 0.06); g.fillStyle = '#c9ced1'; for (let i = 0; i < 3; i++) g.fillRect(24 + i * 74, h * 0.71, 64, 18); small('COUNTY FAIR 1993', h * 0.84, 27, '#ffd23a'); small('KIDS UNDER 4 FEET CRUSH FREE', h * 0.93, 18, '#fff'); });
  at(3, () => { g.fillStyle = '#17130c'; g.fillRect(0, 0, S, h); big('BOTTLE', 14, 20, 226, 62); big('BOWL', 50, 92, 156, 62); g.fillStyle = '#c4161c'; g.beginPath(); g.roundRect(78, 178, 100, 100, 50); g.fill(); g.fillStyle = '#fbf3e2'; g.font = '900 60px Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2', S / 2, 232); small('SECOND PLACE IS A PLACE', h * 0.9, 20, '#ffd23a'); });
  at(4, () => { g.fillStyle = '#2f6b33'; g.fillRect(0, 0, S, h); burst(g, S / 2, h * 0.5, S * 1.3, 12, '#3a7f3e', '#2a5f2e'); big('TRACTOR', 12, 20, 232, 56); big('PULL', 50, 82, 156, 58); truckShape(g, 44, h * 0.755, 168, '#e8a11c', '#0c140c'); small('TRACTOR PULLED BACK', h * 0.82, 24, '#fff'); small('9 INJURED. 1 PROUD.', h * 0.92, 22, '#ffd23a'); });
  at(5, () => { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, S, h); g.fillStyle = '#b3121a'; g.fillRect(0, 0, S, 96); big('SUNDAY', 12, 20, 230, 58, { face: ['#fff', '#ffef9a', '#ffc81e'] }); for (let i = 0; i < 2; i++) big('SUNDAY', 12, 112 + i * 74, 230, 58); small('(IT WAS MOVED TO TUESDAY)', h * 0.86, 20, '#17130c'); small('HARVEST DOME, 1994', h * 0.94, 19, '#17130c'); });
  // the post: what lies on top of the pile
  at(6, () => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, S, h); g.fillStyle = '#d3182a'; g.fillRect(0, 0, S, 54); small('FINAL NOTICE', 28, 40, '#fff'); small('(THE NINTH)', 78, 24, '#d3182a'); g.fillStyle = '#8a8272'; for (let i = 0; i < 9; i++) g.fillRect(22, 106 + i * 17, 120 + R() * 90, 6); small('YOU OWE', 276, 26, '#17130c'); small('MOST OF IT', 310, 40, '#d3182a'); });
  at(7, () => { g.fillStyle = '#b98f5c'; g.fillRect(0, 0, S, h); g.strokeStyle = '#6d5233'; g.lineWidth = 10; g.strokeRect(5, 5, S - 10, h - 10); small('KEYS', 40, 46, '#3a2a18'); });
  paper(g, 0, 0, R, 0); g.fillStyle = 'rgba(60,40,10,.1)'; for (let i = 0; i < 500; i++) g.fillRect(R() * c.width, R() * c.height, 1 + R() * 2, 1 + R() * 2);
  return c;
}
