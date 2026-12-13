// The radio: music from the boom box in the room, under everything else.
//
// What it plays is in assets/audio/radio (music, songs, jingles, idents), listed in radio.json there by
// tools/import-radio.mjs. Any of those folders may be empty. It all goes through one small-speaker chain
// (mono, band-limited, a little room reverb, placed where the boom box sits) and then into the game's
// sound bus, so the racing-heart muffle fades it like everything else.
//
// The playlist: instrumentals shuffled, each looped a few times; now and then a full song instead; a jingle
// as an ad break between music items; a burst of static at every join. Nothing is fetched until start().
//
// A cassette (playTape) is one of the full songs played on demand, through the same speaker: no static going in (a
// tape does not tune), the song in full, then the playlist carries on by itself. stopTape() goes back at once.
import { T } from './tuning.js';

const BASE = 'assets/audio/radio';
const PLAYER_KEY = 'pda.music';     // the player's own volume and mute (kept apart from progress, so a reset keeps it)
const ROUTE_KEY = 'pda.songRoute';          // which copy of a song gets through the mixer on this device (see the Radio constructor)
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// "CARDIAC EVENT" -> "cardiac-event": how a bottle type's name maps to its jingle and song files
export const slug = (s) => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const fileOf = (key) => key.slice(key.indexOf('/') + 1);
const brandOf = (key) => fileOf(key).replace(/\.[a-z0-9]+$/i, '');
const urlOf = (key) => `${BASE}/${key.split('/').map(encodeURIComponent).join('/')}`;
// A phone takes lighter copies of the music where there are any (assets/audio/radio-lite, made by
// tools/import-phone.html: the same sound as Opus in a WebM file, at well under half the size) and it can play them.
const LITE = 'assets/audio/radio-lite';
const liteUrlOf = (key) => `${LITE}/${key.replace(/\.[a-z0-9]+$/i, '.webm').split('/').map(encodeURIComponent).join('/')}`;
const playsOpus = () => { try { return !!new Audio().canPlayType('audio/webm; codecs="opus"'); } catch { return false; } };
const KIND = { music: 'loop', songs: 'song', jingles: 'jingle', idents: 'ident' };

// a short, dull room: decaying noise, different in each ear
function roomIR(ctx, seconds = 0.45) {
  const n = Math.round(ctx.sampleRate * seconds), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let lp = 0, e = 0;
    for (let i = 0; i < n; i++) {
      const t = i / ctx.sampleRate;
      lp += ((Math.random() * 2 - 1) - lp) * 0.35;                    // soft furnishings: the top is dulled
      d[i] = lp * Math.exp(-t * 16) * (t < 0.012 ? t / 0.012 : 1);    // about 0.4 s to die away
      e += d[i] * d[i];
    }
    const k = 1 / Math.sqrt(e || 1); for (let i = 0; i < n; i++) d[i] *= k;
  }
  return b;
}

// The small speaker. Built on any audio context, so the very same chain can be rendered offline to measure it.
// Beside it runs a clean path (headphones): the whole band, in stereo, with none of the speaker in it. A mix says how
// much of each you hear.
// Returns { input, set(mix, seconds), snap(mix), duck(to, hold, back) }.
export function buildSpeaker(ctx, dest) {
  const input = ctx.createGain();
  const mono = ctx.createGain(); mono.channelCount = 1; mono.channelCountMode = 'explicit'; mono.channelInterpretation = 'speakers';
  // a worn tape or a cracked case: the pitch wanders (only when the boom box has been destroyed)
  const delay = ctx.createDelay(0.1); delay.delayTime.value = 0.02;
  const wob = [[0.55, 0.004], [0.19, 0.005], [6.4, 0.00025]].map(([f, depth]) => {
    const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0;
    o.connect(g).connect(delay.delayTime); o.start(); return [g, depth];
  });
  // a cheap amp: the peaks are squashed a little
  const pre = ctx.createGain(); pre.gain.value = 1.5;
  const sh = ctx.createWaveShaper(); const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(1.5 * x) / Math.tanh(1.5); }
  sh.curve = curve; sh.oversample = '2x';
  const post = ctx.createGain(); post.gain.value = 0.4;
  const f = (type, freq, q = 0.707) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = freq; b.Q.value = q; return b; };
  const hp1 = f('highpass', 330), hp2 = f('highpass', 330), lp1 = f('lowpass', 3600), lp2 = f('lowpass', 3600);
  const honk = f('peaking', 1700, 0.9); honk.gain.value = 5;          // the nasal middle of a small cone
  const door = f('lowpass', 20000, 0.5);                              // a shut door between you and it
  const spk = ctx.createGain();                                       // what the little speaker puts out...
  const clean = ctx.createGain(); clean.gain.value = 0;               // ...and what comes down a headphone lead
  clean.channelCount = 2; clean.channelCountMode = 'explicit';        // (a one-channel file is the same in both ears)
  // On a phone the headphones can be given more top and more width (see mixFor): a phone's own speaker plays no bass,
  // so there the clear sound has to show in what a phone does play. Wider: each ear loses a share of the other, which
  // leaves the middle as it was and brings the sides up. At nothing (a computer) both pass the sound through untouched.
  const air = f('highshelf', 3200); air.gain.value = 0;
  const split = ctx.createChannelSplitter(2), join = ctx.createChannelMerger(2);
  const own = [ctx.createGain(), ctx.createGain()], other = [ctx.createGain(), ctx.createGain()];
  for (const c of [0, 1]) { other[c].gain.value = 0; split.connect(own[c], c); own[c].connect(join, 0, c); split.connect(other[c], 1 - c); other[c].connect(join, 0, c); }
  const duck = ctx.createGain();
  const level = ctx.createGain(); level.gain.value = 0;
  const pan = ctx.createStereoPanner();
  const conv = ctx.createConvolver(); conv.buffer = roomIR(ctx);
  const wet = ctx.createGain(); wet.gain.value = 0;
  input.connect(delay);
  delay.connect(mono).connect(pre).connect(sh).connect(post).connect(hp1).connect(hp2).connect(honk).connect(lp1).connect(lp2).connect(spk).connect(door);
  delay.connect(clean).connect(air).connect(split); join.connect(door);
  door.connect(duck).connect(level);
  level.connect(pan).connect(dest);
  level.connect(conv).connect(wet).connect(dest);
  const params = (m) => [
    [hp1.frequency, m.low], [hp2.frequency, m.low], [lp1.frequency, m.high], [lp2.frequency, m.high], [door.frequency, m.door],
    [level.gain, m.level], [pan.pan, m.pan], [wet.gain, m.wet], [spk.gain, m.speaker ?? 1], [clean.gain, m.clear ?? 0],
    [air.gain, m.air ?? 0], ...own.map((g) => [g.gain, 1 + (m.wide ?? 0) / 2]), ...other.map((g) => [g.gain, -(m.wide ?? 0) / 2]), ...wob.map(([g, depth]) => [g.gain, depth * m.warble]),
  ];
  return {
    input,
    set(m, tc = 0.25) { const t = ctx.currentTime; for (const [p, v] of params(m)) p.setTargetAtTime(v, t, tc); },
    snap(m) { for (const [p, v] of params(m)) p.value = v; },
    // where everything sits right now (for checking from the console: PDA.radio.sp.peek())
    peek() { return { low: hp1.frequency.value, high: lp1.frequency.value, door: door.frequency.value, level: level.gain.value, pan: pan.pan.value, wet: wet.gain.value, speaker: spk.gain.value, clear: clean.gain.value, air: air.gain.value, wide: -2 * other[0].gain.value, duck: duck.gain.value, warble: wob[0][0].gain.value }; },
    // dip out of the way, hold, come back
    duck(to, hold, back) {
      const t = ctx.currentTime, g = duck.gain;
      g.cancelScheduledValues(t); g.setTargetAtTime(Math.min(to, g.value), t, 0.012); g.setTargetAtTime(1, t + hold, Math.max(0.05, back / 3));
    },
  };
}

