import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, type HTMLElement } from 'node-html-parser';
import { describe, expect, it } from 'vitest';
import { getResume } from '../../src/lib/resume';
import { extraFor, loadShowcase, projectsWithMedia } from '../../src/lib/showcase';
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
    expect(desc).toContain('Laravel, React and TypeScript');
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
  const FEATURED = ['/work/insightout', '/work/sentrics', '/work/digital-signage'];
  const section = (heading: string) =>
    main.querySelectorAll('section').find((s) => s.querySelector('h2')?.text.trim() === heading)!;
  const workLinksIn = (heading: string) => [
    ...new Set(
      section(heading)
        .querySelectorAll('a')
        .map((a) => a.getAttribute('href'))
        .filter((h) => /^\/work\/[^/]+$/.test(h ?? '')),
    ),
  ];
  it('features InsightOut, Sentrics and Digital Signage, each with what Attila built', () => {
    expect(workLinksIn('Featured work')).toEqual(FEATURED);
    const text = section('Featured work').text;
    for (const id of ['insightout', 'sentrics', 'digital-signage']) {
      expect(text).toContain(extraFor(id).owned.slice(0, 40));
    }
  });
  it('shows a screenshot for each featured project when videos are off', () => {
    const imgs = section('Featured work').querySelectorAll('img');
    expect(imgs).toHaveLength(3);
    for (const img of imgs) expect(img.getAttribute('src')).toMatch(/^\/showcase\/media\/shots\/.+-thumb\.webp$/);
  });
  it('lists the other 5 projects with screenshots in the grid, in showcase.json order', () => {
    const expected = loadShowcase()
      .projects.filter((p) => p.id !== 'ici' && !FEATURED.includes(`/work/${p.id}`))
      .map((p) => `/work/${p.id}`);
    expect(workLinksIn('Other client work')).toEqual(expected);
    expect(expected).toHaveLength(5);
    expect(projectsWithMedia(loadShowcase(), { videosEnabled: false }).map((p) => p.id)).not.toContain('ici');
  });
  it('gives each grid card a sized, decorative thumbnail and no video label', () => {
    const cards = section('Other client work').querySelectorAll('a.project-card');
    expect(cards).toHaveLength(5);
    for (const card of cards) {
      const img = card.querySelector('img')!;
      expect(img.getAttribute('src')).toMatch(/^\/showcase\/media\/shots\/.+-thumb\.webp$/);
      // The link is named by the project name and tagline; the screenshot alt would only repeat it.
      expect(img.getAttribute('alt')).toBe('');
      expect(img.getAttribute('width')).toBeTruthy();
      expect(img.getAttribute('height')).toBeTruthy();
      expect(card.text).not.toContain('Video');
    }
  });
  it('has an experience timeline from the CV, newest first, with a one-line tagline each', () => {
    const text = section('Experience').text;
    const work = getResume('en').work;
    let last = -1;
    for (const job of work) {
      const at = text.indexOf(job.name);
      expect(at).toBeGreaterThan(last);
      last = at;
      expect(text).toContain(job.custom!.tagline!);
    }
    expect(text).toContain('2018–2026');
    expect(text).toContain('2009');
  });
  it('has no video', () => {
    expect(root.querySelectorAll('video')).toHaveLength(0);
  });
  it('states the continuity line', () => {
    expect(main.text).toContain(
      'Eight years on the same products, 2018–2026: first at Treehouse Technology Group, then at Wolf & Company after it acquired Treehouse in 2024.',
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
  it('has CV and Contact buttons in the hero, and a full CV link under the timeline', () => {
    const hero = main.querySelector('.hero')!;
    const buttons = hero.querySelectorAll('a.button').map((a) => [a.text.trim(), a.getAttribute('href')]);
    expect(buttons).toEqual([
      ['CV', '/cv'],
      ['Contact', '#contact-heading'],
    ]);
    expect(main.querySelector('#contact-heading')).toBeTruthy();
    const full = section('Experience').querySelectorAll('a').find((a) => a.getAttribute('href') === '/cv');
    expect(full?.text.trim()).toBe('Full CV →');
  });
  it('switches the Toptal badge to its dark variant in dark mode', () => {
    const css = readdirSync(join(process.cwd(), 'dist/_astro'))
      .filter((f) => f.endsWith('.css'))
      .map((f) => readFileSync(join(process.cwd(), 'dist/_astro', f), 'utf8'))
      .join('');
    const dark = css.split('@media (prefers-color-scheme:dark)').slice(1).join('');
    expect(dark).toMatch(/\.a\[data-astro-cid-[\w-]+\]\{color:#fff;[^}]*background:linear-gradient\(153deg,#0667ff 18%/);
    expect(dark).toMatch(/\.logo-word\[data-astro-cid-[\w-]+\]\{fill:#fff\}/);
  });
  it('shows the Toptal badge once, in the hero', () => {
    expect(main.querySelectorAll('.toptal')).toHaveLength(1);
    expect(main.querySelector('.hero .toptal')).toBeTruthy();
  });
  it('orders the sections without the reel when videos are off', () => {
    const headings = main.querySelectorAll('h2').map((h) => h.text.trim());
    expect(headings).toEqual(['Featured work', 'Experience', 'Other client work', 'Personal projects', 'Contact']);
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
  it('links the one Wolf & Company entry to every TTG and Wolf project that has a page', () => {
    expect(workLinks(workEntry('cv.html', 'Wolf & Company'))).toEqual([
      '/work/insightout',
      '/work/insightout-mission-control',
      '/work/sentrics',
      '/work/channel-dynamics',
      '/work/allentek-analytics',
      '/work/digital-signage',
      '/work/envision',
      '/work/obxcoin',
    ]);
  });
  it('adds no showcase links to other employers', () => {
    expect(workLinks(workEntry('cv.html', 'LifeWorks'))).toEqual([]);
  });
  it('labels the links in English on /cv and in Hungarian on /cv/hu', () => {
    expect(workEntry('cv.html', 'Wolf & Company').text).toContain('Project showcase:');
    const hu = workEntry('cv/hu.html', 'Wolf & Company');
    expect(workLinks(hu)).toContain('/work/insightout');
    expect(hu.text).toContain('Projektbemutató:');
    expect(hu.text).not.toContain('Project showcase');
  });
  it('shows each showcase link as a card with a sized, decorative thumbnail and the project name', () => {
    const cards = workEntry('cv.html', 'Wolf & Company').querySelectorAll('.showcase-cards a');
    expect(cards).toHaveLength(8);
    for (const card of cards) {
      const img = card.querySelector('img')!;
      expect(img.getAttribute('src')).toMatch(/^\/showcase\/media\/shots\/.+-thumb\.webp$/);
      expect(img.getAttribute('alt')).toBe('');
      expect(img.getAttribute('loading')).toBe('lazy');
      expect(img.getAttribute('width')).toBeTruthy();
      expect(card.querySelector('.name')?.text.trim()).toBeTruthy();
      expect(card.text).not.toContain('Video');
    }
  });
  it('has no video reel links or pages when videos are off', () => {
    expect(workEntry('cv.html', 'Wolf & Company').text).not.toContain('Video reels:');
    expect(existsSync(join(process.cwd(), 'dist/work/reel'))).toBe(false);
  });
});
