// Appearance judge for mesh-generation-v1 (F-038-T08; V of the D+V grader in docs/decisions/mesh-generation.md).
// renderViews software-renders a mesh's triangles from the front (looking along -Z, +Y up, as the silhouette check),
// three-quarter (from +X+Z) and back (from -Z) to 256 x 256 PNG: orthographic, flat grey shading from one fixed light, on
// white, each view fitted with the aspect kept and centred. No texture is drawn. The same triangles always give the same
// bytes, on any Node or zlib build (stored deflate blocks, no compression). judgeMeshes sends only meshes that passed every deterministic check (grade.mjs) to the pinned F-021 judge
// (examples/image-generation-v1/judge.json: temperature 0, seed 0, thinking off) with the three views and the case's
// fixed yes/no checklist; the expected answers stay here. The last judge request unloads the judge, and so does an error.
import { createHash } from 'node:crypto';
import { crc32 } from 'node:zlib';
import { judgeClient } from '../image-generation-v1/grade.mjs';
import { parseGlb } from './grade.mjs';

const size = 256;
const fill = 0.8;
const c = Math.SQRT1_2;
const light = [-1, 1, 2].map((v) => v / Math.sqrt(6));
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
// World point -> view point [right, up, towards the camera].
const cameras = {
  front: ([x, y, z]) => [x, y, z],
  threeQuarter: ([x, y, z]) => [c * x - c * z, y, c * x + c * z],
  back: ([x, y, z]) => [-x, y, -z],
};

// A zlib stream of stored (uncompressed) deflate blocks: the same bytes on every Node and zlib build.
function stored(data) {
  const blocks = [Buffer.from([0x78, 0x01])];
  for (let at = 0; at < data.length; at += 65535) {
    const length = Math.min(65535, data.length - at);
    const header = Buffer.alloc(5);
    header[0] = at + length >= data.length ? 1 : 0;
    header.writeUInt16LE(length, 1);
    header.writeUInt16LE(~length & 0xffff, 3);
    blocks.push(header, data.subarray(at, at + length));
  }
  let a = 1,
    b = 0;
  for (const byte of data) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  const adler = Buffer.alloc(4);
  adler.writeUInt32BE(((b << 16) | a) >>> 0);
  blocks.push(adler);
  return Buffer.concat(blocks);
}

function encodePng(rgb) {
  const chunk = (type, data) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) raw.set(rgb.subarray(y * size * 3, (y + 1) * size * 3), y * (size * 3 + 1) + 1);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', stored(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function render(triangles, camera) {
  const rgb = new Uint8Array(size * size * 3).fill(255);
  const tris = triangles.map((tri) => tri.map(camera));
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const tri of tris)
    for (const [x, y] of tri) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  const span = Math.max(maxX - minX, maxY - minY);
  if (!(span > 0)) return encodePng(rgb);
  const scale = (size * fill) / span;
  const cx = (minX + maxX) / 2,
    cy = (minY + maxY) / 2;
  const depth = new Float64Array(size * size).fill(-Infinity);
  for (const tri of tris) {
    const [a, b, d] = tri.map(([x, y, z]) => [size / 2 + (x - cx) * scale, size / 2 - (y - cy) * scale, z]);
    const area = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    if (!area) continue;
    const [p, q, r] = tri;
    const u = [0, 1, 2].map((k) => q[k] - p[k]),
      v = [0, 1, 2].map((k) => r[k] - p[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n);
    const lit = length ? Math.abs(n[0] * light[0] + n[1] * light[1] + n[2] * light[2]) / length : 0;
    const grey = Math.round(200 * (0.25 + 0.75 * lit));
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]))),
      x1 = Math.min(size - 1, Math.ceil(Math.max(a[0], b[0], d[0]))),
      y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]))),
      y1 = Math.min(size - 1, Math.ceil(Math.max(a[1], b[1], d[1])));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5,
          py = y + 0.5;
        const wa = ((b[0] - px) * (d[1] - py) - (b[1] - py) * (d[0] - px)) / area,
          wb = ((d[0] - px) * (a[1] - py) - (d[1] - py) * (a[0] - px)) / area,
          wd = 1 - wa - wb;
        if (wa < 0 || wb < 0 || wd < 0) continue;
        const z = wa * a[2] + wb * b[2] + wd * d[2];
        if (z <= depth[y * size + x]) continue;
        depth[y * size + x] = z;
        rgb.fill(grey, (y * size + x) * 3, (y * size + x) * 3 + 3);
      }
  }
  return encodePng(rgb);
}

/** @returns {{ front: Buffer, threeQuarter: Buffer, back: Buffer }} */
export function renderViews(triangles) {
  return {
    front: render(triangles, cameras.front),
    threeQuarter: render(triangles, cameras.threeQuarter),
    back: render(triangles, cameras.back),
  };
}

// The fixed judge prompt: the questions only, never the expected answers.
export function appearancePrompt(task) {
  return [
    'You are checking three rendered views of one 3D model against a fixed checklist. The images are, in order, the ' +
      'front, three-quarter and back views of the same model, drawn in flat grey without its texture on a white ' +
      'background. Look only at the images.',
    'Answer every question with "yes" or "no".',
    '',
    'Questions:',
    ...task.checklist.map((item) => '- ' + item.id + ': ' + item.question),
    '',
    'Reply with only a JSON object that maps each question id to "yes" or "no".',
  ].join('\n');
}

// Judges items ({id, task, bytes, grade}: a GLB and its deterministic grade) in order. A mesh that failed a
// deterministic check is `failed` without a judge call; a judge failure on one mesh is an `error` for that mesh.
export async function judgeMeshes(items, { endpoint, timeoutMs } = {}) {
  const judge = judgeClient(endpoint, { timeoutMs });
  const identity = await judge.identity();
  const toJudge = items.filter((item) => item.grade.status === 'passed');
  const results = [];
  let failed = false;
  for (const item of items) {
    const base = {
      case: item.id,
      meshSha256: sha256(item.bytes),
      failures: item.grade.failures,
      measures: item.grade.measures,
      checks: item.grade.checks + item.task.checklist.length,
    };
    if (item.grade.status !== 'passed') {
      results.push({ ...base, answers: null, status: 'failed', mismatches: [] });
      continue;
    }
    try {
      const views = renderViews(parseGlb(item.bytes).triangles);
      const asked = await judge.ask(item.task, [views.front, views.threeQuarter, views.back], {
        last: item === toJudge.at(-1),
        prompt: appearancePrompt(item.task),
      });
      const mismatches = item.task.checklist
        .filter((question) => asked.answers[question.id] !== question.expect)
        .map((question) => question.id);
      results.push({
        ...base,
        views: Object.fromEntries(Object.entries(views).map(([name, png]) => [name, sha256(png)])),
        answers: asked.answers,
        judgeMs: asked.durationMs,
        status: mismatches.length ? 'failed' : 'passed',
        mismatches,
      });
    } catch (error) {
      failed = true;
      results.push({
        ...base,
        answers: null,
        status: 'error',
        mismatches: [],
        reason: String(error?.message ?? error),
      });
    }
  }
  if (failed) await judge.unload().catch(() => {});
  return { identity, results };
}