// how the mix sits for a given state (the game's radio and the offline measurements both use this)
// phone: the game is on a phone. Its speaker plays nothing much below 400 Hz, so the bass the headphones add cannot be
// heard there and the two sounds come out close (measured through a model of one: the headphones 4 dB the quieter).
// So a phone gets its own settings: the boom box duller, roomier and a little quieter, the headphones louder, brighter
// and wider. (T.radio.phone...; on a computer none of it applies.)
export function mixFor({ inRound = false, away = 0, broken = false, player = 1, boomboxX = 0.73, hidden = false, phones = false, phone = false } = {}) {
  const R = T.radio;
  const ph = phones && !away;        // headphones on: the lead does not reach the bathroom, so in there it is the speaker through the door
  return {
    low: broken ? R.brokenLow : inRound ? R.roundLow : R.low,
    high: broken ? R.brokenHigh : (inRound ? R.roundHigh : R.high) * (phone ? R.phoneTop : 1),
    door: away === 2 ? R.awayCut : away === 1 ? 2400 : 20000,
    level: R.volume * player * (inRound ? R.roundBoost : 1) * (away === 2 ? R.awayVolume : away === 1 ? 0.5 + 0.5 * R.awayVolume : 1) * (hidden ? 0 : 1),
    pan: ph ? 0 : clamp((boomboxX - 0.5) * 2 * R.pan, -1, 1),
    wet: ph ? 0 : (phone ? R.phoneReverb : R.reverb) * (away === 2 ? 0.25 : 1),
    warble: broken ? R.warble : 0,
    speaker: ph ? 0 : phone ? R.phoneSpeaker : 1,
    clear: ph ? (phone ? R.phonePhones : R.phonesLevel) : 0,
    air: ph && phone ? R.phoneAir : 0,
    wide: ph && phone ? R.phoneWide : 0,
  };
}

