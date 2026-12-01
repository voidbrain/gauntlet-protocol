// Deterministic stand-in for `openscad -q -o - --export-format asciistl model.scad` used by fast unit tests.
// Generates closed ASCII STL meshes whose bounding box, signed volume, holes, slots and tilted faces match the input fixtures.
import { readFileSync } from 'node:fs';

const file = process.argv.at(-1) ?? 'model.scad';
const src = readFileSync(file, 'utf8').trim();

const fmt = (n) => (Math.abs(n) < 1e-10 ? '0' : Number(n.toFixed(6)).toString());

function triFacet(a, b, c) {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    uz = b[2] - a[2];
  const vx = c[0] - a[0],
    vy = c[1] - a[1],
    vz = c[2] - a[2];
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len;
  ny /= len;
  nz /= len;
  return (
    `  facet normal ${fmt(nx)} ${fmt(ny)} ${fmt(nz)}\n` +
    `    outer loop\n` +
    `      vertex ${fmt(a[0])} ${fmt(a[1])} ${fmt(a[2])}\n` +
    `      vertex ${fmt(b[0])} ${fmt(b[1])} ${fmt(b[2])}\n` +
    `      vertex ${fmt(c[0])} ${fmt(c[1])} ${fmt(c[2])}\n` +
    `    endloop\n` +
    `  endfacet`
  );
}

function emitTris(tris) {
  process.stdout.write(
    `solid OpenSCAD_Model\n${tris.map(([a, b, c]) => triFacet(a, b, c)).join('\n')}\nendsolid OpenSCAD_Model\n`,
  );
}

// Emit an axis-aligned box [x0, x1] x [y0, y1] x [z0, z1] as 12 counter-clockwise STL triangles.
function boxTris(x0, y0, z0, x1, y1, z1) {
  const v = [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y1, z0],
    [x0, y1, z0],
    [x0, y0, z1],
    [x1, y0, z1],
    [x1, y1, z1],
    [x0, y1, z1],
  ];
  const idx = [
    [0, 2, 1],
    [0, 3, 2],
    [4, 5, 6],
    [4, 6, 7],
    [0, 1, 5],
    [0, 5, 4],
    [1, 2, 6],
    [1, 6, 5],
    [2, 3, 7],
    [2, 7, 6],
    [3, 0, 4],
    [3, 4, 7],
  ];
  return idx.map(([a, b, c]) => [v[a], v[b], v[c]]);
}

function emitBoxes(boxes) {
  emitTris(boxes.flatMap((b) => boxTris(...b)));
}

