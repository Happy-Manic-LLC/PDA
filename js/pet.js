// The digital pet keychain's screen: what it shows, drawn in code.
//
// The screen is 12 dots wide and 10 high. Every picture below is ten rows of twelve characters: '#' is a dark dot,
// '.' is the grey screen. To change a face, edit its rows; to change the acting, edit petFrame() at the bottom (which
// picture shows when). js/main.js decides the pet's stage (fed, peckish, hungry, "dying") and when it makes a noise
// (the noises themselves are in js/audio.js: pet()).

const HAPPY = [
  '............',
  '....####....',
  '...######...',
  '..##.##.##..',
  '..########..',
  '..#.####.#..',
  '..##....##..',
  '...######...',
  '...#.##.#...',
  '............',
];
const BLINK = [
  '............',
  '....####....',
  '...######...',
  '..########..',
  '..########..',
  '..#.####.#..',
  '..##....##..',
  '...######...',
  '...#.##.#...',
  '............',
];
// peckish: big eyes on you, a small round mouth
const PECK = [
  '............',
  '....####....',
  '...######...',
  '..##.##.##..',
  '..##.##.##..',
  '..########..',
  '..###..###..',
  '...######...',
  '...#.##.#...',
  '............',
];
// ...and a glance at the cap jar
const PECK_SIDE = [
  '............',
  '....####....',
  '...######...',
  '..###.##.#..',
  '..###.##.#..',
  '..########..',
  '..###..###..',
  '...######...',
  '...#.##.#...',
  '............',
];
// hungry: mouth wide open, and an arrow pointing at it
const HUNGRY = [
  '............',
  '....####....',
  '...######...',
  '..##.##.##..',
  '..########..',
  '..##....##.#',
  '..##....###.',
  '...######..#',
  '...#.##.#...',
  '............',
];
const HUNGRY_2 = [
  '............',
  '....####....',
  '...######...',
  '..##.##.##..',
  '..########..',
  '..##....###.',
  '..##....##..',
  '...######.#.',
  '...#.##.#...',
  '............',
];
// the death scene: it clutches its chest (shock marks), staggers left and right, lies down with X eyes,
// then a tombstone with a ghost floating over it; now and then one eye opens to see if you are watching
const CLUTCH = [
  '...........#',
  '....####...#',
  '...######...',
  '..##.##.##.#',
  '..##.##.##..',
  '..########..',
  '..###..###..',
  '...######...',
  '...#.##.#...',
  '............',
];
const CLUTCH_2 = [
  '#...........',
  '#...####....',
  '...######...',
  '#.##.##.##..',
  '..##.##.##..',
  '..###..###..',
  '..########..',
  '...######...',
  '...#.##.#...',
  '............',
];
const STAGGER_L = [
  '............',
  '..####......',
  '.######.....',
  '##.##.##....',
  '########....',
  '.#.####.#...',
  '.##....##...',
  '..######....',
  '...#.##.#...',
  '............',
];
const STAGGER_R = [
  '............',
  '......####..',
  '.....######.',
  '....##.##.##',
  '....########',
  '...#.####.#.',
  '...##....##.',
  '....######..',
  '...#.##.#...',
  '............',
];
// lying down: the two eyes are three dots square each
const X_EYE = ['.#.', '#.#', '.#.'], OPEN_EYE = ['...', '.#.', '...'], SIDE_EYE = ['...', '..#', '...'];
const lying = (L, R) => [
  '............', '............', '............', '............', '............',
  '..########..',
  `.#${L[0]}##${R[0]}#.`,
  `.#${L[1]}##${R[1]}#.`,
  `.#${L[2]}##${R[2]}#.`,
  '############',
];
const DEAD = lying(X_EYE, X_EYE), PEEK = lying(OPEN_EYE, X_EYE), PEEK_SIDE = lying(SIDE_EYE, X_EYE);
const TOMB = ['....#####...', '...###.###..', '...##...##..', '...###.###..', '..#########.'];
const GHOST = ['....###.....', '...#.#.#....', '...#####....', '...#.#.#....'];
const GHOST_R = GHOST.map((r) => '.' + r.slice(0, -1));
const BLANK = '............';
const GRAVE = [BLANK, ...GHOST, ...TOMB];             // the ghost low
const GRAVE_2 = [...GHOST_R, BLANK, ...TOMB];         // ...and a little higher, drifting right
// fed back to life: sparkles, then embarrassed (eyes down and away, a drop of sweat), then sulking with its back half turned
const SPARKLE = [
  '#..........#',
  '....####....',
  '...######...',
  '..##.##.##..',
  '..########..',
  '..#.####.#..',
  '..##....##..',
  '#..######..#',
  '...#.##.#...',
  '............',
];
const SPARKLE_2 = [
  '.#........#.',
  '###.####.###',
  '.#.######.#.',
  '..##.##.##..',
  '..########..',
  '..#.####.#..',
  '..##....##..',
  '...######...',
  '.#.#.##.#.#.',
  '............',
];
const EMBARRASSED = [
  '...........#',
  '....####...#',
  '...######...',
  '..########..',
  '..#.##.###..',
  '..########..',
  '..###..###..',
  '...######...',
  '...#.##.#...',
  '............',
];
const EMBARRASSED_2 = [
  '............',
  '....####....',
  '...######..#',
  '..########.#',
  '..#.##.###..',
  '..########..',
  '..###..###..',
  '...######...',
  '...#.##.#...',
  '............',
];
const SULK = [
  '............',
  '....####....',
  '...######...',
  '..#.######..',
  '..########..',
  '..########..',
  '..#..#####..',
  '...######...',
  '...#.##.#...',
  '............',
];
const SULK_2 = [
  '.........#.#',
  '....####....',
  '...######...',
  '..#.######..',
  '..########..',
  '..########..',
  '..#..#####..',
  '...######...',
  '...#.##.#...',
  '............',
];
const down = (rows) => [rows[rows.length - 1], ...rows.slice(0, -1)];      // the same picture one dot lower (a little bob)

