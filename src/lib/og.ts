import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori, { type SatoriOptions } from 'satori';
import sharp from 'sharp';
import { getResume } from './resume';
import {
  COMPANY_REELS,
  EMPLOYER_NAMES,
  loadShowcase,
  projectsWithMedia,
  reel,
  screenshotsFor,
  staticUrl,
  videosFor,
} from './showcase';
import { PITCH_HEADLINE, PITCH_LINE, SITE_NAME } from './site';

export interface OgPage {
  slug: string;
  title: string;
  subtitle: string;
  /** Name in the image header; defaults to SITE_NAME. */
  name?: string;
  /** Path under public/, as served (e.g. /showcase/media/shots/x.webp). */
  imageFile?: string;
}

function projectPages(): OgPage[] {
  const sc = loadShowcase();
  return projectsWithMedia(sc, { videosEnabled: true }).map((project) => {
    const src = screenshotsFor(sc, project.id)[0]?.src ?? videosFor(sc, project.id)[0]?.poster;
    if (!src) throw new Error(`${project.id} has neither a screenshot nor a video poster`);
    return { slug: `work-${project.id}`, title: project.name, subtitle: project.tagline, imageFile: staticUrl(src) };
  });
}

function reelPages(): OgPage[] {
  const sc = loadShowcase();
  return COMPANY_REELS.map(({ employer, slug, reel: id }) => {
    const video = reel(sc, id);
    if (!video) throw new Error(`showcase.json has no ${id} reel`);
    return { slug: `reel-${slug}`, title: `${EMPLOYER_NAMES[employer]} reel`, subtitle: PITCH_HEADLINE, imageFile: staticUrl(video.poster) };
  });
}

const huBasics = getResume('hu').basics;

export const OG_PAGES: OgPage[] = [
  { slug: 'index', title: PITCH_HEADLINE, subtitle: PITCH_LINE },
  { slug: 'about', title: 'About', subtitle: PITCH_HEADLINE },
  { slug: 'not-found', title: 'Not found', subtitle: PITCH_HEADLINE },
  { slug: 'cv', title: `${SITE_NAME} — CV`, subtitle: getResume('en').basics.label },
  { slug: 'cv-hu', title: `${huBasics.name} — Önéletrajz`, subtitle: huBasics.label, name: huBasics.name },
  ...projectPages(),
  ...reelPages(),
];

const WIDTH = 1200;
const HEIGHT = 630;
const PAD = 64;
const INNER_HEIGHT = HEIGHT - 2 * PAD;
const PANEL = { width: 580, height: INNER_HEIGHT, gap: 48 };
const AVATAR = 80;

// Direction C, light theme: copied from src/styles/tokens.css (:root). Keep them in step.
const C = {
  bg: '#fbfaff',
  surface: '#ffffff',
  text: '#1b1730',
  textMuted: '#5d5878',
  accent: '#7b5cff',
  accent2: '#ff8a5b',
  border: '#e4e0f5',
  shadow: '0 6px 24px rgba(60, 40, 140, 0.1)',
  radiusMedia: 16,
};

// Satori keeps one font per family, weight and style, so the latin-ext subset (which carries
// ő ű Ő Ű) needs its own family name in the fallback chain. Satori can't read woff2.
const SUBSETS = [
  { subset: 'latin', family: 'Plus Jakarta Sans' },
  { subset: 'latin-ext', family: 'Plus Jakarta Sans Ext' },
] as const;
const FONT_FAMILY = SUBSETS.map((s) => `'${s.family}'`).join(', ');
const fontsDir = join(process.cwd(), 'node_modules/@fontsource/plus-jakarta-sans/files');
let fonts: SatoriOptions['fonts'] | undefined;

function loadFonts(): SatoriOptions['fonts'] {
  fonts ??= SUBSETS.flatMap(({ subset, family }) =>
    ([400, 800] as const).map((weight) => ({
      name: family,
      weight,
      style: 'normal' as const,
      data: readFileSync(join(fontsDir, `plus-jakarta-sans-${subset}-${weight}-normal.woff`)),
    })),
  );
  return fonts;
}

// resvg can't decode WebP, so every raster goes through sharp to a PNG at its final pixel size.
// Screenshots are about 2:1, so the panel shows their left part, where the product's logo and nav are.
async function pngDataUrl(input: Uint8Array, width: number, height: number): Promise<string> {
  const png = await sharp(input).resize(width, height, { fit: 'cover', position: 'left top' }).png().toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}

let avatar: Promise<string> | undefined;
function avatarDataUrl(): Promise<string> {
  avatar ??= pngDataUrl(readFileSync(join(process.cwd(), 'public/img/attila-szeremi.jpg')), AVATAR, AVATAR);
  return avatar;
}

