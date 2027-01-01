// Go-kart test: the sound player everything shares, and the engine every vehicle has.
//
// play('name' or ['one', 'of', 'these'], { volume, pitchJitter, position, cooldown, … }) plays a recording once. Out of a list
// it picks at random, never the same one twice running. A thing that has just made its noise keeps quiet for a moment (80 ms,
// or 250 for a big one), and no more than six one-shots ever sound together: a seventh takes the place of the one that is
// nearest its end, or is left out. position = { x, y, z } puts it out there in the world.
// The files are in groups (BANK), fetched when they are about to be wanted, decoded once and kept. Nothing here is fetched
// by the main game. Every file is mono, 44.1 kHz, loops at about -20 LUFS and one-shots at about -18 (SOURCES.txt has each).
const DIR = 'assets/audio/', n2 = (name, n) => Array.from({ length: n }, (_, i) => `${name}_0${i + 1}`);
export const LIST = {
  kartBlip: n2('kart_rev_blip', 3), truckRev: n2('truck_rev', 4), cannon: n2('tank_cannon', 5),
  screech: n2('tyre_screech_short', 6), screechLong: n2('tyre_screech_long', 4), woodHit: n2('fence_wood_hit', 4), branches: n2('tree_branches_snap', 2), groan: n2('tree_groan', 5), fall: n2('tree_fall_big', 2),
  can: [...n2('trash_can_hit', 4), 'trash_can_lid_bang'], canBody: n2('trash_can_body_hit', 3), spill: n2('trash_spill', 5),
  bark: [...n2('dog_bark', 9), ...n2('dog_bark_chain', 3)], bigBark: [...n2('dog_big_bark', 3), 'dog_small_angry'], snarl: n2('dog_big_snarl', 6), cat: n2('cat', 9), yowl: n2('cat_yowl', 4),
};
export const BANK = {
  kart: ['kart/', ['kart_start', 'kart_engine_idle_loop', 'kart_engine_mid_loop', 'kart_engine_full_loop', ...LIST.kartBlip, 'kart_rev_up', 'kart_burnout_loop', 'kart_shutdown']],
  world: ['world/', ['tyre_mud_roll_loop', 'garage_door_open', ...LIST.woodHit, 'tree_split', 'fence_smash_heavy', 'fence_chain_hit', ...LIST.can, ...LIST.canBody, 'trash_can_tumble', 'trash_can_crush', ...LIST.spill, ...LIST.screech, ...LIST.screechLong, 'tyre_skid']],
  // what the cars say (carsound.js)
  cars: ['cars/', [...n2('car_crush_long', 3), 'car_crush_deep_01', ...n2('car_horn', 3)]], carbits: ['impacts/', ['crash_01', ...n2('glass', 6), 'metal_ping_01', ...n2('squeak', 3)]], carpops: ['', ['pop_03', 'pop_04', 'hiss_01']],
  trees: ['world/', [...LIST.branches, ...LIST.groan, 'tree_split', ...LIST.fall, 'tree_fall_lean', 'tree_creak_big']],
  truck: ['truck/', ['truck_engine_idle_loop', 'truck_start', 'truck_engine_mid_loop', 'truck_engine_full_loop', 'truck_engine_pull_loop', 'truck_engine_roar_loop', ...LIST.truckRev, 'truck_start_rough', 'truck_start_fail', 'truck_crowd_rev_big', 'truck_horn_toot', 'truck_horn_blast', 'truck_horn_long', 'truck_horn_hold_loop', 'truck_horn_release']],
  tank: ['tank/', ['tank_engine_idle_loop', 'tank_start', 'tank_drive_loop', 'tank_drive_fast_loop', 'tank_tracks_loop', 'tank_turret_loop', ...LIST.cannon, 'tank_mg_burst', 'tank_shell_impact', 'tank_stop', 'tank_turret_aim']],
  stadium: ['world/', ['crowd_loop', 'crowd_cheer_swell']],
  // the tornado (stormsound.js): only fetched once a storm is on its way. See assets/audio/weather/README.txt
  weather: ['weather/', ['storm_wind_low_loop', 'storm_rumble_loop', 'hail_light_loop', 'hail_loop', 'hail_on_vehicle_loop', 'tornado_far_loop', 'tornado_touchdown', 'tornado_mid_loop', 'storm_wind_high_loop', 'tornado_near_loop', 'tornado_whirl_loop', 'tornado_debris_loop', 'tornado_sub_loop', 'tornado_surge_01', 'tornado_surge_02', 'tornado_surge_03', 'tornado_swell']],
  // (only the wind out of that, for when it rains: rainsound.js)
  breeze: ['weather/', ['storm_wind_low_loop', 'storm_wind_high_loop']],
  // rain (rainsound.js), each only when the sky is about to want it; thunder, puddles and bushes (wildsound.js)
  rain: ['weather/', ['rain_light_loop', 'rain_heavy_loop', 'rain_on_truck_loop']], stormrain: ['weather/', ['storm_rain_wind_loop']], galerain: ['weather/', ['storm_rain_gale_loop']],
  thunder: ['weather/', [...n2('thunder_far', 2), ...n2('thunder_close', 2), ...n2('thunder_mid', 2)]], puddles: ['weather/', [...n2('puddle_splash_small', 7), ...n2('puddle_splash_big', 6), 'puddle_drive_through']],
  bushes: ['world/', [...n2('bush_rustle', 2), ...n2('bush_snap', 3), 'bush_drive_loop']],
  // right beside the funnel: four stereo layers of one sound, made to run together
  close: ['weather/', ['tornado_close_01_wind_loop', 'tornado_close_02_howl_loop', 'tornado_close_03_debris_light_loop', 'tornado_close_04_debris_heavy_loop']],
  // the farm (farm.js, cows.js): fetched when you are getting near it, or near any herd
  farm: ['farm/', ['chicken_coop_01', ...n2('chicken_cluck', 3), ...n2('chicken_cackle', 2), ...n2('chicken_panic', 2), ...n2('cow_moo', 4), ...n2('cow_close', 3), ...n2('bull_bellow', 3)]],
  // driving through the corn (noises.js), fetched with the farm; and the four bangs a firework can make
  corn: ['world/', ['corn_drive_loop', 'corn_drive_exit', ...n2('corn_crunch', 3)]], fireworks: ['fireworks/', n2('firework', 4)],
  animals: ['animals/', [...LIST.bark, ...LIST.bigBark, ...LIST.snarl, 'dog_growl', ...LIST.cat, ...LIST.yowl]],
};
const MOST = 6, SMALL = 0.08, BIG = 0.25, NEAR = 9, FAR = 130, FOLD = new Set([...BANK.rain[1], ...BANK.stormrain[1], ...BANK.galerain[1]]);          // (FOLD: one channel is enough of these on a phone, and half the memory)
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), any = (l) => l[(Math.random() * l.length) | 0];
// moving a dial, but only when it has somewhere to go
// (never to something that is not a number: that throws, and one throw a frame is a frozen game)
export const dial = (p, v, t, k) => { if (!Number.isFinite(v)) return; const w = p._v; if (w !== undefined && Math.abs(v - w) <= Math.max(2e-4, Math.abs(w) * 0.004)) return; p._v = v; p.setTargetAtTime(v, t, k); };

