// Go-kart run: the rules. Chug, drive, fill up, get home. It watches the kart and keeps the bladder, the combo, the
// points and the smash list; runview.js shows them. What the dares and the cap writer say is in config/kart-run.json.
import * as W from './world.js';
import * as N from './north.js';
import { onSwitch, read, write } from './store.js';
import { ALLEY, N1, S1, Z1, Z2 } from './streets.js';

const SAVE = 'pda.kart', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), r5 = (v) => Math.round(v / 5) * 5;
// points for the first hit on each thing in a run, and what it is called when it goes
const WORTH = { gnome: [60, 'SMASH'], flamingo: [60, 'SMASH'], mailbox: [120, 'MAIL BURST'], can: [150, 'TRASH BURST'], picket: [70, 'SMASH'], chair: [60, 'SMASH'], ball: [40, 'SMASH'], ladder: [120, 'SMASH'], gate: [400, 'SMASH'], fence: [50, 'FENCE'], link: [80, 'FENCE'], stone: [10, 'SMASH'], tyres: [80, 'TYRES'], cone: [20, 'CONE'], sapling: [40, 'SNAP'], post: [120, 'WHO NEEDS SIGNS'], rail: [30, 'FENCE'], pole: [150, 'POWER LINE'], chain: [80, 'FENCE'], tyre: [40, 'TYRES'], board: [60, 'FENCE'], block: [50, 'SMASH'], gates: [400, 'SMASH'] };
export const LETTERS = 'FIGHTER JET';

export function loadProgress() { let p = {}; try { p = JSON.parse(read(SAVE) || '{}') || {}; } catch { /* private mode */ } return { gold: [], best: 0, runs: 0, home: 0, said: {}, ...p }; }

