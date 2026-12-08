// The cap jar: a squat glass jar that stands on the desk (js/hud.js puts it there) and fills with the losing caps.
// It is one drawing: the glass behind, the caps, the glass in front, and a metal lid with a slot in it. The count
// (4/6) is on a strip of tape on the lid. How the caps pile up depends on how many the jar holds, so that a full
// jar looks full whatever "Caps per jar" is set to.

const BODY = 'M40,58 C22,62 14,74 14,92 L14,194 C14,211 60,218 100,218 C140,218 186,211 186,194 L186,92 C186,74 178,62 160,58 Z';
const IN = { x0: 25, x1: 175, floor: 204, top: 84 };       // the room inside the glass, in the drawing's own units
export const JAR_ASPECT = 220 / 200;                        // height / width
export const JAR_SLOT = { x: 100 / 200, y: 24 / 220 };      // the slot in the lid, as fractions of the drawing

// a crown cap's fluted edge, radius 50
const FLUTE = (() => {
  const n = 21, p = [];
  for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * Math.PI * 2, r = k % 2 ? 45.5 : 50; p.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`); }
  return `M${p.join('L')}Z`;
})();
// the same numbers for the same cap every time, so the pile does not reshuffle
const rnd = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

export function jarSvg() {
  return `<svg viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="jgBack" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#cfe6e0" stop-opacity=".55"/><stop offset=".16" stop-color="#8fb3ad" stop-opacity=".24"/>
      <stop offset=".5" stop-color="#e9f4f1" stop-opacity=".12"/><stop offset=".84" stop-color="#6f948f" stop-opacity=".28"/>
      <stop offset="1" stop-color="#274744" stop-opacity=".6"/>
    </linearGradient>
    <linearGradient id="jgShade" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#0b1516" stop-opacity=".1"/><stop offset=".7" stop-color="#0b1516" stop-opacity=".2"/><stop offset="1" stop-color="#0b1516" stop-opacity=".42"/>
    </linearGradient>
    <linearGradient id="jgLid" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#4f4a36"/><stop offset=".12" stop-color="#a39562"/><stop offset=".3" stop-color="#efe5b6"/>
      <stop offset=".45" stop-color="#c2b47e"/><stop offset=".72" stop-color="#8d8053"/><stop offset=".9" stop-color="#b9ab76"/><stop offset="1" stop-color="#4a4532"/>
    </linearGradient>
    <linearGradient id="jgLidTop" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#f3ebc4"/><stop offset=".5" stop-color="#cdbf88"/><stop offset="1" stop-color="#8c7f52"/>
    </linearGradient>
    <linearGradient id="jgMetal" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#f4f5f7"/><stop offset=".45" stop-color="#b9bdc4"/><stop offset="1" stop-color="#6c7078"/>
    </linearGradient>
    <linearGradient id="jgStreak" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".15" stop-color="#fff" stop-opacity=".62"/><stop offset=".8" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="jgIn"><path d="${BODY}"/></clipPath>
    <clipPath id="jgTop"><circle r="40"/></clipPath>
    <path id="jgFlute" d="${FLUTE}"/>
  </defs>
  <!-- the glass at the back, and the dark inside it -->
  <path d="${BODY}" fill="url(#jgBack)"/>
  <path d="${BODY}" fill="url(#jgShade)"/>
  <ellipse cx="100" cy="200" rx="80" ry="14" fill="#0a1213" opacity=".25"/>
  <g class="caps" clip-path="url(#jgIn)"></g>
  <!-- the glass in front: its edge, the thick base, the shine -->
  <path d="${BODY}" fill="#eaf6f3" fill-opacity=".05" stroke="#e8f6f2" stroke-opacity=".62" stroke-width="2.4"/>
  <path d="M16,196 C18,210 60,216 100,216 C140,216 182,210 184,196" fill="none" stroke="#f4fffb" stroke-opacity=".5" stroke-width="3.5"/>
  <path d="M20,190 C24,202 62,207 100,207 C138,207 176,202 180,190" fill="none" stroke="#10201f" stroke-opacity=".3" stroke-width="2"/>
  <path d="M27,90 C25,96 24,102 24,110 L24,186 C24,190 30,190 31,186 L33,112 C33,102 35,96 38,90 Z" fill="url(#jgStreak)"/>
  <rect x="42" y="98" width="3.5" height="76" rx="1.7" fill="#fff" opacity=".22"/>
  <rect x="166" y="96" width="5" height="92" rx="2.5" fill="#fff" opacity=".13"/>
  <path d="M46,66 C60,61 82,60 96,60" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.5" stroke-linecap="round"/>
  <!-- the neck and its thread -->
  <path d="M41,50 L41,58 C60,66 140,66 159,58 L159,50 Z" fill="#dcefea" fill-opacity=".22" stroke="#e8f6f2" stroke-opacity=".5" stroke-width="1.4"/>
  <!-- the lid: a band, a top with a slot cut in it, and the count on a strip of tape -->
  <path d="M34,24 L34,46 C34,58 166,58 166,46 L166,24 Z" fill="url(#jgLid)" stroke="#3b3626" stroke-width="1.2"/>
  <path d="M34,40 C34,52 166,52 166,40" fill="none" stroke="#3b3626" stroke-opacity=".35" stroke-width="1"/>
  <ellipse cx="100" cy="24" rx="66" ry="14.5" fill="url(#jgLidTop)" stroke="#3b3626" stroke-width="1.2"/>
  <ellipse cx="100" cy="24" rx="58" ry="11.5" fill="none" stroke="#fff8d8" stroke-opacity=".45" stroke-width="1.2"/>
  <rect x="76" y="20.5" width="48" height="7" rx="3.5" fill="#120f09"/>
  <path d="M79,27 h42" stroke="#fff8d8" stroke-opacity=".5" stroke-width="1"/>
  <g transform="rotate(-3 100 47)">
    <path d="M72,39 L128,38 L129,56 L71,57 Z" fill="#efe6c6" stroke="#b9ad86" stroke-width=".8"/>
    <text class="cnt" x="100" y="53.5" text-anchor="middle">0/6</text>
  </g>
</svg>`;
}

// where cap number i lies in a jar that holds `size`
export function capSpot(i, size) {
  const perRow = size <= 2 ? 1 : size <= 8 ? 2 : size <= 15 ? 3 : 4, rows = Math.ceil(size / perRow);
  const W = IN.x1 - IN.x0, room = IN.floor - IN.top;
  const d = Math.min(74, (W / perRow) * 0.94);
  const sy = 0.5 + 0.12 * rnd(i, 1);                                   // how much of its face you see
  const h = d * 0.56;
  const rise = rows > 1 ? Math.min(h * 0.92, (room * 0.94 - h) / (rows - 1)) : 0;
  const row = Math.floor(i / perRow), col = i % perRow, odd = row % 2;
  const span = W - d;
  let x = IN.x0 + d / 2 + (perRow > 1 ? (col / (perRow - 1)) * span : span / 2);
  if (perRow > 1) x += (odd ? 1 : -1) * (col === 0 ? -1 : col === perRow - 1 ? 1 : 0) * -d * 0.09;   // every other row sits a little further in
  x += (rnd(i, 2) - 0.5) * d * 0.12;
  const y = IN.floor - (d * sy) / 2 - row * rise + (rnd(i, 5) - 0.5) * 3;
  return { x, y, d, sy, rot: (rnd(i, 3) - 0.5) * 44, face: rnd(i, 4) < 0.3 ? 'liner' : 'top', drop: y - IN.top + d };
}
// one cap: top = its brand's cap top (a picture's address), or nothing for a plain red one
export function capSvg(s, top = '') {
  const k = s.d / 100;
  const face = s.face === 'liner'
    ? '<circle r="41" fill="#e9dfc4" stroke="#b5a987" stroke-width="2"/><path d="M-22,-11 h44 M-27,2 h54 M-18,15 h36" stroke="#26262c" stroke-width="5.5" stroke-dasharray="3 3.6" opacity=".78"/>'
    : `<circle r="40" fill="#c4211f"/>${top ? `<image href="${top}" x="-40" y="-40" width="80" height="80" clip-path="url(#jgTop)" preserveAspectRatio="xMidYMid slice"/>` : '<circle r="27" fill="none" stroke="#f6ead0" stroke-width="5"/>'}<ellipse cx="-12" cy="-15" rx="22" ry="13" fill="#fff" opacity=".2"/>`;
  return `<g class="jc" style="--drop:${-s.drop.toFixed(0)}px"><g transform="translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.rot.toFixed(1)}) scale(${k.toFixed(3)} ${(k * s.sy).toFixed(3)})">`
    + `<use href="#jgFlute" y="13" fill="#3f4248"/><use href="#jgFlute" y="7" fill="#7b7f87"/><use href="#jgFlute" fill="url(#jgMetal)"/>${face}</g></g>`;
}
