// REEL MODE: one take. The real game in a frame of its own, loaded fresh, with its clock in our hands (steady.js), and a scene (scenes.js) that says where
// things stand, which buttons are pressed and where the camera is. Nothing here moves the truck: the buttons do.
import { webm } from './webm.js';
const FPS = 60, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), frame1 = () => new Promise((r) => requestAnimationFrame(r));
// (let the page breathe. A tab that nobody is looking at goes on filming)
const post = new MessageChannel(), due = []; post.port1.onmessage = () => due.shift()?.(); const breathe = () => new Promise((r) => { due.push(r); post.port2.postMessage(0); });
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };

// stage = the element it goes in. Gives back a take that is loaded and standing still, a moment before its first step
export async function open(stage, scene, { tall = false, sound = false, say = () => {} } = {}) {
  const w = tall ? 1080 : 1920, h = tall ? 1920 : 1080, f = document.createElement('iframe'); f.allow = 'autoplay'; f.tabIndex = -1; f.style.cssText = `position:absolute;left:50%;top:50%;width:${w}px;height:${h}px;border:0;pointer-events:none;transform-origin:0 0;background:#000`;
  const fit = () => { const r = stage.getBoundingClientRect(), k = Math.min(r.width / w, r.height / h) || 0.1; f.style.transform = `scale(${k}) translate(-50%, -50%)`; }; stage.replaceChildren(f); fit(); const eye = new ResizeObserver(fit); eye.observe(stage);
  say('LOADING'); f.src = `go-kart-test.html?game=truck&drive&reel=take${sound ? `&sound=${long(scene)}` : ''}`; const t0 = performance.now(), gone = () => { eye.disconnect(); try { K?.renderer.forceContextLoss(); if (!sound) W.STEADY?.ctx?.close(); } catch { /* it was on its way out */ } f.remove(); };
  let W = null, K = null; while (!(K && W.document.body?.classList.contains('ready'))) { await sleep(100); W = f.contentWindow; K = W?.KART; if (performance.now() - t0 > 90000) { gone(); throw new Error('The game did not load.'); } }
  K.hold(); const S = W.STEADY, d = K.d; { const s = W.document.createElement('style'); s.textContent = 'body > *:not(canvas#view) { display: none !important; } canvas#view { opacity: 1 !important; visibility: visible !important; } * { cursor: none !important; }'; W.document.head.append(s); W.document.body.classList.add('filming'); }
  const A = { W, K, S, d, T: K.T, tall, w, h, t: 0, go: {}, clamp, sm, lerp: (a, b, k) => a + (b - a) * k, sleep,
    // (a wobble that is the same every time)
    wob: (t, n = 0) => Math.sin(t * 7.3 + n * 2.1) * 0.5 + Math.sin(t * 12.7 + n * 5.3) * 0.32 + Math.sin(t * 23.1 + n * 1.7) * 0.18,
    // next to the truck: so far ahead, so far to its left, so high
    by: (along, side, up = 0) => { const s = Math.sin(A.yaw ?? d.yaw), c = Math.cos(A.yaw ?? d.yaw); return [d.x + s * along + c * side, d.y + up, d.z + c * along - s * side]; },
    bump: 0 };
  // nobody rings, nobody turns up, and the weather is what the scene says
  const calm = () => { K.beeper.s.next = 1e9; K.beeper.clear(); K.T.gigs.pests.on = false; Object.assign(K.T.hood, { dog: false, cats: 0, jets: false }); K.prefs.music = 0; K.T.cam.shake = 1; };
  K.sound.start(); await S.ctx?.resume?.(); calm(); if (scene.load) await scene.load(A);
  // (two places are laid as you come near them and are only seen once the graphics card has them, which is sooner on one computer than on another. Here they are there from the start)
  await K.bottle.finish(); if ((scene.at?.x ?? 0) > 96) await K.openGrounds();
  // until nothing is on its way any more
  const t1 = performance.now(); while (performance.now() - t1 < 60000 && (S.busy > 0 || S.real.now() - S.quiet < 1500 || performance.now() - t1 < 2500)) await sleep(100);
  // (a speck of paper right in front of the lens is a plate: the nearest ones are left out)
  K.view.cam.parent.traverse((o) => { const m = o.isPoints && o.material, v = m?.vertexShader, l = 'gl_PointSize = min(160.0, aSize * uScale / max(0.3, -m.z));'; if (v?.includes(l)) { m.vertexShader = v.replace(l, l.replace(';', ` * mix(smoothstep(1.2, ${(scene.specks || 4.5).toFixed(1)}, -m.z), 1.0, clamp(aSoft, 0.0, 1.0));`)); m.needsUpdate = true; } });
  S.arm(1000 + scene.id); K.reset(scene.wait || scene.at || { x: 0, z: 30, yaw: Math.PI / 2, speed: 0 }); calm(); if (!scene.works) K.fireworks.rocket = () => {}; scene.start?.(A);          // (the game sets one off for a good trick. Only the last scene wants any)
  // our camera, over whatever the game would have done with its own
  const V = K.view, turn = V.update; let was = { air: false, vy: 0 };
  V.update = (...a) => {
    if (was.air && !d.air) A.bump = Math.max(A.bump, clamp(-was.vy / 9, 0, 1.3)); was = { air: !!d.air, vy: d.vy || 0 }; A.bump *= Math.exp(-5.5 / FPS);
    const q = scene.cam(A.t, A), sh = (q.shake ?? 0) + A.bump * (q.bumps ?? 1), e = q.eye; V.c.fixed = { eye: [e[0] + A.wob(A.t * 1.9, 1) * 0.05 * sh, e[1] + A.wob(A.t * 2.3, 2) * 0.10 * sh, e[2] + A.wob(A.t * 1.7, 3) * 0.05 * sh], at: [q.at[0], q.at[1] + A.wob(A.t * 2.9, 4) * 0.07 * sh, q.at[2]], move: [0, 0, 0], fov: 50 };
    turn(...a); const c = V.cam; c.fov = q.fov; c.near = q.near ?? 0.15; c.rotateZ((q.roll || 0) + A.wob(A.t * 1.5, 5) * 0.006 * sh); c.updateProjectionMatrix(); c.updateMatrixWorld(); A.shot = q;
  };
  // the last thing before a picture is drawn
  const lens = () => { if (A.day && A.t < (scene.day ?? 1e9)) { const q = A.day; for (const [l, v, c] of q.lights) { l.intensity = v; l.color.copy(c); } R.toneMappingExposure = q.exp; if (q.fog) { const f = q.sc.fog; f.near = q.fog.near; f.far = q.fog.far; f.color.copy(q.fog.color); } } if (scene.expose) { A.exp0 ??= R.toneMappingExposure; R.toneMappingExposure = A.exp0 * scene.expose(A.t, A); } if (!scene.clear) return;
    // (a piece of a house on the lens is no picture either: left out while it is that near, and put back after. It flies on as it did)
  const c = V.cam; for (const o of scene.clear.of(A)) { const M = o.model, H = K.houses.tools; if (!M) continue; for (const p of M.list) { if (!p.st && !p.kept) continue; const near = Math.hypot(p.x - c.position.x, p.y - c.position.y, p.z - c.position.z) < scene.clear.m; if (near) { H.write(M, p, 0, 0); p.kept = true; } else if (p.kept) { p.kept = false; H.write(M, p); } } H.flush(M); }
  };
  const lead = Math.round((scene.lead || 0) * FPS), total = Math.round(scene.secs * FPS), R = K.renderer, render = R.render; let i = -lead;
  const roll = scene.roll === undefined ? 1e9 : -Math.round(scene.roll * FPS);          // (the place is built a piece a step once the truck stands there. Then it is put back to its start, and goes)
  A.slow = 1; if (scene.slow) K.show.time = (dt) => dt * A.slow;          // (the same slow motion as the show-off camera's)
  const step = (see) => { A.t = i / FPS; S.step(); calm1(); if (i === roll) { if (scene.day !== undefined) { const sc = V.cam.parent, lights = []; sc.traverse((o) => { if (o.isDirectionalLight || o.isHemisphereLight) lights.push([o, o.intensity, o.color.clone()]); }); A.day = { sc, lights, exp: R.toneMappingExposure, fog: sc.fog && { near: sc.fog.near, far: sc.fog.far, color: sc.fog.color.clone() } }; } K.reset(scene.at); } if (scene.slow) A.slow += (scene.slow(A.t, A) - A.slow) * 0.14; scene.act?.(A.t, A); R.render = see ? function (...q) { R.render = render; lens(); return render.apply(R, q); } : () => {}; K.run(1 / FPS, { steer: 0, gas: 0, ...(scene.drive?.(A.t, A) || {}) }); R.render = render; i++; }, calm1 = () => { K.beeper.s.next = 1e9; };
  return { W, K, A, S, w, h, lead, total, canvas: R.domElement, step, get i() { return i; }, close: gone, redraw: () => K.renderer.render(K.view.cam.parent, K.view.cam) };
}

