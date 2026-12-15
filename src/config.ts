import {
  DEFAULT_AUTHOR,
  DEFAULT_DESCRIPTION,
  HttpError,
  SITE_NAME,
  SITE_SUBTITLE,
  TAGLINE_SINGLE,
} from './http';
import { DEFAULT_THEME_SLUG, getThemeBySlug } from './themes';

export interface SiteConfig {
  site_name: string;
  tagline: string;
  subtitle: string;
  description: string;
  default_author: string;
  mastodon_url: string;
  mastodon_handle: string;
  website_url: string;
  posts_per_page: number;
  default_color_mode: 'dark' | 'light';
  active_theme_slug: string;
  updated_at?: string;
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  site_name: SITE_NAME,
  tagline: TAGLINE_SINGLE,
  subtitle: SITE_SUBTITLE,
  description: DEFAULT_DESCRIPTION,
  default_author: DEFAULT_AUTHOR,
  mastodon_url: 'https://mastodon.social/@ManiG_Dev',
  mastodon_handle: '@ManiG_Dev@mastodon.social',
  website_url: 'https://manig.dev',
  posts_per_page: 20,
  default_color_mode: 'dark',
  active_theme_slug: DEFAULT_THEME_SLUG,
};

interface SiteConfigRow {
  id: number;
  site_name: string;
  tagline: string;
  subtitle: string;
  description: string;
  default_author: string;
  mastodon_url: string;
  mastodon_handle: string;
  website_url: string;
  posts_per_page: number;
  default_color_mode: string;
  active_theme_slug: string;
  updated_at: string;
}

function validateSafeUrl(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(`${field} must be a valid http(s) URL`, 400, { field });
  }
  const trimmed = value.trim();
  if (trimmed.length > 500) {
    throw new HttpError(`${field} must be 500 characters or fewer`, 400, { field });
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('bad protocol');
    }
    return parsed.href.replace(/\/$/, '') === trimmed ? trimmed : parsed.href;
  } catch {
    throw new HttpError(`${field} must be a valid http or https URL`, 400, { field });
  }
}

function validateTextField(value: unknown, field: string, max: number): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(`${field} is required`, 400, { field });
  }
  const trimmed = value.trim();
  if (trimmed.length > max) {
    throw new HttpError(`${field} must be ${max} characters or fewer`, 400, { field });
  }
  return trimmed;
}

export async function getSiteConfig(env: Env): Promise<SiteConfig> {
  try {
    const row = await env.DB.prepare('SELECT * FROM site_config WHERE id = 1').first<SiteConfigRow>();
    if (!row) return { ...DEFAULT_SITE_CONFIG };
    return {
      site_name: row.site_name || DEFAULT_SITE_CONFIG.site_name,
      tagline: row.tagline || DEFAULT_SITE_CONFIG.tagline,
      subtitle: row.subtitle || DEFAULT_SITE_CONFIG.subtitle,
      description: row.description || DEFAULT_SITE_CONFIG.description,
      default_author: row.default_author || DEFAULT_SITE_CONFIG.default_author,
      mastodon_url: row.mastodon_url || DEFAULT_SITE_CONFIG.mastodon_url,
      mastodon_handle: row.mastodon_handle || DEFAULT_SITE_CONFIG.mastodon_handle,
      website_url: row.website_url || DEFAULT_SITE_CONFIG.website_url,
      posts_per_page:
        Number.isFinite(Number(row.posts_per_page)) && Number(row.posts_per_page) >= 5
          ? Math.min(50, Math.round(Number(row.posts_per_page)))
          : DEFAULT_SITE_CONFIG.posts_per_page,
      default_color_mode: row.default_color_mode === 'light' ? 'light' : 'dark',
      active_theme_slug: row.active_theme_slug || DEFAULT_THEME_SLUG,
      updated_at: row.updated_at,
    };
  } catch {
    return { ...DEFAULT_SITE_CONFIG };
  }
}

