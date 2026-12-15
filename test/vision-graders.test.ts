import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaults, run, validatePack, type Pack, type Profile } from '../src/index.ts';
import { gradeChecklist, gradeOcr, validateChecklist, validateOcr } from '../src/vision-graders.ts';

// F-035-T02: deterministic graders for the vision pack (docs/decisions/vision-pack.md, "Answer kinds").

test('ocr: case, accents, punctuation and whitespace are normalised before comparing', () => {
  const spec = { text: 'Perché è già così: città, caffè!' };
  assert.deepEqual(gradeOcr('perche e gia cosi citta caffe', spec), { passed: true, failures: [] });
  assert.deepEqual(gradeOcr('  PERCHÉ   È GIÀ COSÌ — CITTÀ; CAFFÈ.  ', spec), { passed: true, failures: [] });
  assert.equal(gradeOcr('The quick brown fox', { text: 'the quick brown fox.' }).passed, true);
});

test('ocr: a reply within the edit ratio passes, one beyond it fails with the ratio only', () => {
  const spec = { text: 'Benvenuti al mercato', maxEditRatio: 0.1 };
  assert.equal(gradeOcr('Benvenuti al mercafo', spec).passed, true);
  const bad = gradeOcr('Benvenuto nel mercatino', spec);
  assert.equal(bad.passed, false);
  assert.match(bad.failures[0], /^edit-ratio:0\.\d+$/);
  assert.ok(!bad.failures.join(' ').includes('mercatino'));
  assert.equal(gradeOcr('Benvenuto nel mercatino', { text: 'Benvenuti al mercato', maxEditRatio: 0.5 }).passed, true);
});

test('ocr: the default ratio is 0.1', () => {
  const spec = { text: 'abcdefghij' };
  assert.equal(gradeOcr('abcdefghix', spec).passed, true);
  assert.equal(gradeOcr('abcdefghxx', spec).passed, false);
});

test('ocr: an empty or oversize reply fails', () => {
  const spec = { text: 'Uscita' };
  assert.deepEqual(gradeOcr('', spec), { passed: false, failures: ['empty'] });
  assert.deepEqual(gradeOcr(' ... ', spec), { passed: false, failures: ['empty'] });
  assert.deepEqual(gradeOcr('uscita '.repeat(5), spec), { passed: false, failures: ['oversize'] });
});

test('ocr: validation rejects malformed expectations', () => {
  for (const bad of [
    null,
    'testo',
    {},
    { text: '' },
    { text: '!!!' },
    { text: 'a'.repeat(1001) },
    { text: 'ok', maxEditRatio: -0.1 },
    { text: 'ok', maxEditRatio: 0.6 },
    { text: 'ok', maxEditRatio: '0.1' },
    { text: 'ok', extra: 1 },
  ])
    assert.throws(() => validateOcr(bad), /ocr/, JSON.stringify(bad));
  assert.doesNotThrow(() => validateOcr({ text: 'Città', maxEditRatio: 0 }));
});

test('checklist: every item must match; yes, sì, si and no are accepted in both languages', () => {
  const spec = { items: { 'has-circle': true, 'has-square': false, 'text-visible': true } };
  assert.deepEqual(gradeChecklist({ 'has-circle': 'sì', 'has-square': 'no', 'text-visible': 'Yes' }, spec), {
    passed: true,
    failures: [],
  });
  assert.equal(gradeChecklist({ 'has-circle': ' SI ', 'has-square': 'No', 'text-visible': 'si' }, spec).passed, true);
  assert.deepEqual(gradeChecklist({ 'has-circle': 'sì', 'has-square': 'sì', 'text-visible': 'yes' }, spec), {
    passed: false,
    failures: ['value:has-square'],
  });
});

test('checklist: a missing id, an extra id or another word fails and names the expected id', () => {
  const spec = { items: { 'has-circle': true, 'has-square': false } };
  assert.deepEqual(gradeChecklist({ 'has-circle': 'yes' }, spec).failures, ['missing:has-square']);
  assert.deepEqual(
    gradeChecklist({ 'has-circle': 'yes', 'has-square': 'no', 'segreto-personale': 'no' }, spec).failures,
    ['extra'],
  );
  assert.deepEqual(gradeChecklist({ 'has-circle': 'forse', 'has-square': 'no' }, spec).failures, ['answer:has-circle']);
  assert.deepEqual(gradeChecklist({ 'has-circle': true, 'has-square': 'no' }, spec).failures, ['answer:has-circle']);
  assert.deepEqual(gradeChecklist({ 'has-circle': 'yes'.repeat(20), 'has-square': 'no' }, spec).failures, [
    'answer:has-circle',
  ]);
});

test('checklist: an empty or non-object reply fails', () => {
  const spec = { items: { 'has-circle': true } };
  assert.deepEqual(gradeChecklist({}, spec).failures, ['missing:has-circle']);
  assert.deepEqual(gradeChecklist(['yes'], spec).failures, ['not-object']);
  assert.deepEqual(gradeChecklist('yes', spec).failures, ['not-object']);
});

test('checklist: validation rejects malformed expectations', () => {
  const eleven = Object.fromEntries(Array.from({ length: 11 }, (_, i) => ['item-' + i, true]));
  for (const bad of [
    null,
    {},
    { items: {} },
    { items: [] },
    { items: { a: 'yes' } },
    { items: { 'bad id': true } },
    { items: eleven },
    { items: { a: true }, extra: 1 },
  ])
    assert.throws(() => validateChecklist(bad), /checklist/, JSON.stringify(bad));
  assert.doesNotThrow(() => validateChecklist({ items: { 'has-circle': true, 'has-square': false } }));
});

const profile: Profile = {
  schemaVersion: 1,
  id: 'vision-grader-fixture',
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

const pack = (kind: string, value: unknown): Pack =>
  validatePack({
    schemaVersion: 1,
    id: 'vision-grader-pack',
    version: '1.0.0',
    cases: [
      {
        id: 'it-reply',
        layer: 'model',
        split: 'regression',
        capabilities: ['language-control'],
        critical: true,
        expensive: false,
        messages: [{ role: 'user', content: 'Leggi il testo.' }],
        expected: { kind, value },
      },
    ],
  });
const status = async (p: Pack, reply: string) =>
  (await run(p, profile, defaults, { execute: true, allowModels: true, fetch: provider(reply) })).results[0];

test('run: an ocr case grades the plain reply end to end', async () => {
  const p = pack('ocr', { text: 'Uscita di sicurezza è qui' });
  assert.equal((await status(p, 'USCITA DI SICUREZZA E QUI.')).status, 'passed');
  const failed = await status(p, 'Ingresso principale');
  assert.equal(failed.status, 'failed');
  assert.match(String(failed.reason), /^OCR checks failed: edit-ratio:/);
});

test('run: a checklist case parses the JSON reply end to end', async () => {
  const p = pack('checklist', { items: { 'has-circle': true, 'has-square': false } });
  assert.equal((await status(p, '{"has-circle":"sì","has-square":"no"}')).status, 'passed');
  const failed = await status(p, '{"has-circle":"no","has-square":"no"}');
  assert.equal(failed.status, 'failed');
  assert.equal(failed.reason, 'Checklist checks failed: value:has-circle');
  assert.equal((await status(p, 'sì, no')).reason, 'Invalid structured output');
});

test('validatePack rejects invalid ocr and checklist expectations', () => {
  assert.throws(() => pack('ocr', { text: '' }), /ocr/);
  assert.throws(() => pack('checklist', { items: {} }), /checklist/);
});
