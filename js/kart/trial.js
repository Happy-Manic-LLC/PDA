// Go-kart test: what there is to do at THE BOTTLENECK (raceway.js): laps against the clock and two ghosts (your own best lap, and
// DIOKO, who is faulty even dead), drift zones, the slalom, the stunt yard and the pit box. The kart, the monster truck and the tank
// each have a book of their own: best lap, ghost, medal, drift and stunt scores. Bests are kept in this browser.
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';
import * as W from './raceway.js';

import { drop, game, onSwitch, read, write } from './store.js';

const KEY = 'pda.kart.bottleneck', HZ = 12, { line, M, K, STEP = 0.8 } = W, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), near0 = (a) => Math.atan2(Math.sin(a), Math.cos(a)), r5 = (v) => Math.round(v / 5) * 5, any = (l, or) => (l?.length ? l[(Math.random() * l.length) | 0] : or);
export const clock = (t) => `${Math.floor(t / 60)}:${(Math.floor(t * 100) / 100 % 60).toFixed(2).padStart(5, '0')}`;
export const RIDES = ['kart', 'truck', 'tank']; const blank = () => ({ best: 0, medal: 0, stunt: 0, drift: {}, wall: 0, ghost: null, slalom: 0, beat: 0, cones: 0 });
const MEDALS = ['', 'BRONZE', 'SILVER', 'GOLD'], TINT = ['', '#e0955a', '#dfe6ec', '#ffd23a'];

// how a kart in a hurry goes round: where it is at every moment of a lap, as fast as the bends let it, jumps and all
function racingLap() {
  const v = [], y = [], t = [0], turn = (i) => { const a = line[(i - 3 + M) % M], b = line[(i + 3) % M]; return Math.abs(Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz)) / (6 * STEP); };
  for (let i = 0; i < M; i++) { const p = line[i], k = turn(i); v.push(Math.min(16, Math.sqrt(9 / Math.max(0.01, k)))); y.push(W.heightR(p.x, p.z, i >= K.bridge && i <= K.bridgeEnd ? 99 : -99)); }
  for (let n = 0; n < 2; n++) { for (let i = 0; i < M; i++) { const q = (i + 1) % M; v[q] = Math.min(v[q], Math.sqrt(v[i] ** 2 + 2 * 6 * STEP)); } for (let i = M; i--;) { const q = (i + 1) % M; v[i] = Math.min(v[i], Math.sqrt(v[q] ** 2 + 2 * 9 * STEP)); } }
  { let h = y[0], up = 0; for (let i = 1; i < M; i++) { const dt = STEP / v[i], g = y[i]; h += up * dt; up -= 15 * dt; if (h <= g) { up = clamp((g - y[i - 1]) / dt, -4, 6); h = g; } y[i] = h; } }
  for (let i = 0; i < M; i++) t.push(t[i] + STEP / v[i]); return { y, t, all: t[M] };
}

