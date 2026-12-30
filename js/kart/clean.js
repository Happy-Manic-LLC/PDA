// Go-kart test: CLEAN CHASE. When a tornado comes down, MANAGEMENT's insurance would like it chased and nothing touched. Take it (the
// CLEAN CHASE button or Y) and there is a clock and an INSURANCE meter on the storm chasers' panel: stay within reach of the tornado until
// the clock runs out, and everything your own vehicle breaks, dents, knocks over or flattens comes off the meter, by how big it was.
// What the tornado breaks, what it throws and what it has only just thrown at you costs nothing. Animals cannot be hurt, so they cost nothing.
// However it ends the claim is denied, and for the rest of that tornado everything you break pays double.
// How it hears: listen() goes in between the vehicle and the run's own list of what got broken (run.js, `on`), so nothing else had to change.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), $ = (id) => document.getElementById(id), any = (l, or) => (l?.length ? l[(Math.random() * l.length) | 0] : or);
// how much of the meter a thing is: little things 5, a piece of fence 10, a car or a pole 25, a house 50. 0 = it does not count
const COST = { can: 5, gnome: 5, flamingo: 5, chair: 5, cone: 5, mailbox: 10, picket: 10, fence: 10, link: 10, rail: 10, post: 10, chain: 10, board: 10, tyre: 10, tyres: 10, block: 10, gate: 10, gates: 10, ladder: 5, pole: 25 };
const NAMES = { can: 'TRASH CAN', gnome: 'GNOME', flamingo: 'FLAMINGO', chair: 'LAWN CHAIR', cone: 'CONE', mailbox: 'MAILBOX', picket: 'FENCE', fence: 'FENCE', link: 'FENCE', rail: 'FENCE', post: 'SIGNPOST', chain: 'FENCE', board: 'BOARD', tyre: 'TIRES', tyres: 'TIRES', block: 'BLOCK', gate: 'GATE', gates: 'GATE', ladder: 'LADDER', pole: 'POWER POLE' };
export const MEDAL = ['', 'BRONZE', 'SILVER', 'GOLD'];
const DID = { 'tower:leg': [25, 'WATER TOWER'], tower: [50, 'WATER TOWER'], 'mill:blade': [25, 'WIND TURBINE'], mill: [50, 'WIND TURBINE'], farmbarn: [50, 'A BARN'] }, GROUND = { pump: [25, 'GAS PUMP'], stack: [10, 'TIRES'], drum: [10, 'BARREL'], barn: [50, 'A BARN'], clown: [5, 'CLOWN'], bags: [5, 'SANDBAGS'], block: [10, 'BLOCK'], board: [10, 'BILLBOARD'], boarddown: [25, 'BILLBOARD'], bunker: [50, 'BUNKER'], leg: [25, 'TOWER LEG'], tower: [50, 'A TOWER'] };

