import { applyD1Migrations, type D1Migration } from 'cloudflare:test';
import { env, exports } from 'cloudflare:workers';
import { beforeAll, describe, expect, it } from 'vitest';

const BASE = 'https://blog.manig.dev';
const TOKEN = 'test-blog-token';
const PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const LEGACY_STATEMENTS = [
  `CREATE TABLE posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    tags TEXT,
    category TEXT,
    image_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  'CREATE INDEX idx_posts_slug ON posts(slug)',
  'CREATE INDEX idx_posts_category ON posts(category)',
  'CREATE INDEX idx_posts_created_at ON posts(created_at DESC)',
];

function workerEnv(): Env & { TEST_MIGRATIONS: D1Migration[] } {
  return env as Env & { TEST_MIGRATIONS: D1Migration[] };
}

async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type') && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  return exports.default.fetch(new Request(`${BASE}${path}`, { ...init, headers, redirect: 'manual' }));
}

beforeAll(async () => {
  for (const statement of LEGACY_STATEMENTS) {
    await env.DB.prepare(statement).run();
  }
  await env.DB.prepare(`
    INSERT INTO posts (slug, title, content, tags, category, image_url, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    'legacy-post',
    'Legacy Post',
    'Hello legacy body',
    'notes',
    'Notes',
    'https://example.com/a.jpg',
    '2024-01-02 03:04:05',
    '2024-01-02 03:04:05',
  ).run();
  await applyD1Migrations(env.DB, workerEnv().TEST_MIGRATIONS);
});

describe('schema migration', () => {
  it('keeps the legacy row and backfills cover, author, and published_at', async () => {
    const row = await env.DB.prepare('SELECT * FROM posts WHERE slug = ?').bind('legacy-post').first<{
      content: string;
      cover_image_url: string;
      author: string;
      draft: number;
      published_at: string;
    }>();
    expect(row?.content).toBe('Hello legacy body');
    expect(row?.cover_image_url).toBe('https://example.com/a.jpg');
    expect(row?.author).toBe('Manivannan Gajendran');
    expect(Number(row?.draft)).toBe(0);
    expect(row?.published_at).toContain('2024-01-02');
  });
});

