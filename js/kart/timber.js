// Go-kart test: CAP CRUSHER goes through trees. Any ordinary tree in the woods, on the quarry's rim or in the valley
// snaps off at the foot and topples the way it was hit; the big old ones by the trail still stop it dead, and so does
// everything if it is only creeping. The tank stops for none of them, nor for the trees along the streets and the shed, which are
// baked into the neighborhood's own meshes (t.bits: which corners are theirs). The trees are drawn many at a time (northview.js, valleyview.js); each knows its
// place in every picture it is part of (t.ims), so one of them can be laid down on its own. T stands them all up again.
// The plow (carve.js) fells every one of them, and takes them along: t.ox, t.oz = how far from where it grew a tree lies now.
import * as THREE from 'three';
import { rideOf } from './tune.js';

const ax = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3(), M = new THREE.Matrix4();
const LEAN = 1.02;                                       // how far over a tree gets when another one catches it
export function buildTimber({ T, d, trees, heightAt, on }) {
  for (const t of trees) if (t.baked) t.col.tree = t;
  const live = new Set(), hung = new Set(), v3 = new THREE.Vector3(); let down = 0;
  // is there another tree, still up, in the way of this one falling? (near enough to catch it, and close to the line it falls along)
  function caught(t) {
    if (t.big && t.s > 1.6) return null; for (const o of trees) { if (o === t || o.down || o.shed || Math.abs(o.x - t.x) > 7 || Math.abs(o.z - t.z) > 7) continue; const x = o.x - t.x, z = o.z - t.z, on = x * t.dx + z * t.dz; if (on > 2.2 * t.s && on < 6 * t.s && Math.abs(x * t.dz - z * t.dx) < 0.55 && o.s > t.s * 0.7) return o; } return null;
  }
  // one that is part of a bigger mesh: its corners are turned about its foot, or pressed flat, from where they started
  function bend(t) {
    const ox = t.ox || 0, oz = t.oz || 0, y = heightAt(t.x, t.z), y1 = ox || oz ? heightAt(t.x + ox, t.z + oz) : y; if (t.shed) q.identity(); else q.setFromAxisAngle(ax.set(t.dz || 0, 0, -(t.dx || 0)), t.lean || 0); const k = t.shed ? 1 - 0.93 * Math.min(1, t.lean || 0) : 1, wide = 1 + (1 - k) * 0.22, lift = t.shed ? 0 : 0.3 * t.s * Math.min(1, (t.lean || 0) / 1.45);
    for (const b of t.bits) { const P = b.g.attributes.position, N = b.g.attributes.normal, e = b.n * 3, s = b.a * 3; if (!b.P) { b.P = P.array.slice(s, s + e); b.N = N.array.slice(s, s + e); }
      for (let i = 0; i < e; i += 3) { v3.set((b.P[i] - t.x) * wide, (b.P[i + 1] - y) * k, (b.P[i + 2] - t.z) * wide); if (!t.shed) v3.applyQuaternion(q); else if (k < 1) { v3.y += (1 - k) * 0.05 * Math.sin(b.P[i] * 9 + b.P[i + 2] * 7); } P.array[s + i] = t.x + ox + v3.x; P.array[s + i + 1] = y1 + v3.y + lift; P.array[s + i + 2] = t.z + oz + v3.z; if (!t.shed) { v3.set(b.N[i], b.N[i + 1], b.N[i + 2]).applyQuaternion(q); N.array[s + i] = v3.x; N.array[s + i + 1] = v3.y; N.array[s + i + 2] = v3.z; } }
      for (const A of [P, N]) { if (A.updateRanges.length > 40) A.clearUpdateRanges(); else A.addUpdateRange(s, e); A.needsUpdate = true; } }
  }
  const draw = (t) => { if (t.baked) return bend(t);
    const X = t.x + (t.ox || 0), Z = t.z + (t.oz || 0), y = heightAt(X, Z), k = Math.min(1, t.lean / 1.45), w = (t.big ? 0.8 : 1) * (t.bare ? 0.42 : 1); q.setFromAxisAngle(ax.set(t.dz || 0, 0, -(t.dx || 0)), t.lean || 0); q2.setFromAxisAngle(UP, t.a);
    M.compose(pos.set(X + (t.dx || 0) * 0.3 * k, y - 0.05 + 0.34 * t.s * k, Z + (t.dz || 0) * 0.3 * k), q.multiply(q2), scl.set(t.s * w * (1 - 0.12 * k), t.s * (t.big ? 0.85 : 1), t.s * w * (1 - 0.12 * k)));
    for (const [im, i] of t.ims || []) { im.setMatrixAt(i, M); im.instanceMatrix.needsUpdate = true; }
  };
  // the truck has run into something solid (truckdrive.js): is it a tree, and does it go down?
  function hit(t, h, s) {
    const v = -(s.vx * h.nx + s.vz * h.nz) + (s.tank ? Math.abs(s.w) * 3.5 : 0); if (s.plow) { plow(t, s.plow); return true; } if (t.fixed) return false; if (s.tank ? v < 0.2 : t.big || t.baked || t.fixed || v < 2.2 || !(rideOf(s).timber > 0)) return false; if (t.shed) { crush(t, v); return true; }
    const sp = Math.hypot(s.vx, s.vz) || 1, w = Math.random() - 0.5; t.down = true; t.lean = Math.max(0.05, t.tilt || 0); let dx = s.vx / sp - h.nx * 0.5 + -s.vz / sp * w * 0.5, dz = s.vz / sp - h.nz * 0.5 + s.vx / sp * w * 0.5; const l = Math.hypot(dx, dz) || 1; t.dx = dx / l; t.dz = dz / l; t.v = 0.5 + v * 0.11; t.on = caught(t); live.add(t); down++;
    const k = s.tank ? 1 - Math.min(0.2, 0.014 * t.s * (t.big ? 3 : 1) / Math.max(0.3, T.tank.weight)) : 1 - Math.min(0.5, 0.07 * t.s / rideOf(s).timber); s.vx *= k; s.vz *= k; s.pv += s.tank ? 0.02 : 0.12; on.snap(t, v); return true;
  }
  // the plow has reached the foot of one (c = its blade: carve.js). Over it goes, away from the truck, and about half of them come out of the ground, roots and all
  function plow(t, c) {
    if (t.down) return; const v = Math.max(2, c.v); if (t.shed) { crush(t, v); return; } const dx = t.x - c.x, dz = t.z - c.z, side = clampS((dx * c.cos - dz * c.sin) / c.half) * 0.45 + (Math.random() - 0.5) * 0.2, x = c.sin + c.cos * side, z = c.cos - c.sin * side, l = Math.hypot(x, z) || 1;
    Object.assign(t, { down: true, hit: false, on: null, lean: Math.max(0.06, t.tilt || 0), v: 0.55 + v * 0.1, dx: x / l, dz: z / l, ox: 0, oz: 0, roots: !t.baked && Math.random() < 0.5 }); live.add(t); hung.delete(t); down++; on.snap(t, v); if (t.roots) rooted.add(t);
  }
  const clampS = (v) => (v < -1 ? -1 : v > 1 ? 1 : v), rooted = new Set();
  // and whatever is lying in front of the blade, this one or any other, slides along in front of it until it goes off one end
  function push(c) {
    if (!(c.v > 0.2)) return 0; let n = 0; for (const t of trees) {
      if (!t.down || t.shed) continue; const X = t.x + (t.ox || 0), Z = t.z + (t.oz || 0), dx = X - c.x, dz = Z - c.z; if (dx > 13 || dx < -13 || dz > 13 || dz < -13) continue; const flat = clampS((t.lean || 0) / 1.2), long = 4.6 * t.s * flat; let need = 0, at = 0;
      for (let k = 0; k < 4; k++) { const u = long * k / 3, x = dx + (t.dx || 0) * u, z = dz + (t.dz || 0) * u, lx = x * c.cos - z * c.sin, lz = x * c.sin + z * c.cos; if (Math.abs(lx) > c.half + 0.1) continue; const f = c.front + c.wing(lx) + 0.2 - lz; if (f > 0 && f < 2.4 && f > need) { need = f; at = lx; } }
      if (!need) continue; const mid = (dx + (t.dx || 0) * long * 0.5) * c.cos - (dz + (t.dz || 0) * long * 0.5) * c.sin, s = Math.sign(mid) || Math.sign(at) || 1, w = s * need * (0.35 + 0.05 * Math.hypot(t.ox || 0, t.oz || 0)); t.ox = (t.ox || 0) + c.sin * need + c.cos * w; t.oz = (t.oz || 0) + c.cos * need - c.sin * w; if (t.on) { t.on = null; if (hung.delete(t)) { t.v = 0.5; live.add(t); } } tilting.delete(t);
      // (it swings round as it goes, to lie along the way the blade is sending it)
      const tx = c.sin * 0.75 + c.cos * s * 0.66, tz = c.cos * 0.75 - c.sin * s * 0.66, e = Math.min(1, need * 0.16), ax2 = (t.dx || 0) + (tx - (t.dx || 0)) * e, az2 = (t.dz || 0) + (tz - (t.dz || 0)) * e, l = Math.hypot(ax2, az2) || 1; t.dx = ax2 / l; t.dz = az2 / l; draw(t); n += t.s * (t.big ? 2.5 : 1);
    } return n;
  }
  const crush = (t, v) => { t.down = true; t.lean = 0.02; t.v = 0; live.add(t); on.crush(t, v); };
  // the edge of a tornado's path: still standing, but it leans now. And one that was nearer: its leaves and most of its branches are gone
  const tilting = new Set(), rising = new Set();
  return {
    tilt(t, dx, dz, lean) { if (t.down || t.shed || t.fixed) return; Object.assign(t, { dx, dz, tilt: lean }); tilting.add(t); }, strip(t) { if (t.fixed) return; if (t.down || t.shed || t.baked) { t.bare = !t.baked && !t.shed; return; } t.bare = true; draw(t); },
    laid: (t) => draw(t),          // (one that is drawn anew while it is lying down: countyview.js)
    hit, trees, plow, push, rooted,
    // the tornado (storm.js). quiet = too far off, or one of too many, to say so
    blow(t, dx, dz, quiet) { if (t.down || t.fixed) return; if (t.shed) { crush(t, 9); return; } Object.assign(t, { dx, dz, down: true, hit: quiet, lean: Math.max(0.06, t.lean || 0), v: 1.2 + Math.random() }); t.on = quiet ? null : caught(t); live.add(t); down++; if (!quiet) on.snap(t, 9); },
    // a shell went off at x, z (y = how high): the ones close by go over, away from it
    blast(x, z, R, nx, nz, y) { for (const t of trees) { if (t.down || t.fixed) continue; const dx = t.x - x, dz = t.z - z, l = Math.hypot(dx, dz); if (l > R * (t.shed ? 1.15 : t.big ? 0.7 : 1) || y > heightAt(t.x, t.z) + 7) continue; if (t.shed) { crush(t, 9); continue; } const ux = dx / (l + 0.3) + nx * 0.6, uz = dz / (l + 0.3) + nz * 0.6, m = Math.hypot(ux, uz) || 1; t.dx = ux / m; t.dz = uz / m; t.down = true; t.lean = 0.08; t.v = 1.3 + 1.2 * (1 - l / R); t.on = caught(t); live.add(t); down++; on.snap(t, 10, true); } },
    // the beavers' own (beavers.js): over it goes, dx dz the way. clear = nothing catches it. And one stood up again on its own
    fell(t, dx, dz, clear) { if (t.down) return; Object.assign(t, { dx, dz, down: true, hit: false, lean: 0.05, v: 0.3 }); t.on = clear ? null : caught(t); live.add(t); }, stand(t) { live.delete(t); hung.delete(t); Object.assign(t, { down: false, hit: false, bare: false, tilt: 0, on: null, lean: 0, v: 0, dx: 0, dz: 0, ox: 0, oz: 0 }); rooted.delete(t); draw(t); },
    // up it comes again on its own foot, past straight and back (putback.js). false = there is nothing wrong with it
    rise(t, wait = 0) { if (!(t.down || t.tilt || t.bare) || rising.has(t)) return false; live.delete(t); hung.delete(t); tilting.delete(t); t.on = null; t.bare = false; t.ox0 = t.ox || 0; t.oz0 = t.oz || 0; rooted.delete(t); t.r0 = t.lean || 0; t.rt = -wait; rising.add(t); return true; },
    get down() { return down; }, get moving() { return live.size; },
    get hung() { return hung.size; },
    update(dt) {
      for (const t of rising) { t.rt += dt / 0.65; if (t.rt < 0) continue; const k = Math.min(1, t.rt), e = 1 - Math.exp(-5.5 * k) * Math.cos(k * 9); t.lean = t.shed ? Math.max(0, t.r0 * (1 - k * k * (3 - 2 * k))) : t.r0 * (1 - e); if (t.ox0 || t.oz0) { const u = k * k * (3 - 2 * k); t.ox = t.ox0 * (1 - u); t.oz = t.oz0 * (1 - u); } if (k >= 1) { rising.delete(t); if (t.down) down = Math.max(0, down - 1); t.down = t.hit = false; t.tilt = t.lean = t.v = t.dx = t.dz = t.ox = t.oz = t.ox0 = t.oz0 = 0; } draw(t); }
      for (const t of tilting) { if (t.down) { tilting.delete(t); continue; } t.lean = (t.lean || 0) + (t.tilt - (t.lean || 0)) * Math.min(1, dt * 2.5); if (t.tilt - t.lean < 0.006) { t.lean = t.tilt; tilting.delete(t); } draw(t); }
      // one that is leaning on another groans, and comes the rest of the way down when its neighbour goes, or something big drives under it
      for (const t of hung) { t.hang += dt; if (t.hang > 0.9 && !t.groaned) { t.groaned = true; on.lean?.(t); } const x = d.x - t.x - (t.ox || 0), z = d.z - t.z - (t.oz || 0), a = x * t.dx + z * t.dz, under = d.big && t.hang > 0.7 && a > -1 && a < 7 * t.s && Math.abs(x * t.dz - z * t.dx) < 2; if (t.on.down || under) { hung.delete(t); t.on = null; t.v = 0.4; live.add(t); } }
      for (const t of live) {
        if (t.shed) { t.v += 9 * dt; t.lean = Math.min(1, t.lean + t.v * dt); draw(t); if (t.lean >= 1) live.delete(t); continue; }
        const X = t.x + (t.ox || 0), Z = t.z + (t.oz || 0), flat = 1.45 + Math.atan2(heightAt(X, Z) - heightAt(X + t.dx * 4, Z + t.dz * 4), 4); t.v += 6.5 * Math.sin(Math.min(1.5, t.lean + 0.12)) * dt; t.lean += t.v * dt;
        if (t.on) { if (t.on.down) t.on = null; else if (t.lean >= LEAN) { t.lean = LEAN; draw(t); live.delete(t); t.hang = 0; t.groaned = false; hung.add(t); continue; } }
        if (t.lean >= flat) { t.lean = flat; if (t.v > 1.1) { if (!t.hit) on.thump(t, Math.min(1, t.v / 4)); t.hit = true; t.v *= -0.16; } else live.delete(t); } draw(t);
      }
    },
    restore(where) { if (where) { for (const t of trees) if ((t.down || t.tilt || t.bare) && where(t.x, t.z)) { live.delete(t); hung.delete(t); rising.delete(t); if (t.down) down = Math.max(0, down - 1); t.down = t.hit = t.bare = false; t.on = null; t.tilt = t.lean = t.v = t.dx = t.dz = t.ox = t.oz = 0; rooted.delete(t); tilting.delete(t); draw(t); } return; } tilting.clear(); rising.clear(); rooted.clear(); for (const t of trees) if (t.down || t.tilt || t.bare) { t.down = t.hit = t.bare = false; t.tilt = 0; t.on = null; t.lean = t.v = t.dx = t.dz = t.ox = t.oz = 0; draw(t); } live.clear(); hung.clear(); down = 0; },
  };
}
