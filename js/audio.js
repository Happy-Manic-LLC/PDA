// Sound: sample playback with per-role variation, plus Web Audio synths
// for the creak, hook tick, flip, stings and slip.
import { T, SOUND_FILES, FILE_EXT } from './tuning.js';

const rand = (a, b) => a + Math.random() * (b - a);

export class Sound {
  constructor() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    this.out = this.ctx.createDynamicsCompressor();
    this.out.threshold.value = -2; this.out.knee.value = 1; this.out.ratio.value = 20;
    this.out.attack.value = 0.001; this.out.release.value = 0.12;
    this.drive = this._makeDrive(2.2);
    this.master = this.ctx.createGain();
    this.master.connect(this.out).connect(this.ctx.destination);
    // everything but the heartbeat goes through this bus, so a racing heart can muffle and pump the world
    this.muffle = this.ctx.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 20000; this.muffle.Q.value = 0.5;
    this.pump = this.ctx.createGain();
    this.bus = this.muffle; this.muffle.connect(this.pump).connect(this.master);
    this.heartBus = this.ctx.createGain(); this.heartBus.connect(this.master);
    this.heart = { file: null, slice: 0, lastAt: -9, intensity: 0 };
    this.buffers = {};
    this.last = {};
    this.noise = this._makeNoise(2);
    this.fizz = null;
    this.userVolume = 1;      // the player's own "Everything" volume (settings menu), on top of the tuned master
    this.onPop = null;     // called when a cap's gas or pop sounds (the radio dips out of the way)
  }

  async load(base) {
    const all = Object.entries(SOUND_FILES).flatMap(([role, names]) => names.map((n) => [n, FILE_EXT[role] || 'wav']));
    await Promise.all(all.map(async ([name, ext]) => {
      try {
        const ab = await (await fetch(/\.[a-z0-9]{3,4}$/i.test(name) ? `${base}/${name}` : `${base}/${name}.${ext}`)).arrayBuffer();     // (a name may carry its own ending)
        this.buffers[name] = await this.ctx.decodeAudioData(ab);
      } catch (e) { console.warn('Could not load sound', name, e); }
    }));
    // raw downloads (burps): skip the silent lead-in and bring every file to the same peak
    this.norm = {}; this.lead = {};
    for (const n of Object.entries(SOUND_FILES).filter(([r]) => FILE_EXT[r] === 'mp3' && r !== 'heart').flatMap(([, f]) => f)) {
      const b = this.buffers[n]; if (!b) continue;
      const d = b.getChannelData(0); let pk = 0, first = -1;
      for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; if (first < 0 && v > 0.03) first = i; }
      this.norm[n] = Math.min(6, 0.89 / (pk || 1));
      this.lead[n] = Math.max(0, first / b.sampleRate - 0.01);
    }
    // pop files vary a lot in loudness (rms -10 to -26 dB): bring the quiet ones up to match
    this.popNorm = {};
    for (const n of SOUND_FILES.pop) {
      const b = this.buffers[n]; if (!b) continue;
      const d = b.getChannelData(0); let s = 0;
      for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      const rms = Math.sqrt(s / d.length) || 1e-4;
      this.popNorm[n] = Math.min(4, Math.max(1, 0.2 / rms));
    }
    // heartbeat files: cut each into single lub-dubs so one plays per beat at any heart rate
    this.heartSlices = {};
    for (const n of SOUND_FILES.heart || []) {
      const b = this.buffers[n]; if (!b) continue;
      const d = b.getChannelData(0), win = Math.round(b.sampleRate * 0.01), env = [];
      let pk = 0;
      for (let i = 0; i < d.length; i += win) { let m = 0; for (let k = i; k < Math.min(i + win, d.length); k++) m = Math.max(m, Math.abs(d[k])); env.push(m); pk = Math.max(pk, m); }
      const starts = []; let above = false;
      env.forEach((v, i) => {
        const t = i * 0.01;
        if (!above && v > pk * 0.35) { above = true; if (!starts.length || t - starts[starts.length - 1] > 0.38) starts.push(t); }
        else if (above && v < pk * 0.12) above = false;
      });
      this.heartSlices[n] = starts.map((t, i) => ({ at: Math.max(0, t - 0.03), len: Math.min(0.8, (starts[i + 1] ?? b.duration) - t) }));
      this.norm[n] = Math.min(4, 0.89 / (pk || 1));
    }
    await this.loadRocketFiles(base);
  }
  // Recordings for the bottle rockets, if there are any: assets/audio/impacts/rockets.json lists them by role
  // (node tools/import-rockets.mjs writes it from the project's audio/impacts folder). A role with a file plays the
  // file; a role without one is made in code (fuse, launch, boom, crackle below).
  async loadRocketFiles(base) {
    let roles = {};
    try { const r = await fetch(`${base}/impacts/rockets.json?v=${Date.now()}`, { cache: 'no-store' }); if (r.ok) roles = (await r.json()).roles || {}; } catch { /* none */ }
    for (const [role, files] of Object.entries(roles)) {
      const names = [];
      for (const f of files) {
        const name = `impacts/${f.replace(/\.[a-z0-9]+$/i, '')}`;
        try { this.buffers[name] = await this.ctx.decodeAudioData(await (await fetch(`${base}/impacts/${f}`)).arrayBuffer()); names.push(name); }
        catch (e) { console.warn('Could not load rocket sound', f, e); }
      }
      if (names.length) SOUND_FILES[role] = names;
    }
  }

  _makeDrive(k) {
    const c = new Float32Array(1024);
    for (let i = 0; i < c.length; i++) { const x = (i / 511.5) - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    return c;
  }

  unlock() { if (this.ctx.state !== 'running') this.ctx.resume(); }

  _role(role) { return T.sound.roles[role] || { volume: 0.7, pitchVar: 0.05 }; }
  _gainNode(v) {
    const g = this.ctx.createGain();
    g.gain.value = v;
    g.connect(this.bus);
    this.master.gain.value = T.sound.master * this.userVolume;
    return g;
  }

  // Play a random enabled file for a role, never the same one twice in a row.
  // pan: -1 (left) to 1 (right), for something heard from one side of the room.
  play(role, { gain = 1, rate = 1, delay = 0, pan = 0 } = {}) {
    const r = this._role(role);
    const files = (SOUND_FILES[role] || []).filter((f) => r.files?.[f] !== false && this.buffers[f]);
    if (!files.length) return null;
    let pick = files[(Math.random() * files.length) | 0];
    if (files.length > 1 && pick === this.last[role]) pick = files[(files.indexOf(pick) + 1) % files.length];
    this.last[role] = pick;
    return this.playFile(pick, role, { gain, rate, delay, pan });
  }

  playFile(name, role, { gain = 1, rate = 1, delay = 0, pan = 0 } = {}) {
    const buf = this.buffers[name];
    if (!buf) return null;
    const r = this._role(role);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate * (1 + rand(-r.pitchVar, r.pitchVar));
    const g = this._gainNode(r.volume * gain * (this.norm?.[name] || 1));
    if (pan && this.ctx.createStereoPanner) { const pn = this.ctx.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, pan)) * 0.7; src.connect(pn); pn.connect(g); }
    else src.connect(g);
    src.start(this.ctx.currentTime + delay, this.lead?.[name] || 0);
    return { src, gain: g };
  }

  // Shuffle bag: every enabled file in a role plays once before any repeats,
  // and a new round never starts with the file that just played.
  _fromBag(role) {
    const r = this._role(role);
    const enabled = (SOUND_FILES[role] || []).filter((f) => r.files?.[f] !== false && this.buffers[f]);
    if (!enabled.length) return null;
    this.bags = this.bags || {};
    let bag = (this.bags[role] || []).filter((f) => enabled.includes(f));
    if (!bag.length) {
      bag = enabled.slice().sort(() => Math.random() - 0.5);
      if (bag.length > 1 && bag[0] === this.last[role]) bag.push(bag.shift());
    }
    const pick = bag.shift();
    this.bags[role] = bag;
    this.last[role] = pick;
    return pick;
  }

  // One pop, coloured differently every time: pitch, level and a random tone filter.
  _popVoice(name, { gain = 1, delay = 0, rate = 1 } = {}) {
    const buf = this.buffers[name];
    if (!buf) return;
    const r = this._role('pop');
    const tv = T.sound.popToneVar;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate * (1 + rand(-r.pitchVar, r.pitchVar));
    const tone = this.ctx.createBiquadFilter();
    if (Math.random() < 0.5) { tone.type = 'lowshelf'; tone.frequency.value = rand(150, 400); }
    else { tone.type = 'peaking'; tone.frequency.value = rand(700, 4500); tone.Q.value = rand(0.7, 2); }
    tone.gain.value = rand(-7, 7) * tv;
    const out = this._gainNode(r.volume * gain * (1 + rand(-0.15, 0.1) * tv));
    const pre = this.ctx.createGain();
    pre.gain.value = (this.popNorm?.[name] || 1) * T.sound.popDrive;
    const sh = this.ctx.createWaveShaper(); sh.curve = this.drive; sh.oversample = '2x';
    const post = this.ctx.createGain(); post.gain.value = 1 / Math.max(1, T.sound.popDrive * 0.6);
    src.connect(tone).connect(pre).connect(sh).connect(post).connect(out);
    src.start(t);
  }

  // The moment of opening: always a pop, never the same twice in a row,
  // sometimes with a second pop layered in. Optionally a longer "open" file instead.
  // Synth weight under every pop: a chest thump, a sharp click and the hollow "tok" of the bottle mouth.
  popPunch() {
    const r = this._role('punch');
    if (!r.volume) return;
    const t = this.ctx.currentTime;
    const p = 1 + rand(-r.pitchVar, r.pitchVar);
    const dest = this._gainNode(r.volume);
    // thump: pitch-dropping sine
    const o = this.ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(190 * p, t); o.frequency.exponentialRampToValueAtTime(48 * p, t + 0.11);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(1.0, t + 0.004);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(og).connect(dest); o.start(t); o.stop(t + 0.2);
    // click: very short bright transient
    this._noiseBurst(t, 0.008, 3200 * p, 0.8, 0.9, dest);
    this._noiseBurst(t, 0.02, 7000 * p, 0.7, 0.35, dest, 'highpass');
    // tok: hollow resonance of the mouth, falling slightly
    const k = this.ctx.createOscillator(); k.type = 'triangle';
    const kf = rand(620, 820) * p;
    k.frequency.setValueAtTime(kf, t); k.frequency.exponentialRampToValueAtTime(kf * 0.72, t + 0.07);
    const kg = this.ctx.createGain();
    kg.gain.setValueAtTime(0.0001, t); kg.gain.exponentialRampToValueAtTime(0.45, t + 0.003);
    kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    k.connect(kg).connect(dest); k.start(t); k.stop(t + 0.12);
  }

  // The seal breaking: a sharp pssst of gas that drops in pitch as the pressure goes.
  sealHiss() {
    this.onPop?.();
    const r = this._role('psst');
    if (r.volume) {
      const t = this.ctx.currentTime;
      const p = 1 + rand(-r.pitchVar, r.pitchVar);
      const dest = this._gainNode(r.volume);
      const len = rand(0.55, 0.8);
      const s = this.ctx.createBufferSource(); s.buffer = this.noise;
      const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800 * p; hp.Q.value = 0.7;
      const pk = this.ctx.createBiquadFilter(); pk.type = 'peaking'; pk.Q.value = 1.2; pk.gain.value = 9;
      pk.frequency.setValueAtTime(7500 * p, t); pk.frequency.exponentialRampToValueAtTime(3800 * p, t + len);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.9, t + 0.012);
      g.gain.setValueAtTime(0.9, t + 0.07);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      s.connect(hp).connect(pk).connect(g).connect(dest);
      s.start(t, Math.random() * 0.5, len + 0.05);
      this._noiseBurst(t, 0.015, 5200 * p, 1.5, 0.7, dest);   // the tick of the seal letting go
    }
    this.play('hiss', { gain: 0.9 });
  }

  popOpen({ delay = 0 } = {}) {
    if (delay > 0.005) { setTimeout(() => this.popOpen(), delay * 1000); return; }
    this.onPop?.();
    this.popPunch();
    if (Math.random() < T.sound.openChance && this.play('open')) return;
    const a = this._fromBag('pop');
    if (a) {
      this._popVoice(a);
      if (Math.random() < T.sound.popLayerChance) {
        const others = SOUND_FILES.pop.filter((f) => f !== a && T.sound.roles.pop.files?.[f] !== false && this.buffers[f]);
        if (others.length) this._popVoice(others[(Math.random() * others.length) | 0], { gain: rand(0.35, 0.55), delay: rand(0, 0.012), rate: rand(0.85, 1.2) });
      }
    }
    if (T.sound.hissWithPop) this.play('hiss', { delay: 0.015, gain: 0.7 });
  }

  // ---------- fizz loop with crossfade ----------
  startFizz(level = 1) {
    this.stopFizz(0.05);
    const r = this._role('fizz');
    const name = (SOUND_FILES.fizz).find((f) => r.files?.[f] !== false && this.buffers[f]);
    if (!name) return;
    const buf = this.buffers[name];
    const out = this._gainNode(0);
    const now = this.ctx.currentTime;
    out.gain.setValueAtTime(0, now);
    out.gain.linearRampToValueAtTime(r.volume * level, now + 0.25);
    const hold = Math.max(0.5, T.sound.fizzSeconds);
    out.gain.setValueAtTime(r.volume * level, now + hold);
    out.gain.exponentialRampToValueAtTime(0.0001, now + hold + 2.5);
    const xf = Math.min(0.5, buf.duration * 0.25);
    const step = buf.duration - xf;
    const sources = [];
    let t = now;
    const end = now + hold + 2.6;
    while (t < end) {
      const s = this.ctx.createBufferSource();
      s.buffer = buf;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + xf);
      g.gain.setValueAtTime(1, t + step);
      g.gain.linearRampToValueAtTime(0, t + buf.duration);
      s.connect(g).connect(out);
      s.start(t);
      s.stop(t + buf.duration);
      sources.push(s);
      t += step;
    }
    this.fizz = { out, sources };
  }
  stopFizz(fade = 0.4) {
    if (!this.fizz) return;
    const { out, sources } = this.fizz;
    const now = this.ctx.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setValueAtTime(out.gain.value, now);
    out.gain.linearRampToValueAtTime(0, now + fade);
    sources.forEach((s) => { try { s.stop(now + fade + 0.05); } catch {} });
    this.fizz = null;
  }

  // ---------- synths ----------
  _makeNoise(sec) {
    const b = this.ctx.createBuffer(1, this.ctx.sampleRate * sec, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  _noiseBurst(t, dur, freq, q, peak, dest, type = 'bandpass') {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(dest);
    s.start(t, Math.random() * 1.5, dur + 0.02);
    return f;
  }
  _ping(t, freq, dur, peak, dest, type = 'sine') {
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + dur + 0.02);
    return o;
  }

  // One grain of metal-under-stress. tension 0..1, loud 0..1.
  creak(tension, loud = 1) {
    const r = this._role('creak');
    const t = this.ctx.currentTime;
    const dest = this._gainNode(r.volume * loud);
    const p = 1 + rand(-r.pitchVar, r.pitchVar);
    const f = (600 + 2200 * tension + rand(-150, 150)) * p;
    this._noiseBurst(t, rand(0.008, 0.02), f, 5 + 10 * tension, 0.5, dest);
    this._ping(t, f * 1.9, rand(0.03, 0.07), 0.05 + 0.08 * tension, dest);
    this._ping(t, f * 3.1, rand(0.02, 0.05), 0.03 * tension, dest);
    // low "groan" body underneath when the cap is close to giving
    if (tension > 0.6) this._ping(t, 140 + 90 * tension, 0.06, 0.08 * (tension - 0.6) * 2.5, dest, 'triangle');
  }

  // Click when the opener catches the cap edge.
  hook() {
    const r = this._role('hook');
    const t = this.ctx.currentTime;
    const dest = this._gainNode(r.volume);
    const p = 1 + rand(-r.pitchVar, r.pitchVar);
    this._noiseBurst(t, 0.012, 3200 * p, 3, 0.6, dest);
    this._ping(t, 2350 * p, 0.09, 0.12, dest);
    this._ping(t, 5100 * p, 0.05, 0.05, dest);
  }

  // The digital pet wants feeding: two thin pips (happy = a little rising tune).
  beep(happy = false, vol = 1) {
    const t = this.ctx.currentTime, dest = this._gainNode(0.1 * vol);
    if (happy) [1568, 1976, 2637].forEach((f, i) => this._ping(t + i * 0.09, f, 0.08, 0.5, dest, 'square'));
    else { this._ping(t, 2093, 0.06, 0.5, dest, 'square'); this._ping(t + 0.12, 2093, 0.06, 0.5, dest, 'square'); }
  }

  // ---------- the digital pet: little chiptune noises, all made here from square waves ----------
  // They share one output, so a pop or a cap being read can cut them off (petHush).
  _petDest() {
    if (!this.petOut) { this.petOut = this.ctx.createGain(); this.petOut.connect(this.bus); }
    const r = this._role('pet'), t = this.ctx.currentTime;
    this.petOut.gain.cancelScheduledValues(t); this.petOut.gain.setValueAtTime(r.volume * 0.2, t);
    this.master.gain.value = T.sound.master * this.userVolume;
    return this.petOut;
  }
  // one chip note: from f0 to f1 over dur seconds, with a wobble of `vib` Hz either way if asked
  _chip(t, f0, f1, dur, peak, dest, type = 'square', vib = 0, vibHz = 7) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    if (vib > 0) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vibHz; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    g.gain.setValueAtTime(peak, t + Math.max(0.01, dur - 0.03)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.03);
  }
  // kind: chirp (two polite notes), rumble (a tiny tummy), whine (a falling note), wail (off key), trombone (wah wah
  // wah waaah), funeral (the start of the funeral march), jingle (back to life). Returns how long it lasts, in seconds.
  pet(kind) {
    const d = this._petDest(), t = this.ctx.currentTime + 0.02;
    const n = (f0, at, dur, pk = 0.5, f1 = f0, type = 'square', vib = 0) => this._chip(t + at, f0, f1, dur, pk, d, type, vib);
    switch (kind) {
      case 'chirp': n(1319, 0, 0.07); n(1760, 0.1, 0.09); return 0.25;
      case 'rumble': for (let i = 0; i < 7; i++) n(70 + Math.random() * 60, i * 0.075, 0.07, 0.8, 55 + Math.random() * 40); n(160, 0.56, 0.12, 0.4, 90); return 0.75;
      case 'whine': n(1500, 0, 0.7, 0.45, 520, 'square', 30); return 0.75;
      case 'wail': n(620, 0, 0.35, 0.4, 990, 'square', 14); n(990, 0.35, 0.65, 0.4, 470, 'square', 40); n(655, 0, 0.35, 0.25, 1040); n(1040, 0.35, 0.65, 0.25, 500); return 1.05;
      case 'trombone': { let at = 0; [[233, 0.3], [220, 0.3], [208, 0.3], [196, 0.9]].forEach(([f, dur], i) => { n(f, at, dur * 0.95, 0.5, i === 3 ? f * 0.94 : f * 0.985, 'square', i === 3 ? 7 : 0); at += dur; }); return at; }
      case 'funeral': { const B = 233.08, Db = 277.18, C = 261.63; let at = 0; for (const [f, dur] of [[B, 0.56], [B, 0.42], [B, 0.14], [B, 0.56], [Db, 0.42], [C, 0.14], [C, 0.42], [B, 0.14], [B, 0.7]]) { n(f, at, dur * 0.9, 0.5); n(f / 2, at, dur * 0.9, 0.3, f / 2, 'triangle'); at += dur; } return at; }
      case 'jingle': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => n(f, i * 0.07, 0.09, 0.45)); n(2093, 0.46, 0.22, 0.35); return 0.75;
    }
    return 0;
  }
  // a pop, or a cap being read: whatever the pet was playing stops at once
  petHush() { if (this.petOut) { const t = this.ctx.currentTime; this.petOut.gain.cancelScheduledValues(t); this.petOut.gain.setTargetAtTime(0, t, 0.012); } }

  // Swish when you flip the cap over.
  flip() {
    const r = this._role('flip');
    const t = this.ctx.currentTime;
    const dest = this._gainNode(r.volume);
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(3500, t + 0.18);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random(), 0.3);
    this._ping(t + 0.02, 1800, 0.2, 0.05, dest);
  }

  // Sad trombone-ish two-note "nope" for a losing cap.
  lose() {
    const r = this._role('lose');
    const t = this.ctx.currentTime;
    const dest = this._gainNode(r.volume * 0.5);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(dest);
    const notes = [[392, 0, 0.16], [330, 0.2, 0.42]];
    for (const [freq, at, dur] of notes) {
      const o = this.ctx.createOscillator(); o.type = 'square';
      o.frequency.setValueAtTime(freq, t + at);
      if (dur > 0.3) o.frequency.linearRampToValueAtTime(freq * 0.94, t + at + dur);
      const vib = this.ctx.createOscillator(); vib.frequency.value = 7;
      const vg = this.ctx.createGain(); vg.gain.value = dur > 0.3 ? 6 : 0;
      vib.connect(vg).connect(o.frequency);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(0.18, t + at + 0.02);
      g.gain.setValueAtTime(0.18, t + at + dur - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
      o.connect(g).connect(lp);
      o.start(t + at); o.stop(t + at + dur + 0.05); vib.start(t + at); vib.stop(t + at + dur + 0.05);
    }
  }

  // Bright arpeggio for a winning cap.
  win() {
    const r = this._role('win');
    const t = this.ctx.currentTime;
    const dest = this._gainNode(r.volume * 0.45);
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      this._ping(t + i * 0.07, f, 0.35, 0.25, dest, 'square');
      this._ping(t + i * 0.07, f * 2, 0.25, 0.08, dest, 'sine');
    });
  }

  // After a bottle is finished: sometimes a burp, never the same file twice in a row.
  maybeBurp(delay = 0.3, chance = T.sound.burpChance) {
    if (Math.random() >= chance) return false;
    return this.burp(delay);
  }
  // a burp, unless one only just happened
  burp(delay = 0) {
    const t = this.ctx.currentTime + delay;
    if (t - (this.lastBurp ?? -9) < 2.5) return false;
    const name = this._fromBag('burp');
    if (!name) return false;
    this.lastBurp = t;
    this.playFile(name, 'burp', { delay });
    return true;
  }

  // Opener knocking the glass: a bright ring. where 0 = body (lower), 1 = neck (higher);
  // strength 0..1 from how fast it hit; full bottles ring duller than empties.
  ding(where = 0.5, strength = 1, full = true) {
    const r = this._role('ding');
    if (!r.volume) return;
    const t = this.ctx.currentTime;
    const p = 1 + rand(-r.pitchVar, r.pitchVar);
    const dest = this._gainNode(r.volume * (0.35 + 0.65 * strength));
    const f = (1350 + 1500 * where) * (full ? 1 : 1.18) * p;
    const ring = full ? 0.35 : 0.7;   // liquid damps the glass
    this._ping(t, f, ring, 0.32, dest);
    this._ping(t, f * 2.32, ring * 0.55, 0.16, dest);
    this._ping(t, f * 4.25, ring * 0.3, 0.07, dest);
    this._ping(t, f * 0.5, ring * 0.4, 0.05 * (full ? 1 : 0.4), dest, 'triangle');
    this._noiseBurst(t, 0.006, 6500 * p, 1.2, 0.35 * strength, dest);   // the metal tick of contact
  }

  // Deposit / cash tick: a small two-note coin.
  coin(big = false) {
    const r = this._role('coin');
    const t = this.ctx.currentTime;
    const dest = this._gainNode(r.volume * (big ? 1.2 : 1));
    const p = 1 + rand(-r.pitchVar, r.pitchVar);
    this._ping(t, 1976 * p, 0.09, 0.22, dest, 'square');
    this._ping(t + 0.07, 2637 * p, big ? 0.45 : 0.3, 0.2, dest, 'square');
    this._ping(t + 0.07, 5274 * p, 0.2, 0.05, dest);
    this._noiseBurst(t, 0.01, 6000, 2, 0.25, dest);
  }

  // A new six-pack dropped on the desk: cardboard thud and a rattle of glass.
  pack() {
    const r = this._role('pack');
    const t = this.ctx.currentTime;
    const dest = this._gainNode(r.volume);
    const o = this.ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.9, t + 0.006);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(og).connect(dest); o.start(t); o.stop(t + 0.25);
    this._noiseBurst(t, 0.09, 380, 0.8, 0.6, dest, 'lowpass');
    for (let i = 0; i < 5; i++) this.play('clunk', { gain: 0.18 + Math.random() * 0.15, rate: 1.1 + Math.random() * 0.4, delay: 0.03 + i * rand(0.03, 0.06) });
  }

  // Opener skidding off the cap: scrape + clank.
  // How hard the heart is pounding, 0..1: muffles the rest of the mix (smoothly).
  setHeartIntensity(x) {
    this.heart.intensity = x;
    const f = 20000 * Math.pow(0.07, T.sound.heartMuffle * x);
    this.muffle.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.4);
  }

  // One heartbeat (lub-dub), cut to fit the beat. The same file is kept for a whole racing spell.
  heartbeat(bpm) {
    // 'floor' keeps the beat audible whenever the heart monitor is up: you time your pops to it
    const x = this.heart.intensity, floor = this.heart.floor || 0;
    if ((x <= 0.001 && floor <= 0) || this.ctx.state !== 'running') return;
    const r = this._role('heart'), t = this.ctx.currentTime, h = this.heart;
    if (!h.file || t - h.lastAt > 4 || r.files?.[h.file] === false) { h.file = this._fromBag('heart'); h.slice = 0; }
    h.lastAt = t;
    const slices = h.file && this.heartSlices?.[h.file];
    if (!slices || !slices.length) return;
    const sl = slices[h.slice++ % slices.length];
    const beat = 60 / Math.max(40, bpm);
    const rate = (1 + 0.1 * x) * (1 + rand(-r.pitchVar, r.pitchVar));
    const dur = Math.min(sl.len + 0.03, beat * 0.95 * rate) / rate;
    const src = this.ctx.createBufferSource(); src.buffer = this.buffers[h.file]; src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    const v = r.volume * (this.norm[h.file] || 1) * Math.max(0.05 + 0.5 * x * x, floor);   // barely there at first
    g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(g).connect(this.heartBus);
    src.start(t, sl.at, dur * rate + 0.01);
    // the world ducks a little on every thump
    const dip = 1 - T.sound.heartPump * x;
    this.pump.gain.cancelScheduledValues(t);
    this.pump.gain.setValueAtTime(this.pump.gain.value, t);
    this.pump.gain.linearRampToValueAtTime(dip, t + 0.04);
    this.pump.gain.setTargetAtTime(1, t + 0.08, 0.12);
  }

  // A random file of a role, cut to at most maxDur seconds with a fade at the end.
  clip(role, { delay = 0, maxDur = 4, fade = 0.6, gain = 1, rate = 1 } = {}) {
    const v = this.play(role, { delay, gain, rate });
    if (!v) return 0;
    const t = this.ctx.currentTime + delay;
    const len = Math.min(maxDur, (v.src.buffer.duration - (this.lead?.[this.last[role]] || 0)) / v.src.playbackRate.value);
    const g0 = v.gain.gain.value;
    v.gain.gain.setValueAtTime(g0, t + Math.max(0, len - fade));
    v.gain.gain.linearRampToValueAtTime(0.0001, t + len);
    v.src.stop(t + len + 0.05);
    return len;
  }

  // Running down the hall, then the door slams. Returns when (s) the door shuts.
  // Uses the running and door files; falls back to synth thumps and a clunk if they're off.
  footsteps(n = 7, delay = 0) {
    const hurry = n > 7 ? 1.25 : 1;
    const runLen = this.clip('run', { delay, maxDur: 2.2 / hurry, fade: 0.2, rate: hurry });
    if (runLen) {
      const doorAt = delay + runLen - 0.05;
      if (!this.play('door', { delay: doorAt })) this.play('clunk', { delay: doorAt, rate: 0.55, gain: 1.2 });
      return doorAt;
    }
    const r = this._role('steps');
    const dest = this._gainNode(r.volume);
    let t = this.ctx.currentTime + delay;
    for (let i = 0; i < n; i++) {
      const p = 1 + rand(-r.pitchVar, r.pitchVar), side = i % 2 ? 1 : 0.85;
      this._ping(t, 62 * p * side, 0.11, 0.55, dest, 'sine');
      this._noiseBurst(t, 0.05, 420 * p, 1.2, 0.25, dest, 'lowpass');
      t += Math.max(0.16, 0.3 - i * 0.02);
    }
    if (!this.play('door', { delay: t - this.ctx.currentTime })) this.play('clunk', { delay: t - this.ctx.currentTime, rate: 0.55, gain: 1.2 });   // the door
    return t - this.ctx.currentTime;
  }

  // Shifting in the chair: fabric swish and a little creak.
  squirm() {
    const r = this._role('squirm');
    const t = this.ctx.currentTime;
    const dest = this._gainNode(r.volume);
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(rand(500, 800), t); f.frequency.exponentialRampToValueAtTime(rand(1200, 1800), t + 0.35);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random(), 0.5);
    const c = this.ctx.createOscillator(); c.type = 'sawtooth';
    c.frequency.setValueAtTime(rand(110, 150), t + 0.15); c.frequency.linearRampToValueAtTime(rand(80, 100), t + 0.4);
    const cf = this.ctx.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 700; cf.Q.value = 3;
    const cg = this.ctx.createGain(); cg.gain.setValueAtTime(0.0001, t + 0.15); cg.gain.exponentialRampToValueAtTime(0.12, t + 0.2); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    c.connect(cf).connect(cg).connect(dest); c.start(t + 0.15); c.stop(t + 0.45);
  }

  // is this a role with sound files (and not a synth)?
  has(role) { return !!(SOUND_FILES[role] && SOUND_FILES[role].length); }

  // loop a role's first enabled file until you call stop() on what this returns (null if it has none)
  loop(role, { gain = 1, fadeIn = 0.15 } = {}) {
    const r = this._role(role);
    const name = (SOUND_FILES[role] || []).find((f) => r.files?.[f] !== false && this.buffers[f]);
    if (!name) return null;
    const src = this.ctx.createBufferSource(); src.buffer = this.buffers[name]; src.loop = true;
    const g = this._gainNode(0), t = this.ctx.currentTime;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(r.volume * gain, t + fadeIn);
    src.connect(g); src.start(t);
    return {
      stop: (fade = 0.3) => {
        const n = this.ctx.currentTime;
        g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + fade);
        src.stop(n + fade + 0.05);
      },
    };
  }

  // a cap spinning through the air for dur seconds: a rising whoosh, chopped by the spin
  whoosh(speed = 1, dur = 0.4) {
    const r = this._role('whoosh'), t = this.ctx.currentTime, dest = this._gainNode(r.volume);
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.5;
    f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(2600 + 1200 * speed, t + dur * 0.3); f.frequency.exponentialRampToValueAtTime(700, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02);
    const am = this.ctx.createGain(); am.gain.value = 0.7;
    const lfo = this.ctx.createOscillator(); lfo.frequency.setValueAtTime(36, t); lfo.frequency.linearRampToValueAtTime(22, t + dur);
    const lg = this.ctx.createGain(); lg.gain.value = 0.3; lfo.connect(lg).connect(am.gain);
    s.connect(f).connect(am).connect(g).connect(dest); s.start(t, Math.random(), dur + 0.05);
    lfo.start(t); lfo.stop(t + dur + 0.1);
  }
  // a missed cap: it tinks off something and rattles to a stop
  clatter() {
    const r = this._role('clatter'), dest = this._gainNode(r.volume), p = 1 + rand(-r.pitchVar, r.pitchVar);
    let t = this.ctx.currentTime + 0.02, gap = rand(0.09, 0.13), peak = 0.3;
    for (let i = 0; i < 6; i++) {
      this._ping(t, (3900 + rand(-500, 500)) * p, 0.05, peak, dest, 'triangle');
      this._ping(t, (6100 + rand(-600, 600)) * p, 0.03, peak * 0.5, dest);
      this._noiseBurst(t, 0.025, 5200, 1.5, peak * 0.6, dest, 'highpass');
      t += gap; gap *= 0.68; peak *= 0.72;
    }
  }
  // ---------- the BACKYARD ARSENAL (js/arsenal.js) ----------
  // the RAPID CAPPER: one turn of the ratchet as a cap goes (a hard tick, a spring, a faint rattle of caps in the drum)
  ratchet(loud = 1) {
    const r = this._role('clatter'), dest = this._gainNode(r.volume * loud), t = this.ctx.currentTime + 0.005, p = rand(0.92, 1.1);
    this._noiseBurst(t, 0.018, 3200 * p, 3, 0.55, dest, 'bandpass');
    this._ping(t, 1450 * p, 0.03, 0.22, dest, 'square');
    this._noiseBurst(t + 0.03, 0.03, 6200 * p, 1.2, 0.14, dest, 'highpass');
    this._ping(t + 0.035, 4200 * p, 0.04, 0.09, dest, 'triangle');
  }
  // a shaken bottle's cap blowing off and the foam coming out: a pop, then a wet rushing hiss (power 0-1)
  foamBurst(power = 1) {
    const r = this._role('thud'), dest = this._gainNode(r.volume), t = this.ctx.currentTime;
    this._noiseBurst(t, 0.05, 2400, 1, 0.8, dest, 'bandpass');
    this._ping(t, 180, 0.12, 0.45, dest, 'sine');
    const f = this._noiseBurst(t + 0.03, 0.6 + 0.8 * power, 4200, 0.7, 0.32 + 0.25 * power, dest, 'bandpass');
    f.frequency.setValueAtTime(5200, t + 0.03); f.frequency.exponentialRampToValueAtTime(1400, t + 0.7 + 0.8 * power);
    for (let i = 0; i < 7; i++) this._noiseBurst(t + 0.15 + i * rand(0.05, 0.11), 0.05, 900 + rand(-200, 300), 2, 0.18 * (1 - i / 8), dest, 'bandpass');     // (splats)
  }
  // electricity shorting out: a crackling buzz that dies
  zap(dur = 0.5) {
    const r = this._role('thud'), dest = this._gainNode(r.volume * 0.9), t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(55, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
    for (let i = 0; i < 14; i++) this._noiseBurst(t + rand(0, dur), rand(0.008, 0.03), rand(2500, 7000), 1.5, rand(0.15, 0.45), dest, 'bandpass');
  }
  // glass going: a sharp crack, then the pieces ringing as they scatter
  shards() {
    const r = this._role('shards'), dest = this._gainNode(r.volume), p = 1 + rand(-r.pitchVar, r.pitchVar);
    const t0 = this.ctx.currentTime + 0.005;
    this._noiseBurst(t0, 0.05, 6500, 0.8, 0.5, dest, 'highpass');
    this._noiseBurst(t0, 0.2, 9000, 0.7, 0.2, dest, 'highpass');
    for (let i = 0; i < 16; i++) {
      const dt = Math.pow(Math.random(), 1.6) * 0.55, k = 1 - dt / 0.6, t = t0 + dt;
      const f = (3200 + Math.pow(Math.random(), 1.4) * 7800) * p;
      this._ping(t, f, rand(0.05, 0.16), 0.03 + 0.15 * k, dest);
      if (Math.random() < 0.5) this._ping(t, f * 1.52, 0.05, 0.01 + 0.07 * k, dest, 'triangle');
      if (i % 4 === 0) this._noiseBurst(t, 0.02, 7000, 2, 0.02 + 0.1 * k, dest, 'highpass');
    }
  }
  // air leaving the blow-up chair: a long hiss that sags, with a rubbery flutter towards the end
  deflate(dur = 1.8) {
    const r = this._role('deflate'), t = this.ctx.currentTime + 0.05, dest = this._gainNode(r.volume);
    const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1;
    f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(1100, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.42, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const am = this.ctx.createGain(); am.gain.value = 0.75;
    const lfo = this.ctx.createOscillator(); lfo.type = 'triangle'; lfo.frequency.setValueAtTime(16, t); lfo.frequency.exponentialRampToValueAtTime(5, t + dur);
    const lg = this.ctx.createGain(); lg.gain.setValueAtTime(0.02, t); lg.gain.linearRampToValueAtTime(0.25, t + dur);
    lfo.connect(lg).connect(am.gain);
    s.connect(f).connect(am).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.1);
    lfo.start(t); lfo.stop(t + dur + 0.1);
  }
  // hitting the blow-up chair
  boing() {
    const r = this._role('boing'), t = this.ctx.currentTime, dest = this._gainNode(r.volume);
    const o = this.ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.08); o.frequency.exponentialRampToValueAtTime(110, t + 0.45);
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 18; const lg = this.ctx.createGain(); lg.gain.value = 25; lfo.connect(lg).connect(o.frequency);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g).connect(dest); o.start(t); o.stop(t + 0.55); lfo.start(t); lfo.stop(t + 0.55);
  }
  // a soft hit (bed, poster, wall): low thump; hard = a bit brighter
  thud(hard = 0) {
    const r = this._role('thud'), t = this.ctx.currentTime, dest = this._gainNode(r.volume);
    this._ping(t, 90 + 60 * hard, 0.12, 0.6, dest, 'sine');
    this._noiseBurst(t, 0.07, 500 + 1500 * hard, 1, 0.35, dest, 'lowpass');
  }

  // a fly buzzing round the room: returns { set(pan, loud), stop() }
  buzz() {
    const r = this._role('buzz'), t = this.ctx.currentTime, ctx = this.ctx;
    const out = ctx.createGain(); out.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 175 + Math.random() * 30;
    const wob = ctx.createOscillator(); wob.frequency.value = 5.5; const wg = ctx.createGain(); wg.gain.value = 18; wob.connect(wg).connect(o.frequency);
    const am = ctx.createGain(); am.gain.value = 0.6; const flap = ctx.createOscillator(); flap.frequency.value = 38; const fg = ctx.createGain(); fg.gain.value = 0.4;
    flap.connect(fg).connect(am.gain);
    const lp = ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 900; lp.Q.value = 0.8;
    o.connect(am).connect(lp).connect(out);
    (pan ? out.connect(pan).connect(this._gainNode(r.volume)) : out.connect(this._gainNode(r.volume)));
    o.start(t); wob.start(t); flap.start(t);
    return {
      set: (p, loud) => {
        const now = ctx.currentTime;
        out.gain.setTargetAtTime(0.35 * loud, now, 0.05);
        if (pan) pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, p)), now, 0.05);
        o.frequency.setTargetAtTime(170 + 60 * loud + Math.random() * 20, now, 0.08);
      },
      stop: () => {
        const now = ctx.currentTime;
        out.gain.setTargetAtTime(0, now, 0.04);
        for (const n of [o, wob, flap]) n.stop(now + 0.3);
      },
    };
  }
  // a fly swatted: a wet little splat
  splat() {
    const r = this._role('thud'), t = this.ctx.currentTime, dest = this._gainNode(r.volume);
    this._noiseBurst(t, 0.09, 1800, 0.8, 0.5, dest, 'bandpass');
    this._ping(t, 260, 0.08, 0.3, dest, 'triangle');
  }

  // a balloon going: a sharp crack with a little thump under it. pan: -1 (left) to 1 (right)
  // a balloon popped (sad: the sad one, which also lets out a little whine). The files (Tab > Sound > Balloon pop) if
  // any are on, else one made here.
  balloonPop(pan = 0, sad = false) {
    if (sad) this.play('balloonSad', { pan, delay: 0.04 });
    if (this.play('balloonPop', { pan })) return;
    const r = this._role('bang'), ctx = this.ctx, t = ctx.currentTime, p = 1 + rand(-0.12, 0.12);
    let dest = this._gainNode(r.volume);
    if (ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, pan)) * 0.7; pn.connect(dest); dest = pn; }
    this._noiseBurst(t, 0.045, 2600 * p, 0.5, 1.1, dest, 'bandpass');
    this._noiseBurst(t, 0.02, 6000, 0.8, 0.7, dest, 'highpass');
    this._ping(t, 180 * p, 0.07, 0.5, dest, 'sine');
  }
  // paper being crushed (a paper airplane, a parachute folding up)
  crumple(loud = 1) {
    const r = this._role('crumple'), dest = this._gainNode(r.volume * loud);
    let t = this.ctx.currentTime;
    for (let i = 0; i < 7; i++) { this._noiseBurst(t, rand(0.015, 0.04), rand(2500, 6500), 1.2, rand(0.2, 0.5), dest, 'bandpass'); t += rand(0.012, 0.045); }
  }
  // a plastic toy landing on wood: a few hollow clicks, closer together each time (loud, clicks: a second, smaller bounce)
  plastic(loud = 1, clicks = 4) {
    const r = this._role('plastic'), dest = this._gainNode(r.volume * loud), p = 1 + rand(-r.pitchVar, r.pitchVar);
    let t = this.ctx.currentTime, gap = 0.1, peak = 0.4;
    for (let i = 0; i < clicks; i++) {
      this._ping(t, (900 + rand(-120, 120)) * p, 0.04, peak, dest, 'triangle');
      this._ping(t, 2300 * p, 0.02, peak * 0.4, dest, 'square');
      this._noiseBurst(t, 0.015, 1800, 1, peak * 0.5, dest);
      t += gap; gap *= 0.6; peak *= 0.6;
    }
  }

  // a clean pop: a tight click and a bright two-note ting on top of the pop
  clean() {
    const r = this._role('clean'), dest = this._gainNode(r.volume), p = 1 + rand(-r.pitchVar, r.pitchVar);
    const t = this.ctx.currentTime + 0.02;
    this._noiseBurst(t, 0.025, 8000, 0.9, 0.5, dest, 'highpass');
    this._ping(t, 2350 * p, 0.22, 0.32, dest);
    this._ping(t + 0.055, 3520 * p, 0.3, 0.26, dest);
    this._ping(t + 0.055, 7040 * p, 0.12, 0.06, dest, 'triangle');
  }

  // a fingernail on the glass: tapping a shaken bottle to settle it (where: 0 = base, 1 = top)
  tap(where = 0.5) {
    const r = this._role('tap'), dest = this._gainNode(r.volume), p = 1 + rand(-r.pitchVar, r.pitchVar);
    const t = this.ctx.currentTime;
    this._noiseBurst(t, 0.012, 3200, 1.2, 0.5, dest);
    this._ping(t, (1500 - 500 * where) * p, 0.07, 0.3, dest, 'triangle');
    this._ping(t, (3900 - 900 * where) * p, 0.05, 0.1, dest);
  }

  // a rubber stamp coming down on the booklet: a short low thunk, the pad's slap, and a little rattle of the desk
  stamp(delay = 0.2) {
    const r = this._role('stamp'), dest = this._gainNode(r.volume), p = 1 + rand(-r.pitchVar, r.pitchVar);
    const t = this.ctx.currentTime + delay;
    const o = this._ping(t, 150 * p, 0.16, 0.9, dest, 'sine');
    o.frequency.exponentialRampToValueAtTime(58 * p, t + 0.11);        // the thunk drops as it lands
    this._noiseBurst(t, 0.035, 900, 0.8, 0.5, dest, 'lowpass');         // the pad slapping the paper
    this._noiseBurst(t + 0.012, 0.05, 2600, 2, 0.12, dest);             // a touch of click, so it reads on small speakers
    this._ping(t + 0.05, 310 * p, 0.07, 0.08, dest, 'triangle');        // the desk answers
  }

  // a long noise that fades away (the buffer loops, so it can be longer than the noise itself)
  _noiseTail(t, dur, freq, q, peak, dest, type = 'lowpass') {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }

  // ---------- bottle rockets ----------
  // (each of these plays a recording instead when there is one: see loadRocketFiles)
  // a fuse burning: a thin, spitting hiss until you stop() what this returns
  fuse() {
    if (this.has('rocket_fuse')) { const l = this.loop('rocket_fuse'); if (l) return l; }
    const r = this._role('fuse'), ctx = this.ctx, t = ctx.currentTime, dest = this._gainNode(r.volume);
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4200; hp.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.03); g.gain.exponentialRampToValueAtTime(0.24, t + 0.3);
    // it spits: the level jumps about (the same noise, played very slowly, is a random wobble)
    const am = ctx.createGain(); am.gain.value = 0.65;
    const sp = ctx.createBufferSource(); sp.buffer = this.noise; sp.loop = true; sp.playbackRate.value = 0.0022;
    const sg = ctx.createGain(); sg.gain.value = 0.55; sp.connect(sg).connect(am.gain);
    s.connect(hp).connect(am).connect(g).connect(dest); s.start(t, Math.random()); sp.start(t, Math.random());
    this._noiseBurst(t, 0.12, 6000, 0.8, 0.6, dest, 'highpass');     // the match
    return {
      stop: (fade = 0.08) => {
        const n = ctx.currentTime;
        g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + fade);
        s.stop(n + fade + 0.05); sp.stop(n + fade + 0.05);
      },
    };
  }
  // a rocket leaving: a roar of gas under a rising whistle, for dur seconds. kind: 0 the plain one, 1 the fast one,
  // 2 the screamer (a harsh, wavering scream).
  launch(kind = 0, dur = 0.5) {
    const file = kind === 2 && this.has('rocket_scream') ? 'rocket_scream' : this.has('rocket_whistle') ? 'rocket_whistle' : '';
    if (file && this.play(file)) return;
    const r = this._role('launch'), ctx = this.ctx, t = ctx.currentTime, dest = this._gainNode(r.volume);
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9;
    f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + dur * 0.5); f.frequency.exponentialRampToValueAtTime(900, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.03); g.gain.exponentialRampToValueAtTime(0.25, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.15);
    const o = ctx.createOscillator(); o.type = kind === 2 ? 'sawtooth' : 'triangle';
    const [f0, f1] = kind === 2 ? [1500, 3300] : kind === 1 ? [1700, 3600] : [1100, 2700];
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * (kind === 2 ? 0.55 : 1));
    if (kind === 2) o.frequency.exponentialRampToValueAtTime(2300, t + dur);
    const vib = ctx.createOscillator(); vib.frequency.value = kind === 2 ? 26 : 9;
    const vg = ctx.createGain(); vg.gain.value = kind === 2 ? 260 : 30; vib.connect(vg).connect(o.frequency);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 0.7;
    const og = ctx.createGain(), pk = kind === 2 ? 0.34 : 0.2;
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(pk, t + 0.05); og.gain.setValueAtTime(pk, t + dur * 0.85); og.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.03);
    o.connect(bp).connect(og).connect(dest); o.start(t); o.stop(t + dur + 0.1); vib.start(t); vib.stop(t + dur + 0.1);
  }
  // it goes off: a crack, a deep boom that drops away, and the room rumbling after it. power: about 0.6 to 1.4
  boom(power = 1) {
    this.onPop?.();      // the radio gets out of the way
    if (this.has('rocket_boom') && this.play('rocket_boom', { gain: Math.min(1.5, power) })) return;
    const r = this._role('boom'), ctx = this.ctx, t = ctx.currentTime, dest = this._gainNode(r.volume * Math.min(1.5, power));
    for (const [f0, f1, dur, pk] of [[170, 30, 0.9, 1], [95, 24, 1.5, 0.8]]) {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
    }
    this._noiseBurst(t, 0.05, 2800, 0.6, 1, dest);                          // the crack
    this._noiseTail(t, 0.5, 700, 0.5, 0.8, dest);                           // the body of it
    this._noiseTail(t + 0.05, 1.9, 170, 0.6, 0.5, dest);                    // the room rumbling
    this._noiseTail(t + 0.02, 0.4, 5200, 0.7, 0.25, dest, 'highpass');      // bits in the air
  }
  // the crackle after a screamer: a lot of tiny snaps, thinning out over dur seconds
  crackle(dur = 1.4) {
    if (this.has('rocket_crackle') && this.play('rocket_crackle')) return;
    const r = this._role('crackle'), t0 = this.ctx.currentTime, dest = this._gainNode(r.volume);
    const n = Math.round(65 * dur);
    for (let i = 0; i < n; i++) {
      const k = Math.pow(Math.random(), 1.7), t = t0 + k * dur, loud = 1 - 0.75 * k;
      this._noiseBurst(t, rand(0.006, 0.02), rand(2500, 9000), rand(1, 4), rand(0.15, 0.6) * loud, dest);
      if (i % 6 === 0) this._ping(t, rand(3000, 7000), 0.03, 0.08 * loud, dest, 'triangle');
    }
  }
  // something outside heard that: a car alarm down the road ('alarm') or a dog ('dog'). Dull, through the window.
  outside(what = 'alarm') {
    const r = this._role('outside'), ctx = this.ctx, t = ctx.currentTime, out = this._gainNode(r.volume);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.5; lp.connect(out);
    if (what === 'alarm') {
      const o = ctx.createOscillator(); o.type = 'square';
      const g = ctx.createGain(), n = 9, step = 0.34;
      for (let i = 0; i < n; i++) { o.frequency.setValueAtTime(700, t + i * step); o.frequency.linearRampToValueAtTime(1500, t + i * step + step * 0.9); }
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.08); g.gain.setValueAtTime(0.16, t + n * step - 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + n * step);
      o.connect(g).connect(lp); o.start(t); o.stop(t + n * step + 0.05);
      return;
    }
    let at = t;
    const barks = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < barks; i++) {
      const p = rand(0.92, 1.1);
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(330 * p, at); o.frequency.exponentialRampToValueAtTime(170 * p, at + 0.13);
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 850 * p; bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.7, at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
      o.connect(bp).connect(g).connect(lp); o.start(at); o.stop(at + 0.2);
      this._noiseBurst(at, 0.1, 1100 * p, 1.2, 0.35, lp);
      at += rand(0.26, 0.42) + (i === 1 ? rand(0.15, 0.4) : 0);
    }
  }

  // the backpack's zip: open runs up in pitch, shut runs down
  zip(open = true) {
    const r = this._role('zip'), ctx = this.ctx, t = ctx.currentTime, dest = this._gainNode(r.volume), dur = open ? 0.26 : 0.2;
    const s = ctx.createBufferSource(); s.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3;
    const [a, b] = open ? [1700, 5200] : [4600, 1500];
    f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + dur);
    // the teeth: the level is chopped, faster as the pull speeds up
    const am = ctx.createGain(); am.gain.value = 0.5;
    const lfo = ctx.createOscillator(); lfo.type = 'square';
    lfo.frequency.setValueAtTime(open ? 55 : 120, t); lfo.frequency.linearRampToValueAtTime(open ? 150 : 60, t + dur);
    const lg = ctx.createGain(); lg.gain.value = 0.5; lfo.connect(lg).connect(am.gain);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 0.02); g.gain.setValueAtTime(0.55, t + dur - 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(am).connect(g).connect(dest); s.start(t, Math.random(), dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
    this._ping(t + dur - 0.01, open ? 2400 : 1500, 0.04, 0.12, dest, 'triangle');   // the pull reaches the end
  }
  // a second pull on the flush: the tank is empty, so it only coughs up a few bubbles
  gurgle() {
    const r = this._role('gurgle'), ctx = this.ctx, t = ctx.currentTime, dest = this._gainNode(r.volume);
    // a thin trickle
    const s = ctx.createBufferSource(); s.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(320, t + 0.7);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random(), 0.8);
    // and the bubbles coming up the pipe, each a little lower and later
    for (let k = 0; k < 6; k++) {
      const at = t + 0.06 + k * (0.09 + Math.random() * 0.05), o = ctx.createOscillator(), og = ctx.createGain(), f0 = (210 - k * 18) * (0.9 + Math.random() * 0.2);
      o.type = 'sine'; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f0 * 1.9, at + 0.07);
      og.gain.setValueAtTime(0.0001, at); og.gain.exponentialRampToValueAtTime(0.32 - k * 0.035, at + 0.012); og.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
      o.connect(og).connect(dest); o.start(at); o.stop(at + 0.1);
    }
  }
  // a comic twang, a ruler flicked off the edge of a desk, wobbling as it dies away: the opener standing up after a
  // GRANDPA'S ORIGINAL (js/main.js, updateOpener). Built without being listened to.
  doing() {
    const r = this._role('doing'), ctx = this.ctx, t = ctx.currentTime + 0.01, dest = this._gainNode(r.volume), dur = 1.1;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.06); o.frequency.exponentialRampToValueAtTime(128, t + dur);
    // the wobble: fast and wide at first, slower and narrower as it settles, in the pitch and in the loudness
    const vib = ctx.createOscillator(); vib.frequency.setValueAtTime(22, t); vib.frequency.exponentialRampToValueAtTime(7, t + dur);
    const vg = ctx.createGain(); vg.gain.setValueAtTime(38, t); vg.gain.exponentialRampToValueAtTime(4, t + dur);
    vib.connect(vg).connect(o.frequency);
    const am = ctx.createGain(); am.gain.value = 0.7;
    const ag = ctx.createGain(); ag.gain.setValueAtTime(0.3, t); ag.gain.linearRampToValueAtTime(0.05, t + dur);
    vib.connect(ag).connect(am.gain);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(700, t + dur); lp.Q.value = 4;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 0.008); g.gain.setTargetAtTime(0.0001, t + 0.08, dur / 4);
    o.connect(lp).connect(am).connect(g).connect(dest);
    o.start(t); o.stop(t + dur + 0.2); vib.start(t); vib.stop(t + dur + 0.2);
    this._noiseBurst(t, 0.025, 2400, 1.5, 0.35, dest);      // the flick
  }
  // the slingshot let go: the bands snap forward
  twang(power = 1) {
    const r = this._role('twang'), ctx = this.ctx, t = ctx.currentTime, dest = this._gainNode(r.volume * (0.5 + 0.5 * power));
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(95, t + 0.16);
    const vib = ctx.createOscillator(); vib.frequency.value = 42;
    const vg = ctx.createGain(); vg.gain.setValueAtTime(40, t); vg.gain.exponentialRampToValueAtTime(1, t + 0.2); vib.connect(vg).connect(o.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(dest); o.start(t); o.stop(t + 0.25); vib.start(t); vib.stop(t + 0.25);
    this._noiseBurst(t, 0.03, 3800, 1.2, 0.5, dest);
  }

  // the opener knocking the cap or neck when your hands won't hold still
  capTap(strength = 0.5) {
    this.play('clink', { gain: 0.18 + 0.4 * strength, rate: 1.2 + Math.random() * 0.35 });
  }

  // DIOKO-KOLA's print glitching as it settles: quick digital chirps at random pitches. fake = it ends on a falling
  // note, the sound of being wrong.
  glitch(dur = 0.6, fake = true) {
    const r = this._role('glitch'), t = this.ctx.currentTime, dest = this._gainNode(r.volume);
    for (let at = 0; at < dur; at += 0.025 + Math.random() * 0.045) {
      const f0 = [330, 495, 660, 990, 1320, 1760][Math.floor(Math.random() * 6)] * (1 + (Math.random() - 0.5) * r.pitchVar * 2);
      this._ping(t + at, f0, 0.02 + Math.random() * 0.03, 0.05 + Math.random() * 0.06, dest, 'square');
    }
    const n = this.ctx.createBufferSource(); n.buffer = this.noise;
    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    for (let at = 0; at < dur; at += 0.06) g.gain.setValueAtTime(Math.random() < 0.4 ? 0.06 : 0.0001, t + at);
    g.gain.setValueAtTime(0.0001, t + dur);
    n.connect(hp).connect(g).connect(dest); n.start(t, Math.random(), dur + 0.05);
    if (fake) {
      const o = this.ctx.createOscillator(); o.type = 'square';
      o.frequency.setValueAtTime(880, t + dur); o.frequency.exponentialRampToValueAtTime(140, t + dur + 0.35);
      const og = this.ctx.createGain(); og.gain.setValueAtTime(0.0001, t + dur); og.gain.exponentialRampToValueAtTime(0.07, t + dur + 0.02); og.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.38);
      const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      o.connect(lp).connect(og).connect(dest); o.start(t + dur); o.stop(t + dur + 0.42);
    }
  }
  // DIOKO-KOLA's Y2K moment: the soft electric buzz of a display that has lost its place, for dur seconds
  y2k(dur = 3) {
    const r = this._role('y2k'), t = this.ctx.currentTime, ctx = this.ctx, dest = this._gainNode(r.volume);
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120;
    const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 240.7;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 2;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.08);
    // it flickers with the display: little drop-outs
    for (let at = 0.15; at < dur - 0.2; at += 0.12 + Math.random() * 0.25) { g.gain.setValueAtTime(Math.random() < 0.35 ? 0.012 : 0.06, t + at); }
    g.gain.setValueAtTime(0.06, t + dur - 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    o.connect(lp); o2.connect(g2).connect(lp); lp.connect(g).connect(dest);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  // The Display Vault: each display's own music, made here, quiet and without end. tier 0 the shoebox (a cheap music
  // box), 1 the wall shelf (soft electric piano and the odd twinkle), 2 the curio cabinet (a slow string pad over the hum
  // of the cabinet light), 3 the vault (a low drone, a slow choir of fifths, a far-off boom). Returns a function that stops it.
  vaultMusic(tier = 0) {
    const ctx = this.ctx, r = this._role('vault'), out = ctx.createGain(), live = new Set();
    out.gain.value = 0.0001; out.connect(this._gainNode(r.volume));
    out.gain.setTargetAtTime(Math.max(0.0001, T.vault.music), ctx.currentTime, 0.9);
    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
    // one note: an oscillator through an envelope (and a lowpass, if asked)
    const note = (m, at, dur, { type = 'sine', vol = 0.08, attack = 0.005, cut = 0, detune = 0, to = out } = {}) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = mtof(m); o.detune.value = detune;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      let last = o;
      if (cut) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; o.connect(lp); last = lp; }
      last.connect(g).connect(to);
      o.start(at); o.stop(at + dur + 0.05);
      live.add(o); o.onended = () => live.delete(o);
    };
    // the steady layers: the cabinet light's hum, the vault's drone
    const steady = [];
    const hold = (f, type, vol, cut = 0, lfo = 0) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f; g.gain.value = vol;
      let last = o;
      if (cut) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; o.connect(lp); last = lp; }
      if (lfo) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = lfo; lg.gain.value = vol * 0.5; l.connect(lg).connect(g.gain); l.start(); steady.push(l); }
      last.connect(g).connect(out); o.start(); steady.push(o);
    };
    if (tier === 2) { hold(60, 'sine', 0.05); hold(120, 'sine', 0.035, 0, 0.3); hold(180, 'triangle', 0.012); }
    if (tier === 3) { hold(55, 'sawtooth', 0.05, 220, 0.07); hold(55.4, 'sawtooth', 0.04, 200); hold(82.4, 'sine', 0.025, 0, 0.11); }
    const BOX = [72, 76, 79, 84, 79, 76, 74, 77, 81, 77, 74, 72, 71, 74, 79, 74, 72, 76, 79, 76, 72, 0, 0, 0];
    const KEYS = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]];
    const PAD = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]];
    const CHOIR = [[45, 52, 57], [41, 48, 53], [43, 50, 55], [40, 47, 52]];
    const len = [0.42, 2.6, 4.2, 6][tier] || 1;
    let next = ctx.currentTime + 0.3, step = 0;
    const play = (at, i) => {
      if (tier === 0) {
        const m = BOX[i % BOX.length];
        if (m) { note(m, at, 1.6, { type: 'triangle', vol: 0.07, detune: Math.random() * 14 - 7 }); note(m + 12, at, 0.5, { vol: 0.025 }); }
      } else if (tier === 1) {
        const ch = KEYS[i % KEYS.length];
        ch.forEach((m, k) => note(m, at + k * 0.03, 2.4, { type: 'sine', vol: 0.045, attack: 0.02 }));
        note(ch[0] - 12, at, 2.4, { type: 'triangle', vol: 0.04, attack: 0.02, cut: 600 });
        if (Math.random() < 0.7) note(84 + [0, 4, 7, 12][Math.floor(Math.random() * 4)], at + 0.6 + Math.random() * 1.5, 0.7, { vol: 0.02 });     // a light twinkles
      } else if (tier === 2) {
        PAD[i % PAD.length].forEach((m, k) => { note(m, at, 4.6, { type: 'sawtooth', vol: 0.018, attack: 1.6, cut: 900, detune: -6 }); note(m, at, 4.6, { type: 'sawtooth', vol: 0.014, attack: 1.8, cut: 900, detune: 7 }); });
      } else {
        CHOIR[i % CHOIR.length].forEach((m) => note(m + 12, at, 6.5, { type: 'sawtooth', vol: 0.014, attack: 2.6, cut: 700, detune: Math.random() * 10 - 5 }));
        if (i % 3 === 2) note(28, at + 2, 3.5, { type: 'sine', vol: 0.09, attack: 0.02 });                 // a far-off boom
        if (Math.random() < 0.5) note(96 + Math.floor(Math.random() * 5), at + 1 + Math.random() * 3, 2.5, { vol: 0.006, attack: 0.8 });   // a shimmer
      }
    };
    const timer = setInterval(() => { while (next < ctx.currentTime + 1.5) { play(next, step++); next += len; } }, 250);
    return () => {
      clearInterval(timer);
      out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35);
      setTimeout(() => { for (const o of [...steady, ...live]) { try { o.stop(); } catch { /* done */ } } out.disconnect(); }, 1800);
    };
  }
  slip() {
    const r = this._role('slip');
    const t = this.ctx.currentTime;
    const dest = this._gainNode(r.volume);
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 8;
    f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random(), 0.2);
    this._ping(t + 0.13, 1250, 0.3, 0.2, dest, 'triangle');
    this._ping(t + 0.13, 3170, 0.18, 0.08, dest);
  }
}
