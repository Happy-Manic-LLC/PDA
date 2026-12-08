// Bring recorded bottle-rocket sounds into the game.
//
//   node tools/import-rockets.mjs
//
// Until there are recordings, the game makes the rocket's sounds in code (a hissing fuse, a whistle, a boom, a
// crackle). Drop recordings into the project's audio/impacts folder (one level above the game folder) and run
// this: it copies them into assets/audio/impacts and writes assets/audio/impacts/rockets.json, the list the game
// reads. A sound with a recording plays the recording; one without is still made in code.
//
// Which sound a file is for comes from a word in its name (several files for one sound: one is picked at random):
//   boom, bang, explosion   the blast                      e.g. rocket_boom_01.wav
//   whistle, launch         the flight (BLAST-OFF, ROCKET FUEL)
//   scream, screech         the flight of SKY SCREAMER
//   crackle                 the purple crackle after SKY SCREAMER
//   fuse, sizzle            the lit fuse (it is looped)
// Run it again whenever a file is added, renamed or removed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(GAME, '..', 'audio', 'impacts');
const OUT = path.join(GAME, 'assets', 'audio', 'impacts');
const LIST = path.join(OUT, 'rockets.json');
const AUDIO = ['.mp3', '.ogg', '.wav', '.m4a'];
const ROLES = [
  ['rocket_scream', /scream|screech/i],
  ['rocket_crackle', /crackle/i],
  ['rocket_fuse', /fuse|sizzle/i],
  ['rocket_boom', /boom|bang|explo/i],
  ['rocket_whistle', /whistle|launch/i],
];

let before = [];
try { before = Object.values(JSON.parse(fs.readFileSync(LIST, 'utf8')).roles || {}).flat(); } catch { /* first run */ }

const roles = {};
const files = fs.existsSync(SRC) ? fs.readdirSync(SRC).filter((f) => AUDIO.includes(path.extname(f).toLowerCase())).sort() : [];
fs.mkdirSync(OUT, { recursive: true });
const kept = new Set();
for (const f of files) {
  const role = ROLES.find(([, re]) => re.test(f))?.[0];
  if (!role) continue;
  fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));
  (roles[role] ||= []).push(f); kept.add(f);
  console.log(`${role.padEnd(15)} ${f}`);
}
// a recording that is gone from the source folder goes from the game too
for (const f of before) if (!kept.has(f) && fs.existsSync(path.join(OUT, f))) { fs.rmSync(path.join(OUT, f)); console.log(`removed         ${f}`); }
fs.writeFileSync(LIST, JSON.stringify({ _help: 'Recorded bottle-rocket sounds, by what they are for. Written by tools/import-rockets.mjs: do not edit by hand.', roles }, null, 2) + '\n');
const n = Object.values(roles).flat().length;
console.log(n ? `\n${n} recording${n === 1 ? '' : 's'} listed in assets/audio/impacts/rockets.json. Reload the game.`
  : `\nNo rocket recordings in ${SRC} (looked for boom, whistle, scream, crackle or fuse in the file names).\nThe game makes those sounds in code. Wrote an empty list.`);
