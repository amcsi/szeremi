import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

const pub = (f: string) => join(process.cwd(), 'public', f);
const svg = readFileSync(pub('favicon.svg'), 'utf8');

describe('favicon.svg', () => {
  it('is a rounded square filled with the accent gradient', () => {
    expect(svg).toMatch(/<rect[^>]+rx="\d+(\.\d+)?"[^>]+fill="url\(#[\w-]+\)"/);
    const stops = [...svg.matchAll(/<stop[^>]+stop-color="(#[0-9a-f]{6})"/gi)].map((m) => m[1].toLowerCase());
    expect(stops).toEqual(['#7b5cff', '#ff8a5b']);
  });
  it('draws the white letters as outlined paths, not text in a font', () => {
    expect(svg).toMatch(/<path[^>]+fill="#fff(fff)?"/);
    expect(svg).not.toMatch(/<text|font-family|@font-face/);
  });
});

describe('favicon PNG fallbacks', () => {
  it.each([
    ['favicon.png', 32],
    ['apple-touch-icon.png', 180],
  ])('%s is a %ipx square PNG', async (file, size) => {
    const meta = await sharp(readFileSync(pub(file))).metadata();
    expect({ format: meta.format, width: meta.width, height: meta.height }).toEqual({
      format: 'png',
      width: size,
      height: size,
    });
  });
});
