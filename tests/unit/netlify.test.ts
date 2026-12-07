import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('netlify.toml', () => {
  const redirects = readFileSync(join(process.cwd(), 'netlify.toml'), 'utf8')
    .split('[[redirects]]')
    .slice(1)
    .map((block) => Object.fromEntries([...block.matchAll(/^(\w+)\s*=\s*"?([^"\n]+)"?$/gm)].map((m) => [m[1], m[2]])));
  it('301-redirects /work to / and /hu to /cv/hu', () => {
    expect(redirects).toContainEqual({ from: '/work', to: '/', status: '301' });
    expect(redirects).toContainEqual({ from: '/hu', to: '/cv/hu', status: '301' });
  });
});
