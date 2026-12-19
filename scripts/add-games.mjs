/**
 * Adds a bundle of games in one go.
 *
 *   node scripts/add-games.mjs path/to/bundle.txt
 *
 * A bundle is plain text:
 *
 *   //// file: some-game.js
 *   ...the module...
 *   //// file: other-game.js
 *   ...
 *   //// meta
 *   some-game | Some Game | tag1,tag2 | One-sentence blurb. | Controls text | unit | 10,25,40 [| low]
 *
 * Each module is written to src/games/, each meta line becomes a catalogue entry (numbered after the last game, before
 * the Corruption bonus) and a set of challenge goals. Flags after the goals: `low` marks a game where a smaller number is
 * better, `sandbox` an open-ended game with no score (its goals are minutes played).
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(new URL('..', import.meta.url).pathname);
const bundle = fs.readFileSync(process.argv[2], 'utf8');
const parts = bundle.split(/^\/\/\/\/ /m).slice(1);

const files = [];
let meta = [];
for (const part of parts) {
  const nl = part.indexOf('\n');
  const head = part.slice(0, nl).trim();
  const body = part.slice(nl + 1);
  if (head.startsWith('file:')) files.push([head.slice(5).trim(), body.replace(/\s+$/, '') + '\n']);
  else if (head === 'meta') meta = body.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

const catPath = path.join(root, 'src/games/catalog.js');
const chPath = path.join(root, 'src/engine/challenges.js');
let cat = fs.readFileSync(catPath, 'utf8');
let ch = fs.readFileSync(chPath, 'utf8');
const existing = new Set([...cat.matchAll(/id: '([a-z0-9-]+)'/g)].map((m) => m[1]));

const ids = meta.map((l) => l.split('|')[0].trim());
for (const [name] of files) {
  const id = name.replace(/\.js$/, '');
  if (!ids.includes(id)) throw new Error(`${name} has no meta line`);
}
for (const id of ids) if (!files.some(([n]) => n === `${id}.js`)) throw new Error(`${id} has a meta line but no file`);

let n = Math.max(...[...cat.matchAll(/id: '[a-z0-9-]+', n: (\d+)/g)].map((m) => Number(m[1]).valueOf()).filter((v) => v < 201), 0);
let entries = '';
let goals = '';
for (const line of meta) {
  const f = line.split('|').map((s) => s.trim());
  const [id, name, tags, blurb, controls, unit, g, ...flags] = f;
  if (existing.has(id)) throw new Error(`${id} is already in the catalogue`);
  const gs = g.split(',').map(Number);
  if (gs.length !== 3 || gs.some((v) => !Number.isFinite(v))) throw new Error(`${id}: goals must be three numbers`);
  n += 1;
  const q = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  entries += `  {\n    id: '${id}', n: ${n}, name: ${q(name)}, tags: [${tags.split(',').map((t) => q(t.trim())).join(', ')}],\n`
    + `    blurb: ${q(blurb)},\n    controls: ${q(controls)}, unit: ${q(unit)}${flags.includes('low') ? ', higherIsBetter: false' : ''}${flags.includes('sandbox') ? ', sandbox: true' : ''},\n  },\n`;
  goals += `  ${q(id)}: [${gs.join(', ')}],\n`;
}

const marker = "  {\n    id: 'corruption'";
if (!cat.includes(marker)) throw new Error('could not find the Corruption entry in the catalogue');
cat = cat.replace(marker, () => entries + marker);
cat = cat.replace(/id: 'corruption', n: \d+/, 'id: \'corruption\', n: 202');
const gm = "  'corruption':";
if (!ch.includes(gm)) throw new Error('could not find the Corruption goals');
ch = ch.replace(gm, () => goals + gm);

for (const [name, body] of files) fs.writeFileSync(path.join(root, 'src/games', name), body);
fs.writeFileSync(catPath, cat);
fs.writeFileSync(chPath, ch);
console.log(`added ${files.length} games (now up to number ${n})`);
