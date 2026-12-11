// The hero: a tall cold glass soda bottle with cherry liquid, label band and condensation.
import * as THREE from 'three';
import { T } from './tuning.js';
import { kits } from './kits.js';
import { paintMisprint } from './misprint.js';

// Outer glass profile (radius, height) in cm. Height 24 cm.
export const PROFILE = [
  [0.0, 0.32], [1.6, 0.22], [2.55, 0.06], [2.95, 0.0], [3.14, 0.18], [3.2, 0.6],
  [3.2, 4.0], [3.2, 8.0], [3.19, 11.0], [3.15, 12.6], [3.04, 14.0], [2.82, 15.4], [2.48, 16.8],
  [2.06, 18.2], [1.66, 19.5], [1.38, 20.6], [1.24, 21.6], [1.2, 22.4], [1.22, 23.05], [1.42, 23.2], [1.47, 23.55], [1.4, 23.82],
  [1.22, 23.9], [1.02, 23.88], [0.98, 23.5],
];
export const BOTTLE_TOP = 23.9;
export const FILL_HEIGHT = 21.2;
export const MOUTH_R = 1.0;
const LIQ_TOP = 23.7;       // the soda's shape runs up into the neck, so a tilted bottle can fill its low side
const LIQ_INSET = 0.13;     // glass thickness between the outline and the soda

// radius of the soda at a height: the glass outline less its thickness, and the bore of the neck near the top
function liquidRadius(pts, y) {
  const r = radiusAt(pts, y) - LIQ_INSET;
  return Math.max(0.05, y > 21.9 ? Math.min(r, 1.07) : r);
}

// the top of the soda seen from above: deep cherry (or shades of the bottle's tint), with a collar of small bubbles where it meets the glass
function surfaceTexture(tint = null) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), m = S / 2;
  const g = x.createRadialGradient(m, m, 0, m, m, m);
  let stops = ['#6d040c', '#8a0812', '#ad141f', '#cf3640'], pale = '255,170,178', paler = '255,232,232';
  if (tint) {
    const hsl = tint.getHSL({});
    const shade = (l) => new THREE.Color().setHSL(hsl.h, hsl.s, Math.min(0.95, l));
    const rgb = (l) => { const k = shade(l); return `${Math.round(k.r * 255)},${Math.round(k.g * 255)},${Math.round(k.b * 255)}`; };
    stops = [0.49, 0.63, 0.84, 1.13].map((k) => `rgb(${rgb(hsl.l * k)})`);
    pale = rgb(0.83); paler = rgb(0.95);
  }
  [0, 0.72, 0.94, 1].forEach((at, i) => g.addColorStop(at, stops[i]));
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  const bubble = (bx, by, r, a) => {
    x.beginPath(); x.arc(bx, by, r, 0, 7);
    x.fillStyle = `rgba(${pale},${0.22 * a})`; x.fill();
    x.lineWidth = Math.max(0.8, r * 0.3); x.strokeStyle = `rgba(${paler},${0.8 * a})`; x.stroke();
    x.beginPath(); x.arc(bx - r * 0.35, by - r * 0.35, Math.max(0.5, r * 0.28), 0, 7);
    x.fillStyle = `rgba(255,255,255,${0.9 * a})`; x.fill();
  };
  for (let i = 0; i < 170; i++) {          // the collar at the glass
    const a = Math.random() * Math.PI * 2, rr = m * (0.99 - Math.pow(Math.random(), 2.2) * 0.11);
    bubble(m + Math.cos(a) * rr, m + Math.sin(a) * rr, 0.7 + Math.pow(Math.random(), 2) * 3.4, 0.25 + Math.random() * 0.5);
  }
  for (let i = 0; i < 30; i++) {           // loose ones that have just come up
    const a = Math.random() * Math.PI * 2, rr = m * Math.sqrt(Math.random()) * 0.78;
    bubble(m + Math.cos(a) * rr, m + Math.sin(a) * rr, 0.8 + Math.random() * 1.8, 0.45);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function smoothProfile(pts, n) {
  const curve = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y)));
  curve.arcLengthDivisions = 400;
  return curve.getSpacedPoints(n);
}

export function radiusAt(pts, y) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if ((a.y <= y && b.y >= y) || (a.y >= y && b.y <= y)) {
      const t = (y - a.y) / ((b.y - a.y) || 1);
      return a.x + (b.x - a.x) * t;
    }
  }
  return 0;
}