describe('public HTML', () => {
  it('server-renders post meta tags and the body', async () => {
    const created = await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({
        title: 'Hello SEO',
        slug: 'hello-seo',
        excerpt: 'A short excerpt for search.',
        content_md: 'Crawlers can read this sentence.\n\n<script>alert(1)</script>\n\n[click](javascript:alert(1))',
        tags: ['workers', 'seo'],
        author: 'Manivannan Gajendran',
      }),
    });
    expect(created.status).toBe(201);

    const response = await api('/hello-seo');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    const html = await response.text();
    expect(html).toContain('<title>Hello SEO · ManiG Blog</title>');
    expect(html).toContain('name="description" content="A short excerpt for search."');
    expect(html).toContain('rel="canonical" href="https://blog.manig.dev/hello-seo"');
    expect(html).toContain('property="og:title" content="Hello SEO · ManiG Blog"');
    expect(html).toContain('property="og:description" content="A short excerpt for search."');
    expect(html).toContain('property="og:image" content="https://blog.manig.dev/og-default.png"');
    expect(html).toContain('property="og:url" content="https://blog.manig.dev/hello-seo"');
    expect(html).toContain('property="og:type" content="article"');
    expect(html).toContain('property="article:published_time"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('name="twitter:title" content="Hello SEO · ManiG Blog"');
    expect(html).toContain('name="twitter:description" content="A short excerpt for search."');
    expect(html).toContain('name="twitter:image" content="https://blog.manig.dev/og-default.png"');
    expect(html).toContain('"@type":"BlogPosting"');
    expect(html).toContain('"headline":"Hello SEO"');
    expect(html).toContain('"description":"A short excerpt for search."');
    expect(html).toContain('"image":"https://blog.manig.dev/og-default.png"');
    expect(html).toContain('"datePublished"');
    expect(html).toContain('"dateModified"');
    expect(html).toContain('"@type":"Person"');
    expect(html).toContain('"name":"Manivannan Gajendran"');
    expect(html).toContain('"mainEntityOfPage"');
    expect(html).toContain('"publisher"');
    expect(html).toContain('Crawlers can read this sentence.');
    expect(html).toContain('rel="alternate" type="application/rss+xml"');
    expect(html).not.toContain('alert(1)');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('Microblog');
  });

  it('renders the home page on the server and hides drafts', async () => {
    await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({
        title: 'Secret Draft Title',
        slug: 'secret-draft',
        content_md: 'This draft must stay private.',
        draft: true,
      }),
    });

    const home = await api('/');
    expect(home.status).toBe(200);
    const html = await home.text();
    expect(html).toContain('<title>ManiG Blog</title>');
    expect(html).toContain('href="/hello-seo"');
    expect(html).toContain('Hello SEO');
    expect(html).toContain('href="/legacy-post"');
    expect(html).not.toContain('Secret Draft Title');
    expect(html).not.toContain('Microblog');

    const draftPage = await api('/secret-draft');
    expect(draftPage.status).toBe(404);
    expect(await draftPage.text()).toContain('Not found');

    const missing = await api('/does-not-exist');
    expect(missing.status).toBe(404);

    const list = await api('/api/posts') as Response;
    expect(list.status).toBe(200);
    const body = await list.json() as { posts: { slug: string }[] };
    const slugs = body.posts.map((post) => post.slug);
    expect(slugs).toContain('hello-seo');
    expect(slugs).not.toContain('secret-draft');

    const hidden = await api('/api/posts/secret-draft');
    expect(hidden.status).toBe(404);

    const visibleToBot = await api('/api/posts/secret-draft', {
      headers: { Authorization: `Bearer ${TOKEN}` },
    });
    expect(visibleToBot.status).toBe(200);
  });

  it('redirects the old post routes', async () => {
    const plural = await api('/posts/hello-seo');
    expect(plural.status).toBe(301);
    expect(plural.headers.get('location')).toBe(`${BASE}/hello-seo`);

    const singular = await api('/post/hello-seo');
    expect(singular.status).toBe(301);
    expect(singular.headers.get('location')).toBe(`${BASE}/hello-seo`);
  });
});

describe('feeds', () => {
  it('serves sitemap, robots, and rss', async () => {
    const sitemap = await api('/sitemap.xml');
    expect(sitemap.status).toBe(200);
    expect(sitemap.headers.get('content-type')).toContain('application/xml');
    const sitemapBody = await sitemap.text();
    expect(sitemapBody).toContain('<loc>https://blog.manig.dev/</loc>');
    expect(sitemapBody).toContain('<loc>https://blog.manig.dev/hello-seo</loc>');
    expect(sitemapBody).toContain('<lastmod>');
    expect(sitemapBody).not.toContain('secret-draft');

    const robots = await api('/robots.txt');
    expect(robots.status).toBe(200);
    expect(robots.headers.get('content-type')).toContain('text/plain');
    const robotsBody = await robots.text();
    expect(robotsBody).toContain('Allow: /');
    expect(robotsBody).toContain('Disallow: /admin');
    expect(robotsBody).toContain('Disallow: /api');
    expect(robotsBody).toContain('Sitemap: https://blog.manig.dev/sitemap.xml');

    const rss = await api('/rss.xml');
    expect(rss.status).toBe(200);
    expect(rss.headers.get('content-type')).toContain('application/rss+xml');
    const rssBody = await rss.text();
    expect(rssBody).toContain('<rss version="2.0">');
    expect(rssBody).toContain('<link>https://blog.manig.dev/hello-seo</link>');
    expect(rssBody).not.toContain('secret-draft');
  });
});

