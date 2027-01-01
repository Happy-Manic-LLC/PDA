// Go-kart test: the minimap. The same paper as the big MAP (worldmap.js draws it, without its names), cut round and put behind glass in a
// metal rim, like a compass off a dashboard. The paper is drawn once, after loading; what has been flattened since is a small see-through
// sheet on top, drawn again only when a tornado has been, the corn has been driven through, or REBUILD has put it all back.
// Each frame (every other one, really) only turns that picture round and puts the markers on it.
// A tap turns it between "the way you are going is up" and "north is up"; holding it unfolds the big MAP. Both, and on or off, are prefs.js.
import * as W from './world.js';
import * as N from './north.js';
import { draw, SHEET } from './worldmap.js';
import { HANDS } from './countyview.js';
import { tower, bridges, corn, pasture, coop, herd } from './sites.js';
import { pressed, BOX } from './corn.js';
import { prefs, set } from './prefs.js';
import { HILL, HOME as REST, MILL, PIT } from './gigplan.js';

const INK = '#2a1a10', PALE = '#fff4d8', G = W.GROUNDS, F = W.RACE.F, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// the places with a name on it, and how far each of them goes. (plate = what the strip under the rim says when that is more than the short name)
const AREAS = [
  { n: 'HOME', x0: -160, x1: 160, z0: -26, z1: 157 }, { n: 'WOODS', x0: -57, x1: 56, z0: -134, z1: -28 }, { n: 'QUARRY', x0: -88, x1: 62, z0: -238, z1: -137 }, { n: 'STADIUM', x0: 80, x1: 460, z0: -466, z1: -302 },
  { n: 'PROVING GROUNDS', two: ['PROVING', 'GROUNDS'], x0: 230, x1: 530, z0: -120, z1: 120 }, { n: 'THE BOTTLENECK', two: ['THE', 'BOTTLENECK'], x0: F.x0, x1: F.x1, z0: F.z0, z1: F.z1 }, { n: 'SOGGY BUN', x0: -192, x1: -161, z0: 39, z1: 83 }, { n: 'WE LAUNCH BOATS', two: ['WE LAUNCH', 'BOATS'], x0: 207, x1: 255, z0: 146, z1: 202 }, { n: 'CORN', x0: corn[0].x0, x1: corn[0].x1, z0: corn[0].z0, z1: corn[0].z1 }, { n: 'FARM', x0: pasture.x0 - 2, x1: pasture.x1 + 14, z0: pasture.z0, z1: pasture.z1 },
  { n: 'REST ASSURED', two: ['REST', 'ASSURED'], ...REST.lot }, { n: 'THE CEMETERY', two: ['THE', 'CEMETERY'], x0: HILL.x - HILL.hx, x1: HILL.x + HILL.hx, z0: HILL.z - HILL.hz, z1: HILL.z + HILL.hz }, { n: 'LUMBER YARD', two: ['LUMBER', 'YARD'], x0: MILL.x0, x1: MILL.x1, z0: MILL.z0, z1: MILL.z1 }, { n: 'HOPPER', x0: PIT.x0, x1: PIT.x1, z0: PIT.z0, z1: PIT.z1 },
];
const FURTHER = [{ n: 'BIG HILL', x0: -100, x1: -30, z0: -284, z1: -238 }, { n: 'THE VALLEY', x0: -100, x1: 60, z0: -480, z1: -284 }], within = (a, x, z) => x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1;
const mid = (n) => { const a = AREAS.find((q) => q.n === n); return [(a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2]; };

export function buildMinimap({ d, phone, storm, probe, rival, run, props, loose, traffic, farm, water, open, can, gig = () => null, plow = () => [], gear = null }) {
  const el = document.createElement('button'), cv = document.createElement('canvas'), plate = document.createElement('span'); el.id = 'mini'; el.type = 'button'; el.setAttribute('aria-label', 'Minimap. Tap: north up or not. Hold: the big map'); el.append(cv, plate); document.getElementById('btns').after(el);
  const K = phone ? 0.42 : 0.6, PX = SHEET.S * K, g = cv.getContext('2d'), v = { r: 70, a: 0, on: false }; let base = null, rim = null, size = 0, q = 1, odd = 0, t = 0, name = '', stamp = -1, said = '';
  // ---- the see-through sheet: where the tornado went and what it did to the corn (2 m to a dot)
  const hurt = document.createElement('canvas'), HK = 0.5, X0 = -440, Z0 = -512; hurt.width = 1064 * HK; hurt.height = 728 * HK; const hc = hurt.getContext('2d'), scars = [];
  function redraw() {
    hc.clearRect(0, 0, hurt.width, hurt.height); hc.lineCap = hc.lineJoin = 'round';
    scars.forEach((s, n) => { const old = n < scars.length - 1 || running(); hc.beginPath(); s.p.forEach(([x, z], i) => { const p = s.p[i - 1]; hc[i && Math.hypot(x - p[0], z - p[1]) < 45 ? 'lineTo' : 'moveTo']((x - X0) * HK, (z - Z0) * HK); }); hc.strokeStyle = old ? 'rgba(150,112,66,.42)' : 'rgba(98,62,24,.6)'; hc.lineWidth = Math.max(5, s.w * 0.6) * HK; hc.stroke(); hc.strokeStyle = old ? 'rgba(140,100,56,.55)' : 'rgba(74,42,14,.85)'; hc.lineWidth = Math.max(5, s.w * 0.6) * HK * 0.42; hc.stroke(); });
    if (pressed.any) { const im = hc.createImageData(pressed.NX, pressed.NZ), n = pressed.NX * pressed.NZ, c = document.createElement('canvas'); for (let i = 0; i < n; i++) if (pressed.data[i * 4] > 110) im.data.set([233, 214, 140, 255], i * 4); c.width = pressed.NX; c.height = pressed.NZ; c.getContext('2d').putImageData(im, 0, 0); hc.drawImage(c, (BOX.x0 - X0) * HK, (BOX.z0 - Z0) * HK, (BOX.x1 - BOX.x0) * HK, (BOX.z1 - BOX.z0) * HK); }
    stamp = pressed.stamp;
  }
  // ---- the rim: brushed metal, four screws, and a mark every thirty degrees. Drawn once for the size it is shown at
  function fit() {
    const css = el.clientWidth; if (!css) return; const k = Math.max(1.5, Math.min(2, devicePixelRatio || 1)); if (css === size && k === q) return; size = css; q = k; cv.width = cv.height = Math.round(css * q);
    rim = document.createElement('canvas'); rim.width = rim.height = cv.width; const c = rim.getContext('2d'), R = cv.width / 2, w = R * 0.115; c.translate(R, R);
    const m = c.createConicGradient(0.6, 0, 0); for (const [a, h] of [[0, '#f1f2ee'], [0.13, '#8d9193'], [0.27, '#d9dbd8'], [0.42, '#6f7476'], [0.56, '#eceded'], [0.7, '#83888a'], [0.86, '#c3c6c5'], [1, '#f1f2ee']]) m.addColorStop(a, h);
    c.lineWidth = w; c.strokeStyle = m; c.beginPath(); c.arc(0, 0, R - w / 2 - 1.5 * q, 0, TAU); c.stroke(); c.lineWidth = 2.2 * q; c.strokeStyle = '#17130c'; c.beginPath(); c.arc(0, 0, R - 1.4 * q, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, R - w - 1.6 * q, 0, TAU); c.stroke();
    for (const a of [0.785, 2.356, 3.927, 5.498]) { const x = Math.cos(a) * (R - w / 2 - 1.5 * q), y = Math.sin(a) * (R - w / 2 - 1.5 * q); c.fillStyle = '#b9bcba'; c.lineWidth = 0.9 * q; c.beginPath(); c.arc(x, y, w * 0.3, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x - w * 0.2, y - w * 0.13); c.lineTo(x + w * 0.2, y + w * 0.13); c.stroke(); }
    const s = c.createRadialGradient(-R * 0.3, -R * 0.45, R * 0.05, 0, 0, R); s.addColorStop(0, 'rgba(255,255,255,.2)'); s.addColorStop(0.45, 'rgba(255,255,255,0)'); s.addColorStop(0.8, 'rgba(60,36,8,0)'); s.addColorStop(1, 'rgba(60,36,8,.34)'); c.fillStyle = s; c.beginPath(); c.arc(0, 0, R - w, 0, TAU); c.fill();
  }

  // ---- what the smash list is after. The things themselves where they can be counted; otherwise the middle of the place it is about
  const spot = { yard: [0, -4], street: [0, W.HOOD.Z0 - 9], alley: [0, W.HOOD.ALLEY.z], woods: mid('WOODS'), quarry: mid('QUARRY'), raceway: mid('THE BOTTLENECK'), stadium: [W.ARENA.starts.arena.x, W.ARENA.starts.arena.z], grounds: [G.GATE.x, G.GATE.z] };
  const at = { lap: spot.stadium, tower: [tower.x, tower.z], circle: mid('CORN'), dam: [N.pond.x, N.pond.z], 'gate:grounds': spot.grounds, 'pg:station': [(G.SHOP.x0 + G.SHOP.x1) / 2, (G.SHOP.z0 + G.SHOP.z1) / 2], laundry: [-6, W.L.line.z], 'over:shed': [W.L.shed.x, W.L.shed.z], 'hit:pool': [W.L.pool.x, W.L.pool.z], 'in:pond': [N.pond.x, N.pond.z] };
  const never = /^(cap|blow|soda|combo|hubcap|speed|photo|film|shot|storm|chase|cow|clean)/;
  function aims(o) {
    const l = [], put = (x, z) => l.push([x, z]), kind = o.on.split(':'); if (o.done || o.locked) return l;
    if (o.on === 'bull') { const b = farm()?.bull; put(b?.x ?? herd.x, b?.z ?? herd.z); return l; }
    if (kind[0] === 'bus' || kind[0] === 'rv') { for (const c of traffic()) if (c.spot?.[kind[0]]) put(c.x, c.z); return l; }
    if (kind[0] === 'smash') { if (kind[1] === 'post' || kind[1] === 'rail') { for (const s of loose()) if (!s.st && (kind[1] === 'post') === (s.kind === 'post')) put(s.x, s.z); } else for (const p of props()) if (p.kind === kind[1] && !p.awake && 1 - 2 * (p.q.x * p.q.x + p.q.z * p.q.z) > 0.7) put(p.p.x, p.p.z); if (l.length) return l; }
    if (at[o.on]) put(...at[o.on]); else if (!never.test(o.on) && spot[o.area]) put(...spot[o.area]); return l;
  }
  let targets = [], look = 0;
  function seek() { targets = []; if (!run.inRun) return; for (const o of run.s.dares) { const l = aims(o).map(([x, z]) => ({ x, z, m: Math.hypot(x - d.x, z - d.z) })).sort((a, b) => a.m - b.m).slice(0, o.on.startsWith('smash') ? 5 : 2); l.forEach((p, i) => { p.first = !i; targets.push(p); }); } }

  // ---- the small pictures, each about 14 across, drawn the right way up wherever the map is turned to
  const ico = {
    gas(c) { c.fillStyle = '#c9372c'; c.beginPath(); c.roundRect(-5, -6, 7, 12, 1.4); c.fill(); c.stroke(); c.fillStyle = PALE; c.fillRect(-3.6, -4.4, 4.2, 3); c.beginPath(); c.moveTo(2, 0); c.quadraticCurveTo(5.8, 0, 5.4, 4); c.quadraticCurveTo(7.4, 3, 5.6, -4); c.stroke(); },
    tower(c, down) { if (down) c.rotate(1.3); c.beginPath(); c.moveTo(-3.6, 0); c.lineTo(-5, 7); c.moveTo(3.6, 0); c.lineTo(5, 7); c.moveTo(-4.4, 4); c.lineTo(4.4, 4); c.stroke(); c.fillStyle = '#cfdcdc'; c.beginPath(); c.roundRect(-5.4, -6, 10.8, 6.6, 2); c.fill(); c.stroke(); c.fillStyle = '#c0412f'; c.beginPath(); c.moveTo(-5.6, -5.4); c.lineTo(0, -8.8); c.lineTo(5.6, -5.4); c.closePath(); c.fill(); c.stroke(); },
    bridge(c) { c.fillStyle = '#a5794c'; c.beginPath(); c.moveTo(-7, 3); c.quadraticCurveTo(0, -5, 7, 3); c.lineTo(7, 0); c.quadraticCurveTo(0, -8.500, -7, 0); c.closePath(); c.fill(); c.stroke(); for (const x of [-4, 0, 4]) { c.beginPath(); c.moveTo(x, x ? -2.6 : -4); c.lineTo(x, x ? -5.6 : -7); c.stroke(); } },
    coop(c) { c.fillStyle = PALE; c.beginPath(); c.ellipse(-0.6, 1.6, 5, 3.9, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(4, -3, 2.5, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#d3201a'; c.beginPath(); c.arc(4, -5.6, 1.3, 0, TAU); c.fill(); c.fillStyle = '#f0a51c'; c.beginPath(); c.moveTo(6.2, -3.6); c.lineTo(8.4, -2.6); c.lineTo(6.2, -2); c.fill(); },
    bull(c) { c.fillStyle = '#4a2c1a'; c.beginPath(); c.moveTo(-4, -3); c.lineTo(4, -3); c.lineTo(2.6, 5); c.quadraticCurveTo(0, 6.8, -2.6, 5); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 2; c.strokeStyle = PALE; c.beginPath(); c.moveTo(-3.6, -3); c.quadraticCurveTo(-7.4, -3, -7, -7); c.moveTo(3.6, -3); c.quadraticCurveTo(7.4, -3, 7, -7); c.stroke(); c.fillStyle = '#e9b59a'; c.beginPath(); c.ellipse(0, 4, 2.3, 1.5, 0, 0, TAU); c.fill(); },
    twist(c, T) { c.lineWidth = 2; c.lineCap = 'round'; for (const [w, h] of [['#fff4d8', 4.4], ['#343b45', 2.1]]) { c.strokeStyle = w; c.lineWidth = h; for (let i = 0; i < 5; i++) { const r = 1.8 + i * 1.75, a = T * 7 + i; c.beginPath(); c.ellipse(Math.sin(T * 5 + i * 0.9) * 1.5, 7 - i * 3.7, r, r * 0.36, 0, a, a + 4.9); c.stroke(); } } },
    // where one came down, and what it got to be
    down(c, n, old) { c.globalAlpha = old ? 0.62 : 1; c.lineCap = 'round'; for (const [w, h] of [[PALE, 4], ['#5e3510', 2]]) { c.strokeStyle = w; c.lineWidth = h; for (let i = 0; i < 4; i++) { const r = 1.2 + i * 1.7; c.beginPath(); c.moveTo(-r + (i % 2) * 0.8, 4 - i * 3.2); c.lineTo(r + (i % 2) * 0.8, 4 - i * 3.2); c.stroke(); } } c.globalAlpha = 1; },
    // the trailer from above: a drum, a wheel each side, and the drawbar
    probe(c) { c.fillStyle = '#17130c'; c.fillRect(-6.6, -2, 2.4, 4.6); c.fillRect(4.2, -2, 2.4, 4.6); c.beginPath(); c.moveTo(-3, -3); c.lineTo(0, -8.4); c.lineTo(3, -3); c.stroke(); c.fillStyle = '#ffc81e'; c.beginPath(); c.arc(0, 0.4, 4.7, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#ff7a1c'; c.beginPath(); c.arc(0, 0.4, 2.1, 0, TAU); c.fill(); c.stroke(); },
    sensor(c) { c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(0, 0, 2.5, 0, TAU); c.fill(); c.stroke(); },
    gig(c, T) { const h = Math.abs(Math.sin(T * 3.2)) * -1.6; c.lineWidth = 3.4; c.strokeStyle = PALE; c.beginPath(); c.moveTo(-4.6, -4 + h); c.lineTo(4.6, -4 + h); c.lineTo(5.4, 7 + h); c.lineTo(-5.4, 7 + h); c.closePath(); c.stroke(); c.strokeStyle = INK; c.lineWidth = 1.3; c.fillStyle = '#d3a35e'; c.fill(); c.stroke(); c.strokeStyle = '#e0aa1e'; c.lineWidth = 1.8; for (const [x, y] of [[-2.4, -8], [0.3, -9], [2.8, -7.6]]) { c.beginPath(); c.moveTo(x, -4 + h); c.lineTo(x * 1.25, y + h); c.stroke(); } c.fillStyle = '#c4261d'; c.beginPath(); c.arc(0, 1.8 + h, 2.7, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; },
    aim(c, T, first) { const r = first ? 6.4 + Math.sin(T * 5) * 0.8 : 4; c.strokeStyle = PALE; c.lineWidth = first ? 4.6 : 3.4; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.strokeStyle = '#d3201a'; c.lineWidth = first ? 2.5 : 1.8; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.fillStyle = '#d3201a'; c.beginPath(); c.arc(0, 0, first ? 2 : 1.2, 0, TAU); c.fill(); },
    home(c) { c.fillStyle = '#ffd23a'; c.lineWidth = 3.6; c.strokeStyle = PALE; c.beginPath(); c.moveTo(-7.5, -1); c.lineTo(0, -8); c.lineTo(7.5, -1); c.lineTo(5.4, -1); c.lineTo(5.4, 6); c.lineTo(-5.4, 6); c.lineTo(-5.4, -1); c.closePath(); c.stroke(); c.lineWidth = 1.3; c.strokeStyle = INK; c.fill(); c.stroke(); c.fillStyle = '#c4261d'; c.fillRect(-2.6, 0.4, 5.2, 5.6); c.strokeRect(-2.6, 0.4, 5.2, 5.6); },
    krusher(c) { c.fillStyle = '#ff2fa6'; c.beginPath(); c.arc(0, -1, 5.6, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#17101a'; for (const x of [-2.2, 2.2]) { c.beginPath(); c.arc(x, -1.6, 1.5, 0, TAU); c.fill(); } c.beginPath(); c.moveTo(-2.8, 2); c.lineTo(-1.4, 1); c.lineTo(0, 2.2); c.lineTo(1.4, 1); c.lineTo(2.8, 2); c.stroke(); },
  };
  const TINT = { gig: '#ffd23a', twist: '#343b45', probe: '#ff7a1c', aim: '#d3201a', krusher: '#ff2fa6', home: '#ffd23a' };
  const still = [['gas', (G.SHOP.x0 + G.SHOP.x1) / 2, G.SHOP.z1 + 6], ['tower', tower.x, tower.z], ['tower', G.AT.x + G.TOWER.x, G.TOWER.z], ...bridges.map((b) => ['bridge', b.x, b.z]), ['coop', coop.x, coop.z]];

  function paint(T) {
    const n = cv.width, R = n / 2, r = R * 0.885 - 1.5 * q, k = r / v.r, cs = Math.cos(v.a), sn = Math.sin(v.a), u = q * clamp(size / 150, 0.82, 1.1), to = (x, z) => { const a = (x - d.x) * k, b = (z - d.z) * k; return [a * cs - b * sn, a * sn + b * cs]; };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.save(); g.translate(R, R); g.beginPath(); g.arc(0, 0, r + q, 0, TAU); g.clip(); g.fillStyle = '#efe0bb'; g.fillRect(-R, -R, n, n);
    g.save(); g.rotate(v.a); g.scale(k / PX, k / PX); g.translate(-SHEET.X(d.x) * K, -SHEET.Y(d.z) * K); g.imageSmoothingQuality = 'medium'; g.drawImage(base, 0, 0); g.restore();
    g.save(); g.rotate(v.a); g.scale(k / HK, k / HK); g.translate(-(d.x - X0) * HK, -(d.z - Z0) * HK); g.drawImage(hurt, 0, 0);
    g.restore(); g.save(); g.rotate(v.a); g.scale(k, k); g.translate(-d.x, -d.z); g.setLineDash([5 / k * q, 4 / k * q]); g.lineWidth = 1.5 * q / k; g.strokeStyle = 'rgba(96,30,18,.6)'; for (const a of AREAS) g.strokeRect(a.x0, a.z0, a.x1 - a.x0, a.z1 - a.z0); g.restore();
    const pic = (id, x, y, ...o) => { g.save(); g.translate(x, y); g.scale(u, u); g.lineWidth = 1.3; g.strokeStyle = INK; g.lineJoin = 'round'; ico[id](g, ...o); g.restore(); }, near = (x, y, m = 1) => x * x + y * y < (r * m) ** 2;
    for (const [id, x, z] of still) { const [a, b] = to(x, z); if (near(a, b, 1.06)) pic(id, a, b, id === 'tower' && x === tower.x && !!water()?.st.fallen); }
    // the paths: each with its rating on it, and a small one of it where it touched down
    for (const s of trails()) { if (s.live) { g.beginPath(); s.p.forEach(([x, z], i) => { const [a, b] = to(x, z), o = s.p[i - 1]; g[i && Math.hypot(x - o[0], z - o[1]) < 45 ? 'lineTo' : 'moveTo'](a, b); }); { const [a, b] = to(storm.S.x, storm.S.z); g.lineTo(a, b); } g.lineCap = g.lineJoin = 'round'; for (const [c, w] of [['rgba(98,62,24,.6)', 1], ['rgba(74,42,14,.85)', 0.42]]) { g.strokeStyle = c; g.lineWidth = Math.max(5, s.w * 0.6) * k * w; g.stroke(); } }
      const [a, b] = to(...s.p[0]); if (near(a, b, 1.04)) pic('down', a, b, s.ef, s.old); const [x, y] = to(...s.p[(s.p.length * 0.5) | 0]); if (s.ef >= 0 && s.p.length > 5 && near(x, y, 0.92)) { g.font = `${10 * u}px Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 3 * u; g.strokeStyle = 'rgba(255,244,216,.92)'; g.fillStyle = s.old ? '#a5794c' : '#5e3510'; g.strokeText(`EF${s.ef}`, x, y); g.fillText(`EF${s.ef}`, x, y); } }
    { const b = farm()?.bull; if (b && !b.carry) { const [x, y] = to(b.x, b.z); if (near(x, y, 1.04)) pic('bull', x, y); } }
    // the names: each where its place is, but pulled in so that it can be read while any of the place is showing. Not the one you are in: that is on the strip below
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const f = 10.5 * u * (phone ? 1.02 : 1.12);
    const boxes = []; for (const a of AREAS) { if (a.n === name) continue; const x = clamp(d.x, a.x0, a.x1), z = clamp(d.z, a.z0, a.z1), m = Math.hypot(x - d.x, z - d.z); if (m > v.r * 0.95) continue; let [px, py] = to(clamp(d.x, a.x0 + Math.min(34, (a.x1 - a.x0) / 2), a.x1 - Math.min(34, (a.x1 - a.x0) / 2)), clamp(d.z, a.z0 + Math.min(22, (a.z1 - a.z0) / 2), a.z1 - Math.min(22, (a.z1 - a.z0) / 2))); const l = Math.hypot(px, py), top = r * 0.74; if (l > top) { px *= top / l; py *= top / l; } if (l < r * 0.24) continue; const two = a.two || [a.n]; g.font = `bold ${f}px ${HANDS}`; const w = Math.max(...two.map((s) => g.measureText(s).width)) / 2, lim = Math.sqrt(Math.max(0, (r * 0.95) ** 2 - py * py)); px = clamp(px, -Math.max(0, lim - w), Math.max(0, lim - w)); const h = f * 0.55 * two.length, hits = () => boxes.some((o) => Math.abs(px - o[0]) < w + o[2] && Math.abs(py - o[1]) < h + o[3]), y0 = py; for (const s of [0, 1, -1, 2, -2]) { py = y0 + s * f; if (!hits()) break; } if (hits() || Math.abs(py) > r * 0.86) continue; boxes.push([px, py, w, h]); g.lineWidth = 3.4 * u; g.strokeStyle = 'rgba(255,244,216,.92)'; g.fillStyle = '#7d1610'; two.forEach((s, i) => { const y = py + (i - (two.length - 1) / 2) * f * 1.05; g.strokeText(s, px, y); g.fillText(s, px, y); }); }
    // ---- what moves
    // what there is still to plow
    { const l = plow(); if (l.length) { g.lineCap = 'butt'; for (const [c, w] of [[INK, 7.5], [Math.sin(T * 4) > 0 ? '#ffc22a' : '#ff9d12', 4.8]]) { g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); for (const [x0, z0, x1, z1] of l) { const [a, b] = to(x0, z0), [e, f] = to(x1, z1); if (Math.min(Math.hypot(a, b), Math.hypot(e, f)) > r * 0.97) continue; g.moveTo(a, b); g.lineTo(e, f); } g.stroke(); } } }
    const S = storm.S, live = []; { const o = gig(); if (o) live.push(['gig', o.x, o.z, T]); } { const o = gear?.(); if (o && (T * 1.7) % 1 < 0.62) live.push(['home', o.x, o.z]); }          // (something of yours is waiting in the garage)
    el.classList.toggle('home', !!gear?.());
    if (S.stage === 'build' || S.stage === 'down') { const p = path(T); g.fillStyle = '#17130c'; for (let i = 1; i < p.length; i++) { const [x, y] = to(p[i][0], p[i][1]); if (near(x, y)) { g.fillStyle = PALE; g.beginPath(); g.arc(x, y, 2.7 * u, 0, TAU); g.fill(); g.fillStyle = '#b81c1c'; g.beginPath(); g.arc(x, y, 1.7 * u, 0, TAU); g.fill(); } } }
    for (const p of targets) if (!p.first) { const [x, y] = to(p.x, p.z); if (near(x, y)) pic('aim', x, y, T, false); } else live.push(['aim', p.x, p.z, T, true]);
    for (const q of probe.lying()) if ((T * 1.6 + q.i / 7) % 1 < 0.6) { const [x, y] = to(q.x, q.z); if (near(x, y, 0.95)) pic('sensor', x, y, q); } if (['wait', 'ride', 'down'].includes(probe.s.st)) live.push(['probe', probe.s.x, probe.s.z]); if (rival()) live.push(['krusher', rival().x, rival().z]); if (S.stage === 'build' || S.stage === 'down' || S.stage === 'rope') live.push(['twist', S.x, S.z, T]); if (S.next) live.push(['twist', S.next.x, S.next.z, T]);
    const rimmed = []; for (const [id, x, z, ...o] of live) { const [a, e] = to(x, z), l = Math.hypot(a, e); if (l < r * 0.93) pic(id, a, e, ...o); else rimmed.push([id, Math.atan2(e, a), o]); }
    // you
    g.save(); g.rotate(v.a - d.yaw + Math.PI); g.scale(u, u); g.beginPath(); g.moveTo(0, -9.5); g.lineTo(7, 7.4); g.lineTo(0, 4); g.lineTo(-7, 7.4); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = PALE; g.stroke(); g.fillStyle = '#e3301f'; g.fill(); g.lineWidth = 1.3; g.strokeStyle = INK; g.stroke(); g.restore(); g.restore();
    g.drawImage(rim, 0, 0); g.save(); g.translate(R, R);
    // the way to whatever is off the edge: its colour, an arrowhead on the rim, and a small one of it just inside
    for (const [id, a, o] of rimmed) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(R - 1.5 * q, 0); g.lineTo(r - 1 * q, -6.4 * u); g.lineTo(r - 1 * q, 6.4 * u); g.closePath(); g.fillStyle = TINT[id]; g.lineWidth = 3 * u; g.strokeStyle = PALE; g.lineJoin = 'round'; g.stroke(); g.fill(); g.restore(); pic(id, Math.cos(a) * (r - 11 * u), Math.sin(a) * (r - 11 * u), ...o); }
    // north: an N when it is up there for good, a red pip going round when it is not
    if (prefs.north) { g.beginPath(); g.arc(0, -R * 0.925, 8 * u, 0, TAU); g.fillStyle = PALE; g.fill(); g.lineWidth = 1.5 * q; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#b81c1c'; g.font = `${11.5 * u}px Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 0, -R * 0.922); }
    else { g.rotate(v.a); g.beginPath(); g.moveTo(0, -R + 2.4 * q); g.lineTo(4.2 * u, -R * 0.875); g.lineTo(-4.2 * u, -R * 0.875); g.closePath(); g.fillStyle = '#d3201a'; g.fill(); g.lineWidth = 1 * q; g.strokeStyle = INK; g.stroke(); }
    g.restore();
  }
  // every path there is: the ones that are over (the last of them the darkest), and the one that is going
  const running = () => { const S = storm.S; return (S.stage === 'down' || S.stage === 'rope') && S.trail.length > 1; }; let wasOn = false;
  const trails = () => { const on = running(), l = scars.map((s, i) => ({ ...s, old: on || i < scars.length - 1 })); if (on) l.push({ p: storm.S.trail, w: storm.across(storm.S.top), ef: storm.S.top, live: true, old: false }); if (on !== wasOn) { wasOn = on; redraw(); } return l; };
  let way = [], wayT = -9; const path = (T) => { if (T - wayT > 1.2 || T < wayT) { wayT = T; way = storm.forecast().filter((_, i) => i % 2 === 0).slice(0, 34); } return way; };

  // ---- a tap, or a hold
  let hold = 0, long = false; const drop = () => { clearTimeout(hold); hold = 0; el.classList.remove('held'); };
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); long = false; drop(); el.classList.add('held'); hold = setTimeout(() => { hold = 0; long = true; el.classList.remove('held'); open(); }, 420); });
  el.addEventListener('pointerup', () => { const was = hold; drop(); if (was && !long) { set('north', !prefs.north); el.blur(); } }); for (const n of ['pointercancel', 'pointerleave']) el.addEventListener(n, drop); el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('click', (e) => { if (e.detail === 0) set('north', !prefs.north); });          // (the keyboard's Enter on it)

  const load = () => { if (!base) { base = draw(K, true); redraw(); } };
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => prefs.minimap && load(), { timeout: 6000 });
  return {
    el, v, aims, get base() { return base; }, get name() { return name; }, get targets() { return targets; }, load, hurt,
    // a tornado has been: its path goes on the paper; everything has been put back: it comes off again
    get trails() { return trails(); }, scar(p, ef) { if (p.length > 1) scars.push({ p: p.map((o) => [o[0], o[1]]), w: storm.across(ef), ef }); redraw(); }, clear() { scars.length = 0; redraw(); }, fresh: redraw,
    update(dt) {
      t += dt; const on = prefs.minimap && can(); if (on !== v.on) { v.on = on; el.classList.toggle('on', on); document.body.classList.toggle('mapped', on); if (on) { load(); fit(); } } if (!on) return;
      const kmh = Math.hypot(d.vx || 0, d.vz || 0), want = 62 + Math.min(1, kmh / 34) * 96; v.r += (want - v.r) * Math.min(1, dt * 0.9); let a = prefs.north ? 0 : d.yaw - Math.PI; a = Math.atan2(Math.sin(a - v.a), Math.cos(a - v.a)); v.a += a * Math.min(1, dt * 9);
      if ((look -= dt) <= 0) { look = 0.5; seek(); fit(); if (pressed.stamp !== stamp) { if ((odd & 7) < 2 || pressed.stamp < stamp) redraw(); } const n = (AREAS.slice(6).find((o) => within(o, d.x, d.z)) || AREAS.find((o) => within(o, d.x, d.z)) || FURTHER.find((o) => within(o, d.x, d.z)))?.n || ''; name = n; if (n !== said) { said = n; plate.textContent = n; } }
      if ((++odd & 1) && phone || !size) return; paint(t);
    },
    redraw: () => { odd = 0; if (size) paint(t); },
  };
}
