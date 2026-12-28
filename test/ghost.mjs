// Headless check: a recorded run replays where the ball really was, survives saving, and is dropped when the course changes.
import { buildLevel } from '../src/level.js';
import { Game, Bot } from '../src/game.js';
import { Tape, courseId } from '../src/ghost.js';

let bad = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) bad++; };
const level = buildLevel(), id = courseId(level), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const g = new Game(level), bot = new Bot(level), tape = new Tape(id), truth = [];
let shoved = false, frame = 0;
while (g.state !== 'goal' && g.state !== 'timeup') {
  const ev = [], dt = [1 / 60, 1 / 50, 1 / 144, 1 / 28][frame++ % 4]; // uneven frames, as in real life
  if (!shoved && g.section === 1 && g.ball.p[2] < -15) { shoved = true; g.ball.p = [6, 3, -15]; } // one fall, to test the respawn jump
  g.update(dt, bot.steer(g), ev);
  for (const e of ev) { if (e.type === 'respawn') bot.restart(g.ball, g.world.t); if (e.type === 'checkpoint') tape.splits[e.i] = g.elapsed; }
  if (g.state === 'play') { const t = g.elapsed; tape.add(t, g.ball.p); truth.push([t, [...g.ball.p]]); }
}
tape.score = g.score;
const text = tape.save(), back = Tape.load(text, id);
check(g.state === 'goal' && g.falls === 1, `recorded a finished run with ${g.falls} fall, ${tape.splits.length} splits, ${(text.length / 1024).toFixed(1)} KB saved`);
check(back && back.length === tape.length && back.score === g.score && back.splits.length === level.checkpoints.length, 'saved and loaded unchanged');
const err = truth.map(([t, p]) => dist(back.at(t).p, p)).sort((a, b) => a - b), at = (q) => err[Math.floor(q * (err.length - 1))];
check(at(0.99) < 0.12, `replay follows the ball (median ${at(0.5).toFixed(3)}, 99% within ${at(0.99).toFixed(3)} units)`);
check(truth.every(([t]) => { const r = back.at(t); return [...r.p, ...r.v].every(Number.isFinite) && Math.hypot(...r.v) < 60; }), 'no wild speeds, not even across the fall');
check(back.at(2000).done && !back.at(5).done, 'knows when it is finished');
const other = buildLevel(); other.bodies[0].tris[0] += 1;
check(!Tape.load(text, courseId(other)) && !Tape.load('junk', id) && !Tape.load(null, id), 'dropped when the course changes or the save is damaged');
for (let k = 0; k < 60; k++) for (let j = 0; j < 60; j++) g.update(1 / 60, [0, 0], []);
check(dist(g.ball.p, level.goal.p) < 7, `after a win the ball hovers by the gate (${g.ball.p.map((x) => x.toFixed(1)).join(', ')} after a minute)`);
process.exit(bad ? 1 : 0);
