// Go-kart test: the big flames of a stadium show: one on each light tower, one each side of the two doors, and a row along the wall. Each is three sheets
// standing crosswise with fire painted on by the graphics card: nothing is counted or moved here. fire(which, secs, size) lights some of them.
import * as THREE from 'three';

export function buildFlames(scene, list) {
  const n = list.length, g = new THREE.BufferGeometry(), P = [], U = [], I = []; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5, b = P.length / 3; P.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); const at = new Float32Array(n * 4), on = new Float32Array(n); list.forEach((q, i) => at.set([q.x, q.y, q.z, q.h], i * 4)); geo.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4)); const lit = new THREE.InstancedBufferAttribute(on, 1); lit.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iOn', lit); geo.instanceCount = n; g.dispose();
  const u = { uTime: { value: 0 } }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u,
    vertexShader: 'attribute vec4 iAt; attribute float iOn; varying vec2 vU; varying float vO, vS; void main() { vU = uv; vO = iOn; vS = iAt.x * 0.37 + iAt.z * 0.61; vec3 p = position; p.y *= iAt.w * (0.25 + 0.75 * iOn); p.xz *= iAt.w * 0.42; gl_Position = projectionMatrix * viewMatrix * vec4(iAt.xyz + p, 1.0); if (iOn < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }',
    fragmentShader: `varying vec2 vU; varying float vO, vS; uniform float uTime; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float t = uTime * 2.6 + vS; vec2 p = vec2((vU.x - 0.5) * 2.0, vU.y); p.x += (n(vec2(p.y * 3.0 - t * 1.6, vS)) - 0.5) * 0.9 * p.y; float w = mix(0.3, 0.72, sqrt(p.y)) * (1.0 - p.y * 0.62), f = n(vec2(p.x * 3.2 + vS, p.y * 3.4 - t * 2.1)) * 0.65 + n(vec2(p.x * 7.0, p.y * 7.0 - t * 3.3)) * 0.35; float a = smoothstep(w, w * 0.25, abs(p.x)) * smoothstep(1.0, 0.35, p.y + (0.62 - f) * 0.9) * min(1.0, vO * 1.6); if (a < 0.02) discard;
        vec3 c = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.56, 0.08), smoothstep(0.1, 0.55, a)); c = mix(c, vec3(1.0, 0.93, 0.62), smoothstep(0.6, 1.0, a * (1.15 - p.y * 0.5))); gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a * 1.1, a * 0.72); }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.visible = false; scene.add(mesh); const q = list.map(() => ({ t: 0, secs: 0, size: 1, wait: 0 }));
  return {
    list, mesh, fire(which, secs = 1.2, size = 1, gap = 0) { let k = 0; list.forEach((o, i) => { if (!which(o, i)) return; Object.assign(q[i], { t: 0, secs, size, wait: gap * k++ }); }); },
    update(dt) { u.uTime.value += dt; let any = false; for (let i = 0; i < n; i++) { const o = q[i]; if (o.wait > 0) { o.wait -= dt; any = true; continue; } if (o.secs > 0) { o.t += dt; const k = Math.min(1, o.t / 0.09) * Math.min(1, Math.max(0, (o.secs - o.t) / 0.35)); on[i] = k * o.size * (0.9 + 0.1 * Math.sin(u.uTime.value * 31 + i)); any = true; if (o.t >= o.secs) { o.secs = 0; on[i] = 0; } } else on[i] = 0; } mesh.visible = any; if (any) lit.needsUpdate = true; },
  };
}
