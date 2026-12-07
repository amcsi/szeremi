import { describe, expect, it } from 'vitest';
import { cvLabels, formatLocation, formatMonth, formatRange, renderInline } from '../../src/lib/i18n';

describe('formatMonth', () => {
  it('formats in English', () => {
    expect(formatMonth('2018-04', 'en')).toBe('Apr 2018');
  });
  it('formats in Hungarian', () => {
    expect(formatMonth('2018-04', 'hu')).toBe('2018. ápr.');
  });
});

describe('formatRange', () => {
  it('shows Present for a missing end in English', () => {
    expect(formatRange('2024-05', null, 'en')).toBe('May 2024 – Present');
  });
  it('shows jelenleg for a missing end in Hungarian', () => {
    expect(formatRange('2024-05', undefined, 'hu').endsWith('– jelenleg')).toBe(true);
  });
  it('joins two dates', () => {
    expect(formatRange('2018-04', '2024-04', 'en')).toBe('Apr 2018 – Apr 2024');
  });
});

describe('formatLocation', () => {
  it('names the country in the page language and appends the work mode', () => {
    expect(formatLocation({ city: 'Budapest', countryCode: 'HU' }, 'remote / hybrid', 'en')).toBe(
      'Budapest, Hungary (remote / hybrid)',
    );
    expect(formatLocation({ city: 'Budapest', countryCode: 'HU' }, 'távmunka / hibrid', 'hu')).toBe(
      'Budapest, Magyarország (távmunka / hibrid)',
    );
  });
  it('leaves out missing parts', () => {
    expect(formatLocation({ city: 'Budapest' }, undefined, 'en')).toBe('Budapest');
    expect(formatLocation(undefined, undefined, 'en')).toBe('');
  });
});

describe('cvLabels', () => {
  it('has the fixed titles and switch labels', () => {
    expect(cvLabels.en.title).toBe('CV');
    expect(cvLabels.hu.title).toBe('Önéletrajz');
    expect(cvLabels.en.otherLanguage).toBe('Magyarul');
    expect(cvLabels.hu.otherLanguage).toBe('English');
  });
});

describe('badge labels', () => {
  it('exist for both languages', () => {
    expect(cvLabels.hu.badgeTitle).toBe('TOP 3% TEHETSÉG');
    expect(cvLabels.hu.badgeVettedBy).toBe('Ellenőrizte:');
    expect(cvLabels.hu.badgeHire).toBe('Szerződtess');
    expect(cvLabels.en.badgeHire).toBe('Hire me');
  });
});

describe('renderInline', () => {
  it('escapes HTML', () => {
    expect(renderInline('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
  it('renders strong, em and code', () => {
    expect(renderInline('**a** *b* `c<d`')).toBe('<strong>a</strong> <em>b</em> <code>c&lt;d</code>');
  });
  it('keeps http, https and mailto links', () => {
    expect(renderInline('[x](https://e.com/?a=1&b=2)')).toContain('<a href="https://e.com/?a=1&amp;b=2"');
    expect(renderInline('[x](http://e.com)')).toContain('href="http://e.com"');
    expect(renderInline('[m](mailto:a@b.c)')).toContain('href="mailto:a@b.c"');
  });
  it('drops other link schemes but keeps the text', () => {
    const out = renderInline('[x](javascript:alert(1)) [y](data:text/html,hi)');
    expect(out).not.toContain('<a');
    expect(out).not.toContain('href');
    expect(out).toContain('x');
  });
  it('does not allow attribute injection through the URL', () => {
    expect(renderInline('[x](https://e.com/"onmouseover="alert(1))')).not.toContain('"onmouseover');
  });
});
