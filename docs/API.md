# Machine posting, Admin & MCP API

Base URL: `https://blog.manig.dev`

Machine clients authenticate with the Worker secret `BLOG_API_TOKEN`:

```http
Authorization: Bearer <BLOG_API_TOKEN>
```

The comparison is constant-time. A missing or invalid token returns **401** `{ "error": "Unauthorized" }`. The `/admin` UI uses either Cloudflare Access (`Cf-Access-Jwt-Assertion` verified against `CF_ACCESS_TEAM_DOMAIN` + `CF_ACCESS_AUD` JWKS) or the D1-backed `HttpOnly` `admin_session` cookie issued by `POST /api/admin/login`. If an `Authorization` header is present and wrong, the cookie is not used as a fallback.

Do not put tokens in the browser, in git, or in `wrangler.toml`. Set secrets with `wrangler secret put BLOG_API_TOKEN` and `wrangler secret put ADMIN_PASSWORD`.

## Create a post

`POST /api/posts`

`Content-Type` is `application/json` or `multipart/form-data`.

### JSON fields

| Field | Required | Notes |
| --- | --- | --- |
| `title` | yes | 1–200 characters |
| `content_md` | yes | Markdown body, stored in `content`. Also accepts legacy `content`. Max 500,000 characters. If both are sent, `content_md` wins. |
| `slug` | no | Derived from `title` when omitted. Pattern `^[a-z0-9]+(?:-[a-z0-9]+)*$`, max 80 characters. Posts are served at the site root (`/<slug>`), so slugs that match a top-level route are reserved (`admin`, `adminauthor`, `api`, `assets`, `blog`, `category`, `mcp`, `media`, `post`, `posts`, `tag`, `tags`, `trending`, and similar). An explicit reserved slug returns **400**; a slug derived from a title gets a `-post` suffix instead. CSV import rejects reserved slugs with **400**. |
| `excerpt` | recommended | Meta description. Max 300 characters. If omitted, the page derives one from the markdown. |
| `tags` | no | Array of strings or a comma-separated string. Automatically normalized into canonical lowercase slugs (`ai-agents`, `llm`, etc.). Max 20 tags, 40 characters each. |
| `category` | no | Max 80 characters. |
| `draft` | no | Boolean. Default `false` (published). `0`/`1` and `"true"`/`"false"` are also accepted. |
| `published_at` | no | ISO 8601. Defaults to now when the post is published and this is omitted. |
| `author` | no | Defaults to `Manivannan Gajendran`. Max 120 characters. |
| `slop_rating` | no | Optional 1–10 quality score based on `hardikpandya/stop-slop`. |
| `slop_breakdown` | no | Optional JSON string or breakdown object (`directness`, `rhythm`, `trust`, `authenticity`, `density`, `total_50`, `rating`, `needs_revision`, `notes`). |
| `cover_alt` | no | Max 300 characters. |
| `cover_image_base64` | no | Raw base64 or a `data:image/...;base64,...` URL. PNG, JPEG, WebP, or GIF. Magic bytes are checked. Max 5 MB decoded. |
| `cover_image_url` | no | Public `http` or `https` URL. The Worker fetches it and copies the bytes into R2. Private hosts, credentials, and non-image bodies are rejected. |
| `image_url` | no | Legacy admin field. Stored as given and used as the cover when no hosted cover is uploaded. It is not fetched. |

Send only one of `cover_image` (multipart file), `cover_image_base64`, or `cover_image_url`.

**Slug conflicts return 409.** The API does not append `-2` or any other suffix. Pick another slug.

```json
{ "error": "A post with this slug already exists", "slug": "my-post" }
```

### Success — 201

