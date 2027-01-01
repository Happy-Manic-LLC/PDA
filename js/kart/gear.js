// Go-kart test: EQUIPMENT: what goes on the truck and comes off again. There is one plow and one crane with a ball in the world. At first they are somebody else's: they come
// for a job (putback.js, demolish.js) and go away with it, and in our garage there are two empty places with a shape in chalk. Finish a whole street in PUT IT BACK and the plow stays;
// finish any MOSTLY GONE and the ball does. From then on they stand in the garage, and you drive up to one, stop and press ANCHOR's button to have it on, or to put it back. So does the MENU.
//
// One at a time. What you have chosen (own().on) is kept in the save; update() sees to it that the truck has it on whenever it may: not on a job that brings its own or carries
// something, not with the probe on the hitch. Afterward it goes back on by itself. With the ball on, ANCHOR sets the crane up as it does on the job, and there is nobody to say what may go.
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';
import { G } from './garageplan.js';
import { game, onSwitch } from './store.js';
import { prefs, set } from './prefs.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, rnd = (k = 1) => (R() * 2 - 1) * k, WHAT = ['plow', 'ball'], NAME = { plow: 'PLOW', ball: 'WRECKING BALL' };
// where they stand: along the two long walls, inside the door, either side of the lane you drive in by. x0..z1 = what stops you
const SPOT = {
  plow: { x: 6.1, y: 0.5, z: 12.55, yaw: Math.PI / 2, x0: 5.1, x1: 6.85, z0: 9.9, z1: 15.2 },
  ball: { x: 15.1, y: 0.62, z: 14.85, yaw: Math.PI, x0: 14.35, x1: 16.3, z0: 11.2, z1: 16.3, ball: { x: 15.1, z: 12.25 } },
};
export function buildGear(kit) {
  const { scene, W, d, fx, snd, run, plow, phone, demo } = kit, crane = demo.crane, words = kit.words.gear || {}, s = { on: null, near: null, flash: 0, t: 0, loud: false, kept: false, pick: null, hid: false }, own = () => (run.save.gear ||= {}), has = (k) => game.truck && !!own()[k];

  // ---------------------------------------------------------------- the two places in the garage
  const root = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ vertexColors: true }), shade = (m) => { m.castShadow = !phone; m.receiveShadow = true; return m; }, DK = '#2f3338', YEL = '#e8a11c', ST = '#8d949b'; root.visible = false; scene.add(root);
  // chalk: a line that somebody drew with a hand that shakes
  const chalk = (g, l, w = 5) => { for (let k = 0; k < 3; k++) { g.beginPath(); l.forEach(([x, y], i) => { const n = i ? Math.max(1, Math.round(Math.hypot(x - l[i - 1][0], y - l[i - 1][1]) / 22)) : 1; for (let j = 1; j <= n; j++) { const t = i ? j / n : 1, X = (i ? l[i - 1][0] + (x - l[i - 1][0]) * t : x) + rnd(2.2), Y = (i ? l[i - 1][1] + (y - l[i - 1][1]) * t : y) + rnd(2.2); i || j > 1 ? g.lineTo(X, Y) : g.moveTo(X, Y); } }); g.strokeStyle = `rgba(244,242,232,${0.34 + 0.16 * k})`; g.lineWidth = w * (1.2 - 0.25 * k); g.stroke(); } };
  const arc = (x, y, r, a = 0, b = 6.4, n = 26) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(a + (b - a) * i / n) * r, y + Math.sin(a + (b - a) * i / n) * r]);
  const write = (g, t, x, y, px, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.font = `700 ${px}px "Comic Sans MS", "Segoe Print", cursive`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(244,242,232,${0.36 + 0.1 * k})`; g.fillText(t, rnd(1.6), rnd(1.6)); } g.restore(); };
  const sign = (w, h, x, y, z, yaw, draw, flat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: canvasTex(1024, Math.round(1024 * h / w), (g, W1, H1) => { g.clearRect(0, 0, W1, H1); g.lineCap = g.lineJoin = 'round'; draw(g, W1, H1); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.set(x, y, z); if (flat) m.rotation.set(-Math.PI / 2, 0, yaw); else m.rotation.y = yaw; root.add(m); return m; };
  const P0 = SPOT.plow, B0 = SPOT.ball;
  // the plow, from in front: ends that stick up a bit, a lip, and nobody has said what it is
  sign(5.7, 2.7, G.x0 + 0.15, 1.62, P0.z, Math.PI / 2, (g, w, h) => { const q = w / 5.7, y = (v) => h - 46 - v * q; chalk(g, [[24, y(0)], [20, y(1.72)], [70, y(1.86)], [170, y(1.72)], [w - 170, y(1.72)], [w - 70, y(1.86)], [w - 20, y(1.72)], [w - 24, y(0)], [24, y(0)]], 7); chalk(g, [[170, y(1.72)], [172, y(0)]], 4); chalk(g, [[w - 170, y(1.72)], [w - 172, y(0)]], 4); for (const x of [0.3, 0.7]) chalk(g, arc(w * x, y(2.02), 15), 4); write(g, '?', w / 2, y(0.95), 190, 0.05); write(g, words.chalk?.[0] || 'KEEP CLEAR. - ME', w / 2, y(0.2), 34, -0.01); });
  // the crane, from the side: a mast, a boom, a chain, and a ball
  sign(5.9, 3.95, G.x1 - 0.31, 2.2, 13.15, -Math.PI / 2, (g, w, h) => { const q = w / 5.9, X = (z) => w / 2 + (z - 13.15) * q, y = (v) => h - 20 - v * q; chalk(g, [[X(14.45), y(0)], [X(14.45), y(0.55)], [X(14.62), y(0.55)], [X(14.62), y(3.35)], [X(15.08), y(3.35)], [X(15.08), y(0.55)], [X(15.3), y(0.55)], [X(15.3), y(0)], [X(14.45), y(0)]], 6); chalk(g, [[X(15.7), y(3.05)], [X(16), y(3.05)], [X(16), y(3.6)], [X(15.1), y(3.6)], [X(10.35), y(3.6)], [X(10.35), y(3.02)], [X(14.6), y(3.02)]], 6); const Z = []; for (let i = 0; i <= 14; i++) Z.push([X(10.4 + i * 0.3), y(i % 2 ? 3.58 : 3.05)]); chalk(g, Z, 3.5); for (let i = 0; i < 4; i++) chalk(g, arc(X(12.25), y(2.86 - i * 0.2), 13, 0, 6.4, 12), 3.5); chalk(g, arc(X(12.25), y(1.15), 1.0 * q), 7); write(g, '?', X(12.25), y(1.15), 170, -0.06); write(g, words.chalk?.[1] || 'THIS ONE TOO. - ME', X(12.3), y(-0.02) - 6, 30, 0.01); });
  // and round each of them on the floor
  for (const [x0, x1, z0, z1] of [[P0.x0 + 0.25, P0.x1, P0.z0, P0.z1], [B0.x0, B0.x1 - 0.25, 9.95, B0.z1 - 0.15]]) sign(x1 - x0, z1 - z0, (x0 + x1) / 2, 0.062, (z0 + z1) / 2, 0, (g, w, h) => { const n = 11; for (let i = 0; i < n; i++) for (const x of [16, w - 16]) chalk(g, [[x, (i + 0.15) * h / n], [x, (i + 0.8) * h / n]], 13); for (let i = 0; i < 4; i++) for (const y of [18, h - 18]) chalk(g, [[(i + 0.15) * w / 4, y], [(i + 0.8) * w / 4, y]], 13); }, true);
  // what they stand on: two trestles and a back for the plow, a steel box and a ring for the crane
  const racks = { plow: new THREE.Group(), ball: new THREE.Group() }; root.add(racks.plow, racks.ball);
  { const P = new Parts(); for (const q of [-1.65, 1.65]) { const z = P0.z + q; P.box(1.25, 0.12, 0.16, DK, [P0.x - 0.18, 0.42, z]).box(0.13, 1.95, 0.13, DK, [5.42, 0.97, z]).box(0.1, 0.1, 0.5, YEL, [5.52, 1.6, z]); for (const x of [-0.62, 0.3]) P.box(0.11, 0.42, 0.11, DK, [P0.x + x, 0.2, z]).box(0.34, 0.05, 0.3, ST, [P0.x + x, 0.045, z]); P.box(0.1, 0.34, 0.22, YEL, [P0.x + 0.48, 0.5, z]); } P.box(0.09, 0.09, 3.4, DK, [5.42, 0.3, P0.z]).box(0.09, 0.09, 3.4, DK, [5.42, 1.75, P0.z]); racks.plow.add(shade(P.mesh(mat))); }
  { const P = new Parts(), z = B0.z, x = B0.x; for (const a of [-0.55, 0.55]) for (const b of [-0.55, 0.55]) P.box(0.15, B0.y, 0.15, DK, [x + a, B0.y / 2, z + b]).box(0.3, 0.05, 0.3, ST, [x + a, 0.045, z + b]); P.box(1.3, 0.12, 1.3, DK, [x, B0.y - 0.06, z]); for (const a of [-0.55, 0.55]) P.box(0.1, 0.1, 1.1, YEL, [x + a, 0.25, z]).box(1.1, 0.1, 0.1, YEL, [x, 0.25, z + a]); P.add(new THREE.TorusGeometry(0.62, 0.09, 9, 26), ST, [x, 0.2, B0.ball.z, Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; P.box(0.14, 0.2, 0.14, DK, [x + Math.cos(a) * 0.62, 0.1, B0.ball.z + Math.sin(a) * 0.62]); }
    // a post under the far end of the boom
    P.box(0.14, B0.y + 2.38, 0.14, DK, [x, (B0.y + 2.38) / 2, 10.35]).box(0.9, 0.12, 0.2, YEL, [x, B0.y + 2.38, 10.35]).box(0.7, 0.05, 0.5, ST, [x, 0.045, 10.35]); racks.ball.add(shade(P.mesh(mat))); }

  // ---------------------------------------------------------------- when it may be on
  const loaded = () => kit.loaded?.(), may = () => game.truck && kit.free() && !kit.J.on && !kit.away?.() && !loaded(), idle = () => game.truck && kit.free() && !kit.J.o && !loaded() && d.speed < 1.4 && !d.air && !kit.J.on && !crane.s.on;
  const shed = () => d.x > G.x0 && d.x < G.x1 && d.z > G.z0 && d.z < G.z1 + 2.2 && !kit.garage?.o.falling;
  function put(what, loud) {
    if (s.on === what) return; if (s.on === 'plow') plow.strip(); else if (s.on === 'ball') demo.free.strip(); const was = s.on; s.on = what; s.t = 0; if (what === 'plow') { plow.fit(loud ? 0.7 : 0.01); } else if (what === 'ball') demo.free.fit();
    if (loud) { snd.clank(null, what ? 1 : 0.8); kit.dust(d.x, d.z, 12); } void was;
  }
  // (this one from now on, or none)
  function choose(what) { const o = own(); if (what && !o[what]) { snd.no?.(); return false; } if ((o.on || null) === (what || null)) return false; o.on = what || null; run.keep(); s.loud = true; return true; }
  function unlock(what, quiet) { const o = own(); if (o[what]) return false; o[what] = 1; run.keep(); s.flash = 75; if (!quiet) kit.beep(words.says?.[what] || ''); return true; }
  // what ME has to say about what it went through: once each, and every so often after that. A few seconds later, and never in the middle of a job
  function told(k) { const l = words.says?.[k], t = performance.now() / 1000; if (!l || s.say || s.on !== 'plow' || t < (s.hush || 0)) return; if ((kit.run.save.beeps || []).includes(l) && Math.random() > 0.3) { s.hush = t + 240; return; } s.say = { l, t: 4 }; s.hush = t + 90; }
  function lock() { const o = own(); o.plow = o.ball = 0; o.on = null; o.looked = 1; run.keep(); s.flash = 0; s.loud = true; }
  // a save from before this was worth anything: has it been done already?
  function look() { const o = own(); if (o.looked) return; o.looked = 1; run.keep(); if (prefs.craneSeen || kit.proof?.ball()) unlock('ball'); if (prefs.plowSeen || kit.proof?.plow()) unlock('plow'); }
  onSwitch(() => { put(null); s.near = null; s.flash = 0; });

  function update(dt, live) {
    s.t += dt; const c = Math.hypot(kit.eye.cam.position.x - 10.7, kit.eye.cam.position.z - 12.5), close = game.truck && c < (phone ? 70 : 120); root.visible = close && !(kit.garage?.o.gone > 0.5); if (!game.truck) { if (s.on) put(null); plow.shelf(null); crane.shelf(null); return; }
    if (kit.free() && live && !kit.away?.()) look(); const want = may() ? own().on || null : null; if (want !== s.on && (live || !want)) { put(want, s.loud || s.kept); s.loud = false; } s.kept = !may() && !!own().on;
    if (s.on === 'plow') { plow.update(dt); if (s.t > 14 && !prefs.plowSeen) set('plowSeen', true); } else if (s.on === 'ball') { demo.free.update(dt); if (crane.up) s.up = (s.up || 0) + dt; if (s.up > 25 && !prefs.craneSeen) set('craneSeen', true); }
    // on the rack, if it is ours and not out
    const A = has('plow') && close && !plow.s.fit, B = has('ball') && close && !crane.s.fit; racks.plow.visible = has('plow'); racks.ball.visible = has('ball'); plow.shelf(A ? P0 : null); crane.shelf(B ? { ...B0, r: crane.B.r } : null);
    // which of them you are at: the one on your side of the lane, or the one you turn the wheel to
    s.near = null; if (idle() && shed()) { const q = -(kit.inp?.().steer || 0) * Math.cos(d.yaw); if (Math.abs(q) > 0.35) s.pick = q > 0 ? 'ball' : 'plow'; else if (!s.pick) s.pick = d.x < G.DX ? 'plow' : 'ball'; s.near = has(s.pick) ? s.pick : WHAT.find(has) || null; } else s.pick = null;
    if (s.say && (s.say.t -= dt) <= 0) { if (may()) kit.beep(s.say.l); s.say = null; }
    if (s.flash > 0) { s.flash -= dt; if (shed()) s.flash = Math.min(s.flash, 2); }
  }
  const rack = () => (s.near ? (own().on === s.near ? `PUT ${s.near === 'plow' ? 'PLOW' : 'BALL'} BACK` : `FIT ${NAME[s.near]}`) : null);
  const api = {
    s, plow, own, has, choose, unlock, lock, told, idle, SPOT, get any() { return has('plow') || has('ball'); }, put,
    // for the trucks: what is standing there is in the way
    hits(x, z, r, out) { if (!game.truck || x < G.x0 - 1 || x > G.x1 + 1 || z < 9 || z > G.z1) return; for (const [k, o] of [['plow', plow], ['ball', crane]]) { if (!has(k) || o.s.fit) continue; const b = SPOT[k], px = clamp(x, b.x0, b.x1), pz = clamp(z, b.z0, b.z1), ex = x - px, ez = z - pz, l = Math.hypot(ex, ez); if (l >= r) continue; if (l > 1e-4) out.push({ nx: ex / l, nz: ez / l, depth: r - l, kind: 'metal' }); else out.push({ nx: k === 'plow' ? 1 : -1, nz: 0, depth: (k === 'plow' ? b.x1 - x : x - b.x0) + r, kind: 'metal' }); } },
    step(h) { if (s.on === 'plow') plow.step(h); }, update,
    // ANCHOR's button: at the rack it fits what is on it, or takes it back; anywhere else, with the ball on, it is the crane's. null = it is ANCHOR's own
    label: () => rack() ?? (s.on === 'ball' ? demo.free.label() : null), anchor() { if (s.near) { const k = s.near; kit.garage?.stay?.(); choose(own().on === k ? null : k); return true; } return s.on === 'ball' ? demo.free.press() : false; },
    // the plow's own button, when there is no job to ask
    button: () => (s.on === 'plow' ? [plow.down ? 'PLOW UP' : 'PLOW DOWN', plow.down ? 'DRIVE NORMALLY' : 'PUSH'] : null), press() { if (s.on !== 'plow') return false; plow.toggle(); return true; },
    moved() { if (s.on === 'ball') crane.now(); }, mod: () => (s.on === 'ball' ? demo : null), cam3: () => (s.on === 'plow' ? { yaw: 0, down: plow.down ? 1 : 0 } : null),
    // for the MENU and the panel
    names: NAME, is: (k) => (own().on || null) === k, at: () => (s.flash > 0 && game.truck ? { x: G.DX, z: G.z1 } : null),
  };
  return api;
}
