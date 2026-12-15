// F-038-T03: the mesh-generation reference runner. Runtime A (docs/decisions/mesh-generation.md): TRELLIS.2 through the
// local ComfyUI on loopback. A fake ComfyUI and a fake Ollama stand in; no generator, model or ComfyUI runs in CI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { boxTriangles, glb, inputPng } from './fixtures/mesh-generation-v1/meshes.mjs';

const runnerPath = resolve('examples/mesh-generation-v1/runner.mjs');
const workflowPath = resolve('test/fixtures/mesh-generation-v1/workflow.json');
const sha256 = (data: Buffer) => createHash('sha256').update(data).digest('hex');
const tempDir = (name: string) => mkdtempSync(join(realpathSync(tmpdir()), name));
const input = inputPng(64, 128);

async function listen(server: Server) {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  return 'http://127.0.0.1:' + (server.address() as { port: number }).port;
}
// A fake ComfyUI: an image-to-3D prompt returns `mesh` as a GLB; a text-to-image prompt (the F-021 workflow) returns
// the input PNG. It records every call in order.
async function fakeComfy(mesh: Buffer, { fail = false } = {}) {
  const calls: { path: string; body: Buffer }[] = [];
  const kinds = new Map<string, 'mesh' | 'image'>();
  const server = createServer((request, response) => {
    const parts: Buffer[] = [];
    request.on('data', (part) => parts.push(part));
    request.on('end', () => {
      const url = new URL(String(request.url), 'http://fake');
      const body = Buffer.concat(parts);
      calls.push({ path: url.pathname, body });
      const json = (value: unknown) => response.end(JSON.stringify(value));
      if (url.pathname === '/system_stats')
        return json({ system: { comfyui_version: '0.9.9' }, devices: [{ type: 'mps' }] });
      if (url.pathname.startsWith('/models/')) {
        const folder = url.pathname.slice('/models/'.length);
        const files = JSON.parse(readFileSync('examples/image-generation-v1/models.json', 'utf8')).files;
        return json(files.filter((f: { folder: string }) => f.folder === folder).map((f: { name: string }) => f.name));
      }
      if (url.pathname === '/upload/image') return json({ name: 'gauntlet-input.png', subfolder: '', type: 'input' });
      if (url.pathname === '/prompt') {
        const graph = JSON.parse(String(body)).prompt;
        const id = 'p' + kinds.size;
        kinds.set(id, JSON.stringify(graph).includes('FixtureImageTo3D') ? 'mesh' : 'image');
        return json({ prompt_id: id });
      }
      const history = /^\/history\/(.+)$/.exec(url.pathname)?.[1];
      if (history) {
        if (fail)
          return json({
            [history]: {
              status: {
                status_str: 'error',
                completed: false,
                messages: [['execution_error', { node_type: 'FixtureImageTo3D', exception_message: 'out of memory' }]],
              },
              outputs: {},
            },
          });
        const outputs =
          kinds.get(history) === 'mesh'
            ? { '3': { '3d': [{ filename: history + '.glb', subfolder: '3d', type: 'output' }] } }
            : { '13': { images: [{ filename: history + '.png', subfolder: '', type: 'temp' }] } };
        return json({ [history]: { status: { status_str: 'success', completed: true }, outputs } });
      }
      if (url.pathname === '/view')
        return response.end(url.searchParams.get('filename')!.endsWith('.glb') ? mesh : input);
      if (url.pathname === '/free') return json({});
      response.statusCode = 404;
      response.end();
    });
  });
  return { server, endpoint: await listen(server), calls };
}
async function fakeOllama() {
  const server = createServer((_request, response) => response.end(JSON.stringify({ models: [] })));
  return { server, endpoint: await listen(server) };
}
function spawnAsync(args: string[]) {
  return new Promise<{ status: number | null; stderr: string }>((done) => {
    const child = spawn(process.execPath, args);
    let stderr = '';
    child.stderr.on('data', (part) => (stderr += part));
    child.on('close', (status) => done({ status, stderr }));
  });
}
const taskOf = (inputField: Record<string, unknown>) => ({
  schemaVersion: 1,
  input: inputField,
  seed: 11,
  budget: { maxTriangles: 500, maxBytes: 65536 },
  texture: true,
  closed: true,
  proportions: { size: [1, 2, 1], tolerance: 0.15 },
  silhouette: { minIoU: 0.7 },
  checklist: [{ id: 'box-shape', question: 'Is the object a box?', expect: 'yes' }],
});
async function runOnce(
  mesh: Buffer,
  task: Record<string, unknown>,
  options: { fail?: boolean; workflow?: string } = {},
) {
  const comfy = await fakeComfy(mesh, options);
  const ollama = await fakeOllama();
  const dir = tempDir('mesh-runner-');
  const out = tempDir('mesh-runner-out-');
  mkdirSync(join(dir, 'tasks'));
  mkdirSync(join(dir, 'images'));
  writeFileSync(join(dir, 'images', 'tall-box.png'), input);
  writeFileSync(join(dir, 'tasks', 'tall-box-regression.json'), JSON.stringify(task));
  const write = (name: string, value: unknown) => {
    writeFileSync(join(dir, name), JSON.stringify(value));
    return join(dir, name);
  };
  try {
    const child = await spawnAsync([
      runnerPath,
      join(dir, 'report.json'),
      write('configuration.json', {
        ...JSON.parse(readFileSync('examples/profiles/trellis2-4b-comfyui.json', 'utf8')),
        endpoint: comfy.endpoint,
      }),
      write('budget.json', { timeoutMs: 30000, outputTokens: 1, maxBytes: 1048576 }),
      write('case.json', { id: 'tall-box-regression', runner: 'mesh-generation-reference' }),
      '--tasks=' + join(dir, 'tasks'),
      '--images=' + join(dir, 'images'),
      '--workflow=' + (options.workflow ?? workflowPath),
      '--out=' + out,
      '--ollama=' + ollama.endpoint,
      '--poll-ms=10',
    ]);
    const report = existsSync(join(dir, 'report.json'))
      ? JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'))
      : null;
    const folder = join(out, 'tall-box-regression');
    const records = existsSync(folder)
      ? readdirSync(folder)
          .filter((name) => name.endsWith('.json'))
          .map((name) => JSON.parse(readFileSync(join(folder, name), 'utf8')))
      : [];
    const meshes = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.glb')) : [];
    return { ...child, report, records, meshes, calls: comfy.calls };
  } finally {
    comfy.server.close();
    ollama.server.close();
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
}
const committed = taskOf({ image: 'tall-box.png', sha256: sha256(input) });

test('image to 3D: the runner uploads the input, submits the workflow with the seed, grades the GLB and records it', async () => {
  const mesh = glb(boxTriangles([1, 2, 1]));
  const result = await runOnce(mesh, committed);
  assert.equal(result.report.complete, true, result.stderr);
  assert.deepEqual(result.report.results, [{ id: 'tall-box-regression', status: 'passed', checks: 7 }]);
  assert.match(
    result.report.runtimeIdentity,
    /^comfyui-0\.9\.9\+mesh-generation-reference-v1\+fixture-image-to-3d@0\.0\.0-fixture$/,
  );
  const paths = result.calls.map((call) => call.path);
  assert.deepEqual(
    paths.filter((p) => ['/upload/image', '/prompt', '/free'].includes(p)),
    ['/upload/image', '/prompt', '/free'],
  );
  assert.ok(result.calls.find((c) => c.path === '/upload/image')!.body.includes(input));
  const graph = JSON.parse(String(result.calls.find((c) => c.path === '/prompt')!.body)).prompt;
  assert.equal(graph['1'].inputs.image, 'gauntlet-input.png');
  assert.equal(graph['2'].inputs.seed, 11);
  assert.equal(result.meshes.length, 1);
  const [record] = result.records;
  assert.deepEqual(
    [
      record.case,
      record.seed,
      record.generator,
      record.workflowSha256,
      record.meshSha256,
      record.inputSha256,
      record.grade.status,
    ],
    [
      'tall-box-regression',
      11,
      { name: 'fixture-image-to-3d', version: '0.0.0-fixture' },
      sha256(readFileSync(workflowPath)),
      sha256(mesh),
      sha256(input),
      'passed',
    ],
  );
});

test('a mesh that fails a check is a failed result naming it; a generator error is an error result', async () => {
  const open = await runOnce(glb(boxTriangles([1, 2, 1], 1, ['top'])), committed);
  assert.deepEqual(open.report.results, [{ id: 'tall-box-regression', status: 'failed', checks: 7 }]);
  assert.match(open.stderr, /closed/);
  const failed = await runOnce(glb(boxTriangles([1, 2, 1])), committed, { fail: true });
  assert.equal(failed.report.complete, false);
  assert.equal(failed.report.results[0].status, 'error');
  assert.match(failed.stderr, /out of memory/);
  assert.ok(
    failed.calls.some((c) => c.path === '/free'),
    'the generator is freed after an error',
  );
});

test('a changed input image or a missing workflow is refused before anything is submitted', async () => {
  const changed = await runOnce(
    glb(boxTriangles([1, 2, 1])),
    taskOf({ image: 'tall-box.png', sha256: 'f'.repeat(64) }),
  );
  assert.equal(changed.report.results[0].status, 'error');
  assert.match(changed.stderr, /hash/);
  assert.equal(changed.calls.filter((c) => c.path === '/prompt').length, 0);
  const missing = await runOnce(glb(boxTriangles([1, 2, 1])), committed, { workflow: '/nonexistent/workflow.json' });
  assert.equal(missing.report.results[0].status, 'error');
  assert.match(missing.stderr, /F-038-T02/);
});

test('text to 3D: the F-021 image generator makes the input first, is freed, then the mesh is made from it', async () => {
  const result = await runOnce(glb(boxTriangles([1, 2, 1])), taskOf({ prompt: 'A tall dark box on white', seed: 5 }));
  assert.equal(result.report.results[0].status, 'passed', result.stderr);
  const prompts = result.calls.filter((c) => ['/prompt', '/free', '/upload/image'].includes(c.path)).map((c) => c.path);
  assert.deepEqual(prompts, ['/prompt', '/free', '/upload/image', '/prompt', '/free']);
  const first = JSON.parse(String(result.calls.find((c) => c.path === '/prompt')!.body)).prompt;
  assert.ok(JSON.stringify(first).includes('A tall dark box on white'));
  assert.equal(result.records[0].inputSha256, sha256(input));
});
