// Go-kart test: the picture with the name of I MUST MONSTER TRUCK! on it, and everywhere it goes. It is never drawn here, only put up: on the
// screen (the choice, the opening, the top of the menu), and in the world, where somebody has paid for it: a billboard by the county road, a
// banner on the front of the BOTTLE BOWL, and a poster in the garage (garagelife.js). PLEASE DRINK AGAIN has none of these.
import * as THREE from 'three';
import { AT, DOOR } from './bowl.js';
import { Parts, canvasTex, rng } from './mesh.js';
import { game, onSwitch } from './store.js';

const IMG = new URL('../../assets/img/immt/', import.meta.url).href;
export const LOGO = `${IMG}immt-logo-1000.webp`, WIDE = 1514 / 1040, NAME = 'I MUST MONSTER TRUCK!';
let one = null; const got = () => (one ||= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = LOGO; }));
export function logoImg(cls = '') { const i = new Image(); i.src = LOGO; i.alt = NAME; i.className = cls; i.draggable = false; return i; }
// the whole of it, inside a box, as big as it goes
const fit = (g, i, x, y, w, h) => { const k = Math.min(w / i.width, h / i.height), W = i.width * k, H = i.height * k; g.imageSmoothingQuality = 'high'; g.drawImage(i, x + (w - W) / 2, y + (h - H) / 2, W, H); };
// something flat with the logo on it: back(g, w, h) paints what it is printed on, at once; the logo follows when it has arrived
function printed(w, h, back, [x, y, lw, lh], over) { const t = canvasTex(w, h, back); t.anisotropy = 8; got().then((i) => { if (!i) return; const g = t.image.getContext('2d'); g.save(); fit(g, i, x, y, lw, lh); g.restore(); over?.(g, w, h); t.needsUpdate = true; }); return t; }
const rays = (g, w, h, a, b, n = 15) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; const R = Math.hypot(w, h); for (let i = 0; i < n; i++) { const q = i / n * 6.2832, d = 3.1416 / n; g.beginPath(); g.moveTo(w / 2, h * 0.55); g.lineTo(w / 2 + Math.cos(q) * R, h * 0.55 + Math.sin(q) * R); g.lineTo(w / 2 + Math.cos(q + d) * R, h * 0.55 + Math.sin(q + d) * R); g.fill(); } };

