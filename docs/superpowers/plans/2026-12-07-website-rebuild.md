# szeremi.org Astro Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the client-side React SPA at www.szeremi.org with a static Astro site. It has a
hiring-facing `/work` hub, one page per showcase project, an English and a Hungarian CV, and real
HTML with an Open Graph image on every page.

**Architecture:** The site is a static Astro build, deployed by Netlify from `master`.
- The CV comes from JSON Resume files (`src/data/resume/{en,hu}.json`), validated at build
  against `@jsonresume/schema`.
- The showcase comes from `showcase.json`. A sync script copies it unchanged from the CV
  workspace's package. Screenshots and posters are committed under `public/showcase/`. MP4s live
  in Cloudflare R2 and render only when `MEDIA_BASE_URL` is set.
- Pages ship no JavaScript except three small inline scripts: the Hungarian banner, the
  lightbox and the video chapter buttons.

Two deviations from the spec's suggested details, both inside what it leaves to the builder:

- **The resume files are imported directly and validated in `src/lib/resume.ts`,** instead of
  going through content collections. Each file is a single document, and Astro's `file()`
  loader would split it into entries.
- **The overlay file is `src/data/showcase-extra.json`, holding `owned` and `years` per
  project.** The project pages need dates, and `showcase.json` has none per project.

**Tech Stack:** Astro 7.4, TypeScript, plain CSS with custom properties, Vitest,
node-html-parser (dist tests), ajv and ajv-formats, `@jsonresume/schema` 1.11, satori and
@resvg/resvg-js (OG images), `@astrojs/sitemap`, `@fontsource/plus-jakarta-sans`, pnpm 11,
Node 24.

**Spec:** `docs/superpowers/specs/2026-12-07-website-rebuild-design.md`

## Global Constraints

- **Branch.** Work on the orphan branch `astro-rebuild` in `/home/attila/0/szeremi`. Its first
  commit, `f5c2af1`, is the spec. Never push `master` without Attila's explicit go-ahead
  (Task 11).
- **Node.** Astro 7.4 requires Node ≥ 22.23.4. The local machine has 22.17.0. Use Node 24:
  write `.nvmrc` containing `24`, and set `NODE_VERSION = "24"` in Netlify.
- **Canonical origin.** `https://www.szeremi.org`. Every canonical URL and `og:image` is
  absolute on this origin.
- **URLs.**
  - No trailing slashes. Set `build.format: 'file'` and `trailingSlash: 'never'`, so `/cv` is
    served from `dist/cv.html`.
  - Routes: `/`, `/about`, `/work`, `/work/<project id>`, `/cv`, `/cv/hu`, the 404 page, and
    `/hu` (a 301 redirect to `/cv/hu`).
- **Language.**
  - English everywhere. Only `/cv/hu` is Hungarian, with `<html lang="hu">`.
  - Never auto-redirect by language or location.
  - Banner text, verbatim: `Magyarul is elérhető →`.
- **Pitch copy, verbatim:**
  - Headline: `Full-stack web developer since 2009.`
  - Line below it: `Today I build with AI at full speed, and 15+ years of experience is what
    keeps it shippable.`
- **Look.** Direction C: personal and colourful.
  - Photo beside the name, heavy sans-serif headings, about 16 px radius on media.
  - Purple accent `#7b5cff`, orange accent `#ff8a5b`.
  - Light and dark themes via `prefers-color-scheme`.
  - All colours and fonts live in CSS custom properties in `src/styles/tokens.css`.
- **Fonts.** The site font must render Hungarian `ő ű Ő Ű`. Load the latin-ext subset.
- **Showcase source.**
  - Only `/home/attila/0/ttg/cv/output/showcase/dist/`, overridable with the `SHOWCASE_DIST`
    environment variable.
  - **Never read from `/home/attila/0/ttg/cv/input/`.** It holds unblurred originals.
- **Video.**
  - Native `<video controls preload="none" muted playsinline poster>`: no autoplay, no
    third-party player.
  - Videos render only when `MEDIA_BASE_URL` is set at build time.
- **No analytics at launch.**
- **Footer on every page:** `This site is open source`, linking to
  `https://github.com/amcsi/szeremi`.
- **Credentials.** Never log in, and never put credentials in chat, commands or files. R2 and
  Cloudflare credentials come from Attila's own environment.
- **Browser checks.** Use the `chrome-live` MCP tools: Attila's `~/.chrome-ai` Chrome on port
  9222. If they can't connect, say that Chrome isn't running with
  `--remote-debugging-port=9222`. Don't switch browsers.
- **Commits.** Imperative subject under 72 characters, no type prefix, body optional. End with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

These are the five failure modes most likely to bite, and the task that pins each one:

1. **Hungarian glyphs** (`ő ű`) render as missing-glyph boxes in the web font or in OG images.
   Task 1 tests that the font CSS covers latin-ext. Task 8 tests that satori never needs a
   fallback font for `őűŐŰ`.
2. **`localStorage` is unavailable** (private window, blocked site data). The banner must still
   work and never throw. Task 4 tests a throwing storage stub.
3. **Before R2 is live, `MEDIA_BASE_URL` is unset.** ICI has only a video. With videos disabled,
   it must have no page and no card rather than an empty page. Task 5 tests this.
4. **Dark mode misses a colour.** Every colour token defined in `:root` must be redefined for
   dark mode. Task 1 has a dist test comparing the two token sets.
5. **Phone width (375 px).** The cards, gallery, video and CV must not cause horizontal page
   scroll. Task 10 runs a `chrome-live` check:
   `document.documentElement.scrollWidth <= innerWidth` on every route, in both themes.

---

### Task 1: Scaffold the Astro project

**Files:**
- Create: `package.json`, `.nvmrc`, `.gitignore`, `astro.config.mjs`, `tsconfig.json`,
  `vitest.config.ts`, `netlify.toml`, `README.md`
