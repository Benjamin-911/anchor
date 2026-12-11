/**
 * Builds the 1200x630 social preview card.
 *
 *   node scripts/make-og.mjs
 *
 * Text is rendered by sharp's SVG backend, which uses the same system serif the
 * app uses, so the card needs no font files. The anchor mark is taken from the
 * committed 512px icon to keep the two from drifting apart.
 */
import sharp from "sharp";

const BG = "#FAF7F2";
const INK = "#0F4C46";
const BODY = "#3D4A46";
const MUTED = "#6B6862";

const card = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="${BG}" />

  <text x="80" y="152" font-family="Segoe UI, Arial, sans-serif" font-size="22"
        font-weight="600" letter-spacing="4.5" fill="${INK}">STUDY RECOVERY</text>

  <text x="76" y="300" font-family="Georgia, 'Times New Roman', serif" font-size="132"
        fill="${INK}">Anchor</text>

  <text x="80" y="382" font-family="Segoe UI, Arial, sans-serif" font-size="39"
        fill="${BODY}">Find your way back to the syllabus.</text>

  <text x="80" y="438" font-family="Segoe UI, Arial, sans-serif" font-size="27"
        fill="${MUTED}">It notices what you skipped and plans the catch-up.</text>

  <rect x="80" y="492" width="148" height="4" rx="2" fill="${INK}" />

  <text x="80" y="556" font-family="Segoe UI, Arial, sans-serif" font-size="24"
        fill="${MUTED}">Drift detection · Catch-up plan · Works offline · No account</text>
</svg>`;

const mark = await sharp("public/icon-512.png").resize(320, 320).png().toBuffer();

await sharp(Buffer.from(card))
  .composite([{ input: mark, left: 812, top: 155 }])
  .png({ compressionLevel: 9 })
  .toFile("public/og.png");

console.log("wrote public/og.png (1200x630)");
