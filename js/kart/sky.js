// Go-kart test: the sky. One dome, drawn last and only where nothing is in front of it, with everything in it worked out by the graphics card:
// blue, a sun, two rows of heaped white clouds that drift at different speeds, thin ones high up, and the storm that comes in over all of it:
// a flat dark ceiling HIGH metres up, worked out as a real ceiling is (each bit of sky is a place on it), so that it goes away over your head and to the
// horizon as you drive, and what is on it is where the tornado is: ragged lines of low cloud streaming in, the tail, and the bright gap behind the wall cloud.
// The heaped clouds are one picture made here when the page loads: every cloud is a pile of balls on balls on balls, and what is kept of it is
// which way each bit faces, so that the sun can light them from wherever it is.
//
// One value runs it: 0 is fair, 1 is storm (uStorm). In between, the dark base has come over part of the sky from one side (uFrom).
import * as THREE from 'three';
import { rng } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// soft noise, the same at its left and right edges and its top and bottom
function noiseMap() {
  const n = 128, R = rng(77), out = new Uint8Array(n * n * 4), oct = [[8, 0.5], [16, 0.27], [32, 0.15], [64, 0.08]].map(([k, a]) => ({ k, a, g: Array.from({ length: k * k }, () => R()) })), s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; for (const { k, a, g } of oct) { const u = x / n * k, w = y / n * k, i = u | 0, j = w | 0, p = s(u - i), q = s(w - j), G = (a1, b1) => g[(b1 % k) * k + (a1 % k)]; v += a * lerp(lerp(G(i, j), G(i + 1, j), p), lerp(G(i, j + 1), G(i + 1, j + 1), p), q); } const o = (y * n + x) * 4; out[o] = out[o + 1] = out[o + 2] = v * 255; out[o + 3] = 255; }
  const t = new THREE.DataTexture(out, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// ---------------------------------------------------------------- the clouds: which way each bit faces (red, green), how deep in it is (blue), and how much of a cloud it is (alpha)
function heaps(w, h) {
  const R = rng(4107), N = w * h, Z = new Float32Array(N).fill(-1e9), X = new Float32Array(N), Y = new Float32Array(N), M = new Float32Array(N), ball = (cx, cy, cz, r, base) => {
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(h - 1, Math.ceil(cy + r)), x0 = Math.floor(cx - r), x1 = Math.ceil(cx + r), rr = r * r;
    for (let y = y0; y <= y1; y++) { const dy = y - cy; if (y < base - h * 0.03) continue; for (let x = x0; x <= x1; x++) { const soft = clamp((y - base - h * 0.014 * (Math.sin(x / h * 23) + 0.6 * Math.sin(x / h * 61 + 1))) / (h * 0.03) + 0.5); if (soft <= 0) continue; const dx = x - cx, q = rr - dx * dx - dy * dy; if (q <= 0) continue; const i = y * w + ((x % w) + w) % w, z = cz + Math.sqrt(q); if (M[i] < soft) M[i] = soft; if (z > Z[i]) { Z[i] = z; X[i] = dx / r; Y[i] = dy / r; } } }
  };
  // (how far along, how far up its flat bottom is, how big: in parts of the picture's height)
  const all = [[0.2, 0.1, 0.32], [0.74, 0.32, 0.15], [1.24, 0.08, 0.43], [1.9, 0.36, 0.17], [2.62, 0.09, 0.46], [3.22, 0.3, 0.18], [3.6, 0.16, 0.2]];
  for (const [ax, ay, size] of all) {
    const cx = ax * h, base = ay * h, R0 = size * h * 0.42, n = 5 + Math.round(size * 9);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n * 2 - 1 + (R() - 0.5) * 0.16, tall = Math.pow(1 - Math.abs(t) ** 1.7, 0.8), r1 = R0 * (0.3 + 0.62 * tall) * (0.8 + R() * 0.4), x1 = cx + t * size * h * 0.86, y1 = base + r1 * (0.3 + 0.75 * tall * R()), z1 = (R() - 0.5) * R0 * 0.8; ball(x1, y1, z1, r1, base);
      for (let i = 0; i < 9; i++) { const a = R() * Math.PI * 1.24 - 0.38, e = R() * 1.3 - 0.15, r2 = r1 * (0.34 + R() * 0.24), x2 = x1 + Math.cos(a) * Math.cos(e) * r1 * 0.88, y2 = y1 + Math.sin(a) * Math.cos(e) * r1 * 0.88, z2 = z1 + Math.sin(e) * r1 * 0.8; ball(x2, y2, z2, r2, base);
        for (let j = 0; j < 7; j++) { const b = R() * Math.PI * 1.4 - 0.6, f = R() * 1.4 - 0.2, r3 = r2 * (0.28 + R() * 0.26); ball(x2 + Math.cos(b) * Math.cos(f) * r2 * 0.92, y2 + Math.sin(b) * Math.cos(f) * r2 * 0.92, z2 + Math.sin(f) * r2 * 0.85, r3, base); } }
    }
  }
  const T = new Float32Array(N), blur = (A, r) => { const k = 1 / (2 * r + 1); for (let y = 0; y < h; y++) { const o = y * w; let s = 0; for (let x = -r; x <= r; x++) s += A[o + ((x + w) % w)]; for (let x = 0; x < w; x++) { T[o + x] = s * k; s += A[o + (x + r + 1) % w] - A[o + (x - r + w) % w]; } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += T[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { A[y * w + x] = s * k; s += T[Math.min(h - 1, y + r + 1) * w + x] - T[Math.max(0, y - r) * w + x]; } } return A; }, u = h / 512, px = (v) => Math.max(1, Math.round(v * u));
  // the hollows between the balls are darker; far out from it, how near a cloud this is (that is what grows when they thicken)
  const D = Z.map((z, i) => (M[i] > 0 ? z : 0)), deep = D.slice(), near = M.slice(), wide = M.slice(); blur(deep, px(15)); blur(deep, px(9)); const cov = M.slice(); blur(cov, px(15)); blur(cov, px(9)); blur(near, px(2)); blur(wide, px(26)); blur(wide, px(18)); const X2 = X.slice(), Y2 = Y.slice(); blur(X, px(4)); blur(Y, px(4)); blur(X, px(3)); blur(Y, px(3)); blur(X2, px(20)); blur(Y2, px(20)); const crumb = (() => { const r = rng(9), g = Array.from({ length: 5 }, (_, o) => { const n = 24 << o; return { n, v: Float32Array.from({ length: n * n }, () => r()) }; }); return (x, y) => { let s = 0, a = 0.5; for (const { n, v } of g) { const u = x / w * n, q = y / w * n * 1.0, i = u | 0, j = q | 0, f = u - i, e = q - j, F = f * f * (3 - 2 * f), E = e * e * (3 - 2 * e), G = (a1, b1) => v[(b1 % n) * n + (a1 % n)]; s += a * (lerp(lerp(G(i, j), G(i + 1, j), F), lerp(G(i, j + 1), G(i + 1, j + 1), F), E) - 0.5); a *= 0.62; } return s; }; })();
  const out = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const m = M[i], cr = crumb(i % w, i / w | 0), ao = m > 0 ? clamp(0.62 + (D[i] - deep[i] / Math.max(0.15, cov[i])) / (h * 0.11)) : 0.62, y = (i / w | 0) / h, lid = clamp(y / 0.03) * clamp((1 - y) / 0.05); out[i * 4] = clamp((X[i] * 0.5 + X2[i] * 0.8 + cr * 0.35) * 0.5 + 0.5) * 255; out[i * 4 + 1] = clamp((Y[i] * 0.5 + Y2[i] * 0.8 + cr * 0.5) * 0.5 + 0.5) * 255; out[i * 4 + 2] = clamp(ao + cr * 0.22) * 255; out[i * 4 + 3] = clamp(near[i] * 0.55 + wide[i] * 0.45 + cr * 0.3 * near[i]) * lid * 255; }
  const t = new THREE.DataTexture(out, w, h); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}

