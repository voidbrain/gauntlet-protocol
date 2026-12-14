import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaults, run, validatePack, type Pack, type Profile } from '../src/index.ts';
import { gradeJsonMatch, validateJsonMatch, type JsonMatchExpectation } from '../src/json-match.ts';

const failures = (observed: unknown, spec: JsonMatchExpectation) => gradeJsonMatch(observed, spec).failures;

test('exact structure with no rules behaves as strict equality', () => {
  const spec = { expected: { a: 1, b: [1, 2] } };
  assert.deepEqual(failures({ a: 1, b: [1, 2] }, spec), []);
  assert.deepEqual(failures({ a: 2, b: [1, 2] }, spec), ['value:a']);
  assert.deepEqual(failures({ a: 1, b: [2, 1] }, spec), ['value:b.0', 'value:b.1']);
  assert.deepEqual(failures({ a: 1 }, spec), ['missing:b']);
  assert.deepEqual(failures({ a: 1, b: [1, 2], c: 3 }, spec), ['extra:$']);
});

test('ignored path: Italian free text with accents passes, a wrong value outside it fails', () => {
  const spec: JsonMatchExpectation = { expected: { azione: 'attendi', nota: '' }, ignore: ['nota'] };
  assert.deepEqual(failures({ azione: 'attendi', nota: 'Più tardi, perché è già così: città, caffè, età.' }, spec), []);
  assert.deepEqual(failures({ azione: 'attendi' }, spec), []);
  assert.deepEqual(failures({ azione: 'agisci', nota: 'Più tardi, perché è già così.' }, spec), ['value:azione']);
});

test('ignored wildcard path covers every array element', () => {
  const spec: JsonMatchExpectation = {
    expected: {
      items: [
        { id: 1, nota: '' },
        { id: 2, nota: '' },
      ],
    },
    ignore: ['items.*.nota'],
  };
  assert.deepEqual(
    failures(
      {
        items: [
          { id: 1, nota: 'è' },
          { id: 2, nota: 'ù' },
        ],
      },
      spec,
    ),
    [],
  );
  assert.deepEqual(
    failures(
      {
        items: [
          { id: 1, nota: 'è' },
          { id: 3, nota: 'ù' },
        ],
      },
      spec,
    ),
    ['value:items.1.id'],
  );
});

test('numeric range', () => {
  const spec: JsonMatchExpectation = { expected: { n: 0 }, numbers: { n: { min: 10, max: 20 } } };
  assert.deepEqual(failures({ n: 10 }, spec), []);
  assert.deepEqual(failures({ n: 20 }, spec), []);
  assert.deepEqual(failures({ n: 20.5 }, spec), ['out-of-range:n']);
  assert.deepEqual(failures({ n: 9 }, spec), ['out-of-range:n']);
  assert.deepEqual(failures({ n: '15' }, spec), ['type:n']);
});

test('numeric tolerance around the reference value', () => {
  const spec: JsonMatchExpectation = { expected: { n: 100 }, numbers: { n: { tolerance: 0.5 } } };
  assert.deepEqual(failures({ n: 100.4 }, spec), []);
  assert.deepEqual(failures({ n: 99.5 }, spec), []);
  assert.deepEqual(failures({ n: 100.6 }, spec), ['out-of-range:n']);
  assert.deepEqual(failures({ n: null }, spec), ['type:n']);
});

test('order-free array', () => {
  const spec: JsonMatchExpectation = { expected: { tags: ['rosso', 'verde', 'blu'] }, unordered: ['tags'] };
  assert.deepEqual(failures({ tags: ['blu', 'rosso', 'verde'] }, spec), []);
  assert.deepEqual(failures({ tags: ['blu', 'rosso', 'giallo'] }, spec), ['unordered:tags']);
  assert.deepEqual(failures({ tags: ['blu', 'rosso'] }, spec), ['length:tags']);
  assert.deepEqual(failures({ tags: ['rosso', 'rosso', 'verde'] }, spec), ['unordered:tags']);
});

test('order-free array of objects combines with other rules', () => {
  const spec: JsonMatchExpectation = {
    expected: {
      rows: [
        { k: 'a', v: 1, t: '' },
        { k: 'b', v: 2, t: '' },
      ],
    },
    unordered: ['rows'],
    ignore: ['rows.*.t'],
    numbers: { 'rows.*.v': { tolerance: 0.1 } },
  };
  assert.deepEqual(
    failures(
      {
        rows: [
          { k: 'b', v: 2.05, t: 'più' },
          { k: 'a', v: 1, t: 'è' },
        ],
      },
      spec,
    ),
    [],
  );
  assert.deepEqual(
    failures(
      {
        rows: [
          { k: 'b', v: 2.5, t: 'più' },
          { k: 'a', v: 1, t: 'è' },
        ],
      },
      spec,
    ),
    ['unordered:rows'],
  );
});

test('root array can be order-free', () => {
  const spec: JsonMatchExpectation = { expected: [1, 2], unordered: ['$'] };
  assert.deepEqual(failures([2, 1], spec), []);
  assert.deepEqual(failures([2, 3], spec), ['unordered:$']);
});

