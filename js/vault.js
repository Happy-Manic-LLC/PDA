// The Display Vault's memory: what you have done with each brand (opened, wins, slips, clean opens in a row, the date
// of the first one, factory errors found), what that makes its slot (locked, bronze, silver, gold), and which display
// you have. The words are in config/vault.json; js/vaultview.js draws the showcase.
//
// What is saved (save.vault):
//   brands: { typeId: { opened, wins, slips, clean, streak, best, first, error } }
//     clean: opens with no slip and no foam-over (10 of them make it silver). streak/best: clean opens of it in a row.
//     first: the date of the first one (YYYY-MM-DD). error: how many of its factory errors you have opened (1 = gold).
//   errors: factory errors opened, all brands.   opens: how many times the vault has been opened.
import { T } from './tuning.js';

const FALLBACK = { brands: {}, tiers: [{ id: 'shoebox', name: 'SHOEBOX', item: '', plaque: ['{brand}', '{note}'], locked: ['???', '{hint}'], error: '{says}' }] };
export const LEVELS = ['locked', 'bronze', 'silver', 'gold'];

// today's date where the player is (YYYY-MM-DD)
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const vault = {
  data: FALLBACK,
  state: { brands: {}, errors: 0, opens: 0 },

  async load() {
    try {
      const r = await fetch(`config/vault.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      this.data = { brands: j.brands || {}, tiers: Array.isArray(j.tiers) && j.tiers.length ? j.tiers : FALLBACK.tiers };
      return true;
    } catch (e) {
      console.warn('Could not load config/vault.json: the vault has no words.', e);
      this.data = FALLBACK;
      return false;
    }
  },

  // state: save.vault (made here if it is missing). A save from before the vault: every brand opened so far is on
  // display already (its count from the cassette tally, which has counted bottles of each brand all along).
  bind(state, { opened = {}, seen = {} } = {}) {
    state.brands ??= {}; state.errors ??= 0; state.opens ??= 0;
    if (!state.seeded) {
      for (const [id, n] of Object.entries(opened)) if (n > 0 && !state.brands[id]) state.brands[id] = { ...this._blank(), opened: n };
      for (const id of Object.keys(seen)) if (seen[id] && !state.brands[id]) state.brands[id] = { ...this._blank(), opened: 1 };
      state.seeded = true;
    }
    this.state = state;
    return state;
  },
  _blank: () => ({ opened: 0, wins: 0, slips: 0, clean: 0, streak: 0, best: 0, first: null, error: 0 }),
  rec(id) { return (this.state.brands[id] ??= this._blank()); },
  brand(id) { return this.data.brands[id] || {}; },
  errorOf(id) { const e = this.data.brands[id]?.error; return e?.kind ? e : null; },

  // a bottle of this brand is put in a six-pack: once in T.vault.errorOdds it is the factory error
  roll(id) {
    const e = this.errorOf(id);
    return e && Math.random() < 1 / Math.max(1, T.vault.errorOdds) ? e : null;
  },

  // ---------- what the game tells it ----------
  opened(id, { clean = true, error = false } = {}) {
    const r = this.rec(id);
    r.opened++;
    r.first ||= today();
    if (clean) { r.clean++; r.streak++; r.best = Math.max(r.best, r.streak); } else r.streak = 0;
    if (error) { r.error++; this.state.errors++; }
    return r;
  },
  slip(id) { this.rec(id).slips++; },
  win(id) { if (id) this.rec(id).wins++; },

  // ---------- what it makes of that ----------
  // 0 locked (never opened), 1 bronze, 2 silver (T.vault.silverClean clean opens), 3 gold (its factory error found)
  level(id) {
    const r = this.state.brands[id];
    if (!r || !(r.opened > 0)) return 0;
    if (r.error > 0) return 3;
    return r.clean >= this.silverAt ? 2 : 1;
  },
  get silverAt() { return Math.max(1, Math.round(T.vault.silverClean)); },
  // the count on the button: a point for each brand on display, one more for each one polished, one more for each
  // factory error found (so ten brands make 30)
  tally(ids) {
    let n = 0;
    for (const id of ids) {
      const r = this.state.brands[id];
      if (!r || !(r.opened > 0)) continue;
      n += 1 + (r.clean >= this.silverAt ? 1 : 0) + (r.error > 0 ? 1 : 0);
    }
    return { n, total: ids.length * 3 };
  },
  count(ids, min) { return ids.filter((id) => this.level(id) >= min).length; },

  // the displays you have: the first is free, the rest are catalogue items (owned = catalogue.owned)
  tierIndex(owned) {
    let k = 0;
    this.data.tiers.forEach((t, i) => { if (!t.item || owned(t.item)) k = i; });
    return k;
  },

  // ---------- the Debug folder ----------
  setLevel(id, level) {
    if (level <= 0) { delete this.state.brands[id]; return; }
    const r = this.rec(id);
    r.opened = Math.max(1, r.opened);
    r.first ||= today();
    r.clean = level >= 2 ? Math.max(this.silverAt, r.clean) : Math.min(r.clean, this.silverAt - 1);
    r.best = Math.max(r.best, Math.min(r.clean, r.opened));
    r.opened = Math.max(r.opened, r.clean);
    if (level >= 3) { if (!r.error) { r.error = 1; this.state.errors++; } } else if (r.error) { this.state.errors = Math.max(0, this.state.errors - r.error); r.error = 0; }
  },
  reset() { this.state.brands = {}; this.state.errors = 0; this.state.opens = 0; this.state.seeded = true; },
};
