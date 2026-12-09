import { z } from 'astro/zod';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import jsonResumeSchema from '@jsonresume/schema/schema.json';

export type Lang = 'en' | 'hu';

const personal = z.object({ buildNote: z.string().min(1) });

const location = z.object({
  city: z.string().min(1).optional(),
  countryCode: z.string().length(2).optional(),
});

// Splits a work entry's flat `highlights` into consecutive, named sub-groups. The bullets stay
// in `highlights` so standard JSON Resume tools still show all of them.
const highlightGroup = z.object({ name: z.string().min(1), count: z.number().int().positive() });

const workEntry = z
  .object({
    name: z.string().min(1),
    position: z.string().min(1),
    url: z.string().optional(),
    location: z.string().min(1).optional(),
    type: z.string().min(1).optional(),
    startDate: z.string().min(1),
    endDate: z.string().optional(),
    summary: z.string().optional(),
    highlights: z.array(z.string()).optional(),
    keywords: z.array(z.string().min(1)).optional(),
    custom: z
      .object({
        note: z.string().min(1).optional(),
        /** One line for the homepage experience timeline. */
        tagline: z.string().min(1).optional(),
        highlightGroups: z.array(highlightGroup).min(1).optional(),
      })
      .optional(),
  })
  .superRefine((job, ctx) => {
    const groups = job.custom?.highlightGroups;
    if (!groups) return;
    const total = groups.reduce((sum, g) => sum + g.count, 0);
    const expected = job.highlights?.length ?? 0;
    if (total !== expected) {
      ctx.addIssue({
        code: 'custom',
        path: ['custom', 'highlightGroups'],
        message: `counts add up to ${total}, but there are ${expected} highlights`,
      });
    }
  });

const siteSchema = z.object({
  basics: z.object({
    name: z.string().min(1),
    label: z.string().min(1),
    image: z.string().min(1),
    email: z.string().min(1),
    phone: z.string().optional(),
    url: z.string().min(1),
    summary: z.string().min(1),
    location: location.optional(),
    custom: z.object({ workMode: z.string().min(1).optional() }).optional(),
    profiles: z.array(
      z.object({ network: z.string(), username: z.string(), url: z.string() }),
    ),
  }),
  work: z.array(workEntry),
  projects: z.array(
    z.object({
      name: z.string().min(1),
      url: z.string().min(1),
      summary: z.string().min(1),
      custom: z.object({ personal }).optional(),
    }),
  ),
  skills: z.array(
    z.object({
      name: z.string().min(1),
      level: z.string().optional(),
      keywords: z.array(z.string()),
    }),
  ),
  languages: z.array(z.object({ language: z.string(), fluency: z.string() })),
  interests: z.array(z.object({ name: z.string().min(1) })),
  meta: z.object({
    version: z.string().optional(),
    lastModified: z.string().min(1),
    language: z.string().min(1),
    translations: z
      .array(z.object({ language: z.string(), url: z.string() }))
      .optional(),
  }),
});

export type Resume = z.infer<typeof siteSchema>;
export type WorkEntry = Resume['work'][number];

export function groupHighlights(job: WorkEntry): { name?: string; highlights: string[] }[] {
  const highlights = job.highlights ?? [];
  if (highlights.length === 0) return [];
  const groups = job.custom?.highlightGroups;
  if (!groups) return [{ highlights }];
  let start = 0;
  return groups.map((g) => {
    const slice = highlights.slice(start, start + g.count);
    start += g.count;
    return { name: g.name, highlights: slice };
  });
}

export const PERSONAL_PROJECT_ORDER = [
  'Japanese card game fan translation website',
  'Jogging website',
  'Yu-Gi-Oh! tournament locator',
  'Among Us lobby-code Discord bot',
];

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validateJsonResume = ajv.compile(jsonResumeSchema);

export function validateResume(data: unknown): string[] {
  const errors: string[] = [];
  if (!validateJsonResume(data)) {
    for (const e of validateJsonResume.errors ?? []) {
      errors.push(`schema: ${e.instancePath || '/'} ${e.message ?? 'is invalid'}`);
    }
  }
  const parsed = siteSchema.safeParse(data);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`site: ${issue.path.join('.') || '/'} ${issue.message}`);
    }
  }
  return errors;
}

const files = import.meta.glob<unknown>('../data/resume/*.json', {
  eager: true,
  import: 'default',
});

const cache = new Map<Lang, Resume>();

export function getResume(lang: Lang): Resume {
  const cached = cache.get(lang);
  if (cached) return cached;
  const data = files[`../data/resume/${lang}.json`];
  const errors = validateResume(data);
  if (errors.length > 0) {
    throw new Error(`Invalid resume ${lang}:\n` + errors.join('\n'));
  }
  const resume = data as Resume;
  cache.set(lang, resume);
  return resume;
}
