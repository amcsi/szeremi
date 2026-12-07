# szeremi.org rebuild: design

Status: final draft for Attila's approval, after a builder review. Date: 2026-12-07.

Calls marked **(my call)** were made by Claude during planning and weren't discussed with Attila.
Everything else was decided in conversation.

## 1. Intent

szeremi.org is a client-side React + Vite single-page app. The server sends an empty
`<div id="root">`, so link previews (LinkedIn, Toptal, Slack, email) and search engines see
nothing. It is about to become the home of a **work showcase**: videos and screenshots from
8 years on the same products at Treehouse Technology Group (TTG) and then Wolf & Company. The
showcase will be linked from CVs and job applications.

The rebuild has three jobs:

1. **Present Attila to hiring managers and clients** with a hiring-facing work page, the CV, and
   contact links.
2. **Host the showcase:** one page per project, with videos and a screenshot gallery.
3. **Look right when linked:** every page is real HTML with its own Open Graph preview image.

### Positioning

Attila uses AI heavily and wants that to read as a strength. Most companies now expect
AI-accelerated development. He doesn't want to be taken for a "vibe-coder" without real
pre-AI experience. Fears to counter: seeming stubborn about hand-coding, seeming too expensive
next to a cheap vibe-coder, and seeming overqualified and likely to leave.

How the site handles it (agreed):

- **Pitch:** "Full-stack web developer since 2009. Today I build with AI at full speed, and
  15+ years of experience is what keeps it shippable." Attila chose "15+ years".
- **One timeline, no before-AI/after-AI split.** Dates on everything carry the 15+ years. A
  split would label recent work as the lesser kind.
- **The TTG → Wolf run is shown as one continuous 8-year story** on the same products. This
  answers the flight-risk worry.
- **A short "How I work" paragraph:** confident, not apologetic. What Attila hands to AI and
  what he keeps for himself: architecture, review and judgement. Don't claim to out-review AI
  line by line. Claim the layer above the diff.
- **Personal projects get an honest one-line "how it was built" note** where it matters. For
  example, lycee-tcg.eu: hand-built and maintained for years. The Yu-Gi-Oh! locator: "Built
  with React and TypeScript using Cursor", never "99% via Cursor".

## 2. Goals, non-goals, anti-goals

**Goals**

- A hiring-facing `/work` page is the URL pasted into Toptal, LinkedIn and CVs.
- One page per showcase project, so a role-specific link can go straight to the right project.
- Every page is server-rendered HTML with a title, a description and a generated OG image.
- The CV is generated from JSON Resume data, so the design can change without touching the
  data.
- Low maintenance: static output, free hosting, no server to patch.
- The site works before the videos exist, and videos appear when added to the data, with no
  code change.

**Non-goals**

- Redesigning the landing page (`/`). Attila will redo it later. Port it with its content
  unchanged.
- A blog.
- Translating the whole site.
- Showing off React. The stack is chosen for content, speed and link previews.

**Anti-goals** (failures even if everything technically works)

- The site reads as AI-generated or vibe-coded: generic copy, template look, stock phrasing.
- AI is presented apologetically, or as a separate category of work.
- A pasted link shows a blank or generic preview.
- A link Attila sends shows different content depending on who opens it.
- The DNS move breaks Attila's Google Workspace email, even briefly.

## 3. Decisions

### 3.1 Pages

