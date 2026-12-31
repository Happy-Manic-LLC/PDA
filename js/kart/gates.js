// Go-kart test: driving in and out of places. Every place has its own rules, and they start at its gate: THE BOTTLENECK and the
// stadium look after their own (trial.js, lap.js); this is the PROVING GROUNDS, whose run starts when the tank comes through the
// gate and stops when it leaves. Anybody else who drives in gets the banner, and the place to themselves.
import { GROUNDS, inGrounds } from './world.js';

export function buildGates({ d, run, ui, words, ready, stock, on }) {
  const s = { in: false, asked: false }, WEST = GROUNDS.AT.x - GROUNDS.HX, SOUTH = GROUNDS.AT.z + GROUNDS.HZ + 6, inside = (x, z) => inGrounds(x, z) && z < SOUTH, any = (l, or) => (l?.length ? l[(Math.random() * l.length) | 0] : or);
  return {
    s, forget() { s.in = s.asked = false; },
    update() {
      const free = run.s.mode === 'free', live = free || run.inRun; if (!live) { s.asked = false; if (!run.blocked) return; s.in = inside(d.x, d.z) && d.x > WEST; return; }
      const here = inside(d.x, d.z) && d.x > WEST + (s.in ? -14 : 3);          // (you have to be well out before you are out)
      if (here !== s.in) { s.in = here; s.asked = false; if (here) { on.enter(); if (!(free && d.tank)) ui.shout(...any(words?.gate, ['THE PROVING GROUNDS', 'GRAND PRIZE WINNERS ONLY'])); } else { if (run.s.visit) { run.leave(); ui.shout(...any(words?.out, ['LEAVING SO SOON', 'IT WAS JUST GETTING LOUD'])); } on.leave(); } }
      // (what stands in there may still be on its way: it starts as soon as there is something to shoot at)
      if (s.in && free && d.tank && !s.asked && ready()) { s.asked = true; stock(); run.visit(); ui.shout(...any(words?.start, ['BREAK IT ALL', 'THE LIST IS ON THE LEFT'])); }
    },
  };
}
