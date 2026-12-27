// Go-kart: cuts the crash, splash, animal and impact sounds out of the project's sfx folder.   node tools/kart-sfx.mjs
//
// Each line below is one sound in the game: the file it comes from, and where in it to start and stop (seconds). The quiet
// before a hit is trimmed off, so it lands the moment you do; the end is faded; rumble under 35 Hz is taken out; and all of
// them are brought to about the same loudness. They are written to assets/audio/kart/sfx, and js/kart/sound.js (REAL)
// says when each is played. Change a line, run it again, refresh the page. It needs Chrome or Edge, to open the mp3 files.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { launch, serve } from './ui-review.mjs';

const GAME = fileURLToPath(new URL('..', import.meta.url)), SFX = path.join(GAME, '..', 'sfx'), OUT = path.join(GAME, 'assets', 'audio', 'kart', 'sfx');
const CUTS = {
  // hitting something solid, by how hard
  crash_low_01: ['crash/freesound_community-clank-car-crash-collision-6206.mp3', 0, 0.58],
  crash_low_02: ['impacts/universfield-hammer-steel-impact-454390.mp3', 0, 0.6],
  crash_mid_01: ['crash/dragon-studio-car-crash-sound-376882.mp3', 0, 0.8],
  crash_mid_02: ['crash/u_mgq59j5ayf-sound-effect-car-crash-394903.mp3', 0, 1.35],
  crash_big_01: ['crash/dragon-studio-car-crash-sound-effect-376874.mp3', 0, 1.6],
  // tin and iron
  metal_01: ['impacts/floraphonic-metal-hit-22-193289.mp3', 0, 0.9],
  metal_02: ['impacts/floraphonic-metal-hit-94-200422.mp3', 0, 0.6],
  metal_03: ['impacts/floraphonic-metal-hit-95-200424.mp3', 0, 0.6],
  link_01: ['impacts/floraphonic-metal-whoosh-hit-4-201906.mp3', 0.15, 0.7],
  gate_01: ['impacts/soumages-iron-smash-with-debris-351841.mp3', 1.4, 4.0],
  blow_01: ['impacts/lordsonny_two-debris-break-253779.mp3', 0.4, 2.6],
  bottles_01: ['impacts/universfield-glass-bottle-smash-277554.mp3', 0, 1.0],
  bottles_02: ['impacts/universfield-glass-bottle-smash-02-291048.mp3', 0, 1.3],
  // wood
  wood_big_01: ['impacts/floraphonic-wood-smash-3-170418.mp3', 0, 1.65],
  wood_01: ['impacts/freesound_community-crate-break-1-93926.mp3', 0, 0.75],
  wood_02: ['impacts/freesound_community-table-smash-47690.mp3', 0, 0.6],
  snap_01: ['impacts/saboteurcomics-bone-snap-408148.mp3', 0.36, 0.62],
  snap_02: ['impacts/yodguard-creature-claw-snap-2-482531.mp3', 0.5, 0.9],
  snap_03: ['impacts/yodguard-creature-claw-snap-2-482531.mp3', 1.38, 1.75],
  // water and mud
  splash_01: ['splash/dragon-studio-water-splash-effect-443133.mp3', 0.06, 1.0],
  splash_02: ['splash/universfield-water-splash-229315.mp3', 0, 1.1],
  splash_03: ['splash/universfield-water-splash-199583.mp3', 0.42, 1.6],
  splash_big_01: ['splash/dragon-studio-big-rock-splash-467479.mp3', 0.15, 1.5],
  splash_big_02: ['splash/dragon-studio-big-rock-splash-5-467472.mp3', 0, 1.6],
  mud_01: ['splash/yodguard-running-on-mud-3-482570.mp3', 0.42, 0.74],
  mud_02: ['splash/yodguard-running-on-mud-3-482570.mp3', 0.74, 1.02],
  mud_03: ['splash/yodguard-running-on-mud-3-482570.mp3', 1.61, 1.86],
  mud_04: ['splash/yodguard-running-on-mud-3-482570.mp3', 2.39, 2.68],
  // the animals. (The bear's file has louder roars at 5 and 18 seconds, but they are badly distorted; these are the clean ones)
  bear_roar_01: ['animals/hari0127sound-bear-sound-mks0127-378538.mp3', 0.46, 3.45],
  bear_roar_02: ['animals/hari0127sound-bear-sound-mks0127-378538.mp3', 26.05, 28.35],
  bear_swipe_01: ['animals/hari0127sound-bear-sound-mks0127-378538.mp3', 20.72, 22.0],
  bear_growl_01: ['animals/universfield-bear-growl-191995.mp3', 0.05, 1.05],
  bear_groan_01: ['animals/hari0127sound-bear-sound-mks0127-378538.mp3', 13.0, 14.6],
  deer_grunt_01: ['animals/dragon-studio-deer-grunt-472371.mp3', 0.2, 1.05],
  deer_snort_01: ['animals/dragon-studio-deer-snort-472365.mp3', 0.32, 0.95],
  squirrel_01: ['animals/freesound_community-squirrel-89831.mp3', 0.45, 1.24],
  squirrel_02: ['animals/freesound_community-squirrel-89831.mp3', 1.26, 1.62],
  squeak_01: ['animals/freesound_community-squirrel-89831.mp3', 0.14, 0.34],
};
const SOFT = /^(bear|deer|squirrel|squeak)/;                                                    // these swell up; everything else is a hit, trimmed to its first instant

