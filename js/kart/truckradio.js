// Go-kart test: the radio in the trucks of I MUST MONSTER TRUCK! It is the main game's own radio (../radio.js: its stations, its sponsors, its playlist
// rules), and about one thing in five on it is the song this game is named after, never twice running. Off until somebody turns it on (MENU).
// (The kart's boombox is another story: boombox.js.)
import { Radio } from '../radio.js';
import { loadTuning } from '../tuning.js';
import { songName } from './boombox.js';

const OURS = '../immt/i-must-monster-truck.mp3', ODDS = 0.25;          // (a quarter of the times it may: that makes one in five)
export function buildTruckRadio({ sound, phone, on, level, busy, onSong }) {
  let radio = null, bus = null, ac = null, v0 = -1, playing = null, ours = false, duck = 1;
  async function start() {
    if (radio || !sound.context) return; ac = sound.context; bus = ac.createGain(); bus.gain.value = 0; bus.connect(sound.tap); radio = new Radio({ ctx: ac, bus, master: bus, noise: sound.noise }, { lite: phone, phone }); radio._savePlayer = function () { this._mix(true); this._elMix(); }; radio.boomboxX = 0.5; radio.player.vol = 0.6;
    const pick = radio._pick.bind(radio); radio._pick = () => { const p = pick(); if (!p || (p.kind !== 'song' && p.kind !== 'loop')) return p; if (!ours && radio.mains > 1 && Math.random() < ODDS) { ours = true; radio.lastMainSong = true; return { key: OURS, kind: 'song' }; } ours = false; return p; };
    await loadTuning().catch(() => {}); await radio.init(); radio.start();
  }
  const api = {
    OURS, get radio() { return radio; }, get song() { return playing && playing === radio?.cur ? playing.key : null; }, get heard() { return v0 > 0.01; }, get ours() { return !!radio?.cur && radio.cur.key === OURS; },
    skip() { radio?.skip(); }, play(key = OURS) { if (radio?.started) radio._cue({ key, kind: 'song' }, { now: true }); },
    // gas = how hard you are on it; in = you are in the cab
    update(real, { gas = 0, inside = false } = {}) {
      const want = on(); if (!radio) { if (want && sound.context) start(); return; } if (!radio.started || ac.state !== 'running') return; const quiet = !want || busy() || sound.muted, l = quiet ? 0 : level(); duck += ((gas > 0.85 ? 0.8 : 1) - duck) * Math.min(1, real * 2.5); radio.player.mute = l < 0.002;
      const v = l * duck * (inside ? 1.5 : 1.05); if (Math.abs(v - v0) > 0.004) { v0 = v; bus.gain.setTargetAtTime(v, ac.currentTime, quiet ? 0.05 : 0.15); } if (!want) { radio._mix(); radio._elMix(); if (radio.cur?.el && !radio.cur.el.paused) radio.cur.el.pause(); return; } if (radio.cur?.el && radio.cur.el.paused && radio.cur.heard) radio.cur.el.play().catch(() => {});
      radio.update(); const c = radio.cur; if (c && c !== playing && ac.currentTime >= c.startAt && !quiet) { playing = c; onSong?.(...(c.key === OURS ? ['I MUST MONSTER TRUCK!', 'THE WHOLE SONG'] : songName(c.key))); }
    },
  };
  return api;
}
