// The music player: click the boom box (or press T) and it opens over the desk. It shows the cassette singles you own,
// a locked slot for each one you do not (with the brand and how far along you are), what is playing, a RADIO button
// that goes back to the station, a POWER button that switches the boom box off (and on again), and the headphones option. It is drawn in CSS (index.html: #deck). It only draws and
// listens for clicks: main.js tells it what there is (hooks.model) and does the playing (hooks.onPlay, hooks.onRadio,
// hooks.onPhones, hooks.onPower). Which cassettes exist is kept by cassettes.js.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

// one cassette, drawn in CSS (index.html: .cas). c = { name, tint, ink, label }. Used by the deck, the toast and the pile.
export function casHtml(c, cls = '') {
  const art = c.label ? ` style="background-image:url('${esc(c.label)}')"` : '';
  return `<div class="cas ${cls}" style="--tint:${esc(c.tint || '#c8141c')};--ink:${esc(c.ink || '#16224a')}">`
    + `<div class="lb"${art}></div><b class="nm">${esc(c.name)}</b><div class="wn"><i></i><i></i></div><span class="sd">THE SINGLE</span></div>`;
}

export class TapeDeck {
  constructor(root, hooks = {}) {
    this.hooks = hooks;
    this.isOpen = false;
    const el = document.createElement('div');
    el.id = 'deck';
    el.innerHTML = `
      <div class="unit">
        <div class="head">
          <span class="brand">PDA<small>FM</small></span>
          <span class="ttl">TAPE DECK</span>
          <span class="stripes"><i></i><i></i><i></i></span>
          <button class="pwr" title="Switch the boom box off, or on again (P)"><i></i><b>POWER</b></button>
          <button class="close" title="Shut the music player (Esc)">EJECT <small class="keyOnly">(Esc)</small></button>
        </div>
        <div class="face">
          <div class="spk"></div>
          <div class="door"><div class="in"></div></div>
          <div class="side">
            <div class="lcd"><span class="l1"></span><span class="l2"></span><span class="l3"></span></div>
            <div class="btns">
              <button class="radio" title="Back to the radio (R)"><b>RADIO</b><small>back to the station <span class="keyOnly">(R)</span></small></button>
              <button class="phones" hidden><img src="assets/img/ui/headphones.webp" alt="" draggable="false"><b>HEADPHONES</b><small></small></button>
            </div>
          </div>
          <div class="spk"></div>
        </div>
        <div class="rackHead"><b>CASSETTE SINGLES</b><span class="ct"></span></div>
        <div class="rack"></div>
        <div class="fine"></div>
      </div>`;
    root.appendChild(el);
    const q = (s) => el.querySelector(s);
    this.el = { root: el, door: q('.door .in'), l1: q('.lcd .l1'), l2: q('.lcd .l2'), l3: q('.lcd .l3'), radio: q('.radio'), rack: q('.rack'), ct: q('.rackHead .ct'), fine: q('.fine'), unit: q('.unit'), phones: q('.phones'), phB: q('.phones b'), phS: q('.phones small'), pwr: q('.pwr') };
    this.words = hooks.words || ((s) => s);        // key names are left out when a finger is in use (js/main.js)
    // it is a thing of its own: what you do on it does not reach the desk
    for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'wheel']) el.addEventListener(ev, (e) => e.stopPropagation());
    el.addEventListener('click', (e) => { e.stopPropagation(); this._click(e); });
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this._sig = ''; this._draw();
    const r = this.el.root;
    r.classList.add('on'); r.classList.remove('pop'); void r.offsetWidth; r.classList.add('pop');
    this._timer = setInterval(() => this._draw(), 250);
    // while it is open the keyboard belongs to it
    this._key = (e) => {
      if (e.key === 'Tab') return;
      e.stopPropagation();
      if (e.repeat) return;
      if (e.key === 'Escape' || e.key === 't' || e.key === 'T') { e.preventDefault(); this.close(); }
      else if (e.key === 'r' || e.key === 'R') this.hooks.onRadio?.();
      else if (e.key === 'p' || e.key === 'P') { this.hooks.onPower?.(); this._draw(); }
      else if (e.key === 'h' || e.key === 'H') this._phones();
      else if (/^[1-9]$/.test(e.key)) { const t = this._m?.tapes[Number(e.key) - 1]; if (t) this._pick(t); }
    };
    window.addEventListener('keydown', this._key, true);
  }
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    clearInterval(this._timer);
    this.el.root.classList.remove('on', 'pop');
    window.removeEventListener('keydown', this._key, true);
    this.hooks.onClose?.();
  }
  refresh() { if (this.isOpen) { this._sig = ''; this._draw(); } }

  _pick(t) {
    if (t.own) { this.hooks.onPlay?.(t.id); this._draw(); return; }
    // a locked one: it only rattles
    const s = this.el.rack.querySelector(`[data-id="${CSS.escape(t.id)}"]`);
    if (s) { s.classList.remove('no'); void s.offsetWidth; s.classList.add('no'); }
    this.hooks.onLocked?.(t.id);
  }
  // the headphones option: on or off if you own them; a rattle if you do not
  _phones() {
    const ph = this._m?.phones;
    if (!ph) return;
    if (!ph.own) { const b = this.el.phones; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
    this.hooks.onPhones?.();
    this._draw();
  }
  _click(e) {
    const t = e.target;
    if (t === this.el.root || t.closest('.close')) { this.close(); return; }
    if (t.closest('.pwr')) { this.hooks.onPower?.(); this._draw(); return; }
    if (t.closest('.radio')) { this.hooks.onRadio?.(); this._draw(); return; }
    if (t.closest('.phones')) { this._phones(); return; }
    const s = t.closest('.slot');
    if (s) { const tp = this._m?.tapes.find((x) => x.id === s.dataset.id); if (tp) this._pick(tp); }
  }

  // m = { tapes: [{ id, name, tint, ink, label, own, have, need, byBottle }], now: null | { id, name, t, dur, loading }, need,
  //       phones: null | { own, on, price, status }, power: false when the boom box is switched off }
  _draw() {
    const m = (this._m = this.hooks.model()), now = m.now, e = this.el, on = m.power !== false;
    const own = m.tapes.filter((t) => t.own).length;
    // the slots are only rebuilt when something about them changes (not four times a second)
    const sig = JSON.stringify([m.tapes.map((t) => [t.id, t.own, t.have, t.need]), now?.id || '', on]);
    if (sig !== this._sig) {
      this._sig = sig;
      e.rack.innerHTML = m.tapes.map((t, i) => {
        const playing = now?.id === t.id;
        const foot = t.own
          ? `<span class="st">${playing ? (on ? '♪ PLAYING' : 'IN THE DECK') : '▶ PLAY'}</span>`
          : t.byBottle
            ? `<span class="pg"><i style="width:${Math.round(100 * t.have / t.need)}%"></i></span><span class="st">${t.have} / ${t.need} BOTTLES</span>`
            : '<span class="st">UNDER A LUCKY CAP</span>';
        return `<button class="slot ${t.own ? 'own' : 'locked'} ${playing ? 'playing' : ''}" data-id="${esc(t.id)}" title="${esc(t.own ? `Play ${t.name} (${i + 1})` : t.byBottle ? `Open ${t.need} bottles of ${t.name} to get its single` : 'A rare cap gives you this one')}">`
          + `${casHtml(t, t.own ? '' : 'locked')}${foot}</button>`;
      }).join('') || '<div class="none">No songs here yet. Run node tools/import-radio.mjs.</div>';
      e.ct.textContent = `${own} OF ${m.tapes.length}`;
      e.door.innerHTML = now ? casHtml(now, on ? 'spin' : '') : `<div class="dial"><i></i><b>${on ? 'ON AIR' : 'OFF'}</b><span>${on ? 'the radio' : 'not a sound'}</span></div>`;
      e.fine.textContent = own >= m.tapes.length && own > 0
        ? 'Every single there is. The neighbours have been informed.'
        : `Open ${m.need} bottles of a brand and its single turns up by the boom box. A very lucky cap has one too.`;
    }
    // the headphones option
    const ph = m.phones;
    e.phones.hidden = !ph;
    if (ph) {
      const cls = `phones ${ph.own ? 'own' : 'locked'} ${ph.on ? 'on' : ''} ${e.phones.classList.contains('no') ? 'no' : ''}`;
      if (e.phones.className !== cls) e.phones.className = cls;
      const b = ph.own ? (ph.on ? 'HEADPHONES ON' : 'HEADPHONES OFF') : 'HEADPHONES';
      const s = ph.own ? this.words(ph.on ? 'loud and clear · take off (H)' : 'the little speaker · put on (H)')
        : ph.status === 'parcel' ? 'in the parcel on your desk' : ph.status === 'post' ? 'in the post' : `in the catalogue · ${Number(ph.price).toLocaleString('en-US')} pts`;
      if (e.phB.textContent !== b) e.phB.textContent = b;
      if (e.phS.textContent !== s) e.phS.textContent = s;
      e.phones.title = ph.own ? 'Headphones: the radio and your cassettes come in clear (H)' : 'Order the stereo headphones from the prize catalogue';
    }
    e.root.classList.toggle('tape', !!now);
    e.root.classList.toggle('off', !on);
    e.pwr.title = this.words(on ? 'Switch the boom box off (P)' : 'Switch the boom box back on (P)');
    e.l1.textContent = !on ? 'POWER OFF' : (now ? (now.loading ? 'LOADING TAPE' : '▶ PLAY  SIDE A') : 'TUNER  FM') + (ph?.on ? '   ♫ PHONES' : '');
    e.l2.textContent = !on ? 'THE BOOM BOX IS OFF' : now ? now.name : 'PDA-FM, THE RADIO';
    e.l3.textContent = !on ? 'PRESS POWER FOR MUSIC' : now ? (now.loading || !now.dur ? '-:-- / -:--' : `${mmss(now.t)} / ${mmss(now.dur)}`) : own ? 'PICK A CASSETTE BELOW' : 'NO CASSETTES YET';
    e.radio.disabled = !now || !on;
  }
}
