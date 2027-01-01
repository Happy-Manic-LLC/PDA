// Go-kart test: the STORM PHOTO LIST. A page in the STORM SCRAPBOOK with fourteen shots to get, each with an empty instant photo. When a
// photo is taken (or five times a second while a video runs) this looks at what is really in the frame: is the thing on screen, is it big
// enough, is it mostly not behind something, is the picture not a smear. The best shot of each is kept.
// It has its own place in this browser (KEY). REBUILD, a new run and the scrapbook's own clearing never touch it.
// Everything in the photo's own terms: -1 to 1 across and up it (stormcam.js, inFrame), and share = how much of the picture a thing fills.
import * as THREE from 'three';
import * as W from './world.js';

import { game, onSwitch, read, write } from './store.js';

const KEY = 'pda.kart.photolist', clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// id, what the paper says, how much of the frame it has to fill, a hint, and what else has to be true
export const SHOTS = [
  ['touchdown', 'TOUCHDOWN', 0.02, 'THE FUNNEL MEETING THE GROUND'], ['inside', 'INSIDE THE TORNADO', 0, 'GET LIFTED. OR ALMOST'], ['cow', 'COW IN THE AIR', 0.03, 'GO CLOSE, OR ZOOM. THE COW WENT CLOSE'], ['house', 'HOUSE TORN APART', 0.03, 'JUST AS THE ROOF GOES'],
  ['flash', 'POWER FLASH', 0.004, 'A TRANSFORMER, WITH THE TORNADO IN IT'], ['vehicle', 'FLYING VEHICLE', 0.004, 'A CAR, THE BUS OR THE RV. UP THERE'], ['bolt', 'LIGHTNING AND FUNNEL', 0.02, 'BOTH. AT ONCE. GOOD LUCK'], ['many', 'MULTIPLE VORTICES', 0.03, 'EF4 OR MORE. IT BRINGS FRIENDS'],
  ['tower', 'THE WATER TOWER FALLING', 0.02, 'EITHER ONE. OR WHAT COMES OUT OF IT'], ['rope', 'ROPE-OUT', 0.006, 'WHEN IT GOES THIN'], ['probe', 'PROBE LAUNCH', 0.0004, 'BOTTLE CAPS, GOING UP'], ['bull', 'BULL VS TORNADO', 0.002, 'BOTH OF THEM ANGRY'], ['big', 'THE BIG ONE', 0.03, 'AN EF5. ANY SHOT. RUN'], ['rainbow', 'AFTER THE STORM', 0.02, 'WAIT FOR IT'],
].map(([id, name, share, hint]) => ({ id, name, share, hint }));

