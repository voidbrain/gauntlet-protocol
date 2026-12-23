import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  defaults,
  emptyLedger,
  hash,
  evidenceProfile,
  buildNightPlan,
  runNightPlan,
  validateNightPlan,
  summarizeNightRun,
  formatNightSummary,
  estimateDurationHistory,
  estimateStageDuration,
  createDefaultRuntimeAdapter,
  type Pack,
  type Profile,
  type Report,
  type NightStage,
  type NightRuntimeAdapter,
  type NightStageExecutionResult,
} from '../src/index.ts';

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

const makeStageReport = (pack: Pack, profile: Profile, durationMs: number, passed = true): Report => ({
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
  finished: '2026-12-02T01:05:00.000Z',
  sourceStable: true,
  limits: { ...defaults, repeat: 1 },
  results: pack.cases.map((c, idx) => ({
    id: c.id,
    iteration: 1,
    layer: 'model',
    split: 'regression',
    capabilities: ['structured-output'],
    critical: false,
    status: passed ? 'passed' : 'failed',
    durationMs: idx === 0 ? durationMs + 8000 : durationMs,
    performance: {
      phase: idx === 0 ? 'cold-model' : 'warm-model',
      loadMs: idx === 0 ? 5000 : 0,
      promptMs: null,
      generationMs: null,
      providerTotalMs: null,
      inputTokens: 20,
      outputTokens: 40,
      tokensPerSecond: 10,
      timeToFirstTokenMs: 100,
    },
    tokens: 40,
    reason: passed ? null : 'mismatch',
    responseHash: 'c'.repeat(64),
  })),
  passed,
  complete: true,
  promotion: false,
  usage: { outputTokens: 40 * pack.cases.length },
  runtime: { provider: 'ollama', node: 'v24.0.0', platform: 'darwin', arch: 'arm64' },
});

