import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { checkToolReferences, parseToolsSnapshot, readJSON } from '../src/index.ts';

const dir = join(process.cwd(), 'test/fixtures/tools');
const pack = readJSON(join(dir, 'pack.json')) as { cases: unknown[] };
const snapshot = (name: string) => parseToolsSnapshot(readJSON(join(dir, name)));

test('a current snapshot has no stale references, Italian case included', () => {
  assert.deepEqual(checkToolReferences(pack, snapshot('tools-list.json')), []);
});

test('a renamed tool fails with the case id and the tool', () => {
  assert.deepEqual(checkToolReferences(pack, snapshot('tools-renamed.json')), [
    'weather-en: tool "lookup_weather" is not in the tools snapshot',
  ]);
});

test('a removed argument fails with the Italian case id, the tool and the argument', () => {
  assert.deepEqual(checkToolReferences(pack, snapshot('tools-argument-removed.json')), [
    'nota-it: tool "save_note" has no argument "text" in the tools snapshot',
  ]);
});

test('a bare tools array is accepted and a malformed snapshot is refused', () => {
  assert.equal(parseToolsSnapshot([{ name: 'a' }]).size, 1);
  assert.throws(() => parseToolsSnapshot({ tools: 'x' }), /Invalid tools snapshot/);
  assert.throws(() => parseToolsSnapshot([{ name: 'a' }, { name: 'a' }]), /Invalid tools snapshot/);
  assert.throws(() => parseToolsSnapshot([{ name: 'a', inputSchema: { properties: [] } }]), /Invalid tools snapshot/);
  assert.throws(() => parseToolsSnapshot([{ name: 'a', inputSchema: null }]), /Invalid tools snapshot/);
  assert.throws(() => parseToolsSnapshot('tools'), /Invalid tools snapshot/);
});

test('validate --tools passes on a current snapshot and exits non-zero on a stale one', () => {
  const cli = join(process.cwd(), 'bin/gauntlet.mjs');
  const run = (tools: string) =>
    spawnSync(process.execPath, [cli, 'validate', `--pack=${join(dir, 'pack.json')}`, `--tools=${join(dir, tools)}`], {
      encoding: 'utf8',
    });
  const ok = run('tools-list.json');
  assert.equal(ok.status, 0);
  assert.ok(JSON.parse(ok.stdout).valid);
  assert.ok(JSON.parse(ok.stdout).toolsChecked > 0);
  const stale = run('tools-renamed.json');
  assert.notEqual(stale.status, 0);
  assert.ok(stale.stderr.includes('weather-en'));
});

test('validate --tools fails when no case names a tool: it would check nothing', () => {
  const cli = join(process.cwd(), 'bin/gauntlet.mjs');
  const r = spawnSync(
    process.execPath,
    [cli, 'validate', `--pack=${join(dir, 'pack-no-tools.json')}`, `--tools=${join(dir, 'tools-list.json')}`],
    { encoding: 'utf8' },
  );
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /checked nothing/);
});
