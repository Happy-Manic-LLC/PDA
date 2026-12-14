// Feedback from players, and what is coming (Settings > FEEDBACK, Settings > WHAT'S COMING).
//
// The card: a mail-in reply card from the catalogue, two tabs. TELL US (fun, laughs, the boring bits, would you play
// again, anything else) and REPORT A BUG (what happened, what you were doing, can you make it happen again). Both take
// an optional name or email. Every answer carries the details we would otherwise have to ask for: version, desktop or
// phone, browser, screen, bottles opened, the act, how long this visit has run, and for a bug the last 20 lines of the
// browser console.
//
// Where it goes: config/feedback.json names a Google Form and the entry id of each of its fields (its _help says how to
// find them). With no form there, SEND copies the answers as plain text for the tester to paste to Joe instead.
//
// The flyer: a coming-soon flyer from the bottling company. Its last line opens the card.
import { VERSION_TAG } from './version.js';

// ---------- the browser console, kept for bug reports ----------
// Every console line (and any error the page throws) goes in a short list as well as to the console itself.
const TAIL = [], KEEP = 40;
const str = (a) => {
  if (typeof a === 'string') return a;
  if (a instanceof Error) return `${a.name}: ${a.message}`;
  try { return JSON.stringify(a); } catch { return String(a); }
};
function note(level, args) {
  try {
    const text = args.map(str).join(' ').replace(/%c/g, '').replace(/\s+/g, ' ').trim().slice(0, 300);
    TAIL.push(`[${(performance.now() / 1000).toFixed(1)}s ${level}] ${text}`);
    if (TAIL.length > KEEP) TAIL.splice(0, TAIL.length - KEEP);
  } catch { /* the list must never break the game */ }
}
for (const k of ['log', 'info', 'warn', 'error', 'debug']) {
  const f = console[k];
  if (typeof f === 'function') console[k] = function (...a) { note(k, a); return f.apply(this, a); };
}
addEventListener('error', (e) => note('error', [`${e.message || 'error'} (${String(e.filename || '').split('/').pop()}:${e.lineno || 0})`]));
addEventListener('unhandledrejection', (e) => note('error', ['unhandled promise:', e.reason?.stack || e.reason]));
export const consoleTail = (n = 20) => TAIL.slice(-n);

// ---------- where answers go ----------
// one field of the form each (config/feedback.json gives each its entry id), in the form's order
const FIELDS = ['type', 'fun', 'laughed', 'boring', 'again', 'more', 'what', 'before', 'repeat', 'contact', 'details'];
// the same answers as plain text, for when there is no form
const LABELS = [['fun', 'How fun so far'], ['laughed', 'What made you laugh'], ['boring', 'Boring or confusing'], ['again', 'Play again'],
  ['more', 'Anything else'], ['what', 'What happened'], ['before', 'Just before'], ['repeat', 'Can make it happen again'], ['contact', 'Reply to']];
let CFG = { formUrl: '', fields: {} };
async function loadCfg() {
  try {
    const r = await fetch(`config/feedback.json?v=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    CFG = { formUrl: String(j.formUrl || ''), fields: j.fields || {} };
  } catch (e) { console.warn('config/feedback.json did not load: the feedback card copies its answers instead.', e); }
  return CFG;
}
// a Google Form's address, as its viewform, pre-filled or formResponse link: where the answers are posted ('' = none)
export function postUrl(u) {
  u = String(u || '').trim();
  if (!u) return '';
  const m = u.match(/docs\.google\.com\/forms\/(?:u\/\d+\/)?d\/e\/([\w-]+)/);
  if (m) return `https://docs.google.com/forms/d/e/${m[1]}/formResponse`;
  return '';
}
const entry = (v) => { const m = String(v || '').match(/(\d+)/); return m ? `entry.${m[1]}` : ''; };

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* not allowed here: the old way */ }
  try {
    const t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.append(t); t.select();
    const ok = document.execCommand('copy'); t.remove(); return !!ok;
  } catch { return false; }
}

