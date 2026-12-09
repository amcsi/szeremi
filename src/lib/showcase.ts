import { z } from 'astro/zod';
import showcaseJson from '../data/showcase/showcase.json';
import extraJson from '../data/showcase-extra.json';

// Mirrors version 1 of the showcase package (src/data/showcase/showcase.json, synced by
// scripts/sync-showcase.mjs). Strict objects, so a renamed or added field fails loudly.
const chapterSchema = z.strictObject({
  start: z.number().nonnegative(),
  project: z.string().min(1),
  feature: z.string().min(1),
  chip: z.string().min(1),
  employer: z.enum(['ttg', 'wolf', 'both']),
});

const videoSchema = z.strictObject({
  id: z.string().min(1),
  kind: z.enum(['mix', 'project']),
  title: z.string().min(1),
  project: z.string().nullable(),
  employer: z.string().nullable(),
  projects: z.array(z.string()),
  src: z.string().min(1),
  poster: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  duration: z.number().positive(),
  muted: z.boolean(),
  chapters: z.array(chapterSchema),
});

const screenshotSchema = z.strictObject({
  id: z.string().min(1),
  project: z.string().min(1),
  caption: z.string().min(1),
  chip: z.string().min(1),
  employer: z.string().min(1),
  year: z.number().int(),
  src: z.string().min(1),
  thumb: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().min(1),
});

const projectSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  tagline: z.string().min(1),
  employers: z.array(z.string()).min(1),
});

const showcaseSchema = z.strictObject({
  version: z.literal(1),
  employers: z.record(z.string(), z.strictObject({ name: z.string().min(1) })),
  projects: z.array(projectSchema),
  videos: z.array(videoSchema),
  screenshots: z.array(screenshotSchema),
}).superRefine((sc, ctx) => {
  const projectIds = new Set(sc.projects.map((p) => p.id));
  for (const p of sc.projects) {
    for (const e of p.employers) {
      if (!(e in sc.employers)) ctx.addIssue({ code: 'custom', message: `${p.id}: unknown employer ${e}` });
    }
  }
  for (const item of [...sc.videos, ...sc.screenshots]) {
    if (item.project !== null && !projectIds.has(item.project)) {
      ctx.addIssue({ code: 'custom', message: `${item.id}: unknown project ${item.project}` });
    }
  }
});

export type Showcase = z.infer<typeof showcaseSchema>;
export type ShowcaseProject = z.infer<typeof projectSchema>;
export type ShowcaseVideo = z.infer<typeof videoSchema>;
export type ShowcaseScreenshot = z.infer<typeof screenshotSchema>;
export type ReelId = 'mix-all' | 'mix-ttg' | 'mix-wolf';

// Showcase employer keys spelled out in full, for headings such as the homepage mix reels.
export const EMPLOYER_NAMES: Record<string, string> = {
  ttg: 'Treehouse Technology Group',
  wolf: 'Wolf & Company',
};

// The resume.json `work[].name` each showcase employer's projects are listed under. Wolf & Company
// acquired TTG and the CV shows the whole run as one role, so both keys point at that entry.
export const EMPLOYER_WORK_NAMES: Record<string, string> = {
  ttg: 'Wolf & Company',
  wolf: 'Wolf & Company',
};

// Each employer's mix reel gets its own page at /work/reel/<slug>, linked from that CV entry.
export const COMPANY_REELS: { employer: string; slug: string; reel: ReelId }[] = [
  { employer: 'ttg', slug: 'treehouse', reel: 'mix-ttg' },
  { employer: 'wolf', slug: 'wolf', reel: 'mix-wolf' },
];

let cached: Showcase | undefined;

export function loadShowcase(): Showcase {
  cached ??= showcaseSchema.parse(showcaseJson);
  return cached;
}

export function videosEnabled(): boolean {
  return Boolean(import.meta.env.MEDIA_BASE_URL);
}

export function videosFor(sc: Showcase, projectId: string): ShowcaseVideo[] {
  return sc.videos.filter((v) => v.kind === 'project' && v.project === projectId);
}

export function screenshotsFor(sc: Showcase, projectId: string): ShowcaseScreenshot[] {
  return sc.screenshots.filter((s) => s.project === projectId);
}

export function projectsWithMedia(sc: Showcase, opts: { videosEnabled: boolean }): ShowcaseProject[] {
  return sc.projects.filter(
    (p) => screenshotsFor(sc, p.id).length > 0 || (opts.videosEnabled && videosFor(sc, p.id).length > 0),
  );
}

export function projectsForWork(projects: ShowcaseProject[], workName: string): ShowcaseProject[] {
  return projects.filter((p) => p.employers.some((key) => EMPLOYER_WORK_NAMES[key] === workName));
}

export function reel(sc: Showcase, id: ReelId): ShowcaseVideo | undefined {
  return sc.videos.find((v) => v.kind === 'mix' && v.id === id);
}

export function videoUrl(
  src: string,
  base: string | undefined,
  manifest: Record<string, string>,
): string | null {
  if (!base) return null;
  if (!manifest[src]) throw new Error(`No media-manifest.json hash for ${src}; run scripts/sync-showcase.mjs`);
  // MEDIA_BASE_URL is typed by hand; a trailing slash would make R2 keys start with '/'.
  return `${base.replace(/\/+$/, '')}/showcase/${src}?v=${manifest[src]}`;
}

export function staticUrl(src: string): string {
  return `/showcase/${src}`;
}

export function employerLabel(sc: Showcase, project: ShowcaseProject): string {
  return project.employers.map((key) => sc.employers[key].name).join(' → ');
}

const extras: Record<string, { owned: string; years: string }> = extraJson;

export function extraFor(projectId: string): { owned: string; years: string } {
  const extra = extras[projectId];
  if (!extra) throw new Error(`No showcase-extra.json entry for project "${projectId}"`);
  return extra;
}

export { formatTimestamp } from './time';

/** The thumbnail a project card shows: its first screenshot, or the poster of a video-only project. */
export function cardImage(sc: Showcase, project: ShowcaseProject): { src: string; width: number; height: number } {
  const [shot] = screenshotsFor(sc, project.id);
  if (shot) return { src: staticUrl(shot.thumb), width: shot.width, height: shot.height };
  const [video] = videosFor(sc, project.id);
  if (!video) throw new Error(`${project.id} has neither a screenshot nor a video`);
  return { src: staticUrl(video.poster), width: video.width, height: video.height };
}
