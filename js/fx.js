// Foam spray, cold CO2 vapour, the fizzing head of foam at the mouth, and screen shake.
import * as THREE from 'three';
import { softDiscTexture, bottleOutline, liquidShape, BOTTLE_TOP } from './bottle.js';

const MIST = 0, BUBBLE = 1, DROP = 2;

export class Foam {
  constructor(scene) {
    this.N = 1100;
    this.p = [];
    this.emitters = [];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.N * 3), 3));
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(this.N), 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(this.N), 1));
    g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(this.N), 1));
    g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(this.N), 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { scale: { value: 600 } },
      vertexShader: `attribute float size; attribute float alpha; attribute float tint; attribute float kind;
        varying float vA; varying float vT; varying float vK; uniform float scale;
        void main(){ vA = alpha; vT = tint; vK = kind; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; varying float vT; varying float vK;
        void main(){
          if (vA <= 0.0) discard;
          vec2 q = gl_PointCoord * 2.0 - 1.0; float d = length(q);
          if (d > 1.0) discard;
          // tint 0 = cherry pink, 1 = nearly white
          vec3 col = mix(vec3(1.0,0.42,0.5), vec3(1.0,0.96,0.97), vT);
          float a;
          if (vK < 0.5) a = (1.0 - d) * (1.0 - d);                       // mist: a soft puff
          else if (vK < 1.5) {                                           // a bubble: clear middle, bright skin, a glint
            float skin = smoothstep(0.5, 0.86, d) * (1.0 - smoothstep(0.9, 1.0, d));
            float glint = smoothstep(0.34, 0.0, length(q - vec2(-0.36, -0.36)));
            a = 0.1 + 0.75 * skin + 0.95 * glint;
            col = mix(col, vec3(1.0), 0.55 * skin + glint);
          } else a = 1.0 - smoothstep(0.45, 1.0, d);                     // a droplet
          gl_FragColor = vec4(col, a * vA);
        #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 20;
    scene.add(this.points);

    // cold vapour puffs
    this.fogTex = softDiscTexture('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)');
    this.fog = [];
    for (let i = 0; i < 24; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.fogTex, transparent: true, depthWrite: false, opacity: 0, color: 0xf2f4ff }));
      s.renderOrder = 21; s.visible = false;
      scene.add(s);
      this.fog.push({ s, life: 0, max: 1 });
    }
  }

  _add(q) { if (this.p.length < this.N) this.p.push(q); }

  // The pop itself: a puff of pink mist, a burst of small bubbles, a fan of bright droplets, and a cold vapour cloud.
  burst(origin, strength = 1) {
    if (strength <= 0) return;
    const q = this.quality ?? 1;      // main.js turns this down when the frame rate drops
    const nMist = 45 * strength * q, nBub = 170 * strength * q, nDrops = 200 * strength * q;
    for (let i = 0; i < nMist; i++) {
      const a = Math.random() * Math.PI * 2, sp = Math.pow(Math.random(), 0.7);
      this._add({ kind: MIST, x: origin.x + Math.cos(a) * 0.5 * sp, y: origin.y, z: origin.z + Math.sin(a) * 0.5 * sp,
        vx: Math.cos(a) * 12 * sp, vy: 18 + Math.random() * 50 * Math.min(strength, 1.6), vz: Math.sin(a) * 12 * sp,
        life: 0, max: 0.35 + Math.random() * 0.45, size: 0.3 + Math.random() * 0.5, grow: 2.2, g: 160, drag: 3, a0: 0.4, tint: Math.random() * 0.5 });
    }
    for (let i = 0; i < nBub; i++) {
      const a = Math.random() * Math.PI * 2, sp = Math.pow(Math.random(), 0.6);
      this._add({ kind: BUBBLE, x: origin.x + Math.cos(a) * 0.6 * sp, y: origin.y, z: origin.z + Math.sin(a) * 0.6 * sp,
        vx: Math.cos(a) * 20 * sp, vy: 16 + Math.random() * 62 * Math.min(strength, 1.6), vz: Math.sin(a) * 20 * sp,
        life: 0, max: 0.45 + Math.random() * 0.9, size: 0.07 + Math.pow(Math.random(), 2) * 0.2, grow: 0.25, g: 150, drag: 3.2, a0: 1,
        wob: Math.random() * 6, tint: 0.25 + Math.random() * 0.6 });
    }
    for (let i = 0; i < nDrops; i++) {
      const a = Math.random() * Math.PI * 2, sp = 0.3 + Math.random();
      this._add({ kind: DROP, x: origin.x, y: origin.y + 0.1, z: origin.z,
        vx: Math.cos(a) * 32 * sp, vy: 45 + Math.random() * 90, vz: Math.sin(a) * 32 * sp,
        life: 0, max: 0.4 + Math.random() * 0.5, size: 0.05 + Math.random() * 0.09, grow: 0, g: 520, drag: 0.6, a0: 0.9, tint: 0.7 + Math.random() * 0.3 });
    }
    for (let i = 0; i < this.fog.length; i++) {
      const f = this.fog[i];
      f.life = -i * 0.025; f.max = 1.2 + Math.random() * 1.0;
      f.x = origin.x + (Math.random() - 0.5) * 0.8; f.y = origin.y + 0.3; f.z = origin.z + (Math.random() - 0.5) * 0.8;
      f.vx = (Math.random() - 0.5) * 8; f.vy = 7 + Math.random() * 12; f.vz = (Math.random() - 0.5) * 5;
      f.s0 = 1 + Math.random() * 1.5; f.s1 = 6 + Math.random() * 7 * Math.min(strength, 2); f.op = (0.2 + Math.random() * 0.18) * Math.min(strength, 1.5);
      f.s.visible = true;
    }
  }

  // Carbonation spritz that keeps coming from the mouth for a couple of seconds: fine droplets and bubbles that pop.
  spritz(getOrigin, getUp, strength = 1) {
    if (strength > 0) this.emitters.push({ getOrigin, getUp, strength, t: 0, dur: 2.6, acc: 0 });
  }

  _emit(dt) {
    this.emitters = this.emitters.filter((e) => (e.t += dt) < e.dur);
    for (const e of this.emitters) {
      const k = Math.pow(1 - e.t / e.dur, 1.6);
      e.acc += dt * 300 * e.strength * k * (this.quality ?? 1);
      const o = e.getOrigin(), up = e.getUp();
      while (e.acc > 1) {
        e.acc -= 1;
        const a = Math.random() * Math.PI * 2, r = Math.random() * 0.7;
        const bubble = Math.random() < 0.45;
        const v = (bubble ? 6 + Math.random() * 20 : 12 + Math.random() * 40) * (0.4 + 0.6 * k);
        this._add({ kind: bubble ? BUBBLE : DROP, x: o.x + Math.cos(a) * r, y: o.y, z: o.z + Math.sin(a) * r,
          vx: up.x * v + Math.cos(a) * 6, vy: up.y * v, vz: up.z * v + Math.sin(a) * 6,
          life: 0, max: bubble ? 0.3 + Math.random() * 0.6 : 0.25 + Math.random() * 0.45,
          size: bubble ? 0.05 + Math.pow(Math.random(), 2) * 0.13 : 0.03 + Math.random() * 0.06,
          grow: 0.3, g: bubble ? 110 : 260, drag: bubble ? 3 : 1.2, a0: bubble ? 1 : 0.9, wob: Math.random() * 6,
          tint: bubble ? 0.3 + Math.random() * 0.6 : 0.8 });
      }
    }
  }

  update(dt) {
    const at = this.points.geometry.attributes;
    const pos = at.position.array, size = at.size.array, alpha = at.alpha.array, tint = at.tint.array, kind = at.kind.array;
    this._emit(dt);
    this.p = this.p.filter((q) => (q.life += dt) < q.max);
    for (let i = 0; i < this.N; i++) {
      const q = this.p[i];
      if (!q) { alpha[i] = 0; continue; }
      const dr = 1 - (q.drag ?? 2) * dt;
      q.vy -= (q.g ?? 300) * dt; q.vx *= dr; q.vz *= dr; q.vy *= 1 - 0.5 * (q.drag ?? 2) * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      const w = q.wob !== undefined ? Math.sin(q.wob + q.life * 17) * 0.05 : 0;   // bubbles wobble as they go
      pos[i * 3] = q.x + w; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z;
      const k = q.life / q.max;
      tint[i] = q.tint ?? 0.5;
      kind[i] = q.kind ?? MIST;
      if (q.kind === BUBBLE) {      // a bubble holds, then pops: a quick swell and gone
        size[i] = q.size * (1 + (q.grow ?? 1) * q.life) * (k > 0.9 ? 1 + (k - 0.9) * 5 : 1);
        alpha[i] = (q.a0 ?? 1) * Math.min(1, q.life * 30) * (k > 0.9 ? 1 - (k - 0.9) * 10 : 1);
      } else {
        size[i] = q.size * (1 + (q.grow ?? 1) * q.life);
        alpha[i] = (q.a0 ?? 0.9) * (1 - k);
      }
    }
    at.position.needsUpdate = at.size.needsUpdate = at.alpha.needsUpdate = at.tint.needsUpdate = at.kind.needsUpdate = true;

    for (const f of this.fog) {
      if (!f.s.visible) continue;
      f.life += dt;
      if (f.life < 0) { f.s.material.opacity = 0; continue; }
      const k = f.life / f.max;
      if (k >= 1) { f.s.visible = false; continue; }
      f.vx *= 1 - 1.5 * dt; f.vy *= 1 - 1.2 * dt;
      f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
      f.s.position.set(f.x, f.y, f.z);
      const sc = f.s0 + (f.s1 - f.s0) * (1 - Math.pow(1 - k, 2));
      f.s.scale.set(sc, sc, 1);
      f.s.material.opacity = f.op * Math.sin(Math.PI * Math.min(1, k * 1.6 + 0.05)) * (1 - k);
    }
  }
}

// ---------- the head of foam ----------
// Froth is drawn, not modelled: a pattern of packed bubbles (two sizes of cells) that drifts, with
// bright walls between the bubbles, the soda's colour showing through the big ones, a glint on each,
// and cells that open and close so it looks like it is fizzing away.
const FROTH_GLSL = `
  uniform vec3 foamPink, foamSoda;     // (the pink between the bubbles, and the soda seen through a big one: see FoamHead)
  vec3 hash3(vec3 p){
    p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
    return fract(sin(p) * 43758.5453123);
  }
  // packed cells: distance to the nearest and second nearest bubble centre, the way to the nearest, and its number
  void cells(vec3 x, float t, out float f1, out float f2, out vec3 dv, out float id){
    vec3 n = floor(x), f = fract(x); f1 = 8.0; f2 = 8.0; dv = vec3(0.0); id = 0.0;
    for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec3 g = vec3(float(i), float(j), float(k));
      vec3 h = hash3(n + g);
      vec3 o = 0.5 + 0.36 * sin(t * (0.7 + h.z) + 6.2831 * h);
      vec3 r = g + o - f; float d = dot(r, r);
      if (d < f1) { f2 = f1; f1 = d; dv = r; id = h.x; } else if (d < f2) { f2 = d; }
    }
    f1 = sqrt(f1); f2 = sqrt(f2);
  }
  // colour of the froth at p; 'cover' is how solid it is there (bubble skins and fine foam are solid, open bubbles less)
  vec3 froth(vec3 p, vec3 n, vec3 v, float t, out float cover){
    float a1, a2, ida; vec3 da;
    cells(p, t, a1, a2, da, ida);
    float b1, b2, idb; vec3 db;
    cells(p * 3.6 + 7.3, t * 1.6, b1, b2, db, idb);
    // fine foam: each small cell is a little lit ball, pink in the gaps between them
    float blob = 1.0 - smoothstep(0.2, 0.64, b1);
    vec3 fine = mix(foamPink, vec3(1.0, 0.9, 0.9), blob);
    // about half the big cells hold a round bubble; each swells, holds and pops on its own clock
    float ph = fract(ida * 7.0 + t * (0.45 + ida * 0.6));
    float R = (0.3 + 0.14 * fract(ida * 5.3)) * smoothstep(0.0, 0.14, ph) * step(0.42, fract(ida * 3.7)) * (1.0 - step(0.86, ph));
    float inside = (1.0 - smoothstep(R - 0.025, R + 0.015, a1)) * smoothstep(0.0, 0.05, a2 - a1) * step(0.02, R);
    float skin = smoothstep(R - 0.13, R - 0.035, a1) * inside;
    vec3 inner = mix(foamSoda, fine, 0.3);                 // the soda's colour shows through a big bubble
    vec3 col = mix(fine, mix(inner, vec3(1.0, 0.93, 0.93), skin), inside);
    // light from up and to the left, wrapped round so the shaded side stays pink, not grey
    vec3 L = normalize(vec3(-0.45, 0.75, 0.5));
    col *= 0.62 + 0.38 * clamp(dot(n, L) * 0.6 + 0.5, 0.0, 1.0);
    float glint = smoothstep(0.5, 0.0, length(da + L * R * 0.55) / max(R, 0.05)) * inside;
    float pop = step(0.965, fract(idb * 31.0 + floor(t * 13.0) * 0.371)) * blob;         // little sparks as fine bubbles burst
    col += vec3(1.0, 0.97, 0.95) * (glint * 0.8 + pop * 0.4);
    float rim = pow(1.0 - max(dot(n, v), 0.0), 2.5);
    col += vec3(1.0, 0.9, 0.9) * rim * 0.16;
    cover = mix(0.4 + 0.6 * blob, 0.3 + 0.7 * skin, inside);
    return col;
  }`;

const HEAD_Y = BOTTLE_TOP - 0.15;   // where main.js seats the head on the bottle
const COLLAR_LEN = 7;               // how far down the neck the foam can run (cm)
let HEAD = null;
function headShared() {
  if (HEAD) return HEAD;
  const dome = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  // a sleeve round the outside of the neck, from the lip down
  const pts = bottleOutline();
  let top = 0;
  for (let i = 0; i < pts.length; i++) if (pts[i].y > pts[top].y) top = i;
  const prof = [];
  for (let i = 0; i <= top; i++) if (pts[i].y >= BOTTLE_TOP - COLLAR_LEN) prof.push(new THREE.Vector2(pts[i].x + 0.03, pts[i].y - HEAD_Y));
  prof.push(new THREE.Vector2(0.95, BOTTLE_TOP - HEAD_Y + 0.02));
  const collar = new THREE.LatheGeometry(prof, 64);
  const bubble = new THREE.IcosahedronGeometry(1, 2);
  HEAD = { dome, collar, bubble };
  return HEAD;
}

// Foam that wells up out of the mouth, fizzes, and sinks back; a shaken bottle sends it running down the neck.
export class FoamHead {
  // tint: { foam, soda } css colours for a brand whose foam is not the usual cherry pink (foamTint in config/bottles.json)
  constructor(tint = null) {
    const s = headShared();
    this.mesh = new THREE.Group();
    this.mesh.visible = false;
    this.seed = Math.random() * 50;
    const pink = tint?.foam ? new THREE.Color(tint.foam) : new THREE.Color(0.83, 0.44, 0.5);
    const soda = tint?.foam && tint.soda ? new THREE.Color(tint.soda).multiplyScalar(0.55) : new THREE.Color(0.52, 0.09, 0.13);
    const bub = tint?.foam ? pink.clone().lerp(new THREE.Color(1, 1, 1), 0.35) : new THREE.Color(0.95, 0.5, 0.56);
    const u = this.u = { time: { value: 0 }, opacity: { value: 1 }, dims: { value: new THREE.Vector3(1, 1, 1) }, len: { value: 0 }, seed: { value: this.seed },
      foamPink: { value: pink }, foamSoda: { value: soda }, bubPink: { value: bub } };

    this.dome = new THREE.Mesh(s.dome, new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `uniform float time; uniform vec3 dims; varying vec3 vP; varying vec3 vN; varying vec3 vV;
        void main(){
          vec3 p = position;
          // the top heaves; the edge stays on the lip
          float n = sin(p.x * 5.1 + time * 2.3) * sin(p.z * 4.7 - time * 1.9) + 0.6 * sin(p.y * 8.0 + p.x * 3.0 + time * 3.1) + 0.5 * sin(p.z * 9.0 - p.y * 4.0 + time * 2.6);
          p += normal * n * 0.07 * smoothstep(0.0, 0.3, position.y);
          vP = p * dims;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vN = normalize(normalMatrix * normal); vV = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform float time, opacity; varying vec3 vP; varying vec3 vN; varying vec3 vV;
        ${FROTH_GLSL}
        void main(){
          vec3 n = normalize(vN), v = normalize(vV);
          float cover;
          vec3 col = froth(vP * 3.3 - vec3(0.0, time * 0.45, 0.0), n, v, time, cover);
          // at the outline you see single bubbles, not a hard edge
          float a = opacity * mix(cover * cover, 1.0, smoothstep(0.1, 0.5, max(dot(n, v), 0.0)));
          if (a < 0.03) discard;
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }`,
      transparent: true,
    }));
    this.dome.renderOrder = 5;

    this.collar = new THREE.Mesh(s.collar, new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `uniform float time, len, seed; varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vEdge;
        const float TOP = ${(BOTTLE_TOP - HEAD_Y).toFixed(3)};
        // the foam runs further down in a few tongues than it does between them
        float reach(float ang){ return len * (0.22 + 0.78 * pow(0.5 + 0.5 * sin(ang * 2.0 + seed), 2.0) * (0.65 + 0.35 * sin(ang * 5.0 + seed * 1.7))); }
        void main(){
          float ang = atan(position.z, position.x);
          float d = TOP - position.y;
          vEdge = reach(ang) - d;
          float thick = 0.19 * smoothstep(0.0, 0.9, vEdge) * (0.6 + 0.4 * sin(ang * 7.0 + position.y * 5.0 + time * 2.0) * sin(position.y * 3.1 - ang * 3.0 + seed));
          vec3 p = position + normal * thick;
          vP = p;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vN = normalize(normalMatrix * normal); vV = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform float time, opacity; varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vEdge;
        ${FROTH_GLSL}
        void main(){
          if (vEdge < 0.0) discard;
          vec3 n = normalize(vN), v = normalize(vV);
          float cover;
          vec3 col = froth(vP * 3.3 + vec3(0.0, time * 0.7, 0.0), n, v, time, cover);
          // a ragged, bubbly front
          float a = opacity * clamp(vEdge * 1.5 + (cover - 0.8) * 2.2, 0.0, 1.0);
          if (a < 0.03) discard;
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
    }));
    this.collar.renderOrder = 5;
    this.collar.visible = false;

    // loose bubbles sitting on the froth: each swells, holds a moment and pops
    this.NB = 110;
    this.bub = [];
    for (let i = 0; i < this.NB; i++) this.bub.push({ on: false });
    this.bubbles = new THREE.InstancedMesh(s.bubble, new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main(){
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform float opacity; uniform vec3 bubPink; varying vec3 vN; varying vec3 vV;
        void main(){
          vec3 n = normalize(vN), v = normalize(vV);
          float rim = pow(1.0 - max(dot(n, v), 0.0), 2.2);
          vec3 L = normalize(vec3(-0.45, 0.75, 0.5));
          float glint = pow(max(dot(n, normalize(L + v)), 0.0), 70.0);
          vec3 col = mix(bubPink, vec3(1.0, 0.95, 0.95), rim) + glint;
          gl_FragColor = vec4(col, opacity * clamp(0.08 + 0.8 * rim + glint, 0.0, 1.0));
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
    }), this.NB);
    this.bubbles.renderOrder = 6;
    this.bubbles.frustumCulled = false;
    this.bubbles.count = this.NB;
    this._m = new THREE.Matrix4();
    for (let i = 0; i < this.NB; i++) this.bubbles.setMatrixAt(i, this._m.makeScale(0, 0, 0));

    // froth inside the bottle, from the top of the soda up the neck to the mouth (the shape of the bottle's inside)
    const cu = this.cu = { time: u.time, hi: { value: 0 }, levelW: { value: 0 }, opacity: { value: 1 }, foamPink: u.foamPink, foamSoda: u.foamSoda };
    this.column = new THREE.Mesh(liquidShape(), new THREE.ShaderMaterial({
      uniforms: cu,
      vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vWy;
        void main(){
          vP = position;
          vec4 w = modelMatrix * vec4(position, 1.0); vWy = w.y;
          vec4 mv = viewMatrix * w;
          vN = normalize(normalMatrix * normal); vV = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform float time, opacity, hi, levelW; varying vec3 vP; varying vec3 vN; varying vec3 vV; varying float vWy;
        ${FROTH_GLSL}
        void main(){
          // only above the soda (which stays level) and below the top of the foam
          if (vWy < levelW - 0.03 || vP.y > hi) discard;
          vec3 n = normalize(vN), v = normalize(vV);
          float cover;
          vec3 col = froth(vP * 3.3 - vec3(0.0, time * 1.1, 0.0), n, v, time, cover);
          float a = opacity * clamp((hi - vP.y) * 3.0 + (cover - 0.75) * 1.6, 0.0, 1.0);
          if (a < 0.03) discard;
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
    }));
    this.column.position.y = -HEAD_Y;       // the head sits at the mouth; this is in the bottle's own heights
    this.column.renderOrder = 1.6;          // inside the glass: after the soda, before the glass
    this.column.visible = false;

    this.mesh.add(this.column, this.dome, this.collar, this.bubbles);
    this.t = -1;
  }

  start() { this.t = 0; this.mesh.visible = true; for (const b of this.bub) b.on = false; }

  update(dt, mouthR, bottle) {
    if (this.t < 0) return;
    this.t += dt;
    const t = this.t, swell = this.amount ?? 1;
    const over = Math.max(0, swell - 1);                      // more than the mouth can hold: it runs down the neck
    const hold = 1.1 + over * 1.6, sink = 2.2;
    const neckSink = sink * 1.5, linger = 2.4, total = 0.3 + hold + neckSink + linger;
    const up = t < 0.3 ? t / 0.3 : t < 0.3 + hold ? 1 : Math.max(0, 1 - (t - 0.3 - hold) / sink);
    const e = 1 - Math.pow(1 - up, 3);
    const sx = mouthR * (0.93 + 0.3 * e * Math.min(swell, 1.4)), sy = 0.04 + 0.8 * e * swell;
    this.dome.scale.set(sx, sy, sx);
    const u = this.u;
    u.time.value = this.seed + t;
    u.dims.value.set(sx, sy, sx);
    u.opacity.value = Math.min(1, up * 2.5);
    // the collar: runs down while the head is up, then thins away with it
    const len = Math.min(COLLAR_LEN - 0.3, over * 9) * (1 - Math.exp(-t * 2.4));
    u.len.value = len;
    this.collar.visible = len > 0.25 && up > 0;
    this.dome.visible = this.bubbles.visible = up > 0;

    // inside the neck: the foam shoots up from the soda to the mouth, stays while the head is up,
    // then sinks back to a thin layer on the soda, which fizzes away last
    this.column.visible = !!bottle && bottle.fill > 0.004;
    if (this.column.visible) {
      const lvl = bottle.levelY(), topY = HEAD_Y, skin = 0.32;
      const rise = Math.min(1, t / 0.22);
      const frac = t < 0.3 + hold ? 1 - Math.pow(1 - rise, 2) : Math.max(0, 1 - (t - 0.3 - hold) / neckSink);
      this.cu.hi.value = lvl + skin * Math.min(1, t / 0.1) + Math.max(0, topY - lvl - skin) * Math.pow(frac, 1.6);
      this.cu.levelW.value = bottle.clip.constant;
      this.cu.opacity.value = Math.min(1, Math.max(0, 1 - (t - 0.3 - hold - neckSink) / linger) * 1.6);
    }

    // loose bubbles, more of them while the head is high
    const m = this._m;
    for (let i = 0; i < this.NB; i++) {
      let b = this.bub[i];
      if (!b.on) {
        if (Math.random() < up * 7 * dt) {
          const low = Math.random() < 0.35;     // a good share sit round the lip
          b = this.bub[i] = { on: true, life: 0, max: 0.2 + Math.random() * 0.9, th: Math.random() * Math.PI * 2,
            ph: low ? 1.2 + Math.random() * 0.37 : Math.acos(Math.random()), rf: 0.97 + Math.random() * 0.12,
            r: (0.04 + Math.pow(Math.random(), 2.4) * 0.15) * mouthR };
        } else { this.bubbles.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; }
      }
      b.life += dt;
      if (b.life >= b.max) { b.on = false; this.bubbles.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; }
      const k = b.life / b.max;
      const s = b.r * Math.min(1, b.life / 0.1) * (k > 0.93 ? 1.3 : 1);
      const sp = Math.sin(b.ph) * b.rf;
      m.makeScale(s, s, s).setPosition(Math.cos(b.th) * sp * sx, Math.cos(b.ph) * b.rf * sy + s * 0.4, Math.sin(b.th) * sp * sx);
      this.bubbles.setMatrixAt(i, m);
    }
    this.bubbles.instanceMatrix.needsUpdate = true;

    if (t > total) { this.mesh.visible = false; this.t = -1; }
  }
}

// Trauma-based screen shake applied as a CSS transform on the stage.
export class Shake {
  constructor(el) { this.el = el; this.trauma = 0; this.t = 0; }
  add(amount) { this.trauma = Math.min(1.2, this.trauma + amount); }
  update(dt, strength) {
    this.t += dt;
    this.trauma = Math.max(0, this.trauma - dt * 2.2);
    const k = this.trauma * this.trauma * strength;
    if (k < 1e-4) { this.el.style.transform = ''; return; }
    const n = (s) => Math.sin(this.t * 61 + s) * 0.6 + Math.sin(this.t * 97 + s * 2.3) * 0.4;
    const px = Math.min(window.innerWidth, window.innerHeight) * 0.022;
    this.el.style.transform = `translate(${n(1) * px * k}px, ${n(7) * px * k}px) rotate(${n(13) * 0.9 * k}deg) scale(${1 + 0.06 * Math.min(1, k)})`;
  }
}
