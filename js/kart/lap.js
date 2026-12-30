// Go-kart test: the lap at the monster truck grounds. The clock starts when you cross the chequered line going the right
// way, and a lap counts once you have been through every gate in order (arena.js). The best time is kept in this browser.
import { arch, line, gates, inArena, placeOf } from './bowl.js';

const KEY = 'pda.kart.lap', f = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
export function buildLap({ d, el, on, words }) {
  let best = 0; try { best = Number(localStorage.getItem(KEY)) || 0; } catch { /* private mode */ }
  const s = { t: 0, on: false, next: 0, last: 0, laps: 0, get best() { return best; }, welcomed: false }, now = el.querySelector('b'), sub = el.querySelector('span'); let was = null, shown = '';
  const stop = () => { s.on = false; s.next = 0; s.t = 0; s.laps = 0; };
  function update(dt, live) {
    const here = live && inArena(d.x, d.z); el.classList.toggle('on', here && (s.on || best > 0 || placeOf(d.x) !== 'arena')); if (!here) { if (s.on) stop(); was = null; if (d.z > -200 || d.x < 40) s.welcomed = false; return; }
    if (!s.welcomed && d.x > arch.x + 16) { s.welcomed = true; on.shout(...words.welcome); }
    if (s.on) { s.t += dt; const g = gates[s.next]; if (g && Math.hypot(g.x - d.x, g.z - d.z) < g.r) s.next++; }
    // over the line, the right way, near enough to it (and not by being put there: a step is never this long)
    if (was !== null && was < line.x && d.x >= line.x && d.x - was < 3 && Math.abs(d.z - line.z) < 9) {
      if (s.on && s.next >= gates.length) { const t = s.t, first = !best; s.last = t; s.laps++; if (!best || t < best) { best = t; try { localStorage.setItem(KEY, t.toFixed(3)); } catch { /* private mode */ } on.best(t, first); on.shout(first ? words.first[0] : words.best[0], `${f(t)}. ${first ? words.first[1] : words.best[1]}`); } else { on.lap(t); on.shout(f(t), words.lap[s.laps % words.lap.length]); } }
      s.on = true; s.t = 0; s.next = 0;
    }
    was = d.x;
    const a = s.on ? f(s.t) : '0:00.00', b = best ? `BEST ${f(best)}` : s.on ? `LAP ${s.laps + 1}` : words.start; if (a + b !== shown) { shown = a + b; now.textContent = a; sub.textContent = b; }
    on.board(s.on ? f(Math.floor(s.t * 10) / 10).slice(0, -1) : 'CRUSH IT', best ? `BEST ${f(best)}` : 'PLEASE DRINK AGAIN', s.on && s.laps > 0 && s.t < 3);
  }
  return { s, update, stop, forget() { best = 0; try { localStorage.removeItem(KEY); } catch { /* private mode */ } } };
}
