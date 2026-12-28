// Go-kart test: CAP CRUSHER's sounds.
// The V8 is a real one: truck_engine.wav, two loops made by tools/truck-engine.mjs out of a recording of a monster truck,
// cruising on the left and flat out on the right, firing in step. Stabs of the throttle, the nitro's roar and the crackle
// when you lift off are cut from the same recording; each is played at the engine's own pitch, and the loops duck under it,
// so there is only ever one engine. The blower, the thuds, the boom, the crunch and the glass are made in code.
// If the file is missing, or "Use the recordings" is off, the V8 is made in code as well, as follows. It is two loops of the same 64 firings: one all thump (idling, coasting) and one with a rasp on it (on the gas).
// They run in step at one speed, so pitch follows the revs without the sound ever splitting in two. A cross-plane V8 fires
// unevenly down each pipe, and that uneven beat is what makes it rumble. On top: the blower's whine, pops when you lift
// off, a roar on nitro. sound.js owns the speakers and calls this; the engine goes out uncompressed, like the kart's.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const REC = 1.28;                                         // the recording's loudness against the made-up one's
const BASE = 64;                                          // firings a second at playback speed 1
const BEAT = [1, 0.66, 0.9, 0.52, 0.97, 0.74, 0.58, 0.88], LATE = [0, 0.1, -0.05, 0.13, 0.02, -0.08, 0.11, 0.03];

