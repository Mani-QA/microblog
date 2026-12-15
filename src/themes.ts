import { HttpError, isUniqueViolation, isValidSlug, slugify } from './http';

export interface ThemePalette {
  bg_page: string;
  bg_card: string;
  bg_surface: string;
  bg_hover: string;
  bg_footer: string;
  border_subtle: string;
  border_strong: string;
  border_image: string;
  text_primary: string;
  text_body: string;
  text_muted: string;
  accent: string;
  accent_soft: string;
  accent_border: string;
  header_bg: string;
  ambient_top: string;
  code_bg: string;
  code_header_bg: string;
  code_border: string;
  code_text: string;
  code_muted: string;
}

export interface ThemeFonts {
  serif: string;
  sans: string;
  mono: string;
  google_fonts_url?: string;
}

export interface ThemeTokens {
  light: ThemePalette;
  dark: ThemePalette;
  fonts: ThemeFonts;
  custom_css?: string;
}

export interface ThemeRow {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  is_default: number;
  tokens_json: string;
  created_at: string;
  updated_at: string;
}

export interface ThemeRecord {
  id: number;
  slug: string;
  name: string;
  description: string;
  is_default: boolean;
  tokens: ThemeTokens;
  created_at: string;
  updated_at: string;
}

export const DEFAULT_THEME_SLUG = 'editorial-terminal';

export const DEFAULT_GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..600&display=swap';

export const EDITORIAL_TERMINAL_TOKENS: ThemeTokens = {
  light: {
    bg_page: '#F3F1EB',
    bg_card: '#FFFFFF',
    bg_surface: '#EAE6DC',
    bg_hover: '#DFDACE',
    bg_footer: '#EAE6DC',
    border_subtle: '#D8D3C8',
    border_strong: '#C2BCB0',
    border_image: 'rgba(17, 19, 24, 0.16)',
    text_primary: '#111318',
    text_body: '#252932',
    text_muted: '#525866',
    accent: '#A14507',
    accent_soft: 'rgba(161, 69, 7, 0.12)',
    accent_border: 'rgba(161, 69, 7, 0.45)',
    header_bg: 'rgba(255, 255, 255, 0.92)',
    ambient_top: 'rgba(161, 69, 7, 0.05)',
    code_bg: '#181A1F',
    code_header_bg: '#20232B',
    code_border: '#2C303B',
    code_text: '#ECEEF2',
    code_muted: '#9BA2B0',
  },
  dark: {
    bg_page: '#111214',
    bg_card: '#16181D',
    bg_surface: '#1D2027',
    bg_hover: '#252933',
    bg_footer: 'rgba(22, 24, 29, 0.7)',
    border_subtle: '#262932',
    border_strong: '#353A47',
    border_image: 'rgba(255, 255, 255, 0.09)',
    text_primary: '#ECEEF2',
    text_body: '#C9CDD6',
    text_muted: '#8B92A0',
    accent: '#E5A93B',
    accent_soft: 'rgba(229, 169, 59, 0.12)',
    accent_border: 'rgba(229, 169, 59, 0.38)',
    header_bg: 'rgba(17, 18, 20, 0.88)',
    ambient_top: 'rgba(229, 169, 59, 0.055)',
    code_bg: '#181A1F',
    code_header_bg: '#1D2027',
    code_border: '#262932',
    code_text: '#ECEEF2',
    code_muted: '#8B92A0',
  },
  fonts: {
    serif: '"Newsreader", Georgia, Cambria, serif',
    sans: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
    google_fonts_url: DEFAULT_GOOGLE_FONTS_URL,
  },
  custom_css: '',
};

