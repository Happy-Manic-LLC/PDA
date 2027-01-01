// Go-kart test: a house puts itself back together, like the tornado running backward. Its own pieces (houses.js) shake where they lie, lift, and fly
// home: the walls stand up, the windows pop in, the door swings shut, the roof comes spinning down out of the sky and lands with a thump, and the
// furniture goes in through the front door. About two and a half seconds, and never quite the same twice. One in five gets something wrong first.
// Whatever happened to the house, it ends exactly as it was: the last thing done is houses.whole(). (Who asks for it, and what it pays: putback.js)
import * as THREE from 'three';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, over = (k) => { const b = clamp(k) - 1; return 1 + 2.4 * b * b * b + 1.4 * b * b; }, rnd = (a = 1) => (Math.random() * 2 - 1) * a;
const WALL = 0, PANE = 1, LOFT = 2, THING = 3, STACK = 4, LAND = 1.95, UP = new THREE.Vector3(0, 1, 0), EX = new THREE.Vector3(1, 0, 0);
export const STYLES = ['panels', 'twister', 'march', 'dough'];

export function buildRaise({ houses, ground, on }) {
  const { write, flush, hide } = houses.tools, live = [], A = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), QT = new THREE.Quaternion(), to = { x: 0, y: 0, z: 0, q: QT };

  // o = the house. pace: how fast (1 = two and a half seconds). style: which way the walls go up. gag: '', 'roof' or 'door'
  function start(o, { pace = 1, style = 0, gag = '', quiet = false } = {}) {
    houses.make(o); const M = o.model, items = [], cues = [], cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2, wait = gag === 'roof' ? 1.45 : 0, runs = new Map(); let lo = 1e9, hi = -1e9;
    if (!M.blown) { M.blown = true; M.mesh.geometry.boundingSphere.radius += 34; }
    for (const p of M.list) {
      if (p.pile) { if (p.n) { hide(M, p); p.n = 0; } continue; } if (p.fixed || (p.when && o.shows && !o.shows(p))) continue; if (p.loft) { lo = Math.min(lo, p.cy - p.hy); hi = Math.max(hi, p.cy + p.hy); } if (!p.st && !p.set) continue;
      const lost = p.st === 4, it = { p, x: p.set ? p.x : p.cx, y: p.y, z: p.z, q: p.q.clone(), s: lost ? 0 : 1, t0: 0, secs: 0.5, g: WALL, turn: Math.random() < 0.5 ? 1 : -1, fin: false };
      if (!p.set) { it.y = p.cy; it.z = p.cz; } if (lost) { const a = Math.random() * 6.28, r = 2 + Math.random() * 7; it.x = cx + Math.cos(a) * r * 1.2; it.z = cz + Math.sin(a) * r; it.y = ground(it.x, it.z) + 0.15; it.q.setFromAxisAngle(A.set(rnd(), rnd(), rnd()).normalize(), rnd(3)); }
      const run = p.bay?.run; p.solid = false; p.st = 1; p.set = true;
      if (p.kind === 'stack') { it.g = STACK; it.t0 = LAND + wait + 0.04 + 0.055 * (p.order ?? p.cy); it.secs = 0.26; }
      else if (p.loft) { it.g = LOFT; it.t0 = 0.3 + p.rag * 0.35; it.secs = 0.62; }
      else if (p.kind === 'thing') { it.g = THING; }
      else if (p.kind === 'window' || p.kind === 'door') { it.g = PANE; it.t0 = (p.kind === 'door' ? 1.22 : 1.02) + p.rag * 0.24; it.nx = run ? run.nx : 0; it.nz = run ? run.nz : p.cz > cz ? 1 : -1; if (run?.inner) it.nx = it.nz = 0; }
      else if (style === 0 && run && !run.stack && !run.inner) { if (!runs.has(run)) runs.set(run, { run, t: 0.26 + 0.13 * runs.size }); it.run = runs.get(run); it.t0 = 0.14 + p.rag * 0.14; it.secs = it.run.t + 0.34 - it.t0; }
      else if (style === 2 && run && !run.stack) { const u = (Math.atan2(p.cz - cz, p.cx - cx) / 6.283 + 1) % 1; it.t0 = 0.2 + 0.62 * u + 0.07 * p.cy / o.H; it.secs = 0.32; it.flip = true; }
      else if (style === 3) { it.t0 = 0.14 + p.rag * 0.2; it.secs = 0.42; it.rise = true; }
      else { it.t0 = 0.18 + 0.5 * p.cy / o.H + p.rag * 0.12; it.secs = 0.5; it.swirl = 1; }
      items.push(it);
    }
    const things = items.filter((i) => i.g === THING); things.forEach((it, i) => { it.t0 = LAND + wait - 0.12 + Math.min(0.5, i * 0.42 / Math.max(1, things.length)); it.secs = 0.42; });
    M.live = []; M.solid = []; M.bits = []; M.sag = []; M.fall = []; M.stale = M.dirty = false; M.boom = 0; M.F.fill(0); o.hurt = true;
    const front = (o.side > 0 ? o.z1 : o.z0), J = { o, M, items, t: 0, pace, style, gag, wait, cx, cz, yc: (lo + hi) / 2, door: [o.door ?? cx, front + o.side * 2.6], end: LAND + wait + 0.62, cues, held: 0, total: items.length };
    // what is heard, and when
    const cue = (t, what, ...a) => cues.push({ t, what, a }); cue(0.02, 'lift'); if (style === 0) for (const r of runs.values()) cue(r.t + 0.72, 'wall', (r.run.x0 + r.run.x1) / 2, (r.run.z0 + r.run.z1) / 2); else for (let i = 0; i < 4; i++) cue(0.42 + i * 0.14, 'clack', cx + rnd(4), cz + rnd(3));
    let n = 0; for (const it of items) if (it.g === PANE && n < 7) { n++; cue(it.t0 + (it.p.kind === 'door' ? 0.24 : 0.1), it.p.kind === 'door' ? 'door' : 'pane', it.p.cx, it.p.cz); } cue(1.18, 'spin'); cue(LAND, 'roof', cx, cz); if (gag === 'roof') { cue(LAND + 0.62, 'hmm'); cue(LAND + 1.32, 'roof', cx, cz); } n = 0; for (const it of items) if ((it.g === STACK || it.g === THING) && n++ < 9) cue(it.t0 + it.secs, it.g === STACK ? 'brick' : 'thing', it.p.cx, it.p.cz, it.p.name); cue(LAND + wait + 0.12, 'yard'); cue(LAND + wait + 0.5, 'light'); cues.sort((a, b) => a.t - b.t);
    if (gag === 'door') { const q = items.find((i) => i.g === PANE && i.p.kind === 'door' && Math.abs(i.p.cz - front) < 0.6); if (q) { q.gag = true; J.end += 0.75; cue(J.end - 0.05, 'door', q.p.cx, q.p.cz); } else J.gag = ''; }
    o.rising = J; J.quiet = quiet; live.push(J); return J;
  }

  // ---------------------------------------------------------------- where a piece is going, at this moment
  function aim(J, it, t) {
    const p = it.p; to.x = p.cx; to.y = p.cy; to.z = p.cz; to.q.identity();
    if (it.g === LOFT) {
      // the whole roof at once: gathered up there, turning, and down
      const h = 7.5 * (1 - clamp((t - 1.12) / (LAND - 1.12)) ** 2.1), a = 5.6 * (1 - sst(0.3, LAND, t)); let f = 0, hop = 0; if (J.gag === 'roof') { const k = clamp((t - LAND - 0.72) / 0.6); f = Math.PI * (1 - k * k * (3 - 2 * k)); hop = Math.sin(k * Math.PI) * 3.4; }
      if (h > 0 || f > 0 || hop > 0) { const x = p.cx - J.cx, y0 = p.cy - J.yc, z0 = p.cz - J.cz, cf = Math.cos(f), sf = Math.sin(f), y = y0 * cf - z0 * sf, z = y0 * sf + z0 * cf, c = Math.cos(a), s = Math.sin(a); to.x = J.cx + x * c + z * s; to.z = J.cz - x * s + z * c; to.y = J.yc + y + h + hop; to.q.setFromAxisAngle(UP, a).multiply(Q1.setFromAxisAngle(EX, f)); return true; }
      return false;
    }
    if (it.run) {
      // a whole wall, flat on the grass and then up on its foot
      const r = it.run.run, k = clamp((t - it.run.t - 0.3) / 0.44), a = 1.48 * (1 - over(k)); if (k >= 1) return false; const w = (p.cx - r.x0) * r.nx + (p.cz - r.z0) * r.nz, c = Math.cos(a), s = Math.sin(a), out = w * c + p.cy * s - w; to.x += r.nx * out; to.z += r.nz * out; to.y = p.cy * c - w * s + 0.08 * (1 - k); to.q.setFromAxisAngle(A.set(r.nz, 0, -r.nx), a); return true;
    }
    if (it.rise) { const k = clamp((t - 0.5) / 0.95), s = k < 1 ? 0.07 + 0.93 * over(k) * (1 + 0.06 * Math.sin(k * 14) * (1 - k)) : 1; to.y = p.cy * s; it.sy = s; return k < 1; }
    return false;
  }
  // false = it is home, and has been drawn there
  function move(J, it, t) {
    const p = it.p, M = J.M; let k = clamp((t - it.t0) / it.secs), s = 1, sy = 1; const going = aim(J, it, t);
    if (it.g === PANE) {
      if (it.gag) { const u = clamp((t - J.end + 0.5) / 0.42), ch = J.o.chimney, k1 = clamp((t - 0.7) / 0.6), e1 = k1 * k1 * (3 - 2 * k1), top = J.o.H + 3.3; if (t < J.end - 0.5) { p.x = lerp(it.x, ch.x, e1); p.z = lerp(it.z, ch.z, e1); p.y = lerp(it.y, top, e1) + Math.sin(e1 * Math.PI) * 4; p.q.slerpQuaternions(it.q, Q.setFromAxisAngle(A.set(1, 0, 0), 1.35 + Math.sin(t * 3) * 0.05), e1); write(M, p, lerp(it.s, 1, Math.min(1, k1 * 3)), 1); return true; } p.x = lerp(ch.x, p.cx, u); p.z = lerp(ch.z, p.cz, u); p.y = lerp(top, p.cy, u * u) + Math.sin(u * Math.PI) * 1.6; p.q.setFromAxisAngle(EX, 1.35 * (1 - u)); if (u < 1) { write(M, p); return true; } return end(M, p); }
      // the windows wait outside and pop in; the door hangs open on its hinge and slams
      const near = clamp((t - 0.3 - p.rag * 0.2) / (it.t0 - 0.32 - p.rag * 0.2)), e = near * near * (3 - 2 * near); if (near < 1) { const sp = Math.sin(e * Math.PI); p.x = lerp(it.x, p.cx + it.nx * 1.5, e); p.z = lerp(it.z, p.cz + it.nz * 1.5, e); p.y = lerp(it.y, p.cy + 0.1, e) + sp * 3.2; p.q.slerpQuaternions(it.q, QT.identity(), e).premultiply(Q.setFromAxisAngle(UP, it.turn * 6.283 * e)); s = lerp(it.s, 1, Math.min(1, near * 3)); write(M, p, s, s); return true; }
      if (p.kind === 'door') { k = clamp((t - it.t0) / 0.24); const a = 1.9 * (1 - k * k) * it.turn, wide = p.hx > p.hz, hx = wide ? -p.hx * it.turn : 0, hz = wide ? 0 : -p.hz * it.turn, c = Math.cos(a), si = Math.sin(a), rx = -hx, rz = -hz; p.x = p.cx + hx + rx * c + rz * si + it.nx * 0.02; p.z = p.cz + hz - rx * si + rz * c; p.y = p.cy; p.q.setFromAxisAngle(UP, a); if (k >= 1) return end(M, p); write(M, p); return true; }
      k = clamp((t - it.t0) / 0.13); if (k >= 1 && t > it.t0 + 0.26) return end(M, p); const out = 1.5 * (1 - k * k); s = k < 1 ? 1 : 1 + 0.16 * (1 - clamp((t - it.t0 - 0.13) / 0.13)); p.x = p.cx + it.nx * out; p.z = p.cz + it.nz * out; p.y = p.cy; p.q.identity(); write(M, p, s, s); return true;
    }
    if (it.g === THING) {
      // in through the front door, one after the other
      if (t < it.t0) return shake(J, it, t); const [dx, dz] = J.door, half = 0.58, e1 = clamp(k / half), e2 = clamp((k - half) / (1 - half)); if (k >= 1) return end(M, p); if (k < half) { const e = e1 * e1; p.x = lerp(it.x, dx, e); p.z = lerp(it.z, dz, e); p.y = lerp(it.y, 1.15, e) + Math.sin(e * Math.PI) * 2.6; } else { p.x = lerp(dx, p.cx, e2); p.z = lerp(dz, p.cz, e2); p.y = lerp(1.15, p.cy, e2); } p.q.slerpQuaternions(it.q, QT.identity(), sst(0, 1, k)).premultiply(Q.setFromAxisAngle(A.set(0.5, 0.7, 0.5).normalize(), it.turn * 6.283 * k)); s = lerp(it.s, 1, Math.min(1, k * 4)); write(M, p, s, s); return true;
    }
    if (it.g === STACK) { if (t < it.t0) return it.s && !it.up ? shake(J, it, t) : (p.y = -6, write(M, p, 0, 0), true); it.up = true; if (k >= 1) return end(M, p); const e = k * k; p.x = p.cx; p.z = p.cz; p.y = p.cy + 4.5 * (1 - e); p.q.setFromAxisAngle(UP, (1 - k) * 2.4 * it.turn); write(M, p); return true; }
    if (k <= 0) return shake(J, it, t); if (k >= 1 && !going) return end(M, p); if (k < 1) {
      // flying: a curve round the middle of the house, the wrong way round to how it left
      const e = k * k * (3 - 2 * k), q = Math.sin(k * Math.PI), a = (it.swirl ? 1.5 : 0.7) * q * (1 - 0.5 * k), c = Math.cos(a), si = Math.sin(a), x = lerp(it.x, to.x, e) - J.cx, z = lerp(it.z, to.z, e) - J.cz; p.x = J.cx + x * c + z * si; p.z = J.cz - x * si + z * c; p.y = lerp(it.y, to.y, e) + q * (it.g === LOFT ? 2.4 : it.flip ? 1 : 2.8);
      if (it.flip) { p.q.slerpQuaternions(it.q, to.q, e); } else p.q.slerpQuaternions(it.q, to.q, e).premultiply(Q.setFromAxisAngle(A.set(p.rag - 0.5, 0.6, 0.5 - p.rag).normalize(), it.turn * 6.283 * e)); s = lerp(it.s, 1, Math.min(1, k * 3)); sy = s * (it.rise ? lerp(1, it.sy, e) : 1); write(M, p, s, sy); return true;
    }
    p.x = to.x; p.y = to.y; p.z = to.z; p.q.copy(to.q); write(M, p, 1, it.rise ? it.sy : 1); return true;
  }
  const end = (M, p) => { p.x = p.cx; p.y = p.cy; p.z = p.cz; p.q.identity(); write(M, p); return false; };
  function shake(J, it, t) { if (!it.s) { if (!it.hid) { it.hid = true; write(J.M, it.p, 0, 0); } return true; } const p = it.p, k = clamp(t / 0.25) * 0.09, w = t * 70 + p.rag * 40; p.x = it.x + Math.sin(w) * k * 0.5; p.z = it.z + Math.cos(w * 1.3) * k * 0.5; p.y = it.y + Math.abs(Math.sin(w * 0.7)) * k + sst(0.1, 2, t) * 0.5; p.q.copy(it.q); write(J.M, p); return true; }

  function finish(J) { const i = live.indexOf(J); if (i >= 0) live.splice(i, 1); if (J.o.rising === J) J.o.rising = null; houses.whole(J.o); }
  function update(dt) {
    for (const J of [...live]) {
      if (J.o.rising !== J) { live.splice(live.indexOf(J), 1); on.lost?.(J.o); continue; }
      // (you are standing in it: it waits for you to go)
      if (on.blocked?.(J.o, J)) { J.held += dt; continue; } J.held = 0; J.t += dt * J.pace; while (J.cues.length && J.t >= J.cues[0].t) { const c = J.cues.shift(); on.cue?.(J.o, c.what, J, ...c.a); }
      for (const it of J.items) if (!it.fin && !move(J, it, J.t)) it.fin = true; flush(J.M);
      if (J.t >= J.end) { finish(J); on.done?.(J.o, J); }
    }
  }
  return { live, start, update, finish, get n() { return live.length; }, stop() { for (const J of [...live]) finish(J); } };
}
