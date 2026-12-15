import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import { streamText } from 'hono/streaming';
import Papa from 'papaparse';
import { login, logout, readAccess, requireWriter, verify } from './auth';
import { getSiteConfig, updateSiteConfig } from './config';
import { robotsTxt, rssXml, sitemapXml } from './feeds';
import { HttpError, isReservedSlug, jsonError, postPath, siteUrl } from './http';
import { handleMcpGet, handleMcpPost } from './mcp';
import { serveMedia, storeFile, storeImage, decodeBase64Image } from './media';
import {
  countPublicPosts,
  createPost,
  deletePost,
  getAdjacentPosts,
  getCategoryCounts,
  getPostBySlug,
  getRelatedPosts,
  getRelatedTagsForTag,
  getTagCounts,
  isDraft,
  listPosts,
  listPublicForFeed,
  listSearchIndex,
  rateUnratedPostsBatch,
  serializePost,
  setPostRating,
  updatePost,
} from './posts';
import {
  renderFilter,
  renderHome,
  renderNotFound,
  renderPost,
  renderTagIndex,
  renderTagPage,
  type RenderSiteContext,
} from './render';
import { parseManualRating, ratePostWithAI, scoreWithStopSlopHeuristic } from './slop';
import { normalizeTagSlug, normalizeTagsString } from './tags';
import {
  assignThemeToBlog,
  createTheme,
  deleteTheme,
  getActiveTheme,
  listThemes,
  updateTheme,
} from './themes';

interface CsvPost {
  slug?: string;
  title?: string;
  content?: string;
  tags?: string;
  category?: string;
  image_url?: string;
}

type AppContext = Context<{ Bindings: Env }>;

const app = new Hono<{ Bindings: Env }>();

app.use('*', async (c, next) => {
  if (c.req.method === 'GET' || c.req.method === 'HEAD') {
    const url = new URL(c.req.url);
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      url.pathname = url.pathname.replace(/\/+$/, '');
      return c.redirect(url.toString(), 301);
    }
  }
  await next();
});

app.use('/api/*', cors());
app.use('/api/*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Robots-Tag', 'noindex');
  c.header('Cache-Control', 'no-store');
});

app.onError((err, c) => {
  console.error(JSON.stringify({
    message: 'request failed',
    path: c.req.path,
    error: err instanceof Error ? err.message : String(err),
  }));
  if (c.req.path.startsWith('/api/') || c.req.path.startsWith('/media/')) {
    return c.json({ error: 'Internal server error' }, 500);
  }
  return c.text('Something went wrong.', 500);
});

function positiveInt(value: string | undefined, fallback: number, max: number): number {
  const parsed = Number.parseInt(value || '', 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

async function readBody(c: AppContext): Promise<{ fields: Record<string, unknown>; file: File | null }> {
  const length = Number(c.req.header('content-length') || 0);
  if (length > 8 * 1024 * 1024) throw new HttpError('Request body is too large', 413);
  const type = c.req.header('content-type') || '';
  if (type.includes('multipart/form-data')) {
    const form = await c.req.parseBody();
    const fields: Record<string, unknown> = {};
    let file: File | null = null;
    for (const [key, value] of Object.entries(form)) {
      if (value instanceof File) {
        if (key === 'cover_image' || key === 'file') file = value;
      } else {
        fields[key] = value;
      }
    }
    return { fields, file };
  }
  if (type.includes('application/json') || type === '') {
    let json: unknown;
    try {
      json = await c.req.json();
    } catch {
      throw new HttpError('Request body must be a JSON object or multipart form', 400);
    }
    if (!json || typeof json !== 'object' || Array.isArray(json)) {
      throw new HttpError('Request body must be a JSON object', 400);
    }
    return { fields: json as Record<string, unknown>, file: null };
  }
  throw new HttpError('Content-Type must be application/json or multipart/form-data', 415);
}

async function loadSiteContext(env: Env): Promise<Required<RenderSiteContext>> {
  const config = await getSiteConfig(env);
  const theme = await getActiveTheme(env, config.active_theme_slug);
  return { config, theme };
}

app.use('/mcp', cors());
app.get('/mcp', (c) => handleMcpGet(c));
app.post('/mcp', (c) => handleMcpPost(c));

app.post('/api/admin/login', (c) => login(c));
app.post('/api/admin/logout', (c) => logout(c));
app.get('/api/admin/verify', (c) => verify(c));

app.get('/api/admin/site-config', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  return c.json({ config: await getSiteConfig(c.env) });
});

async function updateSiteConfigHandler(c: AppContext): Promise<Response> {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    const { fields } = await readBody(c);
    const config = await updateSiteConfig(c.env, fields);
    return c.json({ config });
  } catch (error) {
    return jsonError(error);
  }
}

