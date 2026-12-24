// Go-kart test: puts it together and runs it. Open go-kart-test.html (its own page: nothing here is part of the game).
import * as THREE from 'three';
import { T, loadTuning, buildPanel } from './tune.js';
import * as W from './world.js';
import { createDrive, REAR } from './drive.js';
import { buildKart } from './kartmodel.js';
import { buildFx } from './fx.js';
import { buildProps } from './props.js';
import { buildSound } from './sound.js';
import { buildCam } from './cam.js';
import { buildInput } from './input.js';

const $ = (id) => document.getElementById(id);
const phone = matchMedia('(hover: none) and (pointer: coarse)').matches || /[?&]phone/.test(location.search);

async function boot() {
  const sound = buildSound(T); await Promise.all([loadTuning(), sound.load()]);
  const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();

  // late afternoon: a low warm sun, a soft blue-gold sky, a little haze down the street
  scene.fog = new THREE.Fog('#f2cf9c', 45, 210);
  { const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    for (const [at, c] of [[0, '#5f9fce'], [0.3, '#a5c9d8'], [0.45, '#f3dcb2'], [0.5, '#f6cf98'], [1, '#e9bd84']]) gr.addColorStop(at, c); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 20, 14), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky); scene.userData.sky = sky; }
  scene.add(new THREE.HemisphereLight('#dbe3ea', '#a08850', 1.45));
  const sun = new THREE.DirectionalLight('#ffca86', 3.7), SUN = new THREE.Vector3(-0.62, 0.62, 0.42).normalize();
  sun.castShadow = true; const SH = phone ? 1024 : 2048, HALF = 23; sun.shadow.mapSize.set(SH, SH);
  Object.assign(sun.shadow.camera, { left: -HALF, right: HALF, top: HALF, bottom: -HALF, near: 1, far: 90 }); sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.5; scene.add(sun, sun.target);

  const world = W.buildWorld(scene, { lowEnd: phone }), kart = buildKart(); scene.add(kart.group);
  const fx = buildFx(scene, W), view = buildCam(T, world.canopyFade);
  let lastSplash = 0, time = 0;
  const drive = createDrive(T, W, {
    land(hit, air) { sound.land(hit); view.kick(hit); fx.burst(d.x, d.y, d.z, d.rearSurf, hit); if (hit > 5.5) rumble(0.8, 160); if (hit > 7.5) props.laundry.drop(); },
    launch() {}, bump(s) { sound.bump(s); view.kick(2.6 + s * 0.06); },
    hit(kind, v, x, z) { sound.knock(kind, v / 9); view.kick(2.2 + v * 0.7); if (v > 3) fx.burst(x, d.y + 0.2, z, kind === 'bush' ? 0 : 3, v * 0.5); if (kind === 'pool') fx.splash(x, 0.4, z, d.vx * 0.3, d.vz * 0.3, v); rumble(Math.min(1, v / 9), 120); },
  });
  const d = drive.s;
  const props = buildProps(scene, {
    hit(kind, v, x, z, m) { sound.knock(kind, 0.25 + v / 11); view.kick(2.2 + v * 0.05 * Math.min(6, m) * 0.5); rumble(Math.min(0.7, 0.2 + v * m / 120), 70); },
    sound(kind, v, x, z) { const far = Math.hypot(x - d.x, z - d.z); if (far < 25) sound.knock(kind, v * 0.7 * (1 - far / 25)); },
    cloth() { sound.cloth(); }, over() {},
  });
  function rumble(v, ms) { try { const p = [...(navigator.getGamepads?.() || [])].find(Boolean); p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: v, weakMagnitude: v * 0.6 }); } catch { /* no rumble */ } }

  const reset = (p = W.L.start) => { drive.reset(p); view.snap(d); fx.track(0, 0, 0, 0, 0, 0); fx.track(1, 0, 0, 0, 0, 0); };
  const stand = () => { props.restore(); fx.clear(); };
  const camera = () => { const m = view.toggle(); $('bCam').textContent = `CAMERA ${m}`; };
  let tuneInfoAt = 0;
  const panel = buildPanel({ onReset: () => reset(), onCamera: camera, onStand: stand, onEngine: () => (motor.state === 'off' ? crank() : cut()) });
  const tune = () => { panel.toggle(); document.body.classList.toggle('tuning', panel.open); };
  // the engine: off until your first key or tap, when the cord is pulled; the gas does nothing until it fires. E cuts it.
  const motor = { state: 'off', t: 0, gas: 0, begun: false };
  const crank = () => { if (motor.state !== 'off') return; motor.state = 'pulling'; motor.t = sound.pull(); };
  const cut = () => { if (motor.state === 'off') return; motor.state = 'off'; sound.cut(); };
  const input = buildInput({ onCamera: camera, onReset: () => reset(), onPanel: () => tune(), onMute: () => sound.toggle(), onStand: stand, onEngine: () => (motor.state === 'off' ? crank() : cut()), onFirst: () => { sound.start(); if (!motor.begun) { motor.begun = true; crank(); } document.body.classList.add('going'); } });
  for (const [id, fn] of [['bCam', camera], ['bReset', () => reset()], ['bTune', () => tune()]]) $(id).addEventListener('click', (e) => { fn(); e.currentTarget.blur(); });

  // ---------------------------------------------------------------- size, and staying smooth
  // The picture is drawn at the screen's own sharpness up to a cap; if frames run long for a while it drops a step.
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.75), slow = 0, aspect = 1;
  function size() { const w = innerWidth, h = innerHeight; aspect = w / h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); fx.setScale(h * ratio * 0.9); }
  addEventListener('resize', size); size();

  const stats = { fps: 0, ms: 0, worst: 0, frames: 0, t0: performance.now(), work: 0, long: 0 }, texel = HALF * 2 / SH, snap = new THREE.Vector3(), sq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), SUN), sqi = sq.clone().invert();
  function tick(dt) {
    time += dt; const inp = input.read();
    if (inp.script) motor.state = 'on'; else if (motor.state === 'pulling' && (motor.t -= dt) <= 0) motor.state = 'on'; else if (motor.state === 'off' && motor.begun && inp.gas > 0.5 && motor.gas <= 0.5) crank();       // (press the gas again to pull the cord again)
    motor.gas = inp.gas; inp.dead = motor.state !== 'on';
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) drive.step(h, inp);
    props.update(dt, d);
    kart.update(d, W, dt);
    // what the back tyres (and the front ones in the wet) are doing to the ground
    const sf = Math.sin(d.yaw), cf = Math.cos(d.yaw);
    [[0.54, REAR, 0.2], [-0.54, REAR, 0.2], [0.5, 0.55, 0.13], [-0.5, 0.55, 0.13]].forEach(([x, z, w], k) => {
      const wx = d.x + cf * x + sf * z, wz = d.z - sf * x + cf * z, surf = W.surfAt(wx, wz), hard = surf === 3 || surf === 4, moving = d.speed > 0.6 || d.slide > 1.5;
      const slide = Math.abs(d.vl), spin = d.slide;
      const ink = d.air || !moving ? 0 : hard ? (k < 2 ? Math.max(0, Math.min(1, (slide - 2.2) / 3 + (d.hand && d.speed > 2 ? 0.8 : 0) + (d.braking > 0.5 && d.speed > 6 ? 0.5 : 0) + (d.gas > 0.6 && d.speed < 5 && spin > 1.6 ? 0.45 : 0))) : 0) : surf === 5 ? 0 : k < 2 ? 0.55 + Math.min(0.45, slide * 0.14 + spin * 0.03) : 0.32 + Math.min(0.3, slide * 0.08);
      fx.track(k, wx, wz, w, surf, ink);
      if (!d.air && d.speed + spin > 0.8) {
        const kick = Math.min(6, Math.max(1.5, d.rearSpeed - d.vf) * 0.7 + 1);
        if (k < 2) fx.tyre(k, surf, wx, d.y, wz, d.vx * 0.35 - sf * kick - cf * -d.vl * 0.5, d.vz * 0.35 - cf * kick + sf * -d.vl * 0.5, spin, d.speed, dt);
        if (surf === 5 && k >= 2 && d.speed > 2.2 && time - lastSplash > 0.55) { lastSplash = time; fx.splash(d.x + sf * 0.4, W.heightAt(wx, wz) + 0.05, d.z + cf * 0.4, d.vx, d.vz, d.speed); sound.splash(d.speed); d.mud = Math.min(1, d.mud + 0.07); }
      }
    });
    fx.update(dt); sound.update(d, dt, motor.state === 'on'); view.update(d, dt, aspect);
    // the sun's shadow box follows the kart, a whole shadow pixel at a time so edges do not crawl
    const ahead = view.c.mode === 'A' ? 9 : 4; snap.set(d.x + Math.sin(view.c.yaw) * ahead, 0, d.z + Math.cos(view.c.yaw) * ahead).applyQuaternion(sqi); snap.x = Math.round(snap.x / texel) * texel; snap.y = Math.round(snap.y / texel) * texel; snap.applyQuaternion(sq);
    sun.target.position.copy(snap); sun.position.copy(snap).addScaledVector(SUN, 45); scene.userData.sky.position.set(view.cam.position.x, 0, view.cam.position.z);
    // the little readout
    if (time - tuneInfoAt > 0.12) { tuneInfoAt = time; $('mph').textContent = Math.round(d.speed * 2.237); $('surf').textContent = motor.state === 'pulling' ? 'PULL THE CORD' : motor.state === 'off' && motor.begun ? 'ENGINE OFF' : d.air ? 'IN THE AIR' : d.driftTime > 0.15 ? 'DRIFTING' : W.SURF_NAMES[d.surf].toUpperCase(); $('fps').textContent = `${Math.round(stats.fps)} FPS`; if (panel.open) Object.assign(panel.info, { fps: `${Math.round(stats.fps)} fps, ${stats.ms.toFixed(1)} ms of work a frame`, surface: W.SURF_NAMES[d.surf], speed: `${d.speed.toFixed(1)} m/s (${Math.round(d.speed * 2.237)} mph)` }); }
  }
  let last = performance.now();
  function frame(now) {
    if (api.held) return; requestAnimationFrame(frame);
    const raw = (now - last) / 1000; last = now; if (document.hidden) return;
    const w0 = performance.now(); tick(Math.min(0.05, Math.max(0.0005, raw))); renderer.render(scene, view.cam);
    stats.work += performance.now() - w0; stats.frames++; stats.long = Math.max(stats.long, raw * 1000);
    if (now - stats.t0 > 500) {
      stats.fps = stats.frames * 1000 / (now - stats.t0); stats.ms = stats.work / stats.frames; stats.worst = stats.long; stats.t0 = now; stats.frames = stats.work = stats.long = 0;
      if (now < 5000) slow = 0; else slow = stats.fps < 50 && stats.fps > 8 ? slow + 1 : Math.max(0, slow - 1);
      if (slow >= 4 && ratio > 0.8) { slow = 0; ratio = Math.max(0.8, ratio * 0.84); size(); }
    }
  }

  // for tests and for poking at it from the console
  const api = window.KART = { d, T, W, drive, props, view, input: input.inp, renderer, stats, sound, motor, fx, kart, reset, stand, held: false,
    get ratio() { return ratio; },
    // run it by hand, frame by frame: hold(), then run(seconds, { steer, gas, brake, hand } or a function of time)
    hold() { api.held = true; }, run(secs, script, fps = 60) { const n = Math.round(secs * fps); for (let i = 0; i < n; i++) { input.inp.script = typeof script === 'function' ? script(i / fps, d) : script; tick(1 / fps); } renderer.render(scene, view.cam); return { x: d.x, z: d.z, speed: d.speed, beta: d.beta, air: d.air, surf: d.surf, mud: d.mud }; },
    go() { api.held = false; input.inp.script = null; last = performance.now(); requestAnimationFrame(frame); } };
  reset(); await renderer.compileAsync(scene, view.cam); document.body.classList.add('ready');
  requestAnimationFrame((t) => { last = t; frame(t); });
}
boot().catch((e) => { console.error(e); const l = $('loading'); l.textContent = `It did not start: ${e.message}`; });
