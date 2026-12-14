// The prize catalogue: what points buy (config/catalogue.json). This file is the catalogue's memory and its rules:
// which edition the player reads, what they own, what is in the post, what they have circled. No drawing here
// (js/catview.js draws it) and no game state (js/main.js tells it how many points and bottles there are).
//
// What is saved (save.cat):
//   owned:   { itemId: how many }      kept by item id, so it carries over from one edition to the next
//   orders:  [{ id, at, due }]         ordered and paid for; `due` is the bottle count at which the parcel turns up
//   circled: itemId or null            the thing the player is saving for (the grand prize panel shows it)
//   page:    the spread the catalogue was last open at
//   bottles: bottles opened so far (what `due` is counted in)
// A parked feature's items (`feature` in config/catalogue.json, js/features.js) are left out of the edition the player
// reads, and one they own does nothing and shows nowhere: owned() says 0. What the save holds of it is not touched.
// Supplies (effect type 'supply': what a BACKYARD ARSENAL weapon uses up) are never owned: they can always be ordered
// (once you own the weapon they are for), and main.js hands them straight over, with no parcel.
import { features } from './features.js';
const FALLBACK = { editions: [{ id: 'vol-1', volume: 1, season: '', title: 'PRIZE CATALOGUE', arrives: {}, items: [] }] };

