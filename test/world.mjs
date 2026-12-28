// The same questions for every world: does its course hold together, can the bot and ordinary people finish it, does a
// ball ever stick or run wild, and can everything on offer be done?
//   node test/world.mjs <id> [course|runs|drops|people|dares] [part] [parts]
import fs from 'node:fs';
import { Bot } from '../src/core.js';
import { STEP } from '../src/physics.js';
import { person } from './people.mjs';
import { attempt } from './dares.mjs';

const [, , id, what = 'course', part = '0', parts = '1'] = process.argv, W = await import(`./worlds/${id}.mjs`), level = W.buildLevel(), { Game, fair } = W, mine = (_, i) => i % +parts === +part;
const check = (ok, text) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); if (!ok) process.exitCode = 1; };

if (what === 'course') {
  const { sections, checkpoints: C, peaches, bodies, parts: meshes, line } = level, gaps = C.map((c, i) => (C[i + 1]?.s ?? level.length) - c.s), names = sections.map((q) => q.name);
  check(level.length > 1500, `${Math.round(level.length)} m long, ${sections.length} lands, ${C.length} flags, ${peaches.filter((p) => !p.gold).length} to collect and ${peaches.filter((p) => p.gold).length} golden, ${bodies.length} bodies, ${Math.round(meshes.reduce((n, m) => n + m.idx.length / 3, 0) / 1000)}k triangles`);
  const here = new URL(`../src/worlds/${id}`, import.meta.url), looks = [`${here}.js`, ...fs.readdirSync(here).filter((f) => !/^(course|rules|words|tunes)\./.test(f)).map((f) => `${here}/${f}`)].map((f) => fs.readFileSync(new URL(f), 'utf8')).join('\n'), bare = [...new Set(meshes.map((m) => m.mat))].filter((k) => !new RegExp(`\\b${k}\\b`).test(looks));
  check(!bare.length, `every surface has a look of its own ${bare.join(' ')}`);
  check(sections.length >= 14 && peaches.length >= 180 && peaches.filter((p) => p.gold).length >= 7, 'as much in it as the first world');
  check(Math.max(...gaps, C[0].s) < 200 && Math.min(...gaps) > 15, `flags ${Math.round(Math.min(...gaps))} to ${Math.round(Math.max(...gaps, C[0].s))} m apart`);
  check(names.join() === W.names.join() && names.every((n) => W.marks[n] && W.tunes.moods[W.moods[n]]), 'every land has its mark and its music');
  const odd = Object.entries(W.tunes.moods).filter(([, m]) => ['bass', 'chord', 'lead', 'taiko', 'wood'].some((k) => m[k] && m[k].length !== m.len) || (m.A && [m.A, m.B, m.C].some((q) => q && q.length !== m.A.length))).map(([k]) => k); check(!odd.length, `every bar of music is full ${odd.join(' ')}`);
  check(new Set(W.seals.map((s) => s.id)).size === 12 && W.ranks.at(-1)[0] < 0, 'twelve seals, and a rank for everyone');
  const bad = C.map((c, i) => { const g = new Game(level); g.startAt(i); for (let k = 0; k < 5 / STEP; k++) g.tick([0, 0], []); return g.state === 'play' ? 0 : `${i + 1} (${g.state})`; }).filter(Boolean); check(!bad.length, `nobody falls who waits a moment at a flag ${bad.join(' ')}`);
  const g = new Game(level); let ink = 0; for (const { p } of peaches) if (p.some((v) => !Number.isFinite(v))) ink++; check(!ink && line.every((q) => q.p.every(Number.isFinite)) && g.world, 'no holes in the numbers');
}
if (what === 'runs') {
  const out = Array.from({ length: 12 }, (_, i) => i).filter(mine).map((i) => { const g = new Game(level), bot = new Bot(level); g.world.setTime(i * 1.37); bot.go(0, g.world.t); let falls = 0; while (g.state !== 'goal' && g.state !== 'timeup' && g.elapsed < 900) { const ev = []; g.tick(bot.steer(g), ev); for (const e of ev) { if (e.type === 'fall') falls++; if (e.type === 'respawn') bot.restart(g.ball, g.world.t); } } return { won: g.state === 'goal', falls, t: g.elapsed, left: g.time }; });
  check(out.every((r) => r.won) && out.reduce((n, r) => n + r.falls, 0) <= out.length / 3, `the racing line finishes ${out.filter((r) => r.won).length}/${out.length}, in ${out.map((r) => Math.round(r.t)).join(' ')} s with ${out.reduce((n, r) => n + r.falls, 0)} falls`);
}
if (what === 'drops') { // leave a ball anywhere, then push it each way in turn
  const odd = []; let n = 0; const L = level.line, posts = level.bodies.filter((b) => (W.solid ?? []).includes(b.tag)).map((b) => b.home); // things nobody starts inside of
  for (let i = 0; i < L.length; i += 2) for (const side of [-1.4, 0, 1.4]) { if (n++ % +parts !== +part) continue;
    const a = L[i].p, up = L[Math.min(i + 1, L.length - 1)].p, b = Math.hypot(up[0] - a[0], up[2] - a[2]) > 0.05 ? up : L[Math.min(i + 2, L.length - 1)].p, l = Math.hypot(b[0] - a[0], b[2] - a[2]), f = l > 0.05 ? /* (at the foot of a step the next point is straight up: look past it) */ [(b[0] - a[0]) / l, (b[2] - a[2]) / l] : [1, 0], g = new Game(level); g.state = 'play'; g.time = 1e6; g.ball.p = [a[0] - f[1] * side, a[1] + 0.9, a[2] + f[0] * side]; g.footing = a[1]; g.locate(L[i].s); g.world.setTime(i * 0.31); if (posts.some((q) => Math.hypot(q[0] - g.ball.p[0], q[2] - g.ball.p[2]) < (W.room ?? 1))) continue;
    const run = (q, s) => { for (let k = 0; k < s / STEP && g.state === 'play'; k++) { g.tick(q, []); if (Math.hypot(...g.ball.v) > 48) { odd.push('wild@' + Math.round(g.at)); return; } } }; run([0, 0], 7); if (g.under > 0.8 && !g.flows?.held && g.ball.ground?.tag !== 'mire' && g.ball.p[1] > level.line[g.mile].p[1] - 4) odd.push('sunk@' + Math.round(g.at)); if (g.state !== 'play') continue;
    const p0 = [...g.ball.p]; let far = 0; for (const d of [0, 1.57, 3.14, 4.71, 0.78]) { run([Math.cos(d) * f[0] - Math.sin(d) * f[1], Math.sin(d) * f[0] + Math.cos(d) * f[1]], 1.1); far = Math.max(far, Math.hypot(g.ball.p[0] - p0[0], g.ball.p[2] - p0[2])); if (g.state !== 'play') break; } if (g.state === 'play' && far < 0.8) odd.push(`wedged@${Math.round(g.at)}`); }
  check(!odd.length, `a ball left anywhere never sticks, sinks or runs wild ${odd.slice(0, 8).join(' ')}`);
}
if (what === 'people') { // one process plays a few; all.mjs has no way to add them up, so each share is judged alone
  const runs = Array.from({ length: 12 }, (_, i) => 48 + i).filter(mine).map((s) => person(level, 'average', s, Game)), n = runs.length, clean = runs.filter(({ g }) => g.state === 'goal' && !g.again).length, falls = runs.reduce((a, r) => a + r.falls.length, 0) / n, worst = level.sections.map((q, i) => [q.name, runs.reduce((a, r) => a + r.lands[i].falls, 0) / n]).sort((a, b) => b[1] - a[1])[0];
  check(clean >= Math.floor((fair.finish / 12) * n), `average players finish in time ${clean}/${n}, with ${runs.map(({ g }) => Math.round(g.time)).join(' ')} s left`); check(falls <= fair.falls + 4 / n && worst[1] <= fair.worst + 4 / n, `they fall ${falls.toFixed(1)} times a run, most in ${worst[0]} (${worst[1].toFixed(1)})`);
}
if (what === 'dares') for (const [name, d] of Object.entries(W.dares(level)).filter(mine)) { const r = Array.from({ length: 6 }, (_, k) => attempt(level, Game, d, k)); check(r.some((q) => q.lived), `${name}: done ${r.filter((q) => q.done).length}/6, lived ${r.filter((q) => q.lived).length}/6`); }
