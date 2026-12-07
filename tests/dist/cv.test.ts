import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';

const html = readFileSync(join(process.cwd(), 'dist/cv.html'), 'utf8');
const root = parse(html);

const toptalUrl = (() => {
  const src = execSync('git show master:app/components/atoms/ToptalBadge.tsx', { encoding: 'utf8' });
  return src.match(/href="(https:\/\/www\.toptal\.com[^"]+)"/)![1];
})();

describe('dist/cv.html', () => {
  it('is English', () => {
    expect(root.querySelector('html')?.getAttribute('lang')).toBe('en');
  });
  it('has the name in h1', () => {
    expect(root.querySelector('h1')?.text).toContain('Attila Szeremi');
  });
  it('lists Wolf & Company before Treehouse Technology Group', () => {
    const wolf = html.indexOf('Wolf &amp; Company');
    const tree = html.indexOf('Treehouse Technology Group');
    expect(wolf).toBeGreaterThan(-1);
    expect(tree).toBeGreaterThan(wolf);
  });
  it('shows Last updated, with a space before the date', () => {
    expect(root.text).toMatch(/Last updated: [A-Z][a-z]+ \d{1,2}, \d{4}/);
  });
  it('does not mark the Toptal badge text as a heading', () => {
    const headings = root.querySelectorAll('h1, h2, h3, h4, h5, h6').map((h) => h.text);
    expect(headings.some((t) => t.includes('TOP 3% TALENT'))).toBe(false);
    expect(root.text).toContain('TOP 3% TALENT');
  });
  it('links to the Hungarian CV', () => {
    const labels = root
      .querySelectorAll('a')
      .filter((x) => x.getAttribute('href') === '/cv/hu')
      .map((x) => x.text.trim());
    expect(labels).toContain('Magyarul');
  });
  it('has Person JSON-LD', () => {
    const script = root.querySelector('script[type="application/ld+json"]');
    expect(JSON.parse(script!.text)['@type']).toBe('Person');
  });
  it('links the Toptal badge to the old profile URL', () => {
    expect(root.querySelectorAll('a').some((a) => a.getAttribute('href') === toptalUrl)).toBe(true);
  });
  it('shows the English badge text', () => {
    expect(root.text).toContain('TOP 3% TALENT');
    expect(root.text).toContain('Vetted by');
    expect(root.text).toContain('Hire me');
  });
  it('has the cv og:image', () => {
    const og = root.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '';
    expect(og.endsWith('/og/cv.png')).toBe(true);
  });
  it('does not render empty contact fields', () => {
    expect(html).not.toContain('tel:');
  });
});

const huHtml = readFileSync(join(process.cwd(), 'dist/cv/hu.html'), 'utf8');
const huRoot = parse(huHtml);

describe('dist/cv/hu.html', () => {
  it('is Hungarian', () => {
    expect(huRoot.querySelector('html')?.getAttribute('lang')).toBe('hu');
  });
  it('has the Hungarian name order in h1', () => {
    expect(huRoot.querySelector('h1')?.text).toContain('Szeremi Attila');
  });
  it('labels the current role with jelenleg', () => {
    expect(huRoot.text).toContain('jelenleg');
  });
  it('is indexable', () => {
    expect(huRoot.querySelector('meta[name="robots"]') === null).toBe(true);
  });
  it('uses the Hungarian name order in the title, og:title and og:site_name', () => {
    expect(huRoot.querySelector('title')!.text).toBe('Önéletrajz · Szeremi Attila');
    expect(huRoot.querySelector('meta[property="og:title"]')!.getAttribute('content')).toBe('Önéletrajz · Szeremi Attila');
    expect(huRoot.querySelector('meta[property="og:site_name"]')!.getAttribute('content')).toBe('Szeremi Attila');
    expect(huHtml).not.toContain('Attila Szeremi');
  });
  it('shows the last-updated date after a space', () => {
    expect(huRoot.text).toMatch(/Utoljára frissítve: \d{4}\./);
  });
});

describe('CV hreflang alternates', () => {
  const expected = [
    { hreflang: 'en', href: 'https://www.szeremi.org/cv' },
    { hreflang: 'hu', href: 'https://www.szeremi.org/cv/hu' },
    { hreflang: 'x-default', href: 'https://www.szeremi.org/cv' },
  ];
  for (const [name, page] of [
    ['cv.html', root],
    ['cv/hu.html', huRoot],
  ] as const) {
    it(`${name} declares en, hu and x-default`, () => {
      const links = page
        .querySelectorAll('link[rel="alternate"][hreflang]')
        .map((l) => ({ hreflang: l.getAttribute('hreflang'), href: l.getAttribute('href') }));
      expect(links).toEqual(expected);
    });
  }
});

describe('Hungarian banner on dist/cv.html', () => {
  it('is hidden in the static HTML and links to /cv/hu', () => {
    const banner = root
      .querySelectorAll('[hidden]')
      .find((el) => el.text.includes('Magyarul is elérhető →'));
    expect(banner).toBeDefined();
    const link = banner!.querySelectorAll('a').find((a) => a.text.includes('Magyarul is elérhető →'));
    expect(link?.getAttribute('href')).toBe('/cv/hu');
  });
});
