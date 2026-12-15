import { PAGE_SCRIPT, THEME_BOOT_SCRIPT } from './client-script';
import { DEFAULT_SITE_CONFIG, type SiteConfig } from './config';
import {
  absoluteUrl,
  escapeHtml,
  formatShortDate,
  oneLine,
  postPath,
  readingMinutes,
  siteUrl,
  toIso,
} from './http';
import { renderArticleMarkdown, type TocHeading } from './markdown';
import { coverSource, isDraft, publicExcerpt, type CategoryCount, type PostRow, type TagCount } from './posts';
import { formatSlopRating } from './slop';
import { EDITORIAL_CSS } from './styles';
import { normalizeTagList, tagDescription, tagDisplayLabel } from './tags';
import { DEFAULT_GOOGLE_FONTS_URL, DEFAULT_THEME_RECORD, buildThemeCss, type ThemeRecord } from './themes';

type ActiveNav = 'writing' | 'tags' | 'trending' | null;

export interface RenderSiteContext {
  config?: SiteConfig;
  theme?: ThemeRecord;
}

interface DocumentOptions {
  env: Env;
  title: string;
  description: string;
  canonical?: string | null;
  robots: string;
  type: 'website' | 'article';
  image: string;
  imageAlt: string;
  published?: string | null;
  modified?: string | null;
  jsonLd?: unknown;
  body: string;
  nonce: string;
  activeNav: ActiveNav;
  showProgress?: boolean;
  config?: SiteConfig;
  theme?: ThemeRecord;
}

const SEARCH_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>`;
const SUN_SVG = `<svg class="icon-sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>`;
const MOON_SVG = `<svg class="icon-moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>`;
const CHEVRON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>`;
const LINK_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>`;
const RSS_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9"></path><path d="M4 4a16 16 0 0 1 16 16"></path><circle cx="5" cy="19" r="1"></circle></svg>`;

function meta(name: string, content: string): string {
  return `<meta name="${name}" content="${escapeHtml(content)}">`;
}

function property(name: string, content: string): string {
  return `<meta property="${name}" content="${escapeHtml(content)}">`;
}

function renderNavLinks(activeNav: ActiveNav): string {
  const items: { key: ActiveNav; href: string; label: string }[] = [
    { key: 'writing', href: '/', label: 'Writing' },
    { key: 'tags', href: '/tags', label: 'Tags' },
    { key: 'trending', href: '/trending', label: 'Trending' },
  ];
  return items
    .map(
      (item) =>
        `<a class="nav-link${activeNav === item.key ? ' is-active' : ''}" href="${item.href}"${
          activeNav === item.key ? ' aria-current="page"' : ''
        }>${item.label}</a>`,
    )
    .join('');
}

function renderHeader(activeNav: ActiveNav, config: SiteConfig): string {
  const links = renderNavLinks(activeNav);
  return `<header class="site-header">
<div class="header-inner">
<a class="brand-wordmark" href="/">${escapeHtml(config.site_name)}</a>
<div class="header-right">
<nav class="nav-desktop" aria-label="Primary">
${links}
</nav>
<div class="header-actions">
<button type="button" class="search-trigger-desktop" data-open-search aria-label="Search articles (Cmd+K)">
${SEARCH_SVG}
<span>Cmd+K</span>
</button>
<button type="button" class="icon-btn search-trigger-mobile" data-open-search aria-label="Search articles">
${SEARCH_SVG}
</button>
<button type="button" class="icon-btn" id="theme-toggle" aria-pressed="${config.default_color_mode === 'dark' ? 'true' : 'false'}" aria-label="Toggle color theme">
${SUN_SVG}${MOON_SVG}
</button>
</div>
</div>
</div>
<nav class="nav-mobile" aria-label="Primary mobile">
${links}
</nav>
</header>`;
}

function renderSearchModal(): string {
  return `<div id="search-modal" class="search-modal" role="dialog" aria-modal="true" aria-labelledby="search-modal-label" hidden>
<div class="search-dialog">
<div class="search-input-row">
${SEARCH_SVG}
<label id="search-modal-label" class="sr-only" for="search-modal-input">Search articles by title or tag</label>
<input id="search-modal-input" class="search-modal-input" type="search" placeholder="Search articles by title or tag..." autocomplete="off">
<button type="button" id="search-esc-btn" class="search-esc-btn">ESC</button>
</div>
<div id="search-results" class="search-results" role="region" aria-label="Search results"></div>
</div>
</div>`;
}

function renderFooter(config: SiteConfig): string {
  let websiteLabel = 'manig.dev';
  try {
    websiteLabel = new URL(config.website_url).hostname.replace(/^www\./, '');
  } catch {
    websiteLabel = 'manig.dev';
  }
  return `<footer class="site-footer">
<div class="footer-inner">
<span>&copy; 2026 ${escapeHtml(config.default_author)}</span>
<div class="footer-links">
<a href="/rss.xml">RSS</a>
<a href="/sitemap.xml">Sitemap</a>
<a rel="me noopener noreferrer" href="${escapeHtml(config.mastodon_url)}">Mastodon</a>
<a rel="noopener noreferrer" href="${escapeHtml(config.website_url)}">${escapeHtml(websiteLabel)}</a>
</div>
</div>
</footer>`;
}

