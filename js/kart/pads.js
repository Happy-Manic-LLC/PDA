// Go-kart test: a game controller, for I MUST MONSTER TRUCK! Reads whatever is plugged in, whatever order its buttons come in, and says what you are asking for:
// so much gas, this much steering, the thing in front of you. Which button does what, and how lively the sticks are, is yours to change and is kept in this
// browser (padpage.js has the page for it). The buttons go by where they are, in Xbox names: a is the lowest one, whatever is written on it.
// It also shakes: short knocks from all over the game (pads.knock) on top of what goes on all the time (the engine, the blade, the wind).
import { onSwitch, read, write } from './store.js';

const KEY = 'pda.kart.pad', clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const BTN = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'ls', 'rs', 'up', 'down', 'left', 'right'];
// what each thing is on, to begin with
export const MAP = { gas: 'rt', brake: 'lt', turbo: 'a', horn: 'b', use: 'x', gear: 'y', toss: 'lb', view: 'rb', gigs: 'up', soda: 'down', radio: 'left', anchor: 'right', menu: 'start', map: 'back', center: 'rs', hand: 'ls' };
const PLAIN = { steer: 1, look: 1, invert: false, dead: 0.12, shake: 0.7 }, RANGE = { steer: [0.4, 2], look: [0.3, 2.5], dead: [0.03, 0.4], shake: [0, 1] };
export const set = { ...PLAIN, map: { ...MAP } };
const load = onSwitch(() => { Object.assign(set, PLAIN, { map: { ...MAP } }); try { const p = JSON.parse(read(KEY) || '{}') || {}; for (const k in PLAIN) if (typeof p[k] === typeof PLAIN[k] && (!RANGE[k] || (p[k] >= RANGE[k][0] && p[k] <= RANGE[k][1]))) set[k] = p[k]; const m = p.map; if (m && typeof m === 'object' && Object.keys(MAP).every((k) => BTN.includes(m[k])) && new Set(Object.keys(MAP).map((k) => m[k])).size === BTN.length) for (const k in MAP) set.map[k] = m[k]; } catch { /* private mode */ } }); load();
const keep = () => { try { write(KEY, JSON.stringify(set)); } catch { /* private mode */ } };

// who is driving just now: keys, pad or touch, whichever was touched last. Anything that names a button asks here, and is told when it changes
export const hands = { by: 'keys', kind: 'xbox', list: new Set(), on(fn) { this.list.add(fn); return fn; }, set(by, kind = this.kind) { if (by === this.by && kind === this.kind) return; this.by = by; this.kind = kind; document.documentElement.classList.toggle('pad', by === 'pad'); document.documentElement.dataset.pad = kind; for (const fn of this.list) { try { fn(by, kind); } catch (e) { console.warn('hands:', e.message); } } } };

// ---------------------------------------------------------------- what is plugged in
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0), SONY = /054c|sony|playstation|dual ?(shock|sense)|^wireless controller/i;
const low = new Map();          // (an axis that has been all the way down while nobody touched it is a trigger)
// one of them, in our order. (standard = the browser knows it. If not: by the looks of it, and never a crash)
export function shape(p) {
  const ax = (i) => num(p.axes?.[i]), bt = (i) => { const q = p.buttons?.[i]; return typeof q === 'number' ? num(q) : q ? num(q.value) || (q.pressed ? 1 : 0) : 0; }, id = String(p.id || ''), n = p.axes?.length || 0, kind = SONY.test(id) ? 'ps' : 'xbox', v = {};
  const put = (order) => order.forEach((b, i) => { if (b) v[b] = Math.max(v[b] || 0, bt(i)); }); for (const b of BTN) v[b] = 0;
  if (p.mapping === 'standard') { put(BTN); return { id, kind, v, lx: ax(0), ly: ax(1), rx: ax(2), ry: ax(3) }; }
  // (Sony's own order, as it comes over the wire: square, cross, circle, triangle, and the triggers on both an axis and a button)
  const raw = kind === 'ps' && n >= 6; put(raw ? ['x', 'a', 'b', 'y', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'ls', 'rs'] : BTN);
  const seen = low.get(id) || low.set(id, new Set()).get(id); for (let i = 2; i < Math.min(n, 6); i++) if (ax(i) <= -0.98) seen.add(i);
  const trig = raw ? [3, 4] : n >= 6 ? (seen.has(2) && seen.has(5) ? [2, 5] : seen.has(4) && seen.has(5) ? [4, 5] : seen.has(3) && seen.has(4) ? [3, 4] : []) : [];
  if (trig.length) for (const [i, b] of [[trig[0], 'lt'], [trig[1], 'rt']]) if (seen.has(i)) v[b] = Math.max(v[b], clamp((ax(i) + 1) / 2));
  const rest = [2, 3, 4, 5].filter((i) => i < n && !trig.includes(i)), rx = rest.length ? ax(rest[0]) : 0, ry = rest.length > 1 ? ax(rest[1]) : 0;
  // (the cross may be one axis that goes round in eighths, and points nowhere when nobody is on it; or two of them)
  const hat = (i) => { const h = ax(i); if (h < -1.05 || h > 1.05 || (h === 0 && n >= 10)) return; const k = Math.round((h + 1) * 3.5); if (k === 7 || k === 0 || k === 1) v.up = 1; if (k >= 1 && k <= 3) v.right = 1; if (k >= 3 && k <= 5) v.down = 1; if (k >= 5 && k <= 7) v.left = 1; };
  if (n >= 10) hat(9); else if (n === 8) { if (ax(6) < -0.5) v.left = 1; if (ax(6) > 0.5) v.right = 1; if (ax(7) < -0.5) v.up = 1; if (ax(7) > 0.5) v.down = 1; }
  return { id, kind, v, lx: ax(0), ly: ax(1), rx, ry };
}
const list = () => { try { return [...(navigator.getGamepads?.() || [])].filter((p) => p && p.connected !== false); } catch { return []; } };