- Create: `src/lib/site.ts`, `src/styles/tokens.css`, `src/styles/global.css`,
  `src/layouts/Base.astro`, `src/components/Header.astro`, `src/components/Footer.astro`,
  `src/pages/index.astro` (placeholder, replaced in Task 9)
- Create: `scripts/check-dist.mjs`
- Copy from `master`: `LICENSE`, `public/favicon.svg`, `public/img/attila-szeremi.jpg`,
  `public/img/attila-szeremi-home.jpg`, `public/img/attila-szeremi-about.jpg`
- Test: `tests/unit/check-dist.test.ts`, `tests/dist/theme.test.ts`

**Interfaces:**
- Produces:
  - `SITE_URL = 'https://www.szeremi.org'`, `SITE_NAME = 'Attila Szeremi'`,
    `PITCH_HEADLINE` and `PITCH_LINE` (the verbatim copy above), all in `src/lib/site.ts`.
  - `Base.astro` props:
    `{ title: string; description: string; path: string; lang?: 'en' | 'hu'; ogSlug: string; alternates?: { hreflang: string; href: string }[]; noindex?: boolean; showHeader?: boolean }`.
    It renders:
    - `<title>`: `title` with ` · Attila Szeremi` appended, except on `/`, where the title is
      just `Attila Szeremi`;
    - the meta description;
    - the canonical link, `SITE_URL + path`;
    - `og:title`, `og:description`, `og:url`;
    - `og:image`, `SITE_URL + '/og/' + ogSlug + '.png'`, plus `twitter:card` =
      `summary_large_image`;
    - the alternates, a named slot `head` for JSON-LD, the header (default `true`), the default
      slot, and the footer.
  - `checkHtml(html: string, file: string, exists: (p: string) => boolean): string[]`, exported
    from `scripts/check-dist.mjs`. It returns problem strings.
  - Scripts:
    - `pnpm build`: `astro check && astro build && node scripts/check-dist.mjs`;
    - `pnpm test`: `vitest run tests/unit`;
    - `pnpm test:dist`: `vitest run tests/dist`, which requires a fresh build.

- [ ] **Step 1: Set up Node 24.** Run `nvm install 24 && nvm use 24`. Expected: `node -v`
  prints `v24.x`. Write `.nvmrc` containing `24`.

- [ ] **Step 2: Scaffold.**
  - Create the project by hand in the repo root. Don't use `create astro`, because it would
    overwrite `docs/`.
  - Dependencies: `astro@7.4`, `@astrojs/check`, `typescript`, `@astrojs/sitemap`,
    `@fontsource/plus-jakarta-sans`.
  - Dev dependencies: `vitest`, `node-html-parser`.
  - Add `"packageManager": "pnpm@11.5.2"` and `"engines": { "node": ">=22.23.4" }`.
  - `.gitignore`: `node_modules/`, `dist/`, `.astro/`, `.superpowers/`, `.idea/`, `.env`.
  - Delete the stray untracked `pnpm-workspace.yaml` and the empty `app/` directories left in
    the working tree after the branch switch. Neither belongs to this project.

- [ ] **Step 3: Configure Astro.** In `astro.config.mjs`:
  - `site: 'https://www.szeremi.org'`, `trailingSlash: 'never'`, `build: { format: 'file' }`;
  - integrations: `sitemap({ filter: (u) => !u.includes('/404') })`.

- [ ] **Step 4: Write the failing tests for `checkHtml`** in `tests/unit/check-dist.test.ts`.
  Use one valid fixture page and assert `[]`. Then assert one message per defect:
  - missing `<title>`: `'missing <title>'`;
  - missing meta description: `'missing meta description'`;
  - canonical not starting with `https://www.szeremi.org/`, or not exactly
    `https://www.szeremi.org` for the root: `'bad canonical'`;
  - `og:image` relative or off-origin: `'og:image must be absolute on https://www.szeremi.org'`;
  - `og:image` file not in dist: `'og:image file missing: /og/x.png'`;
  - an internal `href="/nope"` with neither `nope.html` nor `nope/index.html` in dist:
    `'broken link: /nope'`;
  - `href="/hu"` is allowed, because it's a Netlify redirect;
  - `404.html` is exempt from the canonical check.

- [ ] **Step 5: Run.** `pnpm test`. Expected: FAIL (`checkHtml` not defined).

- [ ] **Step 6: Implement `checkHtml`** in `scripts/check-dist.mjs`.
  - Use node-html-parser.
  - The module's main block walks `<dir>/**/*.html`, prints every problem with its file, and
    exits 1 if there are any. `<dir>` is the first command-line argument, defaulting to `dist`.
    Task 6 uses `dist-media`.
  - Only run the main block when the file is the entry point
    (`import.meta.url === pathToFileURL(process.argv[1]).href`).

- [ ] **Step 7: Run.** `pnpm test`. Expected: PASS.

- [ ] **Step 8: Write the design tokens.**
  - In `tokens.css`, define the colour tokens in `:root`, then redefine every one inside
    `@media (prefers-color-scheme: dark) { :root { … } }`.
  - Tokens: `--bg`, `--surface`, `--text`, `--text-muted`, `--accent`, `--accent-2`,
    `--border`, `--chip-bg`, `--chip-text`, `--shadow`.
  - Also define `--radius-media: 16px`, `--font-sans: 'Plus Jakarta Sans', system-ui, sans-serif`
    and a heading weight of 800.
  - `global.css` imports the font's latin and latin-ext weights 400, 600 and 800, then
    `tokens.css`.
  - Keep a 16 px side gutter, and avoid horizontal scroll at 375 px.

