// Please Drink Again: milestone 2, the loop.
import * as THREE from 'three';
import { T, loadTuning } from './tuning.js';
import { Backdrop } from './backdrop.js';
import { Room } from './room.js';
import { RoomEditor } from './roomedit.js';
import { Bottle, applySceneLooks, BOTTLE_TOP, MOUTH_R, softDiscTexture, radiusAt, bottleOutline } from './bottle.js';
import { Cap, CAP_R, CAP_H, reprintTops } from './cap.js';
import { kits } from './kits.js';
import { Opener } from './opener.js';
import { Sound } from './audio.js';
import { Radio } from './radio.js';
import { RoomTone } from './roomtone.js';
import { Foam, FoamHead, Shake } from './fx.js';
import { buildGui } from './gui.js';
import { fillPlaceholders } from './dotmatrix.js';
import { prizes } from './prizes.js';
import { bottles } from './bottles.js';
import { stamps } from './stamps.js';
import { Hud, torn, SLAM_MS } from './hud.js';
import { Shaker } from './shaker.js';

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

function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}


async function main() {
  await loadTuning();
  const sound = new Sound();
  // the radio and the room tone: only two small lists are read here; the music itself loads once the game is going
  const radio = new Radio(sound), roomTone = new RoomTone(sound);
  sound.onPop = () => radio.duck('pop');
  const [plate, sheet] = await Promise.all([
    loadImage('assets/img/room-empty.webp'),
    loadImage('assets/img/cap-sheet.png'),
    sound.load('assets/audio'),
    prizes.load(),
    bottles.load(),
    kits.load(),
    stamps.load(),
    radio.init(),
  ]);
  roomTone.setFiles(radio.list.ambience);
  if (new URLSearchParams(location.search).get('kits') === 'demo') kits.demo(true, bottles.types);   // made-up label art, to try the layout
  $('loading').remove();

  // ---------- renderer / scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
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
  key.shadow.mapSize.set(2048, 2048);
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

  // invisible desk that only catches shadows
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(160, 70), new THREE.ShadowMaterial({ opacity: 0.4 }));
  desk.rotation.x = -Math.PI / 2;
  desk.position.z = -15;
  desk.receiveShadow = true;
  scene.add(desk);

  const foam = new Foam(scene);
  const shake = new Shake(stageEl);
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
  function resize() {
    const A = plate.width / plate.height;
    const W = window.innerWidth, H = window.innerHeight;
    const w = Math.min(W, H * A), h = w / A;
    Object.assign(frameEl.style, { width: `${w}px`, height: `${h}px`, left: `${(W - w) / 2}px`, top: `${(H - h) / 2}px`, fontSize: `${h / 60}px` });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    canvas.style.width = '100%'; canvas.style.height = '100%';
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- pointer ----------
  const mouse = { x: 0, y: 0, inside: false, down: false };
  const toLocal = (e) => {
    const r = frameEl.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  };
  const W = () => frameEl.clientWidth, H = () => frameEl.clientHeight;
  const pxScale = () => H() / 941; // tolerances are authored at the plate's native height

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
    cash: 0, points: 0,                 // cents, jet points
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
      points: g.points - s.points0, bestStreak: s.bestStreak, peak: Math.round(s.peak),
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
        ['Opener skids on a twist-off', r.skids ?? 0],
        ['Stamps earned', r.stamps?.length ? `${r.stamps.length} (${r.stamps.join(', ')})` : 0],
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
  function resetProgress() {
    if (!confirm('Start fresh for the next tester?\n\nThis clears cash, points, prizes, letters, the cap jar, the stamps, the first-time hints and the best run in this browser, then plays the opening again. The playtest log is kept.')) return;
    writeLog('progress reset for the next tester');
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

  // ---------- the heartbeat ----------
  // Your shakes come in pulses: a jolt on every beat, then a calm gap before the next one.
  // A cap that pops in the calm is a clean pop; one that pops on a beat is sloppy. (Only once the monitor is up.)
  const beat = { on: false, since: 9, period: 1, len: 0.2, shaky: false, sloppy: false, pulse: 0, k: 0, bonus: 0 };
  function updateBeat() {
    const P = T.pop, h = hud.beat();
    const k = clamp((h.bpm - T.feel.heartShowBpm) / Math.max(1, 200 - T.feel.heartShowBpm), 0, 1);
    beat.on = h.on; beat.since = h.since; beat.period = h.period; beat.k = k;
    // some bottles have a tighter calm gap (popWindow in config/bottles.json), while they are in your hand unopened
    const win = g.bottle && !g.bottle.open && g.cap ? g.bottle.type?.popWindow ?? 1 : 1;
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
  const shakeGap = () => Math.hypot(handShake.ox - bottleShake.ox, handShake.oy - bottleShake.oy) * T.feel.shakeBite;

  // roll what's under the cap when the bottle is made; the payout happens when you read it
  // (the bottle's type picks the prize table and how often winners come up)
  function newCapFor(count, type = bottles.standard) {
    const entry = prizes.roll({ highHeartRate: bpm() >= 135, table: type.prizeTable, luck: type.luck });
    const lines = entry.lines.map((l) => fillPlaceholders(l, { count }));
    return { cap: new Cap(sheet, { lines, size: entry.size, smudged: entry.smudged, contrast: T.feel.printContrast }, T.feel.printFlaw, kits.get(type.id)?.cap, { rust: type.rule === 'rusty' }), entry, lines };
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
      const p = toScreen(b.group.localToWorld(_brandAt.set(4.6 / b.size, 13.5, 0)));
      hud.brand({ name: b.type.name, standard: b.type === bottles.standard, u: p.x / W(), v: p.y / H() });
    } else hud.brand(null);
  }
  const _brandAt = new THREE.Vector3();
  // The cap can be hooked as soon as the bottle is in sight: in the whole-bottle view, and while it is still coming up.
  const canHook = () => !!g.cap && !g.bottle.open && (g.state === 'ready'
    || (g.state === 'waiting' && !!g.swap && g.swap.t > 0.3 * T.feel.swapSeconds && !g.drinking && !g.choosing && !g.statsOpen && !g.away));

  // ---------- the hint bars keep off the label art ----------
  // The two bars at the bottom of the picture (the hint and the coaching line) never lie over a label on the bottle
  // in your hand. With the usual layout the top of the front label and the sticker show at the bottom of the cap
  // view, right where the bars would be, so both bars step over to the right-hand side (they stay in the middle
  // when nothing is under them: a bottle with no label there, or one moved down out of view with the sliders). A bar with a label still under it there, or with the six-pack
  // panel up in that corner, fades out. The callout at the top steps right when a new bottle comes up under it.
  const hudEl = $('hud'), barEls = [$('hint'), null], _lp = [], _lr = [], _homes = new Map();
  let barsAside = false;
  const _capPts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => new THREE.Vector3(x * CAP_R, CAP_H * 0.6, z * CAP_R)), _cp = new THREE.Vector3();
  const hitsLabel = (n, l, r, t, bt) => { for (let i = 0; i < n; i++) if (_lr[i].l < r && _lr[i].r > l && _lr[i].t < bt && _lr[i].b > t) return true; return false; };
  // where a bar sits when it is at home (centred), from its own size: animations and the step aside do not disturb it
  function homeOf(el, aside) {
    const key = `${el.textContent}|${W()}|${H()}`;
    let h = _homes.get(el);
    if (!aside) { h = { key, w: el.offsetWidth, t: el.offsetTop, b: el.offsetTop + el.offsetHeight }; _homes.set(el, h); }
    return h && h.key === key ? h : null;   // (null: its words changed while it was aside, so it has to be measured at home again)
  }
  function updateHintClear() {
    barEls[1] ||= $('teach');
    const b = g.bottle, held = b.group.visible && b.group.position.y > -200 && bottleIsHeld(b) && !g.round && !g.away;
    let n = 0;
    if (held) {
      for (const pts of b.labelPoints(_lp)) {
        const r = _lr[n] || (_lr[n] = {}); n++;
        r.l = r.t = 1e9; r.r = r.b = -1e9;
        for (const p of pts) { const s = toScreen(p); r.l = Math.min(r.l, s.x); r.r = Math.max(r.r, s.x); r.t = Math.min(r.t, s.y); r.b = Math.max(r.b, s.y); }
      }
    }
    // (a little slack: a bar steps aside when a label touches it, and comes back only once there is clear room again,
    // so shaky hands do not make it hop to and fro)
    const pad = (barsAside ? 0.03 : 0.004) * H(), edge = 0.006 * H(), mid = W() / 2;
    // the bars decide together, and only while the bottle is still (not sliding in, not moving between the two views)
    const steady = held && !g.swap && !(b.show > 0 && b.show < 1);
    let want = barsAside;
    if (!n) want = false;
    else if (steady) {
      want = false;
      for (const bar of barEls) {
        if (!bar.textContent) continue;
        const h = homeOf(bar, barsAside);
        if (!h) { want = false; break; }
        if (hitsLabel(n, mid - h.w / 2 - pad, mid + h.w / 2 + pad, h.t - pad, h.b + pad)) want = true;
      }
    }
    if (want !== barsAside) { barsAside = want; hudEl.classList.toggle('barsAside', want); }
    const packUp = hud.el.pack.classList.contains('peek') || hud.el.pack.classList.contains('hold');
    for (const bar of barEls) {
      const gone = barsAside && !!bar.textContent && (packUp
        || (steady && hitsLabel(n, bar.offsetLeft - edge, bar.offsetLeft + bar.offsetWidth + edge, bar.offsetTop - edge, bar.offsetTop + bar.offsetHeight + edge)));
      bar.classList.toggle('gone', gone);
    }
    // the callout at the top: clear of the labels and of the cap
    const co = hud.el.callout;
    let over = false;
    if (held && g.cap && co.classList.contains('show')) {
      const r = _lr[n] || (_lr[n] = {});
      r.l = r.t = 1e9; r.r = r.b = -1e9;
      for (const p of _capPts) { const s = toScreen(g.cap.group.localToWorld(_cp.copy(p))); r.l = Math.min(r.l, s.x); r.r = Math.max(r.r, s.x); r.t = Math.min(r.t, s.y); r.b = Math.max(r.b, s.y); }
      const w = co.offsetWidth;
      over = hitsLabel(n + 1, mid - w / 2 - edge, mid + w / 2 + edge, co.offsetTop - edge, co.offsetTop + co.offsetHeight + edge);
    }
    co.classList.toggle('aside', over);
  }

  function spawnBottle(dy = 0, type = bottles.standard) {
    const b = new Bottle(type);
    b.type = type;
    // the bottles that open differently (rule, in config/bottles.json)
    b.leversLeft = type.rule === 'rusty' ? Math.max(1, Math.round(T.rules.rustyLevers)) : 1;   // a rusty cap only bends until its last lever
    b.stuck = 0;                                                                               // how bent those levers have left it
    b.twist = type.rule === 'twist' ? { turn: 0, skids: 0, clicks: 0 } : null;                 // a twist-off: the opener will not grip it
    b.contactShadow.visible = false; b.glow.visible = false; // not on the desk
    poseBottle(b, dy);
    const { cap, entry, lines } = newCapFor(g.count + 1, type);
    b.entry = entry; b.capLines = lines;
    b.capSeat.add(cap.group);
    b.foamHead = new FoamHead();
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
  const hintEl = $('hint');
  function setHint(text) { hintEl.textContent = text; hintEl.style.opacity = text ? 1 : 0; }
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
  save.prizes ??= {}; save.letters ??= {}; save.sets ??= 0; save.tiers ??= 0; save.taught ??= {};
  // rounds used to pay about five times as much: bring an old best round down to the new scale
  if ((save.econ || 1) < 2) { if (save.roundBest) save.roundBest = Math.round(save.roundBest * T.round.payScale); save.econ = 2; }
  g.cash = save.cash || 0; g.points = save.points || 0; g.streak = 0;
  const writeSave = () => {
    if (g.resetting) return;
    save.cash = g.cash; save.points = g.points;
    stamps.dirty = false;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ }
  };
  const econ = () => ({ basePoints: [10, 40], streakStep: 0.25, streakMax: 8, squirmFrom: 0.5, squirmBonusAt100: 1, ...(prizes.table.economy || {}) });
  const catalog = () => prizes.table.catalog || [];
  const lettersCfg = () => prizes.table.letters || { word: 'FIGHTER JET', reward: { points: 50000, prize: 'FIGHTER JET POSTER' } };
  const refreshProgress = (delta = 0) => {
    hud.setTiers(catalog(), save.tiers);
    hud.setPoints(g.points, prizes.grand.points, delta);
    hud.setLetters(lettersCfg().word, save.letters, Object.values(save.prizes).reduce((a, b) => a + b, 0));
  };
  hud.setCash(g.cash);
  refreshProgress();
  if (g.cash > 0) hud.reveal('cash');
  if (g.points > 0) hud.reveal('jet');

  // ---------- the opening ----------
  // New players: close on the magazine ad, click the coupon, pull back to the desk, a six-pack lands
  // and the first bottle comes up. Its cap is always PLEASE DRINK AGAIN, which is the title card.
  // Returning players skip it and get a welcome back. ?intro=1 in the address forces it.
  const returning = (save.points || 0) > 0 || Object.keys(save.prizes).length > 0;
  session.isNew = !returning; session.points0 = g.points;
  const willIntro = new URLSearchParams(location.search).has('intro') || !returning;

  // ---------- the six-pack: a mix of bottle types, opened in the order you pick ----------
  // Each pack is dealt from config/bottles.json. Types unlock by pack number (counted over every pack you have ever
  // finished), at most one new type per pack. You pick the next bottle by clicking it in the pack panel (or pressing
  // its number); when every bottle left is the same type there is nothing to choose and the next one just comes up.
  save.packs ??= 0; save.seenTypes ??= {};
  function dealPack() {
    const n = save.packs + 1;
    const { ids, fresh } = bottles.deal(n, Math.max(1, Math.round(T.feel.packSize)), save.seenTypes, !!save.unlockAll);
    return { n, total: ids.length, opened: 0, slots: ids.map((id) => ({ type: bottles.get(id), state: 'full' })), order: [], next: null, fresh };
  }
  function showPack(o = {}) {
    const p = g.pack, std = bottles.standard;
    hud.setPack(p.slots.map((s, i) => ({
      state: s.state === 'full' && p.next === i ? 'next' : s.state,
      tint: s.type.tint, band: s.type.labelColor, size: s.type.size, short: s.type.short, name: s.type.name, hint: s.type.hint, flat: s.type.flatLabel,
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
    const p = g.pack, slot = p.slots[i], old = g.bottle;
    if (g.forceType) { slot.type = bottles.get(g.forceType) || slot.type; g.forceType = null; }   // debug: Next bottle type
    slot.state = 'held'; p.next = null;
    g.choosing = false;
    const s = spawnBottle(rise ? -SWAP_DROP : 0, slot.type);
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
  function takeNext() {
    const i = autoPick();
    if (i != null) { bringUp(i); return; }
    g.choosing = true;
    showPack({ peek: true });
  }
  function pickBottle(i) {
    const p = g.pack, slot = p.slots[i];
    if (!slot || slot.state !== 'full' || g.away || g.round || g.intro || g.introRising || g.statsOpen || room.editing) return;
    sound.unlock();
    sound.play('clink', { gain: 0.4, rate: 1.25 });
    if (g.choosing) { bringUp(i); hintForState(); }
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
    hud.intro(true);
    setHint('');
    prizes.queued = 'please-drink-again';
    reprintCap();
    g.titlePending = true;
  }
  function endIntro() {
    if (!g.intro) return;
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
  addEventListener('keydown', (e) => { if (g.intro && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); endIntro(); } });
  hud.el.intro.addEventListener('pointerdown', (e) => { e.stopPropagation(); endIntro(); });
  if (willIntro) startIntro();
  else setTimeout(() => {
    hud.peekPack(3.5);
    const next = catalog().slice(save.tiers)[0];
    hud.callout({ title: 'WELCOME BACK!', sub: `${g.points.toLocaleString('en-US')} PTS`, fine: next ? `Next mail-in prize: ${next.name} at ${next.points.toLocaleString('en-US')} points.` : '', hold: 4 });
  }, 900);
  hud.el.prizeBtn.addEventListener('click', (e) => { e.stopPropagation(); showPrizeBoard(); });
  addEventListener('keydown', (e) => { if ((e.key === 'p' || e.key === 'P') && !e.repeat && !e.ctrlKey && !e.metaKey && !g.away && !room.editing) showPrizeBoard(); });

  function addPrize(name) { save.prizes[name] = (save.prizes[name] || 0) + 1; }
  function showPrizeBoard() {
    const won = Object.entries(save.prizes);
    const next = catalog().slice(save.tiers)[0];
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
        [next ? `Next mail-in: ${next.name}` : 'Every mail-in prize won', '', next ? `${(next.points - g.points).toLocaleString('en-US')} pts to go` : ''],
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
    const pts = Math.round(base * mult);
    g.points += pts;
    hud.pointsTick(pts, parts);
    return pts;
  }

  // Mail-in prizes: passing a points mark wins the next one in the catalog.
  function checkTiers(delay) {
    const cat = catalog();
    const got = [];
    while (save.tiers < cat.length && g.points >= cat[save.tiers].points) {
      const item = cat[save.tiers++];
      addPrize(item.name); got.push(item.name);
    }
    if (!got.length) return;
    setTimeout(() => {
      hud.callout(got.length === 1
        ? { title: 'YOU EARNED!', sub: got[0], fine: 'Mail-in prize. Allow 6-8 weeks for delivery.', win: true, hold: 3.5 }
        : { title: `${got.length} MAIL-IN PRIZES!`, sub: got.slice(-3).join(', '), fine: 'All on your prize board (P). Allow 6-8 weeks.', win: true, hold: 4 });
      sound.win(); shake.add(0.2 + 0.05 * got.length);
      refreshProgress();
    }, delay * 1000);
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
  stamps.bind(save.stamps, (a) => {
    const r = a.reward || {};
    if (r.points) g.points += r.points;
    if (r.cents) g.cash += r.cents;
    session.stamps.push(a.name); g.stats.stamps++; g.stats.packStamps++;
    stampQueue.push(a);
    writeSave(); logSoon();
  });
  const brandIds = () => bottles.types.filter((t) => t.weight > 0 || t === bottles.standard).map((t) => t.id);
  const capIds = () => prizes.table.entries.map((e) => e.id);
  const thingIds = () => room.things.map((t) => t.id);
  const wordLetters = () => [...new Set(lettersCfg().word.replace(/ /g, ''))];
  const heldLetters = () => wordLetters().filter((c) => (save.letters[c] || 0) > 0).length;
  // the numbers that follow from the rest of the save and from the config files
  function syncStamps() {
    stamps.set('brandsTotal', brandIds().length);
    stamps.set('brands', brandIds().filter((id) => save.seenTypes[id]).length);
    stamps.set('lettersTotal', wordLetters().length);
    stamps.max('letters', heldLetters());
    stamps.set('capMessagesTotal', capIds().length);
    stamps.mark('caps', null, 'capMessages', capIds());
    stamps.set('thingsTotal', thingIds().length);
    stamps.mark('things', null, 'thingsBroken', thingIds());
    stamps.max('packs', save.packs || 0);
    stamps.max('rounds', save.rounds || 0);
    stamps.max('runs', saved.runs || 0);
    stamps.check();
  }
  if (oldSave) stamps.max('bottles', (save.packs || 0) * Math.max(1, Math.round(T.feel.packSize)));
  syncStamps();
  const stampReward = (a) => [a.reward?.points && `+${a.reward.points} PTS`, a.reward?.cents && `+${a.reward.cents}¢`].filter(Boolean).join(' ');
  const stampCount = () => hud.setStamps(stamps.earned - stampQueue.length, stamps.list.length);   // (one still waiting to land is not on the button yet)
  stampCount();
  // the slam: a big stamp comes down mid-screen with a thunk and a shake, then shrinks away into the STAMPS button
  function slamStamp(o, onArrive = null) {
    const S = T.stamps;
    hud.stampSlam({ ...o, hold: S.hold, size: S.size, y: S.y, onLand: () => shake.add(S.shake), onArrive });
    sound.stamp(SLAM_MS / 1000 - 0.01);
  }
  function updateStamps(realDt) {
    stamps.max('peakBpm', Math.round(bpm()));
    stampWait -= realDt;
    if (!stampQueue.length || stampWait > 0) return;
    // It lands in the middle of the screen, so it picks its moment: never while you are opening a bottle or reaching
    // for the cap, never over a cap you are reading, and a beat after a pop so the verdict is read first. In practice
    // it comes down as the cap settles on the desk, or as you put a cap down.
    const opening = g.state === 'hooked' || g.grip?.mode === 'twist' || g.p > 0.02;
    const reaching = g.state === 'ready' && !g.round && !g.swap && !g.choosing && !!g.cap && (mouse.down || g.hookable);
    const reading = g.state === 'flipping' || g.state === 'inspect' || hud.el.titleCard.classList.contains('show');
    if (opening || reaching || reading || g.intro || g.introRising || time - (g.popAt ?? -9) < T.stamps.afterPop) return;
    const a = stampQueue.shift(), r = a.reward || {};
    slamStamp({ name: a.name, kind: a.kind, reward: stampReward(a), n: stamps.earned - stampQueue.length, total: stamps.list.length }, stampCount);
    if (r.points) hud.setPoints(g.points, prizes.grand.points, r.points);
    if (r.cents) hud.setCash(g.cash, r.cents);
    stampWait = T.stamps.hold + 0.9;
  }
  // the booklet: every stamp, earned or not (B, or the STAMPS button)
  function openBooklet() {
    if (g.away || room.editing || g.intro || g.introRising || g.round || g.state === 'hooked' || g.grip) return;
    syncStamps();
    hud.booklet({
      showHidden: showHiddenStamps,
      list: stamps.list.map((a) => ({ id: a.id, name: a.name, text: a.description, kind: a.kind, hidden: a.hidden, at: stamps.state.got[a.id] || 0, reward: stampReward(a), ...stamps.progress(a) })),
    });
  }
  addEventListener('keydown', (e) => {
    if ((e.key === 'b' || e.key === 'B') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { if (hud.bookletOpen) hud.closeBooklet(); else openBooklet(); }
  });
  hud.el.stampBtn.addEventListener('click', (e) => { e.stopPropagation(); sound.unlock(); openBooklet(); });
  function hintForState() {
    if (g.intro || g.introRising) { setHint(''); return; }
    if (g.round) { setHint(''); return; }
    if (g.state === 'ready' && g.bottle.twist?.skids > 0 && !g.bottle.open) setHint('A twist-off: press on the cap and drag it to the right, a few times');
    else if (g.state === 'ready' && g.bottle.stuck > 0 && !g.bottle.open) setHint('The cap is rusted on: lever it again');
    else if (g.state === 'ready') setHint(g.firstOpenDone ? '' : 'Put the opener on the edge of the cap, hold the mouse button, and lever it up');
    else if (g.state === 'hooked') setHint(g.firstOpenDone ? '' : 'Keep dragging up…');
    else if (g.state === 'landed' || g.state === 'flying') setHint('Grab the cap and flip it over');
    else if (g.state === 'inspect') setHint(canFling() ? 'Loser! Hold the button, aim at something in the room, let go to throw it (or just click to put it down)'
      : T.round.enabled && isLoser(g.inspect) ? 'Loser! Click to toss it in the cap jar' : 'Click to put it down');
    else setHint('');
  }
  hintForState();

  // ---------- input ----------
  canvas.addEventListener('pointermove', (e) => { toLocal(e); mouse.inside = true; });
  canvas.addEventListener('pointerleave', () => { mouse.inside = false; });
  canvas.addEventListener('pointerdown', (e) => {
    toLocal(e);
    sound.unlock();
    if (room.editing) return;
    if (g.intro) { endIntro(); return; }
    if (g.away) return;
    mouse.down = true;
    g.needRelease = false;
    canvas.setPointerCapture(e.pointerId);
    if (g.round) { if (g.round.phase === 'play') { g.round.pressing = true; g.round.holdT = 0; } return; }
    if (g.bottle.arrive) g.bottle.arrive.fast = true;   // no waiting: any press brings the bottle to the cap view
    if (canHook() && g.bottle.twist && (g.hookable || nearCap())) {
      // a twist-off: which it turns out to be depends on where you drag (see updateTwist)
      g.grip = { x0: mouse.x, y0: mouse.y, lastX: mouse.x, mode: null, used: 0 };
    } else if (canHook() && g.hookable) {
      tryHook(true);
    } else if (g.state === 'ready' && !g.swap && g.bottle.shaken > 0 && !g.bottle.open && bottleUnder(mouse.x, mouse.y, 1) != null) {
      tapBottle(bottleUnder(mouse.x, mouse.y, 1));
    } else if (g.state === 'landed' && capUnderMouse()) {
      startFlip();
    } else if (g.state === 'inspect') {
      if (canFling()) g.grab = { x: mouse.x, y: mouse.y };   // hold to aim, let go to throw
      else startPutDown();
    }
  });

  // ---------- slipping off the cap ----------
  // A slip is only ever your own doing: a hard yank while your hand is jolting on a heartbeat.
  function slip() {
    g.state = 'ready';
    const lost = g.streak;
    g.streak = 0;
    g.stats.slips++; g.stats.packSlips++;
    session.slips++; logSoon();
    stamps.emit('slip', { brand: g.bottle.type.id });
    const c = capScreen();
    hud.roundPop(c.u + 0.1, c.v, 'SLIPPED!', `yanked on a heartbeat${lost >= 2 ? ` · streak ×${lost} lost` : ''}`, false, 'verdict');
    sound.slip();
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
    b.shaken = Math.max(1e-4, b.shaken - T.feel.settleTap / Math.max(0.2, T.feel.settleTime));   // (the same share per tap on a warm bottle)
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
    if (room.editing) { mouse.down = false; return; }
    mouse.down = false;
    g.needRelease = false;
    g.grip = null;
    if (g.round) {
      const r = g.round;
      if (r.pressing && r.held && r.phase === 'play') throwRoundCap();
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
    return Math.hypot(mouse.x - s.x, mouse.y - s.y) < 60 * pxScale();
  }

  // ---------- the bottles that open differently ----------
  // is the mouse on the cap (a little generously)?
  const nearCap = () => {
    if (!g.cap) return false;
    const c = toScreen(g.cap.group.getWorldPosition(new THREE.Vector3())), e = toScreen(rimWorld());
    return Math.hypot(mouse.x - c.x, mouse.y - c.y) < Math.max(1.6 * Math.hypot(e.x - c.x, e.y - c.y), 30 * pxScale());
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
    hud.roundPop(c.u + 0.1, c.v, 'RUSTED ON!', b.leversLeft > 1 ? 'it only bent · lever it again' : 'it only bent · one more lever', false, 'verdict');
    hintForState();
  }
  // A twist-off: the opener will not grip it. Lever up and it skids off the cap with a clink.
  function skid() {
    const b = g.bottle;
    g.grip = null;
    b.twist.skids++;
    session.skids++; logSoon();
    stamps.emit('skid', { brand: b.type.id });
    sound.play('clink', { gain: 0.7, rate: 1.15 });
    sound.slip();
    shake.add(0.15);
    g.openerAv += 9;                   // the handle flicks up off the cap
    dingState.wobV += 0.4;
    g.missCool = 0.35;
    const c = capScreen();
    hud.roundPop(c.u + 0.1, c.v, 'WON’T GRIP!', 'it is a twist-off', false, 'verdict');
    hintForState();
  }
  // Press on the cap of a twist-off and drag: up is a lever (the opener skids off), sideways is your hand twisting
  // it. Dragging right loosens it. A hand only turns so far, so it takes a few drags: let go, grip again, drag again.
  function updateTwist() {
    const b = g.bottle, tw = b.twist, gr = g.grip;
    if (!tw || !g.cap || b.open) { g.grip = null; return; }
    if (gr && !canHook()) g.grip = null;
    else if (gr) {
      const R = T.rules, dx = (mouse.x - gr.x0) / H(), dy = (gr.y0 - mouse.y) / H();
      if (!gr.mode) {
        if (dy > 0.035 && dy > Math.abs(dx) * 1.2) { skid(); }
        else if (Math.abs(dx) > 0.018) {
          gr.mode = 'twist'; gr.lastX = mouse.x;
          if (g.swap) g.readyAt = performance.now();
          if (b.arrive) b.arrive.fast = true;
          sound.hook();
        }
      }
      if (gr.mode === 'twist') {
        const per = Math.max(0.03, R.twistDrag), drags = Math.max(1, R.twistDrags);
        let d = (mouse.x - gr.lastX) / H(); gr.lastX = mouse.x;
        d = clamp(d, -gr.used, per - gr.used);       // a wrist only turns so far before it has to let go
        gr.used += d;
        const before = tw.turn;
        tw.turn = clamp(tw.turn + d / (per * drags), 0, 1);
        tw.clicks += Math.abs(tw.turn - before) * 4 * drags;
        while (tw.clicks > 1) { tw.clicks -= 1; sound.creak(0.25 + 0.5 * tw.turn, 0.3); }
        if (!b.gasT && tw.turn > 0.5) { b.gasT = performance.now(); sound.sealHiss(); }
        if (tw.turn >= 1) { g.grip = null; pop({ twist: true }); return; }
      }
    }
    // the cap turns on its thread, a third of a turn per drag, and rides up a little
    g.cap.body.rotation.y = tw.turn * Math.max(1, T.rules.twistDrags) * (Math.PI * 2 / 3);
    g.cap.body.position.y = 0.14 * tw.turn;
  }

  // ---------- the pop ----------
  function pop({ twist = false } = {}) {
    const now = performance.now();
    g.swap = null;   // (popped while the bottle was still coming up)
    g.times.push((now - g.readyAt) / 1000);
    if (g.times.length > 50) g.times.shift();
    g.count++;
    g.firstOpenDone = true;
    updateCount();
    g.pack.opened++;
    g.stats.packOpened++;
    const foamOver = (g.bottle.shaken || 0) > 0;
    // the verdict: in the calm between two beats it's clean, on a beat it's sloppy (before the monitor is up there is nothing to judge)
    // (a twisted-off cap is never judged: steady hands are not needed, and there is no clean pop bonus)
    const kind = foamOver ? 'foam' : twist || !beat.on ? 'plain' : beat.sloppy ? 'sloppy' : 'clean';
    const lostStreak = g.streak;
    if (kind === 'foam' || kind === 'sloppy') g.streak = 0; else g.streak = Math.min(econ().streakMax, g.streak + 1);
    g.lastPop = { kind, bonus: kind === 'clean' ? beat.bonus : 0 };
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
    radio.request(type.name);   // a brand with a jingle: its jingle is the next ad break (not more often than every few minutes)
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
    const H0 = 8 * T.feel.launchForce * (twist ? 0.3 : 1);   // a twisted-off cap is only tossed down
    const vy = Math.sqrt(2 * GRAVITY * H0);
    const tFlight = (vy + Math.sqrt(vy * vy + 2 * GRAVITY * pos.y)) / GRAVITY;
    const vel = new THREE.Vector3((target.x - pos.x) / tFlight, vy, (target.z - pos.z) / tFlight);
    const spin = new THREE.Vector3(rand(-1, 1) * 0.6, rand(-1, 1) * 0.4, rand(0.7, 1)).normalize()
      .multiplyScalar(rand(14, 22) * T.feel.capSpin * (twist ? 0.5 : 1));
    g.flying = { cap, vel, spin, bounces: 0, phase: 'air', target, t: 0, entry: b.entry, lines: b.capLines, ruined: foamOver, lost };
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
    if (foamOver) {
      // shaken: it erupts, soaks the cap (prize gone) and loses a good part of the drink
      g.stats.foamOvers++; g.stats.packFoam++;
      sound.play('spray', { gain: 1.1 });
      foam.burst(mouth, fx * 3);
      foam.spritz(() => b.group.localToWorld(new THREE.Vector3(0, BOTTLE_TOP + 0.1, 0)),
        () => new THREE.Vector3(0, 1, 0).applyQuaternion(b.group.quaternion), fx * 3);
      b.foamHead.amount = 1.6;
      b.surge = 1.6;
      b.fill = 0.6;
      b.shaken = 0;
      hud.shaken(0);
      cap.ruin();
      shake.add(0.5);
    }
    const c = capScreen();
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
      const p = new THREE.Vector3(rand(a.putDownMinX, a.putDownMaxX), 0, rand(a.putDownMinZ, a.putDownMaxZ));
      const sc = toScreen(p);
      if (sc.x < W() * 0.06 || sc.x > W() * 0.55 || sc.y > H() * 0.97 || sc.y < H() * 0.5) continue;
      let minD = 99;
      for (const c of g.deskCaps) minD = Math.min(minD, c.group.position.distanceTo(p));
      const score = Math.min(minD, 4.5) + Math.random() * 1.5;
      if (score > bestScore) { bestScore = score; best = p; }
    }
    return best || new THREE.Vector3((a.putDownMinX + a.putDownMaxX) / 2, 0, (a.putDownMinZ + a.putDownMaxZ) / 2);
  }

  function pickLandingSpot(prefSide, avoid) {
    const bx = g.bottle.group.position.x;
    let best = null, bestScore = -Infinity;
    for (let i = 0; i < 24; i++) {
      const side = Math.random() < 0.75 ? prefSide : -prefSide;
      const p = new THREE.Vector3(bx + side * rand(6.5, 15), 0, rand(-12, 3));
      const s = toScreen(p);
      if (s.x < W() * 0.08 || s.x > W() * 0.92 || s.y > H() * 0.93 || s.y < H() * 0.45) continue;
      let minD = 99;
      if (avoid && p.distanceTo(avoid) < 7) continue;
      for (const c of g.deskCaps) minD = Math.min(minD, c.group.position.distanceTo(p));
      const score = Math.min(minD, 5) + Math.random() * 0.5;
      if (score > bestScore) { bestScore = score; best = p; }
    }
    return best || new THREE.Vector3(bx + prefSide * 9, 0, -4);
  }

  // ---------- flip / inspect / put down ----------
  function inspectPose() {
    const camQ = camera.quaternion.clone();
    const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0));
    const local = new THREE.Quaternion().setFromRotationMatrix(basis);
    const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.22);
    const q = camQ.multiply(tilt).multiply(local);
    // center of the cap (not its rim) should sit in front of the camera
    const pos = camera.localToWorld(new THREE.Vector3(0, -0.4, -T.feel.inspectDistance));
    const offset = new THREE.Vector3(0, CAP_H * 0.5, 0).applyQuaternion(q);
    return { pos: pos.sub(offset), q };
  }

  function startFlip() {
    const f = g.flying;
    sound.flip();
    g.state = 'flipping';
    const from = { pos: f.cap.group.position.clone(), q: f.cap.group.quaternion.clone() };
    const axis = new THREE.Vector3(1, 0, 0);
    g.inspect = { cap: f.cap, t: 0, from, axis, rest: f.cap.group.position.clone(), entry: f.entry, lines: f.lines, ruined: f.ruined, lost: f.lost, s: f.cap.group.scale.x };
    hintForState();
  }

  function startPutDown() {
    const i = g.inspect;
    i.cap.group.scale.setScalar(i.s);
    g.state = 'putdown';
    i.t = 0;
    i.from = { pos: i.cap.group.position.clone(), q: i.cap.group.quaternion.clone() };
    const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(-0.5, 0.5));
    const flipQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
    // face the text roughly toward the camera so you can still read it on the desk
    i.toQ = yaw.multiply(flipQ);
    i.toPos = new THREE.Vector3(i.rest.x, CAP_H * i.s + 0.02, i.rest.z);
    i.toJar = T.round.enabled && isLoser(i);
    if (i.toJar) { const jp = hud.jarPoint(); i.toPos = screenToPlaneAt(jp.x, jp.y, i.cap.group.position); hud.el.jar.classList.add('shown'); }
    backdropDimTarget = 1;
    startDrink(g.bottle);
    hintForState();
  }

  // ---------- reading the cap: pay out ----------
  function reveal(entry, lines, ruined = false, lost = false) {
    radio.duck('reveal');
    if (g.titlePending && entry?.id === 'please-drink-again') {
      g.titlePending = false;
      setTimeout(() => { hud.titleCard(); shake.add(0.25); sound.pack(); }, 650);
    }
    if (entry) {
      stamps.emit('cap', { id: entry.id, win: prizes.isWin(entry), countCap: (entry.lines || []).some((l) => l.includes('{count}')), letter: entry.letter || '', ruined, lost });
      if (!ruined) stamps.mark('caps', entry.id, 'capMessages', capIds());
    }
    // every cap pays a few points (none if it foamed over)
    const before = g.points;
    const pts = payPoints(ruined || !entry);
    setTimeout(() => { hud.setPoints(g.points, prizes.grand.points, g.points - before); if (pts) sound.coin(); }, 300);
    const finish = (delay = 1.2) => { setTimeout(() => refreshProgress(), 420); checkTiers(delay); writeSave(); };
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
    setTimeout(() => (win ? sound.win() : sound.lose()), 160);
    if (a.cents) {
      g.cash += a.cents;
      setTimeout(() => { hud.setCash(g.cash, a.cents); sound.coin(true); }, 380);
    }
    if (a.points) {
      g.points += a.points;
      setTimeout(() => { hud.setPoints(g.points, prizes.grand.points, a.points); sound.coin(true); }, 380);
    }
    if (a.bottles) {
      // bonus bottles are standard ones, added to the pack you're on
      for (let k = 0; k < a.bottles; k++) g.pack.slots.push({ type: bottles.standard, state: 'full' });
      g.pack.total = g.pack.slots.length;
      setTimeout(() => {
        showPack({ added: true });
        sound.play('clunk', { gain: 0.5, rate: 1.3 });
      }, 380);
    }
    if (entry.collect) addPrize(entry.win || entry.id);
    let spelled = null;
    if (entry.letter) spelled = addLetter(entry.letter);
    if (win) hud.callout({ title: 'YOU WON!', sub: entry.win, fine: entry.finePrint || '', win: true });
    else if (entry.finePrint) hud.callout({ title: (lines || entry.lines).join(' '), fine: entry.finePrint });
    if (spelled) {
      setTimeout(() => {
        hud.callout({ title: `YOU SPELLED ${lettersCfg().word}!`, sub: [spelled.points && `+${spelled.points.toLocaleString('en-US')} PTS`, spelled.prize].filter(Boolean).join(' + '), fine: 'Letters reset. Spell it again!', win: true, hold: 4 });
        sound.win(); shake.add(0.35);
        hud.setPoints(g.points, prizes.grand.points, spelled.points || 0);
      }, 2600);
    }
    finish(spelled ? 6.8 : 2.8);
  }

  // ---------- drinking: lift, tip toward you, drain with a glug, toss the empty in the crate ----------
  function startDrink(b) {
    if (!b || !b.open) { startSwap(); return; }
    finishPutDown(b);
    b.drink = { t: 0, phase: 'lift', from: b.group.position.clone() };
    g.drinking = b;
  }
  const DRINK_LIFT = 0.25;
  const CRATE = new THREE.Vector3(-62, 14, -22);   // off the left edge, where the crate on the desk is
  function updateDrink(dt) {
    const b = g.drinking;
    if (!b) return;
    const d = b.drink, f = T.feel, ty = b.type || bottles.standard;
    const drinkSeconds = Math.max(0.15, f.drinkSeconds * ty.drinkTime);   // small bottles go down faster
    d.t += dt;
    const lifted = new THREE.Vector3(d.from.x + 2, 6, d.from.z + 5);
    if (d.phase === 'lift') {
      const k = smooth(clamp(d.t / DRINK_LIFT, 0, 1));
      b.group.position.copy(d.from).lerp(lifted, k);
      b.group.rotation.set(f.drinkTilt * k, 0, 0);
      b.contactShadow.visible = b.glow.visible = k < 0.3;
      if (d.t >= DRINK_LIFT) {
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
        d.tossFrom = b.group.position.clone(); d.rot = b.group.rotation.x;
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
      b.group.position.copy(d.tossFrom).lerp(CRATE, easeInCubic(k) * 0.6 + k * 0.4);
      b.group.position.y += Math.sin(k * Math.PI) * 9;
      b.group.rotation.set(d.rot * (1 - k), 0, k * 1.9);
      if (k >= 1) {
        scene.remove(b.group);
        if (g.bottle !== b) b.dispose(); else b.pendingDispose = true;   // still "current" while the stats card is up
        g.drinking = null;
        sound.play('clunk', { gain: 0.45, rate: 1.15 });   // into the crate
        const deposit = Math.max(0, Math.round(f.depositCents * ty.deposit));
        g.cash += deposit;
        if (deposit) hud.setCash(g.cash, deposit);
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
        if (stage === 2 && (g.lastStage ?? 0) < 2) hud.callout({ title: 'GOTTA GO NOW!', sub: 'press R to run for it', hold: 2.5 });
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
    const flushAt = peeAt + peeLen + 0.25;
    sound.clip('flush', { delay: flushAt, maxDur: 5, fade: 1.5 });
    later(flushAt, () => hud.away(true, '*FLUSH*'));
    later(flushAt + 1.3, () => {
      const bottles = r.bottles;
      const record = !forced && bottles > (saved.best || 0);
      saved.runs = (saved.runs || 0) + 1;
      if (record) saved.best = bottles;
      saveRuns();
      stamps.max('runs', saved.runs); if (forced) stamps.add('lateRuns');
      stamps.emit('run', { bottles, late: forced, held: Math.round(held * 100) });
      // too late: the laundry bill comes out of your cash (never below zero)
      const billWant = forced ? Math.max(0, Math.round(T.feel.laundryCents)) : 0, bill = Math.min(g.cash, billWant);
      if (bill > 0) { g.cash -= bill; hud.setCash(g.cash, -bill); writeSave(); }
      const money = (c) => `$${(c / 100).toFixed(2)}`;
      const sec = (performance.now() - r.start) / 1000;
      const mmss = `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
      hud.showCard({
        kicker: forced ? `RUN #${r.n} · BARELY MADE IT` : `RUN #${r.n}`,
        big: `${bottles} BOTTLE${bottles === 1 ? '' : 'S'}`,
        stamp: forced ? 'TOO LATE: NO RECORD' : record ? 'NEW RECORD!' : held >= 0.9 ? 'IRON BLADDER!' : '',
        rows: [
          ['Held it to', '', `${Math.round(held * 100)}%`],
          ['Best run', '', saved.best ? `${saved.best} bottles` : '–'],
          ['Slips', '', g.stats.slips - r.slips0],
          ['Foam-overs', '', g.stats.foamOvers - r.foam0],
          ['Peak heart rate', '', `${Math.round(r.peak)} BPM`],
          ...(T.feel.capFling ? [['Caps flung', '', `${g.stats.flings - r.fl0} (${g.stats.flingHits - r.fh0} hits)`]] : []),
          ['Time', '', mmss],
          ...(billWant ? [Object.assign([`Laundry bill*${bill < billWant ? (bill ? ' (all you had)' : ' (you were broke)') : ''}`, '', `−${money(bill)}`], { bad: true })] : []),
        ],
        fine: billWant ? `*You left it too late, so the cleaners charge ${money(billWant)} to your cash. Go before the gauge hits 100% (press R) and it costs nothing. Cash cannot go below zero. Dignity can.` : '',
        button: 'BACK TO THE DESK ▶',
        onContinue: () => {
          // relieved, a bit calmer, a bit less full
          g.bladder = 0; g.toBladder = 0; g.lastStage = 0; g.bladderShown = false;
          g.full *= 0.3; g.caffeine *= 0.6;
          g.run = newRun();
          hud.away(false);
          // whip back to the desk and drop into the chair
          canvas.classList.remove('whipOut'); void canvas.offsetWidth; canvas.classList.add('whipIn');
          setTimeout(() => { canvas.classList.remove('whipIn'); sound.play('clunk', { gain: 0.35, rate: 0.7 }); shake.add(0.15); }, 650);
          g.away = false;
          radio.setAway(false); roomTone.setAway(false);
        },
      });
      sound.win();
    });
  }

  // ---------- bottle swap ----------
  // the next bottle comes up into your hand; a fresh pack lands when this one is used up
  function startSwap(statsSeen = false) {
    // pack finished: show the session stats first; the new pack comes when you click on
    // (or, by default, a small card slides in at the side and the next pack comes straight away)
    if (g.pack.opened >= g.pack.total && !g.statsOpen && !statsSeen) {
      const pause = T.feel.packStatsPause;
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
      }, pause ? () => {
        packDone();
        g.statsOpen = false;
        startSwap(true);
      } : null, { mini: !pause, hold: 7 });
      if (pause) { sound.win(); return; }
      packDone();
    }
    if (g.pack.opened >= g.pack.total) {
      save.packs++;   // types unlock by how many packs you have finished
      g.pack = dealPack();
      writeSave();
      showPack({ arrive: true });
      const fresh = g.pack.fresh, title = g.pack.total === 6 ? 'NEW SIX-PACK!' : 'NEW PACK!';
      hud.callout(fresh ? { title, sub: `NEW: ${fresh.name}`, fine: fresh.hint, win: true, hold: 5 } : { title, hold: 1.8 });
      sound.pack();
    }
    takeNext();
  }

  // ---------- update ----------
  let lastT = performance.now();
  let time = 0;

  function updateCamera() {
    const s = T.scene;
    camera.fov = s.fov;
    camera.position.set(0, s.camHeight, s.camDistance);
    // the bouncing leg: past bladderWarn the whole view jiggles, faster and bigger as it gets worse
    const f = T.feel, u = smooth(clamp((g.bladder - f.bladderWarn) / Math.max(0.05, 1 - f.bladderWarn), 0, 1));
    let bob = 0;
    if (u > 0 && !g.away) {
      bob = f.legBounce * (0.12 + 0.35 * u) * Math.abs(Math.sin(time * Math.PI * (4 + 3.5 * u)));
      camera.position.y += bob; camera.position.x += f.legBounce * 0.05 * u * Math.sin(time * 23);
    }
    camera.lookAt(0, s.lookHeight + bob * 0.7, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    backdrop.fit(camera);
  }

  function updateLights() {
    const s = T.scene;
    renderer.toneMappingExposure = s.exposure;
    key.intensity = s.keyLight; rim.intensity = s.rimLight; fill.intensity = s.fillLight;
    scene.environmentIntensity = s.envIntensity;
    desk.material.opacity = s.shadowOpacity;
    applySceneLooks();
    reprintTops();
    backdrop.dim += (backdropDimTarget * 1 + (1 - backdropDimTarget) * T.scene.inspectDim - backdrop.dim) * 0.12;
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
    pick: 'Pick your next bottle: click one in the six-pack.',
  };
  function updateTeach() {
    let text = '';
    const r = g.round, b = g.bottle, quiet = g.away || g.intro || g.introRising || g.statsOpen || room.editing;
    if (r) {
      if (r.phase === 'play' && r.held && (!save.taught.round || r.t - (r.lastShotT ?? 0.9) > 5)) text = TEACH.round;
    } else if (quiet) text = '';
    else if (g.choosing) text = TEACH.pick;
    // the first time a type of bottle is in your hand: one line on what it does (until you open it)
    else if (g.cap && !b.open && b.type?.hint && !save.seenTypes[b.type.id]) text = b.type.hint;
    else if (beat.on && !save.taught.clean) text = TEACH.clean;
    hud.teach(text);
  }
  // The six-pack panel stays up while there is something to pick and your hands are free (between bottles),
  // and bounces while the game is waiting for your pick.
  function updatePackPanel(realDt) {
    const busy = g.away || g.round || g.intro || g.introRising || room.editing;
    const free = g.state !== 'ready' && g.state !== 'hooked';
    hud.holdPack(!busy && (g.choosing || (free && packChoice())), g.choosing && !busy);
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
      const drag = Math.max(0, ((mouse.x - g.hookX) * 0.35 / dl + (g.hookY - mouse.y) / dl) / H());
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

  function updateOpener(dt) {
    const f = T.feel;
    const HOOK_LIFT = -0.28, LEVER_RANGE = 1.0;   // radians: handle slightly down when hooked, lifts as you lever
    const anchor = g.cap ? g.cap.group.getWorldPosition(new THREE.Vector3())
      : g.bottle.group.localToWorld(new THREE.Vector3(0, BOTTLE_TOP, 0));
    const cursor = screenToPlaneAt(mouse.x, mouse.y, anchor);
    let liftTarget = -f.openerRestAngle;
    let tiltTarget = 1;
    g.hookable = false;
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
      if (canHook() && mouse.inside && !g.round) {
        const rimW = rimWorld();
        const rim = toScreen(rimW);
        const d = Math.hypot(mouse.x - rim.x, mouse.y - rim.y);
        const tol = f.hookTolerance * pxScale();
        if (d < tol) {
          g.hookable = true;
          const k = smooth(clamp(1 - d / tol, 0, 1)) * 0.85 + 0.15;
          pos = cursor.clone().lerp(rimW, k);
          liftTarget = HOOK_LIFT + (-f.openerRestAngle - HOOK_LIFT) * (1 - k);
          tiltTarget = 1 - k;
          glint.position.copy(rimW).addScaledVector(toCam, 0.8);
          glint.material.opacity = 0.35 + 0.25 * Math.sin(time * 9);
        }
      }
      // caffeine shakes in the hand holding the opener
      pos = pos.clone().add(new THREE.Vector3(handShake.ox, handShake.oy, 0));
      opener.root.position.copy(pos);
      // holding the button on the cap: keep trying to catch it
      if (g.hookable && mouse.down && canHook() && g.missCool <= 0 && !g.needRelease && !g.bottle.twist) tryHook(false);
      // springy lift (the kick on pop rides on this)
      const w = 14, zeta = 0.45;
      g.openerAv += (w * w * (liftTarget - g.openerAngle) - 2 * zeta * w * g.openerAv) * dt;
      g.openerAngle += g.openerAv * dt;
    }
    g.tilt += (tiltTarget - g.tilt) * (1 - Math.exp(-dt * 12));
    // resting: turned a little more toward you and rolled; on the cap: settled square to it
    opener.root.quaternion.copy(openerQuat(f.openerYaw + 0.3 * g.tilt, g.openerAngle, f.openerRoll * g.tilt));

    const reading = g.state === 'flipping' || g.state === 'inspect' || g.state === 'putdown';
    // after the pop the opener is put away (once its kick has played) and you get a hand to grab the cap
    const grabbing = g.state === 'flying' || g.state === 'landed' || reading;
    const openerOut = !grabbing || (g.state === 'flying' && time - (g.popAt ?? -9) < 0.3);
    const twisting = g.grip?.mode === 'twist';   // the opener is put down while your hand twists a cap off
    opener.root.visible = (mouse.inside || g.state === 'hooked') && openerOut && !twisting && !g.intro && !g.introRising && roundK < 0.01 && !room.editing;
    canvas.style.cursor = twisting ? 'grabbing' : openerOut ? 'none' : (g.state === 'flipping' || g.state === 'inspect') ? 'grabbing' : 'grab';
    if (g.state === 'landed' && capUnderMouse()) {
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
  const everHit = () => Object.keys(save.targets || {}).filter((k) => room.things.some((t) => t.kind === k) || room.bg.some((t) => t.kind === k)).length;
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
    hud.setPoints(g.points, prizes.grand.points, pts);
    hud.callout({ title: say, sub: `${name} +${pts}`, fine: first ? 'First time! Bonus points.' : '', win: first, hold: 1.8 });
    shake.add(0.08);
    sound.coin();
    checkTiers(2);
    writeSave();
    setTimeout(() => refreshProgress(), 400);
  }

  // ---------- the cap jar and shooting rounds ----------
  // Losing caps go in the cap jar. A full jar starts a shooting round after the bottle you're on:
  // the view pushes in on the room (sharp, no blur), the bottle goes away and you get the jar's caps
  // to throw. Hold the button to steady your hand (too long and your arm tires), let go to throw.
  // Hits in a row build a combo; things you hit react; sometimes a fly turns up.
  save.jar ??= 0; save.rounds ??= 0; save.roundBest ??= 0;
  // the jet poster used to be a background target called "jetposter"
  if (save.targets?.jetposter) { save.targets.poster = (save.targets.poster || 0) + save.targets.jetposter; delete save.targets.jetposter; }
  hud.setJar(save.jar, T.round.jarSize);
  if (save.jar >= T.round.jarSize && T.round.enabled) g.roundQueued = true;
  let roundK = 0, deskHidden = false;
  const aimHi = { rect: null, amt: 0 };
  function addToJar() {
    const size = T.round.jarSize;
    save.jar = Math.min(size, save.jar + 1);
    hud.setJar(save.jar, size, true);
    sound.play('clink', { gain: 0.55, rate: 1.35 });
    setTimeout(() => sound.play('clink', { gain: 0.25, rate: 1.6 }), 110);
    if (save.jar >= size && !g.roundQueued) {
      g.roundQueued = true;
      setTimeout(() => hud.callout({ title: 'CAP JAR FULL!', sub: 'SHOOTING ROUND NEXT', fine: 'Throw your losers at the room.', win: true, hold: 2.6 }), 250);
    }
    writeSave();
  }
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
    g.roundQueued = false;
    if (ammo <= 0) return;
    save.jar = 0; writeSave();
    hud.setJar(0, T.round.jarSize);
    if (T.round.repair) room.repairAll();
    room.live = true;
    radio.setRound(true);
    g.round = {
      n: save.rounds + 1, phase: 'in', t: 0, ammo, shots: 0, hits: 0, combo: 0, bestCombo: 0, points: 0, hitIds: new Set(),
      held: null, reloadAt: 0, flights: [], pressing: false, holdT: 0, steady: 0, seed: Math.random() * 100,
      fly: null, flyAt: rand(1.5, 5), flySeen: false, flyHit: false, ending: false,
    };
    mouse.down = false;
    hud.hideCallout();
    hud.aim(null);
    setTimeout(() => hud.callout({ title: 'SHOOTING ROUND!', sub: `${ammo} CAPS`, fine: 'Hold to steady your hand. Let go to throw.', win: true, hold: 2 }), 100);
    sound.whoosh(1); sound.pack(); shake.add(0.2);
    hud.round({ on: true, points: 0, ammo, combo: 0 });
    hintForState();
  }
  function heldPose(drop = 0) {
    const goal = inspectPose();
    return { pos: screenToPlaneAt(W() * 0.82, H() * (0.9 + drop), goal.pos), q: goal.q };
  }
  // where the crosshair is: your aim, plus drift, plus your shakes; holding the button calms it, too long and it gets worse
  function roundAim() {
    const r = g.round, R = T.round;
    const tired = clamp((r.holdT - R.tireAfter) / 1.5, 0, 1);
    r.steady = smooth(clamp(r.holdT / Math.max(0.05, R.steadyTime), 0, 1)) * (1 - tired);
    r.tired = tired > 0.05;
    const wob = (1 - R.steadyMax * r.steady) * (1 + 1.5 * tired);
    const s = R.sway * 14 * pxScale();
    const sx = s * (Math.sin(time * 1.1 + r.seed) * 0.6 + Math.sin(time * 2.7) * 0.4) + tired * 9 * pxScale() * Math.sin(time * 23);
    const sy = s * (Math.sin(time * 1.6 + 2) * 0.5 + Math.sin(time * 3.3 + r.seed) * 0.35) + tired * 7 * pxScale() * Math.sin(time * 19);
    const k = 45 * T.feel.flingScatter * pxScale();
    return { x: mouse.x + (handShake.ox * k + sx) * wob, y: mouse.y + (-handShake.oy * k + sy) * wob };
  }
  function throwRoundCap() {
    const r = g.round, cap = r.held;
    const a = roundAim();
    const su = clamp(a.x / W(), 0.005, 0.995), sv = clamp(a.y / H(), 0.005, 0.995);
    const pv = backdrop.toPlate(su, sv).v;
    const dir = new THREE.Vector3(su * 2 - 1, -(sv * 2 - 1), 0.5).unproject(camera).sub(camera.position).normalize();
    const dist = 140 + (1 - clamp(pv, 0, 1)) * 170;   // the higher up the picture, the further back in the room
    r.held = null; r.ammo--; r.shots++;
    r.holdT = 0; r.pressing = false;
    r.flights.push({
      cap, from: cap.group.position.clone(), to: camera.position.clone().addScaledVector(dir, dist), su, sv, x: a.x, y: a.y, t: 0, landed: false,
      dur: 0.3 + dist / 1000, spin: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), spinRate: 22, scale: cap.group.scale.x,
    });
    r.reloadAt = r.t + T.round.reload;
    r.lastShotT = r.t;
    g.stats.flings++;
    sound.play('flick', { rate: rand(0.95, 1.15) });
    sound.whoosh(0.9, 0.3 + dist / 1000);
    hud.round({ ammo: r.ammo });
    hintForState();
  }
  function landRoundCap(f) {
    const r = g.round, R = T.round;
    const p = backdrop.toPlate(f.su, f.sv);
    // the fly first: is it near where the cap got to?
    const fly = r.fly;
    let t = null, isFly = false;
    if (fly && !fly.dead && Math.hypot(fly.x - f.su * W(), fly.y - f.sv * H()) < 0.05 * H()) isFly = true;
    else t = targetAt(p.u, p.v);
    if (!t && !isFly) {
      r.combo = 0;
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
      pts = rp((t.points || 0) * mult + (fresh ? R.newTargetBonus : 0) + (firstEver ? room.firstBonus : 0));
      if (!save.taught.round) save.taught.round = true;   // a first hit: the hint has done its job
      if (firstEver) extra.push('FIRST HIT EVER!');
      say = t.say || 'HIT!';
      const broke = room.hit(t, time);   // after the points: a broken thing is worth less from now on
      playHit(t, broke);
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
    hud.setPoints(g.points, prizes.grand.points, pts);
    sound.coin(r.combo >= 3);
    writeSave();
  }
  // the fly: wanders between random spots, sometimes lands for a moment, leaves when its time is up
  function updateFly(r, dt) {
    const R = T.round;
    if (!r.fly && !r.flySeen && r.phase === 'play' && r.t > r.flyAt && r.ammo > 0) {
      r.flySeen = true;
      if (Math.random() < R.flyChance) {
        const fromLeft = Math.random() < 0.5;
        r.flyCame = true;
        r.fly = { x: fromLeft ? -0.05 * W() : 1.05 * W(), y: rand(0.1, 0.4) * H(), vx: 0, vy: 0, t: 0, wp: null, wpT: 0, rest: 0, buzz: sound.buzz(), angle: 0 };
      }
    }
    const f = r.fly;
    if (!f) return;
    f.t += dt;
    if (f.dead) {
      hud.fly({ u: f.x / W(), v: f.y / H(), angle: f.angle, dead: true });
      if (r.t - f.deadAt > 1.2) { r.fly = null; hud.fly(null); }
      return;
    }
    const leaving = f.t > R.flyLife || r.ending || r.ammo <= 0 && !r.held && !r.flights.length;
    f.wpT -= dt;
    if (leaving) f.wp = { x: f.x < W() / 2 ? -0.1 * W() : 1.1 * W(), y: f.y - 0.2 * H() };
    else if (!f.wp || f.wpT <= 0) {
      f.wp = { x: rand(0.14, 0.86) * W(), y: rand(0.08, 0.52) * H() };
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
    f.buzz?.set(f.x / W() * 2 - 1, sp < 0.05 * H() ? 0.08 : clamp(0.4 + sp / H(), 0.4, 1));
    hud.fly({ u: f.x / W(), v: f.y / H(), angle: f.angle });
    if (leaving && (f.x < -0.08 * W() || f.x > 1.08 * W())) { f.buzz?.stop(); r.fly = null; hud.fly(null); }
  }
  function endRound() {
    const r = g.round;
    r.phase = 'card';
    hud.aim(null);
    stopLoops();
    save.rounds++;
    session.rounds++; logSoon();
    stamps.max('rounds', save.rounds);
    stamps.emit('round', { shots: r.shots, hits: r.hits, misses: r.shots - r.hits, broke: r.broke || 0, points: r.points, combo: r.bestCombo });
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
        ['Best round', '', `${(save.roundBest || 0).toLocaleString('en-US')} pts`],
        ['Things in the room hit (ever)', '', `${everHit()} / ${room.total}`],
      ],
      button: 'BACK TO DRINKING ▶',
      onContinue: () => { r.phase = 'out'; hud.round({ on: false }); radio.setRound(false); },
    });
    sound.win();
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
      backdrop.center.set(0.5 + (clamp(R.centerX, half, 1 - half) - 0.5) * e, 0.5 + (clamp(R.centerY, half, 1 - half) - 0.5) * e);
    }
    const hideDesk = roundK > 0.02 || room.editing;
    if (hideDesk !== deskHidden) setDeskVisible(!hideDesk);
    canvas.classList.toggle('roundCursor', !!r);
    if (!r) return null;
    r.t += dt;
    if (r.phase === 'in' && r.t > 0.9) { r.phase = 'play'; hintForState(); }
    if (r.phase === 'out') {
      if (roundK <= 0.002) {
        g.round = null;
        radio.setRound(false);
        room.live = false;
        hud.round({ on: false });
        checkTiers(0.4); refreshProgress();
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
    updateFly(r, dt);
    if (r.phase !== 'play') return null;
    // the next cap comes up into your throwing hand
    if (!r.held && r.ammo > 0 && r.t >= r.reloadAt) { r.held = roundCap(); r.heldT = 0; }
    if (r.held) {
      r.heldT += dt;
      const pose = heldPose(0.25 * Math.pow(1 - clamp(r.heldT / 0.22, 0, 1), 2));
      const c = r.held.group;
      c.position.copy(pose.pos);
      c.position.x += handShake.ox * 0.3; c.position.y += handShake.oy * 0.3;
      c.quaternion.copy(pose.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(time * 1.7) * 0.06, Math.sin(time * 1.3) * 0.08, 0)));
      c.scale.setScalar(0.5);
    }
    if (r.pressing && mouse.down) r.holdT += dt; else r.holdT = 0;
    // out of caps: wait for the last one to land, then the card
    if (r.ammo <= 0 && !r.held && !r.flights.length && !r.ending) { r.ending = true; setTimeout(endRound, 900); }
    if (!mouse.inside || r.ending) { hud.aim(null); return null; }
    const a = roundAim(), su = a.x / W(), sv = a.y / H();
    const p = backdrop.toPlate(su, sv);
    const overFly = r.fly && !r.fly.dead && Math.hypot(r.fly.x - a.x, r.fly.y - a.y) < 0.05 * H();
    const target = overFly ? null : targetAt(p.u, p.v);
    hud.aim({ u: su, v: sv, target, pts: target ? rp(target.points) : 0, fly: overFly, steady: r.steady, tired: r.tired });
    return target;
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
          reveal(i.entry, i.lines, i.ruined, i.lost);
        }
      }
    } else if (g.state === 'inspect') {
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
      else if (T.feel.inspectHold > 0 && i.t > T.feel.inspectHold) startPutDown();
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
        addToJar();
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
      if (k >= 1) {
        c.position.copy(i.toPos);
        c.quaternion.copy(i.toQ);
        sound.play('clink', { gain: 0.7 });
        g.deskCaps.push(i.cap);
        while (g.deskCaps.length > 24) { const old = g.deskCaps.shift(); scene.remove(old.group); old.dispose(); }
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

  // ---------- the radio and the room tone ----------
  // Both start once the game has (the first click, past the opening ad), so the music is no part of the first load.
  let radioOn = false;
  function updateRadio(realDt) {
    if (!radioOn) {
      if (sound.ctx.state !== 'running' || g.intro) return;
      radioOn = true;
      roomTone.start(); radio.start();
    }
    const box = room.things.find((t) => t.kind === 'boombox');   // it plays from the first boom box in the room
    if (box) radio.boomboxX = box.d.x;
    radio.update(); roomTone.update(realDt);
  }
  // the player's own radio volume and mute (the sticker under the cash tag, or M)
  hud.setMusic(radio.player.vol, radio.player.mute);
  hud.onMusic = (o) => {
    sound.unlock();
    if (o.mute === 'toggle') radio.setMute(!radio.player.mute); else if (o.vol != null) radio.setVolume(o.vol);
    hud.setMusic(radio.player.vol, radio.player.mute);
  };
  addEventListener('keydown', (e) => {
    if ((e.key === 'm' || e.key === 'M') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target?.closest?.('.lil-gui, textarea')) hud.onMusic({ mute: 'toggle' });
  });

  function tick() {
    const nowT = performance.now(); const realDt = Math.min((nowT - lastT) / 1000, 1 / 20); lastT = nowT;
    if (g.hitstop > 0) { g.hitstop -= realDt; g.timeScale = T.feel.hitstopScale; }
    else g.timeScale += (1 - g.timeScale) * (1 - Math.exp(-realDt * 14));
    const dt = realDt * g.timeScale;
    time += dt;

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
      bg.position.x += bottleShake.ox; bg.position.y += bottleShake.oy;
      bg.rotation.z += bottleShake.ox * 0.05; bg.rotation.x += bottleShake.oy * 0.03;
      bg.position.y -= 0.45 * g.tapKick;   // a tap knocks it down a touch
    }
    if (bottleIsHeld(g.bottle)) g.bottle.face(camera.position);   // the front label faces you
    updatePutDown(g.bottle, dt);
    updateLever(dt);
    updateTwist();
    updateOpener(dt);
    updateDing(dt);
    updateShaken(dt);
    updateBeatRing();
    updateFlash(realDt);
    updateTeach();
    updatePackPanel(realDt);
    session.peak = Math.max(session.peak, bpm());
    // caffeine wears off (real time, so a break cools you down)
    g.caffeine *= Math.pow(0.5, realDt / Math.max(1, T.feel.caffeineHalfLife));
    g.full *= Math.pow(0.5, realDt / Math.max(1, T.feel.fullHalfLife));
    // really full: burps sneak out at random
    if (Math.random() < overFull() * T.sound.fullBurpsPerMin / 60 * realDt && sound.burp()) setTimeout(burpJolt, 120);
    hud.setHeart(bpm(), jitter(), T.feel.heartShowBpm);
    updateBladder(realDt);
    updateStamps(realDt);
    updateRadio(realDt);
    sound.setHeartIntensity(smooth(clamp((bpm() - T.sound.heartFrom) / Math.max(1, T.sound.heartFull - T.sound.heartFrom), 0, 1)));
    updateFlying(dt);
    updateInspect(dt);
    const aimed = updateAim();
    const aimedR = updateRound(dt);
    setAimHighlight(aimed || aimedR, realDt);
    updateSwap(dt);
    updateArrival(dt);
    updateHintClear();
    // a full cap jar: the round starts once the next bottle is in your hand
    if (g.roundQueued && !g.round && !room.editing && T.round.enabled && g.state === 'ready' && !g.swap && !g.drinking && !g.away && !g.runQueued
      && !g.statsOpen && !g.intro && !g.introRising && g.p < 0.001 && !(g.bottle.shaken > 0) && performance.now() - g.readyAt > 600) startRound();
    g.bottle.update(dt);
    g.bottle.foamHead.update(dt, MOUTH_R, g.bottle);
    updateDrink(dt);
    if (g.drinking && g.drinking !== g.bottle) { g.drinking.update(dt); g.drinking.foamHead.update(dt, MOUTH_R, g.drinking); }
    foam.update(dt);
    shake.update(realDt, T.feel.shake);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  // swap the cap on the bottle in your hand for a freshly rolled (or chosen) one
  function reprintCap() {
    if (g.state !== 'ready' || g.swap || !g.cap || g.p > 0.001) return false;
    const b = g.bottle;
    b.capSeat.remove(g.cap.group); g.cap.dispose();
    const { cap, entry, lines } = newCapFor(g.count + 1, b.type);
    b.entry = entry; b.capLines = lines;
    b.capSeat.add(cap.group);
    g.cap = cap;
    return true;
  }
  const editor = new RoomEditor(room, backdrop, { canvas, frame: frameEl, setHint: (s) => setHint(s), onExit: () => hintForState(), canEdit: () => !g.round && !g.away && !g.intro && !g.introRising });
  const guiHooks = {
    newBottle: () => {
      if (g.swap || g.drinking || g.statsOpen || g.choosing || g.state === 'hooked') return;
      if (g.inspect) { startPutDown(); return; }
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
      const slot = g.bottle.slot;
      if (slot) slot.type = t;
      g.bottle.capSeat.remove(g.cap.group); g.cap.dispose();
      scene.remove(g.bottle.group); g.bottle.dispose();
      const s = spawnBottle(-SWAP_DROP, t);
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
      const { ids } = bottles.deal(g.pack.n, full.length, save.seenTypes, save.unlockAll);
      // unlocking shows them off: one of every type first, as far as the pack has room, then the usual deal
      if (on) bottles.types.filter((t) => t !== bottles.standard).forEach((t, k) => { if (k < ids.length) ids[k] = t.id; });
      full.forEach((i, k) => { g.pack.slots[i].type = bottles.get(ids[k]) || bottles.standard; });
      g.pack.next = null;
      showPack({ peek: true });
      return on ? `Every bottle type is unlocked (${bottles.types.length})` : `Types unlock by pack number again (this is pack ${g.pack.n})`;
    },
    prizeIds: () => prizes.table.entries.map((e) => e.id),
    forceCap: (id) => {
      prizes.queued = id;
      return reprintCap() ? 'Reprinted the cap in your hand' : 'The next bottle gets it';
    },
    reloadPrizes: async () => {
      const ok = await prizes.load();
      hud.setPoints(g.points, prizes.grand.points);
      return ok ? `Loaded ${prizes.table.entries.length} prizes` : 'Could not load prizes.json (see console)';
    },
    addPoints: (n) => { g.points += n; hud.setPoints(g.points, prizes.grand.points, n); checkTiers(0.2); writeSave(); setTimeout(() => refreshProgress(), 300); },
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
    fillJar: () => { save.jar = T.round.jarSize; hud.setJar(save.jar, T.round.jarSize, true); g.roundQueued = true; writeSave(); },
    roundNow: () => { if (g.round) return; if (save.jar <= 0) save.jar = T.round.jarSize; g.roundQueued = true; if (g.state !== 'ready') return; g.readyAt = 0; },
    endPack: () => {
      // every bottle still in the pack is thrown out, so the one in your hand is the last
      for (const s of g.pack.slots) if (s.state === 'full') s.state = 'empty';
      g.pack.next = null;
      g.pack.opened = g.pack.slots.filter((s) => s.state === 'empty').length;
      showPack({ peek: true });
      if (g.choosing) { g.choosing = false; startSwap(); }
    },
  };
  buildGui(sound, guiHooks);

  // expose for debugging in the console
  window.PDA = {
    g, T, scene, camera, backdrop, room, editor, save, sound, mouse, renderer, foam, hud, prizes, opener,
    beat, session, bottles, kits, stamps, radio, roomTone,
    debug: guiHooks,   // everything the Debug folder's buttons do (forceType, unlockAll, fillJar...)
    fn: { startRound, endRound, throwRoundCap, startRun, pop, startFlip, startPutDown, startDrink, startSwap, slip, shakeBottle, shakeGap, jitter, tapBottle, bottleUnder, tryHook, logText, doingNow, writeLog,
      pickBottle, dealPack, showPack, bpm, canHook, beginArrival },
  };
  requestAnimationFrame(tick);
}

// No mouse (a phone or tablet): the game is all wrist, so show a card instead of loading it.
// ?touch in the address shows the card on a computer; ?desktop plays anyway.
function noMouse() {
  const q = new URLSearchParams(location.search);
  if (q.has('desktop')) return false;
  if (q.has('touch')) return true;
  const mm = (s) => !!window.matchMedia?.(s).matches;
  return !mm('(any-pointer: fine)') && (mm('(any-pointer: coarse)') || navigator.maxTouchPoints > 0);
}
function touchCard() {
  document.getElementById('frame').remove();
  const el = document.createElement('div');
  el.id = 'touchCard';
  el.innerHTML = `<div class="card"><div class="paper"></div>
    <div class="k">PLEASE DRINK AGAIN</div>
    <div class="burst"><div class="in">MOUSE<br>REQUIRED*</div></div>
    <div class="big">BEST ON A<br>COMPUTER</div>
    <p>You lever the caps off with a mouse, and it is all in the wrist. Open this page on a laptop or desktop to play.</p>
    <div class="fine">*No purchase necessary. Mouse necessary. Thumbs not accepted at this time.</div>
    <a href="?desktop=1">I have a mouse plugged in: play anyway</a>
  </div>`;
  document.body.appendChild(el);
  torn(el.querySelector('.paper'), 1.2, 12);
}

if (noMouse()) touchCard();
else main().catch((e) => {
  console.error(e);
  const l = document.getElementById('loading');
  if (l) l.textContent = 'Could not start: ' + e.message + ' (run it with npm start, not by opening the file)';
});
