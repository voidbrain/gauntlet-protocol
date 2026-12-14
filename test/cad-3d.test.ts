// Contract tests for the cad-3d-v1 OpenSCAD build-and-measure grader and reference runner (F-019-T02).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { defaults, run, validatePack, validateRegistry, type Profile } from '../src/index.ts';
import { containerExecutor } from '../examples/coding-v1/container-executor.mjs';
import { gradeOpenScad, measureAsciiStl, readOpenScadTask, taskHash } from '../examples/cad-3d-v1/grade.mjs';

const tasksDir = resolve('examples/cad-3d-v1/tasks');
const baseIds = ['spacer-cylinder-regression', 'l-bracket-regression', 'open-tray-holdout', 'flanged-bushing-holdout'];
const droneIds = [
  'fc-stack-plate-305-regression',
  'fc-stack-spacer-20-regression',
  'motor-mount-16x16-regression',
  'camera-mount-tilt-25-regression',
  'motor-mount-19x19-holdout',
  'camera-mount-tilt-35-holdout',
  'antenna-tube-holder-holdout',
  'battery-strap-plate-holdout',
];
const ids = [...baseIds, ...droneIds];
const task = (id: string) => join(tasksDir, id);
const fixture = (path: string) => readFileSync(join('test/fixtures/cad-3d-v1', path), 'utf8');

// Fast deterministic stand-in executor that runs test/fixtures/fake-openscad.mjs in a process group.
async function fakeExecutor({ argv, cwd }: { argv: string[]; cwd: string }) {
  try {
    const stdout = execFileSync(process.execPath, [resolve('test/fixtures/fake-openscad.mjs'), ...argv.slice(1)], {
      cwd,
      encoding: 'utf8',
      timeout: 5000,
    });
    return { code: 0, stdout, timedOut: false };
  } catch (err) {
    const e = err as { status?: number; stdout?: string };
    return { code: e.status ?? 1, stdout: String(e.stdout ?? ''), timedOut: false };
  }
}

test('cad-3d pack has model questions and OpenSCAD coding tasks in both splits', () => {
  const pack = validatePack(JSON.parse(readFileSync('examples/cad-3d-v1.json', 'utf8')));
  const coding = pack.cases.filter((c) => c.layer === 'coding');
  assert.deepEqual(
    coding.map((c) => c.id),
    ids,
  );
  assert.deepEqual(new Set(coding.map((c) => c.split)), new Set(['regression', 'holdout']));
  assert.equal(
    coding.every(
      (c) =>
        c.area === 'cad-3d' &&
        c.runner === 'cad-3d-reference' &&
        c.requirements?.includes('coding-sandbox') &&
        c.capabilities.includes('openscad'),
    ),
    true,
  );
  for (const id of ids) assert.match(taskHash(task(id)), /^[0-9a-f]{64}$/);
  assert.notEqual(taskHash(task(ids[0])), taskHash(task(ids[1])));
});

