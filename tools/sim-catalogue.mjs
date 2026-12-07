// How fast do points come in, and how long does each catalogue item take to earn?
//   node --no-warnings tools/sim-catalogue.mjs            (a 15 minute session, 3000 made-up players of each kind)
//   node --no-warnings tools/sim-catalogue.mjs 30 2000    (thirty minutes, 2000 players)
// It reads the real config files (catalogue, prizes, bottles, targets, room, achievements, tuning) and plays a MODEL of
// a player against them, the same model as tools/sim-stamps.mjs with the points added: every cap's base points with
// the streak, clean pop and squirm bonuses, points caps, shooting rounds and stamp rewards. The made-up player buys the
// cheapest thing in the catalogue they do not own as soon as they can afford it. The guesses about players are the
// PLAYERS table below. It is an estimate, not a measurement: the playtest log's "Points earned" is the measurement.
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
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const prizeTable = read('config/prizes.json'), roomCfg = read('config/room.json'), targets = read('config/targets.json');
const cat = fs.existsSync(path.join(root, 'config/catalogue.json')) ? read('config/catalogue.json') : { editions: [] };
const items = (cat.editions[0]?.items || []).slice().sort((a, b) => a.price - b.price);

const MINUTES = Number(process.argv[2]) || 15, PLAYERS_N = Number(process.argv[3]) || 3000;

// ---- the guesses (see tools/sim-stamps.mjs) ----
const PLAYERS = {
  'slow, first time':    { first: 45, cycle: 17, clean: 0.45, foam: 0.05, hit: 0.35, goes: 0.35 },
  'typical, first time': { first: 35, cycle: 13.5, clean: 0.55, foam: 0.04, hit: 0.5, goes: 0.5 },
  'quick, first time':   { first: 25, cycle: 10.5, clean: 0.7, foam: 0.03, hit: 0.65, goes: 0.7 },
  'typical, coming back': { first: 14, cycle: 12.5, clean: 0.6, foam: 0.04, hit: 0.55, goes: 0.6 },
};

const F = T.feel, R = T.round, POP = T.pop;
const econ = { basePoints: [10, 40], streakStep: 0.25, streakMax: 8, squirmFrom: 0.5, squirmBonusAt100: 1, ...(prizeTable.economy || {}) };
const isWin = (e) => !!e.win;
// what each thing in the room pays when a cap hits it
const thingPts = [
  ...(roomCfg.things || []).map((t) => targets.kinds?.[t.sprite || t.kind]?.points || 0),
  ...(targets.targets || []).map((t) => t.points || 0),
];
const rp = (n) => (n > 0 ? Math.max(1, Math.round(n * R.payScale)) : 0);
const pickWeighted = (list, w) => { let r = Math.random() * list.reduce((s, x) => s + w(x), 0); for (const x of list) { r -= w(x); if (r <= 0) return x; } return list[list.length - 1]; };
const rollCap = (type) => {
  const want = type.prizeTable === 'main' ? undefined : type.prizeTable;
  const pool = prizeTable.entries.filter((e) => (e.table || undefined) === want && e.weight > 0 && !e.when && !e.onlyIf);
  return pickWeighted(pool, (e) => e.weight * (isWin(e) ? type.luck : 1));
};

