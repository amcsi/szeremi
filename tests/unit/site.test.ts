import { describe, expect, it } from 'vitest';
import { OG_PAGES } from '../../src/lib/og';
import { PITCH_HEADLINE, PITCH_LINE } from '../../src/lib/site';

describe('pitch copy', () => {
  it('is verbatim', () => {
    expect(PITCH_HEADLINE).toBe('Full-stack web developer since 2009.');
    expect(PITCH_LINE).toBe(
      '15+ years in PHP and JavaScript, eight of them owning long-lived production systems in Laravel, React and TypeScript.',
    );
  });
  it('titles the homepage link preview', () => {
    expect(OG_PAGES.find((p) => p.slug === 'index')).toMatchObject({ title: PITCH_HEADLINE, subtitle: PITCH_LINE });
  });
});
