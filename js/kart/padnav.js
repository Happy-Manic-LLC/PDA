// Go-kart test: the menus, with a game controller. Left stick or cross moves, the lowest button picks, the one on the right goes back. It knows nothing about any
// one menu: it looks at what is in front, finds whatever in there can be pressed or slid, and goes to the nearest one in the direction you push. So a new button
// on any of them is reachable without a word in here. The map (it has places, not buttons) and the tuning panel have a few lines of their own.
import { hands, pads } from './pads.js';

const WAYS = ['up', 'down', 'left', 'right'], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// screens: in order, the front one first: { el, on(), back(), map, gui, start = the menu button closes it }
export function buildPadNav({ screens, sound }) {
  const s = { on: null, el: null, sig: '', i: 0, way: '', t: 0, drive: false }; let hot = null;
  const seen = (e) => { if (!e.isConnected || e.hidden || e.disabled && !e.closest('#menu')) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden'; };
  const all = (c) => { const q = c.gui ? '.lil-title, .lil-controller' : 'button, a[href], label.slide, label.row, select, input:not([type=range]), [data-i], [data-l]'; return [...c.el().querySelectorAll(q)].filter((e) => seen(e) && !(c.gui && e.closest('.lil-closed') && !e.classList.contains('lil-title')) && !(c.gui && e.classList.contains('lil-title') && e.parentElement.parentElement?.closest('.lil-gui.lil-closed'))); };
  // (a menu that draws itself again has new buttons in the same places: what is it called, or how far down was it)
  const name = (e) => e.id || JSON.stringify(e.dataset) + (e.textContent || '').slice(0, 24);
  function light(e, quiet) { if (e === hot && e?.classList.contains('padsel')) return; hot?.classList.remove('padsel'); hot = s.el = e; if (!e) return; e.classList.add('padsel'); s.sig = name(e); e.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); if (!quiet) sound?.tick?.(); }
  function find(c) { const l = all(c); if (!l.length) return light(null); if (s.el && l.includes(s.el)) return light(s.el, true); const e = l.find((q) => name(q) === s.sig) || (s.sig && l[Math.min(s.i, l.length - 1)]) || l.find((q) => q.matches('.sel, [data-take], #mGigs, [data-tab].on')) || l.find((q) => !q.matches('.x, [data-tab], [data-shut]')) || l[0]; light(e, true); }
  function move(c, way) {
    const l = all(c); if (!l.length) return; if (!s.el || !l.includes(s.el)) return find(c); const a = s.el.getBoundingClientRect(), ax = (a.left + a.right) / 2, ay = (a.top + a.bottom) / 2, flat = way === 'left' || way === 'right', g = way === 'up' || way === 'left' ? -1 : 1; let best = null, q = 1e9;
    for (const e of l) { if (e === s.el || e.contains(s.el) || s.el.contains(e)) continue; const r = e.getBoundingClientRect(), x = clamp(ax, r.left, r.right), y = clamp(ay, r.top, r.bottom), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, along = flat ? (cx - ax) * g : (cy - ay) * g, edge = flat ? (g > 0 ? r.left - a.right : a.left - r.right) : (g > 0 ? r.top - a.bottom : a.top - r.bottom); if (along < 3 || edge < -Math.min(flat ? r.width : r.height, flat ? a.width : a.height) * 0.6) continue; const side = flat ? Math.abs(y - ay) : Math.abs(x - ax), v = Math.max(0, edge) + side * (flat ? 3 : 2) + (flat ? Math.abs(cy - ay) : Math.abs(cx - ax)) * 0.05; if (v < q) { q = v; best = e; } }
    if (best) { s.i = l.indexOf(best); light(best); } else { const box = s.el.closest('.in, .paper, .sheet, .page, .lil-children') || c.el(); if (!flat) box.scrollBy?.({ top: g * 90 }); }
  }
  // left and right on a thing that slides
  function slide(c, way, fast) {
    const g = way === 'right' ? 1 : -1, e = s.el; if (!e) return false; if (c.gui) { const o = c.gui().controllersRecursive().find((q) => q.domElement === e); if (!o) return false; const v = o.getValue(); if (typeof v === 'number' && o._min !== undefined) { const st = Math.max(o._step || 0, (o._max - o._min) / (fast ? 25 : 100)); o.setValue(clamp(+(v + g * st).toFixed(6), o._min, o._max)); return true; } if (o._values) { const i = o._values.indexOf(v); o.setValue(o._values[(i + g + o._values.length) % o._values.length]); return true; } return false; }
    const r = e.matches('input[type=range]') ? e : e.querySelector?.('input[type=range]'); if (!r) return false; const st = (+r.step || 0.05) * (fast && (+r.max - +r.min) / (+r.step || 0.05) > 30 ? 3 : 1); r.value = clamp(+r.value + g * st, +r.min, +r.max); r.dispatchEvent(new Event('input', { bubbles: true })); return true;
  }
  function yes(c) { const e = s.el; if (!e) return; if (e.disabled) { e.animate?.([{ translate: '0' }, { translate: '7px' }, { translate: '-7px' }, { translate: '0' }], { duration: 170 }); return; } if (c.gui) { const o = c.gui().controllersRecursive().find((q) => q.domElement === e); if (!o) { e.click(); return; } const v = o.getValue(); if (typeof v === 'boolean') o.setValue(!v); else if (typeof v === 'function') (o.$button || e.querySelector('button'))?.click(); return; } if (e.querySelector?.('input[type=range]')) return; e.click(); }
  const way = () => { const l = Math.hypot(pads.lx, pads.ly); for (const w of WAYS) if (pads.down[w]) return w; return l < 0.5 ? '' : Math.abs(pads.lx) > Math.abs(pads.ly) ? (pads.lx > 0 ? 'right' : 'left') : pads.ly > 0 ? 'down' : 'up'; };

  return {
    s, get on() { return s.on; }, find: () => s.on && find(s.on), get picked() { return hot; },
    // every frame. Gives back whether the controller belongs to a menu just now, and not to the truck
    update(dt) {
      const c = hands.by === 'pad' && pads.on ? screens.find((q) => q.on()) || null : null; if (c !== s.on) { hot?.classList.remove('padsel'); hot = s.el = null; s.sig = ''; s.i = 0; s.way = ''; s.drive = false; if (s.on || c) pads.swallow(); s.on = c; if (c) { c.enter?.(); if (!c.map) find(c); } return !!c; } if (!c) return false;
      // (the tuning panel may stay out while you drive: the right bumper hands the truck the controller, and takes it back)
      if (c.gui && pads.hit.rb) { s.drive = !s.drive; pads.swallow(); if (s.drive) { hot?.classList.remove('padsel'); hot = null; } return true; } if (s.drive) return false;
      const w = way(), go = w && (w !== s.way || (s.t -= dt) <= 0), again = w === s.way; if (go) s.t = again ? 0.085 : 0.34; s.way = w;
      if (pads.hit.b || (c.start && pads.hit.start) || (c.map && pads.hit.back)) { sound?.tick?.(); pads.swallow(); c.back(); return true; }
      if (c.map) { c.map(go ? w : '', dt, pads); return true; }
      if (!s.el || !s.el.isConnected || !seen(s.el)) find(c);
      // (it is a long panel: the left bumper and the left trigger go from folder to folder, and round)
      if (c.gui && (pads.hit.lb || pads.hit.lt)) { const l = all(c).filter((e) => e.classList.contains('lil-title')), g = pads.hit.lb ? 1 : -1; let i = l.findIndex((e) => e === s.el || !!(s.el && s.el.compareDocumentPosition(e) & 4)); if (i < 0) i = g > 0 ? 0 : l.length; else if (l[i] === s.el) i += g; else if (g < 0) i--; light(l[(i + l.length) % l.length]); return true; }
      if (go) { s.held = again ? (s.held || 0) + 1 : 0; if (!((w === 'left' || w === 'right') && slide(c, w, s.held > 9))) move(c, w); } if (Math.abs(pads.ry) > 0.3) (s.el?.closest('.in, .paper, .sheet, .page, .lil-children') || c.el()).scrollBy?.({ top: pads.ry * 900 * dt });
      if (pads.hit.a) yes(c); return true;
    },
  };
}
