// Go-kart test: the weather of I MUST MONSTER TRUCK! Clear, overcast, light rain, heavy rain, and how wet all of it has made the ground. It is part of
// the storm (storm.js), not a second one: whatever rain a storm brings is this rain, turned up to heavy, and the wetness is the storm's own.
// What it does to the tires is worked out here too: one number for gas and brake and one for cornering, under each tire, multiplied with the grip the
// truck has anyway. Dry, both of them are exactly 1. Every value is in config/kart-weather.json. In PLEASE DRINK AGAIN it is always off and dry.
import { game } from './store.js';
import { deck } from './creek.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const C = {};                                         // the config file
export const KINDS = ['clear', 'overcast', 'light', 'heavy'], NAMES = { clear: 'CLEAR', overcast: 'OVERCAST', light: 'LIGHT RAIN', heavy: 'HEAVY RAIN' };
// kind = what it should be; now = what it is (a storm's rain is heavy); fall, grey, dim, blow = rain, cloud, light and wind as they are this moment; wet = 0 dry, 1 soaked
export const R = { on: false, kind: 'clear', now: 'clear', fall: 0, grey: 0, dim: 0, blow: 0, wet: 0, frozen: false, rain: null, wind: null, a: 0.9, t: 0, x: 0.78, z: 0.62, heavy: false };

export function load(cfg) { Object.assign(C, cfg); return C; }
const off = () => Object.assign(R, { on: false, kind: 'clear', now: 'clear', fall: 0, grey: 0, dim: 0, blow: 0, wet: 0, frozen: false, rain: null, wind: null, heavy: false });
// S = the storm, on = it is doing something. Called once a frame, right after the storm has moved on
export function step(dt, S, on) {
  if (!game.truck) { if (R.on) { off(); S.wet = 0; } return; }
  R.on = true; R.t += dt; R.a += dt * 0.012 * Math.sin(R.t * 0.05); R.x = Math.sin(R.a); R.z = Math.cos(R.a);
  const brought = on ? clamp(S.rain / 0.3) : 0, W0 = C.weathers[R.kind], H = C.weathers.heavy, own = R.rain > 0 ? R.rain : 0, W = own ? { ...W0, cloud: Math.max(W0.cloud, lerp(0.8, 1, own)), dim: Math.max(W0.dim, lerp(0.36, H.dim, own)) } : W0; R.now = brought > 0.05 && !R.frozen ? 'heavy' : R.kind;
  if (!R.frozen) {
    const to = (k, v, secs) => { R[k] += clamp(v - R[k], -dt / secs, dt / secs); }, q = C.change;
    // (the rain itself comes a little after the clouds, and stops a little before they go)
    const want = Math.max(R.rain ?? W.rain, brought * H.rain); to('fall', want > R.fall && R.grey < 0.35 && !on ? Math.min(want, R.fall) : want, on ? 6 : q * 0.7); to('grey', on ? 0 : W.cloud, on ? 9 : q); to('dim', on ? 0 : W.dim, on ? 9 : q); to('blow', Math.max(R.wind ?? W.wind, 0), q);
    // light rain: half wet and no more. In between, in between. Without any it dries, and a soaked road under a drizzle dries too, slowly
    const L = C.wetness.light, Hv = C.wetness.heavy, lr = C.weathers.light.rain, f = R.fall, k = clamp(f / lr), m = clamp((f - lr) / (H.rain - lr)), most = f > 0.01 ? lerp(L.most * k, Hv.most, m) : 0, rate = lerp(L.most / L.secs * k, Hv.most / Hv.secs, m);
    if (R.wet < most) R.wet = Math.min(most, R.wet + rate * dt); else if (R.wet > most) R.wet = Math.max(most, R.wet - dt / C.wetness.dry * (1 - 0.5 * clamp(f / lr)));
  }
  R.heavy = R.fall > lerp(C.weathers.light.rain, H.rain, 0.5); S.wet = R.wet;
}
// a button in the panel: it changes over a while, like weather does
export function set(kind) { if (!C.weathers[kind] || !game.truck) return; R.kind = kind; R.rain = R.wind = null; R.frozen = false; }
export const dry = () => { R.kind = 'clear'; R.rain = R.wind = null; R.frozen = false; R.fall = R.wet = 0; };
export const freeze = (v = !R.frozen) => (R.frozen = v);
// the panel's sliders: that much, now, frozen or not. Rain brings its own clouds
export const pour = (v) => { R.rain = R.fall = v; if (v > 0) { R.grey = Math.max(R.grey, lerp(0.8, 1, v)); R.dim = Math.max(R.dim, lerp(0.36, C.weathers.heavy.dim, v)); } }, blow = (v) => { R.wind = R.blow = v; }, soakTo = (v) => { R.wet = v; };
// at once, for the panel's sliders and for tests: these weathers as they are when they have settled
export function now(kind, wet = null) { set(kind); const W = C.weathers[kind]; Object.assign(R, { fall: W.rain, grey: W.cloud, dim: W.dim, blow: W.wind }); if (wet !== null) R.wet = wet; }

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
