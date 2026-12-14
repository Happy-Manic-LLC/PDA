// All tunable values live here. config/tuning.json overrides these code defaults.
// The debug panel (Tab) edits T live; "Save as defaults" writes config/tuning.json.

// numbered files of one impact role, in assets/audio/impacts
const imp = (name, n) => Array.from({ length: n }, (_, i) => `impacts/${name}_${String(i + 1).padStart(2, '0')}`);
const mv = (name, n) => Array.from({ length: n }, (_, i) => `movers/${name}_${String(i + 1).padStart(2, '0')}`);
export const SOUND_FILES = {
  pop: ['pop_01', 'pop_02', 'pop_03', 'pop_04', 'pop_05'],
  open: ['open_01', 'open_02', 'open_03', 'open_04'],
  hiss: ['hiss_01', 'hiss_02'],
  clink: ['clink_01', 'clink_02', 'clink_03'],
  clunk: ['clunk_01', 'clunk_02', 'clunk_03'],
  glug: ['glug_01'],
  fizz: ['fizz_loop_01'],
  spray: ['spray_01'],
  burp: ['burp_01', 'burp_02', 'burp_03', 'burp_04', 'burp_05', 'burp_06', 'burp_07', 'burp_08', 'burp_09'],
  heart: ['heart_01', 'heart_02', 'heart_03', 'heart_04'],
  flush: ['flush_01', 'flush_02'],
  pee: ['pee_01', 'pee_02'],
  ricochet: ['ricochet_01', 'ricochet_02'],
  tink: ['glass_01', 'glass_02'],
  run: ['run_01'],
  door: ['door_01'],
  // impacts for the shooting round (assets/audio/impacts), named by what they are
  flick: imp('flick', 8),
  glass: imp('glass', 6),
  metal: imp('metal', 4),
  metal_ping: imp('metal_ping', 1),
  wood: imp('wood', 2),
  crash: imp('crash', 1),
  hit_generic: imp('hit_generic', 1),
  whoosh_hit: imp('whoosh_hit', 3),
  squeak: imp('squeak', 3),
  puncture: imp('puncture', 1),
  tv_on: imp('tv_on', 1),
  tv_off: imp('tv_off', 1),
  tv_static_loop: imp('tv_static_loop', 1),
  // the balloons and army men of a shooting round (assets/audio/movers; a name with its own ending keeps it)
  balloonPop: [...mv('balloon_pop', 5), 'movers/balloon_pop_06.wav'],
  balloonSad: mv('balloon_sad', 2),
  balloonDodge: mv('balloon_dodge', 3),
  balloonUp: mv('balloon_up', 4),
  soldierHit: mv('soldier_hit', 4),
  soldierCall: mv('soldier_call', 2),
  soldierRank: mv('soldier_rank', 2),
};
// roles whose files are not .wav (the burps are the original MP3 downloads, level-matched in the game)
export const FILE_EXT = { balloonPop: 'mp3', balloonSad: 'mp3', balloonDodge: 'mp3', balloonUp: 'mp3', soldierHit: 'mp3', soldierCall: 'mp3', soldierRank: 'mp3', burp: 'mp3', heart: 'mp3', flush: 'mp3', pee: 'mp3', ricochet: 'mp3', tink: 'mp3', run: 'mp3', door: 'mp3' };
export const SYNTH_ROLES = ['punch', 'psst', 'creak', 'hook', 'flip', 'lose', 'win', 'slip', 'coin', 'pack', 'ding', 'steps', 'squirm', 'whoosh', 'boing', 'thud', 'buzz', 'clatter', 'deflate', 'shards', 'clean', 'tap', 'stamp', 'fuse', 'launch', 'boom', 'crackle', 'outside', 'zip', 'twang', 'gurgle', 'bang', 'crumple', 'plastic', 'pet', 'glitch', 'y2k', 'vault', 'doing'];

function soundDefaults() {
  const roles = {};
  for (const [role, files] of Object.entries(SOUND_FILES)) {
    roles[role] = { volume: 0.8, pitchVar: 0.06, files: Object.fromEntries(files.map((f) => [f, true])) };
  }
  for (const r of SYNTH_ROLES) roles[r] = { volume: 0.6, pitchVar: 0.05 };
  roles.pop.volume = 1.6;
  roles.psst.volume = 1.2;
  roles.punch.volume = 1.2;
  roles.hiss.volume = 0.9;
  roles.fizz.volume = 0.35;
  roles.creak.volume = 0.7;
  roles.coin.volume = 0.5;
  roles.burp.volume = 0.9;
  roles.burp.pitchVar = 0.08;
  roles.pack.volume = 0.8;
  roles.ding.volume = 0.7;
  roles.ding.pitchVar = 0.03;
  roles.pop.pitchVar = 0.12;
  roles.heart.volume = 1.0;
  roles.flush.volume = 0.8;
  roles.pee.volume = 0.6;
  roles.steps.volume = 0.8;
  roles.squirm.volume = 0.5;
  roles.ricochet.volume = 0.5;
  roles.run.volume = 0.8;
  roles.run.pitchVar = 0.04;
  roles.door.volume = 0.9;
  roles.door.pitchVar = 0.05;
  roles.tink.volume = 0.7;
  Object.assign(roles.flick, { volume: 0.5, pitchVar: 0.1 });
  roles.glass.volume = 0.55;
  // two of the six are dull and crunchy (most of their sound is below 3 kHz), more like plastic than glass: off unless you tick them
  roles.glass.files['impacts/glass_02'] = false;
  roles.glass.files['impacts/glass_06'] = false;
  roles.metal.volume = 0.6;
  roles.metal_ping.volume = 0.5;
  roles.wood.volume = 0.6;
  roles.crash.volume = 0.6;
  roles.hit_generic.volume = 0.6;
  Object.assign(roles.balloonPop, { volume: 0.9, pitchVar: 0.1 });
  roles.balloonSad.volume = 0.45;
  roles.balloonDodge.volume = 0.6;
  roles.balloonUp.volume = 0.4;
  Object.assign(roles.soldierHit, { volume: 0.6, pitchVar: 0.08 });
  Object.assign(roles.soldierCall, { volume: 0.45, pitchVar: 0.02 });
  Object.assign(roles.soldierRank, { volume: 0.55, pitchVar: 0 });
  roles.whoosh_hit.volume = 0.5;
  roles.squeak.volume = 0.6;
  roles.puncture.volume = 0.7;
  roles.tv_on.volume = 0.6;
  roles.tv_off.volume = 0.6;
  Object.assign(roles.tv_static_loop, { volume: 0.3, pitchVar: 0 });
  roles.clatter.volume = 0.5;
  roles.shards.volume = 0.5;
  roles.clean.volume = 0.7;
  roles.tap.volume = 0.6;
  roles.deflate.volume = 0.6;
  roles.whoosh.volume = 0.5;
  roles.boing.volume = 0.6;
  roles.thud.volume = 0.8;
  roles.heart.pitchVar = 0.02;
  roles.fuse.volume = 0.5;
  roles.launch.volume = 0.75;
  roles.boom.volume = 1.4;          // the loudest thing in the game
  roles.crackle.volume = 0.7;
  roles.outside.volume = 0.5;
  roles.zip.volume = 0.6;
  roles.twang.volume = 0.6;
  roles.gurgle.volume = 0.5;
  return { master: 0.9, openChance: 0, popLayerChance: 0.35, popToneVar: 0.6, popDrive: 1.5, hissLead: 0.07, hissWithPop: true, burpChance: 0.3, fizzSeconds: 4, heartFrom: 120, heartFull: 175, heartMuffle: 0.35, heartPump: 0.2, fullBurpChance: 0.12, fullBurpsPerMin: 1.2, roles };
}

