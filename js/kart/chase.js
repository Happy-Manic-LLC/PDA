// Go-kart test: going after it. While the tornado is on the ground the storm chasers' panel shows how far, which way, how strong,
// and a little radar with the hook on it and you in the middle. Every second within reach of it (T.chase.reach) is worth something,
// more the closer you are, and it is added up when the thing lifts. The chasers on the radio say what it is doing.
import * as W from './world.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), $ = (id) => document.getElementById(id);
const DIRS = [['N', 'north'], ['NE', 'northeast'], ['E', 'east'], ['SE', 'southeast'], ['S', 'south'], ['SW', 'southwest'], ['W', 'west'], ['NW', 'northwest']];
// (north is up the paper map: away from you as you leave the garage, less z)
export const heading = (yaw) => DIRS[((Math.round(Math.atan2(Math.sin(yaw), -Math.cos(yaw)) / (Math.PI / 4)) % 8) + 8) % 8];
const ROADS = { service: 'service road', mainE: 'main street', mainW: 'main street', backE: 'back street', backW: 'back street', access: 'dirt road by THE BOTTLENECK' };

export function buildChase({ T, d, S, storm, say, run, ui, words = {}, phone }) {
  const cv = $('radar'), g = cv.getContext('2d'), s = { score: 0, near: 0, sec: 0, said: null, held: 0, quiet: 12, sweep: 0, on: false, best: 1e9 }, R = 48;
  // the road that will do you most good: the nearest one to where it will be in ten seconds
  function road() { if (S.region.name === 'grounds') return 'service road'; const x = S.x + S.dirX * S.speed * 10, z = S.z + S.dirZ * S.speed * 10; if (W.atHome(x, z)) return z > 60 ? 'back street' : 'main street'; for (const l of [0, 20, 40]) for (const a of l ? [0, 1.57, 3.14, 4.71] : [0]) { const q = W.COUNTY.near(x + Math.sin(a) * l, z + Math.cos(a) * l); if (q.r && q.d < 44) return ROADS[q.r.name] || 'county road'; } return 'county road'; }
  function tip(key) { if (say(key, 0, { dir: heading(S.head)[1].toUpperCase(), road: road().toUpperCase() })) s.quiet = 17 + Math.random() * 12; }
  function update(dt, live) {
    const on = S.stage === 'down' && live; if (on !== s.on) { s.on = on; if (on) Object.assign(s, { score: 0, near: 0, sec: 0, said: heading(S.head)[1], held: 0, quiet: 9 }); } if (!on) return;
    const far = S.near, reach = T.chase.reach; s.best = Math.min(s.best, far); if (far < reach) { const k = 1 - far / reach; s.score += (12 + 150 * k * k) * dt * T.chase.pay; s.near += dt; if ((s.sec += dt) >= 1) { s.sec--; run().on.did('chase', { v: 1, how: 'add' }); } }
    s.quiet -= dt; const h = heading(S.head)[1]; s.held = h !== s.said ? s.held + dt : 0; if (s.held > 2.2 && s.quiet < 6) { s.said = h; tip('turning'); } else if (s.quiet <= 0) tip(far < S.r + 50 ? 'tooNear' : far > reach * 0.95 ? 'losing' : S.speed > 11 ? 'fast' : 'keep');
  }
  // it has lifted: what that was worth
  function done() { const v = Math.round(s.score / 10) * 10; if (v < 100) return; run().on.did('chased', { pts: v, name: 'STORM CHASER' }); ui.shout(...(words.chased || ['STORM CHASER', '{n} POINTS']).map((l) => l.replace('{n}', v.toLocaleString('en-US')))); s.last = v; s.score = 0; }
  // the radar: you in the middle, the way you face up, the hook round its south side as it moves along, and a line going round
  function draw() {
    const k = R / 420, c = cv.width / 2; s.sweep += 0.55; g.clearRect(0, 0, cv.width, cv.height); g.save(); g.translate(c, c); g.beginPath(); g.arc(0, 0, R, 0, 6.3); g.fillStyle = '#06170c'; g.fill(); g.clip(); g.strokeStyle = 'rgba(80,220,120,.35)'; g.lineWidth = 1; for (const q of [150, 300]) { g.beginPath(); g.arc(0, 0, q * k, 0, 6.3); g.stroke(); } g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.moveTo(0, -R); g.lineTo(0, R); g.stroke();
    // (the screen turns with you. Up is where you are going)
    const dx = S.x - d.x, dz = S.z - d.z, sn = Math.sin(d.yaw), cs = Math.cos(d.yaw), rx = -(dx * cs - dz * sn), ry = -(dx * sn + dz * cs), l = Math.hypot(rx, ry) * k, m = l > R - 5 ? (R - 5) / l : 1, x = rx * k * m, y = ry * k * m, a = wrap(S.head - d.yaw);
    g.save(); g.translate(x, y); g.rotate(-a); const z = 0.62 + 0.1 * clamp(S.force, 0, 5);
    const blob = (col, w, pts) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i + 1 < pts.length; i += 2) g.quadraticCurveTo(...pts[i], ...pts[i + 1]); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }; g.scale(z, z); const hook = [[26, -46], [20, -20], [2, -10], [-15, 0], [-8, 10], [0, 15], [7, 7]]; blob('rgba(70,190,70,.8)', 24, hook.slice(0, 5)); blob('#e8d02c', 13, hook); blob('#e2571f', 7, hook); blob('#c81e4a', 3, hook.slice(2)); g.restore();
    const p = 3.4 + Math.sin(s.sweep * 2) * 0.8; g.beginPath(); g.moveTo(x, y + p + 1.5); g.lineTo(x - p, y - p); g.lineTo(x + p, y - p); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.fill(); g.stroke();
    const q = g.createConicGradient ? g.createConicGradient(s.sweep, 0, 0) : null; if (q) { q.addColorStop(0, 'rgba(120,255,160,0)'); q.addColorStop(0.86, 'rgba(120,255,160,0)'); q.addColorStop(1, 'rgba(120,255,160,.4)'); g.fillStyle = q; g.fillRect(-R, -R, R * 2, R * 2); }
    g.beginPath(); g.moveTo(0, -6); g.lineTo(4, 4); g.lineTo(-4, 4); g.closePath(); g.fillStyle = '#4fb4ff'; g.fill(); g.restore(); g.beginPath(); g.arc(c, c, R, 0, 6.3); g.strokeStyle = '#59616b'; g.lineWidth = 3; g.stroke();
  }
  const text = () => `<u><span>${Math.round(S.near)} M</span><span>${S.speed > 0.5 ? `GOING ${heading(S.head)[0]}` : ''}</span></u><u class="${S.near < T.chase.reach ? 'hot' : ''}"><span>CHASE</span><span>${(Math.round(s.score / 10) * 10).toLocaleString('en-US')}</span></u>`;
  return { s, update, draw, text, done, road, heading: () => heading(S.head) };
}
