// Go-kart test: the speakers at the BOTTLE BOWL, as you hear them from where the truck is (the sound itself is the 'stadium' room in music.js).
// Inside, it is the same everywhere on the floor: it goes by where the truck is, never by where the camera looks. In the tunnel it opens up. Outside there is only
// the bass of it coming over the wall, more of it the nearer you are. When there is no show the band plays on by itself, for whoever drives by.
// What happens in there, happens to the music too: the engine roaring takes a little out of its middle, LOUD and WILD put more under it, after a round it steps
// back for the crowd. Only the announcer, a big crash and thunder push it down, and only a little.
import { S, DOOR } from './arena.js';
import { AT } from './bowl.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const FAR = 230, THUMP = 0.72;          // (metres from its walls at which the first of it can be heard, and how much of the bass there is right outside)
const BASS = [0, 0, 2.5, 4];                      // (by what the crowd meter says: bored, warm, LOUD, WILD. In dB)
const BACK = 0.42;                                // (the music after a round, against the music during one)

export function buildStadiumSound({ music, sound, d, show, free, radio }) {
  const H = music.hall, s = { inside: 0, far: 1e9, own: null, back: 1, tried: 0 };
  sound.thundered = (kind) => { if (kind !== 'far') music.nudge(kind === 'close' ? -3 : -2, 0.7); };
  function update(real) {
    const X = d.x - AT.x, Z = d.z - AT.z, q = show.s, on = show.on, wide = S.b + S.deep; s.far = Math.hypot(Math.max(DOOR.x0 - X, 0, X - S.x - S.a - S.deep), Math.max(Math.abs(Z - S.z) - wide, 0));
    s.inside = on ? 1 : s.far > 0 ? 0 : sm(DOOR.x0 - 1, DOOR.x1 - 3, X);
    // nobody has anything on, and you are about: the band plays. (With the truck's own radio on, not until you come in)
    const v = music.voice, mine = s.own && s.own === v && !v.over, may = free() && !on && !q.busy && (radio() ? s.far < (mine ? 9 : 0.01) : s.far < (mine ? FAR + 15 : FAR));
    if (s.far < FAR + 30 && !on && free()) music.want('riff'); if (!music.now) s.own = null;
    if (may && !music.now && music.has('riff') && music.running && (s.tried -= real) <= 0) { s.tried = 0.5; s.own = music.play('riff', { fade: 0.6 }); } else if (mine && !may && !on && !q.busy) { music.stop(0.5, 'riff'); s.own = null; }
    // (a piece somebody asked for from the panel, a long way from here: as it sounds inside)
    const else1 = !on && v && !v.over && v !== s.own && v.room === 'stadium';
    // a round is over, and they have something to say about it: until just before the next one
    const ended = on && (q.phase === 'over' || (q.ended && (q.phase === 'wait' || (q.phase === 'ready' && q.t < show.C.rounds.between - 0.6))));
    s.back = ended ? BACK : on && q.phase === 'results' ? (q.t < 3 ? 0.5 : 0.72) : 1;
    H.inside = else1 ? 1 : s.inside; H.near = THUMP * clamp(1 - s.far / FAR) ** 1.7; H.back = s.back; H.bass = on ? BASS[q.level] || 0 : 0;
    H.roar = clamp(((d.gas || 0) - 0.35) / 0.45) * clamp(0.3 + (d.revs || 0));
  }
  return { s, update, get inside() { return s.inside > 0.5; } };
}