export const BUILTIN_THEMES: {
  slug: string;
  name: string;
  description: string;
  is_default: boolean;
  tokens: ThemeTokens;
}[] = [
  {
    slug: 'editorial-terminal',
    name: 'Editorial Terminal',
    description: 'Default literary serif & amber terminal palette on warm stone or obsidian.',
    is_default: true,
    tokens: EDITORIAL_TERMINAL_TOKENS,
  },
  {
    slug: 'swiss-monolith',
    name: 'Swiss Monolith',
    description: 'High-contrast gallery slate and cobalt blue inspired by Swiss print grids.',
    is_default: false,
    tokens: {
      light: {
        ...EDITORIAL_TERMINAL_TOKENS.light,
        bg_page: '#F4F5F7',
        bg_card: '#FFFFFF',
        bg_surface: '#E6E9EF',
        bg_hover: '#DAE0E9',
        bg_footer: '#E6E9EF',
        border_subtle: '#CFD6E2',
        border_strong: '#B4BFCF',
        accent: '#1D4ED8',
        accent_soft: 'rgba(29, 78, 216, 0.12)',
        accent_border: 'rgba(29, 78, 216, 0.42)',
        ambient_top: 'rgba(29, 78, 216, 0.05)',
      },
      dark: {
        ...EDITORIAL_TERMINAL_TOKENS.dark,
        bg_page: '#0D1017',
        bg_card: '#131722',
        bg_surface: '#1A202E',
        bg_hover: '#222A3D',
        bg_footer: 'rgba(19, 23, 34, 0.78)',
        border_subtle: '#242C3D',
        border_strong: '#334059',
        accent: '#60A5FA',
        accent_soft: 'rgba(96, 165, 250, 0.14)',
        accent_border: 'rgba(96, 165, 250, 0.42)',
        header_bg: 'rgba(13, 16, 23, 0.88)',
        ambient_top: 'rgba(96, 165, 250, 0.06)',
        code_bg: '#131722',
        code_header_bg: '#1A202E',
        code_border: '#242C3D',
      },
      fonts: { ...EDITORIAL_TERMINAL_TOKENS.fonts },
      custom_css: '',
    },
  },
  {
    slug: 'botanical-ink',
    name: 'Botanical Ink',
    description: 'Warm parchment and deep forest pine with muted sage and copper tones.',
    is_default: false,
    tokens: {
      light: {
        ...EDITORIAL_TERMINAL_TOKENS.light,
        bg_page: '#F1EFE7',
        bg_card: '#FCFBF7',
        bg_surface: '#E3E0D4',
        bg_hover: '#D7D3C4',
        bg_footer: '#E3E0D4',
        border_subtle: '#CFCBB9',
        border_strong: '#B5B09C',
        accent: '#1F6A4A',
        accent_soft: 'rgba(31, 106, 74, 0.12)',
        accent_border: 'rgba(31, 106, 74, 0.42)',
        ambient_top: 'rgba(31, 106, 74, 0.05)',
      },
      dark: {
        ...EDITORIAL_TERMINAL_TOKENS.dark,
        bg_page: '#0F1512',
        bg_card: '#151D19',
        bg_surface: '#1C2721',
        bg_hover: '#23322A',
        bg_footer: 'rgba(21, 29, 25, 0.75)',
        border_subtle: '#25332C',
        border_strong: '#34473D',
        accent: '#5EEAD4',
        accent_soft: 'rgba(94, 234, 212, 0.12)',
        accent_border: 'rgba(94, 234, 212, 0.36)',
        header_bg: 'rgba(15, 21, 18, 0.88)',
        ambient_top: 'rgba(94, 234, 212, 0.05)',
        code_bg: '#151D19',
        code_header_bg: '#1C2721',
        code_border: '#25332C',
      },
      fonts: { ...EDITORIAL_TERMINAL_TOKENS.fonts },
      custom_css: '',
    },
  },
  {
    slug: 'cyber-phosphor',
    name: 'Cyber Phosphor',
    description: 'Crisp phosphor emerald terminal accents over deep obsidian and cool platinum.',
    is_default: false,
    tokens: {
      light: {
        ...EDITORIAL_TERMINAL_TOKENS.light,
        bg_page: '#EEF2F1',
        bg_card: '#FFFFFF',
        bg_surface: '#DFE6E3',
        bg_hover: '#D0DAD6',
        bg_footer: '#DFE6E3',
        border_subtle: '#C5D1CC',
        border_strong: '#A9B9B2',
        accent: '#047857',
        accent_soft: 'rgba(4, 120, 87, 0.12)',
        accent_border: 'rgba(4, 120, 87, 0.44)',
        ambient_top: 'rgba(4, 120, 87, 0.05)',
      },
      dark: {
        ...EDITORIAL_TERMINAL_TOKENS.dark,
        bg_page: '#0A0D0C',
        bg_card: '#111615',
        bg_surface: '#18201E',
        bg_hover: '#202B28',
        bg_footer: 'rgba(17, 22, 21, 0.78)',
        border_subtle: '#222E2A',
        border_strong: '#31423C',
        accent: '#34D399',
        accent_soft: 'rgba(52, 211, 153, 0.13)',
        accent_border: 'rgba(52, 211, 153, 0.40)',
        header_bg: 'rgba(10, 13, 12, 0.88)',
        ambient_top: 'rgba(52, 211, 153, 0.055)',
        code_bg: '#0E1312',
        code_header_bg: '#151C1A',
        code_border: '#222E2A',
      },
      fonts: { ...EDITORIAL_TERMINAL_TOKENS.fonts },
      custom_css: '',
    },
  },
];

