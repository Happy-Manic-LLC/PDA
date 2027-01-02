// REEL MODE: the page (reel.html). The shot list, PLAY and RECORD for each scene, RECORD ALL, and the switch for an upright picture.
// A scene is filmed in two goes, each of them the real game loaded fresh: first its sound, then its picture, one frame at a time. Both have to go the same way.
import { SCENES } from './scenes.js';
import { open, play, sound, picture, pack, trace } from './take.js';
const $ = (id) => document.getElementById(id), make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const stage = $('stage'), rows = new Map(); let busy = false, halt = false, server = false;

const slate = (what, how = '', k = 0) => { $('what').textContent = what; $('how').textContent = how; $('done').style.width = `${(k * 100).toFixed(1)}%`; };
const tall = () => $('tall').checked, name = (s, t) => s.file + (t ? '-vertical' : '');
function lock(on, by = null) { busy = on; halt = false; for (const b of document.querySelectorAll('button')) { b.disabled = on && b !== by; b.classList.toggle('stop', on && b === by); } $('tall').disabled = on; if (by) { by.dataset.was ||= by.textContent; by.textContent = on ? 'STOP' : by.dataset.was; } }
const size = (b) => `${(b / 1e6).toFixed(0)} MB`, say = (s, text, bad = false) => { const r = rows.get(s.id); r.note.textContent = text; r.note.classList.toggle('bad', bad); r.note.classList.toggle('ok', !bad); };

async function look(s, b) {
  if (busy) { halt = true; return; } lock(true, b); slate(s.title, 'LOADING'); let k = null;
  try { k = await open(stage, s, { tall: tall() }); slate(s.title, 'AS IT GOES'); await play(k, { stop: () => halt, on: (v) => slate(s.title, 'AS IT GOES', v) }); slate(s.title, halt ? 'STOPPED' : 'THAT WAS IT. PLAY SHOWS IT AT THE SPEED OF THIS COMPUTER, THE FILM IS ALWAYS SMOOTH'); } catch (e) { slate(s.title, e.message); } finally { lock(false, b); k?.close(); }
}

// film one. Gives back what came of it
async function film(s, t) {
  const stop = () => halt, path = [[], []], watch = (k, n) => { const step = k.step; k.step = (see) => { step(see); if (k.i % 15 === 0) path[n].push(trace(k)); }; }, label = `${s.title}${t ? ', UPRIGHT' : ''}`; let k = null;
  try {
    slate(label, 'LOADING'); k = await open(stage, s, { tall: t, sound: true }); watch(k, 0); const snd = await sound(k, { stop, on: (v) => slate(label, 'WRITING DOWN THE SOUND', v * 0.25) }); k.close(); k = null; if (halt) return null;
    slate(label, 'BACK TO THE START', 0.25); k = await open(stage, s, { tall: t }); watch(k, 1); const pic = await picture(k, { stop, on: (v) => slate(label, `FRAME ${Math.round(v * k.total)} OF ${k.total}`, 0.25 + v * 0.7) }); if (halt) return null;
    slate(label, 'PUTTING THE TWO TOGETHER', 0.96); const file = await pack(k, pic, snd, s.title), lost = pic.wanted - pic.got, off = path[0].filter((q, i) => q !== path[1][i]).length, fault = k.K.fault;
    slate(label, 'SAVING', 0.98); const kept = await keep(file, name(s, t) + '.webm'), l = [lost ? `DROPPED ${lost} OF ${pic.wanted} FRAMES` : `ALL ${pic.wanted} FRAMES`, size(file.size), kept]; if (off) l.push('SOUND AND PICTURE DID NOT GO THE SAME WAY: FILM IT AGAIN'); if (fault) l.push('THE GAME TRIPPED: ' + fault); if (snd.peak < 0.001) l.push('NO SOUND');
    return { text: l.join('. ') + '.', bad: !!(lost || off || fault || snd.peak < 0.001), lost, off, file, pic, snd };
  } finally { k?.close(); }
}
async function keep(file, as) {
  if (server) try { const r = await fetch('/api/save-reel?name=' + as, { method: 'POST', body: file }); if (r.ok) return 'SAVED AS ' + as; } catch { /* then the other way */ }
  const a = make('a'); a.href = URL.createObjectURL(file); a.download = as; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'SENT TO YOUR DOWNLOADS AS ' + as;
}
async function record(list, b) {
  if (busy) { halt = true; return; } const t = tall(); lock(true, b); const done = [];
  for (const s of list) { if (halt) break; say(s, 'FILMING'); try { const r = await film(s, t); if (!r) { say(s, 'STOPPED', true); break; } say(s, r.text, r.bad); done.push([s, r]); } catch (e) { say(s, 'DID NOT WORK: ' + e.message, true); done.push([s, { bad: true }]); } }
  const bad = done.filter((q) => q[1].bad).length, was = halt; lock(false, b); slate(was ? 'STOPPED' : done.length > 1 ? `${done.length} SCENES` : done[0]?.[0].title || '', was ? '' : bad ? `${bad} OF THEM NEED${bad === 1 ? 'S' : ''} ANOTHER LOOK: IT SAYS SO ON THE LIST` : 'IN THE CAN', was ? 0 : 1); return done;
}

for (const s of SCENES) {
  const li = make('li'), words = make('div', 'words'), note = make('span', 'note', s.note), p = make('button', 'play', 'PLAY'), r = make('button', 'rec', 'RECORD'); p.onclick = () => look(s, p); r.onclick = () => record([s], r); words.append(make('b', '', s.title), note); li.append(make('i', '', String(s.id)), words, p, r); $('list').append(li); rows.set(s.id, { note });
}
$('all').onclick = () => record(SCENES, $('all'));
$('tall').onchange = () => { document.body.classList.toggle('tall', tall()); };
slate('NOTHING YET', 'PLAY SHOWS A SCENE. RECORD FILMS IT');
fetch('/api/save-reel').then((r) => r.ok && r.json()).then((r) => { server = !!r?.ok; }).catch(() => {}).finally(() => { $('where').textContent = server ? 'FILMS GO TO captures/reel' : 'THIS SERVER CANNOT SAVE FILMS. CLOSE IT AND START IT AGAIN (npm start). UNTIL THEN THEY GO TO YOUR DOWNLOADS'; $('where').classList.toggle('bad', !server); });
window.REEL = { SCENES, open, play, sound, picture, pack, trace, film, record };
