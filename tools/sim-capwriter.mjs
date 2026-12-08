// How the caps that talk back come out over a visit: node tools/sim-capwriter.mjs [seconds per bottle] [visits]
// It plays many visits with the real picker (js/capwriter.js) and the real messages (config/prizes.json), and a
// plain model of the player: one bottle every so many seconds, caffeine and bladder as in js/tuning.js, a bathroom
// run when the bladder is about 85% full. It prints when the cap writer starts cracking and goes unhinged, how many
// caps in a hundred are messages, and checks the rules (no repeats, never more than the share).
import fs from 'node:fs';
import { capWriter, TIERS } from '../js/capwriter.js';

const table = JSON.parse(fs.readFileSync(new URL('../config/prizes.json', import.meta.url), 'utf8'));
const LIMITS = { big: { lines: 3, chars: 9 }, small: { lines: 4, chars: 13 } };
const VISITS = +process.argv[3] || 2000, BOTTLES = 120;
const FEEL = { caffeinePerBottle: 0.15, caffeineHalfLife: 40, bladderPerBottle: 0.06, runAt: 0.85, runSeconds: 14 };
const winShare = (() => { const m = table.entries.filter((e) => (e.weight || 0) > 0 && !e.table && !e.onlyIf); const t = m.reduce((s, e) => s + e.weight, 0); return m.filter((e) => e.win).reduce((s, e) => s + e.weight, 0) / t; })();

function visit(pace) {
  capWriter.cfg = null; capWriter.list = []; capWriter.cfg = undefined;
  capWriter.cfg = (capWriter.load({ capWriter: table.capWriter, messages: table.messages }), capWriter.cfg);
  capWriter.reset();
  let caffeine = 0, bladder = 0, loserRow = 0, t = 0, firstCrack = 0, firstUnhinged = 0, msgs = 0, pairs = 0, split = 0, held = false;
  const seen = [], kinds = { reactive: 0, writer: 0, second: 0, correction: 0 }, tiersAt = [];
  for (let n = 1; n <= BOTTLES; n++) {
    t += pace;
    caffeine = caffeine * Math.pow(0.5, pace / FEEL.caffeineHalfLife) + FEEL.caffeinePerBottle;
    const bpm = Math.min(200, 68 + 110 * caffeine);
    capWriter.bottle(bpm);
    if (!firstCrack && capWriter.tier !== 'corporate') firstCrack = n;
    if (!firstUnhinged && capWriter.tier === 'unhinged') firstUnhinged = n;
    tiersAt.push(TIERS.indexOf(capWriter.tier));
    const win = held || Math.random() < winShare; held = false;
    const sloppy = Math.random() < 0.25;
    const waiting = !!capWriter.pending;
    const m = capWriter.pick({ loser: !win, canWait: win, ruined: false }, {
      sloppyRow: sloppy ? 1 : 0, cleanRow: sloppy ? 0 : 2, loserRow: loserRow + 1, brandRow: 2, inOrderPacks: 0,
      bladder: Math.round(bladder * 100), bpm, full: 3, count: n, minutes: t / 60, hour: 15,
    });
    if (m) {
      if (win) held = true;                 // the prize waits under the next cap
      if (seen.includes(m.id)) throw new Error(`repeat: ${m.id}`);
      seen.push(m.id); msgs++; kinds[m.kind]++;
      if (waiting) pairs++;
      loserRow++;
    } else { if (waiting) split++; loserRow = win ? 0 : loserRow + 1; }
    bladder += FEEL.bladderPerBottle;
    if (bladder >= FEEL.runAt) { bladder = 0; caffeine *= 0.6; t += FEEL.runSeconds; caffeine *= Math.pow(0.5, FEEL.runSeconds / FEEL.caffeineHalfLife); capWriter.relief(); }
  }
  return { firstCrack, firstUnhinged, msgs, pairs, split, kinds, tiersAt };
}

const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
capWriter.load(table, LIMITS);   // (prints a warning for any message that does not fit)
console.log(`${table.messages.length} messages, winners are ${(winShare * 100).toFixed(1)}% of caps, ${VISITS} visits of ${BOTTLES} bottles each\n`);
for (const pace of process.argv[2] ? [+process.argv[2]] : [10, 14, 20]) {
  const runs = Array.from({ length: VISITS }, () => visit(pace));
  const bpmSteady = 68 + 110 * (FEEL.caffeinePerBottle / (1 - Math.pow(0.5, pace / FEEL.caffeineHalfLife)));
  const crack = runs.map((r) => r.firstCrack).filter(Boolean), unh = runs.map((r) => r.firstUnhinged).filter(Boolean);
  const share = [0, 1, 2].map((ti) => mean(runs.map((r) => r.tiersAt.filter((x) => x === ti).length / BOTTLES)));
  console.log(`one bottle every ${pace} s (heart settles near ${Math.round(Math.min(200, bpmSteady))} BPM):`);
  console.log(`  cracking from bottle ${median(crack)}, unhinged from bottle ${median(unh)}${unh.length < runs.length ? ` (never in ${runs.length - unh.length} visits)` : ''}`);
  console.log(`  time spent: corporate ${(share[0] * 100).toFixed(0)}%, cracking ${(share[1] * 100).toFixed(0)}%, unhinged ${(share[2] * 100).toFixed(0)}%`);
  console.log(`  messages: ${mean(runs.map((r) => r.msgs)).toFixed(1)} in ${BOTTLES} caps (1 in ${(BOTTLES / mean(runs.map((r) => r.msgs))).toFixed(1)}); second halves and corrections that came on the very next cap: ${mean(runs.map((r) => r.pairs)).toFixed(1)}, kept waiting a cap: ${mean(runs.map((r) => r.split)).toFixed(2)}`);
  console.log(`  by kind: ${Object.keys(runs[0].kinds).map((k) => `${k} ${mean(runs.map((r) => r.kinds[k])).toFixed(1)}`).join(', ')}\n`);
}