export function documentPage(options: DocumentOptions): string {
  const config = options.config ?? DEFAULT_SITE_CONFIG;
  const theme = options.theme ?? DEFAULT_THEME_RECORD;
  const base = siteUrl(options.env);
  const json = options.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(options.jsonLd).replace(/</g, '\\u003c')}</script>`
    : '';
  const canonical = options.canonical ? `<link rel="canonical" href="${escapeHtml(options.canonical)}">` : '';
  const published = options.published ? property('article:published_time', options.published) : '';
  const modified = options.modified ? property('article:modified_time', options.modified) : '';
  const progressBar = options.showProgress
    ? '<div id="reading-progress" class="reading-progress" aria-hidden="true"></div>'
    : '';
  const fontsUrl = theme.tokens.fonts.google_fonts_url || DEFAULT_GOOGLE_FONTS_URL;
  const themeCss = buildThemeCss(theme);
  const htmlClass = config.default_color_mode === 'light' ? '' : 'dark';

  return `<!DOCTYPE html>
<html lang="en" class="${htmlClass}" data-default-theme="${config.default_color_mode}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script nonce="${options.nonce}">${THEME_BOOT_SCRIPT}</script>
<title>${escapeHtml(options.title)}</title>
${meta('description', options.description)}
${meta('author', config.default_author)}
<meta name="fediverse:creator" content="${escapeHtml(config.mastodon_handle)}">
<link rel="me" href="${escapeHtml(config.mastodon_url)}">
${meta('robots', options.robots)}
${canonical}
<link rel="alternate" type="application/rss+xml" title="${escapeHtml(config.site_name)}" href="${base}/rss.xml">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${escapeHtml(fontsUrl)}" rel="stylesheet">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="${escapeHtml(theme.tokens.light.bg_page)}">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${escapeHtml(theme.tokens.dark.bg_page)}">
${property('og:site_name', config.site_name)}
${property('og:title', options.title)}
${property('og:description', options.description)}
${property('og:type', options.type)}
${options.canonical ? property('og:url', options.canonical) : ''}
${property('og:image', options.image)}
${property('og:image:alt', options.imageAlt)}
${published}
${modified}
${meta('twitter:card', 'summary_large_image')}
${meta('twitter:title', options.title)}
${meta('twitter:description', options.description)}
${meta('twitter:image', options.image)}
${meta('twitter:image:alt', options.imageAlt)}
${json}
<style>${EDITORIAL_CSS}\n${themeCss}</style>
</head>
<body>
${progressBar}
<a class="skip-link" href="#main">Skip to content</a>
${renderHeader(options.activeNav, config)}
<div class="page-main">
${options.body}
</div>
${renderFooter(config)}
${renderSearchModal()}
<script nonce="${options.nonce}">${PAGE_SCRIPT}</script>
</body>
</html>`;
}

export function htmlResponse(html: string, status = 200): Response {
  const nonce = crypto.randomUUID().replace(/-/g, '');
  const rendered = html.replaceAll('__NONCE__', nonce);
  return new Response(rendered, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': status === 200 ? 'public, max-age=60' : 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy': [
        "default-src 'self'",
        `script-src 'nonce-${nonce}'`,
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "img-src 'self' https: data:",
        "font-src 'self' https://fonts.gstatic.com",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'none'",
        "form-action 'self'",
      ].join('; '),
    },
  });
}

function shell(env: Env, options: Omit<DocumentOptions, 'env' | 'nonce'>): Response {
  const status = options.robots.includes('noindex') && !options.canonical ? 404 : 200;
  return htmlResponse(documentPage({ ...options, env, nonce: '__NONCE__' }), status);
}

function defaultImage(env: Env): string {
  return `${siteUrl(env)}/og-default.png`;
}

function pageImageSrc(base: string, stored: string | null): string | null {
  if (!stored) return null;
  if (stored.startsWith('/')) return stored;
  return absoluteUrl(base, stored);
}

function postImage(env: Env, post: PostRow, config: SiteConfig): { url: string; alt: string } {
  const base = siteUrl(env);
  const cover = absoluteUrl(base, coverSource(post));
  if (cover) return { url: cover, alt: post.cover_alt?.trim() || post.title };
  return { url: defaultImage(env), alt: config.site_name };
}

function renderRatingInline(rating: number | null | undefined): string {
  const label = formatSlopRating(rating);
  if (!label) return '';
  return ` &bull; <span class="slop-rating-badge" title="Stop-Slop writing rating (1-10)">${escapeHtml(label)}</span>`;
}

function renderTagPills(
  tags: string | null,
  options: { max?: number; activeSlug?: string } = {},
): string {
  const list = normalizeTagList(tags);
  if (!list.length) return '';
  const max = options.max ?? list.length;
  const visible = list.slice(0, max);
  const extra = list.length - visible.length;

  // Keep active tag visible even if it falls outside the first `max` tags.
  if (options.activeSlug && !visible.includes(options.activeSlug) && list.includes(options.activeSlug) && visible.length > 0) {
    visible[visible.length - 1] = options.activeSlug;
  }

  const pills = visible.map((slug) => {
    const active = options.activeSlug === slug ? ' is-active' : '';
    return `<a class="tag-pill${active}" href="/tags/${encodeURIComponent(slug)}">${escapeHtml(slug)}</a>`;
  });
  if (extra > 0) {
    pills.push(`<span class="tag-pill tag-pill-more" aria-label="${extra} more tags">+${extra}</span>`);
  }
  return `<div class="tag-pills">${pills.join('')}</div>`;
}

function renderFeaturedLead(env: Env, post: PostRow): string {
  const base = siteUrl(env);
  const when = post.published_at || post.created_at;
  const iso = toIso(when) || '';
  const dateLabel = formatShortDate(when);
  const minutes = readingMinutes(post.content);
  const cover = pageImageSrc(base, coverSource(post));
  const postHref = postPath(post.slug);
  const media = cover
    ? `<a class="lead-media" href="${postHref}" tabindex="-1" aria-hidden="true"><img src="${escapeHtml(cover)}" alt="" width="720" height="450" decoding="async" fetchpriority="high"></a>`
    : '';

  return `<article class="lead-card${cover ? '' : ' no-media'}">
