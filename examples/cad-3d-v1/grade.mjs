// Deterministic OpenSCAD build-and-measure grader for cad-3d-v1 (F-019-T02, extended in F-037-T02).
// The candidate OpenSCAD source (model.scad) is rendered to an ASCII STL inside the coding runner's container sandbox
// (`openscad -q -o - --export-format asciistl model.scad`), with no expected dimensions or grader code inside the
// workspace. This grader, outside the container, parses the STL triangles and checks:
// - bounding-box extents (sizeX, sizeY, sizeZ) and signed mesh volume (anti-gaming vs solid bounding box),
// - optional watertight manifold check (`closedSolid`),
// - optional minimum wall thickness (`minWallMm`) via opposing-face inward-normal raycasting,
// - optional circular through-holes (`holes`: centre, diameter, circularity across Z slices),
// - optional rectangular through-slots (`slots`: centre, width, length across Z slices),
// - optional tilted deck angles (`angles`: area-weighted non-horizontal/non-vertical facet angle).
import { createHash } from 'node:crypto';
import {
  chmodSync,
  lstatSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dimensionKeys = ['sizeX', 'sizeY', 'sizeZ', 'volume'];
const expectedKeys = [...dimensionKeys, 'closedSolid', 'minWallMm', 'holes', 'slots', 'angles'];
const openscadArgv = ['openscad', '-q', '-o', '-', '--export-format', 'asciistl', 'model.scad'];
const maxStlBytes = 4_000_000;

const plain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const only = (value, keys) => plain(value) && Object.keys(value).every((key) => keys.includes(key));
const finite = (value) => typeof value === 'number' && Number.isFinite(value);
const positive = (value) => finite(value) && value > 0;
const validBound = (bound) =>
  only(bound, ['target', 'tolerance']) && positive(bound.target) && positive(bound.tolerance);

const validHole = (hole) =>
  only(hole, ['name', 'axis', 'cx', 'cy', 'zMin', 'zMax', 'diameter', 'centerTolerance', 'diameterTolerance']) &&
  typeof hole.name === 'string' &&
  /^[a-zA-Z0-9_-]{1,64}$/.test(hole.name) &&
  hole.axis === 'z' &&
  finite(hole.cx) &&
  finite(hole.cy) &&
  finite(hole.zMin) &&
  finite(hole.zMax) &&
  hole.zMax > hole.zMin &&
  positive(hole.diameter) &&
  positive(hole.centerTolerance) &&
  positive(hole.diameterTolerance);

const validSlot = (slot) =>
  only(slot, ['name', 'axis', 'cx', 'cy', 'zMin', 'zMax', 'sizeX', 'sizeY', 'tolerance']) &&
  typeof slot.name === 'string' &&
  /^[a-zA-Z0-9_-]{1,64}$/.test(slot.name) &&
  slot.axis === 'z' &&
  finite(slot.cx) &&
  finite(slot.cy) &&
  finite(slot.zMin) &&
  finite(slot.zMax) &&
  slot.zMax > slot.zMin &&
  positive(slot.sizeX) &&
  positive(slot.sizeY) &&
  positive(slot.tolerance);

const validAngle = (angle) =>
  only(angle, ['name', 'targetDeg', 'toleranceDeg', 'minArea']) &&
  typeof angle.name === 'string' &&
  /^[a-zA-Z0-9_-]{1,64}$/.test(angle.name) &&
  finite(angle.targetDeg) &&
  angle.targetDeg > 1 &&
  angle.targetDeg < 89 &&
  positive(angle.toleranceDeg) &&
  positive(angle.minArea);

export function readOpenScadTask(taskDir) {
  const task = JSON.parse(readFileSync(join(taskDir, 'task.json'), 'utf8'));
  const exp = task?.expected;
  if (
    !only(task, ['schemaVersion', 'entry', 'prompt', 'expected']) ||
    task.schemaVersion !== 1 ||
    task.entry !== 'model.scad' ||
    typeof task.prompt !== 'string' ||
    !task.prompt ||
    !only(exp, expectedKeys) ||
    !dimensionKeys.every((key) => validBound(exp[key])) ||
    (exp.closedSolid !== undefined && typeof exp.closedSolid !== 'boolean') ||
    (exp.minWallMm !== undefined && !positive(exp.minWallMm)) ||
    (exp.holes !== undefined && (!Array.isArray(exp.holes) || !exp.holes.every(validHole))) ||
    (exp.slots !== undefined && (!Array.isArray(exp.slots) || !exp.slots.every(validSlot))) ||
    (exp.angles !== undefined && (!Array.isArray(exp.angles) || !exp.angles.every(validAngle)))
  )
    throw Error('Invalid OpenSCAD task');
  return task;
}

export function taskHash(taskDir) {
  readOpenScadTask(taskDir);
  const digest = createHash('sha256');
  for (const name of ['task.json', 'starter.scad'])
    digest.update(name + '\0' + readFileSync(join(taskDir, name), 'utf8') + '\0');
  return digest.digest('hex');
}

// Removes comments and string literal contents so directive checks inspect code only.
export function stripScadCommentsAndStrings(source) {
  let code = '';
  for (let i = 0; i < source.length;) {
    const two = source.slice(i, i + 2);
    if (two === '//') {
      while (i < source.length && source[i] !== '\n') i++;
    } else if (two === '/*') {
      const end = source.indexOf('*/', i + 2);
      const stop = end < 0 ? source.length : end + 2;
      code += source.slice(i, stop).replace(/[^\n]/g, ' ');
      i = stop;
    } else if (source[i] === '"') {
      i++;
      while (i < source.length && source[i] !== '"' && source[i] !== '\n') {
        if (source[i] === '\\' && i + 1 < source.length) i++;
        i++;
      }
      i++;
      code += '""';
    } else code += source[i++];
  }
  return code;
}

// Candidates are self-contained parametric models: refuse external file includes/imports.
export function hasUnsafeDirective(source) {
  const code = stripScadCommentsAndStrings(source);
  return /\b(include|use)\s*<[^>]*>|\b(import|surface)\s*\(/.test(code);
}

// Parses an ASCII STL into triangle vertices and bounding-box / signed-volume summary.
export function parseAsciiStl(stl) {
  if (typeof stl !== 'string' || !stl.length || Buffer.byteLength(stl) > maxStlBytes) return null;
  const trimmed = stl.trim();
  if (!/^solid\b/.test(trimmed) || !/\bendsolid\b[^\n]*$/.test(trimmed)) return null;
  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity;
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;
  let signedVolume6 = 0;
  const tris = [];
  const vertices = [];
  for (const raw of trimmed.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('solid') || line.startsWith('endsolid')) continue;
    if (line.startsWith('facet normal ') || line === 'outer loop' || line === 'endloop' || line === 'endfacet')
      continue;
    const match = /^vertex\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)\s+([-+0-9.eE]+)$/.exec(line);
    if (!match) return null;
    const x = Number(match[1]);
    const y = Number(match[2]);
    const z = Number(match[3]);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
    vertices.push([x, y, z]);
    if (vertices.length === 3) {
      const [a, b, c] = vertices.splice(0, 3);
      signedVolume6 +=
        a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
      tris.push([a, b, c]);
    }
  }
  if (tris.length < 4 || vertices.length !== 0) return null;
  const sizeX = maxX - minX;
  const sizeY = maxY - minY;
  const sizeZ = maxZ - minZ;
  const volume = Math.abs(signedVolume6) / 6;
  if (!(sizeX > 0 && sizeY > 0 && sizeZ > 0 && volume > 0)) return null;
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  const normalized = tris.map(([a, b, c]) => [
    [a[0] - midX, a[1] - midY, a[2] - minZ],
    [b[0] - midX, b[1] - midY, b[2] - minZ],
    [c[0] - midX, c[1] - midY, c[2] - minZ],
  ]);
  return {
    triangles: tris.length,
    sizeX,
    sizeY,
    sizeZ,
    volume,
    bounds: { minX, maxX, minY, maxY, minZ, maxZ },
    tris: normalized,
  };
}