- [ ] **Step 9: Write `tests/dist/theme.test.ts`.**
  - Read the built CSS from `dist/_astro/*.css`.
  - Assert that the set of `--*` colour property names in the light `:root` equals the set
    inside the dark media query.
  - Assert that the CSS contains a `@font-face` whose `unicode-range` includes `U+0150-0151`
    (ő/Ő) and `U+0170-0171` (ű/Ű).

- [ ] **Step 10: Implement `Base.astro`, `Header.astro` and `Footer.astro`.**
  - Header links: `Attila Szeremi` → `/`, `Work` → `/work`, `CV` → `/cv`, `About` → `/about`.
  - Footer: the open-source line from the Global Constraints.
  - Placeholder `index.astro` uses `Base` with `ogSlug="index"`.
  - Add a temporary `public/og/index.png`: any 1200×630 PNG, so the check passes. Task 8
    replaces it.

- [ ] **Step 11: Write `netlify.toml`.**

  ```toml
  [build]
  command = "pnpm build"
  publish = "dist"
  [build.environment]
  NODE_VERSION = "24"
  [[redirects]]
  from = "/hu"
  to = "/cv/hu"
  status = 301
  ```

- [ ] **Step 12: Build and run the dist tests.** `pnpm build && pnpm test:dist`. Expected: the
  build succeeds, `check-dist` reports no problems, and the theme tests pass.

- [ ] **Step 13: Commit.** Use a README with setup (`nvm use`, `pnpm install`), scripts, the
  sync step (Task 5) and deploy notes. Subject: `Scaffold Astro site with layout and dist checks`.

### Task 2: Migrate and validate the resume data

**Files:**
- Create: `src/data/resume/en.json`, migrated from `master:data/resume.json`
- Create: `src/lib/resume.ts`
- Test: `tests/unit/resume.test.ts`
- Add dependencies: `ajv`, `ajv-formats`, `@jsonresume/schema@1.11`

**Interfaces:**
- Produces, in `src/lib/resume.ts`:
  - `type Lang = 'en' | 'hu'`.
  - `type Resume`: the JSON Resume fields the site renders. These are `basics`, `work`,
    `projects`, `skills`, `languages`, `interests` and `meta`, plus each project's
    `custom.personal?: { buildNote: string }`.
  - `validateResume(data: unknown): string[]`, which returns every error message: ajv errors
    against `@jsonresume/schema`'s `schema.json`, plus zod errors for the site's required
    fields.
  - `getResume(lang: Lang): Resume`. It imports the JSON, throws
    `Error('Invalid resume <lang>:\n' + errors.join('\n'))` if validation fails, and memoises
    the result.
  - `PERSONAL_PROJECT_ORDER`: the names in display order.

- [ ] **Step 1: Write the failing tests:**
  - `validateResume(en)` returns `[]`.
  - `en.work[0]` has `name === 'Wolf & Company'`, `startDate === '2024-05'` and a `url`. No
    entry has a `company`, `website` or `releaseDate` key.
  - `en.publications` is undefined. `en.projects` names, in order: `Japanese card game fan
    translation website`, `Jogging website`, `Yu-Gi-Oh! tournament locator`. Add the Discord
    bot only after Attila supplies its details (Task 10).
  - Every project has a `custom.personal.buildNote`.
  - `en.interests` still contains `Spanish language` and `Hispanic culture`.
  - `en.meta.language === 'en'`, `en.meta.translations` deep-equals
    `[{ language: 'hu', url: 'https://www.szeremi.org/cv/hu' }]`, and `en.meta.lastModified`
    matches `/^\d{4}-\d{2}-\d{2}T/`.
  - `validateResume({ ...en, work: [{ startDate: 'May 2024' }] })` returns a non-empty array.
    This proves the validation actually bites.

- [ ] **Step 2: Run.** `pnpm test`. Expected: FAIL (the module and file are missing).

- [ ] **Step 3: Migrate the data.** Change only structure, never wording.
  - Renames: `work[].company` → `name`, `work[].website` → `url`, `releaseDate` →
    `startDate`, `basics.website` → `basics.url`, `basics.picture` → `basics.image`.
  - Set `basics.url` to `https://www.szeremi.org`.
  - `publications[]` → `projects[]`, with `website` → `url`. Drop the `My own website` entry,
    which becomes the footer link.
  - Add the YGO locator:
    - `url`: `https://yugiohverseny.netlify.app/`. The custom domain has a broken certificate
      until Attila fixes it in Netlify.
    - `custom.personal.buildNote`: `Built with React and TypeScript using Cursor.`
  - Build notes:
    - lycee: `Hand-built with Laravel and Vue.js, and maintained for years.`
    - jogging: `Hand-built with Laravel and Vue.js.`
  - Add `$schema` (the jsonresume.org schema URL) and the `meta` block. Set `meta.version` to
    `v1.11.0` and `lastModified` to the migration time.

- [ ] **Step 4: Implement `src/lib/resume.ts`.** Compile the ajv validator once, with
  `allErrors: true` and ajv-formats. Pin the zod site schema to the fields the pages read.

- [ ] **Step 5: Run.** `pnpm test`. Expected: PASS.

- [ ] **Step 6: Commit.** `Migrate resume.json to JSON Resume 1.11 with build-time validation`

### Task 3: English CV page

**Files:**
- Create: `src/lib/i18n.ts`
- Create: `src/components/cv/CvPage.astro`, shared by both languages, with `WorkEntry.astro`,
  `ProjectEntry.astro` and `SkillGroup.astro` beside it
- Create: `src/components/ToptalBadge.astro`, `src/components/PersonJsonLd.astro`
- Create: `src/pages/cv.astro`
- Test: `tests/unit/i18n.test.ts`, `tests/dist/cv.test.ts`