${media}
<div class="lead-content">
<p class="meta-kicker"><span class="kicker-highlight">LATEST</span> &bull; <time datetime="${escapeHtml(iso)}">${escapeHtml(dateLabel)}</time> &bull; ${minutes} MIN READ${renderRatingInline(post.slop_rating)}</p>
<h2 class="lead-title"><a href="${postHref}">${escapeHtml(post.title)}</a></h2>
<p class="lead-excerpt">${escapeHtml(oneLine(publicExcerpt(post)))}</p>
${renderTagPills(post.tags, { max: 3 })}
</div>
</article>`;
}

function renderPostRow(env: Env, post: PostRow, activeTagSlug?: string): string {
  const base = siteUrl(env);
  const when = post.published_at || post.created_at;
  const iso = toIso(when) || '';
  const dateLabel = formatShortDate(when);
  const minutes = readingMinutes(post.content);
  const cover = pageImageSrc(base, coverSource(post));
  const postHref = postPath(post.slug);
  const thumb = cover
    ? `<a class="post-row-thumb" href="${postHref}" tabindex="-1" aria-hidden="true"><img src="${escapeHtml(cover)}" alt="" width="360" height="224" loading="lazy" decoding="async"></a>`
    : '';

  return `<li class="post-row">
<div class="post-row-body">
<p class="meta-kicker"><time datetime="${escapeHtml(iso)}">${escapeHtml(dateLabel)}</time> &bull; ${minutes} MIN READ${renderRatingInline(post.slop_rating)}</p>
<h2 class="post-row-title"><a href="${postHref}">${escapeHtml(post.title)}</a></h2>
<p class="post-row-excerpt">${escapeHtml(oneLine(publicExcerpt(post)))}</p>
${renderTagPills(post.tags, { max: 3, activeSlug: activeTagSlug })}
</div>
${thumb}
</li>`;
}

function renderPager(path: string, page: number, totalPages: number): string {
  if (totalPages <= 1) return '';
  const newer =
    page > 1
      ? `<a class="pager-link" href="${page === 2 ? path : `${path}?page=${page - 1}`}" rel="prev">&larr; Newer</a>`
      : '<span></span>';
  const older =
    page < totalPages
      ? `<a class="pager-link" href="${path}?page=${page + 1}" rel="next">Older &rarr;</a>`
      : '<span></span>';
  return `<nav class="pager" aria-label="Pagination">${newer}<span>Page ${page} of ${totalPages}</span>${older}</nav>`;
}

function renderBriefItem(post: PostRow, index: number): string {
  const when = post.published_at || post.created_at;
  const iso = toIso(when) || '';
  const dateLabel = formatShortDate(when);
  const minutes = readingMinutes(post.content);
  const postHref = postPath(post.slug);
  const num = String(index + 1).padStart(2, '0');
  return `<article class="brief-item">
<div class="brief-num" aria-hidden="true">${num}</div>
<div class="brief-body">
<p class="meta-kicker"><time datetime="${escapeHtml(iso)}">${escapeHtml(dateLabel)}</time> &bull; ${minutes} MIN READ${renderRatingInline(post.slop_rating)}</p>
<h3 class="brief-title"><a href="${postHref}">${escapeHtml(post.title)}</a></h3>
${renderTagPills(post.tags, { max: 3 })}
</div>
</article>`;
}

function renderHomeSidebar(
  topTags: TagCount[],
  categories: CategoryCount[],
  config: SiteConfig,
): string {
  const sidebarTags = topTags.filter((t) => t.slug !== 'trending').slice(0, 8);
  const maxTagCount = sidebarTags[0]?.count || 1;

  const topicsPanel = sidebarTags.length
    ? `<section class="sidebar-panel" aria-labelledby="sidebar-topics-heading">