// just look at it, at the speed it goes. (The run-up and the first picture are got out of the way first: those can take a while)
export async function play(k, { on = () => {}, stop = () => false } = {}) {
  const g = k.S.gate.gain, c = k.S.ctx; while (k.i < 1) k.step(k.i === 0); await frame1(); await sleep(60); g.value = 1; const t0 = c.currentTime + 0.05, from = k.i; let late = 0;
  while (k.i < k.total && !stop()) { await frame1(); const to = Math.min(k.total, from + Math.floor((c.currentTime - t0) * FPS) + 1); if (to <= k.i) continue; late = Math.max(late, to - k.i - 1); while (k.i < to) k.step(k.i === to - 1); on(k.i / k.total); } g.value = 0; return late;
}

// pass one: the sound (the take has to be opened with sound: true). Worked out rather than played, one step at a time, so a picture and its bang belong together
const QUIET = 3;          // (what was set off while it loaded gets this long to end)
export const long = (scene) => QUIET + (scene.lead || 0) + scene.secs + 0.25;
export async function sound(k, { on = () => {}, stop = () => false } = {}) {
  const { S, total, lead } = k, rate = S.ctx.sampleRate; S.gate.gain.setValueAtTime(0, 0); S.gate.gain.setValueAtTime(1, QUIET - 0.02);
  const all = await S.write((n) => (n < lead + total ? QUIET + n / FPS : null), async (n) => { if (stop()) return; while (S.busy > 0) await sleep(2); k.step(false); if (n % 20 === 0) { on(Math.max(0, k.i) / total); await breathe(); } });
  const n = Math.round(total / FPS * rate), a = Math.round((QUIET + lead / FPS) * rate), pcm = [0, 1].map((c) => all.getChannelData(c).slice(a, a + n));
  let peak = 0, sum = 0; for (const b of pcm) for (let q = 0; q < n; q++) { const v = Math.abs(b[q]); if (v > peak) peak = v; sum += v * v; } return { pcm, rate, peak, rms: Math.sqrt(sum / n / 2) };
}

