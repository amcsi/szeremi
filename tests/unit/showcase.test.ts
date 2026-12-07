import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import manifest from '../../src/data/showcase/media-manifest.json';
import { getResume } from '../../src/lib/resume';
import {
  EMPLOYER_NAMES,
  EMPLOYER_WORK_NAMES,
  employerLabel,
  extraFor,
  formatTimestamp,
  loadShowcase,
  projectsForWork,
  projectsWithMedia,
  reel,
  screenshotsFor,
  staticUrl,
  videoUrl,
  videosFor,
} from '../../src/lib/showcase';

const sc = loadShowcase();
const m: Record<string, string> = manifest;
const ids = (enabled: boolean) => projectsWithMedia(sc, { videosEnabled: enabled }).map((p) => p.id);
const publicShowcase = fileURLToPath(new URL('../../public/showcase/', import.meta.url));

describe('projectsWithMedia', () => {
  it('lists every project with media, in showcase.json order', () => {
    expect(ids(true)).toEqual([
      'insightout',
      'insightout-mission-control',
      'sentrics',
      'channel-dynamics',
      'allentek-analytics',
      'digital-signage',
      'envision',
      'obxcoin',
      'ici',
    ]);
  });

  it('drops video-only projects when videos are disabled', () => {
    const without = ids(false);
    expect(without).toHaveLength(8);
    expect(without).not.toContain('ici');
  });
});

describe('media lookups', () => {
  it('finds project videos and screenshots', () => {
    expect(videosFor(sc, 'ici').map((v) => v.id)).toEqual(['ici']);
    expect(videosFor(sc, 'envision')).toEqual([]);
    expect(screenshotsFor(sc, 'ici')).toEqual([]);
    expect(screenshotsFor(sc, 'envision').every((s) => s.project === 'envision')).toBe(true);
  });

  it('finds the reels by id and keeps their chapters', () => {
    expect(reel(sc, 'mix-all')?.kind).toBe('mix');
    expect(reel(sc, 'mix-ttg')?.employer).toBe('ttg');
    expect(reel(sc, 'mix-wolf')?.chapters.length).toBeGreaterThan(0);
  });
});

describe('employerLabel', () => {
  it('joins employer names in listed order', () => {
    const insightout = sc.projects.find((p) => p.id === 'insightout')!;
    expect(employerLabel(sc, insightout)).toBe('TTG → Wolf & Co');
  });
});

describe('videoUrl', () => {
  it('is null without a media base', () => {
    expect(videoUrl('media/videos/ici.mp4', undefined, m)).toBeNull();
  });

  it('appends the content hash as a version query', () => {
    const url = videoUrl('media/videos/ici.mp4', 'https://media.example', m);
    expect(url).toMatch(/^https:\/\/media\.example\/showcase\/media\/videos\/ici\.mp4\?v=[0-9a-f]{8}$/);
  });

  it('ignores trailing slashes on the media base', () => {
    const expected = videoUrl('media/videos/ici.mp4', 'https://media.example', m);
    expect(videoUrl('media/videos/ici.mp4', 'https://media.example/', m)).toBe(expected);
    expect(videoUrl('media/videos/ici.mp4', 'https://media.example//', m)).toBe(expected);
  });

  it('has a manifest entry for every video', () => {
    expect(Object.keys(m).sort()).toEqual(sc.videos.map((v) => v.src).sort());
  });
});

describe('staticUrl', () => {
  it('serves from /showcase', () => {
    expect(staticUrl('media/shots/x.webp')).toBe('/showcase/media/shots/x.webp');
  });
});

describe('formatTimestamp', () => {
  it('formats whole seconds as m:ss', () => {
    expect(formatTimestamp(0)).toBe('0:00');
    expect(formatTimestamp(5.7)).toBe('0:05');
    expect(formatTimestamp(74.9)).toBe('1:14');
  });
});

describe('extraFor', () => {
  it('has an entry for every project with media', () => {
    for (const id of ids(true)) {
      const extra = extraFor(id);
      expect(extra.owned, id).not.toBe('');
      expect(extra.years, id).toMatch(/^\d{4}(–\d{4})?$/);
    }
  });

  it('throws for an unknown project', () => {
    expect(() => extraFor('nope')).toThrow(/nope/);
  });
});

describe('EMPLOYER_WORK_NAMES', () => {
  it('covers every showcase employer and matches CV employer names', () => {
    expect(Object.keys(EMPLOYER_WORK_NAMES).sort()).toEqual(Object.keys(sc.employers).sort());
    for (const lang of ['en', 'hu'] as const) {
      const workNames = getResume(lang).work.map((w) => w.name);
      for (const name of Object.values(EMPLOYER_WORK_NAMES)) {
        expect(workNames).toContain(name);
      }
    }
  });

  it('folds TTG into the Wolf & Company entry, which the CV shows as one role', () => {
    expect(EMPLOYER_WORK_NAMES).toEqual({ ttg: 'Wolf & Company', wolf: 'Wolf & Company' });
  });
});

describe('EMPLOYER_NAMES', () => {
  it('spells out every showcase employer for headings', () => {
    expect(EMPLOYER_NAMES).toEqual({ ttg: 'Treehouse Technology Group', wolf: 'Wolf & Company' });
    expect(Object.keys(EMPLOYER_NAMES).sort()).toEqual(Object.keys(sc.employers).sort());
  });
});

describe('projectsForWork', () => {
  const withMedia = projectsWithMedia(sc, { videosEnabled: true });

  it('lists TTG and Wolf projects once each, in showcase.json order, under Wolf & Company', () => {
    expect(projectsForWork(withMedia, 'Wolf & Company').map((p) => p.id)).toEqual(ids(true));
  });

  it('lists nothing under other employers', () => {
    expect(projectsForWork(withMedia, 'LifeWorks')).toEqual([]);
  });
});

describe('copied media', () => {
  it('has every screenshot, thumbnail and poster under public/showcase', () => {
    const files = [
      ...sc.screenshots.flatMap((s) => [s.src, s.thumb]),
      ...sc.videos.map((v) => v.poster),
    ];
    expect(files).toHaveLength(35 * 2 + 8);
    const missing = files.filter((f) => !existsSync(publicShowcase + f));
    expect(missing).toEqual([]);
  });

  it('does not copy video files into the repo', () => {
    for (const v of sc.videos) expect(existsSync(publicShowcase + v.src), v.src).toBe(false);
  });
});
