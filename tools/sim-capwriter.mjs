// How the cap writer comes out over many visits: node tools/sim-capwriter.mjs [seconds per bottle] [players]
// It plays with the real picker (js/capwriter.js), the real lines (config/capwriter.json) and the sliders in
// js/tuning.js (T.writer), and a plain model of the player: one bottle every so many seconds, clean pops most of
// the time, a slip now and then, a shooting round every six losing caps, a bathroom run when the bladder is about
// 85% full. It prints how long each act takes to reach, how often the writer speaks, how many episodes come up, how
// long the lines last, and it checks the rules (no line twice in a visit, beats in order).
import fs from 'node:fs';
import { capWriter, ACTS, EPISODES } from '../js/capwriter.js';
import { T } from '../js/tuning.js';

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../config/${f}`, import.meta.url), 'utf8'));
const table = read('prizes.json'), lines = read('capwriter.json'), types = read('bottles.json').types;
const LIMITS = { big: { lines: 3, chars: 9 }, small: { lines: 4, chars: 13 } };
const PACE = +process.argv[2] || 14, PLAYERS = +process.argv[3] || 300;
const F = T.feel, W = T.writer;
const ROUND_SECONDS = 25, RUN_SECONDS = 14, RUN_AT = 0.85;
// the player: how the pops go once the heart monitor is up (it comes after a few bottles), and what goes wrong
const PLAYER = { clean: 0.6, slip: 0.07, foam: 0.03, hitRate: 0.5, monitorFrom: 8, bigWin: 0.04 };
const plain = table.entries.filter((e) => (e.weight || 0) > 0 && !e.table && !e.onlyIf);
const weight = plain.reduce((s, e) => s + e.weight, 0);
const winShare = plain.filter((e) => e.win).reduce((s, e) => s + e.weight, 0) / weight;
const losers = plain.filter((e) => !e.win), loserWeight = losers.reduce((s, e) => s + e.weight, 0);
const loserId = () => { let r = Math.random() * loserWeight; return (losers.find((e) => (r -= e.weight) <= 0) || losers[0]).id; };
const pda = (plain.find((e) => e.id === 'please-drink-again')?.weight || 0) / plain.filter((e) => !e.win).reduce((s, e) => s + e.weight, 0);
const things = ['poster', 'neon', 'trophy', 'globe', 'bottle', 'lamp', 'mug', 'boombox', 'chair', 'tv'];
const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

capWriter.load(lines, LIMITS);
for (const p of capWriter.problems) console.log(`PROBLEM: ${p}`);

// One player. visits: [bottles, bottles, ...]; from: the bottle count to start at (to look at one act on its own);
// tune: slider overrides. Returns what happened.
function play(visits, { from = 0, tune = {} } = {}) {
  const mem = { n: from }, o = { t: 0, bottles: 0, losers: 0, writer: 0, types: {}, episodes: {}, actMin: {}, beatsAt: [], dryAt: 0, dryCaps: 0,
    byAct: [0, 0, 0, 0].map(() => ({ losers: 0, writer: 0, episode: 0 })), dares: 0, daresWon: 0, waited: 0, gifts: 0, errors: [], seenEver: new Set() };
  capWriter.bind(mem, { ...W, ...tune }, { bottles: from });
  o.script = [];
  let held = false, total = from;
  for (const bottles of visits) {
    capWriter.reset();
    let caffeine = 0, bladder = 0, loserRow = 0, cleanRow = 0, sloppyRow = 0, jar = 0, brandRow = 0, brand = null, epi = null;
    const t0 = o.t, seen = new Set();
    for (let n = 1; n <= bottles; n++) {
      o.t += PACE; o.bottles++; total++;
      caffeine = caffeine * Math.pow(0.5, PACE / F.caffeineHalfLife) + F.caffeinePerBottle;
      const bpm = Math.min(200, 68 + 110 * caffeine);
      const monitor = total > PLAYER.monitorFrom;
      if (Math.random() < PLAYER.slip) capWriter.did('slip');
      const foam = Math.random() < PLAYER.foam;
      const kind = foam ? 'foam' : !monitor ? 'plain' : Math.random() < PLAYER.clean ? 'clean' : 'sloppy';
      if (kind === 'clean') { cleanRow++; sloppyRow = 0; } else if (kind === 'sloppy') { sloppyRow++; cleanRow = 0; } else if (foam) cleanRow = sloppyRow = 0;
      const b = pick(types);
      brandRow = brand === b.id ? brandRow + 1 : 1; brand = b.id;
      const act = capWriter.act;
      if (!o.actMin[act]) o.actMin[act] = o.t / 60;
      capWriter.bottle(bpm);
      capWriter.dared(kind);
      const title = total === 1;                 // (the very first cap of a new save is the title card: PLEASE DRINK AGAIN)
      const win = !title && (held || Math.random() < winShare); held = false;
      const id = title ? 'please-drink-again' : win ? 'a-prize' : loserId();
      const m = capWriter.pick({ ruined: foam && !title, loser: !win && !title, title, id, win, canWait: win }, {
        sloppyRow, cleanRow, loserRow: loserRow + 1, brandRow, inOrderPacks: 0, bladder: Math.round(bladder * 100), bpm: Math.round(bpm), full: 3, count: n, total,
        streak: cleanRow, minutes: (o.t - t0) / 60, hour: 15, monitor: monitor ? 1 : 0, rounds: 1, bladderOn: total > 12 ? 1 : 0, mixed: total > 30 ? 1 : 0, catalogueOut: 1,
        jarSize: 6, tapeNeed: 10, deposit: 5, owns: [], standing: things, brand: b.id, seen: total > 30 ? types.map((x) => x.id) : ['cola', 'mini'],
      });
      capWriter.popped(kind, b.id);
      capWriter.did(`open:${b.id}`, { brand: b.short || b.id });
      if (!foam && !win) { o.losers++; o.byAct[act - 1].losers++; }
      if (o.bottles <= 60) o.script.push(m?.give ? `(${m.give})` : m ? m.lines.join(' ') : win ? '' : foam ? '(soaked)' : `(${id})`);
      if (m?.give && mem.opening < 0) o.gifts++;
      else if (m?.give) { /* a plain cap the opening run asked for */ }
      else if (m) {
        if (win) { held = true; o.waited++; }
        if (seen.has(m.id)) o.errors.push(`twice in a visit: ${m.id}`);
        if (m.once && o.seenEver.has(m.id)) o.errors.push(`a once-ever line came again: ${m.id}`);
        seen.add(m.id); o.seenEver.add(m.id);
        o.writer++; o.byAct[act - 1].writer++; o.types[m.type] = (o.types[m.type] || 0) + 1;
        if (m.type === 'episode') o.byAct[act - 1].episode++;
        if (m.type === 'beat') o.beatsAt.push({ id: m.id, n: mem.n });
        loserRow++;
      } else loserRow = win ? 0 : loserRow + 1;
      if (win && !m && Math.random() < PLAYER.bigWin) capWriter.did('win:big');
      for (const e of capWriter.take()) if (e.type === 'dare') { o.dares++; if (e.won) o.daresWon++; }
      if (!o.openDone && from === 0 && mem.opening < 0) { o.openDone = total; o.openMin = o.t / 60; }
      const k = capWriter.episode?.kind || null;
      if (k && k !== epi) o.episodes[k] = (o.episodes[k] || 0) + 1;
      epi = k;
      if (capWriter.dry && !o.dryAt) { o.dryAt = n; o.dryCaps = seen.size; }
      // the jar fills with losing caps: a round
      if (!win && !foam && ++jar >= 6) {
        jar = 0; o.t += ROUND_SECONDS;
        const hits = Array.from({ length: 6 }, () => Math.random() < PLAYER.hitRate).filter(Boolean).length, kinds = Array.from({ length: hits }, () => pick(things));
        for (const th of kinds) { capWriter.did('hit'); capWriter.did(`hit:${th}`); }
        capWriter.round(hits, 6, { kinds });
      }
      bladder += F.bladderPerBottle;
      if (bladder >= RUN_AT) {
        capWriter.did('leaving');
        capWriter.ran({ held: Math.round(bladder * 100), late: false });
        bladder = 0; o.t += RUN_SECONDS; caffeine *= 0.6 * Math.pow(0.5, RUN_SECONDS / F.caffeineHalfLife);
      }
    }
  }
  // the beats come in the order of the file, and never twice
  if (o.beatsAt.some((x, i) => capWriter.beats.indexOf(x.id) !== i)) o.errors.push(`beats out of order: ${o.beatsAt.map((x) => x.id).join(' ')}`);
  return o;
}

const errors = new Set();
const pct = (x) => `${(x * 100).toFixed(0)}%`;
const many = (n, f) => { const rs = Array.from({ length: n }, f); for (const r of rs) for (const e of r.errors) errors.add(e); return rs; };

console.log(`${capWriter.list.length} lines, ${capWriter.beats.length} story beats. Prizes are ${(winShare * 100).toFixed(1)}% of caps; PLEASE DRINK AGAIN is ${pct(pda)} of the plain losing caps.`);
console.log(`One bottle every ${PACE} s, a ${ROUND_SECONDS} s round every six losing caps, a ${RUN_SECONDS} s bathroom run at ${RUN_AT * 100}%. ${PLAYERS} players.\n`);

// a new player's first visit, cap by cap
{
  const r = play([60]);
  for (const e of r.errors) errors.add(e);
  console.log('A new save, the first 40 losing caps of one player (prizes left out; a name in brackets is a plain cap from the prize table):');
  for (const [i, s] of r.script.filter(Boolean).slice(0, 40).entries()) console.log(`  ${i + 1}. ${s}`);
  const rs = many(PLAYERS, () => play([60]));
  const done = rs.map((x) => x.openDone).filter(Boolean);
  console.log(`\nThe opening run is over (the dare answered) at about bottle ${median(done)}, after about ${(median(rs.map((x) => x.openMin).filter(Boolean))).toFixed(1)} minutes (${pct(done.length / rs.length)} of players inside 60 bottles)\n`);
}
// the whole story, in visits of 40 bottles
{
  const rs = many(PLAYERS, () => play(Array.from({ length: 14 }, () => 40)));
  console.log('The whole story, in visits of 40 bottles:');
  for (const a of [2, 3, 4]) console.log(`  act ${a} (${ACTS[a - 1]}) starts at bottle ${W[`act${a}`]}: after about ${Math.round(median(rs.map((r) => r.actMin[a] || 0)))} minutes of play`);
  for (const a of [1, 2, 3, 4]) {
    const l = mean(rs.map((r) => r.byAct[a - 1].losers)), w = mean(rs.map((r) => r.byAct[a - 1].writer)), e = mean(rs.map((r) => r.byAct[a - 1].episode));
    console.log(`  act ${a}: the writer has ${pct(w / Math.max(1, l))} of the losing caps; ${pct((w - e) / Math.max(1, l - e))} outside episodes (the slider says ${pct(W[`share${a}`])})`);
  }
  const gift = capWriter.beats.findIndex((id) => capWriter.get(id).gift);
  const at = (i) => median(rs.map((r) => r.beatsAt[i]?.n).filter(Boolean));
  const all = rs.filter((r) => r.beatsAt.length === capWriter.beats.length);
  console.log(`  story beats: the first at about bottle ${at(0)}, the gift (beat ${gift + 1}) at about ${at(gift)}, the last at about ${median(all.map((r) => r.beatsAt.at(-1).n))} (${pct(all.length / rs.length)} of players had all ${capWriter.beats.length} by bottle 560)`);
  console.log(`  beats apart: ${mean(rs.flatMap((r) => r.beatsAt.slice(1).map((b, i) => b.n - r.beatsAt[i].n)).filter((d) => d < 60)).toFixed(1)} bottles on average`);
  const dares = mean(rs.map((r) => r.dares));
  console.log(`  dares: ${dares.toFixed(1)} finished in 560 bottles (one every ${((560 - W.act2) / Math.max(0.01, dares)).toFixed(0)} bottles from act 2 on), ${pct(mean(rs.map((r) => r.daresWon)) / Math.max(0.01, dares))} won`);
  console.log(`  prizes that waited one cap for the writer: ${mean(rs.map((r) => r.waited)).toFixed(2)} a player; gifts given: ${mean(rs.map((r) => r.gifts)).toFixed(2)}`);
  const ty = {}; for (const r of rs) for (const k in r.types) ty[k] = (ty[k] || 0) + r.types[k] / rs.length;
  console.log(`  what they wrote, a player: ${Object.entries(ty).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}\n`);
}
// one visit of 30 bottles in each act
for (const a of [2, 3, 4]) {
  const rs = many(PLAYERS * 3, () => play([30], { from: W[`act${a}`] + 5 }));
  const ep = (k) => mean(rs.map((r) => r.episodes[k] || 0));
  const tot = mean(rs.map((r) => EPISODES.reduce((s, k) => s + (r.episodes[k] || 0), 0)));
  console.log(`A visit of 30 bottles in act ${a}: ${tot.toFixed(1)} episodes (${EPISODES.map((k) => `${k} ${ep(k).toFixed(2)}`).join(', ')}); ${mean(rs.map((r) => r.writer)).toFixed(1)} writer caps out of ${mean(rs.map((r) => r.losers)).toFixed(1)} losing caps`);
}
// how long the lines last: one long visit held in one act
console.log('');
for (const a of [1, 2, 3]) {
  const hold = { act2: a >= 2 ? W.act2 : 1e9, act3: a >= 3 ? W.act3 : 1e9, act4: 1e9 };
  const rs = many(PLAYERS, () => play([400], { from: a === 1 ? 0 : W[`act${a}`], tune: hold }));
  const dry = rs.filter((r) => r.dryAt);
  console.log(`One long visit held in act ${a}: the writer first has nothing new at about bottle ${median(dry.map((r) => r.dryAt))} of the visit, after ${median(dry.map((r) => r.dryCaps))} different caps${dry.length < rs.length ? ` (never in ${pct(1 - dry.length / rs.length)} of visits)` : ''}`);
}
{
  // the real thing: act 2 is as long as the sliders say. Does the writer run dry in visits of 40?
  const len = W.act3 - W.act2, rs = many(PLAYERS, () => play([40, 40, Math.max(1, len - 80)], { from: W.act2 }));
  console.log(`Act 2 as it is played (bottles ${W.act2} to ${W.act3}, in visits of 40): the writer ran out of new lines in ${pct(rs.filter((r) => r.dryAt).length / rs.length)} of players`);
}
console.log(errors.size ? `\nRULES BROKEN:\n  ${[...errors].slice(0, 20).join('\n  ')}` : '\nRules kept: no line twice in a visit, no once-ever line twice, beats in order.');
