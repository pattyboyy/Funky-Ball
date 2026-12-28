// Runs every check at the same time, since none depends on another, and prints each one's report whole.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const files = ['people check', 'feats part=2', 'feats part=1', 'feats part=3', 'sim part=1', 'sim part=2', 'sim part=3', 'sim part=4', 'sim part=5', 'sim part=6', 'gold', 'seven', 'guards', 'keys', 'ghost', '../tools/preload --check'], t0 = Date.now(); // the slowest first
for (const f of fs.readdirSync(new URL('./worlds/', import.meta.url))) { const id = f.replace('.mjs', ''), ask = (what, n) => Array.from({ length: n }, (_, i) => `world ${id} ${what} ${i} ${n}`); files.unshift(...ask('people', 3), ...ask('drops', 2), ...ask('runs', 2), ...ask('dares', 2), `world ${id} course`); } // and for every world after the first, the same set of questions
const run = (f, again = 1) => new Promise((done) => {
  const [name, ...args] = f.split(' '), p = spawn(process.execPath, [fileURLToPath(new URL(`./${name}.mjs`, import.meta.url)), ...args]); let out = '';
  try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* it has already finished */ } // whatever else the computer is doing comes first
  p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  p.on('close', (code) => { if (code && again && (/out of memory/.test(out) || !/^(ok|FAIL|not)/m.test(out))) { starved.push(f); return done(0); } console.log(`-- ${f} (${((Date.now() - t0) / 1000).toFixed(1)} s)${code ? ' FAILED' : ''}\n${out.trimEnd()}`); done(code); });
});
const starved = [], codes = [], queue = [...files], hands = +process.env.HANDS || Math.max(4, Math.min(os.cpus().length - 1, Math.floor(os.freemem() / 6e8))); await Promise.all(Array.from({ length: hands }, async () => { while (queue.length) codes.push(await run(queue.shift())); })); // as many at once as the computer has room for
for (const f of starved) codes.push(await run(f, 0)); // what the computer had no memory for goes again at the end, on its own
console.log(codes.some(Boolean) ? 'Some checks failed.' : `All checks passed in ${((Date.now() - t0) / 1000).toFixed(1)} s.`);
process.exit(codes.some(Boolean) ? 1 : 0);
