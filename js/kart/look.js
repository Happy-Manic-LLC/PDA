// Go-kart test: looking around while you drive. The right mouse button held down, a free finger on any empty part of the picture, or the right
// stick; the wheel, or two fingers, for how far away the chase camera is. This file only gathers how far you moved since the last frame; the
// camera (cam.js) decides what to do about it. None of it can steer, and none of it can press a button.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function buildLook({ canvas, tank, busy, prefs }) {
  let dx = 0, dy = 0, zoom = 0, mouse = null, gap = 0, seen = 0; const fingers = new Map();
  // the mouse. (In the tank the right button is the machine gun, so there it is the wheel pressed down)
  const mine = (e) => e.button === (tank() ? 1 : 2);
  canvas.addEventListener('pointerdown', (e) => {
    if (busy()) return; if (e.pointerType !== 'mouse') { finger(e, canvas); return; } if (!mine(e)) return; grab(e);
  });
  // (a second button while the first is down arrives as a move, not a press)
  canvas.addEventListener('mousedown', (e) => { if (!mouse && !busy() && mine(e)) mouse = { x: e.clientX, y: e.clientY, b: e.button }; if (e.button === 1) e.preventDefault(); });
  const grab = (e) => { mouse = { x: e.clientX, y: e.clientY, b: e.button }; try { canvas.setPointerCapture(e.pointerId); } catch { /* it still works */ } };
  addEventListener('pointermove', (e) => { if (!mouse || e.pointerType !== 'mouse') return; if (!(e.buttons & (mouse.b === 1 ? 4 : 2))) { mouse = null; return; } dx += e.clientX - mouse.x; dy += e.clientY - mouse.y; mouse.x = e.clientX; mouse.y = e.clientY; });
  addEventListener('mouseup', (e) => { if (mouse && e.button === mouse.b) mouse = null; }); addEventListener('blur', () => { mouse = null; fingers.clear(); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { if (busy()) return; e.preventDefault(); zoom += clamp(e.deltaY * (e.deltaMode === 1 ? 30 : 1), -240, 240) * 0.0011; }, { passive: false });
  // fingers: one turns the camera, two bring it nearer or send it away
  const wide = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  function finger(e, el) { if (fingers.size >= 2) return false; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch { /* it still works */ } if (fingers.size === 2) gap = wide(); return true; }
  addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (!f) return; const mx = e.clientX - f.x, my = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (fingers.size === 1) { dx += mx * 1.7; dy += my * 1.7; } else { const w = wide(); if (gap > 20) zoom -= Math.log(Math.max(20, w) / gap) * 1.15; gap = w; } });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { fingers.delete(e.pointerId); });
  const out = { yaw: 0, pitch: 0, zoom: 0, held: false };
  return {
    // another finger on the half that steers, while one is steering: it has nothing else to do (input.js)
    finger, get on() { return !!mouse || fingers.size > 0; }, get fingers() { return fingers.size; },
    // since the last time: radians, and which way is up is a matter of taste
    take(dt, sx = 0, sy = 0, pad = null) {          // (pad: a controller with a speed and an up of its own)
      const k = 0.0046 * prefs.look, st = dt * 2.7 * (pad ? pad.look : prefs.look), up = prefs.invert ? -1 : 1, up2 = pad ? (pad.invert ? -1 : 1) : up; out.yaw = -(dx * k + sx * Math.abs(sx) * st); out.pitch = -(dy * k * 0.85 * up + sy * Math.abs(sy) * st * 0.75 * up2); out.zoom = zoom; out.held = !!mouse || fingers.size > 0 || !!(sx || sy); if (out.held || zoom) seen++; dx = dy = zoom = 0; return out;
    }, get used() { return seen; },
  };
}
