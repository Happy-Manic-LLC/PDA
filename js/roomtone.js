// Room tone: a quiet suburban afternoon under everything else. Birds outside the window, a lawnmower a few
// gardens away, the mini fridge humming. Made in code, unless the radio list (assets/audio/radio/radio.json)
// has files under "ambience": then the first one switched on is looped instead.
// It goes through the same bus as every other sound, so a racing heart muffles it too.
import { T } from './tuning.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const BASE = 'assets/audio/ambience';

export class RoomTone {
  constructor(sound) {
    this.sound = sound; this.ctx = sound.ctx;
    this.on = false;
    this.files = [];          // ambience file names from the radio list
    this.phones = false;      // headphones on: the room is a little further off
    this.away = false;        // in the bathroom: the room is a door away
    this.player = 1;          // the player's own room tone volume (settings menu), on top of the tuned one
    this.fileLoop = null;     // { name, buf, nextAt, voices }
    this.birdIn = 2; this.mowerIn = 0; this.fridge = { on: true, until: 0 };
    this.mowing = false; this.mowLeft = rand(40, 110);      // the mower is not running; seconds until somebody starts it
  }

  // is this ambience file switched on in the tuning panel?
  use(name) { return T.radio.files?.[`ambience/${name}`] !== false; }

  start() {
    if (this.on) return;
    this.on = true;
    const ctx = this.ctx, t = ctx.currentTime;
    this.out = ctx.createGain(); this.out.gain.value = 0; this.out.connect(this.sound.bus);
    this.synth = ctx.createGain(); this.synth.connect(this.out);
    this.fileOut = ctx.createGain(); this.fileOut.connect(this.out);
    const pan = (v, dest = this.synth) => { const p = ctx.createStereoPanner(); p.pan.value = v; p.connect(dest); return p; };

    // ---- the air in the room: a soft low rumble, never quite still ----
    this.air = ctx.createGain(); this.air.gain.value = 0; this.air.connect(this.synth);
    {
      const s = ctx.createBufferSource(); s.buffer = this.sound.noise; s.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; lp.Q.value = 0.3;
      const g = ctx.createGain(); g.gain.value = 0.11;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 0.03; lfo.connect(lg).connect(g.gain);
      s.connect(lp).connect(g).connect(this.air); s.start(t, Math.random()); lfo.start(t);
    }

    // ---- the mini fridge: mains hum and its harmonics, a faint rattle, and it cycles on and off ----
    this.fridgeVol = ctx.createGain(); this.fridgeVol.gain.value = 0; this.fridgeVol.connect(pan(0.32));
    this.fridgeCycle = ctx.createGain(); this.fridgeCycle.gain.value = 1; this.fridgeCycle.connect(this.fridgeVol);
    for (const [f, v] of [[60, 0.5], [120, 0.34], [180, 0.12], [240, 0.06], [360, 0.025]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * (1 + rand(-0.002, 0.002));
      const g = ctx.createGain(); g.gain.value = v * 0.22;
      o.connect(g).connect(this.fridgeCycle); o.start(t);
    }
    {
      const s = ctx.createBufferSource(); s.buffer = this.sound.noise; s.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 250; bp.Q.value = 2.5;
      const g = ctx.createGain(); g.gain.value = 0.02;
      s.connect(bp).connect(g).connect(this.fridgeCycle); s.start(t, Math.random());
    }

    // ---- a lawnmower a few gardens away: a low buzz that wanders, gets nearer, stops for a while ----
    this.mowerVol = ctx.createGain(); this.mowerVol.gain.value = 0;
    const far = ctx.createBiquadFilter(); far.type = 'lowpass'; far.frequency.value = 1100; far.Q.value = 0.4;
    this.mowerVol.connect(far).connect(pan(-0.6));
    this.mowerNear = ctx.createGain(); this.mowerNear.gain.value = 0; this.mowerNear.connect(this.mowerVol);
    {
      const chug = ctx.createGain(); chug.gain.value = 0.7; chug.connect(this.mowerNear);           // the engine firing
      const lfo = ctx.createOscillator(); lfo.type = 'triangle'; lfo.frequency.value = 23; const lg = ctx.createGain(); lg.gain.value = 0.3; lfo.connect(lg).connect(chug.gain); lfo.start(t);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = 0.7; lp.connect(chug);
      this.mowerOsc = [92, 93.2, 184.6].map((f, i) => {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
        const g = ctx.createGain(); g.gain.value = i === 2 ? 0.05 : 0.12;
        o.connect(g).connect(lp); o.start(t); return [o, f];
      });
      const s = ctx.createBufferSource(); s.buffer = this.sound.noise; s.loop = true;                 // the blade's rush of air
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 850; bp.Q.value = 0.7;
      const g = ctx.createGain(); g.gain.value = 0.05;
      s.connect(bp).connect(g).connect(chug); s.start(t, Math.random());
    }

    // ---- birds outside the window ----
    this.birds = ctx.createGain(); this.birds.gain.value = 0;
    const glass = ctx.createBiquadFilter(); glass.type = 'lowpass'; glass.frequency.value = 5200; glass.Q.value = 0.4;   // heard through the window
    this.birds.connect(glass).connect(this.synth);

    this.fridge.until = performance.now() + rand(25, 60) * 1000;
    this._levels(1.5);
  }

  // the list from the radio (ambience file names). A file there replaces the synthesized tone.
  setFiles(names) { this.files = names || []; }

  // volumes follow the tuning panel live
  _levels(tc = 0.3) {
    if (!this.on) return;
    const A = T.ambience, t = this.ctx.currentTime;
    const fileOn = !!this.fileLoop;
    const hidden = document.hidden ? 0 : 1;
    this.out.gain.setTargetAtTime(A.volume * this.player * (this.away ? A.awayVolume : 1) * (this.phones ? T.radio.phonesRoom ?? 1 : 1) * hidden, t, tc);
    this.synth.gain.setTargetAtTime(fileOn ? 0 : 1, t, 0.8);
    this.fileOut.gain.setTargetAtTime(fileOn ? 1 : 0, t, 0.8);
    this.air.gain.setTargetAtTime(A.air, t, tc);
    this.fridgeVol.gain.setTargetAtTime(A.fridge, t, tc);
    this.mowerVol.gain.setTargetAtTime(A.mower, t, tc);
    this.birds.gain.setTargetAtTime(A.birds, t, tc);
  }

  setAway(on) { this.away = !!on; this._levels(on ? 0.5 : 0.3); }

  // every frame: the birds, the mower's wandering and the fridge's cycle are all on slow timers
  update(dt) {
    if (!this.on || this.ctx.state !== 'running') return;
    const ctx = this.ctx, t = ctx.currentTime, A = T.ambience;
    this._levels();
    this._file(t);
    if (this.fileLoop || document.hidden) return;
    // birds: a call every few seconds, sometimes one answering another
    this.birdIn -= dt;
    if (this.birdIn <= 0 && A.birds > 0) {
      this._bird(t + 0.03);
      if (Math.random() < 0.3) this._bird(t + rand(0.5, 1.4));
      const perMin = Math.max(0.5, A.birdsPerMin);
      this.birdIn = rand(0.35, 1.65) * 60 / perMin;
    }
    // the mower: every so often it turns, comes nearer, goes behind a house or stops
    // It is not out all afternoon: somebody mows for a minute or so (A.mowerFor), then it is quiet for a few minutes
    // (A.mowerEvery). 0 minutes between = it never stops, as it used to be.
    this.mowLeft -= dt;
    if (this.mowLeft <= 0) {
      const always = A.mowerEvery <= 0;
      this.mowing = always || !this.mowing;
      this.mowLeft = this.mowing ? Math.max(8, A.mowerFor) * rand(0.6, 1.4) : Math.max(0.1, A.mowerEvery) * 60 * rand(0.55, 1.6);
      this.mowerIn = 0;
    }
    this.mowerIn -= dt;
    if (this.mowerIn <= 0 && !this.mowing) {
      this.mowerNear.gain.setTargetAtTime(0, t, 1.6);      // it winds down
      this.mowerIn = 1e9;
    } else if (this.mowerIn <= 0) {
      const near = Math.random() < 0.2 ? 0.08 : rand(0.15, 1);
      this.mowerNear.gain.setTargetAtTime(near, t, rand(2, 5));
      const load = rand(0.95, 1.06);
      for (const [o, f] of this.mowerOsc) o.frequency.setTargetAtTime(f * load, t, 1.5);
      this.mowerIn = rand(7, 18);
    }
    // the fridge: the compressor runs for a while, then rests
    if (performance.now() > this.fridge.until) {
      this.fridge.on = !this.fridge.on;
      this.fridgeCycle.gain.setTargetAtTime(this.fridge.on ? 1 : 0.0001, t, this.fridge.on ? 0.25 : 0.12);
      this.fridge.until = performance.now() + (this.fridge.on ? rand(35, 80) : rand(20, 50)) * 1000;
    }
  }

  // one bird call: a few short whistled notes, somewhere off to the window side
  _bird(t0) {
    const ctx = this.ctx;
    const out = ctx.createGain(); out.gain.value = rand(0.2, 1) * 0.1;           // some are further off
    const p = ctx.createStereoPanner(); p.pan.value = rand(-0.95, -0.15);
    out.connect(p).connect(this.birds);
    const base = rand(2300, 4700);
    const note = (t, f0, f1, dur, peak = 1, f2 = null) => {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f0, t);
      if (f2) { o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.5); o.frequency.exponentialRampToValueAtTime(f2, t + dur); }
      else o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.012, dur * 0.3));
      g.gain.setValueAtTime(peak, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
      return t + dur;
    };
    let t = t0;
    switch (pick(['tweet', 'tweet', 'trill', 'whistle', 'cheep'])) {
      case 'tweet': {     // two or three notes falling
        const n = 1 + ((Math.random() * 3) | 0);
        for (let i = 0; i < n; i++) { t = note(t, base * rand(1.2, 1.45), base * rand(0.95, 1.05), rand(0.07, 0.12), 1 - i * 0.15) + rand(0.07, 0.16); }
        break;
      }
      case 'trill': {     // a rattle of quick chirps on one pitch
        const n = 5 + ((Math.random() * 6) | 0), gap = rand(0.045, 0.07);
        for (let i = 0; i < n; i++) { note(t, base, base * 1.13, 0.034, 0.7 + 0.3 * Math.sin(i / n * Math.PI)); t += gap; }
        break;
      }
      case 'whistle': {   // a slow rising note, then a short answer
        t = note(t, base * 0.78, base * 1.08, rand(0.16, 0.24), 0.9) + rand(0.05, 0.1);
        note(t, base * 1.1, base * 0.92, rand(0.09, 0.14), 0.7);
        break;
      }
      default: {          // cheep: down and back up
        const n = 2 + ((Math.random() * 3) | 0);
        for (let i = 0; i < n; i++) { t = note(t, base * 1.18, base * 0.9, rand(0.08, 0.11), 0.9, base * 1.12) + rand(0.1, 0.22); }
      }
    }
    setTimeout(() => { try { out.disconnect(); p.disconnect(); } catch { /* already gone */ } }, (t - this.ctx.currentTime + 1.5) * 1000);
  }

  // a recorded room tone, if there is one: looped with a long crossfade so the join is not heard
  _file(t) {
    const name = this.files.find((n) => this.use(n));
    const fl = this.fileLoop;
    if (fl && fl.name !== name) {      // switched off (or another one switched on): let it fade with the synth coming back
      for (const v of fl.voices) { try { v.stop(t + 2.5); } catch { /* done */ } }
      this.fileLoop = null;
    }
    if (!name) return;
    if (!this.fileLoop) {
      if (this.loading === name || this.failed === name) return;
      this.loading = name;
      fetch(`${BASE}/${encodeURIComponent(name)}`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
        .then((ab) => this.ctx.decodeAudioData(ab))
        .then((buf) => { this.loading = null; this.fileLoop = { name, buf, nextAt: this.ctx.currentTime + 0.05, voices: [] }; })
        .catch((e) => { this.loading = null; this.failed = name; console.warn('Room tone file would not load, using the synthesized one', name, e); });
      return;
    }
    const f = this.fileLoop, xf = Math.min(1.5, f.buf.duration * 0.25);
    while (f.nextAt < t + 1) {
      const at = Math.max(t, f.nextAt), ctx = this.ctx;
      const s = ctx.createBufferSource(); s.buffer = f.buf;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + xf);
      g.gain.setValueAtTime(1, at + f.buf.duration - xf); g.gain.linearRampToValueAtTime(0, at + f.buf.duration);
      s.connect(g).connect(this.fileOut); s.start(at);
      f.voices.push(s); if (f.voices.length > 3) f.voices.shift();
      f.nextAt = at + f.buf.duration - xf;
    }
  }
}
