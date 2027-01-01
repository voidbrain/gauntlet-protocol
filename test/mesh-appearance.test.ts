// F-038-T08: the appearance judge (V of the D+V grader, docs/decisions/mesh-generation.md). A mesh is software-rendered
// from the front, three-quarter and back views to PNG (deterministic bytes); only meshes that pass every deterministic
// check go to the pinned F-021 judge (examples/image-generation-v1/judge.json) with the case's fixed yes/no checklist.
// A fake Ollama stands in; no model runs here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { boxTriangles, glb, inputPng } from './fixtures/mesh-generation-v1/meshes.mjs';
import { decodePng, judgeSpec } from '../examples/image-generation-v1/grade.mjs';
import { gradeMesh, parseGlb, validateMeshTask } from '../examples/mesh-generation-v1/grade.mjs';
import { appearancePrompt, judgeMeshes, renderViews } from '../examples/mesh-generation-v1/appearance.mjs';

const sha256 = (data: Buffer) => createHash('sha256').update(data).digest('hex');
const judgePath = resolve('examples/mesh-generation-v1/judge.mjs');
const input = inputPng(64, 128);
const task = validateMeshTask({
  schemaVersion: 1,
  input: { image: 'tall-box.png', sha256: sha256(input) },
  seed: 7,
  budget: { maxTriangles: 500, maxBytes: 65536 },
  texture: true,
  closed: true,
  proportions: { size: [1, 2, 1], tolerance: 0.15 },
  silhouette: { minIoU: 0.7 },
  checklist: [
    { id: 'one-object', question: 'Do the views show one single object?', expect: 'yes' },
    { id: 'box-shape', question: 'Is the object shaped like a tall box?', expect: 'yes' },
    { id: 'sphere', question: 'Is the object a sphere?', expect: 'no' },
  ],
});
const PINNED_FRONT = '817f14debde41bf4e05d2c78ca18fa1055ac942642dc6007922a6d2a04befe05';
const right = { 'one-object': 'yes', 'box-shape': 'yes', sphere: 'no' };
const reference = glb(boxTriangles([1, 2, 1]));
const open = glb(boxTriangles([1, 2, 1], 1, ['top']));
// A tall box with a small block on its +X side: the block shows on the right from the front and on the left from the back.
const lopsided = [
  ...boxTriangles([1, 2, 1]),
  ...boxTriangles([0.5, 0.5, 0.5]).map((t) => t.map(([x, y, z]) => [x + 0.75, y, z])),
];

