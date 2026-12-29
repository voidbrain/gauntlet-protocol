import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { catalog, catalogMarkdown, listPackFiles, newPack, validatePack } from '../src/index.ts';

test('a pack file added to the packs folder is in the index with no other edit', () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'pack-list-'));
  try {
    const dir = join(root, 'packs');
    mkdirSync(join(dir, 'nested'), { recursive: true });
    writeFileSync(join(dir, 'limits-day.json'), JSON.stringify({ id: 'not-a-pack' }));
    writeFileSync(join(dir, 'nested', 'inner-v1.json'), '{}');
    assert.deepEqual(listPackFiles(dir), []);
    const { pack } = newPack({ name: 'fresh-pack', dir: 'packs', cwd: root });
    const files = listPackFiles(dir);
    assert.deepEqual(files, [join(dir, 'fresh-pack-v1.json')]);
    assert.equal(pack, 'packs/fresh-pack-v1.json');
    const entries = catalog(files.map((file) => validatePack(JSON.parse(readFileSync(file, 'utf8')))));
    assert.match(catalogMarkdown(entries), /fresh-pack/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the folder of packs lists each pack once, in name order', () => {
  const files = listPackFiles('examples');
  assert.deepEqual(files, [...files].sort());
  assert.ok(files.includes(join('examples', 'smoke-v1.json')));
  assert.ok(!files.some((file) => file.includes('limits-')));
});

test('the index scripts read the whole folder, so no pack can be left out', () => {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
  for (const name of ['index:build', 'check:index'])
    assert.match(scripts[name] ?? '', /--packs=examples(?:\s|$)/, name);
});
