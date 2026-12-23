import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import {
  defaults,
  emptyLedger,
  hash,
  evidenceProfile,
  recordRun,
  runNightPlan,
  validateNightPlan,
  validateNightPriorities,
  validateNightRunRecord,
  validateReport,
  parseNightWindow,
  preflightNightInputs,
  createDefaultRuntimeAdapter,
  type Pack,
  type Profile,
  type Report,
  type NightStage,
} from '../src/index.ts';

const cli = (...args: string[]) => spawnSync(process.execPath, ['bin/gauntlet.mjs', ...args], { encoding: 'utf8' });

const makeProfile = (
  id: string,
  model: string,
  endpoint = 'http://127.0.0.1:11434',
  cache = 'neutral',
  backend?: Profile['backend'],
): Profile => ({
  schemaVersion: 1,
  id,
  model,
  quantization: 'Q4_K_M',
  endpoint,
  context: 8192,
  maxOutputTokens: 2048,
  temperature: null,
  topP: null,
  topK: null,
  seed: 42,
  think: null,
  parallel: 1,
  hardware: 'neutral-36g',
  cache,
  ...(backend ? { backend } : {}),
  residency: 'suite',
});

const makePack = (id: string, caseIds: string[]): Pack => ({
  schemaVersion: 1,
  id,
  version: '1.0.0',
  cases: caseIds.map((c) => ({
    id: c,
    layer: 'model',
    split: 'regression',
    capabilities: ['structured-output'],
    critical: false,
    expensive: false,
    messages: [{ role: 'user', content: `Case ${c}` }],
    expected: { kind: 'json', value: { ok: true } },
  })),
});

const makeReport = (pack: Pack, profile: Profile, durationMs: number): Report => ({
  schemaVersion: 1,
  id: `rep-${pack.id}-${profile.id}`,
  pack: pack.id,
  packVersion: pack.version,
  caseCount: pack.cases.length,
  packHash: hash(pack),
  registryHash: null,
  profile,
  profileHash: hash(evidenceProfile(profile)),
  modelDigest: 'a'.repeat(64),
  started: '2026-12-02T01:00:00.000Z',
  finished: '2026-12-02T01:04:00.000Z',
  sourceStable: true,
  limits: { ...defaults, repeat: 1 },
  results: pack.cases.map((c, idx) => ({
    id: c.id,
    iteration: 1,
    layer: 'model',
    split: 'regression',
    capabilities: ['structured-output'],
    critical: false,
    status: 'passed',
    durationMs: idx === 0 ? durationMs + 5000 : durationMs,
    performance: {
      phase: idx === 0 ? 'cold-model' : 'warm-model',
      loadMs: idx === 0 ? 4000 : 0,
      promptMs: null,
      generationMs: null,
      providerTotalMs: null,
      inputTokens: 15,
      outputTokens: 30,
      tokensPerSecond: 12,
      timeToFirstTokenMs: 90,
    },
    tokens: 30,
    reason: null,
    responseHash: 'd'.repeat(64),
  })),
  passed: true,
  complete: true,
  promotion: false,
  usage: { outputTokens: 30 * pack.cases.length },
  runtime: { provider: 'ollama', node: 'v24.0.0', platform: 'darwin', arch: 'arm64' },
});

