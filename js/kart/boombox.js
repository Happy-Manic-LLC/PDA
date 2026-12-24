// Go-kart run: the radio. A boombox bungee-corded to the frame behind the seat, playing the main game's radio: js/radio.js
// itself, with the same files, the same playlist rules and the same settings (config/tuning.json, config/radio.json).
// Its volume and on/off are the kart's own, so nothing here changes the main game's.
import * as THREE from 'three';
import { Radio } from '../radio.js';
import { T as MAIN, loadTuning as loadMain } from '../tuning.js';
import { Parts, canvasTex, place } from './mesh.js';

const NAMES = { 'action-rock-01': 'ACTION ROCK', 'action-rock-02': 'ACTION ROCK, TAKE 2', 'hip-hop-groove-01': 'HIP HOP GROOVE', 'hip-hop-groove-02': 'HIP HOP GROOVE, TAKE 2', 'instrumental-01': 'INSTRUMENTAL', 'instrumental-02': 'ANOTHER INSTRUMENTAL', 'lazy-afternoon-01': 'LAZY AFTERNOON', 'lazy-afternoon-02': 'LAZIER AFTERNOON' };
const words = (s) => s.toUpperCase().replace(/-/g, ' ').replace('COLA ISH', 'COLA-ISH').replace('DIOKO KOLA', 'DIOKO-KOLA').replace('GRANDPAS', 'GRANDPA’S');
export const songName = (key) => { const [folder, file] = key.split('/'), n = file.replace(/\.[a-z0-9]+$/i, ''); return folder === 'music' ? [NAMES[n] || words(n), 'INSTRUMENTAL LOOP'] : [words(n), folder === 'songs' ? 'THE WHOLE SONG' : 'A WORD FROM OUR SPONSOR']; };

