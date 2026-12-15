// F-038-T03: the deterministic mesh grader (D of D+V, docs/decisions/mesh-generation.md). Fixture meshes and input
// images are built by code (test/fixtures/mesh-generation-v1/meshes.mjs); no generator, ComfyUI or model runs here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { boxTriangles, glb, inputPng } from './fixtures/mesh-generation-v1/meshes.mjs';
import { gradeMesh, parseGlb, validateMeshTask } from '../examples/mesh-generation-v1/grade.mjs';

const input = inputPng(64, 128);
const task = validateMeshTask({
  schemaVersion: 1,
  input: { image: 'tall-box.png', sha256: createHash('sha256').update(input).digest('hex') },
  seed: 7,
  budget: { maxTriangles: 500, maxBytes: 65536 },
  texture: true,
  closed: true,
  proportions: { size: [1, 2, 1], tolerance: 0.15 },
  silhouette: { minIoU: 0.7 },
  checklist: [{ id: 'box-shape', question: 'Is the object a box?', expect: 'yes' }],
});
const grade = (bytes: Buffer) => gradeMesh(bytes, task, input);
const reference = glb(boxTriangles([1, 2, 1]));

test('the reference mesh passes every check', () => {
  const result = grade(reference);
  assert.equal(result.status, 'passed', JSON.stringify(result));
  assert.deepEqual(result.failures, []);
  assert.equal(result.checks, 7);
  assert.equal(result.measures.triangles, 12);
  assert.ok(result.measures.iou! >= 0.95, String(result.measures.iou));
});

test('an open mesh, an over-budget mesh and a wrong silhouette fail, each naming its check', () => {
  assert.deepEqual(grade(glb(boxTriangles([1, 2, 1], 1, ['top']))).failures, ['closed']);
  assert.deepEqual(grade(glb(boxTriangles([1, 2, 1], 10))).failures, ['triangles']);
  const wide = grade(glb(boxTriangles([2, 1, 1])));
  assert.equal(wide.status, 'failed');
  assert.ok(wide.failures.includes('silhouette'), JSON.stringify(wide));
  assert.ok(wide.measures.iou! < 0.5, String(wide.measures.iou));
});

test('a mesh without a texture, an oversize file and bytes that are not a GLB fail', () => {
  assert.deepEqual(grade(glb(boxTriangles([1, 2, 1]), { texture: false })).failures, ['texture']);
  assert.deepEqual(gradeMesh(reference, { ...task, budget: { ...task.budget, maxBytes: 100 } }, input).failures, [
    'bytes',
  ]);
  const broken = grade(Buffer.from('not a mesh at all'));
  assert.equal(broken.status, 'failed');
  assert.deepEqual(broken.failures, ['glb']);
  const truncated = grade(reference.subarray(0, reference.length - 8));
  assert.deepEqual(truncated.failures, ['glb']);
});

test('the grade is the same every run and does not depend on the mesh scale or position', () => {
  assert.deepEqual(grade(reference), grade(reference));
  const scaled = boxTriangles([1, 2, 1]).map((tri) => tri.map(([x, y, z]) => [x * 3 + 5, y * 3 - 2, z * 3]));
  assert.equal(grade(glb(scaled)).status, 'passed');
});

test('parseGlb reads triangles and texture, and refuses non-triangle primitives', () => {
  const parsed = parseGlb(reference);
  assert.equal(parsed.triangles.length, 12);
  assert.equal(parsed.textured, true);
  const json = JSON.parse(
    reference
      .subarray(20, 20 + reference.readUInt32LE(12))
      .toString()
      .trim(),
  );
  json.meshes[0].primitives[0].mode = 1;
  const text = Buffer.from(JSON.stringify(json).padEnd(reference.readUInt32LE(12), ' '));
  assert.throws(() => parseGlb(Buffer.concat([reference.subarray(0, 20), text, reference.subarray(20 + text.length)])));
});

test('mesh tasks are validated', () => {
  for (const bad of [
    { ...task, schemaVersion: 2 },
    { ...task, budget: { maxTriangles: 0, maxBytes: 1 } },
    { ...task, silhouette: { minIoU: 2 } },
    { ...task, input: { image: '../x.png', sha256: task.input.sha256 } },
    { ...task, input: { prompt: '', seed: 1 } },
    { ...task, extra: true },
  ])
    assert.throws(() => validateMeshTask(bad), /Invalid mesh task/);
  assert.doesNotThrow(() => validateMeshTask({ ...task, input: { prompt: 'Un vaso di ceramica blu', seed: 3 } }));
});
