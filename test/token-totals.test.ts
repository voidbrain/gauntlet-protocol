import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaults,
  hash,
  run,
  validateReport,
  type Pack,
  type Profile,
  type Report,
  type Result,
} from '../src/index.ts';
import { emptyLedger, mergeRun } from '../src/ledger.ts';

const profile: Profile = {
  schemaVersion: 1,
  id: 'fixture-q4',
  model: 'fixture:1b',
  quantization: 'Q4_K_M',
  endpoint: 'http://127.0.0.1:11434',
  context: 8192,
  maxOutputTokens: 64,
  temperature: 0.2,
  topP: null,
  topK: null,
  seed: 42,
  think: null,
  parallel: 1,
  hardware: 'neutral-fixture',
  cache: 'runtime-default-unverified',
};

const twoCasePack: Pack = {
  schemaVersion: 1,
  id: 'token-totals-fixture',
  version: '1.0.0',
  cases: [
    {
      id: 'first-case',
      layer: 'model',
      split: 'regression',
      capabilities: ['structured-output'],
      critical: true,
      expensive: false,
      messages: [{ role: 'user', content: 'Return JSON {"step":1}' }],
      expected: { kind: 'json', value: { step: 1 } },
    },
    {
      id: 'second-case',
      layer: 'model',
      split: 'holdout',
      capabilities: ['structured-output'],
      critical: true,
      expensive: false,
      messages: [{ role: 'user', content: 'Return JSON {"step":2}' }],
      expected: { kind: 'json', value: { step: 2 } },
    },
  ],
};

function fakeProvider(
  replies: Array<{ content: string; tokens?: number; doneReason?: string }>,
): typeof fetch {
  let index = 0;
  return (async (input: unknown) => {
    const path = new URL(String(input)).pathname;
    let value: unknown;
    if (path === '/api/version') value = { version: 'fixture-runtime-1' };
    else if (path === '/api/show')
      value = {
        model_info: { 'general.file_type': 15 },
        details: { quantization_level: 'Q4_K_M' },
      };
    else if (path === '/api/tags')
      value = { models: [{ name: profile.model, size: 1024, digest: 'a'.repeat(64) }] };
    else {
      const next = replies[index++] ?? { content: '{}', tokens: 5, doneReason: 'stop' };
      value = {
        model: profile.model,
        message: { content: next.content },
        done: true,
        eval_count: next.tokens ?? 5,
        done_reason: next.doneReason ?? 'stop',
      };
    }
    return new Response(JSON.stringify(value));
  }) as typeof fetch;
}

test('B-007: mid-run checkpoint on a resumed run keeps usage.outputTokens consistent with results', async () => {
  const resumedSecond: Result = {
    id: 'second-case',
    iteration: 1,
    layer: 'model',
    split: 'holdout',
    capabilities: ['structured-output'],
    critical: true,
    status: 'passed',
    durationMs: 12,
    tokens: 25,
    reason: null,
    fixtureHash: hash(twoCasePack.cases[1].messages),
    responseHash: hash('{"step":2}'),
  };

  const checkpoints: Report[] = [];
  const finalReport = await run(twoCasePack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: fakeProvider([{ content: '{"step":1}', tokens: 10 }]),
    resumeResults: [resumedSecond],
    checkpoint: (snapshot) => checkpoints.push(structuredClone(snapshot)),
  });

  assert.equal(checkpoints.length, 1);
  // Every checkpoint written by run() must validate and be accepted by the ledger
  assert.doesNotThrow(() => validateReport(checkpoints[0]));
  assert.equal(checkpoints[0].usage.outputTokens, 10);
  const ledgerAfterCheckpoint = mergeRun(emptyLedger(), checkpoints[0], twoCasePack);
  assert.equal(ledgerAfterCheckpoint.ledger.entries.length, 1);

  assert.doesNotThrow(() => validateReport(finalReport));
  assert.equal(finalReport.usage.outputTokens, 35);
});

test('B-007: resumed system-layer result with non-null tokens does not inflate model usage totals', async () => {
  const mixedPack: Pack = {
    schemaVersion: 1,
    id: 'mixed-layer-fixture',
    version: '1.0.0',
    cases: [
      {
        id: 'sys-case',
        layer: 'system',
        split: 'regression',
        capabilities: ['policy'],
        critical: true,
        expensive: false,
        runner: 'sys-fixture',
      },
      twoCasePack.cases[0],
    ],
  };

  const resumedSystem: Result = {
    id: 'sys-case',
    iteration: 1,
    layer: 'system',
    split: 'regression',
    capabilities: ['policy'],
    critical: true,
    status: 'passed',
    durationMs: 5,
    tokens: 40,
    reason: null,
    adapterHash: 'b'.repeat(64),
  };

  const report = await run(mixedPack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: fakeProvider([{ content: '{"step":1}', tokens: 12 }]),
    resumeResults: [resumedSystem],
  });

  assert.doesNotThrow(() => validateReport(report));
  assert.equal(report.usage.outputTokens, 12);
  assert.doesNotThrow(() => mergeRun(emptyLedger(), report, mixedPack));
});

test('B-007: resumed error results are refused upfront, and error/truncation cascades not-run with null usage', async () => {
  const erroredResult: Result = {
    id: 'first-case',
    iteration: 1,
    layer: 'model',
    split: 'regression',
    capabilities: ['structured-output'],
    critical: true,
    status: 'error',
    durationMs: 50,
    tokens: 64,
    reason: 'Adapter failed or violated identity/budget contract',
  };

  await assert.rejects(
    run(twoCasePack, profile, defaults, {
      execute: true,
      allowModels: true,
      fetch: fakeProvider([{ content: '{"step":2}', tokens: 8 }]),
      resumeResults: [erroredResult],
    }),
    /Invalid resumed results/,
  );

  // Truncated generation errors the case with non-null tokens, sets usage null, and cascades not-run
  const report = await run(twoCasePack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: fakeProvider([{ content: '{"step":1', tokens: 64, doneReason: 'length' }]),
  });

  assert.equal(report.results[0].status, 'error');
  assert.equal(report.results[0].tokens, 64);
  assert.equal(report.results[1].status, 'not-run');
  assert.equal(report.results[1].reason, 'Prior model execution has unverified consumption');
  assert.equal(report.usage.outputTokens, null);
  assert.equal(report.complete, false);
  assert.doesNotThrow(() => validateReport(report));
  assert.doesNotThrow(() => mergeRun(emptyLedger(), report, twoCasePack));
});
