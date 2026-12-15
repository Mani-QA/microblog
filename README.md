# ManiG Blog — `blog.manig.dev`

Personal engineering blog for Manivannan Gajendran, built with an **"Editorial Terminal"** aesthetic on a single Cloudflare Worker. Public pages are server-side rendered HTML for instant first paint, full SEO metadata, and zero client hydration overhead, while the `/admin` (and legacy `/adminauthor`) dashboard SPA is bundled via Cloudflare Workers Static Assets.

## Functional Features

- **Editorial Terminal Design System & Dynamic Theme Engine:**
  - Three-tier typography pairing `Newsreader` (editorial serif for brand wordmark, article titles, and long-form prose), `Inter` (UI sans for navigation, excerpts, controls, and `H2`/`H3` headings), and `JetBrains Mono` (technical mono for dates, reading time, `stop-slop` ratings, tag pills, counts, and code blocks).
  - Dark Mode by default (`#111214` canvas, `#181A1F` surface, `#E5A93B` amber accent) with a persistent Light Mode toggle (`#FAFAF8` canvas, `#B45309` accent) initialized before paint via an inline `<head>` script to prevent FOUC.
  - D1-backed **Theme Selector & Theme Studio**: `Editorial Terminal` (`editorial-terminal`) is seeded as the default theme alongside built-in presets (`swiss-monolith`, `botanical-ink`, `cyber-phosphor`), plus full CRUD for custom themes (`light`/`dark` palette tokens, Google Fonts, and sanitized custom CSS).
