// Set the code your testers type to get into the game (the lock is js/gate.js; the codes live in config/access.json).
//
//   node tools/access-code.mjs "FIZZY-LIME-42"             the one code everybody uses (replaces any codes already there)
//   node tools/access-code.mjs --add "FRIDAY-GROUP" friday   one more code beside the others, with a name for it
//   node tools/access-code.mjs --remove friday            take that code away: browsers that used it are locked out again
//   node tools/access-code.mjs --check "FIZZY-LIME-42"     does this code open the lock?
//   node tools/access-code.mjs --list                     the names of the codes in the file (never the codes)
//   node tools/access-code.mjs --off   /   --on           switch the lock off (anyone gets in) or back on
//
// Codes ignore capitals, spaces and dashes. The file stores a salted hash of each code, not the code, so keep a note
// of the codes you hand out. The names ARE readable by anyone, so do not put a person's name in one.
// Changes reach your testers when you push them, like any other change to the game.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { digest, normalize, sha256, DEFAULT_ROUNDS } from '../js/gate.js';

const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'config', 'access.json');
const HELP = [
  'The tester lock (js/gate.js). Change this file with:  node tools/access-code.mjs "YOUR-CODE"   (see that file for more)',
  'on: false lets everybody in. lockLocal: true asks for the code on your own machine too (or add ?lock to the address to see it once).',
  'remember: false asks for the code on every visit.',
  'codes: each one is a salted hash, not the code itself. label is only a name for you, and anyone can read it.',
  'This keeps out people who stumble on the address. It is not security: the game is a static site anyone can read.',
];
const read = () => {
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* first time */ }
  return { on: cfg.on !== false, lockLocal: !!cfg.lockLocal, remember: cfg.remember !== false, codes: Array.isArray(cfg.codes) ? cfg.codes : [] };
};
const write = (cfg) => fs.writeFileSync(file, JSON.stringify({ _help: HELP, ...cfg }, null, 2) + '\n');
const make = (code, label) => {
  const salt = crypto.randomBytes(8).toString('hex');
  return { label, salt, rounds: DEFAULT_ROUNDS, hash: digest(code, salt, DEFAULT_ROUNDS) };
};
const fail = (m) => { console.error(m); process.exit(1); };
const good = (code) => {
  const n = normalize(code);
  if (n.length < 6) fail('Pick a code with at least 6 letters or digits (capitals, spaces and dashes do not count).');
  return n;
};

// the lock's own SHA-256 has to agree with Node's, or every code would be wrong
if (sha256('abc') !== crypto.createHash('sha256').update('abc').digest('hex')) fail('js/gate.js: its SHA-256 is broken. Nothing was changed.');

const [a, b, c] = process.argv.slice(2);
const cfg = read();
if (!a || a === '--help' || a === '-h') {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.slice(3)).join('\n'));
} else if (a === '--list') {
  console.log(`The lock is ${cfg.on ? 'ON' : 'OFF'}. ${cfg.codes.length} code${cfg.codes.length === 1 ? '' : 's'}: ${cfg.codes.map((x) => x.label).join(', ') || '(none, so nobody is asked)'}`);
} else if (a === '--off' || a === '--on') {
  cfg.on = a === '--on'; write(cfg);
  console.log(cfg.on ? 'The lock is ON.' : 'The lock is OFF: anyone with the address gets in.');
} else if (a === '--check') {
  const hit = cfg.codes.find((x) => digest(b, x.salt, x.rounds || DEFAULT_ROUNDS) === x.hash);
  console.log(hit ? `Yes: that is the code named "${hit.label}".` : 'No: that code does not open the lock.');
} else if (a === '--remove') {
  const n = cfg.codes.length;
  cfg.codes = cfg.codes.filter((x) => x.label !== b);
  if (cfg.codes.length === n) fail(`There is no code named "${b}". Try --list.`);
  write(cfg);
  console.log(`Removed "${b}". ${cfg.codes.length} left.${cfg.codes.length ? '' : ' With none left, nobody is asked for a code.'}`);
} else if (a === '--add') {
  const n = good(b);
  const label = (c || `code-${cfg.codes.length + 1}`).toLowerCase().replace(/[^a-z0-9-]/g, '-');
  if (cfg.codes.some((x) => x.label === label)) fail(`There is already a code named "${label}". Remove it first, or pick another name.`);
  cfg.codes.push(make(n, label)); cfg.on = true; write(cfg);
  console.log(`Added "${label}". Testers type: ${n}   (capitals, spaces and dashes do not matter)`);
} else if (a.startsWith('--')) {
  fail(`Unknown option ${a}. Run it with --help.`);
} else {
  const n = good(a);
  cfg.codes = [make(n, 'testers')]; cfg.on = true; write(cfg);
  console.log(`The lock is ON with one code. Testers type: ${n}   (capitals, spaces and dashes do not matter)`);
  console.log('Push the change for it to reach the live site. Keep a note of the code: the file only holds its hash.');
}
