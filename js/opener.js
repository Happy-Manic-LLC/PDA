// Cast pewter bar opener, modelled on reference/BottleCap_Opener_Reference.png:
// rounded-triangle mouth with a bent tooth, tapered handle with a recessed
// "PLEASE DRINK AGAIN" panel, and a ring at the end.
// Origin = the tip of the tooth (the point that catches the cap edge). Handle runs along +x.
import * as THREE from 'three';

const THICK = 0.3, BEVEL = 0.13;          // cm; cast, chunky, soft edges
const BOUNDS = { x0: -2.8, x1: 10.8, y0: -2.3, y1: 2.3 };
const TOOTH_TIP = -0.2;                    // x of the tooth tip in shape coords

function closedCurve(pts, n) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal');
  return c.getSpacedPoints(n).slice(0, n).map((v) => new THREE.Vector2(v.x, v.y));
}
const mirror = (pts) => pts.map(([x, y]) => [x, -y]);

function outline() {
  // upper edge from the head's far end to the ring, then the ring, then the lower edge back
  const upper = [
    [-2.5, 0.9], [-2.3, 1.7], [-1.75, 2.1], [-0.95, 2.0], [0.1, 1.55], [1.05, 1.0],
    [2.0, 0.72], [3.6, 0.64], [5.6, 0.64], [7.3, 0.7], [8.25, 0.86],
  ];
  const ring = [];
  for (let i = 0; i <= 8; i++) { const a = Math.PI * 0.68 - (i / 8) * Math.PI * 1.36; ring.push([9.35 + Math.cos(a) * 1.08, Math.sin(a) * 1.08]); }
  // order: far-left point, lower edge left→right, ring (bottom→top), upper edge right→left
  const loop = [[-2.58, 0], ...mirror(upper), ...ring.slice().reverse(), ...upper.slice().reverse()];
  return closedCurve(loop, 220);
}

function mouthHole() {
  const pts = [
    [-1.85, 0], [-1.76, 0.95], [-1.32, 1.42], [-0.6, 1.28], [0.22, 0.78], [0.64, 0],
    [0.22, -0.78], [-0.6, -1.28], [-1.32, -1.42], [-1.76, -0.95],
  ];
  return closedCurve(pts, 80); // clockwise, as holes must be
}

function ringHole() {
  const p = [];
  for (let i = 0; i < 32; i++) { const a = -(i / 32) * Math.PI * 2; p.push(new THREE.Vector2(9.35 + Math.cos(a) * 0.5, Math.sin(a) * 0.5)); }
  return p;
}

// Pewter colour + pitting, with the recessed label panel (letters are separate decals).
function castTextures() {
  const W = 2048, H = Math.round(2048 * (BOUNDS.y1 - BOUNDS.y0) / (BOUNDS.x1 - BOUNDS.x0));
  const sx = (x) => ((x - BOUNDS.x0) / (BOUNDS.x1 - BOUNDS.x0)) * W;
  const sy = (y) => ((BOUNDS.y1 - y) / (BOUNDS.y1 - BOUNDS.y0)) * H;
  const make = (base, pitDark, pitLight, panel) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 26000; i++) {
      const r = 0.6 + Math.random() * Math.random() * 3.2;
      x.fillStyle = Math.random() < 0.6 ? pitDark : pitLight;
      x.globalAlpha = 0.25 + Math.random() * 0.5;
      x.beginPath(); x.arc(Math.random() * W, Math.random() * H, r, 0, 7); x.fill();
    }
    x.globalAlpha = 1;
    // recessed panel on the handle
    const px0 = sx(2.35), px1 = sx(7.75), py0 = sy(0.43), py1 = sy(-0.43);
    x.fillStyle = panel;
    x.beginPath(); x.roundRect(px0, py0, px1 - px0, py1 - py0, (py1 - py0) * 0.25); x.fill();
    return c;
  };
  const color = new THREE.CanvasTexture(make('#b9b6b0', '#77736d', '#dad6cf', '#4a4844'));
  color.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(make('#b4b4b4', '#5a5a5a', '#d0d0d0', '#303030'));
  const rough = new THREE.CanvasTexture(make('#8a8a8a', '#c8c8c8', '#5a5a5a', '#b0b0b0'));
  for (const t of [color, bump, rough]) {
    t.repeat.set(1 / (BOUNDS.x1 - BOUNDS.x0), 1 / (BOUNDS.y1 - BOUNDS.y0));
    t.offset.set(-BOUNDS.x0 / (BOUNDS.x1 - BOUNDS.x0), -BOUNDS.y0 / (BOUNDS.y1 - BOUNDS.y0));
    t.anisotropy = 8;
  }
  return { color, bump, rough };
}

function labelTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160;
  const x = c.getContext('2d');
  const text = 'PLEASE DRINK AGAIN';
  // as big as fits between the two dashes
  let px = 104, tw = 0;
  for (; px > 40; px -= 2) { x.font = `bold ${px}px "Arial Narrow", "Roboto Condensed", Impact, sans-serif`; tw = x.measureText(text).width; if (tw + 2 * (34 + 90) <= 1000) break; }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const draw = (dx, dy, col) => {
    x.fillStyle = col;
    x.fillText(text, 512 + dx, 84 + dy);
    const half = tw / 2 + 34;
    x.fillRect(512 - half - 90 + dx, 78 + dy, 70, 12);
    x.fillRect(512 + half + 20 + dx, 78 + dy, 70, 12);
  };
  draw(3, 4, 'rgba(20,18,16,0.85)');   // shadow = raised letters
  draw(0, 0, '#b7b1a6');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export class Opener {
  constructor() {
    const shape = new THREE.Shape(outline());
    shape.holes.push(new THREE.Path(mouthHole()), new THREE.Path(ringHole()));
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: THICK, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 4, curveSegments: 12,
    });
    geo.translate(0, 0, -THICK / 2);

    const tex = castTextures();
    this.steel = new THREE.MeshStandardMaterial({
      map: tex.color, bumpMap: tex.bump, bumpScale: 2.5, roughnessMap: tex.rough,
      metalness: 0.65, roughness: 0.5, envMapIntensity: 1.5,
    });
    const body = new THREE.Group();
    body.position.x = -TOOTH_TIP; // so the tooth tip sits at the origin
    const metal = new THREE.Mesh(geo, this.steel);
    metal.castShadow = true;
    body.add(metal);

    // the tooth: a tab hanging from the handle side of the mouth, bent away behind the face
    const ts = new THREE.Shape();
    ts.moveTo(0.75, -0.5); ts.lineTo(0.75, 0.5); ts.lineTo(TOOTH_TIP + 0.1, 0.36);
    ts.quadraticCurveTo(TOOTH_TIP - 0.05, 0, TOOTH_TIP + 0.1, -0.36); ts.closePath();
    const tgeo = new THREE.ExtrudeGeometry(ts, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
    tgeo.translate(-0.75, 0, -0.08);
    const tooth = new THREE.Mesh(tgeo, this.steel);
    tooth.position.set(0.75, 0, -THICK / 2 - BEVEL * 0.3);
    tooth.rotation.y = -0.55;           // bend down / behind
    tooth.castShadow = true;
    body.add(tooth);

    // embossed name on both faces (each reads correctly from its own side)
    const lt = labelTexture();
    const lmat = new THREE.MeshStandardMaterial({ map: lt, transparent: true, metalness: 0.85, roughness: 0.45, envMapIntensity: 1.6, polygonOffset: true, polygonOffsetFactor: -2 });
    const lgeo = new THREE.PlaneGeometry(5.3, 0.83);
    const z = THICK / 2 + BEVEL + 0.004;
    const front = new THREE.Mesh(lgeo, lmat); front.position.set(5.05, 0, z);
    const back = new THREE.Mesh(lgeo, lmat); back.position.set(5.05, 0, -z); back.rotation.y = Math.PI;
    body.add(front, back);

    this.root = new THREE.Group();     // position = tooth tip in world; orientation set by the game
    this.flip = new THREE.Group();     // rotation.y: 0 = handle to the right, PI = turned over, handle to the left
    this.pivot = new THREE.Group();    // rotation.z = lever angle
    this.tilt = new THREE.Group();     // 3/4 angle: roll about the handle, yaw toward the camera
    this.tilt.rotation.order = 'YXZ';
    this.root.add(this.flip);
    this.flip.add(this.pivot);
    this.pivot.add(this.tilt);
    this.tilt.add(body);
    this.body = body;
    this.root.renderOrder = 10;
    this.root.scale.setScalar(0.85);
  }

  // A point along the handle, in the world: 0 = where the handle leaves the head, 1 = its far end (the hanging hole).
  // (With a finger the opener is taken by its handle: js/main.js, gripNear.)
  handlePoint(t, out = new THREE.Vector3()) {
    this.root.updateWorldMatrix(true, true);
    return this.body.localToWorld(out.set(2 + 8.4 * t, 0, 0));
  }

}
