// Go-kart test: what a car says when it is hit, crushed and flattened, and what the pieces say when they land. All recordings
// (assets/audio/cars, impacts, world), through sfx.js: a crash for the hit, a long groan of metal for the crush, a deep one and
// something flat falling over for the pancake.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, n0 = (name, n) => Array.from({ length: n }, (_, i) => `${name}_0${i + 1}`);
const GLASS = n0('glass', 6), LONG = n0('car_crush_long', 3), SQUEAK = n0('squeak', 3), HIT = ['crash_mid_01', 'crash_mid_02', 'crash_low_01'], CAN = ['trash_can_hit_01', 'trash_can_hit_02', 'trash_can_hit_03', 'trash_can_hit_04'];

export function buildCarSound({ sound, T }) {
  const sfx = sound.sfx, on = () => sound.context && sound.context.state === 'running' && T.sound.real, V = () => T.sound.hits, play = (what, volume, o) => sfx.play(what, { volume: volume * V(), ...o });
  let pings = 0, pingAt = 0;
  return {
    hit(at, v = 0.6) { if (!on()) return sound.v8?.crush(0.5); play(HIT, 0.75 + 0.35 * v, { position: at, big: true, key: 'carhit' }); play('trash_can_hit_02', 0.8, { position: at, rate: 0.72, key: 'carthump' }); play(GLASS, 0.5, { position: at, delay: 0.04, key: 'carglass' }); },
    crush(at) { if (!on()) { sound.v8?.crush(0.9); return sound.v8?.glass(); } play(['crash_big_01', 'crash_01'], 1.0, { position: at, big: true, key: 'carcrash' }); play(LONG, 1.05, { position: at, big: true, delay: 0.05, key: 'carcrush' }); play(GLASS, 0.6, { position: at, delay: 0.07, key: 'carglass' }); play('hiss_01', 0.4, { position: at, delay: 0.75, rate: 0.8, key: 'carsteam', cooldown: 1 }); },
    flat(at, big) { if (!on()) return sound.v8?.crush(1); play('car_crush_deep_01', 1.15, { position: at, big: true, rate: big ? 0.78 : 0.92, key: 'carflat' }); play('trash_can_crush', 0.85, { position: at, big: true, rate: big ? 0.6 : 0.74, delay: 0.09, secs: 0.8, key: 'carpan' }); play(GLASS, 0.45, { position: at, delay: 0.1, key: 'carglass' }); sound.v8?.thud(big ? 1 : 0.8); },
    // a wall of the RV: a pop, and everything it owned
    burst(at) { if (!on()) return sound.v8?.crush(0.9); play(['pop_04', 'pop_03'], 1.1, { position: at, rate: 0.55, big: true, key: 'rvpop' }); play(HIT, 0.9, { position: at, big: true, key: 'carhit' }); play(LONG, 0.7, { position: at, big: true, rate: 1.15, delay: 0.06, key: 'carcrush' }); play(['trash_spill_01', 'trash_spill_02', 'trash_spill_03', 'trash_spill_04', 'trash_spill_05'], 0.95, { position: at, big: true, delay: 0.3, key: 'rvspill' }); play(SQUEAK, 0.5, { position: at, delay: 0.5, key: 'squeak' }); },
    through(at) { if (!on()) return sound.v8?.crush(1); play(['crash_big_01'], 1.1, { position: at, big: true, key: 'carcrash' }); play('fence_smash_heavy', 0.95, { position: at, big: true, delay: 0.05, key: 'rvwood' }); play('car_crush_deep_01', 0.9, { position: at, big: true, delay: 0.32, rate: 0.85, key: 'carflat' }); play(['trash_spill_02', 'trash_spill_04'], 0.9, { position: at, big: true, delay: 0.4, key: 'rvspill' }); },
    // something small has landed. (Not every piece of a broken window: a few of them, a moment apart)
    land(K, v, x, y, z) {
      if (!on()) return; const t = sound.context.currentTime, at = { x, y, z }; if (K.snd === 'squeak') return void play(SQUEAK, 0.35 + 0.35 * v, { position: at, rate: K.id === 'duck' ? 1.45 : 0.8, key: 'squeak', cooldown: 0.14 }); if (t < pingAt) return; pingAt = t + 0.09 + R() * 0.07; pings++;
      if (K.glass) play(GLASS, 0.16 + 0.16 * v, { position: at, rate: 1.25, secs: 0.35, key: 'shard', cooldown: 0.22 }); else if (K.snd === 'tin') play(K.hub ? ['metal_ping_01', 'trash_can_lid_bang'] : ['metal_ping_01', ...CAN], 0.2 + 0.4 * v, { position: at, rate: K.hub ? 1.15 : 1.7, secs: K.hub ? 0.7 : 0.25, key: 'tin', cooldown: 0.12 }); else if (K.snd === 'metal') play(CAN, 0.35 + 0.5 * v, { position: at, rate: 0.85, key: 'panel', cooldown: 0.12 });
      else if (K.snd === 'tyre') play(['trash_can_body_hit_01', 'trash_can_body_hit_02'], 0.35 + 0.4 * v, { position: at, rate: 0.6, key: 'wheel', cooldown: 0.15 }); else if (K.snd === 'clay' || K.snd === 'glass') play(GLASS, 0.2 + 0.25 * v, { position: at, rate: 0.75, secs: 0.4, key: 'crock', cooldown: 0.2 }); else if (K.snd === 'wood') play('trash_can_body_hit_03', 0.3 + 0.3 * v, { position: at, rate: 0.9, key: 'board', cooldown: 0.15 });
    },
    got(at) { if (on()) play('metal_ping_01', 0.6, { rate: 1.5, key: 'hubcap' }); },
    // the horn of one of them: its own pitch, for so long. false = make do with the other one (hoodsound.js)
    horn(at, secs, n, bus) { if (!on() || !sfx.has('car_horn_03')) return false; const rate = (bus ? 0.78 : 1) * [1, 1.09, 0.93, 1.15, 0.87][n % 5], long = secs > 0.55; return !!sfx.play(long ? (secs > 1.1 ? 'car_horn_03' : 'car_horn_02') : 'car_horn_01', { volume: 0.62 * T.sound.nature, position: at, secs: Math.min(2.5, secs), rate, pitchJitter: 0.005, big: true, key: `horn${n}`, cooldown: 0.4 }); },
    get pings() { return pings; },
  };
}