<p id="sidebar-topics-heading" class="section-kicker">TOP TOPICS</p>
<ul class="topic-bar-list">
${sidebarTags
  .map((t) => {
    const pct = Math.max(12, Math.round((t.count / maxTagCount) * 100));
    return `<li>
<a class="topic-bar-row" href="/tags/${encodeURIComponent(t.slug)}">
<div class="topic-bar-head">
<span class="topic-bar-name">${escapeHtml(t.label)}</span>
<span class="topic-bar-count">${t.count}</span>
</div>
<span class="topic-bar-track" aria-hidden="true"><span class="topic-bar-fill" style="width:${pct}%"></span></span>
</a>
</li>`;
  })
  .join('')}
</ul>
<a class="sidebar-more-link" href="/tags">Browse all ${topTags.length} topics &rarr;</a>
</section>`
    : '';

  const categoriesPanel = categories.length
    ? `<section class="sidebar-panel" aria-labelledby="sidebar-categories-heading">
<p id="sidebar-categories-heading" class="section-kicker">CATEGORIES</p>
<ul class="category-list">
${categories
  .map(
    (cat) => `<li>
<a class="category-row" href="/category/${encodeURIComponent(cat.category)}">
<span class="category-name">${escapeHtml(cat.category)}</span>
<span class="topic-bar-count">${cat.count}</span>
</a>
</li>`,
  )
  .join('')}
</ul>
</section>`
    : '';

  const colophonPanel = `<section class="sidebar-panel" aria-labelledby="sidebar-dispatch-heading">
<p id="sidebar-dispatch-heading" class="section-kicker">DISPATCH &amp; FEED</p>
<p class="sidebar-copy">Engineering notes by ${escapeHtml(config.default_author)} on AI agents, verification harnesses, and production edge systems.</p>
<div class="sidebar-actions">
<button type="button" class="btn-surface sidebar-btn" data-open-search>${SEARCH_SVG}<span>Search archive (Cmd+K)</span></button>
<a class="btn-surface sidebar-btn" href="/rss.xml">${RSS_SVG}<span>Subscribe via RSS</span></a>
<a class="btn-surface sidebar-btn" href="${escapeHtml(config.mastodon_url)}" rel="me noopener noreferrer" target="_blank">Follow on Mastodon &rarr;</a>
</div>
</section>`;

  return `<aside class="editorial-sidebar" aria-label="Archive sidebar">
${topicsPanel}
${categoriesPanel}
${colophonPanel}
</aside>`;
}

export function renderHome(
  env: Env,
  posts: PostRow[],
  page: number,
  totalPages: number,
  topTags: TagCount[] = [],
  totalPosts = posts.length,
  categories: CategoryCount[] = [],
  site: RenderSiteContext = {},
): Response {
  const config = site.config ?? DEFAULT_SITE_CONFIG;
  const theme = site.theme ?? DEFAULT_THEME_RECORD;
  const base = siteUrl(env);
  const canonical = page > 1 ? `${base}/?page=${page}` : `${base}/`;
  const description = config.description;

  const stripTags = topTags
    .filter((t) => t.slug !== 'trending')
    .slice(0, 8);
  const topicStrip = `<div class="topic-strip" role="navigation" aria-label="Topics">
<a class="topic-pill is-active" href="/">All</a>
${stripTags.map((t) => `<a class="topic-pill" href="/tags/${encodeURIComponent(t.slug)}">${escapeHtml(t.label)}</a>`).join('')}
</div>`;

  const latestDate = posts[0] ? formatShortDate(posts[0].published_at || posts[0].created_at) : '';
  const statsReadout = totalPosts > 0
    ? `<div class="masthead-stats" aria-label="Archive statistics">
<span>${totalPosts} ${totalPosts === 1 ? 'ARTICLE' : 'ARTICLES'}</span>
<span>&bull;</span>
<span>${topTags.length} ${topTags.length === 1 ? 'TOPIC' : 'TOPICS'}</span>
${latestDate ? `<span>&bull;</span><span>UPDATED ${escapeHtml(latestDate)}</span>` : ''}
</div>`
    : '';

  let heroHtml = '';
  let archivePosts = posts;
  if (posts.length > 0 && page === 1) {
    const lead = posts[0];
    const briefs = posts.slice(1, 4);
    archivePosts = posts.slice(4);
    const briefsPanel = briefs.length
      ? `<div class="hero-briefs" aria-label="Recent dispatches">
<p class="section-kicker">RECENT DISPATCHES</p>
<div class="briefs-list">
${briefs.map((post, idx) => renderBriefItem(post, idx)).join('')}
</div>
</div>`
      : '';
    heroHtml = `<section class="hero-broadsheet${briefs.length ? '' : ' single-col'}" aria-label="Featured articles">
${renderFeaturedLead(env, lead)}
${briefsPanel}
</section>`;
  }

  let archiveSectionHtml = '';
  if (posts.length === 0) {
    archiveSectionHtml = '<p class="empty-state">No published posts yet.</p>';
  } else {
    const feedContent = archivePosts.length
      ? `<p class="section-kicker archive-kicker">${page === 1 ? 'ARCHIVE' : `PAGE ${page}`}</p>