// ---------- procedural textures ----------
function condensationTextures(size = 1024) {
  // height field: fine mist + droplets + a few drip trails, tileable.
  const h = new Float32Array(size * size);
  const add = (cx, cy, rad, amp) => {
    const r2 = rad * rad;
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++) {
      for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
        const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const v = Math.sqrt(1 - d2 / r2) * amp;
        const ix = ((x % size) + size) % size, iy = ((y % size) + size) % size;
        const k = iy * size + ix;
        if (v > h[k]) h[k] = v;
      }
    }
  };
  for (let i = 0; i < 9000; i++) add(Math.random() * size, Math.random() * size, 0.8 + Math.random() * 1.6, 0.25);
  for (let i = 0; i < 1600; i++) add(Math.random() * size, Math.random() * size, 2 + Math.random() * 4, 0.6);
  for (let i = 0; i < 260; i++) {
    const r = 5 + Math.pow(Math.random(), 2.5) * 14;
    add(Math.random() * size, Math.random() * size, r, 1);
  }
  // drips: a droplet that has run down leaving a narrow trail
  for (let i = 0; i < 26; i++) {
    let x = Math.random() * size, y = Math.random() * size;
    const len = 60 + Math.random() * 220, w = 2.5 + Math.random() * 2.5;
    for (let s = 0; s < len; s += 1.5) { add(x, y + s, w * (0.55 + 0.45 * s / len), 0.7); x += (Math.random() - 0.5) * 0.8; }
    add(x, y + len, w * 2.2, 1);
  }
  // normal map from height
  const nc = document.createElement('canvas'); nc.width = nc.height = size;
  const nctx = nc.getContext('2d');
  const nimg = nctx.createImageData(size, size);
  const rc = document.createElement('canvas'); rc.width = rc.height = size;
  const rctx = rc.getContext('2d');
  const rimg = rctx.createImageData(size, size);
  const at = (x, y) => h[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
  const str = 3.0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * str;
      const dy = (at(x, y + 1) - at(x, y - 1)) * str;
      let nx = -dx, ny = dy, nz = 1;
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const i = (y * size + x) * 4;
      nimg.data[i] = (nx * 0.5 + 0.5) * 255; nimg.data[i + 1] = (ny * 0.5 + 0.5) * 255; nimg.data[i + 2] = (nz * 0.5 + 0.5) * 255; nimg.data[i + 3] = 255;
      // where there is water the glass is glossy; the bare frosty glass between drops is rougher
      const v = at(x, y);
      const g = v > 0.05 ? 40 : 150;
      rimg.data[i] = g; rimg.data[i + 1] = g; rimg.data[i + 2] = g; rimg.data[i + 3] = 255;
    }
  }
  nctx.putImageData(nimg, 0, 0);
  rctx.putImageData(rimg, 0, 0);
  const normal = new THREE.CanvasTexture(nc);
  const rough = new THREE.CanvasTexture(rc);
  for (const t of [normal, rough]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  return { normal, rough };
}

