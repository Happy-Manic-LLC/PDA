import { PROFILE, FILL_HEIGHT } from './bottle.js';

// HUD: 90s soda-promo stickers in the corners, rebuilt in HTML/CSS with live numbers.
// Cash + deposit ticks (top left), grand prize points (top right), six-pack (bottom right),
// starburst callout for wins and fine print (top center).

const JET_SVG = `<svg viewBox="0 0 120 36" class="jetsvg" aria-hidden="true"><path d="M119 21 C111 19.8 104 18.9 97 18 C93 13.8 86 11.4 78 11.4 C72 11.5 67.5 13 64 15.2 L42 16 L34 16 L21 2 L14 2 L15 15.8 L7 16.6 L3 17.6 L3 22.6 L7 23.6 L30 24.6 L54 25.2 C62 27.6 75 27.8 82 25 L97 23.2 C106 22.6 113 22 119 21 Z M78 24.6 L36 34.6 L25 35 L29.5 30.8 L46 25 Z M27 23.8 L12 30.2 L6 30.4 L8.5 27.2 L16 24 Z"/><path class="canopy" d="M95.6 17.9 C91.8 14.2 85.4 12.2 78.4 12.2 C72.8 12.3 69 13.4 66 15.2 Z"/></svg>`;
// Pack icons are drawn from the real bottle's profile, so they match the bottle in your hand.
const ICON_W = 6.8, ICON_H = 24.3, CX = ICON_W / 2, TOPY = 24.1;
const OUTER = PROFILE.filter(([r, y], i) => i < PROFILE.length - 1 || r > 1.1);   // skip the inner lip
const radiusAtY = (y) => {
  for (let i = 0; i < OUTER.length - 1; i++) {
    const [ra, ya] = OUTER[i], [rb, yb] = OUTER[i + 1];
    if (ya <= y && yb >= y) return ra + (rb - ra) * ((y - ya) / ((yb - ya) || 1));
  }
  return 0;
};
const P = (x, y) => `${(CX + x).toFixed(2)} ${(TOPY - y).toFixed(2)}`;
function sidePath(pts) {   // mirror a list of [r, y] (bottom to top) into a closed outline
  const right = pts.map(([r, y]) => P(r, y));
  const left = pts.slice().reverse().map(([r, y]) => P(-r, y));
  return `M${right.join(' L')} L${left.join(' L')} Z`;
}
const GLASS_D = sidePath(OUTER);
const LIQUID_D = (() => {
  const pts = [[0.01, 0.45]];
  for (let y = 0.45; y <= FILL_HEIGHT; y += 0.35) pts.push([Math.max(0.1, radiusAtY(y) - 0.32), y]);
  pts.push([Math.max(0.1, radiusAtY(FILL_HEIGHT) - 0.32), FILL_HEIGHT]);
  return sidePath(pts);
})();
const LABEL_Y0 = 8.6 - 2.3, LABEL_Y1 = 8.6 + 2.3;   // the cream label band, as on the 3D bottle
const band = (y0, y1, cls) => `<rect class="${cls}" x="${(CX - 3.24).toFixed(2)}" y="${(TOPY - y1).toFixed(2)}" width="6.48" height="${(y1 - y0).toFixed(2)}"/>`;
const BOTTLE_SVG = (cls) => `<svg viewBox="0 0 ${ICON_W} ${ICON_H}" class="bt ${cls}" aria-hidden="true">
  <path class="glass" d="${GLASS_D}"/>
  <path class="liquid" d="${LIQUID_D}"/>
  ${band(LABEL_Y0, LABEL_Y1, 'band')}${band(LABEL_Y0 + 0.35, LABEL_Y0 + 0.85, 'stripe')}${band(LABEL_Y1 - 0.85, LABEL_Y1 - 0.35, 'stripe')}
  <path class="shine" d="M${P(-2.2, 1.6)} L${P(-2.2, 12.5)}"/>
  <path class="outline" d="${GLASS_D}"/>
</svg>`;

const fmtMoney = (cents) => `$${(cents / 100).toFixed(2)}`;
const fmtInt = (n) => Math.round(n).toLocaleString('en-US');

// Ragged sticker edge: a jittered polygon around the box.
function torn(el, jag = 1.6, per = 9) {
  const pts = [];
  const j = () => (Math.random() * jag).toFixed(2);
  for (let i = 0; i <= per; i++) pts.push(`${(i / per * 100).toFixed(1)}% ${j()}%`);
  for (let i = 1; i <= per; i++) pts.push(`${100 - j()}% ${(i / per * 100).toFixed(1)}%`);
  for (let i = per - 1; i >= 0; i--) pts.push(`${(i / per * 100).toFixed(1)}% ${100 - j()}%`);
  for (let i = per - 1; i >= 1; i--) pts.push(`${j()}% ${(i / per * 100).toFixed(1)}%`);
  el.style.clipPath = `polygon(${pts.join(',')})`;
}

function starPolygon(n = 14, inner = 0.72) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = (i % 2 ? inner : 1) * (0.94 + Math.random() * 0.06);
    pts.push(`${(50 + Math.cos(a) * 50 * r).toFixed(1)}% ${(50 + Math.sin(a) * 50 * r).toFixed(1)}%`);
  }
  return `polygon(${pts.join(',')})`;
}

function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

