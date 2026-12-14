import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';

const html = readFileSync(join(process.cwd(), 'dist/cv.html'), 'utf8');
const root = parse(html);

// The Toptal profile link the old Next.js site's ToptalBadge used.
const toptalUrl = 'https://www.toptal.com/developers/resume/attila-szeremi#NJPMyL';

describe('dist/cv.html', () => {
  it('is English', () => {
    expect(root.querySelector('html')?.getAttribute('lang')).toBe('en');
  });
  it('has the name in h1', () => {
    expect(root.querySelector('h1')?.text).toContain('Attila Szeremi');
  });
  it('shows TTG and Toptal as a note on the one Wolf & Company entry', () => {
    const jobs = root.querySelectorAll('article.work');
    expect(jobs.map((j) => j.querySelector('h3')?.text.trim())).toEqual([
      'Wolf & Company',
      'LifeWorks',
      'Net Efficiency Ltd',
      'Stylers Group',
      'PPT Consulting',
      'Ingatlannet.hu',
    ]);
    const note = jobs[0].querySelector('.note')!;
    expect(note.text).toBe('Formerly Treehouse Technology Group; engagement began via Toptal.');
    expect(note.querySelectorAll('a').map((a) => a.getAttribute('href'))).toEqual([
      'https://toptal.com/',
    ]);
    expect(jobs[0].text).toContain('May 2018 – Oct 2026');
    expect(jobs[0].text).toContain('Full-time · Budapest, Hungary · Remote');
  });
  it('shows the Wolf & Company bullets under their sub-headings', () => {
    const wolf = root.querySelector('article.work')!;
    expect(wolf.querySelectorAll('h4').map((h) => h.text.trim())).toEqual([
      'Data & platform',
      'Front-end & product',
      'Backend, auth & infrastructure',
    ]);
    const bulletLists = wolf.querySelectorAll('ul').filter((u) => !u.closest('.showcase-cards'));
    expect(bulletLists.map((u) => u.querySelectorAll('li').length)).toEqual([3, 4, 3]);
  });
  it('lists technologies per role', () => {
    const lifeworks = root.querySelectorAll('article.work')[1];
    expect(lifeworks.querySelector('.tech')?.text).toBe(
      'Technologies: PHP, Zend Framework 2+, TDD, PHPUnit, ReactJS, MongoDB, Vagrant',
    );
  });
  it('shows the location under the headline', () => {
    expect(root.querySelector('.intro .location')?.text).toBe('Budapest, Hungary (remote / hybrid)');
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
  it('names both CV and résumé in the meta description', () => {
    expect(root.querySelector('meta[name="description"]')!.getAttribute('content')).toMatch(/^CV \(résumé\) of Attila Szeremi/);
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
  it('uses Hungarian dates, labels and location', () => {
    const wolf = huRoot.querySelector('article.work')!;
    expect(wolf.text).toContain('2018. máj. – 2026. okt.');
    expect(wolf.querySelectorAll('h4').map((h) => h.text.trim())).toEqual([
      'Adat és platform',
      'Frontend és termék',
      'Backend, hitelesítés és infrastruktúra',
    ]);
    expect(huRoot.querySelectorAll('article.work')[1].querySelector('.tech')?.text).toMatch(/^Technológiák: PHP,/);
    expect(huRoot.querySelector('.intro .location')?.text).toBe('Budapest, Magyarország (távmunka / hibrid)');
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