export function poster() { return printed(768, 560, (g, w, h) => { const R = rng(41); g.fillStyle = '#e9dcb8'; g.fillRect(0, 0, w, h); g.save(); g.beginPath(); g.rect(16, 16, w - 32, h - 32); g.clip(); rays(g, w, h, '#f2b41c', '#eca60f'); g.restore(); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,60,20,${R() * 0.07})`; g.beginPath(); g.arc(R() * w, R() * h, 4 + R() * 40, 0, 7); g.fill(); } }, [44, 34, 680, 492], (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(w / 2 - 1.5, 0, 3, h); g.fillRect(0, h / 2 - 1.5, w, 3); g.fillStyle = 'rgba(40,24,8,.16)'; g.fillRect(w / 2 + 1.5, 0, 3, h); g.fillRect(0, h / 2 + 1.5, w, 3); for (const [x, y, a] of [[46, 12, -0.7], [w - 46, 14, 0.7], [44, h - 14, 0.7], [w - 44, h - 12, -0.7]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(206,202,180,.9)'; g.fillRect(-52, -16, 104, 32); g.restore(); } }); }

export function buildSigns(scene, { boards, mat, heightAt, phone, view }) {
  const lam = (map) => new THREE.MeshLambertMaterial({ map }), W = 7.6, H = 5.5;
  // ---------------------------------------------------------------- the billboard: two telegraph poles, planks, a walkway for whoever pastes it up, and three lamps nobody has changed
  const AD = { x: -212, z: 23.5, yaw: 0.95 }, P = new Parts();
  for (const s of [-1, 1]) { P.cyl(0.17, 0.21, 8.4, '#6f5236', [s * 2.5, 4.1, -0.28], 8); P.box(0.14, 5.2, 0.14, '#5f462d', [s * 2.5, 2.2, -1.2, 0.4, 0, 0]); } for (let i = 0; i < 5; i++) P.box(W + 0.1, H / 5 - 0.03, 0.09, i % 2 ? '#7b5d3f' : '#6a4f34', [0, 2.9 + H / 5 * (i + 0.5), -0.06]); P.box(W + 0.5, 0.1, 0.8, '#8a6a46', [0, 2.72, 0.35]); for (let i = 0; i < 5; i++) P.box(0.07, 0.07, 0.75, '#4c4f52', [(i - 2) * 1.8, 2.62, 0.35]);
  for (const x of [-2.4, 0, 2.4]) { P.box(0.05, 0.05, 1.0, '#3a3d40', [x, 8.62, 0.4]); P.cyl(0.09, 0.2, 0.26, x ? '#3f5a46' : '#4a4d50', [x, 8.5, 0.92, 0.5, 0, 0], 10); } for (const [x, y, w, h] of [[0, 8.43, W + 0.24, 0.14], [0, 2.87, W + 0.24, 0.14]]) P.box(w, h, 0.16, '#17130c', [x, y, 0]); for (const s of [-1, 1]) P.box(0.14, H + 0.1, 0.16, '#17130c', [s * (W / 2 + 0.05), 5.65, 0]);
  const post = P.mesh(mat), ad = new THREE.Mesh(new THREE.PlaneGeometry(W, H), lam(printed(1216, 880, (g, w, h) => { const R = rng(7); rays(g, w, h, '#2f6fb5', '#3a7cc2'); g.fillStyle = '#5b8f34'; g.fillRect(0, h * 0.86, w, h); for (let i = 1; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(i * w / 6, 0, 2, h); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(i * w / 6 + 2, 0, 2, h); } for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${R() * 0.05})`; g.fillRect(R() * w, R() * h, 20 + R() * 130, 2 + R() * 30); } }, [70, 34, 1076, 790], (g, w, h) => { g.font = '900 46px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.fillText('PAID FOR BY A TRUCK', w / 2, h - 20); }))); ad.material.emissive.set('#ffffff'); ad.material.emissiveMap = ad.material.map; ad.material.emissiveIntensity = 0.28;          // (the lamps do work)
  ad.position.set(0, 5.65, 0.02); post.add(ad); post.castShadow = true; ad.receiveShadow = true; const sign = boards.put(post, AD.x, AD.z, AD.yaw, W, 8, { far: 320, lie: 0.3 });

  // ---------------------------------------------------------------- the banner: cloth, hung off the front of the stadium by its top edge, and it moves
  const BW = 27.6, BH = 13.2, NX = 18, NY = 7, HANG = { x: DOOR.x0 - 1.9, y: AT.y + 9.9, z: AT.z - 40 }, cloth = new THREE.PlaneGeometry(BW, BH, NX, NY), home = cloth.attributes.position.array.slice(), ban = new THREE.Mesh(cloth, lam(printed(1380, 660, (g, w, h) => { rays(g, w, h, '#1d4f96', '#2660b0', 21); const q = 55; for (let i = 0; i < 3; i++) for (let j = 0; j < 12; j++) { g.fillStyle = (i + j) % 2 ? '#17130c' : '#ffc81e'; g.fillRect(i * q, j * q, q, q); g.fillRect(w - (i + 1) * q, j * q, q, q); } g.fillStyle = '#17130c'; g.fillRect(3 * q, 0, 7, h); g.fillRect(w - 3 * q - 7, 0, 7, h); }, [190, 20, 1000, 620]))); ban.material.side = THREE.DoubleSide;
  ban.rotation.y = -Math.PI / 2; ban.position.set(HANG.x, HANG.y, HANG.z); scene.add(ban); ban.frustumCulled = true; { const R = new Parts(); R.cyl(0.16, 0.16, BW + 1, '#8a8178', [0, BH / 2 + 0.1, 0, 0, 0, Math.PI / 2], 8); for (let i = 0; i <= 8; i++) R.box(0.12, 0.5, 0.12, '#c9ced1', [(i / 8 - 0.5) * (BW - 0.6), BH / 2 + 0.02, 0.05]); ban.add(R.mesh(mat)); }
  let t = 0; function update(dt) {
    const on = game.truck; sign.off = !on; if (!on) { ban.visible = false; return; } const c = view.cam.position, l = Math.hypot(c.x - ban.position.x, c.z - ban.position.z); ban.visible = l < 620; if (!ban.visible || l > (phone ? 120 : 220)) return;
    t += dt; const a = cloth.attributes.position; for (let i = 0; i < a.count; i++) { const x = home[i * 3], y = home[i * 3 + 1], low = 0.5 - y / BH; a.array[i * 3 + 2] = low * (0.55 * Math.sin(t * 1.5 + x * 0.42) + 0.28 * Math.sin(t * 2.7 + x * 0.8 + y * 0.5)) + 0.25 * low; } a.needsUpdate = true; cloth.computeVertexNormals();
  }
  return { update, sign, ban };
}

// ---------------------------------------------------------------- the page itself: its name, its icon, and what a phone puts on its home screen
export function buildBadge() {
  const head = document.head, link = (rel, o = {}) => { let l = head.querySelector(`link[rel="${rel}"]`); if (!l) { l = document.createElement('link'); l.rel = rel; head.append(l); } Object.assign(l, o); return l; }, meta = (n, v) => { let m = head.querySelector(`meta[name="${n}"]`); if (!m) { m = document.createElement('meta'); m.name = n; head.append(m); } m.content = v; }, own = new URL('../../assets/img/icons/', import.meta.url).href, root = new URL('../../', import.meta.url).href;
  const show = () => { const on = game.truck; document.title = on ? NAME : 'PLEASE DRINK AGAIN: go-kart'; head.querySelectorAll('link[rel="icon"]').forEach((l) => l.remove()); link('icon', { type: 'image/png', href: on ? `${IMG}immt-icon-32.png` : `${own}icon-192.png` }); link('apple-touch-icon', { href: on ? `${IMG}immt-icon-180.png` : `${own}apple-touch-icon.png` }); link('manifest', { href: on ? `${root}monster-truck.webmanifest` : `${root}manifest.webmanifest` }); meta('apple-mobile-web-app-title', on ? 'Monster Truck' : 'Drink Again'); }; show(); onSwitch(show);
}