// ---------------------------------------------------------------- what it is doing
// v = how far each button is in, down = it is, hit = it has just gone in, up = it has just come out. held = for how long
const none = () => Object.fromEntries(BTN.map((b) => [b, 0])), dead = (x, y, d) => { const l = Math.hypot(x, y); if (l < d) return [0, 0]; const k = Math.min(1, (l - d) / (0.97 - d)) / l; return [x * k, y * k]; };
export const pads = {
  on: false, id: '', index: -1, wasHeld: 0, v: none(), down: {}, hit: {}, up: {}, held: none(), lx: 0, ly: 0, rx: 0, ry: 0, used: false, kind: 'xbox', eat: new Set(), lost: false, steer: 0, last: null,
  // (everything that is down now does nothing until it has been let go: what put a page away must not also blow the horn)
  swallow() { for (const b of BTN) if (this.down[b]) { this.eat.add(b); this.down[b] = false; this.v[b] = 0; } this.hit = {}; this.up = {}; },
  poll(dt) {
    const l = list(); let P = null, best = -1; for (const p of l) { const q = shape(p), busy = Math.max(Math.abs(q.lx), Math.abs(q.ly), Math.abs(q.rx), Math.abs(q.ry)) > 0.45 || BTN.some((b) => q.v[b] > 0.35), k = (busy ? 2 : 0) + (p.index === this.index ? 1 : 0); q.index = p.index; q.raw = p; q.busy = busy; if (k > best) { best = k; P = q; } }
    const was = this.on; this.on = !!P; if (!P) { if (was) { this.v = none(); this.down = {}; this.hit = {}; this.up = {}; this.held = none(); this.lx = this.ly = this.rx = this.ry = this.steer = 0; this.eat.clear(); this.index = -1; this.last = null; on.gone?.(); } this.used = false; return this; }
    // (a stick at rest may sit a little way off for good: so long as it does not move, nobody is touching it)
    const L = this.last, moved = !L || L.index !== P.index ? P.busy && BTN.some((b) => P.v[b] > 0.35) : Math.max(Math.abs(P.lx - L.lx), Math.abs(P.ly - L.ly), Math.abs(P.rx - L.rx), Math.abs(P.ry - L.ry)) > 0.06 || BTN.some((b) => Math.abs(P.v[b] - L.v[b]) > 0.06); this.used = P.busy && (moved || hands.by === 'pad'); this.fresh = P.busy && moved;
    if (!was || this.index !== P.index) { this.index = P.index; this.id = P.id; this.kind = P.kind; if (!was) on.here?.(P); } this.raw = P.raw; this.last = P;
    const hit = {}, up = {}, down = {}; for (const b of BTN) { let v = P.v[b]; const d = v > (this.down[b] || this.eat.has(b) ? 0.3 : 0.5); if (this.eat.has(b)) { if (d) v = 0; else this.eat.delete(b); } const q = d && !this.eat.has(b); if (q && !this.down[b]) hit[b] = true; if (!q && this.down[b]) { up[b] = true; this.wasHeld = this.held[b]; } down[b] = q; this.held[b] = q ? (this.down[b] ? this.held[b] + dt : 0) : 0; this.v[b] = v < 0.04 ? 0 : v; }
    this.hit = hit; this.up = up; this.down = down; [this.lx, this.ly] = dead(P.lx, P.ly, set.dead); [this.rx, this.ry] = dead(P.rx, P.ry, Math.max(0.1, set.dead));
    if (this.fresh || (this.used && hands.by === 'pad')) { if (hands.by !== 'pad' || hands.kind !== P.kind) hands.set('pad', P.kind); } return this;
  },
  // by what it does, not by where it is
  is(act) { return !!this.down[set.map[act]]; }, far(act) { return this.v[set.map[act]] || 0; }, tap(act) { return !!this.hit[set.map[act]]; }, off(act) { return !!this.up[set.map[act]]; }, long(act) { return this.held[set.map[act]] || 0; },
  // the wheel: gentle in the middle, all of it at the edge, a little less of it the faster you go, and never there all at once
  wheel(dt, speed, air) { const x = this.lx, m = Math.abs(x), to = Math.sign(x) * (0.42 * m + 0.58 * m ** 2.7) * (air ? 1 : 1 - 0.38 * sst(10, 27, speed)), r = (Math.abs(to) < Math.abs(this.steer) || to * this.steer < 0 ? 9 : 5.2 * (1 - 0.35 * sst(10, 27, speed))) * set.steer * dt; this.steer += clamp(to - this.steer, -r, r); return this.steer; },
  // ---- shaking. knock = one, now; hum = what goes on all the time: [deep, fine], 0 to 1
  knocks: [], hum: [0, 0], due: 0, shook: 0, can: null,
  knock(v, ms) { if (!this.on || hands.by !== 'pad' || !(set.shake > 0) || !(v > 0)) return; this.knocks.push({ v: clamp(v), t: ms / 1000, fine: false }); if (this.knocks.length > 8) this.knocks.shift(); this.due = 0; }, tick(v = 0.35) { if (!this.on || hands.by !== 'pad' || !(set.shake > 0)) return; this.knocks.push({ v, t: 0.06, fine: true }); this.due = 0; },
  shake(dt) { let a = this.hum[0], b = this.hum[1]; for (const k of this.knocks) { if (k.fine) b = Math.max(b, k.v); else { a = Math.max(a, k.v); b = Math.max(b, k.v * 0.6); } k.t -= dt; } this.knocks = this.knocks.filter((k) => k.t > 0); if ((this.due -= dt) > 0) return; this.due = 0.1; a = clamp(a * set.shake); b = clamp(b * set.shake); const quiet = a < 0.01 && b < 0.01; if (quiet && !this.shook) return; this.shook = !quiet; buzz(this.raw, a, b, quiet ? 0 : 150); },
  still() { this.hum[0] = this.hum[1] = 0; this.knocks.length = 0; if (this.shook) { this.shook = false; buzz(this.raw, 0, 0, 0); } },
  // ---- changing it
  swap(a, b) { const m = set.map, k = Object.keys(m), p = k.find((q) => m[q] === a), q = k.find((r) => m[r] === b); if (!p || !q) return; m[p] = b; m[q] = a; keep(); }, put(k, v) { if (!(k in PLAIN)) return; set[k] = RANGE[k] ? clamp(v, ...RANGE[k]) : v; keep(); }, plain() { Object.assign(set, PLAIN, { map: { ...MAP } }); keep(); }, RANGE, set, list,
};
const on = {}; pads.listen = (o) => Object.assign(on, o);
// (not every browser can, and not every controller. Then it does nothing, quietly)
function buzz(p, a, b, ms) { try { const h = p?.vibrationActuator; if (h?.playEffect) { const r = ms ? h.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: a, weakMagnitude: b }) : h.reset?.(); r?.catch?.(() => {}); pads.can = true; } else if (p?.hapticActuators?.[0]?.pulse) { p.hapticActuators[0].pulse(Math.max(a, b), ms || 1)?.catch?.(() => {}); pads.can = true; } else pads.can = false; } catch { pads.can = false; } }
