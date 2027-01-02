// Go-kart test: the sounds.
// Recordings do the engines (three loops each, idling, half open and flat out, faded into one another by how hard it is
// working), the tyres, fences, trees, trash cans, the garage door, the stadium's crowd and the animals. The player they all go
// through, and the engine every vehicle shares, are in sfx.js; assets/audio/kart/SOURCES.txt says where the files are from.
// Nothing squeezes the engine: no compressor, no echo. It goes straight to the speakers. (I MUST MONSTER TRUCK! has a limiter at the very end, for the loudest moments only: guard.)
// Anything whose file is not in yet, or missing, is made in code instead. Always made in code: the chain, gravel and mud off
// the tyres, landings, the turbo's whine, the bang, sputter and steam when it overheats, the soda, and a knock for each
// kind of thing that has no recording.
import { buildTruckSound } from './trucksound.js';
import { buildTankSound } from './tanksound.js';
import { buildSfx, LIST, BANK, dial as set } from './sfx.js';
import { buildHorn, buildBangs, buildCornSound } from './noises.js';

// real recordings for the hits, the water and the animals, cut by tools/kart-sfx.mjs. One is picked at random each time, never
// the same one twice running. A name with no file, or the panel's "Use the real crashes and animals" off = the ones made in code.
const REAL = {
  crashLow: ['crash_low_01', 'crash_low_02'], crashMid: ['crash_mid_01', 'crash_mid_02'], crashBig: ['crash_big_01'], metal: ['metal_01', 'metal_02', 'metal_03'], link: ['link_01'], gate: ['gate_01'], blow: ['blow_01'], bottles: ['bottles_01', 'bottles_02'],
  woodBig: ['wood_big_01'], wood: ['wood_01', 'wood_02'], snap: ['snap_01', 'snap_02', 'snap_03'], splash: ['splash_01', 'splash_02', 'splash_03'], splashBig: ['splash_big_01', 'splash_big_02'], squelch: ['mud_01', 'mud_02', 'mud_03', 'mud_04'],
  roar: ['bear_roar_01'], chase: ['bear_roar_02'], swipe: ['bear_swipe_01'], growl: ['bear_growl_01'], groan: ['bear_groan_01'], grunt: ['deer_grunt_01'], snort: ['deer_snort_01'], squirrel: ['squirrel_01', 'squirrel_02'], squeak: ['squeak_01'],
};
BANK.hits = ['kart/sfx/', Object.values(REAL).flat()];
const CATCH = 1.55, LOUD = 1.72;                       // seconds into the start that the engine fires; and the loops' loudness against everything else's
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function buildSound(T, { phone = false } = {}) {
  let hushed = 1, plain = null, lim = null; let roll = null, wasMud = false, slapAt = 0, motor, over, rest, birdAt = 0, scrape, echo = {}; let ac = null, out, engine, scrub, dirt, whine, noise, muted = false, code = null, drawn = null;
  const sfx = buildSfx({ phone }), trainHorn = buildHorn(sfx, () => T.sound.hits), bangs = buildBangs(sfx, () => T.sound.hits), stalks = buildCornSound(sfx, () => T.sound.nature * 0.9); let kart = null, starter = null, burnout = null, ground = null, crowd = null, cheering = null, revUp = null;
  const now = () => ac.currentTime;

  // fetch the recordings while the page loads; any missing one means the engine made in code
  async function load() {
    drawn = madeUp();                                    // (drawn now, behind the loading screen, so the first tap does not hitch)
    sfx.load('kart');                                    // (the kart's own; nothing waits for them, and the rest comes once there is something to hear it with)
  }

  function start() {
    if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A({ sampleRate: 44100, latencyHint: 0.06 }); } catch { ac = new A(); }           // (the recordings' own rate, so the loops stay seamless; a buffer big enough that a busy laptop does not break the sound up)
    // two ways out that never touch. The engine goes straight through. Everything else (stones, bangs, whine) has a soft lid
    // of its own at 0.5, so however much happens at once the two together still fit and nothing is ever squeezed or clipped
    out = ac.createGain(); out.gain.value = 0; motor = ac.createGain(); motor.gain.value = 0; const master = ac.createGain(); plain = ac.createGain(); master.connect(plain).connect(ac.destination); plain._in = master;
    rest = ac.createGain(); rest.connect(master);        // (everything but the cannon: held down for a moment when it fires)
    const lid = ac.createWaveShaper(), lc = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 4, a = Math.abs(x); lc[i] = Math.sign(x) * (a < 0.34 ? a : 0.34 + 0.16 * Math.tanh((a - 0.34) / 0.16)); } lid.curve = lc;
    const half = ac.createGain(); half.gain.value = 0.5 / 4; out.connect(half).connect(lid).connect(rest); motor.connect(rest); api.tap = master; api.rest = rest;
    { over = ac.createGain(); over.gain.value = 0; const h2 = ac.createGain(), l2 = ac.createWaveShaper(), c2 = lc.map((v) => v * 1.2); h2.gain.value = 0.5 / 4; l2.curve = c2; over.connect(h2).connect(l2).connect(master); } api.engineTap = motor; api.big = over; const wet = half;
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
    { const mk = (taps, fb, cut, v) => { const g = ac.createGain(), back = ac.createGain(), f = ac.createBiquadFilter(); g.gain.value = 0; back.gain.value = fb; f.type = 'lowpass'; f.frequency.value = cut; g.connect(f); for (const [secs, a, pan] of taps) { const dl = ac.createDelay(1.2), q = ac.createGain(); dl.delayTime.value = secs; q.gain.value = a; f.connect(dl); dl.connect(q); if (ac.createStereoPanner) { const s = ac.createStereoPanner(); s.pan.value = pan; q.connect(s).connect(wet); } else q.connect(wet); if (secs === taps[taps.length - 1][0]) dl.connect(back).connect(f); } out.connect(g); return { g, v }; };
      const near = ac.createConvolver(), ir = ac.createBuffer(2, Math.round(ac.sampleRate * 0.7), ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / ac.sampleRate; lp += ((Math.random() * 2 - 1) - lp) * (0.34 * Math.exp(-t * 3) + 0.05); d[i] = t < 0.012 ? 0 : lp * Math.exp(-t * 7.5); } }
      near.buffer = ir; const nIn = ac.createGain(); nIn.gain.value = 0; nIn.connect(near).connect(wet); out.connect(nIn); echo = { woods: { g: nIn, v: 0.4 }, quarry: mk([[0.27, 0.5, -0.7], [0.43, 0.4, 0.7], [0.66, 0.34, 0]], 0.3, 1700, 0.45) }; }        // (the engine has no echo: thirty thumps a second on top of their own echo is mush)
    // the turbo: a clean whistle and its overtone, air rushing through it, and a sour edge that only comes near the red
    { const tone = (type) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; g.gain.value = 0; o.connect(g).connect(out); o.start(); return { f: o.frequency, g: g.gain }; }; whine = { a: tone('sine'), b: tone('sine'), c: tone('sawtooth'), air: bed('bandpass', 3000, 5), spool: 0 }; }
    code = Object.fromEntries(Object.entries(drawn || madeUp()).map(([k, d]) => { const b = ac.createBuffer(1, d.length, 44100); b.copyToChannel(d, 0); return [k, b]; })); code.chainLoop = loop(code.chain); code.gravelLoop = loop(code.gravel); code.mudLoop = loop(code.mud); code.crunchLoop = loop(code.crunch); code.brookLoop = loop(code.brook);
    sfx.wire(ac, out); kart = sfx.engine({ loops: ['kart_engine_idle_loop', 'kart_engine_mid_loop', 'kart_engine_full_loop'], out: motor, blips: LIST.kartBlip, blipGain: 1.25, hot: [{ name: 'kart_engine_full_loop', rate: [0.56, 1.2] }], belly: 0.35 }); burnout = sfx.loop('kart_burnout_loop', motor); ground = sfx.loop('tyre_mud_roll_loop', out); crowd = sfx.loop('crowd_loop', out);
    // what is wanted soonest comes first; until each one is here its made-up stand-in plays
    sfx.queue(['kart', 'hits', 'world', 'cars', 'carbits', 'carpops', 'trees', ...(truck === 'tank' ? [truck] : []), 'truck', 'animals', 'fireworks']);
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
  // play a real one: true if it could (or if the same thing went off a moment ago: three fence panels at once are one crash)
  const real = (name, vol, rate = 1, dest = out) => (T.sound.real ? !!sfx.play(REAL[name], { volume: vol, rate, to: dest, key: name, big: /Big|gate|blow|roar|chase/.test(name) }) : false);
  // and the newer ones: false = there is no such file (yet)
  const play = (what, volume, o = {}) => (T.sound.real ? sfx.play(what, { volume, to: out, ...o }) : null);
  // (somebody else's: out of their own place in the speakers, see from())
  let mine = null; const away = () => (mine ? { to: out } : {});

  // ---------------------------------------------------------------- every frame: engine, tyres, chain
  let load01 = 0, jolt = 0, boost = 0, v8 = null, v16 = null, tk = null, truck = false, alt = null, leftAt = -9, burning = 0, burnt = 0;
  // everything but the cannon gives way for a moment: db down, for so many seconds
  // (still = nobody else gets to change it until it is over: a moment of silence)
  let hush = 0; const duck = (db, secs, still = false, back = 0.09) => { const t = now(), p = rest.gain; if (t < hush) return; if (still) hush = t + secs; p.cancelScheduledValues(t); p.setTargetAtTime(10 ** (db / 20), t, 0.012); p.setTargetAtTime(1, t + secs, back); };
  const kit = () => ({ ac, out, motor, over, noise, hiss, tone, T, sfx, duck, clatter: (v, at = 0) => setTimeout(() => ok() && shot(code.clatter, v, 0.5 + Math.random() * 0.25), at * 1000) });
  // going by a camera that stands still (the show-off shots): higher as it comes, lower once it has gone, and loudest beside it
  const pass = { pitch: 1, vol: 1, far: 0 };
  function goBy(d, dt, eye) {
    const dx = d.x - eye.x, dy = d.y - eye.y, dz = d.z - eye.z, l = Math.hypot(dx, dy, dz) || 1, away = (d.vx * dx + (d.vy || 0) * dy + d.vz * dz) / l, k = 1 - Math.exp(-dt / 0.09); pass.far = l;
    pass.pitch += ((eye.still ? 1 - 0.08 * clamp(away / 13, -1, 1) : 1) - pass.pitch) * k; pass.vol += ((eye.still ? 0.5 + 0.75 / (1 + (l / 14) ** 2) : 1) - pass.vol) * k;
  }
  // tyres letting go. One short screech for each hard skid on the road (or at the stadium), a long one only for a big
  // handbrake slide on something hard, a skid for a sudden stop; never two within a second and a half, and never on dirt
  const skid = { at: -9, was: false, hand: 0, stop: 0, playing: null };
  function tyres(d, dt, t, area) {
    const S = T.sound, road = !d.air && (d.rearSurf === 3 || d.rearSurf === 4), hard = road || (!d.air && area === 'stadium'), slip = Math.abs(d.vl), wild = hard && d.speed > 6 && Math.abs(d.beta) > 0.4 && slip > 3; if (d.tank) { skid.was = false; return; }
    skid.hand = road && d.hand && d.speed > 8.5 && slip > 4 ? skid.hand + dt : 0; skid.stop = road && d.braking > 0.75 && !d.hand && Math.abs(d.beta) < 0.25 && d.speed > 8 ? skid.stop + dt : 0;
    if (skid.playing && (skid.playing.over || !hard || (d.speed < 1.5 && slip < 1 && !(d.stunts && d.slip > 3)))) { skid.playing.stop?.(0.12); skid.playing = null; }
    const go = (what, v, o) => { const q = play(what, v * 0.6 * 1.7 * S.squeal * (1 - 0.8 * (api.damp || 0)), { cooldown: 0, big: true, ...o }); if (q && !q.skipped) { skid.playing = q; skid.at = t; } }; if (t - skid.at > 1.5) { if (road && d.stunts && (d.donut > 0.3 || d.slip > 7) && !(skid.playing && !skid.playing.over)) { go(d.donut > 0.3 ? LIST.screechLong : LIST.screech, 0.85, { key: d.donut > 0.3 ? 'screechLong' : 'screech' }); skid.was = true; } else if (skid.hand > 0.22) { go(LIST.screechLong, 0.9, { key: 'screechLong' }); skid.was = true; } else if (wild && !skid.was) go(LIST.screech, 0.7 + 0.3 * clamp(slip / 9), { key: 'screech' }); else if (skid.stop > 0.18) { go('tyre_skid', 0.85); skid.stop = -9; } }
    skid.was = wild || (skid.was && slip > 1.2);
  }
  // the big one you are in: the truck's V8 or the tank's turbine
  const big = () => (truck === 'tank' ? tk ||= buildTankSound(kit()) : truck === 'flip' ? v16 ||= buildTruckSound({ ...kit(), deep: true }) : v8 ||= buildTruckSound({ ...kit(), loud: () => T[truck === 'shaken' ? 'shaken' : 'truck'].engineSound })), hush8 = (dt) => { if (truck !== 'truck' && truck !== 'shaken') v8?.off(dt); if (truck !== 'flip') v16?.off(dt); if (truck !== 'tank') tk?.off(dt); };
  let spit = 0; const using = () => kart?.ready && T.sound.recorded;
  function update(d, dt, on, tb = null, env = null) {
    if (!ac) return; const t = now(), k = 0.03, S = T.sound; let E = S.engine;
    // in the monster truck the V8 plays, and the kart's engine, whine and chain are switched off
    if (env?.cam) sfx.listen(env.cam); if (env?.eye) goBy(d, dt, env.eye); hush8(dt); tyres(d, dt, t, env?.place); if (truck) { big().update(d, dt, on, tb, pass); on = false; tb = null; E = 0; }
    set(out.gain, muted ? 0 : S.volume, t, 0.05); set(over.gain, muted ? 0 : S.volume, t, 0.05); set(motor.gain, muted ? 0 : S.volume * 0.86 * api.dip, t, 0.08);
    load01 += (d.gas - load01) * clamp(dt * 9);
    // the boost makes it a little higher and louder
    boost += ((tb && on ? tb.boost : 0) - boost) * clamp(dt * 10);
    const loud = 1 + 0.12 * boost, slip = d.air ? 0 : Math.abs(d.vl);
    const loose = d.rearSurf !== 3 && d.rearSurf !== 4 && d.rearSurf !== 10;
    if (kart.ready && !truck) {
      // the start's own idling carries on until you touch the gas or it runs out, then the loops take over
      let held = false; if (starter) { starter.t += dt; const fired = starter.t > CATCH; if (starter.over || starter.left < 0.6 || (fired && (d.gas > 0.05 || d.speed > 1)) || (!on && starter.t > CATCH + 0.3)) { kart.clear(0.35); starter = null; } else held = !fired; }
      // standing on the gas with the back wheels spinning: the burnout, which is its own engine and its own dirt, so the loops drop
      const spinning = on && using() && !d.air && d.gas > 0.6 && d.speed < 5 && d.rearSpeed - d.vf > 3.4; burnt = spinning ? burnt + dt : Math.max(0, burnt - dt * 3); burning += ((spinning && burnt > (d.pBrake > 0.3 ? 0.12 : 0.6) ? 1 : 0) - burning) * clamp(dt * 8); burnout.to(burning * 0.85 * E * LOUD * 0.62, 0.95 + 0.1 * load01, 0.05);
      const v = on && using() && !held ? (0.54 + 0.12 * d.revs + 0.4 * load01) * E * loud * LOUD * (1 - 0.8 * burning) * pass.vol : 0;
      // (the gas goes down and it jumps up the revs ahead of the wheels, the way a kart's clutch lets it; the gas comes up and it spits)
      if (on && d.gas > 0.6 && d.revs > 0.5) spit = Math.min(1, spit + dt * 1.6); else if (d.gas < 0.15) { if (spit > 0.7 && on && using()) for (let i = 0; i < 3; i++) { const at = 0.05 + i * 0.09 + Math.random() * 0.05, q = 0.3 * E * (1 - i * 0.25); hiss(2400 + Math.random() * 900, 420, 0.7, q, 0.045, 'bandpass', at); tone(240 + Math.random() * 60, 96, q * 0.8, 0.06, 'sine', at); } spit = 0; }
      if (on || starter) kart.update(dt, { load: starter ? 0 : clamp(load01 * 1.1), up: 0.09, rpm: Math.max(d.revs * 0.9 + load01 * 0.1, starter ? 0 : 0.4 * load01) + 0.1 * boost, vol: v, pitch: (1 + 0.07 * boost) * pass.pitch }); else kart.off(dt, true);
      // a tap on the gas while you stand there; and once you are away the loops have it to themselves
      if (kart.tapped(d, on && using()) && !starter) kart.blip(E); if (d.speed > 2.5 && kart.front && !starter && kart.front !== revUp) kart.clear(0.4);
      // the turbo: it screams up through the revs for as long as you hold it
      const held2 = !!(tb && tb.held && boost > 0.05); if (held2 && !revUp && !wasTurbo && using()) { const q = kart.over('kart_rev_up', { volume: 1.05 * E, drop: 0.55, cooldown: 0.5 }); if (q && !q.skipped) revUp = q; } if (revUp && (revUp.over || !held2)) { if (!revUp.over && kart.front === revUp) kart.clear(0.35); revUp = null; } wasTurbo = held2;
    } else { if (kart) { kart.off(dt); burnout.to(0, 1); burning = 0; } }
    // the engine made in code (no recordings, or switched off in the panel)
    const made = on && !using(), hz2 = (26 + 118 * Math.pow(d.revs, 1.05) + Math.sin(t * 13) * 0.8) * (1 + 0.24 * boost);
    set(engine.src.playbackRate, hz2 / engine.rate, t, k); set(engine.lp.frequency, 700 + d.revs * 2600 + d.gas * 900, t, k);
    set(engine.g.gain, made ? (0.15 + d.revs * 0.1 + d.gas * 0.1) * E * loud : 0, t, k);
    // tyres on something hard: a dull scrub whenever they slip or lock (the screeches are in tyres(), above)
    const hard = !d.air && !loose, sc = hard ? clamp((slip + (d.hand && d.speed > 2 ? 3 : 0) + (d.braking > 0.5 && d.speed > 8 ? 2 : 0) - 1.5) / 5) : 0;
    set(scrub.g.gain, sc * 0.2, t, 0.04); set(scrub.f.frequency, 480 + d.speed * 18, t, 0.05);
    // the turbo spools up and down behind the button, climbs as it heats, and turns shrill in the red
    const W = whine, heat = tb ? tb.heat : 0, near = tb && on ? tb.near : 0; W.spool += (boost - W.spool) * clamp(dt * (boost > W.spool ? 3.2 : 1.7));
    const wf = 900 + 1700 * W.spool + 1500 * heat * W.spool + near * 500 * W.spool + Math.sin(t * 38) * 45 * near, wg = W.spool * W.spool * S.turbo;
    set(W.a.f, wf, t, 0.03); set(W.a.g, wg * (0.05 + 0.04 * heat), t, 0.04); set(W.b.f, wf * 1.5, t, 0.03); set(W.b.g, wg * (0.012 + 0.03 * heat), t, 0.04);
    set(W.c.f, wf * 1.007, t, 0.02); set(W.c.g, wg * near * 0.034, t, 0.04); set(W.air.f.frequency, wf * 1.2, t, 0.04); set(W.air.g.gain, wg * 0.16, t, 0.05);
    // rolling over the ground, stones off the tyres, mud off the tyres
    const G = S.spray, rs = d.rearSurf, wet = rs === 2 || rs === 5, inMud = rs === 2 && !d.air && d.speed > 2, fling = d.air ? 0 : clamp(d.slide / 7), dig = d.air || d.tank || d.gas < 0.6 ? 0 : clamp((Math.abs(d.rearSpeed) - Math.abs(d.vf)) / 3 + (d.speed < 7 ? 0.35 * clamp(d.speed / 1.5) : 0)), go = clamp(d.speed / 11);
    // (dirt, mud and grass under the wheels are a recording: quicker is louder, and so is slipping)
    const soil = loose && rs !== 8 && rs !== 7 && !(d.tank && env?.place !== 'grounds'), roll2 = ground.here && soil && T.sound.real ? clamp(go * 0.55 + fling * 0.4 + dig * 0.35 + (rs === 2 ? 0.15 * clamp(d.speed / 3) : 0), 0, 0.85) * (rs === 0 ? 0.6 : 1) : 0; ground.to(d.air ? 0 : roll2 * 1.1 * G, 0.86 + 0.26 * go, 0.06);
    set(dirt.g.gain, d.air ? 0 : hard ? go * 0.05 : roll2 ? 0 : (go * 0.13 + fling * 0.07) * G, t, 0.05); set(dirt.f.frequency, wet || rs === 8 ? 300 : rs === 0 || rs === 7 ? 900 : 520, t, 0.08);
    const grit = d.air ? 0 : d.berm > 0.3 ? 0.2 + d.berm * go * 0.75 : rs === 9 ? go * 0.55 + fling * 0.8 : rs === 1 ? go * 0.2 + fling * 0.62 + dig * 0.55 : rs === 6 || rs === 11 ? go * 0.1 + fling * 0.42 : rs === 0 ? fling * 0.13 + dig * 0.3 : 0;
    set(code.gravelLoop.g, d.big && d.rub > 0.05 ? d.rub * (0.12 + 0.5 * clamp(Math.abs(d.rearSpeed - d.vf) / 6)) * S.hits : grit * G * (roll2 ? 0.6 : 1), t, 0.05); set(code.gravelLoop.rate, (rs === 9 ? 0.62 : 0.8) + go * 0.4, t, 0.08);
    // leaves and twigs under the wheels, water over them, branches along the frame
    const Na = S.nature * (api.lull ?? 1), area = env?.area || 'yard'; const pile = d.big && d.rub > 0.05 ? d.rub : 0, churn = pile ? clamp(Math.abs(d.rearSpeed - d.vf) / 6) : 0; set(code.crunchLoop.g, pile ? pile * (0.25 + go * 0.8 + churn * 0.6) * S.hits : !d.air && rs === 7 && d.speed > 0.4 ? (0.15 + go * 0.6 + fling * 0.25) * Na : 0, t, 0.05); set(code.crunchLoop.rate, pile ? 0.38 + go * 0.4 + churn * 0.25 : 0.6 + go * 0.75, t, 0.08);
    const inCreek = !d.air && rs === 8 ? 0.25 + go * 0.9 : 0; set(code.brookLoop.g, (inCreek + 0.17 * clamp(1 - (env?.creek ?? 99) / 22) ** 2) * Na, t, 0.1); set(code.brookLoop.rate, 1 + (inCreek ? go * 0.35 : 0), t, 0.1);
    set(scrape.g.gain, d.stunts ? (d.wh?.scrape || 0) * 0.55 * S.hits : 0, t, 0.04); if (env?.brush > 0.05) api.wild?.hedge(0.5 + 0.5 * env.brush, d.speed); set(scrape.f.frequency, 2100 + d.speed * 90 + Math.sin(t * 23) * 500, t, 0.04);
    // the place answers back: a close, dull slap among the trees; a long clear echo off the quarry's walls
    for (const [k, e] of Object.entries(echo)) set(e.g.gain, (area === k ? 1 : 0) * S.echo * e.v, t, 0.5);
    // the stadium is never quiet. (The made-up crowd only if the recording is not there)
    if (env?.crowd > 0.05) { sfx.load('stadium'); } swell = Math.max(0, swell - dt * 0.4); if (crowd.here && T.sound.real) { crowd.to((env?.crowd || 0) * (0.62 + 0.5 * swell) * S.crowd, 1, 0.4); if (stand?.g) set(stand.g.gain, 0, t, 0.3); } else if (env?.crowd || stand) people(env?.crowd || 0, t);
    // birds, every so often, when you are not drowning them out
    if (t > birdAt && hushed > 0.05) { const rate = hushed * ( area === 'woods' ? 1 : area === 'yard' ? 0.35 : 0.12); birdAt = t + (0.7 + Math.random() * 3.2) / rate; if (birdAt - t < 9 || Math.random() < 0.5) bird((area === 'woods' ? 0.085 : 0.045) * Na * (1 - 0.35 * d.revs)); }
    if (inMud && (!wasMud || t > slapAt)) { real('squelch', (wasMud ? 0.4 : 0.9) * G, 0.85 + Math.random() * 0.2); slapAt = t + 0.25 + Math.random() * 0.5; } wasMud = inMud;
    set(code.mudLoop.g, !d.air && wet && d.speed + d.slide > 0.8 ? (0.16 + go * 0.34 + fling * 0.3) * G * (roll2 ? 0.55 : 1) : 0, t, 0.05); set(code.mudLoop.rate, 0.75 + go * 0.55, t, 0.08);
    // the chain: always there when the wheels turn, loudest off the gas (it goes slack) and over bumps
    jolt = Math.max(jolt * Math.exp(-7 * dt), clamp(Math.abs(d.hv) * 0.9)); const turning = clamp(Math.abs(d.rearSpeed) / 3.5);
    set(code.chainLoop.rate, clamp(0.35 + Math.abs(d.rearSpeed) / 11, 0.35, 1.7), t, 0.05); set(code.chainLoop.g, truck ? 0 : turning * (0.055 + 0.13 * (1 - load01) + 0.3 * jolt) * S.chain, t, 0.03);
  }
  const hiss = (f0, f1, q, vol, secs, type = 'bandpass', at = 0) => { const t = now() + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.4); s.stop(t + secs + 0.02); };
  const tone = (f0, f1, vol, secs, type = 'sine', at = 0) => { const t = now() + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); o.connect(g).connect(out); o.start(t); o.stop(t + secs + 0.02); };
  // four little songs, from somewhere off to one side
  // the birds near you when there is weather: the same four notes over and over, too fast, and higher each time. side = -1 left to 1 right
  function alarm(v, side = 0) {
    v *= T.sound.nature * (api.lull ?? 1); if (!ok() || v < 0.003) return; const t0 = now() + 0.02, pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (pan.pan) pan.pan.value = Math.max(-0.9, Math.min(0.9, side)); pan.connect(out); const p = 0.8 + Math.random() * 0.45, n = 4 + (Math.random() * 6 | 0), gap = 0.075 + Math.random() * 0.045, k = Math.random();
    for (let i = 0; i < n; i++) { const o = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain(), t = t0 + i * gap, f = (k < 0.5 ? 3100 : 2350) * p * (1 + i * 0.018), l = gap * 0.72; o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.22, t); o.frequency.exponentialRampToValueAtTime(f * 0.82, t + l); m.frequency.value = 130 + Math.random() * 60; mg.gain.value = f * 0.11; m.connect(mg).connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * (0.7 + Math.random() * 0.3), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0004, t + l); o.connect(g).connect(pan); o.start(t); m.start(t); o.stop(t + l + 0.01); m.stop(t + l + 0.01); }
    setTimeout(() => { try { pan.disconnect(); } catch { /* gone */ } }, 1800);
  }
  function bird(v) {
    if (!ok() || v < 0.005) return; const t0 = now() + 0.05, pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (pan.pan) pan.pan.value = Math.random() * 1.8 - 0.9; pan.connect(out); v *= 0.4 + Math.random() * 0.8; const p = 0.85 + Math.random() * 0.3;
    const note = (at, f0, f1, secs, a = 1) => { const o = ac.createOscillator(), g = ac.createGain(), t = t0 + at; o.frequency.setValueAtTime(f0 * p, t); o.frequency.exponentialRampToValueAtTime(f1 * p, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * a, t + secs * 0.25); g.gain.exponentialRampToValueAtTime(0.0004, t + secs); o.connect(g).connect(pan); o.start(t); o.stop(t + secs + 0.02); };
    const k = Math.random() * 4 | 0; if (k === 0) for (let i = 0; i < 3 + Math.random() * 4; i++) note(i * 0.13, 4300, 3300, 0.08); else if (k === 1) { note(0, 3700, 3500, 0.32); note(0.42, 2950, 2850, 0.42); } else if (k === 2) for (let i = 0; i < 9; i++) note(i * 0.055, i % 2 ? 5200 : 4600, i % 2 ? 4700 : 5100, 0.045, 0.7); else { note(0, 2400, 3300, 0.16); note(0.2, 3300, 2500, 0.2); note(0.48, 2700, 3900, 0.12); }
    if (Math.random() < 0.35) setTimeout(() => { try { pan.disconnect(); } catch { /* gone */ } }, 3000);
  }
  const lidAt = (at, v) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = code.lid; s.playbackRate.value = 0.92 + Math.random() * 0.2; g.gain.value = v; s.connect(g).connect(out); s.start(now() + at); };
  const clink = (at, v) => { const f = 2300 + Math.random() * 1700; tone(f, f * 0.99, v, 0.16, 'sine', at); tone(f * 2.71, f * 2.68, v * 0.5, 0.09, 'sine', at); };
  // the crowd: forty voices going "aah" through a mouth's worth of filters, drawn once (off to one side) the first time you get near
  let stand = null, horn = null, swell = 0, cheerAt = -9, wasTurbo = false;
  function people(v, t) {
    if (!stand) { stand = { g: null, swell: 0 }; const rate = 22050, secs = 7, oc = new OfflineAudioContext(2, rate * secs, rate), sum = [0, 1].map((c) => { const q = oc.createGain(), p = oc.createStereoPanner?.(); if (p) { p.pan.value = c ? 0.7 : -0.7; q.connect(p).connect(oc.destination); } else q.connect(oc.destination); return q; });
      for (let i = 0; i < 40; i++) { const o = oc.createOscillator(), g = oc.createGain(), a = oc.createBiquadFilter(), b = oc.createBiquadFilter(), f = (i % 3 ? 190 : 105) * (0.8 + Math.random() * 0.75); o.type = 'sawtooth'; a.type = b.type = 'bandpass'; a.frequency.value = 620 + Math.random() * 320; b.frequency.value = 1050 + Math.random() * 700; a.Q.value = 3; b.Q.value = 4; for (let k = 0; k <= 14; k++) { o.frequency.linearRampToValueAtTime(f * (0.9 + Math.random() * 0.28), k / 2); g.gain.linearRampToValueAtTime(Math.random() ** 2 * 0.11, k / 2 + 0.01); } o.connect(g); g.connect(a).connect(sum[i % 2]); g.connect(b).connect(sum[i % 2]); o.start(); }
      const n = oc.createBufferSource(), nb = oc.createBuffer(1, rate * secs, rate), nd = nb.getChannelData(0), nf = oc.createBiquadFilter(), ng = oc.createGain(); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; n.buffer = nb; nf.type = 'bandpass'; nf.frequency.value = 1300; nf.Q.value = 0.6; ng.gain.value = 0.07; n.connect(nf).connect(ng); for (const s of sum) ng.connect(s); n.start();
      oc.startRendering().then((r) => { const len = rate * (secs - 1), b = ac.createBuffer(2, len, rate); for (let c = 0; c < 2; c++) { const q = r.getChannelData(c), o = b.getChannelData(c); for (let i = 0; i < len; i++) { const k = i < rate ? i / rate : 1; o[i] = k < 1 ? q[i] * Math.sqrt(k) + q[i + len] * Math.sqrt(1 - k) : q[i]; } } const s = ac.createBufferSource(); stand.g = ac.createGain(); stand.f = ac.createBiquadFilter(); stand.f.type = 'lowpass'; stand.f.frequency.value = 900; s.buffer = b; s.loop = true; stand.rate = s.playbackRate; stand.g.gain.value = 0; s.connect(stand.f).connect(stand.g).connect(out); s.start(); }).catch(() => {}); }
    if (!stand.g) return; stand.swell = Math.max(0, stand.swell - (t - (stand.t ?? t)) * 0.34); stand.t = t; const w = stand.swell;
    set(stand.g.gain, v * (3 + 9 * w) * T.sound.crowd, t, w > 0.3 ? 0.12 : 0.5); set(stand.f.frequency, 900 + 3600 * w, t, 0.15); set(stand.rate, 1 + 0.14 * w, t, 0.2);
  }
  // the kart's engine is switched off: it splutters down and ticks as it cools
  let ending = null; function stopKart() { if (kart) kart.clear(0.06); starter = revUp = null; if (!ok()) return; const q = T.sound.recorded && sfx.play('kart_shutdown', { to: motor, volume: 1.5 * T.sound.engine, big: true, cooldown: 0.5, pitchJitter: 0.02 }); if (q) { if (!q.skipped) ending = q; return; } shot(code.cut, 0.8 * T.sound.engine, 1, motor); }
  // the very end of it, in I MUST MONSTER TRUCK! only: a limiter, for when the song, the engine, the crowd and a crash all come at once. Below -1 dB it does nothing
  // whatever, so nothing pumps, and what is still too quick for it goes round a soft corner. PLEASE DRINK AGAIN goes straight out, as it always has
  const EDGE = -1, HARD = 20; function guard(on) {
    if (!ac || on === !!lim?.on) return; if (!lim) {
      const comp = (c) => { const q = c.createDynamicsCompressor(); q.threshold.value = EDGE; q.knee.value = 0; q.ratio.value = HARD; q.attack.value = 0.002; q.release.value = 0.14; return q; }, q = comp(ac), back = ac.createGain(), pre = ac.createGain(), corner = ac.createWaveShaper(), to = ac.createGain(), N = 4096, cv = new Float32Array(N + 1);
      for (let i = 0; i <= N; i++) { const x = (i / (N / 2) - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < 0.9 ? a : 0.9 + 0.09 * Math.tanh((a - 0.9) / 0.09)); } corner.curve = cv; pre.gain.value = 0.5; to.gain.value = 0;
      // (a browser's compressor turns everything up by itself, by an amount nobody tells you: so that is measured, and taken off again)
      back.gain.value = 10 ** (0.6 * EDGE * (1 - 1 / HARD) / 20); try { const oc = new OfflineAudioContext(1, 8820, 44100), o = oc.createOscillator(), g = oc.createGain(); o.frequency.value = 441; g.gain.value = 0.1; o.connect(g).connect(comp(oc)).connect(oc.destination); o.start(); oc.startRendering().then((b) => { let m = 0; const x = b.getChannelData(0); for (let i = 4410; i < 8820; i++) m = Math.max(m, Math.abs(x[i])); if (m > 0.05 && m < 0.4) back.gain.value = 0.1 / m; }).catch(() => {}); } catch { /* the sum will have to do */ }
      plain.channelCount = 2; plain._in.connect(q).connect(back).connect(pre).connect(corner).connect(to).connect(ac.destination); lim = { q, to, on: false }; api.end = to; api.squeeze = () => q.reduction; }
    lim.on = on; const t = now(); plain.gain.setTargetAtTime(on ? 0 : 1, t, 0.008); lim.to.gain.setTargetAtTime(on ? 1 : 0, t, 0.008); api.late = on ? 0.006 : 0;
  }
  // a bunch of keys: thin bits of metal on a ring. which = whose keys (the big ones are lower), take = off the hook they come. It goes out past the hush that follows
  const rings = {}; function keyring(which = 0, take = false) {
    if (!ok()) return; const k = `${which}${take}`; if (!rings[k]) { const r = ac.sampleRate, n = Math.round(r * (take ? 1.1 : 0.6)), b = rings[k] = ac.createBuffer(1, n, r), x = b.getChannelData(0), hits = take ? 11 : 5; let t = 0.002, top = 0;
      for (let h = 0; h < hits; h++) { const f0 = [2050, 2450, 2900][which % 3] * (0.86 + Math.random() * 0.42), v = (h === 0 ? 1 : 0.45 + Math.random() * 0.5) * (1 - 0.5 * h / hits), at = Math.round(t * r); for (const [m, a, d] of [[1, 1, 15], [1.52, 0.5, 20], [2.41, 0.55, 26], [3.3, 0.3, 38]]) { const w = 6.2832 * f0 * m / r, p = Math.random() * 6; if (f0 * m > 15000) continue; for (let i = at; i < n; i++) { const q = (i - at) / r, e = Math.exp(-q * d); if (e < 0.004) break; x[i] += v * a * e * Math.min(1, (i - at) / 20) * Math.sin(w * (i - at) + p); } } for (let i = 0; i < 90 && at + i < n; i++) x[at + i] += v * 0.5 * (Math.random() * 2 - 1) * (1 - i / 90); t += (take ? 0.028 : 0.032) + Math.random() * (take ? 0.06 : 0.05) * (1 + h * 0.12); }
      for (let i = 0; i < n; i++) { x[i] *= Math.min(1, (n - i) / (r * 0.08)); top = Math.max(top, Math.abs(x[i])); } for (let i = 0; i < n; i++) x[i] *= 0.95 / top; }
    shot(rings[k], take ? 0.72 : 0.5, 0.98 + Math.random() * 0.04, over);
  }
  const ok = () => ac && ac.state === 'running' && !muted, j = () => 0.9 + Math.random() * 0.2;
  // the main game's recordings used on the run's screens
  const CLIPS = { glug: ['glug_01.wav'], burp: ['burp_01.mp3', 'burp_03.mp3', 'burp_05.mp3', 'burp_07.mp3'], pop: ['pop_01.wav', 'pop_02.wav', 'pop_03.wav'], door: ['door_01.mp3'], flush: ['flush_01.mp3', 'flush_02.mp3'], pee: ['pee_01.mp3'], run: ['run_01.mp3'] }, clips = {};
  const api = {
    late: 0, guard, keyring,
    get v8() { return alt || (truck && ok() ? (truck === 'tank' ? tk : truck === 'flip' ? v16 : v8) : null); }, get tank() { return ok() ? tk : null; }, dip: 1, get out() { return out; }, get motor() { return motor; }, kit, sfx, play, pass, rest: null, duck, get engine() { return truck ? big().engine : kart; },
    // whatever makes a noise inside fn comes from somewhere else: out of `to`, which is somebody's own place in the speakers (diokosound.js)
    from(to, fn) { if (!ac || !to || !to.out) return fn(); const was = out, w8 = alt, m0 = mine; out = to.out; alt = to.v8; mine = to; try { return fn(); } finally { out = was; alt = w8; mine = m0; } }, 
    // into something else: the one you got out of is switched off behind you, and the one after it is fetched
    vehicle(v) { const to = v === true ? 'truck' : v || false; if (to === truck) return; if (ac && !truck && kart?.level > 0.05) { leftAt = now(); stopKart(); } else if (ac && truck) leftAt = now(); truck = to; sfx.load(truck === 'flip' || truck === 'shaken' ? 'truck' : truck || 'kart'); if (truck && truck !== 'tank') sfx.load('truck').then(() => sfx.load('tank')); }, load, start, update, tap: null, get recorded() { return !!using(); }, get heard() { return sfx.log; }, get noise() { return noise; }, get muted() { return muted; }, engineTap: null, get context() { return ac; }, get levels() { return kart ? Object.fromEntries([['rpm', +kart.s.rpm.toFixed(2)], ['mix', kart.s.mix.map((q) => +q.toFixed(2)).join('/')], ['engine', +kart.level.toFixed(2)], ['start', starter ? 1 : 0], ['burnout', +burnout.level.toFixed(2)], ['ground', +ground.level.toFixed(2)], ['crowd', +crowd.level.toFixed(2)], ['voices', sfx.voices], ['gravel', +code.gravelLoop.g.value.toFixed(2)], ['mud', +code.mudLoop.g.value.toFixed(2)], ['chain', +code.chainLoop.g.value.toFixed(2)], ['whine', +whine.a.g.value.toFixed(3)], ['whineHz', Math.round(whine.a.f.value)], ['shrill', +whine.c.g.value.toFixed(3)], ['crunch', +code.crunchLoop.g.value.toFixed(2)], ['brook', +code.brookLoop.g.value.toFixed(2)], ['scrape', +scrape.g.gain.value.toFixed(2)], ['echoWoods', +echo.woods.g.gain.value.toFixed(2)], ['echoQuarry', +echo.quarry.g.gain.value.toFixed(2)]]) : null; }, toggle() { muted = !muted; return muted; },
    // the start: plays it and says how long until the engine fires
    pull() {
      if (truck) { starter = null; return ac && ok() ? big().start() : 0.8; } ending?.stop(0.25); ending = null;
      if (T.sound.recorded && ok()) { const q = kart.over('kart_start', { volume: 1.2 * T.sound.engine, keep: true, cooldown: 0, pitchJitter: 0.02 }); if (q && !q.skipped) { starter = q; starter.t = 0; return CATCH; } }
      if (ok()) { hiss(900, 2600, 1.2, 0.3, 0.3); hiss(500, 1500, 1, 0.22, 0.25, 'bandpass', 0.32); for (let i = 0; i < 4; i++) tone(120, 60, 0.35, 0.07, 'triangle', 0.42 + i * 0.075); } return 0.75;
    },
    cut() { if (!ac || now() - leftAt < 0.2) return; if (truck) { if (ok()) big().thud(0.3); return; } stopKart(); },
    // the wheels coming down after a jump: a blip of the throttle on the way
    blip(v = 1) { if (!ok()) return; if (truck) { if (truck !== 'tank') api.v8?.rev(v); return; } if (using() && !starter && !revUp) kart.blip(v * T.sound.engine); },
    // the shove out of a berm: a rush of air and dirt
    burst(k) { if (!ok()) return; hiss(500, 1900, 0.8, 0.4 * k, 0.4); hiss(260, 120, 0.7, 0.5 * k, 0.28, 'lowpass'); },
    // ---- the garage: a drum roll that builds for `secs`, the door going up, and the ta-da
    drumroll(secs) {
      if (!ok()) return; const sr = ac.sampleRate, b = ac.createBuffer(1, Math.ceil(sr * secs), sr), x = b.getChannelData(0); let at = 0, k = 0;
      while (at < secs) { const u = at / secs, a = (0.22 + 0.78 * u * u) * (k % 2 ? 0.82 : 1) * (0.88 + Math.random() * 0.24), i0 = Math.floor(at * sr), n = Math.min(x.length - i0, Math.floor(sr * 0.13)); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = Math.random() * 2 - 1; lp += (w - lp) * 0.55; x[i0 + i] += a * (lp * 0.3 * Math.exp(-t * 30) + 0.3 * Math.sin(6.283 * (178 * t - 90 * t * t)) * Math.exp(-t * 34)); } at += 0.052 - 0.012 * u; k++; }
      roll = shot(b, 0.75, 1);
    }, hush() { if (roll) { roll.g.setTargetAtTime(0, now(), 0.015); roll = null; } },
    // (the recording is nearly seven seconds of door: it is picked up partway in, so that it stops when this door does)
    doorroll(secs) { if (!ok()) return; if (play('garage_door_open', 1.5, { big: true, keep: true, offset: Math.max(0, 6.8 - secs), fade: 0.12, pitchJitter: 0 })) return; const t = now(), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(620, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.2); g.gain.setValueAtTime(0.5, t + secs - 0.2); g.gain.exponentialRampToValueAtTime(0.001, t + secs); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + secs + 0.05); for (let i = 0; i < 13; i++) tone(150 + (i % 3) * 22, 80, 0.2, 0.06, 'triangle', 0.12 + i / 13 * (secs - 0.3)); tone(120, 44, 0.7, 0.2, 'sine', secs - 0.08); },
    fanfare() { if (!ok()) return; const brass = (f, at, secs, v) => { const t = now() + at, q = ac.createBiquadFilter(), g = ac.createGain(); q.type = 'lowpass'; q.Q.value = 0.8; q.frequency.setValueAtTime(500, t); q.frequency.linearRampToValueAtTime(3300, t + 0.06); q.frequency.exponentialRampToValueAtTime(900, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.setValueAtTime(v, t + secs * 0.6); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); q.connect(g).connect(out); for (const c of [-6, 6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; o.connect(q); o.start(t); o.stop(t + secs + 0.05); } }; for (const f of [196, 246.9, 293.7, 392]) brass(f, 0, 0.17, 0.075); for (const f of [130.8, 261.6, 329.6, 392, 523.3]) brass(f, 0.21, 1.9, 0.08); tone(105, 40, 0.9, 0.4); hiss(6500, 3600, 0.4, 0.42, 1.7); tone(98, 42, 0.8, 0.3, 'sine', 0.21); hiss(7600, 4000, 0.4, 0.3, 1.6, 'bandpass', 0.21); },
    // ---- the animals
    // the crowd goes up: a swell, a couple of whistles, now and then an air horn
    // big = they get to their feet for it (big jumps, flips, DIOKO-KRUSHER on his roof, the results). Once every four seconds at most
    cheer(v, big = v >= 0.95) { swell = Math.max(swell, v); if (sfx.has('crowd_cheer_swell') && T.sound.real) { if (big && ok() && now() - cheerAt > 4) { cheerAt = now(); const old = cheering; const q = play('crowd_cheer_swell', 1.25 * T.sound.crowd * Math.min(1, 0.4 + 0.6 * v) / 0.6, { big: true, cooldown: 4, pitchJitter: 0.03 }); if (q && !q.skipped) { old?.stop(1.2); cheering = q; } } return; } if (!stand) return; stand.swell = Math.max(stand.swell, v); if (!ok()) return; const q = T.sound.crowd * v * 2; for (let i = 0; i < 2; i++) if (Math.random() < 0.6 * v) { const at = 0.15 + Math.random() * 0.9, f = 1900 + Math.random() * 700; tone(f, f * 1.35, 0.045 * q, 0.16, 'sine', at); tone(f * 1.35, f * 0.9, 0.05 * q, 0.3, 'sine', at + 0.17); } if (v > 0.7 && Math.random() < 0.3) for (const f of [349, 440, 523]) tone(f, f * 0.985, 0.05 * q, 0.75, 'sawtooth', 0.4); },
    // a whole stand of people going "aww": two dozen voices sliding down together, through a mouth that closes
    aww(v) { if (!ok() || v <= 0.02) return; const t = now(), f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), g = ac.createGain(); f1.type = f2.type = 'bandpass'; f1.Q.value = 1.6; f2.Q.value = 2.2; f1.frequency.setValueAtTime(760, t); f1.frequency.linearRampToValueAtTime(480, t + 1.5); f2.frequency.setValueAtTime(1150, t); f2.frequency.linearRampToValueAtTime(820, t + 1.5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.34 * v, t + 0.22); g.gain.setValueAtTime(0.34 * v, t + 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + 1.9); f1.connect(g); f2.connect(g); g.connect(out); for (let i = 0; i < 22; i++) { const o = ac.createOscillator(), a = ac.createGain(), p = (i % 3 ? 105 : 190) * (1 + Math.random() * 0.5), at = t + Math.random() * 0.2; o.type = 'sawtooth'; o.frequency.setValueAtTime(p * 1.12, at); o.frequency.linearRampToValueAtTime(p * 1.2, at + 0.18); o.frequency.exponentialRampToValueAtTime(p * 0.72, at + 1.5); a.gain.value = 0.11; o.connect(a); a.connect(f1); a.connect(f2); o.start(at); o.stop(t + 2); } },
    // a roar: a rough, falling growl with breath in it. v = how loud, up = pitch
    // which: the real one to play (roar, chase, swipe, growl, groan)
    roar(v, up = 1, which = 'growl') { if (!ok() || real(which, (0.45 + 0.75 * v) * T.sound.nature)) return; const t = now(), secs = 0.7 + 0.75 * v, g = ac.createGain(), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), am = ac.createOscillator(), ag = ac.createGain(), mix = ac.createGain(); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(330 * up, t); f.frequency.linearRampToValueAtTime(760 * up, t + secs * 0.3); f.frequency.exponentialRampToValueAtTime(240 * up, t + secs); f2.type = 'lowpass'; f2.frequency.value = 2300; am.type = 'sawtooth'; am.frequency.setValueAtTime(31, t); am.frequency.linearRampToValueAtTime(23, t + secs); ag.gain.value = 0.45; mix.gain.value = 0.55; am.connect(ag).connect(mix.gain);
      for (const [m, a] of [[1, 0.5], [1.52, 0.36], [0.5, 0.5]]) { const o = ac.createOscillator(), q = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(82 * m * up, t); o.frequency.linearRampToValueAtTime(128 * m * up, t + secs * 0.28); o.frequency.exponentialRampToValueAtTime(58 * m * up, t + secs); q.gain.value = a; o.connect(q).connect(mix); o.start(t); o.stop(t + secs + 0.05); }
      const n = ac.createBufferSource(), ng = ac.createGain(); n.buffer = noise; n.loop = true; ng.gain.value = 0.8; n.connect(ng).connect(mix); n.start(t); n.stop(t + secs + 0.05); am.start(t); am.stop(t + secs + 0.05); mix.connect(f).connect(f2).connect(g).connect(out); mix.connect(f2); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1.15 * v * T.sound.nature, t + 0.09); g.gain.setValueAtTime(1.15 * v * T.sound.nature, t + secs * 0.5); g.gain.exponentialRampToValueAtTime(0.001, t + secs); },
    paw(v) { if (ok()) { tone(92, 46, 0.42 * v * T.sound.nature, 0.1); hiss(520, 240, 0.8, 0.2 * v * T.sound.nature, 0.07, 'lowpass'); } }, hoof(v) { if (ok()) for (let i = 0; i < 9; i++) { const q = (1 - i / 11) * v * T.sound.nature; tone(190, 92, 0.3 * q, 0.05, 'triangle', i * 0.115); hiss(1500, 700, 1, 0.12 * q, 0.03, 'bandpass', i * 0.115); } },
    bonk(v) { if (ok()) { tone(210, 74, 0.85 * v, 0.2); tone(470, 240, 0.28 * v, 0.1, 'triangle'); hiss(900, 300, 0.7, 0.5 * v, 0.12); } }, bleat() { if (!ok() || real('grunt', 0.95 * T.sound.nature, 1.12)) return; const t = now() + 0.05, o = ac.createOscillator(), v = ac.createOscillator(), vg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(430, t); o.frequency.linearRampToValueAtTime(610, t + 0.12); o.frequency.exponentialRampToValueAtTime(330, t + 0.6); v.frequency.value = 19; vg.gain.value = 34; v.connect(vg).connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 1.3; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5 * T.sound.nature, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.62); o.connect(f).connect(g).connect(out); o.start(t); v.start(t); o.stop(t + 0.65); v.stop(t + 0.65); }, snort(v = 1) { if (ok() && !real('snort', 0.8 * v * T.sound.nature)) { hiss(1300, 420, 0.9, 0.4 * T.sound.nature, 0.16); hiss(1100, 380, 0.9, 0.3 * T.sound.nature, 0.2, 'bandpass', 0.2); } },
    alarm, hush(k) { hushed = k; }, chitter(v) { if (ok() && !real('squirrel', 0.75 * v * T.sound.nature)) for (let i = 0; i < 7; i++) tone(2500 + Math.random() * 700, 1700, 0.085 * v * T.sound.nature, 0.035, 'square', i * 0.062 + Math.random() * 0.015); }, squeak() { if (ok() && !real('squeak', 0.8 * T.sound.nature)) { tone(1500, 3300, 0.2 * T.sound.nature, 0.09, 'triangle'); tone(3000, 2100, 0.14 * T.sound.nature, 0.1, 'triangle', 0.1); } }, flutter(v) { if (ok()) { for (let i = 0; i < 22; i++) hiss(700 + Math.random() * 900, 420, 0.8, 0.24 * v * (1 - i / 26) * T.sound.nature, 0.035, 'bandpass', i * 0.048 + Math.random() * 0.03); for (let i = 0; i < 4; i++) tone(2700 + Math.random() * 900, 3400, 0.06 * v * T.sound.nature, 0.07, 'sine', i * 0.13 + 0.04); } },
    // a fence: the crack, boards splitting, then the bits landing
    fence(v) { if (!ok()) return; const h = T.sound.hits, hit = play(LIST.woodHit, (1.15 + 0.6 * v) * h, { big: true, cooldown: 0.14, key: 'woodBreak', rate: 0.92 }); if (hit) { if (hit.skipped) return; play('tree_split', (0.75 + 0.5 * v) * h, { rate: 1.12 + Math.random() * 0.2, cooldown: 0.12, key: 'split' }); real(v > 0.45 ? 'woodBig' : 'wood', (0.6 + 0.45 * v) * h); tone(120, 56, 0.45 * v * h, 0.12); return; }          // (boards struck, boards splitting, boards coming down)
      if (real(v > 0.5 ? 'woodBig' : 'wood', (0.65 + 0.5 * v) * T.sound.hits)) { tone(120, 56, 0.45 * v * T.sound.hits, 0.12); return; } shot(code.crack, 0.7 + 0.5 * v, 0.62 + Math.random() * 0.12); shot(code.crack, 0.5 * v, 0.95 + Math.random() * 0.2); tone(150, 62, 0.7 * v, 0.13); hiss(1200, 400, 0.8, 0.5 * v, 0.12); for (let i = 0; i < 5; i++) { const f = 210 + Math.random() * 190; tone(f, f * 0.7, 0.24 * v, 0.06, 'triangle', 0.3 + Math.random() * 0.6); } },
    // CAP CRUSHER's horn came off a train (noises.js). This is what the tank has, and what the truck makes do with until that is here: trumpets in a chord, the pitch swelling up as the air comes and sagging as it runs out
    horn(on) {
      if (trainHorn.on && !on) return void trainHorn.let_go(); if (on && truck !== 'tank' && truck && T.sound.real && ok() && trainHorn.here) return void trainHorn.press();
      if (horn) { const h = horn, t = now(); horn = null; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t + 0.03, 0.05); for (const o of h.o) { o.detune.cancelScheduledValues(t); o.detune.setTargetAtTime(-190, t, 0.08); o.stop(t + 0.5); } hiss(2600, 900, 0.7, 0.12 * T.sound.hits, 0.25); }
      if (!on || !ok()) return; const t = now(), g = ac.createGain(), low = ac.createBiquadFilter(), mid = ac.createBiquadFilter(), o = []; low.type = 'lowpass'; low.frequency.setValueAtTime(700, t); low.frequency.linearRampToValueAtTime(3600, t + 0.09); low.Q.value = 0.5; mid.type = 'peaking'; mid.frequency.value = 1150; mid.Q.value = 0.9; mid.gain.value = 7;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.85 * T.sound.hits, t + 0.05); g.gain.setTargetAtTime(0.74 * T.sound.hits, t + 0.2, 0.2); low.connect(mid).connect(g).connect(out);
      for (const [f, a] of [[155.6, 0.2], [311.1, 0.24], [370, 0.22], [415.3, 0.2], [493.9, 0.18], [622.3, 0.12]]) for (const side of [-1, 1]) { const q = ac.createOscillator(), v = ac.createGain(); q.type = 'sawtooth'; q.frequency.value = f; q.detune.setValueAtTime(-120, t); q.detune.linearRampToValueAtTime(side * (3 + Math.random() * 4), t + 0.08 + Math.random() * 0.04); v.gain.value = a * 0.5; q.connect(v).connect(low); q.start(t); o.push(q); }
      horn = { g, o };
    }, get honking() { return !!horn || trainHorn.on; }, bigHorn: trainHorn, bangs, stalks,
    // the fireworks: one going up, one going off, and a fountain
    rise(secs) { if (!ok()) return; const v = T.sound.hits, f = 1500 + Math.random() * 700; tone(f, f * 1.9, 0.045 * v, secs + 0.05, 'sine'); hiss(1800, 5200, 0.9, 0.14 * v, secs + 0.1); }, fizz(wait, secs) { if (ok()) hiss(4200, 6400, 0.6, 0.045 * T.sound.hits, secs, 'bandpass', wait); },
    bang(big, type, x, y, z) { if (!ok()) return; if (T.sound.real && x !== undefined && bangs.go(big, x, y, z)) return; const v = T.sound.hits * Math.min(1.2, 0.55 + big * 0.4); tone(150, 38, 0.6 * v, 0.34); hiss(1700, 110, 0.5, 0.7 * v, 0.42, 'lowpass'); hiss(4200, 1500, 0.7, 0.2 * v, 0.13); const n = type === 'willow' ? 26 : type === 'cap' ? 20 : 11; for (let i = 0; i < n; i++) hiss(3200 + Math.random() * 3600, 1900, 1.6, (0.05 + Math.random() * 0.12) * v * (1 - i / n * 0.6), 0.028, 'bandpass', 0.22 + Math.random() * (type === 'willow' ? 1.1 : 0.75)); },
    // a house: a wall going, the roof coming down on top of you, and the bits landing
    wall(v, { brick, inner, glass, burst } = {}) { if (burst && ok()) { const b = T.sound.hits; tone(74, 27, 0.55 * b, 0.42); hiss(2600, 180, 0.5, 0.4 * b, 0.38, 'lowpass'); shot(code.crack, 0.45 * b, 0.45); if (brick) for (let i = 1; i < 4; i++) setTimeout(() => shot(code.clatter, 0.3 * b, 0.5 + Math.random() * 0.25), i * 130); } if (!ok()) return; const q = (inner ? 0.55 : burst ? 0.75 : 1) * (0.55 + 0.5 * v) * T.sound.hits; if (!real(inner ? 'wood' : 'woodBig', 0.95 * q, 0.78 + Math.random() * 0.14)) { shot(code.crack, q, 0.6); hiss(1200, 300, 0.7, 0.5 * q, 0.2); } if (!inner) { if (brick) shot(code.clatter, 0.6 * q, 0.62); tone(92, 38, 0.6 * q, 0.24); hiss(700, 90, 0.6, 0.42 * q, 0.4, 'lowpass'); } if (glass) v8?.glass(); },
    rubble(v) { if (!ok()) return; v *= T.sound.hits; if (Math.random() < 0.3) real('wood', 0.3 * v, 0.7 + Math.random() * 0.3); else { const f = 150 + Math.random() * 190; tone(f, f * 0.66, 0.24 * v, 0.07, 'triangle'); hiss(900 + Math.random() * 500, 300, 0.8, 0.2 * v, 0.07); } },
    // timber tearing as something leans on it: a low split, a few dry snaps after it, and plaster going to crumbs
    crack(v, brick) { if (!ok()) return; v *= T.sound.hits; shot(code.crack, 0.75 * v, 0.34 + Math.random() * 0.22); if (Math.random() < 0.6) real('snap', 0.7 * v, 0.5 + Math.random() * 0.25); const f = 96 + Math.random() * 50; tone(f, f * 0.6, 0.32 * v, 0.2, 'triangle'); for (let i = 0; i < 4; i++) hiss(700 + Math.random() * 1500, 380, 2, 0.26 * v * Math.random(), 0.04, 'bandpass', 0.03 + Math.random() * 0.2); if (brick) shot(code.clatter, 0.35 * v, 0.5 + Math.random() * 0.2); },
    // tyres and chassis on a pile of it. spin = how fast the wheels turn on the spot
    grind(v, spin) { if (!ok()) return; const h = T.sound.hits; if (Math.random() < 0.3 + v * 0.4) shot(code.crack, (0.22 + 0.4 * v) * h, 0.4 + Math.random() * 0.35); if (Math.random() < 0.25) shot(code.clatter, (0.12 + 0.2 * v) * h, 0.5 + Math.random() * 0.4); const f = 80 + Math.random() * 60; tone(f, f * 0.62, (0.14 + 0.35 * v) * h, 0.13, 'triangle'); hiss(500 + Math.random() * 700, 260, 1.1, (0.16 + 0.25 * v + Math.min(0.2, spin * 0.03)) * h, 0.14); },
    // the roof. 0 = it groans and sags; 1 = the lot: a long rumble you feel, with beams, bricks and plaster going off in it
    collapse(step, near) {
      if (!ok()) return; const v = (0.3 + 0.5 * near) * T.sound.hits; if (!step) { for (let i = 0; i < 5; i++) { const f = 82 + Math.random() * 70; tone(f, f * (0.72 + Math.random() * 0.2), 0.17 * v, 0.34, 'sawtooth', i * 0.16); } real('snap', 0.6 * v, 0.42); setTimeout(() => shot(code.crack, 0.6 * v, 0.36), 420); return; }
      tone(58, 27, 0.85 * v, 1.5); tone(41, 24, 0.6 * v, 2.2); hiss(420, 60, 0.5, 0.95 * v, 2.3, 'lowpass'); hiss(1500, 240, 0.6, 0.35 * v, 1.5, 'bandpass', 0.05); real('woodBig', 0.95 * v, 0.6);
      for (let i = 0; i < 9; i++) setTimeout(() => { if (!ok()) return; const q = v * (1 - i / 12); i % 3 === 2 ? shot(code.clatter, 0.5 * q, 0.42 + Math.random() * 0.3) : shot(code.crack, 0.65 * q, 0.3 + Math.random() * 0.3); const f = 70 + Math.random() * 60; tone(f, f * 0.5, 0.4 * q, 0.22); }, 90 + i * 150 + Math.random() * 90);
    },
    creak(v) { if (!ok()) return; v *= T.sound.hits; for (let i = 0; i < 3; i++) tone(120 + Math.random() * 70, 88, 0.1 * v, 0.22, 'sawtooth', i * 0.13); real('snap', 0.45 * v, 0.6); },
    // a mailbox going: the tin box popping open, then a great flutter of paper coming down
    mail(v) { if (!ok()) return; if (!real('metal', (0.45 + 0.4 * v) * T.sound.hits, 1.3)) shot(code.bin, 0.3 + 0.3 * v, 1.75 + Math.random() * 0.2); tone(230, 120, 0.4 * v, 0.1, 'triangle'); shot(code.paper, 0.55 + 0.35 * v, 1.15); for (let i = 0; i < 9; i++) hiss(2600 + Math.random() * 1500, 1500, 0.8, (0.13 - i * 0.011) * (0.6 + 0.4 * v), 0.07 + Math.random() * 0.05, 'bandpass', 0.18 + i * 0.13 + Math.random() * 0.08); },
    // ---- the run. Real sounds from the main game (assets/audio), fetched once the page has its sound
    clip(name, vol = 1, rate = 1, max = 0) { if (!ok()) return; const f = CLIPS[name]; if (!f) return; const file = f[(Math.random() * f.length) | 0]; (clips[file] ||= fetch(`assets/audio/${file}`).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b))).then((b) => { const s = shot(b, vol, rate); if (max) { s.g.setValueAtTime(vol, now() + max * 0.7); s.g.linearRampToValueAtTime(0, now() + max); s.src.stop(now() + max + 0.05); } }).catch(() => { delete clips[file]; }); },
    chug(n) { for (let i = 0; i < n; i++) { setTimeout(() => api.clip('pop', 0.6), 40 + i * 620); setTimeout(() => api.clip('glug', 0.8, 1.25, 0.6), 110 + i * 620); } setTimeout(() => api.clip('burp', 0.9), 120 + n * 620); for (const q of ['door', 'flush', 'pee', 'run']) api.fetchClip(q); },
    fetchClip(name) { if (ac) for (const file of CLIPS[name]) clips[file] ||= fetch(`assets/audio/${file}`).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).catch(() => { delete clips[file]; }); },
    // a cap: a pop and a ding, a step higher for each one in the string
    cap(gold, n) { if (!ok()) return; const up = Math.pow(2, Math.min(14, n) / 12); hiss(1900, 700, 1.2, 0.34, 0.05); tone(520, 210, 0.4, 0.07, 'triangle'); if (!gold) { tone(1318 * up, 1318 * up, 0.17, 0.3, 'sine', 0.045); tone(2637 * up, 2637 * up, 0.07, 0.22, 'sine', 0.045); return; } [1047, 1319, 1568, 2093, 2637].forEach((f, i) => { tone(f, f, 0.2, 0.55, 'triangle', 0.05 + i * 0.085); tone(f * 2, f * 2, 0.07, 0.5, 'sine', 0.05 + i * 0.085); }); },
    stepUp(m) { if (!ok()) return; const f = 392 * Math.pow(2, Math.min(12, m * 1.4) / 12); tone(f, f * 1.5, 0.16, 0.12, 'square'); tone(f * 2, f * 3, 0.08, 0.14, 'triangle', 0.05); },
    // the end of a combo: money in the bank, or the air going out of it
    bank(why, big = 0) { if (!ok()) return; if (why === 'crash') { tone(220, 70, 0.45, 0.32, 'sawtooth'); hiss(900, 200, 0.7, 0.4, 0.3, 'lowpass'); return; } if (why === 'stall') { tone(330, 82, 0.3, 0.6, 'triangle'); tone(311, 78, 0.2, 0.6, 'sawtooth', 0.04); return; } if (why === 'stop') { tone(392, 330, 0.22, 0.16, 'triangle'); tone(294, 262, 0.22, 0.24, 'triangle', 0.13); return; } for (let i = 0; i < 3 + big * 4; i++) tone(1568 + i * 190, 1568 + i * 190, 0.13, 0.12, 'sine', i * 0.045); hiss(5200, 7200, 1.6, 0.1, 0.12); },
    // the start lights: a pip for each red one, a long high one for green
    // backing up: the tinny one on a go-kart, the lorry's on the truck, and something lower on the tank
    backing(what) { if (!ok()) return; const f = what === 'kart' ? 1480 : what === 'truck' || what === 'shaken' ? 1050 : what === 'flip' ? 1180 : 830; tone(f, f * 0.999, what === 'kart' ? 0.045 : 0.07, 0.34, 'square', 0); tone(f * 2, f * 2, 0.02, 0.3, 'sine', 0); },
    beep(k, go) { if (!ok()) return; tone(go ? 988 : 494, go ? 988 : 494, go ? 0.6 : 0.16, 0.12, 'square', 0); },
    stamp() { if (!ok()) return; tone(130, 52, 0.95, 0.14); hiss(1300, 320, 0.8, 0.55, 0.09, 'lowpass'); tone(880, 880, 0.12, 0.35, 'triangle', 0.09); tone(1175, 1175, 0.12, 0.45, 'triangle', 0.17); }, allDone() { if (!ok()) return; [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.2, 0.24, 'square', 0.28 + i * 0.1)); },
    urgent() { if (!ok()) return; for (let i = 0; i < 3; i++) { tone(740, 740, 0.24, 0.1, 'square', i * 0.2); tone(554, 554, 0.24, 0.1, 'square', i * 0.2 + 0.1); } }, click() { if (ok()) tone(700, 520, 0.12, 0.04, 'triangle'); }, tick(k) { if (ok()) tone(900 + 700 * k, 900 + 700 * k, 0.06, 0.025, 'square'); }, total(good) { if (!ok()) return; (good ? [523, 659, 784, 1047] : [392, 370, 349, 262]).forEach((f, i) => tone(f, f, 0.2, good ? 0.4 : 0.3, 'triangle', 0.75 + i * (good ? 0.07 : 0.16))); },
    flip() { if (ok()) { hiss(2200, 4200, 0.9, 0.16, 0.16); tone(1700, 2300, 0.05, 0.1, 'sine'); } }, land1() { if (ok()) { tone(2350, 2290, 0.1, 0.12, 'triangle'); hiss(3800, 2600, 1.4, 0.14, 0.05); } }, drip() { if (ok()) tone(900 + Math.random() * 500, 1700 + Math.random() * 500, 0.12, 0.05, 'sine'); },
    // a trash can going: the hollow bang, the lid off on its rim, paper, bottles
    // over = flattened, not hit
    bin(v, over) { if (!ok()) return; if (play(LIST.spill, (1 + 0.5 * v) * T.sound.hits, { big: true, key: 'spill' })) { if (!over && !play(LIST.canBody, (0.9 + 0.7 * v) * T.sound.hits, { big: true, key: 'can' })?.skipped && v > 0.35) play('trash_can_tumble', 0.8 * v * T.sound.hits, { delay: 0.35, big: true }); return; } const it = real('metal', (0.6 + 0.5 * v) * T.sound.hits, 0.85); shot(code.bin, (0.55 + 0.6 * v) * (it ? 0.45 : 1), 0.95 + Math.random() * 0.12); if (v > 0.5) real('bottles', 0.5 * v * T.sound.hits); shot(code.paper, 0.35 + 0.3 * v, 0.9 + Math.random() * 0.25); lidAt(0.32 + Math.random() * 0.2, 0.35 + 0.3 * v); for (let i = 0; i < 3 + v * 4; i++) clink(0.12 + Math.random() * 0.9, 0.12 + 0.12 * v); },
    // over it went: flat
    canCrush(v) { if (ok() && !play('trash_can_crush', (1.1 + 0.6 * v) * T.sound.hits, { big: true, secs: 0.95 })) api.knock('can', v); },
    // a tree: hit and still standing, a big one coming down (at = where; lean = onto another one), or left leaning on its neighbour
    treeHit(v) { return ok() && play(LIST.groan, (0.8 + 0.7 * Math.min(1, v)) * T.sound.hits, { big: true, key: 'groan' }); },
    treeDown(v, at, lean) {
      if (!ok()) return; const N = T.sound.hits; if (!play('tree_split', (1.2 + 0.4 * v) * N, { big: true, position: at })) { api.snap(v); api.knock('wood', v); return; }
      if (lean) play('tree_fall_lean', 3.4 * N, { big: true, cooldown: 1, position: at, delay: 0.15 }); else play(LIST.fall, 1.7 * N, { big: true, cooldown: 0.7, key: 'fall', position: at, offset: { tree_fall_big_01: 0.75, tree_fall_big_02: 0 } });
    },
    treeLean(at) { if (ok()) play('tree_creak_big', 1.5 * T.sound.hits, { position: at, cooldown: 2, big: true }); },
    snap(v) { if (!ok()) return; if (v < 0.45) { api.wild?.bush(3 + v * 20, { only: true, ...away() }); return; } if (play(LIST.branches, (0.8 + 0.6 * v) * T.sound.nature, { big: true, key: 'branches', secs: 1.7 })) return; if ( !real('snap', 1.1 * v * T.sound.nature, 0.8)) shot(code.crack, 0.9 * v * T.sound.nature, 0.9 + Math.random() * 0.25); }, rustle(v) { if (ok()) api.wild?.bush(v * 11, away()); },          // (something green, a little or a lot: wildsound.js)
    // into a bush, at that many metres a second; and standing in a hedge, this frame (k = 0 to 1)
    bush(v, o) { if (ok()) api.wild?.bush(v, { ...away(), ...o }); }, hedge(k, v) { api.wild?.hedge(k, v); },
    stones(v) { if (ok()) shot(code.clatter, 0.55 * v * T.sound.spray, 0.75 + Math.random() * 0.5); }, smash() { if (ok()) shot(code.gate, real('gate', 1.2 * T.sound.hits) ? 0.5 : 1.1); },
    // letting go of the turbo dumps its air: a quick fluttering sneeze
    release(b) { if (!ok() || b < 0.3) return; if (truck) return (truck === 'flip' ? v16 : v8)?.lift(b); const v = b * T.sound.turbo; for (let i = 0; i < 5; i++) hiss(3400 - i * 380, 1500 - i * 130, 1.1, 0.2 * v * (1 - i * 0.15), 0.055, 'bandpass', i * 0.047); hiss(2600, 700, 0.7, 0.12 * v, 0.3, 'bandpass', 0.02); },
    blow() { if (kart) { kart.clear(0.05); starter = revUp = null; } if (!ok()) return; shot(code.bang, real('blow', 1.1 * T.sound.hits) ? 0.7 : 1.15); const E = 0.3 + 0.7 * T.sound.engine, s = shot(code.sputter, 0); s.g.setValueAtTime(0, now()); s.g.setTargetAtTime(1.15 * E, now() + 0.1, 0.03); shot(code.steam, 0.5); },
    soda(heat) { if (!ok()) return; shot(code.fizz, 0.6); if (heat > 0.15) shot(code.steam, 0.12 + 0.4 * heat, 1.15); },
    splash(p, deep) { if (ok() && truck && truck !== 'tank' && api.wild && sfx.has('puddle_splash_big_01')) { if (p > 10 || (deep && p > 8)) api.wild.big(p, away()); else api.wild.small(p, away()); return; } if (ok() && !real(deep || p > 10 ? 'splashBig' : 'splash', (0.35 + 0.75 * clamp(p / 9)) * (deep || p > 10 ? 1 : 1.5) * T.sound.hits)) shot(code.splash, 0.35 + 0.75 * clamp(p / 9), 0.9 + Math.random() * 0.25); },
    land(p, surf) { if (!ok()) return; const v = clamp(p / 7); if (surf === 2) real('squelch', 0.5 + 0.6 * v, 0.75); shot(code.thud, 0.2 + v * 0.95, 1.12 - v * 0.16 + Math.random() * 0.06); if (p > 2) { const c = ac.createBufferSource(), g = ac.createGain(); c.buffer = code.chain; c.playbackRate.value = 1.15; g.gain.setValueAtTime(0.4 * v * T.sound.chain, now() + 0.02); g.gain.exponentialRampToValueAtTime(0.001, now() + 0.32); c.connect(g).connect(out); c.start(now() + 0.02, Math.random()); c.stop(now() + 0.36); } },
    bump(s) { if (!ok()) return; const v = clamp(s / 12); shot(code.thud, 0.15 + v * 0.4, 1.45 + Math.random() * 0.15); },
    // the kart into something that does not move. v: 1 = 20 mph. false = too gentle for a crash, or no recording: knock() does it
    crash(kind, v) {
      if (kind === 'bush') { api.bush(v * 8); return true; } if (!ok() || v < 0.3) return false; if (kind === 'pool') return real('splashBig', Math.min(1, 0.4 + v * 0.6) * T.sound.hits);
      if (!real(v > 1.1 ? 'crashBig' : v > 0.62 ? 'crashMid' : 'crashLow', Math.min(1.15, 0.45 + v * 0.6) * T.sound.hits)) return false;
      if (kind === 'tree' && api.treeHit(v)) return true; if (kind === 'wood' || kind === 'tree') real('wood', 0.6 * Math.min(1, v) * T.sound.hits, 0.8); if (kind === 'tree') hiss(3600, 2200, 0.5, 0.2 * Math.min(1, v), 0.5, 'bandpass', 0.1); if (kind === 'rock') shot(code.clatter, 0.5 * Math.min(1, v), 0.6); return true;
    },
    knock(kind, v) {
      if (kind === 'bush') { api.bush(v * 8); return; } if (!ok()) return; const torn = kind === 'chain' && v > 1; v = Math.min(1, v);
      { const h = T.sound.hits; if (kind === 'fence' && play(LIST.woodHit, (0.7 + 0.8 * v) * h, { key: 'woodHit' })) return; if (kind === 'fence') kind = 'wood'; if (kind === 'chain' && play(torn ? 'fence_smash_heavy' : 'fence_chain_hit', (0.7 + 0.8 * v) * h, { cooldown: 0.12 })) return;          // (fence_smash_heavy is a chain-link one, whatever its name says)
        if (kind === 'lid' && play('trash_can_lid_bang', 0.9 * v * h, { cooldown: 0.2, secs: 1.2 })) return;
        if (kind === 'can') { if (v > 0.62 ? play(LIST.canBody, (0.7 + 0.8 * v) * h, { big: true, key: 'can' }) : play(LIST.can, (0.4 + 1.1 * v) * h, { key: 'can', cooldown: 0.12 })) return; } }
      if (kind === 'lid') { lidAt(0, 0.28 * v); return; }
      if (kind === 'glass') { clink(0, 0.2 * v); return; }
      if (kind === 'paper') { hiss(3200, 1900, 0.6, 0.16 * v, 0.09); return; }
      if (kind === 'tin') { const f = 1150 * j(); tone(f, f * 0.96, 0.13 * v, 0.07, 'triangle'); hiss(3600, 2200, 1.4, 0.13 * v, 0.05); return; }
      if (kind === 'machine') { shot(code.clang, 0.35 + 0.75 * v, 0.92 + Math.random() * 0.16); return; }
      if (kind === 'stone' || kind === 'rock') { shot(code.clatter, (kind === 'rock' ? 0.75 : 0.45) * v, (kind === 'rock' ? 0.6 : 1) + Math.random() * 0.3); if (kind === 'rock') tone(130, 60, 0.7 * v, 0.12); return; }
      if (kind === 'gate' || kind === 'chain') { const it = v > 0.5 && real('link', 0.8 * v * T.sound.hits); shot(code.gate, (it ? 0.22 : 0.34) * v, 1.25 + Math.random() * 0.2); return; }
      if (kind === 'tree') { tone(120, 58, 0.9 * v, 0.14); hiss(700, 260, 0.9, 0.5 * v, 0.1); hiss(3600, 2200, 0.5, 0.2 * v, 0.5, 'bandpass', 0.1); return; }
      if (v > 0.3 && (kind === 'can' || kind === 'metal' || kind === 'sign') && real('metal', 0.75 * v * T.sound.hits, kind === 'can' ? 0.9 : 1.15)) return;
      if (v > 0.45 && kind === 'wood' && real('wood', 0.75 * v * T.sound.hits)) return;
      if (kind === 'can' || kind === 'metal' || kind === 'sign') { for (const f of [412, 633, 1011, 1487, 2130]) tone(f * j(), f * 0.985, 0.13 * v, 0.42, 'triangle'); hiss(2400, 1300, 0.7, 0.4 * v, 0.12); tone(140, 80, 0.4 * v, 0.1); }
      else if (kind === 'clay') { tone(880 * j(), 690, 0.3 * v, 0.07, 'triangle'); hiss(3000, 1700, 1.2, 0.32 * v, 0.06); }
      else if (kind === 'plastic') { tone(330 * j(), 210, 0.42 * v, 0.08, 'triangle'); hiss(1500, 700, 1, 0.25 * v, 0.06); }
      else if (kind === 'ball') { tone(230 * j(), 120, 0.6 * v, 0.13); hiss(900, 400, 1, 0.12 * v, 0.05); }
      else if (kind === 'pool') { tone(170, 85, 0.6 * v, 0.2); hiss(1800, 500, 0.6, 0.4 * v, 0.35); }
      else { tone(195 * j(), 105, 0.65 * v, 0.1, 'triangle'); hiss(1100, 400, 0.9, 0.5 * v, 0.09); hiss(2300, 1500, 2, 0.18 * v, 0.05, 'bandpass', 0.03); }
    },
    cloth() { if (ok()) { hiss(1500, 3200, 0.7, 0.3, 0.16); hiss(900, 500, 0.7, 0.2, 0.12, 'bandpass', 0.1); } },
  };
  return api;
}
