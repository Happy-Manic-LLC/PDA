// Words that fit. Nothing printed on a starburst or a sticker is ever clipped: if it is too big for where it goes it is
// made smaller instead, through a --fit number that the text's own font-size multiplies by (see index.html).

// The words in a starburst are fitted to its solid middle: the circle its inner points touch, less some padding.
//   star   the star-shaped box            text   the element holding the words, lines separated by <br>
//   inner  how wide that circle is, as a share of the star's own width (0.66 = the inner points are at 66% of the radius)
//   pad    how much of the circle is kept clear, all round
// Every line has to fit at its own height in the circle, so a short top line may sit where a long one could not.
// Too big by more than a fifth, the longest line is first broken in two at a space (FIGHTER / JET!); only then is the
// text made smaller. Call it again when the words change. The star has to be on the page (not display: none).
export function fitBurst(star, text, inner = 0.66, pad = 0.1) {
  if (!star || !text || !star.offsetWidth) return 1;
  if (text._src == null) text._src = text.innerHTML;
  const lines = text._src.split(/<br\s*\/?>/i).map((s) => s.trim()).filter(Boolean);
  const set = (ls) => { text.innerHTML = ls.map((l) => `<span class="ln">${l}</span>`).join(''); };
  const R = star.offsetWidth * inner * (1 - pad) / 2;
  const need = () => {
    const rows = [...text.children];
    if (!rows.length) return { k: 0, wide: -1 };
    const top = rows[0].offsetTop, last = rows[rows.length - 1], mid = (last.offsetTop + last.offsetHeight - top) / 2;
    let worst = 0, wide = -1, ww = 0;
    rows.forEach((ln, i) => {
      const w = ln.offsetWidth, h = ln.offsetHeight;
      const y = Math.abs(ln.offsetTop - top + h / 2 - mid) + h * 0.36;      // (capital letters fill about 0.72 of a line's height)
      worst = Math.max(worst, Math.hypot(w / 2, y));
      if (w > ww && /\S\s+\S/.test(ln.textContent)) { ww = w; wide = i; }
    });
    return { k: worst / R, wide };
  };
  text.style.setProperty('--fit', 1);
  set(lines);
  let n = need(), broke = false;
  if (n.k > 1.2 && n.wide >= 0) {
    // the longest line, broken at the space nearest its middle (inside its tag, if it is wrapped in one)
    const src = lines[n.wide], m = src.match(/^(<(\w+)[^>]*>)([^<]*)(<\/\2>)$/), body = m ? m[3] : src;
    if (m || !src.includes('<')) {
      const words = body.trim().split(/\s+/);
      let at = 1, best = Infinity;
      for (let i = 1; i < words.length; i++) { const d = Math.abs(words.slice(0, i).join(' ').length - body.length / 2); if (d < best) { best = d; at = i; } }
      const a = words.slice(0, at).join(' '), b = words.slice(at).join(' ');
      set([...lines.slice(0, n.wide), ...(m ? [m[1] + a + m[4], m[1] + b + m[4]] : [a, b]), ...lines.slice(n.wide + 1)]);
      n = need(); broke = true;
    }
  }
  // (words that had to be broken in two may grow a little to fill the middle they now have room in)
  const fit = n.k > 1 ? 1 / n.k : broke ? Math.min(1.22, 1 / n.k) : 1;
  text.style.setProperty('--fit', fit.toFixed(3));
  return fit;
}

// One line that must not be wider than its sticker (or the screen): made smaller to fit, never clipped.
// el has to shrink to its own words (position: absolute, inline-block or display: table), so its width is the words'.
export function fitLine(el, maxPx) {
  if (!el || !(maxPx > 0)) return 1;
  const was = parseFloat(el.style.getPropertyValue('--fit')) || 1;
  const w = el.offsetWidth / was;                 // its width at full size (sizes are in em, so it scales with --fit)
  const fit = w > maxPx ? maxPx / w : 1;
  if (Math.abs(fit - was) > 0.004) el.style.setProperty('--fit', fit.toFixed(3));
  return fit;
}
