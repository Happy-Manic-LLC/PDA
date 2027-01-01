// Go-kart test: the weather of I MUST MONSTER TRUCK! Clear, overcast, light rain, heavy rain, thunderstorm, hail, the clearing up after them, and how wet
// all of it has made the ground. It is part of the storm (storm.js), not a second one: whatever rain a storm brings is this rain, turned up to heavy, the
// wetness is the storm's own, and when a thunderstorm becomes a tornado the storm takes over from what is there, sky, wind and hail, without a jump. The
// wind is always one or the other's, never both. Which weather comes when is forecast.js; what lightning does is lightning.js.
// What it does to the tires is worked out here too: one number for gas and brake and one for cornering, under each tire, multiplied with the grip the
// truck has anyway. Dry, both of them are exactly 1. Every value is in config/kart-weather.json. In PLEASE DRINK AGAIN it is always off and dry.
import { game } from './store.js';
import { deck } from './creek.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const C = {};                                         // the config file
export const KINDS = ['clear', 'overcast', 'light', 'heavy', 'thunder', 'hail', 'clearing', 'after'], NAMES = { clear: 'CLEAR', overcast: 'OVERCAST', light: 'LIGHT RAIN', heavy: 'HEAVY RAIN', thunder: 'THUNDERSTORM', hail: 'HAIL', tornado: 'TORNADO', clearing: 'CLEARING UP', after: 'AFTERMATH' };
// kind = what it should be; now = what it is (a storm's rain is heavy); fall, grey, dim, blow = rain, cloud, light and wind as they are this moment; wet = 0 dry, 1 soaked
// dark, hail, gust = a thunderstorm's sky, its hail and its wind, which comes in gusts (wild = how hard, puff = the gust going over this moment); mine = 1 while the wind is the weather's, 0 once it is a
// tornado's; boom = seconds left of hearing a flash somebody asked for; age = how long this kind has been going on (s); fast = everything ten times as quick, for testing
const FRESH = { on: false, kind: 'clear', now: 'clear', fall: 0, grey: 0, dim: 0, blow: 0, wet: 0, dark: 0, hail: 0, wild: 0, puff: 0, gust: 0, mine: 1, boom: 0, age: 0, frozen: false, rain: null, wind: null, heavy: false };
export const R = { ...FRESH, a: 0.9, t: 0, x: 0.78, z: 0.62, get fast() { return game.truck && C.auto?.fast ? 10 : 1; } };

export function load(cfg) { Object.assign(C, cfg); return C; }
const off = () => Object.assign(R, FRESH);
// what a kind is like right now: most stay as they are, the two that clear up go from one thing to another
const like = (kind, age) => { const W = C.weathers[kind]; if (!W.to) return W; const u = sst(0, 1, age / W.fades), o = { ...W }; for (const k in W.to) o[k] = lerp(W[k], W.to[k], k === 'rain' ? Math.min(1, u * 1.5) : u); return o; };
// S = the storm, on = it is doing something. Called once a frame, right after the storm has moved on
export function step(dt, S, on) {
  if (!game.truck) { if (R.on) { off(); S.wet = 0; } return; }
  R.on = true; R.t += dt; R.a += dt * 0.012 * Math.sin(R.t * 0.05); R.x = Math.sin(R.a); R.z = Math.cos(R.a); { const t = R.t; R.puff = sst(0.30, 0.92, 0.5 + 0.30 * Math.sin(t * 0.47) + 0.22 * Math.sin(t * 1.13 + 1.3) + 0.12 * Math.sin(t * 2.9 + 0.4)); } dt *= R.fast;
  R.boom = Math.max(0, R.boom - dt);
  // (a tornado is what there is, from when it begins until the sky opens; then it is the aftermath)
  const gone = on && S.stage === 'clear', twister = on && !gone; if (twister && R.kind !== 'after') { R.kind = 'after'; R.rain = R.wind = null; } R.age = twister ? 0 : R.age + dt; if (!R.frozen) R.mine = clamp(R.mine + (twister ? -dt : dt) / 6);
  const brought = on ? clamp(S.rain / 0.3) : 0, W0 = like(R.kind, R.age), H = C.weathers.heavy, own = R.rain > 0 ? R.rain : 0, W = own ? { ...W0, cloud: Math.max(W0.cloud, lerp(0.8, 1, own)), dim: Math.max(W0.dim, lerp(0.36, H.dim, own)) } : W0; R.now = twister ? 'tornado' : R.kind;
  if (!R.frozen) {
    const to = (k, v, secs) => { R[k] += clamp(v - R[k], -dt / secs, dt / secs); }, q = C.change / (C.auto?.speed || 1), held = (k, its) => twister && S.stage === 'build' && its < R[k];
    // the thunderstorm's own. One that is turning into a tornado keeps what it has until the tornado's is as much, and then lets go of it
    if (!held('dark', S.dark)) to('dark', twister ? 0 : W0.dark || 0, twister ? 10 : q); if (!held('hail', S.hail)) to('hail', twister ? 0 : W0.hail || 0, 5); if (!held('wild', S.gust)) to('wild', twister ? 0 : W0.gust || 0, twister ? 4 : q);
    // (the rain itself comes a little after the clouds, and stops a little before they go)
    const want = Math.max(R.rain ?? (twister ? 0 : W.rain), brought * H.rain); if (!held('fall', brought)) to('fall', want > R.fall && R.grey < 0.35 && !on ? Math.min(want, R.fall) : want, on ? 6 : q * 0.7); to('grey', twister ? 0 : W.cloud, on ? 9 : q); to('dim', twister ? 0 : W.dim, on ? 9 : q); to('blow', twister ? 0 : Math.max(R.wind ?? W.wind, 0), q);
    // light rain: half wet and no more. In between, in between. Without any it dries, and a soaked road under a drizzle dries too, slowly
    const L = C.wetness.light, Hv = C.wetness.heavy, lr = C.weathers.light.rain, f = R.fall, k = clamp(f / lr), m = clamp((f - lr) / (H.rain - lr)), most = f > 0.01 ? lerp(L.most * k, Hv.most, m) : 0, rate = lerp(L.most / L.secs * k, Hv.most / Hv.secs, m);
    if (R.wet < most) R.wet = Math.min(most, R.wet + rate * dt); else if (R.wet > most) R.wet = Math.max(most, R.wet - dt / C.wetness.dry * (1 - 0.5 * clamp(f / lr)));
  }
  R.gust = R.wild * (0.42 + 0.58 * R.puff); R.heavy = R.fall > lerp(C.weathers.light.rain, H.rain, 0.5); S.wet = R.wet;
}
// a button in the panel: it changes over a while, like weather does
export function set(kind) { if (!C.weathers[kind] || !game.truck) return; if (R.kind !== kind) R.age = 0; R.kind = kind; R.rain = R.wind = null; R.frozen = false; }
export const dry = () => { R.kind = 'clear'; R.rain = R.wind = null; R.frozen = false; R.fall = R.wet = R.hail = 0; R.age = 0; };
export const freeze = (v = !R.frozen) => (R.frozen = v);
// the panel's sliders: that much, now, frozen or not. Rain brings its own clouds
export const pour = (v) => { R.rain = R.fall = v; if (v > 0) { R.grey = Math.max(R.grey, lerp(0.8, 1, v)); R.dim = Math.max(R.dim, lerp(0.36, C.weathers.heavy.dim, v)); } }, blow = (v) => { R.wind = R.blow = v; }, soakTo = (v) => { R.wet = v; };
// at once, for the panel's sliders and for tests: these weathers as they are when they have settled
export function now(kind, wet = null) { set(kind); R.age = 0; const W = C.weathers[kind]; Object.assign(R, { fall: W.rain, grey: W.cloud, dim: W.dim, blow: W.wind, dark: W.dark || 0, hail: W.hail || 0, wild: W.gust || 0 }); if (wet !== null) R.wet = wet; }

