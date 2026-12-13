import { PROFILE, FILL_HEIGHT } from './bottle.js';
import { PRIZE_ART, prizeArt } from './prizeart.js';
import { jarSvg, capSpot, capSvg, JAR_SLOT, targetSvg } from './capjar.js';
import { fitBurst, fitLine } from './fit.js';
import { VERSION_TAG } from './version.js';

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
export const BOTTLE_SVG = (cls) => `<svg viewBox="0 0 ${ICON_W} ${ICON_H}" class="bt ${cls}" aria-hidden="true">
  <path class="glass" d="${GLASS_D}"/>
  <path class="liquid" d="${LIQUID_D}"/>
  ${band(LABEL_Y0, LABEL_Y1, 'band')}${band(LABEL_Y0 + 0.35, LABEL_Y0 + 0.85, 'stripe')}${band(LABEL_Y1 - 0.85, LABEL_Y1 - 0.35, 'stripe')}
  <path class="shine" d="M${P(-2.2, 1.6)} L${P(-2.2, 12.5)}"/>
  <path class="outline" d="${GLASS_D}"/>
  <rect class="cap2" x="${(CX - 1.45).toFixed(2)}" y="${(TOPY - 25.1).toFixed(2)}" width="2.9" height=".62" rx=".18"/><rect class="weld" x="${(CX - 1.75).toFixed(2)}" y="${(TOPY - 23.75).toFixed(2)}" width="3.5" height=".5" rx=".24"/>
</svg>`;

const BEAT_AT = 0.29;   // where in the ECG cycle the spike (and the thump you hear) falls
const fmtMoney = (cents) => `$${(cents / 100).toFixed(2)}`;
const fmtInt = (n) => Math.round(n).toLocaleString('en-US');

// Ragged sticker edge: a jittered polygon around the box.
export function torn(el, jag = 1.6, per = 9) {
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
// Where the things from the backpack fan out to: n spots in rows of three above it (in em, from the backpack's
// middle), the first row nearest the bag. They stay to the left of the stage and to the right of the body card.
function fanSpots(n, cols = 3, dx = 8.1, dy = 8.7, x0 = 7.6, y0 = -9.4) {
  const out = [], rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), k = r === rows - 1 ? n - r * cols : cols, c = i - r * cols;
    out.push({ x: x0 + (c - (k - 1) / 2) * dx + (r % 2 ? 0.6 : -0.3), y: y0 - r * dy - (c % 2 ? 0.7 : 0) });
  }
  return out;
}
// the booklet's three pages, and the word inked on each kind of stamp
const PAGE = {
  skill: ['SKILL', 'for the steady of hand'],
  discovery: ['DISCOVERY', 'for the curious'],
  failure: ['FAILURE', 'for taking part'],
};
const INK_WORD = { skill: 'PRO', discovery: 'FOUND', failure: 'OOPS' };
export const SLAM_MS = 170;   // how long a stamp takes to come down (the thunk is timed to this)