function play(P, seconds) {
  const save = { stamps: {} };
  let t = 0, points = 0, earned = 0;
  const from = { caps: 0, wins: 0, rounds: 0, stamps: 0 };
  const earn = (n, why) => { points += n; earned += n; from[why] += n; };
  stamps.bind(save.stamps, (a) => earn(a.reward?.points || 0, 'stamps'));
  const seen = {}, half = F.caffeineHalfLife, bought = [], firstHit = new Set();
  const packAt = [];      // points earned by the end of each six-pack
  let caffeine = 0, bladder = 0, jar = 0, packs = 0, runBottles = 0, monitor = false, count = 0, streak = 0;
  const wait = (s) => { t += s; caffeine *= Math.pow(0.5, s / half); };
  const bpmNow = (type) => Math.min(200, 68 + 110 * caffeine + (type?.heartJump || 0));
  const shop = () => { for (;;) { const it = items.find((x) => !bought.some((b) => b.id === x.id)); if (!it || it.price > points) return; points -= it.price; bought.push({ id: it.id, at: t, bottles: count }); } };
  wait(P.first - P.cycle);
  while (t < seconds) {
    const { ids } = bottles.deal(packs + 1, Math.max(1, Math.round(F.packSize)), seen, false);
    const pack = ids.map((id) => bottles.get(id)).sort(() => Math.random() - 0.5);
    while (pack.length && t < seconds) {
      const type = pack.shift();
      wait(P.cycle * (0.8 + 0.4 * Math.random()) * (type.rule === 'twist' ? 1.4 : type.rule === 'rusty' ? 1.25 : type.rule === 'warm' ? 1.3 : 1));
      if (t >= seconds) break;
      const bpm = bpmNow(type);
      monitor = bpm >= F.heartShowBpm || (monitor && bpm >= F.heartShowBpm - 10);
      const foam = Math.random() < P.foam * (type.rule === 'warm' ? 5 : 1);
      const kind = foam ? 'foam' : type.rule === 'twist' || !monitor ? 'plain' : Math.random() < P.clean * (type.popWindow < 1 ? 0.75 : 1) ? 'clean' : 'sloppy';
      count++; seen[type.id] = true;
      stamps.add('bottles'); if (kind === 'clean') stamps.add('cleanPops');
      stamps.emit('pop', { kind, brand: type.id, bpm: Math.round(bpm), twist: type.rule === 'twist' });
      streak = kind === 'foam' || kind === 'sloppy' ? 0 : Math.min(econ.streakMax, streak + 1);
      const e = count === 1 ? prizeTable.entries.find((x) => x.id === 'please-drink-again') : rollCap(type);
      const lost = kind === 'sloppy' && type.sloppyLosesPrize && isWin(e);
      stamps.emit('cap', { id: e.id, win: isWin(e), countCap: false, letter: e.letter || '', ruined: foam, lost });
      if (!foam) {
        // every cap you read pays its base points, raised by the streak, a clean pop and a full bladder
        const k = clamp01((bpm - F.heartShowBpm) / Math.max(1, 200 - F.heartShowBpm));
        let mult = 1;
        if (streak >= 2) mult += (streak - 1) * econ.streakStep;
        if (kind === 'clean') mult += POP.bonusLow + (POP.bonusHigh - POP.bonusLow) * k;
        if (F.bladderRun && bladder > econ.squirmFrom) mult += econ.squirmBonusAt100 * (bladder - econ.squirmFrom) / Math.max(0.01, 1 - econ.squirmFrom);
        earn(Math.round((econ.basePoints[0] + Math.random() * (econ.basePoints[1] - econ.basePoints[0])) * mult), 'caps');
        if (!lost && e.award?.points) earn(e.award.points, 'wins');
        if (!lost && e.award?.bottles) for (let n = 0; n < e.award.bottles; n++) pack.push(bottles.standard);
      }
      if (!isWin(e) || foam || lost) jar++;
      const drank = foam ? 0.6 : 1;
      caffeine = Math.max(0, caffeine + F.caffeinePerBottle * type.caffeine * drank);
      bladder += F.bladderPerBottle * type.bladder * drank;
      runBottles++;
      const late = bladder >= 1;
      if (F.bladderRun && (late || (bladder >= F.bladderUrgent && Math.random() < P.goes))) {
        wait(late ? 16 : 13);
        stamps.add('runs'); if (late) stamps.add('lateRuns');
        stamps.emit('run', { bottles: runBottles, late, held: Math.round(Math.min(1, bladder) * 100) });
        bladder = 0; runBottles = 0; caffeine *= 0.6;
      }
      if (R.enabled && jar >= R.jarSize) {
        jar = 0;
        wait(6 + R.jarSize * 3.5);
        let hits = 0, combo = 0; const hitNow = new Set(), brokenNow = new Set();
        for (let n = 0; n < R.jarSize; n++) {
          if (Math.random() >= P.hit) { combo = 0; continue; }
          hits++; combo++;
          const i = Math.floor(Math.random() * thingPts.length), mult = 1 + R.comboStep * Math.min(combo - 1, R.comboMax);
          const worth = thingPts[i] * (brokenNow.has(i) ? targets.brokenPoints ?? 0.1 : 1);
          earn(rp(worth * mult + (hitNow.has(i) ? 0 : R.newTargetBonus) + (firstHit.has(i) ? 0 : targets.firstBonus || 0)), 'rounds');
          hitNow.add(i); brokenNow.add(i); firstHit.add(i);
        }
        if (Math.random() < R.flyChance * P.hit * 0.3) earn(rp(R.flyPoints), 'rounds');
        stamps.add('rounds');
        stamps.emit('round', { shots: R.jarSize, hits, misses: R.jarSize - hits, broke: brokenNow.size, points: 0, combo: 0 });
      }
      shop();
    }
    if (!pack.length) { packs++; packAt.push(earned); stamps.emit('pack', { slips: 0, foam: 0, opened: 6 }); stamps.set('packs', packs); wait(2); }
  }
  return { earned, from, bottles: count, packs, bought, packAt };
}
function clamp01(x) { return Math.max(0, Math.min(1, x)); }
const fmt = (n) => Math.round(n).toLocaleString('en-US');

