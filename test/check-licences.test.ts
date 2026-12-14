import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const fixtures = join(process.cwd(), 'test/fixtures/licences');
const run = (lock: string) =>
  spawnSync(process.execPath, ['tools/check-licences.mjs', `--lock=${join(fixtures, lock)}`], { encoding: 'utf8' });

test('all production licences allowed passes', () => {
  assert.equal(run('allowed.lock.json').status, 0);
});

test('a licence outside the allow-list fails and names the package', () => {
  const r = run('disallowed.lock.json');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /copyleft.*GPL-3\.0-only/);
});

test('a dependency with no licence fails as unknown', () => {
  const r = run('unknown.lock.json');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /mystery.*unknown/);
});

test('an OR expression passes when one alternative is allowed', () => {
  assert.equal(run('dual.lock.json').status, 0);
});

test('a dev-only dependency is ignored, whatever its licence', () => {
  assert.equal(run('dev-only.lock.json').status, 0);
});

test('the current dependency tree passes', () => {
  const r = spawnSync(process.execPath, ['tools/check-licences.mjs'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});
