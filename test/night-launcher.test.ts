import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

// B-016: the launcher the guide gives, run as written except for its folder, checkout, start and deadline.
function runGuideLauncher(dir: string, repo: string) {
  const guide = readFileSync('docs/guides/night-runs.md', 'utf8');
  const block = [...guide.matchAll(/```bash\n([\s\S]*?)```/g)].map((m) => m[1]).find((b) => b.includes('new -- night'));
  assert.ok(block, 'the guide gives a launcher made by `npm run new -- night`');
  const swap = (text: string, from: string, to: string) => {
    assert.ok(text.includes(from), `the guide's launcher has ${from}`);
    return text.replace(from, () => to);
  };
  const inTwoHours = new Date(Date.now() + 2 * 3_600_000).toTimeString().slice(0, 5);
  let script = swap(block, '"$PWD/night-out"', `'${dir}'`);
  script = swap(script, '--repo "$PWD"', `--repo '${repo}'`);
  script = swap(script, '--start 01:00 --deadline 06:00', `--deadline ${inTwoHours}`);
  script = swap(script, '--minutes 240', '--minutes 1');
  script = swap(script, /^nohup .*$/m.exec(script)?.[0] ?? 'nohup', 'bash "$NIGHT_DIR/launch.sh"');
  // No real caffeinate: a stub that ends at once.
  mkdirSync(join(dir, 'bin'));
  writeFileSync(join(dir, 'bin/caffeinate'), '#!/bin/sh\nexit 0\n');
  chmodSync(join(dir, 'bin/caffeinate'), 0o755);
  const result = spawnSync('bash', ['-c', script], {
    encoding: 'utf8',
    env: { ...process.env, PATH: `${join(dir, 'bin')}:${process.env.PATH}` },
  });
  return { status: result.status, log: readFileSync(join(dir, 'launch.log'), 'utf8') };
}

const withDir = (run: (dir: string) => void) => {
  const dir = mkdtempSync(join(tmpdir(), 'gauntlet-night-'));
  try {
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

test('B-016: a night whose checkout is gone ends with an error and says so in the log', () => {
  withDir((dir) => {
    const { status, log } = runGuideLauncher(dir, join(dir, 'gone'));
    assert.equal(status, 1);
    assert.match(log, /stop: no fresh worktree/);
    assert.doesNotMatch(log, /exit 0/);
  });
});

test("B-016: a stage that fails logs its own exit code, not the log line's", () => {
  withDir((dir) => {
    // A checkout with nothing to install: the stage's first command fails, offline.
    const repo = join(dir, 'repo');
    const git = (...args: string[]) => {
      const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], {
        encoding: 'utf8',
      });
      assert.equal(r.status, 0, r.stderr);
      return r.stdout.trim();
    };
    git('init', '-q', '-b', 'main', repo);
    git('-C', repo, 'commit', '-q', '--allow-empty', '-m', 'empty');
    git('-C', repo, 'remote', 'add', 'origin', repo);
    const { log } = runGuideLauncher(dir, repo);
    assert.match(log, /end night-run: exit [1-9]/);
    // The night runs origin/main as it is at the start: the log names that commit, and the worktree to remove later.
    assert.ok(log.includes(`commit ${git('-C', repo, 'rev-parse', 'HEAD')}`), log);
    assert.match(log, /the worktree \S+ stays for review$/m);
  });
});
