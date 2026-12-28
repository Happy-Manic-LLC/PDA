// Go-kart: makes CAP CRUSHER's engine out of the monster truck recording.   node tools/truck-engine.mjs
//
// The recording is a truck doing a show: it never holds one speed for long, and the pitch wanders all the time. So this
// follows the pitch firing by firing and irons it flat, then sews short pieces together where they match best. That gives
// two long loops, one cruising and one flat out, both firing at exactly the same rate and in step, so the game can fade
// from one to the other and it is still one engine. They go in one stereo file (left cruising, right flat out).
// It also cuts out the single sounds: stabs of the throttle, a long roar for the nitro, and the crackle when you lift off.
// Change a time below, run it again, refresh the page. It needs Chrome or Edge, to open the mp3.
import fs from 'fs';
import { launch, serve } from './ui-review.mjs';
const SRC = new URL('../../reference/Sound/monsterTruck.mp3', import.meta.url), OUT = new URL('../assets/audio/kart/', import.meta.url);
const SR = 32000, FIRE = 62.5, P = SR / FIRE;                // both loops: 62.5 firings a second, 512 samples each
const CRUISE = [[2.9, 7.95], [42.1, 43.9], [58.2, 59.0], [59.4, 59.8], [65.0, 66.8]];                                       // seconds in the recording
const FLAT = [[13.1, 13.72], [15.62, 16.2], [48.75, 49.2], [52.12, 52.95], [53.95, 54.55], [56.4, 57.05], [57.45, 57.78], [67.2, 67.7], [68.75, 69.75]];
const CUTS = { truck_roar_01: [12.98, 13.98], truck_roar_02: [53.8, 54.75], truck_stab_01: [32.12, 32.58], truck_stab_02: [38.18, 38.62], truck_stab_03: [73.0, 73.42], truck_stab_04: [16.42, 16.95], truck_crackle_01: [19.95, 20.78], truck_crackle_02: [33.55, 34.5], truck_crackle_03: [35.6, 36.35] };
let seed = 777; const R = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

async function open() {
  const srv = await serve(), page = await launch();
  try {
    await page.goto(srv.url + 'config/kart-run.json'); await page.run('window.S = ""; 1'); const s = fs.readFileSync(SRC).toString('base64'); for (let i = 0; i < s.length; i += 1e6) await page.run(`S += '${s.slice(i, i + 1e6)}'; 1`);
    const n = await page.run(`(async () => { const q = atob(S), a = await new OfflineAudioContext(2, ${SR}, ${SR}).decodeAudioData(Uint8Array.from(q, (c) => c.charCodeAt(0)).buffer), l = a.getChannelData(0), r = a.getChannelData(a.numberOfChannels - 1); window.M = Float32Array.from(l, (v, i) => (v + r[i]) / 2); return M.length; })()`), parts = [];
    for (let i = 0; i < n; i += 1e5) parts.push(Buffer.from(await page.run(`(() => { const u = new Uint8Array(M.buffer, ${i} * 4, Math.min(1e5, M.length - ${i}) * 4); let s = ''; for (let k = 0; k < u.length; k += 8192) s += String.fromCharCode.apply(null, u.subarray(k, k + 8192)); return btoa(s); })()`), 'base64'));
    const b = Buffer.concat(parts); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  } finally { await page.close(); srv.stop(); }
}
// a filter with no delay: forwards, then backwards
function filt(d, hz, type) { const w = 2 * Math.PI * hz / SR, al = Math.sin(w) / (2 * 0.7071), c = Math.cos(w), a0 = 1 + al, lo = type === 'low', b0 = (lo ? (1 - c) / 2 : (1 + c) / 2) / a0, b1 = (lo ? 1 - c : -(1 + c)) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0; let o = Float64Array.from(d); for (let pass = 0; pass < 2; pass++) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const r = new Float64Array(o.length); for (let i = 0; i < o.length; i++) { const x = o[i], y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; r[i] = y; } o = r.reverse(); } return o; }
const at = (d, x) => { const i = Math.floor(x), f = x - i, g = (k) => d[i + k] || 0, a = g(-1), b = g(0), c = g(1), e = g(2); return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a))); };

