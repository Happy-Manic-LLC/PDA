// Go-kart test: which weather comes next in I MUST MONSTER TRUCK! It goes one step at a time (clear, overcast, light rain, heavy rain, thunderstorm, hail,
// tornado, aftermath), and at every step it can build, fade or give up. How long each lasts and what it does then is decided as it begins, so that somebody
// can have a guess at it: the radio and the beeper do, and are wrong about a third of the time.
// A rain comes every eight to ten minutes of driving. Each thunderstorm has a chance of its own to become a tornado. And so that there are never fewer of
// those than before there were any stages, the tornado's old clock (T.storm.every) still runs: when it is nearly up, the next spell goes all the way. After
// one that wrecked the town there is no other for a while. Storms somebody starts themselves go past all of this. The numbers: "auto" in config/kart-weather.json.
// Nothing in here draws, plays or breaks anything, and it asks nobody: everything it needs is handed to it, so that it can be run on its own for a day in a second.
const lerp = (a, b, t) => a + (b - a) * t;
const WRONG = { rain: 'clear', storm: 'clear', tornado: 'clear', clear: 'storm' };

// cfg = "auto"; every = minutes between tornadoes; begin = start one; set = make it this weather; hint(what, where) = somebody says something about it
export function createForecast({ cfg, every, storms, begin, set, hint = () => {}, rnd = Math.random }) {
  const s = { kind: 'clear', up: true, t: 0, len: 0, plan: 'clear', must: false, twist: false, pulsed: false, drove: 0, clock: 0, last: -1e9, next: 0, due: 0, since: 1e9, rest: 0, dud: 0, tip: null, was: false, count: {}, secs: {}, road: [] };
  const C = () => cfg(), U = (a, b) => lerp(a, b, rnd()), chance = (p) => rnd() < p, long = (k) => { const [a, b] = C().stages[k]; return U(a, b) * C().length; }, mean = (k) => { const [a, b] = C().stages[k]; return (a + b) / 2 * C().length; };
  // (the old clock: every so many minutes of driving, give or take. Half the chance, twice as long)
  const schedule = () => { s.due = Math.max(240, every() * 60 * U(0.66, 1.1)) * (C().usual / Math.max(1e-3, C().tornado)); }, later = () => { s.next = C().rain * 60 * U(0.89, 1.11); };
  const may = () => storms() && C().tornado > 0 && s.since >= s.rest, lead = () => mean('overcast') + mean('light') + mean('heavy') + mean('thunder') * 1.3 + mean('hail');
  const count = (k) => { s.count[k] = (s.count[k] || 0) + 1; s.road.push(k); if (s.road.length > 400) s.road.shift(); };
  function plan(k) {
    const fade = C().fade;
    if (k === 'overcast') return s.up && !s.dud && (s.must || !chance(fade * 0.6)) ? 'light' : 'clear';
    if (k === 'light') return s.up ? (s.must || !chance(fade) ? 'heavy' : 'clear') : chance(0.4) ? 'overcast' : 'clear';
    if (k === 'heavy') return s.up ? (s.must || !chance(fade) ? 'thunder' : 'light') : chance(C().again) ? 'thunder' : 'light';
    if (k === 'thunder') { if (s.must && !s.pulsed && chance(C().again)) { s.pulsed = true; return 'heavy'; } s.twist = s.must || may() && chance(C().tornado); return s.twist ? 'hail' : chance(0.45) ? 'hail' : chance(0.5) ? 'heavy' : 'clearing'; }
    if (k === 'hail') return s.twist ? 'tornado' : 'clearing'; return 'clear';
  }
  function enter(k, quiet) {
    const worse = ['clear', 'overcast', 'light', 'heavy', 'thunder', 'hail'], a = worse.indexOf(s.kind), b = worse.indexOf(k); s.up = k === 'overcast' ? s.kind === 'clear' : b > a || s.must; if (k === 'light' && s.up && s.kind !== 'light') { s.last = s.clock; later(); }
    if (k === 'clear') { s.must = s.twist = s.pulsed = false; s.dud = !s.dud && chance(C().duds) ? U(0.3, 0.7) * s.next : 0; } s.kind = k; s.t = 0; s.len = k === 'clear' ? 0 : long(k); s.plan = k === 'clear' ? '' : plan(k); count(k); if (!quiet) set(k); tell();
  }
  // what it is going to do, or what they think it is going to do
  function tell() {
    s.tip = null; if (!['overcast', 'light', 'heavy', 'thunder'].includes(s.kind) || !s.up && s.kind !== 'heavy' || !chance(C().hints)) return; const p = s.plan, k = s.kind; let what = p === 'light' || p === 'heavy' && k === 'light' ? 'rain' : p === 'thunder' ? 'storm' : p === 'hail' ? 'tornado' : 'clear'; if (k === 'thunder' && p === 'hail' && !s.twist) what = 'tornado'; const right = !chance(C().wrong); if (!right) what = WRONG[what]; s.tip = { what, right, at: s.len * U(0.2, 0.5), where: chance(0.5) ? 'radio' : 'beeper' };
  }
  function adopt(k) { s.must = s.twist = false; s.dud = 0; s.kind = ['light', 'heavy', 'thunder'].includes(k) ? s.kind : k; if (k === 'clear') { s.kind = 'hail'; enter('clear', true); return; } if (['light', 'heavy', 'thunder'].includes(k)) s.kind = 'clear'; enter(k, true); }
  // dt = seconds, already ten times as many of them when it is being hurried. live = somebody is out driving about; on, stage = the tornado's
  function update(dt, { live, moving, on, stage, kind, frozen, wrecked }) {
    s.since += dt; if (moving) { s.drove += on ? 0 : dt; s.clock += dt; } const name = on ? (stage === 'clear' ? 'after' : 'tornado') : s.kind; s.secs[name] = (s.secs[name] || 0) + dt;
    if (on) { if (!s.was) { s.was = true; s.kind = 'tornado'; s.tip = null; s.must = false; count('tornado'); } return; }
    // it is over: this is the aftermath, half a minute of which has gone by already
    if (s.was) { s.was = false; s.drove = 0; s.since = 0; s.rest = wrecked() ? C().rest * 60 : 0; schedule(); s.last = Math.max(s.last, s.clock - C().rain * 60 * U(0.45, 0.65)); later();          // (and no rain either for a few minutes)
      if (kind !== 'after') { s.kind = 'hail'; enter('clear', true); } else { s.kind = 'hail'; enter('after', true); s.t = 30; } return; }
    if (kind !== s.kind) adopt(kind); if (!C().on || frozen || !live) return; s.t += dt;
    if (s.tip && s.t > s.tip.at) { const q = s.tip; s.tip = null; hint(q.what, q.where, q.right); }
    if (s.kind === 'clear') {
      const near = s.t > 20 && may0() && s.drove >= s.due - lead(); if (s.t < 75 * C().length && !near) return; if (near) { s.must = true; s.dud = 0; enter('overcast'); return; }
      if (s.clock - s.last >= s.next - mean('overcast')) { s.dud = 0; enter('overcast'); } else if (s.dud > 0 && s.t > s.dud) enter('overcast'); return;
    }
    if (!s.must && s.up && s.kind !== 'hail' && may0() && s.drove >= s.due - lead() * 0.6 && ['overcast', 'light', 'heavy', 'thunder'].includes(s.kind)) { s.must = true; s.dud = 0; s.plan = plan(s.kind); }          // (one that is under way will do)
    if (s.t < s.len) return; if (s.plan !== 'tornado') { if (s.kind === 'hail') hint('false', 'beeper', true); const d = s.dud; enter(s.plan); if (s.kind === 'clear' && d) s.dud = 0; return; }
    if (!may() || !begin()) { enter('clearing'); return; }
  }
  // no tornado for a good while, whatever it was about to do (the one shower that comes out of nothing, at the cemetery, is not the start of anything)
  function calm(secs = 240) { s.must = s.twist = false; s.tip = null; s.drove = Math.min(s.drove, s.due - lead() - secs); s.last = s.clock; later(); }
  // (soon enough for it to be allowed by the time it gets there)
  const may0 = () => storms() && C().tornado > 0 && s.since + lead() >= s.rest;
  function reset() { Object.assign(s, { kind: 'clear', up: true, t: 0, len: 0, plan: '', must: false, twist: false, pulsed: false, drove: 0, clock: 0, last: 0, since: 1e9, rest: 0, dud: 0, tip: null, was: false, count: {}, secs: {}, road: [] }); schedule(); s.next = C().rain * 60 * U(0.45, 0.75); }
  return { s, update, reset, adopt, calm, schedule, get lead() { return lead(); } };
}
