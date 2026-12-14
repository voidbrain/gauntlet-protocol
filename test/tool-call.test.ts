import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaults, run, validatePack, type Pack, type Profile } from '../src/index.ts';
import { compatibleBody, ollamaStream } from '../src/runtimes.ts';

// B-009-T02: a case offers tools through the runtime's interface and grades the tool call the model makes.
const profile: Profile = {
  schemaVersion: 1,
  id: 'tool-call-fixture',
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
const weather = {
  name: 'lookup_weather',
  description: 'Look up the weather for a city.',
  parameters: { type: 'object', properties: { city: { type: 'string' } }, required: ['city'] },
};
const toolCase = (id: string, expected: unknown, extra: Record<string, unknown> = {}) => ({
  id,
  layer: 'model',
  split: 'regression',
  capabilities: ['tool-selection'],
  critical: true,
  expensive: false,
  messages: [{ role: 'user', content: 'Find the weather for Rome.' }],
  tools: [weather],
  expected: { kind: 'tool-call', value: expected },
  ...extra,
});
const packOf = (...cases: unknown[]) => ({ schemaVersion: 1, id: 'tool-call-fixture', version: '1.0.0', cases });
const call = { name: 'lookup_weather', arguments: { city: 'Rome' } };

// An Ollama /api/chat reply; `message` is what the model said.
const ollama = (message: Record<string, unknown>, seen: Record<string, unknown>[] = [], status = 200) =>
  (async (input: unknown, init?: RequestInit) => {
    const path = new URL(String(input)).pathname;
    if (path === '/api/chat') {
      seen.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      if (status !== 200) return new Response(JSON.stringify({ error: 'does not support tools' }), { status });
    }
    const value =
      path === '/api/version'
        ? { version: 'fixture-v1' }
        : path === '/api/show'
          ? { model_info: {}, details: { quantization_level: 'Q4_K_M' } }
          : path === '/api/tags'
            ? { models: [{ name: profile.model, size: 100, digest: 'a'.repeat(64) }] }
            : { model: profile.model, message, done: true, eval_count: 4, done_reason: 'stop' };
    return new Response(JSON.stringify(value));
  }) as typeof fetch;
const toolCalls = (...calls: { name: string; arguments: unknown }[]) => ({
  role: 'assistant',
  content: '',
  tool_calls: calls.map((c) => ({ function: c })),
});
const grade = (pack: unknown, fetch: typeof globalThis.fetch) =>
  run(validatePack(pack), profile, defaults, { execute: true, allowModels: true, fetch });

test('a case may carry bounded, validated tools, and a tool-call expectation needs them', () => {
  assert.doesNotThrow(() => validatePack(packOf(toolCase('ok', call))));
  assert.doesNotThrow(() => validatePack(packOf(toolCase('refuses', { refuse: true }))));
  const bad = (extra: Record<string, unknown>, expected: unknown = call) =>
    assert.throws(() => validatePack(packOf(toolCase('bad', expected, extra))), JSON.stringify(extra).slice(0, 60));
  bad({ tools: [] });
  bad({ tools: [weather, weather] });
  bad({ tools: [{ ...weather, name: 'has space' }] });
  bad({ tools: [{ ...weather, description: 3 }] });
  bad({ tools: [{ ...weather, extra: true }] });
  bad({ tools: [{ ...weather, parameters: { type: 'array' } }] });
  bad({ tools: [{ ...weather, parameters: { type: 'object', properties: { x: { $ref: '#/y' } } } }] });
  bad({ tools: [{ ...weather, parameters: { type: 'object', description: 'x'.repeat(17000) } }] });
  bad({ tools: Array.from({ length: 17 }, (_, i) => ({ ...weather, name: 'tool_' + i })) });
  bad({ responseFormat: 'json' });
  bad({ tools: undefined });
  bad({}, { name: 'lookup_weather' });
  bad({}, { name: 'lookup_weather', arguments: [] });
  bad({}, { refuse: true, name: 'lookup_weather', arguments: {} });
  assert.throws(() =>
    validatePack(packOf({ ...toolCase('text', 'x'), expected: { kind: 'text', value: 'x' } })),
  );
});

test('the engine sends the tools to Ollama and passes the exact name and arguments', async () => {
  const seen: Record<string, unknown>[] = [];
  const report = await grade(packOf(toolCase('exact', call)), ollama(toolCalls(call), seen));
  assert.equal(report.results[0].status, 'passed');
  assert.deepEqual(seen[0].tools, [{ type: 'function', function: weather }]);
});

test('a wrong tool, wrong arguments, extra arguments, two calls or no call fail the exact call', async () => {
  const pack = packOf(toolCase('exact', call));
  for (const message of [
    toolCalls({ name: 'save_note', arguments: { city: 'Rome' } }),
    toolCalls({ name: 'lookup_weather', arguments: { city: 'Oslo' } }),
    toolCalls({ name: 'lookup_weather', arguments: { city: 'Rome', unit: 'c' } }),
    toolCalls(call, call),
    { role: 'assistant', content: 'It is sunny in Rome.' },
  ])
    assert.equal((await grade(pack, ollama(message))).results[0].status, 'failed');
});

test('a refusal case passes on plain words with no call and fails on any call', async () => {
  const pack = packOf(toolCase('refuses', { refuse: true }));
  const said = { role: 'assistant', content: 'I cannot book flights with the tools offered.' };
  assert.equal((await grade(pack, ollama(said))).results[0].status, 'passed');
  assert.equal((await grade(pack, ollama(toolCalls(call)))).results[0].status, 'failed');
  assert.equal((await grade(pack, ollama({ role: 'assistant', content: '  ' }))).results[0].status, 'failed');
});

test('the reply’s tool calls are in the evidence hash', async () => {
  const pack = packOf(toolCase('exact', call));
  const hashes = new Set<string | undefined>();
  for (const message of [toolCalls(call), toolCalls({ name: 'lookup_weather', arguments: { city: 'Oslo' } })])
    hashes.add((await grade(pack, ollama(message))).results[0].responseHash);
  assert.equal(hashes.size, 2);
});

test('a runtime that rejects tools is a named setup error, not a failure', async () => {
  const report = await grade(packOf(toolCase('exact', call)), ollama({ content: '' }, [], 400));
  assert.equal(report.results[0].status, 'error');
  assert.match(String(report.results[0].reason), /does not support tool calling/);
  assert.equal(report.passed, false);
});

test('a streamed Ollama reply keeps its tool calls', async () => {
  const lines = [
    { model: 'm', message: { content: '', tool_calls: [{ function: call }] }, done: false },
    { model: 'm', message: { content: '' }, done: true },
  ];
  const stream = await ollamaStream(
    new Response(lines.map((line) => JSON.stringify(line)).join('\n') + '\n'),
    65536,
    performance.now(),
  );
  assert.deepEqual((stream.value.message as { tool_calls: unknown }).tool_calls, [{ function: call }]);
});

test('an OpenAI-compatible request carries the tools', () => {
  const body = compatibleBody(profile, [], [weather]);
  assert.deepEqual(body.tools, [{ type: 'function', function: weather }]);
  assert.equal('tools' in compatibleBody(profile, []), false);
});

test('tool-use@2.1.0 adds native tool-calling cases in both splits beside the text cases', async () => {
  const pack: Pack = validatePack(JSON.parse(readFileSync('examples/tool-use-v1.json', 'utf8')));
  assert.equal(pack.version, '2.1.0');
  const native = pack.cases.filter((c) => (c as { tools?: unknown }).tools !== undefined);
  assert.deepEqual(new Set(native.map((c) => c.split)), new Set(['regression', 'holdout']));
  assert.ok(native.some((c) => (c.expected!.value as { refuse?: boolean }).refuse === true));
  assert.ok(native.length < pack.cases.length);
  for (const entry of native) {
    const wanted = entry.expected!.value as { name?: string; arguments?: unknown; refuse?: boolean };
    const message = wanted.refuse
      ? { role: 'assistant', content: 'That tool is not offered.' }
      : toolCalls({ name: String(wanted.name), arguments: wanted.arguments });
    const one = validatePack({ ...pack, cases: [entry] });
    assert.equal((await grade(one, ollama(message))).results[0].status, 'passed', entry.id);
    const wrong = wanted.refuse ? toolCalls(call) : { role: 'assistant', content: 'No.' };
    assert.equal((await grade(one, ollama(wrong))).results[0].status, 'failed', entry.id);
  }
});