describe('machine API', () => {
  it('rejects missing and invalid tokens, then creates a post', async () => {
    const missing = await api('/api/posts', {
      method: 'POST',
      body: JSON.stringify({ title: 'Nope', content_md: 'No token' }),
    });
    expect(missing.status).toBe(401);

    const invalid = await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: 'Bearer wrong-token' },
      body: JSON.stringify({ title: 'Nope', content_md: 'Bad token' }),
    });
    expect(invalid.status).toBe(401);

    const created = await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({
        title: 'Token Created',
        content_md: 'Created by the bot.',
        content: 'ignored because content_md wins',
      }),
    });
    expect(created.status).toBe(201);
    const body = await created.json() as {
      id: number;
      slug: string;
      url: string;
      draft: boolean;
      cover_image_url: string | null;
      content: string;
    };
    expect(body.id).toBeGreaterThan(0);
    expect(body.slug).toBe('token-created');
    expect(body.url).toBe(`${BASE}/token-created`);
    expect(body.draft).toBe(false);
    expect(body.cover_image_url).toBeNull();
    expect(body.content).toBe('Created by the bot.');

    const conflict = await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ title: 'Token Created', slug: 'token-created', content_md: 'Again' }),
    });
    expect(conflict.status).toBe(409);
  });

  it('stores a base64 cover in R2 and serves it from /media', async () => {
    const created = await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({
        title: 'With Cover',
        slug: 'with-cover',
        content_md: 'A post with a cover image.',
        cover_alt: 'A tiny red square',
        cover_image_base64: PNG_BASE64,
      }),
    });
    expect(created.status).toBe(201);
    const body = await created.json() as { cover_image_url: string; url: string };
    expect(body.cover_image_url).toMatch(/^https:\/\/blog\.manig\.dev\/media\/covers\/[0-9a-f-]+\.png$/);
    expect(body.url).toBe(`${BASE}/with-cover`);

    const mediaPath = new URL(body.cover_image_url).pathname;
    const media = await api(mediaPath);
    expect(media.status).toBe(200);
    expect(media.headers.get('content-type')).toContain('image/png');
    expect(media.headers.get('cache-control')).toContain('public, max-age=31536000, immutable');
    const bytes = new Uint8Array(await media.arrayBuffer());
    expect(Array.from(bytes.slice(0, 8))).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    const page = await api('/with-cover');
    const html = await page.text();
    expect(html).toContain(`property="og:image" content="${body.cover_image_url}"`);
    expect(html).toContain(`src="${new URL(body.cover_image_url).pathname}"`);
    expect(html).toContain('alt="A tiny red square"');
    expect(html).toContain('A post with a cover image.');
  });

  it('accepts a data URL and multipart upload, and blocks private cover URLs', async () => {
    const dataUrl = await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({
        title: 'Data URL Cover',
        content_md: 'Stored from a data URL.',
        cover_image_base64: `data:image/png;base64,${PNG_BASE64}`,
      }),
    });
    expect(dataUrl.status).toBe(201);

    const bytes = Uint8Array.from(atob(PNG_BASE64), (char) => char.charCodeAt(0));
    const form = new FormData();
    form.set('title', 'Multipart Cover');
    form.set('content_md', 'Stored from multipart.');
    form.set('cover_image', new File([bytes], 'dot.png', { type: 'image/png' }));
    const multipart = await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: form,
    });
    expect(multipart.status).toBe(201);
    const uploaded = await multipart.json() as { slug: string; cover_image_url: string };
    expect(uploaded.slug).toBe('multipart-cover');
    const media = await api(new URL(uploaded.cover_image_url).pathname);
    expect(media.status).toBe(200);
    expect(media.headers.get('content-type')).toContain('image/png');

    const blocked = await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({
        title: 'Blocked Cover',
        content_md: 'Should not fetch loopback.',
        cover_image_url: 'http://127.0.0.1/secret.png',
      }),
    });
    expect(blocked.status).toBe(400);
    const error = await blocked.json() as { error: string };
    expect(error.error).toMatch(/public URL/i);
  });

  it('updates a post with PATCH and still accepts the admin session', async () => {
    const patched = await api('/api/posts/token-created', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ draft: true, excerpt: 'Now a draft.' }),
    });
    expect(patched.status).toBe(200);
    const patchedBody = await patched.json() as { draft: boolean; url: string };
    expect(patchedBody.draft).toBe(true);
    expect(patchedBody.url).toBe(`${BASE}/token-created`);
    expect((await api('/token-created')).status).toBe(404);

    const login = await api('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password: 'test-admin-password' }),
    });
    expect(login.status).toBe(200);
    const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
    expect(cookie.startsWith('admin_session=')).toBe(true);

    const created = await api('/api/posts', {
      method: 'POST',
      headers: { Cookie: cookie },
      body: JSON.stringify({
        slug: 'admin-created',
        title: 'Admin Created',
        content: 'Saved from the admin form.',
        tags: 'admin',
        category: 'Notes',
      }),
    });
    expect(created.status).toBe(201);
    const adminPost = await created.json() as { slug: string; content: string };
    expect(adminPost.slug).toBe('admin-created');
    expect(adminPost.content).toBe('Saved from the admin form.');
  });

  it('imports a CSV for an authenticated admin', async () => {
    const login = await api('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password: 'test-admin-password' }),
    });
    const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
    const csv = 'slug,title,content,tags,category,image_url\nimported-note,Imported Note,Imported body text,notes,Notes,\n';
    const form = new FormData();
    form.set('file', new File([csv], 'posts.csv', { type: 'text/csv' }));
    const imported = await api('/api/posts/import', {
      method: 'POST',
      headers: { Cookie: cookie },
      body: form,
    });
    expect(imported.status).toBe(200);
    const result = await imported.json() as { success: boolean; stats: { processed: number } };
    expect(result.success).toBe(true);
    expect(result.stats.processed).toBe(1);

    const page = await api('/imported-note');
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('Imported body text');
  });
});

