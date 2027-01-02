// Go-kart test: who may stand where on the screen, in I MUST MONSTER TRUCK! Everything that comes and goes (the ticket, the beeper, the order card, the crane's
// plate, the storm radio, trick names, hints) is measured, in order of importance, against whatever is already standing there. It stays where its own style puts
// it if that is free; otherwise it moves to the nearest place that is; and if there is none near enough it waits, out of sight and with its own clock stopped
// (data-wait), until there is. Nothing is listed by size or by screen, so it holds for any window. PLEASE DRINK AGAIN is left alone.
import { game } from './store.js';

let GAP = 7; const SHOWN = new Set(['howto', 'howstrip', 'acts', 'bFilm', 'bClean']), $ = (id) => document.getElementById(id);
// these stay put: the instruments, the buttons, the map. (fade: they are see-through when they are off)
const STILL = ['plate', 'gauge', 'bSoda', 'btns', 'cash', 'mini', 'bToss', 'filmrow', 'lap', 'race', 'bladder', 'tunePanel', 'showhud', 'tickets'], FADE = ['efbox', 'probecam', 'stormmap', 'dares'];
// these give way, the first ones last. x, y = how far it may go from its own place (pixels); sx = it stands that far from where its style says
const MOVES = [
  { id: 'acts', x: 300, y: 260 }, { id: 'bFilm', x: 500, y: 320 }, { id: 'bClean', x: 500, y: 320 },
  { id: 'receipt', x: 420, y: 160 }, { id: 'order', x: 400, y: 240 }, { id: 'cb', x: 260, y: 420 }, { id: 'howto', x: 700, y: 330 }, { id: 'howstrip', x: 500, y: 400 }, { id: 'squawk', x: 300, y: 420 },
  { id: 'asknote', x: 420, y: 260 }, { id: 'beeper', x: 330, y: 130 }, { id: 'shout', x: 260, y: 300 }, { id: 'stuntbox', x: 320, y: 260 }, { id: 'stampbig', x: 200, y: 300 }, { id: 'printout', x: 420, y: 300 }, { id: 'snapcard', x: 400, y: 200 },
  { id: 'pager', x: 400, y: 330, sx: 10 }, { id: 'tape', x: 300, y: 430 }, { id: 'rival', x: 200, y: 200 }, { id: 'song', x: 200, y: 300 }, { id: 'mirror', x: 300, y: 200 },
];

