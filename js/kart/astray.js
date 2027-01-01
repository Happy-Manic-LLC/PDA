// Go-kart test: what a thing that fell off a trailer runs into on its way: mailboxes and bins, fences, bushes, and cars, parked or driving. logs.js and quarryjob.js.
// The things themselves, and how they roll, are bulk.js's; this only looks at where they are and how fast.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// pick(q) = is this one of ours to look after; heavy = how much more than a log it hurts; on.hit(q, v, what)
export function buildAstray(kit, bulk, { pick = null, heavy = 0, on = {} } = {}) {
  const { W, d, J, props, breaks, junk } = kit, C = { x: 0, y: 0, z: 0 }, shove = { big: true, plow: true, w: 0, air: false, boost: 0, hl: 0.5, hw: 1.7 };
  const s = { fast: 0, at: null }; function update() {
    s.fast = 0; for (const q of bulk.list) {
      if (q.fixed || q.gone || q.asleep || pick && !pick(q) || q.p.some((p) => p.in)) continue; const v = bulk.speed(q); if (v < 1.2) continue; const a = q.p[0], b = q.p[q.p.length - 1], p = bulk.mid(q, C), vx = (a.vx + b.vx) / 2, vz = (a.vz + b.vz) / 2; if (v > s.fast && (a.top > 0 || b.top > 0)) { s.fast = v; s.at = { x: p.x, y: p.y, z: p.z }; }
      const yaw = Math.atan2(vx, vz), lx = Math.cos(yaw), lz = -Math.sin(yaw), wide = Math.abs((b.x - a.x) * lx + (b.z - a.z) * lz) / 2 + q.r; Object.assign(shove, { x: p.x, z: p.z, y: p.y - q.r, yaw, hl: 0.35, hw: wide, vx, vz, speed: v }); if (Math.abs(p.x - d.x) < 120) props.visit(shove); if (v > 2.5) { if (q.m >= 20 || heavy) breaks.blast(p.x, p.z, 0.5 + q.r); for (const c of W.softs) if (!c.flat && Math.abs(c.x - p.x) < 2.6 && Math.abs(c.z - p.z) < 2.6 && Math.hypot(c.x - p.x, c.z - p.z) < 0.7 + q.r + (c.half || 0) * 0.5) { kit.events.flatten(c, vx, vz); on.hit?.(q, v, 'soft'); } }
      for (const c of junk.list) { if (c.gone || Math.abs(c.x - p.x) > 7 || Math.abs(c.z - p.z) > 7) continue; for (const t of q.half ? [0, 0.5, 1] : [0]) { const i = junk.inside(c, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, q.r); if (!i || p.y > W.heightAt(p.x, p.z) + 1.9) continue; const rel = (vx - c.vx) * -i.nx + (vz - c.vz) * -i.nz; for (const e of q.p) { e.x += i.nx * i.depth; e.z += i.nz * i.depth; const vn = (e.vx - c.vx) * i.nx + (e.vz - c.vz) * i.nz; if (vn < 0) { e.vx -= (1.3 - 0.5 * heavy) * vn * i.nx; e.vz -= (1.3 - 0.5 * heavy) * vn * i.nz; } } if (rel > 2 && !(c.logged > J.t)) { c.logged = J.t + 0.6; if (!(c.spot?.show && !c.awake)) { junk.dent?.(c, i.px, i.pz, 0.16 + 0.02 * rel + 0.3 * heavy); if (heavy && rel > 5 && (c.stage || 0) < 2) junk.wreck?.(c, 2, { x: i.px, z: i.pz }, d); junk.shoved(c, -i.nx, -i.nz, i.px, i.pz, clamp(rel * (0.14 + 0.16 * heavy), 0, 1.6 + 2 * heavy)); } kit.sound.knock('sign', clamp(rel / 9, 0.2, 1)); on.hit?.(q, rel, 'car'); } break; } }
    } return s;
  }
  return { s, update };
}