test('F-036-T05: night-plan CLI preflight stops and names missing profile, pack or limits with concrete fix', () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-preflight-'));
  try {
    const outPath = join(root, 'plan.json');
    const res = cli(
      'night-plan',
      '--ledger',
      join(root, 'ledger.json'),
      '--packs',
      join(root, 'missing-pack.json'),
      '--profiles',
      join(root, 'missing-profile.json'),
      '--limits',
      join(root, 'missing-limits.json'),
      '--out',
      outPath,
    );
    assert.notEqual(res.status, 0);
    assert.match(res.stderr, /missing-limits\.json/);
    assert.match(res.stderr, /missing-pack\.json/);
    assert.match(res.stderr, /missing-profile\.json/);
    assert.match(res.stderr, /Fix:/);
    assert.equal(existsSync(outPath), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('F-036-T08: end-to-end join across night-plan CLI, runner on fake runtimes/clock, and night-summary leaves ledger byte-identical and calibrates next plan', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-e2e-'));
  try {
    const p1 = makePack('italian-quality-v1', ['it1', 'it2']);
    const p2 = makePack('coding-v1', ['c1', 'c2']);
    const prof = makeProfile('gemma4-12b', 'gemma4:12b', 'http://127.0.0.1:11434', 'neutral', 'ollama');

    const p1Path = join(root, 'italian-quality-v1.json');
    const p2Path = join(root, 'coding-v1.json');
    const profPath = join(root, 'gemma4-12b.json');
    const limitsPath = join(root, 'limits-night.json');
    const prioritiesPath = join(root, 'priorities.json');
    const ledgerPath = join(root, 'ledger.json');
    const planPath = join(root, 'night-plan.json');
    const outDir = join(root, 'night-out');

    writeFileSync(p1Path, JSON.stringify(p1, null, 2));
    writeFileSync(p2Path, JSON.stringify(p2, null, 2));
    writeFileSync(profPath, JSON.stringify(prof, null, 2));
    writeFileSync(limitsPath, JSON.stringify({ ...defaults, repeat: 1 }, null, 2));
    writeFileSync(
      prioritiesPath,
      JSON.stringify({ schemaVersion: 1, packs: ['italian-quality-v1', 'coding-v1'] }, null, 2),
    );
    const ledgerBytesBefore = JSON.stringify(emptyLedger(), null, 2) + '\n';
    writeFileSync(ledgerPath, ledgerBytesBefore);

    // 1. Run `gauntlet night-plan` CLI (proposes ordered queue, writes plan, runs nothing)
    const planCli = cli(
      'night-plan',
      '--ledger',
      ledgerPath,
      '--packs',
      `${p2Path},${p1Path}`,
      '--profiles',
      profPath,
      '--limits',
      limitsPath,
      '--priorities',
      prioritiesPath,
      '--window',
      '01:00-07:00',
      '--now',
      '2026-12-01T22:00:00.000Z',
      '--out',
      planPath,
    );
    assert.equal(planCli.status, 0, planCli.stderr);
    assert.match(planCli.stdout, /italian-quality-v1__gemma4-12b/);
    assert.match(planCli.stdout, /basis: default/);
    assert.equal(existsSync(planPath), true);

    const savedPlan = validateNightPlan(JSON.parse(readFileSync(planPath, 'utf8')));
    assert.equal(savedPlan.approved, false);
    assert.deepEqual(
      savedPlan.stages.map((s) => s.pack),
      ['italian-quality-v1', 'coding-v1'],
    );
    // Ledger untouched after planning
    assert.equal(readFileSync(ledgerPath, 'utf8'), ledgerBytesBefore);

    // 2. Owner approves plan -> runner executes on fake runtime & fake clock
    savedPlan.approved = true;
    let fakeClock = Date.parse(savedPlan.window.start);
    const calls: string[] = [];
    const fakeFetch = (async (url: unknown) => {
      calls.push(new URL(String(url)).pathname);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    const runRecord = await runNightPlan(savedPlan, {
      outDir,
      clock: () => fakeClock,
      consumerUnload: async () => {
        calls.push('consumer-unload');
      },
      runtime: createDefaultRuntimeAdapter({ fetch: fakeFetch }),
      executeStage: async (ctx) => {
        fakeClock += 3 * 60000;
        const pack = ctx.stage.pack === 'italian-quality-v1' ? p1 : p2;
        writeFileSync(ctx.reportPath, JSON.stringify(makeReport(pack, prof, 22000), null, 2) + '\n');
        return { exitCode: 0 };
      },
    });
    assert.equal(
      runRecord.stages.every((s) => s.status === 'passed'),
      true,
    );
    assert.equal(calls[0], 'consumer-unload');
    assert.ok(calls.includes('/api/tags'));
    assert.ok(calls.includes('/api/generate'));
    // Ledger byte-identical after execution!
    assert.equal(readFileSync(ledgerPath, 'utf8'), ledgerBytesBefore);

    // 3. Run `gauntlet night-summary` CLI
    const runFile = join(outDir, 'night-run.json');
    const sumCli = cli('night-summary', `--run=${runFile}`, `--ledger=${ledgerPath}`);
    assert.equal(sumCli.status, 0, sumCli.stderr);
    assert.match(sumCli.stdout, /2 passed, 0 failed, 0 skipped/);
    assert.match(sumCli.stdout, /gauntlet ledger --ledger=.* --report=.*italian-quality-v1__gemma4-12b\.report\.json/);
    // Ledger STILL byte-identical after summary!
    assert.equal(readFileSync(ledgerPath, 'utf8'), ledgerBytesBefore);

    // 4. Feed the saved stage report into the next `night-plan` -> basis becomes measured!
    const nextPlanPath = join(root, 'next-plan.json');
    const nextCli = cli(
      'night-plan',
      `--ledger=${ledgerPath}`,
      `--packs=${p1Path}`,
      `--profiles=${profPath}`,
      `--limits=${limitsPath}`,
      `--reports=${runRecord.stages[0]!.reportPath!}`,
      `--now=2026-12-02T22:00:00.000Z`,
      `--out=${nextPlanPath}`,
      '--json',
    );
    assert.equal(nextCli.status, 0, nextCli.stderr);
    const nextPlan = validateNightPlan(JSON.parse(nextCli.stdout));
    assert.equal(nextPlan.stages[0]!.estimate.basis, 'measured');

    // 5. Verify the printed `gauntlet ledger` command actually works when owner decides to merge
    const mergeCli = cli(
      'ledger',
      `--ledger=${ledgerPath}`,
      `--report=${runRecord.stages[0]!.reportPath!}`,
      `--pack=${p1Path}`,
    );
    assert.equal(mergeCli.status, 0, mergeCli.stderr);
    assert.notEqual(readFileSync(ledgerPath, 'utf8'), ledgerBytesBefore);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('B-016-T02: night-run exits 1 when every stage was skipped, and still writes its record', () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-skipped-'));
  try {
    const write = (name: string, value: unknown) => {
      writeFileSync(join(root, name), JSON.stringify(value));
      return join(root, name);
    };
    const planPath = join(root, 'plan.json');
    const planCli = cli(
      'night-plan',
      `--ledger=${write('ledger.json', emptyLedger())}`,
      `--packs=${write('pack.json', makePack('coding-v1', ['c1']))}`,
      `--profiles=${write('profile.json', makeProfile('gemma4-12b', 'gemma4:12b'))}`,
      `--limits=${write('limits.json', { ...defaults, repeat: 1 })}`,
      '--window=01:00-07:00',
      '--now=2026-12-01T22:00:00.000Z',
      `--out=${planPath}`,
    );
    assert.equal(planCli.status, 0, planCli.stderr);
    const plan = validateNightPlan(JSON.parse(readFileSync(planPath, 'utf8')));
    write('plan.json', { ...plan, approved: true });

    // That window is over, so the end-time guard skips the only stage before any model is asked.
    const run = cli('night-run', `--plan=${planPath}`, `--out-dir=${join(root, 'out')}`, '--execute');
    assert.match(run.stdout, /0 passed, 0 failed, 1 skipped/);
    assert.equal(existsSync(join(root, 'out/night-run.json')), true);
    assert.equal(run.status, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('F-036: validation and runtime adapter error branches reject malformed inputs safely', async () => {
  assert.throws(() => validateNightPriorities(null), /expected object/);
  assert.throws(() => validateNightPriorities({ schemaVersion: 2 }), /schemaVersion/);
  assert.throws(() => validateNightPriorities({ schemaVersion: 1, bogus: [] }), /Unknown priority field/);
  assert.throws(() => validateNightPriorities({ schemaVersion: 1, packs: [''] }), /non-empty string/);
  assert.throws(() => validateNightPriorities({ schemaVersion: 1, pairs: [{ pack: 'a', profile: '' }] }), /non-empty/);
  assert.throws(() => validateNightPlan({}), /Invalid night plan/);
  assert.throws(() => validateNightRunRecord({}), /Invalid night run record/);
  assert.throws(() => parseNightWindow('bad', Date.now()), /Invalid window/);
  assert.throws(() => parseNightWindow('01:00-01:00', Date.now()), /cannot be equal/);
  assert.throws(() => parseNightWindow('01:00-07:00', Date.now(), 'bad-date'), /Invalid windowDate/);

  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-preflight-bad-'));
  try {
    const badJson = join(root, 'bad.json');
    writeFileSync(badJson, '{"bad":true}');
    const pre = preflightNightInputs({
      packPaths: [badJson],
      profilePaths: [badJson],
      limitsPath: badJson,
      prioritiesPath: badJson,
      ledgerPath: badJson,
      reportPaths: [join(root, 'nope.json')],
    });
    assert.equal(pre.ok, false);
    assert.ok(pre.issues.length >= 6);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }

  const adapter500 = createDefaultRuntimeAdapter({
    fetch: (async () => new Response('fail', { status: 503 })) as typeof fetch,
    comfyPythonCheck: () => ({ ok: false, reason: 'Standalone python missing torch' }),
  });
  const baseStage: NightStage = {
    id: 'p__m',
    pack: 'p',
    packPath: null,
    profile: 'm',
    profilePath: null,
    runtime: 'ollama',
    model: 'm',
    endpoint: 'http://127.0.0.1:11434',
    dependsOn: [],
    reason: 'new',
    pendingCases: ['c1'],
    estimatedMinutes: 1,
    estimate: {
      basis: 'default',
      measured: false,
      medianCaseMs: 1000,
      cases: 1,
      repeats: 1,
      loadMs: 0,
      coldStartMs: 0,
      totalMs: 1000,
      estimatedMinutes: 0.02,
      observedCases: 0,
      totalCases: 1,
      discountedReports: 0,
    },
    plannedStart: '2026-12-02T01:00:00.000Z',
    plannedEnd: '2026-12-02T01:01:00.000Z',
  };
  assert.equal((await adapter500.checkReady(baseStage)).ok, false);
  assert.equal((await adapter500.unload(baseStage)).ok, false);
  assert.equal((await adapter500.checkReady({ ...baseStage, runtime: 'comfyui' })).ok, false);
  assert.equal((await adapter500.unload({ ...baseStage, runtime: 'comfyui' })).ok, false);
  assert.equal((await adapter500.checkReady({ ...baseStage, runtime: 'llama.cpp' })).ok, false);
  assert.equal((await adapter500.unload({ ...baseStage, runtime: 'llama.cpp' })).ok, true);
  assert.equal((await adapter500.checkReady({ ...baseStage, endpoint: 'https://example.com' })).ok, false);
});

// B-019 and B-020 together: the real CLI from plan to ledger, against a fake Ollama on loopback (no model).
test('B-019, B-020: night-run asks only the planned cases, goes on after a wrong answer, and its reports merge', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-planned-'));
  const asked: string[] = [];
  const models = ['first:1b', 'second:1b'];
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const input = body ? JSON.parse(body) : {};
    const answer = (value: unknown) => res.end(JSON.stringify(value));
    if (req.url === '/api/version') answer({ version: '0.0.1' });
    else if (req.url === '/api/show') answer({ details: { quantization_level: 'Q4_K_M' }, capabilities: [] });
    else if (req.url === '/api/tags')
      answer({ models: models.map((name, i) => ({ name, size: 1, digest: String(i + 1).repeat(64) })) });
    else if (req.url === '/api/ps') answer({ models: [] });
    else if (req.url === '/api/chat') {
      const content = input.messages.at(-1).content;
      asked.push(`${input.model} ${content}`);
      const ok = !(input.model === 'first:1b' && content === 'Case b');
      answer({
        model: input.model,
        message: { role: 'assistant', content: JSON.stringify({ ok }) },
        done: true,
        done_reason: 'stop',
        prompt_eval_count: 5,
        eval_count: 5,
      });
    } else answer({ done: true, done_reason: 'unload' });
  });
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const write = (name: string, value: unknown) => {
      writeFileSync(join(root, name), JSON.stringify(value));
      return join(root, name);
    };
    const profiles = models.map((model, i) => makeProfile(`p${i + 1}`, model, endpoint));
    const pack = makePack('growing', ['a', 'b', 'c']);
    // Case a already has a result under both profiles, from when it was the only case of the pack.
    const before = makePack('growing', ['a']);
    const ledger = profiles.reduce(
      (l, profile) => recordRun(l, makeReport(before, profile, 1000), before),
      emptyLedger(),
    );
    const ledgerPath = write('ledger.json', ledger);
    const packPath = write('pack.json', pack);
    const planPath = join(root, 'plan.json');
    // Two cases a stage: the planned ones are the second and third of the pack.
    const planCli = cli(
      'night-plan',
      `--ledger=${ledgerPath}`,
      `--packs=${packPath}`,
      `--profiles=${profiles.map((p, i) => write(`profile${i + 1}.json`, p)).join(',')}`,
      `--limits=${write('limits.json', { ...defaults, repeat: 1, maxCases: 2, outputTokens: 20480, suiteMs: 3600000 })}`,
      '--window=01:00-07:00',
      '--now=2026-12-01T22:00:00.000Z',
      `--out=${planPath}`,
    );
    assert.equal(planCli.status, 0, planCli.stderr);
    const plan = validateNightPlan(JSON.parse(readFileSync(planPath, 'utf8')));
    assert.deepEqual(
      plan.stages.map((s) => s.pendingCases),
      [
        ['b', 'c'],
        ['b', 'c'],
      ],
    );
    const now = Date.now();
    write('plan.json', {
      ...plan,
      approved: true,
      window: {
        ...plan.window,
        start: new Date(now - 60000).toISOString(),
        end: new Date(now + 1800000).toISOString(),
      },
    });
    const child = spawn(
      process.execPath,
      [
        'bin/gauntlet.mjs',
        'night-run',
        `--plan=${planPath}`,
        `--out-dir=${join(root, 'out')}`,
        '--execute',
        '--allow-models',
      ],
      { env: { ...process.env, HOME: root } },
    );
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    const [code] = await once(child, 'exit');
    assert.deepEqual(asked, ['first:1b Case b', 'first:1b Case c', 'second:1b Case b', 'second:1b Case c'], output);
    assert.equal(code, 0, output);
    assert.match(output, /\[measured\] growing__p1: .*\(cases: 1 passed, 1 failed, 1 already current\)/);
    assert.match(output, /\[passed\] growing__p2: .*\(cases: 2 passed, 1 already current\)/);

    const record = validateNightRunRecord(JSON.parse(readFileSync(join(root, 'out/night-run.json'), 'utf8')));
    const report = validateReport(JSON.parse(readFileSync(record.stages[0]!.reportPath!, 'utf8')));
    // F-093: a stage may run until the window ends, not for the whole suite limit.
    assert.ok(report.limits.suiteMs <= 1800000, String(report.limits.suiteMs));
    assert.deepEqual(
      report.results.map((r) => [r.id, r.status, r.status === 'not-run' ? r.reason : null]),
      [
        ['a', 'not-run', 'skipped-current'],
        ['b', 'failed', null],
        ['c', 'passed', null],
      ],
    );
    assert.equal(report.complete, true);
    assert.deepEqual(JSON.parse(readFileSync(ledgerPath, 'utf8')), ledger);
    const merge = cli(
      'ledger',
      `--ledger=${ledgerPath}`,
      `--report=${record.stages[0]!.reportPath!}`,
      `--pack=${packPath}`,
    );
    assert.equal(merge.status, 0, merge.stderr);
    assert.equal(JSON.parse(readFileSync(ledgerPath, 'utf8')).entries.length, 4);
  } finally {
    server.closeAllConnections();
    server.close();
    rmSync(root, { recursive: true, force: true });
  }
});

for (const known of [true, false])
  test(`F-093, B-022: a stage whose time ends in the middle of a case is measured, and the next stage runs${known ? '' : '; both say that the server was not known'}`, async () => {
    const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-cut-'));
    const models = ['first:1b', 'second:1b'];
    const server = createServer(async (req, res) => {
      let body = '';
      for await (const chunk of req) body += chunk;
      const input = body ? JSON.parse(body) : {};
      const answer = (value: unknown) => res.end(JSON.stringify(value));
      if (req.url === '/api/version') answer({ version: '0.0.1' });
      else if (req.url === '/api/show') answer({ details: { quantization_level: 'Q4_K_M' }, capabilities: [] });
      else if (req.url === '/api/tags')
        answer({ models: models.map((name, i) => ({ name, size: 1, digest: String(i + 1).repeat(64) })) });
      else if (req.url === '/api/ps') answer({ models: [] });
      else if (req.url !== '/api/chat') answer({ done: true, done_reason: 'unload' });
      // The first model is slow at its second case; the server stays healthy.
      else if (input.model !== 'first:1b' || input.messages.at(-1).content !== 'Case b')
        answer({
          model: input.model,
          message: { role: 'assistant', content: '{"ok":true}' },
          done: true,
          done_reason: 'stop',
          prompt_eval_count: 5,
          eval_count: 5,
        });
    });
    try {
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      const endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
      const write = (name: string, value: unknown) => {
        writeFileSync(join(root, name), JSON.stringify(value));
        return join(root, name);
      };
      const profiles = models.map((model, i) => makeProfile(`p${i + 1}`, model, endpoint));
      const planPath = join(root, 'plan.json');
      const planCli = cli(
        'night-plan',
        `--ledger=${write('ledger.json', emptyLedger())}`,
        `--packs=${write('pack.json', makePack('growing', ['a', 'b']))}`,
        `--profiles=${profiles.map((p, i) => write(`profile${i + 1}.json`, p)).join(',')}`,
        `--limits=${write('limits.json', { ...defaults, repeat: 1, outputTokens: 20480, suiteMs: 8000 })}`,
        '--window=01:00-07:00',
        '--now=2026-12-01T22:00:00.000Z',
        `--out=${planPath}`,
      );
      assert.equal(planCli.status, 0, planCli.stderr);
      const plan = validateNightPlan(JSON.parse(readFileSync(planPath, 'utf8')));
      const now = Date.now();
      write('plan.json', {
        ...plan,
        approved: true,
        window: {
          ...plan.window,
          start: new Date(now - 60000).toISOString(),
          end: new Date(now + 1800000).toISOString(),
        },
      });
      const child = spawn(
        process.execPath,
        [
          'bin/gauntlet.mjs',
          'night-run',
          `--plan=${planPath}`,
          `--out-dir=${join(root, 'out')}`,
          '--execute',
          '--allow-models',
        ],
        // Without lsof on the PATH nobody can say which process serves the model.
        { env: { ...process.env, HOME: root, ...(known ? {} : { PATH: join(root, 'none') }) } },
      );
      let output = '';
      child.stdout.on('data', (d) => (output += d));
      child.stderr.on('data', (d) => (output += d));
      await once(child, 'exit');
      const record = validateNightRunRecord(JSON.parse(readFileSync(join(root, 'out/night-run.json'), 'utf8')));
      assert.deepEqual(
        record.stages.map((s) => s.status),
        ['measured', 'passed'],
        output,
      );
      const cut = validateReport(JSON.parse(readFileSync(record.stages[0]!.reportPath!, 'utf8')));
      assert.equal(cut.sourceStable, true);
      assert.deepEqual(
        cut.results.map((r) => r.status),
        ['passed', 'error'],
      );
      assert.equal(cut.serverUnread, known ? undefined : 'before');
      for (const s of record.stages)
        assert.equal(/could not be read before the run/.test(s.reason ?? ''), !known, String(s.reason));
      assert.equal(output.match(/could not be read before the run/g)?.length ?? 0, known ? 0 : 2, output);
    } finally {
      server.closeAllConnections();
      server.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
