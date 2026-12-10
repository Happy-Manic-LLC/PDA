// DIOKO-KOLA, the bubble gum kola written by a machine. Its words are in config/dioko.json; this file only loads them
// and hands them out, as caps ready to print. What the brand does in the game (the hallucinated wins, the machine's own
// caps, picking itself for you, the Y2K flicker) is in js/main.js under "DIOKO-KOLA", and its sliders are T.dioko.
const split = (t) => String(t || '').split('/').map((s) => s.trim()).filter(Boolean);
const pickFrom = (list, last) => {
  const ok = list.length > 1 ? list.filter((x) => x !== last) : list;
  return ok[Math.floor(Math.random() * ok.length)] ?? null;
};
// big when it fits 3 lines of 9, like every other cap; the machine prints anything longer small, and shrinks it to fit
const sizeOf = (lines) => (lines.length <= 3 && Math.max(...lines.map((l) => l.length)) <= 9 ? 'big' : 'small');

export const dioko = {
  data: { sign: '- DIOKO', fakeWins: [], apologies: [], machine: [] },
  last: {},

  async load() {
    try {
      const r = await fetch(`config/dioko.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const d = await r.json();
      for (const k of ['fakeWins', 'apologies', 'machine']) this.data[k] = Array.isArray(d[k]) ? d[k].filter(Boolean) : [];
      this.data.sign = d.sign ?? '- DIOKO';
      return true;
    } catch (e) {
      console.warn('Could not load config/dioko.json: DIOKO-KOLA has nothing of its own to say.', e);
      return false;
    }
  },

  // one cap of a kind: { id, kind: 'machine', lines, size, look }. kind: fakeWins, apologies or machine
  cap(kind) {
    const text = pickFrom(this.data[kind] || [], this.last[kind]);
    if (!text) return null;
    this.last[kind] = text;
    const lines = split(text);
    if (kind === 'machine' && this.data.sign) lines.push(this.data.sign);
    const i = this.data[kind].indexOf(text);
    return { id: `dioko-${kind === 'fakeWins' ? 'win' : kind === 'apologies' ? 'sorry' : 'machine'}-${i + 1}`, kind: 'machine', lines, size: sizeOf(lines),
      look: { style: kind === 'fakeWins' ? 'confident' : 'machine' } };
  },
};
