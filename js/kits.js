// Label kits: the art that goes ON a bottle. One kit per bottle type: a portrait front label, a small neck label and
// a round cap top, cut by tools/import-kits.html from the pictures in the project's labels/kits folder into
// assets/img/kits (listed in kits.json). A type with no kit keeps its plain band.
// The sticker is the round LOOK UNDER CAP badge; it goes over the top right corner of the front label on every bottle.
import { sliceKit, squareUp, drawDemoKit } from './kitslice.js';

const DIR = 'assets/img/kits/';
const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
const size = (p) => ({ w: p.naturalWidth || p.width, h: p.naturalHeight || p.height });
let serial = 0;
const kitOf = (front, neck, cap) => ({ key: `k${++serial}`, front, neck, cap, frontAspect: size(front).w / size(front).h, neckAspect: size(neck).w / size(neck).h });

export const kits = {
  real: {},          // type id -> { key, front, neck, cap, frontAspect, neckAspect } (pictures)
  made: null,        // the made-up kits, while the debug switch is on
  sticker: null,     // picture, or null
  version: 0,        // goes up whenever the set of kits changes

  async load() {
    this.real = {}; this.sticker = null;
    try {
      const r = await fetch(`${DIR}kits.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const m = await r.json(), v = `?v=${Date.now()}`;
      if (m.sticker?.file) this.sticker = await load(DIR + m.sticker.file + v);
      await Promise.all(Object.entries(m.kits || {}).map(async ([id, k]) => {
        const [front, neck, cap] = await Promise.all(['front', 'neck', 'cap'].map((p) => (k[p]?.file ? load(DIR + k[p].file + v) : null)));
        if (front && neck && cap) this.real[id] = kitOf(front, neck, cap);
        else console.warn(`Label kit "${id}" is missing a piece, so that bottle keeps its plain band.`);
      }));
    } catch { /* no kits yet: plain bands, no sticker */ }
    this.version++;
    return Object.keys(this.real).length;
  },

  get(id) { return (this.made && this.made[id]) || this.real[id] || null; },

  // Debug: dress every type that has no kit in a made-up one (drawn from its name and colours), to try the layout.
  demo(on, types = []) {
    if (!on) this.made = null;
    else {
      this.made = {};
      for (const t of types) {
        if (this.real[t.id]) continue;
        const p = sliceKit(drawDemoKit(t));
        this.made[t.id] = kitOf(p.front, p.neck, squareUp(p.cap, 512));
      }
    }
    this.version++;
  },
};
