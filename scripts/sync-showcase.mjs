// Imports the TTG/Wolf showcase package into the site.
//
//   node scripts/sync-showcase.mjs            copy showcase.json, screenshots, thumbnails and
//                                             posters; write the video hash manifest
//   node scripts/sync-showcase.mjs --upload   also push the .mp4 files to R2 (aws CLI, using the
//                                             AWS_* credentials already in the environment)
//
// The source is SHOWCASE_DIST (default below). Videos are never copied into the repo.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, lstat, mkdir, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const DEFAULT_DIST = '/home/attila/0/ttg/cv/output/showcase/dist';
// Unblurred originals with private names. Nothing may be read from here.
export const FORBIDDEN = '/home/attila/0/ttg/cv/input';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PUBLIC_DIR = join(ROOT, 'public/showcase');
const DATA_DIR = join(ROOT, 'src/data/showcase');

async function realOrResolved(path) {
  try {
    return await realpath(path);
  } catch {
    return resolve(path);
  }
}

function isInside(child, parent) {
  const rel = relative(parent, child);
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel));
}

/**
 * Throws if `path`, after resolving symlinks, is `forbidden` or inside it.
 * @param {string} path
 * @param {string} [forbidden]
 * @returns {Promise<void>}
 */
export async function assertOutside(path, forbidden = FORBIDDEN) {
  const real = await realOrResolved(path);
  const realForbidden = await realOrResolved(forbidden);
  if (isInside(real, realForbidden)) {
    throw new Error(`Refusing to read ${path}: it resolves inside ${forbidden}`);
  }
}

/**
 * Resolves a package-relative path, refusing escapes from the package and the forbidden tree.
 * @param {string} distDir
 * @param {string} rel
 * @param {string} [forbidden]
 * @returns {Promise<string>}
 */
async function sourcePath(distDir, rel, forbidden = FORBIDDEN) {
  const path = resolve(distDir, rel);
  if (isAbsolute(rel) || !isInside(path, resolve(distDir))) {
    throw new Error(`Refusing ${rel}: not inside the showcase package`);
  }
  await assertOutside(path, forbidden);
  return path;
}

/**
 * Guards the directory that `--upload` syncs as a whole. `aws s3 sync` follows symlinks and
 * uploads unlisted files too, so the directory itself and everything under it must be a real
 * file or directory: any symlink is refused. Returns the directory to sync.
 * @param {string} distDir
 * @param {string} [forbidden]
 * @returns {Promise<string>}
 */
export async function preflightUpload(distDir, forbidden = FORBIDDEN) {
  const videosDir = await sourcePath(distDir, 'media/videos', forbidden);
  if ((await lstat(videosDir)).isSymbolicLink()) {
    throw new Error(`Refusing to upload ${videosDir}: it is a symlink`);
  }
  for (const entry of await readdir(videosDir, { recursive: true, withFileTypes: true })) {
    if (entry.isSymbolicLink()) {
      throw new Error(`Refusing to upload: ${join(entry.parentPath, entry.name)} is a symlink`);
    }
  }
  return videosDir;
}

/**
 * First 8 hex characters of the file's sha256.
 * @param {string} path
 * @returns {Promise<string>}
 */
export async function hashFile(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex').slice(0, 8);
}

/**
 * Maps each video `src` to the hash of that file under `distDir`.
 * @param {{ src: string }[]} videos
 * @param {string} distDir
 * @returns {Promise<Record<string, string>>}
 */
export async function buildManifest(videos, distDir) {
  /** @type {Record<string, string>} */
  const manifest = {};
  for (const { src } of videos) {
    manifest[src] = await hashFile(await sourcePath(distDir, src));
  }
  return manifest;
}

async function copyAll(distDir, files) {
  for (const rel of files) {
    const target = join(PUBLIC_DIR, rel);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(await sourcePath(distDir, rel), target);
  }
}

async function upload(distDir) {
  const { R2_BUCKET, R2_ACCOUNT_ID } = process.env;
  if (!R2_BUCKET || !R2_ACCOUNT_ID) {
    throw new Error('--upload needs R2_BUCKET and R2_ACCOUNT_ID in the environment');
  }
  const videosDir = await preflightUpload(distDir);
  const result = spawnSync(
    'aws',
    [
      's3', 'sync', videosDir, `s3://${R2_BUCKET}/showcase/media/videos`,
      '--exclude', '*', '--include', '*.mp4',
      '--endpoint-url', `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      '--cache-control', 'public, max-age=31536000',
    ],
    { stdio: 'inherit' },
  );
  if (result.status !== 0) throw new Error(`aws s3 sync failed (exit ${result.status})`);
}

async function main() {
  const distDir = process.env.SHOWCASE_DIST || DEFAULT_DIST;
  await assertOutside(distDir);

  const raw = await readFile(await sourcePath(distDir, 'showcase.json'));
  const showcase = JSON.parse(raw.toString('utf8'));
  if (showcase.version !== 1) throw new Error(`Unsupported showcase version ${showcase.version}`);

  const shots = showcase.screenshots.map((s) => s.src);
  const thumbs = showcase.screenshots.map((s) => s.thumb);
  const posters = showcase.videos.map((v) => v.poster);
  const manifest = await buildManifest(showcase.videos, distDir);

  await rm(join(PUBLIC_DIR, 'media'), { recursive: true, force: true });
  await copyAll(distDir, [...shots, ...thumbs, ...posters]);
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(join(DATA_DIR, 'showcase.json'), raw);
  await writeFile(join(DATA_DIR, 'media-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  console.log(
    `Copied ${shots.length} screenshots, ${thumbs.length} thumbnails, ${posters.length} posters; ` +
      `manifest has ${Object.keys(manifest).length} videos.`,
  );

  if (process.argv.includes('--upload')) await upload(distDir);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