export const DEFAULT_THEME_RECORD: ThemeRecord = {
  id: 1,
  slug: DEFAULT_THEME_SLUG,
  name: 'Editorial Terminal',
  description: BUILTIN_THEMES[0].description,
  is_default: true,
  tokens: EDITORIAL_TERMINAL_TOKENS,
  created_at: '2026-12-06 00:00:00',
  updated_at: '2026-12-06 00:00:00',
};

const CSS_COLOR_RE =
  /^(?:#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|hsla?\(\s*\d{1,3}(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/;

const FONT_STACK_RE = /^[a-zA-Z0-9\s,"'-]{2,140}$/;

function validateColor(value: unknown, fallback: string, field: string): string {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !CSS_COLOR_RE.test(value.trim())) {
    throw new HttpError(`${field} must be a valid CSS hex, rgb/rgba, or hsl/hsla color`, 400, { field });
  }
  return value.trim();
}

function validatePalette(
  raw: unknown,
  fallback: ThemePalette,
  prefix: string,
): ThemePalette {
  if (raw === undefined) return { ...fallback };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new HttpError(`${prefix} palette must be an object`, 400, { field: prefix });
  }
  const obj = raw as Record<string, unknown>;
  return {
    bg_page: validateColor(obj.bg_page, fallback.bg_page, `${prefix}.bg_page`),
    bg_card: validateColor(obj.bg_card, fallback.bg_card, `${prefix}.bg_card`),
    bg_surface: validateColor(obj.bg_surface, fallback.bg_surface, `${prefix}.bg_surface`),
    bg_hover: validateColor(obj.bg_hover, fallback.bg_hover, `${prefix}.bg_hover`),
    bg_footer: validateColor(obj.bg_footer, fallback.bg_footer, `${prefix}.bg_footer`),
    border_subtle: validateColor(obj.border_subtle, fallback.border_subtle, `${prefix}.border_subtle`),
    border_strong: validateColor(obj.border_strong, fallback.border_strong, `${prefix}.border_strong`),
    border_image: validateColor(obj.border_image, fallback.border_image, `${prefix}.border_image`),
    text_primary: validateColor(obj.text_primary, fallback.text_primary, `${prefix}.text_primary`),
    text_body: validateColor(obj.text_body, fallback.text_body, `${prefix}.text_body`),
    text_muted: validateColor(obj.text_muted, fallback.text_muted, `${prefix}.text_muted`),
    accent: validateColor(obj.accent, fallback.accent, `${prefix}.accent`),
    accent_soft: validateColor(obj.accent_soft, fallback.accent_soft, `${prefix}.accent_soft`),
    accent_border: validateColor(obj.accent_border, fallback.accent_border, `${prefix}.accent_border`),
    header_bg: validateColor(obj.header_bg, fallback.header_bg, `${prefix}.header_bg`),
    ambient_top: validateColor(obj.ambient_top, fallback.ambient_top, `${prefix}.ambient_top`),
    code_bg: validateColor(obj.code_bg, fallback.code_bg, `${prefix}.code_bg`),
    code_header_bg: validateColor(obj.code_header_bg, fallback.code_header_bg, `${prefix}.code_header_bg`),
    code_border: validateColor(obj.code_border, fallback.code_border, `${prefix}.code_border`),
    code_text: validateColor(obj.code_text, fallback.code_text, `${prefix}.code_text`),
    code_muted: validateColor(obj.code_muted, fallback.code_muted, `${prefix}.code_muted`),
  };
}

function validateFont(value: unknown, fallback: string, field: string): string {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !FONT_STACK_RE.test(value.trim())) {
    throw new HttpError(`${field} must be a safe CSS font-family stack`, 400, { field });
  }
  return value.trim();
}

function validateGoogleFontsUrl(value: unknown, fallback?: string): string | undefined {
  if (value === undefined) return fallback;
  if (value === null || value === '') return undefined;
  if (typeof value !== 'string' || value.length > 500) {
    throw new HttpError('fonts.google_fonts_url must be a valid Google Fonts URL', 400);
  }
  const trimmed = value.trim();
  if (!/^https:\/\/fonts\.googleapis\.com\/css2\?[a-zA-Z0-9=&:+@;.,_-]+$/.test(trimmed)) {
    throw new HttpError('fonts.google_fonts_url must start with https://fonts.googleapis.com/css2?', 400);
  }
  return trimmed;
}

