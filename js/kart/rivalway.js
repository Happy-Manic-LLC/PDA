// Go-kart test: how DIOKO-KRUSHER finds his way. The world is looked at in squares three metres across, each one felt out the
// first time he thinks about it (walls, big trees, rock faces, how steep it is), and the way is found square by square (A*).
const CELL = 3, X0 = -153, Z0 = -480, NX = 207, NZ = 206, OPEN = 1, SHUT = 255;

export function createWay(W, ground) {
  const cost = new Uint8Array(NX * NZ), high = new Float32Array(NX * NZ), G = new Float32Array(NX * NZ), from = new Int32Array(NX * NZ), seen = new Uint16Array(NX * NZ), shut = new Uint16Array(NX * NZ), hits = []; let turn = 0;
  const cx = (i) => X0 + (i % NX + 0.5) * CELL, cz = (i) => Z0 + ((i / NX | 0) + 0.5) * CELL, at = (x, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); return i < 1 || j < 1 || i >= NX - 1 || j >= NZ - 1 ? -1 : j * NX + i; };
  const hard = (h, y) => { const c = h.c; if (!c) return h.kind !== 'rock' || h.depth > 0.05; if (c.soft || (c.type === 'circle' && c.r < 0.11) || (h.kind === 'rock' && c.r < 0.95) || y + 0.6 > c.top) return false; return true; };
  function feel(i) {
    const x = cx(i), z = cz(i); if (z > 14 ? Math.abs(x) > 149 || z > 152 : (x > 98 && z > -246) || x < -98) { cost[i] = SHUT; return SHUT; } const y = high[i] = W.heightAt(x, z); let c = 10; ground.collide(x, z, 1.75, hits); for (const h of hits) { if (!hard(h, y)) continue; if (h.c?.tree && !h.c.tree.big) { c += 14; continue; } cost[i] = SHUT; return SHUT; }
    let up = 0; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) up = Math.max(up, Math.abs(W.heightAt(x + a, z + b) - y)); if (up > 2.1) { cost[i] = SHUT; return SHUT; } c += Math.max(0, up - 0.35) * 14; const s = W.surfAt(x, z); if (s === 5 || s === 8) c += 7; else if (s === 4 || s === 3 || s === 6 || s === 9) c -= 3; cost[i] = Math.min(250, Math.max(OPEN, c)); return cost[i];
  }
  const of = (i) => cost[i] || feel(i);
  // (a heap: the square that looks best comes off first)
  const hi = [], hf = []; const put = (i, f) => { let k = hi.length; hi.push(i); hf.push(f); while (k) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hi[k] = hi[p]; hf[k] = hf[p]; k = p; } hi[k] = i; hf[k] = f; }, take = () => { const r = hi[0], i = hi.pop(), f = hf.pop(), n = hi.length; if (n) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hi[k] = hi[c]; hf[k] = hf[c]; k = c; } hi[k] = i; hf[k] = f; } return r; };
  const near = (i) => { if (i < 0) return -1; if (of(i) !== SHUT) return i; for (let r = 1; r < 4; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const k = i + a + b * NX; if (k > 0 && k < cost.length && of(k) !== SHUT) return k; } return -1; };
  const STEP = [[1, 10], [-1, 10], [NX, 10], [-NX, 10], [NX + 1, 14], [NX - 1, 14], [1 - NX, 14], [-NX - 1, 14]];
  // the way from one place to another: a list of points, .whole = it gets all the way there (or else as near as he could see)
  function find(x0, z0, x1, z1, most = 5000) {
    const a = near(at(x0, z0)), g = near(at(x1, z1)); if (a < 0 || g < 0) return null; if (++turn > 65000) { seen.fill(0); shut.fill(0); turn = 1; } hi.length = hf.length = 0; const gx = g % NX, gz = g / NX | 0, H = (i) => { const p = Math.abs(i % NX - gx), q = Math.abs((i / NX | 0) - gz); return (Math.max(p, q) * 10 + Math.min(p, q) * 4) * 0.85; };
    G[a] = 0; seen[a] = turn; from[a] = -1; put(a, H(a)); let n = 0, best = a, bh = H(a), done = false;
    while (hi.length && n++ < most) { const i = take(); if (shut[i] === turn) continue; shut[i] = turn; if (i === g) { best = i; done = true; break; } const q = H(i); if (q < bh) { bh = q; best = i; } const x = i % NX, z = i / NX | 0; if (x < 1 || x > NX - 2 || z < 1 || z > NZ - 2) continue;
      for (const [o, l] of STEP) { const k = i + o; if (shut[k] === turn) continue; const c = of(k); if (c === SHUT) continue; if (l === 14) { const s = Math.abs(o) === NX + 1 ? Math.sign(o) : -Math.sign(o), v = Math.sign(o) * NX; if (of(i + v) === SHUT || of(i + (o - v)) === SHUT) continue; } const dh = Math.abs(high[k] - high[i]); if (dh > 2.7) continue; const w = G[i] + l * (c / 10) + dh * 5; if (seen[k] === turn && w >= G[k]) continue; seen[k] = turn; G[k] = w; from[k] = i; put(k, w + H(k)); } }
    const out = []; for (let i = best; i >= 0 && out.length < 400; i = from[i]) out.push({ x: cx(i), z: cz(i) }); out.reverse(); out.shift(); out.whole = done; out.looked = n; return out;
  }
  // can he drive straight there?
  function clear(x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / 1.5); for (let k = 1; k <= n; k++) { const i = at(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n); if (i < 0 || of(i) === SHUT) return false; } return true; }
  return {
    find, clear, of: (x, z) => { const i = at(x, z); return i < 0 ? SHUT : of(i); },
    // a square he got stuck in: not again
    sore(x, z) { const i = at(x, z); if (i >= 0 && cost[i] && cost[i] !== SHUT) cost[i] = Math.min(250, cost[i] + 60); }, forget() { cost.fill(0); },
    // a mistake: something solid to drive into, nicely in front of him
    wall(r, houses) {
      let best = null, q = 1e9; const try1 = (x, z, w) => { const l = Math.hypot(x - r.x, z - r.z), a = Math.abs(Math.atan2(Math.sin(Math.atan2(x - r.x, z - r.z) - r.yaw), Math.cos(Math.atan2(x - r.x, z - r.z) - r.yaw))), k = l + a * 14 + w; if (l > 7 && l < 44 && k < q) { q = k; best = { x, z }; } };
      const all = houses.list; for (const o of all) if (!o.falling) try1((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2, -14); for (let k = -5; k <= 5; k++) { const a = r.yaw + k * 0.22; for (let l = 9; l < 36; l += 1.5) { const x = r.x + Math.sin(a) * l, z = r.z + Math.cos(a) * l; ground.collide(x, z, 0.4, hits); if (hits.some((h) => hard(h, W.heightAt(x, z)) && (!h.c?.tree || h.c.tree.big))) { try1(r.x + Math.sin(a) * (l + 2), r.z + Math.cos(a) * (l + 2), 0); break; } } } return best;
    },
    // a heap to get stuck on: a wrecked house's, or a car
    heap(r, houses, junk) { let best = null, q = 30; for (const o of houses.list) if (o.hurt && o.model) for (const p of o.model.solid) { const l = Math.hypot(p.x - r.x, p.z - r.z); if (l < q && l > 3) { q = l; best = { x: p.x, z: p.z }; } } if (!best) for (const c of junk.list) { const l = Math.hypot(c.x - r.x, c.z - r.z); if (l < 24 && l < q) { q = l; best = { x: c.x, z: c.z }; } } return best; },
    // somewhere to come from: a drive away from you, on ground he can use, and not where you are looking
    spot(d, cam, ok = () => true) {
      const m = cam.matrixWorld.elements; let best = null, q = -1e9; for (let k = 0; k < 60; k++) { const a = Math.random() * 6.283, l = 42 + Math.random() * 30, x = d.x + Math.sin(a) * l, z = d.z + Math.cos(a) * l, c = this.of(x, z); if (c === SHUT || !ok(x, z) || Math.abs(W.heightAt(x, z) - d.y) > 9) continue; const to = -((x - cam.position.x) * m[8] + (z - cam.position.z) * m[10]) / (Math.hypot(x - cam.position.x, z - cam.position.z) || 1), w = -Math.max(0, to - 0.3) * 60 - c * 0.2 - Math.abs(l - 52) * 0.2; if (w < q) continue; if (k % 3 === 0 || w > q + 4) { const p = find(x, z, d.x, d.z, 2500); if (!p?.whole || p.length * 3.6 > l * 2.2) continue; best = { x, z, p }; q = w; } }
      if (!best) { const s = W.ARENA.starts.stadium, m = W.ARENA.middle, f = Math.hypot(s.x - d.x, s.z - d.z) > 25 ? s : { x: m.x + 50, z: m.z - 6, yaw: -Math.PI / 2 }; return { x: f.x, z: f.z, yaw: f.yaw }; } const n = best.p[Math.min(2, best.p.length - 1)] || d; return { x: best.x, z: best.z, yaw: Math.atan2(n.x - best.x, n.z - best.z) };
    },
  };
}
