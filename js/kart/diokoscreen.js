// Go-kart test: the little CRT in DIOKO-KRUSHER's cab. A face in glowing pink pixels, messages scrolling by underneath, a
// LOADING wheel, static, and a blue error screen. Which faces and which words: config/dioko-krusher.json.
// It is a picture 96 pixels across and 72 down, drawn at double size a dozen times a second while he is near.
import * as THREE from 'three';

const W = 96, H = 72, S = 2, PINK = '#ff3df0', DIM = '#8a1f86';
// a small capital-letters font: five columns a letter, the lowest bit is the top pixel
const FONT = {}; for (const [c, h] of Object.entries({ A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141413E', E: '7F49494941', F: '7F09090901', G: '3E41415173', H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F021C027F', N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '2649494932', T: '03017F0103', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0304780403', Z: '6159494D43',
  0: '3E5149453E', 1: '00427F4000', 2: '7249494946', 3: '2141494D33', 4: '1814127F10', 5: '2745454539', 6: '3C4A494931', 7: '4121110907', 8: '3649494936', 9: '464949291E', '.': '0060600000', ',': '0080703000', '!': '00005F0000', '?': '0201590906', ':': '0000140000', "'": '0007030000', '’': '0007030000', '-': '0808080808', '/': '2010080402', '(': '001C224100', ')': '0041221C00', '+': '08083E0808', '%': '2313086462', '#': '147F147F14', '*': '2A1C7F1C2A', '=': '1414141414', '—': '0808080808080808' })) FONT[c] = h.match(/../g).map((q) => parseInt(q, 16));
const wide = (t) => [...t].reduce((n, c) => n + (FONT[c]?.length ?? 3) + 1, 0);

export function buildScreen(cfg) {
  const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const s = { base: 'idle', face: null, left: 0, text: '', x: 0, glitch: 0, time: 0, due: 0, blink: 3, level: 0, drawn: '' };
  const px = (x, y, w = 1, h = 1) => g.fillRect(x * S, y * S, w * S, h * S);
  function letters(t, x, y, k = 1) { for (const c of t) { const f = FONT[c]; if (f) f.forEach((b, i) => { for (let j = 0; j < 8; j++) if (b >> j & 1) px(x + i * k, y + j * k, k, k); }); x += ((f?.length ?? 3) + 1) * k; } }
  const nameNow = () => (s.left > 0 && s.face) || s.base;
  function face(f) {
    const open = s.level > 0.08 ? 1 + Math.round(Math.min(1, s.level) * 2 * Math.random() + s.level) : 0, shut = s.blink < 0.12 && f.rows.length;
    f.rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = row[i]; if (c !== '#' && c !== '+' && c !== 'm') continue; if (shut && j < 6) { if (j !== 3 || c === 'm') continue; } g.fillStyle = c === '+' ? DIM : PINK; const x = 8 + i * 4, y = 5 + j * 4 + (c === 'm' && open ? (j > 7 ? open : -(open >> 1)) : 0); px(x, y, 3.5, 3.5); if (c === 'm' && open > 1 && Math.random() < 0.6) { g.fillStyle = DIM; px(x, y - 4 * (j > 7 ? 1 : -1), 3.5, 3.5); } } });
  }
  function draw() {
    const name = nameNow(), f = cfg.faces[name] || cfg.faces.idle, how = f.draw; s.drawn = name; g.setTransform(1, 0, 0, 1, 0, 0); g.shadowBlur = 0;
    if (how === 'blue') {
      g.fillStyle = '#1238d6'; g.fillRect(0, 0, W * S, H * S); g.fillStyle = '#eaf2ff'; const l = f.lines || [':(']; letters(l[0], 7, 6, 3); l.slice(1, 5).forEach((t, i) => letters(t, 7, 34 + i * 10)); const pc = `${Math.min(99, Math.floor(s.time * 9.3 % 100))}%`; letters(pc, W - 6 - wide(pc), 8); if (Math.random() < 0.12) { g.fillStyle = '#ffffff'; px(0, Math.random() * H, W, 1); }
    } else {
      g.fillStyle = '#12040f'; g.fillRect(0, 0, W * S, H * S); g.fillStyle = 'rgba(255,40,230,.09)'; g.fillRect(4, 4, W * S - 8, H * S - 8); g.shadowColor = '#ff2be0'; g.shadowBlur = 5; g.fillStyle = PINK;
      if (how === 'wheel') { const n = 10, at = Math.floor(s.time * 11) % n; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, k = ((i - at + n * 2) % n) / n; g.globalAlpha = 0.12 + 0.88 * k ** 2; px(Math.round(46 + Math.cos(a) * 17), Math.round(29 + Math.sin(a) * 17), 5, 5); } g.globalAlpha = 1; } else if (f.rows) face(f);
      if (how === 'static' || s.glitch > 0) {
        // the picture tears sideways in strips, and snows
        g.shadowBlur = 0; const n = how === 'static' ? 7 : 3; for (let i = 0; i < n; i++) { const y = (Math.random() * H | 0) * S, h = (2 + Math.random() * 8 | 0) * S, dx = (Math.random() - 0.5) * 30; g.drawImage(cv, 0, y, W * S, h, dx, y, W * S, h); }
        for (let i = 0; i < (how === 'static' ? 260 : 50); i++) { g.fillStyle = ['#ffffff', '#ff7bf3', '#7a7480', '#2c1230'][Math.random() * 4 | 0]; px(Math.random() * W | 0, Math.random() * H | 0, 1 + Math.random() * 3 | 0, 1); } g.fillStyle = PINK; g.shadowBlur = 5;
      }
      if (s.text) { g.fillStyle = '#ffa8f6'; letters(s.text, Math.round(s.x), 62); }
    }
    g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 0; y < H * S; y += 4) g.fillRect(0, y, W * S, 1.4); { const y = (s.time * 34) % (H * S + 40) - 40; g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, y, W * S, 26); }
    tex.needsUpdate = true;
  }
  return {
    tex, s, canvas: cv, get showing() { return nameNow(); },
    show(face, secs) { s.face = face; s.left = secs; s.due = 0; if (cfg.faces[face]?.draw === 'blue') s.time = 0; }, base(face) { if (s.base !== face) { s.base = face; s.due = 0; } }, clear() { s.left = 0; s.due = 0; s.text = ''; },
    say(t) { s.text = String(t).toUpperCase(); const w = wide(s.text); s.wide = w; s.x = w < W - 4 ? (W - w) / 2 : W - 20; s.hold = w < W - 4 ? 2.4 : 0; }, glitch(secs) { s.glitch = Math.max(s.glitch, secs); },
    // near = close enough for anybody to see it: otherwise it is not redrawn
    update(dt, level, near) {
      s.time += dt; s.left -= dt; s.glitch -= dt; s.level = level; s.blink -= dt; if (s.blink < 0) s.blink = 1.5 + Math.random() * 4; if (s.text) { if (s.hold > 0) { s.hold -= dt; if (s.hold <= 0) s.text = ''; } else { s.x -= dt * 44; if (s.x < -s.wide) s.text = ''; } }
      s.due -= dt; if (near && s.due <= 0) { s.due = 0.075; draw(); }
    },
  };
}
