// Go-kart test: how filthy everybody gets. One rule for the kart, the truck, the tank and DIOKO-KRUSHER: what is under the
// tyres, how fast you go and how hard they are throwing it about. Mud is quick, dirt is slower, grass and pavement do nothing.
// It dries and drops off by itself in a few minutes, all but the last of it; that takes water (wash.js).
import { C as WX, R as SKY } from './weather.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// what is mud once it is wet: grass a little, dirt a lot, gravel hardly
const WETTER = [0.016, 0.055, 0, 0, 0, 0, 0.055, 0.03, 0, 0.012, 0, 0.055];
//            grass dirt   mud    concrete street puddle trail  leaves creek gravel rock  roots
const ROLL = [0,    0.031, 0.062, 0,       0,     0.075, 0.031, 0.022, 0,    0.012, 0,    0.031];           // a second, at a good speed
const SPIN = [0,    0.022, 0.2,   0,       0,     0.2,   0.022, 0.016, 0,    0.01,  0,    0.018];           // more when they spin or slide flat out
export const LEFT = 0.12;                   // what stays on until it is washed

export function getMuddy(s, dt, T) {
  const M = T.mud; if (!M) return; if (s.rinse > 0) s.rinse -= dt;
  const fast = clamp((s.speed + (s.pivot || 0)) / 8, 0, 1.25), wild = clamp((Math.max(s.slide || 0, Math.abs(s.vl || 0) * 0.6) - 0.8) / 7), a = s.surf, b = s.rearSurf ?? a;
  const rained = SKY.wet > 0 && !s.air ? SKY.wet * WX.mud.wetDirt * Math.max(WETTER[a] || 0, WETTER[b] || 0) * (fast + wild) : 0, got = (s.air ? 0 : (Math.max(ROLL[a], ROLL[b]) || 0) * fast + (SPIN[b] || 0) * wild) + rained;
  if (SKY.fall > 0.02) s.mud = Math.max(0, s.mud - dt * SKY.fall / WX.mud.washes);
  if (got > 0.001) { s.mud = Math.min(1, s.mud + got * M.build * dt); s.dryFor = 0; return; }
  // (sooner while you drive: it shakes off)
  if ((s.dryFor = (s.dryFor || 0) + dt) > 1.5 && M.dry > 0 && s.mud > LEFT) s.mud = Math.max(LEFT, s.mud - dt * (1 - LEFT) * (0.8 + 0.2 * clamp(s.speed / 9)) / M.dry);
}
// a wheel into a puddle, or all of it out of the air into mud: a lot at once
export const splashed = (s, T, k = 1) => { s.mud = Math.min(1, s.mud + 0.11 * k * (T.mud?.build ?? 1)); };
export const slammed = (s, T, hit) => { const w = Math.max(ROLL[s.surf] || 0, ROLL[s.rearSurf] || 0); if (w > 0.05 && hit > 1.2) splashed(s, T, 1.2 + clamp(hit / 9) * 1.8); };