// one loop of an instrumental, scheduled on the audio clock: `plays` passes, each coming in on the loop point; the
// last pass runs to the end of the file. Returns when it will finish. Two ways to join, set per file:
//   fade (overlap 0): the outgoing pass fades out just ahead of the loop point and the next comes in at full on it
//     (for a file that starts on a hard hit);
//   overlap: the outgoing pass carries on through the loop point and the two cross over for that long after it
//     (for a file that starts softly: the outgoing pass supplies the downbeat).
// And for a file that stops a moment short of its loop point (fill: { len, back }): the last `len` seconds before
// the loop point are played from `back` seconds earlier in the file, crossed in just before the file runs out.
// (seam: play only the last 4 s of one pass into the first 4 s of the next, to listen to the join)
const FADE_IN = Float32Array.from({ length: 33 }, (_, i) => Math.sin(i / 32 * Math.PI / 2));
const FADE_OUT = Float32Array.from({ length: 33 }, (_, i) => Math.cos(i / 32 * Math.PI / 2));
const FILL_X = 0.03;      // seconds over which a pass crosses to its fill
export function scheduleLoop(ctx, buf, cfg, plays, at, dest, { seam = false } = {}) {
  const { start, period } = cfg, fade = Math.min(cfg.fade, period * 0.2);
  const lap = Math.max(0, Math.min(cfg.overlap || 0, period * 0.2, buf.duration - start - period - 0.01));   // only if there is music past the loop point
  const fill = cfg.fill && cfg.fill.back > 0 && lap <= 0.01 ? Math.max(0, Math.min(cfg.fill.len || 0, 1, period * 0.1, start + period - 0.1 - cfg.fill.back)) : 0;
  const srcs = []; let t = at;
  const n = seam ? 2 : Math.max(1, plays);
  for (let k = 0; k < n; k++) {
    const last = k === n - 1;
    const from = seam && k === 0 ? Math.max(0, period - 4) : 0;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const e = ctx.createGain(); s.connect(e).connect(dest);
    if (k > 0 && lap > 0.01) { e.gain.value = 0; e.gain.setValueCurveAtTime(FADE_IN, t, lap); }
    else { e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + 0.004); }
    const len = period - from;
    if (!last) {
      if (lap > 0.01) { e.gain.setValueCurveAtTime(FADE_OUT, t + len, lap); s.start(t, start + from, len + lap + 0.02); }
      else if (fill > 0.02) {
        // the file stops short of the loop point: cross over to the same music from a little earlier (half a beat
        // back, say) just before it runs out, and let that carry the last moment up to the loop point
        const x0 = t + len - fill - FILL_X;
        e.gain.setValueCurveAtTime(FADE_OUT, x0, FILL_X); s.start(t, start + from, len - fill + 0.02);
        const s2 = ctx.createBufferSource(); s2.buffer = buf;
        const e2 = ctx.createGain(); e2.gain.value = 0; s2.connect(e2).connect(dest);
        e2.gain.setValueCurveAtTime(FADE_IN, x0, FILL_X);
        e2.gain.setValueAtTime(1, t + len - fade); e2.gain.linearRampToValueAtTime(0, t + len);
        s2.start(x0, start + period - fill - FILL_X - cfg.fill.back, fill + FILL_X + 0.02);
        srcs.push(s2);
      } else { e.gain.setValueAtTime(1, t + len - fade); e.gain.linearRampToValueAtTime(0, t + len); s.start(t, start + from, len + 0.02); }
      t += len;
    } else if (seam) {
      e.gain.setValueAtTime(1, t + 4); e.gain.linearRampToValueAtTime(0, t + 4.3);
      s.start(t, start, 4.4); t += 4.3;
    } else { s.start(t, start); t += buf.duration - start; }
    srcs.push(s);
  }
  return { srcs, endAt: t };
}

export class Radio {
  constructor(sound, { lite = false, phone = false } = {}) {
    this.onPhone = !!phone;                // (a phone: js/main.js) the speaker and the headphones get the phone's settings (see mixFor)
    this.sound = sound; this.ctx = sound.ctx;
    this.wantLite = !!lite;                // (a phone: js/main.js) take the lighter copies of the music
    this.songPlain = false; this.plainNoUse = false;     // full songs from the MP3 after all (see v.direct in _prepare), unless that was no better
    // What this device was found to do is kept (ROUTE_KEY), so a song does not start out of the phone's own speaker, in
    // stereo and clean as if the headphones were on, for its first few seconds every visit while the game finds out
    // again. An iPhone or iPad starts on the MP3 straight away: its lighter WebM copy is the one known to go out direct.
    let route = ''; try { route = localStorage.getItem(ROUTE_KEY) || ''; } catch { /* private mode */ }
    const ua = navigator.userAgent || '', apple = /iPhone|iPad|iPod/.test(ua) || (/Mac OS X/.test(ua) && navigator.maxTouchPoints > 1);
    if (route === 'plain') this.songPlain = true;
    else if (route === 'lite') this.plainNoUse = true;
    else if (apple && this.wantLite) this.songPlain = true;
    this.lite = new Set();                 // the files that have one, until one fails to load or play: then that file goes back to its MP3
    this.list = { music: [], songs: [], jingles: [], idents: [], ambience: [] };
    this.loops = {};                       // config/radio.json: where each instrumental loops
    this.player = { vol: 0.6, mute: false };
    try { const p = JSON.parse(localStorage.getItem(PLAYER_KEY) || '{}'); if (typeof p.vol === 'number') this.player.vol = clamp(p.vol, 0, 1); this.player.mute = !!p.mute; } catch { /* private mode */ }
    this.raw = new Map(); this.buffers = new Map(); this.edges = new Map(); this.bad = new Set();
    this.started = false; this.tuned = false;
    this.inRound = false; this.roundMusic = false; this.away = null; this.broken = false;
    this.cur = null; this.ready = null; this.held = null; this.cueing = false; this.token = 0; this.idleUntil = 0;
    this.slot = 'break'; this.mains = 0; this.lastMainSong = false; this.lastKey = null;
    this.bags = {}; this.want = null; this.wantAt = -1e9;
    this.boomboxX = 0.73;
    this.phones = false;      // wearing the headphones from the catalogue: the clean path, not the speaker
    this.log = [];                         // the last few items that went on air (for the panel and for tests)
  }

  // the two small lists: what files there are, and where the instrumentals loop. No audio yet.
  async init() {
    try {
      const r = await fetch(`${BASE}/radio.json`, { cache: 'no-store' });
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      for (const k of Object.keys(this.list)) this.list[k] = Array.isArray(j[k]) ? j[k].filter((n) => typeof n === 'string') : [];
    } catch (e) { console.warn('No radio list (assets/audio/radio/radio.json, written by tools/import-radio.mjs): the radio stays off', e); }
    try { const r = await fetch('config/radio.json', { cache: 'no-store' }); if (r.ok) this.loops = (await r.json()).loops || {}; } catch (e) { console.warn('No config/radio.json: instrumentals loop end to end', e); }
    if (this.wantLite && playsOpus()) {
      try { const r = await fetch(`${LITE}/lite.json`, { cache: 'no-store' }); if (r.ok) this.lite = new Set(((await r.json()).files || []).filter((k) => typeof k === 'string')); } catch { /* none made: the MP3s it is */ }
    }
    return this.count;
  }
  get count() { return this.list.music.length + this.list.songs.length + this.list.jingles.length + this.list.idents.length; }

