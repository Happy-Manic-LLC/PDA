// Go-kart test: rain on the windshield, from the driver's seat of the three trucks: drops that gather, run and are gone again where a wiper has just been,
// and the two wipers, slow in light rain and quick in heavy. One flat piece of glass with everything on it worked out by the graphics card: for each place
// on it, how long ago a blade went over it. It hangs on the dashboard (cab.js) and is only there when it is raining or the truck has just been through a
// puddle (weatherview.js). Not in PLEASE DRINK AGAIN.
import * as THREE from 'three';
import { R } from './weather.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), FAR = 1.24, A0 = 0.10, A1 = 1.72, LEN = 0.86, PIV = [[-0.74, -0.53], [0.16, -0.53]];
export function buildGlass(cab, { phone, sky }) {
  const U = { uT: { value: 0 }, uAt: { value: 0 }, uCycle: { value: 1 }, uSweep: { value: 1 }, uFall: { value: 0 }, uHit: { value: 0 }, uSky: sky }, s = { at: 0, on: 0, hit: 0, sweep: 1, cycle: 2 }, root = new THREE.Group(); root.visible = false; cab.root.add(root);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT, uAt, uCycle, uSweep, uFall, uHit; uniform vec3 uSky; float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      // how long ago a blade was here: it goes there and back in uSweep seconds, then waits until uCycle is over
      float since(vec2 p, vec2 c) { vec2 q = p - c; float r = length(q), a = atan(q.y, q.x), u = (a - ${A0.toFixed(2)}) / ${(A1 - A0).toFixed(2)}; if (r < 0.12 || r > ${LEN.toFixed(2)} || u < 0.0 || u > 1.0) return 99.0; float f = acos(1.0 - 2.0 * u) / 6.2831853, t1 = f * uSweep, t2 = (1.0 - f) * uSweep; return min(mod(uAt - t1, uCycle), mod(uAt - t2, uCycle)); }
      vec2 drops(vec2 p, float n, float age, float seed, float run) { vec2 q = p * n; float col = h1(vec2(floor(q.x), seed)); q.y += run * uT * (0.25 + col * 1.6); vec2 c = floor(q), f = fract(q) - 0.5; float h = h1(c + seed), k = h1(c * 1.7 + seed + 3.1); vec2 o = (vec2(k, fract(k * 17.3)) - 0.5) * 0.55; float big = 0.10 + 0.27 * h * h, d = length((f - o) * vec2(1.0, 0.82)), a = step(k, clamp(age * 0.9, 0.0, 1.0) * (0.22 + 0.46 * uFall)) * smoothstep(big, big * 0.72, d); return vec2(a, (f.y - o.y) / big); }
      void main() { float age = min(since(vP, vec2(${PIV[0]})), since(vP, vec2(${PIV[1]}))), w = smoothstep(0.55, 0.05, age) * step(age, 50.0); vec2 a = drops(vP, 15.0, age, 1.0, 0.0), b = drops(vP, 27.0, age, 7.0, 0.0), c = drops(vP * vec2(1.0, 0.45), 11.0, age, 13.0, 0.7); vec2 m = a.x > b.x ? a : b; if (c.x > m.x) m = c; float film = 0.05 * uFall * (1.0 - w) + uHit * (0.30 + 0.35 * h1(floor(vec2(vP.x * 38.0, vP.y * 5.0 + uT * 9.0)))) * (age > 50.0 ? 1.0 : smoothstep(0.0, 0.5, age)); 
        // a drop shows the world upside down: dark on top, sky at the bottom, with a bright edge
        vec3 col = mix(uSky * 1.18 + 0.05, uSky * 0.22, smoothstep(-0.7, 0.75, m.y)); float edge = smoothstep(1.75, 1.25, abs(vP.x)) * smoothstep(0.95, 0.72, abs(vP.y)), al = m.x * 0.52; col = mix(uSky * 1.1, col, al / max(0.001, al + film)); gl_FragColor = vec4(col, clamp(al + film, 0.0, 0.85) * edge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); mesh.renderOrder = 58; root.add(mesh);
  // the blades: an arm, and the rubber on the end of it, a little in front of the glass on the driver's side so that they are never lost in it
  const dark = new THREE.MeshLambertMaterial({ color: '#15161a' }), steel = new THREE.MeshLambertMaterial({ color: '#3a3d44' }), arms = PIV.map(([x, y]) => { const g = new THREE.Group(), box = (w, h, d, px, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.x = px; g.add(q); }; box(LEN * 0.62, 0.016, 0.012, LEN * 0.31, steel); box(LEN * 0.74, 0.024, 0.01, LEN * 0.63, dark); box(0.06, 0.05, 0.03, 0, dark); g.position.set(x, y, 0.012); root.add(g); return g; });
  void phone;
  return {
    s, root,
    update(dt, seated, big, covered) {
      const fall = covered ? 0 : R.fall; s.hit = Math.max(s.hit - dt * 1.5, big > 0.8 ? 1 : 0); s.on = fall > 0.02 || s.hit > 0 ? 3 : s.on - dt; root.visible = seated && R.on && s.on > 0; if (!root.visible) { s.at = 0; return; }
      // (the picture of it is made looking out from behind: x runs the other way from the truck's)
      const [x, y, z] = [cab.at?.()[0] || 0, cab.at?.()[1] || 0, cab.at?.()[2] || 0]; root.position.set(-x, -y + 0.04, FAR - z); root.rotation.set(0.0, Math.PI, 0);
      U.uT.value += dt; s.at += dt; if (s.at > s.cycle) { s.at -= s.cycle; s.sweep = fall > 0.6 || s.hit > 0 ? 0.78 : 1.15; s.cycle = s.sweep + (fall > 0.6 || s.hit > 0 ? 0.05 : fall > 0.2 ? 0.9 : 1.9); } U.uAt.value = s.at; U.uCycle.value = s.cycle; U.uSweep.value = s.sweep; U.uFall.value += (fall - U.uFall.value) * clamp(dt * 1.5); U.uHit.value = s.hit * 0.8;
      const k = s.at < s.sweep ? 0.5 - 0.5 * Math.cos(s.at / s.sweep * 6.2831853) : 0; for (const g of arms) g.rotation.z = A0 + (A1 - A0) * k;
    },
  };
}
