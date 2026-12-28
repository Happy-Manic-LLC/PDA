// Go-kart test: CAP CRUSHER goes through trees. Any ordinary tree in the woods, on the quarry's rim or in the valley
// snaps off at the foot and topples the way it was hit; the big old ones by the trail still stop it dead, and so does
// everything if it is only creeping. The trees are drawn many at a time (northview.js, valleyview.js); each knows its
// place in every picture it is part of (t.ims), so one of them can be laid down on its own. T stands them all up again.
import * as THREE from 'three';

const ax = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3(), M = new THREE.Matrix4();
export function buildTimber({ T, d, trees, heightAt, on }) {
  const live = new Set(); let down = 0;
  const draw = (t) => {
    const y = heightAt(t.x, t.z), k = Math.min(1, t.lean / 1.45); q.setFromAxisAngle(ax.set(t.dz || 0, 0, -(t.dx || 0)), t.lean || 0); q2.setFromAxisAngle(UP, t.a);
    M.compose(pos.set(t.x + (t.dx || 0) * 0.3 * k, y - 0.05 + 0.34 * t.s * k, t.z + (t.dz || 0) * 0.3 * k), q.multiply(q2), scl.set(t.s * (1 - 0.12 * k), t.s, t.s * (1 - 0.12 * k)));
    for (const [im, i] of t.ims || []) { im.setMatrixAt(i, M); im.instanceMatrix.needsUpdate = true; }
  };
  // the truck has run into something solid (truckdrive.js): is it a tree, and does it go down?
  function hit(t, h, s) {
    const v = -(s.vx * h.nx + s.vz * h.nz); if (t.big || v < 2.2 || !(T.truck.timber > 0)) return false;
    const sp = Math.hypot(s.vx, s.vz) || 1, w = Math.random() - 0.5; t.down = true; t.lean = 0.05; let dx = s.vx / sp - h.nx * 0.5 + -s.vz / sp * w * 0.5, dz = s.vz / sp - h.nz * 0.5 + s.vx / sp * w * 0.5; const l = Math.hypot(dx, dz) || 1; t.dx = dx / l; t.dz = dz / l; t.v = 0.5 + v * 0.11; live.add(t); down++;
    const k = 1 - Math.min(0.5, 0.07 * t.s / T.truck.timber); s.vx *= k; s.vz *= k; s.pv += 0.12; on.snap(t, v); return true;
  }
  return {
    hit, get down() { return down; }, get moving() { return live.size; },
    update(dt) {
      for (const t of live) {
        const flat = 1.45 + Math.atan2(heightAt(t.x, t.z) - heightAt(t.x + t.dx * 4, t.z + t.dz * 4), 4); t.v += 6.5 * Math.sin(Math.min(1.5, t.lean + 0.12)) * dt; t.lean += t.v * dt;
        if (t.lean >= flat) { t.lean = flat; if (t.v > 1.1) { if (!t.hit) on.thump(t, Math.min(1, t.v / 4)); t.hit = true; t.v *= -0.16; } else live.delete(t); } draw(t);
      }
    },
    restore() { for (const t of trees) if (t.down) { t.down = t.hit = false; t.lean = t.v = t.dx = t.dz = 0; draw(t); } live.clear(); down = 0; },
  };
}
