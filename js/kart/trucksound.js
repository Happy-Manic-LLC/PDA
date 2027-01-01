// Go-kart test: CAP CRUSHER's sounds.
// The V8 is three recorded loops, idling, half open and flat out (assets/audio/truck), run by the engine in sfx.js; its starts and the
// throttle blips are recordings too, and the loops drop under them, so there is only ever one engine. The blower, the thuds,
// the boom, the crunch, the crackle on the overrun and the glass are made in code. DIOKO-KRUSHER has the same engine, 8% lower.
// Until the files are in, or "Use the recordings" is off, the V8 is made in code as well, as follows. It is two loops of the same 64 firings: one all thump (idling, coasting) and one with a rasp on it (on the gas).
// They run in step at one speed, so pitch follows the revs without the sound ever splitting in two. A cross-plane V8 fires
// unevenly down each pipe, and that uneven beat is what makes it rumble. On top: the blower's whine, pops when you lift
// off, a roar on nitro. sound.js owns the speakers and calls this; the engine goes out uncompressed, like the kart's.
import { LIST } from './sfx.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const DEEP = 0.8;                                        // FLIP TOP's: the same recordings, this much lower (a bigger engine), with a lope at idle and far more blower
const REC = 1.48, SICK = 0.92;                            // the recordings' loudness against the made-up one's, and how much lower DIOKO-KRUSHER's is
const BASE = 64;                                          // firings a second at playback speed 1
const BEAT = [1, 0.66, 0.9, 0.52, 0.97, 0.74, 0.58, 0.88], LATE = [0, 0.1, -0.05, 0.13, 0.02, -0.08, 0.11, 0.03];

