// Go-kart test: reasons to like the rain, in I MUST MONSTER TRUCK!: who a puddle lands on and what that is worth (SPLASH), donuts and powerslides that pay
// more in the wet (RAIN BONUS), two dares, and the three pages the beeper has about the weather. The gigs' rain money is in gigs.js; the puddles
// themselves are weatherview.js. All the numbers and all the words: config/kart-weather.json.
import { C, R } from './weather.js';
import { game } from './store.js';
const any = (l) => l[(Math.random() * l.length) | 0], num = (v) => Math.round(v).toLocaleString('en-US');

// who = everybody and everything there is to soak: who(x, z, r, f) calls f({ it, kind, x, y, z, now }) for each one that near
export function createRain({ d, ui, combo, dare, beeper, who, scare, snd, cheer }) {
  const s = { turns: 0, slide: 0, off: 0, kind: '', best: 0, dirty: 0, rained: 0, asked: false, last: null, mixed: {} };
  const on = {
    near: who, noise(k, v) { snd.wild?.small(v); }, hit(k, v, edge) { snd.wild?.big(v, { front: 3.4, soft: edge ? 0.7 : 1 }); }, long(on, v) { snd.wild?.wash(on, v); }, tire(v) { snd.wild?.small(v, { soft: 0.8 }); }, wash(v, dt) { d.mud = Math.max(0, d.mud - dt * 0.05); },
    soaked(o) { s.mixed[o.kind] = (s.mixed[o.kind] || 0) + 1; if (o.kind === 'animal') scare(o); o.react?.(); snd.soak(o); },
    // the water has come down: what it hit, all at once
    over(n) {
      const P = C.score, kinds = Object.keys(s.mixed); s.last = { n, kinds }; if (n) { const got = combo.pay(P.splash + P.many * (n - 1), n > 1 ? `SPLASH x${n}` : 'SPLASH'), W = C.shouts; ui.shout(n > 1 ? `SPLASH x${n}` : any(W.splash), `${n > 2 ? W.under.many : W.under[kinds[0]] || W.under.many}. +${num(got)}`, 2); if (n > 1) cheer(Math.min(1, 0.3 + n * 0.15)); } s.best = Math.max(s.best, n); s.mixed = {}; if (n >= 5) dare('splash5');
    },
  };
  const wet = () => game.truck && R.wet > 0.3, tag = () => { if (combo.s.show) combo.s.show[1] += '   RAIN BONUS'; };
  return {
    s, on, wet,
    // a donut, or two of them: more in the wet
    donut(pts, name) { if (!wet()) return combo.pay(pts, name); const got = combo.pay(pts * C.score.bonus, name); tag(); return got; },
    turn() { if (game.truck && R.fall > 0.1 && ++s.turns >= 10) dare('rain10'); },
    update(dt, free) {
      if (!game.truck) return; if (!R.on || (R.wet <= 0 && R.fall <= 0)) { s.dirty = s.rained = s.slide = 0; s.asked = false; return; }
      // the back hanging out, on the gas, going somewhere
      const going = d.big && !d.tank && !d.air && wet() && d.speed > 6 && Math.abs(d.beta) > 0.15 && !(d.donut > 0.3) && !(d.over > 0.2); if (going) { s.slide += dt; s.off = 0; } else if (s.slide > 0 && (s.off += dt) > 0.25) { if (s.slide > C.score.slideFor && !(d.over > 0.2) && d.speed > 2) { combo.pay(C.score.slide * s.slide * C.score.bonus, 'POWERSLIDE'); tag(); } s.slide = 0; }
      // what the beeper has to say about it. Each once, and never in the middle of anything
      if (R.fall > 0.15) s.rained += dt; else if (R.fall <= 0) { s.rained = 0; s.asked = false; } if (R.fall > 0.05) { if (d.mud > 0.45) s.dirty = 1; } const W = C.beeper, had = beeper.seen(); if (!free || beeper.busy()) return;
      if (s.dirty && d.mud < 0.14 && R.fall > 0.05) { s.dirty = 0; if (!had.includes(W.washed) || Math.random() < 0.3) { beeper.say(W.washed); return; } }
      if (!s.asked && s.rained > 9) { s.asked = true; const t = !had.includes(W.rain) ? W.rain : !had.includes(W.careful) ? W.careful : Math.random() < 0.4 ? any([W.rain, W.careful]) : null; if (t) beeper.say(t); }
    },
  };
}