export class Hud {
  constructor(root) {
    this.root = root;
    this.words = (s) => s;        // main.js swaps "click" for "tap" here when a finger is in use
    this.minHit = 0;              // and sets the smallest target a finger may be asked to hit, in pixels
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
      <div id="letters" class="sticker">
        <div class="paper"></div>
        <div class="tiles"></div>
        <button class="prizes">PRIZES <span class="n">0</span> <small>(P)</small></button>
      </div>
      <div id="ptTicks"></div>
      <div id="hitFx"></div>
      <div id="targetsDbg"></div>
      <div id="aim"><u></u><b></b><i></i><span></span></div>
      <div id="throwTag">HOLD &amp; AIM<br><b>TO THROW IT!</b></div>
      <div id="pack" class="sticker">
        <div class="paper"></div>
        <div class="slots"></div>
        <div class="rule"></div>
        <div class="val">6 / 6</div>
      </div>
      <div id="heart" class="sticker">
        <div class="paper"></div>
        <div class="tape"></div>
        <div class="lbl">HEART RATE</div>
        <canvas class="ecg" width="240" height="90"></canvas>
        <div class="val">68 BPM</div>
      </div>
      <div id="bladder" class="sticker">
        <div class="paper"></div>
        <div class="tape"></div>
        <div class="lbl">BLADDER</div>
        <div class="tube"><i class="incoming"></i><i class="fill"></i><b class="mark"></b></div>
        <div class="pct">0%</div>
        <div class="run"><span class="n">0</span> BOTTLES<br><span class="best">BEST –</span></div>
        <button class="go">RUN! <small>(R)</small></button>
        <div class="cover" title="The emergency bucket has you covered"><img alt="The emergency bucket" draggable="false"></div>
      </div>
      <div id="away"><div class="t"></div>
        <div id="flush">
          <div class="rig"><img class="base" src="assets/img/ui/flush-base.webp" alt="" draggable="false"><img class="handle" src="assets/img/ui/flush-handle.webp" alt="" draggable="false"></div>
          <div class="tip"><i>&#10549;</i> PRESS AND DRAG THE HANDLE DOWN</div>
          <div class="note"></div>
        </div>
      </div>
      <div id="intro">
        <div class="burst1"><div class="in">WIN A<br><b>FIGHTER JET!</b></div></div>
        <div class="pts"><small>FOR ONLY</small> 7,000,000 POINTS</div>
        <div class="just"><img alt="JUST DRINK." draggable="false"><span>JUST DRINK.</span></div>
        <div class="fine">No purchase necessary.* &nbsp; *Purchase necessary.</div>
        <div class="proto"><b>EARLY PROTOTYPE</b><span>THE SOMEWHAT SANE FOUNDATION</span><small>${VERSION_TAG}</small></div>
        <button class="coupon"><span class="sc">✂</span><span class="mouseOnly">CLICK</span><span class="touchOnly">TAP</span> TO ENTER<small class="mouseOnly">or press Space</small></button>
      </div>
      <div id="musicCtl"><button class="mute" title="Mute the radio (M)">♪</button><button class="gear" title="Settings: volume, screen, controls">SETTINGS <small>(Esc)</small></button></div>
      <div id="prizes"></div>
      <button id="rocketBtn" title="Light a bottle rocket for your next throw (F)"><span>🚀</span><b>×3</b><em></em><small>(F)</small></button>
      <div id="catMark"><div class="in">ORDER<br>NOW!</div></div>
      <div id="catTip">PRIZE CATALOGUE <small>click to open (C)</small></div>
      <div id="parcel"><div class="box"><i class="tape"></i><i class="tape2"></i><span class="lbl"><b>TO: YOU</b><small>FRAGILE-ISH</small></span><em class="stp">6-8<br>WEEKS</em></div><div class="tag">A PARCEL! <small><span class="mouseOnly">click</span><span class="touchOnly">tap</span> to open</small></div></div>
      <div id="titleCard"><div class="t">PLEASE<br>DRINK<br>AGAIN</div><div class="s">you didn't win. keep going.</div></div>
      <div id="shakenTag"><div class="t">SHAKEN!</div><div class="s">tap the bottle to settle it</div><div class="bar"><i></i></div></div>
      <div id="beatRing"><i></i></div>
      <div id="teach"></div>
      <div id="capDare"><span class="k">CAP DARE</span><b></b><i></i></div>
      <div id="brand"><span class="k"></span><b></b></div>
      <div id="statsCard">
        <div class="paper"></div>
        <div class="head"></div>
        <table class="rows"></table>
        <button class="next">NEXT SIX-PACK ▶</button>
      </div>
      <div id="callout">
        <div class="burstRow">
          <div class="burst"><div class="burstIn"></div></div>
          <div class="box"><div class="paper"></div><div class="t1"></div><div class="t2"></div></div>
        </div>
        <div class="fine"></div>
      </div>
      <button id="stampBtn">STAMPS <span class="n">0/0</span> <small>(B)</small></button>
      <button id="tapeBtn" data-tip="The tape deck: your cassette singles, the radio and its power switch">RADIO <span class="n">0/0</span> <small>(T)</small></button>
      <button id="vaultBtn" data-tip="The Display Vault: every brand you have opened, on show">VAULT <span class="n">0/0</span> <small>(V)</small></button>
      <div id="strip"><span></span><i></i></div>
      <div id="stampSlams"></div>
      <div id="booklet">
        <div class="book">
          <div class="paper"></div>
          <div class="cover">
            <div class="burst"><div class="in">COLLECT<br><b>'EM ALL!</b></div></div>
            <div class="k">OFFICIAL COLLECTOR'S BOOKLET</div>
            <div class="big">PROOF OF PURCHASE STAMPS</div>
            <div class="count"></div>
            <button class="close top">BACK ▶</button>
          </div>
          <div class="pages"></div>
          <div class="foot">
            <span class="fine">*Stamps have no cash value. Booklet is not a passport. Void where prohibited, and in Guam on Tuesdays. Allow 6-8 weeks for a sense of achievement.</span>
            <button class="close">BACK TO THE DESK ▶</button>
          </div>
        </div>
      </div>
      <div id="settings">
        <div class="sheet">
          <div class="paper"></div>
          <div class="head"><div class="k">GAME PAUSED</div><div class="big">SETTINGS</div><div class="ver">EARLY PROTOTYPE <b>${VERSION_TAG}</b></div></div>
          <div class="cols">
            <div class="col">
              <h3>SOUND</h3>
              <label class="row"><span>Everything</span><input type="range" min="0" max="100" step="1" data-k="master" aria-label="Volume of everything"><b></b></label>
              <label class="row"><span>Radio music</span><input type="range" min="0" max="100" step="1" data-k="music" aria-label="Radio music volume"><b></b></label>
              <label class="chk"><input type="checkbox" data-k="mute"><span>Mute the radio <small class="keyOnly">(M)</small></span></label>
              <label class="row"><span>Room tone <small>birds, mower, fridge</small></span><input type="range" min="0" max="100" step="1" data-k="tone" aria-label="Room tone volume"><b></b></label>
              <h3>SCREEN</h3>
              <label class="row"><span>Screen shake</span><input type="range" min="0" max="100" step="1" data-k="shake" aria-label="Screen shake"><b></b></label>
              <label class="chk full"><input type="checkbox" data-k="full"><span>Full screen</span></label>
              <label class="chk buzz" style="display:none"><input type="checkbox" data-k="buzz"><span>Buzz <small>on a pop and a hit</small></span></label>
              <div class="row aimUp touchOnly"><span>Look round <small>a round, phone upright</small></span><div class="seg">
                <label title="The view turns toward where you aim"><input type="radio" name="aimUp" value="turn"><b>AIM</b></label>
                <label title="Drag the top of the screen to look round; pull back at the bottom to throw"><input type="radio" name="aimUp" value="look"><b>DRAG</b></label>
                <label title="Tilt the phone to look round"><input type="radio" name="aimUp" value="tilt"><b>TILT</b></label></div></div>
              <div class="dmgSlot"></div>
              <h3>THE FOUNDATION <small>${VERSION_TAG}</small></h3>
              <div class="mail"><button class="fbBtn">FEEDBACK <small>tell us, or report a bug</small></button><button class="mapBtn">WHAT'S COMING <small>the plan</small></button></div>
            </div>
            <div class="col">
              <h3>CONTROLS</h3>
              <dl class="touchOnly">
                <dt>The cap</dt><dd>The opener waits hooked on the cap. Take it by its handle and lift to pop it, so your hand is clear of the cap.</dd>
                <dt>Tap</dt><dd>Tap the popped cap to read it. Tap again to put it down.</dd>
                <dt>Tap the bottle</dt><dd>Settles a shaken one, a tap at a time.</dd>
                <dt>Twist-off</dt><dd>Press on the cap and turn it in circles, counter-clockwise.</dd>
                <dt>Shooting round</dt><dd>Put your thumb down (on the cap is a good place) and slide it toward what you want to hit. The crosshair runs ahead of your thumb. Hold to steady, let go to throw.</dd>
                <dt>Hold</dt><dd>Rest a finger on a toy, a prize, a stamp or a button to read what it is. Lifting it does nothing else.</dd>
                <dt>Six-pack</dt><dd>Tap a bottle in it to pick the next one.</dd>
                <dt>The desk</dt><dd>Tap the catalogue, the backpack, the toys and the flush handle.</dd>
                <dt>Catalogue</dt><dd>Swipe across the pages, or tap a curled corner, to turn them.</dd>
                <dt>⚙</dt><dd>This menu. The game waits while it is open.</dd>
              </dl>
              <dl class="mouseOnly">
                <dt>Mouse</dt><dd>Put the opener on the front edge of the cap, hold the button and drag up to pop it.</dd>
                <dt>Click</dt><dd>Grab the popped cap to read it. Click again to put it down.</dd>
                <dt>Click the bottle</dt><dd>Settles a shaken one, a tap at a time.</dd>
                <dt>Twist-off</dt><dd>Press on the cap and turn it in circles, counter-clockwise.</dd>
                <dt>Shooting round</dt><dd>Hold the button to steady your aim. Let go to throw.</dd>
                <dt><kbd>1</kbd>–<kbd>6</kbd></dt><dd>Pick your next bottle (or click it in the six-pack).</dd>
                <dt><kbd>R</kbd></dt><dd>Run to the bathroom.</dd>
                <dt><kbd>C</kbd></dt><dd>The prize catalogue (or click it on the desk).</dd>
                <dt><kbd>T</kbd></dt><dd>The tape deck: your cassette singles (or the RADIO button).</dd>
                <dt><kbd>I</kbd></dt><dd>Your backpack (or click it). While it is open, <kbd>1</kbd>–<kbd>9</kbd> use the things in it.</dd>
                <dt><kbd>F</kbd></dt><dd>In a shooting round: light a bottle rocket, if you own any.</dd>
                <dt><kbd>P</kbd> <kbd>B</kbd></dt><dd>Prize board. Stamp booklet.</dd>
                <dt><kbd>M</kbd></dt><dd>Mute the radio.</dd>
                <dt><kbd>Space</kbd></dt><dd>Continue, on any card.</dd>
                <dt><kbd>Esc</kbd></dt><dd>This menu. The game waits while it is open.</dd>
              </dl>
            </div>
          </div>
          <div class="foot">
            <button class="reset">START OVER…</button>
            <span class="fine">Settings are kept in this browser, and starting over leaves them alone.</span>
            <button class="close">BACK TO THE DESK ▶</button>
          </div>
        </div>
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
    Object.assign(this.el, {
      heart: q('#heart'), ecg: q('#heart .ecg'), bpm: q('#heart .val'),
      shaken: q('#shakenTag'), shakenT: q('#shakenTag .t'), shakenS: q('#shakenTag .s'), shakenBar: q('#shakenTag .bar i'),
      intro: q('#intro'), titleCard: q('#titleCard'), cashWrap: q('#cashWrap'),
      letters: q('#letters'), tiles: q('#letters .tiles'), prizeBtn: q('#letters .prizes'), prizeN: q('#letters .prizes .n'), ptTicks: q('#ptTicks'),
      beatRing: q('#beatRing'), teach: q('#teach'), brand: q('#brand'), dare: q('#capDare'),
      bladder: q('#bladder'), bFill: q('#bladder .fill'), bIn: q('#bladder .incoming'), bPct: q('#bladder .pct'),
      bN: q('#bladder .n'), bBest: q('#bladder .best'), bGo: q('#bladder .go'), away: q('#away'), awayT: q('#away .t'), flush: q('#flush'), flushRig: q('#flush .rig'), flushHandle: q('#flush .handle'), flushNote: q('#flush .note'),
      card: q('#statsCard'), cardHead: q('#statsCard .head'), cardRows: q('#statsCard .rows'), cardBtn: q('#statsCard .next'),
      stampBtn: q('#stampBtn'), stampN: q('#stampBtn .n'), tapeBtn: q('#tapeBtn'), tapeN: q('#tapeBtn .n'), vaultBtn: q('#vaultBtn'), vaultN: q('#vaultBtn .n'), stampSlams: q('#stampSlams'),
      booklet: q('#booklet'), bookPages: q('#booklet .pages'), bookCount: q('#booklet .count'),
      music: q('#musicCtl'), musicBtn: q('#musicCtl .mute'), gearBtn: q('#musicCtl .gear'), settings: q('#settings'),
      jetLbl: q('#jet .lbl'), catMark: q('#catMark'), prizes: q('#prizes'), rocketBtn: q('#rocketBtn'), catTip: q('#catTip'), parcel: q('#parcel'),
    });
    // the two settings on the HUD itself: mute the radio, and open the settings menu. onMusic({ mute: 'toggle' }), onGear()
    this.onMusic = null; this.onGear = null;
    for (const ev of ['pointerdown', 'pointerup', 'click']) this.el.music.addEventListener(ev, (e) => e.stopPropagation());
    this.el.musicBtn.addEventListener('click', () => { this.onMusic?.({ mute: 'toggle' }); this.el.musicBtn.blur(); });
    this.el.gearBtn.addEventListener('click', () => { this.el.gearBtn.blur(); this.onGear?.(); });
    // the settings menu. onSetting(key, value): master, music, tone, shake are 0..1; mute and full are true or false.
    // onSettingsClosed() when it shuts; onStartOver() for its red button.
    this.settingsOpen = false; this.onSetting = null; this.onSettingsClosed = null; this.onStartOver = null; this.onFeedback = null; this.onRoadmap = null;
    {
      const s = this.el.settings;
      for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'click', 'wheel']) s.addEventListener(ev, (e) => e.stopPropagation());
      s.addEventListener('pointerdown', (e) => { if (e.target === s) this.closeSettings(); });
      s.querySelector('.close').addEventListener('click', () => this.closeSettings());
      s.querySelector('.reset').addEventListener('click', () => this.onStartOver?.());
      // the early prototype's two: the reply card and the coming-soon flyer (main.js: js/feedback.js)
      s.querySelector('.fbBtn').addEventListener('click', (e) => { e.currentTarget.blur(); this.onFeedback?.(); });
      s.querySelector('.mapBtn').addEventListener('click', (e) => { e.currentTarget.blur(); this.onRoadmap?.(); });
      for (const inp of s.querySelectorAll('input[name="aimUp"]')) inp.addEventListener('change', () => { if (inp.checked) this.onSetting?.('aim', inp.value); });
      for (const inp of s.querySelectorAll('input[data-k]')) {
        const k = inp.dataset.k, box = inp.type === 'checkbox';
        inp.addEventListener(box ? 'change' : 'input', () => {
          if (!box) inp.parentElement.querySelector('b').textContent = `${inp.value}%`;
          this.onSetting?.(k, box ? inp.checked : inp.value / 100);
        });
      }
    }
    this.bookletOpen = false;
    q('#booklet .burst').style.clipPath = starPolygon(16, 0.7);
    for (const b of this.el.booklet.querySelectorAll('.close')) b.addEventListener('click', () => this.closeBooklet());
    // the booklet is a page of its own: what you do on it does not reach the desk
    for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'click', 'wheel']) this.el.booklet.addEventListener(ev, (e) => e.stopPropagation());
    this.el.booklet.addEventListener('pointerdown', (e) => { if (e.target === this.el.booklet) this.closeBooklet(); });
    this.heart = { bpm: 68, shown: 68, phase: 0, buf: new Float32Array(120), jitter: 0, last: performance.now() };
    // Matching buttons: settings alone under the cash; stamps, prizes and the radio in a row on the right, under the
    // points card and the letters (the boom box is on that side of the room). (The buttons themselves are the ones
    // that were scattered about before, so everything wired to them still is.)
    {
      const row = document.createElement('div'); row.id = 'btnRow';
      row.append(this.el.gearBtn);
      this.el.cashWrap.after(row); this.el.btnRow = row;
      const rowR = document.createElement('div'); rowR.id = 'btnRowR';
      rowR.append(this.el.stampBtn, this.el.prizeBtn, this.el.tapeBtn, this.el.vaultBtn);
      row.after(rowR); this.el.btnRowR = rowR;
      for (const r of [row, rowR]) {
        for (const ev of ['pointerdown', 'pointerup']) r.addEventListener(ev, (e) => e.stopPropagation());
        for (const b of r.children) b.addEventListener('click', () => b.blur());
      }
    }
    // One body card at the left edge: the bladder, the bottle count, the heart rate and the RUN button.
    this.el.bladder.insertBefore(this.el.heart, this.el.bGo);
    // On a phone held upright the body card is a slim strip down the left edge: a tap opens the whole card over the
    // stage, another tap (or a few seconds) puts it back. RUN! and the bucket do what they always do.
    {
      const b = this.el.bladder;
      const shut = () => { b.classList.remove('full'); clearTimeout(this._fullT); };
      b.addEventListener('pointerdown', (e) => { if (document.documentElement.classList.contains('upright') && !e.target.closest('.go, .cover')) e.stopPropagation(); });
      b.addEventListener('click', (e) => {
        if (!document.documentElement.classList.contains('upright') || e.target.closest('.go, .cover')) return;
        e.stopPropagation();
        if (b.classList.contains('full')) { shut(); return; }
        b.classList.add('full'); clearTimeout(this._fullT); this._fullT = setTimeout(shut, 6000);
      });
      this.shutBody = shut;
    }
    this.el.strip = q('#strip'); this.el.stripT = q('#strip span');
    this._said = new Map(); this._sayN = 0;
    this._roundInit();
    this._tween();
  }

  // ---- numbers count up toward their targets ----
  _tween() {
    const step = () => {
      const s = this.shown;
      s.cash += (this.cash - s.cash) * 0.22; if (Math.abs(this.cash - s.cash) < 0.5) s.cash = this.cash;
      s.points += (this.points - s.points) * 0.16; if (Math.abs(this.points - s.points) < 0.5) s.points = this.points;
      const cashT = this._y2k ? '00/00/00' : fmtMoney(Math.round(s.cash)), ptsT = fmtInt(s.points);     // (DIOKO-KOLA's Y2K moment: see y2k)
      this.el.cashVal.textContent = cashT;
      this.el.jetVal.textContent = ptsT;
      // a number that has outgrown its sticker is made smaller, never cut off (only looked at when it gains or loses a digit)
      if (cashT.length !== this._cashLen && this.el.cash.offsetWidth) { this._cashLen = cashT.length; fitLine(this.el.cashVal, this.el.cash.offsetWidth * 0.84); }      // (it is centred on the card)
      if (ptsT.length !== this._ptsLen && this.el.jet.offsetWidth) { this._ptsLen = ptsT.length; this._fitWide(this.el.jetVal); }
      // nearly empty, but never invisible: a sliver of red is the joke
      const f = Math.min(1, s.points / Math.max(1, this.goalItem ? this.goalItem.price : this.goal));      // toward the circled thing, or the jet
      this.el.jetBar.style.width = `${Math.max(1.6, f * 100)}%`;
      this._ecg();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  setCash(cents, delta = 0) {
    this.cash = cents;
    if (delta) {
      this.reveal('cash');
      restart(this.el.cash, 'bump');
      const t = document.createElement('div');
      t.className = 'tick';
      t.textContent = delta > 0 ? `+${delta}¢` : `−${fmtMoney(-delta)}`;
      t.classList.toggle('loss', delta < 0);
      t.style.setProperty('--r', `${(Math.random() * 14 - 4).toFixed(1)}deg`);
      t.style.setProperty('--dx', `${(Math.random() * 1.2).toFixed(2)}em`);
      this.el.ticks.appendChild(t);
      torn(t, 3, 5);
      setTimeout(() => t.remove(), 1800);
    }
  }

  // points: what you have to spend. goal: the grand prize's price (what the panel counts toward when nothing is circled)
  setPoints(points, goal, delta = 0) {
    this.points = points; this.goal = goal;
    this._goalText();
    if (delta > 0) this.reveal('jet');
    if (delta) restart(this.el.jet, 'bump');
  }
  // the thing circled in the catalogue ({ name, price }), or null: the panel then shows it and how close you are
  setGoal(item) { this.goalItem = item || null; this._goalText(); }
  _goalText() {
    const it = this.goalItem, e = this.el, ready = !!it && this.points >= it.price;
    e.jetLbl.textContent = it ? 'SAVING FOR' : 'GRAND PRIZE';
    e.jetSub.textContent = it ? (ready ? `${it.name}: ORDER IT NOW!` : `${it.name} · ${fmtInt(it.price)} PTS`) : `OF ${fmtInt(this.goal)} PTS`;
    e.jet.title = it ? `Saving for ${it.name}: ${fmtInt(it.price)} points` : `The grand prize: ${fmtInt(this.goal)} points`;
    this._fitWide(e.jetSub);
    e.jet.classList.toggle('saving', !!it); e.jet.classList.toggle('ready', ready);
  }

  // ---------- the catalogue on the desk ----------
  // (u, v = where on the screen, 0..1.) The marker shows when you can afford something; the tip while the mouse is on it.
  _at(el, on, u, v) { el.classList.toggle('on', !!on); if (on) { el.style.left = `${(u * 100).toFixed(2)}%`; el.style.top = `${(v * 100).toFixed(2)}%`; } }
  catMark(on, u = 0, v = 0, size = 1) { this._at(this.el.catMark, on && size > 0, u, v); this.el.catMark.style.setProperty('--size', size); }
  // (what: 'cat' = the catalogue, 'deck' = the boom box)
  catTip(on, u = 0, v = 0, what = 'cat') {
    const el = this.el.catTip;
    // (it used to pop up by the mouse, over the stage: now it is a line of flavour text in the message strip)
    this.say('tip', on ? this.words(what === 'deck' ? 'The tape deck: click to open it (T).' : 'The prize catalogue: click to open it (C).') : '', 1);
  }
  // a parcel sitting on the desk (its bottom middle at u, v); parcelDrop() makes it fall in, parcelOpen() bursts it
  parcel({ on, u = 0, v = 0, size = 1 }) {
    const p = this.el.parcel;
    if (p.classList.contains('open')) return;
    this._at(p, on, u, v); p.style.setProperty('--size', size);
  }
  parcelDrop() { const p = this.el.parcel; p.classList.remove('open'); p.classList.add('on'); restart(p, 'drop'); }
  parcelOpen() { const p = this.el.parcel; p.classList.remove('drop'); p.classList.add('open'); setTimeout(() => p.classList.remove('open', 'on'), 450); }
  // is that point (pixels from the frame's corner) on the parcel?
  parcelHit(x, y) {
    const p = this.el.parcel;
    if (!p.classList.contains('on') || p.classList.contains('open')) return false;
    const r = p.querySelector('.box').getBoundingClientRect(), f = this.root.getBoundingClientRect();
    const px = 6 + this._pad(r.width), py = 6 + this._pad(r.height);
    return x >= r.left - f.left - px && x <= r.right - f.left + px && y >= r.top - f.top - py && y <= r.bottom - f.top + py;
  }

  _wireRocket() {
    if (this._rocketWired) return; this._rocketWired = true;
    const b = this.el.rocketBtn;
    for (const ev of ['pointerdown', 'pointerup']) b.addEventListener(ev, (e) => e.stopPropagation());
    b.addEventListener('click', (e) => { e.stopPropagation(); b.blur(); this.onRocket?.(); });
  }
  // ---------- prizes in the room ----------
  // list = [{ id, icon (or html, drawn as it is), art, u, v, size, blur, cls, n, tag }] (art = [intact file, used-up file] in assets/img/targets, once imported): what you own and where it is on the screen right now.
  // Nothing here takes clicks itself: main.js asks prizeHit() what is under the mouse.
  prizes(list) {
    const layer = this.el.prizes, have = (this._prz ||= new Map()), seen = new Set();
    for (const p of list) {
      seen.add(p.id);
      let e = have.get(p.id);
      if (!e) {
        e = document.createElement('div');
        e.dataset.id = p.id;
        e.innerHTML = '<div class="in"><span class="ico"></span></div><b class="n"></b><em class="tag"></em>';
        if (p.html) e.querySelector('.ico').innerHTML = p.html; else e.querySelector('.ico').textContent = p.icon || '?';
        layer.appendChild(e); have.set(p.id, e);
        // real art, if it has been imported with the other targets (main.js finds it in assets/img/targets/sprites.json)
        const add = (file, c, flag) => { if (!file) return; const im = new Image(); im.className = `art ${c}`; im.draggable = false; im.src = `assets/img/targets/${file}`; e.querySelector('.in').append(im); e.classList.add(flag); };
        add(p.art?.[0], 'a', 'hasArt'); add(p.art?.[1], 'b', 'hasAlt');
        // or its picture from the catalogue (assets/img/prizes, or wherever the item's `picture` points)
        if (!p.art?.[0] && p.pic) { const im = new Image(); im.className = 'art a'; im.draggable = false; im.src = `assets/img/${p.pic}`; e.querySelector('.in').append(im); e.classList.add('hasArt', 'pic'); }
        // or, until it has a picture, its drawing (js/prizeart.js)
        else if (!p.art?.[0] && PRIZE_ART[p.id]) { const box = e.querySelector('.in'); box.insertAdjacentHTML('beforeend', prizeArt(p.id)); box.lastElementChild.classList.add('art', 'a'); e.classList.add('hasArt', 'pic', 'drawn'); }
        e._fx = '';
      }
      const cls = `prz ${p.cls || ''} ${e.classList.contains('hasArt') ? 'hasArt' : ''} ${e.classList.contains('hasAlt') ? 'hasAlt' : ''} ${e.classList.contains('pic') ? 'pic' : ''} ${e.classList.contains('drawn') ? 'drawn' : ''} ${e._fx}`;
      if (e._cls !== cls) { e.className = cls; e._cls = cls; }
      e.style.left = `${(p.u * 100).toFixed(2)}%`; e.style.top = `${(p.v * 100).toFixed(2)}%`;
      e.style.setProperty('--size', p.size || 1); e.style.setProperty('--blur', (p.blur || 0).toFixed(2));
      const n = e.querySelector('.n'), tag = e.querySelector('.tag');
      if (n.textContent !== (p.n || '')) n.textContent = p.n || '';
      const tg = this.words ? this.words(p.tag || '') : p.tag || '';
      if (tag.textContent !== tg) tag.textContent = tg;
    }
    for (const [id, e] of have) if (!seen.has(id)) { e.remove(); have.delete(id); }
  }
  // how much to add on each side of something this many pixels across, so a finger has at least minHit to aim at
  _pad(size) { return Math.max(0, ((this.minHit || 0) - size) / 2); }
  // which prize is at that point (pixels from the frame's corner), if any (the nearest, when a finger's margins overlap)
  prizeHit(x, y) {
    if (!this._prz) return null;
    const f = this.root.getBoundingClientRect();
    let best = null, bd = Infinity;
    for (const [id, e] of this._prz) {
      if (!e.classList.contains('click')) continue;
      const r = e.querySelector('.in').getBoundingClientRect(), px = this._pad(r.width), py = this._pad(r.height);
      if (x >= r.left - f.left - px && x <= r.right - f.left + px && y >= r.top - f.top - py && y <= r.bottom - f.top + py) {
        const d = Math.hypot(x - ((r.left + r.right) / 2 - f.left), y - ((r.top + r.bottom) / 2 - f.top));
        if (d < bd) { bd = d; best = id; }
      }
    }
    return best;
  }
  // its middle, in pixels from the frame's corner (where a fed cap flies to)
  prizePoint(id) {
    const f = this.root.getBoundingClientRect();
    const e = this._prz?.get(id)?.querySelector('.in') || this._bagEl(id);
    if (!e) return { x: f.width / 2, y: f.height * 0.9 };
    const r = e.getBoundingClientRect();
    return { x: (r.left + r.right) / 2 - f.left, y: (r.top + r.bottom) / 2 - f.top };
  }
  // a little animation on one: 'squeeze', 'shake', 'wiggle', 'no'
  prizeFx(id, fx) {
    const e = this._prz?.get(id) || this._bagEl(id);
    if (!e) return;
    e._fx = ''; e.classList.remove('squeeze', 'shake', 'wiggle', 'no', 'squash'); void e.offsetWidth;
    e._fx = fx; e.classList.add(fx); e._cls = null;
    clearTimeout(e._fxT); e._fxT = setTimeout(() => { e._fx = ''; e.classList.remove(fx); e._cls = null; }, 700);
  }
  // ---------- the backpack ----------
  // Once you own a few things they live in a backpack. It stands below the bottom edge of the view, by your chair,
  // with only its top showing and its zip open a little: the back of the bag is the whole picture lifted a touch, the
  // front panel is the same picture cut along the zip, and the dark between them is the way in.
  // o = null (no backpack), or
  // { u (across the view), peek (how much of it shows), size, open, hot (an item's id, 'bag' or null), badge (how many of them want you),
  //   items: [{ id, icon, pic, name, does, note, chip, cls }] } in the order of their number keys.
  // Like the prizes it takes no clicks itself: main.js asks bagHit() what is under the mouse.
  bag(o) {
    let e = this._bag;
    this.root.classList.toggle('bagOpen', !!o?.open);      // (on a phone RUN! steps away while the backpack's things are out)
    if (!o) { if (e && e._cls) { e.className = ''; e._cls = ''; } return; }
    if (!e) {
      e = this._bag = document.createElement('div'); e.id = 'bag';
      const pic = '<img src="assets/img/ui/backpack.webp" alt="" draggable="false">';
      e.innerHTML = `<div class="fan"></div><div class="pack"><div class="back">${pic}</div><div class="hole"></div><div class="peek"></div><div class="front">${pic}</div></div><b class="bdg"></b><em class="tag"></em><div class="tip"><b></b><span></span><i></i></div>`;
      this.el.prizes.after(e);
      this._bagIt = new Map(); e._key = null; e._cls = '';
    }
    const fan = e.querySelector('.fan');
    const fk = o.fan || 1;      // (the things in it drawn bigger than the bag itself: a phone held upright)
    if (fan.style.fontSize !== `${fk}em`) fan.style.fontSize = `${fk}em`;
    // o.cols: how many across (upright: 4, a grid centred on the screen rather than over the bag). Where the middle of
    // the screen is, against the bag, is measured when it opens (and when the screen changes width).
    const cols = o.cols || 3;
    if (o.center && o.open && (!e._wasOpen || e._w !== this.root.clientWidth)) {
      const fr = this.root.getBoundingClientRect(), fb = fan.getBoundingClientRect(), px = parseFloat(getComputedStyle(fan).fontSize) || 1;
      e._x0 = (fr.left + fr.width / 2 - fb.left) / px; e._w = this.root.clientWidth;
    }
    e._wasOpen = !!o.open;
    const x0 = o.center && e._x0 != null ? e._x0 : 7.6;
    const key = `${o.items.map((i) => i.id).join(' ')}|${cols}|${x0.toFixed(1)}`;
    if (key !== e._key) {
      e._key = key; fan.replaceChildren(); this._bagIt.clear();
      fan.style.setProperty('--gx', `${x0.toFixed(2)}em`);
      const art = (it) => (it.pic ? `<img src="assets/img/${it.pic}" alt="" draggable="false">` : prizeArt(it.id) || '<span class="ico"></span>');
      // two or three of the things show in the open zip
      e.querySelector('.peek').innerHTML = o.items.filter((it) => it.pic || PRIZE_ART[it.id]).slice(0, 3).map((it, i) => `<i style="--i:${i}">${art(it)}</i>`).join('');
      const spots = fanSpots(o.items.length, cols, o.center ? 8.9 : 8.1, o.center ? 9.2 : 8.7, x0);
      // the tooltip goes above the whole fan, so it never covers a thing you might want next
      e._tip = spots.length ? { x: spots.reduce((a, p) => a + p.x, 0) / spots.length, y: Math.min(...spots.map((p) => p.y)) - 5.2 } : { x: 0, y: 0 };
      o.items.forEach((it, i) => {
        const d = document.createElement('div');
        d.dataset.id = it.id;
        d.innerHTML = `<div class="in">${art(it)}</div><kbd>${i < 9 ? i + 1 : ''}</kbd><b class="chip"></b>`;
        if (d.querySelector('.ico')) d.querySelector('.ico').textContent = it.icon || '?';
        d.style.setProperty('--r', `${[-7, 5, -3, 8, -6, 4, -8, 6, -4][i % 9]}deg`);
        d.style.setProperty('--x', `${spots[i].x.toFixed(2)}em`); d.style.setProperty('--y', `${spots[i].y.toFixed(2)}em`); d.style.setProperty('--d', `${(i * 0.04).toFixed(2)}s`);
        d._at = spots[i]; d._fx = '';
        fan.appendChild(d); this._bagIt.set(it.id, d);
      });
    }
    const cls = `on${o.open ? ' open' : ''}${o.hot === 'bag' ? ' hot' : ''}`;
    if (e._cls !== cls) { e.className = cls; e._cls = cls; }
    e.style.left = `${(o.u * 100).toFixed(2)}%`; e.style.top = '100%'; e.style.setProperty('--size', o.size || 1); e.style.setProperty('--peek', (o.peek || 0.45).toFixed(3));
    const set = (el, t) => { if (el.textContent !== t) el.textContent = t; };
    set(e.querySelector('.bdg'), o.badge ? String(o.badge) : '');
    set(e.querySelector('.tag'), o.open ? 'click a thing to use it' : 'YOUR BACKPACK: reach in (I)');
    let hot = null;
    for (const it of o.items) {
      const d = this._bagIt.get(it.id), c = `it ${it.cls || ''}${o.open && o.hot === it.id ? ' hot' : ''} ${d._fx}`;
      if (d._cls !== c) { d.className = c; d._cls = c; }
      set(d.querySelector('.chip'), it.chip || '');
      if (o.open && o.hot === it.id) hot = it;
    }
    const tip = e.querySelector('.tip');
    tip.classList.toggle('on', !!hot);
    if (hot) {
      tip.style.left = `${(e._tip.x * fk).toFixed(2)}em`; tip.style.top = `${(e._tip.y * fk - (29.65 * (o.peek || 0.45) - 3)).toFixed(2)}em`;
      set(tip.querySelector('b'), hot.name || ''); set(tip.querySelector('span'), hot.does || ''); set(tip.querySelector('i'), this.words ? this.words(hot.note || '') : hot.note || '');
    }
  }
  // what of the backpack is at that point (pixels from the frame's corner): an item's id (when it is open), 'bag', or null
  bagHit(x, y) {
    const e = this._bag;
    if (!e || !e._cls) return null;
    const f = this.root.getBoundingClientRect(), px = x + f.left, py = y + f.top;
    if (e._cls.includes('open')) for (const [id, d] of this._bagIt) {
      const r = d.getBoundingClientRect();
      if (Math.hypot(px - (r.left + r.right) / 2, py - (r.top + r.bottom) / 2) <= Math.max(r.width, this.minHit || 0) / 2) return id;
    }
    const r = e.querySelector('.pack').getBoundingClientRect();
    return px >= r.left + r.width * 0.06 && px <= r.right - r.width * 0.06 && py >= r.top - r.height * 0.08 && py <= r.bottom ? 'bag' : null;
  }
  // the element that stands for a thing in the backpack: itself when the backpack is open, the backpack when it is shut
  _bagEl(id) {
    const e = this._bag;
    if (!e || !e._cls || !this._bagIt.has(id)) return null;
    return e._cls.includes('open') ? this._bagIt.get(id) : e.querySelector('.pack');
  }
  // the bottle rocket button in a shooting round: { on, n, armed, name, color } (name: the rocket that goes next)
  rocket({ on, n = 0, armed = false, name = '', color = '' }) {
    const b = this.el.rocketBtn; this._wireRocket();
    b.classList.toggle('on', !!on); b.classList.toggle('armed', !!armed);
    const t = armed ? 'LIT!' : `×${n}`, bb = b.querySelector('b'), em = b.querySelector('em');
    if (bb.textContent !== t) bb.textContent = t;
    if (em.textContent !== name) { em.textContent = name; em.style.background = color; }
  }

  // where a flung cap landed: a comic star for a hit, a little dust puff for a miss (u, v = 0..1 of the picture)
  hitFx(u, v, hit) {
    const d = document.createElement('div');
    d.className = hit ? 'hit' : 'miss';
    d.style.left = `${u * 100}%`; d.style.top = `${v * 100}%`;
    this.root.querySelector('#hitFx').appendChild(d);
    setTimeout(() => d.remove(), 900);
  }
  // A small bucket under RUN! while you own an emergency bucket: if you leave it too late, it has you covered.
  // pic: its picture (under assets/img), or '' for none. bump: it hops (you just clicked the bucket).
  bucketCover(pic, bump = false) {
    const e = this.el.cover ||= this.root.querySelector('#bladder .cover');
    if (!e) return;
    const on = !!pic;
    if (on !== this._coverOn) { this._coverOn = on; e.classList.toggle('on', on); if (on && !this._coverSeen) { this._coverSeen = true; restart(e, 'bump'); } }
    if (on && e._pic !== pic) { e._pic = pic; e.querySelector('img').src = `assets/img/${pic}`; }
    if (on && bump) restart(e, 'bump');
  }
  // The fortune ball speaks: its answer is printed on the bottle cap in its window. canvas = the print (the whole cap
  // liner when there is no picture of the ball yet; ink only when there is, to lie on the blank cap in the picture).
  // win = { x, y, size } where that cap is in the picture (its centre and width, as fractions of the picture).
  fortune({ canvas, pic = '', win = null, fine = '', hold = 3.4 } = {}) {
    let e = this._fortune;
    if (!e) {
      e = this._fortune = document.createElement('div'); e.id = 'fortune';
      e.innerHTML = '<div class="say">THE FORTUNE BALL SAYS</div><div class="ball"><img alt="" draggable="false"><div class="win"></div></div><div class="fine"></div>';
      this.root.appendChild(e);
    }
    const img = e.querySelector('img'), w = e.querySelector('.win');
    e.classList.toggle('hasPic', !!pic);
    if (pic && img.getAttribute('src') !== `assets/img/${pic}`) img.src = `assets/img/${pic}`;
    const k = pic ? { x: 0.5, y: 0.5, size: 0.3, ...(win || {}) } : { x: 0.5, y: 0.5, size: 0.8 };
    w.style.left = `${k.x * 100}%`; w.style.top = `${k.y * 100}%`; w.style.width = w.style.height = `${k.size * 100}%`;
    w.replaceChildren(canvas);
    e.querySelector('.fine').textContent = fine;
    e.classList.remove('on'); void e.offsetWidth; e.classList.add('on');
    clearTimeout(this._fortuneT); this._fortuneT = setTimeout(() => e.classList.remove('on'), hold * 1000);
  }
  // the throw crosshair while you hold a losing cap: a = { u, v, target } or null to hide
  aim(a) {
    const el = this.root.querySelector('#aim');
    if (!a) { el.classList.remove('on'); return; }
    el.classList.add('on'); el.classList.toggle('locked', !!a.target || !!a.mover);
    el.style.left = `${a.u * 100}%`; el.style.top = `${a.v * 100}%`;
    el.style.setProperty('--steady', (a.steady || 0).toFixed(3));
    el.classList.toggle('tired', !!a.tired);
    // a bottle rocket is armed: a ring as wide as its reach (a fraction of the screen's height)
    el.classList.toggle('rocket', a.reach > 0);
    if (a.reach > 0) el.style.setProperty('--reach', `${(a.reach * 60).toFixed(2)}em`);
    const label = a.target ? `${a.target.name} +${a.pts ?? a.target.points}` : a.fly ? 'THE FLY +???' : a.mover || '';
    const sp = el.querySelector('span');
    if (sp.textContent !== label) sp.textContent = label;
  }
  // "hold & aim to throw it!" tag over a losing cap you are reading
  throwTag(on, u = 0, v = 0) {
    const el = this.root.querySelector('#throwTag');
    if (on && !el.classList.contains('on')) restart(el, 'on');
    else if (!on) el.classList.remove('on');
    if (on) { el.style.left = `${u * 100}%`; el.style.top = `${v * 100}%`; }
  }

  // ---------- the cap jar and shooting rounds ----------
  _roundInit() {
    this.root.insertAdjacentHTML('beforeend', `
      <div id="capJar" class="off"><div class="in">${jarSvg()}</div><button class="target" aria-label="Shoot! Start a shooting round">${targetSvg()}</button></div>
      <div id="round">
        <div class="score sticker"><div class="paper"></div><div class="lbl">SHOOTING ROUND</div><div class="pts">0</div></div>
        <div class="ammo"></div>
        <div class="combo"></div>
      </div>
      <div id="roundPops"></div>
      <div id="momNote"><i class="tape"></i><span></span></div>`);
    const q = (x) => this.root.querySelector(x);
    Object.assign(this.el, { jar: q('#capJar'), jarIn: q('#capJar .in'), jarCaps: q('#capJar .caps'), jarVal: q('#capJar .cnt'), jarTarget: q('#capJar .target'), round: q('#round'), roundPts: q('#round .pts'),
      ammo: q('#round .ammo'), combo: q('#round .combo'), pops: q('#roundPops'), mom: q('#momNote'), momText: q('#momNote span') });
    torn(q('#round .paper'));
  }
  // The cap jar on the desk (js/capjar.js draws it). n caps in a jar that can start a round at size (the SHOOT! target
  // comes out) and holds up to max (the pile is laid out for max); added = one just dropped in; tops = the picture on each cap's top (its brand's), where
  // there is one.
  setJar(n, size, added = false, tops = [], pics = [], max = size) {
    const fit = size;
    size = Math.max(size, max);
    const e = this.el, key = `${size}|${tops.slice(0, n).join(',')}|${pics.slice(0, n).map((p) => (p ? 1 : 0)).join('')}`;
    // only touch the caps that changed, so the ones lying there do not flicker
    if (e.jarCaps._key !== key || e.jarCaps.childElementCount > n) {
      const have = e.jarCaps._size === size ? Math.min(e.jarCaps.childElementCount, n) : 0;
      while (e.jarCaps.childElementCount > have) e.jarCaps.lastElementChild.remove();
      let html = '';
      for (let i = have; i < n; i++) html += capSvg(capSpot(i, size), pics[i] || '', tops[i] || '');
      if (html) e.jarCaps.insertAdjacentHTML('beforeend', html);
      e.jarCaps._key = key; e.jarCaps._size = size;
      if (added && e.jarCaps.lastElementChild) e.jarCaps.lastElementChild.classList.add('drop');
    }
    // the tape: caps in it out of what it holds (4/10), and PACKED when nothing more fits
    const txt = n >= size && n > 0 ? 'PACKED' : `${n}/${size}`;
    if (e.jarVal.textContent !== txt) {
      e.jarVal.textContent = txt;
      if (txt.length > 4) e.jarVal.setAttribute('textLength', '52'); else e.jarVal.removeAttribute('textLength');      // (PACKED squeezed onto the tape)
      e.jarVal.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
    e.jar.classList.toggle('isFull', n >= fit && fit > 0);
    if (added) restart(e.jarIn, n === fit || n >= size ? 'rattle' : 'bump');
  }
  // the paper target hung on the jar: off, on (the round is yours to start) or nudge (it swings: you have waited a while)
  jarTarget(state) {
    const e = this.el.jar;
    if (e._target === state) return;
    e._target = state;
    e.classList.toggle('ready', state === 'on' || state === 'nudge');
    e.classList.toggle('nudge', state === 'nudge');
  }
  // where it stands: null hides it; { u, v (its base, across and down the view), size, clear }
  // clear: keep it left of where the six-pack panel comes up (a phone, where that panel is big), whatever u says
  // aside: it has stepped out of the way (a phone, while a bottle is up in your hand): still in its place, not drawn
  jarAt(o, aside = false) {
    const e = this.el.jar;
    e.classList.toggle('off', !o);
    e.classList.toggle('aside', !!o && aside);
    if (!o) return;
    e.style.setProperty('--size', o.size || 1);
    if (o.clear) {
      const W = this.root.clientWidth || 1, half = this.el.jarIn.offsetWidth / 2, left = this.el.pack.offsetLeft;
      if (left > 0 && half > 0) o = { ...o, u: Math.min(o.u, (left - half - 0.012 * W) / W) };
    }
    e.style.left = `${(o.u * 100).toFixed(2)}%`; e.style.top = `${(o.v * 100).toFixed(2)}%`;
    e.style.setProperty('--size', o.size || 1);
  }
  // Where a popped cap should not come down: under a sticker, or behind a thing that takes a tap of its own (a toy, the
  // backpack, the jar, the six-pack where it comes up). Boxes in pixels from the frame's corner, each with a margin.
  keepOut(pad = 0) {
    const f = this.root.getBoundingClientRect(), out = [];
    const box = (e) => {
      let r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) {
        // a zero-size anchor (the ORDER NOW sticker, a parcel): what it holds is what is seen
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const k of e.children) { const q = k.getBoundingClientRect(); if (q.width < 2 || q.height < 2) continue; x0 = Math.min(x0, q.left); y0 = Math.min(y0, q.top); x1 = Math.max(x1, q.right); y1 = Math.max(y1, q.bottom); }
        if (x1 < x0) return null;
        r = { left: x0, top: y0, right: x1, bottom: y1 };
      }
      return r;
    };
    const add = (e, m = pad) => {
      if (!e) return;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return;
      const r = box(e);
      if (r) out.push({ x0: r.left - f.left - m, y0: r.top - f.top - m, x1: r.right - f.left + m, y1: r.bottom - f.top + m });
    };
    const el = this.el;
    if (this._prz) for (const e of this._prz.values()) add(e.querySelector('.in'));
    if (this._bag && this._bag._cls) add(this._bag.querySelector('.pack'));
    // the jar by where it stands, not by how it is drawn just now: it may have stepped aside and be about to come back
    if (el.jar && el.jarIn.offsetWidth > 2) { const x = el.jar.offsetLeft + el.jarIn.offsetLeft, y = el.jar.offsetTop + el.jarIn.offsetTop; out.push({ x0: x - pad, y0: y - pad, x1: x + el.jarIn.offsetWidth + pad, y1: y + el.jarIn.offsetHeight + pad }); }
    for (const e of [el.catMark, el.catTip, el.parcel, el.strip, el.btnRow, el.btnRowR, el.bladder, el.cashWrap, el.jet, el.flush, el.rocketBtn, el.letters, el.dare, el.callout]) add(e);
    return out;
  }
  // where a cap should fly to get into the jar: the slot in its lid (px in the frame)
  jarPoint() {
    const fr = this.root.getBoundingClientRect(), r = this.el.jarIn.getBoundingClientRect();
    return { x: r.left + r.width * JAR_SLOT.x - fr.left, y: r.top + r.height * JAR_SLOT.y - fr.top };
  }
  // the round panel: { on, points, ammo, combo }
  round({ on, points, ammo, combo } = {}) {
    const e = this.el;
    if (on !== undefined) { e.round.classList.toggle('on', on); this.root.classList.toggle('inRound', on); }
    if (points !== undefined) {
      if (e.roundPts.textContent !== fmtInt(points)) { e.roundPts.textContent = fmtInt(points); if (points) restart(e.round.querySelector('.score'), 'bump'); }
    }
    if (ammo !== undefined) e.ammo.innerHTML = '<i></i>'.repeat(ammo);
    if (combo !== undefined) {
      e.combo.textContent = combo >= 2 ? `×${combo} COMBO` : '';
      if (combo >= 2) restart(e.combo, 'pop');
    }
  }
  // floating score where a cap hit: big text, smaller line under it
  roundPop(u, v, big, small = '', good = true, cls = '') {
    const d = document.createElement('div');
    d.className = `pop ${good ? 'good' : 'bad'} ${cls}`;
    d.innerHTML = `<b>${big}</b>${small ? `<span>${small}</span>` : ''}`;
    d.style.left = `${u * 100}%`; d.style.top = `${v * 100}%`;
    d.style.setProperty('--r', `${(Math.random() * 12 - 6).toFixed(1)}deg`);
    this.el.pops.appendChild(d);
    setTimeout(() => d.remove(), 1500);
  }
  // "+34" pop by the jet panel, with what raised it
  pointsTick(pts, parts = []) {
    const t = document.createElement('div');
    t.className = 'ptTick';
    t.innerHTML = `+${fmtInt(pts)}<span>${parts.join(' · ')}</span>`;
    t.style.setProperty('--r', `${(Math.random() * 8 - 4).toFixed(1)}deg`);
    this.el.ptTicks.appendChild(t);
    setTimeout(() => t.remove(), 2400);
  }

  // the word to spell, lit where you have the letter (repeats need repeat caps); prize count on the button
  setLetters(word, have, prizeCount) {
    const left = { ...have };
    const html = [...word].map((c) => {
      if (c === ' ') return '<i class="gap"></i>';
      const on = (left[c] = (left[c] || 0) - 1) >= 0;
      return `<b class="${on ? 'on' : ''}">${c}</b>`;
    }).join('');
    if (html !== this._lettersHtml) {
      const lit = (this._lettersHtml || '').split('class="on"').length;
      this.el.tiles.innerHTML = html; this._lettersHtml = html;
      if (html.split('class="on"').length > lit && lit > 0) { restart(this.el.letters, 'bump'); this.el.letters.classList.add('grow'); clearTimeout(this._growT); this._growT = setTimeout(() => this.el.letters.classList.remove('grow'), 2600); }
    }
    this.el.prizeN.textContent = prizeCount;
    this.el.prizeBtn.classList.toggle('shown', prizeCount > 0 || this.el.letters.classList.contains('shown'));
    if (prizeCount > 0 || html.includes('class="on"')) this.reveal('letters');
  }

  // The six-pack, one card per bottle: { state: 'full' | 'next' | 'held' | 'empty', tint, band, size, short, name, hint, flat, isNew }.
  // flat = the brand's wide flat label picture (none: a plain band in the label colour). The brand name is under it.
  // 'next' is the one you have picked to come up next, 'held' the one in your hand. Full bottles can be clicked (onPick).
  // arrive = a fresh pack drops in; added = a bonus bottle; peek = slide up for a moment
  setPack(slots, { arrive = false, added = false, peek = false } = {}) {
    const s = this.el.slots, total = slots.length, left = slots.filter((b) => b.state !== 'empty').length;
    const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    // (err: the bottle is its brand's factory error, config/vault.json: it shows, for a sharp eye)
    const html = slots.map((b, i) => `<div class="slot ${b.state}${b.isNew ? ' new' : ''}${b.err && b.state !== 'empty' ? ` err-${esc(b.err)}` : ''}" data-i="${i}" title="${esc(b.hint || b.name)}"
      style="--tint:${esc(b.tint)};--band:${esc(b.band)};--s:${(+b.size || 1).toFixed(2)};--ls:${(+b.labelSize || 1).toFixed(2)}">${BOTTLE_SVG(b.state === 'empty' || (b.err === 'empty' && b.state !== 'empty') ? 'empty' : 'full')}<span class="lb">${
        b.flat ? `<img src="${esc(b.flat)}" alt="" draggable="false">` : '<i class="plain"></i>'}<span class="nm">${esc(b.short)}</span></span></div>`).join('');
    const changed = html !== this._packHtml;
    if (changed) { s.innerHTML = html; this._packHtml = html; }
    s.style.setProperty('--cols', total > 8 ? 3 : 2);
    this.el.pack.classList.toggle('many', total > 8);
    if (added) restart(s.lastElementChild || s, 'popin');
    this.el.packVal.textContent = `${left} / ${total}`;
    if (!this._packClicks) {
      this._packClicks = true;
      s.addEventListener('pointerdown', (e) => {
        const el = e.target.closest('.slot');
        if (!el) return;
        e.stopPropagation();
        if (e.pointerType === 'touch') { this._pickDown = false; return; }      // a finger picks on the tap, so a long press can read the label first
        e.preventDefault(); this._pickDown = true;
        this.onPick?.(+el.dataset.i);
      });
      s.addEventListener('click', (e) => {
        const el = e.target.closest('.slot');
        if (!el) return;
        e.stopPropagation();
        if (!this._pickDown) this.onPick?.(+el.dataset.i);
        this._pickDown = false;
      });
    }
    if (changed && this._packUp && !arrive) restart(this.el.pack, 'nudge');
  }
  // keep the pack panel up (there is a bottle to pick); choosing = the game is waiting for that pick
  holdPack(on, choosing = false) {
    if (on !== this._packUp) { this._packUp = on; this.root.classList.toggle('packUp', on); if (on) restart(this.el.pack, 'arrive'); }
    this.el.pack.classList.toggle('hold', on);
    this.el.pack.classList.toggle('choose', choosing);
  }

  // A line as wide as its sticker and centred in it (the big number on the grand prize panel): if its words spill past
  // the sides it is made smaller. (font-size in an inline style: these two lines have no --fit in their rule.)
  _fitWide(el, share = 0.92) {
    if (!el || !el.clientWidth) return;
    el.style.fontSize = '';
    const room = el.clientWidth * share, w = el.scrollWidth;
    if (w > room) el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * room / w).toFixed(2)}px`;
  }
  // { title, sub, fine, win }  title/sub go in the yellow box, fine print underneath
  callout({ title = '', sub = '', fine = '', win = false, hold = 4.5 } = {}) {
    if (this.words) { title = this.words(title); sub = this.words(sub); fine = this.words(fine); }
    const e = this.el;
    e.t1.textContent = title; e.t2.textContent = sub;
    e.t2.style.display = sub ? '' : 'none';
    e.fine.textContent = ''; e.fine.style.display = 'none';
    this.say('fine', fine, 1, fine ? Math.max(hold, 3) : 0);        // (what used to be the italic line under it)
    this.root.classList.add('noticeBusy');
    e.callout.classList.toggle('win', win);
    e.burst.style.clipPath = starPolygon(win ? 16 : 12, win ? 0.66 : 0.74);
    e.burstIn.style.clipPath = e.burst.style.clipPath;
    torn(e.box.querySelector('.paper'), 2.5, 7);
    e.callout.classList.remove('hide');
    restart(e.callout, 'show');
    // a long title stays on the screen: it is made smaller, not cut off by the edge
    const room = this.root.clientWidth * 0.9 - e.burst.offsetWidth - (e.box.offsetWidth - Math.max(e.t1.offsetWidth, e.t2.offsetWidth));
    e.t1.style.setProperty('--fit', 1); e.t2.style.setProperty('--fit', 1);
    fitLine(e.t1, room); fitLine(e.t2, room);
    clearTimeout(this.calloutTimer);
    if (hold > 0) this.calloutTimer = setTimeout(() => this.hideCallout(), hold * 1000);
  }
  hideCallout() {
    clearTimeout(this.calloutTimer);
    if (this.el.callout.classList.contains('show')) { this.el.callout.classList.remove('show'); restart(this.el.callout, 'hide'); }
    this.root.classList.remove('noticeBusy');
  }

  setStats(text) { this.el.stats.textContent = text; }

  // ---------- heart rate monitor (bottom left) ----------
  // the monitor only appears once your heart rate gets unhealthy (showAt), and goes away 10 BPM below that
  setHeart(bpm, jitter = 0, showAt = 0) {
    this.heart.bpm = bpm; this.heart.jitter = jitter;
    const on = this.el.heart.classList.contains('show');
    if (!on && bpm >= showAt) { this.el.heart.classList.add('show'); restart(this.el.heart, 'arrive'); setTimeout(() => this.el.heart.classList.remove('arrive'), 550); }
    else if (on && bpm < showAt - 10) this.el.heart.classList.remove('show', 'arrive');
  }
  // where the heart is in its beat: seconds since the last thump, seconds per beat, and whether the monitor is up
  beat() {
    const h = this.heart, period = 60 / Math.max(40, h.shown);
    return { since: ((h.phase - BEAT_AT + 1) % 1) * period, period, bpm: h.shown, on: this.el.heart.classList.contains('show') };
  }
  // the ring at the cap: red and wide while your hands jolt on a beat, tight and green in the calm (null hides it)
  beatRing(r) {
    const e = this.el.beatRing;
    if (!r) { e.classList.remove('on'); this.el.heart.classList.remove('inBeat'); return; }
    e.classList.add('on');
    e.classList.toggle('shaky', r.shaky);
    this.el.heart.classList.toggle('inBeat', r.shaky);
    e.style.left = `${(r.u * 100).toFixed(2)}%`; e.style.top = `${(r.v * 100).toFixed(2)}%`;
  }
  // one-line coaching hints for first-time players ('' hides the line)
  // a brand's name beside its bottle, the first time it turns up: { name, standard, u, v } (u, v = where, 0-1), or null to hide
  brand(o) {
    if (!o) { if (this._brand) { this._brand = ''; this.say('brand', ''); } return; }
    if (this._brand !== o.name) {
      this._brand = o.name;
      this.say('brand', `${o.standard ? 'Now opening' : 'New brand'}: ${o.name}.${o.hint ? ` ${o.hint}` : ''}`, 1);
    }
  }
  // ---------- the message strip (bottom centre) ----------
  // Hints, prompts, brand descriptions and small print all come here, one at a time, in the same place and size.
  // say(who, text, level, hold): who = the source (each has one line at most; '' takes it away); level 3 = a warning,
  // 2 = an instruction, 1 = flavour; hold = seconds (0 = until it is taken away). The strip shows the highest level,
  // and among equals the newest.
  say(who, text, level = 2, hold = 0) {
    const had = this._said.get(who);
    if (had) clearTimeout(had.t);
    if (!text) { if (had) { this._said.delete(who); this._strip(); } return; }
    if (had && had.text === text && had.level === level) { if (hold > 0) had.t = setTimeout(() => this.say(who, ''), hold * 1000); else had.t = 0; return; }
    const m = { text, level, n: ++this._sayN, t: hold > 0 ? setTimeout(() => this.say(who, ''), hold * 1000) : 0 };
    this._said.set(who, m); this._strip();
  }
  said(who) { return this._said.get(who)?.text || ''; }
  _strip() {
    let top = null;
    for (const m of this._said.values()) if (!top || m.level > top.level || (m.level === top.level && m.n > top.n)) top = m;
    const e = this.el.strip, key = top ? `${top.level}|${top.text}` : '';
    if (key === this._stripKey) return;
    this._stripKey = key;
    e.classList.toggle('on', !!top);
    if (!top) return;
    e.dataset.level = top.level >= 3 ? 'warn' : top.level >= 2 ? 'tell' : 'say';
    this.el.stripT.textContent = top.text;
  }
  // ---------- the cap writer's dare ----------
  // A small sticker while a dare is on. { text } puts it up; { text, done: 'won' | 'lost', bonus } stamps the result
  // across it and takes it down a moment later; nothing at all takes it down at once.
  dare(o) {
    const e = this.el.dare;
    clearTimeout(this._dareT);
    if (!o) { this.dareOn = ''; e.classList.remove('on', 'won', 'lost'); return; }
    e.querySelector('b').textContent = o.text || '';
    e.querySelector('i').textContent = o.done === 'won' ? (o.bonus ? `DONE! +${fmtInt(o.bonus)}` : 'DONE!') : o.done === 'lost' ? 'NOPE.' : '';
    e.classList.toggle('won', o.done === 'won'); e.classList.toggle('lost', o.done === 'lost');
    if (!e.classList.contains('on')) restart(e, 'on');
    this.dareOn = o.done || 'on';
    if (o.done) this._dareT = setTimeout(() => this.dare(null), 3400);
  }
  teach(text) {
    if (text === this._teach) return;
    this._teach = text;
    this.say('teach', text || '', 2);
  }
  _ecg() {
    const h = this.heart, now = performance.now();
    const dt = Math.min(0.1, (now - h.last) / 1000); h.last = now;
    h.shown += (h.bpm - h.shown) * Math.min(1, dt * 3);
    // P wave, QRS spike, T wave over one beat
    const wave = (p) => 0.12 * Math.exp(-((p - 0.12) ** 2) / 0.002) - 0.18 * Math.exp(-((p - 0.28) ** 2) / 0.0002)
      + 1.0 * Math.exp(-((p - 0.31) ** 2) / 0.0003) - 0.3 * Math.exp(-((p - 0.345) ** 2) / 0.0003)
      + 0.22 * Math.exp(-((p - 0.55) ** 2) / 0.004);
    const steps = Math.max(1, Math.round(dt * 75));   // scroll speed: 75 samples a second
    for (let i = 0; i < steps; i++) {
      const before = h.phase;
      h.phase = (h.phase + (h.shown / 60) / 75) % 1;
      if (before < BEAT_AT && (h.phase >= BEAT_AT || h.phase < before)) {   // the QRS spike: thump
        if (!this.el.heart.classList.contains('arrive')) restart(this.el.heart, 'beat');
        this.onBeat?.(h.shown);
      }
      h.buf.copyWithin(0, 1);
      h.buf[h.buf.length - 1] = wave(h.phase) + (Math.random() - 0.5) * 0.08 * h.jitter;
    }
    const c = this.el.ecg, x = c.getContext('2d'), Wc = c.width, Hc = c.height;
    const col = h.shown < 110 ? '#3df25a' : h.shown < 140 ? '#ffd23a' : '#ff4a3a';
    x.clearRect(0, 0, Wc, Hc);
    x.strokeStyle = 'rgba(120,170,255,.12)'; x.lineWidth = 1;
    for (let gx = 0; gx < Wc; gx += 20) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, Hc); x.stroke(); }
    x.strokeStyle = col; x.lineWidth = 4; x.lineJoin = 'round';
    x.shadowColor = col; x.shadowBlur = 8;
    x.beginPath();
    for (let i = 0; i < h.buf.length; i++) {
      const px = (i / (h.buf.length - 1)) * Wc, py = Hc * 0.62 - h.buf[i] * Hc * 0.5;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.stroke(); x.shadowBlur = 0;
    this.el.bpm.textContent = `${Math.round(h.shown)} BPM`;
    this.el.bpm.style.color = h.shown < 110 ? '' : col;
  }

  // ---------- shaken bottle warning (follows the bottle) ----------
  shaken(level, fresh = false, sx = null, sy = null) {
    const e = this.el.shaken;
    if (level <= 0) { if (!e.classList.contains('settled')) { e.classList.remove('on'); if (this.said('shaken')) { this.say('shaken', ''); this.el.strip.classList.remove('bar'); } } return; }
    if (fresh) { e.classList.remove('settled'); e.classList.add('on'); restart(e, 'pop'); this.el.shakenT.textContent = 'SHAKEN!'; this.el.shakenS.textContent = 'tap the bottle to settle it'; }
    // (the tag over the bottle is not drawn any more: the warning, and how far it has settled, are in the message strip)
    clearTimeout(this.settleTimer);
    this.say('shaken', 'SHAKEN! Tap the bottle to settle it.', 3);
    this.el.strip.classList.add('bar'); this.el.strip.style.setProperty('--bar', level.toFixed(3));
    if (sx != null) { e.style.left = `${(sx * 100).toFixed(2)}%`; e.style.top = `${(sy * 100).toFixed(2)}%`; }
    this.el.shakenBar.style.width = `${(level * 100).toFixed(1)}%`;
  }
  shakenTap() { restart(this.el.shakenBar.parentElement, 'tap'); }
  settled() {
    const e = this.el.shaken;
    e.classList.add('settled');
    this.el.shakenT.textContent = 'SETTLED'; this.el.shakenS.textContent = 'safe to open';
    this.el.strip.classList.remove('bar'); this.say('shaken', 'Settled. Safe to open.', 3);
    clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => { e.classList.remove('on', 'settled'); this.say('shaken', ''); }, 1100);
  }

  // ---------- opening ----------
  // The opening. It waits behind its coupon (a browser plays no sound until you click, so the click comes first);
  // introPlay() then runs the ad. capUrl: the picture of the cap that JUST DRINK. is printed in ('' = plain words).
  intro(on, capUrl = '') {
    const el = this.el.intro;
    el.classList.toggle('on', on); el.classList.remove('play'); el.classList.toggle('gate', on);
    if (!on) return;
    const j = el.querySelector('.just');
    j.classList.toggle('cap', !!capUrl);
    if (capUrl) j.querySelector('img').src = capUrl;
    const b = el.querySelector('.burst1');
    fitBurst(b, b?.querySelector('.in'), 0.65, 0.08);      // (its inner points are at 33% of its width from the middle: see #intro .burst1)
  }
  // t: when each of the three lines starts to come down, in seconds from the click
  introPlay(t = [0.15, 0.95, 1.75]) {
    const el = this.el.intro;
    t.forEach((s, i) => el.style.setProperty(`--t${i + 1}`, `${s}s`));
    el.classList.remove('gate'); restart(el, 'play');
  }
  // the EARLY PROTOTYPE stamp from the opening, slapped on the screen by itself for a few seconds (the debug panel)
  protoStamp(seconds = 4) {
    const src = this.el.intro.querySelector('.proto');
    this._proto?.remove();
    const c = src.cloneNode(true); c.classList.add('peek');
    this.root.append(c); this._proto = c;
    clearTimeout(this._protoT);
    this._protoT = setTimeout(() => { c.remove(); if (this._proto === c) this._proto = null; }, seconds * 1000);
  }
  titleCard() {
    const t = this.el.titleCard;
    restart(t, 'show');
    clearTimeout(this.titleTimer);
    this.titleTimer = setTimeout(() => t.classList.remove('show'), 3400);
  }
  // DIOKO-KOLA's Y2K moment: the cash display flickers back to 00/00/00 for a few seconds, then returns. Only the
  // display: the money is all there, and anything that comes in meanwhile shows when it returns. False if the cash
  // sticker is not up yet, or is already doing it.
  y2k(seconds = 3) {
    if (this._y2k || !this.el.cashWrap.classList.contains('shown')) return false;
    this._y2k = true; this._cashLen = -1;
    this.el.cash.classList.add('y2k');
    setTimeout(() => { this._y2k = false; this._cashLen = -1; this.el.cash.classList.remove('y2k'); }, seconds * 1000);
    return true;
  }
  // stickers appear the first time they matter: cash, jet, letters
  reveal(name) {
    const el = { cash: this.el.cashWrap, jet: this.el.jet, letters: this.el.letters }[name];
    if (!el || el.classList.contains('shown')) return;
    el.classList.add('shown', 'slap');
    setTimeout(() => el.classList.remove('slap'), 600);
  }
  // Upright, in a round: a red paper arrow at the left or right edge for each moving target (or the fly) that is off the
  // screen, at its height. list: [{ side: -1 | 1, y: 0..1 }]
  edgeArrows(list) {
    let box = this._edge;
    if (!box) { box = this._edge = document.createElement('div'); box.id = 'edgeArrows'; this.root.appendChild(box); }
    while (box.children.length < list.length) box.appendChild(document.createElement('i'));
    [...box.children].forEach((e, i) => {
      const it = list[i];
      e.classList.toggle('on', !!it);
      if (!it) return;
      e.classList.toggle('r', it.side > 0);
      e.style.top = `${(Math.min(0.86, Math.max(0.1, it.y)) * 100).toFixed(1)}%`;
    });
  }
  // the pack panel slides up for a few seconds when something about the pack changes
  // (the six-pack no longer peeks up in the corner: it comes to the stage when there is a bottle to pick. See holdPack.)
  peekPack() {}

  // ---------- bladder gauge (left) ----------
  // level and incoming are 0..1; stage 0 calm, 1 bouncing leg, 2 urgent
  setBladder(level, incoming, stage, bottles, best) {
    const e = this.el;
    e.bFill.style.height = `${Math.min(1, level) * 100}%`;
    e.bIn.style.height = `${Math.min(1, level + incoming) * 100}%`;
    e.bPct.textContent = `${Math.min(100, Math.round(level * 100))}%`;
    e.bN.textContent = bottles;
    e.bBest.textContent = best ? `BEST ${best}` : 'BEST –';
    e.bladder.classList.toggle('warn', stage === 1);
    e.bladder.classList.toggle('urgent', stage >= 2);
    e.bladder.classList.toggle('ready', bottles > 0);
    e.bladder.classList.toggle('high', level > 0.8);      // (in a shooting round the card is the tube alone until then)
  }

  // full-screen "running to the bathroom" cover
  away(on, text = '', calm = false) {
    this.el.away.classList.toggle('on', on);
    this.el.away.classList.toggle('calm', calm);
    if (on && this.el.awayT.textContent !== text) this.el.awayT.textContent = text;
    if (on && text) restart(this.el.awayT, 'pop');
    if (!on) this.flush(null);
  }

  // ---------- the flush handle ----------
  // In the bathroom you flush by hand: press the handle and drag it down, and it turns about its round end. Past
  // catchDeg it catches (onCatch(n): n = 1 for the first time, 2 for the next...) and springs back by itself.
  // { jammed } shows it stuck part of the way down: it only wobbles (onTug when you try). null takes it away.
  // o: { catchDeg, hint (show the first-time line), jammed, size, onCatch, onTug }
  flush(o) {
    const el = this.el.flush, h = this.el.flushHandle;
    if (!o) { el.classList.remove('on'); this._flush = null; return; }
    const JAM = 37;
    const s = this._flush = { o, a: o.jammed ? JAM : 0, v: 0, drag: null, armed: true, n: 0, rest: o.jammed ? JAM : 0, last: performance.now() };
    el.style.setProperty('--size', o.size || 1);
    el.className = `on${o.jammed ? ' jammed' : ''}${o.hint ? ' hint' : ''}`;
    this.flushNote('');
    const show = () => { h.style.transform = `rotate(${s.a.toFixed(2)}deg)`; };
    show();
    const pivot = () => { const r = this.el.flushRig.getBoundingClientRect(); return { x: r.left, y: r.top }; };   // (the rig is a point: the handle's round end)
    const angleAt = (e) => { const p = pivot(); return Math.atan2(e.clientY - p.y, e.clientX - p.x) * 180 / Math.PI; };
    if (!this._flushWired) {
      this._flushWired = true;
      h.addEventListener('pointerdown', (e) => {
        const f = this._flush;
        if (!f || e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        try { h.setPointerCapture(e.pointerId); } catch { /* fine without */ }
        f.drag = { p0: angleAt(e), a0: f.a }; f.armed = true;
        el.classList.add('held'); el.classList.remove('hint');
        if (f.o.jammed) f.o.onTug?.();
      });
      h.addEventListener('pointermove', (e) => {
        const f = this._flush;
        if (!f?.drag) return;
        let d = angleAt(e) - f.drag.p0;
        d = ((d + 540) % 360) - 180;
        if (f.o.jammed) { f.a = f.rest + Math.max(-2.5, Math.min(3.5, d * 0.12)); return; }   // it gives a hair, no more
        const stop = (f.o.catchDeg || 60) + 5;
        let a = f.drag.a0 + d;
        if (a < 0) a *= 0.2;                                 // it does not go up
        f.a = Math.min(stop, a); f.v = 0;
        if (f.armed && f.a >= (f.o.catchDeg || 60)) {
          // it catches: let go of it, and it springs back by itself
          f.armed = false; f.drag = null; f.v = -260; f.n++;
          el.classList.remove('held'); restart(el, 'clunk');
          f.o.onCatch?.(f.n);
        }
      });
      const up = () => { const f = this._flush; if (f) f.drag = null; el.classList.remove('held'); };
      h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); h.addEventListener('lostpointercapture', up);
    }
    // the spring that carries it home (a little wobble as it gets there)
    const step = (now) => {
      if (this._flush !== s) return;
      const dt = Math.min(0.033, (now - s.last) / 1000); s.last = now;
      if (!s.drag) {
        const k = s.o.jammed ? 520 : 230, c = s.o.jammed ? 26 : 13;
        s.v += (-(s.a - s.rest) * k - s.v * c) * dt; s.a += s.v * dt;
      }
      show();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // the small line under the handle ('' takes it away)
  flushNote(text) {
    const n = this.el.flushNote;
    if (n.textContent !== text) { n.textContent = text; if (text) restart(n, 'in'); else n.classList.remove('in'); }
  }

  // ---------- proof of purchase stamps ----------
  // the STAMPS button under the prize panels: appears with your first stamp
  // the radio control: where the slider sits, and whether it is muted
  setMusic(vol, mute) {
    const e = this.el, off = !!mute || vol <= 0;
    e.music.classList.toggle('muted', off);
    e.musicBtn.title = this.words(off ? 'The radio is muted: click to turn it back on (M)' : 'Mute the radio (M)');
    if (this.settingsOpen) this.setSettings({ music: vol, mute: !!mute });
  }

  // ---------- the room remembers (js/damage.js) ----------
  // The bedroom damage meter, as a strip of HTML: in the settings menu, and on a round's card. At 100: TOTALLED.
  damageMeter(pct) {
    const p = Math.max(0, Math.min(100, Math.round(pct))), done = p >= 100;
    return `<div class="dmgMeter${done ? ' totalled' : ''}"><span class="lbl">${done ? 'BEDROOM: TOTALLED' : 'BEDROOM DAMAGE'}</span><span class="bar"><i style="width:${p}%"></i></span><b>${p}%</b></div>`;
  }
  setDamage(pct) {
    const slot = this.el.settings.querySelector('.dmgSlot'), html = this.damageMeter(pct);
    if (slot._html !== html) { slot.innerHTML = html; slot._html = html; }
  }
  // Mom's note, taped up on the wall for a few seconds after she has replaced something. momAt: where (the view's
  // fractions, from js/main.js every frame while it is up)
  momNote(text, hold = 4.5) {
    const e = this.el.mom;
    this.el.momText.textContent = text;
    e.style.setProperty('--r', `${(Math.random() * 6 - 4).toFixed(1)}deg`);
    e.classList.remove('out'); e.classList.add('on'); restart(e, 'in');
    clearTimeout(this._momT);
    this._momT = setTimeout(() => { e.classList.add('out'); this._momT = setTimeout(() => e.classList.remove('on', 'out'), 600); }, hold * 1000);
  }
  get momUp() { return this.el.mom.classList.contains('on'); }
  momAt(u, v) { const e = this.el.mom; e.style.left = `${(u * 100).toFixed(2)}%`; e.style.top = `${(v * 100).toFixed(2)}%`; }
  momHide() { clearTimeout(this._momT); this.el.mom.classList.remove('on', 'out'); }

  // ---------- the settings menu ----------
  // values: { master, music, tone, shake } 0..1, { mute, full } true or false, canFull: whether full screen is on offer
  settings(values = {}) {
    const s = this.el.settings;
    this.setSettings(values);
    if (this.settingsOpen) return;
    this.settingsOpen = true;
    torn(s.querySelector('.paper'), 0.8, 14);
    s.classList.add('on'); restart(s, 'pop');
    // while it is open the keyboard belongs to it: Esc or Enter shuts it, M still mutes, nothing else reaches the game
    this._setKey = (e) => {
      if (e.key === 'Escape' || (e.key === 'Enter' && !e.target?.closest?.('button'))) { e.stopPropagation(); e.preventDefault(); this.closeSettings(); }
      else if (e.key !== 'm' && e.key !== 'M') e.stopPropagation();
    };
    window.addEventListener('keydown', this._setKey, true);
  }
  setSettings(values = {}) {
    const s = this.el.settings;
    for (const inp of s.querySelectorAll('input[data-k]')) {
      const v = values[inp.dataset.k];
      if (v === undefined) continue;
      if (inp.type === 'checkbox') inp.checked = !!v;
      else { if (document.activeElement !== inp) inp.value = Math.round(v * 100); inp.parentElement.querySelector('b').textContent = `${Math.round(v * 100)}%`; }
    }
    if (values.mute !== undefined) s.classList.toggle('muted', !!values.mute);
    if (values.aim !== undefined) for (const inp of s.querySelectorAll('input[name="aimUp"]')) inp.checked = inp.value === values.aim;
    if (values.canFull !== undefined) s.querySelector('.chk.full').style.display = values.canFull ? '' : 'none';
    if (values.canBuzz !== undefined) s.querySelector('.chk.buzz').style.display = values.canBuzz ? '' : 'none';
  }
  closeSettings() {
    if (!this.settingsOpen) return;
    this.settingsOpen = false;
    this.el.settings.classList.remove('on', 'pop');
    window.removeEventListener('keydown', this._setKey, true);
    document.activeElement?.blur?.();
    this.onSettingsClosed?.();
  }
  // the TAPES tag (touch screens): how many cassettes you own, whether the boom box is off, and whether to show it at all
  setTapes(n, total, shown, off = false) {
    const b = this.el.tapeBtn, key = `${n}/${total}|${shown ? 1 : 0}${off ? 1 : 0}`;
    if (this._tapeKey === key) return;
    this._tapeKey = key;
    this.el.tapeN.textContent = `${n}/${total}`;
    b.classList.toggle('shown', !!shown); b.classList.toggle('off', !!off);
  }
  tapeBump() { const b = this.el.tapeBtn; if (b) restart(b, 'bump'); }
  // the VAULT button: how much of the collection is on display (a point each for bronze, silver and gold), once there is any
  setVault(n, total, shown) {
    const b = this.el.vaultBtn, key = `${n}/${total}|${shown ? 1 : 0}`;
    if (!b || this._vaultKey === key) return;
    const grew = this._vaultN !== undefined && n > this._vaultN;
    this._vaultKey = key; this._vaultN = n;
    this.el.vaultN.textContent = `${n}/${total}`;
    if (shown && !b.classList.contains('shown')) { b.classList.add('shown', 'slap'); setTimeout(() => b.classList.remove('slap'), 600); }
    else if (grew) restart(b, 'bump');
    if (!shown) b.classList.remove('shown');
  }
  vaultBump() { const b = this.el.vaultBtn; if (b) restart(b, 'bump'); }
  setStamps(n, total) {
    this.el.stampN.textContent = `${n}/${total}`;
    const b = this.el.stampBtn;
    if (n > 0 && !b.classList.contains('shown')) { b.classList.add('shown', 'slap'); setTimeout(() => b.classList.remove('slap'), 600); }
    else if (n > 0 && this._stampN !== undefined && n !== this._stampN) restart(b, 'bump');
    if (n <= 0) b.classList.remove('shown');
    this._stampN = n;
  }
  // A stamp earned: it slams down in the middle of the screen, sits there a moment, then shrinks away into the STAMPS
  // button. hold = seconds it sits, size = how big (1 = usual), y = where its middle is down the screen (0 top, 1 bottom).
  // onLand runs as it hits (the shake), onArrive as it reaches the button. It never takes a click: the game goes on under it.
  // The same slam announces a cassette: head = the small line on top, line = the one underneath, badge = what is drawn
  // in place of the ink stamp, to() = where it flies off to ({ x, y } in page pixels) instead of the STAMPS button.
  stampSlam({ name, kind = 'discovery', reward = '', n = 0, total = 0, hold = 1.5, size = 1, y = 0.36, onLand = null, onArrive = null, head = 'STAMP EARNED!', line = null, badge = '', to = null, cls = '' }) {
    const d = document.createElement('div');
    d.className = `stampSlam ${kind} ${cls}`;
    d.innerHTML = `<i class="ring"></i><div class="paper"></div>${badge ? `<div class="bdg">${badge}</div>` : `<div class="ink"><b>★</b><span>${INK_WORD[kind] || 'STAMPED'}</span></div>`}`
      + `<div class="tx"><span class="k">${head}</span><b class="nm">${name}</b><span class="s">${line ?? [reward, `${n} OF ${total}`, this.minHit ? 'TAP STAMPS TO SEE' : 'BOOKLET: B'].filter(Boolean).join(' · ')}</span></div>`;
    d.style.setProperty('--r', `${(Math.random() * 7 - 3.5).toFixed(1)}deg`);
    d.style.setProperty('--size', size);
    d.style.top = `${y * 100}%`;
    this.el.stampSlams.appendChild(d);
    torn(d.querySelector('.paper'), 1.2, 11);
    setTimeout(() => onLand?.(), SLAM_MS);
    setTimeout(() => {
      // off to the booklet: it shrinks toward the STAMPS button
      const a = d.getBoundingClientRect(), b = this.el.stampBtn.getBoundingClientRect();
      const p = to?.() || { x: b.left + b.width / 2, y: b.top + b.height / 2 };
      d.style.setProperty('--dx', `${(p.x - a.left - a.width / 2).toFixed(1)}px`);
      d.style.setProperty('--dy', `${(p.y - a.top - a.height / 2).toFixed(1)}px`);
      d.classList.add('fly');
      setTimeout(() => { d.remove(); onArrive?.(); }, 430);
    }, SLAM_MS + hold * 1000);
  }
  // The booklet. list: [{ id, name, text, kind, hidden, at (when it was stamped, 0 = not yet), reward, have, need, frac, counted }]
  // tally: { rows: [[label, value]], brands: [[name, this pack, this sitting]] }: the sitting's totals and the brand by
  // brand counts, which used to be on the pack receipt
  booklet({ list = [], showHidden = false, notes = null, tally = null } = {}) {
    const date = (ms) => new Date(ms).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    const tilt = (id) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997; return (h % 17) - 8; };   // each stamp sits a little crooked, always the same way
    const slot = (o) => {
      const secret = o.hidden && !o.at && !showHidden;
      const cls = o.at ? 'got' : secret ? 'secret' : 'locked';
      const bar = !o.at && !secret && o.counted ? `<div class="pr"><div class="pg"><i style="width:${Math.round(o.frac * 100)}%"></i></div><span class="ct">${fmtInt(o.have)} / ${fmtInt(o.need)}</span></div>` : '';
      const note = o.at ? `STAMPED ${date(o.at).toUpperCase()}${o.reward ? ` · ${o.reward}` : ''}` : secret ? '' : o.reward ? `REWARD: ${o.reward}` : '';
      const tip = secret ? '? ? ?\nA secret stamp. Keep drinking.' : `${o.name}\n${o.text}${!o.at && o.counted ? `\n${fmtInt(o.have)} of ${fmtInt(o.need)}` : ''}${note ? `\n${note}` : ''}`;
      return `<div class="slot ${cls} ${o.kind}" style="--r:${tilt(o.id)}deg" data-tip="${String(tip).replace(/<[^>]*>/g, '').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">`
        + `<div class="box">${o.at ? `<div class="ink"><b>★</b><span>${INK_WORD[o.kind] || 'STAMPED'}</span></div>` : `<span>${secret ? '?' : 'PLACE<br>STAMP<br>HERE'}</span>`}</div>`
        + `<div class="tx"><b class="nm">${secret ? '? ? ?' : o.name}${o.hidden && !secret ? '<small>SECRET</small>' : ''}</b>`
        + `<span class="ds">${secret ? 'A secret stamp. Keep drinking.' : o.text}</span>${bar}${note ? `<span class="rw">${note}</span>` : ''}</div></div>`;
    };
    const got = list.filter((o) => o.at).length;
    this.el.bookCount.innerHTML = `<b>${got}</b> OF ${list.length} STAMPED`;
    this.el.bookPages.innerHTML = Object.keys(PAGE).map((kind) => {
      const of = list.filter((o) => o.kind === kind);
      if (!of.length) return '';
      return `<section class="${kind}"><h3>${PAGE[kind][0]} <small>${PAGE[kind][1]}</small><span>${of.filter((o) => o.at).length} / ${of.length}</span></h3><div class="grid">${of.map(slot).join('')}</div></section>`;
    }).join('') + this._notes(notes, tilt) + this._tally(tally);
    const b = this.el.booklet;
    torn(b.querySelector('.paper'), 0.8, 14);
    if (!this.bookletOpen) {
      this.bookletOpen = true;
      b.classList.add('on'); restart(b, 'pop');
      fitBurst(b.querySelector('.burst'), b.querySelector('.burst .in'), 0.7, 0.08);
      this.el.bookPages.scrollTop = 0;
      // while it is open the keyboard belongs to it: Esc or B shuts it, nothing else gets through to the game
      this._bookKey = (e) => {
        if (e.key === 'Escape' || e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); this.closeBooklet(); }
        else if (e.key !== 'b' && e.key !== 'B' && e.key !== 'Tab') e.stopPropagation();
      };
      window.addEventListener('keydown', this._bookKey, true);
    }
  }
  // NOTES FROM THE PLANT: the cap writer's story, one liner per beat in the order they come, the ones not found yet
  // left blank. notes: [{ id, found, lines }] or nothing (no page).
  _notes(notes, tilt) {
    if (!notes || !notes.length) return '';
    const safe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const liner = (n, i) => `<div class="liner ${n.found ? `got ${n.size === 'big' ? 'big' : ''}` : ''}" style="--r:${tilt(n.id) * 0.7}deg"><i>${i + 1}</i><p>${n.found ? n.lines.map(safe).join('<br>') : ''}</p></div>`;
    return `<section class="notes"><h3>NOTES FROM THE PLANT <small>somebody writes these</small><span>${notes.filter((n) => n.found).length} / ${notes.length}</span></h3><div class="liners">${notes.map(liner).join('')}</div></section>`;
  }
  _tally(t) {
    if (!t || !(t.rows?.length || t.brands?.length)) return '';
    const safe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const rows = (t.rows || []).map(([a, b]) => `<tr><td>${safe(a)}</td><td></td><td>${safe(b)}</td></tr>`).join('');
    const brands = (t.brands || []).length ? `<tr class="th"><td>BRAND BY BRAND</td><td>THIS PACK</td><td>THIS SITTING</td></tr>` + t.brands.map(([n, a, b]) => `<tr><td>${safe(n)}</td><td>${safe(a)}</td><td>${safe(b)}</td></tr>`).join('') : '';
    return `<section class="tally"><h3>THIS SITTING <small>what you have been up to</small></h3><table>${rows}${brands}</table></section>`;
  }
  closeBooklet() {
    if (!this.bookletOpen) return;
    this.bookletOpen = false;
    this.el.booklet.classList.remove('on', 'pop');
    window.removeEventListener('keydown', this._bookKey, true);
  }

  // A big card in the middle: kicker line, big title, a stamp, rows of [label, a, b], one button.
  showCard({ kicker = '', big = '', stamp = '', rows = [], fine = '', button = 'OK ▶', onContinue = () => {} }) {
    const card = this.el.card;
    clearTimeout(this.cardTimer);
    card.classList.remove('out', 'mini');
    this.el.cardHead.innerHTML = `<div class="k">${kicker}</div><div class="big">${big}</div>${stamp ? `<div class="stamp">${stamp}</div>` : ''}`;
    this.el.cardRows.innerHTML = rows.map((r, i) => r.wide ? `<tr class="wide"><td colspan="3">${r[0]}</td></tr>`       // (wide: one line of text across the card)
      : `<tr class="${r.th ? 'th' : ''}${r.bad ? ' bad' : ''}"><td>${r[0]}</td><td>${r[1] ?? ''}</td><td>${r[2] ?? ''}</td></tr>`).join('')
      + (fine ? `<tr class="fineRow"><td colspan="3">${fine}</td></tr>` : '');
    this.el.cardBtn.textContent = button;
    torn(card.querySelector('.paper'), 1.2, 12);
    card.classList.add('on'); restart(card, 'pop');
    const done = () => {
      card.classList.remove('on');
      window.removeEventListener('keydown', key);
      this.el.cardBtn.onclick = null;
      onContinue();
    };
    const key = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); done(); } };
    this.el.cardBtn.onclick = done;
    setTimeout(() => window.addEventListener('keydown', key), 400);   // don't let a held key skip it
  }

  // ---------- the pack receipt ----------
  // It comes up on the stage, alone, and waits to be dismissed (the six-pack arrives after it). Short: this pack's
  // bottles, slips, foam-overs, average time and stamps, your order, and the next three stamps. The session's own
  // totals and the brand by brand counts are in the stamp booklet (see booklet: tally).
  showStats(d, onContinue) {
    const mini = false;
    this.el.cardHead.innerHTML = `<div class="k">SIX-PACK #${d.pack}</div><div class="big">DONE!</div>`;
    const rows = [
      ['Bottles opened', '', d.packOpened],
      ['Slips', '', d.packSlips],
      ['Foam-overs', '', d.packFoam],
      ['Average time', '', `${d.avg.toFixed(1)} s`],
      ...(d.stamps ? [['Stamps earned', '', d.stamps[0]]] : []),
    ];
    // the three stamps you are closest to: name, what it takes, and how far along you are
    const goals = (d.goals || []).map((o) => `<tr class="goal"><td colspan="2"><b>${o.name}</b><span>${o.text}</span></td><td>${o.counted ? `${fmtInt(o.have)} / ${fmtInt(o.need)}` : '<i></i>'}</td></tr>`).join('');
    this.el.cardRows.innerHTML = rows.map((r) => `<tr><td colspan="2">${r[0]}</td><td>${r[2]}</td></tr>`).join('')
      + (d.watched ? `<tr class="watched" hidden><td>${d.watched.label}</td><td></td><td>${d.watched.text}</td></tr>` : '')
      + (d.order ? `<tr class="fineRow"><td colspan="3">Your order: ${d.order}</td></tr>` : '')
      + (goals ? `<tr class="th goalsHead"><td colspan="3">NEXT STAMPS <small>(booklet: B)</small></td></tr>${goals}` : '');
    // (the cap writer: a row that has no business being there turns up for a moment, then the card is as it was)
    clearTimeout(this._watchA); clearTimeout(this._watchB);
    if (d.watched) {
      const row = () => this.el.cardRows.querySelector('tr.watched');
      this._watchA = setTimeout(() => { const r = row(); if (r) r.hidden = false; }, 1400);
      this._watchB = setTimeout(() => row()?.remove(), 1400 + d.watched.seconds * 1000);
    }
    this.el.cardBtn.textContent = 'NEXT SIX-PACK ▶';
    torn(this.el.card.querySelector('.paper'), 1.2, 12);
    const card = this.el.card;
    clearTimeout(this.cardTimer);
    card.classList.remove('out', 'mini');
    card.classList.add('on', 'receipt'); restart(card, 'pop');
    const done = () => {
      card.classList.remove('receipt');
      card.classList.remove('on');
      window.removeEventListener('keydown', key);
      this.el.cardBtn.onclick = null;
      onContinue();
    };
    const key = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); done(); } };
    this.el.cardBtn.onclick = done;
    window.addEventListener('keydown', key);
  }
}
