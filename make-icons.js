const fs = require('fs');
const zlib = require('zlib');

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function createCheckIcon(filename, size) {
  const bg = Array.of(37, 99, 235); // blue
  const fg = Array.of(255, 255, 255); // white
  const radius = size * 0.055;

  // Checkmark vertices scaled to icon size
  const p1 = [size * 0.27, size * 0.52];
  const p2 = [size * 0.43, size * 0.68];
  const p3 = [size * 0.74, size * 0.34];

  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    for (let x = 0; x < size; x++) {
      const d1 = distToSegment(x + 0.5, y + 0.5, ...p1, ...p2);
      const d2 = distToSegment(x + 0.5, y + 0.5, ...p2, ...p3);
      const isCheck = Math.min(d1, d2) <= radius;
      const color = isCheck ? fg : bg;
      row[1 + x * 3] = color[0];
      row[1 + x * 3 + 1] = color[1];
      row[1 + x * 3 + 2] = color[2];
    }
    rows.push(row);
  }

  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c;
  }

  function chunk(tag, data) {
    const tagBuf = Buffer.from(tag, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length);
    let crc = 0xffffffff;
    for (const b of Buffer.concat([tagBuf, data])) crc = crcTable[(crc ^ b) & 0xff] ^ (crc >>> 8);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
    return Buffer.concat([lenBuf, tagBuf, data, crcBuf]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;

  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0))
  ]);

  fs.writeFileSync(filename, png);
}

createCheckIcon('favicon.png', 32);
createCheckIcon('icon-192.png', 192);
createCheckIcon('icon-512.png', 512);
console.log('Generated favicon.png, icon-192.png, and icon-512.png');
