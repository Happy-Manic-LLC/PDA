// Go-kart test: the sounds of the storm gear: the probe's trailer, its launch, and the truck's anchors. The clunks, the chains and the
// knocks are the game's own recordings, two or three at a time and at different speeds; the pop and the hiss, the bang of a spike
// and the creak of a chain are made here. All of it goes through T.sound.gear, and then where everything else goes.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = Math.random;
export function buildGearSound({ T, sound, cam }) {
  let ac = null, out = null, owed = 0, next = 0; const sfx = sound.sfx, V = () => T.sound.gear, said = [];
  const ready = () => { if (!sound.context || !sound.out || sound.muted) return false; ac = sound.context; out = sound.out; return ac.state === 'running'; };
  const note = (n) => { said.push(n); if (said.length > 60) said.shift(); };
  function spot(p, v, reach) { const e = cam.matrixWorld.elements, dx = p.x - e[12], dy = (p.y || 0) - e[13], dz = p.z - e[14], l = Math.hypot(dx, dy, dz) || 1, g = ac.createGain(), f = ac.createBiquadFilter(), k = clamp(1 - l / reach); g.gain.value = v * k ** 1.5; f.type = 'lowpass'; f.frequency.value = 1500 + 15000 * k * k; if (ac.createStereoPanner) { const n = ac.createStereoPanner(); n.pan.value = clamp((dx * e[0] + dy * e[1] + dz * e[2]) / l * 0.8, -1, 1); g.connect(f).connect(n).connect(out); } else g.connect(f).connect(out); setTimeout(() => { try { g.disconnect(); f.disconnect(); } catch { /* it had gone */ } }, 6000); return g.gain.value > 0.003 ? g : null; }
  const noise = (to, t, secs, v, type, f0, f1, q, up = 0.003) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = sound.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); s.connect(f).connect(g).connect(to); s.start(t, R() * 1.2); s.stop(t + secs + 0.02); };
  const tone = (to, t, secs, v, type, f0, f1) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); o.connect(g).connect(to); o.start(t); o.stop(t + secs + 0.02); };
  // a recording, out there somewhere
  const rec = (n, p, volume, rate, delay = 0, more = {}) => { if (T.sound.real) sfx.play(n, { volume: volume * V(), rate, delay, position: { x: p.x, y: p.y ?? 0, z: p.z }, to: out, cooldown: 0.02, key: `${Array.isArray(n) ? n[0] : n}${rate.toFixed(1)}`, reach: 140, ...more }); };
  const METAL = ['metal_01', 'metal_02', 'metal_03'];
  return {
    said,
    // the coupler dropping onto the ball, and the safety chain
    hitch(p) { note('hitch'); if (!ready()) return; rec('gate_01', p, 0.9, 1.25, 0, { secs: 0.5 }); rec(METAL, p, 1.1, 0.7); rec('metal_ping_01', p, 0.5, 0.8, 0.07); this.rattle(p, 0.9, 5, 0.12); },
    unhitch(p) { note('unhitch'); if (!ready()) return; rec(METAL, p, 0.8, 0.95); this.rattle(p, 0.6, 3, 0.05); },
    rattle(p, v = 1, n = 4, at = 0) { note('rattle'); if (!ready()) return; for (let i = 0; i < n; i++) rec('fence_chain_hit', p, v * (0.32 + 0.3 * R()), 1.25 + R() * 0.7, at + i * 0.075 + R() * 0.05, { secs: 0.28 }); },
    // two legs hitting the ground
    legs(p) { note('legs'); if (!ready()) return; for (const q of [0.02, 0.16]) { rec('wood_big_01', p, 0.75, 0.75 + R() * 0.1, q); rec(METAL, p, 0.95, 0.6 + R() * 0.1, q); } const g = spot(p, 0.9 * V(), 130); if (g) for (const q of [0.03, 0.17]) tone(g, ac.currentTime + q, 0.16, 0.9, 'sine', 105, 46); },
    // the lid, and the rack coming up
    open(p) { note('open'); if (!ready()) return; rec('garage_door_open', p, 0.55, 1.7, 0, { secs: 1.5, big: true }); const g = spot(p, 0.35 * V(), 90); if (g) { const t = ac.currentTime + 0.5; noise(g, t, 1.1, 0.5, 'bandpass', 700, 1900, 2.5, 0.2); } },
    armed(p) { note('armed'); if (!ready()) return; const g = spot(p, 0.95 * V(), 110); if (g) for (let i = 0; i < 3; i++) tone(g, ac.currentTime + 0.02 + i * 0.13, 0.1, 0.35, 'square', i < 2 ? 1175 : 1760, i < 2 ? 1175 : 1760); },
    knock(p, v) { note('knock'); if (!ready() || v < 0.05) return; rec(METAL, p, 1.1 * v, 0.75 + R() * 0.3); rec('fence_chain_hit', p, 0.5 * v, 1.2 + R() * 0.3, 0.02); },
    roll(p) { note('roll'); if (!ready()) return; rec('car_crush_01', p, 0.9, 1.15, 0, { big: true }); rec(METAL, p, 1.1, 0.62, 0.08); this.rattle(p, 1, 6, 0.1); },
    // sixteen of them out of the rack: a pop, a hiss, and the smaller pops of the late ones
    launch(p) { note('launch'); if (!ready()) return; const g = spot(p, 1.25 * V(), 420), t = ac.currentTime + 0.01; if (!g) return; noise(g, t, 0.07, 1.4, 'lowpass', 5200, 700, 0.7); tone(g, t, 0.24, 1.2, 'sine', 210, 44); noise(g, t + 0.03, 1.7, 0.75, 'highpass', 2600, 6400, 0.6, 0.02); noise(g, t + 0.05, 0.9, 0.4, 'bandpass', 1300, 420, 1.2, 0.03); for (let i = 0; i < 9; i++) { const q = 0.05 + R() * 0.5; tone(g, t + q, 0.05, 0.35, 'triangle', 620 + R() * 500, 240); noise(g, t + q, 0.03, 0.4, 'bandpass', 2600, 1700, 1); } },
    land(p) { note('land'); if (!ready()) return; rec('metal_ping_01', p, 0.6, 1.1 + R() * 0.4); },
    // a spike: a charge going off, and the thing going into the ground
    spike(p) { note('spike'); if (!ready()) return; const g = spot(p, 1.3 * V(), 300), t = ac.currentTime + 0.005; if (g) { noise(g, t, 0.05, 1.5, 'highpass', 1700, 3400, 0.6); noise(g, t, 0.34, 1.1, 'lowpass', 2400, 130, 0.7); tone(g, t, 0.26, 1.2, 'sine', 170, 38); tone(g, t + 0.045, 0.2, 0.3, 'square', 420, 190); } rec(METAL, p, 0.8, 0.8 + R() * 0.2, 0.05); this.rattle(p, 0.7, 3, 0.06); },
    // the ratchet of the winch
    winch(p, secs = 1) { note('winch'); if (!ready()) return; const g = spot(p, 0.9 * V(), 110), t = ac.currentTime + 0.02; if (!g) return; for (let q = 0; q < secs; q += 0.05) { noise(g, t + q, 0.018, 0.7, 'bandpass', 2500 + R() * 500, 1900, 3); tone(g, t + q, 0.02, 0.16, 'square', 820, 560); } rec(METAL, p, 0.8, 0.9, secs); },
    // a chain letting go
    snap(p) { note('snap'); if (!ready()) return; const g = spot(p, 1.6 * V(), 380), t = ac.currentTime + 0.005; if (g) { noise(g, t, 0.04, 1.8, 'highpass', 3000, 5200, 0.5); noise(g, t, 0.4, 1.2, 'lowpass', 3600, 160, 0.7); tone(g, t, 0.5, 0.7, 'triangle', 1500, 240); tone(g, t + 0.01, 0.3, 1.1, 'sine', 140, 40); for (let i = 0; i < 4; i++) noise(g, t + 0.14 + i * 0.13, 0.11, 0.5 - i * 0.08, 'bandpass', 900, 3200, 1.6, 0.05); } rec('crash_big_01', p, 0.7, 1.3, 0, { big: true, secs: 0.8 }); this.rattle(p, 1.1, 7, 0.05); },
    // the chains taking the strain (every frame. k: how hard it pulls, 0 to 1)
    strain(p, k, dt) {
      if (k < 0.06) return; owed += dt * (0.7 + 3.4 * k); if (owed < 1) return; owed = 0; note('creak'); if (!ready() || ac.currentTime < next) return; const g = spot(p, 0.75 * V() * (0.35 + 0.65 * k), 90), t = ac.currentTime + 0.01, secs = 0.25 + R() * 0.55, hz = 78 + R() * 60 + 70 * k; if (!g) return; next = t + secs * 0.45;
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), a = ac.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 7; f2.type = 'peaking'; f2.frequency.value = 2100; f2.gain.value = 8; o.frequency.setValueAtTime(hz, t); a.gain.setValueAtTime(0.0001, t); for (let q = 0; q < secs; q += 0.035) { o.frequency.linearRampToValueAtTime(hz * (1 + 0.55 * q / secs + (R() - 0.5) * 0.35), t + q + 0.035); a.gain.linearRampToValueAtTime((0.35 + 0.65 * R()) * Math.sin(Math.PI * Math.min(1, q / secs + 0.08)) + 0.0001, t + q + 0.035); } a.gain.linearRampToValueAtTime(0.0001, t + secs + 0.06); f.frequency.setValueAtTime(520 + R() * 300, t); f.frequency.linearRampToValueAtTime(900 + 900 * k, t + secs); o.connect(f).connect(f2).connect(a).connect(g); o.start(t); o.stop(t + secs + 0.08); if (R() < 0.3 + 0.4 * k) rec('fence_chain_hit', p, 0.3 + 0.5 * k, 0.8 + R() * 0.4, R() * 0.2, { secs: 0.35 }); if (R() < 0.25 * k) rec(['squeak_01', 'squeak_02', 'squeak_03'], p, 0.5, 0.45 + R() * 0.2); },
  };
}
