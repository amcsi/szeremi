import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';
import { loadShowcase, videosFor } from '../../src/lib/showcase';

// Reads dist-media/, built by `pnpm test:dist:media` with MEDIA_BASE_URL=https://media.szeremi.org.
const workDir = join(process.cwd(), 'dist-media/work');
const root = parse(readFileSync(join(workDir, 'insightout.html'), 'utf8'));
const chapters = videosFor(loadShowcase(), 'insightout')[0].chapters;

describe('dist-media/work/ with MEDIA_BASE_URL', () => {
  it('has a page for the video-only project ici', () => {
    expect(existsSync(join(workDir, 'ici.html'))).toBe(true);
  });
});

describe('dist-media/work/insightout.html', () => {
  const videos = root.querySelectorAll('video');

  it('has one lazy video from the media host', () => {
    expect(videos).toHaveLength(1);
    const video = videos[0];
    expect(video.getAttribute('preload')).toBe('none');
    expect(video.getAttribute('src')).toMatch(
      /^https:\/\/media\.szeremi\.org\/showcase\/media\/videos\/insightout\.mp4\?v=/,
    );
    expect(video.hasAttribute('controls')).toBe(true);
    expect(video.hasAttribute('playsinline')).toBe(true);
    expect(video.hasAttribute('autoplay')).toBe(false);
  });
  it('has one chapter button per chapter', () => {
    const buttons = root.querySelectorAll('button[type="button"][data-start]');
    expect(buttons).toHaveLength(chapters.length);
    expect(buttons.map((b) => Number(b.getAttribute('data-start')))).toEqual(chapters.map((c) => c.start));
  });
  it('mentions video in the description', () => {
    const desc = root.querySelector('meta[name="description"]')?.getAttribute('content');
    expect(desc).toBe(
      'InsightOut: Multi-tenant BI & analytics platform. What Attila Szeremi built, with video and screenshots.',
    );
  });
});
