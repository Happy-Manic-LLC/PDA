// The grocery flyer: what cash buys. Points buy things you keep (the catalogue); cash buys things you use up. For now
// it is one aisle: the supplies the BACKYARD ARSENAL runs on (js/arsenal.js): RUBBER BANDS for the RAPID CAPPER,
// DUCT TAPE for the SODA GRENADE, MINT-O for the MINT-O GEYSER. Prices are T.arms.priceBands, priceTape, priceMint
// (cents). It is a sheet of newsprint tucked into the catalogue (its tab at the top of the catalogue), and it opens by
// itself from the backpack when you tap a weapon that has run out.
// Nothing here knows the rules: hooks (js/main.js) say how much cash there is, take it, and hand the supplies over.
import { T } from './tuning.js';

const money = (c) => (c < 100 ? `${c}¢` : `$${(c / 100).toFixed(2)}`);
const ITEMS = [
  { id: 'bands', name: 'RUBBER BANDS', for: 'capper', what: () => `One pack runs the RAPID CAPPER for ${Math.round(T.arms.bandRounds)} shooting rounds.`, price: () => T.arms.priceBands,
    tag: 'SNAPPY!', fine: 'Assorted colors. Assorted stretch. Do not aim at siblings.' },
  { id: 'tape', name: 'DUCT TAPE', for: 'grenade', what: () => 'One roll tapes up one SODA GRENADE.', price: () => T.arms.priceTape,
    tag: 'HOLDS ANYTHING*', fine: '*Anything means a bottle cap on a shaken bottle, for about a second.' },
  { id: 'mint', name: 'MINT-O', for: 'geyser', what: () => 'A roll of 3. One MINT-O and one full bottle make one MINT-O GEYSER.', price: () => T.arms.priceMint,
    tag: 'FRESHNESS THAT FIGHTS BACK', fine: 'Not for use in soda. (It is for use in soda.)' },
];
const NEEDS = { capper: 'RAPID CAPPER', grenade: 'SODA GRENADE KIT', geyser: 'MINT-O GEYSER' };

export class Grocery {
  constructor(root, hooks) {
    this.h = hooks; this.isOpen = false;
    root.insertAdjacentHTML('beforeend', `
      <div id="grocery">
        <div class="sheet">
          <div class="mast"><b>THRIFT-E-MART</b><span>WEEKLY SPECIALS · CASH ONLY · NO CHECKS · NO POINTS</span></div>
          <div class="bar"><span class="aisle">AISLE 7: BACKYARD SUPPLIES</span><span class="cash">YOUR CASH <b>$0.00</b></span></div>
          <div class="items"></div>
          <div class="fine">Prices good while supplies last. Supplies last until used. Limit none per customer. Thrift-E-Mart is not responsible for what you do in your room.</div>
          <button class="back">BACK ▶</button>
        </div>
      </div>`);
    // the flyer on the desk, tucked in by the catalogue: tap it to open the sheet. A SALE burst says when something a
    // weapon of yours runs on has run out.
    root.insertAdjacentHTML('beforeend', `
      <div id="grocDesk"><div class="in" role="button" aria-label="Grocery flyer">
        <b>THRIFT-E-MART</b><i>WEEKLY SPECIALS</i>
        <p><span></span><span></span><span></span></p>
        <u>CASH<br>ONLY</u>
      </div><div class="sale"></div></div>`);
    const desk = (this.deskEl = root.querySelector('#grocDesk'));
    for (const ev of ['pointerdown', 'pointerup', 'pointermove']) desk.addEventListener(ev, (e) => e.stopPropagation());
    desk.addEventListener('click', (e) => { e.stopPropagation(); this.h.onDesk?.(); });
    const el = (this.el = root.querySelector('#grocery'));
    for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'wheel']) el.addEventListener(ev, (e) => e.stopPropagation());
    el.addEventListener('pointerdown', (e) => { if (e.target === el) this.close(); });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('.back')) { this.close(); return; }
      const b = e.target.closest('button[data-buy]');
      if (b) { b.blur(); this.buy(b.dataset.buy); }
    });
    this._key = (e) => { if (!this.isOpen) return; e.stopPropagation(); if (e.key === 'Escape' || e.key === 'g' || e.key === 'G') { e.preventDefault(); this.close(); } };
  }
  // o: { on, u, v (where, as fractions of the view), size, out: ['bands', 'tape', 'mint'] (what has run out) }
  desk(o) {
    const d = this.deskEl;
    d.classList.toggle('on', !!o.on);
    if (!o.on) return;
    d.style.left = `${o.u * 100}%`; d.style.top = `${o.v * 100}%`; d.style.setProperty('--size', o.size || 1);
    const out = o.out || [], txt = out.length === 1 ? { bands: 'BANDS', tape: 'TAPE', mint: 'MINT-O' }[out[0]] : 'SUPPLIES';
    d.classList.toggle('out', out.length > 0);
    const s = d.querySelector('.sale'), want = out.length ? `OUT OF<br>${txt}` : '';
    if (s.innerHTML !== want) s.innerHTML = want;
  }
  open(focus = '') {
    this.focus = focus;
    this.draw();
    if (this.isOpen) return;
    this.isOpen = true;
    this.el.classList.add('on');
    this.el.classList.remove('pop'); void this.el.offsetWidth; this.el.classList.add('pop');
    window.addEventListener('keydown', this._key, true);
    this.h.sound?.('open');
  }
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.el.classList.remove('on', 'pop');
    window.removeEventListener('keydown', this._key, true);
    this.h.onClose?.();
  }
  draw() {
    const cash = this.h.cash(), have = this.h.have();
    this.el.querySelector('.cash b').textContent = money(cash);
    this.el.querySelector('.items').innerHTML = ITEMS.map((it) => {
      const p = Math.max(0, Math.round(it.price())), ownIt = this.h.owns(it.for), afford = cash >= p;
      const n = have[it.id] || 0;
      const haveTxt = it.id === 'bands' ? `${n} round${n === 1 ? '' : 's'} left` : it.id === 'tape' ? `${n} roll${n === 1 ? '' : 's'}` : `${n} MINT-O`;
      const why = !ownIt ? `for the ${NEEDS[it.for]} (prize catalogue)` : !afford ? `you need ${money(p - cash)} more` : '';
      return `<div class="it ${it.id} ${this.focus === it.id ? 'focus' : ''}">
        <div class="pic ${it.id}">${it.id === 'mint' ? '<img src="assets/img/prizes/mint-o.webp" alt="" draggable="false">' : '<i></i><i></i><i></i>'}</div>
        <div class="tag">${it.tag}</div>
        <div class="nm">${it.name}</div>
        <div class="what">${it.what()}</div>
        <div class="price"><b>${money(p)}</b></div>
        <div class="have">YOU HAVE: ${haveTxt}</div>
        <button data-buy="${it.id}" ${ownIt && afford ? '' : 'disabled'}>${ownIt && afford ? 'BUY' : 'NOT YET'}</button>
        <div class="why">${why}</div>
        <div class="fp">${it.fine}</div>
      </div>`;
    }).join('');
  }
  buy(id) {
    const it = ITEMS.find((x) => x.id === id);
    if (!it) return;
    const p = Math.max(0, Math.round(it.price()));
    if (!this.h.owns(it.for) || this.h.cash() < p) { this.h.sound?.('no'); return; }
    this.h.pay(p, id);
    this.h.sound?.('buy');
    this.focus = id;
    this.draw();
    const card = this.el.querySelector(`.it.${id}`);
    card?.classList.add('bought'); setTimeout(() => card?.classList.remove('bought'), 600);
  }
}
