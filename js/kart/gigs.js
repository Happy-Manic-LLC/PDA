// Go-kart test: the delivery jobs. It is the late nineties: a pager on the dashboard goes off, there is a clipboard with up to three jobs on it, you
// fetch the food from the SOGGY BUN (bun.js), try to keep it in the bag, and throw it at a house (toss.js). This file is the rules and the money.
// What the jobs are, what they pay and everything anybody says is in config/kart-gigs.json. The cash, the stars and what was bought are kept in
// this browser under a key of their own: they have nothing to do with the points, and nothing to do with the main game.
// (Three of the jobs are not food at all: jobs.js.) Two food orders in three want it done a certain way (asks.js), and what is in the bag smells (hungry.js).
import { game, onSwitch, read, write } from './store.js';
import { C as WX, R as SKY } from './weather.js';
import { DZ, HOUSE, inLot, LANE } from './bunplan.js';
const soakedLine = (L, sum) => { if (!game.truck || !SKY.heavy || sum <= 0) return 0; const v = Math.round(sum * WX.gigs.extra); L.push([WX.gigs.line, v]); return v; }, rained = (r) => { if (!game.truck || !SKY.heavy) return r; const l = WX.reviews[r.n > 3 ? 'good' : 'bad']; return { ...r, text: `${r.text} ${l[(Math.random() * l.length) | 0]}` }; };
const KEY = 'pda.kart.gigs', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, any = (l) => l?.[(R() * l.length) | 0] ?? '', r5 = (v) => Math.round(v);
export const TRUCKS = ['truck', 'shaken', 'flip'];
const DOOR = { x: -190.6, z: 68 + DZ }, BUN = { x: -177, z: HOUSE.z0 + 7 };          // where you turn in off the west road

