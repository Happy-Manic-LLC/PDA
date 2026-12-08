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

/**
 * Print lines onto a canvas context inside a circle.
 * opts: { cx, cy, r (liner radius px), size: 'big'|'small', flaw (0..1), seed, smudged }
 */
export function printCap(ctx, lines, opts) {
  const { cx, cy, r, size = 'big', flaw = 0.5, seed = (Math.random() * 1e9) | 0, smudged = false, contrast = 1 } = opts;
  // contrast 0..2: how dark and solid the ink is (1 = default)
  const C = Math.max(0, contrast);
  const ink = Math.round(Math.max(0, 26 - 16 * C)), inkB = Math.round(Math.max(4, 38 - 22 * C));
  const INK = (a) => `rgba(${ink},${ink},${inkB},${a})`;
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

  const rot = rs() * 0.07 * flaw;
  const ox = rs() * 0.07 * r * flaw, oy = rs() * 0.06 * r * flaw;
  const missing = 0.05 * flaw;
  const smear = smudged || rnd() < 0.22 * flaw;
  const smearAng = rnd() * Math.PI * 2;
  const smearLen = (smudged ? 2.4 : 1.2) * pitch;
  // uneven ink: a slow gradient across the print plus weak "nozzle" rows
  const gradAng = rnd() * Math.PI * 2, gradAmt = 0.55 * flaw / (0.5 + C);
  const weakRow = (rnd() * 7) | 0, weakAmt = rnd() < 0.5 * flaw ? 0.5 / (0.5 + C) : 0;

  ctx.save();
  ctx.translate(cx + ox, cy + oy);
  ctx.rotate(rot);
  const dotR = pitch * (0.33 + 0.06 * Math.min(C, 1.5));
  ctx.shadowColor = INK(0.45 + 0.2 * Math.min(C, 1.5));
  ctx.shadowBlur = pitch * 0.25;

  lines.forEach((line, li) => {
    const lineW = (line.length * 6 - 1) * pitch;
    const x0 = -lineW / 2 + pitch / 2;
    const y0 = (-rows / 2 + li * 10) * pitch + pitch / 2;
    [...line].forEach((ch, ci) => {
      const g = G[ch] || G['?'];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (g[row][col] !== '#') continue;
          if (rnd() < missing) continue;
          const x = x0 + (ci * 6 + col) * pitch + rs() * pitch * 0.08;
          const y = y0 + row * pitch + rs() * pitch * 0.08;
          const grad = (Math.cos(gradAng) * x + Math.sin(gradAng) * y) / r;
          let a = (0.86 + 0.12 * Math.min(C, 1.2)) - gradAmt * (0.5 + 0.5 * grad) - (row === weakRow ? weakAmt : 0) + rs() * 0.12 * flaw;
          a = Math.max(0.1 + 0.35 * Math.min(C, 1.5), Math.min(1, a));
          const dr = dotR * (0.85 + rnd() * 0.3);
          ctx.fillStyle = INK(a);
          ctx.beginPath();
          ctx.arc(x, y, dr, 0, Math.PI * 2);
          ctx.fill();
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
