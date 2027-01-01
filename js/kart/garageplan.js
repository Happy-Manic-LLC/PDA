// Go-kart test: our garage, the numbers. It is a corrugated metal building bolted onto the end of a small brick house, and it is
// that size because of what lives in it: FLIP TOP is 3.8 m wide, 3.9 high and 6.2 long; CAP CRUSHER: SHAKEN 4.0, 4.6 and 6.3, over the
// air filters and the pipes, across the tyres. The door is 1.5 trucks wide and 1.3 high; inside there is room for two side by side,
// two deep, and nearly two on top of each other. This file knows nothing about three.js: world.js builds on it, garage.js draws it.
export const G = {
  x0: 5.1, x1: 16.35, z0: 3, z1: 16.4,             // (x0 is the end wall of the house)
  H: 8.2, TOP: 9.9,                                  // the eaves, and the ridge: it runs from the back to the street
  DX: 10.725, DW: 6, DH: 5.9,                        // the door: its middle, how wide, how high
  NEXT: 11,                                          // the house is alongside up to here (z)
  BAYS: { shaken: { x: 7.72, z: 6.45, yaw: 0 }, flip: { x: 12.05, z: 6.45, yaw: 0 } },         // where the two of them stand
  FRONT: { x: 10.725, z: 12.55, yaw: 0 },          // and where whichever is going out is, with its nose at the door
  PARK: { x0: 7.2, x1: 14.3, z0: 10.2, z1: 15.6 },  // stop in here and you have parked
  OUT: { x: 10.725, z: 20.9, yaw: 0 },              // on the driveway
};
const W = G.x1 - G.x0, MX = (G.x0 + G.x1) / 2, TALL = 2.05;
export const roofAt = (x) => G.H + (G.TOP - G.H) * Math.max(0, 1 - Math.abs(x - MX) / (W / 2));
export const DOOR0 = G.DX - G.DW / 2, DOOR1 = G.DX + G.DW / 2;

// what stops you: short bits of wall, as every house has (houses.js breaks them). The wall it shares with the house does not go
export function planGarage(o, box) {
  const bays = [], runs = [], run = (x0, z0, x1, z1, nx, nz, solid, face) => {
    const l = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(l / 1.33)), r = { x0, z0, x1, z1, nx, nz, l, inner: false, solid, face, bays: [] };
    for (let i = 0; i < k; i++) { const t = (i + 0.5) / k, b = { house: o, run: r, end: false, open: false, solid, inner: false, x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, half: l / k / 2, push: 0, bend: 0, list: [] }; r.bays.push(b); bays.push(b); const c = box(b.x - nx * 0.12, b.z - nz * 0.12, nx ? 0.12 : b.half, nx ? b.half : 0.12, 0, 'wall', G.H + 0.3); c.bay = b; }
    runs.push(r); return r;
  };
  run(G.x0, G.z1, DOOR0, G.z1, 0, 1, false, 'front'); run(DOOR1, G.z1, G.x1, G.z1, 0, 1, false, 'front'); run(G.x0, G.z0, G.x1, G.z0, 0, -1, false, 'back');
  run(G.x0, G.z0, G.x0, G.NEXT, -1, 0, true, 'west'); run(G.x0, G.NEXT, G.x0, G.z1, -1, 0, false, 'west'); run(G.x1, G.z0, G.x1, G.z1, 1, 0, false, 'east');
  const none = { house: o, open: true, stack: true, x: 1e5, z: 1e5, push: 0, bend: 0, list: [] };
  return Object.assign(o, { x0: G.x0, x1: G.x1, z0: G.z0, z1: G.z1, H: G.H, rows: TALL, side: 1, ours: true, tin: true, metal: true, reach: 7.2, fall: 0.5, rooms: [], windows: [], bays, runs, hurt: false, model: null, chimney: { x: 1e5, z: 1e5 }, stack: none, cover: (x, z) => (x > G.x0 - 0.3 && x < G.x1 + 0.3 && z > G.z0 - 0.3 && z < G.z1 + 0.3 ? roofAt(x) : -99) });
}

// The camera is not allowed through it, from either side: how much of the way from a to b is clear (1 = all of it). The doorway is a
// hole, and so is whatever has been knocked out of it (gone, garage.js)
export const room = { gone: null, up: 99,          // (up = how high the bottom of the door is: garagedoor.js)
  within: (x, z, m = 0) => x > G.x0 - m && x < G.x1 + m && z > G.z0 - m && z < G.z1 + m };
export function clear(ax, ay, az, bx, by, bz, pad = 0.35) {
  const inside = room.within(ax, az) && ay < G.TOP; if (!inside && (Math.min(ax, bx) > G.x1 + 1 || Math.max(ax, bx) < G.x0 - 1 || Math.min(az, bz) > G.z1 + 1 || Math.max(az, bz) < G.z0 - 1)) return 1;
  let f = 1; const s = inside ? 1 : -1, dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1;
  const plane = (a, d, at, open) => { if (Math.abs(d) < 1e-6) return; const t = (at - a) / d; if (t <= 0 || t > 1 + pad / l) return; const x = ax + dx * t, y = ay + dy * t, z = az + dz * t; if (x < G.x0 - 0.1 || x > G.x1 + 0.1 || z < G.z0 - 0.1 || z > G.z1 + 0.1 || y > roofAt(x) || open?.(x, y, z) || room.gone?.(x, y, z)) return; f = Math.min(f, Math.max(0.08, t - pad / l)); };
  const e = 0.12 * s; plane(ax, dx, G.x0 + e); plane(ax, dx, G.x1 - e); plane(az, dz, G.z0 + e); plane(az, dz, G.z1 - e, (x, y) => Math.abs(x - G.DX) < G.DW / 2 - 0.25 && y < Math.min(G.DH, room.up) - 0.25);
  if (room.up < 90 && room.up > 1) plane(ay, dy, G.DH + 0.3, (x, y, z) => Math.abs(x - G.DX) > G.DW / 2 || z < G.z1 - room.up);          // (and the door itself, lying up there under the ceiling)
  // the two halves of the roof: y = TOP - k |x - MX|, a little below it from the inside
  const k = (G.TOP - G.H) / (W / 2); for (const q of [-1, 1]) { const a = ay + k * q * (ax - MX), b = dy + k * q * dx, at = G.TOP - 0.3 * s; if (Math.abs(b) < 1e-6) continue; const t = (at - a) / b; if (t <= 0 || t > 1 + pad / l) continue; const x = ax + dx * t, z = az + dz * t; if ((x - MX) * q < -0.01 || !room.within(x, z, 0.1) || room.gone?.(x, G.H + 0.6, z)) continue; f = Math.min(f, Math.max(0.08, t - pad / l)); }
  return f;
}
