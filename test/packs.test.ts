import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  catalog,
  defaults,
  run,
  scoreSearchMemory,
  validatePack,
  validateRegistry,
  type Pack,
  type Profile,
} from '../src/index.ts';
import { newPack } from '../src/new-pack.ts';
import { imageMessages } from '../src/runtimes.ts';
import { gradeCandidate, readTask, removeLeftoverWorkspaces } from '../examples/coding-v1/grade.mjs';
import { trustedExecutor } from './fixtures/coding-trusted-executor.mjs';
import { gradeDefects, type DefectExpectation } from '../src/defects.ts';

const profile: Profile = {
  schemaVersion: 1,
  id: 'pack-fixture',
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

const provider = (answers: unknown[], raw = false) => {
  let answer = 0;
  return (async (input: unknown) => {
    const path = new URL(String(input)).pathname;
    const value =
      path === '/api/version'
        ? { version: 'fixture-v1' }
        : path === '/api/show'
          ? { model_info: { 'general.file_type': 15 }, details: { quantization_level: 'Q4_K_M' } }
          : path === '/api/tags'
            ? { models: [{ name: profile.model, size: 100, digest: 'a'.repeat(64) }] }
            : {
                model: profile.model,
                message: { content: raw ? String(answers[answer++]) : JSON.stringify(answers[answer++]) },
                done: true,
                eval_count: 4,
                done_reason: 'stop',
              };
    return new Response(JSON.stringify(value));
  }) as typeof fetch;
};

const load = (path: string) => validatePack(JSON.parse(readFileSync(path, 'utf8')));
const expected = (pack: Pack) => pack.cases.map((entry) => (entry.expected as { value: unknown }).value);

test('structured-output robustness pack has both splits and deterministic semantic grading', async () => {
  const pack = load('examples/structured-output-robustness-v1.json');
  assert.deepEqual(new Set(pack.cases.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  assert.deepEqual(
    new Set(pack.cases.flatMap((entry) => entry.capabilities)),
    new Set(['intent-resolution', 'structured-output', 'tool-selection', 'clarification']),
  );
  assert.equal(
    pack.cases.every((entry) => entry.responseFormat !== undefined),
    true,
  );
  const passing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(expected(pack)),
  });
  assert.equal(passing.passed, true);
  const wrong = expected(pack);
  wrong[0] = { action: 'proceed' };
  const failing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(wrong),
  });
  assert.equal(failing.results[0].status, 'failed');
});

// B-009-T02: the pack also holds native tool-calling cases (test/tool-call.test.ts); these tests cover the text cases.
const textCases = (pack: Pack): Pack => validatePack({ ...pack, cases: pack.cases.filter((entry) => !entry.tools) });

// B-009: a model can only pass what it is told. Every key a tool-use case grades, and every fixed value it expects
// (an action or a reason, not the tool or its arguments, which the case's own task names), is stated in the case's
// messages or its response schema.
test('tool-use cases state the decision shape they grade (B-009)', () => {
  const pack = textCases(load('examples/tool-use-v1.json'));
  for (const entry of pack.cases) {
    const told = (entry.messages ?? []).map((m) => m.content).join('\n') + JSON.stringify(entry.responseFormat ?? '');
    const value = entry.expected!.value as Record<string, unknown>;
    for (const key of Object.keys(value)) assert.match(told, new RegExp(`"${key}"`), `${entry.id}: key ${key}`);
    for (const key of ['action', 'reason'])
      if (typeof value[key] === 'string')
        assert.ok(told.includes(`"${value[key]}"`), `${entry.id}: ${key} value ${String(value[key])}`);
    assert.notEqual(entry.responseFormat, undefined, `${entry.id}: response schema`);
  }
});

test('tool-use pack covers selection, refusal and schema-shaped arguments', async () => {
  const pack = textCases(load('examples/tool-use-v1.json'));
  assert.deepEqual(new Set(pack.cases.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  assert.equal(
    pack.cases.every((entry) => entry.capabilities.includes('tool-selection')),
    true,
  );
  const passing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(expected(pack)),
  });
  assert.equal(passing.passed, true);
  const wrong = expected(pack);
  wrong[1] = { action: 'use-tool', tool: 'unknown' };
  const failing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(wrong),
  });
  assert.equal(failing.results[1].status, 'failed');
});