<ol class="post-feed">${archivePosts.map((post) => renderPostRow(env, post)).join('')}</ol>
${renderPager('/', page, totalPages)}`
      : renderPager('/', page, totalPages);

    archiveSectionHtml = `<div class="home-grid">
<div class="home-stream">
${feedContent || '<p class="empty-state">All recent dispatches are highlighted above.</p>'}
</div>
${renderHomeSidebar(topTags, categories, config)}
</div>`;
  }

  const body = `<main id="main" class="container-list">
<section class="masthead masthead-bar">
<div>
<h1 class="sr-only">${escapeHtml(config.site_name)}</h1>
<p class="masthead-tagline">${escapeHtml(config.tagline)}</p>
<p class="masthead-subtitle">${escapeHtml(config.subtitle)}</p>
</div>
${statsReadout}
</section>
${topicStrip}
${heroHtml}
${archiveSectionHtml}
</main>`;

  return shell(env, {
    title: page > 1 ? `${config.site_name} · page ${page}` : config.site_name,
    description,
    canonical,
    robots: 'index,follow',
    type: 'website',
    image: defaultImage(env),
    imageAlt: config.site_name,
    activeNav: 'writing',
    config,
    theme,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: config.site_name,
      description,
      url: `${base}/`,
      author: { '@type': 'Person', name: config.default_author },
    },
    body,
  });
}

export function renderTagIndex(
  env: Env,
  tags: TagCount[],
  totalPosts: number,
  site: RenderSiteContext = {},
): Response {
  const config = site.config ?? DEFAULT_SITE_CONFIG;
  const theme = site.theme ?? DEFAULT_THEME_RECORD;
  const base = siteUrl(env);
  const core = tags.slice(0, 6);

  const coreHtml = core.length
    ? `<section aria-labelledby="core-topics-heading">
<p id="core-topics-heading" class="section-kicker">CORE TOPICS</p>
<div id="core-topics-grid" class="core-topics-grid">
${core
  .map(
    (t) => `<a class="topic-card" href="/tags/${encodeURIComponent(t.slug)}" data-tag-slug="${escapeHtml(t.slug)}" data-tag-label="${escapeHtml(t.label)}">
<div class="topic-card-top">
<h2 class="topic-card-title">${escapeHtml(t.label)}</h2>
<span class="topic-count-badge">${t.count}</span>
</div>
<p class="topic-card-desc">${escapeHtml(t.description)}</p>
</a>`,
  )
  .join('')}
</div>
</section>`
    : '';

  const allTagsHtml = tags.length
    ? `<section class="all-tags-section" aria-labelledby="all-tags-heading">
<div class="all-tags-header">
<p id="all-tags-heading" class="section-kicker">ALL TAGS</p>
<div class="sort-toggle" role="group" aria-label="Sort tags">
<button type="button" class="sort-btn is-active" data-tag-sort="popular">Popular</button>
<button type="button" class="sort-btn" data-tag-sort="alpha">A-Z</button>
</div>
</div>
<div id="tag-cloud" class="tag-cloud">
${tags
  .map(
    (t) => `<a class="tag-cloud-pill" href="/tags/${encodeURIComponent(t.slug)}" data-tag-slug="${escapeHtml(t.slug)}" data-tag-label="${escapeHtml(t.label)}" data-tag-count="${t.count}"><span>${escapeHtml(t.slug)}</span><span class="tag-cloud-count">${t.count}</span></a>`,
  )
  .join('')}
</div>
</section>`
    : '<p class="empty-state">No tags yet.</p>';

  const body = `<main id="main" class="container-list">
<header class="tags-header">
<div>
<h1 class="page-h1">Topics &amp; Tags</h1>
<p class="page-subtitle">${totalPosts} ${totalPosts === 1 ? 'article' : 'articles'} across ${tags.length} normalized ${tags.length === 1 ? 'topic' : 'topics'}.</p>
</div>
<div class="filter-input-wrap">
<label class="sr-only" for="tag-filter">Filter tags</label>
<input id="tag-filter" class="filter-input" type="search" placeholder="Filter tags..." autocomplete="off">
</div>
</header>
${coreHtml}
${allTagsHtml}
</main>`;

  return shell(env, {
    title: `Topics & Tags · ${config.site_name}`,
    description: `${totalPosts} articles across ${tags.length} normalized topics on ${config.site_name}.`,
    canonical: `${base}/tags`,
    robots: 'index,follow',
    type: 'website',
    image: defaultImage(env),
    imageAlt: config.site_name,
    activeNav: 'tags',
    config,
    theme,
    body,
  });
}

export function renderTagPage(
  env: Env,
  slug: string,
  posts: PostRow[],
  page: number,
  totalPages: number,
  totalCount: number,
  relatedTags: { slug: string; label: string; count: number }[],
  site: RenderSiteContext = {},
): Response {
  const config = site.config ?? DEFAULT_SITE_CONFIG;
  const theme = site.theme ?? DEFAULT_THEME_RECORD;
  const base = siteUrl(env);
  const path = `/tags/${encodeURIComponent(slug)}`;
  const canonical = page > 1 ? `${base}${path}?page=${page}` : `${base}${path}`;
  const displayName = tagDisplayLabel(slug);
  const description = `Articles tagged ${displayName} (${slug}) on ${config.site_name}.`;

  const relatedStrip = relatedTags.length
    ? `<div class="related-tags-row related-tags-mobile" aria-label="Related tags">
