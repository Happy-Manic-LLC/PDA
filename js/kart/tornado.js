// Go-kart test: the tornado, put together. storm.js is what it does, stormview.js what it looks like, stormsound.js what it sounds
// like, probe.js the probe on its trailer, anchor.js the truck's anchors. This file is what goes between them and the rest: the banners, the radio, the camera while it
// has you, the caps that come down after, the hail on the parked cars, where the animals go, and the map in the panel.
import * as THREE from 'three';
import * as W from './world.js';
import { createStorm } from './storm.js';
import { buildStormView } from './stormview.js';
import { buildStormRadio } from './stormradio.js';
import { buildStormSound } from './stormsound.js';
import { buildProbe } from './probe.js';
import { buildAnchor } from './anchor.js';
import { buildGearSound } from './gearsound.js';
import { buildChase } from './chase.js';
import { buildClean } from './clean.js';
import { prefs } from './prefs.js';
import { game } from './store.js';
import * as weather from './weather.js';
import { createForecast } from './forecast.js';
import { hands } from './pads.js';
import { nameOf } from './padview.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), any = (l, or) => (l?.length ? l[(Math.random() * l.length) | 0] : or), $ = (id) => document.getElementById(id), GLASS = ['glass_01', 'glass_02', 'glass_03', 'glass_04', 'glass_05', 'glass_06'];
// who the points go to when the tornado breaks something: nobody
export const NOBODY = new Proxy({}, { get: () => () => {} });

