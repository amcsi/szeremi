// Generates public/favicon.svg, favicon.png (32px) and apple-touch-icon.png (180px).
// Run once after changing the design: node scripts/build-favicon.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';

const SIZE = 64;
const RADIUS = 14;
// The photo-ring gradient. Fixed hexes: a favicon can't read the CSS tokens.
const FROM = '#7b5cff';
const TO = '#ff8a5b';

const font = readFileSync(
  join(process.cwd(), 'node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-800-normal.woff'),
);

// Satori draws text as outlined <path>s, so the SVG needs no font.
const letters = await satori(
  {
    type: 'div',
    props: {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: SIZE,
        height: SIZE,
        color: '#fff',
        fontFamily: 'Plus Jakarta Sans',
        fontWeight: 800,
        fontSize: 34,
        letterSpacing: '-0.03em',
      },
      children: 'AS',
    },
  },
  { width: SIZE, height: SIZE, fonts: [{ name: 'Plus Jakarta Sans', data: font, weight: 800, style: 'normal' }] },
);
const paths = [...letters.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
if (paths.length === 0) throw new Error('satori produced no glyph paths');

// Satori centres the line box, which leaves room for descenders, so the caps sit low. Centre
// their bounding box instead (satori writes absolute M/L/Q coordinates, so pairs are x, y).
const coords = paths.flatMap((d) => d.match(/-?\d+(\.\d+)?/g).map(Number));
const xs = coords.filter((_, i) => i % 2 === 0);
const ys = coords.filter((_, i) => i % 2 === 1);
const shift = (v) => Math.round((SIZE / 2 - (Math.min(...v) + Math.max(...v)) / 2) * 10) / 10;
const [dx, dy] = [shift(xs), shift(ys)];

const icon = (radius) => `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${FROM}"/>
      <stop offset="1" stop-color="${TO}"/>
    </linearGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" rx="${radius}" fill="url(#g)"/>
  <g transform="translate(${dx} ${dy})">
${paths.map((d) => `    <path fill="#fff" d="${d}"/>`).join('\n')}
  </g>
</svg>
`;

const pub = (f) => join(process.cwd(), 'public', f);
writeFileSync(pub('favicon.svg'), icon(RADIUS));
// iOS rounds the touch icon itself and fills transparent corners with black, so it stays square.
for (const [file, px, radius] of [
  ['favicon.png', 32, RADIUS],
  ['apple-touch-icon.png', 180, 0],
]) {
  await sharp(Buffer.from(icon(radius)), { density: (72 * px) / SIZE })
    .resize(px, px)
    .png({ compressionLevel: 9 })
    .toFile(pub(file));
}
console.log('favicon: wrote public/favicon.svg, favicon.png, apple-touch-icon.png');
