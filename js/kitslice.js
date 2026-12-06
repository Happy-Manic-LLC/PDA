// Cutting up label art. Used by tools/import-kits.html (which writes the pieces into assets/img/kits) and by the
// game's "made-up kits" debug switch. Plain canvas work, no three.js.
//
// A kit is one picture on a see-through background with three pieces side by side:
//   a portrait front label, a small neck label, a round cap top.
// They are found by the see-through gaps between them, so the pieces need not be evenly spaced.

const SOLID = 128;          // how solid a pixel must be (0-255) to count as part of a piece

function canvasOf(src) {
  if (src instanceof HTMLCanvasElement) return src;
  const c = document.createElement('canvas');
  c.width = src.naturalWidth || src.width; c.height = src.naturalHeight || src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}

/** Cut a kit picture into its pieces, left to right. Returns { front, neck, cap } canvases, each trimmed to its own edges. */
export function sliceKit(src, { speck = 0.012 } = {}) {
  const c = canvasOf(src), w = c.width, h = c.height;
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  // how many solid pixels in each column
  const col = new Uint32Array(w);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] >= SOLID) col[x]++;
  let runs = []; let run = null;
  for (let x = 0; x <= w; x++) {
    if (x < w && col[x] > 0) { run = run || { l: x, r: x, n: 0 }; run.r = x + 1; run.n += col[x]; }
    else if (run) { runs.push(run); run = null; }
  }
  // stray specks are not pieces
  runs = runs.filter((r) => r.r - r.l > w * speck && r.n > w * h * 0.0004);
  // more than three: parts of one piece have a hair of a gap between them, so join across the narrowest gaps
  // (the gaps between the pieces themselves can be narrow too, a hundredth of the picture, so there is no fixed width)
  const join = (i) => { runs[i].r = runs[i + 1].r; runs[i].n += runs[i + 1].n; runs.splice(i + 1, 1); };
  while (runs.length > 3) {
    let best = 0;
    for (let i = 1; i < runs.length - 1; i++) if (runs[i + 1].l - runs[i].r < runs[best + 1].l - runs[best].r) best = i;
    join(best);
  }
  if (runs.length < 3) throw new Error(`found ${runs.length} piece${runs.length === 1 ? '' : 's'}, expected 3 (front label, neck label, cap top) with see-through gaps between them`);
  const cut = (r) => {
    let t = h, b = -1;
    for (let y = 0; y < h; y++) for (let x = r.l; x < r.r; x++) if (d[(y * w + x) * 4 + 3] >= SOLID) { if (y < t) t = y; b = y; break; }
    const out = document.createElement('canvas'); out.width = r.r - r.l; out.height = b + 1 - t;
    out.getContext('2d').drawImage(c, r.l, t, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  };
  const [front, neck, cap] = runs.map(cut);
  return { front, neck, cap };
}

/** A copy no bigger than maxW x maxH (same proportions). */
export function fitInside(c, maxW, maxH) {
  const k = Math.min(1, maxW / c.width, maxH / c.height);
  if (k >= 1) return c;
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(c.width * k)); out.height = Math.max(1, Math.round(c.height * k));
  const x = out.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.drawImage(c, 0, 0, out.width, out.height);
  return out;
}

/** The round piece centred on a square (so it can be printed on a cap or stuck on as a sticker). */
export function squareUp(c, size = 512) {
  const out = document.createElement('canvas'); out.width = out.height = size;
  const k = size / Math.max(c.width, c.height), x = out.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(c, (size - c.width * k) / 2, (size - c.height * k) / 2, c.width * k, c.height * k);
  return out;
}

/**
 * The round LOOK UNDER CAP badge from the wide COLA-ISH label: a dark green disc with a yellow ring and crosshair
 * ticks, at the right-hand end. Found by its yellow; everything outside the ring that is not a tick is dropped.
 * Returns a square canvas with a see-through background.
 */
