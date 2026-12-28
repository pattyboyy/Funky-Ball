// The course seen from above, painted on a little hanging scroll. North is up, and it unrolls as you go.
// A world may add lines of its own as [frames, width, class] and rounds as [centre, radius, class]. A course that is piled up on
// itself gives `near`, [behind, ahead]: only that stretch of it is drawn in full and the rest is faint, and `zoom` brings it closer.
// `view` says which way the page looks at it: how far across and how far down each of x, y and z goes.
// `figure` is a drawing to lie underneath a whole one, in metres, and `box` how much room it needs: [left, top, right, bottom].
// A course whose outline is a picture gives `whole`, the width of the line: all of it stays in view, and the part you have done is inked in.
export function buildMap(level, svg, { lines: extra = [], rounds = [], near, zoom = 1, whole, view, figure, box } = {}) {
  if (whole) return buildWhole(level, svg, whole, view, figure, box);
  const at = (p) => `${p[0].toFixed(1)} ${p[2].toFixed(1)}`, WIDE = 120, TALL = 268, BAR = 8;
  const line = (frames, w, cls) => { const pts = frames.filter((_, i) => i % 3 === 0 || i === frames.length - 1); return [w, cls, 'M' + pts.map(({ p }) => at(p)).join('L')]; };
  const lines = [...extra.map((q) => line(...q)), ...level.track.map(({ fr, w, cls }) => line(fr, w || 2.4, w ? cls : 'gap'))];
  const gold = level.peaches.flatMap(({ p, gold }, i) => (gold ? [[p, i]] : []));
  svg.setAttribute('viewBox', `0 0 ${WIDE + BAR} ${TALL}`);
  svg.innerHTML = '<g class="land"><g class="under">' + lines.filter(([, c]) => c !== 'gap').map(([w, , d]) => `<path d="${d}" stroke-width="${w + 2.6}"/>`).join('') + rounds.map(([c, r]) => `<circle cx="${c[0]}" cy="${c[2]}" r="${r + 1.3}"/>`).join('') + '</g>'
    + lines.map(([w, c, d]) => `<path class="${c}" d="${d}" stroke-width="${w}"/>`).join('') + rounds.map(([c, r, k]) => `<circle class="${k}" cx="${c[0]}" cy="${c[2]}" r="${r}"/>`).join('')
    + level.checkpoints.map(({ p }) => `<circle class="flag" cx="${p[0]}" cy="${p[2]}" r="3"/>`).join('')
    + `<circle class="moon" cx="${level.goal.p[0]}" cy="${level.goal.p[2]}" r="5"/>`
    + gold.map(([p]) => `<use class="gold" href="#loot" x="${p[0] - 9}" y="${p[2] - 9}" width="18" height="18"/>`).join('')
    + '<circle class="them" r="4.6"/><circle class="you" r="6"/></g>'
    // how much of the whole way is behind you, with a notch for every flag
    + `<rect class="bar" x="${WIDE}" width="${BAR}" height="${TALL}"/><rect class="done" x="${WIDE}" width="${BAR}"/>` + level.checkpoints.map(({ s }) => `<path class="notch" d="M${WIDE} ${(TALL * (1 - s / level.length)).toFixed(1)}h${BAR}"/>`).join('');
  const q = (s) => svg.querySelector(s), land = q('.land'), you = q('.you'), them = q('.them'), done = q('.done'), flags = [...svg.querySelectorAll('.flag')], fruit = [...svg.querySelectorAll('.gold')];
  let seen = '', faded = -1e9; const spans = [];
  if (near) { // which part of the way everything belongs to
    const where = (p) => { let best = 1e9, s = 0; for (const f of level.line) { const d = (p[0] - f.p[0]) ** 2 + 4 * (p[1] - f.p[1]) ** 2 + (p[2] - f.p[2]) ** 2; if (d < best) { best = d; s = f.s; } } return s; }, all = (sel) => [...svg.querySelectorAll(sel)], tops = all('.land > path'), lows = all('.under path'), discs = all('.land > circle').slice(0, rounds.length), dark = all('.under circle'); let low = 0;
    [...extra.map(([fr]) => [where(fr[0].p), where(fr.at(-1).p)]), ...level.track.map(({ s, fr }) => [s, s + fr.at(-1).s])].forEach(([a, b], i) => spans.push([lines[i][1] === 'gap' ? [tops[i]] : [tops[i], lows[low++]], a, b]));
    rounds.forEach(([c, r], i) => { const s = where(c); spans.push([[discs[i], dark[i]], s - r, s + r]); }); level.checkpoints.forEach(({ s }, i) => spans.push([[flags[i]], s, s])); gold.forEach(([p], i) => { const s = where(p); spans.push([[fruit[i]], s, s]); }); spans.push([[q('.moon')], level.length, level.length]);
  }
  return (ball, ghost, game) => {
    land.setAttribute('transform', `translate(${WIDE / 2} ${TALL * 0.6}) scale(${zoom}) translate(${(-ball[0]).toFixed(1)} ${(-ball[2]).toFixed(1)})`); if (near) fade(game.at);
    you.setAttribute('transform', `translate(${at(ball)})`); them.style.display = ghost ? '' : 'none'; if (ghost) them.setAttribute('transform', `translate(${at(ghost)})`);
    const h = TALL * Math.min(1, game.at / level.length); done.setAttribute('y', (TALL - h).toFixed(1)); done.setAttribute('height', h.toFixed(1));
    const k = `${game.checkpoint}|${gold.map(([, i]) => +game.got[i])}`; if (k === seen) return; seen = k;
    flags.forEach((f, i) => f.classList.toggle('on', i <= game.checkpoint));
    fruit.forEach((f, i) => { f.style.display = game.got[gold[i][1]] ? 'none' : ''; });
  };
  function fade(s) { if (Math.abs(s - faded) < 5) return; faded = s; for (const [els, a, b] of spans) { const far = b < s - near[0] || a > s + near[1]; for (const e of els) e.classList.toggle('far', far); } }
}
function buildWhole(level, svg, wide, view = [[1, 0, 0], [0, 0, 1]], figure = '', box) {
  const [ax, ay] = view.map((v) => (p) => p[0] * v[0] + p[1] * v[1] + p[2] * v[2]), L = level.line, xs = L.map((q) => ax(q.p)), zs = L.map((q) => ay(q.p)), pad = wide * 3.4, x0 = box?.[0] ?? Math.min(...xs) - pad, z0 = box?.[1] ?? Math.min(...zs) - pad, W = (box?.[2] ?? Math.max(...xs) + pad) - x0, H = (box?.[3] ?? Math.max(...zs) + pad) - z0, at = (p) => `${ax(p).toFixed(1)} ${ay(p).toFixed(1)}`, d = 'M' + L.filter((_, i) => i % 3 === 0 || i === L.length - 1).map(({ p }) => at(p)).join('L');
  svg.setAttribute('viewBox', `${x0.toFixed(0)} ${z0.toFixed(0)} ${W.toFixed(0)} ${H.toFixed(0)}`); svg.parentElement?.classList.add('whole'); svg.parentElement?.style.setProperty('--shape', (W / H).toFixed(3));
  svg.innerHTML = `${figure ? `<g class="figure">${figure}</g>` : ''}<g class="under"><path d="${d}" stroke-width="${wide * 2}"/></g><path class="road" d="${d}" stroke-width="${wide}"/><path class="inked" d="${d}" stroke-width="${wide}" pathLength="1000" stroke-dasharray="0 2000"/>` + level.checkpoints.map(({ p }) => `<circle class="flag" cx="${ax(p)}" cy="${ay(p)}" r="${wide * 0.7}"/>`).join('') + `<circle class="moon" cx="${ax(level.goal.p)}" cy="${ay(level.goal.p)}" r="${wide * 1.5}"/><circle class="them" r="${wide * 1.4}"/><circle class="you" r="${wide * 2}"/>`;
  const q = (s) => svg.querySelector(s), you = q('.you'), them = q('.them'), ink = q('.inked'), flags = [...svg.querySelectorAll('.flag')]; let was = -9, seen = -9;
  return (ball, ghost, game) => { you.setAttribute('transform', `translate(${at(ball)})`); them.style.display = ghost ? '' : 'none'; if (ghost) them.setAttribute('transform', `translate(${at(ghost)})`); if (Math.abs(game.at - was) > 2) { was = game.at; ink.setAttribute('stroke-dasharray', `${((1000 * was) / level.length).toFixed(1)} 2000`); } if (game.checkpoint !== seen) { seen = game.checkpoint; flags.forEach((f, i) => f.classList.toggle('on', i <= seen)); } };
}
