import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';

// Reads dist-media/, built by `pnpm test:dist:media` with MEDIA_BASE_URL=https://media.szeremi.org.
const read = (file: string) => readFileSync(join(process.cwd(), 'dist-media', file), 'utf8');
const html = read('index.html');
const root = parse(html);
const videoSrcs = root.querySelectorAll('video').map((v) => v.getAttribute('src') ?? '');
const video = (id: string) => new RegExp(`^https://media\\.szeremi\\.org/showcase/media/videos/${id}\\.mp4\\?v=`);
const section = (heading: string) =>
  root.querySelectorAll('section').find((s) => s.querySelector('h2')?.text.trim() === heading)!;

describe('dist-media/index.html', () => {
  it('plays each featured project video, then the highlights reel, and nothing else', () => {
    expect(videoSrcs).toHaveLength(4);
    ['insightout', 'sentrics', 'digital-signage', 'mix-all'].forEach((id, i) => expect(videoSrcs[i]).toMatch(video(id)));
  });
  it('puts the reel right after the featured projects, with its chapters', () => {
    const headings = root.querySelectorAll('h2').map((h) => h.text.trim());
    expect(headings).toEqual([
      'Featured work',
      'Highlights reel',
      'Experience',
      'Other client work',
      'Personal projects',
      'Contact',
    ]);
    expect(section('Highlights reel').querySelectorAll('button[data-start]').length).toBeGreaterThan(0);
  });
  it('keeps the featured videos compact: no chapter lists', () => {
    expect(section('Featured work').querySelectorAll('button[data-start]')).toHaveLength(0);
  });
  it('adds a card for the video-only project ici, using its poster, and marks cards with video', () => {
    const grid = section('Other client work');
    const card = grid.querySelectorAll('a').find((a) => a.getAttribute('href') === '/work/ici');
    expect(card?.querySelector('img')?.getAttribute('src')).toBe('/showcase/media/videos/ici.webp');
    const labelled = grid
      .querySelectorAll('a.project-card')
      .filter((a) => a.text.includes('▶ Video'))
      .map((a) => a.getAttribute('href'));
    expect(labelled).toEqual(['/work/channel-dynamics', '/work/ici']);
  });
});

describe('company reel pages', () => {
  it.each([
    ['treehouse', 'Treehouse Technology Group', 'mix-ttg'],
    ['wolf', 'Wolf & Company', 'mix-wolf'],
  ])('/work/reel/%s plays the %s reel with chapters', (slug, company, id) => {
    const page = parse(read(`work/reel/${slug}.html`));
    expect(page.querySelector('h1')?.text.trim()).toBe(`${company} reel`);
    const videos = page.querySelectorAll('video');
    expect(videos).toHaveLength(1);
    expect(videos[0].getAttribute('src')).toMatch(video(id));
    expect(page.querySelectorAll('button[data-start]').length).toBeGreaterThan(0);
  });
  it('marks the CV showcase cards that have a video, in each language', () => {
    for (const [file, label] of [
      ['cv.html', '▶ Video'],
      ['cv/hu.html', '▶ Videó'],
    ]) {
      const labelled = parse(read(file))
        .querySelectorAll('.showcase-cards a')
        .filter((a) => a.text.includes(label))
        .map((a) => a.getAttribute('href'));
      expect(labelled, file).toEqual([
        '/work/insightout',
        '/work/sentrics',
        '/work/channel-dynamics',
        '/work/digital-signage',
        '/work/ici',
      ]);
    }
  });
  it('is linked from the Wolf & Company entry on both CVs', () => {
    for (const file of ['cv.html', 'cv/hu.html']) {
      const entry = parse(read(file))
        .querySelectorAll('article.work')
        .find((a) => a.querySelector('h3')?.text.trim() === 'Wolf & Company')!;
      const reels = entry
        .querySelectorAll('a')
        .map((a) => a.getAttribute('href'))
        .filter((h) => h?.startsWith('/work/reel/'));
      expect(reels, file).toEqual(['/work/reel/treehouse', '/work/reel/wolf']);
    }
  });
});
