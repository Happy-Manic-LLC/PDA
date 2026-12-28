// Go-kart test: DIOKO-KRUSHER is pleased whenever all his wheels are off the ground, and lets everybody know: balloons (the
// main game's own, assets/img/movers/balloons.webp) that float up and drift away, and pink, blue and gold confetti that
// flutters down and lies about for a bit. burst(size): 1 is a decent jump.
import * as THREE from 'three';

const COL = ['#ff4fa0', '#ff7cc0', '#2f7de0', '#56b4ff', '#ffc81e', '#ffe07a'].map((c) => new THREE.Color(c)), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
export async function buildParty(scene, { phone, heightAt }) {
  const map = await fetch('assets/img/movers/balloons.json').then((q) => q.json()), tex = await new THREE.TextureLoader().loadAsync(`assets/img/movers/${map.file}`); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const NB = phone ? 26 : 56, NC = phone ? 260 : 700;
  // balloons: pictures that face the camera, with a bit of string under each
  const g = new THREE.BufferGeometry(), pos = new Float32Array(NB * 12), uv = new Float32Array(NB * 8), idx = []; for (let i = 0; i < NB; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); const aP = new THREE.BufferAttribute(pos, 3), aU = new THREE.BufferAttribute(uv, 2); g.setAttribute('position', aP); g.setAttribute('uv', aU); g.setIndex(idx);
  const skin = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide })); skin.frustumCulled = false; skin.visible = false; scene.add(skin);
  const S = 5, sg = new THREE.BufferGeometry(), sp = new Float32Array(NB * S * 6), aS = new THREE.BufferAttribute(sp, 3); sg.setAttribute('position', aS); const string = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: '#efe8d8', transparent: true, opacity: 0.75 })); string.frustumCulled = false; string.visible = false; scene.add(string);
  const B = Array.from({ length: NB }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 0, r: 0, c: null, p: 0, lean: 0 }));
  // confetti: little bits of paper that turn over as they fall
  const paper = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.11), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NC); paper.frustumCulled = false; paper.instanceMatrix.setUsage(THREE.DynamicDrawUsage); paper.visible = false; for (let i = 0; i < NC; i++) paper.setColorAt(i, COL[i % COL.length]); scene.add(paper);
  const C = Array.from({ length: NC }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 0, a: 0, b: 0, wa: 0, wb: 0, p: 0, s: 1, floor: 0, down: false }));
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), k = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(); let nb = 0, nc = 0, liveB = 0, liveC = 0, wind = 0;
  function burst(x, y, z, vx, vz, size, busy = 0) {
    const s = clamp(size, 0.2, 2), few = 1 - 0.6 * clamp(busy), b = Math.round((3 + 10 * s) * (phone ? 0.6 : 1) * few), c = Math.round((50 + 170 * s) * (phone ? 0.5 : 1) * few);
    for (let i = 0; i < b; i++) { const o = B[nb = (nb + 1) % NB], a = Math.random() * 6.283, w = rnd(0.6, 2.6 + s); Object.assign(o, { on: true, x: x + Math.cos(a) * 0.8, y: y + rnd(0, 1.2), z: z + Math.sin(a) * 0.8, vx: vx * 0.45 + Math.cos(a) * w, vy: rnd(1.5, 4.5), vz: vz * 0.45 + Math.sin(a) * w, t: -Math.random() * 0.15, life: rnd(8, 12), r: rnd(0.36, 0.52), c: map.colors[map.order[(Math.random() * map.order.length) | 0]], p: Math.random() * 6.283, lean: 0 }); }
    for (let i = 0; i < c; i++) { const o = C[nc = (nc + 1) % NC], a = Math.random() * 6.283, w = Math.random() ** 0.6 * (3.5 + 3 * s); Object.assign(o, { on: true, x, y: y + Math.random() * 0.8, z, vx: vx * 0.6 + Math.cos(a) * w, vy: rnd(3, 7.5 + 2.5 * s), vz: vz * 0.6 + Math.sin(a) * w, t: 0, life: rnd(5, 8), a: Math.random() * 6, b: Math.random() * 6, wa: rnd(-11, 11), wb: rnd(-9, 9), p: Math.random() * 6.283, s: rnd(0.8, 1.5), floor: -999, down: false }); }
    liveB = liveC = 1;
  }
  return {
    burst, get alive() { return [B.filter((o) => o.on).length, C.filter((o) => o.on).length]; }, clear() { for (const o of B) o.on = false; for (const o of C) o.on = false; liveB = liveC = 1; },
    update(dt, cam) {
      if (!liveB && !liveC) return; wind += dt; const wx = 0.9 + 0.4 * Math.sin(wind * 0.3), wz = -0.5 + 0.4 * Math.sin(wind * 0.23 + 1); right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1).lerp(v.set(0, 1, 0), 0.6).normalize();
      liveB = 0; for (let i = 0; i < NB; i++) {
        const o = B[i], P = i * 12, U = i * 8; if (!o.on) { if (pos[P + 1] !== -999) { for (let j = 0; j < 12; j++) pos[P + j] = -999; for (let j = 0; j < S * 6; j++) sp[i * S * 6 + j] = -999; } continue; }
        liveB++; o.t += dt; if (o.t > o.life) { o.on = false; } const d = Math.exp(-1.5 * dt); o.vx = wx + (o.vx - wx) * d; o.vz = wz + (o.vz - wz) * d; o.vy = 2.0 + (o.vy - 2.0) * d; const sway = Math.sin(o.t * 1.9 + o.p); o.x += (o.vx + sway * 0.35) * dt; o.y += o.vy * dt; o.z += (o.vz + Math.cos(o.t * 1.6 + o.p) * 0.35) * dt; o.lean = sway * 0.14;
        // (it blows up out of nothing, and is gone into the distance at the end)
        const r = o.r * clamp((o.t + 0.02) / 0.22) * clamp((o.life - o.t) / 1.4), [l, t, w, h] = o.c.at, cl = Math.cos(o.lean), sl = Math.sin(o.lean); let j = 0; for (const [cx, cy] of [[l, t], [l + w, t], [l + w, t + h], [l, t + h]]) { const a = (cx * cl + cy * sl) * r, b = (cx * sl - cy * cl) * r; pos[P + j] = o.x + right.x * a + up.x * b; pos[P + j + 1] = o.y + right.y * a + up.y * b; pos[P + j + 2] = o.z + right.z * a + up.z * b; j += 3; }
        const u0 = o.c.x / map.w, u1 = (o.c.x + o.c.w) / map.w, v0 = 1 - o.c.y / map.h, v1 = 1 - (o.c.y + o.c.h) / map.h; uv.set([u0, v0, u1, v0, u1, v1, u0, v1], U);
        const ky = -o.c.knot[1] * r, kx = o.c.knot[1] * sl * r; for (let n = 0; n < S; n++) for (const f of [0, 1]) { const m = (n + f) / S, bend = Math.sin(m * 4 + o.t * 2.4 + o.p) * 0.12 * m - o.vx * 0.05 * m, Q = i * S * 6 + n * 6 + f * 3; sp[Q] = o.x + right.x * kx * (1 - m * 0.4) + bend; sp[Q + 1] = o.y + ky - m * 1.5 * r / 0.45; sp[Q + 2] = o.z + right.z * kx * (1 - m * 0.4) + bend * 0.6; }
      }
      skin.visible = string.visible = liveB > 0; aP.needsUpdate = aU.needsUpdate = aS.needsUpdate = true;
      liveC = 0; let n = 0; for (const o of C) {
        if (!o.on) continue; o.t += dt; if (o.t > o.life) { o.on = false; continue; } liveC++;
        if (!o.down) { const d = Math.exp(-2.6 * dt); o.vx = wx * 0.6 + (o.vx - wx * 0.6) * d; o.vz = wz * 0.6 + (o.vz - wz * 0.6) * d; o.vy += (-1.5 - o.vy) * (1 - Math.exp((o.vy > 0 ? -2.4 : -3) * dt)); o.x += (o.vx + Math.sin(o.t * 5 + o.p) * 0.9) * dt; o.z += (o.vz + Math.cos(o.t * 4.3 + o.p) * 0.9) * dt; o.y += o.vy * dt; o.a += o.wa * dt; o.b += o.wb * dt; if (o.vy < 0) { if (o.floor < -900 || (o.seen = (o.seen || 0) + 1) % 6 === 0) o.floor = heightAt(o.x, o.z) + 0.04; if (o.y < o.floor) { o.down = true; o.y = o.floor; o.a = Math.PI / 2; } } }
        const s = o.s * clamp((o.life - o.t) / 0.6); M.compose(v.set(o.x, o.y, o.z), q.setFromEuler(e.set(o.a, o.down ? 0 : o.b, o.down ? o.b : 0)), k.set(s, s, s)); paper.setMatrixAt(n, M); paper.setColorAt(n++, COL[(o.p * 97 | 0) % COL.length]);
      }
      paper.count = n; paper.visible = n > 0; if (n) { paper.instanceMatrix.needsUpdate = true; paper.instanceColor.needsUpdate = true; }
    },
  };
}
