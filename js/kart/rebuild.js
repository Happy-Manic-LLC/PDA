// Go-kart test: REBUILD. Everything goes back to how it was, in a ring that runs outwards from you for about two seconds, with the
// noise of a lot of people in a hurry. It asks each part of the world to put back only what the ring has reached; what is left over
// (what has no place of its own, like the traffic) is done at the end. It never touches a save.
export function buildRebuild({ d, fx, words = {}, sound, noise, parts, last, ui, heightAt, surfAt, phone }) {
  const SECS = 2, s = { on: false, t: 0, next: 0, n: 0, r: 0 }, any = (l, f) => (l?.length ? l[(Math.random() * l.length) | 0] : f);
  function puff(x, z) { fx.burst(x, heightAt(x, z) + 0.3, z, surfAt(x, z), 5); fx.plaster?.(x, z, 0, 0, phone ? 2 : 4, false); }
  function begin() { if (s.on) return; Object.assign(s, { on: true, t: 0, next: 0, n: 0, r: 0, x: d.x, z: d.z }); ui.shout(...any(words.begin, ['REBUILDING...', 'NOBODY SAW ANYTHING'])); noise.works(SECS); }
  function update(real) {
    if (!s.on) return; s.t += real; const k = Math.min(1, s.t / SECS); s.r = 10 + 560 * k * k; if (s.t >= s.next || k >= 1) {
      s.next = s.t + 0.07; let near = 0, got = 0; const where = (x, z) => { const l = Math.hypot(x - s.x, z - s.z); if (l > s.r) return false; got++; if (l < 95 && near++ < (phone ? 3 : 7)) puff(x, z); return true; };
      for (const p of parts) p(where); s.n += got; if (got) noise.pop(k); if (got > 4) sound.knock('wood', 0.5);
    }
    if (k >= 1) { s.on = false; last(); noise.ding(); ui.shout(...any(words.done, ['GOOD AS NEW', 'MANAGEMENT PAID FOR NOTHING'])); }
  }
  return { s, begin, update };
}
