// Go-kart test: the noises only the proving grounds make: gongs, a DIOKO clown's laugh through a cheap loudspeaker, shots pinging
// off steel, sand, and forty thousand gallons of soda let go at once (the fizz and the spray are the main game's, slowed right down).
// Each comes from where it is. Everything else there is the kart page's own (sound.js, sfx.js, tanksound.js).
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, DIR = 'assets/audio/';

export function buildGroundSound({ T, sound, cam, voices }) {
  let ac = null, out = null, talking = null, flood = null; const bufs = {}, last = {}, log = [];
  const ready = () => { if (!sound.context || !sound.out) return false; if (!ac) { ac = sound.context; out = sound.out; } return ac.state === 'running' && !sound.muted; };
  const get = (f) => (bufs[f] ||= fetch(DIR + f).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).catch(() => { delete bufs[f]; return null; }));
  const amp = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, filt = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
  // a place in the speakers for something at x, y, z that can be heard `reach` metres off
  function spot(x, y, z, reach, vol, to = out) { const e = cam.matrixWorld.elements, dx = x - e[12], dy = y - e[13], dz = z - e[14], l = Math.hypot(dx, dy, dz) || 1, g = clamp(1 - l / reach) ** 1.4 * vol; if (g < 0.004) return null; const p = ac.createStereoPanner(); p.pan.value = clamp((dx * e[0] + dy * e[1] + dz * e[2]) / l * 0.8, -1, 1); p.connect(to); return filt('lowpass', 1400 + 14000 * clamp(1 - l / reach) ** 2, 0.5, amp(g, p)); }
  const env = (g, list, t) => { g.gain.setValueAtTime(Math.max(1e-4, list[0][1]), t + list[0][0]); for (const [at, v] of list.slice(1)) g.gain.exponentialRampToValueAtTime(Math.max(1e-4, v), t + at); };
  const tone = (f0, f1, v, secs, to, type = 'sine', at = 0) => { const t = ac.currentTime + at, o = ac.createOscillator(), g = amp(0, to); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + secs); env(g, [[0, 1e-4], [0.004, v], [secs, 1e-4]], t); o.connect(g); o.start(t); o.stop(t + secs + 0.02); };
  const hiss = (type, f0, f1, q, v, secs, to, at = 0) => { const t = ac.currentTime + at, s = ac.createBufferSource(), g = amp(0, to), f = filt(type, f0, q, g); s.buffer = sound.noise; s.loop = true; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + secs); env(g, [[0, 1e-4], [0.008, v], [secs, 1e-4]], t); s.connect(f); s.start(t, R()); s.stop(t + secs + 0.02); };
  const file = (f, v, to, rate = 1, at = 0) => get(f).then((b) => { if (!b) return; const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(amp(v, to)); s.start(ac.currentTime + at); });
  const hits = () => T.sound.hits;
  // a small loudspeaker on a pole that has been rained on: a narrow band, bent, with a crackle on top while it is talking
  const bent = new Float32Array(257).map((_, i) => { const x = i / 128 - 1; return Math.tanh(2.4 * x + 0.35 * x * x) * 0.8; });
  const api = {
    log,
    gong(x, y, z, size = 0.5, v = 1) { if (!ready()) return; const o = spot(x, y, z, 150, 0.85 * v * hits()); if (!o) return; const f = 190 / size * 0.5; for (const [k, a, s] of [[1, 0.5, 2.6], [1.48, 0.34, 2.1], [2.09, 0.3, 1.7], [2.74, 0.2, 1.1], [3.76, 0.16, 0.7], [5.2, 0.1, 0.35]]) tone(f * k * (1 + (R() - 0.5) * 0.004), f * k * 0.995, a, s, o); hiss('bandpass', 2600, 1200, 0.9, 0.35, 0.06, o); log.push('gong'); },
    // kind = 'laugh' or 'reaction' (config/dioko-krusher.json says which recordings those are). sure = whoever is talking makes way
    dioko(kind, x, y, z, sure = false) {
      if (!ready()) return; if (talking && !sure) return; const l = (voices[kind] || []).filter((n) => n !== last[kind]), n = l[(R() * l.length) | 0] || voices[kind]?.[0]; if (!n) return; last[kind] = n; if (talking) { try { talking.stop(); } catch { /* it had finished */ } } const me = talking = { stop() {} };
      get(`kart/dioko/${n}.wav`).then((b) => {
        if (!b || talking !== me) { if (talking === me) talking = null; return; } const o = spot(x, y, z, 190, 1.1 * T.rival.voice, sound.rest || out) || null; if (!o) { talking = null; return; } const s = ac.createBufferSource(), sh = ac.createWaveShaper(), hp = filt('highpass', 480, 0.8), lp = filt('lowpass', 3100, 1.1), t = ac.currentTime + 0.02, len = b.duration; sh.curve = bent; s.buffer = b; s.playbackRate.value = 0.97 + R() * 0.07; s.connect(amp(1.5, hp)); hp.connect(lp); lp.connect(sh); sh.connect(amp(0.8, o));
        const c = ac.createBuffer(1, Math.ceil((len + 0.25) * ac.sampleRate), ac.sampleRate), d = c.getChannelData(0); let k = 0; for (let i = 0; i < d.length; i++) { if (R() < 0.0009) k = 0.25 + R() * 0.6; k *= 0.93; d[i] = (R() - 0.5) * (k + 0.03); } const cs = ac.createBufferSource(); cs.buffer = c; cs.connect(amp(0.32, filt('bandpass', 2400, 0.7, o))); cs.start(t - 0.02); s.start(t + 0.06); s.onended = () => { if (talking === me) talking = null; }; me.stop = () => { s.stop(); cs.stop(); }; log.push(n);
      });
    },
    ping(x, y, z) { if (!ready()) return; const o = spot(x, y, z, 170, 0.9 * hits()); if (!o) return; file(`ricochet_0${1 + (R() * 2 | 0)}.mp3`, 0.8, o, 0.8 + R() * 0.3); const f = 620 + R() * 420; tone(f, f * 0.985, 0.4, 0.9, o, 'triangle'); tone(f * 2.76, f * 2.7, 0.18, 0.5, o); log.push('ping'); },
    sand(x, y, z) { if (!ready()) return; const o = spot(x, y, z, 110, 1.1 * hits()); if (!o) return; tone(120, 48, 0.7, 0.16, o); hiss('bandpass', 1500, 480, 0.6, 0.8, 0.42, o); hiss('highpass', 3800, 3000, 0.5, 0.18, 0.7, o, 0.1); },
    tyre(x, y, z, v) { if (!ready()) return; const o = spot(x, y, z, 80, v * hits()); if (!o) return; const f = 105 + R() * 40; tone(f * 1.7, f, 0.7, 0.13, o); hiss('lowpass', 700, 260, 0.8, 0.3, 0.07, o); },
    // steel giving way, slowly
    groan(x, y, z, secs) { if (!ready()) return; const o = spot(x, y, z, 220, 0.8 * hits()); if (!o) return; for (let i = 0; i < 5; i++) { const f = 70 + R() * 90; tone(f * 1.5, f, 0.22, 0.35 + R() * 0.4, filt('bandpass', 420 + R() * 700, 3, o), 'sawtooth', i / 5 * secs); } },
    // a bottle the size of a house
    smash(x, y, z) { if (!ready()) return; const o = spot(x, y, z, 260, 1.7 * hits()); if (!o) return; file('glass_01.mp3', 1, o, 0.42); file('glass_02.mp3', 0.9, o, 0.6, 0.09); hiss('highpass', 2600, 1500, 0.5, 0.5, 0.9, o); tone(74, 26, 1, 0.9, o); log.push('smash'); },
    // v = how much of it is still coming
    flood(v, x, y, z) {
      if (!ready()) return; if (!flood) { if (v <= 0) return; const p = ac.createStereoPanner(), g = amp(0, p), l = filt('lowpass', 5200, 0.4, g); p.connect(out); flood = { g, p, on: true }; const loop = (f, vol, rate) => get(f).then((b) => { if (!b) return; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(amp(vol, l)); s.start(0, R() * b.duration); }); loop('fizz_loop_01.wav', 1.5, 0.42); loop('fizz_loop_01.wav', 0.9, 0.63); loop('spray_01.wav', 1.1, 0.4); const s = ac.createBufferSource(); s.buffer = sound.noise; s.loop = true; s.connect(filt('lowpass', 170, 0.7, amp(1.6, g))); s.start(0, R()); }
      const e = cam.matrixWorld.elements, dx = x - e[12], dz = z - e[14], q = Math.hypot(dx, dz, y - e[13]) || 1; flood.p.pan.setTargetAtTime(clamp((dx * e[0] + dz * e[2]) / q * 0.7, -1, 1), ac.currentTime, 0.1); const to = v * clamp(1.25 - q / 170) * 0.9 * hits(); if (flood.v !== to) { flood.v = to; flood.g.gain.setTargetAtTime(to, ac.currentTime, v > 0 ? 0.12 : 0.5); }
    },
    // fetched before they are wanted
    stock() { if (!ready()) return; for (const f of ['glass_01.mp3', 'glass_02.mp3', 'ricochet_01.mp3', 'ricochet_02.mp3', 'fizz_loop_01.wav', 'spray_01.wav', ...['laugh', 'reaction'].flatMap((k) => (voices[k] || []).map((n) => `kart/dioko/${n}.wav`))]) get(f); },
  };
  return api;
}
