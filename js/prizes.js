// Prize table: loaded from config/prizes.json, rolled by weight when a bottle is made.
// (The caps that talk back, "messages" in the same file, are js/capwriter.js: one may take a losing cap's place.)
import { capWriter } from './capwriter.js';
const FALLBACK = {
  grandPrize: { name: 'FIGHTER JET', points: 7000000 },
  entries: [{ id: 'please-drink-again', lines: ['PLEASE', 'DRINK', 'AGAIN'], size: 'big', weight: 1 }],
};
export const LIMITS = { big: { lines: 3, chars: 9 }, small: { lines: 4, chars: 13 } };

export const prizes = {
  table: FALLBACK,
  last: null,       // id of the last cap rolled
  queued: null,     // id forced for the next cap (a "next" chain, or the debug picker)
  wasQueued: false, // the last cap rolled was one of those

  async load() {
    try {
      const r = await fetch(`config/prizes.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const t = await r.json();
      if (!Array.isArray(t.entries) || !t.entries.length) throw new Error('no entries');
      this.table = { ...t, grandPrize: t.grandPrize || FALLBACK.grandPrize, entries: t.entries };
      this.validate();
      capWriter.load(this.table, LIMITS);
      return true;
    } catch (e) {
      console.warn('Could not load config/prizes.json, using a single PLEASE DRINK AGAIN cap.', e);
      this.table = FALLBACK;
      capWriter.load(this.table, LIMITS);
      return false;
    }
  },

  validate() {
    for (const e of this.table.entries) {
      const lim = LIMITS[e.size] || LIMITS.big;
      if (!LIMITS[e.size]) console.warn(`Prize "${e.id}": size should be big or small`);
      if (e.lines.length > lim.lines) console.warn(`Prize "${e.id}": ${e.lines.length} lines, ${e.size} fits ${lim.lines}`);
      for (const l of e.lines) {
        const len = l.replace(/\{count\}/g, '99').replace(/\{nth\}/g, '99TH').replace(/\{time\}/g, '12:00AM').length;
        if (len > lim.chars) console.warn(`Prize "${e.id}": "${l}" is ${len} characters, ${e.size} fits about ${lim.chars} (it will print smaller)`);
      }
      if (e.next && !this.get(e.next)) console.warn(`Prize "${e.id}": next "${e.next}" not found`);
    }
  },

  get(id) { return this.table.entries.find((e) => e.id === id) || null; },
  get grand() { return this.table.grandPrize; },

  // the caps a bottle type draws from: "main" is every cap with no table of its own
  inTable(e, table = 'main') { return (e.table || 'main') === (table || 'main'); },

  // ctx: { highHeartRate, table, luck }  table = which caps to draw from, luck = how much more often winners come up
  roll(ctx = {}) {
    let pick = null;
    if (this.queued) { pick = this.get(this.queued); this.queued = null; }
    this.wasQueued = !!pick;
    if (!pick) {
      const ok = (e) => (e.weight || 0) > 0 && (!e.onlyIf || ctx[e.onlyIf]);
      let pool = this.table.entries.filter((e) => ok(e) && this.inTable(e, ctx.table));
      if (!pool.length) pool = this.table.entries.filter((e) => ok(e) && this.inTable(e));   // a table with no caps: use the main one
      const luck = Math.max(0, ctx.luck ?? 1);
      const w = (e) => e.weight * (e.win ? luck : 1);
      const draw = () => {
        let r = Math.random() * pool.reduce((s, e) => s + w(e), 0);
        for (const e of pool) { r -= w(e); if (r <= 0) return e; }
        return pool[pool.length - 1];
      };
      pick = draw();
      // the same joke twice in a row is flat: one reroll (the common loser may repeat)
      if (pick && pick.id === this.last && pool.length > 1 && pick.weight < 200) pick = draw();
      if (!pick) pick = this.table.entries[0];
    }
    this.last = pick.id;
    if (pick.next) this.queued = pick.next;
    return pick;
  },

  isWin(e) { return !!e.win; },
};