/** Largest title size whose estimated wrap fits in maxLines; lineClamp backs up the estimate. */
function titleSize(title: string, columnWidth: number, maxLines: number): number {
  const sizes = [84, 76, 68, 60, 52, 46];
  // Plus Jakarta Sans ExtraBold averages a little under 0.6em per character.
  const fits = (size: number) => Math.ceil((title.length * 0.6 * size) / columnWidth) <= maxLines;
  return sizes.find(fits) ?? sizes[sizes.length - 1];
}

type Node = { type: string; props: { style?: Record<string, unknown>; children?: unknown; [k: string]: unknown } };
const h = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node => ({
  type,
  props: { style, children, ...extra },
});

export async function renderOgPng(opts: {
  title: string;
  subtitle: string;
  name?: string;
  image?: Uint8Array;
  loadAdditionalAsset?: SatoriOptions['loadAdditionalAsset'];
}): Promise<Uint8Array<ArrayBuffer>> {
  const columnWidth = WIDTH - 2 * PAD - (opts.image ? PANEL.width + PANEL.gap : 0);
  const maxTitleLines = opts.image ? 3 : 2;
  const fontSize = titleSize(opts.title, columnWidth, maxTitleLines);

  const header = h('div', { display: 'flex', alignItems: 'center' }, [
    h(
      'div',
      {
        display: 'flex',
        padding: 4,
        borderRadius: '50%',
        backgroundImage: `linear-gradient(135deg, ${C.accent}, ${C.accent2})`,
      },
      h('img', { width: AVATAR, height: AVATAR, borderRadius: '50%', border: `4px solid ${C.bg}` }, undefined, {
        src: await avatarDataUrl(),
        width: AVATAR,
        height: AVATAR,
      }),
    ),
    h('div', { display: 'flex', flexDirection: 'column', marginLeft: 24 }, [
      h('div', { fontSize: 34, fontWeight: 800, color: C.accent, lineHeight: 1.1 }, opts.name ?? SITE_NAME),
      h('div', { fontSize: 24, color: C.textMuted, marginTop: 4 }, 'szeremi.org'),
    ]),
  ]);

  const text = h('div', { display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'center' }, [
    h(
      'div',
      {
        display: 'block',
        fontSize,
        fontWeight: 800,
        color: C.text,
        lineHeight: 1.08,
        letterSpacing: '-0.02em',
        lineClamp: maxTitleLines,
      },
      opts.title,
    ),
    h(
      'div',
      { display: 'block', marginTop: 24, fontSize: 30, color: C.textMuted, lineHeight: 1.35, lineClamp: 3 },
      opts.subtitle,
    ),
  ]);

  const column = h('div', { display: 'flex', flexDirection: 'column', width: columnWidth, height: INNER_HEIGHT }, [
    header,
    text,
  ]);

  const panel = opts.image
    ? h(
        'div',
        {
          display: 'flex',
          flexShrink: 0,
          boxSizing: 'border-box',
          width: PANEL.width,
          height: PANEL.height,
          marginLeft: PANEL.gap,
          borderRadius: C.radiusMedia,
          border: `1px solid ${C.border}`,
          boxShadow: C.shadow,
          backgroundColor: C.surface,
          overflow: 'hidden',
        },
        h('img', { width: PANEL.width - 2, height: PANEL.height - 2 }, undefined, {
          src: await pngDataUrl(opts.image, PANEL.width - 2, PANEL.height - 2),
          width: PANEL.width - 2,
          height: PANEL.height - 2,
        }),
      )
    : null;

  const root = h(
    'div',
    {
      display: 'flex',
      position: 'relative',
      // Satori defaults to content-box, which would grow the canvas by the padding.
      boxSizing: 'border-box',
      width: WIDTH,
      height: HEIGHT,
      padding: PAD,
      backgroundColor: C.bg,
      fontFamily: FONT_FAMILY,
    },
    [
      column,
      panel,
      h('div', {
        position: 'absolute',
        left: 0,
        bottom: 0,
        width: WIDTH,
        height: 12,
        backgroundImage: `linear-gradient(90deg, ${C.accent}, ${C.accent2})`,
      }),
    ].filter(Boolean),
  );

  const svg = await satori(root, {
    width: WIDTH,
    height: HEIGHT,
    fonts: loadFonts(),
    loadAdditionalAsset: opts.loadAdditionalAsset,
  });
  // Copied into an ArrayBuffer-backed array so it is a valid Response body.
  return new Uint8Array(new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH } }).render().asPng());
}
