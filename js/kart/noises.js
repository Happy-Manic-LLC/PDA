// Go-kart test: three sounds that are more than one recording each.
//   the monster truck's horn: a tap is a toot, a press is a blast, and leaning on it holds for as long as you lean on it
//   fireworks: one of four bangs at the place it went off, late by as long as the sound takes to get here
//   the corn: a rush of stalks that follows how fast you are going, snaps on top, and a last crash as you burst out of the far side
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), CORN = ['corn_crunch_01', 'corn_crunch_02', 'corn_crunch_03'];

export function buildHorn(sfx, vol) {
  const TAP = 0.17, HOLD = 0.5, JOIN = 0.12, s = { st: 'off', t0: 0, last: null }; let a = null, loop = null, bus = null;
  const ac = () => sfx.context, here = () => !!(sfx.B.truck_horn_long && sfx.B.truck_horn_hold_loop && sfx.B.truck_horn_toot);
  function voice(name, { at = ac().currentTime, from = 0, looped = false, fade = 0.012 } = {}) { const src = ac().createBufferSource(), g = ac().createGain(); src.buffer = sfx.B[name]; src.loop = looped; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + fade); src.connect(g).connect(bus); src.start(at, Math.min(from, src.buffer.duration - 0.02)); return { src, g, end(secs) { const t = ac().currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, secs / 3); try { src.stop(t + secs * 2); } catch { /* it had ended */ } } }; }
  return {
    s, get here() { return here(); }, get on() { return s.st === 'down' || s.st === 'held'; },
    press() { if (!bus) { bus = ac().createGain(); bus.connect(sfx.out); } bus.gain.value = 0.95 * vol(); a?.end(0.05); loop?.end(0.05); loop = null; s.t0 = ac().currentTime; s.st = 'down'; s.last = 'start'; a = voice('truck_horn_long', { fade: 0.006 }); },
    // (nobody knows yet whether this is a tap: the long one starts, and turns into whichever it was when the thumb comes off)
    let_go() { if (s.st === 'off') return; const l = ac().currentTime - s.t0; if (s.st === 'held') { loop.end(0.07); loop = null; voice('truck_horn_release', { fade: 0.03 }); s.last = 'release'; } else { const tap = l < TAP; a.end(0.05); a = voice(tap ? 'truck_horn_toot' : 'truck_horn_blast', { from: l, fade: 0.04 }); s.last = tap ? 'toot' : 'blast'; } s.st = 'off'; },
    // still leaning on it: the loop takes over. It starts just before its own seam, so it carries on from the note that is sounding
    update() { if (s.st !== 'down' || ac().currentTime - s.t0 < HOLD) return; s.st = 'held'; s.last = 'hold'; a.end(JOIN); a = null; loop = voice('truck_horn_hold_loop', { looped: true, from: sfx.B.truck_horn_hold_loop.duration - JOIN, fade: JOIN }); },
    // somebody else's, over there: the same horn, lower
    answer(p) { return sfx.play(Math.random() < 0.6 ? 'truck_horn_blast' : 'truck_horn_toot', { position: p, rate: 0.77, pitchJitter: 0.02, volume: 1.5 * vol(), key: 'answer', cooldown: 3, big: true, reach: 220 }); },
  };
}

// 01, 03 and 04 are quieter in the file (their crackle is all peaks), so they are turned up to sit with 02
const BANGS = { firework_01: 2.7, firework_02: 1, firework_03: 1.35, firework_04: 1.9 }, NAMES = Object.keys(BANGS);
export function buildBangs(sfx, vol) { let last = ''; const log = []; return { log, go(big, x, y, z) { const have = NAMES.filter((n) => sfx.B[n] && n !== last); if (!have.length) return false; const n = last = have[(Math.random() * have.length) | 0], e = sfx.ear, l = Math.hypot(x - e.x, y - e.y, z - e.z), v = sfx.play(n, { position: { x, y, z }, delay: Math.min(1.4, l / 340), volume: 2 * BANGS[n] * Math.min(1.25, 0.6 + big * 0.4) * vol(), pitchJitter: 0.07, cooldown: 0.02, key: `${n}${log.length % 4}`, reach: 500, pool: 9 }); if (v && !v.skipped) { log.push([n, Math.round(l), +(l / 340).toFixed(2)]); if (log.length > 60) log.shift(); } return !!v; } }; }

export function buildCornSound(sfx, vol) {
  let rush = null, next = 0, into = 0, v = 0; const s = { level: 0, exits: 0, crunches: 0 };
  return {
    s,
    // standing = the stalks are going down under you right now (corn that is already flat is quiet)
    update(dt, { standing, left, speed, big, tank }) {
      if (!sfx.context) return; rush ||= sfx.loop('corn_drive_loop'); v = clamp(speed / 20); into = standing ? into + dt : 0; s.level = standing && speed > 0.5 ? (0.2 + 0.75 * v) * (tank ? 1.15 : big ? 1.05 : 0.9) * vol() : 0; if (s.level || rush.on) rush.to(s.level, 0.9 + 0.28 * v, 0.07);
      if (standing && speed > 1) { if ((next -= dt) <= 0) { next = (1 - 0.7 * clamp(v * (big ? 1.5 : 1.1))) * (0.75 + Math.random() * 0.5); next = clamp(next, 0.3, 1); s.crunches++; sfx.play(CORN, { volume: (0.45 + 0.5 * v) * (big ? 1.25 : 1) * vol(), rate: tank ? 0.82 : big ? 0.92 : 1.05, pitchJitter: 0.1, key: 'corn' }); } } else if (!standing) next = Math.min(next, 0.15);
      if (left && speed > 7) { s.exits++; sfx.play('corn_drive_exit', { volume: (0.6 + 0.5 * v) * vol(), key: 'cornexit', cooldown: 1.5, big: true }); }
    },
    // somebody, or something, else in it
    crunch(p, k, low = 1) { sfx.play(CORN, { position: p, volume: 1.5 * k * vol(), rate: low, pitchJitter: 0.14, key: low < 0.85 ? 'cornstorm' : 'cornother', cooldown: low < 0.85 ? 0.12 : 0.3, reach: 200 }); },
    stop() { rush?.to(0, 1, 0.05); },
  };
}