// where a scene has got to at each step: two passes have to agree
export const trace = (k) => { const d = k.K.d; return `${d.x.toFixed(4)},${d.y.toFixed(4)},${d.z.toFixed(4)},${d.yaw.toFixed(4)}`; };

// pass two: the picture, one at a time, each one waited for. Nothing can be dropped; it is counted all the same
const VIDEO = (w, h, rate) => ['vp09.00.51.08', 'vp09.00.50.08', 'vp09.00.41.08'].map((codec) => ({ codec, width: w, height: h, bitrate: rate, framerate: FPS, bitrateMode: 'variable', latencyMode: 'quality' }));
export async function picture(k, { mbit = 45, on = () => {}, stop = () => false, still = null } = {}) {
  const { w, h, total } = k, out = [], page = document.createElement('canvas'); page.width = w; page.height = h; const g = page.getContext('2d', { alpha: false, desynchronized: false }); g.imageSmoothingQuality = 'high'; let bad = null, color = null, cfg = null;
  if (!window.VideoEncoder) throw new Error('This browser cannot write video. Use Chrome or Edge.'); for (const q of VIDEO(w, h, mbit * 1e6)) if ((await VideoEncoder.isConfigSupported(q)).supported) { cfg = q; break; } if (!cfg) throw new Error('This browser cannot write VP9 video. Use Chrome or Edge.');
  const enc = new VideoEncoder({ output(c, m) { if (m?.decoderConfig?.colorSpace) color = m.decoderConfig.colorSpace; const data = new Uint8Array(c.byteLength); c.copyTo(data); out.push({ t: c.timestamp / 1000, key: c.type === 'key', data }); }, error(e) { bad = e; } }); enc.configure(cfg);
  while (k.i < 0) k.step(false); const stills = {};
  while (k.i < total && !bad && !stop()) {
    const n = k.i; k.step(true); g.drawImage(k.canvas, 0, 0, w, h); const v = new VideoFrame(page, { timestamp: Math.round(n * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(v, { keyFrame: n % FPS === 0 }); v.close();
    if (still?.includes(n)) stills[n] = await new Promise((r) => page.toBlob(r, 'image/jpeg', 0.94)); while (enc.encodeQueueSize > 3 && !bad) await sleep(1); if (n % 2 === 0) { on(n / total); await breathe(); }
  }
  if (!bad) await enc.flush(); enc.close(); if (bad) throw bad; return { video: out, color: color && { primaries: color.primaries, transfer: color.transfer, matrix: color.matrix, fullRange: color.fullRange }, wanted: total, got: out.length, stills, bytes: out.reduce((a, q) => a + q.data.length, 0) };
}

// the sound into Opus
async function opus({ pcm, rate, peak }) {
  const n = pcm[0].length, secs = n / rate, oc = new OfflineAudioContext(2, Math.round(secs * 48000), 48000), b = oc.createBuffer(2, n, rate), s = oc.createBufferSource(); pcm.forEach((q, c) => b.copyToChannel(q, c)); s.buffer = b; const low = oc.createGain(); low.gain.value = Math.min(1, 0.89 / (peak || 1)); s.connect(low); low.connect(oc.destination); s.start(); const r = await oc.startRendering(), out = []; let head = null, bad = null;
  const enc = new AudioEncoder({ output(c, m) { if (m?.decoderConfig?.description && !head) head = new Uint8Array(m.decoderConfig.description instanceof ArrayBuffer ? m.decoderConfig.description : m.decoderConfig.description.buffer); const data = new Uint8Array(c.byteLength); c.copyTo(data); out.push({ t: c.timestamp / 1000, data }); }, error(e) { bad = e; } }); enc.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 256000 });
  const L = r.getChannelData(0), R = r.getChannelData(1), step = 4800; for (let i = 0; i < L.length; i += step) { const m = Math.min(step, L.length - i), data = new Float32Array(m * 2); data.set(L.subarray(i, i + m), 0); data.set(R.subarray(i, i + m), m); const a = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round(i / 48000 * 1e6), data }); enc.encode(a); a.close(); }
  await enc.flush(); enc.close(); if (bad) throw bad; if (!head) { head = new Uint8Array(19); head.set(new TextEncoder().encode('OpusHead')); const v = new DataView(head.buffer); v.setUint8(8, 1); v.setUint8(9, 2); v.setUint16(10, 312, true); v.setUint32(12, 48000, true); } return { audio: out, head, skip: new DataView(head.buffer, head.byteOffset).getUint16(10, true) };
}
export async function pack(k, pic, snd, title) { const a = snd ? await opus(snd) : { audio: [], head: null, skip: 0 }; return webm({ w: k.w, h: k.h, fps: FPS, secs: k.total / FPS, video: pic.video, audio: a.audio, head: a.head, skip: a.skip, color: pic.color, title }); }