const missing = Object.values(CUTS).filter(([f]) => !fs.existsSync(path.join(SFX, f))).map(([f]) => f); if (missing.length) { console.log('Not in the sfx folder:\n  ' + [...new Set(missing)].join('\n  ')); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
const srv = await serve(), page = await launch(); let total = 0;
try {
  await page.goto(srv.url + 'config/kart-run.json');
  const files = [...new Set(Object.values(CUTS).map(([f]) => f))]; await page.run('window.SRC = {}; 1');
  for (const f of files) await page.run(`(async () => { const s = atob('${fs.readFileSync(path.join(SFX, f)).toString('base64')}'), b = Uint8Array.from(s, (c) => c.charCodeAt(0)); SRC[${JSON.stringify(f)}] = await new OfflineAudioContext(1, 32000, 32000).decodeAudioData(b.buffer); })()`, 60000);
  for (const [name, [file, from, to]] of Object.entries(CUTS)) {
    const r = JSON.parse(await page.run(`(async () => { const b = SRC[${JSON.stringify(file)}], sr = 32000, soft = ${SOFT.test(name)}, chs = [...Array(b.numberOfChannels).keys()].map((c) => b.getChannelData(c));
      let a = Math.round(${from} * sr), e = Math.min(b.length, Math.round(${to} * sr)); const mono = (i) => chs.reduce((s, c) => s + c[i], 0) / chs.length;
      if (!soft) { let m = 0; for (let i = a; i < e; i++) m = Math.max(m, Math.abs(mono(i))); let i = a; while (i < e && Math.abs(mono(i)) < m * 0.08) i++; a = Math.max(a, i - Math.round(0.004 * sr)); }
      const n = e - a, oc = new OfflineAudioContext(1, n, sr), buf = oc.createBuffer(1, n, sr), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = mono(a + i);
      const s = oc.createBufferSource(), f = oc.createBiquadFilter(); s.buffer = buf; f.type = 'highpass'; f.frequency.value = 35; s.connect(f).connect(oc.destination); s.start(); const x = (await oc.startRendering()).getChannelData(0);
      const fi = Math.round((soft ? 0.03 : 0.002) * sr), fo = Math.round(Math.min(0.3, n / sr * 0.35) * sr); for (let i = 0; i < fi; i++) x[i] *= i / fi; for (let i = 0; i < fo; i++) x[n - 1 - i] *= (i / fo) ** 1.5;
      let pk = 0, loud = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); const w = Math.round(0.05 * sr); for (let i = 0; i + w <= n; i += w >> 1) { let q = 0; for (let j = 0; j < w; j++) q += x[i + j] ** 2; loud = Math.max(loud, Math.sqrt(q / w)); }
      const g = Math.min(0.3 / loud, 0.95 / pk), o = new Int16Array(n); for (let i = 0; i < n; i++) o[i] = Math.round(x[i] * g * 32767); let t = ''; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192));
      return JSON.stringify({ n, trimmed: a / sr, peak: pk * g, loud: loud * g, data: btoa(t) }); })()`, 60000));
    const data = Buffer.from(r.data, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(32000, 24); h.writeUInt32LE(64000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
    fs.writeFileSync(path.join(OUT, name + '.wav'), Buffer.concat([h, data])); total += data.length + 44; console.log(name.padEnd(15), (r.n / 32000).toFixed(2) + ' s', 'from', r.trimmed.toFixed(2), 'peak', r.peak.toFixed(2), 'loudness', r.loud.toFixed(2));
  }
  console.log(Object.keys(CUTS).length + ' sounds, ' + Math.round(total / 1024) + ' KB, in assets/audio/kart/sfx');
} finally { await page.close(); srv.stop(); }