export const catalogue = {
  data: FALLBACK,
  state: { owned: {}, orders: [], circled: null, page: 0, bottles: 0 },

  async load() {
    try {
      const r = await fetch(`config/catalogue.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      if (!Array.isArray(j.editions) || !j.editions.length) throw new Error('no editions');
      this.data = j;
      this.validate();
      await this.loadPictures();
      return true;
    } catch (e) {
      console.warn('Could not load config/catalogue.json: the catalogue is empty.', e);
      this.data = FALLBACK;
      return false;
    }
  },
  // Pictures: assets/img/prizes/prizes.json lists the prizes that have one (tools/import-prizes.html writes it from the
  // project's prizes folder). A prize listed there shows its picture in the catalogue and in the room; the rest keep
  // their emoji (or the `picture` set by hand in config/catalogue.json).
  async loadPictures() {
    let pics = {};
    try { const r = await fetch(`assets/img/prizes/prizes.json?v=${Date.now()}`, { cache: 'no-store' }); if (r.ok) pics = await r.json(); } catch { /* none yet */ }
    this.pictures = pics;
    for (const ed of this.data.editions) for (const it of ed.items) { const p = pics[it.id]; if (p?.file) it.picture = `prizes/${p.file}`; }
  },
  validate() {
    const seen = new Map();
    for (const ed of this.data.editions) {
      ed.items ||= []; ed.arrives ||= {};
      if (!ed.id) console.warn('Catalogue: an edition has no id');
      for (const it of ed.items) {
        if (!it.id) { console.warn(`Catalogue ${ed.id}: an item has no id`); continue; }
        if (seen.has(it.id) && seen.get(it.id) !== ed.id) console.warn(`Catalogue: item id "${it.id}" is in ${seen.get(it.id)} and ${ed.id} (an id must mean one thing: owned prizes are kept by id)`);
        else if (seen.has(it.id)) console.warn(`Catalogue ${ed.id}: item id "${it.id}" is listed twice`);
        seen.set(it.id, ed.id);
        if (!(it.price > 0)) console.warn(`Catalogue ${ed.id}: "${it.id}" needs a price`);
        it.effect ||= { type: 'keepsake' };
      }
      if (ed.items.filter((it) => it.grand).length > 1) console.warn(`Catalogue ${ed.id}: more than one grand prize`);
    }
  },

  // the saved part: main.js hands over save.cat (made here if it is missing)
  bind(state) {
    state.owned ||= {}; state.orders ||= []; state.circled ??= null; state.page ??= 0; state.bottles ??= 0; state.opens ??= 0; state.uses ||= {};
    this.state = state;
    return state;
  },

  // ---------- editions ----------
  // has this edition turned up? ctx = { earned (points earned in total), bottles (opened in total), now (a Date) }
  arrived(ed, ctx = {}) {
    const a = ed.arrives || {}, now = ctx.now || new Date();
    if (a.points != null && !((ctx.earned || 0) >= a.points)) return false;
    if (a.bottles != null && !((ctx.bottles || 0) >= a.bottles)) return false;
    if (a.from && !(now >= new Date(a.from))) return false;
    if (a.to && !(now <= new Date(`${a.to}T23:59:59`))) return false;
    return true;
  },
  // the one the player reads: the newest that has arrived (the first, if somehow none has), without parked items
  edition(ctx = {}) {
    const eds = this.data.editions;
    let ed = eds[0];
    for (let i = eds.length - 1; i >= 0; i--) if (this.arrived(eds[i], ctx)) { ed = eds[i]; break; }
    // (pageIf: { "!sticker": "A PAGE" } prints it on that page while the switch says so: it fills a parked item's gap)
    const pageOf = (it) => { for (const [k, p] of Object.entries(it.pageIf || {})) if (features.on(k)) return p; return it.page; };
    const items = ed.items.filter((it) => !features.parked(it)).map((it) => (pageOf(it) === it.page ? it : { ...it, page: pageOf(it) }));
    if (items.every((it, i) => it === ed.items[i]) && items.length === ed.items.length) return ed;
    const key = items.map((it) => `${it.id}:${it.page}`).join(' ');
    if (ed._shown?.key !== key) ed._shown = { key, ed: { ...ed, items } };      // (the same object while nothing changes)
    return ed._shown.ed;
  },
  parked(it) { return features.parked(typeof it === 'string' ? this.item(it) : it); },
  item(id) {
    for (const ed of this.data.editions) { const it = ed.items.find((x) => x.id === id); if (it) return it; }
    return null;
  },
  grand(ctx) { return this.edition(ctx).items.find((it) => it.grand) || null; },

  // ---------- one item ----------
  // (a consumable is only yours while it has uses left: after that it can be ordered again)
  owned(id) {
    const it = this.item(id);
    if (features.parked(it) || it?.effect?.type === 'supply') return 0;
    return it?.effect?.uses ? (this.state.uses[id] > 0 ? 1 : 0) : this.state.owned[id] || 0;
  },
  // a supply needs its weapon: the weapon's item (effect.kind = the supply's needs), or null if you do not own it
  needs(it) { return it?.effect?.needs ? this.withEffect(it.effect.needs) : true; },
  isSupply(it) { return it?.effect?.type === 'supply'; },
  uses(id) { return this.state.uses[id] || 0; },
  // one use of a consumable: how many are left afterwards
  use(id) { const n = Math.max(0, (this.state.uses[id] || 0) - 1); this.state.uses[id] = n; return n; },
  // the thing you own that does this (effect.kind), or null. Whichever edition it came from.
  withEffect(kind) {
    for (const ed of this.data.editions) for (const it of ed.items) if (it.effect?.kind === kind && this.owned(it.id)) return it;
    return null;
  },
  // everything you own that still exists in some edition
  ownedItems() {
    const out = [], seen = new Set();
    for (const ed of this.data.editions) for (const it of ed.items) if (!seen.has(it.id) && this.owned(it.id)) { seen.add(it.id); out.push(it); }
    return out;
  },
  everyItem() { const m = new Map(); for (const ed of this.data.editions) for (const it of ed.items) if (!m.has(it.id)) m.set(it.id, it); return [...m.values()]; },
  // handed over without an order (the parcel is opened, or a debug button)
  grant(id) {
    const it = this.item(id);
    if (!it) return null;
    this.state.owned[id] = (this.state.owned[id] || 0) + 1;
    if (it.effect?.uses) this.state.uses[id] = (this.state.uses[id] || 0) + it.effect.uses;
    return it;
  },
  order(id) { return this.state.orders.find((o) => o.id === id) || null; },
  // 'owned', 'post' (ordered, on its way), 'parcel' (on the desk, not opened yet) or '' (still in the shop)
  status(id) {
    if (this.owned(id)) return 'owned';
    const o = this.order(id);
    return o ? (o.landed ? 'parcel' : 'post') : '';
  },
  canBuy(it, points) { return !!it && !this.status(it.id) && !!this.needs(it) && points >= it.price; },
  // what the player could order right now, from the edition they are reading
  affordable(points, ctx) { return this.edition(ctx).items.filter((it) => this.canBuy(it, points)); },

  // ---------- what the player does ----------
  // circle one thing to save for (the same one again rubs the circle out)
  circle(id) {
    this.state.circled = this.state.circled === id ? null : id;
    return this.state.circled;
  },
  circledItem() {
    const it = this.state.circled ? this.item(this.state.circled) : null;
    if (it && this.status(it.id)) { this.state.circled = null; return null; }      // bought since: nothing to save for
    return it;
  },
  // paid for (main.js takes the points): it turns up `delay` bottles from now
  place(id, delay = 3) {
    const o = { id, at: this.state.bottles, due: this.state.bottles + Math.max(0, Math.round(delay)) };
    this.state.orders.push(o);
    if (this.state.circled === id) this.state.circled = null;
    return o;
  },
  bottlesLeft(o) { return Math.max(0, o.due - this.state.bottles); },
  // the next order whose time has come and that is not on the desk yet
  // (an order for a parked prize waits in the save, neither landing nor on the desk, until it is back)
  nextDue() { return this.state.orders.find((o) => !o.landed && this.state.bottles >= o.due && !this.parked(o.id)) || null; },
  landed() { return this.state.orders.find((o) => o.landed && !this.parked(o.id)) || null; },
  // the parcel is opened: the thing is the player's
  unwrap(id) {
    const i = this.state.orders.findIndex((o) => o.id === id);
    if (i >= 0) this.state.orders.splice(i, 1);
    return this.grant(id);
  },
  reset() { const s = this.state; s.owned = {}; s.orders = []; s.circled = null; s.page = 0; s.opens = 0; s.uses = {}; delete s.pet; delete s.phonesOff; },
};
