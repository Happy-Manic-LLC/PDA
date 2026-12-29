// Go-kart test: what DIOKO-KRUSHER sounds like, and where it comes from. Everything he does goes out through his own pair of
// ears: louder close to, duller far away, from the left or the right as you are looking.
// The engine is CAP CRUSHER's (trucksound.js) put through something broken: the pitch wobbles, the odd beat is missing, and
// it backfires. The voice is recordings (assets/audio/kart/dioko, lists in config/dioko-krusher.json) through a small speaker:
// the middle of the voice, and a second voice a hair behind it. Nothing in its way bends or crushes it.
import { buildTruckSound } from './trucksound.js';

const VOICE = 1.9, DIR = 'assets/audio/kart/dioko/', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function buildDiokoSound({ T, sound, cfg }) {
  let N = null, ac = null; const bus = { get out() { return N?.out; }, get v8() { return N?.v8; } }, bufs = {}, shadow = {};
  const s = { talking: false, until: 0, next: 0, last: {}, said: [], level: 0, near: 0, wob: 0, wobAt: 2, wobFor: 0, skip: 0, time: 0 };
  const curve = (k) => { const a = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; a[i] = Math.tanh(x * k) / Math.tanh(k); } return a; };
  function wire() {
    ac = sound.context; if (!ac || !sound.out || N) return !!N;
    const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, pan = (to) => { const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); p.connect(to); return p; }, filt = (type, f, q = 0.7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    // his noises, his engine (roughened), his voice: each to its own panner, then in with everything else
    const p1 = pan(sound.out), g1 = gain(0, p1), l1 = filt('lowpass', 16000); l1.connect(g1); const p2 = pan(sound.motor), g2 = gain(0, p2), l2 = filt('lowpass', 9000), rough = ac.createWaveShaper(); rough.curve = curve(1.6); rough.connect(l2).connect(g2);
    // the small speaker: a band of the voice (300 to 4000 Hz), and a light chorus: the same again a few hundredths of a second
    // late, drifting a little. It goes straight to the end of the line, so the engines can be held down under it and it is not
    const p3 = pan(sound.rest || sound.tap), g3 = gain(0, p3), eye = ac.createAnalyser(); eye.fftSize = 512; const vin = gain(1), hp = filt('highpass', 300, 0.6), lp = filt('lowpass', 4000, 0.6); vin.connect(hp).connect(lp);
    const dry = gain(0.86, g3), late = ac.createDelay(0.06), wet = gain(0.26, g3), o = ac.createOscillator(), depth = gain(0.0022, null); late.delayTime.value = 0.017; o.frequency.value = 0.7; o.connect(depth).connect(late.delayTime); o.start(); lp.connect(dry); lp.connect(late).connect(wet); lp.connect(eye);
    N = { out: l1, g1, l1, p1, rough, g2, l2, p2, g3, p3, vin, lp, eye, wave: new Float32Array(512) }; N.v8 = buildTruckSound({ ...sound.kit(), out: l1, motor: rough, him: true }); return true;
  }
  const to = (p, v, k = 0.06) => p.setTargetAtTime(v, ac.currentTime, k);
  // a line is fetched when it is about to be wanted: one of each list waits its turn
  const pick = (list) => { const l = (cfg.voice[list] || []).filter((n) => n !== s.last[list] && n !== s.last.any); return l[(Math.random() * l.length) | 0] || cfg.voice[list]?.[0]; };
  const fetchLine = (n) => (bufs[n] ||= fetch(`${DIR}${n}.wav`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).catch(() => { delete bufs[n]; return null; })), ready = {};
  function stock(list) { if (!ac || ready[list]?.name && ready[list].buf !== null) return; const name = pick(list); if (!name) return; const r = ready[list] = { name, buf: undefined }; fetchLine(name).then((b) => { r.buf = b; }); }
  let playing = null;                                                       // { b, g, end }: the one line there can be (by the speakers' own clock)
  const hush = (secs) => { if (!playing) return; const t = ac.currentTime, q = playing; playing = null; q.g.gain.cancelScheduledValues(t); q.g.gain.setValueAtTime(q.g.gain.value, t); q.g.gain.linearRampToValueAtTime(0, t + secs); try { q.b.stop(t + secs + 0.02); } catch { /* it had finished */ } };
  return {
    bus, s, wire, get engine() { return N?.v8; }, get nodes() { return N; }, get talking() { return s.talking; }, get level() { return s.level; },
    stock() { for (const l of Object.keys(cfg.voice)) stock(l); },
    // say something from that list, if it is his turn: true if he did
    speak(list) {
      if (!N || ac.state !== 'running' || sound.muted || !(T.rival.voice > 0) || s.talking || playing || s.time < s.next || s.near < 0.04) return false; const r = ready[list]; if (!r?.buf) { stock(list); return false; } if (r.name === s.last.any) { ready[list] = null; stock(list); return false; }
      const b = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + 0.02; b.buffer = r.buf; b.playbackRate.value = 0.98 + Math.random() * 0.04; const secs = r.buf.duration / b.playbackRate.value; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.006); g.gain.setValueAtTime(1, t + secs - 0.012); g.gain.linearRampToValueAtTime(0, t + secs); b.connect(g).connect(N.vin); b.start(t); playing = { b, g, end: t + secs + 0.08 }; s.talking = true; const [a, z] = cfg.gap || [6, 8]; s.next = s.time + Math.max(secs + 2.5, a + Math.random() * (z - a));
      s.last[list] = s.last.any = r.name; s.said.push({ t: s.time, list, name: r.name, secs }); if (s.said.length > 60) s.said.shift(); delete bufs[r.name]; ready[list] = null; stock(list); return true;
    },
    // knocked out in the middle of a word: it winds down like a tape
    // the lines that matter wait for his turn to come round, for as long as they still make sense
    want(list, secs = 3.5) { if (!this.speak(list)) s.wait = { list, until: s.time + secs }; },
    choke() { s.wait = null; if (!playing) return; playing.b.playbackRate.setTargetAtTime(0.3, ac.currentTime, 0.18); hush(0.6); },
    // his engine starting, sicker than yours; and revving it at you
    start() { if (N && ac.state === 'running') N.v8.start(); }, rev(v = 1) { if (N && ac.state === 'running') N.v8.rev(v); },
    backfire(v) { N?.v8.backfire(v); }, glitch(secs) { s.wobFor = Math.max(s.wobFor, secs); s.wob ||= 1; },
    // r = his driving state, at = { x, y, z, dist }, cam = where you are listening from
    update(r, dt, on, tb, dist, cam, live) {
      s.time += dt; if (!wire()) return; if (playing && ac.currentTime > playing.end) playing = null; s.talking = !!playing; if (s.wait) { if (s.time > s.wait.until || this.speak(s.wait.list)) s.wait = null; }
      const m = cam.matrixWorld.elements, dx = r.x - cam.position.x, dy = r.y + 2 - cam.position.y, dz = r.z - cam.position.z, l = Math.hypot(dx, dy, dz) || 1, side = (dx * m[0] + dy * m[1] + dz * m[2]) / l, ahead = -(dx * m[8] + dy * m[9] + dz * m[10]) / l;
      const near = live ? 1 / (1 + (Math.max(0, l - 4) / 15) ** 1.7) : 0, w = clamp(side * clamp(l / 7)) * 0.85 + Math.min(0, side) * 0.85 * clamp(l / 7); s.near = near;
      if (N.p1.pan) for (const p of [N.p1, N.p2, N.p3]) to(p.pan, clamp(w, -0.9, 0.9)); const dull = 700 + 11000 * near * (ahead < -0.2 ? 0.7 : 1); to(N.l1.frequency, dull); to(N.l2.frequency, 500 + 7000 * near);
      to(N.g1.gain, near * 0.62); to(N.g2.gain, near * 0.95 * T.rival.engine * (s.talking ? 0.5 : 1), 0.09); const far = live ? 1 / (1 + (Math.max(0, l - 6) / 24) ** 1.8) : 0; to(N.g3.gain, far * VOICE * T.rival.voice * T.sound.volume * (sound.muted ? 0 : 1)); to(N.lp.frequency, 1800 + 2600 * far);
      // two trucks and a voice have to fit through one pair of speakers: the engines give way while he talks, and everything comes down a little when he is close
      sound.dip = 1 - 0.18 * near * Math.min(1, T.rival.engine) - 0.34 * (s.talking ? clamp(far * 1.4) : 0); to(sound.tap.gain, 1 - 0.14 * near - 0.06 * (s.talking ? far : 0), 0.12);
      // the engine's own faults: every few seconds the pitch wanders off and comes back, or it misses a beat
      s.wobAt -= dt; if (s.wobAt < 0) { s.wobAt = 2.5 + Math.random() * 5; s.wobFor = 0.4 + Math.random() * 0.9; s.wob = 0.6 + Math.random() * 0.8; } s.wobFor -= dt; const k = s.wobFor > 0 ? s.wob : 0; if (!k) s.wob = 0; s.skip -= dt; if (k && s.skip < -0.12 && Math.random() < dt * 7) s.skip = 0.05 + Math.random() * 0.06;
      Object.assign(shadow, r); shadow.sick = 1 + 0.06 * k * Math.sin(s.time * 31) + 0.05 * k * Math.sin(s.time * 13); shadow.miss = s.skip > 0 ? 0.35 : 1; shadow.revs = Math.max(0.03, r.revs + 0.02 * Math.sin(s.time * 6.3));
      // going past you: higher on the way in, lower on the way out
      { const vx = r.vx - (cam.userData.vx || 0), vz = r.vz - (cam.userData.vz || 0), away = (vx * dx + vz * dz) / l || 0;          // (|| 0: before he has ever been anywhere he has no speed, and one pass that is not a number would stay that way for good)
        s.pass = (s.pass ?? 1) + (1 - 0.08 * clamp(away / 13, -1, 1) - (s.pass ?? 1)) * Math.min(1, dt * 10); shadow.sick *= s.pass; } if (s.skip > 0) shadow.gas = 0.3;
      if (live) N.v8.update(shadow, dt, on, tb); else N.v8.off();
      if (s.talking) { N.eye.getFloatTimeDomainData(N.wave); let q = 0; for (const v of N.wave) q += v * v; s.level += (clamp(Math.sqrt(q / 512) * 6.5) - s.level) * 0.5; } else s.level = 0;
    },
  };
}
