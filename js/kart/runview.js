// Go-kart run: everything you see that is not the world. The start screen, CHUG BEFORE YOU GO, the caps that flip, the
// bladder tube, the checklist, the combo in big type, the way home, and the results. No rules here: run.js has those.
import { linerCanvas } from '../cap.js';
import { drawTop } from './caps.js';
import { logoImg } from './immt.js';
import { sodaTitle } from './lettering.js';
import { hands, pads, shape } from './pads.js';

const $ = (id) => document.getElementById(id), fmt = (n) => Math.round(n).toLocaleString('en-US'), clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const BOTTLE = (c, label = '#edcea2') => `<svg viewBox="0 0 40 120" class="btl"><path class="gl" d="M15 4h10v22c0 10 11 14 11 32v52q0 6-6 6H10q-6 0-6-6V58c0-18 11-22 11-32z"/><path class="lq" d="M15.500 22h9v6c1 9 10 14 10 31v50q0 5-5 5H10.500q-5 0-5-5V59c0-17 9-22 10-31z" fill="${c}"/><path d="M4 66h32v28H4z" fill="${label}"/><path d="M4 70h32M4 90h32" stroke="#b5121b" stroke-width="2.500"/><path d="M10 60v44" stroke="rgba(255,255,255,.45)" stroke-width="3" stroke-linecap="round"/><path d="M13 1h14v7H13z" fill="#c9a24a"/></svg>`;

