// Parked features: config/features.json has one on/off switch per feature that is set aside for now (the Display
// Vault, cash and the grocery flyer, the toys, most of the stamps). A parked feature's code, config and art stay where
// they are, and so does what a player has of it in their save; every place that shows it or does it asks
// features.on(key) first. A switch turned back on brings it all back.
// Debug > Parked features overrides a switch in this browser only (localStorage), and reloads the page.
const KEY = 'pda.features';
export const FEATURES = {
  vault: 'The Display Vault',
  cash: 'Cash and the grocery flyer',
  toys: 'Toys: pet, stress ball, fortune ball, antacids',
  stamps: 'All the stamps (off: only the core 12)',
  sticker: 'The STICKER (on the fridge)',
};

export const features = {
  file: {},       // what config/features.json says
  over: {},       // this browser's own (debug)

  async load() {
    try { this.over = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { this.over = {}; }
    try {
      const r = await fetch(`config/features.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      this.file = await r.json();
    } catch (e) {
      console.warn('Could not load config/features.json: every feature is on.', e);
      this.file = {};
    }
  },
  // on('vault'); on('!vault') = it is parked. A key the file does not name is on.
  on(k) {
    if (!k) return true;
    if (k[0] === '!') return !this.on(k.slice(1));
    const v = k in this.over ? this.over[k] : this.file[k];
    return v !== false;
  },
  // anything with a "feature" field (a catalogue item, a cap, a cap writer line, a stamp): is it out?
  parked(x) { return !!x?.feature && !this.on(x.feature); },
  // debug: this browser only, then the page reloads
  set(k, v) {
    if (v === (this.file[k] !== false)) delete this.over[k]; else this.over[k] = !!v;
    try { localStorage.setItem(KEY, JSON.stringify(this.over)); } catch { /* private mode */ }
  },
  clear() { this.over = {}; try { localStorage.removeItem(KEY); } catch { /* */ } },
  get overridden() { return Object.keys(this.over).length > 0; },
};
