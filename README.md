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

## Showcase sync

Project showcase content is synced from the CV tooling's output into the site by a script added in a later step (Task 5). It reads only the showcase `dist/` directory, overridable with `SHOWCASE_DIST`.

## Deploy

Netlify runs `pnpm build` and publishes `dist/` (see `netlify.toml`, Node 24). `/hu` is a 301 redirect to `/cv/hu`.

## Notes

`cookie` is a direct dev dependency only so Astro's build resolves the ESM version, even if an older CommonJS `cookie` exists in a parent `node_modules`.
