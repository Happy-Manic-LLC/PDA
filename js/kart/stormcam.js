// Go-kart test: the camcorder. While a tornado is on the ground you can hold a camera out of whatever you are driving: tap for a
// photo, hold for up to ten seconds of video, and it is scored on the spot: how close, how much of the picture it fills, whether
// you got its foot in, how strong it was, and whatever else was in the air. The best twelve go in the STORM SCRAPBOOK, which has
// its own place in this browser (KEY) and which nothing else ever clears.
// A photo is the middle of the game's own picture, made smaller: what was in the viewfinder is what you get.
import * as THREE from 'three';
import * as W from './world.js';

const KEY = 'pda.kart.scrapbook', KEEP = 12, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), $ = (id) => document.getElementById(id), num = (v) => Math.round(v).toLocaleString('en-US'), any = (l) => (l?.length ? l[(Math.random() * l.length) | 0] : ''), two = (v) => String(v).padStart(2, '0');
const ZOOMS = [1, 1.75, 3], MAX = 10, HOLD = 0.32, DAY = 'OCT 14 1997', MARK = '"Segoe Print", "Bradley Hand", "Marker Felt", "Comic Sans MS", cursive';

export function buildStormCam(scene, { T, d, phone, view, canvas, storm, look, power, cows, houses, words = {}, sound, noise, run, ui, mode }) {
  const S = storm.S, cam = view.cam, el = $('film'), vf = el.querySelector('.vf'), rec = el.querySelector('.rec'), tc = el.querySelector('.tc'), clockEl = el.querySelector('.clock'), zoomEl = el.querySelector('.zm'), card = $('snapcard'), book = $('scrap'), flashEl = $('flashbulb'), row = $('filmrow'), bFilm = $('bFilm');
  const s = { on: false, zoom: 0, yaw: 0, pitch: 0, fov: 60, panX: 0, panY: 0, t: 0, held: -1, rec: null, cool: 0, want: null, blur: 0, shake: 0, px: 0, py: 0, best: 0, tape: 0, last: null };
  const eye = new THREE.Vector3(), V = new THREE.Vector3(), V2 = new THREE.Vector3(), rect = { x: 0, y: 0, w: 1, h: 1 }, can = () => (S.stage === 'down' || S.stage === 'rope') && mode().live;

  // ---------------------------------------------------------------- holding it
  function toggle(on = !s.on) { if (on === s.on || (on && !can())) return s.on; s.on = on; el.classList.toggle('on', on); row.classList.toggle('on', on); document.body.classList.toggle('filming', on); bFilm.firstChild.textContent = on ? 'PUT IT AWAY' : 'CAMERA'; if (on) { s.zoom = 0; s.panX = s.panY = 0; s.fov = 60; aim(eye); s.yaw = goal.yaw; s.pitch = goal.pitch; frame(); noise.rec(true); } else { stopTape(); s.held = -1; view.c.film = null; view.snap?.(d); } return on; }
  const zoom = () => { s.zoom = (s.zoom + 1) % ZOOMS.length; noise.rec(true); };
  // the middle of the screen, as wide as a photo is: 4 to 3, or 4 to 5 on a phone held upright
  function frame() { const w = innerWidth, h = innerHeight, tall = w < h, a = tall ? 0.8 : 4 / 3, m = tall ? 0.94 : 0.86; let fh = h * m, fw = fh * a; if (fw > w * 0.94) { fw = w * 0.94; fh = fw / a; } rect.w = fw; rect.h = fh; rect.x = (w - fw) / 2; rect.y = tall ? Math.max(8, Math.min(86, (h - fh) * 0.34)) : (h - fh) / 2; vf.style.cssText = `left:${rect.x}px;top:${rect.y}px;width:${fw}px;height:${fh}px`; }
  addEventListener('resize', frame);
  // where it wants to point: at the foot of it, with the sky above
  const goal = { yaw: 0, pitch: 0 }; function aim(e) { const up = d.tank ? 4.7 : d.big ? 4.35 : 1.95; e.set(d.x, d.y + up, d.z); const far = Math.max(4, Math.hypot(S.x - e.x, S.z - e.z)); goal.yaw = Math.atan2(S.x - e.x, S.z - e.z) + s.panX; goal.pitch = clamp(Math.atan2(S.y + 2 - e.y, far) + s.fov * 0.01745 * 0.27 + s.panY, -0.6, 1.2); }
  let drag = null; canvas.addEventListener('pointerdown', (e) => { if (!s.on) return; if (e.pointerType === 'mouse' && e.button === 0) down(); else if (e.pointerType !== 'mouse') drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; }); addEventListener('pointermove', (e) => { if (!s.on) return; if (e.pointerType === 'mouse') { const k = 0.35; s.panX = -(e.clientX / innerWidth * 2 - 1) * k * s.fov / 60; s.panY = (1 - e.clientY / innerHeight * 2) * k * 0.7 * s.fov / 60; } else if (drag && e.pointerId === drag.id) { s.panX = clamp(s.panX + (e.clientX - drag.x) * 0.003, -0.6, 0.6); s.panY = clamp(s.panY + (e.clientY - drag.y) * 0.002, -0.4, 0.5); drag.x = e.clientX; drag.y = e.clientY; } }); addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') up(); if (drag?.id === e.pointerId) drag = null; }); canvas.addEventListener('wheel', (e) => { if (!s.on) return; s.zoom = clamp(s.zoom + (e.deltaY < 0 ? 1 : -1), 0, ZOOMS.length - 1); }, { passive: true });
  function down() { if (!s.on || s.held >= 0) return; s.held = 0; $('bShot').classList.add('on'); }
  function up() { if (s.held < 0) return; $('bShot').classList.remove('on'); const short = !s.rec; s.held = -1; if (short) { if (s.cool <= 0) s.want = 'photo'; } else stopTape(); }
  for (const [ev, fn] of [['pointerdown', down], ['pointerup', up], ['pointercancel', up]]) $('bShot').addEventListener(ev, (e) => { e.preventDefault(); if (ev === 'pointerdown') { try { $('bShot').setPointerCapture(e.pointerId); } catch { /* it still works */ } } fn(); });
  $('bZoom').addEventListener('click', (e) => { zoom(); e.currentTarget.blur(); }); bFilm.addEventListener('click', (e) => { toggle(); e.currentTarget.blur(); });

  // ---------------------------------------------------------------- what is in the picture
  // a place on the screen, in the photo's own terms: -1 to 1 across it. null = behind you
  function inFrame(x, y, z) { V.set(x, y, z).project(cam); if (V.z > 1 || V2.set(x, y, z).applyMatrix4(cam.matrixWorldInverse).z > 0) return null; const px = (V.x + 1) / 2 * innerWidth, py = (1 - V.y) / 2 * innerHeight; return { x: (px - rect.x - rect.w / 2) / (rect.w / 2), y: (py - rect.y - rect.h / 2) / (rect.h / 2) }; }
  const inside = (p, m = 1) => p && Math.abs(p.x) < m && Math.abs(p.y) < m;
  const clear = (x, y, z) => { const e = cam.position; for (let i = 1; i < 9; i++) { const k = i / 9; if (W.heightAt(e.x + (x - e.x) * k, e.z + (z - e.z) * k) > e.y + (y - e.y) * k + 0.6) return false; } return !hidden(x, y, z, e); };
  // is a house, the barn or something else big and solid in the way? (fences, bushes and trees are not: you can see past those)
  const HITS = []; function hidden(x, y, z, e) {
    const l = Math.hypot(x - e.x, z - e.z), n = Math.min(80, Math.ceil(l / 2.5)), ux = (x - e.x) / (l || 1), uz = (z - e.z) / (l || 1), homes = houses.list.filter((o) => { if (o.hurt) return false; const px = (o.x0 + o.x1) / 2 - e.x, pz = (o.z0 + o.z1) / 2 - e.z, a = px * ux + pz * uz; return a > 0 && a < l && Math.abs(px * uz - pz * ux) < 14; });
    for (let i = 1; i < n; i++) { const k = i / n, px = e.x + (x - e.x) * k, pz = e.z + (z - e.z) * k, py = e.y + (y - e.y) * k; if (py > 30) return false; for (const o of homes) if (px > o.x0 && px < o.x1 && pz > o.z0 && pz < o.z1 && py < Math.max(o.H, houses.roof(o, px, pz) || 0)) return true; for (const h of W.collide(px, pz, 0.9, HITS, py)) if (h.c && !h.c.bay && h.c.top < 40 && (h.kind === 'wall' || h.kind === 'concrete' || h.kind === 'rock')) return true; }
    return false;
  }
  // how much of the funnel's height nothing is in front of, 0 to 1
  const showing = () => [3, 11, 22, 36].reduce((n, h) => n + (clear(S.x + S.dirX * h * 0.1, S.y + h, S.z + S.dirZ * h * 0.1) ? 0.25 : 0), 0);
  function judge() {
    cam.updateMatrixWorld(); const K = T.film, near = Math.hypot(S.x - d.x, S.z - d.z), foot = inFrame(S.x, S.y + 1.5, S.z), mid = inFrame(S.x + S.dirX * 3, S.y + 26, S.z + S.dirZ * 3), wide = Math.max(4, S.r * 0.255) * 2, right = near > 3 ? Math.atan(wide / Math.max(6, near)) / (s.fov * 0.01745 * rect.h / innerHeight * rect.w / rect.h) : 1, vis = showing(), seen = vis > 0 && !!((foot && Math.abs(foot.x) < 1 + right * 0.6 && foot.y < 6) || (mid && Math.abs(mid.x) < 1 + right * 0.6 && Math.abs(mid.y) < 6)), base = inside(foot, 0.97) && clear(S.x, S.y + 3, S.z), tall = foot ? clamp((Math.min(1, foot.y) + 1) / 2) : 0, fill = seen ? clamp(tall * 0.45 + clamp(right * 1.7) * 0.75) * (0.2 + 0.8 * vis) : 0;
    const tags = [], pts = { close: 0, fill: 0, base: 0, ef: 0, extra: 0 }; if (seen) { pts.close = K.close * clamp(1 - (near - 25) / 325) ** 1.7 * (0.3 + 0.7 * vis); pts.fill = K.fill * fill; if (base) { pts.base = K.base; tags.push('base'); } pts.ef = K.ef * clamp(S.ef, 0, 5) * (0.3 + 0.7 * vis); }
    const extra = (key, v) => { tags.push(key); pts.extra += v * K.bonus; }, f = power.state.flash; if (power.time - f.t < 0.95 && inside(inFrame(f.x, f.y, f.z), 1.35)) extra('flash', 900);
    if (seen && look.strike.bolt && look.strike.t < 0.8 && U_bolt()) extra('bolt', 600); if (seen && base && look.bits > 3 && near < 240) extra('debris', 450);
    if (cows.cows.some((o) => (o.carry || o.drop) && Math.hypot(o.x - d.x, o.z - d.z) < 150 && inside(inFrame(o.x, o.y + 1, o.z)))) extra('cow', 1000);
    if (houses.list.some((o) => o.hurt && o.model?.live?.length > 3 && Math.hypot((o.x0 + o.x1) / 2 - d.x, (o.z0 + o.z1) / 2 - d.z) < 190 && inside(inFrame((o.x0 + o.x1) / 2, 3, (o.z0 + o.z1) / 2), 1.2))) extra('house', 700);
    const raw = pts.close + pts.fill + pts.base + pts.ef + pts.extra, blurred = clamp(s.blur - 0.22) / 0.78 * K.blur; if (blurred > 0.12) tags.push('blur'); return { pts: Math.round(clamp(raw * (1 - blurred), 0, 10000) / 10) * 10, tags, near, seen, base, fill, vis, ef: Math.max(0, S.ef), blur: s.blur, parts: pts };
  }
  const U_bolt = () => { const q = look.U.uFlash.value, a = Math.atan2(q.x, q.y), e = Math.atan2(cam.matrixWorld.elements[8] * -1, cam.matrixWorld.elements[10] * -1); return Math.abs(wrap(a - e)) < s.fov * 0.01745 * 0.62 * rect.w / rect.h; };
  // the middle of what is on the screen, onto a small canvas, with the date burned in
  function grab(w = phone ? 480 : 640, dated = true) {
    const tall = rect.w < rect.h, W1 = tall ? Math.round(w * 0.75) : w, h = Math.round(tall ? W1 / 0.8 : w * 0.75), c = document.createElement('canvas'); c.width = W1; c.height = h; const g = c.getContext('2d'), k = canvas.width / innerWidth, a = [rect.x * k, rect.y * k, rect.w * k, rect.h * k]; g.drawImage(canvas, ...a, 0, 0, W1, h);
    if (s.blur > 0.3) { const b = (s.blur - 0.2) * W1 * 0.02; g.globalAlpha = 0.4; for (const q of [-1, 1, -0.5, 0.5]) g.drawImage(canvas, ...a, q * b, q * b * 0.45, W1, h); g.globalAlpha = 1; }
    const v = g.createRadialGradient(W1 / 2, h / 2, h * 0.35, W1 / 2, h / 2, h * 0.85); v.addColorStop(0, 'rgba(255,236,190,.06)'); v.addColorStop(1, 'rgba(20,10,0,.34)'); g.fillStyle = v; g.fillRect(0, 0, W1, h); if (dated) { g.font = `bold ${Math.round(h * 0.05)}px "Lucida Console", "Courier New", monospace`; g.textAlign = 'right'; g.fillStyle = 'rgba(60,10,0,.6)'; g.fillText(stampText(), W1 - h * 0.04 + 1.5, h * 0.95 + 1.5); g.fillStyle = '#ff9a3c'; g.fillText(stampText(), W1 - h * 0.04, h * 0.95); } return c;
  }
  const secs = () => 16 * 3600 + 32 * 60 + Math.floor(s.t), oclock = () => { const q = secs(); return `PM ${((q / 3600 | 0) + 11) % 12 + 1}:${two((q / 60 | 0) % 60)}`; }, stampText = () => `${DAY} ${oclock()}`;

  // ---------------------------------------------------------------- the two ways to use it
  const W1 = words.tags || {}, called = (t) => W1[t] || { base: 'ITS FOOT IS IN IT', flash: 'POWER FLASH', bolt: 'LIGHTNING', debris: 'DEBRIS', cow: 'A COW', house: 'A HOUSE LEAVING', blur: 'BLURRY' }[t];
  function tell(q, kind, img) {
    // (in a run: what this shot is better by than your best of this storm, so that ten of the same are worth one)
    const on = run().on, more = Math.max(0, q.pts - s.best); s.best = Math.max(s.best, q.pts); if (more > 0) on.did(`storm:${kind}`, { pts: more, name: kind === 'video' ? 'STORM VIDEO' : 'STORM PHOTO' }); else on.did(`storm:${kind}`); if (q.seen && q.near <= 50 && kind === 'photo') on.did('photo:close'); if (kind === 'video' && q.ef >= 3 && q.inFrame >= 2) on.did('film:strong'); if (q.tags.includes('cow')) on.did('shot:cow');
    const note = any(words.notes?.[!q.seen ? 'none' : q.pts > 6500 ? 'great' : q.pts > 3000 ? 'good' : 'poor']); card.innerHTML = `<div class="ph"><img alt="" src="${img}"></div><b>${num(q.pts)}</b><i>${q.seen ? `EF${q.ef}, ${Math.round(q.near)} M` : 'NO TORNADO IN IT'}</i><span>${q.tags.map(called).join(' + ')}</span>${note ? `<em>${note}</em>` : ''}`; card.className = ''; void card.offsetWidth; card.className = 'on'; clearTimeout(card._t); card._t = setTimeout(() => { card.className = ''; }, 3800); if (q.pts > 6500) sound.cheer?.(0.5);
  }
  function photo() { const q = judge(), c = grab(), img = c.toDataURL('image/jpeg', phone ? 0.72 : 0.78); s.cool = 1.1; flashEl.className = ''; void flashEl.offsetWidth; flashEl.className = 'on'; noise.shutter(); s.last = q; tell(q, 'photo', img); if (q.seen) keep({ kind: 'photo', img, ...note(q) }); api.taken++; }
  const note = (q) => ({ pts: q.pts, ef: q.ef, near: Math.round(q.near), tags: q.tags, at: Date.now() });
  function startTape() { s.rec = { t: 0, inFrame: 0, best: null, img: null, tags: new Set(), next: 0, still: 0, frames: [] }; noise.rec(true); el.classList.add('rolling'); }
  function stopTape() {
    const r = s.rec; if (!r) return; s.rec = null; el.classList.remove('rolling'); noise.rec(false); s.cool = 0.6; if (!r.best || !r.img) return; const q = { ...r.best, tags: [...r.tags], inFrame: r.inFrame }; if (r.inFrame > r.t * 0.6) q.tags = q.tags.filter((t) => t !== 'blur'); const more = [...r.tags].filter((t) => !r.best.tags.includes(t) && t !== 'blur' && t !== 'base').length * 500 * T.film.bonus; q.pts = Math.round(clamp(r.best.pts * 0.8 + clamp(r.inFrame / MAX) * 2000 + more, 0, 10000) / 10) * 10; s.last = q; const img = r.img.toDataURL('image/jpeg', phone ? 0.72 : 0.78); tell(q, 'video', img); if (q.seen) keep({ kind: 'video', secs: +r.t.toFixed(1), img, reel: r.frames.map((c) => c.toDataURL('image/jpeg', 0.55)), ...note(q) }); api.taken++;
  }
  // called right after the picture has been drawn, while it is still there to be copied
  function shot() { if (s.want === 'photo') { s.want = null; photo(); return; } const r = s.rec; if (!r) return; if (r.still <= 0 && r.frames.length < 14) { r.still = 0.72; r.frames.push(grab(phone ? 200 : 256, false)); } if (r.next <= 0) { r.next = 0.2; const q = judge(); for (const t of q.tags) r.tags.add(t); r.seen = q.seen; if (q.seen && (!r.best || q.pts > r.best.pts * 1.04) || !r.best) { r.best = q; r.img = grab(); } } }

  // ---------------------------------------------------------------- every frame, before the camera is set
  function update(dt, real) {
    s.cool -= dt; const ok = can(); if (bFilm.hidden === ok) { bFilm.hidden = !ok; } if (s.on && !ok) { if (S.stage === 'clear' || S.stage === 'calm' || !mode().live) toggle(false); } if (S.stage === 'build') s.best = 0; if (!s.on) return; s.t += real; const K = T.film;
    aim(eye); const k = 1 - Math.exp(-dt * 3.4), y0 = s.yaw, p0 = s.pitch; s.yaw += wrap(goal.yaw - s.yaw) * k; s.pitch += (goal.pitch - s.pitch) * k; const to = 60 / ZOOMS[s.zoom]; s.fov += (to - s.fov) * Math.min(1, dt * 7);
    // hands: they drift, they shake with the ride, and with the wind
    const bounce = clamp((Math.abs(d.pv || 0) + Math.abs(d.rv || 0) + Math.abs(d.hv || 0) * 0.6) * 0.35 + (d.air ? 0.35 : 0)), fast = clamp((d.speed - 5) / 15), gale = clamp((S.r * 1.8 - S.near) / (S.r * 1.8)); s.shake += (Math.min(1.3, 0.12 + bounce * 0.7 + fast * 0.45 + gale * 0.6) - s.shake) * Math.min(1, dt * 5); const a = s.shake * 0.017, t = s.t, jx = (Math.sin(t * 2.1) * 0.6 + Math.sin(t * 5.3 + 1) * 0.35 + Math.sin(t * 17) * 0.4 * s.shake) * a, jy = (Math.sin(t * 1.7 + 2) * 0.6 + Math.sin(t * 6.1) * 0.3 + Math.sin(t * 19 + 1) * 0.4 * s.shake) * a;
    const turn = (Math.abs(wrap(s.yaw - y0)) + Math.abs(s.pitch - p0)) / Math.max(dt, 1e-3); s.blur += (clamp(fast * 0.55 + bounce * 0.55 + clamp(turn - 0.35) * 0.5 + s.zoom * 0.08 * s.shake) - s.blur) * Math.min(1, dt * 6); view.c.film = { eye, yaw: s.yaw + jx, pitch: s.pitch + jy, roll: jx * 1.6, fov: s.fov };
    if (s.held >= 0) { s.held += real; if (s.held > HOLD && !s.rec && s.cool <= 0) startTape(); } if (s.rec) { s.rec.t += dt; s.rec.next -= dt; s.rec.still -= dt; s.tape += dt; if (s.rec.seen) s.rec.inFrame += dt; if (s.rec.t >= MAX) { stopTape(); s.held = -1; $('bShot').classList.remove('on'); } }
    const sec = Math.floor(s.t * 2); if (sec !== s.shown || s.rec) { s.shown = sec; const q = s.rec ? `REC ${two(Math.floor(s.rec.t))}/${MAX}` : 'STBY'; if (rec.lastChild.textContent !== q) rec.lastChild.textContent = q; clockEl.textContent = `${oclock()}\n${DAY}`; tc.textContent = `SP ${two((s.tape / 60) | 0)}:${two(Math.floor(s.tape) % 60)}`; zoomEl.textContent = `${ZOOMS[s.zoom] === 1 ? 'W' : 'T'} ${'▮'.repeat(s.zoom + 1)}${'▯'.repeat(2 - s.zoom)}`; }
  }

  // ---------------------------------------------------------------- the scrapbook
  let list = []; try { list = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch { list = []; } if (!Array.isArray(list)) list = [];
  // (a browser only has so much room: the videos' moving pictures go first, then the worst photo)
  function save() { for (let k = 0; k < 30; k++) { try { localStorage.setItem(KEY, JSON.stringify(list)); return; } catch { const r = list.findLast((q) => q.reel?.length); if (r) r.reel = []; else if (list.length > 1) list.pop(); else return; } } }
  function keep(q) { list.push(q); list.sort((a, b) => b.pts - a.pts); const gone = list.splice(KEEP); q.kept = !gone.includes(q); if (q.kept) { save(); s.fresh = q; if (list.length === 1) ui.shout(...(words.first || ['STORM SCRAPBOOK', 'THE FIRST PAGE IS TAKEN'])); } }
  let big = null, reel = 0;
  function open() { if (book.classList.contains('on')) return shut(); toggle(false); draw(); book.classList.add('on'); document.body.classList.add('scrapping'); }
  function shut() { if (big) { big = null; clearInterval(reel); draw(); return; } clearInterval(reel); book.classList.remove('on'); document.body.classList.remove('scrapping'); book.innerHTML = ''; }
  const line = (q) => `EF${q.ef} &nbsp; ${q.near} M`; function draw() {
    if (!book._ready) { book._ready = true; book.addEventListener('click', (e) => { const b = e.target.closest('[data-i], [data-act]'); if (!b) { if (e.target === book) shut(); return; } if (b.dataset.act === 'shut') return shut(); if (b.dataset.act === 'save') return void keepsake(big); if (b.dataset.i) { big = list[+b.dataset.i]; draw(); } }); }
    if (big) { const q = big; book.innerHTML = `<div class="one"><div class="pola"><div class="im"><img alt="" src="${q.img}"></div><b>${num(q.pts)}</b><i>${line(q)}${q.kind === 'video' ? ` &nbsp; ${q.secs} S OF VIDEO` : ''}</i><span>${q.tags.map(called).join(', ')}</span></div><div class="btns"><button data-act="save">SAVE</button><button data-act="shut" class="dull">BACK</button></div></div>`; if (q.reel?.length > 1) { let i = 0; const im = book.querySelector('img'); clearInterval(reel); reel = setInterval(() => { im.src = q.reel[i = (i + 1) % q.reel.length]; }, 260); } return; }
    const tilt = (i) => ((i * 37) % 11 - 5) * 0.62; book.innerHTML = `<div class="page"><h2>STORM SCRAPBOOK</h2><div class="grid">${list.length ? list.map((q, i) => `<button class="pola" data-i="${i}" style="transform:rotate(${tilt(i)}deg)"><u style="transform:rotate(${tilt(i + 3) * 2}deg)"></u><div class="im"><img alt="" src="${q.img}">${q.kind === 'video' ? '<s>VIDEO</s>' : ''}</div><b>${num(q.pts)}</b><i>${line(q)}</i></button>`).join('') : `<p>${words.empty || 'NOTHING YET. IT HAS TO BE A TORNADO. WE CHECK.'}</p>`}</div><button data-act="shut" class="x" aria-label="Close">CLOSE</button></div>`;
  }
  // the photo as it is on the page, white border and all, to keep
  async function keepsake(q) { const im = new Image(); im.src = q.img; await im.decode(); const p = Math.round(im.width * 0.05), c = document.createElement('canvas'); c.width = im.width + p * 2; c.height = im.height + p * 5.4; const g = c.getContext('2d'); g.fillStyle = '#f6f1e4'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, p, p); g.fillStyle = '#20262e'; g.textAlign = 'left'; g.font = `bold ${Math.round(p * 1.9)}px ${MARK}`; g.fillText(`${num(q.pts)} POINTS`, p * 1.3, im.height + p * 3); g.font = `${Math.round(p * 1.15)}px ${MARK}`; g.fillText(`EF${q.ef}, ${q.near} M AWAY. ${DAY}`, p * 1.3, im.height + p * 4.5); const a = document.createElement('a'); a.href = c.toDataURL('image/jpeg', 0.92); a.download = `please-drink-again-ef${q.ef}-tornado-${q.pts}.jpg`; document.body.append(a); a.click(); a.remove(); api.saved = a.download; }
  addEventListener('keydown', (e) => { if (book.classList.contains('on')) { if (e.code === 'Escape' || e.code === 'KeyC' || e.code === 'Backspace') { e.stopImmediatePropagation(); shut(); } } }, true);

  const api = { s, toggle, zoom, down, up, update, shot, judge, inFrame, open, shut, frame, get list() { return list; }, get can() { return can(); }, get on() { return s.on; }, get reading() { return book.classList.contains('on'); }, take() { s.want = 'photo'; }, taken: 0, saved: null, forget() { list = []; try { localStorage.removeItem(KEY); } catch { /* private mode */ } } };
  return api;
}
