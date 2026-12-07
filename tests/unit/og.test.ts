import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { OG_PAGES, renderOgPng } from '../../src/lib/og';
import { loadShowcase, projectsWithMedia } from '../../src/lib/showcase';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];

function pngSize(png: Uint8Array): { width: number; height: number } {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  // IHDR is the first chunk: width and height are big-endian at bytes 16 and 20.
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

describe('renderOgPng', () => {
  it('renders a 1200x630 PNG with Hungarian accents from the bundled fonts alone', async () => {
    const loadAdditionalAsset = vi.fn(async () => []);
    const png = await renderOgPng({ title: 'Önéletrajz', subtitle: 'Szeremi Attila őűŐŰ', loadAdditionalAsset });
    expect([...png.slice(0, 4)]).toEqual(PNG_SIGNATURE);
    expect(pngSize(png)).toEqual({ width: 1200, height: 630 });
    expect(loadAdditionalAsset).not.toHaveBeenCalled();
  });
});

describe('OG_PAGES', () => {
  const projectIds = projectsWithMedia(loadShowcase(), { videosEnabled: true }).map((p) => p.id);

  it('has one entry per page, including every project with media', () => {
    expect(OG_PAGES.map((p) => p.slug)).toEqual([
      'index',
      'about',
      'not-found',
      'work',
      'cv',
      'cv-hu',
      ...projectIds.map((id) => `work-${id}`),
    ]);
  });
  it('titles the Hungarian CV in Hungarian', () => {
    expect(OG_PAGES.find((p) => p.slug === 'cv-hu')?.title).toBe('Szeremi Attila — Önéletrajz');
  });
  it('gives every project an image that exists under public/', () => {
    for (const page of OG_PAGES.filter((p) => p.slug.startsWith('work-'))) {
      expect(page.imageFile, page.slug).toBeDefined();
      expect(existsSync(join(process.cwd(), 'public', page.imageFile!)), page.imageFile).toBe(true);
    }
  });
  it('uses the poster for the video-only project ici', () => {
    expect(OG_PAGES.find((p) => p.slug === 'work-ici')?.imageFile).toBe('/showcase/media/videos/ici.webp');
  });
});
