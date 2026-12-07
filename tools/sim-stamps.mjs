// How many stamps does a new player earn in their first ten minutes?
//   node tools/sim-stamps.mjs            (ten minutes, 4000 made-up players of each kind)
//   node tools/sim-stamps.mjs 20 2000    (twenty minutes, 2000 players)
// It reads the real config files (achievements, bottles, prizes, tuning) and the game's own stamp keeper and pack
// dealer, and plays a MODEL of a player against them: no graphics, no mouse. The model's guesses are the PLAYERS
// table below (seconds per bottle, how often a pop is clean, how often a thrown cap hits...). Change them to match
// what the playtest log says about real people. It is an estimate, not a measurement.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
globalThis.fetch = async (url) => {
  const file = path.join(root, String(url).split('?')[0]);
  return fs.existsSync(file) ? { ok: true, json: async () => JSON.parse(fs.readFileSync(file, 'utf8')) } : { ok: false, status: 404 };
};
const quiet = console.warn; console.warn = () => {};
const { stamps } = await import('../js/stamps.js');
const { bottles } = await import('../js/bottles.js');
const { T, loadTuning } = await import('../js/tuning.js');
await loadTuning().catch(() => {});
await stamps.load(); await bottles.load();
console.warn = quiet;
const prizeTable = JSON.parse(fs.readFileSync(path.join(root, 'config/prizes.json'), 'utf8'));
const room = JSON.parse(fs.readFileSync(path.join(root, 'config/room.json'), 'utf8'));

const MINUTES = Number(process.argv[2]) || 10, PLAYERS_N = Number(process.argv[3]) || 4000;

// ---- the guesses ----
// first: seconds on the opening ad and the first bottle. cycle: seconds per bottle after that (lever, read, drink, next).
// clean: share of judged pops that are clean. foam: share of pops that foam over. hit: share of thrown caps that hit.
// goes: once the bladder is urgent, the chance per bottle that they run for it in time.
const PLAYERS = {
  'slow, first time':   { first: 45, cycle: 17, clean: 0.45, foam: 0.05, hit: 0.35, goes: 0.35 },
  'typical, first time': { first: 35, cycle: 13.5, clean: 0.55, foam: 0.04, hit: 0.5, goes: 0.5 },
  'quick, first time':  { first: 25, cycle: 10.5, clean: 0.7, foam: 0.03, hit: 0.65, goes: 0.7 },
};

const F = T.feel, R = T.round;
const isWin = (e) => !!e.win;
const word = (prizeTable.letters?.word || 'FIGHTER JET').replace(/ /g, '');
const wordLetters = [...new Set(word)];
const things = (room.things || []).map((t) => t.id);
const pickWeighted = (list, w) => { let r = Math.random() * list.reduce((s, x) => s + w(x), 0); for (const x of list) { r -= w(x); if (r <= 0) return x; } return list[list.length - 1]; };
const rollCap = (type) => {
  const want = type.prizeTable === 'main' ? undefined : type.prizeTable;
  const pool = prizeTable.entries.filter((e) => (e.table || undefined) === want && e.weight > 0 && !e.when);
  return pickWeighted(pool, (e) => e.weight * (isWin(e) ? type.luck : 1));
};

