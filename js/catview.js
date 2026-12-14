import { prizeArtHtml } from './prizeart.js';
import { fitBurst } from './fit.js';
// The prize catalogue as you read it: a full-screen mail-order spread with pages that flip, a red marker for the
// thing you are saving for, and an order form you stamp. It only draws and listens: js/catalogue.js keeps the
// catalogue's memory and js/main.js moves the points. Styles are in index.html (#catalogue).
//
// new CatView(root, hooks)   hooks:
//   model()        -> { ed, points, circled, status(id), left(id), delay, supply(it), grocery }   read fresh every time it draws
//                     supply(it): for a supply (what a weapon uses up) { need: the weapon's name if you do not own it, have: what you have }
//                     grocery: false while cash and the grocery flyer are parked (no GROCERY FLYER tab)
//   onCircle(id)   the player circled (or un-circled) something they cannot afford yet
//   onOrder(id)    the player stamped the order form: take the points and place the order. Returns true if it went through.
//   onPage(n)      the spread it is open at (so it reopens there)
//   onGrand()      the grand prize page is showing (the cap writer has a line for the first time)
//   single()       true on a phone: one page at a time, laid out sideways with bigger print (index.html: #catalogue.single)
//   onClose()
//   sound(name)    'flip', 'circle', 'stamp', 'no'
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const star = (n = 14, inner = 0.72) => {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? inner : 1; pts.push(`${(50 + 50 * r * Math.cos(a)).toFixed(1)}% ${(50 + 50 * r * Math.sin(a)).toFixed(1)}%`); }
  return `polygon(${pts.join(',')})`;
};
const STAR = star(14, 0.74), STAR_BIG = star(18, 0.8);
// a loop of red marker, drawn by hand: it overshoots where it started
const RING = 'M9,31 C5,10 34,3 58,4 C86,5 98,17 95,31 C92,51 62,57 38,56 C13,55 3,45 8,27 C11,15 25,8 41,6';
const FLIP_MS = 520;
const PER_PAGE = 3;

