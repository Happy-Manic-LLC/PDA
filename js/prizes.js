// Prize table: loaded from config/prizes.json, rolled by weight when a bottle is made.
// (The caps that talk back are the cap writer's: config/capwriter.json, js/capwriter.js. One may take a losing cap's place.)
import { capWriter } from './capwriter.js';
import { features } from './features.js';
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
      await this.loadWriter();
      return true;
    } catch (e) {
      console.warn('Could not load config/prizes.json, using a single PLEASE DRINK AGAIN cap.', e);
      this.table = FALLBACK;
      await this.loadWriter();
      return false;
    }
  },
  // the cap writer's lines (config/capwriter.json): without the file there are simply no caps that talk back
  async loadWriter() {
    try {
      const r = await fetch(`config/capwriter.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      capWriter.load(await r.json(), LIMITS);
      for (const p of capWriter.problems) console.warn(`Cap writer line ${p}`);
    } catch (e) {
      console.warn('Could not load config/capwriter.json: the caps will not talk back.', e);
      capWriter.load({}, LIMITS);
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

  // ctx: { highHeartRate, table, luck, avoid }  table = which caps to draw from, luck = how much more often winners come up,
  // avoid = ids not to print this time (a new player's first bottles: js/main.js). A cap that would be one of those is
  // swapped for another of its own sort, so a prize stays a prize and a loser a loser.
  roll(ctx = {}) {
    let pick = null;
    if (this.queued) { pick = this.get(this.queued); this.queued = null; }
    this.wasQueued = !!pick;
    if (!pick) {
      const ok = (e) => (e.weight || 0) > 0 && (!e.onlyIf || ctx[e.onlyIf]) && !features.parked(e);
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
      if (pick && ctx.avoid?.includes(pick.id)) {
        const others = pool.filter((e) => !!e.win === !!pick.win && !ctx.avoid.includes(e.id));
        if (others.length) {
          let r = Math.random() * others.reduce((s, e) => s + e.weight, 0);
          pick = others.find((e) => (r -= e.weight) <= 0) || others[others.length - 1];
        }
      }
      if (!pick) pick = this.table.entries[0];
    }
    this.last = pick.id;
    if (pick.next) this.queued = pick.next;
    return pick;
  },

  isWin(e) { return !!e.win; },
};