export function buildBoombox(T, kart, { phone, onSong, muted }) {
  // ---------------------------------------------------------------- the box: two speakers, a tape door, a dial, a handle, an aerial
  const g = new THREE.Group(), P = new Parts(), face = canvasTex(512, 256, (x) => {
    x.fillStyle = '#26282c'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#c9ccd0'; x.fillRect(8, 8, 496, 58); x.fillStyle = '#17181b'; x.fillRect(26, 20, 300, 34); x.fillStyle = '#ffb347'; x.fillRect(30, 24, 292, 26); x.strokeStyle = '#5a2c08'; x.lineWidth = 2; for (let i = 0; i < 24; i++) { x.beginPath(); x.moveTo(38 + i * 12, 26); x.lineTo(38 + i * 12, i % 4 ? 34 : 42); x.stroke(); } x.fillStyle = '#d3201a'; x.fillRect(172, 24, 4, 26);
    for (const k of [0, 1, 2]) { x.beginPath(); x.arc(362 + k * 52, 37, 17, 0, 7); x.fillStyle = '#33363b'; x.fill(); x.fillStyle = '#eef0f2'; x.fillRect(360 + k * 52, 22, 4, 12); }
    for (const cx of [98, 414]) { for (const [r, c] of [[82, '#0f1012'], [76, '#3a3d42'], [66, '#17181b'], [40, '#26282c'], [22, '#3d4046']]) { x.beginPath(); x.arc(cx, 158, r, 0, 7); x.fillStyle = c; x.fill(); } x.strokeStyle = 'rgba(200,205,210,.35)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(cx - 66, 104 + i * 13); x.lineTo(cx + 66, 104 + i * 13); x.stroke(); } }
    x.fillStyle = '#101113'; x.fillRect(196, 92, 120, 92); x.fillStyle = '#e8dcc0'; x.fillRect(210, 110, 92, 52); x.fillStyle = '#c93a2c'; x.fillRect(210, 118, 92, 12); for (const cx of [236, 276]) { x.beginPath(); x.arc(cx, 146, 9, 0, 7); x.fillStyle = '#101113'; x.fill(); } for (let i = 0; i < 6; i++) { x.fillStyle = i === 0 ? '#d3201a' : '#b9bdc2'; x.fillRect(198 + i * 20, 200, 16, 26); }
  });
  P.box(0.46, 0.235, 0.115, '#303338', [0, 0, 0]); P.box(0.47, 0.02, 0.125, '#b9bdc2', [0, 0.112, 0]); P.box(0.47, 0.014, 0.125, '#8d9196', [0, -0.112, 0]); P.tube([[-0.19, 0.12, 0], [-0.18, 0.185, 0], [0.18, 0.185, 0], [0.19, 0.12, 0]], 0.011, '#c9ccd0'); P.cyl(0.0035, 0.0045, 0.36, '#e4e7ea', [0.2, 0.27, 0.03, 0.15, 0, -0.42], 5);
  g.add(P.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2 }))); const front = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.225), new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 })); front.position.z = -0.0595; front.rotation.y = Math.PI; g.add(front);
  // the bungee cords: over the top and hooked down onto the frame (they stay on the kart; the box jumps inside them)
  const C = new Parts(); for (const [x, c] of [[-0.13, '#ff7a1c'], [0.13, '#2f7fd6']]) { C.tube([[x * 1.3, -0.27, 0.02], [x, -0.1, -0.073], [x, 0.125, -0.066], [x, 0.133, 0.0], [x, 0.125, 0.066], [x * 1.2, -0.24, 0.1]], 0.0085, c, false, 22, 6); C.tube([[x * 1.3, -0.27, 0.02], [x * 1.34, -0.3, 0.035], [x * 1.3, -0.31, 0.01]], 0.006, '#d8dadd', false, 6, 5); } const cords = C.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); const mount = new THREE.Group(); mount.position.set(-0.05, 0.835, -0.735); mount.add(g, cords); kart.body.add(mount);
  let y = 0, vy = 0, tilt = 0, vt = 0, vhWas = 0;

  // ---------------------------------------------------------------- the sound
  // on/off and volume are remembered in this browser
  const KEY = 'pda.kart.radio'; try { const k = JSON.parse(localStorage.getItem(KEY) || '{}'); if (typeof k.on === 'boolean') T.radio.on = k.on; if (k.volume >= 0) T.radio.volume = Math.min(1.6, k.volume); } catch { /* private mode */ }
  const same = () => JSON.stringify({ on: T.radio.on, volume: T.radio.volume }); let last = same(); const remember = () => { const n = same(); if (n !== last) { last = n; try { localStorage.setItem(KEY, n); } catch { /* private mode */ } } };
  let radio = null, bus = null, ready = null, on = false, playing = null, chop = 0, duck = 1, ctx = null;
  loadMain().catch(() => {}).then(() => { ready = true; });
  // plug it in: needs the page's audio, so after the first tap
  async function start(ac, noise, dest) {
    if (radio || !ac) return; ctx = ac; bus = ac.createGain(); bus.gain.value = 0; bus.connect(dest || ac.destination); radio = new Radio({ ctx: ac, bus, master: bus, noise }, { lite: phone, phone }); radio._savePlayer = function () { this._mix(true); this._elMix(); };          // (the volume here is ours: the main game's is left alone)
    radio.boomboxX = 0.5; await radio.init(); const wait = () => (ready ? radio.start() : setTimeout(wait, 100)); wait();
  }
  function update(dt, d, boost) {
    // it bounces against its cords: a spring kicked by whatever the kart's body does
    const dv = Math.max(-1.4, Math.min(1.4, d.hv - vhWas)); vhWas = d.hv; vy += -dv * 0.55 + (-210 * y - 9 * vy) * dt; y += vy * dt; if (y < -0.012) { y = -0.012; vy = Math.abs(vy) * 0.4; } y = Math.min(0.13, y); vt += (-d.latAcc * 0.05 - 150 * tilt - 8 * vt) * dt; tilt = Math.max(-0.28, Math.min(0.28, tilt + vt * dt)); g.position.y = y; g.rotation.z = tilt; g.rotation.x = y * 1.6;
    remember(); if (!radio) return;
    const R = T.radio, want = on && R.on && !muted() ? 1 : 0; radio.player.vol = 0.6; radio.player.mute = !want; duck += ((1 - R.duck * boost) - duck) * Math.min(1, dt * 5); chop -= dt;
    // on a hard landing it skips: the sound drops out in three little bites
    const bite = chop > 0 && ((chop / 0.075) | 0) % 2 === 0 ? 0 : 1; const v = want * duck * bite * R.volume * 2.3;          // (loud enough to hear over the engine)
     if (Math.abs(v - (bus._v ?? -1)) > 0.004) { bus._v = v; bus.gain.setTargetAtTime(v, ctx.currentTime, bite && chop <= 0 ? 0.06 : 0.004); }
    if (want) { radio.update(); const c = radio.cur; if (c && c !== playing && ctx.currentTime >= c.startAt) { playing = c; onSong?.(...songName(c.key)); } }
    if (front) front.position.x = 0; const beat = want && radio.cur ? 1 + 0.012 * Math.abs(Math.sin(performance.now() / 1000 * 5.8)) : 1; g.scale.setScalar(beat);
  }
  return { start, update, skip() { if (radio && on && T.radio.on) radio.skip(); }, jolt(hit) { if (hit > 4.5) { chop = 0.45; vy += 0.9; } vy += Math.min(1.6, hit * 0.16); }, setOn(v) { on = v; }, get on() { return on; }, get radio() { return radio; }, get bus() { return bus; }, get mount() { return mount; }, get lift() { return y; } };
}
