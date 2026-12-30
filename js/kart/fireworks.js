// Go-kart test: fireworks, for the show-off camera (showoff.js). Rockets that climb, burst and crackle, and fountains on the
// ground. All of it is one cloud of points and one draw call. The sky here is bright, so the sparks are nearly solid colour
// with a white-hot middle, and each burst leaves a little smoke behind it to stand out against.
import * as THREE from 'three';

const COLORS = ['#ff2f22', '#ffc21a', '#2f8dff', '#ff4fa3', '#46d63a', '#ff7a1c', '#a45bff'], rnd = (a = 1) => (Math.random() - 0.5) * 2 * a, pick = (l) => l[(Math.random() * l.length) | 0];

export function buildFireworks(scene, { phone, heightAt, on }) {
  const N = phone ? 2600 : 6000, P = new Float32Array(N * 3), V = new Float32Array(N * 3), C = new Float32Array(N * 4), S = new Float32Array(N), K = new Float32Array(N), life = new Float32Array(N), full = new Float32Array(N), size = new Float32Array(N), drag = new Float32Array(N), fall = new Float32Array(N), kind = new Uint8Array(N), rgb = new Float32Array(N * 3);
  const g = new THREE.BufferGeometry(), attr = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }, bufs = [attr('position', P, 3), attr('aCol', C, 4), attr('aSize', S, 1), attr('aKind', K, 1)];
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uScale: { value: 500 } },
    vertexShader: 'attribute vec4 aCol; attribute float aSize; attribute float aKind; varying vec4 vC; varying float vK; uniform float uScale; void main() { vC = aCol; vK = aKind; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = min(vK > 0.5 ? 220.0 : 90.0, aSize * uScale / max(0.5, -m.z)); }',
    // (a spark: a white middle, its colour, and a glow that only adds. Smoke: a plain soft puff)
    fragmentShader: `varying vec4 vC; varying float vK; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0 || vC.a < 0.01) discard;
      gl_FragColor = vec4(vC.rgb, 1.0);
      #include <colorspace_fragment>
      vec3 c = gl_FragColor.rgb;
      if (vK > 0.5) { float a = (1.0 - d) * (1.0 - d * 0.4) * vC.a; gl_FragColor = vec4(c * a, a); }
      else { float core = smoothstep(0.8, 0.5, d) * vC.a, glow = (1.0 - d) * vC.a; gl_FragColor = vec4(mix(c, vec3(1.0, 0.97, 0.88), smoothstep(0.32, 0.05, d) * 0.6) * core + c * glow * 0.22, core); }
    }` });
  const cloud = new THREE.Points(g, mat); cloud.frustumCulled = false; cloud.renderOrder = 6; cloud.visible = false; scene.add(cloud);
  const c = new THREE.Color(); let head = 0, alive = 0, jobs = [], time = 0;
  function spark(x, y, z, vx, vy, vz, color, s, secs, { dr = 1.9, f = 4.5, k = 0 } = {}) { const i = head; head = (head + 1) % N; P.set([x, y, z], i * 3); V.set([vx, vy, vz], i * 3); c.set(color); rgb.set([c.r, c.g, c.b], i * 3); life[i] = full[i] = secs; size[i] = s; drag[i] = dr; fall[i] = f; kind[i] = k; K[i] = k === 1 ? 1 : 0; }
  // kind: 0 a spark, 1 smoke, 2 a spark that twinkles as it dies, 3 one that drops a trail
  const smoke = (x, y, z, s, a = 0.32) => { spark(x, y, z, rnd(0.6), 0.4, rnd(0.6), '#8d8790', s, 1.5 + Math.random() * 0.6, { dr: 0.8, f: -0.1, k: 1 }); };

  // face = the way to the camera, so the flat ones (a ring, a bottle cap) are seen full on
  function burst(x, y, z, type, color, face, big = 1) {
    const col2 = pick(COLORS.filter((q) => q !== color)), n = Math.round((phone ? 62 : 120) * big), q = 17 * Math.sqrt(big), tails = phone ? 3 : 5, rx = face.z, rz = -face.x;
    // one spark is a short streak: a few points thrown the same way, each a bit slower and smaller than the last
    const streak = (vx, vy, vz, colr, s, secs, o) => { for (let j = 0; j < tails; j++) { const f = 1 - j * 0.042; spark(x, y, z, vx * f, vy * f, vz * f, colr, s * (1 - j * 0.13), secs * (1 - j * 0.09), j ? { ...o, k: 0 } : o); } };
    spark(x, y, z, 0, 0, 0, '#fff4cf', 4.4 * big, 0.12, { f: 0 }); for (let i = 0; i < 4; i++) smoke(x + rnd(1.2), y + rnd(1.2), z + rnd(1.2), 3 * big);
    const flat = (a, r, colr, s = 0.3) => { const u = Math.cos(a) * r, w = Math.sin(a) * r; streak(rx * u + rnd(0.3), w + 1.2 + rnd(0.3), rz * u + rnd(0.3), colr, s, 1.15 + Math.random() * 0.25, { k: 2 }); };
    if (type === 'cap') { for (let i = 0; i < n; i++) { const a = i / n * 6.2832; flat(a, q * (1 + 0.09 * Math.sign(Math.sin(a * 21))), color); } for (let i = 0; i < n * 0.4; i++) flat(i / (n * 0.4) * 6.2832, q * 0.72, '#ffffff', 0.26); const st = Math.round(n * 0.5); for (let i = 0; i < st; i++) { const k = i / st * 10, e = k | 0, t = k - e, p = (j) => { const r = j % 2 ? 0.2 : 0.5, a = Math.PI / 2 + j * Math.PI / 5; return [Math.cos(a) * r, Math.sin(a) * r]; }, A = p(e), B = p(e + 1), u = A[0] + (B[0] - A[0]) * t, w = A[1] + (B[1] - A[1]) * t; flat(Math.atan2(w, u), Math.hypot(u, w) * q, col2, 0.28); } }
    else if (type === 'ring') { for (let i = 0; i < n * 0.6; i++) flat(i / (n * 0.6) * 6.2832, q, color, 0.36); for (let i = 0; i < n * 0.4; i++) { const a = Math.random() * 6.28, u = rnd(), r = Math.sqrt(1 - u * u) * q * 0.5; streak(Math.cos(a) * r, u * q * 0.5, Math.sin(a) * r, col2, 0.24, 0.95, { k: 2 }); } }
    else for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, u = rnd(), r = Math.sqrt(1 - u * u), v = q * (0.82 + Math.random() * 0.22), will = type === 'willow'; streak(Math.cos(a) * r * v, u * v + 1, Math.sin(a) * r * v, will ? '#ffb52e' : i % 4 ? color : col2, will ? 0.24 : 0.3, will ? 1.7 + Math.random() * 0.5 : 1.1 + Math.random() * 0.4, { k: will && i % 3 === 0 ? 3 : 2, f: will ? 6 : 4.5 }); }
    on.bang(big, type, x, y, z);
  }
  // a rocket from the ground to where it bursts, `wait` seconds from now
  function rocket(x, y, z, type, color, face, { wait = 0, big = 1, climb = 0.42 } = {}) { const gx = x + rnd(1.5), gz = z + rnd(1.5); jobs.push({ at: time + wait, fn() { const gy = heightAt(gx, gz); on.rise(climb); jobs.push({ at: time + climb, up: { gx, gy, gz, x, y, z, t0: time, climb }, fn() { burst(x, y, z, type, color, face, big); } }); } }); }
  // a fountain standing on the ground
  function fountain(x, z, color, { wait = 0, secs = 1.4, high = 1 } = {}) { const y = heightAt(x, z); jobs.push({ at: time + wait + secs, from: time + wait, jet: { x, y, z, color, high, owed: 0 }, fn() {} }); on.fizz?.(wait, secs); }
  function update(dt) {
    time += dt; for (const j of jobs) {
      if (j.up) { const u = j.up, k = Math.min(1, (time - u.t0) / u.climb), e = 1 - (1 - k) ** 1.7; for (let i = 0; i < 4; i++) spark(u.gx + (u.x - u.gx) * e, u.gy + (u.y - u.gy) * e - i * 0.12, u.gz + (u.z - u.gz) * e, rnd(0.8), -2 - Math.random() * 2, rnd(0.8), '#ffcf6a', 0.2, 0.28 + Math.random() * 0.2); }
      if (j.jet && time > j.from) { const q = j.jet; q.owed += dt * (phone ? 130 : 260); while (q.owed >= 1) { q.owed--; spark(q.x, q.y + 0.1, q.z, rnd(1.5), (6.5 + Math.random() * 4) * q.high, rnd(1.5), Math.random() < 0.3 ? '#fff0b8' : q.color, 0.17, 0.75 + Math.random() * 0.35, { dr: 0.6, f: 9, k: 2 }); } }
    }
    if (jobs.length) { const due = jobs.filter((j) => time >= j.at); jobs = jobs.filter((j) => time < j.at); for (const j of due) j.fn(); }
    if (!alive && !jobs.length && !life.some((v) => v > 0)) { cloud.visible = false; return; } alive = 0;
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) { S[i] = 0; continue; } life[i] -= dt; alive++; const a = i * 3, e = Math.exp(-drag[i] * dt), k = Math.max(0, life[i] / full[i]); V[a] *= e; V[a + 1] = V[a + 1] * e - fall[i] * dt; V[a + 2] *= e; P[a] += V[a] * dt; P[a + 1] += V[a + 1] * dt; P[a + 2] += V[a + 2] * dt;
      const puff = kind[i] === 1; S[i] = puff ? size[i] * (1.5 - k * 0.7) : size[i] * (0.45 + 0.55 * Math.min(1, k * 1.6)); C[i * 4] = rgb[a]; C[i * 4 + 1] = rgb[a + 1]; C[i * 4 + 2] = rgb[a + 2]; C[i * 4 + 3] = puff ? 0.34 * Math.min(1, k * 1.6) * Math.min(1, (1 - k) * 8) : Math.min(1, k * 2.6) * (kind[i] === 2 && k < 0.45 ? 0.35 + 0.65 * (Math.sin(time * 60 + i * 2.4) > -0.2) : 1);
      if (kind[i] === 3 && Math.random() < dt * 22) spark(P[a], P[a + 1], P[a + 2], 0, 0, 0, '#ff9a2a', 0.15, 0.4, { f: 2 });
    }
    cloud.visible = alive > 0; for (const b of bufs) b.needsUpdate = true;
  }
  return { COLORS, rocket, fountain, burst, update, cloud, clear() { jobs = []; life.fill(0); S.fill(0); alive = 0; cloud.visible = false; }, setScale(px) { mat.uniforms.uScale.value = px; }, get alive() { return alive; } };
}