// The box around a decoded view's non-white pixels.
function extent(png: Buffer) {
  const { width, height, rgb } = decodePng(png);
  let first = width,
    last = -1,
    top = height,
    bottom = -1;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (rgb.subarray((y * width + x) * 3, (y * width + x) * 3 + 3).some((v: number) => v !== 255)) {
        first = Math.min(first, x);
        last = Math.max(last, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
  return { width: last + 1 - first, height: bottom + 1 - top };
}

test('front, three-quarter and back views render to PNG with deterministic bytes', () => {
  const views = renderViews(parseGlb(reference).triangles);
  assert.deepEqual(Object.keys(views), ['front', 'threeQuarter', 'back']);
  for (const png of Object.values(views) as Buffer[]) {
    const { width, height, rgb } = decodePng(png);
    assert.deepEqual([width, height], [256, 256]);
    assert.deepEqual([...rgb.subarray(0, 3)], [255, 255, 255], 'white background');
  }
  const again = renderViews(parseGlb(glb(boxTriangles([1, 2, 1]))).triangles);
  for (const name of ['front', 'threeQuarter', 'back'] as const) assert.equal(sha256(views[name]), sha256(again[name]));
  // Stored (uncompressed) deflate blocks: the bytes do not depend on the Node or zlib build.
  assert.equal(views.front.readUInt8(41), 0x78, 'zlib header');
  const idat = views.front.subarray(41, 41 + views.front.readUInt32BE(33));
  assert.equal(idat[2] & 0b110, 0, 'the first deflate block is stored');
  assert.equal(sha256(views.front), PINNED_FRONT);
  // Scale and position do not change the views.
  const moved = boxTriangles([1, 2, 1]).map((t) => t.map(([x, y, z]) => [x * 3 + 5, y * 3 - 2, z * 3]));
  assert.equal(sha256(renderViews(moved).front), sha256(views.front));
  const front = extent(views.front),
    quarter = extent(views.threeQuarter);
  assert.ok(Math.abs(front.width / front.height - 0.5) < 0.03, JSON.stringify(front));
  assert.ok(Math.abs(quarter.width / quarter.height - Math.SQRT1_2) < 0.03, JSON.stringify(quarter));
  const shades = new Set<string>();
  const { rgb } = decodePng(views.threeQuarter);
  for (let i = 0; i < rgb.length; i += 3) if (rgb[i] !== 255) shades.add(rgb.subarray(i, i + 3).join());
  assert.ok(shades.size >= 2, 'two faces seen at three quarters are shaded differently');
});

test('the back view is the front seen from behind', () => {
  const views = renderViews(lopsided);
  // Near the top only the tall box shows; the views are centred on the whole mesh, so the tall box sits left of centre
  // from the front and right of centre from the back.
  const middle = (png: Buffer) => {
    const { width, rgb } = decodePng(png);
    const dark = [...Array(width).keys()].filter((x) => rgb[(40 * width + x) * 3] !== 255);
    assert.ok(dark.length > 0);
    return dark.reduce((sum, x) => sum + x, 0) / dark.length;
  };
  assert.ok(middle(views.front) < 128 - 10, String(middle(views.front)));
  assert.ok(middle(views.back) > 128 + 10, String(middle(views.back)));
});

interface Chat {
  model: string;
  stream: boolean;
  think: boolean;
  options: { temperature: number; seed: number };
  keep_alive: number | string;
  format: { properties: Record<string, unknown> };
  messages: { content: string; images: string[] }[];
}
async function fakeJudge({
  reply = (_chat: Chat) => JSON.stringify(right),
  loaded = [] as string[],
  hang = false,
} = {}) {
  const calls: { path: string; body: string }[] = [];
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', (part) => (body += part));
    request.on('end', () => {
      calls.push({ path: String(request.url), body });
      const send = (value: unknown) => response.end(JSON.stringify(value));
      if (request.url === '/api/version') return send({ version: '0.40.16' });
      if (request.url === '/api/ps') return send({ models: loaded.map((name) => ({ name })) });
      if (request.url === '/api/tags') return send({ models: [{ name: judgeSpec.model, digest: judgeSpec.digest }] });
      if (request.url === '/api/generate') return send({ done: true, done_reason: 'unload' });
      if (request.url === '/api/chat' && hang) return;
      if (request.url === '/api/chat')
        return send({ message: { role: 'assistant', content: reply(JSON.parse(body)) }, done_reason: 'stop' });
      response.writeHead(404).end();
    });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const chats = () => calls.filter((call) => call.path === '/api/chat').map((call) => JSON.parse(call.body) as Chat);
  return { server, endpoint: 'http://127.0.0.1:' + (server.address() as { port: number }).port, calls, chats };
}

const item = (id: string, bytes: Buffer) => ({ id, task, bytes, grade: gradeMesh(bytes, task, input) });

test('only meshes that pass every deterministic check go to the pinned judge, with three views and the checklist', async () => {
  const judge = await fakeJudge({
    reply: (chat) =>
      JSON.stringify(chat.messages[0].images.length === 3 && chat.messages[0].content.includes('sphere') ? right : {}),
  });
  try {
    const items = [item('box-a', reference), item('box-open', open), item('box-b', reference)];
    assert.equal(items[1].grade.status, 'failed');
    const { identity, results } = await judgeMeshes(items, { endpoint: judge.endpoint });
    assert.deepEqual(identity, { model: 'gemma4:12b', digest: judgeSpec.digest, ollama: '0.40.16' });
    assert.deepEqual(
      results.map((r: { case: string; status: string }) => [r.case, r.status]),
      [
        ['box-a', 'passed'],
        ['box-open', 'failed'],
        ['box-b', 'passed'],
      ],
    );
    assert.deepEqual(results[1].answers, null, 'no judge call for a mesh that failed a deterministic check');
    assert.deepEqual(results[1].failures, ['closed']);
    assert.equal(results[0].meshSha256, sha256(reference));
    assert.equal(results[0].checks, items[0].grade.checks + task.checklist.length);

    const chats = judge.chats();
    assert.equal(chats.length, 2);
    const views = renderViews(parseGlb(reference).triangles);
    for (const [i, chat] of chats.entries()) {
      assert.equal(chat.model, 'gemma4:12b');
      assert.equal(chat.stream, false);
      assert.equal(chat.think, false);
      assert.deepEqual([chat.options.temperature, chat.options.seed], [0, 0]);
      assert.deepEqual(Object.keys(chat.format.properties), ['one-object', 'box-shape', 'sphere']);
      assert.deepEqual(
        chat.messages[0].images,
        [views.front, views.threeQuarter, views.back].map((png) => png.toString('base64')),
      );
      assert.equal(chat.messages[0].content, appearancePrompt(task));
      assert.match(chat.messages[0].content, /front, three-quarter and back/);
      assert.doesNotMatch(JSON.stringify(chat), /"expect"/, 'expectations are never sent to the judge');
      assert.equal(chat.keep_alive === 0, i === chats.length - 1, 'the last request unloads the judge');
    }
  } finally {
    judge.server.close();
  }
});

test('a wrong answer fails the mesh, and an unparseable answer is an error that unloads the judge', async () => {
  const wrong = await fakeJudge({ reply: () => JSON.stringify({ ...right, sphere: 'yes' }) });
  try {
    const { results } = await judgeMeshes([item('box-a', reference)], { endpoint: wrong.endpoint });
    assert.deepEqual([results[0].status, results[0].mismatches], ['failed', ['sphere']]);
  } finally {
    wrong.server.close();
  }
  const rambling = await fakeJudge({ reply: () => 'It is a box.' });
  try {
    const { results } = await judgeMeshes([item('box-a', reference)], { endpoint: rambling.endpoint });
    assert.equal(results[0].status, 'error');
    assert.match(String((results[0] as { reason?: string }).reason), /Judge answer/);
    const last = rambling.calls.filter((call) => ['/api/chat', '/api/generate'].includes(call.path)).at(-1)!;
    assert.equal(JSON.parse(last.body).keep_alive, 0);
  } finally {
    rambling.server.close();
  }
});

test('every committed case has a fixed yes/no checklist, and tasks without one are refused', () => {
  const { checklist, ...bare } = task;
  assert.ok(checklist.length);
  for (const bad of [
    bare,
    { ...task, checklist: [] },
    { ...task, checklist: [{ id: 'a', question: 'Is it red?', expect: 'maybe' }] },
    { ...task, checklist: [...task.checklist, task.checklist[0]] },
  ])
    assert.throws(() => validateMeshTask(bad), /Invalid mesh task/);
  const pack = JSON.parse(readFileSync('examples/mesh-generation-v1.json', 'utf8'));
  for (const c of pack.cases) {
    const t = validateMeshTask(JSON.parse(readFileSync(`examples/mesh-generation-v1/tasks/${c.id}.json`, 'utf8')));
    assert.ok(
      t.checklist.some((q: { expect: string }) => q.expect === 'no'),
      c.id + ' has a question answered no',
    );
  }
});

test('the judge command reads runner records, checks each mesh by its sha256 and needs --confirm-costly', async () => {
  const run = (args: string[]) =>
    new Promise<{ status: number | null; stdout: string; stderr: string }>((done) => {
      const child = spawn(process.execPath, [judgePath, ...args]);
      let stdout = '',
        stderr = '';
      child.stdout.on('data', (part) => (stdout += part));
      child.stderr.on('data', (part) => (stderr += part));
      child.on('close', (status) => done({ status, stdout, stderr }));
    });
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'mesh-judge-'));
  const tasks = join(dir, 'tasks');
  const record = (id: string, bytes: Buffer, meshSha256 = sha256(bytes)) => {
    writeFileSync(join(dir, id + '.glb'), bytes);
    const file = join(dir, id + '.json');
    const grade = gradeMesh(bytes, task, input);
    writeFileSync(
      file,
      JSON.stringify({ schemaVersion: 1, case: id, mesh: join(dir, id + '.glb'), meshSha256, grade }),
    );
    return file;
  };
  mkdirSync(tasks);
  for (const id of ['box-a', 'box-open', 'box-swapped']) writeFileSync(join(tasks, id + '.json'), JSON.stringify(task));
  const judge = await fakeJudge();
  const busy = await fakeJudge({ loaded: ['qwen3-coder:30b'] });
  try {
    const records = [record('box-a', reference), record('box-open', open)];
    const unconfirmed = await run(['--ollama=' + judge.endpoint, '--tasks=' + tasks, ...records]);
    assert.notEqual(unconfirmed.status, 0);
    assert.match(unconfirmed.stderr, /--confirm-costly/);
    assert.equal(judge.calls.length, 0);

    const refused = await run(['--confirm-costly', '--ollama=' + busy.endpoint, '--tasks=' + tasks, ...records]);
    assert.notEqual(refused.status, 0);
    assert.match(refused.stderr, /Ollama has qwen3-coder:30b loaded/);

    const swapped = await run([
      '--confirm-costly',
      '--ollama=' + judge.endpoint,
      '--tasks=' + tasks,
      record('box-swapped', reference, sha256(open)),
    ]);
    assert.notEqual(swapped.status, 0);
    assert.match(swapped.stderr, /sha256/);
    assert.equal(judge.chats().length, 0);

    const out = join(dir, 'verdicts.json');
    const graded = await run([
      '--confirm-costly',
      '--ollama=' + judge.endpoint,
      '--tasks=' + tasks,
      '--out=' + out,
      ...records,
    ]);
    assert.equal(graded.status, 0, graded.stderr);
    const report = JSON.parse(readFileSync(out, 'utf8'));
    assert.equal(report.judge.digest, judgeSpec.digest);
    assert.deepEqual(
      report.results.map((r: { case: string; status: string }) => [r.case, r.status]),
      [
        ['box-a', 'passed'],
        ['box-open', 'failed'],
      ],
    );
    assert.equal(report.prompts['box-a'], appearancePrompt(task));
    assert.equal(judge.chats().length, 1);
    assert.equal(judge.chats()[0].keep_alive, 0);
  } finally {
    judge.server.close();
    busy.server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a signal during a judge request unloads the judge once and exits with the signal code', async () => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'mesh-judge-signal-'));
  mkdirSync(join(dir, 'tasks'));
  writeFileSync(join(dir, 'tasks', 'box-a.json'), JSON.stringify(task));
  writeFileSync(join(dir, 'box-a.glb'), reference);
  const recordFile = join(dir, 'box-a.json');
  writeFileSync(
    recordFile,
    JSON.stringify({
      schemaVersion: 1,
      case: 'box-a',
      mesh: join(dir, 'box-a.glb'),
      meshSha256: sha256(reference),
      grade: gradeMesh(reference, task, input),
    }),
  );
  const judge = await fakeJudge({ hang: true });
  try {
    const child = spawn(process.execPath, [
      judgePath,
      '--confirm-costly',
      '--ollama=' + judge.endpoint,
      '--tasks=' + join(dir, 'tasks'),
      recordFile,
    ]);
    const closed = new Promise<number | null>((done) => child.on('close', (status) => done(status)));
    while (!judge.calls.some((call) => call.path === '/api/chat')) await new Promise((done) => setTimeout(done, 20));
    child.kill('SIGTERM');
    assert.equal(await closed, 143);
    const unloads = judge.calls.filter((call) => call.path === '/api/generate').map((call) => JSON.parse(call.body));
    assert.deepEqual(unloads, [{ model: judgeSpec.model, keep_alive: 0 }]);
  } finally {
    judge.server.closeAllConnections();
    judge.server.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
