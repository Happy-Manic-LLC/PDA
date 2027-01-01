// Go-kart test: puts it together and runs it. Open go-kart-test.html (its own page: nothing here is part of the game).
import * as THREE from 'three';
import './asleep.js';
import { buildFarmBarn } from './barn.js';
import { barn as BARN } from './county.js';
import { T, loadTuning, buildPanel, rideOf } from './tune.js';
import * as W from './world.js';
import { createDrive, REAR } from './drive.js';
import { buildKart } from './kartmodel.js';
import { createTruck } from './truckdrive.js';
import { buildTruck, R as TYRE, TREAD, AX, AZ } from './truck.js';
import { buildFlip, FLIP, D as FLIPD } from './flip.js';
import { buildShaken, SHAKE, TRACK } from './shaken.js';
import { softTyres } from './fliptyre.js';
import { createDonut } from './donut.js';
import { createCombo } from './combo.js';
import { buildRuts } from './ruts.js';
import { buildTank } from './tank.js';
import { createTank } from './tankdrive.js';
import { buildTankFx } from './tankfx.js';
import { createGun } from './tankgun.js';
import { buildJunk } from './junk.js';
import { createRide } from './wallride.js';
import { buildRaceway } from './racewayview.js';
import { buildTrial } from './trial.js';
import { buildFx } from './fx.js';
import { buildClods } from './clods.js';
import { buildWash } from './wash.js';
import { splashed, slammed } from './mud.js';
import { buildProps } from './props.js';
import { buildSound } from './sound.js';
import { buildCam } from './cam.js';
import { buildInput } from './input.js';
import { createTurbo } from './turbo.js';
import { buildNorth, shadeAt } from './northview.js';
import { buildFlag } from './flag.js';
import { buildCaps, BRAND_COLOR } from './caps.js';
import { buildBoombox } from './boombox.js';
import { buildLife } from './life.js';
import { buildReveal } from './reveal.js';
import { buildGarageLife } from './garagelife.js';
import { buildOpener } from './truckopen.js';
import { buildBadge, buildSigns, logoImg } from './immt.js';
import { buildBeeper } from './beeper.js';
import { G as GARAGE } from './garageplan.js';
import { game, onSwitch, play, truckOpened, wipe } from './store.js';
import { createRun } from './run.js';
import { buildArena } from './arenaview.js';
import { buildHouses } from './houses.js';
import { buildFireworks } from './fireworks.js';
import { buildShowoff } from './showoff.js';
import { buildLap } from './lap.js';
import { buildRival } from './rival.js';
import { buildValley } from './valleyview.js';
import { buildBoards } from './boards.js';
import { buildGrounds, words as signWords } from './groundsview.js';
import { buildBun } from './bun.js';
import { buildSmash } from './smash.js';
import { buildCounty } from './countyview.js';
import { buildGates } from './gates.js';
import { buildTour, showPicture } from './tour.js';
import { buildWatch } from './watch.js';
import { buildBrush } from './brush.js';
import { buildCreek } from './creekview.js';
import { buildTower } from './watertower.js';
import { buildTurbines } from './turbines.js';
import { buildCorn } from './corn.js';
import { buildFarm } from './farm.js';
import { inCorn } from './sites.js';
import { buildMenu } from './menu.js';
import { buildBacklights } from './backlights.js';
import { mudRest } from './mudcoat.js';
import { buildWorldMap } from './worldmap.js';
import { buildMinimap } from './minimap.js';
import { prefs, set as setPref } from './prefs.js';
import { buildTornado, NOBODY } from './tornado.js';
import { buildSky } from './sky.js';
import { buildPower } from './powerlines.js';
import { buildWireSound } from './wiresound.js';
import { buildCows } from './cows.js';
import { buildStormCam } from './stormcam.js';
import { buildBreakables } from './breakables.js';
import { buildRebuild } from './rebuild.js';
import { buildGroundSound } from './groundsound.js';
import { buildTimber } from './timber.js';
import { buildDam } from './dam.js';
import { buildBeavers } from './beavers.js';
import { buildBeaverSound } from './beaversound.js';
import { afloat } from './pond.js';
import { buildDiscover } from './discover.js';
import { createTricks } from './tricks.js';
import { buildRollers, BALL } from './rollers.js';
import { buildBigClimb } from './bigclimb.js';
import { buildTraffic } from './traffic.js';
import { buildCarSound } from './carsound.js';
import { buildHoodSound } from './hoodsound.js';
import { buildPets } from './pets.js';
import { buildGigs, TRUCKS } from './gigs.js';
import { buildGigView } from './gigview.js';
import { buildJobs } from './jobs.js';
import { RAFT } from './jobplan.js';
import { buildGigSound } from './gigsound.js';
import { buildToss } from './toss.js';
import { buildCab } from './cab.js';
import { buildFries } from './food.js';
import { STOP as BUNSTOP, lane as bunPath } from './bunplan.js';
import { buildJets } from './jets.js';
import { buildView } from './runview.js';
import { creekDist, setRoots, trees, N as NORTH } from './north.js';

const $ = (id) => document.getElementById(id);
// where the ball and the barrels wait: only on the stadium's floor
const ROLL = [{ kind: 'ball', x: 286.5, z: -346.5, yaw: 1.2 },
  ...[[285.5, -420.5, 0.4, 0], [288, -421.6, 1.3, 0], [285, -417.8, 2, 0]].map(([x, z, yaw, lie]) => ({ kind: 'barrel', x, z, yaw, lie }))];
// the tuning panel, its button and the load check: with ?debug in the address
const PANEL = /[?&](debug|tune)\b/.test(location.search);
const phone = matchMedia('(hover: none) and (pointer: coarse)').matches || /[?&]phone/.test(location.search);

