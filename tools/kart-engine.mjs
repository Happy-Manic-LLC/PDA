// Go-kart: makes one clean engine out of the idle and full-throttle recordings.   node tools/kart-engine.mjs
//
// The recordings come from a compressed video, so there is a watery fizz over them, and played side by side the two are
// never in step, which sounds like two engines arguing. This finds every single firing in both, lines them up, averages
// each with the few most like it (the engine stays, the fizz differs every time and cancels out), takes off what is left
// above 6 kHz, and puts back a little clean breath. Both come out as the same number of firings of the same length, in
// one stereo file (left idle, right full throttle), so the game can fade from one to the other with no beating at all.
// Run it again after replacing the recordings.
import fs from 'fs';
const DIR = new URL('../assets/audio/kart/', import.meta.url), SR = 44100, N = 2048, COUNT = 48, KEEP = 6, SAME = { idle: 0.55, full: 0.72 };        // SAME = how alike the firings are (1 = a machine, 0 = as uneven as the recording)
let seed = 12345; const R = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
function read(name) { const b = fs.readFileSync(new URL(name, DIR)); let p = 12; while (b.toString('latin1', p, p + 4) !== 'data') p += 8 + b.readUInt32LE(p + 4); const n = b.readUInt32LE(p + 4) >> 1, d = new Float64Array(n); for (let i = 0; i < n; i++) d[i] = b.readInt16LE(p + 8 + i * 2) / 32768; return d; }
// a filter with no delay: forwards, then backwards, round the loop
function filt(d, hz, type, sr = SR) { const w = 2 * Math.PI * hz / sr, al = Math.sin(w) / (2 * 0.7071), c = Math.cos(w), a0 = 1 + al, lo = type === 'low', b0 = (lo ? (1 - c) / 2 : (1 + c) / 2) / a0, b1 = (lo ? 1 - c : -(1 + c)) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0; let o = Float64Array.from(d); for (let pass = 0; pass < 2; pass++) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const n = o.length, r = new Float64Array(n); for (let i = -Math.min(n, 9000); i < n; i++) { const x = o[(i + n) % n], y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; if (i >= 0) r[i] = y; } o = r.reverse(); } return o; }
const at = (d, x) => { const n = d.length, i = Math.floor(x), f = x - i, g = (k) => d[((i + k) % n + n) % n], a = g(-1), b = g(0), c = g(1), e = g(2); return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a))); };
const corr = (a, b, s = 0, n = a.length) => { let x = 0, y = 0, z = 0; for (let i = 0; i < n; i += 4) { const q = b[((i + s) % n + n) % n]; x += a[i] * q; y += a[i] * a[i]; z += q * q; } return x / Math.sqrt(y * z || 1); };

function firings(name, hz, same) {
  const d = read(name), low = filt(filt(d, 700, 'low'), 45, 'high'), n = d.length;
  // how long one firing is, then step from each to the next, sliding a little to where the shape matches best
  let per = 0, best = -2; for (let p = SR / hz * 0.85; p < SR / hz * 1.15; p += 1) { let x = 0, y = 0; for (let i = 0; i < n; i += 5) { x += low[i] * at(low, i + p); y += low[i] ** 2; } if (x / y > best) { best = x / y; per = p; } }
  const cut = (src, a, p) => Float64Array.from({ length: N }, (_, i) => at(src, a + i / N * p));
  let peak = 0; for (let i = 0; i < per * 3; i++) if (low[i] > low[peak]) peak = i;
  let ref = cut(low, peak - per * 0.15, per); const marks = [];
  for (let round = 0; round < 3; round++) { marks.length = 0; let a = peak - per * 0.15; while (a < peak - per * 0.15 + n - per * 0.7) { let bs = 0, bc = -2; for (let s = -per * 0.16; s <= per * 0.16; s += 4) { const c = corr(ref, cut(low, a + s, per)); if (c > bc) { bc = c; bs = s; } } a += bs; marks.push({ a, c: bc }); a += per; }
    const good = [...marks].sort((p, q) => q.c - p.c).slice(0, marks.length >> 1); ref = new Float64Array(N); for (const m of good) { const s = cut(low, m.a, per); for (let i = 0; i < N; i++) ref[i] += s[i] / good.length; } }
  const seg = marks.map((m) => ({ ...m, low: cut(low, m.a, per), all: cut(d, m.a, per) })).filter((m) => m.c > 0.35);
  // each firing with the ones most like it
  const clean = seg.map((m) => { const near = seg.map((q) => [corr(m.low, q.low), q]).sort((p, q) => q[0] - p[0]).slice(0, KEEP), o = new Float64Array(N); let w = 0; for (const [c, q] of near) { const k = Math.max(0.05, c) ** 2; w += k; for (let i = 0; i < N; i++) o[i] += q.all[i] * k; } return o.map((v) => v / w); });
  // ...and pulled toward the average of the best half, so it runs evenly
  const mean = new Float64Array(N), top = [...seg].sort((p, q) => q.c - p.c).slice(0, Math.max(8, seg.length >> 1)); for (const q of top) for (let i = 0; i < N; i++) mean[i] += q.all[i] / top.length;
  const pow = (a) => Math.sqrt(a.reduce((x, v) => x + v * v, 0) / a.length), mp = pow(mean); for (const c of clean) { const g = mp / pow(c); for (let i = 0; i < N; i++) c[i] = mean[i] * same + c[i] * g * (1 - same); }
  return { per, best, marks: marks.length, used: seg.length, ref, clean, seg };
}