app.put('/api/admin/site-config', (c) => updateSiteConfigHandler(c));
app.patch('/api/admin/site-config', (c) => updateSiteConfigHandler(c));

app.get('/api/admin/themes', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  const [themes, config] = await Promise.all([listThemes(c.env), getSiteConfig(c.env)]);
  return c.json({ active_theme_slug: config.active_theme_slug, themes });
});

app.post('/api/admin/themes', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    const { fields } = await readBody(c);
    const theme = await createTheme(c.env, fields);
    return c.json({ theme }, 201);
  } catch (error) {
    return jsonError(error);
  }
});

async function updateThemeHandler(c: AppContext): Promise<Response> {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    const slug = c.req.param('slug');
    if (!slug) return c.json({ error: 'Not found' }, 404);
    const { fields } = await readBody(c);
    const theme = await updateTheme(c.env, slug, fields);
    return c.json({ theme });
  } catch (error) {
    return jsonError(error);
  }
}

app.put('/api/admin/themes/:slug', (c) => updateThemeHandler(c));
app.patch('/api/admin/themes/:slug', (c) => updateThemeHandler(c));

app.delete('/api/admin/themes/:slug', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    const slug = c.req.param('slug');
    if (!slug) return c.json({ error: 'Not found' }, 404);
    await deleteTheme(c.env, slug);
    return c.json({ success: true });
  } catch (error) {
    return jsonError(error);
  }
});

app.post('/api/admin/themes/:slug/assign', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    const slug = c.req.param('slug');
    if (!slug) return c.json({ error: 'Not found' }, 404);
    const theme = await assignThemeToBlog(c.env, slug);
    const config = await getSiteConfig(c.env);
    return c.json({ active_theme_slug: config.active_theme_slug, theme, config });
  } catch (error) {
    return jsonError(error);
  }
});

app.post('/api/posts/:slug/rate', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    const slug = c.req.param('slug');
    if (!slug) return c.json({ error: 'Not found' }, 404);
    const post = await getPostBySlug(c.env, slug);
    if (!post) return c.json({ error: 'Post not found' }, 404);
    const { fields } = await readBody(c);
    const hasManual =
      fields.mode === 'manual' ||
      (fields.slop_rating !== undefined && fields.slop_rating !== null && fields.slop_rating !== '') ||
      (fields.rating !== undefined && fields.rating !== null && fields.rating !== '');
    if (hasManual) {
      const ratingVal = fields.slop_rating ?? fields.rating;
      const parsed = parseManualRating(ratingVal, fields.slop_breakdown ?? fields.notes);
      const updated = await setPostRating(c.env, slug, parsed.rating, parsed.breakdown);
      return c.json(serializePost(updated, siteUrl(c.env)));
    }
    if (fields.mode === 'heuristic') {
      const breakdown = scoreWithStopSlopHeuristic(post.title, post.content);
      const updated = await setPostRating(c.env, slug, breakdown.rating, JSON.stringify(breakdown));
      return c.json(serializePost(updated, siteUrl(c.env)));
    }
    const breakdown = await ratePostWithAI(c.env, post.title, post.content);
    const updated = await setPostRating(c.env, slug, breakdown.rating, JSON.stringify(breakdown));
    return c.json(serializePost(updated, siteUrl(c.env)));
  } catch (error) {
    return jsonError(error);
  }
});