export function cropBadge(src, { from = 0.74, size = 512 } = {}) {
  const c = canvasOf(src), w = c.width, h = c.height;
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : (Math.round(y) * w + Math.round(x)) * 4);
  const yellow = (i) => i >= 0 && d[i + 3] > 200 && d[i] > 190 && d[i + 1] > 160 && d[i + 2] < 100 && d[i] - d[i + 2] > 110;
  const green = (i) => i >= 0 && d[i + 3] > 200 && d[i + 1] > d[i] + 4 && d[i + 1] > d[i + 2] + 15 && d[i] < 130 && d[i + 1] < 170;
  const dark = (i) => i >= 0 && d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] < 240;
  // the green disc: the columns and rows that hold a good run of green
  const x0 = Math.round(w * from), cols = new Uint32Array(w), rows = new Uint32Array(h);
  for (let y = 0; y < h; y++) for (let x = x0; x < w; x++) if (green((y * w + x) * 4)) { cols[x]++; rows[y]++; }
  const span = (a) => {
    const need = Math.max(...a) * 0.12; let lo = -1, hi = -1;
    for (let i = 0; i < a.length; i++) if (a[i] > need && need > 0) { if (lo < 0) lo = i; hi = i; }
    return [lo, hi];
  };
  const [l, r] = span(cols), [t, b] = span(rows);
  if (l < 0 || t < 0) throw new Error('no green badge found at the right-hand end of the label');
  const cx = (l + r + 1) / 2, cy = (t + b + 1) / 2, inner = (r - l + b - t + 2) / 4;
  // out from the green to the outside of the yellow ring (between the ticks, which sit on the straight lines)
  const walk = (ang, start, ok, miss, limit) => {
    let last = start, gap = 0;
    for (let s = start; s < limit && gap < miss; s++) {
      if (ok(at(cx + Math.cos(ang) * s, cy + Math.sin(ang) * s))) { last = s; gap = 0; } else gap++;
    }
    return last;
  };
  const ring = [];
  for (let k = 0; k < 8; k++) ring.push(walk(Math.PI / 8 + k * Math.PI / 4, inner * 0.8, (i) => yellow(i) || green(i) || dark(i), 3, inner * 1.5));
  ring.sort((p, q) => p - q);
  const disc = (ring[3] + ring[4]) / 2 + 1.5;
  // ...and along the straight lines to the tips of the ticks
  let reach = disc;
  for (let k = 0; k < 4; k++) reach = Math.max(reach, walk(k * Math.PI / 2, disc - 3, (i) => yellow(i) || dark(i), 4, disc * 1.4) + 1.5);
  const half = Math.ceil(reach + 2), S = half * 2;
  const cut = document.createElement('canvas'); cut.width = cut.height = S;
  const cx2 = cut.getContext('2d', { willReadFrequently: true });
  cx2.drawImage(c, Math.round(cx) - half, Math.round(cy) - half, S, S, 0, 0, S, S);
  const id = cx2.getImageData(0, 0, S, S), p = id.data;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, dx = x + 0.5 - half, dy = y + 0.5 - half, rr = Math.hypot(dx, dy);
    if (rr <= disc - 1) continue;
    const edge = Math.max(0, Math.min(1, disc - rr + 0.5));            // the soft rim of the disc
    // outside the disc only the ticks stay: yellow (and the dark line round it), close to one of the straight lines
    const onLine = Math.min(Math.abs(dx), Math.abs(dy)) < disc * 0.09 && rr < reach + 1;
    const ink = (p[i] > 150 && p[i + 1] > 125 && p[i + 2] < 125 && p[i] - p[i + 2] > 70) || p[i] + p[i + 1] + p[i + 2] < 240;
    p[i + 3] = Math.round(p[i + 3] * Math.max(edge, onLine && ink ? 1 : 0));
  }
  cx2.putImageData(id, 0, 0);
  return { canvas: squareUp(cut, size), cx, cy, disc, reach };
}

// ---------- a made-up kit, for trying the layout before real art arrives ----------
const lum = (hex) => { const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
function fitText(x, text, maxW, size, font) {
  let s = size;
  do { x.font = `${s}px ${font}`; s -= 2; } while (x.measureText(text).width > maxW && s > 8);
}
/** One kit picture drawn from a bottle type's name and colours: front label, neck label, cap top, left to right. */
export function drawDemoKit(type) {
  const c = document.createElement('canvas'); c.width = 1700; c.height = 1000;
  const x = c.getContext('2d');
  const base = type.labelColor || '#b5121b', dark = lum(base) < 0.45;
  const ink = dark ? '#f6ecd2' : '#1d1a16', accent = type.tint && lum(type.tint) < 0.75 ? type.tint : '#c8141c';
  const FONT = 'Impact, "Arial Black", sans-serif';
  const name = String(type.name || type.id).toUpperCase(), words = name.split(/[\s-]+/);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  // front label: portrait, 620 x 900
  {
    const L = 40, T0 = 50, W = 620, H = 900;
    x.fillStyle = base; x.beginPath(); x.roundRect(L, T0, W, H, 46); x.fill();
    x.lineWidth = 14; x.strokeStyle = ink; x.beginPath(); x.roundRect(L + 24, T0 + 24, W - 48, H - 48, 30); x.stroke();
    x.fillStyle = accent; x.fillRect(L + 31, T0 + 150, W - 62, 26); x.fillRect(L + 31, T0 + H - 176, W - 62, 26);
    x.fillStyle = ink;
    fitText(x, 'GENUINE', W - 200, 60, FONT); x.fillText('GENUINE', L + W / 2, T0 + 98);
    const rows = words.length > 2 ? [words.slice(0, -1).join(' '), words[words.length - 1]] : words;
    const rowH = Math.min(230, 470 / rows.length);
    rows.forEach((wd, i) => {
      fitText(x, wd, W - 110, rowH, FONT);
      x.fillText(wd, L + W / 2, T0 + H / 2 - 20 + (i - (rows.length - 1) / 2) * rowH);
    });
    fitText(x, 'SODA  ·  12 FL OZ', W - 160, 54, FONT); x.fillText('SODA  ·  12 FL OZ', L + W / 2, T0 + H - 100);
  }
  // neck label: a wide strip, 560 x 150
  {
    const L = 760, T0 = 420, W = 560, H = 150;
    x.fillStyle = base; x.fillRect(L, T0, W, H);
    x.fillStyle = accent; x.fillRect(L, T0, W, 16); x.fillRect(L, T0 + H - 16, W, 16);
    x.fillStyle = ink; fitText(x, name, W - 60, 92, FONT); x.fillText(name, L + W / 2, T0 + H / 2 + 4);
  }
  // cap top: a disc, 280 across
  {
    const cx = 1500, cy = 495, R = 140;
    x.fillStyle = base; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
    x.lineWidth = 12; x.strokeStyle = accent; x.beginPath(); x.arc(cx, cy, R - 20, 0, 7); x.stroke();
    x.fillStyle = ink;
    const mono = words.map((wd) => wd[0]).join('').slice(0, 2);
    fitText(x, mono, R * 1.25, 150, FONT); x.fillText(mono, cx, cy + 6);
  }
  return c;
}