export async function updateSiteConfig(
  env: Env,
  fields: Record<string, unknown>,
): Promise<SiteConfig> {
  const current = await getSiteConfig(env);

  const next: SiteConfig = {
    site_name:
      fields.site_name !== undefined
        ? validateTextField(fields.site_name, 'site_name', 80)
        : current.site_name,
    tagline:
      fields.tagline !== undefined
        ? validateTextField(fields.tagline, 'tagline', 200)
        : current.tagline,
    subtitle:
      fields.subtitle !== undefined
        ? validateTextField(fields.subtitle, 'subtitle', 260)
        : current.subtitle,
    description:
      fields.description !== undefined
        ? validateTextField(fields.description, 'description', 300)
        : current.description,
    default_author:
      fields.default_author !== undefined
        ? validateTextField(fields.default_author, 'default_author', 120)
        : current.default_author,
    mastodon_url:
      fields.mastodon_url !== undefined
        ? validateSafeUrl(fields.mastodon_url, 'mastodon_url')
        : current.mastodon_url,
    mastodon_handle:
      fields.mastodon_handle !== undefined
        ? validateTextField(fields.mastodon_handle, 'mastodon_handle', 120)
        : current.mastodon_handle,
    website_url:
      fields.website_url !== undefined
        ? validateSafeUrl(fields.website_url, 'website_url')
        : current.website_url,
    posts_per_page:
      fields.posts_per_page !== undefined
        ? (() => {
            const n = Number(fields.posts_per_page);
            if (!Number.isFinite(n) || n < 5 || n > 50) {
              throw new HttpError('posts_per_page must be between 5 and 50', 400, {
                field: 'posts_per_page',
              });
            }
            return Math.round(n);
          })()
        : current.posts_per_page,
    default_color_mode:
      fields.default_color_mode !== undefined
        ? (() => {
            if (fields.default_color_mode !== 'dark' && fields.default_color_mode !== 'light') {
              throw new HttpError('default_color_mode must be dark or light', 400, {
                field: 'default_color_mode',
              });
            }
            return fields.default_color_mode;
          })()
        : current.default_color_mode,
    active_theme_slug:
      fields.active_theme_slug !== undefined
        ? (() => {
            if (typeof fields.active_theme_slug !== 'string' || !fields.active_theme_slug.trim()) {
              throw new HttpError('active_theme_slug must be a valid theme slug', 400, {
                field: 'active_theme_slug',
              });
            }
            return fields.active_theme_slug.trim().toLowerCase();
          })()
        : current.active_theme_slug,
  };

  if (fields.active_theme_slug !== undefined) {
    const theme = await getThemeBySlug(env, next.active_theme_slug);
    if (!theme) {
      throw new HttpError(`Theme "${next.active_theme_slug}" does not exist`, 404, {
        field: 'active_theme_slug',
      });
    }
  }

  await env.DB.prepare(
    `INSERT INTO site_config (
      id, site_name, tagline, subtitle, description, default_author,
      mastodon_url, mastodon_handle, website_url, posts_per_page,
      default_color_mode, active_theme_slug, updated_at
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      site_name = excluded.site_name,
      tagline = excluded.tagline,
      subtitle = excluded.subtitle,
      description = excluded.description,
      default_author = excluded.default_author,
      mastodon_url = excluded.mastodon_url,
      mastodon_handle = excluded.mastodon_handle,
      website_url = excluded.website_url,
      posts_per_page = excluded.posts_per_page,
      default_color_mode = excluded.default_color_mode,
      active_theme_slug = excluded.active_theme_slug,
      updated_at = CURRENT_TIMESTAMP`,
  )
    .bind(
      next.site_name,
      next.tagline,
      next.subtitle,
      next.description,
      next.default_author,
      next.mastodon_url,
      next.mastodon_handle,
      next.website_url,
      next.posts_per_page,
      next.default_color_mode,
      next.active_theme_slug,
    )
    .run();

  return getSiteConfig(env);
}