export function buildView({ caps, sound, act }) {
  let rivalN = 0, rivalAt = -9999;
  const root = $('over'), hud = $('runhud'), list = $('dares'), tricks = $('tricks'), combo = $('combo'), awayEl = $('away'); let keys = null, timers = [], lastTick = 0;
  const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; }, stop = () => { timers.forEach(clearTimeout); timers = []; };
  // a screen: what is on it, and what the keys and the controller's buttons do there
  function show(html, cls, map) { stop(); moved = root.onclick = null; root.innerHTML = html; root.className = `on ${cls}`; keys = map || null; document.body.classList.add('screen'); root.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const f = keys?.[b.dataset.act]; if (f) { sound.click(); f(); } })); }
  function clear() { stop(); root.className = ''; root.innerHTML = ''; keys = null; awayEl.className = ''; awayEl.textContent = ''; document.body.classList.remove('screen'); }
  let pickAt = 0, moved = null; const signs = {};          // (moved = who wants to know which one you are on)
  addEventListener('keydown', (e) => {
    if (!keys || e.repeat || e.ctrlKey || e.metaKey) return; const k = { Enter: 'ok', Space: 'ok', NumpadEnter: 'ok', Escape: 'back', Digit1: '1', Digit2: '2', Digit3: '3', Numpad1: '1', Numpad2: '2', Numpad3: '3' }[e.code];
    if (['ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW', 'ArrowRight', 'KeyD', 'ArrowDown', 'KeyS'].includes(e.code)) { move(/Left|Up|A$|W$/.test(e.code) ? -1 : 1); e.preventDefault(); return; }
    if (k && press(k)) { e.preventDefault(); }
  });
  function move(by) { const o = [...root.querySelectorAll('[data-pick]')]; if (!o.length) return; pickAt = (pickAt + by + o.length) % o.length; o.forEach((b, i) => b.classList.toggle('sel', i === pickAt)); sound.click(); moved?.(pickAt); }
  function press(k) { if (!keys) return false; if (k === 'ok') { const o = root.querySelector('[data-pick].sel'); if (o) k = o.dataset.act; } const f = keys[k]; if (!f) return false; sound.click(); f(); return true; }
  // the controller works the screens too
  const pad = {}; setInterval(() => { if (!keys) return; const p = pads.list()[0]; if (!p) return; const q = shape(p), b = (k) => q.v[k] > 0.5, now = { ok: b('a') || b('start'), back: b('b'), l: b('left') || b('up') || q.lx < -0.6 || q.ly < -0.7, r: b('right') || b('down') || q.lx > 0.6 || q.ly > 0.7 }; if (now.ok || now.back || now.l || now.r) { hands.set('pad', q.kind); pads.swallow(); } if (now.ok && !pad.ok) press('ok'); if (now.back && !pad.back) press('back'); if (now.l && !pad.l) move(-1); if (now.r && !pad.r) move(1); Object.assign(pad, now); }, 50);

  // a cap that turns over to show what is printed in it, by the main game's own printer (js/cap.js, js/dotmatrix.js)
  function capEl(lines, { brand = 'cola', gold = false, size = 220 } = {}) {
    const el = document.createElement('div'); el.className = 'flip'; const top = document.createElement('canvas'); top.width = top.height = 384; const x = top.getContext('2d'); if (caps.sheet) drawTop(x, caps.sheet, caps.tops[brand], 0, 0, 384, gold); else { x.fillStyle = '#c93a2c'; x.beginPath(); x.arc(192, 192, 190, 0, 7); x.fill(); }
    const big = lines.length <= 3 && lines.every((l) => l.length <= 9); let under; try { under = linerCanvas(caps.sheet, lines, big ? 'big' : 'small', 0.35, false, 1.35); } catch { under = document.createElement('canvas'); under.width = under.height = 512; const q = under.getContext('2d'); q.fillStyle = '#e8dfc9'; q.fillRect(0, 0, 512, 512); q.fillStyle = '#222'; q.font = '700 54px monospace'; q.textAlign = 'center'; lines.forEach((l, i) => q.fillText(l, 256, 256 + (i - (lines.length - 1) / 2) * 62 + 18)); }
    top.className = 'ctop'; under.className = 'cund'; const rim = document.createElement('i'); rim.className = 'crim'; const back = document.createElement('div'); back.className = 'cback'; back.append(rim, under); const spin = document.createElement('div'); spin.className = 'cspin'; spin.append(top, back); el.append(spin); el.setAttribute('aria-label', lines.join(' ')); return el;
  }
  const turn = (el, ms, then) => later(() => { el.classList.add('over'); sound.flip?.(); later(() => { sound.land1?.(); then?.(); }, 420); }, ms);
  const strip = (l) => `<div class="strip">${l.map((q) => (q.l === ' ' ? '<u></u>' : `<b class="${q.on ? 'on' : ''}">${q.l}</b>`)).join('')}</div>`;

  // two things to choose from that are not on a sheet of paper: a pointer over one is as good as an arrow key
  const over = (at) => { pickAt = at; root.querySelectorAll('[data-pick]').forEach((b, i) => b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch' && i !== pickAt) move(i - pickAt); })); };

  return {
    clear, press,
    // which of the two games: a painted sign (lettering.js) and a cut-out on posts (immt.js) in front of the garage, the one you were in last time lit up
    pick({ last, ever, words = {} }) {
      const G = [['soda', 'PLEASE DRINK AGAIN', sodaTitle], ['truck', 'I MUST MONSTER TRUCK!', () => logoImg()]], n = last === 'truck' ? 1 : 0;
      show(`<div class="two"><p>${words.ask || 'WHAT IS IT GOING TO BE?'}</p>${G.map(([id, name], i) => `<button data-act="${i + 1}" data-pick class="${id}${i === n ? ' sel' : ''}" aria-label="${name}"><u></u><u></u>${ever && id === last ? `<i>${words.last || 'LAST TIME'}</i>` : ''}</button>`).join('')}</div>`, 'choose', { 1: () => act.play('soda'), 2: () => act.play('truck') });
      G.forEach(([id, , draw]) => { const b = root.querySelector(`button.${id}`), c = signs[id] ||= draw(innerWidth * (devicePixelRatio || 1) > 1700 ? 1200 : 900); b.prepend(c); }); over(n); let t = 0; moved = (i) => { clearTimeout(t); t = later(() => act.look(G[i][0]), 160); };
    },
    // the two keys by the door are in the world (garagelife.js). Here are only the halves of the screen they are in
    keys(names) { show(`<div class="hooks">${names.map((q, i) => `<button data-act="${i + 1}" data-pick class="${i ? '' : 'sel'}" aria-label="THE KEY FOR ${q}"></button>`).join('')}</div>`, 'hang', { 1: () => act.take(0), 2: () => act.take(1) }); over(0); moved = act.key; },
    // nothing to read while it happens. A tap or a key goes to the end of it
    dark() { show('', 'dark', { ok: act.skipSmash, back: act.skipSmash }); root.onclick = act.skipSmash; },
    // the first screen of a visit (reveal.js does the garage behind it)
    won() { show('<div class="won"><h1>YOU <br>WON!</h1><p>IT IS IN THE GARAGE.</p></div><div class="btns"><button data-act="ok">OPEN THE DOOR</button></div>', 'prize', { ok: () => { root.classList.add('off'); keys = { ok: act.skip, back: act.skip }; later(() => { root.onclick = () => { root.onclick = null; act.skip(); }; }, 400); act.open(); } }); },
    flash() { const f = document.createElement('div'); f.className = 'flash'; document.body.append(f); setTimeout(() => f.remove(), 900); },
    prize() { root.onclick = null; show('<div class="won name"><p>YOUR VERY OWN</p><h1>DIRT <br>DOG <em>212</em></h1><p>NO DOORS. NO ROOF. NO REFUNDS.</p></div><div class="btns"><button data-act="ok">START A RUN</button><button data-act="free" class="dull">JUST DRIVE</button></div>', 'prize', { ok: act.chug, free: act.free }); keys = null; later(() => { keys = { ok: act.chug, free: act.free }; }, 700); },
    // (a moment to build the place)
    wait(on) { const b = root.querySelector('[data-act=proving]'); if (b) b.textContent = on ? 'ONE MOMENT' : 'PROVING GROUNDS'; },
    title({ best, tank, gold, letters }) {
      const label = () => `SHOW-OFF CAMERA ${act.showing() ? 'ON' : 'OFF'}`;
      show(`<div class="sheet title"><h1>DIRT DOG <em>212</em></h1><p class="sub">BLADDER RUN</p>${strip(letters)}<p class="small">${gold.length} OF 3 GOLD CAPS FOUND ${best ? `&nbsp; BEST RUN <em>${fmt(best)}</em>` : ''}${tank ? `&nbsp; IN THE TANK <em>${fmt(tank)}</em>` : ''}</p><div class="btns"><button data-act="ok">START A RUN</button><button data-act="proving" class="tk1">PROVING GROUNDS</button><button data-act="free" class="dull">JUST DRIVE</button><button data-act="show" class="dull tiny">${label()}</button></div><p class="small dim">CHUG. DRIVE. COLLECT CAPS. BREAK THINGS. GET HOME BEFORE YOU BURST.</p></div>`, 'title', { ok: () => act.chug(), proving: act.proving, 2: act.proving, free: act.free, show: () => { act.show(); root.querySelector('[data-act=show]').textContent = label(); } });
    },
    chug(o, name) {
      pickAt = 0;
      show(`<div class="sheet chug"><h2>CHUG BEFORE YOU GO</h2>${name ? `<p class="small dim">${name}</p>` : ''}<div class="picks">${o.map((q, i) => `<button data-act="${q.n}" data-pick class="pick ${i ? '' : 'sel'}"><span class="bots">${Array.from({ length: q.n }, (_, k) => BOTTLE(['#3d1a0b', '#7ec322', '#d4121e'][k], ['#edcea2', '#1b1c1e', '#ff9fc6'][k])).join('')}</span><b>${q.n} BOTTLE${q.n > 1 ? 'S' : ''}</b><em>POINTS x${q.mult}</em><i>${q.n} SODA${q.n > 1 ? 'S' : ''} FOR THE ENGINE</i><i>YOU BURST IN ABOUT ${clock(q.secs)}</i></button>`).join('')}</div><div class="btns"><button data-act="back" class="dull">BACK</button></div></div>`, 'chug', { 1: () => act.drink(1), 2: () => act.drink(2), 3: () => act.drink(3), back: act.title });
    },
    drink(n, then) { keys = null; const b = root.querySelector(`.pick[data-act="${n}"]`); root.querySelectorAll('.pick').forEach((q) => q.classList.toggle('gone', q !== b)); b?.querySelectorAll('.btl').forEach((q, i) => later(() => q.classList.add('down'), 80 + i * 620)); later(then, 520 + n * 620); },
    // one cap for the very first run, then the three dares, turned over one after another
    dares(three, first, go) {
      const brands = ['cola', 'energy', 'mini', 'twist', 'warm', 'diet', 'rusty', 'decaf'].sort(() => Math.random() - 0.5);
      const deal = () => { show('<div class="sheet deal"><h2>THE SMASH LIST</h2><div class="caps"></div><p class="small dim">FROM THE CAP WRITER</p><div class="btns"><button data-act="ok">GO</button></div></div>', 'deal', { ok: go, back: act.title }); const row = root.querySelector('.caps'); three.forEach((q, i) => { const f = document.createElement('figure'), c = capEl(q.lines, { brand: brands[i] }), t = document.createElement('figcaption'); t.textContent = q.list; f.append(c, t); row.append(f); turn(c, 350 + i * 620, () => f.classList.add('read')); }); };
      if (!first) return deal(); show('<div class="sheet one"><div class="caps"></div><p class="small dim">TAP OR PRESS ENTER</p></div>', 'one', { ok: deal, any: deal }); const c = capEl(first, { brand: 'cola' }); c.classList.add('huge'); root.querySelector('.caps').append(c); turn(c, 500); root.onclick = () => { root.onclick = null; if (root.classList.contains('one')) deal(); }; later(() => { if (root.classList.contains('one')) deal(); }, 5200);
    },
    // the proving grounds: one cap, and the whole list under it
    brief(lines, l, go) { show(`<div class="sheet brief"><h2>THE SMASH LIST</h2><div class="both"><div class="caps"></div><ul>${l.map((q) => `<li>${q.list}${q.n > 1 && q.how !== 'each' ? ` <b>x${q.n}</b>` : ''}${q.locked ? ' <i>LAST</i>' : ''}</li>`).join('')}</ul></div><div class="btns"><button data-act="ok">GO</button></div></div>`, 'brief', { ok: go, back: act.title }); const c = capEl(lines, { brand: 'golden' }); root.querySelector('.caps').append(c); turn(c, 450); },
    // ---------------------------------------------------------------- while driving
    runOn(on) { hud.classList.toggle('on', on); if (on) { combo.className = ''; tricks.innerHTML = ''; } },
    list(l) { list.classList.toggle('long', l.length > 4); list.innerHTML = l.map((q) => `<li data-id="${q.id}"><s></s><span>${q.list}</span><b></b></li>`).join(''); l.forEach((q) => this.tick(q)); },
    tick(q, done) { const li = list.querySelector(`[data-id="${q.id}"]`); if (!li) return; const n = q.n || 1; li.classList.toggle('locked', !!q.locked); li.querySelector('b').textContent = q.locked ? 'LOCKED' : q.done ? '' : q.bar ? `${Math.round(Math.min(1, q.have / n) * 100)}%` : n > 1 || q.how === 'add' ? `${q.how === 'add' ? q.have.toFixed(0) : Math.floor(q.have)}/${n}${q.how === 'add' ? ' SEC' : ''}` : ''; if (done) { li.classList.add('done'); li.classList.remove('slam'); void li.offsetWidth; li.classList.add('slam'); } },
    hud(h) {
      const pct = Math.min(1, h.bladder), el = $('bladder'); $('blFill').style.width = `${(pct * 100).toFixed(1)}%`; $('blNum').textContent = `${Math.floor(pct * 100)}%`; el.classList.toggle('warn', h.bladder > h.warn); $('pts').textContent = fmt(h.points);
      const home = $('homeward'); if (h.home.show) { home.className = 'on'; home.textContent = `HOME ${Math.round(h.home.far)} M`; } else home.className = '';
      if (h.combo) { combo.classList.add('on'); $('coPts').textContent = fmt(h.combo.pts); $('coMul').textContent = `x${h.combo.mult}`; $('coBar').style.transform = `scaleX(${h.combo.left.toFixed(3)})`; } else if (combo.classList.contains('on') && !combo.classList.contains('end')) combo.classList.remove('on');
    },
    multUp(m) { const e = $('coMul'); e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); combo.dataset.heat = Math.min(4, m >> 1); },
    holding(name, pts) { let e = tricks.querySelector('.live'); if (!e || e.dataset.n !== name) { e?.classList.remove('live'); e = this._trick(name, pts); e.classList.add('live'); } e.lastElementChild.textContent = fmt(pts); e._t && clearTimeout(e._t); e._t = setTimeout(() => e.remove(), 1500); },
    _trick(name, pts) { const e = document.createElement('p'); e.dataset.n = name; e.innerHTML = `<span>${name}</span><b>${fmt(pts)}</b>`; tricks.prepend(e); while (tricks.children.length > 4) tricks.lastElementChild.remove(); e._t = setTimeout(() => e.remove(), 1500); return e; },
    trick(name, pts) { const live = [...tricks.children].find((e) => e.dataset.n === name && (e.classList.contains('live') || name === 'CAP')); if (live) { live.classList.remove('live'); if (name === 'CAP') { live._c = (live._c || 1) + 1; live.firstElementChild.textContent = `CAP x${live._c}`; pts *= live._c; } live.lastElementChild.textContent = fmt(pts); clearTimeout(live._t); live._t = setTimeout(() => live.remove(), 1300); return; } this._trick(name, pts); },
    banked(sum, why) { if (sum <= 0) { combo.className = ''; return; } combo.className = `on end ${why}`; $('coPts').textContent = `+${fmt(sum)}`; $('coMul').textContent = { crash: 'CRASH', stall: 'STALLED', stop: 'STOPPED', home: 'BANKED', time: 'BANKED' }[why] || 'BANKED'; clearTimeout(combo._t); combo._t = setTimeout(() => { if (combo.classList.contains('end')) combo.className = ''; }, 1100); },
    jolt() { const e = $('bladder'); e.classList.remove('jolt'); void e.offsetWidth; e.classList.add('jolt'); },
    // what DIOKO has just taken, and what he has altogether
    rival(n, sum) { const e = $('rival'); if (!e) return; rivalN = (performance.now() - rivalAt < 1500 ? rivalN : 0) + n; rivalAt = performance.now(); e.innerHTML = `DIOKO <b>+${rivalN.toLocaleString('en-US')}</b><i>${sum.toLocaleString('en-US')}</i>`; e.className = ''; void e.offsetWidth; e.className = 'on'; },
    shout(a, b, secs = 0) { const e = $('shout'); e.style.animationDuration = secs ? secs + 's' : ''; e.innerHTML = `<b>${a}</b><span>${b}</span>`; e.className = ''; void e.offsetWidth; e.className = 'on'; e.onanimationend = () => { e.className = ''; }; },
    song(name, kind) { const e = $('song'); e.innerHTML = `<i>ON THE RADIO</i><b>${name}</b><span>${kind}</span>`; e.className = ''; void e.offsetWidth; e.className = 'on'; },
    gold(c, letters, lines) { const e = $('goldcard'); e.innerHTML = `<b>GOLD CAP!</b><span>${c.where}</span>${strip(letters)}`; if (lines) e.prepend(capEl(lines, { gold: true })); e.className = 'on'; const f = e.querySelector('.flip'); if (f) setTimeout(() => { f.classList.add('over'); sound.flip?.(); }, 500); clearTimeout(e._t); e._t = setTimeout(() => { e.className = ''; }, lines ? 5200 : 2800); },
    // ---------------------------------------------------------------- the endings
    away(t, fail) { if (t === null) { awayEl.className = ''; awayEl.textContent = ''; return; } awayEl.className = fail ? 'fail' : 'dark'; awayEl.textContent = t; },
    laundry() { show('<div class="wash"><p>DID NOT MAKE IT</p><h2>LAUNDRY DAY</h2></div>', 'wash', null); document.body.classList.add('screen'); },
    results(r) {
      const stamp = r.ok ? (r.record ? 'NEW RECORD!' : r.dares.every((q) => q.done || q.bonus) ? (r.dares.length > 4 ? 'PROVEN!' : 'ALL THREE!') : '') : 'TOO LATE';
      show(`<div class="sheet res ${r.ok ? '' : 'bad'}"><p class="kick">${r.ok ? 'MADE IT' : 'DID NOT MAKE IT'} &nbsp; ${r.bottles} BOTTLE${r.bottles > 1 ? 'S' : ''} &nbsp; ${clock(r.secs)}</p><div class="cols"><div class="rows">${r.rows.map(([a, b]) => `<div class="row"><span>${a} <i>${b}</i></span><b></b></div>`).join('')}<div class="row tot"><span>TOTAL</span>${stamp ? `<div class="stamp">${stamp}</div>` : ''}<b></b></div></div><div class="side"><div class="bestbox"><i>${r.map === 'grounds' ? 'BEST IN THE TANK' : 'BEST RUN'}</i><b>${fmt(r.record ? r.was : r.best)}</b></div><ul>${r.dares.map((q) => `<li class="${q.done ? 'done' : ''}"><s></s>${q.list}</li>`).join('')}</ul><div class="say"></div></div></div>${r.ok ? '' : `<p class="fine">*You left it too late, so the cleaners keep ${100 - r.keep}% of your points. Be ${r.map === 'grounds' ? 'at the blue box' : 'in the garage'} before the gauge hits 100% and it costs nothing. Points cannot go below zero. Dignity can.</p>`}<div class="btns"><button data-act="ok">RUN AGAIN</button><button data-act="fix" class="dull">REBUILD</button>${act.shots() ? '<button data-act="book" class="dull">SCRAPBOOK</button>' : ''}<button data-act="back" class="dull">BACK</button></div></div>`, 'res', { ok: () => act.again(), back: act.title, fix: () => act.rebuild(), book: () => act.book() });
      // one line at a time, each counting up; then the total
      const rows = [...root.querySelectorAll('.row')], vals = [...r.rows.map((q) => q[2]), r.total];
      rows.forEach((row, i) => later(() => { row.classList.add('in'); const b = row.querySelector('b'), v = vals[i], t0 = performance.now(), dur = i === rows.length - 1 ? 750 : 330; const go = () => { if (!row.isConnected) return; const k = Math.min(1, (performance.now() - t0) / dur), n = v * (1 - (1 - k) ** 2); b.textContent = `${v < 0 ? '−' : ''}${fmt(Math.abs(n))}`; if (performance.now() - lastTick > 45 && k < 1 && v) { lastTick = performance.now(); sound.tick?.(k); } if (k < 1) requestAnimationFrame(go); }; go(); if (i === rows.length - 1) { sound.total?.(r.ok); if (r.record) { const q = root.querySelector('.bestbox b'); later(() => { if (q) q.textContent = fmt(r.best); }, 800); } } }, 350 + i * 480));
      const end = 350 + rows.length * 480 + 420; if (stamp) later(() => { root.querySelector('.stamp')?.classList.add('on'); sound.stamp?.(); }, end);
      if (r.line) { const c = capEl(r.line, { brand: r.ok ? 'golden' : 'rusty' }); root.querySelector('.say').append(c); turn(c, end + 350); } else if (r.note) { const p = document.createElement('p'); p.className = 'note'; p.textContent = r.note; root.querySelector('.say').append(p); later(() => p.classList.add('on'), end + 350); }
    },
  };
}
