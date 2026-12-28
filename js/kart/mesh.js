// Go-kart test: little helpers for building things out of simple shapes.
// A Parts list collects coloured shapes (each with its own placement) and bakes them into one mesh with vertex
// colours, so a whole house, a fence or the kart's frame is one draw call: that is what keeps a phone smooth.
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();

// a placement matrix: position, rotation (x, y, z in radians, applied y first, like a heading), scale
export function place(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz);
  return new THREE.Matrix4().compose(_p, _q, _s);
}

export class Parts {
  constructor() { this.list = []; }
  // everything added since list was `from` long belongs to `tag`: baking tells it which corners are its own (tag.bits), so it can be moved later (timber.js)
  tag(from, tag) { for (let i = from; i < this.list.length; i++) this.list[i].tag = tag; }
  // add a geometry in a colour (hex or THREE.Color) at a matrix (or [x, y, z, rx, ry, rz])
  add(geo, color, at, jitter = 0) {
    const m = at instanceof THREE.Matrix4 ? at : place(...(at || []));
    const c = new THREE.Color(color);
    if (jitter) c.offsetHSL(0, 0, (Math.random() - 0.5) * jitter);
    this.list.push({ geo, c, m });
    return this;
  }
  box(w, h, d, color, at, jitter) { return this.add(new THREE.BoxGeometry(w, h, d), color, at, jitter); }
  cyl(rt, rb, h, color, at, seg = 12, jitter) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, at, jitter); }
  ball(r, color, at, detail = 1, jitter) { return this.add(new THREE.IcosahedronGeometry(r, detail), color, at, jitter); }
  // a bent tube along points (a CatmullRom curve through them)
  tube(points, r, color, closed = false, seg = 0, rseg = 8) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'centripetal');
    return this.add(new THREE.TubeGeometry(curve, seg || Math.max(8, points.length * 8), r, rseg, closed), color, null);
  }
  // bake everything into one BufferGeometry (position, normal, color)
  bake() {
    let n = 0;
    const flat = this.list.map((it) => {
      const g = it.geo.index ? it.geo.toNonIndexed() : it.geo;
      n += g.attributes.position.count;
      return { g, it };
    });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let o = 0; const own = [];
    const nm = new THREE.Matrix3(), v = new THREE.Vector3();
    for (const { g, it } of flat) {
      const P = g.attributes.position, N = g.attributes.normal;
      nm.getNormalMatrix(it.m); if (it.tag) own.push([it.tag, o, P.count]);
      for (let i = 0; i < P.count; i++, o++) {
        v.fromBufferAttribute(P, i).applyMatrix4(it.m); pos[o * 3] = v.x; pos[o * 3 + 1] = v.y; pos[o * 3 + 2] = v.z;
        if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[o * 3] = v.x; nor[o * 3 + 1] = v.y; nor[o * 3 + 2] = v.z; }
        col[o * 3] = it.c.r; col[o * 3 + 1] = it.c.g; col[o * 3 + 2] = it.c.b;
      }
      if (g !== it.geo) g.dispose();
      it.geo.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.computeBoundingSphere(); out.computeBoundingBox(); if (own.length) { out.boundingSphere.radius += 4; for (const [t, a, n] of own) t.bits.push({ g: out, a, n }); }
    this.list = [];
    return out;
  }
  // bake into blocks of the map `cell` metres across, so the ones out of view (and out of the shadow) are skipped
  blocks(material, cell = 22) {
    const by = new Map(), v = new THREE.Vector3();
    for (const it of this.list) { v.setFromMatrixPosition(it.m); const k = `${Math.floor(v.x / cell)},${Math.floor(v.z / cell)}`; if (!by.has(k)) by.set(k, []); by.get(k).push(it); }
    this.list = [];
    const g = new THREE.Group();
    for (const list of by.values()) { const P = new Parts(); P.list = list; g.add(P.mesh(material)); }
    return g;
  }
  mesh(material, { cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(this.bake(), material);
    m.castShadow = cast; m.receiveShadow = receive;
    return m;
  }
}

// a hip roof (four sloping faces) over a w x d rectangle, h tall, its eaves at y = 0, centred on 0, 0
export function hipRoof(w, d, h, over = 0.35) {
  const W = w / 2 + over, D = d / 2 + over, r = Math.max(0, W - D);      // the ridge runs along x
  const a = [-W, 0, -D], b = [W, 0, -D], c = [W, 0, D], e = [-W, 0, D], r1 = [-r, h, 0], r2 = [r, h, 0];
  const tris = [a, r2, b, a, r1, r2, c, r2, r1, c, r1, e, b, r2, c, e, r1, a];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3));
  g.computeVertexNormals();
  return g;
}

// a gable roof: two slopes meeting in a ridge along x, plus the triangle ends
export function gableRoof(w, d, h, over = 0.25) {
  const W = w / 2 + over, D = d / 2 + over;
  const p = (x, y, z) => [x, y, z];
  const L1 = p(-W, 0, -D), L2 = p(-W, 0, D), R1 = p(W, 0, -D), R2 = p(W, 0, D), T1 = p(-W, h, 0), T2 = p(W, h, 0);
  const tris = [L1, T1, T2, L1, T2, R1, L2, R2, T2, L2, T2, T1, L1, L2, T1, R1, T2, R2];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3));
  g.computeVertexNormals();
  return g;
}

// a canvas texture drawn by a function (w x h pixels)
export function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 4;
  return t;
}

// a small seeded random, so the yard comes out the same every time
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
