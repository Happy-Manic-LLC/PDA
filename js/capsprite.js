// Small pictures of real caps, for the cap jar. The jar on the desk is a flat drawing (js/capjar.js), but the caps in
// it are the game's own 3D cap (js/cap.js), rendered once each into a little picture: the same metal, the same brand
// top, lit like the desk. Each one lies a little differently (which way up, how it leans), decided by its number in
// the jar, so the pile never reshuffles. If the graphics card will not hand the picture back, capSprite returns ''
// and the jar falls back to its drawn caps.
import * as THREE from 'three';
import { Cap } from './cap.js';

const SIZE = 144;                  // pixels a side (a cap in the jar is drawn at 30 to 70)
const cache = new Map();           // 'brand|n' -> data: address
let rig = null;
const rnd = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

function makeRig(env) {
  const scene = new THREE.Scene();
  scene.environment = env || null;
  scene.environmentIntensity = 0.9;
  const key = new THREE.DirectionalLight(0xffd2a0, 2.1); key.position.set(-3, 6, 4);
  const rim = new THREE.DirectionalLight(0xbfe0ff, 1.1); rim.position.set(5, 3, -2);
  scene.add(key, rim, new THREE.HemisphereLight(0xfff0dc, 0x3a2416, 0.75));
  // seen from the front and a little above, as you look at a jar on a desk
  const cam = new THREE.OrthographicCamera(-1.95, 1.95, 1.95, -1.95, 0.1, 50);
  cam.position.set(0, 4.6, 8.2); cam.lookAt(0, 0.1, 0);
  const target = new THREE.WebGLRenderTarget(SIZE * 2, SIZE * 2, { samples: 4 });
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
  const big = document.createElement('canvas'); big.width = big.height = SIZE * 2;
  return { scene, cam, target, canvas, big, px: new Uint8Array(SIZE * 2 * SIZE * 2 * 4) };
}

// renderer, env: the game's own (js/main.js). sheet: the cap sheet picture. top: the brand's cap-top picture (or null).
// key: what to remember it by (the brand). n: which cap in the jar it is.
export function capSprite(renderer, env, sheet, top, key, n) {
  const id = `${key}|${n}`;
  if (cache.has(id)) return cache.get(id);
  let url = '';
  try {
    rig ||= makeRig(env);
    const { scene, cam, target, canvas, big, px } = rig;
    const up = rnd(n, 9) >= 0.3;                     // most lie top up; the rest show their liner
    const cap = new Cap(sheet, { lines: ['PLEASE', 'DRINK', 'AGAIN'], size: 'big', contrast: 1.3 }, 0.3, top || null);
    const g = cap.group;
    const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(rnd(n, 6) * 6.283), 0, Math.sin(rnd(n, 6) * 6.283)), (rnd(n, 7) - 0.3) * 0.5);
    const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(n, 3) * 6.283);
    const flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), up ? 0 : Math.PI);
    g.quaternion.copy(lean).multiply(yaw).multiply(flip);
    g.position.y = up ? 0 : 0.62;
    scene.add(g);
    const was = renderer.getRenderTarget(), col = new THREE.Color(), a = renderer.getClearAlpha();
    renderer.getClearColor(col);
    renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE * 2, SIZE * 2, px);
    renderer.setRenderTarget(was); renderer.setClearColor(col, a);
    scene.remove(g); cap.dispose();
    // what comes back is upside down, in linear light and multiplied by its own alpha: put all three right
    const S = SIZE * 2, x = big.getContext('2d'), img = x.createImageData(S, S), d = img.data;
    let seen = 0;
    for (let row = 0; row < S; row++) {
      for (let c = 0; c < S; c++) {
        const s = ((S - 1 - row) * S + c) * 4, t = (row * S + c) * 4, al = px[s + 3];
        if (!al) continue;
        seen++;
        for (let k = 0; k < 3; k++) { const v = Math.min(1, px[s + k] / al); d[t + k] = Math.round(255 * Math.pow(v, 1 / 2.2)); }
        d[t + 3] = al;
      }
    }
    if (seen > 400) {
      x.putImageData(img, 0, 0);
      const y = canvas.getContext('2d');
      y.clearRect(0, 0, SIZE, SIZE); y.imageSmoothingQuality = 'high'; y.drawImage(big, 0, 0, SIZE, SIZE);
      url = canvas.toDataURL('image/webp', 0.9);
      if (!url.startsWith('data:image/webp')) url = canvas.toDataURL('image/png');
    }
  } catch (e) { console.warn('cap sprite failed', e); url = ''; }
  cache.set(id, url);
  return url;
}

// One real cap held up with its liner to you, for the opening ad: the same metal and the same dot-matrix print as the
// caps you open. lines: what is printed in it. Returns a picture's address, or '' if the graphics card will not hand it
// back (the ad then prints the words plainly).
let portraitRig = null;
export function capPortrait(renderer, env, sheet, lines, size = 640) {
  let url = '';
  try {
    if (!portraitRig || portraitRig.size !== size) {
      const scene = new THREE.Scene();
      scene.environment = env || null; scene.environmentIntensity = 1;
      const key = new THREE.DirectionalLight(0xffc98a, 1.6); key.position.set(-3, 4, 7);
      const rim = new THREE.DirectionalLight(0xbfe0ff, 0.45); rim.position.set(5, -2, 4);
      scene.add(key, rim, new THREE.HemisphereLight(0xffe8c8, 0x3a2416, 0.55));
      const cam = new THREE.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 0.1, 50);
      cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
      portraitRig = { scene, cam, size, target: new THREE.WebGLRenderTarget(size, size, { samples: 4 }), px: new Uint8Array(size * size * 4) };
    }
    const { scene, cam, target, px } = portraitRig;
    scene.environment = env || scene.environment;
    const cap = new Cap(sheet, { lines, size: 'big', contrast: 1.6 }, 0.02, null);       // (hardly a flaw in the print: this one has to be read at a glance)
    const g = cap.group;
    // its top is +y: turn that away from you, and lean it back a touch so the crimped wall catches the light
    g.rotation.set(-Math.PI / 2 - 0.16, 0, 0);
    scene.add(g);
    new THREE.Box3().setFromObject(g).getCenter(g.position).multiplyScalar(-1);      // (in the middle of the picture)
    const was = renderer.getRenderTarget(), col = new THREE.Color(), a = renderer.getClearAlpha();
    renderer.getClearColor(col);
    renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(target, 0, 0, size, size, px);
    renderer.setRenderTarget(was); renderer.setClearColor(col, a);
    scene.remove(g); cap.dispose();
    // what comes back is upside down, in linear light and multiplied by its own alpha (as for capSprite)
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'), img = x.createImageData(size, size), d = img.data;
    let seen = 0;
    for (let row = 0; row < size; row++) {
      for (let k = 0; k < size; k++) {
        const s = ((size - 1 - row) * size + k) * 4, t = (row * size + k) * 4, al = px[s + 3];
        if (!al) continue;
        seen++;
        for (let j = 0; j < 3; j++) { const v = Math.min(1, px[s + j] / al); d[t + j] = Math.round(255 * Math.pow(v, 1 / 2.2)); }
        d[t + 3] = al;
      }
    }
    if (seen > size * size * 0.2) {
      x.putImageData(img, 0, 0);
      url = c.toDataURL('image/webp', 0.92);
      if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/png');
    }
  } catch (e) { console.warn('cap portrait failed', e); url = ''; }
  return url;
}
