// Go-kart test: how a car gives way. Every vehicle is cut along its length into zones, and each zone has its own strength.
//   soft    a trunk, a pickup's bed, the walls of the RV and the bus: they fold as soon as something heavy is on them
//   engine  the block in the front third: it holds the wheel up, then goes all at once, and stays a lump
//   pillar  the posts round the cabin: they hold, bend, hold again, and fold
//   axle    what is under a trunk or the back of a bus: a short knock on the way down
// A zone has a list of heights (caps) it can be at. A wheel presses the metal under it down to the one it is at now; a hard zone
// then stands there, groaning, until it has carried the weight for long enough, and drops to the next. Only what the wheel (or
// the tank's track) is on goes down: the rest of the car waits its turn. junk.js draws it and hangs the parts on it.
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), NV = 3;
export const CRUSH = { soft: 1, engine: 1, pillar: 1, axle: 1, hold: 0.3, tank: 0.4, frame: 0.3, frameBig: 0.4, block: 0.45, glass: 0.1 };

// the zones, front to back: [kind, from here back to there, how strong it is of its kind]
function layout(S) {
  const { HL, z1, z0 } = S, end = -HL - 1; switch (S.id) {
    case 'hatch': return [['engine', z1 - 0.05], ['pillar', -0.45], ['pillar', end, 0.7]];
    case 'wagon': return [['engine', z1 - 0.05], ['pillar', -0.6], ['pillar', end, 0.75]];
    case 'pickup': return [['engine', z1 - 0.05], ['pillar', z0 - 0.05], ['soft', end]];
    case 'dvan': return [['engine', 1.55], ['pillar', 0.5], ['soft', end]];
    case 'pvan': return [['engine', 1.45], ['pillar', 0.1], ['pillar', -1.25, 0.7], ['soft', end]];
    case 'bus': return [['engine', z1 - 0.1], ['pillar', 1.7], ['soft', 0.1], ['pillar', -0.9, 0.7], ['soft', -2.0], ['axle', -3.5], ['pillar', end, 0.6]];
    case 'rv': return [['cab', 2.2], ['soft', -1.4], ['axle', -3.2], ['soft', end]];
    default: return [['engine', z1 - 0.05], ['pillar', z0 + 0.1], ['soft', end]];
  }
}
const PLAN = {};
export function zonesOf(S) {
  if (PLAN[S.id]) return PLAN[S.id]; const list = layout(S).map(([kind, to, k = 1], n, all) => ({ kind, k, n, b: n ? all[n - 1][1] : S.HL + 1, a: to, rows: [] })), of = new Uint8Array(S.NU);
  for (let i = 0; i < S.NU; i++) { const z = i * S.DU - S.HL, q = list.findIndex((o) => z <= o.b && z > o.a); of[i] = q; list[q].rows.push(i); }
  // hold = [what is holding, for how much of the hold time] before each drop
  for (const o of list) o.holds = o.kind === 'engine' ? [['engine', 1]] : o.kind === 'cab' ? [['pillar', 0.8], ['engine', 1]] : o.kind === 'pillar' ? [['pillar', 1], ['pillar', 0.6]] : o.kind === 'axle' ? [['pillar', 0.5], ['axle', 0.6]] : S.big ? [['soft', 0.14]] : [['axle', 0.35]];
  return (PLAN[S.id] = { list, of });
}
// how high each bit of it may stand while its zone is at each step (Q: a little unevenness, its own for every car)
export function capsOf(S, C, Q) {
  const { list, of } = zonesOf(S), caps = [0, 1, 2].map(() => new Float32Array(S.NU * NV)), least = new Float32Array(S.NU * NV), rail = S.big ? C.frameBig : C.frame;
  for (let i = 0; i < S.NU; i++) for (let j = 0; j < NV; j++) {
    const k = i * NV + j, z = i * S.DU - S.HL, o = list[of[i]], R = S.REST[i], B = S.BELT[i], low = Math.min(R, (z > S.HL / 3 ? Math.max(C.block, rail) : rail) + 0.05 * Q()); let a, b = low;
    if (o.kind === 'engine') a = R * 0.98; else if (o.kind === 'cab') { a = R - 0.1; b = Math.min(R * 0.95, 1.3); } else if (o.kind === 'pillar') { a = R - 0.06; b = Math.min(a, B + 0.4 * (S.roof - B) - 0.04 * Q()); } else if (o.kind === 'axle') { a = R - 0.1; b = 1.0; } else a = S.big ? Math.min(R, 1.15) : Math.min(R, S.wr + 0.22);
    caps[0][k] = Math.max(low, a); caps[1][k] = o.holds.length > 1 ? Math.max(low, b) : low; caps[2][k] = low; least[k] = low;
  }
  return { caps, least };
}

