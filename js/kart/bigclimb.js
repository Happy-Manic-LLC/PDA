// Go-kart test: what stands on THE BIG HILL (bighill.js is its shape). A flag at the top that comes down when you get there,
// height boards up the side, a marker where you got to on your best try, and the keeping of score.
import * as THREE from 'three';
import { BIG, uv, rise, bigAt } from './bighill.js';
import { canvasTex } from './mesh.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), U = 80, POLE = 8.2;
export function buildBigClimb(scene, { d, save, keep, words, heightAt, on }) {
  const root = new THREE.Group(), lam = (o) => new THREE.MeshLambertMaterial(o), any = (l) => l[(Math.random() * l.length) | 0], X = BIG.x - 3.6, Z = BIG.z - U, Y = heightAt(X, Z); scene.add(root);
  const add = (g, m, x, y, z, to = root) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; to.add(q); return q; };
  const white = lam({ color: '#efe8d8' }), red = lam({ color: '#c3201c' }), wood = lam({ color: '#7a5a38' });
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.11, 0.13, POLE / 6, 8), i % 2 ? red : white, X, Y + (i + 0.5) * POLE / 6, Z); add(new THREE.SphereGeometry(0.24, 10, 8), lam({ color: '#ffc81e' }), X, Y + POLE + 0.1, Z); add(new THREE.CylinderGeometry(0.7, 0.9, 0.5, 8), lam({ color: '#8d8a80' }), X, Y + 0.1, Z);
  // the cloth: a sheet that waves, more the further it is from the pole
  const W = 4.2, H = 2.3, g = new THREE.PlaneGeometry(W, H, 14, 4), base = g.attributes.position.clone(), font = '"Alfa Slab One", Impact, sans-serif';
  const tex = canvasTex(512, 280, (c) => { c.fillStyle = '#ffc81e'; c.fillRect(0, 0, 512, 280); c.fillStyle = '#c3201c'; c.fillRect(0, 0, 512, 34); c.fillRect(0, 246, 512, 34); c.fillStyle = '#17130c'; c.textAlign = 'center'; c.textBaseline = 'middle'; const l = words.flag; l.forEach((s, i) => { c.font = `${Math.round(150 / l.length + 14)}px ${font}`; c.fillText(s, 256, 140 + (i - (l.length - 1) / 2) * 176 / l.length, 480); }); });
  const cloth = add(g, lam({ map: tex, side: THREE.DoubleSide }), X, 0, Z); cloth.rotation.y = 0.25;
  // boards every ten metres, on the right as you go up
  const board = (u, a, b, back, ink) => { const x = BIG.x + BIG.hw + 0.55, z = BIG.z - u, y = heightAt(x, z); add(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), wood, x, y + 0.9, z); const t = canvasTex(256, 144, (c) => { c.fillStyle = back; c.fillRect(0, 0, 256, 144); c.strokeStyle = ink; c.lineWidth = 8; c.strokeRect(8, 8, 240, 128); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${b ? 58 : 84}px ${font}`; c.fillText(a, 128, b ? 50 : 76, 220); if (b) { c.font = `30px ${font}`; c.fillText(b, 128, 104, 220); } }); const m = add(new THREE.BoxGeometry(1.7, 0.96, 0.08), [wood, wood, wood, wood, lam({ map: t }), wood], x, y + 2.1, z); m.rotation.y = -0.2; return [m, x, z]; };
  const at = (h) => { let u = 0; while (u < 76 && rise(u) - BIG.base < h) u += 0.25; return u; }; for (const h of [10, 20, 30, 40]) board(at(h), `${h} M`, null, '#efe8d8', '#17130c');
  // your best: a stake with a ribbon on it
  const stake = new THREE.Group(); add(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), white, 0, 1.4, 0, stake); const rib = add(new THREE.PlaneGeometry(1.3, 0.5), lam({ color: '#ff4fa0', side: THREE.DoubleSide }), -0.68, 2.7, 0, stake); root.add(stake);
  const mark = () => { const h = save.hill || 0; stake.visible = h > 3 && h < BIG.top - BIG.base - 1; if (!stake.visible) return; const z = BIG.z - at(h), x = BIG.x + BIG.hw + 0.3; stake.position.set(x, heightAt(x, z), z); }; mark();
  const s = { up: 1, vy: 0, live: false, top: 0, was: 0, still: 0, won: false, t: 0, tries: 0 };
  const best = (h) => { const old = save.hill || 0; if (h <= old + 0.4) return false; save.hill = Math.round(h * 10) / 10; keep(); mark(); return old > 0; };
  function over() { s.live = false; if (s.won || s.top < 6) return; s.tries++; const h = Math.round(s.top), more = best(s.top); ui(more ? [`${h} METRES`, `NEW BEST. ${any(words.better)}`] : [`${h} METRES`, `BEST IS ${Math.round(save.hill || h)}. ${any(words.short)}`]); }
  const ui = (l) => on.shout(...l);
  return {
    s, root, get climbing() { return s.live && !s.won ? Math.max(0, Math.round(d.y - BIG.base)) : null; },
    raise() { s.won = false; s.up = 1; s.vy = 0; s.live = false; s.top = 0; },
    update(dt, cam) {
      s.t += dt; root.visible = cam.position.z < -120 && cam.position.z > -420; const { u, v } = uv(d.x, d.z), where = bigAt(d.x, d.z), h = d.y - BIG.base;
      if (!s.live && u > 1 && u < 12 && Math.abs(v) < BIG.hw + 1) { s.live = true; s.top = h; s.still = 0; if (s.won) this.raise(), s.live = true; }
      if (s.live) {
        if (where && d.big !== undefined && Math.abs(v) < BIG.hw + 2) s.top = Math.max(s.top, h);
        if (!s.won && u > 75.5 && u < BIG.end && Math.abs(v) < BIG.hw + 1 && d.y > BIG.top - 1.2 && !d.air && !(d.over > 0)) { s.won = true; s.top = BIG.top - BIG.base; const first = !(save.hill >= BIG.top - BIG.base - 1); best(s.top); save.hill = BIG.top - BIG.base; save.hillTops = (save.hillTops || 0) + 1; keep(); mark(); ui(first ? words.first : any(words.top)); on.top(first); }
        s.still = d.speed < 0.6 && !d.air ? s.still + dt : 0; if (u < 1 || (!where && !d.air) || (s.top - h > 9 && !s.won) || (s.still > 2.5 && !s.won)) over();
      }
      if (!root.visible) return;
      // down it comes: it lets go, drops, and lands in a heap
      if (s.won && s.up > 0) { s.vy += dt * 0.9; s.up = Math.max(0, s.up - s.vy * dt); if (!s.up) on.down?.(X, Y, Z); }
      const y = Y + 0.4 + (POLE - H - 0.5) * s.up, p = g.attributes.position, flat = 1 - clamp(s.up * 6); cloth.position.y = y + H / 2 - flat * 0.4;
      for (let i = 0; i < p.count; i++) { const k = (base.getX(i) + W / 2) / W, w = Math.sin(s.t * 5.2 - k * 6 + base.getY(i) * 0.7) * 0.34 * k * (1 - flat * 0.8); p.setXYZ(i, 0.12 + k * W * (1 - 0.35 * flat), base.getY(i) * (1 - 0.72 * flat) - 0.22 * k * k - flat * 0.7 * Math.abs(Math.sin(k * 9)) * 0.4, w); } p.needsUpdate = true; g.computeVertexNormals();
      rib.rotation.y = Math.sin(s.t * 4) * 0.4;
    },
  };
}