export function buildTrial(scene, { T, d, bodies, bottle, turbo, props, junk, el, words = {}, phone, on }) {
  // (the kart's book is the outside of it, as it always was; the other two are inside)
  const save = {}, load = onSwitch(() => { let p = {}; try { p = JSON.parse(read(KEY) || '{}') || {}; } catch { /* private mode */ } Object.assign(save, blank(), p, { truck: { ...blank(), ...p.truck }, tank: { ...blank(), ...p.tank } }); }); load();
  const who = () => (d.tank ? 'tank' : d.big ? 'truck' : 'kart'), book = (v = who()) => (v === 'kart' ? save : save[v]), pace = (v = who()) => (v === 'kart' ? T.race : T.race[v]), medal = (m, v = who()) => MEDALS[m] + (v === 'tank' ? ' TANK TIME' : '');
  const keep = () => { try { write(KEY, JSON.stringify(save)); } catch { /* private mode, or full */ } };
  const s = { on: false, t: 0, lap: 0, set: 0, next: 0, last: 0, i: 0, off: 0, was: null, note: '', noteT: 0, lights: 0, green: 0, pit: 0, paid: { kart: 0, truck: 0, tank: 0 }, who: who(), welcomed: false }, rec = [], big = el.querySelector('b'), sub = el.querySelector('span'), low = el.querySelector('i'); let shown = '', recAt = 0, time = 0;
  const R = () => T.race, medalOf = (t, v = who()) => { const q = pace(v); return !t ? 0 : t <= q.gold ? 3 : t <= q.silver ? 2 : t <= q.bronze ? 1 : 0; }, tell = (a, secs = 2.2) => { s.note = a; s.noteT = secs; }, say = (k, or) => on.shout(...any(words[who()]?.[k] || words[k], or));

  // ---------------------------------------------------------------- the ghosts
  const lap = racingLap(), see = (color, opacity) => new THREE.MeshLambertMaterial({ color, transparent: true, opacity, emissive: color, emissiveIntensity: 0.35, depthWrite: true });
  function ghostOf(body, color, opacity) { const m = see(color, opacity), g = body.clone(true), out = []; g.traverse((o) => { if (o.isMesh) { o.material = m; o.castShadow = o.receiveShadow = false; } else if (o.isPoints || o.isLine || o.isSprite || o.isLight) out.push(o); }); for (const o of out) o.removeFromParent(); const root = new THREE.Group(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.visible = true; root.add(g); root.visible = false; scene.add(root); return { root, m, base: opacity }; }
  let his = null; const mines = {}, D = { t: 0, on: false, faults: [], f: null, seen: 0, yaw: 0 };
  function makeGhosts() {
    const v = who(); mines[v] ||= ghostOf(bodies[v], { kart: '#bfe6ff', truck: '#ffe08a', tank: '#b9f0b0' }[v], 0.36); if (his) return; his = ghostOf(bodies.kart, '#ff5fb0', 0.6);
    // his head: a clown's, badly fitted
    const P = new Parts(); P.ball(0.25, '#ffd9e6', [0, 1.16, -0.22], 2); P.ball(0.085, '#ff2a2a', [0, 1.15, 0.05], 1); for (const q of [-1, 1]) { P.ball(0.16, '#ff3f9a', [q * 0.26, 1.24, -0.27], 1); P.ball(0.11, '#ff3f9a', [q * 0.2, 1.38, -0.3], 1); P.ball(0.06, '#ffffff', [q * 0.095, 1.24, -0.02], 1); P.ball(0.03, '#101014', [q * 0.095, 1.24, 0.035], 1); } P.box(0.2, 0.035, 0.03, '#c3101a', [0, 1.04, -0.005, 0, 0, 0.12]); P.cyl(0.02, 0.13, 0.3, '#ffd23a', [0.05, 1.52, -0.24, 0, 0, -0.25], 8); P.cyl(0.18, 0.23, 0.44, '#ff5fb0', [0, 0.76, -0.24], 8);
    his.head = P.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }), { cast: false }); his.head.geometry.translate(0, 0, 0.24); his.head.position.z = -0.24; his.root.add(his.head);
    const t = canvasTex(256, 96, (g) => { g.clearRect(0, 0, 256, 96); g.fillStyle = 'rgba(16,18,22,.85)'; g.fillRect(4, 10, 248, 76); g.strokeStyle = '#ff5fb0'; g.lineWidth = 5; g.strokeRect(4, 10, 248, 76); g.fillStyle = '#fff'; g.font = '900 34px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.fillText('LOADING…', 128, 52); g.fillStyle = '#50303f'; g.fillRect(24, 62, 208, 12); g.fillStyle = '#ff5fb0'; g.fillRect(24, 62, 121, 12); });
    his.load = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); his.load.scale.set(1.9, 0.71, 1); his.load.position.set(0, 2.25, 0); his.load.visible = false; his.root.add(his.load);
  }
  const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion();
  function launchDioko() {
    D.t = 0; D.on = true; D.f = null; const n = 1 + (Math.random() < 0.65 ? 1 : 0) + (Math.random() < 0.35 ? 1 : 0), all = pace().dioko; D.faults = Array.from({ length: n }, (_, k) => ({ at: all * (0.12 + (k + 0.2 + Math.random() * 0.6) * 0.78 / n), kind: ['load', 'back', 'clip'][(Math.random() * 3) | 0], side: Math.random() < 0.5 ? -1 : 1 }));
  }
  function dioko(dt) {
    const show = D.on && R().ghostD && !game.truck; his.root.visible = show; if (!show) return; const all = pace().dioko; let side = 0, back = false; const f = D.f;
    if (f) { f.t += dt; const len = { load: 2.4, back: 1.5, clip: 2.8 }[f.kind]; if (f.kind === 'load') { /* nothing. LOADING */ } else if (f.kind === 'back') { D.t -= dt * 0.9; back = true; } else { D.t += dt; side = Math.sin(f.t / len * Math.PI) * 8.5 * f.side; } if (f.t >= len) D.f = null; }
    else { D.t += dt; if (D.faults.length && D.t > D.faults[0].at) { D.f = { ...D.faults.shift(), t: 0 }; if (Math.hypot(his.root.position.x - d.x, his.root.position.z - d.z) < 45) on.glitch?.(D.f.kind); } }
    if (D.t >= all) { if (!D.done) { D.done = true; } }
    const at = clamp(D.t / all, 0, 0.99999) * lap.all; let a = 0, b = M; while (b - a > 1) { const m = (a + b) >> 1; if (lap.t[m] <= at) a = m; else b = m; } const u = (at - lap.t[a]) / (lap.t[a + 1] - lap.t[a]), p = line[a], q = line[(a + 1) % M], y = lap.y[a] + (lap.y[(a + 1) % M] - lap.y[a]) * u, x = p.x + (q.x - p.x) * u - p.tz * side, z = p.z + (q.z - p.z) * u + p.tx * side;
    const want = Math.atan2(p.tx, p.tz) + (back ? Math.PI : 0); D.yaw += near0(want - D.yaw) * Math.min(1, dt * (back ? 14 : 9)); his.root.position.set(x, side ? Math.max(y, W.heightR(x, z, y > 2 ? 99 : -99)) : y, z); his.root.quaternion.setFromEuler(E.set(-Math.atan2(lap.y[(a + 1) % M] - lap.y[a], STEP) * (back ? -1 : 1), D.yaw, 0));
    const close = clamp((Math.hypot(x - d.x, z - d.z) - 1.5) / 4, 0.25, 1), bad = f ? (Math.sin(time * 53) > 0.2 ? 0.45 : 1) : 1; his.m.opacity = his.base * close * bad; his.head.material.opacity = 0.9 * close * bad; his.load.visible = f?.kind === 'load'; his.head.rotation.y = f?.kind === 'load' ? time * 9 : 0; if (D.done) { D.gone = (D.gone || 0) + dt; if (D.gone > 1.2) his.root.visible = false; }
  }
  function mineAt(t) {
    const mine = mines[s.who], b0 = book(s.who), g = b0.ghost, n = g ? g.length / 7 : 0, show = s.on && R().ghostMe && n > 4; mine.root.visible = show; if (!show) return; const k = Math.min(t * HZ, n - 1.001), i = Math.floor(k), u = k - i, a = i * 7, b = a + 7, L = (o) => (g[a + o] + (g[b + o] - g[a + o]) * u) / 100;
    mine.root.position.set(L(0), L(1), L(2)); mine.root.quaternion.set(g[a + 3], g[a + 4], g[a + 5], g[a + 6]).normalize().slerp(Q.set(g[b + 3], g[b + 4], g[b + 5], g[b + 6]).normalize(), u); mine.m.opacity = mine.base * clamp((Math.hypot(mine.root.position.x - d.x, mine.root.position.z - d.z) - 1.2) / 4, 0.12, 1); if (t > b0.best + 0.8) mine.root.visible = false;
  }

  // ---------------------------------------------------------------- the laps
  function begin(over) { s.on = true; s.t = over; s.next = 0; rec.length = 0; recAt = 0; D.done = false; D.gone = 0; makeGhosts(); launchDioko(); }
  function finish(t) {
    s.last = last[who()] = t; s.lap++; s.set = s.set ? Math.min(s.set, t) : t; const v = who(), B = book(v), m = medalOf(t, v), first = !B.best, best = first || t < B.best, beat = R().ghostD && !game.truck && D.on && !D.done && D.t < pace(v).dioko, over = s.lap >= 3; let a, b;
    if (best) { B.best = t; B.ghost = rec.slice(); } if (m > B.medal) B.medal = m; if (beat) B.beat++; keep();
    if (m > s.paid[v]) { const pay = [0, 2000, 4000, 8000]; on.run('medal', pay[m] - pay[s.paid[v]], v === 'tank' ? medal(m, v) : `${MEDALS[m]} LAP`, m, v); s.paid[v] = m; }
    if (v === 'truck' && save.best && t < save.best) on.run('beatkart', 0, '');
    if (beat) { on.run('beat', 1500, 'BEAT THE GHOST'); } else on.run('lap', 300, 'LAP');
    const W0 = words[v] || {}; if (first) [a, b] = any(W0.first || words.first, ['A LAP!', 'IT COUNTS. BARELY.']); else if (m === 3) [a, b] = any(W0.gold || words.gold, ['GOLD!', 'MANAGEMENT IS FURIOUS']); else if (best) [a, b] = any(W0.best || words.best, ['NEW BEST!', 'THE GHOST IS YOU NOW']); else if (beat) [a, b] = any(words.beat, ['BEAT THE GHOST', 'IT WAS LOADING']); else if (over) [a, b] = any(words.over, ['THREE LAPS', 'GO AGAIN']); else { a = clock(t); b = any(W0.lap || words.lap, 'THAT WAS A LAP, TECHNICALLY'); }
    on.shout(a, `${a === clock(t) ? '' : clock(t) + '. '}${b}`); tell(over ? `3 LAPS. BEST ${clock(s.set)}` : m ? medal(m, v) : beat ? 'YOU BEAT THE GHOST' : `LAP ${s.lap} OF 3`, 4); on.lap(m, best, beat); if (over) { s.lap = 0; s.set = 0; }
  }
  let dirty = false; const stop = () => { s.on = false; s.t = s.lap = s.set = s.next = 0; D.on = false; for (const v in mines) mines[v].root.visible = false; if (his) his.root.visible = false; if (dirty) { dirty = false; keep(); } };
  // where on the track the kart is: near where it was, or, when it has been somewhere else, wherever fits the way it is going
  function find() {
    let best = 1e9, i = s.i; const go = (a, b, lost) => { for (let k = a; k <= b; k++) { const j = ((k % M) + M) % M, p = line[j], q = Math.hypot(p.x - d.x, p.z - d.z) + (lost ? (1 - (p.tx * Math.sin(d.yaw) + p.tz * Math.cos(d.yaw))) * 4 : 0); if (q < best) { best = q; i = j; } } }; go(s.i - 10, s.i + 16); if (best > 12) { best = 1e9; go(0, M - 1, true); }
    const p = line[i]; s.i = i; s.off = -(d.x - p.x) * p.tz + (d.z - p.z) * p.tx; s.near = Math.abs(s.off) < p.hw + 1.6 && best < p.hw + 4;
  }

  // ---------------------------------------------------------------- drift zones, the slalom
  const Z = { z: null, pts: 0 }, SL = { on: false, hit: 0, ok: true, side: 0, n: 0 }, mids = W.cones.filter((c) => c.gate !== undefined).map((c) => ({ i: c.i, o: -(c.x - line[c.i].x) * line[c.i].tz + (c.z - line[c.i].z) * line[c.i].tx }));
  function zones(dt) {
    const B = book(), z = s.near ? W.zones.find((q) => (q.a <= s.i && s.i <= q.b)) : null; if (Z.z && z !== Z.z) { const p = r5(Z.pts), was = B.drift[Z.z.name] || 0; if (p > 60) { on.run('drift', p, Z.z.name); const top = p > was; if (top) { B.drift[Z.z.name] = p; keep(); if (was) on.good(0.5); } tell(`${Z.z.name}: ${p.toLocaleString('en-US')}${top && was ? '. BEST' : ''}`, 2.6); } Z.pts = 0; } Z.z = z; if (!z) return;
    // (the tank goes sideways, or spins round while it slides along: either will do)
    const b = d.tank ? Math.max(Math.min(1.4, Math.abs(near0(Math.atan2(d.vx, d.vz) - d.yaw))), Math.min(0.9, Math.abs(d.w) * 0.4)) : Math.abs(d.beta); if (!d.air && d.speed > 3.5 && b > 0.16) Z.pts += 1100 * Math.min(1, b / 0.9) * Math.min(1.5, d.speed / 9) * (d.hand ? 1.15 : 1) * R().drift * dt; if (Z.pts > 5) tell(`${z.name}: ${r5(Z.pts).toLocaleString('en-US')}`, 0.4);
  }
  function slalom(was) {
    const a = K.slalom - 6, b = K.slalomEnd + 6, i = s.i; if (!SL.on) { if (was < a && i >= a && i < a + 8 && s.near) Object.assign(SL, { on: true, hit: 0, ok: true, side: 0, n: 0 }); return; }
    if (i < a - 3 || i > b + 12) { SL.on = false; return; } for (const c of mids) if (was < c.i && i >= c.i) { const q = Math.sign(s.off - c.o) || 1; if (SL.side && q === SL.side || Math.abs(s.off) > line[c.i].hw + 0.3) SL.ok = false; SL.side = q; SL.n++; }
    if (i >= b) { SL.on = false; if (SL.hit) { tell(d.big ? `${SL.hit} CONE${SL.hit > 1 ? 'S' : ''} FLATTENED. ${book().cones} SO FAR` : `${SL.hit} CONE${SL.hit > 1 ? 'S' : ''} DOWN`, 2.6); return; } if (SL.ok && SL.n >= mids.length) { book().slalom++; keep(); on.run('slalom', 1000, 'CLEAN SLALOM'); say('slalom', ['CLEAN SLALOM', 'THE CONES SAY THANKS']); on.good(1); } else if (SL.n) tell('CLEAN, BUT YOU WENT AROUND', 2.6); }
  }

  // ---------------------------------------------------------------- the stunt yard: tricks in a row, times how many
  const C = { pts: 0, n: 0, left: 0 }, A = { on: false, t: 0, yaw: 0, spin: 0, cars: new Set() }, Y = W.YARD; let hit = 0, donut = 0;
  const mult = () => Math.min(5, 1 + (C.n >> 1)), inYard = () => { const { u, v } = W.uv(d.x, d.z); return u > Y.u0 - 4 && u < Y.u1 + 4 && v > Y.v0 - 4 && v < Y.v1 + 4; };
  function stunt(name, pts, count = true) { C.pts += pts; if (count) C.n++; C.left = 2.6; C.name = name; on.run('stunt', pts, name); tell(`${name}. ${r5(C.pts).toLocaleString('en-US')} x${mult()}`, 2.4); }
  function bank() { if (!C.n) return; const B = book(s.who), sum = r5(C.pts * mult()), top = sum > B.stunt; if (top) { B.stunt = sum; keep(); } tell(`STUNTS: ${sum.toLocaleString('en-US')}${top ? '. BEST' : ` (BEST ${B.stunt.toLocaleString('en-US')})`}`, 3.4); if (sum >= 2500) { on.good(1); say('stunt', ['SHOW-OFF', 'SOMEBODY CLAPPED']); } else if (sum > 900) on.good(0.5); C.pts = C.n = C.left = 0; }
  function yard(dt) {
    const here = inYard();
    if (d.air && !d.ride) { if (!A.on) { A.on = true; A.t = A.spin = A.flip = 0; A.yaw = d.yaw; A.cars.clear(); A.here = here; } A.t += dt; A.spin += near0(d.yaw - A.yaw); if (d.big) A.flip = Math.max(A.flip, Math.abs(d.spinP || 0), Math.abs(d.spinR || 0)); A.yaw = d.yaw; if (here && C.n) C.left = Math.max(C.left, 1.5); for (const c of junk.list) if (c.spot.race && !A.cars.has(c) && Math.abs(d.x - c.x) < 1.6 && Math.abs(d.z - c.z) < 2.6 && d.y > c.y + 0.5) A.cars.add(c); }
    else if (A.on) {
      A.on = false; if (A.here && !d.ride && A.t > 0.3) { stunt(A.t > 0.9 ? 'BIG AIR' : 'AIR', A.t * A.t * 500); const n = Math.floor((Math.abs(A.spin) + 0.6) / Math.PI); if (n > 0) stunt(`${n * 180} SPIN`, n * n * 300); const f = Math.floor((A.flip + 0.9) / 6.2832); if (f > 0) stunt(f > 1 ? `${f} FLIPS` : 'FLIP', f * f * 1200); if (A.cars.size) stunt(A.cars.size > 1 ? `${A.cars.size} CARS` : 'CAR HOP', A.cars.size * 200); if (hit > 5) stunt('BIG LANDING', 200); }
      const P = W.pond, u = (d.x - P.x) * P.tx + (d.z - P.z) * P.tz; if (A.t > 0.45 && u > P.l * 0.4 && u < 16 && Math.abs(s.off) < 6 && s.near) { on.run('pond', 400, 'OVER THE POND'); tell('OVER THE POND', 2); on.good(0.5); }
    }
    hit = 0; const c = Y.circle; if (here && !d.air && d.speed > 2.5 && Math.abs(d.beta) > 0.2 && Math.hypot(d.x - c.x, d.z - c.z) < c.r) { donut += dt; if (C.n) C.left = 2.6; tell(`DRIFT CIRCLE: ${r5(donut * 260 * R().drift)}`, 0.4); } else if (donut > 0 && (donut += 0, Math.abs(d.beta) < 0.12 || d.speed < 1.5 || !here)) { if (donut > 0.7) stunt('DRIFT CIRCLE', donut * 260 * R().drift); donut = 0; }
    if (C.n && !d.ride && (C.left -= dt) <= 0) bank();
  }

  // ---------------------------------------------------------------- the pits, the lights
  function pits(dt) {
    const p = W.at(W.pit.u, W.pit.box.v); if (Math.hypot(d.x - p.x, d.z - p.z) > W.pit.box.r || d.speed > 1.2) { s.pit = 0; return; } const was = s.pit; s.pit += dt; const full = turbo.s.max ?? Math.round(T.turbo.sodas);
    if (was < 0.7 && s.pit >= 0.7) { const low2 = turbo.s.sodas < full; turbo.s.sodas = Math.max(turbo.s.sodas, full); if (low2 || turbo.s.heat > 0.3) say('pit', ['PIT STOP', 'POUR ONE. IT IS HOT.']); } if (turbo.s.heat > 0.1) tell('POUR A SODA TO COOL IT', 0.4);
  }
  function lights(dt) {
    const p = line[0], u = (d.x - p.x) * p.tx + (d.z - p.z) * p.tz; if (s.green > 0) { s.green -= dt; bottle.lamps(5, true); if (s.green <= 0) bottle.lamps(0); return; }
    const ready = u < -1 && u > -19 && Math.abs(s.off) < 5 && !s.on; if (ready && d.speed < 0.5) { const n = Math.floor(s.lights / 0.75); s.lights += dt; const q = Math.floor(s.lights / 0.75); if (q !== n && q <= 5) { on.beep(q, false); } bottle.lamps(Math.min(5, q)); if (s.lights > 4.6) { s.lights = 0; s.green = 2.5; on.beep(0, true); } } else if (s.lights) { if (d.speed > 0.5 && s.lights > 0.75) tell('JUMPED THE LIGHTS. NOBODY SAW.', 2.5); s.lights = 0; bottle.lamps(0); }
  }

  // a column each, and the one you are in is lit
  function board() {
    const no = '-:--.--', m = RIDES.map((v) => medalOf(book(v).best, v)), all = (f) => RIDES.map(f), row = (l, k, n) => [l, all((v) => clock(pace(v)[k])), TINT[n], m.map((q) => q === n)];
    bottle.board({ cols: ['KART', 'TRUCK', 'TANK TIME'], now: RIDES.indexOf(who()), rows: [['BEST', all((v) => (book(v).best ? clock(book(v).best) : no)), '#ffffff', []], ['LAST', all((v) => (last[v] ? clock(last[v]) : no)), '#a9c4d8', []], row('GOLD', 'gold', 3), row('SILVER', 'silver', 2), row('BRONZE', 'bronze', 1), ...(game.truck ? [] : [['DIOKO', all((v) => clock(pace(v).dioko)), '#ff8fc4', []]]), ['CONES FLATTENED', ['NONE. GOOD.', `${save.truck.cones}`, `${save.tank.cones}`], '#ff9a3c', []]] });
  }
  const last = {}, flat = new Set(), paid0 = () => { s.paid = { kart: 0, truck: 0, tank: 0 }; }, up = () => { flat.clear(); props.stand((o) => o.kind === 'cone'); };
  function update(dt, live) {
    time += dt; const here = live && W.inRace(d.x, d.z) && d.x < W.F.x1; el.classList.toggle('on', here); if (!here) { if (bottle.on) board(); if (s.on || D.on || dirty) stop(); s.was = null; if (C.n) bank(); if (s.lights) { s.lights = 0; bottle.lamps(0); } if (d.x > W.F.x1 + 30 || d.z > W.F.z1 + 24 || !live) s.welcomed = false; if (!live) paid0(); return; }
    // (out of one and into another: the lap was the other one's)
    if (s.who !== who()) { if (C.n) bank(); stop(); s.who = who(); s.was = null; A.on = false; SL.on = false; Z.z = null; Z.pts = 0; }
    if (!s.welcomed) { s.welcomed = true; paid0(); say('welcome', ['THE BOTTLENECK', 'THE NECK IS THE HARD PART']); up(); }
    const wasI = s.i; find(); const p = line[0], u = (d.x - p.x) * p.tx + (d.z - p.z) * p.tz;
    if (s.on) { s.t += dt; const g = line[W.checks[s.next]]; if (g && Math.hypot(g.x - d.x, g.z - d.z) < g.hw + 4) { s.next++; if (s.next === 7) up(); } while (recAt <= s.t && rec.length < 7 * HZ * 180) { const g2 = bodies[s.who], q = g2.quaternion, r = Math.round; rec.push(r(d.x * 100), r(d.y * 100), r(d.z * 100), r(q.x * 1000), r(q.y * 1000), r(q.z * 1000), r(q.w * 1000)); recAt += 1 / HZ; } }
    // over the line, the right way (and driven there, not put there: a step is never this long)
    if (s.was !== null && s.was < 0 && u >= 0 && u - s.was < 3 && Math.abs(-(d.x - p.x) * p.tz + (d.z - p.z) * p.tx) < p.hw + 1.5) { const over = clamp(u / (u - s.was)) * dt; if (s.on && s.next >= W.checks.length) finish(s.t - over); else if (s.on && s.next > 3) tell('THAT WAS NOT A WHOLE LAP', 3); begin(over); } s.was = Math.abs(u) < 12 ? u : null;
    if (mines[s.who]) { mineAt(s.t); dioko(dt); } zones(dt); slalom(wasI); yard(dt); pits(dt); lights(dt); board(); if (s.noteT > 0) s.noteT -= dt;
    const B = book(), G = pace(), m = medalOf(B.best), aim = m < 3 ? `${medal(m + 1)} ${clock([0, G.bronze, G.silver, G.gold][m + 1])}` : `${medal(3)}. SHOW-OFF.`, a = s.on ? clock(s.t).slice(0, -1) : '0:00.0', b = `${s.on ? `LAP ${s.lap + 1} OF 3` : words.start || 'CROSS THE LINE'}${B.best ? `, BEST ${clock(B.best)}` : ''}`, c = s.noteT > 0 ? s.note : aim; if (a + b + c !== shown) { shown = a + b + c; big.textContent = a; sub.textContent = b; low.textContent = c; low.classList.toggle('hot', s.noteT > 0); }
  }
  return {
    s, save, book, who, get stunts() { return C; }, dioko: D, slalomNow: SL, update, stop, board, medalOf, lapY: lap.y,
    // back on the track where you left it (the clock goes on)
    // (twice in a row: to the grid, and the lap is off)
    back() { if (!s.on || !s.near && Math.abs(s.off) > 30) return null; if (time - (s.backAt ?? -9) < 2.5) { s.backAt = -9; stop(); return null; } s.backAt = time; tell('AGAIN FOR THE STARTING GRID', 2.4); return W.pose(s.i, 2); },
    riding(r, dt) { C.left = 2.6; tell(`WALL RIDE ${r.best.toFixed(1)} S`, 0.4); void dt; },
    rode(r) { if (r.best < 0.35) return; const n = r.best; { const B = book(); if (n > B.wall) { B.wall = n; keep(); } } on.run('wall', 0, '', n); stunt('WALL RIDE', n * 500); if (n >= 2) { on.good(1); say('wall', ['WALL RIDE', 'THE WALL DID NOT CONSENT. SORRY.']); } },
    flown(f) { if (!f.clean) { tell('THAT WAS NOT A LANDING', 2); C.left = 0.01; return; } if (f.air > 0.3) stunt('PIPE AIR', f.air * f.air * 500 + f.high * 60); if (f.turns) stunt(`${f.turns * 360} SPIN`, f.turns * f.turns * 900); },
    landed(v) { hit = Math.max(hit, v); }, crashed(v) { if (v > 7 && C.n) bank(); }, struck(o) { if (o.kind !== 'cone' || !W.inRace(d.x, d.z)) return; if (!d.big) { if (SL.on) SL.hit++; return; } if (flat.has(o)) return; flat.add(o); book().cones++; dirty = true; if (SL.on) SL.hit++; },
    forget() { Object.assign(save, blank(), { truck: blank(), tank: blank() }); s.last = 0; for (const v of RIDES) delete last[v]; drop(KEY); stop(); }, phone,
  };
}
