// Go-kart test: every sound made in code. A small one-cylinder engine (a string of uneven pops whose rate follows the
// revs, through a rattly exhaust), tyres on concrete and on dirt, splashes, landings, and knocks for each kind of thing.
export function buildSound(T) {
  let ac = null, out, engine, skid, dirt, noise, muted = false;
  const now = () => ac.currentTime;

  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A();
    out = ac.createGain(); out.gain.value = 0; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; out.connect(comp).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    // eight firings of the engine in one loop, each a little different (that is the "putt-putt"); playback speed = revs
    const N = 8, per = 1024, buf = ac.createBuffer(1, N * per, ac.sampleRate), d = buf.getChannelData(0);
    for (let k = 0; k < N; k++) { const amp = 0.82 + Math.random() * 0.36, late = Math.random() * 60; let lp = 0;
      for (let i = 0; i < per; i++) { const t = Math.max(0, i - late) / per, pop = t > 0 ? Math.exp(-t * 9) * Math.sin(t * 6.2832 * 5.2 + 2 * Math.exp(-t * 20)) : 0, buzz = Math.exp(-t * 4) * Math.sin(t * 6.2832 * 17) * 0.24; lp += (Math.random() * 2 - 1 - lp) * 0.35; d[k * per + i] = amp * (pop + buzz + lp * Math.exp(-t * 6) * 0.5); } }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const drive = ac.createWaveShaper(), cv = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; cv[i] = Math.tanh(x * 2.6); } drive.curve = cv;
    const body = ac.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 210; body.gain.value = 7; body.Q.value = 1.1;
    const rasp = ac.createBiquadFilter(); rasp.type = 'peaking'; rasp.frequency.value = 1500; rasp.gain.value = 5; rasp.Q.value = 0.9;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200; const eg = ac.createGain(); eg.gain.value = 0;
    src.connect(drive).connect(body).connect(rasp).connect(lp).connect(eg).connect(out); src.start(); engine = { src, lp, g: eg, rate: ac.sampleRate / per };
    const bed = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(out); s.start(0, Math.random()); return { f: fl, g }; };
    skid = bed('bandpass', 1250, 5); dirt = bed('bandpass', 520, 0.6);
    // the squeal under the skid's hiss
    const sq = ac.createOscillator(); sq.type = 'triangle'; sq.frequency.value = 840; const sg = ac.createGain(); sg.gain.value = 0; sq.connect(sg).connect(out); sq.start(); skid.o = sq; skid.og = sg;
  }
  // every frame: the engine and the tyres
  function update(d, dt) {
    if (!ac) return; const t = now(), k = 0.03;
    out.gain.setTargetAtTime(muted ? 0 : T.sound.volume, t, 0.05);
    const hz = 26 + 118 * Math.pow(d.revs, 1.05) + Math.sin(t * 13) * 0.8;            // pops a second: 26 at idle, about 150 flat out
    engine.src.playbackRate.setTargetAtTime(hz / engine.rate, t, k); engine.lp.frequency.setTargetAtTime(700 + d.revs * 2600 + d.gas * 900, t, k);
    engine.g.gain.setTargetAtTime((0.15 + d.revs * 0.1 + d.gas * 0.1) * T.sound.engine, t, k);
    const hard = !d.air && (d.rearSurf === 3 || d.rearSurf === 4), slip = d.air ? 0 : Math.abs(d.vl) + (d.hand && d.speed > 2 ? 3 : 0) + (d.braking > 0.5 && d.speed > 8 ? 2 : 0);
    const sk = hard ? Math.min(1, Math.max(0, slip - 2) / 5) : 0;
    skid.g.gain.setTargetAtTime(sk * 0.34, t, 0.04); skid.f.frequency.setTargetAtTime(1000 + d.speed * 40, t, 0.05); skid.og.gain.setTargetAtTime(sk * 0.05, t, 0.04); skid.o.frequency.setTargetAtTime(760 + d.speed * 16 + Math.sin(t * 40) * 25, t, 0.03);
    const rough = d.air || hard ? (hard && !d.air ? Math.min(0.05, d.speed * 0.004) : 0) : Math.min(0.42, d.speed * 0.011 + d.slide * 0.035);
    dirt.g.gain.setTargetAtTime(rough, t, 0.05); dirt.f.frequency.setTargetAtTime(d.rearSurf === 2 || d.rearSurf === 5 ? 300 : d.rearSurf === 0 ? 900 : 520, t, 0.08);
  }
  const hiss = (f0, f1, q, vol, secs, type = 'bandpass', at = 0) => { const t = now() + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.4); s.stop(t + secs + 0.02); };
  const tone = (f0, f1, vol, secs, type = 'sine', at = 0) => { const t = now() + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); o.connect(g).connect(out); o.start(t); o.stop(t + secs + 0.02); };
  const ok = () => ac && ac.state === 'running' && !muted, j = () => 0.9 + Math.random() * 0.2;
  return {
    start, update, toggle() { muted = !muted; return muted; },
    splash(p) { if (!ok()) return; const v = Math.min(1, p / 9); hiss(2600, 500, 0.5, 0.75 * v + 0.1, 0.55); hiss(700, 180, 0.7, 0.6 * v, 0.35, 'lowpass'); for (let i = 0; i < 6; i++) tone(500 * j() + i * 110, 900 + i * 130, 0.05 * v, 0.06, 'sine', 0.12 + i * 0.05 * j()); },
    land(p) { if (!ok()) return; const v = Math.min(1, p / 7); tone(115, 38, 0.95 * v, 0.22); hiss(420, 110, 0.6, 0.6 * v, 0.2, 'lowpass'); if (p > 3) for (const f of [310, 470, 742]) tone(f * j(), f * 0.93, 0.07 * v, 0.16, 'square', 0.01); },
    bump(s) { if (!ok()) return; const v = Math.min(1, s / 12); tone(95, 48, 0.55 * v, 0.1); hiss(600, 200, 0.8, 0.25 * v, 0.08, 'lowpass'); },
    knock(kind, v) {
      if (!ok()) return; v = Math.min(1, v);
      if (kind === 'can' || kind === 'metal') { for (const f of [412, 633, 1011, 1487, 2130]) tone(f * j(), f * 0.985, 0.13 * v, 0.42, 'triangle'); hiss(2400, 1300, 0.7, 0.4 * v, 0.12); tone(140, 80, 0.4 * v, 0.1); }
      else if (kind === 'clay') { tone(880 * j(), 690, 0.3 * v, 0.07, 'triangle'); hiss(3000, 1700, 1.2, 0.32 * v, 0.06); }
      else if (kind === 'plastic') { tone(330 * j(), 210, 0.42 * v, 0.08, 'triangle'); hiss(1500, 700, 1, 0.25 * v, 0.06); }
      else if (kind === 'ball') { tone(230 * j(), 120, 0.6 * v, 0.13); hiss(900, 400, 1, 0.12 * v, 0.05); }
      else if (kind === 'bush') hiss(3800, 2300, 0.5, 0.35 * v, 0.25);
      else if (kind === 'pool') { tone(170, 85, 0.6 * v, 0.2); hiss(1800, 500, 0.6, 0.4 * v, 0.35); }
      else { tone(195 * j(), 105, 0.65 * v, 0.1, 'triangle'); hiss(1100, 400, 0.9, 0.5 * v, 0.09); hiss(2300, 1500, 2, 0.18 * v, 0.05, 'bandpass', 0.03); }
    },
    cloth() { if (ok()) { hiss(1500, 3200, 0.7, 0.3, 0.16); hiss(900, 500, 0.7, 0.2, 0.12, 'bandpass', 0.1); } },
  };
}
