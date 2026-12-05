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
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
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