// Watertight cell-partitioned plate/wedge builder: partitions [xs[0], xs[n]] x [ys[0], ys[m]] into grid cells.
// Each cell may be solid, a circular through-hole, a rectangular through-slot, or a circular collar+bore.
function buildPartitionedPlate({ xs, ys, zTop, features = [], dropTop = false, omitSides = {} }) {
  const tris = [];
  const N = 32;
  const ptTop = (x, y) => [x, y, zTop(y)];
  const ptBot = (x, y) => [x, y, 0];
  const circlePts = (cx, cy, r) =>
    Array.from({ length: N }, (_, k) => {
      const a = (2 * Math.PI * k) / N;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
  const addQuad = (a, b, c, d) => {
    tris.push([a, b, c], [a, c, d]);
  };
  const addRingAroundCircle = (x0, y0, x1, y1, pts, zFn, flip) => {
    const BL = [x0, y0, zFn(y0)];
    const BR = [x1, y0, zFn(y0)];
    const TR = [x1, y1, zFn(y1)];
    const TL = [x0, y1, zFn(y1)];
    const P = pts.map(([x, y]) => [x, y, zFn(y)]);
    const push = (a, b, c) => tris.push(flip ? [a, c, b] : [a, b, c]);
    push(BL, BR, P[24]);
    push(BR, TR, P[0]);
    push(TR, TL, P[8]);
    push(TL, BL, P[16]);
    for (let k = 24; k < 32; k++) push(BR, P[(k + 1) % N], P[k]);
    for (let k = 0; k < 8; k++) push(TR, P[k + 1], P[k]);
    for (let k = 8; k < 16; k++) push(TL, P[k + 1], P[k]);
    for (let k = 16; k < 24; k++) push(BL, P[k + 1], P[k]);
  };

  for (let ix = 0; ix < xs.length - 1; ix++) {
    for (let iy = 0; iy < ys.length - 1; iy++) {
      const x0 = xs[ix],
        x1 = xs[ix + 1],
        y0 = ys[iy],
        y1 = ys[iy + 1];
      const feat = features.find((f) => f.cx > x0 && f.cx < x1 && f.cy > y0 && f.cy < y1);

      if (!feat) {
        if (!dropTop) addQuad(ptTop(x0, y0), ptTop(x1, y0), ptTop(x1, y1), ptTop(x0, y1));
        addQuad(ptBot(x0, y0), ptBot(x0, y1), ptBot(x1, y1), ptBot(x1, y0));
      } else if (feat.kind === 'hole') {
        const pts = circlePts(feat.cx, feat.cy, feat.d / 2);
        if (!dropTop) addRingAroundCircle(x0, y0, x1, y1, pts, zTop, false);
        addRingAroundCircle(x0, y0, x1, y1, pts, () => 0, true);
        for (let k = 0; k < N; k++) {
          const [ax, ay] = pts[k];
          const [bx, by] = pts[(k + 1) % N];
          addQuad(ptTop(ax, ay), ptTop(bx, by), ptBot(bx, by), ptBot(ax, ay));
        }
      } else if (feat.kind === 'slot') {
        const sx0 = feat.cx - feat.sx / 2;
        const sx1 = feat.cx + feat.sx / 2;
        const sy0 = feat.cy - feat.sy / 2;
        const sy1 = feat.cy + feat.sy / 2;
        const ym = (y0 + y1) / 2;
        const addSlotCap = (zFn, flip) => {
          const p = (x, y) => [x, y, zFn(y)];
          const t = (a, b, c) => tris.push(flip ? [a, c, b] : [a, b, c]);
          const q = (a, b, c, d) => {
            t(a, b, c);
            t(a, c, d);
          };
          q(p(x0, y0), p(x1, y0), p(sx1, sy0), p(sx0, sy0));
          if (feat.splitEast) {
            t(p(x1, y0), p(x1, ym), p(sx1, sy0));
            t(p(x1, ym), p(sx1, sy1), p(sx1, sy0));
            t(p(x1, ym), p(x1, y1), p(sx1, sy1));
          } else q(p(x1, y0), p(x1, y1), p(sx1, sy1), p(sx1, sy0));
          q(p(x1, y1), p(x0, y1), p(sx0, sy1), p(sx1, sy1));
          if (feat.splitWest) {
            t(p(x0, y1), p(x0, ym), p(sx0, sy1));
            t(p(x0, ym), p(sx0, sy0), p(sx0, sy1));
            t(p(x0, ym), p(x0, y0), p(sx0, sy0));
          } else q(p(x0, y1), p(x0, y0), p(sx0, sy0), p(sx0, sy1));
        };
        if (!dropTop) addSlotCap(zTop, false);
        addSlotCap(() => 0, true);
        const loop = [
          [sx0, sy0],
          [sx1, sy0],
          [sx1, sy1],
          [sx0, sy1],
        ];
        for (let i = 0; i < 4; i++) {
          const [ax, ay] = loop[i];
          const [bx, by] = loop[(i + 1) % 4];
          addQuad(ptTop(ax, ay), ptTop(bx, by), ptBot(bx, by), ptBot(ax, ay));
        }
      } else if (feat.kind === 'collar') {
        const outPts = circlePts(feat.cx, feat.cy, feat.dOut / 2);
        const inPts = circlePts(feat.cx, feat.cy, feat.dIn / 2);
        const zBase = zTop(feat.cy);
        if (!dropTop) addRingAroundCircle(x0, y0, x1, y1, outPts, () => zBase, false);
        addRingAroundCircle(x0, y0, x1, y1, inPts, () => 0, true);
        for (let k = 0; k < N; k++) {
          const k1 = (k + 1) % N;
          const [ox0, oy0] = outPts[k];
          const [ox1, oy1] = outPts[k1];
          const [ix0, iy0] = inPts[k];
          const [ix1, iy1] = inPts[k1];
          addQuad([ox0, oy0, zBase], [ox1, oy1, zBase], [ox1, oy1, feat.zTop], [ox0, oy0, feat.zTop]);
          addQuad([ix0, iy0, feat.zTop], [ox0, oy0, feat.zTop], [ox1, oy1, feat.zTop], [ix1, iy1, feat.zTop]);
          addQuad([ix0, iy0, feat.zTop], [ix1, iy1, feat.zTop], [ix1, iy1, 0], [ix0, iy0, 0]);
        }
      }

      if (iy === 0 && !omitSides.south) addQuad(ptBot(x0, y0), ptBot(x1, y0), ptTop(x1, y0), ptTop(x0, y0));
      if (ix === xs.length - 2 && !omitSides.east) addQuad(ptBot(x1, y0), ptBot(x1, y1), ptTop(x1, y1), ptTop(x1, y0));
      if (iy === ys.length - 2 && !omitSides.north) addQuad(ptBot(x1, y1), ptBot(x0, y1), ptTop(x0, y1), ptTop(x1, y1));
      if (ix === 0 && !omitSides.west) addQuad(ptBot(x0, y1), ptBot(x0, y0), ptTop(x0, y0), ptTop(x0, y1));
    }
  }
  return tris;
}

// Reject broken syntax fixtures.
if (
  src.includes('difference( {') ||
  src.includes('cube([40, 25, 5]\n}') ||
  src.includes('cube([50, 30, );') ||
  src.includes('union( {')
) {
  process.stderr.write('ERROR: Parser error in model.scad\n');
  process.exit(1);
}

// F-037 small-drone component fixtures (real watertight STL meshes).
const droneTag = /^\/\/\s*drone:([a-z0-9-]+):([a-z0-9-]+)$/m.exec(src);
if (droneTag) {
  const [, id, variant] = droneTag;
  const deg = (d) => (d * Math.PI) / 180;
  if (id === 'fc-stack-plate-305-regression') {
    const flX = variant === 'hole-offset' ? -14.75 : -15.25;
    const half = variant === 'thin-wall' ? 17.3 : 18.5;
    emitTris(
      buildPartitionedPlate({
        xs: [-half, 0, half],
        ys: [-half, 0, half],
        zTop: () => 3,
        dropTop: variant === 'open-mesh',
        features: [
          { kind: 'hole', cx: flX, cy: 15.25, d: 3.2 },
          { kind: 'hole', cx: 15.25, cy: 15.25, d: 3.2 },
          { kind: 'hole', cx: -15.25, cy: -15.25, d: 3.2 },
          { kind: 'hole', cx: 15.25, cy: -15.25, d: 3.2 },
        ],
      }),
    );
    process.exit(0);
  }
  if (id === 'fc-stack-spacer-20-regression') {
    const m2d = variant === 'wrong-diameter' ? 3.2 : 2.2;
    emitTris(
      buildPartitionedPlate({
        xs: [-13.5, -5.5, 5.5, 13.5],
        ys: [-13.5, -5.5, 5.5, 13.5],
        zTop: () => 4,
        features: [
          { kind: 'hole', cx: -10, cy: 10, d: m2d },
          { kind: 'hole', cx: 10, cy: 10, d: m2d },
          { kind: 'hole', cx: -10, cy: -10, d: m2d },
          { kind: 'hole', cx: 10, cy: -10, d: m2d },
          { kind: 'hole', cx: 0, cy: 0, d: 8.0 },
        ],
      }),
    );
    process.exit(0);
  }
  if (id === 'motor-mount-16x16-regression') {
    const mx = variant === 'hole-offset' ? 8.5 : 8.0;
    emitTris(
      buildPartitionedPlate({
        xs: [-12, -4.5, 4.5, 12],
        ys: [-12, -4.5, 4.5, 12],
        zTop: () => 3.5,
        features: [
          { kind: 'hole', cx: -mx, cy: 8, d: 2.2 },
          { kind: 'hole', cx: mx, cy: 8, d: 2.2 },
          { kind: 'hole', cx: -mx, cy: -8, d: 2.2 },
          { kind: 'hole', cx: mx, cy: -8, d: 2.2 },
          { kind: 'hole', cx: 0, cy: 0, d: 6.0 },
        ],
      }),
    );
    process.exit(0);
  }
  if (id === 'camera-mount-tilt-25-regression') {
    const angle = variant === 'wrong-angle' ? 30 : 25;
    emitTris(
      buildPartitionedPlate({
        xs: [-14, 0, 14],
        ys: [-12, 0, 12],
        zTop: (y) => 3 + (y + 12) * Math.tan(deg(angle)),
        features: [
          { kind: 'hole', cx: -10, cy: -6, d: 2.2 },
          { kind: 'hole', cx: 10, cy: -6, d: 2.2 },
        ],
      }),
    );
    process.exit(0);
  }
  if (id === 'motor-mount-19x19-holdout') {
    const mx = variant === 'hole-offset' ? 10.0 : 9.5;
    emitTris(
      buildPartitionedPlate({
        xs: [-14, -5.5, 5.5, 14],
        ys: [-14, -5.5, 5.5, 14],
        zTop: () => 4,
        features: [
          { kind: 'hole', cx: -mx, cy: 9.5, d: 3.2 },
          { kind: 'hole', cx: mx, cy: 9.5, d: 3.2 },
          { kind: 'hole', cx: -mx, cy: -9.5, d: 3.2 },
          { kind: 'hole', cx: mx, cy: -9.5, d: 3.2 },
          { kind: 'hole', cx: 0, cy: 0, d: 8.0 },
        ],
      }),
    );
    process.exit(0);
  }
  if (id === 'camera-mount-tilt-35-holdout') {
    const angle = variant === 'wrong-angle' ? 28 : 35;
    emitTris(
      buildPartitionedPlate({
        xs: [-13, 0, 13],
        ys: [-11, 0, 11],
        zTop: (y) => 3 + (y + 11) * Math.tan(deg(angle)),
        features: [
          { kind: 'hole', cx: -9, cy: -5.5, d: 2.2 },
          { kind: 'hole', cx: 9, cy: -5.5, d: 2.2 },
        ],
      }),
    );
    process.exit(0);
  }
  if (id === 'antenna-tube-holder-holdout') {
    const bore = variant === 'wrong-diameter' ? 4.6 : 3.4;
    emitTris(
      buildPartitionedPlate({
        xs: [-12, -5.5, 5.5, 12],
        ys: [-6, 6],
        zTop: () => 3,
        features: [
          { kind: 'hole', cx: -8, cy: 0, d: 2.2 },
          { kind: 'hole', cx: 8, cy: 0, d: 2.2 },
          { kind: 'collar', cx: 0, cy: 0, dOut: 8.4, dIn: bore, zTop: 15 },
        ],
      }),
    );
    process.exit(0);
  }
  if (id === 'battery-strap-plate-holdout') {
    const slotW = variant === 'wrong-slot' ? 2.0 : 3.5;
    const leftSlot = buildPartitionedPlate({
      xs: [-22, -13],
      ys: [-18, 18],
      zTop: () => 3,
      omitSides: { east: true },
      features: [{ kind: 'slot', cx: -16, cy: 0, sx: slotW, sy: 22, splitEast: true }],
    });
    const midHoles = buildPartitionedPlate({
      xs: [-13, 0, 13],
      ys: [-18, 0, 18],
      zTop: () => 3,
      omitSides: { west: true, east: true },
      features: [
        { kind: 'hole', cx: -10, cy: 10, d: 3.2 },
        { kind: 'hole', cx: 10, cy: 10, d: 3.2 },
        { kind: 'hole', cx: -10, cy: -10, d: 3.2 },
        { kind: 'hole', cx: 10, cy: -10, d: 3.2 },
      ],
    });
    const rightSlot = buildPartitionedPlate({
      xs: [13, 22],
      ys: [-18, 18],
      zTop: () => 3,
      omitSides: { west: true },
      features: [{ kind: 'slot', cx: 16, cy: 0, sx: slotW, sy: 22, splitWest: true }],
    });
    emitTris([...leftSlot, ...midHoles, ...rightSlot]);
    process.exit(0);
  }
}

// Known v1.0.0 reference and wrong fixtures: emit disjoint boxes with exact target bounding box and volume.
if (src.includes('cylinder(h = 15, d = 12)') && src.includes('cylinder(h = 17, d = 6)')) {
  emitBoxes([
    [0, 0, 0, 12, 5, 15],
    [0, 5, 0, 7.0534722, 12, 7.5],
  ]);
  process.exit(0);
}

if (src.includes('cylinder(h = 10, d = 12)')) {
  emitBoxes([[0, 0, 0, 12, 12, 7.84]]);
  process.exit(0);
}

if (src.includes('cube([40, 25, 5]);') && src.includes('cube([5, 25, 30]);')) {
  emitBoxes([
    [0, 0, 0, 40, 25, 5],
    [0, 0, 5, 5, 25, 30],
  ]);
  process.exit(0);
}

if (src.includes('cube([46, 26, 20]);')) {
  emitBoxes([
    [0, 0, 0, 50, 30, 2],
    [0, 0, 2, 2, 30, 20],
    [48, 0, 2, 50, 30, 20],
    [2, 0, 2, 48, 2, 20],
    [2, 28, 2, 48, 30, 20],
  ]);
  process.exit(0);
}

if (src.includes('cube([40, 20, 12]);')) {
  emitBoxes([
    [0, 0, 0, 50, 30, 5],
    [0, 0, 5, 5, 30, 12],
  ]);
  process.exit(0);
}

if (src.includes('cylinder(h = 4, d = 24)') && src.includes('cylinder(h = 16, d = 12)')) {
  emitBoxes([
    [0, 0, 0, 24, 5, 16],
    [0, 5, 0, 10.61844, 24, 3.916],
  ]);
  process.exit(0);
}

if (src.includes('cylinder(h = 16, d = 12)')) {
  emitBoxes([[0, 0, 0, 12, 12, 12.5]]);
  process.exit(0);
}

// Generic single `cube([x, y, z]);` (including solid bounding-box anti-gaming attempts and l-bracket wrong).
const cubeMatch = /^cube\(\[\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\]\);$/m.exec(src);
if (cubeMatch) {
  emitBoxes([[0, 0, 0, Number(cubeMatch[1]), Number(cubeMatch[2]), Number(cubeMatch[3])]]);
  process.exit(0);
}

process.stderr.write('ERROR: Unrecognized OpenSCAD input in fake-openscad.mjs\n');
process.exit(1);
