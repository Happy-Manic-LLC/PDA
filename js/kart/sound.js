// Go-kart test: the sounds.
// The engine is five recordings when they are there (assets/audio/kart/, copied from ../audio/kart/: PLACEHOLDERS, cut
// from somebody's video, see SOURCES.txt; every one must be replaced before anything is released). An idle loop and a
// full-throttle loop play together; as it revs they crossfade and both speed up, so they meet at the same engine speed.
// Over that go a burnout loop (drifting, spinning the wheels), the pull-start and a rev-up when you floor it from a stop.
// Without the files the engine is made in code instead. Everything else is always made in code: the engine cutting out,
// the chain, gravel and mud off the tyres, splashes, landings, and a knock for each kind of thing.
const DIR = 'assets/audio/kart/', FILES = { idle: 'kart_engine_idle_loop.wav', full: 'kart_engine_full_loop.wav', burn: 'kart_burnout_loop.wav', pull: 'kart_pull_start.wav', rev: 'kart_rev_up.wav' };
const IDLE_HZ = 22, FULL_HZ = 37;                       // firings a second in the two loops, and so the engine's range
const CATCH = 1.42;                                    // seconds into the pull-start that the engine fires
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function buildSound(T) {
  let ac = null, out, engine, skid, dirt, noise, muted = false, raw = null, rec = null, decoding = null, code = null;
  const now = () => ac.currentTime;

  // fetch the recordings while the page loads; any missing one means the engine made in code
  async function load() {
    try {
      const got = await Promise.all(Object.entries(FILES).map(async ([k, f]) => { const r = await fetch(DIR + f); if (!r.ok) throw new Error(f); return [k, await r.arrayBuffer()]; }));
      raw = Object.fromEntries(got);
    } catch { raw = null; }
    return !!raw;
  }

  function start() {
    if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A({ sampleRate: 44100 }); } catch { ac = new A(); }           // (the recordings' own rate, so the loops stay seamless)
    out = ac.createGain(); out.gain.value = 0; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -11; comp.ratio.value = 4; 
    // the last stop: straight through until it gets loud, then rounded off, so a landing in the middle of a burnout never crackles
    const lid = ac.createWaveShaper(), lc = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); lc[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); } lid.curve = lc;
    const half = ac.createGain(); half.gain.value = 0.5; out.connect(comp).connect(half).connect(lid).connect(ac.destination); api.tap = lid;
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
    const loop = (buffer, dest = out) => { const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buffer; src.loop = true; g.gain.value = 0; src.connect(g).connect(dest); src.start(0, Math.random() * buffer.duration); return { src, g: g.gain, rate: src.playbackRate }; };
    const bed = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(out); s.start(0, Math.random()); return { f: fl, g }; };
    skid = bed('bandpass', 1250, 5); dirt = bed('bandpass', 520, 0.6);
    // the squeal under the skid's hiss
    const sq = ac.createOscillator(); sq.type = 'triangle'; sq.frequency.value = 840; const sg = ac.createGain(); sg.gain.value = 0; sq.connect(sg).connect(out); sq.start(); skid.o = sq; skid.og = sg;
    code = madeUp(); code.chainLoop = loop(code.chain); code.gravelLoop = loop(code.gravel); code.mudLoop = loop(code.mud);
    if (raw) decoding = Promise.all(Object.entries(raw).map(async ([k, b]) => [k, await ac.decodeAudioData(b)])).then((l) => {
      const B = Object.fromEntries(l), soft = ac.createBiquadFilter(), tyre = ac.createBiquadFilter(); raw = {};
      soft.type = tyre.type = 'lowpass'; soft.frequency.value = tyre.frequency.value = 9000; soft.connect(out); tyre.connect(out);
      rec = { B, soft, tyre, idle: loop(B.idle, soft), full: loop(B.full, soft), burn: loop(B.burn, tyre), shot: null, rev: null };
    }).catch(() => { rec = null; raw = null; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume(); });
  }

  // ---------------------------------------------------------------- loops and one-shots drawn sample by sample
  function madeUp() {
    const sr = ac.sampleRate, R = Math.random;
    const buf = (secs, fn) => { const b = ac.createBuffer(1, Math.round(secs * sr), sr), d = b.getChannelData(0); fn(d, d.length); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= 0.9 / m; return b; };
    // add a little sound to d at sample a (it wraps round, so loops have no seam)
    const put = (d, a, secs, fn) => { const n = Math.round(secs * sr); for (let i = 0; i < n; i++) d[(a + i) % d.length] += fn(i / sr, i / n); };
    const ring = (fs, tau) => { const p = fs.map(() => R() * 6.28); return (t) => { let v = 0; fs.forEach((f, i) => { v += Math.sin(6.2832 * f * t + p[i]) / (1 + i * 0.4); }); return v * Math.exp(-t / tau); }; };
    return {
      // the chain: a tick for every link over the sprocket, uneven, with a slack slap every so often
      chain: buf(1.5, (d, n) => { const L = 42; for (let k = 0; k < L; k++) { const a = Math.round((k + (R() - 0.5) * 0.3) / L * n + n) % n, v = 0.3 + R() * 0.5, r = ring([2300 + R() * 300, 3650, 5250 + R() * 500, 7900], 0.004 + R() * 0.005); put(d, a, 0.035, (t) => v * (r(t) + (R() - 0.5) * Math.exp(-t / 0.0015))); if (k % 9 === 4) { const s = ring([620, 1180, 2050], 0.016); put(d, a, 0.09, (t) => 0.7 * s(t)); } } }),
      // gravel: hundreds of little stones flung off a tyre, and now and then one that pings off the floor pan
      gravel: buf(2.4, (d, n) => {
        for (let k = 0; k < 620; k++) { const f = 1100 + R() * R() * 6500, v = 0.12 + R() ** 4, tau = 0.0008 + R() * 0.003, r = ring([f, f * 1.7], tau); put(d, (R() * n) | 0, tau * 7, (t) => v * (r(t) + (R() - 0.5) * 1.3 * Math.exp(-t / tau))); }
        for (let k = 0; k < 20; k++) { const v = 0.25 + R() * 0.5, r = ring([480 + R() * 500, 1500 + R() * 700, 3100], 0.012 + R() * 0.012); put(d, (R() * n) | 0, 0.1, (t) => v * r(t)); }
        let lp = 0; for (let i = 0; i < n; i++) { lp += ((R() * 2 - 1) - lp) * 0.3; d[i] += lp * 0.16; }
      }),
      // mud: fat wet slaps and sucks
      mud: buf(2.6, (d, n) => {
        for (let k = 0; k < 85; k++) { const f = 85 + R() * 190, v = 0.25 + R() * 0.75, len = 0.035 + R() * 0.07, up = R() < 0.35 ? 1.9 : 0.5; let lp = 0, ph = 0; put(d, (R() * n) | 0, len, (t, q) => { ph += 6.2832 * f * (1 + (up - 1) * q) / sr; lp += ((R() * 2 - 1) - lp) * 0.13; const e = Math.sin(Math.PI * Math.min(1, q * 5) / 2) * (1 - q) ** 2; return v * e * (Math.sin(ph) * 0.7 + lp * 2.3); }); }
      }),
      // a puddle: the slap, the sheet of water, then drops pattering back down
      splash: buf(1.5, (d) => {
        let a = 0, b = 0; put(d, 0, 0.75, (t, q) => { const w = R() * 2 - 1, k = 0.55 * Math.exp(-t * 4.5) + 0.06; a += (w - a) * k; b += (a - b) * 0.035; return (a - b) * Math.min(1, t * 130) * Math.exp(-t * 5.5) * 1.6; });
        let ph = 0; put(d, 0, 0.2, (t) => { ph += 6.2832 * (150 - 380 * t) / sr; return Math.sin(ph) * Math.exp(-t * 17) * 0.9; });
        for (let k = 0; k < 70; k++) { const at = 0.16 + R() * R() * 1.15, f = 700 + R() * 2100, v = (0.05 + R() * 0.13) * (1.35 - at); put(d, (at * sr) | 0, 0.03, (t) => v * Math.sin(6.2832 * f * (1 + t * 9) * t) * Math.exp(-t * 130)); }
      }),
      // coming down: a deep thump, the tyres squashing, the frame and the seat clanking
      thud: buf(0.7, (d) => {
        let ph = 0; put(d, 0, 0.34, (t) => { ph += 6.2832 * (36 + 78 * Math.exp(-t * 24)) / sr; return Math.sin(ph) * Math.min(1, t * 500) * Math.exp(-t * 11) * 1.25; });
        let lp = 0; put(d, 0, 0.13, (t) => { lp += ((R() * 2 - 1) - lp) * 0.12; return lp * Math.exp(-t * 32) * 2.4; });
        const r = ring([236, 372, 561, 912, 1480], 0.055); put(d, (0.008 * sr) | 0, 0.4, (t) => r(t) * 0.17); const r2 = ring([410, 690, 1240], 0.03); put(d, (0.085 * sr) | 0, 0.2, (t) => r2(t) * 0.1);
      }),
      // switched off: the last few firings, further and further apart, a wheeze, a clunk, then the hot metal ticking
      cut: buf(4.2, (d) => {
        let at = 0.0, gap = 1 / 24;
        for (let k = 0; k < 9; k++) { const v = 0.95 * (1 - k / 10.5), f = 105 - k * 5; let lp = 0; put(d, (at * sr) | 0, 0.12, (t) => { lp += ((R() * 2 - 1) - lp) * 0.22; return v * (Math.sin(6.2832 * f * t + 1.6 * Math.exp(-t * 60)) * Math.exp(-t * 34) + lp * Math.exp(-t * 42) * 0.9 + Math.sin(6.2832 * f * 3.1 * t) * Math.exp(-t * 55) * 0.35); }); at += gap; gap *= 1.24; }
        let a = 0, b = 0; put(d, ((at - 0.12) * sr) | 0, 0.3, (t, q) => { a += ((R() * 2 - 1) - a) * 0.12; b += (a - b) * 0.02; return (a - b) * Math.sin(Math.PI * q) * 0.5; });
        const c = ring([290, 530, 1130], 0.02); put(d, ((at + 0.1) * sr) | 0, 0.15, (t) => c(t) * 0.2);
        for (const [w, f] of [[1.5, 3150], [2.25, 2870], [3.3, 3300]]) { const r = ring([f, f * 1.51], 0.012); put(d, (w * sr) | 0, 0.08, (t) => r(t) * 0.045); }
      }),
    };
  }
  const shot = (buffer, vol, rate = 1, dest = out) => { const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buffer; src.playbackRate.value = rate; g.gain.value = vol; src.connect(g).connect(dest); src.start(); return { src, g: g.gain, rate: src.playbackRate }; };
  const fade = (o, secs) => { if (!o) return; o.g.cancelScheduledValues(now()); o.g.setTargetAtTime(0, now(), secs / 3); try { o.src.stop(now() + secs * 2); } catch { /* it ended by itself */ } };

  // ---------------------------------------------------------------- every frame: engine, tyres, chain
  let burnt = 0, wasGas = 0, wasOn = false, load01 = 0, jolt = 0, tail = 0;
  const using = () => rec && T.sound.recorded;
  function update(d, dt, on) {
    if (!ac) return; const t = now(), k = 0.03, S = T.sound, E = S.engine;
    out.gain.setTargetAtTime(muted ? 0 : S.volume, t, 0.05);
    load01 += (d.gas - load01) * clamp(dt * 9);
    // one engine speed for everything, in firings a second: 22 at idle, 37 flat out (a touch over with the wheels in the air)
    const hz = IDLE_HZ + (FULL_HZ - IDLE_HZ) * clamp(d.revs, 0, 1.12), slip = d.air ? 0 : Math.abs(d.vl);
    // drifting, or spinning the wheels
    const sideways = !d.air && d.speed > 3 ? sstep(0.2, 0.5, Math.abs(d.beta)) : 0, spin = !d.air && d.gas > 0.5 && !d.hand ? clamp((d.rearSpeed - d.vf - 2) / 4) : 0;
    const wantBurn = on ? Math.max(sideways, spin) : 0; burnt += (wantBurn - burnt) * clamp(dt * (wantBurn > burnt ? 14 : 4.5));
    const loose = d.rearSurf !== 3 && d.rearSurf !== 4;
    const live = on && using();
    if (rec) {
      // flooring it from a stop: the recorded rev-up, its speed steered so it climbs with the kart
      if (live && d.gas > 0.9 && (wasGas < 0.5 || !wasOn) && d.speed < 1.2) { fade(rec.rev, 0.08); const o = { src: ac.createBufferSource(), pos: 0.45 }; const g = ac.createGain(); o.src.buffer = rec.B.rev; g.gain.value = 0; o.src.connect(g).connect(rec.soft); o.src.start(0, o.pos); o.g = g.gain; o.rate = o.src.playbackRate; rec.rev = o; tail = 0; }
      let rv = 0;
      if (rec.rev) {
        const o = rec.rev, there = 17.5 + (35 - 17.5) * clamp((o.pos - 0.6) / 2.1), r = clamp(hz / there, 0.85, 1.55); o.pos += r * dt; o.rate.setTargetAtTime(r, t, 0.05);
        if (!live || d.gas < 0.5 || o.pos > 2.75) { fade(o, 0.3); rec.rev = null; } else { rv = 1; o.g.setTargetAtTime(0.78 * E, t, 0.025); }
      }
      tail += (rv - tail) * clamp(dt * (rv > tail ? 18 : 7));
      // the pull-start's own idling carries on until you touch the gas or it runs out, then the loops take over
      let pulling = 0; if (rec.shot) { rec.shot.t += dt; const over = rec.shot.t > 3.35 || (rec.shot.t > CATCH && (d.gas > 0.05 || d.speed > 1)) || (!on && rec.shot.t > CATCH + 0.3); if (over) { fade(rec.shot, 0.25); rec.shot = null; } else pulling = 1; }
      // the two loops: an even-power crossfade, a bit less of the full one when you are off the gas
      const x = sstep(0.06, 0.82, d.revs) * (0.62 + 0.38 * load01), room = live && !pulling ? (1 - 0.85 * tail) * (1 - 0.6 * burnt) : 0, v = (0.72 + 0.08 * d.revs + 0.12 * load01) * E * room;
      rec.idle.rate.setTargetAtTime(hz / IDLE_HZ, t, k); rec.full.rate.setTargetAtTime(hz / FULL_HZ, t, k);
      const q = live ? 0.04 : 0.02; rec.idle.g.setTargetAtTime(Math.cos(x * Math.PI / 2) * v, t, q); rec.full.g.setTargetAtTime(Math.sin(x * Math.PI / 2) * v, t, q);
      rec.soft.frequency.setTargetAtTime(6500 + load01 * 9000 + d.revs * 1500, t, 0.05);
      rec.burn.rate.setTargetAtTime(clamp(hz / FULL_HZ, 0.72, 1.1), t, k); rec.burn.g.setTargetAtTime(live ? burnt * (loose ? 0.62 : 0.85) * (1 - 0.55 * tail) * S.burnout : 0, t, 0.03);
      rec.tyre.frequency.setTargetAtTime(loose ? 4200 : 12000, t, 0.08);           // the squeal is duller on dirt than on concrete
    }
    wasGas = d.gas; wasOn = on;
    // the engine made in code (no recordings, or switched off in the panel)
    const made = on && !using(), hz2 = 26 + 118 * Math.pow(d.revs, 1.05) + Math.sin(t * 13) * 0.8;
    engine.src.playbackRate.setTargetAtTime(hz2 / engine.rate, t, k); engine.lp.frequency.setTargetAtTime(700 + d.revs * 2600 + d.gas * 900, t, k);
    engine.g.gain.setTargetAtTime(made ? (0.15 + d.revs * 0.1 + d.gas * 0.1) * E : 0, t, k);
    // tyres on something hard (the burnout loop has its own squeal, so less of this one with it)
    const hard = !d.air && !loose, sk = hard ? clamp((slip + (d.hand && d.speed > 2 ? 3 : 0) + (d.braking > 0.5 && d.speed > 8 ? 2 : 0) - 2) / 5) * (live ? 1 - 0.7 * burnt : 1) : 0;
    skid.g.gain.setTargetAtTime(sk * 0.34, t, 0.04); skid.f.frequency.setTargetAtTime(1000 + d.speed * 40, t, 0.05); skid.og.gain.setTargetAtTime(sk * 0.05, t, 0.04); skid.o.frequency.setTargetAtTime(760 + d.speed * 16 + Math.sin(t * 40) * 25, t, 0.03);
    // rolling over the ground, stones off the tyres, mud off the tyres
    const G = S.spray, wet = d.rearSurf === 2 || d.rearSurf === 5, fling = d.air ? 0 : clamp(d.slide / 7), go = clamp(d.speed / 11);
    dirt.g.gain.setTargetAtTime(d.air ? 0 : hard ? go * 0.05 : (go * 0.13 + fling * 0.07) * G, t, 0.05); dirt.f.frequency.setTargetAtTime(wet ? 300 : d.rearSurf === 0 ? 900 : 520, t, 0.08);
    code.gravelLoop.g.setTargetAtTime(!d.air && d.rearSurf === 1 ? (go * 0.16 + fling * 0.62) * G : !d.air && d.rearSurf === 0 ? fling * 0.13 * G : 0, t, 0.05); code.gravelLoop.rate.setTargetAtTime(0.8 + go * 0.4, t, 0.08);
    code.mudLoop.g.setTargetAtTime(!d.air && wet && d.speed + d.slide > 0.8 ? (0.16 + go * 0.34 + fling * 0.3) * G : 0, t, 0.05); code.mudLoop.rate.setTargetAtTime(0.75 + go * 0.55, t, 0.08);
    // the chain: always there when the wheels turn, loudest off the gas (it goes slack) and over bumps
    jolt = Math.max(jolt * Math.exp(-7 * dt), clamp(Math.abs(d.hv) * 0.9)); const turning = clamp(Math.abs(d.rearSpeed) / 3.5);
    code.chainLoop.rate.setTargetAtTime(clamp(0.35 + Math.abs(d.rearSpeed) / 11, 0.35, 1.7), t, 0.05); code.chainLoop.g.setTargetAtTime(turning * (0.055 + 0.13 * (1 - load01) + 0.3 * jolt) * S.chain, t, 0.03);
  }
  const hiss = (f0, f1, q, vol, secs, type = 'bandpass', at = 0) => { const t = now() + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.4); s.stop(t + secs + 0.02); };
  const tone = (f0, f1, vol, secs, type = 'sine', at = 0) => { const t = now() + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); o.connect(g).connect(out); o.start(t); o.stop(t + secs + 0.02); };
  const ok = () => ac && ac.state === 'running' && !muted, j = () => 0.9 + Math.random() * 0.2;
  const api = {
    load, start, update, tap: null, get recorded() { return !!using(); }, get context() { return ac; }, get levels() { return rec ? Object.fromEntries(['idle', 'full', 'burn'].map((k) => [k, +rec[k].g.value.toFixed(2)]).concat([['rev', rec.rev ? +rec.rev.g.value.toFixed(2) : 0], ['pull', rec.shot ? 1 : 0], ['gravel', +code.gravelLoop.g.value.toFixed(2)], ['mud', +code.mudLoop.g.value.toFixed(2)], ['chain', +code.chainLoop.g.value.toFixed(2)]])) : null; }, toggle() { muted = !muted; return muted; },
    // the cord: plays the start and says how long until the engine fires
    pull() {
      if (!T.sound.recorded || !raw) { if (ok()) { hiss(900, 2600, 1.2, 0.3, 0.3); hiss(500, 1500, 1, 0.22, 0.25, 'bandpass', 0.32); for (let i = 0; i < 4; i++) tone(120, 60, 0.35, 0.07, 'triangle', 0.42 + i * 0.075); } return 0.75; }
      const go = () => { if (!rec) return; fade(rec.shot, 0.05); const o = shot(rec.B.pull, 0.95 * T.sound.engine); o.t = 0; o.g.setTargetAtTime(1.45 * T.sound.engine, now() + CATCH + 0.35, 0.3); rec.shot = o; };      // (it idles quieter than the loop does: brought up to match)
      if (rec) go(); else decoding?.then(go); return CATCH;
    },
    cut() { if (rec) { fade(rec.shot, 0.06); rec.shot = null; } if (ok()) shot(code.cut, 0.8 * T.sound.engine); },
    splash(p) { if (ok()) shot(code.splash, 0.35 + 0.75 * clamp(p / 9), 0.9 + Math.random() * 0.25); },
    land(p) { if (!ok()) return; const v = clamp(p / 7); shot(code.thud, 0.2 + v * 0.95, 1.12 - v * 0.16 + Math.random() * 0.06); if (p > 2) { const c = ac.createBufferSource(), g = ac.createGain(); c.buffer = code.chain; c.playbackRate.value = 1.15; g.gain.setValueAtTime(0.4 * v * T.sound.chain, now() + 0.02); g.gain.exponentialRampToValueAtTime(0.001, now() + 0.32); c.connect(g).connect(out); c.start(now() + 0.02, Math.random()); c.stop(now() + 0.36); } },
    bump(s) { if (!ok()) return; const v = clamp(s / 12); shot(code.thud, 0.15 + v * 0.4, 1.45 + Math.random() * 0.15); },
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
  return api;
}
