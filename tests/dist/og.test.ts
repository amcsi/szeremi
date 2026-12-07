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

const htmlFiles = walk(dist).filter((f) => f.endsWith('.html'));
const pages = htmlFiles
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

describe('link-preview metadata in dist/', () => {
  const meta = htmlFiles.map((f) => {
    const root = parse(readFileSync(f, 'utf8'));
    const prop = (p: string) => root.querySelector(`meta[property="${p}"]`)?.getAttribute('content');
    return {
      file: relative(dist, f),
      noindex: root.querySelector('meta[name="robots"]') !== null,
      canonical: root.querySelector('link[rel="canonical"]')?.getAttribute('href'),
      url: prop('og:url'),
      width: prop('og:image:width'),
      height: prop('og:image:height'),
      alt: prop('og:image:alt'),
      siteName: prop('og:site_name'),
      locale: prop('og:locale'),
    };
  });

  it('covers every page', () => {
    expect(meta.length).toBe(htmlFiles.length);
    expect(meta.length).toBeGreaterThanOrEqual(14);
  });
  it.each(meta)('$file declares the og:image size, alt, site name and locale', (m) => {
    expect({ width: m.width, height: m.height }).toEqual({ width: '1200', height: '630' });
    expect(m.alt).toBeTruthy();
    expect(m.siteName).toBe(m.file === 'cv/hu.html' ? 'Szeremi Attila' : 'Attila Szeremi');
    expect(m.locale).toBe(m.file === 'cv/hu.html' ? 'hu_HU' : 'en_GB');
  });
  it.each(meta)('$file has og:url equal to its canonical, and neither when noindex', (m) => {
    if (m.noindex) {
      expect({ canonical: m.canonical, url: m.url }).toEqual({ canonical: undefined, url: undefined });
    } else {
      expect(m.canonical).toMatch(new RegExp(`^${ORIGIN}`));
      expect(m.url).toBe(m.canonical);
    }
  });
});
