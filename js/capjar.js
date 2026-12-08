// The cap jar: a squat glass jar that stands on the desk (js/hud.js puts it there) and fills with the losing caps.
// The glass, the zinc lid with a slot cut in it and the strips of tape are drawn here; the caps inside are small
// pictures of the game's real 3D cap (js/capsprite.js), so they are the same metal as the one you just popped.
// The count (4/6) is on a strip of tape on the lid. How the caps pile up depends on how many the jar holds, so that
// a full jar looks full whatever "Caps per jar" is set to.

const BODY = 'M40,58 C22,62 14,74 14,92 L14,194 C14,211 60,218 100,218 C140,218 186,211 186,194 L186,92 C186,74 178,62 160,58 Z';
const IN = { x0: 27, x1: 173, floor: 205, top: 84 };       // the room inside the glass, in the drawing's own units
export const JAR_ASPECT = 220 / 200;                        // height / width
export const JAR_SLOT = { x: 100 / 200, y: 24 / 220 };      // the slot in the lid, as fractions of the drawing

// a crown cap's fluted edge, radius 50 (only for the drawn caps, when a real picture could not be made)
const FLUTE = (() => {
  const n = 21, p = [];
  for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * Math.PI * 2, r = k % 2 ? 45.5 : 50; p.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`); }
  return `M${p.join('L')}Z`;
})();
// the same numbers for the same cap every time, so the pile does not reshuffle
const rnd = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
// the ribs round the lid's band
const RIBS = (() => { let d = ''; for (let k = 0; k <= 30; k++) { const t = k / 30, x = 100 - 66 * Math.cos(t * Math.PI), sag = 11.5 * Math.sin(t * Math.PI); d += `M${x.toFixed(1)},${(27 + sag).toFixed(1)}v17`; } return d; })();

export function jarSvg() {
  return `<svg viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="jgBack" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#1d2f2c" stop-opacity=".62"/><stop offset=".07" stop-color="#9fc4bb" stop-opacity=".42"/>
      <stop offset=".2" stop-color="#5d7f78" stop-opacity=".2"/><stop offset=".5" stop-color="#dcefe9" stop-opacity=".1"/>
      <stop offset=".8" stop-color="#55756f" stop-opacity=".22"/><stop offset=".93" stop-color="#8fb5ac" stop-opacity=".4"/>
      <stop offset="1" stop-color="#172624" stop-opacity=".66"/>
    </linearGradient>
    <linearGradient id="jgShade" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#070d0d" stop-opacity=".16"/><stop offset=".55" stop-color="#070d0d" stop-opacity=".22"/><stop offset="1" stop-color="#070d0d" stop-opacity=".5"/>
    </linearGradient>
    <linearGradient id="jgBase" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#e9fff8" stop-opacity="0"/><stop offset=".45" stop-color="#e9fff8" stop-opacity=".34"/><stop offset="1" stop-color="#0d1a19" stop-opacity=".5"/>
    </linearGradient>
    <linearGradient id="jgLid" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#2c2a26"/><stop offset=".1" stop-color="#7d7a70"/><stop offset=".26" stop-color="#e9e6d8"/>
      <stop offset=".4" stop-color="#a9a698"/><stop offset=".68" stop-color="#6a675d"/><stop offset=".88" stop-color="#9a978a"/><stop offset="1" stop-color="#2a2824"/>
    </linearGradient>
    <linearGradient id="jgLidTop" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#f4f1e2"/><stop offset=".45" stop-color="#b9b6a6"/><stop offset="1" stop-color="#77746a"/>
    </linearGradient>
    <linearGradient id="jgMetal" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#f4f5f7"/><stop offset=".45" stop-color="#b9bdc4"/><stop offset="1" stop-color="#6c7078"/>
    </linearGradient>
    <linearGradient id="jgStreak" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".12" stop-color="#fff" stop-opacity=".8"/><stop offset=".7" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="jgSoft" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="jgWarm" cx=".3" cy=".25" r=".9">
      <stop offset="0" stop-color="#ffd9a0" stop-opacity=".16"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="jgIn"><path d="${BODY}"/></clipPath>
    <clipPath id="jgTop"><circle r="40"/></clipPath>
    <path id="jgFlute" d="${FLUTE}"/>
  </defs>
  <!-- the glass at the back, the dark inside it, the far rim of the base -->
  <path d="${BODY}" fill="url(#jgBack)"/>
  <path d="${BODY}" fill="url(#jgShade)"/>
  <ellipse cx="100" cy="199" rx="82" ry="15" fill="#060b0b" opacity=".34"/>
  <path d="M19,196 C30,186 62,182 100,182 C138,182 170,186 181,196" fill="none" stroke="#dff5ee" stroke-opacity=".22" stroke-width="1.6"/>
  <g class="caps" clip-path="url(#jgIn)"></g>
  <!-- the glass in front: the warm light on it, its dark and light edges, the thick base, the shine -->
  <path d="${BODY}" fill="url(#jgWarm)"/>
  <path d="${BODY}" fill="none" stroke="#0c1716" stroke-opacity=".5" stroke-width="5.5" clip-path="url(#jgIn)"/>
  <path d="${BODY}" fill="none" stroke="#eefaf6" stroke-opacity=".8" stroke-width="1.7"/>
  <path d="M15,192 C15,211 60,218 100,218 C140,218 185,211 185,192 C170,204 138,208 100,208 C62,208 30,204 15,192 Z" fill="url(#jgBase)"/>
  <path d="M19,198 C30,209 62,213 100,213 C138,213 170,209 181,198" fill="none" stroke="#f6fffc" stroke-opacity=".7" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M26,95 C23,101 22,108 22,116 L22,184 C22,190 31,190 32,184 L34,118 C34,107 36,100 39,94 Z" fill="url(#jgStreak)"/>
  <rect x="43" y="100" width="3" height="74" rx="1.5" fill="#fff" opacity=".3"/>
  <rect x="150" y="92" width="26" height="100" rx="12" fill="url(#jgSoft)"/>
  <rect x="172" y="104" width="3.5" height="70" rx="1.7" fill="#fff" opacity=".2"/>
  <path d="M44,67 C60,61 84,60 104,60" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M150,66 C158,68 166,72 171,79" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>
  <!-- the neck and its thread -->
  <path d="M41,48 L41,58 C60,66 140,66 159,58 L159,48 Z" fill="#cfe6df" fill-opacity=".24" stroke="#eefaf6" stroke-opacity=".55" stroke-width="1.3"/>
  <path d="M42,55 C62,62 138,62 158,55" fill="none" stroke="#0c1716" stroke-opacity=".3" stroke-width="1.4"/>
  <!-- the lid: a ribbed zinc band, a top with a slot cut in it, and the count on a strip of tape -->
  <path d="M34,24 L34,46 C34,58 166,58 166,46 L166,24 Z" fill="url(#jgLid)" stroke="#1f1d1a" stroke-width="1.2"/>
  <path d="${RIBS}" stroke="#1f1d1a" stroke-opacity=".2" stroke-width="1.1" fill="none"/>
  <path d="M34,43 C34,55 166,55 166,43" fill="none" stroke="#1f1d1a" stroke-opacity=".4" stroke-width="1.2"/>
  <path d="M34,45.5 C34,57.5 166,57.5 166,45.5" fill="none" stroke="#fffbe8" stroke-opacity=".3" stroke-width="1"/>
  <ellipse cx="100" cy="24" rx="66" ry="14.5" fill="url(#jgLidTop)" stroke="#1f1d1a" stroke-width="1.2"/>
  <ellipse cx="100" cy="24" rx="58" ry="11.5" fill="none" stroke="#fffbe8" stroke-opacity=".5" stroke-width="1.1"/>
  <ellipse cx="100" cy="24.6" rx="52" ry="9.6" fill="none" stroke="#1f1d1a" stroke-opacity=".16" stroke-width="1"/>
  <rect x="75" y="20" width="50" height="8" rx="4" fill="#0b0906"/>
  <path d="M79,27.4 h42" stroke="#fffbe8" stroke-opacity=".55" stroke-width="1"/>
  <g transform="rotate(-3 100 47)">
    <path d="M69,38.5 L131,37.5 L132,57 L68,58 Z" fill="#000" opacity=".22" transform="translate(.8 1.2)"/>
    <path d="M69,38.5 L131,37.5 L132,57 L68,58 Z" fill="#efe6c6" stroke="#b9ad86" stroke-width=".8"/>
    <text class="cnt" x="100" y="54" text-anchor="middle">0/6</text>
  </g>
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
