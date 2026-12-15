// F-038-T04: the mesh-generation-v1 cases. Neutral invented assets for web games (a stylised character within a
// 20k-triangle, one-texture budget, props) and printable organic shapes (closed meshes); text-to-3D cases chain the
// F-021 image generator, about half of their prompts in Italian. Input images are drawn by code
// (examples/mesh-generation-v1/draw.mjs). No generator runs here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { validatePack } from '../src/index.ts';
import { imageMask, validateMeshTask } from '../examples/mesh-generation-v1/grade.mjs';

const pack = validatePack(JSON.parse(readFileSync('examples/mesh-generation-v1.json', 'utf8')));
const task = (id: string) =>
  validateMeshTask(JSON.parse(readFileSync(`examples/mesh-generation-v1/tasks/${id}.json`, 'utf8')));
const italian = /\b(un|una|il|la|con|di|su|sfondo|bianco)\b/i;

test('about eight cases in both splits, each run by the mesh runner with a valid task', () => {
  assert.equal(pack.id, 'mesh-generation');
  assert.ok(pack.cases.length >= 7 && pack.cases.length <= 10, String(pack.cases.length));
  assert.deepEqual(new Set(pack.cases.map((c) => c.split)), new Set(['regression', 'holdout']));
  for (const c of pack.cases) {
    assert.equal(c.runner, 'mesh-generation-reference', c.id);
    assert.equal(c.expensive, true, c.id);
    assert.equal(c.area, 'cad-3d', c.id);
    assert.ok(c.id.endsWith('-' + c.split), c.id);
    task(c.id);
  }
  assert.deepEqual(
    readdirSync('examples/mesh-generation-v1/tasks').sort(),
    pack.cases.map((c) => c.id + '.json').sort(),
  );
});

test('the cases cover a game character, props and printable organic shapes', () => {
  const tasks = pack.cases.map((c) => ({ c, t: task(c.id) }));
  const characters = tasks.filter(({ c }) => c.capabilities.includes('game-character'));
  assert.ok(characters.length >= 2);
  for (const { t } of characters) {
    assert.ok(t.budget.maxTriangles <= 20000);
    assert.equal(t.texture, true);
  }
  assert.ok(tasks.filter(({ c }) => c.capabilities.includes('game-prop')).length >= 2);
  const printable = tasks.filter(({ c }) => c.capabilities.includes('printable'));
  assert.ok(printable.length >= 2);
  for (const { t } of printable) assert.equal(t.closed, true);
  for (const { c, t } of tasks) if (!c.capabilities.includes('printable')) assert.equal(t.closed, false, c.id);
});

test('text-to-3D cases chain the image generator, about half their prompts in Italian, on a plain background', () => {
  const prompts = pack.cases.map((c) => task(c.id).input).filter((input) => 'prompt' in input);
  assert.ok(prompts.length >= 3);
  const it = prompts.filter((input) => italian.test(input.prompt)).length;
  assert.ok(it * 2 >= prompts.length - 1 && it * 2 <= prompts.length + 1, `${it} of ${prompts.length}`);
  for (const input of prompts) assert.match(input.prompt, /white background|sfondo bianco/i);
  for (const c of pack.cases.filter((x) => 'prompt' in task(x.id).input))
    assert.ok(c.requirements?.includes('local-image-runtime'), c.id);
});

test('image-to-3D inputs are committed, match their hash and have one clear foreground', () => {
  const images = pack.cases.map((c) => task(c.id).input).filter((input) => 'image' in input);
  assert.ok(images.length >= 3);
  const used = new Set<string>();
  for (const input of images) {
    const bytes = readFileSync('examples/mesh-generation-v1/images/' + input.image);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), input.sha256, input.image);
    const filled = imageMask(bytes).reduce((n: number, v: number) => n + v, 0);
    assert.ok(filled > 64 * 64 * 0.2 && filled <= 64 * 64, input.image);
    used.add(input.image);
  }
  assert.deepEqual(
    readdirSync('examples/mesh-generation-v1/images')
      .filter((n) => n.endsWith('.png'))
      .sort(),
    [...used].sort(),
  );
});
