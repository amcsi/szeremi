# szeremi.org

Static Astro site for https://www.szeremi.org.

## Setup

```sh
nvm use        # Node 24, see .nvmrc
pnpm install
```

## Scripts

- `pnpm dev`: dev server
- `pnpm build`: `astro check`, `astro build`, then `scripts/check-dist.mjs` (title, description, canonical, og:image and internal link checks on `dist/`)
- `pnpm test`: unit tests
- `pnpm test:dist`: tests against the built output; run `pnpm build` first
- `pnpm test:dist:media`: builds with `MEDIA_BASE_URL` set into `dist-media/`, then checks and tests that build
- `pnpm preview`: serves the last build
- `pnpm favicon`: regenerates `public/favicon.svg`, `favicon.png` and `apple-touch-icon.png` (the committed "AS" monogram); only needed after changing its design in `scripts/build-favicon.mjs`

## Environment variables

- `MEDIA_BASE_URL` (build time): origin the showcase videos are served from, e.g. `https://media.szeremi.org`. A trailing slash is ignored. Without it, the build has no video players, and video-only projects get no page.
- `SHOWCASE_DIST` (sync script): the showcase package to import. Defaults to the CV tooling's `output/showcase/dist/`.
- `R2_BUCKET`, `R2_ACCOUNT_ID` and the usual `AWS_*` credentials (sync script, `--upload` only): the Cloudflare R2 bucket the videos go to.

## Showcase sync

```sh
node scripts/sync-showcase.mjs            # copy showcase.json, screenshots, thumbnails and posters; write the video hash manifest
node scripts/sync-showcase.mjs --upload   # also upload the .mp4 files to R2 with the aws CLI
```

The script reads only the showcase `dist/` directory (`SHOWCASE_DIST`). Videos are never committed: they live in R2, and `src/data/showcase/media-manifest.json` holds their content hashes for cache-busting.

## Photos

Strip metadata from any JPEG added to `public/img/` with `node scripts/strip-jpeg-metadata.mjs <file>`. It drops EXIF (which can hold GPS coordinates), XMP and comments without re-encoding, and a unit test fails if a photo still carries EXIF.

## Deploy

Netlify runs `pnpm build` and publishes `dist/` (see `netlify.toml`, Node 24). `/hu` is a 301 redirect to `/cv/hu`, and `/work` to `/`, where the work hub lives. `netlify.toml` also sets `MEDIA_BASE_URL`, so production builds include the videos; remove it there to turn them off.

## Notes

`cookie` is a direct dev dependency only so Astro's build resolves the ESM version, even if an older CommonJS `cookie` exists in a parent `node_modules`.
