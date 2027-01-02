// Go-kart test: every number that shapes how the kart drives, and the tuning panel (Tab) that changes them live.
// The panel's Save button writes them to config/go-kart.json (through serve.js); the page reads that file when it loads.
import GUI from 'lil-gui';
import { CRUSH } from './crush.js';
import { copy, flipFolder, trickFolder } from './fliptune.js';
import { game, onSwitch } from './store.js';

export const DEFAULTS = {
  engine: {
    topSpeed: 15.5,       // metres a second flat out on concrete (about 35 mph)
    accel: 13,            // how hard it pulls from a standstill (m/s²): quick to spin up
    brake: 16,            // braking (m/s²)
    reverse: 4.5,         // top speed backwards
  },
  steer: {
    bite: 1.1,            // how sharply it can turn at speed
    max: 0.4,             // front wheel angle at full lock (radians)
    speed: 10,            // how fast the wheel turns toward where you push it
    highSpeed: 0.73,      // how much less lock at top speed (0 = full lock always)
    response: 12,         // how quickly the kart's turning catches up with the wheels
  },
  grip: {                 // sideways grip on each surface: high holds the line, low slides
    concrete: 12,
    street: 13,
    grass: 8,
    dirt: 8.5,
    mud: 4,
    trail: 9.5,           // the woods: packed trail dirt
    roots: 7.5,
    leaves: 6.5,          // off the trail
    creek: 5.5,
    gravel: 7.5,          // the quarry's loose stones
    rock: 10,
  },
  drift: {
    plant: 2.0,           // extra grip whenever it is not in a slide: higher goes exactly where it points
    amount: 0.75,         // how far the back end swings out when it lets go
    letGo: 0.45,          // how much grip the back loses in a drift (0 to 1)
    trigger: 1,           // how hard you have to steer at speed for the back to let go by itself on loose ground (1 = never: only the handbrake starts a slide)
    hold: 0.6,            // how much a held drift wants to stay a drift (vs. snapping straight)
    catch: 2.6,           // how much the kart pulls itself back before it spins (lower = spins more)
    handbrake: 0.3,       // grip left at the back with the handbrake on
  },
  susp: {
    stiffness: 150,       // the springs: higher is a harder ride
    damping: 9,           // how quickly bounces die away
    lean: 1.0,            // how much the body leans in turns and squats under power
    bump: 1.0,            // how much bumps and curbs kick the body
  },
  jump: {
    grab: 0.8,           // how much a landing bites: 0 lets it slide on, 1 grips at once
    air: 1.0,             // how much you can turn it in the air
    height: 1.0,          // launch strength off the jumps (1 = the ramps as they are)
    noseDip: 0.5,         // how fast the nose drops in the air
    gravity: 15,          // a little more than real, so jumps feel snappy
  },
  // CAP CRUSHER, the monster truck
  truck: {
    softTyres: false,     // FLIP TOP's round, soft tyres on this one too (only how they look)
    power: 9.5,           // how hard it pulls (m/s²) once it is going
    weight: 1,            // 1 = as built. Heavier: slower away, slower to turn, softer and longer on its springs, harder to stop
    topSpeed: 18.5,       // metres a second (about 41 mph)
    brake: 11,
    lock: 0.5,            // front wheels at full lock (radians)
    rearSteer: 1.0,       // how far the back wheels steer the other way (0 = not at all)
    softness: 0.72,       // the springs: higher is floatier
    travel: 0.85,         // how far a wheel can go up and down (metres)
    damping: 0.34,        // how soon it stops bouncing (0.1 = a pogo stick, 0.6 = a brick)
    // (the four wheelie numbers are DIOKO's: his truck still has the old way of doing it)
    wheelie: 1.0,         // how high the front comes up when you floor it (0 = never)
    wheelieDelay: 1.0,    // how long you hold it flat out, from slow, before the front starts to lift (seconds)
    wheelieLift: 1.0,     // how fast it comes up after that (1 = about a second, 2 = half that)
    wheelieNitro: 1.15,   // how much nitro throws it up, at once (0 = not at all)
    air: 1.0,             // how much gas and brake tip it in the air
    // the tricks (stunt.js). How long a moment you get for each is TRICK DIFFICULTY in the menu
    frontLift: 1,         // how high the gas and the nitro bring the front up (1 = about 16 degrees and 33, 0 = never. wheelie.js)
    nitroLift: 1,         // ... and the nitro by itself
    liftQuick: 0.95,      // how fast it comes up
    liftSmooth: 9,        // how closely it follows your foot (lower = it swings and settles)
    corner: 1,            // how much a hard turn lifts the inside front tire, for a moment (0 = it stays down)
    donutHold: 0.3,       // full steering and full gas, from slow, this long before it breaks loose (seconds)
    airSpin: 1,           // how hard gas and brake turn it over up there, once you have let go and pressed again (0 = it never flips)
    landAssist: 0.5,      // how much it helps with the last few degrees before it lands (0 = none). It never finishes a flip
    tipResist: 1,         // how hard it holds on to its four wheels in a turn or over a bump
    bigAir: 1.3,          // seconds in the air before it is called BIG AIR
    roof: 1.6,            // seconds on its roof before it is put back on its wheels
    dirt: 1.0,            // how much the big tyres throw up
    hillPull: 1.4,        // the big hill climb: how hard it drags you back
    hillLoose: 1.0,       // the big hill climb: how loose its dirt is (0 = it drives straight up)
    gravity: 13.5,
    nitro: 1.3, nitroSpeed: 0.4,      // extra pull and extra top speed on nitro. (Heat, cooling and sodas: the turbo's numbers)
    wreck: 1.0,           // how easily it goes through houses (0 = it bounces off)
    loseSlow: 0.75, loseMedium: 0.5, loseFast: 0.12,      // the share of its speed a wall takes: at a crawl, at about 20 mph, flat out or on nitro
    debrisWeight: 1.0,    // how heavy the wreckage is: harder to shove, slower to climb and to pack down
    debrisGrip: 1.0,      // how well the tyres bite on it (0.5 = you will sit there spinning)
    timber: 1.0,          // how easily it knocks trees down (0 = they stop it)
    camHeight: 5.6, camDistance: 10.8, camFov: 62, camShake: 1.0,
    engineSound: 1.0,
  },
  // FLIP TOP, the second monster truck. The same numbers as CAP CRUSHER's, then its own
  flip: {
    hp: 1450, torque: 1800, lbs: 11000, gear: 20,          // horsepower (1,400 to 1,500), pounds-feet (1,600 to 2,000), pounds (10,000 to 12,000), turns of the engine to one of the wheels. All four wheels pull
    grips: { pavement: 1, grass: 1, dirt: 1, mud: 1 },     // x: how well the tires bite on each (lower = they spin sooner)
    donutSpeed: 1, donutTight: 1,       // floor it with the wheel over: how fast it goes round, and how close to on the spot
    topSpeed: 19.4, brake: 12, lock: 0.52, rearSteer: 1.0, softness: 0.74, travel: 0.85, damping: 0.34,
    frontLift: 1.22, nitroLift: 0.98, liftQuick: 1.35, liftSmooth: 10, corner: 1.1, donutHold: 0.3, airSpin: 1, landAssist: 0.5, tipResist: 1, air: 1.15, bigAir: 1.3, roof: 9, dirt: 1.0, hillPull: 1.3, hillLoose: 1.0, gravity: 14.6, nitro: 1.35, nitroSpeed: 0.4,
    wreck: 1.0, loseSlow: 0.77, loseMedium: 0.53, loseFast: 0.14, debrisWeight: 1.0, debrisGrip: 1.0, timber: 1.0, camHeight: 5.6, camDistance: 10.8, camFov: 62, camShake: 0.8, engineSound: 1.0,
    crush: 1.0,           // how hard it presses on a car (1 = as CAP CRUSHER)
    tip: 1.25,            // how easily a hard turn leans it over onto two wheels
    bump: 0.3, droop: 0.8,              // how far a wheel can go up into the arch, and down out of it (metres)
    lean: 1, squat: 1, heave: 1, rock: 0.2,      // the body on its springs, by itself: out in turns, back and nose down, down on landing; how soon it stops rocking (small = it goes on)
    tyreSoft: 1, wrinkle: 1,            // the tyres: how much they flatten and bulge, how much the sidewalls wrinkle when it digs in
    glow: 1,              // the frame, in the dark
    grow: 0.07, shrink: 0.08,           // ... and how much taller and narrower they get when they turn fast (0.07 = 7%)
    shape: { base: 2.33, tyre: 0.65, width: 2.2, body: 1.2, length: 3.36, arch: 0.36, roof: 1.92, tube: 0.05, engine: 0, round: 1 },      // everything in tyre diameters: between the axles, a tyre's width, over the tyres, the body, its length, the arches above the tyres, the roof above the ground, the frame's tubes, how much higher the engine stands in the hood, how round the tyres are across the tread
    pipes: { along: 0, out: 0, fan: 0.72, length: 1, thick: 0.14, flame: 1 },          // further forward, further out (tyre diameters), how far they spread, x, tyre diameters, x
  },
  // CAP CRUSHER: SHAKEN. FLIP TOP's driving, and the bruiser of the two: heavier, lower, wider, slower to turn, harder on whatever it meets
  shaken: {
    hp: 1500, torque: 1950, lbs: 12000, gear: 20, grips: { pavement: 1, grass: 1, dirt: 1, mud: 1 }, donutSpeed: 0.81, donutTight: 0.62,
    topSpeed: 18.8, brake: 11.5, lock: 0.5, rearSteer: 0.92, softness: 0.76, travel: 0.85, damping: 0.36,
    frontLift: 1.06, nitroLift: 1, liftQuick: 1.05, liftSmooth: 6.5, corner: 1.2, donutHold: 0.3, airSpin: 0.95, landAssist: 0.5, tipResist: 1.15, air: 1.05, bigAir: 1.3, roof: 9, dirt: 1.15, hillPull: 1.35, hillLoose: 1.0, gravity: 14.6, nitro: 1.35, nitroSpeed: 0.4,
    wreck: 1.5, loseSlow: 0.62, loseMedium: 0.4, loseFast: 0.09, debrisWeight: 0.85, debrisGrip: 1.1, timber: 1.35, camHeight: 5.6, camDistance: 10.8, camFov: 62, camShake: 0.9, engineSound: 1.0,
    crush: 1.4, tip: 0.95, bump: 0.3, droop: 0.8, lean: 0.9, squat: 0.95, heave: 1.1, rock: 0.22, tyreSoft: 1, wrinkle: 1, grow: 0.07, shrink: 0.08,
  },
  // GRAND PRIZE, the tank
  tank: {
    topSpeed: 21,         // metres a second (about 47 mph: a bit more than the monster truck)
    power: 7,             // how hard it pulls away (m/s²)
    weight: 1,            // 1 = sixty tons. Heavier: slower away, harder to stop, and nothing slows it down
    brake: 8, reverse: 6,
    coast: 0.8,           // how much it slows by itself with your foot off (m/s²)
    hills: 0.5,          // how much a slope drags it back
    boost: 0.2,           // extra top speed on nitro
    pivot: 0.85,          // how fast it turns on the spot, one track against the other (radians a second)
    turn: 0.72,           // and rolling: the faster it goes, the wider the turn
    scrub: 0.9,           // the speed a turn costs
    stiffness: 1,         // its springs: lower floats and rocks more, higher is harder
    damping: 0.36,        // how soon it settles after a bump (0.1 = it wallows, 0.8 = hardly a bounce)
    travel: 0.36,         // how far each road wheel can go up from where it rests (metres). It drops nearly as far
    gravity: 13.5,
    tracks: 1,            // how much the tracks chew up and throw about (0 = none)
    houses: 1,            // how much a shell takes out of a house (0 = houses hold, and stop it too)
    turretSpeed: 0.8,     // radians a second (0.8 = about 8 seconds all the way round)
    gunUp: 0.38, gunDown: 0.2,         // how far the gun tips (radians)
    reload: 3,            // seconds between shots
    recoil: 1.8,          // how hard a shot throws it back
    shellSpeed: 120,      // metres a second
    blast: 1,             // how big the explosions are
    mgRate: 10, mgSpread: 0.007,       // the machine gun: shots a second, and how far they stray
    look: 1, recentre: 1.5,            // stick and thumb: how fast the view goes round, how soon it comes back behind you
    camHeight: 8.2, camDistance: 16.5, camFov: 60, camShake: 1, gunFov: 26,         // gunFov: how far the gun view zooms in (smaller = closer)
    engineSound: 1, trackSound: 1, gunSound: 1, turretSound: 1,
  },
  tricks: { level: 'normal' },          // easy, normal or hard (stunt.js, LEVELS): the menu's TRICK DIFFICULTY
  // the floor of the BOTTLE BOWL (bowlfloor.js)
  stadium: { wall: 4.6, steep: 78, wear: 1 },
  show: {                 // the show-off camera: big jumps seen from the side, in slow motion, with fireworks
    on: true, slow: 0.45,  // how slow it goes (1 = not at all)
    air: 0.8,             // how long a jump has to be (seconds in the air) to be worth it
    hold: 0.4,            // how long it stays after you land
    fireworks: 1.0,       // how many (0 = none)
  },
  camA: { height: 2.75, distance: 4.7, fov: 62 },         // the chase camera
  camB: { height: 1.02, back: 0.42, fov: 82 },          // the driver's seat: how high and how far behind the kart's middle your head is
  cam: { lean: 1.0, pull: 1.0, shake: 1.0, fade: 0.88 },             // both: lean into turns, pull back at speed, shake on hard landings
  turbo: {
    power: 1.1,           // extra pull while it is on (1 = twice the acceleration)
    speed: 0.42,          // extra top speed (0.42 = 42% more)
    heat: 21,             // heat it builds, % a second (21 = about 5 seconds from cool to blowing up)
    cool: 8,              // heat it loses with the turbo off, % a second
    coolStill: 2.2,       // times faster standing still
    coolWet: 3,           // times faster through water or mud
    stall: 3,             // seconds dead after it overheats, before the cord is pulled
    sodas: 3,             // sodas for each run (a reset starts a new run)
    shudder: 1.0,         // how much the kart shakes near the red
  },
  woods: { roots: 1.0, creek: 1.0 },                     // how big the roots are, how hard the creek drags
  berm: { hold: 1.0, slide: 0.35, burst: 2.4 },          // how strongly a bank steers the kart round; how far the back end kicks out on it; the kick coming out (m/s)
  trash: { bits: 1.0, power: 1.0, fence: 3.6 },                     // how much trash is in a can, how hard it flies
  quarry: { hill: 1.25, smash: 7, spray: 1.0 },          // how hard the steep hills pull you back; speed needed to break the gate; how much gravel flies
  run: {
    time1: 240, time2: 180, time3: 120,     // seconds a run lasts on 1, 2 or 3 bottles (without the turbo or any jolts)
    mult2: 1.5, mult3: 2,                   // what 2 and 3 bottles multiply the points by (1 bottle: 1)
    turboFill: 1.35,      // how much faster you fill up on the turbo
    jolt: 0.6,            // how much hard landings and crashes give the bladder
    warn: 0.8,            // where it starts flashing, the kart gets wobbly and the arrow comes out
    wobble: 0.6,
    keep: 0.2,            // the share of the points you keep if you do not make it
    comboTime: 2,         // seconds you have to do the next thing
    maxCombo: 8,
    capPoints: 100, goldPoints: 10000, listBonus: 15000,
    laundry: 3.4,         // seconds of the clothesline
  },
  radio: { on: true, volume: 1.0, duck: 0.4 },      // the boombox: its volume (1 = as in the main game), how far it drops under the turbo
  life: { deer: true, deerMost: 6, squirrels: true, birds: true, bear: true, bearEvery: 90, bearSpeed: 9.2, bearRun: 14 },      // bearEvery = seconds between bears, about (sooner in the woods, none in the quarry); bearRun = how long it keeps after you
  hood: { traffic: 8, speed: 8.5, dog: true, dogEvery: 75, dogSpeed: 11.5, dogRun: 13, cats: 4, jets: true, jetsEvery: 55, sound: 1 },      // the neighborhood. traffic = how many cars drive about (fewer on a phone), speed = how fast (m/s); dogEvery, jetsEvery = seconds between them, about; dogRun = how long it keeps after you
  // how cars give way (crush.js). The first four: how strong that kind of zone is. hold: how long a hard one stands under a truck's wheel, in seconds; tank: how much of that it stands under the tank. Then how thick the pancake is, how high the engine stays, and how far a frame bends before its window goes
  crush: { ...CRUSH },
  beavers: { on: true, chew: 1, build: 1, rise: 1 },      // the two on the creek: how fast they chew, how fast the dam grows (1 = a stage every 40 s), how high the pond rises (1 = 0.66 m above the creek)
  mud: { build: 1, dry: 210 },          // how fast everybody gets filthy (1 = 20 to 30 seconds of the woods or the quarry), and seconds until all but the last of it has dried and dropped off by itself (0 = never)
  wash: { rate: 1 },                    // how fast the creek, the sprinkler and the tunnels wash it off
  // the tornado: one about every so many minutes of driving; how strong (-1 = it decides); how wide the strip it destroys is (1 = 10 m at an EF0 to 40 at an EF5), how big the funnel is; how fast it travels (m/s, before it dashes and stalls);
  // how hard its wind takes hold of each vehicle; how loud, the siren too; and how long the picture from inside it stays up (s)
  // the CAP CYCLONE PROBE on its trailer (trailer.js, probe.js). sway: how early its tyres let go; jack: how much braking takes off them; fire: metres from the funnel of an EF2
  trailer: { sway: 1, jack: 1, tip: 1, pull: 1, drag: 1, reach: 1.25, fire: 30, sensors: 16 },
  // the truck's anchors (anchor.js)
  anchor: { hold: 1, snap: 1 },
  // showcase: the pale, tall, easy to read one with its debris on show. Off: the realistic one, dark, wide and wrapped in rain
  // the SOGGY BUN and the delivery jobs: awning = more (or less) air over your roof under it than there should be (m), touch = how much of that you can lift it by before it costs you, how easily food spills
  // the delivery jobs. awning = metres higher or lower than it hangs, touch = how much of a touch it forgives, spill and cool = how easily the food does, every and expire = seconds between pages and until one is gone,
  // reach = how near a house you can throw from (m), mat = how generous the doormat is, swing = how fast the ring goes out and back, lead = how much of your own speed the bag keeps (whoever throws it allows for the rest), dog = how often it comes for a bag on a lawn
  // EQUIPMENT (carve.js): how hard the plow hits, how long a wall holds it, and how many loose pieces there may be at once (x the usual: 320 flying and 340 lying about in a house, fewer on a phone)
  gear: { power: 1, resist: 1, loose: 1 },
  // HOME's garage door (garagedoor.js): how near a truck is when it starts to open (m: three truck lengths and a bit), and how long it takes (s)
  door: { dist: 19, secs: 1.5 },
  gigs: { on: true, awning: 0, touch: 0.12, spill: 1, cool: 1, every: 150, expire: 180, reach: 26, mat: 1.15, swing: 1.9, lead: 0.07, dog: 0.45,
    // special requests (asks.js): often = how many of the food orders have one (0 to 1), size = how big the targets are (1 = as in the config file), sway = how much your arm wanders when you aim at one by hand (0 = not at all)
    asks: { on: true, often: 0.67, size: 1, sway: 1 },
    // the dog and the bear, who can smell it (hungry.js): often = how many deliveries one of them turns up at (0 to 1); how fast they run (m/s), how much of the order the dog eats (% a second), how many seconds the bear takes over each
    // thing, how hard each is to shake off (1 = the usual), and for how long food on the ground keeps them busy (s)
    pests: { on: true, often: 0.33, dogSpeed: 14.5, bearSpeed: 14, dogEats: 5, bearEats: 4, dogGrip: 1, bearGrip: 1, dogBusy: 10, bearBusy: 20 },
    // the odd jobs: how easily the cake slides, how deep the lake gets (m), and how fast the boat trailer swings round
    cakeSlide: 1, depth: 2.6, swingT: 1,
    // the crane (crane.js): how much chain hangs there when the ball is right down by the grass (m; a long one swings slowly and wide), how fast it turns (radians a second) and everything else moves, how big the ball is across (m)
    // and how heavy (tonnes), how long a big swing takes to die down by itself (s), how hard it hits;
    // how much the truck feels of it: leaning and rocking, the jolt when it hits something, and how much of that gets through to where the ball is (0 = nothing)
    crane: { chain: 6.5, turn: 0.72, speed: 1, ball: 2.3, weight: 3.5, fade: 7, hit: 1, sway: 1, jolt: 1, aim: 0.12 },
    // PUT IT BACK (putback.js, plow.js): how fast a house goes back up (1 = two and a half seconds), how much of its stretch of road has to be clear, how hard debris pushes back,
    // how many have something wrong with them first, and how many wrecked buildings it takes before anybody asks; then the plow: how heavy it is on the nose, and how many trucks wide
    haul: { slide: 1, crane: 1, logs: 1, weight: 1, loss: 1, pour: 1 },          // the hauling jobs: how easily the casket slides and how fast its crane is; how much the logs grip; how heavy the quarry's load is, and how easily gravel is lost
    town: { speed: 1, share: 0.5, push: 1, wrong: 0.2, from: 3, weight: 1, width: 1.3 } },
  storm: { showcase: true, on: true, birds: 1, every: 11, strength: -1, wide: 1, funnel: 1, travel: 6.4, pullKart: 1, pullTruck: 1, pullTank: 1, sound: 1, siren: 1, cam: 8, detail: 0, moods: true, second: 0.2,           // (detail: 0 it decides, 1 everything, 2 the lower level: what a phone gets, without the small ones and the dirt on the camera)
    // how long each part of it lasts (s): the sky going, the wall cloud, the clear gap and the gust, the funnel coming down, thin and getting stronger, full strength (give or take a fifth), and roping out.
    // moods: it turns hard, comes at you or stops now and then; second: how often another one comes down as the first one goes (0 to 1)
    times: { building: 60, wall: 25, gust: 15, funnel: 15, organize: 20, mature: 112, decay: 20 },
    look: { wall: true, scud: true, curtain: true, wrap: true, skirt: true, shell: true, haze: true, rags: true, chunks: true, small: true, track: true, lens: true, shake: 1 },
    // the four sounds right beside the funnel: from how far (metres to its edge) each begins to come up, and how loud it gets
    close: { at1: 60, at2: 40, at3: 25, at4: 12, vol1: 1, vol2: 1, vol3: 1, vol4: 1 } },
  clean: { kart: 60, truck: 75, tank: 90, reach: 250, lost: 400, offer: 30, gold: 15000, silver: 8000, bronze: 4000 },      // CLEAN CHASE (clean.js): seconds for each vehicle, how close is close enough, how far is too far, how long it is on offer, and the points
  sky: { storm: 0, cover: 1, wind: 1, rainbow: 0.5 },       // the sky (sky.js): 0 fair to 1 storm (a storm that is coming goes over this by itself), how many clouds, how fast they drift, and how often there is a rainbow afterwards
  film: { close: 4500, fill: 1800, base: 700, ef: 320, bonus: 1, blur: 0.5, boxes: false },      // the camcorder (stormcam.js): the most each part of a photo is worth, x the bonuses, and how much a blur costs (0 to 1)
  chase: { reach: 300, pay: 1 },        // chasing it (chase.js): how near counts (m), and x the points
  power: { live: 30, stall: 1.5, birds: true },      // the power lines (powerlines.js): how long a wire that is down goes on sparking (s), how long it stops the kart's engine (s), and the birds on them
  farm: { corn: 1, dense: 1, anger: 1, chase: 60, knock: 1 },          // the farm: how tall the corn is and how thick (1 = all of it), how easily the bull minds (0 = never), how far it comes after you (m), how hard it hits
  world: { squares: false, frames: false, watch: false },          // the WORLD folder's two pictures: the squares coming and going, and how long the frames take
  race: { bronze: 70, silver: 58, gold: 47, dioko: 60, truck: { bronze: 81, silver: 69, gold: 60, dioko: 71 }, tank: { bronze: 116, silver: 99, gold: 86.5, dioko: 102 }, ghostMe: true, ghostD: true, wall: 1, jumps: 1, drift: 1 },      // THE BOTTLENECK: medal times and DIOKO's lap (seconds; the kart's first, then the other two's), the ghosts, how well the walls hold you, how high its jumps are, how drifting scores
  rival: { on: true, speed: 1, aggression: 0.5, mistakes: 0.5, engine: 0.8, voice: 1 },      // DIOKO-KRUSHER, in the BOTTLE BOWL and nowhere else. speed = x the other truck's; aggression = how often he comes for you; mistakes = how often he makes one
  sound: { volume: 0.8, engine: 1.0, squeal: 1.0, turbo: 1.0, nature: 1.0, echo: 1.0, spray: 0.6, chain: 0.5, hits: 1.0, gear: 1.0, gigs: 1.0, crane: 1.0, town: 1.0, hauling: 1.0, door: 1.0, scrape: 1.0, bushes: 1.0, rain: 1.0, thunder: 1.0, puddles: 1.0, crowd: 0.6, music: 1.0, opening: 1.0, stadium: 1.0, stadiumEcho: 1.0, real: true, recorded: true },   // recorded: the placeholder recordings, where they are there
};

