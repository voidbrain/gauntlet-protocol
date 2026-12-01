import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaults,
  emptyLedger,
  caseHash,
  hash,
  evidenceProfile,
  estimateDurationHistory,
  estimateStageDuration,
  selectNightCandidates,
  buildNightPlan,
  validateNightPriorities,
  validateNightPlan,
  type Pack,
  type Profile,
  type Report,
  type Limits,
  type Ledger,
  type NightPriorities,
} from '../src/index.ts';

const makeProfile = (id: string, model: string, endpoint = 'http://127.0.0.1:11434'): Profile => ({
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
  cache: 'neutral',
  backend: 'ollama',
  residency: 'suite',
});

const modelCase = (id: string, area?: Pack['cases'][number]['area']): Pack['cases'][number] => ({
  id,
  layer: 'model',
  split: 'regression',
  capabilities: ['structured-output'],
  critical: false,
  expensive: false,
  ...(area ? { area } : {}),
  messages: [{ role: 'user', content: `Case ${id}` }],
  expected: { kind: 'json', value: { ok: true } },
});

const makePack = (id: string, caseIds: string[], area?: Pack['cases'][number]['area']): Pack => ({
  schemaVersion: 1,
  id,
  version: '1.0.0',
  cases: caseIds.map((c) => modelCase(c, area)),
});

const nightLimits: Limits = {
  caseMs: 120000,
  suiteMs: 1800000,
  maxCases: 10,
  repeat: 3,
  outputTokens: 61440,
  maxBytes: 1048576,
};

const makeReport = (
  pack: Pack,
  profile: Profile,
  durations: Array<{ id: string; durationMs: number; loadMs?: number | null; phase?: 'cold-model' | 'warm-model' }>,
  modelDigest = 'a'.repeat(64),
): Report => ({
  schemaVersion: 1,
  id: `rep-${pack.id}-${profile.id}`,
  pack: pack.id,
  packVersion: pack.version,
  caseCount: pack.cases.length,
  packHash: hash(pack),
  registryHash: null,
  profile,
  profileHash: hash(evidenceProfile(profile)),
  modelDigest,
  started: '2026-11-29T01:00:00.000Z',
  finished: '2026-11-29T01:10:00.000Z',
  sourceStable: true,
  limits: nightLimits,
  results: durations.map((d, idx) => ({
    id: d.id,
    iteration: idx + 1,
    layer: 'model',
    split: 'regression',
    capabilities: ['structured-output'],
    critical: false,
    status: 'passed',
    durationMs: d.durationMs,
    ...(d.loadMs !== undefined || d.phase !== undefined
      ? {
          performance: {
            phase: d.phase ?? (idx === 0 ? 'cold-model' : 'warm-model'),
            loadMs: d.loadMs ?? null,
            promptMs: null,
            generationMs: null,
            providerTotalMs: null,
            inputTokens: null,
            outputTokens: null,
            tokensPerSecond: null,
            timeToFirstTokenMs: null,
          },
        }
      : {}),
    tokens: 50,
    reason: null,
  })),
  passed: true,
  complete: true,
  promotion: false,
  usage: { outputTokens: 50 * durations.length },
  runtime: { provider: 'ollama', node: 'v24.0.0', platform: 'darwin', arch: 'arm64' },
});

// --- F-036-T02: Duration history ---

test('F-036-T02: duration history uses median per case x cases x repeats + load + cold start when full history exists', () => {
  const p = makePack('coding-v1', ['c1', 'c2', 'c3']);
  const prof = makeProfile('gemma-12b', 'gemma4:12b');
  const digest = 'a'.repeat(64);
  const report = makeReport(
    p,
    prof,
    [
      { id: 'c1', durationMs: 30000, loadMs: 8000, phase: 'cold-model' },
      { id: 'c2', durationMs: 20000, loadMs: 0, phase: 'warm-model' },
      { id: 'c3', durationMs: 25000, loadMs: 0, phase: 'warm-model' },
    ],
    digest,
  );
  const history = estimateDurationHistory([report]);
  const est = estimateStageDuration({
    pack: p,
    profile: prof,
    limits: nightLimits,
    history,
    modelDigest: digest,
  });
  assert.equal(est.basis, 'measured');
  assert.equal(est.measured, true);
  assert.equal(est.medianCaseMs, 25000);
  assert.equal(est.cases, 3);
  assert.equal(est.repeats, 3);
  assert.equal(est.loadMs, 8000);
  assert.equal(est.observedCases, 3);
  assert.equal(est.totalCases, 3);
  assert.equal(est.discountedReports, 0);
  assert.equal(est.totalMs, 25000 * 3 * 3 + 8000 + est.coldStartMs);
  assert.ok(est.estimatedMinutes > 0);
});