// ---------- the details that come with every answer ----------
export function browserName() {
  const u = navigator.userAgent;
  const pick = (re, name) => { const m = u.match(re); return m ? `${name} ${m[1]}` : ''; };
  const b = pick(/Edg[A-Za-z]*\/(\d+)/, 'Edge') || pick(/OPR\/(\d+)/, 'Opera') || pick(/SamsungBrowser\/(\d+)/, 'Samsung Internet')
    || pick(/Firefox\/(\d+)/, 'Firefox') || pick(/FxiOS\/(\d+)/, 'Firefox') || pick(/CriOS\/(\d+)/, 'Chrome') || pick(/Chrome\/(\d+)/, 'Chrome')
    || pick(/Version\/(\d+(?:\.\d+)?).*Safari/, 'Safari') || 'an unknown browser';
  const os = /iPhone|iPod/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows'
    : /Mac OS X/.test(u) ? (navigator.maxTouchPoints > 1 ? 'iPad' : 'Mac') : /CrOS/.test(u) ? 'ChromeOS' : /Linux/.test(u) ? 'Linux' : '';
  return os ? `${b} on ${os}` : b;
}
const mins = (s) => { s = Math.round(s); const m = Math.floor(s / 60); return m ? `${m} min ${s % 60} s` : `${s} s`; };

// a bottle cap drawn with its crimp (the rating)
function crimp(n = 21, inner = 0.9) {
  const p = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? inner : 1;
    p.push(`${(50 + Math.sin(a) * 50 * r).toFixed(2)}% ${(50 - Math.cos(a) * 50 * r).toFixed(2)}%`);
  }
  return `polygon(${p.join(',')})`;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------- the card and the flyer ----------
