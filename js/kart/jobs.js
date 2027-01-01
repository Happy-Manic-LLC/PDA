// Go-kart test: the odd jobs: a wedding cake (cake.js), knocking down part of something (demolish.js), boats (boats.js) and a casket (casket.js). They come over the same
// pager as the food (gigs.js) and are paid, billed and reviewed there. This file is what the three share: you drive to the business, the gear goes on
// with a clank and a puff of dust, the job is done or it is not, and the gear comes off again. RESET stands you and the gear up for a few dollars.
// Each job is an object: far(o), place(o), equip(o), strip(), go(dt, o), step(h, inp), where(o), page(o), press(on), hear(what, ...), reset(), test{}
import * as THREE from 'three';
import * as PLAN from './jobplan.js';
import { buildCake } from './cake.js';
import { buildDemolish } from './demolish.js';
import { buildBoats } from './boats.js';
import { buildCasket } from './casket.js';
import { buildTipper } from './tipper.js';
import { buildLogs } from './logs.js';
import { buildQuarry } from './quarryjob.js';
import { buildPlow } from './plow.js';
import { buildCarve } from './carve.js';
import { buildGear } from './gear.js';
import { buildBig } from './big.js';
import { buildPutback } from './putback.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), any = (l) => l[(Math.random() * l.length) | 0];
export function buildJobs(tools) {
  const { T, words, d, W, fx, snd, sound, ui, run, rig, view, back } = tools, V = new THREE.Vector3(), hits = [];
  const J = { o: null, mod: null, t: 0, on: false, good: { x: 0, z: 0, yaw: 0, ok: false }, goodT: 0, lx: 0, lz: 0, ends: 0 };
  // what a job may ask for
  const kit = {
    ...tools, PLAN, J, any, body: () => rig().sprung || rig().group, note: (t) => view.note(t), shout: (a, b, s = 2.2) => ui.shout(a, b, s), at: (x, z, up = 0) => ({ x, y: W.heightAt(x, z) + up, z }),
    // a place on the truck, in the truck's own directions, out in the world
    spot(lx, ly, lz, o = V) { const sy = Math.sin(d.yaw), cy = Math.cos(d.yaw), sp = Math.sin(d.pitch), cp = Math.cos(d.pitch), sr = Math.sin(d.roll), cr = Math.cos(d.roll), x = lx * cr - ly * sr, y = lx * sr + ly * cr, z = -y * sp + lz * cp; o.x = d.x + x * cy + z * sy; o.y = d.y + y * cp + lz * sp; o.z = d.z - x * sy + z * cy; return o; },
    // something it cost you. Said once in the corner, added to the bill
    bill(what, n, say) { const o = J.o; if (!o || !(n > 0)) return; o.bill[what] = (o.bill[what] || 0) + n; o.billed += n; view.jolt(); if (say) view.note(say); },
    dust(x, z, n = 10) { const y = W.heightAt(x, z); for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = 1.4 + Math.random() * 1.6; fx.emit(x + Math.cos(a) * 1.2, y + 0.3 + Math.random() * 1.2, z + Math.sin(a) * 1.2, Math.cos(a) * q, 0.7 + Math.random(), Math.sin(a) * q, '#d8cfc0', 0.6, 1.1, { puff: 1, gr: 2.2, a: 0.5, f: -0.2 }); } },
    // it is over: lines = what goes on the receipt, n = stars, why = which of the reviews, text = these very words
    done(r) { const o = J.o; if (!o || o.over) return; o.over = r; J.ends = r.wait ?? 1.2; },
  };
  // (the plow is a thing of its own: any job may fit it. putback.js is the first)
  kit.plow = buildPlow(kit); kit.big = buildBig(kit, { ...kit.homeOn, barn: () => kit.barnDance(), stand: () => kit.seats(), flee: (x, z) => kit.sound.cheer(0.5, true) }); kit.carve = kit.plow.carve = buildCarve(kit);
  kit.tipper = buildTipper(kit);          // (the dump trailer: logs.js and quarryjob.js share it)
  const mods = { cake: buildCake(kit), demo: kit.demo = buildDemolish(kit), boat: buildBoats(kit), rest: buildCasket(kit), logs: buildLogs(kit), quarry: buildQuarry(kit), town: buildPutback(kit) }, gear = kit.gear = buildGear(kit), isJob = (o) => !!o?.k?.job, mine = () => J.o && J.mod;
  let gx = 0, gz = 0; const near = (p, r) => Math.hypot(p.x - d.x, p.z - d.z) < r, rig3 = () => (mine() && J.on ? (J.hid ? null : J.mod) : gear.mod());          // (rig3: whose the crane is: the job's, or ours)

  function start(o) { const m = mods[o.k.job]; J.o = o; J.mod = m; o.phase = 'go'; o.over = null; o.resets = 0; o.t = 0; J.ends = 0; J.good.ok = false; m.begin?.(o); }
  function fit() { const o = J.o, m = J.mod; o.phase = 'job'; o.t = 0; J.on = true; gear.put(null);          // (what is on the truck already does not belong on this one. It goes back on afterward, by itself: gear.js)
    m.equip(o); snd.clank(null, 1); kit.dust(d.x, d.z, 14); fx.burst(d.x, W.heightAt(d.x, d.z) + 0.1, d.z, W.surfAt(d.x, d.z), 4); view.kick?.(); kit.shout(o.k.fitted?.[0] || o.k.business, o.k.fitted?.[1] || '', 2.6); view.redraw(); }
  function strip(loud = true) { if (!J.mod) return; if (J.on) { J.mod.strip(); J.on = false; if (loud) { snd.clank(null, 0.8); kit.dust(d.x, d.z, 12); } } }
  function clear() { strip(); J.mod?.end?.(J.o); J.o = null; J.mod = null; }
  // paying up is gigs.js's
  function settle() { const o = J.o, r = o.over, k = o.k.job; clear(); back.finish(o, r); if (k === 'demo') gear.unlock('ball'); }
  function quit() { if (!J.o) return; J.mod.quit?.(J.o); clear(); }

  function update(dt, on) {
    J.t += dt; for (const k in mods) mods[k].always?.(dt); gear.update(dt, on); const o = J.o, m = J.mod; if (Math.hypot(d.x - gx, d.z - gz) > 12) gear.moved(); gx = d.x; gz = d.z; if (!o) return; if (o.over) { m.go(dt, o, on); if ((J.ends -= dt) <= 0) settle(); return; }
    if (!on) { if (J.on && !J.hid) { m.hide?.(true); J.hid = true; } return; } if (J.hid) { J.hid = false; m.hide?.(false); }
    // (put down somewhere else in one go: whatever hangs on the truck comes too)
    if (Math.hypot(d.x - J.lx, d.z - J.lz) > 12 && J.on) m.moved?.(o); J.lx = d.x; J.lz = d.z; o.t += dt;
    if (o.phase === 'go') { const p = m.pick(o); if (near(p, p.r || 5) && d.speed < 1.4 && !d.air) { if ((o.hold = (o.hold || 0) + dt) > 0.35) fit(); } else o.hold = 0; } else m.go(dt, o, on);
    // the last place where everything was as it should be
    if ((J.goodT -= dt) <= 0) { J.goodT = 0.5; if (!d.air && Math.abs(d.roll) < 0.3 && Math.abs(d.pitch) < 0.35 && d.over !== 2 && W.wet(d.x, d.z) < 0.6 && !W.collide(d.x, d.z, 2.3, hits).length && (m.fine?.() ?? true)) Object.assign(J.good, { x: d.x, z: d.z, yaw: d.yaw, ok: true }); }
  }
  // RESET while you are on one: where you last stood properly, on your wheels, with everything on. It costs, and it is written down
  function reset() {
    const o = J.o; if (!o || o.phase !== 'job' || o.over) return false; const p = J.good.ok ? J.good : { x: d.x, z: d.z, yaw: d.yaw }; tools.put({ x: p.x, z: p.z, yaw: p.yaw, speed: 0 }); J.lx = d.x; J.lz = d.z; kit.bill('reset', o.k.damage?.reset ?? 5, `STOOD YOU BACK UP. −$${o.k.damage?.reset ?? 5}`); o.resets++; J.mod.moved?.(o); J.mod.reset?.(o); snd.clank(null, 0.7); kit.dust(d.x, d.z, 10); return true;
  }
  const api = {
    J, mods, gear, carve: kit.carve, big: kit.big, isJob, start, quit, update, reset, PLAN, strip,
    make(o) { const m = mods[o.k.job]; m.make?.(o); o.place = m.place(o); o.far = Math.max(20, Math.round(m.far(o) / 10) * 10); },
    step(h, inp) { for (const k in mods) mods[k].stepAll?.(h, inp); if (!J.on) gear.step(h, inp); if (mine() && J.on && !J.hid) J.mod.step?.(h, inp); },
    where() { const o = J.o; if (!o || o.over) return null; const p = o.phase === 'go' ? J.mod.pick(o) : J.mod.where(o); return p && { x: p.x, z: p.z, name: o.phase === 'go' ? o.k.business : p.name, close: o.phase === 'go' ? 5 : p.close || 0 }; },
    page() { const o = J.o; if (!o) return null; if (o.phase === 'go') { const p = J.mod.pick(o), l = Math.hypot(p.x - d.x, p.z - d.z); return { html: '', hint: l < 12 ? 'STOP HERE' : `${o.k.business}  ${Math.round(l / 5) * 5} M` }; } return J.mod.page(o); },
    press(on) { const o = J.o; return !!(o && o.phase === 'job' && !o.over && J.mod.press?.(on, o)); }, button() { const o = J.o; return o && o.phase === 'job' && !o.over ? J.mod.button?.(o) || null : null; },
    hear(what, ...a) { for (const k in mods) mods[k].heard?.(what, ...a); if (mine() && J.on && !J.o.over) J.mod.hear?.(what, ...a); },
    plowing: () => (mine() && J.on && !J.hid && J.mod.cam3?.()) || (!J.on && gear.cam3()) || null,
    small() { const l = []; for (const k in mods) if (mods[k].small) l.push(...mods[k].small()); return l; },          // (what is lying in the road because of us: traffic.js)
    // (for the door of the garage: whichever crane is on the truck, and what is behind it)
    hung: () => mods.demo.hung() || mods.rest.hung(), tows() { const l = [], q = kit.tipper, b = mods.boat?.body?.(); if (q.s.on && !q.s.hid) l.push({ x: q.b.x, z: q.b.z, yaw: q.b.yaw, l: 4.2, w: 1.4 }); if (b) l.push({ x: b.x, z: b.z, yaw: b.yaw, l: 4.5, w: 1.5 }); return l; },
    towing: () => !!(J.o && J.on && J.mod.towing?.()), load: () => kit.tipper.s.on && !kit.tipper.s.hid, cam: () => (J.o && J.on && !J.hid ? J.mod.cam?.() || null : null),
    // the crane: it takes the pedals and the wheel away from the truck, and the truck's step; its button is the truck's ANCHOR. (label: null = there is no crane on)
    hauling: () => rig3()?.hauling?.() || null, rigged: () => !!rig3()?.rigged?.(), take: (inp) => !!rig3()?.take?.(inp), brace: (h, inp, monster) => !!rig3()?.brace?.(h, inp, monster), anchor: () => (J.on ? !!(mine() && !J.hid && J.mod.anchor?.()) : gear.anchor()), label: () => (J.on ? (mine() && !J.hid && J.mod.label ? J.mod.label() : null) : gear.label()), crane: () => rig3()?.crane3?.() || null, restore(w) { let n = 0; for (const k in mods) n += mods[k].restore?.(w) || 0; return n; }, any,
    // for the panel: straight to the start of one with the gear on, or to the moment that matters
    test(what, id) { const o = J.o; if (what === 'fit') { if (o && o.phase === 'go') fit(); } else if (what === 'key' && o) { if (o.phase === 'go') fit(); J.mod.key?.(o); J.lx = d.x; J.lz = d.z; } else if (what === 'do') J.mod?.test?.[id]?.(o); },
  };
  void clamp; return api;
}
