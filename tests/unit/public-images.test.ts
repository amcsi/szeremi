import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { jpegSegments, stripJpegMetadata } from '../../scripts/strip-jpeg-metadata.mjs';

const imgDir = join(process.cwd(), 'public/img');
const jpegs = readdirSync(imgDir).filter((f) => /\.jpe?g$/i.test(f));
const APP1 = 0xe1;

describe('public/img JPEGs', () => {
  it('exist', () => {
    expect(jpegs.length).toBeGreaterThan(0);
  });

  // EXIF can carry GPS coordinates. Fix with: node scripts/strip-jpeg-metadata.mjs public/img/<file>
  it.each(jpegs)('%s carries no EXIF, XMP or IPTC metadata', async (file) => {
    const buf = readFileSync(join(imgDir, file));
    expect(jpegSegments(buf).segments.filter((s: { marker: number }) => s.marker === APP1)).toEqual([]);
    const meta = await sharp(buf).metadata();
    expect({ exif: meta.exif, xmp: meta.xmp, iptc: meta.iptc }).toEqual({
      exif: undefined,
      xmp: undefined,
      iptc: undefined,
    });
  });
});

describe('stripJpegMetadata', () => {
  it('drops EXIF and comments without touching the image data', async () => {
    const withExif = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#7b5cff' } })
      .jpeg()
      .withExif({ IFD0: { Copyright: 'test' } })
      .toBuffer();
    expect((await sharp(withExif).metadata()).exif).toBeDefined();

    const stripped = stripJpegMetadata(withExif);

    expect((await sharp(stripped).metadata()).exif).toBeUndefined();
    const pixels = (b: Buffer) => sharp(b).raw().toBuffer();
    expect((await pixels(stripped)).equals(await pixels(withExif))).toBe(true);
    // Everything from the first scan onwards is copied byte for byte.
    const scan = (b: Buffer) => b.subarray(jpegSegments(b).scanStart);
    expect(scan(stripped).equals(scan(withExif))).toBe(true);
  });

  it('rejects non-JPEG input', () => {
    expect(() => stripJpegMetadata(Buffer.from('not a jpeg'))).toThrow(/not a JPEG/);
  });
});
