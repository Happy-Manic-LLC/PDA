// Go-kart test: the sounds.
// The engine is five recordings when they are there (assets/audio/kart/, copied from ../audio/kart/: PLACEHOLDERS, cut
// from somebody's video, see SOURCES.txt; every one must be replaced before anything is released). An idle loop and a
// full-throttle loop play together; as it revs they crossfade and both speed up, so they meet at the same engine speed.
// Over that go a burnout loop (drifting, spinning the wheels; it has no squeal in it), the pull-start and a rev-up when you floor it from a stop.
// Without the files the engine is made in code instead. Everything else is always made in code: the engine cutting out,
// the chain, gravel and mud off the tyres, splashes, landings, the tyre squeal (hard drifts on concrete and the street only), the turbo's whine, the bang, sputter
// and steam when it overheats, the soda, and a knock for each kind of thing.
const DIR = 'assets/audio/kart/', FILES = { idle: 'kart_engine_idle_loop.wav', full: 'kart_engine_full_loop.wav', burn: 'kart_burnout_loop.wav', pull: 'kart_pull_start.wav', rev: 'kart_rev_up.wav' };
const IDLE_HZ = 22, FULL_HZ = 37;                       // firings a second in the two loops, and so the engine's range
const CATCH = 1.42;                                    // seconds into the pull-start that the engine fires
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function buildSound(T) {
  let dyn = null, motor, hzNow = IDLE_HZ, burning = false, birdAt = 0, scrape, echo = {}; let ac = null, out, engine, squeal, scrub, dirt, whine, noise, muted = false, raw = null, rec = null, decoding = null, code = null, drawn = null;
  const now = () => ac.currentTime;

  // fetch the recordings while the page loads; any missing one means the engine made in code
  async function load() {
    drawn = madeUp();                                    // (drawn now, behind the loading screen, so the first tap does not hitch)
    try {
      const got = await Promise.all(Object.entries(FILES).map(async ([k, f]) => { const r = await fetch(DIR + f); if (!r.ok) throw new Error(f); return [k, await r.arrayBuffer()]; }));
      raw = Object.fromEntries(got);
    } catch { raw = null; }
    return !!raw;
  }

  function start() {
    if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A({ sampleRate: 44100, latencyHint: 0.045 }); } catch { ac = new A(); }           // (the recordings' own rate, so the loops stay seamless; a buffer big enough that a busy laptop does not break the sound up)
    out = ac.createGain(); out.gain.value = 0; const comp = dyn = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.012; comp.release.value = 0.2; comp.knee.value = 12;
    // the engine has its own way out, past the compressor: squeezing something that thumps thirty times a second smears it
    motor = ac.createGain(); motor.gain.value = 0;
    // the last stop: straight through until it gets loud, then rounded off, so a landing in the middle of a burnout never crackles
    const lid = ac.createWaveShaper(), lc = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); lc[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); } lid.curve = lc; lid.oversample = '4x';
    const half = ac.createGain(); half.gain.value = 0.5; out.connect(comp).connect(half).connect(lid).connect(ac.destination); motor.connect(half); api.tap = lid; api.engineTap = motor;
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
    src.connect(drive).connect(body).connect(rasp).connect(lp).connect(eg).connect(motor); src.start(); engine = { src, lp, g: eg, rate: ac.sampleRate / per };
    const loop = (buffer, dest = out) => { const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buffer; src.loop = true; g.gain.value = 0; src.connect(g).connect(dest); src.start(0, Math.random() * buffer.duration); return { src, g: g.gain, rate: src.playbackRate }; };
    const bed = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(out); s.start(0, Math.random()); return { f: fl, g }; };
    scrape = bed('bandpass', 2300, 1.6); scrub = bed('bandpass', 620, 0.8); dirt = bed('bandpass', 520, 0.6);
    { const mk = (taps, fb, cut, v) => { const g = ac.createGain(), back = ac.createGain(), f = ac.createBiquadFilter(); g.gain.value = 0; back.gain.value = fb; f.type = 'lowpass'; f.frequency.value = cut; g.connect(f); for (const [secs, a, pan] of taps) { const dl = ac.createDelay(1.2), q = ac.createGain(); dl.delayTime.value = secs; q.gain.value = a; f.connect(dl); dl.connect(q); if (ac.createStereoPanner) { const s = ac.createStereoPanner(); s.pan.value = pan; q.connect(s).connect(comp); } else q.connect(comp); if (secs === taps[taps.length - 1][0]) dl.connect(back).connect(f); } out.connect(g); return { g, v }; };
      const near = ac.createConvolver(), ir = ac.createBuffer(2, Math.round(ac.sampleRate * 0.7), ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / ac.sampleRate; lp += ((Math.random() * 2 - 1) - lp) * (0.34 * Math.exp(-t * 3) + 0.05); d[i] = t < 0.012 ? 0 : lp * Math.exp(-t * 7.5); } }
      near.buffer = ir; const nIn = ac.createGain(); nIn.gain.value = 0; nIn.connect(near).connect(comp); out.connect(nIn); echo = { woods: { g: nIn, v: 0.55, e: 0.3 }, quarry: { ...mk([[0.27, 0.5, -0.7], [0.43, 0.4, 0.7], [0.66, 0.34, 0]], 0.3, 1700, 0.5), e: 0.22 } };
      for (const e of Object.values(echo)) { const q = ac.createGain(); q.gain.value = e.e; motor.connect(q).connect(e.g); } }
    // the tyre squeal: rubber grabbing and letting go. Two rough tones a hair apart, wandering, through a narrow filter,
    // with a little breath in it. Low for a squeal (about 700 to 950 Hz) and quiet.
    { const f = ac.createBiquadFilter(), g = ac.createGain(), am = ac.createGain(), o = [0, 1].map((i) => { const q = ac.createOscillator(); q.type = 'sawtooth'; const v = ac.createGain(); v.gain.value = i ? 0.35 : 0.5; q.connect(v).connect(am); q.start(); return q; });
      f.type = 'bandpass'; f.Q.value = 3.2; f.frequency.value = 900; g.gain.value = 0; am.connect(f).connect(g).connect(out); squeal = { f, g, am, o, at: 0, to: 0 }; const b = ac.createBufferSource(), bf = ac.createBiquadFilter(), bg = ac.createGain(); b.buffer = noise; b.loop = true; bf.type = 'bandpass'; bf.frequency.value = 850; bf.Q.value = 2.5; bg.gain.value = 0.55; b.connect(bf).connect(bg).connect(f); b.start(); }
    // the turbo: a clean whistle and its overtone, air rushing through it, and a sour edge that only comes near the red
    { const tone = (type) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; g.gain.value = 0; o.connect(g).connect(out); o.start(); return { f: o.frequency, g: g.gain }; }; whine = { a: tone('sine'), b: tone('sine'), c: tone('sawtooth'), air: bed('bandpass', 3000, 5), spool: 0 }; }
    code = Object.fromEntries(Object.entries(drawn || madeUp()).map(([k, d]) => { const b = ac.createBuffer(1, d.length, 44100); b.copyToChannel(d, 0); return [k, b]; })); code.chainLoop = loop(code.chain); code.gravelLoop = loop(code.gravel); code.mudLoop = loop(code.mud); code.crunchLoop = loop(code.crunch); code.brookLoop = loop(code.brook);
    if (raw) decoding = Promise.all(Object.entries(raw).map(async ([k, b]) => [k, await ac.decodeAudioData(b)])).then((l) => {
      const B = Object.fromEntries(l), soft = ac.createBiquadFilter(), tyre = ac.createBiquadFilter(); raw = {};
      soft.type = tyre.type = 'lowpass'; soft.frequency.value = tyre.frequency.value = 9000; soft.connect(motor);
      // the burnout recording has a hump at 2 kHz and nothing above 6 (where its squeal was taken out): flattened, so it does not
      // jump out as a different, tinnier engine every time a slide brings it in
      const dip = ac.createBiquadFilter(), low = ac.createBiquadFilter(); dip.type = 'peaking'; dip.frequency.value = 2100; dip.Q.value = 0.8; dip.gain.value = -9; low.type = 'lowshelf'; low.frequency.value = 180; low.gain.value = 3; tyre.connect(dip).connect(low).connect(motor);
      rec = { B, soft, tyre, idle: loop(B.idle, soft), full: loop(B.full, soft), burn: loop(B.burn, tyre), shot: null, rev: null };
    }).catch(() => { rec = null; raw = null; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume(); });
  }

  // ---------------------------------------------------------------- loops and one-shots drawn sample by sample
  function madeUp() {
    const sr = 44100, R = Math.random;
    const buf = (secs, fn) => { const d = new Float32Array(Math.round(secs * sr)); fn(d, d.length); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= 0.9 / m; return d; };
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
      // dry leaves and twigs: thousands of papery ticks, with a twig cracking every so often
      crunch: buf(2.6, (d, n) => { for (let k = 0; k < 1500; k++) { const v = 0.08 + R() ** 3 * 0.8, tau = 0.0006 + R() * 0.0022; let lp = 0; put(d, (R() * n) | 0, tau * 7, (t) => { const w = R() * 2 - 1; lp += (w - lp) * 0.45; return v * (w - lp * 0.7) * Math.exp(-t / tau); }); } for (let k = 0; k < 13; k++) { const f = 700 + R() * 900, r = ring([f, f * 2.3], 0.006); put(d, (R() * n) | 0, 0.05, (t) => 0.75 * (r(t) + (R() - 0.5) * 2 * Math.exp(-t / 0.002))); } }),
      // the creek: bubbles over a soft rush
      brook: buf(3.2, (d, n) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { a += ((R() * 2 - 1) - a) * 0.12; b += (a - b) * 0.02; d[i] = (a - b) * 0.55 * Math.min(1, i / 2000, (n - i) / 2000); } for (let k = 0; k < 210; k++) { const f = 350 + R() * 1100, v = 0.05 + R() * 0.16, up = 1 + R() * 5; put(d, (R() * n) | 0, 0.06, (t) => v * Math.sin(6.2832 * f * (1 + up * t) * t) * Math.sin(Math.PI * Math.min(1, t / 0.06)) * Math.exp(-t * 30)); } }),
      // an empty steel can hit hard: a hollow boom with a rattle in it
      bin: buf(1.1, (d) => { put(d, 0, 0.03, (t) => (R() * 2 - 1) * Math.exp(-t * 130)); const a = ring([178, 291, 433, 688, 1010, 1520], 0.17); put(d, 0, 1.1, (t) => a(t) * 0.5); const b = ring([96, 143], 0.1); put(d, 0, 0.5, (t) => b(t) * 0.7); for (let k = 0; k < 6; k++) { const q = ring([700 + R() * 600, 1900], 0.012); put(d, ((0.08 + R() * 0.5) * sr) | 0, 0.08, (t) => q(t) * 0.16); } }),
      // the lid spinning down on its rim: faster and faster, quieter and quieter
      lid: buf(1.9, (d) => { let at = 0, gap = 0.15; for (let k = 0; k < 34 && at < 1.7; k++) { const v = Math.max(0.05, 1 - at / 1.75), q = ring([842, 1377, 2290, 3480], 0.03 + 0.05 * v); put(d, (at * sr) | 0, 0.16, (t) => q(t) * v * 0.6); at += gap; gap = Math.max(0.022, gap * 0.9); } }),
      // paper and plastic bags thrown about
      paper: buf(1.2, (d) => { for (let k = 0; k < 420; k++) { const at = R() ** 1.4 * 1.1, tau = 0.0008 + R() * 0.003, v = (0.15 + R() ** 2 * 0.8) * (1.2 - at); let lp = 0; put(d, (at * sr) | 0, tau * 7, (t) => { const w = R() * 2 - 1; lp += (w - lp) * 0.35; return v * (w - lp) * Math.exp(-t / tau); }); } }),
      // rocks knocking together and tumbling
      clatter: buf(1.1, (d) => { let at = 0; for (let k = 0; k < 13; k++) { const f = 480 + R() * 900, v = (0.5 + R() * 0.5) * (1 - k / 15), r = ring([f, f * 1.83, f * 2.9], 0.009 + R() * 0.008); put(d, (at * sr) | 0, 0.09, (t) => v * (r(t) + (R() - 0.5) * Math.exp(-t / 0.003))); at += 0.02 + R() * 0.12; } }),
      // the gate going down: the crash, chain-link shivering, posts ringing, the sign wobbling away
      gate: buf(2.4, (d) => { put(d, 0, 0.09, (t) => (R() * 2 - 1) * Math.exp(-t * 55) * 1.2); const r = ring([196, 331, 512, 797, 1243, 1890], 0.4); put(d, 0, 1.8, (t) => r(t) * 0.3); for (let k = 0; k < 150; k++) { const at = R() ** 2 * 1.3, f = 2300 + R() * 4200, q = ring([f, f * 1.37], 0.012 + R() * 0.02); put(d, (at * sr) | 0, 0.12, (t) => q(t) * 0.13 * (1.4 - at)); } const w = ring([430, 1010], 0.45); put(d, (0.25 * sr) | 0, 1.9, (t) => w(t) * 0.14 * (1 + 0.8 * Math.sin(t * 44))); let ph = 0; put(d, 0, 0.3, (t) => { ph += 6.2832 * (50 + 70 * Math.exp(-t * 20)) / sr; return Math.sin(ph) * Math.exp(-t * 13); }); }),
      // something huge and hollow: the dump truck, the conveyor
      clang: buf(2.6, (d) => { put(d, 0, 0.05, (t) => (R() * 2 - 1) * Math.exp(-t * 90)); const a = ring([87, 143, 219, 364, 587, 911, 1404], 0.6); put(d, 0, 2.6, (t) => a(t) * 0.42 * Math.min(1, t * 900)); const b = ring([1730, 2570], 0.11); put(d, 0, 0.6, (t) => b(t) * 0.2); }),
      // a sapling going: a crack, splinters, then the leaves coming down
      crack: buf(0.9, (d) => { for (const [at, v] of [[0, 1], [0.022, 0.6], [0.05, 0.8], [0.09, 0.35]]) { const r = ring([520 + R() * 200, 1350, 2700], 0.007); put(d, (at * sr) | 0, 0.07, (t) => v * (r(t) * 0.6 + (R() * 2 - 1) * Math.exp(-t * 260))); } let lp = 0; put(d, (0.12 * sr) | 0, 0.75, (t, q) => { const w = R() * 2 - 1; lp += (w - lp) * 0.4; return (w - lp) * 0.2 * Math.sin(Math.PI * q) * (0.6 + 0.4 * Math.sin(t * 90)); }); }),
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
      // it blows: a crack, a boom, the housing ringing, bits of it landing
      bang: buf(1.3, (d) => {
        put(d, 0, 0.12, (t) => (R() * 2 - 1) * Math.exp(-t * 48) * 1.6); let ph = 0; put(d, 0, 0.5, (t) => { ph += 6.2832 * (34 + 110 * Math.exp(-t * 20)) / sr; return Math.sin(ph) * Math.exp(-t * 8) * 1.3; });
        let lp = 0; put(d, 0, 0.55, (t) => { lp += ((R() * 2 - 1) - lp) * 0.16; return lp * Math.exp(-t * 9) * 2.2; }); const r = ring([318, 507, 823, 1390, 2210], 0.13); put(d, 0, 0.7, (t) => r(t) * 0.22);
        for (let k = 0; k < 7; k++) { const q = ring([900 + R() * 1500, 2600 + R() * 1500], 0.018); put(d, ((0.25 + R() * 0.8) * sr) | 0, 0.12, (t) => q(t) * (0.05 + R() * 0.02)); }
      }),
      // and sputters out: coughs that come in ragged bunches, slower and weaker, a backfire, then a long wheeze
      sputter: buf(2.6, (d) => {
        for (const [at, v, f] of [[0, 0.9, 92], [0.055, 0.6, 88], [0.13, 0.95, 90], [0.17, 0.4, 84], [0.29, 0.85, 80], [0.34, 0.7, 84], [0.5, 0.75, 74], [0.56, 0.35, 78], [0.78, 0.7, 68], [0.86, 0.45, 70], [1.13, 0.6, 60], [1.52, 0.42, 52]]) { let lp = 0; put(d, (at * sr) | 0, 0.17, (t) => { lp += ((R() * 2 - 1) - lp) * 0.2; return v * (Math.sin(6.2832 * f * t + 2 * Math.exp(-t * 50)) * Math.exp(-t * 24) + lp * Math.exp(-t * 26) * 1.2); }); }
        put(d, (0.93 * sr) | 0, 0.1, (t) => (R() * 2 - 1) * Math.exp(-t * 60) * 0.9);
        let a = 0, b = 0; put(d, (1.2 * sr) | 0, 1.1, (t, q) => { a += ((R() * 2 - 1) - a) * 0.16; b += (a - b) * 0.03; return (a - b) * Math.sin(Math.PI * Math.sqrt(q)) * (0.35 + 0.12 * Math.sin(t * 60)); });
      }),
      // steam out of a hot engine
      steam: buf(3, (d) => { let a = 0; put(d, 0, 3, (t, q) => { const w = R() * 2 - 1; a += (w - a) * 0.35; return (w - a) * Math.min(1, t * 30) * (Math.exp(-t * 1.5) * 0.8 + 0.12 * (1 - q)); }); }),
      // soda on hot metal: two glugs, a rush of fizz, and hundreds of bubbles bursting
      fizz: buf(1.9, (d) => {
        for (const at of [0.02, 0.16, 0.3]) { let ph = 0; put(d, (at * sr) | 0, 0.1, (t) => { ph += 6.2832 * (210 + 900 * t) / sr; return Math.sin(ph) * Math.exp(-t * 26) * 0.6; }); }
        let a = 0; put(d, (0.08 * sr) | 0, 1.7, (t, q) => { const w = R() * 2 - 1; a += (w - a) * 0.5; return (w - a) * Math.min(1, t * 14) * (1 - q) ** 1.7 * 0.55; });
        for (let k = 0; k < 420; k++) { const f = 2600 + R() * 5200, v = 0.08 + R() * 0.3; put(d, ((0.1 + R() * R() * 1.65) * sr) | 0, 0.005, (t) => v * Math.sin(6.2832 * f * t) * Math.exp(-t * 900)); }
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
  let burnt = 0, wasGas = 0, wasOn = false, load01 = 0, jolt = 0, tail = 0, boost = 0;
  const using = () => rec && T.sound.recorded;
  const set = (p, v, t, k) => { const w = p._v; if (w !== undefined && Math.abs(v - w) <= Math.max(2e-4, Math.abs(w) * 0.004)) return; p._v = v; p.setTargetAtTime(v, t, k); };
  function update(d, dt, on, tb = null, env = null) {
    if (!ac) return; const t = now(), k = 0.03, S = T.sound, E = S.engine;
    set(out.gain, muted ? 0 : S.volume, t, 0.05); set(motor.gain, muted ? 0 : S.volume * 0.86, t, 0.05);
    load01 += (d.gas - load01) * clamp(dt * 9);
    // one engine speed for everything, in firings a second: 22 at idle, 37 flat out (a touch over with the wheels in the air)
    // and up to a quarter higher again, and louder, on the turbo
    boost += ((tb && on ? tb.boost : 0) - boost) * clamp(dt * 10);
    const hzTo = (IDLE_HZ + (FULL_HZ - IDLE_HZ) * clamp(d.revs, 0, 1.12)) * (1 + 0.24 * boost); hzNow += (hzTo - hzNow) * clamp(dt * 11);           // (eased, so bumps do not make it warble)
    const hz = hzNow, loud = 1 + 0.42 * boost, slip = d.air ? 0 : Math.abs(d.vl);
    // drifting, or spinning the wheels
    const sideways = !d.air && d.speed > 3 ? sstep(0.2, 0.5, Math.abs(d.beta)) * (d.berm > 0.25 ? 0 : 1) : 0, spin = !d.air && d.gas > 0.5 && !d.hand ? clamp((d.rearSpeed - d.vf - 2) / 4) : 0;
    // one engine at a time: two or three recordings of it on top of each other turn to mush, so each change is a quick,
    // full swap (a slide has to mean it to bring the burnout loop in, and be nearly over to let it go)
    const wantBurn = on ? Math.max(sideways, spin) : 0; if (wantBurn > 0.6) burning = true; else if (wantBurn < 0.22) burning = false; burnt += ((burning && on ? 1 : 0) - burnt) * clamp(dt * (burning ? 11 : 7));
    const loose = d.rearSurf !== 3 && d.rearSurf !== 4 && d.rearSurf !== 10;
    const live = on && using();
    if (rec) {
      // flooring it from a stop: the recorded rev-up, its speed steered so it climbs with the kart
      if (live && d.gas > 0.9 && (wasGas < 0.5 || !wasOn) && d.speed < 1.2) { fade(rec.rev, 0.08); const o = { src: ac.createBufferSource(), pos: 0.45 }; const g = ac.createGain(); o.src.buffer = rec.B.rev; g.gain.value = 0; o.src.connect(g).connect(rec.soft); o.src.start(0, o.pos); o.g = g.gain; o.rate = o.src.playbackRate; rec.rev = o; tail = 0; }
      let rv = 0;
      if (rec.rev) {
        const o = rec.rev, there = 17.5 + (35 - 17.5) * clamp((o.pos - 0.6) / 2.1), r = clamp(hz / there, 0.85, 1.75); o.pos += r * dt; set(o.rate, r, t, 0.05);
        if (!live || d.gas < 0.5 || o.pos > 2.75) { fade(o, 0.3); rec.rev = null; } else { rv = 1; set(o.g, 0.78 * E * loud, t, 0.025); }
      }
      tail += (rv - tail) * clamp(dt * (rv > tail ? 18 : 7));
      // the pull-start's own idling carries on until you touch the gas or it runs out, then the loops take over
      let pulling = 0; if (rec.shot) { rec.shot.t += dt; const over = rec.shot.t > 3.35 || (rec.shot.t > CATCH && (d.gas > 0.05 || d.speed > 1)) || (!on && rec.shot.t > CATCH + 0.3); if (over) { fade(rec.shot, 0.25); rec.shot = null; } else pulling = 1; }
      // the two loops: an even-power crossfade, a bit less of the full one when you are off the gas
      const swap = burnt * clamp(S.burnout), x = sstep(0.3, 0.52, d.revs), room = live && !pulling ? (1 - tail) * Math.cos(swap * Math.PI / 2) : 0, v = (0.7 + 0.08 * d.revs + 0.16 * load01) * E * room * loud;
      set(rec.idle.rate, hz / IDLE_HZ, t, k); set(rec.full.rate, hz / FULL_HZ, t, k);
      const q = live ? 0.04 : 0.02; set(rec.idle.g, Math.cos(x * Math.PI / 2) * v, t, q); set(rec.full.g, Math.sin(x * Math.PI / 2) * v, t, q);
      set(rec.soft.frequency, 5200 + load01 * 5000, t, 0.12);           // (the top end is where a YouTube recording sounds worst)
      set(rec.burn.rate, clamp(hz / FULL_HZ, 0.72, 1.3), t, k); set(rec.burn.g, live ? Math.sin(swap * Math.PI / 2) * (loose ? 0.72 : 0.82) * (1 - tail) * Math.max(1, S.burnout) * loud : 0, t, 0.03);
      set(rec.tyre.frequency, loose ? 5500 : 9500, t, 0.08);
    }
    wasGas = d.gas; wasOn = on;
    // the engine made in code (no recordings, or switched off in the panel)
    const made = on && !using(), hz2 = (26 + 118 * Math.pow(d.revs, 1.05) + Math.sin(t * 13) * 0.8) * (1 + 0.24 * boost);
    set(engine.src.playbackRate, hz2 / engine.rate, t, k); set(engine.lp.frequency, 700 + d.revs * 2600 + d.gas * 900, t, k);
    set(engine.g.gain, made ? (0.15 + d.revs * 0.1 + d.gas * 0.1) * E * loud : 0, t, k);
    // tyres on something hard: a dull scrub whenever they slip or lock, and the squeal only in a hard drift
    const hard = !d.air && !loose, sc = hard ? clamp((slip + (d.hand && d.speed > 2 ? 3 : 0) + (d.braking > 0.5 && d.speed > 8 ? 2 : 0) - 1.5) / 5) : 0;
    set(scrub.g.gain, sc * 0.2, t, 0.04); set(scrub.f.frequency, 480 + d.speed * 18, t, 0.05);
    const sq = hard && d.rearSurf !== 10 && d.speed > 4.5 ? sstep(0.34, 0.62, Math.abs(d.beta)) * clamp(slip / 5) : 0;
    if (t > squeal.at) { squeal.at = t + 0.05 + Math.random() * 0.09; squeal.to = Math.random() * 2 - 1; set(squeal.am.gain, 0.7 + Math.random() * 0.3, t, 0.02); }
    const sf = 690 + clamp(d.speed / 16) * 190 + squeal.to * 26; set(squeal.o[0].frequency, sf, t, 0.03); set(squeal.o[1].frequency, sf * 1.017 + 5, t, 0.03); set(squeal.f.frequency, sf * 1.15, t, 0.03);
    set(squeal.g.gain, sq * 0.2 * S.squeal, t, sq ? 0.07 : 0.05);
    // the turbo spools up and down behind the button, climbs as it heats, and turns shrill in the red
    const W = whine, heat = tb ? tb.heat : 0, near = tb && on ? tb.near : 0; W.spool += (boost - W.spool) * clamp(dt * (boost > W.spool ? 3.2 : 1.7));
    const wf = 900 + 1700 * W.spool + 1500 * heat * W.spool + near * 500 * W.spool + Math.sin(t * 38) * 45 * near, wg = W.spool * W.spool * S.turbo;
    set(W.a.f, wf, t, 0.03); set(W.a.g, wg * (0.05 + 0.04 * heat), t, 0.04); set(W.b.f, wf * 1.5, t, 0.03); set(W.b.g, wg * (0.012 + 0.03 * heat), t, 0.04);
    set(W.c.f, wf * 1.007, t, 0.02); set(W.c.g, wg * near * 0.034, t, 0.04); set(W.air.f.frequency, wf * 1.2, t, 0.04); set(W.air.g.gain, wg * 0.16, t, 0.05);
    // rolling over the ground, stones off the tyres, mud off the tyres
    const G = S.spray, rs = d.rearSurf, wet = rs === 2 || rs === 5, fling = d.air ? 0 : clamp(d.slide / 7), go = clamp(d.speed / 11);
    set(dirt.g.gain, d.air ? 0 : hard ? go * 0.05 : (go * 0.13 + fling * 0.07) * G, t, 0.05); set(dirt.f.frequency, wet || rs === 8 ? 300 : rs === 0 || rs === 7 ? 900 : 520, t, 0.08);
    const grit = d.air ? 0 : d.berm > 0.3 ? 0.2 + d.berm * go * 0.75 : rs === 9 ? go * 0.55 + fling * 0.8 : rs === 1 ? go * 0.16 + fling * 0.62 : rs === 6 || rs === 11 ? go * 0.1 + fling * 0.42 : rs === 0 ? fling * 0.13 : 0;
    set(code.gravelLoop.g, grit * G, t, 0.05); set(code.gravelLoop.rate, (rs === 9 ? 0.62 : 0.8) + go * 0.4, t, 0.08);
    // leaves and twigs under the wheels, water over them, branches along the frame
    const Na = S.nature, area = env?.area || 'yard'; set(code.crunchLoop.g, !d.air && rs === 7 && d.speed > 0.4 ? (0.15 + go * 0.6 + fling * 0.25) * Na : 0, t, 0.05); set(code.crunchLoop.rate, 0.6 + go * 0.75, t, 0.08);
    const inCreek = !d.air && rs === 8 ? 0.25 + go * 0.9 : 0; set(code.brookLoop.g, (inCreek + 0.17 * clamp(1 - (env?.creek ?? 99) / 22) ** 2) * Na, t, 0.1); set(code.brookLoop.rate, 1 + (inCreek ? go * 0.35 : 0), t, 0.1);
    set(scrape.g.gain, (env?.brush || 0) * 0.3 * Na, t, 0.04); set(scrape.f.frequency, 2100 + d.speed * 90 + Math.sin(t * 23) * 500, t, 0.04);
    // the place answers back: a close, dull slap among the trees; a long clear echo off the quarry's walls
    for (const [k, e] of Object.entries(echo)) set(e.g.gain, (area === k ? 1 : 0) * S.echo * e.v, t, 0.5);
    // birds, every so often, when you are not drowning them out
    if (t > birdAt) { const rate = area === 'woods' ? 1 : area === 'yard' ? 0.35 : 0.12; birdAt = t + (0.7 + Math.random() * 3.2) / rate; if (birdAt - t < 9 || Math.random() < 0.5) bird((area === 'woods' ? 0.085 : 0.045) * Na * (1 - 0.35 * d.revs)); }
    set(code.mudLoop.g, !d.air && wet && d.speed + d.slide > 0.8 ? (0.16 + go * 0.34 + fling * 0.3) * G : 0, t, 0.05); set(code.mudLoop.rate, 0.75 + go * 0.55, t, 0.08);
    // the chain: always there when the wheels turn, loudest off the gas (it goes slack) and over bumps
    jolt = Math.max(jolt * Math.exp(-7 * dt), clamp(Math.abs(d.hv) * 0.9)); const turning = clamp(Math.abs(d.rearSpeed) / 3.5);
    set(code.chainLoop.rate, clamp(0.35 + Math.abs(d.rearSpeed) / 11, 0.35, 1.7), t, 0.05); set(code.chainLoop.g, turning * (0.055 + 0.13 * (1 - load01) + 0.3 * jolt) * S.chain, t, 0.03);
  }
  const hiss = (f0, f1, q, vol, secs, type = 'bandpass', at = 0) => { const t = now() + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.4); s.stop(t + secs + 0.02); };
  const tone = (f0, f1, vol, secs, type = 'sine', at = 0) => { const t = now() + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); o.connect(g).connect(out); o.start(t); o.stop(t + secs + 0.02); };
  // four little songs, from somewhere off to one side
  function bird(v) {
    if (!ok() || v < 0.005) return; const t0 = now() + 0.05, pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (pan.pan) pan.pan.value = Math.random() * 1.8 - 0.9; pan.connect(out); v *= 0.4 + Math.random() * 0.8; const p = 0.85 + Math.random() * 0.3;
    const note = (at, f0, f1, secs, a = 1) => { const o = ac.createOscillator(), g = ac.createGain(), t = t0 + at; o.frequency.setValueAtTime(f0 * p, t); o.frequency.exponentialRampToValueAtTime(f1 * p, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * a, t + secs * 0.25); g.gain.exponentialRampToValueAtTime(0.0004, t + secs); o.connect(g).connect(pan); o.start(t); o.stop(t + secs + 0.02); };
    const k = Math.random() * 4 | 0; if (k === 0) for (let i = 0; i < 3 + Math.random() * 4; i++) note(i * 0.13, 4300, 3300, 0.08); else if (k === 1) { note(0, 3700, 3500, 0.32); note(0.42, 2950, 2850, 0.42); } else if (k === 2) for (let i = 0; i < 9; i++) note(i * 0.055, i % 2 ? 5200 : 4600, i % 2 ? 4700 : 5100, 0.045, 0.7); else { note(0, 2400, 3300, 0.16); note(0.2, 3300, 2500, 0.2); note(0.48, 2700, 3900, 0.12); }
    if (Math.random() < 0.35) setTimeout(() => { try { pan.disconnect(); } catch { /* gone */ } }, 3000);
  }
  const lidAt = (at, v) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = code.lid; s.playbackRate.value = 0.92 + Math.random() * 0.2; g.gain.value = v; s.connect(g).connect(out); s.start(now() + at); };
  const clink = (at, v) => { const f = 2300 + Math.random() * 1700; tone(f, f * 0.99, v, 0.16, 'sine', at); tone(f * 2.71, f * 2.68, v * 0.5, 0.09, 'sine', at); };
  const ok = () => ac && ac.state === 'running' && !muted, j = () => 0.9 + Math.random() * 0.2;
  // the main game's recordings used on the run's screens
  const CLIPS = { glug: ['glug_01.wav'], burp: ['burp_01.mp3', 'burp_03.mp3', 'burp_05.mp3', 'burp_07.mp3'], pop: ['pop_01.wav', 'pop_02.wav', 'pop_03.wav'], door: ['door_01.mp3'], flush: ['flush_01.mp3', 'flush_02.mp3'], pee: ['pee_01.mp3'], run: ['run_01.mp3'] }, clips = {};
  const api = {
    load, start, update, tap: null, get recorded() { return !!using(); }, get noise() { return noise; }, get muted() { return muted; }, engineTap: null, get context() { return ac; }, get reduction() { return dyn ? dyn.reduction : 0; }, get levels() { return rec ? Object.fromEntries(['idle', 'full', 'burn'].map((k) => [k, +rec[k].g.value.toFixed(2)]).concat([['rev', rec.rev ? +rec.rev.g.value.toFixed(2) : 0], ['pull', rec.shot ? 1 : 0], ['gravel', +code.gravelLoop.g.value.toFixed(2)], ['mud', +code.mudLoop.g.value.toFixed(2)], ['chain', +code.chainLoop.g.value.toFixed(2)], ['squeal', +squeal.g.gain.value.toFixed(3)], ['whine', +whine.a.g.value.toFixed(3)], ['whineHz', Math.round(whine.a.f.value)], ['shrill', +whine.c.g.value.toFixed(3)], ['crunch', +code.crunchLoop.g.value.toFixed(2)], ['brook', +code.brookLoop.g.value.toFixed(2)], ['scrape', +scrape.g.gain.value.toFixed(2)], ['echoWoods', +echo.woods.g.gain.value.toFixed(2)], ['echoQuarry', +echo.quarry.g.gain.value.toFixed(2)]])) : null; }, toggle() { muted = !muted; return muted; },
    // the cord: plays the start and says how long until the engine fires
    pull() {
      if (!T.sound.recorded || !raw) { if (ok()) { hiss(900, 2600, 1.2, 0.3, 0.3); hiss(500, 1500, 1, 0.22, 0.25, 'bandpass', 0.32); for (let i = 0; i < 4; i++) tone(120, 60, 0.35, 0.07, 'triangle', 0.42 + i * 0.075); } return 0.75; }
      const go = () => { if (!rec) return; fade(rec.shot, 0.05); const o = shot(rec.B.pull, 0.95 * T.sound.engine, 1, motor); o.t = 0; o.g.setTargetAtTime(1.45 * T.sound.engine, now() + CATCH + 0.35, 0.3); rec.shot = o; };      // (it idles quieter than the loop does: brought up to match)
      if (rec) go(); else decoding?.then(go); return CATCH;
    },
    cut() { if (rec) { fade(rec.shot, 0.06); rec.shot = null; } if (ok()) shot(code.cut, 0.8 * T.sound.engine, 1, motor); },
    // the shove out of a berm: a rush of air and dirt
    burst(k) { if (!ok()) return; hiss(500, 1900, 0.8, 0.4 * k, 0.4); hiss(260, 120, 0.7, 0.5 * k, 0.28, 'lowpass'); },
    // a mailbox going: the tin box popping open, then a great flutter of paper coming down
    mail(v) { if (!ok()) return; shot(code.bin, 0.3 + 0.3 * v, 1.75 + Math.random() * 0.2); tone(230, 120, 0.4 * v, 0.1, 'triangle'); shot(code.paper, 0.55 + 0.35 * v, 1.15); for (let i = 0; i < 9; i++) hiss(2600 + Math.random() * 1500, 1500, 0.8, (0.13 - i * 0.011) * (0.6 + 0.4 * v), 0.07 + Math.random() * 0.05, 'bandpass', 0.18 + i * 0.13 + Math.random() * 0.08); },
    // ---- the run. Real sounds from the main game (assets/audio), fetched once the page has its sound
    clip(name, vol = 1, rate = 1, max = 0) { if (!ok()) return; const f = CLIPS[name]; if (!f) return; const file = f[(Math.random() * f.length) | 0]; (clips[file] ||= fetch(`assets/audio/${file}`).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b))).then((b) => { const s = shot(b, vol, rate); if (max) { s.g.setValueAtTime(vol, now() + max * 0.7); s.g.linearRampToValueAtTime(0, now() + max); s.src.stop(now() + max + 0.05); } }).catch(() => { delete clips[file]; }); },
    chug(n) { for (let i = 0; i < n; i++) { setTimeout(() => api.clip('pop', 0.6), 40 + i * 620); setTimeout(() => api.clip('glug', 0.8, 1.25, 0.6), 110 + i * 620); } setTimeout(() => api.clip('burp', 0.9), 120 + n * 620); for (const q of ['door', 'flush', 'pee', 'run']) api.fetchClip(q); },
    fetchClip(name) { if (ac) for (const file of CLIPS[name]) clips[file] ||= fetch(`assets/audio/${file}`).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).catch(() => { delete clips[file]; }); },
    // a cap: a pop and a ding, a step higher for each one in the string
    cap(gold, n) { if (!ok()) return; const up = Math.pow(2, Math.min(14, n) / 12); hiss(1900, 700, 1.2, 0.34, 0.05); tone(520, 210, 0.4, 0.07, 'triangle'); if (!gold) { tone(1318 * up, 1318 * up, 0.17, 0.3, 'sine', 0.045); tone(2637 * up, 2637 * up, 0.07, 0.22, 'sine', 0.045); return; } [1047, 1319, 1568, 2093, 2637].forEach((f, i) => { tone(f, f, 0.2, 0.55, 'triangle', 0.05 + i * 0.085); tone(f * 2, f * 2, 0.07, 0.5, 'sine', 0.05 + i * 0.085); }); },
    stepUp(m) { if (!ok()) return; const f = 392 * Math.pow(2, Math.min(12, m * 1.4) / 12); tone(f, f * 1.5, 0.16, 0.12, 'square'); tone(f * 2, f * 3, 0.08, 0.14, 'triangle', 0.05); },
    // the end of a combo: money in the bank, or the air going out of it
    bank(why, big = 0) { if (!ok()) return; if (why === 'crash') { tone(220, 70, 0.45, 0.32, 'sawtooth'); hiss(900, 200, 0.7, 0.4, 0.3, 'lowpass'); return; } if (why === 'stall') { tone(330, 82, 0.3, 0.6, 'triangle'); tone(311, 78, 0.2, 0.6, 'sawtooth', 0.04); return; } if (why === 'stop') { tone(392, 330, 0.22, 0.16, 'triangle'); tone(294, 262, 0.22, 0.24, 'triangle', 0.13); return; } for (let i = 0; i < 3 + big * 4; i++) tone(1568 + i * 190, 1568 + i * 190, 0.13, 0.12, 'sine', i * 0.045); hiss(5200, 7200, 1.6, 0.1, 0.12); },
    stamp() { if (!ok()) return; tone(130, 52, 0.95, 0.14); hiss(1300, 320, 0.8, 0.55, 0.09, 'lowpass'); tone(880, 880, 0.12, 0.35, 'triangle', 0.09); tone(1175, 1175, 0.12, 0.45, 'triangle', 0.17); }, allDone() { if (!ok()) return; [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.2, 0.24, 'square', 0.28 + i * 0.1)); },
    urgent() { if (!ok()) return; for (let i = 0; i < 3; i++) { tone(740, 740, 0.24, 0.1, 'square', i * 0.2); tone(554, 554, 0.24, 0.1, 'square', i * 0.2 + 0.1); } }, click() { if (ok()) tone(700, 520, 0.12, 0.04, 'triangle'); }, tick(k) { if (ok()) tone(900 + 700 * k, 900 + 700 * k, 0.06, 0.025, 'square'); }, total(good) { if (!ok()) return; (good ? [523, 659, 784, 1047] : [392, 370, 349, 262]).forEach((f, i) => tone(f, f, 0.2, good ? 0.4 : 0.3, 'triangle', 0.75 + i * (good ? 0.07 : 0.16))); },
    flip() { if (ok()) { hiss(2200, 4200, 0.9, 0.16, 0.16); tone(1700, 2300, 0.05, 0.1, 'sine'); } }, land1() { if (ok()) { tone(2350, 2290, 0.1, 0.12, 'triangle'); hiss(3800, 2600, 1.4, 0.14, 0.05); } }, drip() { if (ok()) tone(900 + Math.random() * 500, 1700 + Math.random() * 500, 0.12, 0.05, 'sine'); },
    // a trash can going: the hollow bang, the lid off on its rim, paper, bottles
    bin(v) { if (!ok()) return; shot(code.bin, 0.55 + 0.6 * v, 0.95 + Math.random() * 0.12); shot(code.paper, 0.35 + 0.3 * v, 0.9 + Math.random() * 0.25); lidAt(0.32 + Math.random() * 0.2, 0.35 + 0.3 * v); for (let i = 0; i < 3 + v * 4; i++) clink(0.12 + Math.random() * 0.9, 0.12 + 0.12 * v); },
    snap(v) { if (ok()) shot(code.crack, 0.9 * v * T.sound.nature, 0.9 + Math.random() * 0.25); }, rustle(v) { if (!ok()) return; v *= T.sound.nature; hiss(2600, 4200, 0.5, 0.36 * v, 0.24); hiss(5200, 2800, 0.6, 0.2 * v, 0.32, 'bandpass', 0.06); },
    stones(v) { if (ok()) shot(code.clatter, 0.55 * v * T.sound.spray, 0.75 + Math.random() * 0.5); }, smash() { if (ok()) shot(code.gate, 1.1); },
    // letting go of the turbo dumps its air: a quick fluttering sneeze
    release(b) { if (!ok() || b < 0.3) return; const v = b * T.sound.turbo; for (let i = 0; i < 5; i++) hiss(3400 - i * 380, 1500 - i * 130, 1.1, 0.2 * v * (1 - i * 0.15), 0.055, 'bandpass', i * 0.047); hiss(2600, 700, 0.7, 0.12 * v, 0.3, 'bandpass', 0.02); },
    blow() { if (rec) { fade(rec.shot, 0.05); rec.shot = null; } if (!ok()) return; shot(code.bang, 1.15); const E = 0.3 + 0.7 * T.sound.engine, s = shot(code.sputter, 0); s.g.setValueAtTime(0, now()); s.g.setTargetAtTime(1.15 * E, now() + 0.1, 0.03); shot(code.steam, 0.5); },
    soda(heat) { if (!ok()) return; shot(code.fizz, 0.6); if (heat > 0.15) shot(code.steam, 0.12 + 0.4 * heat, 1.15); },
    splash(p) { if (ok()) shot(code.splash, 0.35 + 0.75 * clamp(p / 9), 0.9 + Math.random() * 0.25); },
    land(p) { if (!ok()) return; const v = clamp(p / 7); shot(code.thud, 0.2 + v * 0.95, 1.12 - v * 0.16 + Math.random() * 0.06); if (p > 2) { const c = ac.createBufferSource(), g = ac.createGain(); c.buffer = code.chain; c.playbackRate.value = 1.15; g.gain.setValueAtTime(0.4 * v * T.sound.chain, now() + 0.02); g.gain.exponentialRampToValueAtTime(0.001, now() + 0.32); c.connect(g).connect(out); c.start(now() + 0.02, Math.random()); c.stop(now() + 0.36); } },
    bump(s) { if (!ok()) return; const v = clamp(s / 12); shot(code.thud, 0.15 + v * 0.4, 1.45 + Math.random() * 0.15); },
    knock(kind, v) {
      if (!ok()) return; v = Math.min(1, v);
      if (kind === 'lid') { lidAt(0, 0.28 * v); return; }
      if (kind === 'glass') { clink(0, 0.2 * v); return; }
      if (kind === 'paper') { hiss(3200, 1900, 0.6, 0.16 * v, 0.09); return; }
      if (kind === 'tin') { const f = 1150 * j(); tone(f, f * 0.96, 0.13 * v, 0.07, 'triangle'); hiss(3600, 2200, 1.4, 0.13 * v, 0.05); return; }
      if (kind === 'machine') { shot(code.clang, 0.35 + 0.75 * v, 0.92 + Math.random() * 0.16); return; }
      if (kind === 'stone' || kind === 'rock') { shot(code.clatter, (kind === 'rock' ? 0.75 : 0.45) * v, (kind === 'rock' ? 0.6 : 1) + Math.random() * 0.3); if (kind === 'rock') tone(130, 60, 0.7 * v, 0.12); return; }
      if (kind === 'gate' || kind === 'chain') { shot(code.gate, 0.34 * v, 1.25 + Math.random() * 0.2); return; }
      if (kind === 'tree') { tone(120, 58, 0.9 * v, 0.14); hiss(700, 260, 0.9, 0.5 * v, 0.1); hiss(3600, 2200, 0.5, 0.2 * v, 0.5, 'bandpass', 0.1); return; }
      if (kind === 'can' || kind === 'metal' || kind === 'sign') { for (const f of [412, 633, 1011, 1487, 2130]) tone(f * j(), f * 0.985, 0.13 * v, 0.42, 'triangle'); hiss(2400, 1300, 0.7, 0.4 * v, 0.12); tone(140, 80, 0.4 * v, 0.1); }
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
