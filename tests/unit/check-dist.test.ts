import { describe, expect, it } from 'vitest';
import { checkHtml } from '../../scripts/check-dist.mjs';

const page = (o: { title?: string; desc?: boolean; canonical?: string; og?: string; body?: string } = {}) => `<!doctype html><html><head>
${o.title === '' ? '' : `<title>${o.title ?? 'T'}</title>`}
${o.desc === false ? '' : '<meta name="description" content="d">'}
<link rel="canonical" href="${o.canonical ?? 'https://www.szeremi.org/about'}">
<meta property="og:image" content="${o.og ?? 'https://www.szeremi.org/og/x.png'}">
</head><body>${o.body ?? '<a href="/work">w</a><a href="https://example.com">e</a>'}</body></html>`;

const exists = (p: string) => ['/og/x.png', '/work.html'].includes(p) || p === '/hu-never';

describe('checkHtml', () => {
  it('accepts a valid page', () => {
    expect(checkHtml(page(), 'about.html', exists)).toEqual([]);
  });
  it('reports missing title', () => {
    expect(checkHtml(page({ title: '' }), 'a.html', exists)).toContain('missing <title>');
  });
  it('reports missing description', () => {
    expect(checkHtml(page({ desc: false }), 'a.html', exists)).toContain('missing meta description');
  });
  it('reports bad canonical', () => {
    expect(checkHtml(page({ canonical: 'https://other.org/a' }), 'a.html', exists)).toContain('bad canonical');
    expect(checkHtml(page({ canonical: 'https://www.szeremi.org/' }), 'index.html', exists)).toContain('bad canonical');
  });
  it('accepts the bare origin as root canonical', () => {
    expect(checkHtml(page({ canonical: 'https://www.szeremi.org' }), 'index.html', exists)).toEqual([]);
  });
  it('reports relative or off-origin og:image', () => {
    const msg = 'og:image must be absolute on https://www.szeremi.org';
    expect(checkHtml(page({ og: '/og/x.png' }), 'a.html', exists)).toContain(msg);
    expect(checkHtml(page({ og: 'https://evil.com/og/x.png' }), 'a.html', exists)).toContain(msg);
  });
  it('reports missing og:image file', () => {
    expect(checkHtml(page({ og: 'https://www.szeremi.org/og/y.png' }), 'a.html', exists)).toContain(
      'og:image file missing: /og/y.png',
    );
    const e = (p: string) => p === '/work.html';
    expect(checkHtml(page(), 'a.html', e)).toContain('og:image file missing: /og/x.png');
  });
  it('reports broken internal links', () => {
    expect(checkHtml(page({ body: '<a href="/nope">x</a>' }), 'a.html', exists)).toContain('broken link: /nope');
  });
  it('accepts links resolving to name/index.html', () => {
    const e = (p: string) => p === '/og/x.png' || p === '/nope/index.html';
    expect(checkHtml(page({ body: '<a href="/nope">x</a>' }), 'a.html', e)).toEqual([]);
  });
  it('allows /hu as a redirect', () => {
    expect(checkHtml(page({ body: '<a href="/hu">x</a>' }), 'a.html', exists)).toEqual([]);
  });
  it('exempts 404.html from the canonical check', () => {
    expect(checkHtml(page({ canonical: 'https://other.org/' }), '404.html', exists)).toEqual([]);
  });
});
