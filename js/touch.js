// Fingers. What the game needs to know about a touch screen, and the few things only a touch screen needs:
// which kind of pointer is in use right now, a tip on a long press (a finger cannot hover), and a buzz.
//
//   touch.on      the pointer in use is a finger. It follows the last press, so a laptop with a touch screen can use both.
//   touch.phone   a small touch screen: it gets the smaller room picture and the lighter music (decided once, at the start).
//   touch.buzz()  a short vibration, where the phone has one (Android; an iPhone's browser has none).
//
// In the address: ?touch plays as a finger with a mouse (to try it on a computer), ?phone also loads the phone's files,
// ?desktop starts as a mouse whatever the device says.
const q = new URLSearchParams(location.search);
const mm = (s) => !!globalThis.matchMedia?.(s).matches;
const root = document.documentElement;
const HOLD_MS = 420;        // a press this long without moving is a long press
const MOVE_PX = 12;         // ...and this much movement means it was a drag
const KEY_HINT = /\s*\((?:[A-Z0-9]|Esc|H|left arrow|right arrow)\)/g;   // "(M)", "(Esc)": no use on a phone

export const touch = {
  can: mm('(any-pointer: coarse)') || navigator.maxTouchPoints > 0,
  forced: q.has('touch') || q.has('phone'),
  on: false,
  phone: false,
  minHit: 44,               // the smallest thing a finger is asked to hit, in CSS pixels
  buzzOn: true,             // the player's own switch (Settings)
  canBuzz: typeof navigator.vibrate === 'function',
  onChange: null,           // called when the pointer in use changes between finger and mouse
  HOLD_MS, MOVE_PX,

  // what a mouse "click" is called here
  get tap() { return this.on ? 'tap' : 'click'; },
  get Tap() { return this.on ? 'Tap' : 'Click'; },

  // the pointer that made this event: a finger or not
  note(e) {
    if (this.forced || !e?.pointerType) return;
    const on = e.pointerType === 'touch';
    if (on !== this.on) { this.on = on; root.classList.toggle('touch', on); this.onChange?.(on); }
  },

  // A short vibration. ms: a length, or a pattern [on, off, on...]. Quietly nothing where there is no motor.
  buzz(ms) {
    if (!this.on || !this.buzzOn || !this.canBuzz) return;
    try { navigator.vibrate(ms); } catch { /* not allowed here */ }
  },

  // ---------- the tip on a long press ----------
  // Anything on the page with a title (or a data-tip) shows it when a finger rests on it, and that press does
  // nothing else. Things drawn in the scene (toys, the boom box) do their own, in js/main.js, and call tip() and hideTip().
  _tipEl: null, _press: null, _swallow: 0, _hideT: 0,
  tip(text, x, y) {
    let el = this._tipEl;
    if (!el) { el = this._tipEl = document.createElement('div'); el.id = 'tip'; document.body.appendChild(el); }
    const lines = String(text || '').replace(KEY_HINT, '').replace(/\bclick\b/g, 'tap').replace(/\bClick\b/g, 'Tap').replace(/\bCLICK\b/g, 'TAP').split('\n').map((s) => s.trim()).filter(Boolean);
    if (!lines.length) { this.hideTip(); return; }
    el.innerHTML = '';
    lines.forEach((s, i) => { const d = document.createElement(i ? 'span' : 'b'); d.textContent = s; el.appendChild(d); });
    el.classList.add('on');
    clearTimeout(this._hideT);
    // above the finger, kept on the screen
    const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    const left = Math.max(6, Math.min(W - r.width - 6, x - r.width / 2));
    let top = y - r.height - 34;
    if (top < 6) top = Math.min(H - r.height - 6, y + 40);
    el.style.left = `${left}px`; el.style.top = `${top}px`;
  },
  hideTip(after = 0) {
    clearTimeout(this._hideT);
    const go = () => this._tipEl?.classList.remove('on');
    if (after > 0) this._hideT = setTimeout(go, after); else go();
  },

  init() {
    this.on = this.forced || (!q.has('desktop') && this.can && !mm('(any-pointer: fine)'));
    this.phone = q.has('phone') || (this.on && !q.has('touch') && Math.min(screen.width, screen.height) <= 540);
    root.classList.toggle('touch', this.on);
    const cancel = () => { const p = this._press; if (p) { clearTimeout(p.timer); this._press = null; } return p; };
    document.addEventListener('pointerdown', (e) => {
      this.note(e);
      this.hideTip();
      cancel();
      if (!this.on) return;
      const el = e.target.closest?.('[data-tip], [title]');
      if (!el) return;
      const text = el.dataset.tip || el.getAttribute('title');
      if (!text) return;
      const p = this._press = { el, x: e.clientX, y: e.clientY, fired: false, timer: 0 };
      p.timer = setTimeout(() => { p.fired = true; this.tip(text, p.x, p.y); this.buzz(8); }, HOLD_MS);
    }, true);
    document.addEventListener('pointermove', (e) => {
      const p = this._press;
      if (p && !p.fired && Math.hypot(e.clientX - p.x, e.clientY - p.y) > MOVE_PX) cancel();
    }, true);
    const up = () => { const p = cancel(); if (p?.fired) { this._swallow = performance.now(); this.hideTip(1600); } };
    document.addEventListener('pointerup', up, true);
    document.addEventListener('pointercancel', up, true);
    // the click that ends a long press is not a click
    document.addEventListener('click', (e) => { if (performance.now() - this._swallow < 500) { this._swallow = 0; e.stopPropagation(); e.preventDefault(); } }, true);
    // a long press must not bring up the browser's own menu, and two fingers must not zoom the page
    document.addEventListener('contextmenu', (e) => { if (this.on) e.preventDefault(); });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('dblclick', (e) => { if (this.on) e.preventDefault(); });
    return this;
  },
  // did a long press on this element just show its tip? (for things that act on the press, not on a click)
  heldTip() { return performance.now() - this._swallow < 500; },
};
touch.init();
