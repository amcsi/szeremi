import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';
import { loadShowcase } from '../../src/lib/showcase';

const dist = (f: string) => join(process.cwd(), 'dist', f);
const read = (f: string) => parse(readFileSync(dist(f), 'utf8'));

describe('dist/index.html', () => {
  const root = read('index.html');
  it('has no header nav', () => {
    expect(root.querySelector('header')).toBeNull();
    expect(root.querySelector('nav')).toBeNull();
  });
  it('has the headline, name, photo linking to /about and one /work link', () => {
    expect(root.querySelector('h1')!.text.trim()).toBe('Full-Stack Web Developer');
    expect(root.querySelector('main')!.text).toContain('Attila Szeremi');
    const photo = root.querySelector('a[href="/about"] img')!;
    expect(photo.getAttribute('src')).toBe('/img/attila-szeremi-home.jpg');
    const work = root.querySelector('main')!.querySelectorAll('a').filter((a) => a.getAttribute('href') === '/work');
    expect(work).toHaveLength(1);
    expect(work[0].text).toContain('See my work');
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
  it('is noindex and links home and to /work', () => {
    expect(root.querySelector('meta[name="robots"]')!.getAttribute('content')).toBe('noindex');
    const hrefs = root.querySelector('main')!.querySelectorAll('a').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/');
    expect(hrefs).toContain('/work');
  });
});

describe('header navigation', () => {
  const current = (file: string) =>
    read(file)
      .querySelectorAll('header nav a')
      .filter((a) => a.hasAttribute('aria-current'))
      .map((a) => [a.getAttribute('href'), a.getAttribute('aria-current')]);
  it('marks the current page and section', () => {
    expect(current('work.html')).toEqual([['/work', 'page']]);
    expect(current('work/insightout.html')).toEqual([['/work', 'true']]);
    expect(current('cv.html')).toEqual([['/cv', 'page']]);
    expect(current('cv/hu.html')).toEqual([['/cv', 'true']]);
    expect(current('about.html')).toEqual([['/about', 'page']]);
    expect(current('404.html')).toEqual([]);
  });
});

describe('skip link', () => {
  it.each(['index.html', 'work.html', 'cv.html', 'cv/hu.html', '404.html'])('%s starts with a link to <main>', (file) => {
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
    for (const url of [`${origin}/`, `${origin}/about`, `${origin}/work`, `${origin}/cv`, `${origin}/cv/hu`, ...projects]) {
      expect(locs).toContain(url);
    }
    expect(locs.filter((l) => l.endsWith('/') && l !== `${origin}/`)).toEqual([]);
    expect(locs.some((l) => l.includes('404'))).toBe(false);
  });
});
