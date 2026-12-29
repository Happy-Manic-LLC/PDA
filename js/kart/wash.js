// Go-kart test: where the mud comes off. A sprinkler on the neighbours' lawn, just outside the gate you come home through,
// and a row of water arches in each of the stadium's two tunnels, which come on when somebody drives up. The water is worked
// out on the graphics card from the clock alone, so it costs the game nothing. Drive through and it runs off you.
import * as THREE from 'three';
import { Parts, canvasTex, rng } from './mesh.js';
import { STREAK } from './clods.js';
import { AT } from './bowl.js';
import { DOOR, DOORS } from './arena.js';

export const SPRINKLER = { x: 30, z: 15.2, r: 6.6 }, ARCHES = [311, 315, 319, 323], HALF = 6.5, TOP = 6.7;          // (arches: the grounds' own metres)
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a) => (Math.random() - 0.5) * 2 * a, G = 9.8;

export function buildWash(scene, { T, phone, heightAt, clods, words, on }) {
  const r0 = rng(412), time = { value: 0 }, scale = { value: 500 }, cam = { value: new THREE.Vector3() };
  // jets: each drop leaves its nozzle (at), flies as thrown (go), and starts over. seed: when it starts, how long it lasts, how big. spin: the sprinkler's head
  const water = (l, o) => {
    const n = l.length, g = new THREE.BufferGeometry(), put = (name, k, f) => { const a = new Float32Array(n * k); l.forEach((q, i) => a.set(f(q), i * k)); g.setAttribute(name, new THREE.BufferAttribute(a, k)); };
    put('position', 3, (q) => q.at); put('aGo', 3, (q) => q.go); put('aSeed', 4, (q) => [r0(), q.life, q.size, q.mist ? 1 : 0]);
    const u = { uT: time, uScale: scale, uCam: cam, uOn: { value: 0 }, uFloor: { value: o.floor }, uSpin: { value: o.spin || 0 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute vec3 aGo; attribute vec4 aSeed; varying vec2 vW; varying vec4 vI; uniform float uT, uScale, uOn, uFloor, uSpin; uniform vec3 uCam; ${STREAK}
      void main() { float c = uT / aSeed.y + aSeed.x, age = fract(c) * aSeed.y; vec3 go = aGo; if (uSpin > 0.0) { float a = (uT - age) * uSpin, s = sin(a), k = cos(a); go = vec3(aGo.x * k + aGo.z * s, aGo.y, aGo.z * k - aGo.x * s); }
        float thin = aSeed.w > 0.5 ? 1.0 : 0.88; vec3 p = position + go * age * thin; p.y -= aSeed.w > 0.5 ? 0.0 : ${(G / 2).toFixed(1)} * age * age; vec3 v = go * thin - vec3(0.0, aSeed.w > 0.5 ? 0.0 : ${G.toFixed(1)} * age, 0.0); float size = aSeed.z * (aSeed.w > 0.5 ? 0.5 + 1.6 * age / aSeed.y : 1.0 + age * 0.5);
        vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; float z = max(0.3, -q.z); vec2 st = streak(v - uCam, size, aSeed.w > 0.5 ? 0.0 : 1.9, vW); float s = st.y * uScale / z, k = age / aSeed.y;
        float a = aSeed.w > 0.5 ? 0.13 * sin(k * 3.14159) * smoothstep(1.0, 4.0, z) : 0.62 * min(1.0, k * 14.0); if (aSeed.w < 0.5 && s < 1.7) { a *= max(0.3, s / 1.7); s = 1.7; } gl_PointSize = min(300.0, s); vI = vec4(a, st.x, aSeed.w, 0.0);
        if (p.y < uFloor || fract(aSeed.x * 37.7) > uOn) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `varying vec2 vW; varying vec4 vI; void main() { vec2 p = gl_PointCoord - 0.5; p.y = -p.y; p = vec2(dot(p, vW), dot(p, vec2(-vW.y, vW.x)) * vI.y) * 2.0; float d = length(p), a = vI.x * (vI.z > 0.5 ? (1.0 - d) * (1.0 - d * 0.4) : smoothstep(1.0, 0.45, d)); if (a < 0.012 || d > 1.0) discard; gl_FragColor = vec4(mix(vec3(0.72, 0.84, 0.9), vec3(0.97, 0.99, 1.0), smoothstep(0.7, 0.0, abs(p.y))), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const q = new THREE.Points(g, m); q.frustumCulled = false; q.renderOrder = 6; q.visible = false; scene.add(q); return { mesh: q, on: u.uOn };
  };
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 }), thing = (P, cast = true) => { const m = P.mesh ? P.mesh(solid) : new THREE.Mesh(P.bake(), solid); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
  // a wet patch: darker, a bit ragged
  const wetMap = canvasTex(256, 256, (g) => { for (let i = 0; i < 150; i++) { const a = r0() * 6.283, d = Math.sqrt(r0()) * 92, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = 12 + r0() * 24, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); } });
  const wet = (x, z, w, l, color, a) => { const g = new THREE.PlaneGeometry(w, l, 10, 6); g.rotateX(-Math.PI / 2); g.translate(x, 0, z); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)) + 0.022); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: wetMap, color, transparent: true, opacity: a, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = 1; scene.add(m); return m; };

  // ---------------------------------------------------------------- the sprinkler
  const S = SPRINKLER, sy = heightAt(S.x, S.z), few = phone ? 0.45 : 1, lawn = []; {
    const P = new Parts(); P.box(0.5, 0.05, 0.09, '#b5342a', [S.x, sy + 0.04, S.z, 0, 0.4, 0]); P.box(0.09, 0.05, 0.5, '#b5342a', [S.x, sy + 0.04, S.z, 0, 0.4, 0]); P.cyl(0.035, 0.045, 0.34, '#c79a3a', [S.x, sy + 0.2, S.z], 8); P.cyl(0.075, 0.075, 0.07, '#d8ac48', [S.x, sy + 0.38, S.z], 10);
    const pts = [[S.x, 0.05, S.z], [S.x + 1.6, 0.04, S.z - 1.1], [S.x + 3.1, 0.04, S.z + 0.5], [S.x + 5.6, 0.04, S.z - 0.9], [S.x + 8, 0.04, S.z - 2.8], [S.x + 11.4, 0.04, S.z - 6.4], [43.15, 0.05, 7.1], [43.36, 0.35, 6.9], [43.4, 0.62, 6.9]].map(([x, y, z]) => [x, heightAt(x, z) + y, z]); P.tube(pts, 0.032, '#3d8a45', false, 90, 6); P.box(0.12, 0.1, 0.1, '#c79a3a', [43.42, heightAt(43, 7) + 0.66, 6.9]); thing(P);
    const arm = new Parts(); arm.cyl(0.02, 0.026, 0.42, '#d8ac48', [0.1, 0.06, 0, 0, 0, -0.9], 8); arm.cyl(0.02, 0.026, 0.42, '#d8ac48', [-0.1, 0.06, 0, 0, 0, 0.9], 8); lawn.push(thing(arm)); lawn[0].position.set(S.x, sy + 0.42, S.z);
    lawn.push(wet(S.x, S.z, S.r * 2.3, S.r * 2.3, '#24400f', 0.5));
  }
  const spray = []; for (let i = 0; i < 2600 * few; i++) { const side = i % 2 ? 1 : -1, near = r0(), V = 3.6 + 4.9 * Math.sqrt(near), up = 0.72 + rnd(0.13), a = rnd(0.05 + 0.07 * (1 - near)), h = V * Math.cos(up); spray.push({ at: [S.x + side * 0.2, sy + 0.5, S.z], go: [side * h * Math.cos(a), V * Math.sin(up), h * Math.sin(a)], life: 1.5, size: 0.012 + r0() ** 4 * 0.03 }); }
  for (let i = 0; i < 46 * few; i++) spray.push({ at: [S.x + rnd(S.r * 0.75), sy + 0.5 + r0(), S.z + rnd(S.r * 0.75)], go: [0.5 + rnd(0.3), 0.15, rnd(0.3)], life: 2.4 + r0(), size: 1.6, mist: true });
  const lawnWater = water(spray, { floor: sy + 0.02, spin: 1.5 });

  // ---------------------------------------------------------------- the tunnels: pipes up both sides and over the top
  const bays = DOORS.map((d) => { const z = AT.z + d.z, x0 = AT.x + ARCHES[0], x1 = AT.x + ARCHES[ARCHES.length - 1], y = heightAt((x0 + x1) / 2, z); return { z, x0, x1, x: (x0 + x1) / 2, y, on: 0, out: d.out }; });
  for (const b of bays) {
    const P = new Parts(), l = []; ARCHES.forEach((ax, n) => {
      const x = AT.x + ax, c = n % 2 ? '#c9d2d8' : '#2f7de0', y = heightAt(x, b.z); for (const s of [-1, 1]) { P.cyl(0.13, 0.13, TOP, c, [x, y + TOP / 2, b.z + s * HALF], 10); P.box(0.5, 0.12, 0.5, '#59636b', [x, y + 0.06, b.z + s * HALF]); P.ball(0.17, c, [x, y + TOP, b.z + s * HALF]); } P.cyl(0.13, 0.13, HALF * 2, c, [x, y + TOP, b.z, Math.PI / 2, 0, 0], 10);
      const jet = (py, pz, dy, dz, k) => { P.cyl(0.05, 0.1, 0.2, '#e8b53a', [x, py + dy * 0.18, pz + dz * 0.18, dy ? (dy < 0 ? Math.PI : 0) : dz * Math.PI / 2, 0, 0], 8); for (let i = 0; i < k * few; i++) { const V = 8.5 + rnd(1.6); l.push({ at: [x, py + dy * 0.25, pz + dz * 0.25], go: [rnd(1.5), dy * V + rnd(1.1) + (dz ? 1.3 : 0), dz * V + rnd(1.3)], life: dy ? 0.76 : 0.74, size: 0.011 + r0() ** 4 * 0.026 }); } for (let i = 0; i < 6 * few; i++) l.push({ at: [x, py + dy * 0.3, pz + dz * 0.3], go: [rnd(0.6), dy * 5 + (dz ? 0.5 : 0), dz * 5], life: 0.5 + r0() * 0.3, size: 0.75, mist: true }); };
      for (const s of [-1, 1]) for (const h of [0.7, 1.7, 2.7, 3.8]) jet(y + h, b.z + s * HALF, 0, -s, 62); for (const o of [-4.2, -2.1, 0, 2.1, 4.2]) jet(y + TOP, b.z + o, -1, 0, 62); for (let i = 0; i < 16 * few; i++) l.push({ at: [x + rnd(2), y + 0.4 + r0() * 3, b.z + rnd(4.5)], go: [rnd(0.4), 0.45, rnd(0.5)], life: 1.6 + r0(), size: 2, mist: true });
    });
    for (const s of [-1, 1]) P.cyl(0.09, 0.09, b.x1 - b.x0, '#8d99a1', [b.x, b.y + TOP, b.z + s * HALF, 0, 0, Math.PI / 2], 8); for (const x of [b.x0 - 1.6, b.x, b.x1 + 1.6]) P.box(0.4, 0.05, HALF * 2 - 1.4, '#2d3236', [x, heightAt(x, b.z) + 0.03, b.z]);
    b.body = thing(P); b.patch = wet(b.x, b.z, b.x1 - b.x0 + 9, HALF * 2.1, '#17120c', 0.75); b.water = water(l, { floor: b.y + 0.02 });
    // a board over the first arch on the way in
    const end = b.out ? b.x1 + 0.25 : b.x0 - 0.25, board = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.5), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 180, (g) => { g.fillStyle = '#1c4f96'; g.fillRect(0, 0, 1024, 180); g.strokeStyle = '#f7ecd2'; g.lineWidth = 9; g.strokeRect(12, 12, 1000, 156); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffc81e'; g.font = '82px "Alfa Slab One", Impact, sans-serif'; g.fillText(words.sign[0], 512, 66, 940); g.fillStyle = '#f7ecd2'; g.font = '46px "Alfa Slab One", Impact, sans-serif'; g.fillText(words.sign[1], 512, 134, 940); }) })); board.position.set(end, b.y + TOP + 0.95, b.z); board.rotation.y = b.out ? Math.PI / 2 : -Math.PI / 2; scene.add(board); b.board = board;
  }

  const was = new THREE.Vector3(), now = new THREE.Vector3(), t = new THREE.Vector3(), said = { from: 0, wait: 0 }; let owed = 0;
  const under = (o) => { if (!o.air && (o.surf === 8 || o.wheel && o.rearSurf === 8)) return 1.15; if (Math.hypot(o.x - S.x, o.z - S.z) < S.r) return 0.95; for (const b of bays) if (b.on > 0.3 && o.x > b.x0 - 1.8 && o.x < b.x1 + 1.8 && Math.abs(o.z - b.z) < HALF && o.y < b.y + 4) return 1.7; return 0; };
  return {
    // the creek, the pond, or anything else that is all water: anywhere, for as long as you are in it, and running off you for a moment after
    bays, under, setScale(px) { scale.value = px; },
    // metres to the nearest running water, for the sound of it
    near(d) { let m = Math.hypot(d.x - S.x, d.z - S.z) + 2; for (const b of bays) if (b.on > 0.1) m = Math.min(m, Math.hypot(Math.max(0, Math.abs(d.x - b.x) - 6), d.z - b.z)); return m; },
    update(dt, who, camera) {
      time.value += dt; now.copy(camera.position); cam.value.lerp(t.subVectors(now, was).divideScalar(Math.max(1e-3, dt)), 0.4); if (cam.value.length() > 45) cam.value.set(0, 0, 0); was.copy(now);
      const far = Math.hypot(now.x - S.x, now.z - S.z), show = far < 75; for (const m of lawn) m.visible = show; lawnWater.mesh.visible = show; lawnWater.on.value = 1; lawn[0].rotation.y = time.value * 1.5;
      for (const b of bays) {
        const wants = who.some((o) => Math.abs(o.z - b.z) < 12 && Math.abs(o.x - b.x) < 30); b.on = clamp(b.on + (wants ? dt * 2.2 : -dt * 0.9)); const c = Math.hypot(now.x - b.x, now.z - b.z), seen = c < 95; b.body.visible = b.patch.visible = b.board.visible = seen; b.water.mesh.visible = seen && b.on > 0; b.water.on.value = b.on; b.patch.material.opacity = 0.45 + 0.35 * b.on;
      }
      for (const o of who) {
        let k = under(o); if (k) o.rinse = 0.9; else if (o.rinse > 0) k = 0.85; if (!k) continue; const dirt = o.mud || 0; if (!dirt && o.surf === 8) continue; o.mud = Math.max(0, dirt - dt * k * T.wash.rate);
        if (Math.hypot(o.x - now.x, o.z - now.z) > 45) continue; const big = o.big !== false && o.wheel, W = o.tank ? 2.2 : big ? 1.5 : 0.5, L = o.tank ? 4.6 : big ? 2.5 : 0.8, H = big ? 2.9 : 0.9, s = Math.sin(o.yaw), c = Math.cos(o.yaw); owed = Math.min(12, owed + dt * (big ? 150 : 60) * few * Math.min(1, 0.45 + k));
        for (; owed >= 1; owed--) { const side = Math.random() < 0.5 ? -1 : 1, top = Math.random() < 0.4, a = top ? rnd(W) : side * W, f = rnd(L), h = top ? H : 0.4 + Math.random() * (H - 0.4), q = top ? rnd(1.6) : side * (0.6 + Math.random() * 1.6); clods.rinse(o.x + c * a + s * f, o.y + h, o.z - s * a + c * f, (o.vx || 0) * 0.8 + c * q, top ? 1 + Math.random() * 1.8 : 0.3 + Math.random(), (o.vz || 0) * 0.8 - s * q, clamp(dirt * 1.5)); }
      }
      // said once, when a properly filthy one of yours comes out clean
      const me = who[0], k = under(me) || me.rinse > 0; if (k) { said.from = Math.max(said.from, me.mud || 0); said.wait = 0.8; } else if (said.wait > 0 && (said.wait -= dt) <= 0) { if (said.from > 0.3 && me.mud < 0.12) on.clean(); said.from = 0; }
    },
  };
}
