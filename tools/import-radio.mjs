// Bring the radio and room-tone audio into the game.
//
//   node tools/import-radio.mjs
//
// Copies the project's audio/radio folders (music, songs, jingles, idents) and audio/ambience (one level above
// the game folder) into assets/audio/radio and assets/audio/ambience, and writes the list of what is there to
// assets/audio/radio/radio.json. The game reads that list: a web page cannot look inside a folder by itself.
// Run it again whenever a file is added, renamed or removed. An empty or missing folder is fine: it is listed empty.
// A file that is gone from the source folder is removed from the game's copy too.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(GAME, '..', 'audio');
const OUT = path.join(GAME, 'assets', 'audio');
const AUDIO = ['.mp3', '.ogg', '.wav', '.m4a'];
// [folder in the list, where it comes from, where it goes]
const FOLDERS = [
  ['music', 'radio/music', 'radio/music'],
  ['songs', 'radio/songs', 'radio/songs'],
  ['jingles', 'radio/jingles', 'radio/jingles'],
  ['idents', 'radio/idents', 'radio/idents'],
  ['ambience', 'ambience', 'ambience'],
];

const list = {};
let bytes = 0, copied = 0, removed = 0;
for (const [key, from, to] of FOLDERS) {
  const src = path.join(SRC, from), out = path.join(OUT, to);
  const have = fs.existsSync(src);
  const names = have ? fs.readdirSync(src).filter((n) => AUDIO.includes(path.extname(n).toLowerCase())).sort() : [];
  if (have) {
    fs.mkdirSync(out, { recursive: true });
    for (const n of names) {
      const a = path.join(src, n), b = path.join(out, n), sa = fs.statSync(a);
      bytes += sa.size;
      if (fs.existsSync(b) && fs.statSync(b).size === sa.size && fs.statSync(b).mtimeMs >= sa.mtimeMs) continue;
      fs.copyFileSync(a, b); copied++;
    }
    for (const n of fs.readdirSync(out)) {
      if (AUDIO.includes(path.extname(n).toLowerCase()) && !names.includes(n)) { fs.unlinkSync(path.join(out, n)); removed++; }
    }
    list[key] = names;
  } else {
    // no source folder: keep whatever the game already has (so the list can be rebuilt from the game's own copy)
    list[key] = fs.existsSync(out) ? fs.readdirSync(out).filter((n) => AUDIO.includes(path.extname(n).toLowerCase())).sort() : [];
    for (const n of list[key]) bytes += fs.statSync(path.join(out, n)).size;
  }
  console.log(`${key.padEnd(9)} ${String(list[key].length).padStart(2)} file${list[key].length === 1 ? ' ' : 's'}${have ? '' : '   (no source folder)'}`);
}
fs.mkdirSync(path.join(OUT, 'radio'), { recursive: true });
const help = 'Written by tools/import-radio.mjs: the audio files in each folder. Do not edit by hand; run the tool again.';
fs.writeFileSync(path.join(OUT, 'radio', 'radio.json'), JSON.stringify({ _help: help, ...list }, null, 2) + '\n');
console.log(`\n${copied} copied, ${removed} removed. ${(bytes / 1048576).toFixed(1)} MB in all. List written to assets/audio/radio/radio.json`);
