import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { validateReport, executeWithEvidence, readEvidence, defaults, type Pack } from '../src/index.ts';
import { fake, pack, profile } from './helpers/evidence-model.ts';
for (const [what, after, stable, kept] of [
  ['answers late once', 'if [ ! -e "$D/late" ]; then : > "$D/late"; exec sleep 20; fi; echo 4242', true, true],
  ['never answers', 'exec sleep 20', true, false],
  ['cannot start', 'exit 0', true, false],
  ['cannot start, the first one too', 'exit 0', true, false],
  ['names another process', 'echo 4343', false, false],
  ['finds nothing listening', 'exit 1', false, false],
] as const)
  test(`B-022-T01: after the run, a look at the server process that ${what}`, async () => {
    const root = mkdtempSync(join(realpathSync(tmpdir()), 'evidence-server-'));
    const path = process.env.PATH;
    try {
      const bin = join(root, 'bin');
      mkdirSync(bin);
      const script = (name: string, body: string) =>
        writeFileSync(join(bin, name), `#!/bin/sh\nD='${root}'\n${body}\n`, { mode: 0o755 });
      script('lsof', `if [ ! -e "$D/asked" ]; then echo 4242; exit; fi\n${after}`);
      script('ps', "echo 'Mon Jan  5 10:00:00 2026'");
      const first = what === 'cannot start, the first one too';
      process.env.PATH = first ? join(root, 'none') : `${bin}:${path}`;
      const f = fake();
      const fetcher: typeof fetch = async (...args) => {
        if (new URL(String(args[0])).pathname === '/api/chat') {
          writeFileSync(join(root, 'asked'), '');
          if (what === 'cannot start') process.env.PATH = join(root, 'none');
        }
        return f.fetcher(...args);
      };
      const result = await executeWithEvidence(pack, profile, defaults, {
        execute: true,
        allowModels: true,
        fetch: fetcher,
        cacheDirectory: join(root, 'cache'),
        output: join(root, 'out.json'),
      });
      assert.equal(f.calls, 1);
      assert.equal(result.report.sourceStable, stable);
      assert.equal(result.report.passed, stable);
      assert.equal(existsSync(join(root, 'cache')), kept, 'only a run on one known server process is reused');
      const unread = !stable || kept ? undefined : first ? 'before' : 'after';
      assert.equal(result.report.serverUnread, unread);
      assert.equal(readEvidence(join(root, 'out.json')).serverUnread, unread, 'the report on disk says so too');
      if (unread) {
        assert.match(result.reason, new RegExp(`could not be read ${unread} the run`));
        assert.throws(() => validateReport({ ...result.report, serverUnread: 'later' }), /report/i);
      }
      if (!stable) assert.match(result.reason, /server process changed/);
    } finally {
      process.env.PATH = path;
      rmSync(root, { recursive: true, force: true });
    }
  });
