// Go-kart test: how a truck on long, soft springs moves, for FLIP TOP (flip.js) and CAP CRUSHER: SHAKEN (shaken.js). Only what you see: what it does
// to the driving is in truckdrive.js. Both axles tilt with their wheels, the wheels are parts of the axles, the body leans, squats and rocks on springs of its
// own, and the tyres swell, flatten and wrinkle. Each truck hands over its own numbers (F), its size (spec) and its parts.
import * as THREE from 'three';
import { clamp, ease, D, RF } from './flipkit.js';
import { blowUp, groundUnder, pressOn } from './fliptyre.js';

const UP = new THREE.Vector3(0, 1, 0);
// spec() = { ax, az: where the wheels are; arch: how high over the ground the arches are (tyre diameters) }; unit = how long a link is drawn (m)
// rods = what is stretched between an axle and the frame: { kind, axle, low, high, parts }
export function buildLoose({ F, spec, sprung, axles, pivots, tyres, rubbers, rods, unit = D }) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), swell = [0, 0, 0, 0], sq = [0.05, 0.05, 0.05, 0.05], hub = [0, 0, 0, 0], tw = [0, 0, 0, 0], ride = { roll: 0, rv: 0, pitch: 0, pv: 0, y: 0, yv: 0, vy: 0, wr: 0, on: false };
  const spring = (x, v, to, w, z, dt) => { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { v += (-w * w * (x - to) - 2 * z * w * v) * h; x += v * h; } return [x, v]; };
  function sway(d, dt) {
    const C = F(), z = Math.max(0.04, C.rock), up = d.vy || 0, jerk = clamp(up - ride.vy, -2.5, 9); ride.vy = up; const down = d.air || d.over > 0;
    [ride.roll, ride.rv] = spring(ride.roll, ride.rv, down ? 0 : clamp(d.latAcc || 0, -13, 13) * 0.0105 * C.lean, 7.6, z, dt); [ride.pitch, ride.pv] = spring(ride.pitch, ride.pv, down ? 0 : clamp(d.longAcc || 0, -14, 14) * 0.0062 * C.squat, 7, z, dt);
    if (jerk > 0.12 && !down) { ride.yv -= jerk * 0.34 * C.heave; ride.pv += (d.pv || 0) * 0.02; } [ride.y, ride.yv] = spring(ride.y, ride.yv, 0, 9, z, dt); if (ride.y < -0.26) { ride.y = -0.26; ride.yv *= -0.15; } if (ride.y > 0.13) { ride.y = 0.13; ride.yv *= -0.1; } ride.roll = clamp(ride.roll, -0.22, 0.22); ride.pitch = clamp(ride.pitch, -0.16, 0.16);
  }
  function pose(d, dt) {
    const C = F(), soft = C.tyreSoft, W = d.wheel; blowUp(swell, W, dt); const grown = (swell[0] + swell[1] + swell[2] + swell[3]) / 4 * C.grow * RF; const gas = d.gas || 0, dig = (d.on !== false ? gas : 0) * (1 - clamp((d.speed || 0) / 5)) * (d.air ? 0 : 1); ride.wr += (dig * C.wrinkle - ride.wr) * ease(dig > ride.wr ? 9 : 3.5, dt);
    for (let i = 0; i < 4; i++) { const q = W[i], touch = q.trav <= (q.comp ?? 0) + 0.06, want1 = q.hit ? soft * (0.062 * clamp(q.load, 0, 1.6) + 0.085 * Math.max(0, clamp(q.load, 0, 1.6) - 1.05) + 0.011 * Math.max(0, q.cv)) : touch ? soft * 0.012 : 0; sq[i] += (Math.min(0.17, want1) * (1 - 0.5 * swell[i]) - sq[i]) * ease(want1 > sq[i] ? 30 : 13, dt); hub[i] = RF * (1 + swell[i] * C.grow) + Math.max(-C.droop, Math.min(q.trav, C.bump + 0.05)) - sq[i]; tw[i] += ((i > 1 ? -0.16 : -0.09) * ride.wr - tw[i]) * ease(10, dt); }
    axles.forEach((m, k) => { const l = hub[k * 2], r = hub[k * 2 + 1], y = (l + r) / 2, tilt = Math.asin(clamp((l - r) / (spec().ax * 2), -0.44, 0.44)), drop = RF - y, len = 1.1; m.position.set(0, y, (k ? -1 : 1) * (spec().az - Math.max(0, len - Math.sqrt(Math.max(0.2, len * len - drop * drop)))  * 0.5)); m.rotation.z = tilt; m.updateMatrix(); });
    // the body on top: never into the tyres
    const st = soft * 0.062; let h = ride.y - st + grown; for (let i = 0; i < 4; i++) { const s = i % 2 ? -1 : 1, z = i > 1 ? -spec().az : spec().az, arch = D * spec().arch + h + s * spec().ax * 0.5 * ride.roll + z * ride.pitch, top = hub[i] + RF * (1 + swell[i] * C.grow); if (arch < top + 0.012) h += top + 0.012 - arch; } ride.at = h;
    sprung.rotation.set(-ride.pitch, 0, ride.roll, 'YXZ'); a.set(0, 1.0, 0).applyEuler(sprung.rotation); sprung.position.set(-a.x, 1.0 - a.y + h, -a.z); sprung.updateMatrix();
    pivots.forEach((p, i) => { p.rotation.y = -0.8 * (i < 2 ? d.steer || 0 : d.steerRear || 0); tyres[i].rotation.x += W[i].spin / RF * dt; });
    for (const r of rods) { a.copy(r.low).applyMatrix4(axles[r.axle].matrix); b.copy(r.high).applyMatrix4(sprung.matrix); c.subVectors(b, a); const l = c.length(); c.divideScalar(l); if (r.kind === 'shock') { const [top, mid, low] = r.parts; low.position.copy(a); low.quaternion.setFromUnitVectors(UP, c); mid.position.lerpVectors(a, b, 0.5); mid.quaternion.copy(low.quaternion); top.position.copy(b); top.quaternion.setFromUnitVectors(UP, c.negate()); } else if (r.kind === 'link') { const p = r.parts[0]; p.position.copy(a); p.quaternion.setFromUnitVectors(UP, c); p.scale.set(1, l / unit, 1); } else { const [p, q] = r.parts; q.position.copy(a); q.quaternion.setFromUnitVectors(UP, c); p.position.copy(b); p.quaternion.setFromUnitVectors(UP, c.negate()); p.scale.y = Math.min(1, l * 0.92 / (0.42 * D)); q.scale.y = Math.min(1, l * 0.96 / (0.5 * D)); } }
  }
  // the tyres pressed flat against whatever slope they stand on: after the matrices are up to date
  function press(d) { const n = groundUnder(d, spec().ax, spec().az), C = F(); for (let i = 0; i < 4; i++) { const u = rubbers[i].userData.u; pressOn(tyres[i], u, n); u.uQ.value = sq[i]; u.uW.value = ride.wr; u.uTw.value = tw[i]; u.uG.value = swell[i] * C.grow; u.uS.value = swell[i] * C.shrink; } }
  return { ride, swell, sq, hub, sway, pose, press };
}
