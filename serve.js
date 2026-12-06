// Please Drink Again: tiny local server (no dependencies).
// Run with:  npm start      (from this folder)
//       or:  node serve.js
// Serves the game and lets the debug panel's "Save as defaults" button
// write config/tuning.json. GitHub Pages serves the same files without this.

const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const ROOT = __dirname;
const DEBUG = process.argv.includes('--debug');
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
};

function send(res, code, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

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
    if (!out.startsWith(okDir) || !['.webp', '.png', '.json'].includes(path.extname(out).toLowerCase())) return send(res, 403, 'Forbidden');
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
    send(res, 200, data, MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
  });
});

function listen(port, triesLeft) {
  server.once('error', (e) => {
    if (e.code === 'EADDRINUSE' && triesLeft > 0) listen(port + 1, triesLeft - 1);
    else throw e;
  });
  server.listen(port, '127.0.0.1', () => {
    const url = `http://localhost:${port}/`;
    console.log(`\n  Please Drink Again is running at ${url}`);
    console.log('  Press Tab in the game for the tuning panel. Ctrl+C here to stop.\n');
    if (!process.argv.includes('--no-open')) {
      const cmd = process.platform === 'win32' ? `start "" "${url}"`
        : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
      exec(cmd, () => {});
    }
  });
}
listen(Number(process.env.PORT) || 5173, 10);