for (const when of ['before', 'after'] as const)
  test(`B-022-T02: a run resumed from a report with serverUnread (${when}) keeps it and is not reused`, async () => {
    const root = mkdtempSync(join(realpathSync(tmpdir()), 'evidence-resume-unread-'));
    const path = process.env.PATH;
    try {
      const bin = join(root, 'bin');
      mkdirSync(bin);
      writeFileSync(join(bin, 'lsof'), '#!/bin/sh\necho 4242\n', { mode: 0o755 });
      writeFileSync(join(bin, 'ps'), "#!/bin/sh\necho 'Mon Jan  5 10:00:00 2026'\n", { mode: 0o755 });
      const twoCases: Pack = { ...pack, cases: [pack.cases[0], { ...pack.cases[0], id: 'second' }] };
      process.env.PATH = when === 'before' ? join(root, 'none') : `${bin}:${path}`;
      const f1 = fake();
      let chats = 0;
      const fetcher: typeof fetch = async (...args) => {
        if (new URL(String(args[0])).pathname === '/api/chat') {
          chats++;
          if (when === 'after') process.env.PATH = join(root, 'none');
          if (chats === 2) return new Response('error', { status: 500 });
        }
        return f1.fetcher(...args);
      };
      const first = await executeWithEvidence(twoCases, profile, defaults, {
        execute: true,
        allowModels: true,
        fetch: fetcher,
        cacheDirectory: join(root, 'cache'),
        output: join(root, 'out-1.json'),
      });
      assert.equal(first.report.complete, false);
      assert.equal(first.report.serverUnread, when);
      process.env.PATH = `${bin}:${path}`;
      const f2 = fake();
      const resumed = await executeWithEvidence(twoCases, profile, defaults, {
        execute: true,
        allowModels: true,
        fetch: f2.fetcher,
        cacheDirectory: join(root, 'cache'),
        output: join(root, 'out-2.json'),
        resume: readEvidence(join(root, 'out-1.json')),
      });
      assert.equal(f2.calls, 1);
      assert.equal(resumed.report.complete, true);
      assert.equal(resumed.report.passed, true);
      assert.equal(resumed.report.serverUnread, when);
      assert.equal(readEvidence(join(root, 'out-2.json')).serverUnread, when);
      assert.match(resumed.reason, new RegExp(`could not be read ${when} the run`));
      assert.equal(existsSync(join(root, 'cache')), false, 'a resumed report with an unread server is not reused');
    } finally {
      process.env.PATH = path;
      rmSync(root, { recursive: true, force: true });
    }
  });
test('B-022-T02: a run killed after an unread first look keeps serverUnread when resumed', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'evidence-killed-unread-'));
  const path = process.env.PATH;
  try {
    const bin = join(root, 'bin');
    mkdirSync(bin);
    writeFileSync(join(bin, 'lsof'), '#!/bin/sh\necho 4242\n', { mode: 0o755 });
    writeFileSync(join(bin, 'ps'), "#!/bin/sh\necho 'Mon Jan  5 10:00:00 2026'\n", { mode: 0o755 });
    const twoCases: Pack = { ...pack, cases: [pack.cases[0], { ...pack.cases[0], id: 'second' }] };
    process.env.PATH = join(root, 'none');
    const f1 = fake();
    let chats = 0;
    let checkpoint: ReturnType<typeof readEvidence> | undefined;
    const fetcher: typeof fetch = async (...args) => {
      if (new URL(String(args[0])).pathname === '/api/chat' && ++chats === 2) {
        checkpoint = readEvidence(join(root, 'out-1.json'));
        return new Response('error', { status: 500 });
      }
      return f1.fetcher(...args);
    };
    await executeWithEvidence(twoCases, profile, defaults, {
      execute: true,
      allowModels: true,
      fetch: fetcher,
      cacheDirectory: join(root, 'cache'),
      output: join(root, 'out-1.json'),
    });
    assert.ok(checkpoint);
    assert.equal(checkpoint.results.length, 1);
    assert.equal(checkpoint.complete, false);
    assert.equal(checkpoint.serverUnread, 'before');
    process.env.PATH = `${bin}:${path}`;
    const f2 = fake();
    const resumed = await executeWithEvidence(twoCases, profile, defaults, {
      execute: true,
      allowModels: true,
      fetch: f2.fetcher,
      cacheDirectory: join(root, 'cache'),
      output: join(root, 'out-2.json'),
      resume: checkpoint,
    });
    assert.equal(f2.calls, 1);
    assert.equal(resumed.report.complete, true);
    assert.equal(resumed.report.passed, true);
    assert.equal(resumed.report.serverUnread, 'before');
    assert.equal(readEvidence(join(root, 'out-2.json')).serverUnread, 'before');
    assert.match(resumed.reason, /could not be read before the run/);
    assert.equal(existsSync(join(root, 'cache')), false, 'a run resumed from an unread checkpoint is not reused');
  } finally {
    process.env.PATH = path;
    rmSync(root, { recursive: true, force: true });
  }
});
