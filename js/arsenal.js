// The BACKYARD ARSENAL: three things to shoot with in a round besides the flicked cap (or the slingshot).
// - RAPID CAPPER: hold and it fires, T.arms.capperRate a second, for as long as you hold. It comes loaded with its own
//   T.arms.capperLoad caps each round (the jar's caps are left for throwing), loaded when its rubber band is first used in
//   the round. When the jar runs out with the capper still loaded, the round goes on with the capper in hand (and ends
//   after T.arms.capperIdle seconds without firing). Each cap
//   hits lighter than a flicked one, but a burst chews things up: chips and splinters fly, paper and plaster get holes,
//   glass gets small cracks that join up, everything near rattles. It runs on RUBBER BANDS: a pack lasts
//   T.arms.bandRounds rounds (the first burst of a round takes the round's turn of it).
// - SODA GRENADE: a shaken bottle kept (KEEP IT, at the desk, once you own the kit) and thrown in an arc. It goes off
//   where it lands or on whatever it meets on the way: foam everywhere, sticky stains, and whatever it covers pays
//   T.arms.foamPay times as much for the rest of the round. Foam shorts out the TV and the boom box. The shakier the
//   bottle was when you kept it, the bigger the blast. One roll of DUCT TAPE a grenade.
// - MINT-O GEYSER: a full bottle out of your six-pack and one MINT-O: it launches as a fizzing missile, wobbling and
//   veering, and knocks what it hits off its shelf (it skids on along the shelf, knocking off what it meets). Those lie
//   on the floor until they are replaced. Its spray leaves a soda stripe across the wall.
// Points buy the weapons (config/catalogue.json, BACKYARD ARSENAL); what they use up is on the page after them, for points
// (or, while cash is not parked (config/features.json), in the grocery flyer for cash: js/grocery.js). A weapon comes
// with one pack of it, and a round never starts with you stuck: a weapon with nothing to run on, and not enough to buy
// any, gets one pack on the house (ctx.canAfford). Each
// can also turn up once as a winning cap before you own it: one free go.
// What is saved (save.arms): bands (rounds of rubber band left), bandRound (the round that last took one), tape, mint,
// kept ([{ brand, tint, shake, free }] the shaken bottles in the backpack), taste ({ kind: free goes }), tasted
// ({ kind: true } once that free cap has turned up), taught ({ kind: true } once its one-line lesson has shown).
// Everything it needs from the game comes in ctx (js/main.js): nothing here reaches into main.js by itself.
import { T } from './tuning.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
export const ARMS = ['capper', 'grenade', 'geyser'];
// the catalogue item that is each one, and the names it goes by
export const ARM = {
  capper: { item: 'rapid-capper', name: 'RAPID CAPPER', pic: 'assets/img/prizes/rapid-capper.webp', supply: 'RUBBER BANDS' },
  grenade: { item: 'soda-grenade', name: 'SODA GRENADE', pic: 'assets/img/prizes/soda-grenade.webp', supply: 'DUCT TAPE' },
  geyser: { item: 'mint-o', name: 'MINT-O GEYSER', pic: 'assets/img/prizes/mint-o.webp', supply: 'MINT-O' },
};
// what things are made of, for what a RAPID CAPPER cap does to them (the rest are painted: chips)
const GLASS = new Set(['bottle', 'tv', 'neon']), PAPER = new Set(['poster']);
const ELECTRIC = new Set(['tv', 'boombox']);
const PAL = {
  wall: ['236,226,206', '214,200,176', '190,172,146'], paper: ['250,246,236', '120,170,220', '220,60,50', '240,240,250'],
  glass: ['235,250,255', '190,225,235', '255,255,255'], paint: ['210,60,50', '60,90,170', '240,200,60', '230,230,225', '130,90,60'],
};
const hexRgb = (h, dflt = '120,60,24') => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); if (!m) return dflt; const n = parseInt(m[1], 16); return `${n >> 16},${(n >> 8) & 255},${n & 255}`; };
const darker = (rgb, k = 0.55) => rgb.split(',').map((x) => Math.round(+x * k)).join(',');