test('OpenSCAD grader passes reference models, rejects wrong dimensions, solid bounding boxes and build failures', async () => {
  for (const id of baseIds) {
    const spec = readOpenScadTask(task(id));
    const right = await gradeOpenScad({
      taskDir: task(id),
      candidate: fixture(`${id}/reference.scad`),
      execute: fakeExecutor,
    });
    assert.deepEqual([id, right.status, right.reason, right.passed], [id, 'passed', 'all-passed', 4]);
    const measured = right.measured;
    assert.ok(measured, `${id}: measured`);
    for (const key of ['sizeX', 'sizeY', 'sizeZ', 'volume'] as const) {
      assert.ok(
        Math.abs(measured[key] - spec.expected[key].target) <= spec.expected[key].tolerance + 1e-9,
        `${id}.${key}: ${measured[key]}`,
      );
    }

    const wrong = await gradeOpenScad({
      taskDir: task(id),
      candidate: fixture(`${id}/wrong.scad`),
      execute: fakeExecutor,
    });
    assert.equal(wrong.status, 'failed', id);
    assert.equal(wrong.reason, 'dimension-mismatch', id);
    assert.ok(wrong.passed < 4, id);

    // Anti-gaming: a plain solid bounding-box cube([sizeX, sizeY, sizeZ]) matches the 3 outer dimensions
    // but must fail on volume so a candidate cannot game hollow/cutout tasks by returning the bounding box.
    const box = `cube([${spec.expected.sizeX.target}, ${spec.expected.sizeY.target}, ${spec.expected.sizeZ.target}]);\n`;
    const gamed = await gradeOpenScad({
      taskDir: task(id),
      candidate: box,
      execute: fakeExecutor,
    });
    assert.equal(gamed.status, 'failed', `${id} solid bounding box must fail`);
    assert.equal(gamed.reason, 'dimension-mismatch', id);
    assert.ok(gamed.failedChecks.includes('volume'), `${id}: ${gamed.failedChecks.join(', ')}`);

    const broken = await gradeOpenScad({
      taskDir: task(id),
      candidate: fixture(`${id}/broken.scad`),
      execute: fakeExecutor,
    });
    assert.deepEqual([id, broken.status, broken.reason, broken.passed], [id, 'failed', 'build-error', 0]);
  }
});

test('OpenSCAD grader refuses unsafe file directives and forged or empty STL output', async () => {
  for (const directive of [
    'include <../../etc/passwd>\ncube([10, 10, 10]);\n',
    'use </etc/hosts>\ncube([10, 10, 10]);\n',
    'surface(file = "secret.dat");\n',
    'import("other.stl");\n',
  ]) {
    const unsafe = await gradeOpenScad({
      taskDir: task('spacer-cylinder-regression'),
      candidate: directive,
      execute: fakeExecutor,
    });
    assert.deepEqual([unsafe.status, unsafe.reason, unsafe.passed], ['failed', 'unsafe-directive', 0]);
  }
  assert.equal(measureAsciiStl('not an stl'), null);
  assert.equal(measureAsciiStl('solid empty\nendsolid empty\n'), null);
});

test('OpenSCAD container sandbox launches the pinned openscad image with read-only mount and no network', async () => {
  const log = join(mkdtempSync(join(realpathSync(tmpdir()), 'openscad-sandbox-')), 'calls.jsonl');
  process.env.FAKE_DOCKER_LOG = log;
  try {
    const graded = await gradeOpenScad({
      taskDir: task('spacer-cylinder-regression'),
      candidate: fixture('spacer-cylinder-regression/reference.scad'),
      execute: containerExecutor({ docker: resolve('test/fixtures/fake-docker.mjs'), setTimer: () => undefined }),
      timeoutMs: 1000,
      setTimer: () => undefined,
    });
    assert.equal(graded.reason, 'build-error');
    const calls = readFileSync(log, 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as string[]);
    const runArgs = calls.find((call) => call[0] === 'run')!;
    for (const flag of [
      ['--log-driver', 'none'],
      ['--network', 'none'],
    ])
      assert.ok(
        runArgs.some((arg, index) => arg === flag[0] && runArgs[index + 1] === flag[1]),
        flag.join(' '),
      );
    assert.ok(runArgs.some((arg) => arg.startsWith('type=bind,') && arg.endsWith(',readonly')));
    const image = runArgs.findIndex((arg) => arg.startsWith('openscad/openscad:2021.01@sha256:'));
    assert.ok(image > 0);
    assert.deepEqual(runArgs.slice(image + 1), [
      'timeout',
      '-s',
      'KILL',
      '1',
      'openscad',
      '-q',
      '-o',
      '-',
      '--export-format',
      'asciistl',
      'model.scad',
    ]);
  } finally {
    delete process.env.FAKE_DOCKER_LOG;
    rmSync(dirname(log), { recursive: true, force: true });
  }
});

