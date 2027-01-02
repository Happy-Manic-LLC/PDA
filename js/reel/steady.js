// REEL MODE, inside the take (go-kart-test.html?reel=take, never in normal play). It loads before the game and takes three things away from it,
// so that the same scene comes out the same every time, on a fast computer and on a slow one:
//   the clock    once armed, time only moves when a step is asked for: 1/60 of a second each. Timers wait for that clock too.
//   chance       every file draws its own numbers from a seed, fresh each step. What the sound does with its own never reaches the driving.
//   the save     an empty one in memory. Yours is not read and not written.
// And it stands between the game and the loudspeaker, so that what you would hear can be written down (reel.js does that).
(() => {
  const real = { now: performance.now.bind(performance), date: Date.now.bind(Date), set: window.setTimeout.bind(window), clear: window.clearTimeout.bind(window), every: window.setInterval.bind(window), halt: window.clearInterval.bind(window), fetch: window.fetch.bind(window) };
  const S = window.STEADY = { armed: false, n: 0, t: 0, seed: 1, real, busy: 0, quiet: real.now(), ctx: null, gate: null, tap: null };
  const touch = () => { S.quiet = real.now(); };

  // ---------------------------------------------------------------- the save
  const box = new Map(), store = { getItem: (k) => (box.has(String(k)) ? box.get(String(k)) : null), setItem(k, v) { box.set(String(k), String(v)); }, removeItem(k) { box.delete(String(k)); }, clear() { box.clear(); }, key: (i) => [...box.keys()][i] ?? null, get length() { return box.size; } };
  Object.defineProperty(window, 'localStorage', { configurable: true, get: () => store });
  // (somebody who has been through the door before, has been told everything once, and has the song switched off)
  box.set('pda.split', '1'); box.set('pda.game', 'truck'); box.set('pda.truck', JSON.stringify({ gold: [], best: 0, runs: 0, home: 0, said: { reverse: true }, hill: 0, opened: 1, truck: 'flip', worked: 1, knows: { pad: 1 } })); box.set('pda.truck.prefs', JSON.stringify({ music: 0, tape: false, radio: false, craneSeen: true, plowSeen: true, restSeen: true }));

  // ---------------------------------------------------------------- chance
  const hash = (s, h = 2166136261) => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }, mix = (a) => { a = Math.imul(a ^ (a >>> 16), 2246822507); a = Math.imul(a ^ (a >>> 13), 3266489909); return (a ^ (a >>> 16)) >>> 0; };
  const own = new Map(), sites = (e, list) => list;
  function asker(skip) { const p = Error.prepareStackTrace, l = Error.stackTraceLimit, o = {}; Error.prepareStackTrace = sites; Error.stackTraceLimit = 1; let f = ''; try { Error.captureStackTrace(o, skip); f = o.stack?.[0]?.getFileName?.() || ''; } catch { /* another browser: they all share one */ } Error.prepareStackTrace = p; Error.stackTraceLimit = l; return f; }
  const names = new Map();          // (the same words in the same order: the address of a file without its server)
  function random() {
    const f = asker(random); let q = own.get(f); if (!q) { let n = names.get(f); if (n === undefined) names.set(f, n = hash(f.replace(/^[a-z]+:\/\/[^/]+/, '').replace(/[?#].*$/, ''))); own.set(f, q = { n, a: 0, at: -1 }); }
    if (q.at !== S.n) { q.at = S.n; q.a = mix(q.n ^ Math.imul(S.seed + 1, 2654435761) ^ mix(S.n + 1)); }
    q.a = (q.a + 0x6D2B79F5) | 0; let t = Math.imul(q.a ^ (q.a >>> 15), 1 | q.a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  Math.random = random;

  // the picture is drawn half as big again as the film and made smaller, whatever the screen it is filmed on is like
  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => 1.5 });

  // ---------------------------------------------------------------- the clock, and everything that waits for one
  const AT = 600000, DAY = 1750000000000, wait = [], slow = new Map(); let id = 1e9;
  performance.now = () => (S.armed ? S.t : real.now()); Date.now = () => (S.armed ? DAY + S.t : real.date());
  window.setTimeout = (fn, ms = 0, ...a) => { if (typeof fn !== 'function') return 0; if (S.armed) { wait.push({ id: ++id, at: S.t + Math.max(0, +ms || 0), fn, a }); return id; } const short = !(ms > 4000); if (short) { S.busy++; touch(); } const n = real.set(() => { if (slow.delete(n) && short) { S.busy--; touch(); } fn(...a); }, ms); slow.set(n, short); return n; };
  window.clearTimeout = (n) => { if (n > 1e9) { const i = wait.findIndex((q) => q.id === n); if (i >= 0) wait.splice(i, 1); return; } if (slow.get(n)) { S.busy--; touch(); } slow.delete(n); real.clear(n); };
  window.requestAnimationFrame = () => 0; window.cancelAnimationFrame = () => {};          // (nobody draws but the reel)
  window.fetch = (...a) => { S.busy++; touch(); return real.fetch(...a).finally(() => { S.busy--; touch(); }); };
  navigator.getGamepads = () => [];
  for (const n of ['keydown', 'keyup', 'pointerdown', 'pointermove', 'pointerup', 'mousemove', 'wheel', 'touchstart', 'contextmenu']) window.addEventListener(n, (e) => e.stopImmediatePropagation(), true);          // (a hand on the mouse is not in the script)
  S.arm = (seed) => { S.seed = seed; S.armed = true; S.n = 0; S.t = AT; };
  S.step = () => { S.n++; S.t = AT + S.n * 1000 / 60; for (let k = 0; k < 400; k++) { let b = -1; for (let i = 0; i < wait.length; i++) if (wait[i].at <= S.t && (b < 0 || wait[i].at < wait[b].at)) b = i; if (b < 0) break; const [q] = wait.splice(b, 1); try { q.fn(...q.a); } catch (e) { console.warn('reel timer:', e.message); } } };

  // ---------------------------------------------------------------- the loudspeaker
  const join = AudioNode.prototype.connect, part = AudioNode.prototype.disconnect, door = (to) => (to instanceof AudioDestinationNode && to.context === S.ctx ? S.tap : null);
  const secs = +(new URLSearchParams(location.search).get('sound') || 0), stand = (c) => { if (S.ctx) return; S.ctx = c; S.tap = c.createGain(); S.gate = c.createGain(); S.gate.gain.value = 0; join.call(S.tap, S.gate); join.call(S.gate, c.destination); };
  // (to be written down, it is not played at all: the browser works it out a piece at a time and waits at every step, as the picture does. So it cannot be late,
  // it is the same every time, and nobody has to be quiet while it is done. The game is told that it is playing)
  if (secs) { const Off = window.OfflineAudioContext; window.AudioContext = class extends Off { constructor() { super(2, Math.ceil(secs * 48000), 48000); Object.defineProperty(this, 'state', { get: () => 'running' }); stand(this); } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); } };
    S.write = (at, step) => { const c = S.ctx, wait = (t) => Off.prototype.suspend.call(c, t), next = (n) => { if (at(n) === null) return; wait(at(n)).then(async () => { await step(n); next(n + 1); Off.prototype.resume.call(c); }); }; next(0); return c.startRendering(); }; }
  else { const Ctx = window.AudioContext; window.AudioContext = class extends Ctx { constructor(o) { super(o); stand(this); } }; }
  { const P = BaseAudioContext.prototype, dec = P.decodeAudioData; P.decodeAudioData = function (...q) { S.busy++; touch(); return dec.apply(this, q).finally(() => { S.busy--; touch(); }); }; }
  AudioNode.prototype.connect = function (to, ...a) { const q = door(to); if (!q) return join.call(this, to, ...a); join.call(this, q); return to; };
  AudioNode.prototype.disconnect = function (to, ...a) { const q = to && door(to); return q ? part.call(this, q) : to === undefined ? part.call(this) : part.call(this, to, ...a); };
})();
