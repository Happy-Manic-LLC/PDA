// Go-kart test: what the neighborhood sounds like: engines going by, car horns, a dog, cats, and jets. The dog and the cats
// are recordings (assets/audio/animals), at about 70% so they do not fight the engine; until those are in, and for all the rest,
// it is made here out of tones and noise. Each comes from where it is: quieter and duller
// far off, from the left or the right as you are looking; a jet is heard where it was, not where it is.
import { LIST } from './sfx.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random;

export function buildHoodSound({ T, sound, cam }) {
  let ac = null, out = null, loops = null; const V = () => T.sound.nature * (sound.lull ?? 1);
  const ready = () => { if (!sound.context || !sound.out) return false; if (!ac) { ac = sound.context; out = sound.out; } return ac.state === 'running'; };
  // how loud, how dull and from which side something at x, y, z is
  function where(x, y, z, reach) { const e = cam.matrixWorld.elements, dx = x - e[12], dy = y - e[13], dz = z - e[14], l = Math.hypot(dx, dy, dz) || 1; return { l, g: clamp(1 - l / reach) ** 1.6, pan: clamp((dx * e[0] + dy * e[1] + dz * e[2]) / l * 0.85, -1, 1), cut: 900 + 15000 * clamp(1 - l / reach) ** 2 }; }
  function spot(x, y, z, reach, vol) { const w = where(x, y, z, reach), g = ac.createGain(), f = ac.createBiquadFilter(), p = ac.createStereoPanner(); g.gain.value = w.g * vol; f.type = 'lowpass'; f.frequency.value = w.cut; p.pan.value = w.pan; f.connect(g).connect(p).connect(out); return w.g > 0.004 ? f : null; }
  const filt = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, amp = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const curve = (p, list, t) => { p.setValueAtTime(Math.max(1e-4, list[0][1]), t); for (const [at, v] of list.slice(1)) p.linearRampToValueAtTime(Math.max(1e-4, v), t + at); };
  const osc = (type, list, to, t, secs) => { const o = ac.createOscillator(); o.type = type; curve(o.frequency, list, t); o.connect(to); o.start(t); o.stop(t + secs); return o; };
  const hush = (to, t, secs) => { const s = ac.createBufferSource(); s.buffer = sound.noise; s.loop = true; s.connect(to); s.start(t, R()); s.stop(t + secs); return s; };

  // one of the recordings, from where the animal is. Says how long it goes on for, or 0 if there is none
  const say = (what, x, y, z, v, o = {}) => { if (!ready() || !T.sound.real) return 0; const q = sound.sfx.play(what, { volume: 0.7 * 1.7 * v * V(), position: { x, y, z }, cooldown: 0.3, big: true, to: out, ...o }); return q ? (q.skipped ? 0.4 : q.len) : 0; };
  let growling = null; const quietly = () => { if (growling) { growling.stop(0.3); growling = null; } };
  // a bark: a short shout with a hard front, through a throat and a mouth
  // mood: 0 = to nobody in particular, 1 = at you, close by, 2 = you broke its fence
  function bark(x, y, z, v = 1, size = 1, mood = 0) {
    const len = say(mood > 1 ? LIST.snarl : mood ? LIST.bigBark : LIST.bark, x, y, z, v, { key: 'dog' }); if (len) return len; if (!ready()) return; const o = spot(x, y, z, 75, 1.5 * v * V()); if (!o) return; const t = ac.currentTime + 0.005, k = (0.92 + R() * 0.16) / size, e = amp(0, o); curve(e.gain, [[0, 0], [0.012, 1], [0.05, 0.85], [0.13, 0.22], [0.2, 0]], t);
    const a = filt('bandpass', 620 * k, 1.3, amp(1.5, e)), b = filt('bandpass', 1450 * k, 2.2, amp(0.9, e)), c = filt('bandpass', 2700, 1.5, amp(0.3, e)); for (const f of [a, b, c]) { osc('sawtooth', [[0, 210 * k], [0.03, 400 * k], [0.09, 330 * k], [0.2, 170 * k]], f, t, 0.22); } const n = amp(0.5, a); n.connect(b); n.connect(c); hush(n, t, 0.15);
    a.frequency.linearRampToValueAtTime(880 * k, t + 0.04); a.frequency.linearRampToValueAtTime(480 * k, t + 0.2);
  }
  function growl(x, y, z, v = 1, secs = 1.4) { if (sound.sfx.has('dog_growl')) { if (growling && !growling.over) return; const q = ready() && T.sound.real && sound.sfx.play('dog_growl', { volume: 1.7 * v * V(), position: { x, y, z }, offset: secs > 3 ? 0 : Math.random() * 4, secs, cooldown: 0.6 }); if (q && !q.skipped) growling = q; return; } if (!ready()) return; const o = spot(x, y, z, 40, 0.9 * v * V()); if (!o) return; const t = ac.currentTime, e = amp(0, o); curve(e.gain, [[0, 0], [0.08, 0.7], [0.5, 0.55], [0.75, 0]], t); const f = filt('bandpass', 420, 1.2, e), g = amp(0.5, f), l = ac.createOscillator(), q = amp(0.5, g.gain); l.frequency.value = 27 + R() * 5; l.connect(q); l.start(t); l.stop(t + 0.8); osc('sawtooth', [[0, 92], [0.4, 108], [0.75, 84]], g, t, 0.8); }
  function yip(x, y, z) { if (!ready()) return; const o = spot(x, y, z, 50, 0.7 * V()); if (!o) return; const t = ac.currentTime, e = amp(0, o); curve(e.gain, [[0, 0], [0.01, 0.8], [0.09, 0.4], [0.16, 0]], t); osc('triangle', [[0, 700], [0.04, 1150], [0.16, 620]], filt('bandpass', 1100, 0.9, e), t, 0.18); }
  function chomp(x, y, z) { if (!ready()) return; const o = spot(x, y, z, 30, 1.2 * V()); if (!o) return; const t = ac.currentTime; for (const [at, f] of [[0, 1900], [0.07, 900]]) { const e = amp(0, o); curve(e.gain, [[0, 0], [at, 0.0001], [at + 0.004, 0.9], [at + 0.05, 0]], t); hush(filt('bandpass', f, 1.4, e), t, at + 0.06); } }
  // a cat: one long vowel that opens and closes. mood: 0 asks for something, 1 has been trodden on
  function meow(x, y, z, mood = 0) {
    if (say(mood ? LIST.yowl : LIST.cat, x, y, z, mood ? 0.95 : 0.8, { key: mood ? 'yowl' : 'cat' })) return; if (!ready()) return; const o = spot(x, y, z, 45, (mood ? 1.1 : 0.75) * V()); if (!o) return; const t = ac.currentTime, l = mood ? 0.55 : 0.6 + R() * 0.3, k = 0.9 + R() * 0.25, e = amp(0, o); curve(e.gain, [[0, 0], [l * 0.18, 0.5], [l * 0.5, 0.8], [l * 0.85, 0.35], [l, 0]], t);
    const a = filt('bandpass', 700, 3, amp(1.2, e)), b = filt('bandpass', 1900, 4, amp(0.7, e)); curve(a.frequency, [[0, 480], [l * 0.35, 1150 * k], [l, 520]], t); curve(b.frequency, [[0, 2300], [l * 0.4, 1750], [l, 1000]], t); const p = mood ? [[0, 620 * k], [l * 0.2, 1080 * k], [l * 0.7, 940 * k], [l, 560 * k]] : [[0, 430 * k], [l * 0.3, 640 * k], [l * 0.6, 600 * k], [l, 390 * k]]; for (const f of [a, b]) osc('sawtooth', p, f, t, l + 0.02); if (mood) { const h = amp(0, o); curve(h.gain, [[0, 0], [0.05, 0.35], [0.4, 0]], t); hush(filt('highpass', 3200, 0.7, h), t, 0.42); }
  }
  // a car's horn: two notes that do not quite agree. Every car has its own pair, and the bus's is lower
  function honk(x, y, z, secs, n = 0, bus = false) { if (!ready()) return; const o = spot(x, y, z, 110, 0.5 * V()); if (!o) return; const t = ac.currentTime, e = amp(0, o), f0 = bus ? 233 : [392, 415, 440, 370, 349][n % 5]; curve(e.gain, [[0, 0], [0.02, 0.7], [secs, 0.65], [secs + 0.06, 0]], t); const m = filt('bandpass', f0 * 3.2, 0.6, e); for (const k of [1, 1.262]) osc('square', [[0, f0 * k * 0.97], [0.03, f0 * k], [secs, f0 * k]], amp(0.4, m), t, secs + 0.08); }

  // the ones that go on: three engines and three jets
  function start() {
    const chain = () => { const p = ac.createStereoPanner(), g = amp(0, p), f = filt('lowpass', 1000, 0.5, g); p.connect(out); return { p, g, f }; };
    const noise = (to) => { const s = ac.createBufferSource(); s.buffer = sound.noise; s.loop = true; s.connect(to); s.start(0, R()); return s; };
    loops = { cars: [0, 1, 2].map(() => { const c = chain(); c.o = ac.createOscillator(); c.o.type = 'sawtooth'; c.o.frequency.value = 60; { const l = filt('lowpass', 330, 0.8, c.f), a = amp(0.5, l); c.o.connect(a); }; c.o.start(); c.t = amp(0.2, c.f); noise(filt('bandpass', 750, 0.6, c.t)); return c; }),
      jets: [0, 1, 2].map(() => { const c = chain(); c.low = amp(1.5, c.f); c.n1 = noise(filt('lowpass', 210, 0.7, c.low)); c.mid = amp(0.9, c.f); c.b = filt('bandpass', 700, 0.5, c.mid); c.n2 = noise(c.b); c.high = amp(0.0, c.f); c.w = filt('bandpass', 2600, 7, c.high); c.n3 = noise(c.w); return c; }) };
  }
  const set = (p, v, k = 0.07) => p.setTargetAtTime(v, ac.currentTime, k);
  function engine(i, c) { if (!ready()) return; if (!loops) start(); const L = loops.cars[i]; if (!c) return set(L.g.gain, 0, 0.15); const w = where(c.x, c.y + 0.5, c.z, 60), v = Math.abs(c.v); set(L.g.gain, w.g * 0.4 * V() * T.hood.sound); set(L.p.pan, w.pan); set(L.f.frequency, 500 + w.cut * 0.3); set(L.o.frequency, (c.bus ? 34 : 46) + (v % 4.5) * 9 + v * 2.4); set(L.t.gain, 0.05 + v * 0.075); }
  // near = how close it sounds, pitch = up as it comes, down as it goes, tail = you are behind it, where the noise is
  function jet(i, j) { if (!ready()) return; if (!loops) start(); const L = loops.jets[i]; if (!j) return set(L.g.gain, 0, 0.25); const w = where(j.x, j.y, j.z, 620); set(L.g.gain, w.g ** 1.15 * (0.5 + 0.75 * j.tail) * 1.7 * V() * T.hood.sound, 0.05); set(L.p.pan, w.pan * 0.8); set(L.f.frequency, 500 + 9000 * w.g ** 1.5); set(L.b.frequency, 620 * j.pitch); set(L.w.frequency, 2500 * j.pitch); set(L.high.gain, 2.2 * (1 - j.tail) * w.g); }
  return { quietly, bark, growl, yip, chomp, meow, honk, engine, jet, quiet() { if (loops) for (const c of [...loops.cars, ...loops.jets]) set(c.g.gain, 0, 0.1); }, get loops() { return loops; } };
}
