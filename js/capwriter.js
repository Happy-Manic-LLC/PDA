// The cap writer: someone at the bottling plant writes every cap, and some of them talk back.
//
// Everything they can say is in config/capwriter.json (how to write a line is explained at the top of that file), so
// a line is added there and never here. This file only decides WHICH line goes under a cap. It draws nothing and
// knows nothing about the screen: the game tells it what happened (bottle, popped, did, round, ran), hands it the
// facts of the moment, and asks for a cap (pick). It runs as it is under node (tools/sim-capwriter.mjs).
//
// The cap writer has no name and is never "he" or "she": in code, in the game's text and in the notes they are
// "the cap writer" or "they". The boss is MY BOSS on the writer's caps and MANAGEMENT when the company speaks.
//
// What shapes a cap:
//   the act     how far the story has got, by bottles opened since the writer arrived (kept in the save):
//               1 the trainee, 2 the jabs, 3 the confessions, 4 the tip-off. The act says how strange they may get.
//   the mood    0 to 100, for this visit only. It drops with every bottle, faster at a high heart rate, and comes
//               back a bit after a bathroom trip. It moves the writer about inside what the act allows.
//   an episode  a run of caps in one extreme state (manic, crash, rage, paranoid, clingy), set off by how you play.
// A writer cap only ever takes the place of a LOSING cap. A prize is never lost to one: at most it waits under the
// next cap (only for a line marked "immediate"). No line comes twice in a visit.
import { features } from './features.js';

export const ACTS = ['the trainee', 'the jabs', 'the confessions', 'the tip-off'];
export const EPISODES = ['manic', 'crash', 'rage', 'paranoid', 'clingy'];
export const TYPES = ['cheer', 'tip', 'jab', 'react', 'memory', 'beat', 'swing', 'whiplash', 'episode', 'dare', 'reply', 'threat', 'management', 'correction', 'teaser', 'slip', 'rival'];
// the print changes with these (js/dotmatrix.js)
export const STYLES = ['manic', 'crash', 'rage', 'paranoid'];
// the sliders (the game hands over T.writer from js/tuning.js, which holds the same numbers)
export const TUNE = {
  act2: 25, act3: 80, act4: 200,        // bottles opened ever at which each act starts
  share1: 0.5, share2: 0.33, share3: 0.5, share4: 0.5,    // the share of losing caps the writer takes, by act
  episodeShare: 0.9,                    // ...and during an episode
  beatMin: 6, beatMax: 10,              // a story beat about every so many losing caps
  dareEvery: 12,                        // a dare about every so many bottles
  dareBonus: 150,                       // points for winning one
  escapeChance: 0.12,                   // how often the writer's words turn up off the cap, when there is a chance to
  teasers: true,                        // hints at things that are not in the game yet
  rivalFrom: 0.05, rivalPer: 0.01, rivalMax: 0.3,   // a rival line (DIOKO-KOLA has them rattled): chance on a losing cap, once you have opened one, + per one opened, up to
};
const SETTINGS = {
  openingSkipAfter: 12,    // a save that has opened more bottles than this before the writer knew it skips the opening run and keeps its count
  jumpFrom: 2,             // the caps that jump the queue (jump: true) wait until this many steps of the opening run are done (the welcome comes first)
  newsLasts: 3,            // something you did is still news for this many caps
  correctionChance: 0.6,   // how often a rude cap, or the end of an episode, is followed by a company correction
  debt: 3,                 // after a run of caps (an episode, a dare and its answer) the writer keeps quiet until this many caps of their share are paid back, at most
  giftWithin: 3,           // the gift: a small prize within this many bottles
  gift: ['hundred-points', 'points-250', 'quarter'],
  mood: { start: 100, perBottle: 2.5, heartFrom: 110, heartTo: 170, heartExtra: 1, bathroom: 25, floor: 0, swing: 1.5 },
  round: { failedHitRate: 0.34, bigHitRate: 0.7, bigMinHits: 4 },
  // what the writer reaches for when nothing in particular is going on, by act (the bigger the number the more often)
  mix: {
    1: { cheer: 3, tip: 4 },
    2: { jab: 5, tip: 3, cheer: 1, teaser: 0.7 },
    3: { swing: 3, whiplash: 2, jab: 3, threat: 1.2, management: 0.6, teaser: 0.8, tip: 0.4 },
    4: { swing: 3, whiplash: 2, jab: 3, threat: 1.2, management: 0.6, teaser: 0.8, tip: 0.4 },
  },
  episodes: {
    chance: [0, 0.15, 0.6, 0.6],     // by act: how readily something you did starts one (none in act 1)
    rest: 5,                         // losing caps of quiet after one, before the next can start
    manic: { len: [3, 5], on: ['win:big', 'round:big', 'streak'], streak: 6 },
    crash: { len: [2, 4], on: [] },                                   // (always follows manic)
    rage: { len: [1, 3], on: ['slip', 'foam', 'round:failed', 'round:zero'] },
    paranoid: { len: [2, 3], on: [], random: 0.04, fromAct: 3 },      // out of nowhere, per losing cap
    clingy: { len: [2, 3], on: ['bladder80', 'leaving', 'away:long'], bladder: 80, days: 2 },
  },
};
// what a "when" can ask about, beside the names in the file's own help
export const FACTS = {
  sloppyRow: 'sloppy pops in a row, this one included', cleanRow: 'clean pops in a row, this one included',
  loserRow: 'losing caps in a row, this one included', brandRow: 'bottles of the same brand in a row, this one included',
  inOrderPacks: 'mixed packs in a row opened strictly left to right',
  bladder: 'bladder, 0 to 100', bpm: 'heart rate', full: 'bottles in the belly', count: 'bottles opened this visit',
  total: 'bottles opened ever', minutes: 'minutes played this visit', hour: 'the hour on the clock, 0 to 23',
  slips: 'slips this visit', streak: 'clean pops in a row', days: 'days since you last played',
  act: 'the act, 1 to 4', mood: 'the mood, 0 to 100', writerCaps: 'writer caps you have ever had', century: '1 on bottle 100, 200, 300... ever',
  monitor: '1 while the heart monitor is up', rounds: '1 while shooting rounds are on', bladderOn: '1 while the bladder gauge is up',
  mixed: '1 while there is a choice of bottle in the six-pack', catalogueOut: '1 while the catalogue is on the desk',
  shootMin: 'the fewest caps in the jar that can start a round', damage: 'the bedroom damage meter, 0 to 100', tapeNeed: 'bottles of one brand that earn its tape', deposit: 'cents paid for an empty',
  dioko: 'DIOKO-KOLA bottles opened ever (the machine that writes its own caps)',
};
const LISTS = ['after', 'until', 'done', 'said', 'owns', 'lacks', 'standing', 'brand', 'seen'];
// the widest thing each placeholder can print (for the fit check)
const WIDEST = { count: '999', nth: '999TH', total: '9999', slips: '99', streak: '99', brand: 'XXXXXXXXX', days: '99', time: '12:00AM', thing: 'NEON SIGN' };

