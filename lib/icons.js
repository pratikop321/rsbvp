import zlib from 'node:zlib';

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * (stride + 1);
    raw[rowOff] = 0;
    rgba.copy(raw, rowOff + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function renderCyberAPng(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const rad = size * 0.21;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;

      const dx = Math.max(0, rad - x, x - (size - 1 - rad));
      const dy = Math.max(0, rad - y, y - (size - 1 - rad));
      if (dx * dx + dy * dy > rad * rad) {
        rgba[idx + 3] = 0;
        continue;
      }

      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;

      // Dark cyber circuit background with subtle radial cyan glow
      const centerGlow = Math.max(0, 1 - Math.hypot(nx, ny * 0.9) * 0.95);
      let r = Math.round(3 + 10 * centerGlow);
      let g = Math.round(8 + 42 * centerGlow);
      let b = Math.round(18 + 78 * centerGlow);

      // Base ring glow near bottom
      const ringDist = Math.abs(Math.hypot(nx * 0.9, (ny - 0.52) * 3.2) - 0.56);
      if (ringDist < 0.08) {
        const rg = 1 - ringDist / 0.08;
        r = Math.min(255, r + Math.round(20 * rg));
        g = Math.min(255, g + Math.round(170 * rg));
        b = Math.min(255, b + Math.round(255 * rg));
      }

      // Outer metallic silver/cyan "A" strokes
      const dLeft = distToSegment(nx, ny, 0.0, -0.62, -0.54, 0.52);
      const dRight = distToSegment(nx, ny, 0.0, -0.62, 0.54, 0.52);
      // Inner glowing cyan chevron
      const dInnerL = distToSegment(nx, ny, 0.0, -0.28, -0.24, 0.22);
      const dInnerR = distToSegment(nx, ny, 0.0, -0.28, 0.20, 0.14);
      // Diagonal cyber slash crossbar
      const dSlash = distToSegment(nx, ny, -0.46, 0.48, 0.36, -0.14);

      const outerEdge = Math.min(dLeft, dRight);
      const innerEdge = Math.min(dInnerL, dInnerR);

      // Cyan outer aura
      const aura = Math.max(0, 1 - Math.min(outerEdge, innerEdge, dSlash) / 0.14);
      if (aura > 0) {
        r = Math.min(255, r + Math.round(15 * aura));
        g = Math.min(255, g + Math.round(145 * aura));
        b = Math.min(255, b + Math.round(240 * aura));
      }

      // Inner bright neon cyan A core
      if (innerEdge < 0.052) {
        r = 125;
        g = 240;
        b = 255;
      }

      // Brushed silver-steel outer A & diagonal slash
      if (outerEdge < 0.068 || dSlash < 0.056) {
        const shade = 0.72 + 0.28 * Math.sin((nx - ny) * 5.5);
        r = Math.round(185 * shade + 45);
        g = Math.round(215 * shade + 35);
        b = Math.round(235 * shade + 20);
        if (outerEdge > 0.048 && dSlash > 0.04) {
          r = Math.min(255, r - 40);
          g = Math.min(255, g + 15);
          b = 255;
        }
      }

      rgba[idx] = Math.max(0, Math.min(255, r));
      rgba[idx + 1] = Math.max(0, Math.min(255, g));
      rgba[idx + 2] = Math.max(0, Math.min(255, b));
      rgba[idx + 3] = 255;
    }
  }

  return encodePng(size, size, rgba);
}

export const PNG_ICONS = {
  i192: renderCyberAPng(192),
  i512: renderCyberAPng(512),
};
