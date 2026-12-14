// Achievements, shown in the game as proof of purchase stamps in a collector's booklet.
// The list is config/achievements.json (how to write a condition is explained at the top of that file).
// This file only keeps score: the game tells it what happened (emit) and what the running numbers are
// (set / add / max / mark), and it says which stamps that earns. It draws nothing and knows nothing about the game.
import { features } from './features.js';
const KINDS = ['skill', 'discovery', 'failure'];
// Parked stamps (js/features.js): a stamp with a "feature" that is parked is out, and with the "stamps" switch off only
// the stamps marked "core": true are in. Out means out of the booklet, the count and the goals, and not earned or
// counted toward; what the save already holds for it (earned, its count) stays for when it is back.
const active = (a) => !features.parked(a) && (a.core || features.on('stamps'));

// does one fact fit what the condition asks for? a plain value, a list of values, or a range
function fits(want, got) {
  if (Array.isArray(want)) return want.some((w) => fits(w, got));
  if (want && typeof want === 'object') {
    const n = Number(got);
    if ('min' in want && !(n >= want.min)) return false;
    if ('max' in want && !(n <= want.max)) return false;
    if ('above' in want && !(n > want.above)) return false;
    if ('below' in want && !(n < want.below)) return false;
    return true;
  }
  if (typeof want === 'boolean') return !!got === want;
  return got === want || String(got) === String(want);
}
const fitsAll = (when, facts) => !when || Object.entries(when).every(([k, v]) => fits(v, facts[k]));

export function tidy(data) {
  const seen = new Set();
  const list = (Array.isArray(data?.stamps) ? data.stamps : []).filter((a) => {
    if (!a || !a.id || !a.condition || seen.has(a.id)) { if (a?.id) console.warn(`achievements.json: "${a.id}" is listed twice or has no condition, left out.`); return false; }
    seen.add(a.id);
    return true;
  });
  for (const a of list) {
    a.name ||= String(a.id).toUpperCase().replace(/_/g, ' ');
    a.description ||= '';
    if (!KINDS.includes(a.kind)) a.kind = 'discovery';
    a.hidden = !!a.hidden;
    a.reward ||= {};
    a.core = !!a.core;
  }
  return list;
}

export const stamps = {
  KINDS,
  all: [],           // every stamp in the file
  get list() {       // the ones that are in (see active, above)
    const key = `${features.on('stamps')}${features.on('vault')}${features.on('toys')}${features.on('cash')}${this.all.length}`;
    if (this._key !== key) { this._key = key; this._list = this.all.filter(active); }
    return this._list;
  },
  set list(v) { this.all = v; this._key = null; },
  state: { got: {}, n: {}, stat: {}, sets: {} },
  onEarn: () => {},
  dirty: false,      // something changed that the save has not got yet

  async load() {
    try {
      const r = await fetch(`config/achievements.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      this.list = tidy(await r.json());
      return true;
    } catch (e) {
      console.warn('Could not load config/achievements.json: no stamps this time.', e);
      this.list = [];
      return false;
    }
  },

  // state is the part of the save that holds the stamps (made if it is empty); onEarn(stamp) is called for each one earned
  bind(state, onEarn) {
    state.got ??= {}; state.n ??= {}; state.stat ??= {}; state.sets ??= {};
    this.state = state;
    if (onEarn) this.onEarn = onEarn;
  },

  get(id) { return this.list.find((a) => a.id === id) || null; },
  has(id) { return !!this.state.got[id]; },
  get earned() { return this.list.filter((a) => this.has(a.id)).length; },

  // ---- things that happen ----
  emit(event, facts = {}) {
    for (const a of this.list) {
      const c = a.condition;
      if (c.on !== event || this.has(a.id)) continue;
      if (c.skip && (Array.isArray(c.skip) ? c.skip : [c.skip]).some((s) => fitsAll(s, facts))) continue;
      const n = this.state.n;
      if (fitsAll(c.when, facts)) { n[a.id] = (n[a.id] || 0) + 1; this.dirty = true; }
      else if (c.inARow && n[a.id]) { n[a.id] = 0; this.dirty = true; }
      if ((n[a.id] || 0) >= (c.count || 1)) this._earn(a);
    }
  },

  // ---- numbers the game keeps ----
  stat(name) { return this.state.stat[name] || 0; },
  set(name, value) {
    if (!(value >= 0) || this.state.stat[name] === value) return;
    this.state.stat[name] = value; this.dirty = true;
    this.check();
  },
  add(name, by = 1) { this.set(name, this.stat(name) + by); },
  max(name, value) { if (value > this.stat(name)) this.set(name, value); },
  // one more different thing of a kind (a cap message, a broken lamp): the stat is how many different ones so far.
  // `only`, if given, is the list of keys that still exist, so things that were taken out of the game stop counting.
  mark(set, key, stat, only = null) {
    const s = (this.state.sets[set] ??= {});
    if (key != null && !s[key]) { s[key] = 1; this.dirty = true; }
    this.set(stat, only ? Object.keys(s).filter((k) => only.includes(k)).length : Object.keys(s).length);
  },
  // every stamp that waits on a number: is it there yet?
  check() {
    for (const a of this.list) {
      if (!a.condition.stat || this.has(a.id)) continue;
      const need = this.need(a);
      if (need > 0 && this.stat(a.condition.stat) >= need) this._earn(a);
    }
  },

  // ---- progress ----
  need(a) {
    const c = a.condition;
    if (c.stat) return typeof c.min === 'string' ? this.stat(c.min) : Number(c.min) || 1;
    return c.count || 1;
  },
  have(a) {
    const c = a.condition;
    return Math.min(this.need(a), c.stat ? this.stat(c.stat) : this.state.n[a.id] || 0);
  },
  // { have, need, frac, counted }: counted = worth showing as "7 / 10" (a stamp that takes one thing has no count)
  progress(a) {
    if (this.has(a.id)) { const need = this.need(a); return { have: need, need, frac: 1, counted: need > 1 }; }
    const need = this.need(a), have = this.have(a);
    // (a number that does not start at nothing, like a heart rate, counts its progress from where it starts)
    const from = Math.min(Number(a.condition.from) || 0, need - 1);
    return { have, need, frac: need > 0 ? Math.max(0, Math.min(1, (have - from) / (need - from))) : 0, counted: need > 1 };
  },
  // the unearned stamps you are closest to (never the hidden ones); ties go to the order in the file
  goals(n = 3) {
    return this.list
      .filter((a) => !this.has(a.id) && !a.hidden && this.need(a) > 0)
      .map((a, i) => ({ a, i, p: this.progress(a) }))
      .sort((x, y) => y.p.frac - x.p.frac || x.i - y.i)
      .slice(0, n);
  },

  _earn(a, when = Date.now()) {
    if (this.has(a.id)) return false;
    this.state.got[a.id] = when;
    this.dirty = true;
    this.onEarn(a);
    return true;
  },
  // debug: stamp one now, or wipe the lot (the stamps and every count kept for them)
  unlock(id) { const a = this.get(id); return a ? this._earn(a) : false; },
  reset() {
    const s = this.state;
    s.got = {}; s.n = {}; s.stat = {}; s.sets = {};
    this.dirty = true;
  },
};