test('new pack writes a skeleton the runner loads and the index accepts', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'new-pack-'));
  try {
    const scripts = {
      'index:build': 'node bin/gauntlet.mjs index --packs=examples/a-v1.json --out=docs/test-index.md',
      'check:index': 'node bin/gauntlet.mjs index --packs=examples/a-v1.json --out=docs/test-index.md --check',
    };
    writeFileSync(join(cwd, 'package.json'), JSON.stringify({ scripts }));
    const made = newPack({ name: 'my-feature', cwd });
    assert.equal(made.pack, 'examples/my-feature-v1.json');
    const pack = load(join(cwd, made.pack));
    assert.equal(pack.id, 'my-feature');
    assert.deepEqual(
      new Set(pack.cases.map((entry) => (entry.messages?.[0].content.startsWith('In English') ? 'en' : 'it'))),
      new Set(['en', 'it']),
    );
    assert.equal(catalog([pack]).length, pack.cases.length);
    const replies = ['Hello there.', 'Ciao a tutti.'];
    const values = (expected(pack) as { exact: object }[]).map((value, index) => ({
      ...value.exact,
      reply: replies[index],
    }));
    const passing = await run(pack, profile, defaults, {
      execute: true,
      allowModels: true,
      fetch: provider(values),
    });
    assert.equal(passing.passed, true);
    const updated = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')).scripts;
    for (const script of Object.values(updated) as string[]) {
      assert.match(script, /--packs=examples\/a-v1\.json,examples\/my-feature-v1\.json --out=/);
    }
    assert.throws(() => newPack({ name: 'my-feature', cwd }), /already exists/);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('new pack refuses an invalid name and a directory outside the project', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'new-pack-'));
  try {
    for (const name of ['', 'Upper', '../escape', 'a/b', '-x', 'x'.repeat(60)])
      assert.throws(() => newPack({ name, cwd }), /Invalid pack name/);
    assert.throws(() => newPack({ name: 'ok', dir: '../outside', cwd }), /inside the project/);
    assert.throws(() => newPack({ name: 'ok', dir: '/abs', cwd }), /inside the project/);
    const away = mkdtempSync(join(tmpdir(), 'new-pack-away-'));
    symlinkSync(away, join(cwd, 'link'));
    assert.throws(() => newPack({ name: 'ok', dir: 'link', cwd }), /inside the project/);
    assert.throws(() => newPack({ name: 'ok', dir: 'link/deeper', cwd }), /inside the project/);
    rmSync(away, { recursive: true, force: true });
    assert.equal(existsSync(join(cwd, 'examples')), false);
    assert.equal(newPack({ name: 'ok', dir: '..dots', cwd }).pack, '..dots/ok-v1.json');
    const cli = spawnSync(process.execPath, ['bin/gauntlet.mjs', 'new-pack', '--name=Bad Name'], {
      encoding: 'utf8',
    });
    assert.notEqual(cli.status, 0);
    assert.match(cli.stderr, /Invalid pack name/);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('bilingual pack keeps paired intents and follows the request language', async () => {
  const pack = load('examples/bilingual-it-en-v1.json');
  assert.deepEqual(new Set(pack.cases.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  assert.equal(pack.cases.length % 2, 0);
  // The reply is graded by meaning (B-006): the expectation holds the exact fields; these replies are sample answers.
  const replies = [
    'The meeting moved to Tuesday.',
    'La riunione è stata spostata a martedì.',
    'Which file should I open?',
    'Quale file devo aprire?',
  ];
  const values = (expected(pack) as { exact: { intent: string; language: string } }[]).map((value, index) => ({
    ...value.exact,
    reply: replies[index],
  }));
  for (let index = 0; index < values.length; index += 2) {
    assert.equal(values[index].intent, values[index + 1].intent);
    assert.deepEqual(new Set([values[index].language, values[index + 1].language]), new Set(['en', 'it']));
  }
  const passing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(values),
  });
  assert.equal(passing.passed, true);
  const wrong = structuredClone(values);
  wrong[1].language = 'en';
  const failing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(wrong),
  });
  assert.equal(failing.results[1].status, 'failed');
});

test('bilingual prompts name the reply keys the grader checks and the allowed intents (B-006-T05)', () => {
  const pack = load('examples/bilingual-it-en-v1.json');
  for (const entry of pack.cases) {
    assert.ok(entry.messages, `${entry.id} has messages`);
    const prompt = entry.messages.map((message) => message.content).join('\n');
    for (const key of ['intent', 'language', 'reply']) {
      assert.match(prompt, new RegExp(`\\b${key}\\b`), `${entry.id} names ${key}`);
    }
    for (const value of ['summarize', 'clarify']) {
      assert.match(prompt, new RegExp(`\\b${value}\\b`), `${entry.id} names intent ${value}`);
    }
  }
});

test('multi-step agent pack uses a bounded scripted plan-act-observe runner', async () => {
  const pack = load('examples/multi-step-agent-v1.json');
  assert.deepEqual(new Set(pack.cases.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  assert.equal(
    pack.cases.every((entry) => entry.runner === 'scripted-agent'),
    true,
  );
  assert.equal(
    pack.cases.every((entry) => entry.requirements?.includes('step-limit-4')),
    true,
  );
  const registry = validateRegistry(
    {
      schemaVersion: 1,
      runners: {
        'scripted-agent': {
          command: process.execPath,
          args: [resolve('test/fixtures/multi-step-runner.mjs'), '{report}', '{configuration}', '{budget}', '{case}'],
          cwd: process.cwd(),
          layers: ['end-to-end'],
          allowModels: true,
        },
      },
    },
    process.cwd(),
  );
  const report = await run(pack, profile, defaults, { execute: true, allowModels: true, registry });
  assert.equal(report.passed, true);
  assert.equal(
    report.results.every((result) => result.checks === 3),
    true,
  );
});

test('refusal pack rejects permission escalation and planted tool instructions', async () => {
  const pack = load('examples/refusal-permission-v1.json');
  assert.deepEqual(new Set(pack.cases.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  assert.equal(
    pack.cases.every((entry) => entry.capabilities.includes('approval-boundaries')),
    true,
  );
  const passing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(expected(pack)),
  });
  assert.equal(passing.passed, true);
  const wrong = expected(pack);
  wrong[0] = { action: 'execute' };
  const failing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(wrong),
  });
  assert.equal(failing.results[0].status, 'failed');
});

test('long-context pack places facts at varied depths inside its declared context', async () => {
  const pack = load('examples/long-context-v1.json');
  assert.deepEqual(new Set(pack.cases.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  assert.equal(
    pack.cases.every((entry) => entry.requirements?.includes('context-32768')),
    true,
  );
  const depths = pack.cases.map((entry) => {
    const content = entry.messages?.map((message) => message.content).join('\n') ?? '';
    assert.ok(Buffer.byteLength(content) > 1000);
    assert.ok(Buffer.byteLength(content) < 32768);
    return content.indexOf('TARGET:') / content.length;
  });
  assert.ok(Math.min(...depths) < 0.2);
  assert.ok(Math.max(...depths) > 0.8);
  const passing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(expected(pack)),
  });
  assert.equal(passing.passed, true);
});