<span class="related-tags-label">Related tags</span>
${relatedTags
  .map(
    (rt) => `<a class="tag-pill" href="/tags/${encodeURIComponent(rt.slug)}">${escapeHtml(rt.slug)}</a>`,
  )
  .join('')}
</div>`
    : '';

  const list = posts.length
    ? `<ol class="post-feed">${posts.map((post) => renderPostRow(env, post, slug)).join('')}</ol>`
    : '<p class="empty-state">No published articles for this tag yet.</p>';

  const relatedSidebarPanel = relatedTags.length
    ? `<section class="sidebar-panel" aria-labelledby="co-tags-heading">
<p id="co-tags-heading" class="section-kicker">CO-OCCURRING TAGS</p>
<ul class="category-list">
${relatedTags
  .map(
    (rt) => `<li>
<a class="category-row" href="/tags/${encodeURIComponent(rt.slug)}">
<span class="category-name">${escapeHtml(rt.slug)}</span>
<span class="topic-bar-count">${rt.count}</span>
</a>
</li>`,
  )
  .join('')}
</ul>
</section>`
    : '';

  const tagSidebar = `<aside class="editorial-sidebar" aria-label="Topic details">
<section class="sidebar-panel" aria-labelledby="topic-brief-heading">
<p id="topic-brief-heading" class="section-kicker">TOPIC BRIEF</p>
<p class="sidebar-topic-title">${escapeHtml(displayName)}</p>
<p class="sidebar-copy">${escapeHtml(tagDescription(slug))}</p>
<p class="meta-kicker" style="margin-top:0.75rem;">${totalCount} ${totalCount === 1 ? 'ARTICLE' : 'ARTICLES'} &bull; #${escapeHtml(slug)}</p>
<a class="sidebar-more-link" href="/tags">All topics &rarr;</a>
</section>
${relatedSidebarPanel}
<section class="sidebar-panel" aria-labelledby="tag-tools-heading">
<p id="tag-tools-heading" class="section-kicker">ARCHIVE TOOLS</p>
<div class="sidebar-actions">
<button type="button" class="btn-surface sidebar-btn" data-open-search>${SEARCH_SVG}<span>Search archive (Cmd+K)</span></button>
<a class="btn-surface sidebar-btn" href="/rss.xml">${RSS_SVG}<span>RSS Feed</span></a>
</div>
</section>
</aside>`;

  const body = `<main id="main" class="container-list">
<header class="tag-page-header">
<nav class="breadcrumb" aria-label="Breadcrumb">
<a href="/">Writing</a>
<span>/</span>
<a href="/tags">Tags</a>
</nav>
<div class="tag-title-row">
<h1 class="page-h1">${escapeHtml(displayName)}</h1>
<span class="tag-count-mono">${totalCount} ${totalCount === 1 ? 'article' : 'articles'}</span>
</div>
${relatedStrip}
</header>
<div class="home-grid">
<div class="home-stream">
${list}
${renderPager(path, page, totalPages)}
</div>
${tagSidebar}
</div>
</main>`;

  return shell(env, {
    title: `${displayName} · ${config.site_name}`,
    description,
    canonical,
    robots: 'index,follow',
    type: 'website',
    image: defaultImage(env),
    imageAlt: config.site_name,
    activeNav: 'tags',
    config,
    theme,
    body,
  });
}

export function renderFilter(
  env: Env,
  kind: 'Category' | 'Tag' | 'Trending',
  name: string,
  posts: PostRow[],
  page: number,
  totalPages: number,
  totalCount?: number,
  site: RenderSiteContext = {},
): Response {
  if (kind === 'Tag') {
    return renderTagPage(env, name, posts, page, totalPages, totalCount ?? posts.length, [], site);
  }
  const config = site.config ?? DEFAULT_SITE_CONFIG;
  const theme = site.theme ?? DEFAULT_THEME_RECORD;
  const base = siteUrl(env);
  const path = kind === 'Trending' ? '/trending' : `/category/${encodeURIComponent(name)}`;
  const canonical = page > 1 ? `${base}${path}?page=${page}` : `${base}${path}`;
  const heading = kind === 'Trending' ? 'Trending' : name;
  const description =
    kind === 'Trending'
      ? `Popular articles on ${config.site_name}.`
      : `Articles in ${name} on ${config.site_name}.`;
  const count = totalCount ?? posts.length;

  const list = posts.length
    ? `<ol class="post-feed">${posts.map((post) => renderPostRow(env, post, kind === 'Trending' ? 'trending' : undefined)).join('')}</ol>`
    : '<p class="empty-state">No published posts here yet.</p>';

  const body = `<main id="main" class="container-list">