test('F-036-T06: runner refuses an unapproved plan', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-run-'));
  try {
    const p = makePack('coding-v1', ['c1']);
    const prof = makeProfile('gemma-12b', 'gemma4:12b', 'http://127.0.0.1:11434', 'neutral', 'ollama');
    const plan = buildNightPlan({
      packs: [p],
      profiles: [prof],
      ledger: emptyLedger(),
      limits: { ...defaults, repeat: 1 },
      now: Date.parse('2026-12-01T22:00:00.000Z'),
    });
    await assert.rejects(
      () =>
        runNightPlan(plan, {
          outDir: root,
          executeStage: async () => {
            throw Error('must not run');
          },
        }),
      /approved/i,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('F-036-T06: runner calls consumer unload before stage 1, passes cold-start allowance, chains by exit+report, unloads between stages, enforces end-time guard, never touches ledger', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-run-'));
  try {
    const p1 = makePack('pack-a', ['a1', 'a2']);
    const p2 = makePack('pack-b', ['b1', 'b2']);
    const p3 = makePack('pack-c', ['c1', 'c2']);
    const llm = makeProfile('gemma-12b', 'gemma4:12b', 'http://127.0.0.1:11434', 'neutral', 'ollama');
    const img = makeProfile('qwen-image', 'qwen-image:int8', 'http://127.0.0.1:8188', 'comfyui-unloaded-after-batch');
    const ledgerPath = join(root, 'ledger.json');
    const initialLedgerBytes = JSON.stringify(emptyLedger(), null, 2) + '\n';
    writeFileSync(ledgerPath, initialLedgerBytes);

    const plan = buildNightPlan({
      packs: [p1, p2, p3],
      profiles: [llm, img],
      ledger: emptyLedger(),
      limits: { ...defaults, repeat: 1 },
      priorities: {
        schemaVersion: 1,
        pairs: [
          { pack: 'pack-a', profile: 'gemma-12b' },
          { pack: 'pack-b', profile: 'qwen-image' },
          { pack: 'pack-c', profile: 'gemma-12b' },
        ],
      },
      window: '01:00-02:00',
      now: Date.parse('2026-12-01T22:00:00.000Z'),
      unloadGapMinutes: 2,
      defaultCaseMs: 5 * 60000,
      defaultLoadMs: 0,
      defaultColdStartMs: 0,
      coldStartAllowanceMs: 30000,
      judgeColdStartAllowanceMs: 10000,
    });
    // Trim to the 3 priority stages for clean deterministic assertions
    plan.stages = plan.stages.slice(0, 3);
    plan.approved = true;

    const events: string[] = [];
    const receivedAllowances: Array<{ id: string; firstCaseBudgetMs: number; judgeColdStartAllowanceMs: number }> = [];
    let currentClock = Date.parse(plan.window.start);

    const adapter: NightRuntimeAdapter = {
      async checkReady(stage) {
        events.push(`ready:${stage.runtime}:${stage.id}`);
        return { ok: true };
      },
      async unload(stage) {
        events.push(`unload:${stage.runtime}:${stage.id}`);
        return { ok: true };
      },
    };

    const runRecord = await runNightPlan(plan, {
      outDir: join(root, 'out'),
      clock: () => currentClock,
      consumerUnload: async () => {
        events.push('consumer-unload');
      },
      runtime: adapter,
      executeStage: async (ctx): Promise<NightStageExecutionResult> => {
        events.push(`run:${ctx.stage.id}`);
        receivedAllowances.push({
          id: ctx.stage.id,
          firstCaseBudgetMs: ctx.firstCaseBudgetMs,
          judgeColdStartAllowanceMs: ctx.judgeColdStartAllowanceMs,
        });
        const pack = ctx.stage.pack === 'pack-a' ? p1 : ctx.stage.pack === 'pack-b' ? p2 : p3;
        const prof = ctx.stage.profile === 'gemma-12b' ? llm : img;
        // Stage 1 takes 25m, stage 2 takes 30m -> by stage 3 clock is 01:55, stage 3 needs 10m -> exceeds 02:00 -> guard skip!
        const elapsed = ctx.stage.pack === 'pack-a' ? 25 * 60000 : 30 * 60000;
        currentClock += elapsed;
        writeFileSync(ctx.reportPath, JSON.stringify(makeStageReport(pack, prof, 24000), null, 2) + '\n');
        return { exitCode: 0 };
      },
    });

    assert.equal(runRecord.consumerUnloaded, true);
    assert.equal(events[0], 'consumer-unload');
    assert.deepEqual(events, [
      'consumer-unload',
      'ready:ollama:pack-a__gemma-12b',
      'run:pack-a__gemma-12b',
      'unload:ollama:pack-a__gemma-12b',
      'ready:comfyui:pack-b__qwen-image',
      'run:pack-b__qwen-image',
      'unload:comfyui:pack-b__qwen-image',
    ]);
    assert.equal(receivedAllowances[0]!.firstCaseBudgetMs, defaults.caseMs + 30000);
    assert.equal(receivedAllowances[0]!.judgeColdStartAllowanceMs, 10000);
    assert.equal(runRecord.stages[0]!.status, 'passed');
    assert.equal(runRecord.stages[1]!.status, 'passed');
    assert.equal(runRecord.stages[2]!.status, 'skipped');
    assert.match(runRecord.stages[2]!.reason ?? '', /end-time guard/i);
    assert.ok(existsSync(runRecord.stages[0]!.reportPath!));
    assert.ok(existsSync(runRecord.stages[1]!.reportPath!));
    assert.equal(readFileSync(ledgerPath, 'utf8'), initialLedgerBytes);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('F-036-T06: failed runtime start check skips stage with named reason; failed stage unloads and stops cleanly', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-fail-'));
  try {
    const p1 = makePack('img-pack', ['i1']);
    const p2 = makePack('coding-pack', ['c1']);
    const p3 = makePack('after-pack', ['a1']);
    const img = makeProfile('qwen-image', 'qwen-image:int8', 'http://127.0.0.1:8188', 'comfyui-unloaded-after-batch');
    const llm = makeProfile('gemma-12b', 'gemma4:12b', 'http://127.0.0.1:11434', 'neutral', 'ollama');

    const plan = buildNightPlan({
      packs: [p1, p2, p3],
      profiles: [img, llm],
      ledger: emptyLedger(),
      limits: { ...defaults, repeat: 1 },
      priorities: {
        schemaVersion: 1,
        pairs: [
          { pack: 'img-pack', profile: 'qwen-image' },
          { pack: 'coding-pack', profile: 'gemma-12b' },
          { pack: 'after-pack', profile: 'gemma-12b' },
        ],
      },
      now: Date.parse('2026-12-01T22:00:00.000Z'),
    });
    plan.stages = plan.stages.slice(0, 3);
    plan.approved = true;

    const unloaded: string[] = [];
    const clock = Date.parse(plan.window.start);
    const runRecord = await runNightPlan(plan, {
      outDir: join(root, 'out'),
      clock: () => clock,
      runtime: {
        async checkReady(stage: NightStage) {
          if (stage.runtime === 'comfyui')
            return { ok: false, reason: 'ComfyUI /system_stats refused (venv missing torch)' };
          return { ok: true };
        },
        async unload(stage: NightStage) {
          unloaded.push(stage.id);
          return { ok: true };
        },
      },
      executeStage: async () => ({ exitCode: 1, error: 'Model runner crashed' }),
    });

    assert.equal(runRecord.stages[0]!.status, 'skipped');
    assert.match(runRecord.stages[0]!.reason ?? '', /venv missing torch/i);
    assert.equal(runRecord.stages[1]!.status, 'failed');
    assert.deepEqual(unloaded, ['coding-pack__gemma-12b']);
    assert.equal(runRecord.stages[2]!.status, 'skipped');
    assert.match(runRecord.stages[2]!.reason ?? '', /coding-pack__gemma-12b/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('F-036-T06: default runtime adapter checks ComfyUI /system_stats and Ollama /api/tags and sends correct unload requests', async () => {
  const calls: Array<{ url: string; method: string; body: string | null }> = [];
  const fakeFetch = (async (url: unknown, init?: RequestInit) => {
    calls.push({
      url: String(url),
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? init.body : null,
    });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;

  const adapter = createDefaultRuntimeAdapter({ fetch: fakeFetch });
  const ollamaStage = {
    id: 'a__gemma',
    pack: 'a',
    packPath: null,
    profile: 'gemma',
    profilePath: null,
    runtime: 'ollama' as const,
    model: 'gemma4:12b',
    endpoint: 'http://127.0.0.1:11434',
    dependsOn: [],
    reason: 'pending',
    pendingCases: ['c1'],
    estimatedMinutes: 5,
    estimate: {
      basis: 'default' as const,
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
    plannedEnd: '2026-12-02T01:05:00.000Z',
  };
  const comfyStage = { ...ollamaStage, id: 'b__img', runtime: 'comfyui' as const, endpoint: 'http://127.0.0.1:8188' };

  assert.equal((await adapter.checkReady(ollamaStage)).ok, true);
  assert.equal((await adapter.unload(ollamaStage)).ok, true);
  assert.equal((await adapter.checkReady(comfyStage)).ok, true);
  assert.equal((await adapter.unload(comfyStage)).ok, true);

  assert.equal(calls[0]!.url, 'http://127.0.0.1:11434/api/tags');
  assert.equal(calls[1]!.url, 'http://127.0.0.1:11434/api/generate');
  assert.deepEqual(JSON.parse(calls[1]!.body!), { model: 'gemma4:12b', keep_alive: 0 });
  assert.equal(calls[2]!.url, 'http://127.0.0.1:8188/system_stats');
  assert.equal(calls[3]!.url, 'http://127.0.0.1:8188/free');
  assert.deepEqual(JSON.parse(calls[3]!.body!), { unload_models: true, free_memory: true });
});

test('F-036-T07: morning summary reports passed/failed/skipped stages, exact gauntlet ledger commands, and feeds duration history', () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-sum-'));
  try {
    const p1 = makePack('italian-quality-v1', ['it1', 'it2']);
    const p2 = makePack('coding-v1', ['c1']);
    const prof = makeProfile('gemma-12b', 'gemma4:12b', 'http://127.0.0.1:11434', 'neutral', 'ollama');
    const r1Path = join(root, 'italian.report.json');
    const r2Path = join(root, 'coding.report.json');
    writeFileSync(r1Path, JSON.stringify(makeStageReport(p1, prof, 20000, true), null, 2));
    writeFileSync(r2Path, JSON.stringify(makeStageReport(p2, prof, 15000, false), null, 2));

    const summary = summarizeNightRun(
      {
        schemaVersion: 1,
        planId: 'night-2026-12-02',
        started: '2026-12-02T01:00:00.000Z',
        finished: '2026-12-02T01:25:00.000Z',
        window: { spec: '01:00-07:00', start: '2026-12-02T01:00:00.000Z', end: '2026-12-02T07:00:00.000Z' },
        consumerUnloaded: true,
        ledgerUntouched: true,
        stages: [
          {
            id: 'italian-quality-v1__gemma-12b',
            pack: 'italian-quality-v1',
            packPath: 'examples/italian-quality-v1.json',
            profile: 'gemma-12b',
            runtime: 'ollama',
            status: 'passed',
            estimatedMinutes: 10,
            actualMinutes: 8.5,
            started: '2026-12-02T01:00:00.000Z',
            finished: '2026-12-02T01:08:30.000Z',
            reportPath: r1Path,
            exitCode: 0,
            unloaded: true,
            reason: null,
          },
          {
            id: 'coding-v1__gemma-12b',
            pack: 'coding-v1',
            packPath: 'examples/coding-v1.json',
            profile: 'gemma-12b',
            runtime: 'ollama',
            status: 'failed',
            estimatedMinutes: 5,
            actualMinutes: 6,
            started: '2026-12-02T01:10:30.000Z',
            finished: '2026-12-02T01:16:30.000Z',
            reportPath: r2Path,
            exitCode: 1,
            unloaded: true,
            reason: 'Case failed',
          },
          {
            id: 'extra-v1__gemma-12b',
            pack: 'extra-v1',
            packPath: 'examples/extra-v1.json',
            profile: 'gemma-12b',
            runtime: 'ollama',
            status: 'skipped',
            estimatedMinutes: 12,
            actualMinutes: 0,
            started: null,
            finished: null,
            reportPath: null,
            exitCode: null,
            unloaded: false,
            reason: 'Stopped after failed stage coding-v1__gemma-12b',
          },
        ],
      },
      { ledgerPath: 'ledger.json' },
    );

    assert.equal(summary.counts.passed, 1);
    assert.equal(summary.counts.failed, 1);
    assert.equal(summary.counts.skipped, 1);
    assert.equal(summary.ledgerCommands.length, 2);
    assert.match(
      summary.ledgerCommands[0]!,
      /gauntlet ledger --ledger=ledger\.json --report=.*italian\.report\.json --pack=examples\/italian-quality-v1\.json/,
    );
    assert.equal(summary.reports.length, 2);

    // Actual reports feed back into F-036-T02 duration history!
    const history = estimateDurationHistory(summary.reports);
    const nextEst = estimateStageDuration({
      pack: p1,
      profile: prof,
      limits: { ...defaults, repeat: 1 },
      history,
      modelDigest: 'a'.repeat(64),
    });
    assert.equal(nextEst.basis, 'measured');

    const text = formatNightSummary(summary);
    assert.match(text, /italian-quality-v1__gemma-12b/);
    assert.match(text, /Stopped after failed stage/);
    assert.match(text, /gauntlet ledger/);
    // F-083: the morning summary names why each failed case failed.
    assert.match(text, /Failed cases:\n {2}- coding-v1 c1: mismatch/);
    assert.doesNotMatch(text, /italian-quality-v1 it1/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

const threeStages = (root: string) => {
  const packs = ['pack-a', 'pack-b', 'pack-c'].map((id) => makePack(id, ['one', 'two', 'three']));
  const profile = makeProfile('gemma-12b', 'gemma4:12b', 'http://127.0.0.1:11434', 'neutral', 'ollama');
  const plan = buildNightPlan({
    packs,
    profiles: [profile],
    ledger: emptyLedger(),
    limits: { ...defaults, repeat: 1 },
    priorities: { schemaVersion: 1, packs: packs.map((p) => p.id) },
    now: Date.parse('2026-12-01T22:00:00.000Z'),
  });
  plan.approved = true;
  const night = (executeStage: (stage: NightStage, reportPath: string) => NightStageExecutionResult) =>
    runNightPlan(plan, {
      outDir: join(root, 'out'),
      clock: () => Date.parse(plan.window.start),
      runtime: { checkReady: async () => ({ ok: true }), unload: async () => ({ ok: true }) },
      executeStage: async (ctx) => executeStage(ctx.stage, ctx.reportPath),
    });
  const report = (stage: NightStage, passed = true) =>
    makeStageReport(
      packs.find((p) => p.id === stage.pack)!,
      profile,
      1000,
      passed,
    );
  return { plan, night, report };
};
// The first case timed out, so its tokens are unknown and the run asked the model nothing more.
const cutShort = (report: Report, graded: number): Report => ({
  ...report,
  results: report.results.map((r, i) =>
    i < graded
      ? r
      : {
          ...r,
          status: i === graded ? 'error' : 'not-run',
          tokens: null,
          performance: undefined,
          reason: i === graded ? 'Adapter failed' : 'Prior model execution has unverified consumption',
        },
  ),
  passed: false,
  complete: false,
  usage: { outputTokens: null },
});

test('B-019: wrong answers or a timed-out case do not stop the night, and the summary counts the cases', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-wrong-'));
  try {
    const { night, report } = threeStages(root);
    const record = await night((stage, path) => {
      const result =
        stage.pack === 'pack-a'
          ? report(stage, false)
          : stage.pack === 'pack-b'
            ? cutShort(report(stage), 1)
            : report(stage);
      writeFileSync(path, JSON.stringify(result));
      return { exitCode: result.passed ? 0 : 1 };
    });
    assert.deepEqual(
      record.stages.map((s) => [s.pack, s.status, s.reason]),
      [
        ['pack-a', 'measured', null],
        ['pack-b', 'measured', 'Incomplete: some cases were not graded'],
        ['pack-c', 'passed', null],
      ],
    );
    const summary = summarizeNightRun(record);
    assert.deepEqual(summary.counts, { passed: 1, measured: 2, failed: 0, skipped: 0 });
    const text = formatNightSummary(summary);
    assert.match(text, /1 passed, 0 failed, 0 skipped, 2 measured \(some answers wrong or missing\)/);
    assert.match(text, /\[measured\] pack-a__gemma-12b: .*\(cases: 3 failed\)/);
    assert.match(text, /\[measured\] pack-b__gemma-12b: .*\(cases: 1 passed, 1 error, 1 not run\)/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('B-019: a stage that graded no case is failed, but the next stage still starts', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-none-'));
  try {
    const { night, report } = threeStages(root);
    const record = await night((stage, path) => {
      const result = stage.pack === 'pack-a' ? cutShort(report(stage), 0) : report(stage);
      writeFileSync(path, JSON.stringify(result));
      return { exitCode: result.passed ? 0 : 1 };
    });
    assert.deepEqual(
      record.stages.map((s) => s.status),
      ['failed', 'passed', 'passed'],
    );
    assert.match(record.stages[0]!.reason ?? '', /no case was graded/i);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('B-019: a crash, a missing or unusable report still stops the night', async () => {
  const cases: Array<[string, (report: Report) => { write: unknown; result: NightStageExecutionResult }]> = [
    ['crash after a partial report', (r) => ({ write: cutShort(r, 1), result: { exitCode: 1, error: 'crashed' } })],
    ['no report', () => ({ write: undefined, result: { exitCode: 1 } })],
    ['invalid report', () => ({ write: { pack: 'x' }, result: { exitCode: 0 } })],
    ['nonzero exit beside a passing report', (r) => ({ write: r, result: { exitCode: 1 } })],
    ['source changed', (r) => ({ write: { ...r, sourceStable: false, passed: false }, result: { exitCode: 1 } })],
  ];
  for (const [name, make] of cases) {
    const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-stop-'));
    try {
      const { night, report } = threeStages(root);
      const record = await night((stage, path) => {
        const { write, result } = make(report(stage));
        if (write !== undefined) writeFileSync(path, JSON.stringify(write));
        return result;
      });
      assert.deepEqual(
        record.stages.map((s) => s.status),
        ['failed', 'skipped', 'skipped'],
        name,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
});

test('B-019: a stage that depends on an incomplete one is skipped; the others run', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-dep-'));
  try {
    const { plan, night, report } = threeStages(root);
    plan.stages[1]!.dependsOn = [plan.stages[0]!.id];
    const record = await night((stage, path) => {
      const result = stage.pack === 'pack-a' ? cutShort(report(stage), 1) : report(stage);
      writeFileSync(path, JSON.stringify(result));
      return { exitCode: result.passed ? 0 : 1 };
    });
    assert.deepEqual(
      record.stages.map((s) => s.status),
      ['measured', 'skipped', 'passed'],
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('B-020: a stage whose pack changed since the plan is skipped, not half run', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-changed-'));
  try {
    const { plan, night, report } = threeStages(root);
    const path = join(root, 'pack-a.json');
    plan.stages[0]!.packPath = path;
    writeFileSync(path, JSON.stringify(makePack('pack-a', ['one', 'two', 'three', 'four'])));
    const record = await night((stage, reportPath) => {
      writeFileSync(reportPath, JSON.stringify(report(stage)));
      return { exitCode: 0 };
    });
    assert.deepEqual(
      record.stages.map((s) => s.status),
      ['skipped', 'passed', 'passed'],
    );
    assert.match(record.stages[0]!.reason ?? '', /changed since the plan/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('B-020: a stage names at most maxCases cases, and a plan that names more, or none, is refused', () => {
  const pack = makePack('pack-a', ['one', 'two', 'three']);
  const plan = buildNightPlan({
    packs: [pack],
    profiles: [makeProfile('gemma-12b', 'gemma4:12b')],
    ledger: emptyLedger(),
    limits: { ...defaults, maxCases: 2 },
    now: Date.parse('2026-12-01T22:00:00.000Z'),
  });
  assert.deepEqual(plan.stages[0]!.pendingCases, ['one', 'two']);
  assert.match(plan.stages[0]!.reason, /^2 of 3 pending case\(s\)/);
  assert.doesNotThrow(() => validateNightPlan(plan));
  for (const pendingCases of [['one', 'two', 'three'], [], undefined])
    assert.throws(
      () => validateNightPlan({ ...plan, stages: [{ ...plan.stages[0]!, pendingCases }] }),
      /Invalid night stage cases/,
    );
});

// F-093: a stage whose last question timed out may leave a hung server behind.
for (const answers of [false, true])
  test(`F-093: after a stage that ended on a timeout, a server that ${answers ? 'answers a short call gets the next stage' : 'does not answer a short call gets no further stage'}`, async () => {
    const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-hung-'));
    try {
      const { plan, report } = threeStages(root);
      plan.coldStartAllowanceMs = 240000;
      const asked: string[] = [],
        ran: string[] = [];
      const record = await runNightPlan(plan, {
        outDir: join(root, 'out'),
        clock: () => Date.parse(plan.window.start),
        runtime: {
          checkReady: async () => ({ ok: true }),
          checkAnswers: async (stage, coldStartMs) => {
            assert.equal(coldStartMs, 240000);
            asked.push(stage.pack);
            return answers ? { ok: true } : { ok: false, reason: 'no answer to a short call' };
          },
          unload: async () => ({ ok: true }),
        },
        executeStage: async ({ stage, reportPath }) => {
          ran.push(stage.pack);
          const whole = report(stage);
          const result = stage.pack === 'pack-a' ? cutShort(whole, 1) : whole;
          if (stage.pack === 'pack-a') result.results[1]!.reason = 'Timed out; counted at its full reserved reply';
          writeFileSync(reportPath, JSON.stringify(result));
          return { exitCode: result.passed ? 0 : 1 };
        },
      });
      assert.deepEqual(asked, answers ? ['pack-b'] : ['pack-b', 'pack-c']);
      assert.deepEqual(ran, answers ? ['pack-a', 'pack-b', 'pack-c'] : ['pack-a']);
      if (!answers)
        for (const s of record.stages.slice(1)) {
          assert.equal(s.status, 'skipped');
          assert.match(s.reason!, /no answer to a short call/);
        }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

test('F-093: a stage is given the time left in the window', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-window-'));
  try {
    const { plan, report } = threeStages(root);
    const left: number[] = [];
    let now = Date.parse(plan.window.end) - 3600000;
    await runNightPlan(plan, {
      outDir: join(root, 'out'),
      clock: () => now,
      runtime: { checkReady: async () => ({ ok: true }), unload: async () => ({ ok: true }) },
      executeStage: async ({ stage, reportPath, windowLeftMs }) => {
        left.push(windowLeftMs);
        now += 600000;
        writeFileSync(reportPath, JSON.stringify(report(stage)));
        return { exitCode: 0 };
      },
    });
    assert.deepEqual(left, [3600000, 3000000, 2400000]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("F-093: the short call asks the stage's own model for one token, and a hung server ends every check", async () => {
  const { plan } = threeStages('unused');
  const stage = plan.stages[0]!;
  const bodies: Array<[string, Record<string, unknown>]> = [];
  const answering = createDefaultRuntimeAdapter({
    fetch: (async (url: unknown, init?: RequestInit) => {
      bodies.push([new URL(String(url)).pathname, JSON.parse(String(init!.body))]);
      return new Response('{}');
    }) as typeof fetch,
  });
  assert.equal((await answering.checkAnswers!(stage, 0, 60000)).ok, true);
  assert.equal((await answering.checkAnswers!({ ...stage, runtime: 'llama.cpp' }, 0, 60000)).ok, true);
  assert.deepEqual(
    bodies.map(([path, body]) => [path, body.model]),
    [
      ['/api/generate', stage.model],
      ['/v1/chat/completions', stage.model],
    ],
  );
  assert.deepEqual(bodies[0]![1].options, { num_predict: 1 });
  assert.equal(bodies[1]![1].max_tokens, 1);

  const hung = createDefaultRuntimeAdapter({
    checkMs: 30,
    answerMs: 30,
    fetch: ((_url: unknown, init?: RequestInit) =>
      new Promise((_, reject) => {
        const wait = setTimeout(() => reject(Error('the check has no time limit')), 2000);
        init?.signal?.addEventListener('abort', () => {
          clearTimeout(wait);
          reject(init.signal!.reason);
        });
      })) as typeof fetch,
  });
  for (const check of ['checkReady', 'checkAnswers', 'unload'] as const) {
    const { ok, reason } = await hung[check]!(stage, 0, 60000);
    assert.equal(ok, false, check);
    assert.match(reason!, /timeout|timed out/i, check);
  }
});

test('F-093: a stage with an unusable endpoint is skipped with its reason, and the night goes on', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-endpoint-'));
  try {
    const { plan, night, report } = threeStages(root);
    plan.stages[0]!.endpoint = '';
    const record = await night((stage, path) => {
      writeFileSync(path, JSON.stringify(report(stage)));
      return { exitCode: 0 };
    });
    assert.deepEqual(
      record.stages.map((s) => s.status),
      ['skipped', 'passed', 'passed'],
    );
    assert.match(record.stages[0]!.reason!, /endpoint/i);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('F-093: the short call waits as long as a cold start may take', async () => {
  const { plan } = threeStages('unused');
  const late = createDefaultRuntimeAdapter({
    answerMs: 20,
    fetch: ((_url: unknown, init?: RequestInit) =>
      new Promise((resolve, reject) => {
        const wait = setTimeout(() => resolve(new Response('{}')), 300);
        init?.signal?.addEventListener('abort', () => {
          clearTimeout(wait);
          reject(init.signal!.reason);
        });
      })) as typeof fetch,
  });
  assert.equal((await late.checkAnswers!(plan.stages[0]!, 0, 60000)).ok, false);
  assert.equal((await late.checkAnswers!(plan.stages[0]!, 5000, 60000)).ok, true);
  assert.equal((await late.checkAnswers!(plan.stages[0]!, 5000, 20)).ok, false, 'never longer than the window');
});

for (const ok of [true, false])
  test(`F-093: a short call that ${ok ? 'answers' : 'gives up'} when the window is over skips the stage, with the window as the reason`, async () => {
    const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-late-'));
    try {
      const { plan, report } = threeStages(root);
      const end = Date.parse(plan.window.end);
      let now = end - 3600000;
      const ran: string[] = [],
        left: number[] = [];
      const record = await runNightPlan(plan, {
        outDir: join(root, 'out'),
        clock: () => now,
        runtime: {
          checkReady: async () => ({ ok: true }),
          checkAnswers: async (_stage, _coldStartMs, windowLeftMs) => {
            left.push(windowLeftMs);
            now = end + 60000;
            return ok ? { ok } : { ok, reason: 'no answer to a short call' };
          },
          unload: async () => ({ ok: true }),
        },
        executeStage: async ({ stage, reportPath }) => {
          ran.push(stage.pack);
          const result = cutShort(report(stage), 1);
          result.results[1]!.reason = 'Timed out; counted at its full reserved reply';
          writeFileSync(reportPath, JSON.stringify(result));
          return { exitCode: 1 };
        },
      });
      assert.deepEqual(ran, ['pack-a']);
      assert.deepEqual(left, [3600000]);
      assert.equal(record.stages[1]!.status, 'skipped');
      assert.match(record.stages[1]!.reason!, /exceeds window end/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

test('B-022: a stage whose server was not known says so in the night record and the summary', async () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-night-unread-'));
  try {
    const { night, report } = threeStages(root);
    const record = await night((stage, path) => {
      const result =
        stage.pack === 'pack-a'
          ? { ...report(stage), serverUnread: 'before' }
          : stage.pack === 'pack-b'
            ? { ...cutShort(report(stage), 1), serverUnread: 'after' }
            : report(stage);
      writeFileSync(path, JSON.stringify(result));
      return { exitCode: result.passed ? 0 : 1 };
    });
    assert.deepEqual(
      record.stages.map((s) => s.status),
      ['passed', 'measured', 'passed'],
    );
    assert.match(record.stages[0]!.reason!, /could not be read before the run/);
    assert.match(record.stages[1]!.reason!, /not graded; .*could not be read after the run/);
    assert.equal(record.stages[2]!.reason, null);
    assert.match(formatNightSummary(summarizeNightRun(record)), /\[passed\] pack-a.*could not be read before the run/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
