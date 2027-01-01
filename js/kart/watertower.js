// Go-kart test: the town's water tower. A round steel tank on four long legs, with a ladder, a walkway and the town's name on it.
// Each leg takes two shells, or one good hit from something heavy. When two legs next to each other have gone it leans, groans and
// comes down that way in about two seconds, and everything that was in it goes on in the same direction (flood.js).
import * as THREE from 'three';
import * as W from './world.js';
import { Parts, canvasTex, place } from './mesh.js';
import { tower as AT, TOWN } from './sites.js';
import { buildFlood } from './flood.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
// which two legs make a side, and which way that side is: +z, -x, -z, +x. (South is the houses, west the woods, north the creek, east the road)
const CORNER = [[1, 1], [-1, 1], [-1, -1], [1, -1]], SIDES = [[0, 1, 0, 1], [1, 2, -1, 0], [2, 3, 0, -1], [3, 0, 1, 0]], CUT = 5;
export const WAYS = { 'Towards the houses': 0, 'Towards the woods': 1, 'Towards the creek': 2, 'Towards the road': 3 };

export function buildTower(scene, { phone, mat, fx, d, houses, on }) {
  const y0 = W.lieOf(AT.x, AT.z), root = new THREE.Group(), body = new THREE.Group(), E = new THREE.Euler(), Q = new THREE.Quaternion(), A = V(0, 0, 0), st = { legs: [], dir: null, ang: 0, v: 0, fallen: false, shake: 0, lean: [0, 0], at: [0, 0], t: 0 }; root.add(body); scene.add(root);
  const corner = (i, y) => { const k = lerp(AT.foot, AT.top, y / AT.tank); return V(CORNER[i][0] * k, y, CORNER[i][1] * k); }, beam = (P, a, b, w, c) => { const m = a.clone().add(b).multiplyScalar(0.5), l = a.distanceTo(b); Q.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); P.add(new THREE.BoxGeometry(w, l, w), c, new THREE.Matrix4().compose(m, Q, V(1, 1, 1))); };
  const ST = '#b9c6c8', DK = '#8d9da0', T = AT.tank, R = AT.r, Hh = AT.h, n = phone ? 20 : 30, P = new Parts();
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; beam(P, corner(i, CUT), corner(i, T + 0.4), 0.42, ST); for (const [a, b] of [[CUT, 9.6], [9.6, 14.2], [14.2, T]]) { beam(P, corner(i, a), corner(j, a), 0.2, ST); beam(P, corner(i, a), corner(j, b), 0.09, DK); beam(P, corner(j, a), corner(i, b), 0.09, DK); } }
  P.cyl(0.42, 0.42, T - 0.3, ST, [0, T / 2, 0], 10);                            // the pipe up the middle
  { const a = corner(1, 0.4), b = corner(1, T + 0.6), out = V(-0.34, 0, 0.34); for (const s of [-1, 1]) { const o = out.clone().add(V(s * 0.2, 0, s * 0.2)); beam(P, a.clone().add(o), b.clone().add(o), 0.06, DK); } for (let k = 0; k < 38; k++) { const m = a.clone().lerp(b, k / 38).add(out); P.box(0.5, 0.045, 0.045, DK, [m.x, m.y, m.z, 0, -Math.PI / 4, 0]); } }
  // the walkway round it
  P.add(new THREE.RingGeometry(R - 0.1, R + 1.05, n).rotateX(-Math.PI / 2), DK, [0, T + 0.62, 0]); P.add(new THREE.RingGeometry(R - 0.1, R + 1.05, n).rotateX(Math.PI / 2), DK, [0, T + 0.56, 0]); for (const y of [1.1, 1.55]) P.add(new THREE.TorusGeometry(R + 1, 0.035, 4, n).rotateX(Math.PI / 2), ST, [0, T + y, 0]); for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; P.box(0.05, 1, 0.05, ST, [Math.cos(a) * (R + 1), T + 1.08, Math.sin(a) * (R + 1)]); }
  body.add(P.mesh(mat));
  // the tank itself, and its name, twice round
  const tank = new THREE.Group(); body.add(tank); { const q = new Parts(), dome = new THREE.SphereGeometry(R, n, 6, 0, TAU, Math.PI / 2, Math.PI / 2); dome.scale(1, 0.42, 1); q.add(dome, '#a7bcc0', [0, T + 0.62, 0]); q.add(new THREE.ConeGeometry(R + 0.22, 2.5, n), '#c0412f', [0, T + 0.6 + Hh + 1.25, 0]); q.ball(0.34, '#e8e2d2', [0, T + Hh + 3.1, 0], 1); for (const y of [0.62, Hh + 0.5]) q.cyl(R + 0.07, R + 0.07, 0.22, '#93a9ad', [0, T + y, 0], n); tank.add(q.mesh(mat)); }
  const face = canvasTex(2048, 420, (g, w, h) => { g.fillStyle = '#cfdcdc'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0412f'; g.fillRect(0, 26, w, 16); g.fillRect(0, h - 42, w, 16); g.strokeStyle = 'rgba(80,100,104,.3)'; g.lineWidth = 3; for (let x = 0; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let k = 0; k < 26; k++) { const x = (k * 397) % w, l = 40 + (k * 71) % 130, q = g.createLinearGradient(0, h - 30, 0, h - 30 - l); q.addColorStop(0, 'rgba(140,84,40,.0)'); q.addColorStop(0.5, 'rgba(140,84,40,.32)'); q.addColorStop(1, 'rgba(140,84,40,0)'); g.fillStyle = q; g.fillRect(x, h - 30 - l, 9, l); } g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [w * 0.25, w * 0.75]) { g.fillStyle = '#21486b'; g.font = '900 138px "Alfa Slab One", Impact, sans-serif'; g.fillText(TOWN.split(' ')[0], x, 142, 860); g.fillText(TOWN.split(' ')[1], x, 268, 860); g.fillStyle = '#c0412f'; g.font = '900 34px Impact, sans-serif'; g.fillText('IT IS NEITHER. SORRY.', x, 348, 700); } });
  const skin = new THREE.MeshLambertMaterial({ map: face }), shell = new THREE.Mesh(new THREE.CylinderGeometry(R, R, Hh, n, 1, true), skin); shell.position.y = T + 0.6 + Hh / 2; shell.rotation.y = 0.9; shell.castShadow = true; tank.add(shell);
  // the four legs below the first cross-beam: whole, bent, gone
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, mk = (fn) => { const q = new Parts(); fn(q); const m = q.mesh(mat); body.add(m); return m; }, a = corner(i, -0.3), b = corner(i, CUT), mid = a.clone().lerp(b, 0.55).add(V(CORNER[i][0] * -0.8, 0, CORNER[i][1] * 0.5));
    const m = mk((q) => beam(q, a, b, 0.46, ST)), bent = mk((q) => { beam(q, a, mid, 0.46, DK); beam(q, mid, b, 0.46, DK); q.ball(0.42, '#3b3531', [mid.x, mid.y, mid.z], 0); }), cross = mk((q) => { beam(q, corner(i, 0.5), corner(j, CUT), 0.09, DK); beam(q, corner(j, 0.5), corner(i, CUT), 0.09, DK); }); bent.visible = false;
    const o = { i, n: 0, up: true, m, bent, cross, x: AT.x + CORNER[i][0] * AT.foot, z: AT.z + CORNER[i][1] * AT.foot }; o.c = W.circleCollider(o.x, o.z, 0.55, 'metal', y0 + CUT + 2); o.c.g = { kind: 'town', o, get gone() { return !o.up || st.fallen; } }; st.legs.push(o);
  }
  { const q = new Parts(); for (const c of CORNER) q.box(1.9, 1.3, 1.9, '#b9b3a6', [AT.x + c[0] * (AT.foot + 0.1), W.lieOf(AT.x + c[0] * AT.foot, AT.z + c[1] * AT.foot) - 0.25, AT.z + c[1] * (AT.foot + 0.1)]); root.add(q.mesh(mat)); }
  const belly = { g: { kind: 'town', tank: true } };
  // what is left of the tank: split open, flat on one side. Three lumps you cannot drive through
  const wreck = (() => { const q = new Parts(), g = new THREE.CylinderGeometry(R, R, Hh, n, 5, true, 0.5, TAU - 1.3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(y * 2.1 + x * 0.8) + 0.09 * Math.sin(z * 2.7); p.setXYZ(i, x * k * 1.12, y * (1 + 0.05 * Math.sin(x)), z * k); } g.computeVertexNormals(); q.add(g, '#c3d0d0', [0, 0, 0, Math.PI / 2, 0, 0]); q.add(g.clone().scale(0.93, 0.98, 0.93), '#6c5b4c', [0, 0, 0, Math.PI / 2, 0, 0]); q.add(new THREE.ConeGeometry(R + 0.3, 1.9, n, 2, true), '#c0412f', [2.6, -1.4, Hh * 0.5 + 3.2, 1.9, 0.5, 0.3]); return q.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); })(); wreck.visible = false; scene.add(wreck);
  const lumps = [0, 1, 2].map(() => { const c = W.circleCollider(0, -9999, 2.7, 'metal', -99); c.g = { kind: 'town', lump: true, get gone() { return !st.fallen; } }; return c; });
  const flood = buildFlood(scene, { phone, ground: W.lieOf, walls: (x, z) => houses.list.some((h) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1), fx, on });

  function hurt(o, how, by) {
    if (st.dir || !o.up) return; o.n += how; st.shake = 1.2; const near = o.n < 2; on.leg(o, near, by); fx.scrap(o.x, y0 + 1.6, o.z, 0, 0, near ? 5 : 12); if (near) { o.m.visible = false; o.bent.visible = true; st.lean = [st.lean[0] + CORNER[o.i][0] * 0.006, st.lean[1] + CORNER[o.i][1] * 0.006]; return; }
    o.up = false; o.m.visible = o.bent.visible = o.cross.visible = false; st.legs[(o.i + 3) % 4].cross.visible = false; st.lean = [st.lean[0] + CORNER[o.i][0] * 0.024, st.lean[1] + CORNER[o.i][1] * 0.024];
    const k = SIDES.findIndex(([a, b]) => !st.legs[a].up && !st.legs[b].up); if (k >= 0) go(k, by);
  }
  function go(k, by = null) { if (st.dir) return; const [a, b, sx, sz] = SIDES[k]; for (const i of [a, b]) { const o = st.legs[i]; o.up = false; o.m.visible = false; o.bent.visible = true; o.cross.visible = false; } Object.assign(st, { dir: SIDES[k], side: k, ang: Math.hypot(...st.at) + 0.035, v: 0.12, t: 0, by }); const [x, z] = far(AT.tank + Hh * 0.5 + AT.foot); flood.aim(x, z, sx, sz); on.going(by, sx, sz); }
  const far = (l) => [AT.x + st.dir[2] * l, AT.z + st.dir[3] * l];
  const lay = () => { const [, , sx, sz] = st.dir; Q.setFromAxisAngle(A.set(sz, 0, -sx), st.ang); const px = AT.x + sx * AT.foot, pz = AT.z + sz * AT.foot; body.quaternion.copy(Q); body.position.set(AT.x - px, 0, AT.z - pz).applyQuaternion(Q); body.position.x += px; body.position.y += y0; body.position.z += pz; };
  function landed() {
    st.fallen = true; const [, , sx, sz] = st.dir, [x, z] = far(AT.foot + T + Hh * 0.55), y = W.lieOf(x, z); tank.visible = false; wreck.visible = true; wreck.position.set(x, y + R * 0.52, z); wreck.rotation.set(0, Math.atan2(sx, sz), 0); wreck.scale.set(1, 0.6, 1); lumps.forEach((c, i) => { const [X, Z] = far(AT.foot + T + 0.8 + i * 2.6); W.moveCollider(c, X, Z); c.top = y + 3.4; });
    for (let l = 3; l < AT.foot + T + Hh; l += 3) { const [X, Z] = far(l); on.under(X, Z, l > T ? R + 0.6 : 2.6, sx, sz); fx.burst(X, W.lieOf(X, Z) + 0.3, Z, 1, 8); } for (let k = 0; k < 12; k++) { const a = Math.random() * TAU; fx.splash(x + Math.cos(a) * 4, y + 1, z + Math.sin(a) * 4, sx * 8 + Math.cos(a) * 6, sz * 8 + Math.sin(a) * 6, 16); }
    { const [X, Z] = far(AT.foot + T + Hh + 5); on.under(X, Z, R, sx, sz); } flood.start(x + sx * 4, z + sz * 4, sx, sz); on.down(st.by, x, y, z, sx, sz);
  }
  const api = {
    at: AT, st, root, flood, body, wreck, topple: (k, by) => go(k, by),
    // is something at x, y, z in the tank, up there? (a shell going past asks)
    probe(x, y, z) { if (st.dir || y < y0 + T - 0.6 || y > y0 + T + Hh + 2 || Math.abs(x - AT.x) > R + 0.4 || Math.abs(z - AT.z) > R + 0.4) return null; const l = Math.hypot(x - AT.x, z - AT.z); return l > R + 0.4 ? null : { kind: 'thing', what: 'metal', c: belly, nx: (x - AT.x) / (l || 1), nz: (z - AT.z) / (l || 1) }; },
    // one that went off at the foot of a leg
    near(x, y, z) { if (y > y0 + 7) return; for (const o of st.legs) if (o.up && Math.hypot(o.x - x, o.z - z) < 2.4) return hurt(o, 1, d); },
    // a shell on a leg, or on the tank
    shell(g) { if (g.tank || g.lump) return on.ping(g.tank); hurt(g.o, 1, d); },
    // somebody drove into it. true = through
    ram(g, h, s) { if (g.gone) return true; if (this.hard) return false; const v = -(s.vx * h.nx + s.vz * h.nz); if (g.lump || g.tank) return false; if (!s.big || v < 8.5) return false; hurt(g.o, 2, s); s.vx *= 0.72; s.vz *= 0.72; return true; },
    update(dt, cam, sees, storm, all) {
      st.t += dt; root.visible = Math.hypot(AT.x - cam.x, AT.z - cam.z) < sees + 34; if (st.up) { const u = st.up; u.t += dt / u.secs; const k = Math.min(1, u.t), b = k - 1, e = k < 0.5 ? 2 * k * k * 0.9 : 1 + 2.2 * b * b * b + 1.15 * b * b; st.ang = u.a * (1 - Math.min(1.05, e)); lay(); flood.update(dt, all); if (k >= 1) { st.up = null; api.restore(); on.stood?.(); } return; } if (st.fallen) wreck.visible = root.visible; flood.update(dt, all); if (st.fallen) return;
      const S = storm?.S; if (!st.dir && storm?.alive && S.ef >= 3) { const x = AT.x - S.x, z = AT.z - S.z; if (Math.hypot(x, z) < S.r + 2) { const wx = z, wz = -x, k = SIDES.reduce((b, q, i) => (q[2] * wx + q[3] * wz > SIDES[b][2] * wx + SIDES[b][3] * wz ? i : b), 0); go(k, null); } }
      if (!st.dir) { st.shake = Math.max(0, st.shake - dt); const k = st.shake * 0.006 * Math.sin(st.t * 31), e = 1 - Math.exp(-3 * dt); st.at[0] += (st.lean[0] - st.at[0]) * e; st.at[1] += (st.lean[1] - st.at[1]) * e; body.position.set(AT.x, y0, AT.z); body.quaternion.setFromEuler(E.set(st.at[1] + k, 0, -st.at[0] + k)); return; }
      const [, , sx, sz] = st.dir, L = AT.foot + T + Hh * 0.5, [x, z] = far(L), end = Math.PI / 2 + Math.atan2(y0 - W.lieOf(x, z), L - AT.foot); st.v += (0.22 + 2.35 * Math.sin(st.ang)) * dt; st.ang += st.v * dt; const down = st.ang >= end; if (down) st.ang = end;
      lay(); if (down) landed();
    },
    // it picks itself up (putback.js): the water goes wherever water goes
    rise(secs = 2.2) { if (!st.dir) { api.restore(); return 0; } if (st.up) return secs; flood.stop(); if (st.fallen) { st.fallen = false; tank.visible = true; wreck.visible = false; for (const c of lumps) W.moveCollider(c, 0, -9999); } st.up = { t: 0, secs, a: st.ang }; return secs; },
    restore() { st.up = null; flood.stop(); if (!st.dir && !st.legs.some((o) => o.n)) return 0; for (const o of st.legs) { o.n = 0; o.up = true; o.m.visible = o.cross.visible = true; o.bent.visible = false; } for (const c of lumps) W.moveCollider(c, 0, -9999); Object.assign(st, { dir: null, ang: 0, v: 0, fallen: false, lean: [0, 0], at: [0, 0], shake: 0 }); tank.visible = true; wreck.visible = false; return 1; },
  };
  return api;
}
