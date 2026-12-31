// Go-kart test: what a donut leaves: a round rut with the earth thrown up outside it, or on something hard two black rings.
// They stay until REBUILD. Like the tank's craters they lie on the ground and are lit as if they were dug into it.
import * as THREE from 'three';
import { AX, AZ } from './truck.js';
import { bedOf } from './truckdrive.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, soil = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const LOOK = { mud: [soil('#3d2614'), 0.24, 1], dirt: [soil('#6e4526'), 0.2, 0.95], grass: [soil('#6b4a29'), 0.17, 1] }, HUB = Math.hypot(AX, AZ);
// across the rut, from the middle out: [where (0 = inner edge of the wheels' path, 1 = outer), how high, how light, which way it leans, how much of it there is]
const RING = [[-0.32, 0.012, 1, 0, 0], [-0.1, 0.075, 1.1, -0.5, 0.75], [0.05, 0.03, 0.62, -0.9, 1], [0.28, 0.018, 0.5, 0, 1], [0.5, 0.05, 0.72, 0, 1], [0.72, 0.018, 0.48, 0, 1], [0.95, 0.05, 0.7, -1.2, 1], [1.13, 1, 1.2, 0.1, 1], [1.33, 0.5, 1.02, 1.0, 0.85], [1.62, 0.012, 0.9, 0.4, 0]];
export function buildRuts(scene, { phone, W }) {
  const MANY = phone ? 9 : 18, SEG = phone ? 44 : 72, RN = RING.length, CV = RN * (SEG + 1), pos = new Float32Array(MANY * CV * 3), nor = new Float32Array(MANY * CV * 3), col = new Float32Array(MANY * CV * 4), g = new THREE.BufferGeometry(), at = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }, aP = at('position', pos, 3), aN = at('normal', nor, 3), aC = at('color', col, 4);
  { const ix = []; for (let c = 0; c < MANY; c++) for (let r = 0; r < RN - 1; r++) for (let s = 0; s < SEG; s++) { const a = c * CV + r * (SEG + 1) + s, b = a + SEG + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(ix); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; }
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.visible = false; scene.add(mesh);
  // black rubber: short strips, laid end to end
  const ST = phone ? 1500 : 3600, sp = new Float32Array(ST * 12), sc = new Float32Array(ST * 16), sg = new THREE.BufferGeometry(), sP = new THREE.BufferAttribute(sp, 3), sC = new THREE.BufferAttribute(sc, 4); { const ix = new Uint16Array(ST * 6); for (let i = 0; i < ST; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); sP.setUsage(THREE.DynamicDrawUsage); sC.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('position', sP); sg.setAttribute('color', sC); sg.setIndex(new THREE.BufferAttribute(ix, 1)); }
  const strips = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); strips.frustumCulled = false; strips.renderOrder = 1; strips.visible = false; scene.add(strips);
  const list = [], owner = new Array(ST).fill(null), pen = [null, null, null, null]; let next = 0, sn = 0, cur = null, redraw = 0;

  function draw(o) {                                        // the ring: where the wheels went, as deep as it has got so far
    const [C, high, much] = LOOK[o.kind], r0 = Math.max(0.35, HUB - o.r - 0.6), r1 = HUB + o.r + 0.62, c = o.i;
    for (let r = 0; r < RN; r++) for (let s = 0; s <= SEG; s++) {
      const [f, h, l, lean, al] = RING[r], a = s / SEG * TAU, j = s % SEG, wob = 1 + 0.035 * Math.sin(a * 3 + o.ph) + 0.03 * Math.sin(a * 7 + o.ph * 2.3), q = (r0 + (r1 - r0) * f) * wob, x = o.x + Math.cos(a) * q, z = o.z + Math.sin(a) * q, v = (c * CV + r * (SEG + 1) + s), lump = r > 5 && r < RN - 1 ? 0.5 + ((j * 13 + r * 5) % 7) / 7 : 1, k = o.deep[j], up = h > 0.4 ? h * high * lump * k : h * k + 0.012;
      pos[v * 3] = x; pos[v * 3 + 1] = W.heightAt(x, z) + 0.02 + up; pos[v * 3 + 2] = z; const n = Math.hypot(1, lean); nor[v * 3] = Math.cos(a) * lean / n; nor[v * 3 + 1] = 1 / n; nor[v * 3 + 2] = Math.sin(a) * lean / n; const t = l * (0.86 + ((j * 11 + r * 3) % 6) * 0.05); col[v * 4] = C[0] * t; col[v * 4 + 1] = C[1] * t; col[v * 4 + 2] = C[2] * t; col[v * 4 + 3] = al * much * Math.min(1, k * 1.5);
    }
    aP.needsUpdate = aN.needsUpdate = aC.needsUpdate = true; mesh.visible = true;
  }
  const wipe = (o) => { if (o.i >= 0) { col.fill(0, o.i * CV * 4, (o.i + 1) * CV * 4); aC.needsUpdate = true; } else { owner.forEach((q, i) => { if (q === o) { owner[i] = null; sc.fill(0, i * 16, i * 16 + 16); } }); sC.needsUpdate = true; } };
  function strip(k, q, w) {
    const p = pen[k]; if (!p) { pen[k] = { x: q.x, z: q.z, e: null }; return; } const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); if (l < 0.32) return; if (l > 3) { pen[k] = { x: q.x, z: q.z, e: null }; return; }
    const nx = -dz / l * w / 2, nz = dx / l * w / 2, e = [q.x + nx, q.z + nz, q.x - nx, q.z - nz], s = p.e || [p.x + nx, p.z + nz, p.x - nx, p.z - nz], i = sn; sn = (sn + 1) % ST; owner[i] = cur; const [C, A] = bedOf(W.surfAt(q.x, q.z), W.wet?.(q.x, q.z) || 0) === 'pavement' ? [[0.012, 0.011, 0.011], 0.42] : [LOOK.grass[0], 0.62]; [[s[0], s[1]], [s[2], s[3]], [e[0], e[1]], [e[2], e[3]]].forEach(([x, z], j) => { const o = i * 4 + j; sp[o * 3] = x; sp[o * 3 + 1] = W.heightAt(x, z) + 0.034; sp[o * 3 + 2] = z; sc.set(C, o * 4); sc[o * 4 + 3] = A; }); pen[k] = { x: q.x, z: q.z, e }; sP.needsUpdate = sC.needsUpdate = true; strips.visible = true;
  }
  return {
    list, mesh, strips,
    // d = the truck; wide = how wide its tracks are
    update(d, dt, wide) {
      const on = d.stunts && d.donut > 0.4 && !d.leaving && !d.air; if (!on) { if (cur?.i >= 0) draw(cur); cur = null; pen.fill(null); return; }
      const kind = bedOf(W.surfAt(d.x, d.z), W.wet?.(d.x, d.z) || 0);
      if (!cur) { cur = { i: -1, kind, x: d.x, z: d.z, r: 0.6, turn: 0, ph: Math.random() * 9, deep: new Float32Array(SEG), n: 0, sx: 0, sz: 0 }; if (kind !== 'pavement') { const near = list.find((o) => o.kind === kind && Math.hypot(o.x - d.x, o.z - d.z) < 1.6); if (near) { cur = near; near.turn = Math.max(1, near.turn); } else { cur.i = next; next = (next + 1) % MANY; const old = list.findIndex((o) => o.i === cur.i); if (old >= 0) list.splice(old, 1); wipe(cur); list.push(cur); } } else list.push(cur); redraw = 0; }
      cur.turn += Math.abs(d.w) * dt / TAU;
      if (cur.i < 0) { if (cur.turn < 4) d.wheel.forEach((q, k) => { if (q.hit && !q.car) strip(k, q, wide); else pen[k] = null; }); return; }
      // the middle of it: where the truck has been on average, until it has been round once and a bit
      if (cur.turn < 1.6) { cur.n++; cur.sx += d.x; cur.sz += d.z; const mx = cur.sx / cur.n, mz = cur.sz / cur.n, e = cur.n > 20 ? 1 - Math.exp(-3 * dt) : 1; cur.x += (mx - cur.x) * e; cur.z += (mz - cur.z) * e; cur.r += (clamp(Math.hypot(d.x - cur.x, d.z - cur.z), 0.3, 1.9) - cur.r) * (1 - Math.exp(-2 * dt)); }
      for (const q of d.wheel) { if (!q.hit) continue; const a = Math.atan2(q.z - cur.z, q.x - cur.x) / TAU * SEG; for (let k = -3; k <= 3; k++) { const j = ((Math.round(a) + k) % SEG + SEG) % SEG; cur.deep[j] = Math.min(1, cur.deep[j] + dt * (3.4 - Math.abs(k) * 0.6)); } }
      if ((redraw -= dt) <= 0) { redraw = 0.05; draw(cur); }
    },
    // REBUILD puts it back
    restore(where) { let n = 0; for (let i = list.length - 1; i >= 0; i--) if (where(list[i].x, list[i].z)) { wipe(list[i]); list.splice(i, 1); n++; } return n; },
  };
}
