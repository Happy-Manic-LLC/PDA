// Caps that talk back. Everything here is read from config/prizes.json ("capWriter" for the numbers, "messages" for
// the caps), so more can be added without touching code.
//
// A message takes the place of a LOSING cap just before it is read, never a prize. There are two sorts:
//   reactive  set off by what the player is doing. Each has a "when": facts the game hands over (see FACTS).
//   writer    the man at the bottling plant who writes the caps. He has a hidden sanity (100 = fine). It drops with
//             every bottle, faster at a high heart rate, and comes back a bit after a bathroom trip. His caps come
//             from the pool of the tier he is in: corporate, cracking or unhinged.
// Two more kinds only ever follow another cap:
//   second      the second half of a two-cap message (reached by "next")
//   correction  the cheerful company line that often follows an unhinged cap
//
// The rules: at most one cap in every "share" is a message (a pair is paid back with twice the wait), and the same
// message never comes twice in a visit.

const DEFAULTS = {
  share: 4,                // at most one cap in this many is a message
  writerChance: 0.75,      // when a cap is free for a message and nothing reactive wants it: how often the writer takes it
  correctionChance: 0.65,  // how often an unhinged cap is followed by a company correction
  newsLasts: 2,            // a one-off (a slip, a purchase...) is still news for this many caps
  sanity: { start: 100, perBottle: 2.5, heartFrom: 110, heartTo: 170, heartExtra: 1, bathroom: 25, floor: 0, cracking: 66, unhinged: 33 },
  round: { failedHitRate: 0.34, bigHitRate: 0.7, bigMinHits: 4 },
};
export const TIERS = ['corporate', 'cracking', 'unhinged'];
const KINDS = ['reactive', 'writer', 'second', 'correction'];
// what a "when" can ask about. A number means "at least this"; { "under": n } means "below this"; { "min": a, "under": b } both.
export const FACTS = {
  sloppyRow: 'sloppy pops in a row, this one included',
  cleanRow: 'clean pops in a row, this one included',
  loserRow: 'losing caps in a row, this one included',
  brandRow: 'bottles of the same brand in a row, this one included',
  inOrderPacks: 'mixed packs in a row opened strictly left to right',
  bladder: 'bladder, 0 to 100',
  bpm: 'heart rate',
  full: 'bottles in the belly',
  count: 'bottles opened this visit',
  minutes: 'minutes played this visit',
  hour: 'the hour on the clock, 0 to 23',
  slip: 'news: the opener slipped',
  foam: 'news: a bottle foamed over (its own cap is ruined, so this is for the next one)',
  tooLate: 'news: a bathroom run that came too late',
  bought: 'news: something was ordered from the catalogue',
  roundFailed: 'news: a shooting round with few hits',
  roundBig: 'news: a shooting round with many hits',
};
const merge = (a, b) => { const o = { ...a }; for (const k in b || {}) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(a[k] || {}, b[k]) : b[k]; return o; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export const capWriter = {
  cfg: DEFAULTS,
  list: [],            // the messages
  sanity: 100,
  debt: 3,             // caps that have to go by before the next message
  used: new Set(),     // ids already printed this visit
  pending: null,       // the cap that has to come next (a second half, a correction)
  forced: null,        // debug: this message goes on the very next cap
  news: {},            // one-offs: name -> caps left for which it is still news
  last: null,          // the last message printed (debug)
  rand: Math.random,

  load(table = {}, limits = null) {
    const fresh = this.cfg === DEFAULTS && !this.list.length;
    this.cfg = merge(DEFAULTS, table.capWriter);
    this.list = Array.isArray(table.messages) ? table.messages.filter((m) => m && m.id && Array.isArray(m.lines)) : [];
    if (fresh) this.reset();
    if (limits) this.validate(limits);
    return this.list.length;
  },
  // a new visit
  reset() {
    this.sanity = this.cfg.sanity.start; this.debt = Math.max(0, this.cfg.share - 1);
    this.used = new Set(); this.pending = null; this.forced = null; this.news = {}; this.last = null;
  },
  validate(limits) {
    const warn = (m, s) => console.warn(`Cap message "${m.id}": ${s}`);
    for (const m of this.list) {
      const lim = limits[m.size] || limits.big;
      if (!limits[m.size]) warn(m, 'size should be big or small');
      if (!KINDS.includes(m.kind)) warn(m, `kind should be one of ${KINDS.join(', ')}`);
      if (m.kind === 'writer' && m.tier && !TIERS.includes(m.tier)) warn(m, `tier should be one of ${TIERS.join(', ')}`);
      if (m.kind === 'reactive' && !m.when) warn(m, 'a reactive cap needs a "when"');
      if (!m.handwritten) {
        if (m.lines.length > lim.lines) warn(m, `${m.lines.length} lines, ${m.size} fits ${lim.lines}`);
        for (const l of m.lines) {
          const len = l.replace(/\{count\}/g, '99').replace(/\{nth\}/g, '99TH').replace(/\{time\}/g, '12:00AM').length;
          if (len > lim.chars + 2) warn(m, `"${l}" is ${len} characters, ${m.size} fits about ${lim.chars} (it will print smaller)`);
        }
      }
      for (const k in m.when || {}) if (!(k in FACTS)) warn(m, `when: "${k}" is not something the game reports (see FACTS in js/capwriter.js)`);
      if (m.next && !this.get(m.next)) warn(m, `next "${m.next}" not found`);
      if (this.list.filter((x) => x.id === m.id).length > 1) warn(m, 'this id is used twice');
    }
  },

  get(id) { return this.list.find((m) => m.id === id) || null; },
  get tier() { const s = this.cfg.sanity; return this.sanity <= s.unhinged ? 'unhinged' : this.sanity <= s.cracking ? 'cracking' : 'corporate'; },

  // one more bottle opened: he loses a little, more when the heart is racing
  bottle(bpm = 68) {
    const s = this.cfg.sanity;
    const fast = clamp((bpm - s.heartFrom) / Math.max(1, s.heartTo - s.heartFrom), 0, 1);
    this.sanity = Math.max(s.floor, this.sanity - s.perBottle * (1 + s.heartExtra * fast));
    return this.sanity;
  },
  // back from the bathroom: he gets some of it back
  relief() { const s = this.cfg.sanity; this.sanity = Math.min(s.start, this.sanity + s.bathroom); return this.sanity; },
  // a one-off the next caps may react to
  tell(name) { this.news[name] = Math.max(1, Math.round(this.cfg.newsLasts)); },
  // what a shooting round was, in the cap writer's eyes
  round(hits, shots) {
    const r = this.cfg.round, rate = shots ? hits / shots : 0;
    if (shots >= 2 && rate < r.failedHitRate) this.tell('roundFailed');
    else if (hits >= r.bigMinHits && rate >= r.bigHitRate) this.tell('roundBig');
  },

  passes(when, f) {
    for (const k in when || {}) {
      const want = when[k], have = f[k];
      if (have == null) return false;
      if (typeof want === 'number') { if (!(have >= want)) return false; }
      else if (want && typeof want === 'object') {
        if (want.min != null && !(have >= want.min)) return false;
        if (want.under != null && !(have < want.under)) return false;
      } else if (!have) return false;
    }
    return true;
  },
  _draw(pool) {
    const w = (m) => Math.max(0, m.weight ?? 1);
    let r = this.rand() * pool.reduce((s, m) => s + w(m), 0);
    for (const m of pool) { r -= w(m); if (r <= 0) return m; }
    return pool[pool.length - 1] || null;
  },
  // one of his own, in the voice he has right now (now and then the calmer voice below slips back in)
  _writer(f) {
    const ti = TIERS.indexOf(this.tier);
    const pool = (t) => this.list.filter((m) => m.kind === 'writer' && (m.tier || 'corporate') === TIERS[t] && !this.used.has(m.id) && this.passes(m.when, f));
    const order = [];
    for (let t = ti; t >= 0; t--) order.push(t);
    if (ti > 0 && this.rand() < 0.25) { order.splice(0, 2, ti - 1, ti); }
    for (const t of order) { const p = pool(t); if (p.length) return this._draw(p); }
    return null;
  },
  _take(m) {
    this.used.add(m.id);
    this.debt = Math.min(this.debt + Math.max(0, this.cfg.share - 1), 2 * Math.max(0, this.cfg.share - 1));   // (a pair costs two waits; the debug picker cannot pile up more)
    this.pending = null;
    if (m.next && this.get(m.next)) this.pending = m.next;
    else if (m.kind === 'writer' && m.tier === 'unhinged' && this.rand() < this.cfg.correctionChance) {
      const c = this._draw(this.list.filter((x) => x.kind === 'correction' && !this.used.has(x.id)));
      if (c) this.pending = c.id;
    }
    for (const k in m.when || {}) delete this.news[k];
    this.last = m.id;
    return m;
  },

  // The cap about to be read. cap: { loser: a plain losing cap, canWait: a prize that can go under the next cap
  // instead, ruined: soaked }. facts: see FACTS. Returns the message to print in its place, or null.
  pick(cap, facts = {}) {
    const f = { ...facts };
    for (const k in this.news) f[k] = 1;
    let m = null;
    if (!cap.ruined) {
      if (this.forced) { m = this.get(this.forced); this.forced = null; }
      else if (this.pending) {
        // the second half comes on the very next cap; a prize that cannot step aside goes first
        if (cap.loser || cap.canWait) { m = this.get(this.pending); if (!m) this.pending = null; }
      } else if (cap.loser && this.debt <= 0) {
        const hot = this.list.filter((x) => x.kind === 'reactive' && !this.used.has(x.id) && this.passes(x.when, f));
        if (hot.length) { const top = Math.max(...hot.map((x) => x.priority || 0)); m = this._draw(hot.filter((x) => (x.priority || 0) === top)); }
        else if (this.rand() < this.cfg.writerChance) m = this._writer(f);
      }
    }
    for (const k in this.news) if (--this.news[k] <= 0) delete this.news[k];
    if (m) return this._take(m);
    this.debt = Math.max(0, this.debt - 1);
    return null;
  },
};
