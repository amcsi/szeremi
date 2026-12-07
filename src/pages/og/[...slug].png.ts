import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { APIRoute, GetStaticPaths } from 'astro';
import { OG_PAGES, renderOgPng, type OgPage } from '../../lib/og';

export const getStaticPaths = (() =>
  OG_PAGES.map((page) => ({ params: { slug: page.slug }, props: { page } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ page: OgPage }> = async ({ props: { page } }) => {
  const image = page.imageFile ? readFileSync(join(process.cwd(), 'public', page.imageFile)) : undefined;
  const png = await renderOgPng({ title: page.title, subtitle: page.subtitle, name: page.name, image });
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
