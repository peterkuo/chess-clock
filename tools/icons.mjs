// Procedural 4x supersampled icon generator for Chess Clock.
// Classic matte forest-pine housing with twin warm ivory analog dials and brass/charcoal bridge.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function sdRoundedRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

function sdCircle(px, py, cx, cy, r) {
  return Math.hypot(px - cx, py - cy) - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax, pay = py - ay;
  const bax = bx - ax, bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function sample(u, v) {
  // Background: deep tournament forest-pine
  let r = 0x2a, g = 0x52, b = 0x41;

  // Top rocker plungers (subtle mechanical crown tabs)
  const leftPlunger = sdRoundedRect(u, v, 0.30, 0.275, 0.11, 0.042, 0.02);
  const rightPlunger = sdRoundedRect(u, v, 0.70, 0.295, 0.11, 0.042, 0.02);
  if (leftPlunger < 0) { r = 0xf2; g = 0xbe; b = 0x6b; }
  else if (rightPlunger < 0) { r = 0xc8; g = 0xd3; b = 0xcb; }

  // Outer warm linen housing shadow & casing
  const bodyShadow = sdRoundedRect(u, v, 0.5, 0.555, 0.38, 0.235, 0.085);
  if (bodyShadow < 0) { r = 0x1a; g = 0x35; b = 0x29; }

  const body = sdRoundedRect(u, v, 0.5, 0.535, 0.38, 0.235, 0.085);
  if (body < 0) { r = 0xec; g = 0xea; b = 0xe2; }

  // Recessed inner dark bezel
  const bezel = sdRoundedRect(u, v, 0.5, 0.535, 0.34, 0.195, 0.06);
  if (bezel < 0) { r = 0x24; g = 0x2a; b = 0x26; }

  // Twin clock dials (ivory white)
  const dialL = sdCircle(u, v, 0.32, 0.535, 0.145);
  const dialR = sdCircle(u, v, 0.68, 0.535, 0.145);
  if (dialL < 0) { r = 0xff; g = 0xfe; b = 0xf9; }
  if (dialR < 0) { r = 0xf1; g = 0xee; b = 0xe5; }

  // Subtle tick marks (12, 3, 6, 9)
  for (const cx of [0.32, 0.68]) {
    const cy = 0.535;
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2;
      const dTick = sdSegment(u, v,
        cx + Math.cos(ang) * 0.105, cy + Math.sin(ang) * 0.105,
        cx + Math.cos(ang) * 0.128, cy + Math.sin(ang) * 0.128);
      if (dTick < 0.008) { r = 0x5b; g = 0x63; b = 0x5c; }
    }
  }

  // Left dial hands (active green accent + charcoal)
  if (sdSegment(u, v, 0.32, 0.535, 0.32, 0.435) < 0.012 ||
      sdSegment(u, v, 0.32, 0.535, 0.39, 0.505) < 0.012) {
    r = 0x24; g = 0x2a; b = 0x26;
  }
  // Tiny crimson flag wedge on left dial
  if (sdSegment(u, v, 0.285, 0.435, 0.312, 0.425) < 0.014) {
    r = 0x9e; g = 0x2a; b = 0x2b;
  }

  // Right dial hands
  if (sdSegment(u, v, 0.68, 0.535, 0.68, 0.44) < 0.012 ||
      sdSegment(u, v, 0.68, 0.535, 0.625, 0.565) < 0.012) {
    r = 0x24; g = 0x2a; b = 0x26;
  }

  // Center pivot caps
  if (sdCircle(u, v, 0.32, 0.535, 0.020) < 0) { r = 0x2a; g = 0x52; b = 0x41; }
  if (sdCircle(u, v, 0.68, 0.535, 0.020) < 0) { r = 0x4e; g = 0x56; b = 0x50; }

  // Center vertical divider pill
  const mid = sdRoundedRect(u, v, 0.5, 0.535, 0.016, 0.095, 0.016);
  if (mid < 0) { r = 0x9f; g = 0xd4; b = 0xb9; }

  return [r, g, b];
}

mkdirSync('icons', { recursive: true });
const sub = 4;
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    const rowOffset = y * (n * 3 + 1);
    data[rowOffset] = 0;
    for (let x = 0; x < n; x++) {
      let sr = 0, sg = 0, sb = 0;
      for (let sy = 0; sy < sub; sy++) {
        for (let sx = 0; sx < sub; sx++) {
          const [r, g, b] = sample((x + (sx + 0.5) / sub) / n, (y + (sy + 0.5) / sub) / n);
          sr += r; sg += g; sb += b;
        }
      }
      const div = sub * sub;
      const idx = rowOffset + 1 + x * 3;
      data[idx] = Math.round(sr / div);
      data[idx + 1] = Math.round(sg / div);
      data[idx + 2] = Math.round(sb / div);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync(`icons/app-${n}.png`, png);
}
console.log('Generated icons: app-180.png, app-192.png, app-512.png');