| Route | Content |
|---|---|
| `/` | Landing page, ported with content unchanged: title "Full-Stack Web Developer", photo linking to `/about`, name. English only. |
| `/about` | Ported in English, with the third paragraph cut (Attila's decision): the one saying "Today I live in London working at LifeWorks…". The quote, the other three paragraphs and the photo stay. |
| `/work` | Hub: pitch, highlight reel (hidden until it exists), "How I work", a card per showcase project, personal projects, contact and profile links, link to the full CV. |
| `/work/<slug>` | One per showcase project: label, tagline, employer and dates, a "what I owned" summary, videos, screenshot gallery. |
| `/cv` | English CV from `resume.en.json`. |
| `/cv/hu` | Hungarian CV from `resume.hu.json`. |
| `/hu` | 301 redirect to `/cv/hu`. A short address to put on a Hungarian CV. |
| 404 page | Styled to match. |

- **Navigation (my call):** a header on every page except `/`: name, Work, CV, About. The
  landing page gets one added link to `/work`. That's the only change to it.
- The old site only had `/`, `/about` and `/cv`, with language held in app state rather than
  the URL, so there are no legacy localised URLs to redirect.
- **Personal projects** appear as a section on `/work` and get no pages of their own, since
  they have no media **(my call)**. They are lycee-tcg.eu, the Yu-Gi-Oh! tournament locator and
  the Discord bot. The jogging site (`jogging.szeremi.org`) stays as a fourth personal project. It's hand-built
  pre-AI Laravel and Vue, and evidence for the pre-AI story. The "My own website" entry becomes a
  footer line on every page: "This site is open source", linking to `github.com/amcsi/szeremi`.
  Both are Attila's decisions.

### 3.2 Showcase projects

The showcase package already exists: `/home/attila/0/ttg/cv/output/showcase/dist/`, packaged
2026-11-23. It is the single source. Attila confirmed on 2026-12-07 that this package is the
official source, and will adjust it later in the CV workspace if needed. The CV workspace renders, crops, blurs and captions
everything, then packages it. The site only consumes the result.

- **One page per project in `showcase.json` that has at least one video or screenshot.** Today
  that's all 9:

  | Project | Videos | Screenshots |
  |---|---|---|
  | InsightOut | 1 | 7 |
  | InsightOut Mission Control | 0 | 3 |
  | Sentrics Reporting | 1 | 6 |
  | Channel Dynamics | 1 | 7 |
  | AllenTek Analytics | 0 | 4 |
  | AllenTek Digital Signage | 1 | 3 |
  | Envision | 0 | 2 |
  | OBXcoin | 0 | 3 |
  | ICI | 1 | 0 |

- S3 Keys was dropped in the showcase plan and isn't in the package.
- **Employer labels come from the data** (`projects[].employers`; `chip` on each video chapter
  and screenshot), not from a rule in the site. So InsightOut and Channel Dynamics both show TTG
  and Wolf.
- **Reels:** `mix-all` is the highlight reel at the top of `/work`. `mix-ttg` and `mix-wolf` sit
  below it, or on the project pages: the builder's call.
- **The video chapter data** (start time, feature, chip) is shown as a clickable chapter list
  beside each video **(my call)**. It's small and makes a 75-second reel easy to scan.

### 3.3 Language

- **English-only site, plus a Hungarian CV** at `/cv/hu`, generated from `resume.hu.json`.
- **No automatic redirect** by browser language or location. Each URL always shows the same
  content.
- On `/cv`, if any entry in `navigator.languages` is Hungarian (`hu`, `hu-HU`, …), show a small
  dismissible banner: "Magyarul is elérhető →", linking to `/cv/hu`. Remember the dismissal in
  `localStorage`, and make the page work if storage is unavailable.
- `/cv` and `/cv/hu` link to each other visibly, and declare each other as `hreflang`
  alternates.
- On the Hungarian page, UI labels (section headings, "present", date formats) come from a
  small dictionary. Dates are formatted with `Intl.DateTimeFormat('hu')`.
- **Each CV page shows its "last updated" date from `meta.lastModified` (my call).** The
  Hungarian file will lag behind the English one, and readers should be able to see that.
- The Spanish translation of the site is removed: there's no Spanish locale. The "Spanish
  language" and "Hispanic culture" interests stay, for personality (Attila's decision). Spanish
  also stays in `languages[]`.

### 3.4 Look

Direction **C, "personal, colourful"**, chosen from three mockups. The mockup is kept in
`.superpowers/brainstorm/`.

- Photo or avatar beside the name.
- A bold, heavy sans-serif for headings.
- Generous rounded corners (about 16 px on media).
- Colour accents in purple and orange.
- Project chips coloured per project.

Both light and dark themes follow `prefers-color-scheme`. Attila said "for now", so keep the
colours and fonts in CSS custom properties, where a later restyle is cheap.

### 3.5 Content model: JSON Resume

JSON Resume is actively maintained. Version 1.10.0 was released on 2026-11-22, in the
`jsonresume/jsonresume.org` monorepo under `packages/schema` (npm `@jsonresume/schema`). The old
`resume-schema` repo is archived. Its official extension point is a `custom` object, which
every section accepts. So there's no fork, and no reason to drop the standard.

- `data/resume.json` moves to `src/content/resume/en.json` (exact path is the builder's call),
  migrated to 1.10:
  - `work[].company` → `name`;
  - `work[].website` → `url`;
  - `releaseDate` → `startDate`;
  - `basics.website` → `url`;
  - `basics.picture` → `image`;
  - the personal projects currently misfiled under `publications[]` move to `projects[]`;
  - add `$schema`, plus `meta.version`, `meta.language: "en"`, `meta.lastModified` and
    `meta.translations: [{ language: "hu", url: "https://www.szeremi.org/cv/hu" }]`.
- `hu.json` is a full Hungarian translation of the resume. Claude drafts it and Attila, a native
  speaker, reviews it. It holds resume data only: the showcase is English-only.
- **The migration doesn't change the CV text.** Updating the CV wording (see
  `/home/attila/0/ttg/cv/docs/cv-suggestions.md`) is Attila's separate content pass.
- **The showcase stays in its own `showcase.json` (changed from planning, my call).** During
  planning, the showcase was going to become `projects[]` entries in `resume.json`, because
  `showcase.json` seemed not to exist. It does exist, as a portable format (version 1) built for
  exactly this. Copying it into `resume.json` would mean two sources that have to be kept in
  sync.
  - The site copies `showcase.json` into the repo unchanged, and validates it at build with its
    own schema.
  - The one piece of site-only content, the per-project "what I owned" summary, goes in a small
    overlay file keyed by project `id`, for example `src/content/showcase-owned.json`.
  - A missing overlay entry fails the build, so no project page ships without one.
- **Personal projects** are `projects[]` entries in `resume.json`, with `custom.personal:
  { buildNote }`.
- **Validation:** the build validates both resume files against the official
  `@jsonresume/schema`, and validates the site's `custom` fields with a stricter schema of its
  own. Bad data fails the build.

### 3.6 Media

- **Source:** `dist/media/` only. **Never import from `/home/attila/0/ttg/cv/input/`.** Those
  are raw files: the blur boxes are applied only during packaging. The raw set still shows
  tenant names, a client user's name and a "Donald Trump" test resident.
- **Videos:** 8 MP4s (H.264, 1920×1080, muted), about 67 MB in total, with WebP posters.
  - They go in a **Cloudflare R2** bucket served at `media.szeremi.org`, not in git and not on
    Netlify. The site reads the base URL from config.
  - Playback uses native `<video controls preload="none" poster>`: no autoplay, no third-party
    player **(my call)**.
- **Screenshots:** the 35 packaged WebPs and their thumbnails (2.3 MB) are committed to the
  repo, keeping the package's paths. Clicking a thumbnail opens a lightbox (`<dialog>` plus a
  little vanilla JS). Each image uses the package's `alt`, `width` and `height`.