// Parses an ASCII STL and returns { triangles, sizeX, sizeY, sizeZ, volume } or null if malformed/empty.
export function measureAsciiStl(stl) {
  const parsed = parseAsciiStl(stl);
  if (!parsed) return null;
  return {
    triangles: parsed.triangles,
    sizeX: parsed.sizeX,
    sizeY: parsed.sizeY,
    sizeZ: parsed.sizeZ,
    volume: parsed.volume,
  };
}

// Checks watertightness by verifying every quantized directed half-edge (u -> v) is balanced by (v -> u).
export function isClosedSolid(tris) {
  const q = (v) => `${Math.round(v[0] * 1000)},${Math.round(v[1] * 1000)},${Math.round(v[2] * 1000)}`;
  const edges = new Map();
  let count = 0;
  for (const [a, b, c] of tris) {
    const ka = q(a);
    const kb = q(b);
    const kc = q(c);
    if (ka === kb || kb === kc || kc === ka) continue;
    for (const [u, v] of [
      [ka, kb],
      [kb, kc],
      [kc, ka],
    ]) {
      const key = `${u}|${v}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
      count++;
    }
  }
  if (count < 12) return false;
  for (const [key, n] of edges) {
    const [u, v] = key.split('|');
    if (edges.get(`${v}|${u}`) !== n) return false;
  }
  return true;
}

// Intersects the normalized mesh with horizontal plane z = zSlice, returning 2D segments [[x0, y0], [x1, y1]].
function sliceMeshAtZ(tris, zSlice) {
  const segs = [];
  for (const [a, b, c] of tris) {
    const pts = [];
    const edges = [
      [a, b],
      [b, c],
      [c, a],
    ];
    for (const [p, q] of edges) {
      const pz = p[2] - zSlice;
      const qz = q[2] - zSlice;
      if ((pz <= 0 && qz > 0) || (qz <= 0 && pz > 0)) {
        const t = -pz / (qz - pz);
        pts.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
    if (pts.length === 2) {
      const dx = pts[1][0] - pts[0][0];
      const dy = pts[1][1] - pts[0][1];
      if (dx * dx + dy * dy > 1e-12) segs.push(pts);
    }
  }
  return segs;
}

// 2D even-odd ray-cast point-in-solid check on a slice.
function pointInSlice(px, py, segs) {
  const y = py + 1.37e-5;
  let crossings = 0;
  for (const [[x0, y0], [x1, y1]] of segs) {
    if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
      const xHit = x0 + ((y - y0) / (y1 - y0)) * (x1 - x0);
      if (xHit > px) crossings++;
    }
  }
  return (crossings & 1) === 1;
}

// Nearest positive distance from (ox, oy) along unit direction (dx, dy) to any 2D segment.
function raycast2D(ox, oy, dx, dy, segs) {
  let best = Infinity;
  for (const [[ax, ay], [bx, by]] of segs) {
    const ex = bx - ax;
    const ey = by - ay;
    const denom = dx * ey - dy * ex;
    if (Math.abs(denom) < 1e-12) continue;
    const qpx = ax - ox;
    const qpy = ay - oy;
    const t = (qpx * ey - qpy * ex) / denom;
    const u = (qpx * dy - qpy * dx) / denom;
    if (t > 1e-6 && u >= -1e-6 && u <= 1 + 1e-6 && t < best) best = t;
  }
  return best;
}

// Kåsa algebraic least-squares circle fit on 2D boundary points.
function fitCircle(points) {
  const n = points.length;
  let mx = 0;
  let my = 0;
  for (const [x, y] of points) {
    mx += x;
    my += y;
  }
  mx /= n;
  my /= n;
  let suu = 0,
    suv = 0,
    svv = 0,
    suuu = 0,
    svvv = 0,
    suvv = 0,
    svuu = 0;
  for (const [x, y] of points) {
    const u = x - mx;
    const v = y - my;
    suu += u * u;
    suv += u * v;
    svv += v * v;
    suuu += u * u * u;
    svvv += v * v * v;
    suvv += u * v * v;
    svuu += v * u * u;
  }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-12) return null;
  const rhs1 = 0.5 * (suuu + suvv);
  const rhs2 = 0.5 * (svvv + svuu);
  const uc = (rhs1 * svv - rhs2 * suv) / det;
  const vc = (suu * rhs2 - suv * rhs1) / det;
  const cx = mx + uc;
  const cy = my + vc;
  const r = Math.sqrt(Math.max(0, uc * uc + vc * vc + (suu + svv) / n));
  let maxResidual = 0;
  for (const [x, y] of points) maxResidual = Math.max(maxResidual, Math.abs(Math.hypot(x - cx, y - cy) - r));
  return { cx, cy, r, maxResidual };
}

function checkHole(tris, hole) {
  const rays = 36;
  const maxDist = Math.max(hole.diameter * 2.5, hole.diameter + 4);
  for (const frac of [0.25, 0.5, 0.75]) {
    const z = hole.zMin + frac * (hole.zMax - hole.zMin);
    const segs = sliceMeshAtZ(tris, z);
    if (!segs.length || pointInSlice(hole.cx, hole.cy, segs)) return `hole:${hole.name}:missing`;
    const hits = [];
    for (let k = 0; k < rays; k++) {
      const a = (2 * Math.PI * k) / rays;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const t = raycast2D(hole.cx, hole.cy, dx, dy, segs);
      if (!Number.isFinite(t) || t > maxDist) return `hole:${hole.name}:missing`;
      hits.push([hole.cx + t * dx, hole.cy + t * dy]);
    }
    const fit = fitCircle(hits);
    if (!fit) return `hole:${hole.name}:shape`;
    if (Math.hypot(fit.cx - hole.cx, fit.cy - hole.cy) > hole.centerTolerance + 1e-9) return `hole:${hole.name}:center`;
    if (Math.abs(2 * fit.r - hole.diameter) > hole.diameterTolerance + 1e-9) return `hole:${hole.name}:diameter`;
    if (fit.maxResidual > hole.diameterTolerance + 0.15) return `hole:${hole.name}:shape`;
  }
  return null;
}

function checkSlot(tris, slot) {
  for (const frac of [0.25, 0.5, 0.75]) {
    const z = slot.zMin + frac * (slot.zMax - slot.zMin);
    const segs = sliceMeshAtZ(tris, z);
    if (!segs.length || pointInSlice(slot.cx, slot.cy, segs)) return `slot:${slot.name}:missing`;
    const rPosX = raycast2D(slot.cx, slot.cy, 1, 0, segs);
    const rNegX = raycast2D(slot.cx, slot.cy, -1, 0, segs);
    const rPosY = raycast2D(slot.cx, slot.cy, 0, 1, segs);
    const rNegY = raycast2D(slot.cx, slot.cy, 0, -1, segs);
    if (![rPosX, rNegX, rPosY, rNegY].every(Number.isFinite)) return `slot:${slot.name}:missing`;
    const cx = slot.cx + (rPosX - rNegX) / 2;
    const cy = slot.cy + (rPosY - rNegY) / 2;
    const spanX = rPosX + rNegX;
    const spanY = rPosY + rNegY;
    if (Math.hypot(cx - slot.cx, cy - slot.cy) > slot.tolerance + 1e-9) return `slot:${slot.name}:center`;
    if (Math.abs(spanX - slot.sizeX) > slot.tolerance + 1e-9 || Math.abs(spanY - slot.sizeY) > slot.tolerance + 1e-9)
      return `slot:${slot.name}:size`;
    // Verify slot maintains its width away from the midpoint along its long axis.
    const longAlongY = slot.sizeY >= slot.sizeX;
    const offset = 0.35 * (longAlongY ? slot.sizeY : slot.sizeX);
    for (const sign of [-1, 1]) {
      const px = longAlongY ? slot.cx : slot.cx + sign * offset;
      const py = longAlongY ? slot.cy + sign * offset : slot.cy;
      const wPos = raycast2D(px, py, longAlongY ? 1 : 0, longAlongY ? 0 : 1, segs);
      const wNeg = raycast2D(px, py, longAlongY ? -1 : 0, longAlongY ? 0 : -1, segs);
      const expectedW = longAlongY ? slot.sizeX : slot.sizeY;
      if (!Number.isFinite(wPos) || !Number.isFinite(wNeg) || Math.abs(wPos + wNeg - expectedW) > slot.tolerance + 1e-9)
        return `slot:${slot.name}:size`;
    }
  }
  return null;
}

function triangleGeometry(tris) {
  const out = [];
  for (const [a, b, c] of tris) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2];
    const vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-12) continue;
    out.push({
      a,
      b,
      c,
      area: 0.5 * len,
      normal: [nx / len, ny / len, nz / len],
      centroid: [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3],
    });
  }
  return out;
}

function checkAngle(geom, spec) {
  let matchingArea = 0;
  let weightedDeg = 0;
  for (const f of geom) {
    const deg = (Math.acos(Math.min(1, Math.abs(f.normal[2]))) * 180) / Math.PI;
    if (deg < 1 || deg > 89) continue;
    if (Math.abs(deg - spec.targetDeg) <= spec.toleranceDeg + 1e-9) {
      matchingArea += f.area;
      weightedDeg += deg * f.area;
    }
  }
  if (matchingArea < spec.minArea) return `angle:${spec.name}`;
  const meanDeg = weightedDeg / matchingArea;
  if (Math.abs(meanDeg - spec.targetDeg) > spec.toleranceDeg + 1e-9) return `angle:${spec.name}`;
  return null;
}

// Möller–Trumbore ray-triangle intersection returning positive distance t or Infinity.
function rayTriangleDist(orig, dir, a, b, c) {
  const e1x = b[0] - a[0],
    e1y = b[1] - a[1],
    e1z = b[2] - a[2];
  const e2x = c[0] - a[0],
    e2y = c[1] - a[1],
    e2z = c[2] - a[2];
  const px = dir[1] * e2z - dir[2] * e2y;
  const py = dir[2] * e2x - dir[0] * e2z;
  const pz = dir[0] * e2y - dir[1] * e2x;
  const det = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(det) < 1e-10) return Infinity;
  const inv = 1 / det;
  const tx = orig[0] - a[0],
    ty = orig[1] - a[1],
    tz = orig[2] - a[2];
  const u = (tx * px + ty * py + tz * pz) * inv;
  if (u < -1e-6 || u > 1 + 1e-6) return Infinity;
  const qx = ty * e1z - tz * e1y;
  const qy = tz * e1x - tx * e1z;
  const qz = tx * e1y - ty * e1x;
  const v = (dir[0] * qx + dir[1] * qy + dir[2] * qz) * inv;
  if (v < -1e-6 || u + v > 1 + 1e-6) return Infinity;
  const dist = (e2x * qx + e2y * qy + e2z * qz) * inv;
  return dist > 1e-5 ? dist : Infinity;
}

// Measures minimum opposing-face solid thickness across non-sliver faces (area >= 0.15 mm^2).
export function measureMinWallMm(geom) {
  let minWall = Infinity;
  for (let i = 0; i < geom.length; i++) {
    const f = geom[i];
    if (f.area < 0.15) continue;
    const dir = [-f.normal[0], -f.normal[1], -f.normal[2]];
    const orig = [f.centroid[0] + 0.01 * dir[0], f.centroid[1] + 0.01 * dir[1], f.centroid[2] + 0.01 * dir[2]];
    let best = Infinity;
    for (let j = 0; j < geom.length; j++) {
      if (i === j) continue;
      const g = geom[j];
      const dot = f.normal[0] * g.normal[0] + f.normal[1] * g.normal[1] + f.normal[2] * g.normal[2];
      if (dot > -0.7) continue;
      const t = rayTriangleDist(orig, dir, g.a, g.b, g.c);
      if (t < best) best = t;
    }
    if (Number.isFinite(best)) minWall = Math.min(minWall, best + 0.01);
  }
  return minWall;
}

function unlock(path) {
  try {
    if (!lstatSync(path).isDirectory()) return;
    chmodSync(path, 0o700);
    for (const name of readdirSync(path)) unlock(join(path, name));
  } catch {}
}

function removeWorkspace(workspace) {
  try {
    unlock(workspace);
    rmSync(workspace, { recursive: true, force: true, maxRetries: 3 });
  } catch {}
}

function countChecks(expected) {
  return (
    dimensionKeys.length +
    (expected.closedSolid ? 1 : 0) +
    (expected.minWallMm !== undefined ? 1 : 0) +
    (expected.holes?.length ?? 0) +
    (expected.slots?.length ?? 0) +
    (expected.angles?.length ?? 0)
  );
}

// An executor that rejects (engine missing or its client failing to start) is an infrastructure fault: an `error`
// result that never counts as covering the case.
const executorError = (error, checks) => ({
  status: 'error',
  reason: 'executor-error',
  failedChecks: [],
  message: String(error?.message ?? error),
  checks,
  passed: 0,
  measured: null,
});

/**
 * @param {{ taskDir: string, candidate: string, execute: Function, timeoutMs?: number, setTimer?: (callback: () => void, ms: number) => unknown }} options
 * @returns {Promise<{ status: string, reason: string, checks: number, passed: number, failedChecks: string[], message?: string, measured: Record<'sizeX' | 'sizeY' | 'sizeZ' | 'volume', number> | null }>}
 */
export async function gradeOpenScad({ taskDir, candidate, execute, timeoutMs = 30000, setTimer = setTimeout }) {
  if (typeof candidate !== 'string' || typeof execute !== 'function')
    throw Error('Candidate OpenSCAD source and executor required');
  const task = readOpenScadTask(taskDir);
  const exp = task.expected;
  const checks = countChecks(exp);
  if (!candidate.trim() || hasUnsafeDirective(candidate))
    return {
      status: 'failed',
      reason: hasUnsafeDirective(candidate) ? 'unsafe-directive' : 'build-error',
      failedChecks: hasUnsafeDirective(candidate) ? ['unsafe-directive'] : ['build'],
      checks,
      passed: 0,
      measured: null,
    };
  const workspace = mkdtempSync(join(realpathSync(tmpdir()), 'gauntlet-openscad-'));
  let timer;
  let cleanupDeferred = false;
  try {
    writeFileSync(join(workspace, task.entry), candidate);
    try {
      await execute.prepare?.(openscadArgv);
    } catch (error) {
      return executorError(error, checks);
    }
    const deadline = new Promise((resolve) => {
      timer = setTimer(() => resolve({ timedOut: true }), timeoutMs);
    });
    const executing = Promise.resolve().then(() => execute({ argv: openscadArgv, cwd: workspace, env: {}, timeoutMs }));
    let outcome;
    try {
      outcome = await Promise.race([executing, deadline]);
    } catch (error) {
      return executorError(error, checks);
    }
    if (outcome?.timedOut) {
      cleanupDeferred = true;
      const cleanup = () => removeWorkspace(workspace);
      executing.then(cleanup, cleanup);
      return {
        status: 'failed',
        reason: 'timeout',
        failedChecks: ['timeout'],
        checks,
        passed: 0,
        measured: null,
      };
    }
    const parsed = outcome?.code === 0 ? parseAsciiStl(String(outcome.stdout ?? '')) : null;
    if (!parsed)
      return {
        status: 'failed',
        reason: 'build-error',
        failedChecks: ['build'],
        checks,
        passed: 0,
        measured: null,
      };
    const measured = {
      triangles: parsed.triangles,
      sizeX: parsed.sizeX,
      sizeY: parsed.sizeY,
      sizeZ: parsed.sizeZ,
      volume: parsed.volume,
    };
    const failedChecks = dimensionKeys.filter((key) => {
      const { target, tolerance } = exp[key];
      return Math.abs(measured[key] - target) > tolerance + 1e-9;
    });
    if (exp.closedSolid && !isClosedSolid(parsed.tris)) failedChecks.push('closedSolid');
    const needsGeom = exp.minWallMm !== undefined || (exp.angles?.length ?? 0) > 0;
    const geom = needsGeom ? triangleGeometry(parsed.tris) : null;
    if (exp.minWallMm !== undefined) {
      const wall = measureMinWallMm(geom);
      if (!Number.isFinite(wall) || wall < exp.minWallMm - 0.05) failedChecks.push('minWall');
    }
    for (const hole of exp.holes ?? []) {
      const failure = checkHole(parsed.tris, hole);
      if (failure) failedChecks.push(failure);
    }
    for (const slot of exp.slots ?? []) {
      const failure = checkSlot(parsed.tris, slot);
      if (failure) failedChecks.push(failure);
    }
    for (const angle of exp.angles ?? []) {
      const failure = checkAngle(geom, angle);
      if (failure) failedChecks.push(failure);
    }
    return {
      status: failedChecks.length === 0 ? 'passed' : 'failed',
      reason: failedChecks.length === 0 ? 'all-passed' : 'dimension-mismatch',
      failedChecks,
      checks,
      passed: Math.max(0, checks - failedChecks.length),
      measured,
    };
  } finally {
    clearTimeout(timer);
    if (!cleanupDeferred) removeWorkspace(workspace);
  }
}
