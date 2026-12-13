// The replacement pictures of a thing in the room, drawn in code from its intact picture (js/room.js asks for them,
// once each, and keeps them). Each replacement is a step worse (js/damage.js counts them):
//   1  the thing, with strips of grey duct tape across it
//   2  more tape, more crooked, and the thing a little darker
//   3  a cardboard cut-out of it: the picture flattened and tinted brown, a cut cardboard edge, a handwritten label
// and the cardboard one knocked about (its broken picture: folded over, a corner torn off).
// The pictures are the same size and shape as the intact one, so the thing's hit shape and box do not change.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// a small seeded random, so a thing's tape lands the same way every time the page opens
function rnd(seed) { let s = (Math.floor(seed * 9973) >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
export const HAND = "'Permanent Marker', 'Segoe Print', 'Bradley Hand', 'Chalkboard SE', 'Comic Sans MS', cursive";

function canvasFor(img, max) {
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.max(4, Math.round(img.width * s)); c.height = Math.max(4, Math.round(img.height * s));
  return [c, c.getContext('2d')];
}

// one strip of duct tape, centred on (0, 0) and running along x: len long, w wide, torn at both ends
function strip(x, len, w, R, dark) {
  const tear = (sx) => {     // a ragged end: a few points across the width
    const pts = [], n = 5;
    for (let i = 0; i <= n; i++) pts.push([sx * len / 2 + (R() - 0.5) * w * 0.35, -w / 2 + (w * i) / n]);
    return pts;
  };
  const a = tear(-1), b = tear(1).reverse();
  const path = (dy) => { x.beginPath(); x.moveTo(a[0][0], a[0][1] + dy); for (const p of a) x.lineTo(p[0], p[1] + dy); for (const p of b) x.lineTo(p[0], p[1] + dy); x.closePath(); };
  // its shadow on the thing, then the tape
  x.fillStyle = 'rgba(0,0,0,0.28)'; path(w * 0.12); x.fill();
  const g = x.createLinearGradient(0, -w / 2, 0, w / 2);
  const base = dark ? [128, 124, 116] : [156, 151, 141];      // (warm grey: the room's light is warm)
  const c = (k) => `rgb(${Math.round(base[0] * k)},${Math.round(base[1] * k)},${Math.round(base[2] * k)})`;
  g.addColorStop(0, c(1.08)); g.addColorStop(0.18, c(1)); g.addColorStop(0.8, c(0.86)); g.addColorStop(1, c(0.7));
  x.fillStyle = g; path(0); x.fill();
  // the cloth in it: fine lines along the strip, and a crease or two across
  x.save(); path(0); x.clip();
  x.lineWidth = Math.max(0.6, w * 0.025);
  for (let y = -w / 2 + w * 0.08; y < w / 2; y += Math.max(1.6, w * 0.07)) {
    x.strokeStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${(0.04 + R() * 0.05).toFixed(3)})`;
    x.beginPath(); x.moveTo(-len, y); x.lineTo(len, y); x.stroke();
  }
  for (let i = 0; i < 2; i++) {
    const cx = (R() - 0.5) * len * 0.7;
    x.strokeStyle = 'rgba(0,0,0,0.16)'; x.lineWidth = Math.max(0.8, w * 0.05);
    x.beginPath(); x.moveTo(cx, -w / 2); x.lineTo(cx + (R() - 0.5) * w * 0.6, w / 2); x.stroke();
  }
  x.fillStyle = 'rgba(255,255,255,0.13)'; x.fillRect(-len, -w * 0.42, len * 2, w * 0.12);   // the shine along it
  x.restore();
}

// steps 1 and 2: taped up
export function taped(img, step, seed, max = 768) {
  const [c, x] = canvasFor(img, max), W = c.width, H = c.height, R = rnd(seed + step * 0.37);
  x.drawImage(img, 0, 0, W, H);
  x.globalCompositeOperation = 'source-atop';      // the tape stays on the thing
  if (step >= 2) { x.fillStyle = 'rgba(26,18,10,0.2)'; x.fillRect(0, 0, W, H); }   // a little darker: it has been through a lot
  // Patches, not a wrapping: a strip or two across a crack (an X now and then), short, about as wide as real tape
  // looks on a thing that size (narrower on a big thing, a good share of a small one). Step 2 adds more, at worse angles.
  const m = Math.min(W, H), big = Math.max(W, H), n = step >= 2 ? 4 : 2;
  const w0 = clamp(m * 0.11, 5, big * 0.07);
  for (let i = 0; i < n; i++) {
    const w = w0 * (0.85 + R() * 0.3);
    const side = i % 2 ? 1 : -1, tilt = step >= 2 ? 0.35 + R() * 0.8 : 0.45 + R() * 0.35;
    const ang = side * tilt;
    // the first two make an X over the same spot; step 2's extras go elsewhere
    const at = i < 2 ? 0 : i;
    const cx = W * (at ? 0.25 + R() * 0.5 : 0.4 + R() * 0.2), cy = H * (at ? 0.25 + R() * 0.5 : 0.38 + R() * 0.24);
    x.save(); x.translate(cx, cy); x.rotate(ang);
    strip(x, Math.min(big * (0.32 + R() * 0.18), m * 1.1), w, R, step >= 2);
    x.restore();
  }
  return c;
}

// step 3: a cardboard stand-in. knocked: its broken picture
export function cardboard(img, label, seed, max = 768, knocked = false) {
  const [c, x] = canvasFor(img, max), W = c.width, H = c.height, R = rnd(seed + 7.1);
  const e = Math.max(2, Math.round(Math.min(W, H) * 0.035));       // how much of the cut edge shows
  // the silhouette, filled: the dark outside of the cut, then the light corrugated inside of it
  const fill = (inset, color) => {
    const t = document.createElement('canvas'); t.width = W; t.height = H;
    const y = t.getContext('2d');
    y.drawImage(img, inset, inset, W - inset * 2, H - inset * 2);
    y.globalCompositeOperation = 'source-in'; y.fillStyle = color; y.fillRect(0, 0, W, H);
    x.drawImage(t, 0, 0);
  };
  fill(0, '#4a321a');
  fill(e * 0.35, '#c79e66');
  // the face of it: the picture, flattened and tinted brown, a little inside the edge
  const t = document.createElement('canvas'); t.width = W; t.height = H;
  const y = t.getContext('2d');
  y.drawImage(img, e, e, W - e * 2, H - e * 2);
  try {
    const d = y.getImageData(0, 0, W, H), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      const l = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255, f = 0.6 + (l - 0.5) * 0.42;
      p[i] = clamp(204 * f, 0, 255); p[i + 1] = clamp(158 * f, 0, 255); p[i + 2] = clamp(104 * f, 0, 255);
    }
    y.putImageData(d, 0, 0);
  } catch { y.globalCompositeOperation = 'source-atop'; y.fillStyle = 'rgba(176,132,82,0.85)'; y.fillRect(0, 0, W, H); }
  // the ribs under the paper: faint stripes
  y.globalCompositeOperation = 'source-atop';
  const rib = Math.max(3, Math.round(Math.min(W, H) * 0.03));
  for (let i = 0; i * rib < W; i++) { y.fillStyle = i % 2 ? 'rgba(255,236,200,0.06)' : 'rgba(60,36,14,0.07)'; y.fillRect(i * rib, 0, rib, H); }
  x.drawImage(t, 0, 0);
  // the label, in marker, across the middle
  x.globalCompositeOperation = 'source-atop';
  const words = String(label || '').toUpperCase();
  if (words) {
    const fs = Math.min(H * 0.3, (W * 0.78) / Math.max(2.2, words.length * 0.66));
    x.save(); x.translate(W / 2 + (R() - 0.5) * W * 0.06, H * 0.52); x.rotate(-0.08 + (R() - 0.5) * 0.06);
    x.font = `700 ${Math.round(fs)}px ${HAND}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(255,240,215,0.35)'; x.fillText(words, fs * 0.03, fs * 0.04);
    x.fillStyle = '#17110b'; x.fillText(words, 0, 0);
    // underlined, twice, badly
    x.strokeStyle = '#17110b'; x.lineWidth = Math.max(1, fs * 0.06); x.lineCap = 'round';
    const tw = Math.min(W * 0.8, x.measureText(words).width);
    for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(-tw * 0.45, fs * (0.55 + k * 0.17)); x.quadraticCurveTo(0, fs * (0.62 + k * 0.12 + (R() - 0.5) * 0.1), tw * 0.42, fs * (0.5 + k * 0.2)); x.stroke(); }
    x.restore();
  }
  if (knocked) {
    // folded over along a line from the top to the bottom: one side in shadow, the crease, and a corner torn off
    const a = W * (0.3 + R() * 0.4), b = W * (0.3 + R() * 0.4);
    x.fillStyle = 'rgba(28,16,6,0.32)';
    x.beginPath(); x.moveTo(a, 0); x.lineTo(W, 0); x.lineTo(W, H); x.lineTo(b, H); x.closePath(); x.fill();
    x.lineWidth = Math.max(1.5, W * 0.012);
    x.strokeStyle = 'rgba(255,235,200,0.5)'; x.beginPath(); x.moveTo(a - 1.5, 0); x.lineTo(b - 1.5, H); x.stroke();
    x.strokeStyle = 'rgba(30,18,6,0.6)'; x.beginPath(); x.moveTo(a + 1.5, 0); x.lineTo(b + 1.5, H); x.stroke();
    x.globalCompositeOperation = 'destination-out';
    x.beginPath(); x.moveTo(W * 0.6, 0);
    for (let i = 1; i < 7; i++) { const k = i / 7; x.lineTo(W * (0.6 + 0.4 * k) + (R() - 0.5) * W * 0.05, H * 0.35 * k + (R() - 0.5) * H * 0.05); }
    x.lineTo(W, H * 0.35); x.lineTo(W, 0); x.closePath(); x.fill();
  }
  return c;
}
