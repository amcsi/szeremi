# Future improvements

Ideas that came up but aren't scheduled. Add new ones at the bottom of the right section; delete an entry once it's done or dropped.

## CV

- **PDF download.** The CV button links to `/cv` for now. A print stylesheet for `/cv` would let visitors save a clean PDF with the browser's "Save as PDF", and it would always match the site. A generated or hand-exported PDF would need keeping in sync.
- **"ElasticSearch-backend" wording.** The Channel Dynamics highlight in `src/data/resume/en.json` says "Built ElasticSearch-backend report search"; it probably means "Elasticsearch-backed". It was copied verbatim from the 2026 CV document, so fix both together.

## Look

- **Gradient borders.** Headings and the current nav item use the gradient underline, but the personal-project cards and the About blockquote still have solid orange borders.

## Video

- **Slow start on some Hungarian connections.** Magyar Telekom reaches Cloudflare's 188.114.96.x/97.x addresses through Telia, which adds 1–6 s before a video starts. Cloudflare decides which addresses a visitor's DNS gets, and the free plan can't pin them. Worth re-checking now and then; a media CDN with a better route is the fallback.

## Docs

- **Spec and plan describe the old `/work` hub.** `docs/superpowers/specs/2026-12-07-website-rebuild-design.md` and the matching plan still describe `/work` as the hub; it became the homepage at `/`.