**Interfaces:**
- Consumes: `getResume`, `Lang` and `Resume` (Task 2); `Base` (Task 1).
- Produces, in `src/lib/i18n.ts`:
  - `cvLabels: Record<Lang, { title: string; work: string; projects: string; skills: string; languages: string; interests: string; present: string; lastUpdated: string; otherLanguage: string }>`.
    - For `en`, `otherLanguage` is `Magyarul`. For `hu`, it is `English`.
    - `hu.title` is `Önéletrajz`. `en.title` is `CV`.
  - `formatMonth(iso: string, lang: Lang): string`, using `Intl.DateTimeFormat` with
    `{ year: 'numeric', month: 'short' }`.
  - `formatRange(start: string, end: string | null | undefined, lang: Lang): string`. It joins
    the two dates with ` – `. A missing end shows `present` from the labels.
- `CvPage.astro` props: `{ lang: Lang }`.
- `PersonJsonLd.astro` props: `{ resume: Resume }`. It emits
  `<script type="application/ld+json">` with a schema.org `Person`: `name`, `url`, `image`,
  `jobTitle: 'Full-stack web developer'`, and `sameAs` from `basics.profiles[].url`.

- [ ] **Step 1: Write the failing unit tests:**
  - `formatMonth('2018-04', 'en') === 'Apr 2018'`;
  - `formatMonth('2018-04', 'hu') === '2018. ápr.'`;
  - `formatRange('2024-05', null, 'en') === 'May 2024 – Present'`;
  - `formatRange('2024-05', null, 'hu')` ends with `– jelenleg`.

- [ ] **Step 2: Write the failing dist test** for `dist/cv.html`:
  - `<html lang="en">`;
  - an `h1` containing `Attila Szeremi`;
  - `Wolf & Company` appears before `Treehouse Technology Group`;
  - the text `Last updated` is present;
  - a link to `/cv/hu` with text `Magyarul`;
  - a JSON-LD script that parses, with `@type === 'Person'`;
  - a Toptal badge link to the profile URL from the current `ToptalBadge.tsx` on `master`;
  - `og:image` ends with `/og/cv.png`.

- [ ] **Step 3: Run.** `pnpm test && pnpm build; pnpm test:dist`. Expected: FAIL.

- [ ] **Step 4: Implement `i18n.ts`, the CV components and `cv.astro`.**
  - `cv.astro` renders `<CvPage lang="en" />` inside `Base`, with `ogSlug="cv"`.
  - Port the Toptal badge from `master:app/components/atoms/ToptalBadge.tsx` and its CSS as a
    static Astro component in direction C styling.
  - Highlights may contain inline Markdown (JSON Resume 1.8). Render `**strong**`, `*em*`,
    `` `code` `` and `[links](https://…)` with a small escaping helper, `renderInline(text)`,
    in `i18n.ts`. Unit-test it: it escapes `<script>`, and keeps only `http(s)` and `mailto`
    links.

- [ ] **Step 5: Run.** `pnpm test && pnpm build && pnpm test:dist`. Expected: PASS. Then add
  `public/og/cv.png` as a placeholder, as in Task 1, until Task 8.

- [ ] **Step 6: Commit.** `Add the English CV page generated from resume.json`

### Task 4: Hungarian CV, banner and redirect

**Files:**
- Create: `src/data/resume/hu.json`
- Create: `src/pages/cv/hu.astro`
- Create: `src/lib/hu-banner.ts`, `src/components/HuBanner.astro`
- Modify: `src/pages/cv.astro` (adds the banner and the alternates)
- Test: `tests/unit/hu-banner.test.ts`, `tests/unit/resume.test.ts` (add cases),
  `tests/dist/cv.test.ts` (add cases)

**Interfaces:**
- Consumes: `CvPage` and `cvLabels` (Task 3); `getResume('hu')` (Task 2).
- Produces, in `src/lib/hu-banner.ts`:
  - `prefersHungarian(languages: readonly string[]): boolean`. True if any entry is `hu` or
    starts with `hu-`, case-insensitively.
  - `isDismissed(storage: Pick<Storage, 'getItem'> | null): boolean`.
  - `dismiss(storage: Pick<Storage, 'setItem'> | null): void`. It uses the key
    `hu-banner-dismissed`, and never throws: both functions wrap storage access in
    `try`/`catch`.
- The CV alternates, used on both CV pages: `hreflang="en"` → `/cv`, `hreflang="hu"` →
  `/cv/hu`, `hreflang="x-default"` → `/cv`.

- [ ] **Step 1: Write the failing unit tests:**
  - `prefersHungarian(['en-GB', 'hu-HU']) === true`;
  - `prefersHungarian(['HU']) === true`;
  - `prefersHungarian(['en-US', 'de']) === false`;
  - `prefersHungarian([]) === false`;
  - `isDismissed(null) === false`;
  - with a storage stub whose `getItem` throws, `isDismissed` returns `false`;
  - with a stub whose `setItem` throws, `dismiss` doesn't throw;
  - a round trip with a `Map`-backed stub returns `true`.

  This last group pins Review Focus 2.

- [ ] **Step 2: Add resume tests:**
  - `validateResume(hu)` returns `[]`;
  - `hu.meta.language === 'hu'`;
  - `hu.meta.translations` deep-equals
    `[{ language: 'en', url: 'https://www.szeremi.org/cv' }]`;
  - `hu.work.length === en.work.length`, with each entry's `startDate` and `endDate` equal to
    the English one;
  - `hu.basics.name === 'Szeremi Attila'`. Hungarian name order is surname first.

- [ ] **Step 3: Add dist tests:**
  - `dist/cv/hu.html` has `<html lang="hu">`, an `h1` containing `Szeremi Attila`, and the text
    `jelenleg`.
  - Both CV pages carry all three alternates.
  - `dist/cv.html` contains a `[hidden]` element with the text `Magyarul is elérhető →`, linking
    to `/cv/hu`.

- [ ] **Step 4: Run.** Expected: FAIL.

