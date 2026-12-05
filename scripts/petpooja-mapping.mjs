/**
 * Drafts / checks src/data/petpooja-map.json. Works from a SAVED "Fetch Menu" answer; it never calls Petpooja.
 *   node scripts/petpooja-mapping.mjs check                 -> what is still unmapped
 *   node scripts/petpooja-mapping.mjs draft menu.json       -> prints a draft mapping and the problems to settle by hand
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function load(file) {
  const js = ts.transpileModule(readFileSync(path.join(root, file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  new Function('exports', 'module', js)(module.exports, module);
  return module.exports;
}
const { MENU } = load('src/data/menu.ts');
const { checkMapping, suggestMapping, sellable } = load('src/lib/petpooja/mapping.ts');
const mapping = JSON.parse(readFileSync(path.join(root, 'src/data/petpooja-map.json'), 'utf8'));
const label = (s) => `${s.name}${s.mode === 'jain' ? ' (Jain)' : ''} [${s.id}]`;
const [command, file] = process.argv.slice(2);

if (command === 'draft' && file) {
  const { items, unmatched, priceDifferences } = suggestMapping(MENU, JSON.parse(readFileSync(file, 'utf8')));
  process.stdout.write(JSON.stringify({ ...mapping, items }, null, 2) + '\n');
  console.error(`\nNot matched by name (${unmatched.length}):\n  ${unmatched.map(label).join('\n  ') || 'none'}`);
  console.error(`Price differences (${priceDifferences.length}):\n  ${priceDifferences.join('\n  ') || 'none'}`);
} else if (command === 'check') {
  const r = checkMapping(MENU, mapping);
  console.log(`${sellable(MENU).length - r.missing.length} of ${sellable(MENU).length} dish/menu pairs are mapped.`);
  if (r.missing.length) console.log(`Missing:\n  ${r.missing.map(label).join('\n  ')}`);
  if (r.unknownIds.length) console.log(`Not on the website menu: ${r.unknownIds.join(', ')}`);
  if (r.repeated.length) console.log(`Same Petpooja item used twice:\n  ${r.repeated.join('\n  ')}`);
  process.exitCode = r.missing.length || r.unknownIds.length ? 1 : 0;
} else {
  console.error('Use:  node scripts/petpooja-mapping.mjs check   |   node scripts/petpooja-mapping.mjs draft <fetched-menu.json>');
  process.exitCode = 2;
}
