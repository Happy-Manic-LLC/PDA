// Go-kart test: the few switches in the MENU that are remembered in this browser: the storm's announcer, the minimap and which way up it is,
// and which paint the truck wears. Nothing here is part of the game's progress (that is run.js), so clearing one never touches the other.
const KEY = 'pda.kart.prefs';
export const prefs = { radio: true, minimap: true, north: false, paint: false, look: 1, invert: false, backing: true, tricks: 'normal' };          // look = how fast the camera turns when you look around, invert = pushing up looks down, backing = the dots and the high camera while you back a trailer up, tricks = TRICK DIFFICULTY
try { const p = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in prefs) if (typeof p?.[k] === typeof prefs[k]) prefs[k] = p[k]; if (!(prefs.look > 0.1 && prefs.look < 5)) prefs.look = 1; if (!['easy', 'normal', 'hard'].includes(prefs.tricks)) prefs.tricks = 'normal'; } catch { /* private mode */ }
export function set(k, v) { prefs[k] = v; try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* private mode */ } return v; }