- [ ] **Step 5: Write `hu.json`.**
  - Translate every text field of `en.json` into natural Hungarian. Keep company names, product
    names and technology names in English.
  - Keep the same structure, dates and URLs. Set `meta.lastModified` to the translation time.
  - Attila reviews it in Task 10.

- [ ] **Step 6: Implement `HuBanner.astro`.**
  - It renders the banner with the `hidden` attribute and a dismiss button labelled
    `Bezárás`.
  - A `<script>` imports `prefersHungarian`, `isDismissed` and `dismiss`. It un-hides the banner
    when `prefersHungarian(navigator.languages) && !isDismissed(safeLocalStorage())`.
    `safeLocalStorage()` returns `null` if accessing `localStorage` throws.
  - Add `cv/hu.astro`: `<CvPage lang="hu" />`, `lang="hu"`, `ogSlug="cv-hu"`, the alternates,
    and the title `Önéletrajz`.

- [ ] **Step 7: Run.** `pnpm test && pnpm build && pnpm test:dist`. Expected: PASS.

- [ ] **Step 8: Commit.** `Add the Hungarian CV with a suggestion banner on /cv`

### Task 5: Showcase data layer and sync script

**Files:**
- Create: `scripts/sync-showcase.mjs`
- Create, via the sync script: `src/data/showcase/showcase.json`,
  `src/data/showcase/media-manifest.json`, `public/showcase/media/shots/*.webp`,
  `public/showcase/media/videos/*.webp` (posters)
- Create: `src/data/showcase-extra.json`, `src/lib/showcase.ts`
- Test: `tests/unit/showcase.test.ts`, `tests/unit/sync-showcase.test.ts`

**Interfaces:**
- Produces:
  - **`sync-showcase.mjs`.** Running `node scripts/sync-showcase.mjs` copies `showcase.json`
    byte for byte, the screenshots and their thumbnails, and the posters. It writes the
    manifest: `{ "<src>": "<first 8 hex of sha256>" }` for every video `src`.
    - `--upload` additionally runs `aws s3 sync <dist>/media/videos
      s3://$R2_BUCKET/showcase/media/videos --exclude "*" --include "*.mp4" --endpoint-url
      https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com --cache-control "public, max-age=31536000"`.
      Credentials come from the standard `AWS_*` variables in Attila's environment.
    - The script exports
      `hashFile(path: string): Promise<string>` and
      `buildManifest(videos: { src: string }[], distDir: string): Promise<Record<string, string>>`.
    - It refuses to run if `SHOWCASE_DIST` resolves inside `/home/attila/0/ttg/cv/input`.
  - **`src/data/showcase-extra.json`:**
    `{ "<project id>": { "owned": string, "years": string } }`. `owned` is inline Markdown
    describing what Attila personally owned. `years` looks like `2020–2026`.
  - **`src/lib/showcase.ts`:**
    - zod schema and types `Showcase`, `ShowcaseProject`, `ShowcaseVideo` (with `chapters`),
      `ShowcaseScreenshot`, matching the version 1 field names exactly;
    - `loadShowcase(): Showcase` (validated);
    - `videosEnabled(): boolean`, which is `Boolean(import.meta.env.MEDIA_BASE_URL)`;
    - `projectsWithMedia(sc: Showcase, opts: { videosEnabled: boolean }): ShowcaseProject[]`,
      in `showcase.json` order;
    - `videosFor(sc, projectId): ShowcaseVideo[]` and
      `screenshotsFor(sc, projectId): ShowcaseScreenshot[]`;
    - `reel(sc, id: 'mix-all' | 'mix-ttg' | 'mix-wolf'): ShowcaseVideo | undefined`;
    - `videoUrl(src: string, base: string | undefined, manifest: Record<string, string>): string | null`,
      which returns `null` when there's no base, and otherwise
      `` `${base}/showcase/${src}?v=${manifest[src]}` ``;
    - `staticUrl(src: string): string`, which returns `` `/showcase/${src}` ``;
    - `employerLabel(sc, project): string`, which joins the employer names in listed order with
      ` → `;
    - `extraFor(projectId): { owned: string; years: string }`, which throws if the entry is
      missing;
    - `formatTimestamp(sec: number): string`;
    - `EMPLOYER_WORK_NAMES: Record<string, string>` =
      `{ ttg: 'Treehouse Technology Group', wolf: 'Wolf & Company' }`.

- [ ] **Step 1: Write the failing tests** in `tests/unit/showcase.test.ts`, against the synced
  real data:
  - `projectsWithMedia(sc, { videosEnabled: true })` returns 9 ids, in this order:
    `insightout`, `insightout-mission-control`, `sentrics`, `channel-dynamics`,
    `allentek-analytics`, `digital-signage`, `envision`, `obxcoin`, `ici`.
  - With `videosEnabled: false`, it returns 8 ids and excludes `ici`. This pins Review Focus 3.
  - `employerLabel(sc, insightout) === 'TTG → Wolf & Co'`.
  - `videoUrl('media/videos/ici.mp4', undefined, m) === null`.
  - With a base, the URL ends with `?v=` plus 8 hex characters.
  - `formatTimestamp(5.7) === '0:05'`, `formatTimestamp(74.9) === '1:14'`.
  - Every id from `projectsWithMedia(…, { videosEnabled: true })` has an `extraFor` entry.
  - Every value of `EMPLOYER_WORK_NAMES` equals some `getResume('en').work[].name`.
  - Every screenshot `src` and `thumb`, and every video `poster`, exists under
    `public/showcase/`.

- [ ] **Step 2: Write the failing tests** in `tests/unit/sync-showcase.test.ts`:
  - `hashFile` of a temp file containing `abc` returns `ba7816bf`.
  - `buildManifest` maps each `src` to that file's hash.
  - Changing the file's bytes changes the hash. A re-render then produces a new URL, so there's
    no stale cache.

