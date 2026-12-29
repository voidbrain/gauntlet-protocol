import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// AGENTS.md, "Architecture": `src/` owns the reusable protocol; `bin/` owns the CLI; consumer adapters and domain
// packs live outside it. And "Adding things": a pack is in `index:build` and `check:index`.

const root = join(import.meta.dirname, '..');

/** Files of `src/` that import (statically, dynamically or by re-export) from `bin/` or `examples/`. */
export function boundaryBreaches(dir: string): string[] {
  const out: string[] = [];
  const walk = (folder: string) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.(?:ts|mts|mjs|js)$/.test(entry.name)) {
        const text = readFileSync(path, 'utf8');
        const specifiers = [...text.matchAll(/(?:\bfrom|\bimport\s*\(?|\brequire\s*\()\s*['"]([^'"]+)['"]/g)].map(
          (m) => m[1] ?? '',
        );
        if (specifiers.some((s) => /(?:^|\/)(?:bin|examples)\//.test(s))) out.push(path);
      }
    }
  };
  walk(dir);
  return out;
}

/** Top-level `examples/*-v<N>.json` packs that a script of package.json does not name (a listed non-pack is skipped). */
export function unindexedPacks(examples: string, scripts: Record<string, string>, notPacks: string[]): string[] {
  const packs = readdirSync(examples).filter((f) => /-v\d+\.json$/.test(f) && !notPacks.includes(f));
  return packs.flatMap((f) =>
    ['index:build', 'check:index']
      .filter((s) => !(scripts[s] ?? '').includes(`examples/${f}`))
      .map((s) => `${f}: ${s}`),
  );
}

const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts as Record<string, string>;
// a schema example, not an evaluation pack
const NOT_PACKS = ['smoke-schema-v1.json'];

test('src/ never imports bin/ or examples/', () => {
  assert.deepEqual(boundaryBreaches(join(root, 'src')), []);
});

test('the boundary check refuses an import of bin/ or examples/ from src/', () => {
  const dir = mkdtempSync(join(tmpdir(), 'boundary-'));
  try {
    mkdirSync(join(dir, 'nested'));
    writeFileSync(join(dir, 'ok.ts'), "import { a } from './nested/a.ts';\n");
    writeFileSync(join(dir, 'nested', 'a.ts'), "export const a = 1;\nconst b = await import('../../bin/cli.mjs');\n");
    writeFileSync(join(dir, 'c.ts'), "export * from '../examples/coding-v1/grade.mjs';\n");
    assert.deepEqual(
      boundaryBreaches(dir)
        .map((p) => p.slice(dir.length + 1))
        .sort(),
      ['c.ts', 'nested/a.ts'],
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('every evaluation pack in examples/ is in index:build and check:index', () => {
  assert.deepEqual(unindexedPacks(join(root, 'examples'), scripts, NOT_PACKS), []);
});

test('the pack check refuses a pack that a script leaves out', () => {
  const dir = mkdtempSync(join(tmpdir(), 'packs-'));
  try {
    for (const f of ['a-v1.json', 'b-v2.json', 'schema-v1.json', 'limits.json']) writeFileSync(join(dir, f), '{}');
    const found = unindexedPacks(
      dir,
      { 'index:build': '--packs=examples/a-v1.json,examples/b-v2.json', 'check:index': '--packs=examples/a-v1.json' },
      ['schema-v1.json'],
    );
    assert.deepEqual(found, ['b-v2.json: check:index']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