app.post('/api/admin/slop/evaluate', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    const { fields } = await readBody(c);
    const title = typeof fields.title === 'string' ? fields.title.trim().slice(0, 300) : '';
    const rawContent = fields.content_md !== undefined ? fields.content_md : fields.content;
    const content = typeof rawContent === 'string' ? rawContent : '';
    if (!title && !content.trim()) {
      return c.json({ error: 'title or content is required' }, 400);
    }
    const mode = fields.mode === 'heuristic' ? 'heuristic' : 'ai';
    const breakdown =
      mode === 'heuristic'
        ? scoreWithStopSlopHeuristic(title || 'Untitled', content)
        : await ratePostWithAI(c.env, title || 'Untitled', content);
    return c.json({ breakdown });
  } catch (error) {
    return jsonError(error);
  }
});

app.post('/api/admin/posts/rate-all', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    let limit = 15;
    let force = false;
    let onlyNonAi = false;
    let offset = 0;
    let mode: 'ai' | 'heuristic' = 'ai';
    const type = c.req.header('content-type') || '';
    if (type.includes('application/json')) {
      const { fields } = await readBody(c);
      if (fields.limit !== undefined) limit = Number(fields.limit) || 15;
      if (fields.force !== undefined) force = Boolean(fields.force);
      if (fields.onlyNonAi !== undefined) onlyNonAi = Boolean(fields.onlyNonAi);
      if (fields.offset !== undefined) offset = Math.max(0, Number(fields.offset) || 0);
      if (fields.mode === 'heuristic') mode = 'heuristic';
    }
    const result = await rateUnratedPostsBatch(c.env, { limit, force, onlyNonAi, offset, mode });
    return c.json(result);
  } catch (error) {
    return jsonError(error);
  }
});

app.post('/api/posts/import', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    const formData = await c.req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) return c.json({ error: 'No CSV file provided' }, 400);

    const parsed = Papa.parse<CsvPost>(await file.text(), {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim().toLowerCase(),
    });
    if (parsed.errors.length > 0) {
      return c.json({ error: 'CSV parsing errors', details: parsed.errors }, 400);
    }
    if (parsed.data.length === 0) return c.json({ error: 'No valid posts found in CSV' }, 400);

    let processed = 0;
    const chunkSize = 50;
    const reservedRows = parsed.data
      .map((post) => (post.slug || '').trim().toLowerCase())
      .filter((slug) => isReservedSlug(slug));
    if (reservedRows.length > 0) {
      return c.json({
        error: 'CSV contains slugs reserved for site routes: ' + [...new Set(reservedRows)].join(', '),
        field: 'slug',
      }, 400);
    }
    for (let i = 0; i < parsed.data.length; i += chunkSize) {
      const statements: D1PreparedStatement[] = [];
      for (const post of parsed.data.slice(i, i + chunkSize)) {
        if (!post.slug?.trim() || !post.title?.trim() || !post.content) continue;
        const image = post.image_url?.trim() || null;
        const normalizedTags = normalizeTagsString(post.tags);
        statements.push(c.env.DB.prepare(`
          INSERT INTO posts (
            slug, title, content, tags, category, image_url, cover_image_url,
            author, draft, published_at, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Manivannan Gajendran', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          ON CONFLICT(slug) DO UPDATE SET
            title = excluded.title,
            content = excluded.content,
            tags = excluded.tags,
            category = excluded.category,
            image_url = excluded.image_url,
            cover_image_url = CASE
              WHEN excluded.image_url IS NOT NULL AND excluded.image_url != '' THEN excluded.image_url
              ELSE posts.cover_image_url
            END,
            updated_at = CURRENT_TIMESTAMP
        `).bind(
          post.slug.trim(),
          post.title.trim(),
          post.content,
          normalizedTags,
          post.category || null,
          image,
          image,
        ));
      }
      if (statements.length) {
        await c.env.DB.batch(statements);
        processed += statements.length;
      }
    }

    return c.json({
      success: true,
      message: 'Import completed',
      stats: { total: parsed.data.length, processed },
    });
  } catch (error) {
    console.error(JSON.stringify({
      message: 'import failed',
      error: error instanceof Error ? error.message : String(error),
    }));
    return c.json({ error: 'Import failed' }, 500);
  }
});

