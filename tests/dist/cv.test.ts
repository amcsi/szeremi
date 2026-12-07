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
  it('shows Last updated', () => {
    expect(root.text).toContain('Last updated');
  });
  it('links to the Hungarian CV', () => {
    const a = root.querySelectorAll('a').find((x) => x.getAttribute('href') === '/cv/hu');
    expect(a?.text.trim()).toBe('Magyarul');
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
