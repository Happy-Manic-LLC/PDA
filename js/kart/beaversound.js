// Go-kart test: what the beavers sound like. The gnawing and the slap are made here (nobody has a recording of a beaver with a
// grudge); trees and water are the recordings the game already has, slower and lower for the dam going.
import { LIST } from './sfx.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random, n0 = (name, n) => Array.from({ length: n }, (_, i) => `${name}_0${i + 1}`);
const SPLASH = n0('splash', 3), DEEP = n0('splash_big', 2);
export function buildBeaverSound({ T, sound, cam }) {
  let ac = null, out = null, wood = null; const loops = [null, null], sfx = sound.sfx, N = () => T.sound.nature * (sound.lull ?? 1), H = () => T.sound.hits;
  const ready = () => { if (!sound.context || !sound.out) return false; if (!ac) { ac = sound.context; out = sound.out; } return ac.state === 'running'; };
  const where = (p, reach) => { const e = cam.matrixWorld.elements, dx = p.x - e[12], dy = p.y - e[13], dz = p.z - e[14], l = Math.hypot(dx, dy, dz) || 1; return { l, g: clamp(1 - l / reach) ** 1.15, pan: clamp((dx * e[0] + dy * e[1] + dz * e[2]) / l * 0.85, -1, 1), cut: 1400 + 14000 * clamp(1 - l / reach) ** 1.5 }; };
  const play = (what, v, o) => (T.sound.real ? sfx.play(what, { volume: v, big: true, ...o }) : null);
  // 1.7 seconds of teeth on wood: about eleven bites a second in runs, each a scrape and a knock through a hollow trunk
  function gnawing() {
    const r = ac.sampleRate, n = Math.round(r * 1.68), b = ac.createBuffer(1, n, r), d = b.getChannelData(0); let t = 0.01, k = 0;
    while (t < 1.6) { const at = Math.round(t * r), len = Math.round(r * 0.06), v = 0.55 + R() * 0.45, f1 = 640 + R() * 180, f2 = 1650 + R() * 500; let lp = 0, hp = 0; for (let i = 0; i < len && at + i < n; i++) { const s = i / r, w = R() * 2 - 1; lp += (w - lp) * 0.42; hp = lp - hp * 0.2; const scrape = hp * (s < 0.006 ? s / 0.006 : Math.exp(-(s - 0.006) * 62)) * (0.65 + 0.35 * Math.sin(s * 6.283 * 210)), knock = Math.sin(6.283 * f1 * s) * Math.exp(-s * 95) * 0.75 + Math.sin(6.283 * f2 * s) * Math.exp(-s * 150) * 0.4; d[at + i] += v * (scrape * 0.95 + knock); } t += ++k % 7 === 0 ? 0.17 : 0.082 + R() * 0.018; }
    let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= 0.9 / m; return b;
  }
  function gnaw(i, o, k = 1) {
    if (!ready()) return; let l = loops[i]; if (!o || k <= 0) { if (l && l.on) { l.on = false; l.g.gain.setTargetAtTime(0, ac.currentTime, 0.05); } return; }
    if (!l) { wood ||= gnawing(); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = wood; s.loop = true; s.playbackRate.value = i ? 1.1 : 0.94; f.type = 'lowpass'; g.gain.value = 0; s.connect(f).connect(g).connect(p).connect(out); s.start(0, R()); l = loops[i] = { s, f, g, p, on: false }; }
    const w = where(o, 26), t = ac.currentTime; l.on = w.g > 0; l.g.gain.setTargetAtTime(2.4 * w.g * k * N(), t, 0.05); l.f.frequency.setTargetAtTime(w.cut, t, 0.08); l.p.pan.setTargetAtTime(w.pan, t, 0.06); l.level = w.g * k;
  }
  // a wet slap: a crack you feel, the flat of the tail after it, and the water that went up coming down
  function slap(p, k = 1, dry = false) {
    if (!ready()) return; const w = where(p, 75); if (w.g < 0.01) return; const t = ac.currentTime + 0.004, g = ac.createGain(), f = ac.createBiquadFilter(), q = ac.createStereoPanner(); g.gain.value = 1.9 * k * w.g * N(); f.type = 'lowpass'; f.frequency.value = w.cut; q.pan.value = w.pan; f.connect(g).connect(q).connect(out);
    const hush = (type, f0, f1, Q, v, a, secs, at = 0) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = sound.noise; s.loop = true; b.type = type; b.Q.value = Q; b.frequency.setValueAtTime(f0, t + at); b.frequency.exponentialRampToValueAtTime(f1, t + at + secs); e.gain.setValueAtTime(0.0001, t + at); e.gain.linearRampToValueAtTime(v, t + at + a); e.gain.exponentialRampToValueAtTime(0.0008, t + at + secs); s.connect(b).connect(e).connect(f); s.start(t + at, R()); s.stop(t + at + secs + 0.02); };
    hush('highpass', 1500, 900, 0.5, 1.25, 0.0012, 0.05); hush('bandpass', 1150, 420, 0.8, 1.5, 0.002, 0.11); { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.setValueAtTime(230, t); o.frequency.exponentialRampToValueAtTime(74, t + 0.09); e.gain.setValueAtTime(1.0, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.13); o.connect(e).connect(f); o.start(t); o.stop(t + 0.14); }
    if (!dry) { hush('bandpass', 2600, 1300, 0.6, 0.42, 0.03, 0.42, 0.05); play(SPLASH, 0.85 * k * H(), { position: p, rate: 1.18, key: 'slap', cooldown: 0.05 }); }
  }
  return { gnaw, slap, get loops() { return loops; },
    plop(p) { if (ready()) play(SPLASH, 0.8 * H(), { position: p, rate: 0.95, key: 'plop' }); },
    creak(p) { if (ready()) play(LIST.groan, 1.5 * H(), { position: p, key: 'beavergroan', cooldown: 1 }); },
    fall(p) { if (ready()) sound.treeDown(0.55, p, false); }, bonk(v) { if (ready()) sound.knock('ball', 0.4 + 0.5 * v); },
    pack(p) { if (ready()) { play(['wood_01', 'wood_02'], 0.4 * H(), { position: p, rate: 1.25, key: 'pack' }); play(['mud_01', 'mud_02', 'mud_03', 'mud_04'], 0.6 * H(), { position: p, rate: 0.85, delay: 0.12, key: 'packmud' }); } },
    enter(p, v, big) { if (big && sound.wild && ready()) { sound.wild.big(v + 4, { at: p, front: 3.4 }); return; } if (ready()) play(big || v > 9 ? DEEP : SPLASH, clamp(0.45 + v / 14, 0, 1.15) * H(), { position: p, rate: big ? 0.8 : 0.95, key: 'pondin', cooldown: 0.4 }); },
    sticks(p, v) { if (ready()) { play(['wood_01', 'wood_02'], (0.5 + 0.4 * clamp(v / 10)) * H(), { position: p, key: 'damwood' }); play(['bush_snap_01', 'bush_snap_02', 'bush_snap_03'], 1.6 * H(), { position: p, key: 'damsnap' }); } },
    // the dam goes: wood first, then a lot of water, low and long, and it moves off down the creek
    burst(p, k = 1) {
      if (!ready()) return; play('tree_split', 1.5 * H(), { position: p, rate: 0.82, key: 'dambreak' }); play('wood_big_01', 1.05 * H(), { position: p, rate: 0.8, key: 'damlogs' }); play(LIST.branches, 1.2 * H(), { position: p, delay: 0.12, rate: 0.85, key: 'damsticks' }); play(DEEP, 1.25 * H(), { position: p, rate: 0.52, delay: 0.1, key: 'damwater' }); if (k > 0.5) play(DEEP, 1.0 * H(), { position: p, rate: 0.68, delay: 0.75, key: 'damwater2' });
      const w = where(p, 130), t = ac.currentTime + 0.05, secs = 1.8 + 3.4 * k, g = ac.createGain(), q = ac.createStereoPanner(); q.pan.value = w.pan * 0.7; g.connect(q).connect(out); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime((0.55 + 0.75 * k) * w.g * H(), t + 0.3); g.gain.setTargetAtTime(0.0001, t + secs * 0.45, secs * 0.2);
      for (const [type, f0, f1, v, rate] of [['lowpass', 520, 210, 1.5, 0.55], ['bandpass', 1300, 520, 0.5, 1]]) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(), l = ac.createOscillator(), m = ac.createGain(); s.buffer = sound.noise; s.loop = true; s.playbackRate.value = rate; b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + secs); a.gain.value = v; l.frequency.value = 5 + R() * 3; m.gain.value = v * 0.25; l.connect(m).connect(a.gain); s.connect(b).connect(a).connect(g); s.start(t, R()); l.start(t); s.stop(t + secs * 1.3); l.stop(t + secs * 1.3); }
    } };
}
