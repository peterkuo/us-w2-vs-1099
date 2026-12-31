// Switzerland Parcel Import VAT & Customs emblem icon generator (180, 192, 512 PNG)
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n - 0.5;
      const ny = (y + 0.5) / n - 0.5;
      const adx = Math.abs(nx);
      const ady = Math.abs(ny);
      const inCross = (adx <= 0.085 && ady <= 0.25) || (ady <= 0.085 && adx <= 0.25);
      const isHex = adx <= 0.34 && ady <= 0.38 && (adx * 0.58 + ady <= 0.49);
      const isInner = adx <= 0.29 && ady <= 0.33 && (adx * 0.58 + ady <= 0.42);
      let color = 0xb81d24; // Swiss Red background
      if (isHex && !isInner) color = 0xf6f4ef; // warm ivory parcel hexagon frame
      else if (inCross) color = 0xffffff; // crisp Swiss cross inside parcel
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
