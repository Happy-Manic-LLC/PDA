// Go-kart test: CAP CRUSHER goes through trees. Any ordinary tree in the woods, on the quarry's rim or in the valley
// snaps off at the foot and topples the way it was hit; the big old ones by the trail still stop it dead, and so does
// everything if it is only creeping. The tank stops for none of them, nor for the trees along the streets and the shed, which are
// baked into the neighborhood's own meshes (t.bits: which corners are theirs). The trees are drawn many at a time (northview.js, valleyview.js); each knows its
// place in every picture it is part of (t.ims), so one of them can be laid down on its own. T stands them all up again.
import * as THREE from 'three';

const ax = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3(), M = new THREE.Matrix4();
export function buildTimber({ T, d, trees, heightAt, on }) {
  for (const t of trees) if (t.baked) t.col.tree = t;
  const live = new Set(), v3 = new THREE.Vector3(); let down = 0;
  // one that is part of a bigger mesh: its corners are turned about its foot, or pressed flat, from where they started
  function bend(t) {
    const y = heightAt(t.x, t.z); if (t.shed) q.identity(); else q.setFromAxisAngle(ax.set(t.dz || 0, 0, -(t.dx || 0)), t.lean || 0); const k = t.shed ? 1 - 0.93 * Math.min(1, t.lean || 0) : 1, wide = 1 + (1 - k) * 0.22, lift = t.shed ? 0 : 0.3 * t.s * Math.min(1, (t.lean || 0) / 1.45);
    for (const b of t.bits) { const P = b.g.attributes.position, N = b.g.attributes.normal, e = b.n * 3, s = b.a * 3; if (!b.P) { b.P = P.array.slice(s, s + e); b.N = N.array.slice(s, s + e); }
      for (let i = 0; i < e; i += 3) { v3.set((b.P[i] - t.x) * wide, (b.P[i + 1] - y) * k, (b.P[i + 2] - t.z) * wide); if (!t.shed) v3.applyQuaternion(q); else if (k < 1) { v3.y += (1 - k) * 0.05 * Math.sin(b.P[i] * 9 + b.P[i + 2] * 7); } P.array[s + i] = t.x + v3.x; P.array[s + i + 1] = y + v3.y + lift; P.array[s + i + 2] = t.z + v3.z; if (!t.shed) { v3.set(b.N[i], b.N[i + 1], b.N[i + 2]).applyQuaternion(q); N.array[s + i] = v3.x; N.array[s + i + 1] = v3.y; N.array[s + i + 2] = v3.z; } }
      for (const A of [P, N]) { if (A.updateRanges.length > 40) A.clearUpdateRanges(); else A.addUpdateRange(s, e); A.needsUpdate = true; } }
  }
  const draw = (t) => { if (t.baked) return bend(t);
    const y = heightAt(t.x, t.z), k = Math.min(1, t.lean / 1.45), w = t.big ? 0.8 : 1; q.setFromAxisAngle(ax.set(t.dz || 0, 0, -(t.dx || 0)), t.lean || 0); q2.setFromAxisAngle(UP, t.a);
    M.compose(pos.set(t.x + (t.dx || 0) * 0.3 * k, y - 0.05 + 0.34 * t.s * k, t.z + (t.dz || 0) * 0.3 * k), q.multiply(q2), scl.set(t.s * w * (1 - 0.12 * k), t.s * (t.big ? 0.85 : 1), t.s * w * (1 - 0.12 * k)));
    for (const [im, i] of t.ims || []) { im.setMatrixAt(i, M); im.instanceMatrix.needsUpdate = true; }
  };
  // the truck has run into something solid (truckdrive.js): is it a tree, and does it go down?
  function hit(t, h, s) {
    const v = -(s.vx * h.nx + s.vz * h.nz) + (s.tank ? Math.abs(s.w) * 3.5 : 0); if (s.tank ? v < 0.2 : t.big || t.baked || v < 2.2 || !(T.truck.timber > 0)) return false; if (t.shed) { crush(t, v); return true; }
    const sp = Math.hypot(s.vx, s.vz) || 1, w = Math.random() - 0.5; t.down = true; t.lean = 0.05; let dx = s.vx / sp - h.nx * 0.5 + -s.vz / sp * w * 0.5, dz = s.vz / sp - h.nz * 0.5 + s.vx / sp * w * 0.5; const l = Math.hypot(dx, dz) || 1; t.dx = dx / l; t.dz = dz / l; t.v = 0.5 + v * 0.11; live.add(t); down++;
    const k = s.tank ? 1 - Math.min(0.2, 0.014 * t.s * (t.big ? 3 : 1) / Math.max(0.3, T.tank.weight)) : 1 - Math.min(0.5, 0.07 * t.s / T.truck.timber); s.vx *= k; s.vz *= k; s.pv += s.tank ? 0.02 : 0.12; on.snap(t, v); return true;
  }
  const crush = (t, v) => { t.down = true; t.lean = 0.02; t.v = 0; live.add(t); on.crush(t, v); };
  return {
    hit,
    // a shell went off at x, z (y = how high): the ones close by go over, away from it
    blast(x, z, R, nx, nz, y) { for (const t of trees) { if (t.down) continue; const dx = t.x - x, dz = t.z - z, l = Math.hypot(dx, dz); if (l > R * (t.shed ? 1.15 : t.big ? 0.7 : 1) || y > heightAt(t.x, t.z) + 7) continue; if (t.shed) { crush(t, 9); continue; } const ux = dx / (l + 0.3) + nx * 0.6, uz = dz / (l + 0.3) + nz * 0.6, m = Math.hypot(ux, uz) || 1; t.dx = ux / m; t.dz = uz / m; t.down = true; t.lean = 0.08; t.v = 1.3 + 1.2 * (1 - l / R); live.add(t); down++; on.snap(t, 10, true); } },
    get down() { return down; }, get moving() { return live.size; },
    update(dt) {
      for (const t of live) {
        if (t.shed) { t.v += 9 * dt; t.lean = Math.min(1, t.lean + t.v * dt); draw(t); if (t.lean >= 1) live.delete(t); continue; }
        const flat = 1.45 + Math.atan2(heightAt(t.x, t.z) - heightAt(t.x + t.dx * 4, t.z + t.dz * 4), 4); t.v += 6.5 * Math.sin(Math.min(1.5, t.lean + 0.12)) * dt; t.lean += t.v * dt;
        if (t.lean >= flat) { t.lean = flat; if (t.v > 1.1) { if (!t.hit) on.thump(t, Math.min(1, t.v / 4)); t.hit = true; t.v *= -0.16; } else live.delete(t); } draw(t);
      }
    },
    restore() { for (const t of trees) if (t.down) { t.down = t.hit = false; t.lean = t.v = t.dx = t.dz = 0; draw(t); } live.clear(); down = 0; },
  };
}
