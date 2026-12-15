// Draws the committed input images of the mesh-generation-v1 image-to-3D cases (F-038-T04):
//   node examples/mesh-generation-v1/draw.mjs
// Flat front views of neutral invented objects on a white background, drawn by code: no generated or photographed
// image is committed. Each case's task names its image and sha256; the silhouette check compares the generated mesh's
// front view with the foreground drawn here.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const here = join(dirname(fileURLToPath(import.meta.url)), 'images');
const size = 512;
const white = [255, 255, 255];

function canvas() {
  const px = new Uint8Array(size * size * 3);
  px.fill(255);
  return px;
}
const put = (px, x, y, colour) => {
  if (x >= 0 && y >= 0 && x < size && y < size) px.set(colour, (y * size + x) * 3);
};
const rect = (px, x0, y0, x1, y1, colour) => {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) put(px, x, y, colour);
};
const ellipse = (px, cx, cy, rx, ry, colour, keep = () => true) => {
  for (let y = cy - ry; y <= cy + ry; y++)
    for (let x = cx - rx; x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && keep(x, y)) put(px, x, y, colour);
};

function png(px) {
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
  const rows = [];
  for (let y = 0; y < size; y++)
    rows.push(Buffer.from([0]), Buffer.from(px.subarray(y * size * 3, (y + 1) * size * 3)));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const scenes = {
  // A stylised standing character: round head, tunic, arms and legs.
  'character-regression': (px) => {
    ellipse(px, 256, 120, 56, 56, [236, 190, 150]);
    rect(px, 196, 176, 316, 330, [60, 120, 200]);
    rect(px, 150, 186, 196, 300, [236, 190, 150]);
    rect(px, 316, 186, 362, 300, [236, 190, 150]);
    rect(px, 206, 330, 248, 440, [70, 60, 50]);
    rect(px, 264, 330, 306, 440, [70, 60, 50]);
  },
  // A wooden crate with darker planks.
  'crate-regression': (px) => {
    rect(px, 136, 136, 376, 376, [170, 120, 70]);
    for (const y of [136, 216, 296]) rect(px, 136, y, 376, y + 10, [110, 75, 40]);
    rect(px, 136, 366, 376, 376, [110, 75, 40]);
  },
  // A drone canopy shell from the front: a half dome on a flat base.
  'canopy-regression': (px) => {
    ellipse(px, 256, 330, 170, 170, [150, 150, 160], (_x, y) => y <= 330);
    rect(px, 86, 330, 426, 350, [120, 120, 130]);
  },
  // A lantern: a cap, a glass body with a frame and a ring on top.
  'lantern-holdout': (px) => {
    ellipse(px, 256, 90, 30, 30, [60, 60, 60]);
    ellipse(px, 256, 90, 18, 18, white);
    rect(px, 196, 118, 316, 150, [60, 60, 60]);
    rect(px, 206, 150, 306, 380, [250, 210, 110]);
    for (const x of [206, 296]) rect(px, x, 150, x + 10, 380, [60, 60, 60]);
    rect(px, 186, 380, 326, 410, [60, 60, 60]);
  },
};

mkdirSync(here, { recursive: true });
for (const [name, draw] of Object.entries(scenes)) {
  const px = canvas();
  draw(px);
  writeFileSync(join(here, name + '.png'), png(px));
}
