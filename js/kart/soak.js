// Go-kart test: what wet ground looks like. Every kind of ground goes through soak() once, when it is made, and from then on gets darker and a little shiny
// as it gets wetter (weather.js), in patches, the way a road does, and dries in patches too. No reflections: a bit of the sky's colour where you look along
// it, and a broken glint where the sun would be. Dry (WET.uWet = 0) it is skipped, and the ground is exactly what it was.
import * as THREE from 'three';

export const WET = { uWet: { value: 0 }, uWetSky: { value: new THREE.Color('#aebdc9') }, uWetSun: { value: new THREE.Vector3(0, 1, 0) }, uWetLit: { value: 1 }, uWetN: { value: null }, uWetHow: { value: new THREE.Vector2(0.42, 1) } };
// dark, shine = how much of each this kind shows (1 = a road, less for grass)
export function soak(m, dark = 1, shine = 1) {
  if (m.userData.soaks) return m; m.userData.soaks = true; const was = m.onBeforeCompile, key = was.toString(), D = dark.toFixed(2), S = shine.toFixed(2);
  m.onBeforeCompile = function (sh, r) {
    was.call(this, sh, r); Object.assign(sh.uniforms, WET);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uWet, uWetLit; uniform vec3 uWetSky, uWetSun; uniform sampler2D uWetN; uniform vec2 uWetHow;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float wetK = 0.0, wetP = 0.0; if (uWet > 0.0) { vec2 wq = (cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz).xz; float wn = texture2D(uWetN, wq * 0.031).r * 0.62 + texture2D(uWetN, wq * 0.17).r * 0.38; wetP = smoothstep(0.36, 0.62, wn); wetK = smoothstep(wn * 0.72, wn * 0.72 + 0.34, uWet * 1.08); diffuseColor.rgb = max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, 1.0 + 0.5 * wetK)); diffuseColor.rgb *= 1.0 - uWetHow.x * ${D} * wetK * (1.0 - 0.18 * wetP); }          // (wet things are darker, and more of whatever colour they are)`)
      .replace('#include <opaque_fragment>', `if (wetK > 0.0) { vec3 wv = normalize(vViewPosition), wm = normalize((viewMatrix * vec4(uWetSun, 0.0)).xyz + wv); float wf = 1.0 - max(dot(wv, normal), 0.0), wg = wetK * uWetHow.y * ${S}; wf *= wf; wf *= wf; outgoingLight = mix(outgoingLight, uWetSky, clamp(wg * (0.035 + 0.5 * wf * (0.55 + 0.6 * wetP)), 0.0, 0.62)); outgoingLight += vec3(1.0, 0.95, 0.85) * uWetLit * wg * (0.35 + 0.65 * wetP) * pow(max(dot(normal, wm), 0.0), 70.0) * 0.55; }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `soak${D}${S}${key}`; return m;
}
