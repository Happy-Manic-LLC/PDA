// The room behind the 3D scene. The room is its own little flat scene: the empty-room picture, soft contact
// shadows, and a sprite for every thing you can hit (js/room.js places and animates them).
// - While you open bottles it is shown through an in-engine depth-of-field style blur: strong at the top
//   of the room, easing to nearly sharp on the desk. The blur is only redone when something changes.
// - For shooting rounds it fades to the sharp picture and pushes in, redrawn every frame so things can move.
// Background targets (the fridge, the bed...) still get a soft glow when aimed at and a jiggle when hit.
import * as THREE from 'three';
import { T } from './tuning.js';

const BLUR_W = 1920;          // width of the blurred copy
const BLUR_REF = 1672;        // the blur sliders were tuned on a picture this wide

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
    acc += texture2D(tex, vUv + dir * texel * x) * w;
    wsum += w;
  }
  gl_FragColor = acc / wsum;
}`;
const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const sceneVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// reactions a hit on a background target can set off (see config/targets.json "react")
export const FX_KINDS = { jiggle: 0, swing: 1, spin: 2, flicker: 3, static: 4, squash: 5 };
const FX_SLOTS = 6;

const displayFrag = `
uniform sampler2D map, sharpMap, overlayMap;
uniform float brightness, sharp, zoom, crop, aspect, time, hiAmt, overlayAmt;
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
  // p: where on the picture this pixel is (top-down, 0..1), after the zoom (crop: the share of the picture's width
  // that shows across the screen at zoom 1: less than 1 on a screen narrower than the picture, a phone held upright)
  vec2 p = center + (vec2(vUv.x, 1.0 - vUv.y) - 0.5) * vec2(crop, 1.0) / zoom;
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
    } else if (k < 2.5) {     // spin: swirl sideways, most at the middle
      vec2 q = (p - c) / max(h, vec2(1e-4));
      float w = m * sqrt(max(0.0, 1.0 - q.y * q.y));
      p.x += sin(t * 11.0) * exp(-t * 1.1) * 0.4 * h.x * w;
    } else if (k < 3.5) {     // flicker: a flash, a sputter, dark for a bit, then back on
      float on = t < 0.1 ? 2.4 : t < 0.9 ? (hash(vec2(floor(t * 24.0), 1.0)) > 0.5 ? 1.0 : 0.3)
        : t < 3.0 ? 0.3 : t < 3.6 ? (hash(vec2(floor(t * 24.0), 2.0)) > 0.45 ? 1.0 : 0.3) : 1.0;
      mulB *= mix(1.0, on, m);
    } else if (k < 4.5) {     // static (a screen)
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
  vec3 col = texture2D(map, uv).rgb;
  if (sharp > 0.0) col = mix(col, texture2D(sharpMap, uv).rgb, sharp);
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
  if (overlayAmt > 0.0) col = mix(col, texture2D(overlayMap, uv).rgb, overlayAmt);   // layout editor: the old room on top
  gl_FragColor = vec4(col * brightness, 1.0);
  #include <colorspace_fragment>
}`;

// A sprite in the room: a cut-out picture with soft edges. The texture is uploaded premultiplied and
// unfiltered by colour space, so edges stay clean; the shader turns it into linear light itself.
const spriteFrag = `
uniform sampler2D map;
uniform float opacity, hi, flash, tint, time;
varying vec2 vUv;
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
void main() {
  vec4 t = texture2D(map, vUv);
  if (t.a < 0.003) discard;
  vec3 c = toLinear(clamp(t.rgb / t.a, 0.0, 1.0)) * tint;
  c *= 1.0 + hi * (0.26 + 0.09 * sin(time * 9.0));    // aim glow: brighter and a touch warmer, gently pulsing
  c += hi * vec3(0.014, 0.009, 0.0) + flash;
  float a = t.a * opacity;
  gl_FragColor = vec4(c * a, a);
}`;
const shadowFrag = `
uniform sampler2D map;
uniform float opacity;
varying vec2 vUv;
void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, texture2D(map, vUv).a * opacity); }`;

// soot: a dark blotch with a ragged edge and a few streaks thrown outward (only its alpha is used).
// The room is blended in linear light, where 80% black still looks only half dark: so the middle is nearly solid.
function scorchTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 60);
  g.addColorStop(0, 'rgba(0,0,0,.975)'); g.addColorStop(0.45, 'rgba(0,0,0,.93)'); g.addColorStop(0.75, 'rgba(0,0,0,.58)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, d = 14 + Math.random() * 34, r = 4 + Math.random() * 11;
    const b = x.createRadialGradient(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 0, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r);
    b.addColorStop(0, `rgba(0,0,0,${0.25 + Math.random() * 0.4})`); b.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = b; x.fillRect(0, 0, 128, 128);
  }
  x.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, d0 = 18 + Math.random() * 12, d1 = 40 + Math.random() * 20;
    x.strokeStyle = `rgba(0,0,0,${0.2 + Math.random() * 0.3})`; x.lineWidth = 1 + Math.random() * 3;
    x.beginPath(); x.moveTo(64 + Math.cos(a) * d0, 64 + Math.sin(a) * d0); x.lineTo(64 + Math.cos(a) * d1, 64 + Math.sin(a) * d1); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

const sharedTime = { value: 0 };
export function spriteTexture(image) {
  const t = new THREE.Texture(image);
  t.colorSpace = THREE.NoColorSpace;
  t.premultiplyAlpha = true;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
export function spriteMaterial(tex) {
  return new THREE.ShaderMaterial({
    vertexShader: sceneVert, fragmentShader: spriteFrag,
    uniforms: { map: { value: tex }, opacity: { value: 1 }, hi: { value: 0 }, flash: { value: 0 }, tint: { value: 1 }, time: sharedTime },
    transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  });
}
export function shadowMaterial(tex) {
  return new THREE.ShaderMaterial({
    vertexShader: sceneVert, fragmentShader: shadowFrag,
    uniforms: { map: { value: tex }, opacity: { value: 0.5 } },
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  });
}

export class Backdrop {
  constructor(renderer, image) {
    this.renderer = renderer;
    const tex = new THREE.Texture(image);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    this.source = tex;
    const w = image.width, h = image.height;
    this.aspect = w / h;
    this.plateW = w; this.plateH = h;

    // The room scene, in units of the picture's height: x 0..aspect (left to right), y 0..1 (bottom to top).
    const A = this.aspect;
    this.roomScene = new THREE.Scene();
    this.roomCam = new THREE.OrthographicCamera(0, A, 1, 0, -10, 10);
    const plateMat = new THREE.ShaderMaterial({
      vertexShader: sceneVert,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0); }`,
      uniforms: { map: { value: tex } }, depthTest: false, depthWrite: false,
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(A, 1), plateMat);
    plate.position.set(A / 2, 0.5, 0); plate.renderOrder = 0;
    this.shadows = new THREE.Group();     // room.js fills these
    this.things = new THREE.Group();
    this.marks = new THREE.Group();       // scorch marks: soot over the wall and whatever stood in front of it
    this.roomScene.add(plate, this.shadows, this.marks, this.things);

    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    const bw = Math.min(BLUR_W, w), bh = Math.round(bw / A);
    this.rtSmall = new THREE.WebGLRenderTarget(bw, bh, opt);
    this.rtA = new THREE.WebGLRenderTarget(bw, bh, opt);
    this.rtB = new THREE.WebGLRenderTarget(bw, bh, opt);
    this.rtSharp = new THREE.WebGLRenderTarget(16, 16, opt);   // sized to the screen when first needed
    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: blurFrag,
      uniforms: {
        tex: { value: null }, texel: { value: new THREE.Vector2(1 / bw, 1 / bh) }, dir: { value: new THREE.Vector2(1, 0) },
        amount: { value: 0 }, startY: { value: 0 }, fullY: { value: 1 },
      },
      depthTest: false, depthWrite: false,
    });
    this.quadScene = new THREE.Scene();
    this.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blurMat));

    // The visible backdrop: a plane glued to the far end of the camera frustum.
    this.dim = 1;
    this.flick = 1;               // the room lights flickering (1 = steady)
    this.sharp = 0; this.zoom = 1; this.center = new THREE.Vector2(0.5, 0.5);
    this.crop = 1;                // the share of the picture's width on the screen at zoom 1 (main.js: resize)
    this.maxZoom = 1.5;           // the sharp copy is made big enough for this much push-in
    this.hiRect = null; this.hiAmt = 0;
    this.overlay = null; this.overlayAmt = 0;
    this.animating = false;       // room.js: something is moving, redo the blurred copy every frame too
    this.fx = [];                 // { rect, kind, start }
    const fxRect = [], fxInfo = [];
    for (let i = 0; i < FX_SLOTS; i++) { fxRect.push(new THREE.Vector4()); fxInfo.push(new THREE.Vector2(0, -1)); }
    this.mat = new THREE.ShaderMaterial({
      vertexShader: sceneVert,
      fragmentShader: displayFrag,
      uniforms: {
        map: { value: this.rtB.texture }, sharpMap: { value: this.rtSharp.texture }, overlayMap: { value: null }, overlayAmt: { value: 0 },
        brightness: { value: 1 },
        sharp: { value: 0 }, zoom: { value: 1 }, crop: { value: 1 }, center: { value: this.center }, aspect: { value: w / h }, time: { value: 0 },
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
  toPlate(su, sv) { return { u: this.center.x + (su - 0.5) * this.crop / this.zoom, v: this.center.y + (sv - 0.5) / this.zoom }; }
  toScreen(pu, pv) { return { u: 0.5 + (pu - this.center.x) * this.zoom / this.crop, v: 0.5 + (pv - this.center.y) * this.zoom }; }

  // a background target got hit: kind is a FX_KINDS name; rect [l, t, r, b] of the picture
  react(kind, rect, now) {
    const k = FX_KINDS[kind] ?? 0;
    // the same thing hit again restarts its reaction instead of taking another slot
    const same = this.fx.find((f) => f.rect === rect);
    if (same) { same.kind = k; same.start = now; return; }
    this.fx.push({ rect, kind: k, start: now });
    if (this.fx.length > FX_SLOTS) this.fx.shift();
  }

  // A scorch mark where a bottle rocket went off: u, v = where in the picture, r = its radius (of the picture's height).
  // It is part of the room from then on (until the page is reloaded); only the newest dozen are kept.
  scorch(u, v, r) {
    this.scorchTex ||= scorchTexture();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMaterial(this.scorchTex));
    m.material.uniforms.opacity.value = 1;
    m.position.set(u * this.aspect, 1 - v, 0);
    m.scale.set(r * 2 * (1.05 + Math.random() * 0.3), r * 2 * (0.85 + Math.random() * 0.2), 1);
    m.rotation.z = Math.random() * Math.PI * 2;
    m.renderOrder = 200;      // over the things too: the rocket went off in front of them
    this.marks.add(m);
    while (this.marks.children.length > 12) { const old = this.marks.children[0]; this.marks.remove(old); old.geometry.dispose(); old.material.dispose(); }
    this.dirty = true;
  }

  // layout editor: show another picture (the old room) on top, to line things up against
  setOverlay(image, amt) {
    if (image && this.overlay?.image !== image) {
      this.overlay?.dispose();
      const t = new THREE.Texture(image);
      t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
      this.overlay = t; this.mat.uniforms.overlayMap.value = t;
    }
    this.overlayAmt = this.overlay ? amt : 0;
  }

  update(now = 0) {
    const s = T.scene;
    const key = [s.blurAmount, s.blurStart, s.blurFull].join();
    if (key !== this._key) { this._key = key; this.dirty = true; }
    sharedTime.value = now;
    // (blurEvery: while something moves, redo the blurred copy only every so many frames; main.js raises it on a slow phone)
    const moving = this.animating && (this._blurSkip = ((this._blurSkip || 0) + 1) % (this.blurEvery || 1)) === 0;
    if ((this.dirty || moving) && this.sharp < 0.999) { this.renderBlur(); this.dirty = false; }
    if (this.sharp > 0.001) this.renderSharp();
    const u = this.mat.uniforms;
    u.brightness.value = s.backdropBrightness * this.dim * this.flick;
    u.sharp.value = this.sharp; u.zoom.value = this.zoom; u.crop.value = this.crop; u.time.value = now;
    u.overlayAmt.value = this.overlayAmt;
    u.hiAmt.value = this.hiRect ? this.hiAmt : 0;
    if (this.hiRect) u.hiRect.value.set(...this.hiRect);
    this.fx = this.fx.filter((f) => now - f.start < 5);
    for (let i = 0; i < FX_SLOTS; i++) {
      const f = this.fx[i];
      if (f) { u.fxRect.value[i].set(...f.rect); u.fxInfo.value[i].set(f.kind, now - f.start); } else u.fxInfo.value[i].set(0, -1);
    }
  }

  _draw(target) {
    const r = this.renderer, prev = r.getRenderTarget();
    r.setRenderTarget(target); r.render(this.roomScene, this.roomCam);
    r.setRenderTarget(prev);
  }

  // the sharp room, at the size the screen needs for the push-in
  renderSharp() {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.round(Math.min(this.plateW, Math.max(1024, size.x / this.crop * this.maxZoom))), h = Math.round(w / this.aspect);
    if (this.rtSharp.width !== w || this.rtSharp.height !== h) this.rtSharp.setSize(w, h);
    this._draw(this.rtSharp);
  }

  // the blurred room
  renderBlur() {
    const s = T.scene, u = this.blurMat.uniforms, r = this.renderer;
    this._draw(this.rtSmall);
    const prev = r.getRenderTarget();
    u.amount.value = s.blurAmount * this.rtSmall.width / BLUR_REF;
    u.startY.value = s.blurStart; u.fullY.value = Math.max(s.blurFull, s.blurStart + 0.01);
    u.tex.value = this.rtSmall.texture; u.dir.value.set(1, 0);
    r.setRenderTarget(this.rtA); r.render(this.quadScene, this.quadCam);
    u.tex.value = this.rtA.texture; u.dir.value.set(0, 1);
    r.setRenderTarget(this.rtB); r.render(this.quadScene, this.quadCam);
    r.setRenderTarget(prev);
  }
}