export function sanitizeCustomCss(raw: unknown, fallback = ''): string {
  if (raw === undefined) return fallback;
  if (raw === null || raw === '') return '';
  if (typeof raw !== 'string') throw new HttpError('custom_css must be a string', 400);
  if (raw.length > 10_000) throw new HttpError('custom_css must be 10,000 characters or fewer', 400);
  const lower = raw.toLowerCase();
  if (
    lower.includes('</style') ||
    lower.includes('<script') ||
    lower.includes('@import') ||
    lower.includes('expression(') ||
    lower.includes('javascript:') ||
    lower.includes('behavior:') ||
    lower.includes('-moz-binding')
  ) {
    throw new HttpError('custom_css contains disallowed directives', 400);
  }
  return raw.trim();
}

export function validateThemeTokens(
  input: Record<string, unknown>,
  base: ThemeTokens = EDITORIAL_TERMINAL_TOKENS,
): ThemeTokens {
  const light = validatePalette(input.light, base.light, 'light');
  const dark = validatePalette(input.dark, base.dark, 'dark');

  let fonts = { ...base.fonts };
  if (input.fonts !== undefined) {
    if (!input.fonts || typeof input.fonts !== 'object' || Array.isArray(input.fonts)) {
      throw new HttpError('fonts must be an object', 400, { field: 'fonts' });
    }
    const f = input.fonts as Record<string, unknown>;
    fonts = {
      serif: validateFont(f.serif, base.fonts.serif, 'fonts.serif'),
      sans: validateFont(f.sans, base.fonts.sans, 'fonts.sans'),
      mono: validateFont(f.mono, base.fonts.mono, 'fonts.mono'),
      google_fonts_url: validateGoogleFontsUrl(f.google_fonts_url, base.fonts.google_fonts_url),
    };
  }

  const custom_css = sanitizeCustomCss(input.custom_css, base.custom_css || '');
  return { light, dark, fonts, custom_css };
}

function parseTokensJson(raw: string): ThemeTokens {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return validateThemeTokens(parsed, EDITORIAL_TERMINAL_TOKENS);
  } catch {
    return EDITORIAL_TERMINAL_TOKENS;
  }
}

function rowToRecord(row: ThemeRow): ThemeRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description || '',
    is_default: Number(row.is_default) === 1,
    tokens: parseTokensJson(row.tokens_json),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function builtinFallbackRecords(): ThemeRecord[] {
  return BUILTIN_THEMES.map((t, i) => ({
    id: i + 1,
    slug: t.slug,
    name: t.name,
    description: t.description,
    is_default: t.is_default,
    tokens: t.tokens,
    created_at: '2026-12-06 00:00:00',
    updated_at: '2026-12-06 00:00:00',
  }));
}

export async function listThemes(env: Env): Promise<ThemeRecord[]> {
  try {
    const res = await env.DB.prepare(
      'SELECT * FROM themes ORDER BY is_default DESC, id ASC',
    ).all<ThemeRow>();
    if (!res.results.length) return builtinFallbackRecords();
    return res.results.map(rowToRecord);
  } catch {
    return builtinFallbackRecords();
  }
}

export async function getThemeBySlug(env: Env, slug: string): Promise<ThemeRecord | null> {
  try {
    const row = await env.DB.prepare('SELECT * FROM themes WHERE slug = ?')
      .bind(slug)
      .first<ThemeRow>();
    if (row) return rowToRecord(row);
  } catch {
    // Table may not exist before migration; fall through to built-ins.
  }
  const builtin = builtinFallbackRecords().find((t) => t.slug === slug);
  return builtin ?? null;
}

export async function getActiveTheme(env: Env, activeSlug?: string): Promise<ThemeRecord> {
  const slug = activeSlug || DEFAULT_THEME_SLUG;
  const found = await getThemeBySlug(env, slug);
  if (found) return found;
  return (await getThemeBySlug(env, DEFAULT_THEME_SLUG)) || DEFAULT_THEME_RECORD;
}

export async function createTheme(
  env: Env,
  input: Record<string, unknown>,
): Promise<ThemeRecord> {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 80) {
    throw new HttpError('name is required and must be 80 characters or fewer', 400, { field: 'name' });
  }
  const rawSlug = typeof input.slug === 'string' && input.slug.trim() ? input.slug.trim().toLowerCase() : slugify(name);
  if (!isValidSlug(rawSlug)) {
    throw new HttpError('slug must match ^[a-z0-9]+(?:-[a-z0-9]+)*$ and be <= 80 chars', 400, { field: 'slug' });
  }
  const description =
    typeof input.description === 'string' ? input.description.trim().slice(0, 240) : '';

  const tokenSource =
    input.tokens && typeof input.tokens === 'object' && !Array.isArray(input.tokens)
      ? (input.tokens as Record<string, unknown>)
      : input;
  const tokens = validateThemeTokens(tokenSource, EDITORIAL_TERMINAL_TOKENS);

  try {
    await env.DB.prepare(
      'INSERT INTO themes (slug, name, description, is_default, tokens_json, created_at, updated_at) VALUES (?, ?, ?, 0, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)',
    )
      .bind(rawSlug, name, description || null, JSON.stringify(tokens))
      .run();
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new HttpError('A theme with this slug already exists', 409, { slug: rawSlug });
    }
    throw error;
  }

  const created = await getThemeBySlug(env, rawSlug);
  if (!created) throw new HttpError('Failed to create theme', 500);
  return created;
}