  // ---------- what there is to play ----------
  use(key) { return T.radio.files?.[key] !== false; }
  keys(folder) { return (this.list[folder] || []).map((n) => `${folder}/${n}`).filter((k) => this.use(k) && !this.bad.has(k)); }
  isRoundLoop(key) { const m = String(T.radio.roundMatch || '').trim().toLowerCase(); return !!m && fileOf(key).toLowerCase().includes(m); }
  roundLoops() { return this.keys('music').filter((k) => this.isRoundLoop(k)); }
  deskLoops() { const all = this.keys('music'), d = all.filter((k) => !this.isRoundLoop(k)); return d.length ? d : all; }

  // ---------- loading (only after start) ----------
  start() {
    if (this.started) return;
    this.started = true;
    this.sp = buildSpeaker(this.ctx, this.sound.bus);
    this._mix(true);
    document.addEventListener('visibilitychange', () => this._mix(true));
    this._prefetch();
  }
  // fetch the short files quietly, one at a time, so nothing waits when its turn comes (the long songs stream when played)
  async _prefetch() {
    const order = [...shuffle(this.deskLoops()), ...this.roundLoops(), ...shuffle(this.keys('jingles')), ...this.keys('idents')];
    for (const k of [...new Set(order)]) { try { await this._raw(k); } catch { /* reported in _raw */ } }
  }
  _url(key) { return this.lite.has(key) ? liteUrlOf(key) : urlOf(key); }
  // the lighter copy of a file would not load or play here: from now on its MP3
  // what this device does with a song's sound (see ROUTE_KEY): plain = the MP3 comes through and the WebM does not; lite =
  // neither does, so the lighter copy is as good
  _saveRoute(r) { try { localStorage.setItem(ROUTE_KEY, r); } catch { /* private mode */ } }
  _noLite(key, why) { if (!this.lite.delete(key)) return false; this.raw.delete(key); console.info('Radio: the lighter copy would not do, taking the MP3:', key, why?.message || why || ''); return true; }
  _raw(key) {
    if (!this.raw.has(key)) {
      const get = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status} ${r.statusText}`); return r.arrayBuffer(); });
      const first = this.lite.has(key) ? get(liteUrlOf(key)).catch((e) => { this.lite.delete(key); console.info('Radio: no lighter copy after all, taking the MP3:', key, e?.message || e); return get(urlOf(key)); }) : get(urlOf(key));
      this.raw.set(key, first.catch((e) => { this.raw.delete(key); this.bad.add(key); console.warn('Radio: could not load', key, e); throw e; }));
    }
    return this.raw.get(key);
  }
  async _buffer(key) {
    let buf = this.buffers.get(key);
    if (!buf) {
      try { buf = await this.ctx.decodeAudioData((await this._raw(key)).slice(0)); }
      catch (e) { if (!this._noLite(key, e)) throw e; buf = await this.ctx.decodeAudioData((await this._raw(key)).slice(0)); }
    }
    this.buffers.delete(key); this.buffers.set(key, buf);                     // most recent last
    for (const k of this.buffers.keys()) { if (this.buffers.size <= 4) break; if (k !== this.cur?.key) this.buffers.delete(k); }   // decoded audio is big: keep a few
    return buf;
  }
  // where the sound starts and ends in a file (they have a little silence at each end)
  _edges(key, buf) {
    if (this.edges.has(key)) return this.edges.get(key);
    const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, n = buf.length, sr = buf.sampleRate;
    let s = 0; for (let i = 0; i < n; i += 5) { const m = 0.5 * (L[i] + R[i]); s += m * m; }
    const rms = Math.sqrt(s / (n / 5)) || 1e-4, w = Math.round(sr * 0.005), env = [];
    for (let i = 0; i + w <= n; i += w) { let q = 0; for (let k = i; k < i + w; k += 2) { const m = 0.5 * (L[k] + R[k]); q += m * m; } env.push(Math.sqrt(q / (w / 2))); }
    let a = 0; while (a < env.length - 5 && !(env[a] > rms * 0.1 && env[a + 1] > rms * 0.05 && env[a + 2] > rms * 0.05 && env[a + 3] > rms * 0.05)) a++;
    let z = env.length - 1; while (z > a && env[z] < rms * 0.1) z--;
    const e = [Math.max(0, a * 0.005 - 0.002), Math.min(buf.duration, (z + 1) * 0.005)];
    this.edges.set(key, e); return e;
  }
  loopCfg(key, buf) {
    const c = this.loops[fileOf(key)] || this.loops[key];
    if (c && c.period > 0) return { start: c.start || 0, period: c.period, fade: c.fade ?? 0.04, overlap: c.overlap || 0, fill: c.fill || null };
    const [a, z] = this._edges(key, buf);          // no entry: from where the music starts to where it ends
    return { start: a, period: Math.max(1, z - a), fade: 0.06 };
  }

  // ---------- one thing on air ----------
  async _prepare(pick) {
    const ctx = this.ctx, { key, kind } = pick;
    const g = ctx.createGain(); g.gain.value = 0; g.connect(this.sp.input);
    const v = { key, kind, g, startAt: 0, endAt: Infinity, srcs: [], el: null, failed: false, seam: !!pick.seam, tape: !!pick.tape };
    const fadeOut = (at, fade) => {
      const t = Math.max(ctx.currentTime, at);
      if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(t); else { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); }
      g.gain.linearRampToValueAtTime(0, t + fade);
      return t;
    };
    v.dispose = () => {
      clearTimeout(v.timer);
      for (const s of v.srcs) { try { s.stop(); } catch { /* not started */ } }
      if (v.el) { try { v.el.pause(); v.el.removeAttribute('src'); v.el.load(); } catch { /* gone */ } }
      try { g.disconnect(); } catch { /* gone */ }
    };
    if (kind === 'song') {
      // a full song is minutes long: it plays straight from the file instead of being decoded into memory whole
      const el = new Audio(); el.preload = 'auto'; v.el = el;
      const ready = (src) => new Promise((res, rej) => {
        const ok = () => { done(); res(); }, bad = () => { done(); rej(new Error('would not load')); };
        const to = setTimeout(() => { done(); rej(new Error('took too long to load')); }, 12000);
        const done = () => { clearTimeout(to); el.removeEventListener('canplay', ok); el.removeEventListener('error', bad); };
        el.addEventListener('canplay', ok); el.addEventListener('error', bad);
        el.src = src; el.load();
      });
      v.lite = this.lite.has(key) && !this.songPlain;
      try { await ready(v.lite ? liteUrlOf(key) : urlOf(key)); }
      catch (e) { if (!this._noLite(key, e)) throw e; v.lite = false; await ready(urlOf(key)); }
      el.muted = !!this._mixNow && !(this._mixNow.level > 0.0005);       // switched off before it was loaded: it starts silent
      const src = ctx.createMediaElementSource(el); src.connect(g);
      // Does the song's sound really arrive here? On some phones (an iPhone playing the lighter WebM copy) the file goes
      // straight out of the phone's speaker and the mixer is handed silence: then nothing downstream (mute, POWER, the
      // volume) reaches it. A listener on the way in tells: playing for a few seconds with nothing arriving means it is
      // going out direct (v.direct), and _elMix then works the element's own controls. The next song then tries the MP3
      // in case that one does come through (the speaker's tone and the volume need it to); if it does not either, the
      // lighter copies are as good and it goes back to them.
      const an = ctx.createAnalyser(); an.fftSize = 256; src.connect(an);
      const probe = new Float32Array(an.fftSize);
      v.heard = false; v.direct = false; v.deaf = 0; v.lastT = 0;
      el.addEventListener('ended', () => { v.endAt = Math.min(v.endAt, ctx.currentTime); });
      v.start = (at) => {
        v.startAt = at;
        const left = (isFinite(el.duration) ? el.duration : 240) - el.currentTime;
        v.endAt = at + left;
        v.timer = setTimeout(() => el.play().catch((e) => { console.warn('Radio: the song would not play', key, e); v.failed = true; }), Math.max(0, at - ctx.currentTime) * 1000);
      };
      v.tick = () => {
        if (!el.paused && isFinite(el.duration)) v.endAt = ctx.currentTime + (el.duration - el.currentTime);
        if (v.heard || v.direct) return;
        const now = ctx.currentTime;
        if (el.paused || el.muted || el.currentTime < 0.5) { v.lastT = 0; return; }
        an.getFloatTimeDomainData(probe);
        let pk = 0; for (let i = 0; i < probe.length; i++) pk = Math.max(pk, Math.abs(probe[i]));
        if (pk > 1e-4) { v.heard = true; return; }
        if (v.lastT) v.deaf += Math.min(0.25, now - v.lastT);
        v.lastT = now;
        if (v.deaf > 3 && el.currentTime > 4) {
          // the lighter copy goes out direct: change this song over to its MP3 now, from where it has got to, instead of
          // leaving it out of reach of the volume until it ends (an iPhone will not let a page set an element's volume)
          if (v.lite && !this.plainNoUse) {
            const t = el.currentTime;
            v.lite = false; v.deaf = 0; v.lastT = 0; this.songPlain = true; this._saveRoute('plain');
            console.info('Radio: the lighter copy is not coming through the mixer, changing over to the MP3 now:', key);
            el.addEventListener('loadedmetadata', () => { try { el.currentTime = t; } catch { /* from the top, then */ } el.play().catch(() => {}); }, { once: true });
            el.src = urlOf(key); el.load();
            return;
          }
          v.direct = true;
          if (v.lite) this.songPlain = !this.plainNoUse; else { this.songPlain = false; this.plainNoUse = true; this._saveRoute('lite'); }
          console.info(`Radio: this song is not coming through the mixer (${v.lite ? 'the lighter copy' : 'the MP3'}), working its own volume and mute:`, key);
        }
      };
      v.stop = (at, fade = 0.06) => { const t = fadeOut(at, fade); v.endAt = Math.min(v.endAt, t); clearTimeout(v.timer); setTimeout(v.dispose, (t + fade - ctx.currentTime + 0.1) * 1000); };
      // set aside (a shooting round cuts in): it picks up where it left off
      v.hold = (at, fade = 0.06) => { const t = fadeOut(at, fade); clearTimeout(v.timer); v.endAt = Infinity; setTimeout(() => { try { el.pause(); } catch { /* gone */ } }, (t + fade - ctx.currentTime + 0.05) * 1000); };
      return v;
    }
    const buf = await this._buffer(key);
    v.start = (at) => {
      v.startAt = at;
      if (kind === 'loop') {
        const R = T.radio, lo = Math.max(1, Math.round(Math.min(R.playsMin, R.playsMax))), hi = Math.max(lo, Math.round(Math.max(R.playsMin, R.playsMax)));
        v.plays = lo + ((Math.random() * (hi - lo + 1)) | 0);
        const r = scheduleLoop(ctx, buf, this.loopCfg(key, buf), v.plays, at, g, { seam: v.seam });
        v.srcs = r.srcs; v.endAt = r.endAt;
      } else {
        const [a] = this._edges(key, buf);
        const s = ctx.createBufferSource(); s.buffer = buf; s.connect(g); s.start(at, a);
        v.srcs = [s]; v.endAt = at + buf.duration - a;
      }
    };
    v.stop = (at, fade = 0.06) => {
      const t = fadeOut(at, fade); v.endAt = Math.min(v.endAt, t);
      for (const s of v.srcs) { try { s.stop(t + fade + 0.02); } catch { /* done */ } }
      setTimeout(v.dispose, (t + fade - ctx.currentTime + 0.2) * 1000);
    };
    return v;
  }

  // a burst of static, as if the dial moved: through the same speaker
  _static(t, len) {
    const ctx = this.ctx, lv = T.radio.staticLevel * 0.3;
    if (lv <= 0 || len <= 0.02) return;
    const s = ctx.createBufferSource(); s.buffer = this.sound.noise; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(rand(900, 2600), t); bp.frequency.exponentialRampToValueAtTime(rand(900, 2600), t + len);
    const g = ctx.createGain(); g.gain.value = 0;
    const n = Math.max(5, Math.round(len * 40)), curve = new Float32Array(n);      // crackle: the level jumps about
    for (let i = 1; i < n - 1; i++) curve[i] = lv * (0.45 + 0.55 * Math.random());
    g.gain.setValueCurveAtTime(curve, t, len);
    s.connect(bp).connect(g).connect(this.sp.input);
    s.start(t, Math.random() * 1.5); s.stop(t + len + 0.05);
    const o = ctx.createOscillator(), up = Math.random() < 0.5, hi = rand(1800, 3200), lo = rand(500, 1200);   // the whistle of passing a station
    o.frequency.setValueAtTime(up ? lo : hi, t); o.frequency.exponentialRampToValueAtTime(up ? hi : lo, t + len * 0.8);
    const og = ctx.createGain(); og.gain.value = 0;
    og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(lv * 0.2, t + len * 0.15); og.gain.linearRampToValueAtTime(0, t + len * 0.8);
    o.connect(og).connect(this.sp.input); o.start(t); o.stop(t + len);
  }

  // put a prepared item on air at `at` (or now): the old one out, static, the new one in
  _switch(v, at = null) {
    const ctx = this.ctx, R = T.radio, now = ctx.currentTime;
    const t = Math.max(now + 0.02, at ?? 0);
    const sl = Math.max(0, R.staticLen) * (this.tuned ? 1 : 1.6);       // switching on takes a moment longer
    const old = this.cur;
    if (old && old !== v) { if (old === this.held) old.hold(t); else old.stop(t, 0.06); }
    if (!v.tape) this._static(t, sl);                                   // a cassette does not tune in: a short hush, then the song
    const begin = t + (v.tape ? Math.max(0, R.tapeGap ?? 0.35) : sl * 0.7);
    if (v.tape || old?.tape) this.tapeWant = null;
    v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(0, now); v.g.gain.setValueAtTime(0, begin); v.g.gain.linearRampToValueAtTime(1, begin + 0.08);
    v.start(begin);
    this.cur = v; this.lastKey = v.key; this.tuned = true;
    this.log.push({ key: v.key, kind: v.kind, at: +begin.toFixed(2), plays: v.plays, round: this.roundMusic }); if (this.log.length > 40) this.log.shift();
  }

  // line up what plays next. It goes on air when the current item ends (update() watches for that), or at once.
  async _cue(pick, { now = false, resume = null } = {}) {
    const token = ++this.token;
    if (this.ready && this.ready !== this.held) this.ready.dispose();
    this.ready = null; this.cueing = true;
    let v = resume;
    if (!v && pick) { try { v = await this._prepare(pick); } catch (e) { console.warn('Radio: skipping', pick.key, e); this.bad.add(pick.key); } }
    if (token !== this.token) { if (v && v !== resume) v.dispose(); return; }      // something newer was cued meanwhile
    this.cueing = false;
    if (pick?.tape && !v) this.tapeWant = null;                                    // the cassette would not load
    if (!v) {
      if (pick) return this._cue(this._pick(), { now });       // that one would not load: the next
      this.idleUntil = performance.now() + 4000; return;       // nothing to play (every folder empty or switched off)
    }
    if (now) this._switch(v); else this.ready = v;
  }

  // ---------- the playlist ----------
  // a shuffle bag: every file once before any repeats, and never the one that is on now
  _bag(name, keys, ok = null) {
    if (!keys.length) return null;
    let bag = (this.bags[name] || []).filter((k) => keys.includes(k));
    if (!bag.length) bag = shuffle(keys.slice());
    let i = bag.findIndex((k) => k !== this.lastKey && (!ok || ok(k)));
    if (i < 0) i = bag.findIndex((k) => k !== this.lastKey);
    if (i < 0 && keys.length > 1) { bag = shuffle(keys.filter((k) => k !== this.lastKey)); i = 0; }
    if (i < 0) i = 0;
    const [k] = bag.splice(i, 1);
    this.bags[name] = bag;
    return k;
  }
  _jingle(jingles) {
    let k = null;
    if (this.want) { k = jingles.find((j) => brandOf(j) === this.want) || null; this.want = null; if (k) this.wantAt = performance.now() / 1000; }
    // (not the jingle of the song that just played: it is a cut of the same recording)
    const sung = this.cur?.kind === 'song' ? brandOf(this.cur.key) : null;
    return k || this._bag('jingles', jingles, (c) => brandOf(c) !== sung);
  }
  _pick() {
    if (this.roundMusic) { const k = this._bag('round', this.roundLoops()); if (k) return { key: k, kind: 'loop' }; }
    const R = T.radio, loops = this.deskLoops(), songs = this.keys('songs'), jingles = this.keys('jingles'), idents = this.keys('idents');
    const anyMusic = loops.length + songs.length > 0;
    if (!anyMusic && !jingles.length && !idents.length) return null;
    const ident = () => { this.slot = 'ident'; return { key: this._bag('idents', idents), kind: 'ident' }; };
    // after a music item: an ad break. After the jingle: sometimes a station ident. Then music again.
    if (this.slot === 'main') {
      if (jingles.length) { this.slot = 'break'; return { key: this._jingle(jingles), kind: 'jingle' }; }
      if (idents.length && Math.random() < R.identChance) return ident();
    } else if (this.slot === 'break' && idents.length && Math.random() < R.identChance) return ident();
    this.slot = 'main';
    if (!anyMusic) return jingles.length ? { key: this._jingle(jingles), kind: 'jingle' } : ident();
    // mostly instrumentals; a full song now and then, never two in a row and never first
    const song = songs.length > 0 && (!loops.length || (this.mains > 0 && !this.lastMainSong && Math.random() < R.songChance));
    this.mains++; this.lastMainSong = song;
    return song ? { key: this._bag('songs', songs), kind: 'song' } : { key: this._bag('music', loops), kind: 'loop' };
  }

  // every frame
  update() {
    if (!this.started || this.ctx.state !== 'running') return;
    this._mix();
    this._elMix();
    const now = this.ctx.currentTime, cur = this.cur;
    if (cur) {
      cur.tick?.();
      if (cur.failed) { this.bad.add(cur.key); cur.dispose(); this.cur = null; return; }
      if (this.ready && now >= cur.endAt - 0.35) { const v = this.ready; this.ready = null; this._switch(v, cur.endAt - 0.05); return; }
      if (!this.ready && !this.cueing && now > cur.endAt + 0.6) { cur.dispose(); this.cur = null; return; }     // it ended and nothing followed
    } else if (this.ready) { const v = this.ready; this.ready = null; this._switch(v); return; }
    if (this.ready || this.cueing || performance.now() < this.idleUntil) return;
    if (!cur || now > cur.endAt - 6) this._cue(this._pick());
  }

  // ---------- the mix ----------
  _mix(force = false) {
    if (!this.sp) return;
    const P = this.player;
    const away = this.away ? (performance.now() >= this.away.shutAt ? 2 : 1) : 0;
    const m = mixFor({ inRound: this.inRound, away, broken: this.broken, boomboxX: this.boomboxX, hidden: document.hidden, phones: this.phones, phone: this.onPhone,
      player: P.mute || P.vol <= 0 ? 0 : Math.pow(P.vol / 0.6, 1.36) });     // 60% is the tuned level; all the way up is twice that
    if (this.vaultOn) m.level *= clamp(T.vault.radioDuck, 0, 1);      // the Display Vault is open: the radio steps back for the jingle
    if (this.shorted) m.level = 0;                                     // foam in the boom box: it cut out (until the round is over)
    this._mixNow = m;
    const key = JSON.stringify(m);
    if (key === this._mixKey && !force) return;
    this._mixKey = key;
    this.sp.set(m, away === 2 ? 0.04 : 0.22);
  }
  // A full song (on the radio, or a cassette) plays from an <audio> element, not from memory. Silence is said to the
  // element itself as well as to the mixer: mute, POWER, the volume at nothing, the page out of sight. On a phone
  // that sends the element's sound straight out (see v.direct in _prepare) that is the only switch that reaches it.
  // There the element's own volume follows the mix too, where the phone lets a page set it (an iPhone does not).
  _elMix() {
    const m = this._mixNow;
    if (!m) return;
    const quiet = !(m.level > 0.0005);
    for (const v of [this.cur, this.ready, this.held]) {
      const el = v?.el;
      if (!el) continue;
      if (el.muted !== quiet) el.muted = quiet;
      if (v.direct) { const vol = clamp(m.level, 0, 1); if (Math.abs(el.volume - vol) > 0.01) { try { el.volume = vol; } catch { /* not ours to set */ } } }
    }
  }
  // dip out of the way of a pop, or of a cap being read
  duck(kind = 'pop') {
    if (!this.sp) return;
    const R = T.radio;
    this.sp.duck(kind === 'pop' ? R.duckPop : R.duckReveal, R.duckHold * (kind === 'pop' ? 1 : 1.3), R.duckBack);
  }

  // ---------- what the game tells it ----------
  // a shooting round: the mix opens up, and the action loops take over (if there are any)
  setRound(on) {
    on = !!on;
    if (on === this.inRound) return;
    this.inRound = on;
    if (!on) this.short(false);
    if (!this.started) return;
    if (on) {
      if (!this.roundLoops().length) return;
      this.roundMusic = true;
      const c = this.cur;
      if (this.held && this.held !== c) this.held.dispose();
      this.held = c?.kind === 'song' && c.endAt - this.ctx.currentTime > 20 ? c : null;    // a song is picked up again afterwards
      this._cue(this._pick(), { now: true });
    } else if (this.roundMusic) {
      this.roundMusic = false;
      const v = this.held; this.held = null;
      this.slot = 'break';                                                                   // back to music, not straight into an ad
      if (v) this._cue(null, { now: true, resume: v }); else this._cue(this._pick(), { now: true });
    }
  }
  // the bathroom run: muffled a little as you leave, a lot once the door shuts; back to normal (and mended) on return
  setAway(on, doorIn = 2) {
    this.away = on ? { shutAt: performance.now() + doorIn * 1000 } : null;
    if (!on) this.broken = false;
    this._mix(true);
  }
  // a cap hit the boom box: it skips to the next item; destroyed, it stays warbly and thin until the next bathroom trip
  knock(broke) {
    if (broke) this.broken = true;
    this.skip();
  }
  skip() { if (this.started) this._cue(this._pick(), { now: true }); }
  // a SODA GRENADE's foam got into the boom box: it cuts out mid-song (on) and comes back when the round is over (off)
  short(on) { on = !!on; if (on === !!this.shorted) return; this.shorted = on; this._mix(true); this._elMix(); }
  // you opened this brand: its jingle is the next ad break (if it has one, and not more often than every few minutes)
  request(brand) {
    const s = slug(brand);
    if (performance.now() / 1000 - this.wantAt < T.radio.brandGap) return false;
    if (!this.keys('jingles').some((j) => brandOf(j) === s)) return false;
    this.want = s;
    return true;
  }
  // ---------- the Display Vault ----------
  setVault(on) { this.vaultOn = !!on; this._mix(true); this._elMix(); }
  // one brand's jingle (the short ad, not the song: the songs are the cassettes'), quietly, over and over with a pause
  // between, while its bottle is on show. It sounds the way the radio does: out of the boom box's little speaker, or
  // clean and full down the headphones once you have them. Follows the player's radio volume and mute. Returns a
  // function that stops it.
  vaultJingle(brand) {
    const s = slug(brand), key = this.keys('jingles').find((j) => brandOf(j) === s);
    if (!key) return null;
    const ctx = this.ctx, out = ctx.createGain();
    out.gain.value = 0;
    // its own speaker (one, kept for every jingle after): the radio's is turned down while the vault is open
    this.vsp ||= buildSpeaker(ctx, this.sound.master);
    const m = mixFor({ broken: this.broken, phones: this.phones, phone: this.onPhone, boomboxX: 0.5 });
    m.level = 1; this.vsp.snap(m);
    out.connect(this.vsp.input);
    let stopped = false, src = null, timer = 0;
    const level = () => (this.player.mute || this.player.vol <= 0 ? 0 : Math.pow(this.player.vol / 0.6, 1.36)) * T.radio.volume * T.vault.jingle * 2;
    const play = async () => {
      try {
        const buf = await this._buffer(key);
        if (stopped) return;
        src = ctx.createBufferSource(); src.buffer = buf; src.connect(out);
        out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(level(), ctx.currentTime, 0.25);
        src.onended = () => { if (!stopped) timer = setTimeout(play, Math.max(0, T.vault.jingleGap) * 1000); };
        src.start();
      } catch { /* no jingle after all */ }
    };
    play();
    return () => {
      stopped = true; clearTimeout(timer);
      out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      setTimeout(() => { try { src?.stop(); } catch { /* already */ } out.disconnect(); }, 700);
    };
  }

  // ---------- cassettes ----------
  // play one of the full songs now, in full, as a cassette (key = "songs/cola-ish.mp3"). The playlist picks up after it.
  playTape(key) {
    this.start();
    this.bad.delete(key);
    this.slot = 'main'; this.mains++; this.lastMainSong = true;        // what follows is an ad break and then music, as after any song
    this.tapeWant = key;
    return this._cue({ key, kind: 'song', tape: true }, { now: true });
  }
  // back to the radio at once (the RADIO button): straight into music, not an ad
  stopTape() {
    if (!this.started || !(this.cur?.tape || this.tapeWant)) return false;
    this.tapeWant = null;
    this.slot = 'break';
    this.skip();
    return true;
  }
  // the cassette that is in the deck: { key, t, dur, loading }, or null when the radio is on
  get tape() {
    if (this.tapeWant && this.cur?.key !== this.tapeWant) return { key: this.tapeWant, t: 0, dur: 0, loading: true };
    const c = this.cur;
    if (!c?.tape || this.ctx.currentTime > c.endAt + 0.2) return null;
    const el = c.el;
    return { key: c.key, t: el?.currentTime || 0, dur: el && isFinite(el.duration) ? el.duration : 0, loading: false };
  }

  // the Sound page: play this file now, through the radio (seam: just the loop join of an instrumental)
  audition(key, seam = false) {
    this.start();
    this.bad.delete(key);
    const kind = KIND[key.split('/')[0]] || 'jingle';
    this.slot = kind === 'jingle' ? 'break' : kind === 'ident' ? 'ident' : 'main';     // the playlist carries on from this kind of item
    return this._cue({ key, kind, seam }, { now: true });
  }

  // ---------- the player's own controls ----------
  setVolume(v) { this.player.vol = clamp(v, 0, 1); if (this.player.vol > 0) this.player.mute = false; this._savePlayer(); }
  setMute(m) { this.player.mute = !!m; if (!m && this.player.vol <= 0) this.player.vol = 0.6; this._savePlayer(); }
  _savePlayer() { try { localStorage.setItem(PLAYER_KEY, JSON.stringify(this.player)); } catch { /* private mode */ } this._mix(true); this._elMix(); }

  // in plain words, for the tuning panel
  get nowPlaying() {
    if (!this.started) return 'Not started yet (click in the game first)';
    const c = this.cur;
    if (!c) return this.cueing ? 'Loading...' : this.count ? 'Nothing on air' : 'No radio files (run node tools/import-radio.mjs)';
    const left = Math.max(0, c.endAt - this.ctx.currentTime);
    return `${c.key}${c.seam ? ' (just the loop join)' : c.plays ? ` x${c.plays}` : ''},${isFinite(left) ? Math.round(left) : '?'} s left${this.broken ? ' (boom box broken)' : ''}`;
  }
}