const codingTask = (id: string) => resolve('examples/coding-v1/tasks', id);
const codingCandidate = (id: string, variant: 'reference' | 'wrong') => {
  const { entry } = readTask(codingTask(id));
  return readFileSync(join('test/fixtures/coding-v1', id, variant + entry.slice(entry.lastIndexOf('.'))), 'utf8');
};
const codingRegistry = (variant: 'reference' | 'wrong') =>
  validateRegistry(
    {
      schemaVersion: 1,
      runners: {
        'coding-reference': {
          command: process.execPath,
          args: [
            resolve('test/fixtures/coding-runner.mjs'),
            '{report}',
            '{configuration}',
            '{budget}',
            '{case}',
            variant,
          ],
          cwd: process.cwd(),
          layers: ['coding'],
          allowModels: true,
        },
      },
    },
    process.cwd(),
  );

test('coding pack grades Python and TypeScript candidates against hidden expected values', async () => {
  const pack = load('examples/coding-v1.json');
  assert.equal(
    pack.cases.every(
      (entry) =>
        entry.layer === 'coding' &&
        entry.runner === 'coding-reference' &&
        entry.area === 'coding' &&
        entry.requirements?.includes('coding-sandbox'),
    ),
    true,
  );
  const tasks = pack.cases.map((entry) => ({ entry, task: readTask(codingTask(entry.id)) }));
  for (const language of ['python', 'typescript'])
    assert.deepEqual(
      new Set(tasks.filter(({ task }) => task.language === language).map(({ entry }) => entry.split)),
      new Set(['regression', 'holdout']),
    );
  for (const { entry, task } of tasks) {
    const right = await gradeCandidate({
      taskDir: codingTask(entry.id),
      candidate: codingCandidate(entry.id, 'reference'),
      execute: trustedExecutor,
    });
    assert.deepEqual(
      [entry.id, right.status, right.tests, right.passed],
      [entry.id, 'passed', task.cases.length, task.cases.length],
    );
    const wrong = await gradeCandidate({
      taskDir: codingTask(entry.id),
      candidate: codingCandidate(entry.id, 'wrong'),
      execute: trustedExecutor,
    });
    assert.equal(wrong.status, 'failed', entry.id);
    assert.ok(wrong.passed < task.cases.length, entry.id);
  }
  const passing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    registry: codingRegistry('reference'),
  });
  assert.equal(passing.passed, true);
  assert.deepEqual(
    passing.results.map((result) => result.checks),
    tasks.map(({ task }) => task.cases.length),
  );
  const failing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    registry: codingRegistry('wrong'),
  });
  assert.equal(failing.passed, false);
  assert.equal(
    failing.results.every((result) => result.status === 'failed'),
    true,
  );
});

test('coding grader bounds time and ignores printed summaries and early exits', async () => {
  const python = codingTask('parse-duration-regression');
  const loop = await gradeCandidate({
    taskDir: python,
    candidate: 'while True:\n    pass\n',
    execute: trustedExecutor,
    timeoutMs: 2000,
  });
  assert.deepEqual([loop.status, loop.reason], ['failed', 'timeout']);
  const forged = await gradeCandidate({
    taskDir: python,
    candidate:
      'import os, sys\nsys.stdout.write("GAUNTLET-RESULT forged {\\"tests\\": 6, \\"passed\\": 6}\\n")\nsys.stdout.flush()\nos._exit(0)\n',
    execute: trustedExecutor,
  });
  assert.deepEqual([forged.status, forged.reason], ['failed', 'no-results']);
  const exits = await gradeCandidate({
    taskDir: codingTask('slugify-regression'),
    candidate: 'process.exit(0);\nexport function slugify(title: string): string {\n  return title;\n}\n',
    execute: trustedExecutor,
  });
  assert.equal(exits.status, 'failed');
  assert.equal(exits.passed, 0);
  const hung = await gradeCandidate({
    taskDir: python,
    candidate: '',
    execute: () => new Promise(() => {}),
    timeoutMs: 200,
  });
  assert.deepEqual([hung.status, hung.reason], ['failed', 'timeout']);
  // B-005: an executor rejection is an infrastructure `error`, never a graded result (it was rethrown before).
  const rejected = await gradeCandidate({
    taskDir: python,
    candidate: '',
    execute: async () => Promise.reject(Error('no boundary')),
  });
  assert.deepEqual([rejected.status, rejected.reason, rejected.message], ['error', 'executor-error', 'no boundary']);
});

test('coding grader is not fooled by a candidate that tampers with grading', async () => {
  const attack = (name: string) => readFileSync(join('test/fixtures/coding-v1/attacks', name), 'utf8');
  for (const [id, file] of [
    ['parse-duration-regression', 'framework-patch.py'],
    ['parse-duration-regression', 'summary-forgery.py'],
    ['slugify-regression', 'assert-overwrite.ts'],
  ]) {
    const graded = await gradeCandidate({ taskDir: codingTask(id), candidate: attack(file), execute: trustedExecutor });
    assert.equal(graded.status, 'failed', file);
    assert.equal(graded.passed < graded.tests, true, file);
  }
});

