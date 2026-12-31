// Go-kart test: what the monster trucks' tricks are worth, one after another. Every trick comes through here (tricks.js, donut.js and the balancing in stunt.js).
// A different one each time puts the multiplier up; the same one again pays half of what it paid last time. Six quiet seconds and it is over; a crash and it is gone.
// It also has the little glass tube of cola with a bubble in it (a spirit level) that shows how near you are to falling over, and THE SAVE.
const NAMES = { wheelie: 'WHEELIE', bike: 'BICYCLE', stand: 'STAND UP', nose: 'NOSE STAND' }, WINDOW = 6, num = (v) => Math.round(v).toLocaleString('en-US'), r5 = (v) => Math.round(v / 5) * 5, any = (l, or) => (l?.length ? l[(Math.random() * l.length) | 0] : or);
// what holding it is worth after t seconds: slow at first, then faster and faster. Under its least it was only a wheel in the air: nothing, and no name. (A wheelie counts from 15 degrees up: wheelie.js)
const held = (t) => 260 * t ** 1.7, least = (k) => (k === 'wheelie' ? 1 : 1.5);
export function createCombo({ d, ui, words = {}, on }) {
  const s = { mult: 0, sum: 0, left: 0, seen: {}, list: [], best: 0, show: null, saving: null, last: null, saves: 0, hold: 0 };
  const box = document.createElement('div'); box.id = 'stuntbox'; box.innerHTML = '<canvas width="520" height="116"></canvas><b></b><i></i>'; document.body.appendChild(box); const cv = box.firstChild, g = cv.getContext('2d'), tag = box.children[1], bar = box.children[2]; let shown = '', bub = 0, was = '';
  const css = document.createElement('style'); css.textContent = `#stuntbox { position: fixed; z-index: 3; left: 50%; top: 19%; transform: translateX(-50%); pointer-events: none; text-align: center; } #stuntbox canvas { display: none; width: 260px; height: 58px; margin: 0 auto 4px; } #stuntbox b { display: none; font-weight: 400; font-size: 21px; line-height: 1.1; color: #fff; text-shadow: 0 2px 0 #17130c, 0 0 7px #000; white-space: nowrap; } #stuntbox i { display: none; height: 5px; margin: 3px auto 0; background: #ffc81e; border: 1px solid #17130c; border-radius: 3px; } #stuntbox.bal canvas, #stuntbox.on b, #stuntbox.on i { display: block; } .screen #stuntbox, .showing #stuntbox, .filming #stuntbox { display: none; } @media (max-width: 560px) { #stuntbox { top: 27%; } #stuntbox canvas { width: 200px; height: 45px; } #stuntbox b { font-size: 16px; } } @media (max-height: 460px) { #stuntbox { top: 24%; } #stuntbox canvas { width: 180px; height: 40px; } #stuntbox b { font-size: 15px; } }`; document.head.appendChild(css);
  const base = (n) => (/^DONUT/.test(n) ? 'DONUT' : n), board = (big, small, hot, secs = 3.2) => { s.show = [big, small, hot]; s.until = secs; };
  function drop() { s.mult = s.sum = s.left = 0; s.seen = {}; s.list = []; }
  // one trick, landed. Gives back what it paid
  function pay(pts, name) {
    if (/^(BIG )?AIR$|^HOP$/.test(name)) { on.score(r5(pts * Math.max(1, s.mult)), name); return r5(pts * Math.max(1, s.mult)); }
    const k = base(name), n = s.seen[k] = (s.seen[k] || 0) + 1; if (n === 1) { s.mult++; s.list.push(k); if (s.mult > 1) on.up(s.mult); } const got = r5(pts * 0.5 ** (n - 1) * s.mult); s.sum += got; s.left = WINDOW; s.best = Math.max(s.best, s.mult); s.last = { name, got, mult: s.mult, n };
    on.score(got, name); on.did(k, s.mult); board(name, `+${num(got)}${s.mult > 1 ? `   x${s.mult}` : ''}`, s.mult > 2); return got;
  }
  function crash() { const had = s.mult; if (had > 1) ui.shout(...any(words.lost, [`x${had}, GONE`, 'THE CROWD SAW THAT. ALL OF THEM.'])); drop(); on.groan(Math.min(1, 0.45 + had * 0.12)); board('OOF', had > 1 ? `x${had} IS GONE` : 'SORRY', true, 2.6); }
  return {
    s, pay, crash, drop, get crowd() { return 1 + 0.25 * Math.max(0, s.mult - 1); }, shows: () => s.show,
    begun(k) { s.saving = null; on.start(k); }, flop() { ui.shout(...any(words.flop, ['ALMOST', 'THAT IS THE ROOF. SORRY.'])); on.groan(0.7); board('ALMOST', 'SO CLOSE. NOT REALLY.', false, 2.6); },
    // off two wheels: on its four, or on its side
    ended(o) { if (o.fake) { if (o.how === 'over' && s.mult) crash(); return; } if (o.how === 'over') { if (o.t > 0.8) ui.shout(...any(words.fell, ['TIMBER', 'TWO WHEELS WAS THE LIMIT'])); crash(); return; } if (o.t < least(o.k)) return; const got = pay(held(o.t), NAMES[o.k]); if (o.red > 0) s.saving = { t: 1, k: o.k }; else ui.shout(NAMES[o.k], `${o.t.toFixed(1)} SECONDS. +${num(got)}${s.mult > 1 ? ` (x${s.mult})` : ''}`); },
    update(dt, real) {
      const b = d.stunts ? d.bal : null, up = b?.k || null, k = up && !b.fake && b.t >= least(up) ? up : null;
      if (s.saving) { if (d.over > 0.2) s.saving = null; else if (d.wheel.every((w) => w.hit)) { s.saving = null; s.saves++; const got = pay(2500, 'THE SAVE'); ui.shout('THE SAVE', `+${num(got)}. ${any(words.save, 'I SCREAMED. SORRY.')}`); on.save(); } else if ((s.saving.t -= dt) <= 0) s.saving = null; }
      if (k) { s.hold = b.t; on.holding(k, b.t); if ((b.t % 0.5) < dt) board(NAMES[k], `${b.t.toFixed(0)} SECONDS`, b.red > 0, 0.8); s.left = Math.max(s.left, s.mult ? 3 : 0); } else s.hold = 0;
      if (s.mult && !up && !d.air && !(d.donut > 0.3) && (s.left -= dt) <= 0) { if (s.mult > 1) { ui.shout(`${s.mult} DIFFERENT TRICKS`, `+${num(s.sum)} ALTOGETHER`); board(`x${s.mult}`, `+${num(s.sum)}`, true); on.done(s.mult, s.sum); } drop(); }
      if (s.show && (s.until -= real) <= 0) s.show = null;
      box.classList.toggle('bal', !!up && !(up === 'wheelie' && b.t < 0.6 && !(b.red > 0)));          // (pulling away hard is not a wheelie yet)
      box.classList.toggle('on', !!k || s.mult > 0);
      if (up) level(b, real); const text = k ? `${NAMES[k]}  +${num(r5(held(b.t) * 0.5 ** (s.seen[NAMES[k]] || 0) * (s.mult + (s.seen[NAMES[k]] ? 0 : 1))))}` : s.mult ? `x${s.mult}  ${s.list.slice(-3).join(' + ')}` : ''; if (text !== shown) tag.textContent = shown = text; const w = s.mult ? `${Math.max(0, Math.round(130 * s.left / WINDOW))}px` : '0px'; if (w !== was) bar.style.width = was = w;
    },
  };
  // the spirit level: a tube of cola between two brass ends, and a bubble that goes where the truck is falling
  function level(b, dt) {
    const W = 520, H = 116, side = b.k === 'bike' ? -b.side : 1; bub += (b.x * side - bub) * Math.min(1, dt * 14); g.clearRect(0, 0, W, H); const x0 = 34, x1 = W - 34, y = 58, h = 30, red = b.red > 0 && (performance.now() % 260 < 160); g.lineJoin = 'round';
    const tube = () => { g.beginPath(); g.moveTo(x0, y - h + 7); g.quadraticCurveTo(W / 2, y - h - 7, x1, y - h + 7); g.lineTo(x1, y + h + 5); g.quadraticCurveTo(W / 2, y + h - 9, x0, y + h + 5); g.closePath(); };
    tube(); g.fillStyle = '#17130c'; g.lineWidth = 12; g.strokeStyle = '#17130c'; g.stroke(); const c = g.createLinearGradient(0, y - h, 0, y + h); c.addColorStop(0, '#8a4a1e'); c.addColorStop(0.35, '#5a2a10'); c.addColorStop(1, '#2a1006'); g.fillStyle = c; tube(); g.fill();
    g.save(); tube(); g.clip(); const e = g.createLinearGradient(x0, 0, x1, 0); const R0 = red ? 'rgba(255,60,40,.95)' : 'rgba(214,40,34,.78)'; e.addColorStop(0, R0); e.addColorStop(0.16, R0); e.addColorStop(0.24, 'rgba(214,40,34,0)'); e.addColorStop(0.76, 'rgba(214,40,34,0)'); e.addColorStop(0.84, R0); e.addColorStop(1, R0); g.fillStyle = e; g.fillRect(x0, 0, x1 - x0, H);
    const X = W / 2 + bub * (x1 - x0 - 84) / 2, t = performance.now() / 1000; g.fillStyle = 'rgba(255,240,214,.35)'; for (let i = 0; i < 9; i++) { const q = (i * 0.37 + t * (0.25 + i * 0.03)) % 1; g.beginPath(); g.arc(X + Math.sin(i * 2.4) * 58, y + h - q * h * 1.7, 2 + (i % 3), 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,246,226,.92)'; g.strokeStyle = 'rgba(70,30,10,.8)'; g.lineWidth = 3; g.beginPath(); g.ellipse(X, y - 5 - 5 * (1 - bub * bub), 36 + Math.sin(t * 9) * 1.5, 19, -bub * 0.06, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(X - 12, y - 16, 10, 4, -0.2, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x0, y - h + 6, x1 - x0, 7); g.restore();
    g.strokeStyle = '#efe0c0'; g.lineWidth = 4; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + q * 46, y - h - 2); g.lineTo(W / 2 + q * 46, y + h - 2); g.stroke(); } for (const x of [x0 - 22, x1 - 6]) { g.fillStyle = '#17130c'; g.fillRect(x - 3, y - h - 1, 34, h * 2 + 13); const m = g.createLinearGradient(0, y - h, 0, y + h); m.addColorStop(0, '#f0c860'); m.addColorStop(0.5, '#a87420'); m.addColorStop(1, '#5e3c0c'); g.fillStyle = m; g.fillRect(x, y - h + 2, 28, h * 2 + 7); }
  }
}
