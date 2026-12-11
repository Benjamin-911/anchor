/**
 * Draws the Anchor mark once as SVG and rasterises the sizes the PWA needs.
 *
 * Run with `node scripts/make-icons.mjs` after changing the mark. The PNGs are
 * committed, so a fresh clone does not need to run this.
 */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const TEAL = "#0F4C46";
const CREAM = "#FAF7F2";

function mark({ bleed = false, scale = 1 } = {}) {
  const radius = bleed ? 0 : 112;
  const glyph = `
    <g stroke="${CREAM}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <circle cx="256" cy="156" r="48" />
      <path d="M256 204V388" />
      <path d="M176 260H336" />
      <path d="M144 316c0 78 64 104 112 104s112-26 112-104" />
      <path d="M144 316l-20-44" />
      <path d="M368 316l20-44" />
    </g>`;

  const scaled =
    scale === 1
      ? glyph
      : `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${glyph}</g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
    <rect width="512" height="512" rx="${radius}" fill="${TEAL}" />
    ${scaled}
  </svg>`;
}

const outputs = [
  { file: "public/icon-192.png", size: 192, svg: mark() },
  { file: "public/icon-512.png", size: 512, svg: mark() },
  { file: "public/icon-maskable-512.png", size: 512, svg: mark({ bleed: true, scale: 0.78 }) },
  { file: "src/app/apple-icon.png", size: 180, svg: mark({ bleed: true }) },
  { file: "src/app/icon.png", size: 64, svg: mark() },
];

await mkdir("public", { recursive: true });
for (const { file, size, svg } of outputs) {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(file);
  console.log(`wrote ${file} (${size}px)`);
}
