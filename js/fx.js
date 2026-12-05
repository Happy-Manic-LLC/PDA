// Foam spray, cold CO2 vapour, foam head at the mouth, and screen shake.
import * as THREE from 'three';
import { softDiscTexture } from './bottle.js';

export class Foam {
  constructor(scene) {
    this.N = 900;
    this.p = [];
    this.emitters = [];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.N * 3), 3));
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(this.N), 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(this.N), 1));
    g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(this.N), 1));
    const tex = softDiscTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, scale: { value: 600 } },
      vertexShader: `attribute float size; attribute float alpha; attribute float tint; varying float vA; varying float vT; uniform float scale;
        void main(){ vA = alpha; vT = tint; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; varying float vA; varying float vT;
        void main(){ vec4 t = texture2D(map, gl_PointCoord); if (vA <= 0.0) discard;
          // tint 0 = cherry-pink foam, 1 = bright white droplet
          gl_FragColor = vec4(mix(vec3(1.0,0.42,0.5), vec3(1.0,0.96,0.97), vT), t.a * vA);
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

  // The pop itself: a plume of pink foam, a fan of bright droplets, and a cold vapour cloud.
  burst(origin, strength = 1) {
    if (strength <= 0) return;
    const nFoam = 160 * strength, nDrops = 220 * strength;
    for (let i = 0; i < nFoam; i++) {
      const a = Math.random() * Math.PI * 2, sp = Math.pow(Math.random(), 0.7);
      this._add({ x: origin.x + Math.cos(a) * 0.5 * sp, y: origin.y, z: origin.z + Math.sin(a) * 0.5 * sp,
        vx: Math.cos(a) * 14 * sp, vy: 20 + Math.random() * 60 * Math.min(strength, 1.6), vz: Math.sin(a) * 14 * sp,
        life: 0, max: 0.45 + Math.random() * 0.6, size: 0.18 + Math.random() * 0.4, grow: 1.4, g: 220, drag: 2.5, tint: Math.random() * 0.4 });
    }
    for (let i = 0; i < nDrops; i++) {
      const a = Math.random() * Math.PI * 2, sp = 0.3 + Math.random();
      this._add({ x: origin.x, y: origin.y + 0.1, z: origin.z,
        vx: Math.cos(a) * 32 * sp, vy: 45 + Math.random() * 90, vz: Math.sin(a) * 32 * sp,
        life: 0, max: 0.4 + Math.random() * 0.5, size: 0.05 + Math.random() * 0.09, grow: 0, g: 520, drag: 0.6, tint: 0.7 + Math.random() * 0.3 });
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

  // Carbonation spritz that keeps coming from the mouth for a couple of seconds.
  spritz(getOrigin, getUp, strength = 1) {
    if (strength > 0) this.emitters.push({ getOrigin, getUp, strength, t: 0, dur: 2.6, acc: 0 });
  }

  _emit(dt) {
    this.emitters = this.emitters.filter((e) => (e.t += dt) < e.dur);
    for (const e of this.emitters) {
      const k = Math.pow(1 - e.t / e.dur, 1.6);
      e.acc += dt * 260 * e.strength * k;
      const o = e.getOrigin(), up = e.getUp();
      while (e.acc > 1) {
        e.acc -= 1;
        const a = Math.random() * Math.PI * 2, r = Math.random() * 0.7;
        const v = (12 + Math.random() * 40) * (0.4 + 0.6 * k);
        this._add({ x: o.x + Math.cos(a) * r, y: o.y, z: o.z + Math.sin(a) * r,
          vx: up.x * v + Math.cos(a) * 6, vy: up.y * v, vz: up.z * v + Math.sin(a) * 6,
          life: 0, max: 0.25 + Math.random() * 0.45, size: 0.04 + Math.random() * 0.08, grow: 0.3, g: 260, drag: 1.2,
          tint: Math.random() < 0.35 ? Math.random() * 0.4 : 0.8 });
      }
    }
  }

  update(dt) {
    const pos = this.points.geometry.attributes.position.array;
    const size = this.points.geometry.attributes.size.array;
    const alpha = this.points.geometry.attributes.alpha.array;
    this._emit(dt);
    const tint = this.points.geometry.attributes.tint.array;
    this.p = this.p.filter((q) => (q.life += dt) < q.max);
    for (let i = 0; i < this.N; i++) {
      const q = this.p[i];
      if (!q) { alpha[i] = 0; continue; }
      const dr = 1 - (q.drag ?? 2) * dt;
      q.vy -= (q.g ?? 300) * dt; q.vx *= dr; q.vz *= dr; q.vy *= 1 - 0.5 * (q.drag ?? 2) * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z;
      size[i] = q.size * (1 + (q.grow ?? 1) * q.life);
      tint[i] = q.tint ?? 0.5;
      alpha[i] = 0.9 * (1 - q.life / q.max);
    }
    const g = this.points.geometry.attributes;
    g.position.needsUpdate = g.size.needsUpdate = g.alpha.needsUpdate = g.tint.needsUpdate = true;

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

// Foam head that rises out of the mouth then sinks back.
export class FoamHead {
  constructor() {
    const g = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const n = 1 + (Math.sin(pos.getX(i) * 13) * Math.cos(pos.getZ(i) * 11)) * 0.06;
      pos.setXYZ(i, pos.getX(i) * n, pos.getY(i) * n, pos.getZ(i) * n);
    }
    g.computeVertexNormals();
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xffd9dc, roughness: 0.85, emissive: 0x401015, transparent: true, opacity: 0.95 }));
    this.mesh.visible = false;
    this.t = -1;
  }
  start() { this.t = 0; this.mesh.visible = true; }
  update(dt, mouthR) {
    if (this.t < 0) return;
    this.t += dt;
    const t = this.t;
    const up = t < 0.3 ? t / 0.3 : t < 1.1 ? 1 : Math.max(0, 1 - (t - 1.1) / 2.2);
    const e = 1 - Math.pow(1 - up, 3);
    const swell = this.amount ?? 1;
    this.mesh.scale.set(mouthR * (0.95 + 0.4 * e * swell), 0.05 + 1.5 * e * swell, mouthR * (0.95 + 0.4 * e * swell));
    this.mesh.material.opacity = 0.95 * Math.min(1, up * 3);
    if (t > 3.3) { this.mesh.visible = false; this.t = -1; }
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
