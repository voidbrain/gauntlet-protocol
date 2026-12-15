// Draws the vision-v1 fixture images (F-035-T03; design: docs/decisions/vision-pack.md, "Fixtures"):
//   node examples/vision-v1/draw.mjs [--out=<folder>]
// Every image is drawn by this code from flat shapes and a 5x7 block font with the Italian accented capitals: no
// generated image, no photo, no metadata chunk (so no EXIF). The PNG encoder is written here (palette colours, Up
// filter, fixed-Huffman deflate with runs) so the bytes are the same on every Node version, not only on one zlib.
// Writes images/<name>.png and images.json (sha256, size and what each image shows) next to this file, or into --out.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';

const palette = {
  white: [255, 255, 255],
  black: [0, 0, 0],
  grey: [150, 150, 150],
  light: [225, 225, 225],
  red: [220, 40, 40],
  blue: [40, 80, 220],
  green: [40, 160, 60],
  yellow: [235, 200, 30],
};
const index = Object.fromEntries(Object.keys(palette).map((name, i) => [name, i]));

function canvas(width, height, colour) {
  return { width, height, px: new Uint8Array(width * height).fill(index[colour]) };
}
const put = (c, x, y, colour) => {
  if (x >= 0 && y >= 0 && x < c.width && y < c.height) c.px[y * c.width + x] = index[colour];
};
function rect(c, x0, y0, x1, y1, colour) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) put(c, x, y, colour);
}
function circle(c, cx, cy, r, colour) {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) put(c, x, y, colour);
}
// An upright isosceles triangle inside the box [cx - r, cx + r] x [cy - r, cy + r].
function triangle(c, cx, cy, r, colour) {
  for (let y = cy - r; y <= cy + r; y++) {
    const half = Math.round(((y - (cy - r)) / (2 * r)) * r);
    for (let x = cx - half; x <= cx + half; x++) put(c, x, y, colour);
  }
}
const square = (c, cx, cy, r, colour) => rect(c, cx - r, cy - r, cx + r, cy + r, colour);

// 5x7 capitals, digits and punctuation; an accented capital adds its mark on the two rows above.
const glyphs = {
  A: '01110 10001 10001 11111 10001 10001 10001',
  B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111',
  F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111',
  H: '10001 10001 10001 11111 10001 10001 10001',
  I: '01110 00100 00100 00100 00100 00100 01110',
  J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001',
  L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 11001 10101 10011 10001 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101',
  R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110',
  T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 10101 01010',
  X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100',
  Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110',
  1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00010 00100 01000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110',
  4: '00010 00110 01010 10010 11111 00010 00010',
  5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110',
  7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100',
  ' ': '00000 00000 00000 00000 00000 00000 00000',
  '.': '00000 00000 00000 00000 00000 01100 01100',
  ',': '00000 00000 00000 00000 00000 00100 01000',
  ':': '00000 01100 01100 00000 01100 01100 00000',
  '?': '01110 10001 00001 00010 00100 00000 00100',
  '!': '00100 00100 00100 00100 00100 00000 00100',
};
const marks = { grave: '01000 00100', acute: '00010 00100' };
const accented = { À: ['A', 'grave'], È: ['E', 'grave'], É: ['E', 'acute'], Ì: ['I', 'grave'], Ò: ['O', 'grave'] };
accented['Ù'] = ['U', 'grave'];
function rows(letter) {
  const [base, mark] = accented[letter] ?? [letter, null];
  if (!glyphs[base]) throw Error('No glyph for ' + letter);
  return [...(mark ? marks[mark] : '00000 00000').split(' '), ...glyphs[base].split(' ')];
}
// Writes one line centred on (cx, cy); each glyph cell is 6 x 9 units of `scale` pixels.
function text(c, line, cx, cy, scale, colour) {
  let x = Math.round(cx - (line.length * 6 * scale - scale) / 2);
  const y = Math.round(cy - (9 * scale) / 2);
  for (const letter of line) {
    rows(letter).forEach((row, r) =>
      [...row].forEach((bit, k) => {
        if (bit === '1') rect(c, x + k * scale, y + r * scale, x + (k + 1) * scale, y + (r + 1) * scale, colour);
      }),
    );
    x += 6 * scale;
  }
}

// Fixed-Huffman deflate (RFC 1951) of literals and distance-1 runs, in a zlib wrapper (RFC 1950).
const lengthBase = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163];
lengthBase.push(195, 227, 258);
const lengthExtra = lengthBase.map((_, i) => (i < 8 || i === 28 ? 0 : Math.floor((i - 4) / 4)));
function zlib(data) {
  const out = [0x78, 0x01];
  let acc = 0,
    used = 0;
  const bits = (value, count) => {
    for (let i = 0; i < count; i++) {
      acc |= ((value >> i) & 1) << used;
      if (++used === 8) (out.push(acc), (acc = 0), (used = 0));
    }
  };
  const huffman = (code, count) => {
    for (let i = count - 1; i >= 0; i--) bits((code >> i) & 1, 1);
  };
  const symbol = (s) =>
    s < 144
      ? huffman(0x30 + s, 8)
      : s < 256
        ? huffman(0x190 + s - 144, 9)
        : s < 280
          ? huffman(s - 256, 7)
          : huffman(0xc0 + s - 280, 8);
  bits(1, 1);
  bits(1, 2);
  for (let i = 0; i < data.length;) {
    let run = 0;
    if (i > 0) while (run < 258 && i + run < data.length && data[i + run] === data[i - 1]) run++;
    if (run >= 3) {
      let k = lengthBase.length - 1;
      while (lengthBase[k] > run) k--;
      symbol(257 + k);
      bits(run - lengthBase[k], lengthExtra[k]);
      huffman(0, 5);
      i += run;
    } else symbol(data[i++]);
  }
  symbol(256);
  if (used) out.push(acc);
  let a = 1,
    b = 0;
  for (const byte of data) ((a = (a + byte) % 65521), (b = (b + a) % 65521));
  const adler = Buffer.alloc(4);
  adler.writeUInt32BE(((b << 16) | a) >>> 0);
  return Buffer.concat([Buffer.from(out), adler]);
}