// weight hitting things, and things giving way under it: the tank makes the same noises (tanksound.js)
export const buildHits = ({ tone, hiss }) => ({
  thud(v) { v = clamp(v); tone(84, 38, 0.3 + 0.55 * v, 0.2); hiss(420, 120, 0.7, 0.18 + 0.3 * v, 0.12, 'lowpass'); hiss(1500, 700, 2.5, 0.1 * v, 0.09, 'bandpass', 0.02); },
  boom(v) { v = clamp(v); tone(66, 25, 0.5 + 0.5 * v, 0.45 + 0.35 * v); tone(120, 44, 0.45 * v, 0.2); hiss(900, 70, 0.6, 0.35 + 0.45 * v, 0.35 + 0.3 * v, 'lowpass'); for (let i = 0; i < 4; i++) tone(310 + Math.random() * 420, 240, 0.06 * v, 0.12, 'triangle', 0.05 + i * 0.05); },
  // metal giving way: a groan, and a run of short buckling cracks
  crush(v) { v = clamp(v, 0.15); const n = 3 + Math.round(v * 6); tone(190 + Math.random() * 60, 74, 0.34 * v, 0.28, 'sawtooth'); hiss(520, 170, 1.2, 0.55 * v, 0.24); for (let i = 0; i < n; i++) { const at = i * 0.032 + Math.random() * 0.03, f = 700 + Math.random() * 2100; hiss(f, f * 0.55, 3.2, 0.5 * v * (1 - i / n * 0.5), 0.045 + Math.random() * 0.05, 'bandpass', at); tone(f * 0.42, f * 0.33, 0.09 * v, 0.08, 'square', at); } tone(88, 42, 0.5 * v, 0.16); },
  glass() { hiss(6200, 3600, 0.7, 0.42, 0.22, 'highpass'); for (let i = 0; i < 16; i++) { const f = 2600 + Math.random() * 4200; tone(f, f * 0.985, 0.075 * (1 - i / 22), 0.1 + Math.random() * 0.16, 'sine', 0.02 + Math.random() ** 1.6 * 0.6); } },
});
export function buildTruckSound({ ac, out, motor, noise, hiss, tone, T, sfx, him = false, deep = false, loud = () => T.truck.engineSound }) {          // (deep = FLIP TOP's one big engine; loud = the panel's slider for whoever is in it)
  const rate = ac.sampleRate, per = Math.round(rate / BASE), N = per * 64, now = () => ac.currentTime;
  function loopOf(rasp) {
    const b = ac.createBuffer(1, N, rate), d = b.getChannelData(0), len = Math.round(rate * 0.075);
    for (let k = 0; k < 64; k++) {
      const amp = BEAT[k % 8] * (0.9 + Math.random() * 0.2), at = Math.round((k + LATE[k % 8]) * per) + N, f = 74 * (0.97 + Math.random() * 0.06); let lp = 0;
      for (let i = 0; i < len; i++) { const t = i / rate, e = Math.exp(-t * 48) * Math.min(1, i / 26); lp += (Math.random() * 2 - 1 - lp) * (rasp ? 0.34 : 0.1);
        d[(at + i) % N] += amp * e * (Math.sin(6.2832 * f * t) * 0.62 + Math.sin(6.2832 * f * 2.02 * t + 0.4) * 0.85 + Math.sin(6.2832 * f * 3.97 * t) * (rasp ? 0.46 : 0.5) + Math.sin(6.2832 * f * 7.1 * t) * (rasp ? 0.3 : 0.14) + lp * (rasp ? 1.1 : 0.5) * Math.exp(-t * 30)); }
    }
    let mean = 0, sq = 0; for (const v of d) mean += v / N; for (let i = 0; i < N; i++) { d[i] = Math.tanh((d[i] - mean) * (rasp ? 1.7 : 1.1)); sq += d[i] * d[i] / N; } const g = 0.24 / Math.sqrt(sq); for (let i = 0; i < N; i++) d[i] *= g;
    return b;
  }
  const bus = ac.createGain(), tame = ac.createBiquadFilter(); bus.gain.value = 0; tame.type = 'lowpass'; tame.frequency.value = 900; const floor = ac.createBiquadFilter(); floor.type = 'highpass'; floor.frequency.value = 48; bus.connect(tame).connect(floor).connect(motor);       // (what no laptop or phone can play only eats the room left for what they can)
  const t0 = now() + 0.02, play = (b) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(bus); s.start(t0); return { s, g }; }, soft = play(loopOf(false)), hard = play(loopOf(true));
  // the recorded one
  const make = () => sfx.engine({ loops: ['truck_engine_idle_loop', 'truck_engine_mid_loop', 'truck_engine_full_loop'], out: motor, blips: LIST.truckRev, blipGain: 1.25, blipWait: 1.3, hot: [{ name: 'truck_engine_pull_loop', rate: [0.8, 1.72] }, { name: 'truck_engine_roar_loop', rate: [0.52, 1.06] }], belly: deep ? 0.95 : 0.62 }), real = make(), low = him ? SICK : deep ? DEEP : 1, mine = () => (him ? 1 : deep ? T.flip.engineSound : loud());
  const using = () => real.ready && T.sound.recorded, own = () => T.sound.engine * mine(), over = (what, v, o = {}) => (T.sound.recorded ? real.over(what, { volume: v * own(), rate: low, ...o }) : null); let starting = null, still = 0;
  const osc = (type) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; g.gain.value = 0; o.connect(g).connect(out); o.start(); return { f: o.frequency, g: g.gain }; }, w1 = osc('triangle'), w2 = osc('sine');
  const bed = (type, f, q) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(out); s.start(0, Math.random()); return { f: fl.frequency, g: g.gain }; }, jet = bed('lowpass', 420, 0.7), tear = bed('bandpass', 1250, 0.8), tyres = bed('bandpass', 210, 0.7);
  const to = (p, v, k = 0.04) => { const w = p._v; if (w !== undefined && Math.abs(v - w) <= Math.max(2e-4, Math.abs(w) * 0.004)) return; p._v = v; p.setTargetAtTime(v, now(), k); };
  let revs = 0.1, load = 0, armed = 0, live = false, gear = 0, shift = 0, sang = 0;
  // three gears, only for the ear: the revs climb, drop at the change with a bang, and climb again. [where it changes up, the revs it drops to]
  const GEARS = [[0.36, 0.12], [0.68, 0.5], [9, 0.6]];
  function gears(d, dt, on) {
    shift = Math.max(0, shift - dt); sang += dt; if (!on || d.speed < 1) gear = 0; const x = d.revs, low0 = gear ? GEARS[gear - 1][0] : 0;
    if (!d.air && shift === 0 && !(d.labour > 0.2)) { if (x > GEARS[gear][0]) { gear++; shift = 0.2; if (d.gas > 0.6 && sang > 0.9) { sang = 0; crackle(0.42 * T.sound.engine); } } else if (gear && x < low0 - 0.09) { gear--; shift = 0.12; } }
    const a = gear ? GEARS[gear - 1][0] : 0, b = gear > 1 ? 1 : GEARS[gear][0], q = clamp((x - a) / (b - a), 0, 1.25), from = GEARS[gear][1]; return Math.max(from + (0.98 - from) * q, d.air ? x : 0, 0.42 * load);
  }
  const crackle = (v) => { for (let i = 0, at = 0.03; i < 3 + v * 6; i++, at += 0.05 + Math.random() * 0.15) { const q = v * (0.45 + Math.random() * 0.55); hiss(1900 + Math.random() * 900, 260, 0.6, 0.5 * q, 0.06 + Math.random() * 0.05, 'lowpass', at); tone(170 + Math.random() * 60, 62, 0.42 * q, 0.09, 'sine', at); } };
  return {
    get engine() { return real; }, get starting() { return starting; },
    // pass = how it sounds going by a camera that stands still: { pitch, vol } (sound.js)
    update(d, dt, on, tb, pass) {
      const S = T.sound, E = S.engine, K = mine(), boost = on && tb ? tb.boost : 0; live = on;
      revs += ((on ? d.revs : 0.02) - revs) * clamp(dt * 9); load += (d.gas - load) * clamp(dt * 7);
      // let go of the gas with the revs up: it pops and bangs down the pipes
      if (on && d.gas > 0.6 && d.revs > 0.42) armed = Math.min(1, armed + dt * 2.5); else if (on && d.gas < 0.15 && armed > 0.35) { const v = clamp(armed * (0.35 + revs * 0.7)); crackle(v * E); armed = 0; } else if (d.gas < 0.15) armed = 0;
      // a tap on the gas while it stands there: it barks. Pulling away, the loops take over from it
      still = d.speed < 1.2 ? still + dt : 0; if (real.tapped(d, on) && !him) real.blip(own()); if (d.speed > 3 && real.front && !starting) real.clear(0.5);
      // the start runs on by itself until you touch the gas or it is over
      if (starting && (starting.over || starting.left < 0.7 || !on && starting.at < now() || (on && !him && starting.at < now() && (d.gas > 0.1 || d.speed > 1.5)))) { real.clear(0.45); starting = null; }
      // leaning on a wall, or on a pile with its wheels slipping: the revs are dragged down and it beats against it
      const lab = on ? d.labour || 0 : 0, dig = on ? d.dozer || 0 : 0, push = dig > 0 ? dig * (1 - 0.55 * boost) : 0, lug = dig < 0 ? dig * 0.13 : Math.max(lab * (0.13 + 0.05 * Math.sin(now() * 23) + 0.03 * Math.sin(now() * 37)), dig * (0.17 + 0.03 * Math.sin(now() * 19)));          // (dig: the plow, and what is in front of it)
      const r = (1 - lug) * (0.5 + 2.05 * Math.pow(clamp(revs, 0, 1.3), 1.15)) * (1 + 0.13 * boost), v = on ? (0.56 + 0.34 * load + 0.12 * revs + 0.14 * boost + 0.16 * lab) * (1 + 0.34 * push) * E * K * (shift > 0.09 && load > 0.5 ? 0.55 : 1) : 0;
      to(soft.s.playbackRate, r * (deep ? low : 1), 0.03); to(hard.s.playbackRate, r * (deep ? low : 1), 0.03); const x = clamp(load * 0.75 + revs * 0.25); to(soft.g.gain, Math.cos(x * 1.45)); to(hard.g.gain, Math.sin(x * 1.45) * 0.92); 
      // FLIP TOP's: a big cam, so it stumbles along when it idles: two beats, a gap, a beat. And the uneven thump made in code stays in underneath
      const slow = on && deep ? clamp(1 - (revs - 0.1) * 3.2) * clamp(1 - load * 1.4) : 0, bt = now() * 5.2, lope = slow * [1, -0.55, 0.7, -1][(bt | 0) % 4] * Math.sin((bt % 1) * Math.PI) ** 0.6;
      to(bus.gain, using() ? (deep ? v * (0.34 + 0.4 * slow) * (1 + 0.4 * lope) : 0) : v, on ? 0.03 : 0.09);
      const q = on || starting ? { rpm: (on ? gears(d, dt, on) : 0) * 0.94 + 0.12 * boost, load: on ? clamp(load * 1.15 + boost) : 0, up: 0.1, down: shift > 0 ? 0.07 : 0.3, vol: using() && !(starting && starting.at > now()) ? v * REC * (d.miss ?? 1) * (pass?.vol ?? 1) : 0, pitch: low * (1 - lug) * (1 + 0.05 * boost) * (d.sick ?? 1) * (pass?.pitch ?? 1) } : null; if (!q) real.off(dt); else { if (deep) { q.vol *= 1 + 0.34 * lope; q.pitch *= 1 + 0.035 * lope; } real.update(dt, q); } to(tame.frequency, 760 + load * 1300 + revs * 1500 + boost * 1400, 0.08);
      const up = Math.pow(clamp(revs, 0, 1.2), 1.1), wf = deep ? 410 + 2150 * up + 320 * boost : 340 + 1500 * up + 260 * boost, wg = on ? (deep ? 0.014 + 0.15 * up * (0.35 + 0.65 * load) : 0.012 + 0.066 * load * (0.3 + revs)) * S.turbo * K : 0; to(w1.f, wf, 0.04); to(w1.g, wg); to(w2.f, wf * 2.01); to(w2.g, wg * (deep ? 0.6 : 0.4));
      to(jet.g, boost * boost * 0.55 * S.turbo, 0.05); to(jet.f, 380 + 300 * boost + 60 * Math.sin(now() * 31), 0.03); to(tear.g, boost * boost * 0.2 * S.turbo + (tb && on ? tb.near * 0.08 : 0), 0.05);
      const go = clamp(d.speed / 14); to(tyres.g, d.air ? 0 : go * 0.2 + clamp(d.slide / 8) * 0.16, 0.06); to(tyres.f, 130 + go * 170, 0.08);
    },
    off(dt) { for (const p of [bus.gain, w1.g, w2.g, jet.g, tear.g, tyres.g]) to(p, 0, 0.05); armed = 0; real.off(dt); if (starting) { real.clear(0.3); starting = null; } },
    // Says how long until the gas works. Once in twenty CAP CRUSHER coughs, dies, and has to be asked again
    start(fail = !him && Math.random() < 1 / 20) {
      if (starting) { real.clear(0.05); starting = null; }
      if (him) { const v = over('truck_start_rough', 1.2, { keep: true }); if (v && !v.skipped) { starting = v; starting.at = 0; } return 2.2; }
      if (sfx.has('truck_start') && T.sound.recorded) {
        const wait = fail && sfx.has('truck_start_fail') ? 2.25 : 0; if (wait) sfx.play('truck_start_fail', { to: motor, volume: 1.25 * own(), pitchJitter: 0, keep: true, cooldown: 0 });
        const v = over('truck_start', 0.92, { keep: true, delay: wait, cooldown: 0, pitchJitter: 0.02 }); if (v && !v.skipped) { starting = v; starting.at = now() + wait + 0.95; starting.failed = !!wait; return wait + 0.95; }
      }
      for (let i = 0; i < 6; i++) { tone(96 + (i % 2) * 16, 70, 0.3, 0.09, 'triangle', i * 0.12); hiss(500, 300, 1, 0.12, 0.08, 'bandpass', i * 0.12); } tone(74, 40, 0.8, 0.4, 'sine', 0.74); hiss(1500, 200, 0.6, 0.5, 0.35, 'lowpass', 0.74); return 0.8; },
    backfire(v) { crackle(v); tone(150, 44, 0.8 * v, 0.16); hiss(2600, 300, 0.5, 0.8 * v, 0.1, 'lowpass'); },
    // a throttle blip: the wheels coming down, or DIOKO-KRUSHER seeing you
    rev(v = 1) { if (T.sound.recorded) { real.s.blipAt = 0; return real.blip(v * own()); } },
    nitro() { over('truck_rev_04', 1.2, { drop: 0.5, cooldown: 0.6 }); tone(98, 34, 0.95, 0.5); hiss(2600, 240, 0.5, 0.75, 0.55, 'lowpass'); hiss(700, 3200, 0.8, 0.2, 0.35); },
    lift(b) { crackle(0.5 + 0.5 * b); hiss(2400, 500, 0.8, 0.22 * b, 0.35); },
    ...buildHits({ tone, hiss }),
  };
}
