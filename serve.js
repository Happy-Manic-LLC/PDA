// Please Drink Again: tiny local server (no dependencies).
// Run with:  npm start      (from this folder)
//       or:  node serve.js
//       or:  npm run phone  (node serve.js --lan): also reachable from a phone on the same Wi-Fi, at the address it prints.
//            Only this computer may save anything (tuning, room, art): a phone can play, nothing more.
// Serves the game and lets the debug panel's "Save as defaults" button
// write config/tuning.json. GitHub Pages serves the same files without this.

const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const ROOT = __dirname;
const DEBUG = process.argv.includes('--debug');
let uiReviewBusy = false;
const LAN = process.argv.includes('--lan');
const TUNING = path.join(ROOT, 'config', 'tuning.json');
const ROOM = path.join(ROOT, 'config', 'room.json');
const BOTTLES = path.join(ROOT, 'config', 'bottles.json');
const SRC = path.join(ROOT, '..');   // the project folder with the source art
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.webm': 'audio/webm',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};
const isLocal = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

function send(res, code, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  // (with --lan) everything that writes a file or reads outside the game folder is for this computer only
  if (!isLocal(req) && (req.method !== 'GET' || url.pathname.startsWith('/api/') || url.pathname.startsWith('/_src/') || /(^|\/)\.|\/tools\//.test(decodeURIComponent(url.pathname)))) return send(res, 403, 'Forbidden');

  if (req.method === 'POST' && url.pathname === '/api/save-tuning') {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 2e6) req.destroy(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        if (fs.existsSync(TUNING)) fs.copyFileSync(TUNING, TUNING.replace(/\.json$/, '.backup.json'));
        fs.writeFileSync(TUNING, JSON.stringify(data, null, 2) + '\n');
        console.log('Saved tuning defaults to config/tuning.json');
        send(res, 200, '{"ok":true}', MIME['.json']);
      } catch (e) {
        send(res, 400, String(e));
      }
    });
    return;
  }

  // The room layout editor's Save button writes config/room.json (the old one is kept as room.backup.json).
  if (req.method === 'POST' && url.pathname === '/api/save-room') {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 2e6) req.destroy(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        if (fs.existsSync(ROOM)) fs.copyFileSync(ROOM, ROOM.replace(/\.json$/, '.backup.json'));
        fs.writeFileSync(ROOM, JSON.stringify(data, null, 2) + '\n');
        console.log('Saved the room layout to config/room.json');
        send(res, 200, '{"ok":true}', MIME['.json']);
      } catch (e) {
        send(res, 400, String(e));
      }
    });
    return;
  }

  // The Bottle types folder's Save button writes config/bottles.json (the old one is kept as bottles.backup.json).
  if (req.method === 'POST' && url.pathname === '/api/save-bottles') {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 2e6) req.destroy(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        if (!Array.isArray(data.types) || !data.types.length) throw new Error('no bottle types');
        if (fs.existsSync(BOTTLES)) fs.copyFileSync(BOTTLES, BOTTLES.replace(/\.json$/, '.backup.json'));
        fs.writeFileSync(BOTTLES, JSON.stringify(data, null, 2) + '\n');
        console.log('Saved the bottle types to config/bottles.json');
        send(res, 200, '{"ok":true}', MIME['.json']);
      } catch (e) {
        send(res, 400, String(e));
      }
    });
    return;
  }

  // The go-kart test's Save button (go-kart-test.html) writes config/go-kart.json (the old one is kept as go-kart.backup.json).
  if (req.method === 'POST' && url.pathname === '/api/save-kart') {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 1e5) req.destroy(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body), file = path.join(ROOT, 'config', 'go-kart.json');
        if (!data || typeof data.engine !== 'object') throw new Error('not go-kart settings');
        if (fs.existsSync(file)) fs.copyFileSync(file, file.replace(/\.json$/, '.backup.json'));
        fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
        console.log('Saved the go-kart settings to config/go-kart.json');
        send(res, 200, '{"ok":true}', MIME['.json']);
      } catch (e) {
        send(res, 400, String(e));
      }
    });
    return;
  }

  // Reel mode (reel.html): a finished film goes to captures/reel/. By a plain name only, and only from a page of this server. A GET says that this server can do it.
  if (url.pathname === '/api/save-reel') {
    if (req.method === 'GET') return send(res, 200, '{"ok":true,"folder":"captures/reel"}', MIME['.json']);
    const name = url.searchParams.get('name') || '', from = req.headers['sec-fetch-site'];
    if (req.method !== 'POST' || !/^[a-z0-9][a-z0-9-]{0,60}\.(webm|jpg)$/.test(name) || (from && from !== 'same-origin')) return send(res, 403, 'Forbidden');
    const dir = path.join(ROOT, 'captures', 'reel'), part = path.join(dir, name + '.part'); let size = 0;
    fs.mkdirSync(dir, { recursive: true });
    const out = fs.createWriteStream(part), fail = (e) => { out.destroy(); fs.rm(part, { force: true }, () => {}); if (!res.headersSent) send(res, 500, String(e)); };
    out.on('error', fail); req.on('aborted', () => fail('stopped half way'));
    req.on('data', (c) => { size += c.length; if (size > 1e9) { fail('too big'); req.destroy(); } });
    out.on('finish', () => fs.rename(part, path.join(dir, name), (e) => { if (e) return fail(e); console.log('Filmed captures/reel/' + name, (size / 1e6).toFixed(1), 'MB'); send(res, 200, JSON.stringify({ ok: true, size }), MIME['.json']); }));
    req.pipe(out);
    return;
  }

  // Art import (tools/import-art.html): read the source art from the folder above this one...
  if (req.method === 'GET' && url.pathname.startsWith('/_src/')) {
    const src = path.normalize(path.join(SRC, decodeURIComponent(url.pathname.slice(6))));
    const ext = path.extname(src).toLowerCase();
    if (!src.startsWith(SRC + path.sep) || !['.png', '.webp', '.jpg'].includes(ext)) return send(res, 403, 'Forbidden');
    return fs.readFile(src, (err, data) => (err ? send(res, 404, 'Not found') : send(res, 200, data, MIME[ext])));
  }
  if (req.method === 'GET' && url.pathname === '/api/src-list') {
    const dir = path.normalize(path.join(SRC, url.searchParams.get('dir') || ''));
    if (dir !== SRC && !dir.startsWith(SRC + path.sep)) return send(res, 403, 'Forbidden');
    return fs.readdir(dir, (err, names) => send(res, 200, JSON.stringify(err ? [] : names), MIME['.json']));
  }
  // ...and write the game-ready copies into assets/img.
  if (req.method === 'POST' && url.pathname === '/api/save-asset') {
    const rel = url.searchParams.get('path') || '';
    const out = path.normalize(path.join(ROOT, rel));
    const okDir = path.join(ROOT, 'assets', 'img') + path.sep;
    const liteDir = path.join(ROOT, 'assets', 'audio', 'radio-lite') + path.sep;      // the lighter music for phones (tools/import-phone.html)
    const ext = path.extname(out).toLowerCase();
    if (!(out.startsWith(okDir) && ['.webp', '.png', '.json'].includes(ext)) && !(out.startsWith(liteDir) && ['.webm', '.json'].includes(ext))) return send(res, 403, 'Forbidden');
    const chunks = []; let size = 0;
    req.on('data', (c) => { chunks.push(c); size += c.length; if (size > 4e7) req.destroy(); });
    req.on('end', () => {
      try {
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, Buffer.concat(chunks));
        console.log('Wrote', rel, size, 'bytes');
        send(res, 200, '{"ok":true}', MIME['.json']);
      } catch (e) { send(res, 500, String(e)); }
    });
    return;
  }

  // The UI review (Tab > Debug > UI review): steps the game through every screen state in a hidden browser of its own
  // and saves a screenshot of each, at desktop size and at phone landscape size, in ../ui-review/<dir>. It takes a
  // couple of minutes; the answer is what the tool printed. (tools/ui-review.mjs; "before" is kept, never overwritten.)
  if (req.method === 'POST' && url.pathname === '/api/ui-review') {
    const dir = (url.searchParams.get('dir') || 'after').replace(/[^a-z0-9_-]/gi, '') || 'after';
    if (uiReviewBusy) return send(res, 409, 'A UI review is already running.');
    uiReviewBusy = true;
    require('child_process').execFile(process.execPath, [path.join(ROOT, 'tools', 'ui-review.mjs'), dir], { cwd: ROOT, timeout: 15 * 60 * 1000, maxBuffer: 4 << 20 }, (err, out, errOut) => {
      uiReviewBusy = false;
      send(res, err ? 500 : 200, String(out || '') + (err ? String(errOut || err.message) : ''));
    });
    return;
  }

  // Dev only (node serve.js --debug): save a canvas snapshot to the OS temp folder.
  if (DEBUG && req.method === 'POST' && url.pathname === '/api/snap') {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const file = path.join(require('os').tmpdir(), 'pda-snap.png');
      fs.writeFileSync(file, Buffer.from(body.replace(/^data:image\/png;base64,/, ''), 'base64'));
      send(res, 200, file);
    });
    return;
  }

  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) return send(res, 403, 'Forbidden');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Not found');
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    // part of a file, when asked for one: an iPhone will not play a song from a server that cannot do this
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (m && (m[1] || m[2])) {
      const end = m[1] ? Math.min(m[2] ? +m[2] : data.length - 1, data.length - 1) : data.length - 1;
      const start = m[1] ? +m[1] : Math.max(0, data.length - +m[2]);
      if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${data.length}` }); return res.end(); }
      res.writeHead(206, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${data.length}`, 'Content-Length': end - start + 1 });
      return res.end(data.subarray(start, end + 1));
    }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes', 'Content-Length': data.length });
    res.end(data);
  });
});

function listen(port, triesLeft) {
  server.once('error', (e) => {
    if (e.code === 'EADDRINUSE' && triesLeft > 0) listen(port + 1, triesLeft - 1);
    else throw e;
  });
  server.listen(port, LAN ? '0.0.0.0' : '127.0.0.1', () => {
    const url = `http://localhost:${port}/`;
    console.log(`\n  Please Drink Again is running at ${url}`);
    if (LAN) {
      const nets = Object.values(require('os').networkInterfaces()).flat().filter((n) => n && n.family === 'IPv4' && !n.internal);
      for (const n of nets) console.log(`  On a phone on the same Wi-Fi:  http://${n.address}:${port}/`);
      if (!nets.length) console.log('  (no network found: a phone cannot reach this computer right now)');
    }
    console.log('  Press Tab in the game for the tuning panel. Ctrl+C here to stop.\n');
    if (!process.argv.includes('--no-open')) {
      const cmd = process.platform === 'win32' ? `start "" "${url}"`
        : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
      exec(cmd, () => {});
    }
  });
}
listen(Number(process.env.PORT) || 5173, 10);