export const DEFAULTS = {
  // the opening ad (new players only, or ?intro): seconds from the click to each line coming down
  intro: {
    line1: 0.15,            // WIN A FIGHTER JET!
    line2: 0.95,            // FOR ONLY 7,000,000 POINTS
    cap: 1.75,              // the cap that says JUST DRINK.
    hold: 2.1,              // seconds the finished ad stays up after the cap starts down, before the game begins by itself
    radio: true,            // the radio comes in as the cap lands (off: it starts after your first bottle, as it used to)
  },
  feel: {
    leverResistance: 1.0,   // how far you drag (fraction of screen height ~0.22 at 1.0) for a full lever
    stiffening: 1.2,        // how much harder it gets near the end of the drag
    popThreshold: 0.82,     // lever amount (0-1) at which the cap lets go
    openerFollow: 16,       // how tightly the opener chases your drag while hooked (lower = laggier, heavier)
    tremor: 1.0,            // opener shake while under tension
    hookTolerance: 46,      // px: how close to the cap edge counts as a hook
    capBend: 1.0,           // how much the cap visibly bends
    settleWobble: 0.6,      // springiness when you let go early (0 = dead stop, 1 = boingy)
    launchForce: 1.0,       // how high and far the cap flies
    capSpin: 1.0,           // tumble speed in the air
    shake: 1.0,             // screen shake on pop
    hitstopMs: 90,          // slowdown duration at the pop
    hitstopScale: 0.12,     // time speed during the slowdown (1 = none)
    openerKick: 0.6,        // how far the opener jumps when the cap gives way
    openerRestAngle: 0.55,  // radians the handle droops toward you when not on the cap
    openerRoll: 0.3,        // resting: roll the face toward you
    openerYaw: 0.75,        // radians the handle points right of straight-at-you
    inspectDistance: 13,    // cm from camera when you hold the cap up to read
    inspectHold: 0,         // seconds before the cap goes back down on its own (0 = wait for click)
    swapSeconds: 0.55,      // next bottle coming up into your hand
    putDownDelay: 0.3,      // seconds the opened bottle stays in your hand after the pop
    putDownSeconds: 0.55,   // how long setting it on the desk takes
    putDownEnergy: 1,       // how big the set-down arc, swing and landing rock are
    gasAt: 0.9,             // how far through the lever (0-1) the seal breaks and gas hisses out
    drinkSeconds: 1.0,      // how long the bottle takes to drain (glug)
    drinkTilt: 0.45,        // how far the bottle tips toward you while drinking (radians)
    tossSeconds: 0.45,      // the empty flying off to the left (into the crate, once there is one)
    packSize: 6,            // bottles per pack
    depositCents: 5,        // paid per empty returned
    dingSpeed: 25,          // cm/s the opener has to be moving to ding the glass when it crosses the bottle
    caffeinePerBottle: 0.15, // caffeine each full bottle adds (heart rate = 68 + 110 x caffeine)
    caffeineHalfLife: 40,   // seconds for the caffeine to halve (a break calms you down)
    jitterStrength: 1.0,    // how much caffeine shakes the opener
    settleTime: 4,          // seconds a shaken bottle takes to settle if you leave it alone
    settleTap: 0.36,        // seconds each tap on the bottle knocks off that wait (0.36 = about 1.5 s of tapping instead of 4 s)
    laundryCents: 150,      // the laundry bill when you leave the bathroom run too late (cents; cash never goes below zero)
    laundryPoints: 300,     // ...the same bill in points, while cash is parked (config/features.json; points never go below zero)
    centPoints: 2,          // while cash is parked, what paid cash pays points instead: this many points a cent (a 5 cent deposit = 10 points)
    jitterErratic: 1,       // how many sudden jerks ride on the shake (0 = smooth tremor only)
    shakeBite: 0.3,         // how much the shake actually gets in your way (1 = all of it); the look stays the same
    heartShowBpm: 125,      // the heart monitor sticker only shows from this heart rate
    packStatsPause: false,  // true: the end-of-pack stats card stops the game until you click on
    fullAt: 6,              // bottles in your belly before the extra burps start
    fullHalfLife: 240,      // seconds for that fullness to halve
    capFling: false,        // old experiment: throw each losing cap the moment you read it (the cap jar rounds replace this)
    throwMinDrag: 15,       // px you have to move while holding before it counts as aiming (less = just a click, put it down)
    flingScatter: 1,        // shaky hands wobble the crosshair (x your caffeine shakes)
    bladderRun: true,       // the bladder run on/off (off: no gauge, no bathroom, just keep drinking)
    bladderPerBottle: 0.06, // how much of your bladder one full bottle fills (0.06 = about 17 bottles to bursting)
    bladderFillRate: 0.006, // how fast what you drank reaches your bladder (per second, sped up by caffeine)
    bladderShowAt: 0.33,    // the gauge only appears once you are this full
    bladderWarn: 0.5,       // from here your leg starts bouncing
    bladderUrgent: 0.8,     // from here: squirming, a red gauge and a flashing RUN button
    legBounce: 1,           // how much the leg bounce moves the view
    hookGrip: 0.2,          // cm: shake bigger than this between hand and bottle and the opener misses the cap (clink)
    printContrast: 1.2,     // how dark and solid the cap ink is (0 = faint, 2 = bold)
    printFlaw: 0.55,        // cap print flaws: rotation, offset, uneven ink, missing dots, smears (0 = perfect)
    fizzVfx: 1.0,           // amount of spray, spritz, foam, vapour and bubbles when it opens
  },
  pop: {                    // the clean pop: your shakes come in pulses, one on every heartbeat; pop the cap in the calm between two beats
    gapLow: 0.55,           // how much of each beat is calm (0-1) when the heart monitor first shows
    gapHigh: 0.38,          // ...and at 200 BPM. The beats also come faster, so the calm gap shrinks from about 0.26 s to 0.11 s
    forgive: 0.03,          // seconds of grace at each end of the shaky part: a pop this close to the calm still counts as clean
    bonusLow: 0.6,          // clean pop bonus when the monitor first shows (0.6 = +60% of the cap's points)
    bonusHigh: 2.5,         // clean pop bonus at 200 BPM
    yankSlip: 10,           // how hard a yank on a beat has to be to slip: lever lengths per second (10 = the whole lever in a tenth of a second; higher = harder to slip)
    calmShake: 0.15,        // how much of the shake is left in the calm gap (0 = dead still, 1 = no pulses at all)
    beatKick: 1,            // size of the jolt both hands get on each beat
    beatVolume: 0.3,        // how loud the heartbeat is whenever the monitor is up, so the beat can always be heard (0-1)
    sloppyFoam: 1.8,        // how much more foam a sloppy pop makes
  },
  round: {
    payScale: 0.22,         // every point a round pays is multiplied by this (1 = the old payouts of 1,000 to 2,700 a round)
    enabled: true,          // losing caps go in the cap jar; with enough in it a SHOOT! target hangs on it that starts a shooting round
    shootMin: 3,            // the fewest caps in the jar that can start a round: the SHOOT! target comes out
    jarMax: 10,             // caps the jar holds (every cap in it is a throw); an upgrade in the catalogue later
    nudgeAfter: 4,          // bottles opened with a full jar before the target swings and the message strip nags
    zoom: 1.45,             // how far the view pushes in on the room for a round
    centerX: 0.6,           // where it pushes in to (fraction of the picture)
    centerY: 0.28,
    sway: 1,                // the crosshair drifts a little even when you're sober (x your shakes on top)
    steadyTime: 0.7,        // seconds of holding the button to steady your hand all the way
    steadyMax: 0.75,        // how much a full steady calms the crosshair (1 = dead still)
    tireAfter: 2.2,         // hold longer than this and your arm gets tired: the shake comes back worse
    reload: 0.35,           // seconds before the next cap is in your hand
    comboStep: 0.5,         // each hit in a row adds this to the points multiplier
    comboMax: 6,            // the multiplier stops growing after this many
    newTargetBonus: 25,     // points for hitting something you haven't hit yet this round
    flyChance: 0.8,         // chance a fly turns up during a round
    flyPoints: 300,         // points for swatting it
    flyLife: 7,             // seconds it buzzes around before leaving
    flySpeed: 1,            // how fast it moves
    shadow: 0.5,            // how dark the soft shadows under the things in the room are (0 = none)
    repair: true,           // everything broken is replaced when the next round starts (each time a step worse: js/damage.js)
  },
  // The room remembers (js/damage.js): replaced things come back worse, and scorch marks, dents and cracks stay.
  damage: {
    wearPay: 0.15,          // each repair step pays this much less (taped once, taped twice, cardboard: x0.85, x0.7, x0.55)
    scorch: 3,              // the bedroom damage meter (percent) goes up this much for a rocket's scorch mark
    crack: 1.5,             // ... a new crack (a rocket, or a hard hit: let go in the power zone, or the slingshot)
    grow: 0.4,              // ... a crack growing (any cap that lands near one)
    dent: 0.25,             // ... a dent (a cap that lands on the wall, the floor or the desk)
    cardboard: 4,           // ... a thing that has come back as cardboard
    maxScorch: 14,          // the most marks of each kind drawn: past this a new one darkens or grows the nearest
    maxCracks: 14,
    maxDents: 40,
    hole: 0.06,             // ... a hole (a RAPID CAPPER cap through paper or plaster)
    chip: 0.04,             // ... a paint chip knocked off a thing
    stain: 1.2,             // ... a sticky stain (a SODA GRENADE's foam)
    stripe: 2,              // ... a soda stripe across the wall (a MINT-O GEYSER)
    maxHoles: 160, maxChips: 120, maxGlass: 30, maxStains: 16, maxStripes: 10,
    flushMs: 120,           // a burst of new marks is sent to the screen at most this often (milliseconds)
    noteU: 0.4,             // where Mom tapes her note, on the picture (the door is off the picture: so on the poster wall)
    noteV: 0.06,
    noteHold: 4.5,          // seconds the note stays up
  },
  // the moving targets in a shooting round: balloons, paper airplanes, parachute army men (js/movers.js, config/movers.json)
  movers: {
    enabled: true,          // off = rounds have only the standing targets and the fly
    maxWaves: 2,            // the most waves a round gets
    secondWaveFrom: 3,      // rounds before this one get a single wave
    firstWave: 1.5,         // seconds into the round before the first wave
    waveGap: 5,             // seconds between two waves
    size: 1,                // how big they are drawn (and how easy to hit)
    speed: 1,               // how fast they move
    life: 11,               // seconds a balloon hangs about before it floats off
    maxBalloons: 6,         // the most balloons up at once
    maxBalloonsPhone: 4,    // ...on a phone
    happy: 60,              // points: the happy balloon (the easy one)
    sad: 120,               // ...the sad one
    smug: 110,              // ...the smug one (it dodges your first shot)
    nervous: 90,            // ...the nervous one
    asleep: 70,             // ...the sleeper
    saying: 70,             // ...one with a saying on it
    plane: 280,             // ...a paper airplane
    // the parachute army men, by rank: points for one, how often that rank drops in (against the others), its size and
    // how fast it comes down (against a private's). Privates are common, slow and pay the least; captains are rare.
    ranks: {
      private: { points: 90, often: 10, size: 1, speed: 1 },
      corporal: { points: 110, often: 6, size: 0.95, speed: 1.1 },
      sergeant: { points: 135, often: 4, size: 0.9, speed: 1.2 },
      lieutenant: { points: 165, often: 2.5, size: 0.86, speed: 1.32 },
      captain: { points: 200, often: 1.5, size: 0.82, speed: 1.45 },
    },
    soldierSize: 0.2,       // how tall a private is, canopy and all, as a part of the screen's height
    multiBonus: 40,         // extra points for each one after the first popped by the same cap
    roundMax: 2200,         // the most the moving targets pay in one round (in the same points as above); past it each pays 1
    deskV: 0.8,             // how far down the frame the desk's edge is: where army men land and scraps fall to
  },
  scene: {
    blurAmount: 16,         // px radius of blur at the top of the room
    blurStart: 0.18,        // height (0 = bottom, 1 = top) where blur starts
    blurFull: 0.62,         // height where blur reaches full strength
    backdropBrightness: 0.92,
    inspectDim: 0.6,        // backdrop brightness multiplier while reading a cap
    exposure: 1.0,
    fov: 34,
    camHeight: 33,
    camDistance: 46,
    lookHeight: 13.2,
    heldX: -3.5,            // where your left hand holds the bottle (cm)
    heldY: -1.8,
    heldZ: 13,
    heldTilt: 9,            // degrees the top leans toward your right hand
    heldLean: 6,            // degrees the top leans toward you
    putDownMinX: -19,       // the area (cm) your left hand sets opened bottles down in
    putDownMaxX: -9,
    putDownMinZ: -13,
    putDownMaxZ: -3,
    keyLight: 3.2,
    rimLight: 4.0,
    fillLight: 0.5,
    frontLight: 2.4,        // a soft light from where you sit, on the labels facing you (the key is behind the bottle)
    envIntensity: 0.9,
    liquidGlow: 0.55,
    condensation: 1.0,
    glassHighlights: 1.0,
    shadowOpacity: 0.45,
    cherryBounce: 0.35,
  },
  labels: {                 // the label art on a bottle (a kit per bottle type, see tools/import-kits.html) and how a new bottle arrives
    frontWrap: 120,         // degrees the front label wraps round the body (it keeps its own proportions, so this sets its size)
    frontY: 9.6,            // cm up the bottle: the middle of the front label (40% of the bottle's height; its top shows at the bottom of the cap view, so the hint bars sit at the bottom right)
    frontMaxH: 10,          // cm: the tallest the front label may be; a taller one is made narrower instead of squashed
    frontWideMax: 220,      // degrees: a label wider than it is tall is made as tall as a usual one and wraps further round, but no further than this
    neckH: 1.8,             // cm: the tallest the neck label may be (its width follows from its proportions)
    neckWrap: 160,          // degrees: the furthest the neck label may wrap round; a wider one is made smaller so its name stays on the side you see
    neckY: 20.4,           // cm up the bottle: the middle of the neck label (the opener works above about 22)
    stickerSize: 2.3,       // cm across: the round LOOK UNDER CAP sticker, slapped over the front label's top right corner
    stickerIn: 0.9,         // cm its middle is in from the label's right edge (0 = on the edge, negative = out past it)
    stickerDown: 0.5,       // cm its middle is below the label's top edge (0 = on the edge, negative = above it)
    stickerTilt: -12,       // degrees it is turned
    capPrint: 1.1,          // cm: radius of the brand's print on top of the cap
    arriveHold: 0.7,        // seconds a new bottle is shown whole before it comes to the cap view (0 = straight to the cap view)
    arriveFirst: 1.3,       // extra seconds the first time a brand turns up (its name is shown)
    arriveEase: 0.5,        // seconds the move from the whole-bottle view to the cap view takes
    showX: -3.5,            // where the bottle is in the whole-bottle view (cm): sideways,
    showY: -0.8,            // up (low enough that the cap stays under the notice slot at the top of the screen),
    showZ: -5,              // and toward you (smaller = further off, so more of it fits)
    showLean: 2,            // degrees the top leans toward you there
    showTilt: 4,            // degrees the top leans to your right there
  },
  rules: {                  // the bottles that open differently (the "rule" of a type in config/bottles.json)
    warmSettle: 2.5,        // a warm bottle takes this many times longer to settle if you leave it alone...
    warmTap: 2,             // ...and each tap on it knocks off this many times as much as on a shaken one (so tapping plainly hurries it)
    rustyLevers: 2,         // levers a rusty cap takes: all but the last only bend it
    grandpaPerk: 2,         // after a GRANDPA'S ORIGINAL, this many bottles start with the opener's handle standing up (his song)
    perkAngle: 0.85,        // how far up it stands (radians above level)
    rustyStiff: 1.25,       // how much further you drag to lever a rusty cap (1 = the same as any cap)
    rustyBend: 0.3,         // how bent the cap stays after a lever that did not open it (0-0.6)
    // a bottle opened by hand (tool "hand" in config/bottles.json: the twist-offs): press on the cap, turn it in circles
    handTurns: 1.5,         // counter-clockwise turns it takes to get the cap off
    handSlip: 3,            // turns a second: any faster and the hand slips off the cap...
    handHeart: 0.3,         // ...and a racing, shaking heart lowers that by up to this share (0 = the heart does not matter)
    arrowsSize: 1.7,        // the curved arrows lying round the cap that show which way to turn it: their radius, in cap radii
    arrowsSpin: 1,          // how fast they creep round while they wait for you (0 = still)
    handReach: 3.2,         // with a mouse, a press counts as on the cap within this many cap radii of its middle (a finger: anywhere)
  },
  // a stamp (achievement) earned: it slams down mid-screen, then shrinks away into the STAMPS button
  stamps: {
    hold: 1.5,              // seconds it sits there before it goes
    size: 1,                // how big it is (1 = the usual size)
    y: 0.36,                // where its middle is, down the screen (0 = top, 1 = bottom)
    shake: 0.3,             // screen shake as it lands
    afterPop: 0.9,          // seconds after a pop before one may land (so the pop's own verdict is read first)
  },
  // the prize catalogue on the desk, and the parcels it sends (items and prices: config/catalogue.json)
  catalogue: {
    delay: 3,               // a parcel turns up this many bottles after you order ("allow 6 to 8 weeks")
    parcelX: 0.775,         // where a parcel lands on the desk, across the room picture (0 = left edge, 1 = right)...
    parcelY: 0.86,          // ...and down it (the bottom of the box)
    parcelSize: 1,          // how big the parcel is
    // the small flash that says you can afford something: it sits on the catalogue's near left corner, out of the way
    markX: 0.262,           // across the room picture (0 = left edge, 1 = right)...
    markY: 0.79,            // ...and down it
    markSize: 1,            // how big it is
    flyerX: 0.79, flyerY: 0.7, flyerSize: 1,     // the grocery flyer on the desk (once you own a weapon): where on the room picture, and how big
    // the "click to open" tip: only once the mouse has rested on the catalogue this long (seconds)...
    tipDelay: 1.2,
    tipOpens: 2,            // ...and not at all once you have opened the catalogue this many times (0 = no tip, ever)
    clickMs: 450,           // a click on the desk catalogue opens it only if the button comes up again within this long (ms)...
    clickMove: 12,          // ...and the mouse moved less than this (pixels at the picture's own size): a missed lever is not a click
    // the four corners of the catalogue lying on the desk, in the room picture (0-1 across, 0-1 down):
    // far left, far right, near right, near left. A click inside opens it.
    quad: [[0.344, 0.578], [0.713, 0.573], [0.754, 0.891], [0.2225, 0.807]],
  },
  // what the catalogue's prizes do (which prize does what: config/catalogue.json)
  tapes: {
    bottles: 10,            // open this many bottles of a brand and its cassette single is yours
    capPoints: 250,         // the cassette cap pays this instead once you own every cassette
    pile: false,            // the cassettes you own lie by the boom box too (off: they are only counted on the RADIO button)
    pileX: -0.012,          // the cassettes by the boom box: across from its left edge (of the room picture's width)
    pileY: -0.012,          // ...and down from its bottom edge (of the picture's height)
    pileSize: 0.5,          // ...and how big they are
  },
  prizes: {
    ballCalm: 0.07,         // stress ball: caffeine one squeeze takes off (0.07 = about 8 BPM)
    ballCooldown: 40,       // ...and how long it rests before the next squeeze works (seconds)
    braceWindow: 1.15,      // wrist brace: the calm gap between heartbeats is this many times as wide
    fortuneRight: 0.67,     // fortune ball: how often its hint is true (0.5 = a coin toss, 1 = always)
    fortuneMom: 0.12,       // fortune ball: how often it says ASK YOUR MOM (no hint at all)
    antacidMin: 1,          // antacids: you must be at least this full (in bottles) for one to be worth taking
    petPeckish: 6,          // digital pet: bottles without a losing cap before it is peckish (polite chirps; it still pays)
    petHungry: 12,          // ...before it is hungry (ruder noises, and the points stop)
    petDying: 18,           // ...before it "dies" (it is acting)
    petSulk: 3,             // ...fed back from that, it sulks for this many bottles: no points
    petPay: 15,             // ...fed or peckish, it adds this many points to every cap you read
    petNag: 14,             // ...how often a hungry pet makes a noise (seconds; a peckish one waits twice as long)
    petQuiet: 4,            // ...and never sooner than this after its last noise (seconds)
    slingSway: 0.6,         // slingshot: the crosshair wanders this much (1 = as without it)
    slingSpeed: 0.65,       // ...the cap takes this much of the usual time to get there
    slingPoints: 1.2,       // ...and every hit pays this many times as much
    slingDraw: 0.6,         // ...the power zone starts this much sooner (x the time it takes to steady your hand)
    slingHold: 1.7,         // ...and lasts this much longer before your arm tires: together a zone about twice as wide
    hoopPoints: 1500,       // hoop: round points for a cap through it (before the round payout scale, like the targets)
    hoopAgain: 0.2,         // ...a second one in the same round pays this much of that
    hoopRadius: 0.028,      // ...how big the hole is, as a fraction of the picture's height
    rocketRadius: 0.12,     // bottle rocket: everything within this far of where it lands is hit (fraction of the picture's height)
    rocketBig: 1.4,         // ...BLAST-OFF, the first of the three, reaches this many times as far
    rocketShake: 1,         // ...how hard the screen shakes when one goes off (0 = not at all; the player's own Screen shake setting still applies)
    rocketFlash: 0.8,       // ...how bright the flash is (0 = none, which also switches off the flicker of the room lights after it)
    rocketSlowMs: 260,      // ...the slowdown as it goes off: how long (milliseconds, 0 = none)
    rocketSlow: 0.16,       // ...and how slow (1 = full speed)
    rocketChain: 0.25,      // ...every extra thing one blast destroys adds this much to each thing's own points, not its bonuses (0.25 = +25% each, up to 8)
    rocketOutside: 0.8,     // ...how often something outside reacts (a car alarm, a dog)
  },
  // the BACKYARD ARSENAL (js/arsenal.js): the RAPID CAPPER, the SODA GRENADE and the MINT-O GEYSER, and what the
  // grocery flyer charges for what they use up (js/grocery.js)
  arms: {
    capperRate: 6,          // RAPID CAPPER: caps a second while you hold
    capperPay: 0.2,         // ...each cap pays this much of what a flicked cap would
    capperLoad: 100,        // ...the caps it comes loaded with each round (its own: the jar's are left for throwing)
    capperIdle: 8,          // ...once the jar is empty, the round ends after this many seconds without firing it
    capperBreak: 4,         // ...this many of its caps break a thing
    capperShake: 0.35,      // ...how much everything near a hit rattles (fraction of the picture's height it reaches: x 0.1)
    capperSpread: 0.012,    // ...how far its caps scatter round the crosshair (fraction of the screen's height)
    bandRounds: 5,          // a pack of RUBBER BANDS lasts this many rounds
    grenadeRadius: 0.11,    // SODA GRENADE: how far the foam reaches (fraction of the picture's height), for a bottle shaken to the full
    grenadeMin: 0.55,       // ...a bottle that had nearly settled blows this much of that
    grenadeArc: 0.22,       // ...how high its arc goes (fraction of the screen's height)
    grenadeTime: 0.85,      // ...seconds in the air
    foamPay: 2,             // ...foamed things pay this many times as much for the rest of the round
    keepMax: 3,             // ...shaken bottles the backpack holds
    geyserTime: 0.75,       // MINT-O GEYSER: seconds in the air
    geyserWobble: 0.035,    // ...how much it wobbles and veers (fraction of the screen's height)
    geyserReach: 0.06,      // ...things this close to where it hits are knocked off (fraction of the picture's height)
    geyserSweep: 0.11,      // ...and it skids on along a shelf this far, knocking off what it meets (fraction of the picture's width)
    geyserPay: 1.3,         // ...each thing knocked off pays this many times what it is worth
    floorV: 0.47,           // where knocked-off things land: how far down the picture the floor is (0 = top)
    floorSpread: 0.035,     // ...give or take this much
    priceBands: 60,         // grocery flyer prices (cents): RUBBER BANDS (a pack)
    priceTape: 25,          // ...DUCT TAPE (a roll)
    priceMint: 45,          // ...MINT-O (a roll of 3)
  },
  // the flush: in the bathroom you pull the handle down yourself
  flush: {
    catchDeg: 60,           // how far down the handle has to turn before it catches (degrees)
    nagAfter: 4,            // seconds with no flush before the small note ("...you gonna flush?")
    cardAfter: 1.7,         // seconds from the flush to the run's card (a second pull in that time only gurgles)
    jamHold: 2.6,           // a TOO LATE run: how long the jammed handle is shown before the card
    size: 1.35,             // how big the handle is
  },
  // phones and touch screens (js/touch.js)
  touch: {
    hudMin: 8.2,            // px: on a small screen the HUD is drawn bigger, so that its text unit is at least this many pixels...
    hudMax: 1.35,           // ...but never more than this many times its usual size (1 = never bigger)
    hookPx: 30,             // px: a finger catches the cap's edge from at least this far (a mouse uses Hook tolerance alone)
    gripPx: 34,             // px: how near the opener's handle a finger has to land to take it
    drinkX: 0,              // where the bottle is drunk on a phone: across (0 = the middle of the screen; with a mouse it stays left)
    drinkY: 6,              //   how high it is lifted
    drinkZ: 6,              //   how far toward you it comes
    drinkLift: 0.34,        //   seconds to get there
    aimPush: true,          // shooting rounds: the thumb slides toward the target and the crosshair runs ahead of it (off: pull back like a slingshot, the crosshair goes the other way)
    aimGain: 2.3,           // ...how far the crosshair moves for each bit the thumb slides
    aimRestY: 0.7,          // ...where the crosshair waits before the thumb moves, down the screen (0 = top, 1 = bottom)
    aimLead: 0.2,           // ...and it never starts closer above the thumb than this (share of the screen's height), so a thumb that lands high does not cover it
    minPull: 0.04,          // ...how far the thumb must slide for letting go to be a throw (share of the screen's height)
    liftMs: 70,             // ...the throw goes where the thumb was this long before it lifted (ms): a thumb twitches as it comes off the glass (0 = where it was at the very end)
    capRide: true,          // ...the cap in your hand (or the slingshot) rides with the thumb while it aims, instead of staying at the bottom of the screen
    capLift: 0.14,          // ...and sits this far above the thumb, so the thumb does not cover it (share of the screen's height)
    thumbRing: 6,           // ...the ring drawn round the thumb while it aims, and round the cap before the first throw: how wide (0 = none round the cap)
    handX: 0.68,            // ...where the throwing hand (or the slingshot) stands, across: clear of the thumb in the corner
    roundSize: 1.3,         // ...how much bigger the slingshot and the dotted arc are drawn on a phone
    aimRing: 5.2,           // ...the power gauge as a ring around the crosshair: how wide (0 = none)
    gaugeSize: 1.5,         // ...the power bar: how much bigger, and
    gaugeY: 0.74,           //    where its foot is, down the screen (it stands on the side your finger is not on)
    // the popped cap, on a phone (a cap drawn to scale there is a few millimetres across):
    capSize: 1.45,          // how much bigger it is drawn once it is off the bottle
    capGlow: 6.5,           // the slow light that beats on it while it lies on the desk: how wide (0 = none; any touch screen)
    capTap: 40,             // px: how near it a finger has to land to pick it up
    capClear: 20,           // px: it lands at least this far from stickers, toys, the backpack, the jar and the bottle
    capOffMag: 3,           // how much it would rather land off the magazine (0 = does not care)
    readDistance: 11,       // cm from the camera when you hold it up to read (with a mouse: Read distance)
    readDim: 0.3,           // how dark the room goes behind it then (with a mouse: Dim while reading)
    readFade: 0.2,          // ...and how much of the desk things (toys, jar, backpack, stickers) still shows
    capInk: 1.6,            // how bold the print under the cap is there (never fainter than Cap print contrast)
    // where the things on the desk stand on the smallest phone, when the HUD is at its biggest (in between, in between):
    toysX: 0.772, toysGap: 0.0635, toysY: 0.87,  // the toy row on the smallest phone: 44 pixels from one toy to the next
    jarX: 0.9, jarY: 0.76, jarSize: 1.3,         // the jar: at the right, clear of the stage and of the buttons under the points
    toySize: 1.3,                              // the toys (the pet, the 8 ball...) on a phone: how much bigger
    bodyCard: 0.97,                            // the body card (bladder, heart, RUN!) on a phone: how big (1 = as on a computer)
    orderSize: 1.45,                           // the ORDER NOW flash on a phone: how much bigger
    flyerX: 0.245, flyerY: 0.585, flyerSize: 1.2,     // the grocery flyer on a phone on its side: left of the stage, beside the RUN! button
    moverSize: 1.35,                           // balloons, army men, planes and the fly in a round on a phone: how much bigger
    jarAside: false,                           // (it used to step out of the way of the bottle in your hand: it no longer stands there)
    bagX: 0.105, bagSize: 0.8,                 // the backpack: the bottom left corner
  },
  // A phone held upright (js/main.js: resize, updateCamera, updateRound; index.html: html.upright). The same room,
  // desk, paper and stage, laid out for a tall screen. Sideways is as it always was.
  upright: {
    bottle: 1.05,           // the bottle, against how big it is on the same phone held sideways
    lookUp: -8.5,           // moves the view up or down so the cap sits in the upper middle (cm; down the screen is less)
    deskU: 0.5,             // the room picture fills the screen's height and is cropped at the sides: across the picture, the middle of what shows
    aim: 'turn',            // shooting rounds: 'turn' (the view turns toward where you aim), 'look' (drag the top of the screen to
                            // look round, pull back at the bottom to throw) or 'tilt' (tilt the phone to look round)
    lookZone: 0.66,         // 'look': a finger that comes down above this share of the screen's height looks round; below it, it aims
    lookGain: 1,            // 'look': how far the room moves for each bit the finger drags (1 = it stays under the finger)
    turnEdge: 0.3,          // 'turn': the view turns once the crosshair is this near the edge (share of the screen's width)...
    turnSpeed: 1.6,         //   ...this fast (screens a second, at the very edge)
    tiltRange: 22,          // 'tilt': degrees of tilt from one end of the room to the other, each way from where you held it
    tiltSmooth: 8,          //   how quickly the view follows the tilt (higher = quicker, and twitchier)
    arrows: true,           // an arrow at the edge for a moving target (or the fly) that is off the screen
    turnHold: 0.7,          // seconds a round waits while the screen turns round
    shake: 0.5,             // how much of the caffeine shake shows on the bottle and the opener
    legBounce: 0.45,        // how much the bouncing leg (past the bladder warning) moves the view
    bounceHz: 0.6,          // and how fast, against sideways
    // where things stand on an upright phone (fractions of the screen: across, down). The bottom edge is the button
    // row; above it the backpack (left corner), the jar (right corner), and the toys and winning caps between them.
    stage: { x0: 0.16, y0: 0.205, x1: 0.84, y1: 0.775 },
    stageShort: { x0: 0.16, y0: 0.27, x1: 0.84, y1: 0.75 },     // (a phone not much taller than it is wide doubled, like 375 × 667: the top row takes more of it)   // the stage: the bottle, the cap held up, the six-pack, the receipt
    toysX: 0.27, toysGap: 0.1, toysY: 0.862, toySize: 1.05,
    jarX: 0.885, jarY: 0.885, jarSize: 0.62,      // (in the row above the buttons, at its right end)
    flyerX: 0.935, flyerY: 0.715, flyerSize: 1.2,     // the grocery flyer: poking in from the right edge, low, under the opener and clear of a cap being read
    bagX: 0.1, bagSize: 0.56, bagPeek: 0.6, bagFan: 2.75,     // bagFan: how big the things are when it is open, against the bag
    capRow: { x: 0.6, y: 0.885, gap: 0.062, size: 0.62, max: 2 },
  },
  // how much is drawn when the frame rate drops (js/main.js: updateQuality)
  perf: {
    auto: 'phones',         // who gets it: 'phones' (touch screens only), 'always' or 'off'
    minFps: 50,             // below this for about four seconds, one step down
  },
  // Screen layout (UI pass 1). Everything on screen is the room, the desk or the paper. The stage is the middle of the
  // desk: one thing is on it at a time (the bottle and opener, the cap held up, the pack receipt, or the six-pack).
  // Nothing from the paper layer lies over it and no desk thing rests in it. All of it is in fractions of the picture
  // (0 = left or top edge, 1 = right or bottom). Tab > Screen layout shows the boxes.
  ui: {
    stage: { x0: 0.31, y0: 0.135, x1: 0.69, y1: 0.9 },        // the stage on a computer
    stagePhone: { x0: 0.3, y0: 0.15, x1: 0.745, y1: 0.87 },   // ...and on a phone held sideways (wider to the right: the opener's handle lies there)
    paper: 0.75,            // how big the paper is on a computer (1 = as big as before this pass)
    paperPhone: 0.9,        // ...and on a phone (there it is also made bigger by Touch > hudMin, to stay readable)
    letters: 1,             // the FIGHTER JET strip under the points (1 = as big as before); it grows for a moment on a new letter
    buttons: 1.35,          // the four buttons under the cash, against the rest of the paper (1 = the same scale)
    buttonsPhone: 1.5,
    capDim: 0.72,           // how much of the paper's brightness is left while a cap is held up to read
    packShow: 1.6,          // seconds a new six-pack stands on the stage when there is nothing to choose in it
    packSize: 1.85,         // how big the six-pack is on the stage
    receiptSize: 1,         // how big the pack receipt is
    capRow: { x: 0.232, y: 0.945, gap: 0.0225, size: 0.46, max: 4 },          // winning caps: where the row starts, the step, how big (1 = full size), how many
    capRowPhone: { x: 0.215, y: 0.93, gap: 0.031, size: 0.5, max: 3 },
    openerRest: { x: 0.085, y: -0.06, angle: 1.25 },   // where the opener waits when the mouse is away: its head this far right of the cap's rim and this far below it (fractions of the picture), its handle hanging down by this angle (radians)
    boxes: false,           // draw the stage and every item's box; a red box overlaps something it should not
  },
  // the toys (the things you click: stress ball, pet, fortune ball, headphones) stand in one row at the right front of
  // the desk, below the jar. Any prize with "desk": 1 in its place (config/catalogue.json) is one of them.
  toys: {
    x: 0.784,               // where the first one stands, across the view (0 = left edge, 1 = right)
    y: 0.92,                // ...and down it (the middle of the toy)
    gap: 0.053,             // from one toy to the next
    stagger: 0,             // every other toy stands this much further back (0 = one straight row)
    size: 0.86,             // how big they all are
  },
  // the cap jar: a glass jar on the desk, at the right, that fills with the losing caps
  jar: {
    x: 0.905,               // where it stands, across the view
    y: 0.7,                 // ...and down it (the bottom of the jar)
    size: 1.3,
  },
  // the backpack holds what you use up and what is simply working: rockets, antacids, the bucket, the slingshot, the
  // wrist brace. It stands below the bottom edge of the view, by your chair, with only its top showing and the zip
  // open a little.
  bag: {
    x: 0.052,               // where it is, across the bottom of the view (0 = left edge, 1 = right): the bottom left corner
    peek: 0.45,             // how much of it shows above the bottom edge (0.42 = the top 42%; 1 = all of it)
    size: 1.06,             // how big it is (the fan of things grows with it)
  },
  // the cap writer: someone at the bottling plant writes every cap (the lines: config/capwriter.json; the rest: js/capwriter.js)
  writer: {
    act2: 25,               // bottles opened ever at which act 2 (the jabs) starts...
    act3: 80,               // ...act 3 (the confessions)...
    act4: 200,              // ...and act 4 (the tip-off)
    earlyBottles: 30,       // for this many bottles of a new save no cap text comes twice in a row...
    earlyPdaGap: 3,         // ...and PLEASE DRINK AGAIN needs this many other caps between two of it (3 = one cap in four at most)
    share1: 0.5,            // the share of losing caps the writer takes in act 1, once the opening run is over (0.5 = 1 in 2)...
    share2: 0.33,           // ...in act 2...
    share3: 0.5,            // ...in act 3...
    share4: 0.5,            // ...and in act 4
    episodeShare: 0.9,      // ...and during an episode (nearly every one)
    beatMin: 6,             // a story beat comes after at least this many losing caps...
    beatMax: 10,            // ...and at most this many
    dareEvery: 12,          // a dare about every so many bottles (12 = two six-packs)
    dareBonus: 150,         // points for winning one
    escapeChance: 0.12,     // acts 3 and 4: how often the writer's words turn up off the cap, each time there is a chance to
    escapeSeconds: 2.6,     // ...and for how long
    print: 1,               // how much the print changes with the writer's state (0 = not at all)
    teasers: true,          // caps that hint at things that are not in the game yet
    rivalFrom: 0.05,        // the cap writer feels threatened by DIOKO-KOLA: once you have opened one, the chance a losing cap is one of those lines...
    rivalPer: 0.01,         // ...plus this much for every DIOKO-KOLA opened ever...
    rivalMax: 0.3,          // ...up to this
  },
  // DIOKO-KOLA, the bubble gum kola written by a machine (its words: config/dioko.json; what it does: js/main.js)
  dioko: {
    fakeWins: 0.2,          // share of its losing caps that print a hallucinated win instead (0.2 = 1 in 5 losers, about 1 in 6 of all its caps)
    settle: 1.2,            // seconds a DIOKO-KOLA win shows (real or not) before the print glitches and settles
    glitch: 0.6,            // seconds the glitch lasts
    apology: 5,             // points a fake win pays, as an apology
    machine: 0.45,          // share of its losing caps the cap writer leaves alone that the machine writes itself (clean print, signed - DIOKO)
    pickChance: 0.25,       // you pick another bottle while a DIOKO-KOLA is in the pack: the chance it slides into your hand instead (once a pack, never the last bottle)
    y2k: 0.025,             // chance a DIOKO-KOLA open flickers the cash display to 00/00/00 (0.025 = 1 in 40)
    y2kSeconds: 3,          // ...for this long
  },
  // the Display Vault: the bottle showcase behind the VAULT button (js/vault.js, js/vaultview.js; words in config/vault.json)
  vault: {
    errorOdds: 150,         // one bottle in this many is its brand's factory error (rolled as the six-pack is dealt)
    silverClean: 10,        // clean opens of a brand (no slip, no foam-over) that polish its slot to silver
    weldLevers: 3,          // levers a welded-on cap takes (EZ TWIST's factory error)
    spin: 0.35,             // the turntable's slow spin (radians a second)
    spinEase: 1.6,          // how quickly the turntable gets up to its slow spin (higher = quicker)
    dragSpin: 1,            // how far a drag turns the bottle (it turns any way: round, over, upside down)
    settle: 4,              // seconds after you let go of it before the bottle stands itself back up on the turntable
    lift: 1.2,              // cm it is lifted off the turntable while it is turned about
    frontLight: 1,          // the soft light from where you stand, on the label facing you (1 = as set for each display)
    camFar: 100,            // how far back the camera stands to show the whole display (a phone held tall: a little further)
    fov: 36,                // the camera's field of view (degrees): wider shows more of the room round the bottle
    zoomNear: 24,           // zoomed all the way in: how far the camera is from the label (the whole bottle is about 85 away)
    radioDuck: 0.15,        // the radio's level while the vault is open (1 = as usual)
    jingle: 0.55,           // how loud the selected brand's jingle plays (against the radio at full)
    jingleGap: 4,           // seconds of quiet between one play of the jingle and the next
    music: 0.5,             // how loud each display's own music is
    gleamEvery: 5,          // seconds between the gleams that sweep across a gold one
    guideRate: 0.86,        // the audio guide's reading speed (1 = the voice's usual)
    guidePitch: 0.72,       // ...and its pitch
  },
  // the radio: music from the boom box in the room, under everything else (files: assets/audio/radio, see tools/import-radio.mjs)
  radio: {
    volume: 0.3,            // how loud the radio is at the desk, against the other sounds (the player's own slider multiplies this)
    songChance: 0.2,        // how often the next music item is a full song with vocals (0.2 = about one in five; the rest are instrumentals)
    playsMin: 3,            // an instrumental loops this many times per play, at least...
    playsMax: 4,            // ...and at most
    brandGap: 180,          // seconds: open a brand that has a jingle and its jingle is the next ad break, at most this often
    identChance: 0.5,       // chance a break also plays a station ident (when there are any)
    staticLen: 0.35,        // seconds of static between items (0 = none)
    staticLevel: 1,         // how loud that static is
    roundMatch: 'action',   // instrumentals with this in their file name play during shooting rounds; the others while you open bottles
    low: 330,               // the small speaker: nothing below this (Hz)...
    high: 3600,             // ...and nothing above this
    reverb: 0.22,           // how much of the room is on it
    pan: 0.8,               // how far to its side of the room it sits (0 = dead centre)
    duckPop: 0.3,           // the radio dips to this on a pop (1 = no dip)
    duckReveal: 0.55,       // ...and to this when a cap is read
    duckHold: 0.55,         // seconds the dip lasts
    duckBack: 0.9,          // seconds it takes to come back up
    roundBoost: 1.35,       // shooting round: louder by this much
    roundLow: 150,          // shooting round: the speaker opens down to this (Hz)
    roundHigh: 8000,        // ...and up to this
    awayVolume: 0.45,       // bathroom run: how much gets through the door
    awayCut: 380,           // bathroom run: nothing above this (Hz)
    phonesLevel: 1.1,       // headphones (a catalogue prize): the clear sound's level (1 = the file as it is; 1.1 measures as loud as the speaker)
    phonesRoom: 0.7,        // headphones: how much of the room tone still gets in
    // On a phone (its own speaker plays no bass, so the two sounds need telling apart in what it does play):
    phoneTop: 0.64,         // the small speaker's top comes down to this share of "nothing above" (3600 Hz -> 2300; a round's 8000 -> 5100)
    phoneReverb: 0.4,       // how much of the room is on the speaker there
    phoneSpeaker: 0.8,      // the speaker's level there (1 = as on a computer)
    phonePhones: 1.6,       // headphones: the clear sound's level there (in place of 1.1 above; measures 1.5 to 4.5 dB louder than the speaker through a small speaker)
    phoneAir: 4,            // headphones: lift above 3 kHz there (dB; 0 = none)
    phoneWide: 0.6,         // headphones: wider stereo there (0 = as the file is; 1 = the sides twice as strong)
    brokenLow: 800,         // a destroyed boom box: thin, nothing below this (Hz)...
    brokenHigh: 2300,       // ...or above this
    warble: 1,              // a destroyed boom box: how much the pitch wobbles
    files: {},              // files switched off on the Sound page, as 'folder/file.mp3': false
  },
  // the room tone under everything: a quiet suburban afternoon (made in code unless there are files in assets/audio/ambience)
  ambience: {
    volume: 0.5,            // the whole room tone
    birds: 1,               // birds outside the window
    birdsPerMin: 12,        // about how many bird calls a minute
    mower: 0.7,             // the lawnmower a few gardens away
    mowerEvery: 4,          // ...it starts up about this often (minutes of quiet between; 0 = it never stops)
    mowerFor: 55,           // ...and runs for about this long each time (seconds)
    fridge: 0.35,           // the mini fridge's hum
    air: 1,                 // the soft rumble of the room itself
    awayVolume: 0.3,        // how much of it you hear from the bathroom
  },
  sound: soundDefaults(),
};

export const T = structuredClone(DEFAULTS);

function deepMerge(target, src) {
  for (const k of Object.keys(src || {})) {
    const v = src[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object') deepMerge(target[k], v);
    else target[k] = v;
  }
  return target;
}

export async function loadTuning() {
  try {
    const r = await fetch('config/tuning.json', { cache: 'no-store' });
    if (r.ok) deepMerge(T, await r.json());
  } catch (e) { console.warn('No tuning.json, using code defaults', e); }
  try {
    const local = localStorage.getItem('pda-tuning');
    if (local && !location.hostname.match(/^(localhost|127\.)/)) deepMerge(T, JSON.parse(local));
  } catch {}
}

export async function saveTuning() {
  const json = JSON.stringify(T, null, 2);
  try {
    const r = await fetch('api/save-tuning', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: json });
    if (r.ok) return 'Saved to config/tuning.json';
  } catch {}
  // Hosted (GitHub Pages): keep in this browser and download the file.
  localStorage.setItem('pda-tuning', json);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = 'tuning.json';
  a.click();
  return 'Saved in this browser and downloaded tuning.json (put it in game/config/)';
}

export function resetTuning() {
  localStorage.removeItem('pda-tuning');
  location.reload();
}