const profile = (endpoint: string): Profile => ({
  schemaVersion: 1,
  id: 'cad-3d-runner-fixture',
  model: 'fixture:1b',
  quantization: 'Q4_K_M',
  endpoint,
  context: 8192,
  maxOutputTokens: 1024,
  temperature: 0,
  topP: null,
  topK: null,
  seed: 7,
  think: null,
  parallel: 1,
  hardware: 'neutral',
  cache: 'neutral',
});

async function fakeModel(variant: 'reference' | 'wrong' | 'truncated', requests: string[]) {
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => (body += chunk));
    request.on('end', () => {
      const send = (value: unknown) => response.end(JSON.stringify(value));
      if (request.url === '/api/version') return send({ version: 'fixture-v1' });
      if (request.url === '/api/show')
        return send({
          model_info: { 'general.file_type': 15 },
          details: { quantization_level: 'Q4_K_M' },
        });
      if (request.url === '/api/tags')
        return send({ models: [{ name: 'fixture:1b', size: 1024, digest: 'b'.repeat(64) }] });
      requests.push(body);
      const prompt = (JSON.parse(body).messages as { content: string }[]).map((m) => m.content).join('\n');
      const id = ids.find((caseId) => prompt.includes(readOpenScadTask(task(caseId)).prompt));
      if (id) {
        const code = fixture(`${String(id)}/${variant === 'truncated' ? 'reference' : variant}.scad`);
        return send({
          model: 'fixture:1b',
          message: { role: 'assistant', content: 'Here is the OpenSCAD model.\n\n```openscad\n' + code + '```\n' },
          done: true,
          done_reason: variant === 'truncated' ? 'length' : 'stop',
          eval_count: 35,
        });
      }
      const fullPack = validatePack(JSON.parse(readFileSync('examples/cad-3d-v1.json', 'utf8')));
      const modelCase = fullPack.cases.find(
        (c) => c.layer === 'model' && c.messages?.some((m) => prompt.includes(m.content)),
      );
      send({
        model: 'fixture:1b',
        message: { role: 'assistant', content: JSON.stringify(modelCase?.expected?.value ?? {}) },
        done: true,
        done_reason: 'stop',
        eval_count: 15,
      });
    });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const address = server.address() as { port: number };
  return { server, endpoint: 'http://127.0.0.1:' + address.port };
}

const registry = validateRegistry(
  {
    schemaVersion: 1,
    runners: {
      'cad-3d-reference': {
        command: process.execPath,
        args: [
          resolve('examples/cad-3d-v1/runner.mjs'),
          '{report}',
          '{configuration}',
          '{budget}',
          '{case}',
          '--openscad=' + resolve('test/fixtures/fake-openscad.mjs'),
        ],
        cwd: process.cwd(),
        layers: ['coding'],
        allowModels: true,
      },
    },
  },
  process.cwd(),
);

test('cad-3d reference runner asks the model, renders and grades each OpenSCAD task', async () => {
  const full = validatePack(JSON.parse(readFileSync('examples/cad-3d-v1.json', 'utf8')));
  const codingOnly = validatePack({ ...full, cases: full.cases.filter((c) => c.layer === 'coding') });
  const limits = { ...defaults, caseMs: 120000, suiteMs: 600000 };
  for (const [variant, expected] of [
    ['reference', true],
    ['wrong', false],
  ] as const) {
    const requests: string[] = [];
    const { server, endpoint } = await fakeModel(variant, requests);
    try {
      const report = await run(codingOnly, profile(endpoint), limits, {
        execute: true,
        allowModels: true,
        registry,
      });
      assert.equal(report.passed, expected, variant);
      assert.deepEqual(
        report.results.map((r) => r.status),
        codingOnly.cases.map(() => (expected ? 'passed' : 'failed')),
        variant,
      );
      assert.equal(requests.length, codingOnly.cases.length);
      for (const body of requests) assert.doesNotMatch(body, /"tolerance"|"volume"/);
    } finally {
      server.close();
    }
  }
});