- [ ] **Step 3: Run.** `pnpm test`. Expected: FAIL.

- [ ] **Step 4: Implement the sync script and run it** without `--upload`. Expected: 35
  screenshots, 35 thumbnails and 8 posters copied; the manifest has 8 entries;
  `diff <dist>/showcase.json src/data/showcase/showcase.json` is empty.

- [ ] **Step 5: Implement `showcase.ts`.** Write `showcase-extra.json` with draft `owned`
  summaries (one or two sentences each) and `years` for all 9 projects.
  - Draft from `/home/attila/0/ttg/cv/docs/cv-work-history.md` and `showcase-plan.md`.
  - Claim only what those docs attribute to Attila. Where a colleague built part of something,
    say what Attila built (see the chat-sidebar note in `cv-suggestions.md` §1).
  - Attila reviews the drafts in Task 10.

- [ ] **Step 6: Run.** `pnpm test`. Expected: PASS.

- [ ] **Step 7: Commit.** `Import the showcase package and add its data layer`

### Task 6: Project pages

**Files:**
- Create: `src/pages/work/[id].astro`
- Create: `src/components/showcase/VideoPlayer.astro`, `src/components/showcase/Gallery.astro`,
  `src/components/showcase/EmployerChip.astro`
- Test: `tests/dist/project-pages.test.ts`

**Interfaces:**
- Consumes: all of `src/lib/showcase.ts` (Task 5); `Base` (Task 1).
- Produces:
  - `VideoPlayer.astro` props: `{ video: ShowcaseVideo; url: string }`. It renders the
    `<video>` with `poster={staticUrl(video.poster)}`, `width` and `height`. Below it is an
    `<ol>` of chapter buttons, each `data-start`, showing `formatTimestamp(start)`, `feature`
    and `chip`. A small script seeks and plays when a button is clicked.
  - `Gallery.astro` props: `{ shots: ShowcaseScreenshot[] }`. It renders a grid of `thumb`
    images, using `alt`, `width` and `height`, inside buttons. One `<dialog>` shows the full
    `src` and `caption`. The dialog closes on Esc (native), on a close button, and on a backdrop
    click.
  - `EmployerChip.astro` props: `{ label: string }`.

- [ ] **Step 1: Write the failing dist tests.** Build without `MEDIA_BASE_URL`:
  - `dist/work/` contains exactly the 8 project HTML files, and no `ici.html`.
  - `dist/work/insightout.html` has:
    - an `h1` with `InsightOut`;
    - the tagline `Multi-tenant BI & analytics platform`;
    - the text `TTG → Wolf & Co`;
    - the `years` and `owned` text from `showcase-extra.json`;
    - 7 gallery thumbnails whose `src` starts with `/showcase/media/shots/`;
    - one `<dialog>`;
    - no `<video>` element;
    - `og:image` ending with `/og/work-insightout.png`.

  Then build with `MEDIA_BASE_URL=https://media.szeremi.org` and assert:
  - `dist/work/ici.html` exists;
  - `insightout.html` has one `<video preload="none">` whose `src` starts with
    `https://media.szeremi.org/showcase/media/videos/insightout.mp4?v=`, and chapter buttons
    whose count equals that video's `chapters.length`.

  Run the two builds via a `test:dist:media` script that sets the variable and builds into
  `dist-media/`. Point the second group of assertions at `dist-media/`, and add `dist-media/` to
  `.gitignore`.

- [ ] **Step 2: Run.** Expected: FAIL.

- [ ] **Step 3: Implement the components and `[id].astro`.**
  - `getStaticPaths` comes from `projectsWithMedia(loadShowcase(), { videosEnabled: videosEnabled() })`.
  - Page order: back link to `/work`, `h1`, tagline, employer chip with years, the `owned`
    paragraph (rendered with `renderInline`), the video(s), then the gallery.
  - Description: `` `${name}: ${tagline}. What Attila Szeremi built, with video and screenshots.` ``,
    shortened to suit when there's no video.
  - `ogSlug`: `` `work-${id}` ``.
  - Add placeholder OG PNGs until Task 8.

- [ ] **Step 4: Run** both dist builds and tests. Expected: PASS.

- [ ] **Step 5: Commit.** `Add showcase project pages with video chapters and gallery`

### Task 7: Work hub

**Files:**
- Create: `src/pages/work.astro`, `src/components/showcase/ProjectCard.astro`,
  `src/components/PersonalProjects.astro`, `src/components/ContactLinks.astro`
- Create: `src/data/how-i-work.md`, a single short paragraph
- Modify: `src/components/cv/CvPage.astro`. Under the Treehouse and Wolf entries, link to the
  projects whose `employers` include that employer, using `EMPLOYER_WORK_NAMES`.
- Test: `tests/dist/work.test.ts`

**Interfaces:**
- Consumes: `showcase.ts` (Task 5); `getResume` (Task 2); `ToptalBadge` and `PersonJsonLd`
  (Task 3); `VideoPlayer` (Task 6).
- Produces: `ProjectCard.astro` props:
  `{ project: ShowcaseProject; label: string; years: string; image: { src: string; alt: string; width: number; height: number } }`.
  The image is the first screenshot's thumbnail, falling back to the video poster.

- [ ] **Step 1: Write the failing dist tests** for `dist/work.html`, built without media:
  - The `h1` text equals `PITCH_HEADLINE`, and `PITCH_LINE` is present.
  - The photo `img` has `src="/img/attila-szeremi.jpg"`.
  - There are 8 links to `/work/<id>` from cards, in `showcase.json` order.
  - There's no `<video>`.
  - A heading `How I work` is followed by the paragraph from `how-i-work.md`.
  - There are personal-project links to `https://lycee-tcg.eu/`,
    `https://jogging.szeremi.org/` and `https://yugiohverseny.netlify.app/`, each with its build
    note.
  - The contact links include GitHub, LinkedIn and email from `basics`, plus the Toptal badge.
  - There's a link to `/cv`.
  - There's a Person JSON-LD block.

  For the media build:
  - the first `<video>` on the page is `mix-all`, and comes before the project cards;
  - `mix-ttg` and `mix-wolf` are present.

  In `dist/cv.html`, the Wolf & Company entry contains a link to `/work/insightout`.

