// Go-kart test: the MENU button and the paper that hangs from it. Only MENU, MAP and RESET stay on the screen; the rest is in here under
// small headings, each with its key written beside it. Picking something puts it away, and nothing stops while it is open.
// groups: [{ name, note: () => why none of it can be picked just now, or nothing, items: [{ id, key, label, name(), go(), show(), here(), off() }] }]
//   stay = the paper stays out when you pick it (a switch you may want to press twice)
//   here = you are there, or in it, already; off = it is switched off (a toggle); show = whether it is on the paper at all
// head = a picture for the top of it, and when it is there: { el, show() }
export function buildMenu({ button, groups, can, head }) {
  const el = document.createElement('div'); el.id = 'menu'; el.setAttribute('role', 'menu'); el.hidden = true; button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-haspopup', 'menu');
  // torn off a pad: the bottom edge is not straight, and never was
  const torn = []; for (let i = 0; i <= 26; i++) torn.push(`${(100 - i / 26 * 100).toFixed(1)}% calc(100% - ${((i % 2 ? 1 : 6) + Math.random() * 5).toFixed(1)}px)`);
  const paper = document.createElement('div'), list = document.createElement('div'); paper.className = 'tag'; list.className = 'in'; paper.style.clipPath = `polygon(0 0, 100% 0, ${torn.join(', ')})`; paper.append(list); el.append(paper); document.body.append(el);
  if (head) { head.el.classList.add('head'); list.append(head.el); }
  const all = [], heads = [];
  for (const g of groups) {
    const box = document.createElement('section'), h = document.createElement('h3'), note = document.createElement('em'), grid = document.createElement('div'); h.textContent = g.name; h.append(note); box.append(h, grid); list.append(box); heads.push({ g, box, note });
    for (const it of g.items) {
      const b = document.createElement('button'), t = document.createElement('span'), k = document.createElement('i'); b.type = 'button'; b.id = it.id; b.setAttribute('role', 'menuitem'); t.textContent = it.label || ''; k.textContent = it.key || ''; k.hidden = !it.key; b.append(t, k); grid.append(b); all.push({ it, b, t, g, box });
      b.addEventListener('click', () => { if (b.disabled) return; if (it.stay) { it.go(); fresh(); return; } shut(); it.go(); });
    }
  }
  function fresh() {
    if (head) head.el.hidden = !head.show();
    for (const { g, note } of heads) { const n = g.note?.() || ''; if (note.textContent !== n) note.textContent = n; g.shut = !!n; }
    for (const { it, b, t, g } of all) { const n = it.name?.() ?? it.label, here = !!it.here?.(); if (t.textContent !== n) t.textContent = n; b.hidden = it.show ? !it.show() : false; b.disabled = here || g.shut || !!it.no?.(); b.classList.toggle('here', here); b.classList.toggle('off', !!it.off?.()); }
    for (const { box } of heads) box.hidden = ![...box.querySelectorAll('button')].some((b) => !b.hidden);
  }
  const place = () => { const r = button.getBoundingClientRect(); el.style.top = `${Math.round(r.bottom + 7)}px`; el.style.right = `${Math.round(Math.max(6, innerWidth - Math.max(r.right, innerWidth - 12 - (innerWidth - r.right > 200 ? innerWidth : 0))))}px`; el.style.setProperty('--room', `${Math.round(innerHeight - r.bottom - 15)}px`); };
  function open() { if (!el.hidden || can && !can()) return; fresh(); el.hidden = false; place(); list.scrollTop = 0; button.classList.add('on'); button.setAttribute('aria-expanded', 'true'); }
  function shut() { if (el.hidden) return; el.hidden = true; button.classList.remove('on'); button.setAttribute('aria-expanded', 'false'); if (el.contains(document.activeElement)) document.activeElement.blur(); }
  const toggle = () => (el.hidden ? open() : shut());
  button.addEventListener('click', () => { toggle(); button.blur(); });
  // a tap anywhere else puts it away. (Not a thumb that is driving: you can read and steer)
  addEventListener('pointerdown', (e) => { if (el.hidden || el.contains(e.target) || button.contains(e.target) || e.target.closest?.('#touch')) return; shut(); }, true);
  addEventListener('resize', () => { if (!el.hidden) place(); });
  let t = 0;
  return {
    get open() { return !el.hidden; }, show: open, shut, toggle, el,
    // the key of a thing on the paper works whether the paper is out or not; one that is crossed out does nothing
    press(code) { fresh(); const q = all.find((o) => o.it.code === code); if (!q || q.b.hidden || q.b.disabled) return false; shut(); q.it.go(); return true; },
    update(dt) { if (el.hidden) return; if (can && !can()) return shut(); if ((t += dt) > 0.15) { t = 0; fresh(); } },
  };
}