// h: what junk.js lends it: tall, local, mark, gone(c, zone, step, d), ended(c, d)
export function buildCrush({ T, on, tall, local, mark, gave, staged }) {
  const K = () => T.crush, W = new Float32Array(8), at = new Float32Array(8), across = new Float32Array(8), fast = new Float32Array(8);
  const say = (c, d, fn) => on.as(d || c.by, fn), spot = (c, u, v, y) => ({ x: c.x + c.s * u + c.c * v, y: c.y + (y ?? tall(c, u, v)), z: c.z + c.c * u - c.s * v });
  function fresh(c, Q) { const S = c.S, m = capsOf(S, K(), Q); c.caps = m.caps; c.least = m.least; c.Z = zonesOf(S).list.map((o) => ({ o, l: 0, t: 0, given: false, soft: false, held: 0, creak: 0 })); c.win = 0; }
  const cap = (c, i, k) => c.caps[Math.min(2, c.Z[zonesOf(c.S).of[i]].l)][k];
  // something else has bent it (a barrel, a shell, a ram): which steps are behind it already?
  function sync(c, H = c.H) { for (const Z of c.Z) { while (Z.l < Z.o.holds.length) { let n = 0, m = 0; for (const i of Z.o.rows) for (let j = 0; j < NV; j++) { const k = i * NV + j; m++; if (H[k] < c.caps[Z.l + 1][k] + 0.08) n++; } if (n < m * 0.6) break; Z.l++; Z.t = 0; } if (Z.l >= Z.o.holds.length) Z.given = true; } }

  // one step down, all of it at once where the weight is, less of it further off
  function give(c, Z, u, v, d, v0) {
    const S = c.S, [kind] = Z.o.holds[Z.l]; Z.l++; Z.t = 0; Z.held = 0; const last = Z.l >= Z.o.holds.length, wide = d?.tank ? 9 : Z.o.kind === 'engine' ? 0.95 : 0.75, live = c.squash > 0;
    for (let i = 0; i < S.NU; i++) for (let j = 0; j < NV; j++) { const k = i * NV + j; if (!live) c.goal[k] = c.H[k]; if (!Z.o.rows.includes(i)) continue; const f = d?.tank ? (foot(c, d, i, j) ? 1 : 0) : clamp(1.7 - Math.abs(i * S.DU - S.HL - u) / wide); c.goal[k] = Math.min(c.goal[k], c.H[k] - f * Math.max(0, c.H[k] - c.caps[Math.min(2, Z.l)][k])); }
    c.squash = Math.max(c.squash, 0.07); if (last) Z.given = true; mark(c); gave(c, Z, d, last); const p = spot(c, clamp(u, -S.HL, S.HL), clamp(v, -S.HW, S.HW)); say(c, d, () => on.zone?.('give', c, p, { kind, last, step: Z.l, v: v0, soft: kind === 'soft', light: kind === 'axle' || kind === 'soft', big: S.big })); if (last) count(c, d);
  }
  const count = (c, d) => { let n = 0; for (const Z of c.Z) if (Z.given) n++; staged(c, n === c.Z.length ? 3 : n >= 2 ? 2 : 0, d); };

  // the roof is one sheet and hangs on both its neighbours: nothing stands up like a wall beside a hole
  function drape(c) {
    const { NU, DU, big, REST } = c.S, H = c.H, slope = (big ? 1.55 : 2.1) * DU, up = (i, from) => Math.max(slope, REST[i] - REST[from] + 0.02); const of = zonesOf(c.S).of; let n = 0; const low = (k, to) => { to = Math.max(to, c.least[k]); if (H[k] > to) { H[k] = to; n++; } };
    for (let i = 0; i < NU; i++) { const k = i * NV, a = H[k], b = H[k + 2]; low(k + 1, Math.max(Math.min(a, b) + (c.Z[of[i]].given ? 0.1 : 0.34), (a + b) / 2 + 0.03)); const m = H[k + 1] + (big ? 1.25 : 0.7); low(k, m); low(k + 2, m); }
    for (let j = 0; j < NV; j++) { for (let i = 1; i < NU; i++) low(i * NV + j, H[(i - 1) * NV + j] + up(i, i - 1)); for (let i = NU - 2; i >= 0; i--) low(i * NV + j, H[(i + 1) * NV + j] + up(i, i + 1)); }
    return n;
  }
  // the panes: each when the frame round it has bent far enough
  function panes(c, d) {
    const S = c.S, wins = S.wins, all = (1 << (2 + wins.length * 2)) - 1; if (c.part.glass || c.win === all) return; const most = K().glass * Math.max(1, (S.roof - S.belt) / 0.6), rest = (u) => { const a = clamp((u + S.HL) / S.DU, 0, S.NU - 1.001), i = a | 0; return S.REST[i] + (S.REST[i + 1] - S.REST[i]) * (a - i); };
    const look = (w, u, v) => { if (c.win & (1 << w)) return; const s = v || 0, h = v ? tall(c, u, v * S.HW) : Math.min(tall(c, u, -S.HW), tall(c, u, S.HW)); if (rest(u) - h < most) return; c.win |= 1 << w; mark(c, true); const p = spot(c, u, s * S.HW, Math.max(0.35, Math.min(h, S.belt + 0.3))); say(c, d, () => on.zone?.('glass', c, p, { n: w, big: S.big, out: s })); };
    look(0, S.r1 - 0.1, 0); look(1, S.r0 + 0.1, 0); wins.forEach(([a, b], i) => { look(2 + i * 2, (a + b) / 2, 1); look(3 + i * 2, (a + b) / 2, -1); });
  }

  // which zones carry it now, and for how long they still will. pace = how much faster than standing still
  function carry(c, d, dt, soft, hard) {
    const C = K(), v = Math.hypot(d.vx, d.vz); for (const Z of c.Z) {
      const n = Z.o.n, w = W[n]; if (!(w > 0.04)) { Z.held = Math.max(0, Z.held - dt); continue; }
      if (Z.l >= Z.o.holds.length) continue; const [kind, k] = Z.o.holds[Z.l], need = C.hold * k * Z.o.k * C[kind] * hard;
      if (!Z.soft) { Z.soft = true; const p = spot(c, at[n], across[n]); say(c, d, () => on.zone?.('fold', c, p, { v, kind, big: c.S.big, soft: Z.o.kind === 'soft' })); if (Z.o.kind === 'engine' || Z.o.kind === 'cab') gave(c, Z, d, false, true); }
      if (!fast[n]) continue;                                            // (still folding: nothing is holding it yet)
      if (Z.held <= 0 && kind !== 'soft' && k > 0.4) { const p = spot(c, at[n], across[n]); say(c, d, () => on.zone?.('hold', c, p, { kind, secs: need, big: c.S.big })); } Z.held = 0.12;
      Z.t += dt * Math.min(1.5, w) * fast[n] * soft; if (Z.t >= need) give(c, Z, at[n], across[n], d, v);
    }
  }
  const clear = () => { W.fill(0); fast.fill(0); };

  // CAP CRUSHER, up on it. Each tyre presses where it is; the axle and the chassis lean on whatever stands up between the wheels
  function roll(d, c, dt, up, sy, cy) {
    const S = c.S, { HL, HW, DU, NU } = S, C = K(), of = zonesOf(S).of, R = 0.8, v = Math.hypot(d.vx, d.vz), pace = (1 + (v / 5) ** 1.6) * (d.nitro ? 1.7 : 1), quick = 1 + v * 0.28; let fell = 0, wall = 0; clear(); c.by = d;
    for (const q of up) {
      const [qv, qu] = local(c, q.x, q.z), low = q.y + q.trav - R - c.y; if (Math.abs(qu) > HL + 0.75 || Math.abs(qv) > HW + 0.68) continue; const on = clamp(qv, -HW, HW), climbing = q.wall > 0.06 ? Math.min(1, 0.22 + 0.07 * v) * (1 + 0.12 * v * q.wall) : 1, hit = 1 + (climbing < 1 ? 0 : Math.max(0, q.cv - 3) * 0.9); if (q.wall > wall) wall = q.wall;
      for (let i = 0; i < NU; i++) {
        const e = i * DU - HL - qu, ae = Math.abs(e); if (ae > 0.74) continue; const shape = low + R - Math.sqrt(R * R - ae * ae), n = of[i], Z = c.Z[n];
        for (let j = 0; j < NV; j++) {
          const dv = Math.abs(on - (j - 1) * HW); if (dv > HW * 0.75) continue; const k = i * NV + j; if (c.H[k] < shape - 0.07) continue;
          const w = Math.max(0.35, q.load) * 0.5 * (1 - ae * 0.75) * (1 - 0.6 * dv / HW); if (w > W[n]) { at[n] = qu; across[n] = qv; } W[n] = Math.max(W[n], w * 2 * (up.length > 1 ? 1 : 0.7));
          const floor = c.caps[Math.min(2, Z.l)][k], sag = Z.l < Z.o.holds.length ? 0.05 * clamp(Z.t / Math.max(0.05, C.hold)) : 0, to = Math.max(c.least[k], floor - sag), rate = (Z.o.kind === 'soft' ? 4.6 / Math.max(0.2, C.soft) : Z.l ? 7 : 2.6) * quick * hit;
          if (c.H[k] > to) { const was = c.H[k]; c.H[k] = Math.max(to, was - rate * dt); fell += was - c.H[k]; } if (c.H[k] < floor + 0.03) fast[n] = Math.max(fast[n], pace * hit * climbing);
        }
      }
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const k = i * NV + j, u = i * DU - HL, w = (j - 1) * HW, x = c.x + c.s * u + c.c * w - d.x, z = c.z + c.c * u - c.s * w - d.z, lx = Math.abs(x * cy - z * sy), lz = x * sy + z * cy; if (lx > 1.0 || Math.abs(lz) > 2.6) continue;
      const pen = c.H[k] + c.y - (d.y + (Math.abs(Math.abs(lz) - 1.92) < 0.4 ? 0.68 : 0.95) + Math.sin(d.pitch) * lz); if (pen < 0) continue; const n = of[i], Z = c.Z[n], p = Math.min(1.1, 0.35 + pen * 2.5); if (p > W[n]) { W[n] = p; at[n] = u; across[n] = w; }
      const floor = c.caps[Math.min(2, Z.l)][k], was = c.H[k]; if (was > floor) { c.H[k] = Math.max(floor, was - Math.min(pen + 0.01, 5 * quick * dt)); fell += was - c.H[k]; } if (c.H[k] < floor + 0.05) fast[n] = Math.max(fast[n], pace * (1 + pen));
    }
    // what a wheel has been over, in a zone that has given, goes down behind it: no ridges left standing between one step and the next
    { const way = Math.sign(d.vx * c.s + d.vz * c.c) || 1; for (const q of up) { const qu = local(c, q.x, q.z)[1]; for (let i = 0; i < NU; i++) { const Z = c.Z[of[i]], e = (qu - (i * DU - HL)) * way; if (!Z.given || e < 0.25 || e > 3.4) continue; for (let j = 0; j < NV; j++) { const k = i * NV + j, to = c.least[k]; if (c.H[k] > to) { const was = c.H[k]; c.H[k] = Math.max(to, was - (2.5 + v) * dt); fell += (was - c.H[k]) * 0.3; } } } } }
    carry(c, d, dt, 1, 1); after(c, d, fell, 0.012);
    // up against something that has not given yet, it loses speed: that is the resistance you feel
    if (wall > 0.3 && v > 1.6) { const k = 1 - Math.min(0.2, dt * 2.4 * Math.min(1.3, wall - 0.3)); d.vx *= k; d.vz *= k; }
  }
  function after(c, d, fell, drag) { if (fell > 0) { mark(c); c.squash = c.squash > 0 ? c.squash : 0; const k = 1 - Math.min(drag, fell * 0.012); d.vx *= k; d.vz *= k; } if (fell > 0 || c.squash > 0) { if (drape(c)) mark(c); panes(c, d); } }

  // is this bit of it under the tank?
  function foot(c, d, i, j) { const u = i * c.S.DU - c.S.HL, w = (j - 1) * c.S.HW, x = c.x + c.s * u + c.c * w - d.x, z = c.z + c.c * u - c.s * w - d.z, sy = Math.sin(d.yaw), cy = Math.cos(d.yaw); foot.z = x * sy + z * cy; return Math.abs(x * cy - z * sy) < 2.55 && Math.abs(foot.z) < 4.95; }
  // the tank: its weight is spread, so it takes a zone at a time, all of it that is under the tracks
  function tread(d, c, dt) {
    const S = c.S, { NU } = S, C = K(), v = Math.hypot(d.vx, d.vz), pace = (1 + v / 5) * (d.nitro ? 1.5 : 1); let fell = 0; clear(); c.by = d;
    for (const Z of c.Z) {
      const n = Z.o.n, rows = Z.o.rows; let on1 = 0, deep = 0, mid = 0; const stiff = Z.l < Z.o.holds.length && Z.o.kind !== 'soft'; for (const i of rows) { let hit = false; for (let j = 0; j < NV; j++) if (foot(c, d, i, j) && !(stiff && Math.abs(foot.z) > 3.35)) { const al = Math.abs(foot.z), y = d.y - c.y + Math.sin(d.pitch) * foot.z + (al > 3.7 ? (al - 3.7) * 0.7 : 0), pen = c.H[i * NV + j] - y; if (pen > -0.09) { hit = true; if (pen > deep) deep = pen; } } if (hit) { on1++; mid += i * S.DU - S.HL; } }
      if (!on1) continue; const part = on1 / rows.length; at[n] = mid / on1; across[n] = 0; const held = Z.l < Z.o.holds.length, soft = Z.o.kind === 'soft'; if (part < (soft ? 0.2 : 0.3) && deep < 0.45) continue; W[n] = 1.2; let low = 0, m = 0;
      for (const i of rows) for (let j = 0; j < NV; j++) { if (!foot(c, d, i, j)) continue; const k = i * NV + j, floor = c.caps[Math.min(2, Z.l)][k], sag = held ? 0.05 * clamp(Z.t / 0.1) : 0, to = Math.max(c.least[k], floor - sag), was = c.H[k]; m++; if (was > to) { c.H[k] = Math.max(to, was - (soft ? 6 : 4) * (1 + v * 0.2) * dt); fell += was - c.H[k]; } if (c.H[k] < floor + 0.04) low++; }
      if (low > m * 0.6) fast[n] = pace * (deep > 0.1 && Z.l === 0 && !soft ? Math.min(1, 0.16 + 0.06 * v) : 1);          // (it has to get up on it first: the overhanging nose is no weight at all)
    }
    carry(c, d, dt, 1, C.tank / Math.max(0.3, T.tank.weight) ** 0.5); after(c, d, fell, 0.003); return fell;
  }
  return { fresh, sync, give, roll, tread, drape, panes, cap };
}
