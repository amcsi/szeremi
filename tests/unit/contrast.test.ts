import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const tokensCss = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');

function tokens(block: string): Record<string, string> {
  return Object.fromEntries([...block.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1], m[2]]));
}

const darkAt = tokensCss.search(/@media\s*\(prefers-color-scheme:\s*dark\)/);
const themes = { light: tokens(tokensCss.slice(0, darkAt)), dark: tokens(tokensCss.slice(darkAt)) };

// WCAG 2.x relative luminance and contrast ratio.
function luminance(hex: string): number {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)!
    .map((h) => parseInt(h, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT_ON_PAGE = ['--text', '--text-muted', '--accent-text', '--accent-2-text'];

describe('colour contrast (WCAG AA, 4.5:1 for normal text)', () => {
  it('computes known ratios', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#7b5cff', '#fbfaff')).toBeCloseTo(4.2, 2);
  });

  for (const [theme, t] of Object.entries(themes)) {
    for (const fg of TEXT_ON_PAGE) {
      for (const bg of ['--bg', '--surface']) {
        it(`${theme}: ${fg} on ${bg}`, () => {
          expect(t[fg], `${fg} in ${theme}`).toBeDefined();
          expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
        });
      }
    }
    it(`${theme}: --chip-text on --chip-bg`, () => {
      expect(contrast(t['--chip-text'], t['--chip-bg'])).toBeGreaterThanOrEqual(4.5);
    });
    it(`${theme}: --bg on --accent-text (filled contact links)`, () => {
      expect(contrast(t['--bg'], t['--accent-text'])).toBeGreaterThanOrEqual(4.5);
    });
  }
});

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

describe('accent colours', () => {
  it('are not used directly as text colours (use --accent-text / --accent-2-text)', () => {
    const offenders = walk(join(root, 'src'))
      .filter((f) => /\.(astro|css)$/.test(f))
      .flatMap((f) =>
        readFileSync(f, 'utf8')
          .split('\n')
          .map((line, i) => ({ where: `${relative(root, f)}:${i + 1}`, line: line.trim() }))
          .filter(({ line }) => /(^|[^-\w])color:\s*var\(--accent(-2)?\)/.test(line)),
      );
    expect(offenders).toEqual([]);
  });
});