function loop(f, shift, breath) {
  // no firing follows itself, and it goes round without a seam: every join is faded over the quiet end of the stroke
  const out = new Float64Array(COUNT * N), F = 260, order = []; for (let k = 0; k < COUNT; k++) { let j; do j = (R() * f.clean.length) | 0; while (order.slice(-4).includes(j)); order.push(j); }
  const V = order.map((j) => { const c = f.clean[j], g = 0.97 + R() * 0.06; return Float64Array.from({ length: N + F }, (_, i) => c[(i + shift) % N] * g); });
  for (let k = 0; k < COUNT; k++) for (let i = 0; i < N + F; i++) { const w = i < F ? 0.5 - 0.5 * Math.cos(Math.PI * i / F) : i >= N ? 0.5 + 0.5 * Math.cos(Math.PI * (i - N) / F) : 1; out[(k * N + i) % out.length] += V[k][i] * w; }
  const sr = N * f.hz;                                    // samples a second when it plays at the speed it was recorded at
  let o = filt(filt(out, 6000, 'low', sr), 28, 'high', sr);
  // the breath: clean noise that swells with each firing, as the exhaust does
  const env = new Float64Array(N); for (const c of f.clean) for (let i = 0; i < N; i++) env[i] += Math.abs(c[(i + shift) % N]) / f.clean.length; let m = 0; const es = filt(env, 14 * f.hz, 'low', sr); for (const v of es) m = Math.max(m, v);
  const air = filt(filt(Float64Array.from({ length: out.length }, () => R() * 2 - 1), 4200, 'low', sr), 900, 'high', sr); let r1 = 0, r2 = 0; for (let i = 0; i < o.length; i++) { r1 += o[i] ** 2; r2 += air[i] ** 2; } const k = Math.sqrt(r1 / r2) * breath; o = o.map((v, i) => v + air[i] * k * (0.3 + Math.max(0, es[i % N]) / m));
  let s = 0; for (const v of o) s += v * v; const g = 0.2 / Math.sqrt(s / o.length); let pk = 0; o = o.map((v) => { v *= g; pk = Math.max(pk, Math.abs(v)); return v; }); return { o, pk };
}

const idle = { ...firings('kart_engine_idle_loop.wav', 22, SAME.idle), hz: 22 }, full = { ...firings('kart_engine_full_loop.wav', 37, SAME.full), hz: 37 };
let sh = 0, bc = -2; for (let s = 0; s < N; s += 4) { const c = corr(idle.ref, full.ref, s); if (c > bc) { bc = c; sh = s; } }
for (const [n, f] of [['idle', idle], ['full', full]]) console.log(n, `one firing ${f.per.toFixed(0)} samples (${(SR / f.per).toFixed(1)} a second), found ${f.marks}, used ${f.used}, alike ${f.best.toFixed(2)}`);
console.log('idle and full lined up: match', bc.toFixed(2));
const A = loop(idle, 0, 0.1), B = loop(full, sh, 0.14), pk = Math.max(A.pk, B.pk), g = Math.min(1, 0.95 / pk), n = A.o.length, b = Buffer.alloc(44 + n * 4);
b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(A.o[i] * g * 32767), 44 + i * 4); b.writeInt16LE(Math.round(B.o[i] * g * 32767), 46 + i * 4); }
fs.writeFileSync(new URL('kart_engine_clean.wav', DIR), b); console.log(`kart_engine_clean.wav: ${COUNT} firings of ${N} samples, ${(b.length / 1024).toFixed(0)} KB, peaks ${A.pk.toFixed(2)} ${B.pk.toFixed(2)}, gain ${g.toFixed(2)}`);
