// Drawn stand-ins for the prizes that have no picture yet. Each is a small illustration (SVG, 100 x 100) of the
// thing itself, shaded so it sits in the room like the painted ones, in place of an emoji. A real picture wins:
// put <id>.png in the project's prizes folder and import it (tools/import-prizes.html), and this drawing is not used.
// The ids are the item ids in config/catalogue.json.

import { PET_FRAMES, petDots } from './pet.js';

const STAR = 'M50 15 L59.7 39.7 L86.1 41.3 L65.7 58.1 L72.3 83.7 L50 69.5 L27.7 83.7 L34.3 58.1 L13.9 41.3 L40.3 39.7 Z';
const WRAP = 'M12 37 H74 l3 4.3 l-3 4.4 l3 4.3 l-3 4.4 l3 4.3 l-3 4.3 H12 q-4 0 -4 -4 V41 q0 -4 4 -4 Z';

export const PRIZE_ART = {
  // a die-cut star sticker, a little crooked, one point starting to peel
  sticker: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="pa-st1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe66b"/><stop offset=".55" stop-color="#ffc21f"/><stop offset="1" stop-color="#ee8510"/></linearGradient></defs>
    <g transform="rotate(-10 50 52)">
      <path d="${STAR}" fill="#fbf7ea" stroke="#fbf7ea" stroke-width="9" stroke-linejoin="round"/>
      <path d="${STAR}" fill="url(#pa-st1)" stroke="#c96a08" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M50 15 L59.7 39.7 L40.3 39.7 Z" fill="#fff" opacity=".38"/>
      <path d="M13.9 41.3 L40.3 39.7 L34.3 58.1 Z" fill="#fff" opacity=".2"/>
      <path d="M72.3 83.7 L50 69.5 L65.7 58.1 Z" fill="#7a3a00" opacity=".16"/>
      <path d="M76.5 88 L64 77.5 L75 78.5 Z" fill="#e4dcc6" stroke="#b9b09a" stroke-width=".6" stroke-linejoin="round"/>
    </g></svg>`,

  // a roll of chalky tablets, torn open at one end, and one that got out
  antacids: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="pa-an1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#eef3f2"/><stop offset="1" stop-color="#b3bfbd"/></linearGradient>
      <linearGradient id="pa-an2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3ec"/><stop offset="1" stop-color="#e493ae"/></linearGradient>
      <linearGradient id="pa-an3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
    </defs>
    <ellipse cx="50" cy="82" rx="38" ry="5" fill="#000" opacity=".3"/>
    <g transform="rotate(-16 50 50)">
      <ellipse cx="85" cy="50" rx="4.6" ry="12.6" fill="url(#pa-an2)" stroke="#c36f8b" stroke-width=".8"/>
      <ellipse cx="80.5" cy="50" rx="4.6" ry="12.6" fill="url(#pa-an2)" stroke="#c36f8b" stroke-width=".8"/>
      <path d="${WRAP}" fill="url(#pa-an1)"/>
      <rect x="17" y="37" width="8" height="26" fill="#17a096"/><rect x="61" y="37" width="8" height="26" fill="#17a096"/>
      <rect x="25" y="37" width="36" height="26" fill="#ee5586"/>
      <text x="43" y="52.6" font-size="6.6" font-weight="900" text-anchor="middle" fill="#fff" font-family="'Arial Black', Arial, sans-serif" letter-spacing=".3">ANTACID</text>
      <text x="43" y="59" font-size="3.4" font-weight="700" text-anchor="middle" fill="#ffe1ea" font-family="Arial, sans-serif" letter-spacing=".5">CHERRY-ISH</text>
      <path d="${WRAP}" fill="url(#pa-an3)"/>
    </g>
    <ellipse cx="22" cy="79" rx="9.5" ry="5.2" fill="url(#pa-an2)" stroke="#c36f8b" stroke-width=".8"/>
    <ellipse cx="22" cy="78" rx="6" ry="2.6" fill="#fff" opacity=".35"/></svg>`,

  // a neoprene wrist support: thumb hole, two straps, a patch
  'wrist-brace': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="pa-wb1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2c3453"/><stop offset=".45" stop-color="#1b2138"/><stop offset="1" stop-color="#0c0f1c"/></linearGradient>
      <linearGradient id="pa-wb2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6690"/><stop offset="1" stop-color="#394468"/></linearGradient>
    </defs>
    <ellipse cx="50" cy="95" rx="26" ry="3.5" fill="#000" opacity=".3"/>
    <path d="M25 45 Q10 39 8 27 Q9 18 18 20 Q22 31 30 35 Z" fill="#232a45" stroke="#0a0d18" stroke-width="1"/>
    <ellipse cx="12.5" cy="23.5" rx="5" ry="3" transform="rotate(-20 12.5 23.5)" fill="#07090f"/>
    <path d="M31 96 L28 54 Q23 40 22 27 Q22 17 32 15.5 L66 14 Q76 14 77 24 Q78 40 72 54 L69 96 Z" fill="url(#pa-wb1)" stroke="#07090f" stroke-width="1.2"/>
    <ellipse cx="49.5" cy="15.5" rx="17.5" ry="3.6" fill="#05060b"/>
    <rect x="43.5" y="23" width="11" height="29" rx="5" fill="#fff" opacity=".07"/>
    <path d="M24.5 30 Q49 34 76 29" fill="none" stroke="#8791b5" stroke-width=".8" stroke-dasharray="2 1.6" opacity=".7"/>
    <rect x="26.5" y="59" width="47" height="10.5" rx="2" fill="url(#pa-wb2)" stroke="#161b2e" stroke-width=".8"/>
    <rect x="59" y="57.8" width="17.5" height="13" rx="2" fill="#a7afc4" stroke="#5e6781" stroke-width=".8"/>
    <rect x="28" y="77.5" width="44" height="10.5" rx="2" fill="url(#pa-wb2)" stroke="#161b2e" stroke-width=".8"/>
    <rect x="57.5" y="76.3" width="17.5" height="13" rx="2" fill="#a7afc4" stroke="#5e6781" stroke-width=".8"/>
    <rect x="33" y="38" width="13" height="8" rx="1.5" fill="#d4141c"/>
    <text x="39.5" y="44" font-size="4.6" font-weight="900" text-anchor="middle" fill="#fff3d6" font-family="'Arial Black', Arial, sans-serif">PRO</text></svg>`,

  // the digital pet: an egg on a ball chain with a little grey screen. What is on the screen is drawn by js/pet.js.
  keychain: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="pa-kc1" cx=".34" cy=".26" r=".95"><stop offset="0" stop-color="#fff5b0"/><stop offset=".45" stop-color="#ffcf2e"/><stop offset="1" stop-color="#d4840a"/></radialGradient>
      <linearGradient id="pa-kc2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bccaa4"/><stop offset="1" stop-color="#8d9f78"/></linearGradient>
    </defs>
    <ellipse cx="50" cy="96" rx="26" ry="3" fill="#000" opacity=".3"/>
    <circle cx="50" cy="8.5" r="6" fill="none" stroke="#c3c6cf" stroke-width="2.2"/>
    <circle cx="50" cy="8.5" r="6" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="5 30" opacity=".8"/>
    <circle cx="50" cy="16.4" r="1.9" fill="#c9ccd4"/><circle cx="50" cy="20.4" r="1.9" fill="#aeb2bd"/>
    <path d="M50 22 C72 22 84 46 84 64 C84 84 68 97 50 97 C32 97 16 84 16 64 C16 46 28 22 50 22 Z" fill="url(#pa-kc1)" stroke="#a86808" stroke-width="1.4"/>
    <path d="M20 58 l6 -5 l6 5 l6 -5 M62 53 l6 5 l6 -5 l6 5" fill="none" stroke="#e24a3d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/>
    <rect x="29" y="39" width="42" height="35" rx="7" fill="#178c86" stroke="#0d5c58" stroke-width="1"/>
    <rect x="32.5" y="42.5" width="35" height="28" rx="3" fill="url(#pa-kc2)" stroke="#55664a" stroke-width="1"/>
    <g class="petScreen" fill="#2a3324" data-f="happy">${petDots(PET_FRAMES.happy)}</g>
    <circle cx="37" cy="84.5" r="3.6" fill="#e2483d" stroke="#8f1f17" stroke-width=".8"/><circle cx="50" cy="87" r="3.6" fill="#e2483d" stroke="#8f1f17" stroke-width=".8"/><circle cx="63" cy="84.5" r="3.6" fill="#e2483d" stroke="#8f1f17" stroke-width=".8"/>
    <ellipse cx="35" cy="33" rx="9" ry="3.6" transform="rotate(-40 35 33)" fill="#fff" opacity=".55"/></svg>`,

  // a black fortune ball with a little window
  'fortune-ball': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="pa-fb1" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#5d6170"/><stop offset=".35" stop-color="#1d1f27"/><stop offset="1" stop-color="#040406"/></radialGradient>
      <radialGradient id="pa-fb2" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#2b41a2"/><stop offset="1" stop-color="#090e34"/></radialGradient>
    </defs>
    <ellipse cx="50" cy="92" rx="30" ry="4.5" fill="#000" opacity=".38"/>
    <circle cx="50" cy="50" r="42" fill="url(#pa-fb1)"/>
    <circle cx="56" cy="56" r="19" fill="#0d0d12" stroke="#3c3e49" stroke-width="2"/>
    <circle cx="56" cy="56" r="15.5" fill="url(#pa-fb2)"/>
    <path d="M56 44.5 L67 62.5 L45 62.5 Z" fill="#3f5fd6" stroke="#9db2ff" stroke-width=".8" stroke-linejoin="round"/>
    <text x="56" y="60.3" font-size="9.5" font-weight="900" text-anchor="middle" fill="#eef2ff" font-family="Arial, sans-serif">?</text>
    <path d="M44 44 A17 17 0 0 1 66 43" fill="none" stroke="#fff" stroke-width="1.4" opacity=".3" stroke-linecap="round"/>
    <ellipse cx="33" cy="27" rx="13" ry="6.5" transform="rotate(-35 33 27)" fill="#fff" opacity=".26"/>
    <ellipse cx="29.5" cy="24" rx="4.2" ry="2" transform="rotate(-35 29.5 24)" fill="#fff" opacity=".62"/></svg>`,

  // a toy hoop: a small backboard, an orange rim and a net
  hoop: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="pa-hp1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdfcf8"/><stop offset="1" stop-color="#d4d0c6"/></linearGradient></defs>
    <rect x="13.5" y="10.5" width="76" height="52" rx="4" fill="#000" opacity=".28"/>
    <rect x="12" y="8" width="76" height="52" rx="4" fill="url(#pa-hp1)" stroke="#c81e1e" stroke-width="3.4"/>
    <rect x="35" y="29" width="30" height="23" fill="none" stroke="#c81e1e" stroke-width="2.8"/>
    <rect x="44.5" y="54" width="11" height="8" fill="#8f1414"/>
    <ellipse cx="50" cy="63" rx="21" ry="5.4" fill="none" stroke="#a83a0c" stroke-width="3.4"/>
    <g stroke="#f3efe6" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".95">
      <path d="M30 64.5 L39.5 93 M38.5 67 L43.5 94 M50 68.3 L50 94.5 M61.5 67 L56.5 94 M70 64.5 L60.5 93"/>
      <path d="M32.6 72 Q50 78.5 67.4 72 M35.4 81 Q50 86.5 64.6 81 M38.6 90 Q50 94.5 61.4 90"/>
    </g>
    <path d="M29 63 A21 5.4 0 0 0 71 63" fill="none" stroke="#f0661f" stroke-width="3.4" stroke-linecap="round"/></svg>`,

  // a fistful of rubber bands in three colours, tangled, one stretched over the rest
  'rubber-bands': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="50" cy="80" rx="36" ry="6" fill="#000" opacity=".28"/>
    <g fill="none" stroke-linecap="round">
      <ellipse cx="42" cy="58" rx="24" ry="14" transform="rotate(-14 42 58)" stroke="#7c1a12" stroke-width="7.4"/>
      <ellipse cx="42" cy="58" rx="24" ry="14" transform="rotate(-14 42 58)" stroke="#d23b2f" stroke-width="5"/>
      <ellipse cx="58" cy="55" rx="22" ry="13" transform="rotate(22 58 55)" stroke="#173f80" stroke-width="7.4"/>
      <ellipse cx="58" cy="55" rx="22" ry="13" transform="rotate(22 58 55)" stroke="#2f6fd2" stroke-width="5"/>
      <ellipse cx="50" cy="64" rx="19" ry="10" transform="rotate(4 50 64)" stroke="#8a6410" stroke-width="7.4"/>
      <ellipse cx="50" cy="64" rx="19" ry="10" transform="rotate(4 50 64)" stroke="#e0b020" stroke-width="5"/>
      <path d="M14 44 Q50 26 86 40" stroke="#1f6b2e" stroke-width="6.6"/>
      <path d="M14 44 Q50 26 86 40" stroke="#3fae55" stroke-width="4.2"/>
      <path d="M20 41 Q50 28 80 38" stroke="#fff" stroke-width="1.2" opacity=".45"/>
    </g></svg>`,

  // a roll of grey duct tape, a strip pulled off and curling, the torn end jagged
  'duct-tape': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="pa-dt1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d2cfc7"/><stop offset=".5" stop-color="#a19e96"/><stop offset="1" stop-color="#6f6c66"/></linearGradient>
      <radialGradient id="pa-dt2" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#3b2a18"/><stop offset=".62" stop-color="#9c7a4c"/><stop offset="1" stop-color="#c9a46e"/></radialGradient>
    </defs>
    <ellipse cx="46" cy="82" rx="34" ry="6" fill="#000" opacity=".3"/>
    <path d="M62 66 L90 74 L86 80 L91 84 L84 88 L58 79 Z" fill="url(#pa-dt1)" stroke="#5c5a55" stroke-width=".8"/>
    <circle cx="44" cy="50" r="31" fill="url(#pa-dt1)" stroke="#5c5a55" stroke-width="1"/>
    <circle cx="44" cy="50" r="31" fill="none" stroke="#fff" stroke-width="1" opacity=".25" stroke-dasharray="2 3"/>
    <circle cx="44" cy="50" r="15" fill="url(#pa-dt2)"/>
    <circle cx="44" cy="50" r="9" fill="#1d150d"/>
    <path d="M18 34 A31 31 0 0 1 40 19" fill="none" stroke="#fff" stroke-width="2.4" opacity=".5" stroke-linecap="round"/></svg>`,
};

// One copy of a drawing, ready to put in the page ('' if that prize has none). Every copy gets its own gradient names:
// the same drawing is on the page several times (the desk, the backpack, the catalogue), and a gradient that sits in a
// hidden copy would blank the others.
let copies = 0;
export function prizeArt(id) { return PRIZE_ART[id] ? PRIZE_ART[id].replaceAll('pa-', `pa${++copies}-`) : ''; }

// the markup for one prize where there is room for a picture: its real picture, else its drawing, else its emoji
export function prizeArtHtml(it, esc = (s) => s) {
  if (it.picture) return `<img src="assets/img/${esc(it.picture)}" alt="" draggable="false">`;
  if (PRIZE_ART[it.id]) return prizeArt(it.id);
  return `<span class="ico">${esc(it.icon || '?')}</span>`;
}
