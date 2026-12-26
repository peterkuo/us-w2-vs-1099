// Minimalist geometric balance-bar icon for W-2 vs 1099 True Rate Calc.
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

function inRoundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x;
  const cy = y < y0 + r ? y0 + r : y > y1 - r ? y1 - r : y;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const pad = n * 0.21;
  const midY = n * 0.5;
  const barH = n * 0.085;
  const gap = n * 0.095;
  const radius = barH * 0.45;
  const fulcrumY0 = midY + gap + barH + n * 0.07;
  const fulcrumY1 = fulcrumY0 + n * 0.06;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      // Top shorter bar (W-2 nominal), bottom longer bar (1099 break-even), plus centered base tick.
      const topBar = inRoundedRect(px, py, pad, midY - gap - barH, n - pad - n * 0.16, midY - gap, radius);
      const midBar = inRoundedRect(px, py, pad, midY - barH * 0.5, n - pad, midY + barH * 0.5, radius);
      const botBar = inRoundedRect(px, py, pad, midY + gap, n - pad - n * 0.07, midY + gap + barH, radius);
      const tick = inRoundedRect(px, py, n * 0.42, fulcrumY0, n * 0.58, fulcrumY1, n * 0.02);
      const ink = topBar || midBar || botBar || tick;
      data.writeUIntBE(ink ? 0xf5f3ec : 0x345747, y * (n * 3 + 1) + 1 + x * 3, 3);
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
