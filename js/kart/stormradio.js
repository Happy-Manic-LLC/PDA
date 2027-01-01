// Go-kart test: the storm radio. One alert tone and one line when the warning starts; then it goes back to its music, which is faint and
// crackles. After that the announcer only speaks when something has happened: it has touched down, it has got stronger, it is coming your
// way, it has lifted, there is another one. One short line each, never two within GAP seconds, and never while the tornado is within HUSH metres of you.
// Something it could not say in time it does not say later: old news is nagging. RADIO in the menu switches all of it off.
import { prefs } from './prefs.js';
import { game } from './store.js';

const GAP = 30, HUSH = 100, $ = (id) => document.getElementById(id), any = (l) => (l?.length ? l[(Math.random() * l.length) | 0] : null);
// how long each kind of news stays news (seconds), and which goes first when there are two
const STALE = { warning: 6, another: 40, down: 20, up: 12, coming: 9, lifts: 25, missed: 25, hint: 20 }, FIRST = { hint: 0.5, warning: 5, another: 4.5, lifts: 4, down: 3, missed: 2.5, coming: 2, up: 1 };

export function buildStormRadio({ d, S, storm, words = {}, voice }) {
  const box = $('cb'), s = { since: 1e9, left: 0, next: null, warned: false, cool: 0, look: 0, sure: 0, said: [], t: 0 };
  function show(l) { box.querySelector('p').textContent = l; box.className = 'on'; } const hide = () => { if (box.className) box.className = ''; s.left = 0; };
  // something has happened
  function news(key, fill = {}) { if (!prefs.radio) return; if (s.next && FIRST[s.next.key] > FIRST[key] && s.next.t < STALE[s.next.key]) return; s.next = { key, fill, t: 0 }; }
  const near = () => (S.stage === 'down' || S.stage === 'rope') && S.near < HUSH;
  function speak({ key, fill }) { let l = fill.line || any(words.radio?.[key]?.filter((q) => !game.truck || !/BOTTLE CAP/.test(q))); if (!l) return; for (const k in fill) l = l.replace(`{${k}}`, fill[k]); if (key === 'warning') { voice.tone(); s.wait = 1.9; } else s.wait = 0; s.line = l; s.left = s.wait + 2.6 + l.length * 0.05; s.since = 0; s.said.push([Math.round(s.t), key, S.stage === 'down' ? Math.round(S.near) : null, l]); if (s.said.length > 40) s.said.shift(); }
  // is it coming over here? Where it means to be over the next half a minute, against where you are
  function coming(dt) {
    s.cool -= dt; s.look -= dt; if (S.stage !== 'down' || s.look > 0) return; s.look = 1; if (S.near < HUSH + 20 || S.near > 520) { s.sure = 0; return; }
    const l = storm.forecast(), n = Math.min(l.length, 16); let hit = false; for (let i = 1; i < n; i++) if (Math.hypot(l[i][0] - d.x, l[i][1] - d.z) < S.R + 45) { hit = true; break; } s.sure = hit ? s.sure + 1 : 0; if (s.sure >= 3 && s.cool <= 0) { s.cool = 75; s.sure = 0; news('coming'); }
  }
  function update(dt) {
    s.t += dt; s.since += dt; coming(dt); if (!prefs.radio) { if (s.left > 0) hide(); s.next = null; voice.music(0); return; }
    if (s.next) { s.next.t += dt; if (s.next.t > STALE[s.next.key]) s.next = null; else if (s.left <= 0 && s.since >= GAP && !near()) { const q = s.next; s.next = null; speak(q); } }
    if (s.left > 0) { if (s.wait > 0 && (s.wait -= dt) <= 0 || !s.wait && s.line) { show(s.line); s.line = null; } s.left -= dt; if (s.left <= 0 || near()) { hide(); s.line = null; } }
    // the music: from the first line on, down while somebody is talking, gone with the storm
    voice.music(s.warned && s.left <= 0 && S.stage !== 'calm' ? (S.stage === 'clear' ? Math.max(0, 1 - S.t / 14) : 1) : s.left > 0 && s.warned ? 0.0001 : 0);
  }
  // (the weather, before there is any storm: somebody reads it out. They are not always right)
  return { s, news, update, tell(line) { s.since = Math.max(s.since, GAP - 2); news('hint', { line }); }, idle(dt) { if (s.next || s.left > 0) update(dt); }, get talking() { return s.left > 0; }, warn() { s.warned = true; s.since = 1e9; news('warning'); }, begin() { Object.assign(s, { warned: false, next: null, cool: 20, sure: 0, since: 1e9 }); }, stop() { hide(); Object.assign(s, { warned: false, next: null, line: null }); voice.music(0); } };
}
