// F-035-T04: the vision-v1 cases (docs/decisions/vision-pack.md): an image and a question per case, an Italian and
// an English form of each question in the same split, holdout images never reused in regression, expected answers
// never sent to the model and each reference graded as a pass by its own grader. The pack's validation and runner
// come with F-035-T05.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defaults, hash, run, validatePack, type Profile, type Report } from '../src/index.ts';
import { gradeJsonMatch, validateJsonMatch } from '../src/json-match.ts';
import { gradeChecklist, gradeOcr, validateChecklist, validateOcr } from '../src/vision-graders.ts';

interface VisionCase {
  id: string;
  split: 'regression' | 'holdout';
  messages: { role: string; content: string; images: { path: string; sha256: string }[] }[];
  expected: { kind: string; value: Record<string, unknown> };
}

const pack = JSON.parse(readFileSync('examples/vision-v1.json', 'utf8')) as { cases: VisionCase[] };
const manifest = JSON.parse(readFileSync('examples/vision-v1/images.json', 'utf8')) as Record<
  string,
  { sha256: string; shows: string }
>;
const imageOf = (c: VisionCase) => c.messages[0]!.images[0]!;
const fileOf = (c: VisionCase) => imageOf(c).path.replace('vision-v1/images/', '');
const prompt = (c: VisionCase) => c.messages.map((m) => m.content).join('\n');
const normalise = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\p{P}/gu, '').replace(/\s+/g, ' ').trim();

test('every case carries one committed image by path and hash, and every image is used', () => {
  const used = new Set<string>();
  for (const c of pack.cases) {
    assert.equal(c.messages.length, 1, c.id);
    assert.equal(c.messages[0]!.images.length, 1, c.id);
    const { path, sha256 } = imageOf(c);
    assert.match(path, /^vision-v1\/images\/[a-z0-9-]+\.png$/, c.id);
    const bytes = readFileSync('examples/' + path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, c.id);
    assert.equal(manifest[fileOf(c)]?.sha256, sha256, c.id);
    assert.ok(fileOf(c).endsWith(`-${c.split}.png`), c.id + ' uses an image of its own split');
    used.add(fileOf(c));
  }
  assert.deepEqual([...used].sort(), Object.keys(manifest).sort());
});

test('holdout images are not reused in regression, and fixture hashes are distinct', () => {
  const bySplit = (s: string) => new Set(pack.cases.filter((c) => c.split === s).map((c) => imageOf(c).sha256));
  const regression = bySplit('regression');
  for (const sha of bySplit('holdout')) assert.equal(regression.has(sha), false);
  const hashes = pack.cases.map((c) => hash(c.messages));
  assert.equal(new Set(hashes).size, hashes.length);
});

test('each question has an Italian and an English form with the same image, split and expected answer', () => {
  const ids = new Set(pack.cases.map((c) => c.id));
  assert.equal(ids.size, pack.cases.length);
  for (const c of pack.cases.filter((x) => x.id.endsWith('-it'))) {
    const en = pack.cases.find((x) => x.id === c.id.replace(/-it$/, '-en'));
    assert.ok(en, c.id);
    assert.equal(c.id.includes(`-${c.split}-`), true, c.id);
    assert.equal(en.split, c.split);
    assert.deepEqual(imageOf(en), imageOf(c));
    assert.deepEqual(en.expected, c.expected);
    assert.notEqual(prompt(en), prompt(c));
  }
  assert.equal(pack.cases.filter((x) => x.id.endsWith('-it')).length * 2, pack.cases.length);
  const kinds = (split: string) => new Set(pack.cases.filter((c) => c.split === split).map((c) => c.id.split('-')[0]));
  assert.deepEqual([...kinds('regression')].sort(), ['bar', 'count', 'ocr', 'shape'].sort());
  assert.deepEqual(kinds('holdout'), kinds('regression'));
});

test('each reference answer passes its own grader and a wrong answer fails', () => {
  for (const c of pack.cases) {
    const { kind, value } = c.expected;
    if (kind === 'json-match') {
      const spec = validateJsonMatch(value);
      assert.equal(gradeJsonMatch(spec.expected, spec).passed, true, c.id);
      const wrong = Object.fromEntries(
        Object.entries(spec.expected as Record<string, unknown>).map(([k, v]) => [
          k,
          typeof v === 'number' ? v + 5 : 'purple',
        ]),
      );
      assert.equal(gradeJsonMatch(wrong, spec).passed, false, c.id);
    } else if (kind === 'ocr') {
      const spec = validateOcr(value);
      assert.equal(gradeOcr(spec.text, spec).passed, true, c.id);
      assert.equal(gradeOcr('nothing printed here', spec).passed, false, c.id);
    } else if (kind === 'checklist') {
      const spec = validateChecklist(value);
      const reply = (flip: boolean) =>
        Object.fromEntries(Object.entries(spec.items).map(([k, v]) => [k, v !== flip ? 'yes' : 'no']));
      assert.equal(gradeChecklist(reply(false), spec).passed, true, c.id);
      assert.equal(gradeChecklist(reply(true), spec).passed, false, c.id);
      assert.ok(Object.values(spec.items).includes(false), c.id + ' has a "no" item');
    } else assert.fail(c.id + ': unexpected kind ' + kind);
  }
});