- [ ] **Step 2: Run.** Expected: FAIL.

- [ ] **Step 3: Implement.**
  - Page order: hero (photo, name, pitch), reel, `Work` cards, a single continuity line, TTG and
    Wolf mixes, `How I work`, `Personal projects`, `Contact`, then `Full CV →`.
  - Continuity line: `Eight years on the same products: Treehouse Technology Group from 2018,
    then Wolf & Company from 2024.`
  - Draft `how-i-work.md` per spec §1:
    - say what Attila hands to AI and what he keeps: architecture, review, judgement;
    - make it confident and specific;
    - don't claim to review better than AI;
    - stay under 90 words.
  - Attila approves the continuity line and the paragraph in Task 10.

- [ ] **Step 4: Run** both dist builds and tests. Expected: PASS.

- [ ] **Step 5: Commit.** `Add the /work hub with pitch, reels and project cards`

### Task 8: Open Graph images

**Files:**
- Create: `src/lib/og.ts`, `src/pages/og/[...slug].png.ts`
- Delete: every placeholder `public/og/*.png`
- Test: `tests/unit/og.test.ts`, `tests/dist/og.test.ts`
- Add dependencies: `satori`, `@resvg/resvg-js`

**Interfaces:**
- Consumes: `loadShowcase`, `projectsWithMedia`, `staticUrl` (Task 5); `getResume` (Task 2).
- Produces:
  - `renderOgPng(opts: { title: string; subtitle: string; image?: Uint8Array; loadAdditionalAsset?: (code: string, segment: string) => Promise<unknown> }): Promise<Uint8Array>`.
    It renders 1200×630 in direction C: name and avatar top-left, a large title, the subtitle,
    and optionally a rounded image panel on the right.
  - `OG_PAGES: { slug: string; title: string; subtitle: string; imageFile?: string }[]`, with
    slugs `index`, `about`, `work`, `cv`, `cv-hu`, and `work-<id>` for every project in
    `projectsWithMedia(sc, { videosEnabled: true })`.
  - Project images: the first screenshot `src`, or else the poster, read from `public/`.
  - `cv-hu` title: `Szeremi Attila — Önéletrajz`.

- [ ] **Step 1: Write the failing unit tests:**
  - `renderOgPng({ title: 'Önéletrajz', subtitle: 'Szeremi Attila őűŐŰ' })` resolves to bytes
    beginning with the PNG signature `89 50 4E 47`.
  - Pass a `loadAdditionalAsset` spy and assert it was never called. Satori calls it only for
    glyphs missing from the supplied fonts, so this pins Review Focus 1.
  - Decode the PNG header and assert it's 1200×630.

- [ ] **Step 2: Write the failing dist test:** every page's `og:image` path exists in `dist/` as
  a PNG of 1200×630.

- [ ] **Step 3: Run.** Expected: FAIL.

- [ ] **Step 4: Implement.**
  - Pass satori the Plus Jakarta Sans `.woff` files (weights 400 and 800, latin and latin-ext)
    from `@fontsource/plus-jakarta-sans/files/`. Satori can't read woff2.
  - The endpoint's `getStaticPaths` comes from `OG_PAGES`. Each one returns
    `new Response(png, { headers: { 'Content-Type': 'image/png' } })`.

- [ ] **Step 5: Run.** `pnpm test && pnpm build && pnpm test:dist`. Expected: PASS.

- [ ] **Step 6: Commit.** `Generate Open Graph images for every page at build time`

### Task 9: Landing, About, 404 and sitemap

**Files:**
- Modify: `src/pages/index.astro`
- Create: `src/pages/about.astro`, `src/pages/404.astro`
- Test: `tests/dist/pages.test.ts`

**Interfaces:**
- Consumes: `Base` (Task 1).

- [ ] **Step 1: Write the failing dist tests:**
  - `dist/index.html` has no header nav. It has:
    - the `h1` text `Full-Stack Web Developer`;
    - an `img` with `src="/img/attila-szeremi-home.jpg"` inside a link to `/about`;
    - the text `Attila Szeremi`;
    - one link to `/work`.
  - `dist/about.html` contains the quote
    `It's time to code and chew bubble gum. And I'm all out of gum.`, and the opening words of
    `aboutPage.p1`, `p2` and `p4` from `master:app/constants/lang/en.js`. It does **not**
    contain `LifeWorks` or `Today I live in London`.
  - `dist/404.html` exists, has `<meta name="robots" content="noindex">`, and links to `/` and
    `/work`.
  - `dist/sitemap-index.xml` exists. The sitemap lists `/`, `/about`, `/work`, `/cv`, `/cv/hu`
    and the 8 project URLs (media-less build), without trailing slashes, and without `404`.

- [ ] **Step 2: Run.** Expected: FAIL.

- [ ] **Step 3: Implement.**
  - **Landing:** port it with its content unchanged, in direction C styling, with
    `showHeader={false}`. Add one link: `See my work →` to `/work`.
  - **About:** the quote, then p1, p2 and p4 verbatim from `en.js`, then
    `attila-szeremi-about.jpg`.
  - **404:** `noindex`, and links home and to `/work`.

- [ ] **Step 4: Run.** `pnpm build && pnpm test:dist`. Expected: PASS.

- [ ] **Step 5: Commit.** `Port the landing and about pages and add 404 and sitemap`

### Task 10: Content review with Attila, and a full browser check

