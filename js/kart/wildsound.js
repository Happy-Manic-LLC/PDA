// Go-kart test: three things that are recordings now and used to be made up: going through a bush or a hedge, thunder, and water on the road. The player is
// sfx.js; the rain itself is rainsound.js. Each has a way out of its own, with a soft lid, and a slider in the SOUND MIXER: T.sound.bushes, .thunder, .puddles.
// Bushes: one of two rustles with one of three snaps on top, louder and lower the faster you go; a hedge is a loop that follows your speed. Never more than
// three of those at once. Thunder: three pairs, by how far off the flash was, and it comes as late as sound would, four seconds at the most. Puddles: small
// splashes for one tire or a slow truck, big ones for a fast one, and a long wash for as long as the water lasts.
import { dial, BANK } from './sfx.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, rnd = (a, b) => a + Math.random() * (b - a), set = (name, n) => Array.from({ length: n }, (_, i) => `${name}_0${i + 1}`);
export const RUSTLE = set('bush_rustle', 2), SNAP = set('bush_snap', 3), CLOSE = set('thunder_close', 2), MID = set('thunder_mid', 2), FAR = set('thunder_far', 2), SMALL = set('puddle_splash_small', 7), BIG = set('puddle_splash_big', 6);
// a way out: everything in it can be turned up and down together, and however much of it there is it never clips (straight through up to `knee`, `most` at the very most)
export function wayOut(sound, knee = 0.3, most = 0.5) {
  const ac = sound.context, g = ac.createGain(), q = ac.createGain(), lid = ac.createWaveShaper(), c = new Float32Array(2049), r = most - knee; for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 4, a = Math.abs(x); c[i] = Math.sign(x) * (a < knee ? a : knee + r * Math.tanh((a - knee) / r)); } lid.curve = c; q.gain.value = 0.25; g.gain.value = 0; g.connect(q).connect(lid).connect(sound.tap); return g;
}
export function buildWild({ T, sound, cam }) {
  const sfx = sound.sfx, V = (k) => (sound.muted ? 0 : T.sound.volume * T.sound[k]); let ac = null, green = null, sky = null, dull = null, water = null, hedge = null;
  function ready() {
    if (!sound.context) return false; if (ac) return ac.state === 'running'; ac = sound.context; green = wayOut(sound, 0.28, 0.42); sky = wayOut(sound, 0.4, 0.64); water = wayOut(sound, 0.34, 0.55); dull = ac.createBiquadFilter(); dull.type = 'lowpass'; dull.frequency.value = 18000; dull.Q.value = 0.3; dull.connect(sky); hedge = sfx.loop('bush_drive_loop', green); return ac.state === 'running';
  }
  const side = (x, z) => { const e = cam.matrixWorld.elements, dx = x - e[12], dz = z - e[14], l = Math.hypot(dx, dz) || 1; return clamp((dx * e[0] + dz * e[2]) / l * 0.8 * clamp(l / 14), -1, 1); };
  const aside = (x, z, to, secs) => { if (x === undefined || !ac.createStereoPanner) return to; const p = ac.createStereoPanner(); p.pan.value = side(x, z) * 0.7; p.connect(to); setTimeout(() => p.disconnect(), secs * 1000); return p; };

  // ---------------------------------------------------------------- bushes
  const b = { on: [], last: -9, n: 0, most: 0, level: 0, v: 0, in: 0, next: 0 };
  const alive = () => (b.on = b.on.filter((v) => !v.over)).length + (b.level > 0.01 ? 1 : 0);
  // three at most: if there are, the one nearest its end makes room, and if they have all only just started this one is not missed
  function leaf(what, o) { if (!(alive() < 3)) { const old = b.on.sort((p, q) => p.left - q.left)[0]; if (!old || old.left > 0.45) return null; old.stop(0.04); b.on = b.on.filter((v) => v !== old); if (alive() >= 3) return null; } const v = sfx.play(what, { to: green, crowd: 'green', pool: 4, cooldown: 0.03, pitchJitter: 0.05, ...o }); if (v && !v.skipped) { b.on.push(v); b.n++; b.most = Math.max(b.most, alive()); } return v; }
  // v = how fast, in metres a second; at = where it is, if it was not you; snap = only the twig
  function bush(v, { at, to, only = false, soft = 1 } = {}) {
    if (!ready() || v < 0.3) return; const t = ac.currentTime; if (t - b.last < 0.11) return; b.last = t; const k = sst(0, 24, v), rate = lerp(1.05, 0.95, k), vol = lerp(0.42, 1.4, Math.sqrt(k)) * soft, o = at ? { position: at } : to ? { to } : {};
    if (!only) leaf(RUSTLE, { volume: vol * 1.15, rate, key: 'bush', ...o }); leaf(SNAP, { volume: vol * (only ? 1.3 : 0.95), rate, key: 'twig', delay: only ? 0 : rnd(0, 0.05), ...o });
  }
  // in the hedge, this moment (strength 0 to 1, how fast): the loop, and a twig now and then
  function hedged(k, v) { b.in = k; b.v = v; }
  function greenery(dt) {
    dial(green.gain, V('bushes'), ac.currentTime, 0.04); const g = sst(0, 22, b.v), want = b.in > 0 && b.v > 0.45 ? b.in * lerp(0.26, 1.25, Math.sqrt(g)) : 0;
    // (0.05 s in, a quarter of a second out: a fifth of that is the time constant that gets there)
    if (want || hedge.on) hedge.to(want, lerp(0.88, 1.12, g), want > hedge.level ? 0.016 : 0.07); b.level = want; if (want) { b.out = 0; if ((b.next -= dt) <= 0) { b.next = rnd(0.35, 0.9) * lerp(1.7, 0.7, g); bush(b.v, { only: true }); } } else { b.next = Math.min(b.next, 0.25); if (hedge.on && (b.out = (b.out || 0) + dt) > 0.6 && hedge.level < 0.002) hedge.stop(); }
    b.in = 0;
  }

  // ---------------------------------------------------------------- thunder
  // m = how far off, in metres. Up to a stone's throw it is there with the flash; past that it takes its time, and never more than four seconds
  const late = (m) => (m < 35 ? 0 : 4 * (1 - Math.exp(-(m - 35) / 1300))), th = { last: null, n: 0 };
  function thunder(m, x, z, { name, vol = 1 } = {}) {
    if (!ready()) return null; if (!sfx.has('thunder_far_01')) { sfx.load('thunder'); } const kind = m < 150 ? 'close' : m <= 500 ? 'mid' : 'far', list = name || { close: CLOSE, mid: MID, far: FAR }[kind];
    const v = vol * (kind === 'close' ? lerp(1.5, 1.15, m / 150) : kind === 'mid' ? lerp(1.35, 1.05, (m - 150) / 350) : lerp(1.2, 0.55, clamp((m - 500) / 2400))), delay = late(m);
    const q = sfx.play(list, { to: aside(x, z, dull, delay + 20), volume: v, rate: 0.99, pitchJitter: 0.0606, delay, crowd: 'sky', pool: 3, big: true, cooldown: kind === 'close' ? 0.2 : 0.6, key: `thunder ${kind}` }); if (q && !q.skipped) { th.n++; th.last = { kind, name: q.name, far: m, delay, at: ac.currentTime, rate: q.src.playbackRate.value }; if (kind === 'close' && m < 110) setTimeout(() => sound.duck?.(-4, 0.45), delay * 1000); setTimeout(() => sound.thundered?.(kind), delay * 1000); }          // (right beside you: for half a second there is nothing but that)
    return q;
  }

  // ---------------------------------------------------------------- water on the road
  const w = { at: -9, long: null, n: 0, last: null }, wet = (what, v, o = {}) => { const q = sfx.play(what, { to: water, volume: v, crowd: 'water', pool: 5, rate: 1, pitchJitter: 0.1, cooldown: 0.05, ...o }); if (q && !q.skipped) { w.n++; w.last = q.name; } return q; };
  // v = how fast. One tire, or slowly. late = so many seconds from now
  const from = (at, to) => (at ? { position: at } : to ? { to } : {});
  function small(v, { at, to, late = 0, soft = 1 } = {}) { if (!ready()) return; const t = ac.currentTime + late; if (t - w.at < 0.13) return; w.at = t; wet(SMALL, lerp(0.35, 1.05, sst(0.5, 16, v)) * soft, { delay: late, key: 'small', ...from(at, to) }); }
  // all of it, at speed: and the back tires a moment later (front = metres from the front tires to the back ones)
  function big(v, { at, to, front = 0, soft = 1 } = {}) { if (!ready()) return; const t = ac.currentTime; if (t - (w.bigAt ?? -9) < 0.28) return; w.bigAt = w.at = t; wet(BIG, lerp(0.6, 1.3, sst(4, 24, v)) * soft, { key: 'big', big: true, cooldown: 0.25, ...from(at, to) }); if (front) small(v, { at, to, late: clamp(front / Math.max(4, v), 0.14, 0.5), soft: 0.75 * soft }); }
  // a long one: for as long as there is water under the truck, and a fifth of a second after that it is gone
  function wash(on, v) { if (!ready()) return; if (on && (!w.long || w.long.over) && v > 2.5) { const q = wet('puddle_drive_through', lerp(0.35, 0.95, sst(3, 22, v)), { key: 'through', big: true, keep: true, fade: 0.03, cooldown: 0.3 }); w.long = q && !q.skipped ? q : null; } else if (!on && w.long) { if (!w.long.over) w.long.stop(0.2); w.long = null; } }

  let plain = null; const spare = () => { if (!plain) { plain = ac.createGain(); plain.connect(sound.tap); } plain.gain.value = V('rain'); return plain; };
  const api = {
    b, th, w, late, bush, hedge: hedged, thunder, small, big, wash, get ways() { return { green, sky, water }; }, get hedgeLoop() { return hedge; },
    // roofed = 0 outside, 1 right under a roof: thunder is duller there
    update(dt, { roofed = 0 } = {}) { if (!ready()) return; if (!api.asked) { api.asked = true; sfx.load('bushes'); sfx.load('puddles'); } greenery(dt); const t = ac.currentTime; dial(sky.gain, V('thunder'), t, 0.06); dial(water.gain, V('puddles'), t, 0.05); dial(dull.frequency, lerp(18000, 1100, roofed), t, 0.2); },
    // (the panel: any of them, now, as it is)
    list: { Bushes: [...RUSTLE, ...SNAP, 'bush_drive_loop'], Rain: [...BANK.rain[1], ...BANK.stormrain[1], ...BANK.galerain[1]], Thunder: [...CLOSE, ...MID, ...FAR], Puddles: [...SMALL, ...BIG, 'puddle_drive_through'] },
    async test(name, v = 1) { if (!ready()) return; if (!sfx.has(name)) { const g = ['bushes', 'rain', 'stormrain', 'galerain', 'thunder', 'puddles'].find((k) => BANK[k][1].includes(name)); if (!(await sfx.soon(name, g, 8000))) return; } const to = /^bush/.test(name) ? green : /^thunder/.test(name) ? sky : /rain/.test(name) ? spare() : water; sfx.play(name, { to, volume: v, pitchJitter: 0, cooldown: 0, crowd: 'test', pool: 4, secs: /loop/.test(name) ? 4 : 0 }); },
  };
  return api;
}
