// Room plate behind the 3D scene, with an in-engine depth-of-field style blur:
// strong at the top of the room, easing to nearly sharp on the desk.
// For shooting rounds the same plate can also fade to the sharp photo and zoom in, glow softly over
// whatever you're aiming at, and make things you hit react (jiggle, swing, spin, flicker, static, squash).
import * as THREE from 'three';
import { T } from './tuning.js';

const blurFrag = `
precision highp float;
uniform sampler2D tex;
uniform vec2 texel;      // 1/size
uniform vec2 dir;        // (1,0) or (0,1)
uniform float amount;    // max radius in px
uniform float startY, fullY;
varying vec2 vUv;
void main() {
  float k = smoothstep(startY, fullY, vUv.y);
  float radius = amount * k * k * (3.0 - 2.0 * k) + 0.0001;
  float sigma = max(radius * 0.5, 0.001);
  vec4 acc = vec4(0.0);
  float wsum = 0.0;
  for (int i = -16; i <= 16; i++) {
    float x = float(i) / 16.0 * radius;
    float w = exp(-0.5 * x * x / (sigma * sigma));
    // sample radius also by the blur at the sample's own height to avoid sharp halos
    acc += texture2D(tex, vUv + dir * texel * x) * w;
    wsum += w;
  }
  gl_FragColor = acc / wsum;
}`;
const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// reactions a hit can set off (see config/targets.json "react")
export const FX_KINDS = { jiggle: 0, swing: 1, spin: 2, flicker: 3, static: 4, squash: 5 };
const FX_SLOTS = 6;

const displayFrag = `
uniform sampler2D map, sharpMap;
uniform float brightness, sharp, zoom, aspect, time, hiAmt;
uniform vec2 center;
uniform vec4 hiRect;
uniform vec4 fxRect[${FX_SLOTS}];
uniform vec2 fxInfo[${FX_SLOTS}];   // kind, seconds since the hit (< 0 = unused)
varying vec2 vUv;
// soft ellipse inscribed in a rect: 1 inside, fading to 0 at the edge
float ell(vec2 p, vec4 r, float inner) {
  vec2 c = (r.xy + r.zw) * 0.5, h = max((r.zw - r.xy) * 0.5, vec2(1e-4));
  return 1.0 - smoothstep(inner, 1.0, length((p - c) / h));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  // p: where on the picture this pixel is (top-down, 0..1), after the zoom
  vec2 p = center + (vec2(vUv.x, 1.0 - vUv.y) - 0.5) / zoom;
  float mulB = 1.0, stat = 0.0;
  for (int i = 0; i < ${FX_SLOTS}; i++) {
    float t = fxInfo[i].y;
    if (t < 0.0) continue;
    float k = fxInfo[i].x;
    vec4 r = fxRect[i];
    vec2 c = (r.xy + r.zw) * 0.5, h = (r.zw - r.xy) * 0.5;
    float m = ell(p, r, 0.55);
    if (k < 0.5) {            // jiggle
      float e = exp(-t * 6.0);
      p.x += sin(t * 45.0) * e * 0.09 * h.x * m;
      p.y += sin(t * 38.0 + 1.0) * e * 0.05 * h.y * m;
    } else if (k < 1.5) {     // swing about the top middle
      float a = 0.2 * sin(t * 8.0) * exp(-t * 1.6) * m;
      vec2 pv = vec2(c.x, r.y);
      vec2 d = p - pv; d.x *= aspect;
      d = vec2(cos(a) * d.x - sin(a) * d.y, sin(a) * d.x + cos(a) * d.y);
      d.x /= aspect; p = pv + d;
    } else if (k < 2.5) {     // spin (a globe): swirl sideways, most at the middle
      vec2 q = (p - c) / max(h, vec2(1e-4));
      float w = m * sqrt(max(0.0, 1.0 - q.y * q.y));
      p.x += sin(t * 11.0) * exp(-t * 1.1) * 0.4 * h.x * w;
    } else if (k < 3.5) {     // flicker: a flash, a sputter, dark for a bit, then back on
      float on = t < 0.1 ? 2.4 : t < 0.9 ? (hash(vec2(floor(t * 24.0), 1.0)) > 0.5 ? 1.0 : 0.3)
        : t < 3.0 ? 0.3 : t < 3.6 ? (hash(vec2(floor(t * 24.0), 2.0)) > 0.45 ? 1.0 : 0.3) : 1.0;
      mulB *= mix(1.0, on, m);
    } else if (k < 4.5) {     // static (the TV)
      vec2 q = abs(p - c) / max(h, vec2(1e-4));
      float rm = (1.0 - smoothstep(0.75, 0.95, q.x)) * (1.0 - smoothstep(0.7, 0.92, q.y));
      stat = max(stat, rm * clamp((2.2 - t) / 0.6, 0.0, 1.0));
    } else {                  // squash and stretch, sitting on its bottom edge
      float s = 0.16 * sin(t * 13.0) * exp(-t * 2.4);
      float hm = 1.0 - smoothstep(0.6, 1.0, abs(p.x - c.x) / max(h.x, 1e-4));
      float inside = step(r.y - h.y * 0.4, p.y) * step(p.y, r.w);
      p.y = mix(p.y, r.w + (p.y - r.w) * (1.0 + s), hm * inside);
    }
  }
  vec2 uv = vec2(p.x, 1.0 - p.y);
  vec3 col = mix(texture2D(map, uv).rgb, texture2D(sharpMap, uv).rgb, sharp);
  col *= mulB;
  if (stat > 0.0) {
    float n = hash(floor(vUv * vec2(260.0, 150.0)) + floor(time * 30.0));
    float lines = 0.75 + 0.25 * sin(vUv.y * 700.0 + time * 50.0);
    col = mix(col, vec3(n * lines * 0.8), stat * 0.85);
  }
  if (hiAmt > 0.0) {          // aim glow: warm, gently pulsing, soft-edged
    float m = ell(p, hiRect, 0.35);
    col *= 1.0 + hiAmt * m * (0.32 + 0.1 * sin(time * 9.0));
    col += hiAmt * m * vec3(0.05, 0.035, 0.0);
  }
  gl_FragColor = vec4(col * brightness, 1.0);
  #include <colorspace_fragment>
}`;

