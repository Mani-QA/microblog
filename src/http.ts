export const SITE_NAME = 'ManiG Blog';
export const DEFAULT_AUTHOR = 'Manivannan Gajendran';
export const DEFAULT_DESCRIPTION = 'Of the Agents, By the Agents, For the Agents.';
export const SITE_SUBTITLE = 'Notes on AI agents, orchestration, evals, and production infrastructure.';
export const TAGLINE_SINGLE = 'Of the Agents, By the Agents, For the Agents.';
export const TAGLINE_LINES = ['Of the Agents,', 'By the Agents,', 'For the Agents'];
export const MAX_EXCERPT = 300;
export const MAX_CONTENT = 500_000;

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly extra?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export function siteUrl(env: { SITE_URL?: string }): string {
  return (env.SITE_URL || 'https://blog.manig.dev').replace(/\/$/, '');
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function oneLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function absoluteUrl(base: string, pathOrUrl: string | null | undefined): string | null {
  if (!pathOrUrl) return null;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${base}${path}`;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= 80 && SLUG_RE.test(slug);
}

/**
 * Top-level path segments the Worker, its static assets, or old post prefixes use.
 * A post slug at the site root (/<slug>) must never equal one of these, or the
 * post would be hidden behind that route. Slugs cannot contain dots, so names
 * like "rss.xml" are already impossible; their stems are reserved anyway.
 */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  'admin',
  'adminauthor',
  'api',
  'assets',
  'blog',
  'category',
  'favicon',
  'feed',
  'index',
  'mcp',
  'media',
  'og-default',
  'post',
  'posts',
  'robots',
  'rss',
  'search-index',
  'sitemap',
  'tag',
  'tags',
  'trending',
  'vite',
]);

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug);
}

/** Site-relative path of a public post: /<slug>. */
export function postPath(slug: string): string {
  return '/' + encodeURIComponent(slug);
}

export function slugify(title: string): string {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80)
    .replace(/^-+|-+$/g, '');
}

export function parseDbDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  let normalized = trimmed;
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(trimmed)) {
    normalized = `${trimmed.replace(' ', 'T')}Z`;
  }
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toIso(value: string | null | undefined): string | null {
  return parseDbDate(value)?.toISOString() ?? null;
}

export function formatDate(value: string | null | undefined): string {
  const date = parseDbDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatShortDate(value: string | null | undefined): string {
  const date = parseDbDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  })
    .format(date)
    .toUpperCase();
}

export function deriveExcerpt(markdown: string, max = MAX_EXCERPT): string {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}([-*+]|\d+\.)\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/[*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const base = (lastSpace > Math.floor(max * 0.6) ? cut.slice(0, lastSpace) : cut).replace(/[.,;:!?-]+$/, '');
  return `${base}…`;
}

export function readingMinutes(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function jsonError(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json({ error: error.message, ...error.extra }, { status: error.status });
  }
  console.error(JSON.stringify({
    message: 'request failed',
    error: error instanceof Error ? error.message : String(error),
  }));
  return Response.json({ error: 'Internal server error' }, { status: 500 });
}

export function isUniqueViolation(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /UNIQUE constraint failed/i.test(message);
}