export class Hud {
  constructor(root) {
    this.root = root;
    root.insertAdjacentHTML('beforeend', `
      <div id="cashWrap">
        <div id="cash" class="sticker">
          <div class="paper"></div>
          <div class="hole"></div>
          <div class="lbl">CASH</div>
          <div class="val">$0.00</div>
        </div>
        <div id="ticks"></div>
        <div id="stats"></div>
      </div>
      <div id="jet" class="sticker">
        <div class="paper"></div>
        <div class="tape"></div>
        <div class="lbl">GRAND PRIZE</div>${JET_SVG}
        <div class="val">0</div>
        <div class="sub">OF 7,000,000 PTS</div>
        <div class="bar"><i></i></div>
      </div>
      <div id="pack" class="sticker">
        <div class="paper"></div>
        <div class="slots"></div>
        <div class="rule"></div>
        <div class="val">6 / 6</div>
      </div>
      <div id="callout">
        <div class="burstRow">
          <div class="burst"><div class="burstIn"></div></div>
          <div class="box"><div class="paper"></div><div class="t1"></div><div class="t2"></div></div>
        </div>
        <div class="fine"></div>
      </div>`);
    const q = (s) => root.querySelector(s);
    this.el = {
      cash: q('#cash'), cashVal: q('#cash .val'), ticks: q('#ticks'), stats: q('#stats'),
      jet: q('#jet'), jetVal: q('#jet .val'), jetSub: q('#jet .sub'), jetBar: q('#jet .bar i'),
      pack: q('#pack'), slots: q('#pack .slots'), packVal: q('#pack .val'),
      callout: q('#callout'), burst: q('#callout .burst'), burstIn: q('#callout .burstIn'),
      t1: q('#callout .t1'), t2: q('#callout .t2'), fine: q('#callout .fine'), box: q('#callout .box'),
    };
    root.querySelectorAll('.paper').forEach((p) => torn(p));
    this.cash = 0; this.points = 0; this.goal = 7000000;
    this.shown = { cash: 0, points: 0 };
    this.calloutTimer = 0;
    this._tween();
  }

  // ---- numbers count up toward their targets ----
  _tween() {
    const step = () => {
      const s = this.shown;
      s.cash += (this.cash - s.cash) * 0.22; if (Math.abs(this.cash - s.cash) < 0.5) s.cash = this.cash;
      s.points += (this.points - s.points) * 0.16; if (Math.abs(this.points - s.points) < 0.5) s.points = this.points;
      this.el.cashVal.textContent = fmtMoney(Math.round(s.cash));
      this.el.jetVal.textContent = fmtInt(s.points);
      // nearly empty, but never invisible: a sliver of red is the joke
      const f = Math.min(1, s.points / this.goal);
      this.el.jetBar.style.width = `${Math.max(1.6, f * 100)}%`;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  setCash(cents, delta = 0) {
    this.cash = cents;
    if (delta) {
      restart(this.el.cash, 'bump');
      const t = document.createElement('div');
      t.className = 'tick';
      t.textContent = `+${delta}¢`;
      t.style.setProperty('--r', `${(Math.random() * 14 - 4).toFixed(1)}deg`);
      t.style.setProperty('--dx', `${(Math.random() * 1.2).toFixed(2)}em`);
      this.el.ticks.appendChild(t);
      torn(t, 3, 5);
      setTimeout(() => t.remove(), 1800);
    }
  }

  setPoints(points, goal, delta = 0) {
    this.points = points; this.goal = goal;
    this.el.jetSub.textContent = `OF ${fmtInt(goal)} PTS`;
    if (delta) restart(this.el.jet, 'bump');
  }

  // total slots, how many are still full; arrive = a fresh pack drops in; added = a bonus bottle
  setPack(total, full, { arrive = false, added = false } = {}) {
    const s = this.el.slots;
    s.style.setProperty('--cols', total > 6 ? 4 : 3);
    s.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const isFull = i < full;
      s.insertAdjacentHTML('beforeend', BOTTLE_SVG(isFull ? 'full' : 'empty'));
    }
    if (added) restart(s.lastElementChild || s, 'popin');
    this.el.packVal.textContent = `${full} / ${total}`;
    if (arrive) restart(this.el.pack, 'arrive');
    else restart(this.el.pack, 'nudge');
  }

  // { title, sub, fine, win }  title/sub go in the yellow box, fine print underneath
  callout({ title = '', sub = '', fine = '', win = false, hold = 4.5 } = {}) {
    const e = this.el;
    e.t1.textContent = title; e.t2.textContent = sub;
    e.t2.style.display = sub ? '' : 'none';
    e.fine.textContent = fine; e.fine.style.display = fine ? '' : 'none';
    e.callout.classList.toggle('win', win);
    e.burst.style.clipPath = starPolygon(win ? 16 : 12, win ? 0.66 : 0.74);
    e.burstIn.style.clipPath = e.burst.style.clipPath;
    torn(e.box.querySelector('.paper'), 2.5, 7);
    restart(e.callout, 'show');
    clearTimeout(this.calloutTimer);
    if (hold > 0) this.calloutTimer = setTimeout(() => this.hideCallout(), hold * 1000);
  }
  hideCallout() {
    clearTimeout(this.calloutTimer);
    if (this.el.callout.classList.contains('show')) { this.el.callout.classList.remove('show'); restart(this.el.callout, 'hide'); }
  }

  setStats(text) { this.el.stats.textContent = text; }
}
