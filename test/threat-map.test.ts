import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

// F-028-T01: fixtures are invented repositories; the checker runs against them with `--root`.
const tool = join(import.meta.dirname, '..', 'tools', 'check-threat-map.mjs');

const header = '| Risk | Evidence |\n|---|---|\n';

function fixture(files: Record<string, string>) {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'threat-map-'));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
  const run = spawnSync(process.execPath, [tool, '--root', root], { encoding: 'utf8' });
  rmSync(root, { recursive: true, force: true });
  return run;
}

const map = 'docs/security/agentic-threats.md';
const openRecord = { 'docs/work/records/F-900.md': '# F-900\n' };
const archive = { 'docs/archive/backlog-2026.md': '# Archive\n\n### F-901\n\nClosed 2026-01-01.\n' };

test('a valid map passes: a cited test that exists and an open gap record', () => {
  const run = fixture({
    [map]: `${header}| Prompt injection | \`test/a.test.ts\` |\n| Tool misuse | gap F-900 |\n`,
    'test/a.test.ts': '',
    ...openRecord,
  });
  assert.equal(run.status, 0, run.stderr);
});

test('a row with neither a cited test nor a gap record fails', () => {
  const run = fixture({ [map]: `${header}| Prompt injection | none yet |\n` });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /Prompt injection/);
});

test('a cited test file that does not exist fails', () => {
  const run = fixture({ [map]: `${header}| Prompt injection | \`test/missing.test.ts\` |\n` });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /test\/missing\.test\.ts/);
});

test('a gap record that is closed (archived) fails', () => {
  const run = fixture({ [map]: `${header}| Key misuse | gap F-901 |\n`, ...archive });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /F-901/);
});

test('a gap record that does not exist fails', () => {
  const run = fixture({ [map]: `${header}| Key misuse | gap F-777 |\n` });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /F-777/);
});

test('a missing map passes and says there is nothing to check', () => {
  const run = fixture({});
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /nothing to check/);
});

test('a valid cited test does not hide a closed gap in the same row', () => {
  const run = fixture({
    [map]: `${header}| Key misuse | \`test/a.test.ts\`, gap F-901 |\n`,
    'test/a.test.ts': '',
    ...archive,
  });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /F-901/);
});

test('every table header is skipped, not only the first', () => {
  const run = fixture({
    [map]: `${header}| Prompt injection | gap F-900 |\n\n${header}| Tool misuse | gap F-900 |\n`,
    ...openRecord,
  });
  assert.equal(run.status, 0, run.stderr);
});

test('--root with no folder fails with a usage message', () => {
  const run = spawnSync(process.execPath, [tool, '--root'], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /Usage/);
});
