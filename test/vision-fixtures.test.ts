// F-035-T03: the vision-v1 images are drawn by code (examples/vision-v1/draw.mjs), the same bytes on every run, with
// their sha256 recorded in examples/vision-v1/images.json; only PNG within the design's limits, no metadata chunk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';

const committed = 'examples/vision-v1';
const draw = () => {
  const out = mkdtempSync(join(tmpdir(), 'vision-v1-'));
  execFileSync(process.execPath, [join(committed, 'draw.mjs'), '--out=' + out]);
  return out;
};
const manifest = JSON.parse(readFileSync(join(committed, 'images.json'), 'utf8')) as Record<
  string,
  { sha256: string; width: number; height: number; shows: string }
>;

test('two runs draw the same bytes as the committed images and manifest', () => {
  const [a, b] = [draw(), draw()];
  try {
    const names = readdirSync(join(committed, 'images')).sort();
    assert.deepEqual(readdirSync(join(a, 'images')).sort(), names);
    assert.deepEqual(Object.keys(manifest).sort(), names);
    for (const name of names) {
      const bytes = readFileSync(join(committed, 'images', name));
      assert.ok(bytes.equals(readFileSync(join(a, 'images', name))), name);
      assert.ok(bytes.equals(readFileSync(join(b, 'images', name))), name);
      assert.equal(createHash('sha256').update(bytes).digest('hex'), manifest[name].sha256, name);
    }
    assert.equal(readFileSync(join(a, 'images.json'), 'utf8'), readFileSync(join(committed, 'images.json'), 'utf8'));
  } finally {
    rmSync(a, { recursive: true, force: true });
    rmSync(b, { recursive: true, force: true });
  }
});

test('every image is a valid PNG within the limits and carries no metadata chunk', () => {
  for (const [name, entry] of Object.entries(manifest)) {
    const bytes = readFileSync(join(committed, 'images', name));
    assert.ok(bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), name);
    assert.ok(bytes.length <= 512 * 1024, name);
    const types: string[] = [];
    const data: Buffer[] = [];
    for (let at = 8; at < bytes.length;) {
      const length = bytes.readUInt32BE(at);
      const type = bytes.toString('latin1', at + 4, at + 8);
      types.push(type);
      if (type === 'IDAT') data.push(bytes.subarray(at + 8, at + 8 + length));
      at += 12 + length;
    }
    assert.deepEqual(types, ['IHDR', 'PLTE', 'IDAT', 'IEND'], name);
    const [width, height] = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
    assert.deepEqual([width, height], [entry.width, entry.height], name);
    assert.ok(width <= 1024 && height <= 1024, name);
    assert.equal(inflateSync(Buffer.concat(data)).length, height * (width + 1), name);
  }
});

test('the images cover counting, colours, Italian and English text and a bar chart', () => {
  const kinds = Object.keys(manifest).map((name) => name.replace(/-(regression|holdout)\.png$/, ''));
  for (const kind of ['count-circles', 'count-squares', 'shape-colour', 'text-it', 'text-en', 'bar-chart'])
    assert.ok(kinds.includes(kind), kind);
  assert.match(manifest['text-it-regression.png'].shows, /[ÀÈÉÌÒÙ]/);
  assert.match(manifest['text-it-holdout.png'].shows, /[ÀÈÉÌÒÙ]/);
});
