// Go-kart test: the load check. Every piece of the world says where it stands, whether it has been made and whether it is being drawn;
// twice a second this goes through the ones within 300 m of you. Red = you could see it, and it is not there: that is a bug. Yellow =
// it has not been made yet, but it is behind a hill, a house or the haze, so nobody can tell. The WORLD folder switches it on.
import { LAND } from './bowl.js';
import { V } from './valley.js';
import { N } from './north.js';
import { F } from './raceway.js';
import { PG } from './roads.js';

export const REACH = 300;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// is something that big to be seen from here, over the hills?
export function buildSight({ phone, clear, cam, heightAt }) {
  function hidden(x, z, y) { const p = cam.position, l = Math.hypot(x - p.x, z - p.z), n = clamp(Math.round(l / 9), 2, 40); for (let i = 1; i < n; i++) { const t = i / n; if (heightAt(p.x + (x - p.x) * t, p.z + (z - p.z) * t) > p.y + (y - p.y) * t + 0.6) return true; } return false; }
  function sight(b, tall, l) {
    const far = Math.min(clear(), phone ? 90 : 999) - 6; if (l < 12) return true; if (l > far) return false; const p = cam.position;
    for (const [x, z] of [[clamp(p.x, b[0], b[1]), clamp(p.z, b[2], b[3])], [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2], [clamp(p.x + 60, b[0], b[1]), clamp(p.z - 60, b[2], b[3])], [clamp(p.x - 60, b[0], b[1]), clamp(p.z + 60, b[2], b[3])]]) if (Math.hypot(x - p.x, z - p.z) < far && !hidden(x, z, heightAt(x, z) + tall)) return true;
    return false;
  }
  return sight;
}

export function buildWatch({ phone, clear, d, cam, air, heightAt, county, north, valley, arena, bottle, grounds, blocks, on }) {
  const el = document.createElement('pre'); el.id = 'watch'; el.hidden = true; document.body.append(el);
  // how tall it stands: what might show over a hill
  const big = [
    { name: 'STADIUM', b: [LAND.x0, LAND.x1, LAND.z0, LAND.z1], tall: 40, made: () => !arena.left, shown: () => arena.root.visible },
    { name: 'BEHIND THE QUARRY', b: [V.x0, V.x1, V.z0, V.z1], tall: 4, made: () => !valley.left, shown: () => valley.root.visible },
    // (until it is built there is a plain meadow lying where it goes, and grass where the proving grounds go)
    { name: 'THE BOTTLENECK', b: [F.x0, F.x1, F.z0, F.z1], tall: 5, made: () => !bottle.left, shown: () => bottle.on },
    { name: 'PROVING GROUNDS', b: [PG.west, 640, PG.north, 214], tall: 8, made: () => !grounds.left, shown: () => grounds.root.visible },
  ];
  const sight = buildSight({ phone, clear, cam, heightAt });
  function look() {
    const red = [], yellow = new Map(), p = cam.position, bowl = !county.root.visible;
    const one = (name, b, tall, made, shown) => {
      const l = Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[1]), Math.max(b[2] - p.z, 0, p.z - b[3])); if (l > REACH || (made && shown)) return;
      // (indoors, the walls are in the way of everything else; and at home the woods and the houses are)
      if (!(bowl && name !== 'STADIUM') && l < air.far && sight(b, tall, l)) red.push([l, name, made ? 'SWITCHED OFF' : 'NOT BUILT']); else if (!made) { const o = yellow.get(name) || { n: 0, l: 1e9 }; o.n++; o.l = Math.min(o.l, l); yellow.set(name, o); }
    };
    for (const o of big) one(o.name, o.b, o.tall, o.made(), o.shown());
    for (const c of county.squares) one('COUNTRY', [c.x0, c.x1, c.z0, c.z1], 0.5, c.st === 'built', c.on || (c.g && c.g.visible));
    for (const c of north.chunks) one(c.cz > N.gateZ ? 'WOODS' : 'QUARRY', [c.cx - 16, c.cx + 16, c.cz - 16, c.cz + 16], c.cz > N.gateZ ? 5 : 1, c.state === 2, c.group.visible);
    for (const m of blocks) { const s = m.geometry.boundingSphere, r = s.radius * 0.6; one('HOUSES AND STREET', [s.center.x - r, s.center.x + r, s.center.z - r, s.center.z + r], 3, true, m.visible); }
    red.sort((a, b) => a[0] - b[0]); return { red, yellow: [...yellow].map(([name, o]) => [o.l, name, o.n]).sort((a, b) => a[0] - b[0]) };
  }
  let t = 0, last = { red: [], yellow: [] }, seen = 0;
  return {
    look, get last() { return last; }, get seen() { return seen; },
    // all = say so when everything is there, too; otherwise it only speaks up when something is missing. open = the tuning panel is open: nobody else is told
    update(dt, all, open) {
      if ((t -= dt) > 0) return; t = 0.5; last = look(); if (last.red.length) { seen++; on?.(last.red); }
      el.hidden = !open || !(all || last.red.length); if (el.hidden) return; el.className = last.red.length ? 'red' : last.yellow.length ? 'yellow' : '';
      el.textContent = last.red.length ? `MISSING, AND YOU COULD SEE IT\n${last.red.slice(0, 6).map(([l, n, w]) => `${n}, ${Math.round(l)} M: ${w}`).join('\n')}` : last.yellow.length ? `NOT BUILT YET, OUT OF SIGHT\n${last.yellow.map(([l, n, k]) => `${n}${k > 1 ? ` x${k}` : ''}, ${Math.round(l)} M`).join('\n')}` : `ALL LOADED WITHIN ${REACH} M`;
    },
  };
}

