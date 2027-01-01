// Go-kart test: the two streets of the neighborhood and the four that cross between them, in numbers. Everybody who puts something down beside a
// street asks here where the street is. It imports nothing. x runs right, z towards you, metres.
//
// A street is five monster trucks wide from curb to curb (the widest of them is 3.8 m over the tires). Past the last cross street each
// end narrows down, smoothly, to the county road it turns into.
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const HW = 9.4, R = 8;                                       // half a street, and how round its corners are
export const COUNTY = 4.3;                                          // half a county road
export const Z1 = 34.8, Z2 = 113, CROSS = [-134, -50, 30, 134];     // the middle of our street, of the second one, and of the cross streets
export const N1 = Z1 - HW, S1 = Z1 + HW, N2 = Z2 - HW, S2 = Z2 + HW;          // their curbs: ours is N1 on our side
export const ALLEY = 73.6, END = 155.4, WIDE = 160;                 // the dirt alley, the hedge at the end of it all, and how far out the streets are ours
const E0 = 151.4, E1 = { [-1]: 168, 1: 171.4 };                     // where they start to narrow, and where they are done (there is a bridge at the right-hand end)
export const wide = (x) => { const s = x < 0 ? -1 : 1; return HW + (COUNTY - HW) * sst(E0, E1[s], Math.abs(x)); };
// how far from the tarmac a point is (under 0 = on it), with the corners rounded off
export function edge(x, z) {
  const w = wide(x), a = Math.abs(z - Z1) - w, b = Math.abs(z - Z2) - w; let d = Math.min(a, b);
  if (z > Z1 && z < Z2) {
    let c = 1e9; for (const q of CROSS) c = Math.min(c, Math.abs(x - q) - HW);
    if (c < d) d = c; const e = Math.min(a, b);
    if (c >= 0 && e >= 0 && c < R && e < R) d = Math.min(d, R - Math.hypot(R - c, R - e));          // (a corner: outside the round bit of grass)
  }
  return d;
}
// how far it is (along the street) to the nearest corner of a junction: 0 = in it
export function corner(x, z) { let m = 1e9; if (Math.abs(z - Z1) < HW + 4 || Math.abs(z - Z2) < HW + 4) for (const q of CROSS) m = Math.min(m, Math.max(0, Math.abs(x - q) - HW)); if (CROSS.some((q) => Math.abs(x - q) < HW + 4)) m = Math.min(m, Math.max(0, z - S1 < 0 ? 0 : z - S1), Math.max(0, N2 - z < 0 ? 0 : N2 - z)); return m; }
