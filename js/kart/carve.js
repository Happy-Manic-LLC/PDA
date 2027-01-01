// Go-kart test: what the plow goes through, which is everything. plow.js is the steel, its weight and what the road feels like under it; this is what
// happens to whatever the blade touches while it is moving, raised or lowered. It asks the world what is along the edge, seven times across, in the truck's own
// small steps, and hands each thing to whoever knows how that thing breaks: houses.js (cut: only the stretch of wall the blade has reached), timber.js, powerlines.js,
// breakables.js, brush.js, watertower.js, barn.js and the grandstand (big.js), junk.js for the cars. d.plow is the blade itself (c, below), for everybody who wants to know it is there.
//
// What it costs: small things, nothing at all. A house wall holds for as long as it takes to push it half a meter at a walk, and no time at all at speed; going through takes
// a little of the speed, and gives most of it back with a surge. Something big holds longer, unless you come at it fast or on nitro. Nothing stops the truck dead, throws it
// back, or lets it climb. The numbers: T.gear (tune.js), PLOW POWER, HOUSE RESISTANCE, MOST LOOSE PIECES.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, R = Math.random, rnd = (k = 1) => (R() * 2 - 1) * k;
const ACROSS = [-1, -0.67, -0.34, 0, 0.34, 0.67, 1], UP = new THREE.Vector3(0, 1, 0);
export function buildCarve(kit) {
  const { T, W, d, fx, snd, sound, phone, houses, timber, junk, props, scene, plow, events, breaks } = kit, G = () => T.gear, hits = [], V = new THREE.Vector3(), LOTS = [houses, kit.big].filter(Boolean);
  const s = { owe: 0, back: 0, give: 0, held: 0, met: 0, strain: 0, on: null, lost: 0, groan: 0, clang: 0, rat: 0, load: 0, broke: 0 };
  const c = { x: 0, z: 0, sin: 0, cos: 1, half: 2.65, front: 3.9, lo: 0, hi: 1.78, v: 0, e: 0, boost: 0, need0: 2, need1: 7, lx: 0, lz: 0, wing: (x) => plow.s.box.wing(x), raised: false };
  const off = () => { d.plow = null; s.owe = s.back = s.give = s.held = s.strain = 0; s.on = null; };
  // do something at a speed it will take seriously, and then it never happened: no small thing slows this down
  function at(need, fn) { const was = [d.vx, d.vz, d.w, d.speed, d.vy, d.pv, d.rv], v = Math.max(need, c.v, Math.abs(was[2]) * 2); d.vx = c.sin * v; d.vz = c.cos * v; d.w = 0; d.speed = v; try { return fn(); } finally { [d.vx, d.vz, d.w, d.speed, d.vy, d.pv, d.rv] = was; } }
  const H = { nx: 0, nz: 0, depth: 0.1, kind: '', c: null }, big = { town: 1, mill: 1, stump: 1, leg: 1, bigbarn: 1 };
  // how hard a thing has to be met before it goes. (99 and up: it goes with whatever it is part of, and not before)
  const need = (g) => (g.kind === 'thing' ? (g.need[1] < 50 ? g.need[1] * 1.05 + 0.1 : 0) : g.kind === 'pole' ? 3.6 : g.kind === 'brk' ? { pg: 3.1, boom: 2.1, chain: 2.7 }[g.t] || 1 : g.kind === 'hay' ? 1 : g.kind === 'fence' ? 2 : 5);

  // ---------------------------------------------------------------- in the truck's own small steps
  function step(h) {
    const p = plow.s; if (!p.fit || p.hid || p.drop > 0.1 || d.anchored) { if (d.plow) off(); return; } const b = plow.box(), v = b.v, tip = Math.abs(d.w) * b.front * 0.6, E = G(), power = clamp(E.power, 0.1, 4);
    Object.assign(c, { x: d.x, z: d.z, sin: b.sin, cos: b.cos, half: b.half, front: b.front, lo: d.y + (1 - p.k) * 0.98, hi: d.y + (1 - p.k) * 0.98 + b.tall, v, boost: b.boost, raised: p.k < 0.5 }); c.e = clamp(sst(3, 17, Math.max(v, tip) + 4 * b.boost) * (0.6 + 0.4 * power)); d.plow = c; const gas = d.gas || 0;
    s.met = Math.max(Math.abs(v), s.met - 9 * h); if (v < 0.12 && tip < 0.5 && !(gas > 0.2 && v > -0.5)) { s.held = 0; return; }   // (stood still against something with your foot down is still pushing)
    let held = 0, stop = false;
    // ---- buildings: a wall at a time
    kit.big?.reach(c, Math.max(Math.abs(v), tip));
    for (const l of LOTS) for (const o of l.list) {
      const fx1 = d.x + c.sin * 3, fz1 = d.z + c.cos * 3; if (fx1 < o.x0 - 5 || fx1 > o.x1 + 5 || fz1 < o.z0 - 5 || fz1 > o.z1 + 5) continue; const q = o.tough || 1; c.need0 = q > 1 ? 4 : 2; c.need1 = q > 1 ? 12 : 7; const r = l.cut(o, c, 0.55 * E.resist * q / power); if (r.hold > 8) { stop = true; break; } if (r.hold) held = Math.max(held, q > 1 ? 2 : 1);
      if (r.open) { mark(); if (r.outer && !o.tough) kit.gear?.told('house'); s.broke = 0.25; const k = Math.min(0.6, (r.outer ? (r.brick ? 0.2 : 0.15) : 0.035) * q * E.resist / power) * (1 - 0.6 * c.boost) * (1 - 0.5 * sst(9, 19, v)) * (r.again ? 0.3 : 1), cost = Math.max(0, v) * k; if (cost > s.owe) { s.back += (cost - s.owe) * 0.9; s.owe = cost; } s.rat = 1; }
    }
    // ---- everything else that is solid: seven places across the edge
    for (const q of ACROSS) {
      const lx = q * c.half, f = c.front + c.wing(lx) - 0.15, x = d.x + c.sin * f + c.cos * lx, z = d.z + c.cos * f - c.sin * lx; W.collide(x, z, 0.45, hits); for (const k of hits) {
        const o = k.c; if (!o) continue; if (c.lo > o.top || c.hi < (o.low ?? -99)) continue; if (o.bay) continue; if (o.soft) { if (!o.soft.flat) at(2, () => events.flatten(o.soft, d.vx, d.vz)); continue; }
        if (o.tree) { const t = o.tree; if (t.big && !t.shed) { if (!t.metT || s.clock - t.metT > 0.5) t.met = v + c.boost * 9; t.metT = s.clock; const deep = f + 0.2 - ((t.x - d.x) * c.sin + (t.z - d.z) * c.cos); if (deep < 0.5 * (1 - sst(2, 8, t.met)) * E.resist / power) { held = Math.max(held, 1); if (s.groan <= 0) { s.groan = 0.35; sound.creak?.(0.7); } continue; } s.owe = Math.max(s.owe, v * 0.16); s.back += v * 0.1; s.rat = 1; } at(2.5, () => timber.plow(t, c)); dirt(t); mark(); continue; }
        const g = o.g; if (!g || g.gone) { if (!g) hard(x, z, o, k); continue; } if (g.kind === 'bigbarn' && !kit.barn()?.hard || g.kind === 'stand') continue; if (big[g.kind] || g.o && big[g.o.kind]) { if (heavy(g, o, x, z, h, power)) held = Math.max(held, 2); continue; }
        const n = need(g); if (!n) continue; H.nx = -c.sin; H.nz = -c.cos; H.kind = o.kind; H.c = o; at(n, () => events.ram(g, H, d)); mark(); if (g.kind === 'fence' || g.kind === 'brk') kit.gear?.told('fence');
      }
    }
    cars(h);
    // ---- what it costs. Held, it pushes at a crawl and never less than that while your foot is down; through, the speed it took comes back with a shove
    s.held = held; let to = v; if (s.owe > 0) { const k = Math.min(s.owe, h * (16 + 2.4 * v)); s.owe -= k; to -= k; if (s.owe <= 0) { s.owe = 0; s.give = Math.min(5, s.back); s.back = 0; } }
    if (held) { const crawl = (held > 1 ? 0.55 : 1.0) + 1.3 * c.boost, most = Math.max(crawl, s.met * (held > 1 ? 0.2 : 0.35)); if (to > most) to = Math.max(most, to - 34 * h); if (gas > 0.2 && to < crawl) to = Math.min(crawl, to + 7 * h); d.labour = Math.max(d.labour || 0, gas); s.rat = Math.max(s.rat, 0.5); }
    else if (s.give > 0) { if (gas > 0.2) { const k = Math.min(s.give, (11 + 5 * c.boost) * h); to += k; s.give -= k; } else s.give = Math.max(0, s.give - 4 * h); }
    if (s.broke > 0) { s.broke -= h; if (gas > 0.2 && to < 1.6) to = Math.min(1.6, to + 9 * h); }
    if (stop && to > 0) to = Math.max(0, to - 60 * h);
    if (to !== v) { d.vx += c.sin * (to - v); d.vz += c.cos * (to - v); }
  }
  // concrete, rock and the quarry's machines do not break: a clang and some sparks, and the truck's own hull does the rest
  function hard(x, z, o) { if (s.clang > 0 || c.v < 2.5 || o.kind === 'bush' || !(o.top - c.lo > 0.3)) return; s.clang = 0.35; const k = clamp(c.v / 14, 0.15, 1); snd.plow?.bang?.(k * 0.8); for (let i = 0; i < (phone ? 4 : 9); i++) fx.spark(x, c.lo + 0.2 + R() * 1.2, z, 5, '#ffc04a'); s.rat = 1; }
  // a leg of the water tower, a windmill, the steel under the big bottle: fast or on nitro it goes at once; slowly, it groans for a while first
  function heavy(g, o, x, z, h, power) {
    if (g.kind === 'town' && kit.water()?.hard) return true;
    if (s.on !== g) { s.on = g; s.strain = 0; g.metBy = c.v + c.boost * 9; } s.lost = 0.3; const E = G(), strong = g.metBy > 6.5 * E.resist / power; if (!strong && (s.strain += h * (d.gas > 0.2 ? 1 : 0.2)) < 2.4 * E.resist / power) { if (s.groan <= 0) { s.groan = 0.3 + R() * 0.25; sound.creak?.(1); sound.knock?.('gate', 0.25 + R() * 0.3); fx.spark(x, c.lo + 0.3 + R(), z, 3, '#ffc04a'); } return true; }
    H.nx = -c.sin; H.nz = -c.cos; H.kind = o.kind; H.c = o; s.on = null; s.strain = 0; const hit = () => (g.o?.kind === 'leg' ? (g.o.hurt({ how: 'plow', x: d.x, y: d.y + 1, z: d.z, nx: c.sin, nz: c.cos, v: c.v }), g.o.up && g.o.hurt({ how: 'plow', x: d.x, y: d.y + 1, z: d.z, nx: c.sin, nz: c.cos, v: c.v })) : events.ram(g, H, d)); at(10, hit); s.owe = Math.max(s.owe, c.v * 0.3); s.back += c.v * 0.15; s.rat = 1; s.broke = 0.4; return false;
  }
  // a car folds up against it first, and is then shoved along and off to one side, or goes over (debris.js does the shoving: it does not mind whether the blade is up or down)
  function cars() {
    for (const a of junk.list) {
      const dx = a.x - d.x, dz = a.z - d.z; if (a.carry || a.z < -9000 || dx * dx + dz * dz > 110 || (a.hop || 0) > 1.6 || a.spot.show && !a.awake) continue; const lz = dx * c.sin + dz * c.cos; if (lz < 0) continue;
      for (const q of ACROSS) { const lx = q * c.half, f = c.front + c.wing(lx) - 0.25, x = d.x + c.sin * f + c.cos * lx, z = d.z + c.cos * f - c.sin * lx, i = junk.inside(a, x, z, 0.32); if (!i || c.lo > a.y + 1.75) continue; const rel = (d.vx - (a.vx || 0)) * -i.nx + (d.vz - (a.vz || 0)) * -i.nz; if (!(a.folded2 > s.clock) && (rel > 0.5 || a.drive)) { a.folded2 = s.clock + 0.7; const n = Math.min(a.S.bus ? 1 : 2, a.stage < 1 && c.v < 5.5 ? 1 : 2); if (a.stage < n) junk.wreck(a, n, { x: i.px, z: i.pz, vx: d.vx, vz: d.vz, v: c.v }, d, 'ram'); else if (a.stage < 3) junk.dent?.(a, i.px, i.pz, 0.22 + 0.2 * c.e); if (rel > 1) { snd.plow?.bang?.(clamp(rel / 16, 0.12, 0.9)); fx.scrap(i.px, c.lo + 0.7, i.pz, d.vx * 0.5, d.vz * 0.5, 4 + Math.round(c.e * 8)); } } a.awake = true; a.by = d; break; }
    }
  }

  // ---------------------------------------------------------------- and once a frame: what is not solid, and what there is to push
  // (a stand-in for the truck, the size and shape of the blade, for the mailboxes and trash cans: props.js)
  const box = { x: 0, z: 0, y: 0, yaw: 0, hl: 0.45, hw: 2.6, big: true, plow: true, vx: 0, vz: 0, w: 0, speed: 0, air: false, boost: 0 }, flat = (o) => { const m = o.kind === 'swing' ? 2.2 : o.kind === 'line' ? (W.L.line.x1 - W.L.line.x0) / 2 : o.half || 0, r = o.kind === 'pool' ? W.L.pool.r : o.kind === 'bush' ? 0.5 : 0.1; for (let q = -m; q <= m + 0.01; q += m ? m / 4 : 1) { const dx = o.x + q - c.x, dz = o.z - c.z, lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos; if (Math.abs(lx) < c.half + r && lz > 0 && lz < c.front + c.wing(lx) + r) return true; } return false; };
  const tracks = []; function mark() { const l = tracks.at(-1); if (l && Math.hypot(l.x - d.x, l.z - d.z) < 3) { l.t = s.clock; return; } tracks.push({ x: d.x + c.sin * 3, z: d.z + c.cos * 3, t: s.clock }); if (tracks.length > 40) tracks.shift(); }
  const fresh = (x, z) => { for (const m of tracks) if (s.clock - m.t < 9 && Math.abs(m.x - x) < 15 && Math.abs(m.z - z) < 15) return true; return false; };
  function update(dt) {
    s.clock = (s.clock || 0) + dt; s.groan -= dt; s.clang -= dt; if ((s.lost -= dt) < 0) { s.on = null; s.strain = 0; } balls(); if (!d.plow || plow.s.hid) { s.load = 0; return; } s.rat = Math.max(0, s.rat - dt * 4); plow.s.rat = Math.max(plow.s.rat, s.rat); let load = 0;
    for (const l of LOTS) for (const o of l.list) if (o.hurt && l.near(o, 26)) load += l.scoop(o, c, dt); load += timber.push(c) * 1.2; s.load = Math.min(3.4, load * 0.35);
    if (c.v > 0.3 || Math.abs(d.w) > 0.3) {
      const mid = c.front + 0.15; Object.assign(box, { x: d.x + c.sin * mid, z: d.z + c.cos * mid, y: c.lo, yaw: d.yaw, hw: c.half, vx: d.vx, vz: d.vz, w: d.w, speed: Math.max(d.speed, 1) }); if (Math.hypot(box.vx, box.vz) < 2.5) { box.vx = c.sin * 2.5; box.vz = c.cos * 2.5; } props.visit(box);
      for (const o of W.softs) if (!o.flat && Math.abs(o.x - d.x) < 11 && Math.abs(o.z - d.z) < 11 && flat(o)) at(2, () => events.flatten(o, d.vx, d.vz));
    }
  }
  // ---- what comes out of the ground with a tree: a ball of roots and dirt on the end of it
  const MOST = phone ? 12 : 30, root = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.62, 1).scale(1, 0.62, 1), new THREE.MeshLambertMaterial({ color: '#5a3f28' }), MOST), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Vector3(), S = new THREE.Vector3(); { const P = root.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const k = 0.72 + 0.56 * Math.abs(Math.sin(P.getX(i) * 9.1 + P.getZ(i) * 7.3 + P.getY(i) * 5)); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } root.geometry.computeVertexNormals(); } root.count = 0; root.frustumCulled = false; root.castShadow = !phone; scene.add(root);
  let had = 0; function balls() { let n = 0; for (const t of timber.rooted) { if (n >= MOST) { timber.rooted.delete(t); continue; } const k = Math.min(1, (t.lean || 0) / 1.45), X = t.x + (t.ox || 0), Z = t.z + (t.oz || 0), w = t.s * (t.big ? 1.9 : 1.15); Q.setFromAxisAngle(A.set(t.dz || 0, 0, -(t.dx || 0)), t.lean || 0); M.compose(V.set(X - (t.dx || 0) * 0.16 * k, W.heightAt(X, Z) - 0.25 + 0.55 * w * k, Z - (t.dz || 0) * 0.16 * k), Q, S.set(w, w, w)); root.setMatrixAt(n++, M); } if (n || had) { root.count = n; root.instanceMatrix.needsUpdate = true; } had = n; }
  function dirt(t) { if (!t.roots) return; const y = W.heightAt(t.x, t.z); for (let i = 0; i < (phone ? 8 : 20); i++) fx.emit(t.x + rnd(0.5), y + 0.2, t.z + rnd(0.5), d.vx * 0.4 + rnd(3), 1.5 + R() * 4, d.vz * 0.4 + rnd(3), R() < 0.6 ? '#5a3f28' : '#7a5a38', 0.08 + R() * 0.12, 0.9, { f: 9 }); }
  void UP; void breaks; plow.feed(() => (plow.s.box.down ? s.load : 0));
  return { s, c, step, update, off, dirt, fresh };
}