const merge = (a, b) => { const o = { ...a }; for (const k in b || {}) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(a[k] || {}, b[k]) : b[k]; return o; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
export const linesOf = (m) => (Array.isArray(m.lines) ? m.lines.map(String) : String(m.text ?? '').split('/').map((s) => s.trim()));
// big when it fits 3 lines of 9, small otherwise (4 lines of 13); ok = it fits the one it got
export function fit(lines, limits) {
  const wide = Math.max(0, ...lines.map((l) => l.replace(/\{(\w+)\}/g, (s, k) => WIDEST[k] ?? s).length));
  if (lines.length <= limits.big.lines && wide <= limits.big.chars) return { size: 'big', ok: true, wide };
  return { size: 'small', ok: lines.length <= limits.small.lines && wide <= limits.small.chars, wide };
}

export const capWriter = {
  cfg: SETTINGS,
  tune: TUNE,
  list: [],            // every line
  escapes: [],         // words that turn up off the cap: { id, where: hint | catalogue | stats, text }
  beats: [],           // the story beats, in order (ids)
  problems: [],        // lines that do not fit, or are written wrong (the game shows them in the console; the sim prints them)
  opening: [],         // the opening run on a fresh save: what goes under each losing cap, in order (the file's "opening")
  mem: { n: 0, caps: 0, beats: [], once: {}, done: {}, opening: 0, act: 0, gift: 0, last: 0, firsts: [] },   // kept in the save
  rand: Math.random,
  now: () => Date.now(),

  // ---------- setting up ----------
  load(data = {}, limits = null) {
    const first = !this.list.length;
    this.cfg = merge(SETTINGS, data.settings);
    this.escapes = arr(data.escapes).filter((e) => e && e.where && e.text);
    this.opening = arr(data.opening).filter((s) => s && (s.give || s.id || s.type || s.reply));
    this.problems = [];
    const seen = new Set();
    this.list = arr(data.lines).filter((m) => {
      if (!m || !m.id) return false;
      if (seen.has(m.id)) { this.problems.push(`"${m.id}": this id is used twice (the second is left out)`); return false; }
      seen.add(m.id); return true;
    });
    for (const m of this.list) {
      m.lines = linesOf(m); m.kind = 'writer';
      const [a, b] = arr(m.acts); m.from = a || 1; m.to = b || (m.acts?.length === 1 ? m.from : 4);
      if (limits) { const f = fit(m.lines, limits); if (!m.size || !limits[m.size]) m.size = f.size; m.fits = f.ok || !!m.handwritten; }
      else m.size ||= 'small';
    }
    this.beats = this.list.filter((m) => m.type === 'beat').sort((x, y) => x.from - y.from).map((m) => m.id);
    for (const s of this.opening) {
      for (const id of [s.id, ...arr(s.prefer)].filter(Boolean)) if (!this.get(id)) this.problems.push(`the opening run names "${id}", which is not a line`);
    }
    if (limits) this.validate(limits);
    if (first) this.reset();
    return this.list.length;
  },
  validate(limits) {
    const bad = (m, s) => this.problems.push(`"${m.id}": ${s}`);
    for (const m of this.list) {
      if (!TYPES.includes(m.type)) bad(m, `type should be one of ${TYPES.join(', ')}`);
      if (m.type === 'episode' && !EPISODES.includes(m.episode)) bad(m, `an episode line needs "episode": ${EPISODES.join(', ')}`);
      if ((m.type === 'react' || m.type === 'memory') && !m.when) bad(m, 'this type needs a "when"');
      if (m.fits === false) bad(m, `does not fit: ${m.lines.length} lines, the longest ${fit(m.lines, limits).wide} characters (small holds ${limits.small.lines} lines of ${limits.small.chars})`);
      for (const k in m.when || {}) if (!(k in FACTS) && !LISTS.includes(k)) bad(m, `when: "${k}" is not something the game reports`);
      for (const id of [m.next, m.dare?.win, m.dare?.lose, m.dare?.loseEarly, m.dare?.loseLate]) if (id && !this.get(id)) bad(m, `"${id}" not found`);
      if (m.type === 'dare' && !['cleanRow', 'hit', 'hold'].includes(m.dare?.kind)) bad(m, 'a dare needs "dare": { "kind": cleanRow, hit or hold }');
      if (!m.pronounOk && /\b(he|she|his|her|him)\b/i.test([...m.lines, m.finePrint || ''].join(' '))) bad(m, 'says he or she: the cap writer is never either');
    }
    return this.problems;
  },
  // mem: the part of the save that holds what the writer remembers (made if it is empty). tune: the sliders.
  // was: what the save had done before the writer knew it: { bottles: opened ever, done: ['clean', 'run'...] }.
  bind(mem, tune = null, was = null) {
    mem.n ??= 0; mem.caps ??= 0; mem.beats ??= []; mem.once ??= {}; mem.done ??= {}; mem.act ??= 0; mem.gift ??= 0; mem.last ??= 0; mem.firsts ??= [];
    delete mem.slip;
    // The opening run: a fresh save plays it. A save that is already past it keeps its bottle count and skips it.
    if (mem.opening == null) {
      const b = was?.bottles || 0;
      if (b > this.cfg.openingSkipAfter) { mem.opening = -1; mem.n = Math.max(mem.n, b); for (const d of arr(was.done)) mem.done[d] ??= 1; }
      else mem.opening = 0;
    }
    this.mem = mem;
    if (tune) this.tune = tune;
    this.reset();
    return mem;
  },
  // a new visit
  reset() {
    const m = this.cfg.mood;
    this.mood = m.start;
    this.credit = 0;             // how much of the writer's share is owed (see _free)
    this.used = new Set();       // ids printed this visit
    this.queue = [];             // caps that have to come next: [{ id, immediate }]
    this.forced = null;          // debug: this line goes on the very next cap
    this.news = {};              // things you did: name -> { left: caps for which it is still news, data }
    this.last = null;            // the last line printed
    this.episode = null;         // { kind, left }
    this.rest = 0;               // losing caps before another episode may start
    this.dare = null;            // { id, kind, text, n, row, ... } while one is on
    this.dareAt = this.mem.n;    // (bottle count at which the last one ended)
    this.sinceBeat = 0; this.beatGap = this._gap();
    this.slips = 0; this.wasBladder = 0; this.wasClean = 0; this.clung = false;
    this.escaped = null;         // where the writer's words turned up off the cap this visit
    this.dry = 0;                // times this visit the writer had a cap coming and nothing new to put on it (tools/sim-capwriter.mjs)
    this.openWait = 0;           // the opening run: losing caps spent waiting for a dare that can be done
    this.out = [];               // things for the game to act on: { type: 'dare' | 'act' | 'episode', ... } (see take)
    this.days = this.mem.last ? Math.max(0, Math.floor((this.now() - this.mem.last) / 86400000)) : 0;
    if (this.days >= 1) this.did('away', {}, 8);
    if (this.days >= this.cfg.episodes.clingy.days) this.did('away:long', {}, 8);
  },
  // debug: forget everything (the save's part too)
  forget() {
    for (const k of Object.keys(this.mem)) delete this.mem[k];
    this.bind(this.mem);
  },

  get(id) { return this.list.find((m) => m.id === id) || null; },
  actAt(n) { const t = this.tune; return n >= t.act4 ? 4 : n >= t.act3 ? 3 : n >= t.act2 ? 2 : 1; },
  get act() { return this.actAt(this.mem.n); },
  get share() { return clamp(this.tune[`share${this.act}`] ?? 0.25, 0, 1); },
  _gap() { const t = this.tune, a = Math.min(t.beatMin, t.beatMax), b = Math.max(t.beatMin, t.beatMax); return Math.round(a + this.rand() * (b - a)); },
  _len([a, b]) { return Math.round(a + this.rand() * (b - a)); },
  // the things the game should act on, handed over once
  take() { const o = this.out; this.out = []; return o; },

  // ---------- what the game tells it ----------
  // one more bottle opened: the story moves on a step, and the mood drops (more when the heart is racing)
  bottle(bpm = 68) {
    const s = this.cfg.mood, was = this.act;
    const fast = clamp((bpm - s.heartFrom) / Math.max(1, s.heartTo - s.heartFrom), 0, 1);
    this.mood = Math.max(s.floor, this.mood - s.perBottle * (1 + s.heartExtra * fast));
    this.mem.n++; this.mem.last = this.now();
    if (this.act !== was || this.mem.act < this.act) { this.mem.act = Math.max(this.mem.act, this.act); this.out.push({ type: 'act', act: this.act }); }
    return this.mood;
  },
  // Something you did. It is news for a few caps (a line asks for it with "after"), it is remembered for good (a tip
  // asks with "until", so it stops once you have done the thing), and the first time ever it is also "first:<name>".
  did(name, data = {}, lasts = this.cfg.newsLasts) {
    const first = !this.mem.done[name];
    this.mem.done[name] = 1;
    const left = Math.max(1, Math.round(lasts));
    this.news[name] = { left, data };
    if (first) this.news[`first:${name}`] = { left: Math.max(left, 8), data };      // (a first time stays news long enough to get its cap)
    if (name === 'slip') this.slips++;
    for (const kind of EPISODES) if (this.cfg.episodes[kind].on.includes(name)) this.trigger(kind);
  },
  // the pop: clean, sloppy, foam or plain (a twist-off, or before the monitor is up)
  popped(kind, brand = '') {
    if (kind === 'foam') { this.did('foam', { brand }); this.did(`foam:${brand}`, { brand }); }
    if (kind === 'clean') this.did('clean', {}, 1);
  },
  // A bottle has just been popped, and its cap is about to be chosen: a dare about pops is judged now, so the cap
  // that comes off the dared bottle is the one that answers. (The bottle the dare itself came off was popped before
  // the dare was printed, so it is never part of it.) Call this before pick().
  dared(kind) {
    const d = this.dare;
    if (d?.kind === 'cleanRow' && kind !== 'plain') {
      if (kind === 'clean') { if (++d.row >= d.n) this._dareOver(true); }
      else this._dareOver(false);
    }
  },
  // a shooting round is over. kinds: what was hit in it (each hit was news as it happened: did('hit:<thing>'))
  round(hits, shots, { kinds = [] } = {}) {
    const r = this.cfg.round, rate = shots ? hits / shots : 0;
    this.did('round');
    if (shots >= 6 && hits === 0) this.did('round:zero', { shots });
    else if (shots >= 2 && rate < r.failedHitRate) this.did('round:failed');
    else if (hits >= r.bigMinHits && rate >= r.bigHitRate) this.did('round:big');
    const d = this.dare;
    if (d?.kind === 'hit') this._dareOver(kinds.includes(d.thing));
  },
  // back from the bathroom. held: how full the bladder was when you went (0 to 100); late: you left it too late
  ran({ held = 0, late = false } = {}) {
    const s = this.cfg.mood; this.mood = Math.min(s.start, this.mood + s.bathroom);
    this.did('run'); this.did('bathroom');
    if (late) this.did('late');
    this.wasBladder = 0;
    // a clingy spell that was on when you left ends with the cap that is glad you came back
    if (this.clung) {
      const back = this.list.find((x) => x.type === 'episode' && x.episode === 'clingy' && x.closes && !this.used.has(x.id));
      if (this.episode?.kind === 'clingy') { this.episode = null; this.rest = this.cfg.episodes.rest; }
      if (back) this.queue.unshift({ id: back.id });
      this.clung = false;
    }
    const d = this.dare;
    if (d?.kind === 'hold') this._dareOver(!late && held >= d.pct, late ? d.loseLate : d.loseEarly);
    return this.mood;
  },

  // ---------- episodes ----------
  // Something set one off. One at a time, none in act 1, and less readily in act 2 (force: the debug panel).
  trigger(kind, force = false) {
    const E = this.cfg.episodes, e = E[kind];
    if (!e) return false;
    if (!force) {
      if (this.episode || this.rest > 0 || this.act < (e.fromAct || 2)) return false;
      const low = 1 - this.mood / 100;
      if (this.rand() >= clamp((E.chance[this.act - 1] ?? 0) * (0.7 + 0.6 * low), 0, 1)) return false;
    }
    let left = this._len(e.len);
    if (this.act === 2 && !force) left = Math.min(left, 2);    // short in act 2
    this.episode = { kind, left };
    if (kind === 'clingy') this.clung = true;
    this.out.push({ type: 'episode', kind });
    return true;
  },
  _episodeOver() {
    const was = this.episode; this.episode = null;
    if (!was) return;
    this.rest = this.cfg.episodes.rest;
    if (was.kind === 'manic') { this.rest = 0; this.trigger('crash', true); return; }      // the crash always follows
    if (!this.queue.length && this.rand() < this.cfg.correctionChance) this._correct();
  },
  _correct() {
    const c = this._draw(this._pool((m) => m.type === 'correction'));
    if (c) this.queue.push({ id: c.id });
  },

  // ---------- dares ----------
  _dareOver(won, loseId = null) {
    const d = this.dare; if (!d) return;
    this.dare = null; this.dareAt = this.mem.n;
    const id = won ? d.win : loseId || d.lose;
    if (id && this.get(id)) this.queue.unshift({ id });
    this.out.push({ type: 'dare', won, points: won ? Math.max(0, Math.round(this.tune.dareBonus)) : 0, text: d.text });
  },
  // debug: call the dare off without a word
  dropDare() { this.dare = null; this.dareAt = this.mem.n; },

  // ---------- choosing ----------
  passes(when, f) {
    for (const k in when || {}) {
      const want = when[k];
      if (k === 'after') { if (!arr(want).some((n) => this.news[n])) return false; continue; }
      if (k === 'until') { if (arr(want).some((n) => this.mem.done[n])) return false; continue; }
      if (k === 'done') { if (!arr(want).every((n) => this.mem.done[n])) return false; continue; }
      if (k === 'said') { if (!arr(want).every((n) => this.used.has(n))) return false; continue; }
      if (k === 'owns') { if (!arr(want).every((n) => (f.owns || []).includes(n))) return false; continue; }
      if (k === 'lacks') { if (arr(want).some((n) => (f.owns || []).includes(n))) return false; continue; }
      if (k === 'standing') { if (!arr(want).every((n) => (f.standing || []).includes(n))) return false; continue; }
      if (k === 'brand') { if (!arr(want).includes(f.brand)) return false; continue; }
      if (k === 'seen') { if (!arr(want).every((n) => (f.seen || []).includes(n))) return false; continue; }
      const have = f[k];
      if (have == null) return false;
      if (typeof want === 'number') { if (!(have >= want)) return false; }
      else if (want && typeof want === 'object') {
        if (want.min != null && !(have >= want.min)) return false;
        if (want.under != null && !(have < want.under)) return false;
      } else if (!have) return false;
    }
    return true;
  },
  // may this line be printed right now?
  _ok(m, f) {
    if (this.used.has(m.id) || (m.once && this.mem.once[m.id])) return false;
    if (features.parked(m)) return false;          // (a line about a parked feature: js/features.js)
    if (m.fits === false) return false;
    if (m.type === 'teaser' && !this.tune.teasers) return false;
    if (m.mood && !(this.mood >= m.mood[0] && this.mood <= m.mood[1])) return false;
    return this.passes(m.when, f);
  },
  _inAct(m) { const a = this.act; return a >= m.from && a <= m.to; },
  // (a scripted line is never drawn: it is only reached by name, from the opening run or as the next of another)
  _pool(test, f = this._facts) { return this.list.filter((m) => !m.scripted && test(m) && this._ok(m, f)); },
  _draw(pool) {
    if (!pool.length) return null;
    const top = Math.max(...pool.map((m) => m.priority || 0));
    pool = pool.filter((m) => (m.priority || 0) === top);
    const w = (m) => Math.max(0, m.weight ?? 1);
    let r = this.rand() * pool.reduce((s, m) => s + w(m), 0);
    for (const m of pool) { r -= w(m); if (r <= 0) return m; }
    return pool[pool.length - 1];
  },
  // nothing in particular is going on: one from the act's mix (a low mood leans toward the swings)
  _ambient() {
    const mix = { ...(this.cfg.mix[this.act] || {}) }, low = 1 - this.mood / 100;
    for (const t of ['swing', 'whiplash', 'threat']) if (mix[t]) mix[t] *= 1 + this.cfg.mood.swing * low;
    const pools = Object.entries(mix).map(([type, w]) => [this._pool((m) => m.type === type && this._inAct(m)), w]).filter(([p, w]) => p.length && w > 0);
    if (!pools.length) return null;
    let r = this.rand() * pools.reduce((s, [, w]) => s + w, 0);
    for (const [p, w] of pools) { r -= w; if (r <= 0) return this._draw(p); }
    return this._draw(pools[pools.length - 1][0]);
  },
  nextBeat() {
    const id = this.beats.find((b) => !this.mem.beats.includes(b)), m = id && this.get(id);
    return m && this.act >= m.from ? m : null;
  },
  _dareDue(f) {
    if (this.dare || this.act < 2 || this.episode || this.mem.n - this.dareAt < this.tune.dareEvery) return null;
    return this._draw(this._pool((m) => m.type === 'dare' && this._inAct(m), f));
  },
  _take(m, free, charge = true) {
    this.used.add(m.id);
    if (m.once) this.mem.once[m.id] = 1;
    this.mem.caps++;
    // their share of the losing caps is kept outside the episodes: an episode's caps come on top of it
    if (m.type !== 'episode' && charge) this.credit = Math.max(-(this.cfg.debt ?? 3), this.credit - 1);      // (a dare and its answer are paid for with quiet afterwards)
    // what it was about is no longer news; what the news knew (which brand, how many) goes onto the cap
    const fill = {};
    for (const n of arr(m.when?.after)) if (this.news[n]) { Object.assign(fill, this.news[n].data); delete this.news[n]; }
    if (m.type === 'beat') { if (!this.mem.beats.includes(m.id)) this.mem.beats.push(m.id); this.sinceBeat = 0; this.beatGap = this._gap(); }
    if (m.gift) this.mem.gift = Math.max(1, Math.round(this.cfg.giftWithin));
    if (m.type === 'dare') {
      const d = m.dare;
      this.dare = { id: m.id, kind: d.kind, n: d.n || 1, row: 0, thing: d.thing, pct: d.pct ?? 90, win: d.win, lose: d.lose, loseEarly: d.loseEarly, loseLate: d.loseLate,
        text: m.sticker || m.lines.filter((l) => !/^DARE:?$/i.test(l)).join(' ') };
      this.out.push({ type: 'dared', text: this.dare.text });
    }
    let style = m.style || null;
    if (m.type === 'episode' && STYLES.includes(m.episode)) style ||= m.episode;      // (an episode's line is always printed the way that mood prints)
    if (m.type === 'episode' && this.episode?.kind === m.episode && (--this.episode.left <= 0 || m.closes)) this._episodeOver();
    if (m.next && this.get(m.next) && !this.used.has(m.next)) this.queue.unshift({ id: m.next, immediate: !!m.immediate });
    else if (!m.next && free && (m.rude || m.type === 'threat' || m.type === 'whiplash') && !this.queue.length && this.rand() < this.cfg.correctionChance) this._correct();
    this.last = m.id;
    return { ...m, style, fill };
  },

  // The cap about to be read. cap: { loser: a plain losing cap, win: a prize, canWait: a prize that can go under the
  // next cap instead, ruined: soaked }. facts: see FACTS. Returns the line to print in its place, { give: <prize id> }
  // for the gift, or null.
  pick(cap, facts = {}) {
    const t = this.tune, E = this.cfg.episodes;
    const f = this._facts = { ...facts, act: this.act, mood: this.mood, writerCaps: this.mem.caps, slips: this.slips, days: this.days,
      century: facts.total > 0 && facts.total % 100 === 0 ? 1 : 0 };
    // what the numbers of the moment set off
    if ((f.bladder ?? 0) >= E.clingy.bladder && this.wasBladder < E.clingy.bladder) this.did('bladder80');
    this.wasBladder = f.bladder ?? 0;
    if ((f.cleanRow ?? 0) >= E.manic.streak && this.wasClean < E.manic.streak) this.did('streak');
    this.wasClean = f.cleanRow ?? 0;
    let m = null, free = false;
    const done = (x) => { for (const k in this.news) if (--this.news[k].left <= 0) delete this.news[k]; return x; };
    if (cap.ruined) return done(null);
    if (this.forced) { m = this.get(this.forced); this.forced = null; if (m) return done(this._take(m, false)); }
    // the gift: a small prize within a few bottles of the cap that promised it
    if (this.mem.gift > 0) {
      if (!cap.loser) this.mem.gift = Math.max(1, this.mem.gift - 1);      // (a cap that is a prize already: the gift is the next losing one)
      else {
        const left = this.mem.gift--;
        if (left <= 1 || this.rand() < 1 / left) { this.mem.gift = 0; return done({ give: this.cfg.gift[Math.floor(this.rand() * this.cfg.gift.length)] }); }
      }
    }
    // a cap that has to come on the very next one: a prize steps aside for it, if it can
    const q = this.queue[0];
    if (q?.immediate && (cap.loser || cap.canWait)) { this.queue.shift(); m = this.get(q.id); if (m && !this.used.has(m.id)) return done(this._take(m, false)); }
    // the first time you do a thing, the cap that saw it jumps the queue (once the welcome has been said)
    // (and never between two steps of the opening run that belong together: tight: true)
    // (nor ahead of an answer that is already waiting: a dare's, or the second half of a chain)
    if (cap.loser && !this.queue.length && (this.mem.opening < 0 || (this.mem.opening >= this.cfg.jumpFrom && !this.opening[this.mem.opening]?.tight))) {
      const j = this._draw(this._pool((x) => x.jump, f));
      if (j) return done(this._take(j, false, false));
    }
    // the opening run on a fresh save: every losing cap, in the order of the script
    if (this.mem.opening >= 0 && (cap.loser || cap.title)) { const o = this._opening(cap, f); if (o !== undefined) return done(o); }
    if (!cap.loser) return done(null);
    if (!this.episode) this.credit = Math.min(1.5, this.credit + this.share);
    this.sinceBeat++;
    if (this.rest > 0) this.rest--;
    // out of nowhere (acts 3 and 4)
    if (!this.episode && E.paranoid.random > 0 && this.rand() < E.paranoid.random * (0.5 + (1 - this.mood / 100))) this.trigger('paranoid');
    if (this.queue.length) {
      // the next one of a chain, the answer to a dare, a correction
      const x = this.queue.shift(); m = this.get(x.id);
      if (m && this.used.has(m.id)) m = null;
    }
    if (!m && this.episode) {
      if (this.rand() < t.episodeShare) {
        const kind = this.episode.kind;
        m = this._draw(this._pool((x) => x.type === 'episode' && x.episode === kind).map((x) => (x.when?.after ? { ...x, priority: (x.priority || 0) + 1 } : x)));
        if (m) m = this.get(m.id); else this._episodeOver();       // nothing left to say in that state
      }
    }
    if (!m && !this.episode) {
      const beat = this.sinceBeat >= this.beatGap ? this.nextBeat() : null;
      if (beat && this._ok(beat, f)) m = beat;
      else m = this._dareDue(f);
    }
    if (!m && !this.episode) {
      // their share of the losing caps. Something you just did makes them likelier to speak up.
      const hot = this._pool((x) => (x.type === 'react' || x.type === 'memory') && this._inAct(x), f);
      const must = hot.filter((x) => x.force);
      const chance = clamp(this.credit, 0, 1);
      // the machine (DIOKO-KOLA) has them rattled: the more of it you have drunk, the likelier a losing cap says so
      const rival = (f.dioko ?? 0) > 0 ? this._pool((x) => x.type === 'rival' && this._inAct(x), f) : [];
      if (must.length) m = this._draw(must);
      else if (rival.length && this.rand() < clamp((t.rivalFrom ?? 0) + (t.rivalPer ?? 0) * f.dioko, 0, t.rivalMax ?? 1)) { m = this._draw(rival); free = true; }
      else if (this.rand() < (hot.length ? Math.max(chance, this.credit > -1 ? 0.6 : 0) : chance)) { m = hot.length ? this._draw(hot) : this._ambient(); free = true; if (!m) this.dry++; }
    }
    return done(m ? this._take(m, free) : null);
  },

  // The opening run. A step is { give: <prize id> } (that plain cap), { id: <line> }, { type: 'tip', teaches: true } (one that
  // teaches a thing you have not done yet), { type: 'dare', prefer: [ids] } (the first that can be done now) or { reply: true }
  // (the answer to that dare, whenever the dare is over). Returns the cap for this step, null to leave the cap as it
  // is, or undefined when the run is not what decides this cap.
  _opening(cap, f) {
    const S = this.opening;
    for (let guard = 0; guard <= S.length; guard++) {
      const s = S[this.mem.opening];
      if (!s) { this.mem.opening = -1; return undefined; }
      if (s.give) { this.mem.opening++; return cap.id === s.give || !cap.loser ? null : { give: s.give }; }
      if (cap.title) return null;                 // (the title card stays as it is)
      if (s.reply) {
        // the dare is on, or its answer is waiting: until that is done the caps are as usual
        if (!this.dare && !this.queue.length) this.mem.opening = -1;
        return undefined;
      }
      let m = null;
      if (s.id) m = this.get(s.id);
      else if (s.type === 'dare') {
        const can = (x) => x && x.type === 'dare' && !this.used.has(x.id) && x.fits !== false && this.passes(x.when, f);
        m = arr(s.prefer).map((id) => this.get(id)).find(can) || this._draw(this.list.filter(can));
        if (!m && ++this.openWait <= (s.tries ?? 6)) return undefined;      // none can be done yet: try again on the next losing cap
      } else if (s.type) m = this._draw(this._pool((x) => x.type === s.type && (!s.teaches || x.when?.until), f));
      this.mem.opening++;
      if (m) { const cap2 = this._take(m, false); this.credit = 0; return cap2; }      // (the run is not paid for with quiet afterwards)
    }
    return undefined;
  },

  // ---------- off the cap ----------
  // The writer's words somewhere they should not be, for a couple of seconds. where: hint, catalogue or stats.
  // Acts 3 and 4, now and then, and once a visit at most (force: the debug panel).
  escape(where, force = false) {
    const e = this.escapes.find((x) => x.where === where);
    if (!e) return null;
    if (!force && (this.act < 3 || this.escaped || this.rand() >= this.tune.escapeChance)) return null;
    this.escaped = where;
    return e;
  },
  // NOTES FROM THE PLANT: every story beat in order, the ones not found yet as blanks
  notes() {
    return this.beats.map((id) => { const m = this.get(id), found = this.mem.beats.includes(id); return { id, act: m.from, found, size: m.size, lines: found ? m.lines : null }; });
  },
};