app.get('/api/posts/export', async (c) => {
  const access = await readAccess(c);
  if (access instanceof Response) return access;
  try {
    const where = access === 'privileged' ? '' : ' WHERE draft = 0';
    const result = await c.env.DB.prepare(`
      SELECT slug, title, content, tags, category, image_url, created_at, updated_at
      FROM posts${where}
      ORDER BY datetime(COALESCE(published_at, created_at)) DESC
    `).raw({ columnNames: true });

    c.header('Content-Type', 'text/csv; charset=utf-8');
    c.header('Content-Disposition', 'attachment; filename="posts-export.csv"');
    if (!result || result.length === 0) {
      return c.body('slug,title,content,tags,category,image_url,created_at,updated_at\n');
    }
    const columns = result[0] as string[];
    const rows = result.slice(1);
    return streamText(c, async (stream) => {
      await stream.writeln(columns.join(','));
      for (const row of rows) {
        const csvRow = (row as (string | number | null)[]).map((value) => {
          if (value === null || value === undefined) return '';
          const stringValue = String(value);
          if (/[",\n]/.test(stringValue)) return `"${stringValue.replace(/"/g, '""')}"`;
          return stringValue;
        }).join(',');
        await stream.writeln(csvRow);
      }
    });
  } catch (error) {
    console.error(JSON.stringify({
      message: 'export failed',
      error: error instanceof Error ? error.message : String(error),
    }));
    return c.json({ error: 'Export failed' }, 500);
  }
});

app.get('/api/posts', async (c) => {
  const access = await readAccess(c);
  if (access instanceof Response) return access;
  try {
    const page = positiveInt(c.req.query('page'), 1, 100000);
    const limit = positiveInt(c.req.query('limit'), 10, 100);
    const category = c.req.query('category') || undefined;
    const tag = c.req.query('tag') || undefined;
    const { posts, total } = await listPosts(c.env, {
      page,
      limit,
      category,
      tag,
      includeDrafts: access === 'privileged',
    });
    const totalPages = Math.ceil(total / limit);
    const base = siteUrl(c.env);
    return c.json({
      posts: posts.map((post) => serializePost(post, base)),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
});

app.get('/api/categories', async (c) => {
  const access = await readAccess(c);
  if (access instanceof Response) return access;
  const where = access === 'privileged' ? '' : ' AND draft = 0';
  const result = await c.env.DB.prepare(`
    SELECT category, COUNT(*) AS count
    FROM posts
    WHERE category IS NOT NULL AND category != ''${where}
    GROUP BY category
    ORDER BY count DESC
  `).all<{ category: string; count: number }>();
  return c.json({ categories: result.results });
});

app.get('/api/tags', async (c) => {
  const access = await readAccess(c);
  if (access instanceof Response) return access;
  const tags = await getTagCounts(c.env, access === 'privileged');
  return c.json({ tags });
});

app.get('/api/posts/:slug', async (c) => {
  const access = await readAccess(c);
  if (access instanceof Response) return access;
  const post = await getPostBySlug(c.env, c.req.param('slug'));
  if (!post || (isDraft(post) && access !== 'privileged')) {
    return c.json({ error: 'Post not found' }, 404);
  }
  return c.json(serializePost(post, siteUrl(c.env)));
});

app.post('/api/posts', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    const { fields, file } = await readBody(c);
    const post = await createPost(c.env, fields, file);
    return c.json(serializePost(post, siteUrl(c.env)), 201);
  } catch (error) {
    return jsonError(error);
  }
});

async function updateHandler(c: AppContext): Promise<Response> {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    const slug = c.req.param('slug');
    if (!slug) return c.json({ error: 'Not found' }, 404);
    const { fields, file } = await readBody(c);
    const post = await updatePost(c.env, slug, fields, file);
    return c.json(serializePost(post, siteUrl(c.env)));
  } catch (error) {
    return jsonError(error);
  }
}

app.put('/api/posts/:slug', (c) => updateHandler(c));
app.patch('/api/posts/:slug', (c) => updateHandler(c));

app.delete('/api/posts/:slug', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    await deletePost(c.env, c.req.param('slug'));
    return c.json({ success: true, message: 'Post deleted successfully' });
  } catch (error) {
    return jsonError(error);
  }
});

app.post('/api/media', async (c) => {
  const denied = await requireWriter(c);
  if (denied) return denied;
  try {
    const { fields, file } = await readBody(c);
    const stored = file && file.size > 0
      ? await storeFile(c.env, file)
      : typeof fields.cover_image_base64 === 'string'
        ? await storeImage(c.env, decodeBase64Image(fields.cover_image_base64))
        : null;
    if (!stored) throw new HttpError('Send a cover_image file or cover_image_base64', 400);
    const base = siteUrl(c.env);
    return c.json({
      key: stored.key,
      path: stored.path,
      url: `${base}${stored.path}`,
      content_type: stored.contentType,
    }, 201);
  } catch (error) {
    return jsonError(error);
  }
});

app.get('/api/health', (c) => c.json({ status: 'healthy', timestamp: new Date().toISOString() }));

app.get('/sitemap.xml', async (c) => {
  const posts = await listPublicForFeed(c.env);
  return c.body(sitemapXml(c.env, posts), 200, {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
  });
});

app.get('/robots.txt', (c) => c.body(robotsTxt(c.env), 200, {
  'Content-Type': 'text/plain; charset=utf-8',
  'Cache-Control': 'public, max-age=300',
}));

app.get('/rss.xml', async (c) => {
  const [posts, config] = await Promise.all([
    listPublicForFeed(c.env, 50),
    getSiteConfig(c.env),
  ]);
  return c.body(rssXml(c.env, posts, config), 200, {
    'Content-Type': 'application/rss+xml; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
  });
});

app.get('/media/*', (c) => serveMedia(c.env, decodeURIComponent(c.req.path.slice('/media/'.length))));

// Old post prefixes (/blog, /posts, /post) permanently redirect to the canonical
// root URL /<slug>. The query string is kept so tracking parameters survive.
function redirectToPost(url: string, slug: string): Response {
  const incoming = new URL(url);
  const target = new URL(postPath(slug), incoming);
  target.search = incoming.search;
  return Response.redirect(target.toString(), 301);
}

app.get('/posts/:slug', (c) => redirectToPost(c.req.url, c.req.param('slug')));
app.get('/post/:slug', (c) => redirectToPost(c.req.url, c.req.param('slug')));
app.get('/blog/:slug', (c) => redirectToPost(c.req.url, c.req.param('slug')));
app.get('/blog', (c) => {
  const incoming = new URL(c.req.url);
  const target = new URL('/', incoming);
  target.search = incoming.search;
  return c.redirect(target.toString(), 301);
});

app.get('/search-index.json', async (c) => {
  const posts = await listSearchIndex(c.env);
  return c.json({ posts }, 200, {
    'Cache-Control': 'public, max-age=60',
  });
});

app.get('/', async (c) => {
  const page = positiveInt(c.req.query('page'), 1, 100000);
  const site = await loadSiteContext(c.env);
  const limit = site.config.posts_per_page;
  const [{ posts, total }, topTags, categories] = await Promise.all([
    listPosts(c.env, { page, limit, includeDrafts: false }),
    getTagCounts(c.env, false),
    getCategoryCounts(c.env, 8),
  ]);
  return renderHome(c.env, posts, page, Math.max(1, Math.ceil(total / limit)), topTags, total, categories, site);
});

app.get('/category/:name', async (c) => {
  const name = c.req.param('name');
  const page = positiveInt(c.req.query('page'), 1, 100000);
  const site = await loadSiteContext(c.env);
  const limit = site.config.posts_per_page;
  const { posts, total } = await listPosts(c.env, { page, limit, category: name, includeDrafts: false });
  return renderFilter(c.env, 'Category', name, posts, page, Math.max(1, Math.ceil(total / limit)), total, site);
});

app.get('/tags', async (c) => {
  const [tags, totalPosts, site] = await Promise.all([
    getTagCounts(c.env, false),
    countPublicPosts(c.env),
    loadSiteContext(c.env),
  ]);
  return renderTagIndex(c.env, tags, totalPosts, site);
});

// Posts the author marks as popular carry the `trending` tag; they are listed at /trending.
app.get('/trending', async (c) => {
  const page = positiveInt(c.req.query('page'), 1, 100000);
  const site = await loadSiteContext(c.env);
  const limit = site.config.posts_per_page;
  const { posts, total } = await listPosts(c.env, { page, limit, tag: 'trending', includeDrafts: false });
  return renderFilter(c.env, 'Trending', 'trending', posts, page, Math.max(1, Math.ceil(total / limit)), total, site);
});

app.get('/tags/:name', async (c) => {
  const rawName = c.req.param('name');
  const canonical = normalizeTagSlug(rawName);
  const site = await loadSiteContext(c.env);
  if (!canonical) return renderNotFound(c.env, site);
  if (canonical === 'trending') {
    return c.redirect(new URL('/trending', c.req.url).toString(), 301);
  }
  if (rawName !== canonical) {
    const target = new URL(c.req.url);
    target.pathname = `/tags/${encodeURIComponent(canonical)}`;
    return c.redirect(target.toString(), 301);
  }
  const page = positiveInt(c.req.query('page'), 1, 100000);
  const limit = site.config.posts_per_page;
  const [{ posts, total }, relatedTags] = await Promise.all([
    listPosts(c.env, { page, limit, tag: canonical, includeDrafts: false }),
    getRelatedTagsForTag(c.env, canonical),
  ]);
  return renderTagPage(c.env, canonical, posts, page, Math.max(1, Math.ceil(total / limit)), total, relatedTags, site);
});

async function adminShell(c: { req: { url: string }; env: Env }): Promise<Response> {
  const url = new URL(c.req.url);
  url.pathname = '/index.html';
  return c.env.ASSETS.fetch(new Request(url.toString(), { method: 'GET' }));
}

app.get('/admin', (c) => adminShell(c));
app.get('/admin/*', (c) => adminShell(c));
app.get('/adminauthor', (c) => adminShell(c));
app.get('/adminauthor/*', (c) => adminShell(c));

// Canonical public post URL: /<slug>. Registered after every other top-level
// route and before the static-asset fallback, so real routes and asset files win.
// The pattern only matches valid slug shapes (lowercase letters, digits, hyphens),
// so paths with dots such as /index.html fall through to the asset handler.
// Unknown and draft slugs get the real 404 page, never the admin SPA shell.
app.get('/:slug{[a-z0-9]+(?:-[a-z0-9]+)*}', async (c) => {
  const [post, site] = await Promise.all([
    getPostBySlug(c.env, c.req.param('slug')),
    loadSiteContext(c.env),
  ]);
  if (!post || isDraft(post)) return renderNotFound(c.env, site);
  const [adjacent, related] = await Promise.all([
    getAdjacentPosts(c.env, post),
    getRelatedPosts(c.env, post, 3),
  ]);
  return renderPost(c.env, post, adjacent, related, site);
});

app.all('*', async (c) => {
  if (c.req.path.startsWith('/api/')) return c.json({ error: 'Not found' }, 404);
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
    return c.json({ error: 'Not found' }, 404);
  }
  const asset = await c.env.ASSETS.fetch(c.req.raw);
  const contentType = asset.headers.get('content-type') || '';
  const path = c.req.path;
  const wantsAsset = path.includes('.') || path.startsWith('/assets/');
  if (wantsAsset && contentType.includes('text/html')) return renderNotFound(c.env, await loadSiteContext(c.env));
  if (!wantsAsset) return renderNotFound(c.env, await loadSiteContext(c.env));
  return asset;
});

export default app;