test('prompts name every graded key but never send the expected answer', () => {
  for (const c of pack.cases) {
    const text = prompt(c);
    const { kind, value } = c.expected;
    if (kind === 'json-match') {
      for (const [key, v] of Object.entries(value.expected as Record<string, unknown>)) {
        assert.ok(text.includes(`"${key}"`), `${c.id} names ${key}`);
        if (typeof v === 'number') assert.equal(new RegExp(`\\b${v}\\b`).test(text), false, `${c.id} leaks ${v}`);
      }
    } else if (kind === 'checklist') {
      for (const key of Object.keys(value.items as object))
        assert.ok(text.includes(`"${key}"`), `${c.id} names ${key}`);
    } else if (kind === 'ocr') {
      assert.equal(normalise(text).includes(normalise(String(value.text))), false, c.id);
    }
  }
});

// F-091-T01: a project's own pack, outside this repository, reads its images from its own folder.
const profile: Profile = {
  schemaVersion: 1,
  id: 'image-fixture',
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
const source = 'examples/vision-v1/images/count-circles-regression.png';
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const projectPack = (path: string, sha256 = sha(readFileSync(source))) => ({
  schemaVersion: 1,
  id: 'my-project',
  version: '1.0.0',
  cases: [
    {
      id: 'label',
      layer: 'model',
      split: 'regression',
      capabilities: ['vision'],
      critical: false,
      expensive: false,
      messages: [{ role: 'user', content: 'Which word?', images: [{ path, sha256 }] }],
      expected: { kind: 'text', value: 'ok' },
    },
  ],
});
const fakeModel = () => {
  const chats: { messages: { images: string[] }[] }[] = [];
  const answer = (path: string, body: string): unknown => {
    if (path === '/api/version') return { version: 'fixture-v1' };
    if (path === '/api/show')
      return { model_info: { 'general.file_type': 15 }, details: { quantization_level: 'Q4_K_M' } };
    if (path === '/api/tags') return { models: [{ name: profile.model, size: 100, digest: 'a'.repeat(64) }] };
    chats.push(JSON.parse(body) as (typeof chats)[number]);
    return { model: profile.model, message: { content: 'ok' }, done: true, eval_count: 4, done_reason: 'stop' };
  };
  return { chats, answer };
};
const projectFolder = () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-project-'));
  const images = join(root, 'pack', 'my-project-v1', 'images');
  mkdirSync(images, { recursive: true });
  copyFileSync(source, join(images, 'label.png'));
  return { root, pack: join(root, 'pack'), images };
};

test('gauntlet run reads the images of a pack outside this repository from beside the pack', async () => {
  const { root, pack: folder } = projectFolder();
  const model = fakeModel();
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', (part: Buffer) => (body += part.toString()));
    request.on('end', () => response.end(JSON.stringify(model.answer(request.url!, body))));
  });
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    writeFileSync(join(folder, 'my-project-v1.json'), JSON.stringify(projectPack('my-project-v1/images/label.png')));
    writeFileSync(join(root, 'profile.json'), JSON.stringify({ ...profile, endpoint }));
    const child = spawn(process.execPath, [
      'bin/gauntlet.mjs',
      'run',
      '--pack=' + join(folder, 'my-project-v1.json'),
      '--profile=' + join(root, 'profile.json'),
      '--out=' + join(root, 'report.json'),
      '--cache-dir=' + join(root, 'cache'),
      '--execute',
      '--allow-models',
      '--fresh',
    ]);
    let stderr = '';
    child.stderr.on('data', (part: Buffer) => (stderr += part.toString()));
    const [code] = (await once(child, 'close')) as [number];
    assert.equal(code, 0, stderr);
    const report = JSON.parse(readFileSync(join(root, 'report.json'), 'utf8')) as Report;
    assert.equal(report.results[0]!.status, 'passed');
    assert.deepEqual(model.chats[0]!.messages[0]!.images, [readFileSync(source).toString('base64')]);
  } finally {
    server.close();
    rmSync(root, { recursive: true, force: true });
  }
});