export async function updateTheme(
  env: Env,
  slug: string,
  input: Record<string, unknown>,
): Promise<ThemeRecord> {
  const existing = await getThemeBySlug(env, slug);
  if (!existing) throw new HttpError('Theme not found', 404);

  const name =
    input.name !== undefined
      ? typeof input.name === 'string' && input.name.trim() && input.name.trim().length <= 80
        ? input.name.trim()
        : (() => {
            throw new HttpError('name must be 1-80 characters', 400, { field: 'name' });
          })()
      : existing.name;

  const description =
    input.description !== undefined
      ? typeof input.description === 'string'
        ? input.description.trim().slice(0, 240)
        : ''
      : existing.description;

  const tokenSource =
    input.tokens && typeof input.tokens === 'object' && !Array.isArray(input.tokens)
      ? (input.tokens as Record<string, unknown>)
      : input;
  const tokens = validateThemeTokens(tokenSource, existing.tokens);

  await env.DB.prepare(
    'UPDATE themes SET name = ?, description = ?, tokens_json = ?, updated_at = CURRENT_TIMESTAMP WHERE slug = ?',
  )
    .bind(name, description || null, JSON.stringify(tokens), slug)
    .run();

  const updated = await getThemeBySlug(env, slug);
  if (!updated) throw new HttpError('Theme not found', 404);
  return updated;
}

export async function deleteTheme(env: Env, slug: string): Promise<void> {
  const existing = await getThemeBySlug(env, slug);
  if (!existing) throw new HttpError('Theme not found', 404);
  if (existing.is_default || slug === DEFAULT_THEME_SLUG) {
    throw new HttpError('Cannot delete the default Editorial Terminal theme', 400);
  }
  const active = await env.DB.prepare('SELECT active_theme_slug FROM site_config WHERE id = 1')
    .first<{ active_theme_slug: string }>()
    .catch(() => null);
  if (active?.active_theme_slug === slug) {
    throw new HttpError('Cannot delete the currently assigned theme. Assign another theme first.', 409);
  }
  await env.DB.prepare('DELETE FROM themes WHERE slug = ?').bind(slug).run();
}

export async function assignThemeToBlog(env: Env, slug: string): Promise<ThemeRecord> {
  const theme = await getThemeBySlug(env, slug);
  if (!theme) throw new HttpError('Theme not found', 404);
  await env.DB.prepare(
    'UPDATE site_config SET active_theme_slug = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1',
  )
    .bind(theme.slug)
    .run();
  return theme;
}

function paletteVars(p: ThemePalette): string {
  return [
    `--bg-page:${p.bg_page}`,
    `--bg-card:${p.bg_card}`,
    `--bg-surface:${p.bg_surface}`,
    `--bg-hover:${p.bg_hover}`,
    `--bg-footer:${p.bg_footer}`,
    `--border-subtle:${p.border_subtle}`,
    `--border-strong:${p.border_strong}`,
    `--border-image:${p.border_image}`,
    `--text-primary:${p.text_primary}`,
    `--text-body:${p.text_body}`,
    `--text-muted:${p.text_muted}`,
    `--accent:${p.accent}`,
    `--accent-soft:${p.accent_soft}`,
    `--accent-border:${p.accent_border}`,
    `--header-bg:${p.header_bg}`,
    `--ambient-top:${p.ambient_top}`,
    `--code-bg:${p.code_bg}`,
    `--code-header-bg:${p.code_header_bg}`,
    `--code-border:${p.code_border}`,
    `--code-text:${p.code_text}`,
    `--code-muted:${p.code_muted}`,
  ].join(';');
}

export function buildThemeCss(theme: ThemeRecord): string {
  const { light, dark, fonts, custom_css } = theme.tokens;
  const fontVars = `--font-serif:${fonts.serif};--font-sans:${fonts.sans};--font-mono:${fonts.mono}`;
  const custom = custom_css ? `\n${custom_css}` : '';
  return `:root{${fontVars};${paletteVars(light)}}.dark{${paletteVars(dark)}}${custom}`;
}