<header class="tag-page-header">
<nav class="breadcrumb" aria-label="Breadcrumb">
<a href="/">Writing</a>
<span>/</span>
<span>${kind === 'Trending' ? 'Trending' : 'Category'}</span>
</nav>
<div class="tag-title-row">
<h1 class="page-h1">${escapeHtml(heading)}</h1>
<span class="tag-count-mono">${count} ${count === 1 ? 'article' : 'articles'}</span>
</div>
</header>
${list}
${renderPager(path, page, totalPages)}
</main>`;

  return shell(env, {
    title: `${heading} · ${config.site_name}`,
    description,
    canonical,
    robots: 'index,follow',
    type: 'website',
    image: defaultImage(env),
    imageAlt: config.site_name,
    activeNav: kind === 'Trending' ? 'trending' : 'writing',
    config,
    theme,
    body,
  });
}

function renderTocList(headings: TocHeading[], className: string): string {
  return headings
    .map((h) => {
      const sub = h.depth === 3 ? ' is-sub' : '';
      return `<li><a class="${className}${sub}" href="#${escapeHtml(h.id)}">${escapeHtml(h.text)}</a></li>`;
    })
    .join('');
}

export function renderPost(
  env: Env,
  post: PostRow,
  adjacent: { prev: Pick<PostRow, 'slug' | 'title'> | null; next: Pick<PostRow, 'slug' | 'title'> | null } = {
    prev: null,
    next: null,
  },
  related: PostRow[] = [],
  site: RenderSiteContext = {},
): Response {
  const config = site.config ?? DEFAULT_SITE_CONFIG;
  const theme = site.theme ?? DEFAULT_THEME_RECORD;
  if (isDraft(post)) return renderNotFound(env, site);
  const base = siteUrl(env);
  const canonical = `${base}${postPath(post.slug)}`;
  const description = oneLine(publicExcerpt(post)) || config.description;
  const image = postImage(env, post, config);
  const when = post.published_at || post.created_at;
  const published = toIso(when);
  const modified = toIso(post.updated_at) || published;
  const dateLabel = formatShortDate(when);
  const author = post.author?.trim() || config.default_author;
  const minutes = readingMinutes(post.content);
  const slopLabel = formatSlopRating(post.slop_rating);

  const canonicalTags = normalizeTagList(post.tags);
  const primaryTag = canonicalTags[0];
  const breadcrumbTrail = primaryTag
    ? `<span>/</span><a href="/tags/${encodeURIComponent(primaryTag)}">${escapeHtml(tagDisplayLabel(primaryTag))}</a>`
    : post.category
      ? `<span>/</span><a href="/category/${encodeURIComponent(post.category)}">${escapeHtml(post.category)}</a>`
      : '';

  const cover = pageImageSrc(base, coverSource(post));
  const figure = cover
    ? `<figure class="article-hero"><img src="${escapeHtml(cover)}" alt="${escapeHtml(image.alt)}" width="1200" height="675" decoding="async" fetchpriority="high"></figure>`
    : '';

  const { html: articleHtml, headings } = renderArticleMarkdown(post.content);
  const hasToc = headings.length >= 2;

  const mobileToc = hasToc
    ? `<details class="mobile-toc">
<summary><span>On this page</span>${CHEVRON_SVG}</summary>
<ul class="mobile-toc-list">
${renderTocList(headings, 'mobile-toc-link')}
</ul>
</details>`
    : '';

  const tocRail = hasToc
    ? `<aside class="toc-rail" aria-label="Table of contents">
<p class="toc-heading">ON THIS PAGE</p>
<ul class="toc-list">
${renderTocList(headings, 'toc-link')}
</ul>
<div class="toc-actions">
<button type="button" class="toc-action-btn" data-copy-link="${escapeHtml(canonical)}">${LINK_SVG}<span data-copy-label>Copy link</span></button>
<a class="toc-action-btn" href="/rss.xml">${RSS_SVG}<span>RSS</span></a>
</div>
</aside>`
    : '<div class="article-rail-spacer" aria-hidden="true"></div>';

  const leftRail = `<aside class="article-rail-left" aria-label="Article metadata">
<a class="rail-back-link" href="/">&larr; All writing</a>
<dl class="rail-meta-list">
<div class="rail-meta-item">
<dt>PUBLISHED</dt>
<dd><time datetime="${escapeHtml(published || '')}">${escapeHtml(dateLabel)}</time></dd>
</div>
<div class="rail-meta-item">
<dt>AUTHOR</dt>
<dd>${escapeHtml(author)}</dd>
</div>
<div class="rail-meta-item">
<dt>READ TIME</dt>
<dd>${minutes} MIN READ</dd>
</div>
${
  slopLabel
    ? `<div class="rail-meta-item">
<dt>STOP-SLOP SCORE</dt>
<dd><span class="slop-rating-badge">${escapeHtml(slopLabel)}</span></dd>
</div>`
    : ''
}
</dl>
<div class="rail-progress-box">
<div class="rail-progress-head">
<span>READING</span>
<span id="reading-progress-pct">0%</span>
</div>
<div class="rail-progress-track" aria-hidden="true"><span id="reading-progress-rail-bar" class="rail-progress-fill"></span></div>
</div>
<div class="toc-actions">
<button type="button" class="toc-action-btn" data-copy-link="${escapeHtml(canonical)}">${LINK_SVG}<span data-copy-label>Copy link</span></button>
<a class="toc-action-btn" href="${escapeHtml(config.mastodon_url)}" rel="me noopener noreferrer" target="_blank">Reply on Mastodon</a>
<a class="toc-action-btn" href="/rss.xml">${RSS_SVG}<span>RSS</span></a>
</div>
</aside>`;

  const prevNextHtml =
    adjacent.prev || adjacent.next
      ? `<nav class="post-nav" aria-label="Article navigation">
