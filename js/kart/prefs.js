// Go-kart test: the few switches in the MENU that are remembered in this browser: the storm's announcer, the minimap and which way up it is,
// and which paint the truck wears. Nothing here is part of the game's progress (that is run.js), so clearing one never touches the other.
const KEY = 'pda.kart.prefs';
export const prefs = { radio: true, minimap: true, north: false, paint: false };
try { const p = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in prefs) if (typeof p?.[k] === 'boolean') prefs[k] = p[k]; } catch { /* private mode */ }
export function set(k, v) { prefs[k] = v; try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* private mode */ } return v; }
