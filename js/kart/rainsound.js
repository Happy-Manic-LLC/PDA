// Go-kart test: what the rain sounds like. Recordings (assets/audio/weather): light rain and heavy rain, which turn into one another with how hard it is
// coming down; rain on the truck, clear from the driver's seat and faint from behind; and in a storm one with the wind already in it, a second one for hail and
// tornadoes. Those two are rain and wind together, so the heavy rain and the storm's own wind go down under them: it is one rain, whatever it is doing. They are
// big files, so each is fetched when the sky says it is about to be wanted and let go of again when it has been dry for a while (on a phone they are folded
// into one channel). Under a roof all of it is quieter and duller. Still made here, because nobody has recorded them: wet tires, and the spray in the wheel
// arches. One way out, with a lid of its own, under the engine, and one slider in the SOUND MIXER: T.sound.rain. Levels: "sound" in config/kart-weather.json.
// The puddles and the thunder are in wildsound.js.
import { dial } from './sfx.js';
import { C, R } from './weather.js';
import { game } from './store.js';
import { wayOut } from './wildsound.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, r0 = Math.random;
// the five of them: which group it is fetched with, and how loud it is at its loudest
const BEDS = { light: ['rain_light_loop', 'rain', 1.5], heavy: ['rain_heavy_loop', 'rain', 0.85], truck: ['rain_on_truck_loop', 'rain', 1.2], storm: ['storm_rain_wind_loop', 'stormrain', 1.25], gale: ['storm_rain_gale_loop', 'galerain', 1.2] };
// off the tires and into the arches: water in lumps, a few dozen of them a second. Drawn once, a little every frame (yield)
function* lumps(d, n) { let lp = 0, hp = 0, a = 0.5, to = 0.5, e = 0; for (let i = 0; i < n; i++) { if (i % 16384 === 0) yield; if (i % 700 === 0) to = 0.2 + 0.8 * r0(); a += (to - a) * 0.004; const w = r0() * 2 - 1, u = Math.min(1, i / 3000, (n - i) / 3000); lp += (w - lp) * 0.30; hp += (lp - hp) * 0.03; d[i] = (lp - hp) * (a * u + 0.5 * (1 - u)); e += d[i] * d[i]; } e = 0.13 / Math.sqrt(e / n || 1); for (let i = 0; i < n; i++) d[i] = Math.max(-0.95, Math.min(0.95, d[i] * e)); }

