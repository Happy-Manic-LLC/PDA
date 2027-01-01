// Go-kart test: whatever gets between the camera and what you drive goes mostly see-through, and comes back when it is out of the way: trees, poles,
// hedges, roofs. A material that has been through clearable() leaves out most of its dots where it is close to the line from the camera to you.
// Dots and not real glass, so that nothing has to be sorted and the shadows stay. cam.js says where the two ends of the line are, every frame.
// (ball: the same again for the ball on the crane, for what it knocks down: a wall or a roof in front of it lets you see where it is)
import * as THREE from 'three';

export const see = { eye: { value: new THREE.Vector3() }, at: { value: new THREE.Vector3(0, -99, 0) }, k: { value: 0 }, r: { value: 2.6 }, gap: { value: 3.6 } }, ball = { eye: see.eye, at: { value: new THREE.Vector3(0, -99, 0) }, k: { value: 0 }, r: { value: 2 }, gap: { value: 1.2 } };          // (gap: this close to you nothing fades, or the road under you would)
const VERT = '#include <project_vertex>\n vec4 seeP = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n seeP = instanceMatrix * seeP;\n#endif\n vSee = (modelMatrix * seeP).xyz;';
const FRAG = `#include <clipping_planes_fragment>
 if (uSeeK > 0.01) { vec3 ab = uSeeAt - uSeeEye, ap = vSee - uSeeEye; float l = length(ab), t = dot(ap, ab) / (l * l);
  if (t < 1.0) { float o = length(ap - ab * max(t, 0.0)), r = uSeeR * (0.62 + 0.38 * clamp(t, 0.0, 1.0)), gone = uSeeK * (1.0 - smoothstep(r * 0.62, r, o)) * (1.0 - smoothstep(l - uSeeGap, l - uSeeGap * 0.6, t * l));
   if (gone > fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))) discard; } }`;
export function clearable(m, S = see) {
  if (m.userData.see) return m; m.userData.see = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { was?.call(this, sh, r); Object.assign(sh.uniforms, { uSeeEye: S.eye, uSeeAt: S.at, uSeeK: S.k, uSeeR: S.r, uSeeGap: S.gap }); sh.vertexShader = 'varying vec3 vSee;\n' + sh.vertexShader.replace('#include <project_vertex>', VERT); sh.fragmentShader = 'varying vec3 vSee; uniform vec3 uSeeEye, uSeeAt; uniform float uSeeK, uSeeR, uSeeGap;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', FRAG); };
  m.customProgramCacheKey = function () { return `see${S === see ? '' : 'ball'}|${key ? key.call(this) : ''}|${was || ''}`; }; return m;
}