test('F-036-T02: partial history is clearly marked partial-history with observed vs total case counts', () => {
  const p = makePack('coding-v1', ['c1', 'c2', 'c3', 'c4']);
  const prof = makeProfile('gemma-12b', 'gemma4:12b');
  const digest = 'a'.repeat(64);
  const report = makeReport(
    p,
    prof,
    [
      { id: 'c1', durationMs: 40000, loadMs: 6000, phase: 'cold-model' },
      { id: 'c2', durationMs: 20000, loadMs: 0, phase: 'warm-model' },
    ],
    digest,
  );
  const history = estimateDurationHistory([report]);
  const est = estimateStageDuration({
    pack: p,
    profile: prof,
    limits: { ...nightLimits, repeat: 2 },
    history,
    modelDigest: digest,
  });
  assert.equal(est.basis, 'partial-history');
  assert.equal(est.measured, true);
  assert.equal(est.observedCases, 2);
  assert.equal(est.totalCases, 4);
  assert.equal(est.medianCaseMs, 30000);
});

test('F-036-T02: missing history returns a stated default, never a measurement', () => {
  const p = makePack('new-pack', ['c1', 'c2']);
  const prof = makeProfile('gemma-12b', 'gemma4:12b');
  const history = estimateDurationHistory([]);
  const est = estimateStageDuration({
    pack: p,
    profile: prof,
    limits: nightLimits,
    history,
    defaultCaseMs: 45000,
    defaultLoadMs: 12000,
    defaultColdStartMs: 15000,
  });
  assert.equal(est.basis, 'default');
  assert.equal(est.measured, false);
  assert.equal(est.medianCaseMs, 45000);
  assert.equal(est.loadMs, 12000);
  assert.equal(est.coldStartMs, 15000);
  assert.equal(est.totalMs, 45000 * 2 * 3 + 12000 + 15000);
});

test('F-036-T02: changed model digest discounts old timing and marks estimate as not measured for new digest', () => {
  const p = makePack('coding-v1', ['c1', 'c2']);
  const prof = makeProfile('gemma-12b', 'gemma4:12b');
  const oldReport = makeReport(
    p,
    prof,
    [
      { id: 'c1', durationMs: 10000, loadMs: 5000 },
      { id: 'c2', durationMs: 10000, loadMs: 0 },
    ],
    '1'.repeat(64),
  );
  const history = estimateDurationHistory([oldReport]);
  const est = estimateStageDuration({
    pack: p,
    profile: prof,
    limits: nightLimits,
    history,
    modelDigest: '2'.repeat(64),
    defaultCaseMs: 60000,
  });
  assert.equal(est.basis, 'digest-changed-default');
  assert.equal(est.measured, false);
  assert.equal(est.discountedReports, 1);
  assert.equal(est.medianCaseMs, 60000);
});

// --- F-036-T03: Candidates & owner priorities ---

test('F-036-T03: nothing pending yields zero candidates', () => {
  const p = makePack('coding-v1', ['c1']);
  const prof = makeProfile('gemma-12b', 'gemma4:12b');
  const now = Date.parse('2026-12-01T20:00:00.000Z');
  const ledger: Ledger = {
    schemaVersion: 2,
    entries: [
      {
        pack: p.id,
        packVersion: p.version,
        case: 'c1',
        caseHash: caseHash(p.cases[0]!),
        profileHash: hash(evidenceProfile(prof)),
        status: 'passed',
        reportHash: 'b'.repeat(64),
        finished: '2026-12-01T10:00:00.000Z',
        modelDigest: 'a'.repeat(64),
        runtimeHash: 'c'.repeat(64),
        scenarioHash: null,
        sourceKey: null,
      },
    ],
  };
  const result = selectNightCandidates([p], [prof], ledger, { maxAgeDays: 7, now });
  assert.equal(result.candidates.length, 0);
  assert.equal(result.unknownPacks.length, 0);
});