- **A sync script** copies `showcase.json` and the screenshots into the repo, and uploads videos
  and posters to R2. It's run by hand whenever the package changes. The upload needs R2
  credentials, which Attila supplies through his own environment, never pasted into chat.
- **The 8 videos are good enough to publish now** (Attila), and he'll re-render some later.
  Re-running the sync script replaces them.
  - Each video renders only when `MEDIA_BASE_URL` is set. If the DNS move isn't finished at
    launch, the site goes live with screenshots, and the videos appear on the next deploy.
  - Re-rendered videos keep their file names, so the sync script also has to purge any cached
    copies. Alternatively, put a content hash in the R2 key. That's the builder's call.
- **R2 cost:** the free allowance is per Cloudflare account, not per domain. Attila's existing
  account, which already holds `lycee-tcg.eu`, can host it.
  - The free allowance is 10 GB of storage, 1 million writes and 10 million reads a month, with
    free downloads. About 70 MB of media is well inside it.
  - R2 has no hard spending cap, so Attila sets a billing notification when enabling it.
  - The `szeremi.org` zone must be in the same account as the bucket, on a full DNS setup, which
    the plan already does.

### 3.7 Stack: Astro

**Astro 7.x** (7.4 is current), TypeScript, static output.

- Content collections hold the resume files.
- Pages ship no JavaScript, except two small client scripts: the Hungarian banner and the
  lightbox. A UI framework island is used only if one proves necessary.