export function buildRainSound({ T, sound, phone, storm = () => null }) {
  const sfx = sound.sfx, lv = {}, N = {}, L = {}, away = {}, dry = {}; let ac = null, bus = null, out = null, wind = null, high = null, again = 0, idle = 0, spray = null, work = null;
  const V = () => (sound.muted ? 0 : T.sound.volume * T.sound.rain);
  function ready() {
    if (!sound.context) return false; if (ac) return ac.state === 'running'; ac = sound.context; bus = wayOut(sound, 0.28, 0.44);
    out = ac.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = 18000; out.Q.value = 0.3; out.connect(bus); wind = sfx.loop('storm_wind_low_loop', out); high = sfx.loop('storm_wind_high_loop', out); for (const k in BEDS) L[k] = sfx.loop(BEDS[k][0], out); return ac.state === 'running';
  }
  // which files the sky is going to want, and which it has not wanted for half a minute
  const need = (group, on, dt) => { if (on) { dry[group] = 0; if (!away[group]) { away[group] = true; sfx.load(group); } } else if (away[group] && (dry[group] = (dry[group] || 0) + dt) > 30) { for (const k in BEDS) if (BEDS[k][1] === group) L[k]?.stop(); sfx.drop(group); away[group] = false; } };
  function run(id, type, f, q, to) { if (N[id]) return N[id]; const b = id === 'spray' ? spray : sound.noise; if (!b) return null; const s = ac.createBufferSource(), g = ac.createGain(), l = ac.createBiquadFilter(); s.buffer = b; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = 0; s.connect(l).connect(g).connect(to); s.start(0, r0() * b.duration); return (N[id] = { s, g, l, out: 0 }); }
  function level(id, v, tau, make) { const t = ac.currentTime; lv[id] = v; if (v <= 0.0008 && !N[id]) return null; const n = N[id] || make(); if (!n) return null; dial(n.g.gain, v, t, tau); return n; }
  function rest(dt) { for (const k of Object.keys(N)) { const n = N[k]; n.out = lv[k] <= 0.0008 ? n.out + dt : 0; if (n.out > 2.5) { n.s.stop(); n.g.disconnect(); delete N[k]; } } for (const k in L) { const q = L[k]; if (!q.on) continue; q.out = lv[k] <= 0.0008 && q.level < 0.002 ? (q.out || 0) + dt : 0; if (q.out > 2) { q.stop(); q.out = 0; } } }
  const last = {}, gate = (k, s) => { const t = ac.currentTime; if (t - (last[k] ?? -9) < s) return false; last[k] = t; return true; }, wild = () => sound.wild;
  return {
    levels: lv, loops: L, get wild() { return sound.wild; }, get bus() { return bus; }, get made() { return Object.keys(N); },
    // it lands on somebody: on metal it drums, a piece of the rain on the truck, and on anything else it slaps
    soak(o) { if (!game.truck || !ready() || !gate('soak', 0.07)) return; const hard = o.kind === 'car' || o.kind === 'mailbox'; if (hard && sfx.has('rain_on_truck_loop')) sfx.play('rain_on_truck_loop', { to: wild().ways.water, offset: r0() * 15, secs: 0.7, fade: 0.05, volume: 0.9 * C.sound.splash, rate: o.kind === 'mailbox' ? 1.5 : 1, crowd: 'water', pool: 5, cooldown: 0.1, delay: 0.05 + r0() * 0.12 }); else wild().small(4, { late: 0.05 + r0() * 0.1, soft: 0.6 }); },
    // the funeral: heavy rain, now
    now() { if (ready() && L.heavy.here) { L.heavy.to(BEDS.heavy[2] * C.sound.rain, 1, 0.04); } },
    // seat = in the driver's seat; roofed = something over the truck; area = where
    update(d, dt, { seat, roofed, area }) {
      const truck = game.truck, S0 = storm(), twist = S0 && S0.stage !== 'calm' && S0.stage !== 'clear', f = truck ? R.fall : S0 && S0.stage !== 'calm' ? clamp(S0.rain / 0.3) : 0, in1 = area === 'tunnel' ? 1 : roofed ? 0.75 : 0; sound.damp = truck ? R.wet : 0;
      // (what is coming is fetched with the clouds, before the first drop)
      const thunder = truck && ['thunder', 'hail'].includes(R.kind), soon = f > 0 || (truck && (R.grey > 0.4 || ['light', 'heavy', 'overcast'].includes(R.kind))) || thunder || twist; if (sound.context) { need('rain', soon, dt); need('stormrain', thunder || (R.dark > 0.05 && truck), dt); need('galerain', twist || (truck && (R.hail > 0.01 || R.kind === 'hail' || (R.kind === 'thunder' && R.age > 8))), dt); need('thunder', thunder || twist, dt); }
      if (!(truck && R.on) && f < 0.002 || (f < 0.002 && R.wet <= 0 && R.blow < 0.01)) { sound.gale = 0; if (!bus || (!Object.keys(N).length && !wind.on && !Object.values(L).some((q) => q.on))) return; idle += dt; dial(bus.gain, 0, ac.currentTime, 0.25); if (idle > 2) { for (const k of Object.keys(N)) { N[k].s.stop(); N[k].g.disconnect(); delete N[k]; } for (const k in L) { L[k].stop(); lv[k] = 0; } wind.stop(); high.stop(); } return; }
      idle = 0; if (!ready()) return; if (!spray && truck) { if (!work) { const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); work = { b, g: lumps(b.getChannelData(0), b.length) }; } const t1 = performance.now(); while (performance.now() - t1 < 2) if (work.g.next().done) { spray = work.b; break; } }
      const t = ac.currentTime, S = C.sound, v = d.air ? 0 : Math.hypot(d.vx, d.vz), on = d.wheel ? d.wheel.filter((w) => w.hit).length / 4 : 1, hard = d.surf === 3 || d.surf === 4 ? 1 : 0.35, near = 1 - 0.68 * in1; dial(bus.gain, V(), t, 0.12); dial(out.frequency, (seat ? 6500 : 18000) * (1 - in1) + 620 * in1, t, 0.25);
      // how much of a storm it is: a thunderstorm, and past that hail or a funnel. As long as their recordings are not here yet the plain rain carries on
      const wet = sst(0.05, 0.4, f), big = L.gale.here ? wet * (truck ? Math.max(sst(0.02, 0.3, R.hail), twist ? sst(0.05, 0.4, Math.max(S0.gust, S0.hail || 0)) : 0) : sst(0.05, 0.4, S0.gust)) : 0, mid = L.storm.here ? wet * (truck ? sst(0.3, 0.75, Math.max(R.dark, thunder ? R.dim : 0)) : 0) * (1 - big) : 0, under = Math.max(big, mid, Math.min(1, big + mid)); sound.gale = under;
      // light into heavy: one goes down as the other comes up, so that it is as loud as it should be all the way
      const x = sst(0.3, 0.92, f) * Math.PI / 2, rain = S.rain * near, to = (k, q, tau) => { lv[k] = q; L[k].to(q, 1, tau); }; to('light', BEDS.light[2] * rain * sst(0, 0.28, f) * Math.cos(x) * (1 - 0.9 * under), 0.5); to('heavy', BEDS.heavy[2] * rain * Math.sin(x) * (1 - 0.86 * under), 0.5); to('storm', BEDS.storm[2] * rain * Math.sin(mid * Math.PI / 2) * (0.8 + 0.2 * R.puff), 0.9); to('gale', BEDS.gale[2] * rain * Math.sin(big * Math.PI / 2), 0.9);
      // on the truck: all round you from the seat, and only just from behind it. Nothing lands on it under a roof
      to('truck', truck && d.big && !d.tank ? BEDS.truck[2] * S.roof * f ** 0.7 * (seat ? 0.62 : 0.13) * (1 - in1) : 0, 0.3);
      // the tires on a wet road, and what they throw: faster is louder and higher. Wet grass is quieter, and lower
      const w = R.wet * (area === 'tunnel' ? 0.2 : 1), go = sst(2.5, 21, v), spin = clamp(((d.slip || 0) - 2) / 12); const a = level('tires', S.tires * w * hard * on * (0.055 * go + 0.02 * spin), 0.12, () => run('tires', 'bandpass', 2000, 0.45, bus)); if (a) dial(a.l.frequency, (hard === 1 ? 1500 : 800) + 1500 * go, t, 0.15); const b = level('spray', S.spray * w * on * (0.24 * go ** 1.4 + 0.12 * spin) * (hard === 1 ? 1 : 0.8), 0.14, () => run('spray', 'lowpass', 1100, 0.4, bus)); if (b) { dial(b.l.frequency, 700 + 1900 * go, t, 0.15); dial(b.s.playbackRate, 0.8 + 0.45 * go, t, 0.15); }
      // the wind: the recordings. A storm has its own, louder, and the two storm rains have theirs
      const blow = truck ? R.blow * (1 - 0.7 * in1) * (1 - 0.85 * under) : 0; lv.wind = 0.34 * blow; if (blow > 0.03 && !wind.here && (again -= dt) < 0) { again = 4; sfx.drop('breeze'); sfx.load('breeze'); } wind.to(lv.wind, 1, 0.8); high.to(0.11 * sst(0.5, 1, blow), 0.9, 0.8); if (blow <= 0.001 && wind.on && wind.level < 0.002) { wind.stop(); high.stop(); } rest(dt);
    },
  };
}
