import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { assertOutside, buildManifest, hashFile, preflightUpload } from '../../scripts/sync-showcase.mjs';
import { videoUrl } from '../../src/lib/showcase';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'sync-showcase-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('hashFile', () => {
  it('returns the first 8 hex characters of the sha256', async () => {
    const file = join(dir, 'abc.txt');
    await writeFile(file, 'abc');
    expect(await hashFile(file)).toBe('ba7816bf');
  });
});

describe('buildManifest', () => {
  it('maps each video src to its file hash', async () => {
    await mkdir(join(dir, 'media/videos'), { recursive: true });
    await writeFile(join(dir, 'media/videos/a.mp4'), 'abc');
    await writeFile(join(dir, 'media/videos/b.mp4'), 'other');
    const manifest = await buildManifest(
      [{ src: 'media/videos/a.mp4' }, { src: 'media/videos/b.mp4' }],
      dir,
    );
    expect(manifest).toEqual({
      'media/videos/a.mp4': 'ba7816bf',
      'media/videos/b.mp4': await hashFile(join(dir, 'media/videos/b.mp4')),
    });
  });

  it('changes the hash, and so the URL, when the bytes change', async () => {
    const src = 'media/videos/a.mp4';
    await mkdir(join(dir, 'media/videos'), { recursive: true });
    await writeFile(join(dir, src), 'first cut');
    const before = await buildManifest([{ src }], dir);
    await writeFile(join(dir, src), 'second cut');
    const after = await buildManifest([{ src }], dir);
    expect(after[src]).not.toBe(before[src]);
    const base = 'https://media.example';
    expect(videoUrl(src, base, after)).not.toBe(videoUrl(src, base, before));
  });
});

describe('assertOutside', () => {
  it('refuses the forbidden directory and anything inside it', async () => {
    const forbidden = join(dir, 'input');
    await mkdir(join(forbidden, 'deep'), { recursive: true });
    await expect(assertOutside(forbidden, forbidden)).rejects.toThrow(/refusing/i);
    await expect(assertOutside(join(forbidden, 'deep'), forbidden)).rejects.toThrow(/refusing/i);
  });

  it('refuses a symlink that resolves inside the forbidden directory', async () => {
    const forbidden = join(dir, 'input');
    await mkdir(join(forbidden, 'deep'), { recursive: true });
    const link = join(dir, 'innocent-looking');
    await symlink(join(forbidden, 'deep'), link);
    await expect(assertOutside(link, forbidden)).rejects.toThrow(/refusing/i);
  });

  it('allows a sibling whose name merely starts with the forbidden name', async () => {
    const forbidden = join(dir, 'input');
    await mkdir(forbidden);
    await mkdir(join(dir, 'input-other'));
    await expect(assertOutside(join(dir, 'input-other'), forbidden)).resolves.toBeUndefined();
  });
});

describe('preflightUpload', () => {
  const forbidden = () => join(dir, 'input');

  it('returns the videos directory when it holds only real files', async () => {
    await mkdir(join(dir, 'dist/media/videos'), { recursive: true });
    await writeFile(join(dir, 'dist/media/videos/a.mp4'), 'abc');
    await expect(preflightUpload(join(dir, 'dist'), forbidden())).resolves.toBe(
      join(dir, 'dist/media/videos'),
    );
  });

  it('refuses a symlinked file inside the videos directory', async () => {
    await mkdir(join(dir, 'dist/media/videos'), { recursive: true });
    await writeFile(join(dir, 'elsewhere.mp4'), 'private');
    await writeFile(join(dir, 'dist/media/videos/a.mp4'), 'abc');
    await symlink(join(dir, 'elsewhere.mp4'), join(dir, 'dist/media/videos/b.mp4'));
    await expect(preflightUpload(join(dir, 'dist'), forbidden())).rejects.toThrow(/symlink/i);
  });

  it('refuses a symlink nested deeper in the videos directory', async () => {
    await mkdir(join(dir, 'dist/media/videos/sub'), { recursive: true });
    await mkdir(join(dir, 'elsewhere'));
    await symlink(join(dir, 'elsewhere'), join(dir, 'dist/media/videos/sub/link'));
    await expect(preflightUpload(join(dir, 'dist'), forbidden())).rejects.toThrow(/symlink/i);
  });

  it('refuses a videos directory that is itself a symlink', async () => {
    await mkdir(join(dir, 'dist/media'), { recursive: true });
    await mkdir(join(dir, 'elsewhere'));
    await symlink(join(dir, 'elsewhere'), join(dir, 'dist/media/videos'));
    await expect(preflightUpload(join(dir, 'dist'), forbidden())).rejects.toThrow(/symlink/i);
  });

  it('refuses a videos directory that resolves inside the forbidden tree', async () => {
    await mkdir(join(dir, 'input/videos'), { recursive: true });
    await mkdir(join(dir, 'dist/media'), { recursive: true });
    await symlink(join(dir, 'input/videos'), join(dir, 'dist/media/videos'));
    await expect(preflightUpload(join(dir, 'dist'), forbidden())).rejects.toThrow(/refusing/i);
  });
});
