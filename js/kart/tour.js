// Go-kart test: the panel's WORLD folder. The squares the world is made of, as they come and go; how long the frames take while you
// drive from one place to the next; a jump to any junction; and one picture of the lot from straight above.
import * as THREE from 'three';
import { roads, near, junctions } from './roads.js';

const BOX = { x0: -440, x1: 560, z0: -520, z1: 222 }, COL = { none: '#3a332b', building: '#ffc81e', built: '#5b7a3a', on: '#a6d850' };
// a picture on top of everything, to look at and keep
export function showPicture(url, name, alt) {
  const a = document.createElement('a'); a.id = 'fromabove'; a.href = url; a.download = name; a.innerHTML = '<img><span>TAP THE PICTURE TO SAVE IT. TAP OUTSIDE IT TO CLOSE.</span>'; a.firstChild.src = url; a.firstChild.alt = alt;
  const box = document.createElement('div'); box.id = 'abovebox'; box.append(a); box.addEventListener('click', (e) => { if (e.target === box) box.remove(); }); document.getElementById('abovebox')?.remove(); document.body.append(box); return url;
}

export function buildTour({ T, d, W, scene, renderer, canvas, world, sun, sky, AIR, phone, county, north, valley, arena, bottle, grounds, props, smash, more, open, area, goTo, size }) {
  const el = document.createElement('canvas'), g = el.getContext('2d'), K = phone ? 0.34 : 0.4, MW = Math.round((BOX.x1 - BOX.x0) * K), MH = Math.round((BOX.z1 - BOX.z0) * K), FH = 108, N = MW; el.width = MW * 2; el.style.cssText = `position:fixed;left:calc(10px + env(safe-area-inset-left));top:118px;width:${MW}px;z-index:5;pointer-events:none;border:2px solid #17130c;border-radius:6px;background:rgba(23,19,12,.82)`; el.hidden = true; document.body.append(el);
  const X = (x) => (x - BOX.x0) * K, Z = (z) => (z - BOX.z0) * K, ms = new Float32Array(N), at = new Array(N).fill(''), sums = {}; let n = 0, t = 0;
  function squares() {
    const cell = (x0, z0, x1, z1, st) => { g.fillStyle = COL[st]; g.fillRect(X(x0) + 0.5, Z(z0) + 0.5, (x1 - x0) * K - 1, (z1 - z0) * K - 1); };
    for (const c of county.squares) if (!c.road) cell(c.x0, c.z0, c.x1, c.z1, c.on ? 'on' : c.st); for (const c of north.chunks) cell(c.cx - 19, c.cz - 19, c.cx + 19, c.cz + 19, !c.state ? 'none' : c.group.visible ? 'on' : 'built');
    const place = (x0, z0, x1, z1, left, on, name) => { cell(x0, z0, x1, z1, left ? 'none' : on ? 'on' : 'built'); g.fillStyle = '#17130c'; g.font = '700 9px sans-serif'; g.textAlign = 'center'; g.fillText(name + (left ? ` ${left}` : ''), X((x0 + x1) / 2), Z((z0 + z1) / 2) + 3); }, F = W.RACE.F;
    place(F.x0, F.z0, F.x1, F.z1, bottle.left, bottle.on, 'BOTTLENECK'); place(-96, -470, 104, -244, valley.left, valley.root.visible, 'VALLEY'); place(106, -452, 330, -320, arena.left ? 1 : 0, arena.root.visible, 'STADIUM'); place(204, -236, 560, 222, grounds.left + (smash() ? 0 : 1), grounds.root.visible, 'PROVING GROUNDS'); place(-160, -28, 160, 155.4, 0, true, 'HOME');
    g.lineWidth = 1.4; for (const r of roads) { g.strokeStyle = '#17130c'; g.beginPath(); r.p.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p.x), Z(p.z))); g.stroke(); }
    g.fillStyle = '#e3301f'; g.beginPath(); const s = Math.sin(d.yaw), c = Math.cos(d.yaw); g.moveTo(X(d.x) + s * 8, Z(d.z) + c * 8); g.lineTo(X(d.x) + c * 4 - s * 4, Z(d.z) - s * 4 - c * 4); g.lineTo(X(d.x) - c * 4 - s * 4, Z(d.z) + s * 4 - c * 4); g.fill();
  }
  function frames(y) {
    const h = FH - 34, top = 50; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, MW, FH); for (const [v, c] of [[16.7, '#a6d850'], [33.3, '#ffc81e']]) { g.strokeStyle = c; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(0, y + h - v / top * h); g.lineTo(MW, y + h - v / top * h); g.stroke(); g.globalAlpha = 1; }
    let was = ''; for (let i = 0; i < N; i++) { const k = (n + i) % N, v = ms[k]; if (!v) continue; g.fillStyle = v > 34 ? '#ff5a3c' : v > 20 ? '#ffc81e' : '#a6d850'; const q = Math.min(1, v / top) * h; g.fillRect(i, y + h - q, 1, q); if (at[k] !== was) { was = at[k]; g.fillStyle = '#fff4d8'; g.fillRect(i, y, 1, h); g.font = '700 9px sans-serif'; g.textAlign = 'left'; g.fillText(was.toUpperCase(), i + 3, y + 9); } }
    const s = sums[area()]; g.fillStyle = '#fff4d8'; g.font = '700 11px sans-serif'; g.textAlign = 'left'; if (s) g.fillText(`${area().toUpperCase()}: ${(s.t / s.n).toFixed(1)} ms, worst ${s.w.toFixed(0)}, over 34 ms: ${s.slow}`, 5, y + h + 14); const q = county.stats; g.fillText(`squares ${q.shown} shown, ${q.built} built, ${q.dropped} dropped`, 5, y + h + 28);
  }
  return {
    sums, forget() { for (const k in sums) delete sums[k]; ms.fill(0); },
    // every frame, with how long it was since the last one
    frame(v) {
      const a = area(), s = (sums[a] ||= { n: 0, t: 0, w: 0, slow: 0 }); if (v < 1000) { ms[n] = v; at[n] = a; n = (n + 1) % N; s.n++; s.t += v; s.w = Math.max(s.w, v); if (v > 34) s.slow++; }
      const sq = T.world.squares, fr = T.world.frames; el.hidden = !(sq || fr); if (el.hidden || (t += v) < 120) return; t = 0; const h = (sq ? MH : 0) + (fr ? FH : 0); if (el.height !== h * 2) { el.height = h * 2; el.style.height = `${h}px`; } g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, MW, h); if (sq) squares(); if (fr) frames(sq ? MH : 0);
    },
    junction(id) { const j = junctions.find((q) => q.id === id), q = near(j.x, j.z); goTo(j.id === 'H' ? { x: -14, z: -92, yaw: -Math.PI / 2, speed: 0 } : j.id === 'I' ? { x: 27, z: -149, yaw: Math.PI, speed: 0 } : { x: j.x - q.tx * 14, z: j.z - q.tz * 14, yaw: Math.atan2(q.tx, q.tz), speed: 0 }); },
    // all of it, built and put together, from straight above
    async picture(wide = 4096, B = BOX) {
      await open(); await bottle.finish(); await arena.finish(); valley.finish(); north.buildNow(); county.everything(true);
      const w = Math.min(renderer.capabilities.maxTextureSize, phone ? 2048 : wide), h = Math.round(w * (B.z1 - B.z0) / (B.x1 - B.x0)), c = new THREE.OrthographicCamera((B.x0 - B.x1) / 2, (B.x1 - B.x0) / 2, (B.z1 - B.z0) / 2, (B.z0 - B.z1) / 2, 1, 500), fog = scene.fog, A = AIR.yard, was = [sun.intensity, sky.intensity, renderer.toneMappingExposure, sun.castShadow], hid = [...world.horizon, scene.userData.sky].map((m) => [m, m.visible]), seen = new Map(), look = (o) => { if (!seen.has(o)) seen.set(o, o.visible); o.visible = true; };
      c.position.set((B.x0 + B.x1) / 2, 300, (B.z0 + B.z1) / 2); c.up.set(0, 0, -1); c.lookAt(c.position.x, 0, c.position.z); c.updateMatrixWorld(); scene.fog = null; for (const [m] of hid) m.visible = false; sun.intensity = A.sun; sky.intensity = A.sky; renderer.toneMappingExposure = A.exp; sun.castShadow = false;
      bottle.inPicture = true; bottle.update(0, d, c, 'race'); for (const o of [arena.root, ...arena.root.children, valley.root, grounds.root, smash().root, ...world.blocks]) look(o); for (const o of more?.() || []) look(o); for (const r of [grounds.root, smash().root]) r.traverse((o) => { if (o.userData.lost) { o.userData.lost = false; o.layers.mask = 1; } }); for (const q of north.chunks) { look(q.group); for (const m of [...q.fine, ...(q.lo ? [q.lo] : [])]) look(m); } props.cull({ x: 0, z: 0 }, 2000);
      renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.render(scene, c); const url = canvas.toDataURL('image/jpeg', 0.88);
      bottle.inPicture = false; county.everything(false); for (const [o, v] of seen) o.visible = v; scene.fog = fog; for (const [m, v] of hid) m.visible = v; [sun.intensity, sky.intensity, renderer.toneMappingExposure, sun.castShadow] = was; size(); return url;
    },
  };
}
