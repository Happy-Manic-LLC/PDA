// Go-kart test: what DIOKO-KRUSHER sounds like, and where it comes from. Everything he does goes out through his own pair of
// ears: louder close to, duller far away, from the left or the right as you are looking.
// The engine is CAP CRUSHER's (trucksound.js) put through something broken: the pitch wobbles, the odd beat is missing, and
// it backfires. The voice is recordings (assets/audio/kart/dioko, lists in config/dioko-krusher.json) through a small radio.
import { buildTruckSound } from './trucksound.js';

const DIR = 'assets/audio/kart/dioko/', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function buildDiokoSound({ T, sound, cfg }) {
  let N = null, ac = null; const bus = { get out() { return N?.out; }, get v8() { return N?.v8; } }, bufs = {}, shadow = {};
  const s = { talking: false, until: 0, next: 0, last: {}, said: [], level: 0, near: 0, wob: 0, wobAt: 2, wobFor: 0, skip: 0, time: 0 };
  const curve = (k) => { const a = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; a[i] = Math.tanh(x * k) / Math.tanh(k); } return a; };
  function wire() {
    ac = sound.context; if (!ac || !sound.out || N) return !!N;
    const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, pan = (to) => { const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); p.connect(to); return p; }, filt = (type, f, q = 0.7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    // his noises, his engine (roughened), his voice: each to its own panner, then in with everything else
    const p1 = pan(sound.out), g1 = gain(0, p1), l1 = filt('lowpass', 16000); l1.connect(g1); const p2 = pan(sound.motor), g2 = gain(0, p2), l2 = filt('lowpass', 9000), rough = ac.createWaveShaper(); rough.curve = curve(2.6); rough.connect(l2).connect(g2);
    // the radio: only the middle of the voice, a little crushed, and part of it shaken by a 52 Hz buzz
    const p3 = pan(sound.motor), g3 = gain(0, p3), eye = ac.createAnalyser(); eye.fftSize = 512; const vin = gain(1), hp = filt('highpass', 340), mid = filt('peaking', 1700, 0.9), lp = filt('lowpass', 4200), drive = ac.createWaveShaper(); mid.gain.value = 5; drive.curve = curve(2.2); vin.connect(hp).connect(mid).connect(lp).connect(drive);
    const dry = gain(0.62, g3), ring = gain(0, null), wet = gain(0.42, g3), o = ac.createOscillator(); o.type = 'square'; o.frequency.value = 52; const depth = gain(0.85, null); o.connect(depth).connect(ring.gain); o.start(); drive.connect(dry); drive.connect(ring).connect(wet); drive.connect(eye);
    N = { out: l1, g1, l1, p1, rough, g2, l2, p2, g3, p3, vin, lp, eye, wave: new Float32Array(512) }; N.v8 = buildTruckSound({ ...sound.kit(), out: l1, motor: rough }); return true;
  }
  const to = (p, v, k = 0.06) => p.setTargetAtTime(v, ac.currentTime, k);
  // a line is fetched when it is about to be wanted: one of each list waits its turn
  const pick = (list) => { const l = (cfg.voice[list] || []).filter((n) => n !== s.last[list] && n !== s.last.any); return l[(Math.random() * l.length) | 0] || cfg.voice[list]?.[0]; };
  const fetchLine = (n) => (bufs[n] ||= fetch(`${DIR}${n}.wav`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).catch(() => { delete bufs[n]; return null; })), ready = {};
  function stock(list) { if (!ac || ready[list]?.name && ready[list].buf !== null) return; const name = pick(list); if (!name) return; const r = ready[list] = { name, buf: undefined }; fetchLine(name).then((b) => { r.buf = b; }); }
  let playing = null;
  const click = (at, v) => { const b = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); b.buffer = sound.noise; f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 0.6; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.07); b.connect(f).connect(g).connect(N.vin); b.start(at, Math.random()); b.stop(at + 0.08); };
  return {
    bus, s, wire, get engine() { return N?.v8; }, get nodes() { return N; }, get talking() { return s.talking; }, get level() { return s.level; },
    stock() { for (const l of Object.keys(cfg.voice)) stock(l); },
    // say something from that list, if it is his turn: true if he did
    speak(list) {
      if (!N || ac.state !== 'running' || sound.muted || !(T.rival.voice > 0) || s.talking || s.time < s.next || s.near < 0.04) return false; const r = ready[list]; if (!r?.buf) { stock(list); return false; } if (r.name === s.last.any) { ready[list] = null; stock(list); return false; }
      const b = ac.createBufferSource(), t = ac.currentTime; b.buffer = r.buf; b.playbackRate.value = 0.97 + Math.random() * 0.05; b.connect(N.vin); click(t, 0.5); b.start(t + 0.06); const secs = r.buf.duration / b.playbackRate.value; click(t + 0.08 + secs, 0.4); playing = b; s.talking = true; s.until = s.time + secs + 0.1; const [a, z] = cfg.gap || [6, 8]; s.next = s.time + Math.max(secs + 2.5, a + Math.random() * (z - a));
      s.last[list] = s.last.any = r.name; s.said.push({ t: s.time, list, name: r.name, secs }); if (s.said.length > 60) s.said.shift(); delete bufs[r.name]; ready[list] = null; stock(list); return true;
    },
    // knocked out in the middle of a word: it winds down like a tape
    // the lines that matter wait for his turn to come round, for as long as they still make sense
    want(list, secs = 3.5) { if (!this.speak(list)) s.wait = { list, until: s.time + secs }; },
    choke() { s.wait = null; if (!playing || !s.talking) return; try { playing.playbackRate.setTargetAtTime(0.25, ac.currentTime, 0.18); playing.stop(ac.currentTime + 0.7); } catch { /* it had finished */ } s.until = Math.min(s.until, s.time + 0.7); },
    backfire(v) { N?.v8.backfire(v); }, glitch(secs) { s.wobFor = Math.max(s.wobFor, secs); s.wob ||= 1; },
    // r = his driving state, at = { x, y, z, dist }, cam = where you are listening from
    update(r, dt, on, tb, dist, cam, live) {
      s.time += dt; if (!wire()) return; if (s.talking && s.time > s.until) { s.talking = false; playing = null; } if (s.wait) { if (s.time > s.wait.until || this.speak(s.wait.list)) s.wait = null; }
      const m = cam.matrixWorld.elements, dx = r.x - cam.position.x, dy = r.y + 2 - cam.position.y, dz = r.z - cam.position.z, l = Math.hypot(dx, dy, dz) || 1, side = (dx * m[0] + dy * m[1] + dz * m[2]) / l, ahead = -(dx * m[8] + dy * m[9] + dz * m[10]) / l;
      const near = live ? 1 / (1 + (Math.max(0, l - 4) / 15) ** 1.7) : 0, w = clamp(side * clamp(l / 7)) * 0.85 + Math.min(0, side) * 0.85 * clamp(l / 7); s.near = near;
      if (N.p1.pan) for (const p of [N.p1, N.p2, N.p3]) to(p.pan, clamp(w, -0.9, 0.9)); const dull = 700 + 11000 * near * (ahead < -0.2 ? 0.7 : 1); to(N.l1.frequency, dull); to(N.l2.frequency, 500 + 7000 * near);
      to(N.g1.gain, near * 0.62); to(N.g2.gain, near * 0.72 * T.rival.engine * (s.talking ? 0.5 : 1), 0.09); const far = live ? 1 / (1 + (Math.max(0, l - 6) / 24) ** 1.8) : 0; to(N.g3.gain, far * 2.3 * T.rival.voice * (sound.muted ? 0 : 1)); to(N.lp.frequency, 1500 + 3000 * far);
      sound.dip = 1 - 0.18 * near * Math.min(1, T.rival.engine) - 0.26 * (s.talking ? clamp(far * 1.4) : 0);          // (two trucks and a voice have to fit through one pair of speakers)
      // the engine's own faults: every few seconds the pitch wanders off and comes back, or it misses a beat
      s.wobAt -= dt; if (s.wobAt < 0) { s.wobAt = 2.5 + Math.random() * 5; s.wobFor = 0.4 + Math.random() * 0.9; s.wob = 0.6 + Math.random() * 0.8; } s.wobFor -= dt; const k = s.wobFor > 0 ? s.wob : 0; if (!k) s.wob = 0; s.skip -= dt; if (k && s.skip < -0.12 && Math.random() < dt * 7) s.skip = 0.05 + Math.random() * 0.06;
      Object.assign(shadow, r); shadow.revs = Math.max(0.03, r.revs * (s.skip > 0 ? 0.5 : 1) * (1 + 0.13 * k * Math.sin(s.time * 31) + 0.08 * k * Math.sin(s.time * 13)) + 0.02 * Math.sin(s.time * 6.3)); if (s.skip > 0) shadow.gas = 0.3;
      if (live) N.v8.update(shadow, dt, on, tb); else N.v8.off();
      if (s.talking) { N.eye.getFloatTimeDomainData(N.wave); let q = 0; for (const v of N.wave) q += v * v; s.level += (clamp(Math.sqrt(q / 512) * 4.5) - s.level) * 0.5; } else s.level = 0;
    },
  };
}
