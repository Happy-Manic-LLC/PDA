// The tester lock. The page opens on the underside of a bottle cap and asks for the code "printed there": the code you
// tell your testers. The right code pops the cap off and loads the game; a wrong one says PLEASE TRY AGAIN.
//
//   config/access.json   who gets in: "on", and a list of codes, each stored as a salted hash (never the code itself)
//   tools/access-code.mjs   sets, adds and removes codes:  node tools/access-code.mjs "YOUR-CODE"
//
// How it behaves:
//   - Codes ignore capitals, spaces and dashes: "fizzy lime 42" and "FIZZY-LIME-42" are the same code.
//   - A browser that got in once is remembered (localStorage "pda.access") until that code is removed from the file.
//   - A link can carry the code: .../?cap=YOUR-CODE lets the tester straight in and then tidies the address.
//   - On your own machine (localhost, 127.0.0.1) the lock is off, so it never gets in the way of work.
//     Add ?lock to the address to see it there:  http://localhost:5173/?lock
//
// What it is not: security. The game is a static site and anyone can read its files, so this keeps out people who
// stumble on the address, not somebody who goes digging. Nothing secret should ever sit behind it.
//
// This file is also imported by the tool (in Node), so everything that touches the page lives inside boot().

const KEY = 'pda.access';
const ROUNDS = 20000;

export const normalize = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// ---- SHA-256, written out so the lock works on any address (the browser's own crypto needs https) ----
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const rotr = (x, n) => (x >>> n) | (x << (32 - n));
const enc = new TextEncoder();

export function sha256(text) {
  const msg = enc.encode(String(text));
  const l = msg.length, n = ((l + 9 + 63) >> 6) << 6;
  const m = new Uint8Array(n); m.set(msg); m[l] = 0x80;
  const dv = new DataView(m.buffer);
  dv.setUint32(n - 8, Math.floor(l / 0x20000000)); dv.setUint32(n - 4, (l << 3) >>> 0);
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2];
      w[i] = w[i - 16] + (rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)) + w[i - 7] + (rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10));
    }
    let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  let out = '';
  for (const v of h) out += v.toString(16).padStart(8, '0');
  return out;
}

// What the file stores for a code: the code salted and hashed many times over, so the file does not give it away
// and guessing it by machine is slow.
export function digest(code, salt, rounds = ROUNDS) {
  let h = sha256(salt + ':' + normalize(code));
  for (let i = 1; i < rounds; i++) h = sha256(h + salt);
  return h;
}
export const DEFAULT_ROUNDS = ROUNDS;

// ---- the page ----

const WRONG = ['PLEASE TRY AGAIN', 'SORRY, NOT A WINNER', 'NOPE. LOOK UNDER THE CAP', 'STILL NOT A WINNER', 'THAT IS NOT IT EITHER'];
const TRIES = 5, COOL = 15;   // this many wrong codes in a row, then a wait of this many seconds

