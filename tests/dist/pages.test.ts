import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';
import { loadShowcase } from '../../src/lib/showcase';

const dist = (f: string) => join(process.cwd(), 'dist', f);
const read = (f: string) => parse(readFileSync(dist(f), 'utf8'));

describe('the work hub at /', () => {
  it('is built as index.html, and /work is not built', () => {
    expect(existsSync(dist('index.html'))).toBe(true);
    expect(existsSync(dist('work.html'))).toBe(false);
    expect(existsSync(dist('work/index.html'))).toBe(false);
  });
  it('drops the old landing photo', () => {
    expect(existsSync(dist('img/attila-szeremi-home.jpg'))).toBe(false);
  });
});

describe('dist/about.html', () => {
  const html = readFileSync(dist('about.html'), 'utf8');
  it('sizes the photo so it does not shift the layout', () => {
    const img = parse(html).querySelector('img[src="/img/attila-szeremi-about.jpg"]')!;
    expect({ width: img.getAttribute('width'), height: img.getAttribute('height') }).toEqual({ width: '350', height: '573' });
  });
  it('has the quote and paragraphs p1, p2, p4', () => {
    expect(html).toContain("It's time to code and chew bubble gum. And I'm all out of gum.");
    expect(html).toContain('I have been fascinated with computers');
    expect(html).toContain('After finishing high school');
    expect(html).toContain('I am a geeky anime fan');
    expect(html).toContain('/img/attila-szeremi-about.jpg');
  });
  it('drops the LifeWorks paragraph', () => {
    expect(html).not.toContain('LifeWorks');
    expect(html).not.toContain('Today I live in London');
  });
});

describe('dist/404.html', () => {
  const root = read('404.html');
  it('declares no canonical URL or og:url', () => {
    expect(root.querySelector('link[rel="canonical"]')).toBeNull();
    expect(root.querySelector('meta[property="og:url"]')).toBeNull();
  });
  it('says Not found, then the sad line, then the links', () => {
    const main = root.querySelector('main')!;
    expect(main.querySelector('h1')!.text.trim()).toBe('Not found');
    const [line, links] = main.querySelectorAll('p');
    expect(line.text.trim()).toBe("You just hit a route that doesn't exist... the sadness.");
    expect(line.nextElementSibling).toBe(links);
    expect(links.querySelectorAll('a').map((a) => a.getAttribute('href'))).toEqual(['/', '/cv']);
  });
  it('is noindex and links home and to the CV', () => {
    expect(root.querySelector('meta[name="robots"]')!.getAttribute('content')).toBe('noindex');
    const hrefs = root.querySelector('main')!.querySelectorAll('a').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/');
    expect(hrefs).toContain('/cv');
  });
});

const PAGES = ['index.html', 'about.html', 'work/insightout.html', 'cv.html', 'cv/hu.html', '404.html'];
const EN_PAGES = PAGES.filter((p) => p !== 'cv/hu.html');

describe('header navigation', () => {
  const current = (file: string) =>
    read(file)
      .querySelectorAll('header nav a')
      .filter((a) => a.hasAttribute('aria-current'))
      .map((a) => [a.getAttribute('href'), a.getAttribute('aria-current')]);
  it.each(EN_PAGES)('%s links Work to / and then CV, without About', (file) => {
    const links = read(file)
      .querySelectorAll('header nav a')
      .map((a) => [a.text.trim(), a.getAttribute('href')]);
    expect(links).toEqual([
      ['Work', '/'],
      ['CV', '/cv'],
    ]);
  });
  it('is in Hungarian on the Hungarian CV, with CV pointing at /cv/hu', () => {
    const links = read('cv/hu.html')
      .querySelectorAll('header nav a')
      .map((a) => [a.text.trim(), a.getAttribute('href'), a.getAttribute('hreflang')]);
    expect(links).toEqual([
      ['Munkáim', '/', 'en'],
      ['Önéletrajz', '/cv/hu', undefined],
    ]);
    expect(read('cv/hu.html').querySelector('header nav')!.getAttribute('aria-label')).toBe('Fő menü');
  });
  it('marks the current page and section', () => {
    expect(current('index.html')).toEqual([['/', 'page']]);
    expect(current('work/insightout.html')).toEqual([['/', 'true']]);
    expect(current('cv.html')).toEqual([['/cv', 'page']]);
    expect(current('cv/hu.html')).toEqual([['/cv/hu', 'page']]);
    expect(current('about.html')).toEqual([]);
    expect(current('404.html')).toEqual([]);
  });
});

