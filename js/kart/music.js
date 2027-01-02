// I MUST MONSTER TRUCK!: the game's own song, in pieces (assets/audio/immt, SOURCES.txt there says what each one is).
// One thing sees to all of it, so there are never two pieces of the song going at once: whatever starts, what was playing is faded out first. It has its own way
// out, past the lid and the ducking everything else goes through, and four rooms to put a piece in: clean (the phone), the opening (clean too, with a slider of its own),
// the stadium's speakers (as loud as an engine, with the far stands answering; stadiumsound.js says from where you hear them) and a small radio (tinny, in one spot).
// What you see has to fall on what you hear, so nothing here is timed by frames: a piece knows when it started on the sound card's clock, and heard() is what is
// coming out of the speakers at this moment. pos() is how far into the piece that is.
// PLEASE DRINK AGAIN never fetches any of it.
import { dial } from './sfx.js';

const DIR = 'assets/audio/immt/', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// where the one hit in it is that something on the screen has to land on, in seconds
// (the entrance: the title is sung, and then the band comes in. Half a second of nothing is put in between, and a bit for the title to die away in the stands, so the hit is that much later than in the file)
export const GAP = 0.6, HIT = { sting: 1.69, entrance: 1.185 + GAP, freestyle: 90 }; const CUT = 1.176;
const FILE = { sting: 'immt_title_sting', intro: 'immt_intro_loop', entrance: 'immt_entrance', riff: 'immt_riff_loop', freestyle: 'immt_freestyle_90', win: 'immt_win', phone: 'immt_phone_delivery', silence: 'immt_moment_of_silence', song: 'i-must-monster-truck' };
const LONG = { freestyle: true, song: true }, LOOP = { intro: true, riff: true }, WAY = { intro: 'open', sting: 'open', entrance: 'stadium', riff: 'stadium', freestyle: 'stadium', win: 'stadium' };
// how loud each is against the others. In the stadium they are all the same but the entrance, which is the loudest the song ever gets
const LEVEL = { sting: 2, intro: 0.94, entrance: 1.5, riff: 0.88, freestyle: 1, win: 1.02, phone: 1.15, silence: 1.3 };
const BASE = 0.5, PA = 2.35;          // (PA = how much louder the stadium's speakers are than anything else that plays it: as loud as the engine when you are just driving)
export const NAMES = { sting: 'TITLE STING', intro: 'INTRO LOOP', entrance: 'ENTRANCE', riff: 'RIFF LOOP', freestyle: 'FREESTYLE MIX', win: 'WIN', phone: 'PHONE DELIVERY', silence: 'MOMENT OF SILENCE' };