export function buildRoom() {
  const css = document.createElement('style'); css.textContent = '[data-wait] { visibility: hidden !important; pointer-events: none !important; }'; document.head.append(css);
  const at = new Map(MOVES.map((m) => [m.id, { on: false, dx: 0, dy: 0 }])); let t = 0, was = '', used = false, size = '';
  const live = (m, e) => (SHOWN.has(m.id) ? !e.hidden : e.classList.contains('on') || (m.id === 'stuntbox' && e.classList.contains('bal'))) && e.offsetWidth > 0;
  const box = (e) => { const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3 && r.right > 2 && r.bottom > 2 && r.left < innerWidth - 2 && r.top < innerHeight - 2 ? [r.left, r.top, r.right, r.bottom] : null; };
  // where its own style puts it once it has finished sliding, growing or fading in
  function rest(e) { const w = e.offsetWidth, h = e.offsetHeight, m = getComputedStyle(e).transform.match(/matrix\(([^)]+)\)/)?.[1].split(',').map(Number); const x = e.offsetLeft - (m && Math.abs(m[4] + w / 2) < 4 ? w / 2 : 0), y = e.offsetTop - (m && Math.abs(m[5] + h / 2) < 4 ? h / 2 : 0); return [x, y, w, h]; }
  const hit = (l, x, y, w, h) => l.some((o) => x < o[2] + GAP && x + w > o[0] - GAP && y < o[3] + GAP && y + h > o[1] - GAP);
  // leaving from a place that is not its own: it fades there (its own way out is meant for the edge it lives at)
  function gone(e, a) { const f = a.fade = e.animate([{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); f.onfinish = () => { if (a.fade !== f) return; a.dx = a.dy = 0; e.style.translate = ''; setTimeout(() => { if (a.fade === f) { f.cancel(); a.fade = null; } }, 500); }; }
  function arrange() {
    const W = innerWidth, H = innerHeight, put = []; GAP = W < 720 ? 3 : 7; const touch = document.documentElement.classList.contains('touch'), add = (e) => { const b = e && box(e); if (b) put.push(b); };
    for (const id of STILL) add($(id)); for (const id of FADE) { const e = $(id); if (e && e.offsetWidth && +getComputedStyle(e).opacity > 0.05) add(e); } for (const e of document.querySelectorAll('[data-pedal], [data-rig]')) add(e);
    if (touch && !document.body.classList.contains('craning')) put.push([8, H - 158, 190, H - 8]);          // (your left thumb)
    const mid = [W * 0.38, H * 0.42, W * 0.62, H * 0.82];          // (the truck: better not in front of it)
    for (const m of MOVES) {
      const e = $(m.id), a = at.get(m.id); if (!e) continue; if (!live(m, e)) { if (a.on) { a.on = false; delete e.dataset.wait; if (a.dx || a.dy) gone(e, a); } continue; } if (a.fade) { a.fade.cancel(); a.fade = null; }
      const [x0, y, w, h] = rest(e), x = x0 + (m.sx || 0), fits = (X, Y) => X >= Math.min(x, 4) && Y >= Math.min(y, 4) && X + w <= Math.max(x + w, W - 4) && Y + h <= Math.max(y + h, H - 4) && !hit(put, X, Y, w, h); let best = null;
      if (fits(x, y)) best = [0, 0]; else if (a.on && e.dataset.wait === undefined && fits(x + a.dx, y + a.dy)) best = [a.dx, a.dy];
      else {
        const X = [x], Y = [y]; for (const o of put) { X.push(o[0] - w - GAP - 1, o[2] + GAP + 1); Y.push(o[1] - h - GAP - 1, o[3] + GAP + 1); } let least = 1e9;
        for (const q of X) { if (Math.abs(q - x) > m.x) continue; for (const p of Y) { if (Math.abs(p - y) > m.y) continue; const over = Math.max(0, Math.min(q + w, mid[2]) - Math.max(q, mid[0])) * Math.max(0, Math.min(p + h, mid[3]) - Math.max(p, mid[1])), c = Math.abs(q - x) * 1.15 + Math.abs(p - y) + over / (w * h) * 130; if (c < least && fits(q, p)) { least = c; best = [q - x, p - y]; } } }
      }
      if (!best) { a.on = true; if (e.dataset.wait === undefined) e.dataset.wait = ''; continue; }
      const late = e.dataset.wait !== undefined, moved = best[0] !== a.dx || best[1] !== a.dy; if (moved || !a.on) { const from = `${a.dx}px ${a.dy}px`; [a.dx, a.dy] = best; e.style.translate = a.dx || a.dy ? `${a.dx}px ${a.dy}px` : ''; if (a.on && !late && moved) e.animate?.([{ translate: from }, { translate: `${a.dx}px ${a.dy}px` }], { duration: 160, easing: 'ease-out' }); }
      a.on = true; if (late) delete e.dataset.wait; put.push([x + a.dx, y + a.dy, x + a.dx + w, y + a.dy + h]);
    }
  }
  function leave() { for (const m of MOVES) { const e = $(m.id), a = at.get(m.id); a.on = false; a.dx = a.dy = 0; if (e) { e.style.translate = ''; delete e.dataset.wait; } } used = false; }
  return {
    at, arrange,
    // at the end of every frame: at once when something has come or gone, otherwise ten times a second
    update(dt) {
      if (!game.truck) { if (used) leave(); return; } used = true; let now = `${innerWidth} ${innerHeight} ${document.body.className}`; for (const m of MOVES) { const e = $(m.id); now += m.id === 'acts' ? `|${e.offsetWidth}` : e && (e.hidden === false || e.className) ? `|${e.className}${e.hidden ? 1 : 0}` : '|'; } if ((t -= dt) > 0 && now === was) return; t = 0.1; was = now; arrange();
    },
  };
}
