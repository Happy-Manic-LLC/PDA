// Room plate behind the 3D scene, with an in-engine depth-of-field style blur:
// strong at the top of the room, easing to nearly sharp on the desk.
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
    this.mat = new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform sampler2D map; uniform float brightness; varying vec2 vUv;
        void main(){ vec4 c = texture2D(map, vUv); gl_FragColor = vec4(c.rgb * brightness, 1.0);
        #include <colorspace_fragment>
        }`,
      uniforms: { map: { value: this.rtB.texture }, brightness: { value: 1 } },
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

  update() {
    const s = T.scene;
    const key = [s.blurAmount, s.blurStart, s.blurFull].join();
    if (key !== this._key) { this._key = key; this.render(); }
    this.mat.uniforms.brightness.value = s.backdropBrightness * this.dim;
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
