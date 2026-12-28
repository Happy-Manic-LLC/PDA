// Go-kart test: mud on a monster truck. It starts in specks low down and on the tyres, and ends up all over it; it dries
// and drops off slowly by itself, and the creek, the sprinkler and the stadium's tunnels wash it off (wash.js). Worked out in the material itself, so there is nothing extra to draw. set(0..1) is how filthy it is.
export function mudcoat(mats, { low = 0.6, high = 3.3, tyres = [] } = {}) {
  const uMud = { value: 0 };
  for (const m of mats) {
    const wheel = tyres.includes(m), was = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      was?.call(m, sh, r); sh.uniforms.uMud = uMud;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMud;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMud = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vMud; uniform float uMud; float mudOn;
        float mh(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float mn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(mh(i), mh(i + vec3(1, 0, 0)), f.x), mix(mh(i + vec3(0, 1, 0)), mh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(mh(i + vec3(0, 0, 1)), mh(i + vec3(1, 0, 1)), f.x), mix(mh(i + vec3(0, 1, 1)), mh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        { mudOn = 0.0; if (uMud > 0.01) { float n = mn(vMud * 3.1 + 7.0) * 0.55 + mn(vMud * 9.0) * 0.3 + mn(vMud * 24.0) * 0.15;
            float need = 1.02 - uMud * ${wheel ? '1.0' : `(0.86 - 0.42 * smoothstep(${low.toFixed(2)}, ${high.toFixed(2)}, vMud.y))`};
            mudOn = smoothstep(need - 0.03, need + 0.05, n * 0.9 + 0.12); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.075, 0.042, 0.02), vec3(0.17, 0.1, 0.05), mn(vMud * 14.0)), mudOn * 0.95); } }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.58, mudOn);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - mudOn;');
    };
    m.customProgramCacheKey = () => `coat${wheel ? 1 : 0}${low}${high}`; m.needsUpdate = true;
  }
  return { set(v) { uMud.value = v; }, get value() { return uMud.value; } };
}
