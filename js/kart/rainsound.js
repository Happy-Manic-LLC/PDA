// Go-kart test: what the rain in I MUST MONSTER TRUCK! sounds like. The wind is a recording (assets/audio/weather); there is none of rain, of rain on metal, of
// wet tires or of spray, so those are made here: four short loops, each drawn once out of a few hundred drops the first time it gets wet, and filters that
// follow the truck. A puddle is the recorded big splash with a wall of water made on top of it. One way out, with a lid of its own, under the engine, and one
// slider in the SOUND MIXER: T.sound.rain. How loud each of them is next to the others: "sound" in config/kart-weather.json. Not in PLEASE DRINK AGAIN.
import { dial } from './sfx.js';
import { C, R } from './weather.js';
import { game } from './store.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, any = (l) => l[(Math.random() * l.length) | 0], r0 = Math.random;
// drawn into one channel of a loop, all of it going round: d = the samples, n of them, sr a second. Each stops for breath now and then (yield), so that it can
// be done a little every frame while the clouds come in
const DRAW = {
  // light: single drops on leaves and road, high and short, and hardly anything between them
  *light(d, n, sr) { let lp = 0; for (let i = 0; i < n; i++) { if (i % 16384 === 0) yield; const w = r0() * 2 - 1; lp += (w - lp) * 0.35; d[i] = (w - lp) * 0.035; } for (let k = (n / sr * 190) | 0; k-- > 0;) { if (k % 24 === 0) yield; const at = (r0() * n) | 0, f = 1700 + r0() ** 2 * 4600, v = 0.08 + 0.92 * r0() ** 4, t = 0.0012 + r0() * 0.0028, l = (t * 6 * sr) | 0; for (let i = 0; i < l; i++) d[(at + i) % n] += v * Math.exp(-i / sr / t) * (Math.sin(i / sr * f * 6.283) * 0.5 + (r0() - 0.5)); } },
  // heavy: a wide rush that is never quite even, thousands of drops in it, and a low patter under it
  *heavy(d, n, sr) { let lp = 0, hp = 0; const sw = [0, 1, 2].map(() => r0() * 6.283); for (let i = 0; i < n; i++) { if (i % 8192 === 0) yield; const w = r0() * 2 - 1, u = i / n * 6.283; lp += (w - lp) * 0.48; hp += (lp - hp) * 0.055; d[i] = (lp - hp) * 0.30 * (1 + 0.10 * Math.sin(u * 2 + sw[0]) + 0.07 * Math.sin(u * 5 + sw[1]) + 0.05 * Math.sin(u * 9 + sw[2])); } for (let k = (n / sr * 900) | 0; k-- > 0;) { if (k % 24 === 0) yield; const low = r0() < 0.10, at = (r0() * n) | 0, f = low ? 190 + r0() * 380 : 800 + r0() * 3600, v = (low ? 0.5 : 0.42) * r0() ** 2, t = low ? 0.006 + r0() * 0.006 : 0.0012 + r0() * 0.0024, l = (t * 5 * sr) | 0; for (let i = 0; i < l; i++) d[(at + i) % n] += v * Math.exp(-i / sr / t) * (Math.sin(i / sr * f * 6.283) * (low ? 0.9 : 0.4) + (r0() - 0.5) * (low ? 0.3 : 0.9)); } },
  // on the truck: sheet metal, a few panels of it, each with a note of its own, and a tap before each note
  *roof(d, n, sr) { const P = [395, 610, 845, 1180, 1620, 2230]; for (let k = (n / sr * 105) | 0; k-- > 0;) { if (k % 2 === 0) yield; const at = (r0() * n) | 0, f = any(P) * (0.97 + r0() * 0.06), v = 0.06 + 0.94 * r0() ** 3, t = 0.010 + r0() * 0.022, l = (t * 5 * sr) | 0; for (let i = 0; i < l; i++) { const s = i / sr, e = Math.exp(-s / t); d[(at + i) % n] += v * (e * (Math.sin(s * f * 6.283) * 0.5 + Math.sin(s * f * 1.53 * 6.283) * 0.26 * e + Math.sin(s * f * 2.71 * 6.283) * 0.16 * e) + Math.exp(-s / 0.0011) * (r0() - 0.5) * 1.1); } } },
  // off the tires and into the arches: water in lumps, a few dozen of them a second
  *spray(d, n, sr) { let lp = 0, hp = 0, a = 0.5, to = 0.5; for (let i = 0; i < n; i++) { if (i % 16384 === 0) yield; if (i % 700 === 0) to = 0.2 + 0.8 * r0(); a += (to - a) * 0.004; const w = r0() * 2 - 1, u = Math.min(1, i / 3000, (n - i) / 3000); lp += (w - lp) * 0.30; hp += (lp - hp) * 0.03; d[i] = (lp - hp) * (a * u + 0.5 * (1 - u)); } },
};
export function buildRainSound({ T, sound, phone }) {
  const sfx = sound.sfx, lv = {}, B = {}, N = {}; let ac = null, bus = null, out = null, wind = null, high = null, again = 0, idle = 0;
  const V = () => (sound.muted ? 0 : T.sound.volume * T.sound.rain);
  function ready() {
    if (!sound.context) return false; if (ac) return ac.state === 'running'; ac = sound.context; bus = ac.createGain(); bus.gain.value = 0; const lid = ac.createWaveShaper(), c = new Float32Array(2049), q = ac.createGain(); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 4, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.26 ? a : 0.26 + 0.14 * Math.tanh((a - 0.26) / 0.14)); } lid.curve = c; q.gain.value = 0.25; bus.connect(q).connect(lid).connect(sound.tap);
    out = ac.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = 15000; out.Q.value = 0.3; out.connect(bus); wind = sfx.loop('storm_wind_low_loop', out); high = sfx.loop('storm_wind_high_loop', out); return ac.state === 'running';
  }
  // the four of them, each as loud as it is next to the others: drawn once, two milliseconds of it a frame, so that it is never felt
  let work = null; const LOUD = { light: 0.05, heavy: 0.13, roof: 0.09, spray: 0.13 };
  function* paint() { for (const k of ['light', 'spray', 'heavy', 'roof']) { const n = ac.sampleRate * (phone ? 2.5 : 4) | 0, b = ac.createBuffer(phone ? 1 : 2, n, ac.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); yield* DRAW[k](d, n, ac.sampleRate); let e = 0; for (let i = 0; i < n; i++) e += d[i] * d[i]; yield; e = LOUD[k] / Math.sqrt(e / n || 1); for (let i = 0; i < n; i++) d[i] = Math.max(-0.95, Math.min(0.95, d[i] * e)); yield; } B[k] = b; } }
  function draw() { if (B.roof) return; work ||= paint(); const t = performance.now(); while (performance.now() - t < 2) if (work.next().done) break; }
  // a loop that runs as long as it can be heard: what, through which filter, and where to
  function run(id, k, type, f, q, to) { if (N[id]) return N[id]; const b = k ? B[k] : sound.noise; if (!b) return null; const s = ac.createBufferSource(), g = ac.createGain(), l = ac.createBiquadFilter(); s.buffer = b; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l).connect(g).connect(to); s.start(0, r0() * b.duration); return (N[id] = { s, g, l, out: 0 }); }
  function level(id, v, tau, make) { const t = ac.currentTime; lv[id] = v; if (v <= 0.0008 && !N[id]) return null; const n = N[id] || make(); if (!n) return null; dial(n.g.gain, v, t, tau); return n; }
  function rest(dt) { for (const k of Object.keys(N)) { const n = N[k]; n.out = lv[k] <= 0.0008 ? n.out + dt : 0; if (n.out > 2.5) { n.s.stop(); n.g.disconnect(); delete N[k]; } } }
  // once: a piece of a loop with a shape to it
  function once(b, { at = 0, secs, v, rate = 1, type = 'lowpass', f0 = 8000, f1 = f0, q = 0.5, up = 0.02, to = bus }) { const t = ac.currentTime + 0.004 + at, s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.exponentialRampToValueAtTime(0.0004, t + secs); s.connect(l).connect(g).connect(to); s.start(t, r0() * b.duration); s.stop(t + secs + 0.03); s.onended = () => g.disconnect(); }
  const last = {}, gate = (k, s) => { const t = ac.currentTime; if (t - (last[k] ?? -9) < s) return false; last[k] = t; return true; };
  return {
    levels: lv, get bus() { return bus; }, get loops() { return Object.keys(N); },
    // the tires go into water, at any speed: a slap and a hiss
    splash(k, v) { if (!game.truck || !ready() || !gate('dip', 0.18)) return; const q = C.sound.splash; once(sound.noise, { secs: 0.22 + 0.25 * k, v: q * (0.12 + 0.34 * k), f0: 5200, f1: 700 }); void v; },
    // and a whole puddle leaves: the recording, a wall of it going up, something heavy under it, and then it all comes down again
    wall(k) {
      if (!game.truck || !ready() || !gate('wall', 0.3)) return; const q = C.sound.splash, b = B.heavy || sound.noise, t = ac.currentTime + 0.004; sound.from({ out: bus }, () => sound.splash(3 + 6 * k, true)); once(sound.noise, { secs: 0.55 + 0.35 * k, v: q * (0.30 + 0.45 * k), f0: 8200, f1: 620, up: 0.045 }); once(sound.noise, { secs: 0.35, v: q * 0.5 * k, type: 'bandpass', f0: 420, f1: 150, q: 0.9, up: 0.015 });
      const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(96, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.2); g.gain.setValueAtTime(q * (0.2 + 0.4 * k), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.28);
      once(b, { at: 0.38, secs: 1.0 + 0.5 * k, v: q * (0.7 + 1.5 * k), f0: 9000, f1: 2200, up: 0.22 });
    },
    // it lands on somebody: on metal it drums, on anything else it slaps
    soak(o) { if (!game.truck || !ready() || !gate('soak', 0.07)) return; const q = C.sound.splash, hard = o.kind === 'car' || o.kind === 'mailbox'; if (hard && B.roof) once(B.roof, { at: 0.05 + r0() * 0.12, secs: 0.7, v: q * 2.4, rate: o.kind === 'mailbox' ? 1.7 : 0.9, type: 'highpass', f0: 200, up: 0.06 }); once(sound.noise, { at: 0.03 + r0() * 0.1, secs: 0.24, v: q * 0.22, type: 'bandpass', f0: 1900, f1: 500, q: 0.7, up: 0.01 }); },
    // seat = in the driver's seat; roofed = something over the truck; area = where
    update(d, dt, { seat, roofed, area }) {
      sound.damp = game.truck ? R.wet : 0; if (!game.truck || !R.on || (R.fall < 0.002 && R.wet <= 0 && R.blow < 0.01)) { if (!bus || !Object.keys(N).length && !wind.on) return; idle += dt; dial(bus.gain, 0, ac.currentTime, 0.25); if (idle > 2) { for (const k of Object.keys(N)) { N[k].s.stop(); N[k].g.disconnect(); delete N[k]; } wind.stop(); high.stop(); } return; }
      idle = 0; if (!ready()) return; draw(); const t = ac.currentTime, S = C.sound, f = R.fall, in1 = area === 'tunnel' ? 1 : roofed ? 0.75 : 0, v = d.air ? 0 : Math.hypot(d.vx, d.vz), on = d.wheel ? d.wheel.filter((w) => w.hit).length / 4 : 1, hard = d.surf === 3 || d.surf === 4 ? 1 : 0.35; dial(bus.gain, V(), t, 0.12); dial(out.frequency, (seat ? 5200 : 15000) * (1 - in1) + 520 * in1, t, 0.25);
      // rain: one turns into the other. In a tunnel you hear it at the ends
      const near = 1 - 0.6 * in1; level('light', S.rain * 0.8 * sst(0, 0.3, f) * (1 - 0.75 * sst(0.4, 0.9, f)) * near, 0.4, () => run('light', 'light', 'highpass', 300, 0.3, out)); level('heavy', S.rain * (0.06 * sst(0.05, 0.4, f) + 0.34 * sst(0.38, 1, f)) * near, 0.5, () => run('heavy', 'heavy', 'highpass', 120, 0.3, out));
      // on the truck: all round you from the seat, and only just from behind it
      level('roof', d.big && !d.tank ? S.roof * f ** 0.8 * (seat ? 0.62 : 0.2) * (1 - in1) : 0, 0.3, () => run('roof', 'roof', 'highpass', 150, 0.3, bus));
      // the tires on a wet road, and what they throw: faster is louder and higher. Wet grass is quieter, and lower
      const w = R.wet * (area === 'tunnel' ? 0.2 : 1), go = sst(2.5, 21, v), spin = clamp(((d.slip || 0) - 2) / 12); const a = level('tires', S.tires * w * hard * on * (0.055 * go + 0.02 * spin), 0.12, () => run('tires', null, 'bandpass', 2000, 0.45, bus)); if (a) dial(a.l.frequency, (hard === 1 ? 1500 : 800) + 1500 * go, t, 0.15); const b = level('spray', S.spray * w * on * (0.24 * go ** 1.4 + 0.12 * spin) * (hard === 1 ? 1 : 0.8), 0.14, () => run('spray', 'spray', 'lowpass', 1100, 0.4, bus)); if (b) { dial(b.l.frequency, 700 + 1900 * go, t, 0.15); dial(b.s.playbackRate, 0.8 + 0.45 * go, t, 0.15); }
      // the wind: the recordings. A storm has its own, louder
      const blow = R.blow * (1 - 0.7 * in1); lv.wind = 0.34 * blow; if (blow > 0.03 && !wind.here && (again -= dt) < 0) { again = 4; sfx.drop('breeze'); sfx.load('breeze'); } wind.to(lv.wind, 1, 0.8); high.to(0.11 * sst(0.5, 1, blow), 0.9, 0.8); if (blow <= 0.001 && wind.on && wind.level < 0.002) { wind.stop(); high.stop(); } rest(dt);
    },
  };
}