```json
{
  "id": 12,
  "slug": "my-post",
  "url": "https://blog.manig.dev/my-post",
  "draft": false,
  "cover_image_url": "https://blog.manig.dev/media/covers/<uuid>.png",
  "title": "My post",
  "content": "# markdown source",
  "excerpt": "Meta description",
  "tags": "workers, d1",
  "category": "Notes",
  "image_url": "/media/covers/<uuid>.png",
  "cover_alt": "Cover description",
  "author": "Manivannan Gajendran",
  "slop_rating": 8.8,
  "slop_breakdown": {
    "directness": 9,
    "rhythm": 9,
    "trust": 9,
    "authenticity": 9,
    "density": 8,
    "total_50": 44,
    "rating": 8.8,
    "needs_revision": false,
    "notes": "Clean, direct prose with low AI-slop signal."
  },
  "published_at": "2026-11-17T00:00:00.000Z",
  "created_at": "2026-11-17 00:00:00",
  "updated_at": "2026-11-17 00:00:00"
}
```

`cover_image_url` is an absolute URL, or `null` when the post has no cover. Hosted covers are also written to `image_url` so the admin form can show them.

`draft: true` posts are omitted from the home page, `/sitemap.xml`, `/rss.xml`, and unauthenticated `GET /api/posts`. `GET /<draft-slug>` is **404**.

### Errors

| Status | When |
| --- | --- |
| 400 | Missing or invalid field. Body is `{ "error": "...", "field": "title" }` when a field is known. |
| 401 | Missing or invalid bearer token, Cloudflare Access JWT, or admin session. |
| 409 | Slug already exists. No automatic suffix. |
| 413 | Cover or body is over the size limit (images 5 MB, JSON body 8 MB). |
| 415 | Content-Type is not JSON or multipart. |
| 500 | Unexpected failure. The response does not include a stack trace. |

## Update a post

`PATCH /api/posts/:slug` and `PUT /api/posts/:slug` accept the same fields as create. Send only the fields to change. The same auth rules apply.

- Setting `draft` to `false` fills `published_at` with the current time when it is still empty.
- A new cover replaces the previous R2 object when that object lived under `/media/`.
- Changing `slug` returns **409** if the new slug is taken. The URL in the response uses the new slug.
- **404** if the slug does not exist.

## Stop-Slop Ratings (`hardikpandya/stop-slop`)

