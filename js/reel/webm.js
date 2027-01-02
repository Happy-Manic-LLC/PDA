// REEL MODE: the file itself. A WebM is a few nested boxes, each with a name, a length and what is in it; this writes them, for one picture track (VP9)
// and one sound track (Opus). Everything is in memory already, so every length is known and the file can be searched from the start.
const cat = (l) => { let n = 0; for (const b of l) n += b.length; const o = new Uint8Array(n); n = 0; for (const b of l) { o.set(b, n); n += b.length; } return o; };
const num = (v) => { const o = []; do { o.unshift(v % 256); v = Math.floor(v / 256); } while (v > 0); return new Uint8Array(o); };
const size = (n) => { const o = new Uint8Array(8); o[0] = 1; for (let i = 7; i > 0; i--) { o[i] = n % 256; n = Math.floor(n / 256); } return o; };
const f64 = (v) => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, v); return b; }, str = (s) => new TextEncoder().encode(s);
const el = (id, ...b) => { const body = cat(b.map((q) => (q instanceof Uint8Array ? q : typeof q === 'number' ? num(q) : str(q)))); return cat([num(id), size(body.length), body]); };
const PRIM = { bt709: 1, smpte170m: 6, bt470bg: 5, bt2020: 9 }, TRANS = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13, linear: 8 }, MAT = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6, 'bt2020-ncl': 9 };

// video, audio = [{ t (ms), key, data }]; w, h, fps; color = the encoder's own word for it; head = Opus's own header; skip = samples of Opus to leave out at the start
export function webm({ w, h, fps, secs, video, audio, color, head, skip = 312, title = '' }) {
  const colour = color ? el(0x55B0, el(0x55B1, MAT[color.matrix] ?? 1), el(0x55BA, TRANS[color.transfer] ?? 1), el(0x55BB, PRIM[color.primaries] ?? 1), el(0x55B9, color.fullRange ? 2 : 1)) : new Uint8Array(0);
  const info = el(0x1549A966, el(0x2AD7B1, 1000000), el(0x4489, f64(secs * 1000)), el(0x7BA9, title), el(0x4D80, 'reel'), el(0x5741, 'I MUST MONSTER TRUCK!'));
  const tracks = el(0x1654AE6B, el(0xAE, el(0xD7, 1), el(0x73C5, 1), el(0x83, 1), el(0x9C, 0), el(0x86, 'V_VP9'), el(0x23E383, Math.round(1e9 / fps)), el(0xE0, el(0xB0, w), el(0xBA, h), colour)),
    ...(audio.length ? [el(0xAE, el(0xD7, 2), el(0x73C5, 2), el(0x83, 2), el(0x9C, 0), el(0x86, 'A_OPUS'), el(0x56AA, Math.round(skip / 48000 * 1e9)), el(0x56BB, 80000000), el(0x63A2, head), el(0xE1, el(0xB5, f64(48000)), el(0x9F, 2), el(0x6264, 32)))] : []));
  const all = [...video.map((q) => ({ ...q, n: 1 })), ...audio.map((q) => ({ ...q, n: 2, key: true }))].sort((a, b) => a.t - b.t || a.n - b.n), clusters = []; let c = null;
  for (const q of all) { if (!c || (q.n === 1 && q.key)) { c = { t: Math.max(0, Math.round(q.t)), l: [] }; clusters.push(c); } const r = Math.round(q.t) - c.t; c.l.push(el(0xA3, new Uint8Array([0x80 | q.n, (r >> 8) & 255, r & 255, q.key ? 0x80 : 0]), q.data)); }
  const boxes = clusters.map((q) => el(0x1F43B675, el(0xE7, q.t), ...q.l)), seek = (l) => el(0x114D9B74, ...l.map(([id, at]) => el(0x4DBB, el(0x53AB, num(id)), el(0x53AC, cat([new Uint8Array(4), new Uint8Array([(at >>> 24) & 255, (at >>> 16) & 255, (at >>> 8) & 255, at & 255])])))));
  const n0 = seek([[1, 0], [1, 0], [1, 0]].map(() => [0x1549A966, 0])).length, cues = (from) => { let at = from; const l = []; clusters.forEach((q, i) => { l.push(el(0xBB, el(0xB3, q.t), el(0xB7, el(0xF7, 1), el(0xF1, cat([new Uint8Array(4), new Uint8Array([(at >>> 24) & 255, (at >>> 16) & 255, (at >>> 8) & 255, at & 255])]))))); at += boxes[i].length; }); return el(0x1C53BB6B, ...l); };
  const nc = cues(0).length, a1 = n0, a2 = a1 + info.length, a3 = a2 + tracks.length, top = seek([[0x1549A966, a1], [0x1654AE6B, a2], [0x1C53BB6B, a3]]);
  return new Blob([el(0x1A45DFA3, el(0x4286, 1), el(0x42F7, 1), el(0x42F2, 4), el(0x42F3, 8), el(0x4282, 'webm'), el(0x4287, 4), el(0x4285, 2)), el(0x18538067, top, info, tracks, cues(a3 + nc), ...boxes)], { type: 'video/webm' });
}
