// Go-kart test: which of the two games this is, and where each of them keeps its things.
// One world, one set of files, two games: 'soda' is PLEASE DRINK AGAIN, 'truck' is I MUST MONSTER TRUCK! Everything that
// asks which one it is asks `game.truck`. Each has a save of its own: the same names, under pda.kart for the one and
// pda.truck for the other, so nothing you do in one shows up in the other. A file that keeps something reads it through
// read / write / drop below and says how to read it again with onSwitch, because you can change games without a reload.
//
// To give each game its own address later: <html data-game="truck"> on its page, or ?game=truck behind this one.
const LAST = 'pda.game', SPLIT = 'pda.split', HOME = 'pda.kart', AWAY = 'pda.truck';
const KEYS = ['', '.prefs', '.gigs', '.lap', '.found', '.photolist', '.scrapbook', '.bottleneck', '.town', '.pad'];
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => localStorage.setItem(k, v), json = (k) => { try { return JSON.parse(get(k) || 'null'); } catch { return null; } };
const page = typeof document === 'undefined' ? null : document.documentElement.dataset.game || new URLSearchParams(location.search).get('game');

export const game = {
  id: 'soda', chosen: false,                                    // chosen = you have picked one since the page opened
  only: page === 'truck' || page === 'soda' ? page : null,      // this address is one of them and nothing else
  get truck() { return this.id === 'truck'; },
  get last() { return get(LAST) === 'truck' ? 'truck' : 'soda'; },
  get everPlayed() { return get(LAST) !== null; },
};
const mine = (k) => (game.truck && k.startsWith(HOME) ? AWAY + k.slice(HOME.length) : k), again = [];
export const read = (k) => get(mine(k)), write = (k, v) => put(mine(k), v), drop = (k) => { try { localStorage.removeItem(mine(k)); } catch { /* private mode */ } };          // (write throws when it is full, or in private mode: who calls it knows what to do about that)
export const onSwitch = (fn) => { again.push(fn); return fn; };

// (whichever you are in: has the trucks' door been driven through yet?)
export const truckOpened = () => !!json(AWAY)?.opened;
// (and how many times has it been mended since? garagedoor.js)
export const truckDoor = () => json(AWAY)?.door || null;

// into one of them. Everything that keeps something reads its own again
export function play(id, chosen = true) {
  const v = id === 'truck' ? 'truck' : 'soda', other = v !== game.id; game.id = v; if (chosen) { game.chosen = true; try { put(LAST, v); } catch { /* private mode */ } } document.documentElement.dataset.playing = v; if (other) for (const fn of again) fn(v); return other;
}
// the panel's RESET THIS GAME'S SAVE: this one's, and not a word of the other's
export function wipe() { for (const k of KEYS) drop(HOME + k); for (const fn of again) fn(game.id); }

// Once, the first time this browser sees two games: the trucks were in PLEASE DRINK AGAIN until now, so what they earned comes along.
// The cash moves. What you bought, your stars, your records and your settings are in both from here on. The old book is kept as it was
(function split() {
  if (get(SPLIT)) return; try {
    const book = json(`${HOME}.gigs`), run = json(HOME); if (book && !get(`${AWAY}.gigs`)) { put(`${HOME}.gigs.before`, JSON.stringify(book)); put(`${AWAY}.gigs`, JSON.stringify(book)); put(`${HOME}.gigs`, JSON.stringify({ ...book, cash: 0 })); }
    for (const k of ['.prefs', '.lap', '.found']) { const v = get(HOME + k); if (v !== null && get(AWAY + k) === null) put(AWAY + k, v); }
    const laps = json(`${HOME}.bottleneck`); if (laps?.truck && !get(`${AWAY}.bottleneck`)) put(`${AWAY}.bottleneck`, JSON.stringify({ truck: laps.truck }));
    if (run && !get(AWAY)) put(AWAY, JSON.stringify({ gold: [], best: 0, runs: 0, home: 0, said: run.said?.reverse ? { reverse: true } : {}, hill: run.hill || 0 }));
    put(SPLIT, '1');
  } catch { /* private mode, or full: the next visit tries again, and nothing has been taken away before its copy was safe */ }
}());
document.documentElement.dataset.playing = game.id;
if (game.only) play(game.only, false);