- **Plain CSS with custom-property design tokens, using Astro's scoped styles (my call).** No
  Tailwind and no Bulma.
- **OG images** are generated at build time, one per page at 1200×630, in direction C's style:
  name, page title, tagline, and a screenshot or poster frame where there is one. The tool
  (satori + resvg, or an Astro OG integration) is the builder's choice.
- **SEO:**
  - canonical URLs on `https://www.szeremi.org`;
  - a sitemap;
  - `hreflang` on the CV pages;
  - JSON-LD `Person` markup on `/work` and `/cv` **(my call)**.
- **Analytics:** none at launch. Revisit after the site goes live (Attila's decision). Cookieless
  Cloudflare Web Analytics is the obvious candidate, because it needs no consent banner.

### 3.8 Hosting and DNS

- **The site stays on Netlify.** It deploys from `master` of `github.com/amcsi/szeremi`, as now.
  A `netlify.toml` sets the build command, the publish directory, the Node version and the
  `/hu` redirect. `szeremi.org` keeps redirecting to `www.szeremi.org`.
- **DNS moves from name-services.com to Cloudflare**, so R2 can serve from `media.szeremi.org`.
  This is the riskiest step: Google Workspace mail depends on these records. See §4.

### 3.9 Git

- **Same repo.** It keeps 11 years and 226 commits of history, the existing Netlify connection,
  and existing links.
- Build on an **orphan branch**. Its first commit is this design document. Carry over only:
  - the `LICENSE` (MIT);
  - `public/img/*` (the photos);
  - `favicon.svg`;
  - the migrated resume data;
  - the Toptal badge, restyled, on `/cv` and in the `/work` contact block **(my call)**.

  Write a new README.
- Netlify branch deploys give a preview URL for the orphan branch before anything reaches
  `master`.
- **Going live:** keep the new tree and record `master` as a second parent. Then move `master`
  to that commit:

  ```sh
  git switch <orphan-branch>
  git merge -s ours --allow-unrelated-histories master
  git switch master && git merge --ff-only <orphan-branch>
  ```

  Pushing `master` deploys the new site. It needs Attila's go-ahead.
- The untracked Gatsby leftovers in `public/` have already been deleted.

## 4. DNS migration plan

### Current records

The authoritative list is the registrar panel. Attila pasted it on 2026-12-07, and it holds
**25 host records and no SRV records**. Every record was checked against
`dns1.name-services.com`, and all match.

- **DNSSEC is off:** there's no DS record, so there's nothing to unwind.
- **TTLs** are 1800 s throughout.
- **The domain expires on 2027-05-27**, with registrar lock enabled.

The full list is transcribed as a BIND zone file at `.superpowers/dns/szeremi.org.zone`. That
folder is git-excluded and not committed, because the file lists home-network host names.

| Group | Records |
|---|---|
| Website (Netlify) | `@` A `104.198.14.52` (Netlify load balancer, apex → www); `www` CNAME `szeremi.netlify.com` |
| Google Workspace mail | `@` MX 1 `aspmx.l.google.com`, 5 `alt1.aspmx.l.google.com`, 5 `alt2.aspmx.l.google.com`, 10 `aspmx2.googlemail.com`, 10 `aspmx3.googlemail.com`; `@` TXT `v=spf1 include:_spf.google.com ?all`; `@` TXT `google-site-verification=…` |
| Google short URLs | `calendar`, `docs`, `mail`, `sites`, `start` CNAME `ghs.google.com` |
| Other sites | `yugiohverseny` CNAME `yugiohverseny.netlify.app` (the Yu-Gi-Oh! tournament locator); `keg` A `178.62.149.115`; `*` A `167.235.253.192` (Hetzner; serves `jogging.szeremi.org` and every undefined name) |
| Home network | `homeip` CNAME `amcsi.asuscomm.com`; `attila`, `directdownloads`, `jellyfin`, `readmedia`, `torrenty` CNAME `homeip.szeremi.org`; `_acme-challenge.torrenty` CNAME `amcsiqbittorrent.duckdns.org` (Let's Encrypt DNS-01 delegation); `desktop-lan` A `192.168.50.41` |

- There are **no DKIM or DMARC records.** `_dmarc` and `google._domainkey` resolve only through
  the wildcard.
- **Cloudflare's automatic scan must not be trusted here.** It only probes common names, so it
  would miss `jellyfin`, `keg`, `yugiohverseny` and others. Worse, the wildcard answers every
  probe, so the scan would create bogus records for names that don't exist. Import the zone
  file instead.
- **Home-network records must stay "DNS only".** Proxying them through Cloudflare would break
  non-web ports, and Cloudflare's terms prohibit proxying media streaming such as Jellyfin.

### Procedure

Steps that need an account login (1, 2, 5 and 7) are done by Attila. Claude prepares the record
list and runs the checks.

1. **Export the zone.** Done: see the zone file.
2. **Create the Cloudflare zone** for `szeremi.org` on the free plan.
   - If Cloudflare offers its record scan, skip it. Otherwise, delete everything it found.
   - Import the zone file: DNS → Records → Import and Export, with "Proxy imported DNS
     records" **off**.
   - The zone must end with exactly 25 records, plus Cloudflare's own NS records.
3. **Set every record to "DNS only" (grey cloud).**
   - Netlify advises against proxying its records through Cloudflare, and Netlify must keep
     issuing its own TLS certificate.
   - Mail records can't be proxied anyway.
   - Keep the apex as the A record to `104.198.14.52`. Changing it isn't part of the move.
4. **Verify before switching.** Run `.superpowers/dns/compare.sh dns1.name-services.com
   <assigned Cloudflare nameserver>`. It queries every name and type in the zone file, plus a
   made-up name to test the wildcard, against both nameservers. It exits non-zero on any
   difference. It was tested against the two current nameservers, and all 21 name/type pairs
   matched. Don't continue until it passes.
5. **Switch the nameservers** at the registrar to the two Cloudflare ones. Do it at a quiet
   time. Don't delete anything at the old provider: it's the rollback.
6. **Check after the switch**, against several public resolvers (1.1.1.1, 8.8.8.8, 9.9.9.9),
   until they all return Cloudflare's NS:
   - re-run `compare.sh`;
   - send test mail to and from a `@szeremi.org` address and an outside account;
   - load `www.szeremi.org`, `szeremi.org` and `jogging.szeremi.org`;
   - confirm Netlify still shows a valid certificate.
7. **Only then add `media.szeremi.org`** as the R2 bucket's custom domain. An explicit record
   overrides the wildcard for that one name.
8. **Rollback:** if anything about mail looks wrong, set the nameservers back at the registrar.
   The old zone is untouched.

**Out of scope, optional later:** add DKIM, generated in Google Admin, and a DMARC record
starting at `p=none`. Also consider tightening SPF from `?all` to `~all`. Mail delivers fine
today, because Google signs it with its own default DKIM key and SPF passes. These records would
mainly stop other people sending mail that pretends to come from `@szeremi.org`. Mail behaviour must
not change during the migration itself, so these come after it.

The DNS move is independent of the site build and can happen in parallel. It only has to be
done before the first video is published.

## 5. Approaches considered

**Stack**

- **Astro: chosen.** Static by default, with content collections and schema validation. React
  islands are available if ever needed, and it has a good image pipeline.
- **React Router 7 framework mode with prerendering.** The most familiar, but it sends React to
  every page, and almost none of the current code (Redux, Bulma, i18next) would be reused.
- **Next.js static export:** rejected. It's heavier than needed, and its image optimisation
  doesn't work in static export.
- **Eleventy:** rejected. It has no component model, which makes direction C's cards and the
  per-project template clumsy.

**Video hosting**

- **R2 behind Cloudflare DNS, site stays on Netlify: chosen.** Free downloads, the repo stays
  small, own domain, no branding.
- **Move the site to Cloudflare as well.** One provider, but it means leaving a working Netlify
  setup.
- **Serve videos from Netlify.** Simplest, but the downloads count against the free allowance,
  and the files would need to live outside git.
- **Unlisted YouTube.** Free streaming that adapts to the viewer's connection, but YouTube
  branding and recommendations.

**Language**

- **English site plus a Hungarian CV, with a suggestion banner: chosen.**
- Fully bilingual: rejected, because every text would have to be maintained twice.
- Auto-redirect by `Accept-Language`: rejected. The Hungarian file will go stale, and a link
  should show what Attila sent.

**AI framing**

- **One timeline with dates, a "How I work" paragraph and per-project notes: chosen.**
- Before-AI and after-AI buckets: rejected. They would frame recent work as the lesser kind.

**Git**

- **Orphan branch in the existing repo, merged with `-s ours`: chosen.** Same pattern as the
  April 2026 Vite 8 rewrite.
- New repo: rejected. It would lose the history and the Netlify connection.

## 6. Constraints

- Free hosting tiers only: Netlify free, Cloudflare free, R2 free tier.
- Claude never logs in or enters credentials. Account creation, registrar changes, Netlify
  settings and R2 bucket creation are Attila's steps, with Claude preparing exact instructions.
- Nothing is pushed to `master` (which deploys live) and no DNS changes are made without
  Attila's explicit go-ahead at that step.
- Browser testing uses the `chrome-live` tools (Attila's `~/.chrome-ai` Chrome on port 9222).
- Commit messages follow Attila's global `CLAUDE.md` rules.

## 7. Content to produce

Claude drafts all of this from the CV workspace docs and Attila approves it:

- the pitch and the "How I work" paragraph;
- a "what I owned" summary per showcase project, drawn from
  `/home/attila/0/ttg/cv/docs/cv-work-history.md`. Taglines, captions and alt text already
  exist in `showcase.json`;
- the personal project entries with build notes;
- `resume.hu.json`;
- per-page meta descriptions.

**Needed from Attila:**

- the Discord bot's public link, or the decision to omit it. The Yu-Gi-Oh! locator is
  presumably `yugiohverseny.szeremi.org`, going by the DNS records. However, it currently serves
  Netlify's `*.netlify.app` certificate, so browsers show a security error. The custom domain
  needs adding in that Netlify site's settings before `/work` links to it;
- confirmation of the pitch wording.

## 8. Left to the builder

- Exact file layout, component breakdown, the OG-image tooling and font choice within
  direction C.
- Refining the `custom.showcase` shape, as long as it stays inside `custom`.
- The screenshot import step: converting or resizing from the CV workspace into the repo.
- Tests:
  - at minimum, `astro check`, schema validation at build, and a post-build check that every
    page has a title, a description, a canonical URL and an OG image;
  - an internal link checker;
  - a smoke pass in `chrome-live` at desktop and phone widths, in both themes.
- Ordering. A sensible order:
  1. scaffold and the data migration;
  2. `/cv` and `/cv/hu`;
  3. `/work` and the project pages with screenshots;
  4. OG images;
  5. landing and about ports;
  6. go live.

  The DNS move runs alongside. Videos join on the first deploy after R2 is live.

**Hungarian CV:** translate it now from the current English text. If Attila later reworks the
English CV wording, `hu.json` is revisited at the same time.