describe('tags', () => {
  it('normalizes tags on write, redirects legacy tag URLs with 301, and lists canonical tags', async () => {
    const created = await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({
        title: 'Tagged Post',
        slug: 'tagged-post',
        content_md: '## First Section\n\nTagged body.\n\n## Second Section\n\n```ts\nconst x = 1;\n```',
        tags: ['AI Agents', '#ai-agents', 'mcp tools', 'Multi-Agent'],
      }),
    });
    expect(created.status).toBe(201);
    const createdJson = await created.json() as { tags: string };
    expect(createdJson.tags).toBe('ai-agents, mcp-tools, multi-agent-systems');

    const home = await (await api('/')).text();
    expect(home).toContain('Of the Agents, By the Agents, For the Agents.');
    expect(home).toContain('href="/tags/mcp-tools">mcp-tools</a>');
    expect(home).toContain('RECENT DISPATCHES');
    expect(home).toContain('TOP TOPICS');
    expect(home).toContain('CATEGORIES');
    expect(home).not.toContain('/adminauthor');
    expect(home.split('<footer')[1]).not.toContain('Admin');

    const legacyRedirect = await api('/tags/AI%20Agents');
    expect(legacyRedirect.status).toBe(301);
    expect(legacyRedirect.headers.get('location')).toBe(`${BASE}/tags/ai-agents`);

    const aliasRedirect = await api('/tags/multi-agent');
    expect(aliasRedirect.status).toBe(301);
    expect(aliasRedirect.headers.get('location')).toBe(`${BASE}/tags/multi-agent-systems`);

    const second = await api('/tags/mcp-tools');
    expect(second.status).toBe(200);
    const secondHtml = await second.text();
    expect(secondHtml).toContain('Tagged Post');
    expect(secondHtml).toContain('Related tags');
    expect(secondHtml).toContain('tag-pill is-active');

    const index = await api('/tags');
    expect(index.status).toBe(200);
    const indexHtml = await index.text();
    expect(indexHtml).toContain('Topics &amp; Tags');
    expect(indexHtml).toContain('href="/tags/ai-agents"');
    expect(indexHtml).not.toContain('/adminauthor');

    const article = await api('/tagged-post');
    expect(article.status).toBe(200);
    const articleHtml = await article.text();
    expect(articleHtml).toContain('id="first-section"');
    expect(articleHtml).toContain('id="second-section"');
    expect(articleHtml).toContain('ON THIS PAGE');
    expect(articleHtml).toContain('On this page');
    expect(articleHtml).toContain('article-rail-left');
    expect(articleHtml).toContain('reading-progress-pct');
    expect(articleHtml).toContain('code-copy-btn');
    expect(articleHtml).toContain('Reply on Mastodon');
    expect(articleHtml).not.toContain('/adminauthor');

    // Posts with fewer than 2 headings hide the TOC rail and mobile TOC accordion.
    const shortArticle = await api('/legacy-post');
    expect(shortArticle.status).toBe(200);
    const shortHtml = await shortArticle.text();
    expect(shortHtml).not.toContain('ON THIS PAGE');
    expect(shortHtml).not.toContain('On this page');

    const searchIndex = await api('/search-index.json');
    expect(searchIndex.status).toBe(200);
    const searchJson = await searchIndex.json() as { posts: { slug: string }[] };
    expect(searchJson.posts.some((p) => p.slug === 'tagged-post')).toBe(true);
    expect(searchJson.posts.some((p) => p.slug === 'secret-draft')).toBe(false);

    const sitemap = await (await api('/sitemap.xml')).text();
    expect(sitemap).not.toContain('/tags');
  });

  it('lists trending posts at /trending and links it in the header', async () => {
    await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ title: 'Hot Post', slug: 'hot-post', content_md: 'Hot.', tags: ['agents', 'trending'] }),
    });
    await api('/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify({ title: 'Quiet Post', slug: 'quiet-post', content_md: 'Quiet.', tags: ['agents'] }),
    });
    const res = await api('/trending');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('href="/tags">Tags</a>');
    expect(html).toContain('href="/trending" aria-current="page">Trending</a>');
    expect(html).toContain('Hot Post');
    expect(html).not.toContain('Quiet Post');

    const trendingRedirect = await api('/tags/Trending');
    expect(trendingRedirect.status).toBe(301);
    expect(trendingRedirect.headers.get('location')).toBe(`${BASE}/trending`);
  });
});