// ---------- the band ----------
// A plain band in the bottle type's colour goes round the straight part of the body. It follows the glass.
const BAND_U = 96, BAND_V = 6, BAND_Y0 = 6.3, BAND_Y1 = 10.9;   // cm up the bottle
function gridGeo(nu, nv) {
  const g = new THREE.BufferGeometry(), n = (nu + 1) * (nv + 1);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const idx = [];
  for (let iy = 0; iy < nv; iy++) for (let ix = 0; ix < nu; ix++) {
    const a = iy * (nu + 1) + ix, b = a + nu + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  g.setIndex(idx);
  return g;
}
// lay a grid on the glass between two heights, from angle a0 to a1 (0 = the front, positive = to the right as you look at it)
function wrapGeo(g, pts, nu, nv, y0, y1, a0, a1, lift) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array;
  let k = 0;
  for (let iy = 0; iy <= nv; iy++) {
    const v = iy / nv, y = y1 + (y0 - y1) * v;                // rows run from the top edge down
    const r = radiusAt(pts, y) + lift;
    const slope = (radiusAt(pts, y + 0.06) - radiusAt(pts, y - 0.06)) / 0.12, len = Math.hypot(1, slope);
    for (let ix = 0; ix <= nu; ix++, k++) {
      const u = ix / nu, a = a0 + (a1 - a0) * u, sn = Math.sin(a), cs = Math.cos(a);
      P[k * 3] = sn * r; P[k * 3 + 1] = y; P[k * 3 + 2] = cs * r;
      N[k * 3] = sn / len; N[k * 3 + 1] = -slope / len; N[k * 3 + 2] = cs / len;
      U[k * 2] = u; U[k * 2 + 1] = 1 - v;
    }
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.uv.needsUpdate = true;
  g.computeBoundingSphere(); g.computeBoundingBox();
}
// Lay a flat piece of paper (w x h cm) on the glass, its middle at height yc and angle ac (0 = the front, positive =
// to the right as you look at it), turned by `turn` radians. Every row keeps its real width, so on the sloping
// shoulder and the tapering neck the art is not squashed or stretched.
function stickGeo(g, pts, nu, nv, w, h, yc, ac, turn, lift) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array;
  const cs = Math.cos(turn), sn = Math.sin(turn);
  const slopeAt = (y) => (radiusAt(pts, y + 0.06) - radiusAt(pts, y - 0.06)) / 0.12;
  const len0 = Math.hypot(1, slopeAt(yc));     // paper lying on a slope covers less height
  let k = 0;
  for (let iy = 0; iy <= nv; iy++) {
    const v = iy / nv;
    for (let ix = 0; ix <= nu; ix++, k++) {
      const u = ix / nu, p = (u - 0.5) * w, q = (0.5 - v) * h;
      const dx = p * cs - q * sn, dy = p * sn + q * cs;
      const y = Math.min(23, Math.max(0.3, yc + dy / len0)), r0 = Math.max(0.3, radiusAt(pts, y));
      const a = ac + dx / r0, r = r0 + lift, slope = slopeAt(y), len = Math.hypot(1, slope);
      P[k * 3] = Math.sin(a) * r; P[k * 3 + 1] = y; P[k * 3 + 2] = Math.cos(a) * r;
      N[k * 3] = Math.sin(a) / len; N[k * 3 + 1] = -slope / len; N[k * 3 + 2] = Math.cos(a) / len;
      U[k * 2] = u; U[k * 2 + 1] = 1 - v;
    }
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.uv.needsUpdate = true;
  g.computeBoundingSphere(); g.computeBoundingBox();
}
function softDiscTexture(inner = 'rgba(0,0,0,1)', outer = 'rgba(0,0,0,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  return t;
}

// ---------- shared resources (built once) ----------
let SHARED = null;
function shared() {
  if (SHARED) return SHARED;
  const outerPts = smoothProfile(PROFILE, 180);
  const glassGeo = new THREE.LatheGeometry(outerPts, 96);

  // liquid: inset from the glass, closed at the axis at the fill height
  const liqPts = [];
  const steps = 150;
  for (let i = 0; i <= steps; i++) {
    const y = 0.38 + (LIQ_TOP - 0.38) * (i / steps);
    liqPts.push(new THREE.Vector2(liquidRadius(outerPts, y), y));
  }
  liqPts.unshift(new THREE.Vector2(0, 0.38));
  liqPts.push(new THREE.Vector2(0, LIQ_TOP));
  const liquidGeo = new THREE.LatheGeometry(liqPts, 64);

  const cond = condensationTextures();
  cond.normal.repeat.set(3, 5); cond.rough.repeat.set(3, 5);

  // Glass shell 1: faint tint + frost, normal blending.
  const glassTint = new THREE.MeshPhysicalMaterial({
    color: 0xdfeee8, metalness: 0, roughness: 0.35, roughnessMap: cond.rough,
    normalMap: cond.normal, normalScale: new THREE.Vector2(0.5, 0.5),
    transparent: true, opacity: 0.07, depthWrite: false,
  });
  // Glass shell 2: pure specular (reflections + glints off the water drops), additive.
  const glassSpec = new THREE.MeshPhysicalMaterial({
    color: 0x000000, metalness: 0, roughness: 0.06, roughnessMap: cond.rough,
    normalMap: cond.normal, normalScale: new THREE.Vector2(1, 1),
    clearcoat: 1, clearcoatRoughness: 0.04, clearcoatNormalMap: cond.normal, clearcoatNormalScale: new THREE.Vector2(1.2, 1.2),
    specularIntensity: 1, envMapIntensity: 1.6, ior: 1.5,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const liquid = new THREE.MeshPhysicalMaterial({
    color: 0xff0c1c, metalness: 0, roughness: 0.04,
    transmission: 1, thickness: 5.5, ior: 1.34,
    attenuationColor: new THREE.Color(0x900008), attenuationDistance: 0.9,
    emissive: new THREE.Color(0xc00012), emissiveIntensity: 0.5,
    specularIntensity: 0.4, depthWrite: false,
  });
  // the plain band round the body (its inside shows through the glass of an empty bottle)
  const band = new THREE.MeshPhysicalMaterial({ roughness: 0.6, clearcoat: 0.5, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
  const bandGeo = gridGeo(BAND_U, BAND_V);
  wrapGeo(bandGeo, outerPts, BAND_U, BAND_V, BAND_Y0, BAND_Y1, 0, Math.PI * 2, 0.04);

  const shadowTex = softDiscTexture('rgba(0,0,0,0.85)', 'rgba(0,0,0,0)');
  const glowTex = softDiscTexture('rgba(255,40,50,1)', 'rgba(255,20,30,0)');
  const glowWhite = softDiscTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');   // tinted per bottle type
  const bubbleTex = softDiscTexture('rgba(255,235,235,1)', 'rgba(255,200,200,0)');

  // Glass shell 3: stylised highlights (window streaks, cool rim, droplet sparkles), additive.
  const glassHi = new THREE.ShaderMaterial({
    uniforms: {
      nmap: { value: cond.normal }, rep: { value: new THREE.Vector2(3, 5) }, cond: { value: 1 },
      keyDir: { value: new THREE.Vector3(-0.6, 0.6, -0.35).normalize() }, rimDir: { value: new THREE.Vector3(0.7, 0.35, -0.55).normalize() },
      keyCol: { value: new THREE.Color(1.0, 0.82, 0.6) }, rimCol: { value: new THREE.Color(0.62, 0.82, 1.0) },
      strength: { value: 1 },
    },
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vUpV;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = -mv.xyz; vUv = uv;
        vUpV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D nmap; uniform vec2 rep; uniform float cond, strength;
      uniform vec3 keyDir, rimDir, keyCol, rimCol;
      varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vUpV;
      void main(){
        vec3 n = normalize(vN); vec3 v = normalize(vV);
        vec3 t = normalize(cross(vUpV, n)); vec3 b = normalize(vUpV);
        vec3 tn = texture2D(nmap, vUv * rep).xyz * 2.0 - 1.0;
        vec3 np = normalize(n + (t * tn.x + b * tn.y) * cond * 1.4);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        float wet = min(cond, 1.0);        // dry glass (a warm bottle): clean highlights, no drops to break them up
        float streak = smoothstep(0.08, 0.0, abs(n.x + 0.5)) * 0.8 + smoothstep(0.035, 0.0, abs(n.x + 0.2)) * 0.3
                     + smoothstep(0.07, 0.0, abs(n.x - 0.74)) * 0.55;
        streak *= mix(0.8, 0.55 + 0.45 * (1.0 - abs(tn.x)), wet);
        vec3 kd = normalize((viewMatrix * vec4(keyDir, 0.0)).xyz);
        vec3 rd = normalize((viewMatrix * vec4(rimDir, 0.0)).xyz);
        float s1 = pow(max(dot(np, normalize(kd + v)), 0.0), 140.0);
        float s2 = pow(max(dot(np, normalize(rd + v)), 0.0), 90.0);
        float sparkle = mix(0.45, smoothstep(0.15, 0.5, length(tn.xy)), wet);
        vec3 col = keyCol * (s1 * 2.2 * sparkle + streak * 0.5)
                 + rimCol * (s2 * 1.6 * sparkle + fres * smoothstep(-0.1, 0.7, n.x) * 1.1)
                 + vec3(fres * 0.06);
        gl_FragColor = vec4(col * strength, 1.0);
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });

  const surfaceTex = surfaceTexture();
  SHARED = { outerPts, glassGeo, liquidGeo, glassTint, glassSpec, glassHi, liquid, band, bandGeo, cond, shadowTex, glowTex, glowWhite, bubbleTex, surfaceTex };
  return SHARED;
}

// A warm bottle has no condensation: the same three glass shells, without the water drops.
let DRY = null;
function dryGlass() {
  if (DRY) return DRY;
  const s = shared();
  const glassTint = s.glassTint.clone(); glassTint.normalMap = null; glassTint.roughnessMap = null; glassTint.roughness = 0.12; glassTint.opacity = 0.05;
  const glassSpec = s.glassSpec.clone(); glassSpec.normalMap = null; glassSpec.clearcoatNormalMap = null; glassSpec.roughnessMap = null;
  const glassHi = s.glassHi.clone(); glassHi.uniforms.cond.value = 0;
  DRY = { glassTint, glassSpec, glassHi };
  return DRY;
}
// A twist-off has a screw thread on the neck just under the cap: the tell that the opener will not grip it.
let THREADS = null;
function threads() {
  if (THREADS) return THREADS;
  const pts = [], turns = 1.6, y0 = 22.5, y1 = 23.02, o = shared().outerPts;
  for (let i = 0; i <= 96; i++) {
    const t = i / 96, a = t * turns * Math.PI * 2, y = y0 + (y1 - y0) * t, r = radiusAt(o, y) + 0.015;
    pts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
  }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.04, 6, false);
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xe6f2ee, roughness: 0.12, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.4, depthWrite: false });
  THREADS = { geo, mat };
  return THREADS;
}

// ---------- label art: a kit per bottle type (js/kits.js), and the sticker every bottle wears ----------
// The front label sits on the body, the neck label round the neck below where the opener works, and the round
// sticker over the front label's top right corner. Sizes and places are the Labels sliders (T.labels).
const BODY_R = 3.2;
const GRID = { front: [40, 22], neck: [56, 6], sticker: [14, 14] };
const picTexture = (pic) => {
  const t = new THREE.Texture(pic);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  return t;
};
const paper = (pic, gloss = 0.35) => new THREE.MeshPhysicalMaterial({
  map: picTexture(pic), roughness: 0.62, clearcoat: gloss, clearcoatRoughness: 0.2, side: THREE.DoubleSide, alphaTest: 0.5,
});
const PLAIN_ASPECT = 0.86;     // a bottle with no kit wears its sticker where a usual front label's corner would be
// the front label's size on the glass (cm): as wide as the wrap angle allows, at its own proportions; too tall
// for the body and it gets narrower instead. A label wider than it is tall (DIOKO-KOLA's) would come out short and
// small that way, so it is made as tall as a usual label and wraps further round instead (up to frontWideMax degrees).
function frontSize(aspect) {
  const L = T.labels, arc = THREE.MathUtils.degToRad(L.frontWrap) * BODY_R;
  let w = arc, h = w / aspect;
  if (aspect > 1) {
    h = Math.min(arc / PLAIN_ASPECT, L.frontMaxH); w = h * aspect;
    const most = THREE.MathUtils.degToRad(L.frontWideMax ?? 220) * BODY_R;
    if (w > most) { w = most; h = w / aspect; }
  }
  if (h > L.frontMaxH) { h = L.frontMaxH; w = h * aspect; }
  return [w, h];
}
// how far round the front label is turned (radians) so that the part of it at focus (0 = its left edge, 1 = its
// right edge; labelFocus in config/bottles.json) faces you rather than its middle
const frontTurn = (w, focus = 0.5) => (0.5 - focus) * w / Math.max(0.3, radiusAt(shared().outerPts, T.labels.frontY));
function shapeKit(k) {
  const L = T.labels, pts = shared().outerPts, sc = k.scale ?? 1;      // (scale, turn: a factory error, see lookFor)
  const [w0, h0] = frontSize(k.frontAspect), w = w0 * sc, h = h0 * sc;
  stickGeo(k.frontGeo, pts, ...GRID.front, w, h, L.frontY, frontTurn(w, k.focus), k.turn || 0, 0.045);
  // neck: sized by its height; if that would wrap further round than the neck wrap allows (the name
  // would run off the side of the neck) or right round onto itself, it gets smaller instead
  let nh = L.neckH * sc, nw = nh * k.neckAspect;
  const round = Math.min(
    2 * Math.PI * Math.min(radiusAt(pts, L.neckY - nh / 2), radiusAt(pts, L.neckY + nh / 2)) * 0.97,
    THREE.MathUtils.degToRad(L.neckWrap) * radiusAt(pts, L.neckY));
  if (nw > round) { nw = round; nh = nw / k.neckAspect; }
  stickGeo(k.neckGeo, pts, ...GRID.neck, nw, nh, L.neckY, 0, 0, 0.035);
}
let STICKER = null;
function sticker() {
  if (STICKER && STICKER.version === kits.version) return STICKER;
  STICKER = { version: kits.version, geo: null, mat: null };
  if (kits.sticker) STICKER.mat = paper(kits.sticker, 0.6);
  return STICKER;
}
// The sticker is slapped over the top right corner of the front label, so where it goes follows that label's size
// (each type's look has its own sticker shape). It lies a little prouder of the glass than the label it overlaps.
function shapeSticker(geo, aspect = PLAIN_ASPECT, focus = 0.5, scale = 1) {
  const L = T.labels, pts = shared().outerPts, [w0, h0] = frontSize(aspect), w = w0 * scale, h = h0 * scale;
  const y = L.frontY + h / 2 - L.stickerDown, a = frontTurn(w, focus) + (w / 2 - L.stickerIn) / Math.max(0.3, radiusAt(pts, y));
  stickGeo(geo, pts, ...GRID.sticker, L.stickerSize, L.stickerSize, y, a, THREE.MathUtils.degToRad(L.stickerTilt), 0.085);
}
// the Labels sliders moved (or the kits changed): lay every piece out again
let layoutSig = '';
function layoutLabels() {
  const L = T.labels;
  const sig = [L.frontWrap, L.frontWideMax, L.frontY, L.frontMaxH, L.neckH, L.neckWrap, L.neckY, L.stickerSize, L.stickerIn, L.stickerDown, L.stickerTilt, kits.version].join();
  if (sig === layoutSig) return;
  layoutSig = sig;
  for (const look of LOOKS.values()) { if (look.kit) shapeKit(look.kit); shapeSticker(look.stickerGeo, look.kit?.frontAspect, look.kit?.focus, look.kit?.scale ?? 1); }
}

// ---------- the look of a bottle type (config/bottles.json): drink colour, label, size ----------
const STOCK_TINT = '#d4121e';   // this tint is the cherry soda exactly as it was painted
const LOOKS = new Map();
// err: the bottle's factory error, if it is the one in 150 (config/vault.json, brands > error): { kind, paint, tint }
function lookFor(type, err = null) {
  const s = shared(), ek = err?.kind || '';
  const tintCss = String((ek === 'silver' && (err.tint || '#d4dae2')) || type?.tint || STOCK_TINT).toLowerCase();
  const band = type?.labelColor || '#b5121b';
  const kit = kits.get(type?.id);
  const dry = type?.rule === 'warm';     // no condensation on a warm bottle
  const focus = Number(type?.labelFocus ?? 0.5), lift = Math.max(0, Number(type?.labelLift) || 0), promo = type?.promoSticker !== false;
  const key = [tintCss, band, kit ? kit.key : '', dry ? 'dry' : '', focus, lift, promo, ek, ek === 'misprint' ? type?.id : ''].join('|');
  let look = LOOKS.get(key);
  if (look) return look;
  const stock = tintCss === STOCK_TINT;
  const tint = new THREE.Color(tintCss), hsl = tint.getHSL({});
  // the plain band, in the type's colour
  const back = s.band.clone();
  back.color.set(band);
  // its label art, if it has a kit: front and neck labels (the plain band is for types without one)
  let art = null;
  if (kit) {
    // the factory errors that are in the label: painted over (a misprint), the small bottle's labels on a full-size
    // bottle (minilabel: the labels keep the small bottle's size), stuck on upside down, or sideways
    const front = ek === 'misprint' && err.paint?.front ? paintMisprint(kit.front, err.paint.front) : kit.front;
    art = { src: kit, frontAspect: kit.frontAspect, neckAspect: kit.neckAspect, focus, frontGeo: gridGeo(...GRID.front), neckGeo: gridGeo(...GRID.neck), frontMat: paper(front), neckMat: paper(kit.neck),
      scale: ek === 'minilabel' ? Math.max(0.3, type?.size || 1) : 1, turn: ek === 'upside' ? Math.PI : ek === 'sideways' ? Math.PI / 2 : 0 };
    // dark art can be lifted a little (labelLift in config/bottles.json): it glows faintly with its own colours
    if (lift) for (const m of [art.frontMat, art.neckMat]) { m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = lift; }
    shapeKit(art);
  }
  const stickerGeo = gridGeo(...GRID.sticker);
  shapeSticker(stickerGeo, art?.frontAspect, focus, art?.scale ?? 1);
  look = {
    stock, tint, back, kit: art, stickerGeo, dry, promo,
    surfaceTex: stock ? s.surfaceTex : surfaceTexture(tint),
    // the same steps down from the tint as the cherry soda takes: the colour it soaks light to, and its glow
    attenuation: new THREE.Color().setHSL(hsl.h, hsl.s, hsl.l * 0.6),
    emissive: new THREE.Color().setHSL(hsl.h, hsl.s, hsl.l * 0.8),
    bubbles: tint.clone().lerp(new THREE.Color(0xffffff), 0.8),
  };
  LOOKS.set(key, look);
  return look;
}

export function applySceneLooks() {
  const s = shared();
  s.liquid.emissiveIntensity = T.scene.liquidGlow;
  const c = T.scene.condensation;
  s.glassSpec.normalScale.set(c, c);
  s.glassSpec.clearcoatNormalScale.set(1.2 * c, 1.2 * c);
  s.glassTint.normalScale.set(0.5 * c, 0.5 * c);
  s.glassHi.uniforms.cond.value = c;
  s.glassHi.uniforms.strength.value = T.scene.glassHighlights;
  if (DRY) DRY.glassHi.uniforms.strength.value = T.scene.glassHighlights;
  layoutLabels();
}

// the weld round a cap that was welded on (a factory error): a lumpy ring, steel grey with a blue and straw heat tint
let WELD = null;
function weldBead() {
  if (!WELD) {
    const geo = new THREE.TorusGeometry(1.5, 0.16, 12, 96);
    const p = geo.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
    const tints = [[0.62, 0.64, 0.68], [0.45, 0.5, 0.72], [0.78, 0.66, 0.42], [0.55, 0.57, 0.6]];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const a = Math.atan2(v.y, v.x), lump = 1 + 0.35 * Math.sin(a * 37) * Math.sin(a * 11 + 1.3) + 0.15 * Math.sin(a * 83);
      const r = Math.hypot(v.x, v.y), k = 1.5 + (r - 1.5) * lump;
      v.x *= k / r; v.y *= k / r; v.z *= lump;
      p.setXYZ(i, v.x, v.y, v.z);
      const t = tints[Math.floor((Math.sin(a * 5) * 0.5 + 0.5) * 3.99)];
      col.set(t, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    geo.rotateX(Math.PI / 2);
    WELD = { geo, mat: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.42 }) };
  }
  const m = new THREE.Mesh(WELD.geo, WELD.mat);
  m.position.y = BOTTLE_TOP - 0.52;
  m.castShadow = true;
  return m;
}

const _f = new THREE.Vector3(), _fq = new THREE.Quaternion();
export class Bottle {
  /** type: an entry from config/bottles.json (tint, label, size...). Leave it out for the standard bottle.
   *  error: its factory error, if it is the one in 150 ({ kind, ... } from config/vault.json; see lookFor) */
  constructor(type = null, { error = null } = {}) {
    const s = shared();
    const look = lookFor(type, error);
    this.error = error?.kind || null;
    this.size = this.error === 'minilabel' ? 1 : Math.max(0.3, type?.size || 1);     // (a full-size bottle with the small one's labels)
    this.group = new THREE.Group();
    this.group.name = 'bottle';
    this.group.scale.setScalar(this.size);

    // each bottle gets its own liquid material so it can drain on its own (a clip plane at the surface)
    this.liquidMat = s.liquid.clone();
    this.clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);
    this.liquidMat.clippingPlanes = [this.clip];
    this.liquidMat.clipShadows = true;
    if (!look.stock) {
      this.liquidMat.color.copy(look.tint);
      this.liquidMat.attenuationColor.copy(look.attenuation);
      this.liquidMat.emissive.copy(look.emissive);
    }
    this.liquid = new THREE.Mesh(s.liquidGeo, this.liquidMat);
    this.liquid.renderOrder = 1;
    this.liquid.castShadow = true;
    this.group.add(this.liquid);

    // The label art turns with `spin`, so the front label can face the camera however the bottle is held or set down.
    this.spin = new THREE.Group();
    this.group.add(this.spin);
    this.labels = [];                 // the pieces of art on this bottle (for keeping the hint bar off them)
    this.kit = look.kit ? look.kit.src : null;
    if (look.kit) {
      this.labels.push(new THREE.Mesh(look.kit.frontGeo, look.kit.frontMat), new THREE.Mesh(look.kit.neckGeo, look.kit.neckMat));
    } else {
      // no kit: the plain band
      this.band = new THREE.Mesh(s.bandGeo, look.back);
      this.band.castShadow = true;
      this.group.add(this.band);
    }
    const st = sticker();
    if (st.mat && look.promo) this.labels.push(new THREE.Mesh(look.stickerGeo, st.mat));     // (not on a label whose art has its own LOOK UNDER CAP)
    this.spin.add(...this.labels);

    const gl = look.dry ? dryGlass() : s;
    const tint = new THREE.Mesh(s.glassGeo, gl.glassTint);
    tint.renderOrder = 2;
    const spec = new THREE.Mesh(s.glassGeo, gl.glassSpec);
    spec.renderOrder = 3;
    const hi = new THREE.Mesh(s.glassGeo, gl.glassHi);
    hi.renderOrder = 4;
    this.group.add(tint, spec, hi);
    if (this.error === 'welded') this.group.add(weldBead());       // the cap is welded on: a rough bead of weld round the bottom of it
    if (type?.rule === 'twist') {
      const th = new THREE.Mesh(threads().geo, threads().mat);
      th.renderOrder = 3;
      this.group.add(th);
    }

    // contact shadow + a little cherry light bouncing on the desk
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: s.shadowTex, transparent: true, depthWrite: false, opacity: 0.8 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; shadow.scale.set(9.5, 9.5, 1);
    this.contactShadow = shadow;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: look.stock ? s.glowTex : s.glowWhite, color: look.stock ? 0xffffff : look.tint,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35,
    }));
    glow.rotation.x = -Math.PI / 2; glow.position.set(3.5, 0.03, 4); glow.scale.set(12, 9, 1);
    this.glow = glow;
    this.group.add(shadow, glow);

    // rising bubbles
    // the first 320 are the everyday fizz; the rest only come out in the rush after it is opened
    const N = 760;
    this.surge = 0;
    const pos = new Float32Array(N * 3);
    this.bubbleData = [];
    for (let i = 0; i < N; i++) { const q = this._newBubble(true); if (i >= 320) q.active = false; this.bubbleData.push(q); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.bubbles = new THREE.Points(g, new THREE.PointsMaterial({
      map: s.bubbleTex, size: 0.14, transparent: true, depthWrite: false, opacity: 0.55,
      blending: THREE.AdditiveBlending, color: look.stock ? 0xffd6d6 : look.bubbles,
    }));
    this.bubbles.renderOrder = 1.5;
    this.bubbles.frustumCulled = false;
    this.group.add(this.bubbles);
    this.fizz = 0.15; // bubble rate; jumps after opening

    // the top of the soda: always level, however the bottle is held
    this.surface = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({
      map: look.surfaceTex, emissive: 0xffffff, emissiveMap: look.surfaceTex, emissiveIntensity: 0.34, roughness: 0.12, transparent: true, opacity: 0.96,
      side: THREE.DoubleSide, depthWrite: false,
    }));
    this.surfClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);   // never below the bottle's floor
    this.surface.material.clippingPlanes = [this.surfClip];
    this.surface.renderOrder = 1.2;
    this.surface.visible = false;
    this.group.add(this.surface);
    this.fill = this.error === 'empty' ? 0 : 1;      // (the factory error with nothing in it)

    this.capSeat = new THREE.Object3D();
    this.capSeat.position.y = BOTTLE_TOP - 0.28;
    this.group.add(this.capSeat);
    this.open = false;
  }

  // turn the label art so the front label faces a point in the world (the camera)
  face(point) {
    const g = this.group;
    _f.copy(point).sub(g.position).applyQuaternion(_fq.copy(g.quaternion).invert());
    if (_f.x * _f.x + _f.z * _f.z > 1e-6) this.spin.rotation.y = Math.atan2(_f.x, _f.z);
  }
  // a few points on each piece of label art, in the world (out: an array of arrays of Vector3, reused)
  labelPoints(out = []) {
    this.group.updateMatrixWorld(true);
    let n = 0;
    for (const m of this.labels) {
      const pos = m.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 40));
      const list = out[n] || (out[n] = []); let k = 0;
      for (let i = 0; i < pos.count; i += step) (list[k] || (list[k] = new THREE.Vector3())).fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld), k++;
      (list[k] || (list[k] = new THREE.Vector3())).fromBufferAttribute(pos, pos.count - 1).applyMatrix4(m.matrixWorld); k++;
      list.length = k; n++;
    }
    out.length = n;
    return out;
  }

  _newBubble(anyHeight, top = FILL_HEIGHT, on = false) {
    const s = shared();
    const y = anyHeight ? 0.5 + Math.random() * Math.max(0.5, top - 1) : 0.5 + Math.random() * 2;
    const rMax = Math.max(0.1, radiusAt(s.outerPts, y) - 0.45);
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * rMax;
    return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, v: 1.5 + Math.random() * 3, ph: Math.random() * 6, active: on || !anyHeight || Math.random() < 0.35 };
  }

  update(dt) {
    const s = shared();
    const arr = this.bubbles.geometry.attributes.position.array;
    const level = this.levelY();
    this._updateLevel(s, level);
    this.fizz = Math.max(this.open ? 0.35 : 0.12, this.fizz - dt * 0.12);
    // the rush after opening: many more bubbles, bigger and brighter, forming all the way up and racing to the top
    const sg = this.surge = Math.max(0, this.surge - dt / 3.4), rush = Math.min(1, sg);
    this.bubbles.material.size = 0.14 * (1 + 1.5 * rush);
    this.bubbles.material.opacity = 0.55 + 0.4 * rush;
    for (let i = 0; i < this.bubbleData.length; i++) {
      let b = this.bubbleData[i];
      if (!b.active) {
        if (i < 320 ? Math.random() < (this.fizz * 3 + sg * 10) * dt : sg > 0.04 && Math.random() < sg * 9 * dt) {
          b = this.bubbleData[i] = this._newBubble(sg > 0.04 && Math.random() < 0.75, level, true);
        } else { arr[i * 3 + 1] = -100; continue; }
      }
      b.y += b.v * dt * (0.6 + this.fizz * 2.5) * (1 + 0.8 * rush);
      b.ph += dt * 9;
      const rMax = liquidRadius(s.outerPts, b.y) - 0.12;
      const rr = Math.hypot(b.x, b.z);
      if (rr > rMax && rr > 0) { b.x *= rMax / rr; b.z *= rMax / rr; }
      if (b.y > level - 0.1) { b.active = false; arr[i * 3 + 1] = -100; continue; }
      arr[i * 3] = b.x + Math.sin(b.ph) * 0.03; arr[i * 3 + 1] = b.y; arr[i * 3 + 2] = b.z;
    }
    this.bubbles.geometry.attributes.position.needsUpdate = true;
    this.contactShadow.material.opacity = T.scene.shadowOpacity * 1.6;
    this.glow.material.opacity = T.scene.cherryBounce * (0.25 + 0.75 * this.fill);
    this.liquidMat.emissiveIntensity = T.scene.liquidGlow;
  }

  // height (bottle space) of the liquid surface for the current fill 0..1
  levelY() { return 0.38 + (FILL_HEIGHT - 0.38) * this.fill; }

  _updateLevel(s, level) {
    this.surface.visible = this.fill > 0.004;
    this.liquid.visible = this.fill > 0.004;
    // sealed (the Display Vault): full to the cap, so turned any way it is soda all through, with no top to it
    if (this.sealed) { this.surface.visible = false; this.clip.constant = 1e4; return; }
    this.group.updateMatrixWorld(true);
    const p = new THREE.Vector3(0, level, 0).applyMatrix4(this.group.matrixWorld);
    this.clip.constant = p.y;   // keep everything below the surface height (world space, so it stays level)
    // Surface: a world-horizontal slice through a tilted bottle is close to an ellipse, long in the
    // direction of the tilt. Where the bottle narrows it reaches less far up the bottle than down it,
    // so find both ends, put the ellipse between them, and clip it at the bottle's floor (near empty,
    // the slice runs out through the base).
    const gq = this.group.getWorldQuaternion(new THREE.Quaternion());
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(gq);
    const cosT = Math.max(0.35, up.y), sinT = Math.sqrt(1 - cosT * cosT);
    const rAt = (y) => liquidRadius(s.outerPts, Math.min(LIQ_TOP, Math.max(0.45, y)));
    const end = (sign) => {       // how far along the slice, up (+1) or down (-1) the bottle, to the glass
      let d = rAt(level) / cosT;
      for (let i = 0; i < 10; i++) d = 0.5 * d + 0.5 * rAt(level + sign * d * sinT) / cosT;
      return Math.min(d, 9);
    };
    const dUp = end(1), dDown = end(-1);
    const mid = (dUp - dDown) / 2, rc = rAt(level + mid * sinT);
    const h = new THREE.Vector3(up.x, 0, up.z);
    if (h.lengthSq() < 1e-6) h.set(1, 0, 0); else h.normalize();
    const wUp = new THREE.Vector3(0, 1, 0);
    const basis = new THREE.Matrix4().makeBasis(h, new THREE.Vector3().crossVectors(wUp, h), wUp);
    const qw = new THREE.Quaternion().setFromRotationMatrix(basis);
    const inv = gq.clone().invert();
    this.surface.position.set(0, level, 0).addScaledVector(h.clone().applyQuaternion(inv), mid);
    this.surface.quaternion.copy(inv).multiply(qw);
    this.surface.scale.set((dUp + dDown) / 2, Math.sqrt(Math.max(0.0025, rc * rc - mid * mid * cosT * cosT)), 1);
    const floor = new THREE.Vector3(0, 0.45, 0).applyMatrix4(this.group.matrixWorld);
    this.surfClip.normal.copy(up);
    this.surfClip.constant = -up.dot(floor);
    this.surface.material.emissiveIntensity = 0.34 * T.scene.liquidGlow / 0.55;
  }

  dispose() {
    this.liquidMat.dispose();
    this.surface.geometry.dispose(); this.surface.material.dispose();
    this.bubbles.geometry.dispose();
    this.bubbles.material.dispose();
    this.contactShadow.geometry.dispose(); this.contactShadow.material.dispose();
    this.glow.geometry.dispose(); this.glow.material.dispose();
  }
}

export { softDiscTexture };
export const liquidShape = () => shared().liquidGeo;      // the inside of the bottle, base to mouth
export const bottleOutline = () => shared().outerPts;