**Files:**
- Modify, per Attila's feedback: `src/data/showcase-extra.json`, `src/data/how-i-work.md`,
  `src/pages/work.astro` (the continuity line), `src/data/resume/hu.json`,
  `src/data/resume/en.json` (the Discord bot)

- [ ] **Step 1: Show Attila every draft in one message,** and wait for his answers:
  - the 9 `owned` summaries and `years`;
  - the `How I work` paragraph;
  - the continuity line;
  - the full `hu.json` translation, as a link to the file;
  - the Discord bot's name, link and build note, or whether to omit it;
  - whether `yugiohverseny.szeremi.org` has been fixed in Netlify, so the link can switch from
    the `netlify.app` URL.

- [ ] **Step 2: Apply his edits,** and add the Discord bot entry if he supplies it.
  `pnpm test && pnpm build && pnpm test:dist`. Expected: PASS.

- [ ] **Step 3: Run the browser check.**
  - Run `pnpm build && pnpm preview`.
  - In `chrome-live`, at desktop width and at 375×812, in light and dark (`emulate` colour
    scheme), visit `/`, `/about`, `/work`, `/work/insightout`, `/work/obxcoin`, `/cv`, `/cv/hu`
    and a missing path.
  - On each, evaluate `document.documentElement.scrollWidth <= innerWidth`. Expected: `true`
    everywhere. This pins Review Focus 5.
  - Take screenshots of `/work` and `/cv` in both themes, and check them for contrast and
    layout.
  - Open a lightbox and close it with Esc.
  - Set `navigator.languages` to include `hu` with an init script, reload `/cv`, and confirm the
    banner shows. Dismiss it, reload, and confirm it stays hidden.

- [ ] **Step 4: Commit.** `Apply content review edits`

### Task 11: Go live

- [ ] **Step 1: Ask Attila for a preview, optionally.** He can enable Netlify branch deploys for
  `astro-rebuild` and send the preview URL. If he does, run `curl -s <preview>/work` and confirm
  the HTML contains the `og:title`, `og:image` and pitch text.

- [ ] **Step 2: Merge and wait.** Run the merge below, then **stop and ask Attila for the
  go-ahead to push `master`**.

  ```bash
  git switch astro-rebuild
  git merge -s ours --allow-unrelated-histories master -m "Merge the old site history into the Astro rebuild"
  git switch master && git merge --ff-only astro-rebuild
  ```

  Expected: `git log --oneline -3 master` shows the merge commit, with both histories reachable.
  `git ls-tree master --name-only` shows the new tree only.

- [ ] **Step 3: Push.** Only on his yes, run `git push origin master`. Then wait for Netlify,
  and check:
  - `curl -s https://www.szeremi.org/work | grep -c 'og:image'` returns `1`;
  - `curl -sI https://www.szeremi.org/hu` shows `301` to `/cv/hu`;
  - `curl -sI https://szeremi.org/` still redirects to `https://www.szeremi.org/`.

### Task 12: Move DNS to Cloudflare

Attila performs the dashboard steps. Claude prepares the commands and runs the checks. The zone
file and checker live in `.superpowers/dns/`, which is untracked and git-ignored.

- [ ] **Step 1: Attila adds `szeremi.org`** to the existing Cloudflare account, the one with
  `lycee-tcg.eu`, on the free plan.
  - He skips or deletes the record scan.
  - He imports `.superpowers/dns/szeremi.org.zone` with "Proxy imported DNS records" off.
  - He confirms the zone has exactly 25 records, all "DNS only".
  - He tells Claude the two assigned nameservers.

- [ ] **Step 2: Compare the providers.** Run
  `.superpowers/dns/compare.sh dns1.name-services.com <cloudflare-ns-1>`. Expected: exit 0,
  with every line `OK`. Repeat with `<cloudflare-ns-2>`. Don't continue on any `DIFF`.

- [ ] **Step 3: Attila switches the nameservers** in the eNom panel: "DNS Information", then
  Custom, then the two Cloudflare nameservers. He leaves the host records at eNom untouched as
  the rollback.

- [ ] **Step 4: Check after the switch.**
  - Poll `dig +short NS szeremi.org @1.1.1.1`, `@8.8.8.8` and `@9.9.9.9` until all three
    return the Cloudflare nameservers. Re-run `compare.sh` at each poll.
  - Attila sends test mail to and from his `@szeremi.org` address and an outside account.
  - Check `https://www.szeremi.org`, `https://szeremi.org` and `https://jogging.szeremi.org`,
    and confirm with `curl -vI` that Netlify's certificate is still valid.
  - **Rollback,** if mail misbehaves: Attila sets the eNom nameservers back to Default.

### Task 13: Videos on R2

- [ ] **Step 1: Attila enables R2** in the same Cloudflare account and sets a billing
  notification.
  - He creates a bucket, for example `szeremi-media`.
  - He connects the custom domain `media.szeremi.org`. This overrides the wildcard for that
    name.
  - He creates an R2 API token scoped to that bucket, and exports `R2_ACCOUNT_ID`,
    `R2_BUCKET`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` in his own shell. Never in
    chat.

- [ ] **Step 2: Upload.** Attila runs `node scripts/sync-showcase.mjs --upload` in that shell,
  or Claude runs it in a terminal tab where he has set the variables. Then check:
  `curl -sI "https://media.szeremi.org/showcase/media/videos/mix-all.mp4"` returns `200`,
  `content-type: video/mp4`, and supports `accept-ranges: bytes`.

- [ ] **Step 3: Turn the videos on.** Attila sets the Netlify environment variable
  `MEDIA_BASE_URL=https://media.szeremi.org` and triggers a redeploy. Then check:
  - `curl -s https://www.szeremi.org/work | grep -c '<video'` is at least `3`;
  - `https://www.szeremi.org/work/ici` returns `200`;
  - in `chrome-live`, the reel plays and a chapter button seeks.