export const PET_FRAMES = {
  happy: HAPPY, 'happy-bob': down(HAPPY), blink: BLINK, peckish: PECK, 'peckish-side': PECK_SIDE, hungry: HUNGRY, 'hungry-2': HUNGRY_2,
  clutch: CLUTCH, 'clutch-2': CLUTCH_2, 'stagger-l': STAGGER_L, 'stagger-r': STAGGER_R, dead: DEAD, peek: PEEK, 'peek-side': PEEK_SIDE,
  grave: GRAVE, 'grave-2': GRAVE_2, sparkle: SPARKLE, 'sparkle-2': SPARKLE_2, embarrassed: EMBARRASSED, 'embarrassed-2': EMBARRASSED_2, sulk: SULK, 'sulk-2': SULK_2,
};

// how long the two acts run (seconds): the fall before the grave, and the come-back before the sulk
export const PET_ACT = { fall: 4, loop: 9, revive: 3.4 };

// Which picture is up. stage: 1 fed, 2 peckish, 3 hungry, 4 "dying". sulk: it was revived and is sulking.
// act: '' | 'dying' | 'revive', t: seconds since that act began. now: the game's clock (for the idle blinks and bobs).
export function petFrame({ stage = 1, sulk = false, act = '', t = 0, now = 0 } = {}) {
  let key = 'happy';
  const every = (period, on) => now % period < on;
  if (act === 'revive' && t < PET_ACT.revive) key = t < 1.2 ? (Math.floor(t / 0.15) % 2 ? 'sparkle-2' : 'sparkle') : Math.floor(t / 0.45) % 2 ? 'embarrassed-2' : 'embarrassed';
  else if (stage >= 4) {
    if (t < 1) key = Math.floor(t / 0.2) % 2 ? 'clutch-2' : 'clutch';
    else if (t < 2.4) key = Math.floor((t - 1) / 0.35) % 2 ? 'stagger-r' : 'stagger-l';
    else if (t < PET_ACT.fall) key = 'dead';
    else {
      // the grave, then back to the body for a look at you, then the grave again
      const u = (t - PET_ACT.fall) % PET_ACT.loop;
      key = u < 5 ? (Math.floor(u / 0.6) % 2 ? 'grave-2' : 'grave') : u < 5.7 ? 'dead' : u < 6.2 ? 'peek' : u < 6.7 ? 'peek-side' : u < 7.1 ? 'peek' : 'dead';
    }
  } else if (sulk) key = every(2.4, 1.2) ? 'sulk' : 'sulk-2';
  else if (stage === 3) key = every(1, 0.5) ? 'hungry' : 'hungry-2';
  else if (stage === 2) key = every(2.4, 1.6) ? 'peckish' : 'peckish-side';
  else key = every(3.2, 0.15) ? 'blink' : every(1.6, 0.8) ? 'happy' : 'happy-bob';
  return { key, rows: PET_FRAMES[key] };
}

// ---------- on the keychain's little screen (the drawing in js/prizeart.js) ----------
// The screen's dots as SVG rects: where its top-left dot is in the drawing, and how big a dot is.
const X0 = 33.8, Y0 = 43.1, DOT = 2.7;
export const petDots = (rows) => rows.map((row, j) => [...row].map((c, i) => (c === '#' ? `<rect x="${(X0 + i * DOT).toFixed(1)}" y="${(Y0 + j * DOT).toFixed(1)}" width="${DOT}" height="${DOT}"/>` : '')).join('')).join('');
// put this picture on every pet screen on the page (the one on the desk, the one in the backpack)
export function showPet(frame, root = document) {
  for (const el of root.querySelectorAll('g.petScreen')) {
    if (el.getAttribute('data-f') === frame.key) continue;
    el.innerHTML = petDots(frame.rows);
    el.setAttribute('data-f', frame.key);
  }
}
