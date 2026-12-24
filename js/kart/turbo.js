// Go-kart test: the turbo's heat. Numbers only, like drive.js: how hard it is boosting, how hot it is, how many sodas
// are left. Heat runs 0 (cool) to 1 (it blows); the gauge's red starts at RED.
export const RED = 0.75;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function createTurbo(T, on = {}) {
  const s = { heat: 0, boost: 0, held: false, sodas: 0, pour: 0, near: 0 };
  function reset() { Object.assign(s, { heat: 0, boost: 0, held: false, sodas: Math.round(T.turbo.sodas), pour: 0, near: 0 }); }
  // held = the button is down; running = the engine is; d = drive.js's numbers
  function step(dt, held, running, d) {
    const C = T.turbo, was = s.held; s.held = held && running;
    s.boost += ((s.held ? 1 : 0) - s.boost) * (1 - Math.exp(-(s.held ? 9 : 3.5) * dt));
    if (was && !s.held) on.release?.(s.boost);
    const wet = !d.air && d.speed > 1 && (d.surf === 2 || d.surf === 5 || d.surf === 8 || d.rearSurf === 2 || d.rearSurf === 5 || d.rearSurf === 8), still = d.speed < 0.7;
    if (s.held) s.heat += C.heat / 100 * (wet ? 0.7 : 1) * dt;
    else s.heat -= C.cool / 100 * (still ? C.coolStill : 1) * (wet ? C.coolWet : 1) * dt;
    s.heat = clamp(s.heat, 0, 1); s.pour = Math.max(0, s.pour - dt);
    s.near = clamp((s.heat - (RED - 0.05)) / (1 - RED));                  // 0..1 through the red: smoke, shudder, a shrill whine
    if (s.held && s.heat >= 1) { s.held = false; s.boost = 0; s.heat = 0.96; on.blow?.(); }
  }
  function soda() { if (s.sodas < 1 || s.pour > 0 || s.heat < 0.04) return false; s.sodas--; s.pour = 1.1; const was = s.heat; s.heat = 0; s.near = 0; on.soda?.(was); return true; }
  reset();
  return { s, step, soda, reset };
}
