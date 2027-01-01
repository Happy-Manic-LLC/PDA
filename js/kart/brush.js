// Go-kart test: everything green that you go through instead of into. The hedges round the neighborhood, the bushes in front of the
// houses, and the hay in the fields. The kart pushes through: leaves and twigs fly, it slows down a little, and the bush leans over
// and comes back up slowly. The truck and the tank flatten what they drive over, and it stays flat until REBUILD. (The bushes and
// the tangle in the woods are northview.js's own; they do the same.)
import * as THREE from 'three';
import * as W from './world.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), rnd = (k = 1) => (Math.random() * 2 - 1) * k, CELL = 8, STEP = 2;

export function buildBrush(scene, { phone, mat, hedges, hay, fx, sound, on }) {
  const root = new THREE.Group(); scene.add(root); const list = [], grid = new Map(), groups = new Map(), C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), A = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const put = (o) => { list.push(o); const k = `${Math.floor(o.x / CELL)} ${Math.floor(o.z / CELL)}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); const g = `${o.kind} ${Math.floor(o.x / 90)} ${Math.floor(o.z / 90)}`; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(o); return o; };
  // a hedge, two metres at a time (solid = the edge of the world: nothing goes through that one)
  for (const h of hedges) { const w = h.x1 - h.x0, d = h.z1 - h.z0, along = w > d, n = Math.max(1, Math.round(Math.max(w, d) / STEP)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = along ? h.x0 + w * t : (h.x0 + h.x1) / 2, z = along ? (h.z0 + h.z1) / 2 : h.z0 + d * t; put({ kind: 'hedge', x, z, y: W.heightAt(x, z), hx: (along ? w / n : w) / 2, hz: (along ? d : d / n) / 2, h: (h.h || 2.45) * (0.93 + R() * 0.16), c: 0.82 + R() * 0.34, solid: !!h.solid }); } }
  for (const o of hay) { const c = W.circleCollider(o.x, o.z, 0.95, 'hay', o.y + 1.7); c.g = o; Object.assign(o, { kind: 'hay', hx: 0.9, hz: 0.9, h: 1.8, c: 1, gone: false }); put(o); }
  // the shapes: a box somebody has been at with the shears, and a round bale
  const box = (() => { const g = new THREE.BoxGeometry(2, 1, 2, 2, 2, 2), p = g.attributes.position, c = new Float32Array(p.count * 3); g.translate(0, 0.5, 0); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.sin(x * 7.1 + z * 3.3 + y * 5.7) * 0.5 + Math.sin(z * 9.7 - y * 4.1) * 0.5; p.setXYZ(i, x * (1.02 + (y > 0.9 ? -0.08 : 0.03) + q * 0.05), y * (1 + (y > 0.9 ? q * 0.07 : 0)), z * (1.02 + (y > 0.9 ? -0.1 : 0.04) + q * 0.07)); const k = 0.66 + y * 0.4 + q * 0.12; C.set('#558433').multiplyScalar(k); c.set([C.r, C.g, C.b], i * 3); } const f = g.toNonIndexed(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const h = g.toNonIndexed(); f.dispose(); h.computeVertexNormals(); return h; })();
  const bale = (() => { const g = new THREE.CylinderGeometry(0.9, 0.9, 1.5, 14).rotateX(Math.PI / 2).translate(0, 0.9, 0).toNonIndexed(), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C.set('#d8bd6a').multiplyScalar(0.9 + 0.14 * Math.sin(i * 2.3)); c.set([C.r, C.g, C.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; })();
  for (const l of groups.values()) { const im = new THREE.InstancedMesh(l[0].kind === 'hay' ? bale : box, mat, l.length); im.receiveShadow = true; im.castShadow = !phone; l.forEach((o, i) => { o.im = im; o.i = i; im.setColorAt(i, C.setScalar(o.c)); }); root.add(im); im.userData.r = 0; }
  const reset = (o) => { o.flat = false; o.gone = false; o.push = 0; o.v = 0; o.ux = o.uz = 0; draw(o); };
  function draw(o) {
    if (o.kind === 'hay') { const f = o.gone ? 0.2 : 1; M.compose(P.set(o.x, o.y - 0.02, o.z), Q.setFromAxisAngle(UP, o.yaw), S.set(o.gone ? 1.7 : 1, f, o.gone ? 1.5 : 1)); }
    else { const k = o.flat ? 0.14 : 1 - 0.34 * o.push, a = o.flat ? 0 : 0.6 * o.push; Q.setFromAxisAngle(A.set(o.uz, 0, -o.ux).lengthSq() > 0.01 ? A.normalize() : UP, a); M.compose(P.set(o.x, o.y - 0.12, o.z), Q, S.set(o.hx * (o.flat ? 1.12 : 1), o.h * k, o.hz * (o.flat ? 1.35 : 1))); }
    o.im.setMatrixAt(o.i, M); o.im.instanceMatrix.needsUpdate = true;
  }
  list.forEach(reset); for (const m of root.children) { m.computeBoundingSphere(); m.userData.r = m.boundingSphere.radius; } void Q2;

  let time = 0; const live = new Set(), about = (x, z, r, fn) => { for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const o of grid.get(`${i} ${j}`) || []) fn(o); };
  // leaves, twigs and a noise. (x, z: where it brushes past; v: how fast)
  let said = 0; function stir(x, y, z, s, v, hard, hedge) { fx.leaves(x, y + 0.7, z, s.vx * 0.35, s.vz * 0.35, hard ? 14 : 3 + Math.round(v * 0.7)); if (time > said) { said = time + (hard ? 0.14 : 0.2); if (!(hedge && s === on.me())) on.as(s, () => sound.bush(v)); } }
  function flatten(o, s, v) { if (o.flat || o.solid) return; o.flat = true; o.push = 0; live.delete(o); draw(o); stir(o.x, o.y + 0.6, o.z, s, v, true, o.kind === 'hedge'); if (s === on.me()) on.flat(o, s); }
  function bale1(o, s, v) { if (o.gone) return; o.gone = true; draw(o); fx.leaves(o.x, o.y + 1, o.z, (s?.vx || 0) * 0.5, (s?.vz || 0) * 0.5, phone ? 16 : 40); fx.plaster?.(o.x, o.z, (s?.vx || 0) * 0.4, (s?.vz || 0) * 0.4, 5, false); if (s && !s.gale) on.as(s, () => { sound.bush(Math.max(6, v), { only: false }); sound.v8?.thud?.(clamp(v / 14)); }); }
  const softs = W.softs.filter((o) => o.kind === 'bush');
  const api = {
    list, live, root, stir,
    // a hull against a bale: it bursts. The kart has to be going a bit
    ram(o, h, s) { const v = -(s.vx * h.nx + s.vz * h.nz) + Math.abs(s.w || 0); if (o.gone) return true; if (v < (s.big ? 0.8 : 4.5)) return false; bale1(o, s, v); const k = s.big ? 0.985 : 0.72; s.vx *= k; s.vz *= k; return true; },
    blast(x, z, r) { about(x, z, r + 1.5, (o) => { if (Math.hypot(o.x - x, o.z - z) > r + 1) return; const s = { vx: (o.x - x) * 2, vz: (o.z - z) * 2, shell: true }; if (o.kind === 'hay') bale1(o, s, 9); else flatten(o, s, 9); }); },
    // a tornado: EF2 and up lays the hedges flat, any of them takes the bales
    blow(x, z, r, force) { let n = 0; about(x, z, r, (o) => { if (n > 3 || o.flat || o.gone || o.solid || Math.hypot(o.x - x, o.z - z) > r || Math.random() > 0.1) return; n++; const s = { vx: rnd(9), vz: rnd(9), gale: true }; if (o.kind === 'hay') bale1(o, s, 12); else if (force > 1.6) flatten(o, s, 12); }); },
    update(dt, who, cam, far) {
      time += dt; for (const m of root.children) { const c = m.boundingSphere.center; m.visible = Math.hypot(c.x - cam.x, c.z - cam.z) - m.userData.r < far; }
      for (const s of who) {
        const v = s.speed; if (v < (s.plow ? 0.25 : 0.6)) continue; const sn = Math.sin(s.yaw), cs = Math.cos(s.yaw), hl = s.tank ? 4.9 : s.plow ? s.plow.front + 0.3 : s.big ? 2.7 : 0.9, hw = s.tank ? 2.35 : s.plow ? s.plow.half : s.big ? 1.65 : 0.55, mine = s === on.me(); let deep = 0, green = 0;
        about(s.x, s.z, hl + 2, (o) => {
          if (mine && o.kind === 'hedge' && !(green >= 1) && !s.air) { const ex = o.x - s.x, ez = o.z - s.z, r = Math.min(o.hx, o.hz) * 0.8; if (Math.abs(ex) < o.hx + hl && Math.abs(ez) < o.hz + hl && Math.abs(ex * sn + ez * cs) < hl + r && Math.abs(ex * cs - ez * sn) < hw + r + 0.35 && s.y < o.y + o.h * 0.8) green = o.flat ? Math.max(green, 0.55) : 1; }          // (in it, or along it: the loop)
          if (o.kind === 'hay' || o.solid) return; const dx = o.x - s.x, dz = o.z - s.z, r = Math.min(o.hx, o.hz) * 0.8, u = Math.abs(dx * sn + dz * cs), w = Math.abs(dx * cs - dz * sn); if (o.flat || s.y > o.y + o.h * 0.8 || Math.abs(dx) > o.hx + hl || Math.abs(dz) > o.hz + hl || u > hl + r + 0.2 || w > hw + r + 0.2) return;
          if (s.big) { flatten(o, s, v); return; } deep = 1; o.ux = s.vx / v; o.uz = s.vz / v; if (o.push < 0.5) stir(s.x + o.ux * 0.6, s.y, s.z + o.uz * 0.6, s, v, v > 5, o.kind === 'hedge'); o.push = Math.min(1, Math.max(o.push, 0.35 + v / 14)); o.held = time + 0.08; live.add(o); });
        // the low ones by the houses are meshes of their own (world.js): the big two flatten them there
        if (!s.big && !s.air) for (const o of softs) { if (o.flat) continue; const m = o.half || 0, x = clamp(s.x, o.x - m, o.x + m), dx = s.x - x, dz = s.z - o.z; if (dx * dx + dz * dz > 1.1) continue; deep = 1; if (!(o.dip > 0.4)) stir(x, s.y, o.z, s, v, v > 5); o.dip = Math.min(1, 0.4 + v / 12); live.add(o); }
        if (deep) { const k = Math.exp(-1.5 * dt); s.vx *= k; s.vz *= k; if (Math.random() < dt * v * 1.5) fx.leaves(s.x, s.y + 0.5, s.z, s.vx * 0.3, s.vz * 0.3, 2); on.in?.(s, v); }
        if (green) sound.hedge(green, v);
      }
      // back up, slowly
      for (const o of live) { if (o.kind === 'bush') { o.dip = Math.max(0, o.dip - dt * 0.6); if (!o.flat) o.mesh.scale.y = 1 - 0.45 * o.dip; if (o.dip <= 0) live.delete(o); continue; } if (o.held > time) { draw(o); continue; } o.push = Math.max(0, o.push - dt * 0.42); draw(o); if (o.push <= 0) live.delete(o); }
    },
    spring(where) { let n = 0; for (const o of list) if ((o.flat || o.gone) && where(o.x, o.z)) { reset(o); if (o.kind === 'hedge') { o.push = 1; o.ux = rnd(); o.uz = rnd(); o.held = 0; live.add(o); draw(o); } n++; } return n; },
    restore(where) { let n = 0; for (const o of list) if ((o.flat || o.gone) && (!where || where(o.x, o.z))) { reset(o); n++; } return n; },
  };
  return api;
}