// root: the HUD. o.info() = { device, bottles, act }; o.onSent(kind, how) after an answer goes (how: form or copy);
// o.say(text) puts a line in the message strip; o.sound(name) for the stamp and the clicks; o.touch() = a finger.
export class Feedback {
  constructor(root, o = {}) {
    this.o = o; this.tab = 'tell'; this.fun = 0; this.cardOpen = false; this.flyerOpen = false; this.done = false; this.typing = false;
    const caps = [1, 2, 3, 4, 5].map((n) => `<button class="cap" data-n="${n}" aria-label="${n} of 5"><i></i></button>`).join('');
    const pick = (f, opts) => `<div class="pick" data-f="${f}">${opts.map((t) => `<button data-v="${t}">${t.toUpperCase()}</button>`).join('')}</div>`;
    const ask = (n, label, f, rows = 2) => `<label class="q"><span><em>${n}.</em> ${label}</span><textarea rows="${rows}" data-f="${f}" maxlength="2000" spellcheck="true"></textarea></label>`;
    root.insertAdjacentHTML('beforeend', `
      <div id="reply">
        <div class="card">
          <div class="tabs"><button data-tab="tell">TELL US</button><button data-tab="bug">REPORT A BUG</button></div>
          <div class="face">
            <div class="top">
              <div class="brm"><b>BUSINESS REPLY CARD</b><small>FIRST-CLASS MAIL &nbsp; PERMIT NO. 7 &nbsp; YOUR ROOM</small></div>
              <div class="post">NO POSTAGE<br>NECESSARY<small>IF MAILED<br>FROM YOUR ROOM</small></div>
            </div>
            <div class="body">
              <section data-tab="tell">
                <div class="q rate"><span><em>1.</em> How fun is it so far?</span><div class="caps">${caps}</div></div>
                ${ask(2, 'What made you laugh?', 'laughed')}
                ${ask(3, 'What was boring or confusing?', 'boring')}
                <div class="q"><span><em>4.</em> Would you play again?</span>${pick('again', ['Yes', 'Maybe', 'No'])}</div>
                ${ask(5, 'Anything else?', 'more')}
              </section>
              <section data-tab="bug">
                ${ask(1, 'What happened?', 'what', 3)}
                ${ask(2, 'What were you doing just before?', 'before')}
                <div class="q"><span><em>3.</em> Can you make it happen again?</span>${pick('repeat', ['Yes', 'No', "Didn't try"])}</div>
              </section>
              <label class="q contact"><span>Your name or email, if you want a reply <small>(you can leave it blank)</small></span><textarea rows="1" data-f="contact" maxlength="200" autocomplete="email" spellcheck="false"></textarea></label>
              <div class="fine">Sent with it, so we can find the problem: the game version, phone or computer, browser, screen size, bottles opened, the act and how long you have played today<span class="bugOnly">, and the last 20 lines of the browser console</span>. <button class="peek">See it</button></div>
              <pre class="details"></pre>
              <textarea class="copybox" readonly></textarea>
            </div>
            <div class="foot"><button class="back">◀ BACK</button><span class="msg"></span><button class="send">SEND ▶</button></div>
            <div class="rcv"><b>RECEIVED</b><small></small></div>
          </div>
        </div>
      </div>
      <div id="flyer">
        <div class="sheet">
          <div class="burst"><div class="in">COMING<br>SOON!</div></div>
          <div class="from">A NOTICE FROM THE PLEASE DRINK AGAIN BOTTLING CO.</div>
          <h2>YOU ARE PLAYING <span>THE FOUNDATION.</span></h2>
          <p class="lead">This is the early, somewhat sane version. The bottles, the caps and the room are the start. Coming later:</p>
          <ul>
            <li><b>MORE BOTTLES.</b> New brands, stranger flavours, cans and screw-tops.</li>
            <li><b>BIGGER WEAPONS.</b> From bottle caps to things that should not be sold to children.</li>
            <li><b>MORE TO BUY.</b> Prizes that do worse things to your room.</li>
            <li><b>THE WORLD.</b> Your room is just the beginning. Eventually you will blow up all of it.</li>
          </ul>
          <img class="jet" src="assets/img/prizes/fighter-jet.webp" alt="" draggable="false">
          <p class="last">Things will get more explosive. Tell us what you want first: <button class="fb">FEEDBACK</button></p>
          <div class="foot"><span class="ver">EARLY PROTOTYPE &nbsp;·&nbsp; ${VERSION_TAG}</span><button class="back">BACK ▶</button></div>
        </div>
      </div>`);
    const R = this.el = root.querySelector('#reply'), F = this.flyer = root.querySelector('#flyer');
    this.card = R.querySelector('.card');
    this.f = {};
    for (const t of R.querySelectorAll('[data-f]')) this.f[t.dataset.f] = t;
    for (const b of R.querySelectorAll('.cap i')) b.style.clipPath = crimp();
    F.style.setProperty('--crimp', crimp(18, 0.88));
    F.querySelector('.burst').style.clipPath = crimp(13, 0.74);
    // pages of their own: nothing on them reaches the desk
    for (const el of [R, F]) for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'click', 'wheel', 'touchstart']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    R.addEventListener('pointerdown', (e) => { if (e.target === R) this.close(); });
    F.addEventListener('pointerdown', (e) => { if (e.target === F) this.closeFlyer(); });
    for (const b of R.querySelectorAll('.tabs button')) b.addEventListener('click', () => this.setTab(b.dataset.tab));
    for (const b of R.querySelectorAll('.cap')) {
      b.addEventListener('click', () => { if (this.done) return; this.fun = this.fun === +b.dataset.n ? 0 : +b.dataset.n; this._caps(); this.o.sound?.('cap'); });
      b.addEventListener('pointerenter', () => this._caps(+b.dataset.n));
      b.addEventListener('pointerleave', () => this._caps());
    }
    for (const p of R.querySelectorAll('.pick')) {
      for (const b of p.querySelectorAll('button')) b.addEventListener('click', () => {
        if (this.done) return;
        const on = b.classList.contains('on');
        for (const x of p.querySelectorAll('button')) x.classList.remove('on');
        if (!on) b.classList.add('on');
        this.o.sound?.('tick');
      });
    }
    R.querySelector('.peek').addEventListener('click', () => { const d = R.querySelector('.details'); d.textContent = this.details(); R.classList.toggle('peeking'); });
    R.querySelector('.back').addEventListener('click', () => this.close());
    R.querySelector('.send').addEventListener('click', () => (this.done ? this.reset() : this.send()));
    for (const t of R.querySelectorAll('textarea[data-f]')) t.addEventListener('input', () => { if (!this.done) this.msg(''); });
    F.querySelector('.back').addEventListener('click', () => this.closeFlyer());
    F.querySelector('.fb').addEventListener('click', () => { this.closeFlyer(true); this.open('tell'); });
    // While either is open the keyboard is theirs: Esc goes back, and nothing reaches the game or the settings menu
    // (typed letters still land in the box being typed in).
    addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') { e.preventDefault(); if (this.cardOpen) this.close(); else this.closeFlyer(); }
    }, true);
    // A phone's keyboard comes up over the bottom of the screen: while you type, the card shows only the question being
    // answered, at the top of what is left of the screen.
    R.addEventListener('focusin', (e) => { if (e.target.matches('textarea[data-f]')) this._typing(e.target); });
    R.addEventListener('focusout', () => setTimeout(() => { if (!R.contains(document.activeElement) || !document.activeElement?.matches?.('textarea[data-f]')) this._typing(null); }, 60));
    window.visualViewport?.addEventListener('resize', () => this._place());
    window.visualViewport?.addEventListener('scroll', () => this._place());
    this.setTab('tell');
    loadCfg();
  }
  get isOpen() { return this.cardOpen || this.flyerOpen; }

  // ---------- the card ----------
  open(tab) {
    if (this.flyerOpen) this.closeFlyer(true);
    if (this.done) this.reset();
    if (tab) this.setTab(tab);
    this.cardOpen = true;
    this.el.classList.add('on'); this._restart(this.el, 'pop');
    this.el.classList.remove('peeking');
    loadCfg();
  }
  close() {
    if (!this.cardOpen) return;
    document.activeElement?.blur?.();
    this._typing(null);
    this.cardOpen = false;
    this.el.classList.remove('on', 'pop');
  }
  setTab(tab) {
    this.tab = tab === 'bug' ? 'bug' : 'tell';
    this.el.dataset.tab = this.tab;
    for (const b of this.el.querySelectorAll('.tabs button')) b.classList.toggle('on', b.dataset.tab === this.tab);
    if (!this.done) this.msg('');
    if (this.el.classList.contains('peeking')) this.el.querySelector('.details').textContent = this.details();
  }
  _caps(hover = 0) {
    const n = hover || this.fun;
    for (const b of this.el.querySelectorAll('.cap')) { b.classList.toggle('on', +b.dataset.n <= n); b.classList.toggle('hover', !!hover); }
  }
  _picked(f) { return this.el.querySelector(`.pick[data-f="${f}"] button.on`)?.dataset.v || ''; }
  msg(text, kind = '') { const m = this.el.querySelector('.msg'); m.textContent = text; m.dataset.kind = kind; }
  _restart(el, c) { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }

  // what was written, by the form's fields
  // (one key per field of the form; the other tab's keys stay empty)
  answers() {
    const v = (k) => this.f[k].value.trim();
    const contact = v('contact');
    if (this.tab === 'bug') {
      const what = v('what'), before = v('before'), repeat = this._picked('repeat');
      if (!what) return { ok: false, why: 'Tell us what happened first.' };
      return { ok: true, kind: 'bug', type: 'BUG', what, before, repeat, contact };
    }
    const fun = this.fun ? String(this.fun) : '', laughed = v('laughed'), boring = v('boring'), again = this._picked('again'), more = v('more');
    if (!fun && !laughed && !boring && !again && !more) return { ok: false, why: 'Fill in something first. Anything.' };
    return { ok: true, kind: 'tell', type: 'FEEDBACK', fun, laughed, boring, again, more, contact };
  }
  details(kind = this.tab) {
    const i = this.o.info?.() || {};
    const sc = `${innerWidth}x${innerHeight} window, ${screen.width}x${screen.height} screen, x${(devicePixelRatio || 1).toFixed(2).replace(/\.?0+$/, '')} pixels`;
    const lines = [
      `VERSION: ${VERSION_TAG}`,
      `DEVICE: ${i.device || (this.o.touch?.() ? 'phone' : 'desktop')}`,
      `BROWSER: ${browserName()}`,
      `SCREEN: ${sc}`,
      `BOTTLES OPENED: ${i.bottles ?? '?'}`,
      `ACT: ${i.act ?? '?'}`,
      `SESSION: ${mins(performance.now() / 1000)}`,
      `PAGE: ${location.host || 'file'}`,
    ];
    if (kind === 'bug' && i.extra?.length) lines.push(...i.extra);
    if (kind === 'bug') { const t = consoleTail(20); lines.push(`CONSOLE (last ${t.length} lines):`, ...(t.length ? t : ['(nothing)'])); }
    return lines.join('\n');
  }
  plain(a, details) {
    const L = [`PLEASE DRINK AGAIN: ${a.kind === 'bug' ? 'A BUG' : 'FEEDBACK'}`, ''];
    for (const [k, label] of LABELS) if (a[k]) L.push(`${label}: ${a[k]}${k === 'fun' ? ' of 5' : ''}`);
    L.push('', '---', details);
    return L.join('\n');
  }
  async send() {
    if (this.sending) return;
    const a = this.answers();
    if (!a.ok) { this.msg(a.why, 'warn'); this.o.sound?.('nope'); return; }
    const details = this.details(a.kind), text = this.plain(a, details);
    const btn = this.el.querySelector('.send');
    this.sending = true; btn.disabled = true;
    try {
      const cfg = await loadCfg(), url = postUrl(cfg.formUrl);
      if (url) {
        const body = new URLSearchParams(), vals = { ...a, details };
        for (const k of FIELDS) { const id = entry(cfg.fields?.[k]); if (id && vals[k]) body.append(id, vals[k]); }
        try {
          // (Google sends nothing back that a page may read: no error is as good as it gets)
          await fetch(url, { method: 'POST', mode: 'no-cors', body });
          this.received(a.kind); this.o.onSent?.(a.kind, 'form');
          return;
        } catch (e) {
          console.warn('the feedback did not go through', e);
          const ok = await copyText(text);
          if (ok) { this.msg('It did not go through. Copied instead: paste it to Joe.', 'warn'); this.o.onSent?.(a.kind, 'copy'); }
          else this._copyBox(text, 'It did not go through. Copy this and paste it to Joe.');
          return;
        }
      }
      const ok = await copyText(text);
      if (ok) { this.msg('Copied. Paste it to Joe.', 'ok'); this.o.sound?.('tick'); this.o.onSent?.(a.kind, 'copy'); }
      else { this._copyBox(text, 'Copy this and paste it to Joe.'); this.o.onSent?.(a.kind, 'copy'); }
    } finally { this.sending = false; btn.disabled = false; }
  }
  // the copy did not take (an http page on a phone, say): the text itself, selected, to copy by hand
  _copyBox(text, why) {
    const c = this.el.querySelector('.copybox');
    c.value = text; this.el.classList.add('copying'); this.msg(why, 'warn');
    setTimeout(() => { c.focus(); c.select(); }, 50);
  }
  received(kind) {
    this.done = true;
    const R = this.el;
    R.classList.add('done'); R.classList.remove('peeking', 'copying');
    const d = new Date();
    R.querySelector('.rcv small').textContent = `${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()}  ·  ${kind === 'bug' ? 'BUGS DEPT.' : 'LISTENING DEPT.'}`;
    this._restart(R.querySelector('.rcv'), 'slam');
    for (const t of R.querySelectorAll('textarea[data-f]')) t.readOnly = true;
    R.querySelector('.send').textContent = 'ANOTHER ONE ▶';
    this.msg('');
    this.o.sound?.('stamp');
    this.o.say?.('Thanks. Management will ignore this personally.');
  }
  // a clean card
  reset() {
    const R = this.el;
    this.done = false; this.fun = 0; this._caps();
    R.classList.remove('done', 'copying', 'peeking');
    R.querySelector('.rcv').classList.remove('slam');
    for (const t of R.querySelectorAll('textarea[data-f]')) { t.value = ''; t.readOnly = false; }
    for (const b of R.querySelectorAll('.pick button')) b.classList.remove('on');
    R.querySelector('.send').textContent = 'SEND ▶';
    this.msg('');
  }
  // for the debug panel: a filled-in card, sent the way a player's would be
  fillTest(kind = 'tell') {
    if (this.done) this.reset();
    this.setTab(kind);
    if (kind === 'bug') {
      this.f.what.value = 'TEST: the debug panel sent this. Nothing happened.';
      this.f.before.value = 'Pressing a button in the debug panel.';
      this.el.querySelector('.pick[data-f="repeat"] button')?.classList.add('on');
    } else {
      this.fun = 4; this._caps();
      this.f.laughed.value = 'TEST: the debug panel sent this.';
      this.f.boring.value = 'Nothing. It is a test.';
      this.el.querySelector('.pick[data-f="again"] button')?.classList.add('on');
      this.f.more.value = 'TEST: anything else goes here.';
    }
    this.f.contact.value = 'TEST (no reply needed)';
  }

  // the phone's keyboard: the question being answered, alone, in the part of the screen the keyboard leaves
  _typing(t) {
    const R = this.el, on = !!t && !!this.o.touch?.();
    for (const q of R.querySelectorAll('.q.focus')) q.classList.remove('focus');
    if (on) t.closest('.q')?.classList.add('focus');
    const was = this.typing;
    this.typing = on;
    this._place();
    if (was && !on) dispatchEvent(new Event('resize'));     // (main.js holds the screen still while the keyboard is up: let it catch up)
    if (on) setTimeout(() => this._place(), 400);       // (the keyboard is still coming up)
  }
  // (only while the keyboard is up: put down with the box still chosen, the whole card comes back)
  _place() {
    const c = this.card, vv = window.visualViewport;
    const up = this.typing && (!vv || vv.height < innerHeight * 0.85);
    this.el.classList.toggle('typing', up);
    if (!up) { c.style.top = c.style.maxHeight = ''; return; }
    const fr = this.el.getBoundingClientRect();
    const top = (vv ? vv.offsetTop : 0) - fr.top, h = vv ? vv.height : innerHeight * 0.5;
    c.style.top = `${Math.max(0, top) + 4}px`;
    c.style.maxHeight = `${Math.max(80, h - 8)}px`;
  }

  // ---------- the flyer ----------
  openFlyer() {
    if (this.cardOpen) this.close();
    this.flyerOpen = true;
    this.flyer.classList.add('on'); this._restart(this.flyer, 'pop');
  }
  closeFlyer(quiet = false) {
    if (!this.flyerOpen) return;
    this.flyerOpen = false;
    this.flyer.classList.remove('on', 'pop');
    if (!quiet) document.activeElement?.blur?.();
  }
}
