import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, type HTMLElement } from 'node-html-parser';
import { describe, expect, it } from 'vitest';
import { getResume } from '../../src/lib/resume';
import { loadShowcase, projectsWithMedia } from '../../src/lib/showcase';
import { PITCH_HEADLINE, PITCH_LINE } from '../../src/lib/site';

// Built without MEDIA_BASE_URL. The media build is covered in tests/media-dist/home.test.ts.
const read = (file: string) => parse(readFileSync(join(process.cwd(), 'dist', file), 'utf8'));
const root = read('index.html');
const main = root.querySelector('main')!;
const hrefs = main.querySelectorAll('a').map((a) => a.getAttribute('href'));
const basics = getResume('en').basics;

describe('dist/index.html (the work hub) without MEDIA_BASE_URL', () => {
  it('is served at the bare origin', () => {
    expect(root.querySelector('link[rel="canonical"]')!.getAttribute('href')).toBe('https://www.szeremi.org');
    expect(root.querySelector('title')!.text).toBe('Attila Szeremi');
  });
  it('has a plain, factual description that does not mention AI', () => {
    const desc = root.querySelector('meta[name="description"]')!.getAttribute('content')!;
    expect(desc).toMatch(/^Attila Szeremi, full-stack web developer since 2009/);
    expect(desc).toContain('Laravel and React');
    expect(desc).not.toMatch(/\bAI\b/);
  });
  it('has the pitch headline as h1 and the pitch line', () => {
    expect(root.querySelectorAll('h1')).toHaveLength(1);
    expect(root.querySelector('h1')!.text.trim()).toBe(PITCH_HEADLINE);
    expect(main.text).toContain(PITCH_LINE);
  });
  it('shows the photo', () => {
    expect(main.querySelectorAll('img').some((img) => img.getAttribute('src') === '/img/attila-szeremi.jpg')).toBe(
      true,
    );
  });
  it('links the 8 project cards in showcase.json order', () => {
    const cardLinks = hrefs.filter((h) => /^\/work\/[^/]+$/.test(h ?? ''));
    const expected = loadShowcase()
      .projects.filter((p) => p.id !== 'ici')
      .map((p) => `/work/${p.id}`);
    expect(cardLinks).toEqual(expected);
    expect(cardLinks).toHaveLength(8);
    expect(projectsWithMedia(loadShowcase(), { videosEnabled: false }).map((p) => `/work/${p.id}`)).toEqual(expected);
  });
  it('gives each card a sized, decorative thumbnail', () => {
    const cards = main.querySelectorAll('a').filter((a) => /^\/work\/[^/]+$/.test(a.getAttribute('href') ?? ''));
    expect(cards).toHaveLength(8);
    for (const card of cards) {
      const img = card.querySelector('img')!;
      expect(img.getAttribute('src')).toMatch(/^\/showcase\/media\/shots\/.+-thumb\.webp$/);
      // The link is named by the project name and tagline; the screenshot alt would only repeat it.
      expect(img.getAttribute('alt')).toBe('');
      expect(img.getAttribute('width')).toBeTruthy();
      expect(img.getAttribute('height')).toBeTruthy();
    }
  });
  it('has no video', () => {
    expect(root.querySelectorAll('video')).toHaveLength(0);
  });
  it('states the continuity line', () => {
    expect(main.text).toContain(
      'Eight years on the same products: Treehouse Technology Group from 2018, then Wolf & Company from 2024.',
    );
  });
  it('links each personal project with its host and build note, in order', () => {
    const projects = getResume('en').projects;
    const urls = [
      'https://lycee-tcg.eu/',
      'https://jogging.szeremi.org/',
      'https://yugiohverseny.hu/',
      'https://github.com/amcsi/discord-among-us-code-bot',
    ];
    const section = main.querySelectorAll('section').find((s) => s.querySelector('h2')?.text.trim() === 'Personal projects')!;
    expect(section.querySelectorAll('li > a').map((a) => a.getAttribute('href'))).toEqual(urls);
    for (const url of urls) {
      const li = section.querySelectorAll('li').find((l) => l.querySelector('a')?.getAttribute('href') === url)!;
      expect(li.text).toContain(projects.find((p) => p.url === url)!.custom!.personal.buildNote);
      expect(li.text).toContain(new URL(url).hostname);
    }
    expect(section.text).toContain('Among Us lobby-code Discord bot');
    expect(section.text).toContain('yugiohverseny.hu');
  });
  it('lists GitHub, LinkedIn and email from basics', () => {
    for (const network of ['GitHub', 'LinkedIn']) {
      expect(hrefs).toContain(basics.profiles.find((p) => p.network === network)!.url);
    }
    expect(hrefs).toContain(`mailto:${basics.email}`);
    expect(hrefs.some((h) => h?.startsWith('tel:'))).toBe(false);
  });
  it('shows the Toptal badge', () => {
    expect(hrefs.some((h) => h?.startsWith('https://www.toptal.com/developers/resume/attila-szeremi'))).toBe(true);
    expect(main.text).toContain('TOP 3% TALENT');
  });
  it('links to the full CV', () => {
    const cv = main.querySelectorAll('a').find((a) => a.getAttribute('href') === '/cv');
    expect(cv?.text.trim()).toBe('Full CV →');
  });
  it('orders the sections: work, personal projects, contact', () => {
    const headings = main.querySelectorAll('h2').map((h) => h.text.trim());
    expect(headings).toEqual(['Work', 'Personal projects', 'Contact']);
  });
  it('has Person JSON-LD', () => {
    const script = root.querySelector('script[type="application/ld+json"]');
    expect(JSON.parse(script!.text)['@type']).toBe('Person');
  });
  it('has the index og:image', () => {
    const og = root.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '';
    expect(og.endsWith('/og/index.png')).toBe(true);
  });
});

const workEntry = (file: string, employer: string) =>
  read(file)
    .querySelectorAll('article.work')
    .find((a) => a.querySelector('h3')?.text.trim() === employer)!;
const workLinks = (entry: HTMLElement) =>
  entry
    .querySelectorAll('a')
    .map((a) => a.getAttribute('href'))
    .filter((h) => h?.startsWith('/work/'));

describe('CV entries link to the showcase', () => {
  it('links the Wolf & Company entry to its projects in dist/cv.html', () => {
    expect(workLinks(workEntry('cv.html', 'Wolf & Company'))).toEqual([
      '/work/insightout',
      '/work/insightout-mission-control',
      '/work/channel-dynamics',
    ]);
  });
  it('links the Treehouse entry to its projects that have a page', () => {
    expect(workLinks(workEntry('cv.html', 'Treehouse Technology Group'))).toEqual([
      '/work/insightout',
      '/work/sentrics',
      '/work/channel-dynamics',
      '/work/allentek-analytics',
      '/work/digital-signage',
      '/work/envision',
      '/work/obxcoin',
    ]);
  });
  it('adds no showcase links to other employers', () => {
    expect(workLinks(workEntry('cv.html', 'Toptal'))).toEqual([]);
  });
  it('labels the links in English on /cv and in Hungarian on /cv/hu', () => {
    expect(workEntry('cv.html', 'Wolf & Company').text).toContain('Project showcase:');
    const hu = workEntry('cv/hu.html', 'Wolf & Company');
    expect(workLinks(hu)).toContain('/work/insightout');
    expect(hu.text).toContain('Projektbemutató:');
    expect(hu.text).not.toContain('Project showcase');
  });
});
