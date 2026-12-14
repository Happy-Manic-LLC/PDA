// Debug tuning panel (Tab or ` to toggle).
import GUI from 'lil-gui';
import { T, SOUND_FILES, SYNTH_ROLES, saveTuning, resetTuning } from './tuning.js';
import { features, FEATURES } from './features.js';

export function buildGui(sound, hooks = {}) {
  const gui = new GUI({ title: 'Tuning  (Tab to hide)', width: 330 });
  gui.domElement.style.zIndex = 50;

  const actions = {
    save: async () => {
      status.setValue('Saving...');
      let msg = await saveTuning();
      // bottle type sliders live in their own file: save that too if any of them moved
      if (hooks.bottlesDirty?.()) msg += `. ${await hooks.saveBottles()}`;
      status.setValue(msg);
    },
    revert: () => resetTuning(),
    copy: () => { navigator.clipboard.writeText(JSON.stringify(T, null, 2)); status.setValue('Copied JSON to clipboard'); },
    msg: 'Changes are live. Save to keep them.',
  };
  gui.add(actions, 'save').name('💾 Save as defaults');
  gui.add(actions, 'revert').name('↺ Revert to saved defaults');
  gui.add(actions, 'copy').name('Copy settings JSON');
  const status = gui.add(actions, 'msg').name('').disable();

  const f = T.feel;
  const feel = gui.addFolder('Open feel');
  feel.add(f, 'leverResistance', 0.3, 3, 0.01).name('Lever resistance');
  feel.add(f, 'stiffening', 0, 4, 0.01).name('Resistance build-up');
  feel.add(f, 'popThreshold', 0.3, 1, 0.01).name('Pop threshold');
  feel.add(f, 'openerFollow', 3, 40, 0.5).name('Opener follow (low = heavy)');
  feel.add(f, 'tremor', 0, 3, 0.01).name('Strain tremor');
  feel.add(f, 'capBend', 0, 2.5, 0.01).name('Cap bend amount');
  feel.add(f, 'settleWobble', 0, 1, 0.01).name('Let-go wobble');
  feel.add(f, 'hookTolerance', 10, 120, 1).name('Hook tolerance (px)');
  feel.add(f, 'launchForce', 0.2, 3, 0.01).name('Cap launch force');
  feel.add(f, 'capSpin', 0, 3, 0.01).name('Cap spin');
  feel.add(f, 'shake', 0, 3, 0.01).name('Shake strength');
  feel.add(f, 'hitstopMs', 0, 400, 1).name('Slowdown length (ms)');
  feel.add(f, 'hitstopScale', 0.02, 1, 0.01).name('Slowdown speed (1 = off)');
  feel.add(f, 'openerKick', 0, 2, 0.01).name('Opener kick on pop');
  feel.add(f, 'openerRestAngle', -0.5, 1.4, 0.01).name('Opener droop at rest');
  feel.add(f, 'openerRoll', -1.2, 1.2, 0.01).name('Opener roll at rest');
  feel.add(f, 'openerYaw', -0.5, 1.5, 0.01).name('Opener handle direction');
  feel.add(f, 'inspectDistance', 7, 30, 0.1).name('Read distance (cm)');
  feel.add(f, 'inspectHold', 0, 6, 0.1).name('Auto put-down (s, 0 = click)');
  feel.add(f, 'swapSeconds', 0.15, 2, 0.01).name('New bottle slide time');
  feel.add(f, 'putDownDelay', 0, 1.5, 0.01).name('Hold opened bottle (s)');
  feel.add(f, 'putDownSeconds', 0.15, 1.5, 0.01).name('Set-down time (s)');
  feel.add(f, 'putDownEnergy', 0, 2.5, 0.01).name('Set-down energy (arc, swing, rock)');
  feel.add(f, 'gasAt', 0.3, 1, 0.01).name('Gas hisses out at (lever 0-1)');
  feel.add(f, 'fizzVfx', 0, 3, 0.01).name('Fizz VFX amount');
  feel.add(f, 'dingSpeed', 0, 150, 1).name('Ding: min opener speed (cm/s)');
  feel.add(f, 'printFlaw', 0, 1.5, 0.01).name('Cap print flaws (new caps)');
  feel.add(f, 'printContrast', 0, 2, 0.01).name('Cap print contrast (new caps)');

  const cp = gui.addFolder('Clean pop (pop between heartbeats)').close();
  const P = T.pop;
  cp.add(P, 'gapLow', 0.1, 0.9, 0.01).name('Calm gap when the monitor shows (part of a beat)');
  cp.add(P, 'gapHigh', 0.1, 0.9, 0.01).name('Calm gap at 200 BPM (part of a beat)');
  cp.add(P, 'forgive', 0, 0.15, 0.005).name('Timing forgiveness (s at each end)');
  cp.add(P, 'bonusLow', 0, 3, 0.05).name('Clean pop bonus when the monitor shows (0.6 = +60%)');
  cp.add(P, 'bonusHigh', 0, 6, 0.05).name('Clean pop bonus at 200 BPM');
  cp.add(P, 'yankSlip', 2, 30, 0.5).name('Yank on a beat slips at (lever lengths per s)');
  cp.add(P, 'calmShake', 0, 1, 0.01).name('Shake left in the calm gap (1 = no pulses)');
  cp.add(P, 'beatKick', 0, 3, 0.05).name('Jolt on each beat');
  cp.add(P, 'beatVolume', 0, 1, 0.01).name('Heartbeat volume while the monitor is up');
  cp.add(P, 'sloppyFoam', 0, 4, 0.05).name('Extra foam on a sloppy pop');
  cp.add(f, 'heartShowBpm', 70, 200, 1).name('Monitor shows (and timing starts) from BPM');

  const loop = gui.addFolder('Loop (drink, pack, deposit)').close();
  loop.add(f, 'drinkSeconds', 0.3, 3, 0.05).name('Drink time (s)');
  loop.add(f, 'drinkTilt', 0, 1.2, 0.01).name('Drink tip toward you');
  loop.add(f, 'tossSeconds', 0.15, 1.5, 0.01).name('Toss the empty away: time (s)');
  loop.add(f, 'packSize', 1, 12, 1).name('Bottles per pack (next pack)');
  loop.add(f, 'depositCents', 0, 50, 1).name(features.on('cash') ? 'Deposit per empty (cents)' : 'Deposit per empty (cents: x points a cent, below)');
  if (!features.on('cash')) loop.add(f, 'centPoints', 0, 10, 0.5).name('Cash parked: points a cent pays (deposits, stamps)');

  // ---------- bottle types (config/bottles.json) ----------
  // One folder per type. The numbers are the same ones as in the file; Save writes them back to it.
  if (hooks.bottleTypes) {
    const bt = gui.addFolder('Bottle types (the mixed six-pack)').close();
    const bmsg = { msg: 'Numbers are times the standard bottle (1 = the same)' };
    const say = (m) => { bmsg.msg = m; bmsgCtl.updateDisplay(); };
    const touched = () => hooks.bottlesTouched();
    bt.add({ save: async () => say(await hooks.saveBottles()) }, 'save').name('💾 Save bottle types (config/bottles.json)');
    bt.add({ reload: async () => { say(await hooks.reloadBottles()); fill(); } }, 'reload').name('↺ Reload bottles.json');
    const bmsgCtl = bt.add(bmsg, 'msg').name('').disable();
    bt.add(hooks.bottlePack(), 'minSpecial', 0, 5, 1).name('At least this many non-standard bottles per pack').onChange(touched);
    let folders = [];
    const fill = () => {
      for (const fo of folders) fo.destroy();
      folders = hooks.bottleTypes().map((t) => {
        const fo = bt.addFolder(`${t.name} (${t.id})`).close();
        const n = (key, lo, hi, step, name) => fo.add(t, key, lo, hi, step).name(name).onChange(touched);
        n('weight', 0, 200, 1, 'How often it turns up (weight)');
        n('firstBottle', -1, 200, 1, 'Turns up once you have opened this many bottles (-1: by pack)');
        n('firstPack', 1, 40, 1, '...or (firstBottle -1) first appears in pack number');
        n('caffeine', -2, 6, 0.05, 'Caffeine (below 0 calms you)');
        n('fullness', 0, 4, 0.05, 'Fullness');
        n('bladder', 0, 4, 0.05, 'Bladder');
        n('drinkTime', 0.2, 3, 0.05, 'Drink time');
        n('deposit', 0, 5, 0.1, 'Deposit');
        n('luck', 0, 10, 0.05, 'Prize odds (winners this much more often)');
        n('popWindow', 0.2, 1.5, 0.05, 'Clean pop window (calm gap)');
        n('heartJump', 0, 120, 1, 'Heart jumps while in hand (BPM)');
        fo.add(t, 'sloppyLosesPrize').name('A sloppy pop loses the prize').onChange(touched);
        fo.add(t, 'rule', { 'The usual way': '', 'Warm: arrives shaken, no condensation': 'warm', 'Rusty cap: bends first, opens on the second lever': 'rusty', 'Twist-off: the opener will not grip it': 'twist' }).name('How it opens (new bottles)').onChange(touched);
        fo.add(t, 'tool', { 'The bottle opener': 'opener', 'Your hand (twist it off)': 'hand' }).name('Opened with (new bottles)').onChange(touched);
        n('size', 0.4, 1.2, 0.01, 'Size (new bottles)');
        fo.addColor(t, 'tint').name('Drink colour (new bottles)').onChange(touched);
        fo.addColor(t, 'labelColor').name('Label colour (new bottles)').onChange(touched);
        fo.add(t, 'machine').name('A machine writes some of its caps (the DIOKO-KOLA tricks)').onChange(touched);
        fo.add(t, 'labelFocus', 0, 1, 0.01).name('Front label: part that faces you (0 left, 1 right; next bottle)').onChange(touched);
        fo.add(t, 'labelLift', 0, 1, 0.01).name('Front label: lift dark art (next bottle)').onChange(touched);
        fo.add(t, 'promoSticker').name('LOOK UNDER CAP sticker on its label (next bottle)').onChange(touched);
        return fo;
      });
    };
    fill();
    const R = T.rules, ru = bt.addFolder('Warm, rusty and twist-off: how they open').close();
    ru.add(R, 'warmSettle', 1, 6, 0.1).name('Warm: settles this many times slower if left alone');
    ru.add(R, 'warmTap', 1, 4, 0.1).name('Warm: each tap settles it this many times more');
    ru.add(R, 'rustyLevers', 1, 4, 1).name('Rusty cap: levers it takes (new bottles)');
    ru.add(R, 'grandpaPerk', 0, 6, 1).name("After GRANDPA'S: bottles the opener stands up");
    ru.add(R, 'perkAngle', 0, 1.4, 0.01).name("After GRANDPA'S: how far up");
    ru.add(R, 'rustyStiff', 0.6, 2.5, 0.05).name('Rusty cap: how stiff the lever is');
    ru.add(R, 'rustyBend', 0, 0.6, 0.01).name('Rusty cap: how bent it stays after a lever');
    ru.add(R, 'handTurns', 0.5, 4, 0.05).name('By hand: turns to get the cap off');
    ru.add(R, 'handSlip', 0.4, 4, 0.05).name('By hand: fastest turn before the hand slips (turns a second)');
    ru.add(R, 'handHeart', 0, 0.9, 0.01).name('By hand: how much a racing heart lowers that');
    ru.add(R, 'arrowsSize', 1.05, 3, 0.01).name('By hand: turn-this-way arrows: how far out round the cap (cap radii)');
    ru.add(R, 'arrowsSpin', 0, 3, 0.05).name('By hand: how fast the arrows creep round while waiting');
    ru.add(R, 'handReach', 1, 8, 0.1).name('By hand: mouse press counts within (cap radii)');
    // DIOKO-KOLA (and any type marked machine: true): the bubble gum kola written by a machine
    const D = T.dioko, dk = bt.addFolder('DIOKO-KOLA: the machine').close();
    dk.add(D, 'fakeWins', 0, 1, 0.01).name('Hallucinated wins: share of its losing caps');
    dk.add(D, 'settle', 0.3, 4, 0.05).name('A win shows this long before it settles (s)');
    dk.add(D, 'glitch', 0.1, 2, 0.05).name('The glitch as it settles lasts (s)');
    dk.add(D, 'apology', 0, 100, 1).name('Apology for a fake win (points)');
    dk.add(D, 'machine', 0, 1, 0.01).name('Its own caps: share of the losing caps the cap writer leaves');
    dk.add(D, 'pickChance', 0, 1, 0.01).name('Picks itself for you: chance, once a pack');
    dk.add(D, 'y2k', 0, 0.5, 0.005).name('Y2K: chance an open flickers the cash to 00/00/00');
    dk.add(D, 'y2kSeconds', 0.5, 10, 0.1).name('Y2K: for how long (s)');
    const W = T.writer;
    dk.add(W, 'rivalFrom', 0, 1, 0.01).name('Cap writer threatened: chance on a losing cap, from the first DIOKO');
    dk.add(W, 'rivalPer', 0, 0.1, 0.001).name('...plus this for each DIOKO-KOLA opened');
    dk.add(W, 'rivalMax', 0, 1, 0.01).name('...up to');
  }

  // ---------- label art and the arrival ----------
  {
    const L = T.labels, la = gui.addFolder('Labels & arrival (kits, sticker, whole-bottle view)').close();
    const lmsg = { msg: hooks.kitsInfo?.() || '' };
    const lsay = (m) => { lmsg.msg = m; lmsgCtl.updateDisplay(); };
    const lmsgCtl = la.add(lmsg, 'msg').name('').disable();
    if (hooks.demoKits) {
      la.add({ demo: !!hooks.demoKitsOn?.() }, 'demo').name('Made-up kits (try the layout without art)').onChange((v) => lsay(hooks.demoKits(v)));
      la.add({ reload: async () => lsay(await hooks.reloadKits()) }, 'reload').name('↺ Reload kits (after tools/import-kits.html)');
      la.add({ go: () => hooks.seeArrival(false) }, 'go').name('▶ Play the arrival again');
      la.add({ go: () => hooks.seeArrival(true) }, 'go').name('▶ Play it as a brand seen for the first time');
    }
    la.add(L, 'arriveHold', 0, 3, 0.05).name('Arrival: whole bottle shown for (s, 0 = off)');
    la.add(L, 'arriveFirst', 0, 4, 0.05).name('Arrival: extra the first time a brand turns up (s)');
    la.add(L, 'arriveEase', 0.1, 1.5, 0.01).name('Arrival: move to the cap view takes (s)');
    la.add(L, 'frontWrap', 60, 200, 1).name('Front label: wrap (degrees = its size)');
    la.add(L, 'frontY', 2, 15, 0.05).name('Front label: height of its middle (cm)');
    la.add(L, 'frontMaxH', 4, 11, 0.1).name('Front label: tallest it may be (cm)');
    la.add(L, 'frontWideMax', 120, 300, 5).name('Front label: furthest a wide one wraps (deg)');
    la.add(L, 'neckH', 0.6, 3, 0.02).name('Neck label: tallest it may be (cm)');
    la.add(L, 'neckWrap', 60, 350, 1).name('Neck label: furthest it may wrap (degrees)');
    la.add(L, 'neckY', 18.5, 22.3, 0.02).name('Neck label: height of its middle (cm)');
    la.add(L, 'stickerSize', 1, 4, 0.02).name('Sticker: size (cm across)');
    la.add(L, 'stickerIn', -2, 4, 0.05).name("Sticker: in from the label's right edge (cm)");
    la.add(L, 'stickerDown', -3, 4, 0.05).name("Sticker: below the label's top edge (cm)");
    la.add(L, 'stickerTilt', -45, 45, 1).name('Sticker: tilt (degrees)');
    la.add(L, 'capPrint', 0.5, 1.45, 0.01).name('Cap top print: radius (cm)');
    const wv = la.addFolder('Whole-bottle view (where the bottle is held)').close();
    wv.add(L, 'showX', -14, 8, 0.1).name('Sideways (cm)');
    wv.add(L, 'showY', -6, 12, 0.1).name('Up (cm)');
    wv.add(L, 'showZ', -25, 13, 0.1).name('Toward you (cm, smaller = further off)');
    wv.add(L, 'showLean', -10, 20, 0.5).name('Top leans toward you (degrees)');
    wv.add(L, 'showTilt', -10, 20, 0.5).name('Top leans right (degrees)');
  }

  const pr = gui.addFolder('Pressure (caffeine, slips, shaken)').close();
  pr.add(f, 'caffeinePerBottle', 0, 0.6, 0.01).name('Caffeine per bottle');
  pr.add(f, 'caffeineHalfLife', 5, 180, 1).name('Caffeine half-life (s)');
  pr.add(f, 'jitterStrength', 0, 3, 0.01).name('Jitter strength');
  pr.add(f, 'settleTime', 0.5, 15, 0.1).name('Shaken bottle settle time (s)');
  pr.add(f, 'settleTap', 0, 1.5, 0.01).name('Each tap on the bottle saves (s)');
  pr.add(f, 'jitterErratic', 0, 3, 0.01).name('Jitter jerkiness (sudden jerks)');
  pr.add(f, 'shakeBite', 0, 1, 0.01).name('Shake difficulty (how much it gets in your way)');
  pr.add(f, 'fullAt', 1, 24, 1).name('Full after (bottles)');
  pr.add(f, 'fullHalfLife', 30, 1200, 10).name('Fullness half-life (s)');
  pr.add(f, 'hookGrip', 0.05, 1.5, 0.01).name('Hook grip (cm of shake before it misses)');

  const bl = gui.addFolder('Bladder run (how many bottles before you go)').close();
  bl.add(f, 'bladderRun').name('Bladder run on');
  {
    const fl2 = bl.addFolder('The flush handle').close();
    fl2.add(T.flush, 'catchDeg', 20, 85, 1).name('How far down it turns before it catches (degrees)');
    fl2.add(T.flush, 'nagAfter', 1, 15, 0.5).name('Seconds before "...you gonna flush?"');
    fl2.add(T.flush, 'cardAfter', 0.8, 4, 0.1).name('Seconds from the flush to the run card');
    fl2.add(T.flush, 'jamHold', 1, 6, 0.1).name('Too late: seconds the jammed handle is shown');
    fl2.add(T.flush, 'size', 0.5, 1.6, 0.02).name('Size');
  }
  const rd = gui.addFolder('Cap jar & shooting rounds').close();
  const R = T.round;
  rd.add(R, 'enabled').name('Cap jar on (rounds)');
  rd.add(R, 'shootMin', 1, 20, 1).name('Fewest caps to shoot (the SHOOT! target comes out)');
  rd.add(R, 'jarMax', 1, 20, 1).name('Caps the jar holds (throws)');
  rd.add(R, 'nudgeAfter', 0, 20, 1).name('Bottles with caps to shoot before the nudge');
  rd.add(T.jar, 'x', 0.05, 0.97, 0.002).name('The jar on the desk: where, across');
  rd.add(T.jar, 'y', 0.3, 0.98, 0.002).name('The jar on the desk: how far down (its base)');
  rd.add(T.jar, 'size', 0.4, 2, 0.02).name('The jar on the desk: size');
  rd.add(R, 'payScale', 0.02, 1, 0.01).name('Round payout scale (1 = the old payouts)');
  rd.add(R, 'zoom', 1, 2, 0.01).name('Push in on the room');
  rd.add(R, 'centerX', 0.2, 0.8, 0.005).name('Push in toward (across)');
  rd.add(R, 'centerY', 0.1, 0.6, 0.005).name('Push in toward (down)');
  rd.add(R, 'sway', 0, 4, 0.05).name('Crosshair drift when sober');
  rd.add(R, 'steadyTime', 0.1, 3, 0.05).name('Hold to steady (s)');
  rd.add(R, 'steadyMax', 0, 1, 0.01).name('How steady a full hold gets');
  rd.add(R, 'tireAfter', 0.5, 6, 0.1).name('Arm tires after (s)');
  rd.add(R, 'reload', 0.05, 1.5, 0.05).name('Next cap in hand after (s)');
  rd.add(R, 'comboStep', 0, 2, 0.05).name('Combo: multiplier per hit in a row');
  rd.add(R, 'comboMax', 1, 15, 1).name('Combo stops growing at');
  rd.add(R, 'newTargetBonus', 0, 300, 5).name('Bonus: new thing this round');
  rd.add(R, 'flyChance', 0, 1, 0.05).name('Chance of a fly');
  rd.add(R, 'flyPoints', 0, 2000, 10).name('Fly points');
  rd.add(R, 'flyLife', 2, 20, 0.5).name('Fly stays (s)');
  rd.add(R, 'flySpeed', 0.2, 3, 0.05).name('Fly speed');
  // the moving targets (js/movers.js, config/movers.json)
  {
    const M = T.movers, mv = rd.addFolder('Moving targets').close();
    mv.add(M, 'enabled').name('Balloons, paper airplanes and army men turn up');
    mv.add(M, 'maxWaves', 0, 2, 1).name('Waves in a round, at most');
    mv.add(M, 'secondWaveFrom', 1, 12, 1).name('A second wave from round');
    mv.add(M, 'firstWave', 0, 8, 0.5).name('First wave after (s)');
    mv.add(M, 'waveGap', 1, 12, 0.5).name('Between two waves (s)');
    mv.add(M, 'size', 0.5, 2, 0.05).name('Size (and how easy to hit)');
    mv.add(M, 'speed', 0.3, 2.5, 0.05).name('Speed');
    mv.add(M, 'life', 4, 30, 0.5).name('A balloon stays (s)');
    mv.add(M, 'maxBalloons', 1, 10, 1).name('Balloons up at once, at most');
    mv.add(M, 'maxBalloonsPhone', 1, 10, 1).name('...on a phone');
    for (const [k, n] of [['happy', 'happy balloon'], ['sad', 'sad balloon'], ['smug', 'smug balloon'], ['nervous', 'nervous balloon'], ['asleep', 'sleeping balloon'], ['saying', 'balloon with a saying'], ['plane', 'paper airplane']]) mv.add(M, k, 0, 1000, 5).name('Points: ' + n);
    mv.add(M, 'soldierSize', 0.1, 0.4, 0.01).name('Army men: how tall a private is (of the screen)');
    const rk = mv.addFolder('Army men by rank').close();
    for (const [id, R] of Object.entries(M.ranks)) {
      const n = id[0].toUpperCase() + id.slice(1);
      rk.add(R, 'points', 0, 1000, 5).name(n + ': points');
      rk.add(R, 'often', 0, 20, 0.5).name(n + ': how often (against the others)');
      rk.add(R, 'size', 0.5, 1.5, 0.01).name(n + ': size (1 = a private)');
      rk.add(R, 'speed', 0.5, 2.5, 0.01).name(n + ': speed (1 = a private)');
    }
    mv.add(M, 'multiBonus', 0, 300, 5).name('Bonus: each extra one with the same cap');
    mv.add(M, 'roundMax', 100, 6000, 50).name('The most they pay in one round');
    mv.add(M, 'deskV', 0.6, 0.95, 0.01).name("Where the desk's edge is (army men land here)");
  }
  rd.add({ go: () => hooks.fillJar() }, 'go').name('Enough caps to shoot (the target comes out)');
  rd.add({ go: () => hooks.packJar() }, 'go').name('Pack the jar (as many as it holds)');
  rd.add({ go: () => hooks.jarWait(Math.round(T.round.nudgeAfter ?? 4)) }, 'go').name('Waited long enough: the nudge');
  rd.add({ go: () => hooks.roundNow() }, 'go').name('Shooting round now');
  // ---------- the room remembers (js/damage.js): replaced things come back worse, the marks stay ----------
  {
    const D = T.damage, dm = rd.addFolder('The room remembers (damage)').close();
    dm.add(D, 'wearPay', 0, 0.3, 0.01).name('Each repair step pays this much less');
    dm.add(D, 'scorch', 0, 20, 0.5).name('Meter: a scorch mark adds (%)');
    dm.add(D, 'crack', 0, 10, 0.1).name('Meter: a new crack adds (%)');
    dm.add(D, 'grow', 0, 5, 0.05).name('Meter: a crack growing adds (%)');
    dm.add(D, 'dent', 0, 3, 0.05).name('Meter: a dent adds (%)');
    dm.add(D, 'cardboard', 0, 20, 0.5).name('Meter: a thing gone cardboard adds (%)');
    dm.add(D, 'maxScorch', 1, 40, 1).name('Most scorch marks drawn');
    dm.add(D, 'maxCracks', 1, 40, 1).name('Most cracks drawn');
    dm.add(D, 'maxDents', 1, 120, 1).name('Most dents drawn');
    dm.add(D, 'noteU', 0, 1, 0.005).name("Mom's note: where on the wall (across)");
    dm.add(D, 'noteV', 0, 1, 0.005).name("Mom's note: where on the wall (down)");
    dm.add(D, 'noteHold', 1, 12, 0.5).name("Mom's note: seconds up");
    const ids = hooks.roomThings?.() || [];
    const pickW = { thing: ids[0] || '', step: 1, meter: hooks.damageMeter?.() ?? 0 };
    if (ids.length) {
      dm.add(pickW, 'thing', ids).name('Thing');
      dm.add(pickW, 'step', { 'as new (0)': 0, 'taped (1)': 1, 'taped again (2)': 2, 'cardboard (3)': 3 }).name('Repair step');
      dm.add({ go: () => hooks.wearThing(pickW.thing, +pickW.step) }, 'go').name('Set that thing to that step');
      dm.add({ go: () => hooks.wearAll(+pickW.step) }, 'go').name('Set every thing to that step');
    }
    dm.add({ go: () => hooks.breakAll() }, 'go').name('Break everything (replaced at the next round)');
    dm.add({ go: () => hooks.damageSome() }, 'go').name('Add permanent damage (a scorch, a crack, dents)');
    dm.add(pickW, 'meter', 0, 100, 1).name('Damage meter (%)').onFinishChange((v) => hooks.setDamageMeter(v));
    dm.add({ go: () => hooks.momNote() }, 'go').name("Show Mom's next note");
    dm.add({ go: () => { if (confirm('Reset the room completely? No marks, nothing taped or cardboard, the meter at 0.')) hooks.roomReset(); } }, 'go').name('Reset the room completely');
  }
  // ---------- screen layout (UI pass 1): the stage, the paper's size, the desk homes, the boxes ----------
  {
    const ad = gui.addFolder('Opening ad (new players, or ?intro)').close();
    ad.add(T.intro, 'line1', 0, 2, 0.05).name('WIN A FIGHTER JET! comes down at (s after the click)');
    ad.add(T.intro, 'line2', 0.2, 4, 0.05).name('FOR ONLY 7,000,000 POINTS at');
    ad.add(T.intro, 'cap', 0.4, 6, 0.05).name('The JUST DRINK. cap at');
    ad.add(T.intro, 'hold', 0.8, 6, 0.05).name('Seconds from the cap to the game starting');
    ad.add(T.intro, 'radio').name('The radio comes in with the cap');
    const U = T.ui, sl = gui.addFolder('Screen layout (the stage, the paper, the boxes)').close();
    sl.add(U, 'boxes').name('Show the boxes (red = an overlap)').onChange((v) => hooks.uiBoxes(v));
    const st = sl.addFolder('The stage: computer').close(), sp = sl.addFolder('The stage: phone').close();
    for (const [fo, o] of [[st, U.stage], [sp, U.stagePhone]]) {
      fo.add(o, 'x0', 0.1, 0.5, 0.005).name('Left edge'); fo.add(o, 'x1', 0.5, 0.9, 0.005).name('Right edge');
      fo.add(o, 'y0', 0, 0.4, 0.005).name('Top edge'); fo.add(o, 'y1', 0.6, 1, 0.005).name('Bottom edge');
    }
    sl.add(U, 'paper', 0.5, 1.1, 0.01).name('Paper size: computer');
    sl.add(U, 'paperPhone', 0.6, 1.2, 0.01).name('Paper size: phone');
    sl.add(U, 'letters', 0.3, 1, 0.01).name('FIGHTER JET strip size');
    sl.add(U, 'buttons', 0.8, 2, 0.01).name('Button row size: computer'); sl.add(U, 'buttonsPhone', 0.8, 1.6, 0.01).name('Button row size: phone');
    sl.add(U, 'capDim', 0.3, 1, 0.01).name('Paper brightness while a cap is read');
    sl.add(U, 'packSize', 0.8, 2.2, 0.05).name('Six-pack size on the stage');
    sl.add(U, 'packShow', 0, 4, 0.1).name('Seconds a new six-pack shows (no choice)');
    sl.add(U, 'receiptSize', 0.7, 1.4, 0.01).name('Pack receipt size');
    const cr = sl.addFolder('Winning caps row').close();
    cr.add(U.capRow, 'x', 0.1, 0.35, 0.002).name('Starts at (across)'); cr.add(U.capRow, 'y', 0.8, 0.99, 0.002).name('...and down');
    cr.add(U.capRow, 'gap', 0.015, 0.06, 0.001).name('From one cap to the next'); cr.add(U.capRow, 'size', 0.3, 1, 0.01).name('Cap size'); cr.add(U.capRow, 'max', 1, 8, 1).name('How many');
    const op = sl.addFolder('Opener at rest (mouse away)').close();
    op.add(U.openerRest, 'x', 0, 0.2, 0.005).name('Right of the cap'); op.add(U.openerRest, 'y', -0.2, 0.2, 0.005).name('Below the cap'); op.add(U.openerRest, 'angle', 0, 1.6, 0.01).name('How far the handle hangs');
    const dk = sl.addFolder('Desk homes').close();
    dk.add(T.bag, 'x', 0.05, 0.4, 0.005).name('Backpack: across'); dk.add(T.bag, 'size', 0.5, 1.2, 0.01).name('Backpack: size');
    dk.add(T.toys, 'x', 0.5, 0.9, 0.005).name('Toys: first one, across'); dk.add(T.toys, 'y', 0.6, 0.97, 0.005).name('Toys: down');
    dk.add(T.toys, 'gap', 0.03, 0.1, 0.001).name('Toys: from one to the next'); dk.add(T.toys, 'size', 0.6, 1.5, 0.01).name('Toys: size');
    dk.add(T.jar, 'x', 0.6, 0.97, 0.005).name('Jar: across'); dk.add(T.jar, 'y', 0.4, 0.9, 0.005).name('Jar: down'); dk.add(T.jar, 'size', 0.6, 1.6, 0.01).name('Jar: size');
  }
  // ---------- room layout ----------
  const ed = hooks.editor;
  const rl = gui.addFolder('Room layout (the things you can hit)').close();
  const rs = { edit: false, shapes: false, view: false, old: 0, oldPic: Object.keys(ed.oldRooms)[0], add: hooks.spriteNames()[0] || '' };
  const editC = rl.add(rs, 'edit').name('Edit the room layout').onChange((v) => { if (ed.on !== v) ed.toggle(v); });
  ed.onToggle = (v) => { rs.edit = v; editC.updateDisplay(); };
  ed.onShapes = (v) => { rs.shapes = v; };
  rl.add(rs, 'shapes').name('Show hit shapes').onChange((v) => { ed.showShapes = v; }).listen();
  rl.add(rs, 'view').name('View as in a round (pushed in)').onChange((v) => { ed.roundView = v; });
  const oldC = rl.add(rs, 'old', 0, 1, 0.01).name('Old room picture on top').onChange((v) => ed.setOverlay(v, ed.oldRooms[rs.oldPic]));
  const oldP = rl.add(rs, 'oldPic', Object.keys(ed.oldRooms)).name('...which old room').onChange((k) => ed.setOverlay(rs.old, ed.oldRooms[k]));
  ed.onOverlay = (amt, src) => { rs.old = amt; rs.oldPic = Object.keys(ed.oldRooms).find((k) => ed.oldRooms[k] === src) || rs.oldPic; oldC.updateDisplay(); oldP.updateDisplay(); };   // (the O key)
  rl.add(rs, 'add', hooks.spriteNames()).name('Thing to add');
  rl.add({ add: () => ed.add(rs.add) }, 'add').name('Add it (turns editing on)');
  rl.add({ brk: () => ed.breakAll(true) }, 'brk').name('Break everything (check the destroyed pictures)');
  rl.add({ fix: () => ed.breakAll(false) }, 'fix').name('Repair everything');
  rl.add(T.round, 'shadow', 0, 1, 0.01).name('Shadow strength').onChange(() => ed.touchLook());
  rl.add(T.round, 'repair').name('Repair everything at the start of each round');
  const layMsg = { msg: 'Click things in the room to move them' };
  rl.add({ save: async () => { layMsg.msg = await ed.save(); } }, 'save').name('💾 Save layout (config/room.json)');
  rl.add({ reload: async () => { layMsg.msg = await ed.reload(); } }, 'reload').name('↺ Reload the saved layout');
  rl.add(layMsg, 'msg').name('').listen().disable();

  const fl = gui.addFolder('Cap fling (old: throw on the spot)').close();
  fl.add(f, 'capFling').name('Throw each loser right away');
  fl.add(f, 'throwMinDrag', 2, 80, 1).name('Drag needed to aim (px)');
  fl.add(f, 'flingScatter', 0, 3, 0.01).name('Shaky crosshair (x caffeine shakes)');
  bl.add(f, 'bladderPerBottle', 0.02, 0.4, 0.005).name('Bladder per bottle (0.06 = ~17 bottles)');
  bl.add(f, 'bladderShowAt', 0, 0.9, 0.01).name('Gauge appears once this full');
  bl.add(f, 'bladderFillRate', 0.002, 0.08, 0.001).name('How fast it gets there (per s)');
  bl.add(f, 'bladderWarn', 0.1, 0.95, 0.01).name('Leg starts bouncing at');
  bl.add(f, 'bladderUrgent', 0.2, 0.99, 0.01).name('Urgent (squirming) at');
  bl.add(f, 'legBounce', 0, 3, 0.01).name('Leg bounce amount');
  if (features.on('cash')) bl.add(f, 'laundryCents', 0, 1000, 5).name('Laundry bill when too late (cents)');
  else bl.add(f, 'laundryPoints', 0, 3000, 25).name('Laundry bill when too late (points)');

  const s = T.scene;
  const bd = gui.addFolder('Backdrop & camera').close();
  bd.add(s, 'blurAmount', 0, 40, 0.5).name('Blur amount');
  bd.add(s, 'blurStart', 0, 1, 0.01).name('Blur starts at height');
  bd.add(s, 'blurFull', 0, 1, 0.01).name('Full blur at height');
  bd.add(s, 'backdropBrightness', 0.2, 1.6, 0.01).name('Backdrop brightness');
  bd.add(s, 'inspectDim', 0.2, 1, 0.01).name('Dim while reading');
  bd.add(s, 'fov', 18, 60, 0.1).name('Camera FOV');
  bd.add(s, 'camHeight', 5, 50, 0.1).name('Camera height');
  bd.add(s, 'camDistance', 20, 90, 0.1).name('Camera distance');
  bd.add(s, 'lookHeight', 0, 25, 0.1).name('Camera aims at height');
  bd.add(s, 'heldX', -20, 20, 0.1).name('Held bottle left/right');
  bd.add(s, 'heldY', -25, 15, 0.1).name('Held bottle height');
  bd.add(s, 'heldZ', -10, 30, 0.1).name('Held bottle nearness');
  bd.add(s, 'heldTilt', -30, 30, 0.1).name('Held bottle tilt (deg)');
  bd.add(s, 'heldLean', -20, 30, 0.1).name('Held bottle lean to you (deg)');
  bd.add(s, 'putDownMinX', -40, 20, 0.1).name('Set-down area: left edge');
  bd.add(s, 'putDownMaxX', -40, 20, 0.1).name('Set-down area: right edge');
  bd.add(s, 'putDownMinZ', -30, 10, 0.1).name('Set-down area: far edge');
  bd.add(s, 'putDownMaxZ', -30, 10, 0.1).name('Set-down area: near edge');

  const lb = gui.addFolder('Light & bottle').close();
  lb.add(s, 'exposure', 0.3, 2.5, 0.01).name('Exposure');
  lb.add(s, 'keyLight', 0, 10, 0.05).name('Window key light');
  lb.add(s, 'rimLight', 0, 12, 0.05).name('Cool rim light');
  lb.add(s, 'fillLight', 0, 3, 0.01).name('Fill light');
  lb.add(s, 'frontLight', 0, 5, 0.05).name('Front light (on the labels)');
  lb.add(s, 'envIntensity', 0, 3, 0.01).name('Reflections');
  lb.add(s, 'liquidGlow', 0, 2, 0.01).name('Cherry glow');
  lb.add(s, 'condensation', 0, 2, 0.01).name('Condensation');
  lb.add(s, 'glassHighlights', 0, 3, 0.01).name('Glass highlights');
  lb.add(s, 'shadowOpacity', 0, 1, 0.01).name('Contact shadow');
  lb.add(s, 'cherryBounce', 0, 1.5, 0.01).name('Red light on desk');

  // ---------- sound page ----------
  const snd = gui.addFolder('Sound').close();
  snd.add(T.sound, 'master', 0, 1.5, 0.01).name('Master volume');
  snd.add(T.sound, 'openChance', 0, 1, 0.01).name('Use "open" file instead of pop+hiss');
  snd.add(T.sound, 'popLayerChance', 0, 1, 0.01).name('Pop: chance to layer a 2nd pop');
  snd.add(T.sound, 'popToneVar', 0, 1.5, 0.01).name('Pop: tone variation');
  snd.add(T.sound, 'popDrive', 1, 4, 0.01).name('Pop: punch/density (louder feel)');
  snd.add(T.sound, 'hissLead', 0, 0.3, 0.005).name('Gas hiss lead before pop (s)');
  snd.add({ test: () => { sound.unlock(); sound.sealHiss(); sound.popOpen({ delay: T.sound.hissLead }); } }, 'test').name('▶ Play a cap pop (as in game)');
  snd.add(T.sound, 'hissWithPop').name('Hiss with pop');
  snd.add(T.sound, 'fizzSeconds', 0, 12, 0.1).name('Fizz length (s)');
  snd.add(T.sound, 'burpChance', 0, 1, 0.01).name('Burp chance after drinking');
  snd.add(T.sound, 'fullBurpChance', 0, 0.5, 0.01).name('Extra burp chance per bottle past full');
  snd.add(T.sound, 'fullBurpsPerMin', 0, 6, 0.1).name('Random burps per minute per bottle past full');
  snd.add(T.sound, 'heartFrom', 70, 200, 1).name('Heartbeat sound starts at (BPM)');
  snd.add(T.sound, 'heartFull', 80, 200, 1).name('Heartbeat full at (BPM)');
  snd.add(T.sound, 'heartMuffle', 0, 1, 0.01).name('Racing heart muffles the room');
  snd.add(T.sound, 'heartPump', 0, 0.9, 0.01).name('Room ducks on each heartbeat');
  // ---------- the radio and the room tone ----------
  if (hooks.radio) {
    const radio = hooks.radio, R = T.radio, A = T.ambience;
    const rf = snd.addFolder('Radio (music from the boom box)').close();
    const air = { now: '' };
    rf.add(air, 'now').name('On air').disable().listen();
    setInterval(() => { if (!gui._hidden) air.now = radio.nowPlaying; }, 500);
    rf.add({ c: () => { sound.unlock(); radio.start(); radio.skip(); } }, 'c').name('▶ Skip to the next item');
    rf.add(R, 'volume', 0, 1, 0.01).name('Radio volume (against everything else)');
    rf.add(R, 'songChance', 0, 1, 0.01).name('How often a full song plays (0.2 = one music item in five)');
    rf.add(R, 'playsMin', 1, 8, 1).name('An instrumental loops at least (times)');
    rf.add(R, 'playsMax', 1, 8, 1).name('...and at most (times)');
    rf.add(R, 'brandGap', 0, 900, 5).name('Jingle of the brand you opened: at most every (s)');
    rf.add(R, 'identChance', 0, 1, 0.05).name('Station ident in a break: chance (when there are any)');
    rf.add(R, 'staticLen', 0, 1.5, 0.01).name('Static between items (s)');
    rf.add(R, 'staticLevel', 0, 3, 0.01).name('Static loudness');
    rf.add(R, 'roundMatch').name('Shooting-round loops: file names with');
    const mix = rf.addFolder('The speaker and the mix').close();
    mix.add(R, 'low', 60, 1500, 5).name('Small speaker: nothing below (Hz)');
    mix.add(R, 'high', 1000, 12000, 50).name('Small speaker: nothing above (Hz)');
    mix.add(R, 'reverb', 0, 1, 0.01).name('Room reverb');
    mix.add(R, 'pan', 0, 1.5, 0.01).name('How far to its side of the room (0 = centre)');
    mix.add(R, 'duckPop', 0, 1, 0.01).name('On a pop it dips to (1 = no dip)');
    mix.add(R, 'duckReveal', 0, 1, 0.01).name('On a cap reveal it dips to');
    mix.add(R, 'duckHold', 0.1, 2, 0.01).name('The dip lasts (s)');
    mix.add(R, 'duckBack', 0.1, 3, 0.01).name('...and comes back over (s)');
    mix.add(R, 'roundBoost', 0.5, 3, 0.01).name('Shooting round: louder by (x)');
    mix.add(R, 'roundLow', 40, 1500, 5).name('Shooting round: opens down to (Hz)');
    mix.add(R, 'roundHigh', 1000, 16000, 50).name('Shooting round: opens up to (Hz)');
    mix.add(R, 'awayVolume', 0, 1, 0.01).name('Bathroom: how much gets through the door');
    mix.add(R, 'awayCut', 100, 3000, 10).name('Bathroom: nothing above (Hz)');
    mix.add(R, 'phonesLevel', 0, 2.5, 0.01).name('Headphones: clear sound level');
    mix.add(R, 'phonesRoom', 0, 1, 0.01).name('Headphones: room tone that gets in');
    mix.add(radio, 'onPhone').name('Use the phone settings below (a phone does by itself)');
    mix.add(R, 'phoneTop', 0.3, 1, 0.01).name('On a phone: speaker top, share of "nothing above"');
    mix.add(R, 'phoneReverb', 0, 1, 0.01).name('On a phone: room reverb on the speaker');
    mix.add(R, 'phoneSpeaker', 0.3, 1.5, 0.01).name('On a phone: speaker level (1 = as here)');
    mix.add(R, 'phonePhones', 0, 3.5, 0.01).name('On a phone: headphones, clear sound level');
    mix.add(R, 'phoneAir', 0, 12, 0.1).name('On a phone: headphones, lift above 3 kHz (dB)');
    mix.add(R, 'phoneWide', 0, 2, 0.01).name('On a phone: headphones, wider stereo');
    mix.add(R, 'brokenLow', 100, 2000, 10).name('Broken boom box: nothing below (Hz)');
    mix.add(R, 'brokenHigh', 800, 8000, 50).name('Broken boom box: nothing above (Hz)');
    mix.add(R, 'warble', 0, 3, 0.01).name('Broken boom box: warble');
    mix.add({ c: () => { sound.unlock(); radio.start(); radio.knock(true); } }, 'c').name('▶ Break the boom box (and skip)');
    mix.add({ c: () => { radio.broken = false; } }, 'c').name('Mend it');
    mix.add({ c: () => { sound.unlock(); radio.duck('pop'); } }, 'c').name('▶ Dip as on a pop');
    // every file, by folder: a tick to use it, a button to hear it through the radio, and for instrumentals a button for the loop join
    const none = 'none yet: add files to the project\'s audio folder, then run  node tools/import-radio.mjs';
    const FOLDERS = [
      ['music', 'Radio files: instrumental loops'], ['songs', 'Radio files: full songs'], ['jingles', 'Radio files: jingles (ad breaks)'],
      ['idents', 'Radio files: station idents'], ['ambience', 'Room tone files (one replaces the made-up room tone)'],
    ];
    R.files ??= {};
    for (const [folder, title] of FOLDERS) {
      const names = radio.list[folder] || [];
      const fo = snd.addFolder(`${title} (${names.length})`).close();
      if (!names.length) { fo.add({ msg: none }, 'msg').name('').disable(); continue; }
      const use = {};
      for (const name of names) {
        const key = `${folder}/${name}`;
        use[name] = R.files[key] !== false;
        const c = fo.add(use, name).name(`use ${name.replace(/\.[a-z0-9]+$/i, '')}`).onChange((v) => { if (v) delete R.files[key]; else R.files[key] = false; });
        if (folder === 'ambience') continue;
        const btn = (text, tip, seam) => {
          const b = document.createElement('button');
          b.textContent = text; b.title = tip;
          b.style.cssText = 'margin-left:6px;padding:0 8px;cursor:pointer;';
          b.onclick = (e) => { e.stopPropagation(); sound.unlock(); radio.audition(key, seam); };
          c.$widget.appendChild(b);
        };
        btn('▶', `Play ${name} on the radio now`, false);
        if (folder === 'music') btn('⟲', 'Hear the loop join: the last 4 s of one pass into the first 4 s of the next', true);
      }
    }
    const rt = snd.addFolder('Room tone (birds, a mower, the fridge)').close();
    rt.add(A, 'volume', 0, 2, 0.01).name('Room tone volume');
    rt.add(A, 'birds', 0, 3, 0.01).name('Birds outside');
    rt.add(A, 'birdsPerMin', 1, 60, 1).name('Bird calls a minute (about)');
    rt.add(A, 'mower', 0, 3, 0.01).name('Distant lawnmower');
    rt.add(A, 'mowerEvery', 0, 15, 0.25).name('Lawnmower: minutes of quiet between (0 = never stops)');
    rt.add(A, 'mowerFor', 10, 240, 1).name('Lawnmower: seconds it runs each time');
    rt.add(A, 'fridge', 0, 3, 0.01).name('Fridge hum');
    rt.add(A, 'air', 0, 3, 0.01).name('The room itself (soft rumble)');
    rt.add(A, 'awayVolume', 0, 1, 0.01).name('Heard from the bathroom');
  }

  const labels = {
    pop: 'Pop (cap off)', open: 'Open (pop with tail)', hiss: 'Hiss', clink: 'Clink (cap lands, shaky opener knocks the cap)',
    clunk: 'Clunk (bottle set down)', glug: 'Glug (drink)', burp: 'Burp (after drinking)', fizz: 'Fizz loop', spray: 'Spray (foam-over)', heart: 'Heartbeat (racing heart, one beat cut per thump)', flush: 'Flush (bathroom)', pee: 'Relief (bathroom, cut to 3 s)', ricochet: 'Ricochet (old cap fling metal hit)', run: 'Running to the bathroom', door: 'Bathroom door slam', tink: 'Tink (cap taps glass without breaking it)',
    flick: 'Flick (firing a cap)', glass: 'Impact: glass breaking', metal: 'Impact: metal struck', metal_ping: 'Impact: metal ping (ricochet)', wood: 'Impact: wood struck',
    crash: 'Impact: crash (heavy fall with debris)', hit_generic: 'Impact: plain hit', whoosh_hit: 'Impact: whoosh then hit', squeak: 'Blow-up chair: squeak', puncture: 'Blow-up chair: puncture',
    tv_on: 'TV: switches on', tv_off: 'TV: switches off', tv_static_loop: 'TV: static (loops for the rest of the round)',
    balloonPop: 'Balloon: pop', balloonSad: 'Balloon: the sad one\'s whine as it pops', balloonDodge: 'Balloon: the smug one dodges',
    balloonUp: 'Balloon: blown up (the first balloon of a round)', soldierHit: 'Army man: grunt when hit', soldierCall: 'Army men: the call as the first one drops in',
    soldierRank: 'Army men: bugle when a lieutenant or captain goes down',
  };
  for (const [role, files] of Object.entries(SOUND_FILES)) {
    const r = T.sound.roles[role];
    const fo = snd.addFolder(labels[role] || role).close();
    fo.add(r, 'volume', 0, 1.5, 0.01).name('Volume');
    fo.add(r, 'pitchVar', 0, 0.3, 0.005).name('Pitch variation');
    for (const file of files) {
      const c = fo.add(r.files, file).name(`use ${file}`);
      const b = document.createElement('button');
      b.textContent = '▶';
      b.title = `Play ${file}`;
      b.style.cssText = 'margin-left:8px;padding:0 10px;cursor:pointer;';
      b.onclick = (e) => { e.stopPropagation(); sound.unlock(); if (role === 'fizz') sound.startFizz(); else sound.playFile(file, role); };
      c.$widget.appendChild(b);
    }
    const test = { play: () => { sound.unlock(); role === 'fizz' ? sound.startFizz() : sound.play(role); } };
    fo.add(test, 'play').name('▶ Random pick (as in game)');
  }
  const synthLabels = { fuse: 'Bottle rocket: fuse burning (synth)', launch: 'Bottle rocket: launch whistle (synth)', boom: 'Bottle rocket: the boom (synth)', crackle: 'Bottle rocket: crackle after the screamer (synth)',
    outside: 'After a rocket: car alarm or dog outside (synth)', zip: 'Backpack zip (synth)', gurgle: 'Flush: the weak gurgle of a second pull (synth)', twang: 'Slingshot snap (synth)', stamp: 'Stamp thunk (synth, a proof of purchase stamp earned)', clean: 'Clean pop (synth, the crisp ting on a well-timed pop)', tap: 'Tap on the glass (synth, settling a shaken bottle)', shards: 'Glass shards (synth, the tinkle on breaking glass)', punch: 'Pop punch (synth, layered on every pop)', psst: 'Gas escaping (synth, seal breaks)', creak: 'Creak (synth)', hook: 'Hook click (synth)', flip: 'Flip swish (synth)', lose: 'Lose sting (synth)', win: 'Win sting (synth)', slip: 'Slip (synth)', coin: 'Coin (deposit / cash, synth)', ding: 'Ding (opener taps the glass, synth)', steps: 'Footsteps (synth, used if the running file is off)', squirm: 'Squirming in the chair (synth)', whoosh: 'Cap in flight: whoosh (synth)', clatter: 'Missed cap clatters away (synth)', deflate: 'Blow-up chair deflating: slow hiss (synth)', boing: 'Boing (synth)', thud: 'Soft hit: thud (synth)', buzz: 'The fly buzzing (synth)', pack: 'New pack thud (synth)', glitch: 'DIOKO-KOLA: the print glitching as a win settles (synth)', y2k: 'DIOKO-KOLA: the Y2K buzz of the cash display (synth)', vault: 'Display Vault: the music of each display (synth)' };
  // (a parked feature's sounds have no folder: config/features.json)
  const parkedSound = { vault: 'vault', y2k: 'cash', pet: 'toys' };
  for (const role of SYNTH_ROLES) {
    if (parkedSound[role] && !features.on(parkedSound[role])) continue;
    const r = T.sound.roles[role];
    const fo = snd.addFolder(synthLabels[role]).close();
    fo.add(r, 'volume', 0, 1.5, 0.01).name('Volume');
    fo.add(r, 'pitchVar', 0, 0.3, 0.005).name('Pitch variation');
    const test = {
      play: () => {
        sound.unlock();
        if (role === 'creak') { for (let i = 0; i < 14; i++) setTimeout(() => sound.creak(i / 14, 0.6 + i / 28), i * 45); }
        else if (role === 'punch') sound.popPunch();
        else if (role === 'psst') sound.sealHiss();
        else if (role === 'ding') sound.ding(Math.random(), 1, true);
        else if (role === 'buzz') { const b = sound.buzz(); b.set(0, 1); setTimeout(() => b.stop(), 1500); }
        else if (role === 'fuse') { const f = sound.fuse(); setTimeout(() => f.stop(), 1500); }
        else if (role === 'launch') sound.launch((test.n = ((test.n ?? -1) + 1) % 3), 0.6);     // each of the three in turn
        else if (role === 'outside') sound.outside((test.n = !test.n) ? 'alarm' : 'dog');
        else sound[role]();
      },
    };
    fo.add(test, 'play').name('▶ Play');
  }

  const stp = gui.addFolder('Stamps (the slam when one is earned)').close();
  stp.add(T.stamps, 'hold', 0.5, 4, 0.1).name('How long it stays (s)');
  stp.add(T.stamps, 'size', 0.5, 1.6, 0.05).name('Size');
  stp.add(T.stamps, 'y', 0.15, 0.8, 0.01).name('How far down the screen (0 top, 1 bottom)');
  stp.add(T.stamps, 'shake', 0, 1, 0.05).name('Screen shake when it lands');
  stp.add(T.stamps, 'afterPop', 0, 2, 0.05).name('Wait after a pop before it lands (s)');
  if (hooks.testStamp) stp.add({ c: () => { sound.unlock(); hooks.testStamp(); } }, 'c').name('▶ Slam a test stamp (earns nothing)');

  const ctl = gui.addFolder('Catalogue & parcels').close();
  ctl.add(T.catalogue, 'delay', 0, 12, 1).name('A parcel arrives this many bottles after you order');
  ctl.add(T.catalogue, 'parcelX', 0.05, 0.95, 0.005).name('Parcel lands: across the picture (0 left, 1 right)');
  ctl.add(T.catalogue, 'parcelY', 0.5, 1, 0.005).name('Parcel lands: down the picture (its bottom edge)');
  ctl.add(T.catalogue, 'parcelSize', 0.5, 2, 0.05).name('Parcel size');
  ctl.add(T.catalogue, 'markX', 0.05, 0.95, 0.005).name('ORDER NOW flash: across the picture');
  ctl.add(T.catalogue, 'markY', 0.4, 1, 0.005).name('ORDER NOW flash: down the picture');
  ctl.add(T.catalogue, 'markSize', 0, 2, 0.05).name('ORDER NOW flash: size (0 = off)');
  ctl.add(T.catalogue, 'tipDelay', 0.2, 4, 0.1).name('Tip: mouse must rest on the catalogue this long (s)');
  ctl.add(T.catalogue, 'tipOpens', 0, 20, 1).name('Tip: stop after the catalogue was opened this often (0 = never show)');
  ctl.add(T.catalogue, 'clickMs', 100, 1500, 10).name('Desk click: longest press that still opens it (ms)');
  ctl.add(T.catalogue, 'clickMove', 2, 60, 1).name('Desk click: furthest the mouse may move (px)');
  if (hooks.openCatalogue) {
    const cmsg = { msg: 'Items and prices: config/catalogue.json' };
    let cmsgCtl = null;
    const say = (s) => { cmsg.msg = s || ''; cmsgCtl?.updateDisplay(); };
    ctl.add({ c: () => { sound.unlock(); say(hooks.openCatalogue()); } }, 'c').name('▶ Open the catalogue (C)');
    ctl.add({ c: () => hooks.addPoints(1000) }, 'c').name('Give 1,000 points');
    ctl.add({ c: () => say(hooks.deliverNow()) }, 'c').name('Deliver every order now');
    ctl.add({ c: () => say(hooks.resetCatalogue()) }, 'c').name('Reset the catalogue (owned, orders, circle)');
    ctl.add({ c: async () => say(await hooks.reloadCatalogue()) }, 'c').name('Reload catalogue.json');
    cmsgCtl = ctl.add(cmsg, 'msg').name('').disable();
  }

  {
    // the BACKYARD ARSENAL (js/arsenal.js) and the grocery flyer's prices (js/grocery.js)
    const ar = gui.addFolder('Backyard arsenal').close(), AR = T.arms;
    for (const [k, a, b, st, n] of [
      ['capperRate', 2, 20, 0.5, 'RAPID CAPPER: caps a second'], ['capperPay', 0, 1, 0.05, 'RAPID CAPPER: each cap pays (x a flicked one)'], ['capperLoad', 10, 300, 5, 'RAPID CAPPER: caps it comes loaded with, a round'], ['capperIdle', 2, 30, 1, 'RAPID CAPPER: jar empty, round ends after (s) not firing'],
      ['capperBreak', 1, 12, 1, 'RAPID CAPPER: caps to break a thing'], ['capperShake', 0, 1, 0.05, 'RAPID CAPPER: how far the rattle reaches'],
      ['capperSpread', 0, 0.05, 0.001, 'RAPID CAPPER: scatter round the crosshair'], ['bandRounds', 1, 20, 1, 'RUBBER BANDS: rounds a pack lasts'],
      ['grenadeRadius', 0.03, 0.3, 0.005, 'SODA GRENADE: foam reach (full shake)'], ['grenadeMin', 0.2, 1, 0.05, 'SODA GRENADE: a nearly settled bottle blows x this'],
      ['grenadeArc', 0, 0.5, 0.01, 'SODA GRENADE: height of its arc'], ['grenadeTime', 0.3, 2, 0.05, 'SODA GRENADE: seconds in the air'],
      ['foamPay', 1, 4, 0.1, 'Foamed things pay x this'], ['keepMax', 1, 6, 1, 'Shaken bottles the backpack holds'],
      ['geyserTime', 0.3, 2, 0.05, 'MINT-O GEYSER: seconds in the air'], ['geyserWobble', 0, 0.1, 0.002, 'MINT-O GEYSER: wobble'],
      ['geyserReach', 0.01, 0.2, 0.005, 'MINT-O GEYSER: knock-off reach'], ['geyserSweep', 0, 0.3, 0.005, 'MINT-O GEYSER: skids along a shelf this far'],
      ['geyserPay', 0, 3, 0.1, 'MINT-O GEYSER: pay per thing knocked off (x)'], ['floorV', 0.3, 0.7, 0.005, 'Knocked-off things land this far down'],
      ['floorSpread', 0, 0.1, 0.005, '...give or take'],
      ...(features.on('cash') ? [['priceBands', 0, 500, 5, 'Price: RUBBER BANDS (cents)'], ['priceTape', 0, 500, 5, 'Price: DUCT TAPE (cents)'], ['priceMint', 0, 500, 5, 'Price: MINT-O roll of 3 (cents)']] : []),
    ]) ar.add(AR, k, a, b, st).name(n);
    if (hooks.arms) {
      const amsg = { msg: 'Debug: hand them over, or put a free-try cap under the next bottle' };
      let amsgCtl = null;
      const asay = (s) => { amsg.msg = s || ''; amsgCtl?.updateDisplay(); };
      for (const [cmd, name] of [['capper', 'Give the RAPID CAPPER + a pack of RUBBER BANDS'], ['grenade', 'Give the SODA GRENADE KIT + 3 rolls of DUCT TAPE'], ['geyser', 'Give the MINT-O GEYSER + a roll of MINT-O'],
        ['shaken', 'Give 3 shaken bottles (in the backpack)'],
        ...(features.on('cash') ? [['cash', 'Give $5.00 cash (for the grocery flyer)'], ['grocery', 'Open the grocery flyer (G)']] : [['grocery', 'Open the catalogue at the ammo (supplies, for points)'], ['broke', 'Spend every point (to see the free refill)']]),
        ['cap:capper', 'Next cap: a free RAPID CAPPER'], ['cap:grenade', 'Next cap: a free SODA GRENADE'], ['cap:geyser', 'Next cap: a free MINT-O GEYSER'],
        ['knockback', 'Put back everything knocked onto the floor'], ['none', 'Take away every weapon and supply']]) ar.add({ c: () => asay(hooks.arms(cmd)) }, 'c').name(name);
      amsgCtl = ar.add(amsg, 'msg').name('').disable();
    }
  }
  const pz = gui.addFolder('Prizes that do things').close();
  const PZ = T.prizes;
  const toys = features.on('toys');      // (parked: the stress ball, fortune ball, antacids and pet have no sliders)
  if (toys) pz.add(PZ, 'ballCalm', 0, 0.3, 0.01).name('Stress ball: caffeine off per squeeze (0.07 = about 8 BPM)');
  if (toys) pz.add(PZ, 'ballCooldown', 0, 180, 1).name('Stress ball: rest between squeezes (s)');
  pz.add(PZ, 'braceWindow', 1, 2, 0.01).name('Wrist brace: clean pop window × this');
  if (toys) {
    pz.add(PZ, 'fortuneRight', 0.5, 1, 0.01).name('Fortune ball: how often it is right');
    pz.add(PZ, 'fortuneMom', 0, 1, 0.01).name('Fortune ball: how often it says ASK YOUR MOM');
    pz.add(PZ, 'antacidMin', 0, 6, 0.1).name('Antacids: only work once this full (bottles)');
    pz.add(PZ, 'petPeckish', 1, 30, 1).name('Pet: peckish after this many bottles with no cap');
    pz.add(PZ, 'petHungry', 2, 40, 1).name('Pet: hungry after (the points stop)');
    pz.add(PZ, 'petDying', 3, 60, 1).name('Pet: plays dead after');
    pz.add(PZ, 'petSulk', 0, 12, 1).name('Pet: sulks this many bottles after you revive it');
    pz.add(PZ, 'petPay', 0, 100, 1).name('Pet: points added to every cap while fed or peckish');
    pz.add(PZ, 'petNag', 4, 90, 1).name('Pet: how often it nags (s; peckish = twice as long)');
    pz.add(PZ, 'petQuiet', 2, 20, 0.5).name('Pet: never two noises closer than (s)');
  }
  pz.add(PZ, 'slingSway', 0, 1, 0.05).name('Slingshot: crosshair wander × this');
  pz.add(PZ, 'slingSpeed', 0.2, 1, 0.05).name('Slingshot: flight time × this');
  pz.add(PZ, 'slingPoints', 1, 3, 0.05).name('Slingshot: hit points × this');
  pz.add(PZ, 'slingDraw', 0.2, 1, 0.05).name('Slingshot: power zone starts sooner (× the steady time)');
  pz.add(PZ, 'slingHold', 1, 3, 0.05).name('Slingshot: power zone lasts longer (× the time before your arm tires)');
  pz.add(PZ, 'hoopPoints', 0, 10000, 50).name('Hoop: round points for a cap through it');
  pz.add(PZ, 'hoopAgain', 0, 1, 0.05).name('Hoop: later ones in the same round pay this much of that');
  pz.add(PZ, 'hoopRadius', 0.005, 0.1, 0.001).name('Hoop: size of the hole (of the picture height)');
  pz.add(PZ, 'rocketRadius', 0.02, 0.4, 0.005).name('Bottle rocket: blast radius (of the picture height)');
  pz.add(PZ, 'rocketBig', 1, 2.5, 0.05).name('Bottle rocket: BLAST-OFF reaches × this');
  pz.add(PZ, 'rocketShake', 0, 1.2, 0.05).name('Bottle rocket: screen shake');
  pz.add(PZ, 'rocketFlash', 0, 1, 0.05).name('Bottle rocket: flash (0 = none, and no light flicker)');
  pz.add(PZ, 'rocketSlowMs', 0, 800, 10).name('Bottle rocket: slowdown, how long (ms)');
  pz.add(PZ, 'rocketSlow', 0.05, 1, 0.01).name('Bottle rocket: slowdown, how slow (1 = none)');
  pz.add(PZ, 'rocketChain', 0, 1, 0.05).name('Bottle rocket: bonus per extra thing destroyed');
  pz.add(PZ, 'rocketOutside', 0, 1, 0.05).name('Bottle rocket: how often something outside reacts');
  pz.add(T.toys, 'x', 0.3, 0.95, 0.002).name('Toys on the desk: where the first one stands, across');
  pz.add(T.toys, 'y', 0.5, 0.95, 0.002).name('Toys on the desk: how far down');
  pz.add(T.toys, 'gap', 0.03, 0.15, 0.001).name('Toys on the desk: gap from one to the next');
  pz.add(T.toys, 'stagger', 0, 0.1, 0.001).name('Toys on the desk: every other one stands this much further back');
  pz.add(T.toys, 'size', 0.4, 2, 0.02).name('Toys on the desk: size');
  pz.add(T.bag, 'x', 0.05, 0.95, 0.002).name('Backpack: where, across the bottom of the view');
  pz.add(T.bag, 'peek', 0.2, 1, 0.01).name('Backpack: how much of it shows (1 = all of it)');
  pz.add(T.bag, 'size', 0.4, 2, 0.02).name('Backpack: size');
  if (hooks.grantPrize) {
    const pmsg = { msg: 'Where each prize sits: "place" in config/catalogue.json' };
    let pmsgCtl = null;
    const psay = (s) => { pmsg.msg = s || ''; pmsgCtl?.updateDisplay(); };
    const pick = { id: hooks.prizeIds()[0] || '' };
    pz.add(pick, 'id', hooks.prizeIds()).name('Prize');
    pz.add({ c: () => psay(hooks.grantPrize(pick.id)) }, 'c').name('▶ Grant this prize now');
    pz.add({ c: () => psay(hooks.grantPrize(null)) }, 'c').name('Grant every prize now');
    pz.add({ c: () => psay(hooks.resetPrizes()) }, 'c').name('Reset all prizes (none owned, nothing ordered)');
    if (toys) for (const [n, name] of [[1, 'fed and happy'], [2, 'peckish'], [3, 'hungry'], [4, 'playing dead']]) pz.add({ c: () => psay(hooks.petStage(n)) }, 'c').name('Pet: make it ' + name + ' now');
    if (toys) for (const [k, name] of [['chirp', 'the polite chirp'], ['rumble', 'tummy rumble'], ['whine', 'whiny falling note'], ['wail', 'off-key wail'], ['trombone', 'sad trombone'], ['funeral', 'funeral march'], ['jingle', 'back-to-life jingle']]) pz.add({ c: () => psay(hooks.petNoise(k)) }, 'c').name('Pet noise: ' + name);
    pmsgCtl = pz.add(pmsg, 'msg').name('').disable();
  }

  const tp = gui.addFolder('Cassettes & the tape deck').close();
  tp.add(T.tapes, 'bottles', 1, 50, 1).name('Bottles of a brand that earn its cassette');
  tp.add(T.tapes, 'capPoints', 0, 2000, 10).name('The cassette cap pays this once you own them all');
  tp.add(T.tapes, 'pile').name('Cassettes also lie by the boom box');
  tp.add(T.tapes, 'pileX', -0.1, 0.1, 0.001).name('Cassettes by the boom box: across');
  tp.add(T.tapes, 'pileY', -0.1, 0.1, 0.001).name('Cassettes by the boom box: down');
  tp.add(T.tapes, 'pileSize', 0.2, 2, 0.01).name('Cassettes by the boom box: size');
  if (hooks.grantTape) {
    const tmsg = { msg: 'How rare the cassette cap is: "free-cassette" in config/prizes.json' };
    let tmsgCtl = null;
    const tsay = (s) => { tmsg.msg = s || ''; tmsgCtl?.updateDisplay(); };
    const ids = hooks.tapeIds();
    const pick = { id: ids[0] || '' };
    if (ids.length) tp.add(pick, 'id', ids).name('Cassette');
    tp.add({ c: () => tsay(hooks.grantTape(pick.id)) }, 'c').name('▶ Grant this cassette now');
    tp.add({ c: () => tsay(hooks.grantTape(null)) }, 'c').name('Grant every cassette now');
    tp.add({ c: () => tsay(hooks.resetTapes()) }, 'c').name('Reset the cassettes (none owned, every count back to 0)');
    tp.add({ c: () => tsay(hooks.openDeck()) }, 'c').name('Open the tape deck (T)');
    tmsgCtl = tp.add(tmsg, 'msg').name('').disable();
  }

  // Phones and touch: how much the HUD grows on a small screen, how a finger hooks the cap and pulls back a throw, where
  // the desk things sit when the HUD is bigger, and when effects are turned down to keep the frame rate up.
  {
    const P = T.touch, ph = gui.addFolder('Phones & touch').close();
    const lay = () => hooks.resize?.();
    ph.add(P, 'hudMin', 5, 12, 0.1).name('HUD text: never smaller than this (px per unit)').onChange(lay);
    ph.add(P, 'hudMax', 1, 1.8, 0.01).name('HUD: most it may grow on a small screen').onChange(lay);
    ph.add(P, 'hookPx', 10, 60, 1).name('Finger: how near the cap edge counts (px)');
    ph.add(P, 'gripPx', 14, 70, 1).name('Finger: how near the opener handle counts (px)');
    const dr = ph.addFolder('Drinking (the bottle comes to the middle)').close();
    dr.add(P, 'drinkX', -14, 14, 0.25).name('Across (0 = the middle)');
    dr.add(P, 'drinkY', 0, 16, 0.25).name('How high');
    dr.add(P, 'drinkZ', -6, 20, 0.25).name('How far toward you');
    dr.add(P, 'drinkLift', 0.1, 0.8, 0.01).name('Seconds to get there');
    const cp = ph.addFolder('The popped cap on a phone').close();
    cp.add(P, 'capSize', 1, 2.2, 0.01).name('Size on the desk (next cap)');
    cp.add(P, 'capGlow', 0, 14, 0.1).name('Light that beats on it (0 = none)');
    cp.add(P, 'capTap', 20, 80, 1).name('Finger: how near counts (px)');
    cp.add(P, 'capClear', 0, 80, 1).name('Lands this far from stickers and toys (px)');
    cp.add(P, 'capOffMag', 0, 8, 0.1).name('Rather lands off the magazine');
    cp.add(P, 'readDistance', 5, 20, 0.1).name('Read distance (cm)');
    cp.add(P, 'readDim', 0.05, 1, 0.01).name('Room brightness while reading');
    cp.add(P, 'readFade', 0, 1, 0.01).name('Desk things still showing while reading');
    cp.add(P, 'capInk', 0, 2, 0.01).name('Print contrast (new caps)');
    ph.add(P, 'aimPush').name('Rounds: slide toward the target (off = pull back, slingshot style)');
    ph.add(P, 'aimGain', 1, 4, 0.05).name('Rounds: crosshair travel per bit of thumb travel');
    ph.add(P, 'aimRestY', 0.4, 0.9, 0.01).name('Rounds: where the crosshair rests (down the screen)');
    ph.add(P, 'aimLead', 0, 0.5, 0.01).name('Rounds: crosshair starts at least this far above the thumb');
    ph.add(P, 'minPull', 0, 0.15, 0.005).name('Rounds: shortest slide that throws (share of height)');
    ph.add(P, 'liftMs', 0, 200, 5).name('Rounds: ignore the thumb\'s last moment before it lifts (ms)');
    ph.add(P, 'capRide').name('Rounds: the cap rides with the thumb');
    ph.add(P, 'capLift', 0, 0.3, 0.005).name('Rounds: how far above the thumb the cap rides (share of height)');
    ph.add(P, 'thumbRing', 0, 10, 0.1).name('Rounds: ring round the thumb and the cap (width)');
    ph.add(P, 'handX', 0.3, 0.9, 0.005).name('Rounds: where the hand or slingshot stands, across');
    ph.add(P, 'roundSize', 0.8, 2, 0.01).name('Rounds: slingshot and arc size on a phone');
    ph.add(P, 'aimRing', 0, 10, 0.1).name('Rounds: power ring around the crosshair (0 = none)');
    ph.add(P, 'gaugeSize', 0.8, 2.5, 0.01).name('Rounds: power bar size');
    ph.add(P, 'gaugeY', 0.4, 0.95, 0.005).name('Rounds: power bar foot, down the screen');
    {
      const W = T.writer, wf = gui.addFolder('The cap writer').close();
      wf.add(W, 'act2', 1, 400, 1).name('Act 2, the jabs: from bottle (opened ever)');
      wf.add(W, 'act3', 1, 800, 1).name('Act 3, the confessions: from bottle');
      wf.add(W, 'act4', 1, 1500, 1).name('Act 4, the tip-off: from bottle');
      wf.add(W, 'earlyBottles', 0, 100, 1).name('New save: no cap twice in a row for this many bottles');
      wf.add(W, 'earlyPdaGap', 0, 8, 1).name('...and other caps between two PLEASE DRINK AGAINs');
      wf.add(W, 'share1', 0, 1, 0.01).name('Act 1: share of losing caps the writer takes (after the opening run)');
      wf.add(W, 'share2', 0, 1, 0.01).name('Act 2: share');
      wf.add(W, 'share3', 0, 1, 0.01).name('Act 3: share');
      wf.add(W, 'share4', 0, 1, 0.01).name('Act 4: share');
      wf.add(W, 'episodeShare', 0, 1, 0.01).name('During an episode: share');
      wf.add(W, 'beatMin', 1, 30, 1).name('Story beat: after at least (losing caps)');
      wf.add(W, 'beatMax', 1, 40, 1).name('...and at most');
      wf.add(W, 'dareEvery', 2, 60, 1).name('A dare about every (bottles)');
      wf.add(W, 'dareBonus', 0, 1000, 10).name('Dare won: points');
      wf.add(W, 'print', 0, 1.5, 0.01).name('How much the print changes with the mood');
      wf.add(W, 'escapeChance', 0, 1, 0.01).name('Words off the cap: chance each time');
      wf.add(W, 'escapeSeconds', 0.5, 8, 0.1).name('...and for how long (s)');
      wf.add(W, 'teasers').name('Teasers (hints at what is not in the game yet)');
    }
    const pd = ph.addFolder('Desk on a small screen (blends in as the HUD grows)').close();
    pd.add(P, 'toysX', 0.4, 0.9, 0.002).name('Toys: where the row starts').onChange(lay);
    pd.add(P, 'toysGap', 0.03, 0.1, 0.001).name('Toys: gap between them').onChange(lay);
    pd.add(P, 'jarX', 0.4, 0.97, 0.002).name('Cap jar: where, across').onChange(lay);
    pd.add(P, 'jarY', 0.3, 0.98, 0.002).name('Cap jar: how far down').onChange(lay);
    pd.add(P, 'jarSize', 0.4, 2, 0.02).name('Cap jar: size').onChange(lay);
    pd.add(P, 'toySize', 0.6, 2, 0.02).name('Toys: size');
    pd.add(P, 'bodyCard', 0.6, 1.5, 0.01).name('Body card (bladder, RUN!): size');
    pd.add(P, 'orderSize', 0.6, 2.5, 0.05).name('ORDER NOW flash: size');
    pd.add(P, 'moverSize', 0.6, 2, 0.05).name('Balloons and army men in a round: size');
    pd.add(P, 'jarAside').name('Cap jar: steps aside while a bottle is in your hand');
    pd.add(P, 'bagX', 0.05, 0.6, 0.002).name('Backpack: where, across').onChange(lay);
    pd.add(P, 'bagSize', 0.4, 1.6, 0.02).name('Backpack: size').onChange(lay);
    // a phone held upright (main.js: upright): the desk view, and a round's room wider than the screen
    const U = T.upright, up = ph.addFolder('Held upright').close();
    up.add(U, 'bottle', 0.7, 1.5, 0.01).name('Bottle size against sideways').onChange(lay);
    up.add(U, 'lookUp', -20, 10, 0.1).name('Camera looks this much higher (cm)');
    up.add(U, 'aim', { 'AIM: the view turns toward your aim': 'turn', 'DRAG: the top of the screen looks round': 'look', 'TILT: tilt the phone': 'tilt' }).name('Rounds: looking round').onChange((v) => hooks.setAim?.(v));
    up.add(U, 'lookZone', 0.3, 0.9, 0.01).name('DRAG: the top part that looks round');
    up.add(U, 'lookGain', 0.3, 3, 0.05).name('DRAG: room per finger travel');
    up.add(U, 'turnEdge', 0.1, 0.5, 0.01).name('AIM: turns this near an edge');
    up.add(U, 'turnSpeed', 0.3, 4, 0.05).name('AIM: how fast it turns');
    up.add(U, 'tiltRange', 6, 45, 1).name('TILT: degrees, middle to edge');
    up.add(U, 'tiltSmooth', 1, 20, 0.5).name('TILT: how quickly it follows');
    up.add(U, 'arrows').name('Arrows for targets off the screen');
    up.add(U, 'turnHold', 0, 2, 0.05).name('Turned mid-round: wait this long (s)');
    up.add(U, 'shake', 0, 1, 0.05).name('Caffeine shake shown on the bottle');
    up.add(U, 'legBounce', 0, 1, 0.05).name('Bouncing leg: how much');
    up.add(U, 'bounceHz', 0.3, 1, 0.05).name('Bouncing leg: how fast');
    for (const [k, lo, hi] of [['toysY', 0.7, 0.98], ['toysX', 0.05, 0.6], ['toysGap', 0.05, 0.2], ['toySize', 0.5, 1.6], ['jarX', 0.5, 0.98], ['jarY', 0.7, 1], ['jarSize', 0.4, 1.4], ['bagX', 0, 0.4], ['bagSize', 0.2, 1], ['bagPeek', 0.2, 1], ['bagFan', 1, 3.5]]) up.add(U, k, lo, hi, 0.005).name(`Desk: ${k}`);
    const ust = up.addFolder('The stage (tall phone, short phone)').close();
    for (const [o, w] of [[U.stage, 'tall'], [U.stageShort, 'short']]) for (const k of ['x0', 'y0', 'x1', 'y1']) ust.add(o, k, 0, 1, 0.005).name(`${w}: ${k}`).onChange(lay);
    const pf = ph.addFolder('Frame rate').close();
    pf.add(T.perf, 'auto', { 'On phones and tablets': 'phones', 'Everywhere': 'always', 'Never': 'off' }).name('Turn effects down when it runs slow');
    pf.add(T.perf, 'minFps', 30, 60, 1).name('Slow means under this many frames a second');
    if (hooks.setQuality) {
      const q = { level: hooks.quality?.().level ?? 0 };
      pf.add(q, 'level', { 'Full (0)': 0, 'Lighter (1)': 1, 'Light (2)': 2, 'Lightest (3)': 3 }).name('Try a level now').onChange((v) => hooks.setQuality(+v));
    }
  }

  const dbg = gui.addFolder('Debug').close();
  // ---------- parked features (config/features.json): turn one on here to look at it, in this browser only ----------
  {
    const pf = dbg.addFolder('Parked features').close();
    const sw = {};
    for (const [k, name] of Object.entries(FEATURES)) {
      sw[k] = features.on(k);
      pf.add(sw, k).name(`${name}${k in features.over ? ' (this browser)' : ''}`).onChange((v) => { features.set(k, v); location.reload(); });
    }
    pf.add({ c: () => { features.clear(); location.reload(); } }, 'c').name('↺ Back to config/features.json');
    pf.add({ msg: 'Ticked = on. A change reloads the page. Saves are not touched.' }, 'msg').name('').disable();
  }
  // ---------- the UI review: every screen state, pictured ----------
  {
    const ur = dbg.addFolder('UI review (screenshots of every screen state)').close();
    const um = { msg: 'Saves into the ui-review folder beside the game folder', state: hooks.uiStates()[0], dir: 'after' };
    const umC = () => umCtl.updateDisplay();
    ur.add({ go: async () => {
      um.msg = 'Working: about two minutes, in a hidden browser…'; umC();
      try { const r = await fetch(`api/ui-review?dir=${encodeURIComponent(um.dir)}`, { method: 'POST' }); const t = (await r.text()).trim().split('\n'); um.msg = r.ok ? t.find((l) => l.startsWith('Saved')) || 'Done' : t.pop() || 'It did not run'; }
      catch { um.msg = 'Needs the game started with npm start (not the hosted copy)'; }
      umC();
    } }, 'go').name('📸 Screenshot every state (desktop and phone)');
    ur.add(um, 'dir', ['after', 'check']).name('Into the folder');
    ur.add(um, 'state', hooks.uiStates()).name('One state');
    ur.add({ go: async () => { um.msg = `Going to: ${um.state}…`; umC(); um.msg = (await hooks.uiState(um.state)) || `Showing: ${um.state}`; umC(); } }, 'go').name('Show that state here');
    const umCtl = ur.add(um, 'msg').name('').disable();
  }
  if (hooks.resetProgress) dbg.add({ c: () => hooks.resetProgress() }, 'c').name('Reset progress (fresh start for the next tester)');
  if (hooks.showLog) dbg.add({ c: () => hooks.showLog() }, 'c').name('Playtest sessions (copy as text)');
  if (hooks.newBottle) dbg.add(hooks, 'newBottle').name('Skip to a fresh bottle');
  if (hooks.forceCap) {
    const pick = { next: '(random)' };
    const dmsg = { msg: 'Pick a cap to test it' };
    let ctl = null;
    const fill = () => {
      if (ctl) ctl.destroy();
      ctl = dbg.add(pick, 'next', ['(random)', ...hooks.prizeIds()]).name('Next cap')
        .onChange((id) => { if (id !== '(random)') { dmsg.msg = hooks.forceCap(id); dmsgCtl.updateDisplay(); } });
    };
    fill();
    // the cap writer: jump about in the story, set the mood, start an episode, and put any line on the very next cap
    let mctl = null;
    const mpick = { id: '' };
    const fillMsgs = () => {
      if (!hooks.messageIds) return;
      const ids = hooks.messageIds();
      if (mctl) mctl.destroy();
      if (!ids.includes(mpick.id)) mpick.id = ids[0] || '';
      mctl = dbg.add(mpick, 'id', ids).name('Cap writer: line');
    };
    if (hooks.writer) {
      const w = hooks.writer, tell = (s) => { dmsg.msg = s; dmsgCtl.updateDisplay(); };
      dbg.add(w, 'state').name('Cap writer: now').listen().disable();
      dbg.add(w, 'bottles', 0, 400, 1).name('Cap writer: bottles they count (sets the act)').listen();
      for (const n of [1, 2, 3, 4]) dbg.add({ c: () => tell(w.act(n)) }, 'c').name(`Cap writer: jump to act ${n}`);
      dbg.add(w, 'mood', 0, 100, 1).name('Cap writer: mood (100 fine, 0 gone)').listen();
      const ep = { kind: w.episodes[0] };
      dbg.add(ep, 'kind', w.episodes).name('Cap writer: episode');
      dbg.add({ c: () => tell(w.episode(ep.kind)) }, 'c').name('Start that episode now');
      for (const [where, name] of [['hint', 'the hint bar'], ['catalogue', 'the catalogue'], ['stats', 'the six-pack card']]) dbg.add({ c: () => tell(w.escape(where)) }, 'c').name(`Cap writer: escape into ${name}`);
      fillMsgs();
      dbg.add({ c: () => tell(hooks.forceMessage(mpick.id)) }, 'c').name('Force the next cap to this line');
      dbg.add({ c: () => tell(w.beat()) }, 'c').name('Force the next cap to the next story beat');
      dbg.add({ c: () => tell(w.forget()) }, 'c').name('Reset everything the cap writer remembers (the opening run plays again)');
      dbg.add({ c: () => tell(w.skipOpening()) }, 'c').name('Skip the opening run');
    }
    // the moving targets of a shooting round: one of each, now (a round starts if none is on)
    if (hooks.spawnMover) {
      const say = (s) => { dmsg.msg = s; dmsgCtl.updateDisplay(); };
      for (const [trait, name] of [['happy', 'the happy balloon'], ['sad', 'the sad balloon'], ['smug', 'the smug balloon'], ['nervous', 'the nervous balloon'], ['asleep', 'the sleeping balloon'], ['saying', 'a balloon with a saying'], ['writer', "the cap writer's balloon"]]) dbg.add({ c: () => say(hooks.spawnMover('balloon', trait)) }, 'c').name('Moving target: ' + name);
      for (const color of ['red', 'blue', 'yellow', 'green', 'purple']) dbg.add({ c: () => say(hooks.spawnMover('balloon', 'happy', { color })) }, 'c').name(`Balloon colour: ${color}`);
      for (const [expr, name] of [['neutral', 'flat'], ['tilted', 'mouth tilted the other way'], ['short', 'a shorter mouth'], ['smallEye', 'one eye smaller'], ['round', 'a tiny round mouth']])
        dbg.add({ c: () => say(hooks.spawnMover('balloon', 'happy', { expr })) }, 'c').name(`Balloon face: ${name}`);
      dbg.add({ c: () => say(hooks.spawnMover('plane')) }, 'c').name('Moving target: a paper airplane');
      dbg.add({ c: () => say(hooks.spawnMover('soldier')) }, 'c').name('Moving target: a parachute army man (any rank)');
      for (const rank of ['private', 'corporal', 'sergeant', 'lieutenant', 'captain']) dbg.add({ c: () => say(hooks.spawnMover('soldier', rank)) }, 'c').name('Moving target: a ' + rank);
      dbg.add({ c: () => say(hooks.spawnMover('wave')) }, 'c').name('Moving target: a full wave of everything (frame-rate check)');
      dbg.add({ c: async () => say(await hooks.reloadMovers()) }, 'c').name('Reload movers.json');
    }
    dbg.add({ reload: async () => { dmsg.msg = await hooks.reloadPrizes(); dmsgCtl.updateDisplay(); fill(); fillMsgs(); } }, 'reload').name('Reload prizes.json');
    dbg.add({ add: () => hooks.addPoints(100000) }, 'add').name('Give 100,000 points');
    dbg.add({ c: () => hooks.addCaffeine(0.3) }, 'c').name('+ Caffeine (as if 2 bottles)');
    dbg.add({ c: () => hooks.calmDown() }, 'c').name('Calm down (no caffeine)');
    dbg.add({ c: () => hooks.addFull(6) }, 'c').name('+ Fullness (as if 6 more bottles)');
    dbg.add({ c: () => hooks.addBladder(0.3) }, 'c').name('+ Bladder (as if 3 bottles)');
    dbg.add({ c: () => hooks.bladderTo(0.79) }, 'c').name('Bladder to 79% (just before urgent)');
    dbg.add({ c: () => hooks.bladderTo(0.99) }, 'c').name('Bladder to 99% (about to burst)');
    dbg.add({ c: () => hooks.runNow() }, 'c').name('Run to the bathroom now');
    dbg.add({ c: () => hooks.resetBest() }, 'c').name('Reset best run');
    dbg.add({ c: () => hooks.prizeBoard() }, 'c').name('Show the prize board (P)');
    dbg.add({ c: () => hooks.playIntro() }, 'c').name('Play the opening again');
    dbg.add({ c: () => hooks.giveLetters() }, 'c').name('Give every letter except J');
    dbg.add({ c: () => hooks.shakeBottle() }, 'c').name('Shake the bottle in hand');
    dbg.add({ c: () => hooks.endPack() }, 'c').name('Finish this pack after the next bottle');
    if (hooks.forceType) {
      // any bottle type, on demand: the one in your hand if you have not started levering it, otherwise the next one
      const tp = { next: '(as dealt)' };
      dbg.add(tp, 'next', ['(as dealt)', ...hooks.bottleTypes().map((t) => t.id)]).name('Next bottle type')
        .onChange((id) => { if (id !== '(as dealt)') { dmsg.msg = hooks.forceType(id); dmsgCtl.updateDisplay(); } });
      dbg.add({ c: () => { dmsg.msg = hooks.unlockAll(true); dmsgCtl.updateDisplay(); } }, 'c').name('Unlock every bottle type now');
      dbg.add({ c: () => { dmsg.msg = hooks.unlockAll(false); dmsgCtl.updateDisplay(); } }, 'c').name('Lock them again (unlock by bottles opened)');
    }
    if (hooks.dioko) {
      // DIOKO-KOLA: each of its tricks on demand
      const D = hooks.dioko, tell = (s) => { dmsg.msg = s; dmsgCtl.updateDisplay(); };
      dbg.add({ c: () => tell(D.spawn()) }, 'c').name('DIOKO-KOLA: one in your hand');
      dbg.add({ c: () => tell(D.fakeWin()) }, 'c').name('DIOKO-KOLA: a hallucinated win under the next one');
      dbg.add({ c: () => tell(D.machineCap()) }, 'c').name("DIOKO-KOLA: the machine's own cap under the next one");
      dbg.add({ c: () => tell(D.pickForYou()) }, 'c').name('DIOKO-KOLA: picks itself for you on your next pick');
      if (features.on('cash')) dbg.add({ c: () => tell(D.y2k()) }, 'c').name('DIOKO-KOLA: the Y2K flicker now');
    }
    if (hooks.feedback) {
      // the early prototype: the feedback card, a test answer sent the way a player's goes, the title screen stamp
      const FB = hooks.feedback, tell = (s) => { dmsg.msg = s; dmsgCtl.updateDisplay(); };
      const fd = dbg.addFolder('Feedback').close();
      fd.add({ c: () => tell(FB.open('tell')) }, 'c').name('Open the feedback card (TELL US)');
      fd.add({ c: () => tell(FB.open('bug')) }, 'c').name('Open the feedback card (REPORT A BUG)');
      fd.add({ c: () => tell(FB.flyer()) }, 'c').name("Open WHAT'S COMING");
      fd.add({ c: async () => tell(await FB.test('tell')) }, 'c').name('Send a test answer (TELL US)');
      fd.add({ c: async () => tell(await FB.test('bug')) }, 'c').name('Send a test bug report');
      fd.add({ c: () => tell(FB.stamp()) }, 'c').name('Show the title screen stamp');
    }
    if (hooks.vault && features.on('vault')) {
      // the Display Vault: put any brand at any level, any display, a factory error on demand, and its numbers
      const V = hooks.vault, tell = (s) => { dmsg.msg = s; dmsgCtl.updateDisplay(); };
      const vd = dbg.addFolder('Display Vault').close();
      vd.add({ c: () => tell(V.open()) }, 'c').name('Open the vault (V)');
      const names = Object.fromEntries(V.brands().map((b) => [b.name, b.id]));
      const vs = { brand: V.brands()[0]?.id || '', all: false };
      vd.add(vs, 'brand', names).name('Brand');
      vd.add(vs, 'all').name('...or every brand at once');
      ['Locked', 'Bronze', 'Silver', 'Gold'].forEach((nm, lv) => vd.add({ c: () => tell(vs.all ? V.brands().map((b) => V.setLevel(b.id, lv)).pop().replace(/^.* is /, 'Every brand is ') : V.setLevel(vs.brand, lv)) }, 'c').name(`Set it to ${nm.toUpperCase()}${lv === 3 ? ' (its factory error)' : ''}`));
      ['SHOEBOX (free)', 'WALL SHELF', 'CURIO CABINET', 'THE VAULT'].forEach((nm, k) => vd.add({ c: () => tell(V.tier(k)) }, 'c').name(`Display: ${nm}`));
      vd.add({ c: () => tell(V.forceError()) }, 'c').name('A factory error: the next bottle (or the one in your hand)');
      const TV = T.vault;
      vd.add(TV, 'errorOdds', 2, 1000, 1).name('Factory error: 1 bottle in this many');
      vd.add(TV, 'silverClean', 1, 50, 1).name('Silver after this many clean opens');
      vd.add(TV, 'weldLevers', 1, 6, 1).name('Welded cap: levers to get it off');
      vd.add(TV, 'spin', 0, 2, 0.01).name('Turntable: slow spin (radians a second)');
      vd.add(TV, 'spinEase', 0.2, 6, 0.05).name('Turntable: how fast it gets up to its slow spin');
      vd.add(TV, 'dragSpin', 0.2, 3, 0.05).name('Bottle: how far a drag turns it');
      vd.add(TV, 'settle', 0.5, 20, 0.5).name('Bottle: stands back up this long after you let go (s)');
      vd.add(TV, 'lift', 0, 8, 0.1).name('Bottle: lifted off the turntable while turned (cm)');
      vd.add(TV, 'frontLight', 0, 3, 0.05).name('Front light on the label (share)');
      vd.add(TV, 'camFar', 60, 160, 1).name('Camera: how far back it stands (room round the bottle)');
      vd.add(TV, 'fov', 20, 60, 0.5).name('Camera: field of view (degrees)');
      vd.add(TV, 'zoomNear', 8, 80, 1).name('Zoomed all the way in: distance from the label');
      vd.add(TV, 'radioDuck', 0, 1, 0.01).name('Radio while the vault is open (share of its volume)');
      vd.add(TV, 'jingle', 0, 1.5, 0.01).name('Brand jingle volume');
      vd.add(TV, 'jingleGap', 0, 20, 0.5).name('Pause between jingles (s)');
      vd.add(TV, 'music', 0, 1.5, 0.01).name('Display music volume');
      vd.add(TV, 'gleamEvery', 1.5, 20, 0.5).name('Gold: a gleam every (s)');
      vd.add(TV, 'guideRate', 0.5, 1.5, 0.01).name('Audio guide: speaking rate');
      vd.add(TV, 'guidePitch', 0.1, 2, 0.01).name('Audio guide: pitch');
    }
    if (hooks.unlockStamp) {
      // proof of purchase stamps: open the booklet, stamp any one now, wipe them, show the secret ones
      const sp = { next: '(pick one)', hidden: false };
      let sctl = null;
      dbg.add({ c: () => hooks.booklet() }, 'c').name('Open the stamp booklet (B)');
      const sfill = () => {
        // (after a reload the list is made again, in the same place)
        const after = sctl ? sctl.domElement.nextSibling : null;
        if (sctl) sctl.destroy();
        sctl = dbg.add(sp, 'next', ['(pick one)', ...hooks.stampIds()]).name('Stamp this one now')
          .onChange((id) => { if (id !== '(pick one)') { dmsg.msg = hooks.unlockStamp(id); dmsgCtl.updateDisplay(); } });
        if (after) after.before(sctl.domElement);
      };
      sfill();
      dbg.add({ c: () => { for (const id of hooks.stampIds()) hooks.unlockStamp(id); dmsg.msg = 'Every stamp stamped'; dmsgCtl.updateDisplay(); } }, 'c').name('Stamp every one now');
      dbg.add({ c: () => { dmsg.msg = hooks.resetStamps(); dmsgCtl.updateDisplay(); } }, 'c').name('Reset all stamps');
      dbg.add(sp, 'hidden').name('Show the hidden stamps in the booklet').onChange((v) => hooks.showHiddenStamps(v));
      dbg.add({ c: async () => { dmsg.msg = await hooks.reloadStamps(); dmsgCtl.updateDisplay(); sp.next = '(pick one)'; sfill(); } }, 'c').name('Reload achievements.json');
    }
    const dmsgCtl = dbg.add(dmsg, 'msg').name('').disable();
  }

  gui.hide();
  // the "Opened 12 · last 3.1s" line under the cash tag is a debug readout: only with the panel open
  // (the "Tab: tuning panel" note at the corner shows only once debug is on: the panel has been opened, or the page was loaded with ?debug)
  if (new URLSearchParams(location.search).has('debug')) document.body.classList.add('debugOn');
  const toggle = () => { gui._hidden ? gui.show() : gui.hide(); document.body.classList.toggle('debugOpen', !gui._hidden); document.body.classList.add('debugOn'); };
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' || e.key === '`') { e.preventDefault(); toggle(); }
  });
  // A phone has no Tab key: with ?debug on the address a small TUNING button at the top opens and shuts the panel.
  // Without ?debug it is not there at all, so players never see it.
  if (new URLSearchParams(location.search).has('debug')) {
    const b = document.createElement('button');
    b.id = 'tuneBtn'; b.textContent = 'TUNING';
    for (const ev of ['pointerdown', 'pointerup']) b.addEventListener(ev, (e) => e.stopPropagation());
    b.addEventListener('click', (e) => { e.stopPropagation(); b.blur(); toggle(); b.classList.toggle('on', !gui._hidden); });
    document.body.appendChild(b);
  }
  return gui;
}
