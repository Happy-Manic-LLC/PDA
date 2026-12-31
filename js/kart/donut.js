// Go-kart test: donuts in the monster trucks. The spinning itself is in truckdrive.js (full gas and full steering, held, from slow); this counts the turns,
// calls them, and pays: 200 for the first, 200 more for each one after it, banked when you drive out of it on your wheels and lost
// if you tip it over. Go round the other way within three seconds and the pair is a FIGURE EIGHT, worth double.
const TAU = Math.PI * 2, EACH = 200;
export function createDonut({ d, ui, words = {}, on }) {
  const s = { on: false, n: 0, turn: 0, dir: 0, pot: 0, eight: false, wait: 0, best: 0, last: null, prev: null, t: 0 }, any = (l, or) => (l?.length ? l[(Math.random() * l.length) | 0] : or), num = (v) => v.toLocaleString('en-US');
  function begin() { bank(); s.on = true; s.n = s.turn = s.pot = 0; s.dir = d.donutDir; s.eight = !!s.prev && s.t - s.prev.end < 3 && s.prev.dir !== s.dir; on.start?.(); }
  // out of it, and still on its wheels
  function bank() {
    if (!s.wait) return; s.wait = 0; if (!s.n) return; let pts = s.pot, got = on.score(pts, `DONUT x${s.n}`) ?? pts; if (s.eight) { pts = (s.prev.pts + s.pot); got += on.score(pts, 'FIGURE EIGHT') ?? pts; ui.shout('FIGURE EIGHT', `+${num(got)}. ${any(words.eight, 'BOTH WAYS. SORRY.')}`); s.last = { n: s.n, pts: pts * 2, eight: true }; s.prev = null; }
    else { ui.shout(`+${num(got)}`, any(words.out, 'STRAIGHT OUT OF IT')); s.last = { n: s.n, pts: s.pot, eight: false }; s.prev = { pts: s.pot, dir: s.dir, end: s.ended }; } s.best = Math.max(s.best, s.n); on.banked?.(s.n, s.last.eight);
  }
  function lose() { if (s.n) { ui.shout(...any(words.lost, ['NO DONUT', 'THAT WAS A PANCAKE'])); on.lost?.(); } s.last = { n: s.n, pts: 0, eight: false }; s.on = false; s.n = s.wait = 0; s.prev = null; }
  return {
    s, clear() { s.on = false; s.wait = s.n = 0; s.prev = null; },
    update(dt) {
      s.t += dt; if (!d.stunts) { if (s.on || s.wait) this.clear(); return; }
      if ((s.on || s.wait) && (d.over > 0.25 || Math.cos(d.roll) < 0.5)) return lose();
      const going = d.donut > 0.35 && !d.leaving;
      if (going) {
        if (!s.on || s.dir !== d.donutDir) begin(); s.turn += Math.abs(d.w) * dt; const n = Math.floor(s.turn / TAU + 0.03);
        if (n > s.n) { s.n = n; s.pot += EACH * n; ui.shout(s.eight && n === 1 ? 'FIGURE EIGHT' : `DONUT x${n}`, `${num(s.pot * (s.eight ? 2 : 1))}${n % 5 === 0 ? `. ${any(words.many, 'GET OUT OF THERE')}` : ''}`); on.turn(n, s.eight); }
      } else if (s.on) { s.on = false; s.ended = s.t; s.wait = 1e-4; }
      if (!s.on && s.wait) { s.wait += dt; if (s.wait > 0.75 && !d.air) bank(); }
    },
  };
}
