// Factory errors that are printed (COLA-ICH, the 2099 date, the frowning clown): the label art is copied onto a canvas
// and painted over. What to paint, and where, is in config/vault.json (brands > error > paint), in the picture's own
// pixels. Used for the kit's front label on the 3D bottle (js/bottle.js) and the wide label in the six-pack panel.

// the average colour of a strip of the picture (what a box is filled with before new words go in)
function stripColour(x, sx, sy, sw, sh) {
  const W = x.canvas.width, H = x.canvas.height;
  sx = Math.max(0, Math.min(W - 1, Math.round(sx))); sy = Math.max(0, Math.min(H - 1, Math.round(sy)));
  sw = Math.max(1, Math.min(W - sx, Math.round(sw))); sh = Math.max(1, Math.min(H - sy, Math.round(sh)));
  const d = x.getImageData(sx, sy, sw, sh).data;
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  return n ? [r / n, g / n, b / n] : [240, 230, 210];
}
// fill a box with a colour and a little grain, so a patch does not look like a sticker
function patch(x, bx, by, bw, bh, [r, g, b]) {
  x.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
  x.fillRect(bx, by, bw, bh);
  for (let i = 0; i < bw * bh / 9; i++) {
    const k = (Math.random() - 0.5) * 18;
    x.fillStyle = `rgba(${(r + k) | 0},${(g + k) | 0},${(b + k) | 0},0.55)`;
    x.fillRect(bx + Math.random() * bw, by + Math.random() * bh, 1.5, 1.5);
  }
}

/** pic: an image, bitmap or canvas of the label. spec: { copy } | { text, box, font, color, align } | { frown }. Returns a canvas. */
export function paintMisprint(pic, spec) {
  const w = pic.naturalWidth || pic.width, h = pic.naturalHeight || pic.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.drawImage(pic, 0, 0, w, h);
  if (!spec) return c;
  if (Array.isArray(spec.copy)) {
    // a piece of the art over another place (the C of COLA over the S of ISH)
    const [sx, sy, sw, sh, dx, dy, dw, dh] = spec.copy;
    const tmp = document.createElement('canvas'); tmp.width = sw; tmp.height = sh;
    tmp.getContext('2d').drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
    x.drawImage(tmp, 0, 0, sw, sh, dx, dy, dw, dh);
  }
  if (spec.text && Array.isArray(spec.box)) {
    const [bx, by, bw, bh] = spec.box;
    patch(x, bx, by, bw, bh, stripColour(x, bx, by - 7, bw, 5));
    x.font = spec.font || `bold ${Math.round(bh * 0.9)}px serif`;
    x.fillStyle = spec.color || '#222';
    x.textBaseline = 'alphabetic';
    const al = spec.align || 'left';
    x.textAlign = al;
    const tx = al === 'right' ? bx + bw - 2 : al === 'center' ? bx + bw / 2 : bx + 2;
    x.save(); x.globalAlpha = 0.92;
    x.fillText(spec.text, tx, by + bh * 0.86, bw);
    x.restore();
  }
  if (Array.isArray(spec.frown)) {
    // paint the smile out in the colour of the face just above it, then draw the corners of the mouth down
    const [bx, by, bw, bh] = spec.frown;
    const face = stripColour(x, bx + bw * 0.3, by - 4, bw * 0.4, 3);
    x.save();
    x.beginPath(); x.ellipse(bx + bw / 2, by + bh / 2, bw / 2 + 1, bh / 2 + 1, 0, 0, Math.PI * 2);
    x.fillStyle = `rgb(${face[0] | 0},${face[1] | 0},${face[2] | 0})`; x.fill();
    const lw = Math.max(2, bh * 0.2);
    x.lineCap = 'round'; x.lineJoin = 'round';
    const path = () => { x.beginPath(); x.moveTo(bx + bw * 0.1, by + bh * 0.9); x.quadraticCurveTo(bx + bw / 2, by + bh * 0.05, bx + bw * 0.9, by + bh * 0.9); };
    path(); x.strokeStyle = '#d4121e'; x.lineWidth = lw * 1.9; x.stroke();      // the red lips
    path(); x.strokeStyle = '#151515'; x.lineWidth = lw * 0.7; x.stroke();      // the line of the mouth
    x.restore();
  }
  return c;
}

// the six-pack panel's wide label with the misprint painted in (a picture address), made once per label
const flatCache = new Map();
export function misprintFlatUrl(src, spec) {
  const key = src + JSON.stringify(spec || {});
  if (!flatCache.has(key)) {
    flatCache.set(key, new Promise((ok) => {
      const im = new Image();
      im.onload = () => { try { ok(paintMisprint(im, spec).toDataURL('image/webp', 0.9)); } catch { ok(src); } };
      im.onerror = () => ok(src);
      im.src = src;
    }));
  }
  return flatCache.get(key);
}
