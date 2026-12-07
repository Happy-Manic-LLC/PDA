// Cassette singles: the brand songs, collected one cassette at a time and played on demand at the tape deck.
//
// Every full song in assets/audio/radio/songs is a cassette. A song named after a brand (cola-ish.mp3 for COLA-ISH)
// is that brand's cassette, and you earn it by opening enough bottles of the brand (T.tapes.bottles, a slider).
// A rare cap also hands out a random cassette you do not own (config/prizes.json: "award": { "cassette": 1 }).
//
// This file only keeps score, like stamps.js: which cassettes there are, which are owned, and how many bottles of
// each brand have been opened. It draws nothing and plays nothing (the deck is tapedeck.js, the sound is radio.js).
import { T } from './tuning.js';
import { slug } from './radio.js';

const nice = (s) => s.replace(/-/g, ' ').toUpperCase();

export const cassettes = {
  list: [],                          // [{ id, key, name, type (bottle type id, or null), tint, ink, label }]
  state: { own: {}, n: {}, opens: 0 },

  // state is the part of the save that holds the cassettes (made if it is empty)
  bind(state) {
    state.own ??= {}; state.n ??= {}; state.opens ??= 0;
    this.state = state;
    return state;
  },

  // songs: the file names in the songs folder. types: the bottle types (config/bottles.json).
  setup(songs = [], types = []) {
    const order = types.map((t) => slug(t.name));
    this.list = songs.map((file) => {
      const id = file.replace(/\.[a-z0-9]+$/i, '');
      const t = types.find((x) => slug(x.name) === id) || null;
      return { id, key: `songs/${file}`, name: t ? t.name : nice(id), type: t?.id || null, tint: t?.tint || '#c8141c', ink: t?.labelColor || '#16224a', label: t?.flatLabel || '' };
    }).sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99) || a.id.localeCompare(b.id));   // in the order of the bottle types
    return this.list.length;
  },

  get(id) { return this.list.find((c) => c.id === id) || null; },
  has(id) { return !!this.state.own[id]; },
  get total() { return this.list.length; },
  get count() { return this.list.filter((c) => this.has(c.id)).length; },
  get owned() { return this.list.filter((c) => this.has(c.id)); },
  get left() { return this.list.filter((c) => !this.has(c.id)); },
  get need() { return Math.max(1, Math.round(T.tapes.bottles)); },
  // how far along a cassette is: bottles of its brand opened, out of how many it takes
  progress(c) {
    const need = this.need, have = c.type ? Math.min(need, this.state.n[c.type] || 0) : 0;
    return { have: this.has(c.id) ? need : have, need, byBottle: !!c.type };
  },

  // a bottle of this type was opened: returns the cassette that earns, if it does
  opened(typeId) {
    this.state.n[typeId] = (this.state.n[typeId] || 0) + 1;
    return this.due()[0] || null;
  },
  // cassettes whose count is already there but that are not owned yet (the slider was lowered, say): give them now
  due() {
    const out = [];
    for (const c of this.list) {
      if (!c.type || this.has(c.id) || (this.state.n[c.type] || 0) < this.need) continue;
      this.state.own[c.id] = Date.now(); out.push(c);
    }
    return out;
  },
  grant(id) {
    const c = this.get(id);
    if (!c || this.has(id)) return null;
    this.state.own[id] = Date.now();
    return c;
  },
  // one you do not own, picked at random (null when you own them all)
  random() { const l = this.left; return l.length ? l[(Math.random() * l.length) | 0] : null; },
  // the one earned most recently (the one that lies on top of the pile by the boom box)
  get newest() { return this.owned.sort((a, b) => this.state.own[b.id] - this.state.own[a.id])[0] || null; },
  reset() { this.state.own = {}; this.state.n = {}; this.state.opens = 0; },
};