${
  adjacent.prev
    ? `<a class="post-nav-card" href="${postPath(adjacent.prev.slug)}"><span class="post-nav-dir">&larr; Previous Post</span><span class="post-nav-title">${escapeHtml(adjacent.prev.title)}</span></a>`
    : '<div></div>'
}
${
  adjacent.next
    ? `<a class="post-nav-card is-next" href="${postPath(adjacent.next.slug)}"><span class="post-nav-dir">Next Post &rarr;</span><span class="post-nav-title">${escapeHtml(adjacent.next.title)}</span></a>`
    : '<div></div>'
}
</nav>`
      : '';

  const relatedHtml = related.length
    ? `<section class="related-section" aria-labelledby="related-heading">
<p id="related-heading" class="section-kicker">RELATED WRITING</p>
<div class="related-grid">
${related
  .map((item) => {
    const itemWhen = item.published_at || item.created_at;
    return `<a class="related-card" href="${postPath(item.slug)}">
<h3 class="related-card-title">${escapeHtml(item.title)}</h3>
<p class="meta-kicker">${escapeHtml(formatShortDate(itemWhen))} &bull; ${readingMinutes(item.content)} MIN READ${renderRatingInline(item.slop_rating)}</p>
</a>`;
  })
  .join('')}
</div>
</section>`
    : '';

  const body = `<main id="main" class="container-article">
<div class="article-layout${hasToc ? ' has-toc' : ''}">
${leftRail}
<article class="article-column">
<header>
<nav class="breadcrumb" aria-label="Breadcrumb">
<a class="breadcrumb-accent" href="/">&larr; All writing</a>
${breadcrumbTrail}
</nav>
<h1 class="article-title">${escapeHtml(post.title)}</h1>
<p class="article-meta">
<time datetime="${escapeHtml(published || '')}">${escapeHtml(dateLabel)}</time>
<span>&bull;</span>
<span>${escapeHtml(author.toUpperCase())}</span>
<span>&bull;</span>
<span>${minutes} MIN READ</span>
${slopLabel ? `<span>&bull;</span><span class="slop-rating-badge" title="Stop-Slop writing rating (1-10)">${escapeHtml(slopLabel)}</span>` : ''}
</p>
${renderTagPills(post.tags)}
${mobileToc}
</header>
${figure}
<div id="article-content" class="prose">${articleHtml}</div>
<aside class="discussion-box" aria-label="Discussion">
<div class="discussion-text">
<strong>Thoughts or feedback on this article?</strong>
<span>Join the conversation or share this post directly.</span>
</div>
<div class="discussion-actions">
<a class="btn-surface" href="${escapeHtml(config.mastodon_url)}" rel="me noopener noreferrer" target="_blank">Reply on Mastodon</a>
<button type="button" class="btn-surface" data-copy-link="${escapeHtml(canonical)}">${LINK_SVG}<span data-copy-label>Copy link</span></button>
</div>
</aside>
${prevNextHtml}
${relatedHtml}
</article>
${tocRail}
</div>
</main>`;

  return shell(env, {
    title: `${post.title} · ${config.site_name}`,
    description,
    canonical,
    robots: 'index,follow',
    type: 'article',
    image: image.url,
    imageAlt: image.alt,
    published,
    modified,
    activeNav: 'writing',
    showProgress: true,
    config,
    theme,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description,
      image: image.url,
      datePublished: published,
      dateModified: modified,
      author: { '@type': 'Person', name: author },
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
      publisher: { '@type': 'Person', name: config.default_author },
    },
    body,
  });
}

export function renderNotFound(env: Env, site: RenderSiteContext = {}): Response {
  const config = site.config ?? DEFAULT_SITE_CONFIG;
  const theme = site.theme ?? DEFAULT_THEME_RECORD;
  const body = `<main id="main" class="container-list">
<h1 class="page-h1">Not found</h1>
<p class="page-subtitle">That page is not on this blog.</p>
<p class="breadcrumb" style="margin-top: 1.5rem;"><a class="breadcrumb-accent" href="/">&larr; All writing</a></p>
</main>`;
  return shell(env, {
    title: `Not found · ${config.site_name}`,
    description: 'That page is not on this blog.',
    canonical: null,
    robots: 'noindex',
    type: 'website',
    image: defaultImage(env),
    imageAlt: config.site_name,
    activeNav: null,
    config,
    theme,
    body,
  });
}
