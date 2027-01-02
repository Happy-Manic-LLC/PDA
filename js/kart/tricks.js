// Go-kart test: tricks. It counts how far CAP CRUSHER has turned over since it left the ground, calls each trick as it
// happens, and pays for them only if it comes down on its wheels. On its roof there is no pay, and after a moment somebody
// (nobody knows who) puts it back on its wheels. How it turns in the air is in truckdrive.js.
import * as THREE from 'three';
import { rideOf } from './tune.js';
import { hands } from './pads.js';
import { spell } from './padview.js';

const TAU = Math.PI * 2, KINDS = { back: ['BACKFLIP', 3000], front: ['FRONTFLIP', 3600], roll: ['CORKSCREW', 4000] }, TIMES = ['', '', 'DOUBLE ', 'TRIPLE ', 'QUADRUPLE '];
export function createTricks({ T, d, ui, words, on, right }) {
  const s = { air: false, n: { back: 0, front: 0, roll: 0 }, big: false, wait: 0, list: [], best: 0, last: null, done: 0, told: 0, next: 0 }, any = (l) => l[(Math.random() * l.length) | 0];
  const fresh = () => { s.n = { back: 0, front: 0, roll: 0 }; s.big = false; s.wait = 0; s.list = []; };
  const call = (k, n) => `${TIMES[n] ?? `${n}X `}${KINDS[k][0]}`;
  const list = () => { const l = []; for (const k in s.n) if (s.n[k]) l.push([call(k, s.n[k]), KINDS[k][1] * s.n[k] * (1 + (s.n[k] - 1) * 0.5)]); return l; };
  function land() {
    const l = list(), a = s.t; if (a > 0.45) l.push([a > rideOf(d).bigAir ? 'BIG AIR' : a > 0.7 ? 'AIR' : 'HOP', Math.round(a * a * 200)]);
    let sum = 0; for (const [name, pts] of l) sum += on.score(pts, name) ?? pts; s.last = { list: l.map((q) => q[0]), sum, ok: true }; s.done++;
    const flips = s.n.back + s.n.front + s.n.roll; if (flips) { s.best = Math.max(s.best, sum); ui.shout(`+${Math.round(sum / 5) * 5}`, any(words.landed)); on.landed(flips, sum); }
    fresh();
  }
  function fail() { const had = list().length; s.last = { list: list().map((q) => q[0]), sum: 0, ok: false }; if (had || s.t > 0.8) ui.shout(...any(words.roof)); if (had) on.missed(); fresh(); }
  // how it is done: what to do on the ground, and then what to do in the air
  const page = (i) => { const h = words.how, l = (hands.by === 'pad' && h?.pad ? h.pad.map((q) => q.map(spell)) : h?.[document.documentElement.classList.contains('touch') ? 'touch' : 'keys'])?.[i]; if (l) ui.shout(l[0], `<i style="display:block;font-style:normal;font-size:.76em;line-height:1.25">${l[1]}</i>`, 7); }, tell = () => { s.told = 1; s.next = 7.4; page(0); };
  return {
    s, fresh,
    // once a visit, on the way to the four big ramps: how it is done
    how(there) { if (!there || s.told || s.air || d.speed < 1) return; tell(); }, tell,
    update(dt) {
      if (s.next > 0 && !(s.air && s.next < 0.4) && (s.next -= dt) <= 0) page(1);
      if (!d.big || d.tank) { if (s.air || s.wait) { s.air = false; fresh(); } return; }
      if (d.over > rideOf(d).roof) { if (s.wait || s.air) fail(); s.air = false; right(); return; }
      if (d.air) {
        if (!s.air) { if (s.wait <= 0) { fresh(); s.t = 0; } s.air = true; } s.t = Math.max(s.t, d.airTime); s.wait = 0;
        // (called a little before it is all the way round: that is when you see it)
        for (const [k, a] of [['back', d.spinP], ['front', -d.spinP], ['roll', Math.abs(d.spinR)]]) { const n = Math.floor((a + 1.0) / TAU); if (n > s.n[k]) { s.n[k] = n; ui.shout(call(k, n), any(words.air)); on.trick(k, n); } }
        if (!s.big && d.airTime > rideOf(d).bigAir) { s.big = true; if (!list().length) { ui.shout('BIG AIR', any(words.big)); on.trick('air', 1); } }
        return;
      }
      if (s.air) { s.air = false; s.wait = 0.0001; }
      if (s.wait > 0) { if (d.bal?.k && !(d.over > 0)) { s.wait = Math.min(s.wait + dt, 0.6); return; } s.wait += dt;          // (up on two wheels after a crooked landing: it is not over yet)
        const up = Math.cos(d.pitch) * Math.cos(d.roll) > 0.6; if (d.over > 0.35 || (s.wait > 1.4 && !up)) fail(); else if (up && d.over <= 0 && (d.wheel.every((q) => q.hit) || s.wait > 0.7)) land(); }
    },
  };
}
