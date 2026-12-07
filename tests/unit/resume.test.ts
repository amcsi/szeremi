import { describe, expect, it } from 'vitest';
import en from '../../src/data/resume/en.json';
import hu from '../../src/data/resume/hu.json';
import { getResume, groupHighlights, PERSONAL_PROJECT_ORDER, validateResume } from '../../src/lib/resume';

describe('resume en.json', () => {
  it('validates', () => {
    expect(validateResume(en)).toEqual([]);
  });

  it('uses JSON Resume work keys', () => {
    expect(en.work[0].name).toBe('Wolf & Company');
    expect(en.work[0].startDate).toBe('2024-05');
    expect(en.work[0].url).toBeTruthy();
    for (const w of en.work) {
      expect(w).not.toHaveProperty('company');
      expect(w).not.toHaveProperty('website');
      expect(w).not.toHaveProperty('releaseDate');
    }
  });

  it('has projects instead of publications', () => {
    expect((en as Record<string, unknown>).publications).toBeUndefined();
    expect(en.projects.map((p) => p.name)).toEqual([
      'Japanese card game fan translation website',
      'Jogging website',
      'Yu-Gi-Oh! tournament locator',
      'Among Us lobby-code Discord bot',
    ]);
    expect(PERSONAL_PROJECT_ORDER).toEqual(en.projects.map((p) => p.name));
    for (const p of en.projects) {
      expect(p.custom.personal.buildNote).toBeTruthy();
    }
  });

  it('has the CV headline', () => {
    expect(en.basics.label).toBe('Full-Stack & DevOps Engineer | Laravel, React, AWS');
  });

  it('has the Discord bot', () => {
    expect(en.projects.find((p) => p.name === 'Among Us lobby-code Discord bot')).toEqual({
      name: 'Among Us lobby-code Discord bot',
      url: 'https://github.com/amcsi/discord-among-us-code-bot',
      summary: 'A Discord bot that collects the Among Us lobby codes players post into one always-updated message.',
      custom: { personal: { buildNote: 'Hand-built with Laravel in 2020.' } },
    });
  });

  it('links the Yu-Gi-Oh! tournament locator on its own domain', () => {
    expect(en.projects.find((p) => p.name === 'Yu-Gi-Oh! tournament locator')?.url).toBe('https://yugiohverseny.hu/');
  });

  it('keeps interests', () => {
    const names = en.interests.map((i) => i.name);
    expect(names).toContain('Spanish language');
    expect(names).toContain('Hispanic culture');
  });

  it('has meta', () => {
    expect(en.meta.language).toBe('en');
    expect(en.meta.translations).toEqual([
      { language: 'hu', url: 'https://www.szeremi.org/cv/hu' },
    ]);
    expect(en.meta.lastModified).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('rejects invalid data', () => {
    expect(validateResume({ ...en, work: [{ startDate: 'May 2024' }] }).length).toBeGreaterThan(0);
  });

  it('getResume returns the validated, memoised resume', () => {
    expect(getResume('en')).toBe(getResume('en'));
    expect(getResume('en').basics.name).toBe('Attila Szeremi');
  });
});

describe('highlight groups', () => {
  const job = {
    name: 'X',
    position: 'Dev',
    startDate: '2020-01',
    highlights: ['a', 'b', 'c'],
  };

  it('keeps ungrouped highlights as one unnamed group', () => {
    expect(groupHighlights(job)).toEqual([{ highlights: ['a', 'b', 'c'] }]);
    expect(groupHighlights({ ...job, highlights: undefined })).toEqual([]);
  });

  it('slices highlights into the named groups in order', () => {
    const grouped = { ...job, custom: { highlightGroups: [{ name: 'One', count: 1 }, { name: 'Two', count: 2 }] } };
    expect(groupHighlights(grouped)).toEqual([
      { name: 'One', highlights: ['a'] },
      { name: 'Two', highlights: ['b', 'c'] },
    ]);
  });

  it('rejects groups that do not add up to the highlights', () => {
    const bad = { ...job, custom: { highlightGroups: [{ name: 'One', count: 1 }] } };
    const errors = validateResume({ ...en, work: [bad] });
    expect(errors.some((e) => e.includes('highlightGroups'))).toBe(true);
  });
});

describe('resume hu.json', () => {
  it('validates', () => {
    expect(validateResume(hu)).toEqual([]);
  });

  it('has Hungarian meta pointing back to the English CV', () => {
    expect(hu.meta.language).toBe('hu');
    expect(hu.meta.translations).toEqual([{ language: 'en', url: 'https://www.szeremi.org/cv' }]);
  });

  it('keeps the English work dates', () => {
    expect(hu.work.length).toBe(en.work.length);
    hu.work.forEach((w, i) => {
      const e = en.work[i] as { startDate: string; endDate?: string };
      expect(w.startDate).toBe(e.startDate);
      expect((w as { endDate?: string }).endDate).toBe(e.endDate);
    });
  });

  it('puts the surname first', () => {
    expect(hu.basics.name).toBe('Szeremi Attila');
  });

  it('has the Hungarian CV headline', () => {
    expect(hu.basics.label).toBe('Full-Stack és DevOps mérnök | Laravel, React, AWS');
  });

  it('translates every personal project, with the English URLs in the same order', () => {
    expect(hu.projects.map((p) => p.url)).toEqual(en.projects.map((p) => p.url));
    hu.projects.forEach((p, i) => {
      expect(p.name).not.toBe(en.projects[i].name);
      expect(p.summary).not.toBe(en.projects[i].summary);
      expect(p.custom.personal.buildNote).not.toBe(en.projects[i].custom.personal.buildNote);
    });
  });
});
