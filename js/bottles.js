// Bottle types: loaded from config/bottles.json. Each six-pack is dealt from them, and the type in your hand
// changes the numbers (caffeine, fullness, bladder, drink time, deposit, prize odds, the clean pop window).
const DEFAULTS = {
  name: 'BOTTLE', short: '', hint: '', tint: '#d4121e', labelColor: '#b5121b', flatLabel: '',
  size: 1, caffeine: 1, fullness: 1, bladder: 1, drinkTime: 1, deposit: 1, prizeTable: 'main', luck: 1,
  weight: 0, firstPack: 1, firstBottle: -1, popWindow: 1, heartJump: 0, sloppyLosesPrize: false, rule: '',
  tool: 'opener',     // what you open it with: 'opener' (lever it) or 'hand' (twist it off: js/main.js, the hand)
  foamTint: '',       // the colour of its foam ('' = the usual cherry pink)
  machine: false,     // true = a machine writes some of its caps (DIOKO-KOLA: hallucinated wins, its own caps, it picks itself for you; js/main.js)
  labelFocus: 0.5,    // which part of the front label faces you (0 = its left edge, 1 = its right edge)
  labelLift: 0,       // lifts dark label art so it reads (0 = as painted)
  promoSticker: true, // false = no round LOOK UNDER CAP sticker (the art has its own)
};
const FALLBACK = {
  standard: 'cola',
  pack: { minSpecial: 1, introduce: true },
  types: [{ id: 'cola', name: 'COLA-ISH', short: 'COLA-ISH', weight: 100 }],
};

function tidy(data) {
  const types = (Array.isArray(data.types) ? data.types : []).filter((t) => t && t.id);
  if (!types.length) throw new Error('no types');
  for (const t of types) {
    for (const [k, v] of Object.entries(DEFAULTS)) if (t[k] === undefined || t[k] === null) t[k] = v;
    if (!t.short) t.short = String(t.name).slice(0, 9);
  }
  data.types = types;
  data.pack = { minSpecial: 1, introduce: true, ...(data.pack || {}) };
  if (!types.some((t) => t.id === data.standard)) data.standard = types[0].id;
  return data;
}

export const bottles = {
  data: tidy(structuredClone(FALLBACK)),
  dirty: false,     // a slider changed something that has not been saved

  async load() {
    try {
      const r = await fetch(`config/bottles.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      this.data = tidy(await r.json());
      this.dirty = false;
      const std = this.standard;
      for (const t of this.types) if (t !== std && t.weight > std.weight) console.warn(`Bottle type "${t.id}" turns up more often than the standard bottle (weight ${t.weight} against ${std.weight}).`);
      return true;
    } catch (e) {
      console.warn('Could not load config/bottles.json, every bottle is the standard one.', e);
      this.data = tidy(structuredClone(FALLBACK));
      return false;
    }
  },

  get types() { return this.data.types; },
  get standard() { return this.get(this.data.standard) || this.data.types[0]; },
  get(id) { return this.data.types.find((t) => t.id === id) || null; },

  // has this type unlocked? By bottles opened ever (firstBottle), or, for a type without one, by pack number (firstPack)
  unlocked(t, packNo, opened = 0) { return t.firstBottle >= 0 ? opened >= t.firstBottle : t.firstPack <= packNo; },
  // when it unlocks, to put them in order (in bottles: a pack-numbered type counts as that pack's first bottle)
  unlockAt(t, packSize = 6) { return t.firstBottle >= 0 ? t.firstBottle : (t.firstPack - 1) * packSize; },
  // Deal one pack: `size` type ids. packNo counts every pack ever finished, plus one; opened = bottles opened ever.
  // seen = { id: true } for the types the player has opened before (they stay in, whatever the numbers say).
  // all = every type is unlocked (debug). Returns { ids, fresh }: fresh is the type this pack introduces, if any.
  deal(packNo, size, seen = {}, all = false, opened = 0) {
    const std = this.standard, P = this.data.pack;
    let pool = this.types.filter((t) => all || t === std || seen[t.id] || this.unlocked(t, packNo, opened));
    // at most one type you have never seen per pack: the one that unlocked earliest
    const unseen = pool.filter((t) => t !== std && !seen[t.id] && t.weight > 0).sort((a, b) => this.unlockAt(a, size) - this.unlockAt(b, size));
    const fresh = all ? null : unseen[0] || null;
    if (!all) pool = pool.filter((t) => t === std || seen[t.id] || t === fresh);
    const count = {};
    const room = (t) => (count[t.id] || 0) < (t.maxPerPack > 0 ? t.maxPerPack : Infinity);
    const draw = (from) => {
      const ok = from.filter((t) => t.weight > 0 && room(t));
      let r = Math.random() * ok.reduce((s, t) => s + t.weight, 0);
      for (const t of ok) { r -= t.weight; if (r <= 0) return t; }
      return ok[ok.length - 1] || std;
    };
    const ids = [];
    for (let i = 0; i < size; i++) { const t = draw(pool); ids.push(t.id); count[t.id] = (count[t.id] || 0) + 1; }
    // swap one standard bottle (any bottle, if there is none) for the given type
    const swapIn = (t) => {
      const at = ids.map((id, i) => (id === std.id ? i : -1)).filter((i) => i >= 0);
      const i = at.length ? at[Math.floor(Math.random() * at.length)] : Math.floor(Math.random() * ids.length);
      count[ids[i]]--; ids[i] = t.id; count[t.id] = (count[t.id] || 0) + 1;
    };
    // a newly unlocked type always turns up once in the pack that introduces it
    if (fresh && P.introduce && !ids.includes(fresh.id) && ids.length) swapIn(fresh);
    // every pack is a small decision: some bottles that are not the standard one, once anything else is unlocked
    const specials = pool.filter((t) => t !== std && t.weight > 0);
    for (let guard = 0; guard < 12 && specials.some(room) && ids.filter((id) => id !== std.id).length < Math.min(P.minSpecial || 0, size - 1); guard++) swapIn(draw(specials));
    return { ids, fresh: fresh && ids.includes(fresh.id) ? fresh : null };
  },

  // write the types back to config/bottles.json (or, on the hosted version, keep them for download)
  async save() {
    const json = JSON.stringify(this.data, null, 2);
    try {
      const r = await fetch('api/save-bottles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: json });
      if (r.ok) { this.dirty = false; return 'Saved to config/bottles.json'; }
    } catch { /* hosted: no server to save to */ }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = 'bottles.json';
    a.click();
    this.dirty = false;
    return 'Downloaded bottles.json (put it in game/config/)';
  },
};