console.log(`Points earned in a ${MINUTES} minute session (${PLAYERS_N} made-up players of each kind; a model, not a measurement)\n`);
for (const [name, P] of Object.entries(PLAYERS)) {
  const sum = { earned: 0, bottles: 0, packs: 0, caps: 0, wins: 0, rounds: 0, stamps: 0, bought: 0 };
  const pack = [0, 0, 0, 0], packN = [0, 0, 0, 0], when = {}, got = {}, whenB = {};
  for (let i = 0; i < PLAYERS_N; i++) {
    const r = play(P, MINUTES * 60);
    sum.earned += r.earned; sum.bottles += r.bottles; sum.packs += r.packs; sum.bought += r.bought.length;
    for (const k of Object.keys(r.from)) sum[k] += r.from[k];
    r.packAt.slice(0, 4).forEach((v, k) => { pack[k] += v; packN[k]++; });
    for (const b of r.bought) { got[b.id] = (got[b.id] || 0) + 1; when[b.id] = (when[b.id] || 0) + b.at; whenB[b.id] = (whenB[b.id] || 0) + b.bottles; }
  }
  const n = PLAYERS_N;
  console.log(`${name.toUpperCase()}: ${fmt(sum.earned / n)} points from ${(sum.bottles / n).toFixed(0)} bottles (${(sum.packs / n).toFixed(1)} six-packs), about ${fmt(sum.earned / sum.bottles * 6)} a six-pack`);
  console.log(`  where they come from: caps ${Math.round(sum.caps / sum.earned * 100)}%, points caps ${Math.round(sum.wins / sum.earned * 100)}%, shooting rounds ${Math.round(sum.rounds / sum.earned * 100)}%, stamps ${Math.round(sum.stamps / sum.earned * 100)}%`);
  console.log(`  points by the end of six-pack 1, 2, 3, 4: ${pack.map((v, k) => (packN[k] ? fmt(v / packN[k]) : '-')).join(', ')}`);
  if (items.length) {
    console.log(`  bought ${(sum.bought / n).toFixed(1)} catalogue items on average`);
    for (const it of items) {
      const c = got[it.id] || 0;
      if (!c) continue;
      console.log(`  ${String(Math.round(c / n * 100)).padStart(4)}%  ${it.name.padEnd(18)} ${fmt(it.price).padStart(9)} pts   around ${(when[it.id] / c / 60).toFixed(1)} min, bottle ${Math.round(whenB[it.id] / c)}`);
    }
  }
  console.log('');
}