const CSS = `
#gate { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; overflow: hidden; color: #16224a;
  background: radial-gradient(ellipse at 50% 42%, #4a2a16 0%, #24130a 55%, #0d0806 100%);
  font-family: Impact, 'Arial Black', sans-serif; font-size: calc(min(86vmin, 700px) / 40); transition: opacity .7s ease .35s; }
#gate.open { opacity: 0; pointer-events: none; }
#gate .logo { position: absolute; left: 0; right: 0; top: 3.2%; text-align: center; font-size: 2.3em; letter-spacing: .04em; color: #ffcf1a;
  text-shadow: .05em .07em 0 #c8141c, .1em .14em 0 rgba(0,0,0,.55); transform: rotate(-1.5deg); }
#gate .cap { position: relative; width: 36em; height: 36em; margin-top: 1.2em; filter: drop-shadow(0 1.2em 1.2em rgba(0,0,0,.65)); }
#gate .cap svg { position: absolute; inset: 0; width: 100%; height: 100%; }
#gate .cap.no { animation: gateNo .42s; }
#gate .cap.yes { animation: gateYes 1s cubic-bezier(.5,-.2,.8,.6) forwards; }
@keyframes gateNo { 0%, 100% { transform: none; } 20% { transform: translateX(-1em) rotate(-4deg); } 45% { transform: translateX(.9em) rotate(3.5deg); }
  70% { transform: translateX(-.5em) rotate(-2deg); } 88% { transform: translateX(.2em) rotate(1deg); } }
@keyframes gateYes { 0% { transform: none; opacity: 1; } 22% { transform: scale(.94) rotate(-5deg); opacity: 1; }
  100% { transform: translateY(-18em) scale(2.6) rotate(55deg); opacity: 0; } }
#gate form { position: absolute; left: 50%; top: 50%; width: 23em; transform: translate(-50%, -50%) rotate(-3deg); display: flex; flex-direction: column;
  align-items: center; text-align: center; margin: 0; }
#gate .k { padding: .12em .8em .16em; font-family: 'Arial Black', sans-serif; font-size: .82em; letter-spacing: .18em; color: #fff3d6; background: #c8141c; transform: rotate(-2deg); }
#gate .big { margin-top: .22em; font-size: 3.5em; line-height: .92; letter-spacing: .01em; text-shadow: .04em .05em 0 #ffc21a; }
#gate label { margin-top: .5em; font-family: Georgia, 'Times New Roman', serif; font-style: italic; font-weight: 700; font-size: 1em; color: #4a3a2a; }
#gate input { box-sizing: border-box; width: 13.6em; margin-top: .3em; padding: .22em .3em .18em; text-align: center; text-transform: uppercase;
  font-family: Impact, 'Arial Black', sans-serif; font-size: 1.75em; letter-spacing: .14em; color: #16224a; background: #fffaf0;
  border: .1em dashed #c8141c; border-radius: .2em; outline: none; }
#gate input:focus { border-style: solid; box-shadow: 0 0 0 .14em rgba(255,207,26,.75); }
#gate input::placeholder { color: rgba(22,34,74,.28); letter-spacing: .1em; }
#gate button { margin-top: .5em; padding: .22em 1em .26em; cursor: pointer; font-family: Impact, 'Arial Black', sans-serif; font-size: 1.5em; letter-spacing: .03em;
  color: #16224a; background: linear-gradient(#ffd23a, #f4ac10); border: .13em solid #3a1c00; border-radius: .25em; box-shadow: 0 .16em 0 #3a1c00; }
#gate button:hover { filter: brightness(1.07); }
#gate button:active { transform: translateY(.1em); box-shadow: 0 .06em 0 #3a1c00; }
#gate button:disabled { cursor: default; filter: grayscale(.7) brightness(.9); }
#gate .msg { min-height: 1.2em; margin-top: .5em; font-size: 1.25em; letter-spacing: .04em; color: #c8141c; }
#gate .msg.win { font-size: 2em; color: #16224a; text-shadow: .04em .05em 0 #ffc21a; }
/* under a finger: big enough to hit, and print an iPhone does not zoom in on when the box is tapped */
@media (pointer: coarse) { #gate input { font-size: max(1.75em, 16px); min-height: 44px; } #gate button { min-height: 44px; font-size: max(1.5em, 15px); } }
#gate .fine { position: absolute; left: 0; right: 0; bottom: 3%; padding: 0 6%; text-align: center; font-family: Georgia, 'Times New Roman', serif; font-style: italic;
  font-weight: 700; font-size: .95em; color: rgba(255,243,214,.62); }
`;

// The underside of a crown cap: 21 crimps round the edge (a real one has 21 too), a lacquered rim, a pale liner.
function capSvg() {
  const pts = [];
  for (let i = 0; i < 21 * 16; i++) {
    const a = (i / (21 * 16)) * Math.PI * 2, r = 190 + 8 * Math.cos(a * 21);
    pts.push((200 + r * Math.cos(a)).toFixed(1) + ',' + (200 + r * Math.sin(a)).toFixed(1));
  }
  let flutes = '';
  for (let i = 0; i < 21; i++) {
    const a = ((i + 0.5) / 21) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    flutes += `<line x1="${(200 + 166 * c).toFixed(1)}" y1="${(200 + 166 * s).toFixed(1)}" x2="${(200 + 183 * c).toFixed(1)}" y2="${(200 + 183 * s).toFixed(1)}"/>`;
  }
  return `<svg viewBox="0 0 400 400" aria-hidden="true">
    <defs>
      <linearGradient id="gateMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1ece2"/><stop offset=".45" stop-color="#b9b1a3"/><stop offset="1" stop-color="#6f675c"/></linearGradient>
      <radialGradient id="gateRim" cx=".42" cy=".36" r=".75"><stop offset="0" stop-color="#f6d98a"/><stop offset=".7" stop-color="#c9992f"/><stop offset="1" stop-color="#8a6417"/></radialGradient>
      <radialGradient id="gateLiner" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fff8e6"/><stop offset="1" stop-color="#eedcb4"/></radialGradient>
    </defs>
    <polygon points="${pts.join(' ')}" fill="url(#gateMetal)" stroke="#2a1c10" stroke-width="3" stroke-linejoin="round"/>
    <g stroke="rgba(30,18,8,.38)" stroke-width="7" stroke-linecap="round">${flutes}</g>
    <circle cx="200" cy="200" r="168" fill="url(#gateRim)" stroke="#5c400c" stroke-width="2.5"/>
    <circle cx="200" cy="200" r="154" fill="url(#gateLiner)" stroke="rgba(60,40,10,.5)" stroke-width="2"/>
    <circle cx="200" cy="200" r="145" fill="none" stroke="rgba(200,20,28,.55)" stroke-width="1.6" stroke-dasharray="2 5"/>
  </svg>`;
}