export function buildSfx({ phone = false } = {}) {
  let ac = null, home = null; const B = {}, raw = {}, got = {}, at = {}, last = {}, voices = [], log = [], ear = { x: 0, y: 0, z: 0 }, SKIP = { skipped: true, stop() {} };
  const now = () => ac.currentTime, decode = (name) => { const b = raw[name]; delete raw[name]; return ac.decodeAudioData(b).then((q) => { if (phone && FOLD.has(name) && q.numberOfChannels > 1) { const m = ac.createBuffer(1, q.length, q.sampleRate), d = m.getChannelData(0), l = q.getChannelData(0), r = q.getChannelData(1); for (let i = 0; i < d.length; i++) d[i] = (l[i] + r[i]) * 0.5; q = m; } B[name] = q; }).catch(() => { /* not a sound: it stays silent */ }); };

  // ---------------------------------------------------------------- fetching
  // four at a time, in the order they are listed. A file that is not there is simply never heard
  async function fetchAll(dir, names) {
    const todo = names.slice(), worker = async () => { while (todo.length) { const n = todo.shift(); if (B[n] || raw[n]) continue; try { const r = await fetch(`${DIR}${dir}${n}.wav`); if (!r.ok) continue; raw[n] = await r.arrayBuffer(); if (ac) await decode(n); } catch { /* offline, or not there */ } } };
    await Promise.all([0, 1, 2, 3].map(worker));
  }
  const load = (group) => (got[group] ||= fetchAll(...BANK[group])), has = (name) => !!B[name];
  // one after another, so the ones you need first are not kept waiting by the rest
  async function queue(groups) { for (const g of groups) await load(g); }
  // the same one backwards, made the first time somebody asks. Its name, or null if it is not here yet
  function turned(name) { const n = `${name} <`; if (B[n]) return n; const b = B[name]; if (!b || !ac) return null; const q = ac.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) q.copyToChannel(Float32Array.from(b.getChannelData(c)).reverse(), c); B[n] = q; return n; }
  // is it here, or will it be within `ms`?
  const soon = (name, group, ms) => (B[name] ? Promise.resolve(true) : Promise.race([(async () => { load(group); while (!B[name]) await new Promise((r) => setTimeout(r, 30)); return true; })(), new Promise((r) => setTimeout(() => r(!!B[name]), ms))]));
  function wire(context, out) { ac = context; home = out; return Promise.all(Object.keys(raw).map(decode)); }

  // ---------------------------------------------------------------- one-shots
  function listen(cam) {
    if (!ac) return; const e = cam.matrixWorld.elements, l = ac.listener, t = now(); ear.x = e[12]; ear.y = e[13]; ear.z = e[14]; if (phone) return;
    if (l.positionX) { const p = [['positionX', e[12]], ['positionY', e[13]], ['positionZ', e[14]], ['forwardX', -e[8]], ['forwardY', -e[9]], ['forwardZ', -e[10]], ['upX', e[4]], ['upY', e[5]], ['upZ', e[6]]]; for (const [k, v] of p) dial(l[k], v, t, 0.02); } else { l.setPosition(e[12], e[13], e[14]); l.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); }
  }
  // where something is: a panner that fades it gently with distance (a phone's one speaker only needs the fading)
  const away = (p) => Math.hypot(p.x - ear.x, (p.y || 0) - ear.y, p.z - ear.z), fades = (l) => NEAR / (NEAR + Math.max(0, l - NEAR));
  function place(p, to) {
    if (phone) { const g = ac.createGain(); g.gain.value = fades(away(p)); g.connect(to); return g; }
    const q = ac.createPanner(); q.panningModel = 'equalpower'; q.distanceModel = 'inverse'; q.refDistance = NEAR; q.rolloffFactor = 1; if (q.positionX) { q.positionX.value = p.x; q.positionY.value = p.y || 0; q.positionZ.value = p.z; } else q.setPosition(p.x, p.y || 0, p.z); q.connect(to); return q;
  }
  const progress = (v) => (now() - v.t) / v.len, end = (v, secs) => { if (v.over) return; v.over = true; const t = now(), i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, Math.max(0.008, secs / 4)); try { v.src.stop(t + secs * 1.3 + 0.02); } catch { /* it had ended */ } };
  // null = there is no such file here (yet): make do with something else. .skipped = it was too soon, or too much was going on
  // delay, offset, secs: start later, start partway in, stop after so long. rate = pitch. big = one of the big ones.
  // pool = a crowd of its own, this many at most, not counted among the six (fireworks); crowd = which one, if there are several (bushes, thunder, water). keep = not to be pushed out by others. key = what shares its cooldown. to = which way out
  function play(what, { volume = 1, pitchJitter = 0.05, position = null, cooldown, to = home, rate = 1, delay = 0, offset = 0, secs = 0, fade = 0, big = false, keep = false, reach = 0, pool = 0, crowd = '', key } = {}) {
    if (!ac || ac.state !== 'running') return null; const list = (Array.isArray(what) ? what : [what]).filter((n) => B[n]); if (!list.length) return null; if (volume <= 0.002) return SKIP;
    const id = key || (Array.isArray(what) ? what[0] : what), t = now(), wait = cooldown ?? (big ? BIG : SMALL); if (t - (at[id] ?? -99) < wait) return SKIP; if (position && away(position) > (reach || FAR)) return SKIP;
    if (pool ? voices.filter((q) => q.pool && q.crowd === crowd).length >= pool : voices.filter((q) => !q.pool).length >= MOST) { let v = null, most = big || keep ? -1 : 0.4; for (const q of voices) if (!q.keep && !!q.pool === !!pool && q.crowd === crowd && progress(q) > most) { most = progress(q); v = q; } if (!v) return SKIP; end(v, 0.06); }
    const name = list.length > 1 ? any(list.filter((n) => n !== last[id])) : list[0]; at[id] = t; last[id] = name;
    const b = B[name], src = ac.createBufferSource(), g = ac.createGain(), r = rate * (1 + (Math.random() * 2 - 1) * pitchJitter), from = Math.min(typeof offset === 'object' ? offset[name] || 0 : offset, b.duration * 0.95), len = (secs ? Math.min(secs, b.duration - from) : b.duration - from) / r, t0 = t + delay;
    src.buffer = b; src.playbackRate.value = r; if (fade || from) { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(volume, t0 + (fade || 0.01)); } else g.gain.value = volume; if (secs && secs < b.duration - from) { g.gain.setValueAtTime(volume, Math.max(t0 + (fade || 0.01), t0 + len - 0.14)); g.gain.linearRampToValueAtTime(0, t0 + len); }
    src.connect(g).connect(position ? place(position, to) : to); src.start(t0, from); if (secs) src.stop(t0 + len + 0.03);
    const v = { name, src, g, t: t0, len, keep, big, pool, crowd, over: false, stop(s = 0.1) { end(v, s); }, get left() { return v.over ? 0 : Math.max(0, v.t + v.len - now()); } }; voices.push(v); src.onended = () => { v.over = true; const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); }; log.push([+t.toFixed(2), name, +volume.toFixed(2)]); if (log.length > 400) log.shift(); return v;
  }

  // ---------------------------------------------------------------- loops
  // a loop that starts the first time it is wanted: to(how loud, how fast, how quickly it gets there)
  function loop(name, out) {
    let src = null, g = null; return { get on() { return !!src; }, get here() { return !!B[name]; }, get level() { return g ? g.gain.value : 0; }, get rate() { return src ? src.playbackRate.value : 0; },
      turn(rate) { if (src) dial(src.playbackRate, rate, now(), 0.05); },
      to(v, rate = 1, k = 0.05) { if (!src) { if (v <= 0.001 || !B[name]) return; src = ac.createBufferSource(); g = ac.createGain(); src.buffer = B[name]; src.loop = true; g.gain.value = 0; src.playbackRate.value = rate; src.connect(g).connect(out || home); src.start(0, Math.random() * B[name].duration); } dial(g.gain, v, now(), k); dial(src.playbackRate, rate, now(), 0.03); },
      stop() { if (!src) return; const s = src, q = g; src = g = null; try { s.stop(); } catch { /* it had ended */ } q.disconnect(); } };
  }
  // several loops of the same length that belong together: they all start at the same instant, at nothing, and stay in step. to(which, how loud, how quickly)
  function together(names, out) {
    let l = null; return { get on() { return !!l; }, get here() { return names.every((n) => B[n]); }, get levels() { return l ? l.map((q) => q.g.gain.value) : []; }, get started() { return l ? l.t : 0; },
      start() { if (l || !names.every((n) => B[n])) return false; const t = now() + 0.04; l = names.map((n) => { const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = B[n]; src.loop = true; g.gain.value = 0; src.connect(g).connect(out || home); src.start(t, 0); return { src, g }; }); l.t = t; return true; },
      to(i, v, k = 0.12) { if (l) dial(l[i].g.gain, v, now(), k); },
      stop() { if (!l) return; for (const { src, g } of l) { try { src.stop(); } catch { /* it had ended */ } g.disconnect(); } l = null; } };
  }
  // done with a group for now: let go of the memory it is decoded into (it is fetched again, out of the browser's cache, when it is next wanted)
  function drop(group) { if (!got[group]) return; delete got[group]; for (const n of BANK[group][1]) { delete B[n]; delete raw[n]; } }

  // ---------------------------------------------------------------- an engine
  // Three loops of it run together: idling, half open, flat out. rpm (0 to 1) says how much of each, faded so that the loudness
  // stays put (one goes down as cos, the next up as sin, never more than two at once), and each is sped up from 0.85 to 1.2
  // across its own part of the range, so it sweeps instead of stepping. rpm itself is eased: quick up, slow down.
  // One-shots of the same engine (a blip of the throttle, a rev) go in front of the loops, which drop down behind them:
  // there is only ever one engine to hear.
  // hot = the same engine with the gas down: one or two louder, harder recordings that take over from the three as `load` goes up,
  // each { name, rate: [at no revs, flat out] }, the second coming in across `turn`. Off the gas they are gone again at once. belly = how much of the three stays underneath, for the weight.
  const UP = 0.15, DOWN = 0.4;
  function engine({ loops, out, blips, blipGain = 1, blipWait = 1.1, zones = [0.1, 0.4, 0.6, 0.88], hot = [], turn = [0.4, 0.62], belly = 0 }) {
    const under = ac.createGain(), g = ac.createGain(), L = loops.map((n) => loop(n, under)), H = hot.map((q) => loop(q.name, under)), [a0, a1, b0, b1] = zones; g.gain.value = 0; under.connect(g).connect(out);
    const s = { rpm: 0, mix: [1, 0, 0], rates: [1, 1, 1], vol: 0, wind: 1, low: 0, blipAt: 0, hot: 0 }; let front = null;
    const api = {
      s, get ready() { return L.every((q) => q.here); }, get level() { return g.gain.value; }, get front() { return front; },
      update(dt, { rpm, vol, pitch = 1, k = 0.05, load = 0, up = UP, down = DOWN }) {
        s.rpm += (clamp(rpm, 0, 1.2) - s.rpm) * (1 - Math.exp(-dt / (rpm > s.rpm ? up : down))); s.wind += (1 - s.wind) * Math.min(1, dt * 12); const r = s.rpm, h = Math.PI / 2, x = clamp((r - a0) / (a1 - a0)) * h, y = clamp((r - b0) / (b1 - b0)) * h, band = (from, to) => 0.85 + 0.35 * clamp((r - from) / (to - from));
        s.mix = [Math.cos(x), Math.sin(x) * Math.cos(y), Math.sin(y)]; s.rates = [band(-a1 * 0.45, a1), band(a0, b1), band(b0 - 0.05, 1.2)]; s.vol = vol;
        const want = H.length && H.every((q) => q.here) ? clamp(load) : 0; s.hot += (want - s.hot) * (1 - Math.exp(-dt / (want > s.hot ? 0.07 : 0.13))); const cool = Math.max(belly, Math.cos(s.hot * h)), heat = Math.sin(s.hot * h), two = H.length > 1 ? clamp((r - turn[0]) / (turn[1] - turn[0])) * h : 0;
        for (let i = 0; i < 3; i++) L[i].to(vol > 0 || L[i].on ? s.mix[i] * cool : 0, s.rates[i] * pitch * s.wind, 0.03);
        for (let i = 0; i < H.length; i++) { const [lo, hi] = hot[i].rate, wander = 1 + 0.012 * Math.sin(now() * (1.7 + i)) + 0.008 * Math.sin(now() * 4.3); H[i].to(vol > 0 || H[i].on ? heat * (i ? Math.sin(two) : Math.cos(two)) : 0, (lo + (hi - lo) * r) * wander * pitch * s.wind, 0.03); }
        dial(g.gain, vol, now(), k);
        if (front && front.over) front = null;
      },
      // switched off, or left behind: it runs down (quick = something else is making that noise)
      off(dt = 0.016, quick = false) { s.rpm += -s.rpm * (1 - Math.exp(-dt / DOWN)); s.wind += (0.5 - s.wind) * Math.min(1, dt * 2.6); s.vol = 0; if (!L[0].on) return; if (g.gain.value > 0.003) for (let i = 0; i < 3; i++) L[i].turn(s.rates[i] * s.wind); dial(g.gain, 0, now(), quick ? 0.03 : 0.16); },
      // a recording of the same engine, in front of the loops, which come back up as it ends
      over(what, { volume = 1, drop = 0.35, ...o } = {}) { const v = play(what, { to: out, volume, pitchJitter: 0.05, cooldown: 0.2, big: true, ...o }); if (!v || v.skipped) return v; front?.stop(0.12); front = v; const t = now(), p = under.gain; p.cancelScheduledValues(t); p._v = undefined; p.setTargetAtTime(drop, t, 0.03); p.setTargetAtTime(1, t + v.len * 0.6, v.len * 0.13); return v; },
      // let go of whatever is in front
      clear(secs = 0.2) { if (!front) return; front.stop(secs); front = null; const t = now(), p = under.gain; p.cancelScheduledValues(t); p.setTargetAtTime(1, t, secs / 3); },
      // a tap on the gas, or the wheels coming down
      blip(volume = 1) { if (!blips || now() < s.blipAt) return null; const v = api.over(blips, { volume: volume * blipGain, cooldown: 0.5 }); if (v && !v.skipped) s.blipAt = now() + blipWait; return v; },
      // is this a tap on the gas while standing still?
      tapped(d, on) { if (d.gas < 0.15) { s.low = 1; return false; } if (!on || !s.low || d.gas < 0.5) return false; s.low = 0; return d.speed < 1.2; },
    };
    return api;
  }
  return { get out() { return home; }, wire, load, drop, queue, soon, has, play, loop, together, engine, listen, away, turned, log, B, get voices() { return voices.length; }, get ear() { return ear; }, get context() { return ac; } };
}