export function createArsenal(ctx) {
  const { sound, fx, room, damage, movers, backdrop, catalogue, stamps, capWriter, radio, hud, shake } = ctx;
  const W = ctx.W, H = ctx.H, em = ctx.em;
  const imgs = {};
  for (const k of ARMS) { const im = new Image(); im.src = ARM[k].pic; imgs[k] = im; }
  const ok = (im) => im && im.complete && im.naturalWidth > 0;
  let S = { bands: 0, bandRound: 0, tape: 0, mint: 0, kept: [], taste: {}, tasted: {}, taught: {} };

  // ---------- what you have ----------
  const owned = (k) => !!catalogue.data && !!catalogue.withEffect(k);
  const free = (k) => (S.taste[k] || 0) > 0;
  const has = (k) => owned(k) || free(k) || (k === 'grenade' && S.kept.some((b) => b.free));
  // the grenade that goes next: one taped up for nothing (a free one) first
  const nextGrenade = () => S.kept.find((b) => b.free) || S.kept[0] || null;
  function ready(k, r) {
    if (k === 'cap') return true;
    if (!has(k)) return false;
    if (k === 'capper') return r?.capperOn ? r.mag > 0 : S.bands > 0 || free('capper');
    if (k === 'grenade') { const b = nextGrenade(); return !!b && (b.free || S.tape > 0); }
    if (k === 'geyser') return (S.mint > 0 || free('geyser')) && ctx.fullBottles() > 0;
    return false;
  }
  // why it will not go (for the word over its button), or ''
  function why(k, r) {
    if (k === 'capper') return r?.capperOn ? (r.mag > 0 ? '' : 'IT IS EMPTY') : !(S.bands > 0 || free('capper')) ? 'NO RUBBER BANDS' : '';
    if (k === 'grenade') return !S.kept.length ? 'NO SHAKEN BOTTLES' : !(nextGrenade()?.free || S.tape > 0) ? 'NO DUCT TAPE' : '';
    if (k === 'geyser') return !(S.mint > 0 || free('geyser')) ? 'NO MINT-O' : ctx.fullBottles() <= 0 ? 'NO FULL BOTTLES' : '';
    return '';
  }
  const need = (k) => (k === 'capper' ? `RUBBER BANDS: ${ctx.shopWhere()}` : k === 'grenade' ? (!S.kept.length ? 'shake a bottle, then KEEP IT' : `DUCT TAPE: ${ctx.shopWhere()}`)
    : ctx.fullBottles() <= 0 ? 'no full bottle left in your six-pack' : `MINT-O: ${ctx.shopWhere()}`);

  // ---------- the row of weapons in a round ----------
  const row = document.createElement('div');
  row.id = 'arms';
  ctx.hudRoot.appendChild(row);
  for (const ev of ['pointerdown', 'pointerup', 'pointermove']) row.addEventListener(ev, (e) => e.stopPropagation());
  row.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('button[data-k]'); if (b) { b.blur(); select(b.dataset.k); } });
  let rowKey = '';
  function chips(r) {
    const list = [{ k: 'cap', name: ctx.slingshot() ? 'SLINGSHOT' : 'CAP', n: '', pic: ctx.slingshot() ? 'assets/img/prizes/slingshot.webp' : '' }];
    for (const k of ARMS) {
      if (!has(k)) continue;
      const n = k === 'capper' ? (r?.capperOn ? `${r.mag}` : free('capper') ? 'FREE' : S.bands > 0 ? `${S.bands}` : '0')
        : k === 'grenade' ? `×${S.kept.length}` : `×${S.mint + (S.taste.geyser || 0)}`;
      list.push({ k, name: ARM[k].name, n, pic: ARM[k].pic });
    }
    return list;
  }
  function drawRow(r) {
    const on = !!r && (r.phase === 'play' || r.phase === 'in') && !r.ending && ARMS.some(has);
    const list = on ? chips(r) : [];
    const key = on ? list.map((c) => `${c.k}${c.n}${ready(c.k, r) ? 1 : 0}${r.arm === c.k ? '*' : ''}`).join('|') : '';
    if (key === rowKey) return;
    rowKey = key;
    row.classList.toggle('on', on);
    if (!on) { row.innerHTML = ''; return; }
    const keys = !ctx.touchOn();
    row.innerHTML = list.map((c, i) => `<button data-k="${c.k}" class="${r.arm === c.k ? 'sel' : ''} ${ready(c.k, r) ? '' : 'out'}" title="${c.name}${keys ? ` (${i + 1})` : ''}">`
      + (c.pic ? `<img src="${c.pic}" alt="" draggable="false">` : '<i class="cap"></i>')
      + `<b>${c.k === 'cap' ? c.name : c.name.split(' ').pop()}</b>${c.n ? `<em>${c.n}</em>` : ''}${keys ? `<small>${i + 1}</small>` : ''}</button>`).join('');
  }
  function select(k) {
    const r = ctx.round();
    if (!r || (r.phase !== 'play' && r.phase !== 'in') || r.ending) return;
    if (k !== 'cap' && !has(k)) return;
    if (k !== 'cap' && !ready(k, r)) {
      sound.tap(0.3);
      hud.roundPop(0.5, 0.78, why(k, r) || 'NOT READY', ctx.say(need(k)), false, 'verdict');
      return;
    }
    if (r.arm === k) return;
    r.arm = k; r.burst = 0; r.capAcc = 0;
    sound.tap(0.8); sound.play('clink', { gain: 0.3, rate: 1.4 });
    if (k !== 'cap' && !S.taught[k]) {
      S.taught[k] = true; ctx.writeSave();
      const t = ctx.touchOn();
      ctx.setHint({
        capper: t ? 'RAPID CAPPER: slide toward a target and keep your thumb down. It fires while you hold; steer as it goes.' : 'RAPID CAPPER: hold the button down. It fires while you hold; steer as it goes.',
        grenade: t ? 'SODA GRENADE: slide toward a target and let go to lob it. Whatever the foam covers pays double.' : 'SODA GRENADE: aim, hold, let go to lob it. Whatever the foam covers pays double.',
        geyser: t ? 'MINT-O GEYSER: slide toward a shelf and let go. It knocks things off. It costs a full bottle.' : 'MINT-O GEYSER: aim at a shelf and click. It knocks things off. It costs a full bottle.',
      }[k], 6);
    }
    rowKey = '';
  }
  addEventListener('keydown', (e) => {
    const r = ctx.round();
    if (!r || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key) || e.target?.closest?.('.lil-gui, input, textarea, select')) return;
    const c = chips(r)[+e.key - 1];
    if (c) select(c.k);
  });

  // ---------- a round ----------
  function roundStart(r) {
    r.arm = 'cap'; r.shotsArm = []; r.lobs = []; r.geysers = []; r.chew = {}; r.foamed = new Set(); r.drips = []; r.burst = 0; r.capAcc = 0;
    r.capperOn = false; r.capperFree = false; r.mag = 0; r.capIdle = 0; r.capperAuto = false;
    rowKey = '';
    // nobody is ever stuck: a weapon you own with nothing to run on, and not enough to buy any, gets one pack free
    const onHouse = [];
    for (const [k, sup, left] of [['capper', 'bands', S.bands], ['grenade', 'tape', S.kept.length ? S.tape : 1], ['geyser', 'mint', S.mint]]) {
      if (!owned(k) || left > 0 || free(k) || ctx.canAfford(sup)) continue;
      give(sup, 1); onHouse.push(ARM[k].supply);
    }
    if (onHouse.length) hud.roundPop(0.5, 0.7, `FREE ${onHouse.join(' + ')}`, ctx.say('on the house: you were out, and short of points'), true, 'verdict');
  }
  // the burst that ended: FULL AUTO counts it
  function endBurst(r) {
    if (r.burst > 0) { stamps.emit('burst', { caps: r.burst }); r.burst = 0; }
  }
  function roundEnd(r) { endBurst(r); radio.short(false); rowKey = ''; drawRow(null); }
  // things in the air: the round waits for them before its card
  // (and the RAPID CAPPER, in hand and still loaded, once the jar is empty: until it is fired out, or left alone a while)
  const capperLeft = (r) => r.arm === 'capper' && ready('capper', r) && (r.capIdle || 0) < Math.max(2, T.arms.capperIdle);
  const busy = (r) => !!(r && (r.shotsArm?.length || r.lobs?.length || r.geysers?.length || (r.ammo <= 0 && !r.held && capperLeft(r))));
  // foamed things pay double for the rest of the round
  const foamMult = (r, t) => (r?.foamed?.has(t?.id) ? Math.max(1, T.arms.foamPay) : 1);

  // the finger or the button went down / came up (main.js: only while a weapon is up)
  function press(r) { r.burst = 0; r.capAcc = 0.85; }     // (the first cap goes almost at once)
  function release(r, aim, pulled) {
    if (r.arm === 'capper') { endBurst(r); return; }
    if (!pulled || r.phase !== 'play') return;
    const from = ctx.handBase(r);
    if (r.arm === 'grenade') throwGrenade(r, from, aim);
    else if (r.arm === 'geyser') launchGeyser(r, from, aim);
  }

  // ---------- RAPID CAPPER ----------
  function capperGo(r) {
    if (r.capperOn) return true;
    if (free('capper')) { S.taste.capper--; r.capperOn = true; r.capperFree = true; }
    else if (S.bands > 0) { S.bands--; S.bandRound = r.n; r.capperOn = true; }
    else return false;
    r.mag = Math.max(1, Math.round(T.arms.capperLoad));      // loaded: its own caps for this round
    ctx.writeSave(); rowKey = '';
    if (r.capperFree) hud.roundPop(0.5, 0.7, 'FREE BURST!', 'this round is on the house', true, 'verdict');
    else if (S.bands === 0) hud.roundPop(0.5, 0.7, 'LAST RUBBER BAND', `more: ${ctx.shopWhere()}`, false, 'verdict');
    return true;
  }
  function muzzle(r, aim) {
    const h = ctx.handBase(r), s = em() * ctx.roundScale(), ang = Math.atan2(aim.y - (h.y - 2 * s), aim.x - h.x);
    return { x: h.x + Math.cos(ang) * 4.4 * s, y: h.y - 2 * s + Math.sin(ang) * 4.4 * s, ang };
  }
  function fireCap(r, aim) {
    const A = T.arms, sp = A.capperSpread * H(), m = muzzle(r, aim);
    const x1 = clamp(aim.x + rand(-1, 1) * sp, 2, W() - 2), y1 = clamp(aim.y + rand(-1, 1) * sp, 2, H() - 2);
    r.shotsArm.push({ x0: m.x, y0: m.y, x1, y1, t: 0, dur: 0.12 + Math.hypot(x1 - m.x, y1 - m.y) / H() * 0.12, spin: rand(0, TAU) });
    r.mag--; r.shots++; r.burst++; r.kick = 1; r.capIdle = 0;
    rowKey = '';
    sound.ratchet(0.9);
    for (let i = 0; i < 3; i++) fx.spark(m.x, m.y, Math.cos(m.ang + rand(-0.4, 0.4)) * rand(150, 380), Math.sin(m.ang + rand(-0.4, 0.4)) * rand(150, 380), rand(0.05, 0.12), '255,236,180', 1.4, 300);
    shake.add(0.012);
    ctx.buzz(8);
    if (r.burst === 1 && !r.firstBurstSaid) { r.firstBurstSaid = true; capWriter.did('arms:capper'); }
    if (r.mag <= 0) { endBurst(r); hud.roundPop(0.5, 0.7, 'EMPTY', ctx.say('the RAPID CAPPER is fired out for this round'), false, 'verdict'); }
  }
  function capperUpdate(r, dt, aim) {
    if (r.arm !== 'capper' || r.phase !== 'play') return;
    if (!r.pressing || !ctx.mouseDown()) { r.capIdle = (r.capIdle || 0) + dt; return; }
    if (r.capperOn && r.mag <= 0) return;
    if (!ctx.pulledEnough(r)) return;      // (a thumb rests first: it fires once it is sliding toward a target)
    if (!capperGo(r)) { r.pressing = false; hud.roundPop(0.5, 0.78, 'NO RUBBER BANDS', ctx.say(need('capper')), false, 'verdict'); return; }
    r.capAcc += dt * T.arms.capperRate;
    while (r.capAcc >= 1 && r.mag > 0) { r.capAcc -= 1; fireCap(r, aim); }
  }
  // one cap from the RAPID CAPPER got there
  function capLanded(r, x, y) {
    const A = T.arms, s = em(), now = ctx.time();
    const su = clamp(x / W(), 0.005, 0.995), sv = clamp(y / H(), 0.005, 0.995), p = backdrop.toPlate(su, sv);
    const pops = movers.hit(ctx.toVf(x) / H(), sv, 0.01);
    if (pops.length) {
      r.hits++;
      const pts = ctx.payMovers(r, pops, A.capperPay, false);
      award(r, pts, su, sv, pops[0].say, true);
      fx.chips(x, y, s * 0.8, ['250,90,80', '255,255,255', '255,210,60'], 5);
      return;
    }
    const t = ctx.targetAt(p.u, p.v);
    // the rattle: everything near it wobbles
    const reach = A.capperShake * 0.1;
    for (const o of room.things) {
      if (o === t || o.anim || o.fall) continue;
      const q = o.rect, d = Math.hypot(Math.max(q[0] - p.u, 0, p.u - q[2]) * backdrop.aspect, Math.max(q[1] - p.v, 0, p.v - q[3]));
      if (d < reach) { o.anim = { type: 'jiggle', t0: now, dur: 0.45, amp: 0.7 }; backdrop.dirty = true; }
    }
    if (!t) {
      damage.hole(p.u, p.v);
      fx.chips(x, y, s * 0.8, PAL.wall, 6);
      sound.play('tink', { gain: 0.18, rate: rand(1.4, 1.9) });
      return;
    }
    r.hits++;
    const kind = t.kind;
    if (GLASS.has(kind) && !t.broken) { damage.glass(p.u, p.v); fx.chips(x, y, s * 0.7, PAL.glass, 6); sound.play('tink', { gain: 0.3, rate: rand(1.6, 2.2) }); }
    else if (PAPER.has(kind)) { damage.hole(p.u, p.v); fx.chips(x, y, s * 0.8, PAL.paper, 7); sound.play('tink', { gain: 0.12, rate: 2.2 }); }
    else { if (Math.random() < 0.6) damage.chip(p.u, p.v); fx.chips(x, y, s * 0.8, PAL.paint, 7); sound.thud(0.15); sound.play('tink', { gain: 0.2, rate: rand(1.1, 1.5) }); }
    const n = (r.chew[t.id] = (r.chew[t.id] || 0) + 1);
    let pts = Math.max(1, Math.round(ctx.rp((t.points || 0) * A.capperPay) * foamMult(r, t))), broke = false;
    if (t.isThing && !t.broken && n >= Math.max(1, A.capperBreak)) {
      pts += Math.round(ctx.rp(t.points || 0) * foamMult(r, t));
      broke = room.hit(t, now);
      ctx.playHit(t, broke);
      if (broke) { r.broke = (r.broke || 0) + 1; ctx.markBroken(t); }
      if (kind === 'boombox') radio.knock(broke);
      shake.add(0.06);
    } else if (t.isThing) { t.hitAt = now; t.anim = { type: 'jiggle', t0: now, dur: 0.5, amp: 1.4 }; backdrop.dirty = true; }
    else room.hit(t, now);
    if (n === 1 || broke) stamps.emit('hit', { thing: kind, broke });
    award(r, pts, su, sv, broke ? t.say : '', broke);
  }
  function award(r, pts, su, sv, say = '', big = false) {
    if (!(pts > 0)) return;
    r.points += pts; ctx.addPoints(pts);
    if (big || Math.random() < 0.3) hud.roundPop(clamp(su + rand(-0.02, 0.02), 0.05, 0.95), clamp(sv - 0.03, 0.12, 0.95), `+${pts}`, say, true, 'mini');
    hud.round({ points: r.points });
  }

  // ---------- SODA GRENADE ----------
  function throwGrenade(r, from, aim) {
    const b = nextGrenade();
    if (!b || (!b.free && S.tape <= 0)) { hud.roundPop(0.5, 0.78, why('grenade', r) || 'NOT READY', ctx.say(need('grenade')), false, 'verdict'); return; }
    S.kept.splice(S.kept.indexOf(b), 1);
    if (!b.free) S.tape--;
    ctx.writeSave(); rowKey = '';
    const A = T.arms;
    r.lobs.push({ x0: from.x, y0: from.y - 2 * em(), x1: aim.x, y1: aim.y, x: from.x, y: from.y, t: 0, dur: A.grenadeTime, arc: A.grenadeArc * H(), shake: clamp(b.shake ?? 1, 0, 1), tint: b.tint || '120,60,24', spin: 0 });
    r.shots++;
    sound.whoosh(0.7, A.grenadeTime); sound.play('clink', { gain: 0.35, rate: 0.9 });
    if (!S.firstLob) { S.firstLob = true; capWriter.did('arms:grenade'); }
    capWriter.did('grenade');
    if (!S.kept.length || !ready('grenade', r)) r.arm = 'cap';
  }
  function lobUpdate(r, dt) {
    for (const l of r.lobs) {
      l.t += dt;
      const k = clamp(l.t / l.dur, 0, 1);
      l.x = l.x0 + (l.x1 - l.x0) * k; l.y = l.y0 + (l.y1 - l.y0) * k - Math.sin(Math.PI * k) * l.arc;
      l.spin += dt * 9;
      if (Math.random() < 0.5) fx.drip(l.x, l.y, em() * 0.8, '255,246,228');
      // it meets something on the way down (a balloon, a plane, an army man): it goes off there
      const hit = k > 0.35 && movers.under(ctx.toVf(l.x) / H(), l.y / H());
      if (k >= 1 || hit) { l.done = true; foamBlast(r, l.x, l.y, l); }
    }
    r.lobs = r.lobs.filter((l) => !l.done);
  }
  function foamBlast(r, x, y, l) {
    const A = T.arms, s = em(), now = ctx.time(), z = backdrop.zoom || 1, asp = backdrop.aspect;
    const rad = A.grenadeRadius * (A.grenadeMin + (1 - A.grenadeMin) * l.shake), reach = rad * z * H();
    const su = clamp(x / W(), 0.005, 0.995), sv = clamp(y / H(), 0.005, 0.995), p = backdrop.toPlate(su, sv);
    fx.foam(x, y, reach, l.tint, s);
    sound.foamBurst(l.shake); sound.splat();
    shake.add(0.3 + 0.2 * l.shake); ctx.buzz([40, 30, 60]);
    damage.stain(p.u, p.v, rad * 0.55, l.tint);
    const off = (q) => Math.hypot(Math.max(q[0] - p.u, 0, p.u - q[2]) * asp, Math.max(q[1] - p.v, 0, p.v - q[3]));
    const found = [...room.things, ...room.bg].filter((t) => t.rect && off(t.rect) <= rad);
    const pops = movers.blast(ctx.toVf(x) / H(), y / H(), reach / H());
    let total = 0, i = 0;
    for (const t of found) {
      const q = t.rect, cu = (q[0] + q[2]) / 2, cv = (q[1] + q[3]) / 2, at = backdrop.toScreen(cu, cv);
      const first = !r.foamed.has(t.id);
      r.foamed.add(t.id);
      if (first && t.isThing) { damage.stain(clamp(cu + rand(-0.01, 0.01), 0, 1), clamp(q[1] + (q[3] - q[1]) * rand(0.2, 0.5), 0, 1), Math.min(rad * 0.35, (q[3] - q[1]) * 0.5), l.tint); r.drips.push({ u: cu, v: q[1] + (q[3] - q[1]) * 0.6, w: (q[2] - q[0]) * 0.6, tint: l.tint, until: r.t + 8 }); }
      const pts = Math.round(ctx.rp((t.points || 0) * 0.5));
      total += pts;
      if (ELECTRIC.has(t.kind)) shortOut(r, t, at.u * W(), at.v * H(), now);
      else if (t.isThing) { t.hitAt = now; t.anim = { type: 'jiggle', t0: now, dur: 0.6, amp: 1.6 }; }
      stamps.emit('hit', { thing: t.kind, broke: false });
      const pu = clamp(at.u, 0.05, 0.95), pv = clamp(at.v, 0.14, 0.95);
      setTimeout(() => { if (ctx.round() === r) hud.roundPop(pu, pv, `+${pts}`, 'FOAMED!', true, 'mini'); }, 200 + i * 90);
      i++;
    }
    backdrop.dirty = true;
    if (pops.length) total += ctx.payMovers(r, pops, 1, true);
    if (found.length || pops.length) r.hits++;
    if (total > 0) { r.points += total; ctx.addPoints(total); hud.round({ points: r.points }); }
    hud.roundPop(su, clamp(sv - 0.03, 0.2, 0.95), total ? `+${total}` : 'SPLOOSH!', found.length ? `FOAMED ${found.length}: THEY PAY DOUBLE` : 'and nothing near it', !!total, 'kaboom');
  }
  // foam in the works: the TV goes dark with a burst of static, the boom box cuts out mid-song
  function shortOut(r, t, x, y, now) {
    fx.zap(x, y, em());
    sound.zap(0.6);
    if (t.kind === 'tv') {
      if (!t.broken) { room.hit(t, now); r.broke = (r.broke || 0) + 1; ctx.markBroken(t); }
      t.shorted = true;
      ctx.tvOff(t);
      capWriter.did('short:tv');
      stamps.emit('short', { thing: 'tv', by: 'grenade' });
      setTimeout(() => hud.roundPop(clamp(x / W(), 0.08, 0.92), clamp(y / H() - 0.06, 0.12, 0.9), 'SHORTED OUT!', 'static, then nothing', true, 'verdict'), 450);
    } else if (t.kind === 'boombox') {
      radio.short(true);
      t.hitAt = now; t.anim = { type: 'jiggle', t0: now, dur: 0.6, amp: 1.6 };
      capWriter.did('short:boombox');
      stamps.emit('short', { thing: 'boombox', by: 'grenade' });
      setTimeout(() => hud.roundPop(clamp(x / W(), 0.08, 0.92), clamp(y / H() - 0.06, 0.12, 0.9), 'THE MUSIC DIED', 'foam in the speaker', false, 'verdict'), 450);
    }
  }

  // ---------- MINT-O GEYSER ----------
  function launchGeyser(r, from, aim) {
    if (!ready('geyser', r)) { hud.roundPop(0.5, 0.78, why('geyser', r) || 'NOT READY', ctx.say(need('geyser')), false, 'verdict'); return; }
    const slot = ctx.takeBottle();
    if (!slot) return;
    if (free('geyser')) S.taste.geyser--; else S.mint--;
    ctx.writeSave(); rowKey = '';
    const A = T.arms, tint = hexRgb(slot.type?.tint);
    r.geysers.push({ x0: from.x, y0: from.y - 2 * em(), x1: aim.x, y1: aim.y, x: from.x, y: from.y, t: 0, dur: A.geyserTime, ph: rand(0, TAU), veer: rand(-1, 1) * A.geyserWobble * 1.4 * H(), tint, ang: -Math.PI / 2, path: [] });
    r.shots++;
    sound.launch(0, A.geyserTime); sound.foamBurst(0.5);
    shake.add(0.2);
    for (let i = 0; i < 14; i++) fx.spray(from.x, from.y - 2 * em(), 0, -1, em(), tint, 1);
    if (!S.firstGeyser) { S.firstGeyser = true; capWriter.did('arms:geyser'); }
    capWriter.did('geyser');
    if (!ready('geyser', r)) r.arm = 'cap';
  }
  function geyserUpdate(r, dt) {
    const A = T.arms;
    for (const f of r.geysers) {
      f.t += dt;
      const k = clamp(f.t / f.dur, 0, 1), e = 1 - Math.pow(1 - k, 1.4);
      const dx = f.x1 - f.x0, dy = f.y1 - f.y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
      const wob = Math.sin(k * Math.PI * 5 + f.ph) * A.geyserWobble * H() * Math.sin(Math.PI * k) + f.veer * k * k;
      const x = f.x0 + dx * e + nx * wob, y = f.y0 + dy * e + ny * wob - Math.sin(Math.PI * k) * 0.04 * H();
      if (Math.hypot(x - f.x, y - f.y) > 0.3) f.ang = Math.atan2(y - f.y, x - f.x);
      f.x = x; f.y = y;
      f.path.push([x, y]);
      fx.spray(x - Math.cos(f.ang) * em() * 2.4, y - Math.sin(f.ang) * em() * 2.4, Math.cos(f.ang), Math.sin(f.ang), em(), f.tint, 3);
      shake.trauma = Math.max(shake.trauma, 0.12);
      const hit = k > 0.3 && movers.under(ctx.toVf(x) / H(), y / H());
      if (k >= 1 || hit) { f.done = true; geyserHit(r, f); }
    }
    r.geysers = r.geysers.filter((f) => !f.done);
  }
  function geyserHit(r, f) {
    const A = T.arms, s = em(), now = ctx.time(), asp = backdrop.aspect;
    const su = clamp(f.x / W(), 0.005, 0.995), sv = clamp(f.y / H(), 0.005, 0.995), p = backdrop.toPlate(su, sv);
    const dir = Math.sign(f.x - f.x0) || 1;
    // the spray soaks a stripe across the wall: along the last part of its path, ending where it hit
    const back = f.path[Math.max(0, Math.floor(f.path.length * 0.55))] || [f.x0, f.y0], b0 = backdrop.toPlate(clamp(back[0] / W(), 0, 1), clamp(back[1] / H(), 0, 1));
    damage.stripe(b0.u, b0.v, p.u + dir * 0.02, p.v + 0.01, 0.028, f.tint);
    fx.foam(f.x, f.y, s * 4, f.tint, s * 0.8);
    sound.boom(0.55); sound.foamBurst(0.8); sound.shards();
    shake.add(0.35); ctx.buzz([50, 30, 50]);
    const pops = movers.blast(ctx.toVf(f.x) / H(), f.y / H(), A.geyserReach * (backdrop.zoom || 1));
    // what it knocks off: standing things up off the floor within reach, and then on along the same shelf
    const off = (q) => Math.hypot(Math.max(q[0] - p.u, 0, p.u - q[2]) * asp, Math.max(q[1] - p.v, 0, p.v - q[3]));
    const up = (t) => t.isThing && !t.fall && t.sprite?.mount !== 'wall' && t.d.y < A.floorV - 0.04;
    const near = room.things.filter((t) => !t.fall && off(t.rect) <= A.geyserReach);
    const first = near.filter(up).sort((a, b) => off(a.rect) - off(b.rect))[0];
    const knock = [];
    if (first) {
      knock.push(first);
      for (const t of room.things.filter(up).sort((a, b) => (a.d.x - b.d.x) * dir)) {
        if (knock.includes(t)) continue;
        const along = (t.d.x - first.d.x) * dir;
        if (Math.abs(t.d.y - first.d.y) < 0.025 && along > 0 && along < A.geyserSweep) knock.push(t);
      }
      for (const t of near.filter(up)) if (!knock.includes(t)) knock.push(t);
    }
    let total = 0;
    knock.forEach((t, i) => {
      const f2 = { du: dir * rand(0.008, 0.03) * (1 + i * 0.4) + rand(-0.01, 0.01), dv: A.floorV + rand(-1, 1) * A.floorSpread - t.d.y, rot: (Math.random() < 0.5 ? -1 : 1) * rand(1.1, 1.5) };
      setTimeout(() => {
        if (!t.knock(ctx.time(), f2)) return;
        damage.knocked(t, f2);
        backdrop.dirty = true;
        setTimeout(() => ctx.playHit(t, true), 420);
      }, i * 110);
      r.broke = (r.broke || 0) + 1; ctx.markBroken(t);
      stamps.emit('hit', { thing: t.kind, broke: true });
      const pts = Math.round(ctx.rp((t.points || 0) * A.geyserPay) * foamMult(r, t));
      total += pts;
      const at = backdrop.toScreen(t.d.x, t.d.y - t.d.h * 0.5);
      setTimeout(() => { if (ctx.round() === r) hud.roundPop(clamp(at.u, 0.05, 0.95), clamp(at.v, 0.14, 0.95), `+${pts}`, 'KNOCKED OFF!', true, 'mini'); }, 160 + i * 110);
    });
    // the rest it hits: a plain hit (the big things stand on the floor and do not go anywhere)
    for (const t of near) {
      if (knock.includes(t)) continue;
      const pts = Math.round(ctx.rp(t.points || 0) * foamMult(r, t));
      total += pts;
      const broke = room.hit(t, now);
      ctx.playHit(t, broke);
      if (broke) { r.broke = (r.broke || 0) + 1; ctx.markBroken(t); }
      stamps.emit('hit', { thing: t.kind, broke });
    }
    if (pops.length) total += ctx.payMovers(r, pops, 1.2, true);
    if (knock.length || near.length || pops.length) r.hits++;
    if (knock.length) stamps.emit('geyser', { knocked: knock.length });
    if (total > 0) { r.points += total; ctx.addPoints(total); hud.round({ points: r.points }); }
    hud.roundPop(su, clamp(sv - 0.03, 0.2, 0.95), total ? `+${total}` : 'FWOOSH!', knock.length ? `${knock.length} KNOCKED OFF` : 'soaked the wall', !!total, 'kaboom');
    backdrop.dirty = true;
  }

  // ---------- every frame of a round ----------
  function update(r, dt, aim) {
    drawRow(r);
    if (!r) return;
    // the jar is empty but the RAPID CAPPER is still loaded (or has a band to load it): it comes up by itself, once
    if (r.phase === 'play' && r.ammo <= 0 && !r.held && !r.capperAuto && r.arm !== 'capper' && has('capper') && ready('capper', r)) {
      r.capperAuto = true; r.capIdle = 0; select('capper');
      hud.roundPop(0.5, 0.7, 'RAPID CAPPER', ctx.say(r.capperOn ? `still loaded: ${r.mag} caps. Hold to fire` : 'loaded and ready: hold to fire'), true, 'verdict');
    }
    capperUpdate(r, dt, aim || r.aimNow || { x: W() / 2, y: H() / 2 });
    if (r.kick) r.kick = Math.max(0, r.kick - dt * 14);
    // the RAPID CAPPER's caps in the air
    for (const c of r.shotsArm) {
      c.t += dt;
      const k = clamp(c.t / c.dur, 0, 1);
      if (k >= 1) { c.done = true; capLanded(r, c.x1, c.y1); continue; }
      const x = c.x0 + (c.x1 - c.x0) * k, y = c.y0 + (c.y1 - c.y0) * k, sz = em() * ctx.roundScale() * (0.55 - 0.3 * k), sp = c.spin + c.t * 40;
      fx.draws.push((cx) => drawCap(cx, x, y, sz, sp));
    }
    r.shotsArm = r.shotsArm.filter((c) => !c.done);
    lobUpdate(r, dt);
    geyserUpdate(r, dt);
    for (const l of r.lobs) fx.draws.push((cx) => drawGrenade(cx, l.x, l.y, em() * ctx.roundScale() * 3.2 * (1 - 0.4 * clamp(l.t / l.dur, 0, 1)), l.spin, l.tint));
    for (const f of r.geysers) fx.draws.push((cx) => drawBottle(cx, f.x, f.y, f.ang, em() * ctx.roundScale() * 5.2 * (1 - 0.35 * clamp(f.t / f.dur, 0, 1)), f.tint, true));
    // foamed things drip for a while
    for (const d of r.drips) {
      if (r.t > d.until || Math.random() > dt * 3) continue;
      const at = backdrop.toScreen(d.u + rand(-0.5, 0.5) * d.w, d.v);
      fx.drip(at.u * W(), at.v * H(), em(), Math.random() < 0.5 ? d.tint : '250,240,214');
    }
    r.drips = r.drips.filter((d) => r.t <= d.until);
  }
  // what is in your hand with a weapon up (true: main.js draws no cap or slingshot)
  function drawHand(r, aim) {
    if (!r || r.arm === 'cap' || !r.arm || r.ending) return false;
    const h = ctx.handBase(r), s = em() * ctx.roundScale(), pull = r.pressing && ctx.mouseDown() ? 1 : 0;
    if (r.arm === 'capper') {
      const m = muzzle(r, aim), im = imgs.capper, kick = (r.kick || 0) * s * 0.6;
      fx.draws.push((c) => {
        if (!ok(im)) return;
        const w = 9 * s, hh = w * im.naturalHeight / im.naturalWidth, left = Math.cos(m.ang) < 0;
        c.translate(h.x - Math.cos(m.ang) * kick, h.y - 2 * s - Math.sin(m.ang) * kick); c.rotate(m.ang); if (left) c.scale(1, -1);
        c.drawImage(im, -w * 0.32, -hh * 0.42, w, hh);
      });
      return true;
    }
    if (r.arm === 'grenade') {
      const im = imgs.grenade, b = nextGrenade(), wob = (b?.shake || 0.5) * 0.06 * Math.sin(ctx.time() * 40);
      fx.draws.push((c) => {
        if (!ok(im)) return;
        const hh = 6.4 * s, w = hh * im.naturalWidth / im.naturalHeight;
        c.translate(h.x, h.y - 1.5 * s + pull * 1.2 * s); c.rotate(-0.25 - pull * 0.5 + wob);
        c.drawImage(im, -w / 2, -hh * 0.85, w, hh);
      });
      if (ctx.mouseIn() && !r.ending) fx.draws.push((c) => drawArc(c, h.x, h.y - 3 * s, aim.x, aim.y, T.arms.grenadeArc * H(), s));
      return true;
    }
    if (r.arm === 'geyser') {
      const ang = Math.atan2(aim.y - (h.y - 2 * s), aim.x - h.x), tint = hexRgb(ctx.nextBottleTint());
      fx.draws.push((c) => drawBottle(c, h.x + Math.cos(ang) * 1.5 * s, h.y - 2 * s + Math.sin(ang) * 1.5 * s, ang, 5.6 * s, tint, pull > 0));
      if (pull && Math.random() < 0.6) fx.spray(h.x + Math.cos(ang) * 4 * s, h.y - 2 * s + Math.sin(ang) * 4 * s, -Math.cos(ang), -Math.sin(ang), s * 0.6, tint, 1);
      if (ctx.mouseIn() && !r.ending) fx.draws.push((c, L) => L.aimLine(c, { x0: h.x, y0: h.y - 3 * s, x1: aim.x, y1: aim.y, s, t: ctx.time(), locked: false }));
      return true;
    }
    return false;
  }

  // ---------- at the desk: KEEP IT, the free-try caps ----------
  const canKeep = () => (owned('grenade') || free('grenade')) && S.kept.length < Math.max(1, Math.round(T.arms.keepMax));
  // a shaken bottle goes in the backpack (b: the bottle; shake 0-1)
  function keep(type, shakeAmt) {
    S.kept.push({ brand: type?.id || '', tint: hexRgb(type?.tint), shake: Math.round(clamp(shakeAmt, 0, 1) * 100) / 100 });
    ctx.writeSave();
    capWriter.did('arms:keep');
    return S.kept.length;
  }
  // a winning cap: a free go of something you do not own yet (and have never had free)
  function tasteOpen() { const out = {}; for (const k of ARMS) out[`taste:${k}`] = !owned(k) && !S.tasted[k]; return out; }
  function grantTaste(k) {
    if (!ARM[k]) return;
    S.tasted[k] = true;
    if (k === 'grenade') S.kept.push({ brand: '', tint: '120,60,24', shake: 1, free: true });      // a grenade ready to throw: taped, shaken, free
    else S.taste[k] = (S.taste[k] || 0) + 1;
    ctx.writeSave();
  }
  // supplies: bought (the catalogue, or the grocery flyer), won on a cap, on the house when you are stuck, or debug
  function give(what, n = 1) {
    if (what === 'bands') S.bands += Math.max(1, Math.round(T.arms.bandRounds)) * n;
    else if (what === 'tape') S.tape += n;
    else if (what === 'mint') S.mint += 3 * n;
    else if (what === 'shaken') for (let i = 0; i < n; i++) S.kept.push({ brand: '', tint: '120,60,24', shake: 1 });
    ctx.writeSave(); rowKey = '';
  }
  // the backpack's chip and note for a weapon
  function bagNote(k) {
    if (k === 'capper') return { chip: S.bands > 0 ? `${S.bands} ROUND${S.bands === 1 ? '' : 'S'}` : free('capper') ? 'FREE' : 'NO BANDS', note: S.bands > 0 ? `RUBBER BANDS for ${S.bands} more round${S.bands === 1 ? '' : 's'} · in a shooting round, pick it in the row at the bottom` : `Out of RUBBER BANDS: tap for ${ctx.shopWhere()}`, want: false };
    if (k === 'grenade') return { chip: `×${S.kept.length}`, note: `${S.kept.length} shaken bottle${S.kept.length === 1 ? '' : 's'} kept (of ${Math.round(T.arms.keepMax)}) · ${S.tape} roll${S.tape === 1 ? '' : 's'} of DUCT TAPE · shake a bottle, then KEEP IT`, want: false };
    if (k === 'geyser') return { chip: `×${S.mint}`, note: `${S.mint} MINT-O · each launch takes one and a full bottle from your six-pack`, want: false };
    return null;
  }

  return {
    ARMS, ARM,
    bind(save) {
      const a = (save.arms ||= {});
      a.bands = Math.max(0, +a.bands || 0); a.bandRound = +a.bandRound || 0; a.tape = Math.max(0, +a.tape || 0); a.mint = Math.max(0, +a.mint || 0);
      a.kept = Array.isArray(a.kept) ? a.kept.filter((b) => b && typeof b === 'object') : []; a.taste ||= {}; a.tasted ||= {}; a.taught ||= {};
      S = a; rowKey = '';
      return a;
    },
    get state() { return S; },
    owned, has, ready, select, roundStart, roundEnd, press, release, update, drawHand, busy, foamMult,
    canKeep, keep, tasteOpen, grantTaste, give, bagNote,
    // what a weapon you own has run out of (for the SALE burst on the flyer on the desk), and whether you own any
    outOf: () => [has('capper') && S.bands <= 0 && !free('capper') && 'bands', has('grenade') && S.tape <= 0 && 'tape', has('geyser') && S.mint <= 0 && !free('geyser') && 'mint'].filter(Boolean),
    ownsAny: () => ['capper', 'grenade', 'geyser'].some((k) => has(k)),
    reset() { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, { bands: 0, bandRound: 0, tape: 0, mint: 0, kept: [], taste: {}, tasted: {}, taught: {} }); rowKey = ''; },
  };
}