test('F-036-T03: all pending yields all pack x profile candidates and stale beyond maxAgeDays', () => {
  const p1 = makePack('coding-v1', ['c1', 'c2']);
  const p2 = makePack('italian-quality-v1', ['it1'], 'language-translation');
  const prof1 = makeProfile('gemma-12b', 'gemma4:12b');
  const prof2 = makeProfile('qwen-30b', 'qwen3-coder:30b');
  const res = selectNightCandidates([p1, p2], [prof1, prof2], emptyLedger());
  assert.equal(res.candidates.length, 4);
  assert.ok(res.candidates.every((c) => c.pendingCases.length > 0));
});

test('F-036-T03: owner priority file overrides order (Italian coverage first) and reports unknown packs', () => {
  const p1 = makePack('coding-v1', ['c1']);
  const p2 = makePack('italian-quality-v1', ['it1'], 'language-translation');
  const p3 = makePack('bilingual-it-en-v1', ['bi1'], 'language-translation');
  const prof = makeProfile('gemma-12b', 'gemma4:12b');
  const priorities: NightPriorities = validateNightPriorities({
    schemaVersion: 1,
    packs: ['italian-quality-v1', 'bilingual-it-en-v1', 'nonexistent-pack-v1'],
  });
  const res = selectNightCandidates([p1, p2, p3], [prof], emptyLedger(), { priorities });
  assert.deepEqual(
    res.candidates.map((c) => c.pack.id),
    ['italian-quality-v1', 'bilingual-it-en-v1', 'coding-v1'],
  );
  assert.deepEqual(res.unknownPacks, ['nonexistent-pack-v1']);
  assert.ok(res.warnings.some((w) => w.includes('nonexistent-pack-v1')));
});

// --- F-036-T04: Sequential planner fitting time window ---

test('F-036-T04: everything fits sequentially with unload gaps and never overlaps', () => {
  const p1 = makePack('italian-quality-v1', ['it1', 'it2']);
  const p2 = makePack('coding-v1', ['c1', 'c2']);
  const prof = makeProfile('gemma-12b', 'gemma4:12b');
  const plan = buildNightPlan({
    packs: [p1, p2],
    profiles: [prof],
    ledger: emptyLedger(),
    limits: { ...defaults, repeat: 1 },
    window: '01:00-07:00',
    now: Date.parse('2026-12-01T22:00:00.000Z'),
    unloadGapMinutes: 2,
    defaultCaseMs: 60000,
    defaultLoadMs: 0,
    defaultColdStartMs: 0,
  });
  validateNightPlan(plan);
  assert.equal(plan.approved, false);
  assert.equal(plan.ledgerUntouched, true);
  assert.equal(plan.stages.length, 2);
  assert.equal(plan.skipped.length, 0);
  const s0End = Date.parse(plan.stages[0]!.plannedEnd);
  const s1Start = Date.parse(plan.stages[1]!.plannedStart);
  assert.equal(s1Start - s0End, 2 * 60000);
  assert.ok(Date.parse(plan.stages[1]!.plannedEnd) <= Date.parse(plan.window.end));
});

test('F-036-T04: oversized stage is dropped with reason while shorter later stage still fits', () => {
  const big = makePack('big-pack', ['b1', 'b2', 'b3', 'b4', 'b5', 'b6']);
  const medium = makePack('medium-pack', ['m1', 'm2']);
  const small = makePack('small-pack', ['s1']);
  const prof = makeProfile('gemma-12b', 'gemma4:12b');
  const priorities: NightPriorities = {
    schemaVersion: 1,
    packs: ['medium-pack', 'big-pack', 'small-pack'],
  };
  // Window is 40 minutes: medium = 20m, gap 2m, big = 60m (exceeds -> skip), small = 10m (fits 22m..32m!).
  const plan = buildNightPlan({
    packs: [big, medium, small],
    profiles: [prof],
    ledger: emptyLedger(),
    limits: { ...defaults, repeat: 1 },
    priorities,
    window: '01:00-01:40',
    now: Date.parse('2026-12-01T23:00:00.000Z'),
    unloadGapMinutes: 2,
    defaultCaseMs: 10 * 60000,
    defaultLoadMs: 0,
    defaultColdStartMs: 0,
  });
  assert.deepEqual(
    plan.stages.map((s) => s.pack),
    ['medium-pack', 'small-pack'],
  );
  assert.deepEqual(
    plan.skipped.map((s) => s.pack),
    ['big-pack'],
  );
  assert.match(plan.skipped[0]!.reason, /window/i);
});