export function createRun({ T, d, turbo, motor, view, sound, caps, cfg, ui, fx, box, hooks }) {
  const save = loadProgress(), keep = () => { try { write(SAVE, JSON.stringify(save)); } catch { /* private mode */ } }; onSwitch(() => { for (const k in save) delete save[k]; Object.assign(save, loadProgress()); });
  const s = { mode: 'title', bottles: 1, bladder: 0, rate: 0, t: 0, dares: [], cats: null, combo: null, capsGot: 0, goldGot: 0, map: 'yard', last: null, phase: 0, warned: false, hold: {}, airT: 0, stop: 0, over: {}, seen: new Set() };
  const mult = () => [1, 1, T.run.mult2, T.run.mult3][s.bottles], running = () => s.mode === 'run' || s.mode === 'finale', out = () => s.map === 'grounds';          // (out = out at the proving grounds, in the tank)
  // one steady rate for everybody; more bottles start you further along it, so three run out in half the time of one
  const secs = (n) => (out() && cfg.grounds?.secs ? [0, ...cfg.grounds.secs] : [0, T.run.time1, T.run.time2, T.run.time3])[n], plan = (n) => { const rate = 0.9 / Math.max(10, secs(1)), start = clamp(1 - secs(n) * rate, 0.02, 0.92); return { start, rate: (1 - start) / Math.max(5, secs(n)) }; };

  // ---------------------------------------------------------------- getting going
  function title() { s.mode = 'title'; s.map = 'yard'; const two = hooks.pick?.(); if (two) return ui.pick(two); if (hooks.trucks?.()) return; if (hooks.won?.()) return ui.won(); hooks.stage(); box.setOn(false); ui.title({ best: save.best, tank: save.bestTank || 0, gold: save.gold, letters: letters() }); }
  function free() { s.mode = 'free'; s.map = 'yard'; ui.clear(); hooks.start('yard', true); caps.reset(save.gold); box.setOn(true); }
  function chug(map = 'yard') { s.mode = 'chug'; s.map = map; hooks.stage(map); box.setOn(true); sound.start(); hooks.plug(); ui.chug([1, 2, 3].map((n) => ({ n, mult: [0, 1, T.run.mult2, T.run.mult3][n], secs: secs(n) })), out() ? cfg.grounds.title : null); }
  function drink(n) {
    if (s.mode !== 'chug') return; s.mode = 'drinking'; s.bottles = n; sound.chug(n); ui.drink(n, () => {
      if (out()) { s.dares = proving(); s.mode = 'dares'; ui.brief(cfg.grounds.brief.split('/').map((q) => q.trim()), s.dares, begin); return; }
      s.dares = pick(); const first = !save.said.first; s.mode = 'dares'; const lines = (t) => t.split('/').map((q) => q.trim());
      if (first) { save.said.first = true; keep(); }
      ui.dares(s.dares.map((q) => ({ lines: lines(q.cap), list: q.list })), first ? lines(cfg.lines.first) : null, begin);
    });
  }
  // the proving grounds' list is always the same one. The tower is on it from the start, but it does not count until the bunker is gone
  const proving = () => cfg.grounds.list.map((q) => ({ ...q, on: `pg:${q.id}`, have: 0, done: false, set: new Set() }));
  // three dares, from two or three different places; with three bottles in you, only one of them is out in the quarry
  const FAR = ['quarry', 'stadium', 'grounds', 'county'];
  function pick() {
    const last = new Set((save.lastDares || [])), pool = cfg.dares.filter((q) => !last.has(q.id) && (!q.needs || (q.needs === 'tank' ? hooks.wants?.() === 'tank' : (q.needs === 'kart') === (hooks.wants?.() === 'kart'))) && (!q.only || [].concat(q.only).includes(hooks.wants?.())) && (!q.after || hooks.after?.(q.after))), out = [];
    for (let k = 0; k < 200 && out.length < 3; k++) { const q = pool[(Math.random() * pool.length) | 0]; if (!q || out.includes(q) || out.some((o) => o.area === q.area && (q.area !== 'anywhere')) && k < 150) continue; if (FAR.includes(q.area) && out.filter((o) => FAR.includes(o.area)).length > (s.bottles === 3 ? 0 : 1)) continue; out.push(q); }
    if (new Set(out.map((q) => q.area)).size < 2) return pick(); save.lastDares = out.map((q) => q.id); keep(); return out.map((q) => ({ ...q, have: 0, done: false, set: new Set() }));
  }
  // the run at the proving grounds that starts by itself when the tank drives in at the gate, and stops when it drives out (gates.js)
  function visit() { if (s.mode !== 'free') return; Object.assign(s, { map: 'grounds', bottles: 1, mode: 'dares' }); s.dares = proving(); go(); s.visit = true; }
  function leave() { if (!s.visit) return; if (running()) bank('home'); Object.assign(s, { mode: 'free', map: 'yard', visit: false, dares: [], phase: 0 }); view.c.sway = 0; ui.runOn(false); }
  function stopNow() { Object.assign(s, { mode: 'title', map: 'yard', visit: false, dares: [], phase: 0, combo: null }); view.c.sway = 0; ui.runOn(false); }          // (SWITCH GAME, in the middle of one)
  function begin() { if (s.mode !== 'dares') return; go(); hooks.start(s.map); turbo.s.sodas = turbo.s.max = s.bottles; caps.reset(save.gold); }
  function go() {
    const p = plan(s.bottles);
    Object.assign(s, { mode: 'run', visit: false, away: false, bladder: p.start, rate: p.rate, t: 0, cats: { caps: 0, tricks: 0, smash: 0 }, combo: null, capsGot: 0, goldGot: 0, phase: 0, warned: false, hold: {}, airT: 0, stop: 0, over: {}, seen: new Set(), counts: {}, bestCombo: 0 });
    ui.clear(); ui.list(s.dares); ui.runOn(true);
  }

  // ---------------------------------------------------------------- the combo
  // points go in at the end times how many things you strung together: x2 at 3 things, x3 at 7, x4 at 12, x5 at 18, each step a little further off
  const steps = (n) => { let m = 1; while (m < T.run.maxCombo && n >= m * (m + 5) / 2) m++; return m; };
  function add(cat, pts, name, count = true, quiet = false) {
    if (!running() || pts <= 0) return; if (cat === 'smash') pts *= s.pay || 1; const c = s.combo ||= { n: 0, caps: 0, tricks: 0, smash: 0, left: 0, mult: 1 }; c[cat] += pts; c.left = T.run.comboTime;
    if (count) { c.n++; const m = steps(c.n); if (m > c.mult) { c.mult = m; ui.multUp(m); sound.stepUp(m); ev('combo', m, 'most'); } } if (name && !quiet) ui.trick(name, r5(pts));
  }
  function bank(why) {
    const c = s.combo; if (!c) return; s.combo = null; const sum = r5((c.caps + c.tricks + c.smash) * c.mult); s.bestCombo = Math.max(s.bestCombo, sum); for (const k of ['caps', 'tricks', 'smash']) s.cats[k] += r5(c[k] * c.mult); ui.banked(sum, why); sound.bank(why, clamp(sum / 4000));
  }
  const total = () => (s.cats ? s.cats.caps + s.cats.tricks + s.cats.smash : 0);

  // ---------------------------------------------------------------- things that happen
  // everything goes through here: the smash list listens for its own words
  function ev(on, v = 1, how = 'count', key = null) {
    if (!running()) return;
    for (const q of s.dares) {
      if (q.done || q.locked || (q.on !== on)) continue; if (q.turbo && turbo.s.boost < 0.35) continue; const n = q.n || 1;
      if (q.how === 'most') q.have = Math.max(q.have, v); else if (q.how === 'add') q.have += v; else if (q.how === 'each') { q.set.add(key ?? q.set.size); q.have = q.set.size; } else q.have += how === 'count' ? 1 : 0;
      if (q.have >= n) finish(q); else ui.tick(q);
    }
  }
  function finish(q) { if (q.done) return; q.done = true; q.have = Math.max(q.have, q.n || 1); ui.tick(q, true); sound.stamp(); const left = s.dares.filter((o) => !o.done && !o.bonus).length; add('tricks', 500, 'DARE DONE'); if (!left && !q.bonus) { if (!out()) ui.shout('ALL THREE!', 'GET HOME FOR THE BONUS'); sound.allDone(); } }
  const any = (l, or) => (l?.length ? l[(Math.random() * l.length) | 0] : or);
  const once = (key) => { if (s.seen.has(key)) return false; s.seen.add(key); return true; };
  const counted = (c) => { if (c.told) return; c.told = true; ev('car'); if (c.spot.pg) ev(`pg:${c.spot.pg}`, 1, 'count', c.n); };
  const on = {
    struck(o, rel) { if (!running() || rel < 1.4) return; const k = o.kind; if (k === 'lid' || k === 'sign') return; const key = k === 'gate' ? 'gate' : `${k}${o.i}`; if (!once(key)) return; const w = WORTH[k]; if (!w) return; add('smash', w[0] * (turbo.s.boost > 0.35 ? 1.5 : 1), turbo.s.boost > 0.35 && k === 'can' ? 'TURBO TRASH BURST' : w[1], k !== 'stone', k === 'stone'); ev(`smash:${k}`); },
    // THE BOTTLENECK (trial.js). v = which medal, or seconds. (Plain air is counted below, like everywhere else)
    // (by = what in. The kart's gold is one dare and the truck's another)
    race(kind, pts, name, v = 1, by = 'kart') { if (!running()) return; if (pts > 0 && !(kind === 'stunt' && /^(BIG )?AIR$|FLIP/.test(name))) add('tricks', pts, name); if (kind === 'medal') { ev(`race:medal`, v, 'most'); if (v === 3) ev(by === 'kart' ? 'race:gold' : `race:gold:${by}`); } else if (kind === 'wall') ev('race:wall', v, 'most'); else if (kind === 'drift') ev('race:drift', pts, 'most'); else ev(`race:${kind}`); },
    lap() { if (running()) { add('tricks', 1500, 'LAP OF THE BOWL'); ev('lap'); } },
    // a car (junk.js). n: 1 = hit, 2 = crushed, 3 = flattened; the bus is worth double. What counts as a wreck counts once
    car(c, n) { if (!running()) return; const bus = c.spot.bus, out1 = c.spot.pg === 'bus' && n === 2; if (out1) add('smash', 1500, 'SCHOOL IS OUT'); else add('smash', [0, 100, 300, 500][n] * (bus ? 2 : 1), bus ? ['', 'BUS DENTED', 'BUS CRUSHED', 'BUS PANCAKE'][n] : ['', 'FENDER BENDER', 'CAR CRUSHED', 'FLATTENED'][n]); if (n > 1) counted(c); if (n === 3) { ev('flat'); if (bus) ev('bus:flat'); } },
    camper(c, what) { if (!running()) return; if (what === 'burst') { add('smash', 1000, 'VACATION OVER'); ev('rv:burst'); } else { add('smash', 2500, 'DRIVEN THROUGH'); counted(c); ev('rv:through'); } },
    hubcap(k) { if (running()) { add('smash', k ? 50 : 25, k ? 'HUBCAP' : 'BOTTLE CAP'); ev(k ? 'hubcap' : 'cap'); } },
    // the proving grounds (smash.js)
    ground(kind, o, n) {
      if (!running()) return; const W1 = { pump: [800, 'NO SMOKING'], stack: [200, 'TIRED'], drum: [120, n > 2 ? `CHAIN x${n}` : 'BOOM'], barn: [1200, 'BARN DANCE'], clown: [150, 'CLOWN DOWN'], clown3: [900, 'THREE CLOWNS'], gong: [60, 'GONG'], bags: [50, 'SANDBAGGED'], block: [40, 'SMASH'], board: [80, 'BAD REVIEW'], boarddown: [500, 'BILLBOARD'], bunkerhit: [250, `CRACK ${n} OF 5`], bunker: [3000, 'BUNKER BUSTED'], leg: [400, 'LEG DAY'], tower: [10000, 'SODA FOR EVERYONE'] }[kind]; if (W1) add('smash', kind === 'drum' ? W1[0] * Math.max(1, n || 1) : W1[0], W1[1]);
      if (kind === 'pump') ev('pg:station', 1, 'count', 'pumps'); else if (['stack', 'clown', 'bunker', 'tower'].includes(kind)) ev(`pg:${kind}`);
      if (kind === 'bunker') { const q = s.dares.find((p) => p.locked); if (q) { q.locked = false; ui.tick(q); } }
      if (kind === 'tipping') { s.mode = 'finale'; s.phase = 0; } if (kind === 'tower') setTimeout(() => { if (s.mode === 'finale') { bank('home'); ui.runOn(false); hooks.kill(); results(true); } }, 7000);
    }, flattened(k) { if (running()) add('smash', k === 'bush' ? 30 : 150, k === 'bush' ? 'SQUASH' : 'FLATTENED'); if (k === 'pool') ev('hit:pool'); },
    // a house (houses.js). in = the first wall, through = out the other side, down = most of its roof is on the floor
    wall() { if (running()) add('smash', 60, 'WALL'); }, thing(k) { if (running()) add('smash', k === 'toilet' ? 200 : 40, k.toUpperCase()); },
    house(o, what) { if (o.shop) ev('pg:station', 1, 'count', 'shop'); const H = o.shop ? cfg.grounds?.shop?.[what] : cfg.houses?.[o.ours ? 'ours' : 'theirs']?.[what], say = H?.[(Math.random() * H.length) | 0]; if (say) ui.shout(...say); if (running()) { add('smash', { in: 500, through: 1000, down: 1500 }[what], { in: 'HOUSE CALL', through: 'SHORTCUT', down: 'OPEN PLAN' }[what]); ev('house'); } },
    // the beavers' dam: broken, driven across, or a log of theirs run over
    dam(stage) { if (running()) { add('smash', stage > 2 ? 1500 : 500, stage > 2 ? 'DAM BUSTER' : 'DAM IT'); ev('dam'); } }, pondCross() { if (running()) { add('tricks', 400, 'POND LIFE'); ev('pond:cross'); } }, beaverLog() { if (running()) add('smash', 80, 'FIREWOOD'); }, beaver() { if (running()) add('tricks', 60, 'BEAVER BOUNCE'); }, get wantsPond() { return running() && s.dares.some((q) => q.on === 'pond:cross' && !q.done); },
    timber(n) { if (running()) { add('smash', 60, 'TIMBER'); ev('timber'); } if (n === 10 || n === 40) ui.shout(...(n === 10 ? ['LUMBERJACK', 'THOSE WERE SOMEBODY’S'] : ['THAT WAS A FOREST', 'NOW IT IS A VIEW'])); }, sign() { if (running()) { add('smash', 80, 'ILLITERATE'); ev('sign'); } },
    found(first) { if (running() && once('found')) { add('tricks', first ? 3000 : 800, first ? 'YOU FOUND IT' : 'BACK FOR MORE'); ev('found'); } },
    // the truck's tricks (tricks.js) and the big hill (bigclimb.js)
    trick(pts, name) { if (running()) add('tricks', pts, name); },
    donut(n, corn) { if (!running()) return; ev('donut'); ev('donut:row', n, 'most'); if (corn) ev('donut:corn'); },
    // anything with a word of its own: what = the word, pts and name = what it is worth, v and how as in ev()
    did(what, { pts = 0, name = '', cat = 'tricks', v = 1, how = 'count', key = null } = {}) { if (!running()) return; if (pts) add(cat, pts, name); ev(what, v, how, key); },
    // the tornado (tornado.js). A storm that starts in a run puts two more dares on the list; they are extra, and the bonus does not wait for them
    storm(what, v = 0, ef = 0) {
      if (!running()) return; const jolt = (k) => { s.bladder = Math.min(0.995, s.bladder + k * T.run.jolt); ui.jolt(); };
      if (what === 'begin') { if (out() || s.dares.some((q) => q.bonus)) return; const l = (cfg.storm?.dares || []).filter((q) => (q.peak || 0) <= v && (!q.for || q.for === (d.tank ? 'tank' : d.big ? 'truck' : 'kart')) && !(q.lift && (d.tank || v < (d.big ? 4 : 2)))), mix = l.sort(() => Math.random() - 0.5), rest = mix.filter((q) => !q.photo), shots = mix.filter((q) => q.photo).sort((a, b) => !!hooks.shot?.(a.photo) - !!hooks.shot?.(b.photo)), two = [rest[0], shots.length && Math.random() < 0.6 ? shots[0] : rest[1]].filter(Boolean); if (two.some((q) => q.photo === 'rainbow')) hooks.owe?.(); for (const q of two) s.dares.push({ ...q, bonus: true, have: 0, done: false, set: new Set() }); if (two.length) ui.list(s.dares); }
      else if (what === 'lift') { jolt(0.05); add('tricks', 1500, 'AIRBORNE'); ev('storm:lift'); } else if (what === 'landed') { jolt(0.05); add('tricks', 500, 'RETURNED TO SENDER'); } else if (what === 'close') { add('tricks', 2500, 'TOO CLOSE'); ev('storm:close'); } else if (what === 'probe') { add('tricks', 500, 'PROBE LAUNCHED'); ev('storm:probe'); } else if (what === 'sensors') add('tricks', v, 'SENSORS IN THE FUNNEL'); else if (what === 'all16') ev('storm:all16'); else if (what === 'sensor') add('tricks', 100, 'SENSOR'); else if (what === 'tow') { add('tricks', 500, 'TOWED IT THERE'); ev('storm:tow'); } else if (what === 'anchored') add('tricks', v, 'HELD ON'); else if (what === 'over') { add('tricks', v, 'IT WENT OVER YOU'); ev('storm:anchor'); } else if (what === 'nearly') add('tricks', v, 'NEAR MISS');
    }, rolled(ball, v) { if (running() && v > 3 && once(ball ? 'ball' : 'barrel')) add('smash', ball ? 400 : 200, ball ? 'KICK-OFF' : 'ROLL OUT THE BARREL'); }, hill(first) { if (running()) { add('tricks', first ? 10000 : 6000, 'TOP OF THE BIG ONE'); ev('top'); } },
    dog(what) { if (what === 'out') { ui.shout(...any(cfg.dog?.out, ['DOG!', 'IT WANTS THE TIRES'])); return; } if (!running()) return; if (what === 'bite') { s.bladder += 0.006 * T.run.jolt; ui.jolt(); if (once('bitten')) ui.shout(...any(cfg.dog?.bite, ['CHOMP', 'THAT WAS A TIRE'])); } else if (what === 'lost') { add('tricks', 800, 'OUTRAN THE DOG'); ev('dog'); } }, cat() { if (running()) { add('tricks', 60, 'CAT ASTROPHE'); } },
    rival() { if (running()) { add('smash', 2000, 'KRUSHED THE KRUSHER'); ev('rival'); } },
    sapling(i) { if (running() && once(`sap${i}`)) { add('smash', WORTH.sapling[0], 'SNAP'); ev('smash:sapling'); } }, swing() { if (running()) { add('smash', 50, 'SWING', once('swing')); ev('swing'); } },
    cloth() { if (running()) { add('smash', 60, 'LAUNDRY'); ev('laundry'); } }, blow() { ev('blow'); bank('stall'); }, soda() { ev('soda'); },
    bumped(kind, v, x) { if (!running()) return; if (kind === 'pool') ev('hit:pool'); if (kind === 'machine') { const t = Math.abs(x - N.TRUCK.x) < 6; ev(t ? 'hit:truck' : 'hit:conveyor'); } if (v > 7 && kind !== 'bush') { s.bladder += 0.008 * T.run.jolt * Math.min(2, v / 8); ui.jolt(); bank('crash'); } },
    // the bull got to you. Only the kart feels it
    bull(what) { if (!running() || what !== 'kart') return; s.bladder = Math.min(0.995, s.bladder + 0.02 * T.run.jolt); ui.jolt(); bank('crash'); },
    deer(v) { if (!running()) return; s.bladder += 0.006 * T.run.jolt; ui.jolt(); add('smash', 250, 'OH, DEER'); ev('deer'); }, squirrel() { if (running()) { add('tricks', 60, 'NEAR MISS'); ev('squirrel'); } },
    bear(what) {
      if (what === 'seen') { ui.shout('BEAR!', cfg.bear?.seen || 'DRIVE.'); if (running()) ev('bear:seen'); return; } if (!running()) { if (what === 'caught') ui.shout(...(cfg.bear?.caught || ['MAULED', 'A LITTLE'])); return; }
      if (what === 'caught') { s.bladder += 0.03 * T.run.jolt; ui.jolt(); bank('crash'); ui.shout(...(cfg.bear?.caught || ['MAULED', 'A LITTLE'])); } else if (what === 'lost') { add('tricks', 1500, 'OUTRAN A BEAR'); ev('bear'); } else if (what === 'bowled') { add('smash', 4000, 'BEAR BOWLING'); ev('bear'); ev('bear:bowled'); }
    },
    landed(hit) { if (running() && hit > 6) { s.bladder += 0.004 * T.run.jolt * Math.min(3, hit / 6); ui.jolt(); } },
  };

  // something held for a while (a slide, a berm): it counts once it has lasted, and again every second after
  function during(name, active, rate, dt, evs) {
    const h = s.hold[name] ||= { t: 0, pts: 0, n: 0, gap: 0 };
    if (active) { h.t += dt; h.gap = 0; h.pts += rate * dt; if (h.t > 0.4) { if (h.n < 1 + Math.floor((h.t - 0.4) / 1)) { h.n++; add('tricks', h.pts, null); h.pts = 0; } if (s.combo) s.combo.left = Math.max(s.combo.left, T.run.comboTime); ui.holding(name, r5(h.t * rate)); for (const e of evs || []) ev(e, dt, 'add'); } }
    else if (h.t > 0) { h.gap += dt; if (h.gap > 0.28) { if (h.n) { add('tricks', h.pts, null, false); ui.trick(name, r5(h.t * rate)); } s.hold[name] = null; } }
    return active && h.t > 0.4;
  }

  let was = { air: false }, sent = 0;
  // before the driving each frame: what the player may do, and the wobble when you really need to go
  function before(dt, inp) {
    const block = ['title', 'chug', 'drinking', 'dares', 'results', 'laundry', 'burst', 'home'].includes(s.mode);
    if (block) { Object.assign(inp, { steer: 0, gas: 0, turbo: false, hand: false, horn: false, look: false, brake: s.mode === 'home' ? 1 : s.mode === 'burst' ? 0.25 : 0 }); return; }
    if (running() && s.bladder > T.run.warn) { const k = clamp((s.bladder - T.run.warn) / (1 - T.run.warn)); inp.steer = clamp(inp.steer + (Math.sin(s.t * 6.1) * 0.6 + Math.sin(s.t * 9.7 + 1) * 0.4) * (0.12 + 0.2 * k) * T.run.wobble, -1, 1); view.c.sway = k * T.run.wobble; } else view.c.sway = 0;
  }
  function after(dt) {
    const got = caps.update(dt, d, view.cam.position, running() || s.mode === 'free');
    for (const c of got) collect(c);
    if (!running()) { s.phase += dt; return; }
    if (s.mode === 'finale') { if (s.combo) s.combo.left = T.run.comboTime; ui.hud({ bladder: s.bladder, warn: T.run.warn, points: total(), combo: s.combo && { pts: r5(s.combo.caps + s.combo.tricks + s.combo.smash), mult: s.combo.mult, left: 1 }, home: { show: false } }); return; }
    s.t += dt; const boost = turbo.s.boost, far = W.inGrounds(d.x, d.z), country = !far && !W.atHome(d.x, d.z) && W.COUNTY.inCounty(d.x, d.z);
    // ---- the bladder
    s.bladder += s.rate * (1 + (T.run.turboFill - 1) * boost) * dt; if (s.bladder > T.run.warn && !s.warned) { s.warned = true; sound.urgent(); ui.shout('GO HOME!', out() ? 'THE BLUE BOX. BY THE GAS STATION' : d.big ? 'PARK IT ON THE DRIVEWAY' : 'DRIVE INTO THE GARAGE'); }
    if (s.bladder >= 1) return burst();
    // ---- the tricks
    const speed = d.speed, slide = d.driftTime > 0 && speed > 2.5 && d.berm < 0.3 && !d.air, clear = !far && !country && d.z < -28 && N.clearAt(d.x, d.z) > 0.3, street = country ? d.surf === 4 : !far && W.HOOD.onRoad(d.x, d.z);
    let busy = during('DRIFT', slide, 40 + 60 * Math.min(1, Math.abs(d.beta) / 0.8), dt, ['drift', ...(clear ? ['drift:clearing'] : []), ...(street ? ['drift:street'] : [])]);
    const onBerm = d.berm > 0.4 && speed > 6 && !d.air; busy = during('BERM', onBerm, 90, dt) || busy; if (onBerm) { const b = W.bermAt(d.x, d.z)?.b; if (b && (s.hold.BERM?.t || 0) > 0.6 && s.over.berm !== b.name) { s.over.berm = b.name; ev('berm', 1, 'count', b.name); ev(`berm:${b.name}`); } } else if (d.berm < 0.05) s.over.berm = null;
    if (d.air) { s.airT += dt; busy = busy || s.airT > 0.3; if (!far && !country) over(); if (!was.air) s.jump = far || country ? null : nearJump(); }
    else if (s.airT > 0) { const a = s.airT; s.airT = 0; if (a > 0.45) { if (!d.big) add('tricks', a * a * 200, a > 0.95 ? 'BIG AIR' : a > 0.7 ? 'AIR' : 'HOP'); ev('air', a, 'most'); if (s.jump) { ev(`jump:${s.jump.kind}`, 1, 'count', s.jump.key); } } s.over.air = null; }
    was.air = d.air; if (busy && s.combo) s.combo.left = Math.max(s.combo.left, T.run.comboTime);
    if (s.combo) { s.combo.left -= dt; s.stop = speed < 0.8 && !d.air ? s.stop + dt : 0; if (s.stop > 0.7) bank('stop'); else if (motor.state === 'stalled' || motor.state === 'off') bank('stall'); else if (s.combo.left <= 0) bank('time'); }
    // ---- places and numbers the dares ask about
    sent += dt; if (sent > 0.1) { sent = 0; const mph = speed * 2.237; ev('speed', mph, 'most'); if (street && !country) ev('speed:street', mph, 'most'); if (country && d.surf === 4) ev('speed:county', mph, 'most'); if (far && d.x > W.GROUNDS.AT.x - W.GROUNDS.HX + 3 && once('grounds')) ev('gate:grounds'); ev('mud', d.mud, 'most'); if (!d.air && d.surf === 8 && speed > 1) ev('in:creek'); if (!far && !d.air && d.z < -135 && d.surf === 5) ev('in:pond'); if (!far && !country && d.z < -190 && d.y > 12.9 && !d.air && !W.bigAt(d.x, d.z)) { if (once('top')) add('tricks', 800, 'TOP OF THE HILL'); ev('top'); } if (!far && !country && d.z < -135) { const p = N.pileAt(d.x, d.z); if (p && p.a < 0.9) { const k = N.piles.indexOf(p); if (once(`pile${k}`)) add('smash', 80, 'PLOW'); ev('pile', 1, 'count', k); } } }
    // ---- home
    if (out()) { const H = W.GROUNDS.HOME, l = Math.hypot(d.x - H.x, d.z - H.z); if (l > 40) s.away = true; if (s.away && l < H.r && d.speed < 2.5 && !d.air) return home(); }
    if (Math.hypot(d.x - 11.2, d.z - 13) > 14) s.away = true;
    const B = d.tank ? { x0: 5, x1: 18, z0: 9, z1: 25 } : d.big ? { x0: 6.4, x1: 16.1, z0: 4, z1: 23 } : W.L.bay; if (d.x > B.x0 && d.x < B.x1 && d.z > B.z0 && d.z < B.z1 && !d.air && s.t > 3 && (!d.big || (s.away && d.speed < 2.5))) return home();           // (the truck starts on the driveway: it has to leave first, and stop there after)
    ui.hud({ bladder: s.bladder, warn: T.run.warn, points: total(), combo: s.combo && { pts: r5(s.combo.caps + s.combo.tricks + s.combo.smash), mult: s.combo.mult, left: clamp(s.combo.left / T.run.comboTime) }, home: way(), left: (1 - s.bladder) / s.rate });
  }
  function nearJump() { const f = (J) => Math.hypot(J.x - d.x, J.z - d.z) < 6.5; let i = d.z > 60 ? W.HOOD.jumpAt(d.x, d.z) : -1; if (d.z > 60) return i < 0 ? null : { kind: 'hood', key: i }; i = W.jumps.findIndex(f); if (d.z > -28) return i < 0 ? null : W.jumps[i].name === 'shed' ? { kind: 'shed', key: i } : { kind: 'yard', key: i }; i = N.nJumps.findIndex(f); if (i < 0) return null; const J = N.nJumps[i]; return { kind: J.log ? 'log' : J.creek ? 'creek' : J.small ? 'small' : 'quarry', key: i }; }
  function over() { const say = (k, name, pts) => { if (s.over.air === k) return; s.over.air = k; if (once(`over${k}`)) add('tricks', pts, name); ev(`over:${k}`); }; const h = d.y - W.heightAt(d.x, d.z); if (d.z < -28 && d.surf === 8 && s.airT > 0.12 && h > 0.1) say('creek', 'CREEK JUMP', 250); if (d.z < -135 && d.surf === 5 && s.airT > 0.15) say('pond', 'POND JUMP', 250); const S = W.L.shed; if (Math.abs(d.x - S.x) < S.w / 2 && Math.abs(d.z - S.z) < S.d / 2 && d.y > 2) say('shed', 'OVER THE SHED', 900); if (d.z > 60 && s.airT > 0.12) { const k = W.HOOD.under(d.x, d.z, d.y), o = k && { swim: ['OVER THE POOL', 600], row: ['CAR HOP', 600], road: ['JAYFLYING', 700], boxes: ['MIND THE GAP', 900] }[k]; if (o) say(k, ...o); const c = k === 'road' && hooks.below?.(); if (c && once('traffic')) { add('tricks', 2000, 'OVER TRAFFIC'); ui.shout(...(cfg.traffic?.over || ['OVER TRAFFIC', 'THEY WILL NEVER RECOVER'])); ev('over:traffic'); } } }
  function collect(c) {
    const seat = view.c.mode !== 'A', f = seat ? 3.4 : 0;          // (from the driver's seat it bursts out ahead, not in your eyes)
    fx.spark(c.x + Math.sin(d.yaw) * f, c.y - (seat ? 0.35 : 0), c.z + Math.cos(d.yaw) * f, c.gold ? (seat ? 16 : 40) : seat ? 6 : 12, c.gold ? '#ffd23a' : c.color || '#fff'); sound.cap(c.gold, s.combo?.n || 0); if (c.gold) return gold(c); s.capsGot++; add('caps', T.run.capPoints, 'CAP'); ev('cap');
  }
  function gold(c) {
    if (!save.gold.includes(c.id)) save.gold.push(c.id); const first = !save.said.gold; save.said.gold = true; keep(); s.goldGot++; ui.gold(c, letters(), first ? cfg.lines.gold.split('/').map((q) => q.trim()) : null);
    if (running()) { add('caps', T.run.goldPoints, 'GOLD CAP'); ev('gold'); }
  }
  // (the letters of JET: the last J, E and T of the two words)
  const letters = () => { const have = caps.list.filter((c) => c.gold && save.gold.includes(c.id)).map((c) => LETTERS.lastIndexOf(c.letter)); return [...LETTERS].map((l, i) => ({ l, on: have.includes(i) })); };

  // the way home, corner by corner: the quarry's gate, back through the woods to the gap, the side gate, the garage
  const GK = [(W.L.bay.x0 + W.L.bay.x1) / 2, 9], GT = [10.725, 14.6];          // (the driveway will do, in something big)
  let roadHome = null; const byRoad = () => (roadHome ||= W.measure([[158, Z1, 147], [-158, Z1, 169]]));          // (metres from each end of our street to the garage)
  function way() { if (out()) { const H = W.GROUNDS.HOME; return { x: H.x, z: H.z, far: Math.hypot(H.x - d.x, H.z - d.z), show: s.bladder > T.run.warn }; }
    const gone = W.inGrounds(d.x, d.z), P = W.GROUNDS.AT.x + W.GROUNDS.WAYIN.x; if (gone && d.x > P + 2) return { x: P - 2, z: W.GROUNDS.WAYIN.z, far: Math.hypot(P - d.x, W.GROUNDS.WAYIN.z - d.z) + byRoad().far(P, W.GROUNDS.WAYIN.z), show: s.bladder > T.run.warn };
    if (!W.atHome(d.x, d.z) && (gone || W.COUNTY.inCounty(d.x, d.z) || W.COUNTY.off(d.x, d.z) < 1)) { const p = byRoad().step(d.x, d.z, 18), end = Math.abs(p.x) < 160; return { x: end ? Math.sign(p.x) * 140 : p.x, z: p.z, far: byRoad().far(d.x, d.z), show: s.bladder > T.run.warn }; }
    let p; const G = d.big ? GT : GK, Q = W.ARENA; if (W.RACE.inRace(d.x, d.z)) p = [W.RACE.GATE.x + 6, W.RACE.GATE.z]; else if (Q.inArena(d.x, d.z)) p = d.x > Q.DOOR.x1 - 4 ? [Q.DOOR.x1 - 6, Q.DOORS.reduce((a, b) => (Math.abs(b.z - d.z) < Math.abs(a.z - d.z) ? b : a)).z] : d.x > Q.DOOR.x0 - 2 ? [Q.DOOR.x0 - 6, d.z] : [Q.arch.x - 2, Q.arch.z]; else if (W.bigAt(d.x, d.z)) p = [-49.5, -165]; else if (d.z < N.N.z0 + 2 || (d.z < -212 && d.y > 9)) { const H = N.hill, i = W.VALLEY.along(d.x, d.z), h = H[Math.max(0, i - 22)]; p = i < 26 ? [29.5, -189] : [h.x, h.z]; } else if (d.z < N.N.gateZ + 1) p = [N.gate.x, N.N.gateZ + 4]; else if (d.z < -23) p = [18.3, -22]; else if (d.z > N1 - 4 && d.z < S1 && Math.abs(d.x - 11) > 26) p = [11 + Math.sign(d.x - 11) * Math.max(0, Math.abs(d.x - 11) - 30), Z1]; else if (d.z > S1) { const c = W.HOOD.CROSS.reduce((a, b) => (Math.abs(b - d.x) + Math.abs(b - 11) * 0.5 < Math.abs(a - d.x) + Math.abs(a - 11) * 0.5 ? b : a)); p = Math.abs(d.x - c) < 9 ? [c, Z1] : [c, d.z > 90 ? Z2 : d.z > 64 ? ALLEY : S1 + 5]; } else if (d.z < 9 && d.x > -31 && d.x < 34 && !(d.x > 5 && d.x < 16.4 && d.z > 3)) p = [24.1, 11.5]; else if (d.z < 13 && d.x > 17) p = [18.5, 14.5]; else p = G; return { x: p[0], z: p[1], far: Math.hypot(G[0] - d.x, G[1] - d.z), show: s.bladder > T.run.warn }; }

  // ---------------------------------------------------------------- the end of it
  function home() { bank('home'); s.mode = 'home'; s.phase = 0; hooks.kill(); ui.runOn(false); ui.away('SLAM!'); sound.clip('door', 0.9); view.c.sway = 0; setTimeout(() => ui.away('AHHHH…'), 650); setTimeout(() => sound.clip('pee', 0.6, 1, 1.5), 620); setTimeout(() => { ui.away(''); sound.clip('flush', 0.9, 1, 4); }, 2150); setTimeout(() => results(true), 2700); }
  function burst() { bank('crash'); s.bladder = 1; s.mode = 'burst'; s.phase = 0; hooks.kill(); ui.runOn(false); view.c.sway = 0; ui.away('CAN’T HOLD IT!', true); sound.clip('run', 0.5); setTimeout(() => { if (s.mode === 'burst') laundry(); }, 1700); }
  // the joke: a slow look at the clothesline, and whose jeans are on it
  function laundry() { s.mode = 'laundry'; hooks.laundry(s.map); ui.away(null); ui.laundry(); setTimeout(() => { if (s.mode === 'laundry') results(false); }, T.run.laundry * 1000); }
  let noted = -1; const pickNote = () => { const l = out() && cfg.grounds.pool || cfg.pool; let k; do k = (Math.random() * l.length) | 0; while (k === noted && l.length > 1); noted = k; return l[k]; };
  function results(ok) {
    const c = s.cats, core = s.dares.filter((q) => !q.bonus), list = core.filter((q) => q.done).length, of = core.length, all = list === of, key = out() ? 'bestTank' : 'best', listPts = ok ? (all ? T.run.listBonus : 0) : 0, base = c.caps + c.tricks + c.smash + listPts, m = mult(), full = r5(base * m), tot = ok ? full : r5(full * T.run.keep), was = save[key] || 0, best = tot > was;
    save.runs++; if (ok) save.home++; if (best) save[key] = tot; keep(); s.last = { ok, tot }; s.mode = 'results'; ui.away(null); hooks.stage(s.map); view.c.fixed = null;
    if (ok) sound.cheer(0.8, true);
    ui.results({ ok, bottles: s.bottles, secs: s.t, rows: [['BOTTLE CAPS', `${s.capsGot}${s.goldGot ? ` + ${s.goldGot} GOLD` : ''}`, c.caps], ['TRICKS', '', c.tricks], ['SMASHING', '', c.smash], ['THE SMASH LIST', `${list} OF ${of}`, listPts], ['BOTTLES', `x${m}`, r5(base * m) - base], ...(ok ? [] : [['LAUNDRY BILL*', '', tot - full]])], total: tot, best: save[key] || 0, was, map: s.map, record: best && tot > 0, dares: s.dares, line: (out() ? null : ok ? (all ? cfg.lines.done : null) : cfg.lines.missed)?.split('/').map((q) => q.trim()) || null, note: cfg.pool ? pickNote() : null, letters: letters(), keep: Math.round(T.run.keep * 100) });
  }

  // for the panel's buttons
  const debug = {
    fill() { if (running()) s.bladder = Math.max(s.bladder, T.run.warn + 0.01); }, full() { if (running()) s.bladder = 0.985; }, empty() { if (running()) { s.bladder = 0.02; s.warned = false; } }, dare() { const q = s.dares.find((o) => !o.done); if (running() && q) finish(q); },
    gold() { save.gold = []; save.said.gold = false; keep(); let k = 0; for (const c of caps.list) if (c.gold) { c.home ||= [c.x, c.y, c.z]; const a = d.yaw, f = 7 + k * 5; c.x = d.x + Math.sin(a) * f; c.z = d.z + Math.cos(a) * f; c.y = W.heightAt(c.x, c.z) + 0.8; c.got = false; k++; } }, goldBack() { for (const c of caps.list) if (c.home) [c.x, c.y, c.z] = c.home; },
    results() { if (!s.cats) { s.cats = { caps: 3200, tricks: 5400, smash: 2150 }; s.dares = pick(); s.capsGot = 22; } if (running()) bank('home'); ui.runOn(false); results(true); }, fail() { if (running()) { s.bladder = 1; } }, forget() { Object.assign(save, { gold: [], best: 0, bestTank: 0, runs: 0, home: 0, said: {}, lastDares: [] }); keep(); caps.reset([]); },
  };
  return {
    save, keep, s, visit, leave, title, chug, drink, free, begin, before, after, on, debug, running, plan, way, get inRun() { return running(); }, get blocked() { return !['run', 'finale', 'free'].includes(s.mode); } };
}
