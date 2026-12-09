import type { Lang } from './resume';

export const cvLabels: Record<
  Lang,
  {
    title: string;
    work: string;
    projects: string;
    skills: string;
    languages: string;
    interests: string;
    present: string;
    lastUpdated: string;
    otherLanguage: string;
    badgeTitle: string;
    badgeVettedBy: string;
    badgeHire: string;
    showcase: string;
    reels: string;
    video: string;
    technologies: string;
  }
> = {
  en: {
    title: 'CV',
    work: 'Work experience',
    projects: 'Personal projects',
    skills: 'Skills',
    languages: 'Languages',
    interests: 'Interests',
    present: 'Present',
    lastUpdated: 'Last updated:',
    otherLanguage: 'Magyarul',
    badgeTitle: 'TOP 3% TALENT',
    badgeVettedBy: 'Vetted by',
    badgeHire: 'Hire me',
    showcase: 'Project showcase:',
    reels: 'Video reels:',
    video: 'Video',
    technologies: 'Technologies:',
  },
  hu: {
    title: 'Önéletrajz',
    work: 'Munkatapasztalat',
    projects: 'Személyes projektek',
    skills: 'Készségek',
    languages: 'Nyelvek',
    interests: 'Érdeklődési körök',
    present: 'jelenleg',
    lastUpdated: 'Utoljára frissítve:',
    otherLanguage: 'English',
    badgeTitle: 'TOP 3% TEHETSÉG',
    badgeVettedBy: 'Ellenőrizte:',
    badgeHire: 'Szerződtess',
    showcase: 'Projektbemutató:',
    reels: 'Videók:',
    video: 'Videó',
    technologies: 'Technológiák:',
  },
};

export function formatMonth(iso: string, lang: Lang): string {
  const [year, month] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(lang, {
    year: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, (month ?? 1) - 1, 1)));
}

export function formatRange(start: string, end: string | null | undefined, lang: Lang): string {
  const to = end ? formatMonth(end, lang) : cvLabels[lang].present;
  return `${formatMonth(start, lang)} – ${to}`;
}

/** "Budapest, Hungary (remote / hybrid)", with the country named in the page language. */
export function formatLocation(
  location: { city?: string; countryCode?: string } | undefined,
  workMode: string | undefined,
  lang: Lang,
): string {
  const country = location?.countryCode
    ? new Intl.DisplayNames(lang, { type: 'region' }).of(location.countryCode)
    : undefined;
  const place = [location?.city, country].filter(Boolean).join(', ');
  return workMode ? `${place} (${workMode})` : place;
}

export function formatFullDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function renderNonCode(escaped: string): string {
  return escaped
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, text: string, url: string) =>
      /^(https?:\/\/|mailto:)/i.test(url) ? `<a href="${url}">${text}</a>` : text,
    )
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

/** Renders `**strong**`, `*em*`, `code` and [links](http(s)/mailto) with all other HTML escaped. */
export function renderInline(text: string): string {
  return text
    .split(/(`[^`]*`)/)
    .map((part) =>
      part.length > 1 && part.startsWith('`') && part.endsWith('`')
        ? `<code>${escapeHtml(part.slice(1, -1))}</code>`
        : renderNonCode(escapeHtml(part)),
    )
    .join('');
}
