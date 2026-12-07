import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';

const ORIGIN = 'https://www.szeremi.org';
const dist = join(process.cwd(), 'dist');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const pages = walk(dist)
  .filter((f) => f.endsWith('.html'))
  .map((f) => ({
    file: relative(dist, f),
    og: parse(readFileSync(f, 'utf8')).querySelector('meta[property="og:image"]')?.getAttribute('content'),
  }))
  .filter((p): p is { file: string; og: string } => p.og !== undefined);

describe('og:image in dist/', () => {
  it('is set on the content pages', () => {
    expect(pages.map((p) => p.file)).toEqual(
      expect.arrayContaining(['index.html', 'about.html', 'work.html', 'cv.html', 'cv/hu.html']),
    );
  });
  it.each(pages)('$file points at a 1200x630 PNG', ({ og }) => {
    expect(og.startsWith(`${ORIGIN}/og/`)).toBe(true);
    const png = readFileSync(join(dist, og.slice(ORIGIN.length)));
    expect([...png.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect({ width: png.readUInt32BE(16), height: png.readUInt32BE(20) }).toEqual({ width: 1200, height: 630 });
  });
  it('is different on every page', () => {
    const slugs = pages.map((p) => p.og);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
