import { existsSync, readdirSync, statSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'node-html-parser';

const ORIGIN = 'https://www.szeremi.org';
// Netlify redirects, not built files.
const REDIRECTS = new Set(['/hu']);

export function checkHtml(html, file, exists) {
  const problems = [];
  const root = parse(html);

  if (!root.querySelector('title')) problems.push('missing <title>');
  if (!root.querySelector('meta[name="description"]')) problems.push('missing meta description');

  if (file !== '404.html') {
    const canonical = root.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '';
    if (canonical !== ORIGIN && !canonical.startsWith(`${ORIGIN}/`)) problems.push('bad canonical');
    else if (canonical === `${ORIGIN}/`) problems.push('bad canonical');
  }

  const og = root.querySelector('meta[property="og:image"]')?.getAttribute('content');
  if (og !== undefined) {
    if (!og.startsWith(`${ORIGIN}/`)) {
      problems.push(`og:image must be absolute on ${ORIGIN}`);
    } else {
      const p = og.slice(ORIGIN.length);
      if (!exists(p)) problems.push(`og:image file missing: ${p}`);
    }
  }

  for (const a of root.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    const path = href.split(/[?#]/)[0];
    if (REDIRECTS.has(path)) continue;
    const found = path === '/' ? exists('/index.html') : exists(path) || exists(`${path}.html`) || exists(`${path}/index.html`);
    if (!found) problems.push(`broken link: ${path}`);
  }

  return problems;
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

function main() {
  const dir = process.argv[2] ?? 'dist';
  const exists = (p) => existsSync(join(dir, p)) && statSync(join(dir, p)).isFile();
  let failed = false;
  for (const full of walk(dir).filter((f) => f.endsWith('.html'))) {
    const file = relative(dir, full);
    for (const problem of checkHtml(readFileSync(full, 'utf8'), file, exists)) {
      console.error(`${file}: ${problem}`);
      failed = true;
    }
  }
  if (failed) process.exit(1);
  console.log(`check-dist: ${dir} OK`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
