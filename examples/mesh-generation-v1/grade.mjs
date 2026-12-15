// Deterministic mesh grader for mesh-generation-v1 (F-038-T03; D of the D+V grader in
// docs/decisions/mesh-generation.md). A pure function of the GLB bytes, the task and the input image: the same mesh
// always gets the same grade. Checks, in order, each named in `failures` when it fails:
//   glb         a binary glTF 2.0 with triangle primitives and float VEC3 positions (anything else fails every check)
//   texture     an embedded PNG or JPEG base-colour texture on a material (when the task asks for one)
//   triangles   at most budget.maxTriangles
//   bytes       at most budget.maxBytes
//   closed      every quantised half-edge balanced (the cad-3d-v1 check), when the task asks for a printable mesh
//   proportions after scaling to the task's height, width and depth within the relative tolerance
//   silhouette  IoU of the front view (looking along -Z, +Y up) and the input image's foreground, both fitted to a
//               64 x 64 grid with the aspect kept, at least silhouette.minIoU
// Node transforms are not applied: a generator writes one mesh at its origin. The appearance judge (V) is separate
// (appearance.mjs); `checklist` holds the case's fixed yes/no questions for it.
import { decodePng } from '../image-generation-v1/grade.mjs';
import { isClosedSolid } from '../cad-3d-v1/grade.mjs';
import { validChecklist } from '../image-generation-v1/comfy.mjs';

const grid = 64;
const plain = (value, keys) =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).every((key) => keys.includes(key));
const positive = (value, max) => Number.isSafeInteger(value) && value > 0 && value <= max;

export function validateMeshTask(task) {
  const input = task?.input;
  const ok =
    plain(task, [
      'schemaVersion',
      'input',
      'seed',
      'budget',
      'texture',
      'closed',
      'proportions',
      'silhouette',
      'checklist',
    ]) &&
    task.schemaVersion === 1 &&
    ((plain(input, ['image', 'sha256']) &&
      /^[a-z0-9-]{1,80}\.png$/.test(String(input.image)) &&
      /^[0-9a-f]{64}$/.test(String(input.sha256))) ||
      (plain(input, ['prompt', 'seed']) &&
        typeof input.prompt === 'string' &&
        input.prompt.trim().length > 0 &&
        input.prompt.length <= 4000 &&
        Number.isSafeInteger(input.seed) &&
        input.seed >= 0)) &&
    Number.isSafeInteger(task.seed) &&
    task.seed >= 0 &&
    plain(task.budget, ['maxTriangles', 'maxBytes']) &&
    positive(task.budget.maxTriangles, 10_000_000) &&
    positive(task.budget.maxBytes, 512 * 1024 * 1024) &&
    typeof task.texture === 'boolean' &&
    typeof task.closed === 'boolean' &&
    (task.proportions === undefined ||
      (plain(task.proportions, ['size', 'tolerance']) &&
        Array.isArray(task.proportions.size) &&
        task.proportions.size.length === 3 &&
        task.proportions.size.every((v) => typeof v === 'number' && v > 0) &&
        typeof task.proportions.tolerance === 'number' &&
        task.proportions.tolerance > 0 &&
        task.proportions.tolerance <= 1)) &&
    plain(task.silhouette, ['minIoU']) &&
    typeof task.silhouette.minIoU === 'number' &&
    task.silhouette.minIoU > 0 &&
    task.silhouette.minIoU <= 1 &&
    validChecklist(task.checklist);
  if (!ok) throw Error('Invalid mesh task');
  return task;
}

