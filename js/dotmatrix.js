// 5x7 dot-matrix "inkjet date code" printing for cap liners.

const G = {
  'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  'B': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  'C': ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  'D': ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  'F': ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  'G': ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  'H': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  'I': ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  'J': ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  'K': ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  'L': ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  'M': ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  'N': ['#...#', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
  'O': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  'P': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  'Q': ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  'R': ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  'S': ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  'T': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  'U': ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  'V': ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  'W': ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
  'X': ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  'Y': ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  'Z': ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '..#..', '.#...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '"': ['.#.#.', '.#.#.', '.#.#.', '.....', '.....', '.....', '.....'],
  '*': ['.....', '..#..', '#.#.#', '.###.', '#.#.#', '..#..', '.....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '..#..', '.#...'],
  '/': ['.....', '....#', '...#.', '..#..', '.#...', '#....', '.....'],
  '$': ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  '%': ['##...', '##..#', '...#.', '..#..', '.#...', '#..##', '...##'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '@': ['.###.', '#...#', '....#', '.##.#', '#.#.#', '#.#.#', '.###.'],
};

// Max pitch (dot spacing) as a fraction of liner radius, per size.
const SIZE = { big: 0.05, small: 0.034 };

// Small seeded RNG so a cap's flaws are stable once printed.
function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SOLID = ['#####', '#####', '#####', '#####', '#####', '#####', '#####'];

/**
 * Print lines onto a canvas context inside a circle.
 * opts: { cx, cy, r (liner radius px), size: 'big'|'small', flaw (0..1), seed, smudged, contrast,
 *         style, power, blocks }
 * style: the state the cap writer was in when this one was printed (power: how strongly it shows, 0 = not at all):
 *   manic     heavy ink, bigger letters, crooked, exclamation marks running off the edge of the liner
 *   crash     faint ink, small letters, sagging toward the bottom
 *   rage      slammed and smeared, tilted, struck twice, with a dent in the liner
 *   paranoid  tiny, tucked against the edge, with a word scratched out
 *   machine   DIOKO-KOLA's own caps: clean, even dots, dead straight, no wear at all
 *   confident a DIOKO-KOLA win (real or not): the same clean dots, bigger and heavier
 * blocks: a # is a word the plant's filter stamped out: it prints as a solid block.
 * An em dash (—) prints as one solid bar the full width of a letter, a row below the middle: longer than a hyphen.
 * scramble (0..1) and fade (0..1): a glitch frame of the print. scramble moves some dots to the wrong places and adds
 *   stray ones; fade dims the whole print (a flicker). Neither changes the cap's own flaws (seed).
 */
export function printCap(ctx, lines, opts) {
  const { cx, cy, r, size = 'big', seed = (Math.random() * 1e9) | 0, style = '', power = 1, blocks = false, scramble = 0, fade = 1 } = opts;
  const machine = style === 'machine', confident = style === 'confident', even = machine || confident;
  const flaw = even ? 0 : opts.flaw ?? 0.5, smudged = !even && !!opts.smudged, contrast = even ? (confident ? 1.5 : 1.15) : opts.contrast ?? 1;
  const K = style && !even ? Math.max(0, Math.min(1.5, power)) : 0;
  const manic = style === 'manic' ? K : 0, crash = style === 'crash' ? K : 0, rage = style === 'rage' ? K : 0, paranoid = style === 'paranoid' ? K : 0;
  // contrast 0..2: how dark and solid the ink is (1 = default)
  const C = Math.max(0, contrast) * (1 + 0.6 * manic + 0.5 * rage) * Math.max(0.25, 1 - 0.6 * crash);
  const ink = Math.round(Math.max(0, 26 - 16 * C)), inkB = Math.round(Math.max(4, 38 - 22 * C));
  const INK = (a) => `rgba(${ink},${ink},${inkB},${a * fade})`;
  const sr = Math.random;      // (a glitch frame: its own dice, so the print underneath stays the same)
  const rnd = mulberry(seed);
  const rs = () => rnd() * 2 - 1;
  lines = lines.map((l) => String(l).toUpperCase());

  // Fit: the pitch must keep every line's corners inside the circle (with margin).
  const rows = lines.length * 7 + (lines.length - 1) * 3;
  let pitch = SIZE[size] * r;
  const fits = (p) => lines.every((l, i) => {
    const w = (l.length * 6 - 1) * p / 2;
    const yTop = (-rows / 2 + i * 10) * p, yBot = yTop + 7 * p;
    const lim = r * 0.88;
    return Math.hypot(w, yTop) < lim && Math.hypot(w, yBot) < lim;
  });
  while (!fits(pitch) && pitch > 1) pitch *= 0.97;
  // the state shows in the size: manic letters are too big for the liner (the edge cuts them off), the others shrink
  pitch *= (1 + 0.2 * manic) * (1 - 0.28 * crash) * (1 - 0.42 * paranoid) * (confident ? 1.1 : 1);

  const side = rnd() < 0.5 ? -1 : 1;
  const rot = rs() * 0.07 * flaw + side * ((0.13 + 0.1 * rnd()) * manic + (0.2 + 0.1 * rnd()) * rage);
  let ox = rs() * 0.07 * r * flaw, oy = rs() * 0.06 * r * flaw + 0.2 * r * crash;
  if (paranoid) {
    // tucked against the edge: as far out as the block can go and stay on the liner
    const wide = Math.max(...lines.map((l) => l.length * 6 - 1)) * pitch;
    const out = Math.max(0, r * 0.86 - Math.hypot(wide / 2, rows * pitch / 2)) * Math.min(1, paranoid), a = Math.PI * (0.15 + 0.7 * rnd());
    ox += Math.cos(a) * out * side; oy += Math.sin(a) * out;
  }
  const missing = 0.05 * flaw + 0.1 * crash;
  const smear = smudged || rage > 0 || rnd() < 0.22 * flaw;
  const smearAng = rnd() * Math.PI * 2;
  const smearLen = (smudged ? 2.4 : 1.2) * pitch * (1 + 1.6 * rage);
  const sag = 4.5 * pitch * crash;          // how far the end of a line has dropped
  const strike = rage ? { x: rs() * pitch * 0.55 * rage, y: (0.35 + 0.4 * rnd()) * pitch * rage } : null;     // struck twice, not in the same place
  // uneven ink: a slow gradient across the print plus weak "nozzle" rows
  const gradAng = rnd() * Math.PI * 2, gradAmt = 0.55 * flaw / (0.5 + C);
  const weakRow = (rnd() * 7) | 0, weakAmt = rnd() < 0.5 * flaw ? 0.5 / (0.5 + C) : 0;

  ctx.save();
  if (style) { ctx.beginPath(); ctx.arc(cx, cy, r * 0.97, 0, Math.PI * 2); ctx.clip(); }     // what runs off the liner is gone
  if (rage) {
    // the dent: the print head came down hard enough to mark the liner
    const dx = cx + rs() * r * 0.25, dy = cy + rs() * r * 0.25, dr = r * (0.34 + 0.12 * rnd());
    ctx.save();
    ctx.translate(dx, dy); ctx.rotate(rnd() * Math.PI); ctx.scale(1, 0.62);
    const g = ctx.createRadialGradient(0, 0, dr * 0.15, 0, 0, dr);
    g.addColorStop(0, `rgba(60,48,30,${0.2 * Math.min(1, rage)})`); g.addColorStop(0.72, `rgba(60,48,30,${0.1 * Math.min(1, rage)})`);
    g.addColorStop(0.86, `rgba(255,250,235,${0.3 * Math.min(1, rage)})`); g.addColorStop(1, 'rgba(255,250,235,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, dr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.translate(cx + ox, cy + oy);
  ctx.rotate(rot);
  const dotR = pitch * (0.33 + 0.06 * Math.min(C, 1.5)) * (confident ? 1.1 : 1);
  ctx.shadowColor = INK(0.45 + 0.2 * Math.min(C, 1.5));
  ctx.shadowBlur = pitch * 0.25;

  // manic: the last line that ends on an exclamation mark keeps going, off the edge of the liner
  let runOff = -1;
  if (manic) { for (let i = lines.length - 1; i >= 0; i--) if (lines[i].endsWith('!')) { runOff = i; break; } if (runOff < 0) runOff = lines.length - 1; }
  // paranoid: one word is scratched out afterwards
  let scratch = null;
  if (paranoid) {
    const words = [];
    lines.forEach((l, li) => { for (const m of l.matchAll(/[A-Z0-9']{3,}/g)) words.push({ li, at: m.index, len: m[0].length }); });
    if (words.length > 1) scratch = words[(rnd() * words.length) | 0];
  }

  lines.forEach((line, li) => {
    const lineW = (line.length * 6 - 1) * pitch;
    const x0 = -lineW / 2 + pitch / 2;
    const y0 = (-rows / 2 + li * 10) * pitch + pitch / 2;
    const chars = li === runOff ? [...line, ...'!'.repeat(Math.ceil((r * 2) / (6 * pitch)))] : [...line];
    chars.forEach((ch, ci) => {
      if (ch === '—') {
        // the em dash: one solid bar, a row below the middle, the whole width of the letter and its gap
        const y = y0 + 4 * pitch + (sag ? sag * Math.pow((ci + 0.5) / Math.max(1, line.length), 2) : 0);
        ctx.strokeStyle = INK(0.9); ctx.lineWidth = dotR * 1.9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0 + (ci * 6 - 0.5) * pitch + dotR, y); ctx.lineTo(x0 + (ci * 6 + 5.5) * pitch - dotR, y); ctx.stroke();
        return;
      }
      const solid = blocks && ch === '#';
      const g = solid ? SOLID : G[ch] || G['?'];
      const droop = sag ? sag * Math.pow((ci + 0.5) / Math.max(1, line.length), 2) : 0;
      if (solid) { ctx.fillStyle = INK(0.8); ctx.fillRect(x0 + ci * 6 * pitch - pitch * 0.45, y0 + droop - pitch * 0.45, pitch * 4.9, pitch * 6.9); }
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (g[row][col] !== '#') continue;
          if (rnd() < missing) continue;
          let x = x0 + (ci * 6 + col) * pitch + (even ? 0 : rs() * pitch * 0.08);
          let y = y0 + row * pitch + (even ? 0 : rs() * pitch * 0.08) + droop;
          if (scramble > 0 && sr() < scramble * 0.3) { x += Math.round((sr() * 2 - 1) * 3) * pitch; y += Math.round((sr() * 2 - 1) * 2) * pitch; }
          const grad = (Math.cos(gradAng) * x + Math.sin(gradAng) * y) / r;
          let a = (0.86 + 0.12 * Math.min(C, 1.2)) - gradAmt * (0.5 + 0.5 * grad) - (row === weakRow ? weakAmt : 0) + rs() * 0.12 * flaw;
          a = Math.max(0.1 + 0.35 * Math.min(C, 1.5), Math.min(1, a));
          const dr = even ? dotR : dotR * (0.85 + rnd() * 0.3);
          ctx.fillStyle = INK(a);
          ctx.beginPath();
          ctx.arc(x, y, dr, 0, Math.PI * 2);
          ctx.fill();
          if (strike) { ctx.fillStyle = INK(a * 0.5); ctx.beginPath(); ctx.arc(x + strike.x, y + strike.y, dr, 0, Math.PI * 2); ctx.fill(); }
          if (smear && (smudged || (Math.cos(smearAng) * x + Math.sin(smearAng) * y) > 0)) {
            const steps = 4;
            for (let s = 1; s <= steps; s++) {
              const k = s / steps;
              ctx.fillStyle = INK(a * 0.28 * (1 - k * 0.6));
              ctx.beginPath();
              ctx.arc(x + Math.cos(smearAng) * smearLen * k, y + Math.sin(smearAng) * smearLen * k, dr * (1 + k * 0.4), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    });
  });
  if (scramble > 0) {
    // stray dots: the glitch writes where nothing was
    const wide = Math.max(...lines.map((l) => l.length * 6 - 1));
    for (let k = 0, n = Math.round(scramble * 46); k < n; k++) {
      const x = (Math.round(sr() * wide) - wide / 2) * pitch, y = (Math.round(sr() * rows) - rows / 2) * pitch;
      ctx.fillStyle = INK(0.85); ctx.beginPath(); ctx.arc(x, y, dotR, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (scratch) {
    // gone over, back and forth, until it is nearly gone
    const x0 = -((lines[scratch.li].length * 6 - 1) * pitch) / 2 + scratch.at * 6 * pitch, w = (scratch.len * 6 - 1) * pitch;
    const yMid = (-rows / 2 + scratch.li * 10 + 3.5) * pitch;
    ctx.shadowBlur = 0; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let k = 0; k < 5; k++) {
      ctx.strokeStyle = INK(0.5 + 0.3 * rnd()); ctx.lineWidth = pitch * (0.7 + 0.5 * rnd());
      ctx.beginPath();
      const n = 5 + ((rnd() * 3) | 0);
      for (let i = 0; i <= n; i++) {
        const px = x0 - pitch + (w + 2 * pitch) * (i / n) + rs() * pitch, py = yMid + (i % 2 ? 1 : -1) * pitch * (1.6 + 1.6 * rnd()) + rs() * pitch;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Replace {placeholders}. ctx: { count, ... }  {count} = the bottle number (12), {nth} = the same as 12TH, {time} = the clock (3:07AM) */
export function fillPlaceholders(text, ctx) {
  return text.replace(/\{(\w+)\}/g, (m, key) => {
    if (key === 'nth') return ordinal(ctx.count ?? 1);
    if (key === 'time') return ctx.time ?? clockTime();
    return ctx[key] != null ? String(ctx[key]) : m;
  });
}
export function clockTime(d = new Date()) {
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}${h < 12 ? 'AM' : 'PM'}`;
}
export function ordinal(n) {
  const s = ['TH', 'ST', 'ND', 'RD'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
