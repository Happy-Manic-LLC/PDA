// Go-kart test: how I MUST MONSTER TRUCK! begins. Take a key. Nothing. Then something very large starts up on the other side of the door:
// the door rattles in its tracks, dust comes off the frame, light comes through every gap there is, the bow trembles. And then the door is
// not a door any more, and you are on the driveway with its bow on your nose. You land, the bow comes off (bow.js), the name of the game slams
// down in front of you, and when that has dropped out of the way you are driving. About seven seconds; a tap, a key or a button goes to the end.
// The song (music.js): a loop while you choose, cut dead when you take a key (nothing but the keys themselves, and then the engine and the door, louder and louder until it is through), and then the title's own piece, which has one big hit in it. The name lands on that hit:
// while the piece is playing, where the name is depends on how far into it you are hearing, and on nothing else.
// It is played once in each save. (The door, the bow and the light behind it are reveal.js's; what is left of the door is garage.js's.)
// Every time after that is later(): the door, mended, rolls up (garagedoor.js) and the truck comes out a little way by itself. Three seconds, or a tap.
import * as THREE from 'three';
import { canvasTex } from './mesh.js';
import { G } from './garageplan.js';
import { logoImg } from './immt.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, lerp = (a, b, k) => a + (b - a) * k, R = Math.random;
const HUSH = 0.95, BUMP = 2.15, SMASH = 3.0;          // (in seconds: silence until, it nudges the door, through it)
const LEAD = 0.012;          // (a picture is on the screen about this long after it has been worked out)
const WAIT = 0.16, SLAM = 0.13, HOLD = 1.5, DROP = 0.42;          // (and the name, from when it has landed: until it comes, coming, there, and gone. Then it is yours)
const ROLL = 0.3, OFF = 0.78, CURB = 19.4;          // (and on later days: when the door starts, how much of it has gone up when the truck does, and where it is yours)
const V0 = 10.4, UP = 2.7;                                                           // how fast it comes out, and how much of that is up

