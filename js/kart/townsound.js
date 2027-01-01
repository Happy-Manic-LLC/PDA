// Go-kart test: what PUT IT BACK sounds like (putback.js, plow.js). Steel being dragged along a road, and a tornado played backward: every whoosh swells
// and stops dead instead of fading, wood clacks together, bricks clink home one after another, the roof lands. Each property that is finished plays a note,
// one higher than the last, so a street is a tune. All of it is made here. It has a slider of its own in the SOUND MIXER: T.sound.town.
const R = Math.random, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// the tune: C, the five that always go together, up and up
const SCALE = [0, 2, 4, 7, 9], note = (i) => 261.63 * 2 ** ((SCALE[(i - 1) % 5] + 12 * Math.floor((i - 1) / 5)) / 12);

// how much louder than written, one by one: measured next to the engine, which drowned most of them
const BOOST = { clink: 3, fell: 3, go: 3, lift: 3.6, wall: 2.6, clack: 3.4, pane: 4.5, door: 2.8, spin: 5, roof: 1.9, hmm: 3.2, brick: 5, thing: 3.8, things: 4.5, tree: 3.4, pole: 2.5, light: 5, note: 1.9, chord: 1.9, hum: 1.7, ding: 1.9, groan: 2, glug: 3, flap: 5, land: 2, ram: 2.4, scrape: 2 };
export function buildTownSound({ ready, spot: spot0, hiss, tone, as, V, sound, now }) {
  let P = null, B = 1; const last = {}, far = 105, spot = (p, v, r) => { const g = spot0(p, v * B, r); B = 1; return g; };
  // (three houses at once say a lot of things in the same moment: the same one not twice within a few hundredths of a second)
  const gate = (k, s) => { const t = now().ac.currentTime; if (t - (last[k] ?? -9) < s) return false; last[k] = t; return true; }, go = (k, s, fn) => as((...a) => { if (!ready() || !gate(k, s)) return; B = BOOST[k] || 1; fn(now().ac.currentTime + 0.006, ...a); });
  // backward: nothing, more, more, stop
  function back(to, t, secs, v, f0, f1, q = 0.9) { const { ac } = now(), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = sound.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(v, t + secs * 0.96); g.gain.linearRampToValueAtTime(0.0001, t + secs); s.connect(f).connect(g).connect(to); s.start(t, R()); s.stop(t + secs + 0.02); }
  const clack = (g, t, v, f = 320 + R() * 260) => { tone(g, t, 0.055, v * 0.8, 'triangle', f, f * 0.72); tone(g, t, 0.03, v * 0.4, 'square', f * 2.7, f * 2.2); hiss(g, t, 0.022, v, 'bandpass', 1500 + R() * 1100, 1000, 1.6); }, clink = (g, t, v) => { const f = 1500 + R() * 900; tone(g, t, 0.06, v * 0.5, 'sine', f, f * 0.98); tone(g, t, 0.045, v * 0.3, 'triangle', f * 1.62, f * 1.58); hiss(g, t, 0.018, v * 0.8, 'bandpass', 2900, 1900, 2); };
  const thump = (g, t, k) => { tone(g, t, 0.34, 0.95 * k, 'sine', 112, 38); tone(g, t, 0.12, 0.6 * k, 'triangle', 230, 82); hiss(g, t, 0.2, 0.9 * k, 'lowpass', 1700, 180); hiss(g, t, 0.06, 0.5 * k, 'bandpass', 900, 500, 0.8); };
  return {
    plow: {
      // all the time it is on: scrape = how fast the edge goes over the road, load = how much is in front of it
      set: as((scrape, load, v) => {
        if (!P && !(scrape > 0.01)) return; if (!ready()) { if (P) P.g.gain.value = P.h.gain.value = 0; return; } const { ac, out } = now(), t = ac.currentTime;
        if (!P) { const n = ac.createBufferSource(), n2 = ac.createBufferSource(), g = ac.createGain(), h = ac.createGain(), lp = ac.createBiquadFilter(), body = ac.createBiquadFilter(), rum = ac.createBiquadFilter(), bg = ac.createGain(), ring = [[612, 9], [1180, 14], [1735, 16], [2890, 12]].map(([f, q]) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; return b; }), wob = ac.createOscillator(), wg = ac.createGain(); n.buffer = n2.buffer = sound.noise; n.loop = n2.loop = true; n2.playbackRate.value = 0.5; body.type = 'bandpass'; body.frequency.value = 1500; body.Q.value = 0.5; bg.gain.value = 0.34; lp.type = 'lowpass'; lp.frequency.value = 6500; rum.type = 'bandpass'; rum.frequency.value = 210; rum.Q.value = 0.8; for (const b of ring) { const q = ac.createGain(); q.gain.value = 1.5; n.connect(b).connect(q).connect(lp); } n.connect(body).connect(bg).connect(lp); lp.connect(g); n2.connect(rum).connect(h); wob.frequency.value = 11; wg.gain.value = 70; wob.connect(wg); for (const b of ring) wg.connect(b.frequency); g.gain.value = h.gain.value = 0; n.start(); n2.start(); wob.start(); P = { n, g, h, ring, wob, lp }; }
        if (P.to !== out) { P.g.connect(out); P.h.connect(out); P.to = out; } const k = scrape ** 0.7; P.n.playbackRate.setTargetAtTime(0.72 + 0.5 * v + R() * 0.05, t, 0.08); P.g.gain.setTargetAtTime(0.25 * BOOST.scrape * k * (0.86 + R() * 0.28) * V(), t, 0.05); P.h.gain.setTargetAtTime(0.9 * BOOST.scrape * k * clamp(load * 0.9) * V(), t, 0.09); P.wob.frequency.setTargetAtTime(7 + 13 * v, t, 0.1); P.lp.frequency.setTargetAtTime(3600 + 4200 * v - 900 * clamp(load), t, 0.1);
      }),
      ram: as((down) => { if (!ready()) return; const t = now().ac.currentTime + 0.005, g = spot(null, 0.4 * BOOST.ram); tone(g, t, down ? 0.2 : 0.34, 0.25, 'sawtooth', down ? 210 : 120, down ? 120 : 230, 0.8); hiss(g, t, down ? 0.2 : 0.34, 0.35, 'bandpass', down ? 2600 : 1500, down ? 1200 : 3000, 2); }),
      land: as(() => { if (!ready()) return; const t = now().ac.currentTime + 0.005, g = spot(null, 0.55 * BOOST.land); thump(g, t, 0.5); for (const [f, v] of [[418, 0.3], [1043, 0.2], [1690, 0.12]]) tone(g, t, 0.34, v, 'triangle', f, f * 0.985); hiss(g, t, 0.1, 0.6, 'bandpass', 3200, 1800, 0.8); }),
      // the big one: it has just been dropped on the front of the truck from a great height
      clang: as(() => { if (!ready()) return; const t = now().ac.currentTime + 0.005, g = spot(null, 0.95); thump(g, t, 1); for (const [f, v, l] of [[196, 0.5, 1.3], [311, 0.4, 1.6], [523, 0.34, 1.5], [873, 0.24, 1.1], [1417, 0.17, 0.8], [2290, 0.1, 0.5]]) { tone(g, t, l, v, 'triangle', f, f * 0.99); tone(g, t + 0.004, l * 0.8, v * 0.4, 'sine', f * 1.013, f); } hiss(g, t, 0.13, 1, 'bandpass', 3800, 1500, 0.7); for (const q of [0.19, 0.31, 0.39]) { tone(g, t + q, 0.3, 0.16, 'triangle', 540 + R() * 60, 530); hiss(g, t + q, 0.04, 0.3, 'bandpass', 2600, 1700, 1); } }),
    },
    town: {
      clink: go('clink', 0.045, (t, k, at) => { const g = spot(at, 0.3 + 0.45 * k); for (let i = 0; i < 2 + k * 4; i++) (R() < 0.5 ? clink : clack)(g, t + R() * 0.09, 0.35 + 0.4 * k); }),
      fell: go('fell', 0.05, (t, k, at, what) => { const g = spot(at, 0.25 + 0.6 * k); if (/tin|plate|pipe|blade/.test(what)) for (const f of [420, 930, 1510]) tone(g, t, 0.2, 0.2, 'triangle', f * (0.9 + R() * 0.2), f * 0.9); else clack(g, t, 0.7); hiss(g, t, 0.12, 0.5 * k, 'lowpass', 900, 160); }),
      // enough of it is clear: a short rising chirp of steel, just before the noise
      go: go('go', 0.08, (t, at, i) => { const g = spot(null, 0.2), f = note(Math.min(i, 14)) / 2; tone(g, t, 0.09, 0.4, 'triangle', f, f * 1.5); tone(g, t + 0.07, 0.12, 0.3, 'triangle', f * 2, f * 2); }),
      lift: go('lift', 0.06, (t, at, pace) => { const g = spot(at, 0.75, far), l = 0.9 / pace; back(g, t, l, 0.9, 190, 1500); back(g, t + l * 0.25, l * 0.95, 0.5, 700, 3400, 1.4); for (let i = 0; i < 9; i++) clack(g, t + R() * l * 0.5, 0.16 + R() * 0.16); }),
      wall: go('wall', 0.05, (t, at) => { const g = spot(at, 0.8, far); thump(g, t, 0.55); clack(g, t, 0.9, 260); clack(g, t + 0.03, 0.6, 410); }),
      clack: go('clack', 0.04, (t, at) => { const g = spot(at, 0.6, far); for (let i = 0; i < 6; i++) clack(g, t + i * 0.026 + R() * 0.012, 0.35 + i * 0.07); }),
      pane: go('pane', 0.04, (t, at) => { const g = spot(at, 0.42, 80); hiss(g, t, 0.03, 0.5, 'bandpass', 2200, 1200, 1.2); tone(g, t, 0.05, 0.5, 'sine', 520, 300); for (const f of [2100, 3170]) tone(g, t + 0.012, 0.16, 0.1, 'sine', f * (0.95 + R() * 0.1), f); }),
      door: go('door', 0.06, (t, at) => { const g = spot(at, 0.75, 90); back(g, t - 0.0 + 0.0, 0.02, 0.1, 300, 500); thump(g, t, 0.45); clack(g, t, 1, 210); tone(g, t + 0.03, 0.05, 0.3, 'square', 1750, 1500); }),
      // the roof coming round and round on its way down
      spin: go('spin', 0.1, (t, at, pace) => { const g = spot(at, 0.8, far), l = 0.72 / pace, { ac } = now(), m = ac.createGain(), o = ac.createOscillator(), q = ac.createGain(); m.gain.value = 0.6; o.frequency.setValueAtTime(5, t); o.frequency.linearRampToValueAtTime(13, t + l); q.gain.value = 0.4; o.connect(q).connect(m.gain); m.connect(g); o.start(t); o.stop(t + l + 0.05); back(m, t, l, 1.1, 1900, 360, 0.8); back(m, t, l, 0.5, 3600, 900, 1.5); }),
      roof: go('roof', 0.05, (t, at, k = 1) => { const g = spot(at, 0.55 + 0.55 * k, 130); thump(g, t, 1); clack(g, t, 1, 190); for (let i = 0; i < 7; i++) clack(g, t + 0.04 + R() * 0.16, 0.5 * R()); }),
      hmm: go('hmm', 0.4, (t, at) => { const g = spot(at, 0.5, 90); tone(g, t, 0.16, 0.4, 'triangle', 330, 311, 0.8); tone(g, t + 0.2, 0.3, 0.4, 'triangle', 247, 208, 0.7); }),
      brick: go('brick', 0.035, (t, at) => { const g = spot(at, 0.42, 80); clink(g, t, 0.9); hiss(g, t, 0.05, 0.4, 'lowpass', 700, 240); }),
      thing: go('thing', 0.045, (t, at, name = '') => { const g = spot(at, 0.5, 80); if (/toilet|tub|fridge|stove|lamp|tv/.test(name)) { const f = 900 + R() * 500; tone(g, t, 0.13, 0.35, 'triangle', f, f * 0.96); clink(g, t, 0.5); } else { tone(g, t, 0.09, 0.6, 'sine', 190, 90); clack(g, t, 0.5); } }),
      things: go('things', 0.1, (t, at, n) => { const g = spot(at, 0.5, 90); back(g, t, 0.5, 0.35, 500, 2600, 1.2); for (let i = 0; i < Math.min(12, n); i++) (i % 3 ? clack : clink)(g, t + 0.45 + R() * 0.4, 0.35 + R() * 0.3); }),
      tree: go('tree', 0.06, (t, at) => { const g = spot(at, 0.6, 80); back(g, t, 0.3, 0.6, 900, 4200, 0.7); tone(g, t + 0.28, 0.2, 0.4, 'triangle', 150, 92); hiss(g, t + 0.3, 0.4, 0.3, 'bandpass', 4200, 2600, 0.6); }),
      // up, and the wire goes tight: a low string, plucked
      pole: go('pole', 0.08, (t, at) => { const g = spot(at, 0.7, 100); back(g, t, 0.42, 0.4, 300, 1400); thump(g, t + 0.42, 0.4); for (const [f, v] of [[147, 0.5], [294, 0.25], [443, 0.14], [1180, 0.07]]) tone(g, t + 0.45, 0.8, v, 'sawtooth', f * 1.07, f); }),
      light: go('light', 0.05, (t, at) => { const g = spot(at, 0.3, 70); tone(g, t, 0.025, 0.5, 'square', 1900, 1300); tone(g, t + 0.05, 0.5, 0.16, 'triangle', 120, 120.5, 0.7); tone(g, t + 0.05, 0.4, 0.08, 'triangle', 360, 361, 0.6); }),
      // a whole street of them: the hum comes up
      hum: go('hum', 0.5, (t, at) => { const g = spot(at, 0.7, 260); for (let i = 0; i < 5; i++) tone(g, t + i * 0.07, 0.03, 0.35, 'square', 1500 + i * 120, 1100); for (const [f, v] of [[120, 0.34], [240, 0.2], [361, 0.12], [602, 0.05]]) { tone(g, t + 0.1, 2.2, v, 'triangle', f * 0.94, f, 0.6); } }),
      // the tune. A piano somebody left in the road
      note: go('note', 0.03, (t, i, at) => { void at; const g = spot(null, 0.34), f = note(Math.min(i, 21)); for (const [m, v, l] of [[1, 0.6, 1.1], [2, 0.26, 0.8], [3.01, 0.12, 0.5], [5.02, 0.05, 0.3]]) tone(g, t, l, v, 'triangle', f * m, f * m); tone(g, t, 0.9, 0.3, 'sine', f / 2, f / 2); hiss(g, t, 0.02, 0.25, 'bandpass', 2600, 1800, 1.5); }),
      chord: go('chord', 0.5, (t) => { const g = spot(null, 0.34); [1, 3, 4, 6, 8, 9, 11].forEach((n, k) => { const f = note(n); tone(g, t + k * 0.075, 1.9, 0.34, 'triangle', f, f); tone(g, t + k * 0.075, 1.4, 0.12, 'sine', f * 2, f * 2); }); }),
      ding: go('ding', 0.3, (t, at) => { const g = spot(at, 0.6, 110); for (const q of [0, 0.22]) for (const [m, v] of [[1, 0.5], [2.76, 0.2], [5.4, 0.1]]) tone(g, t + q, 1, v, 'sine', 1568 * m, 1565 * m); }),
      groan: go('groan', 0.3, (t, at) => { const g = spot(at, 0.9, 190); back(g, t, 1.5, 0.6, 130, 900); tone(g, t, 1.5, 0.35, 'sawtooth', 62, 118, 0.85); tone(g, t + 0.1, 1.3, 0.14, 'square', 190, 377, 0.8); hiss(g, t, 1.5, 0.4, 'bandpass', 620, 1400, 9); }),
      // ten thousand gallons, the other way
      glug: go('glug', 0.3, (t, at) => { const g = spot(at, 0.8, 150); for (let i = 0; i < 9; i++) { const q = t + i * 0.13 + R() * 0.03, f = 150 + i * 34; tone(g, q, 0.11, 0.55, 'sine', f, f * 1.9); } hiss(g, t, 1.3, 0.3, 'bandpass', 500, 1700, 1); }),
      flap: go('flap', 0.2, (t, at) => { const g = spot(at, 0.7, 120); hiss(g, t, 0.09, 0.9, 'lowpass', 1500, 300); for (let i = 0; i < 6; i++) hiss(g, t + 0.14 + i * 0.1, 0.06, 0.25, 'bandpass', 900, 500, 1); }),
      // no church anywhere, and nobody asks
      bells: as(() => { if (!ready()) return; const t = now().ac.currentTime + 0.01, g = spot(null, 0.3); [[0, 392], [0.62, 329.6], [1.24, 349.2], [1.86, 261.6], [2.9, 261.6], [3.52, 349.2], [4.14, 392], [4.76, 261.6], [5.7, 523.3], [5.7, 261.6]].forEach(([q, f]) => { for (const [m, v, l] of [[0.5, 0.35, 3.4], [1, 0.5, 2.8], [1.19, 0.28, 2.2], [1.5, 0.18, 1.8], [2, 0.3, 1.5], [2.74, 0.14, 0.9], [4.1, 0.07, 0.5]]) tone(g, t + q, l, v, 'sine', f * m, f * m * 0.999); hiss(g, t + q, 0.03, 0.2, 'bandpass', 2400, 1500, 1); }); }),
    },
    coin: as(() => { if (!ready() || !gate('coin', 0.1)) return; const t = now().ac.currentTime + 0.3, g = spot(null, 0.14); tone(g, t, 0.07, 0.4, 'square', 1318, 1318, 0.8); tone(g, t + 0.07, 0.2, 0.4, 'square', 1760, 1760, 0.4); }),
  };
}