test('F-036-T04: window already past skips every candidate with reason', () => {
  const p = makePack('coding-v1', ['c1']);
  const prof = makeProfile('gemma-12b', 'gemma4:12b');
  const plan = buildNightPlan({
    packs: [p],
    profiles: [prof],
    ledger: emptyLedger(),
    limits: { ...defaults, repeat: 1 },
    window: '01:00-07:00',
    windowDate: '2026-12-01',
    now: Date.parse('2026-12-01T08:00:00.000Z'),
  });
  assert.equal(plan.stages.length, 0);
  assert.equal(plan.skipped.length, 1);
  assert.match(plan.skipped[0]!.reason, /already ended|past/i);
});

test('F-036-T04: dependency chain (campaign -> planner -> image -> extra) orders stages and skips dependents when prerequisite is dropped', () => {
  const campaign = makePack('campaign-v1', ['c1']);
  const planner = makePack('planner-v1', ['p1']);
  const image = makePack('image-v1', ['i1', 'i2', 'i3', 'i4']);
  const extra = makePack('extra-v1', ['e1']);
  const llm = makeProfile('gemma-12b', 'gemma4:12b');
  const imgProf = makeProfile('qwen-image', 'qwen-image:int8', 'http://127.0.0.1:8188');
  const priorities: NightPriorities = {
    schemaVersion: 1,
    pairs: [
      { pack: 'campaign-v1', profile: 'gemma-12b' },
      { pack: 'planner-v1', profile: 'gemma-12b', dependsOn: ['campaign-v1__gemma-12b'] },
      { pack: 'image-v1', profile: 'qwen-image', dependsOn: ['planner-v1__gemma-12b'] },
      { pack: 'extra-v1', profile: 'gemma-12b', dependsOn: ['image-v1__qwen-image'] },
    ],
  };
  // 1) All fit in 01:00-07:00
  const allFit = buildNightPlan({
    packs: [extra, image, planner, campaign],
    profiles: [llm, imgProf],
    ledger: emptyLedger(),
    limits: { ...defaults, repeat: 1 },
    priorities,
    window: '01:00-07:00',
    now: Date.parse('2026-12-01T22:00:00.000Z'),
    defaultCaseMs: 10 * 60000,
    defaultLoadMs: 0,
    defaultColdStartMs: 0,
  });
  assert.deepEqual(
    allFit.stages.slice(0, 4).map((s) => s.id),
    [
      'campaign-v1__gemma-12b',
      'planner-v1__gemma-12b',
      'image-v1__qwen-image',
      'extra-v1__gemma-12b',
    ],
  );
  // 2) Tight window (30m): campaign (10m) + gap (2m) + planner (10m) fit; image (40m) skipped -> extra also skipped because it depends on image!
  const tight = buildNightPlan({
    packs: [extra, image, planner, campaign],
    profiles: [llm, imgProf],
    ledger: emptyLedger(),
    limits: { ...defaults, repeat: 1 },
    priorities,
    window: '01:00-01:30',
    now: Date.parse('2026-12-01T22:00:00.000Z'),
    unloadGapMinutes: 2,
    defaultCaseMs: 10 * 60000,
    defaultLoadMs: 0,
    defaultColdStartMs: 0,
  });
  assert.deepEqual(
    tight.stages.map((s) => s.id),
    ['campaign-v1__gemma-12b', 'planner-v1__gemma-12b'],
  );
  const skippedExtra = tight.skipped.find((s) => s.id === 'extra-v1__gemma-12b');
  assert.ok(skippedExtra);
  assert.match(skippedExtra.reason, /image-v1__qwen-image/);
});