// Reads a GLB: its triangles (as vertex triples) and whether a material carries an embedded base-colour texture.
export function parseGlb(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 20) throw Error('not a GLB');
  if (
    bytes.toString('latin1', 0, 4) !== 'glTF' ||
    bytes.readUInt32LE(4) !== 2 ||
    bytes.readUInt32LE(8) !== bytes.length
  )
    throw Error('not a GLB 2.0 of this length');
  const jsonLength = bytes.readUInt32LE(12);
  if (bytes.toString('latin1', 16, 20) !== 'JSON' || 20 + jsonLength > bytes.length)
    throw Error('GLB has no JSON chunk');
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));
  let bin = Buffer.alloc(0);
  const at = 20 + jsonLength;
  if (at < bytes.length) {
    if (at + 8 > bytes.length || bytes.toString('latin1', at + 4, at + 8) !== 'BIN\0')
      throw Error('GLB chunk is not BIN');
    const length = bytes.readUInt32LE(at);
    if (at + 8 + length > bytes.length) throw Error('GLB BIN chunk is truncated');
    bin = bytes.subarray(at + 8, at + 8 + length);
  }
  if (json?.asset?.version !== '2.0') throw Error('glTF asset version is not 2.0');
  const view = (index) => {
    const v = json.bufferViews?.[index];
    const offset = v?.byteOffset ?? 0;
    if (
      !v ||
      v.buffer !== 0 ||
      !Number.isSafeInteger(offset) ||
      !Number.isSafeInteger(v.byteLength) ||
      offset + v.byteLength > bin.length
    )
      throw Error('invalid buffer view');
    return { bytes: bin.subarray(offset, offset + v.byteLength), stride: v.byteStride };
  };
  const sizes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
  const accessor = (index, type, types) => {
    const a = json.accessors?.[index];
    if (
      !a ||
      a.type !== type ||
      !types.includes(a.componentType) ||
      !Number.isSafeInteger(a.count) ||
      a.count < 0 ||
      a.sparse
    )
      throw Error('invalid accessor');
    const { bytes: data, stride } = view(a.bufferView);
    const width = sizes[a.componentType] * (type === 'VEC3' ? 3 : 1);
    const step = stride ?? width;
    const offset = a.byteOffset ?? 0;
    if (step < width || (a.count && offset + step * (a.count - 1) + width > data.length))
      throw Error('accessor out of range');
    const read = (i, k) => {
      const p = offset + i * step + k * sizes[a.componentType];
      return a.componentType === 5126
        ? data.readFloatLE(p)
        : a.componentType === 5125
          ? data.readUInt32LE(p)
          : a.componentType === 5123
            ? data.readUInt16LE(p)
            : data[p];
    };
    return { count: a.count, read };
  };
  const triangles = [];
  for (const mesh of json.meshes ?? [])
    for (const primitive of mesh.primitives ?? []) {
      if ((primitive.mode ?? 4) !== 4) throw Error('only triangle primitives are graded');
      const positions = accessor(primitive.attributes?.POSITION, 'VEC3', [5126]);
      const vertex = (i) => {
        if (!Number.isSafeInteger(i) || i >= positions.count) throw Error('index out of range');
        const p = [0, 1, 2].map((k) => positions.read(i, k));
        if (!p.every(Number.isFinite)) throw Error('position is not finite');
        return p;
      };
      const indices =
        primitive.indices === undefined ? null : accessor(primitive.indices, 'SCALAR', [5121, 5123, 5125]);
      const count = indices ? indices.count : positions.count;
      if (count % 3) throw Error('index count is not a multiple of 3');
      for (let i = 0; i < count; i += 3)
        triangles.push([0, 1, 2].map((k) => vertex(indices ? indices.read(i + k, 0) : i + k)));
    }
  if (!triangles.length) throw Error('GLB has no triangles');
  const textured = (json.materials ?? []).some((material) => {
    const image = json.images?.[json.textures?.[material?.pbrMetallicRoughness?.baseColorTexture?.index]?.source];
    if (!image || image.uri !== undefined || !['image/png', 'image/jpeg'].includes(image.mimeType)) return false;
    try {
      return view(image.bufferView).bytes.length > 0;
    } catch {
      return false;
    }
  });
  return { triangles, textured };
}

// Fits a bounding box into the grid with its aspect kept and centred; returns world point -> grid point.
function fit(minX, minY, width, height) {
  const scale = grid / Math.max(width, height);
  const offX = (grid - width * scale) / 2,
    offY = (grid - height * scale) / 2;
  return { scale, offX, offY, minX, minY };
}

