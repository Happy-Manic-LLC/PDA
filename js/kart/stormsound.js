// Go-kart test: what the tornado sounds like. Most of it is recordings (assets/audio/weather, played through sfx.js): beds of wind,
// rumble and hail that fade with the storm, and six loops at the funnel that fade into one another as it comes closer. Right beside it
// four more come up on top, one after another: wind, howl, light debris, heavy debris. Those four are stereo, all round you, and in step.
// Made here, out of tones and noise: the siren, the rain, the hail drumming on what you are driving, and the radio's tone.
// All of it has a way out of its own, so that it neither pushes down the engine nor is pushed down with the birds.
import { dial, BANK } from './sfx.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, any = (l) => l[(Math.random() * l.length) | 0];
const BEDS = ['storm_wind_low_loop', 'storm_wind_high_loop', 'storm_rumble_loop', 'hail_light_loop', 'hail_loop', 'hail_on_vehicle_loop'], NEAR = ['tornado_far_loop', 'tornado_mid_loop', 'tornado_near_loop', 'tornado_whirl_loop', 'tornado_debris_loop', 'tornado_sub_loop'];

export function buildStormSound({ T, sound, cam, phone }) {
  const sfx = sound.sfx, levels = {}, L = {}, idle = {}; let ac = null, bus = null, pan = null, way = null, siren = null, rain = null, ring = null, lean = null, drum = null, thunder = 6, wanted = false, t2 = 0; const hits = { crush: (v) => sound.crash('metal', v), glass: () => sound.crash('glass', 0.6), thud: (v) => sound.knock('metal', v) }, crash = { out: null, v8: new Proxy(hits, { get: (o, k) => o[k] || (() => {}) }) };          // (what the tornado breaks is heard from where the tornado is)
  function ready() {
    if (!sound.context) return false; if (ac) return ac.state === 'running'; ac = sound.context; bus = ac.createGain(); bus.gain.value = 0; const lid = ac.createWaveShaper(), n = new Float32Array(2049), half = ac.createGain(); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 4, a = Math.abs(x); n[i] = Math.sign(x) * (a < 0.28 ? a : 0.28 + 0.16 * Math.tanh((a - 0.28) / 0.16)); } lid.curve = n; half.gain.value = 0.25; bus.connect(half).connect(lid).connect(sound.tap);
    // (the funnel's place: only which side it is on. How loud is worked out below, from how far it is)
    const at = () => { if (phone || !ac.createStereoPanner) { const g = ac.createGain(); g.connect(bus); return g; } const p = ac.createStereoPanner(); p.connect(bus); return p; }; pan = at(); way = at(); crash.out = ac.createGain(); crash.out.gain.value = 0; crash.out.connect(way);
    for (const k of BEDS) L[k] = sfx.loop(k, bus); for (const k of NEAR) L[k] = sfx.loop(k, pan); lean = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); lean.connect(bus); ring = sfx.together(BANK.close[1], lean); return ac.state === 'running';
  }
  const side = (x, z) => { const e = cam.matrixWorld.elements, dx = x - e[12], dz = z - e[14], l = Math.hypot(dx, dz) || 1; return clamp((dx * e[0] + dz * e[2]) / l * 0.8 * clamp(l / 14), -1, 1); };
  const noise = (type, f, q, to) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = sound.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(to); s.start(0, Math.random()); return { s, b, g }; };

  // ---------------------------------------------------------------- the siren: two horns a third apart that wind up, hang there, and wind down
  function startSiren() { if (siren || !ready()) return; const g = ac.createGain(), f = ac.createBiquadFilter(), p = ac.createStereoPanner?.() || ac.createGain(), e = ac.createDelay(1), q = ac.createGain(), o = [0, 1].map((i) => { const w = ac.createOscillator(), a = ac.createGain(); w.type = 'sawtooth'; w.frequency.value = 120; a.gain.value = i ? 0.42 : 0.5; w.connect(a).connect(f); w.start(); return w; }); f.type = 'lowpass'; f.frequency.value = 1500; f.Q.value = 0.8; g.gain.value = 0; e.delayTime.value = 0.42; q.gain.value = 0.32; f.connect(g); g.connect(p); g.connect(e).connect(q).connect(p); p.connect(bus); siren = { o, g, p, f, t: 0 }; }
  function wail(S, dt, on) {
    if (on && !siren) startSiren(); if (!siren) return; const s = siren, [x, y, z] = S.region.siren, e = cam.matrixWorld.elements, l = Math.hypot(x - e[12], y - e[13], z - e[14]); s.t += dt; const u = s.t % 13, k = u < 5 ? sst(0, 5, u) : u < 8 ? 1 : 1 - sst(8, 13, u), hz = 190 + 285 * k; s.o[0].frequency.value = hz; s.o[1].frequency.value = hz * 1.2; const v = on ? 0.42 * (0.35 + 0.65 * k) * clamp(1.15 - l / 420) ** 1.5 * T.storm.siren : 0; levels.siren = v; dial(s.g.gain, v, ac.currentTime, on ? 0.15 : 0.9); dial(s.f.frequency, 500 + 1500 * clamp(1 - l / 330), ac.currentTime, 0.2); if (s.p.pan) dial(s.p.pan, side(x, z), ac.currentTime, 0.1);
    if (!on && (s.off = (s.off || 0) + dt) > 5) { for (const o of s.o) o.stop(); s.p.disconnect(); siren = null; }
  }
  // ---------------------------------------------------------------- hail on a roof: four seconds of knocks, each a little different, going round
  function drums() { const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let k = 0; k < 150; k++) { const at = (Math.random() * n) | 0, f = 260 + Math.random() * 900, v = 0.15 + 0.85 * Math.random() ** 2, l = ac.sampleRate * 0.05; for (let i = 0; i < l; i++) { const t = i / ac.sampleRate; d[(at + i) % n] += v * 0.55 * Math.exp(-t * 110) * (Math.sin(t * f * 6.283) * 0.8 + (Math.random() * 2 - 1) * 0.5 * Math.exp(-t * 400)); } } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(bus); s.start(); return { s, g }; }

  // ---------------------------------------------------------------- the four right beside it. e = how far it is to the edge of the funnel you see (0 = inside it)
  // they start together, silent, at START, and are let go again past STOP. Back: how far up each of the four is, 0 to 1
  const START = 80, STOP = 100, up = [0, 0, 0, 0];
  function around(S, l, down, under) {
    const C = T.storm.close, e = Math.max(0, l - S.r * 0.25), debris = 0.2 + 0.8 * clamp(S.force / 3); if (down > 0 && l < (phone ? 320 : 1e9)) sfx.load('close');
    if (!ring.on && down > 0 && e < START) ring.start(); if (ring.on && (down <= 0 || e > STOP)) ring.stop();
    for (let i = 0; i < 4; i++) { const from = C[`at${i + 1}`], k = ring.on ? sst(from, from * 0.4, e) * down * (i > 1 ? debris : 1) : 0; up[i] = k; const v = k * 0.85 * C[`vol${i + 1}`] * under; levels[`close${i + 1}`] = v; ring.to(i, v, 0.18); }
    if (lean.pan) dial(lean.pan, side(S.x, S.z) * 0.4 * clamp(e / 12), ac.currentTime, 0.12); return Math.max(up[0] * 0.5, up[1] * 0.7, up[2], up[3]);
  }

  // ---------------------------------------------------------------- how loud each of them should be now
  function update(S, d, dt, area) {
    if (!wanted && S.stage === 'calm') return; if (!ready()) return; const t = ac.currentTime, V = sound.muted ? 0 : T.sound.volume * T.storm.sound; dial(bus.gain, V, t, 0.08); if (area === 'tunnel') t2 = Math.min(1, t2 + dt); else t2 = Math.max(0, t2 - dt); const under = 1 - 0.7 * t2;
    const l = S.near, down = S.stage === 'down' ? sst(-0.5, 3, S.t) : S.stage === 'rope' ? 1 - sst(0, S.ropes * 0.9, S.t) : 0, F = clamp(S.force / 4), strong = 0.62 + 0.38 * F, close = down * (1 - sst(80, 125, l)), W = {}, h = S.hail;
    W.storm_wind_low_loop = 0.75 * clamp(S.gust * 1.2) * (1 - 0.75 * close); W.storm_wind_high_loop = 0.85 * close; W.storm_rumble_loop = 0.6 * S.dark * (0.65 + 0.35 * clamp(S.cloud + down)); W.hail_light_loop = 0.75 * clamp(h * 4) * (1 - 0.75 * sst(0.35, 0.8, h)); W.hail_loop = 0.9 * sst(0.35, 0.9, h); W.hail_on_vehicle_loop = d.big ? 0.95 * h : 0;
    const a = sst(35, 65, l), b = sst(115, 185, l); W.tornado_far_loop = down * strong * 0.6 * Math.sin(b * 1.571) * (0.16 + 0.84 * (1 - sst(150, 620, l))); W.tornado_mid_loop = down * strong * 1.45 * Math.sin(a * 1.571) * Math.cos(b * 1.571); W.tornado_near_loop = down * strong * 1.3 * Math.cos(a * 1.571); W.tornado_whirl_loop = down * strong * 0.9 * Math.cos(a * 1.571); const by = down * (1 - sst(26, 52, l)) * clamp(0.15 + 0.85 * F); W.tornado_debris_loop = by * 1.1; W.tornado_sub_loop = by * 1.2;
    const by4 = around(S, l, down, under), heard = [1, 2, 3, 4].filter((i) => levels[`close${i}`] > 0.004).length; W.tornado_near_loop *= 1 - 0.38 * by4; W.tornado_whirl_loop *= 1 - 0.38 * by4; W.tornado_debris_loop *= 1 - 0.3 * by4; W.tornado_sub_loop *= 1 - 0.3 * by4;          // (so that it does not turn to mud)
    // (a phone plays five loops at most. The four beside you count, once you can hear them; the ones for far away go first, then the quietest)
    const last = (k) => (k === 'tornado_far_loop' || k === 'tornado_mid_loop' ? 1 : 0), list = Object.keys(W).filter((k) => W[k] > 0.004).sort((p, q) => (heard ? last(p) - last(q) : 0) || W[q] - W[p]); if (phone) for (const k of list.slice(Math.max(1, 5 - heard))) W[k] = 0; let on = heard;
    for (const k of Object.keys(L)) { const v = W[k] * under; levels[k] = v; L[k].to(v, 1, v > 0 ? 0.35 : 0.2); if (v <= 0.001 && L[k].on) { idle[k] = (idle[k] || 0) + dt; if (idle[k] > (phone ? 0.3 : 1.4)) { L[k].stop(); idle[k] = 0; } } else idle[k] = 0; if (L[k].on) on++; } levels.loops = on;
    if (pan.pan) { dial(pan.pan, side(S.x, S.z) * clamp(l / 30), t, 0.06); dial(way.pan, side(S.x, S.z), t, 0.06); } dial(crash.out.gain, 0.9 * clamp(1.25 - l / 190) ** 1.5 + 0.02, t, 0.1);
    if (!rain) { rain = [noise('highpass', 3800, 0.4, bus), noise('bandpass', 900, 0.5, bus)]; drum = drums(); } dial(rain[0].g.gain, 0.05 * S.rain * under, t, 0.3); dial(rain[1].g.gain, 0.06 * S.rain * under, t, 0.3); dial(drum.g.gain, h * (d.big ? 0.75 : 0.6), t, 0.1); dial(drum.s.playbackRate, d.tank ? 0.55 : d.big ? 0.72 : 1.25, t, 0.1);
    wail(S, dt, S.stage === 'build' || S.stage === 'down' || S.stage === 'rope');
    // the birds, the crowd and the radio: half as loud (6 dB) while it is close. Eased, so that it is not heard as a switch
    const want = down && l < 100 ? 0.5 : 1; sound.lull = (sound.lull ?? 1) + (want - (sound.lull ?? 1)) * Math.min(1, dt * 2.5);
    // thunder: the flash now, the sound when it has had time to get here
    if (S.dark > 0.4 && S.stage !== 'clear') { thunder -= dt; if (thunder <= 0) { thunder = 10 + Math.random() * 15; const far = 250 + Math.random() ** 1.4 * 1900, dir = Math.random() < 0.6 ? Math.atan2(S.x - d.x, S.z - d.z) + (Math.random() - 0.5) * 1.6 : Math.random() * 6.28; api.flash?.(dir, clamp(1.25 - far / 2600, 0.35, 1), far < 1300); api.last = { far, at: t }; sfx.play(['thunder_roll_far_01', 'thunder_roll_far_02'], { to: bus, volume: clamp(1.5 - far / 1900, 0.45, 1.35), delay: far / 343, rate: far < 700 ? 1.08 : 0.95, big: true, keep: true, cooldown: 3 }); } }
    if (S.stage === 'calm' && !siren) { wanted = false; dial(bus.gain, 0, t, 0.4); for (const k of Object.keys(L)) { L[k].to(0); L[k].stop(); } ring.stop(); for (const r of rain) r.s.stop(); drum.s.stop(); rain = drum = null; sound.lull = 1; setTimeout(() => { if (!wanted) { sfx.drop('weather'); sfx.drop('close'); } }, 20000); }
  }
  // ---------------------------------------------------------------- once each
  const at = (l) => clamp(1.35 - l / 620, 0.3, 1.35), once = (what, l, v = 1) => ready() && sfx.play(what, { to: pan, volume: at(l) * v, big: true, keep: true, cooldown: 1.5, pitchJitter: 0.03 });
  // three short pips and a long one: something is about to be read out in a flat voice
  function tone() { if (!ready()) return; const t = ac.currentTime + 0.02, g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 0.7; g.gain.value = 0; g.connect(f).connect(bus); for (const [a, b] of [[0, 0.14], [0.24, 0.14], [0.48, 0.14], [0.76, 0.75]]) { g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(0.32, t + a + 0.01); g.gain.setValueAtTime(0.32, t + a + b); g.gain.linearRampToValueAtTime(0, t + a + b + 0.02); } for (const hz of [620, 787]) { const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = hz; const v = ac.createGain(); v.gain.value = 0.4; o.connect(v).connect(g); o.start(t); o.stop(t + 1.6); } }
  const api = { crash, levels, update, tone, begin() { wanted = true; thunder = 7; ready(); if (phone) sfx.load('weather'); else sfx.queue(['weather', 'close']); }, get ring() { return ring; }, down: (l) => once('tornado_touchdown', l, 1.1), rated: (l) => once(['tornado_surge_01', 'tornado_surge_02', 'tornado_surge_03', 'tornado_swell'], l, 1.15), near: () => ac && crash, flash: null, last: null, get siren() { return !!siren; },
    // called off: at once
    stop() { if (!ac) return; thunder = 7; for (const k of Object.keys(L)) L[k].stop(); ring.stop(); if (siren) { for (const o of siren.o) o.stop(); siren.p.disconnect(); siren = null; } if (bus) dial(bus.gain, 0, ac.currentTime, 0.05); sound.lull = 1; } };
  return api;
}
