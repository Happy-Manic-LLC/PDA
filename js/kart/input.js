// Go-kart test: keyboard (arrows or WASD, Space = handbrake), a game controller, and thumbs: the left thumb steers from
// wherever it lands, the right side has gas, brake and handbrake. (In the tank the left thumb does all the driving, and the right side
// aims: drag anywhere on it, or on the FIRE and GUN buttons while you hold them. With a mouse the gun follows the pointer.) Whatever is pushing hardest wins.
import { buildLook } from './look.js';
import { prefs } from './prefs.js';
import { game } from './store.js';
import { hands, pads, set as padSet } from './pads.js';
export function buildInput({ onCamera, onReset, onPanel, onMute, onMap, onEngine, onSoda, onSkip, onSwap, onRear, onShow, onHitch, onAnchor, onGear, onClean, onToss, onFirst, onRebuild, onMenu, onHow, pad: PAD = {}, film = null, radio = false }) {
  const inp = { steer: 0, gas: 0, brake: 0, hand: false, turbo: false, horn: false, look: false, view: null, tank: false, fire: false, mg: false, aim: {}, pad: false, touch: false, script: null, crane: false, by: 'keys', fine: false, tip: 0, rig: { turn: 0, out: 0, up: 0, spin: 0 } };          // (crane: one is standing, and these are its controls now: rig. by: keys, pad or touch, whichever was used last)
  const look2 = buildLook({ canvas: document.getElementById('view'), tank: () => inp.tank, busy: () => !!film?.on, prefs });
  let kSteer = 0; hands.on((by) => { inp.by = by; if (by === 'pad') { inp.touch = false; document.documentElement.classList.remove('touch'); } });          // (fine: the gas comes from something that can be half way in. tip: how far over the stick wants it, in the air)
  // a key is all or nothing, a steering wheel is not: a tap turns it a little, holding it winds it on, letting go snaps it back
  const wind = (to, dt) => { if (!to || to * kSteer < 0) kSteer = Math.abs(kSteer) < 0.05 || to ? 0 : kSteer * Math.exp(-16 * dt); if (to) kSteer = to * Math.min(1, Math.max(0.38, Math.abs(kSteer) + dt * 2.6)); return kSteer; };
  const keys = new Set(), first = () => { onFirst?.(); };
  const USED = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'];
  addEventListener('keydown', (e) => {
    if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) onPanel(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '') && e.target.type !== 'range' && !USED.includes(e.code)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (USED.includes(e.code)) e.preventDefault();
    document.documentElement.classList.remove('touch'); inp.touch = false; inp.by = 'keys'; hands.set('keys');           // a keyboard is in use: put the thumb controls away (a touch brings them back)
    first(); keys.add(e.code); if (e.repeat) return;
    // (the camcorder is out: P or ENTER takes the picture, held down it films; Z zooms)
    if (film?.on && (e.code === 'KeyP' || e.code === 'Enter')) { film.down(); return; } if (film?.on && e.code === 'KeyZ') { film.zoom(); return; }
    // (while the crane stands E lowers the ball, and H shows how it all works. ? does that any time there is something to show)
    if (e.code === 'Slash' || (inp.crane && e.code === 'KeyH')) { if (onHow?.() || inp.crane) return; } if (inp.crane && /^Key[EQWASDZX]$/.test(e.code)) return;
    if (e.code === 'KeyC') onCamera(); else if (e.code === 'KeyR') onRebuild?.(); else if (e.code === 'KeyM') onMap?.(); else if (e.code === 'Escape') onMenu?.('Escape'); else if (/^(Digit[0-9]|Minus)$/.test(e.code)) onMenu?.(e.code); else if (e.code === 'KeyU') onMute(); else if (e.code === 'KeyT') onReset(); else if (e.code === 'KeyE') onEngine(); else if (e.code === 'KeyX') onSoda(); else if (e.code === 'KeyN') onSkip(); else if (e.code === 'KeyV') onSwap(); else if (e.code === 'KeyF') { if (!inp.tank) onRear(); } else if (e.code === 'KeyI') onShow(); else if (e.code === 'KeyJ') onHitch?.(); else if (e.code === 'KeyK') onAnchor?.(); else if (e.code === 'KeyL' || e.code === 'KeyB' || e.code === 'KeyO') onMenu?.(e.code); else if (e.code === 'KeyY') onClean?.(); else if (e.code === 'KeyG') { if (!inp.tank) onMenu?.('KeyG'); } else if (e.code === 'KeyZ') onToss?.(true);
  });
  addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'KeyP' || e.code === 'Enter') film?.up(); if (e.code === 'KeyZ') onToss?.(false); }); addEventListener('blur', () => { if (keys.has('KeyZ')) onToss?.(null); keys.clear(); });
  addEventListener('pointerdown', first); addEventListener('pointerdown', (e) => { if (hands.by === 'pad' && e.pointerType === 'mouse') hands.set('keys'); }, true);
  // the mouse: where it points on the picture, left button = cannon, right button = machine gun
  const mouse = { on: false, moved: false, x: 0, y: 0, l: false, r: false }, sight = document.getElementById('view'), drag = { dx: 0, dy: 0, fire: false, mg: false };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = 1 - e.clientY / innerHeight * 2; mouse.on = mouse.moved = true; });
  sight.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; if (e.button === 0) mouse.l = true; if (e.button === 2) mouse.r = true; }); sight.addEventListener('mousedown', (e) => { if (inp.tank && e.button === 2) mouse.r = true; });
  addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') mouse.l = mouse.r = false; }); addEventListener('mouseup', (e) => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; }); addEventListener('blur', () => { mouse.l = mouse.r = false; }); sight.addEventListener('contextmenu', (e) => { e.preventDefault(); });

  // ---------------------------------------------------------------- thumbs
  const el = document.getElementById('touch'), zone = document.getElementById('steerZone'), base = document.getElementById('stick'), knob = document.getElementById('knob');
  const pedals = [...el.querySelectorAll('[data-pedal]')], down = new Map();       // pointer id → the pedals it holds
  const showTouch = () => { inp.by = 'touch'; if (!inp.touch) { inp.touch = true; document.documentElement.classList.add('touch'); } hands.set('touch'); };
  if (matchMedia('(hover: none) and (pointer: coarse)').matches || /[?&]phone/.test(location.search)) showTouch();
  addEventListener('touchstart', showTouch, { passive: true });
  let sid = null, sx = 0, sy = 0, tSteer = 0, tGo = 0;
  const REACH = 62;
  zone.addEventListener('pointerdown', (e) => { if (sid !== null) { if (!film?.on && e.pointerId !== sid) look2.finger(e, zone); return; } sid = e.pointerId; sx = e.clientX; sy = e.clientY; tSteer = tGo = 0; zone.setPointerCapture(sid); base.style.left = `${e.clientX}px`; base.style.top = `${e.clientY}px`; base.classList.add('on'); knob.style.transform = ''; });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId !== sid) return; let dx = e.clientX - sx; if (Math.abs(dx) > REACH + 22) { sx = e.clientX - Math.sign(dx) * (REACH + 22); dx = e.clientX - sx; base.style.left = `${sx}px`; } const v = Math.max(-1, Math.min(1, dx / REACH)); tSteer = Math.sign(v) * Math.max(0, (Math.abs(v) - 0.06) / 0.94) ** 1.25;
    // (the tank's is a stick: up goes, down stops and backs up)
    let u = 0; if (inp.tank) { let dy = sy - e.clientY; if (Math.abs(dy) > REACH + 22) { sy = e.clientY + Math.sign(dy) * (REACH + 22); dy = sy - e.clientY; base.style.top = `${sy}px`; } u = Math.max(-1, Math.min(1, dy / REACH)); tGo = Math.sign(u) * Math.max(0, (Math.abs(u) - 0.16) / 0.84); }
    knob.style.transform = `translate(${v * REACH}px, ${-u * REACH}px) rotate(${v * 40}deg)`; });
  const endSteer = (e) => { if (e.pointerId !== sid) return; sid = null; tSteer = tGo = 0; base.classList.remove('on'); base.style.left = base.style.top = ''; knob.style.transform = ''; };
  zone.addEventListener('pointerup', endSteer); zone.addEventListener('pointercancel', endSteer);
  // a thumb can slide from pedal to pedal; sliding from the gas onto the handbrake keeps the gas on (that is a drift)
  const over = (e) => pedals.find((p) => { const r = p.getBoundingClientRect(); return e.clientX > r.left - 8 && e.clientX < r.right + 8 && e.clientY > r.top - 8 && e.clientY < r.bottom + 8; })?.dataset.pedal;
  const light = () => { const on = new Set([...down.values()].flatMap((s) => [...s])); pedals.forEach((p) => p.classList.toggle('on', on.has(p.dataset.pedal))); };
  const box = document.getElementById('pedals'), low = (e, s) => { const r = pedals.find((p) => p.dataset.pedal === 'gas').getBoundingClientRect(); s.low = e.clientY > r.top + r.height * 0.52; };
  box.addEventListener('pointerdown', (e) => { const p = over(e); if (!p) return; box.setPointerCapture(e.pointerId); const s = new Set([p]); down.set(e.pointerId, s); low(e, s); light(); });
  box.addEventListener('pointermove', (e) => { const s = down.get(e.pointerId); if (!s) return; const p = over(e); if (p === 'gas') low(e, s); if (!p || s.has(p) && s.size === 1) return; const gas = s.has('gas') && p === 'hand'; s.clear(); s.add(p); if (gas) s.add('gas'); light(); });
  for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, (e) => { down.delete(e.pointerId); light(); });
  // the right thumb in the tank: how far it has been dragged since the last frame
  for (const [id, what] of [['aimZone', null], ['bFire', 'fire'], ['bGun', 'mg']]) {
    const z = document.getElementById(id), at = new Map(); if (!z) continue; z.addEventListener('pointerdown', (e) => { e.preventDefault(); z.setPointerCapture(e.pointerId); at.set(e.pointerId, [e.clientX, e.clientY]); if (what) { drag[what] = true; z.classList.add('on'); } });
    z.addEventListener('pointermove', (e) => { const p = at.get(e.pointerId); if (!p) return; drag.dx += e.clientX - p[0]; drag.dy += e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; }); for (const n of ['pointerup', 'pointercancel']) z.addEventListener(n, (e) => { at.delete(e.pointerId); if (what && !at.size) { drag[what] = false; z.classList.remove('on'); } });
  }
  // the crane's six: each finger holds one, and may slide on to the next. Left thumb turns, the right one does the rest
  const six = [...document.querySelectorAll('#rig [data-rig]')], grip = new Map(), lamp = () => { const on = new Set(grip.values()); for (const b of six) b.classList.toggle('on', on.has(b.dataset.rig)); }, onto = (e) => six.find((b) => { const r = b.getBoundingClientRect(); return r.width && e.clientX > r.left - 7 && e.clientX < r.right + 7 && e.clientY > r.top - 7 && e.clientY < r.bottom + 7; })?.dataset.rig;
  for (const b of six) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); first(); b.setPointerCapture(e.pointerId); grip.set(e.pointerId, b.dataset.rig); lamp(); }); b.addEventListener('pointermove', (e) => { if (!grip.has(e.pointerId)) return; const p = onto(e); if (p && p !== grip.get(e.pointerId)) { grip.set(e.pointerId, p); lamp(); } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, (e) => { if (grip.delete(e.pointerId)) lamp(); }); }
  const holds = (p) => { for (const q of grip.values()) if (q === p) return 1; return 0; };
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  const gassed = () => { let g = 0; for (const s of down.values()) if (s.has('gas')) g = Math.max(g, inp.easy && s.low ? 0.7 : 1); return g; };       // (FLIP TOP: the lower part of the pedal is most of the gas, the top of it floors it)
  const held = (p) => { for (const s of down.values()) if (s.has(p)) return true; return false; };

  // ---------------------------------------------------------------- the controller (standard layout)
  // I MUST MONSTER TRUCK! has one of its own, by what each button does (pads.js). Nothing of it reaches the truck while a menu has it
  function padded(dt, o) {
    const P = pads; inp.pad = P.on; if (!P.on || hands.by !== 'pad') { P.steer = 0; return; } if (PAD.busy?.()) { P.steer = 0; return; } const H = PAD.how?.() || { speed: 0, air: false }, aiming = !!PAD.aiming?.(), crane = inp.crane, shot = !!film?.on, tap = (a) => P.tap(a); if (Object.keys(P.hit).length) first();
    const x = P.wheel(dt, H.speed, H.air); if (Math.abs(x) > Math.abs(o.steer)) o.steer = x; const g = P.far('gas'); if (g > o.gas) { o.gas = g; o.fine = true; } o.brake = Math.max(o.brake, P.far('brake')); if (P.is('turbo')) o.turbo = true; if (P.is('hand')) o.hand = true; if (P.is('horn') && !aiming) o.horn = true; if (H.air) o.tip = P.lx;
    if (crane) { if (Math.abs(P.lx) > Math.abs(o.rig.turn)) o.rig.turn = P.lx; if (Math.abs(P.ly) > Math.abs(o.rig.out)) o.rig.out = -P.ly; const q = P.far('gas') - P.far('brake'); if (Math.abs(q) > Math.abs(o.rig.up)) o.rig.up = q; const z = (P.is('view') ? 1 : 0) - (P.is('toss') ? 1 : 0); if (z) o.rig.spin = z; }
    if (shot) { if (tap('use')) film.down(); if (P.off('use')) film.up(); if (tap('gear')) film.zoom(); film.pan?.(P.rx, P.ry, dt); if (tap('view')) PAD.view?.(); }
    else if (aiming) { PAD.aim?.(P.rx, P.ry, dt); if (tap('horn')) { PAD.toss?.(null); P.swallow(); } else if (P.off('toss')) PAD.toss?.(false); }
    else { o.vx = P.rx; o.vy = P.ry; if (P.long('center') > 0.35) o.look = true; if (tap('center')) PAD.center?.(); if (tap('use')) PAD.use?.(); if (tap('gear')) PAD.gear?.(true); if (!crane) { if (tap('toss')) PAD.toss?.(true); if (tap('view')) PAD.view?.(); } }
    if (P.off('gear') && !shot) PAD.gear?.(false); if (tap('gigs')) onMenu?.('KeyG'); if (tap('soda')) onSoda(); if (tap('anchor')) onAnchor?.(); if (tap('menu')) onMenu?.('Escape');
    // two of them do something else when they are held: RESET is not a thing to do by accident
    const r = P.long('radio'); if (r > 0.6 && !inp.skipped) { inp.skipped = true; PAD.next?.(); } if (P.off('radio')) { if (!inp.skipped) PAD.radio?.(); inp.skipped = false; }
    const m = P.long('map'); PAD.ring?.(m > 0.28 && !inp.again ? (m - 0.28) / 0.72 : 0); if (m >= 1 && !inp.again) { inp.again = true; onReset(); } if (P.off('map')) { if (!inp.again && P.wasHeld < 0.5) onMap?.(); inp.again = false; }
  }
  const was = {};
  const dead = (v, d = 0.12) => (Math.abs(v) < d ? 0 : Math.sign(v) * (Math.abs(v) - d) / (1 - d));
  function read(dt = 1 / 60) {
    if (inp.script) { Object.assign(inp, { fine: false, tip: 0, steer: 0, gas: 0, brake: 0, hand: false, turbo: false, horn: false, look: false, view: null, fire: false, mg: false, aim: {}, rig: { turn: 0, out: 0, up: 0, spin: 0 } }, inp.script); if (inp.script.keys) inp.steer = wind(inp.script.steer || 0, dt); return inp; }       // (a scripted run, for testing)
    const k = (...c) => c.some((x) => keys.has(x));
    const rig = { turn: (k('ArrowRight', 'KeyD') || holds('right') ? 1 : 0) - (k('ArrowLeft', 'KeyA') || holds('left') ? 1 : 0), out: (k('ArrowUp', 'KeyW') || holds('out') ? 1 : 0) - (k('ArrowDown', 'KeyS') || holds('in') ? 1 : 0), up: (k('KeyQ') || holds('up') ? 1 : 0) - (k('KeyE') || holds('down') ? 1 : 0), spin: (k('KeyX') || holds('spinR') ? 1 : 0) - (k('KeyZ') || holds('spinL') ? 1 : 0) };
    let steer = wind((k('ArrowRight', 'KeyD') ? 1 : 0) - (k('ArrowLeft', 'KeyA') ? 1 : 0), dt), gas = k('ArrowUp', 'KeyW') ? 1 : 0, brake = k('ArrowDown', 'KeyS') ? 1 : 0, hand = k('Space'), turbo = k('ShiftLeft', 'ShiftRight') || held('turbo'), horn = (k('KeyH') && !inp.crane) || held('horn'), look = (k('KeyQ') && !inp.crane) || held('look');
    if (Math.abs(tSteer) > Math.abs(steer)) steer = tSteer;
    gas = Math.max(gas, gassed()); brake = Math.max(brake, held('brake') ? 1 : 0); hand = hand || held('hand'); const T1 = inp.tank, aim = { mouse: mouse.moved && !inp.touch, on: mouse.on && !inp.touch, x: mouse.x, y: mouse.y, sx: 0, sy: 0, dx: drag.dx, dy: drag.dy }; let fire = T1 && (k('KeyF') || mouse.l || drag.fire), mg = T1 && (k('KeyG') || mouse.r || drag.mg); mouse.moved = false; drag.dx = drag.dy = 0; if (T1) { if (tGo > 0) gas = Math.max(gas, tGo); else brake = Math.max(brake, -tGo); }
    const pad = navigator.getGamepads ? [...navigator.getGamepads()].find((p) => p && p.connected && p.mapping === 'standard') || [...navigator.getGamepads()].find(Boolean) : null;
    inp.pad = !!pad; let vx = 0, vy = 0, fine = false, tip = 0, own = null;
    if (game.truck && !T1) { const o = { steer, gas, brake, hand, turbo, horn, look, rig, vx, vy, fine, tip }; padded(dt, o); ({ steer, gas, brake, hand, turbo, horn, look, vx, vy, fine, tip } = o); own = padSet; }
    else if (pad) {
      const b = (i) => pad.buttons[i]?.value || 0, x = dead(pad.axes[0] || 0) + b(15) - b(14); if (Math.abs(x) > Math.abs(steer)) steer = Math.max(-1, Math.min(1, x));
      gas = Math.max(gas, b(7), b(0) > 0.5 ? 1 : 0); brake = Math.max(brake, b(6)); turbo = turbo || b(T1 ? 10 : 4) > 0.5; if (inp.crane) { const y = -dead(pad.axes[1] || 0), q = b(7) - b(6); if (Math.abs(x) > Math.abs(rig.turn)) rig.turn = Math.max(-1, Math.min(1, x)); if (Math.abs(y) > Math.abs(rig.out)) rig.out = y; if (Math.abs(q) > Math.abs(rig.up)) rig.up = q; const z = (b(5) > 0.5 ? 1 : 0) - (b(4) > 0.5 ? 1 : 0); if (z) rig.spin = z; } hand = hand || b(1) > 0.5; if (T1) { fire = fire || b(5) > 0.5; mg = mg || b(4) > 0.5; aim.sx = dead(pad.axes[2] || 0, 0.14); aim.sy = dead(pad.axes[3] || 0, 0.14); aim.sx *= Math.abs(aim.sx); aim.sy *= Math.abs(aim.sy); } else { look = look || b(5) > 0.5; vx = dead(pad.axes[2] || 0, 0.14); vy = dead(pad.axes[3] || 0, 0.14); } if (b(7) > 0.3 || b(6) > 0.3 || Math.abs(x) > 0.4 || Math.abs(pad.axes[1] || 0) > 0.5) inp.by = 'pad'; if (gas > 0.2 || Math.abs(x) > 0.4) first();
      const edge = (i, fn) => { const on = b(i) > 0.5; if (on && !was[i]) { first(); fn(); } was[i] = on; }; edge(3, onCamera); edge(0, () => onGear?.()); edge(9, onReset); edge(8, onPanel); edge(13, () => { if (!inp.crane) onEngine(); else onHow?.(); }); { const on = b(2) > 0.5; if (on !== !!was[2]) { was[2] = on; if (on) { first(); if (!onToss?.(true)) onSoda(); } else onToss?.(false); } } if (radio) edge(12, onSkip); else horn = horn || b(12) > 0.5; if (!T1) edge(10, onRear); edge(11, onSwap); { const on = !!film?.on && b(5) > 0.5; if (film?.on) { look = k('KeyQ'); fire = false; } if (on !== !!was.shot) { was.shot = on; if (on) film.down(); else film?.up(); } }
    }
    if (turbo && !(fine && gas > 0.05)) gas = 1;                                     // (the turbo is flat out by itself: one thumb is enough. With a trigger half in, the trigger says how high the front goes)
    Object.assign(inp, { rig, fine, tip, steer, gas, brake, hand, turbo, horn, look: look && !inp.crane, view: look2.take(dt, film?.on ? 0 : vx, film?.on ? 0 : vy, own), fire, mg, aim }); return inp;
  }
  return { inp, read, look: look2 };
}