export function buildGigs({ T, words, d, run, ui, bun, bunOn, toss, rig, snd, fx, fries, storm, quiet, vehicle, view, cab, phone, cheer, jobs, gone, rang, horning = () => false, beep = () => {}, slow = () => {} }) {
  const book = {}, load = onSwitch(() => { Object.assign(book, { cash: 0, total: 0, done: 0, stars: 0, rated: 0, fed: 0, streak: 0, lastAsk: '', own: [], use: { horn: 'train', dash: 'none', ring: 'stock', flame: 'fire' }, dares: {} });
  try { const p = JSON.parse(read(KEY) || '{}'); for (const k of ['cash', 'total', 'done', 'stars', 'rated', 'fed', 'streak']) if (Number.isFinite(p[k]) && p[k] >= 0) book[k] = p[k]; if (p.fed === undefined) book.fed = book.done; if (typeof p.lastAsk === 'string') book.lastAsk = p.lastAsk; if (Array.isArray(p.own)) book.own = p.own.filter((v) => typeof v === 'string'); for (const k in book.use) if (typeof p.use?.[k] === 'string' && words.shop[k]?.items.some((i) => i.id === p.use[k])) book.use[k] = p.use[k]; for (const q of words.dares) if (p.dares?.[q.id]) book.dares[q.id] = 1; } catch { /* private mode */ } }); load();
  const keep = () => { try { write(KEY, JSON.stringify(book)); } catch { /* private mode */ } };
  const s = { t: 0, open: [], job: null, next: 22, n: 0, stormed: false, said: '', was: [], fresh: 0, last: null, sp: 0, spT: 0, shout: 0, owe: 0, lastAsk: '', horn: false }, avg = () => (book.rated ? book.stars / book.rated : 0), inTruck = () => TRUCKS.includes(vehicle()), free = () => run.s.mode === 'free' && !gone?.();
  const far = [...toss.stops].sort((a, b) => Math.hypot(a.f.x - BUN.x, a.f.z - BUN.z) - Math.hypot(b.f.x - BUN.x, b.f.z - BUN.z)), pick = (l, n, not = []) => { const o = l.filter((q) => !not.includes(q)), out = []; while (out.length < n && o.length) out.push(o.splice((R() * o.length) | 0, 1)[0]); return out; };
  const away = (l) => { let { x, z } = BUN, m = 0; for (const q of l) { const a = q.stand ? 330 : q.f.x, b = q.stand ? -334 : q.f.z; m += (Math.abs(a - x) + Math.abs(b - z)) * 0.93; x = a; z = b; } return Math.round(m / 10) * 10; };

  // ---------------------------------------------------------------- special requests: about two orders in three, never the first two of a new game, never the same one twice running, and only at a house it can be done at
  const ASKS = words.asks || [], FRESH = 2, mealOf = (k) => ['fries', 'drink', k.food === 'tray' ? 'bag' : k.food];
  function askFor(o, id = null) { if (!game.truck || o.k.storm || o.stops.some((q) => q.stand) || !T.gigs.asks.on && !id) return null; const at = o.stops.length - 1, l = ASKS.filter((c) => (id ? c.id === id : c.id !== s.lastAsk && c.id !== book.lastAsk && !s.open.some((q) => q.ask?.c.id === c.id)) && toss.asks.fits(c, o.stops[at])); if (!l.length) return null; let w = l.reduce((a, c) => a + (c.weight || 1), 0) * R(); const c = l.find((q) => (w -= q.weight || 1) <= 0) || l[0]; return { c, at, won: false, lost: false, shown: false }; }
  const askNow = () => { const o = s.job; return o?.ask && o.phase === 'carry' && toss.s.at === o.ask.at ? o.ask : null; }, tipUp = () => 1 + 0.1 * Math.min(5, book.streak);

  // ---------------------------------------------------------------- a job, made up on the spot out of the config file
  function make(k) {
    if (k.job) { const o = { id: ++s.n, k, title: k.title, order: k.order, pay: k.pay, stops: [], note: any(k.notes), by: any(k.by || words.names), left: T.gigs.expire, phase: 'open', bill: {}, billed: 0, marks: [], hurt: new Set() }; jobs.make(o); return o; }
    const live = s.open.concat(s.job || []).flatMap((o) => o.stops), n = k.stops || 1, near = far.slice(0, Math.ceil(far.length * 0.4)), off = far.slice(Math.floor(far.length * 0.55)); let stops = k.to === 'stadium' ? [toss.bowl] : pick(k.to === 'near' ? near : k.to === 'far' ? off : far, n, live); if (stops.length < n) stops = pick(far, n);
    if (n > 1) stops.sort((a, b) => a.f.x - b.f.x); const B = words.big, big = book.rated >= B.after && avg() >= B.from && !k.storm && R() < B.share, bad = book.rated >= 2 && avg() < 2 && !k.storm;
    const o = { id: ++s.n, k, title: big ? `${B.title} ${k.title.replace(/^ONE /, '')}` : k.title, order: k.order, pay: Math.round(k.pay * (k.times || 1) * (big ? B.pay : 1)), spill: k.spill * (big ? B.spill : 1), stops, big, note: any(bad ? words.nervous : k.notes), by: any(words.names), far: away(stops), left: T.gigs.expire, phase: 'open', bill: {}, billed: 0, touched: false, at: 0, food: 100, heat: 100, earned: 0, tips: 0, marks: [], hurt: new Set(), items: mealOf(k), ask: null, landed: [], pest: null };
    if (game.truck && book.fed >= FRESH) { s.owe += T.gigs.asks.often; if (R() < s.owe && (o.ask = askFor(o))) { s.owe -= 1; s.lastAsk = o.ask.c.id; } } return o;
  }
  // (the ones that run out. A lasting one, PUT IT BACK, stays on the clipboard until it is done, and does not take up one of the three places)
  const short = () => s.open.filter((o) => !o.k.lasts);
  function post(id, quiet = false) { const k = words.kinds.find((q) => q.id === id); if (!k || s.job?.k === k || s.open.some((o) => o.k === k)) return !!k; if (!inTruck() && !quiet) return false; const o = make(k); o.left = Infinity; s.open.unshift(o); if (!quiet) { snd.pager(); cab.buzz(); view.page(o); s.next = Math.max(s.next, 30); } view.redraw(); return true; }
  const unpost = (id) => { s.open = s.open.filter((o) => o.k.id !== id); if (s.job?.k.id === id) { s.job = null; jobs.quit(); } view.redraw(); }, earn = (n) => { book.cash += n; book.total += n; keep(); }, spend = (n) => { const q = Math.min(book.cash, n); book.cash -= q; keep(); view.redraw(); return q; };
  function page(k = null) {
    // (what sort of job first, then which one. Never the same sort three times running)
    const down = storm.S.stage === 'down', sort = (q) => q.job || 'food', worn = s.was.length > 1 && s.was[0] === s.was[1] ? s.was[0] : ''; let l = words.kinds.filter((q) => !q.lasts && (q.storm ? down : !down) && !s.open.some((o) => o.k.id === q.id) && (!q.stars || avg() >= q.stars) && (down || sort(q) !== worn)); if (!k && !down) { const M = words.mix, S = [...new Set(l.map(sort))]; let w = S.reduce((a, q) => a + (M[q] || 1), 0) * R(); const g = S.find((q) => (w -= M[q] || 1) <= 0) || S[0]; l = l.filter((q) => sort(q) === g); } if (!k) { let w = l.reduce((a, q) => a + (q.weight || 1), 0) * R(); k = l.find((q) => (w -= q.weight || 1) <= 0) || l[0]; } if (!k) return null;
    s.was = [sort(k), ...s.was].slice(0, 2); const o = make(k); s.open.push(o); while (short().length > 3) s.open = s.open.filter((q) => q !== short()[0]); snd.pager(); cab.buzz(); view.page(o); view.redraw(); return o;
  }
  // it can wait: not while there is something else on, and nothing but the one kind of order while there is a tornado on the ground
  function pages(dt) {
    for (const o of s.open) o.left -= dt; if (s.open.some((o) => o.left <= 0)) { s.open = s.open.filter((o) => o.left > 0); view.redraw(); }
    if (!T.gigs.on || !free() || !inTruck()) return; const down = storm.S.stage === 'down', still = quiet(); if (!down) s.stormed = false; else if (!s.stormed && !still && storm.S.t > 6 && short().length < 3) { s.stormed = true; page(); s.next = Math.max(s.next, 40); return; }
    s.next -= dt; if (s.next > 0) return; if (still || down || short().length >= 3) { s.next = 6; return; } page(); s.next = T.gigs.every * (0.8 + 0.4 * R());
  }

  // ---------------------------------------------------------------- taking one, and the food
  function accept(id) {
    const o = s.open.find((q) => q.id === id); if (!o || s.job || !inTruck()) { snd.no(); return false; } s.open = s.open.filter((q) => q !== o); s.job = o; s.last = null; rang?.(); if (o.k.job) { toss.set([]); jobs.start(o); snd.tick(); view.shut(); ui.shout(o.title, o.k.first, 2.6); view.redraw(); return true; } if (o.ask && (o.ask.c.id === book.lastAsk || !toss.asks.fits(o.ask.c, o.stops[o.ask.at]))) o.ask = askFor(o); if (o.ask) { book.lastAsk = o.ask.c.id; keep(); if (o.ask.c.says) setTimeout(() => { if (s.job === o) beep(o.ask.c.says); }, 5200); } o.phase = 'order'; o.mend = true; s.last = null; toss.set(o.stops, 0); snd.tick(); view.shut(); ui.shout(o.title, 'THE SOGGY BUN FIRST. THEN THE HARD PART.', 2.4); view.redraw(); return true;
  }
  // QUIT JOB: nothing for it, and one star
  // (not the lasting one: it goes back on the clipboard as it is, and nobody minds)
  function quit() { const o = s.job; if (!o) return; s.job = null; if (o.k.lasts) { jobs.quit(); o.phase = 'open'; s.open.unshift(o); s.next = Math.max(s.next, 12); ui.shout(...(o.k.parked || ['IT CAN WAIT', ''])); snd.tick(); view.redraw(); return; } if (o.k.job) jobs.quit(); else { bun.put(); toss.set([]); cab.bag(null); } s.next = Math.max(s.next, 20); const r = rate(1, 'quit'); keep(); view.receipt({ head: o.k.business, title: 'YOU QUIT', lines: [[o.title, 0]], sum: 0, stars: r.n, text: r.text, by: o.by }, 6); snd.no(); view.redraw(); }
  // you changed games in the middle of it: nobody minds, nobody is paid
  function leave() { const o = s.job; s.job = null; s.open = []; s.next = 22; if (o?.k.job) jobs.quit(); else if (o) { bun.put(); toss.set([]); cab.bag(null); } view.shut(); view.redraw(); }
  // the very first one arrives by itself, and it waits for as long as it takes
  function first(id) { const k = words.kinds.find((q) => q.id === id); if (!k || s.job) return; s.open = s.open.filter((q) => q.k !== k); const o = make({ ...k, to: 'near' }); o.k = k; o.big = false; o.left = Infinity; s.open.unshift(o); snd.pager(); cab.buzz(); view.page(o); accept(o.id); }
  // one of the odd jobs is over: r = { lines, stars, why, text }. (Never less than nothing)
  function finish(o, r) {
    if (s.job !== o) return; api.told?.('job'); const wash = r.dry ? (q) => q : rained, n = wash(r.text ? { n: clamp(Math.round(r.stars), 1, 5), text: r.text } : rate(r.stars, r.why));          // (dry: it is raining because of how the job went. Nobody pays extra for that)
     if (r.text) { book.stars += n.n; book.rated++; } const L = [...r.lines], N = words.costs; for (const k in o.bill) L.push([N[k] || k.toUpperCase(), -o.bill[k]]); const all0 = L.reduce((a, q) => a + q[1], 0), all = all0 + (r.dry ? 0 : soakedLine(L, r5(all0))), sum = Math.max(0, r5(all));
    // (r.paid: what of it you have had already)
    { const due = Math.max(0, sum - (r.paid || 0)); book.cash += due; book.total += due; } book.done++; keep(); s.job = null; s.last = { sum, o, r: n, how: r.how }; s.next = Math.max(s.next, 25); snd.register(); view.receipt({ head: o.k.business, title: r.time ? `${o.place}, IN ${r.time}` : o.place, lines: L, sum, even: all < 0, stars: n.n, text: n.text, by: o.by }, 9); if (r.big) cheer(1); view.redraw();
  }
  const say = (who, text, loud = false) => { const secs = clamp(text.length * 0.052, 1, 4.6); (loud ? snd.shout : snd.speak)(secs, bun.speaker); view.say(who, text, secs + 2.2); return secs; };
  // some of it is not in the bag any more. v = how much of a hundred
  function spill(v) {
    const o = s.job; if (!o || o.phase !== 'carry' || !(v > 0)) return; v *= o.spill * T.gigs.spill; const was = o.food; o.food = Math.max(0, o.food - v); s.sp += was - o.food; if (o.food < 25 && was >= 25) ui.shout('THE TIP IS GONE', 'IT WAS IN THE FRIES', 2); else if (o.food < 50 && was >= 50) ui.shout('HALF OF IT', 'IS IN THE CAB NOW', 1.8);
  }
  // it is shown a few times a second at most, all that has gone since the last time at once
  function mess(dt) {
    if ((s.spT -= dt) > 0 || s.sp < 1.2) { if (s.sp > 0 && s.sp < 1.2 && s.spT < -1) s.sp = 0; return; } const v = s.sp, o = s.job; s.sp = 0; s.spT = 0.3; if (!o) return; const p = cab.where(); if (o.k.food !== 'shake') fries.toss(Math.min(26, 3 + Math.round(v * 1.1)), p.x, p.y + 0.35, p.z, d.vx, d.vy || 0, d.vz, 1.5); if (v > 5) { snd.slosh(v / 30); cab.splash(clamp(v / 28, 0.2, 1)); } else snd.rustle(p); view.jolt(); }
  const heatOf = (o) => (o.k.food === 'shake' ? ['STILL A SOLID', 'SOFT', 'SOUP'] : ['HOT', 'WARM', 'COLD'])[o.heat > 62 ? 0 : o.heat > 25 ? 1 : 2];

  // ---------------------------------------------------------------- the SOGGY BUN: the board, the window, and what you broke
  function bill(what, much) { const o = s.job; if (o && ['order', 'talk', 'window', 'hand', 'carry'].includes(o.phase)) { o.bill[what] = (o.bill[what] || 0) + much; o.billed += much; if (what === 'awning') o.touched = true; view.jolt(); } if (s.t > s.shout) { s.shout = s.t + 2.6; say('MANAGER', any(words.manager[what] || words.manager.awning), true); } }
  Object.assign(bunOn, { charge: bill, scuff() { if (s.job) s.job.touched = true; }, down() { s.shout = 0; say('MANAGER', any(words.manager.down), true); s.shout = s.t + 4; }, flat() { say('MANAGER', any(words.manager.flat), true); s.shout = s.t + 4; } });
  const eye = { x: 0, y: 0, z: 0 };
  function lane(o, dt) {
    // (it is put back together when you are out of sight of it, or near enough)
    if (o.mend && bun.st.near > 34) { o.mend = false; bun.tape(); }
    if (o.phase === 'order' && (!bun.menuUp || bun.st.flat)) o.phase = 'window';
    if (o.phase === 'order' && bun.stopped(d, 'menu')) { o.phase = 'talk'; o.step = 0; o.wait = 0; }
    // (straight past the board to the window: the arm has seen it before)
    if (o.phase === 'order' && bun.stopped(d, 'window')) { say('SPEAKER', any(words.skipped)); o.phase = 'window'; }
    if (o.phase === 'talk') { if ((o.wait -= dt) <= 0) { const n = o.step++; if (n === 0) o.wait = say('SPEAKER', any(words.garble)) + 0.5; else if (n === 1) o.wait = say('SPEAKER', `${o.stops.length > 1 ? '' : 'THAT IS '}${o.order.toUpperCase()}. KZZT. ${o.pay} DOLLARS. FOR YOU.`) + 0.6; else { say('SPEAKER', any(words.drive)); o.phase = 'window'; } } }
    if (o.phase === 'window' && bun.stopped(d, 'window')) { const p = rig().point('eye', cab.V), w = bun.window(); eye.x = p.x; eye.y = p.y; bun.offer(o.k.food, clamp(Math.abs(p.x - w.x) - 1.0, 1.2, 3.4), clamp(Math.atan2(p.y - w.y - 0.25, Math.max(1.4, Math.abs(p.x - w.x) - 0.6)), 0, 0.75)); snd.rustle(w); o.phase = 'hand'; o.wait = 0; }
    if (o.phase === 'hand') { const q = bun.at(d); if (Math.abs(q.s - bun.STOP.window) > 4.2 || q.d > LANE.half + 4) { bun.put(); o.phase = 'window'; } else if (bun.arm.k > 0.9 && (o.wait += dt) > 0.55) { bun.taken(); snd.rustle(); o.phase = 'carry'; o.food = o.heat = 100; cab.bag(o.k.food); view.jolt(); ui.shout('ORDER UP', o.stops.length > 1 ? 'THREE BAGS. THREE HOUSES. DRIVE LIKE IT IS SOUP.' : 'DRIVE LIKE IT IS SOUP', 2.2); } }
  }

  // ---------------------------------------------------------------- at the other end
  const TIP = { ask: 2, mat: 2, porch: 1, lawn: 0.5, roof: 0, window: 0, dog: 0 }, SAYS = { mat: ['PERFECT', 'DEAD CENTER ON THE MAT'], porch: ['ON THE PORCH', 'LIKE A PROFESSIONAL. ALMOST'], lawn: ['ON THE LAWN', 'THEY WILL FIND IT'], roof: ['ON THE ROOF', 'THE CUSTOMER HAS SOMETHING TO SAY'], window: ['DELIVERED. TECHNICALLY.', 'MINUS $20 FOR THE GLASS'], drive: ['DRIVE-BY DINNER', 'TRIPLE TIP. NEVER EVEN BRAKED'], stand: ['CAUGHT IT', 'ONE HAND'] };
  function rate(n, why) { n = clamp(Math.round(n), 1, 5); book.stars += n; book.rated++; return { n, text: any(words.reviews[why]) || any(words.reviews[n]) }; }
  // what the animals do to it (hungry.js). One thing out of the bag; and when there is nothing left in it, that was the job
  const WORTH = { fries: 20, drink: 20 }; function take(who) { const o = s.job; if (o?.phase !== 'carry' || !o.items.length) return null; const it = o.items.shift(); o.food = o.items.length ? Math.max(1, o.food - (WORTH[it] || 60)) : 0; cab.bag(o.items.length ? o.k.food : null); view.jolt(); view.redraw(); if (!o.items.length) eaten(who); return it; }
  function nibble(v, who) { const o = s.job; if (o?.phase !== 'carry') return; const was = o.food; o.food = Math.max(0, o.food - v); for (const q of [66, 33]) if (was >= q && o.food < q && o.items.length > 1) o.items.shift(); if (o.food <= 0) { o.items.length = 0; cab.bag(null); eaten(who); } }
  function eaten(who) { const o = s.job, q = toss.now || o.stops[0], P = words.pests[who]; s.job = null; book.streak = 0; book.fed++; book.stars += P.stars; book.rated++; keep(); s.last = { sum: 0, o, r: { n: P.stars, text: P.review }, how: who }; s.next = Math.max(s.next, 25); api.told?.('job'); view.receipt({ title: q?.name || '', lines: [[o.title, 0], [P.line, 0]], sum: 0, stars: P.stars, text: P.review, by: o.by }, 10); view.redraw(); toss.set([]); }
  const dare = (id) => { const q = words.dares.find((o) => o.id === id); if (!q || book.dares[id]) return 0; book.dares[id] = 1; book.cash += q.pay; book.total += q.pay; s.dared = q; setTimeout(() => { snd.register(); ui.shout(q.text, `CROSSED OFF THE CLIPBOARD. +$${q.pay}`, 2.6); }, 2600); return q.pay; };
  const tossOn = {
    food: () => (askNow() ? s.job.items[0] : s.job?.k.food) || 'bag', ask: (at) => (s.job?.ask?.at === at ? s.job.ask.c : null), many: () => !!askNow(), left: () => (askNow() ? s.job.items.length : 1), bit: () => s.job?.items[0] || 'fries', fed(who) { snd.toss(); take(who || 'dog'); }, slow,
    seen() { ui.shout('SHE SAW THAT', 'NOBODY THREW ANYTHING', 2); }, lost(a, why) { const o = s.job; if (!o?.ask) return; o.ask.lost = true; ui.shout(why, 'THE PORCH IS FINE. THE PORCH WAS ALWAYS FINE', 2.6); view.redraw(); }, horn: horning, allmissed() { ui.shout('THE BAG IS EMPTY', 'DRIVE OVER IT AND TRY AGAIN', 2.2); }, ask_sound(k, p) { snd.ask?.(k, p); },
    // (one that waits on the lawn for a miss. It is the same dog, and there is only one)
    dogs() { const o = s.job; if (!game.truck) return true; if (o?.pest !== 'dog' || o.pestT) return false; o.pestT = 1; return true; },
    thrown() { snd.toss(); if (askNow()) { s.job.items.shift(); cab.bag(s.job.items.length ? s.job.k.food : null); view.redraw(); return; } cab.bag(s.job && s.job.at < s.job.stops.length - 1 ? s.job.k.food : null); view.redraw(); },
    landed(zone, to, won) { const o = s.job; if (!o) return; if (askNow()) return landedOne(o, zone, to, won); snd.splat(to, o.k.food === 'shake' ? 1 : 0.5); fries.toss(o.k.food === 'shake' ? 0 : 5, to.x, to.y + 0.2, to.z, 0, 1, 0, 1); const by = toss.s.v > 5 && (zone === 'mat' || zone === 'porch') && !toss.now?.stand; o.by2 = by; if (zone === 'miss') { ui.shout('MISSED', 'DRIVE OVER TO IT AND TRY AGAIN', 2); o.food = Math.max(5, o.food - 15); return; } const S = by ? SAYS.drive : toss.now?.stand && (zone === 'mat' || zone === 'porch') ? SAYS.stand : toss.flatOf(toss.now?.house || {}) && zone === 'mat' ? ['ON THE CHAIR', 'STILL HUNGRY. NOT FOR LONG'] : SAYS[zone]; ui.shout(...S, 2.4); if (toss.now?.stand) cheer(zone === 'lawn' ? 0.7 : 1.3); },
    bell(at) { if (at) snd.doorbell(at); }, took(at) { snd.rustle(at); }, back(gone, kind) { const o = s.job; if (!o) return; if (askNow()) o.items.push(kind || 'bag'); cab.bag(o.k.food); snd.rustle(); if (gone) o.food = Math.max(5, o.food - 30); view.redraw(); }, dog() { ui.shout('THE DOG HAS IT', 'YOU HAVE A HORN, YOU KNOW', 2.2); },
    done(zone, v) {
      const o = s.job; if (!o) return; const q = toss.now, by = o.by2 = askNow() ? toss.s.to?.v > 5 && (zone === 'mat' || zone === 'porch') : o.by2, part = o.pay / o.stops.length, A = askNow(), m = by ? 3 : TIP[zone] ?? 0, tip = o.food < 25 ? 0 : (A?.won ? tipUp() : 1) * part * 0.5 * m * (0.35 + 0.65 * o.food / 100) * (0.55 + 0.45 * o.heat / 100), flat = q?.house && toss.flatOf(q.house); void v; o.earned += part; o.tips += tip; if (zone === 'window') { o.bill.glass = (o.bill.glass || 0) + 20; o.billed += 20; }
      // (the request: paid on top, and another one in a row. Or not, and then the row is over)
      if (A) { if (A.won) { o.askPay = A.c.pay; o.more = Math.max(0, o.landed.filter((z) => z === 'ask' || z === 'mat' || z === 'porch').length - 1); } else book.streak = 0; }
      let n = 5, why = ''; const less = (k, w) => { n -= k; why ||= w; }; if (A?.won) why = `ask_${A.c.id}`; if (zone === 'dog') less(3, 'dog'); if (zone === 'roof') less(A ? 1.6 : 3.4, A ? 'askroof' : 'roof'); if (zone === 'window') less(2, 'window'); if (o.hurt.has('house')) less(2.5, 'house'); if (o.hurt.has('mailbox')) less(1.2, 'mailbox'); if (o.hurt.has('lawn')) less(1, 'lawnmower'); if (o.hurt.has('fence')) less(1, 'fence'); if (o.food < 25) less(2.5, 'empty'); else if (o.food < 60) less(1, ''); if (o.heat < 25) less(1, 'cold'); if (zone === 'lawn') less(0.7, ''); if (!why) why = flat ? 'chair' : q?.stand ? 'stands' : by ? 'driveby' : zone === 'mat' ? 'mat' : ''; const r = rate(n, n < 2.5 && !why ? '' : why); o.marks.push(r); o.hurt.clear();
      o.zone = zone; if (by) dare('driveby'); if (zone === 'mat' && !q?.stand) dare('mat'); const last = o.at + 1 >= o.stops.length; if (!last) { o.at++; view.receipt({ title: `${o.at} OF ${o.stops.length}`, stars: r.n, text: r.text, by: q.name }, 4.6); toss.next(); view.redraw(); return; } pay(o, r, q);
    },
  };
  function pay(o, r, q) {
    r = rained(r); if (!o.touched) dare('awning'); const ask = o.askPay || 0, more = ask ? (o.more || 0) * (words.askMore || 3) : 0; let sum = Math.max(0, r5(o.earned + o.tips + ask + more - o.billed)); const L = [[o.title, r5(o.earned)]], up = ask && tipUp() > 1.05 ? ` x${tipUp().toFixed(1)}` : ''; if (ask) L.push([o.ask.c.bill || o.ask.c.title, ask]); if (more) L.push([o.more > 1 ? 'AND THE OTHER TWO' : 'AND ANOTHER ONE', more]); if (o.tips >= 0.5) L.push([(o.by2 ? 'TIP, TRIPLE' : o.zone === 'mat' || o.zone === 'ask' ? 'TIP, DOUBLE' : 'TIP') + up, r5(o.tips)]); else L.push(['TIP', 0]); book.fed++; const N = { bar: 'CLEARANCE BAR', menu: 'MENU BOARD', can: 'TRASH CANS', window: 'OUR WINDOW', awning: 'THE AWNING', glass: 'THEIR WINDOW' }; for (const k in o.bill) L.push([N[k] || k, -o.bill[k]]); sum += soakedLine(L, sum);
    book.cash += sum; book.total += sum; book.done++; keep(); s.job = null; s.last = { sum, o, r }; api.told?.('job'); s.next = Math.max(s.next, 25); snd.register(); view.receipt({ title: q?.name || '', lines: L, sum, even: o.earned + o.tips + ask + more < o.billed, stars: r.n, text: r.text, by: o.by }, 9); view.redraw(); setTimeout(() => { if (!s.job && toss.s.st === 'gone') toss.set([]); }, 6000);
  }

  // one of the three has come down
  function landedOne(o, zone, to, won) {
    const A = o.ask, left = o.items.length, n = left ? `${left} LEFT IN THE BAG` : 'THAT WAS ALL OF IT'; o.landed.push(zone); if (zone === 'window') toss.asks.noise(100); else if (zone === 'roof') toss.asks.noise(45); snd.splat(to, 0.4); if (!to.gone) fries.toss(4, to.x, to.y + 0.2, to.z, 0, 1, 0, 1);
    if (won) { A.won = true; book.streak++; keep(); ui.shout(A.c.done[0], `${A.c.done[1]}. +$${A.c.pay}${left ? `. ${n}` : ''}`, 3); snd.ask?.('won'); cheer(1.2); view.redraw(); return; }
    if (zone === 'miss') return ui.shout('MISSED', left ? n : 'DRIVE OVER IT AND TRY AGAIN', 2); if (to.wet) return ui.shout('IN THE POOL', `NOW IT IS SOUP. ${n}`, 2); ui.shout(SAYS[zone]?.[0] || '', A.won || A.lost ? n : `NOT WHAT THEY ASKED FOR. ${n}`, 2.2);
  }

  // ---------------------------------------------------------------- what the rest of the game says happened (run.on), whether or not anybody is keeping score
  function listen(on) {
    const wrap = (k, f) => { const was = on[k]; if (was) on[k] = function (...a) { try { f(...a); } catch (e) { console.warn('gigs', e); } return was.apply(on, a); }; }, here = () => s.job?.phase === 'carry' && toss.now?.house;
    for (const k of ['landed', 'bumped', 'struck', 'house']) wrap(k, (...a) => jobs.hear(k, ...a));
    wrap('landed', (hit) => { if (hit > 4) toss.asks.noise((hit - 4) * 6); }); wrap('bumped', (k, v) => toss.asks.noise(k === 'bush' ? 6 : Math.min(45, 10 + v * 4))); wrap('struck', () => toss.asks.noise(34)); wrap('house', () => toss.asks.noise(70)); wrap('car', () => toss.asks.noise(40));
    wrap('landed', (hit) => { const o = s.job; if (o?.phase !== 'carry') return; s.hit = hit; if (o.k.bounce && hit > o.k.bounce) { spill((30 + (hit - o.k.bounce) * 14) / o.spill); return; } if (hit > 2.2) spill((hit - 2.2) * 3.4); });
    wrap('bumped', (kind, v) => { if (kind !== 'bush' && v > 2.5) spill(Math.min(40, (v - 2.5) * 2.4)); });
    wrap('struck', (p, rel) => { if (p?.kind === 'can' && p.p && inLot(p.p.x, p.p.z, 3)) { const k = `can${p.i}`; if (!(s.cans ||= new Set()).has(k) && bun.st.near < 40) { s.cans.add(k); bill('can', bun.PRICE.can); } } const h = here(); if (!h) return; if (p?.kind === 'mailbox') { if (Math.hypot(d.x - toss.now.bx, d.z - toss.now.bz) < 9) o2('mailbox'); } else if (['picket', 'fence', 'link', 'rail', 'post', 'chain', 'gate'].includes(p?.kind) && toss.dist() < 32) o2('fence'); void rel; });
    wrap('house', (h) => { if (here() === h) o2('house'); if (s.job?.phase === 'carry') spill(9); });
  }
  const o2 = (k) => { if (!s.job.hurt.has(k)) { s.job.hurt.add(k); view.note({ lawn: 'THAT WAS THEIR LAWN', mailbox: 'THAT WAS THEIR MAILBOX', fence: 'THAT WAS THEIR FENCE', house: 'THAT WAS THEIR HOUSE' }[k]); } };

  // ---------------------------------------------------------------- each frame
  function where() { const o = s.job; if (!o) return null; if (o.k.job) return jobs.where(); if (o.phase !== 'carry') return { x: bun.st.near < 24 ? -170.4 : DOOR.x, z: bun.st.near < 24 ? 47.4 + DZ : DOOR.z, bun: true, name: 'SOGGY BUN' }; if (toss.s.st === 'lie' && toss.s.zone === 'miss' && toss.s.bag) return { x: toss.s.bag.position.x, z: toss.s.bag.position.z, name: 'THE BAG' }; const p = toss.target(); return p && { x: p.x, z: p.z, name: toss.now.name }; }
  const TALK = { order: 'STOP AT THE MENU BOARD', talk: 'LISTEN. IT IS HARD', window: 'STOP AT THE WINDOW. GENTLY', hand: 'HOLD STILL. IT IS AN ARM' };
  function update(dt, real) {
    s.t += dt; const o = s.job, on = free() && inTruck(); pages(dt); jobs.update(dt, on); if (o?.k.job) { fries.update(dt); const p = s.job && free() ? jobs.page() : null; view.hud(p ? { on, odd: true, key: o, title: p.title || o.title, html: p.html || '', hint: on ? p.hint : 'IT ONLY FITS ON A TRUCK', kind: o.k.food, bill: o.billed, near: on && !!p.btn || (on && !!jobs.button()), btn: jobs.button() } : null, real, on && !jobs.J.on ? jobs.gear.button() : null); return; } if (o && on) { if (o.phase !== 'carry') lane(o, dt); else {
      const v = Math.cos(d.roll || 0) * Math.cos(d.pitch || 0); if (toss.s.st === 'none' || o.stops.length > 1) { if (v < 0.15) spill(34 * dt); if (d.donut > 0.4) spill(5.5 * dt); if (toss.s.st === 'none') o.heat = Math.max(0, o.heat - dt * T.gigs.cool * (o.k.food === 'shake' ? 0.24 : 0.2)); }
      if (toss.now?.house && !d.air && d.speed > 1 && !o.hurt.has('lawn')) { const q = toss.now, x = d.x, z = d.z, u = (z - q.f.z) * q.f.s, w = Math.abs(q.bz - q.f.z) - 4.2, g = (q.house.garage ?? 1e9); if (toss.inYard(q, x, z) && u < w && Math.abs(x - g) > 2.6 && (s.mow = (s.mow || 0) + dt) > 0.25) { s.mow = 0; o2('lawn'); } }
      // (the note, once more, when you get there)
      const A = askNow(); if (A && !A.shown && toss.dist() < 62) { A.shown = true; view.slip(A.c.title, A.c.line, A.c.pay); }
    } } { const h = horning(); if (h && !s.horn) toss.asks.honk(); s.horn = h; } mess(dt); fries.update(dt);
    const w = on ? where() : null; let hint = ''; if (o && w) { const m = Math.hypot(w.x - d.x, w.z - d.z); hint = o.phase !== 'carry' ? (bun.st.near < 30 ? TALK[o.phase] : `${w.name}  ${Math.round(m / 5) * 5} M`) : toss.s.st === 'none' ? (toss.s.aim ? { mat: 'THE MAT', porch: 'THE PORCH', lawn: 'THE LAWN', roof: 'THE ROOF', window: 'A WINDOW', miss: 'NOT EVEN CLOSE', ask: askNow()?.c.spot || 'RIGHT THERE' }[toss.asks.blind || toss.s.aim.prey ? '' : toss.s.aim.to?.zone] || (toss.s.aim.prey ? 'LET GO. IT IS HUNGRY' : toss.asks.blind ? 'OVER THE TOP' : '') : toss.can() ? (toss.prey()?.first ? 'THROW IT SOMETHING' : toss.asks.hint() || (askNow()?.won ? 'THE REST GOES ON THE PORCH' : 'HOLD TO AIM. LET GO TO THROW')) : `${w.name}  ${Math.round(m / 5) * 5} M`) : toss.s.st === 'lie' && toss.s.zone === 'miss' ? 'PICK IT BACK UP' : toss.s.dog || toss.s.st === 'dog' ? 'BAD DOG' : 'SOMEBODY IS COMING'; }
    view.hud(o && free() ? { on, title: o.title, food: o.food, heat: heatOf(o), warm: o.heat, carry: o.phase === 'carry', hint: on ? hint : 'IT ONLY FITS IN A TRUCK', kind: o.k.food, left: o.stops.length > 1 ? o.stops.length - o.at : 0, bill: o.billed, near: on && o.phase === 'carry' && toss.can(), aim: !!toss.s.aim, ask: o.ask && { t: o.ask.c.title, l: o.ask.c.line, pay: o.ask.c.pay, won: o.ask.won, lost: o.ask.lost, left: askNow() ? o.items.length : 0 }, streak: o.ask && book.streak, tip: tipUp(), noise: askNow() ? toss.asks.meter() : null } : null, real, on && o?.phase !== 'carry' ? jobs.gear.button() : null);
    if (bun.st.near > 60 && s.cans?.size && !o) s.cans.clear();
  }
  // ---------------------------------------------------------------- the shop
  const owns = (g, id) => words.shop[g].items[0].id === id || book.own.includes(`${g}:${id}`), wear = () => cab.wear(book.use, words.shop);
  function buy(g, id) { const it = words.shop[g]?.items.find((q) => q.id === id); if (!it) return false; if (!owns(g, id)) { if (book.cash < it.price) { snd.no(); return false; } book.cash -= it.price; book.own.push(`${g}:${id}`); snd.register(); } else snd.tick(); book.use[g] = id; keep(); wear(); if (g === 'horn' && id !== 'train') { snd.horn(id, true); setTimeout(() => snd.horn(id, false), 1500); } view.redraw(); return true; }
  wear(); onSwitch(wear);
  const api = {
    s, book, avg, page, post, unpost, earn, spend, accept, quit, leave, first, near: () => s.job?.phase === 'carry' && toss.can(), take, nibble, askNow, askFor, get carrying() { return s.job?.phase === 'carry' && !s.job.k.job && s.job.items.length > 0 ? s.job : null; }, told: null, finish, rate, dare, spill, say, listen, update, where, buy, owns, tossOn, inTruck, free, keep, bill,
    // the arrow in the world
    way() { if (!s.job || !free() || !inTruck()) return null; const w = where(); return w && { x: w.x, z: w.z, far: Math.hypot(w.x - d.x, w.z - d.z), show: !jobs.crane?.() && Math.hypot(w.x - d.x, w.z - d.z) > (w.close ?? (w.bun ? 34 : 30)) }; },
    // the button or the key, down and up
    toss(on) { if (on && free() && inTruck() && !jobs.J.on && s.job?.phase !== 'carry' && jobs.gear.press()) return true; if (s.job?.k.job) return free() && inTruck() && jobs.press(on); if (on) return s.job?.phase === 'carry' && free() && inTruck() ? toss.hold() : false; return !!toss.release(); }, honk(on) { return book.use.horn !== 'train' && snd.horn(book.use.horn, on); },
    stick: (x, y, dt) => toss.nudge(x, y, dt), dragAim: (x, y) => toss.drag(x, y), dropAim: () => toss.drop(),
    // for the tuning panel
    test: { make: (id) => make(words.kinds.find((q) => q.id === id)), ask(id) { const k = words.kinds.find((q) => q.id === 'combo'), b = [book.stars, book.rated]; if (s.job) { quit(); [book.stars, book.rated] = b; keep(); } for (let n = 0; n < 30; n++) { const o = make(k); o.ask = askFor(o, id); if (!o.ask) continue; book.lastAsk = ''; s.open.unshift(o); while (short().length > 3) s.open = s.open.filter((q) => q !== short().pop()); accept(o.id); this.carry(); return o; } return null; }, start(id) { const k = words.kinds.find((q) => q.id === id); if (!k) return; if (s.job) { const n = [book.stars, book.rated]; quit(); [book.stars, book.rated] = n; keep(); } const o = make(k); s.open.unshift(o); while (short().length > 3) s.open = s.open.filter((q) => q !== short().pop()); accept(o.id); }, fill() { const o = s.job; if (o) { o.food = o.heat = 100; } }, spill() { spill(25 / ((s.job?.spill || 1) * (T.gigs.spill || 1))); }, carry() { const o = s.job; if (!o) return; bun.put(); o.phase = 'carry'; o.touched = true; o.food = o.heat = 100; cab.bag(o.k.food); }, cash(v = 100) { book.cash += v; keep(); view.redraw(); } },
  };
  view.bind(api); return api;
}