// ---------- drawing (on the effects layer, in pixels) ----------
function drawCap(c, x, y, r, spin) {
  c.translate(x, y); c.rotate(spin); c.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(spin * 1.3)));
  const g = c.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#d4d7dd'); g.addColorStop(0.8, '#8d929b'); g.addColorStop(1, '#5d6168');
  c.fillStyle = g; c.beginPath();
  for (let i = 0; i < 21; i++) { const a = i / 21 * TAU, q = i % 2 ? r * 0.86 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(40,40,46,.6)'; c.lineWidth = Math.max(0.6, r * 0.12); c.stroke();
}
// a bottle: its middle at x, y, its neck pointing along ang. lit: soda spraying from the neck (a geyser on its way)
function drawBottle(c, x, y, ang, len, tint = '120,60,24', lit = false) {
  const w = len * 0.3;
  c.translate(x, y); c.rotate(ang);
  // body, shoulder, neck: a flat outline of glass with the soda in it
  c.beginPath();
  c.moveTo(-len * 0.5, -w * 0.5); c.lineTo(len * 0.12, -w * 0.5); c.quadraticCurveTo(len * 0.24, -w * 0.5, len * 0.3, -w * 0.2);
  c.lineTo(len * 0.47, -w * 0.17); c.lineTo(len * 0.5, -w * 0.2); c.lineTo(len * 0.5, w * 0.2); c.lineTo(len * 0.47, w * 0.17); c.lineTo(len * 0.3, w * 0.2);
  c.quadraticCurveTo(len * 0.24, w * 0.5, len * 0.12, w * 0.5); c.lineTo(-len * 0.5, w * 0.5); c.closePath();
  const g = c.createLinearGradient(0, -w * 0.5, 0, w * 0.5);
  g.addColorStop(0, `rgba(${tint},.95)`); g.addColorStop(0.35, `rgba(${darker(tint, 1.35)},.95)`); g.addColorStop(1, `rgba(${darker(tint, 0.5)},.98)`);
  c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(20,10,4,.7)'; c.lineWidth = Math.max(1, len * 0.02); c.stroke();
  // the label and a glint
  c.fillStyle = '#f3ead2'; c.fillRect(-len * 0.32, -w * 0.48, len * 0.3, w * 0.96);
  c.fillStyle = '#c8141c'; c.fillRect(-len * 0.32, -w * 0.16, len * 0.3, w * 0.32);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-len * 0.46, -w * 0.36, len * 0.5, w * 0.08);
  if (lit) {
    c.fillStyle = 'rgba(255,248,232,.9)';
    for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(len * (0.55 + i * 0.07), (Math.random() - 0.5) * w * 0.5, w * (0.16 - i * 0.02), 0, TAU); c.fill(); }
  }
}
// the grenade in the air: the taped bottle, turning
function drawGrenade(c, x, y, len, spin, tint) {
  drawBottle(c, x, y, spin, len, tint, false);
  c.fillStyle = 'rgba(170,170,176,.95)'; c.fillRect(len * 0.3, -len * 0.08, len * 0.2, len * 0.16);      // (the tape round its neck)
}
// the dotted arc a grenade will take
function drawArc(c, x0, y0, x1, y1, arc, s) {
  c.fillStyle = 'rgba(255,255,255,.85)'; c.strokeStyle = 'rgba(20,20,30,.5)'; c.lineWidth = 1;
  for (let i = 1; i < 14; i++) {
    const k = i / 14, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k - Math.sin(Math.PI * k) * arc;
    c.beginPath(); c.arc(x, y, s * (0.28 - 0.1 * k), 0, TAU); c.fill(); c.stroke();
  }
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(1.5, s * 0.18);
  c.beginPath(); c.arc(x1, y1, s * 1.1, 0, TAU); c.stroke();
}