// Four fifths of the recording is one deep note (about 125 Hz) that a phone or a laptop can hardly play. This turns that note
// down a little and grows its own overtones out of it, the way a bigger speaker being pushed would, so the V8 is heard anywhere
function voice(d) {
  const deep = filt(filt(d, 210, 'low'), 60, 'high'), rest = d.map((v, i) => v - deep[i]); let p = 0; for (const v of deep) p += v * v; const r = Math.sqrt(p / d.length) || 1;
  const grown = filt(filt(deep.map((v) => { const q = v / r; return r * (0.5 * Math.abs(q) + 0.75 * Math.tanh(q * 2.2) - 0.35 * q); }), 170, 'high'), 1500, 'low');
  return d.map((_, i) => deep[i] * 0.55 + grown[i] * VOICE + rest[i] * 1.25);
}
const VOICE = 1.1;

// one stretch of the recording with its pitch ironed flat: the strong tone at twice the firing rate is followed round and round
function iron(x, [t0, t1]) {
  const pad = 0.15, a = Math.round((t0 - pad) * SR), n = Math.round((t1 - t0 + 2 * pad) * SR), d = x.slice(a, a + n), H = 160, W = 3200, fr = [];
  for (let c = 0; c < n; c += H) { let best = 0, bf = 0; const last = fr[fr.length - 1], lo = last ? last - 5 : 104, hi = last ? last + 5 : 152; for (let f = lo; f <= hi; f += 0.5) { let re = 0, im = 0; for (let i = Math.max(0, c - W / 2); i < Math.min(n, c + W / 2); i += 8) { const w = 0.5 + 0.5 * Math.cos(2 * Math.PI * (i - c) / W), p = 2 * Math.PI * f * i / SR; re += d[i] * w * Math.cos(p); im += d[i] * w * Math.sin(p); } const m = re * re + im * im; if (m > best) { best = m; bf = f; } } fr.push(Math.max(100, Math.min(156, bf))); }
  // its phase, from the rough pitch plus what is left over
  const ph = new Float64Array(n); let p = 0; const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) { const k = i / H, j = Math.floor(k), f = fr[j] + ((fr[j + 1] ?? fr[j]) - fr[j]) * (k - j); p += 2 * Math.PI * f / SR; ph[i] = p; re[i] = d[i] * Math.cos(p); im[i] = -d[i] * Math.sin(p); }
  const r2 = filt(re, 9, 'low'), i2 = filt(im, 9, 'low'); let prev = 0, turn = 0; for (let i = 0; i < n; i++) { const q = Math.atan2(i2[i], r2[i]); if (i) { let s = q - prev; if (s > Math.PI) turn -= 2 * Math.PI; if (s < -Math.PI) turn += 2 * Math.PI; } prev = q; ph[i] += q + turn; }
  const from = Math.round(pad * SR), to = n - from, c0 = Math.ceil(ph[from] / (4 * Math.PI)), c1 = Math.floor(ph[to] / (4 * Math.PI)), o = new Float64Array((c1 - c0) * P); let j = from;                 // whole firings only (two turns of the tone each)
  for (let i = 0; i < o.length; i++) { const want = (c0 + i / P) * 4 * Math.PI; while (j < n - 2 && ph[j + 1] < want) j++; o[i] = at(d, j + (want - ph[j]) / Math.max(1e-6, ph[j + 1] - ph[j])); }
  // and its loudness evened out, slowly
  const pow = filt(o.map((v) => v * v), 3, 'low'), mean = Math.sqrt(pow.reduce((s, v) => s + Math.max(0, v), 0) / o.length); return { o: o.map((v, i) => v / Math.max(mean * 0.4, Math.sqrt(Math.max(0, pow[i])))), hz: fr.reduce((s, v) => s + v, 0) / fr.length / 2, n: c1 - c0 };
}

