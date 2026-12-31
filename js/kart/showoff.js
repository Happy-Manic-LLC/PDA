// Go-kart test: the show-off camera. When whatever you are driving is about to be in the air for a good while, a second
// camera takes over beside the jump, everything slows down, and fireworks go up behind it; a moment after you land you get
// your own camera back. It works from the shared driving state alone (position, speed, `air`), so a new vehicle only needs a
// line in SIZE below. On or off: K, its button, the start screen, or the panel ("Show-off camera"); it remembers.
import * as THREE from 'three';

const SAVE = 'pda.kart.show', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (r, dt) => 1 - Math.exp(-r * dt);
// how far off the camera stands, how low, and the height of the middle of the vehicle
const SIZE = { tank: { far: 15, low: 1.4, mid: 1.9, fov: 52, gravity: (T) => T.tank.gravity }, truck: { far: 10.5, low: 1.0, mid: 1.7, fov: 50, gravity: (T) => T.truck.gravity }, flip: { far: 10.5, low: 1.0, mid: 1.6, fov: 50, gravity: (T) => T.flip.gravity }, shaken: { far: 10.5, low: 1.0, mid: 1.7, fov: 50, gravity: (T) => T.shaken.gravity }, kart: { far: 5.4, low: 0.55, mid: 0.55, fov: 48, gravity: (T) => T.jump.gravity } };