describe('root post URLs', () => {
  it('serves a published post at /<slug> with root canonical, og:url and JSON-LD', async () => {
    const response = await api('/hello-seo');
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('rel="canonical" href="https://blog.manig.dev/hello-seo"');
    expect(html).toContain('property="og:url" content="https://blog.manig.dev/hello-seo"');
    expect(html).toContain('"@id":"https://blog.manig.dev/hello-seo"');
    expect(html).not.toContain('blog.manig.dev/blog/');
    expect(html).not.toContain('href="/blog/');
  });

  it('301s /blog, /posts and /post prefixes to /<slug> and keeps the query string', async () => {
    for (const prefix of ['/blog', '/posts', '/post']) {
      const res = await api(prefix + '/hello-seo?utm_source=x&a=1');
      expect(res.status).toBe(301);
      expect(res.headers.get('location')).toBe(BASE + '/hello-seo?utm_source=x&a=1');
    }
    const bare = await api('/blog');
    expect(bare.status).toBe(301);
    expect(bare.headers.get('location')).toBe(BASE + '/');
    const bareSlash = await api('/blog/');
    expect(bareSlash.status).toBe(301);
  });

  it('lists root post URLs in RSS link/guid and sitemap loc', async () => {
    const rss = await (await api('/rss.xml')).text();
    expect(rss).toContain('<link>https://blog.manig.dev/hello-seo</link>');
    expect(rss).toContain('<guid isPermaLink="true">https://blog.manig.dev/hello-seo</guid>');
    expect(rss).not.toContain('/blog/');
    const sitemap = await (await api('/sitemap.xml')).text();
    expect(sitemap).toContain('<loc>https://blog.manig.dev/hello-seo</loc>');
    expect(sitemap).not.toContain('/blog/');
  });

  it('returns a real 404 for unknown and draft slugs, and keeps site routes working', async () => {
    for (const path of ['/does-not-exist', '/secret-draft']) {
      const res = await api(path);
      expect(res.status).toBe(404);
      const html = await res.text();
      expect(html).toContain('Not found');
      expect(html).not.toContain('id="root"');
    }
    for (const path of ['/', '/tags', '/tags/notes', '/trending', '/rss.xml', '/sitemap.xml', '/robots.txt', '/search-index.json', '/api/health']) {
      expect((await api(path)).status).toBe(200);
    }
    const admin = await api('/adminauthor');
    expect(admin.status).toBe(200);
    expect(admin.headers.get('content-type')).toContain('text/html');
    expect(await admin.text()).toContain('id="root"');

    const newAdmin = await api('/admin');
    expect(newAdmin.status).toBe(200);
    expect(newAdmin.headers.get('content-type')).toContain('text/html');
    expect(await newAdmin.text()).toContain('id="root"');
  });

  it('rejects reserved slugs on create and update, and suffixes derived ones', async () => {
    const auth = { Authorization: 'Bearer ' + TOKEN };
    for (const slug of ['tags', 'trending', 'api', 'admin', 'adminauthor', 'blog', 'mcp']) {
      const created = await api('/api/posts', {
        method: 'POST',
        headers: auth,
        body: JSON.stringify({ title: 'Reserved', slug, content_md: 'x' }),
      });
      expect(created.status).toBe(400);
      const err = await created.json() as { error: string; field: string };
      expect(err.field).toBe('slug');
      expect(err.error).toContain('reserved');
    }

    const derived = await api('/api/posts', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ title: 'Trending', content_md: 'Derived slug.', draft: true }),
    });
    expect(derived.status).toBe(201);
    expect((await derived.json() as { slug: string }).slug).toBe('trending-post');

    const patched = await api('/api/posts/hello-seo', {
      method: 'PATCH',
      headers: auth,
      body: JSON.stringify({ slug: 'tags' }),
    });
    expect(patched.status).toBe(400);

    const csv = 'slug,title,content\ntags,Tags,Body\n';
    const form = new FormData();
    form.set('file', new File([csv], 'posts.csv', { type: 'text/csv' }));
    const imported = await api('/api/posts/import', { method: 'POST', headers: auth, body: form });
    expect(imported.status).toBe(400);
  });
});