function play(P, seconds) {
  const save = { stamps: {} }, earned = [];
  let t = 0;
  stamps.bind(save.stamps, (a) => earned.push({ id: a.id, at: t }));
  stamps.set('brandsTotal', bottles.types.filter((x) => x.weight > 0).length);
  stamps.set('lettersTotal', wordLetters.length);
  stamps.set('thingsTotal', things.length);
  stamps.set('capMessagesTotal', prizeTable.entries.filter((e) => e.weight > 0).length);
  const seen = {}, letters = {}, half = F.caffeineHalfLife;
  let caffeine = 0, bladder = 0, jar = 0, packs = 0, runBottles = 0, monitor = false, count = 0;
  const wait = (s) => { t += s; caffeine *= Math.pow(0.5, s / half); };
  const bpmNow = (type) => Math.min(200, 68 + 110 * caffeine + (type?.heartJump || 0));
  wait(P.first - P.cycle);
  while (t < seconds) {
    const { ids } = bottles.deal(packs + 1, Math.max(1, Math.round(F.packSize)), seen, false);
    const pack = ids.map((id) => bottles.get(id)).sort(() => Math.random() - 0.5);
    while (pack.length && t < seconds) {
      const type = pack.shift();
      wait(P.cycle * (0.8 + 0.4 * Math.random()) * (type.rule === 'twist' ? 1.4 : type.rule === 'rusty' ? 1.25 : type.rule === 'warm' ? 1.3 : 1));
      if (t >= seconds) break;
      // the pop
      const bpm = bpmNow(type);
      stamps.max('peakBpm', Math.round(bpm));
      monitor = bpm >= F.heartShowBpm || (monitor && bpm >= F.heartShowBpm - 10);
      if (type.rule === 'twist' && !seen[type.id]) { for (let k = 0; k < (Math.random() < 0.6 ? 2 : 1); k++) stamps.emit('skid', { brand: type.id }); }
      const foam = Math.random() < P.foam * (type.rule === 'warm' ? 5 : 1);
      const kind = foam ? 'foam' : type.rule === 'twist' || !monitor ? 'plain' : Math.random() < P.clean * (type.popWindow < 1 ? 0.75 : 1) ? 'clean' : 'sloppy';
      count++;
      stamps.add('bottles');
      if (kind === 'clean') stamps.add('cleanPops');
      seen[type.id] = true;
      stamps.set('brands', Object.keys(seen).length);
      stamps.emit('pop', { kind, brand: type.id, bpm: Math.round(bpm), twist: type.rule === 'twist' });
      // the cap
      const e = count === 1 ? prizeTable.entries.find((x) => x.id === 'please-drink-again') : rollCap(type);
      const lost = kind === 'sloppy' && type.sloppyLosesPrize && isWin(e);
      stamps.emit('cap', { id: e.id, win: isWin(e), countCap: (e.lines || []).some((l) => l.includes('{count}')), letter: e.letter || '', ruined: foam, lost });
      if (!foam) stamps.mark('caps', e.id, 'capMessages');
      if (!foam && !lost && e.letter) { letters[e.letter] = 1; stamps.set('letters', wordLetters.filter((c) => letters[c]).length); }
      if (!foam && !lost && e.award?.bottles) for (let k = 0; k < e.award.bottles; k++) pack.push(bottles.standard);
      if (!isWin(e) || foam || lost) jar++;
      // the drink
      const drank = foam ? 0.6 : 1;
      caffeine = Math.max(0, caffeine + F.caffeinePerBottle * type.caffeine * drank);
      bladder += F.bladderPerBottle * type.bladder * drank;
      runBottles++;
      stamps.max('bestRun', runBottles);
      // a bathroom run: by choice once it is urgent, or too late
      const late = bladder >= 1;
      if (F.bladderRun && (late || (bladder >= F.bladderUrgent && Math.random() < P.goes))) {
        wait(late ? 16 : 13);
        stamps.add('runs'); if (late) stamps.add('lateRuns');
        stamps.emit('run', { bottles: runBottles, late, held: Math.round(Math.min(1, bladder) * 100) });
        bladder = 0; runBottles = 0; caffeine *= 0.6;
      }
      // a full cap jar: a shooting round
      if (R.enabled && jar >= R.jarSize) {
        jar = 0;
        wait(6 + R.jarSize * 3.5);
        let hits = 0, broke = 0; const brokenNow = new Set();
        for (let k = 0; k < R.jarSize; k++) {
          if (Math.random() >= P.hit) continue;
          hits++;
          const id = things[Math.floor(Math.random() * things.length)];
          if (!brokenNow.has(id)) { brokenNow.add(id); broke++; stamps.mark('things', id, 'thingsBroken'); }
          stamps.emit('hit', { thing: id, broke: true });
        }
        stamps.add('rounds');
        stamps.emit('round', { shots: R.jarSize, hits, misses: R.jarSize - hits, broke, points: 0, combo: 0 });
      }
    }
    if (!pack.length) { packs++; stamps.emit('pack', { slips: 0, foam: 0, opened: 6 }); stamps.set('packs', packs); wait(2); }
  }
  return { earned: earned.filter((x) => x.at <= seconds), bottles: count, packs };
}

console.log(`Stamps earned in the first ${MINUTES} minutes (${PLAYERS_N} made-up players of each kind; a model, not a measurement)\n`);
for (const [name, P] of Object.entries(PLAYERS)) {
  const tally = {}, when = {}, hist = {};
  let total = 0, bottlesSum = 0;
  for (let i = 0; i < PLAYERS_N; i++) {
    const r = play(P, MINUTES * 60);
    total += r.earned.length; bottlesSum += r.bottles;
    hist[r.earned.length] = (hist[r.earned.length] || 0) + 1;
    for (const e of r.earned) { tally[e.id] = (tally[e.id] || 0) + 1; when[e.id] = (when[e.id] || 0) + e.at; }
  }
  console.log(`${name.toUpperCase()}: ${(total / PLAYERS_N).toFixed(1)} stamps on average, from ${(bottlesSum / PLAYERS_N).toFixed(0)} bottles`);
  console.log('  how many players got how many: ' + Object.keys(hist).sort((a, b) => a - b).map((k) => `${k}: ${Math.round(hist[k] / PLAYERS_N * 100)}%`).join('   '));
  for (const a of stamps.list) {
    const n = tally[a.id] || 0;
    if (n) console.log(`  ${String(Math.round(n / PLAYERS_N * 100)).padStart(3)}%  ${a.name.padEnd(24)} ${n ? `around ${(when[a.id] / n / 60).toFixed(1)} min` : ''}`);
  }
  console.log('');
}
