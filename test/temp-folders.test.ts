import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const dir = import.meta.dirname;

test('every test file that makes a temporary folder also removes it', () => {
  const leaking = readdirSync(dir)
    .filter((name) => name.endsWith('.test.ts'))
    .filter((name) => {
      const source = readFileSync(join(dir, name), 'utf8');
      return /\bmkdtemp(Sync)?\b/.test(source) && !/\brm(Sync)?\(/.test(source);
    })
    .map((name) => 'test/' + name);
  assert.deepEqual(leaking, []);
});
