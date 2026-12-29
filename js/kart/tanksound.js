// Go-kart test: what GRAND PRIZE sounds like. The engine (three loops: standing, driving, flat out), the tracks, the turret, the
// cannon, the machine gun and the shells landing are recordings (assets/audio/tank, played by sfx.js). The breech, the nitro
// and the bow are made in code, and so is everything else until the recordings are in: a gas turbine that winds up like
// a jet, steel tracks clanking and squeaking over their wheels, the guns. Same shape as trucksound.js, so sound.js can swap one for the other.
import { buildHits } from './trucksound.js';
import { LIST } from './sfx.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random;
export function buildTankSound(kit) {
  const { ac, out, noise, hiss, tone, T, sfx } = kit, motor = ac.createGain(), sr = ac.sampleRate, now = () => ac.currentTime, hits = buildHits(kit);
  const buffer = (secs, fn, peak = 0.95) => { const b = ac.createBuffer(1, Math.round(secs * sr), sr), d = b.getChannelData(0); fn(d, d.length); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= peak / m; return b; };
  const add = (d, at, secs, fn) => { const a = Math.round(at * sr), n = Math.round(secs * sr); for (let i = 0; i < n; i++) d[(a + i) % d.length] += fn(i / sr, i / n); };
  // a big bang: a crack, a drop in pitch you feel in your chest (with enough above it for a small speaker), a roll of thunder, and the
  // same again coming back off the houses, each time later, duller and quieter
  const bang = (secs, { crack, from, to, fall, roll, back, bits = 0 }) => buffer(secs, (d) => {
    const one = new Float32Array(Math.round(Math.min(secs, 2.4) * sr)); let ph = 0, a = 0, b = 0, c = 0; for (let i = 0; i < one.length; i++) { const t = i / sr, w = R() * 2 - 1; ph += 6.2832 * (to + (from - to) * Math.exp(-t * fall)) / sr; a += (w - a) * 0.5; b += (w - b) * (0.02 + 0.24 * Math.exp(-t * 7)); c += (b - c) * 0.12; const body = Math.tanh(2.6 * Math.sin(ph) * Math.exp(-t * 3.4)) * 0.85 + 0.35 * Math.sin(ph * 2.02 + 0.5) * Math.exp(-t * 6); one[i] = Math.tanh(1.5 * (crack * (w - a * 0.4) * Math.exp(-t * 55) + body * Math.min(1, t * 700) + roll * (b * 1.6 * Math.exp(-t * 4.5) + c * 2.6 * Math.exp(-t * 1.5)))); }
    for (let i = 0; i < one.length; i++) d[i] += one[i]; for (const [at, v, cut] of back) { let l1 = 0, l2 = 0; const a0 = Math.round(at * sr); for (let i = 0; i < one.length && a0 + i < d.length; i++) { l1 += (one[i] - l1) * cut; l2 += (l1 - l2) * cut; d[a0 + i] += l2 * v; } }
    for (let k = 0; k < bits; k++) { const at = 0.35 + R() * (secs - 0.8), f = 240 + R() * R() * 1900, v = 0.05 + R() * 0.12; add(d, at, 0.07, (t) => v * (Math.sin(6.2832 * f * t) + (R() - 0.5)) * Math.exp(-t * 70)); } const n = d.length, z = Math.round(0.4 * sr); for (let i = 0; i < z; i++) d[n - 1 - i] *= i / z;
  });
  const B = {
    cannon: bang(4.6, { crack: 1.5, from: 170, to: 31, fall: 9, roll: 1, back: [[0.26, 0.42, 0.22], [0.47, 0.36, 0.14], [0.83, 0.3, 0.09], [1.32, 0.24, 0.06], [2.05, 0.17, 0.045]] }),
    blast: bang(3.2, { crack: 0.7, from: 120, to: 27, fall: 6, roll: 1.5, back: [[0.33, 0.3, 0.12], [0.9, 0.18, 0.06]], bits: 40 }),
    // one shot of the machine gun: a hard knock with the slide going back in it
    mg: buffer(0.2, (d) => { let lp = 0, ph = 0; add(d, 0, 0.19, (t) => { const w = R() * 2 - 1; lp += (w - lp) * 0.32; ph += 6.2832 * (95 + 190 * Math.exp(-t * 60)) / sr; return w * Math.exp(-t * 190) * 0.8 + lp * Math.exp(-t * 38) * 1.5 + Math.sin(ph) * Math.exp(-t * 34); }); add(d, 0.045, 0.06, (t) => 0.3 * (Math.sin(6.2832 * 1850 * t) + Math.sin(6.2832 * 2740 * t)) * Math.exp(-t * 85)); }),
    // steel links dropping onto steel wheels: a ragged run of clanks, some of them loose ones
    clank: buffer(2.2, (d) => { const L = 26; for (let k = 0; k < L; k++) { const at = (k + (R() - 0.5) * 0.36) / L * 2.2 + 2.2, v = 0.35 + R() * 0.5, f = 290 + R() * 180; add(d, at % 2.2, 0.11, (t) => v * ((Math.sin(6.2832 * f * t) + 0.7 * Math.sin(6.2832 * f * 2.37 * t) + 0.45 * Math.sin(6.2832 * f * 4.1 * t)) * Math.exp(-t * 44) + (R() - 0.5) * 1.6 * Math.exp(-t * 160))); if (k % 5 === 2) add(d, (at + 0.03) % 2.2, 0.2, (t) => 0.32 * (Math.sin(6.2832 * 1120 * t) + Math.sin(6.2832 * 1730 * t)) * Math.exp(-t * 24)); } let lp = 0; for (let i = 0; i < d.length; i++) { lp += ((R() * 2 - 1) - lp) * 0.05; d[i] += lp * 0.55; } }),
    // and the pins squeaking: each one a rusty chirp of its own
    squeak: buffer(2.7, (d) => { for (let k = 0; k < 11; k++) { const at = (k + R() * 0.6) / 11 * 2.7, f = 1150 + R() * 1100, l = 0.09 + R() * 0.15, up = 0.86 + R() * 0.36, v = 0.35 + R() * 0.65; let ph = 0; add(d, at % 2.7, l, (t, q) => { ph += 6.2832 * f * (1 + (up - 1) * q + 0.012 * Math.sin(t * 420)) / sr; return v * (Math.sin(ph) + 0.45 * Math.sin(ph * 2.01) + 0.2 * Math.sin(ph * 3.02)) * Math.sin(Math.PI * Math.min(1, q * 1.2) ** 0.7) * (0.72 + 0.28 * Math.sin(t * 380)); }); } }),
  };
  const shot = (b, v, rate = 1, wait = 0, cut = 0) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; if (cut) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; s.connect(f).connect(g); } else s.connect(g); g.connect(out); s.start(now() + wait); };
  const loop = (b, to = out) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(to); s.start(0, R() * b.duration); return { rate: s.playbackRate, g: g.gain }; };
  const osc = (type, to) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; g.gain.value = 0; o.connect(g).connect(to); o.start(); return { f: o.frequency, g: g.gain }; };
  const bed = (type, f, q, to) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(to); s.start(0, R()); return { f: fl.frequency, g: g.gain }; };
  // the turbine: a whistle from the compressor and one a fifth above, air roaring through it, and a hum from the gears
  motor.gain.value = 0.8; motor.connect(kit.motor);           // (the whine and the guns together stay under the top)
  const w1 = osc('sine', motor), w2 = osc('triangle', motor), w3 = osc('sawtooth', motor), roar = bed('bandpass', 700, 0.7, motor), breath = bed('bandpass', 3200, 1.4, motor), hum = osc('triangle', motor), hum2 = osc('sawtooth', motor), clank = loop(B.clank), squeak = loop(B.squeak), rumble = bed('lowpass', 170, 0.7, out), t1 = osc('sawtooth', out), t2 = osc('sine', out), tair = bed('bandpass', 1500, 2, out), jet = bed('lowpass', 700, 0.6, out);
  const to = (p, v, k = 0.05) => { const w = p._v; if (w !== undefined && Math.abs(v - w) <= Math.max(2e-4, Math.abs(w) * 0.004)) return; p._v = v; p.setTargetAtTime(v, now(), k); };
  let spool = 0, load = 0, turret = 0, wait = 0, mg = 0;
  // ---- the recorded ones
  const real = sfx.engine({ loops: ['tank_engine_idle_loop', 'tank_drive_loop', 'tank_drive_fast_loop'], out: kit.motor, zones: [0.05, 0.32, 0.62, 0.92] }), links = sfx.loop('tank_tracks_loop', kit.motor), ring = sfx.loop('tank_turret_loop', out);
  const using = () => T.sound.recorded && real.ready, own = () => T.sound.engine * T.tank.engineSound, guns = () => T.tank.gunSound * T.sound.hits; let starting = null, stopping = null, fast = 0, turned = 0, still = 0, aimed = null, aimAt = 0, burst = null, rounds = 0;
  function recorded(d, dt, on, tb, pass) {
    const S = T.sound, K = T.tank, boost = tb ? tb.boost : 0, top = Math.max(8, K.topSpeed), go = clamp(d.speed / top), t = now(), here = using();
    if (starting && (starting.over || starting.left < 2.6 || (starting.at < t && (d.gas > 0.1 || d.speed > 1.5)) || (!on && starting.at < t))) { real.clear(0.9); starting = null; }
    const spin = clamp((d.pivot || 0) * 0.5 + Math.abs(d.w) * 0.12, 0, 0.22), rpm = clamp(go * 0.94 + d.gas * 0.07 + spin + boost * 0.12), v = (0.66 + 0.2 * load + 0.14 * go + 0.1 * boost) * S.engine * K.engineSound * 1.5;
    real.update(dt, { rpm, vol: here && !(starting && starting.at > t) ? v * (pass?.vol ?? 1) : 0, pitch: (1 + 0.05 * boost) * (pass?.pitch ?? 1), k: 0.08 });
    // the clank of the tracks: nothing standing still, all of it from 60% of its top speed
    const s = d.track ? Math.max(Math.abs(d.track[0]), Math.abs(d.track[1])) : d.speed, run = clamp(s / (top * 0.6)), soft = d.surf === 2 || d.surf === 5 ? 0.7 : 1; links.to(here && !d.air ? Math.pow(run, 0.8) * 1.15 * K.trackSound * S.chain * 2 * soft * (pass?.vol ?? 1) : here && d.air ? 0.25 * run * K.trackSound : 0, (0.85 + 0.35 * clamp(s / top)) * (pass?.pitch ?? 1), 0.08);
    // braking hard from speed: the whole weight of it coming to a stop. From slower it starts further into the recording, so it ends when the tank does
    fast = Math.max(d.speed, fast - dt * 9); if (on && !stopping && d.braking > 0.6 && !d.air && d.speed > 7 && d.vf > 0) { const q = sfx.play('tank_stop', { to: kit.motor, volume: 1.0 * own(), offset: (1 - clamp(d.speed / top)) * 2.1, cooldown: 3, big: true, keep: true, pitchJitter: 0.03 }); if (q && !q.skipped) stopping = q; }
    if (stopping && (stopping.over || (d.braking < 0.3 && d.speed > 3))) { stopping.stop(0.35); stopping = null; }
    // the turret: as loud as it is quick, in and out over a tenth of a second. When it comes to rest on what you were after, the gears settle
    ring.to(here ? turret * 0.85 * K.turretSound * S.hits : 0, 0.92 + 0.16 * turret, 0.033); if (turret > 0.3) { turned = Math.min(2, turned + dt); still = 0; if (turned > 0.12 && aimed) { aimed.stop(0.15); aimed = null; } } else if (turret < 0.06) still += dt; if (aimed?.over) aimed = null;
    return here;
  }
  return {
    ...hits, B, get engine() { return real; }, get links() { return links; }, get ring() { return ring; }, get aimed() { return aimed; }, get starting() { return starting; },
    // the turret has stopped with something under the sights
    settled(off, onto) { if (turned < 0.35 || still < 0.08 || off > 0.03 || !using()) { if (still > 1.2) turned = 0; return; } turned = 0; if (!onto || onto === 'ground' || onto === 'sky' || now() < aimAt) return; const q = sfx.play('tank_turret_aim', { to: out, volume: 0.6 * T.tank.turretSound * T.sound.hits, secs: 2.6, cooldown: 4 }); if (q && !q.skipped) { aimed = q; aimAt = now() + 4; } },
    update(d, dt, on, tb, pass) {
      const have = recorded(d, dt, on, tb, pass), S = T.sound, K = T.tank, E = have ? 0 : S.engine * K.engineSound, boost = on && tb ? tb.boost : 0; wait -= dt;
      // it winds up and down slowly, whatever your foot does
      const want = on ? d.revs : 0; spool += (want - spool) * (1 - Math.exp(-(want > spool ? 1.5 : 0.7) * dt)); load += (d.gas - load) * clamp(dt * 3); const r = clamp(spool, 0, 1.3), up = Math.pow(r, 1.15), live = clamp(r * 9);
      const f = 520 + 2500 * up + 500 * boost + Math.sin(now() * 5.1) * 6; to(w1.f, f, 0.06); to(w1.g, live * (0.03 + 0.075 * up) * E); to(w2.f, f * 1.498, 0.06); to(w2.g, live * (0.008 + 0.03 * up) * E); to(w3.f, f * 0.5, 0.06); to(w3.g, live * (0.006 + 0.014 * up) * E);
      to(roar.f, 420 + 1250 * up + 300 * boost, 0.08); to(roar.g, live * (0.2 + 0.36 * up + 0.16 * load + 0.2 * boost) * E); to(breath.f, 2600 + 2600 * up, 0.08); to(breath.g, live * (0.03 + 0.11 * up) * E); to(hum.f, 62 + 66 * r, 0.06); to(hum.g, live * (0.2 + 0.1 * load) * E); to(hum2.f, (62 + 66 * r) * 2.01, 0.06); to(hum2.g, live * (0.035 + 0.03 * load) * E);
      to(jet.g, boost * boost * 0.7 * S.turbo); to(jet.f, 600 + 700 * boost + 80 * Math.sin(now() * 37), 0.03);
      // the tracks: how fast the links go by, whichever side goes faster
      const v = d.track ? Math.max(Math.abs(d.track[0]), Math.abs(d.track[1])) : 0, go = clamp(v / 19), q = have ? 0 : K.trackSound * S.chain * 2; const roll = d.air ? 0.35 : 1, soft = d.surf === 2 || d.surf === 5 ? 0.55 : d.surf === 3 || d.surf === 4 ? 1.25 : 0.9;
      to(clank.rate, clamp(0.28 + 0.13 * v / (1 + v * 0.035), 0.28, 1.95), 0.06); to(clank.g, clamp(v / 0.8) * (0.2 + 0.4 * go) * q * roll * soft, 0.06); to(squeak.rate, clamp(0.55 + v * 0.06, 0.55, 1.25), 0.08); to(squeak.g, clamp(v / 0.6) * (0.1 + 0.16 * clamp((d.pivot || 0) + Math.abs(d.w) * 1.2) + 0.05 * go) * q * roll, 0.08); to(rumble.f, 90 + 170 * go, 0.08); to(rumble.g, d.air ? 0 : clamp(v / 2) * (0.35 + 0.6 * go) * q, 0.06);
      // the turret's motor
      const m = have ? 0 : turret * K.turretSound * S.hits; to(t1.f, 128 + 175 * turret, 0.05); to(t1.g, m * 0.05, 0.03); to(t2.f, 620 + 800 * turret, 0.05); to(t2.g, m * 0.045, 0.03); to(tair.g, m * 0.09, 0.03); to(tair.f, 1100 + 900 * turret, 0.05); mg = 0;
    },
    off(dt) { turret = 0; real.off(dt); links.to(0); ring.to(0); for (const q of [stopping, aimed, burst]) q?.stop(0.2); stopping = aimed = burst = null; if (starting) { real.clear(0.3); starting = null; } for (const p of [w1, w2, w3, roar, breath, hum, hum2, clank, squeak, rumble, t1, t2, tair, jet]) to(p.g, 0, 0.06); spool = 0; },
    turret(v) { turret = v; },
    // a starter motor, the igniters ticking, and it lights
    start() { const q = own(); if (T.sound.recorded && sfx.has('tank_start')) { const v = real.over('tank_start', { volume: 0.8 * q, keep: true, cooldown: 0, pitchJitter: 0.02 }); if (v && !v.skipped) { starting = v; starting.at = now() + 1.5; return 1.5; } } for (let i = 0; i < 9; i++) hiss(3800, 3000, 2, 0.1 * q, 0.02, 'bandpass', 0.15 + i * 0.12); tone(70, 420, 0.12 * q, 1.5, 'sawtooth'); tone(190, 900, 0.09 * q, 1.7); hiss(240, 700, 0.7, 0.75 * q, 1.1, 'lowpass', 1.0); tone(64, 40, 0.6 * q, 0.6, 'sine', 1.0); return 1.5; },
    backfire(v) { tone(90, 30, 0.9 * v, 0.4); hiss(900, 90, 0.5, 0.9 * v, 0.4, 'lowpass'); }, nitro() { tone(90, 32, 0.9, 0.7); hiss(300, 2600, 0.6, 0.6, 0.8); hiss(1500, 200, 0.5, 0.8, 0.7, 'lowpass'); }, lift(b) { hiss(2400, 300, 0.7, 0.3 * b, 0.7); },
    // ---- the guns
    cannon() { const v = guns(); if (aimed) { aimed.stop(0.1); aimed = null; } const q = T.sound.recorded ? sfx.play(LIST.cannon, { to: kit.over, volume: 1.7 * v, big: true, keep: true, pitchJitter: 0.04, key: 'cannon' }) : null; if (q) { q.src && kit.duck(-4, 0.3); setTimeout(() => { if (q) q.keep = false; }, 1200); return; } shot(B.cannon, 3.1 * v, 0.97 + R() * 0.06); tone(52, 24, 1.3 * v, 0.9); hiss(5200, 700, 0.5, 1.3 * v, 0.09, 'highpass'); },
    // a shell going off `far` metres away: later, duller and quieter
    // and whatever it landed on: tin, wood, brick, dirt
    blast(far, what, at) {
      const v = T.tank.gunSound * T.sound.hits * clamp(1.35 - far / 190, 0.12, 1), late = Math.min(0.6, far / 340), P = at ? { position: at, delay: late } : { delay: late };
      if (T.sound.recorded && sfx.has('tank_shell_impact')) {
        sfx.play('tank_shell_impact', { ...P, volume: 2.3 * guns(), big: true }); const w = (n, vol, o = {}) => sfx.play(n, { ...P, volume: vol * T.sound.hits, big: true, ...o });
        if (what === 'metal') w(LIST.canBody, 1.5, { rate: 0.8 }); else if (what === 'wood') w(LIST.woodHit, 1.6, { rate: 0.85 }); else if (what === 'chain') w('fence_chain_hit', 1.5); else if (what === 'brick' || what === 'hard' || what === 'stone') kit.clatter(0.6 * v, late + 0.08); else hiss(700, 160, 0.6, 0.4 * v, 0.5, 'lowpass', late + 0.05);
        tone(58, 27, 0.7 * v, 0.5, 'sine', late); return;
      }
      shot(B.blast, 2.2 * v, 0.92 + R() * 0.16, late, 400 + 15000 * Math.exp(-far / 45)); if (what === 'metal') { hiss(1900, 500, 2.5, 0.5 * v, 0.5, 'bandpass', late); tone(410, 250, 0.3 * v, 0.7, 'triangle', late + 0.02); }
    },
    // the breech: open and the case thrown out, the next one shoved in, and shut
    reload(step) {
      const v = T.tank.gunSound * T.sound.hits; if (step === 1) { tone(250, 90, 0.5 * v, 0.1, 'triangle'); hiss(1400, 500, 1.4, 0.5 * v, 0.1); for (let i = 0; i < 4; i++) { const at = 0.2 + i * 0.12 + R() * 0.04, q = 1 - i * 0.24; tone(1240, 1220, 0.17 * v * q, 0.35, 'sine', at); tone(2010, 1985, 0.1 * v * q, 0.25, 'sine', at); hiss(3000, 1600, 2, 0.12 * v * q, 0.04, 'bandpass', at); } }
      else if (step === 2) { hiss(700, 1900, 1.2, 0.34 * v, 0.24); tone(170, 70, 0.6 * v, 0.13, 'triangle', 0.24); hiss(900, 300, 0.9, 0.5 * v, 0.09, 'lowpass', 0.24); }
      else { tone(330, 120, 0.5 * v, 0.07, 'square'); hiss(2400, 900, 1.5, 0.5 * v, 0.06); tone(120, 46, 1.0 * v, 0.24, 'sine', 0.1); tone(540, 300, 0.32 * v, 0.12, 'triangle', 0.1); hiss(1100, 200, 0.7, 0.8 * v, 0.14, 'lowpass', 0.1); }
    },
    // (the recording is two rounds, so it is started again for every second one; the last one's tail is let go)
    mg() { if (T.sound.recorded && sfx.has('tank_mg_burst')) { if (rounds++ % 2) return; const q = sfx.play('tank_mg_burst', { to: out, volume: 1.35 * guns(), pitchJitter: 0.03, cooldown: 0.05, big: true }); if (q && !q.skipped) { burst?.stop(0.12); burst = q; } return; } if (mg++ > 1) return; shot(B.mg, (1.75 + R() * 0.3) * T.tank.gunSound * T.sound.hits, 0.92 + R() * 0.14); if (R() < 0.5) tone(3400 + R() * 1500, 3300, 0.025 * T.sound.hits, 0.09, 'sine', 0.22 + R() * 0.25); }, mgOver() { rounds = 0; hiss(1500, 300, 0.6, 0.32 * T.tank.gunSound, 0.55, 'lowpass'); },
    chip(what, far) { const v = clamp(1 - far / 90) * T.sound.hits; if (v <= 0) return; if (what === 'metal') { const f = 1500 + R() * 1900; tone(f, f * 0.96, 0.16 * v, 0.13, 'triangle'); if (R() < 0.25) tone(3200, 900, 0.09 * v, 0.32); } else hiss(what === 'soil' ? 700 : 2100, 300, 0.9, 0.24 * v, 0.06); },
    ribbon() { for (let i = 0; i < 9; i++) hiss(2200 + R() * 2600, 700, 0.9, 0.22 * T.sound.hits, 0.06 + R() * 0.08, 'bandpass', 0.35 + i * 0.09 + R() * 0.06); },
  };
}