export function buildShowoff({ T, d, W, view, fireworks: F, vehicle, free, on }) {
  try { const v = localStorage.getItem(SAVE); if (v !== null) T.show.on = v === '1'; } catch { /* private mode */ }
  const s = { live: false, t: 0, down: 0, cool: 1, slow: 1, air: false, look: new THREE.Vector3(), shown: 0 }, SUN = { x: -0.83, z: 0.56 }, hits = [], fences = W.propSpots.filter((p) => p.type === 'fence' || p.type === 'picket'); let asked = false;
  // where this flight is going, if nothing gets in the way
  function flight() {
    const g = SIZE[vehicle()].gravity(T), path = []; let { x, y, z, vy } = d, top = 0, t = 0; const y0 = y;
    for (; t < 5; t += 0.04) { path.push([x, y, z]); x += d.vx * 0.04; z += d.vz * 0.04; y += vy * 0.04; vy -= g * 0.04; const h = W.heightAt(x, z); top = Math.max(top, y - Math.min(h, y0)); if (y <= h && t > 0.1) break; } path.push([x, y, z]); return { t, top, path };
  }
  // can the camera see it from there, all the way along?
  function hidden(e, path, mid) {
    let n = 0; for (let i = 0; i < 6; i++) { const p = path[Math.round(i / 5 * (path.length - 1))], py = p[1] + mid; let bad = false; for (let k = 1; k <= 8 && !bad; k++) { const f = k / 9, x = e.x + (p[0] - e.x) * f, z = e.z + (p[2] - e.z) * f, y = e.y + (py - e.y) * f; if (W.heightAt(x, z) > y - 0.05) bad = true; else if (W.collide(x, z, 0.25, hits, y).some((h) => h.kind !== 'bush' || y < 1.2)) bad = true; else if (y < 1.95 && z > -40) for (const q of fences) if (Math.abs(q.x - x) < 1.1 && Math.abs(q.z - z) < 1.1) { bad = true; break; } } n += bad; } return n;
  }
  function place(f) {
    const Z = SIZE[vehicle()], sp = Math.hypot(d.vx, d.vz) || 1, hx = d.vx / sp, hz = d.vz / sp, m = f.path[Math.round(f.path.length * 0.58)]; let best = null, least = 1e9;
    for (const side of [1, -1]) for (const [a, far] of [[0.3, 1], [0, 1], [0.6, 0.95], [-0.25, 1], [0.3, 0.7], [0.1, 1.35]]) for (const up of [0, 1.6, 4]) {
      const x = m[0] - hz * side * Z.far * far + hx * Z.far * a, z = m[2] + hx * side * Z.far * far + hz * Z.far * a, y = W.heightAt(x, z) + Z.low + up, e = { x, y, z, side }; if (W.collide(x, z, 0.9, hits, y).length || (W.edge && !W.edge(x, z))) continue;
      const cost = hidden(e, f.path, Z.mid) * 1.5 + up * 0.22 + Math.abs(a - 0.3) * 0.7 + Math.abs(far - 1) + (-hz * side * SUN.x + hx * side * SUN.z) * -0.5; if (cost < least) { least = cost; best = e; }
    }
    return best && least < 4.5 ? { ...best, hx, hz, m } : null;
  }
  function begin(f) {
    const e = place(f); if (!e) return false; const Z = SIZE[vehicle()], p = f.path, end = p[p.length - 1]; Object.assign(s, { live: true, t: 0, down: 0, was: 0, plan: f.t }); s.look.set(d.x, d.y + Z.mid, d.z); s.shown++;
    view.c.show = { eye: new THREE.Vector3(e.x, e.y, e.z), at: s.look, fov: Z.fov }; document.body.classList.add('showing');
    // the fireworks: on the far side of the jump from the camera, along the whole of it. Fountains first, then rocket after rocket, and one more for the landing
    const big = Z.far / 10.5, k = T.show.fireworks, ax = e.hz * e.side, az = -e.hx * e.side, face = { x: -ax, z: -az }, at = (u, out) => { const q = p[Math.round(clamp(u) * (p.length - 1))], over = (u > 1 ? u - 1 : u < 0 ? u : 0) * f.t * d.speed; return [q[0] + ax * out + e.hx * over, q[1], q[2] + az * out + e.hz * over]; };
    if (k > 0) {
      const n = Math.round(6 * Math.min(1.6, k) + 0.4), types = ['ball', 'ring', 'willow', 'ball'], cols = F.COLORS.slice().sort(() => Math.random() - 0.5);
      for (let i = 0; i < 4; i++) { const q = at(0.05 + i * 0.32, (3 + (i % 2)) * Math.max(0.6, big)); F.fountain(q[0], q[2], cols[i % 3], { wait: i * 0.07 * f.t, secs: f.t * 0.95 + 0.3, high: 0.65 + 0.45 * big }); }
      for (let i = 0; i < n; i++) { const u = (i + 0.4) / n, q = at(u * 1.05 + 0.08 * (i % 2 ? 1 : -1), (7 + Math.random() * 4) * Math.max(0.7, big)); F.rocket(q[0], Math.max(q[1], W.heightAt(q[0], q[2])) + (3.4 + (i % 2) * 2.6 + Math.random()) * Math.max(0.75, big), q[2], types[i % 4], cols[i % cols.length], face, { wait: Math.max(0, u * f.t * 0.85 - 0.3), climb: 0.3, big: (0.75 + Math.random() * 0.25) * Math.max(0.6, big) * Math.min(1.3, 0.6 + k * 0.4) }); }
      F.rocket(end[0] + ax * 8 * Math.max(0.75, big) + e.hx * 1.5, end[1] + 6.4 * Math.max(0.75, big), end[2] + az * 8 * Math.max(0.75, big) + e.hz * 1.5, 'cap', cols[0], face, { wait: Math.max(0.1, f.t - 0.32), climb: 0.36, big: 1.25 * Math.max(0.6, big) });
    }
    on.begin?.(f); return true;
  }
  function stop(cut) { if (!s.live) return; s.live = false; s.cool = 4; document.body.classList.remove('showing'); view.back(cut); on.end?.(); }
  return {
    s, flight, stop,
    get on() { return T.show.on; }, save() { try { localStorage.setItem(SAVE, T.show.on ? '1' : '0'); } catch { /* private mode */ } if (!T.show.on) stop(); }, toggle() { T.show.on = !T.show.on; this.save(); return T.show.on; },
    // the time that passes: slow while it is on. (real seconds in, game seconds out)
    time(dt) { const to = s.live ? (s.down ? 0.8 : T.show.slow) : 1; s.slow += (to - s.slow) * ease(s.live ? 14 : 9, dt); if (Math.abs(to - s.slow) < 0.01) s.slow = to; return dt * s.slow; },
    update(dt, real) {
      s.cool -= dt; if (d.air && !s.air) asked = false; s.air = d.air;
      if (!s.live) { if (d.air && !asked && d.airTime > 0.05) { asked = true; if (T.show.on && s.cool <= 0 && free() && !view.c.fixed && !view.c.show) {          // (one camera at a time: the first sight of the stadium keeps it)
        const f = flight(); if (f.t + d.airTime >= T.show.air && f.top > 0.7) begin(f); } } return; }
      const Z = SIZE[vehicle()], q = view.c.show; if (!q) { stop(true); return; } s.t += real; s.look.x += (d.x + (d.ox || 0) - s.look.x) * ease(16, real); s.look.y += (d.y + (d.oy || 0) + Z.mid - s.look.y) * ease(9, real); s.look.z += (d.z + (d.oz || 0) - s.look.z) * ease(16, real); q.fov += (Z.fov * 0.93 - q.fov) * ease(0.8, real);
      if (s.down > 0 || (s.t > 0.3 && (!d.air || d.airTime < s.was))) s.down += real; s.was = d.airTime;          // (the kart bounces: the first touch is the landing)
      if (s.down > T.show.hold || s.t > 5 || !free()) stop();
    },
  };
}
