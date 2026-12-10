/** Генерация PWA-иконок (оригинальный кристалл Эйларии) без внешних зависимостей. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const OUT = new URL('../public/assets/icons/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

function crc32(buf) {
  let c, table = [];
  for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

function drawIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const put = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = a;
  };
  const s = size / 64;
  // фон: ночное индиго с виньеткой
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x - size / 2, y - size / 2) / (size / 2);
    const t = Math.min(1, d);
    put(x, y, Math.round(20 - 13 * t), Math.round(26 - 16 * t), Math.round(54 - 30 * t));
  }
  // кристалл (ромб) с гранями
  const cx = size / 2, top = size * .1, bot = size * .9, mid = size * .36, half = size * .3;
  for (let y = Math.floor(top); y <= bot; y++) {
    const t = (y - top) / (bot - top);
    const w = t < (mid - top) / (bot - top)
      ? half * (y - top) / (mid - top)
      : half * (bot - y) / (bot - mid);
    for (let x = Math.floor(cx - w); x <= cx + w; x++) {
      const left = x < cx;
      const edge = Math.abs(Math.abs(x - cx) - w) < s;
      let r, g, b;
      if (edge) { r = 230; g = 247; b = 255; }
      else if (left) { r = 139; g = 92; b = 246; }
      else { r = 62; g = 200; b = 255; }
      const shine = Math.abs(x - cx + w * .3) < s * 1.5 && y < mid;
      if (shine) { r = 220; g = 200; b = 255; }
      put(x, y, r, g, b);
    }
  }
  // центральная грань
  for (let y = Math.floor(top); y <= bot; y++) put(Math.floor(cx), y, 230, 247, 255, 200);
  // звёзды
  const stars = [[.15, .2], [.85, .15], [.8, .8], [.12, .75], [.5, .05]];
  for (const [sx, sy] of stars) {
    const x = Math.floor(sx * size), y = Math.floor(sy * size);
    put(x, y, 255, 240, 200); put(x - 1, y, 255, 240, 200, 140); put(x + 1, y, 255, 240, 200, 140);
    put(x, y - 1, 255, 240, 200, 140); put(x, y + 1, 255, 240, 200, 140);
  }
  return png(size, size, buf);
}

writeFileSync(OUT + 'icon-192.png', drawIcon(192));
writeFileSync(OUT + 'icon-512.png', drawIcon(512));
console.log('icons generated');
