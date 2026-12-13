// The cap jar: a real glass jar with a zinc lid with a slot cut in it (assets/img/ui/capjar.webp, made from
// reference/capjar.png), standing on the desk (js/hud.js puts it there), filling with the losing caps. The caps inside
// are small pictures of the game's real 3D cap (js/capsprite.js), so they are the same metal as the one you just popped.
// The picture is drawn twice: whole behind the caps, and again in front of them (the lid whole, the glass faint), so
// the caps are inside the glass. The count (4/10) is on a strip of tape on the lid. How the caps pile up depends on how
// many the jar holds, so that a full jar looks full whatever "Caps the jar holds" is set to.

const PIC = 'assets/img/ui/capjar.webp';
const VW = 200, VH = 287;                                    // the drawing's own units (the picture is 520 by 746)
const LID = 63;                                              // where the lid ends, down the drawing
const IN = { x0: 24, x1: 176, floor: 240, top: 80 };               // the room inside the glass, in the drawing's own units
export const JAR_ASPECT = VH / VW;                           // height / width
export const JAR_SLOT = { x: 103 / VW, y: 21 / VH };         // the slot in the lid, as fractions of the drawing
export const JAR_GLASS = 0.5;                                // how strongly the glass in front shows over the caps

// a crown cap's fluted edge, radius 50 (only for the drawn caps, when a real picture could not be made)
const FLUTE = (() => {
  const n = 21, p = [];
  for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * Math.PI * 2, r = k % 2 ? 45.5 : 50; p.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`); }
  return `M${p.join('L')}Z`;
})();
// the same numbers for the same cap every time, so the pile does not reshuffle
const rnd = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

export function jarSvg() {
  return `<svg viewBox="0 0 ${VW} ${VH}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="jgMetal" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#f4f5f7"/><stop offset=".45" stop-color="#b9bdc4"/><stop offset="1" stop-color="#6c7078"/>
    </linearGradient>
    <clipPath id="jgIn"><rect x="14" y="${LID - 4}" width="172" height="${252 - LID}" rx="26"/></clipPath>
    <clipPath id="jgLidC"><rect x="0" y="0" width="${VW}" height="${LID}"/></clipPath>
    <clipPath id="jgBodyC"><rect x="0" y="${LID}" width="${VW}" height="${VH - LID}"/></clipPath>
    <clipPath id="jgTop"><circle r="40"/></clipPath>
    <path id="jgFlute" d="${FLUTE}"/>
  </defs>
  <!-- the jar, whole: the glass at the back and the lid -->
  <image href="${PIC}" x="0" y="0" width="${VW}" height="${VH}"/>
  <!-- the shadow inside, on the floor of the jar -->
  <ellipse cx="100" cy="${IN.floor - 2}" rx="74" ry="11" fill="#060b0b" opacity=".22"/>
  <g class="caps" clip-path="url(#jgIn)"></g>
  <!-- the glass in front of the caps, faint, and the lid whole again over the top of the pile -->
  <image href="${PIC}" x="0" y="0" width="${VW}" height="${VH}" clip-path="url(#jgBodyC)" opacity="${JAR_GLASS}"/>
  <image href="${PIC}" x="0" y="0" width="${VW}" height="${VH}" clip-path="url(#jgLidC)"/>
  <!-- the count, on a strip of tape round the lid's band -->
  <g transform="rotate(-3 100 44)">
    <path d="M71,35.5 L129,34.5 L130,53 L70,54 Z" fill="#000" opacity=".22" transform="translate(.8 1.2)"/>
    <path d="M71,35.5 L129,34.5 L130,53 L70,54 Z" fill="#efe6c6" stroke="#b9ad86" stroke-width=".8"/>
    <text class="cnt" x="100" y="50" text-anchor="middle">0/6</text>
  </g>
</svg>`;
}

// The paper target hung on the jar by a string once it has enough caps to shoot: a range target torn off a pad, two holes already shot
// through it, SHOOT! in marker across the top. Its own units: 100 across, 124 down; the string runs up and right
// out of the drawing to the lid (index.html places it so the string's end is on the lid's rim).
export function targetSvg() {
  const rings = [[34, '#16161a'], [28, '#f3ecd9'], [22, '#16161a'], [16, '#f3ecd9'], [10, '#16161a'], [5.2, '#c8231c']]
    .map(([r, c]) => `<circle cx="50" cy="76" r="${r}" fill="${c}"/>`).join('');
  const hole = (x, y) => `<circle cx="${x}" cy="${y}" r="3.1" fill="#e9dcbc"/><circle cx="${x}" cy="${y}" r="2.2" fill="#1a1008"/>`;
  return `<svg viewBox="0 0 100 124" xmlns="http://www.w3.org/2000/svg">
  <path d="M5,9 L95,6 L97,119 L3,121 Z" fill="#000" opacity=".3" transform="translate(2 3)"/>
  <path d="M5,9 L95,6 L97,119 L3,121 Z" fill="#f3ecd9" stroke="#c9bd98" stroke-width=".8"/>
  <circle cx="50" cy="14" r="3" fill="#3b2a18"/><circle cx="50" cy="14" r="3" fill="none" stroke="#a89a74" stroke-width="1"/>
  <path class="str" d="M50,13 C68,0 95,-13 118,-22" fill="none" stroke="#d9cfb4" stroke-width="1.6"/>
  <text x="50" y="33" text-anchor="middle" font-family="'Permanent Marker', 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive" font-weight="700" font-size="21" fill="#c8231c" transform="rotate(-4 50 30)" textLength="70" lengthAdjust="spacingAndGlyphs">SHOOT!</text>
  ${rings}
  ${hole(38, 66)}${hole(63, 93)}
</svg>`;
}

// where cap number i lies in a jar that holds `size`
export function capSpot(i, size) {
  const perRow = size <= 2 ? 1 : size <= 8 ? 2 : size <= 15 ? 3 : 4, rows = Math.ceil(size / perRow);
  const W = IN.x1 - IN.x0, room = IN.floor - IN.top;
  const d = Math.min(78, (W / perRow) * 1.02);
  const sy = 0.5 + 0.12 * rnd(i, 1);                                   // how much of its face you see (the drawn caps)
  const h = d * 0.5;
  const rise = rows > 1 ? Math.min(h * 0.86, (room * 0.94 - h) / (rows - 1)) : 0;
  const row = Math.floor(i / perRow), col = i % perRow, odd = row % 2;
  const span = W - d;
  let x = IN.x0 + d / 2 + (perRow > 1 ? (col / (perRow - 1)) * span : span / 2);
  if (perRow > 1) x += (odd ? 1 : -1) * (col === 0 ? -1 : col === perRow - 1 ? 1 : 0) * -d * 0.1;   // every other row sits a little further in
  x += (rnd(i, 2) - 0.5) * d * 0.14;
  const y = IN.floor - h / 2 - row * rise + (rnd(i, 5) - 0.5) * 3;
  return { x, y, d, sy, rot: (rnd(i, 3) - 0.5) * 44, face: rnd(i, 4) < 0.3 ? 'liner' : 'top', drop: y - IN.top + d };
}
// one cap. pic = its real picture (js/capsprite.js); without one it is drawn, with top = its brand's cap top if it has one
export function capSvg(s, pic = '', top = '') {
  const drop = `<g class="jc" style="--drop:${-s.drop.toFixed(0)}px">`;
  if (pic) {
    const w = s.d * 1.2;
    return `${drop}<ellipse cx="${s.x.toFixed(1)}" cy="${(s.y + s.d * 0.2).toFixed(1)}" rx="${(s.d * 0.46).toFixed(1)}" ry="${(s.d * 0.15).toFixed(1)}" fill="#000" opacity=".4"/>`
      + `<image href="${pic}" x="${(s.x - w / 2).toFixed(1)}" y="${(s.y - w / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${w.toFixed(1)}" transform="rotate(${(s.rot * 0.18).toFixed(1)} ${s.x.toFixed(1)} ${s.y.toFixed(1)})"/></g>`;
  }
  const k = s.d / 100;
  const face = s.face === 'liner'
    ? '<circle r="41" fill="#e9dfc4" stroke="#b5a987" stroke-width="2"/><path d="M-22,-11 h44 M-27,2 h54 M-18,15 h36" stroke="#26262c" stroke-width="5.5" stroke-dasharray="3 3.6" opacity=".78"/>'
    : `<circle r="40" fill="#c4211f"/>${top ? `<image href="${top}" x="-40" y="-40" width="80" height="80" clip-path="url(#jgTop)" preserveAspectRatio="xMidYMid slice"/>` : '<circle r="27" fill="none" stroke="#f6ead0" stroke-width="5"/>'}<ellipse cx="-12" cy="-15" rx="22" ry="13" fill="#fff" opacity=".2"/>`;
  return `${drop}<g transform="translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.rot.toFixed(1)}) scale(${k.toFixed(3)} ${(k * s.sy).toFixed(3)})">`
    + `<use href="#jgFlute" y="13" fill="#3f4248"/><use href="#jgFlute" y="7" fill="#7b7f87"/><use href="#jgFlute" fill="url(#jgMetal)"/>${face}</g></g>`;
}
