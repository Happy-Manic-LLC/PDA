// Go-kart test: the plate that says how the crane and the plow work. A drawing, an arrow for each way it moves, and the key for it beside the arrow (or the
// word on the button, or the stick, for whoever is holding those). It stays up for the whole of the first job; after that there is only a strip, and H or ? (or a
// tap on it) brings it back. Which ones you have been through is remembered with the MENU's switches (prefs.js).
import { prefs, set } from './prefs.js';
import { hands } from './pads.js';
import { nameOf } from './padview.js';

const KEYS = { keys: { l: 'A', r: 'D', o: 'W', i: 'S', u: 'Q', d: 'E', sl: 'Z', sr: 'X', plow: 'Z', go: 'SHIFT', pack: 'K' }, get pad() { const n = (a) => nameOf(a); return { l: 'STICK', r: '', o: 'STICK', i: '', u: n('gas'), d: n('brake'), sl: n('toss'), sr: n('view'), plow: n('gear'), go: n('turbo'), pack: n('gear') }; }, touch: {} };
const Y = '#f6b71c', K = '#17130c', RED = '#c4261d';

export function buildHowto({ input, jobs }) {
  const el = document.createElement('div'), strip = document.createElement('button'); el.id = 'howto'; strip.id = 'howstrip'; strip.type = 'button'; el.hidden = strip.hidden = true; document.body.append(el, strip);
  const open = { crane: null, plow: null, rest: null }; let kind = null, drawn = '';
  const cap = (x, y, t, s = 17) => { if (!t) return ''; const w = Math.max(25, t.length * s * 0.54 + 12); return `<g transform="translate(${x - w / 2} ${y - 13})"><rect y="3" width="${w}" height="25" rx="5" fill="${K}"/><rect x="1.5" width="${w - 3}" height="24" rx="4.500" fill="#fffdf2" stroke="${K}" stroke-width="2.500"/><text x="${w / 2}" y="18.500" font-size="${s}" text-anchor="middle" fill="${K}">${t}</text></g>`; };
  const word = (x, y, t, a = 'middle', s = 17, c = RED) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}" fill="${c}">${t}</text>`;
  // an arrow with a head at each end (or at one)
  const head = (x, y, a) => `<path d="M0 0L-12 -7.500L-12 7.500Z" transform="translate(${x} ${y}) rotate(${a})" fill="${RED}"/>`, line = (d) => `<path d="${d}" fill="none" stroke="${RED}" stroke-width="5"/>`;
  const wheel = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#26282c" stroke="${K}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * 0.48}" fill="#a9aeb3" stroke="${K}" stroke-width="1.500"/>`;
  const truck = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-46 -30L-44 -46L-14 -48L-4 -66L22 -66L32 -46L50 -42L52 -30Z" fill="#7a2fb0" stroke="${K}" stroke-width="2.500" stroke-linejoin="round"/><path d="M0 -49L6 -61H19L25 -49Z" fill="#cfe3ea" stroke="${K}" stroke-width="1.500"/><rect x="-40" y="-31" width="82" height="7" fill="#3a3d42"/>${wheel(-29, -17, 17)}${wheel(31, -17, 17)}</g>`;
  function crane(k, box = false) {
    const lat = []; for (let i = 0; i < 9; i++) { const t = i / 9, u = (i + 1) / 9, x = (q) => 74 + 138 * q, y = (q) => 100 - 64 * q; lat.push(`M${x(t) + (i % 2 ? 4 : 0)} ${y(t) + (i % 2 ? 8 : 0)}L${x(u) + (i % 2 ? 0 : 4)} ${y(u) + (i % 2 ? 0 : 8)}`); } const T = !k.l;
    return `<svg viewBox="0 0 340 204" role="img" aria-label="The crane"><path d="M8 190H332" stroke="${K}" stroke-width="3"/>${truck(90, 190)}<path d="M52 156L24 166V188M128 156L156 166V188" fill="none" stroke="${Y}" stroke-width="7"/><path d="M14 189H34M146 189H166" stroke="${K}" stroke-width="5"/>
      <rect x="67" y="104" width="14" height="42" fill="${Y}" stroke="${K}" stroke-width="2"/><path d="M50 98H74V114H50Z" fill="${K}"/><path d="M74 100L212 36M78 108L216 44" stroke="${K}" stroke-width="6"/><path d="M74 100L212 36M78 108L216 44" stroke="${Y}" stroke-width="3.500"/><path d="${lat.join('')}" stroke="${Y}" stroke-width="2.500" fill="none"/>
      <path d="M214 42V122" stroke="${K}" stroke-width="5" stroke-dasharray="6 3"/>${box ? `<path d="M184 138L214 118L244 138" fill="none" stroke="#e9dfc8" stroke-width="4"/><path d="M180 138H248L252 145V164H176V145Z" fill="#7a3f1d" stroke="${K}" stroke-width="2.500" stroke-linejoin="round"/><path d="M178 146H250" stroke="${K}" stroke-width="2"/><path d="M190 154H206M222 154H238" stroke="#e0b64c" stroke-width="4"/>${line('M192 176Q214 186 236 176')}${head(186, 173, 205)}${head(242, 173, -25)}${T ? word(214, 203, 'ROTATE', 'middle', 17) : cap(168, 182, k.sl) + cap(262, 182, k.sr)}` : `<circle cx="214" cy="143" r="22" fill="#4b4f55" stroke="${K}" stroke-width="2.500"/><path d="M200 133A17 17 0 0 1 213 126" stroke="#a9b0b8" stroke-width="3" fill="none"/>`}
      ${line('M32 124A46 12 0 0 0 116 124')}${head(29, 115, -112)}${head(119, 115, -68)}${T ? word(26, 88, 'TURN', 'middle', 16) + word(26, 103, 'LEFT', 'middle', 16) + word(150, 110, 'TURN', 'middle', 16) + word(150, 125, 'RIGHT', 'middle', 16) : cap(k.r ? 22 : 30, 92, k.l) + cap(146, 118, k.r) + word(k.r ? 22 : 30, 74, 'TURN')}
      ${line('M96 70L180 31')}${head(190, 26, -25)}${head(86, 75, 155)}${T ? word(206, 24, 'OUT', 'start', 20) + word(72, 72, 'IN', 'end', 20) : cap(k.i ? 212 : 234, 17, k.o) + word(k.i ? 230 : 268, 23, 'OUT', 'start') + (k.i ? cap(78, 64, k.i) + word(60, 52, 'IN', 'end') : word(78, 62, 'IN', 'end'))}
      ${line('M256 80V146')}${head(256, 70, -90)}${head(256, 156, 90)}${T ? word(270, 84, 'UP', 'start', 20) + word(270, 154, 'DOWN', 'start', 20) : cap(282, 74, k.u) + word(300, 80, 'UP', 'start') + cap(282, 148, k.d) + (box ? word(298, 154, 'DOWN', 'start', 16) : word(283, 180, 'DOWN'))}</svg>`;
  }
  function plow(k) {
    const T = !k.plow;
    return `<svg viewBox="0 0 340 204" role="img" aria-label="The plow"><path d="M8 190H332" stroke="${K}" stroke-width="3"/><path d="M50 150L16 158L36 163L8 171L52 172Z" fill="#ff7a1c" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>${truck(106, 190)}<path d="M150 168L202 172" stroke="${Y}" stroke-width="9"/><path d="M210 122C192 140 192 172 212 188L220 188C204 170 204 142 218 124Z" fill="${Y}" stroke="${K}" stroke-width="2.500" stroke-linejoin="round"/>
      <path d="M220 188L226 160L246 168L252 146L276 160L284 148L304 188Z" fill="#b98f58" stroke="${K}" stroke-width="2.500" stroke-linejoin="round"/><path d="M232 176L262 160M256 184L292 170M244 158L250 186" stroke="#e9dfc8" stroke-width="5"/>
      ${line('M206 104V66')}${head(206, 114, 90)}${head(206, 56, -90)}${T ? word(222, 76, 'PLOW UP', 'start', 19) + word(222, 98, 'PLOW DOWN', 'start', 19) : cap(236, 82, k.plow) + word(254, 78, 'RAISE IT', 'start') + word(254, 96, 'LOWER IT', 'start')}
      ${T ? word(12, 64, 'NITRO', 'start', 19) : cap(k.go.length > 3 ? 42 : 30, 58, k.go) + word(k.go.length > 3 ? 78 : 54, 64, '+ GAS', 'start')}${word(12, 32, 'TURBO PUSHES HARDER', 'start', 25, K)}</svg>`;
  }
  const PAGE = { crane: { top: 'MOSTLY GONE. HOW IT WORKS', foot: 'SWINGING? FOLLOW IT WITH THE BOOM', draw: crane, strip: (k) => (k.l ? (k.r ? `<u><b>A</b><b>D</b>TURN</u><u><b>W</b><b>S</b>OUT, IN</u><u><b>Q</b><b>E</b>UP, DOWN</u>` : `<u><b>STICK</b>TURN, OUT, IN</u><u><b>${k.u}</b><b>${k.d}</b>UP, DOWN</u><u><b>${k.pack}</b>PACK UP</u>`) : 'HOW IT WORKS') }, rest: { top: 'REST ASSURED. HOW IT WORKS', foot: 'LET IT HANG STILL. THEN DOWN, IN SMALL BITS', draw: (k) => crane(k, true), strip: (k) => (k.l ? (k.r ? `<u><b>A</b><b>D</b>TURN</u><u><b>W</b><b>S</b>OUT, IN</u><u><b>Q</b><b>E</b>UP, DOWN</u><u><b>Z</b><b>X</b>ROTATE</u>` : `<u><b>STICK</b>TURN, OUT, IN</u><u><b>${k.u}</b><b>${k.d}</b>UP, DOWN</u><u><b>${k.sl}</b><b>${k.sr}</b>ROTATE</u>`) : 'HOW IT WORKS') }, plow: { top: 'THE PLOW. HOW IT WORKS', foot: 'IT WILL NOT WHEELIE. DO NOT ASK IT', draw: plow, strip: (k) => (k.plow ? `<u><b>${k.plow}</b>PLOW UP, DOWN</u><u><b>${k.go}</b>TURBO PUSHES HARDER</u>` : 'HOW IT WORKS') } };
  function paint() {
    const by = input.by || 'keys', up = !!kind && open[kind], id = `${kind} ${up} ${by} ${by === 'pad' ? hands.kind + Object.values(KEYS.pad).join() : ''}`; if (id === drawn) return; drawn = id; strip.dataset.kind = kind || ''; el.hidden = !up; strip.hidden = !kind || up; document.body.classList.toggle('howto', !!up); document.body.classList.toggle('plowing', kind === 'plow'); if (!kind) return; const k = KEYS[by] || KEYS.keys, p = PAGE[kind], bring = by === 'keys' ? (kind !== 'plow' ? 'H' : '?') : by === 'pad' ? '' : '?';
    if (up) el.innerHTML = `<h4>${kind === 'crane' && !jobs.J.on ? 'THE BALL. HOW IT WORKS' : p.top}</h4>${p.draw(k)}<p>${p.foot}</p><i>${by === 'keys' ? `<b>${bring}</b> ` : by === 'pad' ? `<b>${nameOf('use')}</b> ` : ''}FOLD IT UP</i>`; else strip.innerHTML = `${p.strip(k)}${bring ? `<b class="q">${bring}</b>` : ''}`;
  }
  const toggle = () => { if (!kind) return false; open[kind] = !open[kind]; paint(); return true; };
  for (const q of [el, strip]) q.addEventListener('click', (e) => { toggle(); e.currentTarget.blur(); });
  return { el, toggle, get kind() { return kind; }, get open() { return !!kind && !!open[kind]; },
    // every frame: what is standing, or fitted
    update() {
      const o = jobs.J.o, now = jobs.rigged() ? (o?.k.job === 'rest' && jobs.J.on ? 'rest' : 'crane') : jobs.plowing() ? 'plow' : null; if (now !== kind) { kind = now; if (kind && open[kind] === null) open[kind] = !prefs[`${kind}Seen`]; }
      // (the first job is done: from now on it is the strip)
      if (o?.over && o.phase === 'job') { const k = o.k.job === 'demo' ? 'crane' : o.k.job === 'town' ? 'plow' : o.k.job === 'rest' ? 'rest' : null; if (k && !prefs[`${k}Seen`]) { set(`${k}Seen`, true); open[k] = false; } } paint();
    } };
}