test('an image path that leaves the pack folder is refused by validation', () => {
  assert.doesNotThrow(() => validatePack(projectPack('my-project-v1/images/label.png')));
  assert.doesNotThrow(() => validatePack(projectPack('label.png')));
  for (const path of [
    '/etc/label.png',
    '../label.png',
    'images/../../label.png',
    './label.png',
    'images//label.png',
    'images\\label.png',
    'C:/label.png',
    'https://example.invalid/label.png',
    'images/label.jpg',
  ])
    assert.throws(() => validatePack(projectPack(path)), /Invalid message image/, path);
});

test("a project's image that is a link, changed, missing or oversized is refused before any model call", async () => {
  const { root, pack: folder, images } = projectFolder();
  try {
    writeFileSync(join(root, 'outside.png'), readFileSync(source));
    symlinkSync(join(root, 'outside.png'), join(images, 'link.png'));
    symlinkSync(root, join(folder, 'linked'));
    const large = Buffer.concat([readFileSync(source), Buffer.alloc(524288)]);
    writeFileSync(join(images, 'large.png'), large);
    for (const [path, sha256, reason] of [
      ['my-project-v1/images/label.png', undefined, null],
      ['my-project-v1/images/link.png', undefined, 'Image hash mismatch'],
      ['linked/outside.png', undefined, 'Image hash mismatch'],
      ['my-project-v1/images/label.png', 'f'.repeat(64), 'Image hash mismatch'],
      ['my-project-v1/images/missing.png', undefined, 'Image hash mismatch'],
      ['my-project-v1/images/large.png', sha(large), 'Image is not a bounded PNG'],
    ] as const) {
      const model = fakeModel();
      const report = await run(validatePack(projectPack(path, sha256)), profile, defaults, {
        execute: true,
        allowModels: true,
        packDirectory: folder,
        fetch: (async (input: unknown, init?: RequestInit) =>
          new Response(
            JSON.stringify(model.answer(new URL(String(input)).pathname, String(init?.body))),
          )) as typeof fetch,
      });
      assert.equal(report.results[0]!.reason, reason, path);
      assert.equal(report.results[0]!.status, reason === null ? 'passed' : 'error', path);
      assert.equal(model.chats.length, reason === null ? 1 : 0, path);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// B-023-T01: the size is looked at before the file is read, so a huge file is never taken into memory.
test('an image above 512 KiB is refused from its size, before it is read or hashed', async () => {
  const { root, pack: folder, images } = projectFolder();
  try {
    writeFileSync(join(images, 'large.png'), Buffer.concat([readFileSync(source), Buffer.alloc(524288)]));
    // No read permission: a run that reads the file first gives another reason.
    chmodSync(join(images, 'large.png'), 0);
    const model = fakeModel();
    const report = await run(
      validatePack(projectPack('my-project-v1/images/large.png', 'f'.repeat(64))),
      profile,
      defaults,
      {
        execute: true,
        allowModels: true,
        packDirectory: folder,
        fetch: (async (input: unknown, init?: RequestInit) =>
          new Response(
            JSON.stringify(model.answer(new URL(String(input)).pathname, String(init?.body))),
          )) as typeof fetch,
      },
    );
    assert.equal(report.results[0]!.reason, 'Image is not a bounded PNG');
    assert.equal(model.chats.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the vision pack's case hashes stay as released, so its evidence is kept", () => {
  assert.equal(
    hash(pack.cases.map((c) => hash(c))),
    '4fefc82ef1e2549d173f035a0c403f4bc021dbdfc508c56847c2e3dc85a36c35',
  );
});

test('expected answers agree with what the image manifest says each image shows', () => {
  for (const c of pack.cases) {
    const shows = manifest[fileOf(c)]!.shows;
    const value = c.expected.value;
    if (c.id.startsWith('count-'))
      for (const [colour, n] of Object.entries(value.expected as Record<string, number>))
        assert.match(shows, new RegExp(`\\b${n} ${colour} `), c.id);
    if (c.id.startsWith('shape-colour-')) {
      const named = [...shows.matchAll(/a (\w+) (circle|square|triangle)/g)].map((m) => m[1]);
      const { left, middle, right } = value.expected as Record<string, string>;
      assert.deepEqual([left, middle, right], named, c.id);
    }
    if (c.id.startsWith('ocr-'))
      assert.equal(normalise(String(value.text)), normalise(shows.replace(/^printed: /, '').replace(' / ', ' ')), c.id);
    if (c.id.startsWith('bar-chart-')) {
      const bar = /barra (\w)\?|bar (\w)\?/.exec(prompt(c))!;
      const letter = bar[1] ?? bar[2];
      assert.match(shows, new RegExp(`\\b${letter}=${(value.expected as { value: number }).value}\\b`), c.id);
    }
  }
});