const clone = (o) => JSON.parse(JSON.stringify(o));
// the numbers of whichever big one that is
export const rideOf = (d) => (d?.tank ? T.tank : d?.flip ? T.flip : d?.shaken ? T.shaken : T.truck);
function mergeInto(dst, src) {
  for (const k of Object.keys(src || {})) {
    if (dst[k] && typeof dst[k] === 'object' && typeof src[k] === 'object') mergeInto(dst[k], src[k]);
    else if (k in dst && typeof src[k] === typeof dst[k]) dst[k] = src[k];
  }
  return dst;
}

export const T = clone(DEFAULTS);

export async function loadTuning() {
  try {
    const r = await fetch('config/go-kart.json', { cache: 'no-store' });
    if (r.ok) mergeInto(T, await r.json());
  } catch { /* no file yet: the defaults */ }
  return T;
}

// Save: to config/go-kart.json through the local server; with no server that can (GitHub Pages, an older serve.js)
// the same file is offered as a download instead.
export async function saveTuning() {
  const body = JSON.stringify(T, null, 2) + '\n';
  try {
    const r = await fetch('api/save-kart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    if (r.ok) return 'Saved to config/go-kart.json';
  } catch { /* fall through */ }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
  a.download = 'go-kart.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return 'The server could not save it: downloaded go-kart.json instead (put it in config/)';
}

// the panel (lil-gui), hidden until Tab or the TUNE button
export function buildPanel({ gala = null, games, stadium, gigs, onReset, onCamera, onStand, onEngine, onSodas, onSkip, onShow, onRival, onBow, onMud, race, flip, shaken, tour, car, beaver, storm, weather, hear, equip, farm, debug, onChange }) {
  const gui = new GUI({ title: 'DIRT DOG 212 tuning  (Tab)', width: 310 });
  gui.domElement.id = 'tunePanel';
  const info = { fps: '–', surface: '–', speed: '–', status: '' };
  gui.add(info, 'fps').name('Frame rate').disable().listen();
  gui.add(info, 'surface').name('Under the kart').disable().listen();
  gui.add(info, 'speed').name('Speed').disable().listen();

  const f = (name, open = false) => { const g = gui.addFolder(name); if (!open) g.close(); return g; };
  // the two games (store.js): the start of whichever one you are in, again, and its save. The other one's is not touched
  if (games) { const g = f('TWO GAMES'), wh = { game: games.which() }, c = g.add(wh, 'game').name('You are in').disable(); info.game = () => { wh.game = games.which(); c.updateDisplay(); }; g.onOpenClose(() => info.game()); g.add({ go: () => games.opening() }, 'go').name('Replay the opening'); { const q = f('GARAGE DOOR'), D = games.door; q.add(T.door, 'dist', 8, 40, 0.5).name('OPEN DISTANCE (m)'); q.add(T.door, 'secs', 0.5, 5, 0.1).name('DOOR SPEED (seconds)'); for (const [k, n] of [[() => D.patch(), 'ADD A PATCH'], [() => D.smash(), 'BREAK DOOR'], [() => D.mend(), 'Mend it now'], [() => games.opening(), 'FIRST START'], [() => D.later(), 'LATER START']]) q.add({ go: k }, 'go').name(n); } g.add({ go: () => games.forget() }, 'go').name('Reset this game’s save only'); g.add({ go: () => games.pages() }, 'go').name('Beeper: the first morning'); g.add({ go: () => games.line() }, 'go').name('Beeper: another line'); g.add(T.life, 'deerMost', 0, 6, 1).name('Deer on the whole map'); g.add(T.cam, 'fade', 0, 1, 0.01).name('Trees and roofs fade in front of the truck'); }
  const e = f('Engine', true);
  e.add(T.engine, 'topSpeed', 6, 30, 0.1).name('Top speed (m/s)');
  e.add(T.engine, 'accel', 3, 30, 0.1).name('Acceleration');
  e.add(T.engine, 'brake', 4, 40, 0.1).name('Brakes');
  e.add(T.engine, 'reverse', 1, 10, 0.1).name('Reverse speed');
  // the floor of the BOTTLE BOWL (bowlfloor.js, stunt.js)
  if (gala) {
    const F = f('SHOW'), S = gala.show, C = S.C, B = C.crowd, go = (fn, n, to = F) => to.add({ go: fn }, 'go').name(n), st = F.addFolder('Start'); for (const [k, n] of [['all', 'The whole show (free)'], ['wheelie', 'ROUND 1: WHEELIE'], ['crush', 'ROUND 2: CRUSH'], ['freestyle', 'ROUND 3: FREESTYLE'], ['practice', 'PRACTICE']]) go(() => gala.start(k), n, st); go(() => gala.last(), 'FREESTYLE: its last 10 seconds', st); go(() => gala.results(), 'Straight to the results', st); go(() => gala.leave(), 'Leave', st);
    const cr = F.addFolder('The crowd'), v = { meter: 50, hold: false }; cr.add(v, 'meter', 0, 100, 1).name('CROWD METER').onChange((q) => { if (v.hold) S.hold(q); else S.s.meter = q; }); cr.add(v, 'hold').name('Hold it there').onChange((q) => S.hold(q ? v.meter : null)); for (const [k, n] of [['flames', 'WILD: flames'], ['fireworks', 'WILD: fireworks'], ['rv', 'WILD: a free RV']]) go(() => gala.wild(k), n, cr); cr.add(B, 'drop', 0, 8, 0.1).name('Drops: nothing going on'); cr.add(B, 'still', 0, 20, 0.5).name('Drops: sitting still'); cr.add(B, 'again', 0.2, 1, 0.01).name('The same trick again is worth: x'); cr.add(B, 'rain', 0, 0.9, 0.05).name('Harder to please in rain by'); cr.add(B, 'wet', 1, 4, 0.1).name('Wet tricks count: x'); cr.add(B, 'wild', 1, 20, 0.5).name('Seconds at WILD until something happens');
    const ta = F.addFolder('Targets and money'), b = () => S.book(), n = { show: 1 }, t = { bronze: 0, silver: 0, gold: 0 }, L = []; const pull = () => { const q = C.shows[Math.min(C.shows.length, n.show) - 1]; for (const k in t) t[k] = q[k]; L.forEach((c) => c.updateDisplay()); }; ta.add(n, 'show', 1, C.shows.length, 1).name('Show number').onChange((q) => { b().n = q - 1; gala.keep(); pull(); }); for (const k in t) L.push(ta.add(t, k, 0, 10000, 50).name(`${k.toUpperCase()} from`).onChange((q) => { C.shows[Math.min(C.shows.length, n.show) - 1][k] = q; })); ta.add(C, 'fee', 0, 500, 5).name('ENTRY FEE $'); for (const [k, m] of [['none', 'no medal'], ['bronze', 'bronze'], ['silver', 'silver'], ['gold', 'gold']]) ta.add(C.pay, k, 0, 1000, 10).name(`Pay: ${m} $`); go(() => gala.cash(), 'Give me $100', ta); go(() => gala.forget(), 'Forget every show, fan and medal', ta); ta.onOpenClose(() => { n.show = Math.min(C.shows.length, b().n + 1); ta.controllersRecursive().forEach((c) => c.updateDisplay()); pull(); });
    const ro = F.addFolder('Rounds'), R = C.rounds; for (const [o, k, a, z, s, m] of [[R, 'tries', 1, 6, 1, 'WHEELIE: tries'], [R, 'try', 5, 40, 1, 'WHEELIE: seconds to get it up'], [R, 'crush', 10, 180, 5, 'CRUSH: seconds'], [R, 'freestyle', 20, 180, 5, 'FREESTYLE: seconds (the song is 90)'], [C.par, 'wheelie', 2, 40, 0.5, 'WHEELIE: how much it takes'], [C.par, 'crush', 2000, 60000, 500, 'CRUSH: how much it takes'], [C.par, 'freestyle', 5000, 150000, 1000, 'FREESTYLE: how much it takes']]) ro.add(o, k, a, z, s).name(m);
    const we = F.addFolder('Weather'); for (const [k, m] of [['clear', 'DRY'], ['light', 'LIGHT RAIN'], ['heavy', 'HEAVY RAIN'], ['thunder', 'THUNDERSTORM'], ['hail', 'HAIL'], ['tornado', 'TORNADO (ends the show)']]) go(() => gala.weather(k), m, we);
    const c1 = go(async () => { c1.name((await copy('SHOW ' + JSON.stringify({ fee: C.fee, pay: C.pay, shows: C.shows, rounds: R, par: C.par, crowd: { drop: B.drop, still: B.still, again: B.again, rain: B.rain, wet: B.wet, wild: B.wild } }, null, 1))) ? 'COPIED. PASTE IT TO ME.' : 'COPY VALUES'); setTimeout(() => c1.name('COPY VALUES'), 2200); }, 'COPY VALUES'); for (const q of [st, cr, ta, ro, we]) q.close();
    const M = f('THE SONG'), pl = M.addFolder('Play one'); for (const [k, m] of [['sting', 'Title sting (4 s)'], ['intro', 'Intro loop'], ['entrance', 'Entrance (9 s)'], ['riff', 'Riff loop'], ['freestyle', 'Freestyle (90 s)'], ['win', 'Win (14 s)'], ['phone', 'Phone delivery (4 s)'], ['silence', 'A moment of silence (5 s)'], ['song', 'The whole song']]) go(() => gala.play(k), m, pl); go(() => gala.hush(), 'STOP', M); go(() => gala.logo(), 'LOGO SLAM', M); go(() => gala.start('all'), 'ENTRANCE', M); go(() => gala.last(), 'LAST 10 SECONDS OF FREESTYLE', M); const o = { off: '' }, line = M.add(o, 'off').name('Off by (ms): logo, entrance, last hit').disable(); setInterval(() => { if (M._closed) return; const q = gala.off(); if (q !== o.off) { o.off = q; line.updateDisplay(); } }, 400); go(() => gala.radio(), 'Truck radio: the song, now', M); go(() => gala.smash(), 'Garage radio: break it / tape it up', M);
  }
  if (gigs) { const G = f('GIGS'), S = T.gigs, jobs = G.addFolder('Start a job'), at = G.addFolder('Put me at'); for (const [id, n, odd] of gigs.kinds()) jobs.add({ go: () => (odd ? gigs.go('job', { kind: id }) : gigs.go('start', id)) }, 'go').name(n); jobs.close();
    // special requests, and who else wants the food
    { const H = G.addFolder('REQUESTS AND ANIMALS'), A = S.asks, P = S.pests, q = H.addFolder('Start a request'); for (const [id, n] of gigs.asks()) q.add({ go: () => gigs.go('ask', id) }, 'go').name(n); H.add({ go: () => gigs.go('pest', 'dog') }, 'go').name('SEND THE DOG'); H.add({ go: () => gigs.go('pest', 'bear') }, 'go').name('SEND THE BEAR');
      H.add(A, 'on').name('Special requests'); H.add(P, 'on').name('The dog and the bear'); for (const [o, k, a, b, st, n] of [[A, 'often', 0, 1, 0.01, 'HOW OFTEN A REQUEST COMES'], [A, 'size', 0.4, 2.5, 0.05, 'SIZE OF THE TARGETS'], [A, 'sway', 0, 2, 0.05, 'How much your arm wanders'], [P, 'often', 0, 1, 0.01, 'HOW OFTEN AN ANIMAL COMES'], [P, 'dogSpeed', 6, 26, 0.5, 'DOG SPEED (m/s)'], [P, 'bearSpeed', 6, 26, 0.5, 'BEAR SPEED (m/s)'], [P, 'dogEats', 0, 30, 0.5, 'DOG EATS (% a second)'], [P, 'bearEats', 1, 12, 0.5, 'BEAR: SECONDS FOR EACH THING'], [P, 'dogGrip', 0.2, 4, 0.05, 'DOG: HARD TO SHAKE OFF'], [P, 'bearGrip', 0.2, 4, 0.05, 'BEAR: HARD TO SHAKE OFF'], [P, 'dogBusy', 2, 40, 1, 'Dog busy with thrown food (s)'], [P, 'bearBusy', 2, 60, 1, 'Bear busy with thrown food (s)']]) H.add(o, k, a, b, st).name(n);
      const b1 = H.add({ go: async () => { b1.name((await copy('REQUESTS AND ANIMALS ' + JSON.stringify({ requests: A, animals: P }, null, 1))) ? 'COPIED. PASTE IT TO ME.' : 'COPY VALUES'); setTimeout(() => b1.name('COPY VALUES'), 2200); } }, 'go').name('COPY VALUES'); q.close(); }
    // the nine that decide how heavy the plow and the ball are. They all change while you drive
    { const H = G.addFolder('PLOW AND WRECKING BALL'), A = S.crane, P = S.town; for (const [o, k, a, b, st, n] of [[P, 'weight', 0, 3, 0.05, 'PLOW WEIGHT'], [P, 'width', 0.8, 1.8, 0.05, 'PLOW WIDTH (truck widths)'], [P, 'push', 0, 3, 0.05, 'DEBRIS RESISTANCE'], [A, 'ball', 1, 3.4, 0.05, 'BALL SIZE (m across)'], [A, 'weight', 0.5, 10, 0.1, 'BALL WEIGHT (tonnes)'], [A, 'chain', 3.5, 11, 0.1, 'CHAIN LENGTH (m)'], [A, 'fade', 2, 20, 0.5, 'SWING FADE (seconds)'], [A, 'speed', 0.4, 2, 0.05, 'BOOM SPEED'], [A, 'hit', 0.2, 3, 0.05, 'IMPACT STRENGTH']]) H.add(o, k, a, b, st).name(n);
      const b1 = H.add({ go: async () => { b1.name((await copy('PLOW AND BALL ' + JSON.stringify({ plowWeight: P.weight, plowWidth: P.width, debrisResistance: P.push, ballSize: A.ball, ballWeight: A.weight, chainLength: A.chain, swingFade: A.fade, boomSpeed: A.speed, impactStrength: A.hit }, null, 1))) ? 'COPIED. PASTE IT TO ME.' : 'COPY VALUES'); setTimeout(() => b1.name('COPY VALUES'), 2200); } }, 'go').name('COPY VALUES'); }
    const cr = G.addFolder('The crane: what the truck feels'), A = S.crane; for (const [k, a, b, st, n] of [['turn', 0.2, 1.6, 0.01, 'Turn speed (radians a second)'], ['sway', 0, 2.5, 0.05, 'TRUCK SWAY'], ['jolt', 0, 3, 0.05, 'IMPACT JOLT'], ['aim', 0, 1, 0.01, 'HOW MUCH SWAY AFFECTS AIM']]) cr.add(A, k, a, b, st).name(n); { const b1 = cr.add({ go: async () => { b1.name((await copy('CRANE ' + JSON.stringify(A, null, 1))) ? 'COPIED. PASTE IT TO ME.' : 'COPY VALUES'); setTimeout(() => b1.name('COPY VALUES'), 2200); } }, 'go').name('COPY VALUES'); }
    const tw = G.addFolder('PUT IT BACK: the plow'), TW = S.town; for (const [k, n] of [['town', 'Wreck the whole town'], ['street', 'Wreck this street'], ['begin', 'Start the job'], ['one', 'Rebuild one house']]) tw.add({ go: () => gigs.go('town', k) }, 'go').name(n); for (const [k, a, b, st, n] of [['speed', 0.3, 3, 0.05, 'Rebuild speed'], ['share', 0.1, 1, 0.01, 'How much of the road must be cleared'], ['wrong', 0, 1, 0.01, 'How many go wrong first'], ['from', 1, 10, 1, 'Wrecked buildings before the beeper asks']]) tw.add(TW, k, a, b, st).name(n); { const b1 = tw.add({ go: async () => { b1.name((await copy('PUT IT BACK ' + JSON.stringify(TW, null, 1))) ? 'COPIED. PASTE IT TO ME.' : 'COPY VALUES'); setTimeout(() => b1.name('COPY VALUES'), 2200); } }, 'go').name('COPY VALUES'); }
    // REST ASSURED, STUMPED and ROCK BOTTOM HAULING: start them, go straight to what matters in them, and the numbers they hang on
    { const H = G.addFolder('CASKET, LOGS AND QUARRY'), K = S.haul, go = (q, name, kind, more) => q.add({ go: () => gigs.go('job', { kind, ...more }) }, 'go').name(name); for (const [n, kind, l] of [['REST ASSURED', 'rest', [['key', 'Beside the plot'], ['hill', 'On the hill, and a push'], ['fall', 'It falls out'], ['over', 'Over the hole, hanging straight'], ['good', 'THE GOOD BURIAL'], ['bad', 'THE BAD BURIAL']]], ['STUMPED', 'logs', [['fill', 'At the lines, 16 logs aboard'], ['allin', 'All 16 inside the lines'], ['river', 'A log in the stream']]], ['ROCK BOTTOM: gravel', 'gravel', [['key', 'At the driveway, full'], ['over', 'The same, overfull'], ['hill', 'On the hill, full'], ['car', 'Full, over a car'], ['built', 'The finished driveway']]], ['ROCK BOTTOM: boulders', 'boulders', [['key', 'At the wall, full'], ['hill', 'On the hill, full'], ['car', 'Full, over a car'], ['built', 'The finished wall']]], ['ROCK BOTTOM: gnomes', 'gnomes', [['key', 'At the garden, full'], ['hill', 'On the hill, full'], ['car', 'Full, over a car'], ['built', 'The finished garden']]]]) { const q = H.addFolder(n); go(q, 'START THE JOB', kind, {}); for (const [k, t] of l) go(q, t, kind, k === 'key' ? { key: 1 } : { do: k }); q.close(); }
      for (const [k, a, b, st, n] of [['slide', 0, 3, 0.05, 'HOW EASILY THE CASKET SLIDES'], ['crane', 0.4, 2, 0.05, 'CASKET CRANE SPEED'], ['logs', 0.2, 3, 0.05, 'LOG GRIP'], ['weight', 0, 2, 0.05, 'LOAD WEIGHT'], ['loss', 0, 4, 0.05, 'GRAVEL LOSS'], ['pour', 0.3, 3, 0.05, 'POURING SPEED']]) H.add(K, k, a, b, st).name(n);
      const b1 = H.add({ go: async () => { b1.name((await copy('CASKET, LOGS AND QUARRY ' + JSON.stringify({ casketSlide: K.slide, casketCrane: K.crane, logGrip: K.logs, loadWeight: K.weight, gravelLoss: K.loss, pouring: K.pour }, null, 1))) ? 'COPIED. PASTE IT TO ME.' : 'COPY VALUES'); setTimeout(() => b1.name('COPY VALUES'), 2200); } }, 'go').name('COPY VALUES'); }
    const odd = G.addFolder('Cake and boats, and the key moments'), key = odd.addFolder('Jump to the key moment of'), say = { copy: async () => { btn.name((await copy('GIGS ' + JSON.stringify(S, null, 1))) ? 'COPIED. PASTE IT TO ME.' : 'COPY VALUES'); setTimeout(() => btn.name('COPY VALUES'), 2200); } };
    for (const [id, n, o] of gigs.kinds()) if (o === 1) key.add({ go: () => gigs.go('job', { kind: id, key: 1 }) }, 'go').name(n); for (const [kind, act, n] of [['cake', 'lean', 'The cake leans'], ['cake', 'drop', 'A tier falls off'], ['duplex', 'half', 'Half the duplex is gone'], ['duplex', 'up', 'Crane up, beside the duplex'], ['duplex', 'swing', 'A fast swing'], ['launch', 'drop', 'The boat slides off'], ['launch', 'fly', 'The boat flies over the truck'], ['launch', 'sink', 'The truck sinks'], ['launch', 'drift', 'The boat drifts away']]) key.add({ go: () => gigs.go('job', { kind, do: act }) }, 'go').name(n); key.close();
    odd.add(S, 'cakeSlide', 0, 3, 0.05).name('How easily the cake slides'); odd.add(S, 'depth', 1, 5, 0.1).name('Water: how deep (m)'); odd.add(S, 'swingT', 0, 3, 0.05).name('Boat trailer: how fast it swings'); const btn = odd.add(say, 'copy').name('COPY VALUES'); for (const [k, n] of [['bar', 'the clearance bar'], ['menu', 'the menu board'], ['window', 'the window'], ['house', 'the house (or the stand), with the food']]) at.add({ go: () => gigs.go('at', k) }, 'go').name(n); at.close(); for (const [k, n] of [['page', 'Send a page now'], ['fill', 'Fill the order back up'], ['spill', 'Spill a quarter of it'], ['cash', 'Add $100'], ['collapse', 'Collapse the awning'], ['rebuild', 'Rebuild the SOGGY BUN'], ['flatten', 'Flatten the house that is waiting']]) G.add({ go: () => gigs.go(k) }, 'go').name(n); G.add(S, 'on').name('The pager works'); G.add(S, 'awning', -0.12, 0.6, 0.01).name('Awning height: higher (m)'); G.add(S, 'touch', 0, 1, 0.01).name('A touch it forgives'); G.add(S, 'spill', 0, 4, 0.05).name('How easily the food spills'); G.add(S, 'cool', 0, 6, 0.1).name('How fast it cools'); G.add(S, 'every', 10, 400, 5).name('Seconds between pages'); G.add(S, 'expire', 20, 400, 5).name('Seconds until a job is gone'); G.add(S, 'reach', 10, 40, 1).name('Throw from this near (m)'); G.add(S, 'mat', 0.6, 3, 0.05).name('Size of the doormat'); G.add(S, 'swing', 0.4, 4, 0.1).name('How fast the aim swings'); G.add(S, 'lead', 0, 1, 0.05).name('Your own speed in the throw'); G.add(S, 'dog', 0, 1, 0.05).name('How often the dog comes'); }
  if (stadium) { const sd = f('STADIUM'), S = T.stadium, go = sd.addFolder('Put me in front of'); for (const n of stadium.spots) go.add({ go: () => stadium.to(n) }, 'go').name(n); go.close(); sd.add(S, 'wall', 3, 6.5, 0.1).name('Backflip walls: height (m)').onFinishChange(stadium.walls); sd.add(S, 'steep', 60, 86, 1).name('Backflip walls: steepness').onFinishChange(stadium.walls); sd.add(S, 'wear', 0, 4, 0.1).name('How fast the mounds wear').onChange(stadium.walls); sd.add({ go: () => stadium.fresh() }, 'go').name('Fresh dirt'); }
  const ru = f('The run', true);
  ru.add(T.run, 'time1', 30, 600, 5).name('1 bottle lasts (seconds)');
  ru.add(T.run, 'time2', 30, 600, 5).name('2 bottles last');
  ru.add(T.run, 'time3', 20, 600, 5).name('3 bottles last');
  ru.add(T.run, 'mult2', 1, 5, 0.1).name('2 bottles: points x');
  ru.add(T.run, 'mult3', 1, 5, 0.1).name('3 bottles: points x');
  ru.add(T.run, 'turboFill', 1, 4, 0.05).name('Turbo fills you faster x');
  ru.add(T.run, 'jolt', 0, 5, 0.05).name('Landings and crashes jolt');
  ru.add(T.run, 'warn', 0.3, 0.98, 0.01).name('Warning at');
  ru.add(T.run, 'wobble', 0, 3, 0.05).name('Wobble when desperate');
  ru.add(T.run, 'keep', 0, 1, 0.01).name('Kept if you do not make it');
  ru.add(T.run, 'comboTime', 0.5, 6, 0.1).name('Combo runs out after (s)');
  ru.add(T.run, 'maxCombo', 2, 20, 1).name('Biggest combo multiplier');
  ru.add(T.run, 'capPoints', 0, 1000, 10).name('Points for a cap');
  ru.add(T.run, 'goldPoints', 0, 50000, 500).name('Points for a gold cap');
  ru.add(T.run, 'listBonus', 0, 50000, 500).name('Smash list bonus');
  if (onSkip) {
  const ra = f('Radio', true);
  ra.add(T.radio, 'on').name('Radio on');
  ra.add(T.radio, 'volume', 0, 1.6, 0.01).name('Radio volume');
  ra.add(T.radio, 'duck', 0, 1, 0.01).name('Drops under the turbo');
  ra.add({ skip: () => onSkip() }, 'skip').name('Next song  (N)');
  }
  const db = f('Debug the run', true);
  for (const [k, n] of [['fill', 'Fill the bladder to the warning'], ['full', 'Fill it nearly to the top'], ['empty', 'Empty the bladder'], ['dare', 'Finish a dare'], ['gold', 'Put the gold caps in front of the kart'], ['bear', 'Send the bear'], ['goldBack', 'Put the gold caps back where they belong'], ['results', 'Skip to the results screen'], ['forget', 'Forget the best run and the gold caps'], ['bowl', 'Go straight to the stadium, or home'], ['unfind', 'Forget that the stadium was found']]) db.add(debug, k).name(n);
  const di = f('DIOKO-KRUSHER', true), spawn = di.add({ go: () => onRival?.('toggle') }, 'go').name(''); (info.rival = () => { spawn.name(T.rival.on ? 'Keep him away' : 'Let him come'); di.show(!game.truck); })(); onSwitch(() => info.rival());
  di.add(T.rival, 'speed', 0.5, 1.6, 0.01).name('Speed (1 = as fast as your truck)');
  di.add(T.rival, 'aggression', 0, 1, 0.01).name('Aggression');
  di.add(T.rival, 'mistakes', 0, 1, 0.01).name('How often he makes mistakes');
  di.add(T.rival, 'voice', 0, 2, 0.01).name('Voice');
  di.add(T.rival, 'engine', 0, 2, 0.01).name('His engine');
  for (const [k, n] of [['near', 'Take me to him (the stadium)'], ['leave', 'Make him leave'], ['jump', 'Make him jump'], ['ram', 'Make him come for you'], ['lost', 'Mistake: a wrong turn'], ['loading', 'Mistake: LOADING'], ['circles', 'Mistake: going in circles'], ['bogged', 'Mistake: stuck, wheels spinning'], ['out', 'Knock him out']]) di.add({ go: () => onRival?.(k) }, 'go').name(n);
  const sh = f('Show-off camera', true);
  sh.add(T.show, 'on').name('On  (K)').listen().onChange(() => onShow?.());
  sh.add(T.show, 'slow', 0.15, 1, 0.01).name('Slow motion (1 = none)');
  sh.add(T.show, 'air', 0.3, 2.5, 0.05).name('Only jumps longer than (s)');
  sh.add(T.show, 'hold', 0, 2, 0.05).name('Stays after landing (s)');
  sh.add(T.show, 'fireworks', 0, 2, 0.05).name('Fireworks');
  // every kind of car, in every state, right where you are looking
  const tc = f('TRAFFIC'), KINDS = { 'Hatchback': 'hatch', 'Sedan': 'sedan', 'Wood-panel wagon': 'wagon', 'Pickup': 'pickup', 'Delivery van': 'dvan', 'Passenger van': 'pvan', 'School bus': 'bus', 'RV': 'rv' };
  for (const [name, type] of Object.entries(KINDS)) tc.add({ go: () => car?.spawn(type) }, 'go').name(`Put a ${name.toLowerCase().replace('rv', 'RV')} in front of me`);
  ['INTACT', 'HIT', 'CRUSHED', 'FLATTENED'].forEach((name, n) => tc.add({ go: () => car?.stage(n) }, 'go').name(`Nearest car: ${name}`));
  { let slow = null; tc.add({ go: () => car?.nose() }, 'go').name('Put a sedan in front of me, nose first'); slow = tc.add({ go: () => slow.name(car?.slow() ? 'Slow motion: ON (press for normal speed)' : 'Slow motion: OFF (press for a quarter speed)') }, 'go').name('Slow motion: OFF (press for a quarter speed)'); }
  { const z = tc.addFolder('How cars give way'), C = T.crush; for (const [k, a, b, n] of [['soft', 0.2, 3, 'Strength: trunks, beds, walls'], ['engine', 0, 4, 'Strength: engine block'], ['pillar', 0, 4, 'Strength: roof pillars'], ['axle', 0, 4, 'Strength: axles'], ['hold', 0, 1.2, 'How long hard zones hold (s)'], ['tank', 0.05, 1, 'The tank: share of that hold'], ['frame', 0.15, 0.6, 'Flattened height: cars (m)'], ['frameBig', 0.2, 0.9, 'Flattened height: bus and RV (m)'], ['block', 0.3, 0.7, 'Lowest an engine goes (m)'], ['glass', 0.02, 0.4, 'How far a frame bends before the window bursts (m)']]) z.add(C, k, a, b, 0.01).name(n); z.close(); }
  tc.add({ go: () => car?.near('burst') }, 'go').name('Burst the RV now'); tc.add({ go: () => car?.near('through') }, 'go').name('Drive through the RV now'); tc.add({ go: () => car?.sweep() }, 'go').name('Sweep up the loose parts');
  const bv = f('BEAVERS'); ['A FEW STICKS', 'A LOW WALL', 'A SOLID DAM', 'A BIG DAM'].forEach((name, n) => bv.add({ go: () => beaver?.stage(n + 1) }, 'go').name(`Dam, stage ${n + 1}: ${name}`)); bv.add({ go: () => beaver?.smash() }, 'go').name('Break the dam now'); bv.add({ go: () => beaver?.drop() }, 'go').name('Drop a tree now'); bv.add({ go: () => beaver?.slap() }, 'go').name('Tail slap now'); bv.add({ go: () => beaver?.visit() }, 'go').name('Take me there');
  bv.add(T.beavers, 'chew', 0.2, 12, 0.1).name('How fast they chew'); bv.add(T.beavers, 'build', 0, 12, 0.1).name('How fast the dam grows'); bv.add(T.beavers, 'rise', 0.3, 1.2, 0.01).name('How high the pond rises'); bv.add(T.beavers, 'on').name('Beavers');
  const mu = f('MUD'); mu.add({ go: () => onMud?.(1) }, 'go').name('Make it filthy now'); mu.add({ go: () => onMud?.(0) }, 'go').name('Make it clean now');
  mu.add(T.mud, 'build', 0, 4, 0.05).name('How fast it builds up'); mu.add(T.mud, 'dry', 0, 600, 5).name('Dries off in (s, 0 = never)'); mu.add(T.wash, 'rate', 0, 4, 0.1).name('How fast water washes it off');
  const st = f('STORM'), EF = { 'It decides': -1, EF0: 0, EF1: 1, EF2: 2, EF3: 3, EF4: 4, EF5: 5 }, pick = { ef: -1 }; st.add(T.storm, 'showcase').name('SHOWCASE (off = the realistic one)').listen(); st.add({ go: () => storm?.ef5() }, 'go').name('EF5: start it, then touch down (9)'); st.add({ go: () => storm?.start() }, 'go').name('Start a storm now'); st.add({ go: () => storm?.down() }, 'go').name('Skip straight to touchdown'); st.add(pick, 'ef', EF).name('Strength of this one').onChange((v) => storm?.strength(+v < 0 ? null : +v)); const hunts = st.add({ go: () => { hunts.name(storm?.hunt() ? 'Stop steering it at me' : 'Steer it toward me'); } }, 'go').name('Steer it toward me');
  { const pr = st.addFolder('The probe, and the anchors'), C = T.trailer, A = T.anchor; pr.add({ go: () => storm?.probe() }, 'go').name('Put the trailer behind me, ready to hitch'); pr.add({ go: () => storm?.fire() }, 'go').name('Fire the probe now'); pr.add({ go: () => storm?.overme() }, 'go').name('Anchor the truck, tornado over it'); pr.add({ go: () => storm?.snap() }, 'go').name('Snap a chain now');
    for (const [k, a, b, n] of [['sway', 0.3, 3, 'Trailer: how much it swings out'], ['jack', 0, 1.5, 'Trailer: jackknifing under the brakes'], ['tip', 0, 6, 'Trailer: how easily it tips over (0 = never)'], ['pull', 0, 2, 'Trailer: how much the truck feels it'], ['reach', 0.4, 3, 'Hitch: how close is close enough (m)'], ['fire', 5, 90, 'Probe fires within (m, for an EF2)'], ['sensors', 1, 24, 'How many sensors']]) pr.add(C, k, a, b, k === 'sensors' ? 1 : 0.05).name(n); pr.add(A, 'hold', 0.25, 3, 0.05).name('Anchors: how strong'); pr.add(A, 'snap', 0, 10, 0.1).name('Anchors: how often an EF5 breaks one, x'); pr.add(T.storm, 'cam', 0, 30, 0.5).name('Probe-cam: how long (s)'); }
  const maps = st.add({ go: () => { maps.name(storm?.map() ? 'Hide the map' : 'Show its path on a map'); } }, 'go').name('Show its path on a map'); st.add({ go: () => storm?.end() }, 'go').name('That will do (it lifts)');
  { const near = st.addFolder('Chasing and filming it'); near.add({ go: () => storm?.here() }, 'go').name('Put a tornado 100 m in front of me'); near.add({ go: () => storm?.kaboom() }, 'go').name('Blow up the nearest power line now'); near.add({ go: () => storm?.herd() }, 'go').name('Send the herd into the funnel'); near.add({ go: () => storm?.book() }, 'go').name('Open the scrapbook'); near.add({ go: () => storm?.forget() }, 'go').name('Empty the scrapbook');
    near.add(T.storm, 'travel', 1, 16, 0.1).name('How fast the tornado goes (m/s)').listen(); near.add(T.chase, 'reach', 50, 600, 10).name('Chasing counts within (m)'); near.add(T.chase, 'pay', 0, 4, 0.1).name('Chase points: x'); near.add(T.power, 'live', 0, 120, 1).name('Downed lines spark for (s)'); near.add(T.power, 'stall', 0, 5, 0.1).name('A zap stops the kart for (s)'); near.add(T.power, 'birds').name('Birds on the wires');
    near.add(T.film, 'close', 0, 9000, 100).name('Photo: how close, at most'); near.add(T.film, 'fill', 0, 5000, 100).name('Photo: how much it fills, at most'); near.add(T.film, 'base', 0, 3000, 50).name('Photo: its foot in the shot'); near.add(T.film, 'ef', 0, 1500, 10).name('Photo: each EF step'); near.add(T.film, 'bonus', 0, 4, 0.1).name('Photo: extras, x'); near.add(T.film, 'blur', 0, 1, 0.05).name('Photo: what a blur costs'); }
  { const sg = st.addFolder('Its stages'), L = T.storm.look, next = sg.add({ go: () => { next.name(`Next stage (now: ${storm?.step()})`); } }, 'go').name('Next stage'); ['building', 'wall cloud', 'clear slot and gust', 'funnel', 'touchdown', 'organizing', 'mature', 'decay', 'decay, and a second tornado'].forEach((n, i) => sg.add({ go: () => storm?.stage(i) }, 'go').name(`${i + 1}. ${n[0].toUpperCase()}${n.slice(1)}`)); sg.add(pick, 'ef', EF).name('Its rating').onChange((v) => storm?.strength(+v < 0 ? null : +v)); sg.add(L, 'wrap').name('Rain wrap (EF4 and up)').listen(); sg.add(L, 'small').name('Extra vortices (EF4 and up)').listen();
    for (const [k, n, hi] of [['building', 'Building', 180], ['wall', 'Wall cloud', 90], ['gust', 'Clear slot and gust', 60], ['funnel', 'Funnel', 60], ['organize', 'Organizing', 90], ['mature', 'Mature', 300], ['decay', 'Decay', 90]]) sg.add(T.storm.times, k, 2, hi, 1).name(`${n}: seconds (the next storm)`); sg.add(T.storm, 'second', 0, 1, 0.05).name('A second tornado: how often'); sg.add(T.storm, 'moods').name('It turns, dashes and stalls'); for (const [k, n] of [['turn', 'turn hard'], ['dash', 'come at me'], ['stall', 'stall']]) sg.add({ go: () => storm?.mood(k) }, 'go').name(`Make it ${n}`); }
  { const lk = st.addFolder('How it looks'), L = T.storm.look;  lk.add(T.storm, 'detail', { 'It decides': 0, 'Everything': 1, 'Lower (phones)': 2 }).name('How much detail'); for (const [k, n] of Object.entries({ wall: 'The wall cloud', scud: 'Ragged cloud under it', curtain: 'Rain and hail curtains', wrap: 'Rain wrapped round an EF4 or EF5', shell: 'The soft outer funnel', haze: 'Thin dust round the bottom', rags: 'Ragged bits off its edge', skirt: 'Swirling dust at its foot', chunks: 'Bigger pieces flung out', small: 'Extra vortices round an EF4 or EF5', track: 'The track it leaves', lens: 'Rain and dirt on the camera' })) lk.add(L, k).name(n); lk.add(L, 'shake', 0, 3, 0.05).name('Camera shake near it'); }
  { const cc = st.addFolder('CLEAN CHASE'), m = { v: 100 }; cc.add({ go: () => storm?.clean.now() }, 'go').name('Start one now'); cc.add(m, 'v', 0, 100, 1).name('Set the INSURANCE meter (%)').onChange((v) => storm?.clean.set(v)); for (const [k, n] of [['kart', 'Kart'], ['truck', 'Monster truck'], ['tank', 'Tank']]) cc.add(T.clean, k, 10, 180, 1).name(`${n}: how long (s)`); cc.add(T.clean, 'reach', 50, 500, 10).name('Stay within (m)'); }
  { const pl = st.addFolder('The photo list'), p = { id: 'touchdown' }; pl.add(T.film, 'boxes').name('Show what each photo saw'); pl.add(p, 'id', storm?.photos?.ids || { TOUCHDOWN: 'touchdown' }).name('This one:'); pl.add({ go: () => storm?.photos.fill(p.id) }, 'go').name('Fill it with what is on the screen'); pl.add({ go: () => storm?.photos.clear(p.id) }, 'go').name('Empty it'); pl.add({ go: () => storm?.photos.fill() }, 'go').name('Fill all the empty ones'); pl.add({ go: () => storm?.photos.clear() }, 'go').name('Empty the whole list'); pl.add({ go: () => storm?.photos.open() }, 'go').name('Open the list'); }
  { const cl = st.addFolder('The sounds right beside it'); [['Wind', 100], ['Howl', 100], ['Light debris', 80], ['Heavy debris', 60]].forEach(([n, far], i) => { cl.add(T.storm.close, `at${i + 1}`, 1, Math.min(80, far), 1).name(`${n}: from how far (m)`); cl.add(T.storm.close, `vol${i + 1}`, 0, 2, 0.05).name(`${n}: how loud`); }); }
  { const bi = st.addFolder('The birds'); bi.add(T.storm, 'birds', 0, 2, 0.05).name('How strongly wind moves the birds'); bi.add({ go: () => storm?.birds() }, 'go').name('Put a flock next to the tornado'); }
  { const tw = st.addFolder('The water tower, and the turbines'); for (const [n, k] of Object.entries({ 'towards the houses': 0, 'towards the woods': 1, 'towards the creek': 2, 'towards the road': 3 })) tw.add({ go: () => farm?.topple(k) }, 'go').name('Topple the tower ' + n); tw.add({ go: () => farm?.mill() }, 'go').name('Topple the nearest turbine'); tw.add({ go: () => farm?.blade() }, 'go').name('Snap a blade off it'); }
  st.add(T.storm, 'every', 1, 40, 0.5).name('One every (minutes of driving)'); st.add(T.storm, 'strength', EF).name('How strong they get'); st.add(T.storm, 'wide', 0.4, 4, 0.05).name('How wide it destroys: x').listen(); st.add(T.storm, 'funnel', 0.4, 2, 0.05).name('How big the funnel is: x').listen(); st.add(T.storm, 'travel', 1, 16, 0.1).name('How fast it travels (m/s)'); st.add(T.storm, 'pullKart', 0, 3, 0.05).name('Wind on the kart'); st.add(T.storm, 'pullTruck', 0, 3, 0.05).name('Wind on the truck'); st.add(T.storm, 'pullTank', 0, 3, 0.05).name('Wind on the tank'); st.add(T.storm, 'sound', 0, 2, 0.05).name('Storm sounds'); st.add(T.storm, 'siren', 0, 2, 0.05).name('Siren'); st.add(T.storm, 'on').name('Storms come by themselves');
  // the plow and the wrecking ball that are yours (gear.js, carve.js). Not in PLEASE DRINK AGAIN
  if (equip) {
    const eq = f('EQUIPMENT'), E = T.gear; eq.add(E, 'power', 0.3, 3, 0.05).name('PLOW POWER'); eq.add(E, 'resist', 0, 3, 0.05).name('HOUSE RESISTANCE'); eq.add(E, 'loose', 0.2, 2, 0.05).name('MOST LOOSE PIECES (x)'); eq.add({ go: () => equip.unlock('plow') }, 'go').name('UNLOCK PLOW'); eq.add({ go: () => equip.unlock('ball') }, 'go').name('UNLOCK BALL'); eq.add({ go: () => equip.lock() }, 'go').name('LOCK BOTH');
    const b1 = eq.add({ go: async () => { b1.name((await copy('EQUIPMENT ' + JSON.stringify({ plowPower: E.power, houseResistance: E.resist, mostLoosePieces: E.loose }, null, 1))) ? 'COPIED. PASTE IT TO ME.' : 'COPY VALUES'); setTimeout(() => b1.name('COPY VALUES'), 2200); } }, 'go').name('COPY VALUES');
  }
  // the weather of I MUST MONSTER TRUCK! (weather.js; the numbers it starts with are config/kart-weather.json)
  if (weather) {
    const we = f('WEATHER'), { R, C } = weather, go = (fn) => () => { fn(); show(); }, v = { rain: 0, wet: 0, wind: 0, readout: false }; let ice = null; const show = () => { v.rain = R.fall; v.wet = R.wet; v.wind = R.blow; ice?.name(R.frozen ? 'FROZEN. PRESS TO LET IT GO ON' : 'FREEZE WEATHER'); sliders.forEach((c) => c.updateDisplay()); }, sliders = [];
    for (const [k, n] of Object.entries(weather.NAMES)) if (k !== 'clearing') we.add({ go: go(() => (weather[k] || weather.set)(k)) }, 'go').name(n); we.add({ go: go(() => weather.lightning()) }, 'go').name('LIGHTNING NOW'); if (weather.bolt) for (const [k, n] of [[60, 'CLOSE'], [300, 'MEDIUM'], [1400, 'FAR']]) we.add({ go: go(() => weather.bolt(k)) }, 'go').name('LIGHTNING ' + n);
    { const A = C.auto; we.add(A, 'on').name('AUTOMATIC WEATHER').listen(); we.add(A, 'fast').name('FAST WEATHER (10 times as quick)').listen(); we.add(A, 'rain', 2, 30, 0.5).name('Rain: one every (minutes of driving)'); we.add(A, 'tornado', 0, 1, 0.01).name('Chance that a thunderstorm becomes a tornado'); we.add(A, 'length', 0.2, 4, 0.05).name('How long each stage lasts: x'); we.add(A, 'speed', 0.2, 4, 0.05).name('How fast it changes: x'); } we.add({ go: go(() => weather.dry()) }, 'go').name('DRY EVERYTHING'); ice = we.add({ go: go(() => weather.freeze()) }, 'go').name('FREEZE WEATHER');
    sliders.push(we.add(v, 'rain', 0, 1, 0.01).name('Rain').onChange((q) => weather.pour(q)), we.add(v, 'wet', 0, 1, 0.01).name('Wetness (freeze it to keep it there)').onChange((q) => weather.soakTo(q)), we.add(v, 'wind', 0, 1, 0.01).name('Wind').onChange((q) => weather.blow(q)));
    we.add(C.sliders, 'forward', 0.4, 1.3, 0.01).name('Forward grip when soaked: x'); we.add(C.sliders, 'sideways', 0.4, 1.3, 0.01).name('Sideways grip when soaked: x'); we.add(C.sliders, 'trailer', 0, 1, 0.01).name('Trailer: share of the grip it loses'); we.add(C.wetness, 'dry', 10, 600, 5).name('Drying time (s)'); we.add(C.puddles, 'size', 0, 1.5, 0.05).name('Puddle size');
    we.add(v, 'readout').name('Show the readout').onChange((q) => weather.readout(q)); const b1 = we.add({ go: async () => { const r2 = (q) => Math.round(q * 100) / 100; b1.name((await copy('WEATHER ' + JSON.stringify({ rain: r2(R.fall), wetness: r2(R.wet), wind: r2(R.blow), forwardGrip: C.sliders.forward, sidewaysGrip: C.sliders.sideways, trailerGrip: C.sliders.trailer, dryingTime: C.wetness.dry, puddleSize: C.puddles.size, automatic: C.auto.on, rainEvery: C.auto.rain, tornadoChance: C.auto.tornado, stageLength: C.auto.length, changeSpeed: C.auto.speed }, null, 1))) ? 'COPIED. PASTE IT TO ME.' : 'COPY VALUES'); setTimeout(() => b1.name('COPY VALUES'), 2200); } }, 'go').name('COPY VALUES');
    setInterval(() => { if (!we._closed && !gui._closed && !gui._hidden) show(); }, 300);
  }
  const sk = f('SKY'); sk.add(T.sky, 'storm', 0, 1, 0.01).name('Fair to storm'); sk.add(T.sky, 'cover', 0, 2, 0.05).name('How many clouds'); sk.add(T.sky, 'wind', 0, 8, 0.1).name('Wind up there'); sk.add(T.sky, 'rainbow', 0, 1, 0.05).name('A rainbow after: how often'); sk.add({ go: () => storm?.rainbow() }, 'go').name('Rainbow now');
  const wd = f('WORLD'); wd.add(T.world, 'watch').name('Warn if anything near me is not loaded'); wd.add(T.world, 'squares').name('Show the squares loading'); wd.add(T.world, 'frames').name('Show the frame time'); wd.add({ go: () => tour?.forget() }, 'go').name('Start the frame time again'); for (const [id, name] of tour?.names || []) wd.add({ go: () => tour.go(id) }, 'go').name(`Take me to ${id}: ${name}`); wd.add({ go: () => tour?.picture() }, 'go').name('Picture of the whole world from above');
  for (const [k, n] of [['bridge', 'the county bridge'], ['tower', 'the water tower'], ['mills', 'the wind turbines'], ['lake', 'the lake']]) wd.add({ go: () => farm?.visit(k) }, 'go').name('Take me to ' + n); wd.add({ go: () => tour?.creek() }, 'go').name('Picture of the whole creek from above');
  const fm = f('FARM'); for (const [k, n] of [['corn', 'the corn'], ['coop', 'the coop'], ['cows', 'the cow field']]) fm.add({ go: () => farm?.visit(k) }, 'go').name('Take me to ' + n); fm.add({ go: () => farm?.charge() }, 'go').name('Make the bull charge now'); fm.add({ go: () => farm?.sprint() }, 'go').name('Send the cat after the chickens now'); fm.add({ go: () => farm?.circle() }, 'go').name('Flatten a crop circle');
  fm.add(T.farm, 'anger', 0, 5, 0.1).name('How easily the bull minds'); fm.add(T.farm, 'chase', 10, 200, 5).name('How far it chases you (m)'); fm.add(T.farm, 'knock', 0, 3, 0.05).name('How hard it hits'); fm.add(T.farm, 'corn', 0.4, 1.8, 0.05).name('How tall the corn is'); fm.add(T.farm, 'dense', 0.1, 1, 0.05).name('How thick the corn is');
  const rc = f('BOTTLENECK'); for (const [k, n] of [['start', 'the start'], ['neck', 'the neck'], ['body', 'the body'], ['label', 'the label'], ['base', 'the base'], ['yard', 'the stunt yard'], ['outside', 'the gate']]) rc.add({ go: () => race?.go(k) }, 'go').name('Take me to ' + n);
  rc.add({ go: () => race?.picture() }, 'go').name('Picture of the whole track from above'); for (const [o, n] of [[T.race, 'Kart'], [T.race.truck, 'Monster truck'], [T.race.tank, 'Tank']]) { const f = rc.addFolder(`${n}: lap times`); f.add(o, 'gold', 20, 180, 0.5).name('Gold lap (s)'); f.add(o, 'silver', 20, 180, 0.5).name('Silver lap (s)'); f.add(o, 'bronze', 20, 240, 0.5).name('Bronze lap (s)'); f.add(o, 'dioko', 30, 180, 0.5).name('DIOKO ghost laps in (s)'); f.close(); }
  rc.add(T.race, 'ghostMe').name('Ghost: your best lap'); rc.add(T.race, 'ghostD').name('Ghost: DIOKO'); rc.add(T.race, 'wall', 0.3, 2.5, 0.05).name('Wall ride grip'); rc.add(T.race, 'jumps', 0.4, 1.6, 0.05).name('Jump heights'); rc.add(T.race, 'drift', 0, 4, 0.1).name('Drift scoring'); rc.add({ go: () => race?.forget() }, 'go').name('Reset best times and scores');
  const mt = f('Monster truck (CAP CRUSHER)', true), M = T.truck; trickFolder(mt, M, 'CAP CRUSHER', true);
  mt.add(M, 'power', 2, 30, 0.1).name('Power');
  mt.add(M, 'weight', 0.4, 3, 0.01).name('Weight');
  mt.add(M, 'topSpeed', 6, 40, 0.1).name('Top speed (m/s)'); mt.add(M, 'dirt', 0, 2, 0.05).name('Dirt off the tyres'); mt.add(M, 'hillLoose', 0, 1.8, 0.05).name('Big hill: looseness'); mt.add(M, 'hillPull', 0, 2, 0.05).name('Big hill: pull');
  mt.add(M, 'softness', 0.25, 3, 0.01).name('Suspension softness');
  mt.add(M, 'travel', 0.2, 1.6, 0.01).name('Suspension travel (m)');
  mt.add(M, 'damping', 0.03, 0.9, 0.01).name('Bounce dies away');
  mt.add(M, 'rearSteer', 0, 1.6, 0.01).name('Rear steering');
  mt.add(M, 'lock', 0.2, 0.8, 0.01).name('Front steering lock');
  mt.add(M, 'air', 0, 3, 0.01).name('Tipping in the air');
  mt.add(M, 'nitro', 0, 4, 0.01).name('Nitro power');
  mt.add(M, 'nitroSpeed', 0, 1.5, 0.01).name('Nitro extra top speed');
  mt.add(M, 'brake', 3, 30, 0.1).name('Brakes');
  mt.add(M, 'gravity', 6, 30, 0.1).name('Gravity');
  mt.add(M, 'wreck', 0, 3, 0.01).name('Breaks houses (0 = no)');
  mt.add(M, 'loseSlow', 0, 0.92, 0.01).name('Wall takes: slow');
  mt.add(M, 'loseMedium', 0, 0.92, 0.01).name('Wall takes: medium');
  mt.add(M, 'loseFast', 0, 0.92, 0.01).name('Wall takes: fast, nitro');
  mt.add(M, 'debrisWeight', 0, 3, 0.01).name('Debris weight');
  mt.add(M, 'debrisGrip', 0.2, 2.5, 0.01).name('Debris grip');
  mt.add(M, 'timber', 0, 3, 0.01).name('Knocks trees down (0 = no)');
  mt.add(M, 'camHeight', 2, 12, 0.05).name('Camera height');
  mt.add(M, 'camDistance', 5, 25, 0.1).name('Camera distance');
  mt.add(M, 'camShake', 0, 3, 0.01).name('Camera shake');
  mt.add(M, 'engineSound', 0, 1.6, 0.01).name('V8 loudness');
  mt.add(M, 'softTyres').name('Round tires that balloon (as FLIP TOP)');
  flipFolder(f('FLIP TOP', true), T.flip, DEFAULTS.flip, flip); flipFolder(f('CAP CRUSHER: SHAKEN', true), T.shaken, DEFAULTS.shaken, shaken, 'SHAKEN');
  const gp = f('GRAND PRIZE tank', true), K = T.tank;
  for (const [k, a, b, c, n] of [['stiffness', 0.3, 3, 0.01, 'Suspension stiffness'], ['damping', 0.05, 1, 0.01, 'Suspension damping'], ['travel', 0.1, 0.6, 0.01, 'Suspension travel (m)'], ['power', 1, 20, 0.1, 'Acceleration'], ['topSpeed', 3, 35, 0.1, 'Top speed (m/s)'], ['brake', 1, 25, 0.1, 'Braking'], ['weight', 0.3, 4, 0.01, 'Weight'], ['pivot', 0.1, 3, 0.01, 'Turning on the spot'], ['turn', 0.1, 2, 0.01, 'Turning at speed'], ['gravity', 6, 30, 0.1, 'Gravity'], ['tracks', 0, 2, 0.01, 'Track marks and dirt'],
    ['turretSpeed', 0.1, 4, 0.01, 'Turret speed'], ['gunUp', 0.1, 0.8, 0.01, 'Gun goes up to'], ['gunDown', 0.02, 0.4, 0.01, 'Gun goes down to'], ['reload', 0.2, 10, 0.1, 'Reload (s)'], ['recoil', 0, 6, 0.05, 'Recoil'], ['shellSpeed', 30, 300, 1, 'Shell speed (m/s)'], ['blast', 0.3, 3, 0.01, 'Explosion size'], ['houses', 0, 3, 0.01, 'Damage to houses (0 = none)'], ['mgRate', 2, 25, 0.5, 'Machine gun: shots a second'], ['mgSpread', 0, 0.05, 0.001, 'Machine gun: spread'],
    ['look', 0.2, 3, 0.01, 'Stick and thumb: look speed'], ['camHeight', 3, 20, 0.1, 'Camera height'], ['camDistance', 7, 35, 0.1, 'Camera distance'], ['camFov', 35, 90, 1, 'Camera angle'], ['gunFov', 8, 60, 1, 'Gun view zoom (small = close)'], ['camShake', 0, 3, 0.01, 'Camera shake'], ['engineSound', 0, 2, 0.01, 'Turbine loudness'], ['trackSound', 0, 2, 0.01, 'Tracks loudness'], ['gunSound', 0, 2, 0.01, 'Guns loudness'], ['turretSound', 0, 2, 0.01, 'Turret motor loudness']]) gp.add(K, k, a, b, c).name(n);
  gp.add({ go: () => onBow?.() }, 'go').name('Tie the bow back on');
  const tu = f('Turbo, nitro and heat', true);
  tu.add(T.turbo, 'power', 0, 4, 0.01).name('Turbo power');
  tu.add(T.turbo, 'speed', 0, 1.5, 0.01).name('Extra top speed');
  tu.add(T.turbo, 'heat', 2, 80, 0.5).name('Heat build (% a second)');
  tu.add(T.turbo, 'cool', 0, 50, 0.5).name('Cooling (% a second)');
  tu.add(T.turbo, 'coolStill', 1, 8, 0.1).name('Cooling, standing still x');
  tu.add(T.turbo, 'coolWet', 1, 10, 0.1).name('Cooling, water and mud x');
  tu.add(T.turbo, 'stall', 0, 10, 0.1).name('Stall time (seconds)');
  tu.add(T.turbo, 'sodas', 0, 12, 1).name('Sodas a run').onFinishChange(() => onSodas?.());
  tu.add(T.turbo, 'shudder', 0, 3, 0.01).name('Shudder near the red');
  const g = f('Grip on each surface', true);
  for (const k of Object.keys(T.grip)) g.add(T.grip, k, 0.2, 20, 0.05).name(k[0].toUpperCase() + k.slice(1));
  const wo = f('Woods and quarry', true);
  wo.add(T.woods, 'roots', 0, 2.5, 0.01).name('Roots: how big');
  wo.add(T.woods, 'creek', 0, 4, 0.01).name('Creek: how hard it drags');
  wo.add(T.berm, 'hold', 0, 2.5, 0.01).name('Berms: how hard they hold');
  wo.add(T.berm, 'slide', 0, 2.5, 0.01).name('Berms: back end kicks out');
  wo.add(T.berm, 'burst', 0, 10, 0.1).name('Berms: kick coming out');
  wo.add(T.quarry, 'hill', 0.4, 2, 0.01).name('Steep hills pull back');
  wo.add(T.quarry, 'smash', 0, 16, 0.1).name('Speed to smash the gate');
  wo.add(T.quarry, 'spray', 0, 3, 0.01).name('Gravel thrown');
  const d = f('Drift', true);
  d.add(T.drift, 'plant', 0.5, 4, 0.01).name('Planted when not sliding');
  d.add(T.drift, 'amount', 0, 3, 0.01).name('Back end swings out');
  d.add(T.drift, 'letGo', 0, 0.95, 0.01).name('Grip lost in a drift');
  d.add(T.drift, 'trigger', 0.2, 1, 0.01).name('Slides by itself (1 = never)');
  d.add(T.drift, 'hold', 0, 3, 0.01).name('Drift holds');
  d.add(T.drift, 'catch', 0, 5, 0.01).name('Catches before a spin');
  d.add(T.drift, 'handbrake', 0, 1, 0.01).name('Grip with handbrake');
  const s = f('Steering', true);
  s.add(T.steer, 'bite', 0.3, 2, 0.01).name('Turns sharply at speed');
  s.add(T.steer, 'max', 0.2, 0.9, 0.01).name('Full lock');
  s.add(T.steer, 'speed', 1, 20, 0.1).name('Wheel speed');
  s.add(T.steer, 'highSpeed', 0, 0.9, 0.01).name('Less lock at speed');
  s.add(T.steer, 'response', 1, 25, 0.1).name('Turn response');
  const su = f('Suspension', true);
  su.add(T.susp, 'stiffness', 30, 400, 1).name('Stiffness');
  su.add(T.susp, 'damping', 1, 30, 0.1).name('Damping');
  su.add(T.susp, 'lean', 0, 3, 0.01).name('Body lean');
  su.add(T.susp, 'bump', 0, 3, 0.01).name('Bump kick');
  const j = f('Jumps', true);
  j.add(T.jump, 'height', 0, 2.5, 0.01).name('Jump height');
  j.add(T.jump, 'grab', 0, 1, 0.01).name('Landing grip');
  j.add(T.jump, 'air', 0, 3, 0.01).name('Turning in the air');
  j.add(T.jump, 'noseDip', 0, 2, 0.01).name('Nose dip in the air');
  j.add(T.jump, 'gravity', 6, 30, 0.1).name('Gravity');
  const c = f('Camera', true);
  c.add(T.camA, 'height', 1, 10, 0.05).name('A: chase height');
  c.add(T.camA, 'distance', 2, 15, 0.05).name('A: chase distance');
  c.add(T.camA, 'fov', 40, 90, 1).name('A: field of view');
  c.add(T.camB, 'height', 0.6, 2.2, 0.01).name('B: driver, eye height');
  c.add(T.camB, 'back', -0.2, 2.2, 0.01).name('B: driver, how far back');
  c.add(T.camB, 'fov', 50, 110, 1).name('B: field of view');
  c.add(T.cam, 'lean', 0, 3, 0.01).name('Lean into turns');
  c.add(T.cam, 'pull', 0, 3, 0.01).name('Pull back at speed');
  c.add(T.cam, 'shake', 0, 3, 0.01).name('Landing jolt');
  c.add(T.cam, 'fade', 0, 1, 0.01).name('Trees and poles in the way fade');
  const an = f('Animals');
  an.add(T.life, 'deer').name('Deer'); an.add(T.life, 'deerMost', 0, 6, 1).name('Deer: how many on the map');
  an.add(T.life, 'squirrels').name('Squirrels');
  an.add(T.life, 'birds').name('Birds');
  an.add(T.life, 'bear').name('Bear');
  an.add(T.life, 'bearEvery', 10, 300, 5).name('A bear about every (s)');
  an.add(T.life, 'bearSpeed', 3, 20, 0.1).name('Bear speed (m/s)');
  an.add(T.life, 'bearRun', 3, 40, 1).name('Bear gives up after (s)');
  an.add(T.hood, 'dog').name('Dog');
  an.add(T.hood, 'dogEvery', 10, 300, 5).name('The dog about every (s)');
  an.add(T.hood, 'dogSpeed', 4, 20, 0.1).name('Dog speed (m/s)');
  an.add(T.hood, 'dogRun', 3, 40, 1).name('Dog gives up after (s)');
  an.add(T.hood, 'cats', 0, 4, 1).name('Cats');
  an.add(T.hood, 'traffic', 0, 8, 1).name('Cars driving about');
  an.add(T.hood, 'speed', 3, 15, 0.5).name('How fast they drive (m/s)');
  an.add(T.hood, 'jets').name('Jets');
  an.add(T.hood, 'jetsEvery', 10, 300, 5).name('Jets about every (s)');
  an.add(T.hood, 'sound', 0, 2, 0.05).name('Engines and jets, volume');
  const tr = f('Trash cans and fences');
  tr.add(T.trash, 'bits', 0, 2, 0.01).name('Trash in each can');
  tr.add(T.trash, 'fence', 0, 14, 0.1).name('Speed to break a fence');
  tr.add(T.trash, 'power', 0, 3, 0.01).name('How hard it bursts');
  const so = f('Sound');
  so.add(T.sound, 'volume', 0, 1, 0.01).name('Volume');
  so.add(T.sound, 'engine', 0, 2, 0.01).name('Engine');
  so.add(T.sound, 'squeal', 0, 2, 0.01).name('Tyre screeches');
  so.add(T.sound, 'turbo', 0, 2, 0.01).name('Turbo whine');
  so.add(T.sound, 'nature', 0, 2, 0.01).name('Animals, birds, creek, leaves');
  so.add(T.sound, 'echo', 0, 2, 0.01).name('Echo');
  so.add(T.sound, 'spray', 0, 2, 0.01).name('Gravel and mud');
  so.add(T.sound, 'chain', 0, 3, 0.01).name('Chain rattle');
  so.add(T.sound, 'hits', 0, 2, 0.01).name('Crashes and smashes');
  so.add(T.sound, 'gear', 0, 2, 0.01).name('Probe, trailer and anchors');
  so.add(T.sound, 'gigs', 0, 2, 0.01).name('Pager, SOGGY BUN and deliveries');
  so.add(T.sound, 'crane', 0, 2, 0.01).name('Crane and wrecking ball');
  so.add(T.sound, 'hauling', 0, 2, 0.01).name('Casket, logs and quarry');
  so.add(T.sound, 'door', 0, 2, 0.01).name('HOME’s garage door');
  so.add(T.sound, 'town', 0, 2, 0.01).name('Plow, and the town going back up');
  so.add(T.sound, 'scrape', 0, 2, 0.01).name('Plow: the blade scraping');
  so.add(T.sound, 'bushes', 0, 2, 0.01).name('BUSHES');
  so.add(T.sound, 'rain', 0, 2, 0.01).name('RAIN');
  so.add(T.sound, 'thunder', 0, 2, 0.01).name('THUNDER');
  so.add(T.sound, 'puddles', 0, 2, 0.01).name('PUDDLES');
  so.add(T.sound, 'crowd', 0, 2, 0.01).name('Stadium crowd');
  so.add(T.sound, 'music', 0, 2, 0.01).name('MUSIC (the song, every piece of it)');
  so.add(T.sound, 'opening', 0, 2, 0.01).name('OPENING (the keys screen, the logo)');
  so.add(T.sound, 'stadium', 0, 2, 0.01).name('STADIUM MUSIC');
  so.add(T.sound, 'stadiumEcho', 0, 2, 0.01).name('STADIUM ECHO');
  so.add(T.sound, 'real').name('Use the recorded crashes, tyres and animals');
  so.add(T.sound, 'recorded').name('Use the recorded engines');
  // each of the recordings, as it is (a loop: four seconds of it)
  if (hear) { const ps = so.addFolder('PLAY EACH SOUND'); for (const [k, l] of Object.entries(hear.list)) { const g = ps.addFolder(k); for (const n of l) g.add({ go: () => hear.play(n) }, 'go').name(n.replace(/_/g, ' ')); g.close(); } ps.close(); }

  const acts = {
    save: async () => { info.status = 'Saving…'; info.status = await saveTuning(); stat.updateDisplay(); },
    reset: () => onReset(),
    camera: () => onCamera(),
    stand: () => onStand(),
    engine: () => onEngine(),
    defaults: () => { mergeInto(T, clone(DEFAULTS)); gui.controllersRecursive().forEach((x) => x.updateDisplay()); info.rival(); onChange?.(); },
  };
  gui.add(acts, 'save').name('SAVE these settings to config/go-kart.json');
  const stat = gui.add(info, 'status').name('').disable();
  gui.add(acts, 'reset').name('Reset the kart to the driveway  (T)');
  gui.add(acts, 'stand').name('Stand everything back up, at once (R rebuilds)');
  gui.add(acts, 'engine').name('Engine on or off  (E)');
  gui.add(acts, 'camera').name('Switch camera  (C)');
  gui.add(acts, 'defaults').name('Back to the built-in numbers');
  gui.onChange(() => onChange?.());
  gui.hide();
  return { gui, info, toggle: () => (gui._hidden ? gui.show() : gui.hide()), get open() { return !gui._hidden; } };
}