function encode({ width, height, px }) {
  const chunk = (type, body) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(body.length);
    const typed = Buffer.concat([Buffer.from(type, 'latin1'), body]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(typed));
    return Buffer.concat([length, typed, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 3, 0, 0, 0], 8);
  const raw = Buffer.alloc(height * (width + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (width + 1)] = 2;
    for (let x = 0; x < width; x++)
      raw[y * (width + 1) + 1 + x] = (px[y * width + x] - (y ? px[(y - 1) * width + x] : 0)) & 0xff;
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('PLTE', Buffer.from(Object.values(palette).flat())),
    chunk('IDAT', zlib(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const grid = (count, columns, x0, y0, step) =>
  Array.from({ length: count }, (_, i) => [x0 + (i % columns) * step, y0 + Math.floor(i / columns) * step]);
function counted(shapes) {
  const c = canvas(512, 512, 'white');
  shapes.forEach(([draw, colour], i) => {
    const [x, y] = grid(shapes.length, 4, 80, 80, 116)[i];
    draw(c, x, y, 40, colour);
  });
  return c;
}
function printed(lines) {
  const c = canvas(768, 320, 'grey');
  rect(c, 24, 24, 744, 296, 'black');
  rect(c, 32, 32, 736, 288, 'white');
  lines.forEach((line, i) => text(c, line, 384, 160 + (i - (lines.length - 1) / 2) * 90, 6, 'black'));
  return c;
}
// A bar chart on a 0 to 50 axis with a labelled grid line every 10 and a letter under each bar.
function chart(values) {
  const c = canvas(640, 480, 'white');
  const y = (v) => 420 - v * 7;
  for (let v = 0; v <= 50; v += 10) {
    rect(c, 80, y(v), 600, y(v) + 1, v ? 'light' : 'black');
    text(c, String(v), 50, y(v), 2, 'black');
  }
  rect(c, 80, y(50), 81, y(0) + 1, 'black');
  values.forEach((v, i) => {
    const x = 120 + i * 120;
    rect(c, x, y(v), x + 80, y(0), 'blue');
    text(c, String.fromCharCode(65 + i), x + 40, 448, 3, 'black');
  });
  return c;
}
function colours(shapes) {
  const c = canvas(640, 320, 'white');
  shapes.forEach(([draw, colour], i) => draw(c, 120 + i * 200, 160, 70, colour));
  return c;
}

const scenes = {
  'count-circles-regression': [
    '5 red circles and 3 blue circles',
    () =>
      counted([
        [circle, 'red'],
        [circle, 'blue'],
        [circle, 'red'],
        [circle, 'red'],
        [circle, 'blue'],
        [circle, 'red'],
        [circle, 'blue'],
        [circle, 'red'],
      ]),
  ],
  'count-squares-holdout': [
    '7 green squares and 2 red squares',
    () =>
      counted([
        [square, 'green'],
        [square, 'green'],
        [square, 'red'],
        [square, 'green'],
        [square, 'green'],
        [square, 'green'],
        [square, 'red'],
        [square, 'green'],
        [square, 'green'],
      ]),
  ],
  'shape-colour-regression': [
    'left to right: a red circle, a blue square, a green triangle',
    () =>
      colours([
        [circle, 'red'],
        [square, 'blue'],
        [triangle, 'green'],
      ]),
  ],
  'shape-colour-holdout': [
    'left to right: a blue triangle, a yellow circle, a red square',
    () =>
      colours([
        [triangle, 'blue'],
        [circle, 'yellow'],
        [square, 'red'],
      ]),
  ],
  'text-it-regression': ['printed: IL CAFFÈ È PRONTO', () => printed(['IL CAFFÈ È PRONTO'])],
  'text-it-holdout': [
    'printed: PERCHÉ PIÙ TARDI? / LA CITTÀ DORME',
    () => printed(['PERCHÉ PIÙ TARDI?', 'LA CITTÀ DORME']),
  ],
  'text-en-regression': ['printed: PLATFORM 4 CLOSED', () => printed(['PLATFORM 4 CLOSED'])],
  'text-en-holdout': ['printed: KEEP THE DOOR SHUT / AFTER 9 PM', () => printed(['KEEP THE DOOR SHUT', 'AFTER 9 PM'])],
  'bar-chart-regression': ['bars A=20, B=35, C=10, D=45 on a 0 to 50 axis', () => chart([20, 35, 10, 45])],
  'bar-chart-holdout': ['bars A=30, B=15, C=40, D=25 on a 0 to 50 axis', () => chart([30, 15, 40, 25])],
};

const here = dirname(fileURLToPath(import.meta.url));
const outArg = process.argv.find((a) => a.startsWith('--out='));
const out = outArg ? outArg.slice(6) : here;
mkdirSync(join(out, 'images'), { recursive: true });
const manifest = {};
for (const [name, [shows, draw]] of Object.entries(scenes)) {
  const c = draw();
  const bytes = encode(c);
  writeFileSync(join(out, 'images', name + '.png'), bytes);
  manifest[name + '.png'] = {
    sha256: createHash('sha256').update(bytes).digest('hex'),
    width: c.width,
    height: c.height,
    shows,
  };
}
writeFileSync(join(out, 'images.json'), JSON.stringify(manifest, null, 2) + '\n');
process.stdout.write(Object.keys(scenes).length + ' images in ' + join(out, 'images') + '\n');