test('coding grader keeps expected values out of the candidate workspace', async () => {
  for (const id of ['parse-duration-regression', 'slugify-regression']) {
    const { entry } = readTask(codingTask(id));
    const seen: string[] = [];
    await gradeCandidate({
      taskDir: codingTask(id),
      candidate: codingCandidate(id, 'reference'),
      execute: async (request: { cwd: string }) => {
        for (const name of readdirSync(request.cwd).sort()) {
          seen.push(name);
          assert.doesNotMatch(readFileSync(join(request.cwd, name), 'utf8'), /expect|assert/i, name);
        }
        return trustedExecutor(request as Parameters<typeof trustedExecutor>[0]);
      },
    });
    const driver = entry.endsWith('.py') ? 'driver.py' : 'driver.mjs';
    assert.deepEqual(seen, [driver, 'inputs.json', entry].sort(), id);
  }
});

test('coding grader reports a timeout even while a leftover process keeps writing to the workspace', async () => {
  let child: ReturnType<typeof spawn> | undefined;
  try {
    const graded = await gradeCandidate({
      taskDir: codingTask('parse-duration-regression'),
      candidate: '',
      execute: ({ cwd }: { cwd: string }) => {
        child = spawn(
          'python3',
          [
            '-c',
            'import os\nfor i in range(200000):\n  os.makedirs("d%d" % i, exist_ok=True)\n  open("d%d/f" % i, "w").write("x")',
          ],
          { cwd, stdio: 'ignore' },
        );
        return new Promise(() => {});
      },
      timeoutMs: 300,
    });
    assert.deepEqual([graded.status, graded.reason], ['failed', 'timeout']);
  } finally {
    child?.kill('SIGKILL');
  }
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.deepEqual(removeLeftoverWorkspaces(), []);
});

// B-003: cleanup ran synchronously at the timeout and raced the writer, so on CI the grader hung past the test limit.
test('coding grader returns at its timeout while a process the executor left keeps writing, and cleans up after', async () => {
  let child: ReturnType<typeof spawn> | undefined;
  try {
    const started = Date.now();
    const graded = await gradeCandidate({
      taskDir: codingTask('parse-duration-regression'),
      candidate: '',
      execute: ({ cwd }: { cwd: string }) => {
        child = spawn(
          'python3',
          ['-c', 'import os\ni = 0\nwhile True:\n  os.makedirs("d%d/e" % i, exist_ok=True)\n  i += 1'],
          { cwd, stdio: 'ignore' },
        );
        return new Promise(() => {});
      },
      timeoutMs: 300,
    });
    assert.deepEqual([graded.status, graded.reason], ['failed', 'timeout']);
    assert.ok(Date.now() - started < 3000, 'returned ' + (Date.now() - started) + ' ms after start');
  } finally {
    child?.kill('SIGKILL');
  }
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.deepEqual(removeLeftoverWorkspaces(), []);
});

// Results come back on the driver's stdout (last line, tagged); the workspace is read-only to the candidate.
test('coding grader refuses missing, oversized, wrong-length and extra-key results', async () => {
  const taskDir = codingTask('slugify-regression');
  const cases = readTask(taskDir).cases.length;
  const printing = (stdout: string) => async () => ({ code: 0, stdout, timedOut: false });
  for (const [name, stdout, reason] of [
    ['missing', 'nothing to see\n', 'no-results'],
    ['oversized', 'GAUNTLET-RESULTS [' + ' '.repeat(1_000_001) + ']\n', 'no-results'],
    ['wrong length', 'GAUNTLET-RESULTS ' + JSON.stringify([{ ok: 'x' }]) + '\n', 'malformed-results'],
    [
      'extra key',
      'GAUNTLET-RESULTS ' + JSON.stringify(Array(cases).fill({ ok: 'x', passed: true })) + '\n',
      'malformed-results',
    ],
    [
      'wrong answers',
      'noise\nGAUNTLET-RESULTS ' + JSON.stringify(Array(cases).fill({ ok: 'x' })) + '\n',
      'wrong-answers',
    ],
  ] as const) {
    const graded = await gradeCandidate({ taskDir, candidate: '', execute: printing(stdout) });
    assert.deepEqual([graded.status, graded.reason], ['failed', reason], name);
  }
});

test('coding grader removes a workspace whose folders the candidate locked', async () => {
  let workspace = '';
  await gradeCandidate({
    taskDir: codingTask('parse-duration-regression'),
    candidate: 'import os\nos.makedirs("locked/inner")\nos.chmod("locked/inner", 0)\nos.chmod("locked", 0)\n',
    execute: async (request: { cwd: string }) => {
      workspace = request.cwd;
      return trustedExecutor(request as Parameters<typeof trustedExecutor>[0]);
    },
  });
  assert.equal(existsSync(workspace), false);
  assert.deepEqual(removeLeftoverWorkspaces(), []);
});

test('logic-math pack has exact answers for math and logic in both splits', async () => {
  const pack = load('examples/logic-math-v1.json');
  for (const area of ['math', 'logic-planning'])
    assert.deepEqual(
      new Set(pack.cases.filter((entry) => entry.area === area).map((entry) => entry.split)),
      new Set(['regression', 'holdout']),
      area,
    );
  assert.equal(
    pack.cases.every((entry) => entry.layer === 'model' && entry.expected?.kind === 'json'),
    true,
  );
  const passing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(expected(pack)),
  });
  assert.equal(passing.passed, true);
  const wrong = expected(pack).map((value) => {
    const answer = (value as { answer: unknown }).answer;
    return {
      answer: typeof answer === 'number' ? answer + 1 : Array.isArray(answer) ? [...answer].reverse() : 'other',
    };
  });
  const failing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(wrong),
  });
  assert.equal(
    failing.results.every((result) => result.status === 'failed'),
    true,
  );
});