// ---------------------------------------------------------------- grip
//            grass    dirt    mud    concrete    street    puddle trail   leaves   creek  gravel    rock        roots
const KIND = ['grass', 'dirt', 'mud', 'concrete', 'street', 'mud', 'dirt', 'grass', 'mud', 'gravel', 'concrete', 'dirt'];
export const kindOf = (surf, x, z) => (surf === 6 && deck(x, z) ? 'wood' : KIND[surf] || 'dirt');
// through 1 when dry, the first number at half wet and the second when soaked, in one smooth bend
const bend = ([h, s], w) => 1 + w * (4 * (h - 1) - (s - 1) + w * (2 * (s - 1) - 4 * (h - 1)));
// what is left of a tire's grip there. way = 'forward' or 'sideways'. muddy = how much better than this mud dry dirt is: in mud it is the mud's own grip or wet dirt's, whichever is less
export function left(way, surf, x, z, muddy = 1) {
  const w = R.wet; if (!(w > 0)) return 1; const k = kindOf(surf, x, z), g = bend(C.grip[k === 'mud' ? 'dirt' : k][way], w) * lerp(1, C.sliders[way], w); return clamp(k === 'mud' ? g * muddy : g, 0.05, 1);
}
// how much of the loss counts at this speed: creeping about, hardly any of it
export const quick = (v) => { const F = C.feel; return lerp(F.slowKeeps, 1, sst(F.slowFrom, F.slowTo, Math.abs(v))); };
// a trailer's tires: half of what the truck's lose. dry = what they hold there dry, dirt = and on dry dirt
export function trailer(surf, x, z, v, mine, dirt) { if (!(R.wet > 0)) return 1; return 1 - (1 - left('sideways', surf, x, z, dirt / mine)) * C.sliders.trailer * quick(v); }
// and they do not grab at once: a wet trailer at speed is pulled back into line a little at a time, so it swings past and back, which is what a fishtail is.
// How much of a step's sideways slide the tires take away: all of it dry (exactly 1), and nearly all of it slow
export function grabs(v, h) { if (!(R.wet > 0)) return 1; const w = clamp(R.wet * quick(v) * C.sliders.trailer * 2) ** 0.75; return 1 - Math.exp(-600 * (C.feel.fishtail / 600) ** w * h); }
// frosting and rain: it gives sooner, so that a wet drive with a cake on is not easier just because a wet truck cannot pull as hard. Dry: exactly 1
export const softer = () => 1 + (C.gigs?.cakeSoft || 0) * R.wet;
// what the small readout says it is on
export const wetName = (surf, name, x, z) => (R.wet > 0.12 && KIND[surf] !== 'mud' ? `wet ${kindOf(surf, x, z) === 'wood' ? 'wood' : name}` : name);
