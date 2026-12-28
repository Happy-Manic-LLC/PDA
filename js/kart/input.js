// Go-kart test: keyboard (arrows or WASD, Space = handbrake), a game controller, and thumbs: the left thumb steers from
// wherever it lands, the right side has gas, brake and handbrake. Whatever is pushing hardest wins.
export function buildInput({ onCamera, onReset, onPanel, onMute, onStand, onEngine, onSoda, onSkip, onSwap, onRear, onShow, onFirst, radio = false }) {
  const inp = { steer: 0, gas: 0, brake: 0, hand: false, turbo: false, horn: false, look: false, pad: false, touch: false, script: null };
  let kSteer = 0;
  // a key is all or nothing, a steering wheel is not: a tap turns it a little, holding it winds it on, letting go snaps it back
  const wind = (to, dt) => { if (!to || to * kSteer < 0) kSteer = Math.abs(kSteer) < 0.05 || to ? 0 : kSteer * Math.exp(-16 * dt); if (to) kSteer = to * Math.min(1, Math.max(0.38, Math.abs(kSteer) + dt * 2.6)); return kSteer; };
  const keys = new Set(), first = () => { onFirst?.(); };
  const USED = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'];
  addEventListener('keydown', (e) => {
    if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) onPanel(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '') && e.target.type !== 'range' && !USED.includes(e.code)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (USED.includes(e.code)) e.preventDefault();
    document.documentElement.classList.remove('touch'); inp.touch = false;           // a keyboard is in use: put the thumb controls away (a touch brings them back)
    first(); keys.add(e.code); if (e.repeat) return;
    if (e.code === 'KeyC') onCamera(); else if (e.code === 'KeyR') onReset(); else if (e.code === 'KeyM') onMute(); else if (e.code === 'KeyT') onStand(); else if (e.code === 'KeyE') onEngine(); else if (e.code === 'KeyX') onSoda(); else if (e.code === 'KeyN') onSkip(); else if (e.code === 'KeyV') onSwap(); else if (e.code === 'KeyF') onRear(); else if (e.code === 'KeyK') onShow();
  });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  addEventListener('pointerdown', first);

  // ---------------------------------------------------------------- thumbs
  const el = document.getElementById('touch'), zone = document.getElementById('steerZone'), base = document.getElementById('stick'), knob = document.getElementById('knob');
  const pedals = [...el.querySelectorAll('[data-pedal]')], down = new Map();       // pointer id → the pedals it holds
  const showTouch = () => { if (!inp.touch) { inp.touch = true; document.documentElement.classList.add('touch'); } };
  if (matchMedia('(hover: none) and (pointer: coarse)').matches || /[?&]phone/.test(location.search)) showTouch();
  addEventListener('touchstart', showTouch, { passive: true });
  let sid = null, sx = 0, tSteer = 0;
  const REACH = 62;
  zone.addEventListener('pointerdown', (e) => { if (sid !== null) return; sid = e.pointerId; sx = e.clientX; tSteer = 0; zone.setPointerCapture(sid); base.style.left = `${e.clientX}px`; base.style.top = `${e.clientY}px`; base.classList.add('on'); knob.style.transform = ''; });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId !== sid) return; let dx = e.clientX - sx; if (Math.abs(dx) > REACH + 22) { sx = e.clientX - Math.sign(dx) * (REACH + 22); dx = e.clientX - sx; base.style.left = `${sx}px`; } const v = Math.max(-1, Math.min(1, dx / REACH)); tSteer = Math.sign(v) * Math.max(0, (Math.abs(v) - 0.06) / 0.94) ** 1.25; knob.style.transform = `translateX(${v * REACH}px) rotate(${v * 40}deg)`; });
  const endSteer = (e) => { if (e.pointerId !== sid) return; sid = null; tSteer = 0; base.classList.remove('on'); base.style.left = base.style.top = ''; knob.style.transform = ''; };
  zone.addEventListener('pointerup', endSteer); zone.addEventListener('pointercancel', endSteer);
  // a thumb can slide from pedal to pedal; sliding from the gas onto the handbrake keeps the gas on (that is a drift)
  const over = (e) => pedals.find((p) => { const r = p.getBoundingClientRect(); return e.clientX > r.left - 8 && e.clientX < r.right + 8 && e.clientY > r.top - 8 && e.clientY < r.bottom + 8; })?.dataset.pedal;
  const light = () => { const on = new Set([...down.values()].flatMap((s) => [...s])); pedals.forEach((p) => p.classList.toggle('on', on.has(p.dataset.pedal))); };
  const box = document.getElementById('pedals');
  box.addEventListener('pointerdown', (e) => { const p = over(e); if (!p) return; box.setPointerCapture(e.pointerId); down.set(e.pointerId, new Set([p])); light(); });
  box.addEventListener('pointermove', (e) => { const s = down.get(e.pointerId); if (!s) return; const p = over(e); if (!p || s.has(p) && s.size === 1) return; const gas = s.has('gas') && p === 'hand'; s.clear(); s.add(p); if (gas) s.add('gas'); light(); });
  for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, (e) => { down.delete(e.pointerId); light(); });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  const held = (p) => { for (const s of down.values()) if (s.has(p)) return true; return false; };

  // ---------------------------------------------------------------- the controller (standard layout)
  const was = {};
  const dead = (v, d = 0.12) => (Math.abs(v) < d ? 0 : Math.sign(v) * (Math.abs(v) - d) / (1 - d));
  function read(dt = 1 / 60) {
    if (inp.script) { Object.assign(inp, { steer: 0, gas: 0, brake: 0, hand: false, turbo: false, horn: false, look: false }, inp.script); if (inp.script.keys) inp.steer = wind(inp.script.steer || 0, dt); return inp; }       // (a scripted run, for testing)
    const k = (...c) => c.some((x) => keys.has(x));
    let steer = wind((k('ArrowRight', 'KeyD') ? 1 : 0) - (k('ArrowLeft', 'KeyA') ? 1 : 0), dt), gas = k('ArrowUp', 'KeyW') ? 1 : 0, brake = k('ArrowDown', 'KeyS') ? 1 : 0, hand = k('Space'), turbo = k('ShiftLeft', 'ShiftRight') || held('turbo'), horn = k('KeyH') || held('horn'), look = k('KeyQ') || held('look');
    if (Math.abs(tSteer) > Math.abs(steer)) steer = tSteer;
    gas = Math.max(gas, held('gas') ? 1 : 0); brake = Math.max(brake, held('brake') ? 1 : 0); hand = hand || held('hand');
    const pad = navigator.getGamepads ? [...navigator.getGamepads()].find((p) => p && p.connected && p.mapping === 'standard') || [...navigator.getGamepads()].find(Boolean) : null;
    inp.pad = !!pad;
    if (pad) {
      const b = (i) => pad.buttons[i]?.value || 0, x = dead(pad.axes[0] || 0) + b(15) - b(14); if (Math.abs(x) > Math.abs(steer)) steer = Math.max(-1, Math.min(1, x));
      gas = Math.max(gas, b(7), b(0) > 0.5 ? 1 : 0); brake = Math.max(brake, b(6)); turbo = turbo || b(4) > 0.5; hand = hand || b(1) > 0.5; look = look || b(5) > 0.5 || (pad.axes[3] || 0) > 0.7; if (gas > 0.2 || Math.abs(x) > 0.4) first();
      const edge = (i, fn) => { const on = b(i) > 0.5; if (on && !was[i]) { first(); fn(); } was[i] = on; }; edge(3, onCamera); edge(9, onReset); edge(8, onPanel); edge(13, onEngine); edge(2, onSoda); if (radio) edge(12, onSkip); else horn = horn || b(12) > 0.5; edge(10, onRear); edge(11, onSwap);
    }
    if (turbo) gas = 1;                                     // (the turbo is flat out by itself: one thumb is enough)
    Object.assign(inp, { steer, gas, brake, hand, turbo, horn, look }); return inp;
  }
  return { inp, read };
}
