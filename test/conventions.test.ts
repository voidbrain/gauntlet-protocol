import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// AGENTS.md, "Architecture": `src/` owns the reusable protocol; `bin/` owns the CLI; consumer adapters and domain
// packs live outside it.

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