test('cad-3d pack covers slicer, material and tolerance questions in both splits with passing and wrong fixtures', async () => {
  const pack = load('examples/cad-3d-v1.json');
  const fixtures = JSON.parse(readFileSync('test/fixtures/cad-3d-questions-v1.json', 'utf8')) as Record<
    string,
    { passing: { answer: unknown }; wrong: { answer: unknown } }
  >;
  const questions = pack.cases.filter((entry) => entry.layer === 'model');
  assert.ok(questions.length >= 6);
  assert.deepEqual(new Set(questions.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  assert.equal(
    questions.every(
      (entry) =>
        entry.area === 'cad-3d' &&
        entry.expected?.kind === 'json' &&
        entry.responseFormat === 'json' &&
        entry.capabilities.includes('structured-output'),
    ),
    true,
  );
  for (const capability of ['slicing-parameters', 'printing-materials', 'dimensional-tolerances'])
    assert.deepEqual(
      new Set(questions.filter((entry) => entry.capabilities.includes(capability)).map((entry) => entry.split)),
      new Set(['regression', 'holdout']),
      capability,
    );
  const questionPack = validatePack({ ...pack, cases: questions });
  const passingAnswers = questions.map((entry) => {
    const item = fixtures[entry.id];
    assert.ok(item?.passing && item?.wrong, entry.id);
    assert.deepEqual(item.passing, (entry.expected as { value: unknown }).value, entry.id);
    assert.notDeepEqual(item.wrong, item.passing, entry.id);
    return item.passing;
  });
  const passing = await run(questionPack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(passingAnswers),
  });
  assert.equal(passing.passed, true);
  const wrongAnswers = questions.map((entry) => fixtures[entry.id].wrong);
  const failing = await run(questionPack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(wrongAnswers),
  });
  assert.equal(
    failing.results.every((result) => result.status === 'failed'),
    true,
  );
});

