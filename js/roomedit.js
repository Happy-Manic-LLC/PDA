// Room layout editor (debug): move, scale and layer the things in the room, and save where they stand
// to config/room.json. Turn it on from the tuning panel: Room layout > Edit the room layout.
import { T } from './tuning.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const r4 = (x) => Math.round(x * 10000) / 10000;
const HELP = [
  'ROOM LAYOUT   click a thing to pick it · drag to move · mouse wheel to scale (Shift = fine)',
  'arrows nudge (Shift = 10x) · [ and ] layer back / forward · F flip · D duplicate · Delete remove',
  'B show it destroyed (then Alt+arrows line the destroyed picture up) · H hit shapes · Z round view',
  'O an old room on top: the room before this one, then the first room with its things painted in, then off',
  'Ctrl+S save · Esc drop the selection, Esc again to leave',
].join('\n');

// the room pictures there have been, to lay over the one in use and see what moved
export const OLD_ROOMS = {
  'The room before this one (crate and envelopes on the desk)': 'assets/img/room-empty.webp',
  'The first room, with its things painted in': 'assets/img/room-plate.png',
};

export class RoomEditor {
  constructor(room, backdrop, { canvas, frame, setHint, onExit, canEdit }) {
    Object.assign(this, { room, backdrop, canvas, frame, setHint, onExit, canEdit });
    this.on = false; this.sel = null; this.drag = null;
    this.showShapes = false; this.roundView = false; this.overlayAmt = 0; this.unsaved = false; this.msg = '';
    this.onToggle = null;
    this.oldRooms = OLD_ROOMS; this.oldRoom = Object.values(OLD_ROOMS)[0];
    const o = document.createElement('canvas');
    o.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none;z-index:40';
    frame.appendChild(o); this.overlay = o; this.ctx = o.getContext('2d');
    const p = document.createElement('div');
    p.style.cssText = 'position:absolute;left:8px;bottom:8px;z-index:41;display:none;background:rgba(0,0,0,.78);color:#fff;font:12px/1.5 system-ui,sans-serif;padding:8px 10px;border-radius:6px;pointer-events:none;white-space:pre-line';
    frame.appendChild(p); this.panel = p;
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', () => { this.drag = null; });
    canvas.addEventListener('pointercancel', () => { this.drag = null; });
    canvas.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    addEventListener('keydown', (e) => this.key(e));
    const loop = () => { this.draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  toggle(on) {
    if (on && this.canEdit && !this.canEdit()) { this.onToggle?.(false); return false; }
    this.on = on; this.room.editing = on;
    this.panel.style.display = on ? 'block' : 'none';
    const hud = document.getElementById('hud'); if (hud) hud.style.display = on ? 'none' : '';
    this.canvas.style.cursor = on ? 'crosshair' : '';
    if (!on) {
      this.sel = null; this.drag = null;
      this.showShapes = false; this.onShapes?.(false);
      for (const t of this.room.things) t.preview = false;
      this.backdrop.overlayAmt = 0;
      this.backdrop.dirty = true;
      this.onExit?.();
    } else this.setHint?.('');
    this.onToggle?.(on);
    return on;
  }

  // where the pointer is on the picture
  at(e) {
    const r = this.canvas.getBoundingClientRect();
    return this.backdrop.toPlate((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }
  pick(u, v) { const o = this.room.ordered(); return o.find((t) => t.contains(u, v)) || o.find((t) => t.inBox(u, v)) || null; }
  touch(t) { if (t) t.place(); this.backdrop.dirty = true; this.unsaved = true; this.msg = ''; }
  touchLook() { this.backdrop.dirty = true; }   // a look setting changed (shadows): redo the blurred copy

  down(e) {
    if (!this.on) return;
    const { u, v } = this.at(e);
    this.sel = this.pick(u, v);
    if (this.sel) { this.drag = { du: u - this.sel.d.x, dv: v - this.sel.d.y }; this.canvas.setPointerCapture(e.pointerId); }
  }
  move(e) {
    if (!this.on || !this.drag || !this.sel) return;
    const { u, v } = this.at(e), d = this.sel.d;
    d.x = r4(u - this.drag.du); d.y = r4(v - this.drag.dv);
    this.touch(this.sel);
  }
  wheel(e) {
    if (!this.on || !this.sel) return;
    e.preventDefault();
    const d = this.sel.d;
    d.h = r4(clamp(d.h * Math.exp(clamp(-e.deltaY * 0.0005, -0.06, 0.06) * (e.shiftKey ? 0.2 : 1)), 0.01, 2));   // about 5% a notch, 1% with Shift
    this.touch(this.sel);
  }
  key(e) {
    if (!this.on || e.target.closest?.('input, select, textarea')) return;
    const t = this.sel, k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const done = () => { e.preventDefault(); e.stopPropagation(); };
    if ((e.ctrlKey || e.metaKey) && k === 's') { done(); this.save(); return; }
    if (e.ctrlKey || e.metaKey) return;
    if (k === 'Escape') { done(); if (this.sel) this.sel = null; else this.toggle(false); return; }
    if (k === 'h') { done(); this.showShapes = !this.showShapes; this.onShapes?.(this.showShapes); return; }
    if (k === 'z') { done(); this.roundView = !this.roundView; return; }
    if (k === 'o') {
      done();
      const list = Object.values(OLD_ROOMS), at = this.overlayAmt > 0 ? list.indexOf(this.oldRoom) : -1;
      if (at + 1 < list.length) this.setOverlay(this.overlayAmt > 0 ? this.overlayAmt : 0.5, list[at + 1]); else this.setOverlay(0, list[0]);
      this.onOverlay?.(this.overlayAmt, this.oldRoom);
      return;
    }
    if (!t) return;
    const d = t.d, arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (arrows && e.altKey) {
      // line the destroyed picture up with the intact one (shared by every thing of this kind)
      const n = (this.room.layout.nudge[d.sprite] ||= [0, 0]), s = e.shiftKey ? 0.02 : 0.004;
      n[0] = r4(n[0] + arrows[0] * s * (d.flip ? -1 : 1)); n[1] = r4(n[1] + arrows[1] * s);
      for (const o of this.room.things) if (o.kind === d.sprite) o.preview = true;
      done(); this.touch(); return;
    }
    if (arrows) { const s = (e.shiftKey ? 10 : 1) / this.backdrop.plateW; d.x = r4(d.x + arrows[0] * s); d.y = r4(d.y + arrows[1] * s * this.backdrop.aspect); done(); this.touch(t); return; }
    if (k === '[' || k === ']') { d.z = Math.max(0, (d.z || 0) + (k === ']' ? 1 : -1)); done(); this.touch(t); return; }
    if (k === '+' || k === '=' || k === '-') { d.h = r4(clamp(d.h * (k === '-' ? 0.99 : 1.01), 0.01, 2)); done(); this.touch(t); return; }
    if (k === 'f') { d.flip = !d.flip; if (!d.flip) delete d.flip; done(); this.touch(t); return; }
    if (k === 'b') { t.preview = !t.preview; done(); this.backdrop.dirty = true; return; }
    if (k === 'd') {
      const c = this.room.add(d.sprite, r4(d.x + 0.02), d.y);
      Object.assign(c.d, { h: d.h, z: d.z || 0, ...(d.flip ? { flip: true } : {}) });
      this.sel = c; done(); this.touch(c); return;
    }
    if (k === 'Delete' || k === 'Backspace') { this.room.remove(t); this.sel = null; done(); this.touch(); }
  }

  add(sprite) {
    if (!this.on && !this.toggle(true)) return;
    const c = this.backdrop.toPlate(0.5, 0.4);
    this.sel = this.room.add(sprite, r4(c.u), r4(c.v));
    this.touch(this.sel);
  }
  setOverlay(amt, src = this.oldRoom) {
    this.overlayAmt = amt; this.oldRoom = src;
    if (amt > 0 && this._oldShown !== src && this._oldLoading !== src) {
      this._oldLoading = src;
      const i = new Image();
      i.onload = () => { if (this._oldLoading === src) this._oldLoading = null; if (this.oldRoom !== src) return; this._oldShown = src; this.backdrop.setOverlay(i, this.overlayAmt); };
      i.onerror = () => { if (this._oldLoading === src) this._oldLoading = null; this.msg = `Could not load ${src} (the old room picture)`; };
      i.src = src;
    }
  }
  breakAll(broken) {
    const now = performance.now() / 1000;
    for (const t of this.room.things) { if (broken) { t.broken = true; t.anim = null; } else t.repair(); t.pose(now); }
    this.backdrop.dirty = true;
  }

  async save() {
    const L = this.room.layout;
    const data = { _help: L._help, things: [...L.things, ...(L.waiting || [])], nudge: L.nudge };
    try {
      const r = await fetch('api/save-room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error(await r.text());
      this.msg = 'Saved to config/room.json'; this.unsaved = false;
    } catch {
      // hosted (GitHub Pages): no server to write the file, so hand it over as a download
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }));
      a.download = 'room.json'; a.click();
      this.msg = 'Downloaded room.json (put it in game/config/)'; this.unsaved = false;
    }
    return this.msg;
  }
  async reload() {
    const j = await fetch(`config/room.json?v=${Date.now()}`, { cache: 'no-store' }).then((r) => r.json());
    this.sel = null; this.room.setLayout(j); this.unsaved = false; this.msg = 'Reloaded config/room.json';
    return this.msg;
  }

  draw() {
    const show = this.on || this.showShapes;
    this.overlay.style.display = show ? 'block' : 'none';
    if (this.on) {
      // the editor owns the view: sharp, either the whole room or as a round frames it
      const R = T.round, z = this.roundView ? Math.max(1, R.zoom) : 1, half = 0.5 / z, b = this.backdrop;
      b.sharp = 1; b.zoom = z;
      b.center.set(this.roundView ? clamp(R.centerX, half, 1 - half) : 0.5, this.roundView ? clamp(R.centerY, half, 1 - half) : 0.5);
      b.overlayAmt = b.overlay && this._oldShown === this.oldRoom ? this.overlayAmt : 0;
    }
    if (!show) return;
    const o = this.overlay, dpr = window.devicePixelRatio || 1, w = Math.round(o.clientWidth * dpr), h = Math.round(o.clientHeight * dpr);
    if (o.width !== w || o.height !== h) { o.width = w; o.height = h; }
    const x = this.ctx; x.clearRect(0, 0, w, h);
    const S = (u, v) => { const s = this.backdrop.toScreen(u, v); return [s.u * w, s.v * h]; };
    const path = (pts) => { x.beginPath(); pts.forEach(([u, v], i) => { const q = S(u, v); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.closePath(); };
    const label = (text, px, py, col) => {
      x.font = `${11 * dpr}px system-ui, sans-serif`; const tw = x.measureText(text).width;
      x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(px - 3 * dpr, py - 12 * dpr, tw + 6 * dpr, 15 * dpr);
      x.fillStyle = col; x.fillText(text, px, py);
    };
    if (this.showShapes) {
      x.lineWidth = 1.5 * dpr;
      for (const t of this.room.bg) {
        const [l, tp, r, b] = t.rect;
        x.setLineDash([6 * dpr, 4 * dpr]); x.strokeStyle = 'rgba(255,255,255,.75)'; path([[l, tp], [r, tp], [r, b], [l, b]]); x.stroke();
        const q = S(l, tp); label(`${t.name} ${t.points}`, q[0] + 4 * dpr, q[1] + 14 * dpr, '#fff');
      }
      x.setLineDash([]);
      for (const t of this.room.things) {
        if (t === this.sel) continue;
        x.strokeStyle = t.broken ? 'rgba(255,120,90,.9)' : 'rgba(90,230,255,.9)';
        for (const p of t.outline()) { path(p); x.stroke(); }
      }
    }
    const t = this.sel;
    if (t && this.on) {
      const [l, tp, r, b] = t.rect;
      x.setLineDash([4 * dpr, 4 * dpr]); x.lineWidth = dpr; x.strokeStyle = 'rgba(255,255,255,.6)'; path([[l, tp], [r, tp], [r, b], [l, b]]); x.stroke();
      x.setLineDash([]); x.lineWidth = 2 * dpr; x.strokeStyle = '#ffd61a';
      for (const p of t.outline()) { path(p); x.stroke(); }
      const a = S(t.d.x, t.d.y);
      x.strokeStyle = '#ff3b30'; x.beginPath(); x.moveTo(a[0] - 8 * dpr, a[1]); x.lineTo(a[0] + 8 * dpr, a[1]); x.moveTo(a[0], a[1] - 8 * dpr); x.lineTo(a[0], a[1] + 8 * dpr); x.stroke();
      const q = S(l, b); label(`${t.d.id}  layer ${t.d.z || 0}`, q[0], q[1] + 16 * dpr, '#ffd61a');
    }
    if (this.on) {
      const d = t?.d;
      this.panel.textContent = HELP + '\n'
        + (d ? `\n${d.id} (${d.sprite})   x ${d.x}  y ${d.y}  height ${d.h}  layer ${d.z || 0}${d.flip ? '  flipped' : ''}${t.preview ? '  showing destroyed' : ''}` : '\nNothing picked.')
        + `\n${this.msg || (this.unsaved ? 'Unsaved changes.' : `${this.room.things.length} things.`)}`;
    }
  }
}