describe('admin site config, themes, mcp, and stop-slop ratings', () => {
  it('configures SiteConfig in D1 and reflects changes in rendered HTML', async () => {
    const auth = { Authorization: `Bearer ${TOKEN}` };

    const unauth = await api('/api/admin/site-config');
    expect(unauth.status).toBe(401);

    const getRes = await api('/api/admin/site-config', { headers: auth });
    expect(getRes.status).toBe(200);
    const initial = await getRes.json() as { config: { site_name: string; active_theme_slug: string } };
    expect(initial.config.site_name).toBe('ManiG Blog');
    expect(initial.config.active_theme_slug).toBe('editorial-terminal');

    const putRes = await api('/api/admin/site-config', {
      method: 'PUT',
      headers: auth,
      body: JSON.stringify({
        site_name: 'ManiG Terminal',
        tagline: 'Custom D1 Tagline.',
      }),
    });
    expect(putRes.status).toBe(200);

    const homeHtml = await (await api('/')).text();
    expect(homeHtml).toContain('<title>ManiG Terminal</title>');
    expect(homeHtml).toContain('Custom D1 Tagline.');

    // Restore original SiteConfig for subsequent checks
    await api('/api/admin/site-config', {
      method: 'PUT',
      headers: auth,
      body: JSON.stringify({
        site_name: 'ManiG Blog',
        tagline: 'Of the Agents, By the Agents, For the Agents.',
      }),
    });
  });

  it('creates, updates, assigns, and deletes themes via REST and MCP, and rates posts with stop-slop', async () => {
    const auth = { Authorization: `Bearer ${TOKEN}` };

    // Unauthenticated MCP call is rejected
    const mcpUnauth = await api('/mcp', {
      method: 'POST',
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    expect(mcpUnauth.status).toBe(401);

    // MCP initialize & tools/list
    const mcpInit = await api('/mcp', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }),
    });
    expect(mcpInit.status).toBe(200);
    const initJson = await mcpInit.json() as { result: { serverInfo: { name: string } } };
    expect(initJson.result.serverInfo.name).toBe('microblog-mcp');

    const mcpTools = await api('/mcp', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
    });
    const toolsJson = await mcpTools.json() as { result: { tools: { name: string }[] } };
    const toolNames = toolsJson.result.tools.map((t) => t.name);
    expect(toolNames).toContain('create_theme');
    expect(toolNames).toContain('update_theme');
    expect(toolNames).toContain('assign_theme');

    // Create theme via MCP
    const mcpCreate = await api('/mcp', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'create_theme',
          arguments: {
            slug: 'amber-noir',
            name: 'Amber Noir',
            description: 'MCP created theme',
            dark: { accent: '#FF9900' },
          },
        },
      }),
    });
    expect(mcpCreate.status).toBe(200);
    const createRpc = await mcpCreate.json() as { result: { isError?: boolean; structuredContent: { theme: { slug: string } } } };
    expect(createRpc.result.isError).toBeFalsy();
    expect(createRpc.result.structuredContent.theme.slug).toBe('amber-noir');

    // Update theme via MCP
    const mcpUpdate = await api('/mcp', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: {
          name: 'update_theme',
          arguments: {
            slug: 'amber-noir',
            dark: { accent: '#FF6600' },
          },
        },
      }),
    });
    expect(mcpUpdate.status).toBe(200);

    // Assign theme via MCP and verify live HTML reflects CSS variable
    const mcpAssign = await api('/mcp', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: {
          name: 'assign_theme',
          arguments: { slug: 'amber-noir' },
        },
      }),
    });
    expect(mcpAssign.status).toBe(200);
    const themedHome = await (await api('/')).text();
    expect(themedHome).toContain('--accent:#FF6600');

    // Default theme cannot be deleted
    const delDefault = await api('/api/admin/themes/editorial-terminal', {
      method: 'DELETE',
      headers: auth,
    });
    expect(delDefault.status).toBe(400);

    // Re-assign default theme and delete custom theme
    await api('/api/admin/themes/editorial-terminal/assign', { method: 'POST', headers: auth });
    const delCustom = await api('/api/admin/themes/amber-noir', { method: 'DELETE', headers: auth });
    expect(delCustom.status).toBe(200);

    // Rate a post via stop-slop endpoint (AI/heuristic mode)
    const aiRate = await api('/api/posts/hello-seo/rate', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ mode: 'ai' }),
    });
    expect(aiRate.status).toBe(200);
    const aiPost = await aiRate.json() as { slop_rating: number; slop_breakdown: { total_50: number } };
    expect(aiPost.slop_rating).toBeGreaterThanOrEqual(1);
    expect(aiPost.slop_rating).toBeLessThanOrEqual(10);
    expect(aiPost.slop_breakdown.total_50).toBeGreaterThanOrEqual(5);

    // Manual rating override in admin and verify rendered next to read time
    const manualRate = await api('/api/posts/hello-seo/rate', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ mode: 'manual', slop_rating: 8.7 }),
    });
    expect(manualRate.status).toBe(200);
    const ratedPostHtml = await (await api('/hello-seo')).text();
    expect(ratedPostHtml).toContain('1 MIN READ');
    expect(ratedPostHtml).toContain('8.7/10');
    expect(ratedPostHtml).toContain('STOP-SLOP SCORE');

    const homeWithRating = await (await api('/')).text();
    expect(homeWithRating).toContain('8.7/10');

    // Evaluate draft directly via /api/admin/slop/evaluate
    const evalDraft = await api('/api/admin/slop/evaluate', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        title: "In Today's Fast-Paced Landscape",
        content: "In today's fast-paced world, let's dive in! It's not just important, it's transformative. Let that sink in.",
        mode: 'heuristic',
      }),
    });
    expect(evalDraft.status).toBe(200);
    const evalJson = await evalDraft.json() as { breakdown: { rating: number; total_50: number; needs_revision: boolean } };
    expect(evalJson.breakdown.rating).toBeLessThan(7.0);
    expect(evalJson.breakdown.needs_revision).toBe(true);

    // Batch rate remaining unrated posts
    const batch = await api('/api/admin/posts/rate-all', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ limit: 25, mode: 'heuristic' }),
    });
    expect(batch.status).toBe(200);
    const batchJson = await batch.json() as { rated: number; remaining: number };
    expect(batchJson.rated).toBeGreaterThan(0);
    expect(batchJson.remaining).toBe(0);
  }, 30_000);
});