export class Backdrop {
  constructor(renderer, image) {
    this.renderer = renderer;
    const tex = new THREE.Texture(image);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    this.source = tex;
    const w = image.width, h = image.height;
    this.aspect = w / h;
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rtA = new THREE.WebGLRenderTarget(w, h, opt);
    this.rtB = new THREE.WebGLRenderTarget(w, h, opt);
    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: blurFrag,
      uniforms: {
        tex: { value: null }, texel: { value: new THREE.Vector2(1 / w, 1 / h) }, dir: { value: new THREE.Vector2(1, 0) },
        amount: { value: 0 }, startY: { value: 0 }, fullY: { value: 1 },
      },
      depthTest: false, depthWrite: false,
    });
    this.quadScene = new THREE.Scene();
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blurMat));

    // The visible backdrop: a plane glued to the far end of the camera frustum.
    this.dim = 1;
    this.sharp = 0; this.zoom = 1; this.center = new THREE.Vector2(0.5, 0.5);
    this.hiRect = null; this.hiAmt = 0;
    this.fx = [];                 // { rect, kind, start }
    const fxRect = [], fxInfo = [];
    for (let i = 0; i < FX_SLOTS; i++) { fxRect.push(new THREE.Vector4()); fxInfo.push(new THREE.Vector2(0, -1)); }
    this.mat = new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: displayFrag,
      uniforms: {
        map: { value: this.rtB.texture }, sharpMap: { value: tex }, brightness: { value: 1 },
        sharp: { value: 0 }, zoom: { value: 1 }, center: { value: this.center }, aspect: { value: w / h }, time: { value: 0 },
        hiRect: { value: new THREE.Vector4() }, hiAmt: { value: 0 },
        fxRect: { value: fxRect }, fxInfo: { value: fxInfo },
      },
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.renderOrder = -100;
    this.mesh.frustumCulled = false;
    this.dirty = true;
    this._key = '';
  }

  attachTo(camera) {
    camera.add(this.mesh);
    this.fit(camera);
  }

  fit(camera) {
    const d = camera.far * 0.9;
    const h = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    this.mesh.position.set(0, 0, -d);
    this.mesh.scale.set(h * camera.aspect, h, 1);
  }

  // screen fraction (0..1, top-down) -> picture fraction, and back, with the current zoom
  toPlate(su, sv) { return { u: this.center.x + (su - 0.5) / this.zoom, v: this.center.y + (sv - 0.5) / this.zoom }; }
  toScreen(pu, pv) { return { u: 0.5 + (pu - this.center.x) * this.zoom, v: 0.5 + (pv - this.center.y) * this.zoom }; }

  // something got hit: kind is a FX_KINDS name; rect [l, t, r, b] of the picture
  react(kind, rect, now) {
    const k = FX_KINDS[kind] ?? 0;
    // the same thing hit again restarts its reaction instead of taking another slot
    const same = this.fx.find((f) => f.rect === rect);
    if (same) { same.kind = k; same.start = now; return; }
    this.fx.push({ rect, kind: k, start: now });
    if (this.fx.length > FX_SLOTS) this.fx.shift();
  }

  update(now = 0) {
    const s = T.scene;
    const key = [s.blurAmount, s.blurStart, s.blurFull].join();
    if (key !== this._key) { this._key = key; this.render(); }
    const u = this.mat.uniforms;
    u.brightness.value = s.backdropBrightness * this.dim;
    u.sharp.value = this.sharp; u.zoom.value = this.zoom; u.time.value = now;
    u.hiAmt.value = this.hiRect ? this.hiAmt : 0;
    if (this.hiRect) u.hiRect.value.set(...this.hiRect);
    this.fx = this.fx.filter((f) => now - f.start < 5);
    for (let i = 0; i < FX_SLOTS; i++) {
      const f = this.fx[i];
      if (f) { u.fxRect.value[i].set(...f.rect); u.fxInfo.value[i].set(f.kind, now - f.start); } else u.fxInfo.value[i].set(0, -1);
    }
  }

  render() {
    const s = T.scene, u = this.blurMat.uniforms, r = this.renderer;
    const prev = r.getRenderTarget();
    u.amount.value = s.blurAmount; u.startY.value = s.blurStart; u.fullY.value = Math.max(s.blurFull, s.blurStart + 0.01);
    u.tex.value = this.source; u.dir.value.set(1, 0);
    r.setRenderTarget(this.rtA); r.render(this.quadScene, this.quadCam);
    u.tex.value = this.rtA.texture; u.dir.value.set(0, 1);
    r.setRenderTarget(this.rtB); r.render(this.quadScene, this.quadCam);
    r.setRenderTarget(prev);
  }
}