// The input image's foreground (pixels that differ from the top-left background colour by more than 32 in a channel).
export function imageMask(pngBytes) {
  const { width, height, rgb } = decodePng(pngBytes);
  const background = rgb.subarray(0, 3);
  const fg = (x, y) => [0, 1, 2].some((k) => Math.abs(rgb[(y * width + x) * 3 + k] - background[k]) > 32);
  let x0 = width,
    y0 = height,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (fg(x, y)) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
  const mask = new Uint8Array(grid * grid);
  if (x1 < 0) return mask;
  const f = fit(x0, y0, x1 + 1 - x0, y1 + 1 - y0);
  for (let gy = 0; gy < grid; gy++)
    for (let gx = 0; gx < grid; gx++) {
      const x = Math.floor(x0 + (gx + 0.5 - f.offX) / f.scale),
        y = Math.floor(y0 + (gy + 0.5 - f.offY) / f.scale);
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && fg(x, y)) mask[gy * grid + gx] = 1;
    }
  return mask;
}

// The mesh's front view (x right, y up), rasterised at grid-cell centres.
export function meshMask(triangles) {
  const xs = triangles.flat().map((p) => p[0]),
    ys = triangles.flat().map((p) => p[1]);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const mask = new Uint8Array(grid * grid);
  if (maxX - minX <= 0 || maxY - minY <= 0) return mask;
  const f = fit(minX, minY, maxX - minX, maxY - minY);
  const to = ([x, y]) => [f.offX + (x - minX) * f.scale, grid - (f.offY + (y - minY) * f.scale)];
  for (const tri of triangles) {
    const [a, b, c] = tri.map(to);
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (!area) continue;
    const gx0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
      gx1 = Math.min(grid - 1, Math.ceil(Math.max(a[0], b[0], c[0]))),
      gy0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
      gy1 = Math.min(grid - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    const edge = (p, q, x, y) => ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) * Math.sign(area);
    for (let gy = gy0; gy <= gy1; gy++)
      for (let gx = gx0; gx <= gx1; gx++) {
        const x = gx + 0.5,
          y = gy + 0.5;
        if (edge(a, b, x, y) >= 0 && edge(b, c, x, y) >= 0 && edge(c, a, x, y) >= 0) mask[gy * grid + gx] = 1;
      }
  }
  return mask;
}

export function iou(a, b) {
  let both = 0,
    either = 0;
  for (let i = 0; i < a.length; i++) {
    both += a[i] & b[i];
    either += a[i] | b[i];
  }
  return either ? both / either : 0;
}

const round = (value) => Math.round(value * 1e4) / 1e4;

/** @typedef {{ bytes: number, triangles?: number, iou?: number, scaledSize?: number[], reason?: string }} Measures */
/** @returns {{ status: 'passed' | 'failed', checks: number, failures: string[], measures: Measures }} */
export function gradeMesh(bytes, task, inputPng) {
  const checks = 4 + (task.texture ? 1 : 0) + (task.closed ? 1 : 0) + (task.proportions ? 1 : 0);
  let parsed;
  try {
    parsed = parseGlb(bytes);
  } catch (error) {
    return {
      status: 'failed',
      checks,
      failures: ['glb'],
      measures: { bytes: bytes.length, reason: String(error.message) },
    };
  }
  const { triangles } = parsed;
  const failures = [];
  /** @type {Measures} */
  const measures = { triangles: triangles.length, bytes: bytes.length };
  if (task.texture && !parsed.textured) failures.push('texture');
  if (triangles.length > task.budget.maxTriangles) failures.push('triangles');
  if (bytes.length > task.budget.maxBytes) failures.push('bytes');
  if (task.closed && !isClosedSolid(triangles)) failures.push('closed');
  const span = [0, 1, 2].map((k) => {
    const values = triangles.flat().map((p) => p[k]);
    return Math.max(...values) - Math.min(...values);
  });
  if (task.proportions) {
    const { size, tolerance } = task.proportions;
    const scaled = span.map((value) => (span[1] ? (value * size[1]) / span[1] : 0));
    measures.scaledSize = scaled.map(round);
    if (!scaled.every((value, k) => Math.abs(value - size[k]) <= tolerance * size[k])) failures.push('proportions');
  }
  measures.iou = round(iou(meshMask(triangles), imageMask(inputPng)));
  if (measures.iou < task.silhouette.minIoU) failures.push('silhouette');
  return { status: failures.length ? 'failed' : 'passed', checks, failures, measures };
}