export class CatView {
  constructor(root, hooks = {}) {
    this.hooks = hooks;
    this.words = hooks.words || ((s) => s);        // "click" becomes "tap" when a finger is in use (js/main.js)
    this.isOpen = false; this.spread = 0; this.busy = false; this.formId = null; this.pages = [];
    this.single = false;                           // a phone: this.spread is then the page number, not the spread
    root.insertAdjacentHTML('beforeend', `
      <div id="catalogue">
        <div class="top">
          <div class="pts"><small>YOUR POINTS</small><b>0</b></div>
          <div class="ttl"></div>
          <button class="groc" title="The grocery flyer: what cash buys (G)"><b>GROCERY FLYER</b><small>CASH BUYS SUPPLIES</small></button>
          <button class="close">BACK TO THE DESK ▶</button>
        </div>
        <div class="book">
          <div class="pg left"></div>
          <div class="pg right"></div>
          <div class="leaf"><div class="face front"></div><div class="face back"></div></div>
          <button class="corner l" title="Back a page (left arrow)"></button>
          <button class="corner r" title="Turn the page (right arrow)"></button>
        </div>
        <div class="nav">
          <span class="where"></span>
        </div>
        <div class="form">
          <div class="card">
            <div class="h">OFFICIAL ORDER FORM <small></small></div>
            <table></table>
            <div class="stampbox"><span>STAMP HERE<br>TO ORDER</span><div class="inkd">ORDERED</div></div>
            <div class="weeks">Allow 6 to 8 weeks for delivery.*</div>
            <div class="fine"></div>
            <button class="no">MAYBE LATER</button>
          </div>
        </div>
      </div>`);
    const el = root.querySelector('#catalogue'), q = (s) => el.querySelector(s);
    this.el = { root: el, pts: q('.top .pts b'), ttl: q('.top .ttl'), left: q('.pg.left'), right: q('.pg.right'), leaf: q('.leaf'),
      front: q('.leaf .front'), back: q('.leaf .back'), book: q('.book'), where: q('.nav .where'),
      form: q('.form'), formNo: q('.form .h small'), formRows: q('.form table'), stampbox: q('.form .stampbox'), formFine: q('.form .fine') };
    // it is a page of its own: what you do on it does not reach the desk
    for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'wheel']) el.addEventListener(ev, (e) => e.stopPropagation());
    // the grocery flyer tucked into it (js/grocery.js): it opens over the catalogue
    q('.top .groc').addEventListener('click', (e) => { e.stopPropagation(); e.currentTarget.blur(); this.hooks.onGrocery?.(); });
    el.addEventListener('click', (e) => { e.stopPropagation(); if (performance.now() - (this._swiped || -1e9) < 400) return; this._click(e); });
    el.addEventListener('wheel', (e) => { if (!this.formId && Math.abs(e.deltaY) > 20) this.flip(e.deltaY > 0 ? 1 : -1); });
    // The pages turn by their bottom corners: a slight curl at rest, a bigger one on the page the mouse is over; a click
    // on the curl turns the page (the arrow keys do too). No corner where there is no page to turn to (index.html: .corner).
    const book = this.el.book;
    book.addEventListener('pointermove', (e) => { const r = book.getBoundingClientRect(), left = e.clientX < r.left + r.width / 2; book.classList.toggle('hl', left); book.classList.toggle('hr', !left); });
    book.addEventListener('pointerleave', () => book.classList.remove('hl', 'hr'));
    // with a finger the corners stay curled (index.html) and a swipe across the pages turns them too
    let sw = null;
    book.addEventListener('pointerdown', (e) => { sw = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null; });
    book.addEventListener('pointerup', (e) => {
      const s = sw; sw = null;
      if (!s || s.id !== e.pointerId || this.formId) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      this._swiped = performance.now();          // (the click that follows a swipe is not a tap on whatever was under it)
      this.flip(dx < 0 ? 1 : -1);
    });
    book.addEventListener('pointercancel', () => { sw = null; });
  }

  // ---------- open and shut ----------
  open(spread = null) {
    const m = this.hooks.model();
    if (!this.isOpen) { this.single = !!this.hooks.single?.(); this.el.root.classList.toggle('single', this.single); }
    this._build(m);
    if (spread && typeof spread === 'object') spread = this.single ? spread.page : Math.ceil(spread.page / 2);      // (a page: spreadOf)
    else if (spread != null && this.single) spread = spread <= 0 ? 0 : 2 * spread - 1;      // (it is remembered by spread)
    this.spread = Math.max(0, Math.min(this.max, spread ?? this.spread));
    this._show();
    if (this.isOpen) return;
    this.isOpen = true;
    this.el.root.classList.add('on');
    this._fit();
    this.el.root.classList.remove('pop'); void this.el.root.offsetWidth; this.el.root.classList.add('pop');
    // while it is open the keyboard belongs to it
    this._key = (e) => {
      if (e.key === 'Tab') return;
      e.stopPropagation();
      if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') { e.preventDefault(); if (this.formId) this._closeForm(); else this.close(); }
      else if (this.formId) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._stamp(); } }
      else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); this.flip(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); this.flip(-1); }
    };
    window.addEventListener('keydown', this._key, true);
  }
  close() {
    if (!this.isOpen) return;
    this.isOpen = false; this.formId = null; this.busy = false;
    clearTimeout(this._flipT); clearTimeout(this._formT);
    this.el.root.classList.remove('on', 'pop');
    this.el.form.classList.remove('on', 'done');
    this.el.leaf.className = 'leaf';
    this.el.book.classList.remove('turning', 'hl', 'hr', 'slideF', 'slideB');
    window.removeEventListener('keydown', this._key, true);
    this.hooks.onClose?.();
  }
  // The cap writer: the fine print under one of the things on this spread reads something else for a moment, then is
  // as it was. False if there is no fine print to borrow.
  _finePrint() { return this.isOpen ? [...this.el.root.querySelectorAll('.item .fp')].filter((e) => e.offsetParent && e.textContent.trim() && !e.classList.contains('writer')) : []; }
  get hasFinePrint() { return this._finePrint().length > 0; }
  whisper(text, ms = 2600) {
    const all = this._finePrint();
    if (!all.length) return false;
    const e = all[(Math.random() * all.length) | 0], was = e.textContent;
    e.textContent = text; e.classList.add('writer');
    setTimeout(() => { if (e.isConnected && e.textContent === text) { e.textContent = was; e.classList.remove('writer'); } }, ms);
    return true;
  }
  // something changed underneath (points, an order): draw the open spread again
  refresh() { if (this.isOpen) { this._build(this.hooks.model()); this._show(); } }

  // ---------- the pages ----------
  // page 0 is the cover. Spread s shows page 2s-1 on the left and page 2s on the right.
  _build(m) {
    this.m = m;
    const ed = m.ed, shop = ed.items.filter((it) => !it.grand), grand = ed.items.find((it) => it.grand);
    const pages = [{ kind: 'cover' }];
    if (shop.some((it) => it.page)) {
      // each item names its page: the ones on one page are printed together, three to a page, pages in the order they first come up
      const groups = new Map();
      for (const it of shop) { const t = it.page || 'MORE STUFF'; if (!groups.has(t)) groups.set(t, []); groups.get(t).push(it); }
      for (const [title, list] of groups) for (let i = 0; i < list.length; i += PER_PAGE) pages.push({ kind: 'items', items: list.slice(i, i + PER_PAGE), title });
    } else for (let i = 0; i < shop.length; i += PER_PAGE) pages.push({ kind: 'items', items: shop.slice(i, i + PER_PAGE), title: (ed.pageTitles || [])[pages.length - 1] || 'MORE STUFF' });
    if (pages.length % 2 === 0) pages.push({ kind: 'ad' });               // (so the next one is a left-hand page)
    pages.push({ kind: 'howto', grand });
    if (grand) pages.push({ kind: 'grand', item: grand });
    this.pages = pages;
    this.max = this.single ? pages.length - 1 : Math.ceil((pages.length - 1) / 2);
    this.el.pts.textContent = fmt(m.points);
    this.el.root.querySelector('.top .groc').hidden = m.grocery === false;
    this.el.ttl.innerHTML = `${esc(ed.title || 'PRIZE CATALOGUE')} <small>VOL. ${esc(ed.volume)} · ${esc(ed.season || '')}</small>`;
  }
  _page(i) { return i >= 0 && i < this.pages.length ? this.pages[i] : null; }
  // the spread an item is printed on (to open the catalogue there)
  spreadOf(id, m = this.hooks.model()) {
    this._build(m);
    const i = this.pages.findIndex((p) => p.items?.some((it) => it.id === id) || p.item?.id === id);
    return { page: Math.max(0, i) };
  }
  _set(el, i, side) {
    const p = this._page(i);
    el.className = `${el.classList.contains('face') ? `face ${el.classList.contains('front') ? 'front' : 'back'}` : 'pg'} ${side} ${p ? `k-${p.kind}` : i < 0 ? 'k-slip' : 'k-none'}`;
    el.innerHTML = p ? this._html(p, i) : i < 0 ? this._slip() : '';
  }
  _show() {
    const s = this.spread;
    if (this.single) {
      // a phone: the cover with your account slip beside it, then one page at a time, as wide as the book
      const last = this.pages.length - 1;
      this._set(this.el.left, s === 0 ? -1 : this.pages.length, 'left');
      this._set(this.el.right, s, 'right');
      this.el.book.classList.toggle('one', s > 0);
      this.el.book.classList.toggle('noL', s <= 0); this.el.book.classList.toggle('noR', s >= this.max);
      this.el.where.textContent = s === 0 ? 'THE COVER' : `PAGE ${s} OF ${last}`;
      this.hooks.onPage?.(Math.ceil(s / 2));
      if (this.pages[s]?.kind === 'grand') this.hooks.onGrand?.();
      this._fit();
      return;
    }
    this.el.book.classList.remove('one');
    this._set(this.el.left, 2 * s - 1, 'left');
    this._set(this.el.right, 2 * s, 'right');
    this.el.book.classList.toggle('noL', s <= 0); this.el.book.classList.toggle('noR', s >= this.max);
    const a = 2 * s - 1, b = Math.min(2 * s, this.pages.length - 1), last = this.pages.length - 1;
    this.el.where.textContent = s === 0 ? 'THE COVER' : a === b ? `PAGE ${a} OF ${last}` : `PAGES ${a}–${b} OF ${last}`;
    this.hooks.onPage?.(s);
    if ([a, b].some((i) => this.pages[i]?.kind === 'grand')) this.hooks.onGrand?.();
    this._fit();
  }
  // the words in every price star and the cover's starburst are fitted to the star's solid middle (js/fit.js)
  _fit() {
    if (!this.isOpen) return;
    for (const s of this.el.book.querySelectorAll('.price, .gprice, .cv .burst')) fitBurst(s, s.firstElementChild, s.classList.contains('price') ? 0.74 : 0.8, 0.06);
  }
  flip(dir) {
    const to = this.spread + dir;
    if (this.busy || this.formId || to < 0 || to > this.max) return;
    this.busy = true;
    this.hooks.sound?.('flip');
    if (this.single) {
      // no leaf to turn: the next page slides in from the side it comes from
      const b = this.el.book;
      this.spread = to; this._show();
      b.classList.remove('slideF', 'slideB'); void b.offsetWidth; b.classList.add(dir > 0 ? 'slideF' : 'slideB');
      this._flipT = setTimeout(() => { this.busy = false; }, 240);
      return;
    }
    const { left, right, leaf, front, back } = this.el, s = this.spread;
    if (dir > 0) {
      // the right-hand page lifts and turns over to the left: its back is the next left-hand page
      this._set(front, 2 * s, 'right'); this._set(back, 2 * to - 1, 'left');
      leaf.className = 'leaf fwd';
      this._set(right, 2 * to, 'right');
    } else {
      this._set(front, 2 * s - 1, 'left'); this._set(back, 2 * to, 'right');
      leaf.className = 'leaf bwd';
      this._set(left, 2 * to - 1, 'left');
    }
    this.el.book.classList.add('turning');
    this._fit();
    void leaf.offsetWidth; leaf.classList.add('go');
    this._flipT = setTimeout(() => { this.spread = to; this._show(); leaf.className = 'leaf'; this.el.book.classList.remove('turning'); this.busy = false; }, FLIP_MS);
  }

  // ---------- what is printed on a page ----------
  _html(p, i) {
    const ed = this.m.ed;
    const foot = `<div class="foot"><span>${i % 2 ? `PAGE ${i}` : esc(`VOL. ${ed.volume} · ${ed.season || ''}`)}</span><span>${i % 2 ? 'ORDER TODAY! OPERATORS ARE NOT STANDING BY.' : `PAGE ${i}`}</span></div>`;
    if (p.kind === 'cover') {
      const icons = ed.items.filter((it) => !it.grand).slice(0, 6).map((it, k) => `<i style="--k:${k}">${this._pic(it)}</i>`).join('');
      return `<div class="cv">
          <div class="vol"><b>VOL. ${esc(ed.volume)}</b><span>${esc(ed.season || '')}</span></div>
          <div class="kick">${esc(ed.kicker || '')}</div>
          <div class="title">${esc(ed.title || 'PRIZE CATALOGUE')}</div>
          <div class="tag">${esc(ed.tagline || '')}</div>
          <div class="shelf">${icons}</div>
          <div class="burst" style="clip-path:${STAR_BIG}"><div>${esc(ed.burst || '')}</div></div>
          <div class="openme">OPEN ME ▶</div>
          <div class="fine">${esc(ed.fine || '')}</div>
        </div>`;
    }
    if (p.kind === 'items') {
      const fill = p.items.length < PER_PAGE ? '<div class="filler"><b>THIS SPACE<br>FOR RENT</b><span>Reach literally one reader.</span></div>'.repeat(PER_PAGE - p.items.length) : '';
      return `<div class="band">${esc(p.title)}</div><div class="items">${p.items.map((it) => this._item(it)).join('')}${fill}</div>${foot}`;
    }
    if (p.kind === 'ad') {
      return `<div class="band">A WORD FROM OUR SPONSOR</div><div class="adpage"><b>PLEASE<br>DRINK<br>AGAIN</b><span>You didn't win. Keep going.</span></div>${foot}`;
    }
    if (p.kind === 'howto') {
      const d = Math.max(0, Math.round(this.m.delay));
      return `<div class="band">HOW TO ORDER</div>
        <ol class="steps">
          <li><b>DRINK.</b> Every cap you read pays points.</li>
          <li><b>CIRCLE IT.</b> Click a prize you can't afford yet to circle it in red marker. The grand prize panel on your desk then counts you toward it.</li>
          <li><b>STAMP IT.</b> Got the points? Click the prize and stamp the order form. The points come off at once.</li>
          <li><b>WAIT.</b> Allow 6 to 8 weeks for delivery.* Your parcel lands on the desk. Click it to open it.</li>
        </ol>
        <div class="small">*Weeks may be shorter than they appear: about ${d} bottle${d === 1 ? '' : 's'}. No refunds, no exchanges, no eye contact.</div>
        ${p.grand ? '<div class="teaser"><span>AND ON THE LAST PAGE...</span><b>THE GRAND PRIZE ▶</b></div>' : ''}${foot}`;
    }
    if (p.kind === 'grand') {
      const it = p.item, m = this.m, st = m.status(it.id), can = !st && m.points >= it.price, circ = m.circled === it.id;
      const frac = Math.min(1, m.points / it.price), togo = Math.max(0, it.price - m.points);
      const act = st === 'owned' ? 'It is yours. Somehow.' : st ? 'On its way. Clear the driveway.' : can ? '▶ ORDER IT' : circ ? `Circled. Only ${fmt(togo)} points to go.` : this.words('Click to circle it. Dream big.');
      return `<div class="gp item ${st ? `st-${st}` : ''} ${can ? 'can' : ''} ${circ ? 'circled' : ''}" data-id="${esc(it.id)}" data-tip="${esc(`${it.name}\n${it.does || ''}\n${fmt(it.price)} points. ${act}`)}">
          <div class="gk">THE GRAND PRIZE</div>
          <div class="gpic">${this._hero(it)}</div>
          <div class="gname">${esc(it.name)}</div>
          <div class="gprice" style="clip-path:${STAR_BIG}"><div><b>${fmt(it.price)}</b><small>POINTS</small></div></div>
          <div class="does">${this.words(esc(it.does || ''))}</div>
          <div class="gbar"><i style="width:${Math.max(0.6, frac * 100).toFixed(2)}%"></i></div>
          <div class="gtxt">YOU HAVE ${fmt(m.points)}. ${togo ? `ONLY ${fmt(togo)} TO GO.` : 'THAT IS ENOUGH!'}</div>
          <div class="act">${act}</div>
          <div class="fp">${esc(it.finePrint || '')}</div>
          ${this._ring(circ)}${this._mark(st)}
        </div>${foot}`;
    }
    return '';
  }
  _pic(it) { return prizeArtHtml(it, esc); }
  // the grand prize, the hero of its page: its picture in front of a big starburst, floating, with a gleam that runs
  // across it now and then (the gleam is masked to the picture's own shape, so it only lights the jet)
  _hero(it) {
    if (!it.picture) return this._pic(it);
    const src = `assets/img/${esc(it.picture)}`;
    return `<div class="hero" style="--pic:url('${src}')"><i class="hburst"></i><div class="fly"><img src="${src}" alt="" draggable="false"><b class="gleam"></b></div></div>`;
  }      // its picture, its drawing (js/prizeart.js) or, for the big stuff, an emoji
  // what sort of prize it is, as a small tag under the name
  _kind(it) {
    const e = it.effect || {}, t = e.type;
    if (t === 'supply') return '<i class="kind k-supply">AMMO · STRAIGHT TO YOUR BACKPACK</i>';
    const say = t === 'toy' ? this.words('TOY · CLICK IT ON YOUR DESK') : t === 'passive' ? 'ALWAYS ON' : t === 'target' ? 'NEW TARGET IN SHOOTING ROUNDS' : t === 'decoration' ? 'DECORATION'
      : t === 'consumable' ? `${e.uses} USE${e.uses === 1 ? '' : 'S'}` : '';
    return say ? `<i class="kind k-${esc(t)}">${say}</i>` : '';
  }
  _ring(on) { return on ? `<svg class="ring${this._fresh ? ' draw' : ''}" viewBox="0 0 100 60" preserveAspectRatio="none"><path d="${RING}" pathLength="1"/></svg>` : ''; }
  _mark(st) { return st === 'owned' ? '<div class="mark own">YOURS</div>' : st === 'post' ? '<div class="mark post">IN THE POST</div>' : st === 'parcel' ? '<div class="mark post">ON YOUR DESK</div>' : ''; }
  _item(it) {
    if (it.effect?.type === 'supply') return this._supply(it);
    const m = this.m, st = m.status(it.id), can = !st && m.points >= it.price, circ = !st && m.circled === it.id;
    const left = st === 'post' ? m.left(it.id) : 0;
    const uses = st === 'owned' ? m.uses?.(it.id) || 0 : 0;
    const act = st === 'owned' ? (it.effect?.uses ? `${uses} left. Order more when ${it.effect.uses === 1 ? 'it is' : 'they are'} gone.` : it.effect?.type === 'weapon' ? 'Yours. It is in your backpack.' : it.place ? 'Yours. It is in the room.' : 'On your prize board.')
      : st === 'post' ? (left > 0 ? `In the post: about ${left} more bottle${left === 1 ? '' : 's'}.` : 'In the post: any moment now.')
      : st === 'parcel' ? 'It has arrived! Open the parcel on your desk.'
      : can ? '▶ ORDER IT'
      : circ ? `Circled. ${fmt(it.price - m.points)} points to go.`
      : this.words(`Click to circle it. ${fmt(it.price - m.points)} points to go.`);
    return `<div class="item ${st ? `st-${st}` : ''} ${can ? 'can' : ''} ${circ ? 'circled' : ''}" data-id="${esc(it.id)}" data-tip="${esc(`${it.name}\n${[it.does, it.finePrint].filter(Boolean).join(' ')}\n${fmt(it.price)} points. ${act}`)}">
        <div class="pic">${this._pic(it)}</div>
        <div class="tx"><b class="nm">${esc(it.name)}</b>${this._kind(it)}<span class="does">${this.words(esc(it.does || ''))}</span><span class="fp">${esc(it.finePrint || '')}</span><span class="act">${act}</span></div>
        <div class="price${it.price >= 100000 ? ' long' : ''}" style="clip-path:${STAR}"><div><b>${fmt(it.price)}</b><small>POINTS</small></div></div>
        ${this._ring(circ)}${this._mark(st)}
      </div>`;
  }
  // a supply: what a weapon uses up. Never owned, never circled: ordered as often as you like, once you own its weapon
  _supply(it) {
    const m = this.m, s = m.supply?.(it) || {}, can = !s.need && m.points >= it.price;
    const act = s.need ? `For the ${s.need}. Order that first.` : can ? `▶ ORDER IT${s.have ? ` · you have ${s.have}` : ''}` : `${fmt(it.price - m.points)} points to go${s.have ? ` · you have ${s.have}` : ''}.`;
    return `<div class="item supply ${can ? 'can' : ''} ${s.need ? 'locked' : ''}" data-id="${esc(it.id)}" data-tip="${esc(`${it.name}\n${[it.does, it.finePrint].filter(Boolean).join(' ')}\n${fmt(it.price)} points. ${act}`)}">
        <div class="pic">${this._pic(it)}</div>
        <div class="tx"><b class="nm">${esc(it.name)}</b>${this._kind(it)}<span class="does">${this.words(esc(it.does || ''))}</span><span class="fp">${esc(it.finePrint || '')}</span><span class="act">${act}</span></div>
        <div class="price" style="clip-path:${STAR}"><div><b>${fmt(it.price)}</b><small>POINTS</small></div></div>
      </div>`;
  }
  // beside the closed catalogue: where your account stands
  _slip() {
    const m = this.m, ed = m.ed;
    const post = ed.items.filter((it) => m.status(it.id) === 'post' || m.status(it.id) === 'parcel');
    const own = ed.items.filter((it) => m.status(it.id) === 'owned').length, kept = ed.items.filter((it) => it.effect?.type !== 'supply').length;
    const circ = m.circled ? ed.items.find((it) => it.id === m.circled) : null;
    const can = ed.items.filter((it) => !m.status(it.id) && m.points >= it.price && !m.supply?.(it)?.need).length;
    const rows = [
      ['POINTS TO SPEND', fmt(m.points)],
      ['PRIZES OWNED', `${own} OF ${kept}`],
      ['IN THE POST', post.length ? post.map((it) => { const n = m.left(it.id); return `${esc(it.name)} <small>${m.status(it.id) === 'parcel' ? 'on your desk' : n > 0 ? `${n} bottle${n === 1 ? '' : 's'}` : 'any moment'}</small>`; }).join('<br>') : 'NOTHING'],
      ['SAVING FOR', circ ? `${esc(circ.name)} <small>${fmt(Math.max(0, circ.price - m.points))} to go</small>` : 'NOTHING CIRCLED'],
    ];
    return `<div class="slip"><div class="sh">YOUR ACCOUNT</div><table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
      <div class="sn">${can ? `You can afford ${can} thing${can === 1 ? '' : 's'} in here right now.` : 'Circle something inside and start saving.'}</div></div>`;
  }

  // ---------- clicks ----------
  _click(e) {
    const t = e.target, root = this.el.root;
    if (t === root) { if (this.formId) this._closeForm(); else this.close(); return; }
    if (t.closest('.close')) { this.close(); return; }
    if (this.formId) {
      if (t.closest('.no') || t === this.el.form) this._closeForm();
      else if (t.closest('.stampbox')) this._stamp();
      return;
    }
    const corner = t.closest('.corner');
    if (corner) { corner.blur(); this.flip(corner.classList.contains('l') ? -1 : 1); return; }
    if (this.busy) return;
    const item = t.closest('.item[data-id]');
    if (item) { this._pick(item.dataset.id); return; }
    const pg = t.closest('.pg');
    if (pg?.classList.contains('k-cover') || t.closest('.teaser')) { this.flip(1); return; }
    if (pg?.classList.contains('k-slip')) { this.flip(1); return; }
  }
  _pick(id) {
    const m = this.hooks.model(), it = m.ed.items.find((x) => x.id === id);
    if (!it) return;
    if (m.status(id)) { this.hooks.sound?.('no'); return; }
    if (it.effect?.type === 'supply') {           // (nothing to circle: it is cheap, and it is ordered again and again)
      if (!m.supply?.(it)?.need && m.points >= it.price) this._openForm(it, m); else this.hooks.sound?.('no');
      return;
    }
    if (m.points >= it.price) { this._openForm(it, m); return; }
    this.hooks.onCircle?.(id);
    this.hooks.sound?.('circle');
    this._fresh = true; this.refresh(); this._fresh = false;      // the ring is drawn on, this once
  }

  // ---------- the order form ----------
  _openForm(it, m) {
    this.formId = it.id;
    const d = Math.max(0, Math.round(m.delay));
    this.el.formNo.textContent = `NO. ${String(100000 + Math.floor(Math.random() * 899999))}`;
    this.el.formRows.innerHTML = [['ITEM', esc(it.name)], ['PRICE', `${fmt(it.price)} PTS`], ['YOU HAVE', `${fmt(m.points)} PTS`], ['YOU WILL HAVE LEFT', `${fmt(m.points - it.price)} PTS`]]
      .map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
    const now = it.effect?.type === 'supply';
    this.el.formFine.textContent = now ? '*Straight to your backpack. No weeks at all. No refunds.' : `*Weeks may be shorter than they appear: about ${d} bottle${d === 1 ? '' : 's'}. No refunds.`;
    this.el.form.querySelector('.weeks').textContent = now ? 'In your backpack at once.*' : 'Allow 6 to 8 weeks for delivery.*';
    this.el.form.classList.remove('done'); this.el.form.classList.add('on');
  }
  _stamp() {
    if (!this.formId || this.el.form.classList.contains('done')) return;
    if (!this.hooks.onOrder?.(this.formId)) { this.hooks.sound?.('no'); this._closeForm(); return; }
    this.hooks.sound?.('stamp');
    this.el.form.classList.add('done');
    this.refresh();
    this._formT = setTimeout(() => this._closeForm(), 1500);
  }
  _closeForm() {
    clearTimeout(this._formT);
    this.formId = null;
    this.el.form.classList.remove('on', 'done');
    this.refresh();
  }
}
