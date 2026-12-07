import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const dir = join(process.cwd(), 'dist/_astro');
const css = readdirSync(dir)
  .filter((f) => f.endsWith('.css'))
  .map((f) => readFileSync(join(dir, f), 'utf8'))
  .join('\n');

const colourProps = (block: string) =>
  new Set([...block.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]).filter((n) => !['--radius-media', '--font-sans', '--heading-weight'].includes(n)));

function blockAfter(source: string, start: number): string {
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}' && --depth === 0) return source.slice(open + 1, i);
  }
  throw new Error('unbalanced CSS');
}

describe('theme tokens', () => {
  const mediaAt = css.search(/@media\s*\(prefers-color-scheme:\s*dark\)/);
  const light = [...css.matchAll(/:root\s*\{/g)].find((m) => m.index < mediaAt)!;

  it('has the same colour tokens in light and dark', () => {
    expect(mediaAt).toBeGreaterThan(-1);
    const lightProps = colourProps(blockAfter(css, light.index));
    const darkProps = colourProps(blockAfter(css, mediaAt));
    expect(lightProps.size).toBeGreaterThanOrEqual(10);
    expect([...darkProps].sort()).toEqual([...lightProps].sort());
  });

  it('does not hide horizontal overflow on body', () => {
    expect(css).not.toMatch(/overflow-x:\s*hidden/);
  });

  it('lets fixed-minimum grid tracks shrink on narrow screens', () => {
    // minmax(320px, 1fr) overflows a 320 px phone; minmax(min(320px, 100%), 1fr) does not.
    expect(css.match(/minmax\(\s*\d+px/g) ?? []).toEqual([]);
  });

  it('loads a font subset covering Hungarian double-acute letters', () => {
    const covers = (range: string, cp: number) =>
      range.split(',').some((part) => {
        const [lo, hi = lo] = part.trim().replace(/^U\+/i, '').split('-').map((h) => parseInt(h, 16));
        return cp >= lo && cp <= hi;
      });
    const ranges = [...css.matchAll(/@font-face\s*\{[^}]*unicode-range:\s*([^;}]+)/g)].map((m) => m[1]);
    for (const cp of [0x150, 0x151, 0x170, 0x171]) {
      expect(ranges.some((r) => covers(r, cp)), `U+${cp.toString(16)} (ő/Ő/ű/Ű)`).toBe(true);
    }
  });
});