export function buildMusic({ T, sound, phone = false, level = () => 1 }) {
  const B = {}, got = {}, log = []; let ac = null, bus = null, way = {}, cur = null, under = 1, underFor = 0, off = null, frozen = null, lead = 0, tin = null;
  const s = { far: {} }, hall = { inside: 1, near: 0, back: 1, bass: 0, roar: 0 }; let pa = null, push = 1, pushFor = 0, roar = 0; const now = () => ac.currentTime, ok = () => !!ac && ac.state === 'running';

  // ---------------------------------------------------------------- the four rooms
  function wire() {
    if (ac) return true; if (!sound.context || !sound.tap) return false; ac = sound.context; const G = (v) => { const g = ac.createGain(); g.gain.value = v; return g; }, F = (type, f, q = 0.707, gain = 0) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; return b; };
    bus = G(0); bus.connect(sound.tap); way.clean = G(1); way.clean.connect(bus); way.open = G(1); way.open.connect(bus);
    // the stadium. First how much of it gets to where you are: outside, only what comes through a wall. Then the speakers: a good deal of bottom (more when it gets LOUD), a clear
    // top, and a dip in the middle that only opens when the engine roars. Then the stands across the floor, answering twice, quickly and not loudly, without the
    // bass (that is what would turn the drums to porridge); and on a computer a little of the whole place ringing after it
    { const st = way.stadium = G(1), g1 = F('lowpass', 20000, 0.6), g2 = F('lowpass', 20000, 0.6), low = F('lowshelf', 105, 0.7, phone ? 1 : 3), more = F('lowshelf', 120, 0.7, 0), mid = F('peaking', 620, 0.55, 0), top = F('highshelf', 4200, 0.7, 3.5), horn = F('peaking', 2400, 0.8, phone ? 2.5 : 1), room = G(0), wet = G(1), thin = F('highpass', 260);
      st.connect(g1).connect(g2).connect(low).connect(more).connect(mid).connect(horn).connect(top).connect(room); room.connect(bus); room.connect(thin); wet.connect(bus); pa = { g1, g2, more, mid, room, wet };
      for (const [secs, v, side] of [[0.137, 0.17, -0.8], [0.223, 0.13, 0.8]]) { const d = ac.createDelay(0.6), cut = F('lowpass', 3600), back = G(0.16), a = G(v); d.delayTime.value = secs; thin.connect(cut).connect(d); d.connect(back).connect(cut); d.connect(a); if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = side; a.connect(p).connect(wet); } else a.connect(wet); }
      if (!phone) { const n = Math.round(ac.sampleRate * 1.1), ir = ac.createBuffer(2, n, ac.sampleRate), c = ac.createConvolver(), a = G(0.13); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate; lp += ((Math.random() * 2 - 1) - lp) * (0.16 + 0.34 * Math.exp(-t * 3)); d[i] = t < 0.03 ? 0 : lp * Math.exp(-t * 5); } } c.buffer = ir; thin.connect(c).connect(a).connect(wet); } }
    // the radio on the workbench: one small cone, no bottom and no top, a little overdriven; then a wall, perhaps, and which side of you it is on
    { const a = way.tin = ac.createGain(); a.channelCount = 1; a.channelCountMode = 'explicit'; const sh = ac.createWaveShaper(), cv = new Float32Array(513); for (let i = 0; i < 513; i++) cv[i] = Math.tanh((i / 256 - 1) * 2.2) / Math.tanh(2.2); sh.curve = cv; const wall = F('lowpass', 9000, 0.6), far = G(0), pan = ac.createStereoPanner ? ac.createStereoPanner() : G(1); a.connect(sh).connect(F('highpass', 420)).connect(F('highpass', 380)).connect(F('peaking', 1650, 0.9, 6)).connect(F('lowpass', 3500)).connect(F('lowpass', 3900)).connect(wall).connect(far).connect(pan).connect(bus); way.tin = a; tin = { wall, far, pan }; }
    for (const k in got) if (got[k].raw) decode(k); return true;
  }

  // ---------------------------------------------------------------- fetching: only what somebody is about to want
  const opus = (() => { try { return !!new Audio().canPlayType('audio/webm; codecs="opus"'); } catch { return false; } })(), grab = async (u) => { const r = await fetch(DIR + u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.arrayBuffer(); };
  const want = (...names) => Promise.all(names.map((k) => (B[k] ? true : (got[k] ||= { p: fetchOne(k) }).p)));
  async function fetchOne(k) {
    const o = got[k] || {}, f = FILE[k]; await 0; const g = got[k]; let b = null; try { b = await grab(LONG[k] ? (phone && opus ? `lite/${f}.webm` : `${f}.mp3`) : `${f}.wav`); } catch { if (LONG[k] && phone) b = await grab(`${f}.mp3`).catch(() => null); } if (!b) { delete got[k]; return false; } g.raw = b; if (!ac) return new Promise((r) => { g.done = r; }); void o; return decode(k);
  }
  // (the whole song is for a small radio: one channel at half the rate is all it can play, and an eighth of the memory)
  async function decode(k) {
    const g = got[k], raw = g?.raw; if (!raw) return !!B[k]; g.raw = null; let b = null; const any = (x) => ac.decodeAudioData(x);
    try { if (k === 'song') { const copy = raw.slice(0); try { b = await new OfflineAudioContext(1, 8, 22050).decodeAudioData(raw); } catch { b = await any(copy); } b = small(b); } else b = await any(raw); } catch { try { if (LONG[k]) b = await any(await grab(`${FILE[k]}.mp3`)); if (k === 'song' && b) b = small(b); } catch { /* it stays silent */ } }
    if (b && k === 'entrance') b = pause(b); if (b) { B[k] = b; if (k === 'freestyle') lead = find(b, HIT.freestyle) - HIT.freestyle; } else delete got[k]; g.done?.(!!b); return !!b;
  }
  // (the title, half a second of nothing, and the band)
  function pause(b) { const r = b.sampleRate, at = Math.round(CUT * r), gap = Math.round(GAP * r), q = ac.createBuffer(b.numberOfChannels, b.length + gap, r), f = Math.round(r * 0.012); for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c), o = q.getChannelData(c); for (let i = 0; i < at; i++) o[i] = x[i] * Math.min(1, (at - i) / f); for (let i = at; i < b.length; i++) o[i + gap] = x[i] * Math.min(1, (i - at) / 60); } return q; }
  function small(b) { const n = b.sampleRate > 30000 ? 2 : 1, l = b.length / n | 0, q = ac.createBuffer(1, l, b.sampleRate / n), o = q.getChannelData(0), c = b.numberOfChannels; for (let k = 0; k < c; k++) { const d = b.getChannelData(k); for (let i = 0; i < l; i++) o[i] += (n === 2 ? (d[i * 2] + d[i * 2 + 1]) * 0.5 : d[i]) / c; } return q; }
  // where the hit near `at` really is in this copy of the file (an MP3 comes out of the decoder a little late, and not equally late everywhere)
  function find(b, at) { const d = b.getChannelData(0), r = b.sampleRate, w = Math.round(r * 0.002), e = []; for (let t = at - 0.12; t < at + 0.12; t += 0.002) { let q = 0; const a = Math.round(t * r); for (let i = a; i < a + w; i++) q += (d[i] - d[i - 1]) ** 2; e.push(q); } let best = 2, hit = at; for (let i = 12; i < e.length - 2; i++) { let m = 0; for (let k = i - 12; k < i; k++) m += e[k] / 12; const v = (e[i] + e[i + 1]) / 2 / (m + 1e-9); if (v > best) { best = v; hit = at - 0.12 + i * 0.002; } } return hit; }
  const drop = (k) => { delete B[k]; delete got[k]; };

  // ---------------------------------------------------------------- the clock
  // what is coming out of the speakers now, on the sound card's own clock
  function heard() {
    const t = now(); let h = t - (ac.outputLatency || ac.baseLatency || 0) - (sound.late || 0); const p = performance.now() / 1000; try { const q = ac.getOutputTimestamp?.(); if (q?.contextTime > 0 && q.performanceTime > 0) { const v = q.contextTime + p - q.performanceTime / 1000 - (sound.late || 0); if (v <= t + 0.01 && v > t - 0.6) h = v; } } catch { /* the sum will have to do */ }
    const o = h - p; if (off === null || Math.abs(o - off) > 0.06) off = o; else off += (o - off) * 0.05; return Math.min(t, off + p);
  }
  // how far into the piece you are hearing it now; null = it is not playing
  const pos = (name) => (frozen && (!name || frozen.name === name) ? frozen.pos : cur && !cur.over && (!name || cur.name === name) ? heard() - cur.t0 : null);

  // ---------------------------------------------------------------- one piece at a time
  function end(v, secs) { if (!v || v.over) return; v.over = true; const t = now(); v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + secs); try { v.src.stop(t + secs + 0.01); } catch { /* it had ended */ } setTimeout(() => { try { v.g.disconnect(); } catch { /* gone */ } }, (secs + 0.3) * 1000); }
  // from = start this far in; fade = how long it takes to come up; volume on top of its own level
  function play(name, { from = 0, fade = 0.012, volume = 1, room = WAY[name] || 'clean', then = null } = {}) {
    if (!wire() || !B[name] || !ok()) return null; frozen = null; const busy = (cur && !cur.over) || radio.stop(0.09), b = B[name]; end(cur, 0.09);
    const src = ac.createBufferSource(), g = ac.createGain(), at = now() + (busy ? 0.11 : 0.03), skip = name === 'freestyle' ? lead : 0, v = { name, src, g, at, t0: at - from, vol: volume * LEVEL[name], volume, room, then, over: false, loop: !!LOOP[name] };
    src.buffer = b; src.loop = v.loop; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v.vol, at + fade); g.gain._v = v.vol; v.up = at + fade; src.connect(g).connect(way[room]); src.start(at, clamp(from + skip, 0, b.duration) % b.duration); src.onended = () => { if (v.over || v.held) return; v.over = true; if (cur === v) cur = null; v.then?.(); }; cur = v; log.push([+at.toFixed(2), name]); if (log.length > 60) log.shift(); return v;
  }
  function stop(secs = 0.3, name = null) { if (!ac) return; if (frozen && (!name || frozen.name === name)) frozen = null; if (cur && (!name || cur.name === name)) { end(cur, secs); cur = null; } }
  // the game has stopped (a map, a book): so does the song, and it goes on from there
  function freeze(on) {
    if (!ac) return; if (on) { if (frozen || !cur || cur.over) return; const v = cur; frozen = { name: v.name, pos: Math.max(0, heard() - v.t0), volume: v.volume, room: v.room, then: v.then }; v.held = true; end(v, 0.02); cur = null; return; }
    if (!frozen) return; const f = frozen; if (!ok()) return; const b = B[f.name]; if (!b) { frozen = null; return; } play(f.name, { from: LOOP[f.name] ? f.pos % b.duration : f.pos, fade: 0.04, volume: f.volume, room: f.room, then: f.then });
  }

  // ---------------------------------------------------------------- the radio on the workbench (garageradio.js says where it is and how it is doing)
  const radio = (() => {
    let v = null; const r = { at: 0, near: 0,
      get playing() { return !!v; }, get place() { return v ? (now() - v.t0) % B.song.duration : r.at; },
      stop(secs = 0.1) { if (!v) return false; r.at = r.place; const g = v.g, t = now(); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + secs); try { v.src.stop(t + secs + 0.01); } catch { /* it had ended */ } v = null; return true; },
      // loud = how much of it gets to you, shut = how much of a wall is in between, side = -1 left .. 1 right. on = somebody has it switched on. It is only running while it can be heard, and keeps its place
      to({ on, loud, shut, side }) {
        r.near = loud; if (loud > 0.001 && on) want('song'); if (!wire() || !ok()) return; const t = now(); dial(tin.wall.frequency, 9000 * (0.055 ** shut), t, 0.15); dial(tin.far.gain, loud * 2.1, t, 0.12); if (tin.pan.pan) dial(tin.pan.pan, side, t, 0.1);
        const go = on && loud > 0.001 && !cur && !frozen && !s.other; if (!go) { r.stop(0.1); return; } if (v || !B.song) return;
        const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = B.song; r.at %= B.song.duration; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.35); src.connect(g).connect(way.tin); src.start(t + 0.02, r.at); const me = v = { src, g, t0: t + 0.02 - r.at }; src.onended = () => { if (v === me) { v = null; r.at = 0; } };
      },
      // static, or the last of it: n crackles over so many seconds
      fizz(n = 5, secs = 0.3, loud = 0.5) { if (!wire() || !ok() || !sound.noise) return; const t = now(), src = ac.createBufferSource(), g = ac.createGain(), c = new Float32Array(Math.max(8, n * 4)); for (let i = 1; i < c.length - 1; i++) c[i] = loud * (Math.random() < 0.45 ? 0 : 0.3 + 0.7 * Math.random()) * (1 - 0.7 * i / c.length); src.buffer = sound.noise; src.loop = true; g.gain.value = 0; g.gain.setValueCurveAtTime(c, t, secs); src.connect(g).connect(way.tin); src.start(t, Math.random()); src.stop(t + secs + 0.05); } }; return r; })();

  // ---------------------------------------------------------------- every frame
  const lerp = (a, b, k) => a + (b - a) * k; function speakers(real) {
    const H = hall, S = T.sound, t = now(), k = H.inside, cut = (phone ? 330 : 165) * (20000 / (phone ? 330 : 165)) ** k; roar += (H.roar - roar) * Math.min(1, real * (H.roar > roar ? 7 : 3)); if (pushFor > 0) { pushFor -= real; if (pushFor <= 0) push = 1; }
    dial(pa.g1.frequency, cut, t, 0.06); dial(pa.g2.frequency, cut, t, 0.06); dial(pa.more.gain, H.bass, t, 0.5); dial(pa.mid.gain, -4.5 * roar, t, 0.08);
    dial(pa.room.gain, PA * S.stadium * lerp(H.near, 1, k) * lerp(1, H.back, k) * push, t, push < 1 ? 0.03 : 0.22); dial(pa.wet.gain, S.stadiumEcho * k, t, 0.1); dial(way.open.gain, S.opening, t, 0.05);
  }
  function update(real) {
    if (!wire()) return; if (frozen && ok()) freeze(false); if (underFor > 0) { underFor -= real; if (underFor <= 0) under = 1; }
    s.level = sound.muted ? 0 : level() * T.sound.music * T.sound.volume * BASE; dial(bus.gain, s.level * under, now(), under < 1 ? 0.05 : 0.12); speakers(real);
    s.off = s.level < 0.002;
  }
  return { s, B, log, HIT, radio, want, drop, play, stop, freeze, hall, pos, heard, update, find, wire,
    // (somebody is speaking, or a beeper is going: db down for so long)
    under(db, secs) { under = Math.min(under, 10 ** (db / 20)); underFor = Math.max(underFor, secs); },
    // (the same inside the stadium, where it is never more than a little: the announcer, a crash, thunder)
    nudge(db, secs) { push = Math.min(push, 10 ** (Math.max(-3, db) / 20)); pushFor = Math.max(pushFor, secs); },
    get dip() { return under; }, get ahead() { return ok() ? Math.max(0, now() - heard()) : 0; },          // (ahead = how long what is being played now takes to reach the speakers)
    get pa() { return pa; }, has: (k) => !!B[k], len: (k) => B[k]?.duration || 0, get now() { return cur && !cur.over ? cur.name : frozen ? frozen.name : null; }, get voice() { return cur; }, get frozen() { return !!frozen; }, get lead() { return lead; }, get running() { return ok(); }, get bus() { return bus; }, get tin() { return tin; },
    // when the hit in the piece that is playing will be heard, in seconds from now (less than nothing: it has been)
    toHit: (name = cur?.name) => { const p = pos(name); return p === null ? null : HIT[name] - p; } };
}
