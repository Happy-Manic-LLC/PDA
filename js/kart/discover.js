// Go-kart test: finding the stadium. Nobody tells you it is there. There are searchlights over the trees, signs that say
// there is nothing back here, and, once you are in the quarry, somebody's fireworks going up behind the hill. The first
// time you go over the edge the camera lifts up to show you. From then on the STADIUM button works.
import * as THREE from 'three';
import { hill } from './north.js';
import { CREST, roadDist } from './valley.js';
import { bigAt } from './bighill.js';
import { inArena, front, middle, AT } from './bowl.js';
import { near } from './roads.js';

import { drop, onSwitch, read, write } from './store.js';

const KEY = 'pda.kart.found', smooth = (t) => t * t * (3 - 2 * t);
export function buildDiscover({ d, heightAt, view, fireworks: F, words, free, on }) {
  let found = false; const load = onSwitch(() => { found = read(KEY) === '1'; }); load();
  const s = { t: 0, live: false, next: 4, slow: 1, from: new THREE.Vector3(), at0: new THREE.Vector3() }, eye = new THREE.Vector3(), look = new THREE.Vector3(), LEN = 4.6, f = new THREE.Vector3();
  const mark = (v) => { found = v; try { v ? write(KEY, '1') : drop(KEY); } catch { /* private mode */ } };
  const volley = (n) => { for (let i = 0; i < n; i++) F.rocket(front.x + 10 + Math.random() * 60, AT.y + 58 + Math.random() * 30, middle.z + (Math.random() - 0.5) * 110, ['ball', 'willow', 'ring', 'ball'][i % 4], F.COLORS[i % F.COLORS.length], { x: -0.8, z: 0.6 }, { wait: 0.25 + i * 0.3 + Math.random() * 0.2, climb: 0.5, big: 4.4 }); };
  function stop(cut) { if (!s.live) return; s.live = false; document.body.classList.remove('showing'); view.back(cut); }
  return {
    s, stop, mark, volley, get found() { return found; },
    // while you are being shown it, everything slows right down
    time(dt) { const to = s.live && s.t < LEN - 0.7 ? 0.16 : 1; s.slow += (to - s.slow) * (1 - Math.exp(-7 * dt)); if (Math.abs(to - s.slow) < 0.01) s.slow = to; return dt * s.slow; },
    update(dt, real, run) {
      const here = inArena(d.x, d.z);
      // over the edge for the first time (or put down at the bottom, some other way)
      // (over the hill from the quarry, or round by the county road)
      const sees = d.z < hill[CREST + 6].z && d.x > -90 && (d.x < 104 || Math.hypot(front.x - d.x, front.z - d.z) < 240);
      if (sees && free() && !view.c.show && !view.c.fixed && !s.told && !bigAt(d.x, d.z)) {
        s.told = true; const first = !found; if (first) mark(true); on.found(first);
        if (first && !here && ((roadDist(d.x, d.z) < 14 && d.z > -285) || near(d.x, d.z, true).d < 3)) { s.live = true; s.t = 0; s.from.copy(view.cam.position); view.cam.getWorldDirection(f); s.at0.copy(view.cam.position).addScaledVector(f, 40); view.c.show = { eye: s.from.clone(), at: s.at0.clone(), fov: view.cam.fov }; document.body.classList.add('showing'); volley(9); }
      } else if (d.z > -205 || d.x < -100) s.told = false;
      if (s.live) {
        s.t += real; const k = smooth(Math.min(1, s.t / 1.7)), ux = front.x - d.x, uz = front.z - d.z, l = Math.hypot(ux, uz), q = view.c.show; if (!q || !free()) { stop(true); return; }
        const back = 23 - s.t * 0.9, x = d.x - ux / l * back, z = d.z - uz / l * back; eye.set(x, Math.max(d.y + 8 + s.t * 0.5, (z < -244 ? heightAt(x, z) : 13.5) + 6), z); look.set(d.x + ux * 0.8, d.y + (front.y - 2 - d.y) * 0.8, d.z + uz * 0.8);
        q.eye.lerpVectors(s.from, eye, k); q.at.lerpVectors(s.at0, look, k); q.fov = view.cam.fov + (52 - view.cam.fov) * Math.min(1, real * 3); if (s.t > LEN) stop();
      }
      // somebody is letting off fireworks behind the hill
      s.next -= dt; if (s.next <= 0) { s.next = 7 + Math.random() * 9; if (run && !here && d.z < -138 && d.z > -240 && Math.abs(d.x) < 100) { const x = Math.max(-40, Math.min(62, d.x)) + 14 + Math.random() * 26, dist = Math.hypot(x - d.x, -262 - d.z); F.rocket(x, d.y + dist * (0.46 + Math.random() * 0.12), -262, ['ball', 'willow', 'ball', 'ring'][(Math.random() * 4) | 0], F.COLORS[(Math.random() * F.COLORS.length) | 0], { x: 0, z: 1 }, { climb: 0.7, big: 1.7 }); on.lure?.(); } }
    },
  };
}