// F-083: a failed case says why (grader reason and failed check names), never the candidate source.
test('F-083: a failed cad-3d case names its grader reason and failed checks in the report', async () => {
  const full = validatePack(JSON.parse(readFileSync('examples/cad-3d-v1.json', 'utf8')));
  const codingOnly = validatePack({ ...full, cases: full.cases.filter((c) => c.layer === 'coding') });
  const limits = { ...defaults, caseMs: 120000, suiteMs: 600000 };
  for (const [variant, pattern] of [
    ['wrong', /^Adapter checks failed: (dimension-mismatch|build-error): [a-zA-Z0-9:-]+(, [a-zA-Z0-9:-]+)*$/],
    ['truncated', /^Adapter checks failed: truncated-reply: truncated$/],
  ] as const) {
    const { server, endpoint } = await fakeModel(variant, []);
    try {
      const report = await run(codingOnly, profile(endpoint), limits, { execute: true, allowModels: true, registry });
      for (const r of report.results) {
        assert.equal(r.status, 'failed', r.id);
        assert.match(String(r.reason), pattern, r.id);
        assert.doesNotMatch(String(r.reason), /cube|cylinder|difference|\(/, r.id);
      }
    } finally {
      server.close();
    }
  }
});

test('cad-3d reference runner reports a missing container engine as an error naming the fix, before asking the model', async () => {
  const full = validatePack(JSON.parse(readFileSync('examples/cad-3d-v1.json', 'utf8')));
  const codingOnly = validatePack({ ...full, cases: full.cases.filter((c) => c.layer === 'coding') });
  const noEngine = validateRegistry(
    {
      schemaVersion: 1,
      runners: {
        'cad-3d-reference': {
          command: process.execPath,
          args: [
            resolve('examples/cad-3d-v1/runner.mjs'),
            '{report}',
            '{configuration}',
            '{budget}',
            '{case}',
            '--docker=' + resolve('test/fixtures/no-docker.mjs'),
          ],
          cwd: process.cwd(),
          layers: ['coding'],
          allowModels: true,
        },
      },
    },
    process.cwd(),
  );
  const requests: string[] = [];
  const { server, endpoint } = await fakeModel('reference', requests);
  try {
    const report = await run(codingOnly, profile(endpoint), defaults, {
      execute: true,
      allowModels: true,
      registry: noEngine,
    });
    assert.equal(report.passed, false);
    // The first critical error stops the run; the rest are not run.
    assert.equal(report.results[0].status, 'error');
    // Run directly to read the runner's own report and the fix it names on stderr.
    const dir = mkdtempSync(join(realpathSync(tmpdir()), 'cad-3d-no-engine-'));
    try {
      const write = (name: string, value: unknown) => {
        writeFileSync(join(dir, name), JSON.stringify(value));
        return join(dir, name);
      };
      const child = spawnSync(
        process.execPath,
        [
          resolve('examples/cad-3d-v1/runner.mjs'),
          join(dir, 'report.json'),
          write('configuration.json', profile(endpoint)),
          write('budget.json', { timeoutMs: 60000 }),
          write('case.json', codingOnly.cases[0]),
          '--docker=' + resolve('test/fixtures/no-docker.mjs'),
        ],
        { encoding: 'utf8' },
      );
      assert.equal(child.status, 0);
      assert.match(child.stderr, /start Docker Desktop or colima/);
      const own = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'));
      assert.deepEqual([own.complete, own.results[0].status], [false, 'error']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    assert.ok(report.results.slice(1).every((r) => r.status === 'not-run'));
    assert.equal(requests.length, 0);
  } finally {
    server.close();
  }
});

// B-005: an engine client that cannot start is an executor error, never a graded build failure.
test('OpenSCAD grader reports an engine client that fails to start as an error, not a build failure', async () => {
  const execute = containerExecutor({
    docker: resolve('test/fixtures/fake-docker.mjs'),
    spawnProcess: (_command: string, args: string[], options: object) =>
      spawn(resolve('test/fixtures/missing-engine-client'), args, options),
  });
  const graded = await gradeOpenScad({
    taskDir: task('spacer-cylinder-regression'),
    candidate: fixture('spacer-cylinder-regression/reference.scad'),
    execute,
    timeoutMs: 1000,
    setTimer: () => undefined,
  });
  assert.deepEqual([graded.status, graded.reason, graded.passed], ['error', 'executor-error', 0]);
  assert.match(String(graded.message), /container engine failed/);
});

// B-008: mixed model + cad-3d-reference pack must not fail on direct-vs-runner runtimeIdentity mismatch.
test('B-008: full cad-3d pack runs model questions and OpenSCAD coding tasks together without adapter runtime error', async () => {
  const full = validatePack(JSON.parse(readFileSync('examples/cad-3d-v1.json', 'utf8')));
  const limits = { ...defaults, caseMs: 120000, suiteMs: 600000 };
  const requests: string[] = [];
  const { server, endpoint } = await fakeModel('reference', requests);
  try {
    const report = await run(full, profile(endpoint), limits, {
      execute: true,
      allowModels: true,
      registry,
    });
    assert.equal(report.passed, true, JSON.stringify(report.results));
    assert.equal(report.complete, true);
    assert.equal(report.results.length, full.cases.length);
    assert.ok(report.results.every((r) => r.status === 'passed'));
  } finally {
    server.close();
  }
});

// B-008: a missing or unpullable OpenSCAD image is named in the report before the model is asked.
test('B-008: unpullable OpenSCAD image is reported in report.results[0].reason before asking the model', async () => {
  const full = validatePack(JSON.parse(readFileSync('examples/cad-3d-v1.json', 'utf8')));
  const codingOnly = validatePack({ ...full, cases: full.cases.filter((c) => c.layer === 'coding') });
  const failingPull = validateRegistry(
    {
      schemaVersion: 1,
      runners: {
        'cad-3d-reference': {
          command: process.execPath,
          args: [
            resolve('examples/cad-3d-v1/runner.mjs'),
            '{report}',
            '{configuration}',
            '{budget}',
            '{case}',
            '--docker=' + resolve('test/fixtures/failing-pull-docker.mjs'),
          ],
          cwd: process.cwd(),
          layers: ['coding'],
          allowModels: true,
        },
      },
    },
    process.cwd(),
  );
  const requests: string[] = [];
  const { server, endpoint } = await fakeModel('reference', requests);
  try {
    const report = await run(codingOnly, profile(endpoint), defaults, {
      execute: true,
      allowModels: true,
      registry: failingPull,
    });
    assert.equal(report.passed, false);
    assert.equal(report.results[0].status, 'error');
    assert.match(String(report.results[0].reason), /OpenSCAD image unavailable/i);
    assert.equal(requests.length, 0);
  } finally {
    server.close();
  }
});

// F-037-T02: failing-first contract tests for small-drone component cases and geometric grader checks.
test('F-037: drone-part cases pass reference models and reject hole offset, diameter, tilt angle, slot, open-mesh and thin-wall defects', async () => {
  const pack = validatePack(JSON.parse(readFileSync('examples/cad-3d-v1.json', 'utf8')));
  assert.equal(pack.version, '1.1.0');
  const droneCases = pack.cases.filter((c) => droneIds.includes(c.id));
  assert.equal(droneCases.length, 8);
  assert.equal(droneCases.filter((c) => c.split === 'regression').length, 4);
  assert.equal(droneCases.filter((c) => c.split === 'holdout').length, 4);
  const italianCount = droneIds.filter((id) =>
    /\b(Modella|diametro|pareti|solido)\b/i.test(readOpenScadTask(task(id)).prompt),
  ).length;
  assert.equal(italianCount, 4);

  for (const id of droneIds) {
    const spec = readOpenScadTask(task(id));
    const right = await gradeOpenScad({
      taskDir: task(id),
      candidate: fixture(`${id}/reference.scad`),
      execute: fakeExecutor,
    });
    assert.deepEqual(
      [id, right.status, right.reason, right.failedChecks],
      [id, 'passed', 'all-passed', []],
      `${id} reference should pass`,
    );
    assert.ok(right.checks > 4, `${id} should run geometric checks beyond box+volume`);

    const wrong = await gradeOpenScad({
      taskDir: task(id),
      candidate: fixture(`${id}/wrong.scad`),
      execute: fakeExecutor,
    });
    assert.equal(wrong.status, 'failed', `${id} wrong fixture must fail`);
    assert.ok(wrong.failedChecks.length > 0, `${id} wrong fixture must name failed checks`);

    const box = `cube([${spec.expected.sizeX.target}, ${spec.expected.sizeY.target}, ${spec.expected.sizeZ.target}]);\n`;
    const gamed = await gradeOpenScad({ taskDir: task(id), candidate: box, execute: fakeExecutor });
    assert.equal(gamed.status, 'failed', `${id} solid bounding box must fail`);

    const broken = await gradeOpenScad({
      taskDir: task(id),
      candidate: fixture(`${id}/broken.scad`),
      execute: fakeExecutor,
    });
    assert.deepEqual([id, broken.status, broken.reason, broken.passed], [id, 'failed', 'build-error', 0]);
  }

  // Specific geometric failure assertions:
  const shiftedHole = await gradeOpenScad({
    taskDir: task('fc-stack-plate-305-regression'),
    candidate: fixture('fc-stack-plate-305-regression/wrong.scad'),
    execute: fakeExecutor,
  });
  assert.ok(
    shiftedHole.failedChecks.some((c) => c.startsWith('hole:m3-fl:')),
    `expected shifted hole failure, got ${shiftedHole.failedChecks.join(', ')}`,
  );

  const wrongDia = await gradeOpenScad({
    taskDir: task('fc-stack-spacer-20-regression'),
    candidate: fixture('fc-stack-spacer-20-regression/wrong.scad'),
    execute: fakeExecutor,
  });
  assert.ok(
    wrongDia.failedChecks.some((c) => c.startsWith('hole:m2-fl:diameter')),
    `expected wrong hole diameter failure, got ${wrongDia.failedChecks.join(', ')}`,
  );

  const wrongTilt = await gradeOpenScad({
    taskDir: task('camera-mount-tilt-25-regression'),
    candidate: fixture('camera-mount-tilt-25-regression/wrong.scad'),
    execute: fakeExecutor,
  });
  assert.ok(
    wrongTilt.failedChecks.includes('angle:camera-tilt'),
    `expected wrong tilt angle failure, got ${wrongTilt.failedChecks.join(', ')}`,
  );

  const wrongSlot = await gradeOpenScad({
    taskDir: task('battery-strap-plate-holdout'),
    candidate: fixture('battery-strap-plate-holdout/wrong.scad'),
    execute: fakeExecutor,
  });
  assert.ok(
    wrongSlot.failedChecks.some((c) => c.startsWith('slot:strap-left')),
    `expected wrong slot failure, got ${wrongSlot.failedChecks.join(', ')}`,
  );

  const openMesh = await gradeOpenScad({
    taskDir: task('fc-stack-plate-305-regression'),
    candidate: '// drone:fc-stack-plate-305-regression:open-mesh\ncube([37, 37, 3]);\n',
    execute: fakeExecutor,
  });
  assert.equal(openMesh.status, 'failed');
  assert.ok(
    openMesh.failedChecks.includes('closedSolid'),
    `expected closedSolid failure, got ${openMesh.failedChecks.join(', ')}`,
  );

  const thinWall = await gradeOpenScad({
    taskDir: task('fc-stack-plate-305-regression'),
    candidate: '// drone:fc-stack-plate-305-regression:thin-wall\ncube([34.6, 34.6, 3]);\n',
    execute: fakeExecutor,
  });
  assert.equal(thinWall.status, 'failed');
  assert.ok(
    thinWall.failedChecks.includes('minWall'),
    `expected minWall failure, got ${thinWall.failedChecks.join(', ')}`,
  );
});