async function boot() {
  const sound = buildSound(T, { phone }); await Promise.all([loadTuning(), sound.load()]);
  const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();

  // a bright blue day, with a sun you could fry a cap on, and a little pale haze down the street (the sky itself is sky.js)
  scene.fog = new THREE.Fog('#c3dbec', 60, 230);
  const sky2 = new THREE.HemisphereLight('#c9e0ff', '#9c9a5c', 1.4); scene.add(sky2);
  const sun = new THREE.DirectionalLight('#fff0d0', 4.1), SUN = new THREE.Vector3(-0.62, 0.62, 0.42).normalize(), sky = buildSky(scene, { phone, SUN, T });
  sun.castShadow = true; const SH = phone ? 1024 : 2048, HALF = 23; sun.shadow.mapSize.set(SH, SH);
  Object.assign(sun.shadow.camera, { left: -HALF, right: HALF, top: HALF, bottom: -HALF, near: 1, far: 90 }); sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.035; sun.shadow.radius = 1.4; scene.add(sun, sun.target);

  const world = W.buildWorld(scene, { lowEnd: phone }), kart = buildKart(); scene.add(kart.group);
  let bottle = null; const fx = buildFx(scene, W), clods = buildClods(scene, { T, heightAt: (x, z) => W.heightAt(x, z), phone }), view = buildCam(T, world.canopyFade);
  // the land behind the fence: the woods and the quarry, drawn in pieces as you get near
  const north = buildNorth(scene, { phone, leafMat: world.leafMat, mat: world.mat, on: { rustle: (v) => sound.rustle(v), snap(v, i) { sound.snap(v); view.kick(2.4 + v); run.on.sapling(i); }, swing: () => run.on.swing(), knock: (k, v) => sound.knock(k, v), stones: (v) => sound.stones(v) } });
  const arena = buildArena(scene, { phone, mat: world.mat });
  const valley = buildValley(scene, { phone, mat: world.mat, leafMat: world.leafMat, geo: north.geo, grain: north.grain });
  // the tank's own map (grounds.js), a long way off: built the first time somebody goes there
  const grounds = buildGrounds(scene, { phone, mat: world.mat, leafMat: world.leafMat, geo: north.geo, grain: north.grain });
  // what can be broken of the fences and gates that used to be the edges of separate maps (breakables.js)
  const wreckers = {}, breaks = buildBreakables(scene, { phone, fx, grounds, on: { line: 'WE SAID PREFERRED', kart: (s) => wreckers.kart?.(s), said: (s) => wreckers.said?.(s), broke: (...a) => wreckers.broke?.(...a), bent: (v) => wreckers.bent?.(v), land: (o, v) => wreckers.land?.(o, v) } });
  bottle = buildRaceway(scene, { walls: breaks.walls, warm: (t) => renderer.initTexture(t), ready: (o) => { const was = o.visible; o.visible = true; const p = renderer.compileAsync(o, view.cam, scene); o.visible = was; return p; }, phone, mat: world.mat, leafMat: world.leafMat, geo: north.geo, grain: north.grain, farMat: world.farMat, meadow: world.meadow });
  const flag = buildFlag(scene, kart);
  const caps = await buildCaps(scene, { phone }); for (const c of caps.list) c.color = BRAND_COLOR[c.brand];
  const [cfg, gigWords, beeps] = await Promise.all(['config/kart-run.json', 'config/kart-gigs.json', 'config/kart-beeper.json'].map((f) => fetch(f, { cache: 'no-store' }).then((r) => r.json())));
  // the light and the haze of each place, blended as you go from one to the next
  const AIR = { yard: { near: 60, far: 230, fog: '#c3dbec', sun: 4.1, sky: 1.4, top: '#c9e0ff', exp: 1.1 }, woods: { near: 18, far: phone ? 80 : 100, fog: '#a9c9a4', sun: 3.0, sky: 1.5, top: '#c4e2d4', exp: 1.05 }, quarry: { near: 60, far: phone ? 160 : 210, fog: '#d3dfe2', sun: 4.3, sky: 1.35, top: '#cfe2fa', exp: 1.08 },
    // (the valley is in the hill's shadow: a cooler light down there, and the lights are on)
    valley: { near: 90, far: phone ? 330 : 420, fog: '#a9c1da', sun: 3.0, sky: 1.55, top: '#c4d6fa', exp: 1.1, sunC: '#ffeccc' }, arena: { near: 100, far: phone ? 260 : 380, fog: '#a6bfda', sun: 3.0, sky: 1.6, top: '#c8d8fa', exp: 1.12, sunC: '#ffeccc' }, tunnel: { near: 50, far: 200, fog: '#4a4038', sun: 0.5, sky: 1.15, top: '#ffe2b4', exp: 1.05, sunC: '#ffe2b4' }, stadium: { near: 90, far: 330, fog: '#8ea9c6', sun: 3.5, sky: 1.5, top: '#d3e2ff', exp: 1.1, sunC: '#fff4e0' },
    county: { near: 75, far: phone ? 210 : 330, fog: '#c1daec', sun: 4.2, sky: 1.4, top: '#c9e0ff', exp: 1.1 },
    race: { near: 95, far: phone ? 235 : 340, fog: '#c6dcea', sun: 4.2, sky: 1.4, top: '#cfe2fb', exp: 1.09 },
    // (out on the proving grounds you can see a long way)
    grounds: { near: 110, far: phone ? 330 : 470, fog: '#c4dbeb', sun: 4.3, sky: 1.38, top: '#cde1fb', exp: 1.09 } };
  const air = { near: 60, far: 230, sun: 4.1, sky: 1.4, exp: 1.1 }, cTo = new THREE.Color(), RANGE = phone ? 130 : 999, clear = () => air.near + (air.far - air.near) * 0.84;          // (how far you can make anything out in the haze: nothing nearer than that may be switched off)
  bottle.update(0, { x: 4, z: -20 }, view.cam, 'yard'); let area = 'yard', hideAt = 0, wasX = 0, wasZ = 0;
  // what stands out on the proving grounds, further off than the haze lets you see: not drawn (most of what a phone saves on the road past it)
  const lost = { list: null, n: 0, c: new THREE.Vector3() }; function haze() {
    if (!smash || !grounds.root.visible || lost.n++ % 24) return; if (!lost.list || lost.n % 1200 === 1) { lost.list = []; for (const r of [grounds.root, smash.root]) r?.traverse((o) => { if (o.isMesh && o.geometry?.attributes.position) { o.updateWorldMatrix(true, false); if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); } else if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); lost.list.push(o); } }); }
    const p = view.cam.position, far = Math.min(air.far + 6, 640); for (const o of lost.list) { const s = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere, c = lost.c.copy(s.center).applyMatrix4(o.matrixWorld), see = Math.hypot(c.x - p.x, c.z - p.z) - s.radius * 1.2 < far; if (see !== !o.userData.lost) { o.userData.lost = !see; o.layers.mask = see ? 1 : 0; } }
  }
  function surroundings(dt) {
    tornado?.untint();
    area = W.areaOf(d.z, d.x); const a = AIR[area], jumped = Math.hypot(d.x - wasX, d.z - wasZ) > 30, k = jumped ? 1 : 1 - Math.exp(-1.6 * dt); if (jumped) county.now(d.x, d.z, phone ? 110 : 190); wasX = d.x; wasZ = d.z; if (jumped) hideAt = 0; for (const q of ['near', 'far', 'sun', 'sky', 'exp']) air[q] += (a[q] - air[q]) * k;
    scene.fog.near = air.near; scene.fog.far = air.far; scene.fog.color.lerp(cTo.set(a.fog), k); sky2.color.lerp(cTo.set(a.top), k); sun.color.lerp(cTo.set(a.sunC || '#fff0d0'), k); sky.mat.color.lerp(cTo.set(a.air || '#ffffff'), k); sun.intensity = air.sun; sky2.intensity = air.sky; renderer.toneMappingExposure = air.exp;
    { const shade = area === 'woods' ? shadeAt(d.x, d.z, time) : 1; if (d.tank) tank.setShade(0.4 + 0.6 * shade); else if (d.big) { mine().setShade(0.35 + 0.65 * shade); if (d.flip) flip.dark(Math.max(area === 'stadium' || area === 'tunnel' ? 0.75 : 0, 1 - shade, sky?.s?.k ?? 0)); } else kart.setShade(shade); } const far = Math.min(RANGE, air.far);
    { shyly(); const on = pgNear(), cf = area === 'grounds' ? 640 : 340; grounds.update(dt, view.cam, on); haze(); blank.visible = grounds.left > 0; if (run && run.s.mode !== 'title' && (d.x > 96 && d.z > -210 || on)) makeGrounds(); if (tornado?.storm.on) { const S = tornado.storm.S; if (S.stage === 'down' && S.near < 400) { county.blow(S.x, S.z, S.r * 1.1, S.v); brush.blow(S.x, S.z, S.r, S.force); } } county.update(dt, view.cam, area === 'grounds' ? Math.min(air.far, 300) : Math.min(air.far + (phone ? 0 : 12), 330), !W.ARENA.inBowl(view.cam.position.x, view.cam.position.z, -6)); bottle.update(dt, d, view.cam, area, clear()); if (view.cam.far !== cf) { view.cam.far = cf; view.cam.updateProjectionMatrix(); } }
    const broad = area === 'grounds' ? (phone ? 230 : 330) : far; north.update(dt, d, view.cam, Math.min(RANGE, clear()), fx); valley.update(dt, d, view.cam); signs.update(dt); boards.update(dt, Math.min(130, far)); timber.update(dt); props.cull(d, Math.min(95, far)); junk.draw(d, area === 'grounds' ? broad * 0.8 : Math.min(110, far), view.cam); world.squash(dt, d.x, d.z, Math.min(90, far)); houses.update(dt, broad, rival?.live ? [d, rival.s] : [d]); setRoots(T.woods.roots); fx.setSpray(T.quarry.spray);
    if (hideAt++ % 9 === 0) for (const b of world.blocks) { const s = b.geometry.boundingSphere; b.visible = Math.hypot(s.center.x - view.cam.position.x, s.center.z - view.cam.position.z) - s.radius < air.far + (phone ? 0 : 18); }
    sky.update(dt, view.cam, tornado?.storm.S); tornado?.tint(area);
  }
  let lastSplash = 0, time = 0, honked = false, back2 = 0, show = null;
  // the kart floats on the beavers' pond, and at turbo speed goes through their dam once there is one worth it (dam.js)
  let dam = null, beavers = null; const pondside = { ...W, heightAt: (x, z) => { const h = W.heightAt(x, z); if (x < 56 && x > 9 && z < -28 && z > -75) return W.CREEK.deck(x, z) ? h : afloat(x, z, h); const w = W.CREEK.dist(x, z) < 0 ? W.wet(x, z) : 0; return w < 0.5 ? h : h + (w - 0.45 + 0.018 * Math.sin(time * 2.3 + x * 0.6)) * clamp01((w - 0.5) / 0.22) ** 2 * (3 - 2 * clamp01((w - 0.5) / 0.22)); }, collide(x, z, r, out, y) { W.collide(x, z, r, out, y); if (dam && dam.stage > 2 && dam.fast()) for (let k = out.length; k--;) if (out[k].kind === 'dam') out.splice(k, 1); return out; },
    // the raceway: is it up on the bridge or under it, and the two curved walls (wallride.js)
    at(y) { W.RACE.rider.y = y; }, twist: W.RACE.twist, ride: createRide({ T, walls: W.RACE.walls, tune: W.RACE.tune, floor: (x, z) => W.RACE.heightR(x, z, -99), on: { land: (hit, t) => kartOn.land(hit, t), riding: (r, dt) => trial?.riding(r, dt), done: (r) => trial?.rode(r), flown: (f) => trial?.flown(f), launch: () => sound.blip(0.7), scrape(v) { sound.knock('wood', Math.min(1, v / 8)); view.kick(2.4); } } }) };
  let trial = null; const kartOn = {
    land(hit, air) { box.jolt(hit); slammed(d, T, hit); trial?.landed(hit); run.on.landed(hit); sound.land(hit, d.rearSurf); if (air > 0.45) sound.blip(0.7); view.kick(hit); fx.burst(d.x, d.y, d.z, d.rearSurf, hit); if (hit > 5.5) rumble(0.8, 160); if (hit > 7.5) props.laundry.drop(); if ((d.rearSurf === 9 || d.rearSurf === 10) && hit > 3) sound.stones(Math.min(1, hit / 9)); },
    launch() { d.vx *= W.HOOD.carry(d.x, d.z, d.vx); d.vy = Math.max(d.vy, W.HOOD.lift(d.x, d.z, d.vx, T.jump.gravity)); }, burst(k) { sound.burst(k); view.kick(2.3 + k * 0.5); rumble(0.4 * k, 180); }, bump(s) { sound.bump(s); view.kick(2.6 + s * 0.06); },
    float() { ui.shout(...any(cfg.beavers?.float, ['AFLOAT', 'SORT OF'])); }, hit(kind, v, x, z) { if (kind === 'dam') { dam.bump(v, x, z); kind = 'wood'; } if (kind === 'chain' || kind === 'link') breaks.bump(kind, v, x, z, d); trial?.crashed(v); run.on.bumped(kind, v, x, z); rival?.saw(v); if (!sound.crash(kind, v / 9)) sound.knock(kind, v / 9); view.kick(2.2 + v * 0.7); if (v > 3) fx.burst(x, d.y + 0.2, z, kind === 'bush' ? 0 : 3, v * 0.5); if (kind === 'pool') fx.splash(x, 0.4, z, d.vx * 0.3, d.vz * 0.3, v); rumble(Math.min(1, v / 9), 120); },
    // what a kart goes through if it is going fast enough: fences, tyres, boards, bales
    ram: (g, h, s) => (g.kind === 'brk' ? breaks.kart(g, h, s) : g.kind === 'thing' ? breaks.hitThing(g, h, s) : g.kind === 'hay' ? brush.ram(g, h, s) : g.kind === 'fence' ? torn(g, h, s) : false),
  }, drive = createDrive(T, pondside, kartOn);
  const d = drive.s;
  // everything in between: the county road, the fields, the river (county.js, roads.js)
  const outback = {}, county = buildCounty(scene, { T, d, phone, mat: world.mat, leafMat: world.leafMat, geo: north.geo, grain: north.grain, heightAt: W.heightAt, paving: world.paving, on: { laid: (t) => outback.laid?.(t), hit: (o, v) => outback.hit?.(o, v), hang: (n, o) => breaks.hang(n, o), keepSign: (t, at) => breaks.keepSign(t, at) } }); world.horizon.push(county.ring); world.farMat = county.ring.material;
  // Two can drive about: you (d), and DIOKO-KRUSHER (rival.s, rival.js). as(who, what) does something in one's name: `me` is who,
  // noises come from where they are, the camera shakes as much as it would from here, and whoever did it gets the points.
  let me = d, rival = null, tornado = null; const as = (v, fn) => { v ||= d; if (v === me) return fn(); const was = me, go = () => { try { return fn(); } finally { me = was; houses.use(was); } }; me = v; houses.use(v); return v === d ? go() : sound.from(v.gale ? tornado.bus : rival.bus, go); };          // (the third is the tornado (tornado.js): what it breaks is nobody's doing)
  const kick = (p) => { if (me === d) view.kick(p); else if (me.gale) { const k = 1 - tornado.S.near / 110; if (k > 0 && p > 2.2) view.kick(2.2 + (p - 2.2) * 0.35 * k); } else if (p > 2.2) view.kick(2.2 + (p - 2.2) * 0.5 * rival.near ** 2); }, rum = (v, ms) => { if (me === d) rumble(v, ms); }, tell = () => (me === d ? run.on : me.gale ? NOBODY : rival.on);
  // ---------------------------------------------------------------- the monster truck (truck.js, truckdrive.js) and the junk cars
  // It drives the same state `d` as the kart; d.big says which of the two you are in. Its ground is the kart's, but the garage is shut to it.
  const truck = buildTruck(renderer); scene.add(truck.group); let vehicle = 'kart', wanted = 'kart'; const shake = (p) => kick(p * rideOf(me).camShake);
  let garage = null, opener = null, beeper = null; const curl = W.ARENA.jumps.filter((J) => J.curl), ground = { heightAt: (x, z) => (RAFT.on ? RAFT.lift(x, z, W.heightAt(x, z)) : W.heightAt(x, z)), surfAt: W.surfAt, wet: W.wet, rough: (x, z) => z < NORTH.gateZ && x < 104 && !W.COUNTY.inCounty(x, z) && W.COUNTY.off(x, z) > 0.5 && !W.ARENA.inArena(x, z) && W.bigAt(x, z) !== 'lane' && W.bigAt(x, z) !== 'down', loose: W.looseAt, get stunts() { return W.ARENA.FLOOR.onFloor(d.x, d.z) ? W.ARENA.FLOOR : null; }, curls: (x, z) => curl.some((J) => Math.abs(x - J.lip - W.ARENA.AT.x) < 6 && Math.abs(z - J.z) < 6), collide(x, z, r, out) { W.collide(x, z, r, out); garage?.hits(x, z, r, out); for (let k = out.length; k--;) if (out[k].c?.lip || out[k].c?.log || out[k].kind === 'dam') out.splice(k, 1); if (x < -50 && z < -20 && W.RACE.shut(x, z, r, out) && time > (ground.kart || 0)) { ground.kart = time + 5; if (me === d && d.big) ui.shout(...(cfg.race?.karts || ['KARTS PREFERRED', 'MANAGEMENT HAS GIVEN UP'])); } if (W.inGrounds(x, z)) { const { AT, REACH } = W.GROUNDS, east = W.COUNTY.EAST, ex = x - AT.x + r - REACH.x - 4, ez = z > 0 || x > east + 5 ? Math.abs(z) + r - REACH.z - 4 : -1; if (x > east - r && x <= east + 5 && z < -REACH.z - 6) out.push({ nx: -1, nz: 0, depth: x + r - east, kind: 'thicket' }); if (ex > 0) out.push({ nx: -Math.sign(x - AT.x), nz: 0, depth: ex, kind: 'thicket' }); if (ez > 0) out.push({ nx: 0, nz: -Math.sign(z), depth: ez, kind: 'thicket' }); if ((ex > 0 || ez > 0) && run.inRun && time > (ground.told || 0)) { ground.told = time + 6; ui.shout(...(cfg.grounds?.edge || ['TOO FAR'])); } } return out; } };
  let grate = 0, scraped = 0;
  const events = {
    // the bowl's own tricks (stunt.js): up a wall, off a pop-up, on two wheels
    wall() { sound.v8?.rev?.(0.8); cheer(0.4); }, offWall() { cheer(0.6); view.kick(2); }, flop() { combo.flop(); }, pop1(how, v) { sound.v8?.boom(0.25 + v / 24); shake(2.4 + v * 0.12); rum(0.6, 140); cheer(0.35); fx.burst(me.x, me.y, me.z, 1, 3); }, balance(k) { combo.begun(k); }, balanced(o) { combo.ended(o); },
    // a wheelie nearly too far: the back bumper drags along the ground behind it, throwing sparks
    scrape(dt, k, vf) { grate += dt * (phone ? 55 : 110) * (0.7 + 0.6 * k); while (grate >= 1) { grate--; const h = me.pitch, back = -(1.05 + 1.5 * Math.cos(h)), w = (Math.random() - 0.5) * 1.7, sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), x = me.x + sy * back + cy * w, z = me.z + cy * back - sy * w, q = Math.random(), y = ground.heightAt(x, z) + 0.15, vx = me.vx * (0.75 - 0.6 * q) - sy * 2 + (Math.random() - 0.5) * 4.5, vz = me.vz * (0.75 - 0.6 * q) - cy * 2 + (Math.random() - 0.5) * 4.5, vy = 0.8 + Math.random() * 4.2, life = 0.25 + Math.random() * 0.45, big = 0.09 + Math.random() * 0.1; for (let i = 0; i < 4; i++) tankFx.puff(3, x - vx * i * 0.0045, y - vy * i * 0.0045, z - vz * i * 0.0045, vx, vy, vz, big * (1 - i * 0.17), life, { a: 1 - i * 0.2, up: -9, dr: 0.8, gr: 0 }); if (q < 0.07) tankFx.puff(4, x, y + 0.2, z, me.vx, 0, me.vz, 3.2, 0.09, { a: 0.8, up: 0 }); } if (time > scraped) { scraped = time + 0.09; shake(0.5 + 0.7 * k); rum(0.35 + 0.4 * k, 110); } },
    land(hit, air) { if (me === d) box.jolt(hit); slammed(me, T, hit); tell().landed(hit * 0.7); if (hit > 3.5) cheer(0.25 + hit * 0.07, air > 1.1); if (air > 0.5) sound.v8?.rev?.(0.85); sound.v8?.boom((hit - 1) / 9); shake(2.2 + hit * 1.05 + air); if (hit > 1.6) { const q = me.wheel.reduce((a, b) => (b.hit && !a.hit ? b : a)); if (!q.car) clods.ring(me.x, me.wheel.reduce((a, b) => a + b.g, 0) / 4 - TYRE, me.z, clods.kindOf(q), Math.min(12, hit + air * 1.5), me.vx, me.vz); } if (hit > 4) rum(1, 260); if ((me.surf === 5 || me.surf === 8) && hit > 2) { fx.splash(me.x, me.y + 0.2, me.z, me.vx, me.vz, hit * 1.6); sound.splash(14, me.surf === 8); } },
    slam(v) { if (me !== d) return; tankFx.slam(d, v, (T.tank.tracks > 0) ? 1 : 0.4); view.jolt(Math.min(1.6, v / 4.5) * T.tank.camShake); sound.v8?.thud(0.5 + v / 6); },
    thud(v) { sound.v8?.thud(v / 7); shake(2.2 + v * 0.35); rum(0.4, 90); },
    hit(kind, v, x, z) { tell().bumped(kind, v, x, z); if (me === d) rival?.saw(v); if (!sound.crash(kind, v / 8)) sound.knock(kind, v / 8); sound.v8?.boom(v / 16); shake(2.4 + v * 0.8); if (v > 3) fx.burst(x, me.y + 0.6, z, kind === 'bush' ? 0 : 3, v * 0.6); rum(Math.min(1, v / 8), 160); },
    // over it goes, onto the roof
    roof(v) { sound.v8?.crush(0.4 + v / 12); sound.v8?.boom(v / 9); shake(3 + v * 0.5); rum(1, 260); fx.scrap(me.x + (me.ox || 0), me.y + 0.6, me.z + (me.oz || 0), me.vx, me.vz, 8 + Math.round(v * 2)); },
    fell: (t, h, s) => timber.hit(t, h, s), ram: (g, h, s) => (g.kind === 'town' ? water.ram(g, h, s) : g.kind === 'bigbarn' ? barn.ram(h, s) : g.kind === 'mill' || g.kind === 'stump' ? g.gone : g.kind === 'pole' ? power.ram(g, h, s) : g.kind === 'brk' ? breaks.ram(g, h, s) : g.kind === 'thing' ? breaks.hitThing(g, h, s) : g.kind === 'hay' ? brush.ram(g, h, s) : g.kind === 'fence' ? torn(g, h, s) : smash ? smash.ram(g, h, s) : false),
    breach: (b, h, s) => houses.breach(b, h, s), get rubble() { return houses.rubble; },
    // grinding over a pile; sat on one going nowhere; and the front coming up on nitro
    heave(v, spin) { sound.grind(v, spin); shake(2.25 + v * 1.6 + spin * 0.03); rum(0.25 + v * 0.5, 90); fx.plaster(me.x - Math.sin(me.yaw) * 1.4, me.z - Math.cos(me.yaw) * 1.4, me.vx - Math.sin(me.yaw) * spin * 0.5, me.vz - Math.cos(me.yaw) * spin * 0.5, 2 + Math.round(v * 5 + spin * 0.4), false); },
    stuck() { if (me !== d) return rival.bogged(); const l = cfg.stuck || [['ROCK IT', 'OR NITRO']]; ui.shout(...l[(Math.random() * l.length) | 0]); }, pop(v) { sound.v8?.boom(0.3 * v); shake(3.4 + v); rum(1, 220); },
    flatten(s, vx, vz) { if (s.flat) return; s.flat = true; tell().flattened(s.kind); const v = Math.min(1, 0.4 + me.speed / 14); if (s.kind === 'bush') { const m = s.half || 0; fx.leaves(Math.max(s.x - m, Math.min(s.x + m, me.x)), 0.7, s.z, vx * 0.5, vz * 0.5, 34); sound.rustle(v); sound.snap(0.35 + v * 0.3); } else if (s.kind === 'pool') { fx.splash(s.x, 0.4, s.z, vx * 0.5, vz * 0.5, 11); sound.splash(12); shake(4); } else { sound.v8?.crush(0.7); sound.knock('gate', v); shake(4); if (s.kind === 'line') props.laundry.drop(); } },
  }, monster = createTruck(T, ground, events, d), softer = softTyres(renderer, truck, T, phone);
  // FLIP TOP (flip.js): the same driving code with a shape and numbers of its own. It is only built when somebody first gets into it
  const flipRig = { group: new THREE.Group(), sprung: new THREE.Group(), body: new THREE.Group() }, flipDrive = createTruck(Object.create(T, { truck: { get: () => T.flip } }), ground, events, d, FLIP); let flip = null; flipRig.sprung.add(flipRig.body); flipRig.group.visible = false; scene.add(flipRig.group);
  const getFlip = () => { if (!flip) { flip = buildFlip(renderer, { T, phone, ...flipRig }); flip.on.floored = () => { if (!d.flip) return; for (let k = 0; k < 4; k++) { const p = flip.point(`stack${k}`, V); for (let i = 0; i < 5; i++) { const q = 0.6 + Math.random() * 0.5; fx.emit(p.x, p.y, p.z, d.vx * 0.5 + Math.random() - 0.5, 1.6 + i * 0.5, d.vz * 0.5 + Math.random() - 0.5, i % 2 ? '#1d1b19' : '#34302c', 0.13, q + i * 0.08, { puff: 1, gr: 1.5, a: 0.42, f: -0.5 }); } } }; flip.ready = renderer.compileAsync?.(flip.group, view.cam, scene); } return flip; }, mine = () => (d.flip ? getFlip() : d.shaken ? getShaken() : truck), mineDrive = () => (d.flip ? flipDrive : d.shaken ? shakeDrive : monster);
  // CAP CRUSHER: SHAKEN (shaken.js): CAP CRUSHER on FLIP TOP's driving, with its own numbers again. Built the first time too
  const shakeRig = { group: new THREE.Group(), sprung: new THREE.Group() }, shakeDrive = createTruck(Object.create(T, { truck: { get: () => T.shaken } }), ground, events, d, SHAKE); let shaken = null; shakeRig.body = shakeRig.sprung; shakeRig.group.visible = false; scene.add(shakeRig.group);
  const getShaken = () => { if (!shaken) { shaken = buildShaken(renderer, { T, phone, ...shakeRig }); paintIt?.(prefs.paint); shaken.ready = renderer.compileAsync?.(shaken.group, view.cam, scene); } return shaken; };
  // GRAND PRIZE, the tank: the same `d` again, with d.big and d.tank set (tank.js, tankdrive.js, tankfx.js, tankgun.js)
  const tank = buildTank(renderer), tankDrive = createTank(T, ground, events, d), tankFx = buildTankFx(scene, { phone, heightAt: W.heightAt, surfAt: W.surfAt }), mouthAt = new THREE.Vector3(), barrel = new THREE.Vector3(); scene.add(tank.group); d.muzzle = mouthAt; let gun = null, met = false, smash = null, opening = null;
  // the big soft things are flattened by any part of it, not only its wheels: you can drive clean through the swing set
  const trample = () => { if (me.air && me.y > W.heightAt(me.x, me.z) + 1.6) return; const s = Math.sin(me.yaw), c = Math.cos(me.yaw), hw = me.tank ? 2.4 : 1.6, hl = me.tank ? 4.95 : 2.7; for (const o of W.softs) { if (o.flat) continue; const m = o.kind === 'swing' ? 2.2 : o.kind === 'line' ? (W.L.line.x1 - W.L.line.x0) / 2 : 0, r = o.kind === 'pool' ? W.L.pool.r : o.kind === 'bush' ? 0.5 : 0.1; for (let q = -m; q <= m + 0.01; q += m ? m / 4 : 1) { const dx = o.x + q - me.x, dz = o.z - me.z; if (Math.abs(dx * c - dz * s) < hw + r && Math.abs(dx * s + dz * c) < hl + r) { events.flatten(o, me.vx, me.vz); break; } } } };
  // carSound: the crashes. bump: a fifth of a second of slow motion, the first time in a run that something is flattened
  const carSound = buildCarSound({ sound, T }), bump = { left: 0, had: false, slow: false };
  const tarmac = (x, z) => (W.atHome(x, z) ? W.HOOD.onRoad(x, z) : W.COUNTY.off(x, z) < 0.5);          // (on a street or a road)
  const junk = buildJunk(scene, { T, phone, on: { as, road: tarmac,
    // one that was carried off has come down again (storm.js)
    dropped(c, v) { const l = Math.hypot(c.x - d.x, c.z - d.z); if (l > 140) return; const k = 1 - l / 140; sound.sfx.play(['car_crush_long_01', 'car_crush_long_02', 'car_crush_deep_01'], { volume: 1.3 * k * Math.min(1.2, 0.4 + v / 14), position: { x: c.x, y: c.y + 0.5, z: c.z }, big: true, cooldown: 0.3 }); fx.burst(c.x, c.y + 0.2, c.z, W.surfAt(c.x, c.z), 10); fx.scrap(c.x, c.y + 0.5, c.z, c.vx * 0.4, c.vz * 0.4, 16); if (l < 45) { view.kick(2.4 + 5 * (1 - l / 45)); rumble(1 - l / 45, 220); } },
    crunch(v, x, y, z) { sound.v8 ? sound.v8.crush(v) : sound.crash('metal', v); shake(2.6 + v * 5); fx.scrap(x, y, z, me.vx, me.vz, 6 + Math.round(v * 16)); rum(0.5 + v * 0.5, 130); }, glass(x, y, z, vx, vz) { sound.v8?.glass(); fx.glass(x, y, z, vx, vz); }, 
    // hit, crushed, flattened (1, 2, 3); a wall of the RV gone; straight through it
    stage(c, n, how, v) { const at = { x: c.x, y: c.y + 0.7, z: c.z }, vx = me.vx * 0.5, vz = me.vz * 0.5; if (how === 'over') { if (n > 1) { cheer(n === 3 ? 1 : 0.7); if (n === 3) { fx.burst(at.x, c.y, at.z, W.surfAt(at.x, at.z), 4); if (me === d && !bump.had) { bump.had = true; bump.left = 0.2; } } } } else if (n === 1) { carSound.hit(at, Math.min(1, v / 12)); fx.scrap(at.x, at.y, at.z, vx, vz, 10); shake(3 + v * 0.12); } else if (n === 2) { carSound.crush(at); fx.scrap(at.x, at.y, at.z, vx, vz, 22); fx.glass(at.x, at.y + 0.5, at.z, vx, vz); fx.steam(at.x, at.y + 0.4, at.z, 0, 0, 10, 1); shake(5.2); rum(0.9, 220); cheer(0.7); } else { carSound.flat(at, c.S.big); fx.scrap(at.x, at.y, at.z, vx, vz, 30); fx.glass(at.x, at.y, at.z, vx * 1.4, vz * 1.4); fx.burst(at.x, c.y, at.z, W.surfAt(at.x, at.z), 5); shake(6.4); rum(1, 280); cheer(1); if (me === d && !bump.had) { bump.had = true; bump.left = 0.2; } } tell().car(c, n); },
    // a zone of one (crush.js) starts to fold, stands there groaning, or gives; and each window by itself
    zone(what, c, p, o) {
      carSound.zone(what, c, p, o); if (what === 'glass') { const v = 2.2; fx.glass(p.x, p.y, p.z, me.vx * 0.3 + (o.n ? c.c * o.out * v + (o.n === 1 ? -c.s * v : 0) : c.s * v), me.vz * 0.3 + (o.n ? -c.s * o.out * v + (o.n === 1 ? -c.c * v : 0) : c.c * v), phone ? 14 : 26); return; }
      if (what === 'fold') { fx.scrap(p.x, p.y, p.z, me.vx * 0.3, me.vz * 0.3, 5); shake(2.4); rum(0.3, 90); return; } if (what === 'hold') { shake(2.2); rum(0.25, Math.min(400, o.secs * 1000)); return; }
      const k = o.light ? 0.45 : o.last ? 1 : 0.8; fx.scrap(p.x, p.y, p.z, me.vx * 0.5, me.vz * 0.5, Math.round(20 * k)); if (o.kind === 'engine') fx.steam(p.x, p.y + 0.2, p.z, 0, 0, 5, 0.8); shake(3 + 3.2 * k + (o.big ? 0.8 : 0)); rum(0.4 + 0.6 * k, 90 + 160 * k);
    },
    burst(c) { const at = { x: c.x, y: c.y + 1.2, z: c.z }; carSound.burst(at); fx.scrap(at.x, at.y, at.z, 0, 0, 34); fx.glass(at.x, at.y + 0.5, at.z, 0, 0); shake(5.6); rum(1, 260); cheer(1, true); tell().camper?.(c, 'burst'); }, through(c) { const at = { x: c.x, y: c.y + 1.2, z: c.z }; carSound.through(at); fx.scrap(at.x, at.y, at.z, me.vx * 0.6, me.vz * 0.6, 50); fx.plaster(at.x, at.z, me.vx, me.vz, 14, false); shake(7.5); rum(1, 400); cheer(1.2, true); if (me === d) { bump.left = 0.2; ui.shout('DRIVE-THROUGH', 'THERE WERE PEOPLE\'S PLANS IN THERE. SORRY.'); } tell().camper?.(c, 'through'); },
    steam(x, y, z, k) { fx.steam(x, y, z, 0, 0, k > 0.5 ? 2 : 1, 0.55 + 0.3 * k); }, fizz(x, y, z) { fx.splash(x, y, z, 0, 0, 1.4); }, land: (...a) => carSound.land(...a), collect(o, who) { if (who !== d) return false; carSound.got(o.p); run.on.hubcap(!!o.K.hub); return true; },
    shove(v, x, y, z) { sound.v8?.crush(0.25 + v / 14); shake(2.3 + v * 0.4); fx.scrap(x, y, z, me.vx, me.vz, 5 + Math.round(v)); }, dust(x, y, z, vx, vz) { fx.burst(x, y, z, W.surfAt(x, z), 0.5); },
    kart(v, x, z) { tell().bumped('metal', v, x, z); rival?.saw(v); if (!sound.crash('metal', v / 9)) sound.knock('metal', v / 9); kick(2.2 + v * 0.7); rum(Math.min(1, v / 9), 120); },
  } });
  // the houses: CAP CRUSHER goes through them (houses.js)
  const houses = buildHouses(scene, world.houses, { T, d, phone, mat: world.mat, on: { as,
    // the wind getting under a roof (storm.js): boards going, one after another
    lift(o, n, ef) { const x = (o.x0 + o.x1) / 2, z = (o.z0 + o.z1) / 2, l = Math.hypot(x - d.x, z - d.z); if (l > 110) return; if (time > (o.creaked || 0)) { o.creaked = time + 0.25; sound.crack(Math.min(1, 0.3 + n * 0.12), false); if (ef > 1) sound.rubble(0.6); } if (l < 70 && ef > 1) fx.plaster(x, z, me.vx, me.vz, 3, false); },
    // the wall leaning and tearing; something heavy giving way under you or in front of you; a roof (0 = it groans and sags, 1 = here it comes)
    crack(v, x, z, brick) { sound.crack(v, brick); fx.plaster(x, z, 0, 0, 3 + Math.round(v * 7), brick); shake(2.3 + v); rum(0.4 + v * 0.3, 90); }, glass(x, y, z, dx, dz) { sound.v8?.glass(); fx.glass(x, y, z, dx * 2, dz * 2); },
    crunch(v, x, y, z, p) { sound.crack(v * 0.8, p.brick); if (p.tin) sound.v8?.crush(v * 0.6); fx.plaster(x, z, me.vx, me.vz, 3 + Math.round(v * 6), p.brick); shake(2.3 + v); }, bonk(v, x, y, z) { sound.v8?.thud(0.3 + v * 0.5); sound.rubble(0.9); shake(2.5 + v * 1.4); rum(0.6, 100); fx.plaster(x, z, 0, 0, 5, false); }, kart(v) { sound.knock('wood', v / 8); kick(2.2 + v * 0.4); },
    collapse(o, step) { const x = (o.x0 + o.x1) / 2, z = (o.z0 + o.z1) / 2, near = Math.max(0, 1 - Math.hypot(x - d.x, z - d.z) / 45); sound.collapse(step, near); if (!step) { shake(2.4 + near); return; } shake(3 + near * 5); rum(1, 700); for (let i = 0; i < (phone ? 7 : 14); i++) fx.plaster(o.x0 + Math.random() * (o.x1 - o.x0), o.z0 + Math.random() * (o.z1 - o.z0), (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, 9, !!o.brick && i % 3 === 0); },
    ground: W.heightAt, creak: (v) => sound.creak(v), house: (o, what) => tell().house(o, what), thing(p, v) { sound.knock(p.tin ? 'metal' : 'wood', 0.4 + v / 14); if (p.name === 'tv' || p.name === 'lamp') sound.v8?.glass(); tell().thing(p.name); },
    wall({ x, z, v, e, slow, inner, brick, glass, vx, vz }) { broke(x, z, 'wall'); sound.wall(slow ? 0.45 : Math.min(1, v / 14), { brick, inner, glass, burst: !inner && e > 0.7 }); if (glass) fx.glass(x, 1.6, z, vx, vz); fx.plaster(x, z, vx, vz, Math.round((inner ? 14 : 30) * (0.8 + e)), brick); if (!inner && e > 0.7) fx.plaster(x, z, vx * 1.7, vz * 1.7, 26, brick); shake(inner ? 2.7 : 3.2 + v * 0.2); rum(inner ? 0.4 : 1, inner ? 80 : 200); if (!inner) tell().wall(); },
    roof(n, x, y, z) { fx.plaster(x, z, me.vx, me.vz, Math.min(10, 2 + n), false); sound.rubble(0.8); shake(2.4); }, land(p, v, h) { sound.rubble(Math.min(1, v / 11)); fx.burst(p.x, h + 0.05, p.z, 3, Math.min(3, v * 0.35)); },
  } });
  // the crowd at the monster truck grounds likes a big landing, a flat car and a lap
  const stands = () => { let l = 1e9; for (const s of W.RACE.stands) l = Math.min(l, Math.hypot(s.x - d.x, s.z - d.z)); return Math.max(0, 1 - l / 130); };
  const cheer = (v, big = false) => { if (me === d && area === 'race') { bottle.cheer = Math.max(bottle.cheer, v * 1.4); sound.cheer(Math.min(1, v) * (0.3 + 0.7 * stands()), big); } if (W.ARENA.inArena(me.x, me.z)) { arena.cheer = Math.max(arena.cheer, v * 1.4); sound.cheer(Math.min(1, v) * (me.x > W.ARENA.DOOR.x1 ? 1 : 0.6), big && me === d); } }, broke = (x, z, kind) => pets.broke(x, z, kind);
  // the trees it knocks down, and the signs and the barricade on the way to the stadium
  const timber = buildTimber({ T, d, trees: [...trees, ...W.VALLEY.trees, ...W.GROUNDS.trees, ...W.COUNTY.trees, ...world.baked], heightAt: W.heightAt, on: {
    // the shed, or the little wagon beside it, going under
    crush(t, v) { tell().timber(timber.down); if (t.tin) { sound.v8?.crush(0.5); return; } sound.fence(1); sound.v8?.crush(0.6); shake(3.6); rum(0.8, 200); fx.plaster(t.x, t.z, me.vx, me.vz, 34, false); fx.burst(t.x, 0.6, t.z, 3, 6); props.trash.spill(t.x, 0, t.z, me.vx / 9, me.vz / 9, 6 + v, 26, ['plank'], 0.5); },
    snap(t, v) { tell().timber(timber.down); { const at = { x: t.x + t.dx * 3, y: W.heightAt(t.x, t.z) + 1.5, z: t.z + t.dz * 3 }; if (t.s < 0.55) sound.snap(0.8); else sound.treeDown(Math.min(1, v / 10), at, !!t.on); } broke(t.x, t.z, 'tree'); shake(3 + v * 0.22); rum(0.7, 150); fx.leaves(t.x, W.heightAt(t.x, t.z) + 3.6, t.z, me.vx * 0.4, me.vz * 0.4, 26); fx.burst(t.x, W.heightAt(t.x, t.z) + 0.4, t.z, 3, 4); },
    lean(t) { sound.treeLean({ x: t.x + t.dx * 3, y: W.heightAt(t.x, t.z) + 2.5, z: t.z + t.dz * 3 }); },
    thump(t, v) { const x = t.x + t.dx * 4.5 * t.s, z = t.z + t.dz * 4.5 * t.s, near = Math.hypot(x - d.x, z - d.z) < 40; if (!near) return; sound.v8?.boom(0.25 + v * 0.3); sound.rustle(1); fx.leaves(x, W.heightAt(x, z) + 1, z, 0, 0, 22); fx.burst(x, W.heightAt(x, z) + 0.2, z, 1, 3); },
  } });
  // the beavers: a dam across the creek, the pond behind it, and the two who are building it
  const any = (l, or) => (l?.length ? l[(Math.random() * l.length) | 0] : or), voice = buildBeaverSound({ T, sound, cam: view.cam }), rivals = () => (rival?.live ? [d, rival.s] : [d]), loosened = [];
  const loose = () => { loosened.length = 0; for (const b of props.trash.all) if (b.live && b.p.z < -28) { b.wake ||= () => { b.awake = true; b.still = b.rest = 0; }; loosened.push(b); } for (const b of junk.bits.list) if (b.p.z < -28 && b.p.x < 60) { b.wake ||= () => { b.rest = 0; }; loosened.push(b); } for (const b of props.list) if (b.p.z < -28 && !b.K.hold && !b.gone && !b.flat) { b.wake ||= () => { b.awake = true; b.still = 0; }; loosened.push(b); } return loosened; };
  dam = buildDam(scene, { T, d, phone, others: rivals, fx, mat: world.mat, sound, bits: loose, on: { boost: () => turbo.s.boost,
    broke(stage, by, at) { const k = stage / 4; as(by && by !== 'shell' && by !== d ? by : d, () => { voice.burst(at, k); shake(3 + 5 * k); if (me === d) view.boom(0.35 * k * T.cam.shake); rum(1, 300 + 500 * k); if (by) tell().dam?.(stage); cheer(1, true); }); if (stage > 2) { ui.shout(...any(cfg.beavers?.broke, ['DAM BUSTER', 'THEY JUST FINISHED THAT'])); life.startle(); } beavers?.outrage(); },
    knocked(v, x, y, z) { voice.sticks({ x, y, z }, v); }, entered(o, v, w, at) { as(o, () => { voice.enter(at, v * (0.6 + w * 0.6), o.big); fx.splash(at.x + Math.sin(o.yaw) * (o.big ? 2 : 0.6), at.y, at.z + Math.cos(o.yaw) * (o.big ? 2 : 0.6), o.vx, o.vz, Math.min(16, v * (o.big ? 1.5 : 1))); if (v > 5) shake(2.2 + v * 0.1); }); }, crossed() { run.on.pondCross(); } } });
  beavers = buildBeavers(scene, { T, d, phone, dam, timber, treeGeo: north.geo.tree, leafMat: world.leafMat, fx, voice, others: rivals, on: { fell(t, over) { if (over && run.inRun && Math.hypot(t.x - d.x, t.z - d.z) < 45) ui.shout(...any(cfg.beavers?.timber, ['TIMBER', 'NOT YOURS'])); }, crunch(v, x, y, z) { shake(3 + v * 0.15); rum(0.7, 160); sound.snap(1); voice.sticks({ x, y, z }, 9); fx.burst(x, y, z, 3, 4); tell().beaverLog?.(); }, bonked() { run.on.beaver(); } } });
  const boards = buildBoards(scene, { posts: { ...W.VALLEY.posts, ...Object.fromEntries(Object.entries(W.HOOD.posts).map(([k, p]) => [`hood ${k}`, p])) }, closed: W.VALLEY.closed, words: cfg.signs, heightAt: W.heightAt, mat: world.mat, d, on: { hit(o, v) { sound.fence(Math.min(1, 0.4 + v / 14)); kick(3 + v * 0.12); rum(0.6, 130); tell().sign(); }, land(o, v) { if (Math.hypot(o.mesh.position.x - me.x, o.mesh.position.z - me.z) < 30) sound.knock('wood', Math.min(0.8, v / 9)); } } });
  const signs = buildSigns(scene, { boards, mat: world.mat, heightAt: W.heightAt, phone, view });
  const rig = () => ({ kart, truck, flip, shaken, tank })[vehicle], drv = () => ({ kart: drive, truck: monster, flip: flipDrive, shaken: shakeDrive, tank: tankDrive })[vehicle], NEXT = { kart: 'truck', truck: 'shaken', shaken: 'flip', flip: 'tank', tank: 'kart' }, CALLED = { kart: 'GO-KART', truck: 'CAP CRUSHER', shaken: 'CAP CRUSHER: SHAKEN', flip: 'FLIP TOP', tank: 'GRAND PRIZE TANK' }, KEYS = { kart: ['5', 'Digit5'], truck: ['6', 'Digit6'], shaken: ['-', 'Minus'], flip: ['0', 'Digit0'], tank: ['7', 'Digit7'] };
  const treadOf = (s) => (s.flip ? T.flip.shape.tyre * FLIPD : s.shaken ? TRACK : TREAD);          // how wide a tyre is
  const camLabel = () => { document.body.classList.toggle('gunning', !!d.tank && view.c.mode === 'B'); };
  const dirt = { kart: 0, truck: 0, shaken: 0, flip: 0, tank: 0 };             // (each keeps its own while you are in another)
  // get into one or the other, where you are if there is room, else back at the start of this part of the map
  function ride(v, quiet, to = null) {
    show?.stop(true);
    const p = { x: me.x, z: me.z, yaw: me.yaw, speed: 0 }; dirt[vehicle] = me.mud; vehicle = v; me.big = v === 'kart' ? 0 : 1; me.tank = v === 'tank' ? 1 : 0; me.donut = 0; me.flip = v === 'flip' ? 1 : 0; me.shaken = v === 'shaken' ? 1 : 0; me.real = me.flip || me.shaken; me.stunts = me.big && !me.tank ? 1 : 0; me.slip = me.wheelie = 0; if (me.wh) Object.assign(me.wh, { k: null, up: false, scrape: 0 }); me.bal = null; if (me.real) mine(); kart.group.visible = !me.big; truck.group.visible = v === 'truck'; flipRig.group.visible = !!me.flip; shakeRig.group.visible = !!me.shaken; tank.group.visible = !!me.tank; view.c.aim = me.tank ? gun.s.look : null; if (view.c.mode === 'C' && (!me.big || me.tank)) view.c.mode = 'B'; view.c.seat = me.big && !me.tank ? (o) => mine().point('eye', o) : null; input.inp.tank = !!me.tank; input.inp.easy = !!me.real; document.documentElement.classList.toggle('flipping', !!me.real); gun.reset(); if (blast > 0) { blast = 0; sound.horn(false); } flag.show(!me.big); fx.setBig(me.big ? 1.3 : 1); sound.vehicle(me.big && v); document.body.classList.toggle('trucking', !!me.big && !me.tank); document.body.classList.toggle('tanking', v === 'tank'); camLabel();
    $('tTurbo').textContent = me.big ? 'NITRO' : 'TURBO'; me.mud = dirt[v]; for (let k = 0; k < 4; k++) fx.track(k, 0, 0, 0, 0, 0); if (quiet) return;
    const fx0 = Math.sin(p.yaw), fz0 = Math.cos(p.yaw), tight = me.tank ? [3.4, 0, -3.4].some((o) => ground.collide(p.x + fx0 * o, p.z + fz0 * o, 2.1, []).some((h) => h.kind !== 'rock' && !h.c?.soft && !h.c?.tree && !h.c?.lip)) : me.big ? [1.2, -1.2].some((o) => ground.collide(p.x + fx0 * o, p.z + fz0 * o, 1.55, []).some((h) => h.kind !== 'rock' && !h.c?.soft)) : W.collide(p.x, p.z, 1, []).length;
    if (to) reset(to); else if (me.big && !me.tank && junk.list.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < 5)) reset(); else if (tight) reset(); else { drv().reset(p); view.snap(d); flag.reset(); }
    d.mud = dirt[v];
    if (motor.state === 'on' || motor.state === 'pulling') { motor.state = 'off'; sound.cut(); crank(); }
    if (me.tank && !met && cfg.tank?.hello) { met = true; const l = cfg.tank.hello[gun.s.aim.bow ? 0 : 1] || cfg.tank.hello[0]; ui.shout(...l); }
  }
  // each of them goes wherever it fits. (On the proving grounds' own run, it is the tank or nothing)
  // (I MUST MONSTER TRUCK! has three of them, and no go-kart and no tank)
  const nextOf = () => (game.truck ? { truck: 'shaken', shaken: 'flip', flip: 'truck' }[vehicle] : run?.inRun && run.s.map === 'grounds' ? null : NEXT[vehicle]), allowed = (v) => !game.truck || TRUCKS.includes(v);
  const swap = async (to) => { if (run.blocked || opening) return; const v = nextOf() && (typeof to === 'string' ? to : nextOf()); if (!v || v === vehicle || !allowed(v)) return; const old = vehicle; wanted = v; ride(v, false, null); if (game.truck) { if (old !== 'truck') garage.home(old); garage.bow.none(); run.save.truck = v; run.keep(); } }, settle = () => { surroundings(9); surroundings(9); };
  // the proving grounds are drawn once they are near enough to be seen. The land and what stands on it are made a bit at a time, with a
  // breath in between, as soon as you are down that end of the street; only when you are put there by a button is it done in one go
  // the first look at the stadium from the county road: everything in it at once is one long frame, so what has never been drawn waits
  // on a layer no camera looks at, and comes out two at a time. Its surfaces and pictures are got ready before that
  const shy = []; let shyLeft = -1, shyTold = false; function shyly() {
    if (arena.left !== shyLeft) { shyLeft = arena.left; arena.root.traverse((o) => { if ((o.isMesh || o.isPoints || o.isSprite) && !o.userData.met) { o.userData.met = true; shy.push([o, o.layers.mask]); o.layers.set(31); } });
      if (!shyLeft && !shyTold && arena.root.children.length) { shyTold = true; const v = arena.root.visible, pics = new Set(); arena.root.visible = true; try { renderer.compileAsync(arena.root, view.cam, scene); } catch { /* it compiles as it draws */ } arena.root.visible = v; arena.root.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.map?.image) pics.add(m.map); }); (async () => { for (const t of pics) { await new Promise((r) => setTimeout(r, 40)); try { renderer.initTexture(t); } catch { /* it goes over as it draws */ } } })(); } }
    if (shy.length && (busy || arena.root.visible)) for (let i = 0; i < (busy ? 999 : 2) && shy.length; i++) { const [o, m] = shy.shift(); o.layers.mask = m; }
  }
  // (until it has been laid there is plain grass where it goes, so there is never a hole to see)
  const blank = new THREE.Mesh(new THREE.PlaneGeometry(672, 620).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#6f9440' })); blank.position.set(540, -0.6, 74); scene.add(blank);
  function pgNear() { const p = view.cam.position; return area === 'grounds' || Math.hypot(Math.max(204 - p.x, 0), Math.max(-236 - p.z, 0)) < (phone && area === 'yard' ? 96 : clear() + 8); }
  let hurry = false, making = null; const breathe = () => (hurry ? null : new Promise((r) => setTimeout(r, phone ? 70 : 30)));
  const openGrounds = () => (opening ||= (async () => { hurry = true; await new Promise((r) => setTimeout(r, 40)); await makeGrounds(); smash.audio.stock(); })().finally(() => { opening = null; hurry = false; }));
  const makeGrounds = () => (making ||= (async () => {
    { while (grounds.left) { grounds.step(); await breathe(); } const voices = await fetch('config/dioko-krusher.json').then((r) => r.json()).then((q) => q.voice).catch(() => ({})), audio = buildGroundSound({ T, sound, cam: view.cam, voices }), say = cfg.grounds?.words || {};
      const made = await buildSmash(scene, { breathe, T, d, phone, mat: world.mat, words: signWords, fx, tankFx, land: grounds, junk, audio, sound, on: { running: () => run.inRun, drag: (s) => breaks.drag(s), shove: (g, s, v) => breaks.shove(g, s, v), shake: (v) => { if (v > 0.04) { view.boom(Math.min(1.5, v) * T.tank.camShake * T.cam.shake); rumble(Math.min(1, v), 200); } }, ev(kind, o, n) { const l = say[kind]; if (l && (kind !== 'drum' || n === 4) && (kind !== 'barrier' || time > (say.at || 0))) { if (kind === 'barrier') say.at = time + 20; ui.shout(...l[(Math.random() * l.length) | 0]); } run.on.ground(kind, o, n); if (kind === 'tower') { sound.cheer(1, true); sound.fanfare(); smash?.shower(); for (let i = 0; i < (phone ? 4 : 8); i++) fireworks.rocket(smash.TW.x + (Math.random() - 0.5) * 40, 14 + Math.random() * 12, smash.TW.z + (Math.random() - 0.5) * 40, ['cap', 'ball', 'ring', 'willow'][i % 4], fireworks.COLORS[i % fireworks.COLORS.length], { x: 0, z: 1 }, { wait: 0.6 + i * 0.35, climb: 0.5, big: 1.7 }); rival.party.burst(d.x, d.y + 5, d.z, 0, 0, 1.6); rival.party.burst(smash.TW.x, smash.TW.y + 8, smash.TW.z, 0, 0, 2); } } } });
      made.audio = audio; for (const part of [made.root, grounds.root]) { const v = part.visible; part.visible = true; let p = null; try { p = renderer.compileAsync(part, view.cam, scene); } catch { /* it compiles as it draws */ } part.visible = v; try { await p; } catch { /* the same */ } await breathe(); }
      // its pictures go to the graphics card one at a time, and its shapes a few at a time, or the first look at it is one long frame
      const pics = new Set(); for (const part of [made.root, grounds.root]) part.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'emissiveMap', 'normalMap']) if (m[k]?.image) pics.add(m[k]); }); for (const t of pics) { try { renderer.initTexture(t); } catch { /* it goes over as it draws */ } await breathe(); }
      if (!hurry) { const kids = made.root.children.map((o) => [o, o.visible]); for (const [o] of kids) o.visible = false; made.root.visible = true; for (let i = 0; i < kids.length; i += 4) { const all = []; for (const [o] of kids.slice(i, i + 4)) o.traverse((q) => { all.push([q, q === o ? kids[kids.findIndex((k) => k[0] === o)][1] : q.visible, q.frustumCulled]); q.visible = true; q.frustumCulled = false; }); await breathe(); for (const [q, v, c] of all) { q.visible = v; q.frustumCulled = c; } } }
      smash = made; api.smash = smash; await breathe(); audio.stock(); }
  })());
  const rearSteer = () => { if (!me.big || me.tank) return; me.rearOn = !me.rearOn; };
  const props = buildProps(scene, {
    T, phone, struck: (o, rel) => { if (me === d) trial?.struck(o); tell().struck(o, rel); }, mail(v) { sound.mail(Math.min(1, v / 14)); kick(2.4 + v * 0.07); }, bin(v, x, z) { sound.bin(Math.min(1, v / 14), me.big && me.speed > 0.6 && Math.hypot(x - me.x, z - me.z) < 3.6 && v <= 4.01); broke(x, z, 'can'); kick(2.6 + v * 0.09); rum(Math.min(1, 0.4 + v / 20), 120); }, smash(v, x, z) { sound.smash(); kick(7.5); rum(1, 300); fx.burst(x, me.y + 0.3, z, 3, 6); },
    hit(kind, v, x, z, m) { sound.knock(kind, 0.25 + v / 11); kick(2.2 + v * 0.05 * Math.min(6, m) * 0.5); rum(Math.min(0.7, 0.2 + v * m / 120), 70); },
    sound(kind, v, x, z) { const far = Math.hypot(x - d.x, z - d.z); if (far < 25) sound.knock(kind, v * 0.7 * (1 - far / 25)); },
    fence(v, x, z) { sound.fence(Math.min(1, v / 13)); broke(x, z, 'fence'); kick(3.2 + v * 0.1); rum(Math.min(1, 0.4 + v / 18), 140); fx.burst(x, me.y + 0.3, z, 1, 3); }, link(v, x, z) { if (!sound.sfx.has('fence_chain_hit')) sound.knock('gate', 0.8 + v / 14); else sound.knock('chain', 1.1); broke(x, z, 'link'); kick(3.4 + v * 0.1); rum(0.8, 160); },
    flat(kind, v, x, z, m) { if (kind === 'can') sound.canCrush(Math.min(1, 0.35 + v / 12)); else sound.knock(kind, 0.35 + v / 12); if (m > 5) sound.v8?.crush(0.3); kick(2.3 + Math.min(1.5, m * 0.08)); fx.burst(x, W.heightAt(x, z) + 0.1, z, W.surfAt(x, z), 1.5); rum(0.35, 70); },
    cloth() { sound.cloth(); tell().cloth(); }, over() {},
  });
  function rumble(v, ms) { try { const p = [...(navigator.getGamepads?.() || [])].find(Boolean); p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: v, weakMagnitude: v * 0.6 }); } catch { /* no rumble */ } }

  // the turbo: heat, the blow-up, the sodas (turbo.js has the numbers; the engine's state is `motor` below)
  const V = new THREE.Vector3(), V2 = new THREE.Vector3(), grime = mudRest(), contact = { on: false, now: null }; let scanned = 0, scanFor = '';          // (contact: SHOW TIRE CONTACT in the panel)
  const turbo = createTurbo(T, {
    release(b) { sound.release(b); },
    blow() { run.on.blow(); motor.state = 'stalled'; motor.t = T.turbo.stall; sound.blow(); const p = rig().point('engine', V); fx.bang(p.x, p.y, p.z, d.vx, d.vz); fx.steam(p.x, p.y, p.z, d.vx, d.vz, 34, 1.25); view.kick(8); rumble(1, 260); d.hv += 0.5; },
    soda(was) { run.on.soda(); sound.soda(was); const p = rig().point('engine', V); fx.steam(p.x, p.y, p.z, d.vx, d.vz, 4 + Math.round(was * 22), 0.55 + was * 0.4); if (motor.state === 'stalled') motor.t = Math.min(motor.t, 0.7); },
  });
  const reset = (p = (area === 'race' && trial?.back()) || W.startOf(d.z, d.x)) => { show?.stop(true); if (motor.state === 'stalled') { motor.state = 'off'; crank(); } const kept = run?.inRun ? { sodas: turbo.s.sodas, heat: turbo.s.heat, max: turbo.s.max } : null; if (kept) run.s.over.air = null; turbo.reset(); if (kept) Object.assign(turbo.s, kept); const dirty = d.mud; tornado?.anchor.release(true); drv().reset(p); d.mud = dirty; tornado?.probe.follow(); if (d.tank) gun.reset(); rival?.makeRoom(); view.snap(d); flag.reset(); fx.track(0, 0, 0, 0, 0, 0); fx.track(1, 0, 0, 0, 0, 0); fx.track(2, 0, 0, 0, 0, 0); fx.track(3, 0, 0, 0, 0, 0); };
  const clamp01 = (v) => Math.max(0, Math.min(1, v)); let power = null, cows = null, film = null, brush = null, stream = null, water = null, mills = null, corn = null, farm = null, barn = null;
  // the wire round the proving grounds. (It is up before smash.js is: then it only tears, without the rest of it)
  function torn(g, h, s) { if (smash) return smash.ram(g, h, s); if (g.gone) return true; if (-(s.vx * h.nx + s.vz * h.nz) < 3) return false; if (grounds.tear(g.x, g.z, s.big ? 2.3 : 1.25, s.vx, s.vz)) sound.knock('chain', 1.2); const k = s.big ? 0.985 : 0.74; s.vx *= k; s.vz *= k; return true; }
  const renew = () => { W.ARENA.FLOOR.fresh(); tornado?.reset(); breaks.restore(); power?.restore(); power?.birds.reset(); cows?.restore(); bump.had = false; life.reset(); pets.reset(); jets.reset(); county.restore(); brush.restore(); water.restore(); mills.restore(); corn.restore(); farm.restore(); barn.restore(); props.restore(); north.restore(); junk.restore(); traffic.restore(); beavers.restore(); dam.restore(); timber.restore(); boards.restore(); climb.raise(); rollers.restore(); world.standUp(); rival?.restore(); if (smash) smash.restore(); else grounds.restore(); return houses.restore(); }, stand = () => { fx.clear(); clods.clear(); tankFx.clear(); fireworks.clear(); if (renew()) reset(); };
  const camera = () => { show?.stop(true); view.toggle(!!d.big && !d.tank); if (d.tank && view.c.mode === 'A') gun.behind(); camLabel(); };
  let tuneInfoAt = 0;
  // the engine: off until your first key or tap, when the cord is pulled; the gas does nothing until it fires. E cuts it.
  // stalled = it overheated: dead for a while, then the cord is pulled by itself.
  const motor = { state: 'off', t: 0, gas: 0, begun: false };
  const crank = () => { if (motor.state !== 'off') return; motor.state = 'pulling'; motor.t = sound.pull(); };
  const cut = () => { if (motor.state !== 'on' && motor.state !== 'pulling') return; motor.state = 'off'; sound.cut(); };
  // ---------------------------------------------------------------- the run (run.js), its screens and its radio
  // (the radio is parked: "radio": true in config/kart-run.json brings back the boombox, its button, its key and its sliders)
  const RADIO = !!cfg.radio; for (const e of document.querySelectorAll('.radio')) e.hidden = !RADIO;
  let run = null; const box = !RADIO ? { start() {}, update() {}, skip() {}, jolt() {}, setOn() {} } : buildBoombox(T, kart, { phone, muted: () => sound.muted, onSong: (n, k) => ui.song(n, k) });
  const ui = buildView({ caps, sound, act: { title: () => run.title(), play: (id) => enterGame(id), look: (id) => peek(id), key: (i) => opener.point(i), take: (i) => { sound.start(); opener.take(i); }, skipSmash: () => opener.press(), chug: () => run.chug(), again: () => run.chug(run.s.map), proving: async () => { if (opening) return; ui.wait(true); await openGrounds(); ui.wait(false); if (run.s.mode === 'title') run.chug('grounds'); }, free: () => run.free(), drink: (n) => run.drink(n), show: () => showing(false), showing: () => T.show.on, open: () => reveal.open(), skip: () => reveal.skip(), rebuild: () => rebuild(true), book: () => film.open(), shots: () => film?.list.length } });
  let reveal = null; const hooks = {
    won: () => reveal && !reveal.s.seen && !/[?&]title/.test(location.search) && (hooks.stage(), reveal.shut(), true),
    // which of the two games (store.js). An address of its own, or a choice already made since the page opened, and it is not asked
    pick() { if (game.only || game.chosen || /[?&](title|drive)\b/.test(location.search)) return null; opener.stop(); beeper.clear(); hooks.stage(); backstage(); peek(game.last); return { last: game.last, ever: game.everPlayed, words: beeps.choose }; },
    // I MUST MONSTER TRUCK! has no title screen: it is the smash, or the driveway
    trucks: () => game.truck && (startTrucks(), true),
    plug() { box.start(sound.context, sound.noise, sound.tap); },
    // the kart back on the driveway, engine off, everything standing, behind whatever screen is up
    stage(map) { tornado?.reset(); if (map === 'grounds') { if (!d.tank) ride('tank', true); } else if (d.big || !kart.group.visible) ride('kart', true); reveal?.end(); view.c.fixed = null; if (motor.state !== 'off') { motor.state = 'off'; } motor.begun = false; reset(map === 'grounds' ? W.GROUNDS.START : W.L.start); settle(); if (view.c.mode !== 'A') camera(); },
    wants: () => wanted, start(map, loose) { reveal?.end(); sound.start(); hooks.plug(); const v = map === 'grounds' ? 'tank' : wanted; if (vehicle !== v) ride(v, true); view.c.fixed = null; stand(); for (const k in dirt) dirt[k] = 0; d.mud = 0; reset(map === 'grounds' ? W.GROUNDS.START : W.L.start); settle(); if (map === 'grounds') smash.audio.stock(); motor.state = 'off'; motor.begun = true; crank(); document.body.classList.add('going'); },
    kill() { if (motor.state === 'on') cut(); else motor.state = 'off'; motor.begun = false; },
    below: () => traffic.under(d.x, d.z), shot: (id) => film?.photos.got[id], after: (what) => what === 'kartlap' && !!trial?.save.best, owe() { sky.s.owed = true; },
    laundry(map) { if (map === 'grounds') { const p = W.GROUNDS.TOILET, y = W.heightAt(p.x, p.z); reset(W.GROUNDS.START); view.c.fixed = { eye: [p.x + 6.4, y + 1.7, p.z - 3.6], move: [-0.4, 0.02, 0.2], at: [p.x, y + 1.35, p.z], fov: 40 }; return; } reset(W.L.start); props.laundry.restore(); view.c.fixed = { eye: [-7.6, 1.5, -1.5], move: [0.32, -0.03, -0.12], at: [-6.25, 1.08, -4.8], fov: 44 }; },
  };
  run = createRun({ T, d, turbo, motor, view, sound, caps, cfg, ui, fx, box, hooks }); onSwitch((id) => caps.shut(id === 'truck')); caps.shut(game.truck);
  // big jumps, seen from the side, with fireworks (showoff.js)
  const fireworks = buildFireworks(scene, { phone, heightAt: W.heightAt, on: { bang: (...a) => sound.bang(...a), rise: (s) => sound.rise(s), fizz: (w, s) => sound.fizz(w, s) } });
  show = buildShowoff({ T, d, W, view, fireworks, vehicle: () => vehicle, free: () => !run.blocked && !reveal?.s.on, on: { begin: () => cheer(1, true) } });
  // the first sight of the stadium (discover.js)
  const finding = buildDiscover({ d, heightAt: W.heightAt, view, fireworks, words: cfg, free: () => !run.blocked && !reveal?.s.on, on: { found(first) { ui.shout(...(first ? cfg.found : cfg.back)); run.on.found(first); if (first) { sound.fanfare(); cheer(1); } sound.cheer(first ? 1 : 0.4, !!first); } } });
  // flips and rolls, and the big hill
  const honkFor = (secs) => { blast = secs; sound.horn(true); }; let blast = 0;
  let held2 = 0; const flames = (v) => { if (d.flip) flip?.fire.burst(v); }, inBowl = () => W.ARENA.FLOOR.onFloor(d.x, d.z), combo = createCombo({ d, ui, words: cfg.combo, on: { score: (p, n) => run.on.trick(p, n), up(m) { sound.stepUp(m); }, start() { cheer(0.4); }, holding(k, t) { if (t > 1.5 && (t % 2) < (held2 % 2)) flames(0.5 + Math.min(0.9, t * 0.08)); held2 = t; if (k === 'bike') run.on.did('bicycle', { v: t, how: 'most' }); if (Math.random() < 0.02) cheer(Math.min(1, 0.3 + t * 0.09)); }, did(name, m) { if (/FLIP|CORKSCREW|SAVE|BICYCLE|WHEELIE|STAND/.test(name)) flames((/QUAD|TRIPLE|SAVE/.test(name) ? 1.7 : /DOUBLE/.test(name) ? 1.35 : /BICYCLE|WHEELIE|STAND/.test(name) ? 0.75 : 1) + 0.08 * (m - 1)); run.on.did('combo', { v: m, how: 'most' }); if (/BACKFLIP/.test(name) && inBowl()) run.on.did('bowl:backflip'); cheer(Math.min(1.3, 0.45 + m * 0.15), m > 2); }, groan(v) { if (inBowl() || area === 'race') sound.aww(v * T.sound.crowd); }, save() { bump.left = 0.75; sound.fanfare(); cheer(1.4, true); view.kick(3); rumble(1, 300); { const c = view.cam.position, x = d.x + 5, z = d.z, l = Math.hypot(c.x - x, c.z - z) || 1; fireworks.rocket(x, d.y + 11, z, 'cap', fireworks.COLORS[combo.s.saves % fireworks.COLORS.length], { x: (c.x - x) / l, z: (c.z - z) / l }); } }, done(m) { sound.stamp(); cheer(Math.min(1.4, 0.5 + m * 0.18), true); } } });
  const tricks = createTricks({ T, d, ui, words: cfg.tricks, on: { score: (p, n) => combo.pay(p, n), trick(k, n) { sound.stamp(); cheer(0.5 + n * 0.25); if (k !== 'air') { view.kick(2.4); rumble(0.4, 120); } }, landed() { sound.fanfare(); cheer(1, true); if (d.big && !d.tank && area === 'stadium') sound.play('truck_crowd_rev_big', 1.1 * T.sound.hits, { cooldown: 4, big: true }); }, missed() { sound.rubble(0.4); combo.crash(); } },
    right() { const p = d.pitch, y = d.yaw + (Math.cos(p) < 0 ? Math.PI : 0), m = d.mud; mineDrive().reset({ x: d.x + (d.ox || 0), z: d.z + (d.oz || 0), yaw: y, speed: 0 }); d.mud = m; d.y += 0.7; sound.v8?.thud(0.8); } });
  // donuts (donut.js counts and pays, ruts.js is what they leave)
  const ruts = buildRuts(scene, { phone, W }), donut = createDonut({ d, ui, words: cfg.donut, on: { score: (p, n) => combo.pay(p, n), turn(n) { sound.stamp(); if (n % 3 === 0) flames(0.6 + n * 0.08); cheer(Math.min(1, 0.3 + n * 0.14), n > 4); rumble(0.5, 140); run.on.donut(n, inCorn(d.x, d.z)); }, banked(n) { sound.fanfare(); cheer(Math.min(1, 0.45 + n * 0.12), true); }, lost() { sound.rubble(0.4); combo.crash(); } } });
  const climb = buildBigClimb(scene, { d, save: run.save, keep: run.keep, words: cfg.hill, heightAt: W.heightAt, on: { shout: (a, b) => ui.shout(a, b), top(first) { honkFor(1.5); sound.fanfare(); run.on.hill(first); rumble(1, 400); for (let i = 0; i < (phone ? 5 : 9); i++) fireworks.rocket(d.x + (Math.random() - 0.5) * 26, d.y + 12 + Math.random() * 10, d.z - 6 - Math.random() * 16, ['ball', 'ring', 'willow', 'cap'][i % 4], fireworks.COLORS[i % fireworks.COLORS.length], { x: 0, z: 1 }, { wait: 0.3 + i * 0.28, climb: 0.45, big: 1.6 }); }, down(x, y, z) { sound.cloth(); fx.burst(x, y + 0.3, z, 1, 3); } } });
  const showing = (say = true) => { show.toggle(); if (say) ui.shout('SHOW-OFF', `CAMERA ${T.show.on ? 'ON. PEACOCK.' : 'OFF. COWARD. SORRY.'}`); return T.show.on; };
  const lap = buildLap({ d, el: $('lap'), words: cfg.arena, on: { shout: (a, b) => ui.shout(a, b), board: (...a) => arena.board(...(combo.shows() || a)), lap() { sound.stamp(); cheer(0.7); run.on.lap(); }, best() { sound.stamp(); sound.allDone(); cheer(1); run.on.lap(); } } });
  // THE BOTTLENECK: laps, ghosts, drifting, the slalom and the stunt yard, for whichever of the three you are in (trial.js)
  trial = buildTrial(scene, { T, d, bodies: { kart: kart.group, truck: truck.group, tank: tank.group }, bottle, turbo, props, junk, phone, el: $('race'), words: cfg.race, on: { shout: (a, b) => ui.shout(a, b), run: (...a) => run.on.race(...a), good: (v) => cheer(v, v >= 1), beep: (k, go) => sound.beep(k, go), glitch: () => sound.blip(0.5), lap(m, best, beat) { sound.stamp(); if (m === 3 || best) sound.allDone(); if (m === 3) sound.fanfare(); cheer(m === 3 ? 1 : best || beat ? 0.7 : 0.35, m === 3); } } });
  const life = buildLife(scene, { T, d, sound, fx, phone, on: { deer: (v) => { run.on.deer(v); view.kick(5); rumble(1, 200); }, bear: (what) => { run.on.bear(what); if (what !== 'lost') { view.kick(what === 'seen' ? 3 : 8); rumble(1, 320); } }, squirrel: () => run.on.squirrel(), birds() {} } });
  // the neighborhood: the people driving home, a dog, some cats, and what goes over (hood.js has the streets)
  const seen = (x, z, far = 115) => { const e = view.cam.matrixWorld.elements, a = x - e[12], b = z - e[14], l = Math.hypot(a, b) || 1; return l < far && -(a * e[8] + b * e[10]) / l > 0.55; }, others = () => (rival?.live ? [d, rival.s] : [d]), hoodSound = buildHoodSound({ T, sound, cam: view.cam });
  const noise = { ...hoodSound, knock(x, z) { const l = Math.hypot(x - d.x, z - d.z); if (l < 45) sound.knock('wood', 0.7 * (1 - l / 45)); } };
  const honk = (c, secs) => { const at = { x: c.x, y: c.y + 0.8, z: c.z }; if (!carSound.horn(at, secs, c.n, c.S.big)) hoodSound.honk(at.x, at.y, at.z, secs, c.n, c.S.big); };
  const traffic = buildTraffic({ T, d, junk, phone, others, on: { seen, road: tarmac, small: () => (opener && (opener.on || run.blocked) ? [...pets.small(), ...opener.hold] : pets.small()), honk, wreck(c) { if (c.stage < 3) honk(c, 2); }, knock() {} } });
  const pets = buildPets(scene, { T, d, houses, junk, props, noise, fx, seen, phone, on: { dog(what) { run.on.dog(what); if (what === 'bite') { view.kick(3); rumble(0.5, 160); } }, cat: () => run.on.cat(), busy: () => life.bear.st !== 'away', stuck: (x, z) => traffic.cars.some((c) => c.drive && c.t.stuck > 1 && Math.hypot(c.x - x, c.z - z) < 11) } });
  const jets = buildJets(scene, { T, d, cam: view.cam, noise, on: { shake: (v) => { view.c.shake = Math.max(view.c.shake, v * 0.55 * T.cam.shake); }, over(n, k) { if (k === 1 && cfg.jets) ui.shout(...cfg.jets[(Math.random() * cfg.jets.length) | 0]); }, parked: () => junk.list.filter((c) => c.spot.fresh && !c.drive && !c.done && Math.hypot(c.x - d.x, c.z - d.z) < 60)[0] } }); traffic.restore();
  const hoodStep = (dt) => {
    const live = run.inRun || run.s.mode === 'free', open = area !== 'tunnel' && area !== 'stadium' && area !== 'grounds'; pets.update(dt, live); jets.update(dt, open, live && !tornado?.storm.on); if (world.ripple) world.ripple.offset.set(Math.sin(time * 0.35) * 0.06, time * 0.02);
    const by = traffic.cars.filter((c) => c.drive && Math.hypot(c.x - d.x, c.z - d.z) < 60).sort((a, b) => (a.x - d.x) ** 2 + (a.z - d.z) ** 2 - (b.x - d.x) ** 2 - (b.z - d.z) ** 2); for (let k = 0; k < 3; k++) hoodSound.engine(k, by[k] && live ? { x: by[k].x, y: by[k].y, z: by[k].z, v: by[k].t.v, bus: by[k].S.big } : null);
  };
  reveal = buildReveal(scene, { d, view, fx, sound, kart, ui, phone });
  // ---------------------------------------------------------------- the garage, and how I MUST MONSTER TRUCK! begins (garagelife.js, truckopen.js, beeper.js)
  // a truck in its bay: let down onto its springs once, and then it only stands there
  const none = new Proxy({}, { get: (o, k) => (k === 'rubble' ? null : () => false) }), floor = Object.create(ground, { collide: { value: (x, z, r, out) => out }, stunts: { value: null } });
  const parkIt = (v, b) => { const q = { guest: 1, big: 1, real: 1, flip: v === 'flip' ? 1 : 0, shaken: v === 'shaken' ? 1 : 0 }, D = createTruck(Object.create(T, { truck: { get: () => T[v] } }), floor, none, q, v === 'flip' ? FLIP : SHAKE), still = { steer: 0, gas: 0, brake: 1, hand: true, turbo: false, boost: 0, dead: true }, cold = { boost: 0, heat: 0, near: 0, pour: 0, sodas: 0, held: false };
    return { pose() { const R = v === 'flip' ? getFlip() : getShaken(); D.reset({ x: b.x, z: b.z, yaw: 0, speed: 0 }); q.mud = 0; for (let i = 0; i < 150; i++) D.step(1 / 120, { ...still }); for (let i = 0; i < 24; i++) R.update(q, 1 / 30, cold, false); if (R.inside) R.inside.visible = true; grime.scan(R.group, [world.mat], false); grime.set(0); scanFor = ''; } }; };
  garage = buildGarageLife(scene, { d, o: world.garage, mat: world.mat, houses, view, fx, sound, phone, heightAt: ground.heightAt, park: parkIt, air: (x, z, o) => tornado?.air(x, z, o), both: () => (rival?.live ? [d, rival.s] : [d]), rigs: { flip: { group: flipRig.group, point: (n, v) => getFlip().point(n, v) }, shaken: { group: shakeRig.group, point: (n, v) => getShaken().point(n, v) } }, on: { vehicle: () => vehicle, storm: () => (tornado?.storm.alive ? tornado.S : null), closing() { if (motor.state === 'on') cut(); },
    swap(v, p) { wanted = v; for (const k in dirt) dirt[k] = 0; ride(v, true); reset(p); d.mud = 0; turbo.s.heat = 0; turbo.s.sodas = Math.max(turbo.s.sodas, Math.round(T.turbo.sodas)); motor.state = 'off'; motor.begun = true; crank(); run.save.truck = v; run.keep(); ui.shout(...any(beeps.garage?.swapped, ['FRESH TRUCK', '']), 3); } } });
  garage.look(game.id);
  // nobody in the picture: whatever you drive waits indoors while there is a screen up
  const backstage = () => { reset({ x: GARAGE.DX, z: 9, yaw: 0, speed: 0 }); for (const g of [kart.group, truck.group, flipRig.group, shakeRig.group, tank.group]) g.visible = false; flag.show(false); };
  // the door behind the two titles is the one that belongs to the title you are on: whole and wrapped, or a tarp
  const peek = (id) => { const open = id === 'truck' && truckOpened(); if (garage.s.look !== id || garage.s.open !== open) { garage.s.open = open; garage.look(id); } if (id === 'truck' && open) for (const v of ['flip', 'shaken']) garage.home(v); reveal.choose(!open); };
  buildBadge();          // (the name, the icon and the home screen of the page: each game has its own)
  let sodaRide = 'kart';          // (what you were in, in PLEASE DRINK AGAIN: a truck from the other game does not follow you there)
  const enterGame = (id) => { sound.start(); hooks.plug(); play(id); garage.s.open = null; garage.look(id); if (id === 'soda') wanted = sodaRide; run.title(); }, leaveGame = () => { if (!game.truck) sodaRide = wanted; menu.shut(); if (run.inRun) run.stopNow(); if (motor.state === 'on') cut(); gigs.leave(); beeper.clear(); garage.bow.none(); game.chosen = false; run.title(); };
  opener = buildOpener(scene, { d, view, fx, sound, reveal, life: garage, phone, on: { rumble, slow: (secs) => { bump.left = secs; }, yours: () => ui.clear(), done: () => { ui.clear(); begun(true); },
    load(who) { wanted = who; for (const k in dirt) dirt[k] = 0; if (vehicle !== who) ride(who, true); else ride(who, true); stand(); d.mud = 0; reset({ ...GARAGE.FRONT, z: GARAGE.z1 - 3.5, yaw: 0, speed: 0 }); settle(); motor.state = 'off'; motor.begun = false; garage.home(who === 'flip' ? 'shaken' : 'flip'); ui.dark(); },
    go(who, p) { ui.dark(); run.s.mode = 'free'; run.s.map = 'yard'; reset(p); motor.state = 'on'; motor.begun = true; document.body.classList.add('going'); } } });
  const startTrucks = () => { sound.sfx.load?.('truck'); if (!run.save.opened) { run.s.mode = 'title'; hooks.stage(); backstage(); opener.keys(); ui.keys(['CAP CRUSHER: SHAKEN', 'FLIP TOP']); setTimeout(() => getFlip(), 80); setTimeout(() => getShaken(), 450); return; } wanted = TRUCKS.includes(run.save.truck) ? run.save.truck : 'flip'; run.free(); for (const v of ['flip', 'shaken']) if (v !== wanted) garage.home(v); begun(false); };
  // you are out, and it is yours. The first morning's pages, then work: the same first job until it has been done once
  const begun = (now) => { const S = run.save; S.opened = 1; S.truck = vehicle; run.keep(); beeper.s.door = now; beeper.s.next = 70; const work = () => { if (game.truck && run.s.mode === 'free' && !S.worked && !gigs.s.job) gigs.first('combo'); }; if (!S.setup) setTimeout(() => { if (game.truck && run.s.mode === 'free') beeper.setup(() => { S.setup = 1; run.keep(); work(); }); }, now ? 900 : 1600); else if (!S.worked) setTimeout(work, 2600); };
  // the giant balls and the steel barrels (rollers.js)
  const close = (o, far = 60) => Math.max(0, 1 - Math.hypot(o.p.x - d.x, o.p.z - d.z) / far), rollers = buildRollers(scene, { T, W, junk, props, timber, ART: cfg.ball.words, spots: ROLL, on: { as, me: d, flatten: (s, vx, vz) => events.flatten(s, vx, vz),
    ram(o, v, x, y, z) { if (o.ball) { sound.v8?.boom(0.25 + v / 14); sound.v8?.thud(1); if (v > 5) sound.cheer(0.1); } else { sound.knock('machine', v / 9); sound.v8?.crush(v / 26); } shake(2.3 + v * 0.35); rum(Math.min(1, v / 10), 150); if (v > 6) cheer(0.4 + v * 0.03); tell().rolled?.(o.ball, v); if (!o.ball && v > 3) fx.scrap(x, y, z, me.vx * 0.5, me.vz * 0.5, 4); },
    land(o, v, x, y, z, car) { const n = close(o); if (n <= 0) return; if (o.ball) { sound.v8?.boom(v / 15 * n); if (v > 4) { clods.ring(x, y, z, clods.kindOf({ surf: W.surfAt(x, z) }), Math.min(9, v), o.v.x, o.v.z); if (n > 0.6) shake(2.1 + v * 0.12 * n); } } else sound.knock('machine', v / 10 * n); if (car) { sound.v8?.crush(v / 14 * n); fx.scrap(x, y, z, o.v.x, o.v.z, 8); } },
    wall(o, v, x, y, z, kind) { const n = close(o); if (n <= 0) return; if (o.ball) sound.v8?.boom(v / 16 * n); else sound.knock('machine', v / 8 * n); if (v > 4) fx.burst(x, y, z, kind === 'bush' ? 0 : 3, v * 0.4); },
    car(o, v, x, y, z) { const n = close(o); if (n > 0) { sound.v8?.crush((0.2 + v / 16) * n); fx.scrap(x, y, z, o.v.x * 0.5, o.v.z * 0.5, 5 + Math.round(v)); } },
    roll(o, dt) { if (o.air < 0.05 && o.speed > 3 && Math.random() < dt * o.speed * 1.6) fx.burst(o.p.x, o.p.y - (o.ball ? BALL : 0.95), o.p.z, W.surfAt(o.p.x, o.p.z), 0.7); } } });
  // the tank's turret, its cannon and the machine gun (tankgun.js)
  const farOff = (x, z) => Math.hypot(x - d.x, z - d.z), scare = () => { life.startle(); pets.startle(); power?.startle(); cows?.startle(); farm?.startle(); }, bigShake = (v) => view.boom(v * T.tank.camShake * T.cam.shake);
  gun = createGun({ T, d, W, tank, fx: tankFx, view, houses, junk, timber, props, rollers, boards, rival: () => rival, smash: () => smash, flatten: (c, vx, vz) => events.flatten(c, vx, vz), recoil: tankDrive.recoil, on: {
    shot() { sound.v8?.cannon?.(); bigShake(1); rumble(1, 420); scare(); cheer(0.7); }, bow() { sound.v8?.ribbon?.(); const l = cfg.tank?.bow; if (l) setTimeout(() => ui.shout(...l[(Math.random() * l.length) | 0]), 900); },
    probe: (x, y, z) => water.probe(x, y, z) || mills.probe(x, y, z),
    splash(x, y, z) { fx.splash(x, y + 0.2, z, 0, 0, 15); fx.splash(x, y + 0.2, z, 0, 0, 9); sound.splash(14); }, boom(x, y, z, h) { dam.blast(x, z, 3.2); if (h.c?.g?.kind === 'pole') power.snap(h.c.g.o, x - d.x, z - d.z, 18); power.blast(x, z, 5.5, 0, 0); breaks.blast(x, z, 3.6); brush.blast(x, z, 2.4); { const g = h.c?.g; if (g?.kind === 'town') water.shell(g); else water.near(x, y, z); if (g?.kind === 'bigbarn') barn.shell(); else barn.near(x, z); if (['mill', 'blade', 'hub'].includes(g?.kind)) mills.shell(g, x, z); else mills.near(x, y, z); } corn.lay(x, z, 3.4, x - d.x, z - d.z); farm.scatter(x, z, 26, 1); if (!smash && x > 180) grounds.tear(x, z, 3.5, 0, 0); const l = farOff(x, z); sound.v8?.blast?.(l, h.kind === 'tree' ? 'wood' : h.what, { x, y: y + 0.5, z }); if (l < 70) { bigShake(0.75 * (1 - l / 70)); rumble(1 - l / 80, 260); } scare(); fx.burst(x, y + 0.2, z, W.surfAt(x, z), 8); },
    bounce(x, y, z) { smash?.audio.ping(x, y, z); fx.scrap(x, y, z, 0, 0, 5); }, rattle() { sound.v8?.mg?.(); view.c.shake = Math.max(view.c.shake, 0.5 * T.tank.camShake); rumble(0.25, 60); }, mg(on) { if (!on) sound.v8?.mgOver?.(); else scare(); }, chip(x, y, z, what) { sound.v8?.chip?.(what, farOff(x, z)); }, reload(n) { sound.v8?.reload?.(n); if (n === 3) rumble(0.4, 70); },
  } });
  mouthAt.set(0, 99, 0); { const p = new THREE.Vector3(), n = new THREE.Vector3(); view.c.gun = (eye, at) => { tank.muzzle(p, n); tank.trunnion(eye).addScaledVector(n, 1.35); eye.y += 0.46; at.copy(n).multiplyScalar(4); }; }
  // the sprinkler, and the water arches in the tunnels (wash.js)
  const wash = buildWash(scene, { T, phone, heightAt: (x, z) => W.heightAt(x, z), clods, words: cfg.wash, on: { clean() { ui.shout(...cfg.wash.clean[(Math.random() * cfg.wash.clean.length) | 0]); sound.stamp(); } } });
  // a rear-view mirror that drops in while there is something behind you worth seeing (drawn small, every other frame)
  const mir = { el: $('mirror'), sky: new THREE.Color(), cam: new THREE.PerspectiveCamera(27, 2.7, 0.3, 70), rt: new THREE.WebGLRenderTarget(phone ? 288 : 432, phone ? 108 : 162, { type: THREE.HalfFloatType }), scene: new THREE.Scene(), flat: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), on: 0, n: 0, turn: 0 };
  { const g = new THREE.PlaneGeometry(2, 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); mir.scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: mir.rt.texture, depthTest: false }))); }
  // the mirror's picture needs its own build of every shader: ask for them ahead of time, or the first time it drops in the game stops for a third of a second
  const mirrorReady = () => { renderer.setRenderTarget(mir.rt); const p = renderer.compileAsync(scene, mir.cam); renderer.setRenderTarget(null); return p; };
  function draw() { picture(); film?.shot(); tornado.film(); }
  function picture() {
    const him = rival.tails, back = (life.behind || him || (pets.dog.st === 'chase' && pets.dog.t > 0.8)) && !view.c.fixed && !view.c.show && view.c.look < 0.2; if (back !== mir.show) { mir.show = back; mir.el.classList.toggle('on', back); document.body.classList.toggle('mirrored', back); } renderer.render(scene, view.cam); mir.on = back ? mir.on + 1 : 0; if (mir.on < 3) return;
    const auto = renderer.shadowMap.autoUpdate; if (mir.n++ % 2 === 0 || mir.on === 3) { const c = mir.cam, s = Math.sin(d.yaw), k = Math.cos(d.yaw); const b0 = d.tank ? 5.3 : d.big ? 2.9 : 0.95, h0 = d.tank ? 3.3 : d.big ? 2.8 : 1.25; c.position.set(d.x - s * b0, d.y + h0, d.z - k * b0); const g = him ? Math.max(-0.4, Math.min(0.4, Math.atan2(Math.sin(Math.atan2(d.x - rival.s.x, d.z - rival.s.z) - d.yaw), Math.cos(Math.atan2(d.x - rival.s.x, d.z - rival.s.z) - d.yaw)))) : 0; mir.turn += (g - mir.turn) * 0.2; const s1 = Math.sin(d.yaw + mir.turn), k1 = Math.cos(d.yaw + mir.turn); { const far = him ? Math.max(3, rival.dist - b0) : 9, f = him ? Math.max(27, Math.min(48, Math.atan(2.7 / far) * 114.6)) : 27; c.lookAt(d.x - s1 * (far + b0), him ? rival.s.y + 2.15 : d.y + 0.75, d.z - k1 * (far + b0)); if (Math.abs(c.fov - f) > 0.3) { c.fov += (f - c.fov) * 0.3; c.updateProjectionMatrix(); } } renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(mir.rt); renderer.setClearColor(mir.sky.copy(scene.fog.color), 1); renderer.render(scene, c); renderer.setRenderTarget(null); }
    const r = mir.el.getBoundingClientRect(), q = 5; renderer.autoClear = false; renderer.setScissorTest(true); renderer.setViewport(r.left + q, innerHeight - r.bottom + q, r.width - q * 2, r.height - q * 2); renderer.setScissor(r.left + q, innerHeight - r.bottom + q, r.width - q * 2, r.height - q * 2); renderer.render(mir.scene, mir.flat); renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.autoClear = true; renderer.shadowMap.autoUpdate = auto;
  }
  // the rival (rival.js)
  rival = await buildRival(scene, { T, W, d, phone, renderer, ground, events, junk, houses, props, caps, fx, sound, view, run, ui, trample, paws, as, free: () => !run.blocked && !reveal?.s.on, crowded: () => clods.alive / clods.N, coming: () => { sound.sfx.load('truck'); mirrorReady(); }, downed: () => cheer(1, true) });
  const arrow = homeArrow(scene, view.cam);
  // the tornado: storm.js, stormview.js, stormsound.js and probe.js, put together in tornado.js
  tornado = buildTornado(scene, { zap: (s) => power?.clap(s.x, s.z, s.R + 45), T, d, cfg, phone, renderer, fx, view, sound, run: () => run, ui, houses, junk, props, timber, boards, dam, rollers, smash: () => smash, land: grounds, flatten: (s, vx, vz) => events.flatten(s, vx, vz), as, life, pets, beavers, caps, rig, world, light: { sky2, sun }, sky, flag, rumble, kick: (p) => view.kick(p), put(p) { const m = d.mud; drv().reset(p); d.mud = m; } });
  // the power lines (powerlines.js) with their birds, and the cows (cows.js)
  const wireSound = buildWireSound({ T, sound, cam: view.cam });
  power = buildPower(scene, { T, d, phone, fx, view, sound, houses, mat: world.mat, on: {
    flash: (a, k) => tornado.look.flash(a, k, false, true), arc: (what, p, l) => wireSound.arc(what, p, l), hum: (k) => wireSound.hum(k), flutter: (p) => wireSound.flutter(p), calm: () => life.fly.calm, air: (x, z, o) => tornado.air(x, z, o),
    broke(o, far) { if (far < 60) { cows?.startle(); pets.startle(); } }, rammed(o, v) { shake(3 + v * 0.18); rum(0.8, 180); if (me === d) { kick(4 + v * 0.1); tell().struck({ kind: 'pole', i: o.i }, Math.max(2, v)); } cheer(0.5); },
    zap(p) { wireSound.zap(); const z = $('zapped'); z.className = ''; void z.offsetWidth; z.className = 'on'; view.kick(9); view.c.shake = Math.max(view.c.shake || 0, 1.6); rumble(1, 420); if (!d.big && motor.state === 'on') { motor.state = 'stalled'; motor.t = T.power.stall; sound.cut(); } ui.shout(...any(cfg.storm?.zapped, ['ZAPPED', 'THAT ONE WAS STILL ON'])); run.on.did('zap', { pts: 250, name: 'ZAPPED' }); },
  } });
  cows = buildCows(scene, { T, d, phone, fx, sound, view, on: { bump(o, v, by) { sound.bonk(clamp01(0.35 + v / 14)); if (by === d) { view.kick(2.4 + v * 0.3); rumble(0.5, 120); } }, lift(o) { if (Math.hypot(o.x - d.x, o.z - d.z) < 190) { run.on.did('cow:fly'); if (time > (cows?.told || 0)) { cows.told = time + 40; ui.shout(...any(cfg.storm?.cow, ['A COW', 'GOING UP'])); } } }, land(o, l) { if (l < 40) sound.land(5, 0); } } });
  film = buildStormCam(scene, { T, d, phone, view, canvas, storm: tornado.storm, look: tornado.look, power, cows, houses, words: cfg.storm?.film, sound, noise: wireSound, run: () => run, ui, mode: () => ({ live: (run.inRun || run.s.mode === 'free') && !finding.s.live && !run.blocked }), world: { junk, probe: tornado.probe, sky, water: () => water, bottle: () => (smash ? Object.assign(smash.TW, { flood: smash.flood }) : null), farm: () => farm }, done: () => paintIt(true) });
  // the STORM CHASER paint, for a photo list with nothing missing
  const paintIt = (on) => { setPref('paint', on); truck.wear(on && film.photos.full); shaken?.wear(on && film.photos.full); }; if (prefs.paint) setTimeout(() => paintIt(true), 1500);
  Object.assign(tornado.panel, { birds: () => { if (!tornado.storm.alive) tornado.panel.here(90); life.fly.beside(); }, kaboom: () => power.kaboom(), herd: () => { if (!tornado.storm.alive) tornado.panel.here(60); cows.send(tornado.S); }, book: () => film.open(), forget: () => film.forget(), rainbow: () => sky.rainbow(), clean: { now: () => tornado.clean.now(), set: (v) => tornado.clean.set(v) }, photos: { ids: Object.fromEntries(film.photos.SHOTS.map((q) => [q.name, q.id])), fill: (id) => film.fill(id), clear: (id) => { if (id) film.photos.set(id); else film.photos.clear(); if (!film.photos.full) { truck.wear(false); shaken?.wear(false); } }, open: () => { film.page('list'); film.open(); } } });
  // the town's water tower, the wind turbines, the corn, and who lives by the barn (watertower.js, turbines.js, corn.js, farm.js)
  function makeCountry() {
    const F = cfg.country || {}, at = (x, z, up = 1) => ({ x, y: W.lieOf(x, z) + up, z }), H = () => T.sound.hits, clang = (p, v, rate, delay = 0) => sound.sfx.play(['metal_01', 'metal_02', 'metal_03'], { volume: v * H(), rate, position: p, delay, big: true, cooldown: 0, key: 'steel', reach: 320 }), told = {}, say = (k, big, small, every = 30) => { if ((told[k] || -99) > time - every) return; told[k] = time; ui.shout(...any(F[k], [big, small])); };
    const groan = (p) => { for (let i = 0; i < 3; i++) sound.sfx.play(['fence_smash_heavy', 'garage_door_open', 'gate_01'][i], { volume: [1.5, 1.1, 1.4][i] * H(), rate: [0.34, 0.5, 0.32][i], position: p, delay: i * 0.3, big: true, keep: true, cooldown: 0, secs: 2.4, reach: 320 }); clang(p, 1.5, 0.4, 0.8); }, near = (x, z, k = 200) => Math.max(0, 1 - farOff(x, z) / k);
    // a big steel thing comes down along here
    const under = (r0) => (x, z, r, nx, nz) => { const y = W.lieOf(x, z) + 1; breaks.blast(x, z, r); brush.blast(x, z, r); power.blast(x, z, r + 0.6, nx, nz); props.blast(x, y, z, r + 1.2, 9, d); boards.blast(x, z, r + 0.5, nx, nz); timber.blast(x, z, r, nx, nz, y); junk.blast(x, y, z, r, nx, nz, null, d); if (r > r0) houses.blast(x, y + 1, z, r, nx, nz, 1.3, d); for (const c of W.softs) if (!c.flat && c.kind !== 'pool' && Math.hypot(c.x - x, c.z - z) < r + 1) events.flatten(c, nx * 6, nz * 6); };
    water = buildTower(scene, { phone, mat: world.mat, fx, d, houses, on: {
      leg(o, bent, by) { const p = at(o.x, o.z, 2); clang(p, 1.4, 0.7); clang(p, 1.1, 0.45, 0.12); bigShake(0.6 * near(o.x, o.z, 90)); if (by === d) { run.on.did('tower:leg', { pts: 250, name: bent ? 'LEG DAY' : 'NO LEG TO STAND ON' }); if (!bent) say('leg', 'IT LEANS NOW', 'ONE MORE ON THAT SIDE', 12); } },
      ping(tank) { clang(at(80, -37, tank ? 21 : 1), 1.3, tank ? 0.42 : 0.7); }, going(by) { groan(at(80, -37, 8)); scare(); say('tipping', 'TIMBER', 'IT IS STEEL. STILL. MOVE.', 5); },
      under(x, z, r, nx, nz) { const go = () => under(4)(x, z, r, nx, nz); as(water.st.by ? d : tornado.storm.gale || d, go); },
      down(by, x, y, z) { const p = at(x, z, 2), k = near(x, z, 260); for (let i = 0; i < 3; i++) sound.sfx.play(['splash_big_01', 'splash_big_02'], { volume: 2.1 * H(), rate: 0.42 + i * 0.13, position: p, delay: i * 0.14, big: true, keep: true, cooldown: 0, key: 'flood' + i, reach: 320 }); clang(p, 1.8, 0.34); clang(p, 1.4, 0.5, 0.1); sound.collapse?.(k, k); voice.burst(p, 1); bigShake(1.7 * k); rumble(k, 900); cheer(1, true); if (by || !tornado.storm.alive) { run.on.did('tower', { pts: 5000, name: 'WATER TOWER' }); } say('tower', 'WATER TOWER', 'THE WHOLE TOWN WAS IN THERE', 3); },
      hit(x, y, z, vx, vz) { const v = Math.hypot(vx, vz); breaks.blast(x, z, 1.5); county.blow(x, z, 2, 20); brush.blast(x, z, 1.2); for (const o of props.list) if (!o.gone && !o.flat && Math.abs(o.p.x - x) < 2.4 && Math.abs(o.p.z - z) < 2.4) { if (o.K.hold && !o.awake || !o.awake) props.blast(x, y, z, 2.6, v * 0.8, d); o.v.x += vx * 0.45; o.v.z += vz * 0.45; } for (const c of junk.list) if (!c.carry && Math.abs(c.x - x) < 3.4 && Math.abs(c.z - z) < 3.4) { const k = c.S.big ? 0.12 : 0.3; c.awake = true; c.by = d; if (Math.hypot(c.vx, c.vz) < 7) { c.vx += vx * k; c.vz += vz * k; c.w += (Math.random() - 0.5) * 0.8; } } for (const c of W.softs) if (!c.flat && c.kind !== 'pool' && c.kind !== 'bush' && Math.hypot(c.x - x, c.z - z) < 2) events.flatten(c, vx, vz); },
      roar: (v, x, y, z) => gush(v, x, y, z),
    } });
    W.spill.surf = water.flood.surf.bind(water.flood);
    // the rush of it, for as long as it runs: the beavers' dam going, again and again underneath
    let again = 0; function gush(v, x, y, z) { if (v > 0.25 && time > again) { again = time + 1.15; voice.burst({ x, y, z }, 0.55 + 0.4 * v); sound.sfx.play(['splash_big_01', 'splash_big_02'], { volume: 1.1 * v * H(), rate: 0.6, position: { x, y, z }, big: true, cooldown: 0, key: 'gush', reach: 260 }); } }
    mills = buildTurbines(scene, { phone, mat: world.mat, fx, d, on: {
      hit(o, n) { clang(at(o.x, o.z, 2), 1.3, 0.62 - n * 0.04); bigShake(0.4 * near(o.x, o.z, 90)); if (n === 2) say('mill', 'IT FELT THAT', 'TWO MORE', 20); }, blade(o, by) { clang(at(o.x, o.z, 30), 1.4, 0.8); if (by === d) run.on.did('mill:blade', { pts: 750, name: 'BLADE RUNNER' }); }, landed(x, y, z) { const k = near(x, z, 220); clang(at(x, z), 1.2, 0.55); sound.rubble(0.6 * k); bigShake(0.5 * k); },
      going(o) { groan(at(o.x, o.z, 8)); scare(); }, under: under(9), down(o, by, x, z) { const k = near(x, z, 260); clang(at(x, z), 1.8, 0.36); clang(at(x, z), 1.5, 0.52, 0.15); sound.collapse?.(k, k); bigShake(1.3 * k); cheer(0.8); if (by === d) { run.on.did('mill', { pts: 3000, name: 'WIND TURBINE' }); say('milled', 'WIND TURBINE', 'IT WAS SAVING THE PLANET. SORRY.', 6); } },
    } });
    corn = buildCorn(scene, { T, phone, d, fx, sound, view, on: { rustle(v, o) { if (!sound.sfx.has('corn_drive_loop')) sound.rustle(0.35 + v * 0.8); if (o === d) view.kick(v * 0.7); else sound.stalks.crunch({ x: o.x, y: o.y + 1, z: o.z }, v); }, through: (dt, standing, left, o) => { tornado.clean.corn(dt, standing, o.speed); sound.stalks.update(dt, { standing, left, speed: o.speed, big: o.big, tank: o.tank }); }, torn: (x, z, k) => sound.stalks.crunch({ x, y: W.heightAt(x, z) + 2, z }, Math.min(1.6, 0.8 + k * 0.2), 0.68), circle(r) { run.on.did('circle', { pts: 1200, name: 'CROP CIRCLE' }); say('circle', 'CROP CIRCLE', `${Math.round(r * 2)} METRES. THEY WILL SEND A MAN.`, 4); sound.stamp(); } } });
    farm = buildFarm(scene, { T, d, phone, fx, sound, view, mat: world.mat, breaks, cows, on: {
      hen(o, v) { if (v === d) run.on.did('hen', { pts: 50, name: 'POULTRY IN MOTION' }); }, turned() {}, angry() { if (farOff(farm.bull.x, farm.bull.z) < 60) { say('bull', 'THE BULL', 'DRIVE. OR DO NOT. I HAVE A CHAIR.', 25); rumble(0.4, 200); } }, outrun() { run.on.did('bull', { pts: 1500, name: 'OUTRAN THE BULL' }); say('outrun', 'OUTRAN THE BULL', 'IT LET YOU. SORRY.', 5); sound.stamp(); },
      butted(v, what) { const p = at(v.x, v.z); if (v !== d) return; if (what === 'tank') { sound.sfx.play('metal_02', { volume: 0.9 * H(), rate: 0.6, position: p, big: true }); view.kick(1.6); say('butt', 'BONK', 'IT IS RETHINKING THINGS', 20); return; } sound.bonk(1); sound.v8?.thud?.(1); view.kick(what === 'kart' ? 9 : 6); rumble(1, 320); shake(what === 'kart' ? 6 : 4); run.on.bull(what); if (what === 'kart') { fx.burst(d.x, d.y, d.z, 1, 8); say('tossed', 'BULLIED', 'THAT IS THE WORD. SORRY.', 5); } },
      bounced(o, v, by) { sound.bonk(clamp01(0.4 + v / 12)); if (by === d) { view.kick(2.6 + v * 0.35); rumble(0.6, 140); } }, thud(o) { if (farOff(o.x, o.z) < 80) sound.bonk(0.8); }, up(o) { if (o.bull && farOff(o.x, o.z) < 190) say('bullup', 'THE BULL IS FLYING', 'IT HAS NOTES'); }, landed(o) { if (o.bull) sound.land(6, 0); fx.burst(o.x, o.y + 0.1, o.z, 0, o.bull ? 5 : 1); },
    } });
    barn = buildFarmBarn(scene, { at: BARN, c: BARN.c, mat: world.mat, W, phone, d, on: {
      going(by, x, y, z, nx, nz) { const k = near(x, z, 140); sound.fence(k); sound.crack(k, false); groan(at(x, z, 5)); if (by) { bigShake(0.5 * k); rumble(k, 300); } scare(); farm.scatter(x, z, 40, 1); for (let i = 0; i < (phone ? 4 : 10); i++) fx.plaster(x + (Math.random() - 0.5) * 12, z + (Math.random() - 0.5) * 18, nx * 6 + (Math.random() - 0.5) * 5, nz * 6 + (Math.random() - 0.5) * 5, 6, false); if (by === d) run.on.did('farmbarn', { pts: 1200, name: 'BARN DANCE' }); },
      down(x, y, z, w, l) { const k = near(x, z, 160); sound.collapse?.(k, k); bigShake(0.9 * k); for (let i = 0; i < (phone ? 8 : 20); i++) fx.plaster(x + (Math.random() - 0.5) * w, z + (Math.random() - 0.5) * l, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, 8, false); },
    } });
    life.fly.link({ S: tornado.S, air: tornado.air, trees: timber.trees, houses: houses.list, barn: { x: BARN.x, z: BARN.z, w: BARN.w, d: BARN.d, h: BARN.h, y: W.lieOf(BARN.x, BARN.z), get gone() { return !barn.barn.up; } } });
    // for the panel
    const go = (x, z, tx, tz) => goTo({ x, z, yaw: Math.atan2(tx - x, tz - z), speed: 0 }); Object.assign(farm, {
      visit: (k) => ({ bridge: () => go(203, 110, 194, 85), tower: () => go(108, -46, 80, -37), mills: () => go(-164, -396, -172, -440), lake: () => go(213, 122, 229, 147), corn: () => go(-206, 132, -260, 138), coop: () => go(-256, 104, -268, 90), cows: () => go(-220, 78, -243, 62) }[k]?.()),
      circle() { const x = d.x + Math.sin(d.yaw) * 16, z = d.z + Math.cos(d.yaw) * 16; if (inCorn(x, z, -9)) corn.circle(x, z); else corn.circle(-292, 139); }, topple: (k) => water.topple(k, d), mill() { const o = mills.nearest(); mills.topple(o, o.x - d.x, o.z - d.z, d); }, blade() { const o = mills.nearest(), k = [0, 1, 2].find((i) => o.mask & (1 << i)); if (k !== undefined) mills.loose(o, k, 1.6); },
    });
  }
  // who goes through the fences (breakables.js), and REBUILD (rebuild.js)
  let creaked = 0; Object.assign(wreckers, {
    kart: (s) => s.shell || s.big, said(s) { if (s === d || s.shell) setTimeout(() => ui.shout(...(cfg.race?.anyway || ['WE SAID PREFERRED', 'IT WAS ON THE SIGN'])), 350); },
    bent(v) { sound.knock('chain', clamp01(0.4 + v / 6)); shake(2.2 + v * 0.3); },
    broke(g, s, v, how) {
      const l = farOff(g.x, g.z), mine = s === d || (s?.shell && !s.gale), near = clamp01(1.15 - l / 110), big = g.t === 'boom' || g.t === 'pg', go = () => { if (near > 0.05 && (big || time > creaked)) { creaked = time + 0.11; const q = near * clamp01(0.45 + v / 22); if (g.t === 'chain') sound.knock('chain', 1 + q); else if (g.t === 'tyres') { sound.bump(5 * q + 1); sound.knock('wood', q * 0.5); } else if (g.t === 'pit') sound.knock('can', q); else if (big) { sound.knock('gate', q); sound.knock('chain', 1 + q); sound.fence(q); sound.v8?.crush?.(0.5 * q); } else sound.fence(q); } }; if (s && !s.shell && !s.gale) as(s, go); else go();
      if (how === 'ram' && s === d) { view.kick(big ? 6 : 2.6 + v * 0.05); rumble(big ? 1 : 0.5, big ? 260 : 110); shake(big ? 5 : 2.4 + v * 0.06); if (big) cheer(0.7); }
      if (mine) run.on.struck({ kind: { chain: 'chain', tyres: 'tyre', boards: 'board', front: 'board', pit: 'block' }[g.t] || 'gates', i: g.t === 'pg' ? 'pg' : g.i }, Math.max(2, v)); if (l < 60) { cows?.startle(); }
    },
    land(o, v) { const l = farOff(o.x, o.z); if (l < 90) { sound.knock('gate', clamp01(v / 9) * (1 - l / 90)); if (l < 30) sound.knock('sign', clamp01(v / 10)); fx.burst(o.x, W.heightAt(o.x, o.z) + 0.2, o.z, W.surfAt(o.x, o.z), 4); } },
  });
  // you were parked in somebody's living room: out onto the nearest bit of lawn there is room on, facing the house
  const aside = () => { const o = houses.list.find((h) => d.x > h.x0 - 2 && d.x < h.x1 + 2 && d.z > h.z0 - 2 && d.z < h.z1 + 2); if (!o) return reset(); const m = d.tank ? 9 : d.big ? 7 : 4, r = d.tank ? 4.6 : d.big ? 3 : 1.2, l = []; for (let x = o.x0 - m; x <= o.x1 + m; x += 2) l.push([x, o.z0 - m], [x, o.z1 + m]); for (let z = o.z0 - m; z <= o.z1 + m; z += 2) l.push([o.x0 - m, z], [o.x1 + m, z]); l.sort((a, b) => Math.hypot(a[0] - d.x, a[1] - d.z) - Math.hypot(b[0] - d.x, b[1] - d.z)); const p = l.find(([x, z]) => W.atHome(x, z) && !W.collide(x, z, r, []).length); if (p) reset({ x: p[0], z: p[1], yaw: Math.atan2((o.x0 + o.x1) / 2 - p[0], (o.z0 + o.z1) / 2 - p[1]), speed: 0 }); else reset(); };
  stream = buildCreek(scene, { phone, mat: world.mat, leafMat: world.leafMat, fx, d, breaks, dam });
  brush = buildBrush(scene, { phone, mat: world.leafMat, hedges: [...world.hedges, { x0: W.COUNTY.EAST, x1: W.COUNTY.EAST + 3, z0: -296, z1: -W.GROUNDS.REACH.z - 4, h: 4.2, solid: true }], hay: W.COUNTY.hay, fx, sound, on: { as, me: () => d, flat: (o) => tell().flattened('bush', o) } });
  makeCountry();
  // the SOGGY BUN on the corner (bun.js). What it does to your pay is gigs.js's business
  const bunOn = {}, gust = { x: 0, z: 0, up: 0 }, bun = buildBun(scene, { T, W, phone, mat: world.mat, d, fx, breaks, houses, rig, on: Object.assign(bunOn, { wind: () => { const o = tornado.air(-177, 49, gust); return Math.min(1.5, Math.hypot(o.x, o.z) / 18); } }) });
  // the delivery jobs: the rules (gigs.js), what is on the screen (gigview.js), the far end of them (toss.js), the dashboard (cab.js)
  const tossOn = {}, gigSound = buildGigSound({ T, sound, cam: view.cam }), toss = buildToss(scene, { T, W, phone, mat: world.mat, d, fx, houses, props, pets, rig, on: tossOn, cam: view.cam }), gigView = buildGigView({ words: gigWords, phone, sound: gigSound, onOpen: () => menu.shut() });
  const seated = () => !!d.big && !d.tank && view.c.mode === 'C' && !view.c.show && !view.c.fixed && !run.blocked, cab = buildCab(scene, { d, mat: world.mat, rigs: { truck: () => truck, shaken: () => shaken, flip: () => flip }, vehicle: () => vehicle, seat: seated, fx, canvas: gigView.canvas, phone });
  const jobBack = {}, jobs = buildJobs({ scene, T, W, words: gigWords, d, run, ui, fx, snd: gigSound, sound, mat: world.mat, phone, breaks, props, houses, pets, junk, stream: () => stream, water: () => water, farm: () => farm, cows: () => cows, tricks, view: gigView, eye: view, rig, vehicle: () => vehicle, motor, crank: () => crank(), put: (p) => { const t = view.c.yaw; void t; reset(p); }, back: jobBack, probe: () => tornado.probe, helping: () => prefs.backing });
  const gigs = buildGigs({ jobs, T, words: gigWords, d, run, ui, bun, bunOn, toss, rig, snd: gigSound, fx, fries: buildFries(scene, phone ? 40 : 90, W.heightAt), storm: tornado.storm, vehicle: () => vehicle, view: gigView, cab, phone, cheer: (v) => { if (area === 'stadium' || area === 'arena') { cheer(v, true); sound.cheer?.(Math.min(1, v * 0.5)); } },
    quiet: () => run.blocked || view.c.show || film.on || map.open || finding.s.live || tornado.clean.live || trial.s.on || lap.s.on || combo.s.mult > 0 || !!d.bal?.k }); Object.assign(tossOn, gigs.tossOn); Object.assign(jobBack, { finish: gigs.finish, dare: gigs.dare }); gigs.listen(run.on);
  tornado.probe.s.busy = () => jobs.towing();
  tornado.crane = { label: () => jobs.label(), up: () => !!jobs.crane() };
  const gigPanel = { kinds: () => gigWords.kinds.map((k) => [k.id, k.title, ['cake', 'shed', 'garage', 'pool', 'duplex', 'launch', 'fetch'].includes(k.id)]), async go(what, v) {
    if (run.s.mode !== 'free') return; const ready = () => { if (!TRUCKS.includes(vehicle)) swap('shaken'); }; if (what === 'job') { ready(); if (v.kind && gigs.s.job?.k.id !== v.kind) gigs.test.start(v.kind); { const p = jobs.J.o?.phase === 'go' && jobs.J.mod.pick(jobs.J.o); if (p) reset({ x: p.x, z: p.z, yaw: p.yaw ?? 0, speed: 0 }); jobs.test(v.key || v.do ? 'key' : 'fit'); if (v.do) jobs.test('do', v.do); } return; } const put = (s) => { const i = Math.max(0, bunPath.findIndex((p) => p.s >= s)), a = bunPath[i], b = bunPath[i + 1]; reset({ x: a.x, z: a.z, yaw: Math.atan2(b.x - a.x, b.z - a.z), speed: 0 }); };
    if (what === 'start') { ready(); gigs.test.start(v); } else if (what === 'page') { ready(); gigs.page(); } else if (['fill', 'spill', 'cash'].includes(what)) gigs.test[what](); else if (what === 'collapse') bun.collapse(); else if (what === 'rebuild') bun.restore(); else if (what === 'flatten') { const h = toss.now?.house; if (h) houses.collapse(h); }
    else if (what === 'at') { ready(); if (v === 'house') { if (!gigs.s.job) gigs.test.start('combo'); gigs.test.carry(); if (toss.now.stand) { await goTo('stadium'); reset({ x: 330, z: -356, yaw: 0, speed: 0 }); } else { const q = toss.now, z = q.bz + q.f.s * 5; reset({ x: q.f.x - 7, z, yaw: Math.PI / 2, speed: 0 }); } } else put(v === 'bar' ? 0.5 : BUNSTOP[v]); }
  } };
  // while you aim at a house the camera (or your head) turns to it, and the truck goes on being driven. It lets go when you do
  const face = { yaw: 0, pitch: 0, zoom: 0, held: true }, aiming = (dt, v) => { if (!(toss.s.aim || toss.s.st === 'fly') || v?.held || (view.c.mode !== 'A' && view.c.mode !== 'C')) return v; const p = toss.target(); if (!p) return v; const a = Math.atan2(p.x - d.x, p.z - d.z) - view.c.yaw, to = Math.max(-2.2, Math.min(2.2, Math.atan2(Math.sin(a), Math.cos(a)))) * 0.86, k = Math.min(1, dt * 5.5); face.yaw = Math.atan2(Math.sin(to - view.c.orb.yaw), Math.cos(to - view.c.orb.yaw)) * k; face.pitch = ((view.c.mode === 'A' ? (toss.now?.stand ? 0.1 : -0.16) : toss.now?.stand ? 0.3 : 0) - view.c.orb.pitch) * k; face.zoom = v?.zoom || 0; return face; };
  beeper = buildBeeper({ words: beeps, pool: cfg.pool || [], run, d, sound: gigSound, gigs, on: {} }); gigs.told = (what) => { beeper.s[what] = true; if (what === 'job' && game.truck) { run.save.worked = 1; run.keep(); } };
  const mend = buildRebuild({ d, fx, words: cfg.rebuild, sound, noise: wireSound, ui, phone, heightAt: W.heightAt, surfAt: W.surfAt, parts: [(w) => breaks.restore(w), (w) => power.restore(w), (w) => cows.restore(w), (w) => county.restore(w), (w) => brush.restore(w), (w) => (w(80, -37) ? water.restore() : 0), (w) => mills.restore(w), (w) => (w(-292, 138) || w(-346, 70) ? corn.restore() : 0), (w) => farm.restore(w), (w) => (w(-291, 85) ? barn.restore() : 0), (w) => props.restore(w), (w) => junk.restore(w), (w) => timber.restore(w), (w) => boards.restore(w), (w) => bun.restore(w), (w) => jobs.restore(w), (w) => { toss.restore(); void w; return 0; }, (w) => ruts.restore(w), (w) => (w(350, -384) ? W.ARENA.FLOOR.fresh() : 0), (w) => { if (houses.restore(w)) aside(); garage.restore(w); }], last: () => { if (renew()) aside(); garage.restore(); mini.clear(); } });
  const rebuild = (after) => { if (mend.s.on || (run.s.mode !== 'free' && !(after && run.s.mode === 'results'))) return; tornado.reset(); film.toggle(false); mend.begin(); };
  // the panel's TRAFFIC folder: one of each in front of you, and any of them in any state
  const whole = (c) => c.stage < 1, carPanel = { nose: () => junk.spawn('sedan', d, d.tank ? 15 : 11, true), slow: () => (bump.slow = !bump.slow), spawn: (type) => junk.spawn(type, d, d.tank ? 15 : d.big ? 12 : 9), stage: (n) => { const c = junk.nearest(d); junk.set(c, n, Math.sign((d.x - c.x) * c.c - (d.z - c.z) * c.s) || 1); }, near(what) { let c = junk.nearest(d, (q) => q.spot.rv && !q.through && q.stage < 2 && !(what === 'burst' && q.burst[0] && q.burst[1])); if (!c || Math.hypot(c.x - d.x, c.z - d.z) > 60) c = carPanel.spawn('rv'); const s = Math.sign((d.x - c.x) * c.c - (d.z - c.z) * c.s) || 1; if (what === 'burst') junk.burst(c, c.burst[s > 0 ? 0 : 1] ? -s : s, {}, d); else junk.through(c, null, s); }, sweep: () => junk.bits.clear() };
  const bowlWalls = () => { if (W.ARENA.FLOOR.retune({ wall: T.stadium.wall, steep: T.stadium.steep, wear: T.stadium.wear })) arena.resteep?.(); }, bowlTo = async (n) => { const p = W.ARENA.FLOOR.spots[n]; if (!inBowl()) await goTo('stadium'); if (!d.stunts) swap('flip'); d.over = 0; reset({ ...p, speed: 0 }); }; bowlWalls();
  const panel = buildPanel({ games: { which: () => (game.truck ? 'I MUST MONSTER TRUCK!' : 'PLEASE DRINK AGAIN'), opening() { if (run.blocked) return; if (!game.truck) { reveal.s.seen = false; if (motor.state === 'on') cut(); run.title(); return; } gigs.leave(); beeper.clear(); if (motor.state === 'on') cut(); garage.bow.none(); delete run.save.opened; run.keep(); garage.look('truck'); startTrucks(); }, forget() { if (run.blocked) return; gigs.leave(); beeper.clear(); if (motor.state === 'on') cut(); wipe(); reveal.s.seen = false; garage.bow.none(); garage.look(game.id); run.title(); }, pages: () => { if (!run.blocked) beeper.setup(); }, line: () => { if (!run.blocked) beeper.message(); } }, gigs: gigPanel, stadium: { spots: Object.keys(W.ARENA.FLOOR.spots), to: bowlTo, walls: bowlWalls, fresh: () => W.ARENA.FLOOR.fresh() }, flip: { contact, rebuild: () => flip?.rebuild(), drive: () => swap('flip') }, shaken: { contact, rebuild() {}, drive: () => swap('shaken') }, onShow: () => { show.save(); }, onSkip: RADIO ? () => box.skip() : null, car: carPanel, storm: tornado.panel, farm, beaver: { stage: (n) => dam.set(n), smash: () => { if (dam.stage) dam.smash(null); }, drop: () => beavers.drop(), slap: () => beavers.slapNow(), visit: () => reset({ x: 30.4, z: -65.4, yaw: -0.75 }) }, onRival: (k) => { if (k === 'near' || k === 'toggle' && !T.rival.on) { if (!W.ARENA.inBowl(d.x, d.z)) reset(W.ARENA.starts.stadium); } rival.ask(k); panel.info.rival(); }, onBow: () => gun.tie(), onMud: (v) => { d.mud = v; }, race: { go: (k) => toRace(k), picture: () => racePicture(), forget: () => trial.forget() }, tour: { names: W.junctions.map((j) => [j.id, j.name]), go: (id) => tour.junction(id), forget: () => tour.forget(), picture: async () => showPicture(await tour.picture(), 'please-drink-again-county.jpg', 'The whole county from above'), creek: async () => showPicture(await tour.picture(4096, { x0: -440, x1: 275, z0: -115, z1: 185 }), 'little-fizz-creek.jpg', 'The whole creek from above') }, debug: { ...run.debug, bear: () => life.send(), bowl: () => visit(), unfind: () => { finding.mark(false); finding.s.told = false; } }, onReset: () => reset(), onCamera: camera, onStand: stand, onEngine: () => (motor.state === 'off' ? crank() : cut()), onSodas: () => { turbo.s.sodas = Math.round(T.turbo.sodas); } });
  // the shortcuts: put down at the door of a place (only when you are just driving about: on a run you go there yourself). You never need them
  const outside = () => d.z < NORTH.z0 && area !== 'county' && area !== 'grounds', idle = () => run.s.mode === 'free' || (run.inRun && run.s.visit); let busy = false;
  const goTo = async (to, at) => {
    if (busy || opening || !idle()) return; busy = true; if (run.s.visit) run.leave(); gates.forget(); finding.stop(true); lap.stop(); trial.stop(); const wait = () => { $('bMenu').textContent = 'ONE MOMENT'; return new Promise((r) => setTimeout(r, 40)); };
    try {
      if (to === 'grounds') { await wait(); await openGrounds(); reset(W.GROUNDS.GATE); }
      else if (to === 'stadium') { await wait(); await arena.finish(); valley.finish(); finding.mark(true); finding.s.told = true; if (!d.big) { wanted = 'truck'; ride('truck', true); } reset(W.ARENA.starts.arena); }
      else if (to === 'race') { if (bottle.left) { await wait(); await bottle.finish(); } reset(W.RACE.starts[at || 'start']); }
      else { const p = typeof to === 'object' ? to : W.L.start; if (p.x > 150 && p.z > -240 && grounds.left) await openGrounds(); reset(p); } settle(); if (d.x > -100 && d.x < 70 && d.z < -20 && d.z > -250) north.preload(d.x, d.z, phone ? 50 : 70); for (let k = 0; k < 6; k++) surroundings(0.001);
    } finally { busy = false; $('bMenu').textContent = 'MENU'; }
  };
  const visit = () => goTo(area === 'grounds' || outside() ? 'home' : d.tank ? 'grounds' : 'stadium'), toRace = (at) => goTo('race', at);
  const tour = buildTour({ T, d, W, scene, renderer, canvas, world, sun, sky: sky2, AIR, phone, county, north, valley, arena, bottle, grounds, props, smash: () => smash, more: () => [...(corn?.everything() || []), ...[stream, brush].flatMap((o) => (o ? [o.root, ...o.root.children] : [])), ...(barn ? [barn.root] : []), ...(farm?.root ? [farm.root, ...farm.root.children] : [])], open: openGrounds, area: () => area, goTo, size: () => size() });
  // the paper map. Nothing moves and nothing makes a sound while it is open
  const best = { home: () => run.save.best && `BEST RUN ${map.num(run.save.best)}`, race: () => { const q = trial.book(), m = trial.medalOf(q.best); return q.best && `BEST LAP ${map.clock(q.best)}${m ? `, ${['', 'BRONZE', 'SILVER', 'GOLD'][m]}` : ''}`; }, stadium: () => lap.s.best && `BEST LAP ${map.clock(lap.s.best)}`, grounds: () => run.save.bestTank && `BEST RUN ${map.num(run.save.bestTank)}`, hill: () => run.save.hill && `BEST CLIMB ${Math.round(run.save.hill)} M`, quarry: () => golds() };
  const golds = () => { if (game.truck) return null; const l = caps.list.filter((c) => c.gold && !c.got && c.z < NORTH.gateZ); return l.length ? `${l.length} GOLD CAP${l.length > 1 ? 'S' : ''} STILL IN HERE` : null; }, mw = cfg.map || {};
  const watch = buildWatch({ phone, clear, d, cam: view.cam, air, heightAt: W.heightAt, county, north, valley, arena, bottle, grounds, blocks: world.blocks });
  const map = buildWorldMap({ d, phone, words: mw, caps: () => (game.truck ? [] : caps.list), traffic: () => traffic.cars, storm: () => (tornado.storm.on ? tornado.storm.S : null), trails: () => mini.trails, gig: () => (gigs.free() ? gigs.where() : null), note: () => { const M = ['-', 'BRONZE', 'SILVER', 'GOLD'], c = tornado.clean; return `<b>TORNADOES</b><i>CLEAN CHASE</i>${(game.truck ? ['truck'] : ['kart', 'truck', 'tank']).map((v) => `<span class="m${c.best(v)}">${{ kart: 'KART', truck: 'TRUCK', tank: 'TANK' }[v]}<em>${M[c.best(v)]}</em></span>`).join('')}<span>PHOTOS<em>${film.photos.count} / ${film.photos.of}</em></span>`; }, bests: () => Object.fromEntries(['home', 'race', 'stadium', 'grounds', 'hill'].map((id) => [id, best[id]()])), score: (id) => best[id]?.() || (['home', 'race', 'stadium', 'grounds', 'hill'].includes(id) && mw.none) || null,
    can: (id) => (run.inRun && !run.s.visit ? mw.run || 'YOU ARE ON A RUN. DRIVE THERE.' : id === 'stadium' && !finding.found ? mw.unseen || 'DRIVE THERE ONCE. THEN WE CAN TALK.' : null),
    go: (to) => (to.sign ? tour.junction(to.sign) : goTo(to)), onOpen: () => { sound.context?.suspend?.(); }, onClose: () => { last = performance.now(); sound.context?.resume?.(); } });
  const unfold = (off) => { if (off) return map.shut(); if (map.open || !(run.blocked || finding.s.live || view.c.show || busy || opening)) map.toggle(); };
  // the round one on the dashboard. A tap turns it, holding it unfolds the big one
  const mini = buildMinimap({ d, phone, storm: tornado.storm, probe: tornado.probe, run, props: () => props.list, loose: () => county.loose, traffic: () => traffic.cars, farm: () => farm, water: () => water, rival: () => (rival?.live ? rival.s : null), open: () => { menu.shut(); unfold(); }, can: () => !run.blocked && !view.c.show && !film.on, gig: () => (gigs.free() ? gigs.where() : null) });
  // (what a tornado did to the ground goes on the paper when it has gone)
  let blew = 'calm'; const scarred = () => { const S = tornado.S; if (S.stage !== blew) { if (blew === 'rope' && S.stage === 'clear' && S.trail?.length > 1) mini.scar(S.trail, S.top); blew = S.stage; } };
  tornado.passed = (l, r) => { if (l?.length > 1) mini.scar(l, r); };
  tornado.filming = () => film.on; tornado.clean.listen(run.on);
  const gates = buildGates({ d, run, ui, words: cfg.grounds?.words, ready: () => !!smash, stock: () => { smash.restore(); smash.audio.stock(); }, on: { enter() { makeGrounds(); }, leave() {} } });
  outback.laid = (t) => timber.laid(t); outback.hit = (o, v) => { const post = o.kind === 'post'; sound.fence(Math.min(1, 0.25 + v / 16)); kick((post ? 3 : 1.6) + v * 0.05); rum(Math.min(0.7, 0.2 + v / 30), 90); fx.burst(o.x, o.y + 0.5, o.z, post ? 2 : 1, 3); run.on.struck({ kind: o.kind, i: county.loose.indexOf(o) }, Math.max(2, v)); };
  // the whole track from straight above, as a picture to look at and keep
  const racePicture = async () => {
    await bottle.finish(); const w = Math.min(renderer.capabilities.maxTextureSize, phone ? 2048 : 3200), F = W.RACE.F, x0 = F.x0, x1 = F.x1 + 1, z0 = F.z0 + 0.5, z1 = F.z1 - 0.5, h = Math.round(w * (z1 - z0) / (x1 - x0)), c = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, (z0 - z1) / 2, 1, 400), fog = scene.fog, hid = [...world.horizon, sun.target, scene.userData.sky].map((m) => [m, m.visible]);
    c.position.set((x0 + x1) / 2, 200, (z0 + z1) / 2); c.up.set(0, 0, -1); c.lookAt(c.position.x, 0, c.position.z); c.updateMatrixWorld(); scene.fog = null; for (const [m] of hid) m.visible = false; const A = AIR.race, was = [sun.intensity, sky2.intensity, renderer.toneMappingExposure, sun.castShadow]; sun.intensity = A.sun; sky2.intensity = A.sky; renderer.toneMappingExposure = A.exp; sun.castShadow = false;
    bottle.inPicture = true; bottle.update(0, d, c, 'race'); props.cull({ x: c.position.x, z: c.position.z }, 400); renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.render(scene, c); const url = canvas.toDataURL('image/jpeg', 0.9); bottle.inPicture = false; scene.fog = fog; for (const [m, v] of hid) m.visible = v; [sun.intensity, sky2.intensity, renderer.toneMappingExposure, sun.castShadow] = was; size();
    return showPicture(url, 'the-bottleneck-from-above.jpg', 'THE BOTTLENECK from above');
  };
  // the MENU: everything that is not MAP or RESET (menu.js). A new shortcut or switch is one more line here
  const inside = (p, r) => Math.hypot(d.x - p.x, d.z - p.z) < r, menu = buildMenu({ button: $('bMenu'), head: { el: logoImg(), show: () => game.truck }, can: () => !run.blocked && !map.open && !busy && !opening, groups: [
    { name: 'GO TO', note: () => (idle() ? '' : 'YOU ARE ON A RUN. DRIVE.'), items: [
      { id: 'mHome', key: '1', code: 'Digit1', label: 'GO HOME', go: () => goTo('home'), here: () => inside(W.L.start, 14) }, { id: 'mRace', key: '2', code: 'Digit2', label: 'THE BOTTLENECK', go: () => goTo('race'), here: () => area === 'race' },
      { id: 'mGrounds', key: '3', code: 'Digit3', label: 'PROVING GROUNDS', go: () => goTo('grounds'), here: () => area === 'grounds' }, { id: 'mBowl', key: '4', code: 'Digit4', name: () => (finding.found ? 'STADIUM' : 'STADIUM: FIND IT'), go: () => goTo('stadium'), here: () => area === 'stadium', no: () => !finding.found }] },
    { name: 'VEHICLE', note: () => (nextOf() ? '' : 'THE TANK. OR NOTHING.'), items: [...Object.keys(CALLED).map((v, i) => ({ id: `m${v}`, key: KEYS[v][0], code: KEYS[v][1], label: CALLED[v], go: () => swap(v), here: () => vehicle === v, show: () => allowed(v) })), { id: 'mRear', key: 'F', name: () => `REAR STEER ${me.rearOn ? 'ON' : 'OFF'}`, go: rearSteer, show: () => !!me.big && !me.tank, off: () => !me.rearOn }, { id: 'mPaint', key: 'O', code: 'KeyO', name: () => `STORM PAINT ${prefs.paint ? 'ON' : 'OFF'}`, go: () => paintIt(!prefs.paint), show: () => (vehicle === 'truck' || vehicle === 'shaken') && film.photos.full, off: () => !prefs.paint }] },
    { name: 'WORK', note: () => (run.s.mode === 'free' ? '' : 'NOT ON A RUN'), items: [{ id: 'mGigs', key: 'G', code: 'KeyG', name: () => (gigs.s.job ? 'GIGS: YOU ARE ON ONE' : `GIGS${gigs.s.open.length ? `: ${gigs.s.open.length} WAITING` : ''}`), go: () => gigView.open('jobs') }, { id: 'mShop', name: () => `SHOP: $${gigs.book.cash.toLocaleString('en-US')}`, go: () => gigView.open('shop') }, { id: 'mQuit', label: 'QUIT JOB', go: () => gigs.quit(), show: () => !!gigs.s.job && run.s.mode === 'free' }] },
    { name: 'VIEW', items: [{ id: 'mCam', key: 'C', name: () => (d.tank ? (view.c.mode === 'B' ? 'OUTSIDE VIEW' : 'GUN VIEW') : d.big ? { A: 'CHASE CAMERA', C: 'DRIVER’S SEAT', B: 'ROOF CAMERA' }[view.c.mode] : `CAMERA ${view.c.mode}`), go: camera }, { id: 'mShow', key: 'I', name: () => `SHOW-OFF ${T.show.on ? 'ON' : 'OFF'}`, go: () => showing(), off: () => !T.show.on }, { id: 'mBook', key: '8', code: 'Digit8', label: 'SCRAPBOOK', go: () => film.open(), show: () => run.s.mode === 'free' }, { id: 'mMini', key: 'L', code: 'KeyL', name: () => `MINIMAP ${prefs.minimap ? 'ON' : 'OFF'}`, go: () => setPref('minimap', !prefs.minimap), off: () => !prefs.minimap }, { id: 'mTalk', key: 'B', code: 'KeyB', name: () => `RADIO ${prefs.radio ? 'ON' : 'OFF'}`, go: () => setPref('radio', !prefs.radio), off: () => !prefs.radio }, { id: 'mLook', stay: true, name: () => `LOOK SPEED ${{ 0.5: 'SLOW', 1: 'NORMAL', 1.6: 'FAST', 2.4: 'SILLY' }[prefs.look] || 'NORMAL'}`, go: () => { const l = [0.5, 1, 1.6, 2.4]; setPref('look', l[(l.indexOf(prefs.look) + 1) % 4]); } }, { id: 'mTricks', stay: true, name: () => `TRICK DIFFICULTY ${prefs.tricks.toUpperCase()}`, go: () => { const l = ['easy', 'normal', 'hard']; setPref('tricks', l[(l.indexOf(prefs.tricks) + 1) % 3]); } }, { id: 'mHow', label: 'HOW TO DO TRICKS', go: () => { menu.shut(); tricks.tell(); }, show: () => !!d.stunts }, { id: 'mBacking', stay: true, name: () => `BACKING HELP ${prefs.backing ? 'ON' : 'OFF'}`, go: () => setPref('backing', !prefs.backing), off: () => !prefs.backing }, { id: 'mInvert', stay: true, name: () => `INVERT UP/DOWN ${prefs.invert ? 'ON' : 'OFF'}`, go: () => setPref('invert', !prefs.invert), off: () => !prefs.invert }, { id: 'mRadio', key: 'N', label: 'NEXT SONG', go: () => box.skip(), show: () => RADIO }] },
    { name: 'WORLD', note: () => (run.s.mode === 'free' ? '' : 'NOT ON A RUN'), items: [{ id: 'mBuild', key: 'R', label: 'REBUILD', go: () => rebuild() }, { id: 'mEF5', key: '9', code: 'Digit9', name: () => tornado.ef5is, go: () => tornado.ef5(), no: () => tornado.S.stage === 'rope' }] },
    { name: 'GAME', items: [{ id: 'mSwitch', label: 'SWITCH GAME', go: () => leaveGame(), show: () => !game.only }] },
    { name: 'TUNE', items: [{ id: 'mTune', key: 'TAB', label: 'TUNE', go: () => tune(), show: () => PANEL }] },
  ] }), back = buildBacklights({ d, rigs: { kart, truck, shaken: shakeRig, flip: flipRig, tank }, sound, input: { get inp() { return input.inp; } }, on: { told: () => !!run.save.said.reverse, tell() { run.save.said.reverse = true; run.keep(); } } });
  // RESET: a trailer on its side is put back on its wheels first, and you stay where you are
  const again = () => { if (!tornado.probe.upright() && !(run.s.mode === 'free' && jobs.reset())) reset(); };
  const tune = () => { panel.toggle(); document.body.classList.toggle('tuning', panel.open); };
  const input = buildInput({ onToss: (on) => { if (on === null) { gigView.key(false); toss.drop(); return false; } if (run.blocked) return false; gigView.key(!!on); return gigs.toss(!!on); }, film: { get on() { return film.on; }, down: () => film.down(), up: () => film.up(), zoom: () => film.zoom() }, onCamera: () => { if (run.blocked) return; if (film.on || film.can) film.toggle(); else camera(); }, onReset: () => { if (!run.blocked) again(); }, onRebuild: () => rebuild(), onPanel: () => tune(), onMute: () => sound.toggle(), onMap: () => { menu.shut(); unfold(); }, onMenu: (code) => { if (code !== 'Escape') return void (run.blocked || menu.press(code)); if (map.open) map.shut(); else menu.toggle(); }, onEngine: () => { if (!run.blocked) motor.state === 'off' ? crank() : cut(); }, onSoda: () => { if (!run.blocked) turbo.soda(); }, onSkip: () => box.skip(), onSwap: swap, onRear: rearSteer, onShow: () => { if (!run.blocked) showing(); }, onHitch: () => { if (!run.blocked) tornado.hitch(); }, onAnchor: () => { if (!run.blocked && !jobs.anchor()) tornado.anchor.press(); }, onGear: () => { if (!run.blocked && !jobs.anchor() && !tornado.hitch() && (tornado.anchor.s.on || (tornado.storm.on && tornado.anchor.s.can))) tornado.anchor.press(); }, onClean: () => { if (!run.blocked) tornado.clean.accept(); }, radio: RADIO, onFirst: () => { sound.start(); hooks.plug(); } });
  for (const [id, fn] of [['bMap', () => { menu.shut(); unfold(); }], ['bHitch', () => tornado.hitch()], ['bAnchor', () => jobs.anchor() || tornado.anchor.press()], ['bClean', () => tornado.clean.accept()], ['bReset', () => { menu.shut(); again(); }], ['bSoda', () => { if (!run.blocked) turbo.soda(); }]]) $(id).addEventListener('click', (e) => { fn(); e.currentTarget.blur(); });

  // ---------------------------------------------------------------- size, and staying smooth
  // The picture is drawn at the screen's own sharpness up to a cap; if frames run long for a while it drops a step.
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.75), slow = 0, aspect = 1;
  let resized = false; function size() { resized = true; const w = innerWidth, h = innerHeight; aspect = w / h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); fx.setScale(h * ratio * 0.9); clods.setScale(h * ratio * 0.9); wash.setScale(h * ratio * 0.9); tornado.setScale(h * ratio * 0.9); tankFx.setScale(h * ratio * 0.9); fireworks.setScale(h * ratio * 0.9); }
  addEventListener('resize', size); size();

  const stats = { fps: 0, ms: 0, worst: 0, frames: 0, t0: performance.now(), work: 0, long: 0 }, texel = HALF * 2 / SH, snap = new THREE.Vector3(), sq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), SUN), sqi = sq.clone().invert();
  function tick(real) {
    W.RACE.tune.wall = T.race.wall; if (W.RACE.tune.jumps !== T.race.jumps) { W.RACE.tune.jumps = T.race.jumps; bottle.resculpt(); } if (d.big && area === 'race') W.RACE.rider.y = d.y + 0.1; else if (d.big || area !== 'race') W.RACE.rider.y = -99;
    let dt = finding.s.live || finding.s.slow < 1 ? finding.time(real) : show.time(real); T.tricks.level = prefs.tricks; if (bump.left > 0) { bump.left -= real; dt *= 0.22; } if (bump.slow) dt *= 0.25; time += dt; const inp = input.read(dt); run.before(dt, inp); if (opener.on) opener.drive(inp); else if (garage.s.swapT) { inp.gas = inp.steer = 0; inp.brake = 1; inp.turbo = false; } else jobs.take(inp);
    if (inp.script && motor.state === 'off' && !run.blocked) motor.state = 'on'; else if (motor.state === 'stalled' && (motor.t -= dt) <= 0) { motor.state = 'off'; crank(); } else if (motor.state === 'pulling' && (motor.t -= dt) <= 0) motor.state = 'on'; else if (motor.state === 'off' && motor.begun && inp.gas > 0.5 && motor.gas <= 0.5) crank();       // (press the gas again to pull the cord again)
    view.c.back = !!inp.look && !view.c.fixed; view.c.over = rival.live ? rival.s : null; { const honk = !!(d.big && inp.horn); if (honk !== honked) { honked = honk; if (blast <= 0 && !gigs.honk(honk)) sound.horn(honk); if (honk) garage.honk(); if (honk) { scare(); farm?.horn(); cheer(0.55); if (!d.tank && rival?.live && rival.dist < 170 && !(back2 > 0) && Math.random() < 0.55) back2 = 0.7 + Math.random() * 0.9; } } sound.bigHorn.update(); if (back2 > 0 && (back2 -= real) <= 0) { back2 = 0; if (rival?.live) sound.bigHorn.answer({ x: rival.s.x, y: rival.s.y + 3, z: rival.s.z }); } }
    motor.gas = inp.gas; inp.dead = motor.state !== 'on'; inp.seized = motor.state === 'stalled';
    const lit = turbo.s.held; turbo.step(dt, inp.turbo, !inp.dead, d); if (d.big && turbo.s.held && !lit) { sound.v8?.nitro(); shake(4.2); rumble(0.8, 200); } inp.boost = turbo.s.boost; d.nitro = turbo.s.boost > 0.3; if (inp.turbo) inp.gas = 1;
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    if (d.tank) gun.point(dt, inp, view.cam, view.c.mode === 'B' && !view.c.show); rival.think(dt); traffic.update(dt); junk.sweep(dt, d, seen); const both = rival.live ? [d, rival.s] : [d], live = run.inRun || run.s.mode === 'free', flown = tornado.before(dt, live && !finding.s.live, inp, both);
    for (let i = 0; i < n; i++) { if (flown) { rival.step(h); traffic.after(); junk.settle(h, both); continue; } if (d.big) { junk.mount(d); if (d.tank) tankDrive.step(h, inp); else { if (tornado.anchor.s.on) tornado.anchor.step(h, inp, mineDrive()); else if (!jobs.brace(h, inp, mineDrive())) mineDrive().step(h, inp); tornado.probe.tow(h); jobs.step(h, inp); } } else drive.step(h, inp); junk.step(d, h); rival.step(h); traffic.after(); junk.settle(h, both); } if (d.big && !flown) trample(); gates.update(); junk.update(dt, d, both);
    d.boost = turbo.s.boost; { dam.hurry = run.inRun && run.on.wantsPond ? Math.max(1, 200 / T.run[`time${run.s.bottles}`]) : 1; dam.update(dt, live, view.cam); beavers.update(dt, live); } props.update(dt, d); rollers.update(dt, both, view.cam.position, phone ? 110 : 190);
    box.update(dt, d, turbo.s.boost);
    scarred(); mini.update(dt); menu.update(dt); back.update(dt, inp, motor.state === 'on' && !run.blocked, d.afloat > 0); if (d.tank) { tank.update(d, dt, motor.state === 'on', gun.s.aim); tank.group.updateMatrixWorld(true); tank.muzzle(mouthAt, barrel); treads(dt); gun.update(dt, inp, !run.blocked); sound.v8?.turret?.(gun.s.motor); sound.v8?.settled?.(gun.s.off, gun.s.onto); }
    else if (d.flip) { flip.seat(view.c.mode === 'C' && !view.c.show && !view.c.fixed); flip.update(d, dt, turbo.s, motor.state === 'on'); } else if (d.shaken) { shaken.inside.visible = view.c.mode === 'A' || !!view.c.show; shaken.update(d, dt, turbo.s, motor.state === 'on'); } else if (d.big) { truck.inside.visible = view.c.mode === 'A' || !!view.c.show; truck.update(d, dt, turbo.s, motor.state === 'on'); softer.update(d, dt); } else kart.update(d, pondside, dt, turbo.s, T.turbo.shudder);
    if ((scanned -= dt) <= 0 || scanFor !== vehicle) { scanned = scanFor === vehicle ? 2 : 0.1; scanFor = vehicle; grime.scan(rig().group, [world.mat], vehicle === 'kart'); } grime.set(d.mud || 0);
    if (contact.on || contact.now) { if (!contact.now) { contact.now = { update() {} }; import('./contact.js').then((m) => (contact.now = m.buildContact(scene))); } contact.now.update(d.real ? mine() : null, contact.on); }
    { const tb = turbo.s, kart = rig(); kart.group.updateMatrixWorld(true);
      if (d.tank) { if (tb.boost > 0.2) for (let k = 0; k < 2; k++) { const p = tank.point(`stack${k}`, V), cp = Math.cos(d.pitch); fx.nitro(k, p.x, p.y, p.z, -Math.sin(d.yaw) * cp, 0.12 - Math.sin(d.pitch), -Math.cos(d.yaw) * cp, d.vx, d.vz, tb.boost, dt); } }
      else if (d.flip) void 0; else if (d.big) { if (tb.boost > 0.2) { const truck = mine(), up = truck.point('stack1', V2).clone(), cp = Math.cos(d.pitch); up.set(-Math.sin(d.yaw) * 0.2 * cp - Math.sin(d.yaw) * Math.sin(d.pitch), cp - 0.2 * Math.sin(d.pitch), -Math.cos(d.yaw) * 0.2 * cp - Math.cos(d.yaw) * Math.sin(d.pitch)); for (let k = 0; k < 4; k++) { const p = truck.point(`stack${k}`, V); fx.nitro(k, p.x, p.y, p.z, up.x, up.y, up.z, d.vx, d.vz, tb.boost, dt); } } }
      else if (tb.boost > 0.35) { const p = kart.point('exhaust', V); fx.flame(p.x, p.y, p.z, d.vx * 0.12 - Math.sin(d.yaw), d.vz * 0.12 - Math.cos(d.yaw), tb.boost, dt); }
      if (tb.near > 0.02 || motor.state === 'stalled') { const p = kart.point('engine', V); fx.smoke(p.x, p.y, p.z, d.vx, d.vz, motor.state === 'stalled' ? 0.55 : tb.near, dt); }
      if (tb.pour > 0.2 && tb.pour < 0.95) { const p = kart.point('mouth', V), q = kart.point('engine', V2); fx.fizz(p.x, p.y, p.z, q.x, q.y, q.z, d.vx, d.vz); } }
    // what the back tyres (and the front ones in the wet) are doing to the ground
    const sf = Math.sin(d.yaw), cf = Math.cos(d.yaw);
    if (d.tank) void 0; else if (d.big) paws(d, 0, dt);
    else [[0.54, REAR, 0.2], [-0.54, REAR, 0.2], [0.5, 0.55, 0.13], [-0.5, 0.55, 0.13]].forEach(([x, z, w], k) => {
      const wx = d.x + cf * x + sf * z, wz = d.z - sf * x + cf * z, surf = W.surfAt(wx, wz), hard = surf === 3 || surf === 4 || surf === 10, moving = d.speed > 0.6 || d.slide > 1.5;
      const slide = Math.abs(d.vl), spin = d.slide;
      const ink = d.air || !moving ? 0 : hard ? (k < 2 ? Math.max(0, Math.min(1, (slide - 2.2) / 3 + (d.hand && d.speed > 2 ? 0.8 : 0) + (d.braking > 0.5 && d.speed > 6 ? 0.5 : 0) + (d.gas > 0.6 && d.speed < 5 && spin > 1.6 ? 0.45 : 0))) : 0) : surf === 5 || surf === 8 ? 0 : k < 2 ? 0.55 + Math.min(0.45, slide * 0.14 + spin * 0.03) : 0.32 + Math.min(0.3, slide * 0.08);
      fx.track(k, wx, wz, w, surf, ink);
      if (!d.air && d.speed + spin > 0.8) {
        const kick = Math.min(6, Math.max(1.5, d.rearSpeed - d.vf) * 0.7 + 1);
        if (k < 2) fx.tyre(k, surf, wx, d.y, wz, d.vx * 0.35 - sf * kick - cf * -d.vl * 0.5, d.vz * 0.35 - cf * kick + sf * -d.vl * 0.5, spin, d.speed, dt);
        if ((surf === 5 || surf === 8) && k >= 2 && d.speed > 2.2 && time - lastSplash > 0.55) { lastSplash = time; fx.splash(d.x + sf * 0.4, W.heightAt(wx, wz) + 0.05, d.z + cf * 0.4, d.vx, d.vz, d.speed); sound.splash(d.speed, surf === 8); if (surf === 5) splashed(d, T); }
      }
    });
    if (d.berm > 0.25 && !d.air && d.speed > 5) { const b = W.bermAt(d.x, d.z); if (b) { const wx = d.x + b.nx * 0.6, wz = d.z + b.nz * 0.6; fx.roost(wx, W.heightAt(wx, wz), wz, b.nx, b.nz, d.vx, d.vz, d.berm * Math.min(1, d.speed / 12) * (0.35 + 0.65 * Math.min(1, b.t)), dt); } }
    rival.after(dt); smash?.update(dt, pgNear()); tricks.update(dt); donut.update(dt); combo.update(dt, real); for (const c of rival?.live ? [d, rival.s] : [d]) if (c.big && !c.air && W.ARENA.FLOOR.onFloor(c.x, c.z)) { const v = Math.hypot(c.vx, c.vz) + (c.slip || 0) * 0.5; if (v > 0.6) for (const q of c.wheel) if (q.hit) W.ARENA.FLOOR.press(q.x, q.z, Math.min(2, 0.35 + v * 0.07), dt); } if (d.stunts || ruts.list.length) ruts.update(d, dt, treadOf(d) * 0.8); if (d.big && !d.tank && Math.abs(d.x - 350) < 66 && Math.abs(d.z + 384) < 41) tricks.how(run.blocked !== true && !view.c.show && d.x > 290); climb.update(dt, view.cam); if (blast > 0 && (blast -= dt) <= 0) sound.horn(honked);
    show.update(dt, real); finding.update(dt, real, run.inRun || run.s.mode === 'free'); fireworks.update(finding.s.live ? real * 0.8 : dt); fx.update(dt); wash.update(dt, rival.live ? [d, rival.s] : [d], view.cam); clods.lit(area === 'tunnel' ? 0.75 : area === 'woods' ? 0.72 : 0.95); clods.update(dt, view.cam); rival.party.update(dt, view.cam); sound.update(d, dt, motor.state === 'on', turbo.s, { area: area === 'arena' || area === 'valley' || area === 'grounds' || area === 'race' || area === 'county' ? 'yard' : area === 'stadium' || area === 'tunnel' ? 'quarry' : area, crowd: area === 'race' ? 0.08 + 0.22 * stands() : area === 'stadium' ? combo.crowd : area === 'tunnel' ? 0.6 : area === 'arena' ? 0.32 : area === 'valley' ? 0.07 + 0.23 * Math.max(0, 1 - Math.hypot(W.ARENA.front.x - d.x, W.ARENA.front.z - d.z) / 230) : d.z < -200 && Math.abs(d.x) < 110 ? 0.045 : 0, brush: north.brush, creek: Math.min(wash.near(d), Math.abs(d.x) < 70 && d.z < -28 && d.z > -135 ? creekDist(d.x, d.z) : 99, Math.max(0, W.CREEK.dist(d.x, d.z))), place: area, cam: view.cam, eye: { x: view.cam.position.x, y: view.cam.position.y, z: view.cam.position.z, still: !!(view.c.show || view.c.fixed) } }); { const u = view.cam.userData, still = !!(view.c.show || view.c.fixed); u.vx = still ? 0 : d.vx; u.vz = still ? 0 : d.vz; } tankFx.update(dt, area === 'tunnel' ? 0.75 : area === 'woods' ? 0.72 : 0.95); tornado.camera(dt); film.update(dt, real); view.c.high = jobs.cam(); view.c.crane = jobs.crane(); view.update(d, dt, aspect, turbo.s, aiming(dt, inp.view), real); sights();
    reveal.update(dt); opener.update(dt); garage.update(dt, run.s.mode === 'free' && !opener.on && !gigs.s.job?.k.job && !tornado.probe.carrying); if (game.truck) beeper.update(real, { inp, near: gigs.near(), live: run.s.mode === 'free' && !opener.on, free: !run.blocked && !opener.on && !view.c.show && !film.on && !map.open && !menu.open && !gigView.isOpen && !finding.s.live && !garage.s.swapT && !tornado.storm.alive && d.over !== 1 }); bun.update(dt); toss.update(dt, time); gigs.update(dt, real); cab.update(dt); surroundings(dt); if (reveal.s.dim !== 1) renderer.toneMappingExposure *= reveal.s.dim; life.update(dt, d.z < NORTH.z0 || area === 'grounds' || area === 'race' || area === 'county' ? 'quarry' : area, run.inRun || run.s.mode === 'free'); flag.update(dt, d); dash(dt); run.after(dt); arena.update(dt, d, view.cam); lap.update(dt, run.inRun || run.s.mode === 'free'); trial.update(dt, run.inRun || run.s.mode === 'free'); hoodStep(dt); tornado.after(dt, area, live); power.update(dt, tornado.storm, tornado.S, live && !run.blocked); cows.update(dt, tornado.storm, both); { const eye = view.cam.position, see = air.far; brush.update(dt, both, eye, Math.min(95, see)); stream.update(dt, eye, see, tornado.storm.alive ? tornado.S : null); water.update(dt, eye, see, tornado.storm, both); mills.update(dt, eye, air, scene.fog.color, tornado.storm, area !== 'tunnel' && area !== 'stadium'); corn.update(dt, eye, Math.min(see, phone ? 105 : 190), both, tornado.storm, world.gust); farm.update(dt, tornado.storm, both, Math.min(see, 220)); barn.update(dt, eye, see, tornado.storm); } breaks.update(dt, both, tornado.storm.alive ? tornado.S : null); mend.update(real); props.pops(real); houses.mends(real); { const home = run.inRun ? run.way() : null; arrow(home?.show ? home : live && !view.c.show ? tornado.way() || gigs.way() : home, d, time, dt); }
    if (run.s.mode === 'laundry' && Math.random() < dt * 15) { const x = -6.45 + Math.random() * 0.45; fx.drip(x, 0.72, -4.8); if (Math.random() < 0.4) sound.drip(); }
    // the sun's shadow box follows the kart, a whole shadow pixel at a time so edges do not crawl
    const ahead = view.c.mode === 'A' ? 9 : d.tank ? 14 : 4; if (view.c.crane) snap.set((d.x + view.c.crane.ball.x * 2) / 3, d.y, (d.z + view.c.crane.ball.z * 2) / 3); else snap.set(d.x + Math.sin(view.c.yaw) * ahead, d.y, d.z + Math.cos(view.c.yaw) * ahead); snap.applyQuaternion(sqi); snap.x = Math.round(snap.x / texel) * texel; snap.y = Math.round(snap.y / texel) * texel; snap.applyQuaternion(sq);
    sun.target.position.copy(snap); sun.position.copy(snap).addScaledVector(SUN, 45); scene.userData.sky.position.set(view.cam.position.x, Math.min(0, view.cam.position.y) + Math.max(0, view.cam.position.y - 8), view.cam.position.z);
    // the little readout
    if (time - tuneInfoAt > 0.12) { tuneInfoAt = time; $('mph').textContent = Math.round(d.speed * 2.237); $('surf').textContent = motor.state === 'stalled' ? 'OVERHEATED' : motor.state === 'pulling' ? 'PULL THE CORD' : motor.state === 'off' && motor.begun ? 'ENGINE OFF' : climb.climbing !== null ? `HILL ${climb.climbing} M` : d.air ? 'IN THE AIR' : d.bal?.k === 'wheelie' && d.bal.t > 0.6 ? 'WHEELIE' : d.berm > 0.4 && d.speed > 5 ? 'BERM' : d.driftTime > 0.15 ? 'DRIFTING' : W.SURF_NAMES[d.surf].toUpperCase(); $('fps').textContent = `${Math.round(stats.fps)} FPS`; if (panel.open) Object.assign(panel.info, { fps: `${Math.round(stats.fps)} fps, ${stats.ms.toFixed(1)} ms of work a frame`, surface: W.SURF_NAMES[d.surf], speed: `${d.speed.toFixed(1)} m/s (${Math.round(d.speed * 2.237)} mph)` }); }
  }
  // the heat gauge's needle (it lags a little and trembles in the red), and the sodas left in the crate
  const needle = $('needle'), lamp = $('lamp'), crate = $('bSoda'); let shown = 0, had = -1;
  function dash(dt) {
    const tb = turbo.s; shown += (tb.heat - shown) * Math.min(1, dt * 12);
    needle.setAttribute('transform', `rotate(${(-118 + 236 * shown + (tb.near > 0 ? Math.sin(time * 70) * 3.2 * tb.near : 0)).toFixed(1)} 50 50)`); lamp.style.opacity = motor.state === 'stalled' ? (Math.sin(time * 14) > 0 ? 1 : 0.15) : tb.near;
    if (had !== tb.sodas) { had = tb.sodas; crate.querySelector('.row').innerHTML = Array.from({ length: Math.min(12, Math.max(had, tb.max ?? Math.round(T.turbo.sodas))) }, (_, i) => `<svg viewBox="0 0 14 34" class="${i < had ? '' : 'gone'}"><path d="M5 1h4v7c0 3 4 4 4 9v14q0 2-2 2H3q-2 0-2-2V17c0-5 4-6 4-9z"/><rect x="1" y="19" width="12" height="7"/></svg>`).join(''); }
  }
  // what the tank's tracks do to the ground: a print every so often where each one leaves it, and all along them when it turns, which
  // is when they tear a lawn up
  const LAY = [0, 1].flatMap((k) => [-3.5, 0, 3.5].map((z) => ({ k, z, x: 1e9, y: 0 })));
  function treads(dt) {
    const s = Math.sin(d.yaw), c = Math.cos(d.yaw), amt = T.tank.tracks, tear = Math.min(1, Math.abs(d.w) * 1.7) * (d.air ? 0 : 1), back = d.vf < -0.1;
    for (const o of LAY) {
      const lx = o.k ? -1.86 : 1.86, x = d.x + c * lx + s * o.z, z = d.z - s * lx + c * o.z, l = Math.hypot(x - o.x, z - o.y), trail = o.z === (back ? 3.5 : -3.5); if (d.air || l > 4) { o.x = x; o.y = z; continue; } if (!trail && tear < 0.25) { if (l > 0.6) { o.x = x; o.y = z; } continue; } const step = tear > 0.25 ? 0.42 : 0.8; if (l < step) continue;
      const mx = (x + o.x) / 2, mz = (z + o.y) / 2; o.x = x; o.y = z; if (amt <= 0 || d.on1?.some((q) => q.top(mx, mz) !== null) || houses.rubble.any && houses.rubble.top(4, mx, mz) > W.heightAt(mx, mz) + 0.05) continue; tankFx.print(mx, mz, d.yaw, tear > 0.25 ? Math.max(0.75, l + 0.1) : l + 0.08, amt * (trail ? 1 : 0.35 + 0.6 * tear));
    }
    if (d.air || d.speed + d.pivot < 0.35) return; const near = near2(d) < 80;
    d.wheel.forEach((q, i) => { const k = (i + 2) % 4, last = back ? i < 2 : i > 1, wet = q.surf === 5 || q.surf === 8; if (!q.hit || q.car) return; if (near && (last || d.pivot > 0.2)) clods.wheel(k, q, d, amt * (last ? 1.5 : 0.9), wet ? 0 : turbo.s.boost * 0.5, dt); if (wet && !last && d.speed > 1.6 && time - lastSplash > 0.5) { lastSplash = time; clods.splash(d.x + s * 4, q.g - TYRE + 0.1, d.z + c * 4, d.vx, d.vz, 8 + d.speed, q.surf === 8); sound.splash(d.speed + 5, q.surf === 8); if (q.surf === 5) splashed(d, T); } });
  }
  // the gunsight: where the barrel is pointing now (it lags behind where you point), and the shell going up the breech
  const sg = { gun: $('sGun'), aim: $('sAim'), box: $('shell'), fill: $('shFill'), num: $('shNum'), v: new THREE.Vector3(), was: '' };
  function sights() {
    const on = !!d.tank && !run.blocked && !view.c.show && !view.c.fixed; if (on !== sg.on) { sg.on = on; document.body.classList.toggle('sighted', on); } if (!on) return; const s = gun.s, place = (el, p) => { sg.v.copy(p).project(view.cam); const seen = sg.v.z < 1 && Math.abs(sg.v.x) < 1.05 && Math.abs(sg.v.y) < 1.05; el.style.visibility = seen ? '' : 'hidden'; if (seen) el.style.transform = `translate(${((sg.v.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - sg.v.y) / 2 * innerHeight).toFixed(1)}px)`; };
    place(sg.gun, s.land); if (s.mode === 'free' && view.c.mode === 'A') place(sg.aim, s.point); else sg.aim.style.visibility = 'hidden'; const ready = s.reload <= 0; sg.gun.classList.toggle('ready', ready); sg.gun.classList.toggle('on', s.off < 0.03);
    const f = ready ? 1 : 1 - s.reload / s.whole, txt = ready ? 'LOADED' : s.reload.toFixed(1); sg.fill.setAttribute('y', (100 - 96 * f).toFixed(1)); if (txt !== sg.was) { sg.was = txt; sg.num.textContent = txt; sg.box.classList.toggle('ready', ready); }
  }
  // what a truck's four tyres are doing to the ground. pen = which tracks and clods are its own
  const near2 = (o) => Math.hypot(o.x - view.cam.position.x, o.z - view.cam.position.z);
  function paws(d, pen, dt) {
    const sf = Math.sin(d.yaw), cf = Math.cos(d.yaw);
    d.wheel.forEach((q, i) => {
      const k = pen + (i + 2) % 4, back = i > 1, hard = q.surf === 3 || q.surf === 4 || q.surf === 10, wet = q.surf === 5 || q.surf === 8, spin = d.slide, y = q.g - TYRE; if (!q.hit || q.car) { fx.track(k, 0, 0, 0, 0, 0); return; }
      fx.track(k, q.x, q.z, treadOf(d) * 0.85, q.surf, (d.speed < 0.6 && !(d.stunts && d.slip > 3)) || wet ? 0 : hard ? Math.max(0, Math.min(0.8, (Math.abs(d.vl) - 1.8) / 3 + (d.hand && d.speed > 2 ? 0.7 : 0) + (d.gas > 0.6 && d.speed < 5 && back ? 0.35 : 0) + (d.stunts ? Math.min(0.75, (d.slip || 0) * 0.12) : 0))) : 0.62 + Math.min(0.3, spin * 0.05), true);
      if (d.speed + spin > 0.8) { const kick = Math.min(8, Math.max(1.5, d.rearSpeed - d.vf) * 0.8 + 1.5); if (near2(d) < 80) { if (d.stunts && hard && d.slip > 3 && Math.random() < dt * (phone ? 11 : 24) * Math.min(1.4, d.slip / 9)) clods.smoke(q.x, y, q.z, d.vx * 0.3 - sf * 2.4, d.vz * 0.3 - cf * 2.4, 1 + (d.donut || 0) * 0.35); const w = clods.wheel(k, q, d, back ? 1 : d.stunts && d.slip > 2 ? 0.8 : 0.34, wet ? 0 : d === rival?.s ? d.boost || 0 : turbo.s.boost, dt); if (!wet) d.dig = w; } if (back && q.surf === 7) fx.tyre(k, q.surf, q.x - sf * 0.5, y + 0.15, q.z - cf * 0.5, d.vx * 0.3 - sf * kick - cf * -d.vl * 0.5, d.vz * 0.3 - cf * kick + sf * -d.vl * 0.5, spin * 0.8, d.speed * 0.8, dt);
        if (wet && !back && d.speed > 2.2 && time - lastSplash > 0.5) { lastSplash = time; clods.splash(d.x + sf * 2, y + 0.1, d.z + cf * 2, d.vx, d.vz, d.speed * 1.3, q.surf === 8); sound.splash(d.speed + 3, q.surf === 8); if (q.surf === 5) splashed(d, T); } }
    });
  }
  let last = performance.now();
  function frame(now) {
    if (api.held) return; requestAnimationFrame(frame);
    const raw = (now - last) / 1000; last = now; if (document.hidden) return; if (map.open || film.reading) { if (resized) { resized = false; draw(); } return; }
    const w0 = performance.now(); try { tick(Math.min(0.05, Math.max(0.0005, raw))); } catch (e) { if (api.fault !== e.message) { api.fault = e.message; console.error(e); } } draw();          // (something going wrong in one corner is written down, once; the game goes on)
    tour.frame(raw * 1000); if (PANEL && run.s.mode !== 'title') watch.update(raw, T.world.watch); stats.work += performance.now() - w0; stats.frames++; stats.long = Math.max(stats.long, raw * 1000);
    if (now - stats.t0 > 500) {
      stats.fps = stats.frames * 1000 / (now - stats.t0); stats.ms = stats.work / stats.frames; stats.worst = stats.long; stats.t0 = now; stats.frames = stats.work = stats.long = 0;
      if (now < 5000) slow = 0; else slow = stats.fps < 50 && stats.fps > 8 ? slow + 1 : Math.max(0, slow - 1);
      if (slow >= 4 && ratio > 0.8) { slow = 0; ratio = Math.max(0.8, ratio * 0.84); size(); }
    }
  }

  // for tests and for poking at it from the console
  const api = window.KART = { garage, get opener() { return opener; }, get beeper() { return beeper; }, which: game, enterGame, leaveGame, prefs, bun, gigs, jobs, toss, cab, gigView, gigSound, gigPanel, sky, mini, ruts, donut, combo, tricks, lap, game: run, life, reveal, caps, box, ui, cfg, hooks, d, T, W, drive, props, view, input: input.inp, renderer, stats, get flip() { return getFlip(); }, flipDrive, get shaken() { return getShaken(); }, shakeDrive, ride2: (v) => swap(v), sound, north, flag, NORTH, arena, world, get watch() { return watch; }, lap, visit, motor, turbo, fx, clods, kart, reset, stand, held: false, truck, monster, junk, houses, show, fireworks, valley, boards, get power() { return power; }, get cows() { return cows; }, get brush() { return brush; }, get stream() { return stream; }, menu, back, get water() { return water; }, get mills() { return mills; }, get corn() { return corn; }, get farm() { return farm; }, get barn() { return barn; }, get film() { return film; }, breaks, mend, rebuild, wireSound, timber, dam, beavers, beaverVoice: voice, finding, rival, tricks, climb, rollers, bottle, get trial() { return trial; }, tornado, map, county, gates, tour, goTo, openGrounds, traffic, pets, jets, hoodSound, grounds, ride, swap, rearSteer, tank, tankDrive, tankFx, gun, get vehicle() { return vehicle; },
    get area() { return area; }, get ratio() { return ratio; },
    // run it by hand, frame by frame: hold(), then run(seconds, { steer, gas, brake, hand } or a function of time)
    hold() { api.held = true; }, run(secs, script, fps = 60) { const n = Math.round(secs * fps); for (let i = 0; i < n; i++) { input.inp.script = typeof script === 'function' ? script(i / fps, d) : script; tick(1 / fps); } draw(); return { x: d.x, z: d.z, speed: d.speed, beta: d.beta, air: d.air, surf: d.surf, mud: d.mud }; },
    go() { api.held = false; input.inp.script = null; last = performance.now(); requestAnimationFrame(frame); } };
  reset(W.L.start); north.preload(4, -20, phone ? 60 : 84); surroundings(9); surroundings(9); const sweep = junk.warm(d); await mirrorReady(); await renderer.compileAsync(scene, view.cam); renderer.render(scene, view.cam); sweep(); document.body.classList.add('ready'); if (/[?&]drive/.test(location.search)) run.free(); else run.title();
  requestAnimationFrame((t) => { last = t; frame(t); });
}
// the big arrow: fixed to the view near the top, tipped towards you, turning to point the way home once you need to go
function homeArrow(scene, cam) {
  const s = new THREE.Shape(); s.moveTo(0, 1); s.lineTo(0.8, 0.1); s.lineTo(0.34, 0.1); s.lineTo(0.34, -0.85); s.lineTo(-0.34, -0.85); s.lineTo(-0.34, 0.1); s.lineTo(-0.8, 0.1); s.closePath();
  const make = (depth, grow, color) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: grow, bevelThickness: grow, bevelSegments: 2 }); g.translate(0, 0, -depth / 2); g.rotateX(Math.PI / 2); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false })); };
  const back = make(0.26, 0.15, '#17130c'), under = make(0.2, 0.05, '#c77a08'), top = make(0.02, 0.03, '#ffd02a'); top.position.y = 0.13; back.renderOrder = 90; under.renderOrder = 91; top.renderOrder = 92;
  const a = new THREE.Group(); a.add(back, under, top); a.visible = false; cam.add(a); scene.add(cam); let yaw = null; const f = new THREE.Vector3(), chip = document.getElementById('homeward');
  return (w, d, t, dt) => {
    a.visible = !!w?.show && !document.body.classList.contains('filming'); document.body.classList.toggle('homing', a.visible); if (!a.visible) { yaw = null; return; }
    cam.getWorldDirection(f); const n = Math.hypot(f.x, f.z) || 1, fx = f.x / n, fz = f.z / n, dx = w.x - d.x, dz = w.z - d.z, want = Math.atan2(-dx * fz + dz * fx, -(dx * fx + dz * fz)); if (yaw === null) yaw = want; let q = want - yaw; while (q > Math.PI) q -= Math.PI * 2; while (q < -Math.PI) q += Math.PI * 2; yaw += q * Math.min(1, dt * 9);
    // where it sits: [across, down, size] as parts of the screen; wide, a phone on its side, a phone upright
    const W = innerWidth, H = innerHeight, [ax, ay, as] = W < 560 ? (document.getElementById('order')?.classList.contains('on') ? [0.5, 0.29, 0.052] : [0.27, 0.222, 0.052]) : H < 460 ? [0.685, 0.255, 0.088] : [0.5, 0.155, 0.062], z = 4, k = Math.tan(cam.fov * Math.PI / 360) * z;
    a.position.set((ax * 2 - 1) * k * cam.aspect, (1 - ay * 2) * k, -z); a.scale.setScalar(as * 2 * k * (1 + 0.06 * Math.sin(t * 11))); a.rotation.set(0.98, yaw, 0, 'XYZ'); chip.style.left = `${ax * 100}%`; chip.style.top = `${(ay + as * 0.98) * 100}%`;
  };
}
boot().catch((e) => { console.error(e); const l = $('loading'); l.textContent = `It did not start: ${e.message}`; });