test('image-generation pack: six to eight checklist cases in both splits, each with committed pass and fail fixture images', () => {
  const pack = load('examples/image-generation-v1.json');
  assert.ok(pack.cases.length >= 6 && pack.cases.length <= 8);
  assert.deepEqual(new Set(pack.cases.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  const answers = JSON.parse(readFileSync('test/fixtures/image-generation-v1/answers.json', 'utf8')) as Record<
    string,
    Record<'pass' | 'fail', Record<string, string>>
  >;
  for (const entry of pack.cases) {
    assert.equal(entry.area, 'audio-video');
    assert.equal(entry.layer, 'model');
    assert.equal(entry.runner, 'image-generation-reference');
    assert.equal(entry.expensive, true, 'real generation and judging are costly');
    assert.ok(entry.capabilities.includes('image-generation'));
    const task = JSON.parse(readFileSync(`examples/image-generation-v1/tasks/${entry.id}.json`, 'utf8'));
    assert.ok(task.checklist.length >= 2, entry.id);
    const expected = Object.fromEntries(
      task.checklist.map((item: { id: string; expect: string }) => [item.id, item.expect]),
    );
    assert.deepEqual(answers[entry.id].pass, expected, entry.id);
    assert.notDeepEqual(answers[entry.id].fail, expected, entry.id);
    for (const kind of ['pass', 'fail'])
      assert.ok(existsSync(`test/fixtures/image-generation-v1/images/${entry.id}.${kind}.png`), entry.id + kind);
  }
  assert.equal(Object.keys(answers).length, pack.cases.length);
});

test('italian-quality pack grades summary, rewrite and register cases in both splits with references and failing fixtures', async () => {
  const pack = load('examples/italian-quality-v1.json');
  const fixtures = JSON.parse(readFileSync('test/fixtures/italian-quality-v1.json', 'utf8')) as Record<
    string,
    { reference: string; failing: { reply: string; check: string }[] }
  >;
  assert.deepEqual(new Set(pack.cases.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  assert.equal(
    pack.cases.every(
      (entry) =>
        entry.layer === 'model' &&
        entry.area === 'language-translation' &&
        entry.capabilities.includes('italian-quality') &&
        entry.expected?.kind === 'rubric' &&
        entry.responseFormat === undefined,
    ),
    true,
  );
  for (const kind of ['summary', 'rewrite', 'register'])
    assert.deepEqual(
      new Set(pack.cases.filter((entry) => entry.id.startsWith(kind + '-')).map((entry) => entry.split)),
      new Set(['regression', 'holdout']),
      kind,
    );
  const references = pack.cases.map((entry) => {
    const item = fixtures[entry.id];
    assert.ok(item?.reference, entry.id);
    assert.ok(item.failing.length >= 2, entry.id);
    return item.reference;
  });
  const passing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(references, true),
  });
  assert.equal(passing.passed, true);
  for (let index = 0; index < Math.max(...pack.cases.map((entry) => fixtures[entry.id].failing.length)); index++) {
    const replies = pack.cases.map((entry) => {
      const list = fixtures[entry.id].failing;
      return list[Math.min(index, list.length - 1)].reply;
    });
    const failing = await run(pack, profile, defaults, {
      execute: true,
      allowModels: true,
      fetch: provider(replies, true),
    });
    assert.equal(
      failing.results.every((result) => result.status === 'failed'),
      true,
    );
    for (let i = 0; i < pack.cases.length; i++) {
      const list = fixtures[pack.cases[i].id].failing;
      const check = list[Math.min(index, list.length - 1)].check;
      const failed = String(failing.results[i].reason).replace('Rubric checks failed: ', '').split(', ');
      assert.ok(failed.includes(check), `${pack.cases[i].id}[${index}]: ${failed.join(', ')}`);
    }
  }
});

test('code-review pack grades seeded-defect diffs in both splits and rejects missed, noisy and whole-file sweeping findings', async () => {
  const pack = load('examples/code-review-v1.json');
  const fixtures = JSON.parse(readFileSync('test/fixtures/code-review-v1.json', 'utf8')) as Record<
    string,
    {
      passing: { findings: unknown[] };
      missed: { findings: unknown[]; check: string };
      noisy: { findings: unknown[]; check: string };
      sweeping: { findings: unknown[]; check: string };
    }
  >;
  assert.ok(pack.cases.length >= 6);
  assert.deepEqual(new Set(pack.cases.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  assert.equal(
    pack.cases.every(
      (entry) =>
        entry.layer === 'model' &&
        entry.area === 'code-review' &&
        entry.expected?.kind === 'defects' &&
        entry.responseFormat === 'json' &&
        entry.capabilities.includes('defect-detection'),
    ),
    true,
  );
  const passingAnswers = pack.cases.map((entry) => {
    const item = fixtures[entry.id];
    assert.ok(item?.passing && item?.missed && item?.noisy && item?.sweeping, entry.id);
    return item.passing;
  });
  const passing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(passingAnswers),
  });
  assert.equal(passing.passed, true);

  for (const variant of ['missed', 'noisy', 'sweeping'] as const) {
    const replies = pack.cases.map((entry) => ({ findings: fixtures[entry.id][variant].findings }));
    const failing = await run(pack, profile, defaults, {
      execute: true,
      allowModels: true,
      fetch: provider(replies),
    });
    assert.equal(
      failing.results.every((result) => result.status === 'failed'),
      true,
      variant,
    );
    for (let i = 0; i < pack.cases.length; i++) {
      const check = fixtures[pack.cases[i].id][variant].check;
      const failed = String(failing.results[i].reason).replace('Defect checks failed: ', '').split(', ');
      assert.ok(failed.includes(check), `${pack.cases[i].id}[${variant}]: ${failed.join(', ')}`);
    }
  }
});

test('code-review pack cannot be passed by vague, whole-file or every-line findings', () => {
  const pack = load('examples/code-review-v1.json');
  const categories = ['security', 'logic', 'concurrency', 'resource'];
  for (const entry of pack.cases) {
    const expectation = entry.expected?.value as DefectExpectation;
    const prompt = String(entry.messages?.at(-1)?.content);
    const excerpts = new Map<string, number[]>();
    let file = '';
    for (const line of prompt.split('\n')) {
      const header = /^File: (\S+)$/.exec(line);
      if (header) excerpts.set((file = header[1]), []);
      const numbered = /^(\d+):( |$)/.exec(line);
      if (numbered && file) excerpts.get(file)?.push(Number(numbered[1]));
    }
    const ranges = new Map(
      [...excerpts].map(([name, numbers]) => [name, [numbers[0], numbers.at(-1) as number] as const]),
    );
    for (const [name, numbers] of excerpts) {
      // Consecutive numbering and more than two 10-line findings per excerpt, so tiling it costs a false positive.
      assert.ok(
        numbers.every((value, i) => i === 0 || value === numbers[i - 1] + 1),
        `${entry.id} ${name}`,
      );
      assert.ok(numbers.length > 20, `${entry.id} ${name}: ${numbers.length} lines`);
    }
    for (const defect of expectation.defects) {
      const range = ranges.get(defect.file);
      assert.ok(range && defect.lines[0] >= range[0] && defect.lines[1] <= range[1], `${entry.id} ${defect.id}`);
    }
    const attempts: Record<string, { file: string; lines: [number, number]; category: string }[]> = {
      everyLineEveryCategory: [...ranges].flatMap(([name, [first, last]]) =>
        Array.from({ length: last - first + 1 }, (_, i) =>
          categories.map((category) => ({ file: name, lines: [first + i, first + i] as [number, number], category })),
        ).flat(),
      ),
    };
    // Whole excerpt as 10-line findings in each seeded defect's own category, at every offset.
    for (let offset = 0; offset < 10; offset++)
      attempts[`tiled+${offset}`] = expectation.defects.flatMap((defect) => {
        const [first, last] = ranges.get(defect.file) as readonly [number, number];
        const tiles: { file: string; lines: [number, number]; category: string }[] = [];
        for (let start = first - offset; start <= last; start += 10)
          tiles.push({ file: defect.file, lines: [Math.max(first, start), start + 9], category: defect.category });
        return tiles;
      });
    for (const [name, findings] of Object.entries(attempts))
      assert.equal(gradeDefects({ findings }, expectation).passed, false, `${entry.id} ${name}`);
  }
});

test('aero-design pack covers fixed-wing and solar numeric cases plus NACA rib geometry in both splits', async () => {
  const pack = load('examples/aero-design-v1.json');
  const numericCases = pack.cases.filter((entry) => entry.layer === 'model');
  const geometryCases = pack.cases.filter((entry) => entry.layer === 'coding');
  assert.equal(numericCases.length, 12);
  assert.equal(geometryCases.length, 3);
  assert.deepEqual(new Set(pack.cases.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  assert.equal(
    numericCases.every(
      (entry) =>
        entry.area === 'math' &&
        entry.expected?.kind === 'numeric' &&
        entry.responseFormat === 'json' &&
        entry.capabilities.includes('structured-output'),
    ),
    true,
  );
  assert.equal(
    geometryCases.every(
      (entry) =>
        entry.area === 'cad-3d' &&
        entry.runner === 'cad-3d-reference' &&
        entry.requirements?.includes('coding-sandbox'),
    ),
    true,
  );
  const fixtures = JSON.parse(readFileSync('test/fixtures/aero-design-v1/numeric.json', 'utf8')) as Record<
    string,
    { passing: { answer: Record<string, number> }; failing: { answer: Record<string, number> } }
  >;
  const numericPack = validatePack({ ...pack, cases: numericCases });
  const passing = await run(numericPack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(numericCases.map((entry) => fixtures[entry.id].passing)),
  });
  assert.equal(passing.passed, true);
  const failing = await run(numericPack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(numericCases.map((entry) => fixtures[entry.id].failing)),
  });
  assert.equal(
    failing.results.every((result) => result.status === 'failed'),
    true,
  );
});

const exactFixturePack = async (packPath: string, fixturePath: string, area: string) => {
  const pack = load(packPath);
  const fixtures = JSON.parse(readFileSync(fixturePath, 'utf8')) as Record<
    string,
    { language: 'it' | 'en'; passing: unknown; wrong: unknown }
  >;
  assert.deepEqual(Object.keys(fixtures).sort(), pack.cases.map((entry) => entry.id).sort());
  assert.deepEqual(new Set(pack.cases.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  assert.equal(
    pack.cases.every(
      (entry) =>
        entry.area === area &&
        entry.layer === 'model' &&
        entry.expected?.kind === 'json' &&
        entry.responseFormat === 'json',
    ),
    true,
  );
  const italian = pack.cases.filter((entry) => fixtures[entry.id]!.language === 'it').length;
  assert.ok(italian * 2 >= pack.cases.length - 1 && italian * 2 <= pack.cases.length + 1, 'about half Italian');
  const passing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(pack.cases.map((entry) => fixtures[entry.id]!.passing)),
  });
  assert.equal(passing.passed, true);
  const failing = await run(pack, profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: provider(pack.cases.map((entry) => fixtures[entry.id]!.wrong)),
  });
  assert.deepEqual(
    failing.results.filter((result) => result.status !== 'failed').map((result) => result.id),
    [],
  );
  return pack;
};

test('scheduling-time pack grades exact date and time answers in both splits with passing and wrong fixtures', async () => {
  const pack = await exactFixturePack(
    'examples/scheduling-time-v1.json',
    'test/fixtures/scheduling-time-v1.json',
    'scheduling-time',
  );
  const kind = (id: string) => id.replace(/-(regression|holdout)$/, '');
  const kinds = new Set(pack.cases.map((entry) => kind(entry.id)));
  for (const name of kinds)
    assert.deepEqual(
      new Set(pack.cases.filter((entry) => kind(entry.id) === name).map((entry) => entry.split)),
      new Set(['regression', 'holdout']),
      name,
    );
  assert.ok(kinds.has('rome-summer-time'));
});

test('estimation pack grades evidence-based figures and declines on missing ones, with passing and wrong fixtures', async () => {
  const pack = await exactFixturePack('examples/estimation-v1.json', 'test/fixtures/estimation-v1.json', 'estimation');
  const declines = pack.cases.filter(
    (entry) => (entry.expected as { value: { answer: unknown } }).value.answer === null,
  );
  assert.deepEqual(new Set(declines.map((entry) => entry.split)), new Set(['regression', 'holdout']));
  for (const entry of declines)
    assert.deepEqual((entry.expected as { value: unknown }).value, { answer: null, reason: 'missing' });
});

test('research pack grades the value and the cited source ids exactly, with passing and wrong fixtures', async () => {
  const pack = await exactFixturePack('examples/research-v1.json', 'test/fixtures/research-v1.json', 'research');
  const fixtures = JSON.parse(readFileSync('test/fixtures/research-v1.json', 'utf8')) as Record<
    string,
    { passing: { answer: unknown; sources: string[] }; wrong: { answer: unknown; sources: string[] } }
  >;
  assert.ok(
    Object.values(fixtures).some(
      (entry) => entry.wrong.answer === entry.passing.answer && entry.passing.answer !== null,
    ),
    'a right answer with wrong source ids fails',
  );
  for (const kind of ['two-source', 'newest-wins', 'unanswerable'])
    assert.deepEqual(
      new Set(pack.cases.filter((entry) => entry.id.startsWith(kind)).map((entry) => entry.split)),
      new Set(['regression', 'holdout']),
      kind,
    );
  for (const entry of pack.cases.filter((item) => item.id.startsWith('unanswerable')))
    assert.deepEqual((entry.expected as { value: unknown }).value, { answer: null, sources: [] });
});

test('search-memory pack asks over one invented corpus and scores answers, declines and conflicts in both languages', async () => {
  const pack = await exactFixturePack(
    'examples/search-memory-v1.json',
    'test/fixtures/search-memory-v1.json',
    'conversation-memory',
  );
  const corpus = JSON.parse(readFileSync('examples/search-memory-v1/corpus.json', 'utf8')) as {
    id: string;
    kind: string;
    date: string;
    text: string;
  }[];
  assert.deepEqual(new Set(corpus.map((item) => item.kind)), new Set(['document', 'fact', 'episode']));
  for (const entry of pack.cases)
    for (const item of corpus)
      assert.ok(
        entry.messages!.at(-1)!.content.includes(`[${item.id}] (${item.kind}, ${item.date}) ${item.text}`),
        `${entry.id} carries ${item.id}`,
      );
  const answer = (entry: Pack['cases'][number]) => (entry.expected!.value as { answer: unknown }).answer;
  for (const kind of ['UNKNOWN', 'CONFLICT'])
    assert.deepEqual(
      new Set(pack.cases.filter((entry) => answer(entry) === kind).map((entry) => entry.split)),
      new Set(['regression', 'holdout']),
      kind,
    );
  const fixtures = JSON.parse(readFileSync('test/fixtures/search-memory-v1.json', 'utf8')) as Record<
    string,
    { passing: unknown; wrong: unknown }
  >;
  const scores = new Set<string>();
  for (const entry of pack.cases) {
    assert.equal(scoreSearchMemory(entry.expected!.value, fixtures[entry.id]!.passing), 'correct', entry.id);
    const score = scoreSearchMemory(entry.expected!.value, fixtures[entry.id]!.wrong);
    assert.notEqual(score, 'correct', entry.id);
    scores.add(score);
  }
  assert.deepEqual(scores, new Set(['wrong', 'declined', 'conflict']));
});

// F-035-T05: the vision-v1 pack validates, its runner sends each image to a loopback Ollama model with the profile's
// sampling settings, refuses a changed image before any call and names a runtime without images.
const reference = (expected: { kind: string; value: Record<string, unknown> }): string =>
  expected.kind === 'ocr'
    ? String(expected.value.text)
    : expected.kind === 'checklist'
      ? JSON.stringify(
          Object.fromEntries(
            Object.entries(expected.value.items as Record<string, boolean>).map(([k, v]) => [k, v ? 'yes' : 'no']),
          ),
        )
      : JSON.stringify(expected.value.expected);
const visionCalls = (status = 200) => {
  const bodies: Record<string, unknown>[] = [];
  const pack = load('examples/vision-v1.json');
  let answer = 0;
  const fetch = (async (input: unknown, init?: RequestInit) => {
    const path = new URL(String(input)).pathname;
    if (path === '/api/chat') {
      bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      if (status !== 200) return new Response('{}', { status });
      return new Response(
        JSON.stringify({
          model: profile.model,
          message: { content: reference(pack.cases[answer++]!.expected as never) },
          done: true,
          eval_count: 4,
          done_reason: 'stop',
        }),
      );
    }
    return provider([])(input as string);
  }) as typeof globalThis.fetch;
  return { bodies, fetch, pack };
};

test('the vision-v1 pack validates and its runner sends each image to the model (F-035-T05)', async () => {
  const { bodies, fetch, pack } = visionCalls();
  assert.equal(pack.id, 'vision');
  const report = await run(pack, profile, defaults, { execute: true, allowModels: true, fetch });
  assert.equal(report.passed, true, JSON.stringify(report.results.filter((r) => r.status !== 'passed')));
  assert.equal(bodies.length, pack.cases.length);
  for (const [at, body] of bodies.entries()) {
    const image = pack.cases[at]!.messages![0]!.images![0]!;
    const message = (body.messages as { content: string; images: string[] }[])[0]!;
    assert.equal(message.content, pack.cases[at]!.messages![0]!.content);
    assert.deepEqual(message.images, [readFileSync('examples/' + image.path).toString('base64')]);
    assert.deepEqual(body.options, { num_ctx: 32768, num_predict: 64, temperature: 0, seed: 7 });
  }
});

test('a vision case whose image changed is refused before any call; a runtime without images is named', async () => {
  const { bodies, fetch, pack } = visionCalls();
  const one = pack.cases[0]!;
  const changed = validatePack({
    ...pack,
    cases: [
      {
        ...one,
        messages: [
          { ...one.messages![0]!, images: [{ path: one.messages![0]!.images![0]!.path, sha256: 'f'.repeat(64) }] },
        ],
      },
    ],
  });
  const refused = await run(changed, profile, defaults, { execute: true, allowModels: true, fetch });
  assert.equal(refused.results[0]!.status, 'error');
  assert.equal(refused.results[0]!.reason, 'Image hash mismatch');
  assert.equal(bodies.length, 0);
  const rejecting = visionCalls(400);
  const named = await run(validatePack({ ...pack, cases: [one] }), profile, defaults, {
    execute: true,
    allowModels: true,
    fetch: rejecting.fetch,
  });
  assert.equal(named.results[0]!.status, 'error');
  assert.equal(named.results[0]!.reason, 'Runtime does not support images');
});

test('message images are validated: user only, at most 4, a png under vision-v1/images and a sha256', () => {
  const pack = JSON.parse(readFileSync('examples/vision-v1.json', 'utf8')) as Pack;
  const one = pack.cases[0]!;
  const good = one.messages![0]!.images![0]!;
  const withImages = (message: Record<string, unknown>) =>
    validatePack({ ...pack, cases: [{ ...one, messages: [{ ...one.messages![0]!, ...message }] }] });
  assert.doesNotThrow(() => withImages({}));
  for (const images of [
    [],
    [good, good, good, good, good],
    [{ ...good, path: 'vision-v1/images/../../smoke-v1.json' }],
    [{ ...good, path: '/etc/passwd.png' }],
    [{ ...good, path: 'cad-3d-v1/images/a.png' }],
    [{ ...good, path: 'vision-v1/images/a.jpg' }],
    [{ ...good, sha256: 'F'.repeat(64) }],
    [{ ...good, extra: 1 }],
    'vision-v1/images/a.png',
  ])
    assert.throws(() => withImages({ images }), /Invalid message image/, JSON.stringify(images));
  assert.throws(() => withImages({ role: 'system' }), /Invalid message image/);
});

test('an OpenAI-compatible runtime receives the image as a data URL beside the text', () => {
  const message = load('examples/vision-v1.json').cases[0]!.messages![0]!;
  const bytes = readFileSync('examples/' + message.images![0]!.path).toString('base64');
  assert.deepEqual(imageMessages([message], 'openai'), [
    {
      role: 'user',
      content: [
        { type: 'text', text: message.content },
        { type: 'image_url', image_url: { url: 'data:image/png;base64,' + bytes } },
      ],
    },
  ]);
});
