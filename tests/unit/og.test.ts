import { existsSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import { describe, expect, it, vi } from 'vitest';
import { OG_PAGES, renderOgPng } from '../../src/lib/og';
import { loadShowcase, projectsWithMedia } from '../../src/lib/showcase';

// The real satori, wrapped so tests can inspect the element tree it was given.
vi.mock('satori', async (importOriginal) => {
  const actual = await importOriginal<typeof import('satori')>();
  return { default: vi.fn(actual.default) };
});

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
  it('puts the given name in the header, defaulting to the site name', async () => {
    const tree = () => JSON.stringify(vi.mocked(satori).mock.lastCall![0]);
    await renderOgPng({ title: 'T', subtitle: 'S' });
    expect(tree()).toContain('"Attila Szeremi"');
    await renderOgPng({ title: 'T', subtitle: 'S', name: 'Szeremi Attila' });
    expect(tree()).toContain('"Szeremi Attila"');
    expect(tree()).not.toContain('Attila Szeremi');
  });
});

describe('OG_PAGES', () => {
  const projectIds = projectsWithMedia(loadShowcase(), { videosEnabled: true }).map((p) => p.id);

  it('has one entry per page, including every project with media', () => {
    expect(OG_PAGES.map((p) => p.slug)).toEqual([
      'index',
      'about',
      'not-found',
      'cv',
      'cv-hu',
      ...projectIds.map((id) => `work-${id}`),
      'reel-treehouse',
      'reel-wolf',
    ]);
  });
  it('titles the Hungarian CV in Hungarian', () => {
    expect(OG_PAGES.find((p) => p.slug === 'cv-hu')?.title).toBe('Szeremi Attila — Önéletrajz');
  });
  it('uses the Hungarian name order in the Hungarian CV header', () => {
    expect(OG_PAGES.find((p) => p.slug === 'cv-hu')?.name).toBe('Szeremi Attila');
  });
  it('gives every project and reel an image that exists under public/', () => {
    for (const page of OG_PAGES.filter((p) => p.slug.startsWith('work-') || p.slug.startsWith('reel-'))) {
      expect(page.imageFile, page.slug).toBeDefined();
      expect(existsSync(join(process.cwd(), 'public', page.imageFile!)), page.imageFile).toBe(true);
    }
  });
  it('uses the poster for the video-only project ici', () => {
    expect(OG_PAGES.find((p) => p.slug === 'work-ici')?.imageFile).toBe('/showcase/media/videos/ici.webp');
  });
});
