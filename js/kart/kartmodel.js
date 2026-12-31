// Go-kart test: the DIRT DOG 212, built from simple shapes after ../reference/go-kart/go-kart-reference.png.
// Local directions: +z is forward, +y up, +x the driver's LEFT. Metres. The wheels sit on the ground; everything else
// hangs in `body`, which leans and bounces on its springs. Mud grows on it in the shader (setMud 0..1), from the bottom up.
import * as THREE from 'three';
import { Parts, place, canvasTex, rng } from './mesh.js';

export const R_FRONT = 0.2, R_REAR = 0.255;
const RED = '#c4141c', BLACK = '#17181a', METAL = '#8d9196', DARK = '#3a3d41', RIM = '#f1eee6';

// ---------------------------------------------------------------- the sticker, drawn in code for now
function sticker() {
  return canvasTex(512, 256, (g) => {
    g.fillStyle = '#17181a'; g.fillRect(0, 0, 512, 256);
    // a splash of mud under the dog
    g.fillStyle = '#7a4a22';
    for (const [x, y, rx, ry] of [[105, 205, 92, 20], [40, 190, 18, 12], [178, 188, 20, 11], [22, 166, 8, 6], [196, 164, 8, 6], [70, 222, 40, 12]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
    // the dog: white, brown ears flying back, goggles pushed up, tongue out
    const o = (fill, fn, lw = 6) => { g.beginPath(); fn(); g.fillStyle = fill; g.strokeStyle = '#1a0f08'; g.lineWidth = lw; g.stroke(); g.fill(); };
    o('#f5efe2', () => g.ellipse(112, 172, 60, 30, -0.1, 0, 7));                       // body
    o('#f5efe2', () => g.ellipse(58, 196, 12, 20, 0.7, 0, 7)); o('#f5efe2', () => g.ellipse(150, 198, 12, 20, -0.7, 0, 7));      // paws
    o('#8a5228', () => g.ellipse(150, 82, 38, 15, -0.45, 0, 7));                        // ear, in the wind
    o('#f5efe2', () => g.ellipse(98, 104, 46, 40, 0, 0, 7));                            // head
    o('#8a5228', () => g.ellipse(120, 92, 17, 20, 0.2, 0, 7), 0.1);                     // patch
    o('#f5efe2', () => g.ellipse(62, 122, 30, 20, 0.15, 0, 7));                         // muzzle
    o('#1a0f08', () => g.ellipse(38, 110, 10, 8, 0, 0, 7), 1);                          // nose
    o('#ef5c72', () => g.ellipse(66, 146, 10, 17, 0.35, 0, 7), 4);                      // tongue
    g.fillStyle = '#1a0f08'; for (const x of [82, 112]) { g.beginPath(); g.ellipse(x, 98, 5, 8, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#7a4a22'; g.lineWidth = 9; g.beginPath(); g.moveTo(60, 72); g.lineTo(142, 66); g.stroke();
    for (const x of [82, 112]) o('#58b7d8', () => g.ellipse(x, 68, 15, 12, 0, 0, 7), 7);      // goggles
    // the name
    g.textAlign = 'center'; g.lineJoin = 'round';
    const word = (t, x, y, size, fill, w) => { g.save(); g.translate(x, y); g.transform(1, -0.05, -0.12, 1, 0, 0); g.font = `italic 900 ${size}px Impact, "Arial Black", sans-serif`; g.lineWidth = 16; g.strokeStyle = '#3b1506'; g.strokeText(t, 0, 0, w); g.fillStyle = fill; g.fillText(t, 0, 0, w); g.restore(); };
    word('DIRT DOG', 344, 122, 92, '#ffc81e', 296); word('212', 366, 218, 98, '#ff4fa0', 190);
  });
}
function chainTex() {
  return canvasTex(64, 32, (g) => {
    g.fillStyle = '#1a1614'; g.fillRect(0, 0, 64, 32);
    g.fillStyle = '#9a8f82'; g.beginPath(); g.roundRect(2, 6, 28, 20, 9); g.fill();
    g.fillStyle = '#6b6259'; g.beginPath(); g.roundRect(32, 9, 30, 14, 6); g.fill();
    g.fillStyle = '#2a2420'; for (const x of [9, 23, 40, 54]) { g.beginPath(); g.arc(x, 16, 3.4, 0, 7); g.fill(); }
  }, { repeat: [1, 1] });
}

// ---------------------------------------------------------------- mud, in the shader
// Splotches from a little 3D noise in the part's own space; they spread and join as uMud goes up, low parts first.
function muddy(mat, uMud, base) {
  mat.userData.mud = true; mat.onBeforeCompile = (sh) => {
    sh.uniforms.uMud = uMud;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vLp; uniform float uMud;
      float mh(vec3 p) { p = fract(p * 0.3183 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float mn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(mh(i), mh(i + vec3(1,0,0)), f.x), mix(mh(i + vec3(0,1,0)), mh(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(mh(i + vec3(0,0,1)), mh(i + vec3(1,0,1)), f.x), mix(mh(i + vec3(0,1,1)), mh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (uMud > 0.003) {
        float n = mn(vLp * 13.0 + 7.0) * 0.6 + mn(vLp * 34.0 + 3.0) * 0.4;
        float low = ${base};
        float cover = uMud * (0.82 + low * 0.4) - (1.0 - low) * 0.2 * (1.0 - uMud);
        float k = smoothstep(n - 0.09, n + 0.05, cover);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.095, 0.058, 0.03), vec3(0.2, 0.125, 0.068), n), k * 0.96);
      }`);
  };
  mat.customProgramCacheKey = () => 'mud' + base;
  return mat;
}

export function buildKart() {
  const R = rng(9), uMud = { value: 0 };
  const bodyMat = muddy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.12 }), uMud, 'clamp(1.0 - (vLp.y - 0.12) / 0.55, 0.0, 1.0)');
  const wheelMat = muddy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), uMud, '0.85');
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);

  // ---- the frame: red bent tubes
  const P = new Parts(), t = 0.021;
  P.tube([[0.3, 0.15, 0.86], [0.4, 0.15, 0.78], [0.41, 0.16, 0.5], [0.39, 0.17, 0], [0.38, 0.17, -0.5], [0.34, 0.18, -0.8], [0.2, 0.18, -0.86], [-0.2, 0.18, -0.86], [-0.34, 0.18, -0.8], [-0.38, 0.17, -0.5], [-0.39, 0.17, 0], [-0.41, 0.16, 0.5], [-0.4, 0.15, 0.78], [-0.3, 0.15, 0.86]], t, RED, true, 96);
  P.tube([[0.2, 0.15, 0.86], [0.19, 0.24, 0.9], [0.1, 0.28, 0.92], [-0.1, 0.28, 0.92], [-0.19, 0.24, 0.9], [-0.2, 0.15, 0.86]], t * 0.85, RED);              // the front bumper hoop
  P.tube([[0.36, 0.17, 0.3], [0.33, 0.33, 0.2], [0.2, 0.46, 0.17], [0, 0.49, 0.18], [-0.2, 0.46, 0.17], [-0.33, 0.33, 0.2], [-0.36, 0.17, 0.3]], t, RED);      // the hoop that holds the wheel
  P.tube([[0, 0.16, 0.74], [0, 0.33, 0.44], [0, 0.49, 0.18]], t * 0.9, RED);                                                                                  // and its brace to the nose
  for (const s of [1, -1]) {
    P.tube([[s * 0.39, 0.17, 0.08], [s * 0.42, 0.29, 0.0], [s * 0.42, 0.37, -0.12], [s * 0.36, 0.4, -0.34], [s * 0.3, 0.41, -0.42]], t, RED);                      // side rails by the seat
  }
  P.tube([[0.25, 0.17, -0.42], [0.25, 0.55, -0.47], [0.2, 0.8, -0.54], [0, 0.88, -0.56], [-0.2, 0.8, -0.54], [-0.25, 0.55, -0.47], [-0.25, 0.17, -0.42]], t, RED);   // the hoop behind the seat
  for (const z of [0.55, 0.12, -0.4]) P.cyl(t, t, 0.78, RED, [0, 0.165, z, 0, 0, Math.PI / 2], 8);
  P.cyl(0.02, 0.024, 0.1, '#2a2c2f', [0.3, 0.2, -0.84], 8);                     // the flag's socket
  // ---- axles, tie rods, the steel floor pan with its bolts
  P.cyl(0.018, 0.018, 0.92, DARK, [0, 0.2, 0.55, 0, 0, Math.PI / 2], 8); P.cyl(0.02, 0.02, 1.0, METAL, [0, R_REAR, -0.55, 0, 0, Math.PI / 2], 8);
  P.cyl(0.009, 0.009, 0.8, BLACK, [0, 0.2, 0.68, 0, 0, Math.PI / 2], 6);
  for (const s of [1, -1]) P.cyl(0.008, 0.008, 0.62, BLACK, [s * 0.36, 0.215, 0.3, Math.PI / 2, 0, 0], 6);
  P.box(0.72, 0.012, 0.74, '#777a7c', [0, 0.176, 0.4]); P.box(0.3, 0.008, 0.4, '#6a6d70', [0, 0.184, 0.42]);
  for (const x of [-0.3, 0.3]) for (const z of [0.12, 0.7]) { P.box(0.08, 0.012, 0.08, '#a5a8aa', [x, 0.184, z]); P.cyl(0.015, 0.015, 0.016, '#c9cccd', [x, 0.195, z], 6); }
  // ---- the bucket seat: a padded base, and a rounded back that hugs you
  const pad = (w, h, d, r) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
    s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.03, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -(d - 0.03) / 2); g.deleteAttribute('uv'); return g; };
  P.add(pad(0.48, 0.42, 0.1, 0.06), BLACK, place(0, 0.245, -0.13, Math.PI / 2, 0, 0));
  { const s = new THREE.Shape(); s.moveTo(-0.24, 0); s.lineTo(0.24, 0); s.lineTo(0.235, 0.38); s.bezierCurveTo(0.22, 0.6, 0.12, 0.66, 0, 0.66); s.bezierCurveTo(-0.12, 0.66, -0.22, 0.6, -0.235, 0.38);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 10 }); g.deleteAttribute('uv');
    P.add(g, BLACK, place(0, 0.25, -0.395, -0.22, 0, 0)); }
  for (const s of [1, -1]) { P.add(pad(0.08, 0.34, 0.12, 0.035), '#1f2022', place(s * 0.215, 0.46, -0.35, -0.22, s * 0.25, 0)); P.add(pad(0.07, 0.36, 0.07, 0.03), '#1f2022', place(s * 0.22, 0.28, -0.12, Math.PI / 2, 0, 0)); }
  P.box(0.3, 0.006, 0.01, '#33353a', [0, 0.302, -0.12]);
  // ---- the engine: finned block, black cover, muffler, air filter, the pull cord (behind the seat, to the right)
  const ex = -0.06, ez = -0.72;
  P.box(0.24, 0.2, 0.24, '#7c7f82', [ex, 0.36, ez]); for (let i = 0; i < 6; i++) P.box(0.3 - i * 0.008, 0.012, 0.28, '#a3a6a8', [ex + 0.02, 0.31 + i * 0.026, ez]);
  P.add(pad(0.38, 0.19, 0.3, 0.045), BLACK, place(ex, 0.56, ez)); P.box(0.4, 0.014, 0.32, '#2a2c2f', [ex, 0.49, ez]);
  P.cyl(0.048, 0.052, 0.045, '#26282b', [ex + 0.04, 0.682, ez], 12); P.cyl(0.04, 0.04, 0.02, '#33363a', [ex + 0.04, 0.712, ez], 12);
  P.add(pad(0.15, 0.14, 0.2, 0.025), '#46423e', place(ex + 0.27, 0.55, ez - 0.05)); for (let i = 0; i < 4; i++) P.box(0.012, 0.012, 0.15, '#1c1a18', [ex + 0.355, 0.51 + i * 0.027, ez - 0.05]);
  P.cyl(0.034, 0.034, 0.08, '#8a6a50', [ex + 0.3, 0.56, ez - 0.19, Math.PI / 2, 0, 0], 10); P.tube([[ex + 0.1, 0.4, ez - 0.1], [ex + 0.2, 0.41, ez - 0.14], [ex + 0.27, 0.48, ez - 0.1]], 0.02, '#8a6a50');
  P.cyl(0.085, 0.085, 0.05, '#1b1c1e', [ex, 0.38, ez - 0.14, Math.PI / 2, 0, 0], 14); P.cyl(0.018, 0.018, 0.03, '#e9a21c', [ex + 0.1, 0.29, ez + 0.13, 1.2, 0, 0], 8);
  P.tube([[ex - 0.08, 0.47, ez + 0.13], [ex - 0.12, 0.4, ez + 0.16], [ex - 0.08, 0.31, ez + 0.13]], 0.007, '#f0c51c');
  // the clutch and the two sprockets the chain runs on, out in the open on the right
  const cx = -0.31, A = [0.4, -0.74], B = [R_REAR, -0.55], ra = 0.045, rb = 0.1;
  P.cyl(0.02, 0.02, 0.12, METAL, [cx + 0.07, A[0], A[1], 0, 0, Math.PI / 2], 8); P.cyl(0.062, 0.062, 0.035, '#55585c', [cx + 0.035, A[0], A[1], 0, 0, Math.PI / 2], 14);
  P.cyl(ra, ra, 0.014, '#b3b6b8', [cx, A[0], A[1], 0, 0, Math.PI / 2], 12); P.cyl(rb, rb, 0.012, '#a9a49b', [cx, B[0], B[1], 0, 0, Math.PI / 2], 20);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; P.box(0.01, 0.018, 0.012, '#8f8a82', place(cx, B[0] + Math.cos(a) * (rb + 0.006), B[1] + Math.sin(a) * (rb + 0.006), a, 0, 0)); }
  body.add(P.mesh(bodyMat));

  // the turbo, bolted on the left of the engine: a snail of a housing, its pipes, and a stubby exhaust. It glows as it heats.
  const hot = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.55, emissive: '#ff3a08', emissiveIntensity: 0 }), H = new Parts(), hx = ex + 0.29, hy = 0.4, hz = ez + 0.06;
  H.add(new THREE.TorusGeometry(0.052, 0.034, 9, 18), '#b9bcbf', place(hx, hy, hz, 0, Math.PI / 2, 0)); H.cyl(0.036, 0.046, 0.07, '#d3d6d8', [hx + 0.045, hy, hz, 0, 0, Math.PI / 2], 14); H.cyl(0.028, 0.028, 0.075, '#2b2d30', [hx + 0.048, hy, hz, 0, 0, Math.PI / 2], 12); H.cyl(0.05, 0.05, 0.03, '#96999c', [hx - 0.045, hy, hz, 0, 0, Math.PI / 2], 14);
  H.tube([[hx - 0.02, hy - 0.05, hz], [hx - 0.05, hy - 0.1, hz - 0.05], [ex + 0.12, 0.31, ez - 0.02]], 0.018, '#a8733f'); H.tube([[hx, hy + 0.075, hz], [hx - 0.01, hy + 0.12, hz - 0.03], [hx - 0.04, 0.53, hz - 0.06]], 0.02, '#c9ccce');
  H.tube([[hx, hy - 0.03, hz - 0.05], [hx + 0.01, hy - 0.04, hz - 0.14], [hx + 0.02, hy + 0.0, hz - 0.27]], 0.023, '#8b7a6c'); body.add(H.mesh(hot));

  // the soda you pour on it: only there while it is being poured
  const soda = new THREE.Group(); { const L = new Parts(), prof = [[0, 0], [0.036, 0.002], [0.038, 0.09], [0.03, 0.13], [0.014, 0.17], [0.013, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.LatheGeometry(prof, 14); g.deleteAttribute('uv'); L.add(g, '#4a1f10', null); L.cyl(0.0392, 0.0392, 0.05, '#d3302a', [0, 0.06, 0], 14); L.cyl(0.0396, 0.0396, 0.012, '#f6efdc', [0, 0.06, 0], 14); const m = L.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15 })); m.position.y = -0.1; soda.add(m); soda.scale.setScalar(1.7); soda.visible = false; body.add(soda); }

  // the chain: a loop round the two sprockets, its links sliding along as the back wheels turn
  const loop = [], ang = Math.atan2(B[0] - A[0], B[1] - A[1]), n0 = ang + Math.PI / 2;
  for (let i = 0; i <= 8; i++) { const a = n0 + Math.PI * i / 8; loop.push(new THREE.Vector3(cx, A[0] + Math.sin(a) * ra, A[1] + Math.cos(a) * ra)); }
  for (let i = 0; i <= 10; i++) { const a = n0 + Math.PI + Math.PI * i / 10; loop.push(new THREE.Vector3(cx, B[0] + Math.sin(a) * rb, B[1] + Math.cos(a) * rb)); }
  const curve = new THREE.CatmullRomCurve3(loop, true, 'centripetal'), chain = chainTex(), links = Math.round(curve.getLength() / 0.04);
  chain.repeat.set(links, 2);
  const chainMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.011, 5, true), new THREE.MeshStandardMaterial({ map: chain, roughness: 0.5, metalness: 0.4 }));
  chainMesh.scale.x = 1; chainMesh.castShadow = true; body.add(chainMesh);

  // the DIRT DOG 212 sticker on both sides and the back of the cover
  const st = muddy(new THREE.MeshStandardMaterial({ map: sticker(), roughness: 0.45 }), uMud, '0.5');
  const stick = (x, z, ry, w) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), st); m.position.set(x, 0.565, z); m.rotation.y = ry; body.add(m); };
  stick(ex - 0.2095, ez, -Math.PI / 2, 0.29); stick(ex, ez - 0.1535, Math.PI, 0.33);

  // ---- the steering wheel: a foam grip on three drilled spokes, on its column
  const wheel = new THREE.Group(), W = new Parts();
  W.add(new THREE.TorusGeometry(0.135, 0.021, 8, 26), '#1b1c1e', null); for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; W.add(new THREE.TorusGeometry(0.0212, 0.0024, 4, 8), '#2d2f33', place(Math.cos(a) * 0.135, Math.sin(a) * 0.135, 0, Math.PI / 2, 0, 0).multiply(place(0, 0, 0, 0, a, 0))); }
  for (const a of [Math.PI / 2, Math.PI / 2 + 2.09, Math.PI / 2 - 2.09]) { W.box(0.12, 0.028, 0.006, '#aeb1b3', [Math.cos(a) * 0.065, Math.sin(a) * 0.065, 0, 0, 0, a]); W.cyl(0.007, 0.007, 0.008, '#26282b', [Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0, Math.PI / 2, 0, 0], 6); }
  W.cyl(0.03, 0.03, 0.02, '#8d9093', [0, 0, 0, Math.PI / 2, 0, 0], 10); W.box(0.02, 0.03, 0.026, '#e6b01e', [0, 0.135, 0.0]);      // (a strip of tape at the top, so you can see it turn)
  wheel.add(W.mesh(bodyMat));
  const column = new THREE.Group(); column.position.set(0, 0.555, 0.115); column.rotation.set(0.62, 0, 0); column.rotation.order = 'YXZ';
  const post = new Parts(); post.cyl(0.013, 0.013, 0.1, METAL, [0, 0, 0.05, Math.PI / 2, 0, 0], 8); column.add(post.mesh(bodyMat), wheel); body.add(column);

  // ---- the pedals: brake on the left, gas on the right, each on its own hinge on the floor. They go down as you press
  const pedals = [1, -1].map((s) => {
    const g = new THREE.Group(), Q = new Parts(), stop = s > 0, w = stop ? 0.12 : 0.085, h = stop ? 0.09 : 0.155, y = 0.15;
    Q.cyl(0.014, 0.014, 0.1, DARK, [0, 0, 0, 0, 0, Math.PI / 2], 8); Q.tube([[0, 0, 0], [0, 0.07, 0.025], [0, y, 0]], 0.011, METAL, false, 8, 6);
    Q.box(w + 0.014, h + 0.014, 0.012, '#d9dcde', [0, y, -0.004, 0.25, 0, 0]); Q.box(w, h, 0.012, stop ? '#c4141c' : '#26282b', [0, y, -0.012, 0.25, 0, 0]); for (let k = 0; k < (stop ? 3 : 5); k++) Q.box(w * 0.82, 0.009, 0.008, stop ? '#f3ede0' : '#9a9ea2', [0, y + ((k + 0.5) / (stop ? 3 : 5) - 0.5) * h * 0.9, -0.02 + ((k + 0.5) / (stop ? 3 : 5) - 0.5) * h * 0.22, 0.25, 0, 0]);
    g.add(Q.mesh(bodyMat)); g.position.set(s * 0.265, 0.175, 0.7); g.rotation.x = -0.18; body.add(g); return { g, at: 0 };
  });

  // ---- the wheels: knobby tyres on white rims, bigger at the back
  const tyre = (r, w) => {
    const T = new Parts(), prof = [], rr = r * 0.5;
    for (const [x, y] of [[-0.42, rr], [-0.5, r * 0.72], [-0.44, r * 0.88], [-0.25, r * 0.945], [0, r * 0.955], [0.25, r * 0.945], [0.44, r * 0.88], [0.5, r * 0.72], [0.42, rr]]) prof.push(new THREE.Vector2(y, x * w));
    const lathe = new THREE.LatheGeometry(prof, 20); lathe.deleteAttribute('uv'); T.add(lathe, '#1d1e20', place(0, 0, 0, 0, 0, Math.PI / 2));
    const n = 17;
    for (let i = 0; i < n; i++) for (const [x, off, sc] of [[-0.17, 0, 1], [0.17, 0.5, 1], [-0.42, 0.5, 0.8], [0.42, 0, 0.8]]) {
      const a = (i + off) / n * Math.PI * 2, rad = r * (sc === 1 ? 0.968 : 0.9);
      T.box(w * 0.24, r * 0.09, r * 0.22, ['#26282a', '#2c2e30'][i % 2], place(x * w, Math.cos(a) * rad, Math.sin(a) * rad, a, 0, 0));
    }
    for (const s of [1, -1]) {
      T.cyl(r * 0.5, r * 0.5, 0.012, RIM, [s * w * 0.4, 0, 0, 0, 0, Math.PI / 2], 18); T.add(new THREE.TorusGeometry(r * 0.49, 0.011, 5, 18), '#fffdf6', place(s * w * 0.42, 0, 0, 0, Math.PI / 2, 0));
      T.cyl(r * 0.2, r * 0.24, 0.03, '#d8d4ca', [s * w * 0.44, 0, 0, 0, 0, Math.PI / 2], 10); T.cyl(0.018, 0.018, 0.05, '#6e6a64', [s * w * 0.47, 0, 0, 0, 0, Math.PI / 2], 6);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; T.cyl(0.0085, 0.0085, 0.02, '#4c4944', [s * w * 0.42, Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35, 0, 0, Math.PI / 2], 6); }
    }
    return T.bake();
  };
  const gF = tyre(R_FRONT, 0.15), gR = tyre(R_REAR, 0.21);
  const wheels = [[0.5, 0.55, gF, R_FRONT], [-0.5, 0.55, gF, R_FRONT], [0.54, -0.55, gR, R_REAR], [-0.54, -0.55, gR, R_REAR]].map(([x, z, g, r], i) => {
    const pivot = new THREE.Group(), m = new THREE.Mesh(g, wheelMat); m.castShadow = true; m.receiveShadow = true; m.rotation.x = R() * 6;
    pivot.position.set(x, r, z); pivot.add(m); group.add(pivot);
    return { pivot, m, r, x, z, front: i < 2, y: 0 };
  });

  const s = { body, wheels, pedals };
  return {
    group, ...s, setMud(v) { uMud.value = v; }, setShade(k) { bodyMat.color.setScalar(k); wheelMat.color.setScalar(k); hot.color.setScalar(k); st.color.setScalar(k); },
    // place it from the driving numbers: `d` is drive.js's state, world.heightAt lets each wheel ride its own ground
    // where things come out of, in the world: the engine's top, the turbo's exhaust, the bottle's mouth
    point(name, v) { const p = { engine: [ex + 0.2, 0.6, ez - 0.02], exhaust: [hx + 0.02, hy, hz - 0.3], mouth: [ex + 0.24, 0.8, ez - 0.02], flag: [0.3, 0.2, -0.84], flagUp: [0.3, 1.2, -0.88] }[name]; return body.localToWorld(v.set(p[0], p[1], p[2])); },
    update(d, world, dt, tb = null, shudder = 1) {
      group.position.set(d.x, d.y, d.z); group.rotation.set(-d.pitch, d.yaw, d.roll, 'YXZ');
      body.position.y = d.h; body.rotation.set(-d.p, 0, -d.r);
      const c = Math.cos(d.yaw), sn = Math.sin(d.yaw);
      for (const w of wheels) {
        // each wheel moves a little up and down on its own; in the air it droops
        const wx = d.x + c * w.x + sn * w.z, wz = d.z - sn * w.x + c * w.z;
        const want = d.air ? -0.035 : d.ride ? 0 : Math.max(-0.05, Math.min(0.06, world.heightAt(wx, wz) - (d.y + Math.sin(d.pitch) * w.z + Math.sin(d.roll) * w.x)));
        w.y += (want - w.y) * Math.min(1, dt * 30); w.pivot.position.y = w.r + w.y;
        if (w.front) { w.pivot.rotation.y = -d.steer; w.m.rotation.x += d.vf / w.r * dt; } else w.m.rotation.x += d.rearSpeed / w.r * dt;
      }
      wheel.rotation.z = d.steer * 3.4;
      pedals.forEach((q, i) => { q.at += (((i ? d.pGas : d.pBrake) || 0) - q.at) * Math.min(1, dt * 18); q.g.rotation.x = -0.24 + q.at * 0.8; });
      chain.offset.x -= d.rearSpeed * dt * 0.1 / R_REAR / 0.04;
      uMud.value += (d.mud - uMud.value) * Math.min(1, dt * 3);
      // it shivers when it idles and buzzes as it revs, like a mower
      if (tb) {
        hot.emissiveIntensity = Math.pow(Math.max(0, tb.heat - 0.3) / 0.7, 1.6) * 2.2;
        soda.visible = tb.pour > 0; if (soda.visible) { const k = 1 - tb.pour / 1.1, tip = Math.min(1, k * 4) * Math.min(1, (1 - k) * 5); soda.position.set(ex + 0.42 - 0.05 * tip, 0.9 + (1 - tip) * 0.14, ez - 0.02); soda.rotation.z = 0.2 + tip * 2.0; }
        // near the red it shudders
        const q = tb.near * shudder, n = performance.now() / 1000; body.position.y += (Math.sin(n * 118) + Math.sin(n * 83)) * 0.0055 * q; body.rotation.z += Math.sin(n * 97) * 0.016 * q; body.rotation.x += Math.sin(n * 109) * 0.011 * q;
      }
      const buzz = d.on === false ? 0 : 0.0016 + d.revs * 0.0014, tt = performance.now() / 1000;
      body.position.y += Math.sin(tt * 71) * buzz; body.rotation.z += Math.sin(tt * 57) * buzz * 0.8;
    },
  };
}
