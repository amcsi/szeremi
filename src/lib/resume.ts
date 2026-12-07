import { z } from 'astro/zod';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import jsonResumeSchema from '@jsonresume/schema/schema.json';

export type Lang = 'en' | 'hu';

const personal = z.object({ buildNote: z.string().min(1) });

const siteSchema = z.object({
  basics: z.object({
    name: z.string().min(1),
    label: z.string().min(1),
    image: z.string().min(1),
    email: z.string().min(1),
    phone: z.string().optional(),
    url: z.string().min(1),
    summary: z.string().min(1),
    profiles: z.array(
      z.object({ network: z.string(), username: z.string(), url: z.string() }),
    ),
  }),
  work: z.array(
    z.object({
      name: z.string().min(1),
      position: z.string().min(1),
      url: z.string().optional(),
      startDate: z.string().min(1),
      endDate: z.string().optional(),
      summary: z.string().optional(),
      highlights: z.array(z.string()).optional(),
    }),
  ),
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