describe('favicons', () => {
  it.each(PAGES)('%s links the SVG icon, the 32px PNG and the Apple touch icon', (file) => {
    const links = read(file)
      .querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')
      .map((l) => ({ rel: l.getAttribute('rel'), href: l.getAttribute('href'), type: l.getAttribute('type'), sizes: l.getAttribute('sizes') }));
    expect(links).toEqual([
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml', sizes: undefined },
      { rel: 'icon', href: '/favicon.png', type: 'image/png', sizes: '32x32' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', type: undefined, sizes: '180x180' },
    ]);
    for (const { href } of links) expect(existsSync(dist(href!.slice(1))), href!).toBe(true);
  });
});

describe('accent underlines', () => {
  it.each(['index.html', 'cv.html', 'cv/hu.html'])('%s underlines every section heading', (file) => {
    const h2s = read(file).querySelectorAll('main h2');
    expect(h2s.length).toBeGreaterThan(2);
    for (const h2 of h2s) expect(h2.classList.contains('accent-underline'), h2.text).toBe(true);
  });
  it('underlines only the current nav item', () => {
    const links = read('cv.html').querySelectorAll('header nav a');
    expect(links.filter((a) => a.classList.contains('accent-underline')).map((a) => a.getAttribute('href'))).toEqual(['/cv']);
  });
});

describe('footer', () => {
  it.each(EN_PAGES)('%s links to About and to the source', (file) => {
    const hrefs = read(file)
      .querySelectorAll('footer a')
      .map((a) => [a.text.trim(), a.getAttribute('href')]);
    expect(hrefs).toContainEqual(['About', '/about']);
    expect(hrefs).toContainEqual(['This site is open source', 'https://github.com/amcsi/szeremi']);
  });
  it('is in Hungarian on the Hungarian CV', () => {
    const hrefs = read('cv/hu.html')
      .querySelectorAll('footer a')
      .map((a) => [a.text.trim(), a.getAttribute('href')]);
    expect(hrefs).toEqual([
      ['Rólam', '/about'],
      ['Az oldal nyílt forráskódú', 'https://github.com/amcsi/szeremi'],
    ]);
  });
});

describe('skip link', () => {
  it.each(PAGES)('%s starts with a link to <main>', (file) => {
    const root = read(file);
    expect(root.querySelector('body a')!.getAttribute('href')).toBe('#main');
    expect(root.querySelector('main')!.id).toBe('main');
  });
});

describe('robots.txt', () => {
  it('allows crawling and points at the sitemap index', () => {
    const lines = readFileSync(dist('robots.txt'), 'utf8').split('\n').map((l) => l.trim());
    expect(lines).toContain('User-agent: *');
    expect(lines).toContain('Allow: /');
    expect(lines).toContain('Sitemap: https://www.szeremi.org/sitemap-index.xml');
    expect(existsSync(dist('sitemap-index.xml'))).toBe(true);
  });
});

describe('sitemap', () => {
  it('lists the pages without trailing slashes or 404', () => {
    expect(existsSync(dist('sitemap-index.xml'))).toBe(true);
    const xml = readFileSync(dist('sitemap-0.xml'), 'utf8');
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const origin = 'https://www.szeremi.org';
    const projects = loadShowcase().projects.filter((p) => p.id !== 'ici').map((p) => `${origin}/work/${p.id}`);
    expect(projects).toHaveLength(8);
    for (const url of [`${origin}/`, `${origin}/about`, `${origin}/cv`, `${origin}/cv/hu`, ...projects]) {
      expect(locs).toContain(url);
    }
    expect(locs).not.toContain(`${origin}/work`);
    expect(locs.filter((l) => l.endsWith('/') && l !== `${origin}/`)).toEqual([]);
    expect(locs.some((l) => l.includes('404'))).toBe(false);
  });
});
