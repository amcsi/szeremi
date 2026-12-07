import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { describe, expect, it } from 'vitest';
import extras from '../../src/data/showcase-extra.json';

// Built without MEDIA_BASE_URL: no videos, so video-only projects (ici) have no page.
const workDir = join(process.cwd(), 'dist/work');
const html = readFileSync(join(workDir, 'insightout.html'), 'utf8');
const root = parse(html);

describe('dist/work/ without MEDIA_BASE_URL', () => {
  it('holds exactly the 8 projects with screenshots', () => {
    expect(readdirSync(workDir).sort()).toEqual(
      [
        'allentek-analytics',
        'channel-dynamics',
        'digital-signage',
        'envision',
        'insightout',
        'insightout-mission-control',
        'obxcoin',
        'sentrics',
      ]
        .map((id) => `${id}.html`)
        .sort(),
    );
  });
});

describe('dist/work/insightout.html', () => {
  it('has the project name in h1', () => {
    expect(root.querySelector('h1')?.text).toContain('InsightOut');
  });
  it('shows the tagline', () => {
    expect(root.text).toContain('Multi-tenant BI & analytics platform');
  });
  it('shows the employer chain', () => {
    expect(root.text).toContain('TTG → Wolf & Co');
  });
  it('shows the years and what Attila owned', () => {
    expect(root.text).toContain(extras.insightout.years);
    expect(root.text).toContain(extras.insightout.owned);
  });
  it('links back to the work hub at /', () => {
    const back = root.querySelectorAll('main a').find((a) => a.text.includes('All work'));
    expect(back?.getAttribute('href')).toBe('/');
    expect(root.querySelectorAll('a').some((a) => a.getAttribute('href') === '/work')).toBe(false);
  });
  it('has 7 lazy gallery thumbnails inside buttons', () => {
    const thumbs = root.querySelectorAll('button[type="button"] img');
    expect(thumbs).toHaveLength(7);
    for (const img of thumbs) {
      expect(img.getAttribute('src')).toMatch(/^\/showcase\/media\/shots\//);
      expect(img.getAttribute('loading')).toBe('lazy');
      expect(img.getAttribute('alt')).toBeTruthy();
      expect(img.getAttribute('width')).toBeTruthy();
      expect(img.getAttribute('height')).toBeTruthy();
    }
  });
  it('gives the dialog image a placeholder src until a thumbnail is opened', () => {
    expect(root.querySelector('dialog img')!.getAttribute('src')).toMatch(/^data:image\/gif;base64,/);
  });
  it('has one dialog', () => {
    expect(root.querySelectorAll('dialog')).toHaveLength(1);
  });
  it('has no video', () => {
    expect(root.querySelectorAll('video')).toHaveLength(0);
  });
  it('has the work-insightout og:image', () => {
    const og = root.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '';
    expect(og.endsWith('/og/work-insightout.png')).toBe(true);
  });
  it('does not mention video in the description', () => {
    const desc = root.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
    expect(desc).toMatch(/^InsightOut: Multi-tenant BI & analytics platform\./);
    expect(desc).not.toContain('video');
  });
});
