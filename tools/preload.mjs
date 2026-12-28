// Works out which files each world needs and writes the list into index.html, so that the page can ask for all of them
// at once instead of finding them layer by layer. Run it after adding a file or an import:   node tools/preload.mjs
// With --check it only says whether the list is up to date.
import { readFileSync, writeFileSync } from 'node:fs';
import { posix as path } from 'node:path';

const root = new URL('..', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
const inputs = (f) => [...read(f).matchAll(/^\s*(?:import|export)\s[^;]*?from\s*'([^']+)'|^\s*import\s*'([^']+)'/gm)].map((m) => m[1] ?? m[2]);
function gather(entry, seen = new Set()) { if (seen.has(entry)) return seen; seen.add(entry); for (const i of inputs(entry)) if (i.startsWith('.')) gather(path.join(path.dirname(entry), i), seen); return seen; }

const page = read('index.html'), base = gather('src/main.js');
const worlds = Object.fromEntries([...read('src/worlds/index.js').matchAll(/id: '(\w+)'[^\n]*?import\('\.\/([\w.]+)'\)/g)].map(([, id, file]) => [id, [...gather('src/worlds/' + file)].filter((f) => !base.has(f))]));
const three = JSON.parse(page.match(/<script type="importmap">(.*?)<\/script>/)[1]).imports, addons = new Set();
for (const f of base) for (const i of inputs(f)) if (i.startsWith('three/addons/')) addons.add(i.slice(13));
for (const a of ['postprocessing/Pass.js', 'postprocessing/MaskPass.js', 'shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'shaders/OutputShader.js']) addons.add(a); // what those import themselves

const link = (h) => `<link rel="modulepreload" href="${h}">`;
const block = `<!-- preload: written by tools/preload.mjs -->
${[three.three, ...[...addons].map((a) => three['three/addons/'] + a), ...base].map(link).join('\n')}
<script>{let w;try{w=localStorage.getItem('tumbleworlds-world')}catch{}const P=${JSON.stringify(worlds)};for(const f of P[w]??P.${Object.keys(worlds)[0]}){const l=document.createElement('link');l.rel='modulepreload';l.href=f;document.head.append(l)}}</script>
<!-- /preload -->`;
const next = page.includes('<!-- preload:') ? page.replace(/<!-- preload:[\s\S]*?<!-- \/preload -->/, () => block) : page.replace(/(<script type="importmap">.*?<\/script>)/, (m) => m + '\n' + block);
if (process.argv.includes('--check')) { const ok = next === page; console.log(`${ok ? 'ok  ' : 'FAIL'} the page asks for every file it needs up front`); process.exit(ok ? 0 : 1); }
writeFileSync(new URL('index.html', root), next);
console.log(`${base.size} files for every visit; ${Object.entries(worlds).map(([k, v]) => `${v.length} more for ${k}`).join(', ')}`);