const isLocal = () => /^(localhost|127(\.\d+){3}|\[::1\]|.+\.localhost)$/.test(location.hostname);

async function boot() {
  const start = () => import('./main.js');
  let cfg = null;
  try { const r = await fetch('config/access.json', { cache: 'no-store' }); if (r.ok) cfg = await r.json(); } catch { /* no file: no lock */ }
  const codes = (cfg?.codes || []).filter((c) => c && c.hash && c.salt);
  const q = new URLSearchParams(location.search);
  const preview = q.has('lock');
  if (!cfg || cfg.on === false || !codes.length || (isLocal() && !cfg.lockLocal && !preview)) return start();

  const match = (code) => (normalize(code) ? codes.find((c) => digest(code, c.salt, c.rounds || ROUNDS) === c.hash) : null);
  const remember = (c) => { if (cfg.remember !== false) try { localStorage.setItem(KEY, c.hash); } catch { /* private mode */ } };

  if (preview) { try { localStorage.removeItem(KEY); } catch { /* private mode */ } }
  else {
    try { const had = localStorage.getItem(KEY); if (had && codes.some((c) => c.hash === had)) return start(); } catch { /* private mode */ }
  }

  // a link with the code in it:  .../?cap=THE-CODE
  const linked = q.get('cap') ?? q.get('code');
  let stale = false;
  if (linked != null) {
    const ok = match(linked);
    q.delete('cap'); q.delete('code');
    const rest = q.toString();
    try { history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash); } catch { /* fine */ }
    if (ok) { remember(ok); return start(); }
    stale = true;
  }

  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const el = document.createElement('div'); el.id = 'gate';
  el.innerHTML = `
    <div class="logo">PLEASE DRINK AGAIN</div>
    <div class="cap">${capSvg()}
      <form autocomplete="off">
        <div class="k">TESTERS ONLY</div>
        <div class="big">LOOK UNDER<br>YOUR CAP</div>
        <label for="gateCode">Type the code printed there</label>
        <input id="gateCode" type="text" maxlength="32" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="YOUR CODE">
        <button type="submit">CHECK MY CAP ▶</button>
        <div class="msg" role="status" aria-live="polite"></div>
      </form>
    </div>
    <div class="fine">No cap? Ask whoever sent you here. No purchase necessary. Code necessary.</div>`;
  document.body.appendChild(el);
  const cap = el.querySelector('.cap'), form = el.querySelector('form'), input = el.querySelector('input');
  const btn = el.querySelector('button'), msg = el.querySelector('.msg');
  if (stale) msg.textContent = 'THAT LINK IS OUT OF DATE. TYPE THE NEW CODE';
  input.focus();

  let misses = 0, cooling = 0, done = false;
  const shake = () => { cap.classList.remove('no'); void cap.offsetWidth; cap.classList.add('no'); };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (done || cooling) return;
    if (!normalize(input.value)) { msg.textContent = 'TYPE THE CODE FIRST'; shake(); input.focus(); return; }
    const ok = match(input.value);
    if (ok) {
      done = true; remember(ok);
      msg.className = 'msg win'; msg.textContent = 'WINNER! COME ON IN';
      input.disabled = true; btn.disabled = true;
      setTimeout(() => { cap.classList.add('yes'); el.classList.add('open'); }, 650);
      setTimeout(() => { el.remove(); style.remove(); }, 2100);
      start();
      return;
    }
    misses++;
    shake(); input.select();
    if (misses % TRIES) { msg.textContent = WRONG[(misses - 1) % WRONG.length]; return; }
    cooling = COOL; btn.disabled = true; input.disabled = true;
    const tick = () => {
      if (cooling <= 0) { btn.disabled = false; input.disabled = false; msg.textContent = 'ALRIGHT. ONE MORE GO'; input.focus(); return; }
      msg.textContent = `TOO MANY CAPS. WAIT ${cooling}`;
      cooling--; setTimeout(tick, 1000);
    };
    tick();
  });
}

if (typeof document !== 'undefined') boot();
