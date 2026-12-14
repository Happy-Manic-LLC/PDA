// Please Drink Again: milestone 2, the loop.
import * as THREE from 'three';
import { T, loadTuning } from './tuning.js';
import { Backdrop } from './backdrop.js';
import { Room } from './room.js';
import { RoomEditor } from './roomedit.js';
import { Bottle, applySceneLooks, BOTTLE_TOP, MOUTH_R, softDiscTexture, radiusAt, bottleOutline } from './bottle.js';
import { Cap, CAP_R, CAP_H, reprintTops, linerCanvas } from './cap.js';
import { capSprite, capPortrait } from './capsprite.js';
import { kits } from './kits.js';
import { Opener } from './opener.js';
import { Sound } from './audio.js';
import { Radio } from './radio.js';
import { RoomTone } from './roomtone.js';
import { Foam, FoamHead, Shake } from './fx.js';
import { buildGui } from './gui.js';
import { fillPlaceholders, printCap } from './dotmatrix.js';
import { prizes } from './prizes.js';
import { capWriter, ACTS, EPISODES } from './capwriter.js';
import { bottles } from './bottles.js';
import { dioko } from './dioko.js';
import { vault } from './vault.js';
import { VaultView } from './vaultview.js';
import { misprintFlatUrl } from './misprint.js';
import { stamps } from './stamps.js';
import { catalogue } from './catalogue.js';
import { CatView } from './catview.js';
import { cassettes } from './cassettes.js';
import { TapeDeck, casHtml } from './tapedeck.js';
import { Hud, SLAM_MS } from './hud.js';
import { Shaker } from './shaker.js';
import { FxLayer, ROCKETS } from './fxlayer.js';
import { Movers, drawFly, BALLOON_TRAITS, RANKS } from './movers.js';
import { petFrame, showPet, PET_ACT } from './pet.js';
import { touch } from './touch.js';
import { fitBurst } from './fit.js';
import { Feedback } from './feedback.js';
import { Damage } from './damage.js';
import { createArsenal } from './arsenal.js';
import { Grocery } from './grocery.js';
import { features, FEATURES } from './features.js';

const $ = (id) => document.getElementById(id);
const frameEl = $('frame'), stageEl = $('stage');
// the frame never scrolls (a focused button or off-screen sticker could otherwise nudge it)
frameEl.addEventListener('scroll', () => { frameEl.scrollTop = 0; frameEl.scrollLeft = 0; });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rand = (a, b) => a + Math.random() * (b - a);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t) => t * t * t;
const easeOutBack = (t, s = 1.4) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
const smooth = (t) => t * t * (3 - 2 * t);
const SWAP_DROP = 40;  // cm the bottle travels when you put one down and pick up the next
const GRAVITY = 700; // cm/s^2, a bit floatier than real

// the words on the screen say "tap" to a finger and "click" to a mouse
const say = (s) => (touch.on ? String(s ?? '').replace(/\bclick\b/g, 'tap').replace(/\bClick\b/g, 'Tap').replace(/\bCLICK\b/g, 'TAP').replace(/\s*\((?:[A-Z]|Tab|Space|Esc)\)/g, '') : s);

function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}


async function main() {
  await Promise.all([loadTuning(), features.load()]);
  // a parked feature (config/features.json) can be hidden by a class: html.park-vault, park-cash, park-toys, park-stamps...
  for (const k of Object.keys(FEATURES)) document.documentElement.classList.toggle(`park-${k}`, !features.on(k));
  const sound = new Sound();
  // the radio and the room tone: only two small lists are read here; the music itself loads once the game is going
  const radio = new Radio(sound, { lite: touch.phone, phone: touch.phone }), roomTone = new RoomTone(sound);
  sound.onPop = () => radio.duck('pop');
  const [plate, sheet] = await Promise.all([
    // a phone gets the room at about 2000 pixels wide (tools/import-phone.html makes it); anything else, or no such file, the full one
    touch.phone ? loadImage('assets/img/room-v2-2k.webp').catch(() => loadImage('assets/img/room-v2.webp')) : loadImage('assets/img/room-v2.webp'),
    loadImage('assets/img/cap-sheet.png'),
    prizes.load(),
    bottles.load(),
    dioko.load(),
    vault.load(),
    kits.load(),
    stamps.load(),
    radio.init(),
    catalogue.load(),
  ]);
  // the sound effects (about 8 MB, half of what the game needs to start) come in while the first picture is up, so a
  // phone is not left on a black screen for them; a sound asked for before its file is in just does not play
  sound.load('assets/audio').catch((e) => console.warn('Could not load the sounds', e));
  roomTone.setFiles(radio.list.ambience);
  cassettes.setup(radio.list.songs, bottles.types);   // every full song is a cassette single (js/cassettes.js)
  if (new URLSearchParams(location.search).get('kits') === 'demo') kits.demo(true, bottles.types);   // made-up label art, to try the layout
  // ---------- renderer / scene ----------
  // The game is drawn with WebGL 2 and there is nothing older to fall back on. A browser that will not start it
  // (hardware acceleration off, a graphics driver the browser has blocked, a locked-down machine) gets a page that
  // says so and what to try, in place of an empty screen. (?nogl in the address shows that page, to look at it.)
  let renderer;
  try {
    if (new URLSearchParams(location.search).has('nogl')) throw new Error('asked for with ?nogl');
    renderer = new THREE.WebGLRenderer({ antialias: !touch.phone, powerPreference: 'high-performance' });   // (a phone's screen is dense enough without it)
  } catch (e) { console.error(e); cantDraw(e); return; }
  $('loading').remove();
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;   // bottles drain with a clip plane
  stageEl.appendChild(renderer.domElement);
  const canvas = renderer.domElement;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(T.scene.fov, plate.width / plate.height, 0.5, 800);
  scene.add(camera);

  const backdrop = new Backdrop(renderer, plate);
  backdrop.attachTo(camera);
  // the things in the room you can hit (sprites on top of the empty room)
  const room = new Room(backdrop);
  await room.load().catch((e) => console.warn('Could not load the room layout or its sprites', e));

  // reflections: the room plate (a small copy) wrapped around as an environment
  const envCanvas = document.createElement('canvas');
  envCanvas.width = 1024; envCanvas.height = Math.round(1024 * plate.height / plate.width);
  envCanvas.getContext('2d').drawImage(plate, 0, 0, envCanvas.width, envCanvas.height);
  const envSrc = new THREE.CanvasTexture(envCanvas);
  envSrc.mapping = THREE.EquirectangularReflectionMapping;
  envSrc.colorSpace = THREE.SRGBColorSpace;
  envSrc.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(envSrc).texture;

  // lights: warm window key from upper left (behind), cool rim from the right, soft warm fill
  const key = new THREE.DirectionalLight(0xffc28a, 3);
  key.position.set(-40, 48, -22);
  key.castShadow = true;
  key.shadow.mapSize.set(touch.phone ? 1024 : 2048, touch.phone ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 6;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x9fd0ff, 4);
  rim.position.set(38, 22, -30);
  scene.add(rim, rim.target);
  const fill = new THREE.HemisphereLight(0xffe0bd, 0x4a2a18, 0.5);
  scene.add(fill);
  // a soft light from where you sit: the key comes from the window behind, so without it the label facing you is in
  // the bottle's own shade. No shadows from it.
  const front = new THREE.DirectionalLight(0xfff0dc, 2.4);
  front.position.set(8, 40, 60); front.target.position.set(0, 9, 0);
  scene.add(front, front.target);

  // invisible desk that only catches shadows
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(160, 70), new THREE.ShadowMaterial({ opacity: 0.4 }));
  desk.rotation.x = -Math.PI / 2;
  desk.position.z = -15;
  desk.receiveShadow = true;
  scene.add(desk);

  const foam = new Foam(scene);
  const shake = new Shake(stageEl);
  const fx = new FxLayer(stageEl);          // rockets and the slingshot are drawn on a flat layer over the scene (js/fxlayer.js)
  const movers = new Movers({ sound, fx }); // balloons, paper airplanes and army men in a shooting round (js/movers.js)
  const loadMovers = async () => {
    try { const r = await fetch(`config/movers.json?v=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return movers.load(await r.json()); }
    catch (e) { console.warn('config/movers.json did not load: no moving targets this time.', e); return 0; }
  };
  loadMovers();
  movers.loadArt();                         // the army men's pictures (assets/img/movers)
  const opener = new Opener();
  scene.add(opener.root);

  // glint that shows where the opener can hook
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({
    map: softDiscTexture('rgba(255,250,230,1)', 'rgba(255,240,200,0)'), transparent: true, depthTest: false,
    blending: THREE.AdditiveBlending, opacity: 0,
  }));
  glint.scale.set(1.6, 1.6, 1);
  glint.renderOrder = 30;
  scene.add(glint);

  // ---------- layout ----------
  // How much is drawn. A phone that cannot keep up gets less of it, a step at a time (see updateQuality): level 0 is
  // everything, each step down draws fewer pixels, then softer blur and fewer particles. pixel: the share of the
  // screen's own pixels drawn. fx: the share of foam and sparks. blur: the share of the room's blur samples.
  const quality = { level: 0, pixel: 1, fx: 1, blur: 1, acc: 0, n: 0, slow: 0, fast: 0, fps: 60, lockedAt: 0 };
  const safeEl = $('safe');
  // Held upright or sideways. A finger on a screen taller than it is wide plays upright (html.upright: the styles for it
  // are at the end of index.html). A mouse never does: a tall window on a computer shows the usual picture, letterboxed.
  let upright = false, turnHoldUntil = 0, turnAt = 0, turnFrom = null;
  const isUpright = () => !!touch.on && window.innerHeight > window.innerWidth;
  function turnedTo(up) {
    const was = upright;
    upright = up;
    document.documentElement.classList.toggle('upright', up);
    turnAt = performance.now();         // (frame: a round waits a moment while the screen turns round)
    turnFrom = was;
  }
  function resize() {
    if (document.querySelector('#reply .q.focus')) return;      // (a phone's keyboard is up over the feedback card: the screen stays as it was, js/feedback.js)
    const A = plate.width / plate.height;
    // stay clear of a notch, rounded corners and the bar at the bottom of a phone (index.html: #safe)
    const cs = safeEl ? getComputedStyle(safeEl) : null, pad = (k) => (cs ? parseFloat(cs[k]) || 0 : 0);
    const sl = pad('paddingLeft'), sr = pad('paddingRight'), st = pad('paddingTop'), sb = pad('paddingBottom');
    const W = Math.max(1, window.innerWidth - sl - sr), H = Math.max(1, window.innerHeight - st - sb);
    // A phone held upright: the frame is the whole screen (the room picture fills its height and is cropped at the
    // sides), and the HUD's unit goes by its width, as it would go by the height of the same phone held sideways.
    const up = isUpright();
    if (up !== upright) turnedTo(up);
    const w = up ? W : Math.min(W, H * A), h = up ? H : w / A, base = up ? w / 60 : h / 60;
    uiBase = base;
    Object.assign(frameEl.style, { width: `${w}px`, height: `${h}px`, left: `${sl + (W - w) / 2}px`, top: `${st + (H - h) / 2}px`, fontSize: `${base}px` });
    camera.aspect = w / h; camera.updateProjectionMatrix();
    backdrop.crop = Math.min(1, (w / h) / A);
    // On a small screen the stickers and gauges are drawn bigger than the picture's own scale, so they can be read:
    // their text is never smaller than T.touch.hudMin pixels to the "em", up to hudMax times the usual size.
    const k = clamp(T.touch.hudMin / base, 1, Math.max(1, T.touch.hudMax));
    frameEl.style.setProperty('--hudk', k.toFixed(3));
    frameEl.classList.toggle('compact', k > 1.02);
    hudK = k;
    applyUi();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * quality.pixel);
    renderer.setSize(w, h, false);
    canvas.style.width = '100%'; canvas.style.height = '100%';
    fx.resize(w, h);
  }
  let hudK = 1;        // how much bigger than the picture's scale the HUD is drawn (1 on a computer)
  let uiBase = 10;     // one "em" of the frame, in pixels (before hudK)
  // the screen layout's numbers, for the style sheet (index.html: UI pass 1): the paper's size and the stage
  let _uiKey = '';
  const shortPhone = () => upright && innerHeight / innerWidth < 1.9;      // (upright, the frame is the window)
  function uiStage() { return upright ? (shortPhone() ? T.upright.stageShort : T.upright.stage) : hudK > 1.02 && touch?.on ? T.ui.stagePhone : T.ui.stage; }
  function applyUi() {
    const U = T.ui, ph = hudK > 1.02, s = uiStage();
    const key = [ph, upright, s.x0, s.y0, s.x1, s.y1, U.paper, U.paperPhone, U.letters, U.buttons, U.buttonsPhone, U.capDim, U.packSize, U.receiptSize, T.touch.bodyCard].join();
    if (key === _uiKey) return;
    _uiKey = key;
    const st = frameEl.style, pc = (v) => `${(v * 100).toFixed(2)}%`;
    st.setProperty('--pk', ph ? U.paperPhone : U.paper); st.setProperty('--lk', ph ? Math.max(U.letters, 0.62) : U.letters);
    st.setProperty('--sx0', pc(s.x0)); st.setProperty('--sy0', pc(s.y0)); st.setProperty('--sx1', pc(s.x1)); st.setProperty('--sy1', pc(s.y1));
    st.setProperty('--bk', ph ? U.buttonsPhone : U.buttons);
    st.setProperty('--bodyPh', T.touch.bodyCard); st.setProperty('--capDim', U.capDim); st.setProperty('--packSize', U.packSize); st.setProperty('--receiptSize', U.receiptSize);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 250));
  resize();
  // On a small screen the HUD's stickers are bigger (hudK), so the things standing on the desk make way for them:
  // small(a, b) is a on a computer and b on the smallest phone (hudK at T.touch.hudMax), and in between in between.
  const small = (a, b) => a + (b - a) * clamp((hudK - 1) / Math.max(0.01, T.touch.hudMax - 1), 0, 1);
  // a phone: a finger, and a screen small enough that the HUD is drawn bigger. Some things are laid out differently there.
  const phoneUI = () => touch.on && hudK > 1.02;
  const capInk = () => (phoneUI() ? Math.max(T.feel.printContrast, T.touch.capInk) : T.feel.printContrast);   // a phone's cap is printed bolder
  let readFade = 1;      // how much of the desk things shows (a phone fades them while a cap is held up: see updateReadFade)
  // the screen has just turned round in a round: it waits until the new layout is in place (T.upright.turnHold)
  const turned = () => performance.now() < turnHoldUntil;

  // ---------- pointer ----------
  const mouse = { x: 0, y: 0, inside: false, down: false, id: null };   // (id: the finger or mouse that is down)
  const toLocal = (e) => {
    const r = frameEl.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  };
  const W = () => frameEl.clientWidth, H = () => frameEl.clientHeight;
  // the height of the view the bottle is drawn for: the frame's own height, or on an upright phone the height the same
  // phone held sideways would have (times T.upright.bottle, as the bottle is drawn that much bigger)
  const viewH = () => (upright ? W() * T.upright.bottle : H());
  const pxScale = () => viewH() / 941; // tolerances are authored at the plate's native height

  const _v = new THREE.Vector3();
  function toScreen(v) {
    _v.copy(v).project(camera);
    return { x: (_v.x * 0.5 + 0.5) * W(), y: (-_v.y * 0.5 + 0.5) * H() };
  }
  const _ray = new THREE.Raycaster();
  function screenToPlaneZ(x, y, z) {
    _ray.setFromCamera(new THREE.Vector2((x / W()) * 2 - 1, -(y / H()) * 2 + 1), camera);
    const t = (z - _ray.ray.origin.z) / _ray.ray.direction.z;
    return _ray.ray.origin.clone().addScaledVector(_ray.ray.direction, t);
  }

  // ---------- game state ----------
  const g = {
    state: 'ready',         // ready | hooked | flying | landed | flipping | inspect | putdown
    bottle: null, cap: null,
    tilt: 1,
    p: 0, pv: 0, hookY: 0, creakAcc: 0, warned: false,
    openerAngle: 0.35, openerAv: 0, kick: 0,
    flying: null, inspect: null, deskCaps: [],
    swap: null,
    hitstop: 0, timeScale: 1,
    count: 0, readyAt: performance.now(), times: [],
    firstOpenDone: false,
    cash: 0, points: 0, earned: 0,      // cents; points to spend; points earned in total (spending does not lower it)
    pack: null,                         // the six-pack: dealt once the saved progress is loaded (see dealPack)
    choosing: false,                    // nothing in your hand: waiting for you to pick the next bottle from the pack
    nerves: 0,                          // BPM added by the bottle in your hand (a golden bottle makes your heart pound)
    drinking: null,
    full: 0,                            // bottles' worth in your belly; wears off slowly. Past fullAt you burp more
    caffeine: 0,                        // 0 = calm; each bottle adds some, it halves every caffeineHalfLife s
    drift: 0, driftV: 0,                // cm the opener has wandered along the cap edge while levering
    stats: { slips: 0, foamOvers: 0, start: performance.now(), packs: 0, packOpened: 0, packSlips: 0, packFoam: 0, flings: 0, flingHits: 0, types: {}, packTypes: {}, stamps: 0, packStamps: 0 },
    grab: null,                         // holding a losing cap, about to flick it
    statsOpen: false,
    bladder: 0, toBladder: 0,           // 0..1 full; what you drank that hasn't got there yet
    away: false, runQueued: null,       // in the bathroom; a run waiting to start ('chose' or 'forced')
    run: null,
  };
  // ---------- playtest log: one record per visit, kept in this browser (Debug > Playtest sessions) ----------
  const LOG_KEY = 'pda.sessions';
  const session = {
    started: Date.now(), t0: performance.now(), lastInput: performance.now(), inputs: 0, isNew: false, adSec: null, firstPop: null,
    bottles: 0, clean: 0, sloppy: 0, plain: 0, foam: 0, slips: 0, taps: 0, bends: 0, skids: 0, rounds: 0, runsChose: 0, runsForced: 0,
    bestStreak: 0, peak: 68, points0: 0,
    types: {}, packs: [],   // how many of each bottle type were opened; the order chosen within each pack
    stamps: [],             // the stamps earned this visit, by name
  };
  const touched = (count) => { session.lastInput = performance.now(); if (count) session.inputs++; };
  addEventListener('pointerdown', () => touched(true), true);
  addEventListener('keydown', () => touched(true), true);
  addEventListener('pointermove', () => touched(false), true);
  // what the player is in the middle of, in plain words
  function doingNow() {
    if (g.intro) return 'looking at the opening ad (had not clicked in)';
    if (g.paused) return g.paused === 'catalogue' ? 'reading the prize catalogue (game paused)' : g.paused === 'deck' ? 'at the tape deck (game paused)' : 'in the settings menu (game paused)';
    const card = hud.el.card;
    if (card.classList.contains('on') && !card.classList.contains('mini')) return `reading a card (${card.querySelector('.k')?.textContent || 'card'})`;
    if (g.away) return 'on a bathroom run';
    if (g.round) return `in a shooting round (${g.round.ammo} caps left)`;
    if (g.choosing) return 'choosing the next bottle from the six-pack';
    const shaken = g.bottle?.shaken > 0 && !g.bottle.open;
    if (g.grip?.mode === 'twist') return 'twisting a cap off';
    switch (g.state) {
      case 'hooked': return shaken ? 'levering the cap of a shaken bottle' : 'levering a cap';
      case 'flying': case 'landed': return 'a popped cap on the desk, not picked up yet';
      case 'flipping': case 'inspect': return 'reading a cap';
      case 'putdown': case 'waiting': case 'flinging': return 'between bottles (drinking, next bottle coming up)';
      default: return shaken ? 'holding a shaken bottle (waiting or tapping)' : 'holding an unopened bottle';
    }
  }
  const readLog = () => { try { const a = JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
  function writeLog(ended = null) {
    if (!session.inputs) return;            // nobody touched it: not a session
    const s = session, now = performance.now();
    const rec = {
      started: s.started, newPlayer: s.isNew, length: (s.lastInput - s.t0) / 1000, idle: (now - s.lastInput) / 1000,
      adSec: s.adSec, firstPop: s.firstPop, bottles: s.bottles, clean: s.clean, sloppy: s.sloppy, plain: s.plain, foam: s.foam,
      slips: s.slips, taps: s.taps, bends: s.bends, skids: s.skids, rounds: s.rounds, runsChose: s.runsChose, runsForced: s.runsForced,
      points: g.earned - s.points0, bestStreak: s.bestStreak, peak: Math.round(s.peak),
      doing: doingNow(), bpm: Math.round(bpm()), bladder: Math.round(g.bladder * 100), ended,
      types: { ...s.types }, packs: s.packs.map((p) => `#${p.n}: ${p.order.join(', ')}`),
      stamps: [...s.stamps],
    };
    const log = readLog(), i = log.findIndex((r) => r.started === s.started);
    if (i >= 0) log[i] = rec; else log.push(rec);
    while (log.length > 40) log.shift();
    try { localStorage.setItem(LOG_KEY, JSON.stringify(log)); } catch { /* private mode */ }
  }
  let logDirty = false;
  const logSoon = () => { logDirty = true; };
  setInterval(() => { if (logDirty || performance.now() - session.lastInput < 6000) { logDirty = false; writeLog(); } if (stamps.dirty) writeSave(); }, 4000);
  // leaving: closing the tab, reloading and switching tabs all look the same from in here (coming back and playing on clears it)
  const left = () => { writeLog('left the page (closed it, reloaded or switched tabs)'); if (stamps.dirty) writeSave(); };
  addEventListener('pagehide', left);
  document.addEventListener('visibilitychange', () => { if (document.hidden) left(); });
  function logText() {
    const log = readLog();
    const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
    const secs = (v) => `${v.toFixed(1)} s`;
    const out = [`PLEASE DRINK AGAIN playtest log: ${log.length} session${log.length === 1 ? '' : 's'}`, ''];
    log.forEach((r, i) => {
      const d = new Date(r.started), live = r.started === session.started;
      out.push(`SESSION ${i + 1}   ${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}   ${r.newPlayer ? 'new player' : 'returning player'}${live ? '   (this one, still open)' : ''}`);
      const rows = [
        ['Session length', `${mmss(r.length)} (to their last input)`],
        ['Time to first pop', r.firstPop == null ? 'never popped one' : `${secs(r.firstPop)} with the bottle in hand${r.adSec != null ? `, after ${secs(r.adSec)} on the opening ad` : ''}`],
        ['Bottles opened', r.bottles],
        ...(r.types && Object.keys(r.types).length ? [['Bottle types opened', Object.entries(r.types).map(([k, n]) => `${k} ${n}`).join(', ')]] : []),
        ...(r.packs?.length ? r.packs.map((p, k) => [k ? '' : 'Order in each pack', p]) : []),
        ['Clean pops', r.clean],
        ['Sloppy pops', r.sloppy],
        ['Pops before the monitor', `${r.plain} (heart rate too low to judge)`],
        ['Slips', r.slips],
        ['Foam-overs', r.foam],
        ['Taps to settle', r.taps],
        ['Rusty caps bent before they opened', r.bends ?? 0],
        ['Hand slips off a twist-off', r.skids ?? 0],
        ['Stamps earned', r.stamps?.length ? `${r.stamps.length} (${r.stamps.join(', ')})` : 0],
        ['Cassettes earned', r.tapes?.length ? `${r.tapes.length} (${r.tapes.join(', ')})` : 0],
        ['Cassettes played at the deck', r.tapePlays ?? 0],
        ['Rounds played', r.rounds],
        ['Bathroom runs by choice', r.runsChose],
        ['Bathroom runs too late', r.runsForced],
        ['Points earned', r.points.toLocaleString('en-US')],
        ['Best streak', `x${r.bestStreak}`],
        ['Peak heart rate', `${r.peak} BPM`],
        ['Doing when they quit', `${r.doing}; heart ${r.bpm} BPM, bladder ${r.bladder}%`],
        ['How it ended', live ? 'still open' : `${r.ended || 'page left open, then nothing more'}${r.idle > 5 ? `, ${mmss(r.idle)} after their last input` : ''}`],
      ];
      for (const [k, v] of rows) out.push(k ? `  ${(k + ' ').padEnd(27, '.')} ${v}` : `  ${' '.repeat(27)} ${v}`);
      out.push('');
    });
    if (!log.length) out.push('Nothing recorded yet. A session is recorded from the first click or key press.');
    return out.join('\n');
  }
  // the debug page: every recorded session as plain text, with a copy button
  function showLog() {
    writeLog();
    let el = $('logPage');
    if (!el) {
      el = document.createElement('div');
      el.id = 'logPage';
      el.innerHTML = '<div class="in"><h2>Playtest sessions</h2><p>One entry per visit in this browser, newest last. Reset progress between testers; the log is kept.</p>'
        + '<textarea readonly spellcheck="false"></textarea><div class="row"><button class="copy">Copy as text</button><button class="clear">Clear the log</button>'
        + '<button class="close">Close</button><span class="msg"></span></div></div>';
      document.body.appendChild(el);
      const ta = el.querySelector('textarea'), msg = el.querySelector('.msg');
      for (const ev of ['keydown', 'pointerdown']) el.addEventListener(ev, (e) => e.stopPropagation());
      el.querySelector('.copy').onclick = async () => {
        try { await navigator.clipboard.writeText(ta.value); msg.textContent = 'Copied.'; }
        catch { ta.focus(); ta.select(); msg.textContent = document.execCommand('copy') ? 'Copied.' : 'Select the text and press Ctrl+C.'; }
      };
      el.querySelector('.clear').onclick = () => {
        if (!confirm('Clear every recorded session?')) return;
        try { localStorage.removeItem(LOG_KEY); } catch { /* private mode */ }
        ta.value = logText(); msg.textContent = 'Cleared.';
      };
      el.querySelector('.close').onclick = () => el.classList.remove('on');
    }
    el.querySelector('.msg').textContent = '';
    el.querySelector('textarea').value = logText();
    el.classList.add('on');
  }
  // a clean slate for the next tester: progress goes, the playtest log stays, and the opening plays again
  function resetProgress(byPlayer = false) {
    if (!confirm(byPlayer === true
      ? 'Start over from the very beginning?\n\nThis clears your cash, points, prizes, letters, cap jar, stamps and best run in this browser, then plays the opening again. It cannot be undone. Your settings are kept.'
      : 'Start fresh for the next tester?\n\nThis clears cash, points, prizes, letters, the cap jar, the stamps, the first-time hints and the best run in this browser, then plays the opening again. The playtest log is kept.')) return;
    writeLog(byPlayer === true ? 'progress reset by the player (Start over in the settings menu)' : 'progress reset for the next tester');
    session.inputs = 0;   // this session is closed
    g.resetting = true;
    try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('pda.runs'); } catch { /* private mode */ }
    location.href = location.pathname;
  }

  // ---------- the run: how many bottles before you have to go ----------
  const saved = (() => { try { return JSON.parse(localStorage.getItem('pda.runs') || '{}'); } catch { return {}; } })();
  const saveRuns = () => { if (g.resetting) return; try { localStorage.setItem('pda.runs', JSON.stringify(saved)); } catch { /* private mode */ } };
  const newRun = () => ({
    n: (saved.runs || 0) + 1, bottles: 0, start: performance.now(), peak: 0,
    slips0: g.stats.slips, foam0: g.stats.foamOvers, fl0: g.stats.flings, fh0: g.stats.flingHits,
  });
  g.run = newRun();
  const hud = new Hud($('hud'));
  hud.words = (s) => say(s);                                   // "click" reads "tap" under a finger
  hud.minHit = touch.on ? touch.minHit : 0;                    // nothing a finger is asked to hit is smaller than this
  { const fx = hud.hitFx.bind(hud); hud.hitFx = (u, v, hit) => { touch.buzz(hit ? 22 : 6); return fx(u, v, hit); }; }      // every impact is felt: a thrown cap that hits, and a fainter one that misses
  touch.onChange = (on) => { hud.minHit = on ? touch.minHit : 0; if (!on) touch.hideTip(); hintForState(); };

  // ---------- the heartbeat ----------
  // Your shakes come in pulses: a jolt on every beat, then a calm gap before the next one.
  // A cap that pops in the calm is a clean pop; one that pops on a beat is sloppy. (Only once the monitor is up.)
  const beat = { on: false, since: 9, period: 1, len: 0.2, shaky: false, sloppy: false, pulse: 0, k: 0, bonus: 0 };
  function updateBeat() {
    const P = T.pop, h = hud.beat();
    const k = clamp((h.bpm - T.feel.heartShowBpm) / Math.max(1, 200 - T.feel.heartShowBpm), 0, 1);
    beat.on = h.on; beat.since = h.since; beat.period = h.period; beat.k = k;
    // some bottles have a tighter calm gap (popWindow in config/bottles.json), while they are in your hand unopened
    const win = (g.bottle && !g.bottle.open && g.cap ? g.bottle.type?.popWindow ?? 1 : 1) * (perk('popWindow') ? T.prizes.braceWindow : 1);
    beat.len = h.period * (1 - clamp((P.gapLow + (P.gapHigh - P.gapLow) * k) * win, 0.02, 0.98));       // the shaky part of the beat, in seconds
    beat.shaky = h.since < beat.len;
    beat.sloppy = h.on && h.since > P.forgive && h.since < beat.len - P.forgive;   // judged a little kindly at both ends
    beat.pulse = beat.shaky ? 1 - 0.4 * h.since / Math.max(0.01, beat.len) : 0;    // hardest on the thump, easing off
    beat.bonus = P.bonusLow + (P.bonusHigh - P.bonusLow) * k;
    sound.heart.floor = h.on && !g.away ? P.beatVolume : 0;
  }
  // how much of your shakes gets through right now (all of it during a round: the crosshair is its own game)
  const shakeNow = () => (g.round ? 1 : T.pop.calmShake + (1 - T.pop.calmShake) * beat.pulse);
  hud.onBeat = (shownBpm) => {
    sound.heartbeat(shownBpm);
    const j = jitter() * T.pop.beatKick;
    if (j > 0.01 && !g.away && !g.round) { handShake.bump(0.5 * j); bottleShake.bump(0.35 * j); }
  };

  // ---------- caffeine / heart rate ----------
  const bpm = () => Math.min(200, 68 + 110 * g.caffeine + g.nerves);
  // how shaky your hands are: 0 sober, 1 at about 150 BPM, and it keeps climbing past that (up to 3)
  const jitter = () => Math.min(3, smooth(clamp((g.caffeine - 0.2) / 0.6, 0, 1)) + Math.max(0, g.caffeine - 0.8) * 2.5) * T.feel.jitterStrength;
  // how many bottles past "full" you are (0 until then)
  const overFull = () => Math.max(0, g.full - T.feel.fullAt);
  // a burp rocks you a little: camera bump and both hands jolt
  const burpJolt = () => { shake.add(0.1); handShake.bump(0.5); bottleShake.bump(0.5); };
  // one shaker per hand: the opener hand (right) and the bottle hand (left, a bit steadier)
  const handShake = new Shaker({ scale: 1, tremorHz: 7 });
  const bottleShake = new Shaker({ scale: 0.6, tremorHz: 5.5 });
  // hand-to-bottle shake right now (cm): too much and the opener can't catch the cap
  // (scaled by shakeBite: the shake looks as big as ever, but only this much of it gets in your way)
  // how much of the caffeine shake is drawn (upright the bottle is big on a narrow screen: T.upright.shake). The game's
  // own sums (shakeGap, a slip) use the whole shake either way.
  const shakeSeen = () => (upright ? T.upright.shake : 1);
  const shakeGap = () => Math.hypot(handShake.ox - bottleShake.ox, handShake.oy - bottleShake.oy) * T.feel.shakeBite;

  let arsenal = null;      // the BACKYARD ARSENAL (made further down, once the room is: js/arsenal.js)
  // roll what's under the cap when the bottle is made; the payout happens when you read it
  // (the bottle's type picks the prize table and how often winners come up)
  function newCapFor(count, type = bottles.standard) {
    const entry = prizes.roll({ highHeartRate: bpm() >= 135, table: type.prizeTable, luck: type.luck, cassetteLeft: cassettes.left.length > 0, avoid: capsToAvoid(), ...(arsenal ? arsenal.tasteOpen() : {}) });
    const lines = entry.lines.map((l) => fillPlaceholders(l, { count }));
    return { cap: new Cap(sheet, { lines, size: entry.size, smudged: entry.smudged, contrast: capInk() }, T.feel.printFlaw, kits.get(type.id)?.cap, { rust: type.rule === 'rusty' }), entry, lines, queued: prizes.wasQueued };
  }

  // ---------- caps that talk back: the cap writer (js/capwriter.js, config/capwriter.json) ----------
  // Just as a cap comes off, and before anyone has seen under it, a losing cap may be swapped for one of the cap
  // writer's. The writer is told what you do (capWriter.did and friends, all over this file) and is handed the facts
  // of the moment here. A prize is never lost to one: at most it waits under the next cap.
  const talk = { sloppyRow: 0, cleanRow: 0, loserRow: 0, brandRow: 0, brand: null, inOrderPacks: 0, choice: false, jumped: false, recent: [] };
  // A new player's first bottles: no cap text twice in a row, and PLEASE DRINK AGAIN only now and then (T.writer.earlyBottles).
  const PDA_IDS = ['please-drink-again', 'fun-pda'];
  const capsToAvoid = () => {
    if (!talk.recent.length || everOpened() >= T.writer.earlyBottles) return null;
    const last = talk.recent[talk.recent.length - 1], gap = Math.max(0, Math.round(T.writer.earlyPdaGap));
    return [last, ...(gap && talk.recent.slice(-gap).some((id) => PDA_IDS.includes(id)) ? PDA_IDS : [])];
  };
  const sawCap = (id) => { talk.recent.push(id); while (talk.recent.length > 8) talk.recent.shift(); };
  const everOpened = () => Math.max(stamps.stat('bottles'), save.cat.bottles || 0);
  const capBrand = (type) => String(type.short || type.name).replace(/’/g, "'").toUpperCase().slice(0, 9);    // (a cap has no curly apostrophe)
  const talkFacts = () => ({
    sloppyRow: talk.sloppyRow, cleanRow: talk.cleanRow, loserRow: talk.loserRow + 1, brandRow: talk.brandRow, inOrderPacks: talk.inOrderPacks,
    bladder: Math.round(g.bladder * 100), bpm: Math.round(bpm()), full: g.full, count: g.count, total: everOpened() + 1, streak: talk.cleanRow,
    minutes: (performance.now() - session.t0) / 60000, hour: new Date().getHours(),
    monitor: beat.on ? 1 : 0, rounds: T.round.enabled ? 1 : 0, bladderOn: T.feel.bladderRun && g.bladderShown ? 1 : 0,
    mixed: new Set(g.pack.slots.map((s) => s.type.id)).size > 1 ? 1 : 0, catalogueOut: 1,
    shootMin: shootMin(), damage: Math.round(save.room?.meter || 0), tapeNeed: cassettes.need, deposit: Math.round(T.feel.depositCents),
    owns: catalogue.data ? catalogue.ownedItems().map((it) => it.id) : [], standing: room.things.filter((t) => !t.broken).map((t) => t.kind), brand: g.bottle?.type?.id, seen: Object.keys(save.seenTypes || {}),
    dioko: machineOpened(),
  });
  // what a cap's placeholders print ({count}, {total}, {slips}, {streak}, {brand}, {days}; {time} and {nth} fill themselves)
  const capFill = (type, more = {}) => ({ count: g.count, total: everOpened() + 1, slips: capWriter.slips, streak: talk.cleanRow, brand: capBrand(type), days: capWriter.days, thing: save.room?.cardThing || 'TV', ...more });
  function talkBack(kind, foamOver) {
    const b = g.bottle, e = b.entry, type = b.type;
    if (kind === 'sloppy') { talk.sloppyRow++; talk.cleanRow = 0; }
    else if (kind === 'clean') { talk.cleanRow++; talk.sloppyRow = 0; }
    else if (kind === 'foam') talk.sloppyRow = talk.cleanRow = 0;
    talk.brandRow = talk.brand === type.id ? talk.brandRow + 1 : 1; talk.brand = type.id;
    capWriter.bottle(bpm());
    capWriter.dared(kind);      // (a dare about this pop is answered by the cap that comes off it)
    const win = prizes.isWin(e), chained = !!e.next || !!b.capQueued;   // (a cap in a "next" chain of the prize table keeps its place)
    const title = g.titlePending && e.id === 'please-drink-again';      // (the very first cap is the title card: it stays as it is)
    const plainLoser = !win && !chained && !title;
    // DIOKO-KOLA: a losing cap may print a hallucinated win instead (as far as the cap writer knows, that is no losing cap)
    const mach = !!type.machine && !foamOver && !!g.cap;
    const fake = mach && (plainLoser ? machineFx.fakeNext || Math.random() < T.dioko.fakeWins : machineFx.fakeNext && !chained && !title);     // (the debug button: on any cap)
    const m = capWriter.pick({ ruined: foamOver || !g.cap, loser: plainLoser && !fake, title, id: e.id, win, canWait: win && !prizes.queued && !type.sloppyLosesPrize }, talkFacts());
    sawCap(m?.give || m?.id || e.id);
    // what this pop was is news from the next cap on (this cap was printed before it happened)
    capWriter.popped(kind, type.id);
    capWriter.did(`open:${type.id}`, { brand: capBrand(type) });
    if (g.streak >= 3 && !save.writer.done.streak3) capWriter.did('streak3');
    // the same brand opened first, three mixed packs running
    if (g.pack.opened === 1 && new Set(g.pack.slots.map((s) => s.type.id)).size > 1) {
      const f = save.writer.firsts; f.push(type.id); while (f.length > 3) f.shift();
      if (f.length === 3 && f.every((id) => id === type.id)) capWriter.did('sameFirst', { brand: capBrand(type) }, 4);
    }
    if (!m) { if (mach) machineCap(b, { fake, win: win && !title, loser: !win && !title && !e.next }); return; }      // (a prize that waited under this cap is a win like any other)
    if (m.give) {
      // a plain cap from the prize table, by name: the gift the cap writer hid for you, or a step of the opening run
      let pe = prizes.get(m.give);
      if (pe && features.parked(pe)) pe = prizes.get('points-250');      // (a parked cap, like the quarter while cash is parked: points instead)
      if (!pe) return;
      const lines = pe.lines.map((l) => fillPlaceholders(l, { count: g.count }));
      g.cap.reprint(sheet, { lines, size: pe.size, smudged: pe.smudged, contrast: capInk() }, T.feel.printFlaw);
      b.entry = pe; b.capLines = lines;
      return;
    }
    if (e.next && prizes.queued === e.next) prizes.queued = null;      // (only the debug picker gets here)
    if (win && !prizes.queued) prizes.queued = e.id;                   // the prize waits under the next cap
    const lines = m.lines.map((l) => fillPlaceholders(l, capFill(type, m.fill)));
    g.cap.reprint(sheet, { lines, size: m.size, smudged: m.smudged, contrast: capInk(), handwritten: m.handwritten, look: { style: m.style || '', power: T.writer.print, blocks: true } }, T.feel.printFlaw);
    b.entry = m; b.capLines = lines;
  }
  // ---------- DIOKO-KOLA: the bubble gum kola written by a machine ----------
  // (any bottle type with machine: true in config/bottles.json; its words are config/dioko.json, its sliders T.dioko)
  // Under its caps: hallucinated wins, printed big and confident, that glitch and resolve into an apology and a few
  // points; real wins (a little rarer than usual) printed just the same, so you cannot tell until the print settles;
  // and now and then a losing cap the machine wrote itself, in clean even dots, signed - DIOKO. It also slides itself
  // into your hand once a pack (see bringUp), and now and then sends the cash display back to 00/00/00 (see pop).
  const machineFx = { fakeNext: false, machineNext: false, pickNext: false, fooled: 0 };
  const machineOpened = () => bottles.types.filter((t) => t.machine).reduce((n, t) => n + (cassettes.state.n[t.id] || 0), 0);
  const capLook = (p, more = {}) => ({ lines: p.lines, size: p.size, contrast: capInk(), look: { ...p.look, ...more } });
  // the cap just popped off a machine bottle: decide what the machine does with it (it is printed again before anyone sees it)
  function machineCap(b, { fake, win, loser }) {
    let m = null;
    if (fake) { m = dioko.cap('fakeWins'); machineFx.fakeNext = false; }
    else if (loser && (machineFx.machineNext || Math.random() < T.dioko.machine)) { m = dioko.cap('machine'); machineFx.machineNext = false; }
    if (m) {
      g.cap.reprint(sheet, capLook(m), 0);
      b.entry = fake ? { ...m, win: m.lines.join(' '), fake: true } : m; b.capLines = m.lines;
      b.machine = fake ? 'fake' : null;
      sawCap(m.id);
      return;
    }
    // a real win prints just as big and sure of itself as a made-up one
    if (win) { g.cap.reprint(sheet, capLook({ lines: b.capLines, size: b.entry.size, look: { style: 'confident' } }), 0); b.machine = 'real'; }
  }
  // A machine win in front of you: it shows for a moment, then the print glitches and settles, into the win it was or
  // into an apology. (Nothing is paid, and the cap cannot be put down, until it has settled.)
  const settling = () => !!(g.inspect?.settle && !g.inspect.settle.done);
  function updateMachineSettle(i, dt) {
    const s = i.settle, D = T.dioko;
    s.t += dt;
    if (s.t < D.settle) return;
    const k = (s.t - D.settle) / Math.max(0.05, D.glitch);
    if (!s.glitching) {
      s.glitching = true;
      if (s.kind === 'fake') s.after = { ...(dioko.cap('apologies') || { id: 'dioko-sorry', kind: 'machine', lines: ['SORRY —'], size: 'big', look: { style: 'machine' } }) };
      sound.glitch(D.glitch, s.kind === 'fake');
    }
    const before = { lines: i.lines, size: i.entry.size, look: { style: 'confident' } };
    if (k < 1) {
      // a glitch frame every 50 ms: the print flickers and some dots scramble (a fake shows its apology through, more and more)
      if ((s.frame = (s.frame || 0) - dt) > 0) return;
      s.frame = 0.05;
      const flick = Math.random() < 0.35 ? 0.2 + Math.random() * 0.45 : 1;
      const fakeNow = s.kind === 'fake' && k > 0.45 && Math.random() < (k - 0.35) * 1.7;
      const scr = s.kind === 'fake' ? 0.12 + 0.6 * Math.sin(Math.min(1, k * 1.1) * Math.PI) : 0.14 * Math.sin(k * Math.PI);
      i.cap.reprint(sheet, capLook(fakeNow ? s.after : before, { scramble: fakeNow ? scr * 0.5 : scr, fade: flick }), 0);
      return;
    }
    s.done = true; i.settledAt = i.t;
    if (s.kind === 'fake') {
      // it was a guess: the apology, and a few points for the trouble
      const p = Math.max(0, Math.round(D.apology));
      i.entry = { ...s.after, award: p ? { points: p } : {} }; i.lines = s.after.lines;
      i.cap.reprint(sheet, capLook(s.after), 0);
      machineFx.fooled++;
      stamps.emit('fooled', { brand: i.brand });
      capWriter.did('fooled');
    } else i.cap.reprint(sheet, capLook(before), 0);
    reveal(i.entry, i.lines, i.ruined, i.lost);
    hintForState();
  }
  // the cash display goes back to 00/00/00 for a few seconds (only the display: the money is all there)
  function y2kFlicker() {
    if (!cashOn()) return false;      // (no cash display while cash is parked)
    if (!hud.y2k(Math.max(0.5, T.dioko.y2kSeconds))) return false;
    sound.y2k(Math.max(0.5, T.dioko.y2kSeconds));
    return true;
  }

  // ---------- the Display Vault: the bottle showcase (js/vault.js keeps the records, js/vaultview.js draws it) ----------
  const vaultIds = () => brandIds().slice().sort((a, b) => (seriesNo(a) || 99) - (seriesNo(b) || 99));      // in series order
  // (a label not yet tied to a bottle type in labels.json is matched by its name)
  const labelOf = (id) => labelsList().find((x) => x.type === id) || labelsList().find((x) => !x.type && x.name === bottles.get(id)?.name) || null;
  function seriesNo(id) { return labelOf(id)?.no || 0; }
  let LABELS = [];
  fetch('assets/img/labels/labels.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) { LABELS = (j.labels || []).map((l) => ({ ...l, series: j.series || 1 })); syncVault(); } }).catch(() => {});
  const labelsList = () => LABELS;
  const vaultTier = () => vault.tierIndex((id) => catalogue.owned(id));
  // the button's count, and the stamps that follow from the vault
  function syncVault() {
    const ids = vaultIds(), t = vault.tally(ids);
    // (parked: the button stays away. The records go on being kept, out of sight, so the vault comes back up to date)
    hud.setVault(t.n, t.total, features.on('vault') && (t.n > 0 || vault.state.opens > 0));
    stamps.set('vaultTotal', ids.length);
    stamps.set('vaultBronze', vault.count(ids, 1));
    stamps.set('vaultSilver', vault.count(ids, 2));
    stamps.set('factoryErrors', vault.state.errors);
  }
  // You opened a factory error: a FACTORY ERROR! stamp slams onto the screen and flies off into the VAULT button (the
  // bottle is on display there now, gold), and the cap writer has something to say about it on a later cap.
  function factoryError(b) {
    const e = b.error, first = vault.state.errors <= 1;
    const to = () => { const r = hud.el.vaultBtn?.getBoundingClientRect(); return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };
    setTimeout(() => {
      hud.stampSlam({ head: 'FACTORY ERROR!', name: b.type.name, line: `${String(e.says || '').toUpperCase()} · SAVED TO THE VAULT`, cls: 'factory', kind: 'failure', hold: 2, size: 1.1, y: 0.34,
        badge: '<div class="qc"><span>QUALITY</span><b>REJECT</b><span>LINE 2</span></div>', to,
        onLand: () => { shake.add(0.4); sound.play('stamp', { gain: 1 }) || sound.tap?.(1); }, onArrive: () => hud.vaultBump() });
    }, 550);
    stamps.emit('factoryError', { brand: b.type.id, kind: e.kind });
    capWriter.did(first ? 'factoryError' : 'factoryAgain');
    session.errors = (session.errors || 0) + 1;
    writeSave();
  }
  const vaultView = new VaultView($('hud'), {
    renderer: () => renderer, env: () => scene.environment, words: (t) => say(t),
    brands: () => vaultIds().map((id) => {
      const t = bottles.get(id), l = labelOf(id) || {};
      return { id, type: t, name: t.name, no: l.no || 0, series: l.series || 1, flat: t.flatLabel, info: vault.brand(id), rec: vault.state.brands[id] || null, level: vault.level(id),
        error: vault.errorOf(id), hint: lockedHint(t) };
    }),
    tier: () => vaultTier(),
    makeCap: (type, error) => new Cap(sheet, { lines: [], size: 'big' }, T.feel.printFlaw, kits.get(type.id)?.cap, { rust: type.rule === 'rusty' }),
    radio, sound,
    onClose: () => { g.paused = false; document.documentElement.classList.remove('vaultOpen'); radio.setVault(false); writeSave(); if (g.state === 'ready') g.readyAt = performance.now(); hintForState(); },
  });
  // what a locked slot says: when the brand turns up, or that you only have to open one
  function lockedHint(t) {
    if (save.seenTypes[t.id] || bottles.unlocked(t, save.packs + 1, everOpened()) || save.unlockAll) return 'Open one to put it on display.';
    return t.firstBottle >= 0 ? `Turns up after about ${t.firstBottle} bottles.` : `Turns up around six-pack ${t.firstPack}.`;
  }
  function openVault() {
    if (!features.on('vault')) return false;
    if (vaultView.isOpen || catView.isOpen || deck.isOpen || hud.settingsOpen || catBusy() || mouse.down) return false;
    sound.unlock();
    g.paused = 'vault';           // the game waits while you look (see frame)
    hud.catTip(false);
    vault.state.opens++;
    capWriter.did('vault');
    document.documentElement.classList.add('vaultOpen');
    radio.setVault(true);
    vaultView.open();
    syncVault(); writeSave();
    return true;
  }
  // the cap writer notices the phone turned sideways again, the first time after it was played upright
  function turnSeen() {
    if (!upright && turnFrom && save.upright === 1) { save.upright = 2; capWriter.did('turn:sideways', null, 8); writeSave(); }
  }
  // something in the room was hit (in a round, or by a cap thrown from the desk)
  function writerHit({ thing, broke }) {
    capWriter.did('hit'); capWriter.did(`hit:${thing}`);
    if (broke) capWriter.did(`break:${thing}`);
    if (g.round) (g.round.hitKinds ||= new Set()).add(thing);
  }
  // The cap writer off the cap, every frame: the CAP DARE sticker and its bonus, and the words that turn up where they
  // should not be (in the hint bar here; the catalogue and the six-pack card ask for theirs when they open).
  function writerTick() {
    for (const o of capWriter.take()) {
      if (o.type === 'dared') writerFx.dared = { text: o.text, at: g.count };      // (the sticker goes up when the cap is read: see reveal)
      else if (o.type === 'dare') {
        hud.dare({ text: o.text, done: o.won ? 'won' : 'lost', bonus: o.points });
        if (o.won) { if (o.points) { g.points += o.points; hud.setPoints(g.points, grandPoints(), o.points); sound.coin(true); } sound.win(); } else sound.lose();
        session.dares = (session.dares || 0) + 1; if (o.won) session.daresWon = (session.daresWon || 0) + 1;
        writeSave(); logSoon();
      }
    }
    if (writerFx.dared && g.count > writerFx.dared.at) showDare();    // (a dare nobody read still stands, from the next bottle)
    if (!capWriter.dare && hud.dareOn === 'on') hud.dare(null);       // (called off: the debug panel)
    const now = performance.now(), busy = g.state === 'hooked' || !!g.grip || !!g.round || g.away || g.intro || g.introRising || g.paused || g.statsOpen;
    const h = writerFx.hint;
    if (h && (now > h.until || busy)) { writerFx.hint = null; hintForState(); }     // back as if nothing happened (at once, if you take hold of the cap)
    // one look per bottle: a fresh bottle, your hands free, nothing else in the hint bar
    const b = g.bottle;
    if (b && writerFx.bottle !== b && g.state === 'ready' && !b.open && !busy && g.firstOpenDone && !hud.said('hint')) {
      writerFx.bottle = b;
      const e = capWriter.escape('hint');
      if (e) writerSays(e);
    }
  }
  function showDare() {
    const d = writerFx.dared; writerFx.dared = null;
    if (d && capWriter.dare) { hud.dare({ text: d.text }); sound.tap(0.6); }
  }
  function writerSays(e) {
    if (e.where === 'hint') { writerFx.hint = null; hud.say('hint', e.text, 1); writerFx.hint = { until: performance.now() + T.writer.escapeSeconds * 1000 }; return true; }
    if (e.where === 'catalogue') return catView.isOpen && catView.whisper(e.text, T.writer.escapeSeconds * 1000);
    return false;
  }

  // The bottle is held up in front of you (left hand, out of frame), leaning toward the opener hand.
  // b.show (0-1) blends in the whole-bottle view a new bottle arrives in: further off and more upright, so all of it
  // and its front label are in the picture (see the arrival, below).
  function poseBottle(b, dy = 0, dx = 0) {
    const s = T.scene, L = T.labels, k = smooth(clamp(b.show || 0, 0, 1)), mix = (a, c) => a + (c - a) * k;
    b.group.position.set(mix(s.heldX, L.showX) + dx, mix(s.heldY, L.showY) + dy, mix(s.heldZ, L.showZ));
    b.group.rotation.set(THREE.MathUtils.degToRad(mix(s.heldLean, L.showLean)), 0, -THREE.MathUtils.degToRad(mix(s.heldTilt, L.showTilt)));
    // a small bottle is held higher, so its cap is where the cap always is (in the whole-bottle view it stands at its own height)
    if (b.size !== 1) b.group.position.add(_poseUp.set(0, 1, 0).applyEuler(b.group.rotation).multiplyScalar(BOTTLE_TOP * (1 - b.size) * (1 - k)));
  }
  const _poseUp = new THREE.Vector3();

  // ---------- arrival: the whole bottle first, then the cap ----------
  // A new bottle slides up into the whole-bottle view, so you see its front label, holds there a moment, then eases
  // to the usual cap view. The first time a brand turns up it holds a little longer and its name is shown.
  // You never have to wait for it: the cap can be hooked wherever it is, and pressing the mouse button (or hooking)
  // brings the bottle straight to the cap view.
  function beginArrival(b) {
    const L = T.labels, first = !save.seenTypes[b.type.id];
    const hold = L.arriveHold > 0 ? L.arriveHold + (first ? L.arriveFirst : 0) : 0;
    b.show = hold > 0 ? 1 : 0;
    b.arrive = hold > 0 ? { hold, first, fast: false, name: 0 } : null;
    // a warm bottle turns up already shaken (it rode around in the trunk), and takes longer to calm down by itself
    if (b.type.rule === 'warm' && !b.open) { b.settleScale = Math.max(0.2, T.rules.warmSettle); shakeBottle(b); }
  }
  function updateArrival(dt) {
    const b = g.bottle, a = b.arrive;
    if (!a) {
      if (b.show > 0) b.show = Math.max(0, b.show - dt / 0.18);
      hud.brand(null);
      return;
    }
    if (b.open || !bottleIsHeld(b) || g.state === 'hooked' || g.round || g.away) a.fast = true;
    if (a.fast) a.hold = 0;
    else if (!g.swap && !g.intro && !g.introRising) a.hold -= dt;          // the hold starts once it is up
    if (a.hold <= 0) {
      b.show = Math.max(0, b.show - dt / (a.fast ? 0.18 : Math.max(0.05, T.labels.arriveEase)));
      if (b.show <= 0) b.arrive = null;
    }
    // the brand's name, beside the bottle, the first time it turns up
    const named = a.first && a.hold > 0 && !a.fast && b.group.visible && (!g.swap || g.swap.t > 0.5 * T.feel.swapSeconds) && !g.intro && !g.introRising;
    if (named) {
      hud.brand({ name: b.type.name, standard: b.type === bottles.standard, hint: b.type === bottles.standard ? '' : b.type.hint || '' });
    } else hud.brand(null);
  }
  const _brandAt = new THREE.Vector3();
  // The cap can be hooked as soon as the bottle is in sight: in the whole-bottle view, and while it is still coming up.
  const canHook = () => !!g.cap && !g.bottle.open && (g.state === 'ready'
    || (g.state === 'waiting' && !!g.swap && g.swap.t > 0.3 * T.feel.swapSeconds && !g.drinking && !g.choosing && !g.statsOpen && !g.away));

  const hudEl = $('hud');

  function spawnBottle(dy = 0, type = bottles.standard, error = null) {
    const b = new Bottle(type, { error });
    b.type = type;
    b.error = error || null;          // its factory error, if it is one (config/vault.json)
    // the bottles that open differently (rule, in config/bottles.json)
    b.leversLeft = type.rule === 'rusty' ? Math.max(1, Math.round(T.rules.rustyLevers)) : 1;   // a rusty cap only bends until its last lever
    b.stuck = 0;                                                                               // how bent those levers have left it
    b.hand = type.tool === 'hand' || type.rule === 'twist';                                    // opened by hand: the opener is put away (see the hand)
    if (error?.kind === 'welded') { b.hand = false; b.leversLeft = Math.max(1, Math.round(T.vault.weldLevers)); }   // welded on: even a twist-off needs the opener, and several levers
    b.twist = b.hand ? { turn: 0, angle: 0, skids: 0, clicks: 0, slips: 0, hissed: false } : null;
    b.contactShadow.visible = false; b.glow.visible = false; // not on the desk
    poseBottle(b, dy);
    const { cap, entry, lines, queued } = newCapFor(g.count + 1, type);
    b.entry = entry; b.capLines = lines; b.capQueued = queued;
    b.capSeat.add(cap.group);
    if (error?.kind === 'double') {
      // two caps stacked on one bottle: the spare sits on top of the real one and flies off with it
      const spare = new Cap(sheet, { lines: [], size: 'big' }, T.feel.printFlaw, kits.get(type.id)?.cap, { rust: type.rule === 'rusty' });
      spare.group.position.y = CAP_H * 0.97; spare.group.rotation.set(0.07, 0.6, -0.05);
      cap.body.add(spare.group);
    }
    b.foamHead = new FoamHead(type.foamTint ? { foam: type.foamTint, soda: type.tint } : null);     // (DIOKO-KOLA foams bubble gum pink)
    b.foamHead.mesh.position.y = BOTTLE_TOP - 0.15;
    b.group.add(b.foamHead.mesh);
    scene.add(b.group);
    return { b, cap };
  }

  // world position of the cap edge on a side, following the bend
  // Opener orientation: handle comes toward you from the lower right (first person, right hand).
  const UP = new THREE.Vector3(0, 1, 0);
  function handleDir(yaw, lift) {
    return new THREE.Vector3(Math.sin(yaw) * Math.cos(lift), Math.sin(lift), Math.cos(yaw) * Math.cos(lift));
  }
  function openerQuat(yaw, lift, roll) {
    const h = handleDir(yaw, lift);
    const n = UP.clone().addScaledVector(h, -UP.dot(h)).normalize().applyAxisAngle(h, roll); // face as up as it can be
    const y = new THREE.Vector3().crossVectors(n, h);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(h, y, n));
  }
  // Direction (in the cap's own frame) of the edge being pried: the one under the handle.
  function hookAngle(cap = g.cap) {
    const q = cap.group.getWorldQuaternion(new THREE.Quaternion()).invert();
    const d = new THREE.Vector3(Math.sin(T.feel.openerYaw), 0, Math.cos(T.feel.openerYaw)).applyQuaternion(q);
    return Math.atan2(d.z, d.x);
  }
  // world position of that cap edge, following the bend
  function rimWorld(cap = g.cap) {
    const a = cap.bend, ang = hookAngle(cap), r = CAP_R + 0.17 * a + 0.02;
    return cap.group.localToWorld(new THREE.Vector3(Math.cos(ang) * r, 0.62 * a + 0.05, Math.sin(ang) * r));
  }
  // cursor onto a camera-facing plane through a point
  function screenToPlaneAt(x, y, point) {
    _ray.setFromCamera(new THREE.Vector2((x / W()) * 2 - 1, -(y / H()) * 2 + 1), camera);
    const n = camera.getWorldDirection(new THREE.Vector3());
    const t = point.clone().sub(_ray.ray.origin).dot(n) / _ray.ray.direction.dot(n);
    return _ray.ray.origin.clone().addScaledVector(_ray.ray.direction, t);
  }

  // ---------- hint / HUD ----------
  const writerFx = { hint: null, bottle: null };     // the cap writer off the cap (see writerTick): words in the hint bar, and the bottle last looked at
  function setHint(text, level = 2) { if (writerFx.hint) return; hud.say('hint', say(text), level); }      // (the message strip: 2 = an instruction)
  function updateCount() {
    const t = g.times;
    const last = t.length ? t[t.length - 1] : null;
    const avg = t.length ? t.reduce((a, b) => a + b, 0) / t.length : null;
    hud.setStats(`Opened ${g.count}${last != null ? `  ·  last ${last.toFixed(1)}s  ·  avg ${avg.toFixed(1)}s` : ''}`);
  }
  updateCount();
  // ---------- progress that carries over between visits: cash, points, prizes, letters ----------
  const SAVE_KEY = 'pda.save';
  const save = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch { return {}; } })();
  save.prizes ??= {}; save.letters ??= {}; save.sets ??= 0; save.taught ??= {};
  // what the cap writer remembers: how far the story has got, the beats found, what you have done (js/capwriter.js).
  // A fresh save gets the opening run. One that is already past it keeps its bottle count (so its act) and skips it.
  {
    const st = save.stamps?.stat || {}, had = Math.max(st.bottles || 0, save.cat?.bottles || 0);
    save.writer = capWriter.bind(save.writer || {}, T.writer, { bottles: had, done: [st.cleanPops ? 'clean' : '', st.runs ? 'run' : '', 'slip'].filter(Boolean) });
  }
  // rounds used to pay about five times as much: bring an old best round down to the new scale
  if ((save.econ || 1) < 2) { if (save.roundBest) save.roundBest = Math.round(save.roundBest * T.round.payScale); save.econ = 2; }
  // Points are a currency: you spend them in the catalogue. g.points is what you have; g.earned is everything you ever
  // earned, which only goes up (it is what a later catalogue edition's arrival and the playtest log count).
  g.cash = save.cash || 0; g.streak = 0;
  g.earned = save.earned ?? save.points ?? 0;
  {
    let have = save.points || 0;
    Object.defineProperty(g, 'points', { enumerable: true, get: () => have, set: (v) => { if (v > have) g.earned += v - have; have = v; } });
  }
  // The catalogue's memory (what is owned, in the post, circled). Points used to win the mail-in prizes by themselves
  // as your total passed each mark: a save from then keeps the prizes it was given, and all its points to spend.
  save.cat = catalogue.bind(save.cat || {});
  save.tapes = cassettes.bind(save.tapes || {});   // cassette singles: which are owned, and bottles opened of each brand
  save.vault = vault.bind(save.vault || {}, { opened: save.tapes.n, seen: save.seenTypes || {} });   // the Display Vault: what you have done with each brand (js/vault.js)
  if (save.tiers > 0) for (const id of ['sticker', 'keychain', 'trucker-hat', 't-shirt', 'sunglasses', 'denim-jacket', 'boombox', 'mountain-bike', 'leather-jacket', 'go-kart', 'speedboat', 'fighter-jet'].slice(0, save.tiers)) save.cat.owned[id] ||= 1;
  delete save.tiers;
  const writeSave = () => {
    if (g.resetting) return;
    save.cash = g.cash; save.points = g.points; save.earned = g.earned;
    stamps.dirty = false;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ }
  };
  // Cash, unless it is parked (config/features.json): then what paid cash pays points (T.feel.centPoints a cent), and the
  // cash a save already has stays in it, untouched, for when cash is back.
  const cashOn = () => features.on('cash');
  const centPoints = (c) => Math.max(0, Math.round((c || 0) * Math.max(0, T.feel.centPoints)));
  function payCents(cents, show = true) {
    if (!(cents > 0)) return;
    if (cashOn()) { g.cash += cents; if (show) hud.setCash(g.cash, cents); return; }
    const p = centPoints(cents);
    g.points += p;
    if (show && p) { hud.reveal('jet'); hud.setPoints(g.points, grandPoints(), p); }
  }
  const econ = () => ({ basePoints: [10, 40], streakStep: 0.25, streakMax: 8, squirmFrom: 0.5, squirmBonusAt100: 1, ...(prizes.table.economy || {}) });
  // the catalogue: which edition is on the desk, and the thing circled in it
  const catCtx = () => ({ earned: g.earned, bottles: save.cat.bottles, now: new Date() });
  const grandPoints = () => catalogue.grand(catCtx())?.price || prizes.grand.points;
  const goalNow = () => { const it = catalogue.circledItem(); return it ? { name: it.name, price: it.price } : null; };
  const lettersCfg = () => prizes.table.letters || { word: 'FIGHTER JET', reward: { points: 50000, prize: 'FIGHTER JET POSTER' } };
  const refreshProgress = (delta = 0) => {
    hud.setGoal(goalNow());
    hud.setPoints(g.points, grandPoints(), delta);
    hud.setLetters(lettersCfg().word, save.letters, Object.values(save.prizes).reduce((a, b) => a + b, 0));
  };
  hud.setCash(g.cash);
  refreshProgress();
  if (g.cash > 0 && cashOn()) hud.reveal('cash');
  if (g.points > 0) hud.reveal('jet');

  // ---------- the opening ----------
  // New players: close on the magazine ad, click the coupon, pull back to the desk, a six-pack lands
  // and the first bottle comes up. Its cap is always PLEASE DRINK AGAIN, which is the title card.
  // Returning players skip it and get a welcome back. ?intro=1 in the address forces it.
  const returning = g.earned > 0 || Object.keys(save.prizes).length > 0;
  session.isNew = !returning; session.points0 = g.earned;
  const willIntro = new URLSearchParams(location.search).has('intro') || !returning;

  // ---------- the six-pack: a mix of bottle types, opened in the order you pick ----------
  // Each pack is dealt from config/bottles.json. Types unlock by bottles opened ever (firstBottle), at most one new type
  // per pack, and it comes with the pack after its number is reached. You pick the next bottle by clicking it in the pack panel (or pressing
  // its number); when every bottle left is the same type there is nothing to choose and the next one just comes up.
  save.packs ??= 0; save.seenTypes ??= {};
  function dealPack() {
    const n = save.packs + 1;
    const { ids, fresh } = bottles.deal(n, Math.max(1, Math.round(T.feel.packSize)), save.seenTypes, !!save.unlockAll, everOpened());
    return { n, total: ids.length, opened: 0, slots: ids.map((id) => newSlot(bottles.get(id))), order: [], next: null, fresh };
  }
  // one bottle in a six-pack. Once in T.vault.errorOdds it is its brand's factory error (config/vault.json), which you can
  // spot before you open it: in your hand and, with a sharp eye, in the pack panel.
  function newSlot(type, error = features.on('vault') ? vault.roll(type.id) : null) {      // (no factory errors while the vault is parked)
    const slot = { type, state: 'full', error };
    if (error?.kind === 'misprint' && error.paint?.flat && type.flatLabel) misprintFlatUrl(type.flatLabel, error.paint.flat).then((url) => { slot.flatErr = url; if (g.pack?.slots.includes(slot)) showPack(); });
    return slot;
  }
  function showPack(o = {}) {
    const p = g.pack, std = bottles.standard;
    hud.setPack(p.slots.map((s, i) => ({
      state: s.state === 'full' && p.next === i ? 'next' : s.state,
      tint: s.error?.kind === 'silver' ? s.error.tint || '#d4dae2' : s.type.tint, band: s.type.labelColor, size: s.error?.kind === 'minilabel' ? 1 : s.type.size, labelSize: s.error?.kind === 'minilabel' ? s.type.size : 1,
      short: s.error?.short || s.type.short, name: s.type.name, hint: s.type.hint, flat: s.flatErr || s.type.flatLabel, err: s.error?.kind || '',
      isNew: s.type !== std && !save.seenTypes[s.type.id],
    })), o);
  }
  const fullSlots = () => g.pack.slots.map((s, i) => (s.state === 'full' ? i : -1)).filter((i) => i >= 0);
  // is there anything to choose between? (two different types still unopened)
  const packChoice = () => new Set(fullSlots().map((i) => g.pack.slots[i].type.id)).size > 1;
  // the bottle that comes up without asking: the one you picked ahead, or the only kind left
  function autoPick() {
    const p = g.pack, full = fullSlots();
    if (p.next != null && p.slots[p.next]?.state === 'full') return p.next;
    return full.length && !packChoice() ? full[0] : null;
  }
  // bring bottle i of the pack up into your hand
  function bringUp(i, rise = true) {
    const p = g.pack, old = g.bottle;
    // DIOKO-KOLA knows what you want. The first time in a pack you pick another bottle while one is still in it, there
    // is a chance (T.dioko.pickChance) it slides into your hand instead. One chance a pack, and never for the last bottle.
    if (rise && packChoice() && !p.slots[i].type.machine && !p.machineRolled && fullSlots().length > 1) {
      const mine = fullSlots().filter((j) => p.slots[j].type.machine);
      if (mine.length) {
        p.machineRolled = true;
        if (machineFx.pickNext || Math.random() < T.dioko.pickChance) {
          machineFx.pickNext = false;
          i = mine[Math.floor(Math.random() * mine.length)];
          { const name = p.slots[i].type.name; setTimeout(() => hud.say('machine', `${name} picked for you.`, 2, 4), 150); }     // (just after the bottle comes up, so it is the newest line in the strip)
          sound.glitch(0.18, false);
        }
      }
    }
    const slot = p.slots[i];
    if (packChoice()) { talk.choice = true; if (i !== fullSlots()[0]) { talk.jumped = true; capWriter.did('pick'); } }   // (for the cap that notices you always open them left to right)
    if (g.forceType) { slot.type = bottles.get(g.forceType) || slot.type; slot.error = null; g.forceType = null; }   // debug: Next bottle type
    if (g.forceError && features.on('vault')) { slot.error = vault.errorOf(slot.type.id); g.forceError = false; }                           // debug: the next bottle is its factory error
    slot.state = 'held'; p.next = null;
    g.choosing = false;
    const s = spawnBottle(rise ? -SWAP_DROP : 0, slot.type, slot.error);
    s.b.slot = slot;
    if (rise) g.swap = { t: 0, landed: false };
    if (rise || !willIntro) beginArrival(s.b);     // (the opening starts the first bottle's arrival itself)
    g.bottle = s.b; g.cap = s.cap;
    if (old && old.pendingDispose) old.dispose();
    showPack();
  }
  // nothing in your hand until you pick: an unseen stand-in, so the rest of the game still has a bottle to point at
  function emptyHand() {
    const b = new Bottle(bottles.standard);
    b.type = bottles.standard;
    b.foamHead = new FoamHead();
    b.group.add(b.foamHead.mesh);
    b.group.position.set(0, -500, 0);
    b.open = true; b.putDown = { t: 0, done: true }; b.pendingDispose = true;
    g.bottle = b; g.cap = null;
  }
  // take the next bottle, or wait for the player to pick one
  function takeNext(show = 0) {
    const i = autoPick();
    if (i != null && !(show > 0)) { bringUp(i); return; }
    g.choosing = true; g.autoUp = i != null ? show : 0;      // (show: a new pack is looked at for this long first)
    showPack({ peek: true });
  }
  function pickBottle(i) {
    const p = g.pack, slot = p.slots[i];
    if (!slot || slot.state !== 'full' || g.away || g.round || g.intro || g.introRising || g.statsOpen || room.editing) return;
    sound.unlock();
    sound.play('clink', { gain: 0.4, rate: 1.25 });
    if (g.choosing) { g.autoUp = 0; bringUp(i); hintForState(); }
    else { p.next = p.next === i ? null : i; showPack(); }   // picked ahead: it comes up when the one in your hand is done
  }
  hud.onPick = pickBottle;
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key)) return;
    if (e.target?.closest?.('.lil-gui, input, textarea, select')) return;   // typing a number into the tuning panel
    pickBottle(+e.key - 1);
  });
  g.pack = dealPack();
  {
    // the first bottle: straight into your hand, unless there is a choice to make (the opening always starts with one in hand)
    const i = autoPick() ?? (willIntro ? 0 : null);
    if (i != null) bringUp(i, false);
    else { emptyHand(); g.state = 'waiting'; g.choosing = true; }
  }

  function startIntro() {
    g.intro = true;
    canvas.classList.add('introZoom');
    g.bottle.group.visible = false;
    hud.intro(true, capPortrait(renderer, scene.environment, sheet, ['JUST', 'DRINK.']));
    setHint('');
    prizes.queued = 'please-drink-again';
    reprintCap();
    g.titlePending = true;
  }
  // The ad itself, once you have clicked the coupon: three lines come down, each with a thunk and a jolt, the radio
  // comes in with the cap, and the game starts by itself. Another click (not a double click's second half) skips it.
  let adTimers = [], adT0 = 0;
  function playAd() {
    if (!g.intro || g.introAd) return;
    g.introAd = true; adT0 = performance.now();
    sound.unlock();
    const A = T.intro, land = 0.17;          // (a line lands about this long after it starts to come down)
    hud.introPlay([A.line1, A.line2, A.cap]);
    const at = (s, f) => adTimers.push(setTimeout(() => { if (g.intro) f(); }, s * 1000));
    at(A.line1 + land, () => { sound.stamp(0); shake.add(0.2); });
    at(A.line2 + land, () => { sound.stamp(0); shake.add(0.16); });
    at(A.cap + land + 0.08, () => { sound.capTap(1); sound.stamp(0); shake.add(0.12); if (A.radio) g.radioEarly = true; });
    at(A.cap + A.hold, endIntro);
  }
  function introInput() {
    if (!g.intro) return;
    if (!g.introAd) playAd(); else if (performance.now() - adT0 > 600) endIntro();
  }
  function endIntro() {
    if (!g.intro) return;
    for (const t of adTimers) clearTimeout(t);
    adTimers = []; g.introAd = false;
    g.intro = false; g.introRising = true;
    session.adSec = (performance.now() - session.t0) / 1000;
    sound.unlock();
    hud.intro(false);
    canvas.classList.add('introOut'); canvas.classList.remove('introZoom');
    setTimeout(() => canvas.classList.remove('introOut'), 1500);
    setTimeout(() => { sound.pack(); shake.add(0.18); showPack({ arrive: true }); }, 900);
    setTimeout(() => {
      g.introRising = false;
      g.bottle.group.visible = true;
      g.swap = { t: 0, landed: false };
      beginArrival(g.bottle);
      poseBottle(g.bottle, -SWAP_DROP);
    }, 1500);
  }
  addEventListener('keydown', (e) => { if (g.intro && (e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); introInput(); } });
  hud.el.intro.addEventListener('pointerdown', (e) => { e.stopPropagation(); introInput(); });
  if (willIntro) startIntro();
  else setTimeout(() => {
    if (uiQuiet) return;                 // (the UI review pictures the desk without it)
    const goal = goalNow(), can = catalogue.affordable(g.points, catCtx()).length;
    hud.callout({ title: 'WELCOME BACK!', sub: `${g.points.toLocaleString('en-US')} PTS`, hold: 4,
      fine: can ? 'You can afford something in the catalogue on the desk.' : goal ? `Saving for: ${goal.name}. ${(goal.price - g.points).toLocaleString('en-US')} points to go.` : 'Spend them in the catalogue on the desk.' });
  }, 900);
  hud.el.prizeBtn.addEventListener('click', (e) => { e.stopPropagation(); showPrizeBoard(); });
  addEventListener('keydown', (e) => { if ((e.key === 'p' || e.key === 'P') && !e.repeat && !e.ctrlKey && !e.metaKey && !g.away && !room.editing) showPrizeBoard(); });

  function addPrize(name) { save.prizes[name] = (save.prizes[name] || 0) + 1; }
  function showPrizeBoard() {
    // (a parked prize, like the stress ball while toys are parked, is left off the board: it stays in the save)
    const parkedNames = new Set(catalogue.everyItem().filter((it) => catalogue.parked(it)).map((it) => it.name));
    const won = Object.entries(save.prizes).filter(([name]) => !parkedNames.has(name));
    const goal = goalNow(), post = save.cat.orders.filter((o) => !catalogue.parked(o.id)).map((o) => catalogue.item(o.id)?.name).filter(Boolean);
    const word = lettersCfg().word;
    const have = { ...save.letters };
    const spelled = [...word].map((c) => (c === ' ' ? ' ' : (have[c] = (have[c] || 0) - 1) >= 0 ? c : '_')).join('');
    hud.showCard({
      kicker: 'YOUR PRIZE BOARD',
      big: won.length ? `${won.reduce((a, [, n]) => a + n, 0)} PRIZES` : 'NOTHING YET',
      rows: [
        ...(won.length ? won.map(([name, n]) => [name, '', n > 1 ? `×${n}` : '✔']) : [['Keep drinking.', '', '']]),
        [`<b>${word}</b> letters`, '', `<span class="spell">${spelled}</span>`],
        ...(save.sets ? [['Words spelled', '', save.sets]] : []),
        ...(save.rounds ? [['Shooting rounds', '', `${save.rounds} · best ${(save.roundBest || 0).toLocaleString('en-US')} pts`]] : []),
        ...(T.feel.capFling || save.rounds ? [['Things in the room hit', '', `${everHit()} / ${room.total}`]] : []),
        ...(post.length ? [['In the post', '', post.join(', ')]] : []),
        [goal ? `Saving for: ${goal.name}` : 'Points to spend (catalogue: C)', '', goal ? `${Math.max(0, goal.price - g.points).toLocaleString('en-US')} pts to go` : `${g.points.toLocaleString('en-US')} pts`],
      ],
      button: 'BACK ▶',
    });
  }

  // Every cap you read pays some points. Three things raise them: your streak (it grows with every clean pop,
  // and a sloppy pop, a slip or a foam-over ends it), a clean pop (worth more the faster your heart) and a full bladder.
  function payPoints(ruined) {
    const e = econ();
    if (ruined) return 0;
    const base = Math.round(e.basePoints[0] + Math.random() * (e.basePoints[1] - e.basePoints[0]));
    const parts = [];
    let mult = 1;
    if (g.streak >= 2) { const k = (g.streak - 1) * e.streakStep; mult += k; parts.push(`STREAK ×${g.streak}`); }
    const lp = g.lastPop || {};
    if (lp.kind === 'clean' && lp.bonus > 0) { mult += lp.bonus; parts.push(`CLEAN POP +${Math.round(lp.bonus * 100)}%`); }
    else if (lp.kind === 'sloppy') parts.push('SLOPPY POP');
    const sb = T.feel.bladderRun && g.bladder > e.squirmFrom ? e.squirmBonusAt100 * (g.bladder - e.squirmFrom) / Math.max(0.01, 1 - e.squirmFrom) : 0;
    if (sb > 0.05) { mult += sb; parts.push(`SQUIRM +${Math.round(sb * 100)}%`); }
    let pts = Math.round(base * mult);
    const pp = petNow();
    if (pp?.sulk) pp.st.sulk--;      // (one cap of its sulk served)
    else if (pp?.pays && T.prizes.petPay > 0) { pts += Math.round(T.prizes.petPay); parts.push(`PET +${Math.round(T.prizes.petPay)}`); }
    g.points += pts;
    hud.pointsTick(pts, parts);
    return pts;
  }


  // Letter caps: collect the letters of the word; spelling it all pays the big reward.
  function addLetter(L) {
    save.letters[L] = (save.letters[L] || 0) + 1;
    stamps.max('letters', heldLetters());
    const word = lettersCfg().word.replace(/ /g, '');
    const need = {}; for (const c of word) need[c] = (need[c] || 0) + 1;
    const done = Object.entries(need).every(([c, n]) => (save.letters[c] || 0) >= n);
    if (!done) return false;
    for (const [c, n] of Object.entries(need)) save.letters[c] -= n;
    save.sets++;
    const r = lettersCfg().reward || {};
    if (r.points) g.points += r.points;
    if (r.prize) addPrize(r.prize);
    return r;
  }
  showPack();   // (it peeks in when the six-pack lands)

  // ---------- achievements: proof of purchase stamps (config/achievements.json, score kept by js/stamps.js) ----------
  // The game tells the stamp keeper what happens (stamps.emit) and what the running numbers are (stamps.set, add, max,
  // mark). A stamp that is earned pays its small reward at once and joins a queue; its toast and thunk wait until you
  // are not in the middle of an open.
  save.stamps ??= {};
  const stampQueue = [];
  let stampWait = 3, showHiddenStamps = false;
  const oldSave = !save.stamps.stat;      // a save from before there were stamps: count what can still be counted
  // (the cap writer hears about what is hit in the room from the same call the stamps do)
  { const emit = stamps.emit.bind(stamps); stamps.emit = (ev, f = {}) => { if (ev === 'hit') writerHit(f); emit(ev, f); }; }
  stamps.bind(save.stamps, (a) => {
    const r = a.reward || {};
    if (r.points) g.points += r.points;
    if (r.cents) payCents(r.cents, false);
    session.stamps.push(a.name); g.stats.stamps++; g.stats.packStamps++;
    stampQueue.push(a);
    writeSave(); logSoon();
  });
  const brandIds = () => bottles.types.filter((t) => t.weight > 0 || t === bottles.standard).map((t) => t.id);
  const capIds = () => prizes.table.entries.map((e) => e.id);
  // What a round can show: the part of the picture the view pushes in on. A thing that stands outside it (a crate by
  // the desk) can never be hit, so it does not count toward "break everything" or "things in the room hit".
  const canBeHit = (t) => {
    const z = Math.max(1, T.round.zoom), h = 0.5 / z, cx = clamp(T.round.centerX, h, 1 - h), cy = clamp(T.round.centerY, h, 1 - h), r = t.rect;
    return !r || (r[2] > cx - h && r[0] < cx + h && r[3] > cy - h && r[1] < cy + h);
  };
  room.canHit = canBeHit;
  const thingIds = () => room.things.filter(canBeHit).map((t) => t.id);
  const wordLetters = () => [...new Set(lettersCfg().word.replace(/ /g, ''))];
  const heldLetters = () => wordLetters().filter((c) => (save.letters[c] || 0) > 0).length;
  // the numbers that follow from the rest of the save and from the config files
  const ranksHit = new Set();      // the ranks of army man hit in this visit (the stamp CHAIN OF COMMAND wants all five in one)
  function syncStamps() {
    stamps.set('ranksTotal', RANKS.length);
    stamps.set('ranksVisit', ranksHit.size);       // (kept in the save like the rest, so it is put back to nothing when the page opens)
    stamps.set('brandsTotal', brandIds().length);
    stamps.set('brands', brandIds().filter((id) => save.seenTypes[id]).length);
    syncVault();
    stamps.set('lettersTotal', wordLetters().length);
    stamps.max('letters', heldLetters());
    stamps.set('capMessagesTotal', capIds().length);
    stamps.mark('caps', null, 'capMessages', capIds());
    stamps.set('thingsTotal', thingIds().length);
    stamps.mark('things', null, 'thingsBroken', thingIds());
    stamps.set('cassettesTotal', cassettes.total);
    stamps.set('cassettes', cassettes.count);
    stamps.max('packs', save.packs || 0);
    stamps.max('rounds', save.rounds || 0);
    stamps.max('runs', saved.runs || 0);
    stamps.check();
  }
  if (oldSave) stamps.max('bottles', (save.packs || 0) * Math.max(1, Math.round(T.feel.packSize)));
  syncStamps();
  const stampReward = (a) => (cashOn() ? [a.reward?.points && `+${a.reward.points} PTS`, a.reward?.cents && `+${a.reward.cents}¢`]
    : [(a.reward?.points || a.reward?.cents) && `+${(a.reward.points || 0) + centPoints(a.reward.cents)} PTS`]).filter(Boolean).join(' ');
  const stampsWaiting = () => stampQueue.filter((a) => !a.tape).length, tapesWaiting = () => stampQueue.filter((a) => a.tape).length;
  const stampCount = () => hud.setStamps(stamps.earned - stampsWaiting(), stamps.list.length);   // (one still waiting to land is not on the button yet)
  stampCount();
  // the slam: a big stamp comes down mid-screen with a thunk and a shake, then shrinks away into the STAMPS button
  function slamStamp(o, onArrive = null) {
    const S = T.stamps;
    hud.stampSlam({ ...o, hold: S.hold, size: S.size, y: S.y, onLand: () => shake.add(S.shake), onArrive });
    sound.stamp(SLAM_MS / 1000 - 0.01);
  }
  function updateStamps(realDt) {
    stamps.max('peakBpm', Math.round(bpm()));
    for (const c of cassettes.due()) earnTape(c);      // (the slider was lowered: a count that is already there earns now)
    stampWait -= realDt;
    if (uiQuiet && stampQueue.length) { stampQueue.length = 0; stampCount(); }      // (the UI review: no slams across the picture)
    if (!stampQueue.length || stampWait > 0) return;
    // It lands in the middle of the screen, so it picks its moment: never while you are opening a bottle or reaching
    // for the cap, never over a cap you are reading, and a beat after a pop so the verdict is read first. In practice
    // it comes down as the cap settles on the desk, or as you put a cap down.
    const opening = g.state === 'hooked' || g.grip?.mode === 'twist' || g.p > 0.02;
    const reaching = g.state === 'ready' && !g.round && !g.swap && !g.choosing && !!g.cap && (mouse.down || g.hookable);
    const reading = g.state === 'flipping' || g.state === 'inspect' || hud.el.titleCard.classList.contains('show');
    if (opening || reaching || reading || g.intro || g.introRising || time - (g.popAt ?? -9) < T.stamps.afterPop) return;
    const a = stampQueue.shift(), r = a.reward || {};
    if (a.tape) { slamTape(a.tape, a.how); stampWait = T.stamps.hold + 1.5; return; }
    slamStamp({ name: a.name, kind: a.kind, reward: stampReward(a), n: stamps.earned - stampsWaiting(), total: stamps.list.length }, stampCount);
    if (r.points || (r.cents && !cashOn())) hud.setPoints(g.points, grandPoints(), (r.points || 0) + (cashOn() ? 0 : centPoints(r.cents)));
    if (r.cents && cashOn()) hud.setCash(g.cash, r.cents);
    stampWait = T.stamps.hold + 0.9;
  }
  // the booklet: every stamp, earned or not (B, or the STAMPS button)
  function openBooklet() {
    if (g.away || room.editing || g.intro || g.introRising || g.round || g.state === 'hooked' || g.grip) return;
    syncStamps();
    hud.booklet({
      showHidden: showHiddenStamps,
      list: stamps.list.map((a) => ({ id: a.id, name: a.name, text: a.description, kind: a.kind, hidden: a.hidden, at: stamps.state.got[a.id] || 0, reward: stampReward(a), ...stamps.progress(a) })),
      // NOTES FROM THE PLANT: the cap writer's story so far (the page is there once somebody has slipped up)
      notes: save.writer.opening < 0 || save.writer.beats.length ? capWriter.notes() : null,
      // THIS SITTING: the totals and the brand by brand counts that used to be on the pack receipt
      tally: (() => {
        const s = g.stats, t = g.times, sec = (performance.now() - s.start) / 1000;
        return { rows: [['Bottles opened', g.count], ['Slips', s.slips], ['Foam-overs', s.foamOvers], ['Average time', t.length ? `${(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1)} s` : '–'],
          ['Time at the desk', `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`], ['Heart rate', `${Math.round(bpm())} BPM`], ['Stamps earned', s.stamps || 0]],
          brands: Object.entries(s.types || {}).map(([k, n]) => [k, s.packTypes?.[k] || 0, n]) };
      })(),
    });
  }
  addEventListener('keydown', (e) => {
    if ((e.key === 'b' || e.key === 'B') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { if (hud.bookletOpen) hud.closeBooklet(); else openBooklet(); }
  });
  hud.el.stampBtn.addEventListener('click', (e) => { e.stopPropagation(); sound.unlock(); openBooklet(); });
  hud.el.tapeBtn.addEventListener('click', (e) => { e.stopPropagation(); sound.unlock(); if (prizesFree()) openDeck(); });
  hud.el.vaultBtn.addEventListener('click', (e) => { e.stopPropagation(); sound.unlock(); if (prizesFree()) openVault(); });
  function hintForState() {
    if (g.intro || g.introRising) { setHint(''); return; }
    if (g.round) { setHint(''); return; }
    const L = g.inspect?.ruined ? 'Soaked! Can\'t read it.' : 'Loser!';      // (a foam-over's cap is a loser too: say why)
    // a full jar you have been ignoring: said wherever the jar is in sight and nothing else needs saying (a phone's jar
    // is out of the way while a bottle is up, so not then)
    const nudge = jarNudge() && g.firstOpenDone, N = 'Caps in the jar to throw: click SHOOT! on the jar for a shooting round';
    if (g.state === 'ready' && g.bottle.hand && !g.bottle.open && !save.taught.hand) setHint('Twist it. Circles. Like a jar.');
    else if (g.state === 'ready' && g.bottle.hand && !g.bottle.open && g.bottle.twist.slips > 0) setHint(touch.on ? 'Turn it in slow circles, counter-clockwise' : 'Hold the button on the cap and turn it in slow circles, counter-clockwise');
    else if (g.state === 'ready' && g.bottle.stuck > 0 && !g.bottle.open) setHint('The cap is rusted on: lever it again');
    else if (g.state === 'ready') setHint(g.firstOpenDone ? (nudge && !phoneUI() ? N : '') : touch.on ? 'Take the opener by its handle and lift it to lever the cap off' : 'Put the opener on the edge of the cap, hold the mouse button, and lever it up');
    else if (g.state === 'hooked') setHint(g.firstOpenDone ? '' : 'Keep dragging up…');
    else if (g.state === 'landed' || g.state === 'flying') setHint(touch.on ? 'Tap the cap to flip it over' : 'Grab the cap and flip it over');
    else if (settling()) setHint('');
    else if (g.state === 'inspect' && isLoser(g.inspect) && petNow() && !petNow().happy) setHint(`${L} Click your hungry pet to feed it, or anywhere else ${T.round.enabled && jarRoom() ? 'for the cap jar' : 'to put it down'}`);
    else if (g.state === 'inspect') setHint(canFling() ? (touch.on ? `${L} Hold, drag to aim at something in the room, let go to throw it (or just tap to put it down)` : `${L} Hold the button, aim at something in the room, let go to throw it (or just click to put it down)`)
      : T.round.enabled && isLoser(g.inspect) ? (jarRoom() ? `${L} Click to toss it in the cap jar${nudge ? ' (or click SHOOT! on it)' : ''}` : `${L} The jar is packed: click to put it down${nudge ? ', or click SHOOT! on the jar' : ''}`) : 'Click to put it down');
    else setHint(nudge ? N : '');
  }
  hintForState();

  // ---------- input ----------
  // A finger: there is no hovering, so a press says where you are and what you are on in one go. One finger at a time:
  // a second one while the first is down is ignored. A thing you can use (a toy, something in the backpack) is used
  // by a quick tap; rest your finger on it and it tells you what it is instead (see release and updateTouchTip).
  const otherFinger = (e) => mouse.down && mouse.id != null && e.pointerId !== mouse.id;
  canvas.addEventListener('pointermove', (e) => {
    if (otherFinger(e)) return; touch.note(e); if (touch.on && !mouse.down && !g.tapItem) return; toLocal(e); mouse.inside = true;
    if (look.drag && g.round && mouse.down) look.p = clamp(look.drag.p - (mouse.x - look.drag.x) * T.upright.lookGain / Math.max(1, (vfW() - W()) / 2), -1, 1);
    const dg = g.round?.drag;       // a thumb aiming in a round: where it has just been (a thumb twitches as it lifts, see T.touch.liftMs)
    if (dg) { const n = performance.now(); dg.trail.push({ t: n, x: mouse.x, y: mouse.y }); while (dg.trail.length > 2 && dg.trail[1].t < n - 400) dg.trail.shift(); }
  });
  canvas.addEventListener('pointerleave', (e) => { if (otherFinger(e)) return; mouse.inside = false; });
  canvas.addEventListener('pointerdown', (e) => {
    if (otherFinger(e) || g.tapItem) return;
    toLocal(e); mouse.inside = true;   // (a press without a move first: right after a card or the catalogue shuts)
    sound.unlock();
    if (room.editing) return;
    if (g.intro) { introInput(); return; }
    if (g.away || turned()) return;
    mouse.down = true; mouse.id = e.pointerId;
    g.needRelease = false;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up pointer, in a test */ }
    if (g.round) {
      const r = g.round;
      if (r.phase === 'play' && upright && aimMode() === 'look' && mouse.y < H() * T.upright.lookZone) {
        // upright, DRAG: a finger on the top of the screen looks round the room (it does not aim or throw)
        look.drag = { x: mouse.x, p: look.p };
        r.pressing = false; r.drag = null;
        return;
      }
      if (r.phase === 'play') {
        r.pressing = true; r.holdT = 0;
        r.drag = touch.on ? { x: mouse.x, y: mouse.y, trail: [{ t: performance.now(), x: mouse.x, y: mouse.y }] } : null;      // a thumb aims from wherever it lands (see aimBase)
        if (r.held && perk('slingshot') && (!r.arm || r.arm === 'cap')) sound.creak(0.18, 0.35);
        if (r.arm && r.arm !== 'cap') arsenal.press(r);
      }
      return;
    }
    // the backpack: a click on it opens it; open, a click on a thing uses it and a click anywhere else shuts it
    // (a cap that came down in front of it is on top: the tap picks the cap up)
    const capFirst = !bagOpen && g.state === 'landed' && capUnderMouse();
    const bh = !capFirst && bagShown && prizesFree() ? hud.bagHit(mouse.x, mouse.y) : null;
    if (bagOpen || bh) {
      mouse.down = false;
      if (!touch.on) { try { canvas.releasePointerCapture(e.pointerId); } catch { /* not captured */ } }
      if (!bagOpen) setBag(true);
      else if (bh && bh !== 'bag') { if (touch.on) g.tapItem = { bag: true, it: catalogue.item(bh), x: mouse.x, y: mouse.y, cx: e.clientX, cy: e.clientY, t: performance.now() }; else useBagItem(catalogue.item(bh)); }
      else setBag(false);
      return;
    }
    const grab = touch.on && gripNear();      // a finger on the opener's handle takes the opener, whatever lies under it
    const pz = grab ? null : prizeUnder();
    if (pz) {
      // a toy on the desk: a plain click, not the start of a lever
      mouse.down = false;
      if (touch.on) { g.tapItem = { bag: false, it: pz, x: mouse.x, y: mouse.y, cx: e.clientX, cy: e.clientY, t: performance.now() }; return; }
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* not captured */ }
      clickPrize(pz);
      return;
    }
    if (g.bottle.arrive) g.bottle.arrive.fast = true;   // no waiting: any press brings the bottle to the cap view
    if (touch.on) g.hookable = grab && !g.perkWasUp;    // (a finger did not hover there first)
    if (touch.on && grab && g.perkWasUp && canHook() && !g.bottle.hand) startPushDown();      // (standing up: push it down first, see updateOpener)
    const handTap = g.bottle.shaken > 0 && !g.bottle.open && bottleUnder(mouse.x, mouse.y, 1) != null && !handOnCap();     // (a shaken one is still tapped on the glass)
    if (canHook() && g.bottle.hand && !g.round && !handTap && (touch.on || handOnCap())) {
      // opened by hand: the hand takes the cap, and you turn it in circles (see updateTwist)
      g.grip = { mode: 'twist', m: null, speed: 0 };
      if (g.swap) g.readyAt = performance.now();
      if (g.bottle.arrive) g.bottle.arrive.fast = true;
      sound.hook();
    } else if (canHook() && g.hookable && !g.bottle.hand) {
      tryHook(true);
    } else if (g.state === 'ready' && !g.swap && g.bottle.shaken > 0 && !g.bottle.open && bottleUnder(mouse.x, mouse.y, 1) != null) {
      tapBottle(bottleUnder(mouse.x, mouse.y, 1));
    } else if (g.state === 'landed' && capUnderMouse()) {
      startFlip();
    } else if (g.state === 'inspect') {
      if (canFling()) g.grab = { x: mouse.x, y: mouse.y };   // hold to aim, let go to throw
      else startPutDown();
    } else if (hud.parcelHit(mouse.x, mouse.y)) {
      // a parcel on the desk: a plain click, not the start of a drag
      mouse.down = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* not captured */ }
      openParcel();
    } else if (deckUnder()) {
      // the boom box (or the cassettes beside it): like the catalogue, it opens on a plain click, when the button comes back up
      g.catPress = { x: mouse.x, y: mouse.y, cx: e.clientX, cy: e.clientY, t: performance.now(), deck: true };
    } else if (catClickable()) {
      // the catalogue lying on the desk. It fills the middle of the desk, where a lever that missed the cap also lands,
      // so the press alone opens nothing: it opens if the button comes straight back up without the mouse moving (see release)
      g.catPress = { x: mouse.x, y: mouse.y, cx: e.clientX, cy: e.clientY, t: performance.now() };
    }
  });
  // how close to the cap's edge the opener catches: a finger is blunter than a mouse, so it gets a floor in real pixels
  const hookTol = () => Math.max(T.feel.hookTolerance * pxScale(), touch.on ? T.touch.hookPx : 0);
  function rimNear() {
    if (!canHook() || g.round) return false;
    const rim = toScreen(rimWorld());
    return Math.hypot(mouse.x - rim.x, mouse.y - rim.y) < hookTol();
  }
  // With a finger the opener waits on the cap, hooked, and is taken by its handle: the hand is then to one side and the
  // whole pop can be seen (a thumb on the cap's edge hid it). How far the finger is from the handle, in pixels:
  function gripDist() {
    const a = toScreen(opener.handlePoint(0.2)), b = toScreen(opener.handlePoint(1));
    const vx = b.x - a.x, vy = b.y - a.y, t = clamp(((mouse.x - a.x) * vx + (mouse.y - a.y) * vy) / Math.max(1, vx * vx + vy * vy), 0, 1);
    return Math.hypot(mouse.x - (a.x + vx * t), mouse.y - (a.y + vy * t));
  }
  // ...and whether that counts as taking it. The cap's edge itself still works, for a finger that goes there.
  function gripNear() {
    if (!canHook() || g.round || g.bottle.hand) return false;
    return rimNear() || (opener.root.visible && gripDist() < T.touch.gripPx);
  }
  // A finger resting on something: say what it is (a mouse gets this by hovering). The press then does nothing else.
  function updateTouchTip() {
    const now = performance.now(), tp = g.tapItem, cp = g.catPress;
    const still = (p) => Math.hypot(mouse.x - p.x, mouse.y - p.y) < touch.MOVE_PX * 1.5;
    if (tp && !tp.told && now - tp.t > touch.HOLD_MS && still(tp)) {
      tp.told = true;
      const st = prizeState(tp.it, now);
      touch.tip(say(`${tp.it.name}\n${tp.it.does || ''}\n${st.note || ''}`), tp.cx, tp.cy); touch.buzz(8);
    } else if (touch.on && cp && !cp.told && now - cp.t > Math.max(touch.HOLD_MS, T.catalogue.clickMs) && still(cp)) {
      cp.told = true;
      touch.tip(cp.deck ? 'THE BOOM BOX\nTap it for the tape deck and your cassette singles.' : 'THE PRIZE CATALOGUE\nTap it to open it and spend your points.', cp.cx, cp.cy); touch.buzz(8);
    }
  }


  // ---------- slipping off the cap ----------
  // A slip is only ever your own doing: a hard yank while your hand is jolting on a heartbeat.
  function slip() {
    g.state = 'ready';
    const lost = g.streak;
    g.streak = 0;
    g.stats.slips++; g.stats.packSlips++;
    session.slips++; logSoon();
    g.bottle.slipped = true; vault.slip(g.bottle.type.id);      // (a slip spoils this one as a clean open, for the vault)
    capWriter.did('slip');
    stamps.emit('slip', { brand: g.bottle.type.id });
    const c = capScreen();
    hud.roundPop(c.u + 0.1, c.v, 'SLIPPED!', `yanked on a heartbeat${lost >= 2 ? ` · streak ×${lost} lost` : ''}`, false, 'verdict');
    sound.slip(); touch.buzz([30, 50, 30]);
    shake.add(0.45);
    g.openerAv += 10 * Math.sign(g.drift || 1);   // the handle flicks away
    g.pv = Math.min(g.pv, 0);                      // the cap springs back
    shakeBottle(g.bottle);
    hintForState();
  }

  // A shaken bottle: visible fizzing and a warning. Open it before it settles and it foams over.
  function shakeBottle(b) {
    if (!b || b.open) return;
    b.shaken = 1;
    b.fizz = Math.max(b.fizz, 2.5);
    hud.shaken(1, true);
  }
  // is that point on screen over the bottle in your hand? Returns the height (cm up the bottle) it covers, or null
  function bottleUnder(x, y, pad = 0.2) {
    const b = g.bottle;
    _ray.setFromCamera(new THREE.Vector2((x / W()) * 2 - 1, -(y / H()) * 2 + 1), camera);
    const o = b.group.worldToLocal(_ray.ray.origin.clone());
    const dir = b.group.worldToLocal(_ray.ray.origin.clone().add(_ray.ray.direction)).sub(o).normalize();
    const dd = dir.x * dir.x + dir.z * dir.z;
    const tt = dd > 1e-6 ? -(o.x * dir.x + o.z * dir.z) / dd : 0;
    const local = o.clone().addScaledVector(dir, tt);
    if (tt <= 0 || local.y < 0.3 || local.y > BOTTLE_TOP + 0.8) return null;
    return Math.hypot(local.x, local.z) < radiusAt(bottleOutline(), clamp(local.y, 0.6, BOTTLE_TOP - 0.3)) + pad ? local.y : null;
  }
  // Tap a shaken bottle and it settles sooner: each tap knocks a bit off the wait, with a tick on the glass and a jolt.
  function tapBottle(y) {
    const b = g.bottle;
    capWriter.did('tap');
    const warm = b.type?.rule === 'warm' ? Math.max(0.2, T.rules.warmTap ?? 1) : 1;        // (a warm one: more per tap, see T.rules.warmTap)
    b.shaken = Math.max(1e-4, b.shaken - warm * T.feel.settleTap / Math.max(0.2, T.feel.settleTime));
    b.fizz = Math.max(b.fizz, 1.6);
    sound.tap(clamp(y / BOTTLE_TOP, 0, 1));
    dingState.wobV += (mouse.x < toScreen(b.group.position).x ? -1 : 1) * 0.75;   // it rocks away from your finger
    g.tapKick = 1;
    shake.add(0.03);
    hud.shakenTap();
    session.taps++;
  }
  const capScreen = () => {
    const p = toScreen(g.bottle.group.localToWorld(new THREE.Vector3(0, BOTTLE_TOP, 0)));
    return { u: p.x / W(), v: p.y / H() };
  };
  function updateShaken(dt) {
    const b = g.bottle;
    if (!b || b.open || !b.shaken) { hud.shaken(0); return; }
    b.shaken = Math.max(0, b.shaken - dt / (Math.max(0.2, T.feel.settleTime) * (b.settleScale || 1)));
    b.fizz = Math.max(b.fizz, 0.4 + 2.2 * b.shaken);
    // a nervous little tremble in the hand while it's agitated
    if (!g.swap && bottleIsHeld(b)) {
      b.group.rotation.z += Math.sin(time * 47) * 0.006 * b.shaken;
      b.group.rotation.x += Math.sin(time * 39) * 0.004 * b.shaken;
    }
    const top = toScreen(b.group.localToWorld(new THREE.Vector3(0, BOTTLE_TOP + 2.5, 0)));
    hud.shaken(b.shaken, false, top.x / W(), top.y / H());
    if (b.shaken <= 0) { b.shaken = 0; hud.settled(); sound.play('clunk', { gain: 0.15, rate: 1.6 }); }
  }
  const release = (e) => {
    if (e.pointerId != null && mouse.id != null && e.pointerId !== mouse.id && (mouse.down || g.tapItem)) return;   // another finger
    letGo(e);
    look.drag = null;
    if (touch.on) { mouse.inside = false; if (g.round) g.round.drag = null; }      // the finger is off the glass: nothing is under it
    mouse.id = null;
  };
  const letGo = (e) => {
    // a toy or a thing in the backpack under a finger: a quick tap uses it, a long press only looked (updateTouchTip)
    const tp = g.tapItem; g.tapItem = null;
    if (tp) {
      touch.hideTip(tp.told ? 1400 : 0);
      if (e.type === 'pointerup' && !tp.told && performance.now() - tp.t < touch.HOLD_MS && Math.hypot(mouse.x - tp.x, mouse.y - tp.y) < touch.MOVE_PX * 1.5) { if (tp.bag) useBagItem(tp.it); else clickPrize(tp.it); }
      return;
    }
    if (g.catPress?.told) touch.hideTip(1400);
    if (room.editing) { mouse.down = false; return; }
    mouse.down = false;
    g.needRelease = false;
    const cp = g.catPress; g.catPress = null;
    if (cp && e.type === 'pointerup' && performance.now() - cp.t <= T.catalogue.clickMs
      && Math.hypot(mouse.x - cp.x, mouse.y - cp.y) <= T.catalogue.clickMove * pxScale() && (cp.deck ? deckUnder() && openDeck() : catClickable() && openCatalogue())) return;
    g.grip = null;
    if (g.round) {
      const r = g.round;
      // A thumb twitches as it comes off the glass, and the crosshair moves further than the thumb does: the throw goes
      // where the thumb was a moment before it lifted (T.touch.liftMs), not where the twitch left it.
      if (r.drag && touch.on && e.type === 'pointerup' && T.touch.liftMs > 0) {
        const cut = performance.now() - T.touch.liftMs; let was = r.drag.trail[0];
        for (const q of r.drag.trail) { if (q.t <= cut) was = q; else break; }
        mouse.x = was.x; mouse.y = was.y;
        r.aimAt = aimFrom(r.drag, was.x, was.y);
      }
      // a thumb has to slide a little before letting go counts as a throw (a tap is not one)
      const pulled = !r.drag || Math.hypot(mouse.x - r.drag.x, mouse.y - r.drag.y) >= T.touch.minPull * H();
      // a weapon from the row is up: it fires (or stops firing) instead of a cap being thrown
      if (r.arm && r.arm !== 'cap') {
        if (r.pressing && r.phase === 'play') arsenal.release(r, roundAim(), pulled && e.type === 'pointerup');
        r.pressing = false;
        return;
      }
      if (r.pressing && r.held && r.phase === 'play' && e.type === 'pointerup' && pulled) throwRoundCap();
      else if (r.pressing && r.held && r.phase === 'play' && !pulled) {
        if (T.touch.aimPush) hud.roundPop(mouse.x / W(), mouse.y / H() - 0.12, 'SLIDE IT', 'toward your target, then let go', false, 'verdict');
        else hud.roundPop(mouse.x / W(), mouse.y / H() - 0.08, 'PULL BACK', 'drag down, then let go', false, 'verdict');
      }
      r.pressing = false;
      return;
    }
    if (g.grab && g.state === 'inspect') {
      // dragged off to aim: throw it at the crosshair; just a click: put it down
      const moved = Math.hypot(mouse.x - g.grab.x, mouse.y - g.grab.y) > T.feel.throwMinDrag * pxScale();
      g.grab = null;
      hud.aim(null);
      if (moved) { const a = aimPoint(); startFling(a.x, a.y, 1800); } else startPutDown();
      return;
    }
    if (g.state === 'hooked') {
      g.state = 'ready';
      if (g.p > 0.08) sound.creak(0.25, 0.5);
      hintForState();
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  function capUnderMouse() {
    const c = g.flying?.cap;
    if (!c) return false;
    const s = toScreen(c.group.position);
    return Math.hypot(mouse.x - s.x, mouse.y - s.y) < Math.max(60 * pxScale() * (g.flying.big || 1), touch.on ? T.touch.capTap : 0);
  }

  // ---------- the bottles that open differently ----------
  // is the mouse on the cap (a little generously)?
  const nearCap = () => {
    if (!g.cap) return false;
    const c = toScreen(g.cap.group.getWorldPosition(new THREE.Vector3())), e = toScreen(rimWorld());
    return Math.hypot(mouse.x - c.x, mouse.y - c.y) < Math.max(1.6 * Math.hypot(e.x - c.x, e.y - c.y), 30 * pxScale(), touch.on ? T.touch.hookPx : 0);
  };
  // A rusty cap: every lever but the last only bends it. It creaks, stays bent, and the opener lets go.
  // The clean pop is judged on the lever that opens it.
  function bendOnly() {
    const b = g.bottle;
    b.leversLeft--;
    stamps.emit('bend', { brand: b.type.id });
    b.stuck = Math.min(0.6, (b.stuck || 0) + T.rules.rustyBend);
    g.state = 'ready';
    g.needRelease = true;              // let go of the button before the next lever
    g.pv = Math.min(g.pv, -3);         // the lever gives and springs back
    session.bends++; logSoon();
    sound.creak(1, 1.6); sound.capTap(0.8);
    shake.add(0.3);
    g.openerAv += 6 * Math.sign(g.drift || 1);
    const c = capScreen();
    hud.roundPop(c.u + 0.1, c.v, b.error?.kind === 'welded' ? 'WELDED ON!' : 'RUSTED ON!', b.leversLeft > 1 ? 'it only bent · lever it again' : 'it only bent · one more lever', false, 'verdict');
    hintForState();
  }
  // ---------- the hand: bottles opened by hand (tool "hand": the twist-offs) ----------
  // Press on the cap (a finger: anywhere) and the hand takes it; turn in circles around the cap, counter-clockwise, to
  // loosen it: about one and a half turns (T.rules.handTurns). The other way tightens it, with a creak. Turn too fast
  // (a calm heart allows a little faster) and the hand slips off, the same as a slip on a lever.
  const capPx = () => {
    if (!g.cap) return null;
    const p = g.cap.group.getWorldPosition(new THREE.Vector3()), c = toScreen(p);
    const e = toScreen(p.clone().add(new THREE.Vector3(CAP_R * g.cap.group.scale.x, 0, 0)));
    return { x: c.x, y: c.y, r: Math.max(4, Math.abs(e.x - c.x)) };
  };
  const handOnCap = () => { const c = capPx(); return !!c && Math.hypot(mouse.x - c.x, mouse.y - c.y) < c.r * Math.max(1, T.rules.handReach); };
  function handSlip() {
    const tw = g.bottle.twist;
    g.grip = null;
    tw.slips++; tw.skids++;
    arrows.slipAt = time;
    session.skids++;
    stamps.emit('skid', { brand: g.bottle.type.id });      // (FELL FOR IT: the hand slipped off a twist-off, three times in all)
    slip();
    if (tw.slips === 3) capWriter.did('twistSlips3');
  }
  function updateTwist(dt) {
    const b = g.bottle, tw = b.twist, gr = g.grip;
    if (!tw || !g.cap || b.open) { if (gr?.mode === 'twist') g.grip = null; return; }
    if (gr && (!canHook() || !mouse.down)) g.grip = null;
    else if (gr?.mode === 'twist' && dt > 0) {
      const R = T.rules, c = capPx();
      // how far round the cap the pointer went since the last frame, both ends measured from where the cap is now
      // (so the cap still coming up into view, or bobbing, does not count as turning)
      const ang = (x, y) => Math.atan2(c.y - y, x - c.x);        // (y up, so counter-clockwise is a growing angle)
      const far = (x, y) => Math.hypot(x - c.x, y - c.y) > c.r * 0.45;      // (right on the middle the angle means nothing)
      const prev = gr.m; gr.m = { x: mouse.x, y: mouse.y };
      if (b.arrive) gr.speed = 0;                              // (the bottle is still coming up to the cap view: wait for it)
      else if (prev && far(prev.x, prev.y) && far(mouse.x, mouse.y)) {
        let d = ang(mouse.x, mouse.y) - ang(prev.x, prev.y);
        d = d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d;
        gr.speed += (Math.abs(d) / dt / (2 * Math.PI) - gr.speed) * (1 - Math.exp(-dt * 10));     // turns a second, smoothed
        const limit = Math.max(0.2, R.handSlip) * (1 - clamp(R.handHeart, 0, 0.9) * clamp(jitter() / 1.5 + (beat.on ? beat.pulse * 0.5 : 0), 0, 1));
        if (gr.speed > limit && d > 0) { handSlip(); return; }
        const before = tw.turn, full = 2 * Math.PI * Math.max(0.25, R.handTurns);
        tw.angle = clamp(tw.angle + d, 0, full);
        tw.turn = tw.angle / full;
        if (d < 0 && before > 0) {                            // the wrong way: it tightens, with a creak
          tw.back = (tw.back || 0) - d;
          if (tw.back > 0.5) { tw.back = 0; sound.creak(0.7, 0.45); arrows.backAt = time; }
        }
        tw.clicks += Math.max(0, tw.turn - before) * 10 * Math.max(0.25, R.handTurns);
        while (tw.clicks > 1) { tw.clicks -= 1; sound.creak(0.15 + 0.6 * tw.turn, 0.25 + 0.2 * tw.turn); }     // a faint creak, building
        if (!tw.hissed && tw.turn > 1 - 0.5 / Math.max(0.5, R.handTurns)) { tw.hissed = true; b.gasT = performance.now(); sound.sealHiss(); }     // the last half turn
        if (tw.turn >= 1) { g.grip = null; pop({ twist: true }); return; }
      }
    }
    // the cap turns with the hand, a turn for a turn, and rides up its thread a little
    g.cap.body.rotation.y = tw.angle;
    g.cap.body.position.y = 0.14 * tw.turn;
  }
  // The arrows: two curved arrows lying flat round the cap, in the cap's own plane and tilt, pointing counter-clockwise
  // (the way to turn it). They sit round the skirt, so the part that goes behind the cap is hidden by it. Half see-through.
  // Waiting, they creep round that way on their own; while you turn, they turn with the cap. They flash red when it slips
  // or you turn the wrong way, and spin off and fade when the cap comes off.
  const arrows = { mesh: null, mat: null, k: 0, spin: 0, doneAt: -9, slipAt: -9, backAt: -9, on: false, freed: false };
  function arrowsGeometry() {
    // in the cap's own units (cm, before the cap is scaled): a ring at radius R round the skirt, at mid-skirt height
    const R = CAP_R * 1.45, hw = 0.26, head = 0.85, hh = 0.6, y = CAP_H * 0.45, pos = [], idx = [];
    const P = (phi, r) => [r * Math.sin(phi), y, r * Math.cos(phi)];     // (a bigger phi is the way the cap turns: counter-clockwise from above)
    const arc = (p0, p1) => {
      const n = 28, base = pos.length / 3;
      for (let i = 0; i <= n; i++) { const p = p0 + (p1 - p0) * (i / n); pos.push(...P(p, R - hw), ...P(p, R + hw)); }
      for (let i = 0; i < n; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const h0 = pos.length / 3;
      pos.push(...P(p1, R - hh), ...P(p1, R + hh), ...P(p1 + head / R, R));
      idx.push(h0, h0 + 1, h0 + 2);
    };
    arc(0.25, 2.55); arc(0.25 + Math.PI, 2.55 + Math.PI);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    return geo;
  }
  function updateArrows(dt) {
    if (!arrows.mesh) {
      arrows.mat = new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      arrows.mesh = new THREE.Mesh(arrowsGeometry(), arrows.mat);
      arrows.mesh.renderOrder = 6;         // (after the glass, so it shows over the neck in front; the cap still hides the back)
      arrows.mesh.visible = false;
    }
    const b = g.bottle, m = arrows.mesh;
    const live = !!b?.hand && !!g.cap && !b.open && !g.round && roundK < 0.01 && !g.intro && !g.introRising && !room.editing && !bagOpen && !g.away && canHook();
    const done = arrows.freed && time - arrows.doneAt < 0.45;
    const red = time - Math.max(arrows.slipAt, arrows.backAt) < 0.4;
    arrows.mat.color.set(red ? 0xff4a3a : 0xffd23a);
    const size = clamp(T.rules.arrowsSize, 0.5, 3) / 1.45;
    if (live) {
      const seat = g.cap.group.parent;
      if (arrows.freed || m.parent !== seat) { arrows.freed = false; seat.add(m); }
      m.position.copy(g.cap.group.position); m.quaternion.copy(g.cap.group.quaternion);
      const held = g.grip?.mode === 'twist';
      arrows.k += (1 - arrows.k) * (1 - Math.exp(-dt * 8));
      if (!held) arrows.spin += dt * 0.35 * 2 * Math.PI * clamp(T.rules.arrowsSpin, 0, 3);       // waiting: they creep round, the way to turn
      m.rotateY(arrows.spin + b.twist.angle);
      m.scale.copy(g.cap.group.scale).multiplyScalar(size * (held ? 0.97 : 1 + 0.03 * Math.sin(time * 5)) * (0.8 + 0.2 * arrows.k));
      arrows.mat.opacity = 0.5 * arrows.k;
      m.visible = true;
    } else if (done) {
      const t = (time - arrows.doneAt) / 0.45;
      m.rotateY(dt * 7); m.scale.multiplyScalar(1 + dt * 1.2);
      arrows.mat.opacity = 0.5 * (1 - t);
      m.visible = true;
    } else if (m.visible) { m.visible = false; arrows.k = 0; m.removeFromParent(); arrows.freed = false; }
  }
  // the cap is off: the arrows stay where they were (in the room, not on the flying cap) and spin away
  function arrowsOff() {
    arrows.doneAt = time;
    if (arrows.mesh?.parent) { scene.attach(arrows.mesh); arrows.freed = true; }
  }

  // ---------- the pop ----------
  function pop({ twist = false } = {}) {
    const now = performance.now();
    g.swap = null;   // (popped while the bottle was still coming up)
    g.times.push((now - g.readyAt) / 1000);
    if (g.times.length > 50) g.times.shift();
    g.count++;
    g.firstOpenDone = true;
    // the opener stands up for the next few bottles after a GRANDPA'S ORIGINAL (see updateOpener)
    if (g.perky > 0) g.perky--;
    if (g.bottle?.type?.rule === 'rusty') g.perky = Math.max(0, Math.round(T.rules.grandpaPerk ?? 2));
    // a jar ready to shoot waiting on you: count the bottles, and once there have been enough, say so on every one
    if (roundReady()) save.jarWait = (save.jarWait || 0) + 1;      // (the hint line says so once it is enough: hintForState)
    updateCount();
    g.pack.opened++;
    g.stats.packOpened++;
    const foamOver = (g.bottle.shaken || 0) > 0;
    if (twist) { arrowsOff(); capWriter.did('handOpen'); if (!save.taught.hand) { save.taught.hand = true; writeSave(); } }     // the arrows spin off
    // the verdict: in the calm between two beats it's clean, on a beat it's sloppy (before the monitor is up there is nothing to judge)
    // (a twisted-off cap is never judged: steady hands are not needed, and there is no clean pop bonus)
    const kind = foamOver ? 'foam' : twist || !beat.on ? 'plain' : beat.sloppy ? 'sloppy' : 'clean';
    const lostStreak = g.streak;
    if (kind === 'foam' || kind === 'sloppy') g.streak = 0; else g.streak = Math.min(econ().streakMax, g.streak + 1);
    g.lastPop = { kind, bonus: kind === 'clean' ? beat.bonus : 0 };
    touch.buzz(kind === 'clean' ? [14, 45, 26] : kind === 'foam' ? [40, 30, 40] : 20);     // the pop in your hand; a clean one has a second, crisper beat
    talkBack(kind, foamOver);
    session.bottles++; session[kind]++; session.bestStreak = Math.max(session.bestStreak, g.streak);
    if (session.firstPop == null) session.firstPop = (now - g.readyAt) / 1000;
    // which type it was, and where it came in the order you chose for this pack
    const type = g.bottle.type, tag = type.short;
    session.types[tag] = (session.types[tag] || 0) + 1;
    g.stats.types[tag] = (g.stats.types[tag] || 0) + 1; g.stats.packTypes[tag] = (g.stats.packTypes[tag] || 0) + 1;
    g.pack.order.push(tag);
    if (session.packs[session.packs.length - 1]?.order !== g.pack.order) session.packs.push({ n: g.pack.n, order: g.pack.order });
    if (g.bottle.slot) g.bottle.slot.state = 'empty';
    if (!save.seenTypes[type.id]) { save.seenTypes[type.id] = true; writeSave(); }
    stamps.add('bottles'); if (kind === 'clean') stamps.add('cleanPops');
    stamps.set('brands', brandIds().filter((id) => save.seenTypes[id]).length);
    stamps.emit('pop', { kind, brand: type.id, bpm: Math.round(bpm()), twist, streak: g.streak });
    // the Display Vault keeps count: a clean open is one with no slip and no foam-over
    vault.opened(type.id, { clean: !foamOver && !g.bottle.slipped, error: !!g.bottle.error });
    if (g.bottle.error) factoryError(g.bottle);
    syncVault();
    save.cat.bottles++;         // (parcels are counted in bottles)
    petBottle();
    { const tp = cassettes.opened(type.id); if (tp) earnTape(tp); }   // enough of this brand: its cassette single
    radio.request(type.name);   // a brand with a jingle: its jingle is the next ad break (not more often than every few minutes)
    if (type.machine && Math.random() < T.dioko.y2k) setTimeout(y2kFlicker, 700);    // DIOKO-KOLA, now and then: the cash display goes back to 00/00/00
    // some bottles (the golden one) only pay their prize on a pop that isn't sloppy
    const lost = kind === 'sloppy' && !!type.sloppyLosesPrize && prizes.isWin(g.bottle.entry);
    logSoon();
    showPack({ peek: g.pack.total - g.pack.opened <= 1 });   // last bottle or none left

    // the gas always gets out a moment before the cap goes
    if (!g.bottle.gasT) { g.bottle.gasT = now; sound.sealHiss(); }
    if (twist) { if (!sound.play('open', { gain: 0.8 })) sound.popOpen(); }       // it comes off in your fingers: no bang
    else sound.popOpen({ delay: Math.max(0, T.sound.hissLead - (now - g.bottle.gasT) / 1000) });
    sound.startFizz();
    g.hitstop = twist ? 0 : T.feel.hitstopMs / 1000;
    shake.add(twist ? 0.2 : 0.6);
    if (!twist) { g.kick = T.feel.openerKick; g.openerAv += T.feel.openerKick * 9; }

    const b = g.bottle, cap = g.cap;
    // detach the cap into world space, keep its bend
    cap.group.updateWorldMatrix(true, false);
    const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3();
    cap.group.matrixWorld.decompose(pos, quat, scl);
    scene.add(cap.group);
    cap.group.position.copy(pos); cap.group.quaternion.copy(quat);
    cap.group.scale.copy(scl);   // a small bottle has a small cap, and it stays small
    cap.setBend(cap.bend * 0.9, cap.bendAngle);
    if (lost) cap.voidPrize();

    b.deskSpot = pickBottleSpot();
    const target = pickLandingSpot(1, b.deskSpot);
    const H0 = 8 * T.feel.launchForce * (twist ? 0.7 : 1);   // (a cap off by hand lifts off and flips, a little less high)
    const vy = Math.sqrt(2 * GRAVITY * H0);
    const tFlight = (vy + Math.sqrt(vy * vy + 2 * GRAVITY * pos.y)) / GRAVITY;
    // it comes to rest on the spot picked for it: the hop and the slide after the first bounce (see updateFlying) are part of the way there
    const tRoll = 0.45 * (0.6 * Math.sqrt(vy * vy + 2 * GRAVITY * Math.max(0, pos.y - 0.15)) / GRAVITY + 1 / 9);
    const vel = new THREE.Vector3((target.x - pos.x) / (tFlight + tRoll), vy, (target.z - pos.z) / (tFlight + tRoll));
    const spin = new THREE.Vector3(rand(-1, 1) * 0.6, rand(-1, 1) * 0.4, rand(0.7, 1)).normalize()
      .multiplyScalar(rand(14, 22) * T.feel.capSpin * (twist ? 0.9 : 1));
    g.flying = { cap, vel, spin, bounces: 0, phase: 'air', target, t: 0, entry: b.entry, lines: b.capLines, ruined: foamOver, lost, brand: type.id, machine: b.machine || null,
      s0: scl.x, big: phoneUI() ? T.touch.capSize : 1 };      // (on a phone it grows as it flies: a cap the size of a lentil is hard to find and to hit)
    g.cap = null;
    g.state = 'flying';
    g.p = 0; g.pv = 0;
    hintForState();

    b.open = true;
    const fx = T.feel.fizzVfx;
    b.fizz = 1.2 + 2.2 * fx;
    const mouth = b.group.localToWorld(new THREE.Vector3(0, BOTTLE_TOP, 0));
    foam.burst(mouth, fx);
    // keeps spritzing from the mouth, following the bottle as it is set down
    foam.spritz(() => b.group.localToWorld(new THREE.Vector3(0, BOTTLE_TOP + 0.1, 0)),
      () => new THREE.Vector3(0, 1, 0).applyQuaternion(b.group.quaternion), fx);
    b.surge = Math.min(1.3, fx);          // the gas comes out of the soda all at once: a rush of bubbles
    b.foamHead.amount = Math.min(1.4, 0.5 + 0.6 * fx);
    b.foamHead.start();
    if (b.fill <= 0) { b.surge = 0; b.fizz = 0; b.foamHead.amount = 0; }      // (the factory error with nothing in it: a puff of air and that's all)
    if (foamOver) {
      // shaken: it erupts, soaks the cap (prize gone) and loses a good part of the drink
      g.stats.foamOvers++; g.stats.packFoam++;
      sound.play('spray', { gain: 1.1 });
      foam.burst(mouth, fx * 3);
      foam.spritz(() => b.group.localToWorld(new THREE.Vector3(0, BOTTLE_TOP + 0.1, 0)),
        () => new THREE.Vector3(0, 1, 0).applyQuaternion(b.group.quaternion), fx * 3);
      b.foamHead.amount = 1.6;
      b.surge = 1.6;
      b.fill = Math.min(b.fill, 0.6);
      b.shaken = 0;
      hud.shaken(0);
      cap.ruin();
      shake.add(0.5);
    }
    const c = capScreen();
    if (foamOver) hud.roundPop(c.u + 0.1, c.v, 'FOAMED OVER!', 'it was still shaken · the cap is soaked', false, 'verdict');      // (say so now, not only once the cap is read)
    if (kind === 'clean') {
      sound.clean();
      popFlash.position.copy(mouth); popFlash.visible = true; flashT = 0;
      hud.roundPop(c.u + 0.1, c.v, 'CLEAN POP!', `+${Math.round(beat.bonus * 100)}%${g.streak >= 2 ? ` · STREAK ×${g.streak}` : ''}`, true, 'verdict');
      if (!save.taught.clean) { save.taught.clean = true; writeSave(); }
    } else if (kind === 'sloppy') {
      // popped on a beat: it froths up and runs over a bit. No bonus and the streak is gone, nothing worse.
      const more = T.pop.sloppyFoam;
      foam.burst(mouth, fx * more);
      b.foamHead.amount = Math.min(1.5, b.foamHead.amount + 0.15 * more);
      b.foamHead.start();
      b.surge = Math.max(b.surge, 1.5);
      sound.play('spray', { gain: 0.3, rate: 1.25 });
      hud.roundPop(c.u + 0.1, c.v, 'SLOPPY!', `popped on a beat${lost ? ' · PRIZE LOST' : ''}${lostStreak >= 2 ? ` · streak ×${lostStreak} lost` : ''}`, false, 'verdict');
    } else if (twist && kind === 'plain' && beat.on) {
      hud.roundPop(c.u + 0.1, c.v, 'TWISTED OFF', `no shakes to beat · no bonus${g.streak >= 2 ? ` · STREAK ×${g.streak}` : ''}`, true, 'verdict');
    }
    g.popAt = time;
    sound.petHush();            // (the pet never talks over a pop)
    b.putDown = { t: -T.feel.putDownDelay, from: null };
  }
  // the small flash of a clean pop
  const popFlash = new THREE.Sprite(new THREE.SpriteMaterial({
    map: softDiscTexture('rgba(255,255,255,1)', 'rgba(255,236,170,0)'), transparent: true, depthTest: false,
    blending: THREE.AdditiveBlending, opacity: 0,
  }));
  popFlash.renderOrder = 31; popFlash.visible = false;
  scene.add(popFlash);
  let flashT = -1;
  function updateFlash(dt) {
    if (flashT < 0) return;
    flashT += dt;
    const k = flashT / 0.3;
    if (k >= 1) { flashT = -1; popFlash.visible = false; return; }
    popFlash.scale.setScalar(2.5 + 9 * easeOutCubic(k));
    popFlash.material.opacity = 0.95 * (1 - k) * (1 - k);
  }

  // Somewhere your left hand would naturally set it down: the left half of the desk, within reach,
  // clear of the caps already lying there. Random each time.
  function pickBottleSpot() {
    const a = T.scene;
    let best = null, bestScore = -Infinity;
    for (let i = 0; i < 30; i++) {
      // (upright the desk shows narrow: it goes down nearer the middle, right of the body card and above the toys)
      const p = upright ? new THREE.Vector3(rand(a.putDownMaxX, -1), 0, rand(a.putDownMinZ, a.putDownMaxZ)) : new THREE.Vector3(rand(a.putDownMinX, a.putDownMaxX), 0, rand(a.putDownMinZ, a.putDownMaxZ));
      const sc = toScreen(p);
      if (upright ? sc.x < W() * 0.2 || sc.x > W() * 0.5 || sc.y > H() * 0.8 || sc.y < H() * 0.5 : sc.x < W() * 0.06 || sc.x > W() * 0.55 || sc.y > H() * 0.97 || sc.y < H() * 0.5) continue;
      let minD = 99;
      for (const c of g.deskCaps) minD = Math.min(minD, c.group.position.distanceTo(p));
      const score = Math.min(minD, 4.5) + Math.random() * 1.5;
      if (score > bestScore) { bestScore = score; best = p; }
    }
    return best || new THREE.Vector3((a.putDownMinX + a.putDownMaxX) / 2, 0, (a.putDownMinZ + a.putDownMaxZ) / 2);
  }

  // On the screen a cap should not come down under a sticker, behind something that takes a tap of its own (the
  // backpack, a toy, the jar, the six-pack) or behind the bottle where that is set down. A finger is blunt and a phone
  // is small, so there the margins are wider and the magazine's busy pages are second choice.
  function landingKeepOut(avoid) {
    const m = Math.max(30 * pxScale(), touch.on ? T.touch.capClear : 0);
    const keep = hud.keepOut(m);
    if (avoid) {
      const a = toScreen(avoid), top = toScreen(avoid.clone().setY(BOTTLE_TOP)), w = Math.abs(toScreen(avoid.clone().add(new THREE.Vector3(2.3, 0, 0))).x - a.x) + m;
      keep.push({ x0: a.x - w, x1: a.x + w, y0: top.y - m, y1: a.y + m });
    }
    // the line at the bottom that says what to do with the cap is not written yet when the cap comes off: where it will be
    keep.push({ x0: W() * 0.3, x1: W() * 0.7, y0: H() * 0.89, y1: H() });
    // ...and the row the winning caps wait in
    { const R = capRow(); keep.push({ x0: (R.x - R.gap) * W() - m, x1: (R.x + R.max * R.gap) * W() + m, y0: (R.y - 0.05) * H() - m, y1: H() }); }
    return keep;
  }
  function pickLandingSpot(prefSide, avoid) {
    const bx = g.bottle.group.position.x;
    const keep = landingKeepOut(avoid);
    const onMag = (s) => { const p = backdrop.toPlate(s.x / W(), s.y / H()); return inQuad(p.u, p.v, T.catalogue.quad); };
    let best = null, bestScore = -Infinity;
    const tryAt = (p, s, bias) => {
      if (s.x < W() * 0.08 || s.x > W() * 0.92 || s.y > H() * 0.93 || s.y < H() * 0.45) return;
      if (avoid && p.distanceTo(avoid) < 7) return;
      let minD = 99;
      for (const c of g.deskCaps) minD = Math.min(minD, c.group.position.distanceTo(p));
      let score = Math.min(minD, 5) + Math.random() * 0.5 + bias;
      for (const r of keep) if (s.x > r.x0 && s.x < r.x1 && s.y > r.y0 && s.y < r.y1) score -= r.soft ? 4 : 30;
      if (touch.on && onMag(s)) score -= T.touch.capOffMag;
      if (score > bestScore) { bestScore = score; best = p; }
    };
    // first choice: beside the bottle, where a cap that is levered off would fall
    for (let i = 0; i < 48; i++) {
      const side = Math.random() < 0.75 ? prefSide : -prefSide;
      const p = new THREE.Vector3(bx + side * rand(6.5, 15), 0, rand(-12, 3));
      tryAt(p, toScreen(p), 0);
    }
    // nothing free there (a phone's desk is crowded), or a finger has to find it: anywhere on the desk that is clear
    if (bestScore < 1 || touch.on) for (let i = 0; i < 70; i++) {
      const s = { x: rand(0.09, 0.91) * W(), y: rand(0.47, 0.92) * H() };
      _ray.setFromCamera(new THREE.Vector2((s.x / W()) * 2 - 1, -(s.y / H()) * 2 + 1), camera);
      const o = _ray.ray.origin, d = _ray.ray.direction;
      if (d.y > -1e-4) continue;
      const p = o.clone().addScaledVector(d, -o.y / d.y);
      if (p.z < -20 || p.z > 8) continue;
      tryAt(p, s, -1.5);
    }
    return best || new THREE.Vector3(bx + prefSide * 9, 0, -4);
  }

  // ---------- winning caps wait in a row ----------
  // A tidy row at the left front of the desk, beside the backpack, at about half size (T.ui.capRow): none loose on the
  // catalogue or behind the bottle. The row holds so many; the oldest makes way.
  const capRow = () => (upright ? T.upright.capRow : phoneUI() ? T.ui.capRowPhone : T.ui.capRow);
  function deskAt(sx, sy) {
    _ray.setFromCamera(new THREE.Vector2((sx / W()) * 2 - 1, -(sy / H()) * 2 + 1), camera);
    const o = _ray.ray.origin, d = _ray.ray.direction;
    return d.y > -1e-4 ? new THREE.Vector3(-20, 0, 0) : o.clone().addScaledVector(d, -o.y / d.y);
  }
  const capRowSpot = (k) => { const R = capRow(); return deskAt((R.x + k * R.gap) * W(), R.y * H()); };
  let _capRowKey = '';
  function tidyCaps(force = true) {
    const R = capRow(), key = `${W()}|${H()}|${R.x}|${R.y}|${R.gap}|${R.size}|${g.deskCaps.length}`;
    if (!force && key === _capRowKey) return;
    _capRowKey = key;
    g.deskCaps.forEach((c, k) => { const p = capRowSpot(k); c.group.position.x = p.x; c.group.position.z = p.z; });
  }

  // ---------- flip / inspect / put down ----------
  function inspectPose(read = true) {
    const camQ = camera.quaternion.clone();
    const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0));
    const local = new THREE.Quaternion().setFromRotationMatrix(basis);
    const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.22);
    const q = camQ.multiply(tilt).multiply(local);
    // center of the cap (not its rim) should sit in front of the camera
    const pos = camera.localToWorld(new THREE.Vector3(0, -0.4, -(read && phoneUI() ? T.touch.readDistance : T.feel.inspectDistance)));   // (a phone: nearer, so it fills the screen)
    const offset = new THREE.Vector3(0, CAP_H * 0.5, 0).applyQuaternion(q);
    return { pos: pos.sub(offset), q };
  }

  function startFlip() {
    const f = g.flying;
    sound.flip();
    g.state = 'flipping';
    // a twist-off cap is still turned on its thread by however far the hand turned it (a turn and a half leaves the print
    // upside down): fold that turn into the cap itself, so the flip up to be read always ends the right way up
    const bd = f.cap.body;
    if (bd && (bd.rotation.y || bd.position.y)) {
      f.cap.group.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), bd.rotation.y));
      bd.rotation.y = 0; bd.position.y = 0;
    }
    const from = { pos: f.cap.group.position.clone(), q: f.cap.group.quaternion.clone() };
    const axis = new THREE.Vector3(1, 0, 0);
    g.inspect = { cap: f.cap, t: 0, from, axis, rest: f.cap.group.position.clone(), entry: f.entry, lines: f.lines, ruined: f.ruined, lost: f.lost, brand: f.brand, s: f.cap.group.scale.x,
      settle: f.machine && !f.ruined && !f.lost ? { kind: f.machine, t: 0 } : null };      // (a DIOKO-KOLA win: it has to settle first)
    hintForState();
  }

  function startPutDown(force = false) {
    const i = g.inspect;
    if (settling() && !force) return;      // (a DIOKO-KOLA win stays in front of you until the print settles)
    i.cap.group.scale.setScalar(i.s);
    g.state = 'putdown';
    i.t = 0;
    i.from = { pos: i.cap.group.position.clone(), q: i.cap.group.quaternion.clone() };
    const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(-0.5, 0.5));
    const flipQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
    // face the text roughly toward the camera so you can still read it on the desk
    i.toQ = yaw.multiply(flipQ);
    { const R = capRow(), k = Math.min(g.deskCaps.length, R.max - 1), p = capRowSpot(k); i.rowS = R.size; i.toPos = new THREE.Vector3(p.x, CAP_H * i.s * R.size + 0.02, p.z); }
    i.toJar = T.round.enabled && isLoser(i) && jarRoom();      // (a packed jar takes no more: the loser goes on the desk)
    if (i.toPet) { const pt = hud.prizePoint(i.toPet); i.toJar = true; i.toPos = screenToPlaneAt(pt.x, pt.y, i.cap.group.position); }
    else if (i.toJar) { const jp = hud.jarPoint(); i.toPos = screenToPlaneAt(jp.x, jp.y, i.cap.group.position); }
    backdropDimTarget = 1;
    startDrink(g.bottle);
    hintForState();
  }

  // ---------- reading the cap: pay out ----------
  function reveal(entry, lines, ruined = false, lost = false) {
    radio.duck('reveal');
    sound.petHush();            // (nor over a cap being read)
    if (g.titlePending && entry?.id === 'please-drink-again' && !ruined) {      // (not on a soaked cap: it can't be read)
      g.titlePending = false;
      setTimeout(() => { hud.titleCard(); shake.add(0.25); sound.pack(); }, 650);
    }
    if (entry) {
      stamps.emit('cap', { id: entry.id, writer: entry.kind === 'writer', win: prizes.isWin(entry), countCap: (entry.lines || []).some((l) => /\{(count|nth)\}/.test(l)), letter: entry.letter || '', ruined, lost });
      if (!ruined && !entry.kind) stamps.mark('caps', entry.id, 'capMessages', capIds());   // (a cap that talks back is not one of the collectable messages)
      if (!ruined && entry.kind === 'writer') stamps.max('writerAct', capWriter.act);        // (the secret stamps for each act of the cap writer's story)
      if (entry.type === 'dare') showDare();
    }
    talk.loserRow = entry && prizes.isWin(entry) && !ruined && !lost ? 0 : talk.loserRow + 1;
    // every cap pays a few points (none if it foamed over)
    const before = g.points;
    const pts = payPoints(ruined || !entry);
    setTimeout(() => { hud.setPoints(g.points, grandPoints(), g.points - before); if (pts) sound.coin(); }, 300);
    const finish = () => { setTimeout(() => refreshProgress(), 420); writeSave(); };
    if (!entry) { setTimeout(() => sound.lose(), 160); finish(); return; }
    if (ruined) {
      setTimeout(() => sound.lose(), 160);
      hud.callout({ title: 'FOAMED OVER!', sub: 'PRIZE RUINED', fine: 'Sticky caps void all prizes. Let shaken bottles settle.' });
      finish(); return;
    }
    if (lost) {
      // a prize you can still read, and don't get: this bottle only pays on a pop that isn't sloppy
      setTimeout(() => sound.lose(), 160);
      hud.callout({ title: 'PRIZE LOST!', sub: entry.win, fine: 'Popped on a heartbeat. A golden cap only pays if you pop it in the calm.' });
      finish(); return;
    }
    const a = entry.award || {};
    const win = prizes.isWin(entry);
    if (win) vault.win(g.inspect?.brand || g.bottle?.type?.id);       // (the vault's record of that brand)
    setTimeout(() => (win ? sound.win() : sound.lose()), 160);
    if (a.cents) {
      if (cashOn()) { g.cash += a.cents; setTimeout(() => { hud.setCash(g.cash, a.cents); sound.coin(true); }, 380); }
      else { const p = centPoints(a.cents); g.points += p; setTimeout(() => { hud.setPoints(g.points, grandPoints(), p); sound.coin(true); }, 380); }
    }
    if (a.points) {
      g.points += a.points;
      setTimeout(() => { hud.setPoints(g.points, grandPoints(), a.points); sound.coin(true); }, 380);
    }
    if (a.bottles) {
      // bonus bottles are standard ones, added to the pack you're on
      for (let k = 0; k < a.bottles; k++) g.pack.slots.push(newSlot(bottles.standard));
      g.pack.total = g.pack.slots.length;
      setTimeout(() => {
        showPack({ added: true });
        sound.play('clunk', { gain: 0.5, rate: 1.3 });
      }, 380);
    }
    if (entry.collect) addPrize(entry.win || entry.id);
    if (win && ((a.points || 0) >= 1000 || (a.cents || 0) >= 100 || entry.collect || a.cassette)) capWriter.did('win:big');
    // the cassette cap: a random single you do not own (or a few points, once you own them all)
    let capTape = null, capNote = null;
    if (a.cassette) {
      capTape = cassettes.random();
      if (capTape) { cassettes.grant(capTape.id); earnTape(capTape, 'cap'); capNote = [`CASSETTE: ${capTape.name}`, entry.finePrint || '']; }
      else {
        const p = Math.max(0, Math.round(T.tapes.capPoints));
        g.points += p;
        setTimeout(() => { hud.setPoints(g.points, grandPoints(), p); sound.coin(true); }, 380);
        capNote = [`${p.toLocaleString('en-US')} POINTS`, 'You own every cassette there is. Have some points instead.'];
      }
    }
    // a free go of a weapon you do not own yet
    if (a.weapon && arsenal.ARM[a.weapon]) {
      arsenal.grantTaste(a.weapon);
      capNote = [entry.win || `A FREE ${arsenal.ARM[a.weapon].name}`, say(a.weapon === 'grenade' ? 'One ready to throw: it is in your backpack. Pick it in the next shooting round.' : `One free go: pick it in the row at the bottom of the next shooting round.`)];
    }
    // a prize from the catalogue, handed over at once (a bottle rocket, a bucket), or a pack of what a weapon uses up
    if (a.item) {
      const it = catalogue.item(a.item);
      if (it && !catalogue.parked(it)) {
        if (a.uses && it.effect?.uses) { save.cat.uses[it.id] = (save.cat.uses[it.id] || 0) + a.uses; save.cat.owned[it.id] = Math.max(1, save.cat.owned[it.id] || 0); }
        else catalogue.grant(it.id);
        writeSave();
        capNote = [entry.win || it.name, say(entry.finePrint || 'It is in your backpack.')];
      }
    }
    if (a.supply) { arsenal.give(a.supply, 1); writeSave(); }
    let spelled = null;
    if (entry.letter) spelled = addLetter(entry.letter);
    if (win) hud.callout({ title: 'YOU WON!', sub: capNote ? capNote[0] : entry.win, fine: capNote ? capNote[1] : entry.finePrint || '', win: true });
    else if (entry.finePrint) hud.callout({ title: (lines || entry.lines).join(' '), fine: entry.finePrint });
    if (spelled) {
      setTimeout(() => {
        hud.callout({ title: `YOU SPELLED ${lettersCfg().word}!`, sub: [spelled.points && `+${spelled.points.toLocaleString('en-US')} PTS`, spelled.prize].filter(Boolean).join(' + '), fine: 'Letters reset. Spell it again!', win: true, hold: 4 });
        sound.win(); shake.add(0.35);
        hud.setPoints(g.points, grandPoints(), spelled.points || 0);
      }, 2600);
    }
    finish(spelled ? 6.8 : 2.8);
  }

  // ---------- drinking: lift, tip toward you, drain with a glug, toss the empty away to the left ----------
  function startDrink(b) {
    if (!b || !b.open) { startSwap(); return; }
    finishPutDown(b);
    b.drink = { t: 0, phase: 'lift', from: b.group.position.clone(), mid: touch.on };
    g.drinking = b;
  }
  const DRINK_LIFT = 0.25;
  // Where the empty goes. The crate of empties that was painted at the lower left is gone from the room picture, so
  // the bottle is tossed off the left edge at desk height and lands out of sight, with the same clunk of glass.
  // Once there is a crate again (source art targets/crate.png, imported as a thing in the room and placed by the
  // "crate" entry in config/room.json), the empties go into that.
  const OFF_LEFT = new THREE.Vector3(-58, 5, -8), CRATE_DEPTH = new THREE.Vector3(-40, 10, -22);
  function emptyGoesTo() {
    const c = room.things.find((t) => t.kind === 'crate');
    if (!c || !c.rect) return OFF_LEFT.clone();
    const [l, tp, r, b] = c.rect, s = backdrop.toScreen((l + r) / 2, tp + (b - tp) * 0.3);   // its open top
    return screenToPlaneAt(s.u * W(), s.v * H(), CRATE_DEPTH);
  }
  function updateDrink(dt) {
    const b = g.drinking;
    if (!b) return;
    const d = b.drink, f = T.feel, ty = b.type || bottles.standard;
    const drinkSeconds = Math.max(0.15, f.drinkSeconds * ty.drinkTime);   // small bottles go down faster
    d.t += dt;
    // With a mouse the bottle is drunk about where it stands, off to the left. On a phone it comes up to the middle of
    // the screen and tips toward you, as if the phone in your hands were the bottle at your mouth.
    const P = T.touch;
    const lifted = d.mid ? new THREE.Vector3(P.drinkX, P.drinkY, P.drinkZ) : new THREE.Vector3(d.from.x + 2, 6, d.from.z + 5);
    const liftT = d.mid ? Math.max(0.05, P.drinkLift) : DRINK_LIFT;
    if (d.phase === 'lift') {
      const k = smooth(clamp(d.t / liftT, 0, 1));
      b.group.position.copy(d.from).lerp(lifted, k);
      b.group.rotation.set(f.drinkTilt * k, 0, 0);
      b.contactShadow.visible = b.glow.visible = k < 0.3;
      if (d.t >= liftT) {
        d.phase = 'drain'; d.t = 0; d.startFill = b.fill;
        const buf = sound.buffers.glug_01;
        sound.play('glug', { rate: buf ? clamp(buf.duration / drinkSeconds, 0.75, 1.4) : 1 });
        sound.stopFizz(drinkSeconds * 0.8);
      }
    } else if (d.phase === 'drain') {
      const k = clamp(d.t / drinkSeconds, 0, 1);
      b.fill = (d.startFill ?? 1) * (1 - smooth(k));
      b.fizz = 0.6;
      // gulps: little bobs, and it tips a bit further as it empties
      b.group.position.copy(lifted).add(new THREE.Vector3(0, Math.sin(k * Math.PI * 8) * 0.25 * (1 - k), 0));
      b.group.rotation.set(f.drinkTilt * (1 + 0.35 * k), 0, 0);
      if (k >= 1) {
        d.phase = 'toss'; d.t = 0;
        d.tossFrom = b.group.position.clone(); d.rot = b.group.rotation.x; d.tossTo = emptyGoesTo();
        b.fill = 0;
        // what you actually drank, times what this type of bottle does (a caffeine-free one takes caffeine away)
        const drank = d.startFill ?? 1;
        g.caffeine = Math.max(0, g.caffeine + T.feel.caffeinePerBottle * ty.caffeine * drank);
        g.full = Math.max(0, g.full + ty.fullness * drank);
        g.toBladder = Math.max(0, g.toBladder + T.feel.bladderPerBottle * ty.bladder * drank);
        g.run.bottles++;
        stamps.max('bestRun', g.run.bottles);
        if (sound.maybeBurp(0.25, Math.min(0.95, T.sound.burpChance + overFull() * T.sound.fullBurpChance))) setTimeout(burpJolt, 300);
        startSwap();
      }
    } else if (d.phase === 'toss') {
      const k = clamp(d.t / f.tossSeconds, 0, 1);
      b.group.position.copy(d.tossFrom).lerp(d.tossTo, easeInCubic(k) * 0.6 + k * 0.4);
      b.group.position.y += Math.sin(k * Math.PI) * 9;
      b.group.rotation.set(d.rot * (1 - k), 0, k * 1.9);
      if (k >= 1) {
        scene.remove(b.group);
        if (g.bottle !== b) b.dispose(); else b.pendingDispose = true;   // still "current" while the stats card is up
        g.drinking = null;
        sound.play('clunk', { gain: 0.45, rate: 1.15 });   // it lands (out of sight, or in the crate)
        const deposit = Math.max(0, Math.round(f.depositCents * ty.deposit));
        payCents(deposit);          // (cash parked: it pays points)
        writeSave();
        if (deposit) setTimeout(() => sound.coin(), 90);
        if (g.state === 'waiting' && !g.swap && !g.statsOpen && !g.choosing) { g.state = 'ready'; g.readyAt = performance.now(); hintForState(); }
      }
    }
  }

  let backdropDimTarget = 1;

  // ---------- setting the opened bottle down ----------
  const deskSpot = (b) => b.deskSpot || new THREE.Vector3(-12, 0, -4);
  // Set-down: lift and swing over in an arc (the top lags, then leans into the move),
  // drop with speed, land with a clunk, then rock and settle. 'Set-down energy' scales it all.
  const _ax = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
  function updatePutDown(b, dt) {
    updateSettle(b, dt);
    const pd = b.putDown;
    if (!pd || pd.done) return;
    pd.t += dt;
    if (pd.t < 0) { poseBottle(b); return; }   // a beat in the hand so the pop reads
    if (!pd.from) {
      poseBottle(b);
      pd.from = { pos: b.group.position.clone(), q: b.group.quaternion.clone() };
      const d = deskSpot(b).clone().sub(pd.from.pos); d.y = 0;
      pd.axis = d.lengthSq() > 1e-4 ? new THREE.Vector3().crossVectors(_up, d.normalize()) : new THREE.Vector3(0, 0, 1);
    }
    const E = T.feel.putDownEnergy;
    const D = T.feel.putDownSeconds;
    const k = clamp(pd.t / D, 0, 1);
    const e = smooth(k);
    const dest = deskSpot(b);
    b.group.position.copy(pd.from.pos).lerp(dest, e);
    // arc peaks early (~37%), so the drop at the end is quick and heavy
    b.group.position.y += Math.sin(Math.PI * Math.pow(k, 0.7)) * 7 * E;
    // swing: top lags behind the move, then whips forward just before touchdown
    const swing = -Math.sin(Math.PI * 2 * k) * (1 - k * 0.3) * 0.32 * E;
    b.group.quaternion.copy(pd.from.q).slerp(new THREE.Quaternion(), e);
    b.group.quaternion.premultiply(_q.setFromAxisAngle(pd.axis, swing));
    b.contactShadow.visible = b.glow.visible = k > 0.6;
    b.face(camera.position);   // it turns as it goes, so it lands with its front label to the camera
    if (k >= 1) {
      pd.done = true;
      b.group.position.copy(dest);
      b.group.quaternion.identity();
      b.face(camera.position);
      sound.play('clunk', { gain: 0.9 + 0.3 * Math.min(E, 2) });
      shake.add(0.15 + 0.15 * E);
      b.settle = { t: 0, axis: pd.axis.clone(), E };
    }
  }
  // after touchdown: a damped rock on the base plus a tiny hop
  function updateSettle(b, dt) {
    const s = b.settle;
    if (!s) return;
    s.t += dt;
    const t = s.t;
    const rock = 0.13 * s.E * Math.exp(-t * 5.5) * Math.sin(t * 21);
    b.group.quaternion.setFromAxisAngle(s.axis, rock);
    b.group.position.y = Math.abs(Math.sin(t * 18)) * Math.exp(-t * 11) * 0.7 * s.E;
    if (t > 1.2) { b.group.quaternion.identity(); b.group.position.y = 0; b.settle = null; }
  }
  function finishPutDown(b) {
    if (b.settle) { b.settle = null; b.group.quaternion.identity(); b.group.position.y = 0; }
    if (!b.putDown || b.putDown.done) return;
    b.putDown.done = true;
    b.group.position.copy(deskSpot(b)); b.group.quaternion.identity();
    b.face(camera.position);
    b.contactShadow.visible = b.glow.visible = true;
  }
  const bottleIsHeld = (b) => !b.putDown;

  // ---------- bladder ----------
  function bladderStage() {
    return g.bladder >= T.feel.bladderUrgent ? 2 : g.bladder >= T.feel.bladderWarn ? 1 : 0;
  }
  function updateBladder(dt) {
    hud.el.bladder.classList.toggle('off', !T.feel.bladderRun);
    if (!T.feel.bladderRun) { g.bladder = g.toBladder = 0; g.runQueued = null; return; }
    if (!g.away && !g.round) {
      // what you drank reaches your bladder over time (caffeine speeds it up)
      const move = Math.min(g.toBladder, T.feel.bladderFillRate * (1 + g.caffeine) * dt);
      g.toBladder -= move; g.bladder = Math.min(1, g.bladder + move);
      g.run.peak = Math.max(g.run.peak, bpm());
      const stage = bladderStage();
      if (stage >= 2 && Math.random() < dt * (0.25 + 0.8 * (g.bladder - T.feel.bladderUrgent) / (1 - T.feel.bladderUrgent + 1e-3))) { sound.squirm(); shake.add(0.06); }
      if (stage !== g.lastStage) {
        if (stage === 1 && (g.lastStage ?? 0) < 1) hud.callout({ title: 'GOTTA GO…', sub: 'your leg starts bouncing', hold: 2 });
        if (stage === 2 && (g.lastStage ?? 0) < 2) hud.callout({ title: 'GOTTA GO NOW!', sub: touch.on ? 'tap RUN! to go' : 'press R to run for it', hold: 2.5 });
        g.lastStage = stage;
      }
      if (g.bladder >= 1 && !g.runQueued) g.runQueued = 'forced';
      if (g.runQueued && !g.statsOpen) startRun(g.runQueued);
    }
    // the gauge stays out of the way until you start to feel it
    if (!g.bladderShown && g.bladder >= T.feel.bladderShowAt) {
      g.bladderShown = true;
      hud.el.bladder.classList.add('arrive'); setTimeout(() => hud.el.bladder.classList.remove('arrive'), 700);
      if (!g.lastStage) hud.callout({ title: 'FILLING UP…', sub: 'how many more can you hold?', hold: 2.2 });
    }
    hud.el.bladder.classList.toggle('later', !g.bladderShown);
    hud.setBladder(g.bladder, g.toBladder, bladderStage(), g.run.bottles, saved.best || 0);
  }
  function chooseRun() {
    if (!T.feel.bladderRun || !g.bladderShown || g.away || g.runQueued || g.run.bottles < 1) return;
    g.runQueued = 'chose';
  }
  addEventListener('keydown', (e) => { if ((e.key === 'r' || e.key === 'R') && !e.repeat && !e.ctrlKey && !e.metaKey && !room.editing) chooseRun(); });
  hud.el.bGo.addEventListener('click', (e) => { e.stopPropagation(); sound.unlock(); chooseRun(); });

  // Off to the bathroom: footsteps, a door, relief, a flush, then the run's card.
  function startRun(kind) {
    g.away = true; g.runQueued = null;
    if (kind === 'forced') session.runsForced++; else session.runsChose++;
    capWriter.did('leaving');
    logSoon();
    if (g.state === 'hooked') { g.state = 'ready'; hintForState(); }
    mouse.down = false;
    const r = g.run, held = g.bladder, forced = kind === 'forced';
    hud.hideCallout();
    const later = (sec, f) => setTimeout(f, sec * 1000);
    // stand up and whip round toward the door, then black with speed lines
    canvas.classList.remove('whipIn'); void canvas.offsetWidth; canvas.classList.add('whipOut');
    sound.squirm();
    later(0.32, () => hud.away(true, forced ? "CAN'T HOLD IT!" : 'RUN!'));
    shake.add(0.25);
    const doorAt = sound.footsteps(forced ? 9 : 7, 0.25);
    radio.setAway(true, doorAt); roomTone.setAway(true);   // the radio through a shut door (a broken boom box is mended by the time you are back)
    later(doorAt, () => hud.away(true, 'SLAM!', true));
    const peeAt = doorAt + 0.45;
    const peeLen = sound.clip('pee', { delay: peeAt, maxDur: 3.2, fade: 0.8 }) || 2.5;
    later(peeAt + 0.2, () => hud.away(true, 'AHHHH…'));
    // then the flush, which you do yourself: the handle comes up on the dark screen. Drag it down until it catches
    // and the flush plays; the run's card follows. (A second pull finds the tank empty.) On a TOO LATE run there is
    // nothing to flush, and the handle is jammed anyway.
    const flushAt = peeAt + peeLen + 0.25;
    later(flushAt, () => {
      hud.away(true, '', true);
      const F = T.flush, nags = [];
      const done = () => { nags.forEach(clearTimeout); hud.flush(null); runCard(); };
      if (forced) {
        hud.flush({ jammed: true, size: F.size, onTug: () => { sound.play('clunk', { gain: 0.5, rate: 0.6 }); shake.add(0.08); hud.flushNote('...it is jammed. of course it is.'); } });
        nags.push(setTimeout(() => hud.flushNote('...jammed.'), 700));
        nags.push(setTimeout(done, F.jamHold * 1000));
        return;
      }
      nags.push(setTimeout(() => hud.flushNote('...you gonna flush?'), F.nagAfter * 1000));
      nags.push(setTimeout(() => hud.flushNote('...we can wait.'), (F.nagAfter + 7) * 1000));
      nags.push(setTimeout(() => hud.flushNote('(press the handle and drag it down)'), (F.nagAfter + 15) * 1000));
      hud.flush({
        hint: !save.taught.flush, catchDeg: F.catchDeg, size: F.size,
        onCatch: (n) => {
          sound.play('clunk', { gain: 0.75, rate: 0.85 }); shake.add(0.22);
          if (n > 1) { sound.gurgle(); return; }         // the tank is empty: a weak gurgle and nothing else
          nags.forEach(clearTimeout); hud.flushNote('');
          sound.clip('flush', { maxDur: 5, fade: 1.5 });
          if (!save.taught.flush) { save.taught.flush = true; writeSave(); }
          setTimeout(done, F.cardAfter * 1000);
        },
      });
    });
    const runCard = () => {
      const bottles = r.bottles;
      const record = !forced && bottles > (saved.best || 0);
      saved.runs = (saved.runs || 0) + 1;
      if (record) saved.best = bottles;
      saveRuns();
      stamps.max('runs', saved.runs); if (forced) stamps.add('lateRuns');
      stamps.emit('run', { bottles, late: forced, held: Math.round(held * 100) });
      // too late: the laundry bill comes out of your cash (never below zero); while cash is parked, out of your points
      const bucket = forced ? usePerk('bucket') : null, inCash = cashOn();
      const billWant = forced && !bucket ? Math.max(0, Math.round(inCash ? T.feel.laundryCents : T.feel.laundryPoints)) : 0, bill = Math.min(inCash ? g.cash : g.points, billWant);
      if (bill > 0 && inCash) { g.cash -= bill; hud.setCash(g.cash, -bill); writeSave(); }
      if (bill > 0 && !inCash) { g.points -= bill; hud.setPoints(g.points, grandPoints(), -bill); capWriter.did('laundry'); writeSave(); }
      const money = (c) => (inCash ? `$${(c / 100).toFixed(2)}` : `${c.toLocaleString('en-US')} PTS`);
      const sec = (performance.now() - r.start) / 1000;
      const mmss = `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
      hud.showCard({
        kicker: bucket ? `RUN #${r.n} · DID NOT MAKE IT` : forced ? `RUN #${r.n} · BARELY MADE IT` : `RUN #${r.n}`,
        big: `${bottles} BOTTLE${bottles === 1 ? '' : 'S'}`,
        stamp: bucket ? 'SAVED BY THE BUCKET' : forced ? 'TOO LATE: NO RECORD' : record ? 'NEW RECORD!' : held >= 0.9 ? 'IRON BLADDER!' : '',
        rows: [
          ['Held it to', '', `${Math.round(held * 100)}%`],
          ['Best run', '', saved.best ? `${saved.best} bottles` : '–'],
          ['Slips', '', g.stats.slips - r.slips0],
          ['Foam-overs', '', g.stats.foamOvers - r.foam0],
          ['Peak heart rate', '', `${Math.round(r.peak)} BPM`],
          ...(T.feel.capFling ? [['Caps flung', '', `${g.stats.flings - r.fl0} (${g.stats.flingHits - r.fh0} hits)`]] : []),
          ['Time', '', mmss],
          ...(bucket ? [[`${bucket.name}*`, '', 'USED']] : []),
          ...(billWant ? [Object.assign([`Laundry bill*${bill < billWant ? (bill ? ' (all you had)' : ' (you were broke)') : ''}`, '', `−${money(bill)}`], { bad: true })] : []),
        ],
        fine: bucket ? '*You left it too late, but the bucket was there. No laundry bill this time. The bucket is gone now (do not ask): order another from the catalogue.' : billWant ? `*You left it too late, so the cleaners charge ${money(billWant)} to your ${inCash ? 'cash' : 'points'}. Go before the gauge hits 100% (press R) and it costs nothing. ${inCash ? 'Cash' : 'Points'} cannot go below zero. Dignity can.` : '',
        button: 'BACK TO THE DESK ▶',
        onContinue: () => {
          // relieved, a bit calmer, a bit less full
          g.bladder = 0; g.toBladder = 0; g.lastStage = 0; g.bladderShown = false;
          g.full *= 0.3; g.caffeine *= 0.6;
          g.run = newRun();
          capWriter.ran({ held: Math.round(held * 100), late: forced });
          hud.away(false);
          // whip back to the desk and drop into the chair
          canvas.classList.remove('whipOut'); void canvas.offsetWidth; canvas.classList.add('whipIn');
          setTimeout(() => { canvas.classList.remove('whipIn'); sound.play('clunk', { gain: 0.35, rate: 0.7 }); shake.add(0.15); }, 650);
          g.away = false;
          radio.setAway(false); roomTone.setAway(false);
        },
      });
      sound.win();
    };
  }

  // ---------- bottle swap ----------
  // the next bottle comes up into your hand; a fresh pack lands when this one is used up
  function startSwap(statsSeen = false) {
    // pack finished: show the session stats first; the new pack comes when you click on
    // (or, by default, a small card slides in at the side and the next pack comes straight away)
    if (g.pack.opened >= g.pack.total && !g.statsOpen && !statsSeen) {
      const pause = !g.away;              // (the receipt always waits to be dismissed, and the six-pack comes after it; a pack that ends as you run for the bathroom has none, as before)
      g.statsOpen = pause;
      g.stats.packs++;
      const t = g.times;
      const s = g.stats;
      stamps.max('packs', save.packs + 1);
      stamps.emit('pack', { opened: s.packOpened, slips: s.packSlips, foam: s.packFoam });
      // once you have opened more than one kind of bottle: how many of each, and the order you chose in this pack
      const mixed = Object.keys(s.types).length > 1;
      const packDone = () => { s.packOpened = 0; s.packSlips = 0; s.packFoam = 0; s.packTypes = {}; s.packStamps = 0; };
      if (pause || !g.away) hud.showStats({
        pack: g.pack.n,   // counted over every visit, like the pack numbers the bottle types unlock by
        packOpened: s.packOpened, packSlips: s.packSlips, packFoam: s.packFoam,
        opened: g.count,
        avg: t.length ? t.reduce((a, b) => a + b, 0) / t.length : 0,
        slips: s.slips, foamOvers: s.foamOvers,
        session: (performance.now() - s.start) / 1000,
        bpm: bpm(),
        types: mixed ? Object.entries(s.types).map(([k, n]) => [k, s.packTypes[k] || 0, n]) : [],
        order: mixed ? g.pack.order.join(' → ') : '',
        // stamps: how many this pack and this visit, and the three unearned ones you are closest to
        stamps: stamps.list.length ? [s.packStamps, s.stamps] : null,
        goals: stamps.goals(3).map(({ a, p }) => ({ name: a.name, text: a.description, have: p.have, need: p.need, counted: p.counted })),
        watched: (() => { const e = capWriter.escape('stats', !!writerFx.stats); writerFx.stats = false; return e ? { label: e.label || 'Watched by', text: e.text, seconds: T.writer.escapeSeconds } : null; })(),
      }, pause ? () => {
        packDone();
        g.statsOpen = false;
        startSwap(true);
      } : null);
      if (pause) { sound.win(); return; }
      packDone();
    }
    if (g.pack.opened >= g.pack.total) {
      save.packs++;   // types unlock by how many packs you have finished
      if (talk.choice) talk.inOrderPacks = talk.jumped ? 0 : talk.inOrderPacks + 1;
      talk.choice = talk.jumped = false;
      g.pack = dealPack();
      writeSave();
      showPack({ arrive: true });
      const fresh = g.pack.fresh, title = g.pack.total === 6 ? 'NEW SIX-PACK!' : 'NEW PACK!';
      hud.callout(fresh ? { title, sub: `NEW: ${fresh.name}`, fine: fresh.hint, win: true, hold: 5 } : { title, hold: 1.8 });
      sound.pack();
      takeNext(T.ui.packShow);
      return;
    }
    takeNext();
  }

  // ---------- update ----------
  let lastT = performance.now();
  let time = 0;

  // ---------- keeping up: draw less when the frame rate drops ----------
  // On a phone (T.perf.auto) the frame rate is watched in two-second stretches. Two slow stretches in a row and it
  // goes one step down; it never comes back up in the same visit, so it cannot flicker between two levels.
  // Level 1: 80% of the pixels across, fewer foam and spark particles, the room's blur redone every other frame.
  // Level 2: 65%, half the particles, blur every third frame. Level 3: half the pixels, a third of the particles, no shadows.
  // ?quality=0..3 in the address pins a level (0 = everything, and no watching).
  const QUALITY = [{ pixel: 1, fx: 1, blur: 1 }, { pixel: 0.8, fx: 0.75, blur: 2 }, { pixel: 0.65, fx: 0.5, blur: 3 }, { pixel: 0.5, fx: 0.3, blur: 3 }];
  function setQuality(level) {
    const L = clamp(Math.round(level) || 0, 0, QUALITY.length - 1), q = QUALITY[L];
    Object.assign(quality, { level: L, pixel: q.pixel, fx: q.fx, blur: q.blur, slow: 0, lockedAt: performance.now() });
    foam.quality = q.fx; fx.quality = q.fx; backdrop.blurEvery = q.blur;
    key.castShadow = L < 3;
    resize();
    return L;
  }
  { const p = new URLSearchParams(location.search).get('quality'); if (p != null && p !== '') { quality.pinned = true; setQuality(+p); } }
  function updateQuality(now) {
    const P = T.perf, raw = now - (quality.last ?? now);
    quality.last = now;
    if (quality.pinned || P.auto === 'off' || (P.auto !== 'always' && !touch.on) || quality.level >= QUALITY.length - 1) return;
    // not a frame to judge by: the page was away, a card or the settings are up, or it has only just changed level
    if (document.hidden || raw <= 0 || raw > 180 || g.paused || g.intro || now - quality.lockedAt < 2500 || now < 6000) { quality.acc = 0; quality.n = 0; return; }
    quality.acc += raw; quality.n++;
    if (quality.acc < 2000) return;
    quality.fps = quality.n * 1000 / quality.acc;
    quality.acc = 0; quality.n = 0;
    if (quality.fps < P.minFps) { if (++quality.slow >= 2) { const L = setQuality(quality.level + 1); console.info(`Frame rate ${quality.fps.toFixed(0)}: drawing less (quality level ${L})`); } }
    else quality.slow = 0;
  }

  function updateCamera() {
    const s = T.scene;
    // upright: a wider view (the screen is far taller than the same phone held sideways is high), so the bottle is
    // T.upright.bottle times as big as it is sideways, and the view tips so the cap is in the upper middle
    camera.fov = upright ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(s.fov / 2)) * H() / viewH())) : s.fov;
    camera.position.set(0, s.camHeight, s.camDistance);
    // the bouncing leg: past bladderWarn the whole view jiggles, faster and bigger as it gets worse
    const f = T.feel, u = smooth(clamp((g.bladder - f.bladderWarn) / Math.max(0.05, 1 - f.bladderWarn), 0, 1));
    let bob = 0;
    if (u > 0 && !g.away) {
      // (upright the bottle fills the screen, and the same jiggle looked like a fault: smaller and slower, T.upright.legBounce)
      const lb = f.legBounce * (upright ? T.upright.legBounce : 1), hz = (4 + 3.5 * u) * (upright ? T.upright.bounceHz : 1);
      bob = lb * (0.12 + 0.35 * u) * Math.abs(Math.sin(time * Math.PI * hz));
      camera.position.y += bob; camera.position.x += lb * 0.05 * u * Math.sin(time * 23 * (upright ? T.upright.bounceHz : 1));
    }
    camera.lookAt(0, s.lookHeight + (upright ? T.upright.lookUp : 0) + bob * 0.7, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    backdrop.fit(camera);
    // the room picture rides with the view, so the winning caps lying on its desk are put back on the same spot of it
    // each frame while the view bobs (or they would bounce about on a desk that keeps still)
    if (bob || g.bobbed) { g.bobbed = !!bob; tidyCaps(true); }
  }

  function updateLights() {
    const s = T.scene;
    renderer.toneMappingExposure = s.exposure;
    key.intensity = s.keyLight; rim.intensity = s.rimLight; fill.intensity = s.fillLight; front.intensity = s.frontLight;
    scene.environmentIntensity = s.envIntensity;
    desk.material.opacity = s.shadowOpacity;
    applySceneLooks();
    reprintTops();
    backdrop.dim += (backdropDimTarget * 1 + (1 - backdropDimTarget) * (phoneUI() ? T.touch.readDim : T.scene.inspectDim) - backdrop.dim) * 0.12;
    backdrop.update(time);
  }

  // Catch the cap edge with the opener. With shaky hands it can miss: it knocks the cap with a clink
  // instead, and keeps trying while you hold the button until your hands line up.
  function tryHook(clicked) {
    if (shakeGap() > T.feel.hookGrip) {
      {
        sound.capTap(clamp(shakeGap() / (T.feel.hookGrip * 2), 0.3, 1));
        dingState.wobV += (Math.random() < 0.5 ? -1 : 1) * 0.25;
        g.missCool = 0.18 + Math.random() * 0.15;
      }
      return false;
    }
    if (g.swap) g.readyAt = performance.now();   // caught while it was still coming up
    g.state = 'hooked';
    g.hookY = mouse.y; g.hookX = mouse.x;
    g.creakAcc = 0; g.warned = false;
    g.drift = 0; g.driftV = 0;
    g.lastU = 0; g.yank = 0;
    sound.hook();
    hintForState();
    return true;
  }

  // The beat, shown where you're working: a ring round the cap (red and wide while your hands jolt, tight and green
  // in the calm), the opener glowing on each thump, and the heart monitor flashing with them.
  function updateBeatRing() {
    opener.steel.emissive.setRGB(1, 0.16, 0.08);
    opener.steel.emissiveIntensity = beat.on && !g.round ? 0.3 * beat.pulse : 0;
    const show = beat.on && g.cap && !g.bottle.open && !g.swap && !g.round && !g.away && !g.intro && !g.introRising && !room.editing
      && (g.state === 'ready' || g.state === 'hooked');
    if (!show) { hud.beatRing(null); return; }
    const p = toScreen(g.cap.group.getWorldPosition(new THREE.Vector3()));
    hud.beatRing({ u: p.x / W(), v: p.y / H(), shaky: beat.shaky });
  }
  // One-line coaching for first-time players. The clean pop line shows whenever the monitor is up until the first
  // clean pop; the round line shows until the first hit, and comes back if you stand there 5 seconds without throwing.
  const TEACH = {
    clean: 'Pop the cap between heartbeats: your hands hold still in the gap.',
    round: 'Hold the mouse button to steady your aim, then let go to throw. Hold too long and your arm tires.',
    roundTouch: 'Thumb on the cap, slide toward your target. Hold to steady, then let go to throw.',
    roundLook: 'Drag the top of the screen to look round. Thumb on the cap, slide toward your target, let go to throw.',
    roundTurn: 'Slide toward your target: aim near an edge and the room turns. Hold to steady, let go to throw.',
    roundTilt: 'Tilt the phone to look round. Thumb on the cap, slide toward your target, let go to throw.',
    roundTouchPull: 'Drag back from the bottom of the screen to aim. Hold to steady, then let go to throw.',
    pick: 'Pick your next bottle: click one in the six-pack.',
  };
  // ---------- the layout boxes (Tab > Screen layout > Show the boxes) ----------
  // Outlines the stage and every item's box: blue = attached to the room, yellow = a thing on the desk, green = paper.
  // A box turns red when it overlaps something it should not: paper or a desk thing on the stage, paper on paper,
  // paper on a desk thing, two desk things. (The pack receipt and the six-pack belong on the stage; the catalogue lies
  // under it.) uiOverlaps() gives the same list as text, for the UI review.
  let _boxesOn = false, _boxesEl = null, _overlaps = [];
  function uiBoxList() {
    const f = hudEl.getBoundingClientRect(), out = [];
    const seen = (e) => !!e && (e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : true);
    const add = (name, layer, e, shrink = 0, opt = {}) => {
      if (!e || !seen(e)) return;
      const r = e.getBoundingClientRect();
      if (r.width < 3 || r.height < 3) return;
      const sx = r.width * shrink, sy = r.height * shrink;
      out.push({ name, layer, x0: r.left - f.left + sx, y0: r.top - f.top + sy, x1: r.right - f.left - sx, y1: r.bottom - f.top - sy, ...opt });
    };
    const E = hud.el, q = (s) => hudEl.querySelector(s);
    add('cash', 'paper', q('#cash')); add('points', 'paper', E.jet); add('letters', 'paper', E.letters);
    for (const b of [...E.btnRow.children, ...E.btnRowR.children]) add(b.textContent.trim().split(' ')[0].toLowerCase() + ' button', 'paper', b, 0, { group: 'buttons' });
    if (E.bladder.matches('#hud.inRound #bladder:not(.high)')) { /* (hidden in a round until it is urgent) */ } else { add('body card', 'paper', E.bladder); if (getComputedStyle(E.bGo).visibility !== 'hidden') add('run button', 'paper', E.bGo, 0, { group: 'body' }); }
    if (E.dare?.classList.contains('on')) add('cap dare', 'paper', E.dare);
    const cover = q('#bladder .cover.on'); if (cover && !E.bladder.matches('#hud.inRound #bladder:not(.high)')) add('bucket', 'paper', cover, 0, { group: 'body' });
    if (E.callout.classList.contains('show')) add('announcement', 'paper', q('#callout .burstRow'));
    if (E.strip.classList.contains('on')) add('message strip', 'paper', E.strip);
    if (g.round) { add('round score', 'paper', q('#round .score')); add('round ammo', 'paper', q('#round .ammo')); add('round combo', 'paper', q('#round .combo')); add('rocket button', 'paper', E.rocketBtn); }
    add('backpack', 'desk', q('#bag .pack'), 0.04);
    for (const it of hudEl.querySelectorAll('#bag.open .it')) add('backpack item', 'desk', it, 0.08, { group: 'fan' });
    add('cap jar', 'desk', q('#capJar .in'), 0.06);
    for (const p of hudEl.querySelectorAll('.prz')) add(p.classList.contains('far') ? 'room: ' + (p.classList.contains('pile') ? 'cassettes' : p.dataset.id || 'prize') : 'toy: ' + (p.dataset.id || ''), p.classList.contains('far') ? 'room' : 'desk', p.querySelector('.in'), 0.14, { group: p.classList.contains('far') ? 'room' : 'toys' });
    add('ORDER NOW burst', 'desk', q('#catMark .in'), 0.1, { onStage: true });
    add('grocery flyer', 'desk', q('#grocDesk.on .in'), 0.1);
    add('parcel', 'desk', q('#parcel .box'), 0.05, { onStage: true });
    add('six-pack', 'desk', E.pack.classList.contains('hold') ? E.pack : null, 0, { onStage: true });
    add('pack receipt', 'desk', E.card?.classList.contains('on') || q('#statsCard.on') ? q('#statsCard.on') : null, 0, { onStage: true });
    // the winning caps in their row
    for (const c of g.deskCaps) {
      if (!c.group.visible || g.round) continue;
      const s = toScreen(c.group.position), r = Math.abs(toScreen(c.group.position.clone().add(new THREE.Vector3(CAP_R * c.group.scale.x, 0, 0))).x - s.x);
      out.push({ name: 'winning cap', layer: 'desk', group: 'caps', x0: s.x - r, y0: s.y - r * 0.6, x1: s.x + r, y1: s.y + r * 0.6 });
    }
    const S = uiStage();
    if (!g.round && !g.away) out.push({ name: 'the stage', layer: 'stage', x0: S.x0 * W(), y0: S.y0 * H(), x1: S.x1 * W(), y1: S.y1 * H() });
    return out;
  }
  function uiOverlapList(list) {
    const bad = [], hit = (a, b) => a.x0 < b.x1 - 1 && a.x1 > b.x0 + 1 && a.y0 < b.y1 - 1 && a.y1 > b.y0 + 1;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.layer === 'room' || b.layer === 'room') continue;                      // the room is behind everything
      if (a.group && a.group === b.group) continue;                                // a row of buttons, a row of toys, a row of caps
      if (upright && (a.group === 'fan' || b.group === 'fan') && [a, b].some((q) => q.layer === 'stage' || q.name === 'message strip')) continue;   // (upright the open backpack's things reach up over the stage and the strip: the player opened it, and a tap shuts it)
      if ((a.group === 'body' && b.name === 'body card') || (b.group === 'body' && a.name === 'body card')) continue;
      if (a.layer === 'stage' || b.layer === 'stage') { const o = a.layer === 'stage' ? b : a; if (o.onStage) continue; }
      else if (a.layer === 'desk' && b.layer === 'desk' && (a.onStage && b.onStage) && !(a.name === 'six-pack' && b.name === 'pack receipt')) continue;   // (the burst and a parcel lie on the catalogue)
      else if (a.layer === 'desk' && b.layer === 'desk' && (a.name === 'backpack' || b.name === 'backpack') && (a.group === 'fan' || b.group === 'fan')) continue;
      if (hit(a, b)) bad.push([a, b]);
    }
    return bad;
  }
  function drawUiBoxes() {
    const want = T.ui.boxes || _boxesOn;
    _boxesEl ||= hudEl.appendChild(Object.assign(document.createElement('div'), { id: 'uiBoxes' }));
    _boxesEl.classList.toggle('on', !!want);
    if (!want) return;
    const list = uiBoxList(), bad = uiOverlapList(list), red = new Set(bad.flat());
    _overlaps = bad.map(([a, b]) => `${a.name} / ${b.name}`);
    _boxesEl.innerHTML = list.map((b) => `<i class="${b.layer}${red.has(b) ? ' bad' : ''}" style="left:${b.x0.toFixed(1)}px;top:${b.y0.toFixed(1)}px;width:${(b.x1 - b.x0).toFixed(1)}px;height:${(b.y1 - b.y0).toFixed(1)}px">${b.name}</i>`).join('');
  }
  const uiOverlaps = () => [...new Set(uiOverlapList(uiBoxList()).map(([a, b]) => `${a.name} / ${b.name}`))];
  // What shows when (index.html: UI pass 1). The style sheet does the hiding; this says which state it is.
  function updateUiState() {
    applyUi(); tidyCaps(false);
    const cl = hudEl.classList, card = hud.el.card.classList.contains('on') && !hud.el.card.classList.contains('receipt') && !g.away;
    cl.toggle('capUp', (g.state === 'flipping' || g.state === 'inspect') && !g.round);
    // (not for the open backpack: the cash, the points and the rest stay put while you pick from it; only the strip steps out)
    cl.toggle('bookOpen', !!(hud.bookletOpen || catView.isOpen || deck.isOpen || hud.settingsOpen || card));
    cl.toggle('spendsPoints', !!catView.isOpen);
    cl.toggle('awayNow', !!g.away);
    cl.toggle('introNow', !!(g.intro || g.introRising));
    // the one warning that outranks everything in the message strip: you have to go
    hud.say('bladder', (g.lastStage ?? 0) >= 2 && !g.away && !g.intro ? (touch.on ? 'You have to go. Tap RUN!' : 'You have to go. Press R to run for it.') : '', 3);
    if (T.ui.boxes || _boxesOn || _boxesEl?.classList.contains('on')) drawUiBoxes();
  }
  // The cash card's diary: each time it goes out of sight or comes back, the time and what the game was doing. A bug
  // report carries the last of it (Settings > FEEDBACK > REPORT A BUG), to find out why it comes and goes.
  const cashDiary = [];
  {
    let was = null, since = performance.now();
    const why = () => {
      const cl = hudEl.classList, w = hud.el.cashWrap, r = hud.el.cash.getBoundingClientRect(), f = frameEl.getBoundingClientRect();
      const open = [hud.settingsOpen && 'settings', hud.bookletOpen && 'stamp booklet', catView.isOpen && 'catalogue', deck.isOpen && 'tape deck',
        vaultView.isOpen && 'vault', hud.el.card.classList.contains('on') && `card "${hud.el.card.querySelector('.k')?.textContent || ''}"`].filter(Boolean);
      return [!w.classList.contains('shown') && 'not yet earned', ...['inRound', 'bookOpen', 'awayNow', 'introNow', 'capUp', 'reading'].filter((c) => cl.contains(c)),
        ...open, `state ${g.state}`, (r.right < f.left || r.left > f.right || r.bottom < f.top || r.top > f.bottom) && 'off the screen',
        `opacity ${(+getComputedStyle(w).opacity).toFixed(2)}`].filter(Boolean).join(', ');
    };
    setInterval(() => {
      const w = hud.el.cashWrap, seen = w.checkVisibility ? w.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && +getComputedStyle(w).opacity > 0.05 : true;
      if (seen === was) return;
      const now = performance.now(), held = was === null ? '' : ` (after ${((now - since) / 1000).toFixed(1)} s)`;
      was = seen; since = now;
      cashDiary.push(`${new Date().toTimeString().slice(0, 8)} ${seen ? 'BACK' : 'GONE'}${held}: ${why()}`);
      if (cashDiary.length > 14) cashDiary.shift();
    }, 100);
  }
  function updateTeach() {
    let text = '';
    const r = g.round, b = g.bottle, quiet = g.away || g.intro || g.introRising || g.statsOpen || room.editing;
    if (r) {
      // (a thumb that is down is aiming: the note steps out of the way of the room until it lifts)
      if (r.phase === 'play' && r.held && (!r.arm || r.arm === 'cap') && !(touch.on && r.drag && mouse.down) && (!save.taught.round || r.t - (r.lastShotT ?? 0.9) > 5)) text = touch.on ? (upright ? TEACH[{ look: 'roundLook', turn: 'roundTurn', tilt: 'roundTilt' }[aimMode()]] : T.touch.aimPush ? TEACH.roundTouch : TEACH.roundTouchPull) : TEACH.round;
    } else if (quiet) text = '';
    else if (g.choosing) text = g.autoUp > 0 ? '' : TEACH.pick;      // (a new pack with nothing to choose: it only shows itself)
    // the first time a type of bottle is in your hand: one line on what it does (until you open it)
    else if (g.cap && !b.open && b.type?.hint && !save.seenTypes[b.type.id]) text = b.type.hint;
    else if (beat.on && !save.taught.clean) text = TEACH.clean;
    hud.teach(say(text));
  }
  // The six-pack panel stays up while there is something to pick and your hands are free (between bottles),
  // and bounces while the game is waiting for your pick.
  function updatePackPanel(realDt) {
    const busy = g.away || g.round || g.intro || g.introRising || room.editing;
    const up = g.choosing && !busy && !g.statsOpen && !g.swap;
    hud.holdPack(up, up && !(g.autoUp > 0));
    // a new pack with nothing to choose between: it stands on the stage a moment, then its first bottle comes up
    if (up && g.autoUp > 0) { g.autoUp -= realDt; if (g.autoUp <= 0) { const i = autoPick(); if (i != null) { bringUp(i); hintForState(); } } }
    // the bottle in your hand can make your heart pound (heartJump): up fast, down slowly
    const held = g.cap && !g.bottle.open && !busy ? g.bottle.type?.heartJump || 0 : 0;
    g.nerves += (held - g.nerves) * (1 - Math.exp(-realDt * (held > g.nerves ? 8 : 1.5)));
    if (Math.abs(held - g.nerves) < 0.05) g.nerves = held;
  }

  function updateLever(dt) {
    const f = T.feel;
    const b = g.bottle, cap = g.cap;
    if (!cap) return;
    let target = 0;
    if (g.state === 'hooked') {
      // the handle end swings up and outward, so count movement along that diagonal
      const dl = Math.hypot(0.35, 1);
      const drag = Math.max(0, ((mouse.x - g.hookX) * 0.35 / dl + (g.hookY - mouse.y) / dl) / viewH());
      const u = drag / (0.22 * f.leverResistance * (b.type?.rule === 'rusty' ? Math.max(0.3, T.rules.rustyStiff) : 1));   // a rusty cap is stiff
      // how hard you're pulling right now, in lever lengths per second (smoothed over a few frames)
      const du = Math.max(0, u - (g.lastU ?? u)) / Math.max(dt, 1e-4);
      g.lastU = u;
      g.yank = (g.yank || 0) + (du - (g.yank || 0)) * (1 - Math.exp(-dt / 0.04));
      const s = f.stiffening;
      target = (u * (1 + s)) / (1 + s * u);
      const w = f.openerFollow;
      g.pv += (w * w * (target - g.p) - 2 * w * g.pv) * dt;
    } else {
      // let go: spring back, under-damped for a little wobble
      const w = 26, zeta = 1 - 0.9 * f.settleWobble;
      g.pv += (w * w * (0 - g.p) - 2 * zeta * w * g.pv) * dt;
    }
    const prev = g.p;
    g.p += g.pv * dt;
    if (g.state !== 'hooked' && Math.abs(g.p) < 1e-4 && Math.abs(g.pv) < 1e-3) { g.p = 0; g.pv = 0; }

    const tension = clamp(g.p / f.popThreshold, 0, 1);
    cap.setBend(f.capBend * Math.max(g.p, b.stuck || 0) * 0.95, hookAngle(cap));   // (a rusty cap stays bent from the lever before)

    if (g.state === 'hooked') {
      // creak grains as the metal moves, plus occasional strain while holding still
      g.creakAcc += Math.abs(g.p - prev) * 85;
      while (g.creakAcc > 1) { g.creakAcc -= 1 + Math.random() * 0.6; sound.creak(tension, 0.35 + 0.75 * tension); }
      if (Math.random() < tension * tension * dt * 5) sound.creak(tension, 0.3);
      if (!g.warned && tension > 0.86) { g.warned = true; sound.creak(1, 1.3); shake.add(0.12); }
      if (!g.bottle.gasT && tension >= f.gasAt && !(b.leversLeft > 1)) { g.bottle.gasT = performance.now(); sound.sealHiss(); }   // seal breaks: pssst
      // Jittery hands: on each heartbeat the opener skitters along the cap edge (a random walk pulled back
      // toward center), then holds still in the calm. It never skids off by itself.
      const j = jitter() * shakeNow();
      if (j > 0) {
        const sig = 1.3 * j * T.feel.shakeBite * (0.3 + tension);
        let n = 0; for (let i = 0; i < 4; i++) n += Math.random() - 0.5;   // ~gaussian
        g.drift += -1.6 * g.drift * dt + sig * Math.sqrt(dt) * n * 1.73;
        // a sudden jerk of either hand knocks the opener along the edge, with a scrape
        const kick = handShake.jerk * handShake.jerkX - bottleShake.jerk * bottleShake.jerkX;
        if (kick) {
          g.drift += kick * 0.45 * T.feel.shakeBite * (0.5 + tension);
          if (Math.abs(kick) > 0.25) sound.capTap(clamp(Math.abs(kick), 0.2, 0.7) * 0.6);
        }
      } else g.drift *= Math.exp(-dt * 4);
      g.drift = clamp(g.drift, -0.7, 0.7);
      // The only way to slip: a hard yank while your hand is jolting on a beat.
      if (beat.sloppy && g.p > 0.12 && g.yank > T.pop.yankSlip) { slip(); return; }
      if (g.p >= f.popThreshold) { if (b.leversLeft > 1) bendOnly(); else pop(); }
    }
  }

  // A finger takes the opener while it stands up (after a GRANDPA'S): from here it is pushed down, by the finger's travel
  // down the screen over the handle's length, before it can hook (updateOpener)
  function startPushDown() {
    const rim = toScreen(rimWorld()), hp = toScreen(opener.handlePoint(0.75));
    g.pushDown = { y0: mouse.y, a0: g.openerAngle, L: Math.max(40 * pxScale(), Math.hypot(hp.x - rim.x, hp.y - rim.y)) };
    g.perkWasUp = true;
  }
  function updateOpener(dt) {
    const f = T.feel;
    const HOOK_LIFT = -0.28, LEVER_RANGE = 1.0;   // radians: handle slightly down when hooked, lifts as you lever
    const anchor = g.cap ? g.cap.group.getWorldPosition(new THREE.Vector3())
      : g.bottle.group.localToWorld(new THREE.Vector3(0, BOTTLE_TOP, 0));
    const cursor = screenToPlaneAt(mouse.x, mouse.y, anchor);
    // After a GRANDPA'S ORIGINAL (his song is about exactly this) the opener rests with its handle standing up, for the
    // next couple of bottles (g.perky, counted down in pop()). It stands proud and bobs a little. Not in a round.
    // It springs up half a second after the pop, with a twang (it waits while you are levering). With a finger it has to
    // be pushed down to the cap before it can be levered: g.pushDown, see startPushDown. Let go halfway and it springs
    // back up, twanging again.
    const perky = (g.perky || 0) > 0 && !g.round;
    if (g.pushDown && (!touch.on || !canHook() || g.round || g.state === 'hooked')) g.pushDown = null;
    const wantPerk = perky && g.state !== 'hooked';
    if (!wantPerk) g.perkSince = null; else if (g.perkSince == null) g.perkSince = time;
    const perkUp = wantPerk && !g.pushDown && time - g.perkSince >= 0.5;
    if (perkUp && !g.perkWasUp) { sound.doing(); g.openerAv += 7; }
    g.perkWasUp = perkUp || !!g.pushDown;
    const restLift = perkUp ? (T.rules.perkAngle ?? 0.85) + Math.sin(time * 2.3) * 0.05 : -f.openerRestAngle;
    let liftTarget = restLift, follow = null;
    let tiltTarget = 1;
    g.hookable = false;
    let parked = false;
    glint.material.opacity *= 0.8;
    const toCam = camera.position.clone().sub(anchor).normalize();

    if (g.state === 'hooked' && g.cap) {
      const lip = rimWorld();
      const tension = clamp(g.p / f.popThreshold, 0, 1);
      const tr = f.tremor * tension * tension;
      lip.x += (Math.sin(time * 53) + Math.sin(time * 91.7) * 0.6) * 0.03 * tr;
      lip.y += (Math.sin(time * 67.3) + Math.sin(time * 39.1) * 0.6) * 0.03 * tr;
      // the wander along the cap edge (see updateLever), so you can see a slip coming
      const a = hookAngle(), cq = g.cap.group.getWorldQuaternion(new THREE.Quaternion());
      lip.addScaledVector(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).applyQuaternion(cq), g.drift);
      lip.x += handShake.x * 0.25; lip.y += handShake.y * 0.25;   // the handle buzzes in your grip
      opener.root.position.copy(lip);
      g.openerAngle = HOOK_LIFT + g.p * LEVER_RANGE + Math.sin(time * 71) * 0.012 * tr;
      g.openerAv = 0;
      tiltTarget = 0;
    } else {
      let pos = cursor;
      const byHand = !!g.bottle?.hand && !g.round;      // (a bottle opened by hand: the opener is put away, see the hand)
      if (touch.on && canHook() && !g.round && !byHand) {
        // a finger does not hover: the opener waits on the cap's edge, hooked, to be taken by its handle
        parked = true;
        pos = rimWorld(); liftTarget = perkUp ? restLift : HOOK_LIFT; tiltTarget = 0;
        if (g.pushDown) {
          // being pushed down: it follows the finger, and is hooked once it is down on the cap; then lever it as usual
          const P = g.pushDown;
          if (!mouse.down) { g.pushDown = null; g.perkWasUp = false; }
          else {
            follow = clamp(P.a0 - (mouse.y - P.y0) / P.L, HOOK_LIFT, P.a0);
            if (follow <= HOOK_LIFT + 0.03 && g.missCool <= 0 && !g.needRelease && !g.bottle.twist) { follow = HOOK_LIFT; if (tryHook(false)) g.pushDown = null; }
          }
        } else if (perkUp && mouse.down && gripNear() && !g.needRelease) startPushDown();
        else g.hookable = mouse.down && gripNear();
        // a slow glint on the handle shows where to take hold, until the first cap is off
        if (!g.firstOpenDone) { opener.handlePoint(0.78, glint.position).addScaledVector(toCam, 0.7); glint.material.opacity = 0.3 + 0.22 * Math.sin(time * 5); }
      } else if (!touch.on && !mouse.inside && canHook() && !g.round && !byHand && !hudEl.classList.contains('bookOpen') && !bagOpen) {
        // the mouse is away: the opener waits to the right of the bottle, inside the stage
        parked = true;
        const rim = toScreen(rimWorld()), R = T.ui.openerRest;
        pos = screenToPlaneAt(rim.x + R.x * W(), rim.y + R.y * H(), anchor);
        liftTarget = perky ? restLift : -R.angle;                 // (it hangs head up, so its handle stays inside the stage)
      } else if (canHook() && mouse.inside && !g.round && !byHand) {
        const rimW = rimWorld();
        const rim = toScreen(rimW);
        const d = Math.hypot(mouse.x - rim.x, mouse.y - rim.y);
        const tol = hookTol();
        if (d < tol) {
          g.hookable = true;
          const k = smooth(clamp(1 - d / tol, 0, 1)) * 0.85 + 0.15;
          pos = cursor.clone().lerp(rimW, k);
          liftTarget = HOOK_LIFT + (restLift - HOOK_LIFT) * (1 - k);
          tiltTarget = 1 - k;
          glint.position.copy(rimW).addScaledVector(toCam, 0.8);
          glint.material.opacity = 0.35 + 0.25 * Math.sin(time * 9);
        }
      }
      // caffeine shakes in the hand holding the opener
      pos = pos.clone().add(new THREE.Vector3(handShake.ox, handShake.oy, 0).multiplyScalar((parked ? 0.25 : 1) * shakeSeen()));     // (on the cap it only trembles)
      opener.root.position.copy(pos);
      // holding the button on the cap: keep trying to catch it
      if (g.hookable && mouse.down && canHook() && g.missCool <= 0 && !g.needRelease && !g.bottle.twist) tryHook(false);
      // springy lift (the kick on pop rides on this)
      const w = 14, zeta = 0.45;
      g.openerAv += (w * w * (liftTarget - g.openerAngle) - 2 * zeta * w * g.openerAv) * dt;
      g.openerAngle += g.openerAv * dt;
      if (follow != null) { g.openerAngle = follow; g.openerAv = 0; }
    }
    g.tilt += (tiltTarget - g.tilt) * (1 - Math.exp(-dt * 12));
    // resting: turned a little more toward you and rolled; on the cap: settled square to it
    opener.root.quaternion.copy(openerQuat(f.openerYaw + 0.3 * g.tilt, g.openerAngle, f.openerRoll * g.tilt));

    const reading = g.state === 'flipping' || g.state === 'inspect' || g.state === 'putdown';
    // On a phone the cap held up to read fills the screen, and the toys, the jar and the stickers are drawn over the
    // picture: they fade back while you read, so nothing sits on the cap.
    const rfTo = phoneUI() && (g.state === 'flipping' || g.state === 'inspect') && !g.grab ? T.touch.readFade : 1;
    if (readFade !== rfTo) {
      readFade = Math.abs(rfTo - readFade) < 0.01 ? rfTo : readFade + (rfTo - readFade) * 0.2;
      hudEl.style.setProperty('--rf', readFade.toFixed(3));
      hudEl.classList.toggle('reading', readFade < 1);
    }
    // after the pop the opener is put away (once its kick has played) and you get a hand to grab the cap
    const grabbing = g.state === 'flying' || g.state === 'landed' || reading;
    const openerOut = !grabbing || (g.state === 'flying' && time - (g.popAt ?? -9) < 0.3);
    const twisting = g.grip?.mode === 'twist';   // the opener is put down while your hand twists a cap off
    const handBottle = !!g.bottle?.hand && !g.round;   // ...and put away altogether for a bottle opened by hand
    opener.root.visible = (mouse.inside || g.state === 'hooked' || parked) && openerOut && !twisting && !handBottle && !g.intro && !g.introRising && roundK < 0.01 && !room.editing && !bagOpen;   // (put down while you look in the backpack)
    canvas.style.cursor = bagOpen ? 'pointer' : twisting ? 'grabbing' : handBottle && openerOut ? (handOnCap() ? 'grab' : 'default') : openerOut ? 'none' : (g.state === 'flipping' || g.state === 'inspect') ? 'grabbing' : 'grab';
    if (g.state === 'landed' && touch.on && T.touch.capGlow > 0) {
      // with a finger there is no hovering: the cap on the desk beats with a slow light, so it can be found at a glance
      const beat = 0.5 + 0.5 * Math.sin(time * 4.2);
      glint.position.copy(g.flying.cap.group.position).add(new THREE.Vector3(0, 0.6, 0));
      glint.scale.setScalar(T.touch.capGlow * (g.flying.big || 1) * (0.85 + 0.3 * beat));
      glint.material.opacity = 0.42 + 0.38 * beat;
    } else if (g.state === 'landed' && capUnderMouse()) {
      glint.position.copy(g.flying.cap.group.position).add(new THREE.Vector3(0, 0.6, 0));
      glint.scale.setScalar(3.2);
      glint.material.opacity = 0.45 + 0.25 * Math.sin(time * 9);
    } else glint.scale.setScalar(1.6);
  }

  // ---------- tapping the glass ----------
  // Sweep the opener across the bottle (not hooked) and it rings the glass where it crosses.
  const dingState = { inside: false, last: new THREE.Vector3(), has: false, cool: 0, wob: 0, wobV: 0 };
  function updateDing(dt) {
    const d = dingState;
    d.cool -= dt;
    // little sway of the held bottle when it gets knocked
    d.wobV += (-140 * d.wob - 9 * d.wobV) * dt; d.wob += d.wobV * dt;
    if (!g.swap && bottleIsHeld(g.bottle)) g.bottle.group.rotation.z += d.wob;
    const tip = opener.root.position;
    const vel = d.has ? tip.distanceTo(d.last) / Math.max(dt, 1e-4) : 0;
    const moveDir = d.has ? tip.clone().sub(d.last) : new THREE.Vector3();
    d.last.copy(tip); d.has = true;
    // shaky hands near the cap knock it
    if (opener.root.visible && g.state === 'ready' && g.hookable && handShake.jerk > 0.2 && d.cool <= 0) {
      sound.capTap(clamp(handShake.jerk, 0.2, 1));
      d.cool = 0.12;
      if (bottleIsHeld(g.bottle)) d.wobV += (Math.random() < 0.5 ? -1 : 1) * 0.3 * clamp(handShake.jerk, 0, 1);
    }
    const active = opener.root.visible && g.state !== 'hooked' && !g.hookable && dt > 0;
    if (!active) { d.inside = false; return; }
    const b = g.bottle;
    // Does the tip cover the bottle as you see it? Closest pass of the camera ray through the tip
    // to the bottle's axis, compared with the glass radius at that height.
    const o = b.group.worldToLocal(camera.position.clone());
    const dir = b.group.worldToLocal(tip.clone()).sub(o).normalize();
    const dd = dir.x * dir.x + dir.z * dir.z;
    const tt = dd > 1e-6 ? -(o.x * dir.x + o.z * dir.z) / dd : 0;
    const local = o.clone().addScaledVector(dir, tt);
    const capZone = b.open ? BOTTLE_TOP + 0.5 : BOTTLE_TOP - 1.1;   // leave the cap to the hook
    const inBand = tt > 0 && local.y > 0.6 && local.y < capZone;
    const rad = inBand ? radiusAt(bottleOutline(), local.y) + 0.2 : -1;
    const inside = inBand && Math.hypot(local.x, local.z) < rad;
    if (inside && !d.inside && d.cool <= 0 && vel > T.feel.dingSpeed) {
      const strength = clamp((vel - T.feel.dingSpeed) / 150, 0.25, 1);
      sound.ding(clamp(local.y / BOTTLE_TOP, 0, 1), strength, b.fill > 0.5);
      d.cool = 0.09;
      if (bottleIsHeld(b)) d.wobV += -Math.sign(moveDir.x || 1) * 0.5 * strength;
    }
    // already over the glass and the hand jerks: it raps the bottle
    else if (inside && d.inside && handShake.jerk > 0.25 && d.cool <= 0) {
      sound.ding(clamp(local.y / BOTTLE_TOP, 0, 1), clamp(handShake.jerk * 0.7, 0.25, 0.9), b.fill > 0.5);
      d.cool = 0.12;
      if (bottleIsHeld(b)) d.wobV += (Math.random() < 0.5 ? -1 : 1) * 0.3 * clamp(handShake.jerk, 0, 1);
    }
    d.inside = inside;
  }

  function updateFlying(dt) {
    const f = g.flying;
    if (!f || f.phase === 'rest' || f.phase === 'inspect') return;
    const c = f.cap.group;
    f.t += dt;
    if (f.big > 1 && !f.grown) { const k = smooth(Math.min(1, f.t / 0.3)); c.scale.setScalar(f.s0 * (1 + (f.big - 1) * k)); f.grown = k >= 1; }
    if (f.phase === 'air') {
      f.vel.y -= GRAVITY * dt;
      c.position.addScaledVector(f.vel, dt);
      const ang = f.spin.length();
      if (ang > 0) c.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(f.spin.clone().normalize(), ang * dt));
      if (c.position.y <= 0.15 && f.vel.y < 0) {
        const speed = -f.vel.y;
        c.position.y = 0.15;
        if (f.bounces === 0) {
          sound.play('clink', { gain: clamp(speed / 250, 0.5, 1.1) });
          f.vel.y = speed * 0.3; f.vel.x *= 0.45; f.vel.z *= 0.45;
          f.spin.multiplyScalar(0.35);
          f.bounces = 1;
        } else {
          sound.play('clink', { gain: 0.35, rate: 1.1 });
          // settle: wobble down flat, crown up (like a coin finishing its spin)
          f.phase = 'settle';
          f.t = 0;
          f.settleFrom = c.quaternion.clone();
          f.yaw = rand(0, Math.PI * 2);
          f.slide = new THREE.Vector3(f.vel.x, 0, f.vel.z);
          f.rattles = [0.16, 0.29, 0.38, 0.44];
        }
      }
    } else if (f.phase === 'settle') {
      const T_SET = 0.55;
      const k = clamp(f.t / T_SET, 0, 1);
      f.slide.multiplyScalar(Math.exp(-dt * 9));
      c.position.addScaledVector(f.slide, dt);
      c.position.y += (0 - c.position.y) * (1 - Math.exp(-dt * 25));
      const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), f.yaw + f.t * 6);
      const tiltAmt = 0.28 * Math.exp(-f.t * 7);
      const prec = f.t * (18 + f.t * 60);
      const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(prec), 0, Math.sin(prec)), tiltAmt);
      const goal = tilt.multiply(flat);
      c.quaternion.copy(f.settleFrom).slerp(goal, smooth(Math.min(1, k * 2.2)));
      if (f.rattles.length && f.t > f.rattles[0]) { f.rattles.shift(); sound.play('clink', { gain: 0.12 + 0.1 * Math.random(), rate: 1.25 }); }
      if (k >= 1) {
        f.phase = 'rest';
        c.position.y = 0;
        g.state = 'landed';
        hintForState();
      }
    }
  }

  // ---------- cap fling (experiment): flick a loser at something in the room ----------
  const everHit = () => Object.keys(save.targets || {}).filter((k) => room.things.some((t) => t.kind === k && canBeHit(t)) || room.bg.some((t) => t.kind === k)).length;
  // the sounds of a hit: every role the target lists, together. A thing that was already broken just gets a dull knock.
  const loops = {};
  function hitSound(role) {
    if (sound.has(role)) sound.play(role);
    else if (role === 'hard') sound.thud(1);
    else if (['boing', 'thud', 'deflate', 'clatter', 'splat', 'shards'].includes(role)) sound[role]();
    else sound.thud(0);
  }
  function playHit(t, broke) {
    if (t.isThing && !broke) { sound.thud(0.7); sound.play('tink', { gain: 0.35, rate: 1.2 }); return; }
    for (const s of t.sounds || []) hitSound(s);
    const info = t.isThing ? t.info : t;
    if (info.loop && !loops[t.id]) loops[t.id] = { h: sound.loop(info.loop), end: info.loopEnd };
  }
  function stopLoops() {
    for (const [id, l] of Object.entries(loops)) { l.h?.stop(0.2); if (l.end) sound.play(l.end); delete loops[id]; }
  }
  // every point a round pays goes through here (round payout scale)
  const rp = (n) => (n > 0 ? Math.max(1, Math.round(n * T.round.payScale)) : 0);
  const isLoser = (i) => !!(i && (i.ruined || i.lost || !i.entry || !prizes.isWin(i.entry)));
  function canFling() { return !!(T.feel.capFling && isLoser(g.inspect)); }
  function startFling(ax, ay, speed) {
    const i = g.inspect, c = i.cap.group;
    const u = clamp(ax / W(), 0.005, 0.995), v = clamp(ay / H(), 0.005, 0.995);
    const dir = new THREE.Vector3(u * 2 - 1, -(v * 2 - 1), 0.5).unproject(camera).sub(camera.position).normalize();
    const dist = 140 + (1 - v) * 170;          // the higher up the picture, the further back in the room
    g.state = 'flinging';
    i.t = 0;
    i.fling = {
      from: c.position.clone(), to: camera.position.clone().addScaledVector(dir, dist), u, v, x: ax, y: ay,
      dur: 0.38 + dist / 900, spin: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), spinRate: 18 + speed / 200,
    };
    g.stats.flings++;
    backdropDimTarget = 1;
    sound.whoosh(clamp(speed / 3000, 0, 1));
    startDrink(g.bottle);
    hintForState();
  }
  const targetAt = (u, v) => room.targetAt(u, v);
  // where the crosshair is: the cursor, wobbling with your caffeine shakes
  function aimPoint() {
    const k = 45 * T.feel.flingScatter * pxScale();
    return { x: mouse.x + handShake.ox * k, y: mouse.y - handShake.oy * k };
  }
  function updateAim() {
    if (g.state === 'inspect' && canFling() && !g.grab) {
      const p = toScreen(g.inspect.cap.group.position);
      hud.throwTag(true, p.x / W(), p.y / H());
    } else hud.throwTag(false);
    if (g.state === 'inspect') backdropDimTarget = g.grab ? 1 : 0;   // see the room clearly while aiming
    if (!g.grab || g.state !== 'inspect') return null;
    const a = aimPoint(), u = a.x / W(), v = a.y / H();
    const moved = Math.hypot(mouse.x - g.grab.x, mouse.y - g.grab.y) > T.feel.throwMinDrag * pxScale();
    const target = moved ? targetAt(u, v) : null;
    hud.aim(moved ? { u, v, target, pts: target ? rp(target.points) : 0 } : null);
    return target;
  }
  function landFling(f) {
    const t = targetAt(f.u, f.v);
    if (!t) {
      sound.thud(0.3); sound.clatter();   // a bare wall or the floor
      hud.hitFx(f.u, f.v, false);
      return;
    }
    save.targets ??= {};
    const first = !save.targets[t.kind];
    save.targets[t.kind] = (save.targets[t.kind] || 0) + 1;
    const pts = rp((t.points || 0) + (first ? room.firstBonus : 0)), name = t.name, say = t.say || 'HIT!';
    g.points += pts;
    g.stats.flingHits++;
    playHit(t, room.hit(t, time));
    hud.hitFx(f.u, f.v, true);
    hud.pointsTick(pts, [name, ...(first ? ['FIRST HIT!'] : [])]);
    hud.setPoints(g.points, grandPoints(), pts);
    hud.callout({ title: say, sub: `${name} +${pts}`, fine: first ? 'First time! Bonus points.' : '', win: first, hold: 1.8 });
    shake.add(0.08);
    sound.coin();
    writeSave();
    setTimeout(() => refreshProgress(), 400);
  }

  // ---------- the room remembers (js/damage.js) ----------
  // A thing broken in a round is replaced before the next one, each time a step worse (taped, taped again, cardboard),
  // and each step pays less. Scorch marks, dents and cracks stay for good. The bedroom damage meter adds it all up.
  room.small = touch.phone;
  const damage = new Damage(backdrop, room, { small: touch.phone });
  save.room = damage.bind(save.room || {});
  room.onBroke = (t) => damage.broke(t);
  damage.onMeter = (now, was) => {
    hud.setDamage(now);
    if (now >= 50 && was < 50) capWriter.did('room:half', null, 8);
    if (now >= 100 && was < 100) {
      capWriter.did('room:totalled', null, 8);
      if (!g.round) hud.callout({ title: 'BEDROOM: TOTALLED', sub: 'THE DAMAGE METER IS FULL', fine: 'Nothing more happens to it yet. The next room comes later.', win: false, hold: 3.4 });
    }
  };
  hud.setDamage(damage.meter);

  // ---------- the BACKYARD ARSENAL (js/arsenal.js) and the grocery flyer (js/grocery.js) ----------
  // The RAPID CAPPER, the SODA GRENADE and the MINT-O GEYSER: bought in the catalogue, picked in a round from the row
  // along the bottom. What they use up is on the catalogue's BACKYARD ARSENAL page, for points (or, while cash is not
  // parked, in the grocery flyer for cash).
  arsenal = createArsenal({
    sound, fx, room, damage, movers, backdrop, catalogue, stamps, capWriter, radio, hud, shake,
    W: () => W(), H: () => H(), em: () => em(), hudRoot: $('hud'), roundScale: () => roundScale(),
    round: () => g.round, time: () => time, touchOn: () => touch.on, say: (t) => say(t),
    slingshot: () => !!perk('slingshot'), writeSave: () => writeSave(),
    setHint: (text, hold = 6) => hud.say('arms', say(text), 2, hold),
    toVf: (x) => toVf(x), targetAt: (u, v) => targetAt(u, v), rp: (n) => rp(n), playHit: (t, b) => playHit(t, b),
    payMovers: (r, pops, mult, rocket) => payMovers(r, pops, mult, rocket),
    markBroken: (t) => stamps.mark('things', t.id, 'thingsBroken', thingIds()),
    addPoints: (n) => { g.points += n; hud.setPoints(g.points, grandPoints(), n); },
    ammo: (n) => hud.round({ ammo: n }), buzz: (p) => touch.buzz(p),
    dropHeld: (r) => { if (r.held) { scene.remove(r.held.group); r.held.dispose(); r.held = null; } },
    mouseDown: () => mouse.down, mouseIn: () => mouse.inside || touch.on,
    pulledEnough: (r) => !r.drag || Math.hypot(mouse.x - r.drag.x, mouse.y - r.drag.y) >= T.touch.minPull * H(),
    handBase: (r) => ({ x: W() * handX(false) + (r.ride?.x || 0), y: H() * 0.9 + (r.ride?.y || 0) }),
    // a MINT-O GEYSER takes a full bottle out of the six-pack you are on (not the one in your hand)
    fullBottles: () => (g.pack ? fullSlots().length : 0),
    nextBottleTint: () => { const i = g.pack ? fullSlots()[0] : null; return i != null ? g.pack.slots[i].type.tint : '#5a2a14'; },
    takeBottle: () => {
      const i = g.pack ? fullSlots()[fullSlots().length - 1] : null;
      if (i == null) return null;
      const slot = g.pack.slots[i];
      slot.state = 'empty'; g.pack.opened++;
      if (g.pack.next === i) g.pack.next = null;
      showPack(); writeSave();
      return slot;
    },
    // where what the weapons use up is sold, and can you pay for one more of it (bands, tape, mint)?
    shopWhere: () => (cashOn() ? 'the grocery flyer, on the desk' : 'the catalogue, BACKYARD ARSENAL'),
    canAfford: (sup) => {
      if (cashOn()) return g.cash >= Math.round({ bands: T.arms.priceBands, tape: T.arms.priceTape, mint: T.arms.priceMint }[sup] || 0);
      const it = catalogue.everyItem().find((x) => x.effect?.type === 'supply' && x.effect.kind === sup);
      return !it || g.points >= it.price;
    },
    // the TV shorted out: its static stops with the switch-off sound
    tvOff: (t) => { const l = loops[t.id]; if (l) { l.h?.stop(0.1); delete loops[t.id]; } sound.play('tv_off'); },
  });
  save.arms = arsenal.bind(save);      // (it takes the whole save and keeps save.arms: handing it save.arms lost the supplies on every reload)
  const grocery = new Grocery($('hud'), {
    cash: () => g.cash, have: () => ({ bands: save.arms.bands, tape: save.arms.tape, mint: save.arms.mint }),
    owns: (k) => arsenal.owned(k),
    pay: (cents, id) => { g.cash -= cents; hud.reveal('cash'); hud.setCash(g.cash, -cents); arsenal.give(id, 1); capWriter.did(`buy:${id}`); writeSave(); },
    sound: (k) => (k === 'buy' ? sound.coin(true) : k === 'no' ? sound.beep(false, 0.5) : sound.flip()),
    onClose: () => { if (g.paused === 'grocery') g.paused = false; if (catView.isOpen) catView.refresh(); },
    onDesk: () => { if (!openGrocery()) sound.tap(0.3); },
  });
  // it opens over the catalogue (its tab) or by itself from the backpack; the game waits while it is open
  function openGrocery(focus = '') {
    // cash parked: what the flyer sold is on the catalogue's BACKYARD ARSENAL page, for points
    if (!cashOn()) return catView.isOpen ? false : openCatalogue({ bands: 'rubber-bands', tape: 'duct-tape', mint: 'mint-o-roll' }[focus] || 'rubber-bands');
    if (grocery.isOpen) return true;
    if (!catView.isOpen && (catBusy() || mouse.down)) return false;
    sound.unlock();
    if (!g.paused) g.paused = 'grocery';
    setBag(false);
    grocery.open(focus);
    return true;
  }
  addEventListener('keydown', (e) => {
    if ((e.key === 'g' || e.key === 'G') && cashOn() && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target?.closest?.('.lil-gui, input, textarea') && !grocery.isOpen && !catView.isOpen) openGrocery();
  });
  // KEEP IT: a shaken bottle, once you own the grenade kit, goes in the backpack instead of being opened
  const keepBtn = document.createElement('button');
  keepBtn.id = 'keepIt';
  keepBtn.innerHTML = 'KEEP IT<small>for a SODA GRENADE</small>';
  $('hud').appendChild(keepBtn);
  for (const ev of ['pointerdown', 'pointerup']) keepBtn.addEventListener(ev, (e) => e.stopPropagation());
  keepBtn.addEventListener('click', (e) => { e.stopPropagation(); keepBtn.blur(); keepBottle(); });
  const canKeepNow = () => arsenal.canKeep() && g.state === 'ready' && !g.swap && !g.round && !g.away && !g.paused && !g.intro && !g.introRising
    && g.bottle && !g.bottle.open && g.bottle.shaken > 0 && g.bottle.slot?.state === 'held' && !g.drinking;
  function keepBottle() {
    if (!canKeepNow()) return;
    const b = g.bottle, sl = b.slot, n = arsenal.keep(b.type, b.shaken);
    sl.state = 'empty'; g.pack.opened++;
    hud.shaken(0); keepBtn.classList.remove('on');
    sound.zip(true); sound.play('clink', { gain: 0.4, rate: 0.9 });
    const c = capScreen();
    hud.roundPop(clamp(c.u, 0.15, 0.85), clamp(c.v, 0.2, 0.8), 'KEPT!', say(`in your backpack (${n} of ${Math.round(T.arms.keepMax)})`), true, 'verdict');
    g.state = 'waiting';
    scene.remove(b.group); b.dispose();
    emptyHand(); startSwap();
    writeSave();
  }
  function updateKeep() {
    const on = canKeepNow();
    keepBtn.classList.toggle('on', on);
    if (!on) return;
    const c = capScreen();
    keepBtn.style.left = `${clamp(c.u + (upright ? 0.24 : 0.13), 0.1, 0.9) * 100}%`;
    keepBtn.style.top = `${clamp(c.v + (upright ? 0.1 : 0.2), 0.1, 0.85) * 100}%`;
  }
  // Mom has replaced what you broke: her note goes up on the wall (the first time: FIXED IT. AGAIN.), and the cap
  // writer hears about the first taped thing and the first cardboard one
  function momFixed(fixed) {
    const notes = room.momNotes || [], kinds = new Set(fixed.map((f) => f.t.kind)), card = fixed.some((f) => f.step === 3);
    let text = room.momFirst || 'FIXED IT. AGAIN.';
    if (save.room.notes > 0 && notes.length) {
      for (let i = 0; i < notes.length; i++) {
        const n = notes[(save.room.notes - 1 + i) % notes.length], o = typeof n === 'string' ? { text: n } : n;
        if ((!o.if || kinds.has(o.if)) && (!o.cardboard || card)) { text = o.text; save.room.notes += i; break; }
      }
    }
    save.room.notes++;
    setTimeout(() => { if (g.round) hud.momNote(`${text}\n- MOM`, T.damage.noteHold); }, 700);
    if (fixed.some((f) => f.step === 1)) capWriter.did('room:taped', null, 8);
    const card1 = fixed.find((f) => f.step === 3 && f.was < 3);
    if (card1) { save.room.cardThing ||= card1.t.label; capWriter.did('room:cardboard', null, 8); }      // ({thing} on a cap: the first thing that came back as cardboard)
    writeSave();
  }

  // ---------- the cap jar and shooting rounds ----------
  // Losing caps go in the cap jar. A full jar starts a shooting round after the bottle you're on:
  // the view pushes in on the room (sharp, no blur), the bottle goes away and you get the jar's caps
  // to throw. Hold the button to steady your hand (too long and your arm tires), let go to throw.
  // Hits in a row build a combo; things you hit react; sometimes a fly turns up.
  save.jar ??= 0; save.rounds ??= 0; save.roundBest ??= 0;
  // the jet poster used to be a background target called "jetposter"
  if (save.targets?.jetposter) { save.targets.poster = (save.targets.poster || 0) + save.targets.jetposter; delete save.targets.jetposter; }
  // (jarTops: the brand of each cap in it, so the caps in the jar wear their own tops)
  save.jarTops = Array.isArray(save.jarTops) ? save.jarTops.slice(0, save.jar) : [];
  const jarTops = () => save.jarTops.map((id) => { const c = id && kits.get(id)?.cap; return c?.src || ''; });
  // (and a small picture of each as the real 3D cap, lying its own way: js/capsprite.js)
  const jarPics = () => save.jarTops.map((id, i) => capSprite(renderer, scene.environment, sheet, (id && kits.get(id)?.cap) || null, id || '-', i));
  let jarShowUntil = -1;      // a phone's jar comes out until then with a bottle up in your hand (the pet just took a cap out of it), unless a finger is at work
  // With shootMin caps in it (3) a paper target saying SHOOT! comes out on the jar, and the round starts when you tap it.
  // Wait, and the jar keeps taking losers up to jarMax (10; a bigger jar is a catalogue upgrade later), each one more
  // throw. After nudgeAfter bottles of waiting the target swings and the message strip nags. (save.jarWait: bottles
  // opened since it was ready.)
  // (function declarations, so the hint line, further up, can ask before this part has run)
  function shootMin() { return Math.max(1, Math.round(T.round.shootMin ?? 3)); }
  function jarMax() { return Math.max(shootMin(), Math.round(T.round.jarMax ?? 10)); }
  function jarRoom() { return (save.jar || 0) < jarMax(); }
  function roundReady() { return T.round.enabled && (save.jar || 0) >= shootMin() && !g.round && !g.roundQueued; }
  function jarNudge() { return roundReady() && (save.jarWait || 0) >= Math.max(0, T.round.nudgeAfter ?? 4); }
  save.jarWait ??= 0;
  const showJar = (added = false) => hud.setJar(save.jar, shootMin(), added, jarTops(), jarPics(), jarMax());
  showJar();
  let roundK = 0, deskHidden = false;
  // A round on a phone held upright shows a window on the round's view, which is as wide as a sideways screen would
  // show it. The moving targets and the fly live in that whole view (vf: its own pixels; vf.px is where the screen's
  // left edge is in it), so they stay put in the room while you look round. Sideways the window is the whole view.
  const look = { p: 0, v: 0, drag: null, tilt0: null, tilt: null };
  const vf = { on: false, px: 0 };
  const roundCenterX = () => { const hz = 0.5 / Math.max(1, T.round.zoom); return clamp(T.round.centerX, hz, 1 - hz); };
  const vfW = () => (upright ? H() * backdrop.aspect : W());         // the round's whole view, in pixels across
  const toVf = (x) => x + vf.px, fromVf = (x) => x - vf.px;
  // How you look round in a round upright (Settings, or the tuning panel): 'turn' the view turns toward your aim (the
  // default), 'look' drag the top of the screen, 'tilt' tilt the phone. Tilt asks for the motion sensors (an iPhone asks you first).
  const aimMode = () => (AIMS.includes(prefs.aim) ? prefs.aim : AIMS.includes(T.upright.aim) ? T.upright.aim : 'turn');
  let tiltAsked = false;
  function setAim(v) {
    if (!AIMS.includes(v)) return;
    prefs.aim = v; T.upright.aim = v; keepPrefs();
    if (v === 'tilt') listenTilt();
  }
  function listenTilt() {
    if (tiltAsked) return;
    const go = () => { tiltAsked = true; addEventListener('deviceorientation', (e) => { if (e.gamma != null) look.tilt = e.gamma; }); };
    const D = globalThis.DeviceOrientationEvent;
    if (typeof D?.requestPermission === 'function') D.requestPermission().then((s) => { if (s === 'granted') go(); else hud.callout({ title: 'NO TILT', sub: 'THE PHONE SAID NO', fine: '', win: false, hold: 2.4 }); }).catch(() => {});
    else go();
  }
  const aimHi = { rect: null, amt: 0 };
  // a losing cap drops through the slot in the lid: it lands on the pile with a clink, and a full jar shakes
  function addToJar(brand = '') {
    const size = shootMin(), max = jarMax(), was = save.jar;
    if (save.jar < max) save.jarTops[save.jar] = brand || '';
    save.jar = Math.min(max, save.jar + 1);
    save.jarTops.length = save.jar;
    showJar(true);
    const full = save.jar >= size;
    setTimeout(() => { sound.play('clink', { gain: 0.6, rate: 1.3 + Math.random() * 0.15 }); }, 290);
    setTimeout(() => sound.play('clink', { gain: 0.25, rate: 1.65 }), 400);
    if (full && (was < size || save.jar >= max)) for (let k = 0; k < 7; k++) setTimeout(() => sound.play('clink', { gain: 0.22 + Math.random() * 0.25, rate: 1.1 + Math.random() * 0.7 }), 520 + k * 110 + Math.random() * 60);
    if (full && was < size && !g.roundQueued) {
      save.jarWait = 0;
      setTimeout(() => hud.callout({ title: 'READY TO SHOOT!', sub: 'TAP SHOOT! ON THE JAR', fine: `${size} caps is ${size} throws. Or keep filling it: up to ${max}, one more throw each.`, win: true, hold: 2.8 }), 250);
    } else if (save.jar >= max && was < max && !g.roundQueued) {
      setTimeout(() => hud.callout({ title: 'JAR PACKED!', sub: 'TAP SHOOT! ON THE JAR', fine: 'Not one more cap fits. Losers go on the desk until you shoot.', win: true, hold: 3.2 }), 250);
    }
    writeSave();
  }
  // The SHOOT! target on the jar: the round starts now. With a bottle in your hand (shaken or not), while you drink or
  // while the next bottle comes up, at once: the bottle steps aside and waits. A cap you are reading is put away first
  // (half a second; a loser goes in the jar, one more throw). Only two things are waited out: a cap that has just come
  // off and is still to be flipped and read (the round starts when you put it down), and the six-pack waiting for your
  // pick (or its receipt).
  function roundCanStart() {
    if (g.round || room.editing || !T.round.enabled || g.away || g.runQueued || g.statsOpen || g.choosing || g.intro || g.introRising || g.paused) return false;
    return (g.state === 'ready' && g.p < 0.001) || g.state === 'waiting';
  }
  function goShoot() {
    if (!roundReady()) return;
    if (upright && aimMode() === 'tilt') listenTilt();      // (an iPhone asks for the motion sensors on a tap)
    g.roundQueued = true; save.jarWait = 0; writeSave();
    sound.play('clink', { gain: 0.5, rate: 0.9 }); shake.add(0.08);
    if (g.state === 'inspect') g.shootPut = true;
    else if (!roundCanStart()) hud.callout({ title: 'SHOOT!', sub: 'SHOOTING ROUND NEXT', fine: g.choosing ? 'Pick your next bottle first.' : g.statsOpen ? 'Once this card is away.' : ['flying', 'landed', 'flipping'].includes(g.state) ? 'As soon as you have read this cap.' : 'In a moment.', win: true, hold: 2.4 });
    hintForState();
  }
  hud.el.jarTarget.addEventListener('pointerdown', (e) => e.stopPropagation());
  hud.el.jarTarget.addEventListener('click', (e) => { e.stopPropagation(); sound.unlock(); goShoot(); });
  // the caps you throw in a round: random losers
  function roundCap() {
    const L = prizes.table.entries.filter((e) => e.lines && !e.letter && !prizes.isWin(e));
    const e = L[Math.floor(Math.random() * L.length)] || { lines: ['PLEASE', 'DRINK', 'AGAIN'], size: 'big' };
    const lines = e.lines.map((l) => fillPlaceholders(l, { count: g.count }));
    const cap = new Cap(sheet, { lines, size: e.size, smudged: e.smudged, contrast: T.feel.printContrast }, T.feel.printFlaw);
    scene.add(cap.group);
    return cap;
  }
  // the bottle, desk caps and shadows step aside while the room is the target
  function setDeskVisible(v) {
    deskHidden = !v;
    g.bottle.group.visible = v && !g.intro && !g.introRising;
    if (g.drinking) g.drinking.group.visible = v;
    for (const c of g.deskCaps) c.group.visible = v;
    desk.visible = v; glint.visible = v;
  }
  function startRound() {
    const ammo = save.jar;
    g.roundQueued = false; g.shootPut = false; save.jarWait = 0;
    if (ammo <= 0) return;
    save.jar = 0; save.jarTops = []; writeSave();
    showJar();
    const fixed = T.round.repair ? damage.replace() : [];     // what broke last time is back, a step worse
    room.live = true;
    radio.setRound(true);
    g.round = {
      n: save.rounds + 1, phase: 'in', t: 0, ammo, shots: 0, hits: 0, combo: 0, bestCombo: 0, points: 0, hitIds: new Set(),
      held: null, reloadAt: 0, flights: [], pressing: false, holdT: 0, steady: 0, seed: Math.random() * 100,
      fly: null, flyAt: rand(1.5, 5), flySeen: false, flyHit: false, ending: false,
      air: [], pull: 0, snap: null, rocketArmed: false, rocketKind: 0, fuse: null,     // rockets in the air, the slingshot's bands, a lit rocket
    };
    arsenal.roundStart(g.round);
    look.p = 0; look.drag = null; look.tilt0 = null;
    movers.start({ n: g.round.n, act: capWriter.act, lite: phoneUI() });
    if (g.moverSpawns) { g.round.moverSpawns = g.moverSpawns; g.moverSpawns = null; }
    mouse.down = false;
    hud.hideCallout();
    hud.aim(null);
    setTimeout(() => hud.callout({ title: 'SHOOTING ROUND!', sub: `${ammo} CAPS`, fine: !touch.on ? 'Hold to steady your hand. Let go to throw.' : T.touch.aimPush ? 'Slide toward your target. Hold to steady. Let go to throw.' : 'Drag back to aim. Hold to steady. Let go to throw.', win: true, hold: 2 }), 100);
    sound.whoosh(1); sound.pack(); shake.add(0.2);
    hud.round({ on: true, points: 0, ammo, combo: 0 });
    if (fixed.length) momFixed(fixed);
    hintForState();
  }
  const em = () => uiBase;                   // one "em" of the HUD, in pixels (before hudK)
  // The slingshot in your hand (once you own it). Its pouch sits between the fork's tips; holding the button pulls it
  // back toward you (pull 0-1), and letting go whips it forward past the tips before it settles (pull below 0).
  // Where the throwing hand is, across the screen. With a mouse: bottom right. With a finger it stands further in,
  // clear of where a thumb comes down, and (on a phone) everything in it is drawn a little bigger.
  const handX = (sling) => (touch.on ? T.touch.handX : sling ? 0.79 : 0.82);
  const roundScale = () => (phoneUI() ? T.touch.roundSize : 1);
  function slingPose(r, aim) {
    const s = em() * 1.6 * roundScale(), x = W() * handX(true) + (r.ride?.x || 0), y = H() * 0.9 + (r.ride?.y || 0);
    const ax = (aim?.x ?? mouse.x) - x, ay = (aim?.y ?? mouse.y) - (y - 5.4 * s), d = Math.hypot(ax, ay) || 1;
    const lean = clamp(Math.atan2(ax, -ay) * 0.3, -0.3, 0.3);
    const rx = x + Math.sin(lean) * 5.4 * s, ry = y - Math.cos(lean) * 5.4 * s, back = r.pull * 5.6 * s;
    // back is toward you: mostly down the screen, and a little away from where you aim
    const bx = -ax / d * 0.4, by = 1 - ay / d * 0.4, bd = Math.hypot(bx, by) || 1;
    return { s, x, y, lean, px: rx + bx / bd * back, py: ry + by / bd * back, pull: Math.max(0, r.pull) };
  }
  // where the thing you are about to throw is, on the screen
  function handPoint(r, aim) {
    if (perk('slingshot')) { const p = slingPose(r, aim); return { x: p.px, y: p.py, sling: p }; }
    return { x: W() * handX(false) + (r.ride?.x || 0), y: H() * 0.9 + (r.ride?.y || 0), sling: null };
  }
  // A thumb aiming: what you are about to throw rides with it, just above the thumb where you can see it (the cap in
  // your fingers, or the slingshot with its pouch there and its handle under the thumb), instead of staying at the
  // bottom of the screen. r.ride is how far it is from its resting place; it goes home when the thumb lifts.
  function updateRide(r, dt) {
    let tx = 0, ty = 0;
    const P = T.touch;
    if (touch.on && P.capRide && r.drag && mouse.down && r.held) {
      // (the slingshot: its pouch is that far above its foot, less what a full draw brings it back down toward you,
      // so the pouch starts out ahead and is drawn back to just above the thumb)
      const sl = !!perk('slingshot'), up = sl ? (5.4 - 0.85 * 5.6) * em() * 1.6 * roundScale() : 0;
      tx = clamp(mouse.x, W() * 0.04, W() * 0.96) - W() * handX(sl);
      ty = Math.max(H() * 0.07, mouse.y - P.capLift * H()) + up - H() * 0.9;
    }
    const ride = (r.ride ||= { x: 0, y: 0 }), k = 1 - Math.exp(-dt * (tx || ty ? 26 : 12));
    ride.x += (tx - ride.x) * k; ride.y += (ty - ride.y) * k;
  }
  function heldPose(drop = 0, at = null) {
    const goal = inspectPose(false);
    return { pos: screenToPlaneAt(at ? at.x : W() * handX(false), at ? at.y : H() * (0.9 + drop), goal.pos), q: goal.q };
  }
  // The power zone: how long to hold the button. From z0 seconds your aim is at its steadiest and the shot leaves at
  // full power; past z1 your arm tires and the aim falls apart. The slingshot draws quicker and holds far longer.
  // (bare0, bare1: the zone without it; span: the seconds the gauge shows from bottom to top, the same either way)
  function holdZone() {
    const R = T.round, P = T.prizes, s = !!perk('slingshot');
    return { z0: Math.max(0.05, R.steadyTime * (s ? P.slingDraw : 1)), z1: R.tireAfter * (s ? P.slingHold : 1), bare0: Math.max(0.05, R.steadyTime), bare1: R.tireAfter,
      span: Math.max(4.5, R.tireAfter * Math.max(1, P.slingHold) * 1.2), sling: s };
  }
  // where the crosshair is: your aim, plus drift, plus your shakes; holding the button calms it, too long and it gets worse
  function roundAim() {
    const r = g.round, R = T.round, Z = holdZone();
    const tired = clamp((r.holdT - Z.z1) / 1.5, 0, 1);
    r.steady = smooth(clamp(r.holdT / Z.z0, 0, 1)) * (1 - tired);
    r.tired = tired > 0.05;
    const wob = (1 - R.steadyMax * r.steady) * (1 + 1.5 * tired) * (perk('slingshot') ? T.prizes.slingSway : 1);
    const s = R.sway * 14 * pxScale();
    const sx = s * (Math.sin(time * 1.1 + r.seed) * 0.6 + Math.sin(time * 2.7) * 0.4) + tired * 9 * pxScale() * Math.sin(time * 23);
    const sy = s * (Math.sin(time * 1.6 + 2) * 0.5 + Math.sin(time * 3.3 + r.seed) * 0.35) + tired * 7 * pxScale() * Math.sin(time * 19);
    const k = 45 * T.feel.flingScatter * pxScale();
    const b = aimBase();
    return { x: b.x + (handShake.ox * k + sx) * wob, y: b.y + (-handShake.oy * k + sy) * wob };
  }
  // Where you are aiming, before your shakes are added. A mouse: where it is. A thumb: it comes down anywhere (on the
  // cap is the natural place) and slides toward the target; the crosshair starts from its resting place low in the
  // room and runs the same way, further than the thumb does (T.touch.aimGain), so it is always out ahead of the thumb
  // and a short stroke from the bottom edge reaches the top of the room. Nothing has to be dragged off the screen.
  // (T.touch.aimPush off: the old way, pull back like a slingshot and the crosshair goes the other way.)
  // The resting place: the middle, a little above the hand; never under the thumb (it starts at least aimLead above it).
  function aimRest(d = null) {
    const P = T.touch, y = H() * P.aimRestY;
    return { x: W() * 0.5, y: d && P.aimPush ? Math.max(H() * 0.08, Math.min(y, d.y - P.aimLead * H())) : y };
  }
  function aimFrom(d, x, y) {
    const P = T.touch, rest = aimRest(d), k = P.aimPush ? P.aimGain : -P.aimGain;
    return { x: clamp(rest.x + (x - d.x) * k, W() * 0.02, W() * 0.98), y: clamp(rest.y + (y - d.y) * k, H() * 0.03, H() * 0.97) };
  }
  function aimBase() {
    const r = g.round;
    if (!touch.on || !r) return { x: mouse.x, y: mouse.y };
    if (r.drag && mouse.down) { r.aimAt = aimFrom(r.drag, mouse.x, mouse.y); r.aimIdle = 0; }
    return r.aimAt || aimRest();
  }
  function throwRoundCap() {
    const r = g.round, cap = r.held, Z = holdZone(), full = r.holdT >= Z.z0 && r.holdT <= Z.z1;   // let go in the power zone: full power
    const a = roundAim(), hand = handPoint(r, a);
    const su = clamp(a.x / W(), 0.005, 0.995), sv = clamp(a.y / H(), 0.005, 0.995);
    const pv = backdrop.toPlate(su, sv).v;
    const dir = new THREE.Vector3(su * 2 - 1, -(sv * 2 - 1), 0.5).unproject(camera).sub(camera.position).normalize();
    const dist = 140 + (1 - clamp(pv, 0, 1)) * 170;   // the higher up the picture, the further back in the room
    r.held = null; r.ammo--; r.shots++;
    r.holdT = 0; r.pressing = false;
    cap.group.visible = true;
    if (hand.sling) { r.snap = { t: 0, from: r.pull }; sound.twang(0.5 + 0.5 * clamp(r.pull, 0, 1)); }
    if (r.rocketArmed) {
      // a lit rocket goes instead of the cap
      const kind = r.rocketKind || 0;
      r.rocketArmed = false; stopFuse(r);
      if (usePerk('rocket')) {
        scene.remove(cap.group); cap.dispose();
        launchRocket(r, kind, hand, su * W(), sv * H());
        r.reloadAt = r.t + T.round.reload + 0.4; r.lastShotT = r.t;
        g.stats.flings++;
        hud.round({ ammo: r.ammo });
        hintForState();
        return;
      }
    }
    const dur = (0.3 + dist / 1000) * (perk('slingshot') ? T.prizes.slingSpeed : 1) * (full ? 0.8 : 1);
    r.flights.push({
      cap, from: cap.group.position.clone(), to: camera.position.clone().addScaledVector(dir, dist), su, sv, x: a.x, y: a.y, t: 0, landed: false,
      plate: backdrop.toPlate(su, sv), fx: toVf(su * W()),      // (where it was aimed in the room and in the round's whole view: the view may move while it flies)
      dur, spin: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), spinRate: 22, scale: cap.group.scale.x,
      hard: full,      // let go in the power zone: it cracks what it lands on (js/damage.js)
    });
    // the smug balloon sees it coming, the first time
    for (const b of movers.incoming(toVf(su * W()) / H(), sv, dur)) setTimeout(() => { if (g.round === r && !b.dead) hud.roundPop(clamp(fromVf(b.x * H()) / W(), 0.05, 0.95), clamp(b.y - b.r, 0.1, 0.9), 'TOO SLOW', '', false, 'mini'); }, dur * 1000 + 60);
    r.reloadAt = r.t + T.round.reload;
    r.lastShotT = r.t;
    g.stats.flings++;
    if (!hand.sling) sound.play('flick', { rate: rand(0.95, 1.15) });
    sound.whoosh(0.9, 0.3 + dist / 1000);
    hud.round({ ammo: r.ammo });
    hintForState();
  }
  function landRoundCap(f) {
    const r = g.round, R = T.round;
    const p = f.plate || backdrop.toPlate(f.su, f.sv);
    if (hoopAt(p.u, p.v)) { landHoop(f); return; }
    // whatever is floating in front of the room first
    const pops = movers.hit((f.fx ?? f.su * W()) / H(), f.sv);
    if (pops.length) {
      r.hits++; r.combo++; r.bestCombo = Math.max(r.bestCombo, r.combo);
      g.stats.flingHits++;
      const mult = 1 + R.comboStep * Math.min(r.combo - 1, R.comboMax);
      const pts = payMovers(r, pops, mult, false), sad = pops.some((q) => q.trait === 'sad');
      const say = pops.length > 1 ? `${pops.length} WITH ONE CAP!${sad ? '  YOU MONSTER' : ''}` : pops[0].say;
      r.points += pts; g.points += pts;
      if (!save.taught.round) save.taught.round = true;
      hud.hitFx(f.su, f.sv, true);
      hud.roundPop(f.su, f.sv, pops.length === 1 && pops[0].title ? pops[0].title : `+${pts}`, [...(r.combo >= 2 ? [`×${+mult.toFixed(2)}`] : []), say].join('  '));
      hud.round({ points: r.points, combo: r.combo });
      hud.setPoints(g.points, grandPoints(), pts);
      sound.coin(r.combo >= 3 || pops.length > 1);
      shake.add(0.06 + 0.03 * pops.length);
      writeSave();
      return;
    }
    // then the fly: is it near where the cap got to?
    const fly = r.fly;
    let t = null, isFly = false;
    if (fly && !fly.dead && Math.hypot(fly.x - (f.fx ?? f.su * W()), fly.y - f.sv * H()) < 0.05 * H()) isFly = true;
    else t = targetAt(p.u, p.v);
    if (!t && !isFly) {
      r.combo = 0;
      damage.landed(p.u, p.v, f.hard);      // a dent in the wall, the floor or the desk (and a crack, thrown hard)
      sound.thud(0.3); sound.clatter();
      hud.hitFx(f.su, f.sv, false);
      hud.roundPop(f.su, f.sv, 'MISS', '', false);
      hud.round({ combo: 0 });
      return;
    }
    r.hits++; r.combo++; r.bestCombo = Math.max(r.bestCombo, r.combo);
    g.stats.flingHits++;
    const mult = 1 + R.comboStep * Math.min(r.combo - 1, R.comboMax);
    let pts, say, extra = [];
    if (isFly) {
      fly.dead = true; fly.deadAt = r.t; r.flyHit = true;
      fly.buzz?.stop(); fly.buzz = null;
      stamps.emit('hit', { thing: 'fly', broke: false });
      pts = rp(R.flyPoints * mult);
      say = 'SPLAT!';
      sound.splat(); sound.win();
      shake.add(0.2);
    } else {
      save.targets ??= {};
      const firstEver = !save.targets[t.kind];
      save.targets[t.kind] = (save.targets[t.kind] || 0) + 1;
      const fresh = !r.hitIds.has(t.id);
      r.hitIds.add(t.id);
      pts = Math.round(rp((t.points || 0) * mult + (fresh ? R.newTargetBonus : 0) + (firstEver ? room.firstBonus : 0)) * (perk('slingshot') ? T.prizes.slingPoints : 1) * arsenal.foamMult(r, t));
      if (arsenal.foamMult(r, t) > 1) extra.push('FOAMED ×' + +arsenal.foamMult(r, t).toFixed(1));
      if (!save.taught.round) save.taught.round = true;   // a first hit: the hint has done its job
      if (firstEver) extra.push('FIRST HIT EVER!');
      say = t.say || 'HIT!';
      const broke = room.hit(t, time);   // after the points: a broken thing is worth less from now on
      playHit(t, broke);
      if (!t.isThing) damage.landed(p.u, p.v, f.hard, !!t.soft);     // the fridge, the dresser, the wall round the posters take a dent too
      if (t.kind === 'boombox') radio.knock(broke);   // it skips to the next item; destroyed, it stays warbly until the next bathroom trip
      if (broke) { r.broke = (r.broke || 0) + 1; stamps.mark('things', t.id, 'thingsBroken', thingIds()); }
      stamps.emit('hit', { thing: t.kind, broke });
      shake.add(broke ? 0.12 : 0.05);
    }
    if (r.combo >= 2) extra.unshift(`×${+mult.toFixed(2)}`);
    r.points += pts; g.points += pts;
    hud.hitFx(f.su, f.sv, true);
    hud.roundPop(f.su, f.sv, `+${pts}`, [say, ...extra].join('  '));
    hud.round({ points: r.points, combo: r.combo });
    hud.setPoints(g.points, grandPoints(), pts);
    sound.coin(r.combo >= 3);
    writeSave();
  }
  // What a cap or a rocket got of the moving targets: the points for the lot (the round's score is the caller's to
  // raise), and the stamps and the cap writer hear about each. mult: the combo (and a rocket's chain) on what each is worth.
  function payMovers(r, pops, mult, rocket) {
    const M = T.movers, sl = perk('slingshot') ? T.prizes.slingPoints : 1;
    const room4 = Math.max(0, rp(M.roundMax) - (r.moverPaid || 0));      // what the moving targets may still pay this round
    let total = 0;
    pops.forEach((q, i) => {
      const pts = clamp(Math.round(rp(q.points * mult + (i && !rocket ? M.multiBonus : 0)) * sl), 1, Math.max(1, room4 - total));
      total += pts;
      stamps.emit('hit', { thing: q.kind, trait: q.trait, rank: q.rank || '', broke: false });
      if (q.kind === 'balloon') {
        r.balloons = (r.balloons || 0) + 1; if (q.trait === 'sad') capWriter.did('pop:sad', null, 4);
        capWriter.did('pop:deadpan');                                  // (a balloon with the printed face: its first ever is news)
        if (r.balloons === 5) capWriter.did('balloons5', null, 4);     // five in one round
      }
      else if (q.kind === 'plane') r.planes = (r.planes || 0) + 1;
      else {
        r.soldiers = (r.soldiers || 0) + 1;
        // one of each rank in the same visit is a stamp; a captain is something the cap writer has a word about
        ranksHit.add(q.rank); stamps.set('ranksVisit', ranksHit.size);
        if (q.rank === 'captain') capWriter.did('hit:captain', null, 4);
        q.title = `${q.name} +${pts}`;                 // the popup names the rank: CAPTAIN +200
      }
      // a rocket's chain says what each one paid as it goes; one cap through a bunch says each one's word
      if (rocket || pops.length > 1) {
        const u = clamp(fromVf(q.x * H()) / W(), 0.05, 0.95), v = clamp(q.y - 0.05, 0.14, 0.95);
        setTimeout(() => { if (g.round === r) hud.roundPop(u, v, rocket ? q.title || `+${pts}` : q.say, rocket ? q.say : '', true, 'mini'); }, rocket ? 240 + q.delay * 1000 : 120 + i * 110);
      }
    });
    r.moverPaid = (r.moverPaid || 0) + total;
    return total;
  }
  // the hiding places in config/movers.json, as spots in the frame (they move with the view)
  function moverSpots() {
    const A = vfW() / H();
    return movers.cfg.hides.map((h) => { const s = backdrop.toScreen(h.u, h.v); return { x: toVf(s.u * W()) / H(), y: s.v }; }).filter((s) => s.x > 0.1 && s.x < A - 0.1 && s.y > 0.15 && s.y < 0.7);
  }
  function updateMovers(r, dt) {
    const play = r.phase === 'play', A = vfW() / H();
    if (play) {
      movers.spots = moverSpots();
      while (r.moverSpawns?.length) { const [kind, trait, o] = r.moverSpawns.shift(); movers.lite = phoneUI(); movers.spawn(kind, trait, o || {}); }
    }
    const a = play && (mouse.inside || touch.on) && r.aimNow ? { x: toVf(r.aimNow.x) / H(), y: r.aimNow.y / H() } : null;
    movers.update(dt, { A, H: H(), aim: a, play });
    if (movers.busy) { const px = vf.px; fx.draws.push((c) => { if (px) { c.save(); c.translate(-px, 0); } movers.draw(c); if (px) c.restore(); }); }
  }
  // the fly, drawn on the flat layer over the room (js/movers.js has its shape)
  function showFly(f, dead = false, k = 0) {
    const x = fromVf(f.x), y = f.y + (dead ? k * k * 0.05 * H() : 0), a = f.angle, s = em() * 3.1 * roundScale();
    fx.draws.push((c) => { c.save(); if (dead) c.globalAlpha = clamp(1.6 - k * 1.6, 0, 1); drawFly(c, x, y, a, s, time, dead); c.restore(); });
  }
  // the fly: wanders between random spots, sometimes lands for a moment, leaves when its time is up
  function updateFly(r, dt) {
    const R = T.round;
    if (!r.fly && !r.flySeen && r.phase === 'play' && r.t > r.flyAt && r.ammo > 0) {
      r.flySeen = true;
      if (Math.random() < R.flyChance) {
        const fromLeft = Math.random() < 0.5;
        r.flyCame = true;
        r.fly = { x: fromLeft ? -0.05 * vfW() : 1.05 * vfW(), y: rand(0.1, 0.4) * H(), vx: 0, vy: 0, t: 0, wp: null, wpT: 0, rest: 0, buzz: sound.buzz(), angle: 0 };
      }
    }
    const f = r.fly;
    if (!f) return;
    f.t += dt;
    if (f.dead) {
      showFly(f, true, (r.t - f.deadAt) / 1.2);
      if (r.t - f.deadAt > 1.2) r.fly = null;
      return;
    }
    const leaving = f.t > R.flyLife || r.ending || r.ammo <= 0 && !r.held && !r.flights.length && !r.air.length;
    f.wpT -= dt;
    if (leaving) f.wp = { x: f.x < vfW() / 2 ? -0.1 * vfW() : 1.1 * vfW(), y: f.y - 0.2 * H() };
    else if (!f.wp || f.wpT <= 0) {
      f.wp = { x: rand(0.14, 0.86) * vfW(), y: rand(0.08, 0.52) * H() };
      f.wpT = rand(0.6, 1.5);
      f.rest = Math.random() < 0.3 ? rand(0.5, 1.2) : 0;   // lands on something for a moment
    }
    const speed = (f.rest > 0 && Math.hypot(f.wp.x - f.x, f.wp.y - f.y) < 0.02 * H() ? 0 : 0.42 * H() * R.flySpeed) * (leaving ? 1.6 : 1);
    if (speed === 0) { f.rest -= dt; f.vx *= 0.8; f.vy *= 0.8; if (f.rest <= 0) f.wpT = 0; }
    else {
      const dx = f.wp.x - f.x, dy = f.wp.y - f.y, d = Math.hypot(dx, dy) || 1;
      f.vx += (dx / d * speed - f.vx) * (1 - Math.exp(-dt * 4)) + (Math.random() - 0.5) * 2.4 * H() * dt;
      f.vy += (dy / d * speed - f.vy) * (1 - Math.exp(-dt * 4)) + (Math.random() - 0.5) * 2.4 * H() * dt;
    }
    f.x += f.vx * dt; f.y += f.vy * dt;
    const sp = Math.hypot(f.vx, f.vy);
    if (sp > 0.05 * H()) { const d = Math.atan2(f.vy, f.vx) + Math.PI / 2 - f.angle; f.angle += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 10); }
    f.buzz?.set(f.x / vfW() * 2 - 1, sp < 0.05 * H() ? 0.08 : clamp(0.4 + sp / H(), 0.4, 1));
    showFly(f);
    if (leaving && (f.x < -0.08 * vfW() || f.x > 1.08 * vfW())) { f.buzz?.stop(); r.fly = null; }
  }
  function endRound() {
    const r = g.round;
    r.phase = 'card';
    r.rocketArmed = false; stopFuse(r);
    arsenal.roundEnd(r);
    hud.aim(null);
    stopLoops();
    save.rounds++;
    session.rounds++; logSoon();
    const ms = movers.end();      // what is still up drifts off behind the card
    if (ms.escaped > 0) capWriter.did('balloon:escaped', null, 4);
    capWriter.round(r.hits, r.shots, { kinds: [...(r.hitKinds || [])] });
    stamps.max('rounds', save.rounds);
    stamps.emit('round', { shots: r.shots, hits: r.hits, misses: r.shots - r.hits, broke: r.broke || 0, points: r.points, combo: r.bestCombo, balloons: ms.balloons, planes: ms.planes, soldiers: ms.soldiers, escaped: ms.escaped });
    const record = r.points > (save.roundBest || 0);
    if (record) save.roundBest = r.points;
    writeSave();
    const acc = r.shots ? r.hits / r.shots : 0;
    hud.showCard({
      kicker: `SHOOTING ROUND #${r.n}`,
      big: `${r.points.toLocaleString('en-US')} PTS`,
      stamp: r.hits === r.shots && r.shots >= 3 ? 'PERFECT!' : record && r.points > 0 ? 'NEW RECORD!' : acc >= 0.7 ? 'SHARPSHOOTER!' : r.hits === 0 ? 'NOT EVEN CLOSE' : '',
      rows: [
        ['Hits', '', `${r.hits} / ${r.shots}`],
        ['Best combo', '', r.bestCombo >= 2 ? `×${r.bestCombo}` : '–'],
        ['Different things hit', '', r.hitIds.size],
        ['Things broken', '', r.broke || 0],
        ...(r.flyCame ? [['The fly', '', r.flyHit ? 'SPLAT!' : 'got away']] : []),
        ...(ms.seen.balloon ? [['Balloons popped', '', ms.balloons + ' of ' + ms.seen.balloon]] : []),
        ...(ms.seen.plane ? [['Paper airplanes hit', '', ms.planes + ' of ' + ms.seen.plane]] : []),
        ...(ms.seen.soldier ? [['Army men shot down', '', ms.soldiers + ' of ' + ms.seen.soldier]] : []),
        ['Best round', '', `${(save.roundBest || 0).toLocaleString('en-US')} pts`],
        ['Things in the room hit (ever)', '', `${everHit()} / ${room.total}`],
        Object.assign([hud.damageMeter(damage.meter)], { wide: true }),
      ],
      button: 'BACK TO DRINKING ▶',
      onContinue: () => { r.phase = 'out'; movers.stop(); hud.round({ on: false }); radio.setRound(false); },
    });
    sound.win();
  }
  // Upright: looking round the room. DRAG moves it in the pointer handlers; AIM turns it while the crosshair is near an
  // edge; TILT follows the phone's tilt from how you held it when the round began. Nothing moves it otherwise.
  function lookRound(r, dt) {
    const U = T.upright, m = aimMode(), span = Math.max(1, (vfW() - W()) / 2);
    if (m === 'turn' && r.drag && mouse.down && r.aimAt) {
      const e = Math.max(1, U.turnEdge * W()), ax = r.aimAt.x;
      const k = ax < e ? -(1 - ax / e) : ax > W() - e ? (ax - (W() - e)) / e : 0;
      look.p = clamp(look.p + k * U.turnSpeed * W() * dt / span, -1, 1);
    } else if (m === 'tilt' && look.tilt != null) {
      if (look.tilt0 == null) look.tilt0 = look.tilt;
      const want = clamp((look.tilt - look.tilt0) / Math.max(3, U.tiltRange), -1, 1);
      look.p += (want - look.p) * (1 - Math.exp(-dt * U.tiltSmooth));
    }
    // arrows at the edges: a moving target or the fly that is off the screen, at the height it is
    const out = [];
    if (U.arrows) {
      const add = (x, y) => { const sx = fromVf(x); if (sx < -0.01 * W()) out.push({ side: -1, y: y / H() }); else if (sx > W() * 1.01) out.push({ side: 1, y: y / H() }); };
      for (const m2 of movers.list) if (movers._hittable(m2)) add(m2.x * H(), m2.y * H());
      if (r.fly && !r.fly.dead) add(r.fly.x, r.fly.y);
    }
    hud.edgeArrows(out);
  }
  // runs every frame: the push-in, the held cap, aiming, flights, the fly; returns what you're aiming at
  function updateRound(dt) {
    const r = g.round, R = T.round;
    const want = r && r.phase !== 'out' ? 1 : 0;
    roundK += (want - roundK) * (1 - Math.exp(-dt * (want ? 4 : 5)));
    if (Math.abs(want - roundK) < 0.002) roundK = want;
    const e = smooth(roundK), z = 1 + (R.zoom - 1) * e, half = 0.5 / z;
    backdrop.maxZoom = Math.max(1, R.zoom);
    if (!room.editing) {   // the layout editor has its own view of the room
      backdrop.sharp = e; backdrop.zoom = z;
      // (upright: the desk view is the middle of the picture, cropped at the sides; a round shows the room as high as it
      // is sideways, and you look left and right across it: look.p, -1 to 1)
      const bx = upright ? T.upright.deskU : 0.5;
      const tx = upright ? roundCenterX() + look.p * (1 - backdrop.crop) / (2 * z) : clamp(R.centerX, half, 1 - half);
      backdrop.center.set(bx + (tx - bx) * e, 0.5 + (clamp(R.centerY, half, 1 - half) - 0.5) * e);
    }
    vf.on = upright && !!r;
    vf.px = upright ? (H() * backdrop.aspect - W()) / 2 * (1 + look.p) : 0;
    const hideDesk = roundK > 0.02 || room.editing;
    if (hideDesk !== deskHidden) setDeskVisible(!hideDesk);
    else if (deskHidden && (g.bottle.group.visible || g.drinking?.group.visible)) setDeskVisible(false);
    canvas.classList.toggle('roundCursor', !!r);
    if (!r) { arsenal.update(null, dt); return null; }
    r.t += dt;
    arsenal.update(r, dt, r.aimNow);
    if (r.phase === 'in' && r.t > 0.9) { r.phase = 'play'; hintForState(); }
    if (r.phase === 'out') {
      if (roundK <= 0.002) {
        g.round = null;
        radio.setRound(false);
        room.live = false;
        hud.round({ on: false });
        refreshProgress();
        if (g.state === 'ready') g.readyAt = performance.now();
        hintForState();
      }
      return null;
    }
    // caps in the air
    for (const f of r.flights) {
      const c = f.cap.group;
      f.t += dt;
      if (!f.landed) {
        const k = clamp(f.t / f.dur, 0, 1);
        c.position.copy(f.from).lerp(f.to, 1 - Math.pow(1 - k, 1.6));
        c.position.y += Math.sin(k * Math.PI) * 10;
        c.scale.setScalar(f.scale + (1 - f.scale) * k);
        c.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(f.spin, f.spinRate * dt));
        if (k >= 1) { f.landed = true; f.t = 0; f.at = c.position.clone(); landRoundCap(f); }
      } else {
        c.position.copy(f.at).add(new THREE.Vector3(0, -40 * f.t * f.t - 4 * f.t, 0));
        c.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(f.spin, f.spinRate * 0.3 * dt));
        if (f.t > 0.55) { scene.remove(c); f.cap.dispose(); f.done = true; }
      }
    }
    r.flights = r.flights.filter((f) => !f.done);
    updateRockets(r, dt);
    updateFly(r, dt);
    updateMovers(r, dt);
    if (r.phase !== 'play') return null;
    // the next cap comes up into your throwing hand
    if (!r.held && r.ammo > 0 && r.t >= r.reloadAt) { r.held = roundCap(); r.heldT = 0; }
    if (r.pressing && mouse.down) r.holdT += dt; else r.holdT = 0;
    if (r.rocketArmed && !r.fuse) r.fuse = sound.fuse();      // (it went quiet while the game was paused)
    if (touch.on && r.aimAt && !(r.drag && mouse.down)) {
      // a thumb's crosshair: it stays a moment where the shot went, then goes back to where the next stroke starts
      r.aimIdle = (r.aimIdle || 0) + dt;
      if (r.aimIdle > 0.3) { const q = aimRest(), k = 1 - Math.exp(-dt * 9); r.aimAt.x += (q.x - r.aimAt.x) * k; r.aimAt.y += (q.y - r.aimAt.y) * k; }
    }
    const aimNow = r.aimNow = roundAim(), Z = holdZone();
    if (upright) lookRound(r, dt);
    // the slingshot's bands: they follow the button; let go and they whip forward, then settle
    if (r.snap && r.pressing && r.held) r.snap = null;
    if (r.snap) {
      r.snap.t += dt;
      r.pull = r.snap.from * Math.exp(-r.snap.t * 12) * Math.cos(r.snap.t * 34);
      if (r.snap.t > 0.6) { r.snap = null; r.pull = 0; }
    } else {
      const want = r.pressing && mouse.down && r.held ? smooth(clamp(r.holdT / Z.z0, 0, 1)) * (0.8 + 0.2 * clamp((r.holdT - Z.z0) / Math.max(0.1, Z.z1 - Z.z0), 0, 1)) : 0;
      r.pull += (want - r.pull) * (1 - Math.exp(-dt * 16));
    }
    updateRide(r, dt);
    const hand = handPoint(r, aimNow);
    if (r.held) {
      r.heldT += dt;
      const drop = 0.25 * Math.pow(1 - clamp(r.heldT / 0.22, 0, 1), 2);
      const pose = heldPose(drop, hand.sling ? hand : { x: hand.x, y: hand.y + drop * H() });
      const c = r.held.group;
      c.position.copy(pose.pos);
      if (!hand.sling) { c.position.x += handShake.ox * 0.3; c.position.y += handShake.oy * 0.3; }
      c.quaternion.copy(pose.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(time * 1.7) * 0.06, Math.sin(time * 1.3) * 0.08, 0)));
      c.scale.setScalar(0.5);
      c.visible = !hand.sling && !r.rocketArmed && (!r.arm || r.arm === 'cap');     // in the slingshot the cap is drawn in the pouch; a lit rocket (or a weapon from the row) takes its place
    }
    drawHand(r, hand, aimNow, Z);
    // out of caps: wait for the last one to land (and a rocket's dust to settle), then the card
    if (r.ammo <= 0 && !r.held && !r.flights.length && !r.air.length && !arsenal.busy(r) && !r.ending) { r.ending = true; setTimeout(endRound, r.lastBoomT != null && r.t - r.lastBoomT < 1.5 ? 2000 : 900); }
    if ((!mouse.inside && !touch.on) || r.ending) { hud.aim(null); return null; }      // (a finger's crosshair waits in the room between throws)
    const a = aimNow, su = a.x / W(), sv = a.y / H();
    const p = backdrop.toPlate(su, sv);
    const overFly = r.fly && !r.fly.dead && Math.hypot(fromVf(r.fly.x) - a.x, r.fly.y - a.y) < 0.05 * H();
    const mover = overFly ? '' : movers.under(a.x / H(), a.y / H());
    const target = overFly || mover ? null : targetAt(p.u, p.v);
    const armReach = r.arm === 'grenade' ? T.arms.grenadeRadius * (backdrop.zoom || 1) : r.arm === 'geyser' ? T.arms.geyserReach * (backdrop.zoom || 1) : 0;
    hud.aim({ u: su, v: sv, target, pts: target ? rp(target.points) : 0, fly: overFly, mover, steady: r.arm && r.arm !== 'cap' ? 1 : r.steady, tired: r.tired && (!r.arm || r.arm === 'cap'),
      reach: r.rocketArmed && (!r.arm || r.arm === 'cap') ? rocketReach(r.rocketKind) * (backdrop.zoom || 1) : armReach });
    return target;
  }
  // What is drawn in your throwing hand in a round (on the flat layer over the scene): the slingshot if you own it,
  // with the cap in its pouch and a dotted line to where the shot will go; a lit rocket if one is armed; the power gauge.
  function drawHand(r, hand, aim, Z) {
    const weapon = arsenal.drawHand(r, aim);      // a weapon from the row is up: it is drawn instead of the cap or the slingshot, and there is no power gauge
    const s = em(), sl = weapon ? null : hand.sling, loaded = !!r.held && !weapon, armed = r.rocketArmed && loaded, kind = r.rocketKind || 0;
    const rise = loaded ? 0.25 * Math.pow(1 - clamp(r.heldT / 0.22, 0, 1), 2) * H() : 0;      // the next one comes up from below
    if (sl) {
      fx.draws.push((c, L) => L.sling(c, { x: sl.x, y: sl.y, lean: sl.lean, px: sl.px, py: sl.py + rise * 0.4, pull: sl.pull, s: sl.s, cap: loaded && !armed }));
      if (loaded && (mouse.inside || touch.on) && !r.ending) fx.draws.push((c, L) => L.aimLine(c, { x0: sl.px, y0: sl.py - sl.s, x1: aim.x, y1: aim.y, s: s * roundScale(), t: time, locked: r.steady > 0.9 }));
    } else if (touch.on && loaded && !r.ending) {
      // a finger does not point at the target the way a mouse does: the same dotted arc as the slingshot's, from the hand to the crosshair
      fx.draws.push((c, L) => L.aimLine(c, { x0: hand.x, y0: hand.y - 2.4 * s, x1: aim.x, y1: aim.y, s: s * roundScale(), t: time, locked: r.steady > 0.9 }));
    }
    if (touch.on && r.drag && r.pressing && mouse.down && !r.ending) {
      // the thumb's stroke, drawn big enough to show round a thumb: a ring where it came down, a ring that rides with
      // it, a streak between and (sliding toward the target) arrowheads out ahead of it. Short of T.touch.minPull it
      // is red: letting go would throw nothing yet.
      const d = r.drag, mx = mouse.x, my = mouse.y, ok = Math.hypot(mx - d.x, my - d.y) >= T.touch.minPull * H();
      fx.draws.push((c, L) => L.thumbStroke(c, { x0: d.x, y0: d.y, x1: mx, y1: my, s: s * roundScale(), r: T.touch.thumbRing * s, ok, push: T.touch.aimPush, t: time }));
    } else if (touch.on && loaded && !r.ending && !r.shots && T.touch.aimPush && T.touch.thumbRing > 0 && r.heldT > 0.3) {
      // before the round's first throw: a ring beats round the cap in your hand (thumb here), arrowheads climbing from it
      fx.draws.push((c, L) => L.thumbHere(c, { x: hand.x, y: hand.y - (sl ? 0 : 0.4 * s), x1: aim.x, y1: aim.y, s: s * roundScale(), r: T.touch.thumbRing * s, t: time }));
    }
    if (armed) {
      // the rocket points where you aim, its fuse spitting
      const len = 8.5 * s, ang = Math.atan2(aim.y - hand.y, aim.x - hand.x);
      const cx = sl ? sl.px + Math.cos(ang) * len * 0.32 : hand.x - 0.02 * W() + handShake.ox * 2, cy = sl ? sl.py + Math.sin(ang) * len * 0.32 : hand.y - 0.05 * H() + rise - handShake.oy * 2;
      fx.draws.push((c, L) => { const q = L.rocket(c, cx, cy, ang, len, kind, true); L.sputter(q.x, q.y, s, 2); });
    }
    if (!r.ending && !weapon) {
      const ratio = (Z.z1 - Z.z0) / Math.max(0.05, Z.bare1 - Z.bare0);
      const o = { at: clamp(r.holdT / Z.span, 0, 1), z0: Z.z0 / Z.span, z1: Math.min(1, Z.z1 / Z.span), s,
        big: Z.sling, holding: r.pressing && mouse.down && loaded, label: Z.sling ? `SLINGSHOT ×${ratio.toFixed(1)}` : '' };
      if (touch.on) {
        // A finger: the hand is on the glass and covers a bar in the corner. So the gauge is a ring around the crosshair,
        // where you are looking, and the bar stands bigger at mid-height on the side the finger is not on.
        const P = T.touch, gs = s * P.gaugeSize, plate = (1.25 + (o.label ? 9.6 : 6.4)) * gs;
        if (r.drag && mouse.down) r.gaugeLeft = r.drag.x > W() * 0.5;
        const gx = upright ? W() * 0.025 + 2.125 * gs : (r.gaugeLeft ?? true) ? W() * 0.125 + 2.125 * gs :      // (on the left it stands clear of the body card)
           W() * 0.98 - plate + 2.125 * gs;
        // (upright: it stands short in the bottom left corner, with the score and the ammo along the bottom)
        fx.draws.push((c, L) => {
          L.gauge(c, { ...o, s: gs, x: gx, y: upright ? H() * 0.975 - 0.8 * gs : H() * P.gaugeY, h: (upright ? 11 : 17) * gs });
          if (P.aimRing > 0 && loaded) L.powerRing(c, { ...o, x: aim.x, y: aim.y, r: P.aimRing * s });
        });
      } else fx.draws.push((c, L) => L.gauge(c, { ...o, x: W() * 0.905, y: H() * 0.93, h: 17 * s }));
    }
  }
  // a soft glow over whatever you're aiming at (fades in and out)
  function setAimHighlight(target, dt) {
    if (target) aimHi.target = target;
    aimHi.amt += ((target ? 1 : 0) - aimHi.amt) * (1 - Math.exp(-dt * 14));
    room.update(time, aimHi.amt > 0.01 ? aimHi.target : null, aimHi.amt);
  }

  function updateInspect(dt) {
    const i = g.inspect;
    if (!i) return;
    const c = i.cap.group;
    i.t += dt;
    if (g.state === 'flipping') {
      // hop and flip over, then fly up to the camera for a read
      const T1 = 0.26, T2 = 0.38;
      if (i.t < T1) {
        const k = i.t / T1;
        const hop = Math.sin(k * Math.PI) * 4;
        c.position.copy(i.from.pos).add(new THREE.Vector3(0, hop + k * 2, 0));
        const flipQ = new THREE.Quaternion().setFromAxisAngle(i.axis, Math.PI * easeOutCubic(k));
        c.quaternion.copy(i.from.q).multiply(flipQ);
      } else {
        if (!i.mid) { i.mid = { pos: c.position.clone(), q: c.quaternion.clone() }; backdropDimTarget = 0; }
        const k = clamp((i.t - T1) / T2, 0, 1);
        const goal = inspectPose();
        const e = easeOutBack(k, 1.1);
        c.position.copy(i.mid.pos).lerp(goal.pos, e);
        c.quaternion.copy(i.mid.q).slerp(goal.q, easeOutCubic(k));
        if (k >= 1) {
          g.state = 'inspect';
          i.t = 0;
          i.reveal = 0;
          hintForState();
          if (!i.settle) reveal(i.entry, i.lines, i.ruined, i.lost);
          else radio.duck('reveal');      // (a DIOKO-KOLA win: paid, or not, once it settles; see updateMachineSettle)
        }
      }
    } else if (g.state === 'inspect') {
      if (settling()) updateMachineSettle(i, dt);
      const goal = inspectPose();
      const bob = Math.sin(i.t * 2.2) * 0.12;
      c.position.copy(goal.pos).add(new THREE.Vector3(0, bob, 0));
      const sway = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(i.t * 1.7) * 0.04, Math.sin(i.t * 1.3) * 0.05, 0));
      c.quaternion.copy(goal.q).multiply(sway);
      // aiming: the cap drops down into your throwing hand (bottom right, small) so you can see the room
      const aimK = i.aimK = (i.aimK || 0) + ((g.grab ? 1 : 0) - (i.aimK || 0)) * (1 - Math.exp(-dt * 14));
      if (aimK > 0.001) {
        c.position.lerp(screenToPlaneAt(W() * 0.74, H() * 0.86, goal.pos), aimK);
        c.scale.setScalar(i.s * (1 - 0.6 * aimK));
      }
      if (g.grab) { /* holding */ }
      else if (T.feel.inspectHold > 0 && i.t - (i.settledAt || 0) > T.feel.inspectHold) startPutDown();      // (a DIOKO-KOLA win: counted from when it settled)
    } else if (g.state === 'flinging') {
      const f = i.fling;
      if (!f.landed) {
        const k = clamp(i.t / f.dur, 0, 1);
        c.position.copy(f.from).lerp(f.to, 1 - Math.pow(1 - k, 1.6));
        c.position.y += Math.sin(k * Math.PI) * 10;
        c.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(f.spin, f.spinRate * dt));
        if (k >= 1) { f.landed = true; i.t = 0; f.at = c.position.clone(); landFling(f); }
      } else {
        // drop out of sight behind whatever it hit
        c.position.copy(f.at).add(new THREE.Vector3(0, -40 * i.t * i.t - 4 * i.t, 0));
        c.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(f.spin, f.spinRate * 0.3 * dt));
        if (i.t > 0.55) {
          scene.remove(i.cap.group); i.cap.dispose();
          g.inspect = null; g.flying = null;
          if (!g.swap && !g.drinking && !g.choosing) { g.state = 'ready'; g.readyAt = performance.now(); }
          else g.state = 'waiting';
          hintForState();
        }
      }
    } else if (g.state === 'putdown' && i.toJar) {
      // a loser: tossed over into the cap jar
      const k = clamp(i.t / 0.5, 0, 1);
      c.position.copy(i.from.pos).lerp(i.toPos, smooth(k));
      c.position.y += Math.sin(k * Math.PI) * 2.5;
      c.scale.setScalar(i.s * (1 - 0.8 * k));
      c.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), dt * 12));
      if (k >= 1) {
        scene.remove(c); i.cap.dispose();
        if (i.toPet) feedPet(i.brand); else addToJar(i.brand);
        g.inspect = null; g.flying = null;
        if (!g.swap && !g.drinking && !g.choosing) { g.state = 'ready'; g.readyAt = performance.now(); }
        else g.state = 'waiting';
        hintForState();
      }
    } else if (g.state === 'putdown') {
      const D = 0.38;
      const k = clamp(i.t / D, 0, 1);
      const e = easeInCubic(k);
      const arc = Math.sin(k * Math.PI) * 3;
      c.position.copy(i.from.pos).lerp(i.toPos, e);
      c.position.y += arc;
      c.quaternion.copy(i.from.q).slerp(i.toQ, smooth(k));
      c.scale.setScalar(i.s * (1 + ((i.rowS ?? 1) - 1) * e));
      if (k >= 1) {
        c.position.copy(i.toPos);
        c.quaternion.copy(i.toQ);
        sound.play('clink', { gain: 0.7 });
        i.cap.rowS = i.s * (i.rowS ?? 1);
        g.deskCaps.push(i.cap);
        while (g.deskCaps.length > capRow().max) { const old = g.deskCaps.shift(); scene.remove(old.group); old.dispose(); }
        tidyCaps();
        g.inspect = null; g.flying = null;
        if (!g.swap && !g.drinking && !g.choosing) { g.state = 'ready'; g.readyAt = performance.now(); }
        else g.state = 'waiting';
        hintForState();
      }
    }
  }

  function updateSwap(dt) {
    const s = g.swap;
    if (!s) return;
    s.t += dt;
    const D = T.feel.swapSeconds;
    const k = clamp(s.t / D, 0, 1);
    poseBottle(g.bottle, -SWAP_DROP * (1 - easeOutBack(k, 0.9)));
    if (k >= 1 && !s.landed) {
      s.landed = true;
      sound.play('clunk', { gain: 0.8 });
      shake.add(0.12);
    }
    if (k >= 1) {
      g.swap = null;
      if (g.state === 'waiting' || g.state === 'ready') { g.state = 'ready'; g.readyAt = performance.now(); }
      hintForState();
    }
  }

  // ---------- the prize catalogue: points are spent there, and what you order comes in the post ----------
  // The catalogue lies on the desk (it is part of the room picture). Click it, or press C, and it opens as a full-screen
  // spread; the game waits while you read. What it sells is config/catalogue.json; js/catalogue.js keeps its memory.
  const inQuad = (u, v, q) => {
    let inside = false;
    for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
      const [ui, vi] = q[i], [uj, vj] = q[j];
      if ((vi > v) !== (vj > v) && u < (uj - ui) * (v - vi) / (vj - vi) + ui) inside = !inside;
    }
    return inside;
  };
  // not in the middle of anything: a lever, a cap being read, a round, a card
  const catBusy = () => g.intro || g.introRising || g.away || g.round || roundK > 0.01 || room.editing || g.statsOpen || g.paused || hud.bookletOpen
    || g.state === 'hooked' || g.state === 'flipping' || g.state === 'inspect' || g.grip || g.p > 0.02;
  // is the mouse on the desk catalogue, with nothing in front of it that a click would go to instead?
  function catClickable() {
    if (catBusy() || !mouse.inside) return false;
    const p = backdrop.toPlate(mouse.x / W(), mouse.y / H());
    if (!inQuad(p.u, p.v, T.catalogue.quad)) return false;
    if (g.state === 'landed' && capUnderMouse()) return false;
    if (hud.prizeHit(mouse.x, mouse.y) || bagOver()) return false;
    return !(g.bottle?.group.visible && bottleIsHeld(g.bottle) && bottleUnder(mouse.x, mouse.y, 0.2) != null);
  }
  const catView = new CatView($('hud'), {
    words: (s) => say(s),
    onGrocery: () => openGrocery(),
    single: () => phoneUI(),
    model: () => ({ ed: catalogue.edition(catCtx()), points: g.points, circled: catalogue.circledItem()?.id || null, delay: T.catalogue.delay,
      status: (id) => catalogue.status(id), uses: (id) => catalogue.uses(id), left: (id) => { const o = catalogue.order(id); return o ? catalogue.bottlesLeft(o) : 0; },
      grocery: cashOn(), supply: (it) => supplyNote(it) }),
    onCircle: (id) => { catalogue.circle(id); writeSave(); refreshProgress(); },
    // the order form is stamped: the points go now, the parcel comes later
    onOrder: (id) => {
      const it = catalogue.item(id);
      if (!catalogue.canBuy(it, g.points)) return false;
      g.points -= it.price;
      if (catalogue.isSupply(it)) {
        // what a weapon uses up: no parcel, it goes straight into the backpack
        arsenal.give(it.effect.kind, 1);
        capWriter.did(`buy:${it.effect.kind}`);
        writeSave(); refreshProgress(-it.price); logSoon();
        return true;
      }
      catalogue.place(id, T.catalogue.delay);
      session.orders = (session.orders || 0) + 1;
      capWriter.did('bought'); capWriter.did(`buy:${id}`);
      shake.add(0.25);
      writeSave(); refreshProgress(-it.price); logSoon();
      return true;
    },
    // the grand prize page is open: the cap writer has a word about it, the first time
    onGrand: () => capWriter.did('grandpage'),
    onPage: (n) => {
      save.cat.page = n;
      // the cap writer, in the fine print of a page you have had open a moment
      clearTimeout(writerFx.catT);
      writerFx.catT = setTimeout(() => {
        if (!catView.hasFinePrint) return;
        const e = capWriter.escape('catalogue', !!writerFx.catForce);
        writerFx.catForce = false;
        if (e) writerSays(e);
      }, 900);
    },
    onClose: () => { g.paused = false; writeSave(); if (g.state === 'ready') g.readyAt = performance.now(); hintForState(); },
    sound: (name) => { if (name === 'flip') sound.flip(); else if (name === 'stamp') { sound.stamp(0); sound.coin(true); } else if (name === 'circle') sound.tap(0.85); else sound.hook(); },
  });
  // a supply in the catalogue (what a weapon uses up): the weapon it needs, if you do not own it, and what you have
  function supplyNote(it) {
    if (!catalogue.isSupply(it)) return null;
    const k = it.effect.needs, A = save.arms, w = arsenal.ARM[k];
    if (!arsenal.owned(k)) return { need: w?.name || 'WEAPON' };
    const have = it.effect.kind === 'bands' ? `${A.bands} round${A.bands === 1 ? '' : 's'}` : it.effect.kind === 'tape' ? `${A.tape} roll${A.tape === 1 ? '' : 's'}` : `${A.mint} MINT-O`;
    return { need: '', have };
  }
  // focus: an item id to open the catalogue at (the page it is on), in place of where it was left
  function openCatalogue(focus = '') {
    if (catView.isOpen || catBusy() || mouse.down) return false;
    sound.unlock();
    g.paused = 'catalogue';      // the game waits (see tick)
    hud.catTip(false);
    save.cat.opens = (save.cat.opens || 0) + 1;
    catView.open(focus ? catView.spreadOf(focus, catView.hooks.model()) : save.cat.page);
    capWriter.did('catalogue');
    sound.flip();
    return true;
  }
  addEventListener('keydown', (e) => {
    if ((e.key === 'c' || e.key === 'C') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target?.closest?.('.lil-gui, input, textarea')) openCatalogue();
  });
  // An order whose time has come lands on the desk as a parcel, at a quiet moment. One at a time: the next waits its turn.
  function dropParcel(o) {
    o.landed = true;
    hud.parcelDrop();
    setTimeout(() => { sound.pack(); shake.add(0.22); }, 300);
    writeSave();
  }
  function openParcel() {
    const o = catalogue.landed();
    if (!o) return;
    const it = catalogue.unwrap(o.id);
    hud.parcelOpen();
    if (it) {
      addPrize(it.name);
      // (the slingshot has a card of its own: it comes up as soon as the desk is quiet, see showSlingCard)
      if (it.effect?.kind !== 'slingshot' || save.cat.cards?.slingshot) hud.callout({ title: 'IT ARRIVED!', sub: it.name, fine: `${it.does || ''} ${whereItWent(it)}`.trim(), win: true, hold: 5.5 });
      if (it.effect?.kind === 'pet') save.cat.pet = newPet();
      // a weapon comes with one pack of what it uses up
      if (it.effect?.type === 'weapon') { const sup = { capper: 'bands', grenade: 'tape', geyser: 'mint' }[it.effect.kind]; if (sup) arsenal.give(sup, 1); }
      if (it.effect?.type === 'vault') { if (vault.data.tiers.findIndex((x) => x.item === it.id) === vault.data.tiers.length - 1) capWriter.did('museum'); syncVault(); }   // a new display (the last one: the cap writer weeps)
    }
    sound.win(); shake.add(0.2);
    writeSave(); refreshProgress(); logSoon();
  }
  let tipRest = { x: 0, y: 0, t: 0 };     // where the mouse last came to rest, and when
  function updateCatalogue() {
    const C = T.catalogue, hide = roundK > 0.01 || g.intro || g.introRising || g.away || room.editing;
    if (!catalogue.landed()) {
      const o = catalogue.nextDue();
      if (o && !hide && !g.round && g.state === 'ready' && !g.swap && !g.statsOpen && !g.choosing && g.p < 0.02 && !mouse.down && !g.bottle.arrive
        && performance.now() - g.readyAt > 700) dropParcel(o);
    }
    const at = backdrop.toScreen(C.parcelX, C.parcelY);
    hud.parcel({ on: !!catalogue.landed() && !hide, u: at.u, v: at.v, size: C.parcelSize });
    // the flash that says you can afford something: small, still, on the catalogue's near corner (out of the middle)
    const mk = backdrop.toScreen(C.markX, C.markY);
    hud.catMark(!hide && catalogue.affordable(g.points, catCtx()).length > 0, mk.u, mk.v, C.markSize * (phoneUI() && C.markSize > 0 ? T.touch.orderSize : 1));
    // the grocery flyer, on the desk by the catalogue, once you own a weapon (js/grocery.js)
    const F = upright ? T.upright : phoneUI() ? T.touch : C;
    const gf = upright ? { u: F.flyerX, v: F.flyerY } : backdrop.toScreen(F.flyerX, F.flyerY);     // (upright: a fraction of the screen, at its right edge)
    grocery.desk({ on: !hide && cashOn() && arsenal.ownsAny() && !g.paused, u: gf.u, v: gf.v, size: F.flyerSize, out: arsenal.outOf() });
    // the tip: it does not pop up as the mouse passes over (the catalogue fills the middle of the desk). It shows once
    // the mouse has rested there a moment, by the mouse, and not at all once you have opened the catalogue a few times.
    // (the boom box has the same tip, for the tape deck)
    const onDeck = !hide && !mouse.down && (save.tapes.opens || 0) < C.tipOpens && deckUnder();
    const now = performance.now(), wants = onDeck || (!hide && !mouse.down && (save.cat.opens || 0) < C.tipOpens && catClickable());
    if (!wants || Math.hypot(mouse.x - tipRest.x, mouse.y - tipRest.y) > 6 * pxScale()) tipRest = { x: mouse.x, y: mouse.y, t: now };
    hud.catTip(wants && now - tipRest.t > C.tipDelay * 1000, mouse.x / W(), mouse.y / H(), onDeck ? 'deck' : 'cat');
  }

  // ---------- prizes that do things (catalogue, step B) ----------
  // Every prize you own sits somewhere in the room (its "place" in config/catalogue.json) and does one thing, picked by
  // effect.kind. perk(kind) is the owned item that does it, or null. How strong each one is: T.prizes.
  function perk(kind) { return catalogue.data ? catalogue.withEffect(kind) : null; }
  // one use of a consumable: the item if there was one to use
  function usePerk(kind) {
    const it = perk(kind);
    if (!it) return null;
    catalogue.use(it.id);
    capWriter.did(`use:${it.id}`);
    writeSave();
    return it;
  }
  const whereItWent = (it) => {
    const t = it.effect?.type, home = bagItems().some((x) => x.id === it.id) ? 'in your backpack' : 'on your desk';
    return t === 'toy' ? (it.place?.desk ? 'It is on your desk, to the right of the bottle: click it.' : `It is ${home}: click it.`) : t === 'passive' ? `It is ${home}, working already.` : t === 'target' ? 'It is up on the wall: aim for it in the next shooting round.'
      : t === 'weapon' ? `It is in your backpack. In a shooting round, pick it in the row along the bottom.${it.effect.kind === 'grenade' ? ' Shake a bottle, then KEEP IT.' : ''} One pack of what it uses up came with it${cashOn() ? '; more is in the grocery flyer, now on the desk by the catalogue' : '; more is on the catalogue\'s BACKYARD ARSENAL page'}.`
      : t === 'vault' ? 'Your bottles are in it now: open the VAULT to see.' : t === 'decoration' ? 'It is on the fridge.' : t === 'consumable' ? (it.effect.kind === 'rocket' ? (touch.on ? 'Tap the rocket in a shooting round to light one.' : 'Press F in a shooting round to light one.') : it.effect.kind === 'bucket' ? 'It waits by the desk, just in case.' : `They are ${home}: click to take one.`)
      : 'It only took 6 to 8 weeks.';
  };
  // The toys stand in a row on the desk to the right of the bottle (T.toys), in the order you own them. Everything
  // else has a spot in the room picture.
  let toyRow = [];
  const prizeAt = (it) => {
    if (!it.place.desk) return backdrop.toScreen(it.place.x, it.place.y);
    const i = Math.max(0, toyRow.indexOf(it.id)), D = T.toys;
    if (upright) { const U = T.upright; return { u: U.toysX + i * U.toysGap, v: U.toysY }; }
    return { u: small(D.x, T.touch.toysX) + i * small(D.gap, T.touch.toysGap), v: small(D.y, T.touch.toysY) - (i % 2 ? D.stagger : 0) };
  };
  // a word from a prize, over it (or over the backpack, when that is where it lives)
  const prizePop = (it, big, small = '', good = true) => {
    let a = prizeAt(it), up = 0.07;
    if (bagShown && bagList.some((x) => x.id === it.id)) { const p = hud.prizePoint(it.id); a = { u: p.x / W(), v: p.y / H() }; up = bagOpen ? 0.2 : 0.13; }
    hud.roundPop(clamp(a.u, 0.12, 0.88), Math.max(0.16, a.v - up), big, say(small), good, 'verdict');
  };
  // The pet. Its hunger is counted in bottles opened since its last losing cap (so it stands still in a shooting round
  // and on a bathroom trip): 1 fed and happy, 2 peckish (it still pays), 3 hungry (the points stop), 4 "dying", which
  // is an act. Fed back from that it sulks for a few bottles: fed, but no points. What its screen shows is js/pet.js.
  const newPet = () => ({ fed: (save.cat.bottles || 0) - Math.round(T.prizes.petPeckish), beepAt: 0 });      // (it arrives peckish)
  function petNow() {
    const it = perk('pet');
    if (!it) return null;
    const P = T.prizes, st = (save.cat.pet ||= newPet());
    const peckish = Math.max(1, Math.round(P.petPeckish)), hungry = Math.max(peckish + 1, Math.round(P.petHungry)), dying = Math.max(hungry + 1, Math.round(P.petDying));
    const since = Math.max(0, save.cat.bottles - st.fed);
    const stage = since >= dying ? 4 : since >= hungry ? 3 : since >= peckish ? 2 : 1;
    const sulk = stage === 1 ? Math.max(0, st.sulk || 0) : 0;      // (caps still to go unpaid)
    return { it, st, since, stage, sulk, happy: stage === 1, pays: stage <= 2 && !sulk, left: Math.max(0, peckish - since) };
  }
  // one more bottle opened: how many in a row it has not been left hungry (a stamp), and the cap writer hears how it is
  function petBottle() {
    const p = petNow();
    if (!p) return;
    p.st.row = p.stage <= 2 ? (p.st.row || 0) + 1 : 0;
    stamps.max('petRow', p.st.row);
    if (p.stage === 3) capWriter.did('pet:hungry', null, 2);
    else if (p.stage === 4) capWriter.did('pet:dying', null, 2);
  }
  // Every frame the pet is in sight: the picture on its screen, and now and then a noise. The noises never start
  // while a bottle is being opened or a cap read, never closer together than "Pet: never two noises closer than",
  // and a pop or a reveal cuts off one that is playing (sound.petHush).
  const petFx = { stage: 0, act: '', t0: 0, nagAt: 0, key: '', syncAt: 0, last: '' };
  const petMayTalk = () => !g.paused && sound.ctx.state === 'running' && !g.round && (g.state === 'ready' || g.state === 'waiting') && time - (g.popAt ?? -99) > 2.5;
  function petLive(it, p) {
    const P = T.prizes;
    if (p.stage !== petFx.stage) {
      if (p.stage === 4) {
        // the death scene begins
        petFx.act = 'dying'; petFx.t0 = time; petFx.nagAt = time + 0.5;
        stamps.emit('pet', { stage: 'dying' });
        capWriter.did('pet:dying', null, 3);
      } else {
        if (petFx.act === 'dying') petFx.act = '';
        if (p.stage > petFx.stage && petFx.stage) petFx.nagAt = time + 1.5;      // (it says so when it gets hungrier)
      }
      petFx.stage = p.stage;
    }
    if (petFx.act === 'revive' && time - petFx.t0 > PET_ACT.revive) petFx.act = '';
    const f = petFrame({ stage: p.stage, sulk: p.sulk > 0, act: petFx.act, t: time - petFx.t0, now: time });
    if (f.key !== petFx.key || time > petFx.syncAt) { showPet(f); petFx.key = f.key; petFx.syncAt = time + 0.3; }      // (and again now and then: the backpack redraws it)
    if (p.stage >= 2 && time >= petFx.nagAt && petMayTalk()) {
      let kind = p.stage === 2 ? 'chirp' : p.stage === 4 ? 'funeral' : '';
      while (!kind || (p.stage === 3 && kind === petFx.last)) kind = ['rumble', 'whine', 'wail', 'trombone'][Math.floor(Math.random() * 4)];
      petFx.last = kind;
      sound.pet(kind);
      if (p.stage < 4) hud.prizeFx(it.id, p.stage === 2 ? 'wiggle' : 'shake');
      petFx.nagAt = time + Math.max(P.petQuiet, P.petNag * (p.stage === 2 ? 2 : p.stage === 4 ? 1.6 : 1) * rand(0.8, 1.3));
    }
  }
  // a hungry pet takes a cap out of the jar when you click it: not the cap that makes it full (it would put the target
  // away; it may have the ones past that), not once you have called the round, and not while a cap is in your hand
  // (that click is about the cap you hold)
  const petCanEatFromJar = () => save.jar > 0 && save.jar !== shootMin() && !g.roundQueued && !g.round && g.state !== 'flipping' && g.state !== 'inspect' && g.state !== 'putdown';
  function feedPet(brand) {
    const p = petNow();
    if (!p) { addToJar(brand); return; }
    const wasDead = p.stage === 4, sulk = Math.round(T.prizes.petSulk);
    p.st.fed = save.cat.bottles;
    hud.prizeFx(p.it.id, 'squeeze');
    petFx.nagAt = time + T.prizes.petNag;
    if (wasDead) {
      // it springs back up (it was never dead), is embarrassed for a moment, then sulks
      p.st.sulk = sulk;
      petFx.act = 'revive'; petFx.t0 = time; petFx.stage = 1;
      sound.pet('jingle');
      prizePop(p.it, 'IT LIVES!', sulk > 0 ? `it was fine. Now it sulks: no points for ${sulk} bottle${sulk === 1 ? '' : 's'}` : 'it was fine the whole time');
      capWriter.did('pet:revived', null, 4);
    } else {
      p.st.sulk = 0;
      sound.beep(true);
      prizePop(p.it, 'YUM!', `+${Math.round(T.prizes.petPay)} a cap while it is fed`);
    }
    session.petFed = (session.petFed || 0) + 1;
    writeSave(); logSoon();
  }
  let ballAt = -1e9;      // when the stress ball was last squeezed
  let ballCooling = false, ballReady = false;     // it has rested since its last squeeze, and you have not looked yet (the backpack's badge)
  let bagShown = false, bagOpen = false, bagList = [];      // the backpack: on the desk, open, and what is in it (in number-key order)
  // can the things on the desk be clicked right now? (not in the middle of a lever, a round, a card...)
  const prizesFree = () => !(g.intro || g.introRising || g.away || g.round || roundK > 0.01 || room.editing || g.paused || g.statsOpen || hud.bookletOpen
    || g.state === 'hooked' || g.grip || g.p > 0.02);
  const bagOver = () => bagOpen || (bagShown && !!hud.bagHit(mouse.x, mouse.y));
  // what is under the mouse, if it is something you can click right now
  function prizeUnder() {
    if (!mouse.inside || !prizesFree()) return null;
    if (g.state === 'landed' && capUnderMouse()) return null;      // a cap that landed on a toy is on top: it is what you grab
    const id = hud.prizeHit(mouse.x, mouse.y);
    return id ? catalogue.item(id) : null;
  }
  // The fortune ball's answer, printed in dot-matrix on the bottle cap in its window like a prize cap. Until the ball has
  // a picture the whole cap is drawn; once it has (its blank cap is at the item's `window` in config/catalogue.json:
  // x, y = its centre, size = its width, as fractions of the picture; ink: "light" for a dark cap) only the ink is.
  function showFortune(it, lines, fine, hold = 3.4) {
    const pic = it.picture || '', w = it.window || null;
    let c;
    if (pic) {
      c = document.createElement('canvas'); c.width = c.height = 384;
      const x = c.getContext('2d');
      printCap(x, lines, { cx: 192, cy: 192, r: 192 * 0.96, size: 'big', flaw: T.feel.printFlaw, contrast: T.feel.printContrast });
      if (w?.ink === 'light') { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#f4ecd8'; x.fillRect(0, 0, 384, 384); }
    } else c = linerCanvas(sheet, lines, 'big', T.feel.printFlaw, false, T.feel.printContrast);
    hud.fortune({ canvas: c, pic, win: w, fine, hold });
  }
  // the headphones: on your head, or put down (the desk prize and the music player both do this)
  function togglePhones() {
    const it = perk('headphones');
    if (!it) return false;
    const off = save.cat.phonesOff = !save.cat.phonesOff;
    hud.prizeFx(it.id, 'squeeze'); sound.tap(off ? 0.35 : 0.6);
    if (!g.paused) prizePop(it, off ? 'HEADPHONES OFF' : 'HEADPHONES ON', off ? 'back to the little speaker' : 'loud and clear', !off);
    writeSave();
    return true;
  }
  function clickPrize(it) {
    const kind = it.effect?.kind, P = T.prizes, now = performance.now();
    sound.unlock();
    if (it.effect?.type === 'weapon') {
      // a weapon in the backpack: the grocery flyer (or, cash parked, the catalogue's page), at what it runs on
      if (!openGrocery({ capper: 'bands', grenade: 'tape', geyser: 'mint' }[kind] || '')) { sound.tap(0.3); }
      return;
    }
    capWriter.did(`use:${it.id}`, {}, 2);
    if (kind === 'calm') {
      const wait = P.ballCooldown - (now - ballAt) / 1000;
      if (wait > 0) { hud.prizeFx(it.id, 'no'); sound.tap(0.3); prizePop(it, 'STILL SQUISHED', `${Math.ceil(wait)} s`, false); return; }
      const before = bpm();
      g.caffeine = Math.max(0, g.caffeine - P.ballCalm);
      ballAt = now; ballReady = false;
      hud.prizeFx(it.id, 'squash'); sound.play('clunk', { gain: 0.2, rate: 0.6 }) || sound.tap(0.2);
      const drop = Math.round(before - bpm());
      prizePop(it, drop > 0 ? `−${drop} BPM` : 'CALM ALREADY', 'squeeze…');
      session.squeezes = (session.squeezes || 0) + 1;
    } else if (kind === 'antacid') {
      if (g.full < P.antacidMin) { hud.prizeFx(it.id, 'no'); sound.tap(0.3); prizePop(it, 'NOT FULL YET', 'save it', false); return; }
      g.full = 0;
      const left = catalogue.use(it.id);
      hud.prizeFx(it.id, 'squeeze'); sound.coin();
      prizePop(it, 'FULLNESS CLEARED', left ? `${left} left` : 'that was the last one');
      writeSave();
    } else if (kind === 'fortune') {
      const b = g.bottle, canAsk = b && !b.open && g.cap && b.entry && (g.state === 'ready' || g.state === 'waiting') && !g.swap;
      hud.prizeFx(it.id, 'shake'); sound.tap(0.5); setTimeout(() => sound.tap(0.7), 120);
      if (!canAsk) { showFortune(it, ['ASK', 'AGAIN', 'LATER'], 'It only speaks about a bottle you have not opened yet.', 2.8); return; }
      if (!b.fortune && Math.random() < P.fortuneMom) {
        // now and then it will not commit
        b.fortune = ['ASK', 'YOUR', 'MOM']; b.fortuneShrug = true;
        session.fortunes = (session.fortunes || 0) + 1; session.fortunesMom = (session.fortunesMom || 0) + 1;
      }
      if (!b.fortune) {
        const truth = prizes.isWin(b.entry), says = Math.random() < P.fortuneRight ? truth : !truth;
        // (short lines: they are printed on a bottle cap)
        const yes = [['SIGNS', 'POINT TO', 'A WINNER'], ['SMELLS', 'LIKE A', 'PRIZE'], ['OUTLOOK', 'SHINY'], ['BUBBLES', 'SAY YES']];
        const no = [['OUTLOOK', 'NOT SO', 'GOOD'], ['PLEASE', 'DRINK', 'AGAIN'], ['DO NOT', 'GET YOUR', 'HOPES UP'], ['BUBBLES', 'SAY NO']];
        const list = says ? yes : no;
        b.fortune = list[Math.floor(Math.random() * list.length)];
        session.fortunes = (session.fortunes || 0) + 1; if (says === truth) session.fortunesRight = (session.fortunesRight || 0) + 1;
      }
      showFortune(it, b.fortune, b.fortuneShrug ? 'About this bottle. It would rather not say.' : 'About this bottle. Right about two times in three.');
    } else if (kind === 'headphones') {
      togglePhones();
    } else if (kind === 'pet') {
      const p = petNow(), i = g.inspect;
      if (g.state === 'inspect' && i && isLoser(i) && !g.grab) {
        if (p.happy) { hud.prizeFx(it.id, 'no'); prizePop(it, p.sulk ? 'HMPH.' : 'NOT HUNGRY', p.sulk ? `sulking for ${p.sulk} more bottle${p.sulk === 1 ? '' : 's'}` : `happy for ${p.left} more bottle${p.left === 1 ? '' : 's'}`, false); return; }
        i.toPet = it.id;
        startPutDown();
      } else if (p.sulk) { hud.prizeFx(it.id, 'no'); prizePop(it, 'HMPH.', `sulking: no points for ${p.sulk} more bottle${p.sulk === 1 ? '' : 's'}`, false); }
      else if (p.happy) { hud.prizeFx(it.id, 'squeeze'); sound.beep(true, 0.6); prizePop(it, '♥', `happy for ${p.left} more bottle${p.left === 1 ? '' : 's'}`); }
      else if (petCanEatFromJar()) {
        // hungry, and no cap in your hand: it eats the last loser you put in the cap jar. No hurry, and nothing to catch
        // in time: the cap you are reading is fed by a tap on the pet too, but that one is gone at the next tap anywhere.
        const brand = save.jarTops[save.jar - 1] || '';
        save.jar--; save.jarTops.length = save.jar;
        jarShowUntil = time + 2.4;
        showJar();
        sound.play('clink', { gain: 0.4, rate: 1.5 });
        feedPet(brand);
      }
      else { hud.prizeFx(it.id, 'wiggle'); sound.beep(false); prizePop(it, p.stage === 4 ? '. . .' : p.stage === 2 ? 'A CAP, PLEASE?' : 'FEED ME!', g.roundQueued || g.round ? 'after the shooting round' : save.jar > 0 ? 'click me while you hold a losing cap' : 'the cap jar is empty: click me while you hold a losing cap', false); }
    } else {
      // passive things and decorations: say what it is doing
      hud.prizeFx(it.id, 'squeeze'); sound.tap(0.5);
      if (kind === 'bucket') hud.bucketCover(it.picture || 'prizes/bucket.webp', true);      // (the little one under RUN! hops: that is where it is)
      prizePop(it, it.name, kind === 'popWindow' ? 'EQUIPPED · wider clean pop window' : kind === 'slingshot' ? 'EQUIPPED · in your hand in every shooting round' : kind === 'bucket' ? 'for emergencies only: it works by itself'
        : kind === 'rocket' ? `next: ${ROCKETS[rocketKind()].name} · press F in a shooting round, then throw` : '');
    }
  }
  // ----- in a shooting round -----
  // the hoop: is that point of the room picture in the hole?
  function hoopAt(u, v) {
    const it = perk('hoop');
    if (!it?.place) return false;
    return Math.hypot((u - it.place.x) * backdrop.aspect, v - it.place.y) <= T.prizes.hoopRadius * (it.place.size || 1) / 0.75;
  }
  function landHoop(f) {
    const r = g.round, R = T.round, it = perk('hoop');
    r.hits++; r.combo++; r.bestCombo = Math.max(r.bestCombo, r.combo);
    g.stats.flingHits++;
    const mult = 1 + R.comboStep * Math.min(r.combo - 1, R.comboMax);
    // the first one through in a round pays in full; after that it pays a fraction (like a thing that is already broken)
    const again = (r.swishes || 0) > 0;
    const pts = Math.round(rp(T.prizes.hoopPoints * (again ? T.prizes.hoopAgain : 1) * mult) * (perk('slingshot') ? T.prizes.slingPoints : 1));
    r.points += pts; g.points += pts; r.swishes = (r.swishes || 0) + 1;
    stamps.emit('hit', { thing: 'hoop', broke: false });
    hud.prizeFx(it.id, 'shake');
    hud.hitFx(f.su, f.sv, true);
    hud.roundPop(f.su, f.sv, `+${pts}`, [again ? 'SWISH AGAIN' : 'SWISH!', ...(r.combo >= 2 ? [`×${+mult.toFixed(2)}`] : [])].join('  '));
    hud.round({ points: r.points, combo: r.combo });
    hud.setPoints(g.points, grandPoints(), pts);
    sound.win(); sound.coin(true); shake.add(0.15);
    writeSave();
  }
  // Bottle rockets: F (or the button) lights one for the next throw, and it is spent when you throw. The three in a
  // bundle go in order, each with its own way of going off (js/fxlayer.js ROCKETS): BLAST-OFF is the biggest bang,
  // ROCKET FUEL is fast and skips off the first thing it meets, SKY SCREAMER corkscrews in and leaves a purple crackle.
  const rocketItem = () => catalogue.data ? catalogue.everyItem().find((it) => it.effect?.kind === 'rocket') || null : null;
  const rocketKind = () => { const it = rocketItem(); return it ? (3 - (catalogue.uses(it.id) % 3)) % 3 : 0; };      // which goes next
  const rocketReach = (kind) => T.prizes.rocketRadius * (kind === 0 ? T.prizes.rocketBig : kind === 2 ? 1.1 : 1);   // how far its blast gets, of the picture's height
  const stopFuse = (r, fade = 0.08) => { if (r?.fuse) { r.fuse.stop(fade); r.fuse = null; } };
  function toggleRocket() {
    const r = g.round;
    if (!r || (r.phase !== 'play' && r.phase !== 'in')) return;      // (you can light one while the round is still coming in)
    if (!perk('rocket') && !r.rocketArmed) {
      // none left: say so, if you ever had some
      const it = rocketItem();
      if (it && save.cat.owned[it.id]) { sound.tap(0.3); hud.roundPop(0.12, 0.84, 'NO ROCKETS LEFT', 'order more from the catalogue', false); }
      return;
    }
    r.rocketArmed = !r.rocketArmed;
    if (r.rocketArmed) {
      // the fuse is lit: it hisses and spits until you throw
      const k = r.rocketKind = rocketKind();
      r.fuse = sound.fuse();
      sound.tap(0.9);
      hud.callout({ title: ROCKETS[k].name, sub: 'FUSE LIT!', hold: 1.7,
        fine: `${['The biggest bang of the three.', 'Fast. It skips off the first thing it meets, then goes off.', 'It screams and corkscrews in, then crackles.'][k]} F again to pinch it out.` });
    } else { stopFuse(r); sound.tap(0.3); }
  }
  hud.onRocket = toggleRocket;
  addEventListener('keydown', (e) => {
    if ((e.key !== 'f' && e.key !== 'F') || e.repeat || e.ctrlKey || e.metaKey || e.altKey || g.paused || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
    if (g.round) { toggleRocket(); return; }
    // at the desk: the rockets say when they can be used
    const it = perk('rocket');
    if (!it || g.intro || g.introRising || g.away || g.statsOpen || hud.bookletOpen || room.editing) return;
    sound.tap(0.3); hud.prizeFx(it.id, 'no');
    prizePop(it, 'NOT YET', 'for a shooting round: fill the cap jar first', false);
  });
  // It leaves your hand: a flat path over the room from `from` to x1, y1 (pixels of the frame). kind: 0, 1, 2 as above.
  function launchRocket(r, kind, from, x1, y1) {
    const dur = (kind === 1 ? 0.3 : kind === 2 ? 1.05 : 0.5) * (perk('slingshot') ? 0.88 : 1);
    r.air.push({ kind, x0: from.x, y0: from.y, x1, y1, x: from.x, y: from.y, t: 0, dur, leg: 0, lift: kind === 1 ? 0.03 : 0.07, len0: 8.5, len1: 3.4, len: 8.5 * em(),
      ang: Math.atan2(y1 - from.y, x1 - from.x), knocked: null });
    sound.launch(kind, kind === 1 ? dur + 0.36 : dur);
    shake.add(0.25 * T.prizes.rocketShake);
    for (let i = 0; i < 12; i++) fx.sputter(from.x, from.y, em() * 1.4, 2);     // it leaves in a spit of sparks
  }
  // every frame of a round: the rockets in the air, their smoke, the shake as they go
  function updateRockets(r, dt) {
    if (!r.air.length) return;
    const s = em();
    for (const f of r.air.slice()) {
      f.t += dt;
      const k = clamp(f.t / f.dur, 0, 1), e = f.kind === 1 ? k : Math.pow(k, 1.25);
      const dx = f.x1 - f.x0, dy = f.y1 - f.y0, d = Math.hypot(dx, dy) || 1;
      let x = f.x0 + dx * e, y = f.y0 + dy * e - Math.sin(k * Math.PI) * f.lift * H();
      if (f.kind === 2) {
        // the screamer corkscrews in, tighter as it gets there
        const a = k * Math.PI * 7, w = 0.055 * H() * (1 - k * k);
        x += -dy / d * Math.sin(a) * w; y += dx / d * Math.sin(a) * w + Math.cos(a) * w * 0.35;
      }
      if (Math.hypot(x - f.x, y - f.y) > 0.5) f.ang = Math.atan2(y - f.y, x - f.x);
      f.x = x; f.y = y;
      f.len = (f.len0 + (f.len1 - f.len0) * e) * s;
      const hx = Math.cos(f.ang), hy = Math.sin(f.ang);
      fx.trail(x - hx * f.len * 0.5, y - hy * f.len * 0.5, hx, hy, Math.max(s * 0.9, f.len * 0.17), f.kind);
      shake.trauma = Math.max(shake.trauma, 0.3 * T.prizes.rocketShake);
      if (k >= 1) { f.done = true; if (f.kind === 1 && !f.leg) bounceRocket(r, f); else burstRocket(r, f); }
      else fx.draws.push((c, L) => L.rocket(c, f.x, f.y, f.ang, f.len, f.kind, true));
    }
    r.air = r.air.filter((f) => !f.done);
  }
  // ROCKET FUEL meets something and skips off it: on to the nearest thing still standing (or just onward), then it goes off
  function bounceRocket(r, f) {
    const A = backdrop.aspect, p = backdrop.toPlate(f.x1 / W(), f.y1 / H());
    fx.knock(f.x1, f.y1, em());
    sound.thud(0.8); sound.play('tink', { gain: 0.5, rate: 0.8 });
    shake.add(0.2 * T.prizes.rocketShake);
    const t = targetAt(p.u, p.v);      // what it glanced off: it counts with the rest when the rocket goes off
    let best = null, bd = 0.42;
    for (const o of room.things) {
      if (o.broken || o === t) continue;
      const q = o.rect, cu = (q[0] + q[2]) / 2, cv = (q[1] + q[3]) / 2, d = Math.hypot((cu - p.u) * A, cv - p.v);
      if (d > 0.07 && d < bd) { bd = d; best = { u: cu, v: cv }; }
    }
    if (!best) { const dir = Math.sign(f.x1 - f.x0) || 1; best = { u: clamp(p.u + dir * 0.17 / A, 0.04, 0.96), v: clamp(p.v - 0.06, 0.05, 0.95) }; }
    const to = backdrop.toScreen(best.u, best.v);
    r.air.push({ ...f, done: false, leg: 1, knocked: t, x0: f.x1, y0: f.y1, x: f.x1, y: f.y1, x1: clamp(to.u, 0.02, 0.98) * W(), y1: clamp(to.v, 0.02, 0.98) * H(), t: 0, dur: 0.36, lift: 0.13, len0: f.len1, len1: f.len1 });
  }
  // It goes off: everything within reach is knocked into its broken state, each thing pays (more, the more of them
  // there are), and the room takes a while to get over it.
  function burstRocket(r, f) {
    const P = T.prizes, R = T.round, kind = f.kind, s = em(), z = backdrop.zoom || 1, A = backdrop.aspect;
    const su = clamp(f.x1 / W(), 0.005, 0.995), sv = clamp(f.y1 / H(), 0.005, 0.995), p = backdrop.toPlate(su, sv);
    const rad = rocketReach(kind), reach = rad * z * H(), power = kind === 0 ? 1.5 : kind === 2 ? 1.15 : 1;
    // what is within reach: how far the blast is from each thing's box
    const off = (q) => Math.hypot(Math.max(q[0] - p.u, 0, p.u - q[2]) * A, Math.max(q[1] - p.v, 0, p.v - q[3]));
    const found = new Map();
    for (const t of [...room.things, ...room.bg]) if (t.rect && off(t.rect) <= rad) found.set(t.id, t);
    if (f.knocked) found.set(f.knocked.id, f.knocked);
    const fly = r.fly, flyHit = !!fly && !fly.dead && Math.hypot(fromVf(fly.x) - f.x1, fly.y - f.y1) < reach;
    const hoop = perk('hoop'), hoopHit = !!hoop?.place && Math.hypot((p.u - hoop.place.x) * A, p.v - hoop.place.y) <= rad;
    // the bang: flash, shockwave, sparks, smoke, the boom, a beat of slow motion, the shake, and soot on the wall
    fx.burst(f.x1, f.y1, reach, { kind, power, flash: clamp(P.rocketFlash * (kind === 0 ? 0.7 : 0.5), 0, 0.8), s });   // (the whole screen whitens for a blink; the fireball does the rest)
    if (kind === 2) { fx.crackle(f.x1, f.y1, reach * 1.2, 1.6, 2, s); sound.crackle(1.6); }
    sound.boom(power); touch.buzz([70, 40, 120]);
    g.hitstop = P.rocketSlowMs / 1000 * (kind === 0 ? 1.3 : 1); g.hitScale = clamp(P.rocketSlow, 0.03, 1);
    shake.add(P.rocketShake * (kind === 0 ? 1.2 : 0.95));
    damage.scorch(p.u, p.v, rad * 0.85);     // soot on the wall, and a crack: for good (js/damage.js)
    r.lastBoomT = r.t; r.rockets = (r.rockets || 0) + 1;
    session.rockets = (session.rockets || 0) + 1;
    const pops = movers.blast(f.x1 / H(), f.y1 / H(), reach / H());      // every balloon in the blast goes, one after another
    const n = found.size + (flyHit ? 1 : 0) + (hoopHit ? 1 : 0) + pops.length;
    capWriter.did('rocket'); if (n >= 2) capWriter.did('double');
    let boxHit = '';
    if (!n) {
      r.combo = 0;
      hud.roundPop(su, clamp(sv, 0.22, 0.95), 'KABOOM!', 'and nothing near it', false, 'kaboom');
      hud.round({ combo: 0 });
      rocketAftermath(kind, boxHit);
      return;
    }
    r.hits++; r.combo++; r.bestCombo = Math.max(r.bestCombo, r.combo);
    g.stats.flingHits++;
    const mult = 1 + R.comboStep * Math.min(r.combo - 1, R.comboMax), chain = 1 + P.rocketChain * Math.min(n - 1, 8);
    const sl = perk('slingshot') ? P.slingPoints : 1;
    let total = 0, i = 0;
    save.targets ??= {};
    for (const t of found.values()) {
      const firstEver = !save.targets[t.kind], fresh = !r.hitIds.has(t.id);
      save.targets[t.kind] = (save.targets[t.kind] || 0) + 1;
      r.hitIds.add(t.id);
      const pts = Math.round(rp((t.points || 0) * mult * chain + (fresh ? R.newTargetBonus : 0) + (firstEver ? room.firstBonus : 0)) * sl);   // (the chain is on what the thing is worth, not on its bonuses)
      total += pts;
      const say = t.say || 'HIT!', q = t.rect, at = backdrop.toScreen((q[0] + q[2]) / 2, (q[1] + q[3]) / 2);
      const broke = room.hit(t, time);      // after the points: a broken thing is worth less from now on
      if (i < 5) setTimeout(() => { if (g.round === r && r.phase === 'play') playHit(t, broke); }, 70 + i * 80);
      if (t.kind === 'boombox') boxHit = broke ? 'broke' : 'hit';
      if (broke) { r.broke = (r.broke || 0) + 1; stamps.mark('things', t.id, 'thingsBroken', thingIds()); }
      stamps.emit('hit', { thing: t.kind, broke });
      // each one says what it paid, one after another, where it stands (a wall or the floor: by the blast)
      const wide = q[2] - q[0] > 0.3 || q[3] - q[1] > 0.3;
      const pu = clamp(wide ? su + rand(-0.07, 0.07) : at.u, 0.05, 0.95), pv = clamp(wide ? sv + rand(0.03, 0.1) : at.v, 0.14, 0.95);
      setTimeout(() => hud.roundPop(pu, pv, `+${pts}`, broke ? say : '', true, 'mini'), 240 + i * 95);
      i++;
    }
    if (flyHit) {
      fly.dead = true; fly.deadAt = r.t; r.flyHit = true; fly.buzz?.stop(); fly.buzz = null;
      stamps.emit('hit', { thing: 'fly', broke: false });
      const pts = Math.round(rp(R.flyPoints * mult * chain) * sl), fu = fromVf(fly.x) / W(), fv = fly.y / H();
      total += pts; sound.splat();
      setTimeout(() => hud.roundPop(fu, fv, `+${pts}`, 'SPLAT!', true, 'mini'), 240 + i++ * 95);
    }
    if (pops.length) total += payMovers(r, pops, mult * chain, true);
    if (hoopHit) total += Math.round(rp(P.hoopPoints * 0.5 * mult * chain) * sl);
    if (!save.taught.round) save.taught.round = true;
    r.points += total; g.points += total;
    hud.roundPop(su, clamp(sv - 0.03, 0.24, 0.95), `+${total.toLocaleString('en-US')}`,
      `KABOOM!  ${n} THING${n === 1 ? '' : 'S'}${n > 1 ? `  ×${+chain.toFixed(2)} CHAIN` : ''}${r.combo >= 2 ? `  ×${+mult.toFixed(2)} COMBO` : ''}`, true, 'kaboom');
    hud.round({ points: r.points, combo: r.combo });
    hud.setPoints(g.points, grandPoints(), total);
    setTimeout(() => sound.coin(true), 380);
    writeSave();
    rocketAftermath(kind, boxHit);
  }
  // afterwards: the lights flicker, the radio skips, and somebody outside noticed
  let outsideAt = -1e9;
  function rocketAftermath(kind, boxHit) {
    const P = T.prizes, now = performance.now();
    if (P.rocketFlash > 0) g.flick = { t: 0, amt: clamp(P.rocketFlash, 0, 1) * (kind === 0 ? 0.5 : 0.4) };
    if (boxHit) radio.knock(boxHit === 'broke'); else radio.skip();
    if (Math.random() < P.rocketOutside && now - outsideAt > 6000) { outsideAt = now; setTimeout(() => sound.outside(Math.random() < 0.5 ? 'alarm' : 'dog'), 900); }
  }
  // The slingshot's card: once, at the first quiet moment after it is yours, so you know what it is and what it changes.
  const deskIdle = () => !g.round && !room.editing && g.state === 'ready' && !g.swap && !g.drinking && !g.away && !g.runQueued && !g.statsOpen && !g.paused && !g.intro && !g.introRising
    && g.p < 0.001 && !mouse.down && performance.now() - g.readyAt > 600;
  const slingCardDue = () => !!catalogue.data && !save.cat.cards?.slingshot && !!perk('slingshot') && deskIdle() && !catalogue.landed();
  function showSlingCard() {
    const P = T.prizes, R = T.round, Z = holdZone(), pc = (x) => `${Math.round(x * 100)}%`, sec = (x) => `${x.toFixed(1)} s`;
    (save.cat.cards ||= {}).slingshot = 1; writeSave();
    g.statsOpen = true;
    bagOpen = false;
    hud.hideCallout();
    hud.showCard({
      kicker: 'NEW IN YOUR HAND',
      big: 'THE SLINGSHOT',
      stamp: 'EQUIPPED',
      rows: [
        Object.assign(['In every shooting round your caps go in its pouch, in place of the bare flick. Hold the button to pull back, let go to shoot.'], { wide: true }),
        Object.assign(['WHAT IT CHANGES', 'BARE HAND', 'SLINGSHOT'], { th: true }),
        ['Power zone: how long you can hold a steady aim', sec(Z.bare1 - Z.bare0), sec(Z.z1 - Z.z0)],
        ['Time to pull back to full power', sec(Z.bare0), sec(Z.z0)],
        ['How much your aim wanders', '100%', pc(P.slingSway)],
        ['Time a shot takes to get there', '100%', pc(P.slingSpeed)],
        ['Points for a hit', '×1', `×${+P.slingPoints.toFixed(2)}`],
        ['Where the shot will go', 'a guess', 'dotted line'],
      ],
      fine: 'It is always on: nothing to switch. Watch the green POWER ZONE on the gauge at the right of a round.',
      button: 'GOT IT ▶',
      onContinue: () => { g.statsOpen = false; if (g.state === 'ready') g.readyAt = performance.now(); hintForState(); },
    });
    sound.win();
  }
  // ----- every frame: where each prize is on the screen, and what state it is in -----
  // What one prize is up to. n, tag: its little badge and its line when it sits on the desk. chip, note, bagCls: the
  // same in the backpack (the chip under it, the last line of its tooltip). want: it is asking for you right now.
  function prizeState(it, now) {
    const P = T.prizes, kind = it.effect?.kind, type = it.effect?.type, cls = [], bag = [];
    const uses = it.effect?.uses ? catalogue.uses(it.id) : 0;
    let n = it.effect?.uses ? `×${uses}` : '', tag = it.name, chip = n, note = it.effect?.uses ? `${uses} left` : '', want = false, pet = null;
    if (kind === 'calm') {
      const wait = P.ballCooldown - (now - ballAt) / 1000;
      if (wait > 0) { cls.push('cool', 'alt'); bag.push('cool'); tag = `resting: ${Math.ceil(wait)} s`; chip = `${Math.ceil(wait)} s`; note = `Resting: ready again in ${Math.ceil(wait)} s`; }
      else { tag = 'STRESS BALL: click to squeeze'; chip = 'READY'; note = 'Ready: click to squeeze'; want = ballReady; }
    } else if (kind === 'pet') {
      pet = petNow();
      if (pet.sulk) { cls.push('sulk'); bag.push('cool'); n = '…'; chip = 'SULKING'; tag = `sulking: no points for ${pet.sulk} more bottle${pet.sulk === 1 ? '' : 's'}`; note = `Sulking: no points for ${pet.sulk} more bottle${pet.sulk === 1 ? '' : 's'}`; }
      else if (pet.happy) { cls.push('happy'); bag.push('happy'); n = chip = '♥'; tag = `happy for ${pet.left} more bottle${pet.left === 1 ? '' : 's'}`; note = `Happy for ${pet.left} more bottle${pet.left === 1 ? '' : 's'}`; }
      else {
        // peckish, hungry or playing dead. While you hold a losing cap up it asks for that one (and stays bright on a phone, where the other desk things fade)
        const hold = g.state === 'inspect' && isLoser(g.inspect) && !g.grab, jar = petCanEatFromJar();
        const how = jar ? 'click it to feed it a cap from the jar' : 'click it while you hold a losing cap';
        if (pet.stage === 2) { cls.push('peckish'); n = '?'; chip = 'PECKISH'; tag = `peckish: ${how}`; note = `Peckish (it still pays): ${how}`; }
        else if (pet.stage === 3) { cls.push('hungry', 'alt'); bag.push('want'); n = '!'; chip = 'HUNGRY'; want = true; tag = `hungry: ${how}`; note = `Hungry (no points): ${how}`; }
        else { cls.push('hungry', 'alt', 'dying'); bag.push('want'); n = '!'; chip = 'R.I.P.?'; want = true; tag = `it has stopped moving: ${how}`; note = `It has stopped moving. A losing cap might help: ${how}`; }
        if (hold) { cls.push('feedme'); tag = 'FEED ME! click me'; }
      }
    } else if (kind === 'fortune') { tag = 'FORTUNE BALL: click to shake'; note = 'Click to shake it'; }
    else if (kind === 'headphones') {
      if (save.cat.phonesOff) { cls.push('cool'); bag.push('cool'); tag = 'HEADPHONES: click to put on'; chip = 'OFF'; note = 'Off: click to put them on'; }
      else { n = chip = 'ON'; tag = 'HEADPHONES ON: click to take off'; note = 'On: click to take them off'; }
    } else if (kind === 'antacid') {
      const full = g.full >= P.antacidMin;
      tag = 'ANTACIDS: click to take one'; note = `${uses} left · ${full ? 'you are full: click to take one' : 'for when you are full'}`;
      want = full && uses > 0; if (want) bag.push('want');
    } else if (kind === 'bucket') note = `${uses} left · it works by itself, if you leave it too late`;
    else if (kind === 'rocket') note = `${uses} left · next: ${ROCKETS[rocketKind()].name} · F in a shooting round`;
    else if (type === 'weapon') {
      const w = arsenal.bagNote(kind);
      if (w) { chip = w.chip; note = w.note; tag = it.name; bag.push('equipped'); }
    }
    else if (type === 'passive') {
      tag = `${it.name}: always on`; chip = 'EQUIPPED'; bag.push('equipped');
      note = kind === 'popWindow' ? 'EQUIPPED: working on every bottle' : kind === 'slingshot' ? 'EQUIPPED: in your hand in every shooting round' : 'EQUIPPED: always working';
    }
    return { n, tag, cls, chip, note, want, pet, bagCls: bag.join(' ') };
  }
  // The backpack holds what you use up and what is simply working: rockets, antacids, the bucket, the slingshot, the
  // wrist brace. The ones you use up come first, in catalogue order, then the ones that are EQUIPPED. That order is
  // their number keys. (The toys are not in it: they stand on the desk, see prizeAt.) Nothing to hold: no backpack.
  function bagItems() {
    if (!catalogue.data) return [];
    const near = catalogue.ownedItems().filter((it) => it.place && !it.place.far && !it.place.desk);
    const usable = near.filter((it) => it.effect?.type === 'consumable');
    return [...usable, ...near.filter((it) => !usable.includes(it))];
  }
  function setBag(open) {
    if (bagOpen === open) return;
    bagOpen = open;
    sound.unlock(); sound.zip(open);
    if (open) { ballReady = false; hud.catTip(false); }
  }
  function useBagItem(it) {
    if (!it) return;
    clickPrize(it);
    if (it.effect?.kind === 'fortune') setBag(false);     // (so its answer, by the ball, is not behind the open backpack)
  }
  // I opens and shuts it. While it is open the number keys use the things in it (shut, they still pick your next
  // bottle), and Esc shuts it. (capture: so the keys do not also reach the six-pack or the settings menu)
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('.lil-gui, input, textarea, select')) return;
    if (e.key === 'i' || e.key === 'I') { if (bagShown && prizesFree()) setBag(!bagOpen); return; }
    if (!bagOpen) return;
    if (e.key === 'Escape') { setBag(false); e.stopImmediatePropagation(); }
    else if (/^[1-9]$/.test(e.key)) { e.stopImmediatePropagation(); useBagItem(bagList[+e.key - 1]); }
  }, true);
  function updatePrizes() {
    const now = performance.now(), P = T.prizes, r = g.round;
    const gone = g.intro || g.introRising || g.away || room.editing;
    const inRound = roundK > 0.01;
    const hot = prizeUnder();
    const list = [], states = new Map();
    // has the stress ball had its rest? (the backpack's badge says so until you look)
    const cooling = P.ballCooldown - (now - ballAt) / 1000 > 0;
    if (ballCooling && !cooling) ballReady = true;
    ballCooling = cooling;
    bagList = !gone && !inRound ? bagItems() : [];
    toyRow = catalogue.data ? catalogue.ownedItems().filter((it) => it.place?.desk).map((it) => it.id) : [];
    // On a phone the jar stands where the opener's handle and the bottle in your hand are. So it is out of the way
    // from the moment the next bottle starts up into your hand until its cap is off, and back then: for the cap to be
    // read, tossed in and counted, and while you drink and pick the next bottle. (It used to stay out for two seconds
    // after a cap went in, which ran on into the next bottle and sat on the opener for a quick player.) The one time
    // it shows with a bottle up: the pet has just eaten a cap out of it, and no finger is on the glass.
    const bottleUp = g.state === 'ready' || g.state === 'hooked' || (g.state === 'waiting' && !!g.swap);
    const jarAside = phoneUI() && T.touch.jarAside && bottleUp && !(time <= jarShowUntil && !mouse.down && g.state !== 'hooked');
    hud.jarTarget(roundReady() && !gone ? (jarNudge() ? 'nudge' : 'on') : 'off');
    if (hud.momUp) { const m = backdrop.toScreen(T.damage.noteU, T.damage.noteV); hud.momAt(clamp(m.u, 0.1, 0.9), clamp(m.v, 0.14, 0.8)); }
    hud.jarAt(T.round.enabled && !gone ? (upright ? { u: T.upright.jarX, v: T.upright.jarY, size: T.upright.jarSize } : phoneUI() ? { u: T.touch.jarX, v: T.touch.jarY, size: T.touch.jarSize } : { u: T.jar.x, v: T.jar.y, size: T.jar.size }) : null, jarAside);
    bagShown = bagList.length > 0;
    if (bagOpen && (!bagShown || !prizesFree())) bagOpen = false;
    const inBag = new Set(bagList.map((it) => it.id));
    if (!gone && catalogue.data) for (const it of catalogue.ownedItems()) {
      if (!it.place) continue;
      const far = !!it.place.far;
      if (inRound && !far) continue;          // the desk is out of sight in a round
      const st = prizeState(it, now);
      states.set(it.id, st);
      // the pet: its screen, and its noises when it wants a cap
      if (st.pet) petLive(it, st.pet);
      if (inBag.has(it.id)) continue;
      const a = prizeAt(it), cls = [far ? 'far' : 'near', ...st.cls];
      if (it.place.desk) cls.push('desk');
      if (!inRound && !far) cls.push('click');
      if (hot?.id === it.id) cls.push('hot');
      const sp = room.sprites?.[it.id]?.states;
      list.push({ id: it.id, icon: it.icon, pic: it.picture || null, art: sp?.intact?.file ? [sp.intact.file, sp.broken?.file || ''] : null, u: a.u, v: a.v, size: (it.place.size || 1) * (far ? (backdrop.zoom || 1) : it.place.desk ? T.toys.size * (upright ? T.upright.toySize : phoneUI() ? T.touch.toySize : 1) * (T.toys.stagger && toyRow.indexOf(it.id) % 2 ? 0.9 : 1) : 1), blur: far ? 1 - clamp(roundK, 0, 1) : 0, cls: cls.join(' '), n: st.n, tag: st.tag });
    }
    // the cassettes you own are counted on the RADIO button (they no longer lie by the boom box: T.tapes.pile brings that back);
    // one that is still on its way in a toast is not counted yet
    const pn = cassettes.count - tapesWaiting() - tapesFlying, pileP = pn > 0 && !gone && T.tapes.pile ? pilePoint() : null;
    if (pileP) {
      const top = cassettes.newest;
      list.push({ id: `_tapes-${pn}-${top.id}`, html: casHtml(top), u: pileP.u, v: pileP.v, size: T.tapes.pileSize * (backdrop.zoom || 1), blur: 1 - clamp(roundK, 0, 1),
        cls: `far pile n${Math.min(3, pn)}`, n: pn > 1 ? `×${pn}` : '', tag: '' });
    }
    hud.prizes(list);
    hud.setTapes(Math.max(0, pn), cassettes.total, !gone && (g.count >= 1 || cassettes.count > 0 || !!g.radioEarly), radio.player.mute || radio.player.vol <= 0);
    if (bagShown) {
      const items = bagList.map((it) => { const st = states.get(it.id) || prizeState(it, now); return { id: it.id, icon: it.icon, pic: it.picture || null, name: it.name, does: it.does || '', note: st.note, chip: st.chip, cls: st.bagCls, want: st.want }; });
      hud.bag({ u: upright ? T.upright.bagX : small(T.bag.x, T.touch.bagX), peek: upright ? T.upright.bagPeek : T.bag.peek, size: upright ? T.upright.bagSize : small(T.bag.size, T.touch.bagSize), fan: upright ? T.upright.bagFan : 1, cols: upright ? 4 : 3, center: upright, open: bagOpen, hot: mouse.inside && prizesFree() ? hud.bagHit(mouse.x, mouse.y) : null, badge: items.filter((x) => x.want).length, items });
    } else hud.bag(null);
    const bucket = gone || bagOpen ? null : perk('bucket');      // (not while the backpack is open: the bucket itself is out then)
    hud.bucketCover(bucket ? bucket.picture || 'prizes/bucket.webp' : '');
    const rk = perk('rocket'), kind = r?.rocketArmed ? r.rocketKind || 0 : rocketKind();
    hud.rocket({ on: !!r && r.phase === 'play' && (!!rk || r.rocketArmed), n: rk ? catalogue.uses(rk.id) : 0, armed: !!r?.rocketArmed, name: ROCKETS[kind].name, color: ROCKETS[kind].body });
  }

  // ---------- cassette singles and the tape deck ----------
  // Every full song is a cassette (js/cassettes.js keeps score). Open enough bottles of a brand and its single is yours;
  // a rare cap gives a random one. It arrives as a slam like a stamp, then lies by the boom box. Click the boom box (or
  // press T) for the tape deck (js/tapedeck.js): pick a cassette and the radio plays that song in full, then carries on.
  const boomBox = () => room.things.find((t) => t.kind === 'boombox') || null;    // the one the radio plays from
  function pilePoint() { const b = boomBox(); if (!b) return null; const r = b.rect; return backdrop.toScreen(r[0] + T.tapes.pileX, r[3] + T.tapes.pileY); }
  function earnTape(c, how = 'brand', quiet = false) {
    if (how === 'brand') capWriter.did('tape');
    (session.tapes ||= []).push(c.name);
    if (!quiet) stampQueue.push({ tape: c, how });
    stamps.set('cassettes', cassettes.count);
    writeSave(); logSoon();
  }
  // the slam, as for a stamp, with the cassette on it: it flies off to the RADIO button, which hops as it lands
  let tapesFlying = 0;        // slams on the screen right now: their cassettes have not reached the RADIO button yet
  function slamTape(c, how) {
    const S = T.stamps;
    tapesFlying++;
    hud.stampSlam({ name: c.name, cls: 'tapeToast', head: how === 'cap' ? 'A CASSETTE, FROM A LUCKY CAP!' : 'NEW CASSETTE SINGLE!', badge: casHtml(c),
      line: say(`${cassettes.count - tapesWaiting() - tapesFlying + 1} OF ${cassettes.total} · PRESS RADIO TO PLAY IT${touch.on ? '' : ' (T)'}`), hold: S.hold + 0.6, size: S.size, y: S.y,
      onLand: () => shake.add(S.shake),
      to: () => { const b = $('tapeBtn'), r = b?.getBoundingClientRect(); return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; },
      onArrive: () => { tapesFlying = Math.max(0, tapesFlying - 1); sound.play('clunk', { gain: 0.4, rate: 1.4 }); hud.tapeBump(); } });
    sound.stamp(SLAM_MS / 1000 - 0.01);
  }
  // is the mouse on the boom box or its cassettes, with nothing in front that a click would go to instead?
  function deckUnder() {
    return false;      // (UI pass 1: nothing attached to the room is a button in the desk view. RADIO in the button row, or T.)
    if (catBusy() || !mouse.inside) return false;
    if (g.state === 'landed' && capUnderMouse()) return false;
    if (g.bottle?.group.visible && bottleIsHeld(g.bottle) && bottleUnder(mouse.x, mouse.y, 0.2) != null) return false;
    if (bagOver()) return false;
    const hit = hud.prizeHit(mouse.x, mouse.y);
    if (hit) return String(hit).startsWith('_tapes');
    const b = boomBox(), p = backdrop.toPlate(mouse.x / W(), mouse.y / H());
    if (!b) return false;
    if (b.inBox(p.u, p.v)) return true;
    if (!touch.on) return false;
    // under a finger the boom box (small, at the back of the desk) has a margin all round, so it is about 44 pixels to hit
    const m = touch.minHit * 0.3;
    return [[m, 0], [-m, 0], [0, m], [0, -m], [m, m], [-m, m], [m, -m], [-m, -m]].some(([dx, dy]) => { const q = backdrop.toPlate((mouse.x + dx) / W(), (mouse.y + dy) / H()); return b.inBox(q.u, q.v); });
  }
  // POWER on the tape deck: the boom box off, or on again (the same switch as the radio's mute)
  function setRadioPower(on) {
    radio.setMute(!on);
    hud.setMusic(radio.player.vol, radio.player.mute);
    sound.play('clunk', { gain: 0.5, rate: on ? 1.5 : 1.1 }) || sound.tap(0.5);
    session.radioOff = (session.radioOff || 0) + (on ? 0 : 1);
  }
  const deck = new TapeDeck($('hud'), {
    words: (s) => say(s),
    onPower: () => setRadioPower(radio.player.mute || radio.player.vol <= 0),
    model: () => {
      const tp = radio.tape, c = tp && cassettes.list.find((x) => x.key === tp.key);
      const hp = catalogue.data ? catalogue.everyItem().find((it) => it.effect?.kind === 'headphones') : null;
      return { need: cassettes.need, power: !radio.player.mute && radio.player.vol > 0, tapes: cassettes.list.map((x) => ({ ...x, own: cassettes.has(x.id), ...cassettes.progress(x) })), now: c ? { ...c, t: tp.t, dur: tp.dur, loading: tp.loading } : null,
        phones: hp ? { own: !!catalogue.owned(hp.id), on: !!catalogue.owned(hp.id) && !save.cat.phonesOff, price: hp.price, status: catalogue.status(hp.id) } : null };
    },
    onPlay: (id) => {
      const c = cassettes.get(id);
      if (!c || !cassettes.has(id)) return;
      sound.unlock();
      sound.play('clunk', { gain: 0.5, rate: 1.25 });
      if (radio.player.mute || radio.player.vol <= 0) { radio.setMute(false); hud.setMusic(radio.player.vol, radio.player.mute); }      // a cassette goes in: it is on
      radio.playTape(c.key);
      session.tapePlays = (session.tapePlays || 0) + 1; logSoon();
    },
    onRadio: () => { if (radio.stopTape()) sound.tap(0.6); },
    onPhones: () => { if (!togglePhones()) sound.tap(0.3); },
    onLocked: () => sound.tap(0.3),
    onClose: () => { g.paused = false; writeSave(); if (g.state === 'ready') g.readyAt = performance.now(); hintForState(); },
  });
  function openDeck() {
    if (deck.isOpen || catView.isOpen || hud.settingsOpen || catBusy() || mouse.down) return false;
    sound.unlock();
    g.paused = 'deck';           // the game waits; the radio does not (see tick)
    hud.catTip(false);
    save.tapes.opens = (save.tapes.opens || 0) + 1;
    deck.open();
    sound.play('clunk', { gain: 0.45, rate: 1.5 });
    return true;
  }
  addEventListener('keydown', (e) => {
    if ((e.key === 't' || e.key === 'T') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target?.closest?.('.lil-gui, input, textarea')) openDeck();
    if ((e.key === 'v' || e.key === 'V') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target?.closest?.('.lil-gui, input, textarea') && hud.el.vaultBtn.classList.contains('shown')) { if (vaultView.isOpen) vaultView.close(); else if (prizesFree()) openVault(); }
  });

  // ---------- the radio and the room tone ----------
  // The room tone starts once the game has (the first click, past the opening ad). The music waits for the first
  // bottle of the visit: none of it is fetched before that cap is off, so it is no part of getting to the first bottle.
  // (Playing a cassette from the tape deck starts it sooner: you asked for it.)
  let radioOn = false, toneOn = false;
  function updateRadio(realDt) {
    writerTick();
    if (!toneOn) {
      if (sound.ctx.state !== 'running' || (g.intro && !g.introAd)) return;
      toneOn = true;
      roomTone.start();
    }
    if (!radioOn && (g.count >= 1 || radio.started || g.radioEarly)) { radioOn = true; radio.start(); }       // (radioEarly: it came in with the opening ad)
    const box = room.things.find((t) => t.kind === 'boombox');   // it plays from the first boom box in the room
    if (box) radio.boomboxX = box.d.x;
    // the headphones from the catalogue: on your head unless you have put them down (click them on the desk)
    const ph = !!perk('headphones') && !save.cat.phonesOff;
    radio.phones = ph;
    if (roomTone.phones !== (ph && !radio.away)) { roomTone.phones = ph && !radio.away; roomTone._levels(0.3); }
    radio.update(); roomTone.update(realDt);
    updateListen(realDt);
  }
  // A cassette heard from its start to its end, with the boom box on all the way, is worth a stamp (the event "song"
  // in config/achievements.json). Going back to the radio, another cassette or the power switch starts the count again.
  let heard = null;      // { key, t: seconds of it you heard, dur, at: where the tape is }
  function updateListen(realDt) {
    const tp = radio.tape;
    if (tp && !tp.loading && tp.dur > 0) {
      if (!heard || heard.key !== tp.key || tp.t < heard.at - 1) heard = { key: tp.key, t: 0, dur: tp.dur, at: tp.t, from: tp.t };
      if (!radio.player.mute && radio.player.vol > 0) heard.t += Math.max(0, tp.t - heard.at);
      heard.at = tp.t; heard.dur = tp.dur;
      if (!heard.done && heard.from < 3 && heard.at >= heard.dur - 1.5 && heard.t >= heard.dur * 0.9) {
        heard.done = true;
        session.songsHeard = (session.songsHeard || 0) + 1;
        stamps.emit('song', { tape: tp.key.split('/').pop().replace(/\.[a-z0-9]+$/i, '') });
        writeSave(); logSoon();
      }
    } else if (!tp) heard = null;
  }
  // the radio's mute (the sticker under the cash tag, or M)
  hud.setMusic(radio.player.vol, radio.player.mute);
  hud.onMusic = (o) => {
    sound.unlock();
    if (o.mute === 'toggle') radio.setMute(!radio.player.mute); else if (o.vol != null) radio.setVolume(o.vol);
    hud.setMusic(radio.player.vol, radio.player.mute);
  };

  // ---------- the settings menu (Esc, or the gear on the HUD) ----------
  // The player's own settings: kept in the browser under their own key, so Start over and Reset progress leave them
  // alone. Each is 0..1 on top of the tuned value (1 = as tuned). The radio keeps its own two (radio.player).
  const PREFS_KEY = 'pda.settings';
  const AIMS = ['look', 'turn', 'tilt'];
  const prefs = { master: 1, tone: 1, shake: 1 };
  try { const p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); for (const k of Object.keys(prefs)) if (typeof p[k] === 'number' && isFinite(p[k])) prefs[k] = clamp(p[k], 0, 1); if (p.buzz === false) touch.buzzOn = false; if (AIMS.includes(p.aim)) prefs.aim = p.aim; } catch { /* private mode */ }
  const keepPrefs = () => { try { localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, buzz: touch.buzzOn })); } catch { /* private mode */ } };
  const loud = (v) => v * v;      // a volume slider's travel to loudness: halfway sounds about half as loud
  function applyPrefs() {
    sound.userVolume = loud(prefs.master);
    sound.master.gain.value = T.sound.master * sound.userVolume;
    roomTone.player = loud(prefs.tone); roomTone._levels(0.05);
  }
  applyPrefs();
  const canFull = () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;
  const settingsNow = () => ({ ...prefs, aim: aimMode(), music: radio.player.vol, mute: radio.player.mute, full: !!document.fullscreenElement, canFull: canFull(), buzz: touch.buzzOn, canBuzz: touch.on && touch.canBuzz });
  // The game waits while the menu is open (see tick). Not during the opening ad or a bathroom run (both run on their own
  // clocks), nor with the mouse button down (a lever or a throw is in progress and would be left hanging).
  function openSettings() {
    if (hud.settingsOpen || catView.isOpen || deck.isOpen || g.intro || g.introRising || g.away || room.editing || mouse.down || g.state === 'hooked' || g.grip) return;
    sound.unlock();
    g.paused = true;
    hud.settings(settingsNow());
  }
  hud.onGear = openSettings;
  hud.onSettingsClosed = () => { feedback.close(); feedback.closeFlyer(); g.paused = false; logSoon(); };

  // ---------- the early prototype: the feedback card and the coming-soon flyer (js/feedback.js) ----------
  // Both open over the settings menu (so the game waits behind them) and go back to it.
  let stripOverT = 0;
  const feedback = new Feedback($('hud'), {
    touch: () => touch.on || document.documentElement.classList.contains('touch'),
    info: () => ({ device: touch.on || document.documentElement.classList.contains('touch') ? 'phone or tablet (touch)' : 'desktop (mouse)', bottles: everOpened(), act: capWriter.act,
      extra: [`CASH CARD (each time it went out of sight or came back, newest last):`, ...(cashDiary.length ? cashDiary : ['(nothing yet)'])] }),
    // (the thank-you goes in the message strip, which shows over the cards for as long as it is up)
    say: (text) => { hud.say('thanks', text, 2, 7); hud.el.strip.classList.add('over'); clearTimeout(stripOverT); stripOverT = setTimeout(() => hud.el.strip.classList.remove('over'), 7000); },
    sound: (k) => (k === 'stamp' ? sound.stamp(0) : k === 'cap' ? sound.capTap(0.5) : k === 'nope' ? sound.beep(false, 0.5) : sound.tap(0.5)),
    onSent: () => { capWriter.did('survey'); writeSave(); },      // (the cap writer takes it personally: config/capwriter.json, survey-sent)
  });
  function openFeedback(tab = 'tell', flyer = false) {
    if (!hud.settingsOpen) openSettings();
    if (!hud.settingsOpen) return false;
    if (flyer) feedback.openFlyer(); else feedback.open(tab);
    return true;
  }
  hud.onFeedback = () => openFeedback('tell');
  hud.onRoadmap = () => openFeedback('', true);
  hud.onSetting = (k, v) => {
    if (k === 'music') { radio.setVolume(v); hud.setMusic(radio.player.vol, radio.player.mute); }
    else if (k === 'mute') { radio.setMute(v); hud.setMusic(radio.player.vol, radio.player.mute); }
    else if (k === 'full') { (v ? document.documentElement.requestFullscreen() : document.exitFullscreen())?.catch?.(() => hud.setSettings({ full: !!document.fullscreenElement })); }
    else if (k === 'buzz') { touch.buzzOn = !!v; keepPrefs(); touch.buzz(30); }
    else if (k === 'aim') setAim(v);
    else if (k in prefs) {
      prefs[k] = clamp(v, 0, 1);
      keepPrefs();
      applyPrefs();
      if (k === 'shake') shake.add(0.3);      // so you can see what you chose
    }
  };
  hud.onStartOver = () => resetProgress(true);
  document.addEventListener('fullscreenchange', () => { if (hud.settingsOpen) hud.setSettings({ full: !!document.fullscreenElement }); });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    openSettings();
  });
  addEventListener('keydown', (e) => {
    if ((e.key === 'm' || e.key === 'M') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target?.closest?.('.lil-gui, textarea')) hud.onMusic({ mute: 'toggle' });
  });

  function frame() {
    const nowT = performance.now(); const realDt = stepDt || Math.min((nowT - lastT) / 1000, 1 / 20); lastT = nowT;
    updateQuality(nowT);
    if (vaultView.isOpen && !turned()) {
      // the Display Vault is up: the game waits behind it, and the same renderer draws the showcase instead of the room
      updateRadio(realDt);
      vaultView.frame(realDt);
      return;
    }
    if (turnAt) {
      // the screen turned round: a round waits until the new layout is in place, with a word to say so
      if (g.round && g.round.phase === 'play') { turnHoldUntil = turnAt + T.upright.turnHold * 1000; mouse.down = false; g.round.pressing = false; g.round.drag = null; hud.callout({ title: 'HANG ON', sub: 'TURNING THE ROOM ROUND', win: false, hold: T.upright.turnHold }); }
      turnAt = 0;
      turnSeen();
    }
    if (upright && !save.upright && !g.intro && !g.away && g.state === 'ready') { save.upright = 1; capWriter.did('turn:upright', null, 8); writeSave(); }      // the first time it is played upright
    if (g.paused || turned()) {
      // the settings menu is open: nothing moves but the radio (so you can hear the volume you are setting) and the shake
      // (and for a moment after the phone is turned round in a round: T.upright.turnHold)
      updateRadio(realDt);
      stopFuse(g.round);          // (a lit fuse does not hiss through the menu: it picks up again after)
      shake.update(realDt, T.feel.shake * prefs.shake);
      renderer.render(scene, camera);
      return;
    }
    // a slowdown: the beat at a pop, or the longer one when a rocket goes off (g.hitScale: how slow, for that one)
    if (g.hitstop > 0) { g.hitstop -= realDt; g.timeScale = g.hitScale || T.feel.hitstopScale; if (g.hitstop <= 0) g.hitScale = 0; }
    else g.timeScale += (1 - g.timeScale) * (1 - Math.exp(-realDt * 14));
    const dt = realDt * g.timeScale;
    time += dt;
    if (g.flick) {
      // after a rocket the room lights dip three times in a little over a second (slow and soft: it must never strobe)
      const f = g.flick, tt = (f.t += realDt) - 0.3;
      backdrop.flick = tt < 0 || tt > 1.3 ? 1 : 1 - f.amt * (1 - tt / 1.3) * Math.pow(Math.sin(tt * Math.PI * 2.3), 2);
      if (tt > 1.3) g.flick = null;
    }

    if (g.tapItem || g.catPress) updateTouchTip();
    updateCamera();
    updateLights();
    updateBeat();
    const jj = jitter() * shakeNow();
    handShake.update(dt, jj, T.feel.jitterErratic);
    bottleShake.update(dt, jj, T.feel.jitterErratic);
    g.tapKick = (g.tapKick || 0) * Math.exp(-dt * 16);
    g.missCool = (g.missCool || 0) - dt;
    if (!g.swap && bottleIsHeld(g.bottle)) {
      poseBottle(g.bottle);
      // the bottle hand shakes too: it moves and tips
      const bg = g.bottle.group;
      const sk = shakeSeen();
      bg.position.x += bottleShake.ox * sk; bg.position.y += bottleShake.oy * sk;
      bg.rotation.z += bottleShake.ox * 0.05 * sk; bg.rotation.x += bottleShake.oy * 0.03 * sk;
      bg.position.y -= 0.45 * g.tapKick;   // a tap knocks it down a touch
    }
    if (bottleIsHeld(g.bottle)) g.bottle.face(camera.position);   // the front label faces you
    updatePutDown(g.bottle, dt);
    updateLever(dt);
    updateTwist(dt);
    updateArrows(realDt);
    updateOpener(dt);
    updateDing(dt);
    updateShaken(dt);
    updateKeep();
    updateBeatRing();
    updateFlash(realDt);
    updateTeach();
    updatePackPanel(realDt);
    updateUiState();
    session.peak = Math.max(session.peak, bpm());
    // caffeine wears off (real time, so a break cools you down)
    g.caffeine *= Math.pow(0.5, realDt / Math.max(1, T.feel.caffeineHalfLife));
    g.full *= Math.pow(0.5, realDt / Math.max(1, T.feel.fullHalfLife));
    // really full: burps sneak out at random
    if (Math.random() < overFull() * T.sound.fullBurpsPerMin / 60 * realDt && sound.burp()) setTimeout(burpJolt, 120);
    hud.setHeart(bpm(), jitter(), T.feel.heartShowBpm);
    updateBladder(realDt);
    updateStamps(realDt);
    updateCatalogue();
    updatePrizes();
    updateRadio(realDt);
    sound.setHeartIntensity(smooth(clamp((bpm() - T.sound.heartFrom) / Math.max(1, T.sound.heartFull - T.sound.heartFrom), 0, 1)));
    updateFlying(dt);
    updateInspect(dt);
    const aimed = updateAim();
    const aimedR = updateRound(dt);
    setAimHighlight(aimed || aimedR, realDt);
    // (a round can start while you are still drinking or the next bottle is on its way up: they wait behind it, out of
    // sight, and carry on when it is over)
    if (!g.round) { updateSwap(dt); updateArrival(dt); }
    if (slingCardDue()) showSlingCard();
    // SHOOT! was tapped: the round starts as soon as nothing is in the way (roundCanStart); a cap you were reading when
    // you tapped it is put away first (a loser into the jar: one more throw)
    if (g.roundQueued && g.shootPut && g.state === 'inspect' && !g.grab && !settling()) { g.shootPut = false; startPutDown(); }
    if (g.roundQueued && roundCanStart()) startRound();
    g.bottle.update(dt);
    g.bottle.foamHead.update(dt, MOUTH_R, g.bottle);
    if (!g.round) updateDrink(dt);
    if (g.drinking && g.drinking !== g.bottle) { g.drinking.update(dt); g.drinking.foamHead.update(dt, MOUTH_R, g.drinking); }
    foam.update(dt);
    fx.render(dt, realDt);
    shake.update(realDt, T.feel.shake * prefs.shake);
    renderer.render(scene, camera);
  }
  // (tests: PDA.debug.run(seconds) plays the game on without waiting for the screen: a hidden tab draws a few frames a second)
  let stepDt = 0;
  function tick() { frame(); requestAnimationFrame(tick); }

  // swap the cap on the bottle in your hand for a freshly rolled (or chosen) one
  function reprintCap() {
    if (g.state !== 'ready' || g.swap || !g.cap || g.p > 0.001) return false;
    const b = g.bottle;
    b.capSeat.remove(g.cap.group); g.cap.dispose();
    const { cap, entry, lines, queued } = newCapFor(g.count + 1, b.type);
    b.entry = entry; b.capLines = lines; b.capQueued = queued;
    b.capSeat.add(cap.group);
    g.cap = cap;
    return true;
  }
  const editor = new RoomEditor(room, backdrop, { canvas, frame: frameEl, setHint: (s) => setHint(s), onExit: () => hintForState(), canEdit: () => !g.round && !g.away && !g.intro && !g.introRising });
  const guiHooks = {
    // tests: play the game on by this many seconds in one go (see stepDt)
    run: (seconds = 1, step = 1 / 60) => { const n = Math.max(1, Math.round(seconds / step)); stepDt = step; try { for (let i = 0; i < n; i++) frame(); } finally { stepDt = 0; lastT = performance.now(); } return n; },
    quality: () => quality, setQuality: (n) => { quality.pinned = true; return setQuality(n); }, resize,
    newBottle: () => {
      if (g.swap || g.drinking || g.statsOpen || g.choosing || g.state === 'hooked') return;
      if (g.inspect) { startPutDown(true); return; }
      if (g.flying) { scene.remove(g.flying.cap.group); g.flying = null; }
      g.state = 'waiting';
      if (g.bottle.open) startDrink(g.bottle);
      else {
        // an unopened one is skipped: it counts as gone from the pack
        const sl = g.bottle.slot;
        if (sl?.state === 'held') { sl.state = 'empty'; g.pack.opened++; }
        scene.remove(g.bottle.group); g.bottle.dispose();
        emptyHand(); startSwap();
      }
    },
    // ---------- bottle types ----------
    bottleTypes: () => bottles.types,
    bottlePack: () => bottles.data.pack,
    bottlesTouched: () => { bottles.dirty = true; showPack(); },
    bottlesDirty: () => bottles.dirty,
    saveBottles: () => bottles.save(),
    reloadBottles: async () => {
      const ok = await bottles.load();
      // bottles already dealt keep their place and take the reloaded numbers
      const fresh = (t) => bottles.get(t?.id) || bottles.standard;
      for (const s of g.pack.slots) s.type = fresh(s.type);
      g.bottle.type = fresh(g.bottle.type);
      if (g.drinking) g.drinking.type = fresh(g.drinking.type);
      showPack();
      return ok ? `Loaded ${bottles.types.length} bottle types` : 'Could not load bottles.json (see console)';
    },
    // swap the unopened bottle in your hand for a fresh one of a type (it slides in again). False if your hands are busy.
    freshInHand: (t = g.bottle.type) => {
      if (!(g.state === 'ready' && !g.swap && g.cap && g.p < 0.001 && !g.round && !g.away && !g.intro && !g.introRising)) return false;
      const slot = g.bottle.slot, err = g.forceError ? vault.errorOf(t.id) : null;
      if (err) g.forceError = false;
      if (slot) { slot.type = t; slot.error = err; }
      g.bottle.capSeat.remove(g.cap.group); g.cap.dispose();
      scene.remove(g.bottle.group); g.bottle.dispose();
      const s = spawnBottle(-SWAP_DROP, t, err);
      s.b.slot = slot;
      g.swap = { t: 0, landed: false };
      beginArrival(s.b);
      g.bottle = s.b; g.cap = s.cap;
      showPack({ peek: true });
      return true;
    },
    // the next bottle is this type (the one in your hand, if you have not started on it)
    forceType: (id) => {
      const t = bottles.get(id);
      if (!t) return 'No such bottle type';
      if (guiHooks.freshInHand(t)) return `${t.name} is in your hand`;
      g.forceType = id;
      return `The next bottle is ${t.name}`;
    },
    // DIOKO-KOLA's tricks on demand (the Debug folder)
    dioko: {
      type: () => bottles.types.find((t) => t.machine) || null,
      inHand: () => !!(g.bottle?.type?.machine && !g.bottle.open && g.cap),
      spawn: () => { const t = guiHooks.dioko.type(); return t ? guiHooks.forceType(t.id) : 'No bottle type has machine: true in config/bottles.json'; },
      // the next machine bottle you open (one is put in your hand if it is not one already)
      fakeWin: () => { machineFx.fakeNext = true; const D = guiHooks.dioko; return D.inHand() ? 'Open it: a hallucinated win is under this cap' : `${D.spawn()}: a hallucinated win is under its cap`; },
      machineCap: () => { machineFx.machineNext = true; machineFx.fakeNext = false; const D = guiHooks.dioko; return D.inHand() ? "Open it: the machine's own cap is under this one (if it is a losing cap)" : `${D.spawn()}: the machine's own cap is under it (if it is a losing cap)`; },
      pickForYou: () => {
        machineFx.pickNext = true; g.pack.machineRolled = false;
        const has = fullSlots().some((j) => g.pack.slots[j].type.machine);
        return has ? 'Pick any other bottle from the pack: the DIOKO-KOLA picks itself for you' : 'There is no DIOKO-KOLA left in this pack: it happens in the next pack that has one (Unlock every bottle type helps)';
      },
      y2k: () => (y2kFlicker() ? 'The cash display reads 00/00/00 for a moment' : 'The cash display is not up yet (or is already flickering)'),
    },
    // the feedback card and the EARLY PROTOTYPE stamp (the Debug folder)
    feedback: {
      open: (tab) => (openFeedback(tab) ? 'The feedback card is open' : 'Not now: the hands are busy, or the opening is on'),
      flyer: () => (openFeedback('', true) ? "WHAT'S COMING is open" : 'Not now: the hands are busy, or the opening is on'),
      test: async (tab) => {
        if (!openFeedback(tab)) return 'Not now: the hands are busy, or the opening is on';
        feedback.fillTest(tab); await feedback.send();
        return feedback.done ? 'Sent to the form: look in its Responses' : 'No form in config/feedback.json yet: the answers were copied instead';
      },
      stamp: () => { hud.protoStamp(4); return 'The EARLY PROTOTYPE stamp, for 4 seconds'; },
    },
    // the Display Vault on demand (the Debug folder)
    vault: {
      brands: () => vaultIds().map((id) => ({ id, name: bottles.get(id).name })),
      level: (id) => vault.level(id),
      setLevel: (id, level) => {
        vault.setLevel(id, level); syncVault(); writeSave();
        if (vaultView.isOpen) vaultView.refresh();
        return `${bottles.get(id)?.name || id} is ${['locked', 'bronze', 'silver', 'gold'][level]} now`;
      },
      tier: (k) => {
        const tiers = vault.data.tiers;
        for (let i = 1; i < tiers.length; i++) { const id = tiers[i].item; if (!id) continue; if (i <= k) { if (!catalogue.owned(id)) catalogue.grant(id); } else delete save.cat.owned[id]; }
        if (k === tiers.length - 1) capWriter.did('museum');
        syncVault(); writeSave();
        if (vaultView.isOpen) vaultView.refresh();
        return `The display is ${tiers[k]?.name || '?'}`;
      },
      forceError: () => {
        g.forceError = true;
        // the bottle in your hand, if you have not started on it, is swapped for its factory error
        if (g.bottle && !g.choosing && guiHooks.freshInHand(g.bottle.type)) return `A factory error ${g.bottle.type.name} is in your hand: ${g.bottle.error?.says || ''}`;
        return 'The next bottle you pick is its factory error';
      },
      open: () => (vaultView.isOpen ? 'The vault is open' : openVault() ? 'Opened the vault' : 'Not now: your hands are busy'),
    },
    // label art: dress every type that has no kit in a made-up one, to try the layout before the real art arrives
    kitsInfo: () => { const n = bottles.types.filter((t) => kits.real[t.id]).length; return `${n} of ${bottles.types.length} bottle types have a kit${kits.sticker ? '' : ' (no sticker yet: run tools/import-kits.html)'}`; },
    demoKits: (on) => {
      kits.demo(on, bottles.types);
      guiHooks.freshInHand();
      return on ? 'Made-up kits on every type without one (new bottles)' : 'Made-up kits off (new bottles)';
    },
    demoKitsOn: () => !!kits.made,
    reloadKits: async () => { const n = await kits.load(); guiHooks.freshInHand(); return `Loaded ${n} kit${n === 1 ? '' : 's'} (new bottles)`; },
    seeArrival: (first) => {
      if (first) delete save.seenTypes[g.bottle.type.id];
      return guiHooks.freshInHand() ? '' : 'Your hands are busy: try when a bottle is waiting';
    },
    // every type from the first pack on (or back to unlocking by pack number); the unopened bottles of this pack are dealt again
    unlockAll: (on) => {
      save.unlockAll = !!on; writeSave();
      const full = fullSlots();
      const { ids } = bottles.deal(g.pack.n, full.length, save.seenTypes, save.unlockAll, everOpened());
      // unlocking shows them off: one of every type first, as far as the pack has room, then the usual deal
      if (on) bottles.types.filter((t) => t !== bottles.standard).forEach((t, k) => { if (k < ids.length) ids[k] = t.id; });
      full.forEach((i, k) => { g.pack.slots[i].type = bottles.get(ids[k]) || bottles.standard; });
      g.pack.next = null;
      showPack({ peek: true });
      return on ? `Every bottle type is unlocked (${bottles.types.length})` : `Types unlock by bottles opened again (${everOpened()} so far)`;
    },
    // the BACKYARD ARSENAL (js/arsenal.js): hand things over, a free-try cap, the grocery flyer
    arms: (cmd) => {
      const item = { capper: 'rapid-capper', grenade: 'soda-grenade', geyser: 'mint-o' };
      if (item[cmd]) {
        if (!catalogue.owned(item[cmd])) catalogue.grant(item[cmd]);
        arsenal.give({ capper: 'bands', grenade: 'tape', geyser: 'mint' }[cmd], cmd === 'grenade' ? 3 : 1);
        writeSave(); refreshProgress(); catView.refresh();
        return `${catalogue.item(item[cmd])?.name}: yours, with supplies`;
      }
      if (cmd === 'shaken') { arsenal.give('shaken', 3); return `${save.arms.kept.length} shaken bottles in the backpack`; }
      if (cmd === 'cash') { g.cash += 500; hud.reveal('cash'); hud.setCash(g.cash, 500); writeSave(); return 'Cash +$5.00'; }
      if (cmd === 'grocery') return openGrocery() ? '' : 'Not now: the hands are busy';
      if (cmd === 'broke') { const p = g.points; g.points = 0; refreshProgress(-p); writeSave(); return `Spent all ${p.toLocaleString('en-US')} points. The next round gives free supplies to a weapon that has none.`; }
      if (cmd.startsWith('cap:')) { const k = cmd.slice(4); save.arms.tasted[k] = false; return guiHooks.forceCap(`free-${k}`); }
      if (cmd === 'knockback') { let n = 0; for (const t of room.things) if (t.fall) { damage.setWear(t, t.wear); n++; } writeSave(); return n ? `${n} put back on their shelves` : 'Nothing is on the floor'; }
      if (cmd === 'none') {
        for (const id of Object.values(item)) { delete save.cat.owned[id]; }
        arsenal.reset(); writeSave(); refreshProgress(); catView.refresh();
        return 'No weapons, no supplies, no kept bottles';
      }
      return '';
    },
    prizeIds: () => prizes.table.entries.map((e) => e.id),
    forceCap: (id) => {
      prizes.queued = id;
      return reprintCap() ? 'Reprinted the cap in your hand' : 'The next bottle gets it';
    },
    // the cap writer: every line, put one on the very next cap, and everything the debug panel can set
    messageIds: () => capWriter.list.map((m) => m.id),
    forceMessage: (id) => {
      const m = capWriter.get(id);
      if (!m) return 'No such line';
      capWriter.forced = id;
      return `${m.lines.join(' / ')}: under the next cap you pop`;
    },
    writer: {
      get mood() { return Math.round(capWriter.mood); },
      set mood(v) { capWriter.mood = v; },
      // bottles since the writer arrived: this is what the acts go by
      get bottles() { return save.writer.n; },
      set bottles(v) { save.writer.n = Math.max(0, Math.round(v)); writeSave(); },
      get state() {
        const e = capWriter.episode, d = capWriter.dare;
        return `${save.writer.opening >= 0 ? `opening run, step ${save.writer.opening + 1} of ${capWriter.opening.length} · ` : ''}act ${capWriter.act}, ${ACTS[capWriter.act - 1]} · ${save.writer.beats.length}/${capWriter.beats.length} beats${e ? ` · ${e.kind} (${e.left} to go)` : ''}${d ? ` · dare: ${d.text}` : ''}`;
      },
      act: (n) => { save.writer.n = n <= 1 ? 0 : Math.round(T.writer[`act${n}`]); writeSave(); return `Act ${capWriter.act}: ${ACTS[capWriter.act - 1]} (bottle ${save.writer.n})`; },
      episodes: EPISODES,
      episode: (kind) => { capWriter.episode = null; capWriter.rest = 0; capWriter.trigger(kind, true); return `${kind}: nearly every losing cap for the next ${capWriter.episode.left}`; },
      // where: hint, catalogue or stats
      escape: (where) => {
        if (where === 'stats') { writerFx.stats = true; return 'On the next six-pack card'; }
        if (where === 'catalogue') {
          writerFx.catForce = true;
          if (!catView.isOpen && !openCatalogue()) { writerFx.catForce = false; return 'Not now: your hands are busy'; }
          if (catView.hasFinePrint) { writerFx.catForce = false; writerSays(capWriter.escape(where, true)); return 'There'; }
          return 'In the fine print of the next page you turn to';
        }
        const e = capWriter.escape(where, true);
        if (!e) return 'No such place in config/capwriter.json';
        return writerSays(e) ? 'There' : 'Not now';
      },
      // the next story beat (whatever the act), under the next cap
      beat: () => {
        const id = capWriter.beats.find((b) => !save.writer.beats.includes(b));
        if (!id) return 'Every beat has been found';
        capWriter.forced = id;
        return `Beat ${capWriter.beats.indexOf(id) + 1} of ${capWriter.beats.length}: ${capWriter.get(id).lines.join(' / ')}`;
      },
      forget: () => { capWriter.forget(); talk.recent = []; hud.dare(null); writerFx.hint = null; hintForState(); writeSave(); return 'The cap writer remembers nothing: the opening run starts again with the next losing cap'; },
      skipOpening: () => { save.writer.opening = -1; writeSave(); return 'The opening run is over'; },
    },
    reloadPrizes: async () => {
      const ok = await prizes.load(); await dioko.load();
      hud.setPoints(g.points, grandPoints());
      return ok ? `Loaded ${prizes.table.entries.length} prizes` : 'Could not load prizes.json (see console)';
    },
    addPoints: (n) => { g.points += n; hud.setPoints(g.points, grandPoints(), n); writeSave(); setTimeout(() => refreshProgress(), 300); },
    // the catalogue: open it, bring every order to the desk, forget what is owned and ordered, pick up edits to the file
    openCatalogue: () => (openCatalogue() ? '' : 'Not now: your hands are busy'),
    deliverNow: () => { const n = save.cat.orders.filter((o) => !o.landed).length; for (const o of save.cat.orders) o.due = save.cat.bottles; writeSave(); return n ? `${n} on the way: a parcel lands when your hands are free` : 'Nothing is in the post'; },
    resetCatalogue: () => { catalogue.reset(); hud.parcel({ on: false }); writeSave(); refreshProgress(); return 'Nothing owned, nothing ordered, nothing circled (points and the prize board are untouched)'; },
    prizeIds: () => catalogue.everyItem().filter((it) => it.effect?.type && it.effect.type !== 'keepsake' && it.effect.type !== 'supply' && !catalogue.parked(it)).map((it) => it.id),
    grantPrize: (id) => {
      const ids = id ? [id] : catalogue.everyItem().filter((it) => it.effect?.type !== 'keepsake' && it.effect?.type !== 'supply' && !catalogue.parked(it)).map((it) => it.id);
      for (const i of ids) { const it = catalogue.grant(i); if (it?.effect?.kind === 'pet') save.cat.pet ||= newPet(); }
      writeSave(); refreshProgress(); catView.refresh();
      return id ? `${catalogue.item(id)?.name || id}: yours${catalogue.uses(id) ? ` (${catalogue.uses(id)} uses)` : ''}` : `${ids.length} prizes granted`;
    },
    resetPrizes: () => { catalogue.reset(); hud.parcel({ on: false }); writeSave(); refreshProgress(); catView.refresh(); return 'No prizes owned, nothing ordered (points and the prize board are untouched)'; },
    // cassettes: give one (or all), wipe them, open the deck
    tapeIds: () => cassettes.list.map((c) => c.id),
    grantTape: (id) => {
      if (!cassettes.total) return 'There are no songs (run node tools/import-radio.mjs)';
      const got = (id ? [cassettes.grant(id)] : cassettes.left.map((c) => cassettes.grant(c.id))).filter(Boolean);
      got.forEach((c) => earnTape(c, 'debug', !id));        // one cassette gets its toast; all of them at once come quietly
      deck.refresh();
      return got.length ? `Yours: ${got.map((c) => c.name).join(', ')}` : 'You already own that';
    },
    resetTapes: () => {
      radio.stopTape(); cassettes.reset();
      for (let i = stampQueue.length - 1; i >= 0; i--) if (stampQueue[i].tape) stampQueue.splice(i, 1);
      stamps.set('cassettes', 0); writeSave(); deck.refresh();
      return 'No cassettes owned, every count back to 0 (a stamp already earned stays stamped)';
    },
    openDeck: () => (openDeck() ? 'Opened' : 'Not now: finish what you are doing first'),
    // the pet at a stage, now: 1 fed, 2 peckish, 3 hungry, 4 playing dead (you get the pet if you do not own it)
    petStage: (n) => {
      if (!perk('pet')) { const it = catalogue.everyItem().find((x) => x.effect?.kind === 'pet'); if (!it) return 'There is no pet in the catalogue'; catalogue.grant(it.id); }
      const P = T.prizes, p = petNow(), since = [0, Math.round(P.petPeckish), Math.max(Math.round(P.petPeckish) + 1, Math.round(P.petHungry)), Math.max(Math.round(P.petPeckish) + 2, Math.round(P.petHungry) + 1, Math.round(P.petDying))][clamp(n, 1, 4) - 1];
      p.st.fed = save.cat.bottles - since; p.st.sulk = 0; petFx.act = ''; petFx.nagAt = time + 1;
      writeSave();
      return ['The pet is fed and happy', 'The pet is peckish', 'The pet is hungry', 'The pet is playing dead'][clamp(n, 1, 4) - 1];
    },
    petNoise: (kind) => { sound.unlock(); const s = sound.pet(kind); return s ? `Played: ${kind} (${s.toFixed(1)} s)` : 'No such noise'; },
    petFx,
    reloadCatalogue: async () => { const ok = await catalogue.load(); refreshProgress(); catView.refresh(); return ok ? `Loaded ${catalogue.data.editions.length} edition(s), ${catalogue.edition(catCtx()).items.length} items in this one` : 'Could not load catalogue.json (see console)'; },
    resetProgress,
    showLog,
    giveLetters: () => { for (const c of 'FIGHTERET') save.letters[c] = Math.max(save.letters[c] || 0, [...'FIGHTERJET'].filter((x) => x === c).length); writeSave(); refreshProgress(); return 'All letters but J'; },
    prizeBoard: () => showPrizeBoard(),
    // stamps: the booklet, stamp any one now, wipe them all, show the hidden ones, pick up edits to the file
    booklet: () => openBooklet(),
    testStamp: () => slamStamp({ name: 'TEST STAMP', kind: stamps.KINDS[Math.floor(Math.random() * 3)], reward: '+0 PTS', n: stamps.earned, total: stamps.list.length }),
    stampIds: () => stamps.list.map((a) => a.id),
    unlockStamp: (id) => (stamps.unlock(id) ? `Stamped ${stamps.get(id).name}` : 'That one is already stamped'),
    resetStamps: () => {
      stamps.reset(); stampQueue.length = 0;
      syncStamps(); stampCount(); writeSave();
      return 'Every stamp and count wiped (a stamp whose condition is already met comes straight back)';
    },
    showHiddenStamps: (on) => { showHiddenStamps = !!on; if (hud.bookletOpen) openBooklet(); },
    reloadStamps: async () => {
      const ok = await stamps.load();
      syncStamps(); stampCount();
      return ok ? `Loaded ${stamps.list.length} stamps` : 'Could not load achievements.json (see console)';
    },
    playIntro: () => { location.search = '?intro=1'; },
    radio, roomTone,
    editor,
    spriteNames: () => Object.keys(room.sprites),
    addCaffeine: (n) => { g.caffeine = Math.max(0, g.caffeine + n); },
    addFull: (n) => { g.full = Math.max(0, g.full + n); },
    calmDown: () => { g.caffeine = 0; },
    addBladder: (n) => { g.toBladder = Math.max(0, g.toBladder + n); },
    bladderTo: (v) => { g.bladder = v; g.toBladder = 0; },
    runNow: () => { if (!g.away) g.runQueued = 'chose'; },
    resetBest: () => { saved.best = 0; saved.runs = 0; saveRuns(); g.run.n = 1; },
    shakeBottle: () => { if (g.state === 'ready' && !g.swap) { shakeBottle(g.bottle); sound.slip(); shake.add(0.3); } },
    // the room remembers (js/damage.js)
    roomThings: () => room.things.map((t) => t.id),
    wearThing: (id, step) => { const t = room.things.find((x) => x.id === id); if (t) { damage.setWear(t, step); writeSave(); } },
    wearAll: (step) => { for (const t of room.things) damage.setWear(t, step); writeSave(); },
    breakAll: () => { for (const t of room.things) if (!t.broken) room.hit(t, time); writeSave(); },
    damageSome: () => { damage.addSome(); writeSave(); },
    damageMeter: () => damage.meter,
    setDamageMeter: (n) => { damage.setMeter(n); writeSave(); },
    momNote: () => { hud.momNote(`${save.room.notes ? (room.momNotes[(save.room.notes - 1) % room.momNotes.length]?.text ?? room.momNotes[(save.room.notes - 1) % room.momNotes.length]) : room.momFirst}\n- MOM`, T.damage.noteHold); save.room.notes++; writeSave(); },
    roomReset: () => { damage.reset(); writeSave(); },
    fillJar: () => { save.jar = Math.max(save.jar, shootMin()); save.jarTops.length = save.jar; save.jarWait = 0; showJar(true); writeSave(); },      // (full: the target comes out)
    packJar: () => { save.jar = jarMax(); save.jarTops.length = save.jar; showJar(true); writeSave(); },
    jarWait: (n) => { save.jarWait = n; writeSave(); },
    // a moving target, now (in a round; out of one, a round starts and it comes with it). kind: balloon, plane, soldier or wave;
    // trait: a balloon's trait, or an army man's rank. o: { color, expr } for a balloon of that colour or face.
    spawnMover: (kind, trait, o = null) => {
      const list = kind === 'wave' ? [...BALLOON_TRAITS.map((t) => ['balloon', t]), ['balloon', 'saying'], ['plane'], ['plane'], ['soldier', 'private'], ['soldier', 'sergeant'], ['soldier', 'captain']] : [[kind, trait, o]];
      if (!g.round || g.round.phase === 'card' || g.round.phase === 'out') { if (g.state !== 'ready') return 'Put the cap down first: a round starts from a fresh bottle'; if (save.jar <= 0) save.jar = shootMin(); g.roundQueued = true; g.readyAt = 0; g.moverSpawns = list; return 'A round is starting; it comes with it'; }
      (g.round.moverSpawns ||= []).push(...list);
      return 'Sent';
    },
    movers,
    reloadMovers: async () => { const n = await loadMovers(); return n ? 'Loaded ' + n + ' wave recipes and ' + movers.cfg.sayings.length + ' sayings' : 'Could not load config/movers.json (see console)'; },
    roundNow: () => { if (g.round) return; if (save.jar <= 0) save.jar = shootMin(); g.roundQueued = true; if (g.state !== 'ready') return; g.readyAt = 0; },
    endPack: () => {
      // every bottle still in the pack is thrown out, so the one in your hand is the last
      for (const s of g.pack.slots) if (s.state === 'full') s.state = 'empty';
      g.pack.next = null;
      g.pack.opened = g.pack.slots.filter((s) => s.state === 'empty').length;
      showPack({ peek: true });
      if (g.choosing) { g.choosing = false; startSwap(); }
    },
  };
  // ---------- UI review: every screen state, one after another ----------
  // tools/ui-review.mjs loads the game in a hidden browser, calls uiSeed() and then uiState(name) for each of these, and
  // pictures the screen after each (the Debug button "UI review: screenshot every screen state" runs that tool).
  // uiState() on its own, from the Debug list, shows a state with whatever your own save holds.
  const UI_STATES = ['bottle-ready', 'levering', 'cap-revealed', 'pack-receipt', 'picking-a-bottle', 'shooting-round', 'backpack-open', 'catalogue-open',
    'flyer-open', 'stamp-booklet-open', 'bathroom-run', 'tape-deck-open', 'settings-open', 'vault-open', 'feedback-open', 'whats-coming-open', 'title-screen']
    .filter((s) => !(s === 'vault-open' && !features.on('vault')) && !(s === 'flyer-open' && !cashOn()));      // (not a parked feature's screen)
  let uiQuiet = false;       // (the review: stamps are counted but do not slam down across the picture)
  const uiPause = (ms) => new Promise((r) => setTimeout(r, ms));
  const uiWait = async (cond, sec = 14) => { const t0 = performance.now(); while (!cond() && performance.now() - t0 < sec * 1000) { guiHooks.run(0.1); await uiPause(20); } return !!cond(); };
  const uiSettle = async (sec = 1.2) => { for (let t = 0; t < sec; t += 0.2) { guiHooks.run(0.2); await uiPause(30); } };
  // back to a bottle in your hand and nothing open
  async function uiHome() {
    mouse.down = false; mouse.inside = false;
    if (hud.settingsOpen) hud.closeSettings();
    if (hud.bookletOpen) hud.closeBooklet();
    if (catView.isOpen) catView.close();
    if (deck.isOpen) deck.close();
    if (hud.el.card.classList.contains('on') && !hud.el.card.classList.contains('mini')) hud.el.cardBtn.click();
    setBag(false);
    if (g.intro) endIntro();
    if (g.round || g.away) return false;
    await uiWait(() => !g.intro && !g.introRising && (g.choosing || (g.state === 'ready' && !g.swap)), 20);
    if (g.choosing) pickBottle(fullSlots()[0]);
    const ok = await uiWait(() => g.state === 'ready' && !g.swap && !g.choosing && !g.statsOpen && !g.bottle.arrive, 20);
    if (uiQuiet) { hud.hideCallout(); hud.say('fine', ''); hud.el.letters.classList.remove('grow'); }      // (WELCOME BACK is on a clock of its own)
    if (uiQuiet && !capWriter.dare) { capWriter.dare = { id: 'dare-three', kind: 'cleanRow', n: 3, row: 0, text: '3 clean in a row.', pct: 90 }; hud.dare({ text: '3 clean in a row.' }); }
    return ok;
  }
  // open the bottle in your hand and hold its cap up to read (a loser, so the jar and the hint for it are in the picture)
  async function uiReadCap() {
    guiHooks.forceCap('please-drink-again');
    pop(); await uiWait(() => g.state === 'landed', 10); await uiSettle(0.4);
    startFlip(); await uiWait(() => g.state === 'inspect', 6);
  }
  Object.assign(guiHooks, { setAim: (v) => setAim(v), resize: () => { _uiKey = null; resize(); }, uiOverlaps, uiBoxes: (on) => { _boxesOn = !!on; drawUiBoxes(); return on ? 'Boxes on' : 'Boxes off'; },
    uiStates: () => UI_STATES.slice(),
    // A full desk to look at: every prize owned, points, letters, cassettes, half a bladder and a quick pulse. It writes
    // to the save, so it is for the review's throwaway browser and never for a save you care about.
    uiSeed: async () => {
      uiQuiet = true; hud.hideCallout(); hud.say('fine', '');
      let done = false; try { done = !!localStorage.getItem('pda.uiSeeded'); } catch { /* private mode */ }
      if (!done) {
        if (g.intro) endIntro();
        await uiWait(() => !g.intro && !g.introRising && g.state === 'ready' && !g.swap, 20);
        save.cat.cards = { ...(save.cat.cards || {}), slingshot: true };
        save.taught.flush = true;
        guiHooks.unlockAll(true);
        for (const id of guiHooks.prizeIds()) guiHooks.grantPrize(id);
        guiHooks.addPoints(48250); guiHooks.giveLetters(); save.letters.T = 0; g.cash = 1285; addPrize('FREE BOTTLE'); addPrize('5¢ OFF'); hud.reveal('cash'); hud.setCash(g.cash);
        for (const id of guiHooks.tapeIds().slice(0, 3)) guiHooks.grantTape(id);
        for (const id of ['first_sip', 'six_down', 'clean_living']) if (guiHooks.stampIds().includes(id)) guiHooks.unlockStamp(id);
        save.jar = 3; save.jarTops.length = 3; showJar();
        g.firstOpenDone = true;
        refreshProgress(); writeSave();
        try { localStorage.setItem('pda.uiSeeded', '1'); } catch { /* private mode */ }
        await uiSettle(2);
        if (hud.el.card.classList.contains('on')) hud.el.cardBtn.click();
      }
      // what a save does not keep
      g.bladder = 0.55; g.caffeine = 0.72; g.count = Math.max(g.count, 7); g.run.bottles = Math.max(g.run.bottles || 0, 7);
      return true;
    },
    uiState: async (name) => {
      if (!UI_STATES.includes(name)) return 'No such state';
      if (name === 'picking-a-bottle') {
        // a fresh pack with more than one kind in it: the game waits for you to pick
        if (!g.choosing) { await uiHome(); guiHooks.endPack(); await uiReadCap(); startPutDown(); await uiWait(() => hud.el.card.classList.contains('on') || g.choosing, 30);
          if (hud.el.card.classList.contains('on') && !hud.el.card.classList.contains('mini')) hud.el.cardBtn.click(); }
        const ok = await uiWait(() => g.choosing, 30); await uiSettle(uiQuiet ? 7 : 1.5);
        if (uiQuiet) hud.el.letters.classList.remove('grow');      // (its clock is the wall's, and the review runs faster than that)
        return ok ? '' : 'There was nothing to choose between: the next bottle came up by itself';
      }
      if (!await uiHome()) return 'Not from here: finish the round or the bathroom run first';
      await uiSettle(uiQuiet ? 6 : 0.6);
      if (name === 'levering') {
        const rim = toScreen(rimWorld()); mouse.x = rim.x; mouse.y = rim.y; mouse.inside = true; guiHooks.run(0.2);
        g.missCool = 0; g.state = 'hooked'; g.hookY = mouse.y; g.hookX = mouse.x; g.creakAcc = 0; g.warned = false; g.drift = 0; g.driftV = 0; g.lastU = 0; g.yank = 0; mouse.down = true;
        for (let i = 0; i < 60 && g.p < 0.42 && g.state === 'hooked'; i++) { mouse.y -= 3 * pxScale(); guiHooks.run(0.03); }
      } else if (name === 'cap-revealed') {
        await uiReadCap(); await uiSettle(1);
      } else if (name === 'pack-receipt') {
        const s = g.stats; s.packOpened = Math.max(s.packOpened, 5); s.packSlips = Math.max(s.packSlips, 1); s.slips = Math.max(s.slips, 3); s.packFoam = Math.max(s.packFoam, 1); s.foamOvers = Math.max(s.foamOvers, 2);
        if (!g.times.length) g.times.push(3.4, 2.9, 4.1);
        if (Object.keys(s.types).length < 2) { for (const t of bottles.types.slice(0, 3)) { s.types[t.name] = (s.types[t.name] || 0) + 2; s.packTypes[t.name] = (s.packTypes[t.name] || 0) + 2; } if (!g.pack.order.length) g.pack.order.push(...bottles.types.slice(0, 3).map((t) => t.short)); }
        guiHooks.endPack(); await uiReadCap(); startPutDown();
        await uiWait(() => hud.el.card.classList.contains('on'), 30); await uiSettle(1.6);
      } else if (name === 'shooting-round') {
        const was = T.movers.maxWaves; T.movers.maxWaves = 0;
        guiHooks.roundNow(); await uiWait(() => g.round?.phase === 'play', 20); await uiPause(900); await uiSettle(3.4);
        const A = movers.A || W() / H();
        const put = (rank, fx, py, t) => { const m = movers.spawn('soldier', rank, { x: fx * A }); if (m) { m.py = py; m.t = t; } };
        put('private', 0.2, 0.1, 0.3); put('sergeant', 0.5, 0.04, 2.2); put('captain', 0.8, 0.14, 3.1);
        // one balloon of each colour, each with a different face, and one with a saying
        [['red', 'neutral', 0.3, 0.36], ['blue', 'tilted', 0.44, 0.44], ['yellow', 'short', 0.58, 0.3], ['green', 'smallEye', 0.7, 0.46], ['purple', 'round', 0.16, 0.5]]
          .forEach(([color, expr, fx, fy]) => movers.spawn('balloon', 'happy', { x: fx * A, y: fy, color, expr }));
        movers.spawn('balloon', 'saying', { x: 0.88 * A, y: 0.5 }); movers.spawn('plane');
        await uiSettle(1); T.movers.maxWaves = was;
      } else if (name === 'backpack-open') {
        guiHooks.run(0.3); setBag(true); await uiSettle(1.4);
        if (!bagOpen) return 'There is no backpack yet: nothing is in it';
      } else if (name === 'catalogue-open') {
        if (!openCatalogue()) return 'The catalogue would not open just now'; await uiPause(900);
      } else if (name === 'flyer-open') {
        showPrizeBoard(); await uiSettle(1);
      } else if (name === 'stamp-booklet-open') {
        openBooklet(); await uiPause(500);
      } else if (name === 'bathroom-run') {
        g.runQueued = 'chose'; await uiWait(() => g.away && hud.el.flush.classList.contains('on'), 40); await uiPause(700);
      } else if (name === 'tape-deck-open') {
        if (!openDeck()) return 'The tape deck would not open just now'; await uiPause(900);
      } else if (name === 'settings-open') {
        openSettings(); await uiPause(500);
      } else if (name === 'vault-open') {
        if (!openVault()) return 'The vault would not open just now'; await uiPause(900);
      } else if (name === 'feedback-open') {
        if (!openFeedback('tell')) return 'The feedback card would not open just now'; await uiPause(700);
      } else if (name === 'whats-coming-open') {
        if (!openFeedback('', true)) return "WHAT'S COMING would not open just now"; await uiPause(700);
      } else if (name === 'title-screen') {
        startIntro(); await uiPause(1600);
      }
      return '';
    },
  });
  buildGui(sound, guiHooks);

  // expose for debugging in the console
  window.PDA = {
    g, T, scene, camera, backdrop, room, damage, editor, save, sound, mouse, renderer, foam, fx, shake, hud, prizes, opener, movers,
    beat, session, bottles, kits, stamps, radio, roomTone, catalogue, catView, capWriter, talk, vault, vaultView, arsenal, grocery,
    debug: guiHooks,   // everything the Debug folder's buttons do (forceType, unlockAll, fillJar...)
    fn: { arrows, capPx, handOnCap, machineFx, settling, machineOpened, startRound, endRound, throwRoundCap, startRun, pop, startFlip, startPutDown, startDrink, startSwap, slip, shakeBottle, shakeGap, jitter, tapBottle, bottleUnder, tryHook, logText, doingNow, writeLog,
      pickBottle, dealPack, showPack, bpm, canHook, rimPoint: () => toScreen(rimWorld()), capScreen, aimBase, rimNear, gripNear, gripPoint: (t = 0.8) => toScreen(opener.handlePoint(t)), beginArrival, openSettings, openCatalogue, openParcel, toggleRocket, setBag, clickPrize, showSlingCard, showJar, openDeck, pickLandingSpot, landingKeepOut, toScreen },
    prefs,
  };
  requestAnimationFrame(tick);
}

// The page for a browser that cannot draw the game. It asks the browser once more, on a canvas of its own, to hear
// the reason in the browser's own words (that goes at the foot, small: it is what to send whoever looks after the game).
function cantDraw(err) {
  let said = '', old = false, foot = null;
  const tell = (s) => { said = String(s || '').replace(/\s+/g, ' ').trim().slice(0, 260); if (foot && said) foot.textContent = `What the browser said: ${said}`; };
  try {
    const c = document.createElement('canvas');
    c.addEventListener('webglcontextcreationerror', (e) => { if (e.statusMessage) tell(e.statusMessage); });     // (some browsers say it a moment later)
    if (c.getContext('webgl2')) tell(`${err?.message || 'the renderer would not start'} (WebGL 2 itself does start here)`);
    else { const c1 = document.createElement('canvas'); old = !!(c1.getContext('webgl') || c1.getContext('experimental-webgl')); }
  } catch { /* nothing more to learn */ }
  if (!said) tell(err?.message);
  for (const id of ['loading', 'clickToStart']) document.getElementById(id)?.remove();
  const el = document.createElement('div');
  el.id = 'nogl';
  el.innerHTML = `<div class="in">
    <h1>NO 3D, NO BOTTLES</h1>
    <p class="lead">Please Drink Again draws everything with <b>WebGL 2</b>, and this browser would not start it${old ? ' (it has the older WebGL, which is not enough)' : ''}. The game is fine and so is any save you have: it is this browser, on this machine, saying no.</p>
    <h2>Things to try</h2>
    <ol>
      <li><b>Turn on hardware acceleration</b> in the browser's settings, then close the browser and open it again.<small>Firefox: Settings, General, Performance. Chrome and Edge: Settings, System.</small></li>
      <li><b>Try another browser</b> on this machine: Chrome, Edge or Firefox. Each keeps its own list of graphics cards it will not use.</li>
      <li><b>Update the graphics driver</b>, or the phone or tablet's system software. An old driver is the usual reason a browser refuses.</li>
      <li>A work computer, a remote desktop or a virtual machine may have 3D switched off for good. Another device will do it.</li>
    </ol>
    <p>To check any browser: open <a href="https://get.webgl.org/webgl2/" target="_blank" rel="noopener noreferrer">get.webgl.org/webgl2</a>. A spinning cube there means it can run the game.</p>
    <p><button type="button">TRY AGAIN</button></p>
    <p class="said"></p>
  </div>`;
  foot = el.querySelector('.said'); tell(said);
  el.querySelector('button').addEventListener('click', () => { const u = new URL(location.href); u.searchParams.delete('nogl'); location.replace(u); });
  document.body.appendChild(el);
}

main().catch((e) => {
  console.error(e);
  const l = document.getElementById('loading');
  if (l) l.textContent = 'Could not start: ' + e.message + ' (run it with npm start, not by opening the file)';
});