// weight hitting things, and things giving way under it: the tank makes the same noises (tanksound.js)
export const buildHits = ({ tone, hiss }) => ({
  thud(v) { v = clamp(v); tone(84, 38, 0.3 + 0.55 * v, 0.2); hiss(420, 120, 0.7, 0.18 + 0.3 * v, 0.12, 'lowpass'); hiss(1500, 700, 2.5, 0.1 * v, 0.09, 'bandpass', 0.02); },
  boom(v) { v = clamp(v); tone(66, 25, 0.5 + 0.5 * v, 0.45 + 0.35 * v); tone(120, 44, 0.45 * v, 0.2); hiss(900, 70, 0.6, 0.35 + 0.45 * v, 0.35 + 0.3 * v, 'lowpass'); for (let i = 0; i < 4; i++) tone(310 + Math.random() * 420, 240, 0.06 * v, 0.12, 'triangle', 0.05 + i * 0.05); },
  // metal giving way: a groan, and a run of short buckling cracks
  crush(v) { v = clamp(v, 0.15); const n = 3 + Math.round(v * 6); tone(190 + Math.random() * 60, 74, 0.34 * v, 0.28, 'sawtooth'); hiss(520, 170, 1.2, 0.55 * v, 0.24); for (let i = 0; i < n; i++) { const at = i * 0.032 + Math.random() * 0.03, f = 700 + Math.random() * 2100; hiss(f, f * 0.55, 3.2, 0.5 * v * (1 - i / n * 0.5), 0.045 + Math.random() * 0.05, 'bandpass', at); tone(f * 0.42, f * 0.33, 0.09 * v, 0.08, 'square', at); } tone(88, 42, 0.5 * v, 0.16); },
  glass() { hiss(6200, 3600, 0.7, 0.42, 0.22, 'highpass'); for (let i = 0; i < 16; i++) { const f = 2600 + Math.random() * 4200; tone(f, f * 0.985, 0.075 * (1 - i / 22), 0.1 + Math.random() * 0.16, 'sine', 0.02 + Math.random() ** 1.6 * 0.6); } },
});
export function buildTruckSound({ ac, out, motor, noise, hiss, tone, T, file, cut }) {
  const rate = ac.sampleRate, per = Math.round(rate / BASE), N = per * 64, now = () => ac.currentTime;
  function loopOf(rasp) {
    const b = ac.createBuffer(1, N, rate), d = b.getChannelData(0), len = Math.round(rate * 0.075);
    for (let k = 0; k < 64; k++) {
      const amp = BEAT[k % 8] * (0.9 + Math.random() * 0.2), at = Math.round((k + LATE[k % 8]) * per) + N, f = 74 * (0.97 + Math.random() * 0.06); let lp = 0;
      for (let i = 0; i < len; i++) { const t = i / rate, e = Math.exp(-t * 48) * Math.min(1, i / 26); lp += (Math.random() * 2 - 1 - lp) * (rasp ? 0.34 : 0.1);
        d[(at + i) % N] += amp * e * (Math.sin(6.2832 * f * t) * 0.62 + Math.sin(6.2832 * f * 2.02 * t + 0.4) * 0.85 + Math.sin(6.2832 * f * 3.97 * t) * (rasp ? 0.46 : 0.5) + Math.sin(6.2832 * f * 7.1 * t) * (rasp ? 0.3 : 0.14) + lp * (rasp ? 1.1 : 0.5) * Math.exp(-t * 30)); }
    }
    let mean = 0, sq = 0; for (const v of d) mean += v / N; for (let i = 0; i < N; i++) { d[i] = Math.tanh((d[i] - mean) * (rasp ? 1.7 : 1.1)); sq += d[i] * d[i] / N; } const g = 0.24 / Math.sqrt(sq); for (let i = 0; i < N; i++) d[i] *= g;
    return b;
  }
  const bus = ac.createGain(), tame = ac.createBiquadFilter(); bus.gain.value = 0; tame.type = 'lowpass'; tame.frequency.value = 900; const floor = ac.createBiquadFilter(); floor.type = 'highpass'; floor.frequency.value = 48; bus.connect(tame).connect(floor).connect(motor);       // (what no laptop or phone can play only eats the room left for what they can)
  const t0 = now() + 0.02, play = (b) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(bus); s.start(t0); return { s, g }; }, soft = play(loopOf(false)), hard = play(loopOf(true));
  // the recorded one
  let rec = null; const body = ac.createBiquadFilter(), duck = ac.createGain(); body.type = 'lowpass'; body.frequency.value = 1500; body.Q.value = 0.4; body.connect(duck).connect(motor);
  file?.then((b) => b && ac.decodeAudioData(b.slice(0))).then((b) => { if (!b) return; const s = ac.createBufferSource(), sp = ac.createChannelSplitter(2), lo = ac.createGain(), hi = ac.createGain(), g = ac.createGain(); s.buffer = b; s.loop = true; lo.gain.value = hi.gain.value = g.gain.value = 0; s.connect(sp); sp.connect(lo, 0); sp.connect(hi, 1); lo.connect(g); hi.connect(g); g.connect(body); s.start(); rec = { rate: s.playbackRate, lo: lo.gain, hi: hi.gain, g: g.gain }; }).catch(() => { /* the made-up one stays */ });
  const using = () => rec && T.sound.recorded;
  // one cut of the recording, at the pitch the engine is at now (own: the pitch it was recorded at), with the loops held down under it
  let pitch = 1; const play1 = (name, v, own, under, wait = 0) => { const b = using() && cut(name); if (!b) return false; const s = ac.createBufferSource(), g = ac.createGain(), t = now() + wait, r = clamp(pitch / own, 0.8, 1.35), len = b.duration / r; s.buffer = b; s.playbackRate.value = r; g.gain.value = v * T.sound.engine * T.truck.engineSound; s.connect(g).connect(motor); s.start(t); duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(under, t, 0.02); duck.gain.setTargetAtTime(1, t + len * 0.62, len * 0.14); return true; };
  const osc = (type) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; g.gain.value = 0; o.connect(g).connect(out); o.start(); return { f: o.frequency, g: g.gain }; }, w1 = osc('triangle'), w2 = osc('sine');
  const bed = (type, f, q) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(out); s.start(0, Math.random()); return { f: fl.frequency, g: g.gain }; }, jet = bed('lowpass', 420, 0.7), tear = bed('bandpass', 1250, 0.8), tyres = bed('bandpass', 210, 0.7);
  const to = (p, v, k = 0.04) => { const w = p._v; if (w !== undefined && Math.abs(v - w) <= Math.max(2e-4, Math.abs(w) * 0.004)) return; p._v = v; p.setTargetAtTime(v, now(), k); };
  let revs = 0.1, load = 0, armed = 0, live = false, still = 0, was = 0, stabAt = 0;
  const crackle = (v) => { for (let i = 0, at = 0.03; i < 3 + v * 6; i++, at += 0.05 + Math.random() * 0.15) { const q = v * (0.45 + Math.random() * 0.55); hiss(1900 + Math.random() * 900, 260, 0.6, 0.5 * q, 0.06 + Math.random() * 0.05, 'lowpass', at); tone(170 + Math.random() * 60, 62, 0.42 * q, 0.09, 'sine', at); } };
  return {
    update(d, dt, on, tb) {
      const S = T.sound, E = S.engine, K = T.truck.engineSound, boost = on && tb ? tb.boost : 0; live = on;
      revs += ((on ? d.revs : 0.02) - revs) * clamp(dt * 9); load += (d.gas - load) * clamp(dt * 7);
      // let go of the gas with the revs up: it pops and bangs down the pipes
      if (on && d.gas > 0.6 && d.revs > 0.42) armed = Math.min(1, armed + dt * 2.5); else if (on && d.gas < 0.15 && armed > 0.35) { const v = clamp(armed * (0.35 + revs * 0.7)); crackle(v * E * (play1('tCrackle', 0.3 + 0.3 * v, 0.98, 0.3) ? 0.7 : 1)); armed = 0; } else if (d.gas < 0.15) armed = 0;
      // a stab of the throttle when you get back on it at low revs
      still = on && d.gas < 0.15 ? still + dt : d.gas > 0.5 ? 0 : still; if (on && d.gas > 0.5 && load < 0.4 && revs < 0.4 && was > 0.25 && now() > stabAt) { stabAt = now() + 1.2; play1('tStab', 0.5, 1, 0.35); } was = still;
      // leaning on a wall, or on a pile with its wheels slipping: the revs are dragged down and it beats against it
      const lab = on ? d.labour || 0 : 0, lug = lab * (0.13 + 0.05 * Math.sin(now() * 23) + 0.03 * Math.sin(now() * 37));
      pitch = (1 - lug) * (0.62 + 0.86 * Math.pow(clamp(revs, 0, 1.3), 1.1)) * (1 + 0.1 * boost);
      const r = (1 - lug) * (0.5 + 2.05 * Math.pow(clamp(revs, 0, 1.3), 1.15)) * (1 + 0.13 * boost), v = on ? (0.62 + 0.2 * load + 0.12 * revs + 0.16 * boost + 0.16 * lab) * E * K : 0;
      to(soft.s.playbackRate, r, 0.03); to(hard.s.playbackRate, r, 0.03); const x = clamp(load * 0.75 + revs * 0.25); to(soft.g.gain, Math.cos(x * 1.45)); to(hard.g.gain, Math.sin(x * 1.45) * 0.92); to(bus.gain, using() ? 0 : v, on ? 0.05 : 0.09);
      if (rec) { to(rec.rate, pitch, 0.03); to(rec.lo, Math.cos(x * 1.5)); to(rec.hi, Math.sin(x * 1.5)); to(rec.g, using() ? v * REC : 0, on ? 0.05 : 0.09); to(body.frequency, 1500 + load * 2600 + revs * 2200 + boost * 2500, 0.08); } to(tame.frequency, 760 + load * 1300 + revs * 1500 + boost * 1400, 0.08);
      const wf = 340 + 1500 * Math.pow(clamp(revs, 0, 1.2), 1.1) + 260 * boost, wg = on ? (0.012 + 0.05 * load * (0.3 + revs)) * S.turbo * K : 0; to(w1.f, wf, 0.04); to(w1.g, wg); to(w2.f, wf * 2.01); to(w2.g, wg * 0.4);
      to(jet.g, boost * boost * 0.55 * S.turbo, 0.05); to(jet.f, 380 + 300 * boost + 60 * Math.sin(now() * 31), 0.03); to(tear.g, boost * boost * 0.2 * S.turbo + (tb && on ? tb.near * 0.08 : 0), 0.05);
      const go = clamp(d.speed / 14); to(tyres.g, d.air ? 0 : go * 0.2 + clamp(d.slide / 8) * 0.16, 0.06); to(tyres.f, 130 + go * 170, 0.08);
    },
    off() { for (const p of [bus.gain, ...(rec ? [rec.g] : []), w1.g, w2.g, jet.g, tear.g, tyres.g]) to(p, 0, 0.05); armed = 0; },
    start() { for (let i = 0; i < 6; i++) { tone(96 + (i % 2) * 16, 70, 0.3, 0.09, 'triangle', i * 0.12); hiss(500, 300, 1, 0.12, 0.08, 'bandpass', i * 0.12); } tone(74, 40, 0.8, 0.4, 'sine', 0.74); if (!play1('tStab', 0.6, 0.85, 0.2, 0.74)) hiss(1500, 200, 0.6, 0.5, 0.35, 'lowpass', 0.74); return 0.8; },
    backfire(v) { crackle(v); tone(150, 44, 0.8 * v, 0.16); hiss(2600, 300, 0.5, 0.8 * v, 0.1, 'lowpass'); play1('tCrackle', 0.5 * v, 0.98, 0.5); },
    nitro() { play1('tRoar', 0.62, 1.09, 0.3); tone(98, 34, 0.95, 0.5); hiss(2600, 240, 0.5, 0.75, 0.55, 'lowpass'); hiss(700, 3200, 0.8, 0.2, 0.35); },
    lift(b) { crackle(0.5 + 0.5 * b); hiss(2400, 500, 0.8, 0.22 * b, 0.35); },
    ...buildHits({ tone, hiss }),
  };
}
