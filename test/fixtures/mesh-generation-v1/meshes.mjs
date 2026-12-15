// Mesh fixtures for the mesh-generation-v1 grader and runner tests (F-038-T03), built by code at test time: no
// generated mesh or image is committed. box() writes a GLB 2.0 (one triangle primitive, optional embedded PNG
// base-colour texture); inputPng() draws a flat input image (a dark rectangle on white) the silhouette is compared with.
import { crc32, deflateSync } from 'node:zlib';

export function png(width, height, pixel) {
  const chunk = (type, data) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const rows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 3);
    for (let x = 0; x < width; x++) row.set(pixel(x, y), 1 + x * 3);
    rows.push(row);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// A dark rectangle of the given width and height (pixels) centred on a white square canvas.
export function inputPng(rectWidth, rectHeight, size = 256) {
  const x0 = (size - rectWidth) / 2,
    y0 = (size - rectHeight) / 2;
  return png(size, size, (x, y) =>
    x >= x0 && x < x0 + rectWidth && y >= y0 && y < y0 + rectHeight ? [40, 60, 90] : [255, 255, 255],
  );
}

// Triangles of an axis-aligned box centred on the origin, each face split into n x n quads, outward winding.
// omit names faces to leave out ('top' makes the mesh open).
export function boxTriangles([w, h, d], n = 1, omit = []) {
  const faces = {
    front: [
      [0, 0, 1],
      [1, 0, 0],
      [0, 1, 0],
    ],
    back: [
      [0, 0, -1],
      [-1, 0, 0],
      [0, 1, 0],
    ],
    right: [
      [1, 0, 0],
      [0, 0, -1],
      [0, 1, 0],
    ],
    left: [
      [-1, 0, 0],
      [0, 0, 1],
      [0, 1, 0],
    ],
    top: [
      [0, 1, 0],
      [1, 0, 0],
      [0, 0, -1],
    ],
    bottom: [
      [0, -1, 0],
      [1, 0, 0],
      [0, 0, 1],
    ],
  };
  const half = [w / 2, h / 2, d / 2];
  const point = (normal, u, v, s, t) => [0, 1, 2].map((k) => (normal[k] + u[k] * s + v[k] * t) * half[k]);
  const tris = [];
  for (const [name, [normal, u, v]] of Object.entries(faces)) {
    if (omit.includes(name)) continue;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const s0 = -1 + (2 * i) / n,
          s1 = -1 + (2 * (i + 1)) / n,
          t0 = -1 + (2 * j) / n,
          t1 = -1 + (2 * (j + 1)) / n;
        const a = point(normal, u, v, s0, t0),
          b = point(normal, u, v, s1, t0),
          c = point(normal, u, v, s1, t1),
          e = point(normal, u, v, s0, t1);
        tris.push([a, b, c], [a, c, e]);
      }
  }
  return tris;
}

export function glb(tris, { texture = true } = {}) {
  const positions = new Float32Array(tris.flat(2));
  const indices = new Uint32Array(positions.length / 3).map((_, i) => i);
  const image = texture ? png(4, 4, () => [200, 120, 40]) : Buffer.alloc(0);
  const pad = (buffer, fill) => Buffer.concat([buffer, Buffer.alloc((4 - (buffer.length % 4)) % 4, fill)]);
  const parts = [Buffer.from(positions.buffer), Buffer.from(indices.buffer), pad(image, 0)];
  const offsets = [0, parts[0].length, parts[0].length + parts[1].length];
  const bin = Buffer.concat(parts);
  const min = [0, 1, 2].map((k) => Math.min(...tris.flat().map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...tris.flat().map((p) => p[k])));
  const json = {
    asset: { version: '2.0', generator: 'gauntlet fixture' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [
      { primitives: [{ attributes: { POSITION: 0 }, indices: 1, mode: 4, ...(texture ? { material: 0 } : {}) }] },
    ],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: parts[0].length },
      { buffer: 0, byteOffset: offsets[1], byteLength: parts[1].length },
      ...(texture ? [{ buffer: 0, byteOffset: offsets[2], byteLength: image.length }] : []),
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: positions.length / 3, type: 'VEC3', min, max },
      { bufferView: 1, componentType: 5125, count: indices.length, type: 'SCALAR' },
    ],
    ...(texture
      ? {
          materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }],
          textures: [{ source: 0 }],
          images: [{ bufferView: 2, mimeType: 'image/png' }],
        }
      : {}),
  };
  const text = pad(Buffer.from(JSON.stringify(json)), 0x20);
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'latin1');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + text.length + 8 + bin.length, 8);
  const chunkHeader = (length, type) => {
    const value = Buffer.alloc(8);
    value.writeUInt32LE(length, 0);
    value.write(type, 4, 'latin1');
    return value;
  };
  return Buffer.concat([header, chunkHeader(text.length, 'JSON'), text, chunkHeader(bin.length, 'BIN\0'), bin]);
}