export function buildTornado(scene, { T, d, cfg, phone, renderer, fx, view, sound, run, ui, houses, junk, props, timber, boards, dam, rollers, smash, land, flatten, as, life, pets, beavers, caps, rig, world, light, sky, flag, rumble, put, kick, zap }) {
  const words = cfg.storm || {}, clock = { warn: false, box: 0, hail: 0, leaves: 0, wild: 0, gap: 0, radio: 0, taught: false, slow: 0, drawn: 0, probed: 0 }; let was = '';
  const storm = createStorm({ T, d, fx, houses, junk, props, timber, boards, dam, rollers, targets: smash, land, flatten, as, phone, on: {
    // each part of it has a sign of its own, and says so once
    phase(p, S) { const l = words.phases?.[p]; if (l && clock.warn && T.storm.on !== null) ui.shout(...any(l), 3); if (p === 'wall') warm(); },
    gust(F, S) { kick(2.6); view.c.shake = Math.max(view.c.shake || 0, 0.9 * T.cam.shake); rumble(0.5, 700); sound.gust?.(); },
    another(N) { talk.news('another'); if (words.another) ui.shout(...any(words.another), 3.4); },
    passed(S) { chase.done(); api.passed?.(S.trail, S.top); },
    begin(S) { clock.warn = false; clock.gap = 0; clock.taught = false; voice.begin(); talk.begin(); warm(); },
    down(S) { voice.down(S.near); talk.news('down'); ui.shout(...any(words.down, ['TOUCHDOWN', 'IT IS ON THE GROUND']), 2.6);
      // the two of them meet: dirt goes everywhere, and the ground jumps
      const k = clamp(1 - S.near / 420); if (k > 0) { kick(1.5 + 5 * k); view.boom?.(0.25 + 0.75 * k * T.cam.shake); rumble(0.4 + 0.6 * k, 500); } if (S.near < 260) { const s = W.surfAt(S.x, S.z); for (let i = 0; i < (phone ? 6 : 14); i++) { const a = i * 2.4, r = S.r0 + 2 + (i % 5) * 2.2; fx.burst(S.x + Math.sin(a) * r, S.y + 0.4, S.z + Math.cos(a) * r, s, 9); } } },
    rated(n, old, S) { if (n > old && old >= 0) { voice.rated(S.near); talk.news('up', { n }); pop(); if (S.near < 220) kick(2.4 + n * 0.4); } },
    rope() {}, lifted(S) { if (!game.truck) storm.startRain(); chase.done(); talk.news('lifts'); if (storm.falling) ui.shout(...any(words.rain, ['CAPS', 'FROM THE SKY']), 3); }, over(off) { talk.stop(); voice.stop(); if (!probe.carrying && !probe.lying().length) probe.reset(); look.clear(); caps.dry(); let_out(); box(); if (off && game.truck && weather.R.kind === 'after') weather.set('clear'); },
    branch(x, z) { if (Math.hypot(x - d.x, z - d.z) < 60) as(storm.gale, () => sound.snap(0.4)); }, lift(c) { if (storm.S.near < 90) as(storm.gale, () => sound.crash?.('car', 0.6)); },
    cap(x, y, z) { caps.rain(x, y, z); },
    grabbed(S) { view.c.show = { eye: view.cam.position.clone(), at: new THREE.Vector3(d.x, d.y + 1, d.z), fov: 58 }; flight.a = Math.atan2(view.cam.position.x - S.x, view.cam.position.z - S.z); flight.t = 0; ui.shout(...any(words.lifted, ['LIFTED', 'THIS IS NOT A RIDE']), 2.6); rumble(1, 900); run().on.storm('lift'); },
    thrown() {}, survived() { ui.shout(...any(words.survived, ['STILL HERE', 'IT IS NOT'])); run().on.storm('close'); },
  } });
  const S = storm.S, M = storm.M, SK = weather.R, voice = buildStormSound({ T, sound, cam: view.cam, phone }), look = buildStormView(scene, { T, fx, houses, phone, puddles: world.puddles, sky }), flight = { a: 0, t: 0 }; voice.flash = look.flash; look.zap = (S) => zap?.(S); look.thud = (p, near, heavy) => { if (near < 110) as(storm.gale, () => sound.crash?.('car', (heavy === 3 ? 0.75 : 0.5) * (1 - near / 150))); };
  const say = (k, or, t) => ui.shout(...any(words[k], or), t), gear = buildGearSound({ T, sound, cam: view.cam });
  const probe = buildProbe(scene, { T, d, S, storm, fx, phone, mat: world.mat, junk, gear, on: {
    waiting() { clock.probed = 0; }, hitched() { say('picked', ['HITCHED', 'NOW GET AHEAD OF IT']); }, pushed() { say('pushed', ['PUSH IT', 'INTO ITS WAY']); }, fast() { say('fast', ['STOP FIRST', 'THEN UNHITCH']); }, kart() { if (clock.slow - (clock.ton ?? -99) > 6) { clock.ton = clock.slow; say('ton', ['NOT WITH THAT', 'FOR VEHICLES OVER 1 TON']); } },
    dropped(m, clean) { say('dropped', ['LEGS DOWN', 'STAND BACK. IT OPENS']); if (clean && m > 100) run().on.storm('tow'); }, armed() { stamp(words.armed || 'DEPLOYED'); }, flipped() { say('flipped', ['IT FELL OVER', 'PRESS RESET TO SET IT UPRIGHT']); }, folded() {}, torn() { say('torn', ['IT CAME OFF', 'BACK UP AND HITCH IT AGAIN']); }, righted() { say('righted', ['BACK ON ITS WHEELS', 'NOBODY SAW THAT']); }, lifted() { say('flew', ['THE TRAILER HAS LEFT', 'ITS LEGS WERE UP']); },
    launched() { stamp(words.launched || 'PROBE LAUNCHED'); run().on.storm('probe'); for (let i = 0; i < 3; i++) sound.beep?.(i); }, read(r) { print(r); if (r.pts) run().on.storm('sensors', r.pts, r.ef); if (r.n >= 16 && r.n >= r.of) run().on.storm('all16'); }, found() { run().on.storm('sensor'); sound.beep?.(2); }, missed() { talk.news('missed'); if (!prefs.radio) say('missed', ['IT WENT ANOTHER WAY', 'HITCH UP. TRY AGAIN']); },
  } });
  const anchor = buildAnchor(scene, { T, d, S, storm, fx, gear, mat: world.mat, rig, view, rumble, on: {
    down() { if (!clock.anchored) { clock.anchored = true; say('anchored', ['ANCHORED', 'PRESS IT AGAIN TO LET GO']); } }, moving() { say('moving', ['STOP FIRST', 'THEN ANCHOR']); }, snapped(n) { say('snapped', ['A CHAIN SNAPPED', 'THE OTHERS ARE HOLDING']); }, passed(r) { run().on.storm(r.over ? 'over' : 'anchored', r.pts, r.ef); ui.shout(r.over ? words.overYou?.[0] || 'IT WENT OVER YOU' : words.pastYou?.[0] || 'IT WENT PAST YOU', `EF${r.ef}, ${r.over ? words.overYou?.[1] || 'STILL HERE' : r.near + ' M AWAY'}`, 3); },
  } });

  // ---------------------------------------------------------------- what it says
  const eb = $('efbox'), et = eb.querySelector('.tx');
  const talk = buildStormRadio({ d, S, storm, words, voice });
  const chase = buildChase({ T, d, S, run, ui, words, phone });
  const clean = buildClean({ T, d, S, storm, run, ui, words, sound, stamp: (t) => stamp(t) });
  const pop = () => { eb.classList.remove('pop'); void eb.offsetWidth; eb.classList.add('pop'); };
  function stamp(t) { const e = $('stampbig'); e.textContent = t; e.style.fontSize = t.length > 15 ? `min(68px, ${(150 / t.length).toFixed(1)}vw)` : ''; e.className = ''; void e.offsetWidth; e.className = 'on'; sound.stamp(); clearTimeout(e._t); e._t = setTimeout(() => { e.className = ''; }, 2600); }
  // what it measured, on a bottle cap as big as a plate
  function print(g) { const e = $('printout'); e.innerHTML = `<div class="${game.truck ? 'slip' : 'capread'}"><b>${game.truck ? 'CYCLONE PROBE' : 'CAP CYCLONE PROBE'}</b><p class="n"><u>${g.n}</u><span>OF ${g.of} SENSORS<br>MADE IT IN</span></p><p><span>HIGHEST</span><u>${g.high} M</u></p><p><span>STRENGTH</span><u>${g.n ? 'EF' + g.ef : '—'}</u></p><p><span>TOP WIND</span><u>${g.n ? g.mph + ' MPH' : '—'}</u></p><p class="tot"><u>${g.pts.toLocaleString('en-US')}</u><span>POINTS</span></p></div>`; e.className = 'on'; sound.flip?.(); clearTimeout(e._t); e._t = setTimeout(() => { e.className = ''; }, 8500); }
  // the little board: how strong it is, how far off, and where the probe is
  function box() {
    const on = S.stage === 'down' || (S.stage === 'build' && clock.warn) || S.stage === 'rope'; let h = ''; if (on) { const p = probe.s, far = Math.round(Math.hypot(p.x - d.x, p.z - d.z)); h = S.stage === 'build' ? `<b class="w">TORNADO WARNING</b><span>${words.signs?.[S.phase] || words.building || 'IT IS THINKING ABOUT IT'}</span>` : S.stage === 'rope' ? `<b class="w">${S.next ? words.signs?.another || 'THERE IS ANOTHER ONE' : words.roping || 'IT IS LEAVING'}</b>` : `<b data-ef="${S.ef}">EF${Math.max(0, S.ef)}</b><span>${storm.mph()} MPH</span>${chase.text()}${clean.html()}`; const st = clean.live ? '' : p.st; const touch = document.documentElement.classList.contains('touch'), over = probe.b.over; if (over && ['wait', 'ride', 'down'].includes(st)) h += '<i>TRAILER IS OVER<br>PRESS RESET</i>'; else if (st === 'wait') h += `<i>PROBE: ${far} M<br>${!d.big || d.tank ? 'NEEDS THE MONSTER TRUCK' : probe.s.can ? 'HITCH IT' : far < 14 ? 'BACK UP TO IT, SLOWLY' : p.where}</i>`; else if (st === 'ride') h += `<i>GET AHEAD OF IT, STOP,<br>${touch ? 'UNHITCH' : `UNHITCH WITH ${hands.by === 'pad' ? nameOf('use') : 'J'}`}</i>`; else if (st === 'down') h += `<i>${p.armed ? 'PROBE ARMED' : 'PROBE OPENING'}: ${far} M</i>`; else if (st === 'up' && !p.read) h += `<i>SENSORS UP THERE: ${p.now || 0}<br>HIGHEST: ${Math.round(p.high)} M</i>`; }
    const hunt = on; if (hunt !== clock.hunt) { clock.hunt = hunt; eb.classList.toggle('hunt', hunt); } if (hunt) chase.draw(probe.dots()); if (h !== was) { was = h; if (h) et.innerHTML = h; eb.classList.toggle('on', !!h); document.body.classList.toggle('storming', !!h); }
  }
  // every shader it needs, asked for as soon as it is coming: the first drop of rain is ten seconds off
  function warm() { if (clock.warmed) return; clock.warmed = true; const r = look.root.visible, t = look.twist.visible, h = look.hail.visible; look.root.visible = look.twist.visible = look.hail.visible = true; look.twist.traverse((o) => { o.userData.v = o.visible; o.visible = true; }); renderer.compileAsync(look.root, view.cam, scene).catch(() => {}); look.root.visible = r; look.twist.traverse((o) => { o.visible = o.userData.v; }); look.twist.visible = t; look.hail.visible = h; }

  // ---------------------------------------------------------------- where the animals go
  let hidden = false; function take_cover(dt) { hidden = true; clock.wild -= dt; if (clock.wild > 0) return; clock.wild = 0.7; life.shelter(S); pets.shelter(true); beavers.shelter(true); }
  function let_out() { if (!hidden) return; hidden = false; life.shelter(null); pets.shelter(false); beavers.shelter(false); }

  // ---------------------------------------------------------------- the hail: windshields, roofs, leaves
  function pelt(dt) {
    const h = M.hail; if (h < 0.15) return; clock.hail += dt * h * (phone ? 3 : 6); clock.leaves += dt * h * 5; const near = (o, r) => Math.abs(o.x - d.x) < r && Math.abs(o.z - d.z) < r;
    while (clock.hail >= 1) { clock.hail--; const l = junk.list.filter((c) => c.z > -9000 && !c.drive && !c.gone && near(c, 75)); if (!l.length) break; const c = any(l); if (junk.hail(c)) { const q = Math.hypot(c.x - d.x, c.z - d.z); fx.glass?.(c.x + c.s * 1.2, c.y + 1.1, c.z + c.c * 1.2, 0, 0, 4); if (q < 45) sound.sfx.play(GLASS, { volume: 0.5 * (1 - q / 60), position: { x: c.x, y: c.y + 1, z: c.z }, cooldown: 0.25 }); } }
    while (clock.leaves >= 1) { clock.leaves--; const l = timber.trees, t = l[(Math.random() * l.length) | 0]; if (t && !t.down && near(t, 40)) fx.leaves(t.x, W.heightAt(t.x, t.z) + 3 * t.s, t.z, look.wind.x * 3, look.wind.z * 3, 4); }
  }

  // ---------------------------------------------------------------- before the driving: what the wind does to whoever is out in it. true = it has you
  function before(dt, live, inp, others) {
    storm.update(dt, live); weather.step(dt, S, storm.on); tell(dt, live); buttons(live); if (!storm.on) { rock(dt, others); return false; } for (const o of others) if (o !== d) storm.shove(o, dt); if (!live) { if (S.hold) { S.hold = null; view.c.show = null; } return false; }
    if (anchor.s.on || api.crane?.up()) return false; if (storm.lifts(d) && !view.c.show && !view.c.fixed) storm.grab(); if (S.hold) { Object.assign(inp, { steer: 0, gas: 0, brake: 0, turbo: false, hand: false }); return storm.ride(dt, landed); } storm.shove(d, dt); return false;
  }
  // a thunderstorm's gusts: they only rock the truck on its springs, as far as they come from the side. (Once there is a tornado its own wind does all of that)
  function rock(dt, others) { if (SK.gust < 0.15) return; const t = SK.t; for (const o of others) { if (!o.big || o.tank || o.air) continue; const sn = Math.sin(o.yaw), cs = Math.cos(o.yaw), side = SK.x * cs - SK.z * sn, on = SK.x * sn + SK.z * cs, k = SK.gust * SK.puff; if (api.roofed?.(o.x, o.z)) continue; o.rv += side * k * (3 + 2.5 * Math.sin(t * 4.3) + 1.2 * Math.sin(t * 9.1)) * dt; o.pv -= on * k * (2.4 + 2.2 * Math.sin(t * 3.7)) * dt; } }
  // which weather comes next (forecast.js), and who says what about it
  const fore = createForecast({ cfg: () => weather.C.auto, every: () => T.storm.every, storms: () => T.storm.on, set: weather.set, begin: () => storm.begin({ at: T.storm.times.building * 0.3 }), hint(what, where, right) { const H = weather.C.hints, l = H[where]?.[what], t = any(l); if (!t) return; clock.hints = [...(clock.hints || []).slice(-30), [what, where, right, t]]; if (where === 'radio' && prefs.radio) talk.tell(t); else if (H.beeper[what]) api.page?.(any(H.beeper[what])); } }); let fresh = true;
  const torn = () => houses.list.some((o) => o.hurt || o.torn);
  function tell(dt, live) { if (!game.truck) { fresh = true; return; } if (fresh) { fresh = false; fore.reset(); } fore.update(dt * SK.fast, { live: live && !api.hold?.(), moving: d.speed > 0.6, on: storm.on, stage: S.stage, kind: SK.kind, frozen: SK.frozen, wrecked: torn }); }
  // HITCH and ANCHOR: there when they would do something. (Without a storm the anchors wait a moment, so that every red light is not a button)
  function buttons(live) {
    clock.still = d.big && !d.tank && d.speed < 1.4 && live ? (clock.still || 0) + 1 : 0; const h = live && !S.hold && !clean.live && (probe.s.can || probe.carrying) ? (probe.carrying ? 'UNHITCH' : 'HITCH') : '', cr = api.crane ? api.crane.label() : null, a = !live || S.hold || view.c.show || d.tank || !d.big ? '' : cr !== null && !anchor.s.on ? cr : anchor.s.on ? 'LET GO' : anchor.s.can && clock.still > (storm.on ? 20 : 90) ? 'ANCHOR' : '';
    for (const [id, t, q] of [['bHitch', h, 'h'], ['bAnchor', a, 'a']]) if (clock[q] !== t) { clock[q] = t; const e = $(id); e.hidden = !t; if (t) e.firstChild.data = t; }
  }
  function landed(p) { put(p); view.back(); sound.land(9, d.surf); sound.crash('car', 0.8); fx.burst(d.x, d.y, d.z, W.surfAt(d.x, d.z), 12); kick(8); rumble(1, 420); ui.shout(...any(words.landed, ['RETURNED TO SENDER', 'ON ITS WHEELS, TOO'])); run().on.storm('landed'); }
  function camera(dt) { const q = view.c.show; if (!S.hold || !q) return; flight.t += dt; const o = S.hold.out, broad = clamp((S.girth(d.y - S.y) - 7) / 9), k = 1 - Math.exp(-dt * (2.6 + (o ? 0 : 6.5 * broad * clamp(flight.t / 1.2)))), pa = Math.atan2(d.x - S.x, d.z - S.z);
    // (nobody can see through a wide one: there it goes round with you, a little behind, on the outside)
    if (!o && broad > 0) { const q1 = pa - flight.a - flight.t * 0.12, df = Math.atan2(Math.sin(q1), Math.cos(q1)), lim = 3.2 - 3.05 * broad; if (Math.abs(df) > lim) flight.a += df - Math.sign(df) * lim; }
    const a = flight.a + flight.t * 0.12, l0 = Math.max(S.R * 0.4 + 24, S.girth(20) + 34), l = l0 + (Math.hypot(d.x - S.x, d.z - S.z) + 14 - l0) * broad, x = o ? d.x + Math.sin(a) * 13 : S.x + Math.sin(a) * l, z = o ? d.z + Math.cos(a) * 13 : S.z + Math.cos(a) * l, y = Math.max(W.heightAt(x, z) + 1.6, o ? d.y * 0.6 + 4 : S.y + 5 + (d.y - S.y) * 0.45); q.eye.x += (x - q.eye.x) * k; q.eye.y += (y - q.eye.y) * k; q.eye.z += (z - q.eye.z) * k; q.eye.y = Math.max(q.eye.y, W.heightAt(q.eye.x, q.eye.z) + 1.2); q.at.x += (d.x - q.at.x) * Math.min(1, k * 4); q.at.y += (d.y + 0.8 - q.at.y) * Math.min(1, k * 4); q.at.z += (d.z - q.at.z) * Math.min(1, k * 4); }

  // ---------------------------------------------------------------- after it: everything that shows
  function after(dt, area, live) {
    if (M.stage === 'thunder' && !voice.wanted) { voice.begin(); warm(); } look.update(M, storm, d, view.cam, dt, area, api.filming?.()); voice.update(M, d, dt, area); api.bolts?.update(dt, live && !api.quiet?.(), [d], area !== 'tunnel' && (area !== 'stadium' || game.truck)); probe.update(dt, live, view.cam); anchor.update(dt, live); const g = world.gust, w = look.wind; clock.slow += dt; const own = !storm.on && SK.blow > 0.001, k1 = storm.on ? w.k : SK.blow * 0.6 + SK.gust * 0.28; g.set(own ? SK.x : w.x, own ? SK.z : w.z, k1, clock.slow); flag.gust.set(own ? SK.x : w.x, own ? SK.z : w.z, k1); houses.wind = storm.alive ? storm.blowing : null;
    if (game.truck && SK.kind !== clock.kind) { clock.kind = SK.kind; if ((SK.kind === 'clearing' || SK.kind === 'after') && !storm.on && Math.random() < T.sky.rainbow) sky.s.wait = 11 / SK.fast; }          // (it has cleared up without any tornado: a rainbow, now and then)
    if (!storm.on) { if (was) box(); if (SK.hail > 0.3) take_cover(dt); else if (SK.hail < 0.05) let_out(); if (SK.hail > 0) pelt(dt); if (game.truck) talk.idle(dt); clean.update(dt, live); return; } const t = S.t;
    if (S.stage === 'build' && !clock.warn && t > S.build * 0.17) { clock.warn = true; ui.shout(...any(words.warning, ['TORNADO WARNING', 'THIS IS NOT A PROMOTION']), 4); talk.warn(); probe.begin(); run().on.storm('begin', S.peak); pop(); }
    if (S.stage === 'clear') { clock.gap += dt; if (clock.gap > 6) let_out(); } else if (S.dark > 0.55) take_cover(dt);
    pelt(dt); chase.update(dt, live); clean.update(dt, live); talk.update(dt); clock.box -= dt; if (clock.box <= 0) { clock.box = 0.15; box(); if (map.on) map.draw(); }
    if (S.stage === 'down' && S.near < S.R * 1.5 + 70 && live) { const k = clamp(1 - (S.near - S.R * 0.5) / (S.R + 70)) ** 1.6 * clamp(0.25 + S.force / 5) * (T.storm.showcase ? 0.8 + 0.17 * S.force : 1); view.c.shake = Math.max(view.c.shake || 0, k * 0.48 * T.cam.shake * T.storm.look.shake); }
  }

  // ---------------------------------------------------------------- the picture from inside it, in the corner
  const cam = { el: $('probecam'), rt: null, scene: new THREE.Scene(), flat: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), n: 0, on: false };
  function film() {
    const on = probe.filming; if (on !== cam.on) { cam.on = on; cam.el.classList.toggle('on', on); cam.n = 0; } if (!on) return; if (!cam.rt) { cam.rt = new THREE.WebGLRenderTarget(phone ? 240 : 400, phone ? 180 : 300, { type: THREE.HalfFloatType }); cam.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: cam.rt.texture, color: '#dde2dd', depthTest: false }))); }
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; if (cam.n++ % 2 === 0) { const e = probe.lens(); probe.extras.visible = true; look.put(S, e, true); renderer.setRenderTarget(cam.rt); renderer.setClearColor(scene.fog.color, 1); renderer.clear(); renderer.render(scene, e); renderer.setRenderTarget(null); look.put(S, view.cam); probe.extras.visible = false; }
    const r = cam.el.getBoundingClientRect(), q = 5, w = r.width - q * 2, h = r.height - q * 2; renderer.autoClear = false; renderer.setScissorTest(true); renderer.setViewport(r.left + q, innerHeight - r.bottom + q, w, h); renderer.setScissor(r.left + q, innerHeight - r.bottom + q, w, h); renderer.render(cam.scene, cam.flat); renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.autoClear = true; renderer.shadowMap.autoUpdate = auto;
  }

  // ---------------------------------------------------------------- its path on a map (the panel's STORM folder): where it has been, and where it means to go
  const map = { on: false, base: null, of: null, k: 0.5, el: null,
    toggle() { map.on = !map.on; if (!map.el) { map.el = document.createElement('canvas'); map.el.id = 'stormmap'; document.body.append(map.el); } map.el.style.display = map.on ? 'block' : 'none'; if (map.on) map.draw(); return map.on; },
    paint(R) { const s = 3, w = Math.round((R.x1 - R.x0) / s), h = Math.round((R.z1 - R.z0) / s), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), I = x.createImageData(w, h), C = [[126, 146, 78], [173, 131, 86], [112, 80, 52], [196, 190, 178], [92, 90, 88], [120, 150, 158], [165, 124, 80], [130, 116, 62], [98, 140, 156], [176, 164, 140], [150, 140, 124], [128, 98, 62]]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = C[W.surfAt(R.x0 + i * s, R.z0 + j * s)] || C[0], o = (j * w + i) * 4; I.data.set([q[0], q[1], q[2], 255], o); } x.putImageData(I, 0, 0); x.fillStyle = '#8c3b2c'; for (const o of houses.list) x.fillRect((o.x0 - R.x0) / s, (o.z0 - R.z0) / s, Math.max(1, (o.x1 - o.x0) / s), Math.max(1, (o.z1 - o.z0) / s)); map.base = c; map.of = R; },
    draw() { const R = storm.on ? S.region : W.inGrounds(d.x, d.z) ? storm.place.grounds : storm.place.home; if (map.of !== R) map.paint(R); const k = 2, c = map.el; c.width = map.base.width * k; c.height = map.base.height * k; const x = c.getContext('2d'), at = ([a, b]) => [(a - R.x0) / 3 * k, (b - R.z0) / 3 * k]; x.imageSmoothingEnabled = false; x.drawImage(map.base, 0, 0, c.width, c.height); const line = (l, col, w, dash = []) => { if (l.length < 2) return; x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(...at(p)) : x.moveTo(...at(p)))); x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash); x.lineJoin = 'round'; x.stroke(); x.setLineDash([]); };
      if (storm.on || S.trail.length) { line(S.trail, 'rgba(40,26,14,.55)', S.r / 3 * k * 1.6); line(S.trail, '#ffc81e', 2.5); } if (S.stage === 'build' || S.stage === 'down') { line(storm.forecast(), '#fff', 2, [6, 5]); const [a, b] = at([S.x, S.z]); x.beginPath(); x.arc(a, b, S.r / 3 * k, 0, 6.3); x.fillStyle = 'rgba(184,28,28,.45)'; x.fill(); x.strokeStyle = '#17130c'; x.lineWidth = 2; x.stroke(); }
      const p = probe.s; if (['wait', 'ride', 'down'].includes(p.st)) { const [a, b] = at([p.x, p.z]); x.fillStyle = '#ff7a1a'; x.strokeStyle = '#17130c'; x.fillRect(a - 5, b - 5, 10, 10); x.strokeRect(a - 5, b - 5, 10, 10); } const [a, b] = at([d.x, d.z]); x.save(); x.translate(a, b); x.rotate(Math.PI - d.yaw); x.beginPath(); x.moveTo(0, -10); x.lineTo(7, 8); x.lineTo(-7, 8); x.closePath(); x.fillStyle = '#2f8fff'; x.fill(); x.strokeStyle = '#fff'; x.stroke(); x.restore(); } };

  const L = { ...light, far: world.farMat, renderer };
  const api = { heal: (where, k) => look.track.heal(where, k), healed() { look.track.clear(); S.trail = []; }, storm, S, probe, anchor, gear, chase, clean, talk, look, voice, map, fore, before, after, camera, film, print, bus: voice.crash, tint: (area) => look.tint(M, L, area), untint: () => look.untint(L), hitch: () => probe.hitch(), way: () => (storm.on ? probe.way : null), setScale: look.setScale, get held() { return !!S.hold; },
    reset() { if (S.hold) { S.hold = null; view.c.show = null; } storm.clear(); storm.reset(); probe.reset(); anchor.mend(); look.track.clear(); S.trail = []; S.wet = 0; talk.stop(); $('printout').className = $('stampbig').className = ''; },
    // the panel
    // the air at a place, storm or not: round the funnel, and the straight wind that goes with the weather. (The birds fly in this: birds.js, powerlines.js)
    air(x, z, o) { o.x = o.z = o.up = 0; if (!storm.on) return o; if (S.stage === 'down' || S.stage === 'rope') { storm.blowing(x, z, o); if (o.r > S.R * 3.4) o.x = o.z = o.up = 0; } const dx = S.x - x, dz = S.z - z, l = Math.hypot(dx, dz) || 1, b = S.blast || 0, g = S.gust * 4.6 * (1 + 0.35 * Math.sin(storm.now * 0.9 + x * 0.05) + 0.2 * Math.sin(storm.now * 2.3 + z * 0.07)); o.x += (dx / l * 0.6 + 0.8) * g * (1 - b) + (S.front?.dx || 0) * 15 * b; o.z += (dz / l * 0.6 + 0.25) * g * (1 - b) + (S.front?.dz || 0) * 15 * b; return o; },
    // the whole thing at full strength. Again while it is building: it comes down now. Again once it is down: it lifts
    ef5() { if (S.stage === 'down') return storm.end(); if (S.stage === 'rope') return; if (S.stage === 'build') { if (S.peak < 5) { S.peak = 5; return; } return api.panel.down(); } if (S.stage !== 'calm') storm.reset(); storm.begin({ peak: 5 }); },
    get ef5is() { return S.stage === 'down' || S.stage === 'rope' ? 'SEND IT AWAY' : S.stage === 'build' && S.peak >= 5 ? 'TOUCH DOWN NOW' : 'EF5 TORNADO'; },
    panel: { // straight to one part of it: 0 building, 1 the wall cloud, 2 the clear slot and the gust, 3 the funnel, 4 touchdown, 5 organizing, 6 mature, 7 decay, 8 decay with a second one coming down
      stage(n) { const early = n < 4; if (S.forced >= 0) S.peak = S.forced; if (early || ['rope', 'clear'].includes(S.stage) || !storm.on) { storm.reset(); storm.begin({ peak: S.forced >= 0 ? S.forced : 3 }); } clock.warn = true; const [a, b, c] = S.starts; if (early) { S.t = [a * 0.45, a, b, c][n] + 0.01; S.wet = 0.5; return; } if (S.stage === 'build') { run().on.storm('begin', S.peak); storm.touchdown(); } if (n === 4) S.t = 0; if (n === 5) S.t = S.org * 0.35; if (n === 6) S.t = S.org + (S.life - S.org) * 0.3; if (n === 7) storm.end(); if (n === 8) storm.another(); },
      // the weather folder's: it is over, and this is what is left
      after() { if (S.stage === 'down') storm.end(); S.next = null; if (S.stage === 'rope') { S.t = S.ropes; return; } if (S.stage === 'build') storm.reset(); weather.set('after'); }, lightning() { SK.boom = 7; if (!voice.wanted) { voice.begin(); warm(); } return api.bolts.strike(null, [d]) || api.bolts.far(); },
      // the next part of it, whichever that is
      step() { const l = ['building', 'wall', 'gust', 'funnel', 'organize', 'mature', 'decay'], i = l.indexOf(S.phase), n = i < 0 || !storm.on ? 0 : i === 4 && S.t < S.org * 0.3 ? 5 : [1, 2, 3, 4, 6, 7, 0][i]; api.panel.stage(n); return ['building', 'wall cloud', 'gust', 'funnel', 'touchdown', 'organizing', 'mature', 'decay'][n]; }, get phase() { return S.phase; }, mood: (k) => storm.mood(k),
      ef5: () => api.ef5(), start: () => storm.begin(), down: () => { if (!storm.on) storm.begin(); if (S.stage === 'build') { if (!clock.warn) { clock.warn = true; probe.begin(); run().on.storm('begin', S.peak); } storm.touchdown(); } }, strength: (n) => storm.strength(n), hunt: () => (S.hunt = !S.hunt), probe: () => { if (!storm.on) storm.begin(); clock.warn = true; probe.here(); box(); }, fire: () => { if (!storm.on) { storm.begin(); clock.warn = true; } if (['none', 'over', 'up'].includes(probe.s.st)) probe.here(); if (probe.carrying) probe.loose(true); Object.assign(probe.s, { st: 'down', open: 1, armed: true }); probe.launch(true); },
      // the truck where it stands, its spikes in, and the thing coming straight over it
      overme: () => { if (!d.big || d.tank) return false; if (!anchor.s.on) { d.vx = d.vz = d.speed = 0; anchor.s.can = true; anchor.press(); } if (!storm.on) storm.begin(); if (S.stage === 'build') { clock.warn = true; run().on.storm('begin', S.peak); storm.touchdown(); } if (S.stage !== 'down') return false; const a = d.yaw + 0.5, m = 70; S.x = d.x + Math.sin(a) * m; S.z = d.z + Math.cos(a) * m; S.y = W.heightAt(S.x, S.z); S.head = a + Math.PI; S.way = [[d.x, d.z], [d.x - Math.sin(a) * 120, d.z - Math.cos(a) * 120]]; S.mood = null; S.trail = [[S.x, S.z]]; S.near = m; S.t = Math.max(S.t, S.org + (S.life - S.org) * 0.3); return true; }, snap: () => anchor.snap(),
      // on the ground, this far in front of you, and going across in front rather than over you
      here(m = 100) { if (!storm.on) storm.begin(); if (S.stage === 'build') { clock.warn = true; run().on.storm('begin', S.peak); storm.touchdown(); } if (S.stage !== 'down') return; const R = S.region; S.x = Math.max(R.x0 + 10, Math.min(R.x1 - 10, d.x + Math.sin(d.yaw) * m)); S.z = Math.max(R.z0 + 10, Math.min(R.z1 - 10, d.z + Math.cos(d.yaw) * m)); S.y = W.heightAt(S.x, S.z); S.head = d.yaw + 0.9; S.way = [[S.x + Math.sin(S.head) * 160, S.z + Math.cos(S.head) * 160]]; S.near = Math.hypot(S.x - d.x, S.z - d.z); S.trail = [[S.x, S.z]]; if (S.t < S.org + (S.life - S.org) * 0.3) S.t = S.org + (S.life - S.org) * 0.3; }, map: () => map.toggle(), end: () => { if (S.stage === 'down') storm.end(); else if (S.stage === 'build') storm.reset(); } } };
  return api;
}