// it is sewn sixty different ways, and the one whose worst join is best is kept
function loop(x, list, beats, lo) {
  const segs = list.map((s) => iron(x, s)).filter((s) => s.n > 14), low = segs.map((s) => filt(s.o, 700, 'low')), F = P * 2; let out, used, won = null;
  for (const [i, s] of segs.entries()) console.log(`  ${list[i][0]} to ${list[i][1]} s: ${s.n} firings at ${s.hz.toFixed(1)} a second`);
  const put = (s, k, len, pos) => { for (let i = 0; i < len * P + F; i++) { const w = i < F ? Math.sin(Math.PI / 2 * i / F) ** 2 : i >= len * P ? Math.cos(Math.PI / 2 * (i - len * P) / F) ** 2 : 1; out[(pos * P + i) % (beats * P)] += (segs[s].o[k * P + i] || 0) * w; } };
  const like = (s, k, q, m) => { let a = 0, b = 0, c = 0; for (let i = 0; i < F; i += 3) { const u = low[s][k * P + i] || 0, v = low[q][m * P + i] || 0; a += u * v; b += u * u; c += v * v; } return a / Math.sqrt(b * c + 1e-9); };
  for (let go = 0; go < 60; go++) {
  out = new Float64Array(beats * P); used = []; let pos = 0, cur = null, first = null, worst = 1;
  while (pos < beats) {
    let len = Math.min(beats - pos, 7 + Math.floor(R() * 6)); if (beats - pos - len < 7) len = beats - pos; let best = -9, pick = null;
    segs.forEach((sg, s) => { for (let k = 0; k + len + 2 <= sg.n; k++) { const near = used.reduce((m, u) => u.s === s && k < u.k + u.len && u.k < k + len ? m + 0.35 : m, 0); let v = (cur ? like(cur.s, cur.k + cur.len, s, k) : 0.5) - near + R() * 0.04; if (pos + len >= beats && first) v += like(s, k + len, first.s, first.k); if (v > best) { best = v; pick = { s, k, len }; } } });
    if (!pick) throw new Error('nothing long enough'); if (cur) worst = Math.min(worst, like(cur.s, cur.k + cur.len, pick.s, pick.k)); used.push(pick); first ||= pick; put(pick.s, pick.k, len, pos); cur = pick; pos += len;
  }
  worst = Math.min(worst, like(cur.s, cur.k + cur.len, first.s, first.k)); if (!won || worst > won.worst) won = { worst, out, used };
  }
  console.log(`  ${won.used.length} pieces, worst join ${won.worst.toFixed(2)}`);
  let o = won.out; const ring = (d, fn) => { const n = d.length, t = new Float64Array(n * 3); for (let i = 0; i < n * 3; i++) t[i] = d[i % n]; return fn(t).slice(n, n * 2); }; o = ring(o, voice); const three = new Float64Array(o.length * 3); for (let i = 0; i < three.length; i++) three[i] = o[i % o.length]; o = filt(filt(three, lo, 'low'), 32, 'high').slice(o.length, o.length * 2);
  let s = 0; for (const v of o) s += v * v; const g = 0.2 / Math.sqrt(s / o.length); return o.map((v) => v * g);
}
function wav(name, chans) { const n = chans[0].length, c = chans.length, b = Buffer.alloc(44 + n * 2 * c); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2 * c, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2 * c, 28); b.writeUInt16LE(2 * c, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2 * c, 40); for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, chans[k][i])) * 32767), 44 + (i * c + k) * 2); fs.writeFileSync(new URL(name + '.wav', OUT), b); return b.length; }

const x = await open(); console.log(`recording: ${(x.length / SR).toFixed(1)} s`);
console.log('cruising'); const A = loop(x, CRUISE, 288, 5000); console.log('flat out'); let B = loop(x, FLAT, 288, 8000);
// line the two up on each other, a firing at a time
let sh = 0, bc = -9; const la = filt(A, 500, 'low'), lb = filt(B, 500, 'low'); for (let s = 0; s < P; s += 2) { let c = 0; for (let i = 0; i < A.length; i += 5) c += la[i] * lb[(i + s) % B.length]; if (c > bc) { bc = c; sh = s; } } B = B.map((_, i) => B[(i + sh) % B.length]);
let pk = 0; for (const v of A) pk = Math.max(pk, Math.abs(v)); for (const v of B) pk = Math.max(pk, Math.abs(v)); const g = 0.95 / pk;
console.log(`truck_engine.wav: ${(A.length / SR).toFixed(1)} s, ${(wav('truck_engine', [A.map((v) => v * g), B.map((v) => v * g)]) / 1024).toFixed(0)} KB, shifted ${sh}, gain ${g.toFixed(2)}`);
for (const [name, [t0, t1]] of Object.entries(CUTS)) {
  let d = filt(x.slice(Math.round((t0 - 0.05) * SR), Math.round((t1 + 0.05) * SR)), 34, 'high'); d = voice(d).slice(Math.round(0.05 * SR), -Math.round(0.05 * SR)); const n = d.length, up = 0.03 * SR, down = Math.min(0.22, (t1 - t0) * 0.35) * SR; let p = 0; for (let i = 0; i < n; i++) { d[i] *= Math.min(1, i / up) * Math.min(1, ((n - i) / down)) ** 1.4; p = Math.max(p, Math.abs(d[i])); }
  console.log(`sfx/${name}.wav ${(n / SR).toFixed(2)} s ${(wav('sfx/' + name, [d.map((v) => v * 0.9 / p)]) / 1024).toFixed(0)} KB`);
}