- `POST /api/posts/:slug/rate` — Evaluate or manually set a 1–10 `stop-slop` quality score (`slop_rating`) and 5-dimension breakdown (`directness`, `rhythm`, `trust`, `authenticity`, `density`).
  - Default (`{}` or `{ "mode": "ai" }`): Calls Cloudflare Workers AI (`env.AI`, primary `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, fallback `@cf/zai-org/glm-4.7-flash`) with deterministic rubric fallback.
  - Heuristic (`{ "mode": "heuristic" }`): Scores locally using the rubric without an LLM call.
  - Manual (`{ "mode": "manual", "slop_rating": 8.5, "notes": "..." }` or `{ "rating": 8.5 }`): Saves a validated 1–10 manual override.
- `POST /api/admin/slop/evaluate` — Stateless draft evaluator accepting `{ "title": "...", "content": "..." }` (or `content_md`) and optional `mode: "ai" | "heuristic"`, returning `{ "breakdown": StopSlopBreakdown }` without mutating D1.
- `POST /api/admin/posts/rate-all` — Batch-rate unrated posts, only non-AI posts (`{ "onlyNonAi": true }`), or all posts (`{ "force": true }`), supporting `limit` (default `15`, max `50`), `offset`, and `mode`: `"ai"` or `"heuristic"`.

## Upload media only

`POST /api/media` with writer auth.

- Multipart file field `file` or `cover_image`, or
- JSON `{ "cover_image_base64": "..." }`

**201**

```json
{
  "key": "covers/<uuid>.png",
  "path": "/media/covers/<uuid>.png",
  "url": "https://blog.manig.dev/media/covers/<uuid>.png",
  "content_type": "image/png"
}
```

`GET /media/<key>` serves the object with `Content-Type` set from the image bytes and `Cache-Control: public, max-age=31536000, immutable`.

## SiteConfig & Theme Management (`/api/admin/*`)

All `/api/admin/*` endpoints require writer auth (`requireWriter`), except `POST /api/admin/login` and `POST /api/admin/logout`.

- `GET /api/admin/site-config` — Returns `{ "config": SiteConfig }`.
- `PUT /api/admin/site-config` & `PATCH /api/admin/site-config` — Updates `site_name`, `tagline`, `subtitle`, `description`, `default_author`, `mastodon_url`, `mastodon_handle`, `website_url`, `posts_per_page`, `default_color_mode` (`"dark"` | `"light"`), and `active_theme_slug`.
- `GET /api/admin/themes` — Lists all themes stored in D1 plus `active_theme_slug`. Built-in seeded default is `editorial-terminal` (`is_default: 1`), alongside `swiss-monolith`, `botanical-ink`, and `cyber-phosphor`.
- `POST /api/admin/themes` — Creates a theme (`slug`, `name`, `description`, `light`, `dark`, `fonts`, `custom_css`) -> **201** `{ "theme": ThemeRecord }`.
- `PUT /api/admin/themes/:slug` & `PATCH /api/admin/themes/:slug` — Updates a theme's metadata, palettes, fonts, or sanitized CSS.
- `DELETE /api/admin/themes/:slug` — Deletes a non-default custom theme (returns **400** if `is_default` or currently active).
- `POST /api/admin/themes/:slug/assign` — Sets `site_config.active_theme_slug` to `:slug` and returns `{ "active_theme_slug", "theme", "config" }`.

## Streamable HTTP MCP Server (`/mcp`)

- `GET /mcp` — Returns server capabilities and exposed tools. Requires writer auth (`Authorization: Bearer <BLOG_API_TOKEN>`, Cloudflare Access JWT, or `admin_session` cookie).
- `POST /mcp` — JSON-RPC 2.0 endpoint supporting `initialize`, `notifications/initialized`, `ping`, `tools/list`, and `tools/call`.

Exposed MCP tools:
- `list_themes`
- `create_theme` (`name`, optional `slug`, `description`, `light`, `dark`, `fonts`, `custom_css`)
- `update_theme` (`slug`, optional `name`, `description`, `light`, `dark`, `fonts`, `custom_css`)
- `assign_theme` (`slug`)
- `get_site_config`
- `update_site_config` (`site_name`, `tagline`, `subtitle`, `description`, `default_author`, `mastodon_url`, `mastodon_handle`, `website_url`, `posts_per_page`, `default_color_mode`, `active_theme_slug`)
- `list_posts` (optional `page`, `limit`, `include_drafts`)
- `rate_post` (`slug`, optional `mode` `"ai"|"manual"`, `rating`, `notes`)

## Read posts

`GET /api/posts` and `GET /api/posts/:slug` stay available.

- Anonymous requests never include drafts. A draft slug is **404**.
- A valid bearer token, Cloudflare Access JWT, or admin session includes drafts.
- List query: `page` (default 1), `limit` (default 10, max 100), `category`, `tag`.

`POST /api/posts/import` and `GET /api/posts/export` work for authenticated writers (and public export omits drafts).

## Public pages

| URL | Behavior |
| --- | --- |
| `/` | Server-rendered list of published posts using active D1 theme & `SiteConfig` |
| `/<slug>` | Server-rendered post (canonical). Unknown or draft slugs are **404**. |
| `/blog/<slug>`, `/posts/<slug>` and `/post/<slug>` | **301** to `/<slug>` (query string kept) |
| `/blog` | **301** to `/` |
| `/sitemap.xml` | Home plus every published post, with `lastmod` |
| `/robots.txt` | Allow `/`, disallow `/admin` and `/api`, `Sitemap` line |
| `/rss.xml` | RSS 2.0 for published posts, absolute links |
| `/tags` & `/tags/<name>` | Canonical tag directory and single-tag archives (`301` from legacy aliases/case variants) |
| `/category/<name>` | Server-rendered category archive |
| `/trending` | Posts tagged `trending` (author-picked popular posts). `/tags/trending` redirects here. |
| `/admin` & `/adminauthor` | Authenticated Admin Dashboard SPA (Markdown editor, R2 uploads, Theme studio, SiteConfig, Stop-Slop ratings, MCP reference) |