- **Stop-Slop Quality Ratings (1–10):**
  - Every article carries a `slop_rating` (1–10) and a 5-dimension `slop_breakdown` (`directness`, `rhythm`, `trust`, `authenticity`, `density`, scored out of 50 with `< 35` flagged as needing revision) modeled on [`hardikpandya/stop-slop`](https://github.com/hardikpandya/stop-slop).
  - Ratings appear directly beside `MIN READ` on post cards, lead cards, and article headers, plus a `STOP-SLOP SCORE` gauge inside the article desktop rail.
  - Supports automated scoring via Cloudflare Workers AI (`env.AI` using `@cf/meta/llama-3.3-70b-instruct-fp8-fast` with `@cf/zai-org/glm-4.7-flash` fallback), deterministic rubric scoring, and manual overrides from `/admin`.
- **Canonical Tag Taxonomy & Redirects:**
  - Normalizes all tags on write (`POST /api/posts`, `PATCH /api/posts/:slug`, `POST /api/posts/import`), on query, and via D1 migrations into lowercase hyphenated slugs (`ai-agents`, `multi-agent-systems`, `llm`) mapped to consistent display labels (`AI Agents`, `Multi-Agent Systems`, `LLMs`).
  - Serves `301` redirects from legacy mixed-case, spaced, or alias tag URLs (e.g., `/tags/AI%20Agents` → `/tags/ai-agents`) and `/tags/trending` → `/trending`.
- **Public Reading Experience (`/`, `/tags`, `/tags/:slug`, `/:slug`):**
  - Blog List (`/`): Compact masthead driven by D1 `SiteConfig`, horizontally scrollable topic filter strip, featured lead card, recent dispatches, top topics summary, and paginated `PostRow` archive feed.
  - Tag Directory (`/tags`) & Single Tag Pages (`/tags/:slug`): Live client-side tag filtering (`Filter tags...`), `CORE TOPICS` summary cards, `[Popular | A-Z]` sort toggle, and co-occurring `Related tags`.
  - Individual Article Page (`/:slug`, with 301s from `/blog/<slug>`, `/posts/<slug>`, `/post/<slug>`): Top reading progress bar, desktop `ON THIS PAGE` sticky TOC + `STOP-SLOP SCORE` rail, mobile collapsible `<details>` TOC, fenced code blocks with `Copy` buttons, responsive tables, Mastodon discussion callout, Prev/Next navigation, and `RELATED WRITING` cards.
  - Client-Side Search (`Cmd+K` / `Ctrl+K`) via `/search-index.json`.
- **Private `/admin` Dashboard SPA (no public `Admin` footer link):**
  - Protected by Cloudflare Access (`Cf-Access-Jwt-Assertion` JWT verification when configured) and/or D1-backed session/token login (`ADMIN_PASSWORD` or `BLOG_API_TOKEN`).
  - **Posts Manager:** Search/filter posts, inspect `stop-slop` scores, run per-post AI scoring (`Rate AI`), or batch-rate unrated/all posts.
  - **Markdown Editor:** `Write / Split / Preview` modes, direct R2 (`MEDIA`) image uploads for hero covers and inline Markdown embeds, slug/tag management, and live `Stop-Slop` scoring & breakdown inspection.
  - **Themes Studio:** Preview and assign any D1 theme as the active blog theme, create new custom themes, or edit existing palettes and custom CSS.
  - **SiteConfig Editor:** Update `site_name`, `tagline`, `subtitle`, `description`, `default_author`, Mastodon/website links, `posts_per_page`, and `default_color_mode` in D1.
  - **Tools & MCP Reference:** In-app inspector for the authenticated `/mcp` Streamable HTTP server and `/api/*` endpoints.
- **Streamable HTTP MCP Server (`/mcp`):**
  - Authenticated JSON-RPC 2.0 MCP endpoint exposing `list_themes`, `create_theme`, `update_theme`, `assign_theme`, `get_site_config`, `update_site_config`, `list_posts`, and `rate_post`.

## User Guide

### Reading & Navigating (`https://blog.manig.dev`)
1. **Browse Writing (`/`):** Use the topic filter strip (`All` or top topics) below the masthead to filter by subject, or browse the featured lead card, `RECENT DISPATCHES`, `TOP TOPICS`, and archive list. Each card shows its publication date, read time, and `stop-slop` quality rating (`e.g., 9.2/10`) when scored.
2. **Explore Topics (`/tags`):** Type in `Filter tags...` to narrow down topics in real time, click a `CORE TOPICS` card, or toggle `[Popular | A-Z]` in `ALL TAGS`.
3. **Quick Search (`Cmd+K` / `Ctrl+K`):** Press `Cmd+K` (macOS) or `Ctrl+K` (Windows/Linux)—or click the search button in the header—to search articles by title or tag, then use `ArrowUp`/`ArrowDown` and `Enter` to open an article.
4. **Read Articles (`/:slug`):** On desktop (`>= 1024px`), use the sticky `ON THIS PAGE` rail and `STOP-SLOP SCORE` summary; on mobile, expand `On this page` beneath the tag pills. Click `Copy` on any code block header to copy its contents.
5. **Switch Color Mode:** Click the Sun/Moon icon in the top-right header to toggle between Dark and Light modes; your preference is saved in `localStorage`.

### Using the `/admin` Dashboard & MCP
1. Navigate to `https://blog.manig.dev/admin` (or `/adminauthor`) and sign in with `ADMIN_PASSWORD`, `BLOG_API_TOKEN`, or an active Cloudflare Access identity.
2. **Authoring & R2 Uploads:** Open **Markdown Editor**, upload a cover image or inline asset directly to R2 (`MEDIA`), switch to **Split** or **Preview** to verify formatting, and click **Score with AI** or enter manual 1–10 ratings before publishing.
3. **Switching or Creating Themes:** Open **Themes**, click **Assign to Blog** on any built-in or custom theme, or fill out the theme form to customize light/dark CSS tokens and Google Fonts.
4. **Site Configuration:** Open **SiteConfig** to edit the blog's masthead text, author defaults, pagination size, and default color mode stored in D1.
5. **Remote MCP Clients:** Connect an MCP client to `https://blog.manig.dev/mcp` with `Authorization: Bearer <BLOG_API_TOKEN>` (see [docs/API.md](docs/API.md)).

### Local Development & Deployment
```bash
npm install
npm install --prefix client
cp .dev.vars.example .dev.vars   # set ADMIN_PASSWORD and BLOG_API_TOKEN (optionally CF_ACCESS_TEAM_DOMAIN / CF_ACCESS_AUD)

npx wrangler d1 migrations apply blog-db --local
node scripts/backfill-slop-ratings.mjs --local
npm run build
npm run dev
```

Verify, backfill remote ratings, and deploy to Cloudflare:
```bash
npm run typecheck
npm test
npx wrangler d1 migrations apply blog-db --remote
node scripts/backfill-slop-ratings.mjs --remote
npm run deploy
```

## Architecture Information

- **Single-Worker Architecture:** One Cloudflare Worker (`microblog`) handles SSR HTML routes, JSON REST APIs, `/mcp` JSON-RPC 2.0 requests, feeds, R2 media streaming, and static assets (`client/dist`) using `run_worker_first` in `wrangler.toml`.
- **Database Schema (`blog-db` D1):**
  - `posts`: `id`, `slug` (unique), `title`, `content` (Markdown), `tags`, `category`, `image_url`, `excerpt`, `cover_image_url`, `cover_alt`, `author`, `draft`, `published_at`, `created_at`, `updated_at`, `slop_rating` (`REAL`), and `slop_breakdown` (`TEXT` JSON).
  - `admin_sessions`: `token_hash` (SHA-256 primary key), `subject`, `expires_at`, `created_at` for durable session verification across Worker isolates.
  - `site_config`: Single-row (`id = 1`) configuration store for site title, tagline, subtitle, description, default author, Mastodon/website links, pagination, default color mode, and `active_theme_slug`.
  - `themes`: Custom and built-in themes (`slug` unique, `name`, `description`, `is_default`, `light_tokens`, `dark_tokens`, `fonts`, `custom_css`, `created_at`, `updated_at`).
  - Migrations: `0001_post_seo_fields.sql`, `0002_normalize_tags.sql`, and `0003_admin_themes_config_ratings.sql`.
- **Data Flow:**
  1. Static assets (`/assets/*`, `/og-default.png`, `/favicon.svg`) are served directly by Cloudflare Static Assets (`env.ASSETS`).
  2. Public SSR routes load `SiteConfig` (`src/config.ts`) and the assigned `ThemeRecord` (`src/themes.ts`) from D1, query posts (`src/posts.ts`), normalize tags (`src/tags.ts`), compile Markdown (`src/markdown.ts`), inject scoped theme CSS variables into `src/render.ts`, and stream CSP-hardened HTML.
  3. `/admin` and `/adminauthor` serve the React SPA from `env.ASSETS` (`client/dist/index.html`) and talk to `/api/*` using either D1-backed `HttpOnly` `admin_session` cookies, Bearer tokens, or Cloudflare Access JWTs (`src/auth.ts`).
  4. R2 uploads via `/api/posts` or `/api/media` validate magic bytes and store objects under `covers/<uuid>.<ext>` in `MEDIA`, served immutably from `/media/*`.
  5. Workers AI ratings (`src/slop.ts`) call `env.AI.run()` with strict JSON parsing and heuristic fallback, persisting scores in D1.

## Tech Stack

- **Runtime & Edge Hosting:** Cloudflare Workers (`wrangler`)
- **Backend Framework:** Hono (`src/index.ts`)
- **Database:** Cloudflare D1 (`blog-db`, SQLite)
- **Object Storage:** Cloudflare R2 (`microblog-media`)
- **AI / Inference:** Cloudflare Workers AI (`env.AI` — `@cf/meta/llama-3.3-70b-instruct-fp8-fast` with `@cf/zai-org/glm-4.7-flash` fallback)
- **MCP Protocol:** Streamable HTTP JSON-RPC 2.0 (`src/mcp.ts`)
- **Markdown Rendering:** `marked` with custom heading ID extraction, fenced code wrappers, and sanitization (`src/markdown.ts`)
- **Frontend (Admin SPA):** React 18, React Router, Vite, TypeScript (`client/`)
- **Typography & Styling:** CSS Custom Properties, Google Fonts (`Newsreader`, `Inter`, `JetBrains Mono`)
- **Testing:** Vitest + `@cloudflare/vitest-plugin` (Miniflare)

## Pending Features and Roadmap

- **Remote `env.AI` Re-Scoring Pass:** Historical posts were initialized with the deterministic 5-dimension `stop-slop` heuristic script (`scripts/backfill-slop-ratings.mjs`); triggering incremental AI re-scoring in batches from `/admin` (`Rate Unrated` / `Re-rate All`) will upgrade historical notes with full LLM prose evaluation.
- **Full-Text Search Index:** Extend `/search-index.json` or add a D1 FTS5 virtual table for full-body snippet search beyond titles and tags.
- **Automated Syntax Highlighting:** Add build-time or lightweight token highlighting inside fenced `.code-block` containers while keeping bundle weight near zero.
- **Admin Tag Autocomplete:** Surface existing canonical tags and display labels inside `/admin` (`client/src/AdminPage.tsx`) to guide manual tagging.
- **Image Optimization / Variants:** Generate responsive WebP thumbnails or Cloudflare Image Resizing variants for `PostRow` thumbnails and lead hero images.
- **Pagination Controls on Tag Archives:** Add cursor-based or numbered pagination beyond Next/Prev if tag archives grow past 100+ articles.
