// Go-kart test: GRAND PRIZE's turret and what comes out of it. Where you point becomes a spot in the world; the turret turns
// towards it at its own pace, whatever the hull is doing underneath. Then the cannon (a shell that flies, drops a little and
// goes off where it lands), and the machine gun on the roof, which looks wherever the cannon looks.
// What a blast does to each kind of thing is that thing's business: houses.js, junk.js, timber.js, props.js.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (rate, dt) => 1 - Math.exp(-rate * dt), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
const DROP = 9.8, SAVE = 'pda.kart.bow', EASY = 8;
const WHAT = { wall: 'brick', wood: 'brick', metal: 'metal', machine: 'metal', rock: 'stone', tree: 'soil', bush: 'soil', concrete: 'hard', tyre: 'soil', sand: 'soil' };

export function createGun({ T, d, W, tank, fx, view, houses, junk, timber, props, rollers, boards, rival, flatten, recoil, smash, on }) {
  let bow = true; try { bow = localStorage.getItem(SAVE) !== 'gone'; } catch { /* private mode */ }
  const aim = { yaw: 0, pitch: 0, recoil: 0, mgPitch: 0, mgKick: 0, bow, jolt: 0 }, look = { yaw: 0, pitch: 0 };
  const s = { aim, look, vy: 0, vp: 0, gy: 0, gp: 0, mode: 'mouse', idle: 9, reload: 0, whole: 3, motor: 0, kickT: 9, mgT: 0, firing: false, shots: 0, point: new THREE.Vector3(), land: new THREE.Vector3(), far: 200, onto: null, shells: [], told: 0 };
  const P = new THREE.Vector3(), N = new THREE.Vector3(), O = new THREE.Vector3(), Q = new THREE.Vector3(), D = new THREE.Vector3(), hits = []; let was = 0, frame = 0, held = false;

  // ---------------------------------------------------------------- what a line through the world runs into
  const near = { cars: [], homes: [], rolls: [], him: null };
  const surf = (x, z) => { const q = W.surfAt(x, z); return q === 3 || q === 4 ? 'hard' : q === 9 || q === 10 ? 'stone' : q === 5 || q === 8 ? 'water' : 'soil'; };
  function gather(x, z, dx, dz, far) {                         // only the things close to the line are looked at on the way along it
    const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, by = (px, pz, r) => { const a = (px - x) * ux + (pz - z) * uz; return a > -r && a < far + r && Math.abs((px - x) * uz - (pz - z) * ux) < r; };
    near.cars = junk.list.filter((c) => by(c.x, c.z, c.S.HL + 1.2)); near.homes = houses.list.filter((o) => by((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2, Math.hypot(o.x1 - o.x0, o.z1 - o.z0) / 2 + 1)); near.rolls = rollers.list.filter((o) => by(o.p.x, o.p.z, o.K.R + 0.6)); const r = rival(); near.him = r?.live && by(r.s.x, r.s.z, 4) ? r.s : null;
  }
  function probe(x, y, z, r, shell) {          // (you can aim through chain-link, but a shell does not fit through it)
    { const t = on.probe?.(x, y, z); if (t) return t; } const g = W.heightAt(x, z); if (y < g) return { kind: 'ground', what: surf(x, z), y: g }; if (y > g + (x > 204 ? 26 : 16)) return null;
    for (const h of W.collide(x, z, r, hits, y)) { const c = h.c, up = y - g; if (!c) return { kind: 'rock', what: 'stone' }; if (c.type === 'circle' && c.r < 0.13 || c.g && (c.g.thru && !(shell && c.g.t === 'chain' && !c.g.gone && up < 2.5) || c.g.hole?.(x, y, z))) continue; if (c.soft && !(c.kind === 'pool' && up < 1.1)) continue; if (c.lip || (c.kind === 'bush' && up > 2.6) || (c.kind === 'wood' && c.top === 40 && up > 1.4)) continue;
      if ((c.tree && !c.tree.shed || c.kind === 'tree') && up > 6 * Math.min(1.5, c.tree?.s || 1) || c.bay && y > c.bay.house.H + 0.15) continue;          // (over the top of it)
      if (c.bay) return { kind: 'house', what: 'brick', bay: c.bay, o: c.bay.house }; return { kind: c.tree || c.kind === 'tree' ? 'tree' : 'thing', what: c.g?.bounce ? 'hard' : WHAT[c.kind] || 'hard', c, nx: h.nx, nz: h.nz }; }
    for (const o of near.homes) if (y > o.H - 0.1 && y < houses.roof(o, x, z)) return { kind: 'house', what: 'brick', o };
    for (const c of near.cars) if (y < c.y + 3 && junk.inside(c, x, z, r) && y < c.y + junk.high(c) + 0.1) return { kind: 'car', what: 'metal', car: c };
    for (const o of near.rolls) if ((o.p.x - x) ** 2 + (o.p.y - y) ** 2 + (o.p.z - z) ** 2 < (o.ball ? o.K.R : 0.75) ** 2) return { kind: 'roll', what: 'metal', roll: o };
    if (near.him && y < near.him.y + 3.3) { const h = near.him, dx = x - h.x, dz = z - h.z, a = Math.sin(h.yaw), c = Math.cos(h.yaw); if (Math.abs(dx * a + dz * c) < 2.9 + r && Math.abs(dx * c - dz * a) < 1.7 + r) return { kind: 'rival', what: 'metal' }; }
    return null;
  }
  // from o along n. v = how fast (it drops on the way), 0 = straight
  function trace(o, n, far, v = 0, from = 0) {
    gather(o.x, o.z, n.x, n.z, far); let t = from; for (; t < far;) { const step = Math.min(3, 0.5 + t * 0.016); t += step; const x = o.x + n.x * t, z = o.z + n.z * t, y = o.y + n.y * t - (v ? DROP * t * t / (2 * v * v) : 0), h = probe(x, y, z, step * 0.55); if (h) { const b = h.kind === 'ground' ? 0 : step * 0.6; return Object.assign(h, { x: x - n.x * b, y: h.kind === 'ground' ? h.y : y - n.y * b, z: z - n.z * b, t }); } }
    return { kind: null, x: o.x + n.x * far, y: o.y + n.y * far, z: o.z + n.z * far, t: far };
  }

  // ---------------------------------------------------------------- pointing it
  let lean = 0;
  const heading = () => d.yaw + aim.yaw, tilt = (a) => d.pitch * Math.cos(a) + d.roll * Math.sin(a), curve = (v, dead, p) => Math.sign(v) * (Math.max(0, Math.abs(v) - dead) / (1 - dead)) ** p;
  function point(dt, inp, cam, gunView) {
    const C = T.tank, turned = wrap(d.yaw - was), a = inp.aim || {}; was = d.yaw; if (Math.abs(turned) > 0.5) { s.gy = d.yaw + aim.yaw; } frame++;
    if (a.mouse) s.mode = 'mouse'; const move = Math.abs(a.sx || 0) + Math.abs(a.sy || 0) + Math.abs(a.dx || 0) + Math.abs(a.dy || 0); if (move > 0) { if (s.mode === 'mouse' && !gunView) { look.yaw = wrap(look.yaw); } s.mode = 'free'; s.idle = 0; } else s.idle += dt; const free = s.mode === 'free';
    if (gunView) {
      const zoom = view.cam.fov / 60, sp = C.turretSpeed; let my = 0, mp = 0; if (free) { my = -(a.sx || 0) * sp * dt * 1.1 - (a.dx || 0) * 0.0042 * zoom; mp = -(a.sy || 0) * 0.45 * dt - (a.dy || 0) * 0.0036 * zoom; } else if (a.on) { my = -curve(a.x, 0.045, 1.5) * sp * dt * 1.05; mp = curve(a.y, 0.06, 1.5) * 0.42 * dt; }
      const at = heading(), el = aim.pitch + tilt(aim.yaw); s.gy = at + clamp(wrap(s.gy + my - at), -0.4, 0.4); s.gp = clamp(s.gp + my * 0 + mp, el - 0.16, el + 0.16); look.yaw = aim.yaw; look.pitch = 0;
    } else {
      if (free) { look.yaw -= (a.sx || 0) * C.look * 2.2 * dt + (a.dx || 0) * 0.0062; look.pitch = clamp(look.pitch - (a.sy || 0) * 0.9 * dt - (a.dy || 0) * 0.0034, -0.34, 0.42); if (s.idle < 3) look.yaw -= turned; else if (d.speed > 1.5) { const k = ease(C.recentre, dt); look.yaw = wrap(look.yaw) * (1 - k); look.pitch *= 1 - k; } look.yaw = wrap(look.yaw); }
      else { const k = ease(3.2, dt); look.yaw += (-curve(a.on ? a.x : 0, 0.2, 1.7) * 2.65 - look.yaw) * k; look.pitch += ((a.on ? curve(a.y, 0.3, 1.5) * 0.2 : 0) - look.pitch) * k; }
      if (a.at) { s.point.set(a.at[0], a.at[1], a.at[2]); } else {
        P.set(free || !a.on ? 0 : a.x, free || !a.on ? 0.14 : a.y, 0.5).unproject(cam); N.subVectors(P, cam.position).normalize(); const gap = Math.hypot(cam.position.x - d.x, cam.position.z - d.z); s.aimAt = trace(cam.position, N, 240, 0, Math.max(0, gap + 3)); s.point.copy(s.aimAt); }
      tank.trunnion(O); const dx = s.point.x - O.x, dz = s.point.z - O.z, l = Math.hypot(dx, dz); if (l > 7) { s.gy = Math.atan2(dx, dz); s.gp = Math.atan2(s.point.y - O.y, l) + DROP * l / (2 * C.shellSpeed ** 2); } else { s.gy = Math.atan2(N.x, N.z); s.gp = -0.3; }
    }
    const err = wrap(s.gy - heading()), sp = C.turretSpeed, want = clamp(err * EASY - turned / Math.max(dt, 1e-3), -sp, sp); s.vy += (want - s.vy) * ease(12, dt); aim.yaw = wrap(aim.yaw + s.vy * dt);
    { const q = tilt(aim.yaw); aim.pitch = clamp(aim.pitch - clamp(q - lean, -0.1, 0.1) * 0.92, -C.gunDown, C.gunUp); lean = q; }          // (held steady: the hull rocks, the gun does not)
    const to = clamp(s.gp - tilt(aim.yaw), -C.gunDown, C.gunUp), wp = clamp((to - aim.pitch) * 9, -0.8, 0.8); s.vp += (wp - s.vp) * ease(14, dt); aim.pitch += s.vp * dt; s.motor += (clamp(Math.abs(s.vy) / sp + Math.abs(s.vp) * 0.25) - s.motor) * ease(14, dt); s.off = Math.hypot(err, to - aim.pitch);
  }

  // ---------------------------------------------------------------- the main gun
  function fire() {
    const C = T.tank; tank.muzzle(P, N); s.reload = s.whole = C.reload; s.stage = 0; s.kickT = 0; s.shots++; const v = C.shellSpeed, k = C.recoil;
    let q = s.shells.find((o) => !o.live); if (!q) { q = { mesh: fx.shell(), p: new THREE.Vector3(), v: new THREE.Vector3() }; s.shells.push(q); } Object.assign(q, { live: true, t: 0, puff: 0, own: 0, hop: false }); q.p.copy(P); q.v.copy(N).multiplyScalar(v); q.v.x += d.vx * 0.5; q.v.z += d.vz * 0.5; q.mesh.visible = true;
    fx.muzzle(P, N, d.vx, d.vz); recoil(aim.yaw, k * (d.air ? 0.6 : 1)); aim.jolt = 1; on.shot(P, N); if (aim.bow) { aim.bow = false; tank.eye(Q); Q.y -= 0.2; fx.shred(Q, N, d.vx, d.vz); try { localStorage.setItem(SAVE, 'gone'); } catch { /* private mode */ } on.bow(); }
    props.blast(P.x + N.x * 2, P.y - 1, P.z + N.z * 2, 3.4, 5, d); for (const c of W.softs) if (!c.flat && c.kind === 'bush' && Math.hypot(c.x - P.x, c.z - P.z) < 2.4) flatten(c, N.x * 6, N.z * 6);
    // (the wall right in front of it does not get a chance to be flown at)
    gather(P.x, P.z, N.x, N.z, 4); const h = probe(P.x, P.y, P.z, 0.3); if (h) { q.live = false; q.mesh.visible = false; boom(Object.assign(h, { x: P.x, y: P.y, z: P.z }), N); }
  }
  function boom(h, n) {
    const C = T.tank, R = 3.5 * C.blast, { x, y, z } = h, g = W.heightAt(x, z), up = y - g, what = h.what === 'water' ? 'soil' : h.what || surf(x, z); fx.blast(x, y, z, what, 0.8 + 0.2 * C.blast, -n.x, -n.z); if (h.what === 'water') on.splash(x, g, z); else if (up < 1.6) fx.crater(x, z, (up < 0.4 ? 2.1 : 1.6) * C.blast ** 0.6);
    on.boom(x, y, z, h); if (x > 190 && z > -245) smash()?.blast(x, y, z, R, n.x, n.z, h.c?.g); houses.blast(x, y, z, R * C.houses ** 0.5, n.x, n.z, C.houses, d); junk.blast(x, y, z, R, n.x, n.z, h.car, d); timber.blast(x, z, R * 0.95, n.x, n.z, y); props.blast(x, y, z, R * 1.7, 13, d); boards.blast(x, z, R * 1.3, n.x, n.z);
    for (const c of W.softs) if (!c.flat && Math.hypot(Math.max(0, Math.abs(c.x - x) - (c.half || 0)), c.z - z) < R + (c.kind === 'pool' ? W.L.pool.r : 0.3) && up < 3) flatten(c, (c.x - x) * 3, (c.z - z) * 3);
    for (const o of rollers.list) { const dx = o.p.x - x, dy = o.p.y - y + 0.6, dz = o.p.z - z, l = Math.hypot(dx, dy, dz), f = 1 - (l - o.K.R) / (R * 1.6); if (f > 0) { const v = f * 30 / Math.max(1, o.K.m ** 0.4); o.awake = true; o.still = 0; o.by = d; o.v.x += (dx / l + n.x * 0.5) * v; o.v.y += (Math.abs(dy) / l + 0.35) * v * 0.7; o.v.z += (dz / l + n.z * 0.5) * v; o.w.set(rnd(9), rnd(9), rnd(9)); } }
    const r = rival(); if (r?.live) { const dx = r.s.x - x, dz = r.s.z - z, l = Math.hypot(dx, dz); if (l < R + 3) r.shot(h.kind === 'rival' ? 1 : clamp(1.2 - l / (R + 3)), dx / (l || 1), dz / (l || 1)); }
  }
  function fly(dt) {
    for (const q of s.shells) {
      if (!q.live) continue; q.t += dt; const v = q.v.length(), n = Math.max(1, Math.ceil(v * dt / 0.4)), h = dt / n; N.copy(q.v).multiplyScalar(1 / v); gather(q.p.x, q.p.z, N.x, N.z, v * dt + 2); let hit = null; for (let i = 0; i < n && !hit; i++) { q.v.y -= DROP * h; q.p.addScaledVector(q.v, h); hit = probe(q.p.x, q.p.y, q.p.z, 0.12, true); if (i % 2 === 0) props.shot(q.p.x, q.p.y, q.p.z, 0.45, N.x, N.z, 26, d); }
      if ((q.puff += v * dt) > 2.4) { q.puff = 0; fx.trail(q.p); } if (hit?.c?.g?.bounce && !q.hop) { q.hop = true; const k = 2 * (q.v.x * hit.nx + q.v.z * hit.nz); if (k < 0) { q.v.x -= k * hit.nx; q.v.z -= k * hit.nz; } q.v.multiplyScalar(0.5); q.v.y = Math.abs(q.v.y) + 5 + Math.random() * 5; q.p.x += hit.nx * 0.9; q.p.z += hit.nz * 0.9; on.bounce(q.p.x, q.p.y, q.p.z); hit = null; }
      if (hit) { q.live = false; q.mesh.visible = false; hit.x = q.p.x; hit.y = hit.kind === 'ground' ? hit.y : q.p.y; hit.z = q.p.z; boom(hit, D.copy(N)); } else if (q.t > 4 || q.p.x > 760 || q.p.x < -560 || q.p.z > 320 || q.p.z < -560) { q.live = false; q.mesh.visible = false; } else { q.mesh.position.copy(q.p); q.mesh.lookAt(Q.copy(q.p).add(N)); }
    }
  }

  // ---------------------------------------------------------------- the machine gun
  function rattle() {
    tank.mgMuzzle(P, N); D.subVectors(s.land, P); const l = D.length() || 1; if (l > 6) N.copy(D).multiplyScalar(1 / l); const w = T.tank.mgSpread; N.x += rnd(w); N.y += rnd(w); N.z += rnd(w); N.normalize(); aim.mgKick = 1; fx.flash(P, N, d.vx, d.vz); on.rattle(P);
    // fences and cans are not in the way of the cannon's aim, but they are in the way of a bullet
    const h = trace(P, N, 170), p = props.ray(P, N, Math.min(h.t, 170)); fx.tracer(P.x, P.y, P.z, N.x, N.y, N.z, p ? p.t : h.t);
    if (p) { const x = P.x + N.x * p.t, y = P.y + N.y * p.t, z = P.z + N.z * p.t; props.shot(x, y, z, 0.5, N.x, N.z, 7, d, p.o); fx.chip(x, y, z, 'brick'); return; }
    if (!h.kind) return; fx.chip(h.x, h.y, h.z, h.what === 'water' ? 'soil' : h.what); on.chip(h.x, h.y, h.z, h.what); if (h.kind === 'house') houses.shot(h.o, h.x, h.y, h.z, N.x, N.z, d); else if (h.kind === 'car') junk.shot(h.car, h.x, h.y, h.z, d); else if (h.kind === 'roll') { h.roll.awake = true; h.roll.still = 0; h.roll.v.addScaledVector(N, 9 / h.roll.K.m ** 0.7); } else if (h.kind === 'rival') rival().shot(0.05, N.x, N.z); else if (h.c?.g) smash()?.shot(h.c.g, h.x, h.y, h.z, N.x, N.z); else boards.blast(h.x, h.z, 0.9, N.x, N.z);
  }

  return {
    s, trace, point,
    // after the driving: go = false while a screen is up
    update(dt, inp, go) {
      const C = T.tank, kick = s.kickT += dt; aim.recoil = kick < 0.05 ? kick / 0.05 : kick < 1.1 ? 1 - clamp((kick - 0.05) / 1.05) ** 0.7 : 0; aim.jolt *= Math.exp(-5 * dt); aim.mgKick *= Math.exp(-26 * dt);
      if (s.reload > 0) { s.reload = Math.max(0, s.reload - dt); const f = 1 - s.reload / s.whole; for (const [n, at] of [[1, 0.22], [2, 0.7], [3, 1]]) if (s.stage < n && f >= at) { s.stage = n; on.reload(n); } }
      if (go && inp.fire && s.reload <= 0 && (!held || inp.fire === 2)) fire(); held = !!inp.fire && s.reload > 0 ? held : !!inp.fire; if (!inp.fire) held = false;
      const mg = !!(go && inp.mg); if (mg !== s.firing) { s.firing = mg; on.mg(mg); } if (mg) { s.mgT -= dt; while (s.mgT <= 0) { s.mgT += 1 / C.mgRate; rattle(); } } else s.mgT = Math.max(0, s.mgT - dt);
      if (frame % 2 || s.shells.some((q) => q.live) || dt > 0.03) { tank.muzzle(P, N); const h = trace(P, N, 260, C.shellSpeed); s.land.set(h.x, h.y, h.z); s.far = h.t; s.onto = h.kind; const mp = Math.atan2(h.y - (P.y + 1), Math.max(6, h.t + 6)); aim.mgPitch = clamp(mp - tilt(aim.yaw), -0.35, 0.6); }
      fly(dt); junk.burning(dt, (x, y, z, k, size) => fx.burning(x, y, z, k, size, dt));
    },
    // pointing ahead, loaded, nothing in the air
    reset() { was = d.yaw; lean = tilt(0); aim.yaw = aim.pitch = aim.recoil = s.vy = s.vp = look.yaw = look.pitch = s.reload = 0; s.gy = d.yaw; s.gp = 0; s.kickT = 9; for (const q of s.shells) { q.live = false; q.mesh.visible = false; } if (s.firing) { s.firing = false; on.mg(false); } },
    // out of the gun view: look where the gun does
    behind() { look.yaw = aim.yaw; look.pitch = 0; s.idle = 0; },
    tie() { aim.bow = true; try { localStorage.removeItem(SAVE); } catch { /* private mode */ } },
  };
}