export function buildOpener(scene, { d, view, fx, sound, music, reveal, life, phone, on }) {
  const { root, secs, bow, door, X, Z, W, H, SH, N, BOW, glow } = reveal.parts, s = { st: 'off', t: 0, who: 'flip', pick: 0, free: false }, HOOK = life.HOOK;
  // the light in the gaps: under the door, up its sides, between its sections, and what falls out onto the driveway. Two lamps are behind it
  const gapTex = canvasTex(256, 16, (g, w, h) => { g.clearRect(0, 0, w, h); for (const c of [0.34, 0.66]) { const q = g.createRadialGradient(w * c, h / 2, 1, w * c, h / 2, w * 0.3); q.addColorStop(0, 'rgba(255,250,225,1)'); q.addColorStop(0.25, 'rgba(255,232,170,.75)'); q.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } });
  const fanTex = canvasTex(128, 128, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 1 - y / (h - 1), u = Math.abs((x + 0.5) / w * 2 - 1), out = 0.62 + 0.3 * v, a = clamp((out - u) / (0.05 + 0.3 * v)), two = 0.7 + 0.3 * Math.cos(u * 9), k = Math.max(0, a * (Math.exp(-v * 4.2) * 1.02 - 0.02) * two), i = (y * w + x) * 4; im.data[i] = 255; im.data[i + 1] = 226; im.data[i + 2] = 160; im.data[i + 3] = 255 * Math.min(1, k); } g.putImageData(im, 0, 0); });
  const lit = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }), leaks = new THREE.Group(), gap = lit(gapTex), fan = lit(fanTex); root.add(leaks); leaks.visible = false;
  const strips = []; for (let k = 0; k <= N; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, 1), gap); m.position.set(X, k * SH, Z + 0.1); leaks.add(m); strips.push(m); } for (const q of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(H, 1), gap); m.rotation.z = Math.PI / 2; m.position.set(X + q * (W / 2 - 0.01), H / 2, Z + 0.1); leaks.add(m); strips.push(m); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.5, 9), fan); m.rotation.x = -Math.PI / 2; m.position.set(X, 0.09, Z + 4.6); leaks.add(m); }
  const shot = reveal.parts.shot, play = (name, o) => sound.sfx?.play?.(name, { cooldown: 0, big: true, ...o }), at = { x: X, y: 2, z: Z };
  // the name: one picture, the dust it knocks up, and nothing you can press by accident
  const slam = document.createElement('div'), pic = logoImg(); slam.id = 'slam'; slam.hidden = true; const puffs = Array.from({ length: 22 }, (_, i) => { const e = document.createElement('i'), a = i / 22 * 6.283 + R() * 0.25, low = Math.sin(a) > 0 ? 1.25 : 0.7; slam.append(e); return { e, x: Math.cos(a) * 46, y: Math.sin(a) * 40, vx: Math.cos(a) * (16 + R() * 26) * low, vy: Math.sin(a) * (9 + R() * 15) * low - 4, r: 0.7 + R() * 0.8, l: 0.75 + R() * 0.6 }; }); slam.append(pic); document.body.append(slam);
  function name(q) {
    const up = q >= 0 && q < SLAM + HOLD + DROP; if (slam.hidden === up) slam.hidden = !up; if (!up) return; const k = clamp(q / SLAM), h = q - SLAM, f = clamp((h - HOLD) / DROP), jolt = h > 0 ? Math.exp(-h * 9) : 0, size = h < 0 ? 3.6 - 2.6 * k * k : 1 + 0.05 * jolt * Math.sin(h * 55);
    pic.style.transform = `translate(${(Math.sin(h * 83) * 1.1 * jolt + f * 5).toFixed(2)}%, ${(Math.sin(h * 71 + 1) * 1.5 * jolt - 5 * Math.sin(Math.min(1, f * 4) * Math.PI) * (f < 0.25 ? 1 : 0) + 230 * f * f).toFixed(2)}%) rotate(${(-2.4 + (h < 0 ? 7 * (1 - k) : 1.3 * jolt * Math.sin(h * 62)) + 17 * f * f).toFixed(2)}deg) scale(${size.toFixed(3)})`; pic.style.opacity = h < 0 ? 0.25 + 0.75 * k : 1;
    for (const p of puffs) { const t = h / p.l, go = 1 - Math.exp(-3.2 * Math.max(0, h)); p.e.style.opacity = h < 0 || t > 1 ? 0 : (0.85 * (1 - t) * Math.min(1, h * 30)).toFixed(3); p.e.style.transform = `translate(-50%, -50%) scale(${(p.r * (0.5 + 1.5 * go)).toFixed(3)})`; p.e.style.left = `${(50 + p.x + p.vx * go).toFixed(2)}%`; p.e.style.top = `${(50 + p.y + p.vy * go).toFixed(2)}%`; }
    if (h >= 0 && !s.rung) { s.rung = true; { const p = music.pos('sting'); s.off = p === null ? null : Math.round((p + LEAD - music.HIT.sting) * 1000); } play('trash_can_lid_bang', { volume: 0.95, rate: 0.55 }); play('metal_02', { volume: 0.9, rate: 0.5 }); play('metal_ping_01', { volume: 0.6, rate: 0.6 }); play('crash_01', { volume: 0.35, rate: 1.3, secs: 0.4 }); sound.v8?.thud(0.8); view.c.shake = Math.max(view.c.shake, 2.4); on.rumble(0.8, 160); }
    if (f > 0 && !s.fell) { s.fell = true; play('fence_chain_hit', { volume: 0.5, rate: 0.7, secs: 0.5 }); }
  }
  let dust = 0, clank = 0, rough = 0, skip = false, growl = null; const S = reveal.s;

  // the board by the door. Held upright there is less room across, so from further back
  function hooks(t) { const tall = innerHeight > innerWidth; shot(HOOK.x - 0.35 + Math.sin(t * 0.4) * 0.05, HOOK.y - 0.12, HOOK.z + (tall ? 3.9 : 2.75), HOOK.x, HOOK.y - 0.1, HOOK.z, tall ? 40 : 42); }
  function keys() { reveal.choose(true); leaks.visible = false; Object.assign(s, { st: 'keys', t: 0, pick: 0, free: false }); S.dim = 1; music.want('intro', 'sting'); life.s.keys = true; life.s.pick = 0; hooks(0); }
  const point = (i) => { if (s.st !== 'keys' || i === s.pick) return; s.pick = life.s.pick = i; sound.keyring?.(i); };
  function take(i) { if (s.st !== 'keys') return; s.pick = i; s.who = life.keys[i].who; life.s.keys = false; life.s.pick = -1; music.stop(0.07); sound.keyring?.(i, true); play('metal_ping_01', { volume: 0.5, rate: 1.4, to: sound.big }); start(s.who); }

  function start(who) { s.who = who; Object.assign(s, { st: 'dark', t: 0, free: false }); S.dim = 0.8; skip = false; dust = clank = 0; rough = 0; door(0); root.visible = true; bow.visible = true; leaks.visible = true; gap.opacity = fan.opacity = 0; glow.visible = false; sound.hush?.(0); sound.duck?.(-46, HUSH); on.load(who); }
  // it is behind the door for all of it: nothing to see until there is
  function rattle(dt, t) {
    const k = sm(HUSH, SMASH - 0.25, t), throb = 0.6 + 0.4 * Math.sin(t * 31) * Math.sin(t * 7.3), a = k * (0.35 + 0.65 * throb), bump = Math.exp(-(((t - BUMP - 0.08) / 0.11) ** 2)) + 0.6 * Math.exp(-(((t - BUMP - 0.52) / 0.08) ** 2));
    secs.forEach((m, i) => { const j = Math.sin(t * (53 + i * 7) + i * 2.4), q = Math.sin(t * (67 - i * 5) + i), low = 1 - i / N; m.position.set(X + j * 0.022 * a, SH * (i + 0.5) + Math.abs(q) * 0.03 * a + i * 0.012 * a, Z + (q * 0.035 * a) + bump * (0.34 * low + 0.05)); m.rotation.set(j * 0.028 * a - bump * 0.09 * (i < 3 ? 1 : -0.4), 0, q * 0.006 * a); });
    bow.position.set(X + Math.sin(t * 61) * 0.02 * a, H * 0.5 + Math.sin(t * 47) * 0.025 * a, Z + 0.1 + bump * 0.32); bow.rotation.set(bump * 0.12, 0, Math.sin(t * 39) * 0.05 * a); bow.scale.setScalar(BOW * (1 + Math.sin(t * 43) * 0.018 * a));
    const L = sm(HUSH + 0.35, HUSH + 0.75, t) * (0.75 + 0.25 * throb) * (0.8 + 0.7 * k); gap.opacity = Math.min(1, L); fan.opacity = Math.min(0.85, 0.5 * L + 0.3 * bump); S.dim = lerp(0.8, 0.32, sm(0.1, HUSH + 0.5, t)); strips.forEach((m, i) => { const w = i < N + 1 ? 0.06 + (i === 0 ? 0.12 : 0.03) + 0.1 * a * Math.abs(Math.sin(t * (29 + i * 3) + i)) + bump * 0.12 : 0.1 + 0.08 * a; m.scale.y = w; });
    // what comes off the frame, off the top of the door, and out from under it
    dust += dt * k * (phone ? 32 : 62) + bump * dt * 160; while (dust > 1) { dust--; const f = R(), x = f < 0.55 ? X + (R() - 0.5) * (W + 0.6) : X + (R() < 0.5 ? -1 : 1) * (W / 2 + 0.15), y = f < 0.55 ? H + 0.2 : 0.4 + R() * H; if (R() < 0.45) fx.emit(x, y, G.z1 + 0.35, (R() - 0.5) * 0.5, -0.1, 0.2 + R() * 0.6, ['#cbbfa9', '#b8a98e', '#d9cfbb'][(R() * 3) | 0], 0.24, 1.0 + R() * 0.7, { puff: 1, gr: 1.6, a: 0.34, f: 1.3 }); else fx.emit(x, y, G.z1 + 0.3, (R() - 0.5) * 0.6, 0, R() * 0.7, ['#9c8c70', '#d9cfbb', '#7a6a50'][(R() * 3) | 0], 0.02 + R() * 0.03, 1.2, { f: 7 }); if (R() < 0.18) fx.smoke(X + (R() - 0.5) * W * 0.9, 0.1, Z + 0.3, 0, 1.4 + R(), 0.05, 0.013); }
    // what you hear of it: it turns over, it catches, it clears its throat twice, and the door does not like it
    if (rough < 1 && t > HUSH - 0.05) { rough = 1; play('truck_start_rough', { volume: 0.75, rate: 0.72, position: at, reach: 60, keep: true }); sound.v8?.boom(0.25); } if (rough < 2 && t > HUSH + 0.55) { rough = 2; play('truck_rev_02', { volume: 0.8, rate: 0.62, position: at, reach: 60, keep: true }); } if (rough < 3 && t > BUMP - 0.02) { rough = 3; play('fence_smash_heavy', { volume: 0.6, rate: 0.7, position: at, secs: 0.6 }); sound.v8?.thud(0.9); view.c.shake = Math.max(view.c.shake, 1.4); } if (rough < 4 && t > BUMP + 0.3) { rough = 4; play('truck_rev_04', { volume: 1.25, rate: 0.86, position: at, reach: 60, keep: true }); }
    // (and under all that the engine itself, from nothing to nearly everything. It has its own way out, so it does not push the door off its hinges before its time)
    if (!growl && sound.big) growl = sound.sfx.loop('truck_engine_mid_loop', sound.big); growl?.to(1.75 * k ** 0.85 * (0.86 + 0.14 * throb), 0.5 + 0.42 * k + 0.05 * bump, 0.05);
    clank -= dt; if (k > 0.05 && clank <= 0) { clank = lerp(0.24, 0.075, k) * (0.7 + R() * 0.6); play(['metal_01', 'metal_02', 'metal_03', 'fence_chain_hit', 'trash_can_lid_bang'][(R() * 5) | 0], { volume: (0.2 + 0.95 * k ** 1.4) * (0.7 + R() * 0.5), rate: 0.7 + R() * 0.7, position: at, secs: 0.35, key: 'door' }); }
    view.c.shake = Math.max(view.c.shake, 0.1 + 0.55 * k * throb); on.rumble(0.15 + 0.4 * k, 60);
  }
  // once it is out: back and up a bit, so that there is the truck, the bow coming down in front of it, and room over them for the name [x, y, z, lens, how high it looks]
  const BACK = [X + 1.7, 3.4, 31.6, 57, 3.9], BACK2 = [X + 0.5, 3.9, 33.4, 62, 4.6], back = () => (innerHeight > innerWidth ? BACK2 : BACK), hold = [{ x: X + 10.5, z: 30.1, film: true }, { x: X - 10.5, z: 39.5, film: true }];          // (hold = where the traffic waits while there is a camera in the street)
  function low(t) { const tall = innerHeight > innerWidth, flat = !tall && innerHeight < 500, k = sm(0, SMASH, t); shot(X + (tall ? 0.4 : 1.7), lerp(1.15, 0.85, k), lerp(tall ? 35 : 31.5, tall ? 33 : 28.6, k), X, tall ? 4.5 : lerp(flat ? 2.9 : 3.0, 2.7, k), Z, tall ? 46 : 45); }

  // through it
  function smash(quiet = false) {
    growl?.stop(); growl = null; music.stop(quiet ? 0.15 : 0.012); if (!quiet) music.play('sting'); s.lost = null; root.visible = false; leaks.visible = false; reveal.end(); S.dim = 1; sound.hush?.(1); life.smash(quiet ? 5 : 10); Object.assign(s, { st: 'out', t: 0, free: false, land: 0, rung: false, fell: false, touched: false }); on.go(s.who, quiet ? { x: X, z: 20.6, yaw: 0, speed: 0 } : { x: X, z: G.z1 - 3.5, yaw: 0, speed: V0 }); if (quiet) { life.bow.lay(); s.free = true; view.c.fixed = null; view.snap(d); s.st = 'off'; on.done(); return; }
    d.hv = UP; d.vy = UP; life.bow.ride(s.who); low(SMASH);
    play('crash_01', { volume: 2.3, to: sound.big, keep: true }); play('fence_smash_heavy', { volume: 2.3, rate: 0.82, keep: true }); play('car_crush_deep_01', { volume: 2.3, rate: 0.9, to: sound.big, keep: true }); play('car_crush_long_02', { volume: 2.1, delay: 0.06, keep: true }); sound.v8?.boom(1); sound.v8?.crush(1); sound.v8?.nitro?.(); view.kick(7); view.c.shake = Math.max(view.c.shake, 3.4); on.rumble(1, 500); on.slow(0.26);
    for (let i = 0; i < (phone ? 5 : 10); i++) fx.plaster(X + (R() - 0.5) * W, G.z1 + R(), (R() - 0.5) * 9, 9 + R() * 9, 7, false); fx.scrap(X, 2.4, G.z1 + 0.6, 0, 16, 34); fx.scrap(X, 4.4, G.z1 + 0.6, 0, 12, 20); fx.burst(X, 0.2, G.z1 + 0.6, 3, 9); for (let i = 0; i < (phone ? 40 : 90); i++) fx.emit(X + (R() - 0.5) * W, R() * H, G.z1 + 0.5, (R() - 0.5) * 6, 1 + R() * 5, 3 + R() * 10, ['#f6f4ee', '#e6e2d6', '#d3182a', '#b9b4a6'][(R() * 4) | 0], 0.05 + R() * 0.09, 1.5 + R(), { f: 8 });
  }
  // and on every other day
  function later(who) { s.who = who; Object.assign(s, { st: 'later', t: 0, free: false, touched: false, rung: false, fell: false }); skip = false; S.dim = 1; on.ready(who); life.door.shut(); out(0); }
  function out(t) { const tall = innerHeight > innerWidth, k = sm(0, 3.4, t); shot(X + (tall ? 3.4 : lerp(7.4, 6.2, k)), lerp(2.1, 2.5, k), lerp(tall ? 37 : 31.4, tall ? 38 : 32.6, k), X + (tall ? 0 : 0.5), lerp(2.9, 2.5, k), lerp(Z, Z + 2.5, k), tall ? 50 : 46); }
  const press = () => { if (s.st === 'later' && !s.free) skip = true; else if (s.st === 'dark') skip = true; else if (s.st === 'out' && !s.free) skip = true; };

  // (for the panel: only the name, over whatever is going on, with its music)
  let test = -1; async function logo() { if (s.st !== 'off') return; await music.want('sting'); s.rung = s.fell = false; s.lost = null; s.off = undefined; music.play('sting'); test = 0; }
  function trying(dt) { test += dt; const q = beat(dt, test - music.HIT.sting + SLAM); name(q); if (q > SLAM + HOLD + DROP) { test = -1; slam.hidden = true; } }
  function update(dt) { if (test >= 0) trying(dt);
    if (s.st === 'off') return; s.t += dt; const t = s.t; if (s.st === 'keys' && music.running && music.now !== 'intro' && music.has('intro')) music.play('intro', { fade: 0.5 });
    if (s.st === 'keys') { bow.scale.setScalar(BOW); bow.position.set(X, H * 0.5, Z + 0.1); hooks(t); return; }
    if (s.st === 'dark') { if (skip) { smash(true); return; } rattle(dt, t); low(t); if (t >= SMASH) smash(); return; }
    if (s.st === 'later') {
      const go = ROLL + on.secs() * OFF; if (skip) { life.door.wide(); on.ready(s.who, { x: X, z: G.OUT.z, yaw: 0, speed: 0 }); } else if (!s.rung && t > ROLL) { s.rung = true; life.door.open(); } else if (!s.fell && t > go - 0.15) { s.fell = true; play('truck_rev_02', { volume: 0.6, rate: 0.9, position: at, reach: 60 }); } if (!s.free) out(t); if (skip || (!s.free && (d.z > CURB || t > go + 3.5))) { s.free = true; s.end = t + 1.4; life.door.leave(); view.c.fixed = null; view.snap(d); on.yours(); if (skip) s.st = 'off'; skip = false; }
      if (s.free && (s.touched || t > s.end)) s.st = 'off'; return;
    }
    // out: the camera stays where it was until it has landed in front of it and you have been told what this is, then you are behind the wheel
    if (!s.land && t > 0.35 && (!d.air || t > 2.5)) { s.land = t; life.bow.drop(); } if (s.land && !s.free) { const v = Math.hypot(d.vx, d.vz), k = Math.max(0, v - 11 * dt) / (v || 1); d.vx *= k; d.vz *= k; }          // (a door costs you something, and there is a street out there)
    if (skip) { music.stop(0.25, 'sting'); s.free = true; life.bow.drop(); name(-1); view.c.fixed = null; view.snap(d); s.st = 'off'; on.done(); return; }
    if (!s.free) { const f = view.c.fixed; if (f) { const k = 1 - Math.exp(-7 * dt); if (s.land) { const b = back(), q = 1 - Math.exp(-4.5 * dt); for (let i = 0; i < 3; i++) f.eye[i] = lerp(f.eye[i], b[i], q); f.fov = lerp(f.fov, b[3], q); } f.at[0] = lerp(f.at[0], d.x, k); f.at[1] = lerp(f.at[1], d.y + (s.land ? back()[4] : 1.9), k); f.at[2] = lerp(f.at[2], d.z, k); } const q = beat(dt, s.land ? t - s.land - WAIT : -1); name(q); if (q > SLAM + HOLD + DROP) { s.free = true; s.end = t + 1.2; view.c.fixed = null; view.snap(d); view.c.shake = Math.max(view.c.shake, 1.6); on.yours(); } }
    if (s.free && (s.touched || t > s.end)) { s.st = 'off'; on.done(); }
  }
  // how far along the name is: by the music. Without any (it is switched off, or the sound has not started), by the clock; and if it stops halfway, on from there
  function beat(dt, q) { const p = music.pos('sting'), m = p === null ? null : p + LEAD - music.HIT.sting + SLAM; if (m !== null && Math.abs(m - q) < 2.5) return (s.lost = m); return s.lost === null ? q : (s.lost += dt); }          // (two and a half seconds apart: then one of them has stopped, and it is not the clock)
  // who is driving: nobody until it is out, then the brakes, unless you have other ideas
  function drive(inp) {
    if (s.st === 'keys' || s.st === 'dark') { inp.gas = inp.brake = inp.steer = 0; inp.turbo = inp.hand = false; return inp; }
    if (s.st === 'later' && !s.free) { const go = s.t > ROLL + on.secs() * OFF; inp.steer = 0; inp.turbo = inp.hand = false; inp.gas = go ? 0.62 : 0; inp.brake = go ? 0 : 1; return inp; } if (s.st !== 'out' && s.st !== 'later') return inp;
    if (s.free && (inp.gas > 0.1 || Math.abs(inp.steer) > 0.15 || inp.brake > 0.1 || inp.turbo)) { s.touched = true; return inp; } s.touched = false; inp.gas = 0; inp.steer = 0; inp.turbo = false; inp.brake = !d.air && d.vf > 0.7 ? (s.t < 0.55 ? 0 : 0.85) : 0; return inp;
  }
  function stop() { growl?.stop(); growl = null; if (music.now === 'intro' || music.now === 'sting') music.stop(0.25); s.st = 'off'; name(-1); leaks.visible = false; life.s.keys = false; life.s.pick = -1; S.dim = 1; life.door.leave(); }
  return { s, logo, hold, keys, point, take, start, later, press, update, drive, stop, get on() { return s.st !== 'off'; }, get showing() { return s.st === 'keys' || s.st === 'dark'; } };
}