export function buildPhotoList({ T, d, S, cam, inFrame, clear, look, power, cows, houses, junk, probe, sky, water, bottle, farm, words = {}, run, ui, sound, on = {} }) {
  let got = {}; const load = () => { try { got = JSON.parse(read(KEY) || '{}') || {}; } catch { got = {}; } if (typeof got !== 'object' || Array.isArray(got)) got = {}; }; load(); onSwitch(() => { load(); s.done = !!got.done; s.seen.length = 0; });
  const s = { t: 0, down: -99, seen: [], show: 0, done: !!got.done }, V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), broke = new Map(), filled = () => SHOTS.filter((q) => got[q.id]).length;
  function save() { for (let k = 0; k < 14; k++) { try { write(KEY, JSON.stringify(got)); return true; } catch { if (!on.shed?.()) return false; } } return false; }

  // ---------------------------------------------------------------- how big a thing is in the picture
  // the smallest upright box round these places that is still in the frame. vis = how many of them nothing is in front of
  function box(name, pts, look2 = pts) {
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9, n = 0; for (const [x, y, z] of pts) { const p = inFrame(x, y, z); if (!p) continue; n++; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } if (n < 2) return null;
    const full = Math.max(1e-6, (x1 - x0) * (y1 - y0)); x0 = clamp(x0, -1, 1); x1 = clamp(x1, -1, 1); y0 = clamp(y0, -1, 1); y1 = clamp(y1, -1, 1); const area = (x1 - x0) * (y1 - y0); if (area <= 0) return null; const e = cam.position; let vis = 0; for (const [x, y, z] of look2) if (Math.hypot(x - e.x, z - e.z) < 5 || clear(x, y, z)) vis++;
    return { name, x0, x1, y0, y1, share: area / 4, whole: area / full, vis: vis / look2.length };
  }
  // a thing w across, h high, standing at x, y, z: its outline as the camera sees it
  const thing = (name, x, y, z, w, h) => { const e = cam.matrixWorld.elements, rx = e[0], rz = e[2], l = Math.hypot(rx, rz) || 1, u = rx / l * w / 2, v = rz / l * w / 2; return box(name, [[x - u, y, z - v], [x + u, y, z + v], [x - u, y + h, z - v], [x + u, y + h, z + v]], [[x, y + h * 0.25, z], [x, y + h * 0.55, z], [x, y + h * 0.9, z]]); };
  function funnel(thin = 1) {
    if (S.stage !== 'down' && S.stage !== 'rope') return null; const e = cam.matrixWorld.elements, rx = e[0], rz = e[2], l = Math.hypot(rx, rz) || 1, pts = [], mid = []; for (const h of [1, 10, 22, 38]) { const x = S.x + S.dirX * h * 0.1, z = S.z + S.dirZ * h * 0.1, k = Math.max(3, S.girth(h)) * thin; pts.push([x - rx / l * k, S.y + h, z - rz / l * k], [x + rx / l * k, S.y + h, z + rz / l * k]); mid.push([x, S.y + h + 2, z]); } return box('FUNNEL', pts, mid);
  }
  // the bow is not anywhere: it is a way to look. Seven places along it, a long way off
  function bow() {
    if (!(sky.bow > 0.3)) return null; const c = sky.anti, up = A.set(0, 1, 0).addScaledVector(c, -c.y).normalize(), side = B.crossVectors(up, c), pts = [], R = 0.733; for (let i = 0; i <= 8; i++) { const a = (i / 8 - 0.5) * Math.PI * 0.9; V.copy(c).multiplyScalar(Math.cos(R)).addScaledVector(up, Math.sin(R) * Math.cos(a)).addScaledVector(side, Math.sin(R) * Math.sin(a)); if (V.y > 0.02) pts.push([cam.position.x + V.x * 300, cam.position.y + V.y * 300, cam.position.z + V.z * 300]); }
    const seen = pts.filter((p) => { const q = inFrame(...p); return q && Math.abs(q.x) < 1 && Math.abs(q.y) < 1; }); return seen.length > 1 ? box('RAINBOW', seen) : null;
  }

  const wave = (l, f) => { if (f?.live && f.t < 8 && f.src) { const [x, z] = f.src; l.push(thing('FLOOD', x, W.heightAt(x, z), z, 18, 2.8)); } };

  // ---------------------------------------------------------------- what each of them asks for: a box if it is there, or nothing
  const near = (o, m) => Math.hypot(o.x - d.x, o.z - d.z) < m, best = (l) => l.filter(Boolean).sort((a, b) => b.share * b.vis - a.share * a.vis)[0] || null, ok = (b, min = 0.01) => b && b.share > min && b.vis >= 0.5;
  const ASK = {
    touchdown: (f) => (S.stage === 'down' && S.t < 5 && f && inFrame(S.x, S.y + 1.5, S.z) && Math.abs(inFrame(S.x, S.y + 1.5, S.z).y) < 1 && Math.abs(inFrame(S.x, S.y + 1.5, S.z).x) < 1 ? f : null),
    inside: () => (S.stage === 'down' && (S.hold || Math.hypot(S.x - d.x, S.z - d.z) < Math.max(15, S.girth(2) + 5)) ? { name: 'INSIDE', x0: -1, x1: 1, y0: -1, y1: 1, share: 1, whole: 1, vis: 1 } : null),
    cow: () => best(cows.cows.filter((o) => (o.carry || o.drop) && near(o, 160)).map((o) => thing('COW', o.x, o.y, o.z, 2.5, 1.9))),
    house: () => best(houses.list.filter((o) => broke.has(o) && s.t - broke.get(o).t < 2).map((o) => { const H = o.H + 2, l = []; for (const x of [o.x0, o.x1]) for (const z of [o.z0, o.z1]) for (const y of [0.3, H]) l.push([x, y, z]); const cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2; return box('HOUSE', l, [[cx, H + 1, cz], [cx, H - 0.5, cz]]); })),
    flash: (f) => { const q = power.state.flash; return power.time - q.t < 0.95 && ok(f, 0.004) ? thing('POWER FLASH', q.x, q.y - 2, q.z, 4, 4) : null; },
    vehicle: () => best(junk.list.filter((c) => c.z > -9000 && (c.carry || c.fly) && c.hop > 1.6 && near(c, 200)).map((c) => thing(c.spot?.bus ? 'THE BUS' : c.spot?.rv ? 'THE RV' : 'CAR', c.x, c.y + c.hop, c.z, c.S.HL * 1.7, 2 + (c.S.big ? 1 : 0)))),
    bolt: (f, q) => (q.tags.includes('bolt') ? f : null), many: (f) => (S.ef >= 4 && S.many > 0.35 && look.cone.many > 0.15 ? f : null),
    tower() { const l = [], a = water?.(), b = bottle?.(); if (a) { const st = a.st, C = a.at; if (st.dir && !st.fallen) { const [, , sx, sz] = st.dir, u = Math.min(1.5, st.ang), k = Math.sin(u) * (C.tank + C.h / 2) + C.foot * (1 - Math.cos(u)); l.push(thing('WATER TOWER', C.x + sx * k, W.lieOf(C.x, C.z) + Math.max(0, Math.cos(u) * (C.tank + C.h / 2) - C.h / 2), C.z + sz * k, C.r * 2, C.h)); } wave(l, a.flood); }
      if (b) { if (b.dir && !b.fallen) { const [, , sx, sz] = b.dir, k = Math.sin(Math.min(1.5, b.ang)) * 15, h = Math.cos(Math.min(1.5, b.ang)) * 14; l.push(thing('WATER TOWER', b.x + sx * k, b.y + Math.max(0, h - 4), b.z + sz * k, 6, 9)); } wave(l, b.flood); } return best(l); },
    rope: () => (S.stage === 'rope' && S.thin > 0.4 ? funnel(0.4) : null), probe: () => { const p = probe.shot; return p ? thing('PROBE', p.x, p.y - 3, p.z, 9, 8) : null; },
    bull: (f) => { const b = farm?.()?.bull; return b && ok(f) ? thing('BULL', b.x, b.y, b.z, 3, 2.4) : null; }, big: (f) => (S.ef >= 5 ? f : null), rainbow: () => bow(),
  };
  // everything there is to see in the picture just now. q = what the camera's own judge made of it
  function check(q) {
    const f = funnel(), out = [], boxes = f ? [f] : []; for (const it of SHOTS) { const b = ASK[it.id](f, q); if (!b) continue; if (b !== f) boxes.push(b); const big = b.share >= it.share, free = b.vis >= 0.5, sharp = q.blur < 0.62; b.ok = big && free && sharp; out.push({ it, b, ok: b.ok, why: b.ok ? '' : !big ? 'TOO SMALL' : !free ? 'BEHIND SOMETHING' : 'BLURRED' }); }
    s.seen = out; if (T.film.boxes) outlines(boxes, out); return out;
  }
  // the points are for the first time in a run (there is nothing to score them against outside one)
  const pay = (it, g) => { g.paid = 1; run().on.did('listed', { pts: it.id === 'big' ? 10000 : 2000, name: it.name }); };
  // what matched goes in its frame, if it is the first or better than the one that is there. grab() = the picture, small
  function take(q, grab, rolling = false) {
    const hit = check(q).filter((o) => o.ok); let img = null; const fresh = []; for (const { it, b } of hit) {
      run().on.did(`list:${it.id}`); const v = +(Math.min(1, b.share * 2.2) * (0.4 + 0.6 * b.vis) * (1 - q.blur * 0.7)).toFixed(4), old = got[it.id]; if (old && !old.paid && run().inRun) pay(it, old); if (old && old.v * (rolling ? 1.2 : 1) >= v) continue; img ||= grab(); got[it.id] = { v, img, ef: Math.max(0, S.ef), near: Math.round(Math.hypot(S.x - d.x, S.z - d.z)), pts: q.pts, share: +b.share.toFixed(3), tags: q.tags, storm: S.stage === 'down' || S.stage === 'rope', at: Date.now(), kind: rolling ? 'video' : 'photo', paid: old?.paid };
      if (!old) { fresh.push(it); if (run().inRun) pay(it, got[it.id]); } }
    if (img && !rolling) save(); if (fresh.length && filled() === SHOTS.length && !s.done) { s.done = got.done = true; save(); on.done?.(); } return { fresh, hit: hit.map((o) => o.it) };
  }
  function update(dt) {
    s.t += dt; if (s.show > 0 && (s.show -= dt) <= 0) frame.hidden = true; if (S.stage === 'calm' && !broke.size) return; for (const o of houses.list) { if (!o.torn) { broke.delete(o); continue; } const b = broke.get(o); if (!b) broke.set(o, { n: o.torn, t: s.t }); else if (o.torn !== b.n) { if (o.torn > b.n) b.t = s.t; b.n = o.torn; } }
  }
  // ---- for the panel: a line round everything it saw, and how big it was
  const frame = document.createElement('div'); frame.id = 'seen'; frame.hidden = true; document.body.append(frame);
  function outlines(boxes, out) {
    const r = on.rect(); frame.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; frame.innerHTML = boxes.map((b) => { const o = out.filter((q) => q.b === b); return `<div class="${o.some((q) => q.ok) ? 'yes' : o.length ? 'no' : ''}" style="left:${(b.x0 + 1) * 50}%;top:${(b.y0 + 1) * 50}%;width:${(b.x1 - b.x0) * 50}%;height:${(b.y1 - b.y0) * 50}%"><span>${b.name} ${(b.share * 100).toFixed(b.share < 0.1 ? 1 : 0)}%, ${Math.round(b.vis * 100)}% CLEAR${o.map((q) => `<br>${q.ok ? '✓' : '✗'} ${q.it.name}${q.why ? `: ${q.why} (NEEDS ${+(q.it.share * 100).toFixed(2)}%)` : ''}`).join('')}</span></div>`; }).join('') || '<div style="inset:0"><span>NOTHING ON THE LIST IN THIS ONE</span></div>'; frame.hidden = false; s.show = 5;
  }

  // ---------------------------------------------------------------- the paper
  const tilt = (i) => ((i * 53) % 11 - 5) * 0.5;
  function html() {
    const n = filled(); return `<div class="lists"><h3>${words.title || 'SHOTS WE STILL NEED'} <em>${n} OF ${SHOTS.length}</em></h3><p>${n === SHOTS.length ? words.full || 'ALL OF THEM. WHAT IS WRONG WITH YOU. THANK YOU.' : words.sub || 'EVERY FRAME FILLED GETS THE TRUCK A NEW PAINT JOB'}</p><div class="grid">${SHOTS.map((it, i) => { const g = got[it.id]; return `<button type="button" class="pola slot${g ? ' got' : ''}" ${g ? `data-l="${it.id}"` : 'disabled'} style="transform:rotate(${tilt(i)}deg)"><u></u><div class="im">${g ? `<img alt="" src="${g.img}">` : ''}</div><i>${it.name}</i><span>${g ? '' : words.hints?.[it.id] || (game.truck && it.id === 'probe' ? 'THE SENSORS, GOING UP' : it.hint)}</span>${g ? '<s class="ok">GOT IT</s><q></q>' : ''}</button>`; }).join('')}</div></div>`;
  }
  return { s, SHOTS, check, take, save, update, html, get got() { return got; }, get count() { return filled(); }, get full() { return s.done; }, of: SHOTS.length, name: (id) => SHOTS.find((q) => q.id === id)?.name,
    // for the panel: fill one with whatever is on the screen now, or empty it
    set(id, img) { if (img) got[id] = { v: 0, img, ef: Math.max(0, S.ef), near: 0, pts: 0, tags: [], storm: false, at: Date.now(), kind: 'photo' }; else { delete got[id]; delete got.done; s.done = false; } if (filled() === SHOTS.length && !s.done) { s.done = got.done = true; on.done?.(); } save(); }, clear() { got = {}; s.done = false; save(); } };
}
