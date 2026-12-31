// Go-kart test: where a monster truck can drive to, for things that must not be left out of reach (the probe). A flood over the
// ground from places you can surely get to, four metres at a time, up and down anything the truck can climb and never up or down a quarry step
// or a cliff (dropping onto a ledge is not a way to it). Worked out a little at a time while the storm builds (tick), or all at once if somebody asks sooner.
const CELL = 4, CLIMB = 0.62;
export function buildReach({ heightAt, wet }) {
  const maps = {}; let cur = null;
  function open(R) {
    if (maps[R.name]) return (cur = maps[R.name]); const nx = Math.ceil((R.x1 - R.x0) / CELL) + 1, nz = Math.ceil((R.z1 - R.z0) / CELL) + 1, m = { R, nx, nz, on: new Uint8Array(nx * nz), h: new Float32Array(nx * nz).fill(NaN), todo: [], done: false };
    for (const [x, z] of R.sure || R.probe) { const i = Math.round((x - R.x0) / CELL) + Math.round((z - R.z0) / CELL) * nx; if (!m.on[i]) { m.on[i] = 1; m.todo.push(i); } } return (cur = maps[R.name] = m);
  }
  const high = (m, i) => (Number.isNaN(m.h[i]) ? (m.h[i] = heightAt(m.R.x0 + (i % m.nx) * CELL, m.R.z0 + Math.floor(i / m.nx) * CELL)) : m.h[i]);
  function some(m, n) {
    const { nx, nz, on, todo, R } = m; while (todo.length && n-- > 0) {
      const i = todo.pop(), ix = i % nx, iz = (i - ix) / nx, h = high(m, i); for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = ix + ax, z = iz + az; if (x < 0 || z < 0 || x >= nx || z >= nz) continue; const j = x + z * nx; if (on[j]) continue; const g = high(m, j), up = CLIMB * CELL; if (Math.abs(g - h) > up) continue; let last = h, ok = true; for (const f of [0.25, 0.5, 0.75, 1]) { const q = f === 1 ? g : heightAt(R.x0 + (ix + ax * f) * CELL, R.z0 + (iz + az * f) * CELL); if (Math.abs(q - last) > CLIMB * CELL * 0.25 * 1.5) { ok = false; break; } last = q; } if (ok) { on[j] = 1; todo.push(j); } }
    } if (!todo.length) m.done = true;
  }
  const all = (R) => { const m = open(R); while (!m.done) some(m, 1e5); return m; };
  // all four corners round a place, not just the nearest one: half on a ledge is no good
  const at = (R, x, z) => { const m = all(R), a = (x - R.x0) / CELL, b = (z - R.z0) / CELL; for (const i of [Math.floor(a), Math.ceil(a)]) for (const j of [Math.floor(b), Math.ceil(b)]) if (i < 0 || j < 0 || i >= m.nx || j >= m.nz || !m.on[i + j * m.nx]) return false; return true; };
  const level = (x, z, r = 2.6, most = 0.75) => { let a = 1e9, b = -1e9; for (let i = 0; i < 9; i++) { const h = i ? heightAt(x + Math.cos(i * 0.785) * r, z + Math.sin(i * 0.785) * r) : heightAt(x, z); a = Math.min(a, h); b = Math.max(b, h); } return b - a < most; };
  const good = (R, x, z) => x > R.x0 + 8 && x < R.x1 - 8 && z > R.z0 + 8 && z < R.z1 - 8 && at(R, x, z) && level(x, z) && level(x, z, 5.5, 1.5) && !(wet?.(x, z) > 0.1);
  return {
    maps, at, level, good, tick(R) { const m = open(R); if (!m.done) some(m, 160); },
    // the nearest good place to one that is not
    near(R, x, z, fits = () => true) { for (let i = 0; i < 900; i++) { const a = i * 2.4, l = 1.7 * Math.sqrt(i), px = x + Math.cos(a) * l, pz = z + Math.sin(a) * l; if (good(R, px, pz) && fits(px, pz)) return [px, pz]; } return null; },
  };
}