export function buildClean({ T, d, S, storm, run, ui, words = {}, stamp, sound }) {
  const C = () => T.clean, w = () => words.clean || {}, btn = $('bClean');
  const s = { st: 'none', left: 0, of: 0, meter: 100, seen: new Set(), wait: false, far: false, lost: 0, offer: 0, ask: 0, who: '', ef: 0, last: '', lastT: 0, end: 0, medal: 0, pay: 1, hits: 0, list: [] };
  const who = () => (d.tank ? 'tank' : d.big ? 'truck' : 'kart'), book = () => (run().save.clean ||= {});
  const live = () => s.st === 'on', show = (v) => { if (btn.hidden === v) btn.hidden = !v; };
  function offer() { if (live()) return; s.st = 'offer'; s.offer = C().offer; s.ask = 3.1; s.pay = 1; run().s.pay = 1; }
  function accept() {
    if (s.st !== 'offer' || S.stage !== 'down') return false; const v = who(); Object.assign(s, { st: 'on', who: v, of: C()[v], left: C()[v], meter: 100, wait: S.near > C().reach, far: false, lost: 0, ef: S.ef, last: '', lastT: 0, hits: 0, medal: 0, list: [] }); s.seen.clear(); show(false);
    ui.shout(...any(w().go, ['CLEAN CHASE', 'TOUCH NOTHING']), 2.4); sound.beep?.(3, true); return true;
  }
  // ---- something broke. key = which one it was, so that each is paid for once
  function hurt(cost, name, key) {
    if (!live() || !(cost > 0) || S.hold || s.held > 0) return; if (key !== undefined && key !== null) { if (s.seen.has(key)) return; s.seen.add(key); }
    s.meter = Math.max(0, s.meter - cost); s.hits++; s.last = `${name} −${Math.round(cost)}%`; s.lastT = 2.2; s.list.push([name, cost]); sound.beep?.(0); if (s.meter <= 0) finish('denied');
  }
  // a thing the wind has only just had hold of is the wind's doing, whoever is in its way
  const thrown = (o) => o?.gust !== undefined && storm.now - o.gust < 6;
  function listen(on) {
    const wrap = (k, f) => { const was = on[k]; if (was) on[k] = function (...a) { if (live()) f(...a); return was.apply(on, a); }; };
    wrap('struck', (o, rel) => { if (rel >= 1.4 && !thrown(o)) hurt(COST[o.kind], NAMES[o.kind], `${o.kind}${o.i}`); });
    wrap('car', (c) => { if (!thrown(c)) hurt(25, c.spot?.bus ? 'THE BUS' : c.spot?.rv ? 'THE RV' : 'A CAR', c); }); wrap('camper', (c) => { if (!thrown(c)) hurt(25, 'THE RV', c); });
    wrap('flattened', (k, o) => hurt(k === 'bush' ? 5 : 10, k === 'bush' ? 'BUSH' : k === 'pool' ? 'THE POOL' : 'FLATTENED', o || undefined));
    wrap('house', (o) => hurt(50, 'A HOUSE', o)); wrap('wall', () => {}); wrap('timber', () => hurt(10, 'A TREE')); wrap('sapling', (i) => hurt(5, 'A TREE', `sap${i}`)); wrap('sign', () => hurt(10, 'A SIGN')); wrap('dam', () => hurt(25, 'THE DAM', 'dam')); wrap('cloth', () => hurt(5, 'LAUNDRY'));
    wrap('ground', (k, o) => { const q = GROUND[k]; if (q) hurt(q[0], q[1], o || undefined); }); wrap('did', (k) => { const q = DID[k]; if (q) hurt(q[0], q[1], k.startsWith('mill') || k === 'tower:leg' ? undefined : k); });
  }
  // the corn is paid for by the metre: ten metres of it are a piece of fence
  let was = 'calm', crop = 0; function corn(dt, standing, speed) { if (!live() || !standing) return; crop += speed * dt; if (crop > 10) { crop = 0; hurt(d.big ? 10 : 5, 'CORN'); } }

  function finish(how) {
    const v = s.who, used = 100 - s.meter; s.medal = how === 'done' ? (used <= 0 ? 3 : used < 30 ? 2 : 1) : 0; s.st = 'over'; s.end = 2.6; s.pay = 2; run().s.pay = 2;
    if (s.medal) {
      const pts = [0, C().bronze, C().silver, C().gold][s.medal] * (s.ef >= 3 ? 2 : 1), b = book(); if (s.medal > (b[v] || 0)) { b[v] = s.medal; run().keep(); }
      ui.shout(`${MEDAL[s.medal]} CLEAN CHASE`, any(w()[['', 'bronze', 'silver', 'gold'][s.medal]], '{n} POINTS').replace('{n}', pts.toLocaleString('en-US')), 2.6); sound.fanfare?.(); run().on.did('clean', { pts, name: `${MEDAL[s.medal]} CLEAN CHASE` }); run().on.did(`clean:${v}`); if (s.medal === 3) run().on.did('clean:gold');
    } else ui.shout(...any(w()[how], [{ denied: 'CLAIM DENIED', lost: 'IT GOT AWAY', swapped: 'WRONG VEHICLE', gone: 'IT LEFT' }[how], 'INSURANCE HAS STOPPED LISTENING']), 2.6);
  }
  function update(dt, ok) {
    if (S.stage !== was) { if (S.stage === 'down') offer(); was = S.stage; if (S.stage === 'calm' || S.stage === 'build') { s.st = 'none'; if (s.pay > 1) { s.pay = 1; run().s.pay = 1; } show(false); } }
    s.held = S.hold ? 1.6 : Math.max(0, (s.held || 0) - dt); if (s.lastT > 0) s.lastT -= dt;
    if (s.st === 'offer') { if (S.stage !== 'down' || (s.offer -= dt) <= 0) { s.st = 'none'; show(false); return; } if (s.ask > 0 && (s.ask -= dt) <= 0 && ok) ui.shout(...any(w().offer, ['CLEAN CHASE?', 'MANAGEMENT’S INSURANCE SAYS CHASE IT, DON’T TOUCH ANYTHING']), 3.4); show(ok && !S.hold && s.ask <= 0); return; }
    if (s.st === 'over') { if (s.end > 0 && (s.end -= dt) <= 0) stamp(w().stamp || 'CLAIM DENIED ANYWAY'); if (S.stage === 'clear') { s.st = 'none'; s.pay = 1; run().s.pay = 1; } return; }
    if (!live()) return; if (!ok) return; if (who() !== s.who) return finish('swapped'); if (S.stage !== 'down') return finish('gone');
    s.ef = Math.max(s.ef, S.ef); if (S.life - S.t < s.left + 6 && s.of) S.life += dt;               // (it stays for as long as somebody is chasing it)
    const l = S.near, far = l > C().reach; if (s.wait) { if (!far) s.wait = false; return; }
    if (far && !s.far) ui.shout(...any(w().stay, ['STAY ON IT', 'THE CLOCK HAS STOPPED']), 2); s.far = far; s.lost = l > C().lost ? s.lost + dt : 0; if (s.lost > 5) return finish('lost'); if (!far && (s.left -= dt) <= 0) { s.left = 0; finish('done'); }
  }
  const mmss = (t) => { const n = Math.ceil(t); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
  // its part of the panel
  function html() {
    if (live()) return `<div class="ins${s.far ? ' far' : ''}${s.lastT > 0 ? ' ow' : ''}"><u class="hot"><span>${s.wait ? `GET WITHIN ${C().reach} M` : s.far ? 'STAY ON IT' : 'CLEAN CHASE'}</span><span>${mmss(s.left)}</span></u><em><s style="width:${s.meter}%"></s><q>${s.lastT > 0 ? s.last : `INSURANCE ${Math.round(s.meter)}%`}</q></em></div>`;
    return s.st === 'over' ? `<div class="ins"><u class="hot"><span>ALL DAMAGE</span><span>PAYS x2</span></u></div>` : '';
  }
  return { s, offer, accept, hurt, listen, corn, update, html, finish, best: (v) => book()[v] || 0, get live() { return live(); },
    // for the panel: start one now, whatever is going on, and put the meter anywhere
    now() { if (S.stage !== 'down') return false; s.st = 'offer'; s.offer = 9; s.ask = 0; return accept(); }, set(v) { s.meter = clamp(v, 0, 100); if (live() && s.meter <= 0) finish('denied'); } };
}