test('failure reasons never copy candidate values', () => {
  const secret = 'valore-riservato-è';
  assert.doesNotMatch(failures({ a: secret }, { expected: { a: 'x' } }).join(), /riservato/);
});

test('validation rejects malformed expectations', () => {
  for (const bad of [
    null,
    {},
    { expected: 1, extra: true },
    { expected: 1, ignore: 'a' },
    { expected: 1, ignore: ['a b'] },
    { expected: 1, ignore: [''] },
    { expected: 1, unordered: [1] },
    { expected: 1, numbers: [] },
    { expected: 1, numbers: { a: {} } },
    { expected: 1, numbers: { a: { min: 2, max: 1 } } },
    { expected: 1, numbers: { a: { min: 1, tolerance: 1 } } },
    { expected: 1, numbers: { a: { tolerance: -1 } } },
    { expected: 1, numbers: { a: { tolerance: 1, other: 1 } } },
  ])
    assert.throws(() => validateJsonMatch(bad), /json-match/, JSON.stringify(bad));
  assert.doesNotThrow(() => validateJsonMatch({ expected: 1, numbers: { a: { min: 1 } } }));
});

const profile: Profile = {
  schemaVersion: 1,
  id: 'json-match-fixture',
  model: 'fixture:1b',
  quantization: 'Q4_K_M',
  endpoint: 'http://127.0.0.1:11434',
  context: 32768,
  maxOutputTokens: 64,
  temperature: 0,
  topP: null,
  topK: null,
  seed: 7,
  think: null,
  parallel: 1,
  hardware: 'neutral',
  cache: 'neutral',
};
const provider = (content: string) =>
  (async (input: unknown) => {
    const path = new URL(String(input)).pathname;
    const value =
      path === '/api/version'
        ? { version: 'fixture-v1' }
        : path === '/api/show'
          ? { model_info: { 'general.file_type': 15 }, details: { quantization_level: 'Q4_K_M' } }
          : path === '/api/tags'
            ? { models: [{ name: profile.model, size: 100, digest: 'a'.repeat(64) }] }
            : { model: profile.model, message: { content }, done: true, eval_count: 4, done_reason: 'stop' };
    return new Response(JSON.stringify(value));
  }) as typeof fetch;

const pack = (expected: unknown): Pack =>
  validatePack({
    schemaVersion: 1,
    id: 'json-match-pack',
    version: '1.0.0',
    cases: [
      {
        id: 'it-reply',
        layer: 'model',
        split: 'regression',
        capabilities: ['language-control'],
        critical: true,
        expensive: false,
        messages: [{ role: 'user', content: 'Rispondi in JSON.' }],
        expected: { kind: 'json-match', value: expected },
      },
    ],
  });

test('run: the pack validates and grades a model reply end to end', async () => {
  const p = pack({
    expected: { azione: 'attendi', risposta: '' },
    ignore: ['risposta'],
  });
  const status = async (reply: unknown) =>
    (await run(p, profile, defaults, { execute: true, allowModels: true, fetch: provider(JSON.stringify(reply)) }))
      .results[0].status;
  assert.equal(await status({ azione: 'attendi', risposta: 'Attendo la conferma, perché è già tardi.' }), 'passed');
  assert.equal(await status({ azione: 'agisci', risposta: 'Attendo la conferma, perché è già tardi.' }), 'failed');
});

test('validatePack rejects an invalid json-match expectation', () => {
  assert.throws(() => pack({ expected: 1, ignore: 'a' }), /json-match/);
});

test('order-free matching stays fast when one element is wrong', () => {
  const n = 200;
  const spec: JsonMatchExpectation = { expected: [...Array(n).fill(1), 2], unordered: ['$'] };
  const started = performance.now();
  assert.deepEqual(failures([...Array(n).fill(1), 3], spec), ['unordered:$']);
  assert.deepEqual(failures([2, ...Array(n).fill(1)], spec), []);
  assert.ok(performance.now() - started < 2000);
});

test('order-free matching finds an assignment a greedy pass misses', () => {
  const spec: JsonMatchExpectation = {
    expected: [
      { k: 'a', n: 0 },
      { k: 'a', n: 5 },
    ],
    numbers: { '*.n': { min: 0, max: 10 } },
    unordered: ['$'],
  };
  assert.deepEqual(
    failures(
      [
        { k: 'a', n: 7 },
        { k: 'a', n: 1 },
      ],
      spec,
    ),
    [],
  );
});

test('an extra key is reported by its parent path, never by the reply key', () => {
  assert.deepEqual(failures({ a: { b: 1, 'secret text': 2 } }, { expected: { a: { b: 1 } } }), ['extra:a']);
});

test('a path cannot start with $ except the root itself', () => {
  assert.throws(() => validateJsonMatch({ expected: { a: 1 }, ignore: ['$.a'] }), /Invalid json-match/);
});

test('json-match accepts a JSON responseFormat', () => {
  const base = pack({ expected: { a: 1 } });
  const withFormat = validatePack({ ...base, cases: [{ ...base.cases[0]!, responseFormat: 'json' }] });
  assert.equal(withFormat.cases[0]!.expected!.kind, 'json-match');
});