const HIGH = 92;
export function buildSky(scene, { phone, SUN, T }) {
  const noise = noiseMap(), anti = new THREE.Vector3(-SUN.x, 0, -SUN.z).normalize().multiplyScalar(0.965).setY(-0.26).normalize();          // (a rainbow this high up needs a lower sun than this one. Nobody has complained)
  const U = { uT: { value: 0 }, uN: { value: noise }, uC: { value: heaps(phone ? 1024 : 2048, phone ? 256 : 512) }, uStorm: { value: 0 }, uBreak: { value: 0 }, uCloud: { value: 0 }, uCover: { value: 1 }, uBow: { value: 0 }, uDrift: { value: new THREE.Vector3() }, uFrom: { value: new THREE.Vector2(0, 1) }, uTo: { value: new THREE.Vector2(0, 1) }, uFlash: { value: new THREE.Vector4(0, 1, 0, 0) }, uHue: { value: new THREE.Color(0.72, 0.8, 1) }, uHaze: { value: new THREE.Color('#cfe2ee') }, uAir: { value: new THREE.Color('#ffffff') }, uSun: { value: SUN.clone() }, uAnti: { value: anti }, uSt: { value: new THREE.Vector4(0, 400, 90, 36) }, uIn: { value: new THREE.Vector2(1, 0) }, uSl: { value: new THREE.Vector3(0, 1, 0.8) }, uHow: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector2() }, uShow: { value: 0 }, uGlow: { value: new THREE.Vector2(0, 1) }, uGrey: { value: new THREE.Vector2() } };
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vD; varying float vU; void main() { vD = position; vU = uv.x; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); p.z = p.w * 0.99999; gl_Position = p; }',
    fragmentShader: `varying vec3 vD; varying float vU; uniform sampler2D uN, uC; uniform float uT, uStorm, uBreak, uCloud, uCover, uBow; uniform vec2 uFrom, uTo; uniform vec3 uDrift, uSun, uAnti, uHaze, uAir, uHue; uniform vec4 uFlash, uSt; uniform vec2 uIn, uCam, uGlow, uGrey; uniform float uShow; uniform vec3 uSl, uHow;
      // one row of heaped clouds: how many times round the sky, from how high to how high, and how thick
      vec4 row(vec3 d, vec2 f, float rep, float off, float lo, float hi, float th, float n) {
        vec4 c = texture2D(uC, vec2(-vU * rep + off, (d.y - lo) / (hi - lo))); float a = smoothstep(th, th + 0.2, c.a + (n - 0.5) * 0.16); if (a < 0.004) return vec4(0.0);
        vec2 q = c.rg * 2.0 - 1.0; float z = sqrt(max(0.05, 1.0 - dot(q, q))); vec3 nn = vec3(f.y * q.x, q.y, -f.x * q.x) - vec3(f.x, 0.0, f.y) * z; float l = dot(normalize(nn), uSun), lit = clamp(l * 0.62 + 0.42, 0.0, 1.0), g = max(dot(d, uSun), 0.0);
        vec3 col = mix(vec3(0.40, 0.53, 0.74), vec3(1.72, 1.66, 1.54), lit * lit * (3.0 - 2.0 * lit)) * (0.52 + 0.55 * c.b); col = mix(col, vec3(1.35, 1.38, 1.42), (1.0 - smoothstep(th, th + 0.32, c.a)) * 0.3); col += vec3(0.9, 0.75, 0.5) * pow(g, 14.0) * (1.0 - a * 0.6); return vec4(col, a); }
      void main() {
        vec3 d = normalize(vD); float up = max(d.y, 0.0), s = uStorm; vec2 f = normalize(d.xz + 1e-5), p = d.xz / (up + 0.2); float g = max(dot(d, uSun), 0.0);
        // the blue: deep overhead, pale low down, and the sun in it
        vec3 col = mix(vec3(0.30, 0.62, 1.02), vec3(0.035, 0.19, 0.66), smoothstep(0.0, 0.62, sqrt(up))); col = mix(col, mix(vec3(0.13, 0.165, 0.135), vec3(0.165, 0.178, 0.190), uShow), smoothstep(0.05, 0.85, s)); float fair = 1.0 - smoothstep(0.0, 0.7, s);
        vec3 light = vec3(1.0, 0.86, 0.62) * (pow(g, 7.0) * 0.16 + pow(g, 60.0) * 0.5) + vec3(1.0, 0.93, 0.78) * smoothstep(0.99925, 0.9997, g) * 9.0; col += light * fair;
        // the thin ones, high up
        float n1 = texture2D(uN, p * 0.05 + uDrift.x * vec2(0.8, 0.5)).r, n2 = texture2D(uN, p * 0.17 + uDrift.x * vec2(1.7, 1.1) + n1 * 0.1).r; vec2 w = vec2(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6); float thin = texture2D(uN, w * vec2(0.02, 0.105) + uDrift.x * 0.5 + n1 * 0.05).r;
        col = mix(col, vec3(1.2, 1.24, 1.3) * mix(1.0, 0.25, s), smoothstep(0.47, 0.8, thin * 0.7 + n2 * 0.34) * 0.5 * min(1.4, uCover) * smoothstep(0.1, 0.4, up));
        // the heaped ones: a far row and a near row. They swell, sink and go dark as it comes
        float th = mix(0.8, 0.42, clamp(uCover * 0.5 + 0.16, 0.0, 1.0)) - 0.34 * s, sink = 0.05 * s; vec3 dim = mix(vec3(1.0), mix(vec3(0.115, 0.13, 0.105), vec3(0.150, 0.156, 0.163), uShow), smoothstep(0.0, 0.8, s));
        vec4 c; if (s < 0.97 || uBreak > 0.01) { c = row(d, f, 5.0, uDrift.y, 0.022 - sink, 0.25 - sink, th + 0.02, n2); c.rgb = mix(c.rgb, uHaze * 1.12, 0.34 * (1.0 - s)); col = mix(col, c.rgb * dim, c.a * 0.94);
        c = row(d, f, 3.0, uDrift.z, 0.085 - sink * 1.6, 0.60 - sink * 2.0, th, n2); col = mix(col, c.rgb * dim, c.a); }
        // an ordinary gray day (weather.js): cloud from one end to the other, closing up patch by patch. x = how much of it, y = how dark
        if (uGrey.x > 0.001) { float gk = uGrey.x * 1.7 - 0.45 + (n1 - 0.5) * 1.1 * (1.15 - uGrey.x) + (n2 - 0.5) * 0.4 * (1.3 - uGrey.x), bl = texture2D(uN, p * 0.085 + uDrift.x * vec2(1.2, 0.7) + n1 * 0.09).r * 0.62 + n2 * 0.38; vec3 gc = mix(vec3(0.34, 0.39, 0.45), vec3(0.74, 0.79, 0.84), smoothstep(0.30, 0.66, bl)) * mix(1.14, 0.60, uGrey.y); gc += vec3(0.30, 0.28, 0.24) * pow(g, 5.0) * (1.0 - uGrey.y); col = mix(col, gc, smoothstep(-0.05, 0.40, gk) * 0.985); }
        // the storm: a dark base, in from one side. As it goes it breaks up, and there is blue in the holes
        if (s > 0.001) { float k = dot(p, uFrom) * 0.2 + s * 2.9 - 1.45 + (n1 - 0.5) * mix(0.55, 2.4, uBreak) + (n2 - 0.5) * 0.28, st = smoothstep(-0.13, 0.17, k); float cl = clamp((n1 * 0.65 + n2 * 0.45 - 0.36) * 3.0, 0.0, 1.0);
          // the ceiling: q = the place on it, g2 = from the storm, r = how far from that. It goes round the storm, slowly, and more the nearer it is
          float wayOff = uSt.z / max(up, 0.012); vec2 q = d.xz / max(up, 0.012) * uSt.z, g2 = q - uSt.xy; float r = length(g2) + 0.01, tw = 34.0 / (r + 70.0) + uT * 0.012 * smoothstep(420.0, 60.0, r), cs = cos(tw), sn = sin(tw); vec2 g3 = vec2(g2.x * cs - g2.y * sn, g2.x * sn + g2.y * cs), wp = q + uCam;
          float m1 = texture2D(uN, wp * 0.0013 + uDrift.x * vec2(1.6, 1.0)).r, m2 = texture2D(uN, wp * 0.0052 + uDrift.x * vec2(3.0, 2.0) + m1 * 0.06).r; if (uCloud > 0.0 && r < 330.0) m2 = mix(m2, texture2D(uN, g3 * 0.0062 + m1 * 0.06).r, smoothstep(330.0, 150.0, r) * uCloud); float lump = clamp((m1 * 0.5 + m2 * 0.5 - 0.48) * 3.2 + 0.5, 0.0, 1.0);
          vec3 b = mix(mix(vec3(0.022, 0.030, 0.026), vec3(0.108, 0.134, 0.104), lump), mix(vec3(0.044, 0.049, 0.056), vec3(0.155, 0.167, 0.182), lump), uShow); b *= mix(1.0, mix(mix(0.42, 0.62, uShow), 1.0, smoothstep(40.0, 420.0, r)), uCloud); b = mix(b, mix(vec3(0.30, 0.355, 0.235), vec3(0.200, 0.214, 0.230), uShow), smoothstep(420.0, 1900.0, wayOff) * 0.9 * smoothstep(0.6, 1.0, s));
          if (uCloud > 0.0) { vec2 o = g2 / r;
            // the gap: clear air come round behind the wall cloud, bright, with torn edges
            if (uHow.y > 0.0) { float w = smoothstep(uSl.z - 0.22, uSl.z + 0.30, dot(o, uSl.xy) + (m2 - 0.48) * 0.8) * smoothstep(uSt.w * 1.05, uSt.w * 1.45, r + (m2 - 0.48) * 40.0) * smoothstep(uSt.w * 1.6 + 78.0, uSt.w * 1.5 + 40.0, r + (m2 - 0.48) * 70.0) * uHow.y; b = mix(b, mix(mix(vec3(0.17, 0.205, 0.165), vec3(0.28, 0.37, 0.40), smoothstep(0.45, 1.0, w)), mix(vec3(0.185, 0.190, 0.196), vec3(0.330, 0.335, 0.340), smoothstep(0.45, 1.0, w)), uShow), w * 0.9); }
            // lower than that: lines of ragged cloud going in, and the tail they go along, thicker the nearer the wall cloud
            vec2 l2 = q * 0.70 - uSt.xy; float al = dot(l2, uIn), la = l2.y * uIn.x - l2.x * uIn.y, rag = texture2D(uN, vec2(al * 0.0040 + uT * 0.022, la * 0.017)).r * 0.62 + texture2D(uN, vec2(al * 0.0135 + uT * 0.05, la * 0.045 + 0.3)).r * 0.38, band = smoothstep(20.0, 60.0, al) * smoothstep(620.0, 330.0, al) * smoothstep(1.0, 0.45, abs(la) / (46.0 + al * 0.42)), tail = smoothstep(10.0, 34.0, al) * smoothstep(290.0, 90.0, al) * smoothstep(1.0, 0.35, abs(la) / (13.0 + al * 0.05)) * uHow.z;
            float low = smoothstep(1300.0, 500.0, wayOff) * max(smoothstep(0.50, 0.62, rag) * band * uHow.x * 0.9, smoothstep(0.30, 0.52, rag + tail * 0.22) * tail); b *= 1.0 + 0.9 * max(band * uHow.x, tail) * smoothstep(1300.0, 500.0, wayOff); b = mix(b, mix(vec3(0.012, 0.017, 0.014), vec3(0.040, 0.044, 0.050), uShow) + 0.05 * rag * rag, low); }
          b *= 1.0 - 0.45 * smoothstep(0.55, 0.0, abs(k - 0.12) * 2.6) * (1.0 - uBreak); b += vec3(0.5, 0.48, 0.42) * uBreak * (1.0 - st) * 1.2;
          col = mix(col, b, st * 0.985);
          // the light that gets through the holes
          if (uBreak > 0.0) { vec3 e = normalize(cross(uSun, vec3(0.0, 1.0, 0.0))), v = cross(e, uSun); float an = atan(dot(d, e), dot(d, v)), ray = texture2D(uN, vec2(an * 0.64, uT * 0.006)).r; col += vec3(0.55, 0.5, 0.36) * uBreak * pow(g, 2.2) * smoothstep(0.45, 0.72, ray) * s * (1.0 - s) * 1.7; } }
        // (SHOWCASE) clear sky low down on the far side: a torn edge to the cloud, and a late sun under it
        vec3 hz = uHaze; if (uShow * s > 0.0) { float az = dot(f, uGlow), wd = smoothstep(-0.25, 0.95, az), top2 = 0.075 + 0.115 * wd, e2 = d.y + (n1 - 0.48) * 0.055 + (n2 - 0.48) * 0.025, bd = smoothstep(top2, top2 * 0.55, e2) * wd * s * uShow; vec3 wm = mix(vec3(1.15, 0.64, 0.24), vec3(0.88, 0.66, 0.38), smoothstep(0.0, 0.14, d.y)) * (0.50 + 0.45 * pow(max(az, 0.0), 5.0)); col = mix(col, wm, bd * 0.94); col += vec3(0.30, 0.19, 0.09) * wd * smoothstep(0.30, 0.05, d.y) * (0.15 + 0.6 * smoothstep(0.45, 0.65, n1)) * 0.32 * s * uShow; hz = mix(uHaze, wm * 0.80, 0.80 * wd * s * uShow); }
        col = mix(col, hz, smoothstep(0.075, -0.015, d.y) * mix(0.96, 1.0, s));
        // the rainbow, and the second one round it, the other way about
        if (uBow > 0.0) { float a = acos(clamp(dot(d, uAnti), -1.0, 1.0)), x = (a - 0.686) / 0.056, y = (0.955 - a) / 0.085; vec3 v = vec3(0.86, 0.5, 0.16), q = (x - v) * 3.1, r = (y - v) * 3.1; col += (exp(-q * q) * vec3(0.5, 0.36, 0.52) * mix(0.8, 0.3, s) * step(-0.6, x) * step(x, 1.8) + exp(-r * r) * vec3(0.10, 0.07, 0.10) * mix(0.8, 0.22, s) * step(-0.6, y) * step(y, 1.8) + 0.035 * smoothstep(0.7, 0.55, a)) * uBow * smoothstep(-0.02, 0.05, d.y); }
        // lightning
        if (uFlash.z > 0.0) { float w2 = max(dot(f, uFlash.xy), 0.0), cl = clamp((n1 * 0.65 + n2 * 0.45 - 0.36) * 3.0, 0.0, 1.0); col += uHue * uFlash.z * (pow(w2, 7.0) * (0.25 + 1.5 * cl * cl) * exp(-abs(up - 0.22) * 3.0) + 0.05);
          if (uFlash.w > 0.0 && w2 > 0.5 && up < 0.42) { float side = f.x * uFlash.y - f.y * uFlash.x, j = (texture2D(uN, vec2(uFlash.w, up * 1.6)).r - 0.5) * 0.3 + (texture2D(uN, vec2(uFlash.w + 0.3, up * 7.0)).r - 0.5) * 0.06, v = abs(side - j); col += vec3(1.0, 0.97, 1.0) * uFlash.z * (smoothstep(mix(0.0042, 0.0062, uShow), 0.0, v) * 3.0 + smoothstep(0.05, 0.0, v) * 0.3);
            // its forks: each leaves it part of the way down and goes off to a side
            if (uShow > 0.5) for (int i = 0; i < 3; i++) { float I = float(i), at = 0.32 - 0.085 * I - 0.05 * fract(uFlash.w * 7.0 + I * 0.37), dn = at - up, way = fract(uFlash.w * 13.0 + I * 0.5) > 0.5 ? 1.0 : -1.0; if (dn > 0.0 && dn < 0.17) { float v2 = abs(side - j - way * (dn * (0.55 + 0.5 * fract(uFlash.w * 5.0 + I * 0.3)) + (texture2D(uN, vec2(uFlash.w + 0.13 * I, dn * 6.0)).r - texture2D(uN, vec2(uFlash.w + 0.13 * I, 0.0)).r) * 0.10)); col += vec3(1.0, 0.97, 1.0) * uFlash.z * smoothstep(0.0040, 0.0, v2) * 2.2 * smoothstep(0.17, 0.05, dn); } } } }
        gl_FragColor = vec4(col * uAir, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  mat.color = U.uAir.value;                                              // (what each place does to the colour of it: main.js, AIR)
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 20), mat); mesh.frustumCulled = false; mesh.renderOrder = 60; scene.add(mesh); scene.userData.sky = mesh;          // (after everything solid: it is only worked out where it shows)

  const s = { owed: false, k: 0, bow: 0, bowT: -1, wait: 0, lit: 1, t: Math.random() * 40, sees: 0, was: 'calm' }; U.uDrift.value.set(Math.random(), Math.random(), Math.random());
  // S = the storm (storm.js), or nothing
  function update(dt, cam, S) {
    s.t += dt; U.uT.value += dt; const Q = T.sky, k = Math.max(S ? S.dark : 0, Q.storm), blow = Q.wind * (1 + 5 * k) * dt; s.k = k; U.uStorm.value = k; U.uCover.value = Q.cover; U.uCloud.value = S ? S.cloud : 0; U.uHaze.value.copy(scene.fog.color); const D = U.uDrift.value; D.x += 0.0016 * blow; D.y += 0.00042 * blow; D.z += 0.00085 * blow; for (const c of 'xyz') if (D[c] > 100) D[c] -= 100;
    if (S) { const dx = S.x - cam.position.x, dz = S.z - cam.position.z, l = Math.hypot(dx, dz) || 1; if (S.stage !== 'calm') { U.uTo.value.set(dx / l, dz / l); U.uSt.value.set(dx, dz, Math.max(30, S.y + HIGH - cam.position.y), Math.max(34, S.r1 * 1.32)); U.uIn.value.set(Math.sin(S.inA), Math.cos(S.inA)); U.uSl.value.set(Math.sin(S.slotA), Math.cos(S.slotA), Math.cos(S.slotW)); U.uHow.value.set(S.inflow, S.slot * (S.stage === 'clear' ? 1 : 0.95), S.stage === 'build' ? S.inflow * S.cloud : S.inflow * S.wall); } U.uCam.value.set(cam.position.x, cam.position.z); if (S.stage !== s.was) { if (S.stage === 'build') U.uFrom.value.set(dx / l, dz / l); if (S.stage === 'clear') { s.wait = s.owed || Math.random() < Q.rainbow ? 13 : 0; s.owed = false; } s.was = S.stage; if (S.stage === 'build') s.bowT = -1; } }
    const going = S && S.stage === 'clear'; U.uBreak.value += ((going ? 1 : 0) - U.uBreak.value) * Math.min(1, dt * (going ? 0.5 : 2)); if (going) U.uFrom.value.set(-SUN.x, -SUN.z).normalize();
    // the rainbow: once it has started to clear, for about 40 seconds
    if (s.wait > 0 && (s.wait -= dt) <= 0) s.bowT = 0; if (s.bowT >= 0) { s.bowT += dt; s.bow = sst(0, 7, s.bowT) * (1 - sst(33, 41, s.bowT)); if (s.bowT > 41) { s.bowT = -1; s.bow = 0; } } else s.bow = Math.max(0, s.bow - dt); U.uBow.value = s.bow;
    // how much of the sun gets to you. While it clears, in patches
    const all = 1 - 0.97 * sst(0.08, 0.86, k), patch = sst(0.42, 0.62, 0.5 + 0.32 * Math.sin(s.t * 0.61) + 0.24 * Math.sin(s.t * 1.13 + 2)); s.lit = going ? Math.max(all, patch * sst(0.95, 0.45, k) * 0.9) : all; if (going && k > 0.95) s.lit = all;
  }
  return { mesh, mat, U, s, update, noise, rainbow() { s.wait = 0; s.bowT = 3; }, get bow() { return s.bow; }, anti, SUN };
}
