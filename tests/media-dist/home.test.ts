import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';

// Reads dist-media/, built by `pnpm test:dist:media` with MEDIA_BASE_URL=https://media.szeremi.org.
const html = readFileSync(join(process.cwd(), 'dist-media/index.html'), 'utf8');
const root = parse(html);
const videoSrcs = root.querySelectorAll('video').map((v) => v.getAttribute('src') ?? '');
const mix = (id: string) => new RegExp(`^https://media\\.szeremi\\.org/showcase/media/videos/${id}\\.mp4\\?v=`);

describe('dist-media/index.html', () => {
  it('opens with the mix-all reel before the project cards', () => {
    expect(videoSrcs[0]).toMatch(mix('mix-all'));
    const firstCard = html.search(/<a[^>]+href="\/work\/[^"]+"/);
    expect(firstCard).toBeGreaterThan(-1);
    expect(html.indexOf('<video')).toBeLessThan(firstCard);
  });
  it('has the TTG and Wolf mixes', () => {
    expect(videoSrcs.some((s) => mix('mix-ttg').test(s))).toBe(true);
    expect(videoSrcs.some((s) => mix('mix-wolf').test(s))).toBe(true);
    expect(videoSrcs).toHaveLength(3);
  });
  it('adds a card for the video-only project ici, using its poster', () => {
    const card = root.querySelectorAll('a').find((a) => a.getAttribute('href') === '/work/ici');
    expect(card?.querySelector('img')?.getAttribute('src')).toBe('/showcase/media/videos/ici.webp');
  });
});
