// UI review: steps the game through every screen state and saves a screenshot of each, at desktop size, at phone
// landscape size and at three phone sizes held upright.
//
//   node tools/ui-review.mjs after            writes ../ui-review/after/<state>-<size>.jpg for every size below
//   node tools/ui-review.mjs before bottle-ready,shooting-round     only those states
//   node tools/ui-review.mjs after --sizes=portrait,portrait-small  only those sizes
//   node tools/ui-review.mjs compare          writes ../ui-review/compare/<state>.jpg: before and after, side by side
//   node tools/ui-review.mjs compare pre-portrait after             two other folders to compare
//
// The Debug folder's "UI review: screenshot every screen state" button runs the first form (through serve.js).
// It needs Edge or Chrome on this machine and downloads nothing. It runs a hidden browser window with a throwaway
// profile, so it never touches your own save, and starts a game server of its own on a spare port.
// The states themselves are in js/main.js (UI_STATES, PDA.debug.uiState): add one there and it is pictured here.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const GAME = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const OUT = resolve(GAME, '..', 'ui-review');
export const SIZES = {
  desktop: { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false, query: '' },
  phone: { width: 844, height: 390, deviceScaleFactor: 2, mobile: true, query: '?phone' },
  // a phone held upright: a usual one, a big one and a small one
  portrait: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true, query: '?phone' },
  'portrait-big': { width: 430, height: 932, deviceScaleFactor: 2, mobile: true, query: '?phone' },
  'portrait-small': { width: 375, height: 667, deviceScaleFactor: 2, mobile: true, query: '?phone' },
};
const UPRIGHT = ['portrait', 'portrait-big', 'portrait-small'];
const SIZE_END = new RegExp(`-(${Object.keys(SIZES).join('|')})\\.jpg$`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findBrowser() {
  const env = process.env, list = [
    env.PDA_BROWSER,
    `${env['ProgramFiles(x86)']}\\Microsoft\\Edge\\Application\\msedge.exe`, `${env.ProgramFiles}\\Microsoft\\Edge\\Application\\msedge.exe`,
    `${env.ProgramFiles}\\Google\\Chrome\\Application\\chrome.exe`, `${env['ProgramFiles(x86)']}\\Google\\Chrome\\Application\\chrome.exe`,
    `${env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
  ];
  const hit = list.find((p) => p && existsSync(p));
  if (!hit) throw new Error('No Edge or Chrome found. Set PDA_BROWSER to the path of one.');
  return hit;
}

// A hidden browser and one page in it, driven over the DevTools protocol.
export async function launch() {
  const profile = mkdtempSync(join(tmpdir(), 'pda-ui-review-'));
  const proc = spawn(findBrowser(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
  let port = 0;
  for (let i = 0; i < 100 && !port; i++) {
    await sleep(100);
    try { port = Number(readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]); } catch { /* not up yet */ }
  }
  if (!port) { proc.kill(); throw new Error('The browser did not start.'); }
  let target = null;
  for (let i = 0; i < 50 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch { /* not yet */ }
    if (!target) await sleep(100);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('Could not reach the browser.')); });
  let id = 0; const waiting = new Map(), errors = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && waiting.has(m.id)) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'error');
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
  };
  const send = (method, params = {}) => new Promise((res, rej) => { waiting.set(++id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  const page = {
    send, errors,
    async size(s) {
      await send('Emulation.setDeviceMetricsOverride', { width: s.width, height: s.height, deviceScaleFactor: s.deviceScaleFactor, mobile: s.mobile });
      await send('Emulation.setTouchEmulationEnabled', { enabled: !!s.mobile, maxTouchPoints: 5 });
    },
    async goto(url) { await send('Page.navigate', { url }); },
    // run a script in the page; a promise it returns is waited for
    async run(expression, timeout = 60000) {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true, timeout });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async until(expression, ms = 30000) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) { try { if (await page.run(expression)) return true; } catch { /* page is still loading */ } await sleep(150); }
      return false;
    },
    async click(x, y) {
      for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    },
    async shot(file, quality = 88) {
      const r = await send('Page.captureScreenshot', { format: /\.png$/.test(file) ? 'png' : 'jpeg', quality });
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(r.data, 'base64'));
    },
    async close() {
      try { await send('Browser.close'); } catch { /* already gone */ }
      await sleep(300); try { proc.kill(); } catch { /* gone */ }
      for (let i = 0; i < 5; i++) { try { rmSync(profile, { recursive: true, force: true }); break; } catch { await sleep(300); } }
    },
  };
  return page;
}

// A game server of its own, in debug mode, on a spare port (serve.js moves up a port when one is taken).
export async function serve() {
  const proc = spawn(process.execPath, [join(GAME, 'serve.js'), '--no-open', '--debug'], { cwd: GAME, env: { ...process.env, PORT: process.env.PDA_PORT || '5190' }, stdio: ['ignore', 'pipe', 'ignore'] });
  let out = '';
  proc.stdout.on('data', (d) => { out += d; });
  for (let i = 0; i < 100; i++) {
    const m = out.match(/https?:\/\/(?:localhost|127\.0\.0\.1):(\d+)/);
    if (m) return { url: `http://127.0.0.1:${m[1]}/`, stop: () => proc.kill() };
    await sleep(100);
  }
  proc.kill(); throw new Error('The game server did not start.');
}

// Load the game at one size and wait until a bottle is ready on the desk.
export async function openGame(page, base, size) {
  await page.size(size);
  await page.goto(base + size.query);
  if (!await page.until('!!(window.PDA && PDA.debug && PDA.debug.uiState)', 40000)) throw new Error('The game did not load.');
  await page.run('PDA.debug.uiSeed()');
}

async function capture(dir, only, boxes = false, sizes = null) {
  const server = await serve(), page = await launch(), done = [], failed = [], overlaps = [];
  try {
    for (const [name, size] of Object.entries(SIZES)) {
      if (sizes && !sizes.includes(name)) continue;
      await openGame(page, server.url, size);
      const states = await page.run('PDA.debug.uiStates()');
      for (const st of states) {
        if (only && !only.includes(st)) continue;
        try {
          await openGame(page, server.url, size);     // each state from a fresh page, so none leans on the one before
          const note = await page.run(`PDA.debug.uiState(${JSON.stringify(st)})`, 90000);
          await sleep(250);
          // what the layout boxes would outline in red here (Tab > Screen layout > Show the boxes)
          const ov = await page.run('PDA.debug.uiOverlaps ? PDA.debug.uiOverlaps() : []').catch(() => []);
          if (ov && ov.length) overlaps.push(`${st} (${name}): ${ov.join('; ')}`);
          if (boxes) { await page.run('PDA.debug.uiBoxes && PDA.debug.uiBoxes(true)'); await sleep(120); }
          await page.shot(join(OUT, dir, `${st}-${name}.jpg`));
          done.push(`${st}-${name}`);
          if (note) console.log(`  ${st} (${name}): ${note}`);
        } catch (e) {
          failed.push(`${st}-${name}: ${String(e.message).split('\n')[0]}`);
        }
      }
    }
  } finally { await page.close(); server.stop(); }
  console.log(`Saved ${done.length} screenshots in ${join(OUT, dir)}`);
  if (!only) writeFileSync(join(OUT, dir, 'overlaps.txt'), overlaps.length ? overlaps.join('\n') + '\n' : 'No overlaps.\n');
  console.log(overlaps.length ? 'Overlaps:\n  ' + overlaps.join('\n  ') : 'No overlaps.');
  if (failed.length) console.log('Could not picture:\n  ' + failed.join('\n  '));
  if (page.errors.length) console.log('Errors the page logged:\n  ' + [...new Set(page.errors)].slice(0, 12).join('\n  '));
  return { done, failed, overlaps };
}

// Before and after, side by side, one picture for each state: desktop on top, phone underneath.
async function compare(A = 'before', B = 'after') {
  const a = join(OUT, A), b = join(OUT, B), out = join(OUT, 'compare');
  const states = [...new Set(readdirSync(b).filter((f) => SIZE_END.test(f)).map((f) => f.replace(SIZE_END, '')))];
  const page = await launch();
  const html = join(OUT, 'compare', '_page.html');
  mkdirSync(out, { recursive: true });
  try {
    await page.size({ width: 1960, height: 1400, deviceScaleFactor: 1, mobile: false });
    for (const st of states) {
      const img = (d, s) => existsSync(join(d, `${st}-${s}.jpg`)) ? `<img src="${pathToFileURL(join(d, `${st}-${s}.jpg`))}">` : '<div class="none">no picture</div>';
      writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>
        body{margin:0;background:#1b1714;color:#f3e7c9;font:600 22px/1.2 system-ui,sans-serif;width:1960px;height:1400px;overflow:hidden}
        h1{font-size:26px;margin:0;padding:12px 20px 4px;letter-spacing:.04em} .row{display:flex;gap:20px;padding:0 20px}
        .col{flex:1;min-width:0} .k{font-size:17px;opacity:.75;padding:6px 0 4px;letter-spacing:.08em} img{display:block;width:100%;border:1px solid #5a4c3e}
        .ph img{width:74%} .none{height:200px;display:grid;place-items:center;border:1px dashed #5a4c3e;opacity:.6}
        .up{display:flex;gap:14px;padding:0 20px} .up .col{flex:0 0 auto} .up .col img{height:330px;width:auto} .up .none{height:330px;width:150px}</style>
        <h1>${st.replace(/-/g, ' ').toUpperCase()}</h1>
        <div class="row"><div class="col"><div class="k">BEFORE, DESKTOP</div>${img(a, 'desktop')}</div><div class="col"><div class="k">AFTER, DESKTOP</div>${img(b, 'desktop')}</div></div>
        <div class="row ph"><div class="col"><div class="k">BEFORE, PHONE</div>${img(a, 'phone')}</div><div class="col"><div class="k">AFTER, PHONE</div>${img(b, 'phone')}</div></div>`
        + (UPRIGHT.some((s) => existsSync(join(b, `${st}-${s}.jpg`))) ? `<div class="up">${UPRIGHT.map((s) => `<div class="col"><div class="k">BEFORE, ${s.toUpperCase()}</div>${img(a, s)}</div><div class="col"><div class="k">AFTER, ${s.toUpperCase()}</div>${img(b, s)}</div>`).join('')}</div>` : ''));
      await page.goto(String(pathToFileURL(html)));
      await page.until('[...document.images].every((i) => i.complete)', 8000);
      await sleep(150);
      await page.shot(join(out, `${st}.jpg`), 86);
    }
  } finally { await page.close(); try { rmSync(html); } catch { /* fine */ } }
  // ...and one page with all of them, to scroll through in a browser: ui-review/compare.html
  const upright = (st) => UPRIGHT.some((s) => existsSync(join(b, `${st}-${s}.jpg`))) ? `<div class="up">${UPRIGHT.map((s) => `<div><div class="k">BEFORE, ${s.toUpperCase()}</div>${pic(A, st, s)}</div><div><div class="k">AFTER, ${s.toUpperCase()}</div>${pic(B, st, s)}</div>`).join('')}</div>` : '';
  const pic = (d, st, s) => existsSync(join(OUT, d, `${st}-${s}.jpg`)) ? `<a href="${d}/${st}-${s}.jpg"><img loading="lazy" src="${d}/${st}-${s}.jpg"></a>` : '<div class="none">no picture</div>';
  writeFileSync(join(OUT, 'compare.html'), `<!doctype html><meta charset="utf-8"><title>UI review: before and after</title><style>
    body{margin:0 0 60px;background:#1b1714;color:#f3e7c9;font:600 16px/1.3 system-ui,sans-serif} h1{margin:0;padding:18px 24px 0;font-size:26px}
    h2{margin:34px 24px 6px;font-size:22px;letter-spacing:.04em;border-top:1px solid #5a4c3e;padding-top:18px} p{margin:6px 24px;opacity:.8;font-weight:400}
    .row{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:0 24px 10px} .k{font-size:13px;opacity:.7;letter-spacing:.08em;padding:6px 0 3px}
    img{display:block;width:100%;border:1px solid #5a4c3e} .none{height:160px;display:grid;place-items:center;border:1px dashed #5a4c3e;opacity:.6}
    .up{display:grid;grid-template-columns:repeat(6,1fr);gap:12px;padding:0 24px 10px}</style>
    <h1>UI review: before and after</h1><p>Each state at desktop size (1920 by 1080), at phone landscape size (844 by 390) and on phones held upright (390 by 844, 430 by 932 and 375 by 667): ${A} against ${B}. Click a picture for the full-size one.</p>
    ${states.map((st) => `<h2>${st.replace(/-/g, ' ').toUpperCase()}</h2>
    <div class="row"><div><div class="k">BEFORE, DESKTOP</div>${pic(A, st, 'desktop')}</div><div><div class="k">AFTER, DESKTOP</div>${pic(B, st, 'desktop')}</div></div>
    <div class="row"><div><div class="k">BEFORE, PHONE</div>${pic(A, st, 'phone')}</div><div><div class="k">AFTER, PHONE</div>${pic(B, st, 'phone')}</div></div>${upright(st)}`).join('')}`);
  console.log(`Saved ${states.length} comparisons in ${out}, and ${join(OUT, 'compare.html')}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = (process.argv[2] || 'after').replace(/[^a-z0-9_-]/gi, '') || 'after';
  const boxes = process.argv.includes('--boxes');
  const sizesArg = process.argv.find((a) => a.startsWith('--sizes='))?.slice(8).split(',') || null;
  const rest = process.argv.slice(3).filter((a) => !a.startsWith('--'));
  if (dir === 'before' && existsSync(join(OUT, 'before')) && !process.argv.includes('--force')) { console.error('ui-review/before is the set from before the layout pass: it is kept. (--force to overwrite it.)'); process.exit(1); }
  (dir === 'compare' ? compare(rest[0] || 'before', rest[1] || 'after') : capture(dir, rest[0] ? rest[0].split(',') : null, boxes, sizesArg)).then(() => process.exit(0), (e) => { console.error(String(e.message || e)); process.exit(1); });
}
