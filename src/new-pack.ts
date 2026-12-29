import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { validatePack } from './index.ts';

const namePattern = /^[a-z][a-z0-9-]{0,40}$/;
const indexScripts = ['index:build', 'check:index'];

// The pack template: one English and one Italian example case, graded by meaning (json-rubric).
// Replace the prompts and rubrics with the feature's own cases.
const template = (name: string) => ({
  schemaVersion: 1,
  id: name,
  version: '1.0.0',
  cases: [
    {
      id: 'example-en-regression',
      layer: 'model',
      split: 'regression',
      capabilities: ['language-control', 'structured-output'],
      critical: true,
      expensive: false,
      messages: [{ role: 'user', content: 'In English, greet the team. Return only JSON.' }],
      expected: {
        kind: 'json-rubric',
        value: {
          exact: { language: 'en' },
          field: 'reply',
          rubric: { required: [['hello', 'hi', 'greetings']], forbidden: ['ciao', 'salve'], maxWords: 20 },
        },
      },
      area: 'language-translation',
      requirements: ['local-model-runtime'],
      responseFormat: 'json',
    },
    {
      id: 'example-it-regression',
      layer: 'model',
      split: 'regression',
      capabilities: ['language-control', 'structured-output'],
      critical: true,
      expensive: false,
      messages: [{ role: 'user', content: 'In italiano, saluta la squadra. Restituisci solo JSON.' }],
      expected: {
        kind: 'json-rubric',
        value: {
          exact: { language: 'it' },
          field: 'reply',
          rubric: { required: [['ciao', 'salve', 'buongiorno']], forbidden: ['hello', 'hi'], maxWords: 20 },
        },
      },
      area: 'language-translation',
      requirements: ['local-model-runtime'],
      responseFormat: 'json',
    },
  ],
});

/** Writes `<dir>/<name>-v1.json` and adds it to the index scripts of `package.json` when they list packs. */
export function newPack(options: { name: string; dir?: string; cwd?: string }): { pack: string; indexed: string[] } {
  const { name } = options;
  if (typeof name !== 'string' || !namePattern.test(name))
    throw Error('Invalid pack name: use lowercase letters, digits and hyphens, starting with a letter (40 at most)');
  const cwd = resolve(options.cwd ?? '.');
  const dir = resolve(cwd, options.dir ?? 'examples');
  // The nearest existing folder, with links followed, must be inside the project too.
  let existing = dir;
  while (!existsSync(existing)) existing = dirname(existing);
  const outside = (path: string, root: string) => {
    const inside = relative(root, path);
    return inside === '..' || inside.startsWith('..' + sep) || isAbsolute(inside);
  };
  if (isAbsolute(options.dir ?? '') || outside(dir, cwd) || outside(realpathSync(existing), realpathSync(cwd)))
    throw Error('Pack directory must be inside the project');
  const file = join(dir, `${name}-v1.json`);
  if (existsSync(file)) throw Error('Pack already exists: ' + relative(cwd, file));
  const pack = validatePack(template(name));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(pack, null, 2) + '\n', { flag: 'wx' });
  const path = relative(cwd, file).replaceAll('\\', '/');
  const indexed: string[] = [];
  const manifest = join(cwd, 'package.json');
  if (existsSync(manifest)) {
    const json = JSON.parse(readFileSync(manifest, 'utf8')) as { scripts?: Record<string, string> };
    for (const script of indexScripts) {
      const text = json.scripts?.[script];
      const list = text?.match(/--packs=(\S+)/)?.[1].split(',');
      // A folder in the list already covers every pack file in it.
      if (text === undefined || !list || text.includes(path) || list.includes(dirname(path))) continue;
      json.scripts![script] = text.replace(/--packs=\S+/, (list) => `${list},${path}`);
      indexed.push(script);
    }
    if (indexed.length) writeFileSync(manifest, JSON.stringify(json, null, 2) + '\n');
  }
  return { pack: path, indexed };
}
