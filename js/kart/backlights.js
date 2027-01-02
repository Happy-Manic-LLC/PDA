// Go-kart test: the reversing lights, the reverse beep, and telling people that the brake is also reverse.
// The brake pedal says BRAKE / REVERSE with a small arrow back. Once the vehicle has stopped and it is still held, it says REVERSING, the
// arrow lights up, two white lamps come on at the back, and it beeps. The first time anybody is stuck against something for two
// seconds, a note pops up over the pedal: HOLD TO REVERSE.
import * as THREE from 'three';
import { Parts } from './mesh.js';
import { nameOf } from './padview.js';

const AT = {          // where the lamps sit: in from the side, how high, how far back; how big they are; the glow
  kart: { x: 0.2, y: 0.31, z: -0.93, w: 0.085, h: 0.05, glow: 0.42 },
  truck: { x: 0.36, y: 2.04, z: -2.71, w: 0.2, h: 0.1, glow: 0.95 },
  shaken: { x: 0.44, y: 1.99, z: -2.69, w: 0.17, h: 0.09, glow: 0.9 },
  flip: { x: 0.42, y: 1.69, z: -2.37, w: 0.2, h: 0.075, glow: 0.85 },
  tank: { x: 1.45, y: 1.76, z: -5.07, w: 0.3, h: 0.1, glow: 1.15 },
};
const BACK = { kart: 0.35, truck: 0.45, shaken: 0.45, flip: 0.45, tank: 0.35 };

export function buildBacklights({ d, rigs, sound, input, on }) {
  const c = document.createElement('canvas'); c.width = c.height = 64; { const g = c.getContext('2d'), s = g.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, 'rgba(255,255,255,.95)'); s.addColorStop(0.25, 'rgba(255,255,255,.4)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); } const map = new THREE.CanvasTexture(c);
  const OFF = new THREE.Color('#8d8a80'), LIT = new THREE.Color('#fffdf2'), sets = {};
  for (const [k, o] of Object.entries(AT)) {
    const P = new Parts(), glow = [], mat = new THREE.MeshBasicMaterial({ color: OFF, toneMapped: false }), root = rigs[k].body || rigs[k].hull || rigs[k].group;
    for (const s of [1, -1]) { P.box(o.w, o.h, 0.03, '#ffffff', [s * o.x, o.y, o.z]); const q = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: '#fff6dc', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); q.scale.set(o.glow * 1.5, o.glow, 1); q.position.set(s * o.x, o.y, o.z - 0.09); q.visible = false; root.add(q); glow.push(q); }
    root.add(P.mesh(mat, { cast: false, receive: false })); sets[k] = { mat, glow };
  }
  const pedal = document.querySelector('[data-pedal=brake]'), word = pedal.querySelector('span'), note = document.createElement('div'); note.id = 'hold'; note.innerHTML = '<b>HOLD TO REVERSE</b><span></span>'; document.body.append(note);
  let back = false, was = '', beep = 0, stuck = 0, showing = 0, held = 0;
  const what = () => (d.tank ? 'tank' : d.flip ? 'flip' : d.shaken ? 'shaken' : d.big ? 'truck' : 'kart');
  return {
    get back() { return back; }, get stuck() { return stuck; }, get told() { return showing > 0; },
    update(dt, inp, running, float) {
      const k = what(), fwd = d.vx * Math.sin(d.yaw) + d.vz * Math.cos(d.yaw), press = running && (inp.brake || 0) > 0.25 && !((inp.gas || 0) > 0.25); held = press && fwd < BACK[k] ? held + dt : 0; const now = held > (back ? 0 : 0.08) && !(d.air && !d.big && d.speed > 6);
      if (now !== back || k !== was) { back = now; was = k; beep = 0; pedal.classList.toggle('back', back); word.innerHTML = back ? 'REVERSING' : 'BRAKE /<br>REVERSE'; for (const [n, s] of Object.entries(sets)) { const lit = back && n === k; s.mat.color.copy(lit ? LIT : OFF); for (const q of s.glow) q.visible = lit; } }
      if (back && (beep -= dt) <= 0) { beep = k === 'kart' ? 0.78 : 0.95; sound.backing?.(k); }
      // going nowhere with your foot down
      if (running && !on.told() && (inp.gas || 0) > 0.5 && d.speed < 0.75 && !d.air && !float && !press) stuck += dt; else if (d.speed > 1.5 || press || !running) stuck = 0;
      if (stuck > 2 && !showing) { showing = 7; on.tell(); note.querySelector('span').textContent = input.inp.by === 'pad' ? `${nameOf('brake')}. YES. THAT ONE.` : input.inp.touch ? (d.tank ? 'PULL THE STICK DOWN' : 'THE BRAKE. YES. THAT ONE.') : 'S OR THE DOWN ARROW'; note.className = `on ${input.inp.touch ? (d.tank ? 'stick' : 'thumb') : 'keys'}`; }
      if (showing > 0 && ((showing -= dt) <= 0 || back && showing < 6)) { showing = 0; note.className = ''; }
    },
  };
}
