// Go-kart test: what the stadium has handed out, on a shelf over the small old trophies in the garage of I MUST MONSTER TRUCK! A bottle cap on a stand for
// every medal, the best ones first; for no medal a ribbon, pinned to the front of the shelf: PARTICIPATED, LOUDLY. (bowlshow.js counts them: run.save.show.got)
import * as THREE from 'three';
import { Parts, canvasTex } from './mesh.js';
import { game } from './store.js';

const AT = { x: 15.98, y: 3.42, z: 11.5 }, LONG = 4.9, FITS = 9, RIBBONS = 7, INK = { gold: ['#ffcb2e', '#b97c0c'], silver: ['#dde4ea', '#87919a'], bronze: ['#cf8143', '#7d4417'] };
export function buildTrophies(scene, { run, mat, cam, ribbon, garage }) {
  const root = new THREE.Group(); root.name = 'medals'; root.position.set(AT.x, AT.y, AT.z); scene.add(root); let was = '', made = []; const tex = canvasTex(256, 96, (g) => { g.fillStyle = '#e8408c'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#9b1c5a'; g.fillRect(0, 0, 256, 7); g.fillRect(0, 89, 256, 7); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const [a, b] = ribbon.split(', '); g.font = '900 37px Impact, "Arial Black", sans-serif'; g.fillText(a + (b ? ',' : ''), 128, 32, 236); g.fillText(b || '', 128, 69, 236); }), rm = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
  const metal = {}; for (const k in INK) metal[k] = new THREE.MeshStandardMaterial({ color: INK[k][0], roughness: 0.32, metalness: 0.55, emissive: INK[k][1], emissiveIntensity: 0.35 }); const capG = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 42; i++) { const a = i / 42 * Math.PI * 2, r = i % 2 ? 0.235 : 0.212; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); g.rotateY(-Math.PI / 2); return g; })();
  const numT = {}, num = (k) => (numT[k] ||= new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = '#2a1a06'; g.font = '900 104px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText({ gold: '1', silver: '2', bronze: '3' }[k], 64, 70); }) }));
  function build(got) {
    for (const o of made) { root.remove(o); o.userData.own?.dispose(); } made = []; const add = (o) => { root.add(o); made.push(o); return o; }, P = new Parts(); const l = ['gold', 'silver', 'bronze'].flatMap((k) => Array(Math.min(FITS, got[k] || 0)).fill(k)).slice(0, FITS);
    P.box(0.42, 0.07, LONG, '#7a5432', [0, 0, 0]); for (const z of [-LONG / 2 + 0.3, 0, LONG / 2 - 0.3]) P.box(0.3, 0.3, 0.06, '#5f3f22', [0.04, -0.17, z]);
    l.forEach((k, i) => { const z = (i - (l.length - 1) / 2) * 0.53; P.box(0.24, 0.1, 0.26, '#2b2521', [0, 0.085, z]); P.box(0.05, 0.14, 0.05, INK[k][1], [0, 0.2, z]); const c = add(new THREE.Mesh(capG, metal[k])); c.position.set(0.035, 0.47, z); c.castShadow = true; const n = add(new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.25), num(k))); n.userData.own = n.geometry; n.rotation.y = -Math.PI / 2; n.position.set(-0.062, 0.47, z); });
    const base = add(new THREE.Mesh(P.bake(), mat)); base.userData.own = base.geometry; base.castShadow = base.receiveShadow = true;
    const n = Math.min(RIBBONS, got.none || 0); for (let i = 0; i < n; i++) { const r = add(new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.21), rm)); r.userData.own = r.geometry; r.rotation.set(0, -Math.PI / 2, 0); r.rotateZ((i % 2 ? 1 : -1) * (0.05 + (i * 37 % 10) / 90)); r.position.set(-0.235, -0.1 - (i % 2) * 0.05, (i - (n - 1) / 2) * 0.6); }
  }
  return { root, AT, update() { const b = run.save?.show, n = b && b.n > 0; root.visible = !!n && game.id === 'truck' && cam.position.distanceTo(root.position) < 70 && !garage.falling && !((garage.gone || 0) > (garage.model?.roofs || 9) * 0.5); if (!root.visible) return; const key = JSON.stringify(b.got); if (key !== was) { was = key; build(b.got); } } };
}
